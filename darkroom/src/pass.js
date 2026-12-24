import * as THREE from 'three';
import { QUAD_VS } from './glsl.js';

const cam = new THREE.Camera();
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

// 一连串全屏小步骤放进同一次渲染里直接画，省掉每一步都走整套场景流程。画完把深度开关复位，不然下一步清不掉影子
const host = new THREE.Scene(); let live = 0;
export function together(r, fn) { const auto = r.autoClear; host.onAfterRender = () => { r.autoClear = auto; live++; try { fn(); } finally { live--; const b = r.state.buffers; b.depth.setTest(true); b.depth.setMask(true); b.color.setMask(true); } }; r.autoClear = false; try { r.render(host, cam); } finally { r.autoClear = auto; } }
export class Pass {
  constructor(fs, uniforms = {}, opts = {}) {
    this.u = {};
    for (const k in uniforms) this.u[k] = { value: uniforms[k] };
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: QUAD_VS,
      fragmentShader: 'precision highp float; precision highp sampler2D; in vec2 uv; out vec4 o;\n' + fs,
      uniforms: this.u, depthTest: false, depthWrite: false, ...opts,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.mesh);
  }
  run(r, target, u) {
    for (const k in u) this.u[k].value = u[k];
    r.setRenderTarget(target);
    if (!live || !this.ready) { r.render(this.scene, cam); this.ready = true; return; } // 第一次走完整流程，把着色程序备好
    if (r.autoClear) r.clear(true, false, false); this.mat.uniformsNeedUpdate = true; r.renderBufferDirect(cam, this.scene, geo, this.mat, this.mesh, null);
  }
}

export function target(w, h, format = THREE.RGBAFormat, o = {}) {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType, format, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false, resolveDepthBuffer: false, generateMipmaps: false, ...o,
  });
}

export class Pair {
  constructor(...a) { this.read = target(...a); this.write = target(...a); }
  swap() { const t = this.read; this.read = this.write; this.write = t; }
}
