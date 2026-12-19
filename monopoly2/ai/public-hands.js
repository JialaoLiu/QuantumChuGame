import { nearby } from './nearby.js'
import { horizon } from './horizon.js'
import { situation } from './situation.js'
// Only public seat IDs, elimination flags and visible cards enter this view.
import { CARD_KEYS, actionValueIndex } from './features.js'
const base = actionValueIndex().card_block
const ids = new Map(CARD_KEYS.map((key, i) => [key, i]))
export const width = 16 * 28
const neutral = new Float64Array(width)
export function visibleHands(players, actor) {
  const table = new Uint8Array(14),
    bySeat = []
  for (const p of players) {
    if (p.out || p.i === actor) continue
    const hand = (bySeat[p.i] = new Uint8Array(14))
    for (const key of p.items) {
      const i = ids.get(key)
      if (i !== undefined) {
        hand[i]++
        table[i]++
      }
    }
  }
  return { table, bySeat }
}
export function handScore(view, category, c, weights = neutral) {
  let row = 0
  while (row < 14 && !c.x[base + row]) row++
  if (row === 14 && !c.value) row = 15
  const target =
    (category === 'card_target' || category === 'rent_response' || category === 'defense') && Number.isInteger(c.value)
      ? view.bySeat[c.value]
      : null
  let z = 0
  for (let i = 0; i < 14; i++) z += weights[row * 28 + i] * view.table[i]
  if (target) for (let i = 0; i < 14; i++) z += weights[row * 28 + 14 + i] * target[i]
  return z
}
export function observeHands(players, actor, d, weights, g, boardWeights, horizonWeights, nearbyWeights, target) {
  if (g) nearby(g, actor, d, nearbyWeights, target)
  if (g) horizon(g, actor, d, horizonWeights)
  if (g) situation(g, actor, d, boardWeights)
  const view = visibleHands(players, actor)
  for (const c of d.candidates)
    c.handScore =
      handScore(view, d.category, c, weights) +
      (g ? c.situationScore + (c.horizonScore || 0) + (c.nearbyScore || 0) : 0)
  return view
}
