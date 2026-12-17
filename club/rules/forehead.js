'use strict'

const { makeDeck, rankValue, rankLabel, compareScores } = require('./cards')
const B = require('./betting')

function clone(x) { return structuredClone(x) }
function nextIds(next, events) { for (const e of events) e.id = ++next._eventSeq; return events }

function start(action) {
  const players = (action.players || []).filter(p => p && Number.isInteger(p.id) && p.id >= 0 && p.id < 8 && Number.isSafeInteger(p.chips) && p.chips > 0)
  const uniq = new Set(players.map(p => p.id))
  const ante = action.ante ?? 20
  if (players.length < 2 || players.length > 8 || uniq.size !== players.length) throw new Error('额头扑克需要二到八名有筹码的玩家')
  if (!Number.isSafeInteger(ante) || ante <= 0) throw new Error('底注不合法')
  if (!players.some(p => p.id === action.dealer)) throw new Error('庄家座位不在本局')
  const deck = action.deck ? action.deck.slice() : makeDeck()
  const full = makeDeck()
  if (deck.length !== 52 || new Set(deck).size !== 52 || !full.every(c => deck.includes(c))) throw new Error('牌堆必须是完整五十二张牌')
  const state = {
    game: 'forehead', phase: 'play', handNo: action.handNo || 1, ante, seats: Array(8).fill(null),
    dealer: action.dealer, turn: -1, pot: 0, pots: [], board: [], bid: null, challenge: null, result: null,
    deck, deckPos: 0, currentBet: 0, lastRaiseSize: ante, raiseVersion: 0, lastAggressor: null, _eventSeq: 0,
  }
  for (const p of players) state.seats[p.id] = {
    id: p.id, name: p.name || String(p.id), look: p.look ?? p.id, style: p.style || 'steady',
    chips: p.chips, debt: p.debt || 0, folded: false, allin: false, cards: [], bet: 0, total: 0,
    hasActed: false, actedVersion: 0, inHand: true, revealed: false,
  }
  const events = []
  for (let d = 1; d <= 8; d++) {
    const sid = (state.dealer + d) % 8
    const s = state.seats[sid]
    if (!s || !s.inHand) continue
    const card = state.deck[state.deckPos++]
    s.cards.push(card)
    const pay = Math.min(ante, s.chips)
    s.chips -= pay; s.total += pay
    if (s.chips === 0) s.allin = true
    events.push({ type: 'deal', seat: sid })
    events.push({ type: 'bet', seat: sid, kind: 'ante', amount: pay, blind: true, allin: s.allin })
  }
  state.pot = B.totalPot(state)
  const able = B.activeSeats(state).filter(s => !s.allin && s.chips > 0)
  if (able.length < 2) events.push(...finishShowdown(state, 'allin'))
  else state.turn = B.nextClockwise(state, state.dealer, s => s.inHand && !s.folded && !s.allin && s.chips > 0)
  if (state.phase === 'play') state.pot = B.totalPot(state)
  return { ok: true, state, events: nextIds(state, events) }
}

function foreheadRanker(state, sid) {
  const card = state.seats[sid].cards[0]
  const rank = rankValue(card)
  return { category: 0, tie: [rank], score: [rank], name: rankLabel(rank) }
}

function award(state, pot, eligible, events, wins) {
  const scored = eligible.map(sid => ({ sid, hand: foreheadRanker(state, sid) }))
  if (!scored.length) return
  let best = scored[0].hand.score
  for (const x of scored) if (compareScores(x.hand.score, best) > 0) best = x.hand.score
  const winners = scored.filter(x => compareScores(x.hand.score, best) === 0)
  const ordered = winners.sort((a, b) => ((a.sid - state.dealer + 8) % 8 || 8) - ((b.sid - state.dealer + 8) % 8 || 8))
  const share = Math.floor(pot.amount / winners.length)
  const odd = pot.amount - share * winners.length
  for (let i = 0; i < ordered.length; i++) {
    const w = ordered[i], amount = share + (i === 0 ? odd : 0)
    state.seats[w.sid].chips += amount
    if (!wins.has(w.sid)) wins.set(w.sid, { seat: w.sid, amount: 0, hand: w.hand.name })
    wins.get(w.sid).amount += amount
    events.push({ type: 'win', seat: w.sid, amount, pot: pot.amount, hand: w.hand.name })
  }
}

function finishShowdown(state, reason) {
  const events = []
  const live = B.activeSeats(state)
  for (const s of state.seats) if (s && s.inHand && !s.revealed) {
    s.revealed = true
    events.push({ type: 'reveal', seat: s.id })
  }
  events.push(...B.reserveUncalled(state))
  const eligible = live.map(s => s.id)
  // 所有出资者都弃牌的高额边池不能丢，归最后未弃者（或仍亮牌争池者）承接。
  const pots = B.buildPots(state, eligible).map(p => ({ amount: p.amount, seats: p.seats.length ? p.seats.slice() : eligible.slice() }))
  state.pots = pots.map(p => ({ amount: p.amount, seats: p.seats.slice() }))
  state.pot = 0
  const wins = new Map()
  for (const pot of pots) award(state, pot, pot.seats, events, wins)
  const sole = live.length === 1
  state.result = { wins: [...wins.values()], count: 0, reason: sole ? 'fold' : reason || 'showdown', pots: state.pots.map(p => ({ amount: p.amount, seats: p.seats.slice() })), handNo: state.handNo }
  state.phase = 'result'; state.turn = -1; state.currentBet = 0
  return events
}

function endRound(state) {
  return finishShowdown(state, 'showdown')
}

function act(state, move) {
  if (!state || !move || !Number.isInteger(move.seat)) return { ok: false, error: '动作不合法' }
  const next = clone(state)
  if (next.phase !== 'play') return { ok: false, error: '本把已经结束' }
  const res = B.applyBetAction(next, move.seat, move, endRound)
  if (res.error) return { ok: false, error: res.error }
  if (next.phase === 'play') next.pot = B.totalPot(next)
  return { ok: true, state: next, events: nextIds(next, res.events) }
}

function observe(state, seatId) {
  const me = state.seats[seatId]
  const seatViews = []
  for (const s of state.seats) {
    if (!s) continue
    const done = state.phase === 'result'
    const visible = done || s.id !== seatId
    seatViews.push({
      id: s.id, name: s.name, look: s.look, style: s.style, bot: false, online: true, auto: false,
      chips: s.chips, debt: s.debt, bet: s.bet, folded: s.folded, allin: s.allin, inHand: s.inHand,
      cards: visible ? s.cards.slice() : [], hidden: visible ? 0 : s.cards.length, dice: [], revealed: done,
    })
  }
  const actions = state.phase === 'play' ? B.legalActions(state, seatId) : []
  const call = state.phase === 'play' && me ? Math.max(0, state.currentBet - me.bet) : 0
  return {
    game: 'forehead', phase: state.phase, dealer: state.dealer, turn: state.turn,
    pot: state.phase === 'result' ? 0 : B.totalPot(state), pots: state.pots.map(p => ({ amount: p.amount, seats: p.seats.slice() })),
    board: [], min: state.phase === 'play' ? B.minRaiseTo(state) : 0, max: state.phase === 'play' && me ? me.bet + me.chips : 0,
    call, bid: null, challenge: null, actions, seats: seatViews, result: state.result ? clone(state.result) : null,
    ante: state.ante, handNo: state.handNo, lastAggressor: state.lastAggressor,
  }
}

module.exports = { start, act, observe, endRound, finishShowdown }
