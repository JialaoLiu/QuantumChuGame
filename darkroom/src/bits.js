// 溅起的碎屑：雪、血、火星
import * as THREE from 'three';
export class Bits {
  constructor(scene, n = 160, { g = -7, floor = true, size = .045 } = {}) {
    this.N = n; this.g = g; this.floor = floor; this.b = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0; const q = this.geo = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); q.setAttribute('C', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    this.mesh = new THREE.Points(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 700 }, sz: { value: size } }, vertexShader: 'attribute vec4 C; uniform float px,sz; varying vec4 c; void main(){ c=C; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(px*sz*projectionMatrix[1][1]*C.a/(-v.z),1.,18.); }', fragmentShader: 'varying vec4 c; void main(){ float d=1.-smoothstep(.2,.5,length(gl_PointCoord-.5)); gl_FragColor=vec4(c.rgb,d*c.a); }' })); this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  puff(x, y, z, n, c, v, spread = .15) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = Math.random() * v; Object.assign(this.b[this.i++ % this.N], { x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread, z: z + (Math.random() - .5) * spread * 2, vx: Math.cos(a) * s, vy: this.floor ? Math.random() * v : Math.sin(a) * s, vz: Math.sin(a) * s * .6, l: 1, c, s: .5 + Math.random() * .7 }); } }
  step(dt) {
    const P = this.geo.attributes.position, C = this.geo.attributes.C; let live = false;
    for (let i = 0; i < this.N; i++) { const b = this.b[i]; if (b.l <= 0) { if (!b.off) { P.setXYZ(i, 0, -999, 0); b.off = live = true; } continue; } live = true; b.off = false; b.l -= dt * 1.7; b.vy += this.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (this.floor && b.y < .01) { b.y = .01; b.vx = b.vz = b.vy = 0; } P.setXYZ(i, b.x, b.y, b.z); C.setXYZW(i, ...b.c, Math.max(0, b.l) * b.s); }
    if (live) P.needsUpdate = C.needsUpdate = true;
  }
}
