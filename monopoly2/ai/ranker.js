import { observeHands } from './public-hands.js'
import { situation } from './situation.js'
import { horizon } from './horizon.js'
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
function invest(w, v, legal, cost, cash, duel, g, actor, weights, hw) {
  const buy = legal.some((a) => a.label === '买下')
  if (!buy && !legal.some((a) => a.label === '不盖')) return v
  if (!(cost > 0) || !legal.some((a) => a.value === 0)) throw Error('Invalid investment offer')
  const c = Math.log(cost / 3000),
    share = cost / Math.max(cash, 1)
  const x = buy ? [1, 0, 0, 0, 0, 0, 0] : [0, 1, +duel, c, duel ? c : 0, share, duel ? share : 0]
  const d = {
    category: buy ? 'buy' : 'build',
    candidates: [
      { x: [], value: 1 },
      { x: [], value: 0 },
    ],
  }
  situation(g, actor, d, weights)
  horizon(g, actor, d, hw)
  const delta =
    d.candidates[0].situationScore -
    d.candidates[1].situationScore +
    (d.candidates[0].horizonScore || 0) -
    (d.candidates[1].horizonScore || 0)
  if (w.length === 15) {
    const t = [
      Math.min(1.5, g.duelRound / 100),
      Math.min(1.5, Math.max(0, g.duelRound - g.round) / 60),
      +(g.duelRound === 0),
      Math.min(1.5, g.round / 100),
    ]
    if (buy) x.push(...t)
    else x.push(0, 0, 0, 0, ...t)
  }
  const take = delta + x.reduce((s, z, i) => s + z * w[i], 0) > 0
  return take ? v || legal.find((a) => a.value !== 0).value : 0
}
function publicContext(g, p, x) {
  const rule = g.m.landmarks
  const counts = new Uint8Array(g.players.length)
  if (rule)
    for (const i in rule.sites) {
      const t = g.lots[i]
      if (t.owner >= 0 && t.level >= rule.level) counts[t.owner]++
    }
  let alive = 0,
    other = 0,
    age = 0
  const held = (q) => (rule && q.heldSince != null ? Math.min(1, (g.round - q.heldSince + 1) / rule.days) : 0)
  for (const q of g.players) {
    if (q.out) continue
    alive++
    if (q.i !== p.i) {
      other = Math.max(other, counts[q.i])
      age = Math.max(age, held(q))
    }
  }
  const n = rule?.required || 1
  x.push((alive - 2) / 6, counts[p.i] / n, other / n, held(p), age)
  return x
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
    let advice
    const q = buildDecision(g, id, { text, options: legal }, g.std)
    const allowed = indices
    const kind = q.category,
      j = groups.indexOf(kind)
    if (!model.isolated?.includes(j)) advice = base?.choose(g, id, raw, fallback, data, opts)
    if (j < 0) throw Error('unhandled ' + kind)
    const x = [1, +!!g.duel, Math.tanh(p.cash / (g.std ? 40000 : 12000)), p.items.length / 5, +(g.alive.length === 2)]
    if (model.layers[j].length > D * 5 || (kind === 'roll_menu' && model.layers[2].length > D * 5))
      publicContext(g, p, x)
    const u = vector(model.layers[j], x)
    if (model.calendarWeights) {
      const t = [
        Math.min(1.5, g.duelRound / 100),
        Math.min(1.5, Math.max(0, g.duelRound - g.round) / 60),
        +(g.duelRound === 0),
        Math.min(1.5, g.round / 100),
      ]
      for (let h = 0; h < 4; h++)
        for (let k = 0; k < D; k++) u[k] += model.calendarWeights[j * 400 + h * 100 + k] * t[h]
    }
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
        if (model.horizonWeights) horizon(g, id, rq, model.horizonWeights)
        const rw = vector(model.layers[groups.indexOf('remote_route')], x)
        let best = -Infinity
        for (let i = 0; i < routes.length; i++) {
          const a = rq.candidates[i],
            v = describe(g, p, rq, a, null, routes[i].path, opts),
            score = dot(rw, v) + (a.horizonScore || 0)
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
    if (model.publicHandWeights || model.situationWeights || model.horizonWeights || model.nearbyWeights) {
      observeHands(
        g.players,
        id,
        q,
        model.publicHandWeights,
        g,
        model.situationWeights,
        model.horizonWeights,
        model.nearbyWeights,
        opts?.blockTarget?.i,
      )
      for (let n = 0; n < choices.length; n++) choices[n].z += q.candidates[allowed[n]].handScore
    }
    choices.sort((a, b) => b.z - a.z || (Number.isInteger(a.a) && Number.isInteger(b.a) ? a.a - b.a : 0))
    const v = choices[0].a
    return model.invest
      ? invest(
          model.invest,
          v,
          legal,
          opts?.cost,
          p.cash,
          !!g.duel,
          g,
          id,
          model.situationWeights,
          model.horizonWeights,
        )
      : v
  }
}
