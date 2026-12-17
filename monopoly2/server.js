import { createServer } from 'node:http'
import { randomBytes, randomInt } from 'node:crypto'
import { readFileSync, createReadStream, statSync } from 'node:fs'
import { WebSocketServer, WebSocket } from 'ws'
import { Game } from './game.js'
import { MODES } from './board.js'

const port = Number(process.env.PORT || 8080)
const host = process.env.HOST || '127.0.0.1'
const rate = process.env.NODE_ENV === 'test' ? Number(process.env.TEST_RATE || 1) : 1
if (!Number.isFinite(rate) || rate < 1 || rate > 100) throw new Error('Invalid test rate')
// The page draws the real map behind the lobby, so the board data ships with it.
const maps = Object.fromEntries(
  Object.entries(MODES).map(([k, m]) => [
    k,
    { data: m.data, cells: m.cells, m: m.m, pay: m.pay, links: m.data.map((_, i) => m.next(i)) },
  ]),
)
const html = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8')
  .replace('"__MAPS__"', () => JSON.stringify(maps))
  .replace('/* PLAY_STYLE */', () => readFileSync(new URL('./public/play.css', import.meta.url), 'utf8'))
  .replace('/* LOUNGE */', () => readFileSync(new URL('./public/lounge.js', import.meta.url), 'utf8'))
  .replace('/* PLAY_UI */', () => readFileSync(new URL('./public/play.js', import.meta.url), 'utf8'))
  .replace('/* BOARD_SCENES */', () => readFileSync(new URL('./public/scenes.js', import.meta.url), 'utf8'))
const rooms = new Map()
const LOOKS = 8,
  SEATS = 8
const id = (n) => randomBytes(n).toString('hex')
const send = (ws, event) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(event))
}
const error = (ws, message) => send(ws, { type: 'error', message })
const profile = (req) => req.headers.cookie?.match(/(?:^|; *)citySeat=([a-f0-9]{48})(?:;|$)/)?.[1]
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const audio = path.match(/\/audio\/(table|velvet|lobby|cafe)\.mp3$/)
  if (req.method === 'GET' && audio) {
    const file = new URL('./public/audio/' + audio[1] + '.mp3', import.meta.url)
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=604800',
      'Content-Length': statSync(file).size,
    })
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
    return
  }
  if (req.method === 'GET' && (path.endsWith('/') || path.endsWith('/index.html'))) {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(!profile(req)
        ? { 'Set-Cookie': 'citySeat=' + id(24) + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000' }
        : {}),
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    })
    return res.end(html)
  }
  if (!path.includes('.') && /^\/[a-z0-9_-]+$/i.test(path)) {
    res.writeHead(308, { Location: path + '/' + req.url.slice(path.length) })
    return res.end()
  }
  res.writeHead(404)
  res.end()
})
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 })
server.on('upgrade', (req, socket, head) => {
  if (!req.url.endsWith('/socket')) return socket.destroy()
  if (req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host) return socket.destroy()
    } catch {
      return socket.destroy()
    }
  }
  const device = profile(req)
  if (!device) return socket.destroy()
  wss.handleUpgrade(req, socket, head, (ws) => {
    ws.device = device
    wss.emit('connection', ws)
  })
})
function seats(room) {
  return room.seats.map((s) => ({ name: s.name, look: s.look, bot: s.bot, online: !!s.ws }))
}
function broadcast(room, event) {
  for (const s of room.seats) if (s.ws) send(s.ws, event)
}
// One shared table: everybody opens the same address and lands in the same room.
// ?room=name opens a separate table on the same server.
function table(name) {
  const key = typeof name === 'string' && /^[\w-]{1,24}$/.test(name) ? name : 'main'
  if (!rooms.has(key)) {
    if (rooms.size >= 200) return null
    rooms.set(key, { id: key, minutes: 60, mode: 'std', owner: null, seats: [], active: Date.now() })
  }
  return rooms.get(key)
}
function preview(ws, room) {
  send(ws, { type: 'preview', mode: room.mode, seats: seats(room), playing: !!room.game })
}
// Restarting and pausing need more than half of the people who are online.
const need = (room) => Math.floor(room.seats.filter((s) => s.ws).length / 2) + 1
function vote(room, kind, seat) {
  if (!room.vote) {
    room.vote = { kind, by: seat.name, yes: new Set(), no: new Set() }
    room.vote.timer = setTimeout(() => drop(room, '投票超时，没通过'), 20000)
  } else if (room.vote.kind !== kind) return error(seat.ws, '先等这次投票结束')
  ballot(room, seat, true)
}
function ballot(room, seat, yes) {
  if (!room.vote) return
  room.vote.yes.delete(seat)
  room.vote.no.delete(seat)
  room.vote[yes ? 'yes' : 'no'].add(seat)
  info(room)
}
function drop(room, message) {
  clearTimeout(room.vote?.timer)
  room.vote = null
  if (message) broadcast(room, { type: 'error', message })
  info(room)
}
function tally(room) {
  const v = room.vote
  if (!v) return
  for (const set of [v.yes, v.no]) for (const s of set) if (!s.ws) set.delete(s)
  const online = room.seats.filter((s) => s.ws).length
  if (!room.game || !online || room.game.phase?.kind === 'end') v.over = true
  if (v.yes.size < need(room)) {
    if (v.over || online - v.no.size < need(room)) {
      clearTimeout(v.timer)
      room.vote = null
      if (!v.over) broadcast(room, { type: 'error', message: '多数人不同意，继续玩' })
    }
    return
  }
  clearTimeout(v.timer)
  room.vote = null
  if (v.over) return
  if (v.kind === 'pause') return room.game.pause()
  room.game.close()
  room.game = null
}
function info(room) {
  tally(room)
  if (!room.owner?.ws) room.owner = room.seats.find((s) => s.ws) || room.owner
  room.active = Date.now()
  const event = {
    type: 'seats',
    minutes: room.minutes,
    pausedAt: room.game?.pausedAt,
    deadline: room.game?.deadline,
    mode: room.mode,
    seats: seats(room),
    owner: room.seats.indexOf(room.owner),
    playing: !!room.game,
    paused: !!room.game?.paused,
  }
  const v = room.vote
  // Seats shift when someone is removed in the lobby, so each player is told their own index.
  room.seats.forEach(
    (s, i) =>
      s.ws &&
      send(s.ws, {
        ...event,
        i,
        vote: v && {
          kind: v.kind,
          by: v.by,
          yes: v.yes.size,
          need: need(room),
          voted: v.yes.has(s) || v.no.has(s),
        },
      }),
  )
  for (const ws of wss.clients) if (ws.watch === room) preview(ws, room)
}
function state(room, ws) {
  const event = { type: 'state', now: Date.now(), ...room.game.snapshot() }
  room.seats.forEach((seat, i) => {
    if (!seat.ws || (ws && seat.ws !== ws)) return
    const phase = event.phase
    const privateAsk = phase?.kind === 'ask' && phase.actor !== i
    send(seat.ws, {
      ...event,

      phase: privateAsk
        ? {
            id: phase.id,
            kind: 'ask',
            actor: phase.actor,
            start: phase.start,
            end: phase.end,
            text: event.players[phase.actor].name + ' 正在选择',
            options: [],
            ...(phase.defense ? { scene: 'wait', zoom: phase.zoom, target: phase.target } : {}),
          }
        : phase,
    })
  })
}
function enter(ws, room, s) {
  const old = s.ws
  s.ws = ws
  ws.watch = null
  ws.room = room
  ws.seat = s
  if (old && old !== ws) {
    send(old, { type: 'replaced' })
    old.close()
  }
  send(ws, { type: 'joined', token: s.token, code: s.code })
  info(room)
  if (room.game) state(room, ws)
}
function start(room) {
  const game = (room.game = new Game(
    room.mode,
    room.seats.map((s) => s.name),
    {
      rate,
      minutes: room.minutes,
      online: (i) => !!room.seats[i].ws,
      bot: (i) => room.seats[i].bot,
      publish: () => {
        if (room.seats.some((s) => s.ws)) room.active = Date.now()
        state(room)
      },
    },
  ))
  info(room)
  game.run().catch((e) => {
    if (game.closed) return
    console.error(e)
    broadcast(room, { type: 'error', message: '这局出错中断了，刷新页面重来' })
  })
}
function handle(ws, msg) {
  if (msg.type === 'ping') return send(ws, { type: 'pong', time: msg.time, now: Date.now() })
  if (!ws.room) {
    const room = table(msg.id)
    if (!room) return error(ws, '服务器上的桌子满了')
    if (msg.type === 'peek') {
      const s = room.seats.find((s) => !s.bot && s.device === ws.device && s.token === msg.token)
      if (s) return enter(ws, room, s)
      ws.watch = room
      return preview(ws, room)
    }
    if (msg.type !== 'join') return
    const look = msg.look,
      name = typeof msg.name === 'string' ? msg.name.trim() : ''
    if (!name || [...name].length > 6 || /[\x00-\x1f<>&\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(name))
      return error(ws, '名字要 1 到 6 个字，不能有特殊符号')
    const same = room.seats.find((s) => s.name === name)
    if (room.seats.some((s) => s.device === ws.device && s !== same))
      return error(ws, '本浏览器已入座，请刷新回座')
    if (same && !same.bot && !same.ws) {
      if (typeof msg.code !== 'string' || msg.code !== same.code)
        return error(ws, '请使用原浏览器或正确的回座码')
      Object.assign(same, { device: ws.device, token: id(24), code: id(8) })
      return enter(ws, room, same)
    }
    if (same) return error(ws, '这个名字有人用了，换一个')
    if (!Number.isInteger(look) || look < 0 || look >= LOOKS) return error(ws, '先选一个角色')
    const taken = room.seats.find((s) => s.look === look)
    if (room.game) {
      if (room.game.phase?.kind === 'end') return error(ws, '本局已结束，请等下一局')
      // Latecomers take over a bot, keeping its money and land.
      if (!taken?.bot) return error(ws, '这局已经开始，只能接手电脑的角色')
      Object.assign(taken, { name, bot: false, device: ws.device, code: id(8), token: id(24) })
      room.game.players[room.seats.indexOf(taken)].name = name
      return enter(ws, room, taken)
    }
    if (taken) return error(ws, '这个角色刚被选走了，换一个')
    if (room.seats.length >= SEATS) return error(ws, '这桌满了，最多 ' + SEATS + ' 人')
    const s = { name, look, bot: false, device: ws.device, code: id(8), token: id(24) }
    room.seats.push(s)
    room.owner ||= s
    return enter(ws, room, s)
  }
  const r = ws.room
  if (ws.seat.ws !== ws || !r.seats.includes(ws.seat)) return
  if (msg.type === 'answer') {
    if (!r.game?.submit(r.seats.indexOf(ws.seat), msg)) send(ws, { type: 'stale' })
    return
  }
  const live = r.game && r.game.phase?.kind !== 'end'
  if (msg.type === 'vote' && live && ['again', 'pause'].includes(msg.kind)) {
    if (msg.kind === 'pause' && r.game.paused) return
    return vote(r, msg.kind, ws.seat)
  }
  if (msg.type === 'ballot') return ballot(r, ws.seat, msg.yes === true)
  // Anyone can resume, so a pause never traps the table.
  if (msg.type === 'resume' && r.game?.paused) {
    r.game.resume()
    return info(r)
  }
  if (ws.seat !== r.owner) return
  if (msg.type === 'again' && r.game?.phase.kind === 'end') {
    r.game = null
    info(r)
    return
  }
  if (r.game) return
  if (msg.type === 'bot') {
    if (r.seats.length >= SEATS) return error(ws, '最多 ' + SEATS + ' 人')
    const free = [...Array(LOOKS).keys()].filter((k) => !r.seats.some((s) => s.look === k))
    let n = 1
    while (r.seats.some((s) => s.name === '电脑' + n)) n++
    r.seats.push({ name: '电脑' + n, look: free[randomInt(free.length)], bot: true })
    info(r)
  }
  if (msg.type === 'remove') {
    // Only bots and people who have left; nobody online can be kicked.
    if (!Number.isInteger(msg.i) || msg.i < 0 || msg.i >= r.seats.length) return
    const s = r.seats[msg.i]
    if (!s || s === ws.seat || s.ws) return
    r.seats.splice(msg.i, 1)
    info(r)
  }
  if (msg.type === 'limit' && [0, 30, 60].includes(msg.minutes)) {
    r.minutes = msg.minutes
    return info(r)
  }
  if (msg.type === 'mode' && ['std', 'fast'].includes(msg.mode)) {
    r.mode = msg.mode
    info(r)
  }
  if (msg.type === 'start') {
    if (r.seats.length < 2) return error(ws, '至少要 2 个人')
    start(r)
  }
}
wss.on('connection', (ws) => {
  ws.alive = true
  ws.on('pong', () => (ws.alive = true))
  ws.on('error', () => ws.terminate())
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString())
      if (msg && typeof msg === 'object') handle(ws, msg)
    } catch {
      error(ws, '请求格式不正确')
    }
  })
  ws.on('close', () => {
    const r = ws.room
    if (r && ws.seat.ws === ws) {
      ws.seat.ws = null
      ws.seat.left = Date.now()
      info(r)
    }
  })
})
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) {
      ws.terminate()
      continue
    }
    ws.alive = false
    ws.ping()
  }
  for (const [key, r] of rooms) {
    const empty = !r.seats.some((s) => s.ws)
    // Nobody left at the table: clear it so the next group starts fresh.
    if (empty && Date.now() - r.active > 5 * 60000) {
      clearTimeout(r.vote?.timer)
      r.game?.close()
      rooms.delete(key)
      for (const ws of wss.clients) if (ws.watch === r) preview(ws, (ws.watch = table(key)))
    } else if (!r.game && !empty) {
      const stay = r.seats.filter((s) => s.bot || s.ws || Date.now() - s.left < 2 * 60000)
      if (stay.length !== r.seats.length) {
        r.seats = stay
        info(r)
      }
    }
  }
}, 10000).unref()
server.listen(port, host, () =>
  console.log('Night City listening on http://' + host + ':' + port + '/monopoly2/'),
)
