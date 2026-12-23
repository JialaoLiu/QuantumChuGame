// One policy for every map: public inputs, a described row per option and one hidden layer.
import fs from 'node:fs'
import { CARD_KEYS, CARD_NAMES, buildDecision } from './features.js'
import { observe } from './wide.js'
import { promptOnly, seatMenu, hints } from './public-view.js'
import { situation } from './situation.js'
import { horizon, horizonSize } from './horizon.js'
import { pilotChoice } from '../pilot.js'

const INPUTS = 2712
const WIDTH = 64
const order = [
  'roll_menu', 'fork', 'remote_route', 'shop_offer', 'swap_offer', 'card_target', 'monster_target', 'block_dest',
  'rent_response', 'defense', 'buy', 'build', 'construct', 'coup', 'loan', 'sale_choice', 'blind_event', 'unknown',
]
const every = new Float64Array(horizonSize).fill(1)
const spending = new Set(['buy', 'build', 'construct'])

export function loadGeneral(url) {
  const bytes = fs.readFileSync(url)
  if (bytes.length !== (INPUTS + 1) * WIDTH * 4) throw new Error('Policy size')
  const w = new Float32Array(bytes.length / 4)
  for (let i = 0; i < w.length; i++) w[i] = bytes.readFloatLE(i * 4)
  return w
}

function put(out, i, v) {
  if (!Number.isFinite(v)) throw new Error('Policy input ' + i)
  if (v) out.push(i, Math.max(-8, Math.min(8, v)))
}

// What a walk leads to, including the move after it.
function walk(g, p, steps, index, x, ahead) {
  const path = g.paths(p, steps)[index]
  const pos = path.at(-1), from = path.at(-2) ?? p.pos
  const t = g.lot(pos), mine = t.owner === p.i, price = t.price ? g.price(t) : 0, cost = g.cost(t)
  const free = t.owner < 0
  const y = new Array(16).fill(0)
  y[0] = /^card/.test(t.type) ? Number(t.type.at(-1)) : 0
  y[1] = +(t.type === 'shop')
  y[2] = +['hospital', 'gotojail'].includes(t.type)
  y[3] = +(t.type === 'bank')
  y[4] = +/^cash/.test(t.type)
  y[5] = +(mine && !!cost && cost <= p.cash)
  y[6] = +(price > 0 && free && price <= p.cash)
  y[7] = +(!!y[5] && x[32] === 1)
  y[8] = +(!!y[6] && x[32] === 1)
  y[9] = Math.min(3, (x[46] * (g.std ? 60000 : 10000)) / Math.max(1, p.cash))
  y[10] = +(t.type === 'big')
  const key = pos + '/' + from
  if (!ahead.has(key)) {
    const s = [0, 0, 0, 0, 0], unit = g.std ? 6000 : 2000
    for (let n = 2; n <= 12; n++) {
      const paths = g.paths({ pos, from }, n)
      const m = (6 - Math.abs(7 - n)) / 36 / Math.max(1, paths.length)
      for (const q of paths) {
        const e = g.lot(q.at(-1))
        if (e.owner >= 0 && e.owner !== p.i && !g.allied(p, g.players[e.owner])) s[1] += m * Math.min(5, g.rent(e, n) / unit)
        if (e.price && e.owner < 0) {
          s[2] += m
          s[0] += (m * g.price(e)) / unit
        }
        if (/^card/.test(e.type) || e.type === 'shop') s[3] += m
        if (g.m.landmarks?.sites[e.i] && e.owner < 0) s[4] += m
      }
    }
    ahead.set(key, s)
  }
  return y.toSpliced(11, 5, ...ahead.get(key))
}

function describe(g, p, cat, menu, x, v, ahead) {
  const d = new Array(100).fill(0)
  for (let i = 0; i < 64; i++) d[i] = x[i]
  d[0] = d[17] = 0
  let at
  if (cat === 'fork') at = [menu.steps, v]
  if (cat === 'remote_route' && typeof v === 'string') at = v.split('/').map(Number)
  if (at) walk(g, p, at[0], at[1], x, ahead).forEach((n, i) => (d[64 + i] = n))
  if (cat === 'swap_offer' && v >= 0) d[80 + CARD_KEYS.indexOf(p.items[v])] = 1
  d[94] = +(v === '大饭店')
  d[95] = +(v === '商业中心')
  if (cat === 'rent_response') {
    d[96] = +(v === 'free' && menu.rent > p.cash)
    d[97] = +(menu.owner != null && v === menu.owner)
  }
  d[98] = +(cat === 'card_target' && v === p.i)
  d[99] = +(v === 'remote' && p.slow > 0)
  return d
}

// The ordinary autopilot's answer, without rival hands, is one of the inputs.
function advice(g, p, cat, options, bot, data, context) {
  const keys = options.map((o) => o[1])
  if (cat === 'loan') return 1
  if (cat === 'sale_choice') return -1
  if (cat === 'defense' && keys.includes('pardon')) return 'pardon'
  return pilotChoice(g, p, options, bot, data, { ...context, blind: true })
}

export function generalInputs(g, p, text, legal, options, bot, data, context, indices, seat) {
  const id = p.i
  const view = { ...hints(g, data, context), fullMenu: legal, target: context?.blockTarget?.i }
  // Seats are told apart by position. A nickname is never an input.
  const named = legal.map((o) => {
    const lot = context?.card === 'monster' && Number.isInteger(o.value) && o.value >= 0 ? g.lots[o.value] : null
    const name = lot && g.players[lot.owner]?.name
    return name && o.label.endsWith(name) ? { ...o, label: o.label.slice(0, -name.length) + String.fromCharCode(65 + lot.owner) } : o
  })
  const { state, actions, ext, cat } = observe(g, id, text, named, view)
  const prompt = promptOnly(text)
  const decision = buildDecision(g, id, { text: prompt, options: seatMenu(prompt, named) }, true)
  const rows = decision.candidates.map((c) => ({ x: Array.from(c.x), value: c.value }))
  const local = { category: cat, text: prompt, collectFusion: true, candidates: rows }
  situation(g, id, local)
  horizon(g, id, local, every)

  const kind = order.indexOf(cat)
  const base = []
  state.forEach((x, i) => put(base, i, x))
  for (let i = 0; i < ext.common.length; i += 2) put(base, 88 + ext.common[i], ext.common[i + 1])
  put(base, 832 + kind, 1)
  put(base, 854 + (g.duel > 0 ? (g.alive.length === 2 ? 3 : 2) : +(g.round * 2 > g.duelRound)), 1)

  const hint = advice(g, p, cat, options, bot, data, context)
  const ahead = new Map()
  const menu = { steps: Number(prompt.match(/(\d+)\s*步/)?.[1]), rent: context?.rent, owner: context?.owner }
  const plan = seat.plan
  let target
  if (cat === 'remote_route') seat.plan = null
  if (cat === 'roll_menu') {
    seat.plan = null
    if (indices.some((i) => legal[i].value === 'remote')) {
      const routes = []
      for (let steps = 1; steps <= 12; steps++)
        g.paths(p, steps).forEach((path, i) => routes.push({ steps, path, key: `${steps}/${i}/${path.at(-1)}` }))
      seat.plan = pilotChoice(g, p, [['取消', 0]], 0, { routes }, { blind: true })
      const one = [{ label: seat.plan.split('/')[0] + '步', value: seat.plan }]
      const x = buildDecision(g, id, { text: '遥控骰子 · 选落点', options: one }, true).candidates[0].x
      target = describe(g, p, 'remote_route', {}, x, seat.plan, ahead)
    }
  }
  const cost = cat === 'buy' ? g.price(g.lot(p.pos)) : g.cost(g.lot(p.pos))
  const key = new Map(indices.map((i) => [i, JSON.stringify([typeof legal[i].value, legal[i].value, ''])]))
  const sorted = [...indices].sort((a, b) => (key.get(a) < key.get(b) ? -1 : key.get(a) > key.get(b) ? 1 : a - b))
  const list = sorted.map((i) => {
    const v = legal[i].value, a = []
    actions[i].forEach((x, j) => put(a, 64 + j, x))
    const extra = ext.actions[i].public
    for (let j = 0; j < extra.length; j += 2) put(a, 88 + extra[j], extra[j + 1])
    const d = describe(g, p, cat, menu, rows[i].x, v, ahead)
    d[0] = +(v === hint)
    if (v === 'remote' && target) for (const [from, to] of [[64, 80], [25, 36]]) for (let j = from; j < to; j++) d[j] = target[j]
    d.forEach((x, j) => put(a, 930 + j, x))
    rows[i].context.forEach((x, j) => put(a, 1030 + j, x))
    rows[i].forecast?.forEach((x, j) => put(a, 1062 + j, x))
    if (cat === 'remote_route' && v === plan) put(a, 1086, 1)
    if (spending.has(cat) && v !== 0)
      [cost / Math.max(1, p.cash), (p.cash - cost) / 10000, cost / 3000, +(g.duel > 0)].forEach((x, j) => put(a, 1088 + j, x))
    const card = CARD_KEYS.indexOf(v)
    put(a, 1092 + kind * 17 + (card >= 0 ? card : v === 0 ? 14 : v === 'roll' ? 15 : 16), 1)
    if (v === hint) put(a, 1398 + kind, 1)
    if (seat.steered >= g.round && ['build', 'construct'].includes(cat) && v !== 0) put(a, 2678, 1)
    return a
  })
  return { base, rows: list, sorted, cat }
}

function add(h, w, x) {
  for (let i = 0; i < x.length; i += 2) {
    const k = x[i] * WIDTH, v = x[i + 1]
    for (let j = 0; j < WIDTH; j++) h[j] += v * w[k + j]
  }
}

export function generalScores(w, { base, rows }) {
  const shared = new Float64Array(WIDTH)
  add(shared, w, base)
  return rows.map((row) => {
    const h = shared.slice()
    add(h, w, row)
    let z = 0
    for (let j = 0; j < WIDTH; j++) z += Math.tanh(h[j]) * w[INPUTS * WIDTH + j]
    return z
  })
}

export function generalPick(w, g, p, text, legal, options, bot, data, context, indices, seat) {
  const inputs = generalInputs(g, p, text, legal, options, bot, data, context, indices, seat)
  const scores = generalScores(w, inputs)
  let best = 0
  scores.forEach((z, i) => {
    if (!Number.isFinite(z)) throw new Error('Invalid policy score')
    if (z > scores[best]) best = i
  })
  const value = legal[inputs.sorted[best]].value
  // A turtle or roadblock on oneself steers the next landing.
  if (value === p.i && context?.card === 'slow') seat.steered = g.round + 1
  if (value === p.i && context?.card === 'block') seat.steered = Math.max(seat.steered ?? -1, g.round)
  return value
}
