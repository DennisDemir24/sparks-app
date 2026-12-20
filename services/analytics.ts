// Keep consent out of game saves, including temporary Plus trials and their rollbacks.
// The presence of a valid random ID is the opt-in. Removing it also forgets the ID.
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type Options = {
  storage: {
    getItem(key: string): Promise<string | null>
    setItem(key: string, value: string): Promise<void>
    removeItem(key: string): Promise<void>
  }
  newId: () => string
  platform: string
  development: boolean
  token?: string
  request: typeof fetch
}

export function createAnalytics({ storage, newId, platform, development, token, request }: Options) {
  const key = development ? 'sparks.analytics.dev.v1' : 'sparks.analytics.v1'
  const project = token?.trim()
  const configured = !!project && /^phc_[a-zA-Z0-9_-]+$/.test(project)
  let distinctId: string | null = null
  let pending: AbortController | undefined
  let opened = false
  let revision = 0
  let queue = Promise.resolve()

  // Only explicitly supported events can leave the app. No automatic screen,
  // URL, tap or profile collection, and no offline queue to replay after opt-out.
  async function track(event: 'app_opened') {
    if (!distinctId || !configured || event !== 'app_opened') return
    const controller = new AbortController()
    pending = controller
    const timeout = setTimeout(() => controller.abort(), 10000)
    try {
      const result = await request('https://eu.i.posthog.com/i/v0/e/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
        body: JSON.stringify({
          api_key: project,
          event,
          distinct_id: distinctId,
          properties: {
            platform,
            environment: development ? 'development' : 'production',
            $process_person_profile: false,
            $geoip_disable: true,
          },
        }),
      })
      if (development) console.info('[Sparks analytics]', event, result.status)
    } catch {
      if (development && !controller.signal.aborted) console.warn('[Sparks analytics] Request failed')
    } finally {
      clearTimeout(timeout)
      if (pending === controller) pending = undefined
    }
  }

  function stop() {
    revision++
    distinctId = null
    pending?.abort()
  }

  // Serialize writes, but revoke in memory immediately, even during a slow restore.
  function sync(action: 'restore' | 'enable' | 'disable') {
    if (action === 'disable') stop()
    const version = ++revision
    const operation = queue.then(async () => {
      if (action === 'disable') {
        await storage.removeItem(key)
        return false
      }
      if (!configured && !development) return false
      const id = action === 'restore'
        ? await storage.getItem(key)
        : configured ? newId() : 'preview'
      if (version !== revision || !id) return false
      // A local preview never grants permission to start sending after setup.
      if (configured ? !uuidPattern.test(id) : id !== 'preview') return false
      if (action === 'enable') await storage.setItem(key, id)
      if (version !== revision) return false
      distinctId = id
      if (!opened) {
        opened = true
        if (configured) void track('app_opened')
        else console.info('[Sparks analytics] Local preview only: app_opened')
      }
      return true
    })
    // Keep subsequent actions usable after a storage error. The caller handles the failure.
    queue = operation.then(() => undefined, () => undefined)
    return operation
  }

  return { sync, stop, configured }
}
