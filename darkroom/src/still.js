// 弱显卡（核显、平板）用的省力画法：不动的东西按全画质画成底图存着，每帧只画会动的。
// 每盏灯单独存一张，合成时乘上当时的亮度，火光照样跳。东西变了就分很多帧重画一张新底图，再淡过去
import * as THREE from 'three';
import { Pass, target, together } from './pass.js';

const keep = new Pass(/* glsl */`uniform sampler2D A; uniform highp sampler2D D; uniform vec2 nf; uniform float sy; void main(){ vec2 q=uv*vec2(1.,sy); float d=texture(D,q).r; o=vec4(texture(A,q).rgb,nf.x*nf.y/(nf.y-(nf.y-nf.x)*d)); }`, { A: null, D: null, sy: 1, nf: new THREE.Vector2() }); // 颜色 + 离镜头多远
const mixer = new Pass(/* glsl */`uniform sampler2D A,B,C,D; uniform vec3 a,c,d; uniform float k; uniform vec2 nf;
  void main(){ vec4 n=texture(A,uv); vec3 s=n.rgb; if(k<1.) s=mix(texture(B,uv).rgb,s,k); s*=a; if(c.r>0.) s+=texture(C,uv).rgb*c; if(d.r>0.) s+=texture(D,uv).rgb*d;
    float z=n.a*1.002; o=vec4(s,1.); gl_FragDepth=clamp((nf.y-nf.x*nf.y/z)/(nf.y-nf.x),0.,1.); }`,
{ A: null, B: null, C: null, D: null, a: new THREE.Vector3(1, 1, 1), c: new THREE.Vector3(), d: new THREE.Vector3(), k: 1, nf: new THREE.Vector2() }, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });

// 画底图的工作台，屋里屋外共用
let strip = null, bench = null, W = 0, H = 0, owner = null; // owner：谁正在用工作台，另一个要等它整套画完
const BANDS = 6;
export function size(w, h) {
  if (w === W && h === H) return false; W = w; H = h; for (const b of [bench, strip]) { b?.dispose(); b?.depthTexture.dispose(); }
  const make = (y) => target(w, y, THREE.RGBAFormat, { depthBuffer: true, resolveDepthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, y, THREE.UnsignedIntType) }); bench = make(h); strip = make(Math.ceil(h / BANDS)); return true; // strip：分条画时用的，只有一条那么高，抗锯齿合并也就只算一条
}

export class Still {
  // parts：每盏灯一张底图 [{ on() 只留这盏灯，返回复原函数 }]；moving(o)：这样东西是不是每帧都要画
  constructor(r, scene, { parts, light, moving, bands = false, far }) { Object.assign(this, { r, scene, parts, light, moving, bands, far }); this.cam = new THREE.PerspectiveCamera(); this.next = new THREE.PerspectiveCamera(); this.plates = parts.map(() => null); this.prev = null; this.spare = []; this.k = 1; this.steps = []; this.all = null; this.ok = false; this.stale = true; this.hot = new Set(); this.lost = new Set(); this.after = new Set(); this.W = this.H = 0; }
  drop() { for (const p of [...this.plates, this.prev, ...this.spare]) p?.dispose(); this.plates.fill(null); this.prev = null; this.spare = []; this.quit(); this.half = []; this.at = null; this.ok = false; this.stale = true; this.k = 1; }
  quit() { this.steps = []; if (owner === this) owner = null; }
  give() { this.quit(); for (const p of this.half || []) this.spare.push(p); this.half = []; this.at = null; this.stale = true; }
  take() { return this.spare.pop() || target(W, H); }
  things() { const L = []; this.scene.traverse((o) => { if (o.isMesh || o.isPoints) L.push(o); }); return L; }
  // 只画 list 里的，其余先藏起来
  only(list, fn, all = this.things()) { const S = new Set(list), was = []; for (const o of all) if (!S.has(o)) { was.push([o, o.layers.mask]); o.layers.mask = 0; } try { fn(); } finally { for (const [o, m] of was) o.layers.mask = m; } }
  shows(o) { for (let p = o; p; p = p.parent) if (!p.visible) return false; return !(o.isInstancedMesh && !o.count) && o.layers.mask !== 4; }
  shadow(cam) { const { r } = this; this.scene.updateMatrixWorld(); cam.layers.enable(2); r.shadowMap.needsUpdate = true; r.setRenderTarget(null); const c = r.getClearAlpha(); try { together(r, () => r.shadowMap.render([this.light], this.scene, cam)); } finally { cam.layers.disable(2); r.setClearColor(0, c); } }
  draw(cam, part, list, { clear, band } = {}) {
    const { r, scene } = this, bg = scene.background, auto = r.autoClear, back = part.on(); scene.background = null; r.autoClear = false; r.shadowMap.needsUpdate = false; const on = band ? strip : bench; if (band) { on.viewport.set(0, 0, W, band[1]); cam.setViewOffset(W, H, 0, H - band[0] - band[1], W, band[1]); }
    try { r.setRenderTarget(on); if (clear) r.clear(); this.only(list, () => r.render(scene, cam)); } finally { scene.background = bg; r.autoClear = auto; if (band) cam.clearViewOffset(); back?.(); }
  }
  store(cam, to, band) { const on = band ? strip : bench; if (band) to.viewport.set(0, band[0], W, band[1]); const auto = this.r.autoClear; this.r.autoClear = false; keep.run(this.r, to, { A: on.texture, D: on.depthTexture, sy: band ? band[1] / on.height : 1, nf: keep.u.nf.value.set(cam.near, cam.far) }); this.r.autoClear = auto; to.viewport.set(0, 0, W, H); }
  // 排好重画的步骤，每步都很短
  plan(which, fresh) {
    const cam = fresh ? this.next : this.cam, S = [], got = {}; this.half = []; const cool = this.cool = new Set(this.settled && which.length === this.parts.length ? this.hot : []), L = this.things().filter((o) => this.shows(o) && !this.moving(o) && (!this.hot.has(o) || cool.has(o) || this.after.has(o))); for (const o of this.hot) if (!cool.has(o) && !this.after.has(o)) this.lost.add(o); S.push(() => { this.pos = this.light.position.clone(); this.shadow(cam); });
    for (const i of which) {
      const part = this.parts[i], put = (band) => { if (!got[i]) this.half.push(got[i] = this.take()); this.store(cam, got[i], band); };
      if (this.bands) for (let b = 0, h = strip.height; b * h < H; b++) { const band = [b * h, Math.min(h, H - b * h)]; S.push(() => { this.draw(cam, part, L, { clear: true, band }); put(band); }); }
      else { this.groups(L, part).forEach((G, g) => S.push(() => this.draw(cam, part, G, { clear: !g }))); S.push(() => put()); }
    }
    S.push(() => { this.half = []; // 换上新底图
      if (fresh || !this.ok) { this.cam.copy(cam); this.onswap?.(); }
      for (const i of which) { const old = this.plates[i]; this.plates[i] = got[i]; if (!old) continue; if (i === 0 && !fresh && this.ok) { if (this.prev) this.spare.push(this.prev); this.prev = old; this.k = 0; } else this.spare.push(old); }
      if (fresh) this.k = 1; this.ok = true; for (const o of cool) { if (this.prev) this.after.add(o); else this.hot.delete(o); if (which.length === this.parts.length) this.lost.delete(o); } this.cool = null; });
    this.steps = S; this.fresh = fresh;
  }
  // 三角形多的拆开画，免得哪一帧特别久
  groups(L, part) { const out = []; let g = [], n = 0; const tri = (o) => (o.geometry.index?.count || o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : o.geometry.instanceCount !== undefined && isFinite(o.geometry.instanceCount) ? o.geometry.instanceCount : 1); L = L.filter((o) => !part.skip?.(o)); const big = (o) => o.renderOrder > 0; for (const o of [...L].sort((a, b) => a.renderOrder - b.renderOrder)) { const t = tri(o); if (g.length && (n + t > 9e4 || big(o))) { out.push(g); g = []; n = 0; } g.push(o); n += t; if (big(o)) { out.push(g); g = []; n = 0; } } if (g.length) out.push(g); return out; }
  // 这几样正在动：先单独画，停稳了再收进底图
  touch(list) { for (const o of list) if (o) { this.hot.add(o); this.cool?.delete(o); this.after.delete(o); if (this.steps.length) this.lost.add(o); } this.still = 0; }
  // 动完又回到原样：底图里还有它就直接用底图，重画时漏掉过它（lost）就得整套重画
  rest(list) { for (const o of list) if (o) { if (this.lost.has(o)) this.stale = true; else this.hot.delete(o); } }
  // 该不该重画：镜头要换、东西变了、火光该换个角度了
  tick(want, dt, { live = false, n = 1, first = false, gap = .0155, all = this.parts.map((_, i) => i) } = {}) {
    if (this.W !== W || this.H !== H) { this.drop(); this.W = W; this.H = H; } this.still = (this.still || 0) + dt; this.settled = this.still > .12; const at = [...want.position.toArray(), ...want.quaternion.toArray(), want.aspect].map((v) => v.toFixed(4)).join();
    if (!this.steps.length || at !== this.at) { if (at !== this.at) { this.at = at; this.next.copy(want); this.next.layers.set(0); this.stale = false; this.quit(); for (const p of this.half || []) this.spare.push(p); this.plan(all, true); } else if (this.stale && (this.settled || !this.ok)) { this.stale = false; this.plan(all, false); } else if (live && this.k >= 1) this.plan([0], false); }
    if (owner && owner !== this) { if (first || !this.ok) owner.give(); else return; } this.due = Math.min((this.due || 0) + dt, .05); if (!this.ok) this.finish(); else if (this.due > gap) { this.due = 0; this.run(n); }
  }
  run(n = 1) { while (n-- > 0 && this.steps.length) { owner = this; this.steps.shift()(); if (!this.steps.length) owner = null; } }
  finish() { this.run(1e9); }
  // 每帧：底图按灯光合起来，再把会动的画上去
  frame(to, w, dt, fade = .2) {
    const { r, scene } = this; this.k = Math.min(1, this.k + dt / fade); const P = this.plates, u = mixer.u, k = this.prev ? this.k * this.k * (3 - 2 * this.k) : 1; if (this.k >= 1 && this.prev) { this.spare.push(this.prev); this.prev = null; } if (!this.prev && this.after.size) { for (const o of this.after) this.hot.delete(o); this.after.clear(); } // 新旧底图换完了，才把它收回底图，不然中途会变淡
    u.a.value.copy(w[0]); w[1] && P[1] ? u.c.value.copy(w[1]) : u.c.value.set(0, 0, 0); w[2] && P[2] ? u.d.value.copy(w[2]) : u.d.value.set(0, 0, 0);
    mixer.run(r, to, { A: P[0].texture, B: (this.prev || P[0]).texture, C: (P[1] || P[0]).texture, D: (P[2] || P[0]).texture, k, nf: u.nf.value.set(this.cam.near, this.cam.far) });
    const bg = scene.background, auto = r.autoClear; scene.background = null; r.autoClear = false; r.shadowMap.needsUpdate = false; try { r.setRenderTarget(to); const all = this.things(); this.only(all.filter((o) => this.hot.has(o) || this.moving(o)), () => r.render(scene, this.cam), all); } finally { scene.background = bg; r.autoClear = auto; }
  }
}
// 开场先掂量一下显卡：同样一张算得很重的小图，看要多少毫秒
export function weigh(r) {
  const p = new Pass('uniform float t; void main(){ vec2 z=uv*2.-1.; float s=0.; for(int i=0;i<160;i++){ z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)*.7+vec2(sin(s+t),cos(z.x*3.+t)); s+=dot(z,z)*.01; } o=vec4(s); }', { t: 0 }), to = target(512, 512), px = new Uint8Array(4), one = target(1, 1, THREE.RGBAFormat, { type: THREE.UnsignedByteType }); let best = 1e9;
  const go = (t) => { p.run(r, to, { t }); p.run(r, one, { t }); r.readRenderTargetPixels(one, 0, 0, 1, 1, px); }; go(0); for (let i = 1; i < 6; i++) { const a = performance.now(); go(i); best = Math.min(best, performance.now() - a); } r.setRenderTarget(null); to.dispose(); one.dispose(); p.mat.dispose(); return best;
}
