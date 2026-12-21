import { pilotChoice } from './pilot.js'

function best(values, score) {
  let result, high = -Infinity
  for (const value of values) {
    const n = score(value)
    if (n > high) { result = value; high = n }
  }
  return result
}

// Replan from the public board whenever control returns, including after an interruption.
export function strategicChoice(g, p, options, bot, data, context = {}) {
  const keys = options.map(o => o[1])
  const normal = () => pilotChoice(g, p, options, bot, data, context)
  const has = k => p.items.includes(k)
  const rivals = g.alive.filter(q => q !== p)
  const rule = g.m.landmarks
  const site = t => !!rule?.sites[t.i]
  const count = q => g.landmarkIds(q).length
  const unit = g.std ? g.bankAward : 1500
  const urgent = t => site(t) && t.level < rule.level && count(p) >= rule.required - 1
  const threat = t => site(t) && t.owner >= 0 && t.owner !== p.i &&
    count(g.players[t.owner]) >= rule.required - 1
  const reserve = has('free') ? 0 : Math.min(p.cash * .17, unit * (g.duel ? 1.4 : .6))
  const takeover = (t, cash) => has('coup') && g.coupPrice(t) <= cash &&
    (threat(t) || (site(t) && count(p) >= rule.required - 1) ||
      (!g.std && (g.full(t,p.i) || g.full(t) || t.type === 'rail')))

  if (context.rent != null) {
    const owner = g.players[context.owner]
    const free = keys.includes('free')
    const bill = context.rent
    if (free && ((!owner && p.cash < bill) || (owner && g.lot(p.pos).building === '大饭店'))) return 'free'
    if (owner && keys.includes(owner.i)) {
      const eligible = rivals.filter(q => q !== owner && keys.includes(q.i) &&
        !q.items.includes('free') && !g.allied(q,owner))
      const target = best(eligible, q => {
        const due = g.collectibleRent(q, bill)
        return (due > q.cash ? 6 : 0) + g.mine(q).length + 3 * due / Math.max(1,due + q.cash)
      })
      if (target && (g.mine(target).length || target.cash < bill)) return target.i
      if (!owner.items.includes('free')) return owner.i
    }
    if (free && (bill >= p.cash * .2 || bill >= g.cardPrice('free'))) return 'free'
    return -1
  }

  // Value the last escape more than a second copy. Stock is the current public offer.
  if (data.shop || data.swap) {
    const values = {free:145,remote:132,steal:120,redirect:118,equal:115,monster:110,
      reverse:98,ally:94,block:88,slow:85,coup:75,frame:64,pardon:59,revenge:45}
    if (rule && (count(p) >= 2 || rivals.some(q => count(q) >= 3))) {
      values.coup = 129
      values.monster = 140
    }
    const scoreCard = (k,held=false) => {
      const copies = p.items.filter(x => x === k).length - Number(held)
      const penalty = ['free','remote','steal'].includes(k) ? 21 : 55
      return values[k] - copies * penalty
    }
    const slots = p.items.map((_,i) => i)
    const drop = best(slots, i => -scoreCard(p.items[i],true))
    const threshold = p.items.length < 5 ? 0 : scoreCard(p.items[drop],true)
    if (data.swap) return scoreCard(context.incoming) > threshold ? drop : -1
    const wanted = keys.filter(k => k && !context.declined?.has(k) &&
      scoreCard(k) > Math.max(82,threshold) && (k === 'free' || p.cash >= g.cardPrice(k) + reserve))
    return best(wanted, k => scoreCard(k) - 7 * g.cardPrice(k) / unit) ?? 0
  }
  if (data.sale) {
    const assets = g.mine(p).filter(t => keys.includes(t.i))
    if (!assets.some(t => site(t))) return -1
    return best(assets, t => {
      const refund = g.saleCosts(t).at(-1) / 2
      return refund / (1 + g.rent(t) + (site(t) ? 20 * unit : 0))
    })?.i ?? -1
  }
  if (data.coup) return takeover(context.lot, p.cash) ? 1 : normal()
  if (context.cost != null) {
    const t = g.lot(p.pos)
    if (context.cost > p.cash) return 0
    if (t.owner < 0) return 1
    if (!urgent(t)) {
      if (g.std && (t.level >= 3 || (g.duel && t.level >= 2))) return 0
      if (g.duel && g.growthEvery - g.duel % g.growthEvery <= 1 && t.level) return 0
      if (p.cash - context.cost < reserve && !site(t)) return 0
    }
    return data.construction ? (keys.includes('商业中心') ? '商业中心' : keys[1]) : 1
  }
  if (context.card === 'monster') {
    const lots = keys.filter(i => i >= 0).map(i => g.lots[i])
    return best(lots, t => (threat(t) ? 100 * unit : 0) + g.rent(t) *
      (t.building === '商业中心' ? 2 : 1) + t.price * (1 + t.level))?.i ?? -1
  }

  // Price a landing with the actual route income and the resources left for defence.
  function score(path, steps) {
    let gain = 0
    for (const i of path) gain += (g.lot(i).type === 'bank' ? g.bankAward : 0) + (!i ? g.bonus : 0)
    const cash = p.cash + gain
    const t = g.lot(path.at(-1))
    if (t.price) {
      if (t.owner < 0) {
        if (cash < g.price(t)) return gain
        const chain = t.type === 'prop' && g.group(t).some(x => x.owner === p.i)
        return gain + t.price * (g.full(t,p.i) ? 3 : chain ? 1.8 : 1.1) + (site(t) ? unit : 0)
      }
      if (t.owner === p.i) {
        if (g.capped(t) || !['prop','big'].includes(t.type) || t.level >= g.maxLevel ||
            cash < g.cost(t) || (g.std && t.level >= 3)) return gain
        return gain + (urgent(t) ? 10 : g.duel ? .2 : site(t) ? 2 : 1) * unit
      }
      if (takeover(t,cash)) return gain + (threat(t) ? 12 : 4) * unit
      if (g.allied(p,g.players[t.owner])) return gain
      const rent = Math.min(g.rentLimit(p,gain), g.rent(t,steps) * (t.building === '商业中心' ? 2 : 1))
      if (has('free') || (has('redirect') && rent >= g.highRent && !g.players[t.owner].items.includes('free')))
        return gain - Math.min(rent,g.duel ? unit * 2 : unit)
      return gain - rent - (rent > cash ? 4 * unit : 0)
    }
    if (t.type === 'bank') return gain + g.bankInterest(cash)
    if (t.type.startsWith('cash')) return gain + g.cashTile
    if (t.type.startsWith('card')) return gain + (+t.type.at(-1) || 1) * unit * (p.items.length < 4 ? (g.duel ? 4 : 2.2) : 1)
    if (t.type === 'shop') return gain + (p.items.length < 4 && cash > unit ? unit * (g.duel ? 5 : 2.4) : 0)
    if (t.type === 'tax') return gain - t.amount
    return gain - (['hospital','gotojail'].includes(t.type) ? 2 * unit : 0)
  }
  const future = new Map()
  function route(path, steps) {
    const pos = path.at(-1), from = path.at(-2) ?? p.pos
    const key = pos + '/' + from
    if (!future.has(key)) {
      let mean = 0
      for (let n = 2; n <= 12; n++) {
        const paths = g.paths({pos,from},n)
        mean += (6 - Math.abs(7-n)) * Math.max(...paths.map(r => score(r,n))) / 36
      }
      future.set(key,mean)
    }
    return score(path,steps) + .38 * future.get(key)
  }
  if (data.routes) return best(data.routes, r => route(r.path,r.steps)).key
  if (data.fork) return best(keys, i => route(data.paths[i],data.steps))
  if (data.headingRoutes || context.card === 'slow' || context.card === 'block' || context.blockTarget === p) {
    const exits = g.m.next(p.pos,p.from)
    const first = best(exits,i => score([i],1))
    const second = first == null ? [] : g.m.next(first,p.pos)
    const goal = i => {
      const t = g.lot(i)
      return (t.owner === p.i && urgent(t) && p.cash >= g.cost(t)) ||
        (t.price && t.owner >= 0 && t.owner !== p.i && takeover(t,p.cash)) ||
        (t.owner < 0 && site(t) && p.cash >= g.price(t))
    }
    if (context.blockTarget === p) return first ?? bot
    if (data.headingRoutes && g.std) {
      if (keys.includes('equal') && rivals.some(q => q.cash - p.cash > 2 * unit)) return 'equal'
      if (keys.includes('monster') && g.lots.some(t => t.level && threat(t))) return 'monster'
      if (keys.includes('steal') && rivals.some(q => q.items.includes('free') || q.items.includes('remote'))) return 'steal'
    }
    if (first != null) {
      const double = second.some(goal) && score([first],1) >= 0
      const slow = !p.slow && !p.slowGuard && (double || goal(first))
      const block = p.block == null && goal(first)
      if (data.headingRoutes) {
        if (double && slow && keys.includes('slow')) return 'slow'
        if (block && keys.includes('block')) return 'block'
        if (slow && keys.includes('slow')) return 'slow'
        if (keys.includes('monster') && g.lots.some(t => t.level && threat(t))) return 'monster'
        if (keys.includes('remote') && !p.slow && p.block == null) {
          let high = -Infinity, mean = 0
          for (let n = 1; n <= 12; n++) {
            const value = Math.max(...g.paths(p,n).map(path => score(path,n)))
            high = Math.max(high,value)
            mean += (6 - Math.abs(n-7)) * value / 36
          }
          if (high - mean >= 2 * unit || mean < 0) return 'remote'
        }
      } else if (keys.includes(p.i) && (context.card === 'slow' ? slow : block)) return p.i
    }
  }
  const pick = normal()
  if (data.headingRoutes && g.std && pick === 'remote' && p.items.length < 4) return 'roll'
  return pick
}
