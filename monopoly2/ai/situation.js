// Public board only. Recompute once per choice, never cache across turns.
export const situationSize = 512
const neutral = new Float64Array(situationSize)
const group = (c) => {
  for (let i = 0; i < 14; i++) if (c.x[50 + i]) return i
  return c.value ? 14 : 15
}
export function situation(g, id, d, weights = neutral) {
  const p = g.players[id],
    r = g.m.landmarks,
    me = g.std ? 60000 : 12000
  const profiles = g.players.map((q) => [0, 0, 0, 0]),
    sites = new Set()
  let plots = 0,
    empty = 0,
    emptySites = 0
  for (const t of g.lots) {
    if (!t.price || g.lot(t.i) !== t) continue
    plots++
    if (t.owner < 0) empty++
    if (!r?.sites[t.i]) continue
    sites.add(t.i)
    if (t.owner < 0) {
      emptySites++
      continue
    }
    const v = profiles[t.owner]
    v[0]++
    v[1] += Math.min(t.level, r.level)
    v[2] += +(t.level >= r.level)
  }
  let rivals = [0, 0, 0, 0]
  for (const q of g.players) {
    const v = profiles[q.i]
    if (r) {
      v[0] /= r.required
      v[1] /= r.required * r.level
      v[2] /= r.required
      if (q.heldSince != null) v[3] = Math.min(1, (1 + g.round - q.heldSince) / r.days)
    }
    if (q.i !== id && !q.out) rivals = rivals.map((n, i) => Math.max(n, v[i]))
  }
  const reach = new Map()
  let buy = 0,
    open = 0,
    exposure = 0,
    forced = 0,
    peak = 0
  const buyable = new Set()
  for (let n = 1; n <= 12; n++) {
    const mass = (6 - Math.abs(7 - n)) / 36
    let min = Infinity,
      max = 0,
      can = false
    for (const path of g.paths(p, n)) {
      const t = g.lot(path.at(-1))
      if (!t) continue
      if (!reach.has(t.i)) reach.set(t.i, n)
      if (t.price && t.owner < 0) {
        const reward = path.reduce((s, k) => s + (g.lot(k).type === 'bank' ? g.bankAward : 0), 0)
        if (g.price(t) <= p.cash + reward) {
          can = true
          buyable.add(t.i)
        }
      }
      const due = t.owner >= 0 && t.owner !== id && !g.allied(p, g.players[t.owner]) ? g.rent(t, n) : 0
      min = Math.min(min, due)
      max = Math.max(max, due)
    }
    if (can) buy += mass
    if (min > 0 && isFinite(min)) forced += mass
    if (max > 0) exposure += mass
    peak = Math.max(peak, max)
  }
  for (const i of buyable) if (sites.has(i)) open++
  const days = g.duel
    ? g.growthEvery - (g.duel % g.growthEvery)
    : g.duelRound > 0
      ? g.duelRound - g.round + g.growthEvery - 1
      : Infinity
  const common = [
    empty / Math.max(1, plots),
    buyable.size / 12,
    buy,
    open / 4,
    emptySites / 6,
    forced,
    exposure,
    Math.min(4, peak / Math.max(1, p.cash)),
    Math.min(4, p.cash / me),
    1 / (1 + days),
    +!!g.duel,
    Math.min(4, g.mult) / 4,
    ...profiles[id],
    ...rivals,
  ]
  const here = g.lot(p.pos)
  const forward = new Map()
  function nextRisk(t, from) {
    const key = t.i + ':' + from
    if (forward.has(key)) return forward.get(key)
    let sum = 0
    for (const n of [4, 7, 10]) {
      const paths = g.paths({ pos: t.i, from }, n)
      for (const path of paths) {
        const e = g.lot(path.at(-1))
        if (e.owner >= 0 && e.owner !== id && !g.allied(p, g.players[e.owner])) sum += g.rent(e, n) / paths.length
      }
    }
    const rate = Math.min(4, sum / 3 / Math.max(1, p.cash))
    forward.set(key, rate)
    return rate
  }
  for (const c of d.candidates) {
    let t = here,
      follow = 0
    const v = c.value
    if (
      ['monster_target', 'block_dest', 'sale_choice'].includes(d.category) &&
      Number.isInteger(v) &&
      v >= 0 &&
      g.lots[v]
    )
      t = g.lot(v)
    if (d.category === 'remote_route' && typeof v === 'string') {
      const end = Number(v.split('/')[2])
      if (g.lots[end]) {
        t = g.lot(end)
        const [steps, index] = v.split('/').map(Number)
        const path = g.paths(p, steps)[index]
        if (path) follow = nextRisk(g.lots[end], path.at(-2) ?? p.pos)
      }
    }
    if (d.category === 'fork' && Number.isInteger(v)) {
      const path = g.paths(p, Number((d.text || '').match(/(\d+)\s*步/)?.[1] || 1))[v]
      if (path?.length) {
        t = g.lot(path.at(-1))
        follow = nextRisk(g.lots[path.at(-1)], path.at(-2) ?? p.pos)
      }
    }
    const subject =
      ['card_target', 'rent_response', 'defense'].includes(d.category) && Number.isInteger(v) ? v : t.owner
    const profile = profiles[subject] || [0, 0, 0, 0]
    const features = common.concat(profile, [
      +sites.has(t.i),
      t.level / 5,
      +reach.has(t.i),
      (reach.get(t.i) || 0) / 12,
      +(t.price > 0 && t.owner < 0),
      Math.min(4, g.price(t) / Math.max(1, p.cash)) || 0,
      t.owner >= 0 ? Math.min(4, g.rent(t) / Math.max(1, p.cash)) : 0,
      follow,
    ])
    let z = 0
    for (let j = 0, k = 32 * group(c); j < 32; j++) z += weights[k + j] * features[j]
    if (d.collectFusion) c.context = features
    c.situationScore = z
  }
  return common
}
