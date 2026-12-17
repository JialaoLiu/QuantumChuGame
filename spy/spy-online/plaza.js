// Only room occupants receive these snapshots. No round seats or scores are used.
const props = [
  [-4.7, -1.3, 1.32, 0.59],
  [4.7, -1.3, 1.32, 0.59],
  [-3.8, 2.15, 0.83, 0.68],
  [3.8, 2.15, 0.83, 0.68],
]
const starts = [
  [-1.05, 0.32],
  [1.05, 0.32],
  [-2.46, -2.1],
  [2.46, -2.1],
  [-5.6, 1],
  [5.6, 1],
  [-1.62, 2.7],
  [1.62, 2.7],
]
const clamp = (v, r) => Math.max(-r, Math.min(r, v))
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function constrain(p, r) {
  p.x = clamp(p.x, 7 - r)
  p.z = clamp(p.z, 4.25 - r)
  for (const [x, z, w, d] of props) {
    const dx = p.x - x,
      dz = p.z - z,
      u = dx - clamp(dx, w),
      v = dz - clamp(dz, d),
      l = Math.hypot(u, v)
    if (l < r && l) {
      p.x += u * (r / l - 1)
      p.z += v * (r / l - 1)
    }
  }
}
module.exports = function plaza() {
  let people = [],
    timer,
    slow = false,
    last = 0,
    t = 0,
    events = [],
    clouds = []
  const ball = { x: 0, z: 1.65, vx: 0, vz: 0, angle: 0 }
  function snapshot() {
    return {
      type: 'plaza',
      t,
      actors: people.map((p) => [p.x, p.z, p.yaw, p.walk, p.swing, p.dizzy, p.impact]),
      ball: [ball.x, ball.z, ball.angle],
      events,
      clouds,
    }
  }
  function schedule(delay) {
    clearTimeout(timer)
    timer = setTimeout(step, delay).unref()
  }
  function nearest(p) {
    let q,
      range = 2.32
    for (const other of people)
      if (other !== p && !other.grace && dist(p, other) < range) {
        const mid = { x: (p.x + other.x) / 2, z: (p.z + other.z) / 2 }
        if (props.some(([x, z, w, d]) => Math.abs(mid.x - x) < w && Math.abs(mid.z - z) < d)) continue
        q = other
        range = dist(p, q)
      }
    return q
  }
  function swing(p) {
    if (p.dizzy || p.swing) return
    const q = nearest(p)
    if (q) p.yaw = Math.atan2(q.x - p.x, q.z - p.z)
    p.swing = 0.6
    p.impact = false
  }
  function step() {
    const now = performance.now(),
      dt = Math.min(slow ? 0.205 : 0.065, (now - last) / 1000)
    t += dt
    last = now
    let moving = false,
      next = Infinity
    for (const p of people) {
      if (!p.owner?.ws && now >= p.next) {
        if (p.vx || p.vz) {
          p.vx = p.vz = 0
          p.next = now + 4600 + Math.random() * 5800
          if (nearest(p) && Math.random() < 0.54) swing(p)
        } else {
          const a = Math.atan2(-p.x, -p.z) + (Math.random() - 0.5) * 3.8
          p.vx = 0.68 * Math.sin(a)
          p.vz = 0.68 * Math.cos(a)
          p.next = now + 920 + Math.random() * 720
        }
      }
      if (!p.owner?.ws) next = Math.min(next, p.next)
      if (p.owner?.ws && now > p.expiry) p.vx = p.vz = 0
      for (const key of ['dizzy', 'grace', 'swing']) p[key] = Math.max(0, p[key] - dt)
      if (p.swing > 0 && p.swing <= 0.4 && p.swing + dt > 0.4) {
        const q = nearest(p)
        if (q) {
          p.impact = true
          q.dizzy = 1.12
          q.grace = 2
          q.swing = 0
          p.yaw = Math.atan2(q.x - p.x, q.z - p.z)
        }
        events.push({ kind: q ? 'wrong' : 'swish', x: p.x, z: p.z })
      }
      if (!p.dizzy && (p.vx || p.vz)) {
        p.x += p.vx * dt * 3.45
        p.z += p.vz * dt * 3.45
        if (!p.swing) p.yaw = Math.atan2(p.vx, p.vz)
        p.walk += dt * 11
        moving = true
      }
      constrain(p, 0.58)
      if (p.grace || p.swing) moving = true
    }
    for (let pass = 0; pass < 4; pass++)
      for (let i = 0; i < people.length; i++)
        for (let j = 0; j < i; j++) {
          const a = people[i],
            b = people[j],
            l = dist(a, b)
          if (l >= 1.24) continue
          const u = l ? (a.x - b.x) / l : 1,
            v = l ? (a.z - b.z) / l : 0,
            k = (1.24 - l) * 0.5
          a.x += u * k
          a.z += v * k
          b.x -= u * k
          b.z -= v * k
          constrain(a, 0.58)
          constrain(b, 0.58)
        }
    const speed = Math.hypot(ball.vx, ball.vz)
    if (speed > 0.12) {
      moving = true
      const x = (ball.x += ball.vx * dt),
        z = (ball.z += ball.vz * dt)
      constrain(ball, 0.37)
      ball.vx *= x === ball.x ? 0.946 : -0.78
      ball.vz *= z === ball.z ? 0.946 : -0.78
      ball.angle += speed * dt * 2.7
    }
    for (const p of people) {
      const l = dist(p, ball)
      if (l < 1.06 && (p.vx || p.vz) && now >= (ball.next || 0)) {
        ball.vx = ((ball.x - p.x) / (l || 1)) * 9
        ball.vz = ((ball.z - p.z) / (l || 1)) * 9
        ball.next = now + 260
        moving = true
      }
    }
    clouds = clouds.filter((c) => t < c[2] + 1.24)
    const data = JSON.stringify(snapshot())
    events = []
    for (const p of people) {
      const ws = p.owner?.ws
      if (ws?.readyState === 1 && ws.bufferedAmount < 32768) ws.send(data)
    }
    slow =
      moving &&
      !clouds.length &&
      speed <= 0.12 &&
      !people.some((p) => p.swing || p.dizzy || (p.owner?.ws && (p.vx || p.vz)))
    if (moving || clouds.length) schedule(slow ? 190 : 60)
    else if (isFinite(next)) schedule(Math.max(60, next - now))
    else timer = null
  }
  function stop() {
    clearTimeout(timer)
    timer = null
    people = []
    clouds = []
    events = []
    Object.assign(ball, { x: 0, z: 1.65, vx: 0, vz: 0, angle: 0, next: 0 })
  }
  return {
    stop,
    sync(rows) {
      if (!rows.some((s) => s?.ws)) return stop()
      const old = people
      people = rows.map((s, i) => (s ? old.find((p) => p.owner === s) : !old[i]?.owner ? old[i] : null))
      const used = new Set(people.filter(Boolean).map((p) => p.look))
      rows.forEach((s, i) => {
        if (people[i]) return
        // The lobby owns this look. It is never stored on the seat or sent in a round.
        let look = i
        while (used.has(look)) look = (look + 1) % 12
        used.add(look)
        const [x, z] =
          starts.find(([x, z]) => people.every((p) => !p || dist(p, { x, z }) > 1.28)) || starts[i]
        people[i] = {
          owner: s,
          look,
          x,
          z,
          vx: 0,
          vz: 0,
          yaw: -x * 0.07,
          walk: 0,
          dizzy: 0,
          grace: 0,
          swing: 0,
          next: performance.now() + 2100 + Math.random() * 4900,
        }
      })
      if (people.some((p) => !p.owner?.ws) && (!timer || people.some((p) => !old.includes(p)))) schedule(60)
    },
    view(s) {
      return {
        props,
        me: people.findIndex((p) => p.owner === s),
        labels: people.map((p, i) => [p.owner?.name || '电脑' + (i + 1), p.look, !!p.owner?.ready]),
        frame: snapshot(),
      }
    },
    input(s, m) {
      const p = people.find((p) => p.owner === s)
      if (!p) return
      if (!Number.isFinite(m.x) || !Number.isFinite(m.z)) return
      const len = Math.max(1, Math.hypot(m.x, m.z)),
        now = performance.now()
      p.vx = m.x / len
      p.vz = m.z / len
      p.expiry = now + 600
      if (m.hit === true) swing(p)
      if (m.gas === true && !p.dizzy && now >= (p.gas || 0)) {
        p.gas = now + 10000
        events.push({ kind: 'gas', x: p.x, z: p.z })
        clouds.push([p.x, p.z, t + 0.86])
      }
      slow = false
      if (now - last >= 60) schedule(0)
      else schedule(Math.max(1, 60 - now + last))
    },
  }
}
