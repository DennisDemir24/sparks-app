import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { canCreate, canResume, canSaveDeck, freeAccess, offerFor, startRound } from '../data/access'
import { trialAccess } from '../data/trial'
import { categories, decks } from '../data/questions'
import { premiumDecks } from '../data/premium'
import { initialPlayer, restorePlayer, visibleLibrary, Round } from '../data/progress'
import { copyDeck, newDeck } from '../data/custom'
import { daily } from '../data/discover'
import { saveRound } from '../data/activity'

const plus = trialAccess('plus')
const ids = [...categories, ...premiumDecks.map((deck) => deck.id)]

test('100 fixed free cards across nine decks, including 20 premium samples', () => {
  const limits = { icebreakers: 20, deep: 15, wouldyourather: 20, truthordare: 15, erotic: 10 }
  assert.equal(freeAccess.allowed.size, 100)
  assert.equal(plus.allowed.size, 670)
  for (const id of categories) {
    const pool = freeAccess.regular[id]
    assert.equal(pool.length, limits[id])
    assert.ok(pool.every((card) => card.category === id))
  }
  for (const deck of premiumDecks) assert.equal(freeAccess.premium.get(deck.id)?.length, 5)
})

test('free replay cannot draw from the locked pool even when given the full source and a long length', () => {
  for (const id of ids) {
    const offer = offerFor(id)!
    const expected = new Set(offer.preview.map((q) => q.id))
    const seen = new Set<number>()
    let previous: Round | undefined
    for (let i = 0; i < 50; i++) {
      const round = startRound(freeAccess, id, decks[offer.category], 40, previous)
      assert.equal(round.order.length, Math.min(10, expected.size))
      assert.equal(new Set(round.order).size, round.order.length)
      assert.ok(canResume(freeAccess, round))
      for (const key of round.order) {
        assert.ok(!seen.has(key))
        seen.add(key)
        if (seen.size === expected.size) {
          assert.deepEqual(seen, expected)
          seen.clear()
        }
      }
      previous = round
    }
  }
})

test('single unlock works only for that deck and Plus opens every deck and length', () => {
  for (const id of ids) {
    const single = trialAccess(id)
    assert.equal(single.allowed.size, 100 + offerFor(id)!.total - offerFor(id)!.preview.length)
    for (const candidate of ids) {
      assert.equal(single.full(candidate), candidate === id)
      for (const size of [10, 20, 40]) {
        assert.equal(startRound(plus, candidate, [], size).order.length, size)
        const round = startRound(single, candidate, [], size)
        assert.equal(
          round.order.length,
          candidate === id ? size : Math.min(10, offerFor(candidate)!.preview.length),
        )
      }
    }
    assert.equal(startRound(single, 'favorites', decks.deep, 40).order.length, 10)
  }
  assert.equal(startRound(plus, 'favorites', decks.deep, 40).order.length, 40)
})

test('two-deck limit counts hidden decks, applies to copies, and permits legacy edits', () => {
  const a = { ...newDeck(), name: 'A', cards: [decks.erotic[0]] }
  const b = { ...newDeck(), name: 'B', cards: [decks.deep[0]] }
  const c = copyDeck(b, 'C')
  const state = initialPlayer('en')
  state.settings.hideAdult = true
  state.custom = [a, b]
  assert.equal(visibleLibrary(state).custom.length, 1)
  assert.ok(canCreate(freeAccess, [a]))
  assert.ok(!canCreate(freeAccess, state.custom))
  assert.ok(!canSaveDeck(freeAccess, state.custom, c))
  assert.ok(canSaveDeck(plus, state.custom, c))
  assert.ok(!canSaveDeck(freeAccess, [], b))
  state.custom.push(c)
  assert.ok(canSaveDeck(freeAccess, state.custom, { ...b, name: 'Updated' }))
  assert.ok(!canSaveDeck(freeAccess, state.custom, { ...b, cards: [decks.deep[2]] }))
  state.settings.hideAdult = false
  state.favorites = [b.cards[0].id]
  const restored = restorePlayer(JSON.parse(JSON.stringify(state)), initialPlayer('sv'))
  const lib = visibleLibrary(restored)
  assert.equal(lib.custom.length, 3)
  assert.deepEqual(lib.ids, state.favorites)
  assert.ok(lib.questionsById.has(b.cards[0].id))
  assert.ok(!lib.questionsById.has(decks.deep[2].id))
})

test('ineligible saved rounds are kept but never resumed on Free', () => {
  const state = initialPlayer('sv')
  state.history = [
    { id: 'deep', order: [1, 2], index: 1 },
    { id: 'icebreakers', order: freeAccess.regular.icebreakers.map((card) => card.id), index: 2 },
    startRound(freeAccess, 'truthordare', [], 10),
  ]
  const restored = restorePlayer(state, initialPlayer('en'))
  assert.deepEqual(
    visibleLibrary(restored).rounds.map((r) => r.id),
    ['truthordare'],
  )
  assert.equal(visibleLibrary(restored, plus).rounds.length, 3)
  assert.equal(restored.history[0].index, 1)
})

test('Daily Spark stays free and rotates through all eligible casual cards', () => {
  const prompts = Array.from({ length: 55 }, (_, i) =>
    daily(new Date(2026, 0, i + 1), freeAccess.regular),
  )
  assert.equal(new Set(prompts.map((q) => q.id)).size, 55)
  assert.ok(prompts.every((q) => freeAccess.allowed.has(q.id)))
})

test('playing a full premium round tracks progress and restores the entire English and Swedish deck', () => {
  const round = startRound(plus, 'couples', [], 40)
  let state = saveRound(initialPlayer('sv'), round, 100, true)
  for (let index = 1; index <= 40; index++) {
    state = saveRound(state, { ...round, index }, 100)
    state = restorePlayer(JSON.parse(JSON.stringify(state)), initialPlayer('en'), plus)
    const library = visibleLibrary(state, plus)
    assert.equal(library.rounds[0].index, index)
    assert.ok(round.order.every((id) => library.questionsById.has(id)))
  }
  assert.equal(state.activity.games, 1)
  assert.equal(state.activity.cards, 40)
  assert.equal(round.order.filter((id) => plus.extras.get(id)?.sv).length, 35)
})
