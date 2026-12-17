'use strict'

function activeSeats(state) {
  return state.seats.filter(s => s && s.inHand && !s.folded)
}

function nextClockwise(state, from, predicate) {
  for (let d = 1; d <= 8; d++) {
    const sid = (from + d) % 8
    const s = state.seats[sid]
    if (s && predicate(s, sid)) return sid
  }
  return -1
}

function totalPot(state) {
  return state.seats.reduce((n, s) => n + (s && s.inHand ? s.total : 0), 0)
}

function minRaiseTo(state) {
  return state.currentBet + state.lastRaiseSize
}

function raiseLocked(state, s) {
  return s.hasActed && s.actedVersion === state.raiseVersion
}

function legalActions(state, seatId) {
  if (!state || state.phase !== 'play' || state.turn !== seatId) return []
  const s = state.seats[seatId]
  if (!s || !s.inHand || s.folded || s.allin || s.chips <= 0) return []
  const need = Math.max(0, state.currentBet - s.bet)
  const out = ['fold']
  if (need === 0) out.push('check')
  else out.push('call')
  const maxTo = s.bet + s.chips
  const lock = raiseLocked(state, s)
  if (!lock && maxTo >= minRaiseTo(state) && maxTo > state.currentBet) out.push('raise')
  if (!lock && maxTo > state.currentBet) out.push('allin')
  else if (need >= s.chips) out.push('allin')
  return out
}

function roundComplete(state) {
  const able = activeSeats(state).filter(s => !s.allin && s.chips > 0)
  if (able.length === 0) return true
  return able.every(s => s.hasActed && s.bet >= state.currentBet)
}

function applyBetAction(state, seatId, action, endRound) {
  if (state.phase !== 'play') return { error: '当前不在下注阶段' }
  if (state.turn !== seatId) return { error: '还没轮到你' }
  const s = state.seats[seatId]
  if (!s || !s.inHand || s.folded || s.allin || s.chips <= 0) return { error: '当前不能行动' }
  const name = action.action
  const need = Math.max(0, state.currentBet - s.bet)
  const events = []
  const maxTo = s.bet + s.chips
  const commit = (pay) => {
    s.chips -= pay; s.bet += pay; s.total += pay
    if (s.chips === 0) s.allin = true
  }
  const makeRaise = (raiseTo, kind) => {
    if (raiseLocked(state, s)) return { error: '不足额全下不重开加注' }
    if (!Number.isSafeInteger(raiseTo) || raiseTo <= state.currentBet || raiseTo > maxTo) return { error: '加注金额不合法' }
    const fullNeed = state.lastRaiseSize
    const full = raiseTo - state.currentBet >= fullNeed
    if (!full && raiseTo !== maxTo) return { error: '加注金额低于最小加注' }
    const pay = raiseTo - s.bet
    if (pay <= 0) return { error: '加注金额不合法' }
    commit(pay)
    const inc = raiseTo - state.currentBet
    state.currentBet = raiseTo
    if (full) {
      state.raiseVersion++
      state.lastRaiseSize = inc
      for (const o of state.seats) if (o && o !== s && o.inHand && !o.folded) {
        o.hasActed = false
      }
    }
    s.hasActed = true
    s.actedVersion = state.raiseVersion
    state.lastAggressor = seatId
    events.push({ type: 'bet', seat: seatId, kind: kind || 'raise', amount: pay, to: raiseTo, allin: s.allin })
    return null
  }
  if (name === 'fold') {
    s.folded = true
    s.hasActed = true
    s.actedVersion = state.raiseVersion
    events.push({ type: 'fold', seat: seatId })
  } else if (name === 'check') {
    if (need !== 0) return { error: '面前有下注，不能过' }
    s.hasActed = true; s.actedVersion = state.raiseVersion
    events.push({ type: 'bet', seat: seatId, kind: 'check', amount: 0 })
  } else if (name === 'call') {
    if (need <= 0) return { error: '没有需要跟的筹码' }
    const pay = Math.min(need, s.chips)
    commit(pay)
    s.hasActed = true; s.actedVersion = state.raiseVersion
    events.push({ type: 'bet', seat: seatId, kind: 'call', amount: pay, allin: s.allin })
  } else if (name === 'raise') {
    if (typeof action.amount === 'string' || action.amount === null || action.amount === undefined) return { error: '加注金额不合法' }
    const err = makeRaise(action.amount, 'raise')
    if (err) return err
  } else if (name === 'allin') {
    if (maxTo <= state.currentBet) {
      const pay = s.chips
      commit(pay)
      s.hasActed = true; s.actedVersion = state.raiseVersion
      events.push({ type: 'bet', seat: seatId, kind: 'call', amount: pay, allin: true })
    } else {
      const err = makeRaise(maxTo, 'allin')
      if (err) return err
    }
  } else return { error: '未知动作' }
  state.pot = totalPot(state)
  if (activeSeats(state).length <= 1 || roundComplete(state)) {
    const more = endRound(state) || []
    events.push(...more)
  } else {
    const nxt = nextClockwise(state, seatId, o => o.inHand && !o.folded && !o.allin && o.chips > 0 && (!o.hasActed || o.bet < state.currentBet))
    if (nxt < 0) {
      const more = endRound(state) || []
      events.push(...more)
    } else state.turn = nxt
  }
  if (state.phase === 'play') state.pot = totalPot(state)
  return { events }
}

function reserveUncalled(state) {
  const events = []
  for (let guard = 0; guard < 9; guard++) {
    const rows = state.seats.filter(s => s && s.inHand && s.total > 0).map(s => ({ s, total: s.total })).sort((a, b) => b.total - a.total)
    if (rows.length === 0) break
    const top = rows[0]
    const second = rows[1]?.total || 0
    if (top.total <= second) break
    const amount = top.total - second
    top.s.total -= amount
    top.s.chips += amount
    top.s.allin = false
    events.push({ type: 'bet', seat: top.s.id, kind: 'refund', amount })
  }
  state.pot = totalPot(state)
  return events
}

function buildPots(state, eligibleIds) {
  const eligible = new Set(eligibleIds)
  const remain = new Map()
  for (const s of state.seats) if (s && s.inHand && s.total > 0) remain.set(s.id, s.total)
  const pots = []
  while (true) {
    let level = Infinity
    for (const v of remain.values()) if (v > 0 && v < level) level = v
    if (!Number.isFinite(level)) break
    const contributors = []
    for (const [sid, v] of remain) if (v > 0) contributors.push(sid)
    const amount = level * contributors.length
    for (const sid of contributors) remain.set(sid, remain.get(sid) - level)
    const seats = contributors.filter(sid => eligible.has(sid)).sort((a, b) => a - b)
    if (!pots.length) pots.push({ amount, seats })
    else {
      const prev = pots[pots.length - 1]
      if (prev.seats.length === seats.length && prev.seats.every((x, i) => x === seats[i])) prev.amount += amount
      else pots.push({ amount, seats })
    }
  }
  return pots
}

module.exports = { activeSeats, nextClockwise, totalPot, minRaiseTo, raiseLocked, legalActions, roundComplete, applyBetAction, reserveUncalled, buildPots }
