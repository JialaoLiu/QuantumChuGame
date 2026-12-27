import { createServer } from 'node:http'
import { checkpoint, restoreGame, storage } from './saves.js'
import { fileURLToPath } from 'node:url'
import { randomInt, randomUUID } from 'node:crypto'
import { readFileSync, createReadStream, statSync } from 'node:fs'
import { WebSocketServer, WebSocket } from 'ws'
import { Game, guideData, showdownRules, choices, defaultLimit, funds } from './game.js'
import { pilotChoice } from './pilot.js'
import { strategicChoice } from './strategy.js'
import { evolvedChoice, noteChoice } from './ai/evolved.js'
import { MODES, MAPS } from './board.js'
import { recorder } from './records.js'

const port = Number(process.env.PORT || 8080)
const version=randomUUID()
const directory=process.env.MONOPOLY_SAVE_DIR||fileURLToPath(new URL('../monopoly2-saves/'+port+'/',import.meta.url))
let saves,records,stopping=false
function save(room){
  if(stopping||rooms.get(room.id)!==room)return
  try{saves.save(room)}catch(e){console.error('Save failed',room.id,e.message)}
}
const frameLog=process.env.PERF_LOG==='1'?(await import('./perf.js')).performanceLog(directory):null
const host = process.env.HOST || '127.0.0.1'
const rate = process.env.NODE_ENV === 'test' ? Number(process.env.TEST_RATE || 1) : 1
if (!Number.isFinite(rate) || rate < 1 || rate > 100) throw new Error('Invalid test rate')
// The page draws the real map behind the lobby, so the board data ships with it.
const maps = Object.fromEntries(
  Object.entries(MODES).map(([k, m]) => [
    k,
    { name: MAPS[k]?.name??m.name, frontage:m.frontage,spots:m.spots, zones:m.zones, shortNames:m.shortNames, art:m.art, scenery:m.scenery, data: m.data, cells: m.cells, m: m.m, pay: m.pay, links: m.data.map((_, i) => m.next(i)) },
  ]),
)
const artwork = Object.keys(MAPS).filter(k=>MAPS[k].scenery)
  .flatMap(k=>['landmarks-a','landmarks-b','scenery'].map(part=>
    readFileSync(new URL('./public/'+k+'-'+part+'.js',import.meta.url),'utf8'))).join('\n;\n')
const html = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8')
  .replace('__BUILD_ID__',version)
  .replace('/* FRAME_PROBE */',()=>frameLog?readFileSync(new URL('./public/perf.js',import.meta.url),'utf8'):'')
  .replace('"__GUIDE__"',()=>JSON.stringify(guideData))
  .replace('"__MAPS__"', () => JSON.stringify(maps))
  .replace('/* PLAY_STYLE */', () => readFileSync(new URL('./public/play.css', import.meta.url), 'utf8'))
  .replace('/* LOUNGE */', () => readFileSync(new URL('./public/lounge.js', import.meta.url), 'utf8'))
  .replace('/* PLAY_UI */', () => readFileSync(new URL('./public/play.js', import.meta.url), 'utf8'))
  .replace('/* CITY_ART */',()=>artwork+'\n;\n'+readFileSync(new URL('./public/places.js',import.meta.url),'utf8')+'\n;\n'+readFileSync(new URL('./public/weather-show.js',import.meta.url),'utf8'))
  .replace('/* BOARD_SCENES */', () => readFileSync(new URL('./public/scenes.js', import.meta.url), 'utf8') + '\n;\n' + readFileSync(new URL('./public/city-life.js', import.meta.url), 'utf8'))
const rooms = new Map()
const LOOKS = 8,
  SEATS = 8
const send = (ws, event) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(event))
}
const error = (ws, message) => send(ws, { type: 'error', message })
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (path.endsWith('/rooms')) return handleRooms(req, res)
  const audio = path.match(/\/audio\/(table|velvet|lobby|cafe|finale|blue|barbara|walk|sh-not-on-the-bus|sh-kellis-number|sh-sheridan-square|sh-uno-mas|sh-reunion-dues|sh-sakura|db-footsteps-sand|db-coffee-hookah|db-desert-sands|db-mystic-crayon|db-desert-winds|db-celestial-sands|db-goldfinch|db-low-whistle|db-eastern-wind|vn-spring-strings|vn-two-mandolins|vn-autumn-strings|vn-spring-accordion|vn-polka|vn-autumn-accordion|vn-boat-song-1|vn-boat-song-2|vn-gondola-song)\.mp3$/)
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
function hasPilot(room) {
  return !!room.game && room.game.phase?.kind!=='end' && room.seats.some(s=>s.pilot&&!s.bot)
}
function seats(room) {
  return room.seats.map((s) => ({ name: s.name, look: s.look, bot: s.bot, online: !!s.ws, pilot: !!room.game && !!s.pilot && !s.bot, evolved: !!room.game && !!s.pilot && !!s.evolved && !s.bot, strategic: !!room.game && !!s.pilot && !!s.strategic && !s.bot, managed: !!room.game && !s.bot && (!!s.pilot || s.managed===room.game.matchId && !s.ws) }))
}
function broadcast(room, event) {
  for (const s of room.seats) if (s.ws) send(s.ws, event)
}
// Legacy direct links stay unlisted. A private link is a capability, not an account.
function roomMeta(r) {
  return {roomName:r.roomName || '', isPrivate:r.isPrivate ?? (r.id !== 'main')}
}
function describeRoom(r) {
  const ended=r.game?.phase?.kind==='end'
  const status=ended?'ended':r.game?.paused?'paused':r.game?'playing':'lobby'
  const bots=r.seats.filter(s=>s.bot).length
  return {
    id:r.id, name:r.roomName || (r.id==='main'?'主桌':''), isPrivate:roomMeta(r).isPrivate,
    status, statusText:({ended:'已结束',paused:'已暂停',playing:'对局中',lobby:'大厅'})[status],
    map:maps[r.mode].name, round:r.game?.round || 0, max:SEATS, players:r.seats.length,
    bots, online:r.seats.filter(s=>s.ws).length, viewers:r.viewers||0, owner:r.owner?.name||'',
    joinable:!ended && (r.game ? bots>0 : r.seats.length<SEATS)
  }
}
async function handleRooms(req,res) {
  const reply=(code,data)=>{
    res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(JSON.stringify(data))
  }
  if(req.method==='GET'){
    const here=new URLSearchParams(req.url.slice(req.url.indexOf('?')+1)).get('room')
    const visible=[...rooms.values()].filter(r=>!roomMeta(r).isPrivate || r.id===here)
    visible.sort((a,b)=>b.active-a.active)
    return reply(200,{rooms:visible.map(describeRoom)})
  }
  if(req.method!=='POST')return reply(405,{error:'请求方式不支持'})
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return reply(415,{error:'请使用 JSON'})
  let data
  try{
    if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host)return reply(403,{error:'请从本页开桌'})
    const chunks=[]
    let bytes=0
    for await(const chunk of req){
      bytes+=chunk.length
      if(bytes>1024)return reply(413,{error:'请求太长'})
      chunks.push(chunk)
    }
    data=JSON.parse(Buffer.concat(chunks).toString('utf8'))
  }catch{return reply(400,{error:'开桌请求格式有误'})}
  if(!data || typeof data.name!=='string' || typeof data.private!=='boolean')return reply(400,{error:'请填写房间设置'})
  const name=data.name.trim()
  if([...name].length>16 || /[\x00-\x1f<>&\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(name))return reply(400,{error:'房间名最多 16 个字，不能有特殊符号'})
  if(stopping)return reply(503,{error:'正在更新，请稍后重试'})
  let id
  do { id=randomUUID().replaceAll('-','').slice(0,24) } while(rooms.has(id))
  const r=table(id)
  if(!r)return reply(503,{error:'服务器上的桌子满了'})
  r.roomName=name||'桌 '+id.slice(-6)
  r.isPrivate=data.private
  save(r)
  reply(201,{id})
}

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
const abandoned = r => !hasPilot(r) && !!r.seats.length && !r.seats.some(s=>s.ws) && Date.now()-r.active>=idleDelay
const audience = r => [...wss.clients].filter(w=>w.room===r && w.viewer)
let revision=0
function preview(ws, room) {
  send(ws, { type: 'preview', ...roomMeta(room), revision:room.revision||0, viewers:room.viewers||0, owner:room.seats.indexOf(room.owner), mode: room.mode, seats: seats(room), playing: !!room.game,
    ended: room.game?.phase?.kind==='end', idle: abandoned(room) })
}
function resetTable(room) {
  clearTimeout(room.idleTimer)
  clearTimeout(room.vote?.timer)
  room.game?.close()
  const fresh={id:room.id,...roomMeta(room),mode:'std',owner:null,seats:[],active:Date.now()}
  rooms.set(room.id,fresh)
  for(const client of audience(room)) client.room=fresh
  for(const client of wss.clients)if(client.watch===room)client.watch=fresh
  info(fresh)
  for(const client of wss.clients)if(client.room===fresh || client.watch===fresh) history(client,fresh)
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
// Human-paced default samples for 2, 3, 5 and 8 seats. Other entries are estimates.
const estimates = {
  fast: [[24,36,48],[47,58,71],[47,61,75],[63,77,92],[76,87,101],[88,97,109],[103,113,125]],
  std: [[36,60,85],[53,95,132],[67,109,140],[73,80,117,130,156],[83,123,148],[90,136,163],[99,146,161]],
}
function roundOptions(mode,count,manual) {
  const n=Math.max(2,count), rounds=choices(mode,n)
  const times=estimates[MAPS[mode]?.presets??mode][n-2].slice()
  if(n===5 && MODES[mode].minutes)times[0]=MODES[mode].minutes
  const options=rounds.map((r,i)=>[r,times[i]])
  if(manual && !rounds.includes(manual)){
    const i=rounds.findIndex(r=>r>manual)
    const a=i<0?times.length-1:i, b=Math.max(0,a-1)
    const ratio=(manual-rounds[b])/(rounds[a]-rounds[b]||rounds[b])
    const t=a?times[b]+ratio*(times[a]-times[b]):times[b]*manual/rounds[b]
    options.splice(i<0?times.length:i,0,[manual,Math.round(t)])
  }
  return options
}
function selectedDay(room) {
  if(room.mode==='fast')return choices('fast',room.seats.length)[room.fastTier??0]
  return room.stdRounds??defaultLimit('std',room.seats.length)
}
function info(room, passive=false) {
  if(!passive)tally(room)
  room.revision=++revision
  room.viewers=audience(room).length
  if (!room.owner?.ws && !room.owner?.expected) room.owner = room.seats.find((s) => s.ws) || room.owner
  if(!passive)room.active = Date.now()
  save(room)
  for(const seat of room.seats) if(seat.ws) sendSeats(room,seat.ws)
  for(const viewer of audience(room)) sendSeats(room,viewer)
  for(const ws of wss.clients) if(ws.watch===room)preview(ws,room)
}
function sendSeats(room,ws){
  const i=ws.viewer?-1:room.seats.indexOf(ws.seat)
  const event = {
    type: 'seats', ...roomMeta(room), revision:room.revision,viewers:room.viewers,i,
    opening: room.opening || MODES.std.cash,
    duelRound: selectedDay(room),
    rules: showdownRules(room.mode,room.seats.length,selectedDay(room)),
    pausedAt: room.game?.pausedAt,
    options: roundOptions(room.mode,room.seats.length,room.mode==='fast'?undefined:room.stdRounds),
    mode: room.mode,
    seats: seats(room),
    owner: room.seats.indexOf(room.owner),
    playing: !!room.game,
    paused: !!room.game?.paused,
  }
  const v=!ws.viewer && room.vote
  if(v)event.vote={kind:v.kind,by:v.by,yes:v.yes.size,need:need(room),voted:v.yes.has(ws.seat)||v.no.has(ws.seat)}
  send(ws,event)
}
function state(room, ws) {
  const event = { type: 'state', now: Date.now(), ...room.game.snapshot() }
  // Keep the previous public values for clients joining mid-animation.
  const phase=event.phase
  if(room.lastView?.id!==phase?.id){
    const before=[]
    if(room.lastView?.match===event.matchId && ['sell','build','demolish','monster','coup','growth'].includes(phase?.scene)){
      room.lastView.lots.forEach((prior,i)=>{
        if(prior.some((x,j)=>x!==event.lots[i][j]))before.push([i,prior])
      })
    }
    room.lastView={match:event.matchId,id:phase?.id,lots:event.lots,before}
  }
  if(room.lastView?.before.length)event.phase={...phase,before:room.lastView.before}
  const deliver=(client,i)=>{
    if(!client || (ws && client!==ws))return
    const phase = event.phase
    const driving = phase?.kind === 'ask' && room.game.piloting(phase.actor)
    const privateAsk = phase?.kind === 'ask' && (phase.actor !== i || driving)
    send(client, {
      ...event,

      phase: privateAsk
        ? {
            id: phase.id,
            kind: 'ask',
            actor: phase.actor,
            start: phase.start,
            end: phase.end,
            text: event.players[phase.actor].name + (driving ? ' 托管中 · '+(phase.actor===i?phase.text:'正在选择') : ' 正在选择'),
            options: [],
            ...(phase.defense ? { scene: 'wait', zoom: phase.zoom, target: phase.target } : {}),
          }
        : phase,
    })
  }
  room.seats.forEach((seat,i)=>deliver(seat.ws,i))
  for(const viewer of audience(room))deliver(viewer,-1)
}
function enter(ws, room, s, takeover=false) {
  clearTimeout(room.idleTimer)
  clearTimeout(s.awayTimer)
  const returning = !!room.game && s.managed === room.game.matchId
  s.managed = null
  s.expected=false
  s.client=ws.client
  s.ws = ws
  ws.watch = null
  ws.room = room
  ws.seat = s
  send(ws, { type: 'joined', name:s.name })
  history(ws,room)
  if(returning)presence(room,s,false)
  if(room.autoPaused){
    room.autoPaused=false
    room.game?.resume()
  }
  info(room)
  if (room.game) state(room, takeover?null:ws)
  if(room.recovering&&!room.seats.some(s=>s.expected))finishRecovery(room)
  else continueGame(room)
}
function start(room, saved) {
  const game = (room.game = new Game(
    room.mode,
    room.seats.map((s) => s.name),
    {
      rate,
      opening: room.opening || MODES.std.cash,
      duelRound: selectedDay(room),
      online: (i) => !!room.seats[i].ws,
      bot: (i) => room.seats[i].bot,
      pilot: i => room.seats[i]?.pilot || (!room.seats[i].bot && !room.seats[i].ws),
      choosePolicy: (current, player, options, bot, data, strategy, text) => {
        const seat = room.seats[player.i]
        if (seat?.pilot && (seat.strategic || seat.evolved) && !seat.bot) {
          const policy = seat.strategic ? strategicChoice : evolvedChoice
          try { return policy(current, player, options, bot, data, strategy, text) }
          catch (error) {
            console.error('Hosted choice failed', room.id, player.i, error)
            seat.evolved = false
            seat.strategic = false
            postLine(room, { system: true, text: seat.name + ' 的托管暂时不可用，已切回普通托管' })
            info(room, true)
          }
        }
        return pilotChoice(current, player, options, bot, data, strategy)
      },
      decided: (...args) => {
        records?.choice(room, ...args)
        try { noteChoice(...args) } catch (error) { console.error('Choice memory failed', room.id, error) }
      },
      checkpoint: () => {
        room.saved=checkpoint(game)
        records?.turn(room, game, room.saved)
        save(room)
      },
      notice: text => postLine(room,{system:true,text}),
      publish: () => {
        if (hasPilot(room)||room.seats.some((s) => s.ws)) room.active = Date.now()
        records?.scene(room, game)
        if(game.phase.kind==='end')info(room,true)
        state(room)
      },
    },
  ))
  if(saved){
    restoreGame(game,structuredClone(saved))
    room.saved=saved
    room.restart=saved.opening?'start':'run'
    game.phase={kind:'result',id:++game.seq,text:'正在更新，马上回来',start:Date.now(),end:Date.now()+4000}
    return
  }
  room.restart=null
  room.saved=checkpoint(game,true)
  for(const seat of room.seats){
    clearTimeout(seat.noticeTimer)
    seat.pilot = false
    seat.strategic = false
    seat.evolved = false
    seat.managed = !seat.bot && !seat.ws ? game.matchId : null
    seat.announced = false
    seat.nextNotice = 0
  }
  info(room)
  launch(room,'start')
}
function launch(room,method){
  const game=room.game
  game[method]().catch((e) => {
    if (game.closed) return
    console.error(e)
    broadcast(room, { type: 'error', message: '这局出错中断了，刷新页面重来' })
  })
}
function continueGame(room){
  if(!room.restart || room.recovering || !room.game || room.game.paused || (!hasPilot(room)&&!room.seats.some(s=>s.ws)))return
  const method=room.restart
  room.restart=null
  launch(room,method)
}
function finishRecovery(room){
  if(!room.recovering || rooms.get(room.id)!==room)return
  room.recovering=false
  for(const s of room.seats){
    if(s.expected && room.game)s.managed=room.game.matchId
    s.expected=false
  }
  if(room.game&&!hasPilot(room)&&!room.seats.some(s=>s.ws)&&!room.game.paused){
    room.game.pause()
    room.autoPaused=true
  }
  if(room.restart && room.game?.paused)room.game.phase.text='已暂停'
  info(room,true)
  if(room.restart && room.game?.paused)state(room)
  continueGame(room)
}
function recover(data){
  const {id,mode,active,opening,stdRounds,fastTier,autoPaused,chat=[]}=data
  const seats=data.seats.map(({name,look,bot,client,managed,expected,pilot,evolved,strategic})=>({
    name,look,bot:!!bot,client,pilot:!!pilot&&!bot&&!!data.game,evolved:!!evolved&&!bot&&!!data.game,strategic:!!strategic&&!!pilot&&!evolved&&!bot&&!!data.game,expected:!!expected&&!bot,managed:managed?data.game?.matchId:null
  }))
  const r={id,mode,...roomMeta(data),active:active??Date.now(),opening,stdRounds,fastTier,autoPaused,
    seats,chat,lastChat:chat.at(-1)?.id||0,owner:seats[data.owner]||seats.find(s=>!s.bot),recovering:true}
  if(data.game){
    start(r,data.game)
    if(data.paused){r.game.pause();r.game.phase.text='已暂停'}
  }
  rooms.set(id,r)
  setTimeout(()=>finishRecovery(r),4500).unref()
}
function history(ws,r) {
  send(ws,{type:'history',lines:r.chat||[]})
}
function chat(ws,r,value) {
  const name=ws.viewer||ws.seat?.name
  if(!name || typeof value!=='string')return
  const text=value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim()
  if(!text || [...text].length>80)return send(ws,{type:'chatError',message:'请发 1 至 80 个字'})
  const now=Date.now()
  const lines=r.chat??=[]
  const hot=lines.filter(line=>!line.system && now-line.time<5000)
  if(hot.length>=24 || hot.filter(line=>line.name===name && line.viewer===!!ws.viewer).length>=3)
    return send(ws,{type:'chatError',message:'发得太快了，稍等几秒'})
  postLine(r,{name,text,viewer:!!ws.viewer,look:ws.seat?.look})
}
function postLine(r,data){
  const lines=r.chat??=[]
  const line={id:(r.lastChat||0)+1,time:Date.now(),...data}
  r.lastChat=line.id
  lines.push(line)
  if(lines.length>50)lines.shift()
  save(r)
  for(const client of wss.clients)if(client.room===r||client.watch===r)send(client,{type:'chat',line})
}
// Coalesce repeated outages without delaying control of the seat or the pause vote.
function presence(room,seat,offline){
  const game=room.game
  clearTimeout(seat.noticeTimer)
  const publish=()=>{
    if(!game || room.game!==game || game.phase?.kind==='end' ||
       game.players[room.seats.indexOf(seat)]?.out || !!seat.ws===offline)return
    if(offline===!!seat.announced)return
    seat.announced=offline
    if(offline)seat.nextNotice=Date.now()+15000
    postLine(room,{system:true,text:seat.name+(offline?' 断线了，托管中':' 回来了')})
  }
  const wait=offline?(seat.nextNotice||0)-Date.now():0
  if(wait>0)seat.noticeTimer=setTimeout(publish,wait)
  else publish()
}
function depart(ws,explicit=false) {
  if(stopping)return
  const r=ws.room
  if(!r)return
  ws.room=null
  if(ws.viewer){
    ws.viewer=null
    info(r,true)
    return
  }
  const seat=ws.seat
  ws.seat=null
  if(!seat || seat.ws!==ws)return
  seat.ws=null
  seat.left=Date.now()
  const game=r.game
  if(game && !seat.bot && !game.players[r.seats.indexOf(seat)]?.out && game.phase?.kind!=='end'){
    const mark=()=>{
      if(seat.ws || r.game!==game || game.phase?.kind==='end' || game.players[r.seats.indexOf(seat)]?.out)return
      seat.managed=game.matchId
      if(game.phase?.actor===r.seats.indexOf(seat))game.schedulePilot()
      if(!explicit)presence(r,seat,true)
    }
    if(ws.timedOut || explicit)mark()
    else seat.awayTimer=setTimeout(()=>{mark();if(r.game===game)info(r,true)},1600)
  }
  if(explicit && !r.game){
    r.seats.splice(r.seats.indexOf(seat),1)
    if(r.owner===seat)r.owner=null
  }
  const empty=!r.seats.some(s=>s.ws)
  if(empty && r.game && !hasPilot(r) && !r.game.paused && r.game.phase?.kind!=='end'){
    r.autoPaused=true
    r.game.pause()
  }
  info(r)
  if(empty){
    clearTimeout(r.idleTimer)
    r.idleTimer=setTimeout(()=>info(r,true),idleDelay+20)
  }
}
function handle(ws, msg) {
  if(stopping)return
  if(msg.type==='frames'){if(ws.room || ws.watch)frameLog?.(ws,msg);return}
  if(msg.type==='peek' && msg.version && msg.version!==version)return send(ws,{type:'upgrade',version})
  if(msg.type==='ping'){
    send(ws,{type:'pong',time:msg.time,now:Date.now()})
    const r=ws.room||ws.watch
    if(!r)return
    const mismatch=msg.revision!==(r.revision||0)
    if(mismatch||msg.refresh){
      if(ws.watch)preview(ws,r)
      else sendSeats(r,ws)
    }
    if(ws.room && r.game?.phase && (msg.refresh || msg.phase!==r.game.phase.id))state(r,ws)
    if(msg.chat!==(r.lastChat||0))history(ws,r)
    return
  }
  // The page shows these two only in super developer mode.
  if(msg.type==='records')return send(ws,{type:'records',games:records?.list()??[]})
  if(msg.type==='record'){
    if(Date.now()-(ws.lastRecord||0)<1000)return error(ws,'稍等一下再导出')
    ws.lastRecord=Date.now()
    const data=records?.read(msg.id)
    if(!data)return error(ws,'这局还没打完，或者记录已经不在了')
    return send(ws,{type:'record',id:msg.id,data:data.toString('base64')})
  }
  if(msg.type==='leave' && ws.room){
    if(ws.seat && ws.room.game && !msg.confirmed && ws.room.game.phase?.kind!=='end')return send(ws,{type:'confirmLeave'})
    const room=ws.room
    depart(ws,true)
    ws.watch=room
    send(ws,{type:'left'})
    return
  }
  if(msg.type==='chat'){
    if(ws.room)chat(ws,ws.room,msg.text)
    return
  }
  if(ws.viewer)return
  if (!ws.room) {
    const room = table(msg.id)
    if (!room) return error(ws, '服务器上的桌子满了')
    if(msg.type==='spectate'){
      if(ws.watch!==room)return
      if(ws.client)for(const other of audience(room)){
        if(other.client===ws.client){other.room=null;other.terminate()}
      }
      const name=typeof msg.name==='string'?msg.name.trim():''
      if([...name].length>6 || /[\x00-\x1f<>&\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(name))return error(ws,'观战名最多 6 个字，请换个名字')
      ws.watch=null
      ws.room=room
      ws.viewer=name||'访客'
      send(ws,{type:'joined',viewer:true,name:ws.viewer})
      history(ws,room)
      info(room,true)
      if(room.game)state(room,ws)
      return
    }
    if (msg.type === 'peek') {
      ws.client=typeof msg.client==='string' && /^[a-f0-9]{32}$/.test(msg.client)?msg.client:null
      ws.watch = room
      if(msg.view)return handle(ws,{type:'spectate',id:room.id,name:msg.view})
      if (!abandoned(room)||room.seats.some(s=>s.name===msg.resume && ws.client && s.client===ws.client)) {
        const seat=room.seats.find(s=>!s.bot && s.name===msg.resume && (!s.ws || ws.client && s.ws.client===ws.client))
        if(seat){
          const previous=seat.ws
          enter(ws,room,seat)
          previous?.terminate()
          return
        }
      }
      history(ws,room)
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
  if(msg.type==='pilot' || msg.type==='pilotMode'){
    const game=r.game, i=r.seats.indexOf(ws.seat)
    if(!game || game.matchId!==msg.matchId || game.phase?.kind==='end' || ws.seat.bot || game.players[i].out)return
    let pilot=!!ws.seat.pilot, evolved=false, strategic=false
    if(msg.type==='pilot'){
      if(typeof msg.enabled!=='boolean')return
      pilot=msg.enabled; evolved=false
    } else if(msg.mode==='strategic'){
      pilot=true; strategic=true
    } else if(msg.mode==='evolved'){
      pilot=true; evolved=true
    } else if(msg.mode==='original'){
      evolved=false
    } else if(msg.mode==='off'){
      pilot=false; evolved=false
    } else return
    if(pilot===!!ws.seat.pilot && evolved===!!ws.seat.evolved && strategic===!!ws.seat.strategic)return
    ws.seat.pilot=pilot; ws.seat.evolved=pilot&&evolved; ws.seat.strategic=pilot&&strategic
    info(r,true)
    if(game.phase?.kind==='opening')state(r,ws)
    if(game.phase?.kind==='ask' && game.phase.actor===i){
      game.schedulePilot()
      state(r)
    }
    return
  }
  if (msg.type === 'skipGrowth' || msg.type === 'skipRent' || msg.type === 'openingRoll') {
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
    info(r)
    return continueGame(r)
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
    if (!s || s === ws.seat || s.ws || (msg.look!=null && s.look!==msg.look)) return
    r.seats.splice(msg.i, 1)
    info(r)
  }
  if (msg.type === 'opening' && r.mode !== 'fast' && funds.includes(msg.value)) {
    r.opening = msg.value
    return info(r)
  }
  if (msg.type === 'limit' && choices(r.mode,r.seats.length).includes(msg.duelRound)) {
    if(r.mode==='fast')r.fastTier=choices('fast',r.seats.length).indexOf(msg.duelRound)
    else r.stdRounds=msg.duelRound
    return info(r)
  }
  if (msg.type === 'mode' && typeof msg.mode==='string' && Object.hasOwn(MODES,msg.mode)) {
    r.mode = msg.mode
    info(r)
  }
  if (msg.type === 'start') {
    if (r.seats.length < 2) return error(ws, '至少要 2 个人')
    start(r)
  }
}
wss.on('connection', (ws) => {
  ws.lastPong=Date.now()
  ws.on('pong',()=>{ws.lastPong=Date.now()})
  ws.on('error', () => ws.terminate())
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString())
      if (msg && typeof msg === 'object') handle(ws, msg)
    } catch {
      error(ws, '请求格式不正确')
    }
  })
  ws.on('close',()=>depart(ws))
})
setInterval(() => {
  for (const ws of wss.clients) {
    // Native control frames still work when a background tab suspends JS timers.
    if(ws.readyState!==WebSocket.OPEN)continue
    if(Date.now()-ws.lastPong>=6000){
      ws.timedOut=true
      ws.terminate()
    }else ws.ping()
  }
},1000).unref()
setInterval(() => {
  for (const [key, r] of rooms) {
    const empty = !r.seats.some((s) => s.ws)
    // Release unused tables after a day. Keep watched tables available.
    if (empty && Date.now()-r.active > (r.seats.length ? 86400000 : 300000) &&
        ![...wss.clients].some(ws=>ws.watch===r || ws.room===r)) {
      clearTimeout(r.vote?.timer)
      r.game?.close()
      rooms.delete(key)
      saves.remove(key)
    }
  }
}, 10000).unref()
function shutdown(){
  if(stopping)return
  stopping=true
  server.close()
  for(const ws of wss.clients)send(ws,{type:'updating'})
  for(const room of rooms.values()){
    try{saves.save(room)}catch(e){console.error('Save failed',room.id,e.message)}
  }
  for(const ws of wss.clients)ws.close(1012,'update')
  setTimeout(()=>process.exit(0),200)
}
server.listen(port, host, () => {
  saves=storage(directory)
  if(process.env.RECORD_GAMES!=='0')records=recorder(directory)
  saves.load(recover)
  process.once('SIGINT',shutdown)
  process.once('SIGTERM',shutdown)
  console.log('Night City listening on http://' + host + ':' + port + '/monopoly2/')
})
