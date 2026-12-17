'use strict'

const { makeDeck, rankValue } = require('../rules/cards')
const H = require('../rules/holdem')
const D = require('../rules/dice')
const F = require('../rules/forehead')
const bots = require('../rules/bots')

function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeInt(rng) { return (lo, hi) => lo + Math.floor(rng() * (hi - lo)) }
function shuffle(rng, deck = makeDeck()) {
  const a = deck.slice()
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

function players(n, chips = 2000, debt = 0) {
  return Array.from({ length: n }, (_, i) => ({ id: i, name: i === 0 ? '房主' : (i < 3 ? '玩家' + i : '电脑' + (i - 2)), look: i, style: bots.PROFILES[i % 3], chips, debt }))
}

function nextClockwiseId(prev, ids) { for (let d = 1; d <= 8; d++) { const id = (prev + d) % 8; if (ids.includes(id)) return id } return -1 }
function sumChips(state) { return state.seats.reduce((n, s) => n + (s ? s.chips : 0), 0) }

function holdemHand(inputPlayers, opts = {}) {
  const rng = opts.rng || mulberry32(1)
  const deck = opts.deck || shuffle(rng)
  const ids = inputPlayers.filter(p => p.chips > 0).map(p => p.id)
  const button = opts.button ?? ids[Math.floor(rng() * ids.length)]
  const started = H.start({ players: inputPlayers, button, deck, sb: opts.bb ? opts.bb / 2 : 10, bb: opts.bb || 20, handNo: opts.handNo || 1 })
  let state = started.state
  let actions = 0
  while (state.phase !== 'result') {
    if (++actions > 500) throw new Error('德州行动不收敛')
    const sid = state.turn
    const view = H.observe(state, sid)
    view.you = sid
    const move = bots.chooseAction(view, rng)
    if (!move) throw new Error('德州电脑没有返回动作')
    const r = H.act(state, { ...move, seat: sid })
    if (!r.ok) throw new Error('德州电脑非法动作: ' + JSON.stringify(move) + ' / ' + r.error)
    state = r.state
  }
  return { state, actions }
}

function diceHand(inputPlayers, opts = {}) {
  const rng = opts.rng || mulberry32(2)
  const rint = makeInt(rng)
  const ante = opts.ante || 50
  const ids = inputPlayers.filter(p => p.chips >= ante).map(p => p.id)
  const rolls = ids.map(seat => ({ seat, ...D.rollHand(rint) }))
  const starter = opts.starter ?? ids[Math.floor(rng() * ids.length)]
  let r = D.start({ players: inputPlayers, ante, rolls, starter, lastLoser: opts.lastLoser, handNo: opts.handNo || 1 })
  let state = r.state
  let now = 0, actions = 0
  while (state.phase !== 'result') {
    if (++actions > 3000) throw new Error('大话骰行动不收敛')
    if (state.piWindow) {
      const until = state.piWindow.until
      for (const p of inputPlayers) {
        if (!state.seats[p.id] || !state.seats[p.id].inHand) continue
        const view = D.observe(state, p.id, now)
        view.you = p.id
        if (!view.actions.includes('pi')) continue
        const move = bots.chooseAction(view, rng)
        if (move && move.action === 'pi') {
          const pr = D.act(state, { seat: p.id, action: 'pi', now })
          if (pr.ok) state = pr.state
        }
      }
      const closed = D.act(state, { timer: 'closePi', now: until })
      if (!closed.ok) throw new Error('关闭劈窗口失败: ' + closed.error)
      state = closed.state; now = until
    } else if (state.challenge) {
      const sid = state.challenge.target
      const view = D.observe(state, sid, now)
      view.you = sid
      const move = bots.chooseAction(view, rng)
      if (move && (move.action === 'fanpi' || move.action === 'surrender')) {
        const ar = D.act(state, { ...move, seat: sid, now })
        if (!ar.ok) throw new Error('大话骰回应失败: ' + ar.error)
        state = ar.state
        if (state.phase === 'result') break
      } else {
        const resolved = D.act(state, { timer: 'resolveChallenge', now: state.challenge.until, force: true })
        if (!resolved.ok) throw new Error('挑战结算失败: ' + resolved.error)
        state = resolved.state; now = state.result ? now : now + 5000
      }
    } else {
      const sid = state.turn
      const view = D.observe(state, sid, now)
      view.you = sid
      const move = bots.chooseAction(view, rng)
      if (!move) throw new Error('大话骰电脑没有返回动作')
      const ar = D.act(state, { ...move, seat: sid, now })
      if (!ar.ok) throw new Error('大话骰电脑非法动作: ' + JSON.stringify(move) + ' / ' + ar.error)
      state = ar.state
    }
  }
  return { state, actions }
}

function foreheadHand(inputPlayers, opts = {}) {
  const rng = opts.rng || mulberry32(3)
  const deck = opts.deck || shuffle(rng)
  const ids = inputPlayers.filter(p => p.chips > 0).map(p => p.id)
  const dealer = opts.dealer ?? ids[Math.floor(rng() * ids.length)]
  let r = F.start({ players: inputPlayers, dealer, deck, ante: opts.ante || 20, handNo: opts.handNo || 1 })
  let state = r.state, actions = 0
  while (state.phase !== 'result') {
    if (++actions > 500) throw new Error('额头扑克行动不收敛')
    const sid = state.turn
    const view = F.observe(state, sid)
    view.you = sid
    const move = bots.chooseAction(view, rng)
    if (!move) throw new Error('额头扑克电脑没有返回动作')
    const ar = F.act(state, { ...move, seat: sid })
    if (!ar.ok) throw new Error('额头扑克电脑非法动作: ' + JSON.stringify(move) + ' / ' + ar.error)
    state = ar.state
  }
  return { state, actions }
}

module.exports = { mulberry32, makeInt, shuffle, players, nextClockwiseId, sumChips, holdemHand, diceHand, foreheadHand }
