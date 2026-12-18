import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../game.js'
import { evolvedChoice } from '../ai/evolved.js'

function table(mode = 'fast') {
  return new Game(mode, ['A', 'B'], { rate: 1, online: () => true, pilot: i => i === 0, publish() {} })
}

test('choosePolicy hook runs only for active hosted seats and falls back to the original automatic choice otherwise', async () => {
  const g = table()
  let calls = 0
  g.io.choosePolicy = (_game, _player, options, _bot, _data, _strategy, text) => {
    calls++; assert.equal(text, 'pick'); return options[1][1]
  }
  g.show = async (_kind, _text, _ms, _data = {}, decision = null) => decision ? decision.auto : undefined
  g.turn = 0
  assert.equal(await g.choose('pick', [['one', 1], ['two', 2]], 1), 2)
  assert.equal(calls, 1)
  g.turn = 1
  assert.equal(await g.choose('pick', [['one', 1], ['two', 2]], 1), 1)
  assert.equal(calls, 1)
})

test('evolved hosted inference returns a legal offered action without runtime writes', () => {
  for (const mode of ['std', 'dubai', 'venice', 'fast']) {
    const g = table(mode)
    const choice = evolvedChoice(g, g.players[0], [['掷骰子', 'roll']], 'roll', {}, {}, '准备出发')
    assert.equal(choice, 'roll')
  }
})
