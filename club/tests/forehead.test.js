'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const F = require('../rules/forehead')
const { makeDeck } = require('../rules/cards')

function rigged(ids, dealer, cards) {
  const order = []
  for (let d = 1; d <= 8; d++) { const sid = (dealer + d) % 8; if (ids.includes(sid)) order.push(sid) }
  const prefix = order.map(sid => cards[sid])
  assert.equal(new Set(prefix).size, prefix.length)
  return [...prefix, ...makeDeck().filter(c => !prefix.includes(c))]
}
function start(stacks, cards, opts = {}) {
  const ids = stacks.map((_, i) => opts.ids ? opts.ids[i] : i)
  const players = stacks.map((chips, i) => ({ id: ids[i], chips }))
  const dealer = opts.dealer ?? ids[0]
  return F.start({ players, dealer, ante: opts.ante ?? 20, deck: rigged(ids, dealer, cards) })
}
function play(s, seat, action, amount) {
  const move = { seat, action }; if (amount !== undefined) move.amount = amount
  const r = F.act(s, move); assert.equal(r.ok, true, JSON.stringify(move) + ' ' + r.error); return r
}

test('发牌：每人一张，从庄家左边行动；自己看不见自己的牌，看得见所有人的牌', () => {
  const s = start([1000, 1000, 1000], { 0: 'As', 1: '2c', 2: 'Kh' }).state
  assert.equal(s.turn, 1); assert.equal(s.dealer, 0); assert.equal(s.pot, 60)
  const v0 = F.observe(s, 0)
  assert.deepEqual(v0.seats.find(x => x.id === 0).cards, []); assert.equal(v0.seats.find(x => x.id === 0).hidden, 1)
  assert.deepEqual(v0.seats.find(x => x.id === 1).cards, ['2c']); assert.equal(v0.seats.find(x => x.id === 1).hidden, 0)
  assert.deepEqual(v0.seats.find(x => x.id === 2).cards, ['Kh'])
  const v1 = F.observe(s, 1)
  assert.deepEqual(v1.seats.find(x => x.id === 1).cards, []); assert.equal(v1.seats.find(x => x.id === 1).hidden, 1)
  assert.deepEqual(v1.seats.find(x => x.id === 0).cards, ['As'])
})

test('下注规则同德州：最小下注等于底注，过、下注、跟、加注、弃按轮次验证', () => {
  let s = start([1000, 1000, 1000], { 0: 'As', 1: '2c', 2: 'Kh' }).state
  assert.equal(F.act(s, { seat: 2, action: 'check' }).ok, false)
  assert.equal(F.act(s, { seat: 1, action: 'raise', amount: 10 }).ok, false, '低于底注')
  assert.equal(F.act(s, { seat: 1, action: 'raise', amount: 30.5 }).ok, false)
  s = play(s, 1, 'raise', 20).state; assert.equal(s.turn, 2); assert.equal(s.currentBet, 20)
  s = play(s, 2, 'call').state; assert.equal(s.turn, 0)
  assert.equal(F.observe(s, 0).call, 20); assert.equal(F.observe(s, 0).min, 40)
  s = play(s, 0, 'raise', 40).state; assert.equal(s.turn, 1); assert.equal(s.currentBet, 40)
  s = play(s, 1, 'call').state; s = play(s, 2, 'call').state
  assert.equal(s.phase, 'result'); assert.equal(s.pot, 0)
  const wins = s.result.wins.map(w => [w.seat, w.amount, w.hand])
  assert.deepEqual(wins, [[0, 180, 'A']])
  assert.deepEqual(s.seats.slice(0, 3).map(x => x.chips), [1120, 940, 940])
})

test('平分和零头：平手均分，余下零头给庄家左边最近的赢家，已弃者的底注留在池中', () => {
  const s0 = start([100, 100, 100], { 0: 'As', 1: '2c', 2: 'Ah' }, { ante: 3 }).state
  let s = play(s0, 1, 'fold').state; s = play(s, 2, 'check').state; s = play(s, 0, 'check').state
  assert.equal(s.phase, 'result'); assert.deepEqual(s.pots, [{ amount: 9, seats: [0, 2] }])
  assert.deepEqual(s.seats.slice(0, 3).map(x => x.chips), [101, 97, 102])
  assert.deepEqual(Object.fromEntries(s.result.wins.map(w => [w.seat, w.amount])), { 0: 4, 2: 5 })
  assert.equal(s.seats[0].chips + s.seats[1].chips + s.seats[2].chips, 300)
})

test('一把结束才揭自己的牌：摊牌后所有人（含已弃者）的牌都公开', () => {
  let s = start([1000, 1000, 1000], { 0: 'As', 1: '2c', 2: 'Kh' }).state
  s = play(s, 1, 'fold').state; s = play(s, 2, 'check').state; s = play(s, 0, 'check').state
  assert.equal(s.phase, 'result')
  const v = F.observe(s, 0)
  assert.deepEqual(v.seats.find(x => x.id === 0).cards, ['As']); assert.equal(v.seats.find(x => x.id === 0).hidden, 0)
  assert.deepEqual(v.seats.find(x => x.id === 1).cards, ['2c'])
  assert.deepEqual(v.seats.find(x => x.id === 2).cards, ['Kh'])
  assert.deepEqual(s.result.wins.map(w => [w.seat, w.amount, w.hand]), [[0, 60, 'A']])
})

test('全弃：只剩一人直接赢，无须比牌，结束时仍揭下所有人的牌', () => {
  const s0 = start([1000, 1000], { 0: '2c', 1: 'As' }).state
  assert.equal(s0.turn, 1)
  const r = play(s0, 1, 'fold'); const s = r.state
  assert.equal(s.phase, 'result'); assert.equal(s.result.reason, 'fold')
  assert.deepEqual(s.result.wins.map(w => [w.seat, w.amount]), [[0, 40]])
  assert.deepEqual(s.seats.slice(0, 2).map(x => x.chips), [1020, 980])
  const v = F.observe(s, 1)
  assert.deepEqual(v.seats.find(x => x.id === 0).cards, ['2c']); assert.deepEqual(v.seats.find(x => x.id === 1).cards, ['As'])
})

test('全下无需再行动时直接摊牌，按牌点分池并保持筹码守恒', () => {
  const s = start([20, 100, 15], { 0: 'Kd', 1: 'As', 2: 'Qh' }).state
  assert.equal(s.seats[0].allin, true); assert.equal(s.seats[2].allin, true); assert.equal(s.phase, 'result')
  assert.equal(s.pot, 0, '直接摊牌后内部底池也必须清零'); assert.equal(s.board.length, 0)
  assert.deepEqual(s.pots, [{ amount: 45, seats: [0, 1, 2] }, { amount: 10, seats: [0, 1] }])
  assert.deepEqual(s.seats.slice(0, 3).map(x => x.chips), [0, 135, 0])
  assert.equal(s.result.wins.length, 1); assert.equal(s.result.wins[0].seat, 1); assert.equal(s.result.wins[0].amount, 55)
})

test('下注不足底注的玩家以全下参与，多余下注退回', () => {
  const deck = rigged([0, 1], 0, { 0: '2c', 1: 'As' })
  let s = F.start({ players: [{ id: 0, chips: 100 }, { id: 1, chips: 150 }], dealer: 0, ante: 20, deck }).state
  s = play(s, 1, 'raise', 130).state
  const r = play(s, 0, 'call'); s = r.state
  assert.equal(s.phase, 'result')
  assert.ok(r.events.some(e => e.type === 'bet' && e.kind === 'refund' && e.amount === 50))
  assert.equal(s.seats[0].chips, 0); assert.equal(s.seats[1].chips, 250)
  assert.deepEqual(s.pots, [{ amount: 200, seats: [0, 1] }])
})
