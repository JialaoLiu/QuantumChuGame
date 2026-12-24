// 羊皮纸地图：一张纸铺在桌上，走过的地方才上墨。规则和移动全归原版 World，这里只画。
const R = 30, SIDE = R * 2 + 1, touch = matchMedia('(pointer:coarse)').matches, T = touch ? 28 : 36, PAD = 5, N = (SIDE + PAD * 2) * T;
const INK = '#3a2413', FADED = '#3a241366';
const rnd = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const el = (cls, parent) => { const e = document.createElement('div'); e.className = cls; parent?.append(e); return e; };

// ---------- 纸 ----------
function noiseField(n, cells, seed) {
  const r = rnd(seed), g = new Float32Array((cells + 2) ** 2).map(() => r()), w = cells + 2, out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) { const v = y / n * cells, j = v | 0, b = v - j, bb = b * b * (3 - 2 * b); for (let x = 0; x < n; x++) { const u = x / n * cells, i = u | 0, a = u - i, aa = a * a * (3 - 2 * a), k = j * w + i; out[y * n + x] = (g[k] * (1 - aa) + g[k + 1] * aa) * (1 - bb) + (g[k + w] * (1 - aa) + g[k + w + 1] * aa) * bb; } }
  return out;
}
export function parchment(size, { folds = 3, seed = 5, edge = .022 } = {}) {
  const n = Math.min(size, 900), small = canvas(n), x = small.getContext('2d'), im = x.createImageData(n, n), d = im.data, A = noiseField(n, 5, seed), B = noiseField(n, 17, seed + 1), C = noiseField(n, 60, seed + 2), E = noiseField(n, 34, seed + 4), r = rnd(seed + 9);
  const lines = []; for (let i = 1; i <= folds; i++) lines.push(i / (folds + 1) + (r() - .5) * .02);
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) {
    const k = y * n + i, u = i / n, v = y / n, e = Math.min(u, v, 1 - u, 1 - v), rag = edge * (.35 + .9 * E[k] + .5 * C[k]), inside = e - rag;
    let l = .80 + .16 * (A[k] - .5) + .13 * (B[k] - .5) + .05 * (C[k] - .5);
    l -= .20 * Math.exp(-inside * 16) + .30 * Math.exp(-inside * 90); if (B[k] > .72) l -= (B[k] - .72) * .35;
    for (const f of lines) for (const q of [u, v]) { const s = q - f - (C[k] - .5) * .003; l += .09 * Math.exp(-((s + .0022) ** 2) / 5e-6) - .13 * Math.exp(-((s - .0012) ** 2) / 5e-6); l -= .018 * Math.exp(-Math.abs(s) * 60); }
    d[k * 4] = 255 * Math.min(1, l * 1.03); d[k * 4 + 1] = 255 * Math.min(1, l * .87 - .012); d[k * 4 + 2] = 255 * Math.min(1, l * .64 - .03); d[k * 4 + 3] = 255 * Math.min(1, Math.max(0, inside * n * .9));
  }
  x.putImageData(im, 0, 0); if (n === size) return small; const c = canvas(size), y = c.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(small, 0, 0, size, size);
  // 纸的细颗粒按成品大小铺，放大也不会糊成方块
  const tile = canvas(256), q = tile.getContext('2d'), g = q.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = r() < .5 ? 0 : 255; g.data.set([v, v * .93, v * .8, 5 + r() * 17], i * 4); } q.putImageData(g, 0, 0);
  y.globalCompositeOperation = 'source-atop'; y.fillStyle = y.createPattern(tile, 'repeat'); y.fillRect(0, 0, size, size); for (let i = 0; i < 2600; i++) { const px = r() * size, py = r() * size, a = r() * 6.3, L = 4 + r() * 22; y.strokeStyle = r() < .5 ? '#7a552a14' : '#fff2d018'; y.lineWidth = .6 + r(); y.beginPath(); y.moveTo(px, py); y.quadraticCurveTo(px + Math.cos(a) * L * .5 + r() * 4, py + Math.sin(a) * L * .5 + r() * 4, px + Math.cos(a) * L, py + Math.sin(a) * L); y.stroke(); }
  return c;
}

// ---------- 墨线 ----------
class Pen {
  constructor(ctx) { this.c = ctx; }
  at(x, y, s, seed) { this.x = x; this.y = y; this.s = s; this.r = rnd(seed); return this; }
  // 抖一点的线，粗细也不匀，像羽毛笔画的
  line(p, { w = 1.5, close = false, fill = null, color = INK } = {}) {
    const c = this.c, j = () => (this.r() - .5) * this.s * .05, q = p.map(([a, b]) => [this.x + a * this.s + j(), this.y + b * this.s + j()]); if (close) q.push(q[0]);
    if (fill) { c.fillStyle = fill; c.beginPath(); q.forEach((v, i) => (i ? c.lineTo(...v) : c.moveTo(...v))); c.fill(); }
    c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
    for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]]; c.lineWidth = w * (.75 + this.r() * .6) * (T / 36); c.beginPath(); c.moveTo(...a); c.quadraticCurveTo((a[0] + b[0]) / 2 + j(), (a[1] + b[1]) / 2 + j(), ...b); c.stroke(); }
    return this;
  }
  hatch(x0, y0, x1, y1, n, dx, dy) { for (let i = 0; i < n; i++) { const t = i / (n - 1 || 1), a = x0 + (x1 - x0) * t, b = y0 + (y1 - y0) * t; this.line([[a, b], [a + dx, b + dy]], { w: .9, color: '#3a2413b0' }); } return this; }
  arc(x, y, rx, ry, a0 = 0, a1 = 6.3, o) { const p = []; for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12; p.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); } return this.line(p, o); }
}
const PAPER = '#e3cda0', house = (p, x, y, w, h) => p.line([[x - w, y], [x - w, y - h], [x, y - h * 1.9], [x + w, y - h], [x + w, y]], { fill: PAPER, close: true }).line([[x - w * 1.2, y - h * .92], [x, y - h * 1.95], [x + w * 1.2, y - h * .92]], { w: 2 });
const peak = (p) => p.line([[-1, .6], [-.55, -.15], [-.3, .02], [.1, -.8], [.45, -.2], [.6, -.3], [1, .6]], { fill: PAPER, w: 1.8 }).hatch(.14, -.62, .7, .3, 6, .1, .3);
const pick = (p) => p.line([[-.18, .55], [.2, .08]], { w: 2 }).line([[-.05, -.02], [.18, .06], [.32, .28]], { w: 2.4 });
const ICON = {
  A: (p) => { house(p, 0, .55, .62, .5); p.line([[-.12, .55], [-.12, .2], [.14, .2], [.14, .55]], { fill: '#6b3d1c' }).line([[.35, -.2], [.35, -.55], [.5, -.55], [.5, -.05]]).arc(.5, -.8, .12, .1).arc(.68, -1.02, .16, .12); },
  I: (p) => { peak(p); pick(p); }, C: (p) => { peak(p); p.arc(0, .42, .26, .2, 0, 6.3, { fill: '#2a1a10' }); }, S: (p) => { peak(p); for (const x of [-.2, 0, .2]) p.line([[x, .5], [x + .08, .3], [x - .04, .14], [x + .06, -.05]], { color: '#7a5a10', w: 1.8 }); },
  H: (p) => { house(p, 0, .5, .5, .42); p.line([[-.22, .1], [0, .3], [-.05, .5]], { w: 1 }).line([[-.5, -.05], [-.28, -.3]], { color: PAPER, w: 4 }); },
  V: (p) => { peak(p); p.arc(-.02, .6, .34, .5, 3.14, 6.28, { fill: '#2a1a10' }); },
  O: (p) => { house(p, -.55, .25, .34, .3); house(p, .5, .2, .34, .32); house(p, 0, .62, .42, .38); },
  Y: (p) => { p.line([[-.95, .6], [-.95, -.3], [-.8, -.45], [-.62, -.25], [-.6, .6]], { fill: PAPER }).line([[-.4, .6], [-.4, -.95], [-.2, -.75], [-.06, -.98], [-.04, .6]], { fill: PAPER }).line([[.15, .6], [.15, -.5], [.42, -.72], [.46, .6]], { fill: PAPER }).line([[.62, .6], [.62, .0], [.95, -.18], [.95, .6]], { fill: PAPER }); for (const [x, y] of [[-.8, 0], [-.25, -.4], [-.25, 0], [.3, -.2], [.3, .15], [.78, .25]]) p.line([[x - .05, y], [x + .05, y]], { w: 2.4 }); p.hatch(-.35, -.6, -.35, .5, 7, .1, .06); },
  P: (p) => { p.line([[-.6, .5], [0, -.35], [.6, .5]], { fill: PAPER, close: true, w: 1.8 }).line([[0, -.35], [.05, .5]]).line([[0, -.35], [0, -.95], [.36, -.8], [0, -.64]], { fill: '#8a3a22' }); },
  W: (p) => { p.line([[-.95, .45], [-.55, -.05], [.35, -.6], [.9, -.62], [.7, -.15], [-.1, .4]], { fill: PAPER, close: true, w: 2 }).arc(.36, -.33, .13, .12).line([[-.55, -.05], [-.8, -.4], [-.3, -.22]]).line([[-.1, .4], [.1, .72], [.28, .16]]).hatch(-.6, .3, .3, -.15, 6, .1, .12).line([[-1.1, .62], [-.4, .5], [.2, .66], [1, .55]]); },
  B: (p) => { for (const k of [.92, .66, .4]) p.arc(0, .15, k, k * .5, 0, 6.3, { fill: k < .5 ? '#2a1a10' : null }); p.hatch(-.6, .3, .6, .3, 8, .06, .14); },
  F: (p) => { p.line([[-.65, .6], [.6, -.65]], { w: 2.2 }).line([[.65, .6], [-.6, -.65]], { w: 2.2 }).line([[-.62, .28], [-.3, .58]], { w: 2 }).line([[.62, .28], [.3, .58]], { w: 2 }); },
  M: (p) => { for (const y of [.25, .5, .72]) p.line([[-.9, y], [-.6, y - .1], [-.3, y], [0, y - .1], [.3, y], [.6, y - .1], [.9, y]], { color: '#3e4a2c' }); for (const x of [-.55, -.3, .25, .5]) p.line([[x, .25], [x + .06, -.45]]).line([[x + .06, -.45], [x + .08, -.7]], { w: 4 }); },
  X: (p) => { p.line([[-1.05, .35], [-.7, -.2], [-.2, -.3], [-.05, -.75], [.25, -.8], [.35, -.3], [.8, -.25], [1.1, .3], [.6, .55], [-.6, .58]], { fill: '#3a2413', close: true, w: 2 }).line([[-.6, .1], [.7, .08]], { color: PAPER }).line([[.02, -.55], [.2, -.57]], { color: '#c2502e', w: 2.6 }); },
  U: (p) => { p.line([[-.8, .5], [-.55, .1], [-.3, .5]], { fill: PAPER }).line([[.2, .5], [.5, 0], [.85, .5]], { fill: PAPER }).line([[-.2, .55], [.05, -.35], [.15, .55]], { w: 2 }).line([[-.12, 0], [.2, -.05]], { w: 2 }); },
};
const LABEL = (s) => s.replace(/&nbsp;/g, '');

export class WorldMap {
  constructor() {
    this.root = el('', document.body); this.root.id = 'mapRoot'; this.sheet = el('sheet', this.root); this.me = null; this.x = this.y = R; this.zoom = 1; this.z = 1; this.on = false; this.trail = [];
    const tap = (e) => { if (!this.on || Engine.keyLock || !World.state) { clearInterval(this.hold); return; } const b = this.me.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2); if (Math.hypot(dx, dy) < 8) return; Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? World.moveEast() : World.moveWest()) : dy > 0 ? World.moveSouth() : World.moveNorth(); };
    // 点人的哪一边就往哪边走，按住一直走
    this.root.addEventListener('pointerdown', (e) => { if (e.button > 0) return; this.last = e; tap(e); clearInterval(this.hold); this.hold = setInterval(() => tap(this.last), 210); }); this.root.addEventListener('pointermove', (e) => { this.last = e; });
    const stop = () => clearInterval(this.hold); this.root.addEventListener('pointerleave', stop); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, stop, true); // 遇敌时地图会藏起来，松手要在整页上听
    this.root.addEventListener('wheel', (e) => { this.zoom = e.deltaY > 0 ? 0 : 1; }, { passive: true });
    World.drawMap = () => { if (!$('#map').length) $('<div>').attr('id', 'map').appendTo('#worldOuter'); this.dirty = true; };
  }
  build() {
    if (this.me) return; const paper = parchment(N); paper.className = 'paper'; this.sheet.style.width = this.sheet.style.height = N + 'px'; this.paper = paper; this.wash = canvas(N); this.ink = canvas(N); this.top = canvas(N); this.top.className = 'top'; { const m = 80, q = (N >> 1) + m * 2, s = canvas(q), d = s.getContext('2d'); d.shadowColor = '#000c'; d.shadowBlur = 22; d.shadowOffsetX = q; d.shadowOffsetY = 7; d.drawImage(paper, m - q, m, N >> 1, N >> 1); s.className = 'shade'; s.style.cssText = `left:${-m * 2}px;top:${-m * 2}px;width:${q * 2}px;height:${q * 2}px`; this.sheet.append(s, this.top); }
    const c = paper.getContext('2d'), p = new Pen(c), m = PAD * T * .62; // 边框和罗盘
    for (const [k, w] of [[m, 2.2], [m + 7, 1]]) p.at(0, 0, 1, 3).line([[k, k], [N - k, k], [N - k, N - k], [k, N - k]], { close: true, w, color: '#3a2413a0' });
    p.at(N - PAD * T * 1.9, N - PAD * T * 1.9, T * 2.1, 8); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, L = i % 2 ? .55 : 1; p.line([[Math.cos(a - .3) * .2, Math.sin(a - .3) * .2], [Math.cos(a) * L, Math.sin(a) * L], [Math.cos(a + .3) * .2, Math.sin(a + .3) * .2]], { fill: i % 2 ? null : '#3a241350', color: '#3a2413a0' }); } c.font = `${T * .9}px KaiTi,STKaiti,serif`; c.fillStyle = '#3a2413c0'; c.textAlign = 'center'; c.fillText('北', p.x, p.y - T * 2.35);
    this.path = canvas(N); this.me = el('me', this.sheet); this.me.append(el('dot')); this.sheet.append(el('sheen'));
  }
  px(i) { return (i + PAD + .5) * T; }
  show(on) {
    this.on = on; this.root.classList.toggle('on', on); if (!on) { clearInterval(this.hold); return; }
    this.build(); for (const c of [this.wash, this.ink, this.path]) c.getContext('2d').clearRect(0, 0, N, N); this.known = new Map(); this.all = true; this.trail = []; this.x = this.tx = World.curPos[0]; this.y = this.ty = World.curPos[1]; this.zoom = 1; this.z = this.fit(); this.cx = this.cy = this.px(R); this.dirty = true;
  }
  fit() { return Math.min(innerWidth, innerHeight - 40) / N; }
  draw() {
    this.dirty = false; if (!World.state) return; const { map, mask } = World.state, w = this.wash.getContext('2d'), c = this.ink.getContext('2d'), p = new Pen(c), big = [], kind = (i, j) => map[i][j] + (map[i][j] === 'P' && World.outpostUsed(i, j) ? 'u' : '');
    let redo = false; for (const [q, v] of this.known) if (kind(Math.floor(q / 99), q % 99) !== v) { redo = true; break; } if (redo) { c.clearRect(0, 0, N, N); this.all = true; } const box = [N, N, 0, 0], grow = (x, y) => { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }; // 地标和名字会伸出格子，变了就整张重画
    for (let i = 0; i < SIDE; i++) for (let j = 0; j < SIDE; j++) {
      if (!mask[i][j]) continue; const key = kind(i, j); if (!redo && this.known.get(i * 99 + j) === key) continue; const fresh = !this.known.has(i * 99 + j); this.known.set(i * 99 + j, key);
      const t = map[i][j], k = t[0], x = this.px(i), y = this.px(j), r = rnd(i * 733 + j * 31 + 7); grow(x, y);
      if (fresh) { const col = { ';': '70,88,48', ',': '150,120,48', '.': '120,104,84', '#': '120,104,84' }[k] || '130,90,50', g = w.createRadialGradient(x, y, 0, x, y, T * 1.15); g.addColorStop(0, `rgba(${col},${k === ';' ? .30 : .17})`); g.addColorStop(1, `rgba(${col},0)`); w.fillStyle = g; w.fillRect(x - T * 1.2, y - T * 1.2, T * 2.4, T * 2.4); }
      if (ICON[k]) { big.push([i, j]); continue; }
      if (k === ';') for (let q = 0; q < 2; q++) { const s = T * (.40 + r() * .16); p.at(x + (q ? .24 : -.22) * T + (r() - .5) * 5, y + (q ? .16 : -.12) * T + (r() - .5) * 5, s, r() * 1e6 | 0); p.line([[0, .75], [0, .4]]).line([[-.5, .45], [0, -.95], [.5, .45]], { close: true, fill: '#8d8c55', w: 1.2 }).hatch(.06, -.4, .22, .3, 3, .1, .1); }
      else if (k === ',') { if (r() < .55) { p.at(x + (r() - .5) * T * .6, y + (r() - .5) * T * .6, T * .3, r() * 1e6 | 0); for (const a of [-.45, 0, .45]) p.line([[a * .4, .5], [a, -.4]], { w: 1, color: '#5a4016b0' }); } }
      else if (k === '.') { if (r() < .4) { p.at(x + (r() - .5) * T * .6, y + (r() - .5) * T * .6, T * .2, r() * 1e6 | 0); p.arc(0, 0, .5, .35, 3.1, 6.4, { w: 1, color: FADED }); } }
      else if (k === '#') { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => { const v = map[i + a]?.[j + b]; return v && /[#PA]/.test(v[0]); }); p.at(x, y, T, 5 + i * j); for (const [a, b] of nb.length ? nb : [[.3, 0]]) for (const o of [-.10, .10]) p.line([[b * o, a * o], [a * .5 + b * o, b * .5 + a * o]], { w: 1.2, color: '#5a3515d0' }); }
    }
    for (const [i, j] of big) { // 地标最后画，压在上面
      const t = map[i][j], k = t[0], x = this.px(i), y = this.px(j), done = t.length > 1 || (k === 'P' && World.outpostUsed(i, j)); c.save(); if (done) c.globalAlpha = .45; p.at(x, y, T * (k === 'A' ? .95 : k === 'P' ? .55 : .85), i * 91 + j); ICON[k](p);
      const name = k === 'A' ? '村庄' : k === 'P' ? '' : LABEL(World.LANDMARKS[k]?.label || ''); if (name) { c.font = `${T * .46}px KaiTi,STKaiti,"Kaiti SC",serif`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#dcc597b0'; c.strokeText(name, x, y + T * 1.22); c.fillStyle = INK; c.fillText(name, x, y + T * 1.22); }
      if (t.length > 1) p.line([[-.8, .75], [.8, -.75]], { color: '#8a2a1a', w: 2.4 }); c.restore(); }
    const [a, b] = World.curPos; if (a !== this.tx || b !== this.ty) { const q = this.path.getContext('2d'); q.strokeStyle = '#8a2a1a90'; q.lineWidth = 2.2 * T / 36; q.setLineDash([4, 5]); q.beginPath(); q.moveTo(this.px(this.tx), this.px(this.ty)); q.lineTo(this.px(a), this.px(b)); q.stroke(); this.me.classList.toggle('flip', a < this.tx); grow(this.px(this.tx), this.px(this.ty)); grow(this.px(a), this.px(b)); this.tx = a; this.ty = b; }
    // 纸、水彩、墨线、脚印合成一张，只重画变了的那一块
    if (this.all) { box[0] = box[1] = 0; box[2] = box[3] = N; this.all = false; } if (box[2] < box[0]) return; const o = this.top.getContext('2d'), m = T * 4, X = Math.max(0, Math.floor(box[0] - m)), Y = Math.max(0, Math.floor(box[1] - m)), W = Math.min(N, Math.ceil(box[2] + m)) - X, H = Math.min(N, Math.ceil(box[3] + m)) - Y; o.clearRect(X, Y, W, H); for (const [q, how] of [[this.paper, 'source-over'], [this.wash, 'multiply'], [this.ink, 'source-over'], [this.path, 'source-over']]) { o.globalCompositeOperation = how; o.drawImage(q, X, Y, W, H, X, Y, W, H); } o.globalCompositeOperation = 'source-over';
  }
  step(dt, t) {
    if (!this.on || !this.me) return; if (this.dirty) this.draw(); const k = 1 - Math.exp(-dt * 11), s = 1 - Math.exp(-dt * 4);
    this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; const full = this.fit(), near = Math.max(full * 1.6, touch ? 1.05 : Math.min(1.25, innerHeight / (T * 19))); this.z += ((this.zoom ? near : full) - this.z) * s;
    const mx = this.px(this.x), my = this.px(this.y), half = N / 2, wx = this.zoom ? mx : half, wy = this.zoom ? my : half; this.cx += (wx - this.cx) * s; this.cy += (wy - this.cy) * s;
    this.me.style.transform = `translate(${mx}px,${my}px) scale(${Math.max(1, .55 / this.z)})`; this.sheet.style.transform = `translate(${innerWidth / 2 - this.cx * this.z}px,${innerHeight / 2 - this.cy * this.z}px) scale(${this.z})`; this.root.style.setProperty('--glow', (.9 + .06 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + .03 * Math.sin(t * 13)).toFixed(3));
  }
}
