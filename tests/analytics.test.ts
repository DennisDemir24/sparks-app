import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { createAnalytics } from '../services/analytics'
import { freeAccess } from '../data/access'
import { saveRound } from '../data/activity'
import { initialPlayer, restorePlayer, type Round } from '../data/progress'
import { gameplayEvents, type RoundAction } from '../services/gameplay'
import { trialAccess } from '../data/trial'

function fixture() {
  const values = new Map<string, string>()
  const calls: { url: string; init?: RequestInit }[] = []
  let ids = 0
  const options: Parameters<typeof createAnalytics>[0] = {
    token: 'phc_test',
    development: false,
    platform: 'ios',
    newId: () => `12345678-1234-4abc-8123-00000000000${++ids}`,
    gameId: (seed, installation) => `game-${seed.slice(-2)}-${installation.slice(-2)}`,
    storage: {
      getItem: async (key) => values.get(key) ?? null,
      setItem: async (key, value) => { values.set(key, value) },
      removeItem: async (key) => { values.delete(key) },
    },
    request: async (url, init) => {
      calls.push({ url: String(url), init })
      return new Response()
    },
  }
  return { options, values, calls }
}

test('first run, invalid saved consent and missing or private tokens fail closed', async () => {
  const { options, values, calls } = fixture()
  assert.equal(await createAnalytics(options).sync('restore'), false)
  assert.equal(values.size, 0)
  values.set('sparks.analytics.v1', 'A player name')
  assert.equal(await createAnalytics(options).sync('restore'), false)
  // Phase 1's app-open permission does not cover gameplay.
  values.set('sparks.analytics.v1', options.newId())
  assert.equal(await createAnalytics(options).sync('restore'), false)
  // Phase 2 did not include offer interactions.
  values.set('sparks.analytics.v1', 'gameplay-v1:' + options.newId())
  assert.equal(await createAnalytics(options).sync('restore'), false)
  assert.equal(values.size, 0)
  for (const token of ['', undefined, 'phx_private', 'phs_secret']) {
    const analytics = createAnalytics({ ...options, token })
    assert.equal(await analytics.sync('enable'), false)
    assert.equal(analytics.configured, false)
  }
  assert.equal(calls.length, 0)
})

test('local preview never sends or grants consent to a configured project', async () => {
  const { options, calls } = fixture()
  const dev = { ...options, development: true }
  assert.equal(await createAnalytics({ ...dev, token: '' }).sync('enable'), true)
  assert.equal(await createAnalytics(dev).sync('restore'), false)
  assert.equal(calls.length, 0)
})

test('opt-in sends a minimal EU event once per launch, with a stable ID until revoked', async () => {
  const { options, calls, values } = fixture()
  const analytics = createAnalytics(options)
  assert.equal(await analytics.sync('enable'), true)
  assert.equal(await analytics.sync('restore'), true)
  assert.equal(calls.length, 1)
  const { url, init } = calls[0]
  assert.equal(url, 'https://eu.i.posthog.com/i/v0/e/')
  assert.equal(init?.credentials, 'omit')
  assert.equal(init?.referrerPolicy, 'no-referrer')
  const id = JSON.parse(String(init?.body)).distinct_id
  assert.equal([...values.values()][0], 'gameplay-paywall-v1:' + id)
  const timestamp = JSON.parse(String(init?.body)).timestamp
  assert.ok(Number.isFinite(Date.parse(timestamp)))
  assert.deepEqual(JSON.parse(String(init?.body)), {
    event: 'app_opened',
    timestamp,
    distinct_id: id,
    api_key: 'phc_test',
    properties: {
      platform: 'ios',
      environment: 'production',
      $geoip_disable: true,
      $process_person_profile: false,
    },
  })
  const next = createAnalytics(options)
  assert.equal(await next.sync('restore'), true)
  assert.equal(calls.length, 2)
  assert.equal(JSON.parse(String(calls[1].init?.body)).distinct_id, id)
  assert.equal(await next.sync('disable'), false)
  assert.equal(values.size, 0)
  assert.equal(await createAnalytics(options).sync('restore'), false)
  assert.equal(calls.length, 2)
  await next.sync('enable')
  assert.notEqual([...values.values()][0], 'gameplay-paywall-v1:' + id)
  assert.equal(calls.length, 2)
})

test('reset during restore or enable cannot send an event or retain consent', async () => {
  const { options, calls, values } = fixture()
  for (const action of ['restore', 'enable'] as const) {
    values.set('sparks.analytics.v1', 'gameplay-paywall-v1:' + options.newId())
    const analytics = createAnalytics(options)
    const loading = analytics.sync(action)
    await Promise.resolve()
    await Promise.all([loading, analytics.sync('disable')])
    assert.equal(values.size, 0)
    assert.equal(calls.length, 0)
  }
})

test('revoking consent cancels an outstanding request', async () => {
  const { options, values } = fixture()
  let signal: AbortSignal | undefined
  options.request = async (_, init) => new Promise((_, reject) => {
    signal = init?.signal ?? undefined
    signal?.addEventListener('abort', () => reject(new Error('aborted')))
  })
  const analytics = createAnalytics(options)
  await analytics.sync('enable')
  assert.equal(signal?.aborted, false)
  const revoke = analytics.sync('disable')
  assert.equal(signal?.aborted, true)
  await revoke
  assert.equal(values.size, 0)
})

test('failed writes never opt in, and network failures do not block later opt-out', async () => {
  const { options, calls } = fixture()
  const write = options.storage.setItem
  options.storage.setItem = async () => { throw new Error('storage unavailable') }
  const analytics = createAnalytics(options)
  await assert.rejects(analytics.sync('enable'), /storage unavailable/)
  assert.equal(calls.length, 0)
  options.storage.setItem = write
  options.request = async () => { throw new Error('offline') }
  const offline = createAnalytics(options)
  assert.equal(await offline.sync('enable'), true)
  assert.equal(await offline.sync('disable'), false)
})

const context = { access: freeAccess, language: 'sv', trial: false } as const

test('round events follow credited progress through backtracking, reshuffles, restores and replay', () => {
  let player = initialPlayer('sv')
  const round: Round = { id: 'deep', index: 0, order: [1, 2, 3] }
  function move(index: number, action: RoundAction = 'move') {
    const before = player.activity
    player = saveRound(player, { ...round, index }, 1, action !== 'move')
    return gameplayEvents({
      type: 'round', action, before, after: player.activity, round: player.history[0],
    }, context)
  }
  assert.deepEqual(move(0, 'start'), [{
    event: 'game_started',
    properties: {
      deck: 'deep', game_length: 3, is_preview: false, language: 'sv',
      access_type: 'free', is_trial: false,
    },
  }])
  assert.equal(move(1)[0].properties.cards_played, 1)
  assert.deepEqual(move(0), [])
  assert.deepEqual(move(1), [])
  round.order = [1, 3, 2]
  assert.deepEqual(move(1), [])
  player = restorePlayer(JSON.parse(JSON.stringify(player)), initialPlayer('sv'))
  assert.equal(move(2)[0].properties.cards_played, 2)
  const last = move(3)
  assert.deepEqual(last.map((e) => e.event), ['card_advanced', 'game_completed'])
  assert.equal(last[1].properties.cards_played, 3)
  assert.deepEqual(move(3), [])
  assert.deepEqual(move(0, 'replay').map((e) => e.event), ['game_started', 'game_replayed'])
  assert.equal(move(1)[0].properties.cards_played, 1)
})

test('custom decks are generic, previews are labeled, and adult and mixed adult rounds are excluded', () => {
  const before = initialPlayer('en').activity
  const start = (id: Round['id'], order: number[], access = freeAccess) => gameplayEvents({
    type: 'round', action: 'start', before, after: before,
    round: { id, order, index: 0 },
  }, { access, language: 'en', trial: access !== freeAccess })
  assert.deepEqual(start('erotic', [401]), [])
  assert.deepEqual(start('after-dark', [1301]), [])
  assert.deepEqual(start('favorites', [201, 1301]), [])
  assert.deepEqual(start('custom-8765', [201, 1301]), [])
  const custom = start('custom-8765', [-12345])
  assert.equal(custom[0].properties.deck, 'custom')
  assert.doesNotMatch(JSON.stringify(custom), /8765|12345/)
  assert.equal(start('favorites', [201])[0].properties.deck, 'favorites')
  const preview = start('first-date', [1001, 1002, 1003, 1004, 1005])
  assert.equal(preview[0].properties.is_preview, true)
  assert.equal(preview[0].properties.game_length, 5)
  const single = start('couples', [1101], trialAccess('couples'))[0].properties
  assert.equal(single.is_preview, false)
  assert.equal(single.access_type, 'single_deck')
  assert.equal(single.is_trial, true)
  assert.equal(start('deep', [1], trialAccess('plus'))[0].properties.access_type, 'plus')
})

test('game IDs survive a saved round, rotate on re-consent and never expose the local seed', async () => {
  const { options, calls } = fixture()
  const analytics = createAnalytics(options)
  assert.equal(analytics.newGameKey(), undefined)
  analytics.gameplay({ type: 'daily' }, context)
  assert.equal(calls.length, 0)
  await analytics.sync('enable')
  const gameKey = analytics.newGameKey()!
  const round: Round = { id: 'deep', order: [1], index: 0, gameKey }
  const state = saveRound(initialPlayer('sv'), round, 9, true)
  const input = {
    type: 'round', action: 'start', round, before: state.activity, after: state.activity,
  } as const
  analytics.gameplay(input, context)
  const event = (index: number) => JSON.parse(String(calls[index].init?.body))
  const id = event(1).properties.game_id
  assert.ok(id)
  const saved = restorePlayer(JSON.parse(JSON.stringify(state)), initialPlayer('sv'))
  const next = createAnalytics(options)
  await next.sync('restore')
  const done = saveRound(saved, { ...saved.history[0], index: 1 }, 9)
  next.gameplay({ ...input, action: 'move', round: done.history[0], after: done.activity }, context)
  assert.equal(event(3).properties.game_id, id)
  assert.equal(event(4).properties.game_id, id)
  assert.equal(event(4).event, 'game_completed')
  await next.sync('disable')
  next.gameplay({ type: 'create' }, context)
  assert.equal(calls.length, 5)
  await next.sync('enable')
  next.gameplay(input, context)
  assert.notEqual(event(5).properties.game_id, id)
  assert.equal(calls.some(({ init }) => String(init?.body).includes(gameKey)), false)
})

test('daily, favorite and creation events have no card or deck details', () => {
  const events = (['daily', 'favorite', 'create'] as const).flatMap((type) =>
    gameplayEvents({ type }, context),
  )
  assert.deepEqual(events.map((e) => e.event), [
    'daily_spark_played', 'card_favorited', 'custom_deck_created',
  ])
  for (const e of events) assert.deepEqual(e.properties, { language: 'sv', is_trial: false })
})

test('opt-out aborts every concurrent event and blocks subsequent sends', async () => {
  const { options } = fixture()
  const signals: AbortSignal[] = []
  options.request = async (_, init) => new Promise((_, reject) => {
    signals.push(init!.signal!)
    init!.signal!.addEventListener('abort', () => reject(new Error('aborted')))
  })
  const analytics = createAnalytics(options)
  await analytics.sync('enable')
  analytics.gameplay({ type: 'daily' }, context)
  analytics.gameplay({ type: 'favorite' }, context)
  const revoking = analytics.sync('disable')
  analytics.gameplay({ type: 'create' }, context)
  assert.equal(signals.length, 3)
  assert.ok(signals.every((s) => s.aborted))
  await revoking
})

test('premium previews and their automatic paywall share a game ID and reopens get a new view ID', async () => {
  const { options, calls } = fixture()
  const analytics = createAnalytics(options)
  await analytics.sync('enable')
  const round: Round = {
    id: 'couples', order: [1101, 1102, 1103, 1104, 1105], index: 0,
    gameKey: analytics.newGameKey(),
  }
  let player = initialPlayer('sv')
  function move(index: number, action: RoundAction) {
    const before = player.activity
    player = saveRound(player, { ...round, index }, 1, action !== 'move')
    analytics.gameplay({
      type: 'round', action, before, after: player.activity, round: player.history[0],
    }, context)
  }
  move(0, 'start')
  move(1, 'move')
  move(0, 'move')
  for (let i = 1; i <= 5; i++) move(i, 'move')
  const view = analytics.paywall({ source: 'preview_completed', round: player.history[0] }, context)
  view.show()
  view.show()
  view.select('deck')
  view.select('deck')
  view.select('lifetime')
  view.close('later')
  view.close('system')
  view.show()
  const reopened = analytics.paywall({ source: 'preview_reopened', round: player.history[0] }, context)
  reopened.show()
  reopened.close('close')
  const events = calls.slice(1).map(({ init }) => JSON.parse(String(init?.body)))
  assert.deepEqual(events.map((e) => e.event), [
    'game_started', 'preview_started', ...Array(5).fill('card_advanced'),
    'game_completed', 'preview_completed', 'paywall_viewed', 'offer_selected',
    'offer_selected', 'paywall_dismissed', 'paywall_viewed', 'paywall_dismissed',
  ])
  const game = events[0].properties.game_id
  assert.ok(game)
  assert.ok(events.every((e) => e.properties.game_id === game && e.properties.deck === 'couples'))
  const props = events.slice(9).map((e) => e.properties)
  assert.ok(props[0].paywall_id)
  assert.equal(props[0].source, 'preview_completed')
  assert.equal(props[0].offer, undefined)
  assert.ok(props.slice(0, 4).every((p) => p.paywall_id === props[0].paywall_id))
  assert.equal(props[1].offer, 'deck')
  assert.equal(props[2].offer, 'lifetime')
  assert.equal(props[3].method, 'later')
  assert.equal(props[3].last_offer, 'lifetime')
  assert.notEqual(props[4].paywall_id, props[0].paywall_id)
  assert.equal(props[4].source, 'preview_reopened')
  assert.equal(props[5].last_offer, 'none')
  move(0, 'replay')
  assert.deepEqual(calls.slice(-3).map((c) => JSON.parse(String(c.init?.body)).event), [
    'game_started', 'preview_started', 'game_replayed',
  ])
})

test('full premium games do not count as previews', () => {
  const before = initialPlayer('en').activity
  const access = trialAccess('plus')
  const round: Round = { id: 'couples', order: [1101], index: 0 }
  const events = (['start', 'move'] as const).flatMap((action) =>
    gameplayEvents({
      type: 'round', action, before, after: { ...before, games: 1, cards: 1 }, round,
    }, { ...context, access, trial: true }),
  )
  assert.deepEqual(events.map((e) => e.event), ['game_started', 'card_advanced', 'game_completed'])
})

test('locked feature taps are attributed before display, including fast close and local test actions', async () => {
  const { options, calls } = fixture()
  const analytics = createAnalytics(options)
  await analytics.sync('enable')
  for (const [entry, feature] of [
    [{ source: 'locked_length', deck: 'deep', length: 'classic' }, 'classic'],
    [{ source: 'locked_length', deck: 'deep', length: 'extended' }, 'extended'],
    [{ source: 'unlock_deck', deck: 'deep' }, 'full_deck'],
    [{ source: 'custom_create' }, 'custom_deck_limit'],
    [{ source: 'custom_duplicate' }, 'custom_deck_limit'],
  ] as const) {
    const count = calls.length
    const session = analytics.paywall(entry, context)
    assert.equal(calls.length, count + 1)
    session.close('system')
    session.show()
    const events = calls.slice(count).map(({ init }) => JSON.parse(String(init?.body)))
    assert.deepEqual(events.map((e) => e.event), [
      'locked_feature_tapped', 'paywall_viewed', 'paywall_dismissed',
    ])
    assert.ok(events.every((e) => e.properties.feature === feature && e.properties.source === entry.source))
    assert.equal(events[2].properties.method, 'system')
  }
  const count = calls.length
  const session = analytics.paywall({ source: 'profile' }, context)
  session.show()
  session.close('test')
  session.close('later')
  assert.equal(calls.length, count + 1)
  assert.equal(JSON.parse(String(calls[count].init?.body)).event, 'paywall_viewed')
})

test('paywall tracking respects consent changes and excludes adult and private activity', async () => {
  const { options, calls } = fixture()
  const analytics = createAnalytics(options)
  analytics.paywall({ source: 'profile' }, context).show()
  assert.equal(calls.length, 0)
  await analytics.sync('enable')
  for (const entry of [
    { source: 'private' },
    { source: 'unlock_deck', deck: 'erotic' },
    { source: 'preview_picker', deck: 'after-dark' },
    { source: 'preview_completed', round: { id: 'after-dark', order: [1301], index: 1 } },
    { source: 'game_completed', round: { id: 'custom-574', order: [201, 1301], index: 2 } },
  ] satisfies Parameters<typeof analytics.paywall>[0][]) {
    const session = analytics.paywall(entry, context)
    session.show()
    session.select('deck')
    session.close('close')
  }
  assert.equal(calls.length, 1)
  const open = analytics.paywall({ source: 'preview_picker', deck: 'couples' }, context)
  open.show()
  await analytics.sync('disable')
  open.select('deck')
  await analytics.sync('enable')
  open.close('later')
  assert.equal(calls.length, 2)
})
