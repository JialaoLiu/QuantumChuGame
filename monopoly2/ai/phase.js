import { play, styles } from './advice.js'
// Discrete options persist through a phase. Only terminal win differences train the policy.
const heads = [
  [{}, { combo: true, gate: 0.35 }, { combo: true, gate: 1.8 }],
  [{}, { look: 0.15 }, { look: 1.25, forecast: true }],
  [{}, { supply: 1.8 }, { supply: 0.45 }],
  [{}, { land: 2.6, build: 0.45 }, { land: 1.2, build: 2.4 }],
  [{}, { buffer: 0.45, waive: 0.25 }, { buffer: 0, waive: 0.04 }],
  [
    {},
    { cut: 56, cards: { coup: 108, frame: 98, monster: 104 } },
    { cut: 96, cards: { free: 119, remote: 122, steal: 116 } },
  ],
  [{}, { earlySteal: true }, { attack: 2, trade: 2, equal: 0.55 }],
  [{}, { hotel: true, crown: 2 }, { crown: 12, conserve: true }],
]
const I = 9,
  H = 12,
  O = heads.length * 3
function forward(w, x) {
  const h = [1]
  for (let j = 0; j < H; j++) {
    let v = 0
    for (let k = 0; k < I; k++) v += x[k] * w[j * I + k]
    h.push(Math.tanh(v))
  }
  const prob = []
  for (let j = 0; j < O; j += 3) {
    let z = 0
    for (let i = j; i < j + 3; i++) {
      let v = i === j ? 0.25 : 0
      for (let k = 0; k <= H; k++) v += w[I * H + i * (H + 1) + k] * h[k]
      z += prob[i] = Math.exp(v)
    }
    for (let i = j; i < j + 3; i++) prob[i] /= z
  }
  return { h, prob }
}
export function session(w) {
  const plan = {}
  let prev = -1,
    cfg
  return {
    choose(g, id, options, fallback, data, context) {
      const p = g.players[id],
        phase = g.duel ? (g.alive.length === 2 ? 3 : 2) : g.round > g.duelRound / 2 ? 1 : 0
      if (phase !== prev) {
        prev = phase
        const unit = g.std ? 40000 : 12000
        const x = [
          1,
          +!phase,
          +(phase === 1),
          +(phase === 2),
          +(phase === 3),
          Math.tanh(p.cash / unit),
          g.mine(p).length / 20,
          p.items.length / 5,
          g.alive.length / 5,
        ]
        const { prob } = forward(w, x)
        cfg = { ...styles[g.mode], look: styles[g.mode].forecast ? 0.82 : 0.52, supply: 1, cut: g.std ? 73 : 94 }
        for (let i = 0; i < O; i += 3) {
          const s = prob.slice(i, i + 3)
          const k = s.indexOf(Math.max(...s))
          Object.assign(cfg, heads[i / 3][k])
        }
      }
      return play(g, p, options, fallback, data, context, cfg, plan)
    },
  }
}
