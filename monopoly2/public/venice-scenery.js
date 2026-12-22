// Venice scenery — unified Shanghai-style overlay (12-18 统一画风).
// The shared city(g) in index.html paints the black-edged slab, navy ground, the blue river
// and Shanghai-style dim buildings. This module only layers Venice differences on top:
//   ground(g) -> 4 narrow canals in courtyard gaps (Shanghai river colours), 4 stone bridges,
//                moored/gliding gondolas with warm lead lamps. No backdrop / outer sea / sky.
//   front(g)  -> empty group (the shared city owns the distant scenery; no moon/skyline).
//   dock/dockPiles/gondola/boatSVG -> complete SVG strings, signatures unchanged.
;(function (root) {
  'use strict'
  // ── Shanghai landmark / river palette (same family as scenes.js) ─────────
  const INK = '#303759'
  const IVORY = '#fff1cd', STONE = '#ceb599', GLOW = '#ffcb62', RED = '#ee5366', MINT = '#50cbad'
  const GLASS = '#77c5ea', BLUE = '#4278af', SNOW = '#eef6ff', PURPLE = '#9279bb'
  const RIVER_OUT = '#1c4170', RIVER_IN = '#16355f', RIPPLE_A = '#2a5a8e', RIPPLE_B = '#3a6ea8'
  const DARK = '#23294a', DEEP = '#141c36', STEEL_L = '#5a668c', STEEL = '#33406a', STEEL_D = '#232b4c'
  const RED_D = '#a63e56', GOLD_D = '#b9893f'
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const attrs = (o) => Object.keys(o).map((k) => ' ' + k + '="' + esc(o[k]) + '"').join('')
  const tag = (n, o) => '<' + n + attrs(o) + '/>'
  const pth = (d, fill, stroke, w, extra) => tag('path', Object.assign({ d, fill: fill || 'none', stroke: stroke || INK, 'stroke-width': w == null ? 2 : w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, extra || {}))
  const L = (d, stroke, w, extra) => tag('path', Object.assign({ d, fill: 'none', stroke: stroke || INK, 'stroke-width': w == null ? 2 : w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, extra || {}))
  const R = (x, y, w, h, fill, stroke, sw, rx) => tag('rect', { x, y, width: w, height: h, rx: rx == null ? 0 : rx, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw, 'stroke-linejoin': 'round' })
  const C = (cx, cy, r, fill, stroke, sw) => tag('circle', { cx, cy, r, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw })
  const E = (cx, cy, rx, ry, fill, stroke, sw) => tag('ellipse', { cx, cy, rx, ry, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw })
  const Q = (points, fill, stroke, sw, extra) => tag('polygon', Object.assign({ points, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw, 'stroke-linejoin': 'round' }, extra || {}))
  const G = (transform, inner, extra) => '<g transform="' + esc(transform) + '"' + (extra ? attrs(extra) : '') + '>' + inner + '</g>'
  const animate = (attr, values, dur, extra) => '<animate attributeName="' + attr + '" values="' + values + '" dur="' + dur + 's" repeatCount="indefinite"' + (extra ? ' ' + extra : '') + '/>'
  function mount(g, markup) {
    if (g && typeof g.insertAdjacentHTML === 'function') { g.insertAdjacentHTML('beforeend', markup); return g }
    return markup
  }

  // ── gondola (dark Shanghai navy hull, ivory/gold trim, warm lead lamp) ────
  function stripedPole(x, top, bottom, half) {
    const h = bottom - top
    let s = R(x - half, top, half * 2, h, SNOW, INK, 1.6, half)
    let d = ''
    for (const [a, b] of [[0.10, 0.28], [0.45, 0.61], [0.77, 0.91]]) {
      const y0 = top + h * a, y1 = top + h * b
      d += 'M' + (x - half + 0.3) + ' ' + y0 + 'H' + (x + half - 0.3) + 'V' + y1 + 'H' + (x - half + 0.3) + 'Z'
    }
    s += pth(d, RED, 'none', 0)
    s += R(x - half, top, half * 2, h, 'none', INK, 1.6, half)
    s += E(x, top + 1.2, half, 1.8, IVORY, INK, 1.2)
    return s
  }
  function gondolaInner(o) {
    o = o || {}
    const hull = o.hull || DARK, trim = o.trim || GLOW, seat = o.seat || RED, lampColor = o.lampColor || GLOW
    let s = ''
    s += pth('M-28 -10 C-25 -3 -18 1 -8 2 C4 5 13 3 20 -2 C24 -5 26 -8 28 -13 C26 -5 24 2 18 5 C7 9 -11 9 -22 5 C-27 2 -28 -3 -28 -10 Z', hull, INK, 2)
    s += L('M-25 -5.4 C-20 0 -8 2.4 3 2.6 C14 2.4 22 -3.2 26.4 -9.2', trim, 1.7)
    s += L('M-20 5 C-9 8.2 8 8.2 17 5', DEEP, 1.5)
    s += pth('M-10 -0.4 Q0 -4.2 12 -2.2 L13 1.7 Q3 3.2 -8 2.3 Z', seat, INK, 1.3)
    s += L('M-5 0.2 Q2 -1.8 9 -0.6', '#f7a3b1', 1.1)
    s += pth('M-28 -10 Q-30.5 -14.5 -27.5 -17 Q-24.2 -17 -24.8 -13.6 Q-26.4 -12.8 -26.4 -13.4', 'none', trim, 1.9)
    s += pth('M25 -6 L28 -23 H31 L30 -17 H33 L30 -14 L32 -11 L27 -9 Z', SNOW, INK, 1.3)
    s += L('M29.4 -20 V-8.4', GLASS, 1)
    if (o.lamp) {
      s += L('M25 -20 V-18 H22.4', INK, 1.6)
      s += L('M21 -17.6 V-14.6', INK, 1.4)
      s += C(21, -16, 3.4, lampColor, INK, 1.4)
      s += C(21, -16, 1.25, IVORY, 'none', 0)
    }
    return s
  }
  function gondola(opts) {
    const o = Object.assign({ lamp: false, flip: false }, opts || {})
    const inner = gondolaInner({ lamp: !!o.lamp, lampColor: o.lampColor || GLOW, hull: o.hull || DARK, trim: o.trim || GLOW, seat: o.seat || RED })
    const body = o.flip ? '<g transform="scale(-1 1)">' + inner + '</g>' : inner
    return '<g class="v-gondola v-empty" data-venice-gondola="empty" data-bow-x="' + (o.flip ? -21 : 21) + '" data-bow-y="-16">' + body + '</g>'
  }
  function boatSVG(color, opts) {
    const o = Object.assign({ flip: false, lamp: true }, opts || {})
    const c = color || GLOW
    const inner = gondolaInner({ lamp: o.lamp !== false, lampColor: c, trim: c, hull: o.hull || DARK, seat: o.seat || RED })
    const body = o.flip ? '<g transform="scale(-1 1)">' + inner + '</g>' : inner
    return '<g class="v-gondola v-boat" data-venice-gondola="boat" data-bow-x="' + (o.flip ? -21 : 21) + '" data-bow-y="-16" data-rider-x="0" data-rider-y="-7">' + body + '</g>'
  }
  // straight-edged little water basin (hexagon aligned with the grid, no oval dock base)
  const BASIN_OUT = '-25 -3 -9 -12 24 -5 29 2 12 11 -21 4'
  const BASIN_IN = '-22 -3 -8 -9 21 -4 25 1.5 11 8 -19 3'
  function dockPiles(opts) {
    const o = opts || {}
    let s = ''
    s += Q('-22 -3 -8 -11 20 -4 23 2 9 9 -19 3', RIVER_OUT, 'none', 0)
    s += Q('-18 -3 -6 -8 17 -3 19 1.5 8 6 -16 2', RIVER_IN, 'none', 0)
    s += L('M-12 -1 q3 -2 6 0 t6 0 t6 0 M2 2 q3 -2 6 0', RIPPLE_B, 1.4)
    s += stripedPole(13, -30, 1.4, 2.9)
    s += stripedPole(20.5, -23.5, 1, 2.6)
    if (o.lamp) {
      s += L('M-5 -2 V-22 Q-5 -27 0 -26 V-23', INK, 2.2)
      s += pth('M-4 -23 H4 L5.4 -15.4 H-5.4 Z', GLOW, INK, 1.7)
      s += pth('M-6.4 -23 H6.4 L0 -29 Z', DARK, INK, 1.4)
      s += C(0, -18.6, 1.5, IVORY, 'none', 0)
      s += L('M-5 -12.4 h10 M-6 -8.4 h24', RIPPLE_B, 1.6)
    }
    return '<g class="v-piles" data-venice-dock="piles">' + s + '</g>'
  }
  function dock(opts) {
    const o = Object.assign({ boat: true, piles: true, lamp: true }, opts || {})
    let s = ''
    s += Q(BASIN_OUT, RIVER_OUT, 'none', 0)
    s += Q(BASIN_IN, RIVER_IN, 'none', 0)
    s += L('M-15 -1 q3 -2 6 0 t6 0 t6 0 M-12 -4 q3 -2 6 0 t6 0 M16 3 q3 -2 6 0', RIPPLE_B, 1.5)
    s += L('M-10 0 q3 -2 6 0 M4 4 q3 -2 6 0', RIPPLE_A, 1.4)
    s += L('M-24 1.6 h7 M-21 3.8 h5', GLOW, 1.7, { opacity: 0.8 })
    // slate jetty (Shanghai navy-blue greys, no warm browns)
    s += pth('M-30 -9 L18 -15 L27 -10.6 L-21 -4 Z', STEEL_L, INK, 1.8)
    s += pth('M-21 -4 H27 V-0.2 H-21 Z', STEEL_D, INK, 1.7)
    s += L('M-16 -4.8 L-16 -1 M-10 -4.4 L-10 -0.6 M-4 -4 L-4 -0.2 M2 -3.6 L2 0.2 M8 -3.2 L8 0.6 M14 -2.8 L14 0.8', INK, 1.2)
    s += L('M-22 -8.2 L-12 -4.9 M-14 -9.7 L-4 -6.4 M-6 -11.1 L4 -7.9 M2 -12.6 L12 -9.4 M10 -14.1 L20 -10.9', STEEL_D, 1.3)
    s += R(-25, -6.8, 3.4, 6.4, STEEL_D, INK, 1.4, 1)
    s += R(21.2, -4.4, 3.2, 4.6, STEEL_D, INK, 1.4, 1)
    if (o.lamp) {
      s += L('M-25 -9 V-32', INK, 2.8)
      s += L('M-25 -32 Q-25 -37 -19.4 -36 V-32.4', INK, 2.4)
      s += pth('M-23.6 -32.4 H-15.2 L-13.4 -24.2 H-25.4 Z', GLOW, INK, 1.8)
      s += pth('M-25.8 -32.4 H-13 L-19.3 -38.4 Z', DARK, INK, 1.5)
      s += C(-19.3, -27.8, 1.7, IVORY, 'none', 0)
      s += L('M-22 -32.4 L-20.4 -24.4', IVORY, 1.3)
    }
    if (o.piles !== false) {
      s += stripedPole(19.6, -32, 1.6, 2.7)
      s += stripedPole(25.4, -25, 0.8, 2.4)
    }
    if (o.boat !== false) {
      s += G('translate(2.5 -7.2) scale(.82)', '<g class="v-idle-boat">' + gondolaInner({ lamp: false }) + '</g>', { 'data-venice-dock-boat': 'idle' })
      s += L('M-15 -2.6 q4 2 8 0 t8 0', RIPPLE_B, 1.2)
    }
    return '<g class="v-dock" data-venice-dock="' + (o.boat === false ? 'open' : 'idle') + '">' + s + '</g>'
  }

  // ── little isometric stone bridge (Shanghai stone/ink palette, warm lamp) ──
  function isoBridge(x, y, slope, k, canal) {
    k = k == null ? 1 : k
    const Ux = slope === 1 ? 45 : -45, Uy = 23
    const Vx = slope === 1 ? -11 : 11, Vy = 5.6
    const TH = 6
    const c1 = [Ux + Vx, Uy + Vy], c2 = [Ux - Vx, Uy - Vy], c3 = [-Ux - Vx, -Uy - Vy], c4 = [-Ux + Vx, -Uy + Vy]
    const pts = (arr) => arr.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')
    const sideA = [c4, c1, [c1[0], c1[1] + TH], [c4[0], c4[1] + TH]]
    let s = ''
    s += Q(pts(sideA), '#8f887d', INK, 1.5)
    s += Q(pts([c1, c2, [c2[0], c2[1] + TH], [c1[0], c1[1] + TH]]), '#6f6f78', INK, 1.5)
    s += Q(pts([c4, c1, c2, c3]), STONE, INK, 1.8)
    let treads = ''
    for (const t of [-0.55, -0.2, 0.15, 0.5]) {
      const ax = t * Ux, ay = t * Uy
      treads += 'M' + (ax + Vx * 0.72).toFixed(1) + ' ' + (ay + Vy * 0.72).toFixed(1) + 'L' + (ax - Vx * 0.72).toFixed(1) + ' ' + (ay - Vy * 0.72).toFixed(1) + ' '
    }
    s += L(treads, IVORY, 1.5, { opacity: 0.85 })
    s += L('M' + (-Ux + Vx * 0.78).toFixed(1) + ' ' + (-Uy + Vy * 0.78).toFixed(1) + 'L' + (Ux + Vx * 0.78).toFixed(1) + ' ' + (Uy + Vy * 0.78).toFixed(1), IVORY, 1.8)
    s += L('M' + (-Ux - Vx * 0.78).toFixed(1) + ' ' + (-Uy - Vy * 0.78).toFixed(1) + 'L' + (Ux - Vx * 0.78).toFixed(1) + ' ' + (Uy - Vy * 0.78).toFixed(1), '#958f8a', 1.8)
    let posts = ''
    for (const e of [-0.93, 0.93]) for (const side of [-1, 1]) {
      const px = e * Ux + side * Vx * 0.78, py = e * Uy + side * Vy * 0.78
      posts += 'M' + (px - 2.2).toFixed(1) + ' ' + (py + 1).toFixed(1) + 'v-7h4.4v7Z'
    }
    s += pth(posts, IVORY, INK, 1.3)
    const lx = slope * 24 + Vx, ly = 12 + Vy
    s += L('M' + (lx - slope * 6).toFixed(1) + ' ' + (ly + 2).toFixed(1) + 'V' + (ly - 17).toFixed(1), INK, 2)
    s += C(lx - slope * 6, ly - 19, 3, GLOW, INK, 1.3)
    return G('translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + k + ')', s, { class: 'v-court-bridge', 'data-canal': canal })
  }

  // ── canal overlay (world = grid P(c,r) = ((c-r)*64,(c+r)*32)) ────────────
  const HW = 64, HH = 32
  function G2(c, r) { return [Number(((c - r) * HW).toFixed(2)), Number(((c + r) * HH).toFixed(2))] }
  const line = (a, b) => 'M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1]
  // Four canals, all centerlines inside real empty courtyard rectangles:
  //   north courtyard grid c[2.5,9.5] r[2.5,7.5] : two canals crossing (N1 along c at r=4.15, N2 along r at c=6.35)
  //   west  courtyard grid c[2.5,9.5] r[10.5,15.5]: one canal along r at c=6.05
  //   east  courtyard grid c[12.5,17.5] r[5.5,8.5]: one canal along c at r=6.95
  const CANALS = [
    { id: 'north-rialto', a: G2(2.62, 4.15), b: G2(9.38, 4.15), slope: 0.5, bridge: { at: [4.45, 4.15], slope: -1, k: 0.94 } },
    { id: 'north-mercato', a: G2(6.35, 2.62), b: G2(6.35, 7.38), slope: -0.5, bridge: { at: [6.35, 5.35], slope: 1, k: 0.94 } },
    { id: 'west-cannaregio', a: G2(6.05, 10.62), b: G2(6.05, 15.38), slope: -0.5, bridge: { at: [6.05, 13.0], slope: 1, k: 0.98 } },
    { id: 'east-castello', a: G2(12.62, 6.95), b: G2(17.38, 6.95), slope: 0.5, bridge: { at: [15.0, 6.95], slope: -1, k: 0.92 } }
  ]
  const BOATS = [
    // static moored gondolas pointing along their canal
    { canal: 'north-rialto', c: 8.02, r: 4.15, angle: 26.565, k: 0.82, anim: false },
    { canal: 'north-mercato', c: 6.35, r: 6.18, angle: 153.435, k: 0.78, anim: false },
    { canal: 'east-castello', c: 14.15, r: 6.95, angle: 26.565, k: 0.8, anim: false },
    // one slow shuttle gondola along the west canal, lead lamp breathing
    { canal: 'west-cannaregio', c: 6.05, r: 11.55, angle: 153.435, k: 0.84, anim: true, endC: 6.05, endR: 12.25 }
  ]

  function ground(g, opts) {
    let s = ''
    // Ride route lagoon (hidden by default; interface reveals it via body.cinema CSS).
    // Matches play.js gondolaRoutePlans(): centre (0,(M.m-1)*HH=576), rx=R0+4=1300, ry=cy+164=740.
    // Presentation-attribute opacity=0 so a CSS rule `body.cinema .v-route-water{opacity:1}` can override it.
    {
      const cy = 576, rx = 1300, ry = 740
      const ellipseD = (ax, ay) => 'M' + ax + ' ' + cy + 'A' + ax + ' ' + ay + ' 0 1 1 ' + (-ax) + ' ' + cy + 'A' + ax + ' ' + ay + ' 0 1 1 ' + ax + ' ' + cy + 'Z'
      const d = ellipseD(rx, ry)
      s += '<g class="v-route-water" data-route-water="ellipse" data-cx="0" data-cy="' + cy + '" data-rx="' + rx + '" data-ry="' + ry + '" opacity="0" pointer-events="none">'
      s += pth(d, 'none', RIVER_OUT, 90)
      s += pth(d, 'none', RIVER_IN, 74)
      s += pth(ellipseD(rx - 17, ry - 13), 'none', RIPPLE_B, 1.6, { 'stroke-dasharray': '26 60 12 90', opacity: 0.95 })
      s += pth(ellipseD(rx - 25, ry - 20), 'none', '#2f5c92', 1.6, { 'stroke-dasharray': '20 54 10 80', opacity: 0.9 })
      s += '</g>'
    }
    // water: exactly the shared city's river strokes, narrow (outer 64 / inner 50 world px ≈ 1.0–1.1 grid step)
    CANALS.forEach((cn) => {
      const d = line(cn.a, cn.b)
      s += '<g class="v-canal" data-canal="' + cn.id + '">'
      s += L(d, RIVER_OUT, 64, { 'stroke-linecap': 'round' })
      s += L(d, RIVER_IN, 50, { 'stroke-linecap': 'round' })
      s += '<g transform="translate(0 -13)">' + L(d, RIPPLE_B, 1.6, { 'stroke-dasharray': '18 34 7 28', opacity: 0.95 }) + '</g>'
      s += '<g transform="translate(0 9)">' + L(d, RIPPLE_A, 1.5, { 'stroke-dasharray': '14 30 8 38', opacity: 0.95 }) + '</g>'
      s += '</g>'
    })
    // bridges (one per canal, drawn over the water)
    CANALS.forEach((cn) => {
      const b = G2(cn.bridge.at[0], cn.bridge.at[1])
      s += isoBridge(b[0], b[1], cn.bridge.slope, cn.bridge.k, cn.id)
    })
    // gondolas / small boats with lead lamps
    // A left-facing boat is mirrored, so hull and lamp stay the right way up.
    const heel = (b) => (Math.cos(b.angle * Math.PI / 180) < 0 ? { left: true, tilt: b.angle - 180 } : { left: false, tilt: b.angle })
    BOATS.forEach((b, i) => {
      const p = G2(b.c, b.r)
      if (!b.anim) {
        s += G('translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') rotate(' + heel(b).tilt.toFixed(2) + ') scale(' + (heel(b).left ? -b.k : b.k) + ' ' + b.k + ')', gondolaInner({ hull: '#18244a', trim: GLOW, seat: RED_D, lamp: true, lampColor: GLOW }), { class: 'v-boat-venice', 'data-canal': b.canal })
      } else {
        const q = G2(b.endC, b.endR)
        const path = 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1)
        const inner = gondolaInner({ hull: '#18244a', trim: GLOW, seat: RED_D, lamp: true, lampColor: GLOW })
        s += '<g class="v-boat-venice v-boat-move" data-canal="' + b.canal + '"><g>' + animate('opacity', '.82;1;.82', 6.4) + '<animateMotion dur="60s" begin="-4s" repeatCount="indefinite" rotate="0" calcMode="linear" keyPoints="0;1;0" keyTimes="0;.5;1" path="' + path + '"/>' + G('rotate(' + heel(b).tilt.toFixed(2) + ') scale(' + b.k + ')', '<g transform="scale(' + (heel(b).left ? '-1 1' : '1 1') + ')"><animateTransform attributeName="transform" type="scale" dur="60s" begin="-4s" repeatCount="indefinite" calcMode="discrete" values="' + (heel(b).left ? '-1 1;1 1' : '1 1;-1 1') + '" keyTimes="0;.5"/>' + inner + '</g>') + '</g></g>'
      }
    })
    // tiny bow-lamp glints on the canal surface (static, no halo/ellipse): only for moored boats
    BOATS.filter((b) => !b.anim).forEach((b) => {
      const p = G2(b.c, b.r)
      s += L('M' + (p[0] - 9).toFixed(1) + ' ' + (p[1] + 18).toFixed(1) + 'h8 M' + (p[0] + 2).toFixed(1) + ' ' + (p[1] + 22).toFixed(1) + 'h6', GLOW, 1.8, { opacity: 0.7 })
    })
    return mount(g, '<g class="v-ground" data-venice-scenery="ground" pointer-events="none">' + s + '</g>')
  }
  function front(g, opts) {
    return mount(g, '<g class="v-front" data-venice-scenery="front" pointer-events="none"></g>')
  }

  root.VeniceScenery = {
    palette: {
      ink: INK, canal: RIVER_IN, canalLight: RIVER_OUT, aqua: RIPPLE_B, riverOut: RIVER_OUT, riverIn: RIVER_IN, rippleA: RIPPLE_A, rippleB: RIPPLE_B,
      brick: RED, brickLight: '#f58090', brickDark: RED_D, ivory: IVORY, ivoryLight: SNOW, ivoryDark: STONE,
      glow: GLOW, stone: STONE, red: RED, mint: MINT, glass: GLASS, blue: BLUE, snow: SNOW, purple: PURPLE, nightMin: '#0b1229', nightMax: '#1a2447'
    },
    ground, front, dock, dockPiles, gondola, boatSVG
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = root.VeniceScenery
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this)
