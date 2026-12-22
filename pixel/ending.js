import { COLS } from './core.js';
// 通关：整颗星球只剩一层空壳 → 飞机点火冲破它 → 穿过星海 → 停在一颗行星的日出前。只用冷白、深蓝和一点暖光。
// 远景（星空、行星、日出）是一段着色器，飞机、空壳、碎片画在上面。
const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const T = { shell: .9, fire: 4.1, warp: 4.6, land: 7.2, text: 11 }; export const FIRE_AT = T.fire, LAND_AT = T.land, TEXT_AT = T.text;
const FS = `precision highp float; uniform vec2 res; uniform float t, warp, land, rise;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * ns(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
float stars(vec2 p, float n){ vec2 g = floor(p * n), f = fract(p * n) - .5; float r = h1(g); if (r < .9) return 0.; vec2 o = vec2(h1(g + 3.1), h1(g + 9.7)) - .5; float d = length(f - o * .7), tw = .7 + .3 * sin(t * (1. + r * 3.) + r * 90.); float b = (r - .9) * 10.; return (exp(-d * d * 900.) + exp(-d * 26.) * .22 * b) * tw * (.25 + b); }
void main(){
  vec2 p = (gl_FragCoord.xy - .5 * res) / min(res.x, res.y); vec3 c = vec3(0.);
  // 星空和很淡的星云
  float neb = fbm(p * 1.7 + 3.); vec3 sky = vec3(.010, .016, .030) + vec3(.05, .085, .16) * pow(neb, 3.) * 1.1; sky += vec3(.80, .89, 1.) * (stars(p, 34.) * .5 + stars(p + 5., 15.) * .9); c = sky * (1. - .7 * warp);
  // 冲刺：星星拉成从中心往外的长线
  if (warp > .001) { float a = atan(p.y, p.x), r = length(p); vec3 w = vec3(0.); for (int i = 0; i < 3; i++) { float n = 150. + float(i) * 130., id = floor(a / 6.2832 * n), s = h1(vec2(id, float(i) * 7. + 1.)), x = fract(s * 9. + log(r + .02) * .55 - t * (.9 + s * .9)); float line = pow(max(0., 1. - 2. * abs(fract(a / 6.2832 * n) - .5)), 1.6 + r * 2.5) * step(.5, s); w += mix(vec3(.42, .66, 1.), vec3(1.), s * s) * line * pow(x, 4.) * smoothstep(1., .93, x) * smoothstep(.03, .6, r); } c += w * warp * 2.3; c += vec3(.6, .8, 1.) * exp(-r * 7.) * warp * .55; }
  // 行星：只露出一道弧，太阳从弧线后面升起来
  if (land > .001) {
    float R = 2.1; vec2 o = vec2(0., -R - .03 - (1. - land) * .5), q = p - o; float d = length(q) - R; vec2 sd = normalize(vec2(.075, 1.)); float ang = acos(clamp(dot(normalize(q), sd), -1., 1.)), up = mix(-.09, .030, rise); vec2 sun = o + sd * (R + up); float near = exp(-ang * ang * 34.), wide = exp(-ang * ang * 7.), sr = length(p - sun);
    vec3 blue = vec3(.16, .42, 1.), ice = vec3(.62, .84, 1.), gold = vec3(1., .70, .38), body = vec3(0.); float pow1 = rise * .9 + .1;
    vec3 air = vec3(0.), land3 = vec3(0.); float px = 1.2 / min(res.x, res.y); if (d > -px) { float d0 = d; d = max(d, 0.); body = c * smoothstep(-.02, .12, d) * (1. - .55 * wide * rise); body += blue * exp(-d * 17.) * wide * .62 * pow1; body += ice * exp(-d * 80.) * wide * 1.25 * pow1; body += gold * exp(-d * 9.) * near * .62 * rise; body += vec3(1., .93, .82) * (smoothstep(.040, .034, sr) * 3. + .020 / (sr + .012) * rise * .55 + exp(-sr * 5.5) * .17 * rise); air = body; d = d0; }
    if (d < px) { float d0 = d; d = min(d, -1e-5); float e = exp(d * 24.); vec2 u = vec2(atan(q.x, q.y) * 7., pow(-d, .55) * 7.); float cl = smoothstep(.40, .74, fbm(u * vec2(1.6, 1.) + vec2(t * .012, 0.))); body = vec3(.006, .011, .022) + vec3(.05, .09, .17) * cl * exp(d * 2.6) * wide * (.4 + rise); body += (blue * .5 + ice * .35) * exp(d * 60.) * wide * pow1; body += mix(gold, ice, .35) * cl * exp(d * 11.) * exp(-ang * ang * 16.) * .75 * rise; body += vec3(1., .85, .62) * exp(-sr * 16.) * .55 * rise * exp(d * 30.); land3 = body; d = d0; } body = mix(land3, air, smoothstep(-px, px, d)); // 边缘按一个像素过渡，不出锯齿
    body += vec3(1., .86, .66) * exp(-abs(p.y - sun.y) * 130.) * exp(-abs(p.x - sun.x) * 3.4) * .30 * rise; // 一道很细的横向光
    c = mix(c, body, smoothstep(0., .35, land)); }
  c = 1. - exp(-c * 1.35); c += (h1(gl_FragCoord.xy + t) - .5) / 200.; gl_FragColor = vec4(c, 1.); }`;
export class Ending {
  constructor(G, few) {
    const L = G.cur, inside = i => L.hard[i] > 0 && L.type[i] !== 9; this.t = 0; this.few = few; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; const E = []; const at = (c, r) => [c + (r & 1 ? .5 : 0), r * .866];
    for (let i = 0; i < L.type.length; i++) if (inside(i)) { const c = i % COLS, r = (i - c) / COLS, [x, y] = at(c, r), odd = r & 1, N = [[1, 0], [odd ? 1 : 0, 1], [odd ? 0 : -1, 1], [-1, 0], [odd ? 0 : -1, -1], [odd ? 1 : 0, -1]]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); N.forEach(([a, b], k) => { if (inside((r + b) * COLS + c + a)) return; const z = k * TAU / 6, p = s => [x + Math.cos(z + s * TAU / 12) * .577, y + Math.sin(z + s * TAU / 12) * .577]; E.push([...p(-1), ...p(1)]); }); }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; this.R = Math.max(x1 - x0, y1 - y0) / 2; // 空壳的每一小段边：位置、角度、炸开时往哪飞
    this.edge = E.map(([a, b, c, d]) => { const x = (a + c) / 2 - mx, y = (b + d) / 2 - my, l = Math.hypot(x, y) || 1, v = .5 + Math.random() * 1.7; return { x, y, u: (c - a) / 2, w: (d - b) / 2, a: (Math.atan2(y, x) + TAU * 1.25) % TAU / TAU, vx: x / l * v + (Math.random() - .5) * .5, vy: y / l * v + (Math.random() - .5) * .5, s: (Math.random() - .5) * 9, r: Math.hypot(x, y) }; });
    this.dust = Array.from({ length: few ? 260 : 520 }, () => ({ a: Math.random() * TAU, r: Math.sqrt(Math.random()) * .95, w: Math.random() * 1.7, s: .7 + Math.random() * 1.3 })); this.gl = this.make();
    const h = this.halo = document.createElement('canvas'); h.width = h.height = 128; const g = h.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.22, 'rgba(196,226,255,.55)'); q.addColorStop(1, 'rgba(120,170,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  }
  make() { try { const c = document.createElement('canvas'), gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) return null; const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0); this.U = Object.fromEntries(['res', 't', 'warp', 'land', 'rise'].map(k => [k, gl.getUniformLocation(P, k)])); this.q = this.few ? .8 : 1.25; this.slow = 0; c.width = c.height = 8; gl.uniform2f(this.U.res, 8, 8); gl.uniform1f(this.U.warp, .5); gl.uniform1f(this.U.land, .5); gl.drawArrays(gl.TRIANGLES, 0, 3); return gl; } catch (e) { console.warn(e); return null; } }
  far(g, W, H, d, warp, land, rise) {
    const gl = this.gl; if (!gl) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#04060b'); q.addColorStop(.5, land > .5 ? '#2b5f9e' : '#070b14'); q.addColorStop(.53, '#04070c'); g.fillStyle = q; g.fillRect(0, 0, W, H); return; }
    const k = Math.min(d, this.q), w = Math.round(W * k), h = Math.round(H * k), c = gl.canvas; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); } gl.uniform2f(this.U.res, w, h); gl.uniform1f(this.U.t, this.t); gl.uniform1f(this.U.warp, warp); gl.uniform1f(this.U.land, land); gl.uniform1f(this.U.rise, rise); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(c, 0, 0, W, H);
  }
  ship(g, x, y, a, s, burn) { // 游戏里那架小飞机，后面带一条喷口的光
    if (burn > 0) { g.save(); g.translate(x, y); g.rotate(a); const l = s * (3 + burn * 9), q = g.createLinearGradient(-s * .4, 0, -l, 0); q.addColorStop(0, `rgba(255,255,255,${Math.min(1, burn)})`); q.addColorStop(.25, `rgba(170,214,255,${.6 * Math.min(1, burn)})`); q.addColorStop(1, 'rgba(120,180,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-s * .3, -s * .32); g.lineTo(-l, 0); g.lineTo(-s * .3, s * .32); g.fill(); g.restore(); }
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * .75, s * .66); g.lineTo(-s * .4, 0); g.lineTo(-s * .75, -s * .66); g.fill(); g.restore(); }
  glow(g, x, y, r, a) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a); g.drawImage(this.halo, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  draw(g, W, H, d, dt) {
    const t = this.t += dt, m = Math.min(W, H), X = W / 2, Y = H / 2; if (this.gl && t > T.land) { this.slow = this.slow * .95 + dt * .05; if (this.slow > .024 && this.q > .55) { this.q *= .8; this.slow = .016; } }
    g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = clamp(t / .9); const warp = ss(T.warp - .3, T.warp + .7, t) * (1 - ss(T.land - .15, T.land + .5, t)), land = ss(T.land - .2, T.land + 2.6, t), rise = ss(T.land + .8, T.land + 5.5, t); this.far(g, W, H, d, warp, land, rise); g.globalAlpha = 1;
    // 一、空壳：一条细白线把挖空的星球描出来，散落的光点收进飞机
    const boom = t - T.fire, out = ss(T.shell, T.shell + 2.4, t), size = m * (.40 + (1 - out) * .5) / this.R;
    if (t > .5 && boom < 2.2) {
      g.lineCap = 'round'; const f = Math.max(0, boom), e = 1 - Math.exp(-f * 2.4), fade = 1 - ss(.2, 2, f); g.strokeStyle = '#dcebfa'; g.lineWidth = Math.max(1.3, size * .34); g.globalAlpha = .9 * fade; g.beginPath(); const head = ss(T.shell - .2, T.shell + 2.2, t) * 1.02;
      for (const q of this.edge) { if (q.a > head) continue; const k = e * this.R * .55, x = X + (q.x + q.vx * k) * size, y = Y + (q.y + q.vy * k) * size, r = q.s * e, c = Math.cos(r), s = Math.sin(r), u = (q.u * c - q.w * s) * size * (1 + e * 1.6), w = (q.u * s + q.w * c) * size * (1 + e * 1.6); g.moveTo(x - u, y - w); g.lineTo(x + u, y + w); } g.stroke(); g.globalAlpha = 1;
      if (boom < 0) { g.fillStyle = '#d6e8fa'; for (const q of this.dust) { const k = clamp((t - .9 - q.w) / 1.5), r = q.r * (1 - k * k * k) * this.R * size, a = q.a + k * k * 1.3; g.globalAlpha = ss(.5, 1.2, t) * (1 - ss(.9, 1, k)) * .85; g.fillRect(X + Math.cos(a) * r, Y + Math.sin(a) * r, q.s, q.s); } g.globalAlpha = 1; const c = ss(1.4, T.fire, t); this.glow(g, X, Y, m * (.05 + c * .15 - ss(T.fire - .35, T.fire, t) * .13), .25 + c * .75); }
      if (boom > 0 && boom < 1.3) { const k = 1 - Math.exp(-boom * 3), a = (1 - boom / 1.3) ** 2; g.strokeStyle = `rgba(214,234,255,${a * .8})`; g.lineWidth = 1 + a * 5; g.beginPath(); g.arc(X, Y, m * (.05 + k * .95), 0, TAU); g.stroke(); this.glow(g, X, Y, m * (.35 + k * .6), a * .8); }
    }
    // 二、飞机：在壳里悬停，点火，迎着星海冲，最后变小飞向日出
    if (t > .5) {
      const on = t >= T.land, go = on ? 1 - Math.exp(-(t - T.land) * .42) : 0, big = m * .017 * (1 + .5 * ss(T.fire, T.fire + .5, t)), s0 = on ? m * .021 * (1 - go * .62) : big, shake = on ? 0 : warp * m * .003, burn = ss(T.fire - .1, T.fire + .25, t) * (on ? .75 : 1), P = k => { const q = 1 - k; return [X + m * (q * q * -.40 + 2 * q * k * -.20 + k * k * .045), Y + m * (q * q * .30 + 2 * q * k * -.10 + k * k * -.092)]; };
      const [px, py] = on ? P(go) : [X, Y], [qx, qy] = P(go + .01), A = on ? Math.atan2(qy - py, qx - px) : -Math.PI / 2, sx = Math.sin(t * 61) * shake, sy = Math.cos(t * 73) * shake + Math.sin(t * 2) * m * .002 * (on ? .4 : 1);
      if (on) { g.lineCap = 'butt'; let o = P(Math.max(0, go - .5)); const n = 40, lo = Math.max(0, go - .5); for (let i = 1; i <= n; i++) { const k = i / n, p = P(lo + (go - lo) * k); g.strokeStyle = `rgba(214,232,255,${k * k * .6})`; g.lineWidth = .4 + k * k * s0 * .3; g.beginPath(); g.moveTo(...o); g.lineTo(...p); g.stroke(); o = p; } }
      this.glow(g, px + sx, py + sy, s0 * (on ? 3.4 : 4 + burn * 3), on ? .4 : .35 + burn * .3); this.ship(g, px + sx, py + sy, A, s0, burn * (on ? .5 : 1)); }
    // 冲破和抵达时各闪一下
    const fl = boom > 0 ? Math.exp(-boom * 5) * .75 : 0, f2 = t < T.land ? ss(T.land - .5, T.land, t) : Math.exp(-(t - T.land) * 2.2); if (Math.max(fl, f2) > .01) { g.globalAlpha = Math.max(fl, f2 * .92); g.fillStyle = '#e6f1ff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
}
