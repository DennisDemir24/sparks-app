import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { dashboards } from './dashboards.mjs'
import { fixture } from './fixture.mjs'

// Deterministic examples for previewing the reports without any PostHog access.
const db = fixture(new Date().toISOString().slice(0, 10))
let seed = 49
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
const pick = (items) => items[Math.floor(random() * items.length)]
for (let player = 1; player <= 650; player++) {
  const age = Math.floor(random() * 56)
  const language = pick(['sv', 'en', 'en'])
  for (let day = age; day >= 0; day--) {
    if (day !== age && random() > 0.32 / Math.sqrt(age - day)) continue
    const game_id = player + '-' + day
    const preview = random() < 0.24
    const deck = preview ? pick(['first-date', 'couples', 'couples', 'party-night'])
      : pick(['deep', 'deep', 'icebreakers', 'icebreakers', 'icebreakers', 'truthordare', 'wouldyourather', 'custom', 'favorites'])
    const game_length = preview ? 5 : pick([10, 10, 10, 20, 40])
    const finished = random() < 0.94 - game_length / 100
    const add = (event, properties) => db.add(String(player), day, event, {
      game_id, deck, game_length, language, ...properties,
    })
    add('game_started')
    if (preview) add('preview_started')
    if (random() < 0.15) add('game_replayed')
    if (random() < 0.26) add('daily_spark_played')
    if (random() < 0.24) add('card_favorited')
    if (random() < 0.08) add('custom_deck_created')
    const cards_played = finished ? game_length : Math.floor(random() * game_length)
    if (cards_played) add('card_advanced', { cards_played })
    if (finished) {
      add('game_completed', { cards_played })
      if (preview) add('preview_completed', { cards_played })
    }
    if (preview ? !finished : random() > 0.34) continue
    const feature = preview ? undefined : pick(['classic', 'classic', 'extended', 'custom_deck_limit', 'full_deck'])
    const source = preview ? 'preview_completed' : feature === 'custom_deck_limit'
      ? 'custom_create' : feature === 'full_deck' ? 'unlock_deck' : 'locked_length'
    const view = { paywall_id: game_id + '-view', source, feature }
    if (feature) add('locked_feature_tapped', view)
    add('paywall_viewed', view)
    if (random() < 0.38) add('offer_selected', {
      ...view, offer: source === 'custom_create' ? 'lifetime' : pick(['lifetime', 'deck']),
    })
    if (random() < 0.85) add('paywall_dismissed', view)
  }
}

const label = (name) => name.replace(/_pct$/, ' %').replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())
const number = (v, k) => v == null ? '—' : v + (k.endsWith('_pct') ? '%' : '')
function render(tile) {
  const rows = db.run(tile)
  const keys = Object.keys(rows[0])
  if (keys[0] === 'dau') {
    return '<div class="metrics">' + keys.map((k, i) =>
      `<div><span>${['Today', 'Last 7 days', 'Last 30 days'][i]}</span><strong>${rows[0][k]}</strong></div>`
    ).join('') + '</div>'
  }
  if (tile.query.display === 'ActionsLineGraph') {
    const max = Math.max(...rows.map(r => r.active))
    const points = rows.map((r, i) => [10 + i * 580 / (rows.length - 1), 139 - 112 * r.active / max])
    return `<svg role="img" aria-label="Daily active installations, peak ${max}" viewBox="0 0 600 150">
      <path d="M10 139 H590 M10 83 H590 M10 27 H590" stroke="#584248" />
      <polygon points="10,139 ${points.join(' ')} 590,139" fill="#ff996b22"/>
      <polyline points="${points.join(' ')}" fill="none" stroke="#ffa37d" stroke-width="3"/>
      ${points.map(([x,y],i) => `<circle cx="${x}" cy="${y}" r="4" fill="#ffcba3"><title>${rows[i].play_date} · ${rows[i].active}</title></circle>`).join('')}
      </svg><div class="axis"><span>${rows[0].play_date}</span><b>Peak ${max}</b><span>${rows.at(-1).play_date}</span></div>`
  }
  if (tile.query.display === 'ActionsBar') {
    const metrics = keys.slice(1)
    const max = Math.max(...rows.flatMap(r => metrics.map(k => r[k])))
    return rows.map(r => `<div class="bar"><span>${label(r[keys[0]])}</span><div>${metrics.map(k =>
      `<div class="measure"><i style="width:${r[k]*85/max}%"></i>${r[k]}</div>`).join('')}</div></div>`
    ).join('') + `<div class="key">${metrics.map(k => `<span>${label(k)}</span>`).join('')}</div>`
  }
  return `<div class="scroll"><table><thead><tr>${keys.map(k => `<th>${label(k)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${keys.map(k => `<td>${number(r[k], k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}

const pages = dashboards('development')
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sparks · Analytics preview</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#20181b;color:#fff4ea;font:15px/1.5 system-ui,sans-serif}
main{width:min(1360px,94%);margin:38px auto}header,nav,.axis,.key{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,.axis{justify-content:space-between}header b{font: bold 32px Georgia}header span,.key span{color:#ffb48e}
header small{background:#463032;padding:7px 14px;border-radius:20px;color:#ffcaab;font-weight:600}
nav{margin:28px 0 32px;gap:6px}button{color:#eed9d4;background:transparent;cursor:pointer;font:inherit;border:0;border-radius:24px;padding:10px 18px}
button[aria-pressed=true]{background:#ff997c;color:#27171d;font-weight:650}button:hover{box-shadow:inset 0 0 0 1px #ff997c}
h1,h2,p{margin:0}h1{font: bold clamp(28px,4vw,48px) Georgia}h2{font-size:19px}p,.axis,.metrics span,footer{color:#d1bcb7}
p{margin:8px 0 22px;max-width:90ch}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(520px,100%),1fr));gap:18px}
article{min-width:0;background:#33262a;border:1px solid #49373a;border-radius:22px;padding:clamp(16px,2vw,28px)}
article p,footer,.axis,.key{font-size:13px}.metrics{display:flex;justify-content:space-around;gap:14px;margin:9% auto;text-align:center}
strong{font: bold clamp(28px,4vw,60px) Georgia;color:#ffab87;display:block;margin-top:8px}
.scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
td,th{text-align:right;border-bottom:1px solid #503c41;padding:11px 6px}td{white-space:nowrap}th{color:#edc8bb}
td:first-child,th:first-child{text-align:left}tr:hover td{background:#422f34}.bar,.measure{display:flex;align-items:center;gap:10px}
.bar{margin:10px 0;font-size:13px}.bar>span{width:32%;overflow-wrap:anywhere}.bar>div{flex:1}
i{border-radius:4px;height:10px;background:#ff997c}.measure:nth-child(2) i{background:#cbb6ff}
.key span:nth-child(2){color:#cbb6ff}.key{margin-top:20px}footer{margin-top:26px}
</style><main><header><b><span>✦</span> Sparks</b><small>Sample data · Offline preview</small></header>
<nav>${pages.map((p,i) => `<button aria-pressed="${i===0}" onclick="activate(${i})">${['Engagement','Decks','Upgrade interest'][i]}</button>`).join('')}</nav>
${pages.map((p,i) => `<section ${i ? 'hidden' : ''}><h1>${p.name.split(' · ')[1]}</h1>
<p>${p.description.split(' Only development events')[0]}</p><div class="grid">
${p.tiles.map(t => `<article><h2>${t.name}</h2><p>${t.description}</p>${render(t)}</article>`).join('')}</div></section>`).join('')}
<footer>Illustrative data only · Rolling 30 days unless stated · Trial games excluded · PostHog uses its own chart styling.</footer></main>
<script>function activate(n){document.querySelectorAll('section').forEach((el,i)=>el.hidden=i!==n);document.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',i===n))}</script></html>`
db.close()
mkdirSync('.expo', { recursive: true })
const file = resolve('.expo/sparks-analytics.html')
writeFileSync(file, html)
console.log(file)
