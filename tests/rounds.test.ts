import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { saveRound } from '../data/activity'
import { initialPlayer, restorePlayer, visibleLibrary, Round } from '../data/progress'
import { categories, decks, reshuffleRemaining } from '../data/questions'
import { dealRound, roundOptions } from '../data/rounds'

test('round choices cap at 40 and never offer duplicate lengths for smaller decks', () => {
  const counts = (n: number) => roundOptions(n).map((option) => option.count)
  assert.deepEqual(counts(0), [])
  assert.deepEqual(counts(1), [1])
  assert.deepEqual(counts(10), [10])
  assert.deepEqual(counts(13), [10, 13])
  assert.deepEqual(counts(20), [10, 20])
  assert.deepEqual(counts(36), [10, 20, 36])
  assert.deepEqual(counts(110), [10, 20, 40])
  assert.equal(dealRound('deep', decks.deep, 110).order.length, 40)
})

test('shuffled rounds cover every built-in card before repeating, even across reloads', () => {
  for (const id of categories) {
    const source = decks[id]
    const original = source.map((q) => q.id)
    const cycle = new Set<number>()
    let player = initialPlayer('en')
    for (const count of [40, 40, 40, 10, 20, 40, 40, 20, 10]) {
      const round = dealRound(id, source, count, player.history[0])
      assert.equal(round.order.length, count)
      assert.equal(new Set(round.order).size, count)
      for (const key of round.order) {
        assert.ok(original.includes(key))
        assert.ok(!cycle.has(key))
        cycle.add(key)
        if (cycle.size === source.length) cycle.clear()
      }
      player.history = [{ ...round, index: count }]
      player = restorePlayer(JSON.parse(JSON.stringify(player)), initialPlayer('sv'))
    }
    assert.deepEqual(source.map((q) => q.id), original)
  }
})

test('replays of a small deck shuffle the same cards and change the opener', () => {
  const source = decks.deep.slice(0, 6)
  const first = dealRound('favorites', source, 10)
  const second = dealRound('favorites', source, 10, first)
  assert.equal(first.order.length, 6)
  assert.deepEqual(new Set(first.order), new Set(second.order))
  assert.notEqual(first.order[0], second.order[0])
})

test('partial custom and favorites rounds resume only if their cards are still available', () => {
  const state = initialPlayer('en')
  const cards = decks.deep.slice(0, 55)
  state.custom = [{ id: 'custom-1', name: 'Test', color: 'deep', cover: 'deep', cards }]
  state.favorites = cards.map((q) => q.id)
  const order = state.favorites.slice(0, 10)
  state.history = [
    { id: 'custom-1', order, index: 4 },
    { id: 'favorites', order, index: 6 },
  ]
  const reload = () => visibleLibrary(restorePlayer(state, initialPlayer('sv'))).rounds
  assert.deepEqual(reload().map((r) => r.index), [4, 6])
  state.favorites = state.favorites.slice(1)
  assert.deepEqual(reload().map((r) => r.id), ['custom-1'])
  state.custom[0].cards = cards.slice(1)
  assert.deepEqual(reload(), [])
})

test('older long rounds retain the current card, completion and historical stats', () => {
  const order = decks.deep.map((q) => q.id)
  for (const index of [0, 39, 40, 72, 80, 109, 110]) {
    const history: Round[] = [{ id: 'deep', order, index }]
    const p = restorePlayer({ history }, initialPlayer('en'))
    const saved = p.history[0]
    assert.ok(saved.order.length <= 40)
    assert.equal(saved.order[saved.index], order[index])
    assert.equal(p.activity.cards, index)
    assert.equal(p.activity.games, index === order.length ? 1 : 0)
  }
})

test('reshuffling stays inside the round and restarting resets only round progress', () => {
  const round = dealRound('deep', decks.deep, 10)
  const cards = round.order.map((id) => decks.deep.find((q) => q.id === id)!)
  const order = reshuffleRemaining(cards, 3).map((c) => c.id)
  assert.deepEqual(order.slice(0, 3), round.order.slice(0, 3))
  assert.notEqual(order[3], round.order[3])
  assert.deepEqual(new Set(order), new Set(round.order))
  let p = saveRound(initialPlayer('sv'), round, 100, true)
  p = saveRound(p, { ...round, index: 1 }, 100)
  const next = dealRound('deep', decks.deep, 20, p.history[0])
  p = saveRound(p, next, 100, true)
  assert.deepEqual(p.history[0].played, [])
  for (let index = 1; index <= 20; index++) p = saveRound(p, { ...next, index }, 100)
  assert.equal(p.activity.games, 1)
  assert.equal(p.activity.cards, 21)
})
