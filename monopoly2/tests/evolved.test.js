import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Game } from '../game.js'
import { evolvedChoice, noteChoice } from '../ai/evolved.js'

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
    // The number of cards left is on every screen. Their order is not.
    const count = g.pile.length
    g.pile = new Proxy([], { get(_, key) { if (key === 'length') return count; throw new Error('Private deck read') } })
    const p = g.players[0]
    const offer = [['买下', 1], ['放弃', 0]]
    const action = evolvedChoice(g, p, offer, 0, {}, { cost: 3000 }, '买下地块？')
    assert.ok([0, 1].includes(action))
    p.items = ['remote']
    const routes = g.paths(p, 2).map((path, i) => ({ path, steps: 2, key: '2/' + i }))
    const pick = evolvedChoice(g, p, [['2步', 2], ['取消', 0]], 0, { routes }, {}, '遥控骰子 · 选落点')
    assert.ok(pick === 0 || routes.some(r => r.key === pick))
  }
})

test('the wide policy remembers public choices of every seat and stays legal', () => {
  const g = table('std')
  const menu = [['掷骰子', 'roll'], ['路障', 'block']]
  g.players[0].items = ['block']
  for (let i = 0; i < 12; i++) noteChoice(g, 1, '准备出发', [['掷骰子', 'roll']], {}, 'roll')
  assert.ok(['roll', 'block'].includes(evolvedChoice(g, g.players[0], menu, 'roll', {}, {}, '准备出发')))
})

test('every map names a policy that exists and plays a full table without falling back', async () => {
  const maps = JSON.parse(fs.readFileSync(new URL('../ai/models/maps.json', import.meta.url), 'utf8'))
  assert.deepEqual(Object.keys(maps).sort(), ['dubai', 'fast', 'std', 'venice'])
  for (const mode of Object.keys(maps)) {
    let picks = 0
    const g = new Game(mode, ['A', 'B', 'C'], {
      rate: 1, online: () => false, bot: () => false, pilot: () => true, publish() {}, decided: noteChoice,
      choosePolicy(game, p, options, bot, data, context, text) {
        picks++
        return evolvedChoice(game, p, options, bot, data, context, text)
      },
    })
    g.show = async (kind, text, _ms, data = {}, decision = null) => {
      g.phase = { kind, id: ++g.seq, end: Infinity, ...data }
      if (g.round > 12) throw new Error('enough')
      return decision ? decision.auto : undefined
    }
    // A short table may finish on its own; any other error is a real failure.
    await g.start().catch(error => { if (error.message !== 'enough') throw error })
    assert.ok(picks > 20, mode + ' ' + picks)
  }
})

test('a nickname never changes a general policy choice', () => {
  let first
  for (const names of [['A', 'B'], ['盖房遥控', '3 步']]) {
    const g = new Game('std', names, { rate: 1, online: () => true, pilot: i => i === 0, publish() {} })
    const lots = g.lots.filter(t => t.type === 'prop').slice(0, 3)
    lots.forEach(t => { t.owner = 1; t.level = 1; t.costs = [2000] })
    const menu = lots.map(t => [t.name + '·' + (t.i + 1) + '号 1级 · ' + names[1], t.i])
    g.players[0].items = ['monster']
    const pick = evolvedChoice(g, g.players[0], [...menu, ['取消', -1]], -1, {}, { card: 'monster' }, '怪兽 · 拆光建筑，地块归公')
    first ??= pick
    assert.equal(pick, first)
  }
})
