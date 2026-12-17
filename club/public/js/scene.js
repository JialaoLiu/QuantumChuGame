// 掀盖俱乐部 · 三维夜店场景：圆桌、布景、十位演员和全部小动作
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, geometryFromFaces } from './sculpt.js';
import { makeCharacter, setPose, chalkMaterial, LOOKS } from './people.js';
import { makeOctopus, makeGoose } from './extras.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, cos: c, min, max, abs, floor, sqrt, exp } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  out: t => 1 - (1 - t) ** 3,
  in: t => t * t * t,
  inOut: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => { const k = 1.70158; return 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2; },
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; },
  spring: t => t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(11 * t),
};
/** 带预备、过头和回弹的通用分段曲线：0→1，内部可乘负值回弹 */
const antic = (t, base, amount, dur = .2) => { // 预备反方向
  if (t < dur) return -amount * sin(t / dur * PI) * .8; return 0;
};
function pop(t, dur, back = 1.2) { // 0..1 带回弹
  const u = clamp(t / dur); if (u <= 0) return 0;
  // 先冲到 1+过头，再回弹
  if (u < .62) return (1 + .22 * back) * ease.out(u / .62);
  if (u < .82) return lerp(1 + .22 * back, 1 - .07 * back, ease.inOut((u - .62) / .2));
  return lerp(1 - .07 * back, 1, ease.inOut((u - .82) / .18));
}
function key(t, dur) { return clamp((t) / dur); }

const COLOR = { cloth: 0x1f7a5c, wood: 0x7a4a2a, wine: 0x7b1e3a, teal: 0x12343b, brass: 0xf2b632, cream: 0xfff4dc, pink: 0xff4f8b, warm: 0xffd9a0, slipper: 0xe5484d };
const TEX = new Map();
function canvasTex(key, w, h, draw) {
  if (TEX.has(key)) return TEX.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.set(key, t); return t;
}
function upper(s) { return String(s).toUpperCase(); }

export const TABLE_Y = 1.2;
const CAM = { pos: new THREE.Vector3(0, 13.0, 16.2), at: new THREE.Vector3(0, 1.25, -.85), fov: 25.5 };
export function layoutSeats(n) {
  const out = [];
  const rx = n === 2 ? 3.6 : n === 3 ? 3.9 : n === 4 ? 4.05 : n === 5 ? 4.2 : 4.3, rz = n === 2 ? 2.05 : n === 3 ? 2.72 : n === 4 ? 2.98 : 3.15;
  if (n === 2) { for (const [k, phi] of [[0, -.72], [1, .72]]) out.push({ k, phi, x: rx * sin(phi), z: rz * cos(phi) }); return out; }
  const base = n % 2 === 1 ? 0 : -PI / n;
  for (let k = 0; k < n; k++) { const phi = base - k * TAU / n; out.push({ k, phi, x: rx * sin(phi), z: rz * cos(phi) }); }
  return out;
}
function faceCamYaw(x, z) { const dx = CAM.pos.x - x, dz = CAM.pos.z - z; return Math.atan2(dx, dz) * .86 + Math.atan2(-x, dz) * .14; }

export class ClubScene {
  constructor(canvas, opts = {}) {
    this.canvas = canvas; this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: !!opts.preserve });
    this.renderer.setPixelRatio(min(window.devicePixelRatio || 1, 2)); this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.NoToneMapping;
    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0d232a');
    this.camera = new THREE.PerspectiveCamera(CAM.fov, 2, .1, 80); this.camera.position.copy(CAM.pos); this.camera.lookAt(CAM.at);
    this.clock = 0; this.running = false; this.state = null; this.actors = new Map(); this.figCache = new Map();
    this.fx = []; this.anims = []; this.timeFrozen = opts.freeze || null;
    this.emote = null; this.emoteNextAt = 0; this.wasWaiting = false; this.emoteLog = []; this._rngState = 0x51f15e; this.emoteParticles = []; this.emoteNextSpawn = {}; this._emoteHandKey = null;
    this.buildLights(); this.buildRoom(); this.buildTable(); this.buildPools(); this.buildGoose(); this.buildMothPool(); this.buildSmokePool(); this.buildFallingChips(); this.buildEmotePools();
    this.resize();
  }
  resize(w, h, dpr) {
    const W = w || this.canvas.clientWidth || window.innerWidth, H = h || this.canvas.clientHeight || window.innerHeight;
    if (!W || !H) return;
    this.renderer.setPixelRatio(min(dpr || window.devicePixelRatio || 1, 2)); this.renderer.setSize(W, H, false);
    this.W = W; this.H = H; this.camera.aspect = W / H;
    // 窄屏略放宽视野，避免两侧角色被切
    this.camera.fov = CAM.fov * (W / H < 1.9 ? 1.02 : 1); this.camera.updateProjectionMatrix();
  }
  buildLights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xffe9d2, 0x3a2240, 1.2));
    const warm = new THREE.DirectionalLight(0xffe0b0, 1.85); warm.position.set(1.8, 8, 6.5); s.add(warm);
    const front = new THREE.DirectionalLight(0xfff0df, .46); front.position.set(-2, 4, 12); s.add(front);
    const cool = new THREE.DirectionalLight(0x6fc7d6, .16); cool.position.set(-7, 4, 2); s.add(cool);
    const lens = new THREE.SpotLight(0xffc878, 42, 20, .72, .8, 1.6); lens.position.set(-.6, 6.6, 1.6); lens.target.position.set(0, .7, .1); s.add(lens); s.add(lens.target);
    const pink = new THREE.PointLight(0xff4f8b, 12, 14, 1.6); pink.position.set(0, 4.4, -6.4); s.add(pink);
    const teal = new THREE.PointLight(0x2ad4c4, 5, 12, 1.8); teal.position.set(5.8, 3.2, -5.4); s.add(teal);
    const rimP = new THREE.DirectionalLight(0xff5c98, .5); rimP.position.set(-4, 5, -9); rimP.target.position.set(0, 1, 0); s.add(rimP); s.add(rimP.target);
  }
  buildTable() {
    const g = new THREE.Group(); this.scene.add(g); this.table = g; g.scale.set(1.06, 1, 1.06);
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(2.44, 2.5, .2, 8), new THREE.MeshLambertMaterial({ color: COLOR.cloth, flatShading: true })); cloth.position.y = TABLE_Y - .1; cloth.rotation.y = PI / 8; g.add(cloth);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.67, 2.59, .26, 8), new THREE.MeshLambertMaterial({ color: COLOR.wood, flatShading: true })); rim.position.y = TABLE_Y - .175; rim.rotation.y = PI / 8; g.add(rim);
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.3, .34, 8), new THREE.MeshLambertMaterial({ color: 0x4b2a1a, flatShading: true })); apron.position.y = TABLE_Y - .43; apron.rotation.y = PI / 8; g.add(apron);
    const pedestal = new THREE.Group(); g.add(pedestal);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(.86, 1.15, 1.1, 8), new THREE.MeshLambertMaterial({ color: 0x5c3320, flatShading: true })); col.position.y = .6; pedestal.add(col);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.62, .22, 8), new THREE.MeshLambertMaterial({ color: 0x45241b, flatShading: true })); foot.position.y = .11; pedestal.add(foot);
    // 桌布金线边 + 木边黄铜钉
    const line = new THREE.Mesh(new THREE.RingGeometry(2.19, 2.255, 8, 1), new THREE.MeshLambertMaterial({ color: 0x2f9d77, side: THREE.DoubleSide, flatShading: true })); line.rotation.x = -PI / 2; line.rotation.z = PI / 8; line.position.y = TABLE_Y + .006; g.add(line);
    const line2 = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.335, 8, 1), new THREE.MeshLambertMaterial({ color: 0xe0b24a, side: THREE.DoubleSide })); line2.rotation.x = -PI / 2; line2.rotation.z = PI / 8; line2.position.y = TABLE_Y + .008; g.add(line2);
    const stud = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 8, 6), new THREE.MeshLambertMaterial({ color: COLOR.brass, flatShading: true }), 8); const m4 = new THREE.Matrix4();
    for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4; m4.makeTranslation(2.66 * sin(a), TABLE_Y - .11, 2.66 * cos(a)); stud.setMatrixAt(i, m4); } g.add(stud);
    // 桌中央的俱乐部徽章
    const badgeTex = canvasTex('badge', 512, 512, (x, w, h) => {
      x.clearRect(0, 0, w, h); x.translate(256, 256);
      x.fillStyle = '#155f48'; x.beginPath(); x.arc(0, 0, 244, 0, TAU); x.fill();
      x.strokeStyle = '#e0b24a'; x.lineWidth = 14; x.beginPath(); x.arc(0, 0, 224, 0, TAU); x.stroke();
      x.strokeStyle = '#2f9d77'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 198, 0, TAU); x.stroke();
      x.fillStyle = '#f2b632'; // 一只掀开盖的圆脑袋
      x.beginPath(); x.arc(0, -20, 82, 0, TAU); x.fill(); x.fillStyle = '#1b1424'; x.beginPath(); x.ellipse(0, -30, 96, 62, 0, 0, TAU); x.fill();
      x.fillStyle = '#f2b632'; x.beginPath(); x.arc(0, -100, 82, PI, TAU); x.fill(); x.fillStyle = '#1b1424'; x.beginPath(); x.ellipse(0, -10, 78, 50, 0, 0, TAU); x.fill();
      x.fillStyle = '#ff7096'; x.beginPath(); x.arc(0, -6, 44, 0, TAU); x.fill(); x.fillStyle = '#ffd45a'; x.beginPath(); x.arc(-34, -125, 15, 0, TAU); x.arc(28, -138, 15, 0, TAU); x.fill();
      x.fillStyle = '#e0b24a'; x.font = '54px Noto, sans-serif'; x.textAlign = 'center'; x.fillText('掀 盖 俱 乐 部', 0, 158); x.font = '28px Noto, sans-serif'; x.fillStyle = '#8fd8bb'; x.fillText('· 深 夜 营 业 ·', 0, 198);
    });
    const badge = new THREE.Mesh(new THREE.CircleGeometry(.95, 32), new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })); badge.rotation.x = -PI / 2; badge.position.set(0, TABLE_Y + .012, -.05); g.add(badge);
    // 桌上的小灯：暖光来自低垂的吊灯
    this.lampGroup = new THREE.Group(); this.lampGroup.position.set(-4.9, 5.15, -1.4); this.scene.add(this.lampGroup);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3.2, 6), new THREE.MeshLambertMaterial({ color: 0x18161c })); cord.position.y = 2.15; this.lampGroup.add(cord);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(.28, 1.02, .72, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xf0a33c, emissive: 0x69320d, side: THREE.DoubleSide, flatShading: true })); shade.position.y = .46; this.lampGroup.add(shade);
    const rimL = new THREE.Mesh(new THREE.TorusGeometry(1.02, .045, 6, 16), new THREE.MeshLambertMaterial({ color: 0xffd45a, flatShading: true })); rimL.rotation.x = PI / 2; rimL.position.y = .1; this.lampGroup.add(rimL);
    const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(.25, 1), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); bulb.position.y = .18; this.lampGroup.add(bulb);
  }
  buildRoom() {
    const s = this.scene; const R = new Sculpt();
    // 地板与酒红圆毯
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshLambertMaterial({ color: 0x1b3b40 })); floor.rotation.x = -PI / 2; floor.position.set(0, 0, 1); s.add(floor);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(4.75, 56), new THREE.MeshLambertMaterial({ color: 0x4c1730 })); rug.rotation.x = -PI / 2; rug.position.y = .006; s.add(rug);
    for (const [r0, r1, col] of [[4.36, 4.52, 0xb78a3a], [3.2, 3.27, 0x7c2d52], [0.58, 4.36, null]]) if (col != null) { const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 56), new THREE.MeshLambertMaterial({ color: col })); ring.rotation.x = -PI / 2; ring.position.y = .012; s.add(ring); }
    // 后墙：下半深青护墙板，上半酒红
    const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshLambertMaterial({ color: 0x6a1a35 })); back.position.set(0, 4.2, -9.05); s.add(back);
    const dado = new THREE.Mesh(new THREE.BoxGeometry(30, 1.6, .16), new THREE.MeshLambertMaterial({ color: 0x153b42 })); dado.position.set(0, .8, -8.94); s.add(dado);
    R.box(0, 1.63, -8.86, 30, .11, .14, 'b1833b'); R.box(0, 1.52, -8.85, 30, .045, .13, '7a5424');
    for (let x = -12; x <= 12; x += 2) { R.box(x, .78, -8.83, .09, 1.32, .07, '1f5158'); R.box(x, .78, -8.79, .28, .11, .06, '2a6464'); }
    // 两侧暗色墙，把视线收拢到桌子
    for (const sd of [-1, 1]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(.5, 11, 22), new THREE.MeshLambertMaterial({ color: 0x371326 })); wall.position.set(sd * 11.2, 4, -1); wall.rotation.y = -sd * .42; s.add(wall); }
    // 掉皮的天鹅绒帘
    for (let j = 0, x = -10.6; x < 10.7; x += .62, j++) {
      const bottom = .28 + .2 * sin(j * 1.37) + .1 * sin(j * .51), top = 7.0 + .12 * sin(j * .82), h = top - bottom, cy = (top + bottom) / 2;
      const zb = -8.78 + .05 * sin(j * 1.9);
      const cols = ['641630', '7b1e3a', '56112a', '862545', '6c1a36'];
      R.box(x, cy, zb - .06, .65, h, .2, cols[j % cols.length]);
      R.stem([x, top - .05, zb + .08], [x, bottom + .12, zb + .1], .21, .29, cols[(j + 1) % cols.length], 8);
    }
    // 顶部帷幔的波浪
    for (let j = 0; j < 13; j++) { const x = -9.2 + j * 1.54; R.oval(x, 6.7 + .06 * sin(j), -8.31, .92, .34, .28, j % 2 ? '761e3b' : '651631', 10, 4); R.stem([x - .55, 6.45, -8.12], [x, 6.15, -8.13], .05, .06, 'd6a84a', 6); R.stem([x, 6.15, -8.13], [x + .55, 6.45, -8.12], .06, .05, 'd6a84a', 6); }
    // 掉皮的三处：外层绒面撕开，露出旧衬布和霉斑
    const tears = [[-3.1, 5.45, 0.72, 'd8b79c'], [3.0, 5.8, .58, 'c9a48a'], [7.3, 4.6, .8, 'd8b79c'], [-8.1, 4.4, .55, 'c9a48a'], [-.7, 4.35, .38, 'c9a48a']];
    for (const [tx, ty, r, col] of tears) {
      const pts = []; const n = 11; for (let k = 0; k < n; k++) { const a = k / n * TAU, rr = r * (.62 + .38 * ((k * 7) % 5) / 4); pts.push([tx + cos(a) * rr * 1.2, ty + sin(a) * rr * .72]); }
      R.plate(pts.map(([x, y]) => [x, y, -8.195 + .01 * sin(x)]), col, .04);
      R.plate([[-r * .34, .09], [r * .1, r * .13], [r * .22, -.1], [-r * .1, -.23], [-r * .06, -.04]].map(([x, y]) => [tx + x, ty + y, -8.155]), '7e1d3a', .025);
      R.oval(tx + r * .2, ty - r * .16, -8.16, r * .2, r * .13, .03, '6e8f7f', 7, 3); R.oval(tx - r * .22, ty + r * .1, -8.16, r * .12, r * .09, .03, '6e8f7f', 7, 3);
    }
    // 超市冷库铁门（左后）
    const dx = -5.55, dz = -8.52;
    R.box(dx, 1.95, dz, 2.5, 3.8, .3, '31505a'); R.box(dx, 1.95, dz + .14, 2.18, 3.5, .22, '71919a');
    R.box(dx, 2.62, dz + .265, 1.84, 1.28, .06, '88a7ad'); R.box(dx, 1.12, dz + .265, 1.84, 1.02, .06, '63858d');
    for (const [bx, by] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) R.box(dx + bx * .95, 1.95 + by * 1.63, dz + .29, .09, .09, .06, 'c0ced2');
    for (let k = -3; k <= 3; k++) { R.oval(dx + k * .3, 3.48, dz + .3, .055, .055, .035, 'c0ced2', 7, 3); R.oval(dx + k * .3, .42, dz + .3, .055, .055, .035, 'c0ced2', 7, 3); }
    for (const yy of [1.35, 2.95]) { R.box(dx - 1.13, yy, dz + .24, .18, .42, .16, '24373d'); R.oval(dx - 1.13, yy, dz + .33, .07, .07, .04, '9bb0b6', 8, 3); }
    R.box(dx + .78, 1.85, dz + .32, .19, .68, .1, '26363d'); R.box(dx + .68, 1.86, dz + .41, .38, .13, .14, '42535a'); R.box(dx + .5, 1.86, dz + .47, .16, .1, .06, 'aebcc0');
    R.box(dx, 3.66, dz + .29, 1.15, .28, .08, '16353f'); for (const bx of [-.38, 0, .38]) R.box(dx + bx, 3.66, dz + .335, .24, .06, .03, '86c6db');
    // 冷气从门缝漏出来
    for (let k = 0; k < 5; k++) { const fx = dx - 1.0 + k * .5; R.oval(fx, .07, dz + .55 + .12 * sin(k * 2), .32, .07 + .03 * (k % 2), .26, '9adce6', 9, 3); }
    // 购物车吧台（右后）
    const cx = 5.55, cz = -7.25;
    const cw = ['a9c0ca', '8ea8b3', 'bfd3da'];
    const cp = (y, u, v) => { const f = (y - .8) / .72; const w = .93 + .21 * f, d = .36 + .15 * f; return [cx + u * w, y, cz + v * d]; };
    for (const y of [.82, .96, 1.1, 1.24, 1.38, 1.5]) { for (const v of [-1, 1]) R.stem(cp(y, -1, v), cp(y, 1, v), .022, .022, cw[(y * 10 | 0) % 3], 6); for (const u of [-1, 1]) R.stem(cp(y, u, -1), cp(y, u, 1), .022, .022, cw[(y * 10 | 0) % 3], 6); }
    for (let k = -5; k <= 5; k++) { const u = k / 5.5; R.stem(cp(.82, u, -1), cp(1.5, u, -1), .022, .022, cw[(k + 9) % 3], 6); R.stem(cp(.82, u, 1), cp(1.5, u, 1), .022, .022, cw[(k + 9) % 3], 6); }
    for (let k = -2; k <= 2; k++) { const v = k / 2.2; R.stem(cp(.82, -1, v), cp(1.5, -1, v), .022, .022, cw[(k + 7) % 3], 6); R.stem(cp(.82, 1, v), cp(1.5, 1, v), .022, .022, cw[(k + 7) % 3], 6); }
    for (const u of [-1, -.5, 0, .5, 1]) for (const v of [-1, 0, 1]) R.stem(cp(.82, u, v), cp(.82, u, 0), .022, .022, cw[(Math.abs(u * 10 | 0) + 1) % 3], 6);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px = cx + u * 1.02, pz = cz + v * .45;
      R.stem([px, .82, pz], [px, .16, pz], .045, .045, '8fa8b3', 7);
      R.stem([px - .07, .13, pz], [px + .07, .13, pz], .115, .115, '222b33', 10); R.stem([px + .071, .13, pz], [px + .085, .13, pz], .06, .06, 'a4b5bc', 8);
      R.oval(cx + u * 1.01, 1.5, cz + v * .42, .1, .1, .1, 'e5484d', 8, 4);
    }
    // 红色把手
    R.stem([cx - .9, 1.48, cz + .2], [cx - 1.22, 1.6, cz + .28], .045, .045, 'b9ccd4', 7); R.stem([cx - 1.48, 1.56, cz + .22], [cx - 1.04, 1.66, cz + .38], .075, .075, 'e5484d', 9);
    R.stem([cx - .75, .38, cz + .58], [cx + .75, .38, cz + .58], .04, .04, 'd9a441', 8); for (const u of [-.65, .65]) R.stem([cx + u, .38, cz + .58], [cx + u, .81, cz + .48], .035, .035, 'b98a3a', 7);
    // 木板吧台面
    R.box(cx, 1.6, cz + .02, 2.85, .15, 1.18, '6f4025'); R.box(cx, 1.686, cz + .02, 2.76, .045, 1.1, '996036');
    for (let k = -3; k <= 3; k++) R.box(cx + k * .39, 1.712, cz + .02, .025, .012, 1.1, '7b4a29');
    // 酒瓶与调酒器
    const bottles = [[4.56, 2.17, -7.36, '2e8f62', .135], [4.86, 2.26, -7.06, 'd1892a', .125], [5.25, 2.18, -7.45, '3f95c4', .14], [5.62, 2.31, -7.22, 'b52f4d', .14], [6.02, 2.22, -7.42, '5db16b', .125], [6.38, 2.19, -7.1, 'e7b13c', .13], [6.68, 2.14, -7.38, '8d5ac2', .12]];
    for (const [bx, by, bz, col, r] of bottles) { R.rings([[1.71, r * .8, r * .8, bx, bz], [1.76, r, r, bx, bz], [by - .14, r, r, bx, bz], [by - .07, r * .42, r * .42, bx, bz], [by, r * .4, r * .4, bx, bz]], col, 10); R.rings([[by - .012, r * .46, r * .46, bx, bz], [by + .03, r * .44, r * .44, bx, bz]], 'ffd45a', 10); R.box(bx, (1.88 + by - .03) / 2, bz, r * 1.9, .2, r * .3, 'fff4dc'); }
    R.rings([[1.71, .14, .14, 5.8, -6.96], [1.78, .2, .2, 5.8, -6.96], [1.9, .12, .12, 5.8, -6.96], [2.02, .07, .07, 5.8, -6.96], [2.12, .1, .1, 5.8, -6.96], [2.15, .03, .03, 5.8, -6.96]], 'c7d2db', 10);
    R.stem([5.18, 1.71, -6.92], [5.18, 1.88, -6.92], .035, .035, 'd9e4ec', 7); R.rings([[1.88, .055, .055, 5.18, -6.92], [1.98, .24, .24, 5.18, -6.92]], 'ff8fb0', 10);
    // 墙上的“历任欠债王”相框
    const portraits = [['f2c94c', '保安'], ['7ad9c8', '魔术师'], ['ff9a76', '歌手']];
    this.neonParts = [];
    portraits.forEach(([col, who], i) => {
      const px = 3.42 + i * 1.18, py = 3.3, w = .96, h = 1.2;
      R.box(px, py, -8.3, w + .16, h + .16, .12, 'b3842f'); R.box(px, py, -8.225, w + .05, h + .05, .07, 'ffd45a'); R.box(px, py, -8.175, w - .06, h - .06, .05, '2a1428');
      const tx = canvasTex('frame' + i, 384, 484, (g, W, H) => {
        g.fillStyle = '#2a1428'; g.fillRect(0, 0, W, H); g.fillStyle = col; g.fillRect(38, 38, W - 76, 310);
        g.fillStyle = '#2a1428'; g.beginPath(); g.ellipse(192, 250, 116, 92, 0, 0, TAU); g.fill();
        g.fillStyle = '#ffe8c2'; g.beginPath(); g.ellipse(192, 210, 92, 80, 0, 0, TAU); g.fill();
        g.fillStyle = '#241c2c'; g.beginPath(); g.arc(166, 204, 14, 0, TAU); g.arc(218, 204, 14, 0, TAU); g.fill();
        g.fillStyle = '#f4a9b8'; g.beginPath(); g.ellipse(192, 196, 22, 26, 0, 0, TAU); g.fill();
        if (i === 0) { g.fillStyle = '#1e2e63'; g.fillRect(100, 116, 184, 58); g.fillStyle = '#ffd45a'; g.beginPath(); g.arc(192, 146, 18, 0, TAU); g.fill(); g.fillStyle = '#1e2e63'; g.beginPath(); g.ellipse(192, 124, 124, 30, -.06, 0, TAU); g.fill(); }
        if (i === 1) { g.fillStyle = '#2b2148'; g.fillRect(122, 84, 140, 104); g.fillStyle = '#e5484d'; g.fillRect(122, 162, 140, 18); g.fillStyle = '#2b2148'; g.beginPath(); g.ellipse(192, 92, 92, 20, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(166, 62, 34, 42, -.4, 0, TAU); g.fill(); }
        if (i === 2) { g.fillStyle = '#17141f'; g.beginPath(); g.ellipse(192, 138, 110, 52, 0, 0, TAU); g.fill(); g.fillStyle = '#1a1524'; g.beginPath(); g.ellipse(120, 210, 20, 52, 0, 0, TAU); g.ellipse(264, 210, 20, 52, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd45a'; g.beginPath(); g.arc(154, 205, 8, 0, TAU); g.arc(230, 205, 8, 0, TAU); g.fill(); }
        g.fillStyle = '#12343b'; g.fillRect(38, 364, W - 76, 86); g.fillStyle = '#ffd45a'; g.font = '38px Noto, sans-serif'; g.textAlign = 'center'; g.fillText('第 ' + ['九', '十', '十一'][i] + ' 任 · ' + who, W / 2, 422);
      });
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(w - .1, h - .1), new THREE.MeshBasicMaterial({ map: tx })); pm.position.set(px, py, -8.14); s.add(pm);
    });
    const titleTex = canvasTex('kingtitle', 768, 140, (g, W, H) => { g.clearRect(0, 0, W, H); g.font = '86px Smile, Noto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ffb02e'; g.shadowBlur = 18; g.fillStyle = '#ffe9a8'; g.fillText('历 任 欠 债 王', W / 2, H / 2 + 4); });
    const title = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .5), new THREE.MeshBasicMaterial({ map: titleTex, transparent: true })); title.position.set(4.6, 4.08, -8.14); s.add(title);
    // 头顶的塑料水晶灯
    const hx = 3.25, hz = -1.9, hy = 4.95;
    R.stem([hx, 8.6, hz], [hx, hy + .55, hz], .045, .045, 'caa03a', 7); R.stem([hx - .65, hy, hz], [hx + .65, hy, hz], .085, .085, 'd8aa3e', 9); R.stem([hx, hy, hz - .5], [hx, hy, hz + .5], .075, .075, 'd8aa3e', 9); R.oval(hx, hy, hz, .25, .2, .25, 'ffd45a', 10, 5);
    const plastic = ['ffd1e3', 'ffe8a8', 'b6efdd', 'fff4dc', 'ffc0d8', 'ffe8a8'];
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + .2, rr = .62; const px = hx + cos(a) * rr, pz = hz + sin(a) * rr; R.stem([px, hy, pz], [px, hy - .26, pz], .02, .02, 'd8aa3e', 5); R.stem([px, hy - .28, pz], [px, hy - .5 - .12 * (k % 3), pz], .105, .035, plastic[k % 6], 6); R.oval(px, hy - .15, pz, .09, .11, .09, plastic[(k + 2) % 6], 7, 4); }
    for (let k = 0; k < 5; k++) { const px = hx + (k - 2) * .22; R.stem([px, hy + .03, hz], [px, hy - .4 - .1 * (k % 2), hz], .085, .03, plastic[(k + 1) % 6], 6); R.oval(px, hy - .08, hz, .1, .12, .1, plastic[(k + 3) % 6], 7, 4); }
    // 打瞌睡的扫地机器人
    const rx = -2.75, rz = 3.42;
    R.rings([[.045, .43, .43, rx, rz], [.075, .46, .46, rx, rz], [.16, .45, .45, rx, rz], [.205, .42, .42, rx, rz], [.22, .34, .34, rx, rz]], '4d5968', 18);
    R.rings([[.1, .466, .466, rx, rz], [.14, .466, .466, rx, rz]], '2e3543', 18);
    R.rings([[.221, .26, .26, rx, rz], [.238, .2, .2, rx, rz]], '6f8294', 14);
    for (const sx of [-1, 1]) { R.stem([rx + sx * .13, .239, rz + .08], [rx + sx * .19, .246, rz + .15], .018, .018, '1d2430', 5); R.stem([rx + sx * .19, .246, rz + .15], [rx + sx * .22, .239, rz + .08], .018, .018, '1d2430', 5); }
    R.oval(rx + .05, .24, rz - .03, .03, .02, .04, 'ff7fa2', 7, 3);
    const room = new THREE.Mesh(geometryFromFaces(R.faces.map(([_, col, ...pts]) => [col, ...pts])), chalkMaterial()); s.add(room); this.roomMesh = room;
    // ——— 有字的招牌与门牌用画布贴图 ———
    const boardTex = canvasTex('neonboard', 1100, 560, (g, W, H) => {
      g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(9,30,38,.82)'; g.strokeStyle = '#ff5a95'; g.lineWidth = 12; g.shadowColor = '#ff2e7d'; g.shadowBlur = 34; g.beginPath(); g.roundRect(28, 28, W - 56, H - 56, 46); g.fill(); g.stroke();
      g.shadowBlur = 16; g.strokeStyle = '#59e0d2'; g.lineWidth = 5; g.beginPath(); g.roundRect(62, 62, W - 124, H - 124, 30); g.stroke();
      g.shadowColor = '#59e0d2'; g.fillStyle = '#a8fff2'; for (const [x, y, r] of [[130, 96, 15], [W - 130, 96, 15], [W - 130, H - 98, 15], [130, H - 98, 15]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      g.shadowColor = '#ff4f8b'; g.fillStyle = '#ff9bbd'; g.font = '38px Noto, sans-serif'; g.textAlign = 'center'; g.fillText('深 夜 · 掀 开 才 有 惊 喜', W / 2, H - 88);
      // 小贝壳图案
      for (const sx of [0]) { g.save(); g.translate(W / 2, 104); g.fillStyle = '#ffd45a'; g.shadowColor = '#ffb02e'; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); g.restore(); }
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.34), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true })); board.position.set(0, 5.45, -8.33); s.add(board);
    const neonChar = (ch, key) => {
      const tx = canvasTex('neon-' + ch, 512, 512, (g, W, H) => { g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 330px Smile, Noto, sans-serif'; g.shadowColor = '#ff2e7d'; g.shadowBlur = 44; g.lineWidth = 16; g.strokeStyle = '#ff4f8b'; g.strokeText(ch, W / 2, H / 2 + 8); g.shadowBlur = 16; g.fillStyle = '#ffe1ec'; g.fillText(ch, W / 2, H / 2 + 8); });
      const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.62), mat); m.position.set(key === 'xian' ? -1.05 : 1.0, 5.57, -8.04); s.add(m); this.neonParts.push({ mesh: m, broken: key !== 'xian' });
    };
    neonChar('掀', 'xian'); neonChar('盖', 'gai');
    board.position.set(0, 3.24, -6.02); board.scale.set(.98, .8, 1); this.neonBoard = board;
    if (this.neonParts[0]) { this.neonParts[0].mesh.position.set(-1.08, 3.265, -5.9); this.neonParts[0].mesh.scale.setScalar(.93); }
    if (this.neonParts[1]) { this.neonParts[1].mesh.position.set(1.06, 3.265, -5.9); this.neonParts[1].mesh.scale.setScalar(.93); }
    // 霓虹灯牌的吊架
    for (const sx of [-1.7, 1.7]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x2a2633 })); rod.position.set(sx, 5.25, -6.08); s.add(rod); }
    // 员工专用门牌
    const doorTex = canvasTex('staff', 900, 320, (g, W, H) => { g.fillStyle = '#b98a45'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff1d0'; g.fillRect(14, 14, W - 28, H - 28); g.strokeStyle = '#12343b'; g.lineWidth = 12; g.strokeRect(36, 36, W - 72, H - 72); g.fillStyle = '#12343b'; g.font = '900 154px Smile, Noto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('员 工 专 用', W / 2, H / 2 - 14); g.font = '30px Noto, sans-serif'; g.fillStyle = '#8b2c42'; g.fillText('冷 库 重 地 · 闲 人 免 进', W / 2, H - 68); for (const x of [52, W - 52]) { g.fillStyle = '#8b2c42'; g.beginPath(); g.arc(x, 52, 13, 0, TAU); g.fill(); } });
    const staff = new THREE.Mesh(new THREE.PlaneGeometry(1.56, .555), new THREE.MeshBasicMaterial({ map: doorTex })); staff.position.set(dx, 2.28, dz + .39); staff.rotation.z = -.07; s.add(staff); this.staffSign = staff;
    // 门牌挂绳
    R.stem([dx - .58, 2.98, dz + .36], [dx - .48, 3.2, dz + .3], .022, .022, '3a2a20', 5); R.stem([dx + .38, 2.96, dz + .36], [dx + .45, 3.2, dz + .3], .022, .022, '3a2a20', 5);
    const zzz = canvasTex('zzz', 256, 160, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#ffe7f0'; g.font = '64px Noto, sans-serif'; g.globalAlpha = .85; g.fillText('Z', 24, 108); g.font = '50px Noto, sans-serif'; g.fillText('z', 96, 76); g.font = '38px Noto, sans-serif'; g.fillText('z', 150, 50); });
    const zz = new THREE.Mesh(new THREE.PlaneGeometry(.62, .39), new THREE.MeshBasicMaterial({ map: zzz, transparent: true })); zz.position.set(rx + .45, .62, rz + .08); zz.rotation.z = .15; s.add(zz); this.zzz = zz;
  }
  buildPools() {
    const geo = new THREE.CylinderGeometry(.135, .135, .052, 14);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: false });
    const cap = 220; this.chipMesh = new THREE.InstancedMesh(geo, mat, cap); this.chipMesh.count = 0; this.chipMesh.frustumCulled = false; this.scene.add(this.chipMesh);
    this.chipCols = [[500, '#ff5fa2'], [100, '#f2b632'], [25, '#2bb673'], [5, '#4aa3e8'], [1, '#fff4dc']];
    this._col = new THREE.Color(); for (let i = 0; i < cap; i++) this.chipMesh.setColorAt(i, this._col.set('#ffffff')); this.chipMesh.instanceColor.needsUpdate = true;
    this.flyMesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), 48); this.flyMesh.count = 0; this.flyMesh.frustumCulled = false; this.scene.add(this.flyMesh); for (let i = 0; i < 48; i++) this.flyMesh.setColorAt(i, this._col.set('#ffd45a')); this.flyMesh.instanceColor.needsUpdate = true;
    this._m4 = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
  }
  chipsFor(amount, cap = 20) {
    const out = []; let left = Math.max(0, Math.round(amount || 0));
    for (let ci = 0; ci < this.chipCols.length && out.length < cap; ci++) {
      const [val, col] = this.chipCols[ci]; let n = floor(left / val); left -= n * val; n = min(n, cap - out.length);
      for (let k = 0; k < n; k++) out.push(ci);
    }
    if (!out.length && amount > 0) out.push(4);
    return out;
  }
  layoutChips() {
    const mesh = this.chipMesh; let used = 0; const st = this.state; if (!st) { mesh.count = 0; return; }
    const put = (x, z, level, ci, rot = 0) => { if (used >= 220) return; this._q.setFromAxisAngle(this._v.set(0, 1, 0), rot); this._m4.compose(new THREE.Vector3(x, TABLE_Y + .028 + level * .052, z), this._q, this._s); mesh.setMatrixAt(used, this._m4); mesh.setColorAt(used, this._col.set(this.chipCols[ci][1])); used++; };
    const arrange = (amount, origin, maxStacks, cap, levelH = 7) => {
      const chips = this.chipsFor(amount, cap); if (!chips.length) return;
      const stacks = min(maxStacks, Math.ceil(chips.length / 5)); const per = Math.ceil(chips.length / stacks);
      for (let i = 0; i < chips.length; i++) {
        const sk = floor(i / per), lv = i % per; const row = floor(sk / Math.max(1, stacks)), colInRow = sk % stacks;
        const cols = min(stacks, 4); const ox = (colInRow - (cols - 1) / 2) * .3 + .05 * sin(row * 2.1 + sk), oz = row * .29 - .07 * row;
        put(origin[0] + ox, origin[1] + oz, min(lv, 13), chips[i], sk * .8 + 0.3);
      }
    };
    // 每个座位面前的下注堆
    for (const a of this.actors.values()) {
      const seat = st.seats?.find(x => x.id === a.seatId); if (!seat || !seat.bet) continue;
      const len = Math.hypot(a.home.x, a.home.z) || 1; const ux = a.home.x / len, uz = a.home.z / len; const tx = -uz, tz = ux;
      const cx = ux * 1.84, cz = uz * 1.84;
      arrange(seat.bet, [cx * .93, cz * .93], 4, 20, 6);
    }
    // 中央底池：几摞筹码围着徽章下沿
    if (st.pot > 0) arrange(st.pot, [0, 1.0], 6, 44, 8);
    else if (st.phase === 'result' || st.phase === 'reveal') { /* 彩池已经赔出去了 */ }
    mesh.count = used; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  buildGoose() { this.goose = makeGoose(); this.goose.scale.setScalar(.92); this.goose.position.set(-6.15, 0, -6.55); this.goose.rotation.y = .38; this.scene.add(this.goose); this.gooseState = { active: false }; }
  buildMothPool() {
    this.moths = [];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const wingTex = canvasTex('mothwing', 256, 160, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#f4e3c2'; x.beginPath(); x.moveTo(10, 150); x.quadraticCurveTo(40, 12, 240, 24); x.quadraticCurveTo(214, 110, 40, 160); x.fill(); x.fillStyle = '#d9b98c'; x.beginPath(); x.arc(128, 86, 20, 0, TAU); x.fill(); x.fillStyle = '#7a5a48'; x.beginPath(); x.arc(184, 62, 10, 0, TAU); x.fill(); });
      const wmat = new THREE.MeshBasicMaterial({ map: wingTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(.42, .27), wmat), wr = new THREE.Mesh(new THREE.PlaneGeometry(.42, .27), wmat); wl.position.x = -.2; wr.position.x = .2; wr.scale.x = -1; g.add(wl, wr);
      const bm = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .22, 6), new THREE.MeshLambertMaterial({ color: 0x8a6a52 })); bm.rotation.z = PI / 2; g.add(bm);
      g.visible = false; this.scene.add(g); this.moths.push({ group: g, wl, wr, active: false, t: 0, start: new THREE.Vector3(), dir: 1 });
    }
  }
  buildSmokePool() {
    const geo = new THREE.IcosahedronGeometry(.25, 1); const mat = new THREE.MeshLambertMaterial({ color: 0xfff6ec, emissive: 0x6e6862, transparent: true, opacity: .9, flatShading: true, depthWrite: false });
    this.smokeMesh = new THREE.InstancedMesh(geo, mat, 120); this.smokeMesh.count = 0; this.smokeMesh.frustumCulled = false; this.scene.add(this.smokeMesh);
  }
  buildFallingChips() { this.confetti = []; }
  // ——— 骰子、额头牌、木桶、拖鞋 ———
  diceGeometry(key) {
    const gk = 'dicegeo-' + key;
    if (TEX.has(gk)) return TEX.get(gk);
    const vals = key.split('').map(Number); const S = new Sculpt();
    const pos = [[-.265, 1.713, .265], [-.01, 1.735, .365], [.25, 1.716, .275], [-.145, 1.742, .07], [.125, 1.748, .095]];
    const yaw = [.28, -.22, .38, -.34, .12]; const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    vals.forEach((v, i) => {
      if (!(v >= 1 && v <= 6)) v = 3; const h = .108, col = ['fff4df', 'fff0d4', 'fff8e6'][i % 3], pc = (v === 1 || v === 4) ? 'd63552' : '2c2233';
      S.at(pos[i][0], pos[i][1], pos[i][2], () => {
        S.box(0, 0, 0, h * 2, h * 2, h * 2, col);
        S.box(0, h + .004, 0, h * 1.94, .012, h * 1.94, 'f1e2c4');
        for (const [px, pz] of pips[v]) S.box(px * .058, h + .014, pz * .058, .04, .012, .04, pc, .785);
      }, yaw[i]);
    });
    const geo = geometryFromFaces(S.faces.map(([_, col, ...pts]) => [col, ...pts])); TEX.set(gk, geo); return geo;
  }
  setDice(actor, values) {
    if (!values || !values.length) { if (actor.diceMesh) actor.diceMesh.visible = false; return; }
    const key = values.join('');
    if (!actor.diceMesh) { actor.diceMesh = new THREE.Mesh(this.diceGeometry(key), chalkMaterial()); actor.group.add(actor.diceMesh); }
    else if (actor.diceKey !== key) actor.diceMesh.geometry = this.diceGeometry(key);
    actor.diceKey = key; actor.diceMesh.visible = true;
  }
  cardTexture(code, hidden) {
    const key = 'card-' + (hidden ? 'back' : code);
    return canvasTex(key, 256, 352, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      if (hidden) {
        g.fillStyle = '#12343b'; g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 20); g.fill(); g.strokeStyle = '#fff4dc'; g.lineWidth = 9; g.stroke();
        g.strokeStyle = '#ff8fb0'; g.lineWidth = 5; g.beginPath(); g.roundRect(20, 20, W - 40, H - 40, 12); g.stroke();
        g.fillStyle = '#ff9fbe'; for (let i = 0; i < 5; i++) { const x = 50 + i * 40; g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 14, 86); g.lineTo(x, 108); g.lineTo(x - 14, 86); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, H - 64); g.lineTo(x + 14, H - 86); g.lineTo(x, H - 108); g.lineTo(x - 14, H - 86); g.closePath(); g.fill(); }
        g.fillStyle = '#fff4dc'; g.font = 'bold 150px Noto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('？', W / 2, H / 2 + 10);
      } else {
        const rank = code[0], suit = code[1] || 's'; const sym = { s: '♠', h: '♥', d: '♦', c: '♣' }[suit] || '♠', red = suit === 'h' || suit === 'd';
        const ink = red ? '#c72c48' : '#1d2939';
        g.fillStyle = '#fff9ea'; g.beginPath(); g.roundRect(5, 5, W - 10, H - 10, 18); g.fill(); g.strokeStyle = '#d9cfb8'; g.lineWidth = 7; g.stroke();
        g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
        const rtext = rank === 'T' ? '10' : rank; g.font = 'bold ' + (rank === 'T' ? 88 : 110) + 'px Noto, sans-serif'; g.fillText(rtext, 56, 72);
        g.font = 'bold 74px Noto, sans-serif'; g.fillText(sym, 58, 136);
        g.font = 'bold 168px Noto, sans-serif'; g.fillText(sym, W / 2 + 6, H / 2 + 14);
        g.font = 'bold ' + (rank === 'T' ? 68 : 86) + 'px Noto, sans-serif'; g.fillText(rtext, W - 58, H - 82); g.font = 'bold 58px Noto, sans-serif'; g.fillText(sym, W - 56, H - 140);
      }
      // 一条歪歪的透明胶带
      g.save(); g.translate(W * .5, 26); g.rotate(-.2); g.fillStyle = 'rgba(255,228,150,.58)'; g.fillRect(-104, -26, 208, 52); g.strokeStyle = 'rgba(255,249,224,.75)'; g.lineWidth = 4; g.strokeRect(-104, -26, 208, 52); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-92, -18, 184, 10); g.restore();
      g.save(); g.translate(26, 70); g.rotate(.55); g.fillStyle = 'rgba(255,228,150,.45)'; g.fillRect(-46, -16, 92, 32); g.restore();
    });
  }
  setCard(actor, code, hidden, visible) {
    if (!visible) { if (actor.cardMesh && !actor.fx.fold) actor.cardMesh.visible = false; return; }
    const key = hidden ? 'back' : code;
    if (!actor.cardMesh) { const mat = new THREE.MeshLambertMaterial({ map: this.cardTexture(code, hidden), transparent: true, side: THREE.DoubleSide, emissive: 0x332a20 }); actor.cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(.68, .92), mat); actor.fig.rig.lid.add(actor.cardMesh); actor.cardKey = null; }
    if (actor.cardKey !== key) { actor.cardMesh.material.map = this.cardTexture(code, hidden); actor.cardMesh.material.needsUpdate = true; actor.cardKey = key; }
    actor.cardMesh.visible = true;
  }
  setBarrel(actor, debt) {
    if (!debt) { if (actor.barrel) actor.barrel.group.visible = false; return; }
    if (!actor.barrel) {
      const S = new Sculpt(); S.part = 'body';
      // 木板桶身：十四片深浅不一的木板
      const n = 14, cols = ['966033', 'a97040', '85512a', '9d6739', '7b4826']; const rows = [[.48, 1.42, 1.0], [.58, 1.47, 1.07], [1.28, 1.41, 1.09], [1.42, 1.28, .99]];
      for (let j = 0; j < n; j++) { const a0 = j / n * TAU, a1 = (j + 1) / n * TAU; for (let k = 1; k < rows.length; k++) { const [y0, rx0, rz0] = rows[k - 1], [y1, rx1, rz1] = rows[k]; S.quad([rx0 * sin(a0), y0, rz0 * cos(a0)], [rx0 * sin(a1), y0, rz0 * cos(a1)], [rx1 * sin(a1), y1, rz1 * cos(a1)], [rx1 * sin(a0), y1, rz1 * cos(a0)], cols[(j + k) % cols.length]); } }
      // 桶口厚边与内壁
      S.rings([[1.39, 1.31, 1.015], [1.455, 1.28, .99], [1.465, 1.2, .925], [1.4, 1.12, .86]], 'b47a48', n, .5, false);
      S.rings([[1.4, 1.12, .86], [1.05, 1.1, .87], [.64, 1.06, .84]], '4b2c1a', n, .5, false);
      S.rings([[.1, 1.37, .99], [.46, 1.42, 1.03]], '3d2416', n, .5, false);
      // 两道铁箍
      for (const [y, r, rz] of [[.72, 1.474, 1.083], [1.25, 1.432, 1.102]]) S.rings([[y - .045, r, rz], [y + .045, r, rz]], '403a3c', n, .5, false);
      for (const [y, r, rz] of [[.72, 1.48, 1.09], [1.25, 1.438, 1.108]]) S.rings([[y - .012, r, rz], [y + .012, r, rz]], '777073', n, .5, false);
      // 挂纸牌的麻绳
      S.tube([[-.27, 1.46, .95], [-.24, 1.44, 1.04], [-.21, 1.39, 1.11]], [.026, .028, .024], 'd9c59e', 6); S.tube([[.27, 1.46, .95], [.24, 1.44, 1.04], [.21, 1.39, 1.11]], [.026, .028, .024], 'd9c59e', 6);
      const group = new THREE.Group(); const mesh = new THREE.Mesh(geometryFromFaces(S.faces.map(([_, col, ...pts]) => [col, ...pts])), chalkMaterial()); group.add(mesh);
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(.76, .38), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide })); pm.position.set(0, 1.385, 1.12); pm.rotation.z = -.06; group.add(pm); actor.fig.group.add(group); actor.barrel = { group, mesh, pm, debt: 0 };
    }
    actor.barrel.group.visible = true;
    if (actor.barrel.debt !== debt) {
      actor.barrel.debt = debt;
      actor.barrel.pm.material.map = canvasTex('iou-' + debt, 512, 288, (g, W, H) => {
        g.clearRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.rotate(-.02);
        g.fillStyle = '#fff1cf'; g.fillRect(-226, -122, 452, 244); g.strokeStyle = '#b3303d'; g.lineWidth = 12; g.strokeRect(-226, -122, 452, 244); g.strokeStyle = '#d98a77'; g.lineWidth = 3; g.strokeRect(-204, -100, 408, 200);
        g.fillStyle = '#b3303d'; g.font = '900 132px Smile, Noto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('欠 ' + debt, 0, 4); g.font = '30px Noto, sans-serif'; g.fillStyle = '#6a3a2a'; g.fillText('· 鹅 总 记 账 · 晚 上 结 清 ·', 0, 84); g.restore();
      }); actor.barrel.pm.material.needsUpdate = true;
    }
  }
  buildSlipper() {
    const g = new THREE.Group();
    const shape = new THREE.Shape(); const N = 28; for (let i = 0; i <= N; i++) { const a = i / N * TAU; const toe = 1 + .16 * max(0, sin(a)); const x = .235 * cos(a) * toe, y = .48 * sin(a) * (1 + .06 * sin(a)); i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: .075, bevelEnabled: false, curveSegments: 4 }); geo.rotateX(-PI / 2); geo.computeVertexNormals();
    const sole = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: COLOR.slipper, flatShading: true })); g.add(sole);
    const sole2 = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xb62f3c, flatShading: true })); sole2.scale.set(.93, .45, .93); sole2.position.y = .081; g.add(sole2);
    // 鞋面的夹脚带：两条弯带在脚尖汇合
    const strapMat = new THREE.MeshLambertMaterial({ color: 0xc43543, flatShading: true });
    for (const s of [-1, 1]) { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * .225, .05, .02), new THREE.Vector3(s * .17, .3, .24), new THREE.Vector3(0, .095, .315)); const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, .042, 6, false), strapMat); g.add(tube); }
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .055, .1, 8), strapMat); peg.position.set(0, .1, .32); g.add(peg);
    const tx = canvasTex('zhuang', 256, 256, (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#fff1d0'; x.font = '900 190px Smile, Noto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('庄', W / 2, H / 2 + 12); });
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(.44, .44), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); mark.rotation.x = -PI / 2; mark.rotation.z = PI; mark.position.set(0, .087, -.06); g.add(mark);
    g.visible = false; this.scene.add(g); this.slipper = g; this.slipperFx = null; this.slipperPos = new THREE.Vector3(); this.slipperRot = 0;
  }
  slipperSpot(seatId) {
    const s = this.state?.seats?.find(x => x.id === seatId); if (!s) return new THREE.Vector3(0, TABLE_Y + .02, 1.9);
    const a = this.actors.get(seatId); if (!a) return new THREE.Vector3(0, TABLE_Y + .02, 1.9);
    const len = Math.hypot(a.home.x, a.home.z) || 1, ux = a.home.x / len, uz = a.home.z / len;
    return new THREE.Vector3(ux * 1.72 - uz * .46, TABLE_Y + .016, uz * 1.72 + ux * .46);
  }
  actorTop(look) { return [2.64, 2.68, 2.58, 3.08, 2.68, 2.7, 2.99, 2.82][look] || 2.7; }
  createActor(seat, isMe) {
    const fig = makeCharacter(seat.look); const a = { seatId: seat.id, look: ((seat.look | 0) % 8 + 8) % 8, fig, group: fig.group, home: { x: 0, z: 0 }, homePhi: 0, topH: this.actorTop(seat.look), yaw: 0, fx: {}, phase: (seat.id * 1.37) % TAU, phase2: (seat.id * .63) % TAU, isMe: !!isMe, diceMesh: null, diceKey: null, cardMesh: null, cardKey: null, barrel: null, climbing: false, climbStart: 0, climbDur: .96, climbTarget: { x: 0, z: 0 }, head: new THREE.Vector3() };
    this.scene.add(fig.group); return a;
  }
  updateOctopus() {
    if (!this.octopus) { this.octoBaseY = -.06; this.octopus = makeOctopus({ root: [0, this.octoBaseY, -4.55] }); this.octopus.scale.setScalar(.92); this.scene.add(this.octopus); }
  }
  setState(raw, opts = {}) {
    const hk = raw.game + ':' + raw.handNo + ':' + raw.phase; if (this._emoteHandKey != null && this._emoteHandKey !== hk) this.endEmote('state'); this._emoteHandKey = hk;
    this.state = raw; const seats = raw.seats || []; const meIdx = seats.findIndex(s => s.id === raw.you); const n = seats.length; const L = layoutSeats(max(n, 1));
    const ids = new Set(seats.map(s => s.id));
    for (const [id, a] of [...this.actors]) if (!ids.has(id)) { this.scene.remove(a.group); this.actors.delete(id); }
    seats.forEach((seat, i) => {
      let a = this.actors.get(seat.id);
      if (a && a.look !== (((seat.look | 0) % 8 + 8) % 8)) { this.scene.remove(a.group); this.actors.delete(seat.id); a = null; }
      if (!a) { a = this.createActor(seat, i === meIdx); this.actors.set(seat.id, a); }
      const k = meIdx >= 0 ? (i - meIdx + n) % n : i; const pos = L[k] || L[0];
      a.seat = seat; a.index = i; a.isMe = i === meIdx; a.name = seat.name; a.look = a.look;
      a.home.x = pos.x; a.home.z = pos.z; a.homePhi = pos.phi;
      a.yaw = faceCamYaw(pos.x, pos.z);
      if (!a.climbing) { a.group.position.set(pos.x, 0, pos.z); a.group.rotation.set(0, a.yaw, 0); a.group.scale.setScalar(1); }
      // 额头扑克：弃牌时先把吞牌动作挂上，避免牌瞬间消失
      if (raw.game === 'forehead' && seat.folded && a.cardMesh && a.cardMesh.visible && !a.fx.fold) this.triggerFx(a, 'fold', .92);
      // 全下：爬上桌
      const allin = !!seat.allin && seat.inHand !== false && raw.phase !== 'lobby';
      if (allin && !a.climbing) this.startClimb(a, opts.instantClimb);
      if (!allin && a.climbing) { a.climbing = false; }
    });
    // 多个人全下时，围着桌子中央均匀坐开
    const allins = seats.filter(s => s.allin && s.inHand !== false && raw.phase !== 'lobby' && this.actors.has(s.id));
    allins.forEach((s, idx) => { const a = this.actors.get(s.id); const len = Math.hypot(a.home.x, a.home.z) || 1; const ang = Math.atan2(a.home.x, a.home.z); const rr = allins.length === 1 ? .8 : .86; const slot = ang + (idx - (allins.length - 1) / 2) * .34; a.climbTarget = { x: rr * sin(ang) + (allins.length > 1 ? .12 * sin(slot) : 0), z: rr * cos(ang) * .78 + .05 }; });
    this.deadlineClock = this.clock + (raw.deadline && raw.now ? max(0, (raw.deadline - raw.now) / 1000) : 0);
    this.applyCostumes(); this.layoutChips(); this.updateOctopus();
    // 庄家拖鞋
    if (!this.slipper) this.buildSlipper();
    const sd = raw.dealer, old = this.dealerId; const showSlipper = raw.game !== 'dice' && sd != null && sd >= 0 && raw.phase !== 'lobby' && this.actors.has(sd);
    this.slipper.visible = !!showSlipper;
    if (showSlipper) {
      const spot = this.slipperSpot(sd);
      if (old !== undefined && old !== null && old !== sd && old >= 0 && raw.phase === 'play' && this.actors.has(old) && !opts.noThrow) { this.slipperFx = { t0: this.clock + .03, dur: .72, from: this.slipperSpot(old), to: spot }; this.emit('slipperThrow', { from: old, to: sd }); }
      this.dealerId = sd; if (!this.slipperFx) { this.slipper.position.copy(spot); this.slipper.rotation.set(0, .0, 0); }
    } else this.dealerId = sd;
  }
  startClimb(a, instant) { a.climbing = true; a.climbStart = instant ? -100 : this.clock + .02; a.climbDur = .96; }
  applyCostumes() {
    const st = this.state; if (!st) return;
    for (const a of this.actors.values()) {
      const seat = a.seat; if (!seat) continue;
      this.setBarrel(a, seat.debt || 0);
      if (st.game === 'dice' && st.phase !== 'lobby' && seat.inHand !== false) {
        let vals = null; if (seat.dice && seat.dice.length) vals = seat.dice; else if ((seat.hidden || 0) > 0) vals = [2, 3, 5, 6, 4];
        this.setDice(a, vals);
      } else this.setDice(a, null);
      if (st.game === 'forehead' && st.phase !== 'lobby' && seat.inHand !== false) {
        if (seat.folded) { if (!a.fx.fold) { a.cardVisible = false; if (a.cardMesh) a.cardMesh.visible = false; } }
        else { const code = seat.cards && seat.cards[0]; if (code) this.setCard(a, code, false, true); else if ((seat.hidden || 0) > 0) this.setCard(a, '？', true, true); else { if (a.cardMesh) a.cardMesh.visible = false; } }
      } else if (a.cardMesh && !a.fx.fold) a.cardMesh.visible = false;
    }
  }
  emit(type, data) { if (this.opts.onFx) try { this.opts.onFx(type, data); } catch (e) { console.error(e); } }
  triggerFx(a, type, dur = .7, data = {}) {
    if (!a) return; const now = this.clock; const cur = a.fx[type];
    if (cur && now < cur.t0 + cur.dur + .03 && (cur.t0 > now || data.noRestart)) return;
    a.fx[type] = { type, t0: now + (data.delay || 0), dur, data }; (this.fxLog ||= []).push({ type, seat: a.seatId, at: +now.toFixed(2) });
    if (type === 'win') this.spawnWinChips(a, data.amount || 0, a.fx[type].t0);
    if (type === 'borrow') { /* 木桶由 state.debt 出现，动作只做落下回弹 */ }
  }
  playEvents(events) {
    if (!Array.isArray(events) || !this.state) return; const st = this.state; let dealCount = 0;
    for (const e of events) {
      if (!e || typeof e !== 'object') continue;
      if (Number.isInteger(e.id)) { if (e.id <= this.lastEventId) continue; this.lastEventId = e.id; }
      const a = this.actors.get(e.seat);
      switch (e.type) {
        case 'deal':
          if (e.seat === -1 || e.seat == null) { this.serveT0 = this.clock; this.emit('deal', e); break; }
          if (!a) break;
          if (st.game === 'forehead') this.triggerFx(a, 'pat', .55, { delay: (dealCount++) * .055, noRestart: true });
          else if (st.game === 'dice') { this.triggerFx(a, 'nod', .5, { delay: (dealCount++) * .05, noRestart: true }); }
          else this.triggerFx(a, 'nod', .45, { delay: (dealCount++) * .07, noRestart: true });
          this.serveT0 = this.clock + (dealCount - 1) * .06; this.emit('deal', e); break;
        case 'shake': if (a) { this.triggerFx(a, 'shake', .92, { noRestart: true }); } this.serveT0 = this.clock; break;
        case 'reveal': if (a) { if (st.game === 'dice') this.triggerFx(a, 'reveal', .74, { noRestart: true }); else this.triggerFx(a, 'nod', .5, { noRestart: true }); } break;
        case 'fold': if (a) { if (st.game === 'forehead') this.triggerFx(a, 'fold', .92, { noRestart: true }); else this.triggerFx(a, 'slump', .66, { noRestart: true }); } break;
        case 'bet': if (a) { if (e.allin || e.kind === 'allin') { if (!a.climbing) this.startClimb(a, false); } if (e.kind === 'raise' || e.kind === 'allin' || e.kind === 'call') this.triggerFx(a, 'bet', .5, { kind: e.kind, noRestart: true }); else if (e.kind === 'check') this.triggerFx(a, 'knock', .45, { noRestart: true }); } this.serveT0 = this.clock; if (e.allin || e.kind === 'raise' || e.kind === 'call' || e.kind === 'allin') this.emit('bet', e); break;
        case 'bid': if (a) { this.triggerFx(a, 'bid', .58, { noRestart: true }); this.emit('bid', e); } this.serveT0 = this.clock; break;
        case 'kai': if (a) { this.triggerFx(a, 'kai', .62, { noRestart: true }); const tgt = this.actors.get(e.target != null ? e.target : (st.challenge && st.challenge.target)); if (tgt) this.triggerFx(tgt, 'flinch', .62, { delay: .08, noRestart: false }); this.emit('kai', e); } this.bluffT0 = this.clock; break;
        case 'win': if (a) { this.triggerFx(a, 'win', 1.26, { amount: e.amount || 0, noRestart: true }); this.bluffT0 = this.clock; this.emit('win', e); } break;
        case 'borrow': if (a) { this.triggerFx(a, 'borrow', 1.02, { noRestart: true }); this.startGoose(a.seatId); this.emit('borrow', e); } break;
        case 'say': this.emit('say', e); break;
        default: break;
      }
    }
  }
  spawnWinChips(a, amount, t0 = this.clock) {
    const n = amount > 0 ? min(10, max(5, Math.round(amount / 180))) : 0; for (let i = 0; i < n; i++) {
      const start = new THREE.Vector3((i % 3 - 1) * .16, TABLE_Y + .26 + (i % 4) * .09, .92 + (i % 2) * .08);
      this.pendingFly ||= []; // 头盖打开后从桌心弹进嘴里
      this.pendingFly.push({ seatId: a.seatId, t0: t0 + .14 + i * .05, dur: .4, start, ci: [1, 0, 2, 4, 1][i % 5], spin: (i * .7) % 1 });
    }
  }
  tickActor(a, dt, t) {
    const st = this.state, seat = a.seat || {};
    for (const k in a.fx) { const ex = a.fx[k]; if (t > ex.t0 + ex.dur + .035) delete a.fx[k]; }
    const F = a.fx;
    const BASE = .86; let px = a.home.x, pz = a.home.z, py = 0, rx = 0, ry = a.yaw, rz = 0, sx = BASE, sy = BASE, sz = BASE;
    const pose = { open: 0, lookX: 0, lookY: 0, headPitch: 0, headRoll: 0, headYaw: 0, armL: { x: 0, y: 0, z: 0 }, armR: { x: 0, y: 0, z: 0 }, blink: false, cross: 0 };
    const ph = a.phase, breath = sin(t * 1.55 + ph), wave = sin(t * .72 + a.phase2);
    // 呼吸、轻微摇摆
    sy += breath * .008; sx -= breath * .004; py += abs(sin(t * 1.4 + ph)) * .012; pose.headPitch += breath * .016; pose.headRoll += sin(t * .5 + a.phase2) * .018;
    pose.armL.x += breath * .024; pose.armR.x -= breath * .018; pose.armL.z += sin(t * .85 + ph) * .018; pose.armR.z -= sin(t * .9 + ph) * .018;
    // 眼神
    const active = st && (st.phase === 'play' || st.phase === 'reveal');
    if (st && st.game === 'forehead' && active && seat.inHand !== false && !seat.folded) {
      const others = [...this.actors.values()].filter(x => x.seatId !== a.seatId && x.seat && x.seat.inHand !== false && !x.seat.folded);
      if (others.length) { const nx = others[a.index % others.length]; const dx = nx.home.x - a.home.x; pose.lookX = clamp(dx * .27 + sin(t * .5 + ph) * .08, -.98, .98); pose.lookY = .2; pose.cross = clamp(dx * .035, -.13, .13); pose.headRoll += clamp(dx * .012, -.055, .055); }
    } else if (st && st.game !== 'dice' && active && st.turn != null && st.turn !== a.seatId) {
      const ta = this.actors.get(st.turn); if (ta) { pose.lookX = clamp((ta.home.x - a.home.x) * .24, -.75, .75); pose.lookY = .05; }
    } else if (st && st.game === 'dice' && active) { pose.lookX = sin(t * .5 + ph) * .42; pose.lookY = .04; }
    else { pose.lookX = sin(t * .45 + ph) * .22; pose.lookY = sin(t * .35 + a.phase2) * .08; }
    pose.blink = ((t + a.phase * 1.37) % 3.85) < .1;
    // 长时间思考：头顶冒烟时眼神发直、微微冒汗（烟由全局粒子画）
    const smoking = this.smokingSet && this.smokingSet.has(a.seatId);
    if (smoking) { pose.lookX = sin(t * 2.3) * .16; pose.lookY = .28; pose.armR.x += -.12; pose.armR.z += .12; pose.headPitch += .04 * sin(t * 2.2); }
    // 已弃牌的人蔫下去
    const folded = (st && (st.game === 'holdem' || st.game === 'forehead') && seat.folded);
    if (folded) { sy *= .955; py -= .025; pose.headPitch += .14; pose.lookY = -.22; pose.armL.x += .08; pose.armR.x += .08; pose.open = max(pose.open, .035); }
    // 欠债木桶：手臂从桶两边伸出来
    if (seat.debt > 0) { pose.armL.z += -.36; pose.armR.z += .36; pose.armL.x += .04; pose.armR.x += .04; }
    // 骰子全亮后保持掀盖
    const rv = F.reveal; const revealing = rv && t >= rv.t0 && t <= rv.t0 + rv.dur;
    if (st && st.game === 'dice' && st.phase !== 'lobby' && (seat.revealed || st.phase === 'result') && seat.inHand !== false && !revealing && !folded) { pose.open = max(pose.open, 1.2 + .022 * sin(t * 4.4 + ph)); pose.lookY = -.34; pose.headPitch += .055; pose.armL.z += -.12; pose.armR.z += .12; }
    // —— 各种动作 ——
    // 赢了：啪地掀盖 → 筹码排队跳进脑袋 → 用手按下去 → 回弹合上
    if (F.win && t >= F.win.t0) {
      const el = t - F.win.t0, d = F.win.dur;
      const jitter = el > .14 && el < .78 ? .03 * sin(el * 88) : 0;
      let op = pop(el - .08, .26, 1.45) * 1.34;
      if (el > .68) { const down = ease.inOut(clamp((el - .68) / .34)); op *= (1 - down); if (el > 1.0) op += .07 * sin(clamp((el - 1.0) / .26) * PI) * (1 - clamp((el - 1.0) / .26)); }
      pose.open = max(pose.open, op + jitter * clamp((el - .12) / .1));
      pose.headRoll += .055 * sin(el * 26) * clamp(el / .15) * (1 - clamp((el - .85) / .3));
      pose.headPitch += -.07 * clamp(el / .15) * (1 - clamp((el - .75) / .3));
      const pre = sin(clamp(el / .16) * PI); sy -= .075 * pre; sx += .04 * pre;
      if (el > .1 && el < .62) py += .06 * sin((el - .1) / .52 * PI);
      if (el > .74) { const d2 = sin(clamp((el - .74) / .22) * PI); sy -= .05 * d2; sx += .03 * d2; }
      if (a.look !== 7) { // 会计两只手离不开计算器
        if (el < .64) { const r = ease.out(clamp(el / .17)); pose.armL.x += -1.45 * r; pose.armL.z += -1.05 * r; pose.armR.x += -1.45 * r; pose.armR.z += 1.05 * r; }
        else { const p = ease.inOut(clamp((el - .64) / .2)), hold = 1 - clamp((el - .98) / .24); pose.armR.x += lerp(-1.45, -2.05, p) * hold; pose.armR.z += lerp(1.05, -.55, p) * hold; pose.armL.x += lerp(-1.45, -2.05, p) * hold; pose.armL.z += lerp(-1.05, .55, p) * hold; }
      } else { pose.tool = { x: .012 * sin(el * 70) , y: .012 * abs(sin(el * 50)) }; }
      pose.lookY = .2 * sin(clamp(el / .5) * PI);
    }
    // 输光：空脑袋掀开，飞出一只蛾子
    if (F.moth && t >= F.moth.t0) {
      if (!F.moth.spawned && t >= F.moth.t0 + .02) { F.moth.spawned = true; this.spawnMoth(a); }
      const el = t - F.moth.t0, u = el / F.moth.dur, op = pop(el - .04, .28, .7) * 1.05;
      pose.open = max(pose.open, op * (1 - ease.inOut(clamp((el - .95) / .5))));
      pose.headPitch += -.09 * sin(clamp(el / .8) * PI); pose.armL.z += -.18 * sin(clamp(el / .8) * PI); pose.armR.z += .18 * sin(clamp(el / .8) * PI);
      sy *= 1 - .045 * sin(clamp(el / .4) * PI); pose.lookY = -.25;
    }
    // 捧着自己的脑袋摇骰子
    if (F.shake && t >= F.shake.t0) {
      const el = t - F.shake.t0, d = F.shake.dur, env = clamp(el / .1) * clamp((d - el) / .14 + .15);
      const rock = sin(el * 27); rz += rock * .2 * env; ry = a.yaw + sin(el * 21) * .13 * env; px += sin(el * 31 + ph) * .055 * env; py += abs(sin(el * 23)) * .085 * env;
      pose.open = max(pose.open, (.18 + .1 * sin(el * 47)) * env); pose.headRoll += sin(el * 29) * .13 * env; pose.headPitch += sin(el * 24) * .08 * env;
      if (a.look !== 7) { pose.armL.x += -1.22 * env; pose.armL.z += .36 * env; pose.armR.x += -1.22 * env; pose.armR.z += -.36 * env; }
      pose.blink = env > .25; pose.lookX = 0; pose.lookY = -.12; sx *= 1 + .035 * sin(el * 19) * env; sy *= 1 - .025 * sin(el * 19 + 1) * env;
      // 骰子在里面乱滚
      if (a.diceMesh) { a.diceMesh.rotation.z = sin(el * 52 + ph) * .12 * env; a.diceMesh.rotation.x = cos(el * 47) * .08 * env; }
    } else if (a.diceMesh) { a.diceMesh.rotation.set(0, 0, 0); }
    // 全桌一起掀盖
    if (F.reveal && t >= F.reveal.t0) {
      const el = t - F.reveal.t0, u = clamp(el / F.reveal.dur); const op = pop(el, .3, 1.35) * 1.235;
      pose.open = max(pose.open, op); const pre = sin(clamp(el / .14) * PI); sy -= .09 * pre; sx += .05 * pre;
      if (el > .08 && el < .48) py += .11 * sin((el - .08) / .4 * PI);
      if (el > .42) { const settle = sin(clamp((el - .42) / .3) * PI); sy -= .045 * settle; sx += .03 * settle; }
      const rise = ease.out(clamp(el / .15)) * (1 - ease.inOut(clamp((el - .42) / .28)));
      if (a.look !== 7) { pose.armL.x += -.55 * rise; pose.armL.z += -1.28 * rise; pose.armR.x += -.55 * rise; pose.armR.z += 1.28 * rise; }
      else { pose.tool = { y: .03 * rise, rx: -.08 * rise }; }
      pose.lookY = lerp(.2, -.34, clamp((el - .12) / .2)); pose.blink = el > .2 && el < .32;
    }
    // 额头贴牌：拍下去，头被拍得一缩一弹
    if (F.pat && t >= F.pat.t0) {
      const el = t - F.pat.t0, hit = .15;
      if (el > hit * .8) { const r = el - hit * .8; const k = Math.exp(-r * 6.5) * sin(r * 27); pose.headPitch += -.15 * k; sy += -.075 * k; pose.headRoll += .04 * k; px += .025 * k; py += .035 * abs(k); }
      pose.armR.z += .32 * sin(clamp(el / F.pat.dur) * PI);
    }
    // 弃牌：把牌吞掉，打个嗝（额头扑克）
    if (F.fold && t >= F.fold.t0) {
      const el = t - F.fold.t0, d = F.fold.dur, gulp = clamp((el - .36) / .28);
      const back = sin(clamp(el / .46) * PI); pose.headPitch += -.09 * back;
      const puff = el > .5 ? sin(clamp((el - .5) / .34) * PI) : 0;
      sy *= 1 - .085 * puff; sx *= 1 + .075 * puff; sz *= 1 + .075 * puff; py += .055 * sin(clamp((el - .5) / .34) * PI);
      pose.headPitch += -.12 * sin(clamp((el - .5) / .3) * PI); pose.open += .1 * sin(clamp((el - .5) / .3) * PI);
      pose.armR.x += -1.05 * sin(clamp(el / .5) * PI); pose.armR.z += -.25 * sin(clamp(el / .5) * PI);
      pose.lookY += -.12; pose.blink = el > .62 && el < .8;
      if (el > .66 && !F.fold.burped) { F.fold.burped = true; this.emit('burp', { seatId: a.seatId }); }
    }
    // 借钱：木桶从天上扣下来
    if (F.borrow && t >= F.borrow.t0) {
      const el = t - F.borrow.t0; const drop = clamp(el / .24);
      let by = el < .24 ? lerp(1.55, 0, ease.in(drop)) : -.06 * abs(sin(clamp((el - .24) / .15) * PI)) * Math.exp(-(el - .24) * 5);
      if (a.barrel) { a.barrel.group.position.y = by; a.barrel.group.rotation.z = el < .24 ? sin(el * 9) * .08 : .04 * sin((el - .24) * 26) * Math.exp(-(el - .24) * 6); }
      if (el > .22) { const hit = Math.exp(-(el - .22) * 7) * sin((el - .22) * 30); sy += -.065 * hit; sx += .035 * hit; py += .0; pose.headRoll += .05 * hit; pose.armL.z += -.4 * Math.exp(-(el - .22) * 5); pose.armR.z += .4 * Math.exp(-(el - .22) * 5); }
    } else if (a.barrel) { a.barrel.group.position.y = 0; a.barrel.group.rotation.z = 0; }
    // 下注 / 叫数 / 开 / 缩脖子
    if (F.bet && t >= F.bet.t0) { const el = t - F.bet.t0, ges = sin(clamp(el / F.bet.dur) * PI); if (a.look !== 7) { pose.armR.x += -.95 * ges; pose.armR.z += .55 * ges; } py += .04 * ges; pose.open += .06 * ges; pose.headRoll += .04 * ges; }
    if (F.knock && t >= F.knock.t0) { const el = t - F.knock.t0, ges = sin(clamp(el / F.knock.dur) * PI); pose.armR.x += -.55 * ges; pose.armR.z += -.1 * ges; pose.headPitch += .05 * ges; }
    if (F.bid && t >= F.bid.t0) { const el = t - F.bid.t0, ges = sin(clamp(el / F.bid.dur) * PI); if (a.look !== 7) { pose.armR.x += -1.15 * ges; pose.armR.z += .85 * ges; } pose.headRoll += .08 * ges; pose.headPitch += -.05 * ges; sy += .03 * ges; pose.open += .07 * ges; pose.lookY -= .1 * ges; pose.armL.z += -.12 * ges; }
    if (F.kai && t >= F.kai.t0) {
      const el = t - F.kai.t0, ges = sin(clamp(el / F.kai.dur) * PI); if (a.look !== 7) { pose.armR.x += -1.5 * ges; pose.armR.z += .25 * ges; } rx += .07 * ges; py += .05 * ges; pose.open += .08 * ges;
      const tgt = this.actors.get(F.kai.data && F.kai.data.target); if (tgt) { pose.lookX = clamp((tgt.home.x - a.home.x) * .35, -.95, .95); pose.lookY = .05; }
    }
    if (F.flinch && t >= F.flinch.t0) { const el = t - F.flinch.t0, u = clamp(el / F.flinch.dur), ges = sin(u * PI); rx -= .1 * ges; rz += .045 * sin(el * 34) * (1 - u); sy -= .05 * ges; sx += .035 * ges; py += .04 * ges; pose.open += .1 * ges; pose.blink = u < .25; pose.lookX = 0; pose.lookY = .15; }
    if (F.slump && t >= F.slump.t0) { const el = t - F.slump.t0, ges = sin(clamp(el / F.slump.dur) * PI); sy -= .075 * ges; py -= .03 * ges; pose.headPitch += .16 * ges; pose.armL.x += .1 * ges; pose.armR.x += .1 * ges; pose.open += .05 * ges; pose.lookY -= .2 * ges; }
    if (F.nod && t >= F.nod.t0) { const el = t - F.nod.t0; rx += .035 * sin(clamp(el / F.nod.dur) * PI); py += .025 * sin(clamp(el / F.nod.dur) * PI); pose.open += .07 * sin(clamp(el / F.nod.dur) * PI); }
    // —— 等别人时的专属小动作（一次只动一人；抬头永远只留小黄箭头，不挡眼睛和牌） ——
    const EM = this.emote && this.emote.seatId === a.seatId ? this.emote : null;
    if (EM && t >= EM.t0) {
      const el = t - EM.t0, d = EM.dur, u = clamp(el / d), sm = x => ease.inOut(clamp(x));
      if (a.look === 0) { // 下班保安：抬左腕看表，歪头眯眼，表盘反两下光
        const lift = ease.out(clamp(el / .46)) * (1 - sm((el - (d - .48)) / .44));
        pose.armL.x += -1.65 * lift; pose.armL.z += .88 * lift; pose.armL.y += -.08 * lift;
        pose.headRoll += .105 * lift + .035 * sin(el * 5.2) * lift; pose.headPitch += .10 * lift; pose.lookX = lerp(pose.lookX, -.62, lift); pose.lookY = lerp(pose.lookY, .28, lift); pose.blink = lift > .55 && el > .52 && el < .82;
        pose.armR.z += .07 * lift;
      } else if (a.look === 1) { // 暴发户：举起那叠粉红钞票，给自己扇风
        const lift = ease.out(clamp(el / .38)) * (1 - sm((el - (d - .42)) / .4)); const sway = sin((el - .2) * 10.5);
        pose.armR.x += (-1.12 + .15 * sway) * lift; pose.armR.z += (1.04 + .30 * sway) * lift; pose.armR.y += -.18 * lift * sway;
        pose.headRoll += -.105 * lift + .035 * sway * lift; pose.headPitch += -.04 * lift; pose.lookX = lerp(pose.lookX, -.22, lift); pose.lookY = lerp(pose.lookY, .12, lift); rz += .025 * sway * lift; sy += .014 * abs(sway) * lift;
      } else if (a.look === 2) { // 麻将阿姨：右手送瓜子到嘴边，咔咔嗑，壳往外飞
        const lift = ease.out(clamp(el / .32)) * (1 - sm((el - (d - .28)) / .28)); const crack = abs(sin(el * 15.5));
        pose.armR.x += (-1.04 + .10 * sin(el * 14)) * lift; pose.armR.z += (-.98 + .08 * sin(el * 15.5)) * lift; pose.armR.y += .32 * lift;
        pose.headPitch += (.075 + .05 * sin(el * 15)) * lift; pose.headRoll += -.055 * lift; pose.lookX = lerp(pose.lookX, .5, lift); pose.lookY = lerp(pose.lookY, .24, lift); pose.blink = lift > .5 && (el % .4) < .075; sy += .012 * crack * lift; py += .012 * crack * lift;
      } else if (a.look === 3) { // 蹩脚魔术师：袖口一抖，彩手帕接二连三甩出来
        const reach = ease.out(clamp((el - .12) / .34)) * (1 - sm((el - (d - .4)) / .38)); const rip = exp(-Math.max(0, el - .42) * .72) * Math.sin((el - .3) * 14);
        pose.armR.x += (-1.18 + .13 * rip) * reach; pose.armR.z += (1.08 + .27 * rip) * reach; pose.armR.y += -.18 * rip * reach; pose.armL.x += -.08 * reach; pose.armL.z += -.12 * reach;
        pose.headRoll += (.05 + .035 * rip) * reach; pose.lookX = lerp(pose.lookX, .48, reach); pose.lookY = lerp(pose.lookY, -.04, reach); rz += -.022 * rip * reach; sy += .012 * abs(rip) * reach;
      } else if (a.look === 4) { // 夜班骑手：摸摸背后，掏出泡面，仰头嗦一大口
        const back = Math.sin(clamp(el / .34) * PI); const up = sm((el - .24) / .48) * (1 - sm((el - (d - .48)) / .42)); const wob = sin(el * 19) * up;
        pose.armR.x += .42 * back - 1.12 * up + .035 * wob; pose.armR.z += -.12 * back - .93 * up + .045 * wob; pose.armR.y += .25 * up;
        pose.headPitch += -.06 * back - .16 * up + .028 * wob; pose.headRoll += -.055 * up + .025 * wob; pose.lookX = lerp(pose.lookX, -.2, up); pose.lookY = lerp(pose.lookY, -.12, up); pose.blink = up > .72 && wob > -.08; sy += .022 * up + .01 * wob;
        if (a.cup) { const a0 = [1.1, .72, -.15], a1 = [.46, 1.55, .97]; a.cup.position.set(lerp(a0[0], a1[0], up) + .022 * wob, lerp(a0[1], a1[1], up) + .012 * wob, lerp(a0[2], a1[2], up)); a.cup.rotation.set(-.1 - .12 * up + .035 * wob, -.1, .05 + .45 * up + .04 * wob); }
      } else if (a.look === 5) { // 西瓜头：从右侧抠出一粒黑籽，眯眼瞄，啪地弹向对家
        const reach = ease.out(clamp(el / .36)) * (1 - sm((el - (d - .34)) / .3)); const pull = sm((el - .54) / .16); const flick = sm((el - .79) / .105); const recoil = el > .895 ? exp(-(el - .895) * 8) * Math.sin((el - .895) * 22) : 0;
        pose.armR.x += (-1.33 + .12 * pull + .32 * flick) * reach + .04 * recoil; pose.armR.z += (.72 + .24 * pull + .3 * flick) * reach; pose.armR.y += -.25 * reach;
        pose.headRoll += (-.095 * reach + .06 * flick * reach); pose.headPitch += .035 * reach; pose.lookX = lerp(pose.lookX, .62 * reach, 1); pose.lookY = lerp(pose.lookY, .12, reach); pose.cross = .12 * reach; if (flick > 0) rz += .04 * recoil; py += .025 * recoil; pose.armL.z += -.1 * reach;
      } else if (a.look === 6) { // 过气歌手：先甩头酝酿，大背头整顶呼下来挡眼，再一仰头甩回去
        const wind = Math.sin(clamp(el / .38) * PI); const whip = sm((el - .36) / .15); const hold = 1 - sm((el - 1.02) / .34); const bounce = el > 1.02 ? exp(-(el - 1.02) * 3.5) * Math.sin((el - 1.02) * 10) * .18 : 0; const cover = whip * hold;
        pose.headPitch += -.25 * wind + .93 * cover + bounce; pose.headRoll += .11 * wind - .055 * cover; pose.headYaw += .24 * wind - .09 * cover;
        pose.armR.x += -.52 * wind + .35 * cover; pose.armR.z += .42 * wind + .28 * cover; pose.armL.x += -.3 * cover; pose.armL.z += -.22 * cover; rz += .045 * wind - .025 * cover; py += .045 * wind * abs(sin(el * 8)); sy += .025 * wind; pose.blink = cover > .15; pose.lookY += -.18 * cover;
      } else if (a.look === 7) { // 会计：计算器抱在怀里狂按，屏幕数字蹦成彩色的火花
        const env = sm(el / .18) * (1 - sm((el - (d - .22)) / .2)); const tap = sin(el * 58), tap2 = sin(el * 47 + .8);
        pose.tool = { x: .018 * tap * env, y: .024 * abs(sin(el * 44)) * env, rx: .045 * tap2 * env, ry: .025 * tap * env, rz: .065 * tap * env };
        pose.armL.x += (-.11 + .04 * tap2) * env; pose.armR.x += (-.11 - .04 * tap2) * env; pose.armL.z += .035 * tap * env; pose.armR.z += -.035 * tap * env;
        pose.headPitch += .045 * sin(el * 55) * env; pose.headRoll += .025 * tap2 * env; pose.lookY += .22 * env + .055 * tap * env; pose.lookX += .06 * sin(el * 43) * env; px += .012 * tap * env; sy += .018 * tap * env;
      }
    }
    if (a.cup && !(EM && t >= EM.t0 && t <= EM.t0 + EM.dur)) a.cup.visible = false;
    // 全下：助跑下蹲 → 翻上桌 → 落在筹码堆上盘腿晃
    if (a.climbing) {
      const el = t - a.climbStart, dur = a.climbDur, u = clamp(el / dur), e = ease.inOut(u); const tx = a.climbTarget.x, tz = a.climbTarget.z;
      px = lerp(a.home.x, tx, e); pz = lerp(a.home.z, tz, e); py = lerp(0, TABLE_Y + .14, e) + sin(u * PI) * (1.0 + .2 * sin(u * PI * .5));
      const sc = lerp(.93, 1.0, e); sx *= sc; sy *= sc; sz *= sc;
      const crouch = sin(clamp(el / .14) * PI); sy *= 1 - .11 * crouch; sx *= 1 + .045 * crouch;
      if (u > .8) { const land = (u - .8) / .2; const b = sin(land * PI) * (1 - land * .2); sy *= 1 - .13 * b; sx *= 1 + .07 * b; }
      const celebrate = e; if (a.look !== 7) { pose.armL.x += -.45 * celebrate; pose.armL.z += -1.85 * celebrate; pose.armR.x += -.45 * celebrate; pose.armR.z += 1.85 * celebrate; } else { pose.tool = { rx: -.1 * celebrate, y: .02 * sin(t * 8) }; }
      pose.open = max(pose.open, (.1 + .1 * celebrate + .04 * sin(t * 7 + ph))); pose.headRoll += sin(t * 5.6 + ph) * .075 * celebrate; rx += .07 * sin(t * 5.6 + ph) * celebrate; ry = a.yaw + sin(t * 4.1 + ph) * .11 * celebrate;
      py += .022 * abs(sin(t * 5.6 + ph)) * celebrate;
      if (u >= 1) { pose.lookX = sin(t * 1.3 + ph) * .4; }
    }
    // 额头牌的贴/吞动画（牌是头盖的子零件）
    if (a.cardMesh) {
      const tr = a.cardMesh; const cfg = CARD_CFG[a.look] || CARD_CFG[0]; let cx = cfg.x || 0, cy = cfg.y, cz = cfg.z, cs = 1, crx = cfg.rx, crz = 0;
      const f = F.fold, p = F.pat;
      if (f && t >= f.t0) {
        const el = t - f.t0, m = ease.in(clamp(el / .5)); cy = lerp(cfg.y, -.08, m); cz = lerp(cfg.z, 1.26, m); cx = (cfg.x || 0) + .05 * sin(m * PI); cs = 1 - ease.in(clamp((el - .24) / .28)) * .96; crx = cfg.rx - m * .7; crz = m * .28; tr.visible = true;
      } else if (p && t >= p.t0) {
        const el = t - p.t0, hit = .15;
        if (el < hit) { const u = el / hit; cs = lerp(2.25, 1.06, ease.in(u)); cz += (1 - u) * .46; cy += (1 - u) * .26; crz = (1 - u) * .25; }
        else { cs = pop(el - hit, .4, 1.0); }
      }
      tr.position.set(cx, cy, cz); tr.scale.setScalar(cs);
      if (f && t >= f.t0) tr.rotation.set(crx, 0, crz);
      else { const lid = a.fig.rig.lid; lid.updateWorldMatrix(true, false); const pq = new THREE.Quaternion(); lid.getWorldQuaternion(pq); tr.quaternion.copy(pq.invert()).multiply(this.camera.quaternion); if (crz) tr.rotateZ(crz); }
      const shouldShow = !!(f && t >= f.t0) || !!(p && t >= p.t0) || (st && st.game === 'forehead' && st.phase !== 'lobby' && seat.inHand !== false && !seat.folded && ((seat.cards && seat.cards[0]) || (seat.hidden || 0) > 0));
      if (!shouldShow) tr.visible = false;
    }
    a.group.position.set(px, py, pz); a.group.rotation.set(rx, ry, rz); a.group.scale.set(sx, sy, sz);
    setPose(a.fig, pose);
    a.head.set(px, py + 2.12 * sy, pz + .1);
    a.anchorTop = py + a.topH * sy;
  }
  startGoose(seatId) {
    const a = this.actors.get(seatId); if (!a) return;
    const A = new THREE.Vector3(-6.15, 0, -6.55); const len0 = Math.hypot(a.home.x, a.home.z) || 1; const ux = a.home.x / len0, uz = a.home.z / len0, tx = -uz, tz = ux;
    // 站到客人朝外的那一侧，别被他的邻座挡住
    const farMid = Math.abs(a.home.x) < 2.2 && a.home.z < -1.5; const bottomMid = Math.abs(a.home.x) < .5 && a.home.z > 1.5;
    const lateral = farMid ? Math.sign(a.home.x || 1) * 1.15 : bottomMid ? -1.15 : 0;
    const B = new THREE.Vector3(a.home.x + ux * 1.18 + lateral, 0, a.home.z + uz * 1.18);
    const dx = B.x - A.x, dz = B.z - A.z, dl = Math.hypot(dx, dz) || 1; const nx = -dz / dl, nz = dx / dl;
    const C = new THREE.Vector3((A.x + B.x) / 2 + nx * 1.95, 0, (A.z + B.z) / 2 + nz * 1.95);
    this.gooseState = { active: true, seatId, t0: this.clock + .1, inDur: 1.05, stayDur: 1.55, outDur: 1.05, A, B, C, pay: false };
    this.emit('gooseStart', { seatId });
  }
  tickGoose(t, dt) {
    const g = this.goose, rig = g.userData.rig, home = g.userData.home, gs = this.gooseState;
    if (!gs.active) {
      g.position.set(-6.15 + sin(t * .45) * .08, 0, -6.55); g.rotation.set(0, .38 + sin(t * .6) * .07, sin(t * 2.05) * .035); g.scale.setScalar(.92);
      rig.wingL.rotation.set(0, 0, home.wingL + sin(t * 2.05) * .04); rig.wingR.rotation.set(0, 0, home.wingR + sin(t * 2.05 + .6) * .045); return;
    }
    const age = t - gs.t0; const total = gs.inDur + gs.stayDur + gs.outDur; if (age >= total) { gs.active = false; this.emit('gooseDone', { seatId: gs.seatId }); return; }
    g.scale.setScalar(.86); let pos, walk = 0, face = null;
    const q = (A, B, u) => new THREE.Vector3((1 - u) * (1 - u) * A.x + 2 * u * (1 - u) * B.x + u * u * gs.B.x, 0, (1 - u) * (1 - u) * A.z + 2 * u * (1 - u) * B.z + u * u * gs.B.z);
    if (age < 0) { pos = gs.A.clone(); }
    else if (age < gs.inDur) { const u = ease.inOut(age / gs.inDur); pos = q(gs.A, gs.C, u); const u2 = min(1, u + .025); const p2 = q(gs.A, gs.C, u2); face = Math.atan2(p2.x - pos.x, p2.z - pos.z); walk = 1; }
    else if (age < gs.inDur + gs.stayDur) {
      pos = gs.B.clone(); const a = this.actors.get(gs.seatId); if (a) face = Math.atan2(a.group.position.x - pos.x, a.group.position.z - pos.z);
      const st = age - gs.inDur, offer = sin(clamp(st / .52) * PI) * (st > .32 ? 1 : 0) + .35 * clamp(st / .32);
      rig.wingR.rotation.x = -.95 * offer * (1 - ease.inOut(clamp((st - (gs.stayDur - .45)) / .4))); rig.wingR.rotation.z = home.wingR + .22 * offer;
      rig.wingL.rotation.z = home.wingL + sin(st * 3.2) * .035;
      if (st > .34 && !gs.pay) { gs.pay = true; this.emit('goosePay', { seatId: gs.seatId }); }
      g.rotation.z = sin(st * 18) * .025 * (offer > 0 ? 0 : 1);
      g.position.set(pos.x, 0, pos.z); if (face != null) g.rotation.y = face; else g.rotation.y = lerp(g.rotation.y, .2, .2); g.rotation.x = 0; return;
    } else {
      const u = ease.inOut((age - gs.inDur - gs.stayDur) / gs.outDur); pos = new THREE.Vector3((1 - u) * (1 - u) * gs.B.x + 2 * u * (1 - u) * gs.C.x + u * u * gs.A.x, 0, (1 - u) * (1 - u) * gs.B.z + 2 * u * (1 - u) * gs.C.z + u * u * gs.A.z); const u2 = min(1, u + .025); const p2 = new THREE.Vector3((1 - u2) * (1 - u2) * gs.B.x + 2 * u2 * (1 - u2) * gs.C.x + u2 * u2 * gs.A.x, 0, (1 - u2) * (1 - u2) * gs.B.z + 2 * u2 * (1 - u2) * gs.C.z + u2 * u2 * gs.A.z); face = Math.atan2(p2.x - pos.x, p2.z - pos.z); walk = 1;
      rig.wingR.rotation.x = lerp(-.3, 0, u); rig.wingR.rotation.z = home.wingR; rig.wingL.rotation.z = home.wingL;
    }
    g.position.set(pos.x, abs(sin(age * 12)) * .055 * walk, pos.z); if (face != null) g.rotation.y = face; g.rotation.x = 0; g.rotation.z = sin(age * 24) * .13 * walk;
  }
  spawnMoth(a) {
    const m = this.moths.find(x => !x.active) || this.moths[0]; m.active = true; m.t = 0; m.start.set(a.group.position.x, a.group.position.y + 1.84, a.group.position.z + .3); m.dir = a.group.position.x >= 0 ? 1 : -1; m.group.visible = true; m.group.position.copy(m.start); m.group.scale.setScalar(.95); m.wl.material.opacity = 1; m.group.rotation.z = 0;
  }
  tickMoths(t, dt) {
    for (const m of this.moths) { if (!m.active) continue; m.t += dt; const tt = m.t; m.group.position.set(m.start.x + m.dir * (.18 + tt * 1.08 + .24 * sin(tt * 6.2)) , m.start.y + tt * .92 + .06 * sin(tt * 11), m.start.z + tt * .42 + .13 * sin(tt * 3.1)); m.group.rotation.z = m.dir * (-.22 - .16 * tt); m.group.rotation.y = m.dir * .25 * sin(tt * 3.4); const flap = sin(tt * 46) * .95; m.wl.rotation.y = -.55 + flap; m.wr.rotation.y = .55 - flap; m.wl.material.opacity = 1 - clamp((tt - 1.34) / .46); m.group.scale.setScalar(min(1.65, .95 + tt * .55)); if (tt > 1.8) { m.active = false; m.group.visible = false; } }
  }
  tickSmoke(t) {
    const mesh = this.smokeMesh, list = []; if (this.smokingSet) for (const id of this.smokingSet) { const a = this.actors.get(id); if (a) list.push(a); }
    let used = 0; this._qi ||= new THREE.Quaternion(); const v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const a of list) {
      const top = a.anchorTop != null ? a.anchorTop : a.topH; const n = 12;
      for (let i = 0; i < n && used < 120; i++) {
        const age = ((t * .78 + i / n + a.phase2 * .1) % 1 + 1) % 1; const drift = (i % 2 ? 1 : -1) * (.22 + age * .72) * (1 + .22 * sin(i * 2.3));
        v.set(a.group.position.x + drift + .13 * sin(age * 9 + i), a.group.position.y + top - .1 + age * (1.55 + .24 * (i % 3)), a.group.position.z + .09 * sin(age * 7 + i * 1.7));
        const sc0 = (.34 + age * 1.22) * (.74 + .26 * sin(i * 1.9)) * (1 - age ** 6); sc.set(sc0 * 1.12, sc0, sc0); this._m4.compose(v, this._qi, sc); mesh.setMatrixAt(used++, this._m4);
      }
    }
    mesh.count = used; mesh.instanceMatrix.needsUpdate = true;
  }
  tickFly(t) {
    const mesh = this.flyMesh; let used = 0; const list = this.pendingFly || [];
    for (const p of list) {
      const age = t - p.t0; if (age < 0) continue; if (age >= p.dur) continue;
      const a = this.actors.get(p.seatId); if (!a) continue; const u = clamp(age / p.dur), e = u * u * (3 - 2 * u);
      const end = new THREE.Vector3(a.group.position.x, a.group.position.y + 1.78 * a.group.scale.y, a.group.position.z + .16);
      const s0 = p.start, ctrl = new THREE.Vector3((s0.x + end.x) / 2 + (p.spin - .5) * .7, max(s0.y, end.y) + .55, (s0.z + end.z) / 2 + .35);
      const pos = new THREE.Vector3((1 - e) * (1 - e) * s0.x + 2 * e * (1 - e) * ctrl.x + e * e * end.x, (1 - e) * (1 - e) * s0.y + 2 * e * (1 - e) * ctrl.y + e * e * end.y, (1 - e) * (1 - e) * s0.z + 2 * e * (1 - e) * ctrl.z + e * e * end.z);
      const sc = .82 * (1 - .55 * ease.in(clamp((u - .72) / .28))); this._q.setFromAxisAngle(this._v.set(0, 1, 0), u * 9 + p.spin * 6); this._m4.compose(pos, this._q, new THREE.Vector3(sc, sc * .9, sc)); mesh.setMatrixAt(used, this._m4); mesh.setColorAt(used, this._col.set(this.chipCols[p.ci % 5][1])); used++;
    }
    if (used || mesh.count) { mesh.count = used; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    if (list.length) { this.pendingFly = list.filter(p => t < p.t0 + p.dur + .02); }
  }
  tickSlipper(t, dt) {
    const g = this.slipper; if (!g || !g.visible) return; const fx = this.slipperFx; if (!fx) { g.position.y = TABLE_Y + .016 + .012 * abs(sin(t * 2.2)); g.rotation.set(0, sin(t * .45) * .28, 0); return; }
    if (t < fx.t0) return; const u = clamp((t - fx.t0) / fx.dur); const e = u;
    const x = lerp(fx.from.x, fx.to.x, e), z = lerp(fx.from.z, fx.to.z, e); const arc = sin(u * PI) * (.9 + .15 * sin(u * PI * 2));
    let y = lerp(fx.from.y, fx.to.y, u) + arc; if (u > .86) { const b = sin(clamp((u - .86) / .14) * PI); y += .11 * b; }
    g.position.set(x, y, z); g.rotation.set(sin(u * PI) * .55, u * TAU * 2 + sin(u * PI) * .5, 0);
    if (u >= 1) { this.slipperFx = null; g.position.copy(fx.to); g.position.y = TABLE_Y + .016; g.rotation.set(0, 0, 0); this.emit('slipperLand', { to: fx.toSeat }); }
  }
  tickOctopus(t) {
    const o = this.octopus; if (!o) return;
    o.position.y = this.octoBaseY + sin(t * .9) * .06; o.rotation.z = sin(t * .58) * .025; o.rotation.y = sin(t * .42) * .045;
    const sa = t - (this.serveT0 != null ? this.serveT0 : -10); const active = sa >= 0 && sa < .8; const pulse = active ? sin(clamp(sa / .8) * PI) : 0;
    o.rotation.x = -.09 * pulse + .015 * sin(t * .7);
    const tents = o.userData.tentacles || []; tents.forEach((m, i) => { m.rotation.z = sin(t * 1.2 + i * 1.06) * .03 + (active ? sin(sa * 12 + i * .8) * .085 * (1 - sa / .8) : 0); m.rotation.x = sin(t * 1.55 + i * 2.1) * .025 - .08 * pulse * sin(i * 1.3 + 1); });
    const bl = t - (this.bluffT0 != null ? this.bluffT0 : -10); const raise = bl >= 0 && bl < 1.5 ? .16 * pop(bl, .26, 1.1) * (1 - ease.inOut(clamp((bl - .95) / .5))) : 0;
    if (o.userData.browR) { o.userData.browR.position.y = (o.userData.browRHome || 0) + raise + .012 * sin(t * 1.6); o.userData.browR.rotation.z = .05 * raise / .16; o.userData.browL.position.y = (o.userData.browLHome || 0) + .012 * sin(t * 1.6 + .4); }
  }
  // ———————— 八个人的专属待机小动作：等别人出牌时随机触发，同一时刻只做一个 ————————
  _rand() { this._rngState = (Math.imul(this._rngState, 1664525) + 1013904223) >>> 0; return this._rngState / 4294967296; }
  _gap() { return 8 + this._rand() * 12; }
  buildEmotePools() {
    const dm = new THREE.MeshBasicMaterial({ color: 0xffffff }); this.emoteDots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dm, 96); this.emoteDots.count = 0; this.emoteDots.frustumCulled = false; this.scene.add(this.emoteDots);
    for (let i = 0; i < 96; i++) this.emoteDots.setColorAt(i, new THREE.Color(0xffffff)); this.emoteDots.instanceColor.needsUpdate = true;
    const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }); this.emoteCloth = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, .06), cm, 24); this.emoteCloth.count = 0; this.emoteCloth.frustumCulled = false; this.scene.add(this.emoteCloth);
    for (let i = 0; i < 24; i++) this.emoteCloth.setColorAt(i, new THREE.Color(0xffffff)); this.emoteCloth.instanceColor.needsUpdate = true;
    this._emoteDummy = new THREE.Object3D(); this._emoteColor = new THREE.Color();
  }
  prepareEmoteProps(a) {
    if (a.look !== 4 || a.cup) return;
    const g = new THREE.Group(); const lam = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.16, .115, .34, 12), lam(0x16a6a0)); body.position.y = .17; g.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.15, .14, .105, 12, 1, true), lam(0xfff1c9)); band.position.y = .19; g.add(band);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.16, .018, 6, 16), lam(0xfff1d0)); rim.rotation.x = PI / 2; rim.position.y = .342; g.add(rim);
    const broth = new THREE.Mesh(new THREE.CylinderGeometry(.145, .145, .02, 14), lam(0xe7a53a)); broth.position.y = .343; g.add(broth);
    const nood = new THREE.Mesh(new THREE.SphereGeometry(.125, 9, 7), lam(0xffe18a)); nood.scale.set(1, .62, 1); nood.position.y = .37; g.add(nood);
    for (let i = 0; i < 3; i++) { const wave = new THREE.Mesh(new THREE.TorusGeometry(.066 + i * .012, .014, 5, 12), lam(0xffed9c)); wave.rotation.x = PI / 2 + .18 * i; wave.rotation.y = i * .7; wave.position.set(.018 * i, .408 + i * .014, 0); g.add(wave); }
    for (const s of [-1, 1]) { const stick = new THREE.Mesh(new THREE.BoxGeometry(.028, .48, .028), lam(0xc7904e)); stick.position.set(.055 + s * .028, .58, -.02); stick.rotation.z = -.12; g.add(stick); }
    g.scale.setScalar(1.28); g.visible = false; a.group.add(g); a.cup = g;
  }
  startEmote(a) {
    if (!a || this.emote) return false; const dur = [1.9, 2.05, 1.8, 2.2, 2.1, 1.8, 1.95, 1.85][a.look] || 1.9; this.prepareEmoteProps(a);
    this.emote = { seatId: a.seatId, look: a.look, t0: this.clock, dur }; this.emoteNextSpawn = {}; this.emoteLog.push({ phase: 'start', seat: a.seatId, look: a.look, at: +this.clock.toFixed(2) });
    return true;
  }
  endEmote(reason = 'done') {
    if (!this.emote) return; const a = this.actors.get(this.emote.seatId); if (a && a.cup) a.cup.visible = false;
    this.emoteLog.push({ phase: 'end', seat: this.emote.seatId, look: this.emote.look, at: +this.clock.toFixed(2), reason }); this.emote = null; this.emoteNextAt = this.clock + this._gap();
  }
  tickEmoteSchedule(t) {
    const st = this.state; const waiting = !!(st && st.phase === 'play' && st.turn != null && st.turn >= 0 && st.turn !== st.you);
    if (!waiting) { if (this.emote) this.endEmote('not-waiting'); if (this.wasWaiting) { this.wasWaiting = false; } this.emoteNextAt = Math.max(this.emoteNextAt, t + 1); return; }
    if (!this.wasWaiting) { this.wasWaiting = true; this.emoteNextAt = t + this._gap(); }
    if (this.emote) { if (t >= this.emote.t0 + this.emote.dur) { this.endEmote('done'); return; } const a = this.actors.get(this.emote.seatId), s = a && a.seat; if (!a || !s || s.folded || s.inHand === false || s.allin) this.endEmote('actor-busy'); return; }
    if (t < this.emoteNextAt) return;
    const cands = [...this.actors.values()].filter(a => { const s = a.seat; return s && a.seatId !== st.turn && s.inHand !== false && !s.folded && !s.allin && !a.climbing && !Object.keys(a.fx).length; });
    if (!cands.length) { this.emoteNextAt = t + .8; return; }
    // 同一角色不连续霸占：优先挑上一位以外的，保持八种动作轮着来
    let pool = cands; if (this.emoteLog.length) { const last = this.emoteLog[this.emoteLog.length - 1]; const others = cands.filter(a => a.seatId !== last.seat); if (others.length) pool = others; }
    this.startEmote(pool[Math.floor(this._rand() * pool.length) % pool.length]);
  }
  addEmoteParticle(kind, pos, vel, opt = {}) { if (this.emoteParticles.length >= 150) return; this.emoteParticles.push({ kind, pos: pos.clone(), vel: vel.clone(), age: 0, life: opt.life || .6, size: opt.size || .04, color: opt.color || '#ffd45a', gravity: opt.gravity == null ? -3 : opt.gravity, drag: opt.drag == null ? 1 : opt.drag, aspect: opt.aspect || 1, rot: opt.rot || 0, spin: opt.spin || 0, flutter: !!opt.flutter }); }
  emitEmoteParticles(a, el) {
    const home = a.home, yaw = a.yaw, V = (x, y, z) => new THREE.Vector3(x, y, z);
    if (a.look === 0) { for (const [i, at] of [.58, .76].entries()) { if (!this.emoteNextSpawn['glint' + i] && el >= at) { this.emoteNextSpawn['glint' + i] = 1; this.addEmoteParticle('dot', V(home.x - .57, 1.43, home.z + .63), V(-.15 + i * .12, .48, .15), { size: .062, life: .48, gravity: -.4, color: i ? '#fff7d0' : '#ffe066' }); } } }
    if (a.look === 2) { const times = [.46, .86, 1.24, 1.56]; for (let i = 0; i < times.length; i++) if (!this.emoteNextSpawn['seed' + i] && el >= times[i]) { this.emoteNextSpawn['seed' + i] = 1; const side = (i % 2 ? 1 : -1); this.addEmoteParticle('dot', V(home.x + .2 * side, 1.66, home.z + .74), V(.62 * side + .18, 1.0 + i * .06, .62), { size: .072, life: .62, gravity: -3.1, color: i % 2 ? '#30201b' : '#775335', aspect: 1.5 }); } }
    if (a.look === 3) { const times = [.46, .56, .66, .77, .89, 1.02]; const cols = ['#ff5f9e', '#ffd45a', '#45d1c3', '#ff8b5e', '#b88cff', '#fff4dc']; for (let i = 0; i < times.length; i++) if (!this.emoteNextSpawn['hanky' + i] && el >= times[i]) { this.emoteNextSpawn['hanky' + i] = 1; const spread = i - 2.5; this.addEmoteParticle('cloth', V(home.x + .78, 1.38, home.z + .36), V(.55 + spread * .16, 1.72 + (i % 2) * .22, .28), { size: .36 + .045 * (i % 3), life: 1.32, gravity: -1.25, drag: .984, color: cols[i], aspect: .78 + (i % 2) * .30, rot: .3 * i, spin: (i % 2 ? 1 : -1) * (2.2 + i * .25), flutter: true }); } }
    if (a.look === 4) { for (let i = 0; i < 4; i++) if (!this.emoteNextSpawn['steam' + i] && el >= .72 + i * .22) { this.emoteNextSpawn['steam' + i] = 1; this.addEmoteParticle('dot', V(home.x + .46 + i * .045, 1.48 + i * .05, home.z + .68), V(-.1 + i * .05, .52, .12), { size: .085 + i * .014, life: .68, gravity: .22, drag: .975, color: '#fffaf0' }); } }
    if (a.look === 5 && !this.emoteNextSpawn['pip'] && el >= .84) { this.emoteNextSpawn['pip'] = 1; const targets = [...this.actors.values()].filter(x => x.seatId !== a.seatId && x.seat && x.seat.inHand !== false && !x.seat.folded).sort((p, q) => q.home.x - p.home.x); const tar = targets[0] || a; const dx = tar.home.x - home.x, dz = tar.home.z - home.z, L = Math.hypot(dx, dz) || 1; this.addEmoteParticle('dot', V(home.x + .54, 1.84, home.z + .56), V(dx / L * 3.3 + .18, dz / L * 3.3, 1.15), { size: .092, life: Math.min(1.1, L / 3.3 * .72), gravity: -3.1, drag: 1, color: '#24141c', aspect: 1.55, spin: 6 }); }
    if (a.look === 7) { const at = .28 + (this.emoteNextSpawn.sparkN || 0) * .085; if ((this.emoteNextSpawn.sparkN || 0) < 15 && el >= at) { const i = this.emoteNextSpawn.sparkN = (this.emoteNextSpawn.sparkN || 0) + 1; const cols = ['#ffe066', '#59e0d2', '#ff86ad', '#fff4dc']; this.addEmoteParticle('dot', V(home.x + (this._rand() - .5) * .38, 1.04 + this._rand() * .18, home.z + .68), V((this._rand() - .5) * 1.25, .75 + this._rand() * .7, .16), { size: .048 + this._rand() * .03, life: .42 + this._rand() * .2, gravity: -2.1, color: cols[i % 4], aspect: 1 + (i % 2) * .45, spin: 8 }); } }
  }
  tickEmoteFx(t, dt) {
    const em = this.emote, a = em && this.actors.get(em.seatId); if (em && a) { const el = t - em.t0; if (el >= 0 && el <= em.dur) this.emitEmoteParticles(a, el); if (a.cup) { const u = clamp((el - .22) / .5), v = clamp((el - (em.dur - .5)) / .4); a.cup.visible = el > .24 && v < 1; } }
    const dots = this.emoteParticles.filter(p => p.kind === 'dot' && p.age < p.life), cloth = this.emoteParticles.filter(p => p.kind === 'cloth' && p.age < p.life);
    for (const p of this.emoteParticles) { p.age += dt; if (p.age >= p.life) continue; p.vel.y += p.gravity * dt; p.vel.multiplyScalar(Math.pow(p.drag, dt * 60)); p.pos.addScaledVector(p.vel, dt); if (p.kind === 'cloth') { p.pos.x += Math.sin(p.age * 8 + p.rot) * .32 * dt; p.rot += p.spin * dt; p.spin *= Math.pow(.45, dt); } else if (p.spin) p.rot += p.spin * dt; }
    this.emoteParticles = this.emoteParticles.filter(p => p.age < p.life);
    const dm = this._emoteDummy; let di = 0, ci = 0;
    for (const p of dots) { const k = 1 - Math.pow(p.age / p.life, 3); dm.position.copy(p.pos); dm.rotation.set(p.age * 5 + p.rot, p.age * 4, p.rot); dm.scale.set(p.size * k * p.aspect, p.size * k, p.size * k); dm.updateMatrix(); this.emoteDots.setMatrixAt(di, dm.matrix); this.emoteDots.setColorAt(di, this._emoteColor.set(p.color)); di++; }
    for (const p of cloth) { const k = 1 - Math.pow(clamp((p.age - p.life * .55) / (p.life * .45)), 2); dm.position.copy(p.pos); dm.rotation.set(.45 * Math.sin(p.age * 9 + p.rot), p.rot, .5 * Math.cos(p.age * 7 + p.rot)); dm.scale.set(p.size * p.aspect * k, p.size * k, 1); dm.updateMatrix(); this.emoteCloth.setMatrixAt(ci, dm.matrix); this.emoteCloth.setColorAt(ci, this._emoteColor.set(p.color)); ci++; }
    this.emoteDots.count = di; this.emoteDots.instanceMatrix.needsUpdate = true; if (this.emoteDots.instanceColor) this.emoteDots.instanceColor.needsUpdate = true; this.emoteCloth.count = ci; this.emoteCloth.instanceMatrix.needsUpdate = true; if (this.emoteCloth.instanceColor) this.emoteCloth.instanceColor.needsUpdate = true;
  }
  update(dt) {
    dt = min(max(dt || 0, 0), .08); this.clock += dt; const t = this.clock, st = this.state;
    this.smokingSet = new Set();
    if (st && st.phase === 'play' && st.turn != null) { const rem = this.deadlineClock - t; const ta = this.actors.get(st.turn); if (ta && rem < 6.2 && rem > -.1 && ta.seat && ta.seat.inHand !== false && !ta.seat.folded && !ta.seat.allin) this.smokingSet.add(st.turn); }
    if (this.forceSmokeSeat != null && this.actors.has(this.forceSmokeSeat)) this.smokingSet.add(this.forceSmokeSeat);
    this.tickEmoteSchedule(t);
    for (const a of this.actors.values()) this.tickActor(a, dt, t);    this.tickEmoteFx(t, dt);
    this.tickOctopus(t); this.tickGoose(t, dt); this.tickMoths(t, dt); this.tickSmoke(t); this.tickFly(t); this.tickSlipper(t, dt);
    // “盖”字坏了：偶尔抽风闪两下
    if (this.neonParts) for (const n of this.neonParts) { if (!n.broken) { n.mesh.material.opacity = 1; continue; } const ph = (t + .6) % 5.3; const off = (ph > 1.7 && ph < 1.8) || (ph > 1.9 && ph < 1.96) || (ph > 3.9 && ph < 3.99) || (ph > 4.07 && ph < 4.12); n.mesh.material.opacity = off ? .18 : .93 + .07 * sin(t * 43); }
    if (this.zzz) this.zzz.position.y = .6 + .07 * sin(t * 1.3); if (this.staffSign) this.staffSign.rotation.z = -.07 + .012 * sin(t * 1.1);
  }
  render() { this.renderer.render(this.scene, this.camera); }
  start() { if (this.running) return; this.running = true; let last = performance.now(); this._loop = (now) => { if (!this.running) return; const dt = min(.05, max(.001, (now - last) / 1000)); last = now; this.update(dt); this.render(); if (this.onFrame) this.onFrame(dt, this.clock); }; this.renderer.setAnimationLoop(this._loop); }
  stop() { this.running = false; this.renderer.setAnimationLoop(null); }
  step(dt) { this.update(dt); this.render(); }
  projectSeat(seatId) {
    const a = this.actors.get(seatId); if (!a) return null; const v = new THREE.Vector3(a.group.position.x, a.group.position.y + (a.anchorTop != null ? a.anchorTop : a.topH), a.group.position.z); v.project(this.camera);
    return { x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H, z: v.z, on: v.z < 1 && v.z > -1 };
  }
  projectPoint(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); return { x: (v.x + 1) / 2 * this.W, y: (1 - v.y) / 2 * this.H }; }
  projectBet(seatId) { const a = this.actors.get(seatId); if (!a) return null; const len = Math.hypot(a.home.x, a.home.z) || 1; return this.projectPoint(a.home.x / len * 1.711, TABLE_Y + .32, a.home.z / len * 1.711); }
  info() { const r = this.renderer.info; return { calls: r.render.calls, tris: r.render.triangles, geos: r.memory.geometries, textures: r.memory.textures, actors: this.actors.size, time: this.clock }; }
}
const CARD_CFG = [
  { y: .70, z: 1.38, rx: -.32 }, { y: .72, z: 1.21, rx: -.4 }, { y: .69, z: 1.11, rx: -.4 }, { y: .77, z: 1.28, rx: -.32 },
  { y: .73, z: 1.31, rx: -.3 }, { y: .685, z: 1.09, rx: -.47 }, { y: .74, z: 1.17, rx: -.38 }, { y: .78, z: 1.52, rx: -.22 },
];

