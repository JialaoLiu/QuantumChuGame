import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, deck, bag, guideData, funds, choices, defaultLimit, showdownRules, weights } from '../game.js'

const CITIES = ['dubai', 'venice']
const ALL = ['std', ...CITIES]
const NAMES = ['阿甲', '阿乙', '阿丙', '阿丁', '阿戊']

// Rules are exercised through the same public Game methods the server uses. No timers are needed.
function fresh(mode, { n = 5, opening = 60000, duelRound = 25 } = {}) {
  const g = new Game(mode, NAMES.slice(0, n), {
    rate: 1, opening, duelRound, online: () => false, bot: () => false, publish() {},
  })
  g.show = async (kind, text, ms = 1050, data = {}, decision) => decision?.auto
  return g
}

function deedGroups(g) {
  const seen = new Set(), groups = []
  for (const t of g.lots) if (t.type === 'prop' && !seen.has(t.group)) {
    seen.add(t.group)
    groups.push(g.group(t))
  }
  return groups
}

function canonicalOwned(g, type) {
  return g.lots.filter(t => t.type === type && g.m.root[t.i] === t.i)
}

test('city opening presets, age limits and standard rule constants match Shanghai', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8]) {
    assert.deepEqual(choices('dubai', n), choices('std', n))
    assert.deepEqual(choices('venice', n), choices('std', n))
    assert.equal(defaultLimit('dubai', n), defaultLimit('std', n))
    assert.equal(defaultLimit('venice', n), defaultLimit('std', n))
  }
  for (const opening of funds) for (const city of CITIES) {
    const g = fresh(city, { opening }), s = fresh('std', { opening })
    assert.equal(g.players.length, 5)
    assert.ok(g.players.every((p, i) => p.cash === opening && p.cash === s.players[i].cash))
    assert.equal(g.duelRound, defaultLimit(city, 5))
    assert.equal(g.duelRound, s.duelRound)
    for (const key of ['cashTile', 'bankAward', 'bonus', 'highRent', 'creditLimit', 'growthEvery', 'rentEvery', 'maxLevel', 'rentStep'])
      assert.equal(g[key], s[key], city + ' ' + key)
    assert.equal(g.cashTile, 2000)
    assert.equal(g.bankAward, 3000)
  }
  for (const city of CITIES) {
    const g = fresh(city, { opening: 12345 })
    assert.equal(g.players[0].cash, 60000, 'unknown opening uses the map default')
    assert.equal(g.m.cash, fresh('std').m.cash)
  }
})

test('bank crossings, bank interest and both cash tiles match Shanghai in normal play and showdown', async () => {
  const realLand = Game.prototype.land
  for (const mode of ALL) {
    const g = fresh(mode, { n: 2 }), p = g.players[0]
    const banks = g.lots.filter(t => t.type === 'bank')
    assert.ok(banks.length >= 2)
    for (const finale of [0, 1]) {
      g.final = finale
      g.round = finale ? 1 : 1
      g.land = realLand
      for (const bank of banks) {
        // Find an actual legal move that lands on this bank after paying the pass award.
        let landing = null
        for (let pos = 0; pos < g.lots.length && !landing; pos++) for (const from of g.m.links[pos]) {
          const paths = g.paths({ pos, from }, 1), idx = paths.findIndex(path => path[0] === bank.i)
          if (idx >= 0) { landing = { pos, from, idx }; break }
        }
        assert.ok(landing, mode + ' can reach bank ' + bank.i)
        Object.assign(p, { pos: landing.pos, from: landing.from, cash: 20000, debt: 0, slow: 0 })
        assert.equal(g.routeFunds(p, [bank.i]).balance, 20000 + 3000 + Math.min(1500, Math.floor(23000 / 10)))
        await g.move(p, [1, 0, landing.idx])
        const interest = Math.min(1500, Math.floor((20000 + 3000) / 10))
        assert.equal(p.cash, 20000 + 3000 + interest, mode + ' landing bank ' + bank.i + ' finale=' + finale)
      }
      // Passing a bank pays the same award without the landing interest and may pay twice.
      for (const bank of banks) {
        let crossing = null
        for (let len = 2; len <= 9 && !crossing; len++) for (let pos = 0; pos < g.lots.length && !crossing; pos++) for (const from of g.m.links[pos]) {
          const paths = g.paths({ pos, from }, len)
          const idx = paths.findIndex(path => path.includes(bank.i) && path.at(-1) !== bank.i)
          if (idx >= 0) crossing = { pos, from, idx, path: paths[idx] }
          if (crossing) break
        }
        assert.ok(crossing, mode + ' can pass bank ' + bank.i)
        Object.assign(p, { pos: crossing.pos, from: crossing.from, cash: 20000, debt: 0, slow: 0 })
        g.land = async () => {}
        await g.move(p, [crossing.path.length, 0, crossing.idx])
        const paid = crossing.path.filter(i => g.lot(i).type === 'bank').length * 3000
        assert.equal(p.cash, 20000 + paid, mode + ' passing banks ' + crossing.path)
      }
    }
    for (const cashType of ['cash5000', 'cash10000']) {
      const tiles = g.lots.filter(t => t.type === cashType)
      assert.ok(tiles.length > 0, mode + ' has ' + cashType)
      for (const finale of [0, 1]) for (const t of tiles) {
        const q = fresh(mode, { n: 2 }), player = q.players[0]
        q.final = finale; q.round = 1; player.cash = 10000; player.pos = t.i
        await q.land(player, 1)
        assert.equal(player.cash, 12000, mode + ' ' + cashType + ' ' + t.i + ' finale=' + finale)
      }
    }
  }
})

test('property prices, upgrade schedule, sale basis and coup price follow Shanghai tables on every deed', () => {
  const s = fresh('std'), sp = s.lots.find(t => t.type === 'prop'), sb = canonicalOwned(s, 'big')[0]
  const propCosts = [0, 1, 2, 3, 4, 5].map(level => s.cost(sp, level))
  const bigCosts = [0, 1, 2, 3, 4, 5].map(level => s.cost(sb, level))
  assert.deepEqual(propCosts, [1000, 1500, 6000, 15000, 35000, 0])
  assert.deepEqual(bigCosts, [2000, 3000, 7000, 18000, 40000, 0])
  for (const mode of ALL) {
    const g = fresh(mode)
    for (const t of g.lots.filter(t => t.type === 'prop' || t.type === 'big')) {
      const table = t.type === 'prop' ? propCosts : bigCosts
      for (let level = 0; level <= 5; level++) {
        t.level = level; t.owner = 2
        assert.equal(g.cost(t), table[level], mode + ' ' + t.type + ' cost at ' + level)
        // On the standard maps floors cost their listed fee; free showdown floors can cost zero.
        const costs = [t.price, ...table.slice(0, level)]
        const expectedCoup = 2 * costs.reduce((a, b) => a + b, 0)
        if (level < 5) assert.equal(g.coupPrice({ ...t, level, costs }), expectedCoup, mode + ' coup ' + t.i + ' L' + level)
      }
    }
  }
})

test('small streets add contiguous owned rents and big-lot rent tables match Shanghai', () => {
  const std = fresh('std')
  const rates = guideData.street
  for (const mode of ALL) {
    const g = fresh(mode)
    const groups = deedGroups(g)
    assert.ok(groups.length >= 12)
    for (const street of groups) {
      assert.ok(street.every(t => t.type === 'prop' && t.price > 0 && t.group === street[0].group))
      for (let left = 0; left < street.length; left++) for (let right = left; right < street.length; right++) {
        g.final = 0; g.lots.forEach(t => { t.owner = -1; t.level = 0; t.costs = [] })
        let expected = 0
        for (let j = 0; j < street.length; j++) {
          const t = street[j]
          t.owner = j >= left && j <= right ? 0 : -1
          t.level = (j * 2 + 1) % 6
          if (t.owner === 0) expected += t.price * rates[t.level]
        }
        for (let j = left; j <= right; j++) assert.equal(g.rent(street[j]), Math.round(expected), mode + ' street ' + street[0].group + ' ' + left + '..' + right + ' at ' + j)
      }
      // Showdown multiplies the same contiguous sum; gaps still stop the chain.
      g.lots.forEach(t => { t.owner = -1; t.level = 0; t.costs = [] })
      street.forEach((t, j) => { t.owner = 0; t.level = j % 6 })
      const base = street.reduce((sum, t) => sum + t.price * rates[t.level], 0)
      for (const day of [1, 4, 5, 9, 10, 15, 16, 25]) {
        g.final = 1; g.round = day
        assert.equal(g.duel, day)
        assert.equal(g.rent(street.at(-1)), Math.round(base * Math.round(g.factorAt(day) * 100) / 100), mode + ' showdown street ' + street[0].group + ' day ' + day)
        assert.equal(g.rent(street.at(-1)), Math.round(base * g.duelRent(day)))
      }
    }
    g.final = 0
    for (const kind of ['商业中心', '大饭店']) {
      const table = kind === '商业中心' ? guideData.mall : guideData.hotel
      assert.equal(table.length, 6)
      for (const t of canonicalOwned(g, 'big')) for (let level = 0; level <= 5; level++) {
        Object.assign(t, { owner: 1, level, building: kind, costs: Array(level + 1).fill(t.price) })
        for (const finale of [0, 1, 2]) {
          g.final = finale ? 1 : 0; if (finale) g.round = finale
          assert.equal(g.rent(t), Math.round(t.price * table[level] * (finale ? g.duelRent(finale) : 1)), mode + ' ' + kind + ' L' + level + ' ' + t.name + ' showdown=' + finale)
        }
        const twins = g.lots.filter(x => g.lot(x.i) === t && x.i !== t.i)
        assert.ok(twins.length > 0)
        for (const x of twins) {
          assert.equal(g.lot(x.i), t)
          assert.deepEqual(g.snapshot().lots[x.i], g.snapshot().lots[t.i], 'both cells show the same deed owner, level and rent')
        }
      }
    }
  }
  // This baseline is not a target value for the cities: it guards the shared schedule read above.
  const ref = std.lots.find(t => t.type === 'prop'); ref.owner = 0
  assert.equal(std.rent(ref), Math.round(ref.price * rates[0]))
})

test('buying and upgrading a small street or big landmark uses the Shanghai costs and building rules', async () => {
  const reference = fresh('std')
  const refProp = reference.lots.find(t => t.type === 'prop'), refBig = canonicalOwned(reference, 'big')[0]
  const refPropCosts = [0, 1, 2, 3, 4, 5].map(level => reference.cost(refProp, level))
  const refBigCosts = [0, 1, 2, 3, 4, 5].map(level => reference.cost(refBig, level))
  for (const mode of CITIES) {
    const g = fresh(mode, { n: 2 }), p = g.players[0]
    p.cash = 500000; g.round = 1
    const prop = g.lots.find(t => t.type === 'prop'), big = canonicalOwned(g, 'big')[0]
    let bigKind = '大饭店'
    g.choose = async (text, options, bot, data = {}) => {
      if (data.construction) return bigKind
      if (options.some(o => o[1] === 1)) return 1
      return 0
    }
    let before = p.cash
    await g.property(p, prop, 1)
    assert.equal(prop.owner, p.i); assert.equal(prop.level, 0); assert.deepEqual(prop.costs, [prop.price])
    assert.equal(before - p.cash, prop.price); assert.equal(g.rent(prop), prop.price * guideData.street[0])
    for (let level = 1; level <= 5; level++) {
      before = p.cash; const cost = g.cost(prop)
      await g.property(p, prop, 1)
      assert.equal(p.cash, before - cost, mode + ' small upgrade ' + level)
      assert.equal(prop.level, level); assert.equal(cost, refPropCosts[level - 1])
      assert.equal(g.rent(prop), Math.round(prop.price * guideData.street[level]))
    }
    before = p.cash; await g.property(p, prop, 1)
    assert.equal(p.cash, before); assert.equal(prop.level, 5, 'level five cannot be upgraded twice')
    for (const kind of ['商业中心', '大饭店']) {
      bigKind = kind
      const lot = canonicalOwned(g, 'big').find(t => t.owner < 0 && t.building == null)
      // Use the canonical big lot for the first round, then another unowned big deed if one exists.
      const target = lot || canonicalOwned(g, 'big').find(t => t.owner < 0 && t.building == null)
      assert.ok(target)
      before = p.cash; await g.property(p, target, 1)
      assert.equal(target.owner, p.i); assert.equal(target.level, 0); assert.equal(before - p.cash, target.price)
      const table = kind === '商业中心' ? guideData.mall : guideData.hotel
      for (let level = 1; level <= 5; level++) {
        before = p.cash; const cost = g.cost(target)
        await g.property(p, target, 1)
        assert.equal(p.cash, before - cost, mode + ' ' + kind + ' upgrade ' + level)
        assert.equal(target.level, level); assert.equal(target.building, kind); assert.equal(target.rubble, false)
        assert.equal(cost, refBigCosts[level - 1])
        assert.equal(g.rent(target), Math.round(target.price * table[level]))
      }
      before = p.cash; await g.property(p, target, 1)
      assert.equal(p.cash, before); assert.equal(target.level, 5)
    }
  }
})

test('card deck, card prices, draws and shop purchases are identical on all city maps', async () => {
  const std = fresh('std')
  for (const mode of ALL) {
    const g = fresh(mode)
    assert.equal(deck.length, 14)
    assert.equal(Object.keys(guideData.cards).length, deck.length)
    assert.deepEqual([...g.pile].sort(), [...bag].sort(), mode + ' opens with the common 100-card bag')
    assert.deepEqual(Object.fromEntries(deck.map(k => [k, g.cardPrice(k)])), Object.fromEntries(deck.map(k => [k, std.cardPrice(k)])), mode + ' card prices')
    assert.deepEqual(deck.map(k => weights[k]), Object.values(guideData.cards).map(card => card[1]), mode + ' card weights')
    assert.equal(guideData.handLimit, 5)
  }
  for (const mode of ALL) {
    const g = fresh(mode, { n: 2 }), p = g.players[0]
    p.cash = 10000; p.items = []; g.pile = ['steal', 'free']; g.discard = []; g.stock = []
    await g.drawCards(p, 1, '抽卡')
    assert.deepEqual(p.items, ['free'], mode + ' draw one')
    assert.deepEqual(g.pile, ['steal']); assert.equal(p.cash, 10000)
    const q = fresh(mode, { n: 2 }), r = q.players[0], card2 = q.lots.find(t => t.type === 'card2')
    r.cash = 10000; r.items = []; r.pos = card2.i; q.pile = ['block', 'steal', 'remote', 'free']; q.discard = []; q.stock = []
    await q.land(r, 1)
    assert.deepEqual(r.items, ['free', 'remote'], mode + ' stop on 抽卡 draws two')
    assert.deepEqual(q.pile, ['block', 'steal'])
    const a = fresh(mode, { n: 2 }), u = a.players[0]
    u.cash = 10000; u.items = []; a.pile = ['block', 'remote', 'steal', 'free']; a.discard = []; a.stock = []
    let turn = 0
    a.choose = async (text, options, bot, data = {}) => {
      assert.equal(data.shop, true)
      if (turn++ === 0) { assert.ok(options.some(o => o[1] === 'remote')); return 'remote' }
      return 0
    }
    await a.shop(u)
    assert.equal(u.cash, 10000 - a.cardPrice('remote'), mode + ' shop deducts standard price')
    assert.deepEqual(u.items, ['remote']); assert.deepEqual(a.stock, [])
    assert.deepEqual([...a.discard].sort(), ['block', 'free', 'steal'])
    assert.equal(a.pile.length + a.discard.length + u.items.length + a.players[1].items.length, 4)
  }
})

test('jail, hospital, release and both kinds of bankruptcy follow the Shanghai rules on the new layouts', async () => {
  for (const mode of ALL) {
    const g = fresh(mode, { n: 3 }), [p, q] = g.players
    p.cash = 20000; p.items = []; delete p.jailed; p.skip = 0
    const jailTile = g.lots.find(t => t.type === 'jail')
    p.pos = jailTile.i
    await g.land(p, 1)
    assert.deepEqual([p.cash, p.skip, p.jailed || 0, p.stay], [20000, 0, 0, undefined], mode + ' visiting jail is not a sentence')
    q.cash = 20000; q.items = []; delete q.jailed; q.skip = 0
    await g.penalty(q, null)
    assert.equal(q.skip, 2, mode + ' jail skips two turns'); assert.equal(q.jailed, 2); assert.equal(q.stay, 'jail')
    assert.equal(g.lot(q.pos).type, 'jail'); assert.ok(g.m.links[q.pos].includes(q.from)); assert.equal(q.cash, 20000)
    await g.release(q)
    assert.equal(q.stay, undefined); assert.ok(g.m.links[q.pos].includes(q.from)); assert.notEqual(g.lot(q.pos).type, 'jail')
    assert.ok(g.paths(q, 1).length > 0)
    const hospitalTile = g.lots.find(t => t.type === 'hospital')
    p.cash = 10000; p.skip = 0; p.pos = hospitalTile.i; p.from = g.m.links[hospitalTile.i][0]
    await g.land(p, 1)
    assert.equal(p.cash, 9500, mode + ' hospital fee'); assert.equal(p.skip, 1); assert.equal(p.stay, 'hospital'); assert.equal(g.lot(p.pos).type, 'hospital')
    await g.release(p)
    assert.equal(p.stay, undefined); assert.notEqual(g.lot(p.pos).type, 'hospital'); assert.ok(g.paths(p, 1).length > 0)
  }
  for (const mode of ALL) {
    const g = fresh(mode, { n: 3, duelRound: 25 }), [p, creditor] = g.players; g.round = 3
    p.cash = 0; p.items = []; p.debt = g.creditLimit; p.borrowed = g.creditLimit; creditor.cash = 50000
    const result = []
    await g.charge(p, 5000, creditor, p.pos)
    result.push([p.out, p.cash, creditor.cash, p.items.length])
    assert.deepEqual(result, [[3, 0, 50000, 0]], mode + ' empty player goes bankrupt without paying creditor')
    const h = fresh(mode, { n: 3 }), [r, owner] = h.players; h.round = 4; owner.cash = 50000
    const t = h.lots.find(x => x.type === 'prop'); Object.assign(t, { owner: r.i, level: 1, costs: [t.price, 1000] })
    r.cash = 0; r.items = []; r.borrowed = h.creditLimit; r.debt = h.creditLimit
    await h.charge(r, 100000, owner, t.i)
    const refund = 1000 / 2 + t.price / 2
    assert.equal(r.out, 4, mode + ' insolvent owner is eliminated after selling floors and land')
    assert.equal(t.owner, -1); assert.equal(t.level, 0); assert.deepEqual(t.costs, [])
    assert.equal(r.cash, 0); assert.equal(owner.cash, 50000 + refund)
  }
})

test('showdown timing, rent protection, dawn growth and landmark victory match Shanghai', async () => {
  for (const n of [2, 5, 8]) for (const day of [0, 20, 25, 40, 120]) {
    assert.deepEqual(showdownRules('dubai', n, day), showdownRules('std', n, day))
    assert.deepEqual(showdownRules('venice', n, day), showdownRules('std', n, day))
  }
  const profiles = []
  for (const mode of ALL) {
    const g = fresh(mode), [p, q, r, s, t] = g.players
    p.cash = 80000; p.debt = 0; q.cash = 12000; q.debt = 50000; r.cash = 5000; r.debt = 0; s.cash = 30000; s.debt = 0; t.cash = 6000; t.debt = 0
    const gift = g.lots.find(x => x.type === 'prop' && g.lot(x.i) === x)
    Object.assign(gift, { owner: p.i, price: 3000, level: 2, costs: [3000, 1000, 1500] })
    for (const duelDay of [1, 4, 9, 16, 25]) {
      g.final = 1; g.round = duelDay
      profiles.push([mode, duelDay, g.rentPercent, g.duelRent(duelDay), g.rentLimit(p), g.rentLimit(q), g.collectibleRent(p, g.rent(gift))])
    }
  }
  const standardProfile = profiles.filter(row => row[0] === 'std').map(row => row.slice(1))
  for (const mode of CITIES) assert.deepEqual(profiles.filter(row => row[0] === mode).map(row => row.slice(1)), standardProfile, mode + ' showdown protection')
  for (const mode of ALL) {
    const g = fresh(mode), p = g.players[0]
    const rule = g.m.landmarks, std = fresh('std').m.landmarks
    assert.deepEqual({ required: rule.required, level: rule.level, days: rule.days }, { required: std.required, level: std.level, days: std.days })
    assert.equal(Object.keys(rule.sites).length, std.required + 2)
    assert.equal(new Set(Object.keys(rule.sites)).size, 6)
    const sites = Object.keys(rule.sites).map(Number)
    assert.ok(sites.every(i => g.lot(i).i === i && g.lot(i).type === 'big'))
    if (mode !== 'std') assert.ok(sites.every(i => g.lot(i).name === rule.sites[i]))
    for (const i of sites.slice(0, 4)) { g.lot(i).owner = p.i; g.lot(i).level = 3 }
    g.round = 20; g.trackLandmarks(); assert.equal(p.heldSince, 20)
    assert.equal(g.winners(), null)
    g.round = 24; assert.equal(g.winners(), null)
    g.round = 25; assert.deepEqual(g.winners(), [p]); assert.equal(g.winningSites.length, 4)
    g.lot(sites[0]).level = 2; g.trackLandmarks(); assert.equal(p.heldSince, null, mode + ' losing one level cancels the hold')
    g.round = 26; assert.equal(g.winners(), null)
    // Every fourth showdown day raises every owned, uncapped prop and big lot once, including free floors.
    const h = fresh(mode), own = h.players[0]
    const prop = h.lots.find(x => x.type === 'prop'), big = canonicalOwned(h, 'big')[0], maxed = canonicalOwned(h, 'big')[1]
    Object.assign(prop, { owner: own.i, level: 1, costs: [prop.price, 1000] })
    Object.assign(big, { owner: own.i, level: 0, building: null, costs: [big.price] })
    Object.assign(maxed, { owner: own.i, level: 5, costs: [maxed.price, ...refCosts()] })
    h.final = 1; h.round = 8
    await h.showdownDawn(false)
    assert.equal(prop.level, 2); assert.deepEqual(prop.costs, [prop.price, 1000, 0])
    assert.equal(big.level, 1); assert.ok(big.building); assert.equal(big.costs.at(-1), 0)
    assert.equal(maxed.level, 5); assert.equal(maxed.costs.length, 6)
  }
})

function refCosts() { return [2000, 3000, 7000, 18000, 40000] }

test('city landmarks and tiles expose complete distinct short display labels without overflow', () => {
  for (const mode of CITIES) {
    const g = fresh(mode), m = g.m, labels = []
    assert.equal(m.data.length, 134)
    assert.ok(m.data.every(([type, name, value, group]) => typeof type === 'string' && typeof name === 'string' && name.length > 0))
    for (const [i, [type]] of m.data.entries()) {
      if (!['prop', 'big'].includes(type)) continue
      const name = m.frontage?.[i]; assert.ok(name, mode + ' missing frontage at ' + i)
      const label = m.shortNames[name] || name
      assert.ok([...label].length <= 5, mode + ' long label ' + label)
      labels.push(label)
      assert.ok(g.price(g.lots[i]) > 0, mode + ' missing price at ' + i)
    }
    assert.equal(new Set(labels).size, labels.length, mode + ' duplicate visible deed labels')
  }
})
