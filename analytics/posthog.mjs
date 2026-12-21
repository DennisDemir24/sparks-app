import { dashboards } from './dashboards.mjs'

const host = 'https://eu.posthog.com'

export function projectApi(project, key, request = fetch) {
  if (!/^[1-9][0-9]*$/.test(project)) throw new Error('Use a numeric PostHog EU project ID.')
  if (!/^phx_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error('Use a PostHog personal API key (phx_), separate from the public Expo project token.')
  }
  return async (path, body) => {
    const response = await request(`${host}/api/projects/${project}/${path}`, {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      const detail = typeof error.detail === 'string' ? error.detail.replaceAll(key, '[redacted]') : ''
      throw new Error(`PostHog ${response.status} for ${path}. ${detail.slice(0, 300)}`)
    }
    return response.json()
  }
}

async function listBoards(api) {
  const boards = []
  while (true) {
    const page = await api(`dashboards/?limit=100&offset=${boards.length}`)
    boards.push(...page.results)
    if (!page.next) return boards
    if (!page.results.length) throw new Error('Could not load the next page of dashboards.')
  }
}

async function insightNames(api, id) {
  const board = await api(`dashboards/${id}/?omit_tile_results=true`)
  if (!Array.isArray(board.tiles)) throw new Error('Could not verify the dashboard tiles.')
  return new Set(board.tiles.flatMap(({ insight, deleted }) =>
    !deleted && insight && !insight.deleted ? [insight.name] : [],
  ))
}

export async function provision(api, project, environment, log = console.log) {
  const boards = dashboards(environment)
  const existing = await listBoards(api)
  const plan = []
  for (const board of boards) {
    const matches = existing.filter((d) => !d.deleted && d.tags?.includes(board.tag))
    if (matches.length > 1 || (!matches.length && existing.some((d) => !d.deleted && d.name === board.name))) {
      throw new Error(`Ambiguous or unmanaged dashboard: ${board.name}. Check its tags before retrying.`)
    }
    const id = matches[0]?.id
    const names = id ? await insightNames(api, id) : new Set()
    const missing = board.tiles.filter((tile) => !names.has(tile.name))
    plan.push({ board, id, missing })
  }

  // Check all new queries before creating anything. Never persist or print event data.
  for (const { missing } of plan) {
    for (const tile of missing) {
      log(`Checking ${tile.name}`)
      const result = await api('query/', {
        name: `Sparks validation · ${tile.name}`,
        query: tile.query.source,
        async: false,
      })
      if (!Array.isArray(result.results) || result.error) {
        throw new Error(`PostHog did not finish validating ${tile.name}. Retry before publishing.`)
      }
    }
  }

  const links = []
  for (const { board, id, missing } of plan) {
    const dashboardId = id ?? (await api('dashboards/', {
      name: board.name, description: board.description, tags: [board.tag],
    })).id
    if (!Number.isSafeInteger(dashboardId)) throw new Error('Missing PostHog dashboard ID.')
    for (const tile of missing) {
      log(`Adding ${tile.name}`)
      await api('insights/', { ...tile, dashboards: [dashboardId] })
    }
    const names = await insightNames(api, dashboardId)
    for (const tile of board.tiles) {
      if (!names.has(tile.name)) throw new Error(`Could not verify ${tile.name} on dashboard ${dashboardId}.`)
    }
    const link = `${host}/project/${project}/dashboard/${dashboardId}`
    links.push(link)
    log(`${board.name} · ${missing.length} added · ${link}`)
  }
  return links
}
