// Scene timing follows the authoritative phase clock, including on reconnect.
const fxGroup = (parent, markup = '') => {
  const g = S('g', {}, parent)
  g.innerHTML = markup
  return g
}
const fxMove = (el, x, y, k = 1, a = 0, opacity = 1) => {
  el.setAttribute('transform', `translate(${x} ${y}) rotate(${a}) scale(${k})`)
  el.setAttribute('opacity', clamp(opacity, 0, 1))
}
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1)
const smooth = (u) => u * u * (3 - 2 * u)
const mixAt = (x, y, t) => x + (y - x) * t
function fxText(parent, text, y, color = '#fff0cf', size = 14) {
  const el = S(
    'text',
    {
      y,
      'text-anchor': 'middle',
      style: `font:800 ${size}px var(--disp);paint-order:stroke;stroke:#0b1020;stroke-width:4px;stroke-linejoin:round;fill:${color}`,
    },
    parent,
  )
  el.textContent = text
  return el
}
const tears =
  '<path fill="#6ddaff" d="M-14 0h7v13q-4 8-9 2zM14 0h-7v13q4 8 9 2z"/><path d="M-15 -4l8 2m22 -2l-8 2M-6 11Q0 1 6 11"/>'
const emotions = {
  small: [
    '<path fill="#71dcff" d="M0 -14Q-18 10 0 11Q16 10 0 -14"/>',
    '<path fill="#ebeeff" d="M-14 8Q-1 6 -3 0C-6-13 12-15 14-5Q18 6 6 8Z"/>',
    '<circle cx="-11" r="3"/><circle r="3"/><circle cx="11" r="3"/>',
  ],
  big: [
    '<path stroke="#ff5355" stroke-width="5" d="M-15 -5Q-5 -4 -5 -15M5 -15Q5 -4 15 -5M15 5Q4 4 5 15M-5 15Q-4 4 -15 5"/>',
    '<path fill="#fff" d="M-6 15Q-14 8 -5 5C-25 0-13-14-6-9C-3-24 16-15 10-6Q21 3 5 6L9 12Z"/>',
    tears,
  ],
  gain: [
    '<path fill="#ffdf72" d="M-7 7V-9L11-14V3a6 5 0 1 1-3-4v-7L-4-5V8a6 5 0 1 1-3-1"/>',
    '<circle cx="-10" r="9"/><circle cx="10" r="9"/><text x="-17" y="5" style="font:bold 15px sans-serif;fill:#563111;stroke:none">$ $</text>',
    '<path d="M-15 1q4-10 10-1M5 0q6-9 10 1M-6 7Q4 19 10 6"/><circle cx="9" cy="10" r="6" fill="#ffd1a0"/>',
  ],
  loss: [tears, '<path fill="#ff5561" d="M-2-8C-19-24-25 1-5 13L-1 5L-7 1ZM3-8C19-24 25 1 0 16L5 4L-1 0Z"/>'],
}
function emotion(parent, kind, y, force = 1) {
  const a = emotions[kind],
    g = fxGroup(
      parent,
      `<g transform="translate(12 ${y}) scale(${force})" stroke="${kind === 'gain' ? '#8d531b' : '#fff'}" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" fill="${kind === 'gain' ? '#ffd358' : '#fff'}">${a[Math.floor(Math.random() * a.length)]}</g>`,
    )
  const anim = g.animate(
    [
      { opacity: 0, transform: 'translateY(9px)' },
      { opacity: 1, offset: 0.15, transform: 'translateY(-5px)' },
      { opacity: 1, offset: 0.68, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(-15px)' },
    ],
    1550,
  )
  anim.onfinish = () => g.remove()
}
function actorFx(parent, p) {
  const g = fxGroup(parent, '<ellipse rx="22" ry="6" fill="#06091b" opacity=".7"/>' + figure(p.look))
  fxText(g, p.name, -84, p.c)
  p.tok.style.visibility = 'hidden'
  return g
}
function stride(g, t, power = 1) {
  const angle = Math.sin(t * 44) * 43 * power
  for (const [joint, a] of [
    ['l0', angle],
    ['l1', -angle],
    ['a0', -angle],
    ['a1', angle],
  ])
    g.querySelector('.' + joint)?.setAttribute('transform', 'rotate(' + a + ')')
  return Math.abs(angle) / 10
}
function constable(parent) {
  return fxGroup(
    parent,
    `<ellipse rx="22" ry="6" fill="#080d20"/>
 <g stroke-linecap="round" stroke-width="10" stroke="#172544"><g transform="translate(-6 -15)"><path class="l0" d="M0 0V14"/></g><g transform="translate(6 -15)"><path class="l1" d="M0 0V14"/></g></g>
 <rect x="-14" y="-36" width="28" height="24" rx="5" fill="#3574da"/><path fill="#ffd459" d="M3-30h8v5l-4 3-4-3z"/><path stroke="#121f39" stroke-width="5" d="M-14-16H14"/>
 <g stroke-linecap="round" stroke-width="9" stroke="#2461bd"><g transform="translate(-13 -29)"><path class="a0" d="M0 0l-6 13"/></g><g transform="translate(13 -29)"><path class="a1" d="M0 0l7 11"/></g></g>
 <rect x="-21" y="-67" width="42" height="36" rx="15" fill="#ffc58b"/><path d="M-19-53H19M-17-53Q-13-34-3-53M17-53Q13-34 3-53" fill="#111a31" stroke="#111a31" stroke-width="3"/>
 <path d="M-21-61L-27-71Q0-88 27-71L21-59Z" fill="#2858ae" stroke="#0e1f40" stroke-width="3"/><path d="M-21-60Q9-45 34-58L21-62Z" fill="#101931"/><path fill="#ffda61" d="M-6-73H6V-65L0-61-6-65Z"/><circle cx="-20" cy="-45" r="5" fill="#f1a671"/><path d="M-21-45Q-14-32 3-36" fill="none" stroke="#142138" stroke-width="2"/><path d="M-5-38h10" stroke="#75412d" stroke-width="3"/>`,
  )
}
function cuffs(parent, w) {
  const g = fxGroup(parent)
  for (const [stroke, width] of [
    ['#101832', 7],
    ['#def4ff', 3.5],
  ]) {
    const layer = S('g', { stroke, 'stroke-width': width, fill: 'none' }, g)
    for (const cx of [-w, w]) S('circle', { cx, r: 7 }, layer)
    S('path', { d: `M${7 - w} 0Q0 12 ${w - 7} 0`, 'stroke-dasharray': '5 1' }, layer)
  }
  return g
}
function sparks(parent, n, color) {
  const bits = Array.from({ length: n }, (_, i) =>
    S(
      i % 2 ? 'circle' : 'rect',
      { r: 2 + (i % 4), width: 6, height: 6, fill: i % 3 ? color : '#fff' },
      parent,
    ),
  )
  return (t, x, y, r = 65) =>
    bits.forEach((b, i) => {
      const a = i * 2.4,
        d = r * (0.55 + i / n) * t
      fxMove(
        b,
        x + Math.cos(a) * d,
        y + Math.sin(a) * d - 32 * t + 42 * t * t,
        1 - t,
        360 * t,
        t > 0 ? 1 - t * t : 0,
      )
    })
}
function policeScene(h, g) {
  const mode = h.scene,
    p = pl[h.target],
    other = pl[h.dest],
    victim = actorFx(g, p)
  const officer = constable(g),
    revenge = mode === 'revenge',
    redirect = mode === 'redirect' || mode === 'point'
  const partner = revenge ? actorFx(g, pl[h.source]) : redirect ? actorFx(g, other) : null
  const chain = cuffs(g, revenge ? 21 : 14)
  const flash = sparks(g, 16, '#92ddff')
  const paper = fxGroup(
    g,
    '<rect x="-24" y="-33" width="48" height="66" rx="3" stroke="#ebbd66" stroke-width="4" fill="#fff6d8"/><path stroke="#bd9860" stroke-width="2" d="M-16-23H16M-16 9H16M-16 16H5"/><circle cx="12" cy="20" r="7" fill="#d73448"/>',
  )
  S(
    'text',
    { 'text-anchor': 'middle', style: 'font:bold 17px var(--disp);fill:#a5283a' },
    paper,
  ).textContent = '免罪'
  const hand = fxGroup(
    g,
    '<path d="M0 0L18 -7H38" stroke="#201c34" stroke-width="13" stroke-linecap="round"/><path d="M0 0L18 -7H38" stroke="#ffd5a6" stroke-width="9" stroke-linecap="round"/><circle cx="24" cy="-5" r="8" fill="#ffd5a6"/><path d="M52-18L65-7 52 4M67-18L80-7 67 4" stroke="#ffe076" stroke-width="5" fill="none"/>',
  )
  const alert = fxText(g, '!', -97, '#ff626a', 26)
  const origin = P[p.pos],
    end = redirect ? P[other.pos] : origin
  const dx = end.x - origin.x,
    dy = end.y - origin.y,
    dir = dx < 0 ? -1 : 1
  return (t) => {
    const travel = redirect ? smooth(span(t, 0.29, 0.62)) : 0
    const leave = ['arrest', 'redirect', 'revenge'].includes(mode)
      ? smooth(span(t, redirect ? 0.78 : 0.58, 1))
      : 0
    const fade = span(leave, 0.68, 1)
    const lock = span(t, redirect ? 0.62 : 0.34, redirect ? 0.72 : 0.44)
    const run = mode === 'frame' ? smooth(span(t, 0.1, 0.8)) : h.approach ? smooth(span(t, 0.04, 0.36)) : 1
    const freed = mode === 'pardon' ? smooth(span(t, 0.44, 0.97)) : 0
    const x = travel * dx,
      y = travel * dy
    const offset = revenge ? 34 : 0
    const ox = redirect
      ? dir * (-63 + 116 * Math.sin(travel * Math.PI) - leave * 170)
      : -63 - 180 * (1 - run) - freed * 190 - offset - leave * 170
    const moving = run < 1 || freed > 0 || leave > 0 || (travel > 0 && travel < 1)
    const bob = stride(officer, t, moving ? 1 : 0)
    fxMove(officer, x + ox, y - bob, 1, moving ? -7 : 0, mode === 'point' ? 0 : 1 - Math.max(freed, fade))
    const turn = redirect ? span(t, 0.22, 0.68) : mode === 'pardon' ? span(t, 0.36, 0.48) : 0
    const facing = redirect ? dir : 1
    officer.setAttribute(
      'transform',
      officer.getAttribute('transform') +
        ' scale(' +
        facing * Math.cos((redirect ? turn * 2 : turn) * Math.PI) * Math.cos(leave * Math.PI) +
        ' 1)',
    )
    officer
      .querySelector('.a0')
      .setAttribute('transform', 'rotate(' + (moving ? Math.sin(t * 44) * 42 : -42) + ')')

    const bounce = stride(victim, t, redirect ? 0 : leave > 0 ? 1 : 0)
    fxMove(
      victim,
      redirect ? 0 : -offset * lock - leave * 170,
      -bounce,
      1,
      mode === 'frame' ? Math.sin(32 * t) * 4 : 0,
      redirect ? 1 : 1 - fade,
    )
    if (partner) {
      const come = revenge ? smooth(span(t, 0, 0.36)) : 1
      const bob = stride(partner, t, leave > 0 || come < 1 ? 1 : 0)
      fxMove(
        partner,
        revenge ? 34 + 148 * (1 - come) - leave * 170 : dx - dir * leave * 170,
        (revenge ? 0 : dy) - bob,
        1,
        0,
        come * (1 - fade) * (redirect ? travel : 1),
      )
    }
    const arrested = ['arrest', 'redirect', 'revenge'].includes(mode)
    fxMove(
      chain,
      x - (redirect ? dir : 1) * leave * 170,
      y - 14,
      1 + 0.45 * Math.sin(lock * Math.PI),
      0,
      arrested ? lock * (1 - fade) : 0,
    )
    fxMove(paper, 29, -48 - 13 * Math.sin(t * 3), mode === 'pardon' ? smooth(span(t, 0.05, 0.32)) : 0, -10)
    fxMove(hand, dir * 10, -26, redirect ? (1 - travel) * smooth(span(t, 0, 0.14)) : 0, dir < 0 ? 180 : 0)
    fxMove(alert, -64, 0, 1, 0, mode === 'frame' ? run : 0)
    if (arrested) flash(span(t, redirect ? 0.65 : 0.4, redirect ? 0.84 : 0.62), x, y - 15)
    else if (mode === 'pardon') flash(span(t, 0.25, 0.65), 26, -56)
    return [x, y, 1 + Math.sin(travel * Math.PI) * Math.min(3, Math.hypot(dx, dy) / 220)]
  }
}
function rentScene(h, g, prev) {
  const owner = pl[h.transfer],
    payer = pl[h.target],
    guest = actorFx(g, payer),
    mini = actorFx(g, owner)
  const flagY = Number(lots[h.zoom].b.querySelector('[data-flag]')?.dataset.flag || -50)
  const burst = sparks(g, 18, '#ffd859'),
    poof = sparks(g, 16, '#ccedff')
  const amount = fxText(g, '−' + money(Math.abs(h.amt)), 28, '#ff979c')
  const coins = Array.from({ length: 8 }, () =>
    fxGroup(
      g,
      '<circle r="6" fill="#ffb72f" stroke="#fff5a0" stroke-width="2"/><path d="M0 -3V3" stroke="#bc681d" stroke-width="2"/>',
    ),
  )
  const count = owner.card.querySelector('.m'),
    old = prev?.players?.[owner.i]?.cash ?? owner.cash

  let reacted = false,
    received = false
  return (t) => {
    const pop = smooth(span(t, 0.02, 0.28)),
      gone = smooth(span(t, 0.54, 0.72))
    fxMove(guest, -32, 4, 1, Math.sin(t * 22) * span(t, 0.12, 0.24) * (1 - t) * 10)
    fxMove(
      mini,
      10 + 32 * pop,
      mixAt(flagY, 4, pop) - 28 * Math.sin(pop * Math.PI) - gone * 22,
      0.84 * pop * (1 - gone),
    )
    fxMove(amount, -32, 7 - 4 * t, 1, 0, span(t, 0.1, 0.32))
    burst(span(t, 0.04, 0.32), 10, flagY, 42)
    poof(span(t, 0.55, 0.83), 42, -24, 46)
    const dest = count.getBoundingClientRect()
    const ex = cam.x + ((dest.left + dest.width * 0.25 - innerWidth / 2) * cam.w) / innerWidth - P[h.zoom].x
    const ey = cam.y + ((dest.top + dest.height * 0.5 - innerHeight / 2) * cam.h) / innerHeight - P[h.zoom].y
    const hands = pl.map((p) => p.card.querySelector('.hand').getBoundingClientRect()).filter((b) => b.width)
    const margin = (8 * innerWidth) / cam.w
    coins.forEach((c, i) => {
      const u = span(t, 0.15 + i * 0.02, 0.4 + i * 0.02),
        v = span(t, 0.5 + i * 0.016, 0.83 + i * 0.016)
      const x = mixAt(-24 + 66 * u, ex, 1 - (1 - v) ** 2)
      const y = mixAt(-24 - (32 + i * 3) * Math.sin(Math.PI * u), ey, v)
      const [sx, sy] = toScreen(P[h.zoom].x + x, P[h.zoom].y + y)
      const hidden = hands.some(
        (b) => sx > b.left - margin && sx < b.right + margin && sy > b.top - margin && sy < b.bottom + margin,
      )
      fxMove(c, x, y, 1, 0, u > 0 && v < 1 && !hidden ? 1 : 0)
    })
    if (!reacted && t > 0.22) {
      reacted = true
      emotion(guest, h.large ? 'big' : 'small', -117, h.large ? 1.25 : 1)
      emotion(mini, 'gain', -110)
    }
    const f = span(t, 0.76, 0.97)
    count.textContent = money(Math.round(mixAt(old, owner.cash, f)))
    if (!received && f > 0) {
      received = true
      count.animate(
        [
          { filter: 'brightness(1)' },
          { filter: 'brightness(2)', transform: 'scale(1.09)' },
          { filter: 'brightness(1)' },
        ],
        520,
      )
      if (owner !== payer) cashChange(owner, Math.abs(h.amt))
      emotion(owner.tok, 'gain', -116)
    }
  }
}
function brokeScene(h, g) {
  const p = pl[h.target],
    body = actorFx(g, p),
    soul = fxGroup(g, figure(p.look))
  S('ellipse', { cy: -79, rx: 18, ry: 5, fill: 'none', stroke: '#ffec8b', 'stroke-width': 3 }, soul)
  soul.style.filter = 'grayscale(1) brightness(1.6)'
  const streak = sparks(g, 26, '#c4edff')
  const sign = fxText(g, '破产', 42, '#ff8976', 25)
  const purse = fxGroup(
    g,
    '<path d="M-21-13H20V13H-21Z" fill="#b7583d" stroke="#f9b477" stroke-width="3"/><path d="M5-6H23V6H5Z" fill="#ffa55c"/><circle cx="11" r="3" fill="#543331"/>',
  )
  emotion(body, 'loss', -110)
  return (t) => {
    const fall = smooth(span(t, 0.18, 0.38)),
      rise = smooth(span(t, 0.35, 0.96))
    fxMove(body, -25 * fall + Math.sin(68 * t) * 3 * (1 - fall), 0, 1, -76 * fall, 1 - rise)
    fxMove(
      soul,
      22 * Math.sin(rise * 7),
      -145 * rise,
      0.83,
      8 * Math.sin(t * 15),
      span(t, 0.32, 0.48) * 0.77 * (1 - span(t, 0.74, 1)),
    )
    fxMove(
      purse,
      44,
      2 - 50 * (1 - fall) - 30 * Math.sin(fall * Math.PI),
      0.85,
      fall * 160,
      span(t, 0.09, 0.18) * (1 - rise),
    )
    fxMove(sign, 0, 0, 1 + 0.24 * Math.sin(Math.PI * span(t, 0.35, 0.47)), 0, span(t, 0.27, 0.36))
    streak(span(t, 0.32, 0.66), 0, -30, 96)
    return [0, -45 * rise, 1.13]
  }
}
function propertyScene(h, g, prev) {
  const t = L[h.zoom],
    old = prev?.lots?.[h.zoom],
    burst = sparks(g, 32, '#ffe19b')
  const prop = fxGroup(g)
  const original = {
    ...t,
    owner: old?.[0] ?? h.owner ?? h.source,
    level: old?.[1] ?? h.floors ?? t.level,
    building: old?.[5],
  }
  if (original.owner >= 0) building(prop, original)
  const base = fxGroup(g)
  if (t.owner >= 0) building(base, t)
  if (h.scene === 'sell') {
    const rub = fxText(g, '+' + money(h.refund), -87, '#97ffc4', 19)
    const who = actorFx(g, pl[h.target])
    emotion(who, 'loss', -108)
    return (u) => {
      fxMove(who, -64, 16, 0.83)
      fxMove(prop, 0, 0, 1 - u * 0.4, 10 * u, 1 - u)
      fxMove(base, 0, 0, 1, 0, u)
      fxMove(rub, 0, -33 * u)
      burst(u, 0, -20)
    }
  }
  if (h.scene === 'coup') {
    const oldOwner = actorFx(g, pl[h.source]),
      buyer = actorFx(g, pl[h.target])
    const deed = fxGroup(
      g,
      '<rect x="-31" y="-21" width="62" height="42" rx="5" fill="#ffedc2" stroke="#fda644" stroke-width="3"/><path d="M-21 11H20" stroke="#a66530" stroke-width="2"/>',
    )
    S(
      'text',
      { y: 4, 'text-anchor': 'middle', style: 'font:800 15px var(--disp);fill:#b53d30' },
      deed,
    ).textContent = '地契'
    const seal = fxText(g, '过户', -24, '#ffe685', 20)
    return (u) => {
      const swap = smooth(span(u, 0.16, 0.63)),
        stamp = span(u, 0.58, 0.79)
      fxMove(oldOwner, -75, 12, 0.84, -9 * swap)
      fxMove(buyer, 75, 12 - 13 * Math.sin(stamp * Math.PI), 0.91)
      fxMove(prop, 0, 0, 1, 0, 1 - stamp)
      fxMove(base, 0, 0, 1 + 0.28 * Math.sin(stamp * Math.PI), 0, stamp)
      fxMove(deed, -75 + 150 * swap, -98 - 32 * Math.sin(swap * Math.PI), 1, 15 - 30 * swap, 1 - stamp)
      fxMove(seal, 0, 0, 2 - stamp, -12, stamp)
      burst(span(u, 0.55, 0.94), 0, -42, 90)
    }
  }
  const beast = fxGroup(
    g,
    `<path fill="#873883" stroke="#471553" stroke-width="4" d="M-27-58L-54-88-51-54-72-60-48-15Q-100 3-118-36Q-114 15-32 4L22 1Z"/>
 <path fill="#d45ab3" stroke="#512358" stroke-width="4" d="M-41-56Q-43-98-18-102L-20-126-1-108Q23-110 30-88L56-75V-56H19L35-24 38 0H8L0-19-10 0H-42Z"/>
 <path d="M-32 -48L-56-20M12-44L45-29" stroke="#fa95d8" stroke-width="19" stroke-linecap="round"/>
 <path d="M-16-88L18-94Q15-63-16-88" fill="#fff497"/><circle cx="7" cy="-86" r="5"/>
 <path d="M13-69H52L46-55 39-68 30-55 25-67 19-60Z" fill="white"/><path d="M-32-6L-24-15-20-6M15-6L23-15 30-6" fill="#fff0cf"/>`,
  )
  return (u) => {
    const hit = span(u, 0.38, 0.51),
      jump = smooth(span(u, 0.1, 0.48)),
      exit = span(u, 0.68, 0.99)
    fxMove(prop, 0, 0, 1 - hit, hit * 18)
    fxMove(base, 0, 0, 1, 0, hit)
    fxMove(
      beast,
      -150 + 150 * jump + 200 * exit,
      4 - 90 * Math.sin(Math.PI * jump) - 125 * Math.sin(Math.PI * exit),
      0.88,
      -10 + 15 * jump,
      jump * 3 * (1 - exit),
    )
    burst(span(u, 0.44, 0.87), 0, -23, 120)
    return [Math.sin(135 * u) * 7 * (1 - hit) * jump, 0, 1.22]
  }
}
function playScene(h, prev) {
  const origin = P[h.zoom],
    layer = fxGroup($('scene'))
  fxMove(layer, origin.x, origin.y)
  const render =
    h.scene === 'rent'
      ? rentScene(h, layer, prev)
      : h.scene === 'broke'
        ? brokeScene(h, layer)
        : ['sell', 'coup', 'monster'].includes(h.scene)
          ? propertyScene(h, layer, prev)
          : policeScene(h, layer)
  const start = { ...cam }
  function frame() {
    if (snapshot?.phase !== h) return
    const u = clamp((Date.now() + offset - h.start) / (h.end - h.start), 0, 1)
    const [x, y, z] = render(u) || [0, 0, 1]
    const k = Math.min(innerWidth / 255, innerHeight / 335, 3.1) / z
    const a = smooth(span(u, 0, h.scene === 'sell' ? 0.24 : h.scene === 'rent' ? 0.14 : 0.15))
    Object.assign(aim, { x: origin.x + x, y: origin.y + y - 34, w: innerWidth / k, h: innerHeight / k })
    for (const key in cam) cam[key] = mixAt(start[key], aim[key], a)
    view()
    if (h.scene === 'wait' && u > 0.02) return
    if (u < 1) animationId = requestAnimationFrame(frame)
  }
  frame()
}
