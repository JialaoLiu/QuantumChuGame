// 只负责画。地形画在小块画布上缓存，碎了哪块才重画哪块。
import { CW, CH, COLS, MAPW, ROWS, cx, cy, neigh } from './core.js';
import { AWAKE, HUES, ELEMENTS } from './data.js';
const TAU = Math.PI * 2, BW = CW * 8, BH = CH * 8, R = CW / Math.sqrt(3);
const hue = n => HUES[(Math.max(1, n) - 1) % HUES.length], SAT = .5, hsl = (h, s, l, a = 1) => `hsla(${h},${s * SAT}%,${l}%,${a})`; // 整体收一半饱和度，画面以白灰为主，颜色只是提示
const V = [[0, -1], [.866, -.5], [.866, .5], [0, 1], [-.866, .5], [-.866, -.5]].map(([x, y]) => [x * R, y * R]);
// 邻居 k 对应的那条边（顶点 a→b）
const EDGE = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 1]];
const hex = (g, x, y, k = 1) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + V[i][0] * k, y + V[i][1] * k); g.closePath(); };
const CLEAR = 1.5, DARK = 5.5; // 迷雾：离洞边几格以内全清楚，到几格就只剩黑
const noise = (c, r) => { const v = Math.sin(c * 127.1 + r * 311.7) * 43758.5; return v - Math.floor(v); };
const RGB = HUES.map(([, h, s]) => { const l = .58, a = s * SAT * 1.2 / 100 * Math.min(l, 1 - l); return [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }); });
function sprite(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size / 2); return c; }

export const ZOOM = .71; // 默认看多大一片：1 是以前的大小，越小看得越多
export class View {
  constructor(canvas, game) {
    this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.g = game; this.blocks = new Map; this.spare = []; this.fx = []; this.flash = []; this.texts = []; this.trail = []; this.shake = 0; this.white = 0; this.zoom = this.want = ZOOM; this.jolt = 1; this.lum = 1; this.nums = true; this.pad = [0, 0, 0, 0]; this.t = 0; this.glows = {};
    this.cam = { x: game.ship.x, y: game.ship.y }; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dust = Array.from({ length: 70 }, (_, i) => [noise(i, 1), noise(i, 2), .2 + noise(i, 3) * .5, noise(i, 4)]); this.resize();
  }
  resize() {
    const d = Math.min(devicePixelRatio || 1, 2); this.w = innerWidth; this.h = innerHeight; this.d = d; this.c.width = this.w * d; this.c.height = this.h * d;
    this.scale = Math.max(1, Math.min(1.5, (this.w - (this.w >= 900 ? 400 : 0)) / 760)); this.fine(true);
  }
  // 放大缩小：地形小块的清晰度分两档，换档时一块一块慢慢重画，不会卡
  shine(k) { this.lum = k; this.glows = {}; } // 特效亮度
  magnify(k) { this.want = Math.max(.35, Math.min(2.2, this.want * k)); }
  fine(now) { const r = Math.min(2.5, this.scale * this.d) * (this.want < .62 ? .5 : 1); if (r === this.res && !now) return; this.res = r; for (const b of this.blocks.values()) b.dirty = true; }
  wipe() { for (const b of this.blocks.values()) if (this.spare.length < 60) this.spare.push(b.c); this.blocks.clear(); }
  glow(h, s) { const k = h + '_' + s; return this.glows[k] || (this.glows[k] = sprite(128, (g, m) => { const q = g.createRadialGradient(m, m, 0, m, m, m); q.addColorStop(0, hsl(h, s, 70, .9 * this.lum)); q.addColorStop(.25, hsl(h, s, 60, .35 * this.lum)); q.addColorStop(1, hsl(h, s, 50, 0)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); })); }

  /* ---------- 地形 ---------- */
  touch(c, r) { const x = cx(c, r), y = cy(r); for (const a of [-24, 24]) for (const b of [-24, 24]) { const q = this.blocks.get(Math.floor((x + a) / BW) + ',' + Math.floor((y + b) / BH)); if (q) q.dirty = true; } }
  block(i, j) {
    const key = i + ',' + j; let b = this.blocks.get(key);
    if (!b) { const c = this.spare.pop() || document.createElement('canvas'); b = { c, g: c.getContext('2d'), dirty: true }; this.blocks.set(key, b); }
    b.seen = this.t; return b;
  }
  // 先画从没画过的，再画等得最久的；每帧最多几块
  renew(list) { let n = 5, m = 19; const wait = list.filter(q => q[0].dirty).sort((p, q) => !!p[0].done - !!q[0].done || (p[0].at || 0) - (q[0].at || 0)); for (const [b, i, j] of wait) if (n-- > 0 || (!b.done && m-- > 0)) { const w = Math.ceil(BW * this.res), h = Math.ceil(BH * this.res); if (b.c.width !== w || b.c.height !== h) { b.c.width = w; b.c.height = h; } this.paint(b, i, j); b.dirty = false; b.done = true; b.at = this.t; } }
  paint(b, bi, bj) {
    const vein = [], gems = [], g = b.g, G = this.g, k = this.res, x0 = bi * BW, y0 = bj * BH, cells = [], edge = [], seam = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, b.c.width, b.c.height); g.setTransform(b.c.width / BW, 0, 0, b.c.height / BH, -x0 * b.c.width / BW, -y0 * b.c.height / BH); g.lineJoin = g.lineCap = 'round';
    for (let r = Math.floor(y0 / CH) - 1; r <= (y0 + BH) / CH + 1; r++) for (let c = Math.floor(x0 / CW) - 2; c <= (x0 + BW) / CW + 1; c++) {
      const t = G.type(c, r); if (!t) continue; const x = cx(c, r), y = cy(r), n = t === 9 ? 1 : G.cur.hue[r * COLS + c] + 1; let near = 0;
      neigh(r).forEach(([dx, dy], q) => { const o = G.type(c + dx, r + dy), a = V[EDGE[q][0]], z = V[EDGE[q][1]], line = [x + a[0], y + a[1], x + z[0], y + z[1], n]; if (!o) { near = 1; (t === 9 ? seam : edge).push(line); } });
      cells.push([c, r, x, y, t, n, near]);
    }
    for (const [c, r, x, y, t, n, near] of cells) { // 底色
      const [, h, s] = hue(n), v = noise(c, r), wall = t === 9; hex(g, x, y, 1.03);
      g.fillStyle = wall ? hsl(h, Math.min(20, s), 5.5 + v) : hsl(h, Math.min(46, s * .5 + 8), (near ? 13.5 : 9.5) + v * 2.4); g.fill();
      if (wall) continue; const L = G.cur, i = r * COLS + c;
      if (L.soft[i]) { g.fillStyle = hsl(200, 62, 25 + v * 5); g.fill(); }
      if (L.crack[i]) { const q = L.crack[i]; hex(g, x, y, 1.03); g.fillStyle = hsl(h, s * (.6 + q * .08), 13 + q * 7, .92); g.fill(); hex(g, x, y, .9 - q * .1); g.fillStyle = hsl(h, s * .9, 17 + q * 10.5, .8); g.fill(); } // 受损：越打越亮，从里往外透光
      if (t === 2) vein.push([c, r, h, s]);
      if (t === 3) gems.push([x, y, c, r]);
      if (t === 8) this.heart(g, x, y); else if (t > 3) this.element(g, x, y, t);

    }
    this.veins(g, vein); for (const q of gems) this.shards(g, ...q);
    const draw = (list, w, f) => { let n = 0; g.lineWidth = w; for (const l of list) { if (l[4] !== n) { if (n) g.stroke(); n = l[4]; g.beginPath(); g.strokeStyle = f(hue(n)); } g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); } if (n) g.stroke(); };
    edge.sort((a, z) => a[4] - z[4]);
    draw(seam, 5, q => hsl(q[1], q[2] * .6, 60, .1)); draw(seam, 1.5, q => hsl(q[1], q[2] * .6, 64, .45));
    draw(edge, 15, q => hsl(q[1], q[2], 62, .07)); draw(edge, 8.5, q => hsl(q[1], q[2], 66, .14)); draw(edge, 4.4, q => hsl(q[1], q[2], 74, .34)); draw(edge, 1.9, q => hsl(q[1], Math.min(q[2], 90), 94));
  }
  veins(g, list) { // 矿脉：相邻的矿连成一条发光的线，跟洞口边线同一种画法
    const at = (c, r) => [cx(c, r) + (noise(c, r * 3) - .5) * 9, cy(r) + (noise(c * 5, r) - .5) * 8], on = (c, r) => this.g.type(c, r) === 2;
    const lines = list.map(([c, r, h, s]) => { const p = new Path2D, [x, y] = at(c, r); let any = 0; neigh(r).forEach(([dx, dy], q) => { if (!on(c + dx, r + dy) || (dy && noise(c + dx, r + dy) + noise(c, r) > .85)) return; const o = at(c + dx, r + dy); p.moveTo(x, y); p.lineTo((x + o[0]) / 2, (y + o[1]) / 2); any = 1; }); return [p, x, y, h, s, any, noise(c, r)]; });
    for (const [w, l, a] of [[7, 60, .13], [3.6, 64, .3], [1.3, 80, .95]]) for (const [p, , , h, s] of lines) { g.strokeStyle = hsl(h, s, l, a); g.lineWidth = w; g.stroke(p); }
    for (const [, x, y, h, s, , v] of lines) { const m = 2.6 + v * 1.6; g.beginPath(); g.moveTo(x, y - m * 1.25); g.lineTo(x + m, y); g.lineTo(x, y + m * 1.25); g.lineTo(x - m, y); g.closePath(); g.fillStyle = hsl(h, s * .7, 14); g.fill(); g.strokeStyle = hsl(h, s, 88); g.lineWidth = 1.2; g.stroke(); }
  }
  shards(g, x, y, c, r) { // 晶簇：发光线条勾出来的棱柱，里面一条棱线
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .26; g.drawImage(this.glow(188, 90), x - 20, y - 20, 40, 40); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const f = noise(c, r) > .5 ? -1 : 1, k = .92 + noise(r, c) * .16;
    for (const [px, tilt, len, w] of [[-5.2, -.42, 11, 2.7], [5.4, .5, 9, 2.5], [.2, .04, 17, 3.6]]) {
      g.save(); g.translate(x + f * px * .55, y + 7); g.scale(f * k, k); g.rotate(tilt); const out = () => { g.beginPath(); g.moveTo(-w * .7, 0); g.lineTo(-w, -len * .68); g.lineTo(0, -len); g.lineTo(w, -len * .68); g.lineTo(w * .7, 0); g.closePath(); };
      out(); g.fillStyle = 'hsl(194,39%,17%)'; g.fill(); g.beginPath(); g.moveTo(w * .15, 0); g.lineTo(w * .2, -len * .62); g.lineTo(0, -len); g.lineTo(-w, -len * .68); g.lineTo(-w * .7, 0); g.closePath(); g.fillStyle = 'hsl(189,42%,38%)'; g.fill();
      out(); for (const [q, l, a] of [[4.5, 60, .16], [2.5, 68, .3], [1.15, 90, 1]]) { g.strokeStyle = `hsla(188,49%,${l}%,${a})`; g.lineWidth = q; g.stroke(); } g.restore(); }
  }
  heart(g, x, y) { // 星核：双层六边形裹着一颗四角星
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7; g.drawImage(this.glow(44, 90), x - 26, y - 26, 52, 52); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    hex(g, x, y, .98); g.fillStyle = hsl(40, 40, 11); g.fill(); g.lineWidth = 1.6; g.strokeStyle = hsl(44, 90, 84); g.stroke(); hex(g, x, y, .74); g.lineWidth = .8; g.strokeStyle = hsl(44, 80, 70, .6); g.stroke(); this.star(g, x, y, 7.5); g.fillStyle = '#fffaf0'; g.fill();
  }
  star(g, x, y, m) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i & 1 ? m * .3 : m; g.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k); } g.closePath(); }
  element(g, x, y, t) {
    const h = ELEMENTS[t][1]; hex(g, x, y, .86); g.fillStyle = hsl(h, 70, 16); g.fill(); g.strokeStyle = hsl(h, 95, 66); g.lineWidth = 1.7; g.stroke(); g.strokeStyle = g.fillStyle = hsl(h, 100, 78); g.lineWidth = 1.7; g.beginPath();
    const P = (...q) => q.forEach(([a, b], i) => i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b));
    if (t === 4) { P([0, -7], [4.5, -1], [3.5, 4.5], [0, 6.5], [-3.5, 4.5], [-4.5, 0], [-2, -1.5]); g.closePath(); g.fill(); }
    if (t === 5) { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 6; P([Math.cos(a) * 7, Math.sin(a) * 7], [-Math.cos(a) * 7, -Math.sin(a) * 7]); } g.stroke(); }
    if (t === 6) { P([2, -7], [-4, 1], [-.5, 1], [-2, 7], [4, -1.5], [.5, -1.5]); g.closePath(); g.fill(); }
    if (t === 7) { g.lineWidth = 3; g.arc(x, y - .5, 4.2, Math.PI, 0); g.moveTo(x - 4.2, y); g.lineTo(x - 4.2, y + 5); g.moveTo(x + 4.2, y); g.lineTo(x + 4.2, y + 5); g.stroke(); }
  }

  /* ---------- 小地图：挖到哪亮到哪；按住能看别处 ---------- */
  chart(canvas) {
    this.map = canvas; canvas.width = COLS; canvas.height = ROWS; this.m = canvas.getContext('2d'); this.img = this.m.createImageData(COLS, ROWS); this.been = new Uint8Array(COLS * ROWS);
    this.far = new Float32Array(COLS * ROWS).fill(99); this.haze = new Float32Array(COLS * ROWS).fill(1); this.fog = this.fog || sprite(1, () => { }); this.fog.width = COLS * 2 + 1; this.fog.height = ROWS; this.fx2 = this.fog.getContext('2d'); this.mist = this.fx2.createImageData(COLS * 2 + 1, ROWS); this.stir = 9;
    const s = this.g.ship; this.scout(Math.round(s.x / CW - .5), Math.round(s.y / CH - .5)); this.scout(COLS >> 1, ROWS >> 1); this.mark = 0; for (let i = 0; i < this.haze.length; i++) this.haze[i] = this.veil(i); this.stir = .1;
  }
  /* ---------- 迷雾：离挖开的洞越远越暗，挖过去才看清 ---------- */
  lit(c, r) { const x = cx(c, r), y = cy(r); for (let j = Math.max(0, r - 10); j <= Math.min(ROWS - 1, r + 10); j++) for (let i = Math.max(0, c - 9); i <= Math.min(COLS - 1, c + 9); i++) { const d = Math.hypot(cx(i, j) - x, cy(j) - y) / CW, k = j * COLS + i; if (d < this.far[k]) this.far[k] = d; } this.stir = 2.5; }
  veil(i) { const k = Math.max(0, Math.min(1, (this.far[i] - CLEAR) / (DARK - CLEAR))); return k * k * (3 - 2 * k) * .985; }
  drift(g, dt) {
    if (this.stir > 0) { this.stir -= dt; const D = this.mist.data, W = COLS * 2 + 1, f = 1 - Math.exp(-3 * dt); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c, a = this.haze[i] += (this.veil(i) - this.haze[i]) * f, o = (r * W + c * 2 + (r & 1)) * 4; D[o + 3] = D[o + 7] = a * 255; D[o] = D[o + 4] = 6; D[o + 1] = D[o + 5] = 8; D[o + 2] = D[o + 6] = 10; } for (let r = 0; r < ROWS; r++) { const o = r * W * 4, e = (r & 1 ? 0 : W - 1) * 4, n = (r & 1 ? 1 : W - 2) * 4; for (let k = 0; k < 4; k++) D[o + e + k] = D[o + n + k]; } this.fx2.putImageData(this.mist, 0, 0); }
    g.imageSmoothingEnabled = true; g.drawImage(this.fog, 0, 0, (COLS + .5) * CW, ROWS * CH);
  }
  ink(c, r) { const L = this.g.cur, i = r * COLS + c, t = this.g.type(c, r), d = this.img.data; if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return; const rgb = !t ? [34, 40, 46] : t === 9 ? [70, 76, 82] : t === 8 ? [255, 255, 255] : t === 3 ? [190, 224, 232] : RGB[L.hue[i]]; d[i * 4] = rgb[0]; d[i * 4 + 1] = rgb[1]; d[i * 4 + 2] = rgb[2]; d[i * 4 + 3] = 255; }
  scout(c, r, dug) { // dug：刚打碎的。跟已经走得到的地方不连着就先不亮
    if (dug && !neigh(r).some(([dx, dy]) => this.been[(r + dy) * COLS + c + dx])) return;
    const q = [[c, r]]; while (q.length) { const [a, b] = q.pop(); if (a < 0 || b < 0 || a >= COLS || b >= ROWS || this.g.type(a, b) || this.been[b * COLS + a]) continue; this.been[b * COLS + a] = 1; this.lit(a, b); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) this.ink(a + x, b + y); for (const [dx, dy] of neigh(b)) q.push([a + dx, b + dy]); }
  }
  // 按住小地图：镜头去那里，没挖到的地方照样是黑的；松手回到飞机
  peek(x, y) { this.eye = [Math.max(0, Math.min(1, x)) * MAPW, Math.max(0, Math.min(1, y)) * ROWS * CH]; }
  chartDraw() { const s = this.g.ship, x = Math.round(s.x / CW), y = Math.round(s.y / CH); this.m.putImageData(this.img, 0, 0); const b = this.g.base; this.m.fillStyle = '#a9dbe4'; this.m.fillRect(Math.round(b.x / CW) - 2, Math.round(b.y / CH) - 2, 5, 5); this.m.fillStyle = '#fff'; this.m.fillRect(x - 2, y - 2, 5, 5); if (this.eye) { const w = (this.w - this.now[1] - this.now[3]) / this.z / CW, h = (this.h - this.now[0] - this.now[2]) / this.z / CH; this.m.strokeStyle = '#fff'; this.m.lineWidth = 1; this.m.strokeRect(Math.round(this.cam.x / CW - w / 2) + .5, Math.round(this.cam.y / CH - h / 2) + .5, Math.round(w), Math.round(h)); } }

  /* ---------- 事件变成特效 ---------- */
  take(list) {
    const cap = this.fx.length > 90; let spark = 0, slabs = 0, cuts = this.fx.reduce((n, o) => n + (o.k === 'cut'), 0) > 80 ? 99 : 0;
    for (const e of list) {
      if (e.e === 'hit') { if (this.flash.length < 60) this.flash.push([cx(e.c, e.r), cy(e.r), .09, .5]); }
      else if (e.e === 'dirty') { this.touch(e.c, e.r); if (this.img.data[(e.r * COLS + e.c) * 4 + 3] === 255) this.ink(e.c, e.r); }
      else if (e.e === 'break') { if (slabs++ < 5 && this.fx.length < 130) { const a = Math.random() * TAU; for (let q = 0; q < 3; q++) { const b = a + q * TAU / 3 + Math.random() * .5, v = 50 + Math.random() * 70; this.fx.push({ k: 'slab', x: e.x, y: e.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, r: b, w: (Math.random() - .5) * 9, m: 6 + Math.random() * 5, n: e.n, t: 0, life: .34 + Math.random() * .16 }); } }
        if (cuts < 26) for (const [q, [dx, dy]] of neigh(e.r).entries()) { const c = e.c + dx, r = e.r + dy; if (!this.g.live(c, r)) continue; cuts++; const a = V[EDGE[q][0]], z = V[EDGE[q][1]]; this.fx.push({ k: 'cut', c, r, x: e.x + a[0], y: e.y + a[1], u: e.x + z[0], v: e.y + z[1], n: this.g.cur.hue[r * COLS + c] + 1, t: 0, life: .8 }); } // 刚露出来的断面亮一下再暗
        this.touch(e.c, e.r); this.scout(e.c, e.r, 1); if (this.flash.length < 120) this.flash.push([e.x, e.y, .2, e.crit ? 1 : .8]); if (e.crit && !cap) this.fx.push({ k: 'ring', x: e.x, y: e.y, rad: 30, t: 0, life: .3, h: 48, s: 95 }); this.shake = Math.min(3, this.shake + .16); }
      else if (e.e === 'spark') { if (spark++ < 6 && !cap) this.fx.push({ k: 'spark', x: e.x, y: e.y, t: 0, life: .12 }); }
      else if (e.e === 'boom') { this.fx.push({ k: 'boom', dim: this.fx.filter(o => o.k === 'boom').length > 5, x: e.x, y: e.y, rad: e.rad, t: 0, life: .42, h: 28, s: 95 }); this.shake = Math.min(6, this.shake + 1.4); }
      else if (e.e === 'zap') { if (!cap) this.fx.push({ k: 'zap', p: [[e.x, e.y], [e.x2, e.y2]], t: 0, life: .3 }); }
      else if (e.e === 'bolt') { this.fx.push({ k: 'bolt', x: e.x, y: e.y, u: e.x2, v: e.y2, sd: Math.random() * 99, t: -(e.wait || 0), life: e.long ? .95 : .6, big: e.big, long: e.long }); if (e.long) this.shake = Math.min(4, this.shake + .5); }
      else if (e.e === 'rail') { this.fx.push({ k: 'rail', x: e.x, y: e.y, a: e.a, w: e.w, len: e.len, t: 0, life: .5 }); this.shake = 9; this.kick = 1; }
      else if (e.e === 'bounce') { if (this.fx.length < (e.small ? 40 : 90)) this.fx.push({ k: 'ring', x: e.x, y: e.y, rad: 15, t: 0, life: .22, h: 160, s: 60 }); }
      else if (e.e === 'pulse') { const c = Math.cos(e.a), n = Math.sin(e.a); this.fx.push({ k: 'pulse', x: e.x, y: e.y, a: e.a, w: e.w, len: e.len, stop: e.stop, t: 0, life: .42 }, { k: 'ring', x: e.x + c * 20, y: e.y + n * 20, rad: 54, t: 0, life: .3, h: 196, s: 60 }); this.shake = 10; }
      else if (e.e === 'mega') { this.fx.push({ k: 'mega', x: e.x, y: e.y, a: e.a, w: e.w, len: e.len, stop: e.stop, t: 0, life: .8 }); this.shake = 13; }
      else if (e.e === 'slam') { const n = Math.round(12 + e.w * .14), bits = Array.from({ length: n }, () => { const b = e.a + Math.PI + (Math.random() - .5) * 2.5; return [Math.cos(b), Math.sin(b), 50 + Math.random() * 130, 2 + Math.random() * 4, (Math.random() - .5) * e.w * .8, Math.random() * 6]; }); this.fx.push({ k: 'slam', x: e.x, y: e.y, a: e.a, w: e.w, bits, t: 0, life: .55 }); if (e.rad) { const X = e.x + Math.cos(e.a) * 12, Y = e.y + Math.sin(e.a) * 12; this.fx.push({ k: 'boom', x: X, y: Y, rad: e.rad * 1.15, t: 0, life: .5, h: 196, s: 90 }, { k: 'wave', x: X, y: Y, rad: e.rad * 1.6, t: 0, life: .45, h: 196, s: 70 }); } this.shake = Math.max(this.shake, Math.min(14, 7 + e.w * .07)); }
      else if (e.e === 'nova') { this.fx.push({ k: 'wave', x: e.x, y: e.y, rad: e.rad * 1.25, t: 0, life: .8, h: 268, s: 80 }, { k: 'boom', x: e.x, y: e.y, rad: e.rad * .7, t: 0, life: .5, h: 280, s: 60 }); this.shake = 12; }
      else if (e.e === 'hole') this.fx.push({ k: 'ring', x: e.x, y: e.y, rad: 100, t: 0, life: .5, h: 268, s: 90, inward: 1 });
      else if (e.e === 'element') { const q = ELEMENTS[e.t]; this.fx.push({ k: 'boom', x: e.x, y: e.y, rad: e.t === 7 ? 320 : e.rad, t: 0, life: .7, h: q[1], s: 95 }); this.texts.push({ x: e.x, y: e.y - 14, s: { 4: '连环爆', 5: '冰脆', 6: '雷击', 7: '磁暴 ×2' }[e.t], t: 0, life: 1.3, h: q[1], big: 1 }); this.shake = Math.min(8, this.shake + 4); }
      else if (e.e === 'lance') this.fx.push({ k: 'lance', x: e.x, y: e.y, a: e.a, len: e.len, stop: e.stop, t: 0, life: .5 });
      else if (e.e === 'gulp') { if (this.fx.length < 170) this.fx.push({ k: 'gulp', x: e.x, y: e.y, hx: e.hx, hy: e.hy, n: e.hue + 1, t: 0, life: .5 + Math.random() * .2 }); }
      else if (e.e === 'fold') { this.fx.push({ k: 'wave', x: e.x, y: e.y, rad: e.rad * 1.5, t: 0, life: .5, h: 192, s: 60 }); this.shake = e.big ? 8 : 4; }
      else if (e.e === 'dash') { if (this.fx.length < 120) { this.fx.push({ k: 'boom', x: e.x, y: e.y, rad: e.got ? Math.max(46, e.rad * 1.15) : 26, t: 0, life: e.got ? .34 : .2, h: 210, s: 80 }); for (let i = 0; i < (e.got ? 9 : 4); i++) { const b = e.a + (Math.random() - .5) * 2.4, w = 180 + Math.random() * 420; this.fx.push({ k: 'chip', x: e.x, y: e.y, vx: Math.cos(b) * w, vy: Math.sin(b) * w, heat: 0, t: 0, life: .3 + Math.random() * .25 }); } } this.shake = Math.min(7, this.shake + (e.got ? 1.2 + Math.min(2, e.got * .12) : .3)); } // 撞在矿面上：崩掉多大一片就炸多大一圈，碎屑往外喷
      else if (e.e === 'grind') { if (!cap) for (let i = 0; i < 2; i++) { const b = e.a + Math.PI + (Math.random() - .5) * 1.7; this.fx.push({ k: 'chip', x: e.x, y: e.y, vx: Math.cos(b) * (60 + Math.random() * 110), vy: Math.sin(b) * (60 + Math.random() * 110), heat: e.heat, t: 0, life: .3 }); } }
      else if (e.e === 'blast') { this.fx.push({ k: 'hexes', x: e.x, y: e.y, rad: e.rad, t: 0, life: .5 }); this.shake = Math.min(7, this.shake + 2.6); }
      else if (e.e === 'splat') { this.fx.push({ k: 'boom', x: e.x, y: e.y, rad: 46, t: 0, life: .35, h: 18, s: 100 }); this.shake = Math.min(5, this.shake + 1.6); }
      else if (e.e === 'tip') this.fx.push({ k: 'ring', x: e.x, y: e.y, rad: 46, t: 0, life: .5, h: 190, s: 60 });
      else if (e.e === 'core') { this.texts.push({ x: e.x, y: e.y - 12, s: `星核 +${e.n}`, t: 0, life: 1.8, h: 44, big: 1 }); this.fx.push({ k: 'wave', x: e.x, y: e.y, rad: 150, t: 0, life: .8, h: 44, s: 90 }, { k: 'ring', x: e.x, y: e.y, rad: 60, t: 0, life: .5, h: 44, s: 90 }); this.shake = Math.min(8, this.shake + 5); }
      else if (e.e === 'patch') { const q = HUES[e.hue]; this.fx.push({ k: 'wave', x: e.x, y: e.y, rad: 260, t: 0, life: .9, h: q[1], s: q[2] }); this.fx.push({ k: 'soul', x: e.x, y: e.y, h: q[1], s: q[2], t: 0, life: 1.3 }); }
      else if (e.e === 'awake') { this.texts.push({ x: e.x, y: e.y - 40, s: AWAKE[e.id].name, t: 0, life: 1.3, h: 48, big: 1 }); this.fx.push({ k: 'wave', x: e.x, y: e.y, rad: 90, t: 0, life: .45, h: 48, s: 95 }); this.shake = Math.min(7, this.shake + 3); }
      else if (e.e === 'chain') { if (!cap) this.fx.push({ k: 'ring', x: e.x, y: e.y, rad: 40, t: 0, life: .35, h: 18, s: 95 }); }
      else if (e.e === 'lucky') { if (this.nums && this.texts.length < 12) this.texts.push({ x: e.x, y: e.y - 8, s: '×5', t: 0, life: .9, h: 48, big: 1 }); }
      else if (e.e === 'crystal') { if (!cap) this.fx.push({ k: 'ring', x: e.x, y: e.y, rad: 15, t: 0, life: .25, h: 186, s: 95 }); }
      else if (e.e === 'clear') { for (let i = 0; i < 4; i++) this.fx.push({ k: 'wave', x: e.x, y: e.y, rad: 1800, t: -i * .35, life: 2.4, h: HUES[i * 2][1], s: HUES[i * 2][2] }); this.shake = 10; }
      else if (e.e === 'over') { this.fx.push({ k: 'wave', x: this.g.ship.x, y: this.g.ship.y, rad: 260, t: 0, life: .7, h: 40, s: 95 }); this.shake = 5; }
      else if (e.e === 'arrive') { this.fx.push({ k: 'wave', x: e.x, y: e.y, rad: 190, t: 0, life: .55, h: 200, s: 40 }, { k: 'boom', x: e.x, y: e.y, rad: 55, t: 0, life: .4, h: 200, s: 50 }); this.shake = 6; }
      else if (e.e === 'rebirth') { this.wipe(); this.chart(this.map); this.white = 1; this.cam.x = this.g.ship.x; this.cam.y = this.g.ship.y; this.fx = []; this.texts = []; this.trail = []; }
    }
  }
  say(text) { if (this.nums) this.texts.push({ x: this.g.ship.x + (Math.random() - .5) * 26, y: this.g.ship.y - 20, s: text, t: 0, life: .9, h: hue(this.g.hue + 1)[1], sat: hue(this.g.hue + 1)[2] }); }
  world(px, py) { return [this.cam.x + (px - this.ox) / this.z, this.cam.y + (py - this.oy) / this.z]; }

  // 面板收放时画面跟着平移：时长和曲线跟面板的 CSS 动画一致，两边一起到位
  slide(dt) { if (!this.now) return [...this.pad]; if (this.pad + '' !== this.goal) { this.goal = this.pad + ''; this.from = [...this.now]; this.slid = 0; } this.slid = Math.min(1, this.slid + dt / .28); const k = 1 - (1 - this.slid) ** 3; return this.pad.map((v, i) => this.from[i] + (v - this.from[i]) * k); }
  draw(dt) {
    const g = this.x, G = this.g, s = G.ship, [top, right, bottom, left] = this.now = this.slide(dt), W = this.w, H = this.h; this.t += dt; this.budget = 5;
    this.zoom += ((G.clear ? Math.min(.72, this.want) : this.want) - this.zoom) * (1 - Math.exp(-(G.clear ? 3 : 14) * dt)); this.fine(); const z = this.z = this.scale * this.zoom, vw = W - left - right, vh = H - top - bottom; this.ox = left + vw / 2; this.oy = top + vh / 2; G.sight[0] = vw / 2 / z; G.sight[1] = vh / 2 / z;
    const half = vw / 2 / z, m = 40, lim = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)), at = this.eye || G.home || [s.x + s.vx * .25, s.y + s.vy * .25], tx = lim(at[0], half - m, MAPW + m - half), hv = (vh / 2 || 0) / z, ty = this.eye ? lim(at[1], hv - m, ROWS * CH + m - hv) : at[1] + 14, f = 1 - Math.exp(-(this.eye ? 12 : this.back > 0 ? 7 : 3.2) * dt); this.back = this.eye ? .8 : (this.back || 0) - dt; this.cam.x += (tx - this.cam.x) * f; this.cam.y += (ty - this.cam.y) * f;
    this.shake *= Math.exp(-9 * dt); const q = this.shake * this.jolt, sx = Math.sin(this.t * 71) * q, sy = Math.cos(this.t * 83) * q, [, h, sat] = hue(G.hue + 1);
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#07090b'; g.fillRect(0, 0, W, H);
    for (const [a, b, c, e] of this.dust) { const X = ((a * W * 1.3 - this.cam.x * c * .3) % W + W) % W, Y = ((b * H * 1.3 - this.cam.y * c * .3) % H + H) % H; g.fillStyle = hsl(h, sat * .5, 75, .1 + e * .22); g.fillRect(X, Y, 1.5, 1.5); }
    const Z = z * this.d; g.setTransform(Z, 0, 0, Z, (this.ox + sx - this.cam.x * z) * this.d, (this.oy + sy - this.cam.y * z) * this.d);
    const x0 = this.cam.x - (this.ox + 20) / z, x1 = this.cam.x + (W - this.ox + 20) / z, y0 = this.cam.y - (this.oy + 20) / z, y1 = this.cam.y + (H - this.oy + 20) / z;
    // 飞机周围的光
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .2; g.drawImage(this.glow(h, sat), s.x - 260, s.y - 260, 520, 520); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const seen = []; for (let j = Math.floor(y0 / BH); j <= y1 / BH; j++) for (let i = Math.floor(x0 / BW); i <= x1 / BW; i++) seen.push([this.block(i, j), i, j]); this.renew(seen); for (const [b, i, j] of seen) if (b.done) g.drawImage(b.c, i * BW, j * BH, BW + .4, BH + .4);
    if (this.blocks.size > 90) for (const [k, b] of this.blocks) if (this.t - b.seen > 2) { this.blocks.delete(k); this.spare.push(b.c); }
    this.drift(g, dt); g.globalCompositeOperation = 'lighter';
    const soft = 1 / (1 + this.flash.length / 16); // 一下碎很多块时每块闪得轻一点，免得糊成一片白
    for (let i = this.flash.length - 1; i >= 0; i--) { const o = this.flash[i]; o[2] -= dt; if (o[2] <= 0) { this.flash[i] = this.flash.at(-1); this.flash.pop(); continue; } g.fillStyle = hsl(h, Math.max(sat, 30), 68, this.lum * Math.min(1, o[2] / .16) * o[3] * (o[3] < .6 ? 1 : .35 + .65 * soft)); hex(g, o[0], o[1], o[3] < .6 ? .8 : .5 + o[2] * 2.6); g.fill(); }
    this.mill(g, dt); this.holes(g); this.pixels(g, x0, x1, y0, y1); this.weapons(g, h, sat); this.effects(g, dt); g.globalCompositeOperation = 'source-over'; this.crew(g, dt, h, sat); this.labels(g, dt, sat);
    if (this.white > 0) { g.setTransform(this.d, 0, 0, this.d, 0, 0); g.fillStyle = `rgba(255,255,255,${this.white ** 1.5})`; g.fillRect(0, 0, W, H); this.white -= dt / 1.4; }
  }
  pixels(g, x0, x1, y0, y1) {
    const p = this.g.p; let last = -1; g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < p.n; i++) {
      const f = p.age[i] * .9 + p.size[i] * 40, x = p.x[i] + Math.sin(f) * 2.6, y = p.y[i] + Math.cos(f * .8) * 2.6; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      if (p.k[i]) { last = -1; g.fillStyle = '#bfe2ea'; g.save(); g.translate(x, y); g.rotate(this.t * 2 + i); g.fillRect(-3, -3, 6, 6); g.fillStyle = '#fff'; g.fillRect(-3, -3, 3, 3); g.restore(); continue; }
      const k = p.hue[i] * 3 + p.tone[i]; if (k !== last) { last = k; const q = HUES[p.hue[i]]; g.fillStyle = hsl(q[1], q[2], [96, 72, 48][p.tone[i]]); }
      const m = p.size[i] * (p.age[i] < .12 ? 1.7 : 1); g.fillRect(x - m / 2, y - m / 2, m, m);
    }
    g.globalCompositeOperation = 'lighter';
  }
  holes(g) { // 矩阵：透明的正方体，只有棱发光，边转边把周围吸进去；觉醒的里面再套一个反着转的
    for (const o of this.g.holes) { const fly = o.fly > 0, end = Math.min(1, o.t / .32), k = fly ? 1 : Math.min(1, (o.life - o.t) * 3.2) * end, m = fly ? 11 : 13 + (Math.max(1, o.rad || 0) * CW * .66 - 13) * k, halo = m * 2.6; if (m < .5) continue;
      g.globalAlpha = .5; g.drawImage(this.glow(192, 60), o.x - halo, o.y - halo, halo * 2, halo * 2); g.globalAlpha = 1;
      if (!fly) for (let i = 0; i < 3; i++) { const f = 1 - (this.t * .9 + i / 3) % 1, r = m * (1 + f * .9); g.strokeStyle = `rgba(190,232,246,${(1 - f) * .3 * end})`; g.lineWidth = 1.2; g.beginPath(); for (let q = 0; q < 4; q++) { const a = this.t * 1.6 + q * TAU / 4 + f * 1.4; g.lineTo(o.x + Math.cos(a) * r * 1.3, o.y + Math.sin(a) * r * 1.3); } g.closePath(); g.stroke(); } // 往里收的方框
      this.cube(g, o.x, o.y, m, this.t * (fly ? 5 : 1.9), 1); if (o.big) this.cube(g, o.x, o.y, m * .5, -this.t * 3.1, 1); }
  }
  cube(g, x, y, m, t, a) { const c1 = Math.cos(t), s1 = Math.sin(t), c2 = Math.cos(t * .63 + .5), s2 = Math.sin(t * .63 + .5), P = []; for (let i = 0; i < 8; i++) { let X = i & 1 ? 1 : -1, Y = i & 2 ? 1 : -1, Z = i & 4 ? 1 : -1; [X, Z] = [X * c1 - Z * s1, X * s1 + Z * c1]; [Y, Z] = [Y * c2 - Z * s2, Y * s2 + Z * c2]; const q = 3.6 / (3.6 + Z); P.push([x + X * m * q, y + Y * m * q, Z]); }
    g.fillStyle = `rgba(150,215,240,${.035 * a})`; for (const f of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) { g.beginPath(); for (const i of f) g.lineTo(P[i][0], P[i][1]); g.fill(); }
    g.lineCap = 'round'; for (const [w, l, b] of [[7, 'rgba(120,205,240,', .16], [3.4, 'rgba(160,225,248,', .34], [1.4, 'rgba(255,255,255,', 1]]) for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) for (const q of [1, 2, 4]) if (!(i & q)) { const A = P[i], B = P[i | q], z = (A[2] + B[2]) / 2; g.strokeStyle = l + b * a * (.62 - z * .3) + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); } }
  slam(g, o, k) { // 光炮撞在石头表面：一片压扁的白光、一道往回弹的弧、碎屑往外崩
    const f = 1 - k, q = 1 - (1 - k) ** 3, big = Math.min(1, 80 / o.w), m = o.w * big * (.8 + q * .5) + 14; g.globalAlpha = f * f * (.55 + big * .35); g.drawImage(this.glow(196, 90), o.x - m, o.y - m, m * 2, m * 2); g.globalAlpha = 1; g.save(); g.translate(o.x, o.y); g.rotate(o.a);
    if (k < .6) { const z = 1 - k / .6, H = o.w * (.45 + q * .45) + 12, B = 9 + 9 * z; g.globalAlpha = z; for (let i = 0; i < 2; i++) g.drawImage(this.glow(200, 30), -B, -H, B * 2, H * 2); g.globalAlpha = 1; }
    for (const [d, b] of [[1, .9], [.68, .4]]) { g.strokeStyle = hsl(200, 80, 88, f * b); g.lineWidth = 3.2 * f + .4; g.beginPath(); g.ellipse(0, 0, (14 + o.w * .5) * q * d + .1, (18 + o.w * .6) * q * d + .1, 0, Math.PI * .5, Math.PI * 1.5); g.stroke(); } g.restore();
    for (const [c, n, v, z, off, spin] of o.bits) { const d = v * q, x = o.x - Math.sin(o.a) * off + c * d, y = o.y + Math.cos(o.a) * off + n * d, e = z * (1 - k * .6); g.save(); g.translate(x, y); g.rotate(spin + k * 5); g.fillStyle = `rgba(228,240,246,${Math.min(1, f * 1.8)})`; g.fillRect(-e / 2, -e / 2, e, e); g.restore(); }
  }
  shaft(g, x, y, a, len, w, h, k, stop) { // 一条有厚度的光：横着是柔和的渐变，中间白、两边淡出，两条细边线
    const id = 's' + Math.round(h / 6), T = this.strips || (this.strips = {}); let c = T[id]; if (!c) { c = T[id] = document.createElement('canvas'); c.width = 64; c.height = 64; const z = c.getContext('2d'), m = z.createLinearGradient(0, 0, 0, 64); for (const [p, l, o] of [[0, 55, 0], [.2, 58, .1], [.34, 66, .42], [.43, 88, .85], [.5, 98, 1], [.57, 88, .85], [.66, 66, .42], [.8, 58, .1], [1, 55, 0]]) m.addColorStop(p, hsl(h, 150, l, o)); z.fillStyle = m; z.fillRect(0, 0, 64, 64); z.globalCompositeOperation = 'destination-in'; const e = z.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(.06, '#000'); e.addColorStop(.86, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = e; z.fillRect(0, 0, 64, 64); }
    g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = Math.min(1, k * this.lum); g.drawImage(c, 0, 0, stop ? 54 : 64, 64, 6, -w * 1.5, stop ? len - 6 : len, w * 3); if (w > 20) { g.strokeStyle = hsl(h, 120, 86, .75); g.lineWidth = 1.3; g.beginPath(); for (const e of [-1, 1]) { g.moveTo(22, e * w * .5); g.lineTo(len * (stop ? 1 : .93), e * w * .5); } g.stroke(); } g.restore();
  }
  // 粗光柱：从机头的一点张开，离得近就细，绝不会变成一块方板。横着是一层层叠出来的柔光，没有硬边；里面有往前冲的光丝
  jet(g, x, y, a, len, w, pal, k, stop, seed = 0) {
    k = Math.min(1, k * (.3 + .7 * this.lum)); const R = w * .5, open = w * .8 + 14, tail = stop ? Math.min(R * .5, len * .35) : len * .5, half = X => { let h = R * Math.min(1, X / open) ** .6; const e = len - X; if (e < tail) h *= stop ? Math.sqrt(Math.max(0, 1 - (1 - e / tail) ** 2)) : .35 + .65 * e / tail; return h; }, N = 22, P = []; for (let i = 0; i <= N; i++) { const u = i / N, X = len * (u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2); P.push([X, half(X)]); }
    g.save(); g.translate(x, y); g.rotate(a); const fade = !stop, M = w < 14 ? 9 : 22; for (let l = 0; l < M; l++) { const u = l / (M - 1), m = 1.75 * (1 - u) ** 1.25 + .16, c = pal[u < .52 ? 0 : u < .78 ? 1 : 2], b = k * (.022 + u ** 3 * .34) * 22 / M; if (fade) { const q = g.createLinearGradient(0, 0, len, 0); q.addColorStop(0, `rgba(${c},${b})`); q.addColorStop(.6, `rgba(${c},${b})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; } else g.fillStyle = `rgba(${c},${b})`; g.beginPath(); for (const [X, h] of P) g.lineTo(X, h * m); for (let z = N; z >= 0; z--) g.lineTo(P[z][0], -P[z][1] * m); g.fill(); }
    const n = Math.min(16, Math.round(len / 26)); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const f = (this.t * (2.1 + i % 4 * .5) + i * .381 + seed) % 1, l = 24 + i % 3 * 22, X = f * len, Y = Math.max(0, X - l); g.strokeStyle = `rgba(${pal[2]},${Math.sin(f * Math.PI) * .7 * k})`; g.lineWidth = 1 + i % 2; const s = Math.sin(i * 2.4) * .95; g.beginPath(); g.moveTo(Y, half(Y) * s); g.lineTo(X, half(X) * s); g.stroke(); } g.restore();
  }
  pierce(g, o, k) { // 贯穿：一瞬间最粗最亮，马上收成一根细线；一串光圈沿着炮线飞出去，越远越大越淡
    const f = 1 - k, hit = Math.max(0, 1 - k * 3.2), w = o.w * (.16 + .84 * hit * hit) * (k < .06 ? .5 + k * 8 : 1); this.jet(g, o.x, o.y, o.a, o.len, w, ['70,150,235', '150,215,255', '255,255,255'], Math.min(1, f * 1.5) * (.35 + .65 * Math.sqrt(f)), o.stop);
    g.save(); g.translate(o.x, o.y); g.rotate(o.a); const n = Math.max(1, Math.min(7, Math.round(o.len / 95))), R = o.w * .5; for (let i = 0; i < n; i++) { const u = Math.min(1, Math.max(0, k * 1.9 - i * .11)), e = 1 - (1 - u) ** 3; if (!u || u >= 1) continue; const X = 16 + (o.len - 16) * ((i + .4) / n) * (.55 + .45 * e), r = Math.min(R, X * .9 + 8) * (.35 + e * .95), b = (1 - u) ** 1.5; for (const [W, q] of [[7, .14], [1.8, .95]]) { g.strokeStyle = `rgba(205,236,255,${q * b})`; g.lineWidth = W * (.4 + b * .6); g.beginPath(); g.ellipse(X, 0, r * .2, r, 0, 0, TAU); g.stroke(); } }
    g.restore();
  }
  charge(g, s, o) { // 贯穿蓄力：炮线上几道光圈由远到近一个个亮起来、往里收紧，光点吸到机头
    const k = o.t, R = AWAKE.rail.size(o.l) * 13, e = k * k * (3 - 2 * k); g.save(); g.translate(s.x, s.y); g.rotate(o.a); const L = 60 + e * 640, q = g.createLinearGradient(14, 0, L, 0); q.addColorStop(0, `rgba(210,238,255,${.75 * e})`); q.addColorStop(1, 'rgba(210,238,255,0)'); g.strokeStyle = q; g.lineWidth = 1 + e; g.beginPath(); g.moveTo(14, 0); g.lineTo(L, 0); g.stroke();
    for (let i = 0; i < 4; i++) { const u = Math.min(1, Math.max(0, k * 2.2 - (3 - i) * .32)); if (!u) continue; const z = 1 - (1 - u) ** 3, X = 30 + i * 30, r = (R * .55 + i * R * .12) * (1.7 - z * (.7 + e * .45)); for (const [W, b] of [[6, .13], [1.6, .9]]) { g.strokeStyle = `rgba(200,234,255,${b * z})`; g.lineWidth = W; g.beginPath(); g.ellipse(X, 0, r * .22, r, 0, 0, TAU); g.stroke(); } }
    g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const u = (k * 2.4 + i * .618) % 1, A = i * 2.4, d = (1 - u) ** 1.6 * 85, D = d + 12 * (1 - u) + 2; g.strokeStyle = `rgba(214,240,255,${u * e})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(16 + Math.cos(A) * d, Math.sin(A) * d); g.lineTo(16 + Math.cos(A) * D, Math.sin(A) * D); g.stroke(); } const m = 12 + e * 26; g.globalAlpha = e * .9; g.drawImage(this.glow(204, 80), 16 - m, -m, m * 2, m * 2); g.restore(); g.globalAlpha = 1;
  }
  rings(g, x, y, a, len, w, k, n) { // 轨道炮：两根细轨、一条亮芯，一串六边形顺着炮线往外撑开
    const f = 1 - k, out = 1 - (1 - k) ** 3; g.save(); g.translate(x, y); g.rotate(a); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = `rgba(255,255,255,${f})`; g.lineWidth = 1 + w * .16 * f * f; g.beginPath(); g.moveTo(14, 0); g.lineTo(len, 0); g.stroke(); g.strokeStyle = hsl(200, 90, 80, f * .75); g.lineWidth = 1.4; g.beginPath(); for (const e of [-1, 1]) { g.moveTo(16, e * w * .5 * (1 - k * .5)); g.lineTo(len * .96, e * w * .5 * (1 - k * .5)); } g.stroke();
    n = Math.max(2, Math.round(n)); for (let i = 0; i < n; i++) { const p = i / n, t = Math.min(1, Math.max(0, (k * 1.5 - p * .5))); if (!t) continue; const m = w * (.35 + t * .75), X = Math.min(len, 20 + p * Math.max(0, len - 46) + t * 16); g.strokeStyle = hsl(200, 70, 88, (1 - t) * .95); g.lineWidth = 2.2 * (1 - t) + .5; g.beginPath(); for (let j = 0; j < 6; j++) { const z = j * TAU / 6 + TAU / 12; g.lineTo(X + Math.cos(z) * m * .34, Math.sin(z) * m); } g.closePath(); g.stroke(); }
    g.restore();
  }
  weapons(g, h, sat) {
    const G = this.g, s = G.ship; g.lineCap = 'round';
    for (const [w, c] of [[4.5, hsl(h, 80, 60, .3)], [1.7, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const b of G.shots) { g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .021, b.y - b.vy * .021); } g.stroke(); }
    for (const b of G.rockets) { const c = Math.cos(b.a), n = Math.sin(b.a), l = 16 + Math.random() * 8; g.strokeStyle = 'hsla(26,52%,60%,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(b.x - c * 4, b.y - n * 4); g.lineTo(b.x - c * l, b.y - n * l); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x - c * 4, b.y - n * 4); g.lineTo(b.x + c * 4, b.y + n * 4); g.stroke(); }
    const r = G.ray; if (r && s.aim && !G.clear) { const k = r.heat, w = 5 + k * 7 + Math.sin(this.t * 24) * .8, hh = 200 - k * 180, A = Math.atan2(r.y - s.y, r.x - s.x), L = r.end || 60; this.shaft(g, s.x, s.y, A, L, w, hh, .8); g.globalAlpha = .4 + k * .5; const m = 26 + k * 22; g.drawImage(this.glow(Math.round(hh / 20) * 20, 100), r.x - m, r.y - m, m * 2, m * 2); g.globalAlpha = 1; }
    for (const o of G.acts) {
      if (o.id === 'rail' && o.t < 1) this.charge(g, s, o);
      if (o.id === 'beam' && o.wide) { o.show = (o.show ?? 30) + ((o.len ?? 420) - (o.show ?? 30)) * (o.len < o.show ? 1 : .3); const w = o.wide * 26 * (1 + Math.sin(this.t * 30) * .04), c = Math.cos(o.a), n = Math.sin(o.a), X = s.x + c * o.show, Y = s.y + n * o.show; this.jet(g, s.x, s.y, o.a, o.show + (o.stop ? 6 : 0), w, ['235,70,16', '255,150,48', '255,240,205'], 1, o.stop); if (o.stop) { const m = Math.min(74, 26 + w * .4) * (.94 + Math.random() * .12); g.globalAlpha = .5; g.drawImage(this.glow(24, 95), X - m, Y - m, m * 2, m * 2); g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const f = (this.t * 3.2 + i * .37) % 1, b = o.a + Math.PI + Math.sin(i * 7.3 + Math.floor(this.t * 3.2 + i * .37) * 2.1) * 1.25, d = f * (30 + w * .8), z = 4 * (1 - f) + 1; g.fillStyle = hsl(38 - f * 24, 100, 86 - f * 26, 1 - f); g.fillRect(X + Math.cos(b) * d - z / 2, Y + Math.sin(b) * d - z / 2, z, z); } } }
      if (o.id === 'laser' && o.t < .8) { const k = Math.max(0, o.t / .8), x = s.x + Math.cos(o.a) * 20, y = s.y + Math.sin(o.a) * 20, m = 10 + k * 40; g.globalAlpha = .4 + k * .6; g.drawImage(this.glow(196, 95), x - m, y - m, m * 2, m * 2); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 1 + k * 8 + Math.sin(this.t * 50) * k, 0, TAU); g.fill(); for (let i = 0; i < 8; i++) { const f = (k * 2.5 + i / 8) % 1, z = i * 2.4, d = (1 - f) * 48 + 8; g.fillStyle = `rgba(200,236,250,${f * k})`; g.fillRect(x + Math.cos(z) * d - 1.5, y + Math.sin(z) * d - 1.5, 3, 3); } }
    }
    for (const o of G.balls) this.moon(g, o, o.x, o.y, 6.5, o.run / 12);
    for (const o of G.acts) if (o.id === 'ball' && o.b) this.dash(g, o); this.gear2(g);
  }
  dash(g, o) { // 闪击：一道白光笔直划过去，头亮尾细，慢慢淡掉；经过的地方空气微微扭一下
    const f = Math.min(1, (6 - o.t) * 5), LEN = 640; for (const b of o.b) { b.seg = []; let left = LEN, x = b.x, y = b.y; for (let i = b.line.length - 1; i >= 0 && left > 0; i--) { const [X, Y] = b.line[i], d = Math.hypot(X - x, Y - y) || .01, l = Math.min(d, left); b.seg.push([x, y, x + (X - x) / d * l, y + (Y - y) / d * l, left / LEN, (left - l) / LEN]); left -= l; x = X; y = Y; } }
    if (!this.calm && !this.weak) { const H = this.heat || (this.heat = sprite(1, () => { })), z = this.z * this.d, S = 460, n = Math.round(S * 2 * z * .5), h = H.getContext('2d'); if (H.width !== n) H.width = H.height = n; const X = (this.ox + (this.g.ship.x - S - this.cam.x) * this.z) * this.d, Y = (this.oy + (this.g.ship.y - S - this.cam.y) * this.z) * this.d; h.globalCompositeOperation = 'copy'; h.drawImage(this.c, X, Y, S * 2 * z, S * 2 * z, 0, 0, n, n);
      g.globalCompositeOperation = 'source-over'; const k = n / (S * 2), x0 = this.g.ship.x - S, y0 = this.g.ship.y - S, r = 19; for (const b of o.b) for (const [ax, ay, bx, by, p, e] of b.seg) { const d = Math.hypot(bx - ax, by - ay), c = Math.ceil(d / 30); for (let i = 0; i < c; i++) { const w = i / c, x = ax + (bx - ax) * w, y = ay + (by - ay) * w, u = (x - x0 - r) * k, v = (y - y0 - r) * k; if (u < 0 || v < 0 || u + r * 2 * k > n || v + r * 2 * k > n) continue; const q = p + (e - p) * w, m = 1 + q * 2.4; g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.globalAlpha = .7 * q; g.drawImage(H, u, v, r * 2 * k, r * 2 * k, x - r + Math.sin(this.t * 30 + i) * m, y - r + Math.cos(this.t * 26 + i * 1.7) * m, r * 2, r * 2); g.restore(); } } g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; }
    for (const b of o.b) { for (const [W, c, a] of [[30, '120,170,255', .16], [13, '190,220,255', .4], [5, '255,255,255', 1]]) for (const [ax, ay, bx, by, p, e] of b.seg) { const d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d * W / 2, ny = (bx - ax) / d * W / 2, q = g.createLinearGradient(ax, ay, bx, by); q.addColorStop(0, `rgba(${c},${p * p * a * f})`); q.addColorStop(1, `rgba(${c},${e * e * a * f})`); g.fillStyle = q; g.beginPath(); g.moveTo(ax + nx * p, ay + ny * p); g.lineTo(bx + nx * e, by + ny * e); g.lineTo(bx - nx * e, by - ny * e); g.lineTo(ax - nx * p, ay - ny * p); g.fill(); }
      g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = f; g.drawImage(this.glow(210, 70), -40, -40, 80, 80); // 头上顶着一弯弧光，像飞船破开空气
      for (const [w, a, r] of [[7, .18, 23], [2.6, .9, 23], [1.2, .4, 33]]) { const q = g.createLinearGradient(0, -r, 0, r); q.addColorStop(0, 'rgba(160,205,255,0)'); q.addColorStop(.5, `rgba(240,248,255,${a})`); q.addColorStop(1, 'rgba(160,205,255,0)'); g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.ellipse(-r * .55, 0, r * 1.05, r, 0, -1.35, 1.35); g.stroke(); }
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 11, 4.6, 0, 0, TAU); g.fill(); g.restore(); g.globalAlpha = 1; }
  }
  gear2(g) { // 炸药、火球、火石、烧着的方块
    const G = this.g; for (const o of G.mines) { const e = Math.min(1, (o.life - o.t) / .28), x = o.x0 + (o.x - o.x0) * e, y = o.y0 + (o.y - o.y0) * e, k = 1 - Math.max(0, o.t) / o.life, on = Math.sin(k * k * 60) > 0 ? 1 : .35; hex(g, x, y, .62); g.strokeStyle = 'rgba(255,214,150,.22)'; g.lineWidth = 5; g.stroke(); hex(g, x, y, .62); g.strokeStyle = 'rgba(255,240,214,.95)'; g.lineWidth = 1.5; g.stroke(); // 光边六边形，外圈一格格收拢
      if (e === 1) { const r = 1.9 - 1.28 * (Math.floor(k * 6) / 6); hex(g, x, y, r); g.strokeStyle = `rgba(255,205,130,${.25 + k * .6})`; g.lineWidth = 1.2; g.stroke(); } g.fillStyle = `rgba(255,236,200,${on})`; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); }
    for (const o of G.embers) { const k = o.t / o.life, x = o.x0 + (o.x - o.x0) * k, y = o.y0 + (o.y - o.y0) * k - Math.sin(k * Math.PI) * (o.ball ? 26 : 16), m = o.ball ? 24 : 11, q = Math.max(0, k - .16), X = o.x0 + (o.x - o.x0) * q, Y = o.y0 + (o.y - o.y0) * q - Math.sin(q * Math.PI) * (o.ball ? 26 : 16); g.drawImage(this.glow(o.ball ? 24 : 14, 100), x - m, y - m, m * 2, m * 2); g.strokeStyle = 'rgba(255,130,50,.7)'; g.lineWidth = o.ball ? 5 : 2.4; g.beginPath(); g.moveTo(X, Y); g.lineTo(x, y); g.stroke(); g.fillStyle = '#fff2d8'; g.beginPath(); g.arc(x, y, o.ball ? 5 : 2, 0, TAU); g.fill(); }
    for (const f of G.fires.values()) { const j = noise(f.c, Math.floor(this.t * 14) + f.r), a = Math.min(1, f.t * 1.5); hex(g, f.x, f.y, .98); g.fillStyle = `rgba(255,${70 + j * 70},24,${(.16 + j * .3) * a})`; g.fill(); g.strokeStyle = `rgba(255,${120 + j * 90},60,${(.45 + j * .5) * a})`; g.lineWidth = 1.5; g.stroke(); g.fillStyle = `rgba(255,220,140,${a})`; for (let i = 0; i < 2; i++) { const v = (this.t * (1.6 + i * .5) + noise(f.r, f.c + i)) % 1, z = 2.4 * (1 - v) + .4; g.fillRect(f.x + (noise(f.c + i, f.r) - .5) * 20 + Math.sin(this.t * 9 + i * 3) * 2, f.y + 6 - v * 24, z, z); } } // 滋啦滋啦地闪，火星往上飘
    for (const o of G.bots) if (o.k === 'frost' && o.on > 0 && o.t0) { const c = Math.cos(o.a), n = Math.sin(o.a); for (let i = 0; i < 16; i++) { const k = (this.t * 2.6 + i / 16) % 1, w = (noise(i, 3) - .5) * 34 * k, x = o.x + c * (9 + k * 60) - n * w, y = o.y + n * (9 + k * 60) + c * w; g.fillStyle = `rgba(205,240,255,${(1 - k) * .9})`; g.fillRect(x - 1.2 - k, y - 1.2 - k, 2.4 + k * 2, 2.4 + k * 2); } g.globalAlpha = .4; g.drawImage(this.glow(196, 70), o.t0.x - 34, o.t0.y - 34, 68, 68); g.globalAlpha = 1; }
  }
  moon(g, o, x, y, m, heat) { // 星体：身后一条细细的弧线，看得出它被引力拉弯的轨迹
    const T = o.path || (o.path = []); if (o.new) { T.length = 0; o.new = 0; } if (this.t - (o.pt || 0) > .022) { o.pt = this.t; T.push([x, y]); if (T.length > 22) T.shift(); }
g.lineCap = 'butt'; for (const [w, b] of [[2.1, .1], [1, .22], [.34, .8]]) for (let i = 1; i < T.length; i++) { const k = i / T.length; g.strokeStyle = hsl(205 - heat * 175, 70 + heat * 110, 86, k * k * b); g.lineWidth = .4 + k * m * w; g.beginPath(); g.moveTo(T[i - 1][0], T[i - 1][1]); g.lineTo(T[i][0], T[i][1]); g.stroke(); } this.ball(g, x, y, m, heat);
  }
  ball(g, x, y, m, heat) { // 发光的球：里面半透明，一圈亮边，外面泛光；越撞越烫就从冷白变橙
    const id = 'm' + Math.round(Math.min(1, heat) * 5), C = this.moons || (this.moons = {}); let c = C[id]; if (!c) { c = C[id] = document.createElement('canvas'); c.width = c.height = 128; const z = c.getContext('2d'), k = Math.min(1, heat), h = 205 - k * 180, S = 60 + k * 120, q = z.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, l, a] of [[0, 90, .34], [.24, 86, .3], [.36, 90, .75], [.41, 98, 1], [.45, 92, .8], [.53, 78, .3], [.72, 68, .09], [1, 60, 0]]) q.addColorStop(p, hsl(h, S, l, a)); z.fillStyle = q; z.fillRect(0, 0, 128, 128); }
    const r = m * 3; g.drawImage(c, x - r, y - r, r * 2, r * 2); }
  /* 一段电：先窜过去，亮着抖一阵，再一点点断开 */
  arc(g, o, k) {
    const dx = o.u - o.x, dy = o.v - o.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, go = Math.min(1, o.t / .05), S = o.long ? 1.5 : o.big ? 1.25 : 1, seed = o.sd + Math.floor(o.t * 26) * 7.3, R = i => { const s = Math.sin((i + seed) * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }, n = Math.max(4, Math.min(12, Math.round(l / 11))), amp = Math.min(13, 3 + l * .13) * (1 + k * .6), P = [];
    for (let i = 0; i <= n; i++) { const f = i / n; if (f > go) break; const w = i && i < n ? R(i) * amp * (.5 + Math.sin(f * Math.PI) * .5) : 0; P.push([o.x + dx * f + nx * w, o.y + dy * f + ny * w]); } if (P.length < 2) P.push([o.x + dx * go, o.y + dy * go]);
    const a = Math.min(1, (k < .45 ? 1 : 1 - (k - .45) / .55) * (.78 + .22 * Math.abs(R(40)))) * this.lum, hue = o.big ? 50 : 200, br = [];
    for (let i = 1; i < P.length - 1; i++) if (R(i * 3 + 9) > (o.long ? .2 : .45)) { const s = Math.sign(R(i * 5)), m = (10 + 15 * Math.abs(R(i * 7))) * S; br.push([P[i], [P[i][0] + dx / l * m * .7 + nx * s * m * .5, P[i][1] + dy / l * m * .7 + ny * s * m * .5], [P[i][0] + dx / l * m * 1.1 + nx * s * m, P[i][1] + dy / l * m * 1.1 + ny * s * m]]); }
    g.lineJoin = g.lineCap = 'round'; const draw = (w, c, b) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); if (b) { g.lineWidth = w * .5; g.beginPath(); for (const q of br) { g.moveTo(...q[0]); g.lineTo(...q[1]); g.lineTo(...q[2]); } g.stroke(); } };
    draw(15 * S, hsl(o.big ? 40 : 224, 100, 60, a * .13)); draw(6.5 * S, hsl(hue, 100, 64, a * .42), 1); draw(2.3 * S * (1 - k * .5), hsl(hue, 100, 95, a), 1); g.lineCap = 'butt'; g.lineJoin = 'miter';
    if (go >= 1) { const q = Math.max(0, 1 - (o.t - .05) / .28), m = (12 + 24 * q) * S; g.globalAlpha = a * (.35 + .65 * q); g.drawImage(this.glow(hue, 100), o.u - m, o.v - m, m * 2, m * 2); g.globalAlpha = 1; if (q > 0) { g.strokeStyle = hsl(hue, 100, 90, q * a); g.lineWidth = 1.4 * S; g.beginPath(); for (let i = 0; i < 5; i++) { const b = o.sd + i * 1.257, d = (6 + 18 * (1 - q)) * S; g.moveTo(o.u + Math.cos(b) * d * .5, o.v + Math.sin(b) * d * .5); g.lineTo(o.u + Math.cos(b) * d, o.v + Math.sin(b) * d); } g.stroke(); } } g.lineWidth = 1;
  }
  effects(g, dt) {
    let lit = 0, rails = 0;
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const o = this.fx[i]; o.t += dt; if (o.t >= o.life) { this.fx.splice(i, 1); continue; } if (o.t < 0) continue; const k = o.t / o.life, out = 1 - (1 - k) ** 3, a = Math.min(1, (1 - k) * this.lum);
      if (o.k === 'spark') { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(o.x - 2.5 * a, o.y - 2.5 * a, 5 * a, 5 * a); }
      if (o.k === 'slab') { const q = 1 - Math.exp(-3.5 * o.t), x = o.x + o.vx * q * .55, y = o.y + o.vy * q * .55 + 60 * o.t * o.t, m = o.m * (1 - k * k * .8), A = o.r + o.w * o.t, [, h, S] = hue(o.n); g.fillStyle = hsl(h, S, 70, .9 * (1 - k * k)); g.beginPath(); for (const [d, l] of [[0, 1.15], [1.9, .8], [3.3, 1], [4.7, .7]]) g.lineTo(x + Math.cos(A + d) * m * l, y + Math.sin(A + d) * m * l); g.fill(); } // 先崩成几大块，再碎成像素
      if (o.k === 'cut') { if (!this.g.live(o.c, o.r)) { this.fx.splice(i, 1); continue; } const [, h, S] = hue(o.n); for (const [w, b] of [[10, .16], [4.5, .4], [1.8, 1]]) { g.strokeStyle = hsl(h, S, 84, b * a * a); g.lineWidth = w; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.u, o.v); g.stroke(); } }
      if (o.k === 'soul') { const s = this.g.ship, P = q => { const e = q * q * (3 - 2 * q), X = o.x + (s.x - o.x) * e, Y = o.y + (s.y - o.y) * e, d = Math.sin(e * Math.PI) * 70; return [X, Y - d]; }, u = Math.max(0, (k - .18) / .82), m = (k < .18 ? k / .18 : 1 - u * .45) * 62, [X, Y] = P(u); for (let q = 1; q < 12; q++) { const A = P(Math.max(0, u - q * .022)), B = P(Math.max(0, u - (q - 1) * .022)); g.strokeStyle = hsl(o.h, o.s, 80, .55 * (1 - q / 12)); g.lineWidth = 9 * (1 - q / 12); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); } g.drawImage(this.glow(o.h, o.s), X - m, Y - m, m * 2, m * 2); g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, m * .15, 0, TAU); g.fill(); if (k > .97 && !o.hit) { o.hit = 1; this.fx.push({ k: 'boom', x: s.x, y: s.y, rad: 70, t: 0, life: .5, h: o.h, s: o.s }); } } // 整片的光收成一团，被飞机吸走
      if (o.k === 'chip') { const q = 1 - Math.exp(-4 * o.t); g.strokeStyle = `rgba(255,${Math.round(236 - o.heat * 110)},${Math.round(225 - o.heat * 170)},${a})`; g.lineWidth = 1.5; const x = o.x + o.vx * q * .25, y = o.y + o.vy * q * .25; g.beginPath(); g.moveTo(x, y); g.lineTo(x + o.vx * .04 * a, y + o.vy * .04 * a); g.stroke(); }
      if (o.k === 'lance') { const w = 1 - k, c = Math.cos(o.a), n = Math.sin(o.a), X = o.x + c * o.len, Y = o.y + n * o.len; for (const [m, b, q] of [[15, '255,120,40', .16], [6.5, '255,170,80', .5], [2.4, '255,250,232', 1]]) { g.strokeStyle = `rgba(${b},${q * w * w})`; g.lineWidth = m * w + .3; g.beginPath(); g.moveTo(o.x + c * 6, o.y + n * 6); g.lineTo(X, Y); g.stroke(); } if (o.stop) { const m = 34 * w; g.globalAlpha = w; g.drawImage(this.glow(26, 100), X - m, Y - m, m * 2, m * 2); g.globalAlpha = 1; } }
      if (o.k === 'gulp') { const q = k * k, d = 1 - q, A = Math.atan2(o.y - o.hy, o.x - o.hx) + q * 2.6, l = Math.hypot(o.x - o.hx, o.y - o.hy) * d, x = o.hx + Math.cos(A) * l, y = o.hy + Math.sin(A) * l, [, h, s] = hue(o.n); g.save(); g.translate(x, y); g.rotate(q * 5); hex(g, 0, 0, .95 * d + .05); g.fillStyle = hsl(h, s, 50, .35); g.fill(); g.strokeStyle = hsl(h, s, 86, .9); g.lineWidth = 1.4; g.stroke(); g.restore(); }
      if (o.k === 'hexes') { for (const [z, b] of [[0, 1], [.14, .5]]) { const q = Math.max(0, out - z), r = o.rad * q / 15; if (!q) continue; for (const [w, c] of [[9, .13], [3.4, .35], [1.5, 1]]) { hex(g, o.x, o.y, r); g.strokeStyle = `rgba(255,${Math.round(236 - k * 60)},${Math.round(196 - k * 100)},${a * b * c})`; g.lineWidth = w; g.stroke(); } } }
      if (o.k === 'ring') { g.strokeStyle = hsl(o.h, o.s, 75, a); g.lineWidth = 2 * a + .4; g.beginPath(); g.arc(o.x, o.y, o.rad * (o.inward ? 1 - out : out) + .1, 0, TAU); g.stroke(); }
      if (o.k === 'boom') { const m = o.rad * (1 + out); g.globalAlpha = a * (o.dim ? .16 : .6) / (1 + lit++ * .7) * Math.min(1, 150 / m); g.drawImage(this.glow(o.h, o.s), o.x - m, o.y - m, m * 2, m * 2); g.globalAlpha = 1; g.strokeStyle = hsl(o.h, o.s, 82, a); g.lineWidth = 3.5 * a + .3; g.beginPath(); g.arc(o.x, o.y, o.rad * out + .1, 0, TAU); g.stroke(); }
      if (o.k === 'wave') { for (const [w, b] of [[46, .08], [18, .16], [3, .8]]) { g.strokeStyle = hsl(o.h, o.s, 80, b * a); g.lineWidth = w; g.beginPath(); g.arc(o.x, o.y, o.rad * out + .1, 0, TAU); g.stroke(); } }
      if (o.k === 'pulse') this.jet(g, o.x, o.y, o.a, o.len * Math.min(1, k * 8 + .3), o.w * 1.15 * (1 - k) ** .7 + .1, ['60,150,225', '140,220,250', '255,255,255'], a, o.stop);
      if (o.k === 'mega') { this.pierce(g, o, k); }
      if (o.k === 'zap') { g.beginPath(); for (const p of o.p) g.lineTo(p[0], p[1]); g.strokeStyle = hsl(140, 100, 65, a * .4); g.lineWidth = 3; g.stroke(); g.strokeStyle = hsl(140, 100, 93, a); g.lineWidth = 1; g.stroke(); }
      if (o.k === 'bolt') this.arc(g, o, k);
      if (o.k === 'rail' && rails++ < 6) this.rings(g, o.x, o.y, o.a, o.len, o.w, k, 9 * o.len / 520); if (o.k === 'slam') this.slam(g, o, k);
    }
  }
  mill(g, dt) { // 精炼台：平时白色、几乎不动；一开炼就顺时针转，越转越快、越来越红；炼完倒着转（逆时针），边转边慢下来，凉回白色
    const G = this.g, b = G.base, on = G.brew > 0, w = this.red = (this.red || 0) + ((G.warm || 0) - (this.red || 0)) * Math.min(1, dt * 5);
    this.pace = (this.pace || 0) + ((on ? 1.1 + w * 2.6 : -.05 - w * 3) - (this.pace || 0)) * Math.min(1, dt * 1.3); const a = this.gear = (this.gear || 0) + dt * this.pace;
    const H = 42 - w * 40, hot = (l, k) => `hsla(${H},${Math.min(92, w * 260)}%,${l}%,${k})`, R = 46 + w * 62; // 白 → 暖黄 → 橙 → 红
    const six = (m, t) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(b.x + Math.cos(t + i * TAU / 6) * m, b.y + Math.sin(t + i * TAU / 6) * m); g.closePath(); };
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .2 * (1 - w); g.drawImage(this.glow(200, 20), b.x - 56, b.y - 56, 112, 112); g.globalAlpha = Math.min(1, w * 1.1) * (.86 + Math.sin(this.t * 5) * .08); g.drawImage(this.glow(Math.max(0, Math.round(H / 6) * 6), 95), b.x - R, b.y - R, R * 2, R * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.lineJoin = 'round'; g.lineCap = 'round';
    six(28, a); g.fillStyle = '#0c1115'; g.fill(); g.fillStyle = hot(48, w * .5); g.fill(); g.lineWidth = 2.4; g.strokeStyle = hot(92 - w * 30, 1); g.stroke();
    for (let i = 0; i < 6; i++) { const z = a + i * TAU / 6, c = Math.cos(z), n = Math.sin(z); g.lineWidth = 1.6; g.strokeStyle = hot(84 - w * 22, .75); g.beginPath(); g.moveTo(b.x + c * 28, b.y + n * 28); g.lineTo(b.x + Math.cos(z + .5) * 15, b.y + Math.sin(z + .5) * 15); g.stroke(); } // 六根斜叶片，转起来才看得出方向
    six(12, a * 1.6); g.fillStyle = hot(94 - w * 30, .22 + w * .75); g.fill(); g.lineWidth = 1.5; g.strokeStyle = hot(95 - w * 20, 1); g.stroke();
    if ((this.told = (this.told || 0) - dt) <= 0 && G.milled) { if (this.nums) this.texts.push({ x: b.x, y: b.y - 44, s: `+${G.milled} 晶体`, t: 0, life: 1.1, h: 190 }); G.milled = 0; this.told = .8; }
  }
  crew(g, dt, h, sat) {
    if (this.g.intro > 0) { const s = this.g.ship, c = Math.cos(s.a), n = Math.sin(s.a), k = Math.min(1, this.g.intro); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const o = (noise(i, 5) - .5) * 90, d = 26 + noise(i, Math.round(this.t * 24)) * 190 * k, x = s.x - c * d - n * o, y = s.y - n * d + c * o; g.strokeStyle = `rgba(190,225,255,${.55 * k})`; g.lineWidth = i % 4 ? 1.2 : 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - c * 46 * k, y - n * 46 * k); g.stroke(); } g.globalCompositeOperation = 'source-over'; }
    const G = this.g, s = G.ship, T = this.trail; T.push([s.x - Math.cos(s.a) * 7, s.y - Math.sin(s.a) * 7]); if (T.length > 26) T.shift(); const hot = G.boost > 0;
    g.globalCompositeOperation = 'lighter'; for (let i = 1; i < T.length; i++) { g.strokeStyle = hsl(hot ? 34 : h, hot ? 95 : sat, 72, i / T.length * .45); g.lineWidth = i / T.length * (hot ? 7 : 4); g.beginPath(); g.moveTo(...T[i - 1]); g.lineTo(...T[i]); g.stroke(); }
    const m = hot ? 80 + Math.sin(this.t * 18) * 8 : 40; g.globalAlpha = hot ? .9 : .7; g.drawImage(hot ? this.glow(34, 95) : this.glow(205, 30), s.x - m, s.y - m, m * 2, m * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const plane = (x, y, a, k, body) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, 9.5); g.lineTo(-4.5, 0); g.lineTo(-9, -9.5); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 2.2; g.strokeStyle = '#fff'; g.fillStyle = body; g.fill(); g.stroke(); g.restore(); };
    for (const w of G.wings) plane(w.x, w.y, w.a, .58, hsl(h, sat, 60));
    for (const o of G.drones) { g.save(); g.translate(o.x, o.y); g.rotate(this.t * 3); g.strokeStyle = 'hsl(140,44%,72%)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 7, .4, 2.3); g.moveTo(-7 * Math.cos(.4), -7 * Math.sin(.4)); g.arc(0, 0, 7, .4 + Math.PI, 2.3 + Math.PI); g.stroke(); g.rotate(Math.PI / 4 - this.t * 3); g.fillStyle = '#fff'; g.fillRect(-2.8, -2.8, 5.6, 5.6); if (o.load) { g.fillStyle = '#bfe2ea'; g.fillRect(-4.6, -4.6, 9.2, 9.2); } g.restore(); }
    for (const o of G.hunters) { const k = o.glow || 0, hot = Math.max(0, Math.min(1, ((o.cd ?? 0) - 1.7) / 3.1)), kick = Math.max(0, (o.kick || 0) / .5), warm = Math.min(1, hot * 1.5), mix = (a, b, t) => a.map((v, q) => Math.round(v + (b[q] - v) * t)).join(), open = 11.5 + kick * 2, R0 = 3.9 + k * 1.1, bx = -7.5 + (R0 + .9) / (open / Math.hypot(12.5, open)); /* 球卡在 V 里，两条边都贴着 */ g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.lineCap = g.lineJoin = 'round'; // 激光无人机：一笔折出来的宽口“V”托着一颗光球，跟矿石边线一样的发光细线。开完火从折角开始泛暖光，慢慢凉回白色
      g.globalCompositeOperation = 'lighter'; const c = mix([226, 240, 248], [255, 168, 104], warm); for (const [w, a] of [[8, .1], [4.6, .22], [1.9, 1]]) { const q = g.createLinearGradient(-8, 0, 6, 0); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.75, `rgba(${mix([240, 246, 250], [255, 214, 180], warm)},${a})`); q.addColorStop(1, `rgba(255,255,255,${a})`); g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(5, -open); g.lineTo(-7.5, 0); g.lineTo(5, open); g.stroke(); }
      const e = Math.max(hot * .8, k), m = 9 + e * 13; g.globalAlpha = .45 + e * .55; g.drawImage(this.glow(hot > .05 ? 24 : 200, hot > .05 ? 90 : 40), bx - m, -m, m * 2, m * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgb(${mix([255, 255, 255], [255, 186, 132], warm)})`; g.beginPath(); g.arc(bx, 0, R0, 0, TAU); g.fill(); g.restore(); }
    for (const o of G.bots) { g.save(); g.translate(o.x, o.y); g.lineJoin = g.lineCap = 'round';
      if (o.k === 'drill') { const q = [[120, 225, 235], [238, 244, 236], [255, 172, 84], [255, 66, 44]], u = Math.min(2.999, (o.heat || 0) * 3), i = Math.floor(u), v = u - i, c = q[i].map((n, e) => Math.round(n + (q[i + 1][e] - n) * v)).join(), spin = o.spin = (o.spin || 0) + dt * (o.dig ? 20 : o.rest > 0 ? -2 - 5 * o.heat : 4); g.rotate(o.a); if (o.heat > .3) { const m = 12 + o.heat * 16; g.globalCompositeOperation = 'lighter'; g.globalAlpha = (o.heat - .3) * 1.1; g.drawImage(this.glow(12, 100), 4 - m, -m, m * 2, m * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        g.strokeStyle = `rgb(${c})`; g.fillStyle = `rgba(${c},.2)`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(15, 0); g.lineTo(-2, -7); g.lineTo(-2, 7); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 3; i++) { const p = ((spin * .16 + i / 3) % 1 + 1) % 1, x = -2 + p * 17, h = 7 * (1 - p); g.moveTo(x - 2.2, -h); g.lineTo(x + 1.2, h); } g.stroke(); g.lineWidth = 1.7; g.strokeRect(-8, -4, 6, 8); } // 螺纹往前跑，看着就是在转
      if (o.k === 'bomb') { g.rotate(this.t * 1.4); hex(g, 0, 0, .62); g.fillStyle = '#1c1710'; g.fill(); g.strokeStyle = '#ffe2ae'; g.lineWidth = 1.6; g.stroke(); const n = o.t > 6.4 ? 0 : 3; g.fillStyle = '#ffcf86'; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(Math.cos(i * TAU / 3) * 3.7, Math.sin(i * TAU / 3) * 3.7, 1.7, 0, TAU); g.fill(); } }
      if (o.k === 'frost') { g.rotate(this.t * .9); g.strokeStyle = '#c9efff'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6, c = Math.cos(a), n = Math.sin(a); g.moveTo(0, 0); g.lineTo(c * 10, n * 10); for (const e of [-1, 1]) { g.moveTo(c * 6, n * 6); g.lineTo(c * 6 + Math.cos(a + e * .9) * 3.4, n * 6 + Math.sin(a + e * .9) * 3.4); } } g.stroke(); }
      if (o.k === 'burn') { const m = 15 + Math.sin(this.t * 11) * 2; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4 + .6 * Math.max(0, 1 - Math.max(0, o.t) / 7); g.drawImage(this.glow(18, 100), -m, -m, m * 2, m * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#ff9a5c'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 3; i++) { const a = this.t * 2.4 + i * TAU / 3; g.moveTo(Math.cos(a) * 8.5, Math.sin(a) * 8.5); g.arc(0, 0, 8.5, a, a + 1.4); } g.stroke(); g.fillStyle = '#ffe3bd'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); }
      g.restore(); }
    { const k = this.kick = Math.max(0, (this.kick || 0) - dt * 4.5), q = 9 * k * k; plane(s.x - Math.cos(s.a) * q, s.y - Math.sin(s.a) * q, s.a, 1, '#fff'); } if (G.mark) { const M = G.mark; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(M.x, M.y, 11 + Math.sin(this.t * 8) * 2, 0, TAU); g.stroke(); }
  }
  labels(g, dt) {
    g.textAlign = 'center'; for (let i = this.texts.length - 1; i >= 0; i--) { const o = this.texts[i]; o.t += dt; if (o.t > o.life) { this.texts.splice(i, 1); continue; } const k = o.t / o.life, y = o.y - 34 * (1 - (1 - k) ** 2), size = o.big ? 17 : 13; g.globalAlpha = Math.min(1, (1 - k) * 2.4); g.font = `700 ${size * (k < .1 ? .7 + k * 3 : 1)}px ui-rounded,"SF Pro Rounded",-apple-system,"PingFang SC","Microsoft YaHei",sans-serif`; g.lineWidth = 3.5; g.strokeStyle = 'rgba(5,7,9,.85)'; g.strokeText(o.s, o.x, y); g.fillStyle = hsl(o.h, o.sat ?? 95, 85); g.fillText(o.s, o.x, y); } g.globalAlpha = 1;
  }
}
export { hue };
