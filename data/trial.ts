// Only required in development. Never statically import this file into an app screen.
import firstDate from '../content/premium/first-date.json'
import couples from '../content/premium/couples.json'
import partyNight from '../content/premium/party-night.json'
import afterDark from '../content/premium/after-dark.json'
import { createAccess, Plan } from './access'

export function trialAccess(plan: Plan) {
  return createAccess(plan, {
    'first-date': firstDate,
    couples,
    'party-night': partyNight,
    'after-dark': afterDark,
  })
}
