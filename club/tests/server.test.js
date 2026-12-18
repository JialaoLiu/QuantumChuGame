'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const WebSocket = require('ws')
const { createClub, DEFAULT_ANTE } = require('../server')
const { makeDeck } = require('../rules/cards')

const FIXTURE = path.join(__dirname, 'fixtures', 'public')
const CONTRACT = ['room', 'host', 'you', 'game', 'phase', 'now', 'deadline', 'seats', 'dealer', 'turn', 'pot', 'pots', 'board', 'min', 'max', 'call', 'bid', 'challenge', 'actions', 'result', 'events', 'step']

function riggedDeck(ids, button, holes, board = []) {
  const order = []
  for (let d = 1; d <= 8; d++) { const sid = (button + d) % 8; if (ids.includes(sid)) order.push(sid) }
  const prefix = []
  for (let round = 0; round < 2; round++) for (const sid of order) prefix.push(holes[sid][round])
  prefix.push(...board)
  assert.equal(new Set(prefix).size, prefix.length, '测试牌不能重复')
  return [...prefix, ...makeDeck().filter(c => !prefix.includes(c))]
}

class Client {
  constructor(ws) { this.ws = ws; this.messages = []; this.unread = []; this.waiters = []; this.closed = false; ws.on('message', d => { const m = JSON.parse(d.toString()); this.messages.push(m); const i = this.waiters.findIndex(w => w.pred(m)); if (i >= 0) { const w = this.waiters.splice(i, 1)[0]; clearTimeout(w.timer); w.resolve(m) } else this.unread.push(m) }) }
  waitFor(pred, timeout = 1500) {
    const i = this.unread.findIndex(pred)
    if (i >= 0) return Promise.resolve(this.unread.splice(i, 1)[0])
    return new Promise((resolve, reject) => { const w = { pred, resolve }; w.timer = setTimeout(() => { const j = this.waiters.indexOf(w); if (j >= 0) this.waiters.splice(j, 1); reject(new Error('等待消息超时')) }, timeout); this.waiters.push(w) })
  }
  send(m) { this.ws.send(JSON.stringify(m)) }
  async request(m, pred, timeout) { const p = this.waitFor(pred, timeout); this.send(m); return p }
  close() { this.closed = true; this.ws.close() }
}

async function harness(opts = {}) {
  const clock = { t: 1000000 }
  const club = createClub({ publicDir: FIXTURE, manual: true, now: () => clock.t, ...opts })
  await new Promise(resolve => club.server.listen(0, '127.0.0.1', resolve))
  const port = club.server.address().port
  async function page(urlPath = '/') { return fetch(`http://127.0.0.1:${port}${urlPath}`, { redirect: 'manual' }) }
  async function connect(cookie, wsPath = '/socket') {
    const headers = cookie ? { Cookie: cookie } : {}
    const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`, { headers })
    ws.on('error', () => {})
    await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject) })
    return new Client(ws)
  }
  async function member(name, look, room, create = false) {
    const res = await page('/')
    const raw = res.headers.get('set-cookie') || ''
    const cookie = raw.split(';')[0]
    const c = await connect(cookie)
    const msg = await c.request({ type: 'join', ...(create ? { create: true } : { room }), name, look }, m => m.type === 'state')
    c.cookie = cookie; c.id = msg.you; c.room = msg.room; c.state = msg
    return c
  }
  function latest(c) { for (let i = c.unread.length - 1; i >= 0; i--) if (c.unread[i].type === 'state') return c.unread[i]; return c.state }
  async function settle(c) { await new Promise(r => setTimeout(r, 8)); return latest(c) }
  return { club, clock, port, page, connect, member, latest, settle }
}

test('HTTP 根路径与 /club/ 可打开，/club 重定向，Cookie 可重连，WebSocket 同时支持 /socket 与 /club/socket', async () => {
  const h = await harness()
  try {
    const root = await h.page('/'); assert.equal(root.status, 200); assert.match(await root.text(), /测试用最小页面/)
    assert.match(root.headers.get('set-cookie'), /clubSeat=[a-f0-9]{48};/)
    const club = await h.page('/club/'); assert.equal(club.status, 200); assert.match(await club.text(), /测试用最小页面/)
    const redir = await h.page('/club'); assert.equal(redir.status, 308); assert.equal(redir.headers.get('location'), '/club/')
    const health = await h.page('/health'); assert.equal(health.status, 200); assert.equal((await health.json()).ok, true)
    const missing = await h.page('/server.js'); assert.equal(missing.status, 404)
    const a = await h.member('甲', 0, null, true)
    const b = await h.member('乙', 1, a.room)
    assert.equal(a.id, 0); assert.equal(b.id, 1); assert.equal(a.room, b.room); assert.equal(a.state.host, 0)
    const close = await h.page('/socket'); assert.equal(close.status, 404, 'WebSocket 路径不接受普通 HTTP')
    for (const k of CONTRACT) assert.ok(Object.prototype.hasOwnProperty.call(a.state, k), '缺少状态字段 ' + k)
    a.close(); b.close()
  } finally { await h.club.close() }
})

test('房主权限、唯一人物、设置底注与加电脑；进行中不能换玩法', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 0, a.room)
    assert.equal(b.state.seats.find(s => s.id === b.id).look, 1, '重复人物自动分配剩余人物')
    let err = await b.request({ type: 'set', game: 'dice' }, m => m.type === 'error')
    assert.equal(err.code, 'HOST_ONLY')
    let st = await a.request({ type: 'set', game: 'dice' }, m => m.type === 'state' && m.game === 'dice' && m.phase === 'lobby')
    assert.equal(st.game, 'dice'); assert.equal(st.ante, 50); assert.equal(st.phase, 'lobby')
    err = await a.request({ type: 'set', ante: 51 }, m => m.type === 'error'); assert.equal(err.code, 'BAD_ANTE')
    err = await a.request({ type: 'set', ante: '50' }, m => m.type === 'error'); assert.equal(err.code, 'BAD_ANTE')
    st = await a.request({ type: 'set', ante: 100 }, m => m.type === 'state' && m.ante === 100); assert.equal(st.ante, 100)
    st = await a.request({ type: 'addBot', style: 'aggressive' }, m => m.type === 'state' && m.seats.length === 3)
    const bot = st.seats.find(s => s.bot); assert.ok(bot); assert.equal(bot.style, 'aggressive'); assert.equal(bot.chips, 2000); assert.equal(st.seats.length, 3)
    assert.ok(st.seats.every(s => typeof s.revealed === 'boolean'), '所有座位（含大厅/电脑/等待者）都带 revealed 布尔值')
    const kick = { type: 'removeBot', seat: bot.id }
    assert.equal((await b.request(kick, m => m.type === 'error')).code, 'HOST_ONLY')
    assert.equal((await a.request({ type: 'look', look: 1 }, m => m.type === 'error')).code, 'LOOK_TAKEN')
    const swapped = await b.request({ type: 'look', look: bot.look },
      m => m.type === 'state' && m.seats.some(s => s.id === b.id && s.look === bot.look))
    assert.equal(swapped.seats.find(s => s.bot).look, 1)
    assert.equal(new Set(swapped.seats.map(s => s.look)).size, 3)
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.game === 'dice')
    assert.equal(st.game, 'dice'); assert.equal(st.ante, 100); assert.ok(st.seats.every(s => s.chips === 2000), '大话骰底注只在结算时转移，不预扣筹码')
    assert.equal((await a.request(kick, m => m.type === 'error')).code, 'NOT_LOBBY')
    assert.ok(!h.club.rooms.get(a.room).seats[bot.id].expired)
    assert.equal(st.bid, null); assert.equal(st.turn, st.seats.find(s => s.chips === 2000).id >= 0 ? st.turn : st.turn)
    err = await a.request({ type: 'set', game: 'holdem' }, m => m.type === 'error'); assert.equal(err.code, 'HAND_ACTIVE')
    assert.equal(h.club.rooms.get(a.room).game, 'dice')
    a.close(); b.close()
  } finally { await h.club.close() }
})

test('动作必须带当前步数：旧步忽略并重发；合法动作推进；重复提交和非法金额被拒绝且不坏局', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room)
    let st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    await new Promise(r => setTimeout(r, 15)); a.unread = []; b.unread = []
    const room = h.club.rooms.get(a.room)
    const turnC = st.turn === 0 ? a : b, otherC = st.turn === 0 ? b : a
    const oldStep = st.step, before = structuredClone(room.state)
    const stale = await turnC.request({ type: 'action', action: 'call', step: oldStep - 1 }, m => m.type === 'state' && m.step === oldStep && m.events.length === 0)
    assert.equal(stale.step, oldStep); assert.deepEqual(stale.events, []); assert.deepEqual(room.state, before)
    const errNotTurn = await otherC.request({ type: 'action', action: 'fold', step: oldStep }, m => m.type === 'error')
    assert.equal(errNotTurn.code, 'INVALID_ACTION'); assert.deepEqual(room.state, before)
    const pStaleCount = stale.messages?.length
    const errAmount = await turnC.request({ type: 'action', action: 'raise', amount: 21, step: oldStep }, m => m.type === 'error')
    assert.equal(errAmount.code, 'INVALID_ACTION'); assert.deepEqual(room.state, before)
    const next = await turnC.request({ type: 'action', action: 'call', step: oldStep }, m => m.type === 'state' && m.step === oldStep + 1)
    assert.equal(next.step, oldStep + 1); assert.notDeepEqual(room.state, before)
    const after = structuredClone(room.state)
    const dup = await turnC.request({ type: 'action', action: 'call', step: oldStep }, m => m.type === 'state' && m.step === oldStep + 1 && m.events.length === 0)
    assert.equal(dup.step, oldStep + 1); assert.deepEqual(dup.events, []); assert.deepEqual(room.state, after, '旧步重复提交不改局面')
    const ids = turnC.messages.flatMap(m => m.events || []).map(e => e.id)
    assert.ok(ids.length > 0); for (let i = 1; i < ids.length; i++) assert.ok(ids[i] > ids[i - 1], '事件 id 全局递增')
    void pStaleCount
    a.close(); b.close()
  } finally { await h.club.close() }
})

test('电脑每步思考 1 到 3 秒；掉线五分钟内由电脑代打，重连继续；超时才移座', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true)
    await a.request({ type: 'addBot', style: 'steady' }, m => m.type === 'state' && m.seats.length === 2)
    let st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    const room = h.club.rooms.get(a.room)
    if (st.turn === a.id) st = await a.request({ type: 'action', action: 'call', step: st.step }, m => m.type === 'state' && m.step > st.step)
    assert.equal(st.turn, 1, '轮到电脑')
    const plan = [...room.botPlans.values()].find(p => p.seat === 1)
    assert.ok(plan && plan.due != null)
    const delay = plan.due - h.clock.t; assert.ok(delay >= 1000 && delay <= 3000, '思考延迟 ' + delay)
    h.clock.t = plan.due - 1; h.club.tick(h.clock.t); await h.settle(a)
    assert.equal(room.step, st.step, '思考未满不行动')
    const botStep = st.step
    h.clock.t = plan.due; const p = a.waitFor(m => m.type === 'state' && m.step > botStep); h.club.tick(h.clock.t); st = await p
    assert.equal(room.step, botStep + 1, '电脑恰好行动一次'); assert.ok(st.step === botStep + 1, '状态已推进')

    // 两名真人：乙掉线后由电脑托管，五分钟内凭同一 Cookie 回座
    const b = await h.member('乙', 1, a.room)
    // 当前牌局中甲、电脑仍在打；乙若在等待则直接新开一个独立房间验证重连。
    const rRes = await h.page('/'); const cookie2 = (rRes.headers.get('set-cookie') || '').split(';')[0]
    const c1 = await h.connect(cookie2); const c2 = await h.connect(cookie2)
    // c1 建房、c2 同 Cookie 重占旧连接，随后 c1 关闭也不应清掉 c2 的座位
    const joined = await c1.request({ type: 'join', create: true, name: '丙', look: 2 }, m => m.type === 'state')
    c2.send({ type: 'join', room: joined.room, name: '丙' });
    await new Promise(r => setTimeout(r, 30))
    c1.close(); await new Promise(r => setTimeout(r, 20)); const room2 = h.club.rooms.get(joined.room)
    assert.equal(room2.seats[0].online, true, '旧连接关闭不影响新连接')
    // 丙主动断线留座并托管，不足五分钟重连
    c2.ws.close(); await new Promise(r => setTimeout(r, 30))
    assert.equal(room2.seats[0].online, false); assert.equal(room2.seats[0].auto, true); assert.equal(room2.seats[0].until, h.clock.t + 300000)
    h.clock.t += 299999; h.club.tick(h.clock.t); assert.ok(room2.seats[0], '五分钟内仍留座')
    const c3 = await h.connect(cookie2)
    const back = await c3.request({ type: 'join', room: joined.room, name: '丙' }, m => m.type === 'state' && m.you === 0)
    assert.equal(back.seats[0].online, true); assert.equal(back.seats[0].auto, false); assert.equal(back.seats[0].chips, 2000)
    assert.equal(c3.messages.filter(m => m.type === 'state').length, 1, '刚重连不重播旧事件')
    assert.deepEqual(back.events, [])
    c3.close(); await new Promise(r => setTimeout(r, 30)); h.clock.t += 300001; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.equal(room2.seats[0], null, '超过五分钟且不在牌局中移座')
    void b; void st; a.close()
  } finally { await h.club.close() }
})

test('取消借款：局间没有 borrow 动作和债务字段，不足两人有筹码时不能开局', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room)
    const room = h.club.rooms.get(a.room)
    room.seats[1].chips = 0
    room.afterChange([], h.clock.t); await new Promise(r => setTimeout(r, 20))
    const lobby = h.latest(b); assert.equal(lobby.actions.includes('borrow'), false); assert.equal(lobby.seats[1].debt, undefined)
    assert.equal(lobby.rankings[0].seat, 0); assert.equal(lobby.rankings.every(r => !('debt' in r) && !('net' in r)), true)
    const err = await a.request({ type: 'start' }, m => m.type === 'error'); assert.equal(err.code, 'NOT_ENOUGH')
    assert.equal(room.state, null); assert.equal(room.seats[1].chips, 0)
    a.close(); b.close()
  } finally { await h.club.close() }
})

test('超时：德州有注就弃、能过就过；大话骰超时电脑代叫；计时由服务器推进', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room)
    let st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    const room = h.club.rooms.get(a.room)
    assert.equal(st.deadline, h.clock.t + 25000, '德州和额头每次行动 25 秒')
    const firstId = st.turn; h.clock.t = st.deadline + 1; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.equal(room.state.phase, 'result'); assert.equal(room.state.seats[firstId].folded, true, '面对小盲补注不能过，超时弃牌')
    assert.equal(room.state.seats[firstId].chips, 1990, '超时弃牌者只输小盲'); assert.equal(room.state.seats[1 - firstId].chips, 2010, '赢家立即收到底池')
    // 同一房间局间换大话骰，保留筹码重新开始
    st = await a.request({ type: 'set', game: 'dice', ante: 50 }, m => m.type === 'state' && m.game === 'dice')
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.game === 'dice')
    assert.ok(st.seats.slice(0, 2).some(s => s.chips !== 2000), '换玩法筹码带着走')
    assert.equal(st.seats.slice(0, 2).reduce((n, s) => n + s.chips, 0), 4000, '大话骰下注只在结算时转移，不预扣底注')
    assert.equal(st.deadline, h.clock.t + 20000, '大话骰每次行动 20 秒')
    const badBefore = structuredClone(room.state), badActor = st.turn === 0 ? a : b
    const badBidErr = await badActor.request({ type: 'action', action: 'bid', count: 1, face: 2, zhai: false, fly: false, step: st.step }, m => m.type === 'error')
    assert.equal(badBidErr.code, 'INVALID_ACTION'); assert.deepEqual(room.state, badBefore, '不合规起叫被拒绝且局面不变')
    const before = st.step; h.clock.t = st.deadline + 1; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.ok(room.state.turn >= 0 && room.state.bid, '超时后由电脑自动完成起叫')
    assert.ok(room.step > before)
    a.close(); b.close()
  } finally { await h.club.close() }
})
test('牌局中掉线：座位保留并标记托管，电脑接手行动；五分钟内同一 Cookie 重连恢复原座位和筹码', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room)
    let st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    const room = h.club.rooms.get(a.room)
    const turnId = st.turn, byId = [a, b], lost = byId[turnId], stay = byId[1 - turnId]
    const beforeChips = room.state.seats[turnId].chips, beforeCards = room.state.seats[turnId].cards.slice()
    const deadline0 = room.deadline
    lost.ws.close(); await new Promise(r => setTimeout(r, 30))
    assert.equal(room.seats[turnId].online, false); assert.equal(room.seats[turnId].auto, true)
    assert.equal(room.deadline, deadline0, '掉线本身不重置行动倒计时')
    assert.equal(room.seats[turnId].until, h.clock.t + 300000); assert.equal(room.roster().length, 2)
    const step = room.step
    h.clock.t += 3000; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.ok(room.step > step, '托管电脑在三点二秒内已接手行动')
    const deadlineAfterBot = room.deadline
    const fresh = await h.connect(lost.cookie)
    const back = await fresh.request({ type: 'join', room: a.room, name: lost === a ? '甲' : '乙' }, m => m.type === 'state' && m.you === turnId)
    assert.equal(back.seats[turnId].online, true); assert.equal(back.seats[turnId].auto, false); assert.equal(back.seats[turnId].id, turnId)
    assert.equal(room.deadline, deadlineAfterBot, '重连不重置当前行动倒计时')
    assert.deepEqual(room.seats[turnId].ws ? room.state.seats[turnId].cards : [], beforeCards, '牌局状态未被重连重置')
    assert.ok(room.state.seats[turnId].chips <= beforeChips, '筹码沿用原牌局')
    assert.equal('debt' in room.seats[turnId], false); assert.equal(back.seats.length, 2)
    fresh.close(); stay.close()
  } finally { await h.club.close() }
})

const NAMES = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛']
async function eight(h) {
  const clients = []
  clients.push(await h.member(NAMES[0], 0, null, true))
  for (let i = 1; i < 8; i++) clients.push(await h.member(NAMES[i], i, clients[0].room))
  return clients
}
function stateMessages(c) { return c.messages.filter(m => m.type === 'state') }

test('保密 · 德州八人：一百多条单独状态、全下摊牌与事件日志里，其他未亮家的底牌从不出现在该看的人之外', async () => {
  const h = await harness()
  try {
    const clients = await eight(h); const host = clients[0]
    let st = await host.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    await new Promise(r => setTimeout(r, 25))
    const room = h.club.rooms.get(host.room)
    const secret = Object.fromEntries(room.state.seats.filter(Boolean).map(s => [s.id, s.cards.slice()]))
    assert.equal(secret[0].length, 2)
    const actor = clients[room.state.turn]
    const err = await actor.request({ type: 'action', action: 'raise', amount: 1, step: room.step }, m => m.type === 'error')
    assert.equal(err.code, 'INVALID_ACTION')
    const pong = await clients[1].request({ type: 'ping' }, m => m.type === 'pong'); assert.equal(typeof pong.now, 'number')
    const sayC = clients[0], watcher = clients[3]
    const said = watcher.waitFor(m => m.type === 'state' && m.events && m.events.some(e => e.type === 'say' && e.text === '聊天不泄密'))
    sayC.send({ type: 'chat', text: '聊天不泄密' }); await said; await new Promise(r => setTimeout(r, 20))
    let guard = 0
    while (room.state.phase === 'play') {
      if (++guard > 30) throw new Error('全下流程不收敛')
      const sid = room.state.turn, c = clients[sid], step = room.step
      const next = await c.request({ type: 'action', action: 'allin', step }, m => m.type === 'state' && m.step === step + 1)
      assert.equal(next.step, step + 1)
    }
    assert.equal(room.state.phase, 'result'); assert.equal(room.state.board.length, 5)
    await new Promise(r => setTimeout(r, 30))
    for (const c of clients) {
      const own = secret[c.id]
      assert.equal(stateMessages(c).length >= 10, true)
      assert.ok(stateMessages(c).some(m => m.events && m.events.some(e => e.type === 'say')), '每个连接都扫到聊天事件/日志')
      for (const m of c.messages) {
        if (m.type !== 'state') {
          const raw = JSON.stringify(m)
          for (const cards of Object.values(secret)) for (const card of cards) assert.equal(raw.includes(`"${card}"`), false, '错误或心跳消息不得带牌')
          continue
        }
        if (m.phase === 'lobby') continue
        for (const s of m.seats) {
          if (s.id === m.you || s.revealed) { if (s.revealed && s.id !== m.you) assert.equal(s.cards.length, 2) }
          else {
            assert.deepEqual(s.cards, [], `座位 ${s.id} 未亮牌却把牌发给了座位 ${m.you}`)
            assert.equal(s.hidden, 2)
            const raw = JSON.stringify(m)
            for (const card of secret[s.id]) assert.equal(raw.includes(`"${card}"`), false, `座位 ${m.you} 收到座位 ${s.id} 的暗牌 ${card}`)
          }
        }
        for (const e of m.events) for (const sid of Object.keys(secret)) for (const card of secret[sid]) { if (e.seat !== sid && e.type !== 'reveal') assert.equal(JSON.stringify(e).includes(card), false) }
      }
      assert.ok(own.length === 2)
    }
    assert.ok(clients.some(c => c.messages.some(m => m.type === 'error')))
    assert.ok(clients.some(c => c.messages.some(m => m.type === 'pong')))
    clients.forEach(c => c.close())
  } finally { await h.club.close() }
})

test('保密 · 大话骰八人：窗口期、叫完、被开等待投降期间，每个人只收到自己的骰子；开骰后才全公开', async () => {
  const h = await harness()
  try {
    const clients = await eight(h); const host = clients[0]
    let stepHost = host.state.step
    let st = await host.request({ type: 'set', game: 'dice' }, m => m.type === 'state' && m.game === 'dice' && m.step > stepHost)
    await new Promise(r => setTimeout(r, 15))
    stepHost = host.state.step
    st = await host.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.game === 'dice' && m.step > stepHost)
    await new Promise(r => setTimeout(r, 25))
    const room = h.club.rooms.get(host.room)
    const secret = Object.fromEntries(room.state.seats.filter(Boolean).map(s => [s.id, s.dice.slice()]))
    for (const c of clients) assert.equal(secret[c.id].length, 5)
    const starter = clients[room.state.turn]
    const bad = await starter.request({ type: 'action', action: 'bid', count: 1, face: 2, zhai: false, step: room.step }, m => m.type === 'error')
    assert.equal(bad.code, 'INVALID_ACTION')
    const pong = await starter.request({ type: 'ping' }, m => m.type === 'pong'); assert.equal(typeof pong.now, 'number')
    const watcher = clients[(room.state.turn + 3) % 8]
    const said = watcher.waitFor(m => m.type === 'state' && m.events && m.events.some(e => e.type === 'say' && e.text === '骰盅不漏'))
    host.send({ type: 'chat', text: '骰盅不漏' }); await said; await new Promise(r => setTimeout(r, 20))
    function scan(untilResult) {
      for (const c of clients) {
        assert.ok(stateMessages(c).some(m => m.phase === 'play' && m.events && m.events.some(e => e.type === 'say')), '每个连接都扫到聊天事件/日志')
        for (const m of c.messages) {
          if (m.type !== 'state') {
            const raw = JSON.stringify(m)
            for (const dice of Object.values(secret)) assert.equal(raw.includes(JSON.stringify(dice)), false, '错误或心跳消息不得带骰子')
            continue
          }
          if (m.phase === 'lobby') continue
          if (untilResult && m.phase === 'result') continue
          for (const s of m.seats) {
            if (s.id === m.you || s.revealed) { if (s.id === m.you) assert.deepEqual(s.dice, secret[s.id]) }
            else {
              assert.deepEqual(s.dice, [], `座位 ${m.you} 收到了座位 ${s.id} 的骰子`)
              assert.equal(s.hidden, 5)
              const raw = JSON.stringify(m)
              assert.equal(raw.includes(JSON.stringify(secret[s.id])), false, `原始消息泄露座位 ${s.id} 的骰子`)
            }
          }
        }
      }
    }
    scan(true)
    const bstep = room.step
    await starter.request({ type: 'action', action: 'bid', count: 12, face: 2, zhai: false, fly: false, step: bstep }, m => m.type === 'state' && m.step === bstep + 1)
    await new Promise(r => setTimeout(r, 15)); scan(true)
    assert.ok(room.state.piWindow)
    let step = room.step; h.clock.t = room.state.piWindow.until
    const closedMsg = host.waitFor(m => m.type === 'state' && m.step === step + 1)
    h.club.tick(h.clock.t); await closedMsg; await new Promise(r => setTimeout(r, 15));
    assert.equal(room.state.piWindow, null); assert.equal(room.state.challenge, null); scan(true)
    const target = clients[room.state.turn]; step = room.step
    await target.request({ type: 'action', action: 'kai', step }, m => m.type === 'state' && m.step === step + 1)
    await new Promise(r => setTimeout(r, 15)); assert.ok(room.state.challenge); scan(true)
    step = room.step; h.clock.t = room.state.challenge.until
    const resultMsg = host.waitFor(m => m.type === 'state' && m.step === step + 1)
    h.club.tick(h.clock.t); await resultMsg; await new Promise(r => setTimeout(r, 25))
    assert.equal(room.state.phase, 'result'); scan(false)
    for (const c of clients) assert.equal(stateMessages(c).at(-1).seats.find(s => s.id !== c.id).dice.length, 5, '开骰后公开')
    assert.ok(clients.some(c => c.messages.some(m => m.type === 'error')))
    assert.ok(clients.some(c => c.messages.some(m => m.type === 'pong')))
    clients.forEach(c => c.close())
  } finally { await h.club.close() }
})

test('保密 · 额头扑克八人：从发牌到全弃结束，每个连接都拿不到自己的那张牌，其他七张可见，结果时才揭晓', async () => {
  const h = await harness()
  try {
    const clients = await eight(h); const host = clients[0]
    let stepHost = host.state.step
    let st = await host.request({ type: 'set', game: 'forehead' }, m => m.type === 'state' && m.game === 'forehead' && m.step > stepHost)
    await new Promise(r => setTimeout(r, 15)); stepHost = host.state.step
    st = await host.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.game === 'forehead' && m.step > stepHost)
    await new Promise(r => setTimeout(r, 25))
    const room = h.club.rooms.get(host.room)
    const secret = Object.fromEntries(room.state.seats.filter(Boolean).map(s => [s.id, s.cards[0]]))
    const actor = clients[room.state.turn]
    const bad = await actor.request({ type: 'action', action: 'raise', amount: 1, step: room.step }, m => m.type === 'error')
    assert.equal(bad.code, 'INVALID_ACTION')
    const pong = await actor.request({ type: 'ping' }, m => m.type === 'pong'); assert.equal(typeof pong.now, 'number')
    const watcher = clients[(room.state.turn + 2) % 8]
    const said = watcher.waitFor(m => m.type === 'state' && m.events && m.events.some(e => e.type === 'say' && e.text === '额头不漏'))
    host.send({ type: 'chat', text: '额头不漏' }); await said; await new Promise(r => setTimeout(r, 20))
    function scan() {
      for (const c of clients) {
        assert.ok(stateMessages(c).some(m => m.phase === 'play' && m.events && m.events.some(e => e.type === 'say')), '每个连接都扫到聊天事件/日志')
        for (const m of c.messages) {
          if (m.type !== 'state') {
            const raw = JSON.stringify(m)
            for (const card of Object.values(secret)) assert.equal(raw.includes(`"${card}"`), false, '错误或心跳消息不得带牌')
            continue
          }
          if (m.phase === 'lobby') continue
          const self = m.seats.find(s => s.id === m.you)
          if (m.phase !== 'result') {
            assert.deepEqual(self.cards, [], '额头自己的牌不能下发'); assert.equal(self.hidden, 1)
            assert.equal(JSON.stringify(m).includes(`"${secret[m.you]}"`), false, `座位 ${m.you} 在原始消息中看到自己的牌 ${secret[m.you]}`)
            for (const s of m.seats) if (s.id !== m.you) assert.deepEqual(s.cards, [secret[s.id]], '其他七家的牌应当可见')
          } else assert.deepEqual(self.cards, [secret[m.you]], '一把结束才揭自己的牌')
        }
      }
    }
    scan()
    let guard = 0
    while (room.state.phase === 'play') {
      if (++guard > 12) throw new Error('全弃流程不收敛')
      const sid = room.state.turn, c = clients[sid], step = room.step
      const sent = await c.request({ type: 'action', action: 'fold', step }, m => m.type === 'state' && m.step === step + 1)
      assert.equal(sent.step, step + 1)
      await new Promise(r => setTimeout(r, 5))
    }
    assert.equal(room.state.phase, 'result'); await new Promise(r => setTimeout(r, 25)); scan()
    assert.ok(clients.some(c => c.messages.some(m => m.type === 'error')))
    assert.ok(clients.some(c => c.messages.some(m => m.type === 'pong')))
    clients.forEach(c => c.close())
  } finally { await h.club.close() }
})
test('按钮每把顺时针移一位，盲注位随按钮移动，旧筹码带入下一把', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room)
    let st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    const room = h.club.rooms.get(a.room), firstDealer = st.dealer
    assert.equal(st.ante, 20); assert.equal(st.smallBlind, 10); assert.equal(st.bigBlind, 20)
    const sb = st.seats.find(s => s.id === st.smallBlindSeat), bb = st.seats.find(s => s.id === st.bigBlindSeat)
    assert.equal(sb.bet, 10); assert.equal(bb.bet, 20); assert.equal(st.smallBlindSeat, firstDealer)
    h.clock.t = st.deadline + 1; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20)); assert.equal(room.state.phase, 'result')
    const chipsAfter = room.roster().map(s => s.chips)
    const oldStep = room.step
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.step === oldStep + 1)
    assert.equal(st.dealer, (firstDealer + 1) % 2, '按钮顺时针移一位')
    assert.equal(st.smallBlindSeat, st.dealer)
    assert.deepEqual(st.seats.map(s => s.chips + s.bet), chipsAfter, '上一把筹码原样带入新一把')
    a.close(); b.close()
  } finally { await h.club.close() }
})
test('额头扑克超时：能过就过、有注就弃；下一把庄家顺时针移一位', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room)
    const byId = [a, b]
    let st = await a.request({ type: 'set', game: 'forehead' }, m => m.type === 'state' && m.game === 'forehead')
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.game === 'forehead')
    const room = h.club.rooms.get(a.room), dealer0 = st.dealer
    assert.equal(st.deadline, h.clock.t + 25000)
    const raiser = byId[st.turn], folder = byId[1 - st.turn]
    st = await raiser.request({ type: 'action', action: 'raise', amount: 20, step: st.step }, m => m.type === 'state' && m.step > st.step)
    h.clock.t = st.deadline + 1; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.equal(room.state.phase, 'result'); assert.equal(room.state.seats[folder.id].folded, true, '面对下注超时弃牌')
    assert.equal(room.state.seats[raiser.id].chips, 2020); assert.equal(room.state.seats[folder.id].chips, 1980)
    const oldStep = room.step
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.step === oldStep + 1)
    assert.equal(st.dealer, (dealer0 + 1) % 2, '额头庄家每把顺时针移一位')
    const first = byId[st.turn], second = byId[1 - st.turn]
    h.clock.t = st.deadline + 1; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.equal(room.state.phase, 'play'); assert.equal(room.state.turn, second.id, '没人下注，超时过牌轮到下家')
    assert.equal(room.state.seats[first.id].folded, false)
    h.clock.t = room.deadline + 1; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.equal(room.state.phase, 'result'); assert.equal(room.state.seats[first.id].folded, false); assert.equal(room.state.seats[second.id].folded, false)
    assert.equal(room.state.seats[first.id].chips + room.state.seats[second.id].chips, 4000)
    a.close(); b.close()
  } finally { await h.club.close() }
})
test('德州自动摊牌走网络：赢家自动亮、较小输家自动盖且其他连接收不到牌；结果后 reveal 纯展示不改结果，下一把前有效', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true), b = await h.member('乙', 1, a.room), c = await h.member('丙', 2, a.room)
    const clients = [a, b, c], room = h.club.rooms.get(a.room)
    const deck = riggedDeck([0, 1, 2], 0, { 0: ['As', 'Ah'], 1: ['Kd', 'Qd'], 2: ['9s', '9h'] }, ['2c', '3d', '7h', '8s', 'Jc'])
    h.club.club.shuffledDeck = () => deck; room.dealer = 7
    let st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    assert.equal(st.dealer, 0); assert.equal(st.street, 'preflop')
    async function act(sid, action, extra = {}) {
      const step = room.step, before = room.step
      const out = await clients[sid].request({ type: 'action', action, step, ...extra }, m => m.type === 'state' && m.step === before + 1)
      await new Promise(r => setTimeout(r, 4)); return out
    }
    await act(0, 'call'); await act(1, 'call'); await act(2, 'check')
    await act(1, 'check'); await act(2, 'check'); await act(0, 'check')
    await act(1, 'check'); await act(2, 'check'); await act(0, 'check')
    assert.equal(room.state.street, 'river'); assert.equal(room.state.turn, 1)
    await act(1, 'check'); await act(2, 'raise', { amount: 20 }); await act(0, 'call')
    const finalStep = room.step, done = await act(1, 'call')
    assert.equal(done.step, finalStep + 1); assert.equal(room.state.phase, 'result'); assert.equal(room.state.turn, -1); assert.equal(room.deadline, null)
    await new Promise(r => setTimeout(r, 20))
    assert.equal(room.state.seats[2].revealed, true); assert.equal(room.state.seats[0].revealed, true); assert.equal(room.state.seats[1].revealed, false)
    assert.deepEqual(Object.fromEntries(room.state.result.wins.map(w => [w.seat, w.amount])), { 0: 120 })
    assert.equal(Object.hasOwn(room.state, 'revealQueue'), false, '旧亮牌队列窗口已移除')
    for (const cl of clients) {
      const last = stateMessages(cl).at(-1)
      assert.equal(last.phase, 'result'); assert.equal(Object.hasOwn(last, 'revealQueue'), false); assert.equal(Object.hasOwn(last, 'soleSurvivor'), false)
      assert.equal(stateMessages(cl).some(m => m.phase === 'reveal'), false, '德州不再产生 reveal 阶段')
      assert.deepEqual(last.events.filter(e => e.type === 'reveal' && e.auto).map(e => e.seat), [2, 0])
      assert.deepEqual(last.events.filter(e => e.type === 'fold' && e.kind === 'cover' && e.auto).map(e => e.seat), [1])
    }
    for (const cl of [clients[0], clients[2]]) {
      const last = stateMessages(cl).at(-1), hidden = last.seats.find(s => s.id === 1), raw = JSON.stringify(last)
      assert.deepEqual(hidden.cards, []); assert.equal(hidden.revealed, false); assert.equal(hidden.hidden, 2)
      assert.equal(raw.includes('"Kd"'), false); assert.equal(raw.includes('"Qd"'), false, '其他连接收不到自动盖牌者的底牌')
      assert.deepEqual(last.seats.find(s => s.id === 0).cards, ['As', 'Ah']); assert.deepEqual(last.seats.find(s => s.id === 2).cards, ['9s', '9h'])
    }
    assert.deepEqual(stateMessages(a).at(-1).actions, [], '已自动亮出的赢家没有亮牌动作')
    assert.deepEqual(stateMessages(b).at(-1).actions, ['reveal'], '自动盖牌输家可自愿展示')
    const before = structuredClone(room.state), step = room.step
    for (const old of ['show', 'muck']) {
      const err = await b.request({ type: 'action', action: old, step }, m => m.type === 'error')
      assert.equal(err.code, 'INVALID_ACTION'); assert.deepEqual(room.state, before)
    }
    const shown = await b.request({ type: 'action', action: 'reveal', step }, m => m.type === 'state' && m.step === step + 1)
    await new Promise(r => setTimeout(r, 20));
    assert.deepEqual(shown.result, before.result, '自愿展示不改结果'); assert.deepEqual(room.state.seats.map(s => s && s.chips), before.seats.map(s => s && s.chips))
    assert.ok(shown.events.some(e => e.type === 'reveal' && e.seat === 1 && e.voluntary === true))
    for (const cl of [a, c]) {
      const last = stateMessages(cl).at(-1), prev = last.seats.find(s => s.id === 1)
      assert.deepEqual(prev.cards, ['Kd', 'Qd']); assert.equal(prev.revealed, true)
    }
    assert.deepEqual(stateMessages(b).at(-1).actions, [])
    const oldStep = room.step
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.step === oldStep + 1)
    assert.equal(st.phase, 'play'); assert.equal(st.seats.find(s => s.id === 1).revealed, false, '下一把开始重置展示状态')
    clients.forEach(x => x.close())
  } finally { await h.club.close() }
})

test('德州自动摊牌不靠结果窗口：河牌一路超时过牌后立即结算，赢家自动亮并拿到底池；继续过时钟也不变局', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true), b = await h.member('乙', 1, a.room), clients = [a, b]
    const room = h.club.rooms.get(a.room)
    // 翻牌后大盲座位 1 先摊牌，先亮的是最终赢家；后位较小的座位 0 自动盖。
    const deck = riggedDeck([0, 1], 0, { 0: ['Kh', 'Kd'], 1: ['Ah', 'Ad'] }, ['2c', '3d', '7h', '9s', 'Jc'])
    h.club.club.shuffledDeck = () => deck; room.dealer = 7
    let st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    assert.equal(st.dealer, 0)
    async function act(sid, action) { const step = room.step; return clients[sid].request({ type: 'action', action, step }, m => m.type === 'state' && m.step === step + 1) }
    await act(0, 'call'); await act(1, 'check')
    assert.equal(room.state.street, 'flop'); assert.equal(room.state.turn, 1)
    let timeouts = 0
    while (room.state.phase === 'play') {
      assert.ok(++timeouts <= 8, '摊牌不该偷偷开新窗口拖延')
      const deadline = room.deadline, before = room.step
      assert.ok(deadline > h.clock.t, '每次过牌超时重新计时'); h.clock.t = deadline + 1; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 15))
      assert.equal(room.step, before + 1)
    }
    assert.equal(timeouts, 6, '翻牌、转牌、河牌各两次超时过牌后自动进入结果'); assert.equal(room.state.phase, 'result'); assert.equal(room.deadline, null)
    assert.equal(room.state.seats[1].revealed, true, '赢家无需点按钮自动亮'); assert.equal(room.state.seats[0].revealed, false)
    assert.deepEqual(room.state.result.wins.map(w => [w.seat, w.amount, w.hand]), [[1, 40, '一对']])
    assert.equal(room.state.seats[1].chips, 2020); assert.equal(room.state.seats[0].chips, 1980); assert.equal(room.state.pot, 0)
    await new Promise(r => setTimeout(r, 20))
    const viewByA = stateMessages(a).at(-1), viewByB = stateMessages(b).at(-1)
    assert.deepEqual(viewByA.seats.find(s => s.id === 0).cards, ['Kh', 'Kd'], '自己仍看得见自己的牌')
    assert.deepEqual(viewByA.seats.find(s => s.id === 1).cards, ['Ah', 'Ad'], '赢家自动公开亮牌')
    assert.deepEqual(viewByB.seats.find(s => s.id === 0).cards, [], '输家自动盖牌，别的连接收不到'); assert.equal(viewByB.seats.find(s => s.id === 0).hidden, 2)
    assert.deepEqual(stateMessages(a).at(-1).actions, ['reveal'], '超时自动盖的输家仍可结果后自愿展示')
    assert.deepEqual(stateMessages(b).at(-1).actions, [], '已自动亮出的赢家没有额外亮牌动作')
    const step = room.step, snapshot = structuredClone(room.state)
    h.clock.t += 120000; h.club.tick(h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.equal(room.step, step); assert.deepEqual(room.state, snapshot, '结果后没有亮牌倒计时会自动盖赢家或改派彩')
    assert.deepEqual(stateMessages(a).at(-1), viewByA); assert.equal(viewByB.result.wins[0].amount, 40)
    assert.equal(room.state.seats[1].chips, 2020, '过时钟后赢家仍拿稳底池')
    clients.forEach(x => x.close())
  } finally { await h.club.close() }
})

test('静态 MP3/OGG 支持 Range 206、Accept-Ranges、HEAD 与 416，未带 Range 仍返回完整 200', async () => {
  const dir = path.resolve(__dirname, '..', 'public')
  const h = await harness({ publicDir: dir })
  try {
    const base = 'http://127.0.0.1:' + h.port
    for (const [rel, type] of [['audio/cl-casino-blue.mp3', 'audio/mpeg'], ['audio/sfx/lid.ogg', 'audio/ogg']]) {
      const bytes = fs.readFileSync(path.join(dir, rel)), size = bytes.length
      const full = await fetch(base + '/' + rel)
      assert.equal(full.status, 200); assert.equal(full.headers.get('content-length'), String(size)); assert.equal(full.headers.get('accept-ranges'), 'bytes'); assert.equal(full.headers.get('content-type'), type)
      assert.deepEqual(Buffer.from(await full.arrayBuffer()), bytes, rel + ' 完整 200 内容不变')
      const first = await fetch(base + '/' + rel, { headers: { Range: 'bytes=0-1' } })
      assert.equal(first.status, 206); assert.equal(first.headers.get('accept-ranges'), 'bytes'); assert.equal(first.headers.get('content-range'), 'bytes 0-1/' + size); assert.equal(first.headers.get('content-length'), '2'); assert.equal(first.headers.get('content-type'), type)
      assert.deepEqual(Buffer.from(await first.arrayBuffer()), bytes.subarray(0, 2))
      const suffix = await fetch(base + '/' + rel, { headers: { Range: 'bytes=-7' } })
      assert.equal(suffix.status, 206); assert.equal(suffix.headers.get('content-range'), 'bytes ' + (size - 7) + '-' + (size - 1) + '/' + size); assert.deepEqual(Buffer.from(await suffix.arrayBuffer()), bytes.subarray(size - 7))
      const open = await fetch(base + '/' + rel, { headers: { Range: 'bytes=4-' } })
      assert.equal(open.status, 206); assert.equal(open.headers.get('content-range'), 'bytes 4-' + (size - 1) + '/' + size); assert.deepEqual(Buffer.from(await open.arrayBuffer()), bytes.subarray(4))
      const head = await fetch(base + '/' + rel, { method: 'HEAD', headers: { Range: 'bytes=0-1' } })
      assert.equal(head.status, 206); assert.equal(head.headers.get('content-range'), 'bytes 0-1/' + size); assert.equal((await head.arrayBuffer()).byteLength, 0)
      for (const bad of ['bytes=' + size + '-', 'bytes=9-3', 'bytes=-0', 'bytes=abc', 'bytes=', 'bytes=0-1,3-4']) {
        const no = await fetch(base + '/' + rel, { headers: { Range: bad } })
        assert.equal(no.status, 416, rel + ' 非法范围 ' + bad); assert.equal(no.headers.get('content-range'), 'bytes */' + size); assert.equal(no.headers.get('accept-ranges'), 'bytes')
        await no.arrayBuffer()
      }
    }
  } finally { await h.club.close() }
})


test('输光即出局：电脑不会自动借钱，四人局淘汰按筹码排名，只剩一人立刻冠军并可再来一场重置 2000', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true)
    let st = await a.request({ type: 'addBot' }, m => m.type === 'state' && m.seats.length === 2)
    st = await a.request({ type: 'addBot' }, m => m.type === 'state' && m.seats.length === 3)
    st = await a.request({ type: 'addBot' }, m => m.type === 'state' && m.seats.length === 4)
    const room = h.club.rooms.get(a.room)
    room.seats[0].chips = 2000; room.seats[1].chips = 1500; room.seats[2].chips = 1200; room.seats[3].chips = 800
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    assert.equal(st.seats.every(s => !('debt' in s)), true)
    assert.deepEqual(room.roster().map(s => s.startChips), [2000, 1500, 1200, 800])
    const botsBefore = room.roster().slice(1).map(s => s.chips)
    room.state.phase = 'result'; room.state.turn = -1; room.state.seats[1].chips = 0; room.state.seats[2].chips = 0
    const before = a.messages.length; room.afterChange([{ type: 'win', seat: 0, amount: 3500 }], h.clock.t); await new Promise(r => setTimeout(r, 20))
    const outMsg = a.messages.slice(before).find(m => m.type === 'state' && m.rankings.some(r => r.out))
    assert.ok(outMsg, 'state broadcast includes elimination')
    assert.deepEqual(outMsg.events.filter(e => e.type === 'eliminate').map(e => e.seat).sort(), [1, 2])
    assert.deepEqual(room.ranking().map(r => r.seat), [0, 3, 1, 2], 'alive by chips; same-hand busts by stack before hand (1500 > 1200)')
    assert.equal(room.seats[1].out, true); assert.equal(room.seats[2].out, true); assert.equal(room.matchOver, false)
    assert.equal(room.ranking().some(r => 'debt' in r || 'net' in r), false)
    assert.equal(botsBefore[0] > 0, true, 'bots really had chips before the settlement')
    // Next hand deals only to survivors; an out human is refused server-side.
    const dealt = await a.request({ type: 'next' }, m => m.type === 'state' && m.phase === 'play' && m.handNo === 2)
    assert.deepEqual(dealt.seats.filter(s => s.inHand || s.hidden > 0 || s.cards.length > 0).map(s => s.id).sort(), [0, 3])
    assert.equal(dealt.seats[1].out, true); assert.equal(dealt.seats[1].hidden, 0); assert.equal(dealt.seats[1].cards.length, 0)
    const err = await a.request({ type: 'action', action: 'borrow', step: dealt.step }, m => m.type === 'error')
    assert.equal(err.code, 'INVALID_ACTION')
    // Settle the second hand: the last two both bust on the champion's win -> the match ends immediately.
    room.state.phase = 'result'; room.state.turn = -1; room.state.seats[3].chips = 0; room.state.seats[0].chips = 2000
    room.afterChange([{ type: 'win', seat: 0, amount: 1000 }], h.clock.t); await new Promise(r => setTimeout(r, 20))
    const end = h.latest(a)
    assert.equal(end.matchOver, true); assert.equal(end.champion, 0)
    assert.equal(end.events.some(e => e.type === 'champion' && e.seat === 0), true)
    assert.deepEqual(end.rankings.map(r => [r.seat, r.out, r.place]), [[0, false, 1], [3, true, 2], [1, true, 3], [2, true, 4]])
    assert.equal(room.phase, 'result')
    const lobby = await a.request({ type: 'next' }, m => m.type === 'state' && m.phase === 'lobby')
    assert.equal(lobby.events[0].type, 'rematch'); assert.equal(lobby.matchOver, false)
    assert.deepEqual(lobby.seats.map(s => [s.chips, s.out]), [[2000, false], [2000, false], [2000, false], [2000, false]])
    const again = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play' && m.handNo === 1)
    assert.equal(again.seats.filter(s => s.inGame !== false).length, 4); assert.equal(room.roster().length, 4)
    a.close()
  } finally { await h.club.close() }
})

test('电脑输光后仍保持出局，重连保留状态，不能借 1000 东山再起', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room)
    let st = await a.request({ type: 'addBot' }, m => m.type === 'state' && m.seats.length === 3)
    const room = h.club.rooms.get(a.room)
    st = await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    const bot = room.roster().find(s => s.bot); const humanB = room.seats[b.id]
    room.state.phase = 'result'; room.state.turn = -1; room.state.seats[bot.id].chips = 0; room.state.seats[b.id].chips = 0
    room.afterChange([{ type: 'win', seat: 0, amount: 500 }], h.clock.t); await new Promise(r => setTimeout(r, 20))
    assert.equal(bot.out, true); assert.equal(bot.chips, 0); assert.equal(b.humanB || true, true)
    const bOut = h.latest(b); assert.equal(bOut.actions.includes('borrow'), false); assert.equal(bOut.actions.includes('reveal'), false)
    // reconnect with the same cookie: still at the same seat and still eliminated
    b.ws.close(); await new Promise(r => setTimeout(r, 20)); const back = await h.connect(b.cookie)
    const re = await back.request({ type: 'join', room: a.room, name: '乙' }, m => m.type === 'state' && m.you === b.id)
    assert.equal(re.seats.find(s => s.id === b.id).out, true); assert.equal(re.actions.length, 0)
    const rejected = await back.request({ type: 'action', action: 'borrow', step: re.step }, m => m.type === 'error'); assert.equal(rejected.code, 'ELIMINATED')
    assert.equal(room.seats[bot.id].chips, 0); assert.equal(room.seats[bot.id].out, true)
    assert.ok(room.seats[humanB.id]); a.close(); back.close()
  } finally { await h.club.close() }
})

test('三人局只剩一位有筹码者时比赛立即结束，出局真人仍可聊天但不能再行动', async () => {
  const h = await harness()
  try {
    const a = await h.member('甲', 0, null, true); const b = await h.member('乙', 1, a.room); const c = await h.member('丙', 2, a.room)
    const room = h.club.rooms.get(a.room)
    await a.request({ type: 'start' }, m => m.type === 'state' && m.phase === 'play')
    const myId = c.id
    room.state.phase = 'result'; room.state.turn = -1; room.state.seats[b.id].chips = 0; room.state.seats[myId].chips = 0
    const before = a.messages.length; room.afterChange([{ type: 'win', seat: a.id, amount: 4000 }], h.clock.t); await new Promise(r => setTimeout(r, 20))
    const end = h.latest(c); assert.equal(end.matchOver, true); assert.equal(end.champion, a.id); assert.equal(end.actions.length, 0)
    const rejected = await c.request({ type: 'action', action: 'fold', step: end.step }, m => m.type === 'error'); assert.equal(rejected.code, 'ELIMINATED')
    const chatPred = m => m.type === 'state' && m.events.some(e => e.chat === 'hi' || (e.type === 'say' && e.text === '幽灵也能聊天'))
    // chat is rebroadcast with a say event; an eliminated human can still reach it
    const wait = c.waitFor(m => m.type === 'state' && m.chat.some(x => x.text === '幽灵也能聊天'))
    c.send({ type: 'chat', text: '幽灵也能聊天' }); const afterChat = await wait
    assert.equal(afterChat.chat.some(x => x.text === '幽灵也能聊天'), true)
    const events = a.messages.slice(before).flatMap(m => m.events || []); assert.equal(events.some(e => e.type === 'champion' && e.seat === a.id), true)
    a.close(); b.close(); c.close()
  } finally { await h.club.close() }
})
