import { categories, Category, questionsById } from './questions'
import type { Player, Round } from './progress'

export type Activity = {
  games: number
  cards: number
  byCategory: Partial<Record<Category, number>>
  created: number
  peakFavorites: number
  streak: number
  best: number
  lastDay?: number
  dailyDay?: number
}

export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
}

export function streakToday(activity: Activity, today: number) {
  return activity.lastDay !== undefined && today - activity.lastDay <= 1 ? activity.streak : 0
}

function participate(activity: Activity, day: number) {
  if (activity.lastDay === day) return activity
  const streak = activity.lastDay === day - 1 ? activity.streak + 1 : 1
  return { ...activity, streak, lastDay: day, best: Math.max(streak, activity.best) }
}

function playCard(activity: Activity, day: number, category?: Category) {
  const byCategory = { ...activity.byCategory }
  if (category) byCategory[category] = (byCategory[category] ?? 0) + 1
  return { ...participate(activity, day), byCategory, cards: activity.cards + 1 }
}

export function finishDaily(activity: Activity, day: number, category: Category) {
  if (activity.dailyDay === day) return activity
  return { ...playCard(activity, day, category), dailyDay: day }
}

function count(n: unknown) {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0
}

// Older saves only contain the latest round for each deck. Credit the progress we can verify.
export function restoreActivity(
  raw: Activity | undefined,
  history: Round[],
  created: number,
  favorites: number,
): Activity {
  const byCategory: Activity['byCategory'] = {}
  for (const id of categories) byCategory[id] = count(raw?.byCategory?.[id])
  let games = count(raw?.games)
  let cards = count(raw?.cards)
  if (!raw) {
    for (const round of history) {
      if (round.index === round.order.length) games++
      cards += round.index
      for (const id of round.order.slice(0, round.index)) {
        const category = questionsById.get(id)?.category
        if (category) byCategory[category] = (byCategory[category] ?? 0) + 1
      }
    }
  }
  return {
    games,
    cards,
    byCategory,
    created: Math.max(created, count(raw?.created)),
    peakFavorites: Math.max(favorites, count(raw?.peakFavorites)),
    streak: count(raw?.streak),
    best: Math.max(count(raw?.best), count(raw?.streak)),
    lastDay: Number.isSafeInteger(raw?.lastDay) ? raw?.lastDay : undefined,
    dailyDay: Number.isSafeInteger(raw?.dailyDay) ? raw?.dailyDay : undefined,
  }
}

export function saveRound(player: Player, round: Round, day: number, starting = false): Player {
  const previous = starting ? undefined : player.history.find((r) => r.id === round.id)
  let activity = player.activity
  const ongoing = previous && previous.index < previous.order.length
  // Remember the IDs already advanced past, even when the remaining deck is reshuffled.
  const played = new Set(
    ongoing ? (previous.played ?? previous.order.slice(0, previous.index)) : [],
  )
  if (ongoing && round.index === previous.index + 1) {
    const key = previous.order[previous.index]
    if (!played.has(key)) {
      played.add(key)
      activity = playCard(activity, day, questionsById.get(key)?.category)
    }
    if (round.index === round.order.length) activity = { ...activity, games: activity.games + 1 }
  }
  return {
    ...player,
    activity,
    history: [
      { ...round, gameKey: previous?.gameKey ?? round.gameKey, played: [...played] },
      ...player.history.filter((r) => r.id !== round.id),
    ],
  }
}

export function milestones(a: Activity) {
  return [
    { id: 'first', value: a.games, goal: 1, icon: 'sparkles', color: '#FFD180' },
    { id: 'deep', value: a.byCategory.deep ?? 0, goal: 50, icon: 'moon', color: '#CFB5FA' },
    {
      id: 'social',
      value: categories.filter((id) => a.byCategory[id]).length,
      goal: 5,
      icon: 'people',
      color: '#FFB195',
    },
    { id: 'fire', value: a.best, goal: 7, icon: 'flame', color: '#FF947C' },
    { id: 'creator', value: a.created, goal: 1, icon: 'color-palette', color: '#FFC88F' },
    { id: 'collector', value: a.peakFavorites, goal: 25, icon: 'heart', color: '#FFA7C0' },
    { id: 'master', value: a.games, goal: 50, icon: 'trophy', color: '#FFDB79' },
  ] as const
}
export type Milestone = ReturnType<typeof milestones>[number]
