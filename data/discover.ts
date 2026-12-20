import { localDay } from './activity'
import { decks, isCategory, questionsById } from './questions'
import type { Round, Settings } from './progress'

export const casual = ['icebreakers', 'deep', 'wouldyourather'] as const
export const company = ['partner', 'friends', 'date', 'group'] as const
export const moods = ['fun', 'thoughtful', 'dilemmas', 'spicy'] as const

// Interleave the three decks so consecutive days have different moods.
export function daily(date: Date, available = decks) {
  const longest = Math.max(...casual.map((id) => available[id].length))
  const rotation = Array.from({ length: longest }, (_, i) => casual.map((id) => available[id][i]))
    .flat()
    .filter(Boolean)
  const day = localDay(date)
  return rotation[((day % rotation.length) + rotation.length) % rotation.length]
}

export function recommend(settings: Settings, ids: number[], rounds: Round[]) {
  const { mood, withWhom } = settings
  if (mood)
    return {
      id: (
        {
          fun: 'icebreakers',
          thoughtful: 'deep',
          dilemmas: 'wouldyourather',
          spicy: 'truthordare',
        } as const
      )[mood],
      reason: 'byMood',
    }
  if (withWhom)
    return {
      id: (
        {
          partner: 'deep',
          friends: 'wouldyourather',
          date: 'icebreakers',
          group: 'wouldyourather',
        } as const
      )[withWhom],
      reason: 'byCompany',
    }
  const saved = ids.map((id) => questionsById.get(id)?.category)
  const best = casual
    .map((id) => ({ id, count: saved.filter((cat) => cat === id).length }))
    .sort((a, b) => b.count - a.count)[0]
  if (best.count) return { id: best.id, reason: 'byFavorites' }
  const latest = rounds.find((r) => isCategory(r.id))
  if (latest)
    return {
      id:
        casual.find((id) => !rounds.some((r) => r.id === id)) ??
        casual.find((id) => id !== latest.id)!,
      reason: 'byHistory',
    }
  return { id: 'icebreakers' as const, reason: 'byDefault' }
}
