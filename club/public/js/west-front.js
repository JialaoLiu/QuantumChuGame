import { batchRoom } from './west-static.js?v=1218b';
// 西式赌场前厅：单人聚光灯选角 + 真三维赌场一角大厅。人物只穿 people.js 的赌场换装，全部哑光 Lambert。
import * as THREE from '../vendor/three.module.min.js';
import { makeCharacter, setPose } from './people.js';
const PI = Math.PI, TAU = PI * 2, { sin, cos, min, max, abs, hypot } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = { out: t => 1 - Math.pow(1 - t, 3), inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
const DOOR = { x: 4.72, z: .04 };

export class WestFront {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.id = 'westFront'; this.canvas.className = 'west-front-canvas';
    document.getElementById('app').appendChild(this.canvas);
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#24141d');
    this.scene.fog = new THREE.FogExp2('#24141d', .018);
    this.camera = new THREE.PerspectiveCamera(29, 1, .1, 80);
    this.h = innerHeight; this.w = innerWidth; this.time = 0; this.last = performance.now(); this.mode = 'pick';
    this.actors = new Map(); this.leavers = []; this.pick = null; this.leftPick = []; this.greetQueue = []; this.activeGreet = null;
    this.safe = { top: 54, bottom: 128 }; this._look = new THREE.Vector3(0, 1.5, 0); this._camFrom = null; this._camTo = null;
    this.build(); batchRoom(this.scene); this.resize(); this.show(); this._raf = t => this.loop(t); requestAnimationFrame(this._raf);
  }
  lam(c, o = {}) { return new THREE.MeshLambertMaterial({ color: c, ...o }); }
  box(w, h, d, c, x, y, z, parent = this.scene, o = {}) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.lam(c, o)); m.position.set(x, y, z); parent.add(m); return m; }
  cyl(rt, rb, h, c, x, y, z, seg = 16, parent = this.scene, o = {}) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), this.lam(c, o)); m.position.set(x, y, z); parent.add(m); return m; }
  ball(r, c, x, y, z, parent = this.scene, o = {}) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), this.lam(c, o)); m.position.set(x, y, z); parent.add(m); return m; }
  textPlane(text, sub, w, h, x, y, z, bg = '#103b32', fg = '#ffe9ad') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = '#efc55b'; g.lineWidth = 14; g.strokeRect(10, 10, cv.width - 20, cv.height - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.font = '900 ' + (sub ? 76 : 88) + 'px Smile, Noto, sans-serif'; g.fillText(text, cv.width / 2, sub ? cv.height * .4 : cv.height * .52);
    if (sub) { g.font = '700 34px Noto, sans-serif'; g.fillStyle = '#ffe0a0'; g.fillText(sub, cv.width / 2, cv.height * .75); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(x, y, z); this.scene.add(m); return m;
  }
  build() {
    const S = this.scene;
    S.add(new THREE.HemisphereLight(0xfff0d6, 0x311c21, 1.55));
    const warm = new THREE.DirectionalLight(0xffe1b0, 1.55); warm.position.set(2.4, 6.2, 7.5); S.add(warm);
    const fill = new THREE.DirectionalLight(0xffd8c8, .55); fill.position.set(-5, 3.4, 5); S.add(fill);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 24), this.lam(0x4a2229)); floor.rotation.x = -PI / 2; floor.position.set(0, 0, 0); S.add(floor);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(5.9, 48), this.lam(0x702b39)); rug.rotation.x = -PI / 2; rug.position.set(.27, .008, .25); rug.scale.set(1.36, .62, 1); S.add(rug);
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.42, 5.58, 48), this.lam(0xf0c45c)); ring.rotation.x = -PI / 2; ring.position.set(.27, .012, .25); ring.scale.set(1.36, .62, 1); S.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(4.75, 4.84, 48), this.lam(0x2b846c)); ring2.rotation.x = -PI / 2; ring2.position.set(.27, .013, .25); ring2.scale.set(1.36, .62, 1); S.add(ring2);
    // 后墙：深绿墙布 + 胡桃木护墙板 + 奶油/黄铜线
    this.box(32, 11, .36, 0x183e39, 0, 4.9, -4.95);
    this.box(32, 2.35, .46, 0x4b2a25, 0, 1.06, -4.75);
    this.box(32, .13, .53, 0xdca84d, 0, 2.3, -4.72);
    this.box(32, .08, .54, 0xf6d98c, 0, 2.41, -4.7);
    for (let x = -13; x <= 13; x += 2.6) { this.box(.2, 5, .12, 0x5d332a, x, 5.0, -4.72); this.box(.07, 5, .15, 0xc18a42, x + .14, 5.0, -4.68); }
    for (const x of [-9.8, -6.8, 7.9, 10.9]) { this.ball(.13, 0xffe6a1, x, 5.2, -4.58, S, { emissive: 0x93541e, emissiveIntensity: .8 }); this.box(.52, .14, .22, 0xce9b46, x, 5.03, -4.6); }
    // 吧台：酒柜暖光、各色酒瓶、厚木台面和黄铜脚环
    this.box(8.6, 4.25, .26, 0x38201c, .1, 2.25, -4.25);
    this.box(7.8, 3.05, .09, 0x6d2633, .1, 2.65, -4.1, S, { emissive: 0x32101a, emissiveIntensity: .22 });
    for (const y of [1.2, 2, 2.8, 3.6, 4.25]) { this.box(8.15, .11, .42, 0x623729, .1, y, -3.97); this.box(8.15, .035, .065, 0xe0ad55, .1, y + .04, -3.75); }
    const bottleCols = [0xd94a4a, 0xf0b13c, 0x49b287, 0x479bd1, 0xf28a54, 0xb478df];
    for (let row = 0; row < 4; row++) for (let i = 0; i < 14; i++) { const x = -3.5 + i * .54 + (row % 2) * .12, h = .31 + ((i * 3 + row) % 4) * .06; this.cyl(.085, .105, h, bottleCols[(i + row * 2) % bottleCols.length], x, 1.27 + row * .8 + h / 2, -3.9, 8); this.cyl(.035, .042, .15, 0xffe7a5, x, 1.27 + row * .8 + h + .07, -3.9, 7); }
    this.box(8.9, .26, 1.05, 0x6b3c2f, .1, 1.35, -2.55); this.box(9.15, .13, 1.18, 0xf0c474, .1, 1.53, -2.52);
    const brass = this.cyl(.055, .055, 8.55, 0xf0bd58, .1, .58, -1.97, 12); brass.rotation.z = PI / 2;
    for (const x of [-3.4, -1.75, -.1, 1.55, 3.2]) { const post = this.cyl(.04, .04, .38, 0xe0a94b, x, .36, -1.97, 8); post.rotation.x = .24; this.cyl(.23, .26, .12, 0x7b1f34, x, .94, -1.56, 16); this.cyl(.07, .07, .78, 0xe0a94b, x, .52, -1.56, 10); }
    // 招牌和吊灯
    this.sign = this.textPlane('掀盖俱乐部', '赌 场 大 厅', 3.4, 1.28, 1.45, 4.42, -4.6);
    const ch = new THREE.Group(); ch.position.set(2.1, 5.35, -1.6); S.add(ch); this.cyl(.035, .035, 2.7, 0x2c1c19, 0, 1.4, 0, 8, ch);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(.86, .075, 8, 28), this.lam(0xf0c35c, { emissive: 0x6c3b10, emissiveIntensity: .4 })); hoop.rotation.x = PI / 2; ch.add(hoop);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.ball(.105, 0xffe9a8, cos(a) * .8, -.02 - (i % 2) * .13, sin(a) * .8, ch, { emissive: 0xe0a13e, emissiveIntensity: 1.2 }); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.12), this.lam(0xffe6a0, { emissive: 0xd69a3c, emissiveIntensity: .9 })); gem.position.set(cos(a) * .78, -.3, sin(a) * .78); gem.scale.y = 1.5; ch.add(gem); }
    const glow = new THREE.PointLight(0xffc36a, 24, 12, 1.7); glow.position.set(2.1, 4.6, -1.2); S.add(glow);
    // 大厅右侧入口：新客从这里走进来，离开也走这里
    for (const dx of [-.63, .63]) this.box(.22, 3.05, .34, 0x5c3026, DOOR.x + dx, 1.53, -.42);
    this.box(1.52, .24, .38, 0x5c3026, DOOR.x, 3.07, -.42); this.box(1.3, .07, .39, 0xf3cc78, DOOR.x, 2.955, -.41);
    this.box(1.03, 2.72, .1, 0xf1ae50, DOOR.x, 1.4, -.51, S, { emissive: 0x8d4f17, emissiveIntensity: .75 });
    this.box(.075, 2.6, .15, 0xf9df99, DOOR.x, 1.4, -.46); this.ball(.065, 0xfff4bf, DOOR.x + .33, 1.36, -.35);
    this.textPlane('入口', '', .74, .27, DOOR.x, 2.72, -.255, '#7f2335', '#fff1ba');
    // 牌桌：只在大厅开局转场用，主牌桌由 ClubScene 接管
    this.seatTable = new THREE.Group(); this.seatTable.scale.set(.7, 1, .7); S.add(this.seatTable);
    const felt = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 2.92, .18, 56), this.lam(0x176b56)); felt.position.set(0, 1.05, .72); felt.scale.z = .61; this.seatTable.add(felt);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.94, .15, 12, 64), this.lam(0x7a432d)); rim.rotation.x = PI / 2; rim.position.set(0, 1.08, .72); rim.scale.y = .61; this.seatTable.add(rim);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(2.46, .035, 8, 64), this.lam(0xf4cf72)); inner.rotation.x = PI / 2; inner.position.set(0, 1.15, .72); inner.scale.y = .61; this.seatTable.add(inner);
    this.seatTable.visible = false;
    for (const z of [-.62, .72, 2.06]) { const c = this.ball(1.05, 0x37201d, 0, .13, z, this.seatTable); c.scale.set(1, .24, 1); }
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h; this.renderer.setPixelRatio(min(devicePixelRatio || 1, w<h ? 1.25 : 1.5)); this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    if (this.mode !== 'lobby' && this.mode !== 'seat') this.snapCam();
  }
  show() { this.canvas.style.display = 'block'; }
  hide() { this.canvas.style.display = 'none'; }
  setSafeArea(top, bottom) { this.safe.top = top; this.safe.bottom = bottom; }
  player(look, x = 0, z = 0) {
    const fig = makeCharacter(look, { outfit: 'casino' }); fig.group.scale.setScalar(.88); fig.group.position.set(x, 0, z); this.scene.add(fig.group);
    return { fig, look, x, z, qx: x, qz: z, rot: 0, mode: 'idle', t0: this.time, greetStart: 0, greetDur: 1.45, needGreet: false, leaving: false, stride: 0 };
  }
  kill(a) { if (!a) return; this.scene.remove(a.fig.group); }
  clearLobbyActors() { for (const a of this.actors.values()) this.kill(a); this.actors.clear(); this.greetQueue.length = 0; this.activeGreet = null; }
  setPick(look, dir = 0, instant = false) {
    const switched = this.mode !== 'pick'; this.mode = 'pick'; this.hideTable(); if (this.sign) this.sign.visible = false;
    if (switched) { this.clearLobbyActors(); this.leftPick.forEach(a => this.kill(a)); this.leftPick = []; if (this.pick) { this.kill(this.pick); this.pick = null; } this.snapCam(); }
    if (!this.pick) { const a = this.player(look, 0, 0); a.mode = 'greet'; a.greetStart = this.time - .08; this.pick = a; this.show(); return; }
    if (this.pick.look === look && !instant) return;
    if (instant || !dir) { this.kill(this.pick); const a = this.player(look, 0, 0); this.pick = a; this.show(); return; }
    const old = this.pick; old.mode = 'exit'; old.exitDir = -dir; old.leaving = true; this.leftPick.push(old);
    const a = this.player(look, 7.5 * dir, 0); a.qx = 0; a.qz = 0; a.mode = 'enter'; a.needGreet = true; this.pick = a; this.show();
  }
  hideTable() { if (this.seatTable) this.seatTable.visible = false; }

  slotFor(i, n) {
    const seats=this._lobbySeats, you=this._lobbyYou;
    if(seats&&you!=null&&seats.some(s=>s.id===you)){
      const s=seats[i], portrait=this.w<this.h;
      if(s.id===you)return {x:0,z:portrait?.28:.36,scale:portrait?(n<=3?.75:.56):.9};
      const others=seats.filter(v=>v.id!==you), j=Math.max(0,others.findIndex(v=>v.id===s.id)), layer=Math.floor(j/2), side=j%2===0?-1:1;
      if (portrait && n>=6) return {x:side*(.88+.635*layer),z:0,scale:.315};
      const gap=portrait?(n<=3?1.55:.81):n>=7?1.16:n>=5?1.32:1.48;
      return {x:side*gap*(layer+1),z:.05+layer*(portrait?.22:.12),scale:portrait?(n>=6?.4:.48):n>=7?.62:n>=5?.72:.8};
    }
    const wide = this.h < 500;
    const cfg = wide ? { 5: [1.84,.84], 6: [1.8,.82], 7: [1.64,.78], 8: [1.52,.74] } : { 5: [1.82,.82], 6: [1.72,.77], 7: [1.5,.69], 8: [1.27,.63] };
    const c = cfg[n]; const gap = c ? c[0] : 1.86, scale = c ? c[1] : .88;
    return { x: (i - Math.max(0, n - 1) / 2) * gap, z: .15, scale };
  }
  syncLobby(seats, opts = {}) {
    if (this.mode !== 'lobby') { this.mode = 'lobby'; this.hideTable(); if (this.sign) this.sign.visible = true; if (this.pick) { this.kill(this.pick); this.pick = null; } this.leftPick.forEach(a => this.kill(a)); this.leftPick = []; this.clearLobbyActors(); this.snapCam(); }
    this._lobbySeats=seats;this._lobbyYou=opts.you??null;
    const now = this.time, desired = new Map(seats.map(s => [s.id, s])), added = [], removed = [], n = seats.length;
    for (const [id, a] of [...this.actors]) if (!desired.has(id)) {
      if (!a.leaving) { a.leaving = true; a.mode = 'leave'; a.qx = DOOR.x; a.qz = DOOR.z; if (this.activeGreet && this.activeGreet.id === id) { this.activeGreet = null; a.mode = 'leave'; } removed.push({ id, name: a.name }); }
    }
    seats.forEach((s, i) => {
      let a = this.actors.get(s.id), slot = this.slotFor(i, n);
      const replacing = a && !a.leaving && a.look !== s.look;
      if (replacing && s.id===opts.you) {
        if(this.swap)this.kill(this.swap.old);
        this.swap={old:a,start:now,dir:this.swapDirection||1};
        this.actors.delete(s.id); a=null;
      }
      if (a && (a.leaving || a.look !== (((s.look | 0) % 8 + 8) % 8) || a.name !== s.name)) { this.kill(a); this.actors.delete(s.id); a = null; }
      if (!a) {
        const direct = replacing || !!opts.instantAll || !!opts.choosing && s.id === opts.you || (opts.initial && s.id !== opts.you);
        a = this.player(s.look, direct ? slot.x : DOOR.x, direct ? slot.z : DOOR.z); a.scale = slot.scale; a.id = s.id; a.name = s.name; a.look = ((s.look | 0) % 8 + 8) % 8; a.slotFront = slot.front;
        if (direct || opts.quiet) { a.mode = 'idle'; a.qx = slot.x; a.qz = slot.z; a.quiet = true; } else { a.mode = 'enter'; a.qx = slot.x; a.qz = slot.z; a.needGreet = true; added.push({ id: s.id, name: s.name, look: a.look }); }
        this.actors.set(s.id, a);
      } else {
        a.slotFront = slot.front; a.scale = slot.scale; const moved = Math.hypot(a.x - slot.x, a.z - slot.z) > .035; a.qx = slot.x; a.qz = slot.z; if (moved && (a.mode === 'idle' || a.mode === 'walk')) a.mode = 'walk';
      }
    });
    for (const item of added) this.greetQueue.push(item.id);
    return { added, removed };
  }
  beginSeating(seats, done) {
    this.mode = 'seat'; this.seatT = this.time; this._seatFired = false; this.seatDone = done || (() => {}); if(this.swap){this.kill(this.swap.old);this.swap=null}
    this.seatTable.visible = false; this.greetQueue.length = 0; this.activeGreet = null;
    this._camFrom = { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z, tx: this._look.x, ty: this._look.y, tz: this._look.z, fov: this.camera.fov };
    this._camTo = { x: 0, y: this.w<this.h?6:3.35, z: this.w<this.h?17:9.5, tx: 0, ty: .98, tz: .48, fov: 34 };
    const n = seats.length, list = [...this.actors.values()].filter(a => !a.leaving);
    list.forEach((a, i) => {
      let slot; if (n <= 1) slot = { x: 0, z: 2.38 }; else { const ang = -2.45 + (i / (n - 1)) * 4.9; slot = { x: Math.sin(ang) * 2.72, z: .72 + Math.cos(ang) * 1.62 }; }
      a.scale=Math.max(.7,a.scale);
      a.mode = 'seat'; a.qx = slot.x; a.qz = slot.z; a.needGreet = false; a.t0 = this.time;
    });
  }
  snapCam() {
    if (this.mode === 'pick') { const h = this.h || innerHeight; this.camera.position.set(0, h < 500 ? 1.05 : 1.22, innerWidth < h ? 12 : h < 500 ? 7.6 : 7.25); this._look.set(0, h < 500 ? 1.52 : 1.55, 0); this.camera.fov = h < 500 ? 27 : 29; }
    else if (this.mode === 'lobby') this.cameraLobby(1);
    this.camera.aspect = (this.w || innerWidth) / (this.h || innerHeight); this.camera.updateProjectionMatrix(); this.camera.lookAt(this._look);
  }
  cameraLobby(k = 1) {
    const h = this.h, w = this.w, top = this.safe.top || 0, bottomY = h - (this.safe.bottom || 0), center = (top + bottomY) / 2, dy = h / 2 - center;
    const count = this.actors.size, portrait = w < h && w < 600; const goalZ = portrait ? ([...this.actors.values()].some(a=>a.leaving) ? 44 : count <= 3 ? 17 : count >= 8 ? 28 : 25.5) : h < 500 ? 11.0 : count >= 7 ? 11.25 : count >= 5 ? 11.05 : 10.8, z = this.lobbyZ = (this.lobbyZ ?? goalZ) + (goalZ - (this.lobbyZ ?? goalZ))*.14, camY = portrait ? 4.7 : 2.18, fov = 31, ppu = h / (2 * z * Math.tan(fov * PI / 360));
    const targetY = 1.2 - dy / ppu; const pos = { x: 0, y: camY, z }, look = { x: 0, y: targetY, z: 0 };
    if (k >= 1) { this.camera.position.set(pos.x, pos.y, pos.z); this._look.set(look.x, look.y, look.z); } else { this.camera.position.lerp(new THREE.Vector3(pos.x, pos.y, pos.z), k); this._look.lerp(new THREE.Vector3(look.x, look.y, look.z), k); }
    this.camera.fov = fov; this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.camera.lookAt(this._look);
  }
  poseWalk(a, pose, t, dt) {
    const dx = a.qx - a.x, dz = a.qz - a.z, dist = Math.hypot(dx, dz), sp = a.mode === 'enter' ? 3.4 : a.mode === 'seat' ? 3.15 : a.mode === 'leave' || a.mode === 'exit' ? 3.6 : 2.75;
    if (dist < .035) { a.x = a.qx; a.z = a.qz; if (a.mode === 'leave' || a.mode === 'exit') return false; a.mode = 'idle'; return true; }
    const step = Math.min(dist, sp * dt); a.x += dx / dist * step; a.z += dz / dist * step; a.stride += step * 4.6;
    const wantRot = (a.mode === 'leave' || a.mode === 'exit') ? Math.atan2(a.exitDir || dx, 0) : a.mode === 'seat' ? Math.atan2(-a.x, .72 - a.z) : Math.atan2(dx, dz);
    a.rot += wrap(wantRot - a.rot) * Math.min(1, dt * 9);
    const sw = Math.sin(a.stride), bounce = Math.abs(Math.sin(a.stride)) * .026; pose.armL.x += sw * .42; pose.armR.x -= sw * .42; pose.headRoll += sw * .035; pose.lookX = 0; pose.lookY = 0; return { bounce };
  }
  poseLobbyActor(a, dt, t, pose) {
    let y = 0;
    if (a.mode === 'enter' || a.mode === 'walk' || a.mode === 'leave' || a.mode === 'seat' || a.mode === 'exit') {
      const r = this.poseWalk(a, pose, t, dt);
      if (r === false) { this.kill(a); if(this.actors.get(a.id)===a)this.actors.delete(a.id); return null; }
      if (r && r.bounce) y += min(.032, r.bounce);
      if (a.mode === 'seat') { const k = Math.min(1, dt * 8); a.rot += wrap(Math.atan2(-a.x, .72 - a.z) - a.rot) * k; pose.headPitch -= .035; pose.armL.z -= .08; pose.armR.z += .08; }
    } else {
      a.rot += wrap(0 - a.rot) * Math.min(1, dt * 5);
      const breath = sin(t * 1.25 + a.look * 1.6); y = Math.max(0, .006 + breath * .006);
      pose.armL.x += breath * .022; pose.armR.x -= breath * .022; pose.headRoll += sin(t * .48 + a.look) * .022; pose.lookX = sin(t * .55 + a.look * 1.1) * .22; pose.lookY = sin(t * .8 + a.look) * .07; pose.blink = ((t + a.look * .37) % (2.8 + a.look * .11)) < .11;
    }
    if (a.mode === 'greet') {
      const g = t - a.greetStart, u = g / a.greetDur, w = clamp(u / .18) * clamp((1 - u) / .24);
      if (g >= a.greetDur) { a.mode = Math.hypot(a.x - a.qx, a.z - a.qz) > .04 ? 'walk' : 'idle'; this.activeGreet = null; } else { pose.armR.x += -.22 * w; pose.armR.z += (.72 + .54 * sin(g * 11.5)) * w; pose.headRoll += .07 * sin(g * 5.2) * w; pose.lookX += .12 * w; pose.headPitch += -.035 * w; }
    }
    if (y > .047) y = .047;
    return y;
  }
  posePickActor(a, dt, t, pose) {
    let y = 0;
    if (a.mode === 'enter' || a.mode === 'exit') {
      if (a.mode === 'exit') { const dx = a.exitDir * 8.4 - a.x; if (Math.abs(dx) < .08) return null; const step = Math.sign(dx) * Math.min(Math.abs(dx), 7.3 * dt); a.x += step; a.stride += Math.abs(step) * 4.5; a.rot = a.exitDir > 0 ? PI / 2 : -PI / 2; }
      else { const dx = a.qx - a.x, dist = Math.abs(dx); if (dist < .035) { a.x = 0; a.mode = 'greet'; a.greetStart = t; a.needGreet = false; this.activeGreet = null; return 0; } const step = Math.sign(dx) * Math.min(dist, 5.2 * dt); a.x += step; a.stride += Math.abs(step) * 4.5; a.rot = dx > 0 ? PI / 2 : -PI / 2; }
      const sw = Math.sin(a.stride); pose.armL.x += sw * .48; pose.armR.x -= sw * .48; pose.headRoll += sw * .04; y = Math.min(.035, Math.abs(Math.sin(a.stride)) * .03); pose.lookX = 0; pose.lookY = 0;
    } else if (a.mode === 'greet') {
      const g = t - a.greetStart, u = g / 1.6, w = clamp(u / .15) * clamp((1 - u) / .22);
      if (u >= 1) { a.mode = 'idle'; a.rot = 0; } else { a.rot = lerp(a.rot, 0, Math.min(1, dt * 9)); pose.armR.x += -.18 * w; pose.armR.z += (.75 + .55 * sin(g * 11)) * w; pose.headRoll += .075 * sin(g * 5.1) * w; pose.lookX += .08 * w; pose.lookY -= .03 * w; }
      y = Math.max(0, .006 + sin(t * 1.25 + a.look) * .006);
    } else {
      a.rot += wrap(sin(t * .5 + a.look) * .11 - a.rot) * Math.min(1, dt * 4); y = Math.max(0, .006 + sin(t * 1.25 + a.look * 1.6) * .006); pose.armL.x += sin(t * 1.25 + a.look) * .022; pose.armR.x -= sin(t * 1.25 + a.look) * .022; pose.lookX = sin(t * .55 + a.look * 1.1) * .23; pose.lookY = sin(t * .8 + a.look) * .07; pose.headRoll += sin(t * .48 + a.look) * .03; pose.blink = ((t + a.look * .37) % (2.8 + a.look * .11)) < .11;
    }
    return min(.045, y);
  }
  updateActorVisual(a, y, pose) { a.fig.group.position.set(a.x, y, a.z); a.fig.group.rotation.set(0, a.rot, 0); a.fig.group.scale.setScalar(a.scale || .88); setPose(a.fig, pose); a.poseOpen = pose.open; a.y = y; }
  loop(now) {
    requestAnimationFrame(this._raf); const dt = Math.min(.05, Math.max(.001, (now - this.last) / 1000 || .016)); this.last = now; this.time += dt; const t = this.time; if (document.hidden || this.canvas.style.display === 'none') return;
    if (this.mode === 'pick') {
      if (this.h !== innerHeight || this.w !== innerWidth) { this.resize(); } this.snapCam();
      for (let i = this.leftPick.length - 1; i >= 0; i--) { const a = this.leftPick[i]; const pose = this.blankPose(t, a.look); const y = this.posePickActor(a, dt, t, pose); if (y == null) { this.kill(a); this.leftPick.splice(i, 1); } else this.updateActorVisual(a, y, pose); }
      if (this.pick) { const a = this.pick, pose = this.blankPose(t, a.look); const y = this.posePickActor(a, dt, t, pose) || 0; this.updateActorVisual(a, y, pose); }
      this.camera.position.x += ((this.pick ? this.pick.x * -.06 : 0) - this.camera.position.x) * Math.min(1, dt * 2.4); this.camera.lookAt(this._look);
    } else if (this.mode === 'lobby' || this.mode === 'seat') {
      if (this.h !== innerHeight || this.w !== innerWidth) this.resize();
      if (this.mode === 'lobby') {
        this.cameraLobby(1);
        if (!this.activeGreet && this.greetQueue.length) { const id = this.greetQueue.shift(), a = this.actors.get(id); if (a && !a.leaving && a.mode === 'idle' && a.needGreet) { a.mode = 'greet'; a.greetStart = t; a.needGreet = false; this.activeGreet = { id }; } else if (a && a.mode !== 'idle' && !a.leaving) this.greetQueue.push(id); }
        for (const a of [...this.actors.values()]) { const pose = this.blankPose(t, a.look); const y = this.poseLobbyActor(a, dt, t, pose); if (y == null) continue; this.updateActorVisual(a, y, pose);
          if(this.swap && a.id===this._lobbyYou){
            const {old,start,dir}=this.swap,u=clamp((t-start)/.6);
            old.fig.group.position.x=-dir*Math.min(1,u*2)*1.25;
            old.fig.group.scale.setScalar(old.scale*Math.max(0,1-2*u));
            a.fig.group.position.x=dir*Math.min(1,2-2*u)*1.25;
            a.fig.group.scale.setScalar(a.scale*Math.max(0,2*u-1));
            if(u>=1){this.kill(old);this.swap=null}
          }
        }
      } else {
        const u = clamp((t - this.seatT) / 1.2), e = ease.inOut(u), f = this._camFrom, d = this._camTo; if (f && d) { this.camera.position.set(lerp(f.x, d.x, e), lerp(f.y, d.y, e), lerp(f.z, d.z, e)); this._look.set(lerp(f.tx, d.tx, e), lerp(f.ty, d.ty, e), lerp(f.tz, d.tz, e)); this.camera.fov = lerp(f.fov, d.fov, e); this.camera.updateProjectionMatrix(); this.camera.lookAt(this._look); }
        for (const a of [...this.actors.values()]) { const pose = this.blankPose(t, a.look); const y = this.poseLobbyActor(a, dt, t, pose); if (y == null) continue; this.updateActorVisual(a, y, pose); }
        this.seatTable.visible=u>.6;
        this.seatTable.position.y=-1.3*(1-ease.inOut(clamp((u-.6)/.4)));
        if (u >= 1 && !this._seatFired) { this._seatFired = true; this.seatDone(); }
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
  blankPose(t, look) { return { open: 0, lookX: 0, lookY: 0, headPitch: 0, headRoll: 0, headYaw: 0, armL: { x: 0, y: 0, z: 0 }, armR: { x: 0, y: 0, z: 0 }, blink: t % 3.1 < .1, cross: 0 }; }
  projectLobby() {
    const out = {}; for (const [id, a] of this.actors) { if (a.leaving) continue; const v = new THREE.Vector3(a.x, (a.y || 0) + 2.86 * (a.scale || .88), a.z).project(this.camera); out[id] = { x: (v.x + 1) / 2 * this.w, y: (1 - v.y) / 2 * this.h, greet: a.mode === 'greet', entering: a.mode === 'enter' }; } return out;
  }
  debugState() { return { mode: this.mode, actors: [...this.actors.values()].map(a => ({ id: a.id, look: a.look, mode: a.mode, leaving: a.leaving, x: a.x, z: a.z, y: a.y || 0, open: a.poseOpen || 0, material: a.fig.body.material.type })), pick: this.pick ? { look: this.pick.look, mode: this.pick.mode, material: this.pick.fig.body.material.type } : null }; }
}