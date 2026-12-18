'use strict'

const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')
const { randomBytes, randomInt } = require('node:crypto')
const { WebSocketServer } = require('ws')
const { cards: C, holdem: H, dice: D, forehead: F, bots } = require('./rules')

const HOLD_MS = 300000
const DEFAULT_ANTE = { holdem: 20, dice: 50, forehead: 20 }
const PROFILES = bots.PROFILES
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.woff': 'font/woff', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' }

function parseByteRange(header, size) {
  const m = typeof header === 'string' && header.match(/^bytes=(\d*)-(\d*)$/)
  if (!m || (!m[1] && !m[2]) || size <= 0) return null
  let start, end
  if (!m[1]) {
    const suffix = Number(m[2])
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null
    start = Math.max(0, size - suffix)
    end = size - 1
  } else {
    start = Number(m[1])
    end = m[2] ? Number(m[2]) : size - 1
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) return null
    end = Math.min(end, size - 1)
  }
  return { start, end }
}

function clone(x) { return structuredClone(x) }
function send(ws, message) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(message)) }
function getCookie(req, name) {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|; *   )'.replace(/ /g, '') + name + '=([a-f0-9]{48})(?:;|$)'))
  return m?.[1]
}
function parseCookie(req, name) {
  const raw = req.headers.cookie || ''
  for (const part of raw.split(';')) {
    const i = part.indexOf('=')
    if (i > 0 && part.slice(0, i).trim() === name) { const v = part.slice(i + 1).trim(); return v }
  }
  return ''
}

class Room {
  constructor(code, club) {
    this.code = code; this.club = club
    this.seats = Array(8).fill(null)
    this.host = null; this.game = 'holdem'; this.anteChoice = null
    this.state = null; this.phase = 'lobby'; this.step = 0; this.deadline = null
    this.eventSeq = 0; this.chatSeq = 0; this.chat = []
    this.dealer = null; this.lastLoser = null; this.handNo = 0
    this.botPlans = new Map()
    this.matchOver = false; this.champion = null
  }

  now() { return this.club.now() }
  roster() { return this.seats.filter(Boolean) }
  humans() { return this.roster().filter(s => !s.bot) }
  effectiveAnte() { return this.anteChoice == null ? DEFAULT_ANTE[this.game] : this.anteChoice }
  nextId() { return ++this.eventSeq }

  makeSeat({ id, name, look, bot, ws, style, uid }) {
    return { id, uid: uid || null, name, look, bot: !!bot, ws: ws || null, online: !!bot || !!ws, auto: false, chips: 2000, out: false, bustChips: 0, outHand: 0, startChips: 2000, style: style || 'steady', until: 0, expired: false, chatLog: [] }
  }

  freeLook(wanted) {
    const used = new Set(this.roster().map(s => s.look))
    if (Number.isInteger(wanted) && wanted >= 0 && wanted <= 7 && !used.has(wanted)) return wanted
    for (let i = 0; i < 8; i++) if (!used.has(i)) return i
    return -1
  }

  freeSeatId() { for (let i = 0; i < 8; i++) if (!this.seats[i]) return i; return -1 }

  uniqueName(base) {
    const used = new Set(this.roster().map(s => s.name))
    if (!used.has(base)) return base
    for (let i = 1; i < 100; i++) if (!used.has(base + i)) return base + i
    return base + Date.now()
  }

  transferHostIfNeeded() {
    if (this.host != null && this.seats[this.host] && !this.seats[this.host].bot) return
    const h = this.humans().sort((a, b) => a.id - b.id)[0]
    this.host = h ? h.id : null
  }

  syncRosterFromState() {
    if (!this.state) return
    for (const s of this.state.seats) if (s && this.seats[s.id]) this.seats[s.id].chips = s.chips
  }

  removeRosterSeat(id) {
    const s = this.seats[id]; if (!s) return
    if (s.ws) { s.ws.member = null; s.ws.room = null }
    this.seats[id] = null
    for (const key of [...this.botPlans.keys()]) if (this.botPlans.get(key).seat === id) this.botPlans.delete(key)
    this.transferHostIfNeeded()
  }

  removeExpiredRoster(now) {
    let changed = false
    for (let i = 0; i < 8; i++) {
      const s = this.seats[i]; if (!s) continue
      if (s.expired && this.phase !== 'play') { this.removeRosterSeat(i); changed = true; continue }
      if (!s.bot && !s.ws && s.until && now >= s.until && (this.phase === 'lobby' || this.phase === 'result')) { this.removeRosterSeat(i); changed = true }
    }
    this.transferHostIfNeeded()
    return changed
  }

  expireSeats(now) {
    let changed = false
    for (const s of this.roster()) {
      if (s.bot || s.ws || !s.until || now < s.until) continue
      if (this.phase === 'play') { s.expired = true; s.auto = true }
    }
    if (this.removeExpiredRoster(now)) { this.step++; this.afterRosterChange(now, []) }
    return changed
  }

  updateDeadline(now) {
    if (!this.state) { this.deadline = null; return }
    this.phase = this.state.phase
    if (this.phase !== 'play') { this.deadline = null; return }
    if (this.game === 'dice') {
      if (this.state.piWindow) this.deadline = this.state.piWindow.until
      else if (this.state.challenge) this.deadline = this.state.challenge.until
      else this.deadline = now + 20000
    } else this.deadline = now + 25000
  }

  publicSeat(rosterSeat, viewSeat) {
    const base = viewSeat ? clone(viewSeat) : { id: rosterSeat.id, cards: [], dice: [], hidden: 0, bet: 0, folded: false, allin: false, inHand: false, revealed: false }
    base.id = rosterSeat.id; base.name = rosterSeat.name; base.look = rosterSeat.look; base.style = rosterSeat.style
    base.bot = !!rosterSeat.bot; base.online = !!rosterSeat.online; base.auto = !!rosterSeat.auto
    base.chips = rosterSeat.chips; base.out = !!rosterSeat.out; base.bustChips = rosterSeat.bustChips || 0; base.place = this.ranking().find(r => r.seat === rosterSeat.id)?.place || 0
    delete base.debt; delete base.net
    return base
  }

  ranking() {
    const alive = [], gone = []
    for (const s of this.roster()) (s.out ? gone : alive).push(s)
    alive.sort((a, b) => b.chips - a.chips || a.id - b.id)
    // Later elimination ranks higher; players busted in the same hand rank by the stack they brought into it.
    gone.sort((a, b) => b.outHand - a.outHand || b.bustChips - a.bustChips || b.id - a.id)
    return [...alive, ...gone].map((s, i) => ({ seat: s.id, name: s.name, chips: s.chips, out: !!s.out, place: i + 1 }))
  }

  settleEliminations() {
    if (!this.state || this.state.phase !== 'result') return []
    const events = []
    for (const s of this.roster()) {
      const played = this.state.seats.find(v => v && v.id === s.id)
      if (played && !s.out && s.chips <= 0) {
        s.out = true; s.outHand = this.handNo; s.bustChips = s.startChips ?? 0
        events.push({ type: 'eliminate', seat: s.id, bustChips: s.bustChips, hand: this.handNo })
      }
    }
    if (!this.matchOver) {
      const remaining = this.roster().filter(s => !s.out)
      if (remaining.length <= 1 && this.state.handNo >= 1) {
        this.matchOver = true; this.champion = remaining[0]?.id ?? null
        events.push({ type: 'champion', seat: this.champion ?? -1, hand: this.handNo })
      }
    }
    return events
  }

  emptyView(seatId) {
    const game = this.game
    return {
      game, phase: 'lobby', dealer: -1, turn: -1, pot: 0, pots: [], board: [], min: 0, max: 0, call: 0, bid: null, challenge: null,
      actions: [], seats: [], result: null,
      ante: this.effectiveAnte(), smallBlind: game === 'holdem' ? this.effectiveAnte() / 2 : 0, bigBlind: game === 'holdem' ? this.effectiveAnte() : 0, blind: game === 'holdem' ? this.effectiveAnte() : 0,
      chat: this.chat.slice(),
    }
  }

  observeFor(seatId) {
    let view
    if (!this.state) view = this.emptyView(seatId)
    else {
      const mod = { holdem: H, dice: D, forehead: F }[this.game]
      view = mod.observe(this.state, seatId, this.now())
      view.ante = this.effectiveAnte(); view.smallBlind = this.game === 'holdem' ? this.effectiveAnte() / 2 : 0
      view.bigBlind = this.game === 'holdem' ? this.effectiveAnte() : 0; view.blind = view.bigBlind
    }
    view.seats = this.roster().map(s => this.publicSeat(s, view.seats.find(v => v.id === s.id)))
    if (this.seats[seatId]?.out) view.actions = []
    view.rankings = this.ranking()
    view.matchOver = !!this.matchOver; view.champion = this.matchOver ? this.champion : null
    view.chat = this.chat.slice()
    return view
  }

  stateMessage(seatId, events = []) {
    const view = this.observeFor(seatId)
    return { type: 'state', ...view, room: this.code, host: this.host == null ? -1 : this.host, you: seatId, now: this.now(), deadline: this.deadline || 0, step: this.step, events }
  }

  sendStateTo(seat, events = []) { if (seat && seat.ws) send(seat.ws, this.stateMessage(seat.id, events)) }
  broadcast(events = []) { for (const s of this.humans()) if (s.ws) this.sendStateTo(s, events.map(e => clone(e))) }

  assignEvents(rawEvents) { return (rawEvents || []).map(e => ({ ...e, id: this.nextId() })) }

  afterRosterChange(now, rawEvents = []) {
    this.transferHostIfNeeded()
    // 进出座位/重连/聊天期间不改写正在进行的行动截止时间，避免反复重连拖住整桌。
    const keepDeadline = this.state && this.phase === 'play' && this.deadline != null
    if (!keepDeadline) this.updateDeadline(now)
    this.scheduleBots(now)
    this.broadcast(this.assignEvents(rawEvents))
  }

  afterChange(rawEvents, now) {
    if (this.state) {
      this.phase = this.state.phase
      if (this.game === 'dice' && this.state.lastLoser != null) this.lastLoser = this.state.lastLoser
      this.syncRosterFromState()
      rawEvents = [...rawEvents, ...this.settleEliminations()]
    } else this.phase = 'lobby'
    this.step++
    this.removeExpiredRoster(now)
    this.updateDeadline(now)
    this.scheduleBots(now)
    this.broadcast(this.assignEvents(rawEvents))
  }

  sendError(seat, code, text) { if (seat?.ws) send(seat.ws, { type: 'error', code, text, step: this.step }) }

  contextFor(view, seatId) {
    if (!view || !Array.isArray(view.actions) || view.actions.length === 0) return null
    if (this.game === 'dice' && this.state && this.state.piWindow) return `pi:${this.state.handNo}:${this.state.piWindow.seq}:${this.state.bid.seat}:${this.state.bid.count}:${this.state.bid.face}:${this.state.bid.zhai}`
    if (this.game === 'dice' && this.state && this.state.challenge) return `resp:${this.state.handNo}:${this.state.challenge.type}:${this.state.challenge.until}:${this.state.challenge.by}:${this.state.bid.count}:${this.state.bid.face}:${this.state.bid.zhai}`
    return `${this.game}:${this.phase}:${this.state?.handNo}:${view.turn}:${this.state?.bid?.count || 0}:${this.state?.bid?.face || 0}`
  }

  scheduleBots(now) {
    if (!this.state || this.phase !== 'play') { this.botPlans.clear(); return }
    const active = new Set()
    for (const s of this.roster()) {
      if (!s.bot && s.online && !s.auto) continue
      if (s.expired && s.bot) continue
      const view = this.observeFor(s.id); view.you = s.id
      const context = this.contextFor(view, s.id)
      if (!context) continue
      const key = `${context}:${s.id}`
      active.add(key)
      if (this.botPlans.has(key)) continue
      const move = bots.chooseAction(view, () => this.club.randFloat())
      if (!move) { this.botPlans.set(key, { seat: s.id, context, due: null, move: null }); continue }
      let delay = this.club.randomInt(this.club.thinkMin, this.club.thinkMax + 1)
      if (context.startsWith('pi:') || context.startsWith('resp:')) {
        const until = this.game === 'dice' && this.state.piWindow ? this.state.piWindow.until : this.state.challenge.until
        const rem = Math.max(50, until - now)
        const cap = Math.max(this.club.thinkMin, Math.min(this.club.thinkMax, rem - 80))
        delay = this.club.randomInt(this.club.thinkMin, Math.max(this.club.thinkMin + 1, cap + 1))
      }
      this.botPlans.set(key, { seat: s.id, context, due: now + delay, move })
    }
    for (const key of [...this.botPlans.keys()]) if (!active.has(key)) this.botPlans.delete(key)
  }

  applyRuleResult(res, now) {
    if (!res || !res.ok) return false
    if (res.state) this.state = res.state
    this.afterChange(res.events || [], now)
    return true
  }

  applyGameMove(seatId, move, now) {
    if (!this.state) return { ok: false, error: '牌局还没开始' }
    const clean = { ...move, seat: seatId, now }
    delete clean.step; delete clean.type; delete clean.you
    const mod = { holdem: H, dice: D, forehead: F }[this.game]
    const res = mod.act(this.state, clean)
    if (!res.ok) return res
    this.applyRuleResult(res, now)
    return { ok: true }
  }

  runBotPlans(now) {
    let ran = 0
    while (ran++ < 30) {
      const due = [...this.botPlans.entries()].filter(([, p]) => p.move && p.due != null && p.due <= now).sort((a, b) => a[1].due - b[1].due || a[1].seat - b[1].seat)[0]
      if (!due) break
      const [key, plan] = due
      this.botPlans.delete(key)
      if (!this.isAuto(plan.seat)) continue
      this.applyGameMove(plan.seat, plan.move, now)
    }
  }

  isAuto(seatId) {
    const s = this.seats[seatId]
    return !!(s && (s.bot || !s.online || s.auto))
  }

  handleTimeout(now) {
    if (!this.state || this.deadline == null) return
    if (this.game === 'holdem') {
      if (this.state.phase !== 'play') return
      const view = H.observe(this.state, this.state.turn)
      this.applyGameMove(this.state.turn, { action: view.call === 0 ? 'check' : 'fold' }, now); return
    }
    if (this.game === 'forehead') {
      if (this.state.phase !== 'play') return
      const view = F.observe(this.state, this.state.turn)
      this.applyGameMove(this.state.turn, { action: view.call === 0 ? 'check' : 'fold' }, now); return
    }
    if (this.game === 'dice') {
      if (this.state.piWindow) {
        const res = D.act(this.state, { timer: 'closePi', now })
        if (res.ok) this.applyRuleResult(res, now); return
      }
      if (this.state.challenge) {
        const res = D.act(this.state, { timer: 'resolveChallenge', now, force: true })
        if (res.ok) this.applyRuleResult(res, now); return
      }
      if (this.state.phase === 'play') {
        const sid = this.state.turn
        const view = D.observe(this.state, sid, now); view.you = sid
        const move = bots.chooseAction(view, () => this.club.randFloat())
        if (move) this.applyGameMove(sid, move, now)
      }
    }
  }

  advance(now) {
    let guard = 0
    while (guard++ < 40) {
      const hadDue = [...this.botPlans.values()].some(p => p.move && p.due != null && p.due <= now)
      this.runBotPlans(now)
      if (hadDue) continue
      if (this.deadline != null && now >= this.deadline && this.phase === 'play') {
        const oldStep = this.step
        this.handleTimeout(now)
        if (this.step !== oldStep) continue
      }
      break
    }
    this.expireSeats(now)
  }

  handle(ws, m) {
    const now = this.now()
    this.advance(now)
    if (!m || typeof m !== 'object' || Array.isArray(m)) return
    const isJoin = m.type === 'join' || m.type === 'reconnect' || m.type === 'create'
    if (isJoin) return this.join(ws, m, now)
    const s = ws.member
    if (!s || s.ws !== ws || this.seats[s.id] !== s) return
    if (m.type === 'action') return this.clientAction(s, m, now)
    if (m.type === 'look') {
      if (this.phase !== 'lobby') return
      if (!Number.isInteger(m.look) || m.look < 0 || m.look > 7) return this.sendError(s, 'BAD_LOOK', '角色编号不合法')
      const owner = this.roster().find(x => x.id !== s.id && x.look === m.look)
      if (owner && !owner.bot) return this.sendError(s, 'LOOK_TAKEN', '这个角色已经被选了，换一个吧')
      if (s.look === m.look) return
      if (owner) owner.look = s.look
      s.look = m.look; this.step++; this.afterRosterChange(now, [{ type: 'look', seat: s.id, look: m.look }])
      return
    }
    if (m.type === 'set' || m.type === 'config' || m.type === 'select') return this.hostSet(s, m, now)
    if (m.type === 'start' || m.type === 'next') return this.hostStart(s, now)
    if (m.type === 'addBot') return this.hostAddBot(s, m, now)
    if (m.type === 'removeBot') return this.hostRemoveBot(s, m, now)
    if (m.type === 'chat') return this.chatMessage(s, m, now)
    if (m.type === 'leave') return this.leave(s, now)
    if (m.type === 'ping') return send(ws, { type: 'pong', now })
  }

  join(ws, m, now) {
    if (ws.member && this.seats[ws.member.id] === ws.member) { if (ws.member.ws !== ws) return; this.sendStateTo(ws.member, []); return }
    let s = this.roster().find(x => !x.bot && x.uid === ws.id)
    if (s) {
      if (s.ws && s.ws !== ws) { s.ws.member = null; s.ws.room = null; try { s.ws.close(4001) } catch {} }
      s.ws = ws; ws.member = s; ws.room = this; s.online = true; s.auto = false; s.expired = false; s.until = 0
      for (const key of [...this.botPlans.keys()]) if (this.botPlans.get(key).seat === s.id) this.botPlans.delete(key)
      this.transferHostIfNeeded()
      this.step++
      this.afterRosterChange(now, [])
      return
    }
    if (this.roster().length >= 8) { send(ws, { type: 'error', code: 'ROOM_FULL', text: '房间已满' }); return }
    const rawName = typeof m.name === 'string' ? m.name : ''
    const name = rawName.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 12)
    if (!name || /^电脑/.test(name)) { send(ws, { type: 'error', code: 'BAD_NAME', text: '请填写名字' }); return }
    if (this.roster().some(x => x.name === name)) { send(ws, { type: 'error', code: 'NAME_USED', text: '名字已被占用' }); return }
    const look = this.freeLook(Number.isInteger(m.look) ? m.look : -1); if (look < 0) { send(ws, { type: 'error', code: 'ROOM_FULL', text: '房间已满' }); return }
    const id = this.freeSeatId(); if (id < 0) { send(ws, { type: 'error', code: 'ROOM_FULL', text: '房间已满' }); return }
    s = this.makeSeat({ id, name, look, bot: false, ws, uid: ws.id })
    this.seats[id] = s; ws.member = s; ws.room = this
    if (this.host == null) this.host = id
    this.transferHostIfNeeded()
    this.step++
    this.afterRosterChange(now, [])
  }

  hostSet(s, m, now) {
    if (s.id !== this.host) return this.sendError(s, 'HOST_ONLY', '只有房主能改设置')
    if (this.phase === 'play') return this.sendError(s, 'HAND_ACTIVE', '一把结束才能换玩法或底注')
    let changed = false
    if (m.game !== undefined) {
      if (!Object.prototype.hasOwnProperty.call(DEFAULT_ANTE, m.game)) return this.sendError(s, 'BAD_GAME', '没有这种玩法')
      if (this.game !== m.game) { this.game = m.game; changed = true; this.anteChoice = null }
    }
    const rawAnte = m.ante !== undefined ? m.ante : m.blind
    if (rawAnte !== undefined && rawAnte !== null) {
      if (!Number.isInteger(rawAnte) || rawAnte < 2 || rawAnte > 1000 || rawAnte % 2 !== 0) return this.sendError(s, 'BAD_ANTE', '底注需为二到一千之间的偶数')
      if (this.anteChoice !== rawAnte) { this.anteChoice = rawAnte; changed = true }
    }
    if (!changed) { this.sendStateTo(s, []); return }
    if (this.state) { this.state = null; this.botPlans.clear(); this.phase = 'lobby' }
    this.deadline = null
    this.step++
    this.afterRosterChange(now, [])
  }

  hostAddBot(s, m, now) {
    if (s.id !== this.host) return this.sendError(s, 'HOST_ONLY', '只有房主能加电脑')
    if (this.roster().length >= 8) return this.sendError(s, 'ROOM_FULL', '房间已满')
    const id = this.freeSeatId(), look = this.freeLook(Number.isInteger(m.look) ? m.look : -1)
    if (id < 0 || look < 0) return this.sendError(s, 'ROOM_FULL', '房间已满')
    const used = this.roster().filter(x => x.bot).map(x => x.style)
    const style = PROFILES.includes(m.style) ? m.style : (PROFILES.find(p => !used.includes(p)) || PROFILES[used.length % 3])
    const bot = this.makeSeat({ id, name: this.uniqueName('电脑'), look, bot: true, style })
    this.seats[id] = bot
    this.step++
    this.afterRosterChange(now, [])
  }

  hostRemoveBot(s, m, now) {
    if (s.id !== this.host) return this.sendError(s, 'HOST_ONLY', '只有房主能移走电脑')
    const targetId = Number.isInteger(m.seat) ? m.seat : (Number.isInteger(m.id) ? m.id : Number(m.bot))
    const bot = this.seats[targetId]
    if (!bot || !bot.bot) return this.sendError(s, 'NOT_BOT', '这个座位不是电脑')
    if (this.phase !== 'lobby') return this.sendError(s, 'NOT_LOBBY', '只能在开局前请走电脑')
    this.removeRosterSeat(targetId)
    this.step++
    this.afterRosterChange(now, [])
  }

  chatMessage(s, m, now) {
    if (typeof m.text !== 'string') return
    const text = m.text.trim().slice(0, 60)
    if (!text) return
    s.chatLog = (s.chatLog || []).filter(t => now - t < 5000)
    if (s.chatLog.length >= 8) return
    s.chatLog.push(now)
    const id = this.nextId()
    const event = { id, type: 'say', seat: s.id, text }
    this.chat.push({ id, seat: s.id, name: s.name, text })
    if (this.chat.length > 50) this.chat.splice(0, this.chat.length - 50)
    this.broadcast([event])
  }

  clientAction(s, m, now) {
    if (m.step !== this.step) { this.sendStateTo(s, []); return }
    const action = m.action
    if (typeof action !== 'string') return this.sendError(s, 'BAD_ACTION', '动作不合法')
    if (s.out || this.matchOver) return this.sendError(s, 'ELIMINATED', this.matchOver ? '本场已经结束，等房主再来一场' : '你已出局，等这一场结束')
    if (!this.state) return this.sendError(s, 'NO_HAND', '牌局还没开始')
    const move = { action, now }
    for (const k of ['amount', 'count', 'face', 'zhai', 'fly']) if (m[k] !== undefined) move[k] = m[k]
    const res = this.applyGameMove(s.id, move, now)
    if (!res.ok) this.sendError(s, 'INVALID_ACTION', res.error || '动作不合法')
  }

  leave(s, now) {
    if (!s || s.bot) return
    const ws = s.ws; if (ws) { ws.member = null; ws.room = null }
    if (this.phase === 'play') { s.ws = null; s.online = false; s.auto = true; s.expired = true; s.until = now; this.step++; this.afterRosterChange(now, []) }
    else { this.removeRosterSeat(s.id); this.step++; this.afterRosterChange(now, []) }
  }

  disconnect(ws, now) {
    const s = ws.member; if (!s || s.bot || s.ws !== ws) return
    s.ws = null; s.online = false; s.auto = true; s.until = now + HOLD_MS; s.expired = false; ws.member = null; ws.room = null
    for (const key of [...this.botPlans.keys()]) if (this.botPlans.get(key).seat === s.id) this.botPlans.delete(key)
    this.step++
    this.afterRosterChange(now, [])
  }

  nextDealerFrom(ids) {
    if (!ids.length) return -1
    if (this.dealer == null) return ids[this.club.randomInt(0, ids.length)]
    for (let d = 1; d <= 8; d++) { const id = (this.dealer + d) % 8; if (ids.includes(id)) return id }
    return ids[0]
  }

  startHand(now) {
    const ante = this.effectiveAnte()
    // No loans: a player with zero chips was eliminated at the previous settlement; bots and humans obey the same rule.
    const eligible = this.roster().filter(s => !s.out && s.chips > 0)
    if (eligible.length < 2) { const host = this.seats[this.host]; this.sendError(host, 'NOT_ENOUGH', '至少需要两位有筹码的玩家'); return }
    for (const s of this.roster()) s.startChips = s.chips
    const players = eligible.map(s => ({ id: s.id, name: s.name, look: s.look, style: s.style, chips: s.chips }))
    this.handNo++
    let res
    try {
      if (this.game === 'holdem') {
        const ids = eligible.map(s => s.id), dealer = this.nextDealerFrom(ids)
        const deck = this.club.shuffledDeck()
        res = H.start({ players, button: dealer, deck, sb: ante / 2, bb: ante, handNo: this.handNo })
        this.dealer = dealer
      } else if (this.game === 'forehead') {
        const ids = eligible.map(s => s.id), dealer = this.nextDealerFrom(ids)
        const deck = this.club.shuffledDeck()
        res = F.start({ players, dealer, deck, ante, handNo: this.handNo })
        this.dealer = dealer
      } else {
        const ids = eligible.map(s => s.id)
        const rolls = eligible.map(s => ({ seat: s.id, ...D.rollHand((lo, hi) => this.club.randomInt(lo, hi)) }))
        const starter = ids.includes(this.lastLoser) ? this.lastLoser : ids[this.club.randomInt(0, ids.length)]
        res = D.start({ players, ante, rolls, starter, lastLoser: this.lastLoser, handNo: this.handNo })
      }
    } catch (e) { this.sendError(this.seats[this.host], 'START_FAILED', e.message); return }
    this.state = res.state; this.phase = res.state.phase; this.botPlans.clear()
    this.afterChange(res.events, now)
  }

  hostStart(s, now) {
    if (s.id !== this.host) return this.sendError(s, 'HOST_ONLY', '只有房主能开始下一把')
    if (this.phase === 'play') return this.sendError(s, 'HAND_ACTIVE', '这一把还没结束')
    if (this.matchOver) {
      for (const seat of this.roster()) { seat.chips = 2000; seat.out = false; seat.bustChips = 0; seat.outHand = 0; seat.startChips = 2000; delete seat.debt }
      this.state = null; this.phase = 'lobby'; this.champion = null; this.matchOver = false; this.dealer = null; this.lastLoser = null; this.handNo = 0; this.botPlans.clear(); this.step++; this.afterRosterChange(now, [{ type: 'rematch' }]); return
    }
    this.startHand(now)
  }
}

function createClub({ publicDir = path.join(__dirname, 'public'), manual = false, now = Date.now, thinkMin = 1000, thinkMax = 3000, randomIntFn = randomInt } = {}) {
  const rooms = new Map()
  const club = {
    rooms, manual, now, publicDir, thinkMin, thinkMax,
    randomInt(min, max) { return max <= min ? min : randomIntFn(min, max) },
    randFloat() { return this.randomInt(0, 0x100000000) / 0x100000000 },
    shuffledDeck() { const a = C.makeDeck(); for (let i = a.length - 1; i > 0; i--) { const j = this.randomInt(0, i + 1); [a[i], a[j]] = [a[j], a[i]] } return a },
  }

  function staticFile(pathname) {
    let rel = pathname
    if (rel === '/' ) rel = '/index.html'
    else if (rel === '/club' || rel === '/club/') rel = '/index.html'
    else if (rel.startsWith('/club/')) rel = rel.slice('/club'.length)
    if (!rel.startsWith('/')) return null
    const clean = path.posix.normalize(rel).replace(/^\/+/, '')
    if (!clean || clean.startsWith('..') || clean.includes('\0')) return null
    const root = path.resolve(publicDir)
    const file = path.resolve(root, clean)
    if (file !== root && !file.startsWith(root + path.sep)) return null
    return file
  }

  const server = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end() }
    let pathname
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { res.writeHead(400); return res.end() }
    if (pathname === '/health') { const body = JSON.stringify({ ok: true, rooms: rooms.size }); res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(req.method === 'HEAD' ? undefined : body) }
    if (pathname === '/club') { res.writeHead(308, { Location: '/club/' }); return res.end() }
    const file = staticFile(pathname)
    if (!file) { res.writeHead(404); return res.end() }
    let stat
    try { stat = fs.statSync(file); if (!stat.isFile()) throw new Error('not a file') } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('没有找到页面') }
    const headers = { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': stat.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }
    if (!parseCookie(req, 'clubSeat')) headers['Set-Cookie'] = `clubSeat=${randomBytes(24).toString('hex')}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000`
    const range = req.headers.range == null ? null : parseByteRange(req.headers.range, stat.size)
    if (req.headers.range != null && !range) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size, 'Accept-Ranges': 'bytes' }); return res.end()
    }
    if (!range) {
      res.writeHead(200, headers)
      if (req.method === 'HEAD') return res.end()
      fs.createReadStream(file).on('error', () => res.destroy()).pipe(res); return
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`, 'Content-Length': range.end - range.start + 1 })
    if (req.method === 'HEAD') return res.end()
    fs.createReadStream(file, { start: range.start, end: range.end }).on('error', () => res.destroy()).pipe(res)
  })

  const hub = new WebSocketServer({ noServer: true, maxPayload: 8192, perMessageDeflate: false })
  function route(ws, m) {
    if (!ws.room) {
      if (m.type === 'peek') { const rr = rooms.get(String(m.room || '')); return send(ws, { type: 'roster', room: String(m.room || ''), seats: rr ? rr.roster().map(x => ({ id: x.id, name: x.name, look: x.look, bot: !!x.bot })) : [] }); }
      const create = m.type === 'create' || (m.type === 'join' && m.create === true)
      if (create) {
        if (rooms.size >= 64) return send(ws, { type: 'error', code: 'TOO_MANY_ROOMS', text: '房间太多了，请稍后再试' })
        let code
        do { code = String(randomIntFn(100000, 1000000)) } while (rooms.has(code))
        const room = new Room(code, club); rooms.set(code, room)
        ws.room = room; room.handle(ws, { ...m, type: 'join' }, club.now())
        if (!room.roster().length) { rooms.delete(code); ws.room = null }
        return
      }
      if (m.type === 'join' || m.type === 'reconnect') {
        const room = rooms.get(String(m.room || ''))
        if (!room) return send(ws, { type: 'error', code: 'NO_ROOM', text: '没有找到这个房间' })
        ws.room = room; room.handle(ws, { ...m, type: 'join' }, club.now()); return
      }
      return send(ws, { type: 'error', code: 'JOIN_FIRST', text: '请先加入房间' })
    }
    ws.room.handle(ws, m)
  }

  server.on('upgrade', (req, socket, head) => {
    let pathname
    try { pathname = new URL(req.url, 'http://localhost').pathname } catch { return socket.destroy() }
    if (!/^\/(?:club\/)?socket\/?$/.test(pathname)) return socket.destroy()
    if (req.headers.origin) { try { if (new URL(req.headers.origin).host !== req.headers.host) return socket.destroy() } catch { return socket.destroy() } }
    const cookie = parseCookie(req, 'clubSeat')
    const id = /^[a-f0-9]{48}$/.test(cookie) ? cookie : randomBytes(24).toString('hex')
    hub.handleUpgrade(req, socket, head, ws => {
      ws.id = id; ws.alive = true; ws.room = null; ws.member = null
      let count = 0, since = Date.now()
      ws.on('error', () => { try { ws.terminate() } catch {} })
      ws.on('pong', () => { ws.alive = true })
      ws.on('close', () => { if (ws.room && ws.member) ws.room.disconnect(ws, club.now()) })
      ws.on('message', (data, binary) => {
        if (binary || ws.readyState !== 1) return
        const t = Date.now()
        if (t - since >= 1000) { since = t; count = 0 }
        if (++count > 120) { ws.close(1008); return }
        let m; try { m = JSON.parse(data.toString()) } catch { return }
        if (m && typeof m === 'object' && !Array.isArray(m)) route(ws, m)
      })
    })
  })

  const ticker = manual ? null : setInterval(() => { for (const room of rooms.values()) { try { room.advance(Date.now()) } catch (e) { console.error(e) } } }, 80)
  if (ticker) ticker.unref()
  const ping = manual ? null : setInterval(() => { for (const ws of hub.clients) { if (!ws.alive) { try { ws.terminate() } catch {}; continue } ws.alive = false; try { ws.ping() } catch {} } }, 5000)
  if (ping) ping.unref()
  const clubApi = {
    server, rooms, hub, club,
    tick(now = club.now()) { club.tickAt = now; for (const room of [...rooms.values()]) room.advance(now) },
    close() { if (ticker) clearInterval(ticker); if (ping) clearInterval(ping); for (const room of rooms.values()) room.botPlans.clear(); for (const ws of hub.clients) { try { ws.terminate() } catch {} } return new Promise(resolve => server.listening ? server.close(() => resolve()) : resolve()) },
  }
  return clubApi
}

module.exports = { createClub, Room, DEFAULT_ANTE }

if (require.main === module) {
  const club = createClub()
  const port = Number(process.env.PORT || 8820)
  const host = process.env.HOST || '0.0.0.0'
  club.server.listen(port, host, () => console.log(`掀盖俱乐部 listening on http://${host}:${port}/club/`))
}
