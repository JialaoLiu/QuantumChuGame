import { createServer } from 'node:http'
import { randomInt } from 'node:crypto'
import { readFileSync, createReadStream, statSync } from 'node:fs'
import { WebSocketServer, WebSocket } from 'ws'
import { Game, guideData, showdownRules, choices, defaultLimit, funds } from './game.js'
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
  .replace('"__GUIDE__"',()=>JSON.stringify(guideData))
  .replace('"__MAPS__"', () => JSON.stringify(maps))
  .replace('/* PLAY_STYLE */', () => readFileSync(new URL('./public/play.css', import.meta.url), 'utf8'))
  .replace('/* LOUNGE */', () => readFileSync(new URL('./public/lounge.js', import.meta.url), 'utf8'))
  .replace('/* PLAY_UI */', () => readFileSync(new URL('./public/play.js', import.meta.url), 'utf8'))
  .replace('/* BOARD_SCENES */', () => readFileSync(new URL('./public/scenes.js', import.meta.url), 'utf8'))
const rooms = new Map()
const LOOKS = 8,
  SEATS = 8
const send = (ws, event) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(event))
}
const error = (ws, message) => send(ws, { type: 'error', message })
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const audio = path.match(/\/audio\/(table|velvet|lobby|cafe|finale|blue|barbara|walk)\.mp3$/)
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
  wss.handleUpgrade(req, socket, head, (ws) => {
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
    rooms.set(key, { id: key, mode: 'std', owner: null, seats: [], active: Date.now() })
  }
  return rooms.get(key)
}
const idleDelay = 120000 / rate
const abandoned = r => !!r.seats.length && !r.seats.some(s=>s.ws) && Date.now()-r.active>=idleDelay
function preview(ws, room) {
  send(ws, { type: 'preview', mode: room.mode, seats: seats(room), playing: !!room.game,
    ended: room.game?.phase?.kind==='end', idle: abandoned(room) })
}
function resetTable(room) {
  clearTimeout(room.idleTimer)
  clearTimeout(room.vote?.timer)
  room.game?.close()
  const fresh={id:room.id,mode:'std',owner:null,seats:[],active:Date.now()}
  rooms.set(room.id,fresh)
  for(const ws of wss.clients)if(ws.watch===room)preview(ws,ws.watch=fresh)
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
// Median full-game minutes, including human decisions and showdown.
const estimates = {
  fast: [[31,45,59],[35,46,60],[29,48,62],[31,50,63],[33,53,66],[34,54,67],[34,56,69]],
  std: [[32,49,70],[42,76,114],[57,95,134],[63,97,131],[73,107,139],[77,111,141],[77,110,139]],
}
function roundOptions(mode,count,manual) {
  const n=Math.max(2,count), rounds=choices(mode,n)
  const times=estimates[mode][n-2]
  const options=rounds.map((r,i)=>[r,times[i]])
  if(manual && !rounds.includes(manual)){
    const i=rounds.findIndex(r=>r>manual)
    const a=i<0?2:i, b=Math.max(0,a-1)
    const ratio=(manual-rounds[b])/(rounds[a]-rounds[b]||rounds[b])
    const t=a?times[b]+ratio*(times[a]-times[b]):times[b]*manual/rounds[b]
    options.splice(i<0?3:i,0,[manual,Math.round(Math.min(t, times[2]*1.25))])
  }
  return options
}
function selectedDay(room) {
  if(room.mode==='fast')return choices('fast',room.seats.length)[room.fastTier??0]
  return room.stdRounds??defaultLimit('std',room.seats.length)
}
function info(room) {
  tally(room)
  if (!room.owner?.ws) room.owner = room.seats.find((s) => s.ws) || room.owner
  room.active = Date.now()
  const event = {
    type: 'seats',
    opening: room.opening || MODES.std.cash,
    duelRound: selectedDay(room),
    rules: showdownRules(room.mode,room.seats.length,selectedDay(room)),
    pausedAt: room.game?.pausedAt,
    options: roundOptions(room.mode,room.seats.length,room[room.mode+'Rounds']),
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
  // Keep the previous public values for clients joining mid-animation.
  const phase=event.phase
  if(room.lastView?.id!==phase?.id){
    const before=[]
    if(room.lastView?.match===event.matchId && ['sell','build','demolish','monster','coup'].includes(phase?.scene)){
      room.lastView.lots.forEach((prior,i)=>{
        if(prior.some((x,j)=>x!==event.lots[i][j]))before.push([i,prior])
      })
    }
    room.lastView={match:event.matchId,id:phase?.id,lots:event.lots,before}
  }
  if(room.lastView?.before.length)event.phase={...phase,before:room.lastView.before}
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
function enter(ws, room, s, takeover=false) {
  clearTimeout(room.idleTimer)
  s.ws = ws
  ws.watch = null
  ws.room = room
  ws.seat = s
  send(ws, { type: 'joined', name:s.name })
  if(room.autoPaused){
    room.autoPaused=false
    room.game?.resume()
  }
  info(room)
  if (room.game) state(room, takeover?null:ws)
}
function start(room) {
  const game = (room.game = new Game(
    room.mode,
    room.seats.map((s) => s.name),
    {
      rate,
      opening: room.opening || MODES.std.cash,
      duelRound: selectedDay(room),
      online: (i) => !!room.seats[i].ws,
      bot: (i) => room.seats[i].bot,
      publish: () => {
        if (room.seats.some((s) => s.ws)) room.active = Date.now()
        state(room)
      },
    },
  ))
  info(room)
  game.start().catch((e) => {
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
      ws.watch = room
      if (!abandoned(room)) {
        const seat=room.seats.find(s=>!s.bot && !s.ws && s.name===msg.resume)
        if(seat)return enter(ws,room,seat)
      }
      return preview(ws, room)
    }
    if (msg.type==='resetTable' && ws.watch===room) {
      if (!abandoned(room)) return error(ws,'还有人在线或离线未满两分钟')
      return resetTable(room)
    }
    if (msg.type==='continueTable' && ws.watch===room && abandoned(room)){
      const seat=room.seats.find(s=>!s.bot && s.name===msg.name) || room.seats.find(s=>!s.bot)
      if(seat)return enter(ws,room,seat)
    }
    if (msg.type !== 'join') return
    const look = msg.look,
      name = typeof msg.name === 'string' ? msg.name.trim() : ''
    if (!name || [...name].length > 6 || /[\x00-\x1f<>&\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(name))
      return error(ws, '名字要 1 到 6 个字，不能有特殊符号')
    const same = room.seats.find((s) => s.name === name)
    if (same?.ws) return error(ws, '这个名字正在游戏中，请换个名字或开新桌')
    if (same && !same.bot) return enter(ws,room,same)
    if (same) return error(ws, '这个名字已分给电脑，请换个名字')
    if (!Number.isInteger(look) || look < 0 || look >= LOOKS) return error(ws, '先选一个角色')
    const taken = room.seats.find((s) => s.look === look)
    if (room.game) {
      if (room.game.phase?.kind === 'end') return error(ws, '本局已结束，请等下一局')
      // Latecomers take over a bot, keeping its money and land.
      if (!taken?.bot) return error(ws, '这局已经开始，只能接手电脑的角色')
      Object.assign(taken, { name, bot: false })
      room.game.players[room.seats.indexOf(taken)].name = name
      return enter(ws, room, taken, true)
    }
    if (taken) return error(ws, '这个角色刚被选走了，换一个')
    if (room.seats.length >= SEATS) return error(ws, '这桌满了，最多 ' + SEATS + ' 人')
    const s = { name, look, bot: false }
    room.seats.push(s)
    room.owner ||= s
    return enter(ws, room, s)
  }
  const r = ws.room
  if (ws.seat.ws !== ws || !r.seats.includes(ws.seat)) return
  if (msg.type === 'skipRent' || msg.type === 'openingRoll') {
    r.game?.submit(r.seats.indexOf(ws.seat), msg)
    return
  }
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
  if (msg.type === 'opening' && r.mode === 'std' && funds.includes(msg.value)) {
    r.opening = msg.value
    return info(r)
  }
  if (msg.type === 'limit' && choices(r.mode,r.seats.length).includes(msg.duelRound)) {
    if(r.mode==='fast')r.fastTier=choices('fast',r.seats.length).indexOf(msg.duelRound)
    else r.stdRounds=msg.duelRound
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
      if(!r.seats.some(s=>s.ws)){
        if(r.game && !r.game.paused && r.game.phase?.kind!=='end'){
          r.autoPaused=true
          r.game.pause()
        }
        r.idleTimer=setTimeout(()=>{
          for(const client of wss.clients)if(client.watch===r)preview(client,r)
        },idleDelay+20)
      }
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
    // Release unused tables after a day. Keep watched tables available.
    if (empty && Date.now()-r.active > (r.seats.length ? 86400000 : 300000) &&
        ![...wss.clients].some(ws=>ws.watch===r)) {
      clearTimeout(r.vote?.timer)
      r.game?.close()
      rooms.delete(key)
    }
  }
}, 10000).unref()
server.listen(port, host, () =>
  console.log('Night City listening on http://' + host + ':' + port + '/monopoly2/'),
)
