// Run the production rules with the tools/sim.mjs decision time.
import { Game } from '../game.js'
const runs = Number(process.argv[2] || 400)
const stats = (a) => {
  a.sort((x, y) => x - y)
  return [
    a.reduce((x, y) => x + y, 0) / a.length,
    (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2,
  ].map((n) => +(n / 60000).toFixed(2))
}
for (const mode of process.argv.slice(3))
  for (const n of [2, 4, 5, 8]) {
    const times = [],
      first = []
    const wins = { time: 0, skill: 0, idle: 0, hold: 0, buy: 0, spend: 0, normal: 0 }
    const peaks = { hold: [], buy: [], spend: [], normal: [] }
    for (const group in wins)
      for (let j = 0; j < runs; j++) {
        const seat = j % n,
          g = new Game(mode, [...'ABCDEFGH'].slice(0, n), { minutes: 0, online: () => true, publish() {} })
        let ms = 0,
          peak = 0,
          exit
        g.show = async (kind, text, t = 1050, data = {}, dec) => {
          if (g.round > 5000) throw Error('Observation limit')
          const idle = group === 'idle' && data.actor === seat
          ms += dec && !idle ? 2500 : t
          if (kind === 'broke') exit ??= ms
          peak = Math.max(peak, g.players[seat].items.length)
          if (!dec) return
          if (peaks[group]) {
            if (data.actor === seat) {
              if (data.shop && ['buy', 'spend'].includes(group)) return dec.options[0][1]
              if (
                ['hold', 'buy'].includes(group) &&
                dec.options.some((o) => o[1] === 'roll') &&
                g.players[seat].items.length < 6
              )
                return 'roll'
            }
            return dec.bot
          }
          if (idle) return dec.auto
          if (Math.random() < (group === 'skill' && data.actor !== seat ? 0.5 : 0.1)) {
            const opts = dec.options
            if (opts.some((o) => o[1] === 'roll')) return 'roll'
            return opts[Math.floor(Math.random() * opts.length)][1]
          }
          return dec.bot
        }
        await g.run()
        if (g.alive.length !== 1 || !exit) throw Error('Invalid finish')
        if (peaks[group]) peaks[group].push(peak)
        if (g.phase.winner === seat) wins[group]++
        if (group === 'time') {
          times.push(ms)
          first.push(exit)
        }
      }
    console.log(
      mode,
      n,
      runs,
      stats(times),
      stats(first),
      wins,
      Object.values(peaks).map((a) => [a.filter((x) => x >= 6).length, Math.max(...a)]),
    )
  }
