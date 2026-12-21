import { Activity, restoreActivity } from './activity'
import { catalog, CustomDeck, restoreDecks } from './custom'
import { company, moods } from './discover'
import { Category, isCategory } from './questions'
import { restoreRound } from './rounds'
import { premiumDeck, PremiumId, previewById } from './premium'
import { Access, canResume, freeAccess } from './access'

export type DeckId = Category | PremiumId | 'favorites' | CustomDeck['id']
export type Round = {
  id: DeckId
  gameKey?: string // Local random seed for matching a resumed round. Never sent.
  order: number[]
  index: number
  played?: number[]
  cycle?: number[] // IDs dealt since the last time this deck ran out of cards
}
export type Settings = {
  tourComplete: boolean
  reminder?: number
  language: 'en' | 'sv'
  withWhom?: (typeof company)[number]
  mood?: (typeof moods)[number]
  name: string
  avatar: Category
  haptics: boolean
  reduced: boolean
  hideAdult: boolean
}
export type Player = {
  activity: Activity
  custom: CustomDeck[]
  settings: Settings
  favorites: number[]
  history: Round[]
}

export function initialPlayer(language: Settings['language']): Player {
  return {
    settings: {
      tourComplete: false,
      language,
      name: '',
      avatar: 'icebreakers',
      haptics: true,
      reduced: false,
      hideAdult: false,
    },
    activity: restoreActivity(undefined, [], 0, 0),
    custom: [],
    favorites: [],
    history: [],
  }
}

function validRound(
  round: Round,
  custom: CustomDeck[],
  questionsById: ReturnType<typeof catalog>,
  access: Access,
) {
  const deck = custom.find((d) => d.id === round?.id)
  const premium = premiumDeck(round?.id)
  return (
    round &&
    (isCategory(round.id) || !!deck || !!premium || round.id === 'favorites') &&
    Array.isArray(round.order) &&
    round.order.length > 0 &&
    Number.isInteger(round.index) &&
    round.index >= 0 &&
    round.index <= round.order.length &&
    new Set(round.order).size === round.order.length &&
    round.order.every(
      (key) =>
        questionsById.has(key) &&
        (round.id === 'favorites' ||
          deck?.cards.some((q) => q.id === key) ||
          (premium
            ? (previewById.get(key) ?? access.extras.get(key))?.premiumId === premium.id
            : !previewById.has(key) &&
              !access.extras.has(key) &&
              questionsById.get(key)?.category === round.id)),
    )
  )
}

export function restorePlayer(
  data: Partial<Player>,
  defaults: Player,
  access = freeAccess,
): Player {
  const settings = { ...defaults.settings }
  const raw = data?.settings
  // Profiles saved before the tour existed belong to returning players.
  settings.tourComplete = typeof raw?.tourComplete === 'boolean' ? raw.tourComplete : !!raw
  if (raw) {
    if ([9, 14, 19, 21].includes(raw.reminder ?? -1)) settings.reminder = raw.reminder
    settings.mood = moods.find((value) => value === raw.mood)
    settings.withWhom = company.find((value) => value === raw.withWhom)
    if (raw.language === 'en' || raw.language === 'sv') settings.language = raw.language
    if (isCategory(raw.avatar)) settings.avatar = raw.avatar
    if (typeof raw.name === 'string') settings.name = raw.name.slice(0, 30)
    for (const key of ['haptics', 'reduced', 'hideAdult'] as const) {
      if (typeof raw[key] === 'boolean') settings[key] = raw[key]
    }
  }
  const custom = restoreDecks(data?.custom, access.extras)
  const questionsById = catalog(custom, access.extras)
  const favorites = Array.isArray(data?.favorites)
    ? [...new Set(data.favorites.filter((id) => questionsById.has(id)))]
    : []
  const saved = Array.isArray(data?.history)
    ? data.history.filter((r) => validRound(r, custom, questionsById, access))
    : []
  const activity = restoreActivity(data?.activity, saved, custom.length, favorites.length)
  const history = saved.map(restoreRound)
  return { custom, settings, favorites, history, activity }
}

export function visibleLibrary(
  { settings, history, favorites, custom }: Player,
  access = freeAccess,
) {
  const questionsById = catalog(custom, access.extras)
  const saved = new Set([...favorites, ...custom.flatMap((deck) => deck.cards.map((q) => q.id))])
  for (const id of questionsById.keys()) {
    if (!access.allowed.has(id) && !saved.has(id)) questionsById.delete(id)
  }
  const visible = (id: number) =>
    questionsById.has(id) && (!settings.hideAdult || questionsById.get(id)?.category !== 'erotic')
  const ids = favorites.filter(visible)
  const decks = custom.filter((d) => d.cards.every((q) => visible(q.id)))
  const rounds = history.filter((round) => {
    if (!canResume(access, round)) return false
    if (round.id.startsWith('custom-')) return decks.some((d) => d.id === round.id)
    if (round.id !== 'favorites') return round.order.every(visible)
    return round.order.every((id) => ids.includes(id))
  })
  return { ids, rounds, custom: decks, questionsById }
}
