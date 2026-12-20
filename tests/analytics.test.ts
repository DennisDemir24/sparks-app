import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { createAnalytics } from '../services/analytics'

function fixture() {
  const values = new Map<string, string>()
  const calls: { url: string; init?: RequestInit }[] = []
  let ids = 0
  const options: Parameters<typeof createAnalytics>[0] = {
    token: 'phc_test',
    development: false,
    platform: 'ios',
    newId: () => `12345678-1234-4abc-8123-00000000000${++ids}`,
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
  const id = [...values.values()][0]
  assert.deepEqual(JSON.parse(String(init?.body)), {
    event: 'app_opened',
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
  assert.notEqual([...values.values()][0], id)
  assert.equal(calls.length, 2)
})

test('reset during restore or enable cannot send an event or retain consent', async () => {
  const { options, calls, values } = fixture()
  for (const action of ['restore', 'enable'] as const) {
    values.set('sparks.analytics.v1', options.newId())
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
