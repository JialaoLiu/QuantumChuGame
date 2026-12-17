// 低多边形雕刻积木：把面片堆成顶点着色的非索引几何体，平面着色，不用贴图也成造型。
import * as THREE from '../vendor/three.module.min.js';

const TAU = Math.PI * 2, { sin, cos, sqrt } = Math;
const colCache = new Map();
function rgb(hex) {
  let v = colCache.get(hex);
  if (!v) { const c = new THREE.Color('#' + hex.replace('#', '')); v = [c.r, c.g, c.b]; colCache.set(hex, v); }
  return v;
}

export class Sculpt {
  constructor() {
    this.faces = [];        // [part, hex, a, b, c]
    this.part = 'body';
    this.xf = null;         // 当前局部坐标系
  }
  /** 在变换后的坐标系里作画，画完恢复 */
  in(xf, fn) { const old = this.xf; this.xf = old ? (p => old(xf(p))) : xf; fn(); this.xf = old; return this; }
  at(x, y, z, fn, ry = 0, rz = 0, rx = 0, s = 1) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), cx = Math.cos(rx), sx = Math.sin(rx);
    return this.in(([px, py, pz]) => {
      let X = px * s, Y = py * s, Z = pz * s;
      // X 轴
      let y1 = Y * cx - Z * sx, z1 = Y * sx + Z * cx, x1 = X;
      // Z 轴
      let x2 = x1 * cz - y1 * sz, y2 = x1 * sz + y1 * cz, z2 = z1;
      // Y 轴
      return [x + x2 * cy + z2 * sy, y + y2, z - x2 * sy + z2 * cy];
    }, fn);
  }
  _p(p) { return this.xf ? this.xf(p) : p; }
  tri(a, b, c, col) { this.faces.push([this.part, col, this._p(a), this._p(b), this._p(c)]); }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  /** rows: [y, rx, rz=rx, x=0, z=0]；首尾加小封顶 */
  rings(rows, col, n = 16, phase = 0.5, cap = true) {
    const loops = rows.map(([y, r, d = r, x = 0, z = 0]) => Array.from({ length: n }, (_, j) => {
      const a = (j + phase) * TAU / n; return [x + r * sin(a), y, z + d * cos(a)];
    }));
    for (let k = 1; k < rows.length; k++) for (let j = 0; j < n; j++) {
      const h = (j + 1) % n; this.quad(loops[k - 1][j], loops[k - 1][h], loops[k][h], loops[k][j], col);
    }
    if (cap) for (const [loop, flip] of [[loops[0], true], [loops.at(-1), false]]) {
      const c = loop.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n], [0, 0, 0]);
      for (let j = 0; j < n; j++) { const h = (j + 1) % n; flip ? this.tri(c, loop[h], loop[j], col) : this.tri(c, loop[j], loop[h], col); }
    }
    return this;
  }
  /** 椭球：x/y/z 中心，a 横半径，b 纵半径，c 前后半径 */
  oval(x, y, z, a, b, c, col, n = 10, l = 6) {
    return this.rings(Array.from({ length: l + 1 }, (_, k) => { const t = (k / l - 0.5) * Math.PI; return [y + b * sin(t), a * cos(t) + 1e-4, c * cos(t) + 1e-4, x, z]; }), col, n);
  }
  plate(points, col, depth = 0.018) {
    const back = points.map(([x, y, z]) => [x, y, z - depth]);
    for (let j = 1; j < points.length - 1; j++) this.tri(points[0], points[j], points[j + 1], col);
    for (let j = 0; j < points.length; j++) { const k = (j + 1) % points.length; this.quad(points[j], points[k], back[k], back[j], col); }
    return this;
  }
  /** 正面矩形（z 面），可绕 z 轴转 */
  rect(x, y, z, w, h, col, d = 0.018, rz = 0) {
    const c = cos(rz), s = sin(rz), pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c, z]);
    return this.plate(pts, col, d);
  }
  disk(x, y, z, r, col, n = 12, sy = 1, ry = 0) {
    const pts = Array.from({ length: n }, (_, k) => { const px = r * cos(k * TAU / n), py = r * sy * sin(k * TAU / n); return [x + px * cos(ry), y + py, z - px * sin(ry)]; });
    return this.plate(pts, col, 0.012);
  }
  /** 圆台/圆柱：从 a 到 b */
  stem(a, b, ra, rb, col, n = 10) {
    const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], len = Math.hypot(X, Y, Z);
    if (len < 1e-6) return this;
    const ang = Math.atan2(X, Y), pitch = Math.asin(Z / len), old = this.xf;
    this.xf = (p) => { let h = p[1] * cos(pitch) - p[2] * sin(pitch); const q = [a[0] + cos(ang) * p[0] + sin(ang) * h, a[1] - sin(ang) * p[0] + cos(ang) * h, a[2] + p[1] * sin(pitch) + p[2] * cos(pitch)]; return old ? old(q) : q; };
    this.rings([[0, Math.max(ra, 1e-4)], [len, Math.max(rb, 1e-4)]], col, n);
    this.xf = old; return this;
  }
  /** 折线管 */
  tube(points, radii, col, n = 8) {
    for (let i = 1; i < points.length; i++) this.stem(points[i - 1], points[i], radii[i - 1], radii[i], col, n);
    return this;
  }
  /** 任意朝向量，z 前后方向可调 */
  box(x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) {
    const cy = cos(ry), sy = sin(ry), cx = cos(rx), sx = sin(rx), cz = cos(rz), sz = sin(rz);
    const P = ([u, v, ww]) => {
      let Y = v * cx - ww * sx, Z = v * sx + ww * cx, X = u;
      let X2 = X * cz - Y * sz, Y2 = X * sz + Y * cz;
      return [x + X2 * cy + Z * sy, y + Y2, z - X2 * sy + Z * cy];
    };
    const c = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([a, b, e]) => P([a * w / 2, b * h / 2, e * d / 2]));
    const F = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
    for (const [a, b, e, f] of F) this.quad(c[a], c[b], c[e], c[f], col);
    return this;
  }
  /** 把部分标签的顶点交给别处（用于独立零件） */
  take(part) { return this.faces.filter(f => f[0] === part); }
}
export function geometryFromFaces(faces) {
  const pos = new Float32Array(faces.length * 9), col = new Float32Array(faces.length * 9);
  faces.forEach((f, i) => {
    const [R, G, B] = rgb(f[0]); const o = i * 9;
    for (let k = 0; k < 3; k++) { const p = f[1 + k]; pos[o + k * 3] = p[0]; pos[o + k * 3 + 1] = p[1]; pos[o + k * 3 + 2] = p[2]; col[o + k * 3] = R; col[o + k * 3 + 1] = G; col[o + k * 3 + 2] = B; }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  return geo;
}
