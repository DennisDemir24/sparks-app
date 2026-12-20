import type { Question } from '../data/questions'
import { previewById } from '../data/premium'
import swedish from './questions.sv.json'

const byId: Readonly<Record<number, string>> = swedish

// Translate at display time so changing language never rewrites a saved deck.
export function cardText(card: Question, language: 'en' | 'sv') {
  return language === 'sv' ? (byId[card.id] ?? previewById.get(card.id)?.sv ?? card.text) : card.text
}
