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

test('trial decisions stay legal with developed properties, two pilots and private hands', () => {
  for (const mode of ['std', 'dubai', 'venice', 'fast']) {
    const g = table(mode)
    const lot = g.lots.find(t => t.type === 'prop')
    Object.assign(lot, { owner: 0, level: 1, costs: [lot.price, 1000] })
    const options = [['掷骰子', 'roll'], ['遥控骰子', 'remote']]
    for (const p of g.players) {
      const other = g.players[1-p.i]
      g.turn = p.i
      p.items = ['remote']
      const saved = other.items
      Object.defineProperty(other, 'items', { configurable: true, get() { assert.fail('opponent hand read') } })
      const picked = evolvedChoice(g, p, options, 'roll', {}, {}, '准备出发')
      assert.ok(options.some(([,v]) => v === picked))
      Object.defineProperty(other, 'items', { writable: true, configurable: true, value: saved })
    }
  }
})

test('disconnect during rent choice never gives an absent waiver', async () => {
  for (const mode of ['std', 'dubai', 'venice', 'fast']) {
    for (const free of [false, true]) {
      const g = table(mode), p = g.players[0], notices = []
      let online = true
      g.io.online = () => online
      g.io.pilot = () => false
      g.io.bot = () => false
      g.io.notice = text => notices.push(text)
      g.io.rate = 100000
      g.io.publish = () => { if (g.phase.kind === 'ask') online = false }
      p.cash = 1
      p.items = free ? ['redirect', 'free'] : ['redirect']
      const t = g.lots.find(t => t.type === 'prop')
      t.owner = 1
      g.rent = () => 999999
      await g.property(p, t, 1)
      assert.equal(online, false)
      assert.equal(!!p.out, !free)
      assert.equal(notices.length, Number(free))
      assert.ok(!p.items.includes('free'))
    }
  }
})
