/* Dubai landmark set A — hand-built original night icons in the Shanghai palette family.
 * Classic script. Exposes globalThis.DubaiArtA = { fixedName: function(g, name) }.
 * Every function draws only into g (origin = lot centre on the ground) using SVG
 * elements made with g.ownerDocument.createElementNS. Self-contained: no external assets.
 * Landmarks are planted straight on the ground line, with flat outlined faces and no decorative ground ring.
 * Outline #303759, three face values, light from upper-left; ivory / stone / muted blue / gold accents;
 * warm windows #ffcb62, cool windows #7fd6ff.
 * Each landmark uses 12–40 graphic nodes (groups/animations excluded) and slow SMIL lights.
 */
(function () {
  'use strict'
  var NS = 'http://www.w3.org/2000/svg'
  var OUT = '#303759'
  var WARM = '#ffcb62', COOL = '#7fd6ff', GOLD = '#e8b04a', GOLD2 = '#ffe6a3', ICE = '#e0f1f9'
  var TEAL3 = '#56a3a0', TEAL_L = '#a9e4d1', SNOW = '#eef7ff', SNOW2 = '#a9d8ee'
  var IVORY = '#fff1cd', STONE = '#ceb599', MAUVE = '#9279bb'
  var ROSE = '#e78c98', ROSE2 = '#f7c9cc', ROSE3 = '#b3546e'
  function pen(g) {
    var doc = g.ownerDocument
    function node(tag, a, parent) {
      var n = doc.createElementNS(NS, tag)
      if (a) for (var k in a) {
        var v = a[k]
        if (v === null || v === undefined || v === false) continue
        n.setAttribute(k, String(v))
      }
      if (parent) parent.appendChild(n); else g.appendChild(n)
      return n
    }
    function shape(d, fill, sw, parent) {
      return node('path', { d: d, fill: fill, stroke: OUT, 'stroke-width': sw === undefined ? 2.2 : sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, parent)
    }
    function flat(d, fill, parent, opacity) {
      return node('path', { d: d, fill: fill, opacity: opacity }, parent)
    }
    function line(d, color, w, parent, opacity) {
      return node('path', { d: d, fill: 'none', stroke: color || OUT, 'stroke-width': w === undefined ? 1.3 : w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: opacity }, parent)
    }
    function rect(x, y, w, h, fill, sw, parent) {
      return node('rect', { x: x, y: y, width: w, height: h, fill: fill, stroke: sw ? OUT : null, 'stroke-width': sw || null, 'stroke-linejoin': 'round' }, parent)
    }
    function ellipse(cx, cy, rx, ry, fill, sw, parent) {
      return node('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry, fill: fill, stroke: sw ? OUT : null, 'stroke-width': sw || null }, parent)
    }
    function circle(cx, cy, r, fill, parent) {
      return node('circle', { cx: cx, cy: cy, r: r, fill: fill }, parent)
    }
    function group(a, parent) { return node('g', a || {}, parent) }
    function text(str, x, y, size, fill, extra, parent) {
      var a = { x: x, y: y, 'font-size': size, fill: fill, 'text-anchor': 'middle', 'font-family': (extra && extra.family) || 'Verdana,Geneva,sans-serif', 'font-weight': (extra && extra.weight) || 700 }
      if (extra) for (var k in extra) if (k !== 'family' && k !== 'weight') a[k] = extra[k]
      var n = node('text', a, parent)
      n.textContent = str
      return n
    }
    // Slow single lamp: opacity only, flat colour.
    function blink(x, y, r, color, dur, begin) {
      var dot = circle(x, y, r, color)
      node('animate', { attributeName: 'opacity', values: '1;.25;1', keyTimes: '0;.5;1', dur: (dur || 4.2) + 's', begin: (begin || 0) + 's', repeatCount: 'indefinite' }, dot)
      return dot
    }
    // Pulsing group: append lit shapes to the returned <g>.
    function pulse(dur, begin, vals) {
      var grp = group({ opacity: 1 })
      node('animate', { attributeName: 'opacity', values: vals || '.55;1;.55', keyTimes: '0;.5;1', dur: (dur || 4.2) + 's', begin: (begin || 0) + 's', repeatCount: 'indefinite' }, grp)
      return grp
    }
    // Oblique box: light top face, mid front, shaded right side (light from upper-left).
    function box(x1, x2, yT, yB, dx, dy, cF, cS, cT, sw) {
      sw = sw === undefined ? 2 : sw
      shape('M' + x1 + ' ' + yT + 'L' + x2 + ' ' + yT + 'L' + (x2 + dx) + ' ' + (yT - dy) + 'L' + (x1 + dx) + ' ' + (yT - dy) + 'Z', cT, sw)
      shape('M' + x2 + ' ' + yT + 'L' + (x2 + dx) + ' ' + (yT - dy) + 'L' + (x2 + dx) + ' ' + (yB - dy) + 'L' + x2 + ' ' + yB + 'Z', cS, sw)
      rect(x1, yT, x2 - x1, yB - yT, cF, sw)
    }
    function rp(x, y, w, h) { return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'Z' }
    return { node: node, shape: shape, flat: flat, line: line, rect: rect, ellipse: ellipse, circle: circle, group: group, text: text, blink: blink, pulse: pulse, box: box, rp: rp }
  }

  // ───────────────────────── 哈利法塔 / Burj Khalifa ─────────────────────────
  function burj(g) {
    var p = pen(g), i, r, c
    // gold-roofed podium with warm shop arcade
    p.box(-25, 23, -10, 2.4, 4.6, 3, '#5b7fae', '#303759', GOLD, 2.1)
    p.flat('M-21.8 -7.4H19.6V-1.9H-21.8Z', '#303759')
    var arcade = ''
    for (i = 0; i < 6; i++) arcade += p.rp(-20.8 + i * 6.8, -6.6, 5.2, 3.9)
    p.flat(arcade, WARM)
    // stepped outer wings (Y-plan silhouette)
    p.shape('M-24 -10V-33L-21 -38V-44L-16 -51V-10Z', '#5b7fae', 2.1)
    p.shape('M24 -10V-27L21.5 -31V-40L16 -47V-10Z', '#303759', 2.1)
    // tiers: [halfWidth, topY, bottomY]
    var T = [[17.5, -23.5, -10], [15.5, -40, -23.5], [13.5, -56, -40], [11.5, -72, -56], [9.6, -87, -72], [7.8, -101, -87], [6.2, -113, -101], [4.8, -124, -113], [3.6, -134, -124], [2.6, -143, -134], [1.8, -151, -143], [1.3, -158, -151]]
    var N = T.length
    function silhouette(from) {
      var d = 'M' + (-T[from][0]) + ' ' + T[from][2], j
      for (j = from; j < N; j++) {
        d += 'L' + (-T[j][0]) + ' ' + T[j][1]
        if (j < N - 1) d += 'L' + (-T[j + 1][0]) + ' ' + T[j][1]
      }
      d += 'L' + T[N - 1][0] + ' ' + T[N - 1][1]
      for (j = N - 1; j >= from; j--) {
        d += 'L' + T[j][0] + ' ' + T[j][2]
        if (j > from) d += 'L' + T[j - 1][0] + ' ' + T[j][2]
      }
      return d + 'Z'
    }
    // shaded right faces and bright treads, one compound path each
    var side = '', tread = '', floors = '', ribs = ''
    for (i = 0; i < N; i++) {
      var w = T[i][0], yT = T[i][1], yB = T[i][2]
      side += 'M' + w + ' ' + yT + 'L' + (w + 2.8) + ' ' + (yT - 2.2) + 'L' + (w + 2.8) + ' ' + (yB - 2.2) + 'L' + w + ' ' + yB + 'Z'
      tread += 'M' + (-w) + ' ' + yT + 'L' + w + ' ' + yT + 'L' + (w + 2.8) + ' ' + (yT - 2.2) + 'L' + (-w + 2.8) + ' ' + (yT - 2.2) + 'Z'
      for (var fy = yT + 4.3; fy < yB - 1.3; fy += 4.4) floors += 'M' + (-w + 1.5) + ' ' + fy.toFixed(1) + 'H' + (w - 1.5).toFixed(1)
      ribs += 'M' + (-w * 0.52).toFixed(1) + ' ' + (yT + 1.4) + 'V' + (yB - 1.4) + 'M' + (w * 0.18).toFixed(1) + ' ' + (yT + 1.4) + 'V' + (yB - 1.4) + 'M' + (w * 0.6).toFixed(1) + ' ' + (yT + 1.4) + 'V' + (yB - 1.4)
    }
    p.shape(side, '#303759', 1.5)
    p.shape(silhouette(0), '#5b7fae', 2.1)
    p.shape(silhouette(5), '#4278af', 1.3)
    p.shape(silhouette(8), '#6f9ec8', 1.3)
    p.shape(silhouette(10), '#a9d8ee', 1.3)
    p.shape(tread, '#a9d8ee', 1.1)
    p.line(floors, COOL, 0.8, null, 0.32)
    p.line(ribs, '#a9d8ee', 0.9, null, 0.55)
    // lit windows: warm down low, cool higher up, all as two compound fills
    var ww = '', cw = ''
    for (i = 0; i < 11; i++) {
      var tw = T[i][0], tt = T[i][1], tb = T[i][2]
      var cols = Math.max(1, Math.floor((2 * tw - 4) / 3.2))
      for (r = 0; ; r++) {
        var wy = tt + 4.1 + r * 4.6
        if (wy + 2.3 > tb - 0.9) break
        for (c = 0; c < cols; c++) {
          if ((i * 5 + c * 3 + r * 7 + i * c) % 5 === 0) continue
          var wx = -(cols - 1) * 1.6 + c * 3.2 - 0.75
          if (i <= 3) ww += p.rp(wx.toFixed(2), wy.toFixed(2), 1.5, 2.3)
          else if (i <= 9) cw += p.rp(wx.toFixed(2), wy.toFixed(2), 1.5, 2.3)
        }
      }
    }
    p.flat(ww, WARM)
    p.flat(cw, COOL)
    // needle spire and a few slow aviator lamps
    p.shape('M-0.9 -158L0 -164.2L0.9 -158Z', ICE, 1.4)
    p.line('M-22.4 -13V-33L-19.4 -43V-46 M21.8 -13V-27', '#4278af', 1.0, null, 0.85)
    p.blink(0, -161.9, 1.15, ICE, 3.8, -0.6)
    p.blink(-23.3, -7.8, 1.05, GOLD2, 4.8, -1.7)
    p.blink(-20.8, -39.6, 0.9, COOL, 4.4, -2.2)
  }

  // ───────────────────────── 帆船酒店 / Burj Al Arab ─────────────────────────
  function sail(g) {
    var p = pen(g)
    // dhow-sail hotel planted directly on the ground
    // billowing dhow sail: ivory membrane, shaded trailing edge, deep blue glass
    p.shape('M-6.5 -97.6C8 -89 23 -64 26.2 -35C27.4 -22 24 -8 15.5 0.6L-6 0.6Z', IVORY, 2.2)
    p.flat('M-5.5 -95.5C9 -87 21.5 -63 24 -35C25.2 -22 22.6 -9 15 0.6L11.8 0.6C18.4 -9 21 -21 20.6 -34C18.8 -60 8 -84 -4 -92.5Z', '#e0f1f9')
    p.shape('M-1.8 -86.5C8.5 -78 17 -58 18.6 -35C19.4 -22 17 -9 10.8 -2L2.5 -0.8L1 -3Z', '#5b7fae', 1.8)
    p.line('M0.4 -82C6.5 -72 10.5 -52 11.4 -34C11.8 -22 9.8 -12 6.6 -5 M-0.2 -73C4.4 -62 7 -48 7.6 -34C7.8 -23 6 -13 3.6 -6 M1.6 -64C8 -52 12.6 -42 14.4 -32C15.4 -22 13.4 -13 10 -6', COOL, 0.9, null, 0.75)
    p.line('M0.2 -72Q6 -72 11.4 -68 M0.1 -56Q7.6 -56 15 -52 M0.3 -48Q8 -48 16.3 -44.5 M0.8 -40Q8.6 -40 17.6 -37 M1.4 -32Q9.4 -32 18.3 -29.5 M2.3 -24Q10 -24 18.2 -22 M3.6 -16Q10 -16 16.8 -14.5 M5 -9Q9.4 -9 13.8 -8', '#303759', 1.1)
    p.line('M0.4 -80Q4.2 -80.2 7.8 -78 M0 -64Q7 -64 13.6 -60 M0.8 -40Q8.6 -40 17.6 -37 M2.3 -24Q10 -24 18.2 -22 M5 -9Q9.4 -9 13.8 -8', WARM, 1.5, null, 0.95)
    // mast, lattice bands and little warm windows in the spine
    p.shape('M-10.6 0.7C-13.6 -29 -14.6 -62 -10 -101.2L-4.4 -101.2C-8.4 -64 -7.8 -29 -5.2 0.7Z', IVORY, 2.2)
    p.line('M-8.2 -4C-11 -30 -12 -64 -8.1 -98 M-10.6 -12H-5.8M-11.2 -24H-6.4M-11.8 -36H-7M-11.8 -48H-7M-11.6 -60H-6.8M-11 -72H-6.2M-10.2 -84H-5.6M-9.4 -94H-5.2', '#e8b04a', 1.05)
    p.line('M-7 -8C-9 -32 -9.6 -64 -6.8 -96', GOLD2, 0.9, null, 0.9)
    // cantilevered helipad
    p.shape('M-10.4 -72.4L-23 -77L-23.6 -74.4L-10 -69.2Z', MAUVE, 1.7)
    p.shape('M-31.3 -78.3a9.8 3.5 0 1 0 19.6 0a9.8 3.5 0 1 0 -19.6 0Z', '#5b7fae', 2)
    p.shape('M-31 -80.6a9 2.8 0 1 0 18 0a9 2.8 0 1 0 -18 0Z', STONE, 1.7)
    p.line('M-24.4 -82V-79.2M-20.4 -82V-79.2M-24.4 -80.6H-20.4', OUT, 1.2)
    // gold masthead pennant
    p.shape('M-9.6 -100.8L-7.6 -103.9L-5.6 -100.8ZM-7.4 -103.2L-2.6 -101.6L-7.4 -100.4Z', GOLD, 1.3)
    p.blink(-7.6, -102.7, 1.05, ICE, 3.4, -0.3)
    p.blink(-28.8, -80.1, 1.05, GOLD2, 4.2, -0.9)
    p.blink(-15.2, -80.4, 1.05, GOLD2, 4.2, -2.3)
  }

  // ───────────────────────── 棕榈岛亚特兰蒂斯 / Atlantis The Palm ─────────────────────────
  function atlantis(g) {
    var p = pen(g), side, ci, ri, x, y, k = 0, ww = '', cw = ''
    // rose wings with rows of lit arch windows
    p.box(-26, -15, -37, 0.5, 3, 2.4, ROSE, ROSE3, ROSE2, 2)
    p.box(14, 26, -37, 0.5, 3, 2.4, ROSE, ROSE3, ROSE2, 2)
    for (side = -1; side <= 1; side += 2) {
      for (ci = 0; ci < 3; ci++) {
        for (ri = 0; ri < 4; ri++) {
          x = (side < 0 ? -24.1 : 16.2) + ci * 3.5
          y = -31 + ri * 7
          k = (ci * 3 + ri * 5 + (side > 0 ? 2 : 0)) % 7
          if (k === 0) continue
          if (k === 2 || k === 5) cw += p.rp(x, y, 2.3, 4.2)
          else ww += p.rp(x, y, 2.3, 4.2)
        }
      }
    }
    // central palace block
    p.box(-15, 15, -55, 0.5, 3, 2.4, '#e78c98', '#b3546e', '#f7c9cc', 2)
    var cols = [-12.7, -10.2, 10.2, 12.7]
    for (ci = 0; ci < 4; ci++) {
      for (ri = 0; ri < 5; ri++) {
        x = cols[ci] - 1.1
        y = -48 + ri * 7
        k = (ci * 5 + ri * 3) % 5
        if (k === 0) continue
        if (k === 1 || k === 3) cw += p.rp(x, y, 2.2, 4.3)
        else ww += p.rp(x, y, 2.2, 4.3)
      }
    }
    p.flat(ww, WARM)
    p.flat(cw, COOL)
    // monumental illuminated arch
    p.shape('M-7 0.5V-23C-7-31 0-36 0-36C0-36 7-31 7-23V0.5Z', '#303759', 2)
    p.shape('M-4.6 0.5V-21C-4.6-26 0-30 0-30C0-30 4.6-26 4.6-21V0.5Z', WARM, 1.4)
    p.flat('M-4.4 -14V-21C-4.4-25.6 0-29.4 0-29.4C0-29.4 4.4-25.6 4.4 -21V-14Z', GOLD2)
    p.line('M-4.4 -14H4.4M0 -29V0.5M-2.2 -14V0.5M2.2 -14V0.5', '#c79a72', 1.05)
    p.line('M-8.8 0.5V-23C-8.8-32.6 0-38.2 0-38.2C0-38.2 8.8-32.6 8.8-23V0.5', GOLD2, 1.5)
    p.line('M-14.6 -49.4H14.6M-25.8 -34.4H-15.2M14.2 -34.4H25.8', GOLD, 1.35)
    p.rect(-11.5, -43.4, 23, 2.2, GOLD, 1.2)
    p.text('ATLANTIS', 0, -52.1, 3.7, GOLD2, { 'letter-spacing': 0.75, family: 'Georgia,Times New Roman,serif' })
    // three onion domes: ivory drums, teal caps, gold bands & finials
    p.shape('M-23.5 -36.5L-23 -43.2H-18L-17.5 -36.5ZM17.5 -36.5L18 -43.2H23L23.5 -36.5ZM-9 -55L-8 -63H8L9 -55Z', IVORY, 1.8)
    p.shape('M-24 -43.2C-25 -47 -22 -50.5 -20.5 -54.5C-19 -50.5 -16 -47 -17 -43.2ZM17 -43.2C16 -47 19 -50.5 20.5 -54.5C22 -50.5 25 -47 24 -43.2ZM-10.5 -63C-13.5 -69 -7 -75.5 0 -82.5C7 -75.5 13.5 -69 10.5 -63Z', TEAL3, 2)
    p.line('M-20.5 -53.5C-22 -49 -22.5 -46 -22.8 -44.3M20.5 -53.5C19 -49 18.5 -46 18.2 -44.3M0 -81.5C-3.5 -74.5 -6.5 -69 -7.5 -64.2M0 -81.5C2 -74.5 4.5 -68.5 5.2 -64.2M0 -81.5C8 -75.5 11.4 -69.6 11.4 -64.2', TEAL_L, 1.0, null, 0.85)
    p.line('M-23.6 -43.4H-17.4M17.4 -43.4H23.6M-10.6 -63.4H10.6M-20.5 -54.5V-56.2M20.5 -54.5V-56.2M0 -82.5V-85', GOLD, 1.8)
    p.circle(-20.5, -57.3, 1.25, GOLD2)
    p.circle(20.5, -57.3, 1.25, GOLD2)
    // flanking palms
    var pg = p.pulse(4.8, -1.2, '.5;1;.5')
    p.circle(0, -85, 1.45, GOLD2, pg)
    var leafL = 'M-24.5 -9.5Q-28 -14 -31 -11.5Q-27.5 -11 -25 -8.5ZM-24.5 -9.5Q-23 -15.5 -19.5 -15.5Q-22.5 -13 -24 -9.5ZM-24.5 -9.5Q-20 -11 -17.5 -8Q-21 -9.5 -25 -8ZM-24.5 -9.5Q-28 -9.5 -30 -6Q-27 -8 -24.5 -8Z'
    p.shape('M-25.6 1.3Q-26.4 -4 -24.8 -9.3L-23.6 -9.4Q-24.6 -4 -23.8 1.3Z', '#e8b04a', 1.3)
    p.shape(leafL, TEAL3, 1.1)
    p.shape('M25.6 1.3Q26.4 -4 24.8 -9.3L23.6 -9.4Q24.6 -4 23.8 1.3Z', '#e8b04a', 1.3)
    p.shape('M24.5 -9.5Q28 -14 31 -11.5Q27.5 -11 25 -8.5ZM24.5 -9.5Q23 -15.5 19.5 -15.5Q22.5 -13 24 -9.5ZM24.5 -9.5Q20 -11 17.5 -8Q21 -9.5 25 -8ZM24.5 -9.5Q28 -9.5 30 -6Q27 -8 24.5 -8Z', TEAL3, 1.1)
    p.blink(0, -86.4, 0.95, ICE, 4.4, -1.4)
  }

  // ───────────────────────── 迪拜购物中心 / The Dubai Mall ─────────────────────────
  function dubaiMall(g) {
    var p = pen(g), i, ww = '', cw = ''
    // two barrel-vaulted glass wings behind the main podium
    p.shape('M-28 -32Q-28 -44 -20 -48Q-12 -44 -12 -32Z', '#5b7fae', 2.0)
    p.shape('M12 -32Q12 -43 21 -47Q28 -43 28 -32Z', '#5b7fae', 2.0)
    p.line('M-25.6 -33Q-25.6 -42 -20 -46M-14.4 -33Q-14.4 -42 -20 -46M-23 -33Q-23 -40 -20 -44M-17 -33Q-17 -40 -20 -44M15 -33Q15 -41 21 -45M27 -33Q27 -41 21 -45M18 -33Q18 -39 21 -43M24 -33Q24 -39 21 -43', COOL, 0.8, null, 0.7)
    // podium, three visible faces
    p.box(-29, 27, -32, 1.6, 3, 2.6, '#5b7fae', '#303759', '#6f9ec8', 2.1)
    // central glazed dome with warm atrium light and fine cool mullions
    p.shape('M-17 -32C-17 -55 -9 -69 0 -74C9 -69 17 -55 17 -32Z', '#4278af', 2.2)
    p.flat('M-11.5 -32C-11.5 -45 -6 -52 0 -56C6 -52 11.5 -45 11.5 -32Z', WARM)
    p.line('M0 -73V-32M-5.6 -69C-8.6 -58 -9.8 -46 -9.8 -32M5.6 -69C8.6 -58 9.8 -46 9.8 -32M-11.6 -59C-13.8 -52 -14.6 -42 -14.6 -32M11.6 -59C13.8 -52 14.6 -42 14.6 -32', '#a9d8ee', 1.0, null, 0.9)
    p.line('M-16 -56Q0 -58 16 -56M-16.4 -44Q0 -46 16.4 -44M-10.2 -64Q0 -66 10.2 -64', GOLD, 1.15, null, 0.95)
    p.line('M0 -74V-80', GOLD, 1.6)
    // gold cornice band and dark shopfront frames
    p.rect(-28.4, -31.3, 54.8, 2.3, GOLD, 1.1)
    p.flat('M-27.7 -28.2H-12.4V-3H-27.7ZM12.4 -28.2H26.2V-3H12.4Z', '#303759')
    // lit boutiques: upper arcade row and tall display windows
    var xsL = [-26.4, -22.1, -17.8], xsR = [13.9, 18.2, 22.5]
    for (i = 0; i < 3; i++) {
      ww += p.rp(xsL[i], -27.2, 3.5, 3.7) + p.rp(xsR[i], -27.2, 3.5, 3.7)
      if (i === 0) ww += p.rp(xsL[i], -21.2, 3.5, 15.8) + p.rp(xsR[i], -21.2, 3.5, 15.8)
      if (i === 1) { ww += p.rp(xsL[i], -21.2, 3.5, 15.8); cw += p.rp(xsR[i], -21.2, 3.5, 15.8) }
      if (i === 2) { cw += p.rp(xsL[i], -21.2, 3.5, 15.8); ww += p.rp(xsR[i], -21.2, 3.5, 15.8) }
    }
    cw += p.rp(xsR[2], -27.2, 3.5, 3.7)
    p.flat(ww, WARM)
    p.flat(cw, COOL)
    p.line('M-24.65 -21.2V-5.4M-20.35 -21.2V-5.4M-16.05 -21.2V-5.4M15.65 -21.2V-5.4M19.95 -21.2V-5.4M24.25 -21.2V-5.4M-26.4 -14.6H-14.3M-26.4 -19H-14.3M13.9 -14.6H25.9M13.9 -19H25.9', OUT, 0.8, null, 0.85)
    // hero aquarium window under the dome: shark, rays, fish and bubbles
    p.shape('M-11.2 -7.2V-22C-11.2 -27.4 -6 -29.4 0 -29.4C6 -29.4 11.2 -27.4 11.2 -22V-7.2Z', '#5b7fae', 1.9)
    p.flat('M-10.5 -22C-10.5 -26.8 -5.6 -28.6 0 -28.6C5.6 -28.6 10.5 -26.8 10.5 -22V-16.2C5 -19.2 -5 -19.2 -10.5 -16.2Z', '#4278af')
    p.line('M-8.6 -28.2L-6.8 -8.4M-4.4 -28.8L-3.2 -8.8M0.6 -29L1.6 -9M5.2 -28.4L6.2 -9.2', COOL, 1.0, null, 0.4)
    p.flat('M-9 -19Q-4.5 -22.2 2 -20.3Q5 -19.3 7 -17.5L9.3 -20.2L8.8 -16.6L10.4 -14.2L6.9 -16.1Q3 -13.8 -2 -15.5Q-6 -16.8 -9 -19ZM-2 -21.2L-0.2 -25L1.8 -20.5ZM-1.2 -17.4L-3 -13.9L1.6 -16Z', '#303759')
    p.flat('M-8.2 -13l2.1 -1.2v2.4ZM-6 -11.3l2.1 -1.2v2.4ZM4 -24.6l2.1 -1.2v2.4ZM6.2 -22.6l2.1 -1.2v2.4ZM2.4 -12.8l2.1 -1.2v2.4Z', GOLD2)
    p.line('M-9 -24.8q1.1 -2 2.2 0M5.2 -8.8q1.1 -2 2.2 0M-6 -8.6h3', COOL, 1.0, null, 0.85)
    // glowing entrance canopy below the tank
    p.rect(-9, -7.7, 18, 1.7, GOLD, 1.0)
    p.rect(-7.2, -5.9, 14.4, 7.5, WARM, 1.6)
    p.line('M-2.4 -5.9V1.6M2.4 -5.9V1.6M0 -5.9V1.6', OUT, 0.9)
    // slow lights: finial, vault ridges
    p.blink(0, -80.5, 1.55, GOLD2, 3.8, -0.4)
    p.blink(-20, -48.1, 1.05, GOLD2, 4.4, -0.8)
    p.blink(21, -47.1, 1.05, COOL, 4.8, -2.0)
  }

  // ───────────────────────── 迪拜之框 / Dubai Frame ─────────────────────────
  function dubaiFrame(g) {
    var p = pen(g), i, d = ''
    // the view inside the frame: dusk bands, sun, stars and a tiny skyline
    p.rect(-19, -85, 36, 87.6, '#303759', 0)
    p.rect(-19, -54, 36, 26, '#8075b3', 0)
    p.rect(-19, -30, 36, 32.6, '#b3546e', 0)
    p.circle(5, -58, 8, WARM)
    p.flat('M-15 -77h1.3v1.3h-1.3ZM-10 -68h1.3v1.3h-1.3ZM-5 -79h1.3v1.3h-1.3ZM11 -79h1.3v1.3h-1.3ZM13 -64h1.3v1.3h-1.3ZM-13 -62h1.3v1.3h-1.3Z', '#e0f1f9')
    var sky = [[-19, -4], [-19, -35], [-17, -35], [-17, -48], [-15, -48], [-15, -29], [-13, -29], [-13, -23], [-11, -23], [-11, -42], [-9.5, -42], [-9.5, -33], [-8, -33], [-8, -26], [-6.4, -26], [-6.4, -46], [-5, -46], [-5, -52], [-4.2, -52], [-4.2, -60], [-3.4, -60], [-3.4, -52], [-2.6, -52], [-2.6, -46], [-1.2, -46], [-1.2, -28], [0.4, -28], [0.4, -39], [2.4, -39], [2.4, -24], [4, -24], [4, -45], [5.6, -45], [5.6, -31], [7.2, -31], [7.2, -37], [8.8, -37], [8.8, -22], [10.4, -22], [10.4, -41], [12, -41], [12, -30], [14, -30], [14, -18], [16.5, -18], [16.5, -4]]
    for (i = 0; i < sky.length; i++) d += (i ? 'L' : 'M') + sky[i][0] + ' ' + sky[i][1]
    p.flat(d + 'Z', '#303759')
    p.rect(-19, -4, 36, 6.6, '#303759', 0)
    p.line('M-3 -1.3h6M0 -3h3.4', WARM, 1.0, null, 0.8)
    // golden frame: front, bright top face and bronze right side
    p.shape('M-29 2.6V-97H27V2.6H17V-85H-19V2.6Z', GOLD, 2.1)
    p.shape('M-29 -97H27L30 -100H-23Z', GOLD2, 2.1)
    p.shape('M27 -97L30 -100L30 -0.4L27 2.6Z', '#c79a72', 2.1)
    // viewing ribbon across the sky bridge
    p.rect(-16, -94.2, 30, 6.4, '#5b7fae', 1.7)
    p.line('M-10 -94.2V-87.8M-4 -94.2V-87.8M2 -94.2V-87.8M8 -94.2V-87.8', GOLD, 1.1)
    p.flat('M-13.6 -93.4h1.4l-2.2 5h-1.4ZM-7.6 -93.4h1.4l-2.2 5h-1.4ZM-1.6 -93.4h1.4l-2.2 5h-1.4ZM4.4 -93.4h1.4l-2.2 5h-1.4ZM10.4 -93.4h1.4l-2.2 5h-1.4Z', COOL, null, 0.55)
    // cladding grooves and chevron diamonds on both towers
    p.line('M-26.2 -82V-2M-23.4 -82V-2M-20.6 -82V-2M19.4 -82V-2M22 -82V-2M24.6 -82V-2', '#e8b04a', 1.0, null, 0.9)
    p.line('M-29 -68H-19M-29 -51H-19M-29 -34H-19M17 -68H27M17 -51H27M17 -34H27', '#e8b04a', 0.9, null, 0.9)
    d = ''
    for (i = 0; i < 8; i++) {
      var yy = -78 + i * 10
      d += 'M-24 ' + (yy - 3) + 'l2.4 3l-2.4 3l-2.4 -3Z' + 'M22 ' + (yy - 3) + 'l2.4 3l-2.4 3l-2.4 -3Z'
    }
    p.line(d, GOLD2, 1.2, null, 0.95)
    // the frame stands directly on the ground line
    p.blink(-10, -68.6, 0.95, ICE, 3.8, -1.2)
  }

  // ───────────────────────── 未来博物馆 / Museum of the Future ─────────────────────────
  function museum(g) {
    var base = pen(g)
    var p = pen(base.group({ transform: 'translate(0 -5.5)' }))
    // torus body: muted teal front, deep teal lower belly, pale brush highlight
    p.shape('M-27 1.5C-33 -12 -29 -36 -15 -58C-1 -80 17 -96 25 -88C33 -79 32 -49 22 -25C13 -3 -9 8 -27 1.5Z', '#56a3a0', 2.2)
    p.flat('M-25.4 0.8C-9 5 9 -6 19 -26C29 -49 30 -76 24.4 -86C31 -74 30.4 -47 20.8 -24C11.6 -3 -9 7 -25.4 0.8Z', '#4f969c')
    p.line('M-23 -10C-26 -24 -22 -40 -12 -54C-1 -68 11 -81 21 -84', '#a9e4d1', 1.3, null, 0.9)
    // the dark oval void
    p.shape('M-19 -5C-21 -19 -10 -34 3 -41C11 -45 15 -40 13 -30C10 -17 0 -6 -11 -3C-15 -2 -18 -3 -19 -5Z', '#303759', 2.0)
    p.flat('M-16.4 -8.5C-10 -4 2 -8 9 -16.5C9.4 -12 4 -5.4 -3 -3.2C-8 -2 -13 -4 -16.4 -8.5Z', '#50cbad')
    // brushed-steel ribs that carry the calligraphy around the torus
    p.line('M17 -85C6 -74 -4 -60 -11 -44M22 -81C11 -68 0 -50 -8 -34M26 -71C17 -56 6 -38 -2 -23M28 -57C21 -44 12 -29 5 -17M27 -43C22 -33 16 -21 11 -12', '#a9e4d1', 1.35, null, 0.95)
    // glowing window calligraphy: warm strokes breathe slowly, cool strokes answer
    var pg = p.pulse(5.6, -1.1, '.62;1;.62')
    p.line('M18 -84C8 -82 0 -73 -6 -62C-10 -54 -6 -47 -1 -49C2 -51 0 -56 -3 -55M22 -80C14 -76 9 -67 6 -58C4 -51 8 -46 12 -49M24 -60C21 -54 18 -47 15 -40C13 -35 15 -31 18 -34', WARM, 2.3, pg)
    p.line('M23 -88C13 -91 3 -85 -4 -76C-9 -70 -10 -64 -7 -63M26 -71C20 -68 15 -60 12 -52M25 -46C24 -38 22 -30 20 -24C18 -19 21 -15 24 -19', COOL, 2.1, null, 0.95)
    p.line('M-11 -58l2.2 1.8M-12 -50l2.6 .6M25.4 -59h2.6M25.4 -36l1.8 -1M13 -77l2 1.6M1 -86l1.6 1.8', GOLD2, 1.3, null, 0.95)
    // lit entrance reaches the ground (original coords in the shifted group end at +2.1)
    p.shape('M-7 7.6V-6Q-7 -11 -1 -11Q5 -11 5 -6V7.6Z', WARM, 1.8)
    p.line('M-1 7.6V-11M-4 5.5V-8M2 5.5V-8', OUT, 0.9, null, 0.75)
    // low mint shrubs at the foot of the ring
    p.shape('M-27 6.4Q-29 .6 -25 -2.4Q-24 2.2 -25 6.4ZM-25 6.4Q-20 -.4 -16 2.4Q-20 3.6 -23 6.4ZM7.4 5.8Q8.6 1.6 11.4 .4Q13 3.2 12 5.8ZM10.6 5.8Q12.6 3.2 15.6 2.4Q14.6 5 13.2 5.8Z', '#50cbad', 1.1)
    p.blink(-11.5, -50.2, 1.0, '#e0f1f9', 4.2, -1.6)
    p.blink(26.2, -59, 1.0, COOL, 3.8, -0.6)
  }

  // ───────────────────────── 阿联酋购物中心滑雪场 / Ski Dubai ─────────────────────────
  function skiDubai(g) {
    var p = pen(g), i, ww = '', cw = ''
    // swooping glass shell, snow slope inside, ribs following the vault
    p.shape('M-29.5 -27C-28.5 -52 -22 -78 -8 -92C2 -101 15 -96 21 -80C26 -66 29 -46 30 -27Z', '#6f9ec8', 2.2)
    p.flat('M21.6 -74C24.5 -64 27.4 -46 28.4 -29H24.4C23.6 -46 22 -60 19 -70Z', COOL, null, 0.28)
    p.line('M-22 -28C-20 -54 -15 -76 -5 -91M-14 -28C-12 -56 -8 -78 1 -96M-6 -28C-3 -54 1 -77 8 -92M3 -28C6 -50 10 -72 15 -87M12 -28C15 -46 18 -64 22 -77M21 -28C23 -41 25 -53 27 -63', '#a9d8ee', 1.25, null, 0.9)
    p.shape('M-12 -89C-2 -101 10 -101 18 -91C10 -97 0 -96 -8 -86Z', SNOW, 1.5)
    p.shape('M-20.5 -59C-12 -72 -4 -82 3 -86C8 -77 13 -63 18.5 -48C12 -38 4 -31 -4 -28L-26.5 -28Z', SNOW, 1.9)
    p.flat('M3 -86C8 -77 13 -63 18.5 -48C12 -38 4 -31 -4 -28L3.5 -28C10 -34 14 -40 15.5 -47C11 -60 7 -74 3 -86Z', SNOW2)
    p.line('M-17 -57C-10 -67 -3 -75 2 -79C4 -72 4 -64 2 -56C0 -48 -5 -42 -12 -34M-13 -58C-7 -66 -1 -72 3 -76M-2 -70C1 -62 0 -54 -3 -46C-6 -39 -9 -34 -13 -31M6 -72C8 -65 8 -59 7 -52', '#6f9ec8', 1.15, null, 0.95)
    // tiny skier and skis
    p.line('M-3 -58L-1 -55L-2.4 -51L-7 -46.6M-2.4 -51L1.8 -46.4M-1 -55.5L3 -52.5', OUT, 1.6)
    p.circle(-3.2, -59.6, 1.3, WARM)
    p.line('M-9.4 -46.4L-5.4 -47M0.2 -46.2L3.4 -46.4', '#303759', 1.1)
    // ski lift cable and two warm cabins
    p.line('M-25.4 -73.4L11.6 -64.6', GOLD, 1.0)
    p.circle(-16, -70.2, 1.6, WARM)
    p.circle(-3.2, -67.1, 1.6, GOLD2)
    // mall podium below the slope
    p.box(-30, 27, -28, 2, 3, 2.6, '#303759', '#303759', '#5b7fae', 2.1)
    p.flat('M-27.5 -21.5H25.5V-5.2H-27.5Z', '#303759')
    for (i = 0; i < 5; i++) {
      if (i === 2) cw += p.rp(-26.2 + i * 9.7, -19.8, 8.1, 13.4)
      else ww += p.rp(-26.2 + i * 9.7, -19.8, 8.1, 13.4)
    }
    p.flat(ww, WARM)
    p.flat(cw, COOL)
    p.line('M-22.15 -19.8V-6.4M-12.45 -19.8V-6.4M-2.75 -19.8V-6.4M6.95 -19.8V-6.4M16.65 -19.8V-6.4M-27.2 -13H25.2', OUT, 0.85, null, 0.85)
    p.line('M-28 -22.4H25.6', GOLD, 1.4)
    p.blink(-8, -76, 1.2, SNOW, 3.6, -0.8)
    p.blink(6.6, -57, 1.05, ICE, 4.4, -1.9)
  }

  // ───────────────────────── 迪拜码头 / Dubai Marina ─────────────────────────
  function dubaiMarina(g) {
    var p = pen(g), r, c, x, y, ww = '', cw = ''
    // far right bronze hotel
    p.box(21.5, 27.5, -62, 0.2, 2.4, 1.9, '#c79a72', '#8f6b58', '#c79a72', 1.9)
    for (r = 0; r < 10; r++) for (c = 0; c < 3; c++) {
      if ((r * 3 + c * 5 + 1) % 4 === 0) continue
      x = 22.3 + c * 1.9; y = -57 + r * 5.4
      if ((r + c) % 3 === 0) cw += p.rp(x, y, 1.15, 2.3); else ww += p.rp(x, y, 1.15, 2.3)
    }
    // purple-blue tower with lit crown and antenna
    p.box(10.5, 20.5, -86, 0.2, 2.5, 2.0, '#8075b3', '#303759', '#9279bb', 1.9)
    p.rect(13.8, -92.5, 4.6, 6.5, '#8075b3', 1.6)
    p.line('M16.1 -92.5V-99.4', GOLD, 1.5)
    for (r = 0; r < 14; r++) for (c = 0; c < 4; c++) {
      if ((r * 5 + c * 3 + 2) % 7 === 0) continue
      x = 12.0 + c * 1.95; y = -82 + r * 5.4
      if ((r + c * 2) % 4 === 0) ww += p.rp(x, y, 1.15, 2.3); else cw += p.rp(x, y, 1.15, 2.3)
    }
    // left teal tower
    p.box(-26.5, -17.5, -66, 0.2, 2.5, 2.0, '#4f969c', '#303759', '#4f969c', 1.9)
    for (r = 0; r < 10; r++) for (c = 0; c < 3; c++) {
      if ((r * 3 + c * 4) % 5 === 0) continue
      x = -25.3 + c * 2.55; y = -62 + r * 5.8
      if ((r + c) % 3 === 0) cw += p.rp(x, y, 1.2, 2.4); else ww += p.rp(x, y, 1.2, 2.4)
    }
    // tall blue glass tower and slender mast
    p.box(-17, -5.5, -88, 0.2, 2.6, 2.1, '#4278af', '#5b7fae', '#6f9ec8', 1.9)
    p.line('M-11.2 -90V-99.2', COOL, 1.4)
    for (r = 0; r < 14; r++) for (c = 0; c < 4; c++) {
      if ((r * 5 + c * 3 + 1) % 6 === 0) continue
      x = -15.6 + c * 2.45; y = -86 + r * 5.6
      if ((r + c) % 5 === 2) ww += p.rp(x, y, 1.3, 2.4); else cw += p.rp(x, y, 1.3, 2.4)
    }
    // Cayan-style twisting tower: three faces plus helical ribbons
    p.box(-4.6, 7.6, -16.5, 0.2, 2.5, 1.9, '#5b7fae', '#303759', '#6f9ec8', 1.9)
    p.shape('M-4.6 -16.5L-2.7 -98H9.1L7.6 -16.5Z', '#6f9ec8', 1.9)
    p.shape('M-2.7 -98H9.1L11.3 -100.2H-0.5Z', '#77c5ea', 1.9)
    p.shape('M9.1 -98L11.3 -100.2L10 -16.5H7.6Z', '#303759', 1.9)
    p.line('M-4.3 -21Q1 -29 7.8 -34M-4.1 -36Q1.4 -44 7.9 -49M-3.9 -51Q1.8 -59 8 -64M-3.7 -66Q2.1 -74 8.2 -79M-3.5 -81Q2.4 -89 8.4 -93', TEAL_L, 2.0, null, 0.75)
    var cxw = [-2.8, -0.6, 1.6, 3.8, 6.0]
    for (r = 0; r < 13; r++) for (c = 0; c < 5; c++) {
      if ((r * 3 + c * 5 + 4) % 6 === 0) continue
      x = cxw[c]; y = -93.5 + r * 6.1
      if ((r + c) % 4 === 0) ww += p.rp(x, y, 1.05, 2.2); else cw += p.rp(x, y, 1.05, 2.2)
    }
    p.flat(cw, COOL)
    p.flat(ww, WARM)
    // the tower cluster stands directly on the ground (no basin, quay or boats)
    p.blink(16.1, -100.3, 1.05, COOL, 4.0, -0.7)
    p.blink(-11.2, -100.0, 1.05, GOLD2, 4.4, -1.9)
  }

  // ───────────────────────── 迪拜市中心 / Downtown Dubai ─────────────────────────
  function downtown(g) {
    var p = pen(g), r, c, x, y, ww = '', cw = ''
    // bronze hotel with gold pyramid crown (left)
    p.box(-27, -17, -44, 0.6, 2.6, 2.0, '#c79a72', '#8f6b58', '#c79a72', 1.9)
    p.shape('M-27.6 -44L-22 -54.5L-16.4 -44Z', GOLD, 1.8)
    for (r = 0; r < 7; r++) for (c = 0; c < 3; c++) {
      if ((r * 3 + c * 5) % 7 === 0) continue
      x = -25.6 + c * 2.6; y = -40 + r * 5.2
      if ((r + c) % 4 === 1) cw += p.rp(x, y, 1.4, 2.3); else ww += p.rp(x, y, 1.4, 2.3)
    }
    // teal glass slab (right)
    p.box(15, 25, -46, 0.6, 3, 2.2, '#4f969c', '#303759', '#4f969c', 1.9)
    p.line('M20 -48.2V-55.6', GOLD, 1.4)
    for (r = 0; r < 8; r++) for (c = 0; c < 3; c++) {
      if ((r * 3 + c * 5 + 2) % 6 === 0) continue
      x = 16.3 + c * 2.8; y = -42 + r * 5.2
      if ((r + c) % 6 === 0) ww += p.rp(x, y, 1.5, 2.3); else cw += p.rp(x, y, 1.5, 2.3)
    }
    // blue glass office
    p.box(-18, -8, -66, 0.6, 2.8, 2.2, '#4278af', '#5b7fae', '#6f9ec8', 1.9)
    p.line('M-13 -68.2V-75.6', COOL, 1.4)
    for (r = 0; r < 12; r++) for (c = 0; c < 3; c++) {
      if ((r * 5 + c * 3 + 1) % 6 === 0) continue
      x = -16.6 + c * 2.5; y = -62 + r * 5
      if ((r + c) % 5 === 2) ww += p.rp(x, y, 1.4, 2.3); else cw += p.rp(x, y, 1.4, 2.3)
    }
    // violet tower with gold lantern roof
    p.box(6.8, 15.8, -58, 0.6, 2.6, 2.0, '#8075b3', '#303759', '#9279bb', 1.9)
    p.rect(9.2, -64.5, 4.4, 6.5, GOLD, 1.6)
    for (r = 0; r < 9; r++) for (c = 0; c < 3; c++) {
      if ((r * 3 + c * 4 + 1) % 7 === 0) continue
      x = 8.2 + c * 2.4; y = -54 + r * 5.2
      if ((r * 2 + c) % 4 === 0) ww += p.rp(x, y, 1.4, 2.3); else cw += p.rp(x, y, 1.4, 2.3)
    }
    // hero needle tower: three stepped cool blocks and a pale spire
    p.box(-6.5, 6, -60, 0.6, 2.6, 2.0, '#5b7fae', '#303759', '#6f9ec8', 1.9)
    p.box(-4.2, 3.8, -82, -60, 2.2, 1.7, '#4278af', '#5b7fae', '#a9d8ee', 1.8)
    p.box(-2.2, 2.2, -92, -82, 1.8, 1.4, '#6f9ec8', '#6f9ec8', '#a9d8ee', 1.7)
    p.shape('M-1.2 -92L0 -99.2L1.2 -92Z', ICE, 1.3)
    for (r = 0; r < 9; r++) for (c = 0; c < 4; c++) {
      if ((r + c * 3) % 6 === 0) continue
      x = -4.6 + c * 2.8; y = -56 + r * 5.4
      if ((r + c) % 5 === 1) cw += p.rp(x, y, 1.3, 2.3); else ww += p.rp(x, y, 1.3, 2.3)
    }
    for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) cw += p.rp(-3.2 + c * 2.5, -80 + r * 6, 1.2, 2.2)
    cw += p.rp(-0.7, -90.4, 1.4, 2.2)
    p.flat(cw, COOL)
    p.flat(ww, WARM)
    // towers end on the ground line beneath the skyline cluster
    p.blink(0, -98.2, 1.1, ICE, 3.8, -0.5)
    p.blink(20, -56.6, 1.05, WARM, 4.6, -1.8)
    p.blink(-22, -55.2, 1.05, COOL, 4.2, -2.6)
  }

  // ───────────────────────── 谢赫扎耶德路 / Sheikh Zayed Road ─────────────────────────
  function sheikhZayed(g) {
    var p = pen(g), r, c, x, y, ww = '', cw = ''
    // distant tower cluster at the vanishing point
    p.shape('M-6.8 -40V-62L-5 -66V-62L-4 -74L-2.6 -62V-58L-1.2 -66V-40ZM1.2 -40V-60L2.4 -66L4 -58V-64L5.6 -60V-40Z', '#5b7fae', 1.4)
    // left outer teal tower
    p.box(-29, -18.5, -80, 1.2, 2.4, 2.0, '#5b7fae', '#303759', '#6f9ec8', 1.9)
    for (r = 0; r < 13; r++) for (c = 0; c < 4; c++) {
      if ((r * 5 + c * 3 + 3) % 6 === 0) continue
      x = -27.4 + c * 2.5; y = -75 + r * 5.6
      if ((r + c) % 4 === 0) ww += p.rp(x, y, 1.4, 2.4); else cw += p.rp(x, y, 1.4, 2.4)
    }
    // left inner violet tower
    p.box(-18, -8, -96, 1.2, 2.5, 2.0, '#8075b3', '#303759', '#9279bb', 1.9)
    p.line('M-13 -98V-101', GOLD, 1.5)
    for (r = 0; r < 15; r++) for (c = 0; c < 4; c++) {
      if ((r * 3 + c * 5 + 1) % 7 === 0) continue
      x = -16.4 + c * 2.4; y = -91 + r * 5.7
      if ((r + c) % 4 === 1) ww += p.rp(x, y, 1.35, 2.4); else cw += p.rp(x, y, 1.35, 2.4)
    }
    // right inner blue glass tower
    p.box(8, 18, -92, 1.2, 2.5, 2.0, '#4278af', '#5b7fae', '#6f9ec8', 1.9)
    p.line('M13 -94V-98.2', COOL, 1.4)
    for (r = 0; r < 14; r++) for (c = 0; c < 4; c++) {
      if ((r * 5 + c * 3 + 4) % 6 === 0) continue
      x = 9.5 + c * 2.45; y = -87 + r * 5.7
      if ((r + c * 2) % 5 === 0) ww += p.rp(x, y, 1.35, 2.4); else cw += p.rp(x, y, 1.35, 2.4)
    }
    // right outer bronze hotel
    p.box(17.5, 27.5, -74, 1.2, 2.4, 2.0, '#c79a72', '#8f6b58', '#c79a72', 1.9)
    for (r = 0; r < 12; r++) for (c = 0; c < 3; c++) {
      if ((r * 3 + c * 5 + 2) % 5 === 0) continue
      x = 19.2 + c * 2.7; y = -69 + r * 5.6
      if ((r + c) % 4 === 3) cw += p.rp(x, y, 1.5, 2.4); else ww += p.rp(x, y, 1.5, 2.4)
    }
    p.flat(cw, COOL)
    p.flat(ww, WARM)
    // eight-lane highway in one-point perspective
    p.shape('M-28.5 4.2L-2.4 -42H2.4L28.5 4.2Z', '#303759', 2.1)
    p.line('M-18.5 4.1L-1.7 -41M-9.5 4.1L-1 -41M9.5 4.1L1 -41M18.5 4.1L1.7 -41', '#a9d8ee', 0.8, null, 0.5)
    p.line('M-26.6 3.2L-2.2 -41M26.6 3.2L2.2 -41M-0.7 4.2L-0.15 -42M0.7 4.2L0.15 -42', GOLD, 1.1)
    // flowing light trails: cool headlights on the left, warm tail-lights on the right
    p.line('M-24 3.2C-17 -6 -10 -22 -4 -36M-19.5 3.4C-13.4 -8 -8 -22 -3.1 -34M-14 3C-9.5 -8 -5.6 -20 -2 -31', COOL, 1.55, null, 0.95)
    p.line('M24 3.2C17 -6 10 -22 4 -36M19.5 3.4C13.4 -8 8 -22 3.1 -34M14 3C9.5 -8 5.6 -20 2 -31M9.5 2.6C6 -8 3.8 -18 1.6 -27', GOLD, 1.55, null, 0.95)
    var m1 = p.circle(-24, 3.2, 1.45, ICE)
    p.node('animateMotion', { path: 'M-24 3.2C-17 -6 -10 -22 -4 -36', dur: '5.6s', begin: '-1.2s', repeatCount: 'indefinite' }, m1)
    var m2 = p.circle(24, 3.2, 1.45, GOLD2)
    p.node('animateMotion', { path: 'M24 3.2C17 -6 10 -22 4 -36', dur: '6.4s', begin: '-3.1s', repeatCount: 'indefinite' }, m2)
    var m3 = p.circle(14, 3, 1.35, WARM)
    p.node('animateMotion', { path: 'M14 3C9.5 -8 5.6 -20 2 -31', dur: '5.2s', begin: '-2.4s', repeatCount: 'indefinite' }, m3)
    p.blink(-13, -100.1, 1.05, GOLD2, 4.2, -0.6)
    p.blink(13, -97.2, 1.0, ICE, 3.8, -1.7)
  }

  // ───────────────────────── 阿联酋双子塔 / Emirates Towers ─────────────────────────
  function emiratesTowers(g) {
    var p = pen(g), r, c, x, y, ww = '', cw = '', d = ''
    // taller office tower: pale glass-blue front, muted blue flank, angled silver roof
    p.shape('M-24 1.6L-21 -88L-5 -100.5L-5 1.6Z', '#77c5ea', 2.0)
    p.shape('M-5 1.6V-100.5L-1.2 -97.5V1.6Z', '#4278af', 1.8)
    // shorter hotel tower with the mirrored roof angle
    p.shape('M3.5 1.6L5.5 -86L19 -93L21 1.6Z', '#6f9ec8', 2.0)
    p.shape('M21 1.6V-93L22.6 -90L25 1.6Z', '#4278af', 1.8)
    // white floor ribs follow the sloping outer edges; vertical mullions on both faces
    for (y = -15; y >= -84; y -= 6) {
      x = -24 + (1.6 - y) * (3 / 89.6)
      d += 'M' + (x + 0.6).toFixed(2) + ' ' + y + 'H-5.4'
    }
    d += 'M-13 -88.5L-6 -97M-15 -9V-89M-9.5 -9V-94'
    for (y = -17; y >= -83.5; y -= 5.8) {
      var xa = 3.5 + (1.6 - y) * (2 / 87.6), xb = 21 - (1.6 - y) * (2 / 94.6)
      d += 'M' + (xa + 0.6).toFixed(2) + ' ' + y + 'H' + (xb - 0.5).toFixed(2)
    }
    d += 'M8.2 -88.4L16.8 -92.3M9 -9V-84M15 -9V-86.5'
    p.line(d, '#eef7ff', 1.15, null, 0.95)
    // lit panes: warm on lower floors, cool higher up, gathered into two compound fills
    for (r = 0; r < 9; r++) {
      y = -84 + r * 8.6
      x = -24 + (1.6 - y) * (3 / 89.6) + 2.8
      for (c = 0; c < 4; c++) {
        if ((r * 3 + c * 5) % 8 === 0) continue
        if (r < 4 ? (r + c) % 3 === 1 : (r + c) % 4 === 2) cw += p.rp((x + c * 3.45).toFixed(1), y, 1.7, 2.6)
        else ww += p.rp((x + c * 3.45).toFixed(1), y, 1.7, 2.6)
      }
    }
    for (r = 0; r < 9; r++) {
      y = -82 + r * 8.2
      x = 3.5 + (1.6 - y) * (2 / 87.6) + 2.5
      for (c = 0; c < 4; c++) {
        if ((r * 3 + c * 5 + 2) % 7 === 0) continue
        if (r < 4 ? (r + c) % 3 === 2 : (r + c * 2) % 4 === 0) ww += p.rp((x + c * 3.1).toFixed(1), y, 1.6, 2.6)
        else cw += p.rp((x + c * 3.1).toFixed(1), y, 1.6, 2.6)
      }
    }
    p.flat(cw, COOL)
    p.flat(ww, WARM)
    // silver roof light and warm entrances that land directly on the ground line
    p.line('M-21 -88L-5 -100.5M5.5 -86L19 -93', '#eef7ff', 1.6)
    p.shape('M-20.4 1.6V-4.6Q-20.4 -8.4 -17.2 -8.4Q-14 -8.4 -14 -4.6V1.6ZM5.2 1.6V-4.6Q5.2 -8.4 8.4 -8.4Q11.6 -8.4 11.6 -4.6V1.6Z', WARM, 1.2)
    // two low mint shrubs at the foot of the towers
    p.shape('M-28 1.8Q-28 -2.4 -25 -3.8Q-22.4 -1 -23.2 1.8ZM22.4 1.8Q22.8 -2.4 25 -3.8Q27.6 -1 26.8 1.8Z', '#50cbad', 1.1)
    p.line('M-4.4 -100.5V-102M19.3 -93V-97.2', GOLD, 1.4)
    p.blink(-4.4, -101.45, 1.0, '#e0f1f9', 3.8, -0.5)
    p.blink(19.3, -96.6, 0.95, GOLD2, 4.4, -1.9)
  }

  // ───────────────────────── 迪拜世界贸易中心 / Dubai World Trade Centre ─────────────────────────
  function wtc(g) {
    var p = pen(g), r, c, x, y, d = '', ww = '', cw = ''
    // fluted stone shaft with five tall blue glass slots and a shaded right flank
    p.shape('M-14 1.6V-82H12V1.6Z', STONE, 2.0)
    p.shape('M12 1.6V-82L17 -85.8V-1.6Z', '#a98f78', 1.8)
    d = ''
    for (c = 0; c < 5; c++) d += p.rp(-12.7 + c * 4.9, -79.5, 3.6, 57.5)
    p.flat(d, '#4278af')
    for (r = 0; r < 10; r++) for (c = 0; c < 5; c++) {
      if ((r * 3 + c * 5 + 2) % 5 === 0) continue
      x = -12.05 + c * 4.9; y = -77.6 + r * 5.15
      if ((r + c) % 3 === 1) cw += p.rp(x, y, 2.3, 2.4); else ww += p.rp(x, y, 2.3, 2.4)
    }
    p.flat(cw, COOL)
    p.flat(ww, WARM)
    p.line('M-13.3 -80V-23M-8.45 -80V-23M-3.55 -80V-23M1.35 -80V-23M6.25 -80V-23M11.1 -80V-23', GOLD2, 0.9, null, 0.9)
    // four warm arches at street level, drawn straight onto the stone shaft
    d = ''
    var ax = [-10.2, -3.5, 3.2, 9.4]
    for (c = 0; c < ax.length; c++) {
      x = ax[c]
      d += 'M' + (x - 2.6) + ' 1.6V-5Q' + (x - 2.6) + ' -10.2 ' + x + ' -10.2Q' + (x + 2.6) + ' -10.2 ' + (x + 2.6) + ' -5V1.6Z'
    }
    p.shape(d, WARM, 1.1)
    // two ceremonial pennants fixed to the cornice shoulders
    p.line('M-16.5 -84V-96M16.5 -84V-94.4', OUT, 1.3)
    p.shape('M-22.1 -96H-16.5V-92.4H-22.1Z', GOLD, 1.1)
    p.shape('M16.5 -94.4H22.1V-90.8H16.5Z', '#e78c98', 1.1)
    // golden cornice, glass drum, gold roof disc, lantern and pale-gold cap
    p.rect(-17, -85.6, 34, 3.8, GOLD, 1.8)
    p.rect(-13.5, -91.2, 27, 6.2, '#6f9ec8', 1.8)
    d = ''
    for (c = 0; c < 5; c++) d += p.rp(-11.2 + c * 5.2, -88.8, 3.1, 2.8)
    p.flat(d, WARM)
    p.shape('M-16 -92.5a16 3.4 0 1 0 32 0a16 3.4 0 1 0 -32 0Z', GOLD, 1.8)
    p.rect(-4.6, -99.4, 9.2, 5.4, '#5b7fae', 1.6)
    p.shape('M-5.6 -99.2Q0 -103.6 5.6 -99.2Z', GOLD2, 1.6)
    p.blink(0, -99.8, 1.05, '#e0f1f9', 3.8, -0.5)
    p.blink(-16.5, -96.9, 0.95, GOLD2, 4.4, -1.4)
  }

  // ───────────────────────── 迪拜国际金融中心 / DIFC — The Gate ─────────────────────────
  function difc(g) {
    var p = pen(g), r, c, x, y, d = '', ww = '', cw = ''
    // recessed glass atrium seen through the portal
    p.rect(-10, -42, 19, 44, '#303759', 0)
    p.line('M-10 -34H9M-10 -26H9M-10 -20H9M-4.5 -42V-14.6M4.5 -42V-14.6', '#6f9ec8', 0.9, null, 0.55)
    p.shape('M-7 2V-9Q-7 -14.6 0 -14.6Q7 -14.6 7 -9V2Z', WARM, 1.6)
    p.line('M0 -14.6V2M-3.4 -11V2M3.4 -11V2', OUT, 0.9, null, 0.8)
    // silver-blue roof face and dark right cheek
    p.shape('M-29 -78L-22 -86H20L27 -78H30.6L23.6 -89H-18.4L-25.4 -81Z', '#77c5ea', 2.0)
    p.shape('M27 -78L30.6 -81V-1L27 2Z', '#303759', 1.9)
    p.shape('M-29 2V-78L-22 -86H20L27 -78V2H9V-42H-10V2Z', '#5b7fae', 2.1)
    // lit curtain-wall cells: legs and the top bridge
    var lx = [-26.8, -23.9, -21, -18.1, -15.2, -12.3], rx = [11.2, 14, 16.8, 19.6, 22.4, 25.2], rows = [-34.5, -27.5, -20.5, -13.5, -6.5]
    for (r = 0; r < 5; r++) for (c = 0; c < 6; c++) {
      x = lx[c] - 0.8; y = rows[r]
      var k = (r * 3 + c * 5) % 7
      if (k !== 0) { if (k === 2 || k === 5) cw += p.rp(x, y, 1.6, 1.9); else ww += p.rp(x, y, 1.6, 1.9) }
      x = rx[c] - 0.8
      k = (r * 5 + c * 3 + 2) % 7
      if (k !== 0) { if (k === 2 || k === 5) cw += p.rp(x, y, 1.6, 1.9); else ww += p.rp(x, y, 1.6, 1.9) }
    }
    var trows = [-69.8, -61.8, -53.8]
    for (r = 0; r < 3; r++) for (c = 0; c < 11; c++) {
      if ((r * 3 + c * 5 + 1) % 4 === 0) continue
      x = -26 + c * 5; y = trows[r]
      if ((r + c) % 5 === 2) ww += p.rp(x, y, 2.0, 2.2); else cw += p.rp(x, y, 2.0, 2.2)
    }
    p.flat(cw, COOL)
    p.flat(ww, WARM)
    // horizontal silver sunshades on legs and bridge
    d = ''
    var fy = [-36, -29, -22, -15, -8, -1]
    for (c = 0; c < fy.length; c++) d += 'M-28.4 ' + fy[c] + 'H-10.8M9.8 ' + fy[c] + 'H26.4'
    d += 'M-28.4 -72H26.4M-28.4 -64H26.4M-28.4 -56H26.4M-28.4 -48H26.4'
    p.line(d, '#e0f1f9', 1.15, null, 0.92)
    // slender vertical mullions on the bridge
    d = ''
    var mx = [-17, -11, -5, 1, 7, 13, 19, 23]
    for (c = 0; c < mx.length; c++) d += 'M' + mx[c] + ' ' + (c === mx.length - 1 ? -81.4 : -84) + 'V-43.4'
    p.line(d, '#e0f1f9', 0.9, null, 0.75)
    // roof crown light and two corner lamps
    p.line('M0 -89V-91.4', GOLD, 1.5)
    p.blink(0, -91.6, 1.1, GOLD2, 4.4, -0.8)
    p.blink(-16, -85, 1.0, COOL, 4.0, -2.2)
    // palms in front of each leg
    p.shape('M-25.6 2.2Q-26.4 -3 -24.8 -8.2L-23.6 -8.3Q-24.6 -3 -23.8 2.2Z', '#e8b04a', 1.2)
    p.shape('M-24.5 -8.4Q-28 -12.9 -31 -10.4Q-27.5 -9.9 -25 -7.4ZM-24.5 -8.4Q-23 -14.4 -19.5 -14.4Q-22.5 -11.9 -24 -8.4ZM-24.5 -8.4Q-20 -9.9 -17.5 -6.9Q-21 -8.4 -25 -6.9ZM-24.5 -8.4Q-28 -8.4 -30 -4.9Q-27 -6.9 -24.5 -6.9Z', TEAL3, 1.1)
    p.shape('M25.6 2.2Q26.4 -3 24.8 -8.2L23.6 -8.3Q24.6 -3 23.8 2.2Z', '#e8b04a', 1.2)
    p.shape('M24.5 -8.4Q28 -12.9 31 -10.4Q27.5 -9.9 25 -7.4ZM24.5 -8.4Q23 -14.4 19.5 -14.4Q22.5 -11.9 24 -8.4ZM24.5 -8.4Q20 -9.9 17.5 -6.9Q21 -8.4 25 -6.9ZM24.5 -8.4Q28 -8.4 30 -4.9Q27 -6.9 24.5 -6.9Z', TEAL3, 1.1)
  }

  // ───────────────────────── 朱美拉海滩酒店 / Jumeirah Beach Hotel ─────────────────────────
  function jumeirahBeach(g) {
    var p = pen(g), r, c, x, y, d = '', ww = '', cw = ''
    // white breaking-wave shell with dark blue glass under each balcony
    p.shape('M-26 2C-28 -22 -25 -52 -17 -72C-11 -88 -2 -99 10 -100C15 -100 18 -96 16 -90C13 -82 16 -70 18 -58C21 -42 17 -26 22 -10C23 -5 25 -1 26 2Z', IVORY, 2.2)
    p.shape('M-20 1C-22 -22 -20 -50 -12 -68C-7 -82 1 -92 9 -94C8 -84 9 -68 12 -54C15 -38 12 -24 16 -8L17 1Z', '#4278af', 1.8)
    p.flat('M-14 -12C-15 -30 -13 -50 -7 -66C-3 -77 2 -85 7 -89C2 -80 -3 -68 -6 -55C-9 -40 -10 -25 -9 -12Z', '#77c5ea')
    // curved ivory balcony bands
    d = 'M-4 -84Q2 -85 7.4 -82M-7.6 -76Q1 -77 8.4 -74M-11 -68Q0 -69 9.8 -66M-13.4 -60Q-1 -61 11.4 -58.4M-15 -52Q-2 -53 12.8 -50.6M-16 -44Q-2.4 -45 14.2 -42.8M-17 -36Q-2.6 -37 15.2 -35M-17.6 -28Q-3 -29 15.8 -27.2M-18 -20Q-3.4 -21 15 -19.3M-18.6 -12Q-4 -13 15.6 -11.2M-19 -5Q-4 -6 16.6 -4.4'
    p.line(d, IVORY, 1.65, null, 0.98)
    // warm balcony windows between the bands, some cool
    var rows = [[-74, -5.2, 4], [-66, -8.2, 6], [-58, -10.6, 7], [-50, -12.4, 8], [-42, -13.2, 8], [-34, -14, 9], [-26, -14.6, 9], [-18, -15, 9], [-10, -15.4, 9]]
    for (r = 0; r < rows.length; r++) {
      y = rows[r][0]
      for (c = 0; c < rows[r][2]; c++) {
        if ((r * 3 + c * 5 + 2) % 6 === 0) continue
        x = rows[r][1] + c * 3.2
        if ((r + c * 2) % 5 === 0) cw += p.rp(x.toFixed(1), y, 1.45, 2.1)
        else ww += p.rp(x.toFixed(1), y, 2.1 - 0.45, 2.1)
      }
    }
    p.flat(cw, COOL)
    p.flat(ww, WARM)
    // golden rim-light along the crest
    p.line('M-17 -72C-11 -88 -2 -98.4 10 -99.4C14 -99.4 16.5 -96.4 15.8 -91.8', GOLD2, 1.3, null, 0.9)
    // the wave-shaped hotel stands directly on the ground
    // a young palm and a low bush planted at the foot of the wave
    p.shape('M-25.4 2.4Q-26.2 -2.8 -24.6 -8L-23.4 -8.1Q-24.4 -2.8 -23.6 2.4Z', '#c79a72', 1.2)
    p.shape('M-24.6 -8.2Q-28.1 -12.7 -30.2 -10.2Q-27.2 -9.7 -25.1 -7.2ZM-24.6 -8.2Q-23.1 -14.2 -19.6 -14.2Q-22.6 -11.7 -24.1 -8.2ZM-24.6 -8.2Q-20.1 -9.7 -17.6 -6.7Q-21.1 -8.2 -25.1 -6.7ZM-24.6 -8.2Q-28.1 -8.2 -30.2 -4.7Q-27.1 -6.7 -24.6 -6.7Z', '#50cbad', 1.1)
    p.shape('M21.6 2.2Q21.8 -2.2 24.8 -3.4Q27 -1 26.2 2.2Z', '#56a3a0', 1.1)
    p.blink(10.6, -101, 1.2, GOLD2, 4.2, -0.7)
    p.blink(-16.8, -10.2, 1.05, WARM, 4.6, -1.6)
    p.blink(14.2, -30.2, 1.0, ICE, 4.2, -2.5)
  }

  // ───────────────────────── 迪拜眼 · 蓝水岛 / Ain Dubai · Bluewaters ─────────────────────────
  function ainDubai(g) {
    var p = pen(g), k, ww = '', a, a2
    // low pavilions beside the wheel, planted on the ground
    p.box(-28, -15, -6, 1.6, 2, 1.6, '#5b7fae', '#303759', '#6f9ec8', 1.6)
    p.box(15, 28, -8, 1.6, 2, 1.6, '#5b7fae', '#303759', '#6f9ec8', 1.6)
    for (k = 0; k < 4; k++) ww += p.rp(-26.3 + k * 2.7, -4.2, 1.6, 1.4) + p.rp(-26.3 + k * 2.7, -0.8, 1.6, 1.4) + p.rp(17 + k * 2.7, -6.2, 1.6, 1.4) + p.rp(17 + k * 2.7, -2.8, 1.6, 1.4)
    p.flat(ww, WARM)
    // white A-frame support legs
    p.line('M0 -64.5L-10 2.2M0 -64.5L10 2.2', OUT, 5.2)
    p.line('M0 -64.5L-10 2.2M0 -64.5L10 2.2', '#e0f1f9', 2.8)
    // observation wheel, one slow rotation (96 s per turn)
    var wheel = p.group({})
    p.node('animateTransform', { attributeName: 'transform', type: 'rotate', from: '0 0 -64.5', to: '360 0 -64.5', dur: '96s', repeatCount: 'indefinite' }, wheel)
    var cy = -64.5, R = 28.5, sd = ''
    for (k = 0; k < 16; k++) {
      a = k * Math.PI / 8
      sd += 'M0 -64.5L' + (Math.cos(a) * R).toFixed(2) + ' ' + (cy + Math.sin(a) * R).toFixed(2)
    }
    p.line(sd, COOL, 0.9, wheel, 0.72)
    p.node('circle', { cx: 0, cy: cy, r: R, fill: 'none', stroke: OUT, 'stroke-width': 4.4 }, wheel)
    p.node('circle', { cx: 0, cy: cy, r: R, fill: 'none', stroke: GOLD, 'stroke-width': 1.8 }, wheel)
    p.node('circle', { cx: 0, cy: cy, r: 17, fill: 'none', stroke: '#77c5ea', 'stroke-width': 1.0, opacity: 0.7 }, wheel)
    var pods = [WARM, IVORY, '#77c5ea', GOLD2]
    for (k = 0; k < 16; k++) {
      a2 = k * Math.PI / 8 - Math.PI / 2 + Math.PI / 16
      p.node('circle', { cx: (Math.cos(a2) * R).toFixed(2), cy: (cy + Math.sin(a2) * R).toFixed(2), r: 2.35, fill: pods[k % 4], stroke: OUT, 'stroke-width': 0.95 }, wheel)
    }
    // gold hub on top of the rotating frame
    p.node('circle', { cx: 0, cy: cy, r: 5, fill: GOLD, stroke: OUT, 'stroke-width': 1.8 })
    p.circle(0, cy, 2.0, GOLD2)
    p.blink(0, -94.1, 1.2, ICE, 3.8, -0.4)
    p.blink(-20.6, 0.7, 1.05, WARM, 4.6, -1.4)
    p.blink(20.6, -1.8, 1.05, GOLD2, 4.2, -2.3)
  }

  // ───────────────────────── 迪拜歌剧院 / Dubai Opera ─────────────────────────
  function opera(g) {
    var base = pen(g)
    var p = pen(base.group({ transform: 'translate(-2.2 1.4) scale(1.08)' }))
    // blue glass foyer standing directly on the ground line (local y = 0)
    p.shape('M-23 0C-21 -13 -12 -24 1 -32C9 -37 16 -40 22 -41L17 -12L13 0Z', '#6f9ec8', 2.0)
    // warm lancet lights and pale cool mullions across the glass
    p.line('M-20 0L-13 -16M-13 0L-6 -22M-6 0L1 -27M2 0L8 -31M9 0L14 -34', WARM, 2.4, null, 0.95)
    p.line('M-22 0L-16 -13M-16.5 0L-9.5 -19M-9.5 0L-2.5 -25M-2 0L4.5 -29M5 0L11 -33M11.5 -2L17 -36', '#e0f1f9', 0.9, null, 0.85)
    p.line('M-17 -8C-12 -17 -4 -24 6 -29M-12 -6C-8 -12 -2 -17 5 -21', '#77c5ea', 0.9, null, 0.8)
    // short gold reflection marks in the glazing
    p.line('M-17 -5v3M-10 -14v3M3 -18v3M9 -22v3', GOLD2, 1.2, null, 0.95)
    // three warm doorways at ground level
    p.shape('M-21 0V-5Q-21 -8 -18 -8Q-15 -8 -15 -5V0ZM-9 0V-5Q-9 -8 -6 -8Q-3 -8 -3 -5V0ZM3 0V-5Q3 -8 6 -8Q9 -8 9 -5V0Z', WARM, 1.2)
    // ivory dhow roof sweeping up to the prow, with a pale gold rim light
    p.shape('M-25.5 -2.5C-23.5 -19.5 -14 -35.5 2 -45.5C14 -52.5 26.4 -51.5 30.2 -38.5C26.4 -42.5 23 -41.5 20 -38.5C12 -30.5 3 -18.5 -7 -0.5L-12 0.5Z', IVORY, 2.2)
    p.line('M-23 -5.5C-20 -21.5 -11 -35.5 3 -45.5C15 -52.5 26.2 -50.5 29.4 -40.5', GOLD2, 1.2, null, 0.95)
    p.line('M-7 -1C1 -10 9 -23 17 -34', '#e0f1f9', 1.1, null, 0.85)
    p.line('M-24.4 -0.4H12.8', OUT, 1.4)
    // slow prow lamp and a cool star inside the foyer
    p.line('M10 -48.4V-50.5', GOLD, 1.3)
    p.blink(10, -51.3, 1.1, GOLD2, 4.4, -0.6)
    p.blink(-12.2, -11, 0.95, '#e0f1f9', 4.0, -1.8)
  }

  // ───────────────────────── 瓦菲购物中心 / Wafi Mall ─────────────────────────
  function wafi(g) {
    var base = pen(g)
    var p = pen(base.group({ transform: 'translate(0 -2.6)' })), i, j, face, t0, t1, parts = {}, grid = '', d = '', c, col, pal
    var A = [0, -95], L = [-29, 2.2], B = [-2, 4.4], R = [26.5, 2.6]
    // two glass faces: sunlit gold on the left, deeper amber on the right
    p.shape('M0 -95L-2 4.4L26.5 2.6Z', '#c79a72', 2.1)
    p.shape('M0 -95L-29 2.2L-2 4.4Z', GOLD, 2.1)
    function edge(side, t, lat) {
      var Q = side < 0 ? L : R
      var ox = A[0] + (Q[0] - A[0]) * t, oy = A[1] + (Q[1] - A[1]) * t
      var rx = A[0] + (B[0] - A[0]) * t, ry = A[1] + (B[1] - A[1]) * t
      return [rx + (ox - rx) * lat, ry + (oy - ry) * lat]
    }
    function add(color, pts) {
      var str = '', n
      for (n = 0; n < pts.length; n++) str += (n ? 'L' : 'M') + pts[n][0].toFixed(2) + ' ' + pts[n][1].toFixed(2)
      parts[color] = (parts[color] || '') + str + 'Z'
    }
    var ts = [0, 0.14, 0.28, 0.42, 0.56, 0.70, 0.85, 1.0]
    for (face = -1; face <= 1; face += 2) {
      pal = face < 0 ? ['#ffe6a3', '#ffcb62', '#e8b04a', '#fff1cd'] : ['#e8b04a', '#c79a72', '#8f6b58', '#ceb599']
      for (i = 1; i < ts.length - 1; i++) {
        t0 = ts[i]; t1 = ts[i + 1]
        for (j = 0; j < 4; j++) {
          var a = j / 4, b = (j + 1) / 4
          var pts = [edge(face, t0, a), edge(face, t0, b), edge(face, t1, b), edge(face, t1, a)]
          var idx
          if (face < 0) {
            idx = (i * 3 + j * 5 + 1) % 8
            add(idx === 6 ? '#4f969c' : pal[idx % 4], pts)
          } else {
            idx = (i * 5 + j * 3 + 2) % 9
            add(idx === 7 ? '#4f969c' : pal[idx % 4], pts)
          }
        }
      }
    }
    for (col in parts) p.flat(parts[col], col)
    // glazing bars following each face
    for (face = -1; face <= 1; face += 2) {
      for (i = 1; i < ts.length; i++) {
        var a0 = edge(face, ts[i], 0), a1 = edge(face, ts[i], 1)
        grid += 'M' + a0[0].toFixed(1) + ' ' + a0[1].toFixed(1) + 'L' + a1[0].toFixed(1) + ' ' + a1[1].toFixed(1)
      }
      for (j = 1; j < 4; j++) {
        var b0 = edge(face, ts[1], j / 4), b1 = edge(face, 1, j / 4)
        grid += 'M' + b0[0].toFixed(1) + ' ' + b0[1].toFixed(1) + 'L' + b1[0].toFixed(1) + ' ' + b1[1].toFixed(1)
      }
    }
    p.line(grid, '#8f6b58', 0.8, null, 0.8)
    p.line('M0 -95L-29 2.2L-2 4.4L26.5 2.6L0 -95M0 -95L-2 4.4', OUT, 2.2)
    // entrance portico with three lit arches
    p.box(-8, 9, -9, 4.2, 2.6, 2.0, '#5b7fae', '#303759', '#6f9ec8', 1.9)
    p.rect(-9.2, -10.8, 19.6, 2.1, GOLD, 1.2)
    d = ''
    var dxs = [-4.2, 0.5, 5.2]
    for (i = 0; i < 3; i++) {
      c = dxs[i]
      d += 'M' + (c - 1.9) + ' 4.2V-2Q' + (c - 1.9) + ' -5.6 ' + c + ' -5.6Q' + (c + 1.9) + ' -5.6 ' + (c + 1.9) + ' -2V4.2Z'
    }
    p.shape(d, WARM, 1.1)
    // framing palms
    p.shape('M-25.6 3.4Q-26.4 -1.8 -24.8 -7.1L-23.6 -7.2Q-24.6 -1.8 -23.8 3.4Z', '#e8b04a', 1.2)
    p.shape('M-24.5 -7.3Q-28 -11.8 -31 -9.3Q-27.5 -8.8 -25 -6.3ZM-24.5 -7.3Q-23 -13.3 -19.5 -13.3Q-22.5 -10.8 -24 -7.3ZM-24.5 -7.3Q-20 -8.8 -17.5 -5.8Q-21 -7.3 -25 -5.8ZM-24.5 -7.3Q-28 -7.3 -30 -3.8Q-27 -5.8 -24.5 -5.8Z', TEAL3, 1.1)
    p.shape('M25.6 3.4Q26.4 -1.8 24.8 -7.1L23.6 -7.2Q24.6 -1.8 23.8 3.4Z', '#e8b04a', 1.2)
    p.shape('M24.5 -7.3Q28 -11.8 31 -9.3Q27.5 -8.8 25 -6.3ZM24.5 -7.3Q23 -13.3 19.5 -13.3Q22.5 -10.8 24 -7.3ZM24.5 -7.3Q20 -8.8 17.5 -5.8Q21 -7.3 25 -5.8ZM24.5 -7.3Q28 -7.3 30 -3.8Q27 -5.8 24.5 -5.8Z', TEAL3, 1.1)
    p.blink(0, -96.3, 1.35, GOLD2, 4.0, -0.6)
    p.blink(-6.5, -9.75, 0.95, WARM, 4.6, -1.5)
    p.blink(8, -9.75, 0.95, COOL, 4.2, -2.6)
  }

  globalThis.DubaiArtA = {
    "哈利法塔": burj,
    "哈里发塔": burj,
    "迪拜塔": burj,
    "哈利法塔（迪拜塔）": burj,
    "Burj Khalifa": burj,
    "Burj Dubai": burj,
    "Khalifa Tower": burj,
    "帆船酒店": sail,
    "阿拉伯塔": sail,
    "迪拜帆船酒店": sail,
    "帆船": sail,
    "Burj Al Arab": sail,
    "棕榈岛亚特兰蒂斯": atlantis,
    "亚特兰蒂斯": atlantis,
    "亚特兰蒂斯酒店": atlantis,
    "棕榈岛": atlantis,
    "朱美拉棕榈岛": atlantis,
    "Atlantis": atlantis,
    "Atlantis The Palm": atlantis,
    "Palm Jumeirah": atlantis,
    "Palm Islands": atlantis,
    "迪拜购物中心": dubaiMall,
    "迪拜商场": dubaiMall,
    "迪拜摩尔": dubaiMall,
    "Dubai Mall": dubaiMall,
    "迪拜水族馆": dubaiMall,
    "迪拜购物中心水族馆": dubaiMall,
    "迪拜之框": dubaiFrame,
    "迪拜相框": dubaiFrame,
    "迪拜金相框": dubaiFrame,
    "迪拜框架": dubaiFrame,
    "Dubai Frame": dubaiFrame,
    "未来博物馆": museum,
    "迪拜未来博物馆": museum,
    "未来馆": museum,
    "Museum of the Future": museum,
    "MOTF": museum,
    "阿联酋购物中心滑雪场": skiDubai,
    "阿联酋购物中心": skiDubai,
    "迪拜滑雪场": skiDubai,
    "室内滑雪场": skiDubai,
    "阿联酋购物中心（滑雪场）": skiDubai,
    "Ski Dubai": skiDubai,
    "Mall of the Emirates": skiDubai,
    "迪拜码头": dubaiMarina,
    "迪拜游艇码头": dubaiMarina,
    "Dubai Marina": dubaiMarina,
    "Marina": dubaiMarina,
    "迪拜市中心": downtown,
    "市中心": downtown,
    "下城": downtown,
    "Downtown Dubai": downtown,
    "Downtown": downtown,
    "谢赫扎耶德路": sheikhZayed,
    "扎耶德路": sheikhZayed,
    "迪拜主干道": sheikhZayed,
    "Sheikh Zayed Road": sheikhZayed,
    "SZR": sheikhZayed,
    "阿联酋双子塔": emiratesTowers,
    "阿联酋大厦": emiratesTowers,
    "酋长国大厦": emiratesTowers,
    "酋长双塔": emiratesTowers,
    "阿联酋双塔": emiratesTowers,
    "Emirates Towers": emiratesTowers,
    "Emirates Twin Towers": emiratesTowers,
    "迪拜世界贸易中心": wtc,
    "世界贸易中心": wtc,
    "世贸中心": wtc,
    "迪拜世贸中心": wtc,
    "Dubai World Trade Centre": wtc,
    "Dubai World Trade Center": wtc,
    "World Trade Centre": wtc,
    "迪拜国际金融中心": difc,
    "迪拜金融中心": difc,
    "迪拜金融城": difc,
    "DIFC": difc,
    "DIFC大门": difc,
    "The Gate": difc,
    "Gate Building": difc,
    "迪拜国际金融中心大门": difc,
    "朱美拉海滩酒店": jumeirahBeach,
    "海浪酒店": jumeirahBeach,
    "朱美拉海浪酒店": jumeirahBeach,
    "Jumeirah Beach Hotel": jumeirahBeach,
    "迪拜眼": ainDubai,
    "迪拜之眼": ainDubai,
    "蓝水岛": ainDubai,
    "迪拜摩天轮": ainDubai,
    "迪拜眼摩天轮": ainDubai,
    "Ain Dubai": ainDubai,
    "Bluewaters Island": ainDubai,
    "Bluewaters": ainDubai,
    "迪拜歌剧院": opera,
    "歌剧院": opera,
    "Dubai Opera": opera,
    "瓦菲购物中心": wafi,
    "瓦菲城": wafi,
    "瓦菲商场": wafi,
    "金字塔购物中心": wafi,
    "Wafi Mall": wafi,
    "Wafi": wafi
  }
})()
