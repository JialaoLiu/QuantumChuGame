'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const D = require('../rules/dice')

const VALID = [2, 2, 3, 4, 4]
function stateFor(n, overrides = {}, opts = {}) {
  const players = Array.from({ length: n }, (_, id) => ({ id, chips: 1000 }))
  const rolls = players.map(p => ({ seat: p.id, dice: (overrides[p.id] || VALID).slice(), shakes: 0 }))
  return D.start({ players, ante: opts.ante || 50, rolls, starter: opts.starter ?? 0, lastLoser: opts.lastLoser, handNo: opts.handNo || 1 })
}
function act(state, move) { const r = D.act(state, move); assert.equal(r.ok, true, '期望合法 ' + JSON.stringify(move) + ' ' + r.error); return r }
function withBid(n, bid) { const s = stateFor(n).state; s.bid = { seat: 0, ...bid }; s.turn = 1; return s }

test('散骰判定与自动重摇：五颗全不同才散，摇到非散为止并记录重摇次数', () => {
  assert.equal(D.isScatter([1, 2, 3, 4, 5]), true)
  assert.equal(D.isScatter([1, 1, 3, 4, 5]), false)
  assert.equal(D.isScatter([1, 2, 3, 4]), false)
  const seq = [1, 2, 3, 4, 5, 2, 3, 4, 5, 6, 1, 1, 2, 3, 4]
  let i = 0
  const rolled = D.rollHand(() => seq[i++])
  assert.deepEqual(rolled.dice, [1, 1, 2, 3, 4]); assert.equal(rolled.shakes, 2)
  const players = [{ id: 0, chips: 1000 }, { id: 1, chips: 1000 }, { id: 2, chips: 1000 }]
  const r = stateFor(3)
  assert.equal(r.events.filter(e => e.type === 'shake').length, 0)
  const r2 = D.start({ players, ante: 50, rolls: [{ seat: 0, dice: [1, 1, 2, 3, 4], shakes: 2 }, { seat: 1, dice: VALID, shakes: 0 }, { seat: 2, dice: [6, 6, 1, 2, 3], shakes: 1 }] })
  assert.equal(r2.events.filter(e => e.type === 'shake' && e.seat === 0).length, 2)
  assert.equal(r2.events.filter(e => e.type === 'shake' && e.seat === 2).length, 1)
  assert.throws(() => D.start({ players, ante: 50, rolls: [{ seat: 0, dice: [1, 2, 3, 4, 5], shakes: 0 }, { seat: 1, dice: VALID, shakes: 0 }, { seat: 2, dice: VALID, shakes: 0 }] }))
})

test('围骰算六、不靠一的纯围骰算七、斋不加；全一在非斋可作任意点数的六颗', () => {
  assert.equal(D.countMatchingDice([3, 3, 3, 3, 3], 3, false), 7)
  assert.equal(D.countMatchingDice([3, 3, 3, 3, 1], 3, false), 6)
  assert.equal(D.countMatchingDice([1, 1, 1, 1, 1], 2, false), 6)
  assert.equal(D.countMatchingDice([3, 3, 3, 3, 1], 3, true), 4)
  assert.equal(D.countMatchingDice([3, 3, 3, 3, 3], 3, true), 5)
  assert.equal(D.countMatchingDice([1, 1, 1, 1, 1], 1, true), 5)
  assert.equal(D.countMatchingDice([1, 2, 2, 4, 5], 2, false), 3)
  assert.equal(D.countMatchingDice([1, 2, 2, 4, 5], 2, true), 2)
})

test('起叫下限：不斋为人数 1.5 倍向上取整，斋为人数；叫 1 自动按斋结算', () => {
  assert.equal(D.openingMin(2, false), 3); assert.equal(D.openingMin(2, true), 2)
  assert.equal(D.openingMin(3, false), 5); assert.equal(D.openingMin(3, true), 3)
  assert.equal(D.openingMin(8, false), 12); assert.equal(D.openingMin(8, true), 8)
  const s = stateFor(3).state
  assert.equal(D.act(s, { seat: 0, action: 'bid', count: 4, face: 3, zhai: false, now: 0 }).ok, false)
  assert.equal(D.act(s, { seat: 0, action: 'bid', count: 2, face: 1, zhai: false, now: 0 }).ok, false)
  const zhai = D.act(s, { seat: 0, action: 'bid', count: 3, face: 4, zhai: true, now: 0 })
  assert.equal(zhai.ok, true); assert.equal(zhai.state.bid.zhai, true)
  const one = D.act(s, { seat: 0, action: 'bid', count: 3, face: 1, now: 0 })
  assert.equal(one.ok, true); assert.equal(one.state.bid.zhai, true)
  const normal = D.act(s, { seat: 0, action: 'bid', count: 5, face: 2, now: 0 })
  assert.equal(normal.ok, true); assert.equal(normal.state.bid.zhai, false)
})

test('加叫合法性：个数更多点数随意，同个数点数更大；非法叫法逐一拒绝', () => {
  const normal = withBid(4, { count: 5, face: 4, zhai: false })
  assert.ok(D.validateBid(normal, { count: 6, face: 2 }).bid)
  assert.ok(D.validateBid(normal, { count: 5, face: 5 }).bid)
  assert.ok(D.validateBid(normal, { count: 5, face: 6, zhai: true }).bid, '更高点数可加斋')
  assert.equal(D.validateBid(normal, { count: 5, face: 3 }).error, '叫法没有压过上一口')
  assert.equal(D.validateBid(normal, { count: 5, face: 4, zhai: true }).error !== undefined, true)
  assert.equal(D.validateBid(normal, { count: 4, face: 6 }).error !== undefined, true)
  const zhai = withBid(4, { count: 5, face: 3, zhai: true })
  assert.ok(D.validateBid(zhai, { count: 6, face: 2, zhai: true }).bid)
  assert.ok(D.validateBid(zhai, { count: 5, face: 4, zhai: true }).bid)
  assert.ok(D.validateBid(zhai, { count: 5, face: 1, zhai: true }).bid, '斋时 1 最大')
  assert.equal(D.validateBid(zhai, { count: 5, face: 2, zhai: true }).error !== undefined, true)
  assert.equal(D.validateBid(zhai, { count: 6, face: 2, zhai: false }).error, '叫斋后只能继续叫斋或飞')
  assert.equal(D.validateBid(withBid(4, { count: 5, face: 6, zhai: true }), { count: 5, face: 1, zhai: true }).bid.zhai, true)
  const top = withBid(2, { count: 14, face: 1, zhai: true })
  assert.ok(D.validateBid(top, { count: 15, face: 2, zhai: true }).bid, '规则没有叫数封顶，满数后仍可继续加叫')
  assert.ok(D.observe(top, 1, 0).actions.includes('bid'))
  assert.ok(D.legalBids(top, 1).length > 0)
  const huge = withBid(8, { count: 1000000, face: 6, zhai: true })
  assert.ok(D.legalBids(huge, 1).length > 0, '大叫数下电脑枚举仍有候选且常数级')
  assert.equal(D.normalizeBid({ count: Number.MAX_VALUE, face: 2, zhai: false }), null, '非安全整数叫数拒绝')
  assert.equal(D.normalizeBid({ count: Number.MAX_SAFE_INTEGER + 1, face: 2, zhai: false }), null)
  const ceiling = withBid(2, { count: Number.MAX_SAFE_INTEGER, face: 1, zhai: true })
  assert.deepEqual(D.observe(ceiling, 1, 0).actions, ['kai'], '到达安全整数极限时只保留开，不显示无法执行的叫')
  assert.equal(D.legalBids(ceiling, 1).length, 0)
})

test('飞：只有斋后可叫，数量至少上家两倍，恢复百搭；飞后可以重新加斋', () => {
  const normal = withBid(4, { count: 5, face: 4, zhai: false })
  assert.equal(D.validateBid(normal, { count: 10, face: 2, zhai: false, fly: true }).error, '只有斋之后才能叫飞')
  const zhai = withBid(4, { count: 5, face: 3, zhai: true })
  assert.equal(D.validateBid(zhai, { count: 9, face: 2, zhai: false, fly: true }).error, '飞至少要叫上家的两倍')
  assert.ok(D.validateBid(zhai, { count: 10, face: 2, zhai: false, fly: true }).bid)
  assert.equal(D.validateBid(zhai, { count: 10, face: 1, zhai: false, fly: true }).error !== undefined, true)
  assert.equal(D.validateBid(zhai, { count: 10, face: 2, zhai: true, fly: true }).error !== undefined, true)
  let s = stateFor(2).state
  s = act(s, { seat: 0, action: 'bid', count: 3, face: 1, zhai: true, now: 0 }).state
  s = act(s, { seat: 1, action: 'bid', count: 6, face: 2, zhai: false, fly: true, now: 0 }).state
  assert.equal(s.bid.zhai, false); assert.equal(s.bid.fly, true); assert.equal(s.turn, 0)
  const again = D.act(s, { seat: 0, action: 'bid', count: 7, face: 2, zhai: false, now: 0 })
  assert.equal(again.ok, true, '飞后恢复普通加叫')
})

test('两人局没有劈；叫完三家以上有 3 秒窗口，叫的人和下家不能劈，重复劈拒绝', () => {
  const two = stateFor(2).state
  const bid2 = act(two, { seat: 0, action: 'bid', count: 3, face: 2, now: 100 }).state
  assert.equal(bid2.piWindow, null); assert.equal(bid2.turn, 1)
  assert.ok(D.observe(bid2, 1).actions.includes('kai')); assert.ok(!D.observe(bid2, 1).actions.includes('pi'))
  const s = stateFor(5).state
  const r = act(s, { seat: 0, action: 'bid', count: 5, face: 3, zhai: true, now: 100 })
  assert.equal(r.state.piWindow.until, 3100)
  assert.deepEqual(D.observe(r.state, 0, 101).actions, [])
  assert.deepEqual(D.observe(r.state, 1, 101).actions, [], '下家不能劈')
  for (const sid of [2, 3, 4]) assert.ok(D.observe(r.state, sid, 101).actions.includes('pi'))
  assert.equal(D.act(r.state, { seat: 1, action: 'pi', now: 200 }).ok, false)
  assert.equal(D.act(r.state, { seat: 2, action: 'pi', now: 3101 }).ok, false)
  const once = D.act(r.state, { seat: 2, action: 'pi', now: 500 }); assert.equal(once.ok, true)
  assert.equal(D.act(once.state, { seat: 2, action: 'pi', now: 600 }).ok, false)
})

test('多人劈按座位顺时针离叫家最近者选中，不看点击先后；窗口结束才结算', () => {
  let s = stateFor(5).state
  s = act(s, { seat: 0, action: 'bid', count: 5, face: 3, zhai: true, now: 0 }).state
  s = act(s, { seat: 4, action: 'pi', now: 900 }).state
  s = act(s, { seat: 2, action: 'pi', now: 2500 }).state
  s = act(s, { seat: 3, action: 'pi', now: 2900 }).state
  assert.equal(D.act(s, { timer: 'closePi', now: 2999 }).ok, false)
  const closed = act(s, { timer: 'closePi', now: 3000 })
  assert.deepEqual(closed.state.challenge, { type: 'pi', by: 2, target: 0, until: 8000 })
  assert.equal(closed.events.some(e => e.type === 'kai' && e.kind === 'pi' && e.seat === 2), true)
  assert.deepEqual(D.observe(closed.state, 0, 3001).actions, ['fanpi', 'surrender'])
  const none = act(stateFor(5).state, { seat: 0, action: 'bid', count: 5, face: 3, zhai: true, now: 0 }).state
  const noPi = act(none, { timer: 'closePi', now: 3000 })
  assert.equal(noPi.state.piWindow, null); assert.equal(noPi.state.challenge, null)
})

test('开：全桌够数被开者赢，不够开的人赢，各赢一份底注；输家为下一把先叫', () => {
  const truthDice = { 0: [2, 2, 3, 4, 4], 1: [2, 5, 5, 6, 6] }
  let s = stateFor(2, truthDice).state
  s = act(s, { seat: 0, action: 'bid', count: 3, face: 2, now: 0 }).state
  s = act(s, { seat: 1, action: 'kai', now: 100 }).state
  assert.deepEqual(s.challenge, { type: 'kai', by: 1, target: 0, until: 5100 })
  const r = act(s, { timer: 'resolveChallenge', now: 5100 })
  assert.equal(r.state.phase, 'result'); assert.equal(r.state.result.count, 3)
  assert.deepEqual(r.state.result.wins.map(w => [w.seat, w.amount]), [[0, 50]])
  assert.equal(r.state.seats[0].chips, 1050); assert.equal(r.state.seats[1].chips, 950)
  assert.equal(r.state.lastLoser, 1); assert.equal(r.state.starter, 1)
  assert.equal(D.observe(r.state, 0, 5100).seats.find(x => x.id === 1).dice.length, 5, '开骰后全桌亮骰')
  const falseDice = { 0: [2, 2, 3, 4, 4], 1: [5, 5, 6, 6, 3] }
  let f = stateFor(2, falseDice).state
  f = act(f, { seat: 0, action: 'bid', count: 3, face: 2, now: 0 }).state; f = act(f, { seat: 1, action: 'kai', now: 0 }).state
  const fr = act(f, { timer: 'resolveChallenge', now: 5000 })
  assert.equal(fr.state.result.count, 2); assert.deepEqual(fr.state.result.wins.map(w => [w.seat, w.amount]), [[1, 50]])
  assert.equal(fr.state.seats[0].chips, 950); assert.equal(fr.state.seats[1].chips, 1050)
  const next = stateFor(2, truthDice, { starter: 1, lastLoser: fr.state.lastLoser, handNo: 2 }).state
  assert.equal(next.turn, 0, '上一把输家（座位 0）先叫')
})

test('劈赔两倍、反劈赔四倍：够数叫家赢，不够劈家赢，后手输家下一把先叫', () => {
  const truth = { 0: [2, 2, 3, 4, 4], 1: [1, 1, 5, 6, 6], 2: [2, 5, 5, 6, 6] }
  function piState(dice) {
    let s = stateFor(3, dice).state
    s = act(s, { seat: 0, action: 'bid', count: 5, face: 2, now: 0 }).state
    s = act(s, { seat: 2, action: 'pi', now: 500 }).state
    return act(s, { timer: 'closePi', now: 3000 }).state
  }
  const p = piState(truth)
  const r = act(p, { timer: 'resolveChallenge', now: 8000 })
  assert.equal(r.state.result.reason, 'pi'); assert.equal(r.state.result.stake, 100); assert.equal(r.state.result.count, 5)
  assert.equal(r.state.seats[0].chips, 1100); assert.equal(r.state.seats[2].chips, 900); assert.equal(r.state.seats[1].chips, 1000)
  assert.equal(r.state.lastLoser, 2)
  const fan = act(p, { seat: 0, action: 'fanpi', now: 4000 })
  assert.equal(fan.state.phase, 'result'); assert.equal(fan.state.result.reason, 'fanpi'); assert.equal(fan.state.result.stake, 200)
  assert.equal(fan.state.seats[0].chips, 1200); assert.equal(fan.state.seats[2].chips, 800)
  assert.equal(fan.state.lastLoser, 2)
  assert.ok(fan.events.some(e => e.type === 'kai' && e.kind === 'fanpi' && e.seat === 0))
  assert.equal(D.act(fan.state, { seat: 2, action: 'resolve', now: 4100 }).ok, false)
  const lies = { 0: [2, 2, 3, 4, 4], 1: [1, 1, 5, 6, 6], 2: [5, 5, 6, 6, 4] }
  const pf = piState(lies)
  const rf = act(pf, { timer: 'resolveChallenge', now: 8000 })
  assert.equal(rf.state.result.count, 4); assert.equal(rf.state.seats[2].chips, 1100); assert.equal(rf.state.seats[0].chips, 900)
  assert.equal(rf.state.lastLoser, 0)
  const ff = act(pf, { seat: 0, action: 'fanpi', now: 4000 })
  assert.equal(ff.state.seats[2].chips, 1200); assert.equal(ff.state.seats[0].chips, 800); assert.equal(ff.state.lastLoser, 0)
})

test('投降赔一半：被开赔四分之一底注，被劈赔半份底注给劈的人；不亮别人的骰子', () => {
  let s = stateFor(2).state
  s = act(s, { seat: 0, action: 'bid', count: 3, face: 2, now: 0 }).state; s = act(s, { seat: 1, action: 'kai', now: 0 }).state
  const sr = act(s, { seat: 0, action: 'surrender', now: 1000 })
  assert.equal(sr.state.result.reason, 'surrender'); assert.deepEqual(sr.state.result.wins, [{ seat: 1, amount: 25, hand: '投降' }])
  assert.equal(sr.state.seats[0].chips, 975); assert.equal(sr.state.seats[1].chips, 1025)
  assert.equal(D.observe(sr.state, 1, 1000).seats.find(x => x.id === 0).dice.length, 0)
  assert.equal(D.observe(sr.state, 1, 1000).seats.find(x => x.id === 0).hidden, 5)
  assert.equal(D.observe(sr.state, 0, 1000).seats.find(x => x.id === 0).dice.length, 5)
  let p = stateFor(3, { 0: [2, 2, 3, 4, 4], 1: [1, 1, 5, 6, 6], 2: [5, 5, 6, 6, 4] }).state
  p = act(p, { seat: 0, action: 'bid', count: 5, face: 2, now: 0 }).state
  p = act(p, { seat: 2, action: 'pi', now: 500 }).state; p = act(p, { timer: 'closePi', now: 3000 }).state
  const ps = act(p, { seat: 0, action: 'surrender', now: 3500 })
  assert.deepEqual(ps.state.result.wins.map(w => [w.seat, w.amount]), [[2, 50]])
  assert.equal(ps.state.seats[0].chips, 950); assert.equal(ps.state.seats[2].chips, 1050); assert.equal(ps.state.seats[1].chips, 1000)
  assert.equal(ps.state.lastLoser, 0)
})

test('被开、被劈超过时限自动按原赌注结算；投降或反劈只能在回应窗口', () => {
  let s = stateFor(2).state
  s = act(s, { seat: 0, action: 'bid', count: 3, face: 2, now: 0 }).state; s = act(s, { seat: 1, action: 'kai', now: 0 }).state
  assert.equal(D.act(s, { timer: 'resolveChallenge', now: 4999 }).ok, false)
  assert.equal(D.act(s, { seat: 0, action: 'fanpi', now: 1000 }).ok, false, '被开不能反劈')
  const r = act(s, { timer: 'resolveChallenge', now: 5000 })
  assert.equal(r.state.phase, 'result'); assert.equal(r.state.result.stake, 50)
  const late = D.act(s, { seat: 0, action: 'surrender', now: 5001 })
  assert.equal(late.ok, false); assert.equal(late.error, '投降的时机已过')
  assert.equal(D.act(stateFor(3).state, { seat: 0, action: 'surrender', now: 0 }).ok, false)
})
