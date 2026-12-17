'use strict'

const { makeDeck, evaluate, compareScores } = require('./cards')
const B = require('./betting')

function clone(x) { return structuredClone(x) }
function nextIds(next, events) { for (const e of events) e.id = ++next._eventSeq; return events }

function start(action) {
  const players = (action.players || []).filter(p => p && Number.isInteger(p.id) && p.id >= 0 && p.id < 8 && Number.isSafeInteger(p.chips) && p.chips > 0)
  const uniq = new Set(players.map(p => p.id))
  if (players.length < 2 || players.length > 8 || uniq.size !== players.length) throw new Error('德州需要二到八名有筹码的玩家')
  const sb = action.sb ?? 10, bb = action.bb ?? 20
  if (!Number.isSafeInteger(sb) || !Number.isSafeInteger(bb) || sb < 0 || bb <= 0) throw new Error('盲注不合法')
  const deck = action.deck ? action.deck.slice() : makeDeck()
  const full = makeDeck()
  if (deck.length !== 52 || new Set(deck).size !== 52 || !full.every(c => deck.includes(c))) throw new Error('牌堆必须是完整五十二张牌')
  if (!players.some(p => p.id === action.button)) throw new Error('按钮座位不在本局')
  const state = {
    game: 'holdem', phase: 'play', handNo: action.handNo || 1, seats: Array(8).fill(null),
    dealer: action.button, turn: -1, pot: 0, pots: [], board: [], bid: null, challenge: null, result: null,
    street: 'preflop', deck, deckPos: 0, smallBlind: sb, bigBlind: bb, smallBlindSeat: -1, bigBlindSeat: -1,
    currentBet: 0, lastRaiseSize: bb, raiseVersion: 0, lastAggressor: null, _eventSeq: 0,
  }
  for (const p of players) state.seats[p.id] = {
    id: p.id, name: p.name || String(p.id), look: p.look ?? p.id, style: p.style || 'steady',
    chips: p.chips, debt: p.debt || 0, folded: false, allin: false, cards: [], bet: 0, total: 0,
    hasActed: false, actedVersion: 0, inHand: true, revealed: false,
  }
  const events = []
  const draw = () => state.deck[state.deckPos++]
  const order = []
  for (let d = 1; d <= 8; d++) if (uniq.has((state.dealer + d) % 8)) order.push((state.dealer + d) % 8)
  for (let round = 0; round < 2; round++) for (const sid of order) state.seats[sid].cards.push(draw())
  for (const sid of order) events.push({ type: 'deal', seat: sid })
  const n = players.length
  const sbSeat = n === 2 ? state.dealer : B.nextClockwise(state, state.dealer, s => s.inHand)
  const bbSeat = B.nextClockwise(state, sbSeat, s => s.inHand)
  state.smallBlindSeat = sbSeat; state.bigBlindSeat = bbSeat
  const post = (sid, amount, kind) => {
    const s = state.seats[sid]
    const pay = Math.min(amount, s.chips)
    s.chips -= pay; s.bet += pay; s.total += pay
    if (s.chips === 0) s.allin = true
    events.push({ type: 'bet', seat: sid, kind, amount: pay, blind: true, allin: s.allin })
  }
  post(sbSeat, sb, 'smallBlind'); post(bbSeat, bb, 'bigBlind')
  state.currentBet = Math.max(bb, state.seats[sbSeat].bet, state.seats[bbSeat].bet)
  state.lastRaiseSize = Math.max(bb, state.currentBet - bb)
  if (state.seats[sbSeat].bet > bb) state.lastAggressor = sbSeat
  state.pot = B.totalPot(state)
  const able = B.activeSeats(state).filter(s => !s.allin && s.chips > 0)
  const owes = able.some(s => s.bet < state.currentBet)
  if (able.length === 0 || (able.length === 1 && !owes)) {
    events.push(...finishRunout(state))
  } else {
    const from = n === 2 ? (state.dealer + 7) % 8 : bbSeat
    state.turn = B.nextClockwise(state, from, s => s.inHand && !s.folded && !s.allin && s.chips > 0)
    if (state.turn < 0) events.push(...finishRunout(state))
  }
  if (state.phase === 'play') state.pot = B.totalPot(state)
  return { ok: true, state, events: nextIds(state, events) }
}

function holdemRanker(state, sid) { return evaluate([...state.seats[sid].cards, ...state.board]) }

function preparePots(state, eligibleIds, events) {
  events.push(...B.reserveUncalled(state))
  // 若某个边池的所有出资者都已弃牌，池子不能消失：由仍有权争池的非弃牌者承接。
  const pots = B.buildPots(state, eligibleIds).map(p => ({ amount: p.amount, seats: p.seats.length ? p.seats.slice() : eligibleIds.slice() }))
  state.pots = pots.map(p => ({ amount: p.amount, seats: p.seats.slice() }))
  state.pot = 0
  return pots
}

function awardPot(state, pot, ranker, events, wins) {
  if (pot.seats.length === 1) {
    const sid = pot.seats[0]
    const hand = state.board.length >= 5 ? ranker(state, sid).name : ''
    state.seats[sid].chips += pot.amount
    if (!wins.has(sid)) wins.set(sid, { seat: sid, amount: 0, hand })
    wins.get(sid).amount += pot.amount
    events.push({ type: 'win', seat: sid, amount: pot.amount, pot: pot.amount, hand })
    return
  }
  let best = null
  const scored = pot.seats.map(sid => ({ sid, hand: ranker(state, sid) }))
  for (const x of scored) if (!best || compareScores(x.hand.score, best) > 0) best = x.hand.score
  const winners = scored.filter(x => compareScores(x.hand.score, best) === 0)
  const ordered = winners.slice().sort((a, b) => ((a.sid - state.dealer + 8) % 8 || 8) - ((b.sid - state.dealer + 8) % 8 || 8))
  const share = Math.floor(pot.amount / ordered.length)
  const odd = pot.amount - share * ordered.length
  for (let i = 0; i < ordered.length; i++) {
    const w = ordered[i], amount = share + (i === 0 ? odd : 0)
    state.seats[w.sid].chips += amount
    if (!wins.has(w.sid)) wins.set(w.sid, { seat: w.sid, amount: 0, hand: w.hand.name })
    wins.get(w.sid).amount += amount
    events.push({ type: 'win', seat: w.sid, amount, pot: pot.amount, hand: w.hand.name })
  }
}

function settlePots(state, pots, events) {
  const wins = new Map()
  for (const pot of pots) if (pot.seats.length) awardPot(state, pot, holdemRanker, events, wins)
  return [...wins.values()]
}

function showdownOrder(state) {
  const live = B.activeSeats(state)
  const liveIds = new Set(live.map(s => s.id))
  let start
  if (state.lastAggressor != null && liveIds.has(state.lastAggressor)) start = state.lastAggressor
  else start = B.nextClockwise(state, state.dealer, s => s.inHand && !s.folded)
  const order = []
  for (let d = 0; d < 8; d++) {
    const sid = (start + d) % 8
    if (liveIds.has(sid)) order.push(sid)
  }
  return order
}

// 正常河牌摊牌：自动依次亮牌。后位对每个自己有资格争的底池，只要不输给该池已亮者（含相同）就亮，否则自动盖；边池各自胜者一定会亮。
function finishShowdown(state) {
  const events = []
  const liveIds = B.activeSeats(state).map(s => s.id)
  const pots = preparePots(state, liveIds, events)
  const scores = new Map(liveIds.map(sid => [sid, holdemRanker(state, sid).score]))
  const shown = []
  for (const sid of showdownOrder(state)) {
    let show = shown.length === 0
    if (!show) {
      for (const pot of pots) {
        if (!pot.seats.includes(sid)) continue
        const shownHere = shown.filter(x => pot.seats.includes(x))
        if (shownHere.length === 0) { show = true; break }
        let best = scores.get(shownHere[0])
        for (const other of shownHere.slice(1)) if (compareScores(scores.get(other), best) > 0) best = scores.get(other)
        if (compareScores(scores.get(sid), best) >= 0) { show = true; break }
      }
    }
    if (show) {
      state.seats[sid].revealed = true; shown.push(sid)
      events.push({ type: 'reveal', seat: sid, auto: true })
    } else {
      state.seats[sid].revealed = false
      events.push({ type: 'fold', seat: sid, kind: 'cover', auto: true })
    }
  }
  const wins = settlePots(state, pots, events)
  state.result = { wins, count: 0, reason: 'showdown', pots: state.pots.map(p => ({ amount: p.amount, seats: p.seats.slice() })), handNo: state.handNo }
  state.phase = 'result'; state.turn = -1; state.currentBet = 0
  return events
}

function finishFold(state, survivor) {
  if (survivor == null) return []
  const events = [{ type: 'fold', kind: 'handEnd' }]
  const pots = preparePots(state, [survivor], events)
  const wins = settlePots(state, pots, events)
  state.result = { wins, count: 0, reason: 'fold', pots: state.pots.map(p => ({ amount: p.amount, seats: p.seats.slice() })), handNo: state.handNo }
  state.phase = 'result'; state.turn = -1; state.currentBet = 0
  return events
}

function finishRunout(state) {
  const live = B.activeSeats(state)
  const events = []
  for (const s of live) if (!s.revealed) { s.revealed = true; events.push({ type: 'reveal', seat: s.id, auto: true }) }
  const streets = []
  if (state.street === 'preflop') streets.push('flop', 'turn', 'river')
  else if (state.street === 'flop') streets.push('turn', 'river')
  else if (state.street === 'turn') streets.push('river')
  const sizes = { flop: 3, turn: 1, river: 1 }
  for (const st of streets) {
    const count = sizes[st]
    for (let i = 0; i < count; i++) state.board.push(state.deck[state.deckPos++])
    events.push({ type: 'deal', seat: -1, street: st })
  }
  state.street = 'river'; state.currentBet = 0
  const pots = preparePots(state, live.map(s => s.id), events)
  const wins = settlePots(state, pots, events)
  state.result = { wins, count: 0, reason: 'allin', pots: state.pots.map(p => ({ amount: p.amount, seats: p.seats.slice() })), handNo: state.handNo }
  state.phase = 'result'; state.turn = -1
  return events
}

function endBettingRound(state) {
  const live = B.activeSeats(state)
  if (live.length <= 1) return finishFold(state, live[0]?.id)
  const ableNow = live.filter(s => !s.allin && s.chips > 0)
  if (state.street === 'river') return ableNow.length < 2 ? finishRunout(state) : finishShowdown(state)
  const nextStreet = { preflop: 'flop', flop: 'turn', turn: 'river' }[state.street]
  state.street = nextStreet
  const count = nextStreet === 'flop' ? 3 : 1
  for (let i = 0; i < count; i++) state.board.push(state.deck[state.deckPos++])
  for (const s of state.seats) if (s) { s.bet = 0; s.hasActed = false; s.actedVersion = 0 }
  state.currentBet = 0; state.lastRaiseSize = state.bigBlind; state.raiseVersion = 0; state.lastAggressor = null
  const events = [{ type: 'deal', seat: -1, street: nextStreet }]
  const able = B.activeSeats(state).filter(s => !s.allin && s.chips > 0)
  if (able.length < 2) { events.push(...finishRunout(state)); return events }
  state.turn = B.nextClockwise(state, state.dealer, s => s.inHand && !s.folded && !s.allin && s.chips > 0)
  return events
}

function act(state, move) {
  if (!state || !move || !Number.isInteger(move.seat)) return { ok: false, error: '动作不合法' }
  const next = clone(state)
  let events = []
  if (next.phase === 'play') {
    const res = B.applyBetAction(next, move.seat, move, endBettingRound)
    if (res.error) return { ok: false, error: res.error }
    events = res.events
  } else if (next.phase === 'result') {
    const s = next.seats[move.seat]
    if (move.action !== 'reveal') return { ok: false, error: '一把结束后只能选择亮给大家看' }
    if (!s || !s.inHand || s.revealed) return { ok: false, error: '现在不能亮牌' }
    s.revealed = true
    events.push({ type: 'reveal', seat: move.seat, voluntary: true })
  } else return { ok: false, error: '当前阶段不能行动' }
  if (next.phase === 'play') next.pot = B.totalPot(next)
  return { ok: true, state: next, events: nextIds(next, events) }
}

function observe(state, seatId) {
  const me = state.seats[seatId]
  const seatViews = []
  for (const s of state.seats) {
    if (!s) continue
    const visible = s.id === seatId || s.revealed
    seatViews.push({
      id: s.id, name: s.name, look: s.look, style: s.style, bot: false, online: true, auto: false,
      chips: s.chips, debt: s.debt, bet: s.bet, folded: s.folded, allin: s.allin, inHand: s.inHand,
      cards: visible ? s.cards.slice() : [], hidden: visible ? 0 : s.cards.length,
      dice: [], revealed: !!s.revealed,
    })
  }
  let actions = []
  if (state.phase === 'play') actions = B.legalActions(state, seatId)
  else if (state.phase === 'result' && me && me.inHand && !me.revealed) actions = ['reveal']
  const call = state.phase === 'play' && me ? Math.max(0, state.currentBet - me.bet) : 0
  const pot = state.phase === 'result' ? 0 : B.totalPot(state)
  return {
    game: 'holdem', phase: state.phase, dealer: state.dealer, turn: state.turn, pot,
    pots: state.pots.map(p => ({ amount: p.amount, seats: p.seats.slice() })), board: state.board.slice(),
    min: state.phase === 'play' ? B.minRaiseTo(state) : 0,
    max: state.phase === 'play' && me ? me.bet + me.chips : 0, call, bid: null, challenge: null, actions,
    seats: seatViews, result: state.result ? clone(state.result) : null,
    street: state.street, handNo: state.handNo, smallBlind: state.smallBlind, bigBlind: state.bigBlind,
    smallBlindSeat: state.smallBlindSeat, bigBlindSeat: state.bigBlindSeat, lastAggressor: state.lastAggressor,
  }
}

module.exports = { start, act, observe, actionsFor: (state, seatId) => observe(state, seatId).actions, endBettingRound }
