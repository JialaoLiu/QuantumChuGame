// 库存变成场景里的实物：少的时候一件是一件，多了按比例堆高；每次增减都有东西落上去或被拿走
import * as THREE from 'three';
import { loadActor, snowOn } from './actor.js';
import { ready } from './prep.js';
import { flat } from './outside.js';
const PI = Math.PI, tint = new THREE.Color(), rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 3.3) * 43758.5453; return s - Math.floor(s); };
const files = {}; const parts = (snow, scene) => files[snow] ||= loadActor('stock').then(async (f) => { const o = {}; f.scene.traverse((m) => { if (!m.isMesh) return; if (!files.m) files.m = {}; const M = files.m[snow] ||= (() => { const q = m.material.clone(); if (snow) snowOn(q, .10); return q; })(); o[m.name] = { geo: flat(m), mat: M }; }); const g = Object.values(o)[0], one = new THREE.InstancedMesh(g.geo, g.mat, 1); one.castShadow = one.receiveShadow = true; one.setColorAt(0, white); await ready(one, scene); one.dispose(); return o; });
// 摆法：给出第 i 件的位置 [x, y, z, 绕x, 绕y, 绕z]，按"从小堆长成大堆"的顺序排好
const grow = (list, key) => list.map((p, i) => [key(p) + rnd(i) * .01, p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
const LAY = {
  logs(cols, rows, stacks) { const L = []; for (let s = 0; s < stacks; s++) for (let r = 0; r < rows; r++) for (let c = 0; c < cols - r; c++) L.push({ c, r, s }); return grow(L, (p) => p.s * 100 + p.c + p.r * 1.9).map(({ c, r, s }, i) => [(c + r / 2 - (cols - 1) / 2) * .156, r * .134, -s * 1.22 + (rnd(i, 1) - .5) * .09, 0, PI / 2 + (rnd(i, 2) - .5) * .05, 0]); },
  flat(nx, nz, high, h, w = .66, d = .54, y0 = .088) { const L = []; for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) for (let k = 0; k < high; k++) L.push({ x, z, k }); return grow(L, (p) => (p.x + p.z * nx) * high * .6 + p.k).map((p, i) => [(p.x - (nx - 1) / 2) * w + (rnd(i, 1) - .5) * .035, y0 + p.k * h, ((nz - 1) / 2 - p.z) * d + (rnd(i, 2) - .5) * .03, 0, (rnd(i, 3) - .5) * .16 + (rnd(i, 4) < .5 ? PI : 0), 0, p.x + p.z * nx]); },
  heap(n, s = .125) { const L = []; for (let k = 0; k < 8; k++) for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) L.push([(a + (b & 1) / 2 + (k & 1) * .33) * s, k * s * .66, (b * .87 + (k & 1) * .5) * s]); return grow(L, (p) => Math.hypot(p[0], p[2]) + p[1] * 1.05).slice(0, n).map((p, i) => [p[0] + (rnd(i, 1) - .5) * .03, p[1], p[2] + (rnd(i, 2) - .5) * .03, rnd(i, 3) * .5, rnd(i, 4) * 6.28, rnd(i, 5) * .5]); },
  bars(high) { const L = []; for (let k = 0; k < high; k++) for (let c = 0; c < 4; c++) L.push(k & 1 ? [(c - 1.5) * .082, .088 + k * .051, 0, 0, PI / 2, 0] : [0, .088 + k * .051, (c - 1.5) * .082, 0, 0, 0]); return L; },
  hang(n, gap) { return Array.from({ length: n }, (_, i) => [-.92 + (i % Math.floor(1.84 / gap)) * gap + (rnd(i, 1) - .5) * .02, 1.47, (rnd(i, 2) - .5) * .03, 0, rnd(i, 3) * 6.28, 0]); },
  box(n) { return Array.from({ length: n }, (_, i) => { const k = Math.floor(i / 20), a = i % 20; return [((a % 5) - 2) * .092 + (rnd(i, 1) - .5) * .05, .15 + k * .048 + rnd(i, 4) * .02, (Math.floor(a / 5) - 1.5) * .08 + (rnd(i, 2) - .5) * .04, rnd(i, 5) - .5, rnd(i, 3) * 6.28, rnd(i, 6) - .5]; }); },
  rolls(n) { const L = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5 - r; c++) L.push({ c, r }); return grow(L, (p) => p.c + p.r * 1.9).slice(0, n).map((p, i) => [(rnd(i) - .5) * .05, .088 + p.r * .112, (p.c + p.r / 2 - 2) * .13, 0, 0, 0]); },
  row(n, gap, y0 = .088) { return Array.from({ length: n }, (_, i) => [((i % 6) - 2.5) * gap, y0, (Math.floor(i / 6) - .5) * gap * 1.1, 0, (rnd(i) - .5) * .5, 0]); },
};
// 哪种库存用什么摆：一件一件数到 one，之后每多一截才多一件，满了是 max
const white = new THREE.Color(1, 1, 1); // 每堆都带颜色一栏，同一种材质就只要一份着色程序
export const PILE = {
  wood: { mesh: ['wood', 'split'], lay: () => LAY.logs(13, 8, 3), one: 14, top: 8000 }, fur: { mesh: ['fur', 'fur2'], lay: () => LAY.flat(3, 2, 8, .078), one: 8, top: 3000, base: 'pallet', bx: 3, bz: 2 }, leather: { mesh: ['leather'], lay: () => LAY.flat(2, 1, 16, .040), one: 8, top: 1500, base: 'pallet', bx: 2, bz: 1 },
  meat: { mesh: ['meat'], lay: () => LAY.hang(16, .115), one: 6, top: 1500, base: 'rack' }, 'cured meat': { mesh: ['cured'], lay: () => LAY.hang(21, .087), one: 10, top: 1200, base: 'rack' }, coal: { mesh: ['coal'], lay: () => LAY.heap(120), one: 10, top: 1500 }, iron: { mesh: ['iron'], lay: () => LAY.heap(90), one: 10, top: 1500 }, sulphur: { mesh: ['sulphur'], lay: () => LAY.heap(70), one: 10, top: 1000 },
  steel: { mesh: ['steel'], lay: () => LAY.bars(12), one: 12, top: 1500, base: 'pallet' }, teeth: { mesh: ['tooth'], lay: () => LAY.box(80), one: 15, top: 800, base: 'crate' }, scales: { mesh: ['scale'], lay: () => LAY.box(80), one: 15, top: 800, base: 'crate' }, cloth: { mesh: ['cloth'], lay: () => LAY.rolls(14), one: 6, top: 300, base: 'pallet' }, bullets: { mesh: ['bullets'], lay: () => LAY.flat(2, 2, 4, .172, .34, .2), one: 1, top: 900, base: 'pallet' }, medicine: { mesh: ['medicine'], lay: () => LAY.row(12, .10), one: 12, top: 12, base: 'pallet' },
};
export const shown = (P, v, max) => { v = Math.floor(v); return v <= 0 ? 0 : v <= P.one || P.top <= P.one ? Math.min(v, max) : Math.min(max, P.one + Math.ceil((max - P.one) * Math.pow((v - P.one) / (P.top - P.one), .45))); };
export class Stock {
  // spots: { 名字: [x, z, 朝向, 大小倍数] }
  constructor(scene, spots, { scale = 1, h = () => 0, snow = 0, blocks } = {}) { this.scene = scene; this.spots = spots; this.k = scale; this.h = h; this.snow = snow; this.p = {}; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.root = new THREE.Matrix4(); this.moved = false; this.blocks = blocks; }
  pile(id) {
    const D = PILE[id], q = this.p[id] = { id, D, lay: D.lay().slice(0, this.spots[id][5] || 999), n: 0, v: 0, fly: [], root: new THREE.Matrix4(), ms: [], base: null }; this.seat(q); this.blocks?.(id, this.spots[id]);
    parts(this.snow, this.scene).then((P) => { const G = 6, N = D.mesh.length, inst = (g, n) => { const m = new THREE.InstancedMesh(g.geo, g.mat, n); m.castShadow = m.receiveShadow = true; m.setColorAt(0, white); m.count = 0; this.scene.add(m); return m; }; q.ms = D.mesh.map((k) => inst(P[k], Math.ceil(q.lay.length / N) + G)); if (D.base) q.base = inst(P[D.base], (D.bx || 1) * (D.bz || 1)); this.draw(q); this.moved = true; }); return q;
  }
  seat(q) { const [x, z, ry = 0, s = 1] = this.spots[q.id]; this.o.position.set(x, this.h(x, z), z); this.o.rotation.set(0, ry, 0); this.o.scale.setScalar(this.k * s); this.o.updateMatrix(); q.root.copy(this.o.matrix); }
  // 每样东西先各画一件（画在看不见的地方），第一次出现时不卡
  async warm() { const P = await parts(this.snow, this.scene), L = []; for (const k in P) { const m = new THREE.InstancedMesh(P[k].geo, P[k].mat, 1); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; m.setColorAt(0, white); m.setMatrixAt(0, new THREE.Matrix4()); this.scene.add(m); L.push(m); } return L; }
  move(id, spot) { this.spots[id] = spot; const q = this.p[id]; if (q) { this.seat(q); this.draw(q); } }
  set(stores, live) {
    for (const id in this.spots) { const v = Math.floor(stores[id] || 0); let q = this.p[id]; if (!q) { if (v <= 0) continue; q = this.pile(id); } if (v === q.v) continue; const old = q.v, n = shown(q.D, v, q.lay.length), d = n - q.n; q.v = v;
      if (live && document.visibilityState !== 'hidden') { const up = v > old, k = Math.min(6, Math.max(Math.abs(d), Math.min(3, Math.abs(v - old)))); q.fly = q.fly.filter((f) => f.t < 1).slice(0, 0); for (let i = 0; i < k; i++) { const slot = (up ? n : Math.max(n, q.n)) - 1 - i; if (slot >= 0) q.fly.push({ slot, up, t: -i * .11 - (up ? .0 : 0), hide: up ? slot >= q.n : false }); } }
      q.n = n; this.draw(q); if (!q.fly.length) { q.nb = n; this.moved = true; } }
  }
  step(dt) { for (const id in this.p) { const q = this.p[id]; if (!q.fly.length) continue; for (const f of q.fly) f.t += dt / (f.up ? .55 : .5); q.fly = q.fly.filter((f) => f.t < 1); this.draw(q); if (!q.fly.length) { if (q.n === q.nb) this.onrest?.([...q.ms, q.base]); else { q.nb = q.n; this.moved = true; } } } }
  draw(q) {
    if (!q.ms.length) return; this.onmove?.([...q.ms, q.base].filter(Boolean)); const o = this.o, N = q.ms.length, c = q.ms.map(() => 0), m = new THREE.Matrix4(), hang = q.D.base === 'rack', glow = this.spots[q.id][4] || 1, hide = new Set(q.fly.filter((f) => f.hide).map((f) => f.slot));
    const put = (i, y, s) => { const L = q.lay[i], w = i % N, M = q.ms[w]; if (c[w] >= M.instanceMatrix.count) return; o.position.set(L[0], L[1] + y, L[2]); o.rotation.set(L[3], L[4], L[5]); o.scale.setScalar(s); o.updateMatrix(); if (glow !== 1) M.setColorAt(c[w], tint.setScalar(glow)); M.setMatrixAt(c[w]++, m.multiplyMatrices(q.root, o.matrix)); };
    for (let i = 0; i < q.n; i++) if (!hide.has(i)) put(i, 0, 1);
    for (const f of q.fly) { if (f.t < 0) { if (!f.up) put(f.slot, 0, 1); continue; } const t = f.t; if (f.up) hang ? put(f.slot, 0, .2 + .8 * (1 - (1 - t) ** 3)) : put(f.slot, .95 * (1 - t * t) + (t > .8 ? 0 : 0), Math.min(1, .5 + t * 2)); else put(f.slot, .75 * t * t, 1 - t * t * .9); }
    q.ms.forEach((M, i) => { M.count = c[i]; M.boundingSphere = null; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; });
    if (q.base) { const { bx = 1, bz = 1 } = q.D; let k = 0; let need = 1; if (q.D.bx) for (let i = 0; i < q.n; i++) need = Math.max(need, q.lay[i][6] + 1); for (let z = 0; z < bz; z++) for (let x = 0; x < bx; x++) { if (k >= need && k >= (q.bn || 0)) continue; o.position.set((x - (bx - 1) / 2) * .66, 0, ((bz - 1) / 2 - z) * .54); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); if (glow !== 1) q.base.setColorAt(k, tint.setScalar(1 + (glow - 1) * .4)); q.base.setMatrixAt(k++, m.multiplyMatrices(q.root, o.matrix)); } q.base.count = q.bn = k; q.base.boundingSphere = null; q.base.instanceMatrix.needsUpdate = true; if (q.base.instanceColor) q.base.instanceColor.needsUpdate = true; }
  }
}
