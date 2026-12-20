import type { DeckId, Round } from '../data/progress'
import { eligibleDeck, publicDeck, type GameplayContext } from './gameplay'

export type PaywallEntry =
  | { source: 'profile' | 'custom_create' | 'custom_duplicate' | 'custom_editor' }
  | { source: 'preview_picker' | 'unlock_deck'; deck: DeckId }
  | { source: 'locked_length'; deck: DeckId; length: 'classic' | 'extended' }
  | { source: 'preview_completed' | 'preview_reopened' | 'game_completed'; round: Round }
  | { source: 'private' }

export type PaywallEvent =
  | 'locked_feature_tapped'
  | 'paywall_viewed'
  | 'offer_selected'
  | 'paywall_dismissed'

export type OfferChoice = 'deck' | 'lifetime'
export type DismissMethod = 'close' | 'later' | 'system'
type Properties = Record<string, string | boolean>
export type PaywallSession = ReturnType<typeof createPaywallSession>

// One session per presentation. A locked action can precede the modal's onShow.
export function createPaywallSession(
  entry: PaywallEntry,
  context: GameplayContext,
  send: (event: PaywallEvent, properties: Properties) => void,
) {
  const { source } = entry
  const deck =
    'round' in entry
      ? eligibleDeck(entry.round, context.access)
      : 'deck' in entry
        ? publicDeck(entry.deck)
        : undefined
  const excluded = source === 'private' || (('round' in entry || 'deck' in entry) && !deck)
  const common: Properties = {
    source,
    language: context.language,
    is_trial: context.trial,
  }
  if (deck) common.deck = deck
  if (source === 'locked_length') common.feature = entry.length
  if (source === 'unlock_deck') common.feature = 'full_deck'
  if (source === 'custom_create' || source === 'custom_duplicate') common.feature = 'custom_deck_limit'
  if (!excluded && common.feature) send('locked_feature_tapped', common)

  let viewed = false
  let closed = false
  let choice: OfferChoice | undefined
  function show() {
    if (excluded || viewed || closed) return
    viewed = true
    send('paywall_viewed', common)
  }
  function select(offer: OfferChoice) {
    if (excluded || closed || choice === offer) return
    // A very fast tap can beat the end of the opening animation on web.
    show()
    choice = offer
    send('offer_selected', { ...common, offer })
  }
  function close(method: DismissMethod | 'test') {
    if (excluded || closed) return
    show()
    closed = true
    if (method !== 'test') {
      send('paywall_dismissed', { ...common, method, last_offer: choice ?? 'none' })
    }
  }
  return { show, select, close }
}
