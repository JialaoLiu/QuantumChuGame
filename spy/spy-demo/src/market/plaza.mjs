import * as T from 'three'
import { batch, cart } from './store.mjs'
import { palette } from '../places/kit.mjs'
const hair = [
  0x46213f, 0xbd5620, 0x282837, 0x136778, 0x603c29, 0x973145, 0xf5af38, 0x293762, 0x713ba6, 0xc05388,
  0x38252f, 0xa95826,
]
const cloth = [
  0x305bdf, 0xf04363, 0x219967, 0xffac18, 0x9145d5, 0x1ac5d2, 0xb82c3a, 0xed6a26, 0x415178, 0x93c32b,
  0xdd47bb, 0x138b97,
]
const skin = [
  0xffca96, 0xffb891, 0xd98550, 0xffdfba, 0xf1a678, 0xb76443, 0xffc096, 0xffca9d, 0xc67744, 0xffb785,
  0xffdf9f, 0xdd915d,
]
const theme = {
  id: 'plaza',
  cloth,
  skin,
  hair,
  dress({ B, L, O, D }, p) {
    const k = p.suit
    for (const s of [-1, 1]) {
      if (k % 4 === 0) L(s * 0.32, 1.205, 0.416, 0.14, 0.08, 0.055, 0xff7081)
      if (k % 4 === 1) O(s * 0.177, 1.347, 0.456, 0.326, 0.091, D, 0, s * 0.28)
      if (k % 4 === 3) L(s * 0.51, 1.54, -0.06, 0.48, 0.47, 0.51, hair[k])
      if (k >= 4 && k % 2 === 0) B(s * 0.17, 1.37, 0.45, 0.21, 0.045, 0.067, D, 0, 0, s * 0.23)
    }
    if (k % 4 === 3 || k === 6) {
      L(0, 1.63, -0.13, 1.18, 0.37, 1.09, cloth[k])
      L(0, 1.68, 0.28, 0.97, 0.088, 0.81, cloth[k])
      L(0, 1.82, -0.14, 0.16, 0.09, 0.16, 0xffffff)
    }
    if (k >= 8) B(0, 0.96, 0.58, 0.43, 0.17, 0.13, 0xffcc33, 0, 0, 0.12)
  },
}
const heights = [1, 0.89, 1.12, 0.96, 1.06, 0.92, 0.87, 1.13, 1.04, 0.91, 1.08, 0.95]
const widths = [0.95, 0.89, 1.08, 0.99, 0.91, 1.04, 0.92, 0.93, 1.03, 1.09, 0.9, 0.94]
function square(scene, props) {
  const b = batch(scene), { B, L, C, O, K, label, plant, shade, glow, W } = palette(b, scene)
  const signs = [], houseLights = [], keys = ['market', 'classroom', 'beach', 'zoo', 'bistro', 'wedding']
  // The court itself and its play props keep their original coordinates.
  B(0, -0.32, 0, 100, 0.3, 100, 0x86cc70)
  for (let i = -10; i <= 10; i++) for (let j = -7; j <= 7; j++) {
    const edge = Math.abs(i) > 6 || Math.abs(j) > 4
    B(i, -0.09, j, 0.993, 0.17, 0.993, edge ? ((i + j) % 2 ? 0x85c95f : 0x90d36a) : (i + j) % 2 ? 0xffdfa6 : 0xffe8ba)
  }
  // Low garden fence and modest hedges about one character high; yard stays open.
  for (const s of [-1, 1]) {
    B(s * 7.55, 0.1, 0.6, 0.085, 0.23, 8.1, W)
    for (let j = -3; j <= 4; j++) B(s * 7.55, 0.31, j * 1.05, 0.14, 0.45, 0.14, W)
    for (let j = -3; j <= 4; j++) {
      if (j % 3 === 0) continue
      const h = 0.58 + (j + 3) % 3 * 0.12
      L(s * (8.72 + (j % 2) * 0.18), h * 0.43, j * 1.17, 0.92, h, 0.88, j % 2 ? 0x59aa62 : 0x6fbd58)
    }
    B(s * 7.8, 0.24, -3.8, 1.3, 0.48, 0.52, 0xd9b78e)
    B(s * 7.8, 0.5, -3.8, 1.15, 0.07, 0.46, 0xf3e7c8)
  }
  function tree(x, z, s = 1, pale = false) {
    C(x, 0.62 * s, z, 0.25 * s, 1.24 * s, 0.25 * s, pale ? 0xbcae95 : 0x8e6044)
    L(x, 1.5 * s, z, 1.3 * s, 1.25 * s, 1.2 * s, pale ? 0xacd8b0 : 0x5bae63)
    L(x - 0.34 * s, 1.82 * s, z - 0.06, 0.95 * s, 0.86 * s, 0.9 * s, pale ? 0xbcdfc0 : 0x75c16c)
    L(x + 0.3 * s, 1.9 * s, z - 0.1, 0.8 * s, 0.8 * s, 0.78 * s, pale ? 0xa1d1aa : 0x4d9f5d)
  }
  // Soft, pale layer behind the street: distant flats and tree tops.
  const farWalls = [0xd8dbe8, 0xe6d8cf, 0xd2e1dd, 0xe4d9e5, 0xd9e0ec, 0xe7dfd0]
  for (let i = 0; i < 11; i++) {
    const x = -8.8 + i * 1.78, h = 2.25 + ((i * 7) % 5) * 0.28, c = farWalls[i % farWalls.length]
    B(x, h / 2 + 0.72, -9.6 - (i % 3) * 0.28, 1.42, h, 0.8, c)
    B(x, h + 0.75, -9.59 - (i % 3) * 0.28, 1.53, 0.14, 0.92, c)
    for (let j = -1; j <= 1; j++) for (let k = 0; k < 2; k++) B(x + j * 0.4, 1.28 + k * 0.79, -9.19 - (i % 3) * 0.28, 0.2, 0.28, 0.04, 0xc2d5e4)
  }
  for (let i = 0; i < 8; i++) tree(-9.6 + i * 2.74 + (i % 2) * 0.4, -8.5 - (i % 3) * 0.25, 1.35 + (i % 3) * 0.12, true)
  function windowPane(h, x, y, w, zf, tint = 0xffe4a0) {
    B(x, y, zf + 0.048, w + 0.12, 0.58, 0.06, h.trim)
    B(x, y, zf + 0.078, w, 0.46, 0.04, 0xbfe0e9)
    B(x, y, zf + 0.102, 0.055, 0.46, 0.025, h.trim)
    B(x, y, zf + 0.103, w, 0.06, 0.025, h.trim)
    const m = new T.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0, depthWrite: false })
    const p = new T.Mesh(new T.PlaneGeometry(w, 0.42), m)
    p.position.set(x, y, zf + 0.112); scene.add(p); h.lit.push(m)
  }
  function sign(h, text) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 108
    const g = c.getContext('2d'); g.fillStyle = h.signBg; g.fillRect(0, 0, 384, 108)
    g.strokeStyle = h.signEdge || h.fg; g.lineWidth = 8; g.strokeRect(8, 8, 368, 92)
    g.fillStyle = h.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 68px Noto,sans-serif'
    g.fillText(text, 192, 56, 312)
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4
    const m = new T.Mesh(new T.PlaneGeometry(h.sw, h.sh), new T.MeshBasicMaterial({ map, side: T.DoubleSide, transparent: true }))
    m.position.set(h.x + (h.sx || 0), h.signY, h.z + h.d / 2 + 0.64); scene.add(m); signs.push(m)
  }
  function house(o) {
    const h = Object.assign({ trim: 0xf7efe2, roof: 0xbd675d, d: 1.18, w: 2.0, lit: [], fx: [], title: '' }, o), { x, z, w, d } = h, zf = z + d / 2
    B(x, h.h / 2, z, w, h.h, d, h.wall)
    B(x, 0.14, z, w + 0.07, 0.28, d + 0.07, h.trim)
    B(x, h.h - 0.05, z, w + 0.08, 0.14, d + 0.08, h.trim)
    const zz = zf + 0.045
    B(x + h.dx, 0.73, zz + 0.03, 0.5, 1.3, 0.075, h.trim)
    B(x + h.dx, 0.69, zz + 0.075, 0.37, 1.2, 0.055, h.door)
    B(x + h.dx + 0.1, 0.7, zz + 0.108, 0.055, 0.055, 0.035, 0xf8cd67)
    if (!h.customWindows) { windowPane(h, x - 0.6, 1.18, 0.42, zf); windowPane(h, x + 0.6, 1.18, 0.42, zf) }
    h.top = h.h; h.zf = zf; houseLights.push(h); return h
  }
  // 1 Supermarket: blue-white awning, watermelons and a shopping cart.
  {
    const h = house({ x: -7.05, z: -5.38, w: 2.02, h: 1.85, wall: 0xf3e5d0, trim: 0xfffbef, roof: 0x4f88df, door: 0x447cbf, dx: -0.52, title: '超市', signBg: '#fff1c9', fg: '#25569e', signY: 1.84, sw: 1.38, sh: 0.43, sx: 0.08 })
    B(h.x, 1.95, h.z, 2.12, 0.2, 1.28, h.roof)
    for (let i = 0; i < 8; i++) B(h.x - 0.88 + i * 0.252, 1.61, h.zf + 0.31, 0.252, 0.09, 0.62, i % 2 ? 0xfff9e8 : 0x4d8de5, 0.16)
    for (const s of [-1, 1]) B(h.x + s * 0.98, 1.06, h.zf + 0.42, 0.07, 1.02, 0.07, 0x4d8de5)
    for (const [dx, yy, sz] of [[0.48, 0.24, 0.34], [0.78, 0.24, 0.32], [0.63, 0.5, 0.33], [0.3, 0.21, 0.28]]) { L(h.x + dx, yy, h.zf + 0.43, sz, sz * 1.1, sz * 1.06, 0x4f9f5d); L(h.x + dx, yy, h.zf + 0.43 + sz * 0.38, sz * 0.22, sz * 1.05, sz * 0.35, 0x2d754d) }
    cart(b, h.x - 0.13, 0, h.zf + 0.64)
    sign(h, '超市'); house(h)
  }
  // 2 Classroom: warm orange-red schoolhouse with bell turret and a little blackboard.
  {
    const h = house({ x: -4.25, z: -5.93, w: 1.96, h: 1.92, wall: 0xe5a07a, trim: 0xffefcf, roof: 0xb95542, door: 0x7c493c, dx: 0.04, title: '教室', signBg: '#6b3d2f', fg: '#ffe8b1', signY: 1.64, sw: 1.34, sh: 0.43 })
    B(h.x, 2.0, h.z, 2.1, 0.14, 1.28, 0xb95542); B(h.x, 2.19, h.z, 1.72, 0.16, 1.08, 0xc76650); B(h.x, 2.36, h.z, 1.42, 0.18, 0.88, 0xb95542)
    B(h.x - 0.45, 2.62, h.z - 0.08, 0.46, 0.48, 0.44, 0xfff0d4); B(h.x - 0.45, 2.92, h.z - 0.08, 0.64, 0.17, 0.6, 0x9d4b3d); B(h.x - 0.45, 2.72, h.z + 0.16, 0.14, 0.22, 0.05, 0x8f6032); B(h.x - 0.45, 2.52, h.z + 0.17, 0.19, 0.16, 0.07, 0xf5c744)
    B(h.x + 0.57, 0.58, h.zf + 0.5, 0.56, 0.4, 0.055, 0x274d45); for (const dx of [-0.25, 0.25]) { B(h.x + 0.57 + dx, 0.5, h.zf + 0.48, 0.055, 0.46, 0.055, 0x855337) } B(h.x + 0.57, 0.2, h.zf + 0.5, 0.055, 0.32, 0.055, 0x855337)
    B(h.x + 0.49, 0.63, h.zf + 0.535, 0.24, 0.035, 0.015, 0xf7f3df); B(h.x + 0.62, 0.5, h.zf + 0.535, 0.17, 0.025, 0.015, 0xf7f3df)
    sign(h, '教室'); house(h)
  }
  // 3 Beach surf shack: thatched roof, two leaning boards, life ring and sand.
  {
    const h = house({ x: -1.45, z: -6.52, w: 1.92, h: 1.74, wall: 0xf0d7aa, trim: 0xfff0d1, roof: 0xc99552, door: 0x3e9fa0, dx: 0.36, title: '海滩', signBg: '#fff0c4', fg: '#1e7481', signY: 1.7, sw: 1.32, sh: 0.43, sx: -0.05 })
    K(h.x, 2.08, h.z, 2.56, 0.72, 1.74, 0xe3c27a); B(h.x, 1.77, h.z, 2.28, 0.11, 1.52, 0xd8b66d); B(h.x, 1.92, h.z, 1.9, 0.1, 1.28, 0xe3c27a); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, fx = h.x + 1.25 * Math.cos(a), fz = h.z + 0.84 * Math.sin(a); K(fx, 1.69 - (i % 3) * 0.035, fz, 0.12 + (i % 2) * 0.035, 0.22 + (i % 4) * 0.055, 0.11, i % 3 ? 0xe3c27a : 0xf0d695, Math.PI, 0, (i % 3 - 1) * 0.16) }
    L(h.x - 1.47, 0.015, h.zf + 0.5, 1.95, 0.07, 0.92, 0xf5dfae)
    B(h.x - 0.86, 0.77, h.zf + 0.26, 0.29, 1.28, 0.085, 0xf27761, 0, 0, -0.24); B(h.x - 0.86, 0.78, h.zf + 0.31, 0.09, 1.19, 0.035, 0xffe7c2, 0, 0, -0.24)
    B(h.x + 1.15, 0.76, h.zf + 0.2, 0.29, 1.26, 0.085, 0x3bb6b8, 0, 0, 0.25); B(h.x + 1.15, 0.77, h.zf + 0.25, 0.09, 1.17, 0.035, 0xffefbb, 0, 0, 0.25)
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; L(h.x - 0.3 + 0.25 * Math.cos(a), 1.14 + 0.25 * Math.sin(a), h.zf + 0.2, 0.15, 0.15, 0.15, i % 2 ? 0xffffff : 0xff8a3d) }
    sign(h, '海滩'); house(h)
  }
  // 4 Zoo: low stone wall and arched gateway, with a long spotted giraffe neck rising behind it.
  {
    const h = house({ x: 1.45, z: -6.12, w: 2.08, h: 1.46, wall: 0xc9b9a2, trim: 0xe7dac4, roof: 0xa8947d, door: 0x503c34, dx: 0, title: '动物园', signBg: '#f8e4b0', fg: '#456044', signY: 1.74, sw: 1.42, sh: 0.42, customWindows: true })
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) B(h.x + s * 0.64, 0.2 + k * 0.34, h.zf + 0.08, 0.48 + (k % 2) * 0.07, 0.32, 0.24, k % 2 ? 0xb2a38e : 0xd0c1aa)
    for (let k = 0; k < 9; k++) { const a = Math.PI - k / 8 * Math.PI; B(h.x + 0.55 * Math.cos(a), 1.29 + 0.55 * Math.sin(a), h.zf + 0.1, 0.21, 0.25, 0.27, k % 2 ? 0xc2b39d : 0xd5c6b0, 0, 0, a - Math.PI / 2) }
    B(h.x, 0.57, h.zf + 0.045, 2.02, 0.08, 0.2, 0xb6a790)
    for (let k = -2; k <= 2; k++) { B(h.x + k * 0.48, 1.56, h.z, 0.3, 0.2, 1.22, k % 2 ? 0xc7b8a2 : 0xb7a892); if (k % 2 === 0) L(h.x + k * 0.48, 0.48, h.zf + 0.33, 0.34, 0.32, 0.35, k ? 0x779e60 : 0x88ad6c) }
    const nx = h.x + 0.28, nz = h.z - 0.22; C(nx, 2.2, nz, 0.34, 1.5, 0.34, 0xf0bc5d)
    for (const [dx, dy, dw, dh] of [[-0.08, 1.76, 0.16, 0.17], [0.09, 1.99, 0.15, 0.19], [-0.06, 2.24, 0.17, 0.15], [0.1, 2.46, 0.16, 0.18], [-0.05, 2.67, 0.15, 0.16], [0.04, 2.84, 0.13, 0.13]]) L(nx + dx, dy, nz + 0.152, dw, dh, 0.055, 0xb77d45)
    L(nx + 0.12, 3.04, nz + 0.27, 0.62, 0.46, 0.58, 0xf2c164); L(nx + 0.25, 3.0, nz + 0.5, 0.34, 0.28, 0.32, 0xf6d18d); L(nx + 0.19, 3.09, nz + 0.53, 0.085, 0.09, 0.055, 0x3f2e24)
    for (const dx of [-0.09, 0.1]) { C(nx + 0.06 + dx, 3.29, nz + 0.27, 0.05, 0.23, 0.05, 0x8b5d3e); L(nx + 0.06 + dx, 3.42, nz + 0.27, 0.105, 0.09, 0.105, 0x6e4932) }
    L(nx - 0.17, 3.13, nz + 0.25, 0.2, 0.12, 0.13, 0xe9ad4d); L(nx + 0.33, 3.13, nz + 0.25, 0.2, 0.12, 0.13, 0xe9ad4d)
    sign(h, '动物园'); house(h)
  }
  // 5 Bistro: deep red frontage, warm string lights and a tiny sidewalk table.
  {
    const h = house({ x: 4.25, z: -5.58, w: 2.0, h: 1.92, wall: 0x9f464b, trim: 0xf4dcc0, roof: 0x653b43, door: 0x4d3034, dx: -0.1, title: '西餐厅', signBg: '#402b31', fg: '#ffe1a1', signY: 1.82, sw: 1.36, sh: 0.43 })
    B(h.x, 2.02, h.z, 2.12, 0.22, 1.3, 0x673d44); B(h.x, 1.24, h.zf + 0.16, 1.93, 0.12, 0.36, 0xf3d9aa)
    for (const s of [-1, 1]) { C(h.x + s * 0.96, 1.1, h.zf + 0.17, 0.07, 1.16, 0.07, 0x4e3234) }
    for (let i = 0; i < 11; i++) { const u = i / 10 - 0.5, px = h.x + u * 1.82, py = 1.93 - 0.16 * (1 - 4 * u * u); B(px, py, h.zf + 0.23, 0.035, 0.035, 0.035, 0x4a3835); L(px, py - 0.105, h.zf + 0.25, 0.12, 0.15, 0.12, i % 3 === 0 ? 0xffd263 : 0xffe89b) }
    C(h.x + 0.63, 0.4, h.zf + 0.68, 0.12, 0.74, 0.12, 0x49383a); C(h.x + 0.63, 0.79, h.zf + 0.68, 0.78, 0.095, 0.64, 0xf3e6cf); C(h.x + 0.63, 0.84, h.zf + 0.68, 0.56, 0.035, 0.44, 0x7e3b43); for (const s of [-1, 1]) { B(h.x + 0.63 + s * 0.55, 0.31, h.zf + 0.68, 0.28, 0.08, 0.3, 0x704348); B(h.x + 0.63 + s * 0.55, 0.56, h.zf + 0.57, 0.28, 0.42, 0.07, 0x704348); B(h.x + 0.63 + s * 0.55, 0.16, h.zf + 0.68, 0.055, 0.32, 0.055, 0x382b30) }
    sign(h, '西餐厅'); house(h)
  }
  // 6 Wedding: white flower arch, pink-white blossoms and two balloons.
  {
    const h = house({ x: 7.05, z: -6.02, w: 1.9, h: 1.82, wall: 0xf2e3e4, trim: 0xfffbf3, roof: 0xd8a8b6, door: 0xe4bca9, dx: 0, title: '婚礼', signBg: '#fff3e3', fg: '#a35e73', signY: 2.5, sw: 1.3, sh: 0.42 })
    B(h.x, 1.94, h.z, 2.03, 0.15, 1.28, 0xfaf3e6); B(h.x, 2.12, h.z, 1.68, 0.17, 1.06, 0xf5e8dd); B(h.x, 2.29, h.z, 1.3, 0.17, 0.82, 0xf9f0ea)
    for (const s of [-1, 1]) C(h.x + s * 0.58, 0.93, h.zf + 0.48, 0.105, 1.78, 0.105, 0xfffdf4)
    for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12, px = h.x + 0.68 * Math.cos(a), py = 1.76 + 0.68 * Math.sin(a); L(px, py, h.zf + 0.53, 0.23, 0.23, 0.19, i % 3 === 0 ? 0xffb6c9 : 0xfff7ee); L(px + 0.06, py - 0.04, h.zf + 0.6, 0.09, 0.09, 0.07, i % 2 ? 0xffd7de : 0xffffff) }
    for (const s of [-1, 1]) { L(h.x + s * 0.79, 0.35, h.zf + 0.42, 0.31, 0.36, 0.31, s < 0 ? 0xffd9e0 : 0xe6e9fb); B(h.x + s * 0.79, 0.22, h.zf + 0.42, 0.035, 0.25, 0.035, 0x9b8f91) }
    for (const [dx, dy, col] of [[-0.96, 2.22, 0xf6a7bd], [0.98, 2.35, 0xfff1ea]]) { C(h.x + dx * 0.92, dy - 0.66, h.zf + 0.25, 0.025, 1.22, 0.025, 0xb9a7a7, 0, 0, dx < 0 ? -0.09 : 0.08); L(h.x + dx, dy, h.zf + 0.25, 0.42, 0.5, 0.38, col); K(h.x + dx, dy - 0.25, h.zf + 0.25, 0.09, 0.11, 0.09, col) }
    sign(h, '婚礼'); house(h)
  }
  // Between the houses: slim street lamps, a bench and low flower beds.
  for (const x of [-5.67, -2.83, 2.83, 5.67]) { C(x, 0.66, -4.74, 0.075, 1.32, 0.075, 0x495959); B(x, 1.32, -4.74, 0.28, 0.1, 0.28, 0x516b69); L(x, 1.43, -4.74, 0.26, 0.25, 0.26, 0xffe295) }
  for (const x of [-5.67, 5.67]) { B(x, 0.23, -4.35, 0.92, 0.1, 0.34, 0xe2c59a); B(x, 0.42, -4.48, 0.92, 0.3, 0.075, 0xe2c59a); for (const s of [-1, 1]) B(x + s * 0.35, 0.12, -4.35, 0.075, 0.24, 0.29, 0x665957) }
  for (const x of [-2.83, 0, 2.83]) { B(x, 0.17, -4.65, 1.08, 0.3, 0.43, 0xe8d8c0); B(x, 0.34, -4.65, 1.0, 0.1, 0.34, 0x9c7e68); for (let i = -2; i <= 2; i++) { L(x + i * 0.19, 0.44, -4.65, 0.21, 0.19, 0.2, i % 2 ? 0x5fa567 : 0x76b96c); L(x + i * 0.19 + 0.035, 0.54, -4.65, 0.105, 0.105, 0.1, i % 2 ? 0xffd36a : 0xffa9bd) } }
  for (const [x, z, s] of [[-8.8, -3.3, 1.08], [8.85, -2.7, 1.02], [-9.4, -7.7, 1.22], [9.35, -7.9, 1.26]]) tree(x, z, s)
  // Play props (collision is owned by the server; shapes stay exactly where they were).
  props.forEach(([x, z, w, d], i) => {
    shade(x, z, w * 3.25, d * 3.6)
    if (i < 2) {
      const c = i ? 0x3088bb : 0xe55a45, f = i ? 0x64c9dc : 0xff9273
      B(x, 0.31, z, w * 2, 0.5, d * 2, c); B(x, 1, z - 0.43, w * 2, 0.98, 0.34, c, -0.14)
      for (const s of [-1, 1]) { B(x + s * 0.54, 0.61, z + 0.12, 1.04, 0.27, 0.91, f); B(x + s * 1.18, 0.72, z, 0.31, 0.46, 1.21, c); B(x + s * 0.76, 1, z - 0.041, 0.54, 0.57, 0.21, s > 0 ? 0xffcd42 : W, -0.14, 0, s * 0.24) }
    } else for (let k = 0; k < 3; k++) {
      const u = x + (k === 2 ? (i === 2 ? -0.23 : 0.28) : k * 0.84 - 0.42), v = 0.41 + (k === 2 ? 0.82 : 0)
      B(u, v, z, 0.815, 0.81, 1.17, 0xd79047); B(u, v + 0.34, z, 0.84, 0.14, 1.2, 0xeda85f); B(u, v + 0.25, z, 0.18, 0.34, 1.22, 0xffda91); B(u, v - 0.11, z + 0.593, 0.46, 0.22, 0.02, W); for (let j = -2; j <= 2; j++) B(u + 0.066 * j, v - 0.11, z + 0.61, j % 2 ? 0.025 : 0.046, 0.14, 0.02, 0xd17b40)
    }
  })
  // Small round flower rims around the court; near-camera undergrowth stays low.
  for (let j = 0; j < 44; j++) { const a = j / 44 * Math.PI * 2; B(1.52 * Math.sin(a), 0.014, 1.52 * Math.cos(a), 0.19, 0.012, 0.058, W, 0, a) }
  for (let j = 0; j < 28; j++) { const x = -7.9 + j * 0.59, z = 4.28 + 0.13 * Math.sin(j * 1.7); L(x, 0.17 + 0.04 * Math.sin(j), z, 0.56 + 0.15 * (j % 3), 0.31, 0.46, j % 2 ? 0x64ad68 : 0x7abd6c); if (j % 3 === 0) L(x + 0.08, 0.36, z + 0.08, 0.13, 0.11, 0.13, j % 2 ? 0xffd67c : 0xffb2c7) }
  b.flush()
  return { signs, houses: houseLights.map((h, i) => ({ key: keys[i], lit: h.lit })) }
}

// The portrait viewport sees the park beyond the fence.
function park(scene) {
  const b = batch(scene),
    { B, L, C, shade, plant, duck, W } = palette(b, scene)
  B(0, -0.11, 0, 34, 0.05, 68, 0x91d56b)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const z = s * (8 + i * 1.54),
        x = 5.7 + 1.32 * Math.sin(i * 1.48)
      for (const side of [-1, 1]) {
        const u = side * x
        shade(u, z, 3, 2.3, -0.075)
        L(u, 0.57, z, 2.72, 1.92, 2.68, i % 2 ? 0x54aa56 : 0x7fbf46)
        if (i % 2 === 0) {
          C(u, 1, z, 0.48, 2.1, 0.48, 0x9a5435)
          L(u, 2.15, z, 3.16, 3.1, 3.06, 0x49a955)
          L(u, 3.03, z, 2.61, 2.45, 2.48, 0x72bf46)
        }
        plant(side * (x - 1.27), z, 0.81, -0.06, true)
        B(side * (0.37 * Math.sin(i * 0.93)), -0.038, z, 3.54, 0.07, 1.46, i % 2 ? 0xf9cc8e : 0xfbd69e)
      }
    }
    for (let k = 0; k < 6; k++) {
      const z = s * (10 + k * 1.9)
      plant(s * (2.4 + 0.66 * Math.sin(k)), z, 0.87, -0.07, k % 2 === 0)
    }
  }
  for (const z of [10, -12]) {
    C(0, 0.12, z, 7.52, 0.32, 6.54, 0xffe7af)
    C(0, 0.292, z, 6.92, 0.04, 5.94, 0x50c7df)
    for (let k = 0; k < 3; k++) duck(k * 1.32 - 1.32, 0.31, z + Math.sin(k * 3.8), k === 0 ? 1.28 : 0.84)
    for (let k = 0; k < 11; k++)
      B(2.7 * Math.cos(k * 2.4), 0.32, z + 1.94 * Math.sin(k * 2.4), 0.43, 0.01, 0.08, 0x9eecff)
  }
  b.flush()
}
export function makePlaza(renderer, rig, light, props) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 99)
  light(scene)
  const street = square(scene, props)
  let lastChoice = '', chosenAt = -9
  const actors = rig(scene, theme),
    tools = batch(scene, true),
    identity = new T.Matrix4()
  const star = new T.Shape()
  for (let j = 0; j < 10; j++) {
    const r = j % 2 ? 0.105 : 0.232,
      a = (j * Math.PI) / 5
    star[j ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a))
  }
  const spark = new T.ExtrudeGeometry(star, { depth: 0.045, bevelEnabled: false })
  const pent = new T.CylinderGeometry(0.124, 0.124, 0.03, 5)
  const football = new T.Group()
  scene.add(football)
  football.add(
    new T.Mesh(new T.SphereGeometry(0.385, 24, 16), new T.MeshLambertMaterial({ color: 0xffffff })),
  )
  const normals = new T.IcosahedronGeometry(1).attributes.position,
    seen = new Set()
  for (let j = 0; j < normals.count; j++) {
    const dir = new T.Vector3().fromBufferAttribute(normals, j)
    if (seen.has(dir.toArray().join())) continue
    seen.add(dir.toArray().join())
    const m = new T.Mesh(pent, new T.MeshLambertMaterial({ color: 0x17264a }))
    m.position.copy(dir).multiplyScalar(0.374)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir)
    football.add(m)
  }
  return {
    renderer,
    draw(frame, labels, time, view = {}) {
      const aspect = innerWidth / innerHeight, span = Math.max(13.2, 8.2 / aspect)
      cam.left = -(cam.right = (span * aspect) / 2)
      cam.bottom = -(cam.top = span / 2)
      const sx = view.shift?.x || 0, sy = view.shift?.y || 0
      cam.position.set(sx, 18.4, 21.35 + sy)
      cam.lookAt(sx, 0.3, sy - 1.65)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      const choice = street.houses.some((h) => h.key === view.choice) ? view.choice : ''
      if (choice !== lastChoice) { if (choice) chosenAt = time; lastChoice = choice }
      const age = Math.max(0, time - chosenAt)
      for (const h of street.houses) {
        const on = h.key === choice
        for (const m of h.lit) m.opacity = on ? 0.78 + 0.12 * Math.sin(time * 5.2) : 0
      }
      street.signs.forEach((m, i) => { m.rotation.z = street.houses[i].key === choice ? 0.13 * Math.sin(age * 11) * Math.exp(-age * 2.8) : 0 })
      const [x, z, roll] = frame.ball
      football.position.set(x, 0.4, z)
      football.rotation.set(roll, 0.4, roll * 0.38)
      tools.base(identity)
      tools.shade(x, z, 1.22, 1)
      actors.clear()
      const tags = frame.actors.map(([x, z, yaw, ph, swing, dizzy, impact, mv], i) => {
        const k = labels[i][1],
          height = heights[k]
        actors.draw(
          {
            x,
            z,
            yaw: yaw + (dizzy * 4 * Math.PI) / 1.12,
            ph,
            mv,
            swing,
            impact,
            dizzy,
            plaza: true,
            token: i,
            suit: k,
            hair: k % 3,
            eye: 0,
            pitch: 0,
            width: widths[k],
            height,
          },
          time,
          tools,
        )
        tools.base(identity)
        if (dizzy)
          for (let j = 0; j < 4; j++) {
            const a = dizzy * 7 + (j * Math.PI) / 2
            tools.add(
              spark,
              x + 0.71 * Math.sin(a),
              2.09 * height + 0.12 * Math.cos(a * 2),
              z + 0.55 * Math.cos(a),
              1,
              1,
              1,
              0xffba00,
              -0.6,
              0,
              a,
            )
          }
        const pos = new T.Vector3(x, (dizzy ? 2.54 : 1.91) * height, z).project(cam)
        return [((1 + pos.x) * innerWidth) / 2, ((1 - pos.y) * innerHeight) / 2]
      })
      for (const [x, z, start] of frame.clouds) {
        const t = frame.t - start
        if (t < 0) continue
        for (let j = 0; j < 9; j++) {
          const r = Math.sin(t * 2.53) * (0.35 + 0.15 * Math.cos(j))
          tools.ball(
            x + 0.71 * Math.sin(j * 4),
            0.42 + t + 0.21 * Math.cos(j),
            z + 0.64 * Math.cos(j * 4),
            r,
            r,
            r,
            j % 2 ? 0x99d230 : 0xb6ea58,
          )
        }
      }
      actors.flush()
      tools.flush()
      renderer.setClearColor(0x95d76d)
      renderer.clear()
      renderer.render(scene, cam)
      return tags
    },
  }
}