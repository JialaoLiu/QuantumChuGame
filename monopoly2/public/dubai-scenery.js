(function () {
  'use strict'
  // Unified-style Dubai overlay. The black/navy slab, streets, Shanghai river and dim blue
  // city blocks are drawn first by slab()/city(g). This file only adds sparse flat roofs,
  // wind towers, palms, quiet sand patches and a few same-palette water glints on top.
  var NS = 'http://www.w3.org/2000/svg'
  var HW = 64, HH = 32
  var DARK = '#0b1020', SAND = '#5a4452'
  var CITY_COLS = ['#33406a', '#49527c', '#315171']
  var RIVER_EDGE = '#1c4170', RIVER_FILL = '#16355f', RIPPLE_A = '#3a6ea8', RIPPLE_B = '#2f5c92'
  var ON = '#ffe9ad'

  function fmt(v) { return Math.round(v * 100) / 100 }
  function num(v, fallback) { var n = parseFloat(v); return isFinite(n) ? n : fallback }
  function mix(a, b, t) {
    function rgb(s) { return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)] }
    var x = rgb(a), y = rgb(b), o = '#'
    for (var i = 0; i < 3; i++) { var v = Math.round(x[i] + (y[i] - x[i]) * t).toString(16); o += v.length < 2 ? '0' + v : v }
    return o
  }
  function polyD(pts) {
    var d = 'M' + fmt(pts[0][0]) + ' ' + fmt(pts[0][1])
    for (var i = 1; i < pts.length; i++) d += 'L' + fmt(pts[i][0]) + ' ' + fmt(pts[i][1])
    return d + 'Z'
  }
  function faceCols(col) {
    var sand = col === SAND
    return { l: mix(col, DARK, .46), r: mix(col, DARK, .26), t: sand ? mix(col, '#ffffff', .22) : mix(col, '#ffffff', .85) }
  }
  function boxFaces(x, y, w, h) {
    var d = w / 2
    return {
      l: polyD([[x - w, y], [x, y + d], [x, y + d - h], [x - w, y - h]]),
      r: polyD([[x, y + d], [x + w, y], [x + w, y - h], [x, y + d - h]]),
      t: polyD([[x, y - d - h], [x + w, y - h], [x, y + d - h], [x - w, y - h]])
    }
  }
  // Same window lattice as the Shanghai box(): tiny dim lit panes plus dark unlit panes.
  function boxWindows(x, y, w, h, seed, lit) {
    var d = w / 2, nx = w > 15 ? 3 : 2, ny = Math.max(2, Math.floor(h / 10)), on = '', off = ''
    for (var si = 0; si < 2; si++) {
      var side = si ? 1 : -1
      for (var a = 0; a < nx; a++) for (var b = 0; b < ny; b++) {
        var u = (a + .28) / nx, u2 = (a + .78) / nx, v = ((b + .35) / ny) * h, v2 = ((b + .8) / ny) * h
        function X(t) { return x + (side < 0 ? -w + t * w : w - t * w) }
        function Y(t, q) { return y + t * d - q }
        var q = 'M' + fmt(X(u)) + ' ' + fmt(Y(u, v)) + 'L' + fmt(X(u2)) + ' ' + fmt(Y(u2, v)) + 'L' + fmt(X(u2)) + ' ' + fmt(Y(u2, v2)) + 'L' + fmt(X(u)) + ' ' + fmt(Y(u, v2)) + 'Z'
        seed = seed * 16807 % 2147483647
        if (seed / 2147483647 < lit) on += q; else off += q
      }
    }
    return { on: on, off: off }
  }
  function wallSlot(x, y, w, side, u1, u2, v1, v2) {
    if (!side) return polyD([[x - w + u1 * w, y + u1 * w * .5 - v1], [x - w + u2 * w, y + u2 * w * .5 - v1], [x - w + u2 * w, y + u2 * w * .5 - v2], [x - w + u1 * w, y + u1 * w * .5 - v2]])
    return polyD([[x + u1 * w, y + w * .5 - u1 * w * .5 - v1], [x + u2 * w, y + w * .5 - u2 * w * .5 - v1], [x + u2 * w, y + w * .5 - u2 * w * .5 - v2], [x + u1 * w, y + w * .5 - u1 * w * .5 - v2]])
  }
  function hash(c, r, salt) {
    var h = (Math.imul(c + 17, 374761393) + Math.imul(r + 31, 668265263) + Math.imul((salt | 0) + 1, 1442695041)) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
    return h >>> 0
  }
  function h01(c, r, salt) { return hash(c, r, salt) / 4294967296 }
  function make(parent, tag, attrs) {
    if (!parent || typeof parent.appendChild !== 'function') throw new TypeError('DubaiScenery: expected an SVG group')
    var doc = parent.ownerDocument || (typeof document !== 'undefined' ? document : null)
    if (!doc || typeof doc.createElementNS !== 'function') throw new TypeError('DubaiScenery: SVG document unavailable')
    var node = doc.createElementNS(NS, tag)
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, String(attrs[k]))
    parent.appendChild(node)
    return node
  }
  function path(parent, d, fill, extra) { return make(parent, 'path', Object.assign({ d: d, fill: fill || 'none' }, extra || {})) }
  function geometry(target, info) {
    var m = 24, cy = null, r0 = null, src = info && typeof info === 'object' ? (info.map || info) : null
    if (src) { m = num(src.m, m); cy = num(src.cy !== undefined ? src.cy : src.CY, null); r0 = num(src.r0 !== undefined ? src.r0 : src.R0, null) }
    if (target && typeof target.getAttribute === 'function') {
      m = num(target.getAttribute('data-m'), m); cy = num(target.getAttribute('data-cy'), cy); r0 = num(target.getAttribute('data-r0'), r0)
    }
    if (!(m > 0) || !isFinite(m)) m = 24
    if (!(cy > 0) || !isFinite(cy)) cy = m * HH
    if (!(r0 > 0) || !isFinite(r0)) r0 = (m + 1) * HW + 16
    return { m: m, cy: cy, r: r0 }
  }
  function readJson(node, attr, fallback) {
    if (!node || typeof node.getAttribute !== 'function') return fallback
    var raw = node.getAttribute(attr)
    if (!raw) return fallback
    try { var v = JSON.parse(raw); return Array.isArray(v) ? v : fallback } catch (e) { return fallback }
  }
  function readCells(target, m) {
    var list = readJson(target, 'data-cells', null), set = new Set(), ordered = []
    if (list) {
      for (var i = 0; i < list.length; i++) {
        var it = list[i]
        if (!Array.isArray(it) || it.length < 2) continue
        var c = Number(it[0]), r = Number(it[1]); if (isFinite(c) && isFinite(r)) { set.add(c + ',' + r); ordered.push([c, r]) }
      }
      set.list = ordered
      return set
    }
    // Fallback for direct legacy calls without data-cells: approximate tile ring and inward spurs.
    for (var c0 = 0; c0 < m; c0++) for (var r0 = 0; r0 < m; r0++) {
      if (c0 === 0 || r0 === 0 || c0 === m - 1 || r0 === m - 1 ||
        (r0 === 2 && c0 >= 6 && c0 <= m - 11) || (r0 === 21 && c0 >= 10 && c0 <= 17) ||
        (c0 === 2 && r0 >= 9 && r0 <= 16)) { set.add(c0 + ',' + r0); ordered.push([c0, r0]) }
    }
    set.list = ordered
    return set
  }
  function zoneKey(name) {
    var s = String(name || '').toLowerCase()
    if (/palm|island|atlantis|oasis|棕榈/.test(s)) return 'palm'
    if (/old|老城/.test(s)) return 'oldtown'
    if (/desert|沙漠/.test(s)) return 'desert'
    if (/down|市中心/.test(s)) return 'downtown'
    return s
  }
  function readZones(target, cellList) {
    var zones = readJson(target, 'data-zones', []), cells = new Set(), regions = {}, seen = {}
    function add(c, r, name) {
      if (!isFinite(c) || !isFinite(r)) return
      cells.add(c + ',' + r)
      var key = zoneKey(name); if (!key) return
      if (!regions[key]) { regions[key] = []; seen[key] = {} }
      var id = c + ',' + r; if (!seen[key][id]) { seen[key][id] = 1; regions[key].push([c, r]) }
    }
    // Raw zones are a per-cell string list parallel to data-cells; interface may normalize to objects.
    if (zones.length && typeof zones[0] === 'string') {
      if (cellList) for (var si = 0; si < zones.length && si < cellList.length; si++) add(cellList[si][0], cellList[si][1], zones[si])
    } else {
      for (var i = 0; i < zones.length; i++) {
        var z = zones[i]; if (!z || typeof z !== 'object') continue
        var name = z.name || z.id || z.kind || z.type || '', list = Array.isArray(z.cells) ? z.cells : null
        if (!list) continue
        for (var k = 0; k < list.length; k++) {
          var p = list[k], c, r
          if (Array.isArray(p) && p.length >= 2) { c = Number(p[0]); r = Number(p[1]) }
          else if (typeof p === 'number' && cellList) {
            // Some normalized zone payloads carry cell indices into data-cells.
            var order = p >= 0 && p < cellList.length ? p : p - 1
            if (order >= 0 && order < cellList.length) { c = cellList[order][0]; r = cellList[order][1] }
          } else if (p && typeof p === 'object' && isFinite(p.c) && isFinite(p.r)) { c = Number(p.c); r = Number(p.r) }
          else if (Array.isArray(p) && p.length === 1 && typeof p[0] === 'number' && cellList) {
            var only = p[0], ord = only >= 0 && only < cellList.length ? only : only - 1
            if (ord >= 0 && ord < cellList.length) { c = cellList[ord][0]; r = cellList[ord][1] }
          }
          if (c !== undefined) add(c, r, name)
        }
      }
    }
    // Keep only a sparse, evenly spread sample of palm trees for the block-level accents (max 6 clusters).
    var region = regions.palm || [], palms = [], take = Math.min(6, region.length)
    for (var s = 0; s < take; s++) { var at = Math.min(region.length - 1, Math.floor((s + .5) * region.length / take)); palms.push(region[at]) }
    return { cells: cells, palms: palms, regions: regions }
  }
  function diamondD(cx, cy, rx, ry) { return polyD([[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]]) }
  // Water and sand accents are derived only from zone cells, never from a hard-coded old map.
  function regionGround(root, m, cy, regions) {
    var HWd = HW, HHd = HH, riverA = '', riverB = '', palmA = '', palmB = '', edgeD = '', fillD = '', palmRings = '', oldOut = '', oldFill = ''
    function center(c, r) { return [(c - r) * HWd, (c + r) * HHd - cy] }
    var palm = regions.palm || []
    if (palm.length >= 3) {
      var pset = {}; for (var pi = 0; pi < palm.length; pi++) pset[palm[pi][0] + ',' + palm[pi][1]] = 1
      for (var p = 0; p < palm.length; p++) {
        var pc = palm[p], pt = center(pc[0], pc[1])
        // Outer rind (#1c4170) and inner water (#16355f) are layered flat unions; no internal outlines.
        edgeD += diamondD(pt[0], pt[1], HWd + 38, HHd + 19)
        fillD += diamondD(pt[0], pt[1], HWd + 31, HHd + 15.5)
        var dirs = [[1, 0, 64, 32], [-1, 0, -64, -32], [0, 1, -64, 32], [0, -1, 64, -32]]
        for (var di = 0; di < 4; di++) {
          var d = dirs[di], nc = pc[0] + d[0], nr = pc[1] + d[1]
          if (pset[nc + ',' + nr]) continue
          var wx = pt[0] + d[2] * .63, wy = pt[1] + d[3] * .63
          // small ripples in the exposed water ring, kept clear of the cell centre
          var wave = 'M' + fmt(wx - 8) + ' ' + fmt(wy) + 'q4 -2.6 8 0t8 0'
          if ((pi + di) % 2 === 0) palmA += wave; else palmB += wave
          palmRings += '1'
        }
      }
    }
    // Old town: find its main street rectangle in logical space, then run a narrow creek through
    // the central open row-pair; existing cross-street cells become bridges above the band.
    var old = regions.oldtown || []
    if (old.length >= 12) {
      var setO = {}, rowCount = {}
      for (var oi = 0; oi < old.length; oi++) { var oc = old[oi]; setO[oc[0] + ',' + oc[1]] = 1; rowCount[oc[1]] = (rowCount[oc[1]] || 0) + 1 }
      var rows = Object.keys(rowCount).map(Number).sort(function (a, b) { return a - b }), best = [], cur = []
      for (var ri = 0; ri < rows.length; ri++) {
        var rr0 = rows[ri]
        if (rowCount[rr0] >= 3) { if (cur.length && rr0 === cur[cur.length - 1] + 1) cur.push(rr0); else { if (cur.length > best.length) best = cur.slice(); cur = [rr0] } }
      }
      if (cur.length > best.length) best = cur.slice()
      if (best.length >= 3) {
        var rMin = best[0], rMax = best[best.length - 1], colCount = {}
        for (var oj = 0; oj < old.length; oj++) { var oq = old[oj]; if (oq[1] >= rMin && oq[1] <= rMax) colCount[oq[0]] = (colCount[oq[0]] || 0) + 1 }
        var colsD = Object.keys(colCount).map(Number).filter(function (c) { return colCount[c] >= 2 }).sort(function (a, b) { return a - b })
        if (colsD.length >= 2) {
          var cMin = colsD[0], cMax = colsD[colsD.length - 1], midRow = (rMin + rMax) / 2, bestR = rMin, bestGap = -1, bestDist = 999
          for (var rp = rMin; rp < rMax; rp++) {
            var gap = 0; for (var cc = cMin; cc <= cMax; cc++) if (!setO[cc + ',' + rp] && !setO[cc + ',' + (rp + 1)]) gap++
            var dist = Math.abs(rp + .5 - midRow)
            if (gap > bestGap || (gap === bestGap && dist < bestDist)) { bestGap = gap; bestR = rp; bestDist = dist }
          }
          if (bestGap >= 2) {
            var rCreek = bestR + .5, cStart = cMin - 1.6, cEnd = cMax + 1.6
            var a0 = center(cStart, rCreek), a1 = center(cEnd, rCreek)
            oldOut = 'M' + fmt(a0[0]) + ' ' + fmt(a0[1]) + 'L' + fmt(a1[0]) + ' ' + fmt(a1[1])
            oldFill = oldOut
            // A few same-palette ripple dashes, offset along the vertical screen axis like Shanghai's river.
            var bx0 = a0[0], by0 = a0[1], bx1 = a1[0], by1 = a1[1], dy = 8
            riverA += 'M' + fmt(bx0) + ' ' + fmt(by0 - dy) + 'L' + fmt(bx1) + ' ' + fmt(by1 - dy) + 'M' + fmt(bx0 + 18) + ' ' + fmt(by0 + dy + 4) + 'L' + fmt(bx1 - 8) + ' ' + fmt(by1 + dy + 4)
            riverB += 'M' + fmt(bx0 + 6) + ' ' + fmt(by0 - dy - 6) + 'L' + fmt(bx1 - 10) + ' ' + fmt(by1 - dy - 6) + 'M' + fmt(bx0) + ' ' + fmt(by0 + dy) + 'L' + fmt(bx1) + ' ' + fmt(by1 + dy)
          }
        }
      }
    }
    if (edgeD) path(root, edgeD, RIVER_EDGE)
    if (fillD) path(root, fillD, RIVER_FILL)
    if (oldOut) path(root, oldOut, 'none', { stroke: RIVER_EDGE, 'stroke-width': 42, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    if (oldFill) path(root, oldFill, 'none', { stroke: RIVER_FILL, 'stroke-width': 32, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    if (palmA) path(root, palmA, 'none', { stroke: RIPPLE_A, 'stroke-width': 1.6, 'stroke-linecap': 'round' })
    if (palmB) path(root, palmB, 'none', { stroke: RIPPLE_B, 'stroke-width': 1.6, 'stroke-linecap': 'round' })
    if (riverA) path(root, riverA, 'none', { stroke: RIPPLE_A, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-dasharray': '10 26 5 34' })
    if (riverB) path(root, riverB, 'none', { stroke: RIPPLE_B, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-dasharray': '12 30 4 32' })
    // Desert zone: only little dark-sand flecks around exposed street edges; no large dune/base.
    var desert = regions.desert || [], sandD = ''
    if (desert.length) {
      var dset = {}; for (var xi = 0; xi < desert.length; xi++) dset[desert[xi][0] + ',' + desert[xi][1]] = 1
      var sdirs = [[1, 0, 64, 32], [-1, 0, -64, -32], [0, 1, -64, 32], [0, -1, 64, -32]]
      for (var xj = 0; xj < desert.length; xj++) {
        var dc = desert[xj], dt = center(dc[0], dc[1])
        for (var dj = 0; dj < 4; dj++) {
          var sd = sdirs[dj]; if (dset[(dc[0] + sd[0]) + ',' + (dc[1] + sd[1])]) continue
          if (hash(dc[0] * 4 + dj, dc[1], 177) % 100 >= 38) continue
          var sx = dt[0] + sd[2] * .63, sy = dt[1] + sd[3] * .63
          sandD += polyD([[sx - 17, sy], [sx - 3, sy - 8], [sx + 16, sy - 2], [sx + 4, sy + 8]])
        }
      }
    }
    if (sandD) path(root, sandD, SAND, { opacity: '.27' })
    return { palmCells: palm.length, oldtownCells: old.length, desertCells: desert.length, palmWaves: palmRings.length, oldtownBand: !!oldOut }
  }
  function clearNode(node) { while (node && node.firstChild) node.removeChild(node.firstChild) }
  function hostFor(target, role) {
    if (!target || typeof target.appendChild !== 'function') return null
    var tag = String(target.localName || target.tagName || '').toLowerCase()
    if (tag !== 'svg') { clearNode(target); return target }
    var doc = target.ownerDocument || (typeof document !== 'undefined' ? document : null); if (!doc) return null
    var kids = target.childNodes || target.children || [], existing = null, i, el
    for (i = 0; i < kids.length; i++) { el = kids[i]; if (el.nodeType !== 3 && typeof el.getAttribute === 'function' && el.getAttribute('data-dubai-scenery') === role) { existing = el; break } }
    if (existing) { clearNode(existing); return existing }
    existing = doc.createElementNS(NS, 'g'); existing.setAttribute('data-dubai-scenery', role); existing.setAttribute('pointer-events', 'none'); existing.setAttribute('aria-hidden', 'true')
    // Legacy SVG-root calls: add only our own transparent layer after the slab, before lots.
    var slabAt = -1, firstNonDef = -1
    for (i = 0; i < kids.length; i++) { el = kids[i]; if (el.nodeType === 3) continue; var t = String(el.localName || el.tagName || '').toLowerCase(); if (t === 'defs') continue; if (firstNonDef < 0) firstNonDef = i; if (typeof el.getAttribute === 'function' && el.getAttribute('id') === 'gSlab') slabAt = i }
    var ref = null
    for (i = slabAt >= 0 ? slabAt + 1 : Math.max(0, firstNonDef); i < kids.length; i++) { el = kids[i]; if (el.nodeType === 3) continue; if (!(typeof el.getAttribute === 'function' && el.getAttribute('data-dubai-scenery'))) { ref = el; break } }
    if (typeof target.insertBefore === 'function') target.insertBefore(existing, ref || null); else target.appendChild(existing)
    return existing
  }

  // Sparse flat-roof / wind-tower / palm accents placed only where Shanghai city(g) left gaps.
  function accentLayer(root, m, used, zones, outer) {
    var marks = {}
    var layers = { base: {}, slab: {}, tower: {} }
    var onD = '', offD = '', vents = '', sandPatches = '', waterBasins = '', rippleA = '', rippleB = ''
    var desertSet = {}; if (zones.regions && zones.regions.desert) for (var dz = 0; dz < zones.regions.desert.length; dz++) desertSet[zones.regions.desert[dz][0] + ',' + zones.regions.desert[dz][1]] = 1
    function nearDesert(c, r) { for (var dd = -2; dd <= 2; dd++) for (var ee = -2; ee <= 2; ee++) if (desertSet[(c + dd) + ',' + (r + ee)]) return true; return false }
    var palms = { trunk: '', dark: '', light: '' }
    var palmDark = mix('#278676', DARK, .42), palmLight = mix('#50cbad', DARK, .58), trunkCol = mix('#ceb599', DARK, .58)
    function putCol(layer, col, f) {
      if (!layers[layer][col]) layers[layer][col] = { l: '', r: '', t: '' }
      var a = layers[layer][col]; a.l += f.l; a.r += f.r; a.t += f.t
    }
    function palmAt(x, y, h) {
      var cx = x + h * .05, cy = y - h, top = cy + 1.2
      palms.trunk += 'M' + fmt(x - 1.3) + ' ' + fmt(y) + 'Q' + fmt(x + 1.9) + ' ' + fmt(y - h * .5) + ' ' + fmt(cx - 1) + ' ' + fmt(cy) + 'L' + fmt(cx + 1.4) + ' ' + fmt(cy) + 'Q' + fmt(x + 4) + ' ' + fmt(y - h * .48) + ' ' + fmt(x + 2) + ' ' + fmt(y) + 'Z'
      palms.dark += 'M' + fmt(cx) + ' ' + fmt(top) + 'Q' + fmt(cx - h * .3) + ' ' + fmt(top - h * .26) + ' ' + fmt(cx - h * .57) + ' ' + fmt(top + h * .07) + 'Q' + fmt(cx - h * .28) + ' ' + fmt(top + h * .015) + ' ' + fmt(cx) + ' ' + fmt(top + 1.4) + 'Z' +
        'M' + fmt(cx) + ' ' + fmt(top) + 'Q' + fmt(cx - h * .23) + ' ' + fmt(top - h * .34) + ' ' + fmt(cx - h * .46) + ' ' + fmt(top - h * .32) + 'Q' + fmt(cx - h * .2) + ' ' + fmt(top - h * .11) + ' ' + fmt(cx) + ' ' + fmt(top) + 'Z' +
        'M' + fmt(cx) + ' ' + fmt(top) + 'Q' + fmt(cx + h * .04) + ' ' + fmt(top - h * .33) + ' ' + fmt(cx) + ' ' + fmt(top - h * .55) + 'Q' + fmt(cx + h * .17) + ' ' + fmt(top - h * .29) + ' ' + fmt(cx + 1.2) + ' ' + fmt(top) + 'Z' +
        'M' + fmt(cx) + ' ' + fmt(top) + 'Q' + fmt(cx + h * .16) + ' ' + fmt(top - h * .38) + ' ' + fmt(cx + h * .44) + ' ' + fmt(top - h * .32) + 'Q' + fmt(cx + h * .25) + ' ' + fmt(top - h * .09) + ' ' + fmt(cx + 1.4) + ' ' + fmt(top + 1) + 'Z' +
        'M' + fmt(cx) + ' ' + fmt(top) + 'Q' + fmt(cx + h * .35) + ' ' + fmt(top - h * .24) + ' ' + fmt(cx + h * .59) + ' ' + fmt(top + h * .09) + 'Q' + fmt(cx + h * .28) + ' ' + fmt(top + h * .02) + ' ' + fmt(cx) + ' ' + fmt(top + 1.4) + 'Z'
      palms.light += 'M' + fmt(cx) + ' ' + fmt(top) + 'Q' + fmt(cx - h * .12) + ' ' + fmt(top - h * .3) + ' ' + fmt(cx - h * .29) + ' ' + fmt(top - h * .38) + 'Q' + fmt(cx - h * .12) + ' ' + fmt(top - h * .14) + ' ' + fmt(cx) + ' ' + fmt(top) + 'Z' +
        'M' + fmt(cx) + ' ' + fmt(top) + 'Q' + fmt(cx + h * .11) + ' ' + fmt(top - h * .31) + ' ' + fmt(cx + h * .28) + ' ' + fmt(top - h * .37) + 'Q' + fmt(cx + h * .13) + ' ' + fmt(top - h * .12) + ' ' + fmt(cx + 1) + ' ' + fmt(top) + 'Z'
    }
    function addBuilding(x, y, w, h, col, seed, style, towerCol) {
      putCol('base', col, boxFaces(x, y, w, h))
      var win = boxWindows(x, y, w, h, seed, .12); onD += win.on; offD += win.off
      var topY = y - h
      // A low flat roof lip; this is the quiet Dubai variation on the Shanghai square block.
      putCol('slab', col, boxFaces(x, topY, w * .68, 2.4))
      if (style > .62) {
        var w2 = 4.1 + h01(Math.round(x), Math.round(y), 31) * 2.4
        var h2 = 12 + h01(Math.round(x), Math.round(y), 32) * 11
        var ox = (h01(Math.round(x), Math.round(y), 33) - .5) * w * .36
        var baseT = topY - 2.4
        putCol('tower', towerCol || col, boxFaces(x + ox, baseT, w2, h2))
        var v2 = h2 - 2, v1 = v2 - Math.min(8, h2 * .42)
        vents += wallSlot(x + ox, baseT, w2, 0, .22, .42, v2, v1) + wallSlot(x + ox, baseT, w2, 0, .6, .8, v2, v1) + wallSlot(x + ox, baseT, w2, 1, .22, .42, v2, v1) + wallSlot(x + ox, baseT, w2, 1, .6, .8, v2, v1)
      }
    }
    if (!outer) {
      // Recreate the exact z progression of Shanghai city(g); only cells where it drew no
      // box because of z%10<3 are eligible, so accents never stack on base boxes.
      var z = 7, gaps = [], idx = 0
      for (var q = 2; q < m * 2 - 1; q++) for (var c = 1; c < m; c++) {
        var R = q - c
        if (R < 1 || R >= m || used.has(c + ',' + R)) continue
        var x = (c - R) * HW, yy = (c + R) * HH
        z = z * 16807 % 2147483647
        if (Math.abs(yy - (m * HH) + x * .36) < 92) continue
        if (z % 10 < 3) gaps.push({ z: z, x: x, y: yy + 4 - m * HH, c: c, R: R })
      }
      for (var i = 0; i < gaps.length; i++) {
        var g = gaps[i]
        if (zones.cells.has(g.c + ',' + g.R)) continue
        if (i % 3 === 0) {
          var col = CITY_COLS[Math.abs(g.z % 997) % 3]
          var sandHere = (i * 7 + 11) % 9 === 0 || (nearDesert(g.c, g.R) && i % 2 === 0)
          if (sandHere) col = SAND
          var w = 14 + (g.z % 9), h = 18 + (g.z % 31), s = g.z % 997
          var isTower = hash(g.c, g.R, 19) % 100 < 42
          var style = isTower ? .75 : .2
          var towerCol = hash(g.c, g.R, 23) % 100 < 58 ? SAND : CITY_COLS[(Math.abs(s) + 1) % 3]
          addBuilding(g.x, g.y, w, h, col, s * 977 + h, style, towerCol)
        } else if (i % 7 === 1) {
          // A tiny dark-sand courtyard with a palm pair, never a large dune or round plinth.
          var sx = g.x + (h01(g.c, g.R, 41) - .5) * 12, sy = g.y + 2
          sandPatches += polyD([[sx - 24, sy], [sx - 5, sy - 10], [sx + 22, sy - 3], [sx + 13, sy + 8], [sx - 12, sy + 9]])
          palmAt(sx - 8 + h01(g.c, g.R, 42) * 5, sy + 2, 26 + h01(g.c, g.R, 43) * 11)
          palmAt(sx + 11 - h01(g.c, g.R, 44) * 6, sy - 1, 22 + h01(g.c, g.R, 45) * 10)
        } else if (i % 19 === 5) {
          // Very small canal-like basin using the exact Shanghai river palette.
          var wx = g.x, wy = g.y - 1, ww = 21, wh = 9
          waterBasins += polyD([[wx - ww, wy], [wx - 2, wy - wh], [wx + ww, wy - 1], [wx + 2, wy + wh]])
          rippleA += 'M' + fmt(wx - 12) + ' ' + fmt(wy - 1) + 'l' + fmt(12) + ' ' + fmt(-3) + 'M' + fmt(wx + 1) + ' ' + fmt(wy + 2) + 'l' + fmt(9) + ' ' + fmt(-2)
          rippleB += 'M' + fmt(wx - 3) + ' ' + fmt(wy - 3) + 'l' + fmt(10) + ' ' + fmt(-2) + 'M' + fmt(wx - 10) + ' ' + fmt(wy + 2) + 'l' + fmt(5) + ' ' + fmt(-1)
        }
      }
      for (var zi = 0; zi < zones.palms.length; zi++) {
        var zp = zones.palms[zi], zx = (zp[0] - zp[1]) * HW, zy = (zp[0] + zp[1] - m) * HH + 2
        palmAt(zx - 7, zy, 24 + (zi % 3) * 3); palmAt(zx + 7, zy - 1, 21 + (zi % 2) * 4)
      }
    } else {
      // Front overlay: the Shanghai outer background is dimmer (.52 × .5); fill only a few
      // gaps it left on its own lattice, with the same squat blocks, wind towers and palms.
      var ogaps = []
      for (var u = -9; u <= m + 9; u += 2) for (var v = -9; v <= m + 9; v += 2) {
        if (Math.min(u, v, m - u, m - v) > -2) continue
        var ox0 = (u - v) * HW, oy0 = (u + v) * HH, oz = ((u + 18) * 971 + (v + 18) * 3137) % 127
        if (oz % 5 === 1 || oz % 4 !== 0) continue
        ogaps.push({ x: ox0, y: oy0 - m * HH, z: oz, u: u, v: v })
      }
      var oi = 0
      for (var k = 0; k < ogaps.length; k++) {
        var og = ogaps[k]
        if (k % 4 === 0) {
          oi++
          var ow = 24 + (og.z % 14), oh = Math.min(62, 21 + (og.z % 64)), os = og.z + 2
          var ocol = CITY_COLS[Math.abs(os) % 3]; if (oi % 9 === 0) ocol = SAND
          var otow = hash(og.u, og.v, 61) % 100 < 45
          addBuilding(og.x, og.y, ow, oh, ocol, os * 977 + oh, otow ? .78 : .18, otow && oi % 2 ? SAND : CITY_COLS[(Math.abs(os) + 1) % 3])
        } else if (k % 11 === 3) {
          var px = og.x + (h01(og.u, og.v, 71) - .5) * 22, py = og.y + 4
          palmAt(px - 9, py, 30 + h01(og.u, og.v, 72) * 11); palmAt(px + 10, py - 2, 25 + h01(og.u, og.v, 73) * 10)
        }
      }
    }
    return { layers: layers, onD: onD, offD: offD, vents: vents, sandPatches: sandPatches, waterBasins: waterBasins, rippleA: rippleA, rippleB: rippleB, palms: palms, palmDark: palmDark, palmLight: palmLight, trunkCol: trunkCol }
  }

  function drawOverlay(target, role, info) {
    var host = hostFor(target, role); if (!host) return false
    var geo = geometry(target, info), m = geo.m, cy = geo.cy
    var wrap = make(host, 'g', { 'data-dubai-scenery': role, 'aria-hidden': 'true', 'pointer-events': 'none' })
    var root = make(wrap, 'g', { transform: 'translate(0 ' + fmt(cy) + ')' })
    var used = readCells(target, m), zones = readZones(target, used.list), outer = role === 'front'
    var regionStats = null
    if (!outer) regionStats = regionGround(root, m, cy, zones.regions || {})
    var art = accentLayer(root, m, used, zones, outer)
    var alpha = outer ? .28 : .5
    // Flat sand patches sit under the sparse accents (shrubs/courtyards, never dunes).
    if (art.sandPatches) path(root, art.sandPatches, SAND, { opacity: outer ? '.14' : '.26' })
    if (art.waterBasins) {
      path(root, art.waterBasins, RIVER_FILL, { stroke: RIVER_EDGE, 'stroke-width': 3, 'stroke-linejoin': 'round' })
      path(root, art.rippleA, 'none', { stroke: RIPPLE_A, 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: '.8' })
      path(root, art.rippleB, 'none', { stroke: RIPPLE_B, 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: '.8' })
    }
    var boxG = make(root, 'g', { opacity: alpha })
    var order = ['base', 'slab', 'tower']
    for (var li = 0; li < order.length; li++) {
      var layer = art.layers[order[li]]
      for (var col in layer) {
        if (!Object.prototype.hasOwnProperty.call(layer, col)) continue
        var f = faceCols(col), a = layer[col]
        if (a.l) path(boxG, a.l, f.l)
        if (a.r) path(boxG, a.r, f.r)
        if (a.t) path(boxG, a.t, f.t)
      }
    }
    if (art.offD) path(boxG, art.offD, DARK, { opacity: '.55' })
    if (art.onD) path(boxG, art.onD, ON)
    if (art.vents) path(boxG, art.vents, '#111930', { opacity: '.8' })
    if (art.palms.trunk) {
      var pg = make(root, 'g', { opacity: outer ? '.28' : '.56' })
      path(pg, art.palms.trunk, art.trunkCol)
      path(pg, art.palms.dark, art.palmDark)
      path(pg, art.palms.light, art.palmLight)
    }
    return true
  }

  function ground(target, info) { return drawOverlay(target, 'ground', info) }
  function front(target, info) { return drawOverlay(target, 'front', info) }
  var scenery = { ground: ground, front: front }
  globalThis.DubaiScenery = scenery
  globalThis.DubaiBackdropB = { drawGround: ground, drawAmbient: front }
})()
