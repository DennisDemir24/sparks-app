import type { DeckId, Round } from './progress'
import type { CustomDeck } from './custom'
import { Category, decks, isCategory, Question, questionsById } from './questions'
import { premiumDeck, premiumDecks, PremiumId } from './premium'
import { dealRound, quickSize } from './rounds'

export type StoreId = Category | PremiumId
export type Plan = 'free' | 'plus' | StoreId
export type Collections = Record<PremiumId, { id: number; en: string; sv: string }[]>
export const customLimit = 2

// Curate by stable ID so new cards and language changes never rotate the free selection.
const freeIds: Record<Category, number[]> = {
  icebreakers: [
    201, 202, 205, 206, 210, 214, 216, 219, 224, 228, 230, 235, 244, 249, 257, 269, 277, 288, 293,
    517,
  ],
  deep: [2, 6, 11, 16, 19, 24, 28, 33, 38, 46, 65, 75, 96, 99, 510],
  wouldyourather: [
    301, 302, 308, 310, 315, 317, 320, 327, 333, 337, 342, 352, 361, 366, 376, 386, 397, 522, 528,
    530,
  ],
  truthordare: [407, 411, 416, 419, 420, 425, 428, 432, 437, 442, 447, 458, 467, 481, 498],
  erotic: [104, 109, 115, 117, 120, 132, 143, 156, 169, 178],
}
export const freeDecks = Object.fromEntries(
  Object.entries(freeIds).map(([id, ids]) => [id, ids.map((key) => questionsById.get(key)!)]),
) as Record<Category, Question[]>

export function offerFor(id: DeckId) {
  if (isCategory(id)) {
    return { id, category: id, total: decks[id].length, preview: freeDecks[id] }
  }
  return premiumDeck(id)
}
export type Offer = NonNullable<ReturnType<typeof offerFor>>

export function createAccess(...[plan, collections]: ['free'] | [Plan, Collections]) {
  const full = (id: DeckId) => plan === 'plus' || plan === id
  const regular = { ...freeDecks }
  for (const id of Object.keys(regular) as Category[]) {
    if (full(id)) regular[id] = decks[id]
  }
  const premium = new Map<PremiumId, Question[]>()
  const extras = new Map<number, Question & { premiumId: PremiumId; sv: string }>()
  for (const deck of premiumDecks) {
    const cards: Question[] = [...deck.preview]
    if (full(deck.id) && collections) {
      for (const { id, en, sv } of collections[deck.id]) {
        const card = { id, text: en, category: deck.category, premiumId: deck.id, sv }
        extras.set(id, card)
        cards.push(card)
      }
    }
    premium.set(deck.id, cards)
  }
  const allowed = new Set([...Object.values(regular), ...premium.values()].flat().map((q) => q.id))
  return { plan, full, regular, premium, extras, allowed }
}

export type Access = ReturnType<typeof createAccess>
export const freeAccess = createAccess('free')

export function canCreate(access: Access, custom: CustomDeck[]) {
  return access.plan === 'plus' || custom.length < customLimit
}

export function canSaveDeck(access: Access, custom: CustomDeck[], next: CustomDeck) {
  const old = custom.find((deck) => deck.id === next.id)
  if (!old && !canCreate(access, custom)) return false
  // Edits and copies may keep cards already saved in a personal deck.
  return next.cards.every(
    (card) =>
      card.id < 0 ||
      access.allowed.has(card.id) ||
      custom.some((d) => d.cards.some((q) => q.id === card.id)),
  )
}

export function canResume(access: Access, round: Round) {
  if (!access.full(round.id) && round.order.length > quickSize) return false
  const offer = offerFor(round.id)
  // Saved personal decks and favorites keep their original cards.
  return !offer || round.order.every((id) => access.allowed.has(id))
}

export function startRound(
  access: Access,
  id: DeckId,
  source: Question[],
  count: number,
  previous?: Round,
) {
  const premium = premiumDeck(id)
  const pool = isCategory(id)
    ? access.regular[id]
    : premium
      ? access.premium.get(premium.id)!
      : source
  return dealRound(id, pool, access.full(id) ? count : Math.min(count, quickSize), previous)
}
