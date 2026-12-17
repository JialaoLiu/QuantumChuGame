const http = require('node:http')
const { readFileSync, writeFileSync, renameSync, statSync } = require('node:fs')
const { randomBytes, randomInt, createHash } = require('node:crypto')
const { WebSocketServer } = require('ws')
const { series, match } = require('./rules')
const layouts = require('./layouts')
const { gzipSync } = require('node:zlib')
const { pack, contact } = require('./network')
const read = (file) => readFileSync(__dirname + '/' + file, 'utf8')
const key = () => randomBytes(24).toString('hex')
const getCookie = (req) => req.headers.cookie?.match(/(?:^|; *)spySeat=([a-f0-9]{48})(?:;|$)/)?.[1]
const send = (ws, m) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify(m))
}
const ROOM_IDLE = 120000,
  SEAT_HOLD = 300000,
  CHAT_KEEP = 50,
  CHAT_MAX = 60,
  CHAT_BURST = 5,
  CHAT_WINDOW = 4000
function createTable({
  random = Math.random,
  manual = false,
  rotationFile,
  catalog = layouts.map((layout) => ({ layout, code: read(layout.key + '.js') })),
} = {}) {
  const assets = new Map()
  function register({ layout, code }) {
    if (!/^[a-z0-9-]+$/.test(layout.key) || assets.has(layout.key)) throw Error('Invalid map key')
    const raw = Buffer.from('export const layout=' + JSON.stringify(layout) + ';\n' + code)
    assets.set(layout.key, { raw, gz: gzipSync(raw) })
  }
  catalog.forEach(register)
  const rooms = new Map()
  const html = () =>
    read('base.html')
      .replace('/*RULES*/', () => read('rules.js'))
      .replace('</style>', () => read('online.css') + '</style>')
      .replace('</script>', () => '\n' + read('wire.js') + '\n' + read('client.js') + '\n</script>')
  const pages = new Map()
  const musicVersion = () => {
    const hash = createHash('sha256')
    for (const name of ['beach', 'classroom', 'zoo', 'bistro', 'wedding']) {
      try {
        const file = __dirname + '/music/' + name + '.mp3', st = statSync(file)
        hash.update(name + ':' + st.size + ':' + st.mtimeMs + ':')
        hash.update(readFileSync(file))
      } catch { hash.update(name + ':missing') }
    }
    return hash.digest('hex').slice(0, 12)
  }
  function serve(req, res, type, asset) {
    const compressed = /\bgzip\b/.test(req.headers['accept-encoding'] || '')
    res.setHeader('Content-Type', type + ';charset=utf-8')
    res.setHeader('Vary', 'Accept-Encoding')
    if (compressed) res.setHeader('Content-Encoding', 'gzip')
    res.end(compressed ? asset.gz : asset.raw)
  }
  const server = http.createServer((req, res) => {
    const path = req.url.split('?')[0]
    const thumb = path.match(/^\/(?:[\w-]+\/)*thumbs\/(market|classroom|beach|zoo|bistro|wedding)\.webp$/)
    if (thumb) {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end() }
      let body
      try { body = readFileSync(__dirname + '/thumbs/' + thumb[1] + '.webp') } catch { res.writeHead(404); return res.end() }
      res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400', 'Content-Length': body.length })
      return res.end(req.method === 'HEAD' ? undefined : body)
    }
    if (/^\/(?:[\w-]+\/)*music\/CREDITS\.md$/.test(path)) {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end() }
      let text
      try { text = readFileSync(__dirname + '/music/CREDITS.md') } catch { res.writeHead(404); return res.end() }
      res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': text.length, 'X-Content-Type-Options': 'nosniff' })
      return res.end(req.method === 'HEAD' ? undefined : text)
    }
    const music = path.match(/^\/(?:[\w-]+\/)*music\/(beach|classroom|zoo|bistro|wedding)\.mp3$/)
    if (music) {
      let body
      try { body = readFileSync(__dirname + '/music/' + music[1] + '.mp3') } catch { res.writeHead(404); return res.end() }
      const size = body.length, range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
      const headers = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable' }
      let start = 0, end = size - 1
      if (range && (range[1] || range[2])) {
        if (range[1]) { start = Number(range[1]); end = range[2] ? Math.min(size - 1, Number(range[2])) : size - 1 }
        else { start = Math.max(0, size - Number(range[2])); }
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) { res.writeHead(416, { 'Content-Range': 'bytes */' + size }); return res.end() }
        res.writeHead(206, { ...headers, 'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': end - start + 1 })
        return res.end(req.method === 'HEAD' ? undefined : body.subarray(start, end + 1))
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end() }
      res.writeHead(200, { ...headers, 'Content-Length': size })
      return res.end(req.method === 'HEAD' ? undefined : body)
    }
    if (path.endsWith('/rooms')) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      return res.end(JSON.stringify([...rooms.values()].map((r) => r.info()).filter((r) => r.count)))
    }
    const asset = assets.get(path.match(/^\/(?:[\w-]+\/)*maps\/([a-z0-9-]+)\.js$/)?.[1])
    if (asset) {
      res.setHeader('Cache-Control', 'no-cache')
      return serve(req, res, 'text/javascript', asset)
    }
    if (!/^\/(?:[\w-]+\/)*(?:index\.html)?$/.test(path)) {
      if (/^\/(?:[\w-]+\/)*[\w-]+$/.test(path)) {
        res.writeHead(308, { Location: path + '/' })
        return res.end()
      }
      res.writeHead(404)
      return res.end()
    }
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'text/html;charset=utf-8')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (!getCookie(req))
      res.setHeader(
        'Set-Cookie',
        'spySeat=' + key() + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000',
      )
    const current = catalog[0].layout
    const version = musicVersion(), cacheKey = current.key + '@' + version
    if (!pages.has(cacheKey)) {
      const raw = Buffer.from(
        html().replace(
          '/*BOOT*/',
          JSON.stringify(current.key) + ',choices=' + JSON.stringify(catalog.map((c) => c.layout.key)),
        ).replace("const MUSIC_VERSION='20261217a'", "const MUSIC_VERSION='" + version + "'"),
      )
      pages.set(cacheKey, { raw, gz: gzipSync(raw) })
    }
    serve(req, res, 'text/html', pages.get(cacheKey))
  })
  const hub = new WebSocketServer({ noServer: true, maxPayload: 512, perMessageDeflate: false })
  function makeRoom(code) {
    // One server draw per round. At a cycle boundary swap away a repeated first card.
    const bag = []
    function draw(previous) {
      if (!bag.length) {
        bag.push(...catalog.map((a) => a.layout))
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1))
          ;[bag[i], bag[j]] = [bag[j], bag[i]]
        }
        if (bag.length > 1 && bag.at(-1) === previous) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]]
      }
      return bag.pop()
    }
    let last
    if (rotationFile)
      try {
        const saved = JSON.parse(readFileSync(rotationFile, 'utf8'))
        const find = (key) => catalog.find((a) => a.layout.key === key)?.layout
        last = find(saved.last)
        if (last && Array.isArray(saved.bag))
          for (const k of new Set(saved.bag)) {
            const m = find(k)
            // A fresh cycle can contain the preceding map anywhere except the top.
            if (m) bag.push(m)
          }
      } catch (e) {
        if (e.code !== 'ENOENT') console.warn('Invalid rotation file', e.message)
      }
    function saveRotation(next) {
      if (!rotationFile) return
      try {
        const temp = rotationFile + '.tmp'
        writeFileSync(
          temp,
          JSON.stringify({ last: map.key, bag: [...bag, ...(next ? [next] : [])].map((m) => m.key) }),
        )
        renameSync(temp, rotationFile)
      } catch (e) {
        console.warn('Cannot save rotation', e.message)
      }
    }
    if (last && bag.length > 1 && bag.at(-1) === last) bag.unshift(bag.pop())
    let map = draw(last),
      upcoming = map
    let chosen = '',
      results = null,
      lastSecond = -1
    const seats = Array(8).fill(null),
      queue = [],
      history = []
    let host,
      phase = 'lobby',
      n = 2,
      coop = false,
      rounds = [],
      round = 0,
      epoch = 0,
      game,
      ticker,
      idle,
      tickNo = 0
    const seated = () => seats.filter((s) => s?.ws)
    const players = () => seated().filter((s) => !s.back)
    const members = () => [...seated(), ...queue]
    const ready = () => seated().length > 0 && seated().every((s) => s.ready)
    const capacity = () => seats.filter((s) => s && (s.ws || s.until > Date.now())).length + queue.length
    const info = () => ({ code, count: members().length, full: capacity() >= 8, playing: phase === 'play' })
    const waiting = (s) => phase === 'play' && (s.back || !seats.includes(s))
    const chats = { lobby: [], spies: [], guards: [] }
    let chatId = 0
    const chatChannel = (s) =>
      phase === 'play' && seats.includes(s) && !s.back ? (game.ppl[seats.indexOf(s)].guard ? 'guards' : 'spies') : 'lobby'
    const publicChat = (list) => list.map(({ mid, name, text, t }) => ({ mid, name, text, t }))
    function syncChats() {
      for (const s of members()) {
        if (!s.ws) continue
        const channel = chatChannel(s)
        send(s.ws, { type: 'chat', scope: channel === 'lobby' ? 'lobby' : 'round', messages: publicChat(chats[channel]) })
      }
    }
    function chat(s, m) {
      if (typeof m.text !== 'string') return
      const text = Array.from(m.text.trim()).slice(0, CHAT_MAX).join('')
      if (!text) return
      const now = Date.now()
      s.chatLog = (s.chatLog || []).filter((t) => now - t < CHAT_WINDOW)
      if (s.chatLog.length >= CHAT_BURST) return
      s.chatLog.push(now)
      const channel = chatChannel(s)
      chats[channel].push({ mid: ++chatId, name: s.name, text, t: now })
      if (chats[channel].length > CHAT_KEEP) chats[channel].splice(0, chats[channel].length - CHAT_KEEP)
      if (members().some((r) => r.ws && chatChannel(r) === channel)) syncChats()
    }

    const aliases = ['年糕', '泡芙', '瓜子', '薄荷', '板栗', '柚子', '曲奇', '花生']
    const names = () =>
      seats
        .slice(0, n)
        .map(
          (s, i) =>
            s?.name ||
            (phase === 'play'
              ? aliases[i] + (seats.some((o) => o?.name === aliases[i]) ? '·' : '')
              : '电脑' + (i + 1)),
        )
    function clearInput(s) {
      s.cmd = {}
      s.seq = 0
      s.ack = 0
      s.events = []
      s.last = 0
    }
    const yard = require('./plaza')()
    function table() {
      yard.sync(phase === 'play' ? members().filter(waiting) : seats.slice(0, n))
      if (!host?.ws || host.back) host = players()[0] || seated()[0]
      for (const s of members()) {
        const playing = phase === 'play' && !waiting(s)
        const rows = seats.slice(0, n)
        send(s.ws, {
          type: 'table',
          room: code,
          phase,
          scene: phase === 'play' ? map.key : chosen || upcoming.key,
          n,
          coop,
          round,
          epoch,
          total: rounds.length,
          seat: playing || phase !== 'play' ? seats.indexOf(s) : -1,
          ...(playing ? { labels: aliases.slice(0, n) } : { names: names() }),
          ...(playing
            ? {}
            : {
                host: seats.indexOf(host),
                ready: ready(),
                mine: !!s.ready,
                chosen,
                online: rows.map((p) => !!p?.ws),
                prepared: rows.map((p) => !!p?.ready && !!p.ws),
                yard: yard.view(s),
                minimum: Math.max(coop ? 1 : 2, seats.findLastIndex(Boolean) + 1),
                waiting: queue.length + seated().filter((p) => p.back).length,
                ...(phase === 'play' ? { left: Math.ceil(game.left) } : {}),
                ...(phase === 'end'
                  ? { results, winner: game.over, scores: game.scores, next: chosen || upcoming.key }
                  : {}),
              }),
        })
      }
      if (!members().length) {
        clearInterval(ticker)
        ticker = null
        idle ??= setTimeout(() => {
          if (!members().length) rooms.delete(code)
        }, ROOM_IDLE).unref()
      } else {
        clearTimeout(idle)
        idle = null
        if (!manual && !ticker && phase === 'play') {
          let due = performance.now()
          ticker = setInterval(() => {
            const now = performance.now()
            if (now - due > 150) due = now - 33
            while (now >= due && phase === 'play') {
              due += 1000 / 30
              step()
            }
          }, 32)
        }
      }
      syncChats()
    }
    function promote() {
      for (let i = 0; i < 8; i++) {
        if (seats[i] && !seats[i].ws && seats[i].until <= Date.now()) seats[i] = null
        if (!seats[i] && queue.length) {
          seats[i] = queue.shift()
          n = Math.max(n, i + 1)
        }
      }
    }
    function start() {
      if (phase === 'play') return
      promote()
      if (!ready()) return
      const carried =
        phase === 'end' ? names().map((name, i) => (results.names[i] === name ? game.scores[i] : 0)) : null
      if (chosen && chosen !== upcoming.key) {
        bag.push(upcoming)
        const index = bag.findIndex((x) => x.key === chosen)
        if (index >= 0) upcoming = bag.splice(index, 1)[0]
        else {
          bag.length = 0
          upcoming = catalog.find((x) => x.layout.key === chosen).layout
          const rest = catalog.filter((x) => x.layout !== upcoming).map((x) => x.layout)
          while (rest.length) bag.push(rest.splice(Math.floor(random() * rest.length), 1)[0])
        }
      }
      chosen = ''
      lastSecond = -1
      for (const p of seated()) p.ready = false
      map = upcoming
      saveRotation()
      if (phase === 'lobby' || rounds[round]?.coop !== coop || round + 1 >= rounds.length) {
        rounds = series(n, coop, random, 0)
        round = 0
      } else {
        round++
        // New seats can enter the very next round. Do not repeat a guard already served.
        if (rounds[round].n !== n) {
          rounds.length = round
          const served = new Set(rounds.flatMap((r) => r.guards.filter((i) => i < r.n)))
          const left = series(n, false, random, 0)
            .flatMap((r) => r.guards)
            .filter((i) => i < n && !served.has(i))
          while (left.length) {
            const guards = left.splice(0, n >= 6 ? 2 : 1)
            if (n >= 6 && guards.length === 1) guards.push(n)
            rounds.push({ guards, n, coop: false })
          }
        }
      }
      if (!rounds[round]) {
        rounds = series(n, coop, random, 0)
        round = 0
      }
      if (carried) rounds[round].scores = Array.from({ length: n }, (_, i) => carried[i] ?? 0)

      phase = 'play'
      chats.spies.length = 0
      chats.guards.length = 0
      epoch++
      history.length = 0
      tickNo = 0
      for (const s of players()) clearInput(s)
      game = match(
        map,
        players().map((s) => seats.indexOf(s)),
        random,
        {
          ...rounds[round],
          online: true,
          contact: (p, all, ob) => contact(p, all, ob, history, seats[p.id]?.ws?.rtt || 0),
        },
      )
      table()
      publish()
    }
    function publish(recipients = players()) {
      const shared = {}
      for (const s of recipients) {
        const ws = s.ws
        if (ws.bufferedAmount > 8192) {
          s.events.length = 0
          continue
        }
        const v = game.observe(seats.indexOf(s), shared)
        if (ws.readyState === 1) ws.send(pack(v, epoch, s.ack, s.events, shared))
        s.events = []
      }
    }
    function step() {
      if (phase !== 'play' || !members().length) return
      const now = Date.now(),
        cmd = {},
        connected = players()
      for (const s of connected) {
        const i = seats.indexOf(s),
          p = game.ppl[i]
        if (now - s.last > 600) s.cmd = {}
        cmd[i] = { ...s.cmd }
        s.ack = s.seq
        if (p.guard || p.ghost) s.cmd.use = false
        s.cmd.gas = false
      }
      game.step(1 / 30, cmd)
      if (!coop) {
        const poses = history.length < 9 ? game.ppl.map(() => ({ x: 0, z: 0 })) : history.shift()
        for (const p of game.ppl) {
          poses[p.id].x = p.x
          poses[p.id].z = p.z
        }
        history.push(poses)
      }
      if (game.events.length)
        for (const s of connected) {
          const id = seats.indexOf(s)
          for (const e of game.eventsFor(id)) s.events.push(e)
        }
      if (++tickNo % 3 === 0 || game.over) publish(connected)
      if (Math.ceil(game.left) !== lastSecond) {
        lastSecond = Math.ceil(game.left)
        for (const s of members()) if (waiting(s)) send(s.ws, { type: 'time', left: lastSecond })
      }
      if (game.over) {
        phase = 'end'
        results = { names: names(), scores: [...game.scores], scene: map.name, winner: game.over }
        for (const seat of seats)
          if (seat) {
            seat.back = false
            seat.ready = false
          }
        promote()
        upcoming = draw(map)
        saveRotation(upcoming)
        clearInterval(ticker)
        ticker = null
        table()
      }
    }
    function switchControl(i, human) {
      if (phase !== 'play') return
      const p = game.ppl[i]
      game.cancelShots(p)
      Object.assign(p, {
        human,
        action: null,
        hold: 0,
        wait: 0,
        dest: null,
        brain: {},
        detourUntil: 0,
        release: false,
      })
    }
    function depart(s, permanent = false) {
      if (!s?.ws) return
      const ws = s.ws,
        i = seats.indexOf(s)
      ws.member = null
      s.ws = null
      s.ready = false
      if (i < 0) queue.splice(queue.indexOf(s), 1)
      else {
        switchControl(i, false)
        if (permanent) seats[i] = null
        else {
          s.until = Date.now() + (permanent ? 0 : SEAT_HOLD)
          setTimeout(() => {
            if (seats[i] === s && !s.ws && s.until <= Date.now()) {
              if (phase !== 'play') promote()
              table()
            }
          }, SEAT_HOLD + 100).unref()
        }
      }
      if (!players().length && queue.length && phase !== 'play') promote()
      if (permanent && phase === 'lobby') promote()
      table()
    }
    function input(s, m) {
      if (
        s.back ||
        phase !== 'play' ||
        m.length !== 9 ||
        m[0] !== epoch ||
        !Number.isSafeInteger(m[1]) ||
        m[1] <= s.seq
      )
        return
      const [, seq, x, z, yaw, pitch, use, gas, target] = m
      if (
        ![x, z, yaw, pitch].every(Number.isFinite) ||
        Math.abs(x) > 1.001 ||
        Math.abs(z) > 1.001 ||
        Math.abs(yaw) > 3.15 ||
        Math.abs(pitch) > 0.86
      )
        return
      const p = game.ppl[seats.indexOf(s)]
      if (!p) return
      s.seq = seq
      s.last = Date.now()
      s.cmd = {
        x,
        z,
        yaw,
        pitch,
        use: use === 1 || (s.cmd.use && (p.guard || p.ghost)),
        gas: gas === 1 || s.cmd.gas,
        target: Number.isInteger(target) ? target : undefined,
      }
    }
    function handle(ws, m) {
      let s = ws.member
      if (m?.type === 'join' && !s) {
        const old = seats.find((o) => o?.id === ws.id) || queue.find((o) => o.id === ws.id)
        const name = (typeof m.name === 'string' ? m.name : '')
          .trim()
          .replace(/[^\p{L}\p{N} _-]/gu, '')
          .slice(0, 7)
        if (!old && (!name || /^电脑[0-9]*$/.test(name))) return send(ws, { type: 'error', text: '请填名字' })
        if (!old && (seats.some((o) => o?.name === name) || queue.some((o) => o.name === name)))
          return send(ws, { type: 'error', text: '名字被用了，换一个吧' })
        if (!old && capacity() >= 8) return send(ws, { type: 'error', text: '房间已满' })
        s = old || { id: ws.id, name }
        if (old?.ws) {
          old.ws.member = null
          old.ws.close(4001)
        }
        if (!old) {
          const i = seats.findIndex((o) => !o || (!o.ws && o.until <= Date.now()))
          if (phase === 'play' || i < 0) {
            queue.push(s)
          } else {
            seats[i] = s
            n = Math.max(n, i + 1)
          }
        }
        clearInput(s)
        s.ws = ws
        ws.member = s
        const i = seats.indexOf(s)
        if (i >= 0 && !s.back) switchControl(i, true)
        table()
        if (phase === 'play' && i >= 0 && !s.back) publish([s])
        return
      }
      if (!s || s.ws !== ws) return
      if (Array.isArray(m)) return seats.includes(s) && input(s, m)
      if (m.type === 'move') return yard.input(s, m)
      if (m.type === 'chat') return chat(s, m)
      if (m.type === 'leave') {
        depart(s, true)
        return
      }
      if (phase === 'play') {
        if (m.type === 'back' && seats.includes(s) && !s.back) {
          s.back = true
          switchControl(seats.indexOf(s), false)
          table()
        }
        return
      }
      if (!seats.includes(s)) return
      if (m.type === 'ready') {
        s.ready = m.value === true
        table()
        return
      }
      if (s !== host) return
      if (m.type === 'start') return start()
      if (m.type === 'set') {
        const mode = typeof m.coop === 'boolean' ? m.coop : coop
        const count = Math.max(
          mode ? 1 : 2,
          1 + seats.findLastIndex(Boolean),
          Math.min(8, Number.isInteger(m.n) ? m.n : n),
        )
        const selected = m.map === '' || catalog.some((x) => x.layout.key === m.map) ? m.map : chosen
        if (count !== n || mode !== coop || selected !== chosen) {
          n = count
          coop = mode
          chosen = selected
          for (const seat of seated()) seat.ready = false
          table()
        }
      }
    }
    return {
      info,
      handle,
      depart,
      step,
      get game() {
        return game
      },
      stop() {
        yard.stop()
        clearTimeout(idle)
        clearInterval(ticker)
      },
    }
  }
  function route(ws, m) {
    if (!ws.room) {
      if (m.type !== 'join') return
      let code = m.room
      if (m.create === true) {
        if (rooms.size >= 64) return send(ws, { type: 'error', text: '房间太多，请稍后再试' })
        if (typeof m.name !== 'string' || !m.name.trim()) return send(ws, { type: 'error', text: '请填名字' })
        do {
          code = String(randomInt(100000, 1000000))
        } while (rooms.has(code))
        rooms.set(code, makeRoom(code))
      }
      ws.room = rooms.get(code)
      if (!ws.room) return send(ws, { type: 'error', text: '没有找到这个房间' })
    }
    ws.room.handle(ws, m)
    if (!ws.member && ws.room.info().count === 0 && m.create) rooms.delete(ws.room.info().code)
  }
  server.on('upgrade', (req, socket, head) => {
    const id = getCookie(req)
    if (!id || !/^\/(?:[\w-]+\/)*socket$/.test(req.url) || hub.clients.size >= 32) return socket.destroy()
    try {
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return socket.destroy()
    } catch {
      return socket.destroy()
    }
    hub.handleUpgrade(req, socket, head, (ws) => {
      ws.id = id
      ws.alive = true
      ws.rtt = 0
      let count = 0,
        since = Date.now()
      ws.on('error', () => ws.terminate())
      ws.on('close', () => ws.room?.depart(ws.member))
      ws.on('pong', (data) => {
        if (data.toString() === ws.challenge) {
          ws.alive = true
          ws.rtt = Math.min(450, Date.now() - ws.sent)
        }
      })
      ws.on('message', (data, binary) => {
        if (binary || ws.readyState !== 1) return
        if (Date.now() - since >= 1000) {
          since = Date.now()
          count = 0
        }
        if (++count > 65) return ws.close(1008)
        let m
        try {
          m = JSON.parse(data)
        } catch {
          return
        }
        if (m && typeof m === 'object') route(ws, m)
      })
    })
  })
  const ping = setInterval(() => {
    for (const ws of hub.clients) {
      if (!ws.alive) {
        ws.terminate()
        continue
      }
      if (ws.readyState !== 1) continue
      ws.alive = false
      ws.sent = Date.now()
      ws.challenge = key().slice(0, 10)
      ws.ping(ws.challenge)
    }
  }, 2500).unref()
  return {
    server,
    rooms,
    step() {
      for (const room of rooms.values()) room.step()
    },
    get game() {
      return rooms.values().next().value?.game
    },
    close() {
      clearInterval(ping)
      for (const room of rooms.values()) room.stop()
      for (const ws of hub.clients) ws.terminate()
      server.close()
    },
  }
}
module.exports = { createTable }
if (require.main === module) {
  const table = createTable({ rotationFile: __dirname + '/.rotation.json' })
  table.server.listen(Number(process.env.PORT || 8818), process.env.HOST || '0.0.0.0')
}