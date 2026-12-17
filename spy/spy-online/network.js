const { wrap, dist, angle, clearPath } = require('./rules')
function pack(v, round, ack, events, shared) {
  const { me, t, left, esc, need, hits, knocked, scores, target, changed, cleaning, alarms, smoke, closing } =
    v
  const header = {
    round,
    ack,
    me,
    t,
    left,
    esc,
    need,
    hits,
    knocked,
    scores,
    target,
    changed,
    closing,
    events,
  }
  if (v.mechanism) header.mechanism = v.mechanism
  if (v.shots?.length) header.shots = v.shots
  if (alarms.length) header.alarms = alarms
  if (smoke.length) header.smoke = smoke
  if (cleaning.length) header.cleaning = cleaning
  if (!me.guard) {
    header.progress = v.progress
    header.team = {}
  }
  if (v.ghosts?.length) header.ghosts = v.ghosts
  for (const b of v.ppl) {
    if (!me.guard && b.name != null) header.team[b.token] = b.name
    if (b.shield || b.slap || b.fall || b.swing || b.angry || b.fright)
      (header.fx ??= {})[b.token] = [b.shield, b.returnFrom, b.slap, b.fall, b.swing, b.angry, b.fright]
  }
  const json = JSON.stringify(header)
  const len = Buffer.byteLength(json)
  const data = Buffer.alloc(2 + len + 12 * v.ppl.length)
  data.writeUInt16BE(len)
  data.write(json, 2)
  // Only teammates share an identical public body stream. Guard views are private.
  if (!me.guard && shared?.records) {
    shared.records.copy(data, 2 + len)
    return data
  }
  let i = 2 + len
  for (const b of v.ppl) {
    data[i] = b.token
    data[i + 1] =
      +b.guard |
      (b.mv << 1) |
      (b.down << 2) |
      (b.acting << 3) |
      (b.impact << 4) |
      (b.shaken << 5) |
      (!!b.blind << 6)
    data[i + 2] = b.hair | (b.suit << 3 | !!b.protected << 6)
    data.writeInt16BE(Math.round(b.x * 100), i + 3)
    data.writeInt16BE(Math.round(b.z * 100), i + 5)
    data.writeInt16BE(Math.round(wrap(b.yaw) * 10000), i + 7)
    data[i + 9] = Math.round((b.ph % (2 * Math.PI)) * 40)
    data[i + 10] = Math.round(b.eye * 50)
    data[i + 11] = Math.round(b.pitch * 70)
    i += 12
  }
  if (!me.guard && shared) shared.records = data.subarray(2 + len)
  return data
}
// A strike uses server history only. Never accept a client hit, position or timestamp.
function contact(p, ppl, ob, history, rtt) {
  const frames = Math.min(7, Math.round((rtt / 2 + 70) * 0.03))
  const past = history.at(-frames)
  let best = 2.15,
    token
  for (const b of ppl) {
    if (b.guard || b.down || b.out || dist(p, b) > 2.86 || !clearPath(p, b, ob)) continue
    const q = past?.[b.id] || b
    const d = dist(p, q)
    if (
      d >= best ||
      Math.abs(wrap(angle(p, q) - p.yaw)) >= 0.44 ||
      Math.abs(Math.atan2(0.32, d) - p.pitch) > 0.545 + Math.atan2(0.53, d) ||
      !clearPath(p, q, ob)
    )
      continue
    token = b.token
    best = d
  }
  return token
}
module.exports = { pack, contact }