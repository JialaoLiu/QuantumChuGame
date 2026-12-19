// Public-safe incumbent hosted baseline derived from pilot.js for Alpha-line residual training.
// Opponent hand reads were removed: control, steal targeting and frame targeting use public cash/titles only.
// Buffer scales with the worst visible bill. Land, build and fees weight destinations.
// Trade: 0 key sites, 1 also developed lots, 2 any affordable deed.
// Attack: 2 additionally targets the most dangerous reachable property.
// Collect favors drawing more tools; forecast prices a follow-up stop and liquidation;
// conserve defers upgrades to the free growth cycle in a showdown.
export const styles = {
  std: {
    collect: true,
    forecast: false,
    conserve: false,
    buffer: 0.06,
    land: 1.45,
    build: 0.68,
    fees: 1,
    waive: 0.09,
    deck: 'balanced',
    trade: 0,
    attack: 1,
    reverse: 0.03,
    equal: 0.18,
    shop: 60,
  },
  dubai: {
    collect: true,
    forecast: false,
    conserve: false,
    buffer: 0.06,
    land: 1.45,
    build: 0.68,
    fees: 1,
    waive: 0.09,
    deck: 'balanced',
    trade: 0,
    attack: 1,
    reverse: 0.03,
    equal: 0.18,
    shop: 60,
  },
  venice: {
    collect: true,
    forecast: true,
    conserve: true,
    buffer: 0,
    land: 1.8,
    build: 1,
    fees: 1,
    waive: 0.1,
    deck: 'aggressive',
    trade: 2,
    attack: 1,
    reverse: 0.1,
    equal: 0.28,
    shop: 60,
  },
  fast: {
    collect: true,
    forecast: false,
    conserve: false,
    buffer: 0,
    land: 1.4,
    build: 1.4,
    fees: 1.7,
    waive: 0.1,
    deck: 'aggressive',
    trade: 1,
    attack: 2,
    reverse: 0.02,
    equal: 0.28,
    shop: 92,
  },
}
// Relative card priority for offers, duplicates and replacements.
const ranks = {
  balanced: {
    remote: 100,
    free: 98,
    steal: 95,
    equal: 94,
    monster: 92,
    redirect: 90,
    block: 86,
    reverse: 80,
    slow: 75,
    ally: 70,
    coup: 65,
    frame: 60,
    pardon: 50,
    revenge: 40,
  },
  aggressive: {
    remote: 100,
    steal: 99,
    monster: 98,
    equal: 96,
    free: 92,
    redirect: 91,
    reverse: 90,
    block: 85,
    slow: 80,
    coup: 79,
    ally: 61,
    pardon: 45,
    frame: 40,
    revenge: 35,
  },
}
function best(list, score) {
  let pick,
    high = -Infinity
  for (const x of list) {
    const n = score(x)
    if (n > high) {
      pick = x
      high = n
    }
  }
  return pick
}
export function play(g, p, options, bot, data, context, cfg, plan) {
  const { collect: supply, forecast: foresight, conserve: economy } = cfg
  const keys = options.map((o) => o[1]),
    rivals = g.alive.filter((q) => q !== p)
  const unit = g.std ? 6000 : 2000
  const rank = supply
    ? {
        ...ranks[cfg.deck],
        remote: 115,
        free: 108,
        reverse: 98,
        steal: 102,
        equal: 96,
        redirect: g.std ? 101 : 80,
        coup: g.std ? 95 : 90,
      }
    : { ...ranks[cfg.deck] }
  Object.assign(rank, cfg.cards)
  const price = (t) => g.price(t)
  const max = g.maxLevel
  const develop = (t, cash) =>
    ['prop', 'big'].includes(t.type) && t.level < max && !g.capped(t) && cash >= g.cost(t)
  const acquire = (t, cash) => t.price && t.owner < 0 && cash >= price(t)
  function strategic(t) {
    if (!g.std && t.type === 'prop') {
      if (g.full(t, p.i)) return 3.2
      return g.group(t).some((o) => o !== t && o.owner === p.i) ? 1.6 : 1
    }
    return 1
  }
  function takeover(t, cash) {
    const cost = g.coupPrice(t)
    if (cash < cost) return false
    if (economy && g.std) return false
    if (!g.std && supply && (t.type === 'rail' || g.full(t, p.i) || g.full(t))) return true
    if (cfg.trade === 2) return true
    if (cfg.trade === 1) return t.level >= 2
    return !g.std && t.type === 'prop' && (g.full(t, p.i) || g.full(t))
  }
  const income = (path) => {
    let value = 0
    for (const i of path) value += g.lot(i).type === 'bank' ? g.bankAward : !i ? g.bonus : 0
    return value
  }
  const caps = new Map()
  const waiver = p.items.includes('free')
  const redirect = p.items.includes('redirect')
  const controlNext = p.items.includes('block') || p.items.includes('slow')
  const lethalAt = foresight ? p.cash + g.recovery(p) : Infinity
  // The next roll has 36 equally likely outcomes. Reuse identical landing quotes.
  const cache = new Map()
  function assess(path, d) {
    const end = path[path.length - 1],
      gain = income(path)
    // Only utility rents depend on the roll. Prices are constant in this rule set.
    const key = (gain * 16 + (g.lot(end).type === 'util' ? d : 0)) * 1024 + end
    let v = cache.get(key)
    if (!v) cache.set(key, (v = quote(path, d, gain)))
    return v
  }
  function quote(path, d, gain = income(path)) {
    const t = g.lot(path[path.length - 1]),
      cash = p.cash + gain
    let rent = 0,
      utility = 0
    if (t.price && t.owner >= 0 && t.owner !== p.i && !g.allied(p, g.players[t.owner])) {
      if (!caps.has(gain)) caps.set(gain, g.rentLimit(p, gain))
      const raw = g.rent(t, d)
      rent = Math.min(caps.get(gain), raw * (t.building === '商业中心' ? 3 : 1))
      utility = -Math.min(rent, raw * (t.building === '商业中心' ? 2 : 1))
      if (foresight && rent) {
        if (waiver || (redirect && raw >= g.highRent)) utility = Math.max(utility, -unit * 0.8)
        else if (rent > lethalAt + gain) utility -= unit * 12
        else if (rent > cash) utility -= unit
      }
    } else if (t.owner === p.i && develop(t, cash)) {
      utility = cfg.build * (t.price + 1000) * strategic(t)
      if (g.std && t.level >= 3) utility *= 0.15
    } else if (acquire(t, cash)) {
      utility = cfg.land * t.price * strategic(t)
      if (!g.std && t.type === 'rail') utility *= 1.5
      if (!g.std && g.full(t, p.i)) utility += 2 * unit
    } else if (t.type === 'bank') utility = cfg.fees * g.bankInterest(cash)
    else if (t.type.startsWith('cash')) utility = cfg.fees * g.cashTile
    else if (t.type.startsWith('card')) utility = +t.type.at(-1) * unit * (p.items.length < 4 ? 0.45 : 0.18)
    else if (t.type === 'shop') utility = p.items.length < 4 ? unit * 0.5 : 0
    else if (t.type === 'tax') utility = -t.amount
    else if (['hospital', 'gotojail', 'minigame'].includes(t.type)) utility = -unit * 0.4
    if (supply) {
      if (t.type.startsWith('card'))
        utility = Number(t.type.at(-1)) * unit * cfg.supply * (p.items.length < 4 ? 1.3 : 0.52)
      if (t.type === 'shop' && cash > unit) utility = unit * cfg.supply * (p.items.length < 4 ? 1.25 : 0.48)
      if (t.type === 'rail' && t.owner < 0 && cash >= price(t)) utility *= 1.55
      if (t.owner === p.i && g.std && t.level >= 3) utility = 0
      if (!g.std && p.items.includes('coup') && t.owner >= 0 && t.owner !== p.i && takeover(t, cash))
        utility = Math.max(utility, unit)
    }
    return { t, rent: Math.max(0, rent - gain), points: utility + gain * cfg.fees }
  }
  // Price a second roll only when choosing between exact destinations.
  function destination(path, d) {
    const stop = assess(path, d)

    const mover = {
      ...p,
      pos: path.at(-1),
      from: path.at(-2) ?? p.pos,
      reverse: null,
      block: null,
      selfBlock: false,
    }
    let next = 0
    for (let j = 2; j <= 12; j++) {
      let top = -Infinity
      for (const r of g.paths(mover, j)) top = Math.max(top, assess(r, j).points)
      next += (Math.max(-unit * 3, Math.min(unit * 2, top)) * (6 - Math.abs(7 - j))) / 36
    }
    if (!foresight) return stop.points + cfg.look * next
    const follow = controlNext ? Math.max(0, ...g.paths(mover, 1).map((r) => assess(r, 1).points)) : 0
    return stop.points + cfg.look * next + 0.24 * Math.min(4 * unit, follow)
  }
  let front
  function outlook(back = false) {
    if (front && !back) return front
    const mover = back ? { ...p, reverse: p.from } : p
    let mean = 0,
      worst = 0,
      target = null,
      pressure = 0
    for (let d = p.slow ? 1 : 2; d <= (p.slow ? 1 : 12); d++) {
      const weight = p.slow ? 1 : (6 - Math.abs(7 - d)) / 36
      let high = -Infinity
      for (const path of g.paths(mover, d)) {
        const { t, rent, points } = assess(path, p.slow ? 12 : d)
        if (rent > worst) {
          target = t
          worst = rent
        }
        high = Math.max(high, points)
      }
      mean += weight * high
      pressure += weight * Math.max(0, -high)
    }
    const result = { mean, worst, target, pressure }
    if (!back) front = result
    return result
  }
  const keep = () => cfg.buffer * Math.min(unit * 3, outlook().worst) * (p.items.includes('free') ? 0.2 : 1)
  const risk = () => outlook().worst > p.cash
  function quality(k, held = false) {
    const extra = p.items.filter((x) => x === k).length - Number(held)
    if (extra > 0) return ['free', 'redirect', 'remote', 'steal'].includes(k) ? rank[k] - 12 * extra : 0
    return k === 'free' && risk() ? 120 : rank[k]
  }
  function drop(k) {
    const val = (i) => quality(p.items[i], true)
    const slot = best(
      p.items.map((_, i) => i),
      (i) => -val(i),
    )
    return slot != null && quality(k) > val(slot) ? slot : -1
  }
  // At a fork an opponent can choose the cheaper exit.
  function control(k, eligible) {
    const allowed = (q) => eligible.includes(q) && (k === 'slow' ? !q.slow && !q.slowGuard : q.block == null)
    const exits = (q) => g.m.next(q.pos, q.from)
    const mine = allowed(p)
      ? exits(p).filter((i) => {
          const t = g.lot(i)
          return (
            (supply &&
              (t.type.startsWith('card') || (t.type === 'shop' && p.cash > unit && p.items.length < 3))) ||
            acquire(t, p.cash - keep()) ||
            (t.owner === p.i && develop(t, p.cash - keep()))
          )
        })
      : []
    const home = mine.length ? { id: p.i, dest: best(mine, (i) => quote([i], 1).points) } : null
    if (home && risk() && !p.items.includes('free')) return home
    const strikes = []
    for (const q of eligible) {
      if (q === p || !allowed(q) || g.allied(p, q)) continue
      const paths = exits(q)
      const amount = Math.min(
        ...paths.map((i) => {
          const t = g.lot(i)
          if (t.owner !== p.i) return 0
          return g.collectibleRent(q, g.rent(t, 1))
        }),
      )
      if (!amount) continue
      const lethal =
        amount > q.cash + g.recovery(q) + (g.std && !g.duel ? Math.max(0, g.creditLimit - q.borrowed) : 0)
      if (lethal || amount >= unit * 0.7)
        strikes.push({ id: q.i, dest: paths[0], score: lethal ? 1e8 + g.recovery(q) : amount })
    }
    return best(strikes, (x) => x.score) || home
  }
  function target(k, eligible) {
    if (k === 'block' || k === 'slow') return control(k, eligible)?.id ?? -1
    if (k === 'equal') {
      const q = best(eligible, (q) => q.cash)
      return q &&
        q.cash > p.cash + 1 &&
        ((risk() && !p.items.includes('free')) || q.cash - p.cash >= unit * cfg.equal * 3)
        ? q.i
        : -1
    }
    if (k === 'ally') {
      const { target: t, worst } = outlook()
      return t && worst >= Math.min(unit * 0.7, p.cash * 0.35) && eligible.includes(g.players[t.owner])
        ? t.owner
        : -1
    }
    if (k === 'steal') {
      return (
        best(
          eligible.filter((q) => q !== p),
          (q) => q.cash,
        )?.i ?? -1
      )
    }
    if (k === 'frame')
      return (
        best(
          eligible.filter((q) => q !== p && !q.skip && !g.allied(p, q)),
          (q) => g.worth(q),
        )?.i ?? -1
      )
    return -1
  }
  if (data.headingRoutes) {
    plan.key = null
    if (keys.length === 1) return 'roll'
    const has = (k) => keys.includes(k)
    if (cfg.earlySteal && has('steal')) return 'steal'
    if (has('equal') && target('equal', rivals) >= 0) return 'equal'
    const plans = ['block', 'slow']
      .filter(has)
      .map((k) => ({ k, t: control(k, [p, ...rivals]) }))
      .filter((x) => x.t)
    const strike = plans.find((x) => x.t.id !== p.i)
    if (strike && !risk()) return strike.k
    if (has('ally') && target('ally', rivals) >= 0 && outlook().pressure > unit * 0.15) return 'ally'
    if (has('remote') && !p.slow && cfg.combo) {
      let score = -Infinity,
        key
      for (let n = 1; n <= 12; n++) {
        const paths = g.paths(p, n)
        for (let j = 0; j < paths.length; j++) {
          const path = paths[j],
            value = destination(path, n)
          if (value > score) {
            score = value
            key = [n, j, path.at(-1)].join('/')
          }
        }
      }
      if (key && (score > outlook().mean + unit * cfg.gate || risk())) {
        plan.key = key
        return 'remote'
      }
    }
    if (foresight && has('remote') && !p.slow) {
      let top = -Infinity
      for (let n = 1; n <= 12; n++) for (const path of g.paths(p, n)) top = Math.max(top, assess(path, n).points)
      if (top > outlook().mean + unit * 1.5 || outlook().pressure > unit * 0.4) return 'remote'
    }
    if (plans.length) return plans[0].k
    if (has('reverse') && p.from != null && !p.slow && outlook(true).mean > outlook().mean + unit * cfg.reverse)
      return 'reverse'
    if (has('remote') && risk()) return 'remote'
    if (has('monster')) return 'monster'
    if (has('steal') && target('steal', rivals) >= 0) return 'steal'
    if (has('remote') && (!foresight || outlook().mean < unit * 0.6 || p.items.length >= 4 || p.slow))
      return 'remote'
    for (const k of ['ally', 'frame']) if (has(k) && target(k, rivals) >= 0) return k
    return 'roll'
  }
  if (data.routes && plan.key) {
    const key = plan.key
    plan.key = null
    if (data.routes.some((r) => r.key === key)) return key
  }
  if (data.routes) return best(data.routes, (r) => destination(r.path, r.steps))?.key ?? 0
  if (data.fork) return best(keys, (i) => destination(data.paths[i], data.steps))
  if (context.card === 'monster') {
    const choices = keys.filter((i) => i >= 0).map((i) => g.lot(i))

    return (
      best(choices, (t) => g.rent(t) * strategic(t) + (cfg.attack === 2 && t === outlook().target ? 1e6 : 0))?.i ??
      -1
    )
  }
  if (context.card)
    return target(
      context.card,
      g.alive.filter((q) => keys.includes(q.i)),
    )
  if (context.blockTarget) return control('block', [context.blockTarget])?.dest ?? bot
  if (data.shop) {
    const available = keys.filter(
      (k) =>
        k &&
        !context.declined?.has(k) &&
        quality(k) >= cfg.cut &&
        g.cardPrice(k) + (k === 'free' && risk() ? 0 : keep()) <= p.cash &&
        (p.items.length < 5 || drop(k) >= 0),
    )
    return best(available, quality) || 0
  }
  if (data.swap) return drop(context.incoming)
  if (context.rent) {
    if (keys.includes(context.owner)) return context.owner
    return keys.includes('free') && context.rent > Math.min(p.cash, Math.max(unit * 0.4, p.cash * cfg.waive))
      ? 'free'
      : -1
  }
  if (data.portraits === 'redirect') {
    const pool = rivals.filter((q) => keys.includes(q.i))
    if (keys.includes('pardon')) return 'pardon'
    if (pool.length) return pool.find((q) => q.i === context.attacker)?.i ?? best(pool, (q) => q.cash).i
    return keys.includes('revenge') ? 'revenge' : -1
  }
  if (data.coup) {
    const t = context.lot
    return Number(takeover(t, p.cash - keep()))
  }
  if (context.cost != null) {
    const t = g.lot(p.pos)
    if (p.cash < context.cost + keep() || (t.owner === p.i && t.level >= 3 && g.std && context.cost > t.price * 3))
      return 0

    if (g.std && t.owner === p.i && ((supply && t.level >= 3) || (economy && t.level >= 2 && g.duel))) return 0
    if (data.construction && cfg.hotel && keys.includes('大饭店')) return '大饭店'
    if (data.construction) return keys.includes('商业中心') ? '商业中心' : keys[1]
    return 1
  }
  // Keep the default for blind draws, forced sales and rescue loans.
  return bot
}
