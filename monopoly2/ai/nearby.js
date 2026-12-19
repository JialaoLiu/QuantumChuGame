// Public three-tile geometry, not a third turn prediction.
const stride = 3 * 10 * 2
export const nearbySize = 5 * stride
export function view(g, id, q, exit) {
  const out = []
  const cap = g.rentLimit(q),
    unit = g.std ? 6000 : 2000
  for (let n = 1; n <= 3; n++) {
    const low = Array(10).fill(Infinity),
      high = Array(10).fill(0)
    let seen = false
    for (const path of g.paths({ pos: q.pos, from: q.from }, n)) {
      if (exit != null && path[0] !== exit) continue
      seen = true
      const t = g.lot(path.at(-1))
      const enemy = t.owner >= 0 && t.owner !== q.i && !g.allied(q, g.players[t.owner])
      const cost = enemy ? Math.min(cap, g.rent(t, n)) : 0
      const site = !!g.m.landmarks?.sites[t.i]
      const f = [
        Math.min(4, cost / unit),
        Math.min(4, cost / Math.max(1, q.cash)),
        +(cost > q.cash),
        +(enemy && t.owner === id),
        +(t.owner === q.i),
        +(t.price > 0 && t.owner < 0),
        +site,
        +(/^card/.test(t.type) || t.type === 'shop'),
        +(t.type === 'bank' || /^cash/.test(t.type) || (!t.i && g.bonus > 0)),
        +(t.type === 'gotojail' || t.type === 'hospital'),
      ]
      for (let j = 0; j < f.length; j++) {
        low[j] = Math.min(low[j], f[j])
        high[j] = Math.max(high[j], f[j])
      }
    }
    out.push(...(seen ? low : high), ...high)
  }
  return out
}
export function nearby(g, id, d, w, target) {
  if (!w || !['roll_menu', 'card_target', 'block_dest'].includes(d.category)) return
  const menu = d.category === 'roll_menu',
    dest = d.category === 'block_dest'
  const key = d.text?.split(' · ')[0]
  if (!menu && key !== '乌龟' && key !== '路障') return
  if (!w.some(Boolean)) return
  if (dest && target == null) {
    const name = d.text.slice('路障 · 选择'.length, -'前方的格子'.length)
    target = name === '自己' ? id : g.players.find((p) => p.name === name)?.i
  }
  const cache = new Map()
  const score = (q, row, exit) => {
    const k = q.i + ':' + exit
    if (!cache.has(k)) cache.set(k, view(g, id, q, exit))
    return cache.get(k).reduce((sum, v, i) => sum + v * w[row * stride + i], 0)
  }
  for (const c of d.candidates) {
    c.nearbyScore = 0
    if (menu) {
      if (c.value !== 'slow' && c.value !== 'block') continue
      const slow = c.value === 'slow'
      const rivals = g.players.filter((q) => q.i !== id && !q.out && (slow ? !q.slow && !q.slowGuard : q.block == null))
      if (rivals.length) c.nearbyScore = Math.max(...rivals.map((q) => score(q, slow ? 0 : 1)))
    } else if (Number.isInteger(c.value) && c.value >= 0) {
      const q = g.players[dest ? target : c.value]
      if (q && !q.out && q.i !== id)
        c.nearbyScore = score(q, dest ? 4 : key === '乌龟' ? 2 : 3, dest ? c.value : undefined)
    }
  }
}
