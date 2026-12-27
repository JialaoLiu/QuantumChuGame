// Every finished or running match, step by step, for the super developer's export.
// One file per match next to the saves: a full table at each turn, every choice and every scene.
import { mkdirSync, createWriteStream, createReadStream, readdirSync, readFileSync, writeFileSync, renameSync, statSync, unlinkSync, existsSync } from 'node:fs'
import { createGzip, gzipSync } from 'node:zlib'
import { pipeline } from 'node:stream/promises'
import { join } from 'node:path'

const KEEP = 60, TOTAL = 60e6, LARGEST = 25e6
const valid = (id) => /^\d{1,16}$/.test(String(id))

export function recorder(directory) {
  const folder = join(directory, 'records')
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const at = (id, end) => join(folder, id + end)
  const open = new WeakMap()
  const guard = (f) => (...a) => { try { return f(...a) } catch (e) { console.error('Game record', e.message) } }

  const size = (id) => ['.json', '.jsonl', '.jsonl.gz'].reduce((n, end) => { try { return n + statSync(at(id, end)).size } catch { return n } }, 0)
  function all() {
    const out = []
    for (const name of readdirSync(folder)) {
      if (!/^\d+\.json$/.test(name)) continue
      try { out.push(JSON.parse(readFileSync(join(folder, name), 'utf8'))) } catch {}
    }
    return out.sort((a, b) => b.time - a.time)
  }
  // A record holds the draw pile and every hand, so a running match stays closed. A table nobody finished opens after a day.
  function ready(m) {
    if (m.done) return true
    try { return Date.now() - statSync(at(m.id, '.jsonl')).mtimeMs > 86400000 } catch { return false }
  }
  function remove(id) { for (const end of ['.json', '.jsonl', '.jsonl.gz']) try { unlinkSync(at(id, end)) } catch {} }
  function prune(current) {
    let total = 0
    all().forEach((m, i) => { total += size(m.id); if (m.id !== current && (i >= KEEP || total > TOTAL)) remove(m.id) })
  }
  function meta(m) {
    writeFileSync(at(m.id, '.json.tmp'), JSON.stringify(m), { mode: 0o600 })
    renameSync(at(m.id, '.json.tmp'), at(m.id, '.json'))
  }
  function put(o, row) {
    if (o.bytes > LARGEST) return
    const line = JSON.stringify({ t: Date.now(), ...row }) + '\n'
    o.bytes += Buffer.byteLength(line)
    o.stream.write(line)
  }
  function handle(room, game) {
    let o = open.get(game)
    if (o) return o
    const id = String(game.matchId)
    if (!valid(id)) throw Error('Bad match')
    let info
    try { info = JSON.parse(readFileSync(at(id, '.json'), 'utf8')) } catch {}
    const known = !!info
    info ??= { id, time: Date.now(), map: game.mode, room: room.roomName || '', seats: room.seats.map((s) => ({ name: s.name, bot: !!s.bot })), round: game.round }
    const stream = createWriteStream(at(id, '.jsonl'), { flags: 'a', mode: 0o600 })
    stream.on('error', (e) => console.error('Game record', e.message))
    let bytes = 0
    try { bytes = statSync(at(id, '.jsonl')).size } catch {}
    open.set(game, (o = { id, info, stream, bytes, phase: 0 }))
    meta(info)
    put(o, { k: known ? 'resume' : 'start', map: game.mode, duel: game.duelRound, seats: info.seats })
    prune(id)
    return o
  }
  async function finish(o) {
    await new Promise((ok) => o.stream.end(ok))
    const raw = at(o.id, '.jsonl'), packed = at(o.id, '.jsonl.gz')
    await pipeline(createReadStream(raw), createGzip(), createWriteStream(packed + '.tmp', { mode: 0o600 }))
    renameSync(packed + '.tmp', packed)
    unlinkSync(raw)
  }
  return {
    turn: guard((room, game, state) => {
      const o = handle(room, game)
      put(o, { k: 'turn', round: game.round, turn: game.turn, state })
      if (o.info.round !== game.round) { o.info.round = game.round; meta(o.info) }
    }),
    choice: guard((room, game, actor, text, options, data, value) => {
      const s = room.seats[actor], h = game.phase, p = game.players[actor]
      const by = s.bot ? 'computer' : s.pilot ? (s.evolved ? 'super' : 'autoplay') : !s.ws ? 'away' : Date.now() >= h.end ? 'timeout' : 'player'
      put(handle(room, game), { k: 'choice', round: game.round, actor, by, ms: Date.now() - h.start, text,
        options: data.routes ? [...data.routes.map((r) => [r.steps + '步', r.key]), ['取消', 0]] : options.map((o) => [o[0], o[1]]), value, cash: p.cash, items: [...p.items] })
    }),
    scene: guard((room, game) => {
      const h = game.phase
      if (!h || h.kind === 'ask') return
      const o = handle(room, game)
      if (o.phase === h.id) return
      o.phase = h.id
      put(o, { k: 'scene', round: game.round, turn: game.turn, phase: h })
      if (h.kind !== 'end') return
      open.delete(game)
      Object.assign(o.info, { round: game.round, winners: (h.winners ?? [h.winner]).map((i) => o.info.seats[i]?.name), done: true })
      meta(o.info)
      finish(o).catch((e) => console.error('Game record', e.message))
    }),
    list: guard(() => all().slice(0, KEEP).map((m) => ({ ...m, ready: ready(m) }))),
    // The whole match as gzip.
    read: guard((id) => {
      if (!valid(id) || !ready(JSON.parse(readFileSync(at(id, '.json'), 'utf8')))) return null
      if (existsSync(at(id, '.jsonl.gz'))) return readFileSync(at(id, '.jsonl.gz'))
      return existsSync(at(id, '.jsonl')) ? gzipSync(readFileSync(at(id, '.jsonl'))) : null
    }),
  }
}
