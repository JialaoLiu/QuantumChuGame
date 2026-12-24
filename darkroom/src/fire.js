import * as THREE from 'three';
import RAPIER from '../vendor/rapier.js';
import { SEG, SLOTS, logGeometry, rng } from './wood.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const MAX_LOGS = 30;
const G_WORLD = 0x0001, G_LOG = 0x0002, G_TWIG = 0x0004;
const groups = (is, hits) => (is << 16) | hits;

// 所有柴合在一个网格里：每根占一段顶点，位置写在贴图里；火源那几遍只画烧着的
const NV = 780, POSE = 3 * 4;
class Batch {
  constructor(tex) {
    const N = SLOTS - 1, g = new THREE.BufferGeometry(), mk = (k) => new THREE.BufferAttribute(new Float32Array(N * NV * k), k).setUsage(THREE.DynamicDrawUsage); this.at = { position: mk(3), normal: mk(3), uv: mk(2), info: mk(3) }; this.pose = tex.pose; this.has = new Map(); this.key = this.hotKey = '';
    const mesh = () => { const q = new THREE.BufferGeometry(); for (const k in this.at) q.setAttribute(k, this.at[k]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(N * 3900), 1).setUsage(THREE.DynamicDrawUsage)); q.setDrawRange(0, 0); const m = new THREE.Mesh(q); m.frustumCulled = false; return m; };
    this.all = mesh(); this.all.castShadow = this.all.receiveShadow = true; this.hot = mesh();
  }
  add(slot, g) { const n = g.attributes.position.count; if (n > NV) throw new Error('柴的顶点超了'); for (const k in this.at) { const a = this.at[k], o = slot * NV * a.itemSize; a.array.set(g.attributes[k].array, o); a.addUpdateRange(o, n * a.itemSize); a.needsUpdate = true; } this.has.set(slot, Uint32Array.from(g.index.array, (i) => i + slot * NV)); g.dispose(); this.key = ''; }
  remove(slot) { this.has.delete(slot); this.key = ''; }
  fill(mesh, slots) { const x = mesh.geometry.index; let o = 0; for (const s of slots) { const a = this.has.get(s); x.array.set(a, o); o += a.length; } x.clearUpdateRanges(); x.addUpdateRange(0, o); x.needsUpdate = o > 0; mesh.geometry.setDrawRange(0, o); mesh.visible = o > 0; }
  flush(logs) {
    let moved = false; const P = this.pose.image.data;
    for (const L of logs) { const m = L.mesh; if (!m.fresh && L.still && L.fade === 1) continue; m.fresh = false; m.updateMatrix(); const e = m.matrix.elements, o = L.slot * POSE; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) P[o + r * 4 + c] = e[c * 4 + r]; moved = true; }
    if (moved) this.pose.needsUpdate = true;
    const key = logs.map((L) => L.slot).join(), hot = logs.filter((L) => L.lit); if (key !== this.key) { this.key = key; this.fill(this.all, logs.map((L) => L.slot)); this.hotKey = null; }
    const hk = hot.map((L) => L.slot).join(); if (hk !== this.hotKey) { this.hotKey = hk; this.fill(this.hot, hot.map((L) => L.slot)); }
  }
}

export async function initPhysics() { await RAPIER.init(); }

export class Fire {
  constructor(scene, ev) {
    this.scene = scene; this.ev = ev; this.logs = []; this.time = 0;
    this.data = new Float32Array(SEG * SLOTS * 4);
    this.tex = new THREE.DataTexture(this.data, SEG, SLOTS, THREE.RGBAFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    { const p = new Float32Array(SLOTS * POSE); for (let i = 0; i < SLOTS; i++) p[i * POSE] = p[i * POSE + 5] = p[i * POSE + 10] = 1; const t = this.tex.pose = new THREE.DataTexture(p, 3, SLOTS, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; } this.batch = new Batch(this.tex); scene.add(this.batch.all); this.src = new THREE.Scene(); this.src.add(this.batch.hot); this.kick = 1;
    this.free = []; for (let i = SLOTS - 1; i >= 0; i--) this.free.push(i);
    this.embers = 0;      // 炭床余温 0..1
    this.coal = 0;        // 炭床里有多少炭 0..1
    this.power = 0;       // 火势，1 ≈ 三四根柴正旺
    this.center = new THREE.Vector3(0, .2, 0); this.top = .15;
    this.world = new RAPIER.World({ x: 0, y: -15, z: 0 });
    this.queue = new RAPIER.EventQueue(true);
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(8, .5, 8).setTranslation(0, -.5, 0).setFriction(1.1).setCollisionGroups(groups(G_WORLD, 0xffff)));
    this.acc = 0; this.seed = 11; this.rate = 1; this.gain = 1;
  }
  stone(x, y, z, r) { this.world.createCollider(RAPIER.ColliderDesc.ball(r).setTranslation(x, y, z).setFriction(1).setCollisionGroups(groups(G_WORLD, 0xffff))); }

  add({ len = .8, R = .075, split = true, pos, quat, vel, twig = false, held = false }) {
    if (!this.free.length) return null;
    const slot = this.free.pop(), { geometry, hull } = logGeometry(len, R, split, ++this.seed * 7919, slot);
    const mesh = new THREE.Object3D(); mesh.fresh = true; this.batch.add(slot, geometry);
    const L = { slot, mesh, hull, len, R, twig, held, T: new Float32Array(SEG), f: new Float32Array(SEG).fill(1), c: new Float32Array(SEG), b: new Float32Array(SEG),
      P: Array.from({ length: SEG }, () => new THREE.Vector3()), life: twig ? 34 : 165 * (R / .075), k: twig ? 3.4 : .62 * (.075 / R), size: twig ? .075 : 1, shape: 1, fade: 1, age: 0, hit: 0, touched: false };
    const rand = rng(this.seed); for (let i = 0; i < SEG; i++) L.f[i] = .86 + .14 * rand();
    const d = (held ? RAPIER.RigidBodyDesc.kinematicPositionBased() : RAPIER.RigidBodyDesc.dynamic())
      .setTranslation(pos.x, pos.y, pos.z).setRotation(quat).setLinearDamping(.25).setAngularDamping(1.6).setCcdEnabled(!twig);
    if (vel) d.setLinvel(vel.x, vel.y, vel.z);
    L.body = this.world.createRigidBody(d);
    this.shapeOf(L, 1);
    mesh.position.copy(pos); mesh.quaternion.copy(quat);
    this.logs.push(L); this.sync(L); return L;
  }
  shapeOf(L, k) { this.kick = .6;
    if (L.col) this.world.removeCollider(L.col, true);
    const a = new Float32Array(L.hull.length * 3); L.hull.forEach((p, i) => { a[i * 3] = p[0]; a[i * 3 + 1] = p[1] * k; a[i * 3 + 2] = p[2] * k; });
    const desc = RAPIER.ColliderDesc.convexHull(a) || RAPIER.ColliderDesc.capsule(L.len / 2, L.R);
    desc.setFriction(1.15).setRestitution(.04).setDensity(L.twig ? .3 : 1).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(L.twig ? 1e9 : .3)
      .setCollisionGroups(L.twig ? groups(G_TWIG, G_WORLD) : groups(G_LOG, G_WORLD | G_LOG));
    L.col = this.world.createCollider(desc, L.body); L.shape = k; L.col.userLog = L;
  }
  remove(L) { this.kick = .6; this.world.removeRigidBody(L.body); this.batch.remove(L.slot); this.free.push(L.slot); this.logs.splice(this.logs.indexOf(L), 1); }

  // 一小把引火的细枝，中间留空，像刚搭好的样子
  kindling() {
    const r = rng(++this.seed * 31), n = 15;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r() * .5, lean = .62 + r() * .5, len = .30 + r() * .16, up = i % 5 !== 4;
      E.set(0, -a, up ? Math.PI - lean : (r() - .5) * .1, 'YXZ'); Q.setFromEuler(E);
      const d = up ? Math.cos(lean) * len * .42 : (r() - .5) * .16;
      V.set(Math.cos(a) * d, up ? Math.sin(lean) * len * .5 : .02 + r() * .03, Math.sin(a) * d + .02);
      const L = this.add({ len, R: .009 + r() * .009, split: false, pos: V.clone(), quat: Q.clone(), twig: true });
      if (L) L.body.setBodyType(RAPIER.RigidBodyType.Fixed, false);
    }
  }
  toss(from, target, time, pre) {
    const r = Math.random, yaw = pre ?? r() * Math.PI, g = 15;
    E.set(r() * 6, yaw, (r() - .5) * .5, 'YXZ'); Q.setFromEuler(E);
    const v = { x: (target.x - from.x) / time, y: (target.y - from.y) / time + .5 * g * time, z: (target.z - from.z) / time };
    const L = this.add({ ...this.size(), pos: from.clone(), quat: Q.clone(), vel: v });
    if (L) L.body.setAngvel({ x: (r() - .5) * 4, y: (r() - .5) * 3, z: (r() - .5) * 2.5 }, true);
    return L;
  }
  size() { const r = Math.random; return { len: .60 + r() * .17, R: .060 + r() * .021, split: r() < .72 }; }
  hold(pos) { E.set(Math.random() * 6, .35 + Math.random() * .5, .12, 'YXZ'); return this.add({ ...this.size(), pos: pos.clone(), quat: Q.setFromEuler(E).clone(), held: true }); }
  release(L, v) { L.held = false; this.kick = .6; L.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); L.body.setLinvel(v, true); L.body.setAngvel({ x: v.z * .4, y: 0, z: -v.x * .4 }, true); }

  // 给某点加热（打火机）；返回最热的一段
  heatAt(p, rad, amt) {
    let hot = 0;
    for (const L of this.logs) for (let i = 0; i < SEG; i++) {
      const d = L.P[i].distanceTo(p); if (d < rad) { L.T[i] += amt * L.k * (1 - d / rad); hot = Math.max(hot, L.T[i]); }
    }
    return hot;
  }
  sync(L) {
    for (let i = 0; i < SEG; i++) L.P[i].set(((i + .5) / SEG - .5) * L.len, 0, 0).applyQuaternion(L.mesh.quaternion).add(L.mesh.position);
  }
  get woodCount() { let n = 0; for (const L of this.logs) if (!L.twig && !L.held) n++; return n; }

  // away：玩家在别的画面，柴照烧，只是算得稀一点
  step(dt, away) {
    this.time += dt; this.acc = Math.min(this.acc + dt, .05); this.kick -= dt;
    if (this.kick > 0 || this.logs.some((L) => L.held)) this.quiet = 0; const rest = this.quiet > .5; if (rest) this.acc = 0; // 都躺稳了就不再算碰撞，添柴、塌落、拿起时再醒
    const H = 1 / 120;
    while (this.acc >= H) {
      this.acc -= H; this.world.timestep = H;
      for (const L of this.logs) if (!L.twig && !L.held) { // 滚出去的柴轻轻拢回来
        const p = L.body.translation(), d = Math.hypot(p.x, p.z), k = ss(.16, .6, d) * 9 * H; L.body.resetForces(false);
        if (k > .001 && p.y < .6 && L.body.isMoving()) { const v = L.body.linvel(); L.body.setLinvel({ x: v.x - p.x / d * k, y: v.y, z: v.z - p.z / d * k }, false); }
      }
      this.world.step(this.queue);
      this.queue.drainContactForceEvents((e) => {
        for (const h of [e.collider1(), e.collider2()]) for (const L of this.logs) if (L.col.handle === h && !L.held && this.time - L.hit > .09) {
          const v = L.body.linvel(), w = L.body.angvel(), s = Math.hypot(v.x, v.y, v.z) + .2 * Math.hypot(w.x, w.y, w.z);
          const f = Math.max(s * .5, L.prev || 0); if (f > .7) { L.hit = this.time; this.ev.thud(Math.min(1, f / 3.6), L, !L.touched); L.touched = true; }
        }
      });
      let fast = 0; for (const L of this.logs) { const v = L.body.linvel(); L.prev = Math.hypot(v.x, v.y, v.z); fast = Math.max(fast, L.prev); if (fast < 1e-3) { const w = L.body.angvel(); fast = Math.max(fast, Math.hypot(w.x, w.y, w.z) * .1); } } this.quiet = fast < 1e-3 ? (this.quiet || 0) + H : 0;
    }
    for (const L of this.logs) { if (L.still && (rest || L.body.isSleeping())) continue; L.still = rest || L.body.isSleeping(); const p = L.body.translation(), q = L.body.rotation(); L.mesh.position.set(p.x, p.y, p.z); L.mesh.quaternion.set(q.x, q.y, q.z, q.w); L.mesh.fresh = true; this.sync(L); }
    this.bt = (this.bt || 0) + dt; if (this.bt > (away ? .1 : .028)) { this.burn(this.bt); this.bt = 0; } if (!away) this.batch.flush(this.logs); // 燃烧变化慢，每秒算三十来次就够
  }

  // 火势由原版规则定（0 熄灭 … 4 熊熊燃烧）：柴多了烧快点，火不够旺就补点热，让画面始终跟着规则走
  govern(level, dt) {
    let mass = 0; for (const L of this.logs) if (!L.twig && !L.held) { let m = 0; for (let i = 0; i < SEG; i++) m += L.f[i]; mass += m / SEG; }
    const want = [0, 0, .16, .52, 1.08][level], over = mass - [.3, .8, 1.5, 2.6, 3.6][level], cl = (x, a, b) => Math.min(b, Math.max(a, x));
    this.rate = level ? cl(.03 + over * .22, .02, 2.2) : 0;
    this.gain = level < 2 ? this.gain * Math.exp(-dt * .5) : cl(this.gain + (want - this.power) * dt * .9, .12, 1.5);
    if (level > 1 && this.power < want * .85) { V.set(0, .14, 0); this.heatAt(V, .42, dt * .3); }
    const glow = [0, .42, .46, .6, .75][level]; if (this.embers < glow) this.embers += (glow - this.embers) * dt * .25; else if (!level) this.embers *= Math.exp(-dt * .04);
  }
  burn(dt) {
    let sum = 0, cx = 0, cy = 0, cz = 0, cw = 0, top = .05, burned = 0;
    const src = [];
    for (const L of this.logs) for (let i = 0; i < SEG; i++) if (L.b[i] > .02 || L.T[i] > .5) src.push(L.P[i].x, L.P[i].y, L.P[i].z, L.b[i] * L.size + .22 * ss(.45, 1, L.T[i]) * L.size, L.slot);
    
    for (let j = this.logs.length - 1; j >= 0; j--) {
      const L = this.logs[j], T = L.T, Tn = []; let mass = 0; L.age += dt;
      for (let i = 0; i < SEG; i++) {
        const p = L.P[i]; let q = 0;
        for (let k = 0; k < src.length; k += 5) {
          const dx = p.x - src[k], dy = p.y - src[k + 1], dz = p.z - src[k + 2], d2 = dx * dx + dz * dz + dy * dy * (dy > 0 ? .45 : 1.6);
          if (d2 < .09) q += src[k + 3] * Math.exp(-d2 / .019) * (src[k + 4] === L.slot ? .42 : 1);
        }
        q = Math.min(q, 3.2) * .30;
        q += this.embers * .62 * Math.exp(-(p.x * p.x + p.z * p.z) / .16) * Math.exp(-Math.max(0, p.y - .04) / .17);
        const nb = ((T[i - 1] ?? T[i]) + (T[i + 1] ?? T[i])) / 2 - T[i];
        const f = L.f[i], b = L.b[i];
        Tn[i] = T[i] + dt * L.k * (q * (1.25 - T[i]) + b * .34 * (1.1 - T[i]) + nb * (L.twig ? 1.2 : .22) - T[i] * (.115 + .22 * (1 - Math.min(1, f * 5))) * (L.twig ? .55 : 1));
      }
      for (let i = 0; i < SEG; i++) {
        T[i] = Math.min(1.1, Math.max(0, Tn[i]));
        const want = ss(.32, .60, T[i]) * Math.min(1, L.f[i] * 3.2) * (1.12 - .38 * L.c[i]) * this.gain;
        L.b[i] += (want - L.b[i]) * Math.min(1, dt * 2.4); const b = L.b[i];
        const use = Math.min(L.f[i], b * dt / L.life * (L.twig ? 1 : this.rate)); L.f[i] -= use; burned += use * L.size;
        L.c[i] = Math.min(1.2, L.c[i] + dt * Math.max(0, T[i] - .22) * (L.twig ? .8 : .24));
        mass += L.f[i]; const w = b * L.size; sum += w;
        if (b > .1) { cx += L.P[i].x * w; cy += L.P[i].y * w; cz += L.P[i].z * w; cw += w; }
        const o = (L.slot * SEG + i) * 4; this.data[o] = T[i]; this.data[o + 1] = L.f[i] * L.fade; this.data[o + 2] = L.c[i]; this.data[o + 3] = b * (L.twig ? .78 : 1);
      }
      let hot = 0; for (let i = 0; i < SEG; i++) hot = Math.max(hot, T[i], L.b[i]); L.lit = hot > .1; // 没热的柴不参与点火那几遍
      mass /= SEG; const k = .30 + .70 * Math.pow(Math.max(0, mass), .6);
      if (!L.held && !L.twig && L.shape - k > .07) this.shapeOf(L, k);
      if (mass < (L.twig ? .10 : .13)) { // 烧透，塌成炭
        L.fade -= dt * .55; L.mesh.scale.set(1, Math.max(.05, L.fade), Math.max(.05, L.fade));
        if (L.fade <= .05) { if (!L.twig) this.ev.collapse(L); this.remove(L); }
      }
    }
    this.coal = Math.min(1, Math.max(0, this.coal + burned / 26 - dt * this.coal / 260));
    const heat = Math.min(1, sum / 24); // 炭床跟着火升温，火没了慢慢凉
    this.embers += (Math.max(heat, 0) - this.embers) * dt * (heat > this.embers ? .10 : .020);
    if (this.embers < .004 && heat < .001) this.embers = 0;
    this.power += (sum / 26 - this.power) * Math.min(1, dt * 5);
    if (cw > .02) { V.set(cx / cw, cy / cw, cz / cw); this.center.lerp(V, Math.min(1, dt * 3)); }
    for (const L of this.logs) if (!L.held && !L.twig && Math.hypot(L.P[4].x, L.P[4].z) < .5) top = Math.max(top, L.P[0].y, L.P[4].y, L.P[7].y);
    this.top += (top - this.top) * Math.min(1, dt * 4);
    this.tex.needsUpdate = true;
  }
}
