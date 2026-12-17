'use strict'

const { evaluate, rankValue } = require('./cards')
const D = require('./dice')

const PROFILES = ['steady', 'aggressive', 'bragger']

function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)) }
function has(view, a) { return Array.isArray(view.actions) && view.actions.includes(a) }
function meOf(view) { return view.seats.find(s => s.id === view.you) }

function raiseTo(view, potFraction, rng, style) {
  const my = meOf(view)
  const base = view.bigBlind || view.ante || 20
  const call = view.call || 0
  const current = (my?.bet || 0) + call
  const noise = 0.9 + rng() * 0.25
  let desired = current + call + Math.round(Math.max(potFraction * noise, 0.5) * view.pot / base) * base
  if (style === 'bragger') desired += Math.round((rng() - 0.25) * 2) * base
  let to = clamp(desired, view.min, view.max)
  to = Math.round(to / base) * base
  if (to < view.min) to = view.min
  if (to > view.max) to = view.max
  if (to > current && has(view, 'raise')) return { action: 'raise', amount: to }
  if (has(view, 'allin') && (!has(view, 'raise') || (style === 'aggressive' && rng() < 0.12))) return { action: 'allin' }
  if (has(view, 'call') && call > 0) return { action: 'call' }
  if (has(view, 'check')) return { action: 'check' }
  return { action: 'fold' }
}

function preflopStrength(cards) {
  if (!cards || cards.length !== 2) return 0.3
  const [a, b] = cards.map(rankValue).sort((x, y) => y - x)
  let s
  if (a === b) s = 0.5 + ((a - 2) / 12) * 0.3
  else {
    s = ((a - 2) / 12) * 0.29 + ((b - 2) / 12) * 0.24
    const suited = cards[0][1] === cards[1][1]
    const gap = a - b
    if (suited) s += 0.075
    if (gap === 1) s += 0.055; else if (gap === 2) s += 0.025
    if (a >= 13 && b >= 10) s += 0.07
    if (a === 14) s += 0.035
  }
  return clamp(s, 0.16, 0.86)
}

function holdemStrength(view) {
  const my = meOf(view)
  if (!my || !my.cards || my.cards.length !== 2) return 0.25
  if (!view.board || view.board.length < 3) return preflopStrength(my.cards)
  const all = [...my.cards, ...view.board]
  const hand = evaluate(all)
  const base = [0.16, 0.35, 0.56, 0.67, 0.77, 0.82, 0.9, 0.97, 1][hand.category]
  let s = base + ((hand.tie[0] || 2) - 2) / 12 * (hand.category <= 3 ? 0.09 : 0.04)
  const suits = {}; for (const c of all) suits[c[1]] = (suits[c[1]] || 0) + 1
  if (view.board.length < 5 && Math.max(...Object.values(suits)) === 4) s += 0.055
  return clamp(s, 0, 1)
}

function holdemStep(view, rng, style) {
  if (has(view, 'check') && !has(view, 'call') && !has(view, 'raise')) return { action: 'check' }
  const strength = holdemStrength(view)
  const call = view.call || 0
  const potOdds = call > 0 ? call / (view.pot + call) : 0
  const cfg = {
    steady: { foldAdd: 0.065, valueRaise: 0.72, raiseChance: 0.55, bluff: 0.04, size: [0.45, 0.72], open: 0.58 },
    aggressive: { foldAdd: 0.015, valueRaise: 0.59, raiseChance: 0.76, bluff: 0.14, size: [0.65, 1.05], open: 0.5 },
    bragger: { foldAdd: -0.025, valueRaise: 0.53, raiseChance: 0.8, bluff: 0.23, size: [0.85, 1.45], open: 0.43 },
  }[style] || {}
  const c = cfg.foldAdd !== undefined ? cfg : { foldAdd: 0.065, valueRaise: 0.72, raiseChance: 0.55, bluff: 0.04, size: [0.45, 0.72], open: 0.58 }
  const activeOpp = view.seats.filter(s => s.id !== view.you && s.inHand && !s.folded).length
  const canRaise = has(view, 'raise') || has(view, 'allin')
  const value = strength > c.valueRaise && rng() < c.raiseChance + (style === 'aggressive' ? 0.1 : 0)
  const bluffSpot = call <= Math.max(view.bigBlind || 20, view.pot * 0.2) && activeOpp <= 2
  let bluff = false
  if (!value && canRaise && bluffSpot) {
    const p = c.bluff * (style === 'steady' && call > 0 ? 0.35 : 1)
    bluff = rng() < p
  }
  if (value || bluff) {
    const span = c.size[1] - c.size[0]
    const frac = c.size[0] + rng() * span
    if (style === 'bragger' && strength > 0.9 && rng() < 0.14 && has(view, 'allin')) return { action: 'allin' }
    if (bluff && call > 0 && rng() < 0.35) return { action: 'call' }
    return raiseTo(view, frac, rng, style)
  }
  if (call === 0) {
    if (has(view, 'check')) return { action: 'check' }
    return { action: 'fold' }
  }
  const need = potOdds + c.foldAdd - (strength > 0.45 ? 0.04 : 0)
  if (strength >= need || (call <= Math.max(1, view.pot * 0.06) && strength > 0.24) || rng() < c.bluff * 0.22) {
    if (call >= (meOf(view)?.chips || 0)) return strength >= Math.max(0.38, need) ? { action: 'call' } : { action: 'fold' }
    return { action: 'call' }
  }
  return { action: 'fold' }
}

function foreheadEquity(view) {
  const my = meOf(view)
  const seen = new Set()
  const opponents = []
  for (const s of view.seats) {
    if (s.id === view.you || !s.inHand) continue
    if (s.cards && s.cards[0]) { seen.add(s.cards[0]); if (!s.folded) opponents.push(rankValue(s.cards[0])) }
  }
  let total = 0, win = 0, tie = 0
  for (const r of '23456789TJQKA') for (const su of 'shdc') {
    const card = r + su
    if (seen.has(card)) continue
    const v = '23456789TJQKA'.indexOf(r) + 2
    total++
    let beaten = 0, equal = 0
    for (const o of opponents) { if (v < o) beaten++; else if (v === o) equal++ }
    if (beaten === 0) { if (equal === 0) win++; else tie++ }
  }
  if (!total) return 0
  return (win + tie * 0.5) / total
}

function foreheadStep(view, rng, style) {
  if (!view.actions || view.actions.length === 0) return null
  const equity = foreheadEquity(view)
  const call = view.call || 0
  const potOdds = call > 0 ? call / (view.pot + call) : 0
  const cfg = {
    steady: { foldAdd: 0.075, betAt: 0.63, raiseAt: 0.76, raiseChance: 0.5, bluff: 0.035, size: [0.45, 0.7] },
    aggressive: { foldAdd: 0.025, betAt: 0.54, raiseAt: 0.63, raiseChance: 0.74, bluff: 0.12, size: [0.65, 1.0] },
    bragger: { foldAdd: -0.01, betAt: 0.48, raiseAt: 0.57, raiseChance: 0.78, bluff: 0.2, size: [0.8, 1.35] },
  }[style]
  const c = cfg || { foldAdd: 0.075, betAt: 0.63, raiseAt: 0.76, raiseChance: 0.5, bluff: 0.035, size: [0.45, 0.7] }
  const canRaise = has(view, 'raise') || has(view, 'allin')
  const activeOpp = view.seats.filter(s => s.id !== view.you && s.inHand && !s.folded).length
  const value = equity >= (call > 0 ? c.raiseAt : c.betAt) && canRaise && rng() < c.raiseChance
  const bluff = !value && canRaise && activeOpp <= 2 && (call === 0 || call <= view.pot * 0.3) && rng() < c.bluff
  if (value || bluff) {
    const frac = c.size[0] + rng() * (c.size[1] - c.size[0])
    return raiseTo(view, frac, rng, style)
  }
  if (call === 0) return { action: has(view, 'check') ? 'check' : 'fold' }
  const pressure = call / Math.max(1, view.pot + call)
  const required = Math.max(potOdds + c.foldAdd, pressure * 0.95 + c.foldAdd)
  if (equity >= required || (call <= Math.max(1, view.pot * 0.05) && equity > 0.12)) return { action: 'call' }
  return { action: 'fold' }
}

const DIST_CACHE = new Map()
function opponentDistribution(face, zhai) {
  const key = `${face}:${zhai ? 1 : 0}`
  if (DIST_CACHE.has(key)) return DIST_CACHE.get(key)
  const counts = Array(8).fill(0)
  let total = 0
  const dice = [0, 0, 0, 0, 0]
  for (dice[0] = 1; dice[0] <= 6; dice[0]++) for (dice[1] = 1; dice[1] <= 6; dice[1]++)
    for (dice[2] = 1; dice[2] <= 6; dice[2]++) for (dice[3] = 1; dice[3] <= 6; dice[3]++)
      for (dice[4] = 1; dice[4] <= 6; dice[4]++) {
        if (new Set(dice).size === 5) continue
        total++
        counts[D.countMatchingDice(dice, face, zhai)]++
      }
  const dist = counts.map(n => n / total)
  DIST_CACHE.set(key, dist)
  return dist
}

function probabilityAtLeast(view, count, face, zhai) {
  const my = meOf(view)
  if (!my || !my.dice || my.dice.length !== 5) return 0
  const n = view.seats.filter(s => s.inHand).length
  const one = opponentDistribution(face, zhai)
  let dp = Array(60).fill(0); dp[0] = 1; dp[D.countMatchingDice(my.dice, face, zhai)] = 1
  // Keep the known own contribution separate from opponents' convolution.
  const own = D.countMatchingDice(my.dice, face, zhai)
  dp = Array(60).fill(0); dp[0] = 1
  let max = 0
  for (let k = 0; k < n - 1; k++) {
    const nd = Array(60).fill(0)
    for (let t = 0; t <= max; t++) if (dp[t]) for (let c = 0; c < one.length; c++) if (one[c]) nd[t + c] += dp[t] * one[c]
    max += 7; dp = nd
  }
  let p = 0
  for (let t = Math.max(0, count - own); t <= max; t++) p += dp[t]
  return clamp(p, 0, 1)
}

function chooseBid(view, rng, style) {
  const candidates = D.legalBids(view, view.you)
  if (!candidates.length) return null
  const cfg = { steady: { min: 0.46, w: 1, count: 0.016, face: 0.005, fly: 0.03 }, aggressive: { min: 0.36, w: 0.76, count: 0.024, face: 0.008, fly: 0.1 }, bragger: { min: 0.26, w: 0.55, count: 0.032, face: 0.012, fly: 0.17 } }[style]
  const c = cfg || { min: 0.46, w: 1, count: 0.016, face: 0.005, fly: 0.03 }
  let best = null, bestScore = -Infinity
  for (const b of candidates) {
    const p = probabilityAtLeast(view, b.count, b.face, b.zhai)
    if (p < c.min && rng() > 0.04) continue
    let score = p * c.w + b.count * c.count + b.face * c.face + (b.fly ? c.fly : 0) + (rng() - 0.5) * 0.035
    if (style === 'steady') score -= (b.fly ? 0.08 : 0) + (b.count > 8 ? 0.02 : 0)
    if (score > bestScore) { bestScore = score; best = b }
  }
  if (!best) {
    let top = null, tp = -1
    for (const b of candidates) { const p = probabilityAtLeast(view, b.count, b.face, b.zhai); if (p > tp) { tp = p; top = b } }
    best = top
  }
  if (!best) return null
  return { action: 'bid', count: best.count, face: best.face, zhai: best.zhai, fly: best.fly }
}

function diceStep(view, rng, style) {
  if (!view.actions || view.actions.length === 0) return null
  const thresholds = {
    steady: { open: 0.62, pi: 0.68, fanpi: 0.58, surrender: 0.34 },
    aggressive: { open: 0.54, pi: 0.6, fanpi: 0.49, surrender: 0.3 },
    bragger: { open: 0.49, pi: 0.64, fanpi: 0.43, surrender: 0.25 },
  }[style]
  const t = thresholds || { open: 0.62, pi: 0.68, fanpi: 0.58, surrender: 0.34 }
  if (has(view, 'pi')) {
    if (!view.bid) return null
    const falseProb = 1 - probabilityAtLeast(view, view.bid.count, view.bid.face, view.bid.zhai)
    const noise = style === 'bragger' ? 0.12 : style === 'aggressive' ? 0.07 : 0.035
    if (falseProb + (rng() - 0.5) * noise > t.pi) return { action: 'pi' }
    return null
  }
  if (has(view, 'fanpi') || has(view, 'surrender')) {
    const p = view.bid ? probabilityAtLeast(view, view.bid.count, view.bid.face, view.bid.zhai) : 0.5
    if (has(view, 'fanpi') && p >= t.fanpi && rng() < 0.82) return { action: 'fanpi' }
    if (has(view, 'fanpi') && style === 'bragger' && p < t.surrender && rng() < 0.16) return { action: 'fanpi' }
    if (has(view, 'surrender') && p < t.surrender && rng() < 0.72) return { action: 'surrender' }
    return null
  }
  if (has(view, 'bid') || has(view, 'kai')) {
    if (view.bid && has(view, 'kai')) {
      const p = probabilityAtLeast(view, view.bid.count, view.bid.face, view.bid.zhai)
      const noise = style === 'bragger' ? 0.11 : style === 'aggressive' ? 0.065 : 0.035
      if (1 - p + (rng() - 0.5) * noise > t.open) return { action: 'kai' }
    }
    if (has(view, 'bid')) return chooseBid(view, rng, style)
  }
  return null
}

function chooseAction(view, rng = null) {
  if (typeof rng !== 'function') rng = () => 0.5
  if (!view) return null
  const my = meOf(view)
  const style = PROFILES.includes(my?.style) ? my.style : 'steady'
  switch (view.game) {
    case 'holdem': return holdemStep(view, rng, style)
    case 'forehead': return foreheadStep(view, rng, style)
    case 'dice': return diceStep(view, rng, style)
    default: return null
  }
}

module.exports = { PROFILES, chooseAction, holdemStrength, preflopStrength, foreheadEquity, probabilityAtLeast, opponentDistribution }
