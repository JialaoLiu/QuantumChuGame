'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { makeDeck } = require('../rules/cards')
const H = require('../rules/holdem')
const D = require('../rules/dice')
const F = require('../rules/forehead')
const bots = require('../rules/bots')
const { mulberry32, shuffle, players, holdemHand, diceHand, foreheadHand, sumChips } = require('./helpers')

test('三种电脑性格都有定义：稳、凶、爱吹牛，且都返回合法动作', () => {
  assert.deepEqual(bots.PROFILES, ['steady', 'aggressive', 'bragger'])
  for (const style of bots.PROFILES) {
    const ps = [{ id: 0, chips: 1000, style }, { id: 1, chips: 1000, style: 'steady' }]
    const deck = shuffle(mulberry32(8))
    let s = H.start({ players: ps, button: 0, deck }).state
    const v = H.observe(s, 0); v.you = 0
    const move = bots.chooseAction(v, mulberry32(1))
    assert.ok(['fold', 'check', 'call', 'raise', 'allin'].includes(move.action))
  }
})

test('德州电脑只读自己的底牌和公共牌：换掉对手暗牌后同样随机数下决策完全相同', () => {
  function make(other1, other2) {
    const deck = makeDeck().filter(c => !['As', 'Ah', 'Kd', 'Kc', 'Qd', 'Qc', '2c', '3d', '7h'].includes(c))
    return H.start({ players: [{ id: 0, chips: 1000, style: 'aggressive' }, { id: 1, chips: 1000, style: 'steady' }, { id: 2, chips: 1000, style: 'steady' }], button: 0, deck: [...other1, ...other2, 'As', 'Ah', ...deck] }).state
  }
  // 庄家 0 的底牌由牌堆顺序决定；只改座位 1、2 的底牌，比较座位 0 可见视图与动作。
  const full = makeDeck()
  function withHoles(h1, h2) {
    const order = [1, 2, 0]
    const holes = { 0: ['As', 'Ah'], 1: h1, 2: h2 }
    const prefix = []
    for (let r = 0; r < 2; r++) for (const sid of order) prefix.push(holes[sid][r])
    prefix.push('7c', '9d', 'Jh')
    return H.start({ players: [{ id: 0, chips: 1000, style: 'aggressive' }, { id: 1, chips: 1000, style: 'steady' }, { id: 2, chips: 1000, style: 'steady' }], button: 0, deck: [...prefix, ...full.filter(c => !prefix.includes(c))] }).state
  }
  const a = withHoles(['Kh', 'Kc'], ['Qd', 'Qc'])
  const b = withHoles(['2s', '4s'], ['6d', '8d'])
  const va = H.observe(a, 0); va.you = 0
  const vb = H.observe(b, 0); vb.you = 0
  assert.deepEqual(va.seats.filter(s => s.id !== 0), vb.seats.filter(s => s.id !== 0))
  for (let i = 1; i < 20; i++) {
    assert.deepEqual(bots.chooseAction(va, mulberry32(i)), bots.chooseAction(vb, mulberry32(i)))
  }
})

test('额头电脑看不到自己的牌：换掉自己的真实牌，只凭别家牌和下注决策不变', () => {
  function make(myCard) {
    const seen = ['Kd', 'Qh']
    const prefix = [myCard, 'Kd', 'Qh']
    return F.start({ players: [{ id: 0, chips: 1000, style: 'steady' }, { id: 1, chips: 1000, style: 'steady' }, { id: 2, chips: 1000, style: 'steady' }], dealer: 2, ante: 20, deck: [...prefix, ...makeDeck().filter(c => !prefix.includes(c) && !seen.includes(c))] }).state
  }
  const low = make('2s'), high = make('As')
  assert.equal(low.turn, 0)
  assert.deepEqual(low.seats[0].cards, ['2s']); assert.deepEqual(high.seats[0].cards, ['As'])
  const va = F.observe(low, 0); va.you = 0
  const vb = F.observe(high, 0); vb.you = 0
  assert.deepEqual(va, vb, '电脑看到的公共信息与自己的视图完全一致')
  for (let i = 1; i < 20; i++) assert.deepEqual(bots.chooseAction(va, mulberry32(i)), bots.chooseAction(vb, mulberry32(i)))
})

test('大话骰电脑只凭自己的骰子和公开叫法：对家骰子不同但自己的骰子相同时决策一致', () => {
  function make(otherDice) {
    return D.start({ players: [{ id: 0, chips: 1000, style: 'aggressive' }, { id: 1, chips: 1000, style: 'steady' }, { id: 2, chips: 1000, style: 'steady' }], ante: 50, starter: 0, rolls: [{ seat: 0, dice: [2, 2, 3, 4, 4], shakes: 0 }, { seat: 1, dice: otherDice[0], shakes: 0 }, { seat: 2, dice: otherDice[1], shakes: 0 }] }).state
  }
  const a = make([[1, 1, 2, 3, 3], [2, 2, 5, 6, 6]])
  const b = make([[5, 5, 6, 6, 6], [4, 4, 4, 4, 4]])
  const va = D.observe(a, 0, 0); va.you = 0
  const vb = D.observe(b, 0, 0); vb.you = 0
  assert.deepEqual(va.seats.filter(s => s.id !== 0), vb.seats.filter(s => s.id !== 0), '别人骰子不在视图里')
  for (let i = 1; i < 20; i++) assert.deepEqual(bots.chooseAction(va, mulberry32(i)), bots.chooseAction(vb, mulberry32(i)))
})

test('大话骰概率只用自己五颗骰子：围骰、斋、飞两倍的概率边界符合二项模型', () => {
  const s = D.start({ players: [{ id: 0, chips: 1000, style: 'steady' }, { id: 1, chips: 1000, style: 'steady' }], ante: 50, starter: 0, rolls: [{ seat: 0, dice: [3, 3, 3, 3, 3], shakes: 0 }, { seat: 1, dice: [3, 3, 3, 3, 3], shakes: 0 }] }).state
  const v = D.observe(s, 0, 0); v.you = 0
  assert.equal(bots.probabilityAtLeast(v, 5, 3, false), 1, '自己纯围骰已贡献七颗，5 个 3 必真')
  const p14 = bots.probabilityAtLeast(v, 14, 3, false)
  assert.ok(p14 > 0 && p14 < 0.01, '对家纯围骰七颗才到十四颗，小概率')
  assert.equal(bots.probabilityAtLeast(v, 15, 3, false), 0, '两人最多十四颗')
  const one = D.observe(s, 0, 0); one.you = 0; one.seats[0].dice = [1, 1, 1, 1, 1]
  assert.equal(bots.probabilityAtLeast(one, 5, 3, true) > 0, true, '自己五颗一在斋时贡献零，对家仍可能五颗三')
  assert.equal(bots.probabilityAtLeast(one, 6, 3, true), 0, '斋时一不算三，两人最多五颗三')
  const probs = bots.opponentDistribution(3, false)
  assert.equal(probs.reduce((a, b) => a + b, 0), 1)
  assert.ok(probs[6] > 0 && probs[7] > 0, '剔除散骰后对手仍可能围骰六或七')
})

for (const [label, fn, bankMin] of [['德州扑克', holdemHand, 1], ['大话骰', diceHand, 50], ['额头扑克', foreheadHand, 20]]) {
  for (const n of [2, 5, 8]) {
    test(`${label} ${n} 个电脑连续 300 把：不卡死、不报错、每把筹码总数守恒`, () => {
      let ps = players(n)
      let total = ps.reduce((a, p) => a + p.chips, 0)
      const rng = mulberry32(42000 + n * 17 + label.length)
      let actions = 0, loans = 0
      for (let h = 0; h < 300; h++) {
        const r = fn(ps, { rng, handNo: h + 1 })
        actions += r.actions
        assert.equal(r.state.phase, 'result')
        assert.equal(sumChips(r.state), total, `${label} 第 ${h + 1} 把筹码总数变化`)
        ps = ps.map(p => ({ ...p, chips: r.state.seats[p.id].chips, debt: r.state.seats[p.id].debt }))
        for (const p of ps) if (p.chips < bankMin) { p.chips += 1000; p.debt += 1000; total += 1000; loans++ }
        assert.equal(ps.reduce((a, p) => a + p.chips - p.debt, 0), ps.length * 2000, '净额不因借款改变')
      }
      assert.ok(actions > 0)
      assert.equal(ps.reduce((a, p) => a + p.chips, 0), total)
      void loans
    })
  }
}
test('三性格行为频率确实不同：稳偏保守，凶更常加注/全下，爱吹牛下注最松；没有每手乱全下', () => {
  function simHold(style, seed, hands) {
    const rng = mulberry32(seed), count = { fold: 0, check: 0, call: 0, raise: 0, allin: 0, show: 0 }
    for (let h = 0; h < hands; h++) {
      const ps = Array.from({ length: 5 }, (_, id) => ({ id, chips: 2000, style }))
      let s = H.start({ players: ps, button: h % 5, deck: shuffle(rng) }).state, guard = 0
      while (s.phase !== 'result') {
        if (++guard > 1000) throw new Error('不收敛')
        const sid = s.turn, v = H.observe(s, sid); v.you = sid
        const move = bots.chooseAction(v, rng); count[move.action]++
        const r = H.act(s, { ...move, seat: sid }); assert.equal(r.ok, true); s = r.state
      }
    }
    return count
  }
  function simFore(style, seed, hands) {
    const rng = mulberry32(seed), count = { fold: 0, check: 0, call: 0, raise: 0, allin: 0 }
    for (let h = 0; h < hands; h++) {
      const ps = Array.from({ length: 5 }, (_, id) => ({ id, chips: 2000, style }))
      let s = F.start({ players: ps, dealer: h % 5, ante: 20, deck: shuffle(rng) }).state, guard = 0
      while (s.phase !== 'result') {
        if (++guard > 1000) throw new Error('不收敛')
        const sid = s.turn, v = F.observe(s, sid); v.you = sid
        const move = bots.chooseAction(v, rng); count[move.action]++
        const r = F.act(s, { ...move, seat: sid }); assert.equal(r.ok, true); s = r.state
      }
    }
    return count
  }
  const steadyH = simHold('steady', 42, 150), aggH = simHold('aggressive', 42, 150), bragH = simHold('bragger', 42, 150)
  const raiseH = c => c.raise + c.allin
  assert.ok(raiseH(aggH) > raiseH(steadyH) * 2, '凶的加注/全下显著多于稳')
  assert.ok(raiseH(bragH) > raiseH(steadyH) * 2, '爱吹牛下注显著多于稳')
  for (const c of [steadyH, aggH, bragH]) {
    const total = ['fold', 'check', 'call', 'raise', 'allin'].reduce((a, k) => a + c[k], 0)
    assert.ok(c.allin < total * 0.15, '没有频繁无脑全下')
    assert.ok(c.check + c.call > c.fold, '不是一手乱弃')
    assert.ok(c.raise > 0, '会主动下注')
  }
  const steadyF = simFore('steady', 43, 150), aggF = simFore('aggressive', 43, 150), bragF = simFore('bragger', 43, 150)
  const raiseF = c => c.raise + c.allin
  assert.ok(raiseF(aggF) > raiseF(steadyF), '额头凶比稳更敢下注')
  assert.ok(raiseF(bragF) > raiseF(aggF), '额头爱吹牛比凶更松')
  assert.ok(bragF.allin > 0 && steadyF.allin === 0, '爱吹牛会过度加注但稳不鲁莽全下')
  assert.ok(steadyF.check + steadyF.call > steadyF.fold, '额头稳以看牌为主不乱送')
})
