// 屋里那个陌生人
import * as THREE from 'three';
import { Actor, loadActor } from './actor.js';
import { logGeometry } from './wood.js';
export function bake(meshes) { return mergeGeo(meshes.map((m) => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); })); }
export function mergeGeo(list) {
  const names = Object.keys(list[0].attributes), out = new THREE.BufferGeometry(), I = []; let off = 0;
  for (const g of list) { if (!g.attributes.normal) g.computeVertexNormals(); }
  if (!names.includes('normal')) names.push('normal');
  for (const k of names) { const size = list[0].attributes[k].itemSize, a = new Float32Array(list.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, size)); }
  for (const g of list) { const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) I.push(i + off); else for (let i = 0; i < n; i++) I.push(i + off); off += n; }
  out.setIndex(I); return out;
}

const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const PACE = 1.19, IN = [-2.47, -3.2], STEP = [-2.47, -2.25]; // 走路动作本来的速度；门外、门里
export class Stranger { // 0 没来 1 瘫坐 2 发抖 3 睡着 4 站着干活
  constructor(scene, wood, door) {
    this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root); this.level = -9; this.act = 0; this.pose = [0, 0, 0]; this.q = new THREE.Quaternion(); this.door = door; this.mode = 'away'; this.seen = -9; this.keep = []; this.k = 1; this.a4 = 0;
    // 当凳子的木墩一直在那儿
    const { geometry } = logGeometry(.62, .20, false, 4242, 71), seat = new THREE.Mesh(geometry, wood); seat.castShadow = seat.receiveShadow = true; seat.position.set(0, .20, -.12); seat.rotation.set(.4, 0, 0); this.seat = new THREE.Group(); this.seat.add(seat); scene.add(this.seat);
  }
  load() { return this.busy ||= loadActor('builder').then((f) => { this.a = new Actor(f); this.a.root.traverse((o) => { if (o.isMesh && o.material.alphaTest) o.castShadow = false; }); this.a.play('sit', { fade: 0 }); this.root.add(this.a.root); }); }
  bend(name, x, y = 0, z = 0) { const b = this.a.bones[name]; if (!b) return; this.keep.push([b, b.quaternion.clone()]); b.parent.getWorldQuaternion(this.q); const r = this.root.quaternion, e = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), w = r.clone().multiply(e).multiply(r.clone().invert()); b.quaternion.premultiply(this.q.clone().invert().multiply(w).multiply(this.q)); }
  face(c) { return Math.atan2(-c[0] * .8, 1.0 - c[1]); }
  // 推门进来：门先开，人跌跌撞撞走到墙角，坐倒
  enter(spot) { const f = this.face(spot.sit), R = this.root; this.mode = 'in'; this.level = 1; this.t = 0; this.way = [STEP, [spot.sit[0] - .60 * Math.cos(f) + .06 * Math.sin(f), spot.sit[1] + .60 * Math.sin(f) + .06 * Math.cos(f)], [spot.sit[0] + Math.sin(f) * .34, spot.sit[1] + Math.cos(f) * .34]]; R.position.set(IN[0], 0, IN[1]); R.rotation.y = 0; this.a.root.position.set(0, 0, 0); this.a.play('walk', { fade: 0, speed: .6 }); this.pose = [.5, .4, 0]; this.door.want = 1; this.cue?.('door'); }
  settle(level) { this.mode = level >= 4 ? 'up' : 'sit'; this.level = level; this.k = 1; this.a4 = level >= 4 ? 1 : 0; this.a.play(level >= 4 ? 'warm' : 'sit', { fade: 0 }); }
  step(dt, t, level, spot) {
    this.load(); this.door.step(dt); const R = this.root, f0 = this.face(spot.sit); this.seat.position.set(spot.sit[0], 0, spot.sit[1]); this.seat.rotation.y = f0;
    if (level < 1) { this.mode = 'away'; this.seen = t; R.visible = false; return; }
    if (!this.a) { if (t - this.seen < .5) this.seen = t; return; }
    if (this.mode === 'away') { t - this.seen < .5 && level === 1 ? this.enter(spot) : this.settle(level); } R.visible = true;
    for (const [b, q] of this.keep) b.quaternion.copy(q); this.keep = [];
    let want = level === 1 ? [.34, .62, .16] : level === 2 ? [.24, .34, 0] : level === 3 ? [.10, .52, .10] : [0, .08, 0], sway = 0, quick = .9;
    if (this.mode === 'in') {
      this.t += dt; if (this.t > .55) { const [x, z] = this.way[0], dx = x - R.position.x, dz = z - R.position.z, d = Math.hypot(dx, dz), v = .78 * (.72 + .30 * Math.sin(this.t * 2.3) + .16 * Math.sin(this.t * 5.1 + 1)), s = Math.min(d, v * dt), a = Math.atan2(dx, dz); R.position.x += dx / (d || 1) * s; R.position.z += dz / (d || 1) * s; R.rotation.y += Math.atan2(Math.sin(a - R.rotation.y), Math.cos(a - R.rotation.y)) * Math.min(1, dt * 4); this.a.now.timeScale = v / PACE;
        if (d < .05) { this.way.shift(); if (!this.way.length) { this.mode = 'fall'; this.k = 0; this.from = [R.position.x, R.position.z, R.rotation.y]; this.a.play('sit', { fade: .75 }); setTimeout(() => this.cue?.('fall'), 480); } }
        if (R.position.z > STEP[1] + .35) this.door.want = 0; } else this.a.now.timeScale = 0;
      want = [.42, .30, 0]; sway = .13 * Math.sin(this.t * 2.6); quick = 3;
    } else if (this.mode === 'fall') {
      this.door.want = 0; this.k = Math.min(1, this.k + dt / .85); const e = this.k * this.k * (3 - 2 * this.k), [x, z, a] = this.from; R.position.x = x + (spot.sit[0] - x) * e; R.position.z = z + (spot.sit[1] - z) * e; R.rotation.y = a + Math.atan2(Math.sin(f0 - a), Math.cos(f0 - a)) * e; this.a.root.position.y = -.06 * e; want = [.62, .75, .22]; quick = 4; if (this.k >= 1) { this.mode = 'sit'; this.hold = 1.6; }
    } else {
      if (level >= 4 && this.mode === 'sit') { this.mode = 'rise'; this.a.play('stand', { fade: .35, loop: false, then: () => { this.mode = 'up'; this.a.play('warm', { fade: .7 }); } }); }
      const up = level >= 4; this.level = level; this.a4 = Math.min(1, Math.max(0, this.a4 + (this.mode === 'up' || this.mode === 'rise' && this.a.left < .45 ? dt / .9 : this.mode === 'sit' ? -1 : 0))); const e = ss(0, 1, this.a4), f1 = this.face(spot.stand); R.position.set(spot.sit[0], 0, spot.sit[1]); R.rotation.y = f0 + (f1 - f0) * e; this.a.root.position.set(0, this.mode === 'sit' ? -.06 : -.06 * (1 - e), .36 * e);
      if (this.mode === 'up') { this.act = Math.max(0, this.act - dt); const work = this.act > 0; if (work !== this.work) { this.work = work; this.a.play(work ? 'work' : 'warm', { fade: .45 }); } } if (!up && this.hold > 0) { this.hold -= dt; want = [.55, .72, .20]; }
    }
    this.a.step(dt * (this.mode === 'sit' ? (level === 1 ? .35 : level === 3 ? .5 : 1) : 1)); this.pose = this.pose.map((v, i) => v + (want[i] - v) * Math.min(1, dt * quick)); const sh = level === 2 ? .012 * Math.sin(t * 43) * (.5 + .5 * Math.sin(t * 2.1)) : 0, [p, h, z] = this.pose;
    R.updateMatrixWorld(true); this.bend('spine_01', p * .4, 0, z * .4 + sway); this.bend('spine_02', p * .5 + sh, sh, z * .5 - sway * .3); this.bend('neck_01', h * .45, 0, z * .5); this.bend('head', h * .55 + sh, .10 * Math.sin(t * .31) * (level >= 4 ? 1 : .2), z * .4 - sway * .5);
  }
}
