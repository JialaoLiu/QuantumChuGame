(function () {
  'use strict'
  var NS = 'http://www.w3.org/2000/svg'
  // Unified night palette: Shanghai-style flat tones, #303759 outlines, #ffcb62 warm lights.
  var INK = '#303759'
  var WARM = '#ffcb62'
  var COOL = '#7fd6ff'
  var GOLD = '#e8b04a'
  var SEA = '#16355f', RIVER_EDGE = '#1c4170', RIPPLE_A = '#3a6ea8', RIPPLE_B = '#2f5c92'

  function make(parent, tag, attrs) {
    if (!parent || typeof parent.appendChild !== 'function') throw new TypeError('DubaiArtB: expected an SVG group')
    var doc = parent.ownerDocument || (typeof document !== 'undefined' ? document : null)
    if (!doc || typeof doc.createElementNS !== 'function') throw new TypeError('DubaiArtB: SVG document unavailable')
    var node = doc.createElementNS(NS, tag)
    if (attrs) {
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key) && attrs[key] !== null && attrs[key] !== undefined) {
          node.setAttribute(key, String(attrs[key]))
        }
      }
    }
    parent.appendChild(node)
    return node
  }

  function shape(parent, tag, attrs) {
    var out = {}
    if (attrs) for (var k in attrs) out[k] = attrs[k]
    if (!Object.prototype.hasOwnProperty.call(out, 'stroke')) out.stroke = INK
    if (!Object.prototype.hasOwnProperty.call(out, 'stroke-width')) out['stroke-width'] = 2.4
    out['stroke-linejoin'] = 'round'
    out['stroke-linecap'] = 'round'
    return make(parent, tag, out)
  }

  function P(parent, d, fill, extra) {
    return shape(parent, 'path', Object.assign({ d: d, fill: fill || 'none' }, extra || {}))
  }
  function R(parent, x, y, w, h, fill, extra) {
    return shape(parent, 'rect', Object.assign({ x: x, y: y, width: w, height: h, fill: fill }, extra || {}))
  }
  function C(parent, cx, cy, r, fill, extra) {
    return shape(parent, 'circle', Object.assign({ cx: cx, cy: cy, r: r, fill: fill }, extra || {}))
  }
  function E(parent, cx, cy, rx, ry, fill, extra) {
    return shape(parent, 'ellipse', Object.assign({ cx: cx, cy: cy, rx: rx, ry: ry, fill: fill }, extra || {}))
  }
  function S(parent, d, stroke, width, extra) {
    return shape(parent, 'path', Object.assign({ d: d, fill: 'none', stroke: stroke || INK, 'stroke-width': width || 2.4 }, extra || {}))
  }
  function G(parent, attrs) {
    return make(parent, 'g', attrs || {})
  }
  function blink(node, dur, begin, low) {
    make(node, 'animate', {
      attributeName: 'opacity',
      values: '1;' + (low === undefined ? '.3' : low) + ';1',
      keyTimes: '0;.5;1',
      dur: (dur || 4) + 's',
      begin: (begin || 0) + 's',
      repeatCount: 'indefinite'
    })
    return node
  }
  function drift(node, values, dur, begin) {
    make(node, 'animateTransform', {
      attributeName: 'transform',
      type: 'translate',
      values: values,
      dur: dur + 's',
      begin: (begin || 0) + 's',
      repeatCount: 'indefinite'
    })
    return node
  }

  function fmt(v) { return Math.round(v * 100) / 100 }
  function dot(x, y, r) {
    return 'M' + fmt(x - r) + ' ' + fmt(y) + 'a' + fmt(r) + ' ' + fmt(r) + ' 0 1 0 ' + fmt(2 * r) + ' 0a' + fmt(r) + ' ' + fmt(r) + ' 0 1 0 ' + fmt(-2 * r) + ' 0Z'
  }
  function rectD(x, y, w, h) {
    return 'M' + fmt(x) + ' ' + fmt(y) + 'h' + fmt(w) + 'v' + fmt(h) + 'h' + fmt(-w) + 'Z'
  }
  function windowGrid(x, y, cols, rows, dx, dy, w, h) {
    var d = ''
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) d += rectD(x + c * dx, y + r * dy, w, h)
    return d
  }
  function petalRing(cx, cy, count, r0, r1, w, phase) {
    var d = ''
    var span = r1 - r0
    var local = [
      [0, -r0],
      [-w, -r0 - span * .34],
      [-w * 1.14, -r1 + span * .17],
      [0, -r1],
      [w * 1.14, -r1 + span * .17],
      [w, -r0 - span * .34],
      [0, -r0]
    ]
    for (var i = 0; i < count; i++) {
      var a = phase + i * Math.PI * 2 / count
      var ca = Math.cos(a), sa = Math.sin(a)
      var q = local.map(function (p) {
        return [fmt(cx + p[0] * ca - p[1] * sa), fmt(cy + p[0] * sa + p[1] * ca)]
      })
      d += 'M' + q[0][0] + ' ' + q[0][1] + ' C' + q[1][0] + ' ' + q[1][1] + ' ' + q[2][0] + ' ' + q[2][1] + ' ' + q[3][0] + ' ' + q[3][1] +
        ' C' + q[4][0] + ' ' + q[4][1] + ' ' + q[5][0] + ' ' + q[5][1] + ' ' + q[6][0] + ' ' + q[6][1] + ' Z'
    }
    return d
  }
  function dotRing(cx, cy, count, dist, r, phase) {
    var d = ''
    for (var i = 0; i < count; i++) {
      var a = (phase || 0) + i * Math.PI * 2 / count
      d += dot(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, r)
    }
    return d
  }
  function spark(x, y, r) {
    return 'M' + fmt(x) + ' ' + fmt(y - r) + ' l' + fmt(r * .34) + ' ' + fmt(r * .66) + ' ' + fmt(r * .66) + ' ' + fmt(r * .34) + ' -' + fmt(r * .66) + ' ' + fmt(r * .34) + ' -' + fmt(r * .34) + ' ' + fmt(r * .66) + ' -' + fmt(r * .34) + ' -' + fmt(r * .66) + ' -' + fmt(r * .66) + ' -' + fmt(r * .34) + ' ' + fmt(r * .66) + ' -' + fmt(r * .34) + 'Z'
  }

  /* 01 ── 德拉黄金市场：金色拱廊、条纹遮棚、金条与项链橱窗 */
  function goldSouk(g) {
    var wall = '#5a4268', trim = '#6d4f70', plum = '#4b3154'
    R(g, -27, -74, 54, 74, wall, { rx: 3, 'stroke-width': 2.5 })
    R(g, -29.5, -70, 6.5, 68, trim, { 'stroke-width': 2.2 })
    R(g, 23, -70, 6.5, 68, trim, { 'stroke-width': 2.2 })
    P(g, 'M-30.5 -74 Q0 -85 30.5 -74 L28 -66 Q0 -76 -28 -66 Z', GOLD, { 'stroke-width': 2.4 })
    S(g, 'M-24 -73 Q0 -81 24 -73', '#ffe08a', 2)
    C(g, 0, -68, 8.6, plum, { 'stroke-width': 2.4 })
    C(g, 0, -68, 5.7, GOLD, { 'stroke-width': 2 })
    P(g, 'M0 -72.4 l1.6 3.1 3.5 .5 -2.5 2.4 .6 3.5 -3.2 -1.7 -3.2 1.7 .6 -3.5 -2.5 -2.4 3.5 -.5 Z', plum, { stroke: 'none' })
    P(g, 'M-24.5 -12 V-45 A8.5 8.5 0 0 1 -7.5 -45 V-12 Z', '#261f40', { 'stroke-width': 2.3 })
    P(g, 'M7.5 -12 V-45 A8.5 8.5 0 0 1 24.5 -45 V-12 Z', '#261f40', { 'stroke-width': 2.3 })
    P(g, 'M-9.5 2 V-35 Q0 -49 9.5 -35 V2 Z', '#1e2442', { 'stroke-width': 2.4 })
    blink(C(g, -16, -45.5, 3.1, WARM, { 'stroke-width': 1.8 }), 4.2, 0)
    blink(C(g, 16, -45.5, 3.1, COOL, { 'stroke-width': 1.8 }), 4.8, -1.4)
    S(g, 'M-19.5 -42 Q-22 -30 -16 -27 Q-10 -30 -12.5 -42', GOLD, 2.5)
    P(g, 'M-16 -29.5 l2.6 2.6 -2.6 2.6 -2.6 -2.6 Z', WARM, { 'stroke-width': 1.6 })
    S(g, 'M10.8 -42 V-31 M15.8 -42 V-28 M20.2 -42 V-33', GOLD, 2.3)
    P(g, 'M-30.5 -23 H30.5 L29 -13 L25.5 -17 L22 -12.5 L18.5 -17 L15 -12.5 L11.5 -17 L8 -12.5 L4.5 -17 L1 -12.5 L-2.5 -17 L-6 -12.5 L-9.5 -17 L-13 -12.5 L-16.5 -17 L-20 -12.5 L-23.5 -17 L-27 -13 Z', '#1d7f88', { 'stroke-width': 2.4 })
    S(g, 'M-23 -22.5 L-25.5 -16 M-13 -22.5 L-13.5 -14.5 M-3 -22.5 L-3 -15 M7 -22.5 L8 -15 M17 -22.5 L19 -15 M27 -22.5 L28 -15', GOLD, 3.4)
    R(g, -28, -11, 56, 13, trim, { rx: 2, 'stroke-width': 2.4 })
    R(g, -25, -14.5, 50, 4, '#c99759', { rx: 1, 'stroke-width': 2 })
    P(g, 'M-21 -14.5 v-3 l3 -3 h5 l3 3 v3 Z M-8 -14.5 v-4 l3 -3 h6 l3 3 v4 Z M6 -14.5 v-3 l3 -3 h5 l3 3 v3 Z M19 -14.5 v-3 l2.5 -2.5 h4 l2.5 2.5 v3 Z', GOLD, { 'stroke-width': 2.1 })
    S(g, 'M-28 -59 V-46.5 M28 -59 V-46.5', INK, 1.8)
    blink(C(g, -28, -44, 2.7, WARM, { 'stroke-width': 1.7 }), 3.8, -1.8)
    blink(C(g, 28, -44, 2.7, COOL, { 'stroke-width': 1.7 }), 4.6, -.6)
  }

  /* 02 ── 香料市场：尖顶帐篷、垂挂香料与三只满袋香料 */
  function spiceSouk(g) {
    R(g, -27, -74, 54, 74, '#57405d', { rx: 3, 'stroke-width': 2.5 })
    P(g, 'M-19.5 2 V-46 Q0 -67 19.5 -46 V2 Z', '#282443', { 'stroke-width': 2.4 })
    P(g, 'M-22.5 -74 Q-18 -88 0 -94 Q18 -88 22.5 -74 Z', GOLD, { 'stroke-width': 2.4 })
    S(g, 'M-17 -79 Q0 -88 17 -79', '#ffe08a', 2.4)
    S(g, 'M0 -94 V-99', GOLD, 2.6)
    C(g, 0, -100.5, 2, '#ffe08a', { 'stroke-width': 1.6 })
    R(g, -29, -50, 4, 52, '#9b644b', { 'stroke-width': 2.2 })
    R(g, 25, -50, 4, 52, '#9b644b', { 'stroke-width': 2.2 })
    P(g, 'M-28.5 -64 H28.5 L30.5 -49 H-30.5 Z', '#b94d49', { 'stroke-width': 2.4 })
    S(g, 'M-20 -63.5 L-24.5 -49.5 M-6 -63.5 L-7.5 -49.5 M8 -63.5 L8.5 -49.5 M21 -63.5 L24.5 -49.5', GOLD, 4)
    P(g, 'M-30.5 -49.5 H30.5 V-46 Q27 -41 23 -46 Q19 -41 15 -46 Q11 -41 7 -46 Q3 -41 -1 -46 Q-5 -41 -9 -46 Q-13 -41 -17 -46 Q-21 -41 -25 -46 Q-28 -42 -30.5 -46 Z', GOLD, { 'stroke-width': 2.2 })
    S(g, 'M-20 -42 V-35 M-7 -42 V-34 M15 -42 V-36', INK, 1.7)
    P(g, 'M-24 -37 Q-20 -33 -16 -37 Q-16 -29 -20 -26 Q-24 -29 -24 -37 Z', '#e25a4f', { 'stroke-width': 2.1 })
    P(g, 'M-22.5 -36 L-20 -40 L-17.5 -36 Z', '#2e9a76', { 'stroke-width': 1.6 })
    C(g, -7, -35, 4.2, GOLD, { 'stroke-width': 2 })
    blink(E(g, 15, -36, 3.8, 5, WARM, { 'stroke-width': 2 }), 4.4, -1.2)
    S(g, 'M-27 -63 V-57.5 M27 -63 V-57.5', INK, 1.7)
    blink(C(g, -27, -55, 2.7, WARM, { 'stroke-width': 1.7 }), 3.9, -.8)
    blink(C(g, 27, -55, 2.7, WARM, { 'stroke-width': 1.7 }), 4.7, -2)
    P(g, 'M-28.5 3 Q-30 -9 -24.5 -16 Q-20 -21 -15.5 -16 Q-10 -9 -11.5 3 Z', '#c69a6a', { 'stroke-width': 2.4 })
    E(g, -20, -15.5, 8, 3, '#e8c38d', { 'stroke-width': 2.2 })
    P(g, 'M-26.5 -17 Q-24 -29 -20.5 -23 Q-17.5 -31 -13.5 -17 Q-20 -12 -26.5 -17 Z', '#db8f49', { 'stroke-width': 2.2 })
    S(g, 'M-23 -20 h.01 M-20 -23 h.01 M-17 -20 h.01', '#ffd38a', 2.6)
    S(g, 'M-26 -6 Q-20 -1 -14 -6', '#8d694f', 2)
    P(g, 'M-13.5 3 Q-15 -11 -8 -18 Q0 -24 8 -18 Q15 -11 13.5 3 Z', '#cfa06b', { 'stroke-width': 2.4 })
    E(g, 0, -18, 11, 3.5, '#e9c692', { 'stroke-width': 2.2 })
    P(g, 'M-10.5 -19 Q-7.5 -32 -4 -25 Q0 -39 4.5 -26 Q8 -33 10.5 -19 Q0 -14 -10.5 -19 Z', '#d34b4b', { 'stroke-width': 2.2 })
    S(g, 'M-5 -23 h.01 M0 -28 h.01 M4.5 -24 h.01 M0 -21 h.01', '#ff9b84', 2.6)
    S(g, 'M-10 -8 Q0 -3 10 -8', '#8d694f', 2)
    P(g, 'M11.5 3 Q10 -10 15.5 -16 Q20 -21 24.5 -16 Q30 -9 28.5 3 Z', '#c69a6a', { 'stroke-width': 2.4 })
    E(g, 20, -15.5, 8, 3, '#e8c38d', { 'stroke-width': 2.2 })
    P(g, 'M13.5 -17 Q16.5 -29 20 -22 Q23.5 -29 26.5 -17 Q20 -12 13.5 -17 Z', '#489a6d', { 'stroke-width': 2.2 })
    S(g, 'M17 -20 h.01 M20 -23 h.01 M23 -20 h.01', '#9ce0a8', 2.6)
    S(g, 'M14 -6 Q20 -1 26 -6', '#8d694f', 2)
  }

  /* 03 ── 迪拜河：水波、岸边棕榈、带篷木船与斜帆 */
  function dubaiCreek(g) {
    P(g, 'M-30.5 -2 Q-24 -8 -15 -4 Q-7 -9 2 -5 Q11 -8 19 -3 Q25 -6 30.5 -1 L28 5 Q18 2 10 5 Q0 1 -10 5 Q-20 2 -29 4 Z', SEA, { stroke: RIVER_EDGE, 'stroke-width': 2.4 })
    S(g, 'M-24 -1 q4 -3 8 0 t8 0 M1 2 q4 -3 8 0 t8 0', RIPPLE_A, 1.6)
    S(g, 'M-12 2 h7 M16 -1 h6', RIPPLE_B, 1.5)
    S(g, 'M-24 -8 Q-28 -36 -22 -57', INK, 5.2)
    S(g, 'M-24 -8 Q-28 -36 -22 -57', '#8f5a46', 2.8)
    P(g, 'M-22 -57 Q-30 -70 -30.3 -60 Q-27 -59 -22 -57 Z M-22 -57 Q-11 -70 -8 -61 Q-15 -60 -22 -57 Z M-22 -57 Q-15 -73 -11 -67 Q-17 -61 -22 -57 Z', '#1d7f74', { 'stroke-width': 2 })
    P(g, 'M-22 -57 Q-27 -71 -22 -72 Q-20 -64 -22 -57 Z M-22 -57 Q-22 -73 -17 -69 Q-19 -62 -22 -57 Z M-22 -57 Q-29 -62 -29 -54 Q-25 -56 -22 -57 Z', '#3fb48c', { 'stroke-width': 2 })
    C(g, -21, -55, 2.2, GOLD, { 'stroke-width': 1.6 })
    var boat = G(g)
    make(boat, 'animateTransform', { attributeName: 'transform', type: 'translate', values: '0 0;0 -1.4;0 0', dur: '5.4s', repeatCount: 'indefinite' })
    S(boat, 'M0 -43 V-80', '#7b4a3c', 3)
    P(boat, 'M0 -80 L19 -73 L0 -66 Z', '#1d7f88', { 'stroke-width': 2.2 })
    C(boat, 6, -73, 2.1, GOLD, { stroke: 'none' })
    P(boat, 'M-30 -17 Q0 -11 30 -17 L23 -3 Q0 4 -23 -3 Z', '#a35a3e', { 'stroke-width': 2.5 })
    P(boat, 'M-30 -17 Q0 -23 30 -17 L30 -13 Q0 -19 -30 -13 Z', '#d18c5c', { 'stroke-width': 2.2 })
    S(boat, 'M-23 -8 Q0 -3 23 -8', INK, 1.8)
    P(boat, 'M-29 -17 Q-30.5 -25 -26 -27 Q-25 -21 -27 -16 Z', '#d18c5c', { 'stroke-width': 2.2 })
    P(boat, 'M29 -17 Q30.5 -25 26 -27 Q25 -21 27 -16 Z', '#d18c5c', { 'stroke-width': 2.2 })
    R(boat, -12, -24.5, 24, 6, '#1e2947', { rx: 2, 'stroke-width': 2 })
    P(boat, 'M-15 -21 V-34 Q-15 -45 0 -45 Q15 -45 15 -34 V-21 Q0 -17 -15 -21 Z', '#f6e7c6', { 'stroke-width': 2.4 })
    S(boat, 'M-8 -21.5 V-39.5 M0 -20 V-44 M8 -21.5 V-39.5', '#1d7f88', 3)
    S(boat, 'M-14.5 -23 Q0 -18 14.5 -23', GOLD, 2.8)
    S(boat, 'M-14 -21 V-13 M14 -21 V-13', '#7a453b', 2.4)
    S(boat, 'M0 -19 V-17.5', INK, 1.5)
    blink(C(boat, 0, -14.5, 3.2, WARM, { 'stroke-width': 1.8 }), 4, -.5)
    S(boat, 'M-4 1.5 h8', RIPPLE_A, 1.4, { opacity: '.75' })
  }

  /* 04 ── 巴斯塔基亚老城：风塔、木梁、土色院落与小木船 */
  function bastakiya(g) {
    S(g, 'M-26 -42 Q-29 -55 -25 -65', INK, 4.8)
    S(g, 'M-26 -42 Q-29 -55 -25 -65', '#805647', 2.8)
    P(g, 'M-25 -65 Q-31 -77 -30.4 -67 Q-28 -65 -25 -65 Z M-25 -65 Q-16 -77 -12 -68 Q-19 -66 -25 -65 Z M-25 -65 Q-27 -80 -22 -78 Q-21 -70 -25 -65 Z', '#278b78', { 'stroke-width': 2 })
    R(g, -29.5, -43, 22.5, 45, '#c58f70', { rx: 1, 'stroke-width': 2.4 })
    R(g, -29.5, -42, 5, 44, '#9e6b62', { stroke: 'none' })
    P(g, 'M-30.5 -43 V-49 H-26 V-45.5 H-22.5 V-49 H-18 V-45.5 H-14.5 V-49 H-10 V-45.5 H-6.5 V-43 Z', '#e1af89', { 'stroke-width': 2.2 })
    P(g, 'M-20 -11 V-25 Q-15 -32 -10 -25 V-11 Z', '#262c4c', { 'stroke-width': 2 })
    blink(R(g, -17, -25, 4, 8, WARM, { rx: 1.5, 'stroke-width': 1.6 }), 4.3, -1)
    R(g, 8, -35, 22, 37, '#b77f69', { rx: 1, 'stroke-width': 2.4 })
    R(g, 8, -34, 4, 36, '#8f5e61', { stroke: 'none' })
    P(g, 'M7 -35 V-41 H11.5 V-37.5 H15 V-41 H19.5 V-37.5 H23 V-41 H27.5 V-37.5 H30.5 V-35 Z', '#d9a17f', { 'stroke-width': 2.2 })
    P(g, 'M17 -10 V-23 Q22 -29 27 -23 V-10 Z', '#262c4c', { 'stroke-width': 2 })
    blink(R(g, 20, -23, 4, 8, COOL, { rx: 1.5, 'stroke-width': 1.6 }), 5, -2.1)
    P(g, 'M-13 2 L-11 -82 H11 L13 2 Z', '#d29972', { 'stroke-width': 2.5 })
    P(g, 'M-13 2 L-11 -82 H-3 L-4 2 Z', '#e7b487', { stroke: 'none' })
    P(g, 'M4 2 L4 -82 H11 L13 2 Z', '#aa7765', { stroke: 'none' })
    P(g, 'M-13 -82 L-16.5 -96 H16.5 L13 -82 Z', '#e7b487', { 'stroke-width': 2.4 })
    R(g, -17.5, -99, 35, 4, '#f2c596', { rx: 1.2, 'stroke-width': 2.2 })
    P(g, 'M-12 -89 Q-10 -94 -8 -89 V-83 H-12 Z M-4 -89 Q-2 -94 0 -89 V-83 H-4 Z M4 -89 Q6 -94 8 -89 V-83 H4 Z M10 -89 Q12 -93 14 -89 V-83 H10 Z', '#183754', { 'stroke-width': 1.8 })
    P(g, 'M-6 -62 V-71 Q-4 -74 -2 -71 V-62 Z M2 -62 V-71 Q4 -74 6 -71 V-62 Z', '#3f2f4e', { 'stroke-width': 1.5 })
    S(g, 'M-19 -74 H19 M-17.5 -53 H17.5 M-16 -35 H16 M-13 -16 H13', '#7c4d3d', 4.2)
    P(g, 'M-4.2 -25 V-35 Q0 -41 4.2 -35 V-25 Z', '#1e2947', { 'stroke-width': 1.9 })
    blink(R(g, -2, -34, 4, 8, WARM, { rx: 1.4, 'stroke-width': 1.5 }), 4.6, -1.6)
    P(g, 'M-5.5 2 V-11 Q0 -19 5.5 -11 V2 Z', '#583949', { 'stroke-width': 2.3 })
    R(g, -1.5, -9, 3, 8, WARM, { rx: 1, 'stroke-width': 1.4 })
    P(g, 'M4 -2 Q9 -6 14 -3 Q20 -6 30 0 L26 3 Q19 1 13 3 Q8 1 3 1 Z', SEA, { stroke: RIVER_EDGE, 'stroke-width': 1.8 })
    S(g, 'M9 -1 q3 -2 6 0 t6 0', RIPPLE_A, 1.4)
    P(g, 'M8 -4 H27 L23 1 H11 Z', '#a66045', { 'stroke-width': 2.1 })
    S(g, 'M17 -4 V-20', '#7b4a3c', 2.4)
    P(g, 'M18 -20 L26 -6 H18 Z', '#f6e7c6', { 'stroke-width': 2 })
    blink(C(g, 13, -6, 2, WARM, { 'stroke-width': 1.5 }), 3.7, -.9)
  }

  /* 05 ── 龙城：朱红牌楼、青瓦飞檐、红灯笼与盘绕金龙 */
  function dragonCity(g) {
    // Compress 6% around the footprint so the dragon crest stays inside the 64×110 landmark box.
    g = G(g, { transform: 'translate(0 6.5) scale(.94) translate(0 -6.5)' })
    P(g, 'M-28 -4 H28 L30.5 2 H-30.5 Z', '#8e3e48', { 'stroke-width': 2.2 })
    R(g, -25, -8, 50, 4, '#c5574a', { rx: 1.5, 'stroke-width': 2.2 })
    R(g, -21, -52, 9, 45, '#c94b43', { 'stroke-width': 2.4 })
    R(g, 12, -52, 9, 45, '#c94b43', { 'stroke-width': 2.4 })
    P(g, 'M-18.5 -50 H-15 V-10 H-18.5 Z M14.5 -50 H18 V-10 H14.5 Z', '#e36c57', { stroke: 'none' })
    P(g, 'M-23 -10 H-9 V-6 H-23 Z M9 -10 H23 V-6 H9 Z', GOLD, { 'stroke-width': 2 })
    R(g, -24, -60, 48, 10, '#a83740', { rx: 1, 'stroke-width': 2.4 })
    R(g, -22, -57.5, 44, 2.5, GOLD, { rx: 1, stroke: 'none' })
    P(g, 'M-11 -8 V-32 Q0 -46 11 -32 V-8 Z', '#8c3141', { 'stroke-width': 2.2 })
    S(g, 'M0 -9 V-38', GOLD, 2)
    S(g, 'M-3 -22 h.01 M3 -22 h.01', GOLD, 3.4)
    P(g, 'M-30.5 -57 Q-26 -59 -20 -70 H20 Q26 -59 30.5 -57 Q26 -54 20 -58 L14 -62 H-14 L-20 -58 Q-26 -54 -30.5 -57 Z', '#1d7f88', { 'stroke-width': 2.4 })
    R(g, -21, -72, 42, 3.2, GOLD, { rx: 1.2, 'stroke-width': 2 })
    S(g, 'M-29.5 -58 Q-29 -64 -25.5 -64 M29.5 -58 Q29 -64 25.5 -64', GOLD, 2.2)
    R(g, -14, -84, 28, 13, '#b23e42', { rx: 1, 'stroke-width': 2.4 })
    P(g, 'M-10 -81 h4 v6 h-4 Z M-2 -81 h4 v6 h-4 Z M6 -81 h4 v6 h-4 Z', WARM, { stroke: 'none' })
    P(g, 'M-26.5 -82 Q-23 -83 -17 -94 H17 Q23 -83 26.5 -82 Q22 -79 16 -83 L10 -87 H-10 L-16 -83 Q-22 -79 -26.5 -82 Z', '#1d7f88', { 'stroke-width': 2.4 })
    R(g, -17.5, -96, 35, 3, GOLD, { rx: 1.2, 'stroke-width': 2 })
    S(g, 'M-17.5 -95 Q-21 -99 -19 -103 M17.5 -95 Q21 -99 19 -103', GOLD, 2.4)
    S(g, 'M-16.5 -56 V-45 M16.5 -56 V-45', INK, 1.8)
    E(g, -16.5, -40, 4.6, 5.6, '#c94b43', { 'stroke-width': 2.2 })
    E(g, 16.5, -40, 4.6, 5.6, '#c94b43', { 'stroke-width': 2.2 })
    S(g, 'M-19.5 -45.6 H-13.5 M-19.5 -34.4 H-13.5 M13.5 -45.6 H19.5 M13.5 -34.4 H19.5', GOLD, 2.2)
    blink(C(g, -16.5, -40, 2.4, WARM, { stroke: 'none' }), 4.2, -.7)
    blink(C(g, 16.5, -40, 2.4, WARM, { stroke: 'none' }), 4.2, -2.1)
    var dragon = 'M-17 -96 C-10 -108 5 -107 11 -97 C16 -88 23 -87 26 -95'
    S(g, dragon, INK, 9)
    S(g, dragon, GOLD, 5.2)
    S(g, dragon, '#ffe08a', 1.7, { 'stroke-dasharray': '1.2 4.2', 'stroke-linecap': 'butt' })
    P(g, 'M24 -95 Q30 -101 29 -105 Q25 -100 21 -99 Z', GOLD, { 'stroke-width': 2.1 })
    P(g, 'M-12 -96 Q-17 -106 -27.5 -100 L-30 -94 L-22 -93 L-29 -87 L-18 -88 L-15 -81 Q-9 -88 -12 -96 Z', GOLD, { 'stroke-width': 2.3 })
    C(g, -20, -95, 2.1, '#1e2442', { stroke: 'none' })
    P(g, 'M-15 -102 Q-11 -109 -4 -106 Q-10 -105 -12 -97 Z', '#ffe08a', { 'stroke-width': 2 })
    S(g, 'M-29 -91 Q-31 -86 -27 -81', GOLD, 2)
    P(g, 'M-12 -99 Q-5 -103 -5 -92 Q0 -91 1 -97 Q-4 -84 -12 -89 Z', '#c94b43', { 'stroke-width': 2 })
  }

  /* 06 ── 地球村：夜光地球、金色星环、多彩展馆与星火 */
  function globalVillage(g) {
    E(g, 0, -1, 29.5, 5.2, '#5b4668', { 'stroke-width': 2.2 })
    R(g, -29, -31, 14, 29, '#a94b66', { rx: 1, 'stroke-width': 2.3 })
    P(g, 'M-29.5 -30 Q-31 -42 -22 -50 Q-13 -42 -14.5 -30 Z', '#d95782', { 'stroke-width': 2.3 })
    S(g, 'M-22 -49 V-31', GOLD, 2.6)
    C(g, -22, -52, 1.9, GOLD, { 'stroke-width': 1.6 })
    P(g, 'M-27 -23 h3.5 v6 h-3.5 Z M-21.5 -23 h3.5 v6 h-3.5 Z', WARM, { 'stroke-width': 1.4 })
    R(g, 15, -29, 14, 27, '#1d7f88', { rx: 1, 'stroke-width': 2.3 })
    P(g, 'M14.5 -28 L22 -47 L29.5 -28 Z', '#57b7b0', { 'stroke-width': 2.3 })
    S(g, 'M18 -38 H26 M16.3 -33 H27.8', GOLD, 1.8)
    C(g, 22, -49, 1.9, GOLD, { 'stroke-width': 1.6 })
    P(g, 'M18 -22 h3.5 v6 h-3.5 Z M23 -22 h3.5 v6 h-3.5 Z', WARM, { 'stroke-width': 1.4 })
    R(g, -9.5, -52, 19, 51, '#6c4f8b', { rx: 1, 'stroke-width': 2.4 })
    R(g, 2.5, -51, 6, 49, '#4d3b71', { stroke: 'none' })
    R(g, -10.5, -21, 21, 4, GOLD, { rx: 1.2, 'stroke-width': 2 })
    P(g, 'M-5 0 V-19 Q0 -28 5 -19 V0 Z', '#1e2947', { 'stroke-width': 2 })
    blink(R(g, -2.4, -13, 4.8, 13, WARM, { rx: 1.2, 'stroke-width': 1.5 }), 4.6, -.6, .55)
    R(g, -12, -57, 24, 6, '#8f6ba9', { rx: 2, 'stroke-width': 2.2 })
    E(g, 0, -75, 27, 7, 'none', { stroke: GOLD, 'stroke-width': 2.2, transform: 'rotate(-20 0 -75)' })
    C(g, 0, -76, 21, '#1b6486', { 'stroke-width': 2.6 })
    C(g, 1, -74.5, 17.2, '#237a9b', { stroke: 'none' })
    S(g, 'M-17 -88 Q-6 -76 -17 -63 M17 -88 Q6 -76 17 -63 M-20 -76 H20', '#3d8eae', 1.4)
    S(g, 'M-16 -84 Q-11 -92 0 -94', '#a6edf5', 2.4)
    P(g, 'M-14 -85 Q-9 -91 -5 -86 Q-2 -81 -8 -77 Q-15 -79 -14 -85 Z M-1 -89 Q7 -93 10 -86 Q6 -82 1 -84 Z M3 -79 Q11 -81 13 -73 Q10 -68 5 -71 Q1 -74 3 -79 Z M-12 -74 Q-8 -73 -7 -67 Q-11 -64 -15 -69 Z M10 -64 Q15 -68 17 -63 Q15 -59 10 -64 Z', '#6bcb9a', { 'stroke-width': 1.7 })
    var stars = blink(P(g, spark(-27, -91, 3.3) + ' ' + spark(26, -97, 3.8) + ' ' + spark(20, -98, 2.6), '#ffe08a', { stroke: 'none' }), 4.8, -.4, .32)
    blink(C(g, -25.5, -9, 2.4, WARM, { 'stroke-width': 1.7 }), 4.2, -1.3)
    blink(C(g, 25.5, -9, 2.4, WARM, { 'stroke-width': 1.7 }), 4.2, -2.7)
  }

  /* 07 ── 奇迹花园：心形花环、巨型多层花朵、小花与蝴蝶 */
  function miracleGarden(g) {
    P(g, 'M-30.5 1 Q-22 -9 -10 -8 Q0 -12 12 -8 Q23 -10 30.5 1 Q0 8 -30.5 1 Z', '#1e7a6a', { 'stroke-width': 2.4 })
    P(g, 'M-25 -1 Q-8 -8 8 -7 Q16 -7 22 -3 Q0 2 -25 -1 Z', '#36a17e', { 'stroke-width': 1.8 })
    var heart = 'M0 -81 C-10 -102 -28 -97 -27 -79 C-26 -62 -10 -49 0 -39 C10 -49 26 -62 27 -79 C28 -97 10 -102 0 -81 Z'
    S(g, heart, INK, 9.5)
    S(g, heart, '#2b8f78', 5.4)
    S(g, heart, '#f08fa8', 3.2, { 'stroke-dasharray': '.1 7.2' })
    S(g, heart, GOLD, 2.1, { 'stroke-dasharray': '.1 7.2', 'stroke-dashoffset': '3.6' })
    S(g, 'M0 -2 Q-5 -25 0 -50', INK, 7.5)
    S(g, 'M0 -2 Q-5 -25 0 -50', '#3ca67a', 4.2)
    P(g, 'M-2 -27 Q-16 -39 -20 -24 Q-10 -21 -2 -27 Z', '#58bd86', { 'stroke-width': 2.2 })
    P(g, 'M1 -37 Q15 -49 20 -35 Q11 -31 1 -37 Z', '#4ba97e', { 'stroke-width': 2.2 })
    P(g, petalRing(0, -67, 8, 5, 21.5, 9.5, 0), '#c34c7f', { 'stroke-width': 2.4 })
    P(g, petalRing(0, -67, 8, 3, 15.5, 5.8, Math.PI / 8), '#f48cb0', { 'stroke-width': 1.9 })
    C(g, 0, -67, 8.6, GOLD, { 'stroke-width': 2.4 })
    blink(C(g, 0, -67, 5.6, WARM, { 'stroke-width': 1.7 }), 4.8, -.4, .7)
    P(g, dot(-2.2, -69, .95) + dot(2.2, -68, .85) + dot(.3, -64.3, .8), '#a6583c', { stroke: 'none' })
    S(g, 'M-22 -2 Q-25 -13 -22 -23', INK, 4.5)
    S(g, 'M-22 -2 Q-25 -13 -22 -23', '#3ca67a', 2.1)
    P(g, dotRing(-22, -26, 6, 4.5, 3.4, -.5), '#a98bea', { 'stroke-width': 1.7 })
    C(g, -22, -26, 2.6, WARM, { 'stroke-width': 1.5 })
    S(g, 'M21 -2 Q24 -12 21 -21', INK, 4.5)
    S(g, 'M21 -2 Q24 -12 21 -21', '#3ca67a', 2.1)
    P(g, dotRing(21, -24, 6, 4.2, 3.2, .15), '#f47a80', { 'stroke-width': 1.7 })
    C(g, 21, -24, 2.5, GOLD, { 'stroke-width': 1.5 })
    P(g, dot(-15, -5, 1.4) + dot(-8, -3, 1.2) + dot(10, -4, 1.4) + dot(16, -2, 1.2), '#ffe08a', { stroke: 'none' })
    P(g, dot(-28, -6, 1.3) + dot(-4, -7, 1.2) + dot(5, -5, 1.4) + dot(27, -5, 1.3) + dot(-18, 2, 1.2), COOL, { stroke: 'none' })
    P(g, dot(-11, -7, 1.5) + dot(0, -6, 1.3) + dot(13, -6, 1.5) + dot(25, -1, 1.4), '#f08fa8', { stroke: 'none' })
    var bf1 = G(G(g, { transform: 'translate(22 -88) rotate(-15)' }))
    drift(bf1, '0 0;3 -4;0 0', 6.2, 0)
    P(bf1, 'M0 0 Q-8 -8 -7 0 Q-8 6 0 2 Q8 6 7 0 Q8 -8 0 0 Z', COOL, { 'stroke-width': 1.8 })
    S(bf1, 'M0 0 V3.5', INK, 1.8)
    var bf2 = G(G(g, { transform: 'translate(-19 -45) rotate(18)' }))
    drift(bf2, '0 0;-3 -3;0 0', 7, -1.5)
    P(bf2, 'M0 0 Q-6 -6 -5 0 Q-6 4 0 1.5 Q6 4 5 0 Q6 -6 0 0 Z', GOLD, { 'stroke-width': 1.6 })
    S(bf2, 'M0 0 V2.5', INK, 1.5)
  }

  /* 08 ── 沙漠营地：月牙、沙丘、帐篷、篝火与披鞍骆驼 */
  function desertCamp(g) {
    P(g, 'M-30.5 -12 Q-22 -29 -11 -21 Q1 -38 14 -25 Q23 -32 30.5 -18 V3 H-30.5 Z', '#6d4e63', { 'stroke-width': 2.2 })
    P(g, 'M-30.5 -2 Q-25 -7 -19 -17 Q-8 -25 1 -18 Q12 -25 22 -12 Q27 -8 30.5 -4 V3 H-30.5 Z', '#b07868', { 'stroke-width': 2.2 })
    P(g, 'M-25 -12 Q-17 -21 -10 -16 Q-3 -17 4 -12 Q14 -18 22 -10 Q12 -13 3 -8 Q-5 -13 -11 -10 Q-18 -15 -25 -12 Z', '#d89c78', { stroke: 'none' })
    P(g, 'M-30.5 -6 L-20.5 -50 L-2 -6 Z', '#403562', { 'stroke-width': 2.4 })
    P(g, 'M-28 -8 L-20.5 -45 L-10 -8 Z', '#6b4e8e', { 'stroke-width': 1.8 })
    S(g, 'M-20.5 -45 V-9 M-24.5 -27 H-15 M-23 -17 H-18', GOLD, 2.4)
    P(g, 'M-23 -7 L-20.5 -29 L-17 -7 Z', '#1e2442', { 'stroke-width': 2 })
    blink(P(g, 'M-22.2 -8 L-20.5 -23 L-19 -8 Z', WARM, { stroke: 'none' }), 4.4, -.8, .62)
    S(g, 'M-20.5 -50 V-60', GOLD, 2.8)
    blink(C(g, -20.5, -63.2, 3.2, WARM, { 'stroke-width': 2 }), 3.9, -.5)
    P(g, 'M15.5 -25 L15 -13 L13.5 -6 L16.5 -6 L18.2 -14 L20 -25 Z M25 -26 L26 -15 L25.5 -6 L28.3 -6 L28.8 -15 L29 -27 Z', '#b97859', { 'stroke-width': 2.1 })
    P(g, 'M12.5 -25 L12 -15 L10 -6 L13 -6 L15.2 -14 L17 -26 Z M19.5 -24 L20 -15 L19 -6 L22 -6 L23.2 -14 L24.5 -25 Z', '#e2a368', { 'stroke-width': 2.1 })
    P(g, 'M28.5 -27 Q30.6 -24 30 -18 Q28.8 -21 27.5 -24 Z', '#c9875a', { 'stroke-width': 1.9 })
    P(g, 'M29.5 -22 C30.5 -32 28.5 -39 23.5 -39 C19.5 -39 18.5 -32 15.5 -31 C12.5 -31 13.5 -41 12.5 -48 C11.5 -52 9.5 -56 6.5 -56 L2.5 -54 Q1.5 -51 4.5 -50 L9.5 -49 C9.5 -43 8.5 -35 11.5 -29 C15.5 -22 24.5 -20 29.5 -22 Z', '#e2a368', { 'stroke-width': 2.4 })
    P(g, 'M9.5 -57 Q11 -62.5 12.8 -58 Z', '#e2a368', { 'stroke-width': 1.8 })
    C(g, 7.2, -54, 1.25, '#1a213d', { stroke: 'none' })
    P(g, 'M17.5 -36 Q22.5 -42 27.5 -35 L28.5 -25 Q23.5 -21 17.5 -25 Z', '#1d7f88', { 'stroke-width': 2.2 })
    S(g, 'M18.5 -33 Q23 -37 27.7 -32', GOLD, 2.4)
    S(g, 'M18.5 -25 V-21 M23 -23 V-19 M27.7 -25 V-21', GOLD, 2.4)
    S(g, 'M-1.5 -3 L11 -8 M11 -3 L-1.5 -8', INK, 5.6)
    S(g, 'M-1.5 -3 L11 -8 M11 -3 L-1.5 -8', '#b57252', 3)
    var flame = G(g)
    drift(flame, '0 0;0 -1;0 0', 1.9, 0)
    P(flame, 'M4 -6 Q-4.5 -15 2.5 -22 Q3.5 -28 7.5 -31 Q7 -24 12.5 -21 Q16.5 -14 11.5 -6 Q8 -8 4 -6 Z', GOLD, { 'stroke-width': 2.2 })
    blink(P(flame, 'M4.5 -7 Q1 -13 6.2 -19.5 Q10.2 -14 9 -7 Z', WARM, { stroke: 'none' }), 1.8, 0, .45)
    blink(E(flame, 6.7, -10.5, 2.1, 3.1, '#fff1c4', { stroke: 'none' }), 1.4, -.3, .55)
    P(g, dot(-2, -5, 1.7) + dot(1, -3.4, 1.6) + dot(12, -3.4, 1.6) + dot(15, -5, 1.7), '#8d6d7c', { 'stroke-width': 1.6 })
  }

  /* 09 ── 迪拜国际机场：波浪航站楼、塔台、起飞的客机 */
  function dubaiAirport(g) {
    P(g, 'M-28 -8 H28 L30.5 2 H-30.5 Z', '#283759', { 'stroke-width': 2.4 })
    S(g, 'M-22 -2 H-12 M-4 -2 H4 M12 -2 H22', WARM, 2.2)
    P(g, 'M-29.5 0 V-24 H21 V0 Z', '#305581', { 'stroke-width': 2.4 })
    P(g, 'M-30.5 -23 Q-16 -38 4 -28 Q19 -21 30.5 -25 L30 -18 H-30 Z', '#dbe8f2', { 'stroke-width': 2.4 })
    R(g, -28, -23.5, 8, 23.5, '#3c6c9c', { stroke: 'none' })
    P(g, 'M-26 -18 H27 V-12 H-26 Z', '#172c4d', { 'stroke-width': 1.8 })
    P(g, 'M-24 -17 h3 v4 h-3 Z M-19 -17 h3 v4 h-3 Z M-14 -17 h3 v4 h-3 Z M-9 -17 h3 v4 h-3 Z M-4 -17 h3 v4 h-3 Z M1 -17 h3 v4 h-3 Z M6 -17 h3 v4 h-3 Z M11 -17 h3 v4 h-3 Z M16 -17 h3 v4 h-3 Z M21.5 -17 h3 v4 h-3 Z', WARM, { stroke: 'none' })
    P(g, 'M-25.5 0 V-9 Q-23 -12 -20.5 -9 V0 Z M-16.5 0 V-9 Q-14 -12 -11.5 -9 V0 Z M-7.5 0 V-9 Q-5 -12 -2.5 -9 V0 Z M1.5 0 V-9 Q4 -12 6.5 -9 V0 Z', '#173b60', { 'stroke-width': 1.8 })
    P(g, 'M17 2 L18.5 -64 H23.5 L25 2 Z', '#c7d5e1', { 'stroke-width': 2.4 })
    P(g, 'M21.5 -64 H23.5 L25 2 H21.5 Z', '#8ca4c2', { stroke: 'none' })
    P(g, 'M15.5 -64 L17 -79 Q21 -82 25 -79 L26.5 -64 Z', '#2d6b92', { 'stroke-width': 2.4 })
    S(g, 'M18 -65 L19 -79 M21 -65 V-80 M24 -65 L23 -79', COOL, 1.9)
    R(g, 15, -66, 12, 3, '#8ca4c2', { rx: 1, 'stroke-width': 1.9 })
    P(g, 'M15.5 -82 H26.5 L25.5 -86 H16.5 Z', GOLD, { 'stroke-width': 2.1 })
    S(g, 'M21 -86 V-97.5', COOL, 2.2)
    blink(C(g, 21, -99.6, 2.7, COOL, { 'stroke-width': 1.8 }), 3.6, -.3, .28)
    var plane = G(g, { transform: 'rotate(-10 -7 -72)' })
    P(plane, 'M-26 -69 Q-22 -76 -10 -75 L6 -74 Q12 -73 13 -70 Q7 -67 -3 -67 L-19 -66 Q-25 -66 -26 -69 Z', '#f2f7fb', { 'stroke-width': 2.3 })
    P(plane, 'M-24 -70 L-25.5 -86 L-20.5 -85 L-15 -72 Z', '#1d7f88', { 'stroke-width': 2.2 })
    P(plane, 'M-25 -69 L-27 -74 L-17 -71 Z', '#d7e8f2', { 'stroke-width': 2 })
    P(plane, 'M-10 -74 L-19 -86 L-13 -85 L1 -73 Z', '#92aec9', { 'stroke-width': 2 })
    P(plane, 'M-5 -70 L-21 -50 L-14 -50 L7 -66 Z', '#d7e8f2', { 'stroke-width': 2.2 })
    P(plane, 'M-13 -57 L-4 -60 L-3 -56 L-12 -53 Z', '#2d5c83', { 'stroke-width': 1.8 })
    S(plane, 'M-19 -70 H-3', WARM, 2.4, { 'stroke-dasharray': '.1 3.2', 'stroke-linecap': 'round' })
    S(plane, 'M-15 -67 Q0 -68 9 -69', GOLD, 1.6)
    blink(C(plane, -20.5, -50, 1.8, COOL, { 'stroke-width': 1.4 }), 2.8, -.8, .25)
    S(plane, 'M-29 -57 l4 1.8 M-26 -50 l3.2 1.4', COOL, 1.8)
  }

  /* 10 ── 朱美拉海滩：棕榈、条纹遮阳伞、沙滩椅与海滩球 */
  function jumeirahBeach(g) {
    P(g, 'M-30.5 -8 Q-14 -16 0 -13 Q17 -16 30.5 -8 V1 H-30.5 Z', SEA, { stroke: RIVER_EDGE, 'stroke-width': 2.2 })
    S(g, 'M-25 -9 q3 -2 6 0 t6 0 M-5 -11 q3 -2 6 0 t6 0 M13 -9 q3 -2 6 0 t6 0 M-14 -5 q3 -2 6 0 t6 0', RIPPLE_A, 1.7)
    P(g, 'M-30.5 1 Q-22 -7 -3 -5 Q12 -9 30.5 0 Q24 6 0 6 Q-20 6 -30.5 1 Z', '#9d7b79', { 'stroke-width': 2.2 })
    S(g, 'M-20 -1 Q-26 -38 -24 -78', INK, 6.4)
    S(g, 'M-20 -1 Q-26 -38 -24 -78', '#9b654d', 3.8)
    S(g, 'M-22.8 -20 l2.2 1 M-24 -34 l2.4 1 M-24.6 -48 l2.4 1 M-24.8 -62 l2.4 .8', '#d09a70', 1.8)
    P(g, 'M-24 -78 Q-30.5 -84 -30.5 -70 Q-27 -72 -24 -78 Z M-24 -78 Q-12 -88 -7 -75 Q-15 -76 -24 -78 Z M-24 -78 Q-10 -78 -2 -66 Q-13 -68 -24 -78 Z', '#1d7f74', { 'stroke-width': 2.1 })
    P(g, 'M-24 -78 Q-30 -90 -22 -96 Q-22 -86 -24 -78 Z M-24 -78 Q-18 -93 -10 -90 Q-17 -84 -24 -78 Z M-24 -78 Q-26 -90 -23 -97 Q-20 -88 -24 -78 Z', '#3fb48c', { 'stroke-width': 2.1 })
    P(g, dot(-24.5, -75, 2.2) + dot(-20, -74, 2), GOLD, { 'stroke-width': 1.6 })
    P(g, 'M12.5 0 L17 0 L10.2 -57 H7.8 Z', '#ead8b6', { 'stroke-width': 2.2 })
    P(g, 'M-7 -55 Q0 -74 10 -76 Q21 -74 28 -55 Q24 -51 20 -55 Q15 -51 11 -55 Q7 -51 3 -55 Q-3 -51 -7 -55 Z', '#f6e5c3', { 'stroke-width': 2.5 })
    P(g, 'M10 -75 Q0 -73 -7 -55 Q-3 -51 3 -55 Q3 -66 10 -75 Z', '#e86873', { 'stroke-width': 2 })
    P(g, 'M10 -75 Q15 -73 20 -55 Q15 -51 11 -55 Q10 -65 10 -75 Z', '#1d8b94', { 'stroke-width': 2 })
    S(g, 'M10 -74 Q1 -67 -7 -55 M10 -74 Q6 -65 3 -55 M10 -74 Q15 -65 20 -55 M10 -74 Q22 -66 28 -55', INK, 1.5)
    C(g, 10, -78, 2.3, GOLD, { 'stroke-width': 1.8 })
    P(g, 'M12 -2 L10 -18 Q11 -21 14 -18 L22 -4 Z M14 -3 L17 -9 H28 L27 -3 Z', '#f6e5c3', { 'stroke-width': 2 })
    P(g, 'M14 -7 L16 -15 H24 L26 -7 Z', '#e86873', { 'stroke-width': 1.8 })
    C(g, -8, -8, 4.6, '#f6e5c3', { 'stroke-width': 2 })
    P(g, 'M-8 -12.4 Q-12.5 -10.5 -12.3 -7 Q-10 -7.8 -9.2 -10 Z', '#e86873', { stroke: 'none' })
    P(g, 'M-7 -12.4 Q-4 -11.5 -3.5 -8.5 Q-5.5 -9.5 -6.5 -10.5 Z', '#1d8b94', { stroke: 'none' })
    S(g, 'M-13 0 V-14', GOLD, 2.6)
    blink(C(g, -13, -16, 3, WARM, { 'stroke-width': 1.9 }), 3.8, -1.1)
  }

  /* 11 ── 迪拜码头：摩天轮、冷灯塔群、棕榈色长廊与游艇 */
  function dubaiMarina(g) {
    P(g, 'M-30.5 -2 Q-24 -8 -15 -4 Q-7 -9 2 -5 Q11 -8 20 -3 Q26 -6 30.5 -1 L28 5 Q18 2 10 5 Q0 1 -10 5 Q-20 2 -29 4 Z', SEA, { stroke: RIVER_EDGE, 'stroke-width': 2.4 })
    S(g, 'M-24 -1 q4 -3 8 0 t8 0 M2 2 q4 -3 8 0 t8 0', RIPPLE_A, 1.6)
    S(g, 'M-13 2 h8 M14 -1 h7', RIPPLE_B, 1.5)
    var wheel = G(g)
    make(wheel, 'animateTransform', { attributeName: 'transform', type: 'rotate', from: '0 0 -68', to: '360 0 -68', dur: '56s', repeatCount: 'indefinite' })
    C(wheel, 0, -68, 23, 'none', { stroke: INK, 'stroke-width': 4.4 })
    C(wheel, 0, -68, 23, 'none', { stroke: COOL, 'stroke-width': 2 })
    var spokes = ''
    var warmD = '', coolD = ''
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4
      var x = Math.cos(a) * 23, y = -68 + Math.sin(a) * 23
      spokes += 'M0 -68 L' + fmt(x) + ' ' + fmt(y) + ' '
      if (i % 2 === 0) warmD += dot(x, y, 2.7) + ' '
      else coolD += dot(x, y, 2.7) + ' '
    }
    S(wheel, spokes, '#3d84a6', 1.5)
    P(wheel, warmD, WARM, { stroke: INK, 'stroke-width': 1.7 })
    P(wheel, coolD, COOL, { stroke: INK, 'stroke-width': 1.7 })
    S(g, 'M0 -68 L-16 -13 M0 -68 L16 -13', INK, 4.2)
    S(g, 'M0 -68 L-16 -13 M0 -68 L16 -13', '#5d87a8', 1.4)
    C(g, 0, -68, 4.2, GOLD, { 'stroke-width': 2.2 })
    // 左侧外塔
    R(g, -30.5, -68, 9.5, 58, '#315b88', { rx: 1, 'stroke-width': 2.4 })
    R(g, -23.5, -68, 2.5, 58, '#203e66', { stroke: 'none' })
    R(g, -30.5, -71, 9.5, 3.2, '#4d91b4', { 'stroke-width': 2 })
    P(g, windowGrid(-29, -62, 2, 7, 4.2, 6.4, 2.5, 3.4), COOL, { stroke: 'none' })
    P(g, rectD(-29, -58.8, 2.5, 3.4) + rectD(-24.8, -46, 2.5, 3.4) + rectD(-29, -26.8, 2.5, 3.4) + rectD(-24.8, -33.2, 2.5, 3.4), WARM, { stroke: 'none' })
    // 左侧内塔
    R(g, -21, -78, 9, 67, '#4b7aa6', { rx: 1, 'stroke-width': 2.4 })
    R(g, -14.5, -78, 2.5, 67, '#2c4e7a', { stroke: 'none' })
    P(g, 'M-22 -78 H-11 L-13.5 -85 H-19.5 Z', COOL, { 'stroke-width': 2.2 })
    S(g, 'M-16.5 -85 V-92', COOL, 2)
    blink(C(g, -16.5, -93.4, 1.8, WARM, { 'stroke-width': 1.6 }), 3.8, -.7)
    P(g, windowGrid(-19.5, -72, 2, 8, 3, 6.1, 2, 3.2), COOL, { stroke: 'none' })
    P(g, rectD(-19.5, -65.9, 2, 3.2) + rectD(-16.5, -53.7, 2, 3.2) + rectD(-19.5, -41.5, 2, 3.2) + rectD(-16.5, -29.3, 2, 3.2), WARM, { stroke: 'none' })
    // 右侧内塔
    R(g, 12, -77, 9, 66, '#5d5795', { rx: 1, 'stroke-width': 2.4 })
    R(g, 18.5, -77, 2.5, 66, '#3b3a70', { stroke: 'none' })
    P(g, 'M11 -77 H22 L19.5 -84 H13.5 Z', GOLD, { 'stroke-width': 2.2 })
    P(g, windowGrid(13.4, -71, 2, 8, 3, 6.1, 2, 3.2), COOL, { stroke: 'none' })
    P(g, rectD(13.4, -64.9, 2, 3.2) + rectD(16.4, -52.7, 2, 3.2) + rectD(13.4, -40.5, 2, 3.2) + rectD(16.4, -28.3, 2, 3.2), WARM, { stroke: 'none' })
    // 右侧外塔
    R(g, 21, -62, 9.5, 51, '#2b6583', { rx: 1, 'stroke-width': 2.4 })
    R(g, 28, -62, 2.5, 51, '#1d4967', { stroke: 'none' })
    R(g, 21, -65, 9.5, 3.2, '#69c4cf', { 'stroke-width': 2 })
    P(g, windowGrid(22.8, -56, 2, 6, 3, 6.3, 2, 3.3), COOL, { stroke: 'none' })
    P(g, rectD(22.8, -49.7, 2, 3.3) + rectD(25.8, -37.1, 2, 3.3) + rectD(22.8, -30.8, 2, 3.3), WARM, { stroke: 'none' })
    // 滨海长廊、路灯与游艇
    P(g, 'M-29 -14 Q0 -21 29 -14 L29 -10 Q0 -17 -29 -10 Z', '#8e6b7d', { 'stroke-width': 2.2 })
    S(g, 'M-8 -13 V-23 M5 -13 V-21', GOLD, 2.4)
    blink(C(g, -8, -24, 2.5, WARM, { 'stroke-width': 1.7 }), 4.1, -.4)
    blink(C(g, 5, -22, 2.3, WARM, { 'stroke-width': 1.7 }), 4.1, -2.2)
    P(g, 'M5 -7 Q10 -3 28 -6 L25 1 Q15 4 8 0 Z', '#f4e7d2', { 'stroke-width': 2.3 })
    P(g, 'M11 -7 L14 -15 H22 L24 -7 Z', COOL, { 'stroke-width': 2 })
    S(g, 'M7 -3 Q16 0 27 -4', GOLD, 2.2)
  }

  var artists = {
    '德拉黄金市场': goldSouk, '黄金市场': goldSouk, '迪拜黄金市场': goldSouk, '迪拜黄金街': goldSouk, '德拉黄金街': goldSouk,
    '香料市场': spiceSouk, '迪拜香料市场': spiceSouk, '德拉香料市场': spiceSouk, '香料街': spiceSouk,
    '迪拜河': dubaiCreek, '木船': dubaiCreek, '迪拜河/木船': dubaiCreek, '迪拜河木船': dubaiCreek, '迪拜河与木船': dubaiCreek, '迪拜河畔': dubaiCreek, '迪拜湾': dubaiCreek, '阿布拉船': dubaiCreek,
    '巴斯塔基亚老城': bastakiya, '巴斯塔基亚': bastakiya, '老城': bastakiya, '巴斯塔基亚风塔': bastakiya, '风塔': bastakiya, '巴斯塔基亚老城风塔': bastakiya, '迪拜老城': bastakiya, '阿法迪历史街区': bastakiya,
    '龙城': dragonCity, '迪拜龙城': dragonCity, '中国城': dragonCity, '唐人街': dragonCity,
    '地球村': globalVillage, '迪拜地球村': globalVillage, '环球村': globalVillage,
    '奇迹花园': miracleGarden, '迪拜奇迹花园': miracleGarden, '迪拜花园': miracleGarden,
    '沙漠营地': desertCamp, '沙漠': desertCamp, '迪拜沙漠': desertCamp, '沙丘营地': desertCamp, '沙漠冲沙': desertCamp,
    '迪拜国际机场': dubaiAirport, '机场': dubaiAirport, '迪拜机场': dubaiAirport, 'DXB': dubaiAirport,
    '朱美拉海滩': jumeirahBeach, '朱美拉公共海滩': jumeirahBeach, '迪拜海滩': jumeirahBeach, '朱美拉': jumeirahBeach, '海滩': jumeirahBeach,
    '迪拜码头': dubaiMarina, '迪拜码头区': dubaiMarina, '迪拜游艇码头': dubaiMarina, '游艇码头': dubaiMarina, '码头': dubaiMarina, '迪拜滨海区': dubaiMarina
  }

  // A slight unified-night dim keeps the original hand-drawn detail but matches Shanghai's calmer landmark values.
  var wrapped = {}, dimmed = new WeakMap()
  for (var key in artists) {
    if (!Object.prototype.hasOwnProperty.call(artists, key)) continue
    var real = artists[key], shown = dimmed.get(real)
    if (!shown) {
      shown = (function (fn) { return function (g, name) { var layer = G(g, { opacity: '0.9' }); fn(layer, name); return layer } })(real)
      dimmed.set(real, shown)
    }
    wrapped[key] = shown
  }
  globalThis.DubaiArtB = wrapped
  // Old backdrop contract is served by public/dubai-scenery.js when present; keep a lazy bridge.
  if (!globalThis.DubaiBackdropB) {
    globalThis.DubaiBackdropB = {
      drawGround: function (root, info) { var s = globalThis.DubaiScenery; return !!(s && s.ground && s.ground(root, info)) },
      drawAmbient: function (root, info) { var s = globalThis.DubaiScenery; return !!(s && s.front && s.front(root, info)) }
    }
  }
})()
