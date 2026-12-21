import test from 'node:test'
import assert from 'node:assert/strict'
import { dashboards } from './dashboards.mjs'
import { fixture } from './fixture.mjs'
import { projectApi, provision } from './posthog.mjs'

const [engagement, decks, offers] = dashboards('development')

test('each report is scoped and chart columns exist', () => {
  const db = fixture()
  for (const board of dashboards('development')) {
    for (const { query } of board.tiles) {
      assert.match(query.source.query, /environment = 'development'/)
      assert.match(query.source.query, /is_trial/)
      db.run({ query })
    }
  }
  assert.doesNotMatch(JSON.stringify(dashboards('production')), /development/)
  assert.throws(() => dashboards('other'))
  db.close()
})

test('DAU, WAU and MAU exclude opens, local trials and the other environment', () => {
  const db = fixture()
  for (const age of [0, 6, 7, 29, 30]) db.add('user' + age, age, 'game_started')
  db.add('user0', 0, 'daily_spark_played')
  db.add('passive', 0, 'app_opened')
  db.add('trial', 0, 'game_started', { is_trial: true })
  db.add('prod', 0, 'game_started', { environment: 'production' })
  assert.deepEqual(db.run(engagement.tiles[0]), [{ dau: 1, wau: 2, mau: 4 }])
  assert.equal(db.run(engagement.tiles[1]).length, 4)
  assert.equal(db.run(engagement.tiles[3])[0].actions, 1)
  db.close()
})

test('retention uses first play, exact calendar returns and mature denominators', () => {
  const db = fixture()
  for (const age of [35, 34, 28, 5]) db.add('return', age, 'daily_spark_played')
  db.add('return', 28, 'game_started')
  db.add('lost', 35, 'game_started')
  db.add('lost', 27, 'card_advanced') // Day eight is not day seven.
  db.add('new', 7, 'game_started')
  db.add('new', 0, 'game_started')
  db.add('old', 90, 'game_started')
  db.add('old', 3, 'game_started')
  const rows = db.run(engagement.tiles[2])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].eligible_d7, 0)
  assert.equal(rows[0].d7_pct, null)
  assert.equal(rows[1].new_installations, 2)
  for (const n of [1, 7, 30]) assert.equal(rows[1][`d${n}_pct`], 50)
  db.close()
})

test('starts are unique, a resumed game matches and abandonment counts toward the average', () => {
  const db = fixture()
  const props = { deck: 'deep', game_length: 10, game_id: 'a' }
  db.add('one', 5, 'game_started', props)
  db.add('one', 5, 'game_started', props)
  db.add('one', 4, 'game_completed', { ...props, cards_played: 10 })
  for (const event of ['game_started', 'game_replayed', 'card_advanced']) {
    db.add('one', 0, event, { ...props, game_id: 'b', cards_played: 2 })
  }
  db.add('two', 0, 'game_completed', { ...props, game_id: 'orphan', cards_played: 10 })
  assert.deepEqual(db.run(decks.tiles[1]), [{
    deck_name: 'deep', starts: 2, completions: 1, completion_pct: 50, avg_cards: 6, replay_starts: 1,
  }])
  assert.equal(db.run(decks.tiles[2])[0].cards_dealt, 10)
  db.close()
})

test('preview stages count once per game and offer taps once per opening and choice', () => {
  const db = fixture()
  const p = { game_id: 'g', deck: 'couples' }
  db.add('a', 1, 'preview_started', p)
  db.add('a', 1, 'preview_completed', p)
  db.add('a', 0, 'preview_started', { ...p, game_id: 'other' })
  for (const source of ['preview_completed', 'preview_reopened']) {
    const opening = { ...p, source, paywall_id: source }
    db.add('a', 1, 'paywall_viewed', opening)
    for (const offer of ['deck', 'lifetime', 'deck']) db.add('a', 1, 'offer_selected', { ...opening, offer })
    db.add('a', 1, 'paywall_dismissed', opening)
  }
  db.add('a', 1, 'offer_selected', { ...p, paywall_id: 'orphan' })
  db.add('a', 1, 'locked_feature_tapped', { feature: 'classic', paywall_id: 'lock' })
  assert.deepEqual(db.run(offers.tiles[0]), [{
    deck_name: 'couples', started: 2, completed: 1, completion_pct: 50, saw_paywall: 1,
    chose_offer: 1, interest_pct: 50,
  }])
  assert.equal(db.run(offers.tiles[1]).length, 2)
  assert.equal(db.run(offers.tiles[1])[0].selection_pct, 100)
  assert.equal(db.run(offers.tiles[2])[0].single_deck, 1)
  assert.equal(db.run(offers.tiles[3])[0].taps, 1)
  db.close()
})

test('provision preflights every query, verifies the saved tiles and can run twice', async () => {
  const boards = []
  let checks = 0
  let writes = 0
  async function api(path, body) {
    if (path === 'query/') {
      checks++
      return { results: [] }
    }
    if (path.startsWith('dashboards/?')) return { results: boards }
    if (!body) return boards[Number(path.split('/')[1]) - 1]
    assert.equal(checks, 12)
    writes++
    if (path === 'dashboards/') {
      const board = { ...body, id: boards.length + 1, tiles: [] }
      boards.push(board)
      return board
    }
    assert.equal(path, 'insights/')
    boards[body.dashboards[0] - 1].tiles.push({ insight: body })
  }
  const run = () => provision(api, '123', 'development', () => {})
  const links = await run()
  assert.equal(links.length, 3)
  assert.deepEqual(await run(), links)
  assert.equal(writes, 15)
  assert.equal(checks, 12)
  assert.ok(boards.every(b => b.tiles.length === 4))
})

test('invalid keys, query failures and dashboard name conflicts do not create reports', async () => {
  assert.throws(() => projectApi('123', 'phc_public'))
  assert.throws(() => projectApi('https://example.com', 'phx_fake'))
  for (const existing of [[], [{ name: engagement.name, tags: [] }]]) {
    let writes = 0
    const api = async (path, body) => {
      if (path === 'query/') return { error: 'invalid' }
      if (body) writes++
      return { results: existing }
    }
    await assert.rejects(provision(api, '123', 'development', () => {}), /validating|unmanaged/)
    assert.equal(writes, 0)
  }
})
