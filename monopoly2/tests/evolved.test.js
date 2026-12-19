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

test('map champions handle purchases and routes without access to the draw pile', () => {
  for (const mode of ['std', 'dubai', 'venice', 'fast']) {
    const g = table(mode)
    Object.defineProperty(g, 'pile', { get() { throw new Error('Private deck read') } })
    const p = g.players[0]
    const offer = [['买下', 1], ['放弃', 0]]
    const action = evolvedChoice(g, p, offer, 0, {}, { cost: 3000 }, '买下地块？')
    assert.ok([0, 1].includes(action))
    p.items = ['remote']
    const routes = g.paths(p, 2).map((path, i) => ({ path, steps: 2, key: 'route-' + i }))
    const pick = evolvedChoice(g, p, [['2步', 2], ['取消', 0]], 0, { routes }, {}, '遥控骰子 · 选落点')
    assert.ok(pick === 0 || routes.some(r => r.key === pick))
  }
})
