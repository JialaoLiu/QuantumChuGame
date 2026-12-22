// 通关：挖走的像素按当初挖掉的顺序飞回来，一层层拼回整颗星球，最后点亮。画在主画布上，不碰规则。
import { HUES } from './data.js';
const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), io = v => { v = clamp(v); return v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2; }, out = v => 1 - (1 - clamp(v)) ** 3, COLS = 126, IN = 1.3, LAYER = 3.4, FLY = 1.7, LIT = IN + LAYER + FLY + .5;
export const LIT_AT = LIT;
export class Ending {
  constructor(G, few) {
    const L = G.cur, C = []; this.t = 0; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let i = 0; i < L.type.length; i++) if (L.hard[i] > 0 && L.type[i] !== 9) { const c = i % COLS, r = (i - c) / COLS, x = c + (r & 1 ? .5 : 0), y = r * .866; C.push([x, y, L.hue[i] % 8]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, P = this.P = 8, R = this.R = C.reduce((m, [x, y]) => Math.max(m, Math.hypot(x - mx, y - my)), 1) + 1, side = Math.ceil(R * 2 * P); this.side = side;
    const tone = (h, l) => `hsl(${HUES[h][1]} ${HUES[h][2]}% ${l}%)`; // 每层单独一张图，拼到哪层亮到哪层
    this.pics = HUES.map((_, h) => { const cells = C.filter(c => c[2] === h); if (!cells.length) return null; const c = document.createElement('canvas'); c.width = c.height = side; const g = c.getContext('2d'); for (const [x, y] of cells) { const k = Math.sin(x * 12.9 + y * 78.2) * 43758.5; g.fillStyle = tone(h, 52 + (k - Math.floor(k)) * 26); g.beginPath(); for (let j = 0; j < 6; j++) { const a = j * TAU / 6 + TAU / 12; g.lineTo((x - mx + R) * P + Math.cos(a) * P * .53, (y - my + R) * P + Math.sin(a) * P * .53); } g.fill(); } return c; });
    const n = Math.min(C.length, few ? 1300 : 2600); this.bits = Array.from({ length: n }, (_, i) => { const [x, y, h] = C[Math.floor((i + Math.random()) / n * C.length)]; return { x: x - mx, y: y - my, h, a: Math.random() * TAU, d: .75 + Math.random() * .7, w: IN + h / 8 * LAYER + Math.random() * .7, s: 1.6 + Math.random() * 1.8, c: tone(h, 66 + Math.random() * 20) }; });
    this.stars = Array.from({ length: 150 }, () => [Math.random(), Math.random(), Math.random()]); const c = this.halo = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.3, 'rgba(190,225,255,.5)'); q.addColorStop(1, 'rgba(120,170,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  }
  draw(g, W, H, d, dt) {
    const t = this.t += dt, X = W / 2, Y = H * (H > W ? .38 : .36), m = Math.min(W * .37, H * (H > W ? .3 : .25)), z = m / this.R, far = Math.hypot(W, H) * .62, lit = out((t - LIT) / 1.2), beat = 1 + Math.sin(t * 1.3) * .012 * lit;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = clamp(t / 1.1); g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; if (t < .3) return;
    for (const [a, b, c] of this.stars) { g.fillStyle = `rgba(214,228,240,${clamp(t - .6) * (.12 + c * .5) * (.75 + Math.sin(t * (1 + c * 2) + a * 40) * .25)})`; const q = .8 + c * 1.3; g.fillRect(a * W, b * H, q, q); }
    const pull = clamp((t - IN) / (LAYER + FLY)), near = t < LIT ? Math.max(0, (t - LIT + .5) * 2) : 0; g.globalCompositeOperation = 'lighter';
    { const q = m * (1.1 + pull * .5 + lit * 1.15) * beat; g.globalAlpha = pull * .16 + lit * .42; g.drawImage(this.halo, X - q, Y - q, q * 2, q * 2); }
    if (lit) { const q = g.createRadialGradient(X, Y, m * .9, X, Y, m * 2.1); q.addColorStop(0, 'rgba(207,230,255,.5)'); q.addColorStop(1, 'rgba(207,230,255,0)'); g.fillStyle = q; g.globalAlpha = .3 * lit; g.beginPath(); for (let i = 0; i < 22; i++) { const a = i * 2.399 + t * .04, l = m * (1.75 + Math.sin(i * 5.3 + t * .7) * .35), w = .012 + (i % 5) * .007; g.moveTo(X, Y); g.lineTo(X + Math.cos(a - w) * l, Y + Math.sin(a - w) * l); g.lineTo(X + Math.cos(a + w) * l, Y + Math.sin(a + w) * l); g.closePath(); } g.fill(); }
    g.globalCompositeOperation = 'source-over'; const s = this.R * z * beat; // 已经拼好的层
    this.pics.forEach((c, h) => { if (!c) return; const k = clamp((t - (IN + h / 8 * LAYER + FLY * .75)) / .9); if (!k) return; g.globalAlpha = k * (.62 + lit * .38); g.drawImage(c, X - s, Y - s, s * 2, s * 2); });
    g.globalCompositeOperation = 'lighter'; if (lit) { g.globalAlpha = lit * (.2 + Math.sin(t * 1.3) * .05); for (const c of this.pics) if (c) g.drawImage(c, X - s, Y - s, s * 2, s * 2); }
    if (t < LIT) for (const b of this.bits) { const k = (t - b.w) / FLY; if (k <= 0 || k > 1.25) continue; const at = v => { const e = io(v), r = (1 - e) * far * b.d, a = b.a + (1 - e) * 2.6; return [X + b.x * z + Math.cos(a) * r, Y + b.y * z + Math.sin(a) * r]; }, p = at(k), q = at(k - .035); g.globalAlpha = Math.min(1, k * 5) * (k > 1 ? 1 - (k - 1) * 4 : 1); g.strokeStyle = b.c; g.lineWidth = b.s; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0] + .6, p[1]); g.stroke(); }
    if (near) { const q = m * (2.2 - near * 1.9); g.globalAlpha = near * .8; g.drawImage(this.halo, X - q, Y - q, q * 2, q * 2); }
    const f = t - LIT; if (f > 0) { if (f < .8) { g.globalAlpha = (1 - f / .8) ** 2; g.fillStyle = '#eef6ff'; g.fillRect(0, 0, W, H); } for (let i = 0; i < 3; i++) { const k = (f - i * .28) / 2.2; if (k <= 0 || k >= 1) continue; const h = HUES[[7, 1, 3][i]]; g.globalAlpha = (1 - k) * .9; g.strokeStyle = `hsl(${h[1]} ${h[2]}% 78%)`; g.lineWidth = 1 + (1 - k) * 7; g.beginPath(); g.arc(X, Y, m + out(k) * far, 0, TAU); g.stroke(); } }
    // 飞机绕着星球飞，后面拖一条线
    const o = out((t - .8) / 2), a = t * .55 - 1.2, rx = m * (1.42 + (1 - o) * 1.6), ry = rx * .36, tilt = -.35, at = v => { const x = Math.cos(v) * rx, y = Math.sin(v) * ry; return [X + x * Math.cos(tilt) - y * Math.sin(tilt), Y + x * Math.sin(tilt) + y * Math.cos(tilt), y]; }, back = v => at(v)[2] < 0 && Math.hypot(at(v)[0] - X, at(v)[1] - Y) < m * .97;
    for (let i = 1; i < 46; i++) { const v = a - i * .03; if (back(v)) continue; const p = at(v), q = at(v - .03); g.globalAlpha = o * (1 - i / 46) ** 2 * .8; g.strokeStyle = '#d8ecff'; g.lineWidth = 2.4 * (1 - i / 46) + .3; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    if (!back(a)) { const p = at(a), q = at(a + .02), b = Math.atan2(q[1] - p[1], q[0] - p[0]); g.globalCompositeOperation = 'source-over'; g.globalAlpha = o; g.save(); g.translate(p[0], p[1]); g.rotate(b); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(10, 0); g.lineTo(-7, 6); g.lineTo(-4, 0); g.lineTo(-7, -6); g.fill(); g.restore(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}
