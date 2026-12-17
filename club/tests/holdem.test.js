'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const H = require('../rules/holdem')
const { makeDeck } = require('../rules/cards')

function rigged(ids, button, holes, board = []) {
  const order = []
  for (let d = 1; d <= 8; d++) { const sid = (button + d) % 8; if (ids.includes(sid)) order.push(sid) }
  const prefix = []
  for (let round = 0; round < 2; round++) for (const sid of order) prefix.push(holes[sid][round])
  prefix.push(...board)
  assert.equal(new Set(prefix).size, prefix.length, '测试牌不能重复')
  assert.ok(prefix.length <= 52)
  const rest = makeDeck().filter(c => !prefix.includes(c))
  return [...prefix, ...rest]
}
function table(stacks, opts = {}) {
  const ids = stacks.map((_, i) => opts.ids ? opts.ids[i] : i)
  const players = stacks.map((chips, i) => ({ id: ids[i], chips }))
  const button = opts.button ?? ids[0]
  const full = makeDeck()
  const holes = {}
  ids.forEach((id, i) => { holes[id] = [full[i * 2], full[i * 2 + 1]] })
  const deck = opts.deck || rigged(ids, button, holes)
  return H.start({ players, button, deck, sb: opts.sb ?? 10, bb: opts.bb ?? 20, handNo: 1 })
}
function play(state, seat, action, amount) {
  const move = { seat, action }; if (amount !== undefined) move.amount = amount
  const r = H.act(state, move)
  assert.equal(r.ok, true, '期望合法: ' + JSON.stringify(move) + ' ' + r.error)
  return r
}

test('两人局：按钮下小盲并翻牌前先行动，翻牌后大盲先行动', () => {
  const deck = rigged([0, 1], 0, { 0: ['Ah', 'Ad'], 1: ['Kh', 'Kd'] }, ['2c', '3d', '4h', '7s', '9c'])
  let s = table([1000, 1000], { button: 0, deck }).state
  assert.equal(s.smallBlindSeat, 0); assert.equal(s.bigBlindSeat, 1)
  assert.equal(s.seats[0].bet, 10); assert.equal(s.seats[1].bet, 20); assert.equal(s.turn, 0)
  s = play(s, 0, 'call').state; assert.equal(s.turn, 1, '大盲仍有最后加注/过牌权')
  s = play(s, 1, 'check').state
  assert.equal(s.street, 'flop'); assert.equal(s.board.length, 3); assert.equal(s.turn, 1, '两人翻牌后按钮后行动')
  s = play(s, 1, 'check').state; assert.equal(s.turn, 0)
  const other = table([1000, 1000], { button: 1, deck: makeDeck() }).state
  assert.equal(other.smallBlindSeat, 1); assert.equal(other.turn, 1)
})

test('三人以上：翻牌前大盲左边先行动，翻牌后按钮左边第一个未弃者先行动，大盲有最后加注权', () => {
  let s = table([1000, 1000, 1000]).state
  assert.equal(s.smallBlindSeat, 1); assert.equal(s.bigBlindSeat, 2); assert.equal(s.turn, 0)
  s = play(s, 0, 'call').state; assert.equal(s.turn, 1)
  s = play(s, 1, 'call').state; assert.equal(s.turn, 2, '大盲还没行动，不能直接发翻牌')
  const view = H.observe(s, 2); assert.deepEqual(view.actions, ['fold', 'check', 'raise', 'allin'])
  s = play(s, 2, 'check').state
  assert.equal(s.street, 'flop'); assert.equal(s.turn, 1, '翻牌后从按钮左边开始')
  let t = table([1000, 1000, 1000]).state
  t = play(t, 0, 'call').state; t = play(t, 1, 'call').state; t = play(t, 2, 'raise', 60).state
  assert.equal(t.turn, 0); assert.ok(H.observe(t, 0).actions.includes('raise'), '大盲加注后可再加注')
})

test('不合法金额、错误轮次、有注时过牌都拒绝且不改原状态', () => {
  const s0 = table([1000, 1000, 1000]).state
  const before = structuredClone(s0)
  assert.equal(H.act(s0, { seat: 1, action: 'fold' }).ok, false)
  assert.equal(H.act(s0, { seat: 0, action: 'check' }).ok, false)
  assert.equal(H.act(s0, { seat: 0, action: 'call', amount: 9999 }).ok, true, '跟注忽略多余金额字段')
  assert.equal(H.act(s0, { seat: 0, action: 'raise', amount: 30 }).ok, false)
  assert.equal(H.act(s0, { seat: 0, action: 'raise', amount: 20000 }).ok, false)
  assert.equal(H.act(s0, { seat: 0, action: 'raise', amount: '40' }).ok, false)
  assert.equal(H.act(s0, { seat: 0, action: 'raise', amount: 40.5 }).ok, false)
  assert.equal(H.act(s0, { seat: 0, action: 'allin', amount: 1 }).ok, true, '全下由服务器按筹码计算')
  assert.deepEqual(s0, before, '规则函数不修改传入状态')
  const r = play(s0, 0, 'call')
  assert.equal(H.act(r.state, { seat: 0, action: 'call' }).ok, false)
  assert.equal(r.state.turn, 1)
})

test('不足额全下不重开加注：已行动者只能跟或弃，加注与再全下均被拒绝', () => {
  let s = table([1000, 1000, 80]).state
  assert.equal(s.turn, 0)
  s = play(s, 0, 'raise', 60).state; s = play(s, 1, 'call').state
  assert.equal(s.turn, 2)
  s = play(s, 2, 'allin').state
  assert.equal(s.seats[2].allin, true); assert.equal(s.seats[2].bet, 80); assert.equal(s.currentBet, 80)
  assert.equal(s.raiseVersion, 1, '不足额全下不增加完整加注版本')
  assert.equal(s.turn, 0)
  assert.deepEqual(H.observe(s, 0).actions, ['fold', 'call'])
  assert.equal(H.act(s, { seat: 0, action: 'raise', amount: 120 }).ok, false)
  assert.equal(H.act(s, { seat: 0, action: 'allin' }).ok, false)
  s = play(s, 0, 'call').state; assert.equal(s.turn, 1)
  assert.deepEqual(H.observe(s, 1).actions, ['fold', 'call'])
  assert.equal(H.act(s, { seat: 1, action: 'raise', amount: 120 }).ok, false)
  s = play(s, 1, 'call').state
  assert.equal(s.street, 'flop'); assert.equal(s.turn, 1); assert.equal(s.pot, 240)
})

test('短全下后尚未行动的人仍可完成完整加注', () => {
  let s = table([1000, 1000, 80, 1000]).state
  assert.equal(s.turn, 3)
  s = play(s, 3, 'call').state; s = play(s, 0, 'raise', 60).state; s = play(s, 1, 'call').state
  s = play(s, 2, 'allin').state
  assert.equal(s.turn, 3); assert.equal(s.currentBet, 80)
  assert.ok(H.observe(s, 3).actions.includes('raise'))
  s = play(s, 3, 'raise', 120).state
  assert.equal(s.currentBet, 120); assert.equal(s.lastRaiseSize, 40)
})

test('多人全下：按不同筹码构造主池和两层边池，各池分别比牌发钱', () => {
  const ids = [0, 1, 2, 3]
  const holes = { 0: ['Ah', 'Ad'], 1: ['Kh', 'Ks'], 2: ['Qh', 'Qs'], 3: ['Jh', 'Js'] }
  const deck = rigged(ids, 0, holes, ['2c', '3d', '7h', '4s', '9c'])
  let s = table([100, 200, 300, 500], { deck }).state
  assert.equal(s.turn, 3)
  s = play(s, 3, 'allin').state; s = play(s, 0, 'allin').state; s = play(s, 1, 'allin').state
  s = play(s, 2, 'allin').state
  assert.equal(s.phase, 'result'); assert.equal(s.board.length, 5)
  assert.deepEqual(s.pots, [
    { amount: 400, seats: [0, 1, 2, 3] },
    { amount: 300, seats: [1, 2, 3] },
    { amount: 200, seats: [2, 3] },
  ])
  assert.deepEqual(s.seats.slice(0, 4).map(x => x.chips), [400, 300, 200, 200])
  assert.equal(s.seats.slice(0, 4).reduce((n, x) => n + x.chips, 0), 1100)
  const wins = Object.fromEntries(s.result.wins.map(w => [w.seat, w.amount]))
  assert.deepEqual(wins, { 0: 400, 1: 300, 2: 200 })
  assert.ok(s.result.wins.every(w => w.hand === '一对'))
})

test('短全下者成为唯一未弃者：其他两人投入的边池全部归他，筹码总数不丢失', () => {
  const ids = [0, 1, 2]
  const deck = rigged(ids, 0, { 0: ['Ah', 'Ad'], 1: ['Kh', 'Kd'], 2: ['Qc', 'Jc'] }, ['2c', '3d', '7h', '9s', '4c'])
  let s = table([1000, 1000, 20], { deck }).state
  s = play(s, 0, 'raise', 100).state; s = play(s, 1, 'call').state
  assert.equal(s.street, 'flop'); assert.equal(s.seats[2].allin, true)
  const firstFold = play(s, 1, 'fold'); s = firstFold.state
  const secondFold = play(s, 0, 'fold'); s = secondFold.state
  assert.equal(s.phase, 'result')
  assert.deepEqual(s.pots, [{ amount: 60, seats: [2] }, { amount: 160, seats: [2] }])
  assert.deepEqual(s.seats.slice(0, 3).map(x => x.chips), [900, 900, 220])
  assert.equal(s.seats.slice(0, 3).reduce((n, x) => n + x.chips, 0), 2020)
  assert.deepEqual(s.result.wins.map(w => [w.seat, w.amount]), [[2, 220]])
})


test('平分与零头：河牌无下注从按钮左边自动亮；平手都亮，零头给按钮左边最近的赢家', () => {
  const ids = [0, 1, 2]
  const holes = { 0: ['6h', '7h'], 1: ['2c', '3c'], 2: ['4d', '5d'] }
  const deck = rigged(ids, 0, holes, ['As', 'Ks', 'Qs', 'Js', 'Ts'])
  let s = table([100, 100, 100], { deck, sb: 1, bb: 2 }).state
  s = play(s, 0, 'call').state; s = play(s, 1, 'fold').state; s = play(s, 2, 'check').state
  for (let i = 0; i < 5; i++) s = play(s, s.turn, 'check').state
  const final = play(s, s.turn, 'check'); s = final.state
  assert.equal(s.phase, 'result'); assert.equal(s.pot, 0)
  assert.deepEqual(final.events.filter(e => e.type === 'reveal').map(e => e.seat), [2, 0], '无河牌下注从按钮左边开始，平手两人都亮')
  assert.equal(final.events.some(e => e.type === 'fold' && e.kind === 'cover'), false)
  assert.deepEqual(s.pots, [{ amount: 5, seats: [0, 2] }])
  assert.deepEqual(s.seats.slice(0, 3).map(x => x.chips), [100, 99, 101], '零头 1 给按钮左边的座位 2')
  assert.deepEqual(Object.fromEntries(s.result.wins.map(w => [w.seat, w.amount])), { 0: 2, 2: 3 })
  assert.equal(s.seats[0].revealed, true); assert.equal(s.seats[2].revealed, true); assert.equal(s.seats[1].revealed, false)
})

test('全下后没有后续行动：直接全部亮牌并发完公共牌', () => {
  const deck = rigged([0, 1], 0, { 0: ['Ah', 'Ad'], 1: ['Kh', 'Kd'] }, ['2c', '3d', '7h', '9s', 'Jc'])
  let s = table([100, 100], { deck }).state
  const first = play(s, 0, 'allin'); assert.ok(first.events.some(e => e.type === 'bet' && e.kind === 'allin'))
  const r = play(first.state, 1, 'call'); s = r.state
  assert.equal(s.phase, 'result'); assert.equal(s.pot, 0, '直接摊牌后内部底池也必须清零'); assert.equal(s.board.length, 5)
  for (const sid of [0, 1]) { const v = H.observe(s, sid); assert.equal(v.seats[sid].cards.length, 2); assert.equal(v.seats[sid].hidden, 0); assert.equal(v.seats[sid].revealed, true) }
  assert.equal(H.observe(s, 0).seats[1].cards.length, 2, '全下亮牌对所有人公开')
  assert.deepEqual(s.result.wins.map(w => [w.seat, w.amount, w.hand]), [[0, 200, '一对']])
  assert.equal(s.seats[0].chips, 200)
})

test('只剩一人未弃直接赢且不亮牌；结果出来后可自愿亮给大家看，纯展示不改结果', () => {
  let s = table([1000, 1000, 1000]).state
  s = play(s, 0, 'fold').state; const r = play(s, 1, 'fold'); s = r.state
  assert.equal(s.phase, 'result'); assert.ok(!r.events.some(e => e.type === 'reveal'))
  let v = H.observe(s, 2)
  assert.deepEqual(v.actions, ['reveal']); assert.equal(v.seats[2].cards.length, 2); assert.equal(v.seats[2].hidden, 0); assert.equal(v.seats[2].revealed, false)
  assert.equal(v.seats[2].chips, 1010)
  assert.equal(H.observe(s, 0).seats[2].cards.length, 0, '未选择亮牌前别人看不到')
  assert.equal(H.act(s, { seat: 2, action: 'show' }).ok, false, '旧 show 动作已移除')
  assert.equal(H.act(s, { seat: 2, action: 'muck' }).ok, false, '旧 muck 动作已移除')
  const before = structuredClone(s.result)
  const shown = H.act(s, { seat: 2, action: 'reveal' })
  assert.equal(shown.ok, true); assert.ok(shown.events.some(e => e.type === 'reveal' && e.seat === 2 && e.voluntary === true))
  v = H.observe(shown.state, 0)
  assert.equal(v.seats[2].cards.length, 2); assert.equal(v.seats[2].hidden, 0); assert.equal(v.seats[2].revealed, true)
  assert.deepEqual(shown.state.result, before, '自愿亮牌不改变任何结果'); assert.deepEqual(shown.state.seats.map(x => x && x.chips), s.seats.map(x => x && x.chips))
  assert.deepEqual(H.observe(shown.state, 2).actions, [])
  assert.equal(H.act(shown.state, { seat: 2, action: 'reveal' }).ok, false, '已经亮过不能重复展示')
  assert.equal(H.observe(shown.state, 0).actions.includes('muck'), false)
})

test('河牌有下注：从最后下注者开始自动亮；后位更大或相同自动亮，较小自动盖，赢家必亮', () => {
  const ids = [0, 1, 2]
  const holes = { 0: ['As', 'Ah'], 1: ['Kd', 'Qd'], 2: ['9s', '9h'] }
  const deck = rigged(ids, 0, holes, ['2c', '3d', '7h', '8s', 'Jc'])
  let s = table([1000, 1000, 1000], { deck }).state
  // 翻牌前与翻牌、转牌全过牌到河牌；河牌座位 2 下注，座位 0、1 跟注，最后下注/加注者是座位 2。
  for (let i = 0; i < 9; i++) s = play(s, s.turn, i < 2 ? 'call' : 'check').state
  assert.equal(s.street, 'river'); assert.equal(s.turn, 1)
  s = play(s, s.turn, 'check').state
  s = play(s, 2, 'raise', 20).state; s = play(s, 0, 'call').state
  const r = play(s, 1, 'call'); s = r.state
  assert.equal(s.phase, 'result'); assert.equal(s.turn, -1)
  assert.deepEqual(r.events.filter(e => e.type === 'reveal').map(e => e.seat), [2, 0], '最后下注者先亮，更大的座位 0 自动亮')
  assert.deepEqual(r.events.filter(e => e.type === 'fold' && e.kind === 'cover').map(e => e.seat), [1], '更小的座位 1 自动盖')
  assert.equal(s.seats[2].revealed, true, '先亮者即使最终输也亮过'); assert.equal(s.seats[0].revealed, true, '赢家自动亮'); assert.equal(s.seats[1].revealed, false)
  assert.equal(H.observe(s, 0).seats[1].cards.length, 0); assert.equal(H.observe(s, 0).seats[1].hidden, 2, '自动盖牌后别人收不到他的牌')
  assert.equal(H.observe(s, 0).seats[2].cards.length, 2, '先亮者的牌公开')
  assert.deepEqual(s.result.wins.map(w => [w.seat, w.amount, w.hand]), [[0, 120, '一对']])
  assert.deepEqual(H.observe(s, 0).actions, [])
  assert.deepEqual(H.observe(s, 1).actions, ['reveal'], '输家可自愿亮给大家看')
  assert.equal(H.observe(s, 1).actions.includes('muck'), false)
})

test('河牌无人下注：从按钮左边自动开始，先亮输家仍亮，后位赢家更大自动亮；无人可手动选亮或盖', () => {
  const deck = rigged([0, 1], 0, { 0: ['Ah', 'Ad'], 1: ['Kh', 'Kd'] }, ['2c', '3d', '7h', '9s', 'Jc'])
  let s = table([1000, 1000], { deck }).state
  s = play(s, 0, 'call').state
  for (let i = 0; i < 6; i++) s = play(s, s.turn, 'check').state
  const last = s.turn
  const r = play(s, last, 'check'); s = r.state
  assert.equal(s.phase, 'result'); assert.equal(s.turn, -1)
  assert.deepEqual(r.events.filter(e => e.type === 'reveal').map(e => e.seat), [1, 0], '按钮左边座位 1 先亮，座位 0 更大也亮')
  assert.equal(s.seats[1].revealed, true); assert.equal(s.seats[0].revealed, true)
  assert.deepEqual(s.result.wins.map(w => w.seat), [0])
  assert.equal(H.observe(s, 1).actions.includes('show'), false); assert.equal(H.observe(s, 1).actions.includes('muck'), false)
})

test('边池各自赢家都自动亮：主池短全下赢家更强已亮，边池赢家虽总牌力较小仍自动亮', () => {
  const ids = [0, 1, 2]
  const holes = { 0: ['Qs', 'Qh'], 1: ['Ks', 'Kh'], 2: ['As', 'Ah'] }
  const deck = rigged(ids, 0, holes, ['2c', '3d', '7h', '9s', 'Jc'])
  let s = table([1000, 1000, 100], { deck }).state
  s = play(s, 0, 'raise', 200).state; s = play(s, 1, 'call').state; s = play(s, 2, 'allin').state
  assert.equal(s.seats[2].allin, true); assert.equal(s.street, 'flop')
  for (let i = 0; i < 6; i++) s = play(s, s.turn, 'check').state
  assert.equal(s.phase, 'result'); assert.equal(s.turn, -1)
  assert.deepEqual(s.pots, [{ amount: 300, seats: [0, 1, 2] }, { amount: 200, seats: [0, 1] }])
  assert.equal(s.seats[1].revealed, true, '边池赢家亮'); assert.equal(s.seats[2].revealed, true, '主池赢家亮'); assert.equal(s.seats[0].revealed, false, '两个池都输的自动盖')
  assert.equal(H.observe(s, 2).seats[0].cards.length, 0); assert.equal(H.observe(s, 1).seats[0].cards.length, 0)
  assert.deepEqual(H.observe(s, 0).seats[1].cards, ['Ks', 'Kh'], '边池赢家亮给所有人'); assert.deepEqual(H.observe(s, 0).seats[2].cards, ['As', 'Ah'], '主池赢家亮给所有人')
  assert.deepEqual(Object.fromEntries(s.result.wins.map(w => [w.seat, w.amount])), { 1: 200, 2: 300 })
  assert.ok(s.result.wins.every(w => w.hand === '一对'), '边池和主池赢家都有牌型，单人合格边池不丢牌型')
  assert.deepEqual(H.observe(s, 0).actions, ['reveal'])
  const display = H.act(s, { seat: 0, action: 'reveal' }); assert.equal(display.ok, true)
  assert.equal(H.observe(display.state, 2).seats[0].cards.length, 2, '结果后自愿展示才公开')
  assert.deepEqual(display.state.result, s.result); assert.deepEqual(display.state.seats.map(x => x && x.chips), s.seats.map(x => x && x.chips))
  assert.equal(H.observe(display.state, 0).actions.length, 0)
})

test('无人跟的多余全下退回：底池只留被跟的部分', () => {
  const deck = rigged([0, 1], 0, { 0: ['Ah', 'Ad'], 1: ['Kh', 'Kd'] }, ['2c', '3d', '4h', '7s', '9c'])
  let s = table([500, 100], { deck }).state
  s = play(s, 0, 'allin').state; const final = play(s, 1, 'call')
  s = final.state
  assert.ok(final.events.some(e => e.type === 'bet' && e.kind === 'refund' && e.seat === 0 && e.amount === 400))
  assert.deepEqual(s.pots, [{ amount: 200, seats: [0, 1] }])
  assert.equal(s.pot, 0)
  assert.equal(s.seats[0].chips, 600); assert.equal(s.seats[1].chips, 0)
})

test('河牌全下且被跟：没有后续行动也直接全部亮牌结算', () => {
  const deck = rigged([0, 1], 0, { 0: ['Ah', 'Ad'], 1: ['Kh', 'Kd'] }, ['2c', '3d', '7h', '9s', 'Jc'])
  let s = table([1000, 1000], { deck }).state
  s = play(s, 0, 'call').state; s = play(s, 1, 'check').state
  s = play(s, 1, 'check').state; s = play(s, 0, 'check').state
  s = play(s, 1, 'check').state; s = play(s, 0, 'check').state
  s = play(s, 1, 'allin').state; const r = play(s, 0, 'call'); s = r.state
  assert.equal(s.street, 'river'); assert.equal(s.phase, 'result')
  assert.equal(r.events.some(e => e.type === 'fold' && e.kind === 'cover'), false)
  for (const sid of [0, 1]) { assert.equal(s.seats[sid].revealed, true); assert.equal(s.seats[sid].allin, true) }
  assert.deepEqual(s.result.wins.map(w => [w.seat, w.hand]), [[0, '一对']])
  assert.equal(s.seats[0].chips, 2000); assert.equal(s.seats[1].chips, 0)
})

test('四条街公共牌数量正确，七张选五自动结算且赢家自动亮牌', () => {
  const deck = rigged([0, 1], 0, { 0: ['As', 'Ks'], 1: ['2c', '3c'] }, ['Qs', 'Js', 'Ts', '4d', '5h'])
  let s = table([1000, 1000], { deck }).state
  assert.equal(s.board.length, 0); s = play(s, 0, 'call').state; s = play(s, 1, 'check').state; assert.equal(s.board.length, 3)
  s = play(s, 1, 'check').state; s = play(s, 0, 'check').state; assert.equal(s.board.length, 4)
  s = play(s, 1, 'check').state; s = play(s, 0, 'check').state; assert.equal(s.board.length, 5)
  s = play(s, 1, 'check').state; s = play(s, 0, 'check').state
  assert.equal(s.phase, 'result'); assert.equal(s.seats[0].revealed, true); assert.equal(s.result.wins[0].hand, '同花顺'); assert.equal(s.result.wins[0].amount, 40)
  assert.equal(s.seats[0].chips + s.seats[1].chips, 2000)
})
