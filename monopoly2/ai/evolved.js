// Server-side inference adapter for the developer-mode evolved hosted player.
// Pure policy code only: no crypto shim, no training modules, no hidden game fields.
import fs from 'node:fs';
import { NeuralPolicy } from './network.js';
import { buildDecision } from './features.js';

class PromptRetryGuard {
  constructor() { this.turnKey = null; this.seen = new Map(); }
  resetTurn(turnKey) { if (this.turnKey !== turnKey) { this.turnKey = turnKey; this.seen.clear(); } }
  signature(text, options) { return text + '\u0001' + options.map((o) => (typeof o.value === 'string' ? 's:' : 'n:') + String(o.value)).join(','); }
  allowed(text, options) {
    const sig = this.signature(text, options), used = this.seen.get(sig);
    if (!used || !used.size) return { indices: options.map((_, i) => i), exhausted: false };
    const indices = [];
    for (let i = 0; i < options.length; i++) if (!used.has(options[i].value)) indices.push(i);
    if (!indices.length) return { indices: options.map((_, i) => i), exhausted: true };
    return { indices, exhausted: false };
  }
  record(text, options, value) {
    const sig = this.signature(text, options); let used = this.seen.get(sig);
    if (!used) { used = new Set(); this.seen.set(sig, used); } used.add(value);
  }
}

const policies = new Map();
const sessions = new WeakMap();

function policyFor(mode) {
  let policy = policies.get(mode);
  if (!policy) {
    const file = new URL(`./models/${mode}.json`, import.meta.url);
    const model = JSON.parse(fs.readFileSync(file, 'utf8'));
    policy = new NeuralPolicy(model, { id: 'evolved-' + mode });
    policies.set(mode, policy);
  }
  return policy;
}

function sessionFor(game) {
  let state = sessions.get(game);
  if (!state) { state = { guard: new PromptRetryGuard() }; sessions.set(game, state); }
  return state;
}

export function evolvedChoice(game, player, options, bot, data, context = {}, text = '') {
  const legal = data.routes
    ? [...data.routes.map((r) => ({ label: r.steps + '步', value: r.key })), { label: '取消', value: 0 }]
    : options.map((o) => ({ label: String(o[0]), value: o[1] }));
  const state = sessionFor(game);
  state.guard.resetTurn(game.round + ':' + game.turn);
  const allowed = state.guard.allowed(text, legal);
  const decision = buildDecision(game, player.i, { text, options: legal });
  const picked = policyFor(game.mode).select(decision, allowed.indices);
  const value = legal[picked.index]?.value;
  if (value === undefined || !legal.some((o) => o.value === value)) throw new Error('Evolved policy returned an illegal value');
  state.guard.record(text, legal, value);
  return value;
}
