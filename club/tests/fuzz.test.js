'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const H = require('../rules/holdem')
const F = require('../rules/forehead')
const D = require('../rules/dice')
const { mulberry32, shuffle, sumChips } = require('./helpers')

test('随机合法动作守恒 · 德州 2000 把（含无注弃牌、短全下、自动盖牌）：筹码不丢、底池不空承接、结算 pot 清零', () => {
  const rng = mulberry32(5150), counts = [2, 3, 5, 8]
  for (let h = 0; h < 2000; h++) {
    const n = counts[h % counts.length], ids = Array.from({ length: n }, (_, i) => i)
    const ps = ids.map(id => ({ id, chips: 1 + Math.floor(rng() * 400) }))
    const total = ps.reduce((a, p) => a + p.chips, 0), button = ids[Math.floor(rng() * n)]
    let s = H.start({ players: ps, button, deck: shuffle(rng), sb: 10, bb: 20 }).state, guard = 0
    while (s.phase !== 'result') {
      assert.ok(++guard <= 500, '不卡死')
      const sid = s.turn, v = H.observe(s, sid), action = v.actions[Math.floor(rng() * v.actions.length)]
      const move = { seat: sid, action }
      if (action === 'raise') { assert.ok(v.max >= v.min); move.amount = v.max - Math.floor(rng() * (v.max - v.min + 1)) }
      const r = H.act(s, move); assert.equal(r.ok, true, JSON.stringify(move) + ' ' + r.error); s = r.state
    }
    assert.equal(s.phase, 'result'); assert.equal(sumChips(s), total, '第 ' + (h + 1) + ' 把筹码守恒')
    assert.equal(s.pot, 0); assert.ok(s.pots.every(p => p.seats.length > 0), '每个底池都有承接者')
    assert.ok(s.pots.reduce((a, p) => a + p.amount, 0) <= total)
    assert.ok(s.result.wins.every(w => w.amount >= 0))
  }
})

test('随机合法动作守恒 · 额头 2000 把（含超短筹码、全下、连续弃牌）：筹码不丢、底池不空承接、结算 pot 清零', () => {
  const rng = mulberry32(6160), counts = [2, 3, 5, 8]
  for (let h = 0; h < 2000; h++) {
    const n = counts[h % counts.length], ids = Array.from({ length: n }, (_, i) => i)
    const ps = ids.map(id => ({ id, chips: 1 + Math.floor(rng() * 300) }))
    const total = ps.reduce((a, p) => a + p.chips, 0), dealer = ids[Math.floor(rng() * n)]
    let s = F.start({ players: ps, dealer, deck: shuffle(rng), ante: 20 }).state, guard = 0
    while (s.phase !== 'result') {
      assert.ok(++guard <= 500, '不卡死')
      const sid = s.turn, v = F.observe(s, sid), action = v.actions[Math.floor(rng() * v.actions.length)]
      const move = { seat: sid, action }
      if (action === 'raise') { assert.ok(v.max >= v.min); move.amount = v.max - Math.floor(rng() * (v.max - v.min + 1)) }
      const r = F.act(s, move); assert.equal(r.ok, true, JSON.stringify(move) + ' ' + r.error); s = r.state
    }
    assert.equal(s.phase, 'result'); assert.equal(sumChips(s), total, '第 ' + (h + 1) + ' 把筹码守恒')
    assert.equal(s.pot, 0); assert.ok(s.pots.every(p => p.seats.length > 0), '每个底池都有承接者')
    assert.ok(s.pots.reduce((a, p) => a + p.amount, 0) <= total)
  }
})

test('随机合法动作守恒 · 大话骰 1500 把（含多人劈、反劈、投降、自动窗口结算）：筹码不丢不增', () => {
  const rng = mulberry32(7170)
  for (let h = 0; h < 1500; h++) {
    const n = 2 + Math.floor(rng() * 7), ids = Array.from({ length: n }, (_, i) => i)
    const ante = [20, 50, 100][Math.floor(rng() * 3)]
    const ps = ids.map(id => ({ id, chips: 1 + Math.floor(rng() * 400) }))
    const total = ps.reduce((a, p) => a + p.chips, 0)
    const rolls = ids.map(id => ({ seat: id, ...D.rollHand((lo, hi) => lo + Math.floor(rng() * (hi - lo))) }))
    let s = D.start({ players: ps, ante, rolls, starter: ids[Math.floor(rng() * n)] }).state, now = 0, guard = 0
    while (s.phase !== 'result') {
      assert.ok(++guard <= 3000, '不卡死')
      if (s.piWindow) {
        for (const id of ids) if (rng() < 0.35) { const r = D.act(s, { seat: id, action: 'pi', now }); if (r.ok) s = r.state }
        const deadline = s.piWindow.until, r = D.act(s, { timer: 'closePi', now: deadline }); assert.equal(r.ok, true); s = r.state
        now = s.challenge ? s.challenge.until - 1000 : now + 3000
      } else if (s.challenge) {
        const sid = s.challenge.target, roll = rng(), reply = D.observe(s, sid, now)
        let r
        if (roll < 0.25 && reply.actions.includes('surrender')) r = D.act(s, { seat: sid, action: 'surrender', now })
        else if (roll < 0.55 && reply.actions.includes('fanpi')) r = D.act(s, { seat: sid, action: 'fanpi', now })
        else r = D.act(s, { timer: 'resolveChallenge', now: s.challenge.until })
        assert.equal(r.ok, true, r.error); s = r.state
      } else {
        const sid = s.turn, bids = D.legalBids(s, sid)
        assert.ok(bids.length > 0, '轮到叫时必有合法加叫')
        const choices = bids.map(b => ({ ...b, action: 'bid' })); if (s.bid) choices.push({ action: 'kai' })
        const move = choices[Math.floor(rng() * choices.length)], r = D.act(s, { ...move, seat: sid, now })
        assert.equal(r.ok, true, JSON.stringify(move) + ' ' + r.error); s = r.state
      }
    }
    assert.equal(sumChips(s), total, '第 ' + (h + 1) + ' 把筹码守恒')
    assert.ok(s.result.wins.length === 1 && s.result.wins[0].amount >= 0)
  }
})
