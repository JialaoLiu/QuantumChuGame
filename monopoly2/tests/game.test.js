import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, bag, choices, shanghaiEvents } from '../game.js'
import { MODES } from '../board.js'

function game(mode = 'std', n = 5) {
  return new Game(mode, [...'ABCDEFGH'].slice(0, n), {
    rate: 1,
    online: () => true,
    bot: () => false,
    publish: () => {},
  })
}
test('Shanghai has four through junctions, six shared lots and two spurs', () => {
  const g = game(),
    m = MODES.std
  assert.equal(new Set(m.cells.map(String)).size, 83)
  assert.equal(m.data.filter((t) => t[0] === 'prop').length, 40)
  assert.equal(new Set(g.lots.filter((t) => t.type === 'big').map((t) => g.lot(t.i))).size, 6)
  assert.equal(m.cells.filter((_, i) => m.next(i).length === 3).length, 4)
  for (const [i, adj] of m.links.entries()) for (const j of adj) assert.ok(m.links[j].includes(i))
  const reached = new Set([11])
  for (const i of reached) for (const j of m.next(i)) reached.add(j)
  assert.equal(reached.size, 77)
  for (const path of g.paths(g.players[0], 12)) {
    assert.equal(path.length, 12)
    assert.ok(!path.slice(0,-1).includes(0) && !path.includes(60))
    for (let i = 2; i < 12; i++) assert.notEqual(path[i], path[i - 2])
  }
  for (let i = 0; i < 40; i++) assert.deepEqual(MODES.fast.next(i), [(i + 1) % 40])
})
test('street sums stop at gaps and the index scales prices separately', () => {
  const g = game()
  g.round = 55
  const [a, b, c] = g.lots.slice(12, 15)
  a.owner = c.owner = 0
  assert.equal(g.price(a), 5760)
  assert.equal(g.rent(a), 7200)
  b.owner = 0
  b.level = 1
  assert.equal(g.rent(c), 28800)
  assert.equal(g.rent(b), 28800)
  assert.equal(g.cost(a), 1600)
})
test('hotel and business rents share one title across both cells', async () => {
  const g = game(),
    [p, q] = g.players
  const t = g.lot(3)
  assert.equal(t, g.lot(4))
  t.owner = 0
  g.show = async () => {}
  g.choose = async () => '大饭店'
  p.pos = 4
  await g.land(p, 1)
  assert.equal(g.rent(t), 5760)
  q.pos = 3
  await g.land(q, 1)
  assert.equal(q.skip,1)
  assert.equal(q.cash, g.m.cash - 5760)
  t.building = '商业中心'
  assert.equal(g.rent(t), 3600)
  assert.deepEqual(g.snapshot().lots[3], g.snapshot().lots[4])
  assert.equal(g.mine(p).length, 1)
})
function script(g, ...answers) {
  g.show = async (kind, text, ms, data, d) => {
    if (!d) return
    const v = answers.length ? answers.shift() : d.auto
    assert.ok(
      d.options.some((o) => o[1] === v),
      text,
    )
    return v
  }
}
for (const mode of ['fast', 'std']) {
  test(mode + ' opening, timeout, takeover and same-day takeover cost', async () => {
    const g = game(mode),
      [p, q] = g.players,
      t = g.lots.find((t) => t.type === 'prop')
    assert.ok(g.players.every((x) => x.items.length === 0))
    script(g)
    const before = p.items.slice()
    await g.roll(p)
    assert.deepEqual(p.items, before)
    await g.property(p, t, 1)
    assert.equal(t.owner, -1)
    script(g, 1, 1)
    const initial = p.cash
    await g.property(p, t, 1)
    await g.property(p, t, 1)
    const total = 2 * (initial - p.cash)
    await g.property(p, t, 1)
    assert.equal(t.level, 1)
    q.items = ['coup']
    q.cash = total - 1
    await g.property(q, t, 1)
    assert.equal(t.owner, 0)
    q.cash = total
    const old = p.cash
    script(g, 1)
    await g.property(q, t, 1)
    assert.deepEqual([t.owner, t.level, p.cash - old, q.cash, q.items.length], [1, 1, total, 0, 0])
    p.items = ['monster']
    script(g, 'monster', t.i)
    await g.roll(p)
    assert.deepEqual([t.owner, t.level, t.costs.length], [1, 0, 1])
  })
  test(mode + ' alliance, reaction, cash and movement cards', async () => {
    const g = game(mode),
      [p, q] = g.players
    p.items = ['ally', 'frame', 'equal']
    q.items = ['redirect', 'pardon', 'revenge']
    script(g, 'ally', 1, 'frame', 1, 0, 'pardon', 'revenge', 'equal', 1)
    await g.roll(p)
    assert.ok(g.allied(p, q))
    await g.roll(p)
    assert.ok(!g.allied(p, q))
    assert.equal(p.skip, 2)
    await g.penalty(q, p)
    assert.ok(!q.skip)
    await g.penalty(q, p)
    assert.equal(p.skip, 4)
    assert.equal(q.skip, 2)
    q.cash = 1000
    await g.roll(p)
    assert.equal(p.cash, q.cash)
    p.items = ['remote', 'remote', 'reverse']
    script(g, 'remote', 1, 'remote', 12, 'reverse')
    assert.deepEqual(await g.roll(p), [1, 0])
    assert.deepEqual(await g.roll(p), [12, 0])
    const from = p.from
    await g.roll(p)
    assert.equal(g.paths(p, 1)[0][0], from)
    if(g.std)Object.assign(q,{pos:11,from:10})
    p.items = ['block', 'slow', 'steal']
    q.items = ['free']
    script(g, 'block', 1, ...(mode === 'std' ? [51] : []), 'slow', 1, 'steal', 1, 'roll')
    for (let i = 0; i < 3; i++) await g.roll(p)
    assert.equal(q.slow, 2)
    assert.ok(Number.isInteger(q.block))
    assert.deepEqual(p.items, ['free'])
    await g.roll(p)
    assert.deepEqual(p.items, ['free'])
  })
}
test('one answer per decision, on the active seat, from the allowed list', async () => {
  const g = game()
  const pending = g.choose(
    '买地',
    [
      ['放弃', 0],
      ['买', 1],
    ],
    0,
  )
  assert.equal(g.answer(1, g.phase.id, 0), false)
  assert.equal(g.answer(0, g.phase.id, 999), false)
  assert.equal(g.answer(0, g.phase.id + 1, 0), false)
  assert.equal(g.answer(0, g.phase.id, 1), true)
  assert.equal(g.answer(0, g.phase.id, 0), false)
  assert.equal(await pending, 1)
})
test('timeout uses server fallback and rejects late responses', async () => {
  const g = game()
  assert.equal(await g.show('ask', 'test', 15, {}, { options: [['roll', 1]], auto: 1 }), 1)
  assert.equal(g.answer(0, g.phase.id, 1), false)
})
test('rent, improvements, forced sale, solvency and bankruptcy', async () => {
  const g = game(),
    [p, q] = g.players,
    t = g.lots[12]
  g.show = async () => {}
  g.choose = async () => 1
  p.pos = 12
  p.cash = 20000
  await g.land(p, 2)
  assert.equal(t.owner, 0)
  assert.equal(p.cash, 16400)
  await g.land(p, 2)
  assert.equal(t.level, 1)
  assert.equal(g.rent(t), 3600)
  await g.charge(p, 15900, q)
  assert.equal(t.level, 0)
  assert.equal(t.owner, 0)
  assert.equal(p.cash, 0)
  g.choose=async()=>0
  await g.charge(p, 2000, q)
  assert.equal(t.owner, -1)
  assert.equal(p.out, g.round)
  assert.equal(q.cash, g.m.cash+17700)
})
test('everyone starts equal, and prices climb along the route', () => {
  for (const mode of ['fast', 'std'])
    for (let n = 2; n <= 8; n++) {
      const g = game(mode, n)
      assert.ok(g.lots.every((t) => t.owner === -1 && t.level === 0))
      assert.equal(new Set(g.players.map((p) => p.cash)).size, 1)
      assert.equal(g.mult, 1)
    }
  const climbs = (lots) => {
    const p = lots.filter((t) => t.type === 'prop').map((t) => t.price)
    assert.deepEqual(
      p,
      [...p].sort((a, b) => a - b),
    )
  }
  climbs(game('fast').lots)
})
test('pause freezes a question and resume gives the time back', async () => {
  const g = game()
  g.io.rate = 40
  const answer = g.show(
    'ask',
    'q',
    12000,
    {},
    {
      options: [
        ['x', 1],
        ['y', 2],
      ],
      auto: 1,
    },
  )
  g.pause()
  assert.equal(g.answer(0, g.phase.id, 2), false)
  await new Promise((ok) => setTimeout(ok, 450))
  assert.ok(g.pending)
  g.resume()
  assert.equal(g.answer(0, g.phase.id, 2), true)
  assert.equal(await answer, 2)
  g.pause()
  let shown = false
  const next = g.show('result', 'r', 40).then(() => (shown = true))
  await new Promise((ok) => setTimeout(ok, 60))
  assert.equal(shown, false)
  g.resume()
  await next
})
test('quoted rent matches the rent after buying and building', () => {
  const g = game(),
    p = g.players[0]
  for (const t of g.lots.filter((t) => t.price)) {
    const quote = g.rent(t, 1, p.i)
    t.owner = p.i
    assert.equal(g.rent(t), quote)
    if (t.type === 'prop') {
      const next = g.rent(t, 1, p.i, 1)
      t.level = 1
      assert.equal(g.rent(t), next)
    }
  }
})
test('2 to 8 players finish with surviving winners, legal balances and no bankrupt owner', async () => {
  for (const mode of ['fast', 'std'])
    for (let n = 2; n <= 8; n++) {
      const g = game(mode, n)
      g.io.online = () => false
      g.io.bot = () => true
      g.show = async () => {}
      await g.run()
      assert.equal(g.phase.kind, 'end')
      assert.deepEqual(g.phase.winners,g.alive.map(p=>p.i))
      assert.ok(g.players.every((p) => Number.isFinite(p.cash) && p.cash >= 0))
      assert.ok(g.lots.every((t) => t.owner < 0 || !g.players[t.owner].out))
      assert.ok(g.phase.winners.length && (g.phase.winners.length>1 ? g.phase.winner===null : !g.players[g.phase.winner].out))
    }
})
test('remote overrides one slow turn, redirected fines, timeout and private shop prices', async () => {
  const g = game('fast'),
    [p, q] = g.players
  p.slow = 2
  p.items = ['remote']
  script(g, 'remote', 3, 0)
  await g.move(p, await g.roll(p))
  assert.deepEqual([p.slow, p.pos], [1, 3])
  p.items = ['redirect']
  script(g, 1)
  await g.penalty(p, null, 800)
  assert.equal(q.cash, 9200)
  p.pos = 20
  const seen = []
  g.show = async (kind, text, t, data, d) => {
    if (!d) return
    seen.push(d.options)
    return seen.length === 1 ? d.options[0][1] : d.auto
  }
  await g.land(p, 1)
  assert.equal(seen[0].length, 5)
  assert.equal(seen[1].length, 4)
  assert.equal(p.cash, 10000 - Number(seen[0][0][2].replace(/[^0-9]/g, '')))
  assert.deepEqual(p.items, [seen[0][0][1]])
})
test('allies pay no rent until expiry, timeout spends only one pardon', async () => {
  const g = game(),
    [p, q] = g.players,
    t = g.lot(12)
  p.items = ['ally']
  q.items = ['redirect', 'revenge', 'pardon']
  t.owner = 1
  script(g, 'ally', 1)
  await g.roll(p)
  await g.property(p, t, 1)
  assert.equal(p.cash, g.m.cash)
  g.round += 3
  await g.property(p, t, 1)
  assert.equal(p.cash, g.m.cash-1800)
  await g.penalty(q, p)
  assert.ok(!q.skip)
  assert.deepEqual(q.items, ['redirect', 'revenge'])
})
test('actual costs, cheapest exposed floor first, liquidation cap and rising prices', async () => {
  const g = game(),
    [p, q] = g.players
  g.round = 18
  assert.equal(g.mult, 1)
  g.round++
  assert.equal(g.mult, 2)
  const t = g.lots.find((x) => x.price === 3000 && x.type === 'prop')
  Object.assign(t, { owner: 0, level: 5, costs: [3000, 1000, 1500, 6000, 15000, 35000] })
  p.cash = 0
  const log = []
  g.show = async (k, text, ms, data) => log.push([k, ms, data])
  g.choose=async()=>0
  await g.charge(p, 30751, q)
  assert.equal(q.cash, g.m.cash+30750)
  assert.equal(log.filter((x) => x[2]?.scene === 'sell').length, 6)
  assert.equal(t.owner, -1)
  assert.ok(log.find((x) => x[0] === 'broke')[1] >= 4000)
})
test('redirected high rent uses recipient assets and preserves original payer', async () => {
  for (const mode of ['std', 'fast']) {
    const g = game(mode),
      [p, q, r] = g.players,
      t = g.lots.find((x) => x.type === 'prop')
    t.owner = q.i
    p.items = ['redirect']
    const money = p.cash
    g.rent = () => g.highRent
    r.cash = 100
    script(g, 2)
    await g.property(p, t, 2)
    assert.ok(r.out)
    assert.equal(p.cash, money)
    assert.equal(q.cash, money + 100)
    assert.equal(p.items.length, 0)
  }
})
test('decision clocks and protected response seat', async () => {
  const g = game()
  for (const [data, limit] of [
    [{}, 15000],
    [{ defense: true }, 20000],
    [{ remote: true }, 25000],
  ]) {
    const result = g.choose('x', [['y', 1]], 1, data, 1, 2)
    assert.equal(g.phase.end - g.phase.start, limit)
    assert.equal(g.answer(0, g.phase.id, 1), false)
    assert.ok(g.answer(2, g.phase.id, 1))
    assert.equal(await result, 1)
  }
})

test('shop and tile use the same hundred tickets', async () => {
  assert.equal(bag.length, 100)
  assert.deepEqual(
    bag.reduce((counts, k) => {
      counts[k] = (counts[k] || 0) + 1
      return counts
    }, {}),
    {
      monster: 2,
      equal: 2,
      ally: 2,
      redirect: 4,
      revenge: 4,
      frame: 4,
      coup: 4,
      block: 14,
      remote: 14,
      steal: 11,
      free: 11,
      pardon: 11,
      reverse: 9,
      slow: 8,
    },
  )
  const g = game(),
    p = g.players[0]
  p.pos = g.lots.find((t) => t.type === 'shop').i
  p.items = []
  let stocks = 0
  g.show = async (kind, text, ms, data, decision) => {
    if (!decision) return
    assert.equal(data.stock.length, 4)
    for (const [, k] of data.stock) assert.ok(bag.includes(k))
    stocks++
    return 0
  }
  await g.land(p, 1)
  assert.equal(stocks, 1)
  p.pos = 17
  p.from = 16
  await g.move(p, [1, 0])
  assert.ok(p.items.length && p.items.every((k) => bag.includes(k)))
  assert.equal(g.snapshot().players[0].goods.length, p.items.length)
})

test('finish the round before showdown, no asset win even on empty maps', async () => {
  for(const mode of ['std','fast']){
    const g=game(mode,5),turns=[]
    for(const p of g.players)p.items=Array(30).fill('free')
    g.roll=async p=>{turns.push([p.i,g.duel,g.mult]);if(!g.final)g.duelRound=2;return [1,2]}
    g.show=async()=>{}
    g.move=async p=>{
      // An empty map with no expenses cannot bankrupt a player with no assets.
      assert.ok(g.duel<24)
      if(g.duel>=21 && p.i>0)await g.charge(p,p.cash+1,null)
    }
    await g.run()
    assert.deepEqual(turns.slice(0,5).map(x=>x[1]),[0,0,0,0,0])
    assert.deepEqual(turns[5],[0,1,1.5])
    assert.deepEqual(turns[10],[0,2,2])
    assert.equal(g.alive.length,1)
    assert.ok(g.duel<24 && g.phase.showdown)
    assert.equal(g.final,2)
    assert.equal(g.snapshot().duel,g.duel)
    assert.equal(g.phase.order[0],g.alive[0].i)
    assert.ok(g.players.every(p=>p.items.length===30))
  }
})

test('server clock rejects stale seats and payloads without changing a choice or extending it', async () => {
  const g = game(),
    real = Date.now
  let time = real()
  try {
    Date.now = () => time
    const pick = g.choose('test', [['roll', 'roll']], 'roll')
    const id = g.phase.id,
      goal = g.duelRound
    for (const v of [1, 'monster', -1, {}, { cash: 1, pos: 10, target: 1 }, null, ['roll']])
      assert.equal(g.answer(0, id, v), false)
    assert.equal(g.answer(1, id, 'roll'), false)
    time += 14999
    g.pause()
    time += 2000
    g.resume()
    assert.equal(g.duelRound, goal)
    assert.equal(g.phase.end - time, 1)
    assert.equal(g.answer(0, id, 'roll'), false)
    assert.ok(g.answer(0, g.phase.id, 'roll'))
    assert.equal(g.answer(0, g.phase.id, 'roll'), false)
    await pick
    const late = g.choose(
      'test',
      [
        ['pass', 0],
        ['buy', 1],
      ],
      1,
    )
    time = g.phase.end
    assert.equal(g.answer(0, g.phase.id, 1), false)
    g.close()
    assert.equal(await late, 0)
  } finally {
    Date.now = real
  }
})

test('offline players still serve jail and liquidate assets without input', async () => {
  const g = game(),
    [p, q] = g.players
  g.io.online = () => false
  p.items = []
  g.show = async () => {}
  await g.penalty(p, q)
  assert.equal(p.skip, 2)
  Object.assign(g.lots[12], { owner: 0, level: 1, costs: [3600, 1000] })
  p.cash = 0
  p.cash = 500
  const before = q.cash
  p.borrowed=g.creditLimit
  await g.charge(p, 10000, q)
  assert.ok(p.out)
  assert.equal(g.mine(p).length, 0)
  assert.equal(q.cash - before, 2800)
  assert.equal(g.worth(p), 0)
})

test('hospital and hotel stays do not overwrite jail turns from revenge', async () => {
  const g = game(),
    [p, q] = g.players
  q.items = ['revenge']
  script(g, 'revenge')
  await g.penalty(q, p)
  p.pos = g.lots.find((t) => t.type === 'hospital').i
  await g.land(p, 1)
  assert.equal(p.skip, 3)
  const hotel = g.lots.find((t) => t.type === 'big')
  Object.assign(hotel, { owner: 1, level: 1, building: '大饭店', costs: [hotel.price, 2000] })
  p.items = []
  await g.property(p, hotel, 1)
  assert.equal(p.skip,4)
})

test('only an unmodified valid response can advance a live server question', async () => {
  const g = game(),
    [p] = g.players
  p.items = ['remote']
  const rolling = g.roll(p)
  const reply = { type: 'answer', id: g.phase.id, value: 'remote' }
  const state = JSON.stringify(g.snapshot())
  for (const field of ['cash', 'price', 'pos', 'target', 'card', 'items', 'deposit', 'actor', 'deadline']) {
    assert.equal(g.submit(0, { ...reply, [field]: 1 }), false)
  }
  assert.equal(g.submit(1, reply), false)
  assert.equal(g.submit(0, { ...reply, value: 'coup' }), false)
  assert.equal(JSON.stringify(g.snapshot()), state)
  assert.equal(g.submit(0, reply), true)
  assert.equal(g.submit(0, reply), false)
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(g.submit(0, { ...reply, id: g.phase.id, value: 13 }), false)
  assert.equal(g.submit(0, { ...reply, id: g.phase.id, value: 12 }), true)
  assert.deepEqual(await rolling, [12, 0])
  assert.equal(p.items.length, 0)
})

test('unrevealed roll, stock, random cards and bot answer are absent from the public state', async () => {
  const g = game(),
    [p] = g.players
  p.items = ['free']
  const pending = g.roll(p)
  const { phase } = g.snapshot()
  assert.deepEqual(phase.options.map(o => o[1]), ['roll'])
  assert.deepEqual(Object.keys(phase).sort(), ['actor', 'end', 'id', 'kind', 'options', 'start', 'text'])
  assert.ok(g.submit(0, { type: 'answer', id: phase.id, value: 'roll' }))
  const dice = await pending
  assert.ok(dice.every((n) => n >= 1 && n <= 6))
})

test('no transfer or second decision during liquidation, even after the owner disconnects', async () => {
  const g = game('std', 2),
    [p, q] = g.players
  Object.assign(g.lot(12), { owner: 0, level: 1, costs: [3600, 1000] })
  p.cash = 0
  p.items = ['equal', 'coup', 'redirect']
  g.io.rate = 1000
  let sales = 0
  g.io.publish = () => {
    if (g.phase.scene !== 'sell') return
    sales++
    g.io.online = () => false
    for (const value of ['equal', 'coup', 'redirect', 1]) {
      assert.equal(g.submit(0, { type: 'answer', id: g.phase.id, value }), false)
    }
  }
  Object.defineProperty(g,"creditLimit",{value:0})
  await g.charge(p, 5000, q)
  assert.equal(sales, 2)
  assert.ok(p.out)
  assert.equal(g.worth(p), 0)
  assert.equal(q.cash, g.m.cash+2300)
})

test('out of game and self are not legal frame targets', async () => {
  const g = game('std', 3),
    [p, q, r] = g.players
  g.io.rate = 100
  r.out = 1
  p.items = ['frame']
  q.items = []
  const roll = g.roll(p)
  assert.ok(g.answer(0, g.phase.id, 'frame'))
  await new Promise((resolve) => setImmediate(resolve))
  for (const index of [0, 2, 3, -2, '1']) assert.equal(g.answer(0, g.phase.id, index), false)
  assert.ok(g.answer(0, g.phase.id, 1))
  await roll
  assert.equal(q.skip, 2)
})

for (const mode of ['fast', 'std']) {
  test(mode + ' accepts an unlimited hand, buys only offered stock and pays once per copy', async () => {
    const g = game(mode, 8),
      p = g.players[0]
    assert.ok(g.snapshot().players.every((q) => !q.goods.length && !q.items.length))
    const tile = g.lots.find((t) => t.type.startsWith('card'))
    g.show = async () => {}
    for (let i = 0; i < 20; i++) {
      p.pos = tile.i - 1
      p.from = p.pos - 1
      g.paths = () => [[tile.i]]
      await g.move(p, [1, 0])
    }
    const gained = 20 * (g.std ? 2 : 3)
    assert.equal(p.items.length, gained)
    p.pos = g.lots.find((t) => t.type === 'shop').i
    p.cash = 50000
    const bought = []
    let total = 0
    g.show = async (kind, text, ms, data, d) => {
      if (!d) return
      assert.equal(data.stock.length, 4 - bought.length)
      const [, id, price] = d.options[0]
      total += Number(price.slice(1).replaceAll(',', ''))
      bought.push(id)
      return id
    }
    await g.land(p, 1)
    assert.equal(p.cash, 50000 - total)
    assert.equal(g.snapshot().players[0].goods.length, gained + 4)
    assert.deepEqual(p.items.slice(gained), bought)
    p.cash = 0
    g.show = async (kind, text, ms, data, d) => {
      if (!d) return
      assert.deepEqual(
        d.options.map((o) => o[1]),
        [0],
      )
      return 0
    }
    await g.land(p, 1)
    assert.equal(p.items.length, gained+4)
  })
}
test('repeat cards offer one action and theft transfers exactly one even outside the preview', async () => {
  const g = game(),
    [a, b] = g.players
  a.items = Array(12).fill('steal')
  b.items = Array(25).fill('free')
  g.show = async (kind, text, ms, data, d) => {
    if (!d) return
    if (d.options.some((o) => o[1] === 'roll')) {
      assert.deepEqual(
        d.options.map((o) => o[1]),
        ['steal', 'roll'],
      )
      return 'steal'
    }
    return b.i
  }
  await g.roll(a)
  assert.equal(a.items.length, 12)
  assert.equal(a.items.at(-1), 'free')
  assert.equal(b.items.length, 24)
})
test('only the Shanghai draw event adds a card on a chance tile', async () => {
  for (const mode of ['fast', 'std']) {
    const g = game(mode),
      p = g.players[0]
    let key
    g.show=async(k,text,ms,h,d)=>{
      if(k==='card')key=h.key
      return d?.auto
    }
    for (const t of g.lots.filter((t) =>
      ['chance', 'fate', 'fortune', 'quiz', 'minigame'].includes(t.type),
    )) {
      assert.equal(t.name, '机会')
      p.pos = t.i
      const before=p.items.length
      await g.land(p, 1)
      assert.ok(key)
      if (!g.std) assert.notEqual(key,'抽卡')
      assert.equal(p.items.length-before,Number(key==='抽卡'))
    }
  }
})

test('shop checks stock, money, seat and question on every purchase, including repeat copies', async () => {
  const g = game(),
    [p] = g.players
  p.pos = g.lots.find((t) => t.type === 'shop').i
  p.items = Array(30).fill('free')
  const landed = g.land(p, 1)
  const { id, stock } = g.phase
  const [, value, price] = stock[0]
  const msg = { type: 'answer', id, value }
  const missing = bag.find((k) => stock.every((row) => row[1] !== k))
  assert.equal(g.submit(1, msg), false)
  assert.equal(g.submit(0, { ...msg, price: 0 }), false)
  assert.equal(g.submit(0, { ...msg, value: missing }), false)
  assert.equal(g.submit(0, msg), true)
  assert.equal(g.submit(0, msg), false)
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(g.submit(0, msg), false)
  assert.equal(g.phase.stock.length, 3)
  assert.equal(p.items.length, 31)
  assert.equal(p.cash, g.m.cash - Number(price.slice(1).replaceAll(',', '')))
  g.io.rate = 1000
  assert.equal(g.answer(0, g.phase.id, 0), true)
  await landed
})
test('computer keeps a cash reserve and skips duplicate purchases', () => {
  const g = game(),
    [p] = g.players
  assert.equal(g.shopChoice(p, ['remote', 'free']), 'remote')
  p.items = ['remote']
  assert.equal(g.shopChoice(p, ['remote', 'free']), 'free')
  p.cash = 4500
  assert.equal(g.shopChoice(p, ['free']), 0)
})

test('both Shanghai banks pay per step in either direction including reversals', async () => {
  const g=game('std',8)
  const paid=[]
  g.round=19
  g.show=async(k,t,ms,h,d)=>{if(h?.payout)paid.push(h.bankAt);return d?.auto}
  for(const p of g.players){
    assert.equal(p.pos,11)
    assert.equal(p.cash,g.m.cash)
    for(const [pos,from,bank] of [[10,9,11],[51,50,11],[82,81,11],[25,26,24],[23,22,24],[29,30,24]]){
      Object.assign(p,{pos,from})
      const before=p.cash
      await g.move(p,[1,0])
      assert.equal(p.cash-before,9000)
      assert.equal(paid.at(-1),bank)
    }
  }
  const [p,q]=g.players
  const count=paid.length
  Object.assign(p,{pos:22,from:21,block:23})
  const land=g.land
  g.land=async()=>{}
  await g.move(p,[2,1])
  assert.equal(paid.length,count)
  await g.move(p,[1,1])
  p.reverse=p.from
  await g.move(p,[1,0])
  assert.deepEqual(paid.slice(count),[24,24])
  g.land=land
  p.pos=17
  for(const x of g.players)if(x!==p)x.pos=11
  const prior=p.cash
  await g.land(p,1)
  assert.equal(p.pos,11)
  assert.equal(p.cash,prior)
  const fast = game('fast', 2)
  assert.equal(fast.bankAward,0)
  assert.equal(fast.bonus, 6500)
})

for (const mode of ['std', 'fast']) {
  test(mode + ' redirect to landlord consumes one card and never collects from self', async () => {
    for (const cash of [0, 8000, 12000]) {
      const g = game(mode, 2), [p, owner] = g.players
      if(g.std)g.round=19
      const t = g.lots.find(x => x.type === 'prop' && x.price === 4000)
      Object.assign(t, { owner: 1, level: 2, costs: [4000, 1000, 1500] })
      owner.cash = cash
      p.pos = t.i
      p.items = ['redirect', 'redirect']
      const before = structuredClone(owner)
      const phases = []
      g.show = async (_, text, ms, h, d) => {
        if (d) return owner.i
        phases.push(h)
      }
      await g.property(p, t, 2)
      assert.deepEqual(owner, before)
      assert.deepEqual(p.items, ['redirect'])
      assert.deepEqual(t.costs, [4000, 1000, 1500])
      assert.equal(t.owner, 1)
      assert.equal(t.level, 2)
      assert.equal(g.eliminations, 0)
      assert.deepEqual(phases.map(h => h.scene), ['point'])
      assert.equal(phases[0].waived, true)
    }
  })
}

test('default time follows table size until a limit is specified', () => {
  for (let n = 2; n <= 8; n++) {
    for(const mode of ['fast','std']) {
      assert.equal(game(mode,n).duelRound,choices(mode,n)[mode==='std'?2:0])
      for(const duelRound of choices(mode,n)) {
        const g=new Game(mode, Array(n).fill('p'), {duelRound})
        assert.equal(g.snapshot().duelRound,duelRound)
        g.round=duelRound?duelRound-2:999
        assert.equal(g.expired,false)
        g.round++
        assert.equal(g.expired,!!duelRound)
      }
    }
  }
})

test('dice totals, remote movement, forks, turtle and roadblocks agree with actual paths', async () => {
  for (const mode of ['std','fast']) {
    const g = game(mode, 2), p = g.players[0]
    let walk, branch
    g.show = async (kind, text, ms, h) => { if (kind === 'walk') walk = h }
    g.land = async () => {}
    g.choose = async () => branch
    const start = mode === 'std' ? {pos:28, from:52} : {pos:0, from:39}
    const verify = async (dice, slow, block, steps) => {
      Object.assign(p, start, {slow, block})
      const paths = g.paths(p, steps)
      for (branch = 0; branch < paths.length; branch++) {
        Object.assign(p, start, {slow, block})
        await g.move(p, dice)
        assert.deepEqual(walk.path, paths[branch])
        assert.equal(p.pos, walk.path.at(-1))
        if (p.pos !== block) assert.equal(walk.path.length, steps)
        if (walk.path.length < steps) assert.match(walk.reason, /路障/)
        if (slow && dice[1]) assert.match(walk.reason, /乌龟/)
      }
    }
    for (let i=1;i<=6;i++) for(let j=1;j<=6;j++) await verify([i,j],0,null,i+j)
    for(let i=1;i<=12;i++) await verify([i,0],1,null,i)
    await verify([3,5],1,null,1)
    const stop = mode === 'std' ? 26 : 2
    await verify([3,5],0,stop,8)
    await verify([8,0],0,stop,8)
  }
})

for (const mode of ['std', 'fast']) {
  test(mode + ' pardon on timeout, jail tiles, redirected arrest and fines', async () => {
    const g = game(mode, 3), [a,b,c] = g.players
    script(g)
    b.items = ['pardon', 'pardon']
    await g.penalty(b, a)
    assert.deepEqual(b.items, ['pardon'])
    assert.ok(!b.skip)
    for (const t of g.lots.filter(t => ['jail','gotojail'].includes(t.type))) {
      b.pos = t.i
      b.items = ['pardon']
      await g.land(b, 1)
      assert.equal(b.pos, t.i)
      assert.ok(!b.skip)
      assert.equal(b.items.length, t.type==="jail"?1:0)
    }
    for (const refuse of [false, true]) {
      b.items = ['redirect']
      c.items = ['redirect','revenge','pardon']
      g.show = async (kind, text, ms, h, d) => {
        if (!d) return
        if (h.actor === b.i) return c.i
        assert.equal(h.actor, c.i)
        assert.equal(ms, 20000)
        assert.deepEqual(d.options.map(o=>o[1]), [-1,'pardon'])
        return refuse ? -1 : d.auto
      }
      await g.penalty(b, a)
      assert.equal(b.items.length,0)
      assert.equal(Number(c.skip), refuse ? 2 : 0)
      assert.equal(c.items.includes('pardon'), refuse)
    }
    const cash = b.cash
    b.items = ['pardon']
    script(g)
    await g.penalty(b, null, 800)
    assert.deepEqual(b.items, ['pardon'])
    assert.equal(b.cash, cash - 800)
    script(g, -1)
    await g.penalty(b, a)
    assert.equal(b.skip, 2)
    assert.deepEqual(b.items, ['pardon'])
  })
}

for (const mode of ['std', 'fast']) {
  test(mode + ' rent choices, affordability, hotel, immunity and transferred bills', async () => {
    for (const cash of [0, 3000, 14999, 15000, 15001]) {
      const g = game(mode, 3), [p,q,r] = g.players
      const t = g.lots.find(t => t.type === 'prop')
      t.owner = q.i
      p.pos = t.i
      g.rent = () => 15000
      p.cash = cash
      p.items = ['free','free','redirect']
      const before = q.cash
      let questions = 0
      g.show = async (kind,text,ms,h,d) => {
        if (!d) return
        questions++
        assert.ok(text.includes(q.name) && text.includes(t.name) && text.includes('15,000'))
        assert.deepEqual(d.options.map(x=>x[1]), ['free',-1,1,2])
        assert.equal(d.auto, cash < 15000 ? 'free' : -1)
        return d.auto
      }
      await g.land(p,2)
      assert.equal(questions,1)
      assert.equal(q.cash-before,cash < 15000 ? 0 : 15000)
      assert.equal(p.items.length,cash < 15000 ? 2 : 3)
      assert.ok(!p.out)
      p.items = ['free','redirect']
      r.items = ['redirect','free']
      r.cash = 0
      script(g,2)
      await g.land(p,2)
      assert.deepEqual(r.items,['redirect'])
      assert.ok(!r.out)
      assert.deepEqual(p.items,['free'])
      g.treaties.set(g.pair(p,q),3)
      g.choose = async () => assert.fail('unnecessary rent question')
      await g.land(p,2)
      g.treaties.clear()
      g.rent = () => 0
      await g.land(p,2)
      t.owner = p.i
      p.cash = 0
      await g.land(p,2)
      assert.deepEqual(p.items,['free'])
    }
    const g = game(mode,2), [p,q] = g.players
    const t = g.lots.find(t=>t.type===(mode==='std'?'big':'prop'))
    Object.assign(t,{owner:q.i, level:1, building:mode==='std'?'大饭店':null})
    p.items = ['free']
    script(g,'free')
    await g.property(p,t,1)
    assert.ok(!p.skip)
    assert.equal(p.items.length,0)
    assert.equal(p.cash,g.m.cash)
    p.items = ['free']
    t.building = null
    t.level = 0
    g.show = async (kind,text,ms,h,d)=>d?.bot
    g.rent = () => 100
    await g.property(p,t,1)
    assert.deepEqual(p.items,['free'])
    g.rent = () => g.cardPrice('free')-1
    await g.property(p,t,1)
    assert.deepEqual(p.items,['free'])
    g.rent = () => g.cardPrice('free')
    await g.property(p,t,1)
    assert.deepEqual(p.items,[])
  })

  test(mode + ' no empty steal, redundant control, unchanged split or duplicated alliance', async () => {
    const g = game(mode,2), [p,q] = g.players
    p.items = ['steal','ally','monster','equal','slow','block']
    g.treaties.set(g.pair(p,q),3)
    q.slow=2
    q.block=1
    g.show = async (kind,text,ms,h,d)=>{
      assert.deepEqual(d.options.map(o=>o[1]),['roll'])
      return 'roll'
    }
    await g.roll(p)
    assert.equal(p.items.length,6)
    p.items=['frame']
    q.items=['revenge']
    g.duelRound = 0
    g.show = async (kind,text,ms,h,d)=>{
      assert.notEqual(kind,'dice')
      return d?.bot
    }
    Object.defineProperty(g,"expired",{get(){g.closed=true;return false}})
    await g.run()
    assert.deepEqual([p.skip,q.skip],[1,1])
  })

  test(mode + ' every tile resolves with correct ownership, events, income and charges', async () => {
    const m=MODES[mode]
    for(let i=0;i<m.data.length;i++) {
      const g=game(mode,2),[p,q]=g.players,t=g.lot(i)
      p.pos=i
      g.round=19
      p.cash=1000000
      const before=p.cash
      const calls=[]
      g.show=async(kind,text,ms,h,d)=>{calls.push([kind,text]);return d?.auto}
      if(t.price) {
        await g.land(p,3)
        assert.equal(t.owner,-1)
        script(g,1)
        await g.land(p,3)
        assert.equal(t.owner,p.i)
        assert.equal(p.cash,before-g.price(t))
        const count=t.type==='big'?5:t.type==='prop'?g.std?5:4:0
        p.cash=1000000
        for(let floor=1;floor<=count;floor++){
          const cost=g.cost(t),old=p.cash
          script(g,t.type==='big'?'商业中心':1)
          await g.land(p,3)
          assert.equal(t.level,floor)
          assert.equal(old-p.cash,cost)
          assert.equal(t.costs.at(-1),cost)
        }
        const value=g.worth(p)
        script(g)
        await g.land(p,3)
        assert.equal(t.level,count)
        assert.equal(g.worth(p),value)
        continue
      }
      if(t.type.startsWith('card')||t.type==='start'){
        g.paths=()=>[[i]]
        if(t.type==='start')g.round=1
        await g.move(p,[1,0])
        assert.equal(p.items.length,t.type==='start'?0:Number(t.type.at(-1)))
        assert.equal(p.cash-before,t.type==='start'?6500:0)
        continue
      }
      await g.land(p,2)
      switch(t.type){
        case 'minigame': case 'quiz': case 'chance': case 'fate':
          assert.ok(calls.some(([k])=>k==='card'));break
        case 'news':assert.ok(calls.some(([k])=>k==='news'));break
        case 'jail':assert.ok(!p.skip);break
        case 'gotojail':
          assert.equal(p.skip,1);assert.equal(p.pos,t.type==='gotojail'?10:i);break
        case 'hospital':assert.equal(p.skip,1);assert.equal(before-p.cash,1000);break
        case 'tax':assert.equal(before-p.cash,t.amount*g.market);break
        case 'bank':assert.equal(p.cash-before,3000);break
        case 'cash5000':assert.equal(p.cash-before,g.cashTile);break
        case 'cash10000':assert.equal(p.cash-before,Number(t.type.slice(4))*g.index);break
        case 'shop':assert.equal(p.items.length,0);assert.equal(p.cash,before);break
        case 'magic':assert.equal(q.pos,i);assert.equal(p.pos,11);break
        case 'path':assert.equal(p.cash,before);break
        default:assert.fail(t.type)
      }
    }
  })

  test(mode + ' all chance outcomes and every news outcome at raised prices', async () => {
    const events=new Set(), news=new Set()
    for(let j=0;j<1600 && (events.size<(mode==='std'?7:4)||news.size<(mode==='fast'?3:2));j++){
      const g=game(mode,3),[p,q,r]=g.players
      g.round=19
      const t=g.lots.find(t=>t.type==='prop')
      Object.assign(t,{owner:1,level:1,costs:[t.price,1000]})
      p.cash=100000
      q.cash=4000000
      r.cash=100
      let key,headline
      g.show=async(kind,text,ms,data,d)=>{
        if(kind==='card'){
          key=data.key
          const joke=g.std && ['住院','坐牢','罚单'].includes(key)
          assert.equal(Boolean(data.reason),joke)
          assert.equal(ms,joke?2100:1150)
          if(key==='劫富济贫'){
            assert.equal(data.limit,(g.std?8000:1500)*g.index)
            assert.equal(data.subsidy,Math.min(q.cash,data.limit))
          }
        }
        if(kind==='news')headline=text
        return d?.auto
      }
      await g.event(p)
      events.add(key)
      if(key==='抽卡'){
        assert.equal(mode,'std')
        assert.equal(p.items.length,1)
        assert.ok(bag.includes(p.items[0]))
        assert.equal(g.snapshot().players[0].goods.length,1)
        assert.equal(p.cash,100000)
      }else if(key==='拆迁队')assert.equal(t.level,0)
      else if(key==='劫富济贫')assert.deepEqual([q.cash,r.cash],[4000000-(g.std?8000:1500)*g.index,100+(g.std?8000:1500)*g.index])
      else if(key==='住院')assert.deepEqual([p.pos,p.skip,p.cash],[60,1,99000])
      else if(key==='坐牢')assert.deepEqual([p.pos,p.skip],[0,2])
      else assert.equal(p.cash,100000+(key==='横财'?2000:-800)*g.index)
      const before=g.players.map(p=>p.cash)
      const mult=g.mult
      await g.news()
      news.add(headline.slice(0,2))
      if(headline.startsWith('首富'))assert.equal(q.cash,before[1]-Math.round(before[1]*.015)*10)
      else if(headline.startsWith('全城'))assert.deepEqual(g.players.map(p=>p.cash),before.map(v=>v+1000*g.index))
      else {assert.equal(g.mult,2*mult);assert.equal(g.boom,20)}
    }
    assert.ok(events.has(mode==='std'?'罚单':'停车罚单'))
    assert.equal(events.size,mode==='std'?7:4)
    assert.equal(news.size,mode==='fast'?3:2)
  })
}

test('only a stop draws, visiting a prisoner or an empty jail never takes a card',async()=>{
  for(const mode of ['std','fast']){
    const g=game(mode,2),[p,q]=g.players
    const tile=g.lots.find(t=>t.type.startsWith('card'))
    p.pos=tile.i-1;p.from=tile.i-2
    g.paths=()=>[[tile.i,tile.i+1]]
    script(g)
    await g.move(p,[1,1])
    assert.deepEqual(p.items,[])
    const cell=g.lots.find(t=>t.type==='jail')
    p.pos=cell.i;p.items=['pardon','redirect']
    for(const jail of [0,1]){
      q.jailed=jail
      let visit
      g.show=async(k,text,t,h,d)=>{assert.ok(!d);visit=h}
      await g.land(p,1)
      assert.equal(visit.scene,'visit')
      assert.equal(visit.inmate,jail?1:undefined)
      assert.ok(!p.skip)
      assert.equal(p.items.length,2)
    }
    if(g.std){
      Object.assign(p,{pos:3,from:4})
      delete g.paths
      assert.ok(g.paths(p,3).some(path=>path.at(-1)===0))
    }
  }
})

test('Shanghai opening, interest, rescue, repayment and no credit during showdown',async()=>{
  const g=game('std',5),[p,q]=g.players
  assert.equal(p.cash,g.m.cash)
  assert.ok(!('deposit' in p))
  assert.equal(new Game('std',['a','b'],{opening:20000}).players[0].cash,20000)
  p.cash=5000
  script(g)
  await g.land(p,1)
  assert.equal(p.cash,5500)
  p.cash=21000
  q.cash=10000
  script(g,1)
  await g.charge(p,30000,q)
  assert.deepEqual([p.debt,p.cash,q.cash],[9000,0,40000])
  await g.charge(q,4000,p)
  assert.deepEqual([p.debt,p.cash,q.cash],[8000,3000,36000])
  g.final=g.round;g.baseRent=1
  await g.charge(p,4000,q)
  assert.ok(p.out)
  assert.equal(g.worth(p),0)
})

test('random ledger reconciles each charge, investment, issue, transfer and card use',async()=>{
  for(const mode of ['std','fast']) for(let j=0;j<Number(process.env.AUDIT||2);j++){
    const g=game(mode,2+j%7)
    const total=()=>g.players.reduce((a,p)=>a+p.cash,0)
    let balance=total(),cards=0,stock=0,uses=0,owners=g.lots.map(t=>t.owner),depth=g.lots.map(()=>0)
    for(const p of g.players){
      Object.defineProperty(p.items,'splice',{value:function(i,n){
        assert.ok(i>=0&&i<this.length&&n===1)
        uses++
        return Array.prototype.splice.call(this,i,n)
      }})
    }
    g.show=async(kind,text,t,h={},d)=>{
      assert.ok(g.round<600)
      if(h.bankAt!=null)balance+=g.std?3000*g.index:g.bonus
      if(h.due!=null&&h.transfer==null)balance+=h.amt
      balance+=(h.refund||0)+(h.advance||0)-(h.repayment||0)
      if(h.interest)balance+=h.interest
      if(text.includes(' 捡到 '))balance+=2000*g.index
      if(text.includes(' · 领取 '))balance+=g.lot(g.players[g.turn].pos).type==='cash5000'?g.cashTile:10000*g.index
      if(text.includes('红包到账'))balance+=1000*g.index*g.alive.length
      if(text.includes(' 已补税 '))balance-=Number(text.split('$').at(-1).replaceAll(',',''))
      if(stock){balance-=g.cardPrice(stock);cards++;stock=0}
      cards+=(h.drawn||0)-uses+(h.transferCard?1:0)
      uses=0
      for(const x of g.lots){
        const k=x.i, count=x.costs.length
        if(x.owner!==owners[k]){
          if(x.owner<0)assert.equal(h.scene,'sell')
          else if(owners[k]>=0)assert.equal(h.scene,'coup')
          owners[k]=x.owner
        }
        if(count>depth[k]){assert.equal(count,depth[k]+1);balance-=x.costs.at(-1)}
        if(count<depth[k])assert.ok(['sell','monster'].includes(h.scene)||text.includes('被拆掉一层'))
        depth[k]=count
        assert.equal(count,x.owner<0?0:1+x.level)
      }
      for(const p of g.players){
        assert.ok(Number.isSafeInteger(p.cash)&&p.cash>=0&&p.debt>=0&&p.debt<=p.borrowed)
        if(p.out)assert.equal(p.cash+g.mine(p).length,0)
      }
      assert.equal(total(),balance,text)
      assert.equal(g.players.reduce((a,p)=>a+p.items.length,0),cards,text)
      if(!d)return
      const x=Math.random(),v=x<.12?d.auto:x<.4?d.options[Math.floor(Math.random()*d.options.length)][1]:d.bot
      assert.ok(d.options.some(o=>o[1]===v),text)
      if(h.shop)stock=v
      return v
    }
    await g.run()
    assert.deepEqual(g.phase.winners,g.alive.map(p=>p.i))
  }
})

test('showdown survives pause and a fresh state, a stale decision cannot advance it',async()=>{
  const g=game('std',2)
  g.final=g.round=19
  g.baseRent=1
  g.duelRound=19
  const answer=g.choose('test',[['yes',1]],1)
  const prior=g.phase.id
  g.pause()
  assert.equal(g.snapshot().duel,1)
  g.resume()
  assert.equal(g.snapshot().duelRound,19)
  assert.equal(g.snapshot().mult,1.5)
  assert.ok(!g.answer(0,prior,1))
  assert.ok(g.answer(0,g.phase.id,1))
  await answer
  g.round+=3
  assert.equal(g.mult,3)
  assert.equal(g.index,2)
  g.round+=2
})
test('quick income continues after round eleven, rent outruns income, shop and sale use current scale',async()=>{
  const g=game('fast',5),[p]=g.players,t=g.lots[1]
  g.round=12
  assert.equal(g.bonus,91000)
  assert.equal(g.mult,45)
  assert.equal(g.cardPrice('free'),3200)
  assert.equal(g.highRent,20000)
  p.cash=0
  Object.assign(t,{owner:0,level:1,costs:[600,300]})
  assert.equal(g.worth(p),12600)
  script(g)
  await g.charge(p,6300)
  assert.equal(p.cash,0)
  assert.equal(t.owner,-1)
  assert.equal(p.out,false)
  p.pos=39;p.from=38
  await g.move(p,[1,0])
  assert.equal(p.cash,91000)
})

test('rent timing and synchronized dismissal are limited to the current participants', async () => {
  for (const mode of ['fast','std']) {
    const g=game(mode,4),[payer,owner]=g.players
    for (const bots of [true,false]) for (const large of [false,true]) {
      g.io.bot=()=>bots
      const amount=large?g.highRent:500
      payer.cash=amount+1
      const before=owner.cash
      const result=g.charge(payer,amount,owner,1,'',{visitor:2})
      const {id,start,end}=g.phase
      assert.equal(end-start,bots?(large?2000:1500):(large?3000:2400))
      const skip={type:'skipRent',id}
      assert.ok(!g.submit(3,skip))
      assert.ok(!g.submit(1,{...skip,id:id-1}))
      assert.ok(g.submit(large?1:bots?2:0,skip))
      assert.ok(!g.submit(0,skip))
      await result
      assert.deepEqual([payer.cash,owner.cash],[1,before+amount])
    }
    const pick=g.choose('test',[['yes',1]],1)
    assert.ok(!g.submit(0,{type:'skipRent',id:g.phase.id}))
    g.answer(0,g.phase.id,1)
    await pick
  }
})

test('turtle excludes all casters for two active days and two cooldown days',async()=>{
  for(const mode of ['std','fast']){
    const g=game(mode,3),[a,b,c]=g.players
    a.items=c.items=['slow','slow']
    script(g,'slow',1)
    await g.roll(a)
    for(const [slow,guard] of [[2,0],[1,0],[0,2],[0,1],[0,0]]){
      assert.deepEqual([b.slow,b.slowGuard],[slow,guard])
      c.checked=false; c.items=['slow']
      g.show=async(k,text,ms,h,d)=>{
        if(!d)return
        if(h.turtle){
          assert.equal(d.options.some(o=>o[1]===1),!slow&&!guard)
          return -1
        }
        if(c.checked)return 'roll'
        c.checked=true
        return 'slow'
      }
      await g.roll(c)
      assert.deepEqual(c.items,['slow'])
      g.tickTurtle(b)
    }
  }
})
test('timeout preserves capital, player can choose first sale and sees missing lots',async()=>{
  const g=game('fast',2),[p]=g.players
  for(const i of [1,3,6])Object.assign(g.lot(i),{owner:0,costs:[g.lot(i).price]})
  assert.match(g.quote(g.lot(6),p),/还差台北、新加坡/)
  script(g)
  assert.deepEqual((await g.salePlan(p,500,1)).map(x=>x.t.i),[6])
  script(g,1)
  assert.deepEqual((await g.salePlan(p,500,1)).map(x=>x.t.i),[1,3])
  g.round=12
  assert.equal(g.cashTile,g.market*(g.market>=14?4000:5000))
  const five=game('fast',5)
  five.round=12
  assert.equal(five.cashTile,56000)
})
test('showdown changes rent, and revenge uses the common card price in every room',async()=>{
  for(const mode of ['std','fast'])for(let n=2;n<=8;n++){
    const g=game(mode,n)
    assert.equal(g.players[0].cash,mode==='std'?60000:n>=7?12000:10000)
    assert.equal(g.cardPrice('free'),mode==='std'?1500:800)
    g.final=1;g.round=8;g.baseRent=1
    assert.equal(g.mult,5)
    assert.equal(g.cardPrice('revenge'),g.cardPrice('block'))
    g.round=9
    assert.equal(g.mult,mode==='fast'?5:[5,7.5,7.5,7.5,5,5,8.75][n-2])
    g.round=10
    assert.equal(g.mult,mode==='fast'?7.5:[5,11.25,11.25,11.25,7.5,7.5,15.31][n-2])
    if(mode==='fast'){
      const longer=new Game(mode,g.players.map(p=>p.name),{duelRound:choices(mode,n)[1]})
      longer.round=9;longer.final=1;longer.baseRent=1
      assert.equal(longer.mult,8.75)
    }
  }
})
test('Shanghai sends players to both facilities and returns for a normal roll',async()=>{
  const g=game('std',2),[a,b]=g.players
  const paths=[]
  g.show=async(k,t,ms,h)=>{if(h?.release)paths.push(h.path)}
  await g.penalty(a,b)
  assert.deepEqual([a.pos,a.skip],[0,2])
  await g.hospital(b)
  assert.deepEqual([b.pos,b.skip,b.cash],[60,1,g.m.cash-500])
  for(const p of [a,b]){
    const before=p.cash
    p.skip=0
    await g.release(p)
    assert.equal(p.cash,before)
    assert.ok(g.paths(p,6).every(path=>path.length===6&&!path.includes(60)))
  }
  assert.deepEqual(paths,[[1,2,3],[59,58,57]])
  assert.deepEqual([a.pos,b.pos],[3,57])
})
test('Shanghai buildings quote the next actual rent and parks are distinct',async()=>{
  const g=game('std',5),p=g.players[0],t=g.lot(3)
  assert.equal(new Set(g.lots.filter(t=>t.type==='big').map(t=>t.name)).size,6)
  assert.ok(g.lots.every(t=>!t.type.startsWith('cash')||t.name==='现金'))
  t.owner=0;g.round=19
  g.show=async(k,text,ms,h,d)=>{
    if(!d)return
    assert.deepEqual(d.options.slice(1).map(o=>o[2]),['收 $7,200～$21,600，看转盘','收 $11,520，对方停一天'])
    return '大饭店'
  }
  await g.property(p,t,1)
  assert.equal(g.rent(t),11520)
})

test('cancel each targeting card, keep the deadline and choose again',async()=>{
  const tick=()=>new Promise(ok=>setImmediate(ok))
  for(const mode of ['fast','std'])for(const key of ['frame','block','slow','steal','ally','equal','monster','remote']){
    const g=game(mode,2),[p,q]=g.players
    q.items=['free'];q.cash+=4000
    Object.assign(g.lots.find(t=>t.type==='prop'),{owner:1,level:1})
    p.items=[key,'reverse']
    const pending=g.roll(p), start=g.phase.end
    const answer=async value=>{assert.ok(g.answer(0,g.phase.id,value));await tick()}
    await answer(key)
    if(mode==='std'&&key==='block'){
      await answer(1)
      await answer(-1)
      assert.ok(g.phase.options.some(o=>o[0]===q.name))
    }
    const limit=g.phase.end
    await answer(key==='remote'?0:-1)
    assert.equal(g.phase.end,limit)
    if(key!=='remote')assert.equal(limit,start)
    assert.deepEqual(p.items,[key,'reverse'])
    await answer('roll')
    assert.ok((await pending).every(x=>x>0))
  }
})

test('Zurich at the ceiling offers no upgrade and charges no building cost',async()=>{
  const g=game('fast'),p=g.players[0],t=g.lots[39]
  g.round=31;g.final=24;g.baseRent=300
  for(const x of g.group(t))x.owner=0
  t.level=3;p.cash=500000
  assert.equal(g.cost(t),240000)
  assert.equal(g.rent(t),9000000)
  assert.equal(g.rent(t,1,0,4),9000000)
  assert.equal(g.score(p,[39]),0)
  let capped
  g.show=async(k,text,ms,h,d)=>{assert.ok(!d);capped=h.capped}
  await g.property(p,t,7)
  assert.deepEqual([capped,t.level,p.cash],[true,3,500000])
  assert.equal(g.raise,2)
  g.round=45
  assert.equal(g.raise,null)
  g.round=31
  g.final=0;g.duelRound=0
  assert.equal(g.raise,null)
  g.round=21;g.duelRound=24
  assert.equal(g.raise,3)
  g.final=24;g.round=30
  assert.equal(g.raise,1)
})
test('the fork from the Bund budgets every bank visit and interest only at the destination',async()=>{
  const g=game(),p=Object.assign(g.players[0],{pos:4,from:3,cash:5000})
  const routes=g.paths(p,8)
  assert.deepEqual(g.routeFunds(p,[11,24]),{balance:12100,reward:6000,interest:1100})
  g.show=async(k,text,ms,h,d)=>{
    if(h?.paths){
      assert.equal(routes[d.bot].at(-1),82)
      assert.equal(h.funds[d.bot].balance,8000)
      return d.bot
    }
    if(d)return 1
  }
  await g.move(p,[4,4])
  assert.deepEqual([p.cash,g.lot(82).owner],[400,0])
  assert.deepEqual([2,58,16,50].map(i=>g.lot(i).type),['path','path','cash5000','cash10000'])
})
test('eight players keep every dollar through an uneventful showdown day',async()=>{
  assert.deepEqual(shanghaiEvents,{抽卡:20,住院:20,坐牢:8,横财:16,罚单:12,拆迁队:12,劫富济贫:12})
  for(const mode of ['std','fast']){
    const g=game(mode,8)
    assert.equal(g.cardPrice('revenge'),800)
    g.final=1;g.baseRent=1;g.round=12
    assert.equal(g.cardPrice('revenge'),g.std?800:800*Math.ceil(Math.sqrt(g.market)))
    const balances=g.players.map(p=>p.cash)
    g.players.forEach(p=>p.skip=1)
    g.show=async k=>{if(k==='news')g.closed=true}
    await g.run()
    assert.equal(g.round,13)
    assert.deepEqual(g.players.map(p=>p.cash),balances)
  }
})

test('fast subsidy shows the limit and actual transfer when assets are mostly land',async()=>{
  for(let i=0;i<80;i++){
    const g=game('fast',2),[a,b]=g.players
    a.cash=300
    b.cash=500
    g.lots[39].owner=0
    let flip
    g.show=async(kind,text,ms,h,d)=>{
      if(kind==='card')flip=h
      return d?.auto
    }
    await g.event(a)
    if(flip.key!=='劫富济贫')continue
    assert.deepEqual([flip.limit,flip.subsidy,a.cash,b.cash],[1500,300,0,800])
    return
  }
  assert.fail('No subsidy drawn')
})

test('coup quotes twice current replacement cost for land and each standing floor',async()=>{
  for(const mode of ['fast','std']){
    const g=game(mode),[p,q]=g.players
    const t=g.std?g.lot(4):g.lot(6)
    t.owner=q.i
    t.costs=[t.price]
    g.round=g.std?19:23
    if(!g.std)assert.equal(g.coupPrice(t),192000)
    t.level=2;t.costs.push(2000,3000)
    const due=g.std?2*(t.price+2000+3000)*1.2:384000
    assert.equal(g.coupPrice(t),due)
    p.items=['coup','free']
    p.cash=due-1
    script(g,'free')
    await g.property(p,t,7)
    assert.equal(t.owner,q.i)
    assert.deepEqual(p.items,['coup'])
    const before=q.cash
    p.cash=due
    g.show=async(kind,text,ms,h,d)=>{
      if(!d)return
      assert.equal(d.options[1][2],'付 $'+due.toLocaleString('en-US'))
      return 1
    }
    await g.property(p,t,7)
    assert.deepEqual([p.cash,q.cash-before,p.items,t.owner,t.level],[0,due,[],p.i,2])
  }
})

test('Shanghai reasons rotate across seats and survive reconnect snapshots',()=>{
  const g=game(),[a,b,c]=g.players
  c.cash++
  for (const [key,size] of [['坐牢',17],['罚单',18],['住院',14]]) {
    const cycle=()=>Array.from({length:size},(_,i)=>{
      g.snapshot()
      return g.chanceReason(key,i%2?a:b)
    })
    const first=cycle(),next=cycle()
    assert.equal(new Set(first).size,size)
    assert.notEqual(first.at(-1),next[0])
    assert.deepEqual(new Set(first),new Set(next))
    assert.equal(game('fast').chanceReason(key,a),undefined)
  }
  assert.equal(g.chanceReason('抽卡',a),undefined)
})

test('special hospital lines use actual receipts and can each appear only once per table',async()=>{
  const g=game(),[a,b,c]=g.players
  g.show=async()=>{}
  a.cash=9999
  await g.charge(a,12000,b)
  assert.equal(g.recentRent.has(b.i),false)
  await g.charge(c,10000,b)
  assert.equal(g.recentRent.has(b.i),true)
  const lines=Array.from({length:200},()=>g.chanceReason('住院',b))
  for(const message of ['数钱数到手抽筋','收租笑得太大声'])
    assert.equal(lines.filter(x=>x===message).length,1)
  g.players.forEach(p=>p.skip=1)
  g.show=async k=>{if(k==='news')g.closed=true}
  g.final=1;g.baseRent=1
  await g.run()
  assert.equal(g.recentRent.size,0)
})

test('Shanghai eight-seat rents accelerate after the eighth showdown day',()=>{
  const g=game('std',8)
  g.final=10;g.baseRent=1
  for(const [day,factor] of [[8,5],[9,8.75],[16,300]]){
    g.round=g.final+day-1
    assert.equal(g.showdownFactor,factor)
  }
  assert.equal(g.raise,null)
})

test('opening rerolls stay within tied groups and the day boundary survives elimination',async()=>{
  for(const mode of ['std','fast']){
    const g=game(mode,6),steps=[],sets=[]
    g.io.online=()=>false
    const totals=[7,4,10,7,4,9, 2,2,11,12, 3,6]
    g.openingDice=()=>{
      const n=totals.shift(),a=Math.min(6,n-1)
      return {dice:[a,n-a],at:Date.now()}
    }
    g.show=async(k,t,ms,h)=>{
      if(k==='openingResult') sets.push(h.active)
      if(k==='lineup') assert.deepEqual(g.snapshot().turnOrder,[2,5,3,0,4,1])
    }
    g.roll=async p=>{steps.push([g.round,p.i]);return [2,3]}
    g.move=async p=>{
      if(steps.length===1)p.out=g.round
      if(steps.length===2)[p.pos,g.players[0].pos]=[12,8]
      if(steps.length===11)g.closed=true
    }
    await g.start()
    assert.deepEqual(sets,[[0,1,2,3,4,5],[0,3,1,4],[0,3]])
    assert.deepEqual(steps,[[1,2],[1,5],[1,3],[1,0],[1,4],[1,1],[2,5],[2,3],[2,0],[2,4],[2,1]])
    assert.equal(totals.length,0)
  }
})

test('one opening roll per seat, with a server fallback and the same dice on reconnect',async()=>{
  const g=game('fast',3)
  g.io.rate=30
  g.io.online=i=>i!==2
  const rolls=[[3,2],[6,6],[1,2]]
  g.openingDice=()=>({dice:rolls.shift(),at:Date.now()})
  g.run=async()=>{}
  const play=g.start()
  const msg={type:'openingRoll',id:g.phase.id}
  assert.equal(g.submit(0,{...msg,dice:[6,6]}),false)
  assert.equal(g.submit(2,msg),false)
  assert.equal(g.submit(0,msg),true)
  assert.equal(g.submit(0,msg),false)
  g.pause()
  assert.equal(g.submit(1,msg),false)
  g.resume()
  assert.equal(g.submit(1,msg),false)
  assert.deepEqual(g.snapshot().phase.rolls.map(r=>r?.dice),[[6,6],undefined,[3,2]])
  await play
  assert.deepEqual(g.snapshot().turnOrder,[0,2,1])
  assert.deepEqual(g.phase.rolls[1].dice,[1,2])
  assert.equal(g.submit(1,msg),false)
})
