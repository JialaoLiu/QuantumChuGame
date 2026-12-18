// Server-side inference adapter for the developer-mode evolved hosted player.
// Pure policy code only: no crypto shim, no training modules, no hidden game fields.
import fs from 'node:fs'
import { createRanker } from './ranker.js'
import { play, styles } from './advice.js'
import { NeuralPolicy } from './network.js'
import { buildDecision } from './features.js'

class PromptRetryGuard {
  constructor() {
    this.turnKey = null
    this.seen = new Map()
  }
  resetTurn(turnKey) {
    if (this.turnKey !== turnKey) {
      this.turnKey = turnKey
      this.seen.clear()
    }
  }
  signature(text, options) {
    return (
      text + '\u0001' + options.map((o) => (typeof o.value === 'string' ? 's:' : 'n:') + String(o.value)).join(',')
    )
  }
  allowed(text, options) {
    const sig = this.signature(text, options),
      used = this.seen.get(sig)
    if (!used || !used.size) return { indices: options.map((_, i) => i), exhausted: false }
    const indices = []
    for (let i = 0; i < options.length; i++) if (!used.has(options[i].value)) indices.push(i)
    if (!indices.length) return { indices: options.map((_, i) => i), exhausted: true }
    return { indices, exhausted: false }
  }
  record(text, options, value) {
    const sig = this.signature(text, options)
    let used = this.seen.get(sig)
    if (!used) {
      used = new Set()
      this.seen.set(sig, used)
    }
    used.add(value)
  }
}

const policies = new Map()
const sessions = new WeakMap()

function policyFor(mode) {
  let policy = policies.get(mode)
  if (!policy) {
    const file = new URL(`./models/${mode}.json`, import.meta.url)
    const model = JSON.parse(fs.readFileSync(file, 'utf8'))
    policy = model.layers ? { model } : { network: new NeuralPolicy(model), margin: model.alphaMargin ?? 0.75 }
    policies.set(mode, policy)
  }
  return policy
}

function seatState(game, player) {
  let seats = sessions.get(game)
  if (!seats) {
    seats = new Map()
    sessions.set(game, seats)
  }
  if (!seats.has(player.i)) {
    const policy = policyFor(game.mode)
    seats.set(player.i, { guard: new PromptRetryGuard(), rank: policy.model ? createRanker(policy.model) : null })
  }
  return seats.get(player.i)
}

// Venice scores legal actions with a learned bonus for its public baseline.
function scoreVenice(game, player, text, options, legal, indices, bot, data, context) {
  const { network, margin } = policyFor(game.mode)
  const cfg = styles[game.mode]
  const advice = play(
    game,
    player,
    options,
    bot,
    data,
    context,
    {
      ...cfg,
      supply: 1,
      look: cfg.forecast ? 0.82 : 0.52,
      cut: cfg.collect ? 73 : cfg.shop,
    },
    {},
  )
  const { state, candidates } = buildDecision(game, player.i, { text, options: legal })
  let best = -Infinity,
    value
  for (const i of indices) {
    const action = candidates[i]
    const score = network.score(state, action.x) + (action.value === advice ? margin : 0)
    if (score > best) {
      best = score
      value = action.value
    }
  }
  return value
}

export function evolvedChoice(game, player, options, bot, data, context = {}, text = '') {
  const legal = data.routes
    ? [...data.routes.map((r) => ({ label: r.steps + '步', value: r.key })), { label: '取消', value: 0 }]
    : options.map((o) => ({ label: String(o[0]), value: o[1] }))
  if (legal.length === 1 && !data.routes) return legal[0].value
  const state = seatState(game, player)
  state.guard.resetTurn(game.round + ':' + game.turn)
  const allowed = state.guard.allowed(text, legal)
  const value = state.rank
    ? state.rank(game, player.i, text, legal, options, data, context, allowed.indices)
    : scoreVenice(game, player, text, options, legal, allowed.indices, bot, data, context)
  if (value === undefined || !legal.some((o) => o.value === value))
    throw new Error('Evolved policy returned an illegal value')
  state.guard.record(text, legal, value)
  return value
}
