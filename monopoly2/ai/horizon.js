// Two moves on a public, static board. Each component is a separate
// opportunity envelope. Choose a fork before averaging the next dice.
export const horizonSize = 16 * 24
const byBoard = new WeakMap()
const kinds = new Set([
  'roll_menu',
  'fork',
  'remote_route',
  'buy',
  'build',
  'construct',
  'coup',
  'monster_target',
  'block_dest',
])
function routes(g, p, n) {
  if (p.selfBlock || p.reverse != null || p.block != null) return g.paths(p, n)
  let cache = byBoard.get(g.m)
  if (!cache) byBoard.set(g.m, (cache = new Map()))
  const k = p.pos + ':' + p.from + ':' + n
  if (!cache.has(k)) cache.set(k, g.paths(p, n))
  return cache.get(k)
}
export function horizon(g, id, d, w) {
  if (!w || !kinds.has(d.category) || !w.some(Boolean)) return
  const p = g.players[id],
    r = g.m.landmarks,
    cat = d.category,
    here = g.lot(p.pos)
  const cap = g.rentLimit(p),
    memo = new Map(),
    fees = new Map(),
    counts = new Map()
  function landing(path, n, cash) {
    const t = g.lot(path.at(-1)),
      site = !!r?.sites[t.i]
    let income = 0
    for (const i of path) income += g.lot(i).type === 'bank' ? g.bankAward : i === 0 ? g.bonus : 0
    if (t.type === 'bank') income += g.bankInterest(cash + income)
    if (/^cash/.test(t.type)) income += g.cashTile
    const funds = cash + income,
      can = t.price > 0 && t.owner < 0 && funds >= g.price(t)
    const key = t.i * 16 + (t.type === 'util' ? n : 0)
    if (!fees.has(key))
      fees.set(
        key,
        t.owner >= 0 && t.owner !== id && !g.allied(p, g.players[t.owner])
          ? g.rent(t, t.type === 'util' ? n : path.length)
          : 0,
      )
    const rent = Math.min(fees.get(key), cap)
    return [
      +can,
      +(can && site),
      +(t.type === 'shop'),
      +/^card/.test(t.type),
      +(income > 0),
      +(t.owner === id),
      +(rent > 0),
      +(rent > funds),
      Math.min(2, rent / Math.max(1, funds)),
      income,
    ]
  }
  function merge(out, a) {
    if (!out) return a
    for (let j = 0; j < a.length; j++) out[j] = j % 9 >= 6 ? Math.min(out[j], a[j]) : Math.max(out[j], a[j])
    return out
  }
  function forecast(origin, cash, slow, depth, fixed) {
    const out = Array(depth * 9).fill(0)
    for (let n = 2; n <= 12; n++) {
      const prob = fixed ? 1 : (6 - Math.abs(n - 7)) / 36
      let best
      for (const path of fixed ? [fixed.path] : routes(g, origin, slow > 0 ? 1 : n)) {
        const a = landing(path, fixed?.n ?? n, cash),
          income = a.pop()
        if (depth === 2) {
          const pos = path.at(-1),
            from = path.at(-2) ?? origin.pos
          const key = [pos, from, cash + income, slow > 1].join('/')
          if (!memo.has(key)) memo.set(key, forecast({ pos, from }, cash + income, slow - 1, 1))
          a.push(...memo.get(key))
        }
        best = merge(best, a)
      }
      if (best) for (let j = 0; j < out.length; j++) out[j] += prob * best[j]
      if (fixed) break
    }
    return out
  }
  const shared = new Map()
  for (const c of d.candidates) {
    const v = c.value
    let t = here,
      fixed,
      cash = p.cash,
      origin = p,
      slow = p.slow || 0
    if (cat === 'remote_route' && typeof v === 'string') {
      const [n, i] = v.split('/').map(Number)
      if (n >= 1 && n <= 12) fixed = { path: routes(g, p, n)[i], n }
    } else if (cat === 'fork') {
      const n = Number(d.text?.match(/(\d+)\s*步/)?.[1])
      if (n >= 1 && n <= 12) fixed = { path: routes(g, p, n)[v], n }
      slow++
    } else if (cat === 'block_dest' && v >= 0 && Number.isInteger(v) && g.lots[v]) t = g.lot(v)
    else if (cat === 'monster_target' && Number.isInteger(v) && v >= 0 && g.lots[v]) t = g.lot(v)
    else if (cat === 'roll_menu' && v === 'reverse' && p.from != null) origin = { ...p, reverse: p.from }
    else if (v && ['buy', 'build', 'construct', 'coup'].includes(cat))
      cash = Math.max(0, cash - (cat === 'buy' ? g.price(t) : cat === 'coup' ? g.coupPrice(t) : g.cost(t)))
    if (fixed && !fixed.path) continue
    if (fixed) t = g.lot(fixed.path.at(-1))
    const key = fixed ? v : origin === p ? cash : 'reverse'
    if (!shared.has(key)) shared.set(key, forecast(origin, cash, slow, 2, fixed))
    const site = !!r?.sites[t.i],
      owner = g.players[t.owner]
    if (owner && r && !counts.has(t.owner)) counts.set(t.owner, g.landmarkIds(owner).length)
    const num = counts.get(t.owner) || 0
    const f = shared
      .get(key)
      .concat(
        +site,
        +(site && t.level >= r.level),
        +(site && num >= r.required - 1),
        +(site && num >= r.required),
        site && owner?.heldSince != null ? (1 + g.round - owner.heldSince) / r.days : 0,
        Math.min(2, cash / Math.max(1, p.cash)),
      )
    let row = c.x.slice(50, 64).findIndex(Boolean)
    if (row < 0) row = v ? 14 : 15
    let z = 0
    for (let j = 0; j < 24; j++) z += w[24 * row + j] * f[j]
    if (d.collectFusion) c.forecast = f
    c.horizonScore = z
  }
}
