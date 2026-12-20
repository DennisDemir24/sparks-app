import type { Category, Question } from './questions'
import firstDate from './previews/first-date.json'
import couples from './previews/couples.json'
import partyNight from './previews/party-night.json'
import afterDark from './previews/after-dark.json'

// Only the curated samples ship with the free app. Keep the remaining prompts
// in content/premium until they can be delivered after a verified purchase.
function sample<Id extends string>(
  id: Id,
  category: Category,
  cards: { id: number; en: string; sv: string }[],
) {
  return {
    id,
    category,
    total: 40,
    preview: cards.map((card) => ({
      id: card.id,
      category,
      text: card.en,
      sv: card.sv,
      premiumId: id,
    })),
  }
}

export const premiumDecks = [
  sample('first-date', 'icebreakers', firstDate),
  sample('couples', 'deep', couples),
  sample('party-night', 'truthordare', partyNight),
  sample('after-dark', 'erotic', afterDark),
]

export type PremiumDeck = (typeof premiumDecks)[number]
export type PremiumId = PremiumDeck['id']
type PreviewCard = Question & { premiumId: PremiumId; sv: string }

export const previewById = new Map<number, PreviewCard>()
for (const deck of premiumDecks) {
  for (const card of deck.preview) previewById.set(card.id, card)
}

export function premiumDeck(id: string) {
  return premiumDecks.find((deck) => deck.id === id)
}

export function visiblePremiumDecks(hideAdult: boolean) {
  return premiumDecks.filter((deck) => !hideAdult || deck.category !== 'erotic')
}
