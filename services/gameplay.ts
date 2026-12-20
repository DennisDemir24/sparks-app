import type { Access } from '../data/access'
import type { Activity } from '../data/activity'
import { premiumDeck, previewById } from '../data/premium'
import type { DeckId, Round, Settings } from '../data/progress'
import { questionsById } from '../data/questions'

export type RoundAction = 'start' | 'replay' | 'move'
export type GameplayAction =
  | { type: 'daily' | 'favorite' | 'create' }
  | {
      type: 'round'
      action: RoundAction
      round: Round
      before: Activity
      after: Activity
    }

export type GameplayContext = {
  access: Access
  language: Settings['language']
  trial: boolean
}

export type GameplayEvent = {
  event:
    | 'game_started'
    | 'game_replayed'
    | 'card_advanced'
    | 'game_completed'
    | 'preview_started'
    | 'preview_completed'
    | 'daily_spark_played'
    | 'card_favorited'
    | 'custom_deck_created'
  properties: Record<string, string | number | boolean>
}

// New decks must be reviewed before their identifiers can leave the device.
export function publicDeck(id: DeckId) {
  switch (id) {
    case 'icebreakers':
    case 'deep':
    case 'wouldyourather':
    case 'truthordare':
    case 'first-date':
    case 'couples':
    case 'party-night':
    case 'favorites':
      return id
    default:
      return id.startsWith('custom-') ? 'custom' : undefined
  }
}

export function isAdultCard(id: number, access: Access) {
  const card = questionsById.get(id) ?? previewById.get(id) ?? access.extras.get(id)
  return card?.category === 'erotic'
}

export function eligibleDeck(round: Round, access: Access) {
  const deck = publicDeck(round.id)
  return deck && !round.order.some((id) => isAdultCard(id, access)) ? deck : undefined
}

// Construct fresh payloads. Never spread a round, profile, question or plan into an event.
export function gameplayEvents(
  input: GameplayAction,
  { access, language, trial }: GameplayContext,
): GameplayEvent[] {
  const common = { language, is_trial: trial }
  switch (input.type) {
    case 'daily':
      return [{ event: 'daily_spark_played', properties: common }]
    case 'favorite':
      return [{ event: 'card_favorited', properties: common }]
    case 'create':
      return [{ event: 'custom_deck_created', properties: common }]
    case 'round': {
      const { round, before, after, action } = input
      const deck = eligibleDeck(round, access)
      if (!deck) return []
      const full = access.full(round.id)
      const properties = {
        ...common,
        deck,
        game_length: round.order.length,
        access_type: !full ? 'free' : access.plan === 'plus' ? 'plus' : 'single_deck',
        is_preview: !!premiumDeck(round.id) && !full,
      }
      const events: GameplayEvent[] = []
      if (action !== 'move') {
        events.push({ event: 'game_started', properties })
        if (properties.is_preview) events.push({ event: 'preview_started', properties })
        if (action === 'replay') events.push({ event: 'game_replayed', properties })
      } else {
        // Follow the same deduplication rules as the player's on-device progress.
        const progress = { ...properties, cards_played: round.played?.length ?? 0 }
        if (after.cards > before.cards) events.push({ event: 'card_advanced', properties: progress })
        if (after.games > before.games) {
          events.push({ event: 'game_completed', properties: progress })
          if (properties.is_preview) events.push({ event: 'preview_completed', properties: progress })
        }
      }
      return events
    }
  }
}
