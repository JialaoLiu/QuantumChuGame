// Independent snapshots. All visible bodies use one fixed-width record in random-token order.
function unpack(bytes) {
  const v = new DataView(bytes)
  const off = 2 + v.getUint16(0)
  const a = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 2, off - 2)))
  a.shots ??= []
  a.ppl = []
  for (let i = off; i < bytes.byteLength; i += 12) {
    const bits = v.getUint8(i + 1),
      style = v.getUint8(i + 2)
    const p = {
      token: v.getUint8(i),
      guard: !!(bits & 1),
      mv: (bits >> 1) & 1,
      down: !!(bits & 4),
      acting: !!(bits & 8),
      impact: !!(bits & 16),
      shaken: !!(bits & 32),
      blind: bits & 64 ? 1 : 0,
      hair: style & 7, protected: !!(style & 64),
      suit: (style >> 3) & 7,
      x: v.getInt16(i + 3) / 100,
      z: v.getInt16(i + 5) / 100,
      yaw: v.getInt16(i + 7) / 10000,
      ph: v.getUint8(i + 9) / 40,
      eye: v.getInt8(i + 10) / 50,
      pitch: v.getInt8(i + 11) / 70,
      fall: 0,
      swing: 0,
      angry: 0,
      fright: 0,
    }
    const extra = a.fx?.[p.token]
    if (extra)
      [p.shield, p.returnFrom, p.slap, p.fall, p.swing, p.angry, p.fright] = extra.map((val) => val ?? 0)
    if (a.team && a.team[p.token] != null) p.name = a.team[p.token]
    a.ppl.push(p)
  }
  return a
}
if (typeof module !== 'undefined') module.exports = unpack
