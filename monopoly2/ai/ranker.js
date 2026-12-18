import { session } from './phase.js'
import { buildDecision, actionValueIndex, CARD_KEYS } from './features.js'
const ix = actionValueIndex()
export const groups = [
  'roll_menu',
  'fork',
  'remote_route',
  'shop_offer',
  'swap_offer',
  'card_target',
  'monster_target',
  'block_dest',
  'rent_response',
  'defense',
  'buy',
  'build',
  'construct',
  'coup',
  'loan',
  'sale_choice',
  'unknown',
]
const D = 100
function describe(g, p, q, a, advice, route, opts) {
  const v = new Float32Array(D)
  v.set(a.x)
  v[0] = +(a.value === advice)
  v[ix.value_norm] = 0
  const unit = g.std ? 6000 : 2000
  if (route?.length) {
    const t = g.lot(route.at(-1))
    v[64] = t.type.startsWith('card') ? +t.type.at(-1) : 0
    v[65] = +(t.type === 'shop')
    v[66] = +(t.type === 'hospital' || t.type === 'gotojail')
    v[67] = +(t.type === 'bank')
    v[68] = +t.type.startsWith('cash')
    v[69] = +(t.owner === p.i && !!g.cost(t) && g.cost(t) <= p.cash)
    v[70] = +(t.price > 0 && t.owner < 0 && g.price(t) <= p.cash)
    v[71] = +(v[69] && v[ix.tile_landmark] === 1)
    v[72] = +(v[70] && v[ix.tile_landmark] === 1)
    v[73] = Math.min(3, (v[ix.route_risk_norm] * (g.std ? 60000 : 10000)) / Math.max(1, p.cash))
    v[74] = +(t.type === 'big')
    const pos = route.at(-1),
      from = route.at(-2) ?? p.pos
    let income = 0,
      danger = 0,
      open = 0,
      tools = 0,
      rare = 0
    for (let d = 2; d <= 12; d++) {
      const paths = g.paths({ pos, from }, d),
        w = (6 - Math.abs(7 - d)) / 36 / Math.max(1, paths.length)
      for (const path of paths) {
        const e = g.lot(path.at(-1))
        if (e.owner >= 0 && e.owner !== p.i && !g.allied(p, g.players[e.owner]))
          danger += w * Math.min(5, g.rent(e, d) / unit)
        if (e.price > 0 && e.owner < 0) {
          open += w
          income += (w * e.price) / unit
        }
        if (e.type.startsWith('card') || e.type === 'shop') tools += w
        if (g.m.landmarks?.sites[e.i] && e.owner <= -1) rare += w
      }
    }
    v[75] = income
    v[76] = danger
    v[77] = open
    v[78] = tools
    v[79] = rare
  }
  if (q.category === 'swap_offer' && a.value >= 0) {
    const k = CARD_KEYS.indexOf(p.items[a.value])
    if (k >= 0) v[80 + k] = 1
  }
  v[94] = +(a.value === '大饭店')
  v[95] = +(a.value === '商业中心')
  v[96] = +(a.value === 'free' && opts.rent > p.cash)
  v[97] = +(a.value === opts.owner && opts.owner != null)
  v[98] = +(a.value === p.i && q.category === 'card_target')
  v[99] = +(a.value === 'remote' && p.slow > 0)
  return v
}
function vector(w, x) {
  const u = new Float64Array(D)
  for (let h = 0; h < w.length / D; h++) for (let k = 0; k < D; k++) u[k] += x[h] * w[h * D + k]
  return u
}
function dot(w, a) {
  let z = 0
  for (let k = 0; k < D; k++) z += w[k] * a[k]
  return z
}
// Private turn plans belong to a single seat in a single game.
export function createRanker(model) {
  const base = session(model.prior)
  let plan = null
  return function choose(g, id, text, legal, raw, data, opts, indices) {
    const p = g.players[id],
      fallback = data.rescue ? 1 : data.sale ? -1 : data.defense ? 'pardon' : raw[0][1]
    if (data.cards) return legal[0].value
    let advice
    const q = buildDecision(g, id, { text, options: legal }, g.std)
    const allowed = indices
    const kind = q.category,
      j = groups.indexOf(kind)
    if (!model.isolated?.includes(j)) advice = base?.choose(g, id, raw, fallback, data, opts)
    if (j < 0) throw Error('unhandled ' + kind)
    const x = [
      1,
      +!!g.duel,
      Math.tanh(p.cash / (g.std ? 40000 : 12000)),
      p.items.length / 5,
      +(g.alive.length === 2),
    ]
    const u = vector(model.layers[j], x)
    const choices = allowed.map((i) => {
      const a = q.candidates[i]
      const route = data.routes?.find((r) => r.key === a.value)?.path ?? data.paths?.[a.value]
      const v = describe(g, p, q, a, advice, route, opts)
      return { a: a.value, v, z: dot(u, v) }
    })
    if (kind === 'roll_menu') {
      plan = null
      const remote = choices.find((c) => c.a === 'remote')
      if (remote) {
        const routes = []
        for (let steps = 1; steps <= 12; steps++)
          g.paths(p, steps).forEach((path, index) =>
            routes.push({ label: steps + '步', value: [steps, index, path.at(-1)].join('/'), path }),
          )
        const rq = buildDecision(g, id, { text: '遥控骰子 · 选落点', options: routes }, g.std)
        const rw = vector(model.layers[groups.indexOf('remote_route')], x)
        let best = -Infinity
        for (let i = 0; i < routes.length; i++) {
          const a = rq.candidates[i],
            v = describe(g, p, rq, a, null, routes[i].path, opts),
            score = dot(rw, v)
          if (score > best) {
            best = score
            plan = a.value
            for (let k = 25; k <= 35; k++) remote.v[k] = v[k]
            for (let k = 64; k < 80; k++) remote.v[k] = v[k]
          }
        }
        remote.z = dot(u, remote.v)
        if (!(best > 0)) plan = null
      }
    }
    if (kind === 'remote_route' && plan != null) {
      const i = choices.findIndex((c) => c.a === plan)
      if (i >= 0) {
        choices[i].v[99] = 1
        choices[i].z += u[99]
      }
      plan = null
    }
    choices.sort((a, b) => b.z - a.z || (Number.isInteger(a.a) && Number.isInteger(b.a) ? a.a - b.a : 0))
    return choices[0].a
  }
}
