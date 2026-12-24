import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { rng, logGeometry } from './wood.js';
import { bake } from './people.js';

const noiseJS = (() => { const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, m = (a, b, t) => a + (b - a) * t;
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
    return m(m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w); }; })();

export function ground(tex, U) {
  const g = new THREE.PlaneGeometry(14, 14, 160, 160); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setY(i, (noiseJS(x * 1.7, 0, z * 1.7) - .5) * .05 * Math.min(1, d * 1.2) - .03 * Math.exp(-d * d / .12) - .004); }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: .97 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tD: { value: tex.dirt }, tN: { value: tex.dirtN }, tC: { value: tex.char }, ...U });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; uniform sampler2D tD,tN,tC; uniform float embers,coal,time; ${NOISE}`)
      .replace('#include <map_fragment>', /* glsl */`
        vec2 gu=vP.xz*.62; float gd=length(vP.xz); vec4 da=texture2D(tD,gu),db=texture2D(tD,vP.zx*.23+.4);
        vec3 gc=da.rgb*(.55+2.6*db.rgb); float rag=0.; if(gd<.75) rag=vn(vP.xz*7.)*.16+vn(vP.xz*19.)*.07; // 灰和火星只在火堆边上才有，远处不用算
        float soot=smoothstep(.75,.2,gd+rag); gc*=mix(1.,.22,soot);
        float ashy=smoothstep(.52,.12,gd+rag)*smoothstep(.02,.5,coal); gc=mix(gc,vec3(.23,.215,.20)*(.55+.7*da.a),ashy*.8);
        diffuseColor.rgb=gc;`)
      .replace('#include <normal_fragment_maps>', `{ vec3 gn=texture2D(tN,gu).xyz*2.-1.; normal=normalize(normal+(viewMatrix*vec4(gn.x,0.,gn.y,0.)).xyz*.9); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        { vec3 k=texture2D(tC,vP.xz*1.5).rgb; float bed=smoothstep(.40,.04,gd+rag); if(bed>0.&&embers>0.){ float br=.45+.9*vn3(vec3(vP.xz*5.,time*.35))*(.6+.7*vn3(vec3(vP.xz*17.,time*.7)));
          float e=bed*br*(k.r*1.1+.28*k.b+k.g*.25)*pow(embers,1.25)*smoothstep(.0,.25,coal); totalEmissiveRadiance+=mix(vec3(1.,.07,.004),vec3(1.,.27,.04),clamp(e*1.1,0.,1.))*e*2.6; } }`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

export function rock(r, seed) {
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, v = new THREE.Vector3(), rand = rng(seed), s = [rand() * 50, rand() * 50, rand() * 50], sc = [1 + rand() * .45, .72 + rand() * .25, .85 + rand() * .3];
  const cuts = Array.from({ length: 7 }, () => { const n = new THREE.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize(); return [n, .68 + rand() * .22]; });
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize();
    for (const [n, d] of cuts) { const k = v.dot(n); if (k > d) v.addScaledVector(n, (d - k) * .86); }
    const n = noiseJS(v.x * 2.2 + s[0], v.y * 2.2 + s[1], v.z * 2.2 + s[2]) * .22 + noiseJS(v.x * 7 + s[0], v.y * 7, v.z * 7) * .07 + noiseJS(v.x * 19, v.y * 19 + s[1], v.z * 19) * .022;
    v.multiplyScalar(r * (.86 + n)); p.setXYZ(i, v.x * sc[0], v.y * sc[1], v.z * sc[2]); }
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  // 合并重复点，得到平滑法线
  const map = new Map(), idx = [], pos = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(5)).join(); if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(map.get(k)); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q;
}

export function stones(scene, fire) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vWp; ${NOISE}\nfloat sh(vec3 p){ return vn3(p*16.)*.55+vn3(p*44.)*.3+vn3(p*150.)*.15; }`)
      .replace('#include <map_fragment>', /* glsl */`float sn=sh(vP); vec3 sc=mix(vec3(.10,.095,.09),vec3(.235,.22,.205),smoothstep(.25,.75,sn))*(.7+.6*vn3(vP*9.+7.));
        float in_=smoothstep(.74,.50,length(vWp.xz)+.10*vn3(vP*14.)); diffuseColor.rgb=sc*mix(1.,.22,in_);`)
      .replace('#include <normal_fragment_maps>', `{ float e=.004; vec3 g=vec3(sh(vP+vec3(e,0,0))-sn,sh(vP+vec3(0,e,0))-sn,sh(vP+vec3(0,0,e))-sn)/e; g=(viewMatrix*vec4(g,0.)).xyz; normal=normalize(normal-.013*(g-normal*dot(g,normal))); }`);
  };
  const r = rng(77), n = 13, all = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + (r() - .5) * .16, d = .70 + (r() - .5) * .07, s = .095 + r() * .05, front = Math.sin(a) > .55 ? .72 : 1;
    const mesh = new THREE.Mesh(rock(s * front, 100 + i), m); mesh.position.set(Math.cos(a) * d, s * front * .42, Math.sin(a) * d); mesh.rotation.y = r() * 6;
    all.push(mesh); fire.stone(mesh.position.x, mesh.position.y * .7, mesh.position.z, s * front);
  }
  const one = new THREE.Mesh(bake(all), m); one.castShadow = one.receiveShadow = true; scene.add(one);
}

// 炭块：烧完的柴塌下来就越积越多
export function coals(tex, U, N = 170) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .5 * noiseJS(x * 1.9 + 5, y * 1.9 + 5, z * 1.9 + 5); p.setXYZ(i, x * k * 1.35, y * k * .8, z * k); } g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: .9 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vWp; varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vR=fract(float(gl_InstanceID)*.618);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying vec3 vWp; varying float vR; uniform float embers,time; ${NOISE}`)
      .replace('#include <map_fragment>', `float a1=vn3(vP*3.+vR*40.)*.6+vn3(vP*9.+vR*20.)*.4; float cool=1.-embers; diffuseColor.rgb=mix(vec3(.02,.018,.017),vec3(.20,.185,.17),smoothstep(.46,.72,a1+.14*cool));`)
      .replace('#include <emissivemap_fragment>', /* glsl */`{ float under=smoothstep(.10,.0,vWp.y); float d=length(vWp.xz); float br=.35+1.1*vn3(vec3(vWp.xz*4.,time*.4+vR*2.));
        float e=pow(embers,1.2)*(.30+.9*under)*br*smoothstep(.72,.30,a1)*smoothstep(.58,.10,d)*(.35+1.3*vn3(vec3(vWp.xz*7.,3.)))*1.05; totalEmissiveRadiance+=mix(vec3(1.,.07,.004),vec3(1.,.30,.05),clamp(e,0.,1.))*e*2.5; }`);
  };
  const mesh = new THREE.InstancedMesh(g, m, N); mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const r = rng(5), o = new THREE.Object3D(), list = [];
  for (let i = 0; i < N; i++) { const a = r() * 6.283, d = .42 * Math.pow(r(), .62) * (.45 + .55 * i / N); list.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: .015 + r() * r() * .035, ry: r() * 6, rx: r() * 6, y: .012 + .045 * r() * (1 - d / .5), at: i / N, k: -1 }); }
  mesh.userData.update = (coal) => { let ch = false; list.forEach((c, i) => { const k = Math.min(1, Math.max(0, (coal * 1.25 - c.at) * 9)); if (Math.abs(k - c.k) < .004) return; c.k = k; ch = true; o.position.set(c.x, c.y * k - .01, c.z); o.rotation.set(c.rx, c.ry, 0); o.scale.setScalar(Math.max(.0001, c.s * k)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }); if (ch) mesh.instanceMatrix.needsUpdate = true; };
  mesh.userData.update(0); return mesh;
}

// 身后的原木墙，火够旺才看得见
export const DOOR = { x0: -2.92, x1: -2.02, top: 1.84, z: -2.75 };
export function wall(mat) {
  const all = [], cut = (g, mx, side) => { // 把门洞里那一截压到门框边上
    const q = g.clone(), p = q.attributes.position, uv = q.attributes.uv; for (let k = 0; k < p.count; k++) { const x = p.getX(k), n = side < 0 ? Math.min(x, DOOR.x0 - mx) : Math.max(x, DOOR.x1 - mx); if (n !== x) { uv.setY(k, uv.getY(k) + (n - x) / .56 * .16); p.setX(k, n); } } return q; };
  for (let i = 0; i < 11; i++) { const { geometry } = logGeometry(9, .17, false, 900 + i * 17, 71); const uv = geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * .9, uv.getY(k) * .16);
    const mx = (i % 2) * .4; for (const g of i < 6 ? [cut(geometry, mx, -1), cut(geometry, mx, 1)] : [geometry]) { const m = new THREE.Mesh(g, mat); m.position.set(mx, .12 + i * .31, DOOR.z); all.push(m); } }
  const one = new THREE.Mesh(bake(all), mat); one.receiveShadow = true; return one;
}
// 门：木板门扇朝屋里开，外面是雪夜
export class Door {
  constructor(scene, mat, time) {
    const r = rng(311), board = (w, h, d, x, y, z, flip) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = uv.count, I = new Float32Array(n * 3), o = r(), q = r(); for (let k = 0; k < n; k++) { const a = uv.getX(k) * w / .56, b = uv.getY(k) * h / .56; flip ? uv.setXY(k, b + o, a + q) : uv.setXY(k, a + o, b + q); I.set([1, .5, 71], k * 3); } g.setAttribute('info', new THREE.BufferAttribute(I, 3)); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); return m; };
    const W = DOOR.x1 - DOOR.x0, H = DOOR.top, frame = [board(.11, H + .08, .30, DOOR.x0 - .02, H / 2, DOOR.z + .06), board(.11, H + .08, .30, DOOR.x1 + .02, H / 2, DOOR.z + .06), board(W + .26, .12, .32, (DOOR.x0 + DOOR.x1) / 2, H + .02, DOOR.z + .06, true)];
    const one = new THREE.Mesh(bake(frame), mat); one.receiveShadow = one.castShadow = true; scene.add(one);
    const n = 5, w = (W - .10) / n, leaf = []; for (let i = 0; i < n; i++) leaf.push(board(w - .008, H - .10 - r() * .02, .045, .02 + w * (i + .5), H / 2 - .02, (r() - .5) * .012)); for (const y of [.36, 1.42]) leaf.push(board(W - .16, .11, .035, W / 2 - .02, y, .038, true)); leaf.push(board(.035, .20, .05, W - .16, .92, .05));
    this.leaf = new THREE.Mesh(bake(leaf), mat); this.leaf.receiveShadow = this.leaf.castShadow = true; this.leaf.position.set(DOOR.x0 + .02, 0, DOOR.z + .14); scene.add(this.leaf);
    const U = this.U = { time, open: { value: 0 } }, V = 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
    this.night = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: `varying vec2 q; uniform float time; ${NOISE}
      float fl(vec2 p,float s){ p*=s; p+=vec2(time*.5,time*(1.1+.05*s)); vec2 i=floor(p),f=fract(p)-.5; vec2 r=h22(i)-.5; return step(.55,h21(i+3.))*smoothstep(.12,.0,length(f-r*.7)); }
      void main(){ float y=q.y*2.6, edge=.62+.05*vn(vec2(q.x*7.,2.)); vec3 c=mix(vec3(.030,.045,.085),vec3(.012,.018,.040),smoothstep(.5,2.2,y)); float tr=smoothstep(.0,.03,y-.62-1.3*abs(vn(vec2(q.x*9.,.5))-.2)); c=mix(vec3(.007,.010,.020),c,tr); c=mix(vec3(.060,.082,.135)*(.75+.5*vn(q*vec2(26.,40.))),c,smoothstep(edge-.03,edge+.03,y));
        c+=vec3(.10,.13,.19)*(fl(q*vec2(3.4,2.6),5.)+.6*fl(q*vec2(3.4,2.6)+4.,9.)); gl_FragColor=vec4(c,1.); }` }));
    this.night.position.set(-2.75, 1.2, DOOR.z - .75); scene.add(this.night);
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.9).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: V, fragmentShader: `varying vec2 q; uniform float open; void main(){ float d=1.-q.y, w=.23+.20*d; float s=smoothstep(w,w-.10-.12*d,abs(q.x-.5-.05*d)); gl_FragColor=vec4(vec3(.030,.042,.075)*open*s*(1.-d)*(1.-d),1.); }` })); this.glow.position.set((DOOR.x0 + DOOR.x1) / 2, .035, DOOR.z + 1.1); this.glow.renderOrder = 3; scene.add(this.glow);
    // 原木之间有缝：墙背后衬一层黑，只留门洞
    this.back = new THREE.Group(); const black = new THREE.MeshBasicMaterial({ color: 0 }); for (const [x0, x1, y0, y1] of [[-7, DOOR.x0, 0, 4], [DOOR.x1, 4, 0, 4], [DOOR.x0, DOOR.x1, DOOR.top + .03, 4]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), black); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, DOOR.z - .02); this.back.add(m); } scene.add(this.back);
    this.want = 0; this.v = 0; this.open = 0; this.show();
  }
  show() { const on = this.open > .002; this.night.visible = this.glow.visible = this.back.visible = on; this.leaf.rotation.y = -1.45 * this.open; this.U.open.value = this.open; }
  step(dt) { if (this.open === this.want && !this.v) return; this.v += ((this.want - this.open) * 26 - this.v * 8) * dt; this.open = Math.min(1.03, Math.max(0, this.open + this.v * dt)); if (!this.want && this.open <= 0) { this.v = 0; this.open = 0; this.shut?.(); } else if (Math.abs(this.want - this.open) < .001 && Math.abs(this.v) < .01) { this.open = this.want; this.v = 0; } this.show(); }
}
// 右手边的柴垛：有多少木头就码多少根
export function pile(mat, dist) {
  const g = new THREE.Group(), r = rng(21); let n = 0; const list = [];
  [7, 6, 5, 4, 3, 2].forEach((c, row) => { for (let i = 0; i < c; i++) { const { geometry } = logGeometry(.8 + r() * .14, .073 + r() * .018, r() < .7, 300 + n * 13, 71); n++;
    const m = new THREE.Mesh(geometry, mat);
    m.position.set((i - (c - 1) / 2) * .188 + (r() - .5) * .03, .085 + row * .152, (r() - .5) * .10); m.rotation.set(0, Math.PI / 2 + (r() - .5) * .10, 0); m.rotateX(r() * 6); list.push(m); } });
  const one = new THREE.Mesh(bake(list), mat), ends = [0]; for (const m of list) ends.push(ends.at(-1) + m.geometry.index.count); one.customDistanceMaterial = dist; one.castShadow = one.receiveShadow = true; g.add(one);
  g.rotation.y = -.42; g.userData.set = (wood) => { const k = wood <= 10 ? Math.ceil(wood) : Math.min(list.length, 10 + Math.ceil(Math.pow(wood - 10, .5) * 1.1)); if (k !== g.userData.k) { g.userData.k = k; one.geometry.setDrawRange(0, ends[k]); one.visible = k > 0; } }; return g;
}

export class Sparks {
  constructor(N = 420) {
    this.N = N; this.p = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute('A', this.a); g.setAttribute('B', this.b);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 A,B; varying vec2 q; varying float h; void main(){ q=position.xy; h=B.w; vec4 a=viewMatrix*vec4(A.xyz,1.),b=viewMatrix*vec4(A.xyz-B.xyz*.016,1.); vec2 d=a.xy-b.xy; float l=length(d); d=l>1e-5?d/l:vec2(0.,1.); vec2 n=vec2(-d.y,d.x);
        vec4 p=mix(b,a,q.y*.5+.5); p.xy+=(n*q.x+d*q.y)*A.w; gl_Position=projectionMatrix*p; }`,
      fragmentShader: `varying vec2 q; varying float h; void main(){ float d=1.-smoothstep(.1,1.,length(q)); vec3 c=mix(vec3(1.,.10,.01),vec3(1.,.55,.20),h); gl_FragColor=vec4(c*d*h*h*16.,1.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
  }
  emit(n, pos, spread, up, side, life = 1.4, size = .0042) {
    for (let k = 0; k < n; k++) { const s = this.p[this.i++ % this.N], a = Math.random() * 6.283, v = side * Math.sqrt(Math.random());
      Object.assign(s, { x: pos.x + (Math.random() - .5) * spread, y: pos.y + (Math.random() - .5) * spread * .4, z: pos.z + (Math.random() - .5) * spread, vx: Math.cos(a) * v, vy: up * (.35 + Math.random()), vz: Math.sin(a) * v * .7, l: 1, d: 1 / (life * (.4 + Math.random())), s: size * (.55 + Math.random() * .8), n: Math.random() * 99 }); }
  }
  step(dt, t, power) {
    if (!this.p.some((s) => s.l > 0)) { this.mesh.visible = false; return; } this.mesh.visible = true;
    this.p.forEach((s, i) => {
      if (s.off && !(s.l > 0)) return; s.off = !(s.l > 0);
      if (s.l > 0) { s.l -= dt * s.d; const lift = (3.6 * Math.min(1.3, .25 + power)) * Math.exp(-(s.x * s.x + s.z * s.z) / .22) * Math.exp(-Math.max(0, s.y - .9) / 1.1);
        s.vy += dt * (lift - 1.5 - s.vy * .9); s.vx += dt * (3.4 * Math.sin(s.y * 5.1 + t * 3.7 + s.n) - s.vx * 1.5); s.vz += dt * (2.6 * Math.cos(s.y * 4.3 + t * 3.1 + s.n * 2) - s.vz * 1.5);
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < .01) { s.y = .01; s.vy *= -.3; s.vx *= .6; s.vz *= .6; } }
      const on = s.l > 0; this.a.setXYZW(i, s.x || 0, on ? s.y : -99, s.z || 0, s.s || 0); this.b.setXYZW(i, s.vx || 0, s.vy || 0, s.vz || 0, on ? Math.min(1, s.l * 1.3) : 0);
    });
    this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
