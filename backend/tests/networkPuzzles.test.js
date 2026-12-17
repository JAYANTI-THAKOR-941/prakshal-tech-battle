import test from 'node:test'
import assert from 'node:assert/strict'
import { puzzle, boards } from '../src/engine/validation/puzzles.js'
import { grade } from '../src/engine/scoring/index.js'

test('OSI grades seven layers and three different protocol layers', () => {
  const challenge = puzzle({ id: 'n7' }, (a) => [...a].reverse())
  assert.equal(challenge.key[0], 'Application')
  assert.equal(challenge.key[6], 'Physical')
  assert.equal(new Set(Object.values(challenge.key).slice(7)).size, 3)
  assert.equal(grade(challenge, {}, 20), 0)
  assert.equal(grade(challenge, challenge.key, 20), 20)
  assert.equal(grade(challenge, { 0: 'Application' }, 20), 2)
})

test('every crossword has ten connected words and consistent shared letters', () => {
  for (const board of boards) {
    const challenge = puzzle({ id: 'n8' }, () => [board])
    const { view, key } = challenge
    const state = {}
    assert.equal(view.words.length, 10)
    const connected = new Set(view.words[0].cells)
    for (let i = 0; i < 10; i++)
      for (const { cells } of view.words)
        if (cells.some((c) => connected.has(c))) cells.forEach((c) => connected.add(c))
    view.words.forEach(({ cells, clue, hint }, i) => {
      assert.ok(clue && hint)
      cells.forEach((cell, j) => {
        assert.ok(connected.has(cell))
        if (state[cell]) assert.equal(state[cell], key[i][j])
        state[cell] = key[i][j]
      })
    })
    assert.equal(grade(challenge, {}, 20), 0)
    assert.equal(grade(challenge, state, 20), 20)
    const common = Object.keys(state).find((id) => view.words.filter((w) => w.cells.includes(id)).length === 2)
    delete state[common]
    assert.equal(grade(challenge, state, 20), 16)
  }
})
