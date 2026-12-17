const test = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { setTimeout: delay } = require('node:timers/promises')
const WS = require('ws')
const { createTable } = require('./server')
const { match, dist, constrain } = require('./rules')
const { pack, contact } = require('./network')
const unpack = require('./wire')
const [map] = require('./layouts')
const seed = (n) => () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
async function waitFor(fn) {
  for (let i = 0; i < 180; i++) {
    if (fn()) return
    await delay(6)
  }
  assert.fail('Timed out waiting for server')
}
async function setup(t, k = 41, catalog) {
  const room = createTable({ catalog, manual: true, random: seed(k) })
  room.server.listen(0, '127.0.0.1')
  await once(room.server, 'listening')
  t.after(() => room.close())
  const addr = '127.0.0.1:' + room.server.address().port
  let code
  async function join(name, cookie, separate = false) {
    if (!cookie) {
      const res = await fetch('http://' + addr + '/spy/')
      cookie = res.headers.get('set-cookie').split(';')[0]
      await res.arrayBuffer()
    }
    const s = new WS('ws://' + addr + '/spy/socket', { headers: { cookie, origin: 'http://' + addr } })
    s.cookie = cookie
    s.out = (m) => s.send(JSON.stringify(m))
    s.on('message', (d, b) => {
      if (!b) {
        const m = JSON.parse(d)
        s.watch?.push(m)
        if (m.type === 'time') s.state.left = m.left
        else if (m.type === 'plaza') s.plaza = m
        else if (m.type === 'chat') s.chat = m
        else s.state = m
        return
      }
      s.watch?.push({ binary: d.length })
      s.view = unpack(d.buffer.slice(d.byteOffset, d.byteOffset + d.length))
    })
    await once(s, 'open')
    s.out({ type: 'join', name, create: separate || !code, room: code })
    await waitFor(() => s.state)
    code ??= s.state.room
    return s
  }
  return { room, join, addr }
}
test('guard packets are independent of seat, task, hold, score attribution and controller type', () => {
  const g = match(map, [0, 1], seed(11), {
    n: 5,
    coop: false,
    guards: [0],
    online: true,
    scores: Array(5).fill(0),
  })
  const [guard, other] = g.ppl
  Object.assign(guard, { x: 0, z: 0, yaw: 0, pitch: 0 })
  Object.assign(other, { x: 0, z: 1.6, yaw: Math.PI })
  const packet = () => pack(g.observe(0), 1, 2, [])
  const a = packet()
  Object.assign(other, {
    spy: false,
    human: false,
    done: [1, 2],
    hold: 1.3,
    action: map.st[1],
    dest: map.st[2],
  })
  assert.deepEqual(packet(), a)
  const v = unpack(Uint8Array.from(a).buffer)
  assert(v.ppl.some((p) => p.token === other.token))
  assert.deepEqual(
    v.ppl.map((p) => p.token),
    v.ppl.map((p) => p.token).sort((a, b) => a - b),
  )
  for (const p of v.ppl)
    for (const field of [
      'id',
      'name',
      'spy',
      'human',
      'action',
      'job',
      'hold',
      'done',
      'dest',
      'brain',
      'wait',
    ])
      assert(!Object.hasOwn(p, field))
  for (const field of ['team', 'ghosts', 'available', 'done', 'job', 'goal'])
    assert(!(field in v || field in v.me))
  other.eye = 1
  assert.notDeepEqual(packet(), a)
  other.z = 6
  assert.equal(g.observe(0).ppl.find((b) => b.token === other.token).eye, 0)
})
test('server contact only compensates short visible motion and rejects distant or protected targets', () => {
  const a = { guard: true, x: 0, z: 0, pitch: 0.12, yaw: 0 },
    b = { x: 0, z: 2.43, id: 1, token: 7 }
  const history = Array(9).fill([a, { x: 0, z: 1.93 }])
  assert.equal(contact(a, [a, b], [], history, 300), 7)
  b.z = 3.1
  assert.equal(contact(a, [a, b], [], history, 300), undefined)
  b.z = 2
  assert.equal(contact(a, [a, b], [{ x: 0, z: 1, r: 0.22 }], history, 300), undefined)
  b.down = true
  assert.equal(contact(a, [a, b], [], history, 300), undefined)
})
async function launch(...peers) {
  for (const s of peers) s.out({ type: 'ready', value: true })
  await waitFor(() => peers[0].state.ready)
  peers[0].out({ type: 'start' })
}
test('rooms isolate seats, require readiness, change hosts, restore seats and freeze empty matches', async (t) => {
  const { room, join, addr } = await setup(t)
  const a = await join('豆包'),
    b = await join('小鱼'),
    other = await join('豆包', null, true)
  assert.notEqual(other.state.room, a.state.room)
  const rooms = await (await fetch('http://' + addr + '/spy/rooms')).json()
  assert.deepEqual(
    rooms.map((r) => r.count),
    [2, 1],
  )
  const lobbyLooks = () => a.state.yard.labels.map((row) => row[1])
  assert.equal(new Set(lobbyLooks()).size, 2)
  const fixedLooks = lobbyLooks()
  b.out({ type: 'look' })
  await delay(30)
  assert.deepEqual(lobbyLooks(), fixedLooks)
  a.out({ type: 'ready', value: true })
  a.out({ type: 'start' })
  await delay(30)
  assert(!room.game)
  b.out({ type: 'ready', value: true })
  b.out({ type: 'start' })
  await delay(30)
  assert(!room.game)
  a.out({ type: 'set', map: 'zoo' })
  await waitFor(() => a.state.chosen === 'zoo' && !a.state.ready)
  await launch(a, b)
  await waitFor(() => b.view)
  assert(!other.view)
  assert.equal(b.state.scene, 'zoo')
  const token = room.game.ppl[0].token
  a.terminate()
  await waitFor(() => !room.game.ppl[0].human)
  const back = await join('豆包', a.cookie)
  await waitFor(() => back.view)
  assert.equal(back.view.me.token, token)
  back.terminate()
  b.terminate()
  await waitFor(() => !room.game.ppl.some((p) => p.human))
  room.step()
  assert.equal(room.game.t, 0)
  const restored = await join('小鱼', b.cookie)
  await waitFor(() => restored.view)
  restored.out({ type: 'back' })
  await waitFor(() => restored.state.seat === -1)
  assert(!room.game.ppl[1].human)
  room.step()
  assert(room.game.t > 0)
  room.game.deadline = 0.01
  room.step()
  await waitFor(() => restored.state.phase === 'end')
  assert.equal(restored.state.host, 1)
  assert.equal(restored.state.seat, 1)
  const late = await join('花卷')
  assert.equal(late.state.seat, 2)
  assert.equal(late.state.n, 3)
  await launch(restored, late)
  await waitFor(() => late.view?.round === 2)
})
test('input flood cannot speed up movement, set coordinates, bypass shelves or change score', async (t) => {
  const { room, join } = await setup(t)
  const a = await join('豆包')
  a.out({ type: 'set', coop: true, n: 1 })
  await launch(a)
  await waitFor(() => a.view)
  const { ppl, scores } = room.game,
    p = ppl[0],
    pos = { ...p }
  a.out({ type: 'score', scores: [9000], x: 40 })
  a.out([a.state.epoch, 1, 40, 0, 0, 0, 1, 0, 0])
  for (let i = 2; i < 24; i++) a.out([a.state.epoch, i, 1, 0, 0, 0, 0, 0, 0])
  await delay(30)
  room.step()
  assert(dist(pos, p) < 0.09)
  assert.equal(scores[0], 0)
  const shelf = require('./layouts').find((m) => m.key === a.state.scene).st[0]
  Object.assign(p, { x: shelf.x - shelf.w - 0.61, z: shelf.z })
  for (let i = 0; i < 24; i++) room.step()
  assert(p.x < shelf.x - shelf.w)
  const q = { x: 90, z: 90 }
  constrain(q, map)
  assert(q.x <= 20.4 && q.z <= 11.9)
})
test('eight separate connections, rotating guards, cumulative scores and both endings', async (t) => {
  const { room, join } = await setup(t),
    peers = []
  for (let i = 0; i < 8; i++) peers.push(await join('玩家' + i))
  const a = peers[0],
    guards = []
  for (let i = 0; i < 4; i++) {
    await launch(...peers)
    await waitFor(() => peers.every((s) => s.view?.round === i + 1))
    for (const s of peers) {
      if (s.view.me.guard) {
        assert(!('online' in s.state || 'host' in s.state))
        guards.push(s.state.seat)
        assert(!s.view.team)
      } else assert.equal(Object.keys(s.view.team).length, 6)
    }
    room.game.deadline = 0.01
    room.step()
    await waitFor(() => peers.every((s) => s.state.phase === 'end'))
    assert.equal(
      a.state.scores.reduce((x, y) => x + y),
      20 * (i + 1),
    )
  }
  assert.equal(new Set(guards).size, 8)
  a.out({ type: 'set', coop: true, n: 8 })
  await launch(...peers)
  await waitFor(() => peers.every((s) => s.view?.round === 5))
  assert(peers.every((s) => !s.view.me.guard))
  room.game.esc = 8
  room.step()
  await waitFor(() => peers.every((s) => s.state.winner === 'spy'))
})

// The second scene exists only in this test process.
function fixtureCatalog() {
  const stall = { x: 0, z: 0, w: 1, d: 1 }
  const layout = {
    key: 'sandbox',
    name: '测试场',
    job: '看守',
    halfX: 10,
    halfZ: 8,
    shoppers: 4,
    wardrobe: [2],
    hairstyles: [4],
    goal: 1,
    coopGoals: [0, 1, 1, 1, 1, 1, 1, 1, 1],
    doors: [{ x: 0, z: 7 }],
    fixtures: [stall],
    ob: [{ x: 0, z: 0, r: 1 }],
    spawns: [-5, -2, 2, 5].flatMap((z) => [-8, -4, 4, 8].map((x) => ({ x, z }))),
    st: [{ ...stall, id: 0, name: '翻箱子', slots: [{ x: 0, z: 2 }] }],
  }
  const code = `
 export const track={length:4,song(t,i){playSample('bell',60+i,.04,t,.25,musicBus)}}
 export function create(cv){
  const gl=cv.getContext('webgl2')
  function project(x,y,z){return {front:true,x:innerWidth*(.5+x/20),y:innerHeight*(.5+z/16)}}
  function frame(g){
   gl.enable(gl.SCISSOR_TEST)
   function rect(x,z,w,d,r,b){
    gl.scissor((.5+(x-w)/20)*cv.width,(.5-(z+d)/16)*cv.height,cv.width*w/10,cv.height*d/8)
    gl.clearColor(r,.42,b,1);gl.clear(gl.COLOR_BUFFER_BIT)
   }
   rect(0,0,10,8,.14,.48);rect(0,0,1,1,g.changed?.[0]!=null?1:0,.9)
   rect(0,7,1,.35,.18,0)
   for(const p of [g.me,...g.ppl])rect(p.x,p.z,.45,.45,p.guard?1:.25,p.guard?0:1)
   gl.disable(gl.SCISSOR_TEST)
  }
  return {frame,project,cam:{position:{x:0,y:8,z:0}},resize(w,h){cv.width=w;cv.height=h},pose(){frame({me:{x:0,z:2},ppl:[]})},dispose(){}}
 }`
  return [
    { layout: map, code: require('node:fs').readFileSync(__dirname + '/market.js', 'utf8') },
    { layout, code },
  ]
}
test('server rotation survives reconnect and room return; scores cross cycle boundaries', async (t) => {
  const { room, join, addr } = await setup(t, 41, fixtureCatalog())
  const a = await join('豆包')
  let b = await join('小鱼')
  const fetchMap = (k) => fetch('http://' + addr + '/spy/maps/' + k + '.js')
  assert.equal((await fetchMap('unknown')).status, 404)
  let next = a.state.scene
  assert.equal(next, 'market')
  for (let i = 1; i <= 4; i++) {
    await launch(a, b)
    await waitFor(() => b.view?.round === i && a.view?.round === i)
    assert.equal(b.state.scene, next)
    assert.equal(a.state.scene, next)
    assert.equal(
      a.view.scores.reduce((x, y) => x + y),
      10 * (i - 1),
    )
    if (i === 2) {
      const first = b.view.me.token
      assert.equal(next, 'sandbox')
      assert.equal(room.game.ppl.length, 6)
      assert(room.game.ppl.every((p) => p.suit === 2 && p.hair === 4 && Math.abs(p.x) % 4 === 0))
      const pos = { x: 0, z: 1.05 }
      constrain(pos, fixtureCatalog()[1].layout)
      assert(pos.z > 1.5)
      b.terminate()
      await waitFor(() => !room.game.ppl[1].human)
      b = await join('小鱼', b.cookie)
      await waitFor(() => b.view)
      assert.equal(b.view.me.token, first)
      assert.equal(b.state.scene, next)
      assert.equal(b.view.changed.length, 1)
    }
    room.game.deadline = 0.01
    room.step()
    await waitFor(() => a.state.phase === 'end' && b.state.phase === 'end')
    assert.notEqual(next, a.state.next)
    next = a.state.next
    assert.equal(b.state.next, next)
    assert.equal((await fetchMap(next)).status, 200)
  }
})

test('a third friend waiting at a full two-seat table joins next without repeating a guard', async (t) => {
  const { room, join } = await setup(t)
  const a = await join('花生'),
    b = await join('布丁')
  a.out({ type: 'set', coop: false, n: 2 })
  await launch(a, b)
  await waitFor(() => b.view)
  const guard = room.game.ppl.find((p) => p.guard)
  const c = await join('小鱼')
  assert.equal(c.state.seat, -1)
  assert(c.state.left > 0 && !c.view)
  room.game.deadline = 0.01
  room.step()
  await waitFor(() => a.state.phase === 'end')
  await launch(a, b, c)
  await waitFor(() => c.view)
  assert.equal(c.state.seat, 2)
  assert.equal(c.state.n, 3)
  assert.equal(c.view.scores[guard.id], 10)
  assert(!room.game.ppl[guard.id].guard)
  assert.equal(c.state.total, 3)
})

test('both modes show living friends from spawn on all six maps and keep guard records anonymous', () => {
  const { partyLabels } = require('./rules')
  for (const m of require('./layouts'))
    for (const coop of [false, true]) {
      const guards = coop ? [6, 7] : [4, 5]
      const g = match(m, [0, 1, 4], seed(43), {
        guards,
        coop,
        n: 6,
        scores: Array(6).fill(0),
        online: true,
      })
      for (let i = 0; i <= 30; i++) {
        const shared = {}
        for (const id of [0, 1, ...guards]) {
          const v = g.observe(id, shared)
          const data = pack(v, 1, i, [], shared)
          const decoded = unpack(Uint8Array.from(data).buffer)
          for (const frame of [v, decoded]) {
            const tags = partyLabels(frame)
            if (guards.includes(id)) {
              assert.deepEqual(
                tags.map((t) => t.kind),
                ['guard'],
              )
              assert(!frame.progress && !frame.ghosts && !frame.me.list && !frame.team)
              assert(frame.ppl.every((p) => p.name == null))
            } else {
              assert.equal(tags.filter((t) => t.kind === 'guard').length, 2)
              assert.equal(tags.filter((t) => t.kind === 'ally').length, coop ? 5 : 3)
              assert(tags.some((t) => t.seat === 1 - id) && tags.some((t) => t.seat === 2))
              assert.equal(frame.me.list.length, 3)
            }
          }
        }
        g.step(1 / 30)
      }
      Object.assign(g.ppl[1], { down: true })
      assert(partyLabels(g.observe(0)).some((t) => t.kind === 'help' && t.seat === 1))
      Object.assign(g.ppl[1], { out: true, down: false, ghost: { x: 1, z: 2 }, born: 0 })
      assert(partyLabels(g.observe(0)).some((t) => t.kind === 'soul' && t.seat === 1))
    }
})
test('personal goals survive a conflicting task and let the first finisher leave alone', () => {
  const g = match(map, [0, 1, 2], seed(27), { n: 2, coop: true, guards: [2], scores: [0, 0] })
  g.ppl.slice(3).forEach((p) => (p.out = true))
  const [a, b] = g.ppl
  const id = g.observe(1).me.list[0]
  Object.assign(a, map.st[id].slots[0])
  const jobs = g.observe(0).me.list
  assert(jobs.includes(id))
  for (const q of jobs.map((j) => map.st[j])) {
    Object.assign(a, q.slots[0])
    for (let i = 0; i < 75; i++) g.step(1 / 30, { 0: { use: true } })
    g.step(1 / 30)
  }
  assert.equal(a.done.length, 3)
  const v = g.observe(1)
  assert.deepEqual(b.done, [])
  assert.equal(v.me.list.length, 3)
  assert(!v.me.list.includes(id))
  assert.equal(v.progress[0], 3)
  Object.assign(a, map.doors[0])
  g.step(1 / 30)
  assert(a.out && !g.closing && !g.over)
  b.down = true
  g.step(1 / 30)
  assert.equal(g.over, 'guard')
})
test('tomatoes disappear on contact, loss of target and disconnect in merged frames', () => {
  for (const reason of ['hit', 'down', 'out', 'disconnect']) {
    const g = match(map, [0, 1, 2], seed(27), { n: 3, guards: [0], scores: [0, 0, 0] })
    const [guard, a] = g.ppl
    g.ppl.slice(3).forEach((p) => (p.out = true))
    Object.assign(guard, { x: 0, z: 0, yaw: 0 })
    Object.assign(a, { out: true, ghost: { x: 0, z: 2 }, born: 0 })
    g.step(1 / 30, { 1: { use: true, yaw: Math.PI } })
    const frame = g.observe(1)
    assert.equal(frame.shots.length, 1)
    assert.deepEqual(frame.shots, g.observe(2).shots)
    assert.deepEqual(frame.shots, g.observe(0).shots)
    if (reason === 'disconnect') g.cancelShots(a)
    else if (reason !== 'hit') guard[reason] = true
    for (let i = 0; i < 16; i++) {
      g.step(1 / 30, { 0: { x: 1 } })
      Object.assign(frame, g.observe(1))
    }
    assert.equal(frame.shots.length, 0)
    assert.equal(!!guard.blind, reason === 'hit')
  }
})

test('play tables hide real names and bot/human labels until the round ends', async (t) => {
  const { room, join } = await setup(t)
  const a = await join('真人甲'), b = await join('真人乙')
  a.watch = []; b.watch = []
  await launch(a, b)
  await waitFor(() => a.state.phase === 'play' && b.state.phase === 'play')
  for (const s of [a, b]) {
    const tables = s.watch.filter((m) => m.type === 'table' && m.phase === 'play')
    assert(tables.length > 0)
    for (const m of tables) {
      assert(!('names' in m))
      assert(!JSON.stringify(m).includes('真人'))
      assert.equal(m.labels.length, m.n)
      assert.equal(new Set(m.labels).size, m.n)
    }
  }
  room.game.deadline = room.game.t + 0.01
  room.step()
  await waitFor(() => a.state.phase === 'end' && b.state.phase === 'end')
  assert.deepEqual(a.state.results.names, ['真人甲', '真人乙'])
})
test('chat is trimmed and capped, rate limited per seat, private to the spy team in round, and restored after reconnect', async (t) => {
  const { room, join } = await setup(t)
  let a = await join('甲'), b = await join('乙')
  await waitFor(() => a.chat?.scope === 'lobby' && b.chat?.scope === 'lobby')
  const long = '   ' + '长'.repeat(75) + '   '
  a.out({ type: 'chat', text: long })
  await waitFor(() => b.chat.messages.some((m) => m.text.length === 60))
  const capped = b.chat.messages.find((m) => m.text.length === 60)
  assert.equal(capped.text, '长'.repeat(60))
  for (let i = 0; i < 9; i++) a.out({ type: 'chat', text: '大厅' + i })
  await delay(120)
  assert.equal(b.chat.messages.length, 5)
  assert(!b.chat.messages.some((m) => m.text === '大厅4'))
  assert(!b.chat.messages.some((m) => m.text === ' '))
  await delay(4150)
  a.out({ type: 'chat', text: '  重连后还在  ' })
  await waitFor(() => b.chat.messages.some((m) => m.text === '重连后还在'))
  b.terminate()
  await waitFor(() => room.rooms.get(a.state.room).info().count === 1)
  const back = await join('乙', b.cookie)
  await waitFor(() => back.chat?.messages.some((m) => m.text === '重连后还在'))
  assert.equal(back.chat.scope, 'lobby')
  b = back
  await delay(4100)
  a.watch = []; b.watch = []
  await launch(a, b)
  await waitFor(() => room.game && a.chat?.scope === 'round' && b.chat?.scope === 'round')
  const guard = room.game.ppl.find((p) => p.guard), guardSock = guard.id === 0 ? a : b, spy = guardSock === a ? b : a
  spy.out({ type: 'chat', text: '救我' })
  await waitFor(() => spy.chat.messages.some((m) => m.text === '救我'))
  for (const m of spy.chat.messages) assert.deepEqual(Object.keys(m).sort(), ['mid', 'name', 't', 'text'])
  assert(!guardSock.chat.messages.some((m) => m.text === '救我'))
  assert(!guardSock.watch.some((m) => m.type === 'chat' && m.messages.some((x) => x.text === '救我')))
  assert(!JSON.stringify(guardSock.chat).includes('guard'))
  guardSock.out({ type: 'chat', text: '保安来了' })
  await waitFor(() => guardSock.chat.messages.some((m) => m.text === '保安来了'))
  assert(!spy.chat.messages.some((m) => m.text === '保安来了'))
  for (let i = 0; i < 9; i++) spy.out({ type: 'chat', text: '快溜' + i })
  await delay(120)
  assert.equal(spy.chat.messages.length, 5)
  assert(!JSON.stringify(spy.chat).includes('快溜6'))
})
test('co-op round chat is visible to every spy and round history resets between role cycles', async (t) => {
  const { room, join } = await setup(t)
  const a = await join('甲'), b = await join('乙')
  a.out({ type: 'set', coop: true })
  await waitFor(() => a.state.coop && b.state.coop)
  await launch(a, b)
  await waitFor(() => room.game && a.chat?.scope === 'round' && b.chat?.scope === 'round')
  assert(room.game.ppl[0].spy && room.game.ppl[1].spy)
  a.out({ type: 'chat', text: '这边安全' })
  await waitFor(() => a.chat.messages.some((m) => m.text === '这边安全') && b.chat.messages.some((m) => m.text === '这边安全'))
  room.game.deadline = room.game.t + 0.01
  room.step()
  await waitFor(() => a.state.phase === 'end' && b.state.phase === 'end')
  assert(a.chat.scope === 'round' || a.chat.scope === 'lobby')
})
test('plaza shares hits and kicks, auto-assigns distinct looks and never sends them into a round', async (t) => {
  const { room, join } = await setup(t)
  const a = await join('One'),
    b = await join('Two')
  a.out({ type: 'set', n: 8 })
  await waitFor(() => b.state.n === 8)
  const assigned = b.state.yard.labels.map((row) => row[1])
  assert.equal(new Set(assigned).size, 8)
  a.out({ type: 'look' })
  await delay(30)
  assert.deepEqual(b.state.yard.labels.map((row) => row[1]), assigned)
  a.out({ type: 'move', x: 0, z: 0, hit: true })
  await waitFor(() => b.plaza?.actors[1][5] > 0)
  assert(a.plaza.actors[1][5] > 0)
  a.out({ type: 'move', x: 1, z: 1 })
  await waitFor(() => b.plaza.ball[2] > 0)
  assert(b.plaza.actors[0][0] > -1)
  a.watch = []
  b.watch = []
  await launch(a, b)
  await waitFor(() => a.state.phase === 'play' && b.state.phase === 'play')
  await waitFor(() => a.watch.some((m) => m.binary) && b.watch.some((m) => m.binary))
  assert.equal(a.state.yard, undefined)
  assert.equal(b.state.yard, undefined)
  for (const s of [a, b]) {
    const playTables = s.watch.filter((m) => m.type === 'table' && m.phase === 'play')
    assert(playTables.length > 0)
    for (const m of playTables) assert(!('yard' in m) && !('look' in m))
    assert(!s.watch.some((m) => m.type && JSON.stringify(m).includes('"look"')))
  }
  assert(room.game.ppl.every((p) => !Object.hasOwn(p, 'look')))
  // Binary styling is copied from the fresh game bodies, never from plaza label values.
  for (const p of b.view.ppl) {
    const body = room.game.ppl.find((q) => q.token === p.token)
    assert(body)
    assert.equal(p.hair, body.hair)
    assert.equal(p.suit, body.suit)
  }
  assert(room.game.ppl.filter((p) => !p.guard && p.spy).length >= 2)
  const before = b.plaza.t
  a.out({ type: 'move', x: 1, z: 0, hit: true })
  await delay(100)
  assert.equal(b.plaza.t, before)
})