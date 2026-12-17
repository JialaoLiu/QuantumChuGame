/*
 * 威尼斯地标甲：圣马可一带、教堂与钟楼。
 * 纯 SVG 字符串；无 DOM 查询、无 <defs>/id/外链/字体/渐变/滤镜/动画。
 *
 * 前端契约（window.VENICE_LANDMARKS_A）：
 *   render(name) -> 完整 <g data-venice-landmark="…" data-origin="ground">…</g> 字符串；未知名返回 ""
 *   draw(g, name) -> 将 render 写入 g.innerHTML 并返回 g；只传 name（或 g=null）时返回字符串
 *   art[name](g, name) -> 返回该地标的 SVG 字符串；传 SVG 组 g 时同时写入 g.innerHTML
 *   has(name), names, aliases, meta[name] -> { w, h, shapes, main, box }
 *
 * 坐标：原点 (0,0) 在地块中心地面；x 向右，建筑向上为负 y；脚踏 / 台阶收在 y=0。
 * 调用方负责把 <g> 放到独立地标层（楼/地标层，标签、人物、箭头层之下）并 translate 到落点。
 * 色彩：只用上海 landmark() 同一组色（ivory/stone/ink/glow/red/mint/glass/blue/snow/purple），
 * 仅以同组色与 ink/snow 小比例混合做侧面/顶面明度；直接站地面，无椭圆、水池底座、倒影或光环。
 * 图元数按 SVG 绘图元素计数（rect/polygon/path/circle；不含包裹 <g>）。
 * BOX 与 meta 的 w/h 为含 3px 圆角描边的可见外接宽高。
 */
(function (root) {
  'use strict'

  var INK = '#303759'
  var GLOW = '#ffcb62'
  // 上海 scenes.js landmark() 同一组地标色；派生色只作侧/顶小面积明度。
  var C = Object.freeze({
    ink: INK, win: GLOW, glow: GLOW,
    ivory: '#fff1cd', stone: '#ceb599', snow: '#eef6ff',
    red: '#ee5366', redLight: '#ee8494', redDark: '#b14a62',
    mint: '#50cbad', mintLight: '#77d6c2', mintDark: '#469c92',
    glass: '#77c5ea', blue: '#4278af', blueDark: '#3c6394',
    purple: '#9279bb', purpleLight: '#ae9fcf', purpleDark: '#73649c'
  })

  function R(x, y, w, h, fill, attrs) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (attrs || '') + '/>' }
  function P(points, fill, attrs) { return '<polygon points="' + points + '" fill="' + fill + '"' + (attrs || '') + '/>' }
  function D(d, fill, attrs) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (attrs || '') + '/>' }
  function O(cx, cy, r, fill, attrs) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + (attrs || '') + '/>' }

  // 圆拱（teal/教堂小窗）与威尼斯哥特尖拱（宫殿连廊）。
  function roundArch(cx, w, top, bottom) {
    return 'M' + (cx - w) + ' ' + bottom + 'V' + (top + w) + 'A' + w + ' ' + w + ' 0 0 1 ' + (cx + w) + ' ' + (top + w) + 'V' + bottom + 'Z'
  }
  function gothicArch(cx, w, apex, bottom, spring) {
    return 'M' + (cx - w) + ' ' + bottom + 'V' + spring + 'Q' + (cx - w) + ' ' + apex + ' ' + cx + ' ' + apex + 'Q' + (cx + w) + ' ' + apex + ' ' + (cx + w) + ' ' + spring + 'V' + bottom + 'Z'
  }
  function arches(list) {
    var d = ''
    for (var i = 0; i < list.length; i++) d += roundArch(list[i][0], list[i][1], list[i][2], list[i][3])
    return d
  }
  function pointed(list) {
    var d = ''
    for (var i = 0; i < list.length; i++) d += gothicArch(list[i][0], list[i][1], list[i][2], list[i][3], list[i][4])
    return d
  }

  // 圣马可的洋葱圆顶：正面中调、左上受光月牙、外圈只由同一条 #303759 描边收口。
  function onion(cx, w, base, top) {
    var h = base - top
    return 'M' + (cx - w) + ' ' + base + 'C' + (cx - w * 1.58) + ' ' + (base - h * 0.28) + ' ' + (cx - w * 1.08) + ' ' + (top + h * 0.08) + ' ' + cx + ' ' + top + 'C' + (cx + w * 1.08) + ' ' + (top + h * 0.08) + ' ' + (cx + w * 1.58) + ' ' + (base - h * 0.28) + ' ' + (cx + w) + ' ' + base + 'Z'
  }
  function onionLight(cx, w, base, top) {
    var h = base - top
    return 'M' + (cx - w * 0.58) + ' ' + (base - 4) + 'C' + (cx - w * 1.2) + ' ' + (base - h * 0.3) + ' ' + (cx - w * 0.95) + ' ' + (base - h * 0.76) + ' ' + (cx - w * 0.16) + ' ' + (top + 2) + 'C' + (cx - w * 0.62) + ' ' + (base - h * 0.72) + ' ' + (cx - w * 0.6) + ' ' + (base - h * 0.36) + ' ' + (cx - w * 0.35) + ' ' + (base - 4) + 'Z'
  }
  function cross(cx, top, bottom, arm, bar) {
    var y = top + (bottom - top) * 0.36
    return 'M' + (cx - 1) + ' ' + top + 'H' + (cx + 1) + 'V' + (y - bar) + 'H' + (cx + arm) + 'V' + (y + bar) + 'H' + (cx + 1) + 'V' + bottom + 'H' + (cx - 1) + 'V' + (y + bar) + 'H' + (cx - arm) + 'V' + (y - bar) + 'H' + (cx - 1) + 'Z'
  }
  function diamond(cx, cy, w, h) {
    return 'M' + (cx - w) + ' ' + cy + 'L' + cx + ' ' + (cy - h) + 'L' + (cx + w) + ' ' + cy + 'L' + cx + ' ' + (cy + h) + 'Z'
  }
  function dots(list) {
    var d = ''
    for (var i = 0; i < list.length; i++) {
      var x = list[i][0], y = list[i][1], r = list[i][2]
      d += 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0Z'
    }
    return d
  }

  var RAW = Object.create(null)

  // ── 圣马可大教堂：五座洋葱圆顶、拱门暖光、青绿山花里的金色飞狮 ──
  RAW['圣马可大教堂'] = function () {
    var s = []
    s.push(R(-29, -4, 58, 4, C.stone, ' rx="1"'))
    s.push(P('27 -34 30 -37 30 -8 27 -4', C.stone))
    s.push(R(-27, -33, 54, 29, C.ivory))
    var domes = [
      [-21, 4.2, -53.5], [21, 4.2, -53.5],
      [-10.5, 5.2, -58.5], [10.5, 5.2, -58.5],
      [0, 7.2, -68]
    ]
    domes.forEach(function (d) {
      s.push(D(onion(d[0], d[1], -34, d[2]), C.blue))
      s.push(D(onionLight(d[0], d[1], -34, d[2]), C.glass, ' stroke="none"'))
    })
    s.push(R(-2, -73.2, 4, 6, C.snow, ' rx="0.8" stroke-width="2"'))
    s.push(R(-12.2, -63.5, 3.4, 5.6, C.snow, ' rx="0.8" stroke-width="2"'))
    s.push(R(8.8, -63.5, 3.4, 5.6, C.snow, ' rx="0.8" stroke-width="2"'))
    s.push(R(-22.4, -57.5, 2.8, 4.8, C.snow, ' rx="0.8" stroke-width="2"'))
    s.push(R(19.6, -57.5, 2.8, 4.8, C.snow, ' rx="0.8" stroke-width="2"'))
    s.push(D(cross(0, -82.4, -72.8, 4, 1) + cross(-10.5, -71.2, -63, 3.2, 0.85) + cross(10.5, -71.2, -63, 3.2, 0.85) + cross(-21, -64.2, -57, 2.7, 0.75) + cross(21, -64.2, -57, 2.7, 0.75), C.glow, ' stroke-width="1.5"'))
    s.push(R(-28.5, -38.5, 57, 7, C.snow, ' rx="1"'))
    s.push(R(-26, -36.4, 52, 1.7, C.glow, ' rx="0.8" stroke="none"'))
    s.push(P('-22 -38 0 -53 22 -38', C.snow))
    s.push(P('-16 -39 0 -48.5 16 -39', C.ink, ' stroke-width="2"'))
    s.push(D('M-8 -41.8Q-4 -44 -1.2 -43.6L0.5 -46.5L2.4 -43.2L8 -44.2Q6.4 -41.6 3 -41L1.8 -40L-1 -41.5L-4.8 -40.4L-3.8 -42.2Z', C.glow, ' stroke-width="1.8"'))
    s.push(D(arches([[-20, 3.4, -26.4, -4.5], [-10, 4, -28, -4.5], [0, 4.8, -29.8, -4.5], [10, 4, -28, -4.5], [20, 3.4, -26.4, -4.5]]), C.ink, ' stroke-width="2.1"'))
    s.push(D(arches([[-20, 1.8, -21.8, -5.2], [-10, 2.15, -22.6, -5.2], [0, 2.75, -23.4, -5.2], [10, 2.15, -22.6, -5.2], [20, 1.8, -21.8, -5.2]]), C.glow, ' stroke="none"'))
    return s.join('')
  }

  // ── 圣马可钟楼：全队唯一主地标，原高 166，含描边 168.6 ──
  RAW['圣马可钟楼'] = function () {
    var s = []
    s.push(R(-19, -5, 38, 5, C.stone, ' rx="0.8"'))
    s.push(R(-15, -23, 30, 18, C.ivory))
    s.push(P('15 -23 21 -27 21 -9 15 -5', C.stone))
    s.push(R(-17, -27, 34, 4.5, C.snow, ' rx="1"'))
    s.push(D(arches([[-9, 2.6, -19.5, -5.4], [0, 3, -20, -5.4], [9, 2.6, -19.5, -5.4]]), C.ink, ' stroke-width="2"'))
    s.push(D(arches([[-9, 1.05, -15.5, -7.3], [0, 1.15, -16.2, -7.3], [9, 1.05, -15.5, -7.3]]), C.glow, ' stroke="none"'))
    s.push(R(-13, -91, 26, 64, C.red))
    s.push(P('13 -91 19 -95 19 -31 13 -27', C.redDark))
    s.push(R(-11.4, -89.5, 2.4, 60.5, C.redLight, ' stroke="none"'))
    s.push(R(-5.5, -86, 11, 52, C.redDark, ' rx="4" stroke-width="2"'))
    s.push(R(-2.4, -72, 4.8, 9, C.glow, ' rx="2.4" stroke="none"'))
    s.push(R(-2.4, -52, 4.8, 10, C.glow, ' rx="2.4" stroke="none"'))
    s.push(R(-16, -97, 32, 6, C.snow, ' rx="1"'))
    s.push(P('16 -97 22 -101 22 -95 16 -91', C.stone))
    s.push(R(-15, -120, 30, 23.5, C.ivory))
    s.push(P('15 -120 21 -124 21 -100.5 15 -96.5', C.stone))
    s.push(D(arches([[-8.5, 3, -115.5, -98.6], [0, 3.6, -116.8, -98.6], [8.5, 3, -115.5, -98.6]]), C.ink, ' stroke-width="2.1"'))
    s.push(D(arches([[-8.5, 1.2, -112, -101.5], [0, 1.3, -113.2, -101.5], [8.5, 1.2, -112, -101.5]]), C.glow, ' stroke="none"'))
    s.push(R(-18, -125, 36, 5, C.snow, ' rx="1"'))
    s.push(P('18 -125 24 -129 24 -124 18 -119', C.stone))
    s.push(R(-14, -136, 28, 11, C.ivory))
    s.push(P('14 -136 20 -140 20 -129 14 -125', C.stone))
    s.push(R(-11, -133.5, 22, 7.2, C.blue, ' rx="1.2" stroke-width="2"'))
    s.push(D('M-7.5 -129.2Q-4 -131.2 -1.5 -130.6L0.2 -132.8L1.8 -130.4L6.8 -131.2Q5.4 -128.8 2.4 -128.6L0.8 -127.3L-1.3 -128.7L-4.6 -127.8L-3.7 -129.5Z', C.glow, ' stroke="none"'))
    s.push(R(-17, -140, 34, 4.8, C.snow, ' rx="1"'))
    s.push(P('17 -140 23 -144 23 -139.2 17 -135.2', C.stone))
    s.push(P('-13 -140.5 0 -159.8 13 -140.5', C.mint))
    s.push(P('-13 -140.5 0 -159.8 -3 -140.5', C.mintLight, ' stroke="none"'))
    s.push(P('0 -159.8 13 -140.5 19 -144.5', C.mintDark))
    s.push(R(-15, -143, 30, 3, C.glow, ' rx="1" stroke-width="2"'))
    s.push(P('0 -166 2.2 -162.2 8.4 -164.4 4.5 -159.8 5 -156.8 0 -159.4 -5 -156.8 -4.5 -159.8 -8.4 -164.4 -2.2 -162.2', C.glow, ' stroke-width="2.2"'))
    return s.join('')
  }

  // ── 总督宫：粉白菱格、双层哥特连廊、屋顶齿饰 ──
  RAW['总督宫'] = function () {
    var s = []
    var cols = [-21, -12.6, -4.2, 4.2, 12.6, 21]
    s.push(R(-29.5, -4, 59, 4, C.stone, ' rx="1"'))
    s.push(P('27 -58 30 -61 30 -7 27 -4', C.stone))
    s.push(R(-27, -58, 54, 21, C.ivory))
    s.push(R(-27, -37, 54, 16, C.snow))
    s.push(R(-27, -20, 54, 16, C.ivory))
    s.push(R(-29, -60.5, 58, 4, C.snow, ' rx="1"'))
    var crest = ''
    ;[-25.5, -17, -8.5, 0, 8.5, 17, 25.5].forEach(function (x) { crest += 'M' + (x - 2.2) + ' -60.5L' + x + ' -65.5L' + (x + 2.2) + ' -60.5Z' })
    s.push(D(crest, C.snow, ' stroke-width="2.2"'))
    s.push(R(-28.5, -22.5, 57, 3.8, C.snow, ' rx="1"'))
    var loz = ''
    ;[-24, -16, -8, 0, 8, 16, 24].forEach(function (x) { loz += diamond(x, -54.2, 2.8, 1.7) })
    ;[-23, -8, 8, 23].forEach(function (x) { loz += diamond(x, -48.5, 2.8, 3.4) + diamond(x, -41.2, 2.2, 1.5) })
    s.push(D(loz, C.red, ' stroke-width="1.4"'))
    s.push(D(pointed([[-15, 3.4, -53, -42.8, -48.4], [0, 3.4, -54.5, -42.8, -49.2], [15, 3.4, -53, -42.8, -48.4]]), C.ink, ' stroke-width="2"'))
    s.push(D(pointed([[-15, 1.9, -50.8, -44, -47.8], [0, 1.9, -52.2, -44, -48.6], [15, 1.9, -50.8, -44, -47.8]]), C.glow, ' stroke="none"'))
    var bars = ''
    ;[-15, 0, 15].forEach(function (x) { bars += 'M' + x + ' -43.4V' + (x === 0 ? -51.6 : -50.2) + 'M' + (x - 1.6) + ' ' + (x === 0 ? -47.2 : -46.3) + 'H' + (x + 1.6) })
    s.push(D(bars, 'none', ' stroke-width="1.5"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 2.65, -15.4, -4.8, -11.5] })), C.ink, ' stroke-width="2.1"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 1.05, -12.8, -6.5, -10.3] })), C.glow, ' stroke="none"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 2.55, -34.2, -23.5, -29.5] })), C.ink, ' stroke-width="2.1"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 1, -32.2, -25.2, -29.3] })), C.glow, ' stroke="none"'))
    s.push(O(0, -65.5, 1.8, C.glow, ' stroke-width="1.5"'))
    return s.join('')
  }

  // ── 叹息桥：红/奶白两翼与雪白封闭廊桥，两扇石栏暖窗，拱孔直抵地面；无水池，里亚托桥不在此文件 ──
  RAW['叹息桥'] = function () {
    var s = []
    s.push(R(-29, -37, 14, 37, C.red))
    s.push(P('-29 -37 -27 -43 -16 -43 -15 -37', C.redLight))
    s.push(R(-27, -27, 4.2, 8, C.glow, ' rx="1.2" stroke-width="1.6"'))
    s.push(R(-21.5, -27, 4.2, 8, C.glow, ' rx="1.2" stroke-width="1.6"'))
    s.push(R(15, -44, 14, 44, C.ivory))
    s.push(P('15 -44 17 -49.5 27 -49.5 29 -44', C.red))
    s.push(R(19.2, -28, 4.2, 8, C.glow, ' rx="1.2" stroke-width="1.6"'))
    s.push(R(24.2, -28, 4.2, 8, C.glow, ' rx="1.2" stroke-width="1.6"'))
    s.push(R(-17, -40, 34, 40, C.snow, ' rx="3"'))
    s.push(D('M-12 -16A12 12 0 0 1 12 -16V0', C.ink))
    s.push(R(-14.5, -29.9, 29, 1.5, C.stone, ' rx="0.7" stroke="none"'))
    s.push(R(-18, -44, 36, 4.5, C.snow, ' rx="1"'))
    s.push(D('M-14 -44Q-7 -50 0 -50Q7 -50 14 -44Z', C.snow, ' stroke-width="2.6"'))
    s.push(O(0, -51.2, 1.8, C.glow, ' stroke-width="1.6"'))
    s.push(D(arches([[-6.5, 2.7, -37.8, -31.2], [6.5, 2.7, -37.8, -31.2]]), C.ink, ' stroke-width="2"'))
    s.push(D(arches([[-6.5, 1.55, -36.6, -32.9], [6.5, 1.55, -36.6, -32.9]]), C.glow, ' stroke="none"'))
    var bars = ''
    ;[-6.5, 6.5].forEach(function (x) { bars += 'M' + x + ' -37V-32.6M' + (x - 2.2) + ' -35H' + (x + 2.2) })
    s.push(D(bars, 'none', ' stroke-width="1.5"'))
    return s.join('')
  }

  // ── 安康圣母教堂：大洋葱穹顶、涡卷扶壁、双钟塔、顶端十字 ──
  RAW['安康圣母教堂'] = function () {
    var s = []
    s.push(R(-29.5, -5, 59, 5, C.stone, ' rx="1"'))
    s.push(P('27 -31 30 -34 30 -8 27 -5', C.stone))
    s.push(R(-27, -31, 54, 26, C.ivory))
    s.push(D(roundArch(0, 6, -24, -5.2), C.ink, ' stroke-width="2.4"'))
    s.push(D(roundArch(0, 3.7, -21.5, -6.2), C.glow, ' stroke="none"'))
    s.push(D(arches([[-14.5, 2.2, -22, -12.5], [14.5, 2.2, -22, -12.5]]), C.ink, ' stroke-width="2.1"'))
    s.push(D(arches([[-14.5, 1.25, -20.5, -14], [14.5, 1.25, -20.5, -14]]), C.glow, ' stroke="none"'))
    s.push(R(-25.3, -29.5, 2.8, 23.5, C.snow, ' stroke-width="1.8"'))
    s.push(R(-20, -29.5, 2.8, 23.5, C.snow, ' stroke-width="1.8"'))
    s.push(R(17.2, -29.5, 2.8, 23.5, C.snow, ' stroke-width="1.8"'))
    s.push(R(22.5, -29.5, 2.8, 23.5, C.snow, ' stroke-width="1.8"'))
    s.push(R(-28.5, -34, 57, 4, C.snow, ' rx="1"'))
    s.push(R(-17, -55, 34, 22, C.ivory))
    s.push(D(arches([[-9.5, 2.7, -51.8, -42.5], [0, 2.7, -51.8, -42.5], [9.5, 2.7, -51.8, -42.5]]), C.ink, ' stroke-width="2.1"'))
    s.push(D(arches([[-9.5, 1.4, -50.2, -43.5], [0, 1.4, -50.2, -43.5], [9.5, 1.4, -50.2, -43.5]]), C.glow, ' stroke="none"'))
    s.push(R(-27.9, -58, 6.8, 25, C.ivory, ' stroke-width="2.4"'))
    s.push(R(-26.2, -53, 3.4, 5.8, C.glow, ' rx="1.7" stroke-width="1.6"'))
    s.push(D('M-28.5 -58Q-29.5 -62 -24.5 -66.6Q-19.5 -62 -20.5 -58Z', C.mint, ' stroke-width="2.4"'))
    s.push(R(21.1, -58, 6.8, 25, C.ivory, ' stroke-width="2.4"'))
    s.push(R(22.8, -53, 3.4, 5.8, C.glow, ' rx="1.7" stroke-width="1.6"'))
    s.push(D('M20.5 -58Q19.5 -62 24.5 -66.6Q29.5 -62 28.5 -58Z', C.mint, ' stroke-width="2.4"'))
    s.push(D(dots([[-24.5, -67.2, 1.3], [24.5, -67.2, 1.3]]), C.glow, ' stroke-width="1.2"'))
    s.push(D('M-19 -54C-25 -64 -21 -76 0 -81C21 -76 25 -64 19 -54Z', C.mint))
    s.push(D('M-12 -57C-19 -64 -16 -75 -3 -79.5C-11 -73 -12 -64 -6 -57Z', C.glass, ' stroke="none"'))
    s.push(D('M0 -80V-55M-11.5 -76Q-15 -65 -12 -54M11.5 -76Q15 -65 12 -54', 'none', ' stroke-width="1.7"'))
    s.push(R(-21, -57, 42, 4.6, C.snow, ' rx="1.5"'))
    s.push(D('M-16 -52C-23 -53 -28 -47 -29 -40L-29 -30C-29 -24 -23 -23 -20 -27C-18 -30 -21 -34 -24 -31C-25 -37 -23 -43 -15 -45Z', C.snow))
    s.push(D('M16 -52C23 -53 28 -47 29 -40L29 -30C29 -24 23 -23 20 -27C18 -30 21 -34 24 -31C25 -37 23 -43 15 -45Z', C.snow))
    s.push(D('M-19 -47Q-25 -44 -25 -36Q-25 -32 -22 -30M19 -47Q25 -44 25 -36Q25 -32 22 -30', 'none', ' stroke-width="1.6"'))
    s.push(P('-11 -33 0 -44 11 -33', C.snow))
    s.push(P('-6.5 -34 0 -41.5 6.5 -34', C.blue, ' stroke-width="2"'))
    s.push(O(0, -36.6, 1.5, C.glow, ' stroke-width="1.4"'))
    s.push(R(-5, -90, 10, 9.5, C.snow, ' rx="1"'))
    s.push(R(-2.5, -87.8, 5, 5.4, C.glow, ' rx="2.5" stroke-width="1.6"'))
    s.push(D('M-7 -90Q0 -98 7 -90Z', C.mint, ' stroke-width="2.8"'))
    s.push(O(0, -99.6, 1.8, C.glow, ' stroke-width="1.5"'))
    s.push(D('M-0.9 -105.5H0.9V-103H3.2V-101.4H0.9V-99H-0.9V-101.4H-3.2V-103H-0.9Z', C.glow, ' stroke-width="1.4"'))
    return s.join('')
  }

  // ── 凤凰歌剧院：红瓦、雪白新古典山花、深蓝徽章里的金徽、六柱与暖光门廊 ──
  RAW['凤凰歌剧院'] = function () {
    var s = []
    var cols = [-20, -12, -4, 4, 12, 20]
    s.push(R(-29.5, -4, 59, 4, C.stone, ' rx="1"'))
    s.push(R(-27, -7, 54, 3.2, C.ivory, ' rx="0.8"'))
    s.push(P('25 -42.5 30 -47 30 -10 25 -6', C.stone))
    s.push(R(-25, -42.5, 50, 36.5, C.ivory))
    s.push(P('-27 -43 27 -43 21 -53 -21 -53', C.red))
    s.push(P('21 -53 27 -43 30 -47 24 -56', C.redDark))
    s.push(R(-24, -42.5, 48, 4.2, C.snow, ' rx="0.8"'))
    s.push(P('-23 -46 0 -66 23 -46', C.snow))
    s.push(P('-15 -47.8 0 -59.5 15 -47.8', C.blue, ' stroke-width="2"'))
    s.push(P('0 -56.7 1.6 -54 5.5 -52.6 1.6 -51.2 0 -48.5 -1.6 -51.2 -5.5 -52.6 -1.6 -54', C.glow, ' stroke-width="1.4"'))
    s.push(O(0, -67.3, 1.8, C.glow, ' stroke-width="1.5"'))
    s.push(D(arches([[-16, 1.55, -32.8, -10.5], [-8, 1.55, -32.8, -10.5], [0, 1.75, -35.4, -10.5], [8, 1.55, -32.8, -10.5], [16, 1.55, -32.8, -10.5]]), C.ink, ' stroke-width="1.8"'))
    s.push(D(arches([[-16, 1.3, -31.6, -11.4], [-8, 1.3, -31.6, -11.4], [0, 1.5, -33.8, -11.4], [8, 1.3, -31.6, -11.4], [16, 1.3, -31.6, -11.4]]), C.glow, ' stroke="none"'))
    var caps = '', bases = ''
    cols.forEach(function (x) { caps += 'M' + (x - 2.7) + ' -38.7h5.4v2.6h-5.4Z'; bases += 'M' + (x - 2.7) + ' -11.3h5.4v2.5h-5.4Z' })
    s.push(D(caps, C.snow, ' stroke-width="1.6"'))
    cols.forEach(function (x) { s.push(R(x - 2, -36.2, 4, 25.4, C.snow, ' stroke-width="2.4"')) })
    s.push(D(bases, C.snow, ' stroke-width="1.6"'))
    return s.join('')
  }

  // ── 学院美术馆：不对称回廊两翼、中央山花与玫瑰窗、尖拱暖门 ──
  RAW['学院美术馆'] = function () {
    var s = []
    s.push(R(-29.5, -4, 59, 4, C.stone, ' rx="1"'))
    s.push(R(8, -32, 21.5, 26, C.ivory))
    s.push(P('7 -32 30 -32 26 -41 11 -41', C.red))
    s.push(R(-29, -27, 19, 21, C.ivory))
    s.push(P('-30 -27 -9 -27 -12 -35 -27 -35', C.red))
    s.push(R(-26.2, -20.5, 4.2, 9, C.glow, ' rx="2.1" stroke-width="1.8"'))
    s.push(R(-20.2, -20.5, 4.2, 9, C.glow, ' rx="2.1" stroke-width="1.8"'))
    s.push(R(16.4, -21.5, 4.2, 9, C.glow, ' rx="2.1" stroke-width="1.8"'))
    s.push(R(23, -21.5, 4.2, 9, C.glow, ' rx="2.1" stroke-width="1.8"'))
    s.push(P('14 -51 17 -54 17 -9 14 -6', C.stone))
    s.push(R(-14, -51, 28, 45, C.snow))
    s.push(P('-16 -51 0 -66 16 -51', C.snow))
    s.push(P('-9 -52.6 0 -60.6 9 -52.6', C.purple, ' stroke-width="2"'))
    s.push(O(0, -55.6, 1.6, C.glow, ' stroke-width="1.4"'))
    s.push(O(0, -67.2, 1.8, C.glow, ' stroke-width="1.5"'))
    s.push(O(0, -36, 7.2, C.ink, ' stroke-width="2.6"'))
    s.push(O(0, -36, 5.4, C.glow, ' stroke-width="1.8"'))
    s.push(D('M0 -41.4V-30.6M-5.4 -36H5.4M-3.82 -39.82L3.82 -32.18M3.82 -39.82L-3.82 -32.18', 'none', ' stroke-width="1.5"'))
    s.push(D('M-7 -6V-19Q-7 -26 0 -31Q7 -26 7 -19V-6', 'none', ' stroke-width="2.2"'))
    s.push(D('M-5 -6V-19Q-5 -25 0 -28.5Q5 -25 5 -19V-6Z', C.ink, ' stroke-width="2.4"'))
    s.push(D('M-2.9 -7V-18.5Q-2.9 -22.7 0 -25.4Q2.9 -22.7 2.9 -18.5V-7Z', C.glow, ' stroke-width="1.4"'))
    s.push(R(-11.6, -26.5, 3, 8, C.glow, ' rx="1.5" stroke-width="1.6"'))
    s.push(R(8.6, -26.5, 3, 8, C.glow, ' rx="1.5" stroke-width="1.6"'))
    return s.join('')
  }

  // ── 黄金宫：直接站地的两层尖拱敞廊、红瓦、glow 腰线与屋脊叶饰；无水面底座 ──
  RAW['黄金宫'] = function () {
    var s = []
    var cols = [-19, -9.5, 0, 9.5, 19]
    s.push(P('26 -48 30 -52 30 -4 26 0', C.stone))
    s.push(R(-26, -48, 52, 48, C.ivory))
    s.push(P('-27 -48 27 -48 21 -57 -21 -57', C.red))
    s.push(P('21 -57 27 -48 30 -52 24 -61', C.redDark))
    var leaves = ''
    ;[-18, 0, 18].forEach(function (x) { leaves += 'M' + (x - 4.2) + ' -57.2Q' + (x - 1.5) + ' -59.2 ' + x + ' -62.5Q' + (x + 1.5) + ' -59.2 ' + (x + 4.2) + ' -57.2Z' })
    s.push(D(leaves, C.snow, ' stroke-width="2.2"'))
    s.push(O(0, -63.4, 1.7, C.glow, ' stroke-width="1.5"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 3.2, -21.5, -5.8, -15.5] })), C.ink, ' stroke-width="2.1"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 1.65, -18.2, -8, -14.6] })), C.glow, ' stroke="none"'))
    s.push(R(-25, -44, 50, 18.5, C.snow, ' rx="1"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 3.3, -38.4, -26.8, -33.6] })), C.ink, ' stroke-width="2.1"'))
    s.push(D(pointed(cols.map(function (x) { return [x, 1.45, -36, -28.4, -33] })), C.glow, ' stroke="none"'))
    s.push(R(-26, -25.8, 52, 2.8, C.glow, ' rx="1"'))
    s.push(R(-25, -46, 50, 2, C.glow, ' rx="0.8" stroke-width="2"'))
    s.push(D(dots(cols.map(function (x) { return [x, -41.5, 1.25] })), C.glow, ' stroke-width="1.2"'))
    return s.join('')
  }

  // ── 圣乔治马焦雷钟楼：红身蓝顶的独立钟楼，可作岛元素；原高 106.4，含描边 108.5 ──
  RAW['圣乔治马焦雷钟楼'] = function () {
    var s = []
    s.push(R(-19, -5, 38, 5, C.stone, ' rx="1"'))
    s.push(R(-13, -57, 26, 52, C.red))
    s.push(P('13 -57 19 -61 19 -9 13 -5', C.redDark))
    s.push(R(-11.3, -56, 2.2, 48, C.redLight, ' stroke="none"'))
    s.push(R(-5, -50, 10, 34, C.redDark, ' rx="1.5" stroke-width="2"'))
    s.push(R(-2, -43, 4, 8, C.glow, ' rx="2" stroke="none"'))
    s.push(R(-2, -29, 4, 8, C.glow, ' rx="2" stroke="none"'))
    s.push(R(-16, -62, 32, 5.5, C.snow, ' rx="1"'))
    s.push(P('16 -62 22 -66 22 -60.5 16 -56.5', C.stone))
    s.push(R(-15, -79, 30, 17, C.ivory))
    s.push(P('15 -79 21 -83 21 -66 15 -62', C.stone))
    s.push(D(arches([[-9, 2.8, -76.2, -63.8], [0, 3.2, -76.8, -63.8], [9, 2.8, -76.2, -63.8]]), C.ink, ' stroke-width="2.1"'))
    s.push(D(arches([[-9, 1.25, -73.6, -65.5], [0, 1.35, -74.1, -65.5], [9, 1.25, -73.6, -65.5]]), C.glow, ' stroke="none"'))
    s.push(R(-17, -83, 34, 4.8, C.snow, ' rx="1"'))
    s.push(P('17 -83 23 -87 23 -82.2 17 -78.2', C.stone))
    s.push(R(-12, -91, 24, 8.8, C.ivory))
    s.push(P('12 -91 17 -94.6 17 -85.8 12 -82.2', C.stone))
    s.push(O(0, -86.7, 2.2, C.glow, ' stroke-width="1.5"'))
    s.push(P('-13 -91 0 -103 13 -91', C.blue))
    s.push(P('-13 -91 0 -103 -3 -91', C.glass, ' stroke="none"'))
    s.push(P('0 -103 13 -91 18 -94', C.blueDark))
    s.push(O(0, -103.8, 1.7, C.glow, ' stroke-width="1.5"'))
    s.push(D('M-0.9 -106.4H0.9V-104.8H3V-103.4H0.9V-102H-0.9V-103.4H-3V-104.8H-0.9Z', C.glow, ' stroke-width="1.2"'))
    return s.join('')
  }

  // ── 穆拉诺钟楼：上海式 ink/ivory 钟面、红身紫顶砖塔，作穆拉诺岛元素；原高 101.6，含描边 103.7 ──
  RAW['穆拉诺钟楼'] = function () {
    var s = []
    s.push(R(-18, -5, 36, 5, C.stone, ' rx="1"'))
    s.push(R(-12.5, -53, 25, 48, C.red))
    s.push(P('12.5 -53 18 -57 18 -9 12.5 -5', C.redDark))
    s.push(R(-10.8, -52, 2, 42, C.redLight, ' stroke="none"'))
    s.push(O(0, -34, 8.6, C.ink, ' stroke-width="2.8"'))
    s.push(O(0, -34, 6.8, C.ivory, ' stroke-width="1.8"'))
    s.push(D('M0 -34V-39.5M0 -34L4.2 -32', 'none', ' stroke-width="2.2"'))
    s.push(O(0, -34, 1.5, C.glow, ' stroke-width="1.2"'))
    s.push(R(-2.2, -20.5, 4.4, 8.5, C.glow, ' rx="2.2" stroke="none"'))
    s.push(R(-15.5, -58, 31, 5, C.snow, ' rx="1"'))
    s.push(P('15.5 -58 21 -62 21 -57 15.5 -53', C.stone))
    s.push(R(-14, -73.5, 28, 16, C.ivory))
    s.push(P('14 -73.5 20 -77.5 20 -61.5 14 -57.5', C.stone))
    s.push(D(arches([[-8.3, 2.6, -70.8, -59.2], [0, 2.9, -71.3, -59.2], [8.3, 2.6, -70.8, -59.2]]), C.ink, ' stroke-width="2.1"'))
    s.push(D(arches([[-8.3, 1.15, -68.2, -60.8], [0, 1.25, -68.8, -60.8], [8.3, 1.15, -68.2, -60.8]]), C.glow, ' stroke="none"'))
    s.push(R(-16, -77.8, 32, 4.4, C.snow, ' rx="1"'))
    s.push(P('16 -77.8 22 -81.8 22 -77.4 16 -73.4', C.stone))
    s.push(R(-10, -84.5, 20, 7.2, C.ivory))
    s.push(P('10 -84.5 15 -87.5 15 -80.3 10 -77.3', C.stone))
    s.push(P('-13 -84.5 0 -97.5 13 -84.5', C.purple))
    s.push(P('-13 -84.5 0 -97.5 -3 -84.5', C.purpleLight, ' stroke="none"'))
    s.push(P('0 -97.5 13 -84.5 18 -87.5', C.purpleDark))
    s.push(O(0, -98.5, 1.7, C.glow, ' stroke-width="1.5"'))
    s.push(D('M-0.9 -101.6H0.9V-100H3V-98.6H0.9V-97.2H-0.9V-98.6H-3V-100H-0.9Z', C.glow, ' stroke-width="1.2"'))
    return s.join('')
  }

  // 宽高为含描边的外接尺寸；主地标仅圣马可钟楼。
  var BOX = {}
  BOX['圣马可大教堂'] = { w: 62.0, h: 84.7, main: false }
  BOX['圣马可钟楼'] = { w: 46.0, h: 168.6, main: true }
  BOX['总督宫'] = { w: 62.5, h: 69.5, main: false }
  BOX['叹息桥'] = { w: 61.0, h: 55.3, main: false }
  BOX['安康圣母教堂'] = { w: 62.5, h: 107.7, main: false }
  BOX['凤凰歌剧院'] = { w: 62.5, h: 71.3, main: false }
  BOX['学院美术馆'] = { w: 63.0, h: 71.2, main: false }
  BOX['黄金宫'] = { w: 60.0, h: 67.3, main: false }
  BOX['圣乔治马焦雷钟楼'] = { w: 45.0, h: 108.5, main: false }
  BOX['穆拉诺钟楼'] = { w: 43.0, h: 103.7, main: false }

  var ALIASES = Object.freeze({
    '圣马可教堂': '圣马可大教堂', '圣马可大殿': '圣马可大教堂',
    '钟楼': '圣马可钟楼', '圣马可塔': '圣马可钟楼',
    '总督府': '总督宫', '道奇宫': '总督宫',
    '萨卢特教堂': '安康圣母教堂', '安康圣母圣殿': '安康圣母教堂',
    '凤凰剧院': '凤凰歌剧院', '费尼切剧院': '凤凰歌剧院',
    '学院画廊': '学院美术馆',
    '圣乔治钟楼': '圣乔治马焦雷钟楼', '圣乔治马焦雷教堂': '圣乔治马焦雷钟楼',
    '穆拉诺教堂': '穆拉诺钟楼'
  })

  function wrap(name, body) {
    return '<g data-venice-landmark="' + name + '" data-venice-part="a" data-origin="ground" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + body + '</g>'
  }
  function countShapes(body) { return (body.match(/<(?:rect|polygon|path|circle|ellipse)\b/g) || []).length }

  var art = {}
  var meta = {}
  Object.keys(RAW).forEach(function (name) {
    var drawOne = function (g) {
      var svg = wrap(name, RAW[name]())
      if (g && typeof g === 'object' && 'innerHTML' in g) g.innerHTML = svg
      return svg
    }
    drawOne.landmark = name
    art[name] = drawOne
    var box = BOX[name]
    meta[name] = Object.freeze({ w: box.w, h: box.h, main: box.main, shapes: countShapes(RAW[name]()) })
  })
  Object.freeze(art)
  Object.freeze(meta)

  function resolve(name) {
    var key = typeof name === 'string' ? name.trim() : ''
    if (art[key]) return key
    return ALIASES[key] || ''
  }
  function render(name) {
    var key = resolve(name)
    return key ? art[key](null, key) : ''
  }
  // 同时兼容 draw(g, name) 与 draw(name)。
  function draw(g, name) {
    if (g == null || typeof g === 'string') {
      if (typeof g === 'string') name = g
      g = null
    }
    var svg = render(name)
    if (g && typeof g === 'object' && 'innerHTML' in g) {
      if (svg) g.innerHTML = svg
      return g
    }
    return svg
  }
  function has(name) { return resolve(name) !== '' }

  var API = Object.freeze({
    part: 'a',
    render: render,
    draw: draw,
    has: has,
    names: Object.freeze(Object.keys(RAW)),
    aliases: ALIASES,
    art: art,
    meta: meta
  })
  root.VENICE_LANDMARKS_A = API
  if (typeof module === 'object' && module.exports) module.exports = API
})(typeof globalThis !== 'undefined' ? globalThis : this)
