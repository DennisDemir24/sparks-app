import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { finishDaily, localDay, milestones, saveRound, streakToday } from '../data/activity'
import { initialPlayer, restorePlayer, visibleLibrary } from '../data/progress'
import { daily } from '../data/discover'
import { categories, decks, questionsById } from '../data/questions'
import { cardText } from '../locales/cardText'
import translations from '../locales/questions.sv.json'

test('the first-launch tour survives language changes and stays closed for returning players', () => {
  const fresh = initialPlayer('en')
  assert.equal(fresh.settings.tourComplete, false)
  fresh.settings.language = 'sv'
  const reload = () => restorePlayer(JSON.parse(JSON.stringify(fresh)), initialPlayer('en'))
  assert.equal(reload().settings.tourComplete, false)
  fresh.settings.tourComplete = true
  assert.equal(reload().settings.tourComplete, true)
  assert.equal(reload().settings.language, 'sv')
  const legacy = JSON.parse(JSON.stringify(fresh))
  delete legacy.settings.tourComplete
  assert.equal(restorePlayer(legacy, initialPlayer('en')).settings.tourComplete, true)
  assert.equal(restorePlayer({}, initialPlayer('en')).settings.tourComplete, false)
})

test('the library has at least 500 unique bilingual cards with stable positive IDs', () => {
  const cards = Object.values(decks).flat()
  assert.ok(cards.length >= 500)
  assert.equal(questionsById.size, cards.length, 'duplicate card ID')
  for (const category of categories) {
    for (const card of decks[category]) {
      assert.equal(card.category, category)
      assert.ok(Number.isSafeInteger(card.id) && card.id > 0)
    }
  }
  for (const language of ['en', 'sv'] as const) {
    const seen = new Set<string>()
    for (const card of cards) {
      const prompt = cardText(card, language)
        .replace(/^(Truth|Dare|Sanning|Konsekvens): /, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '')
      assert.ok(prompt && !seen.has(prompt), `Empty or duplicate ${language} card ${card.id}`)
      seen.add(prompt)
    }
  }
})

test('Truth or Dare keeps the same task in both languages', () => {
  for (const card of decks.truthordare) {
    const sv = cardText(card, 'sv')
    if (card.text.startsWith('Truth: ')) {
      assert.match(card.text, /^Truth: .+\?$/)
      assert.match(sv, /^Sanning: .+\?$/)
    } else {
      assert.match(card.text, /^Dare: /)
      assert.match(sv, /^Konsekvens: /)
    }
  }
})

test('Daily Spark cycles through the three casual decks once before repeating', () => {
  const eligible = [...decks.icebreakers, ...decks.deep, ...decks.wouldyourather]
  const cardOnDay = (offset: number) => daily(new Date(2026, 0, 1 + offset)).id
  const cycle = eligible.map((_, day) => cardOnDay(day))
  assert.deepEqual(new Set(cycle), new Set(eligible.map((card) => card.id)))
  assert.equal(cardOnDay(cycle.length), cycle[0])
})

test('all built-in cards translate by ID without changing the saved card', () => {
  assert.equal(Object.keys(translations).length, questionsById.size)
  for (const card of questionsById.values()) {
    const original = card.text
    assert.ok(cardText(card, 'sv').trim())
    assert.notEqual(cardText(card, 'sv'), original)
    assert.equal(cardText(card, 'en'), original)
  }
})

test('custom decks and favorites keep personal questions in their original language', () => {
  const state = initialPlayer('en')
  state.custom = [
    {
      id: 'custom-123',
      name: 'Trip',
      color: 'deep',
      cover: 'deep',
      cards: [{ id: -1, category: 'icebreakers', text: 'My words' }, questionsById.get(201)!],
    },
  ]
  state.favorites = [-1, 201]
  const restored = restorePlayer(JSON.parse(JSON.stringify(state)), initialPlayer('sv'))
  const { ids, questionsById: catalog } = visibleLibrary(restored)
  assert.deepEqual(
    ids.map((id) => cardText(catalog.get(id)!, 'sv')),
    ['My words', translations['201']],
  )
  assert.deepEqual(
    restored.custom[0].cards.map((q) => cardText(q, 'sv')),
    ['My words', translations['201']],
  )
})

test('round counters survive reload, backtracking and shuffle and start fresh on replay', () => {
  let p = initialPlayer('sv')
  const step = (index: number, order = [1, 2, 3]) => {
    p = saveRound(p, { id: 'deep', order, index }, 100)
  }
  step(0)
  step(1)
  step(0)
  p = restorePlayer(JSON.parse(JSON.stringify(p)), initialPlayer('en'))
  step(0)
  step(1)
  assert.equal(p.activity.cards, 1)
  step(0)
  step(0, [3, 1, 2])
  step(1, [3, 1, 2])
  step(2, [3, 1, 2])
  step(3, [3, 1, 2])
  assert.equal(p.activity.cards, 3)
  assert.equal(p.activity.games, 1)
  step(0)
  step(1)
  step(2)
  step(3)
  assert.equal(p.activity.games, 2)
  assert.equal(p.activity.byCategory.deep, 6)
  assert.equal(p.activity.streak, 1)
})

test('legacy history credits known totals once and never guesses activity dates', () => {
  const base = initialPlayer('sv')
  const p = restorePlayer(
    {
      history: [
        { id: 'deep', order: [1, 2], index: 2 },
        { id: 'icebreakers', order: [201, 202], index: 1 },
      ],
    },
    base,
  )
  assert.equal(p.activity.games, 1)
  assert.equal(p.activity.cards, 3)
  assert.equal(p.activity.streak, 0)
  assert.deepEqual(restorePlayer(p, base).activity, p.activity)
})

test('daily completion and a round on the same local date extend the streak only once', () => {
  const start = localDay(new Date(2026, 2, 28, 23, 59))
  assert.equal(localDay(new Date(2026, 2, 29, 0, 1)), start + 1)
  assert.equal(localDay(new Date(2026, 2, 30, 0, 1)), start + 2)
  let p = initialPlayer('en')
  p.activity = finishDaily(p.activity, start, 'deep')
  assert.equal(finishDaily(p.activity, start, 'deep').cards, 1)
  p = saveRound(p, { id: 'deep', order: [1], index: 0 }, start)
  p = saveRound(p, { id: 'deep', order: [1], index: 1 }, start)
  assert.equal(p.activity.streak, 1)
  assert.equal(p.activity.byCategory.deep, 2)
  for (let i = 1; i < 7; i++) p.activity = finishDaily(p.activity, start + i, 'deep')
  assert.equal(streakToday(p.activity, start + 7), 7)
  assert.equal(streakToday(p.activity, start + 8), 0)
  const after = finishDaily(p.activity, start + 8, 'deep')
  assert.equal(after.streak, 1)
  assert.equal(after.best, 7)
  assert.equal(milestones(after).find((b) => b.id === 'fire')?.value, 7)
})

test('all seven awards have attainable thresholds and persist at their goals', () => {
  const state = initialPlayer('en')
  const goals = {
    ...state.activity,
    byCategory: { deep: 50, erotic: 1, icebreakers: 1, truthordare: 1, wouldyourather: 1 },
    games: 50,
    created: 1,
    peakFavorites: 25,
    best: 7,
  }
  const restored = restorePlayer({ ...state, activity: goals }, state)
  assert.equal(milestones(restored.activity).filter((b) => b.value >= b.goal).length, 7)
})
