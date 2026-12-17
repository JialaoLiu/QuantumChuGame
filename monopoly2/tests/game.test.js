import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, bag } from '../game.js'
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
    assert.ok(!path.includes(0) && !path.includes(60))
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
  assert.equal(g.rent(t), 2880)
  q.pos = 3
  await g.land(q, 1)
  assert.ok(q.skip >= 1 && q.skip <= 3)
  assert.equal(q.cash, 20000 - 2880 * q.skip)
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
  test(mode + ' opening, timeout, takeover and actual invested cost', async () => {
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
    p.items = ['block', 'slow', 'steal']
    q.items = ['free']
    script(g, 'block', 1, 'slow', 1, 'steal', 1, 'free')
    for (let i = 0; i < 3; i++) await g.roll(p)
    assert.equal(q.slow, 3)
    assert.ok(Number.isInteger(q.block))
    assert.deepEqual(p.items, ['free'])
    await g.roll(p)
    assert.ok(p.shield)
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
  await g.charge(p, 2000, q)
  assert.equal(t.owner, -1)
  assert.equal(p.out, g.round)
  assert.equal(q.cash, 37700)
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
test('2 to 8 players finish with one winner, legal balances and no bankrupt owner', async () => {
  for (const mode of ['fast', 'std'])
    for (let n = 2; n <= 8; n++) {
      const g = game(mode, n)
      g.io.online = () => false
      g.io.bot = () => true
      g.show = async () => {}
      await g.run()
      assert.equal(g.phase.kind, 'end')
      assert.equal(g.alive.length, 1)
      assert.ok(g.players.every((p) => Number.isFinite(p.cash) && p.cash >= 0))
      assert.ok(g.lots.every((t) => t.owner < 0 || !g.players[t.owner].out))
      assert.ok(!g.players[g.phase.winner].out)
    }
})
test('remote overrides one slow turn, redirected fines, timeout and private shop prices', async () => {
  const g = game('fast'),
    [p, q] = g.players
  p.slow = 3
  p.items = ['remote']
  script(g, 'remote', 3, 0)
  await g.move(p, await g.roll(p))
  assert.deepEqual([p.slow, p.pos], [2, 3])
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
test('allies pay no rent until expiry, timeout never consumes reaction cards', async () => {
  const g = game(),
    [p, q] = g.players,
    t = g.lot(12)
  p.items = ['ally']
  q.items = ['redirect', 'revenge', 'pardon']
  t.owner = 1
  script(g, 'ally', 1)
  await g.roll(p)
  await g.property(p, t, 1)
  assert.equal(p.cash, 20000)
  g.round += 3
  await g.property(p, t, 1)
  assert.equal(p.cash, 18200)
  await g.penalty(q, p)
  assert.equal(q.skip, 2)
  assert.equal(q.items.length, 3)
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
  await g.charge(p, 30751, q)
  assert.equal(q.cash, 50750)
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

test('time limit closes only after all live seats, ranks holdings once and handles tied bankruptcies', async () => {
  for (const mode of ['std', 'fast']) {
    const g = game(mode, 5)
    assert.equal(g.minutes, 60)
    const [a, b, c, d, e] = g.players
    d.out = e.out = 1
    d.exitOrder = 1
    e.exitOrder = 2
    d.cash = e.cash = 0
    Object.assign(
      g.lots.find((t) => t.type === 'prop'),
      { owner: 1, level: 1, costs: [3000, 1000] },
    )
    c.cash += 3000
    const turns = []
    g.roll = async (p) => {
      turns.push(p.i)
      g.deadline = Date.now()
      return [1, 1]
    }
    g.show = g.move = async () => {}
    await g.run()
    assert.deepEqual(turns, [0, 1, 2])
    assert.equal(g.worth(b), a.cash + 4000)
    assert.ok(g.phase.timed)
    assert.deepEqual(g.phase.order, [1, 2, 0, 4, 3])
  }
  for (const minutes of [0, 30, 60]) {
    const g = new Game('std', ['A', 'B'], { minutes })
    assert.equal(g.deadline === null, !minutes)
    if (minutes) assert.equal(Math.round((g.deadline - Date.now()) / 60000), minutes)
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
      deadline = g.deadline
    for (const v of [1, 'monster', -1, {}, { cash: 1, pos: 10, target: 1 }, null, ['roll']])
      assert.equal(g.answer(0, id, v), false)
    assert.equal(g.answer(1, id, 'roll'), false)
    time += 14999
    g.pause()
    time += 2000
    g.resume()
    assert.equal(g.deadline, deadline + 2000)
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
  p.cash = 500
  const before = q.cash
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
  assert.ok(p.skip >= 4 && p.skip <= 6)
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
  await g.charge(p, 5000, q)
  assert.equal(sales, 2)
  assert.ok(p.out)
  assert.equal(g.worth(p), 0)
  assert.equal(q.cash, 22300)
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
    const tile = g.lots.find((t) => t.type === 'card1')
    g.show = async () => {}
    for (let i = 0; i < 20; i++) {
      p.pos = tile.i - 1
      p.from = p.pos - 1
      g.paths = () => [[tile.i]]
      await g.move(p, [1, 0])
    }
    assert.equal(p.items.length, 20)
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
    assert.equal(g.snapshot().players[0].goods.length, 24)
    assert.deepEqual(p.items.slice(20), bought)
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
    assert.equal(p.items.length, 24)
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
test('every instant event has the same map label and never grants inventory', async () => {
  for (const mode of ['fast', 'std']) {
    const g = game(mode),
      p = g.players[0]
    script(g)
    for (const t of g.lots.filter((t) =>
      ['chance', 'fate', 'fortune', 'quiz', 'minigame'].includes(t.type),
    )) {
      assert.equal(t.name, '机会')
      p.pos = t.i
      await g.land(p, 1)
      assert.deepEqual(p.items, [])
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
  assert.equal(p.cash, 20000 - Number(price.slice(1).replaceAll(',', '')))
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
