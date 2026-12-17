// Venice scenery landmarks B: bridges, markets, islands and trades.
// Browser IIFE: exposes window.VeniceLandmarksB / window.VENICE_LANDMARKS_B.
// Every builder returns pure flat SVG markup; origin is the tile-centre ground.
// 统一画风 (12-18): Shanghai landmark palette + #303759 ink, flat three values, no oval bases/water.
// Every icon stands directly on ground (bottom ~y=0).
;(function (root) {
  'use strict'
  // Shanghai landmark palette (same group as scenes.js). Derived depths use only mixes of this group.
  const INK = '#303759', IVORY = '#fff1cd', STONE = '#ceb599', GLOW = '#ffcb62', RED = '#ee5366'
  const MINT = '#50cbad', GLASS = '#77c5ea', BLUE = '#4278af', SNOW = '#eef6ff', PURPLE = '#9279bb'
  // depth shades (same-group mixes; no brown/teal/cream-only palette)
  const IVL = IVORY, STONED = '#9b8d85', DARKST = '#776f79'
  const REDL = '#ee8c9c', REDD = '#9e476b'
  const TEALL = GLASS, TEAL = BLUE, TEALD = '#3a5d8b', AQUA = GLASS
  const GOLDD = '#bd9b5f', GOLDL = GLOW
  const WOOD = PURPLE, WOODD = '#6b6393', NIGHT = '#23294a', DEEP = '#141c36'
  const SKY = GLASS, SKYBLUE = BLUE, GREEN = MINT, GREENL = '#83e2d2', PINK = PURPLE, MUSTARD = GLOW
  const attrs = (o) => Object.keys(o).map((k) => ' ' + k + '="' + o[k] + '"').join('')
  const tag = (n, o) => '<' + n + attrs(o) + '/>'
  const P = (d, fill, stroke, w) => tag('path', { d, fill: fill || 'none', stroke: stroke || INK, 'stroke-width': w == null ? 2 : w, 'stroke-linejoin': 'round' })
  const L = (d, stroke, w) => tag('path', { d, fill: 'none', stroke: stroke || INK, 'stroke-width': w == null ? 2 : w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
  const R = (x, y, w, h, fill, stroke, sw) => tag('rect', { x, y, width: w, height: h, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw, 'stroke-linejoin': 'round' })
  const C = (cx, cy, r, fill, stroke, sw) => tag('circle', { cx, cy, r, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw })
  const E = (cx, cy, rx, ry, fill, stroke, sw) => tag('ellipse', { cx, cy, rx, ry, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw })
  const Q = (points, fill, stroke, sw) => tag('polygon', { points, fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw, 'stroke-linejoin': 'round' })
  const G = (transform, inner) => '<g transform="' + transform + '">' + inner + '</g>'
  // Pointed Venetian window: rectangular below, semicircle on top.
  const arch = (cx, bottom, top, half, fill, stroke, sw) => {
    const y = top + half
    return tag('path', { d: 'M' + (cx - half) + ' ' + bottom + 'V' + y + 'A' + half + ' ' + half + ' 0 0 1 ' + (cx + half) + ' ' + y + 'V' + bottom + 'Z', fill, stroke: stroke || INK, 'stroke-width': sw == null ? 2 : sw, 'stroke-linejoin': 'round' })
  }
  const waveline = (x, y, n, step, c, w) => {
    let d = 'M' + x + ' ' + y
    for (let i = 0; i < n; i++) d += ' q' + step / 2 + ' -2.6 ' + step + ' 0'
    return L(d, c || AQUA, w || 1.6)
  }

  /* ── 里亚托桥 Rialto Bridge: single stone arch, stepped ramps, arcaded crown ── */
  function rialtoBridge() {
    let s = ''
    const d = 'M-32 -5 V-16 Q-23 -40 0 -50 Q23 -40 32 -16 V-5 H19 Q0 -37 -19 -5 Z'
    s += P(d, IVORY, INK, 2.2)
    s += P('M0 -50 Q23 -40 32 -16 V-5 H19 Q0 -37 0 -21 Z', STONE, 'none')
    s += P(d, 'none', INK, 2.2)
    s += L('M-19 -5 Q0 -37 19 -5', INK, 3.4)
    s += L('M-18 -5 Q0 -35 18 -5', IVL, 1.8)
    // stairs on both ramps
    s += L('M-30 -11 H-24 M-27 -15 H-20 M-24 -20 H-16', DARKST, 1.8)
    s += L('M24 -11 H30 M21 -15 H27 M17 -20 H24', INK, 1.8)
    // arcaded portico on the crown
    s += R(-21, -65, 42, 16, IVL, INK, 2)
    s += R(9, -64, 11, 14, STONE, 'none')
    s += arch(-14, -49, -57, 2.6, NIGHT, INK, 1.4)
    s += arch(-7, -49, -57, 2.6, NIGHT, INK, 1.4)
    s += arch(0, -49, -57, 2.6, NIGHT, GLOW, 1.4)
    s += arch(7, -49, -57, 2.6, NIGHT, INK, 1.4)
    s += arch(14, -49, -57, 2.6, NIGHT, INK, 1.4)
    s += C(-7, -53, 1.5, GLOW, GLOW, 0.6)
    s += C(7, -53, 1.5, GLOW, GLOW, 0.6)
    s += L('M0 -57 V-53 M-2 -56 H2', GLOW, 1.5)
    // cornice and pediment
    s += R(-23, -68, 46, 4, IVORY, INK, 1.8)
    s += P('M-24 -68 L0 -81 L24 -68 Z', RED, INK, 2)
    s += P('M-24 -68 L0 -81 V-68 Z', REDL, 'none')
    s += P('M0 -81 L24 -68 H0 Z', REDD, 'none')
    s += P('M-24 -68 L0 -81 L24 -68 Z', 'none', INK, 2)
    s += C(0, -73, 2.2, GLOW, INK, 1.2)
    // two lanterns at the bridge feet
    s += L('M-28 -15 V-21 M28 -15 V-21', INK, 2.2)
    s += C(-28, -23, 2.8, GLOW, INK, 1.4)
    s += C(28, -23, 2.8, GLOW, INK, 1.4)
    return G('translate(0 5)', s)
  }

  /* ── 里亚托市场 Rialto Market: tile roof, striped awning, produce and fish ── */
  function rialtoMarket() {
    let s = ''
    // upper storey
    s += R(-28, -64, 56, 26, IVORY, INK, 2.2)
    s += R(14, -63, 13, 24, STONE, 'none')
    s += R(-21, -57, 8, 12, NIGHT, INK, 1.4)
    s += R(-8, -57, 8, 12, GLOW, INK, 1.4)
    s += R(5, -57, 8, 12, NIGHT, INK, 1.4)
    s += R(17, -57, 7, 12, GLOW, INK, 1.4)
    s += L('M-26 -44 H26', INK, 2)
    // mullions on the lit windows
    s += L('M-4 -57 V-45 M21 -57 V-45', INK, 1.2)
    // tile roof
    const roof = 'M-31 -64 L-22 -77 H22 L31 -64 Z'
    s += P(roof, RED, INK, 2)
    s += P('M-31 -64 L-22 -77 H-3 L-3 -64 Z', REDL, 'none')
    s += P('M10 -77 H22 L31 -64 H10 Z', REDD, 'none')
    s += P(roof, 'none', INK, 2.2)
    s += E(0, -71, 3.2, 3.2, CREAM(), INK, 1.2)
    // deep market interior
    s += R(-27, -40, 54, 37, DEEP, INK, 2)
    // scalloped striped awning (seven flat segments)
    for (let i = 0; i < 7; i++) {
      const x = -31 + i * 8
      s += Q((x) + ' -42 ' + (x + 8) + ' -42 ' + (x + 11) + ' -29 ' + (x + 3) + ' -29', i % 2 ? CREAM() : RED, INK, 1.4)
    }
    s += L('M-27 -28 H28', INK, 1.8)
    // produce stall (left)
    s += R(-28, -19, 25, 12, WOOD, INK, 1.8)
    s += R(-26, -16, 21, 2.6, REDL, 'none')
    s += L('M-26 -6 V-2 M-6 -6 V-2', INK, 2)
    s += R(-25, -26, 9, 7, REDL, INK, 1.4)
    s += C(-22.5, -27, 2.4, GLOW, INK, 1)
    s += C(-19.5, -28.4, 2.4, IVORY, INK, 1)
    s += C(-16.5, -27, 2.4, GLOW, INK, 1)
    s += P('M-14 -20 Q-17 -27 -12 -26 Q-10 -31 -7 -26 Q-2 -28 -5 -20 Z', GREENL, INK, 1.4)
    s += C(-9.5, -23, 1.4, GREEN, 'none')
    // fish stall (right)
    s += R(3, -17, 26, 11, WOODD, INK, 1.8)
    s += R(1, -20, 30, 3.4, IVL, INK, 1.4)
    s += L('M8 -6 V-2 M26 -6 V-2', INK, 2)
    s += P('M5 -24 Q10 -30 15 -24 L19 -27 L18 -23 L21 -20 L16 -22 Q10 -18 5 -24 Z', GLASS, INK, 1.4)
    s += P('M18 -24 Q22 -29 26 -24 L29 -26 L28 -23 L30 -21 L26 -22 Q22 -19 18 -24 Z', SNOW, INK, 1.4)
    s += L('M10 -24 q1 -2 3 -1', INK, 1)
    // little hanging lamp under the awning
    s += L('M27 -29 V-24', INK, 1.6)
    s += C(27, -21, 2.6, GLOW, INK, 1.3)
    return G('translate(0 2)', s)
  }
  function CREAM() { return IVORY }

  /* ── 土耳其商馆 Fondaco dei Turchi: arcaded lagoon palace ── */
  function fondacoTurchi() {
    let s = ''
    // palace body
    s += R(-29, -47, 58, 42, IVORY, INK, 2.2)
    s += R(13, -46, 15, 40, STONE, 'none')
    // low tiled roof
    const roof = 'M-32 -47 L-23 -58 H23 L31 -47 Z'
    s += P(roof, RED, INK, 2)
    s += P('M-32 -47 L-23 -58 H-5 V-47 Z', REDL, 'none')
    s += P('M8 -58 H23 L31 -47 H8 Z', REDD, 'none')
    s += P(roof, 'none', INK, 2.2)
    s += L('M-31 -47 H31', INK, 2.4)
    s += L('M-28 -43 H28', DARKST, 1.6)
    // upper gallery, alternating warm lamps
    for (let i = 0; i < 5; i++) {
      const x = -20 + i * 10
      s += arch(x, -29, -37, 3.3, i === 1 || i === 3 ? GLOW : NIGHT, INK, 1.5)
    }
    s += L('M-26 -27 H26', INK, 1.8)
    s += L('M-24 -26 v3 M-12 -26 v3 M0 -26 v3 M12 -26 v3 M24 -26 v3', INK, 1.3)
    // lower lagoon loggia
    for (let i = 0; i < 5; i++) {
      const x = -20 + i * 10
      s += arch(x, -9, -23, 4.4, i === 0 || i === 4 ? '#243158' : '#3a5688', INK, 1.6)
    }
    s += C(-10, -14, 1.9, GLOW, GLOW, 0.5)
    s += C(0, -14, 1.9, GLOW, GLOW, 0.5)
    s += C(10, -14, 1.9, GLOW, GLOW, 0.5)
    // quay and balustrade
    s += R(-29, -8, 58, 4, STONE, INK, 1.8)
    s += L('M-26 -9 H26', IVL, 1.8)
    // banners on two masts
    s += L('M-25 -46 V-67 M25 -46 V-65', INK, 2)
    s += Q('-25 -66 -13 -62 -25 -57', GLOW, INK, 1.4)
    s += Q('25 -64 15 -61 25 -57', RED, INK, 1.4)
    return G('translate(0 4)', s)
  }

  /* ── 穆拉诺玻璃岛 Murano: furnace chimney, glass kiln, chandelier and vases ── */
  function muranoIsland() {
    let s = ''
    // furnace hall
    s += R(-24, -39, 34, 24, IVORY, INK, 2.2)
    s += R(2, -38, 7, 22, STONE, 'none')
    const roof = 'M-27 -39 L-5 -52 L18 -39 Z'
    s += P(roof, RED, INK, 2)
    s += P('M-27 -39 L-5 -52 V-39 Z', REDL, 'none')
    s += P(roof, 'none', INK, 2.2)
    // tall brick chimney with lit mouth
    s += R(-22, -76, 8, 44, REDD, INK, 2)
    s += R(-21, -75, 2.4, 42, REDL, 'none')
    s += R(-24, -80, 12, 4.4, STONED, INK, 1.8)
    s += C(-13, -85, 2.4, '#6f88b8', INK, 1.4)
    s += E(-7, -90, 3.2, 2.4, '#93b4d8', INK, 1.4)
    // glowing furnace arch
    s += arch(-8, -14, -29, 6.2, NIGHT, INK, 1.8)
    s += arch(-8, -14, -26, 3.8, GLOW, INK, 1.2)
    s += arch(-8, -14, -22, 2, IVORY, 'none', 0)
    // annex glass shop
    s += R(10, -28, 19, 15, '#e4d2ad', INK, 2)
    s += R(8, -33, 23, 5.4, RED, INK, 1.8)
    s += R(14, -24, 7, 7, GLOW, INK, 1.4)
    s += L('M17.5 -24 V-17', INK, 1.2)
    // hanging glass chandelier on a bracket
    s += L('M14 -44 H28 M23 -44 V-38', INK, 2)
    s += E(23, -35, 4.2, 4.8, TEALL, INK, 1.5)
    s += L('M19 -30 l-2 3 M23 -29 v4 M27 -30 l2 3', INK, 1.4)
    s += C(16.6, -26.4, 2.1, SKY, INK, 1.1)
    s += C(23, -24.4, 2.3, GLOW, INK, 1.1)
    s += C(29.4, -26.4, 2.1, SKY, INK, 1.1)
    // hand-blown vases waiting on the quay
    s += P('M-20 -14 Q-22 -22 -17 -23 L-16 -27 H-12 L-11 -23 Q-6 -22 -8 -14 Z', SKY, INK, 1.5)
    s += L('M-16 -17 H-12', IVL, 1.2)
    s += P('M-4 -14 Q-8 -18 -5 -22 H-1 Q2 -18 -2 -14 Z', GLOW, INK, 1.5)
    s += E(-3, -17, 1, 2.4, IVORY, 'none')
    return G('translate(0 15)', s)
  }

  /* ── 布拉诺彩色岛 Burano: bright fishermen's houses, laundry, reflections ── */
  function buranoIsland() {
    let s = ''
    // Four leaning-through-the-night coloured houses. Each uses one body, one roof,
    // one light facet, two windows and a door; D adds shutters.
    // A brick-red house
    s += R(-31, -45, 14, 35, REDL, INK, 2.2)
    s += P('M-32 -45 L-24 -56 L-16 -45 Z', REDD, INK, 1.8)
    s += P('M-32 -45 L-24 -56 V-45 Z', RED, 'none')
    s += R(-28, -38, 4.4, 6.4, GLOW, INK, 1.3)
    s += R(-21.6, -38, 4, 6.4, NIGHT, INK, 1.3)
    s += arch(-25, -10, -21, 3.4, TEAL, INK, 1.5)
    // B mustard house
    s += R(-15, -51, 14, 41, MUSTARD, INK, 2.2)
    s += P('M-17 -51 L-8 -63 L1 -51 Z', RED, INK, 1.8)
    s += P('M-17 -51 L-8 -63 V-51 Z', REDL, 'none')
    s += R(-12, -44, 4.6, 7, GLOW, INK, 1.3)
    s += R(-5.2, -44, 4.2, 7, NIGHT, INK, 1.3)
    s += R(-8.6, -33, 5.6, 10, TEAL, INK, 1.4)
    s += L('M-10.4 -41.8 H-9 M-3 -41.8 H-2', GREEN, 2)
    // C lagoon-blue house
    s += R(1, -47, 14, 37, BLUE, INK, 2.2)
    s += P('M-1 -47 L8 -59 L17 -47 Z', REDD, INK, 1.8)
    s += P('M-1 -47 L8 -59 V-47 Z', RED, 'none')
    s += R(3.6, -39, 4.8, 7, GLOW, INK, 1.3)
    s += R(10, -39, 3.6, 7, NIGHT, INK, 1.3)
    s += R(5.5, -29, 5.4, 9, IVORY, INK, 1.4)
    s += L('M4 -38 H7.6 M9.6 -38 H13', '#2e4a80', 2)
    // D rose house, tallest, with green shutters and a flower box
    s += R(17, -55, 14, 45, PINK, INK, 2.2)
    s += R(27, -54, 3, 43, '#7566a4', 'none')
    s += P('M15 -55 L23.5 -68 L32 -55 Z', RED, INK, 1.8)
    s += P('M15 -55 L23.5 -68 V-55 Z', REDL, 'none')
    s += R(20, -47, 4.4, 7, GLOW, INK, 1.3)
    s += R(25.4, -47, 3.2, 7, NIGHT, INK, 1.3)
    s += L('M18.6 -48 V-39 M21 -48 V-39', GREEN, 2.2)
    s += R(22, -34, 5.4, 11, TEAL, INK, 1.4)
    s += R(19.4, -30.4, 6, 3, GREEN, INK, 1.2)
    s += C(21, -32.4, 1.5, GLOW, GLOW, 0.4)
    s += C(24.6, -32.6, 1.5, REDL, REDL, 0.4)
    // laundry line between C and D, three bright garments
    s += L('M9 -36 Q14 -39 19 -43', INK, 1.5)
    s += P('M11 -37 L15 -39 L16 -35 L12 -33 Z', GLOW, INK, 1.2)
    s += P('M14.6 -40 L18.4 -42.4 L19.8 -39.2 L16 -36.8 Z', IVL, INK, 1.2)
    s += P('M17.2 -44 L20 -45.4 L21 -42.6 L18.4 -41.2 Z', SKY, INK, 1.2)
    return G('translate(0 10)', s)
  }

  /* ── 丽都海滩 Lido: striped cabana, parasol, lounger and night sea ── */
  function lidoBeach() {
    let s = ''
    s += P('M-32 -8 Q-17 -16 0 -10 Q16 -15 32 -8 V-3 Q0 4 -32 -3 Z', STONE, INK, 2)
    s += L('M-28 -5 q8 -4 15 -2 M4 -4 q15 -3 24 -1', '#e3d3ae', 1.8)
    // striped cabana (left)
    s += R(-31, -41, 20, 32, CREAM(), INK, 2)
    s += R(-28.4, -40, 4, 30, RED, 'none')
    s += R(-20, -40, 4, 30, RED, 'none')
    s += R(-12.2, -40, 1.8, 30, RED, 'none')
    s += P('M-33 -41 Q-21 -53 -9 -41 Z', RED, INK, 2)
    s += P('M-33 -41 Q-27 -48 -21 -50 V-41 Z', REDL, 'none')
    s += L('M-21 -41 V-12', INK, 1.8)
    s += L('M-24 -26 h6 M-24 -25.4 h6', GLOW, 2.2)
    s += C(-21, -24, 1.8, GLOW, 'none')
    // parasol (centre-right), four alternating fabric gores
    s += L('M10 -9 V-48', INK, 2.6)
    s += P('M10 -48 Q-5 -47 -12 -34 Q-6 -37 -3 -33 Z', RED, INK, 1.8)
    s += P('M10 -48 L-3 -33 Q2 -37 7 -33 Z', CREAM(), INK, 1.8)
    s += P('M10 -48 L7 -33 Q12 -37 18 -33 Z', RED, INK, 1.8)
    s += P('M10 -48 L18 -33 Q24 -38 31 -35 Q26 -47 10 -48 Z', CREAM(), INK, 1.8)
    s += C(10, -48.6, 2, GLOW, INK, 1.3)
    // deck chair
    s += P('M13 -7 L21 -19 H29 L29 -14 H23 L18 -4 Z', IVORY, INK, 1.8)
    s += L('M16.4 -11 H26 M19.2 -15.2 H28', RED, 2)
    s += L('M15.6 -5 V-1 M27 -12 V-1', INK, 2)
    // beach ball and shell
    s += C(-3, -9, 4.2, CREAM(), INK, 1.5)
    s += P('M-6.4 -11.2 Q-3 -9 -0.4 -12.6 L2.8 -8 Q-1 -4 -5 -6 Z', TEALL, 'none')
    s += P('M3 -7 q3 -4 6 -1 q-2 3 -6 1 Z', PINK, INK, 1.2)
    // raised lamp at the cabana corner
    s += L('M-9 -41 V-51', INK, 2)
    s += C(-9, -53, 3, GLOW, INK, 1.4)
    return s
  }

  /* ── 军械库 Arsenal: twin crenellated towers and lagoon gate ── */
  function arsenal() {
    let s = ''
    // left tower
    s += R(-28, -69, 18, 60, IVORY, INK, 2.2)
    s += R(-17, -68, 7, 58, STONE, 'none')
    s += L('M-28 -55 H-10 M-28 -41 H-10 M-28 -27 H-10', STONED, 1.8)
    s += P('M-30 -69 V-77 H-25 V-72 H-21 V-77 H-17 V-72 H-13 V-77 H-9 V-69 Z', IVL, INK, 2)
    s += arch(-19, -48, -55, 3.2, NIGHT, INK, 1.5)
    s += R(-20.4, -35, 3, 6, GLOW, INK, 1.2)
    // right tower
    s += R(10, -69, 18, 60, IVORY, INK, 2.2)
    s += R(21, -68, 6, 58, STONE, 'none')
    s += L('M10 -55 H28 M10 -41 H28 M10 -27 H28', STONED, 1.8)
    s += P('M9 -69 V-77 H13 V-72 H17 V-77 H21 V-72 H25 V-77 H30 V-69 Z', IVL, INK, 2)
    s += arch(19, -48, -55, 3.2, NIGHT, INK, 1.5)
    s += R(17.4, -35, 3, 6, GLOW, INK, 1.2)
    // central gatehouse
    s += R(-10, -59, 20, 50, IVL, INK, 2.2)
    s += R(5, -58, 4.4, 48, STONE, 'none')
    s += R(-13, -63, 26, 5, STONE, INK, 1.8)
    s += C(0, -53, 4.4, GLOW, INK, 1.5)
    s += L('M-3 -54 L-8 -59 M3 -54 L8 -59', INK, 1.8)
    // arched water gate with portcullis
    s += arch(0, -9, -38, 8, NIGHT, INK, 2)
    s += L('M-4.6 -35 V-9 M0 -36 V-9 M4.6 -35 V-9 M-7.6 -24 H7.6', '#7286b0', 1.5)
    s += C(0, -17, 2.1, GLOW, GLOW, 0.6)
    s += L('M0 -17 V-13', GLOW, 1.4)
    // banners
    s += L('M-19 -76 V-94 M19 -76 V-92', INK, 2)
    s += Q('-19 -94 -6 -90 -19 -85', RED, INK, 1.5)
    s += Q('19 -92 31 -88 19 -83', GLOW, INK, 1.5)
    // masonry seams on gatehouse
    s += L('M-8 -47 H-6 M6 -50 H8', DARKST, 1.2)
    return G('translate(0 9)', s)
  }

  /* ── 火车站 Santa Lucia: arched train shed, clock and a waiting train ── */
  function station() {
    let s = ''
    s += R(-31, -10, 62, 5, STONE, INK, 1.8)
    s += L('M-29 -7 H29', IVL, 1.4)
    // concourse wall
    s += R(-29, -31, 58, 22, IVORY, INK, 2.2)
    s += R(15, -30, 13, 20, STONE, 'none')
    // barrel-vault tile roof
    const roof = 'M-32 -31 Q-22 -47 0 -47 Q22 -47 32 -31 Z'
    s += P(roof, RED, INK, 2)
    s += P('M-32 -31 Q-22 -47 0 -47 V-31 Z', REDL, 'none')
    s += P('M0 -47 Q22 -47 32 -31 H0 Z', REDD, 'none')
    s += P(roof, 'none', INK, 2.2)
    s += L('M-21 -36 Q-15 -42 0 -42 M6 -41 H24', GOLDL, 1.6)
    // great arched glass front
    s += arch(0, -11, -29, 10.5, BLUE, INK, 2.2)
    s += P('M-8 -13 V-29 Q0 -43 8 -29 V-13 Z', GLOW, 'none')
    s += L('M0 -36 V-12 M-5 -31 V-12 M5 -31 V-12 M-9 -19 H9', INK, 1.8)
    s += L('M-5 -23 H5', INK, 1.3)
    // side windows
    s += R(-26, -25, 5.4, 9, GLOW, INK, 1.3)
    s += R(-18.6, -25, 4.2, 9, NIGHT, INK, 1.3)
    s += R(14.4, -25, 4.2, 9, NIGHT, INK, 1.3)
    s += R(20, -25, 5.4, 9, GLOW, INK, 1.3)
    // station clock
    s += C(0, -36.4, 5.2, CREAM(), INK, 2)
    s += L('M0 -36.4 V-40 M0 -36.4 L3 -34.8', INK, 1.7)
    s += C(0, -36.4, 0.9, RED, RED, 0.4)
    // waiting train at the platform
    s += P('M-29 -11 V-20 Q-29 -25 -24 -25 H-8 Q-3 -25 -2 -18 V-11 Z', IVL, INK, 2)
    s += P('M-26 -18 V-21.4 Q-26 -23 -23 -23 H-11 V-18 Z', NIGHT, INK, 1.4)
    s += P('M-29 -16 H-17 V-13.4 H-29 Z', RED, 'none')
    s += C(-6.4, -15.4, 2.3, GLOW, INK, 1.3)
    s += C(-22, -10, 3.2, NIGHT, INK, 1.5)
    s += C(-9, -10, 3.2, NIGHT, INK, 1.5)
    s += L('M-31 -8.8 H-1', DEEP, 2)
    // platform lamp
    s += L('M29 -10 V-38', INK, 2)
    s += C(29, -41, 3.2, GLOW, INK, 1.4)
    s += L('M26.4 -40 H31.6', INK, 1.6)
    return G('translate(0 5)', s)
  }

  /* ── 面具店 Mask shop: glowing display of three Venetian masks ── */
  function maskShop() {
    let s = ''
    // cobbled step
    s += R(-30, -7, 60, 5, STONED, INK, 1.8)
    s += L('M-27 -5 H-19 M-12 -5 H-2 M8 -5 H17 M23 -5 H28', DARKST, 1.3)
    // shop front
    s += R(-27, -60, 54, 54, '#e2cfae', INK, 2.2)
    s += R(15, -59, 12, 52, STONE, 'none')
    // roof pediment
    const roof = 'M-31 -60 L0 -79 L31 -60 Z'
    s += P(roof, RED, INK, 2)
    s += P('M-31 -60 L0 -79 V-60 Z', REDL, 'none')
    s += P('M0 -79 L31 -60 H0 Z', REDD, 'none')
    s += P(roof, 'none', INK, 2.2)
    // oval signboard with a tiny mask emblem
    s += E(0, -66.6, 7.6, 6.2, GLOW, INK, 1.8)
    s += E(-2.8, -67, 1.3, 1.8, INK, 'none')
    s += E(2.8, -67, 1.3, 1.8, INK, 'none')
    // striped little awning over the display
    for (let i = 0; i < 3; i++) {
      const x = -24 + i * 9
      s += Q(x + ' -48 ' + (x + 9) + ' -48 ' + (x + 10) + ' -43 ' + (x + 1) + ' -43', i % 2 ? CREAM() : RED, INK, 1.4)
    }
    // arched display window
    s += arch(-10, -12, -42, 15, NIGHT, INK, 2.4)
    s += arch(-10, -15, -39, 12, '#1b2a4f', INK, 1.4)
    s += L('M-21 -29 H1 M-20 -35 Q-13 -39 -6 -37', '#5a7fae', 1.5)
    s += R(-23, -14, 26, 2.6, WOODD, INK, 1.4)
    // mask 1: ivory bauta with a dark tricorne hint
    s += P('M-17 -44 Q-21 -42 -21 -35 Q-21 -26 -17 -24 Q-13 -26 -13 -35 Q-13 -42 -17 -44 Z', IVL, INK, 1.5)
    s += E(-18.8, -36.4, 1.1, 1.6, NIGHT, 'none')
    s += E(-15.2, -36.4, 1.1, 1.6, NIGHT, 'none')
    s += P('M-17 -35 V-30.6 L-15.6 -32.6 H-18.4 Z', STONE, INK, 0.9)
    // mask 2: turquoise columbina with a brick-and-gold plume
    s += P('M-12 -38 Q-15 -35 -14.4 -30 Q-13.8 -24.4 -11 -24.6 Q-8.2 -24.4 -7.6 -30 Q-7 -35 -10 -38 Z', TEALL, INK, 1.5)
    s += E(-11.8, -33, 1, 1.4, NIGHT, 'none')
    s += E(-8.8, -33, 1, 1.4, NIGHT, 'none')
    s += P('M-11.6 -38 Q-15 -44 -11.4 -46 Q-10.6 -42 -9.4 -38 Q-7.2 -45 -6 -42 Q-7 -39.6 -9.2 -38 Z', GLOW, INK, 1.2)
    // mask 3: cheeky gold half-mask with red ribbons
    s += P('M-6 -34 Q-9 -38 -4.2 -38 Q-1.4 -38 -0.6 -33.4 Q-2.4 -27.6 -5.4 -29 Q-6.6 -30.4 -6 -34 Z', GLOW, INK, 1.5)
    s += E(-4.7, -34.2, 0.9, 1.3, NIGHT, 'none')
    s += P('M-0.8 -34.8 Q2 -37 4.4 -34.4 Q2.4 -36.2 -0.8 -32.8 Z', RED, INK, 1.1)
    // shop door (right), warm fanlight and brass handle
    s += arch(14, -7, -32, 7.4, '#2e4a80', INK, 2.2)
    s += arch(14, -24.4, -28, 4.2, GLOW, INK, 1.3)
    s += L('M14 -15.4 V-7 M10 -26.8 H18', INK, 1.5)
    s += C(18.4, -16.4, 1.5, GLOW, INK, 1.1)
    // lantern by the door
    s += L('M26 -41 V-46 M22.6 -41 H29.4', INK, 2)
    s += P('M23.8 -41 H28.2 L29 -32.4 H23 Z', GLOW, INK, 1.6)
    s += L('M26 -30.2 V-28.4', INK, 1.6)
    s += L('M25.8 -48 q2 -4 0 -7', GOLDD, 1.6)
    return G('translate(0 2)', s)
  }

  /* ── 圣乔治马焦雷岛 San Giorgio Maggiore (island silhouette, no standalone tower) ── */
  function sanGiorgio() {
    let s = ''
    // dome and lantern behind the facade
    s += P('M-15 -42 Q-15 -64 1 -67 Q17 -64 17 -42 Z', MINT, INK, 2)
    s += L('M-8 -62 Q-11 -53 -11 -42 M7 -62 Q10 -53 10 -42', '#93e0d6', 1.6)
    s += R(-2.2 - 0.5, -77, 5.4, 11, IVORY, INK, 1.6)
    s += P('M-4.4 -77 Q1.7 -84 7.8 -77 Z', MINT, INK, 1.6)
    s += C(1.7, -84, 1.6, GLOW, INK, 1.1)
    // basilica front
    s += R(-20, -40, 38, 29, IVL, INK, 2)
    s += R(9, -39, 8, 27, STONE, 'none')
    s += P('M-23 -40 L-1 -55 L21 -40 Z', IVORY, INK, 2)
    s += P('M-23 -40 L-1 -55 V-40 Z', CREAM(), 'none')
    s += C(-1, -45.6, 2.2, GLOW, INK, 1.2)
    s += L('M-17 -39 V-13 M-11 -39 V-13 M5 -39 V-13 M11 -39 V-13', STONE, 2.4)
    s += arch(-4, -12, -33, 4.4, NIGHT, INK, 1.6)
    s += arch(1, -12, -31, 3.6, GLOW, INK, 1.4)
    s += L('M-21 -12 H17', STONED, 2)
    // cypress trees at the left
    s += L('M-25 -14 V-20', INK, 2)
    s += P('M-25 -37 Q-29 -27 -25 -18 Q-21 -27 -25 -37 Z', '#3b8f9a', INK, 1.6)
    s += P('M-21 -34 Q-24 -25 -21 -18 Q-18 -25 -21 -34 Z', '#4fa8ad', INK, 1.6)
    return G('translate(0 11)', s)
  }

  const builders = {
    '里亚托桥': rialtoBridge,
    '里亚托市场': rialtoMarket,
    '土耳其商馆': fondacoTurchi,
    '穆拉诺玻璃岛': muranoIsland,
    '布拉诺彩色岛': buranoIsland,
    '丽都海滩': lidoBeach,
    '军械库': arsenal,
    '火车站': station,
    '面具店': maskShop,
    '圣乔治马焦雷岛': sanGiorgio,
  }
  // Researcher-facing aliases resolve to a canonical builder; names stays canonical.
  const aliases = { '土耳其仓库': '土耳其商馆' }
  const resolve = (name) => aliases[name] || name
  const api = {}
  Object.keys(builders).forEach((name) => {
    api[name] = (g) => draw(name, g)
  })
  Object.keys(aliases).forEach((name) => {
    api[name] = (g) => draw(aliases[name], g)
  })
  // Horizontal fit factors (measured raster bounds including ink): keeps every icon ≤64 wide.
  // Heights stay untouched at ≤98; only the horizontal kerning of the silhouette is tightened.
  const fitX = {
    '里亚托桥': 0.925, '里亚托市场': 0.953, '土耳其商馆': 0.929, '穆拉诺玻璃岛': 0.932,
    '布拉诺彩色岛': 0.932, '丽都海滩': 0.918, '军械库': 0.932, '火车站': 0.925,
    '面具店': 0.953, '圣乔治马焦雷岛': 0.891
  }
  function markup(name) {
    const key = resolve(name)
    if (!builders[key]) return ''
    return '<g data-venice-landmark="' + key + '" stroke-linecap="round" stroke-linejoin="round"><g transform="scale(' + fitX[key] + ' 1)">' + builders[key]() + '</g></g>'
  }
  function draw(name, g) {
    const key = resolve(name)
    if (!builders[key]) return null
    const svg = markup(key)
    if (g && typeof g.insertAdjacentHTML === 'function') {
      g.insertAdjacentHTML('beforeend', svg)
      return g
    }
    return svg
  }
  api.draw = draw
  api.markup = markup
  api.has = (name) => Object.prototype.hasOwnProperty.call(builders, resolve(name))
  api.names = Object.keys(builders)
  api.aliases = aliases
  api.palette = { ink: INK, ivory: [IVL, IVORY, STONE], brick: [REDL, RED, REDD], canal: [AQUA, TEAL, TEALD], glow: GLOW }
  root.VeniceLandmarksB = api
  root.VENICE_LANDMARKS_B = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this)

