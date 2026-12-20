import type { DeckId, Round } from './progress'
import { Question, shuffleQuestions } from './questions'

const lengths = [
  { name: 'quick', count: 10 },
  { name: 'classic', count: 20 },
  { name: 'extended', count: 40 },
] as const
const maxRoundSize = lengths[lengths.length - 1].count
export const quickSize = lengths[0].count

export function roundOptions(available: number) {
  return lengths
    .filter((_, i) => available > (lengths[i - 1]?.count ?? 0))
    .map(({ name, count }) => ({ name, count: Math.min(count, available) }))
}

// Deal unseen cards first. If a round spans two cycles, finish the old one
// before drawing from the new cycle, without duplicates in the same round.
export function dealRound(id: DeckId, source: Question[], count: number, previous?: Round): Round {
  const size = Math.min(count, maxRoundSize, source.length)
  const used = new Set(previous?.cycle ?? previous?.order)
  // When a cycle wraps, prefer cards outside the most recent round.
  const recent = new Set(previous?.order)
  const shuffled = shuffleQuestions(source).map((card) => card.id)
  const pool = [
    ...shuffled.filter((key) => !recent.has(key)),
    ...shuffled.filter((key) => recent.has(key)),
  ]
  const fresh = pool.filter((key) => !used.has(key)).slice(0, size)
  const prior = pool.filter((key) => used.has(key))
  if (fresh.length === size) {
    return { id, index: 0, order: fresh, cycle: [...prior, ...fresh] }
  }

  const refill = prior.slice(0, size - fresh.length)
  if (!fresh.length && refill.length > 1 && refill[0] === previous?.order[0]) {
    refill.push(refill.shift()!)
  }
  return { id, index: 0, order: [...fresh, ...refill], cycle: refill }
}

// Keep the current card and its surrounding block when resuming older, longer games.
export function restoreRound(round: Round): Round {
  const current = Math.min(round.index, round.order.length - 1)
  const start = current - (current % maxRoundSize)
  const order = round.order.slice(start, start + maxRoundSize)
  return {
    id: round.id,
    gameKey: typeof round.gameKey === 'string' ? round.gameKey : undefined,
    index: round.index - start,
    order,
    played: Array.isArray(round.played) ? round.played.filter((id) => order.includes(id)) : undefined,
    cycle: Array.isArray(round.cycle)
      ? round.cycle.filter(Number.isSafeInteger)
      : round.order.slice(0, start + order.length),
  }
}
