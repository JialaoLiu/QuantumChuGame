// Server-side inference adapter for the developer-mode evolved hosted player.
// Pure policy code only: no crypto shim, no training modules, no hidden game fields.
import fs from 'node:fs'
import { createRanker } from './ranker.js'
import { NeuralPolicy } from './network.js'
import { buildDecision } from './features.js'
import { widePick } from './wide.js'
import { generalPick, loadGeneral } from './general.js'
import { rememberChoice } from './seat-memory.js'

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

// Which policy plays which map. Swapping a policy only touches this file and ai/models.
const maps = JSON.parse(fs.readFileSync(new URL('./models/maps.json', import.meta.url), 'utf8'))
const policies = new Map()
const sessions = new WeakMap()

function policyFor(mode) {
  let policy = policies.get(mode)
  if (!policy) {
    const file = new URL('./models/' + maps[mode].file, import.meta.url)
    if (file.pathname.endsWith('.bin')) policy = { general: loadGeneral(file) }
    else {
      const model = JSON.parse(fs.readFileSync(file, 'utf8'))
      policy = model.wp ? { wide: model } : model.layers ? { model } : { network: new NeuralPolicy(model) }
    }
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
    seats.set(player.i, { guard: new PromptRetryGuard(), walk: {}, rank: policy.model ? createRanker(policy.model) : null })
  }
  return seats.get(player.i)
}

export function evolvedChoice(game, player, options, bot, data, context = {}, text = '') {
  const legal = data.routes
    ? [...data.routes.map((r) => ({ label: r.steps + '步', value: r.key })), { label: '取消', value: 0 }]
    : options.map((o) => ({ label: String(o[0]), value: o[1] }))
  if (data.cards) return legal[0].value
  const state = seatState(game, player)
  state.guard.resetTurn(game.round + ':' + game.turn)
  const allowed = state.guard.allowed(text, legal)
  const { wide, general } = policyFor(game.mode)
  const value = general
    ? generalPick(general, game, player, text, legal, options, bot, data, context, allowed.indices, state.walk)
    : wide
    ? widePick(wide, game, player.i, text, legal, data, context, allowed.indices)
    : state.rank
    ? state.rank(game, player.i, text, legal, options, data, context, allowed.indices)
    : policyFor(game.mode).network.select(buildDecision(game, player.i, { text, options: legal }), allowed.indices).value
  if (value === undefined || !legal.some((o) => o.value === value))
    throw new Error('Evolved policy returned an illegal value')
  state.guard.record(text, legal, value)
  return value
}

// Every seat's public choice feeds the wide and general policies, whoever made it.
export function noteChoice(game, actor, text, options, data, value) {
  const { wide, general } = policyFor(game.mode)
  if ((wide || general) && !data.cards) rememberChoice(game, actor, text, options, data, value)
}
