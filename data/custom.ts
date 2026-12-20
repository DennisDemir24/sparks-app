import { Category, isCategory, Question, questionsById } from './questions'
import { previewById } from './premium'

export type CustomDeck = {
  id: `custom-${string}`
  name: string
  cover: Category
  color: Category
  cards: Question[]
}

// A duplicate can allocate many card IDs in the same millisecond.
let lastId = 0
function nextId() {
  lastId = Math.max(Date.now(), lastId + 1)
  return lastId
}
export function authoredCardId() {
  return -nextId()
}

export function newDeck(): CustomDeck {
  return {
    id: `custom-${nextId()}`,
    name: '',
    cover: 'icebreakers',
    color: 'icebreakers',
    cards: [],
  }
}

// Built-in prompts have positive IDs. Keep authored cards independent across copies.
export function copyDeck(deck: CustomDeck, name: string): CustomDeck {
  return {
    ...deck,
    id: newDeck().id,
    name: name.slice(0, 40),
    cards: deck.cards.map((q) => (q.id > 0 ? q : { ...q, id: authoredCardId() })),
  }
}
export function restoreDecks(input: unknown, extras?: ReadonlyMap<number, Question>): CustomDeck[] {
  if (!Array.isArray(input)) return []
  const seen = new Set<string>()
  const authored = new Set<number>()
  const decks: CustomDeck[] = []
  for (const d of input) {
    if (
      !d ||
      typeof d.id !== 'string' ||
      !/^custom-\d+$/.test(d.id) ||
      seen.has(d.id) ||
      typeof d.name !== 'string' ||
      !d.name.trim() ||
      !isCategory(d.cover) ||
      !isCategory(d.color) ||
      !Array.isArray(d.cards)
    )
      continue
    const cards = new Map<number, Question>()
    for (const card of d.cards) {
      if (!Number.isSafeInteger(card?.id)) continue
      const builtIn = questionsById.get(card.id) ?? extras?.get(card.id)
      if (builtIn) cards.set(card.id, builtIn)
      else if (
        card.id < 0 &&
        !authored.has(card.id) &&
        typeof card.text === 'string' &&
        card.text.trim()
      ) {
        authored.add(card.id)
        cards.set(card.id, { id: card.id, text: card.text, category: 'icebreakers' })
      }
    }
    if (cards.size) {
      seen.add(d.id)
      decks.push({
        id: d.id,
        name: d.name,
        cover: d.cover,
        color: d.color,
        cards: [...cards.values()],
      })
    }
  }
  return decks
}

export function catalog(custom: CustomDeck[], extras?: ReadonlyMap<number, Question>) {
  const questions = new Map(questionsById)
  extras?.forEach((card, id) => questions.set(id, card))
  for (const [id, card] of previewById) questions.set(id, card)
  for (const deck of custom)
    for (const card of deck.cards) if (card.id < 0) questions.set(card.id, card)
  return questions
}
