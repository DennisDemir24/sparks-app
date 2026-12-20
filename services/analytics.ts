import { gameplayEvents, type GameplayAction, type GameplayContext, type GameplayEvent } from './gameplay'
import { createPaywallSession, type PaywallEntry, type PaywallEvent } from './paywall'

// Keep consent out of game saves, including temporary Plus trials and their rollbacks.
// Earlier versions did not include paywall interactions.
const consentPrefix = 'gameplay-paywall-v1:'
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type Options = {
  storage: {
    getItem(key: string): Promise<string | null>
    setItem(key: string, value: string): Promise<void>
    removeItem(key: string): Promise<void>
  }
  newId: () => string
  gameId: (seed: string, installation: string) => string
  platform: string
  development: boolean
  token?: string
  request: typeof fetch
}

export function createAnalytics({ storage, newId, gameId, platform, development, token, request }: Options) {
  const key = development ? 'sparks.analytics.dev.v1' : 'sparks.analytics.v1'
  const project = token?.trim()
  const configured = !!project && /^phc_[a-zA-Z0-9_-]+$/.test(project)
  let distinctId: string | null = null
  const pending = new Set<AbortController>()
  let opened = false
  let revision = 0
  let queue = Promise.resolve()

  // Only explicitly supported events can leave the app. No automatic screen,
  // URL, tap or profile collection, and no offline queue to replay after opt-out.
  async function track(
    event: 'app_opened' | GameplayEvent['event'] | PaywallEvent,
    properties: Record<string, string | number | boolean> = {},
  ) {
    if (!distinctId) return
    if (!configured) {
      if (development) console.info('[Sparks analytics] Local preview only:', event, properties)
      return
    }
    const controller = new AbortController()
    pending.add(controller)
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
          timestamp: new Date().toISOString(),
          distinct_id: distinctId,
          properties: {
            ...properties,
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
      pending.delete(controller)
    }
  }

  function stop() {
    revision++
    distinctId = null
    for (const controller of pending) controller.abort()
    pending.clear()
  }

  function randomKey() {
    if (!distinctId || !configured) return
    try {
      return newId()
    } catch {
      // Analytics must never prevent a game from starting.
      return undefined
    }
  }

  function scopedGameId(seed?: string) {
    // Namespace by installation so a resumed game can't link two opt-ins.
    if (distinctId && configured && seed && uuidPattern.test(seed)) {
      try {
        return gameId(seed, distinctId)
      } catch {
        // A missing UUID implementation only affects grouping in PostHog.
      }
    }
  }

  function gameplay(input: GameplayAction, context: GameplayContext) {
    if (!distinctId) return
    const events = gameplayEvents(input, context)
    if (!events.length) return
    const id = scopedGameId(input.type === 'round' ? input.round.gameKey : undefined)
    for (const { event, properties } of events) {
      void track(event, id ? { ...properties, game_id: id } : properties)
    }
  }

  function paywall(entry: PaywallEntry, context: GameplayContext) {
    const version = revision
    const seed = 'round' in entry ? entry.round.gameKey : undefined
    let viewId: string | undefined
    return createPaywallSession(entry, context, (event, properties) => {
      if (!distinctId || revision !== version) return
      viewId ??= randomKey()
      const id = scopedGameId(seed)
      void track(event, {
        ...properties,
        ...(viewId && { paywall_id: viewId }),
        ...(id && { game_id: id }),
      })
    })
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
      let id: string
      if (action === 'restore') {
        const saved = await storage.getItem(key)
        if (!saved?.startsWith(consentPrefix)) {
          if (saved) await storage.removeItem(key)
          return false
        }
        id = saved.slice(consentPrefix.length)
      } else {
        id = configured ? newId() : 'preview'
      }
      if (version !== revision || !id) return false
      // A local preview never grants permission to start sending after setup.
      if (configured ? !uuidPattern.test(id) : id !== 'preview') return false
      if (action === 'enable') await storage.setItem(key, consentPrefix + id)
      if (version !== revision) return false
      distinctId = id
      if (!opened) {
        opened = true
        void track('app_opened')
      }
      return true
    })
    // Keep subsequent actions usable after a storage error. The caller handles the failure.
    queue = operation.then(() => undefined, () => undefined)
    return operation
  }

  return { sync, stop, configured, gameplay, newGameKey: randomKey, paywall }
}
