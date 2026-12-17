'use strict'

function clone(x) { return structuredClone(x) }
function nextIds(next, events) { for (const e of events) e.id = ++next._eventSeq; return events }

function isScatter(dice) {
  return Array.isArray(dice) && dice.length === 5 && dice.every(d => Number.isInteger(d) && d >= 1 && d <= 6) && new Set(dice).size === 5
}

function nextActive(state, from) {
  for (let d = 1; d <= 8; d++) {
    const sid = (from + d) % 8
    if (state.seats[sid] && state.seats[sid].inHand) return sid
  }
  return -1
}

function faceRank(face, zhai) {
  if (zhai) return face === 1 ? 7 : face
  return face
}

function openingMin(n, zhai) { return zhai ? n : Math.ceil(n * 1.5) }

function countMatchingDice(dice, face, zhai) {
  if (zhai) return dice.filter(d => d === face).length
  const exact = dice.filter(d => d === face).length
  const ones = dice.filter(d => d === 1).length
  if (face !== 1 && exact === 5) return 7
  if (face !== 1 && exact + ones === 5) return 6
  return exact + (face === 1 ? 0 : ones)
}

function countMatching(state, face, zhai) {
  let total = 0
  for (const s of state.seats) if (s && s.inHand) total += countMatchingDice(s.dice, face, zhai)
  return total
}

function normalizeBid(raw) {
  if (!raw || typeof raw !== 'object') return null
  const count = raw.count, face = raw.face
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isInteger(face) || face < 1 || face > 6) return null
  if (raw.fly !== undefined && typeof raw.fly !== 'boolean') return null
  if (raw.zhai !== undefined && typeof raw.zhai !== 'boolean') return null
  const fly = raw.fly === true
  const zhai = face === 1 ? true : raw.zhai === true
  if (fly && (zhai || face === 1)) return null
  return { count, face, zhai, fly }
}

function validateBid(state, raw) {
  const n = state.seats.filter(s => s && s.inHand).length
  const b = normalizeBid(raw)
  if (!b) return { error: '叫法不合规' }
  const prev = state.bid
  if (!prev) {
    if (b.fly) return { error: '第一口不能叫飞' }
    if (b.count < openingMin(n, b.zhai)) return { error: b.zhai ? '斋的起叫个数不足' : '起叫个数不足' }
    return { bid: b }
  }
  if (b.fly) {
    if (!prev.zhai) return { error: '只有斋之后才能叫飞' }
    if (b.count < prev.count * 2) return { error: '飞至少要叫上家的两倍' }
    return { bid: b }
  }
  if (prev.zhai) {
    if (!b.zhai) return { error: '叫斋后只能继续叫斋或飞' }
    if (b.count > prev.count) return { bid: b }
    if (b.count === prev.count && faceRank(b.face, true) > faceRank(prev.face, true)) return { bid: b }
    return { error: '叫法没有压过上一口' }
  }
  if (b.count > prev.count) return { bid: b }
  if (b.count === prev.count) {
    if (b.zhai) {
      if (b.face === 1 || b.face > prev.face) return { bid: b }
      return { error: '加斋也要压过上一口的点数' }
    }
    if (b.face > prev.face && b.face <= 6) return { bid: b }
  }
  return { error: '叫法没有压过上一口' }
}

function legalBids(state, seatId) {
  if (!state || state.phase !== 'play' || state.turn !== seatId || state.piWindow || state.challenge) return []
  const n = state.seats.filter(s => s && s.inHand).length
  const out = []
  if (!state.bid) {
    const base = openingMin(n, false)
    for (let count = base; count <= base + 2; count++) for (const face of [2, 3, 4, 5, 6]) for (const zhai of [false, true]) {
      if (count < openingMin(n, zhai)) continue
      const v = validateBid(state, { count, face, zhai, fly: false }); if (v.bid) out.push(v.bid)
    }
    for (let count = n; count <= n + 1; count++) {
      const v = validateBid(state, { count, face: 1, zhai: true, fly: false }); if (v.bid) out.push(v.bid)
    }
    return out
  }
  const prev = state.bid
  // 只枚举叫家附近有用的候选，避免电脑面对极大的合法叫数时线性爆炸；合法上限本身不设人为封顶。
  const start = Math.max(1, prev.count)
  const double = prev.count <= Math.floor(Number.MAX_SAFE_INTEGER / 2) ? prev.count * 2 : Number.MAX_SAFE_INTEGER
  const top = Math.min(Number.MAX_SAFE_INTEGER, double, prev.count + 30)
  for (let count = start; count <= top; count++) {
    for (let face = 1; face <= 6; face++) {
      for (const zhai of [false, true]) {
        const v = validateBid(state, { count, face, zhai, fly: false }); if (v.bid) out.push(v.bid)
      }
      if (count >= double && count > prev.count) {
        const v = validateBid(state, { count, face, zhai: false, fly: true }); if (v.bid) out.push(v.bid)
      }
    }
  }
  if (prev.zhai && double > top) for (const face of [2, 3, 4, 5, 6]) {
    const v = validateBid(state, { count: double, face, zhai: false, fly: true }); if (v.bid) out.push(v.bid)
  }
  const seen = new Set()
  return out.filter(b => { const k = `${b.count}:${b.face}:${b.zhai ? 1 : 0}:${b.fly ? 1 : 0}`; if (seen.has(k)) return false; seen.add(k); return true })
}

function start(action) {
  const players = (action.players || []).filter(p => p && Number.isInteger(p.id) && p.id >= 0 && p.id < 8 && Number.isSafeInteger(p.chips) && p.chips > 0)
  const uniq = new Set(players.map(p => p.id))
  const ante = action.ante ?? 50
  if (players.length < 2 || players.length > 8 || uniq.size !== players.length) throw new Error('大话骰需要二到八名有筹码的玩家')
  if (!Number.isSafeInteger(ante) || ante <= 0 || ante % 2 !== 0) throw new Error('底注必须是正偶数')
  const rolls = Array.isArray(action.rolls) ? action.rolls : []
  const bySeat = new Map(rolls.map(r => [r.seat, r]))
  const state = {
    game: 'dice', phase: 'play', handNo: action.handNo || 1, ante, seats: Array(8).fill(null),
    dealer: -1, turn: -1, pot: 0, pots: [], board: [], bid: null, challenge: null, result: null,
    piWindow: null, piSeq: 0, lastLoser: players.some(p => p.id === action.lastLoser) ? action.lastLoser : null,
    _eventSeq: 0,
  }
  for (const p of players) {
    const r = bySeat.get(p.id)
    if (!r || !Array.isArray(r.dice) || r.dice.length !== 5 || !r.dice.every(d => Number.isInteger(d) && d >= 1 && d <= 6) || isScatter(r.dice)) throw new Error('骰子必须是已经处理完散骰的五颗')
    const shakes = Number.isInteger(r.shakes) && r.shakes >= 0 ? r.shakes : 0
    state.seats[p.id] = {
      id: p.id, name: p.name || String(p.id), look: p.look ?? p.id, style: p.style || 'steady',
      chips: p.chips, debt: p.debt || 0, folded: false, allin: false, bet: 0, total: 0, inHand: true, revealed: false,
      cards: [], dice: r.dice.slice(), shakes,
    }
  }
  const ids = players.map(p => p.id)
  let starter = ids.includes(action.lastLoser) ? action.lastLoser : action.starter
  if (!ids.includes(starter)) starter = ids.slice().sort((a, b) => a - b)[0]
  state.turn = starter; state.starter = starter
  const events = []
  for (const sid of ids.slice().sort((a, b) => a - b)) events.push({ type: 'deal', seat: sid })
  for (const sid of ids.slice().sort((a, b) => a - b)) {
    const s = state.seats[sid]
    for (let i = 0; i < s.shakes; i++) events.push({ type: 'shake', seat: sid })
  }
  return { ok: true, state, events: nextIds(state, events) }
}

function rollHand(randomInt) {
  let dice, shakes = 0
  do {
    dice = Array.from({ length: 5 }, () => randomInt(1, 7))
    if (isScatter(dice)) shakes++
  } while (isScatter(dice))
  return { dice, shakes }
}

function openChallenge(state, type, by, now) {
  const target = state.bid.seat
  const until = now + 5000
  state.challenge = { type, by, target, until }
  state.turn = target
  state.piWindow = null
  return { type: 'kai', kind: type, seat: by, target, until }
}

function resolveNow(state, challenge, multiplier, events) {
  const bid = state.bid
  const actual = countMatching(state, bid.face, bid.zhai)
  const truth = actual >= bid.count
  const winner = truth ? bid.seat : challenge.by
  const loser = truth ? challenge.by : bid.seat
  const stake = multiplier * state.ante
  const amount = Math.min(stake, state.seats[loser].chips)
  state.seats[loser].chips -= amount
  state.seats[winner].chips += amount
  for (const s of state.seats) if (s && s.inHand) { s.revealed = true; events.push({ type: 'reveal', seat: s.id }) }
  state.result = {
    wins: [{ seat: winner, amount, hand: String(actual) }], count: actual, reason: challenge.type,
    bidCount: bid.count, bidFace: bid.face, zhai: bid.zhai, stake, loser, trueBid: truth,
  }
  state.lastLoser = loser; state.starter = loser; state.phase = 'result'; state.turn = -1; state.challenge = null; state.piWindow = null
  events.push({ type: 'win', seat: winner, amount, hand: String(actual), count: actual })
  return { ok: true }
}

function closePi(state, now, force) {
  const next = clone(state)
  if (next.phase !== 'play' || !next.piWindow) return { ok: false, error: '不在劈的窗口' }
  if (!force && (now == null || now < next.piWindow.until)) return { ok: false, error: '劈的窗口还没结束' }
  const w = next.piWindow
  const bidder = next.bid.seat
  const events = []
  if (w.submitted.length) {
    const chosen = w.submitted.slice().sort((a, b) => ((a - bidder + 8) % 8) - ((b - bidder + 8) % 8))[0]
    events.push(openChallenge(next, 'pi', chosen, now || w.until))
  } else next.piWindow = null
  return { ok: true, state: next, events: nextIds(next, events) }
}

function resolveChallenge(state, now, force) {
  const next = clone(state)
  if (next.phase !== 'play' || !next.challenge) return { ok: false, error: '当前没有待处理的挑战' }
  const c = next.challenge
  if (!force && (now == null || now < c.until)) return { ok: false, error: '投降或反劈时间还没结束' }
  if (c.type !== 'kai' && c.type !== 'pi') return { ok: false, error: '当前挑战需要先反劈' }
  const events = []
  const res = resolveNow(next, clone(c), c.type === 'kai' ? 1 : 2, events)
  if (!res.ok) return res
  return { ok: true, state: next, events: nextIds(next, events) }
}

function act(state, move) {
  if (!state || !move) return { ok: false, error: '动作不合法' }
  const now = Number.isFinite(move.now) ? move.now : 0
  if (move.timer) {
    if (move.timer === 'closePi') return closePi(state, now, move.force === true)
    if (move.timer === 'resolveChallenge') return resolveChallenge(state, now, move.force === true)
    return { ok: false, error: '未知计时动作' }
  }
  if (!Number.isInteger(move.seat)) return { ok: false, error: '动作不合法' }
  const next = clone(state)
  if (next.phase !== 'play') return { ok: false, error: '本把已经结束' }
  const seat = move.seat, action = move.action
  if (action === 'pi') {
    if (!next.piWindow || !next.bid) return { ok: false, error: '现在不能劈' }
    if (now > next.piWindow.until) return { ok: false, error: '劈的时机已过' }
    const bidder = next.bid.seat, nxt = nextActive(next, bidder)
    const n = next.seats.filter(s => s && s.inHand).length
    if (n < 3 || seat === bidder || seat === nxt || !next.seats[seat] || !next.seats[seat].inHand) return { ok: false, error: '你不能劈这一口' }
    if (next.piWindow.submitted.includes(seat)) return { ok: false, error: '已经劈过了' }
    next.piWindow.submitted.push(seat)
    return { ok: true, state: next, events: [] }
  }
  if (next.challenge) {
    if (seat !== next.challenge.target) return { ok: false, error: '只有被挑战的人能回应' }
    if (action === 'surrender') {
      const c = next.challenge
      if (c.type !== 'kai' && c.type !== 'pi') return { ok: false, error: '反劈后不能投降' }
      if (now > c.until) return { ok: false, error: '投降的时机已过' }
      const stake = (c.type === 'pi' ? 2 : 1) * next.ante
      const half = Math.floor(stake / 2)
      const amount = Math.min(next.seats[seat].chips, half)
      next.seats[seat].chips -= amount; next.seats[c.by].chips += amount
      next.result = { wins: [{ seat: c.by, amount, hand: '投降' }], count: 0, reason: 'surrender', stake, loser: seat }
      next.lastLoser = seat; next.starter = seat; next.phase = 'result'; next.turn = -1; next.challenge = null
      const events = [{ type: 'fold', seat, kind: 'surrender' }, { type: 'win', seat: c.by, amount, hand: '投降' }]
      return { ok: true, state: next, events: nextIds(next, events) }
    }
    if (action === 'fanpi') {
      const c = next.challenge
      if (c.type !== 'pi') return { ok: false, error: '现在不能反劈' }
      if (now > c.until) return { ok: false, error: '反劈的时机已过' }
      const events = [{ type: 'kai', kind: 'fanpi', seat, target: c.by, until: now }]
      next.challenge = { ...c, type: 'fanpi' }
      const res = resolveNow(next, next.challenge, 4, events)
      if (!res.ok) return res
      return { ok: true, state: next, events: nextIds(next, events) }
    }
    return { ok: false, error: '现在只能投降或反劈' }
  }
  if (action === 'kai') {
    if (next.turn !== seat) return { ok: false, error: '还没轮到你' }
    if (!next.bid || next.piWindow) return { ok: false, error: '现在不能开' }
    const events = [openChallenge(next, 'kai', seat, now)]
    return { ok: true, state: next, events: nextIds(next, events) }
  }
  if (action === 'bid') {
    if (next.turn !== seat) return { ok: false, error: '还没轮到你' }
    if (next.piWindow || next.challenge) return { ok: false, error: '现在不能叫' }
    const res = validateBid(next, move)
    if (res.error) return { ok: false, error: res.error }
    const b = res.bid
    next.bid = { seat, count: b.count, face: b.face, zhai: b.zhai, fly: b.fly }
    const events = [{ type: 'bid', seat, count: b.count, face: b.face, zhai: b.zhai, fly: b.fly }]
    const nextSeat = nextActive(next, seat)
    next.turn = nextSeat
    const n = next.seats.filter(s => s && s.inHand).length
    if (n >= 3) next.piWindow = { until: now + 3000, seq: ++next.piSeq, submitted: [] }
    else next.piWindow = null
    return { ok: true, state: next, events: nextIds(next, events) }
  }
  return { ok: false, error: '未知动作' }
}

function observe(state, seatId, now) {
  const seatViews = []
  for (const s of state.seats) {
    if (!s) continue
    const visible = s.id === seatId || s.revealed
    seatViews.push({
      id: s.id, name: s.name, look: s.look, style: s.style, bot: false, online: true, auto: false,
      chips: s.chips, debt: s.debt, bet: 0, folded: false, allin: false, inHand: s.inHand,
      cards: [], hidden: visible ? 0 : s.dice.length, dice: visible ? s.dice.slice() : [], revealed: !!s.revealed,
    })
  }
  let actions = []
  if (state.phase === 'play') {
    if (state.piWindow) {
      const bidder = state.bid.seat, nxt = nextActive(state, bidder)
      const n = state.seats.filter(s => s && s.inHand).length
      const me = state.seats[seatId]
      if (n >= 3 && me && me.inHand && seatId !== bidder && seatId !== nxt && !state.piWindow.submitted.includes(seatId) && (now == null || now <= state.piWindow.until)) actions = ['pi']
    } else if (state.challenge) {
      if (seatId === state.challenge.target) actions = state.challenge.type === 'pi' ? ['fanpi', 'surrender'] : ['surrender']
    } else if (state.turn === seatId) {
      if (!state.bid) actions = ['bid']
      else {
        const noHigherBid = state.bid.count === Number.MAX_SAFE_INTEGER && state.bid.zhai && state.bid.face === 1
        actions = noHigherBid ? ['kai'] : ['bid', 'kai']
      }
    }
  }
  return {
    game: 'dice', phase: state.phase, dealer: -1, turn: state.turn, pot: 0, pots: [], board: [],
    min: 0, max: 0, call: 0, bid: state.bid ? clone(state.bid) : null, challenge: state.challenge ? clone(state.challenge) : null,
    actions, seats: seatViews, result: state.result ? clone(state.result) : null,
    ante: state.ante, piUntil: state.piWindow ? state.piWindow.until : 0, piSubmitted: state.piWindow ? state.piWindow.submitted.slice() : [],
    starter: state.starter, lastLoser: state.lastLoser, handNo: state.handNo,
  }
}

module.exports = { start, act, observe, isScatter, nextActive, faceRank, openingMin, countMatchingDice, countMatching, normalizeBid, validateBid, legalBids, rollHand, closePi, resolveChallenge }
