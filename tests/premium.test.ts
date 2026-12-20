import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import firstDate from '../content/premium/first-date.json'
import couples from '../content/premium/couples.json'
import partyNight from '../content/premium/party-night.json'
import afterDark from '../content/premium/after-dark.json'
import { premiumDecks, previewById, visiblePremiumDecks } from '../data/premium'
import { initialPlayer, restorePlayer, visibleLibrary } from '../data/progress'
import { questionsById } from '../data/questions'
import { dealRound } from '../data/rounds'
import { saveRound } from '../data/activity'
import { cardText } from '../locales/cardText'
import en from '../locales/en.json'
import sv from '../locales/sv.json'

const locked = { 'first-date': firstDate, couples, 'party-night': partyNight, 'after-dark': afterDark }

test('each premium deck has five free bilingual samples and a distinct locked collection', () => {
  const ids = new Set(questionsById.keys())
  const english = new Set([...questionsById.values()].map((q) => q.text))
  const swedish = new Set([...questionsById.values()].map((q) => cardText(q, 'sv')))
  for (const deck of premiumDecks) {
    assert.ok(en.categories[deck.id].title && sv.categories[deck.id].title)
    assert.equal(deck.preview.length, 5)
    assert.equal(deck.total, deck.preview.length + locked[deck.id].length)
    const free = deck.preview.map((q) => ({
      id: q.id,
      en: cardText(q, 'en'),
      sv: cardText(q, 'sv'),
    }))
    for (const card of [...free, ...locked[deck.id]]) {
      assert.ok(Number.isSafeInteger(card.id) && card.id > 0 && !ids.has(card.id))
      assert.ok(card.en.trim() && card.sv.trim() && card.en !== card.sv)
      assert.ok(!english.has(card.en) && !swedish.has(card.sv), String(card.id))
      ids.add(card.id)
      english.add(card.en)
      swedish.add(card.sv)
    }
  }
})

test('replays, resume and favorites stay within the same five-card sample', () => {
  for (const deck of premiumDecks) {
    let player = initialPlayer('en')
    const expected = new Set(deck.preview.map((card) => card.id))
    const round = dealRound(deck.id, deck.preview, 40)
    player = saveRound(player, round, 100, true)
    player = saveRound(player, { ...round, index: 1 }, 100)
    player.favorites = [round.order[0]]
    player = restorePlayer(JSON.parse(JSON.stringify(player)), initialPlayer('en'))
    const library = visibleLibrary(player)
    assert.equal(library.rounds[0].index, 1)
    assert.deepEqual(library.rounds[0].order, round.order)
    assert.deepEqual(library.ids, player.favorites)
    assert.equal(previewById.get(library.ids[0])?.premiumId, deck.id)
    for (let index = 2; index <= 5; index++) player = saveRound(player, { ...round, index }, 100)
    assert.equal(player.activity.cards, 5)
    assert.equal(player.activity.games, 1)
    let last = player.history[0]
    for (let i = 0; i < 10; i++) {
      const next = dealRound(deck.id, deck.preview, 5, last)
      assert.deepEqual(new Set(next.order), expected)
      assert.notEqual(next.order[0], last.order[0])
      last = next
    }
  }
})

test('saved data cannot import locked prompts or mix previews into another deck', () => {
  const player = initialPlayer('sv')
  const ids = Object.values(locked).flat().map((card) => card.id)
  const preview = premiumDecks[0].preview[0]
  player.favorites = ids
  player.history = [
    { id: 'first-date', index: 0, order: [ids[0]] },
    { id: 'couples', index: 0, order: [preview.id] },
    { id: preview.category, index: 0, order: [preview.id] },
    { id: 'favorites', index: 0, order: [ids[1]] },
  ]
  player.custom = [{
    id: 'custom-1', name: 'Test', cover: 'deep', color: 'deep',
    cards: [{ id: ids[2], category: 'deep', text: 'Not a valid built-in card' }],
  }]
  const library = visibleLibrary(restorePlayer(player, initialPlayer('sv')))
  assert.deepEqual(library.ids, [])
  assert.deepEqual(library.custom, [])
  assert.deepEqual(library.rounds, [])
  assert.ok(ids.every((id) => !library.questionsById.has(id)))
})

test('hiding adult content removes After Dark previews, favorites and recent games', () => {
  const state = initialPlayer('en')
  for (const deck of premiumDecks) {
    state.history.push(dealRound(deck.id, deck.preview, 5))
    state.favorites.push(deck.preview[0].id)
  }
  state.history.push(dealRound('favorites', premiumDecks.map((deck) => deck.preview[0]), 10))
  state.settings.hideAdult = true
  const allowed = visiblePremiumDecks(true)
  assert.ok(allowed.every((deck) => deck.id !== 'after-dark'))
  const library = visibleLibrary(restorePlayer(state, initialPlayer('en')))
  assert.deepEqual(library.rounds.map((r) => r.id), allowed.map((deck) => deck.id))
  assert.deepEqual(library.ids, allowed.map((deck) => deck.preview[0].id))
  state.settings.hideAdult = false
  assert.equal(visibleLibrary(state).rounds.length, premiumDecks.length + 1)
})
