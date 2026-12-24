// 一群会动的人：动作先烘进一张贴图，显卡自己算姿势，几十个人只要几次绘制，处理器几乎不用管
import * as THREE from 'three';
const FPS = 15, M4 = THREE.Matrix4, V = THREE.Vector3;
const same = (a, b) => a.length === b.length && a.every((m, i) => m.elements.every((v, j) => Math.abs(v - b[i].elements[j]) < 1e-6));
// 所有动作逐帧采样成 3×4 矩阵
function* baking(file) {
  const root = file.scene, mix = new THREE.AnimationMixer(root), meshes = []; root.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); }); const sets = [], clips = {}; let rows = 0;
  for (const m of meshes) { let s = sets.find((q) => same(q.inv, m.skeleton.boneInverses)); if (!s) sets.push(s = { inv: m.skeleton.boneInverses, bones: m.skeleton.bones, bind: m.bindMatrix, meshes: [] }); s.meshes.push(m); }
  for (const [n, c] of Object.entries(file.clips)) { const len = Math.max(2, Math.round(c.duration * FPS)); clips[n] = { row: rows, n: len, dur: c.duration }; rows += len; }
  for (const s of sets) s.data = new Uint16Array(s.bones.length * 3 * rows * 4);
  const m = new M4(), H = THREE.DataUtils.toHalfFloat;
  for (const [n, c] of Object.entries(file.clips)) { const a = mix.clipAction(c); a.play(); for (let f = 0; f < clips[n].n; f++) { mix.setTime(f / FPS); root.updateMatrixWorld(true); for (const s of sets) s.bones.forEach((b, i) => { m.multiplyMatrices(b.matrixWorld, s.inv[i]).multiply(s.bind); const e = m.elements, o = ((clips[n].row + f) * s.bones.length * 3 + i * 3) * 4; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) s.data[o + r * 4 + k] = H(e[k * 4 + r]); }); if (f % 3 === 2) yield; } a.stop(); }
  for (const s of sets) { s.tex = new THREE.DataTexture(s.data, s.bones.length * 3, rows, THREE.RGBAFormat, THREE.HalfFloatType); s.tex.needsUpdate = true; }
  mix.stopAllAction(); mix.uncacheRoot(root); return { sets, clips };
}
function bakeClips(file) { const g = baking(file); let q; do q = g.next(); while (!q.done); return q.value; }
export function bakeSoft(file) { return file.soft ||= (async () => { const g = baking(file); for (;;) { const t = performance.now(); let q; do { q = g.next(); if (q.done) return file.baked ||= q.value; } while (performance.now() - t < 3); await new Promise((k) => setTimeout(k, 16)); } })();
}
const PARS = /* glsl */`uniform highp sampler2D anim; attribute vec3 aA,aB; attribute float aK; attribute vec4 skinIndex,skinWeight;
mat4 bone_(int i,int y){ vec4 a=texelFetch(anim,ivec2(i*3,y),0),b=texelFetch(anim,ivec2(i*3+1,y),0),c=texelFetch(anim,ivec2(i*3+2,y),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
mat4 row_(int y){ mat4 m=bone_(int(skinIndex.x),y)*skinWeight.x; if(skinWeight.y>0.) m+=bone_(int(skinIndex.y),y)*skinWeight.y; if(skinWeight.z>0.) m+=bone_(int(skinIndex.z),y)*skinWeight.z; if(skinWeight.w>0.) m+=bone_(int(skinIndex.w),y)*skinWeight.w; return m; }
mat4 pose_(vec3 A){ float f=floor(A.z),k=A.z-f; int r=int(A.x),n=int(A.y),i=int(f); return row_(r+i%n)*(1.-k)+row_(r+(i+1)%n)*k; }
mat4 skin_(){ mat4 m=pose_(aA); if(aK<.999) m=pose_(aB)*(1.-aK)+m*aK; return m; }`;
export function patch(m, tex) {
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.(s, r); s.uniforms.anim = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <skinning_pars_vertex>', PARS).replace('#include <skinbase_vertex>', 'mat4 sk_=skin_();').replace('#include <skinnormal_vertex>', 'objectNormal=mat3(sk_)*objectNormal;').replace('#include <skinning_vertex>', 'transformed=(sk_*vec4(transformed,1.)).xyz;'); }; m.customProgramCacheKey = () => 'crowd' + (old ? old.toString() : ''); // 各种村民共用同一份着色程序
  return m;
}
// 手心的位置和朝向：+y 顺着柄朝虎口，+z 朝手指
export function grip(bones, inv, side) {
  const at = (n) => { const i = bones.findIndex((b) => b.name === n + '_' + side); return new V().setFromMatrixPosition(new M4().copy(inv[i]).invert()); }, h = at('hand'), a = at('index_01'), b = at('pinky_01'), c = a.clone().add(b).multiplyScalar(.5), y = a.clone().sub(b).normalize(), z = c.clone().sub(h).normalize(), x = y.clone().cross(z).normalize(); z.crossVectors(x, y); const palm = x.clone().multiplyScalar(side === 'r' ? -.035 : .035);
  return new M4().makeBasis(x, y, z).setPosition(c.lerp(h, .18).add(palm));
}
export class Crowd {
  constructor(file, max, scene, { snow = 0 } = {}) {
    const { sets, clips } = file.baked ||= bakeClips(file); this.clips = clips; this.max = max; this.n = 0; this.sets = sets; this.scene = scene; this.who = []; this.meshes = []; this.props = {};
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.B = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.K = new THREE.InstancedBufferAttribute(new Float32Array(max).fill(1), 1); this.o = new THREE.Object3D();
    for (const s of sets) for (const m of s.meshes) { const far = m.name.startsWith('lo'), fur = m.geometry.attributes.color && m.material.alphaTest > 0; if (far) { this.lo = this.add(m.geometry, m.material, s.tex, 'lo'); continue; } const q = this.add(m.geometry, m.material, s.tex, fur ? 'fur' : 'hi'); if (fur) { this.fur = q; q.count0 = m.geometry.index.count; } else this.hi = q; }
    if (this.lo) this.lo.material = this.hi.material;
  }
  add(geo, mat, tex, kind) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; Object.assign(g.attributes, geo.attributes); g.setAttribute('aA', this.A); g.setAttribute('aB', this.B); g.setAttribute('aK', this.K); const m = patch(mat.clone(), tex); m.onBeforeCompile_ = 1; const q = new THREE.InstancedMesh(g, m, this.max); if (kind !== 'prop' && this.M) q.instanceMatrix = this.M; else { q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (kind !== 'prop') this.M = q.instanceMatrix; } q.frustumCulled = false; q.count = 0; q.castShadow = false; q.receiveShadow = true; q.userData.kind = kind; this.scene.add(q); this.meshes.push(q); return q;
  }
  // 道具：跟着某根骨头走的硬东西
  prop(name, geo, mat, bone, local) {
    const s = this.sets[0], i = s.bones.findIndex((b) => b.name === bone), g = geo.clone().applyMatrix4(local); const bindInv = new M4().copy(s.bind).invert(); g.applyMatrix4(bindInv); const n = g.attributes.position.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let k = 0; k < n; k++) { I[k * 4] = i; W[k * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); this.props[name] = this.add(g, mat, s.tex, 'prop');
  }
  bone(name) { const s = this.sets[0], i = s.bones.findIndex((b) => b.name === name); return new M4().copy(s.inv[i]).invert(); }
  grip(side) { return grip(this.sets[0].bones, this.sets[0].inv, side); }
  spawn() { const w = { x: 0, y: 0, z: 0, a: 0, s: 1, clip: 'idle', from: 'idle', t: Math.random() * 40, t0: 0, k: 1, speed: 1, prop: null }; this.who.push(w); return w; }
  play(w, clip, speed = 1) { if (!this.clips[clip]) clip = 'idle'; w.speed = speed; if (w.clip === clip) return; w.from = w.clip; w.t0 = w.t; w.clip = clip; w.k = 0; w.t = this.clips[clip].n * Math.random() * (clip === 'idle' || clip === 'walk' ? 1 : 0); }
  // eye：镜头位置，远的用简版
  update(dt, eye) {
    const n = Math.min(this.who.length, this.max), o = this.o; let far = 1e9; const cnt = {}; for (const k in this.props) cnt[k] = 0;
    for (let i = 0; i < n; i++) {
      const w = this.who[i], c = this.clips[w.clip], b = this.clips[w.from]; w.t += dt * FPS * w.speed; w.t0 += dt * FPS; if (w.t > c.n * 64) w.t -= c.n * 64; w.k = Math.min(1, w.k + dt * 3.5); this.A.setXYZ(i, c.row, c.n, w.t); this.B.setXYZ(i, b.row, b.n, w.t0); this.K.setX(i, w.k);
      o.position.set(w.x, w.y, w.z); o.rotation.set(0, w.a, 0); o.scale.setScalar(w.s); o.updateMatrix(); o.matrix.toArray(this.M.array, i * 16); far = Math.min(far, Math.hypot(w.x - eye.x, w.z - eye.z));
      for (const k in this.props) { const on = w.prop?.includes(k), a = this.props[k].instanceMatrix.array; if (on) { o.matrix.toArray(a, i * 16); cnt[k]++; } else a.fill(0, i * 16, i * 16 + 16); }
    }
    const near = far < 6.5 || !this.lo; this.hi.count = near ? n : 0; if (this.lo) this.lo.count = near ? 0 : n; if (this.fur) { this.fur.count = n; this.fur.geometry.setDrawRange(0, near ? this.fur.count0 : Math.floor(this.fur.count0 * .45 / 6) * 6); } for (const k in this.props) this.props[k].count = cnt[k] ? n : 0;
    const up = (a) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }; if (n) { up(this.A); up(this.B); up(this.K); for (const m of this.meshes) if (m.count) up(m.instanceMatrix); } // 只传在场的这几个人
  }
}
