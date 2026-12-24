import * as THREE from 'three';
import './light.js';
import * as prep from './prep.js';
import { Fluid, flameMesh, AREA } from './fluid.js';
import { bakeTextures, woodMaterial, plainWood, sourceMaterial, SLOTS, SEG } from './wood.js';
import { Fire, initPhysics, MAX_LOGS } from './fire.js';
import { Sound } from './audio.js';
import { Post } from './post.js';
import { Stranger } from './people.js';
import { Outside, thumbnails } from './outside.js';
import { g, on, start } from './bridge.js';
import { UI } from './ui.js';
import { Arena } from './fight.js';
import { Flight } from './space.js';
import { WorldMap } from './map.js';
import { dev } from './dev.js';
import { asset } from './asset.js';
import { Mix } from './mix.js';
import { ground, stones, coals, wall, Door, Sparks } from './props.js';
import { Stock } from './stock.js';
import { Still, size as bench, weigh } from './still.js';

const $ = (s) => document.querySelector(s), canvas = $('#c');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const touch = matchMedia('(pointer:coarse)').matches;
const args = new URLSearchParams(location.search);
// pr 是场景的清晰度，可以随机器快慢变；画布固定按屏幕高清输出
const QS = [{ lite: 1, grid: 192, detail: 3, iter: 14, pr: 1.6, low: 1.25, msaa: 4, shadow: 512 }, { grid: 256, detail: 3, iter: 28, pr: 2, low: 1.4, msaa: 4, shadow: 1024 }, { grid: 320, detail: 3, iter: 34, pr: 2, low: 1.6, msaa: 4, shadow: 1024 }];

const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setClearColor(0, 1);
canvas.addEventListener('webglcontextrestored', () => { try { bakeTextures(r, tex); out.dirty = 3; r.shadowMap.needsUpdate = true; resize(); } catch { /* 还没搭好，后面自己会烘 */ } }); // 平板会回收后台网页的显存：原地重烘，不刷新页面，探险途中也不丢东西
r.debug.checkShaderErrors = args.has('debug') && !args.has('fast'); // 正式玩时不逐个查着色程序，省掉等待
// 不动的东西存成底图，每帧只画会动的（eco=0 是老画法，只留着对比用）。核显、平板再把火的格子和抗锯齿放低一档
const heft = weigh(r), weak = args.has('weak') ? args.get('weak') !== '0' : touch || heft > 2.4; let eco = args.get('eco') !== '0';
const Q = QS[/^[012]$/.test(args.get('q')) ? +args.get('q') : weak ? 0 : 1];
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;

await initPhysics();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .05, 30), sound = new Sound();
const time = { value: 0 }, embersU = { value: 0 }, coalU = { value: 0 };
const tex = bakeTextures(r);
const sparks = new Sparks(); scene.add(sparks.mesh);
const fire = new Fire(scene, {
  thud(k, L, first) { sound.thud(k); if (first && (fire.power > .05 || fire.embers > .1)) { sparks.emit(6 + k * 40 * clamp(fire.power + fire.embers, .2, 1), L.mesh.position, .3, 1.5 + k, .9, 1.5); if (fire.power > .08) { sound.sizzle(1); sound.whoomp(.5 * k); } } },
  collapse(L) { sound.collapse(); sparks.emit(34, L.mesh.position, .35, 1.3, .5, 1.7); },
});
// 71 号槽位给不会烧的木头（柴垛、墙）
for (let i = 0; i < SEG; i++) fire.data[((SLOTS - 1) * SEG + i) * 4 + 1] = 1; fire.free = fire.free.filter((s) => s !== SLOTS - 1);
const wood = woodMaterial(tex, fire.tex, time); fire.batch.all.material = wood.m; fire.batch.all.customDistanceMaterial = wood.dist; const dead = plainWood(tex);
const U = { embers: embersU, coal: coalU, time };
// 屋里只放随手要用的和怕潮的，大宗都在院子里。窄屏的位置 → 宽屏的位置（x, z, 朝向, 大小, 提亮, 最多几件）
const ROOMY = [['wood', [.72, -1.75, -.2, .55, 1, 26], [1.72, -.90, -.42, .80, 1, 26]], ['cured meat', [-.55, -2.35, 0, .9, 4, 21], [.55, -2.35, -.03, 1, 4, 21]], ['fur', [-.8, -1.9, .3, .5, 2, 8], [-2.15, -.30, .50, .70, 2, 8]], ['teeth', [.1, -1.7, .2, .5, 2], [.42, -1.80, .2, .75, 2]], ['scales', [.4, -1.8, -.1, .5, 2], [-.25, -1.85, -.15, .75, 2]], ['cloth', [-1.7, -1.6, 0, .5, 2], [1.30, -1.95, .1, .8, 2.5]], ['bullets', [1.7, -1.7, 0, .5, 2], [2.35, -1.9, -.2, .9, 3]], ['medicine', [-.4, -1.5, 0, .5, 1.5], [-.85, -1.60, .1, .8, 1.5]]];
scene.add(ground(tex, U), wall(dead)); const door = new Door(scene, dead, time); const store = new Stock(scene, {}); stones(scene, fire);
const coalMesh = coals(tex, U); scene.add(coalMesh);
fire.kindling();

const fluid = new Fluid(r, Q), flames = fluid.layers.map(flameMesh); scene.add(...flames);
const srcMat = sourceMaterial(fire.tex, time); srcMat.uniforms.area.value.set(0, AREA.y0 + AREA.h / 2, AREA.w / 2, AREA.h / 2);
const main = new THREE.PointLight(0xff7a2a, 0, 16, 2); main.castShadow = true; main.shadow.mapSize.set(Q.shadow, Q.shadow); main.shadow.camera.near = .04; main.shadow.bias = -.004; main.shadow.normalBias = .01; main.shadow.radius = 5; scene.add(main);
const fill = new THREE.PointLight(0xff6a1c, 0, 5, 2); scene.add(fill);
const bed = new THREE.PointLight(0xff3308, 0, 4, 2); bed.position.set(0, .16, .1); scene.add(bed);
const post = new Post(r), stranger = new Stranger(scene, dead, door), out = new Outside(tex, fire.tex, time, Q.shadow), outCam = new THREE.PerspectiveCamera(38, 1, .1, 90), thumb = thumbnails(r, out);
// 屋里三盏灯各一张底图：火光（带影子，不停地换）、贴地的火光、炭
const lit = (L, k) => { const was = L.map((l) => [l, l.intensity, l.color.clone()]), e = embersU.value; L.forEach((l) => { l.intensity = 0; }); k?.(); return () => { for (const [l, i, c] of was) { l.intensity = i; l.color.copy(c); } embersU.value = e; }; }, three = [main, fill, bed];
const inRoom = new Still(r, scene, { bands: true, light: main, moving: (o) => { if (o === door.leaf) return door.open > .002; for (let p = o; p; p = p.parent) if (roomLive.has(p)) return true; return false; },
  parts: [{ on: () => { const p = main.position.clone(), back = lit(three, () => { main.intensity = 1; main.color.setRGB(1, 1, 1); embersU.value = 0; }); if (inRoom.pos) main.position.copy(inRoom.pos); return () => { back(); main.position.copy(p); }; } }, { on: () => { const p = fill.position.clone(), back = lit(three, () => { fill.intensity = 1; embersU.value = 0; }); fill.position.set(0, .5, .72); return () => { back(); fill.position.copy(p); }; } }, { on: () => lit(three, () => { bed.intensity = .55; embersU.value = 1; }) }] });
const roomLive = new Set([fire.batch.all, coalMesh, sparks.mesh, stranger.root, door.night, door.glow, door.back, ...flames]); store.onmove = (L) => inRoom.touch(L); store.onrest = (L) => inRoom.rest(L);
const inOut = new Still(r, out.scene, { light: out.moon, moving: (o) => out.moving(o), parts: [{ on: () => out.only(false) }, { on: () => out.only(true), skip: (o) => o === out.sky }] }); out.stock.onmove = (L) => inOut.touch(L); out.stock.onrest = (L) => inOut.rest(L);
const tint = [0, 1, 2].map(() => new THREE.Vector3(1, 1, 1)), ecoCam = cam.clone();
const ecoOut = () => eco && outCam.aspect >= 1.45; // 窄屏的镜头一直在转，存不住底图
const spot = { sit: [-1.5, -.75], stand: [-1.28, -.62] };

let camZ = 3.5; const game0 = {};
function resize() {
  const w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1, pr = Math.min(dpr, Q.pr) * scaleQ; const cr = Math.min(Math.max(dpr, 1), 2); if (canvas.width !== Math.floor(w * cr) || canvas.height !== Math.floor(h * cr)) { r.setPixelRatio(cr); r.setSize(w, h, false); } // 大小没变就别动画布，不然会闪一下黑
  bench(Math.round(w * pr), Math.round(h * pr)); cam.aspect = w / h; camZ = cam.aspect > 1 ? 3.3 : lerp(4.5, 3.3, clamp((cam.aspect - .46) / .54, 0, 1)); post.resize(Math.round(w * pr), Math.round(h * pr), eco ? ECO_AA : Q.msaa); cam.updateProjectionMatrix(); outCam.aspect = cam.aspect; outCam.updateProjectionMatrix(); out.snow.material.uniforms.px.value = h * pr; game0.arena?.resize(w, h, pr); game0.flight?.resize(w, h, pr);
  const n = clamp((cam.aspect - .46) / 1.1, 0, 1); for (const [k, a, b] of ROOMY) store.move(k, a.map((v, i) => lerp(v, b[i], n))); spot.sit = [lerp(-.62, -1.5, n), lerp(-1.35, -.78, n)]; spot.stand = [lerp(-.62, -1.30, n), lerp(-1.3, -.66, n)];
}
const ECO_AA = +(args.get('aa') ?? (weak ? 0 : 4)); let simT = 0; let scaleQ = 1, calm = false, rest = 0, nap = 7500; const floorQ = Math.min(1, Q.low / Math.min(devicePixelRatio || 1, Q.pr)); scaleQ = Math.max(scaleQ, floorQ); addEventListener('resize', resize); resize();

// ---------- 规则 ----------
const see = args.get('see');
const PRE = { stranger: { stores: { wood: 60 }, builder: 4, temp: 3, fire: 3, forest: true }, forest: { stores: { wood: 90 }, builder: 4, temp: 3, fire: 3, forest: true, buildings: { cart: 1, trap: 3 } },
  village: { stores: { wood: 900, fur: 260, meat: 160, scales: 14, teeth: 9, cloth: 3 }, builder: 4, temp: 4, fire: 4, forest: true, seenForest: true, buildings: { cart: 1, trap: 6, hut: 6, lodge: 1, 'trading post': 1 }, workers: { hunter: 6, trapper: 1 }, pop: 20 },
  town: { stores: { wood: 6000, fur: 2400, meat: 900, leather: 700, 'cured meat': 300, scales: 210, teeth: 120, cloth: 30, iron: 260, coal: 220, steel: 160, sulphur: 90, compass: 1, 'bone spear': 1, 'iron sword': 1, 'i armour': 1, 'l armour': 1, rucksack: 1, cask: 1, waterskin: 1, medicine: 4, bullets: 60, rifle: 1, bolas: 5, grenade: 3 }, builder: 4, temp: 4, fire: 4, forest: true, seenForest: true, buildings: { cart: 1, trap: 10, hut: 18, lodge: 1, 'trading post': 1, tannery: 1, smokehouse: 1, workshop: 1, steelworks: 1, armoury: 1 }, workers: { hunter: 16, trapper: 3, tanner: 5, charcutier: 4, steelworker: 2, armourer: 1 }, pop: 64 } }; // ?see=village 直接看后面，不动存档
var map, arena; let view = 'room', shown = 'room', moving = false, dirty = true, seen = false; const queue = [];
let loading = true; { const M = THREE.DefaultLoadingManager; M.onStart = () => { loading = true; }; M.onLoad = () => { loading = false; inOut.stale = inRoom.stale = true; }; setTimeout(() => { loading = false; }, 20000); }
let warm = false, ran = false, flipping = 0, owed = 0;
const later = (sec, fn) => queue.push({ t: time.value + sec, fn });
// 原版切换页面时，画面淡出淡入跟过去
const place = (v) => (v === 'room' || v === 'fabricator' ? 'room' : 'out');
let paper = null; const sheet = () => { if (paper) return; paper = new URL(asset('./art/paper.webp'), document.baseURI).href; document.body.style.setProperty('--paper', `url(${paper})`); };
on('view', (v) => {
  view = v; dirty = true; if (map) map.show(v === 'world'); if (v === 'path') { sheet(); arena?.hero().catch(() => 0); } if (place(v) === shown) { out.focus(v); return; }
  if (S.held) { fire.release(S.held, handV.set(0, 0, 0)); S.held = null; S.id = null; } sound.door(); moving = true;
  // 外面早就备好了，立刻换；刚打开网页就切、还没备好时，先留在原来的画面，最多等十二秒
  clearInterval(flipping); const flip = (n) => { if (place(view) === 'out' && !warm && n > 0) return false; clearInterval(flipping); if (place(view) !== shown) { if (ran) { post.keep(expo); expo = place(view) === 'out' ? 1.5 : 1.75 / (1 + 1.15 * Math.min(fire.power, 2.6)); } shown = place(view); out.focus(view, true); sound.place(shown === 'out'); if (shown === 'room') for (; owed > 0; owed--) later(owed * .22, () => toss()); } moving = false; return true; };
  if (!flip(120)) { let n = 120; flipping = setInterval(() => flip(--n), 100); }
});
stranger.cue = (k) => { if (k === 'door') sound.fx('door', .8, { wet: .6, pan: -.6 }); else { sound.fx('cloth', .7, { pan: -.4 }); sound.thud(.5); } }; door.shut = () => { sound.fx('thud', .35, { pan: -.6 }); };
const work = () => { stranger.act = 2.4; }; let lastCue = '', cueAt = -9;
const CUE = [[/^LIGHT_FIRE/, light], [/^STOKE_FIRE/, () => { S.fromHand ? S.fromHand = false : toss(); }], [/^GATHER_WOOD/, () => sound.chop()], [/^CHECK_TRAPS/, () => sound.snap()], [/^BUY/, () => { sound.fx('coins', .6); sound.fx('cloth', .4, { at: .25 }); }], [/^BUILD/, () => { sound.hammer(); work(); }],
  [/^CRAFT_(RUCKSACK|WATERSKIN|LEATHER|CASK)/, () => { for (let i = 0; i < 3; i++) sound.fx('cloth', .6, { at: i * .35 }); work(); }], [/^CRAFT_(IRON|STEEL|RIFLE|WATER_TANK)/, () => { for (let i = 0; i < 5; i++) sound.fx('anvil', .55, { at: i * .34, i: 0 }); work(); }], [/^CRAFT/, () => { sound.fx('tool', .6); sound.hammer(3); work(); }],
  [/^EAT_MEAT/, () => sound.fx('eat', .7)], [/^USE_MEDS/, () => sound.fx('glass', .6)], [/^EMBARK/, () => sound.fx('cloth', .6)], [/^FOOTSTEPS/, () => { sound.fx('step', .55, { pan: -.12 }); sound.fx('step', .5, { at: .19, pan: .12 }); }], [/^DEATH/, () => { sound.fx('mandie', .7); sound.fx('thud', .8, { at: .5 }); }], [/^(REINFORCE|UPGRADE)/, () => { for (let i = 0; i < 4; i++) sound.fx('anvil', .5, { at: i * .3 }); }],
  [/^LIFT_OFF/, () => sound.fx('boom', .7, { rate: .5 })], [/^ASTEROID/, () => { sound.fx('clang', .8, { rate: .7 }); sound.fx('boom', .35, { rate: 1.3 }); }], [/^CRASH/, () => { sound.fx('boom', 1, { rate: .7 }); sound.fx('scrap', .8, { at: .3 }); }]];
on('cue', (k) => { if (!k) return; const f = CUE.find(([q]) => q.test(k)); if (!f || (f[0].source === lastCue && time.value - cueAt < .12)) return; lastCue = f[0].source; cueAt = time.value; f[1](); });
on('music', (k = '') => sound.music(/FIRE_DEAD/.test(k) ? null : /FIRE/.test(k) ? 'room' : /VILLAGE|LONELY/.test(k) ? 'village' : /SPACE/.test(k) ? 'space' : /ENDING/.test(k) ? 'end' : 'wild'));
on('eventMusic', (k) => { sound.music(!k ? null : /ENCOUNTER/.test(k) ? 'fight' : /ATTACK|PLAGUE|SICKNESS|NOISES|THIEF|HUT_FIRE|RUINED_TRAP|CAVE|HOUSE|TOWN|CITY|BATTLE|BOREHOLE|MINE|DESTROYED|EXECUTIONER/.test(k) ? 'tense' : null, true); if (k && /BEAST_ATTACK/.test(k)) sound.fx('snarl', .8); if (k && /NOISES/.test(k)) sound.fx('thud', .5); if (k && /RUINED_TRAP/.test(k)) sound.fx('timber', .6); });
on('builderStokes', () => { stranger.act = 2.4; toss(new THREE.Vector3(spot.stand[0] + .25, .95, spot.stand[1] + .3)); });
const mix = new Mix(sound);
const S = { pan: null, px: 0, igniting: 0, held: null, id: null, moved: false };
const devUI = dev(); start(PRE[see]); devUI(); mix.start();
arena = new Arena(time, Q.shadow * 2); arena.resize(innerWidth, innerHeight, r.getPixelRatio()); game0.arena = arena; arena.sound = sound; const flight = game0.flight = new Flight(); flight.resize(innerWidth, innerHeight, r.getPixelRatio()); map = new WorldMap(); const ui = new UI({ thumb }); jQuery.Dispatch('stateUpdate').subscribe(() => { dirty = true; });
function rulesStep(dt) {
  for (let i = queue.length - 1; i >= 0; i--) if (time.value >= queue[i].t) queue.splice(i, 1)[0].fn();
  fire.govern(S.igniting > 0 ? 0 : g.fire, dt); ui.refresh();
  if (dirty) { dirty = false; store.set({ ...g.stores, wood: g.freeWood ? 90 : g.stores.wood }, seen); out.sync(g, seen, seen && shown === 'out'); seen = true; }
}

// ---------- 操作 ----------
const ndc = new THREE.Vector2(0, -.15), ray = new THREE.Raycaster(), hand = new THREE.Vector3(), handV = new THREE.Vector3(), tmp = new THREE.Vector3();
const aim = (z, out) => { ray.setFromCamera(ndc, cam); const d = ray.ray.direction; return out.copy(ray.ray.origin).addScaledVector(d, (z - ray.ray.origin.z) / d.z); };
const setNdc = (e) => ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
const onFire = () => g.fire > 0, atFire = () => { aim(.1, tmp); return Math.abs(tmp.x) < .95 && tmp.y > -.35 && tmp.y < 1.7; };
const button = () => $(onFire() ? '#stokeButton' : '#lightButton'), press = () => button()?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
const ready = () => button() && !button().classList.contains('disabled') && (g.freeWood || g.stores.wood > 0);
// 生火：火从细枝底下自己长起来，柴跟着添上去
function light() {
  if (fire.logs.filter((l) => l.twig).length < 8) fire.kindling();
  S.igniting = 2.2; sound.ignite(); sparks.emit(10, tmp.set(0, .05, .06), .06, .7, .4, .5, .0026); for (const t of [.9, 1.7, 2.6]) if (fire.woodCount < 5) later(t, () => toss());
}
function igniteStep(dt) { if (S.igniting <= 0) return; S.igniting -= dt; fire.gain = Math.max(fire.gain, .9); fire.heatAt(tmp.set(0, .06, .05), .26, dt * .55); }
// 点一下火堆等于按“生火 / 添柴”；也可以按住拖一根柴，自己放
canvas.addEventListener('pointerdown', (e) => {
  if (S.id !== null || e.button > 0 || moving) return; e.preventDefault(); if (ui.open) { ui.show(null); return; } if (shown === 'out' && out.pan) { S.pan = e.pointerId; S.px = e.clientX; out.pan.held = true; try { canvas.setPointerCapture(e.pointerId); } catch {} return; } if (shown !== 'room' || Engine.keyLock) return; S.id = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch {}
  setNdc(e); S.moved = false; S.sx = e.clientX; S.sy = e.clientY;
});
canvas.addEventListener('pointermove', (e) => { if (S.pan === e.pointerId) { out.drag((e.clientX - S.px) / innerWidth); S.px = e.clientX; return; } if (S.id !== null && e.pointerId !== S.id) return; setNdc(e); if (S.id !== null && Math.hypot(e.clientX - S.sx, e.clientY - S.sy) > 12) S.moved = true; });
function up(e) {
  if (S.pan === e.pointerId) { S.pan = null; out.pan.held = false; out.pan.rest = 4; return; }
  if (e.pointerId !== S.id) return; S.id = null;
  if (S.held) { const L = S.held; S.held = null; if (e.type === 'pointerup' && onFire() && ready()) { S.fromHand = true; press(); fire.release(L, handV.clone().clampLength(0, 3)); } else fire.remove(L); }
  else if (e.type === 'pointerup' && (setNdc(e), atFire())) { if (button()?.classList.contains('disabled')) button().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); else press(); }
}
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
// 切走、锁屏、弹出系统菜单：手里的柴放回去，不算添柴
const drop = () => { if (S.pan !== null) up({ type: 'pointercancel', pointerId: S.pan }); if (S.id !== null) up({ type: 'pointercancel', pointerId: S.id }); flight.let(); };
addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
for (const k of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(k, () => sound.start(), true); // 触屏上只有松手才算“用户操作”，浏览器那时才肯放声音
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && view === 'room' && !moving && !Engine.keyLock) { e.preventDefault(); press(); } });
document.addEventListener('visibilitychange', () => { const c = sound.ctx; if (c) document.hidden || !sound.vol ? c.suspend() : sound.wake(); });
let yaw = .4;
function toss(from) {
  if (shown !== 'room') { owed = Math.min(owed + 1, 3); return; } // 人在外面：回屋时再落进火里
  if (fire.woodCount >= MAX_LOGS) return;
  yaw += 1.25 + Math.random() * .7; // 每根换个方向，自然架空
  const R = Math.random; fire.toss(from?.isVector3 ? from : new THREE.Vector3(Math.min(1.75, store.spots.wood[0] + .1), .62, .35), tmp.set((R() - .5) * .22, clamp(fire.top + .10, .16, .8), (R() - .5) * .18), .56, yaw);
}

function holdStep(dt) {
  if (S.id !== null) {
    if (!S.held && S.moved && onFire() && fire.woodCount < MAX_LOGS && ready()) { hand.set(1.6, .5, .2); S.held = fire.hold(hand); }
    if (S.held) { aim(.12, tmp); tmp.x = clamp(tmp.x, -1.7, 1.7); tmp.y = clamp(tmp.y, .22, 1.9); const o = hand.clone(); hand.lerp(tmp, 1 - Math.exp(-dt * 15)); handV.lerp(o.sub(hand).multiplyScalar(-1 / Math.max(dt, .004)), .35);
      S.held.body.setNextKinematicTranslation(hand); }
  }
}

// ---------- 每帧 ----------
let expo = 1.5, popAt = 2, flick = 0, slow = 0, frames = 0, drops = 0, raised = false; const srcCam = cam.clone(); fire.batch.hot.material = srcMat;
function renderSources(only) {
  srcCam.position.copy(cam.position); srcCam.quaternion.copy(cam.quaternion); srcCam.projectionMatrix.copy(cam.projectionMatrix); srcCam.updateMatrixWorld();
  srcMat.uniforms.eye.value.copy(cam.position);
  fluid.layers.forEach((L, i) => { if (only !== undefined && i !== only) return; srcMat.uniforms.z0.value = L.z; srcMat.uniforms.side.value = i ? 1 : -1; srcMat.uniformsNeedUpdate = true; r.setRenderTarget(L.src); r.clear(); r.render(fire.src, srcCam); });
}
const n1 = (x) => { const i = Math.floor(x), f = x - i, h = (k) => { const s = Math.sin(k * 91.7) * 43758.5453; return s - Math.floor(s); }; return lerp(h(i), h(i + 1), f * f * (3 - 2 * f)); };
let camBack = 0, beat = false;
// 还没露面的东西先在看不见的小画布上画一遍：着色程序、贴图、模型都备好，露面时不卡。每次只画两三样，分散到很多帧里
const wait = (ms) => new Promise((k) => setTimeout(k, ms));
async function warmUp(sc, c, go, gap) {
  prep.compile(sc, c); await prep.compiled(); if (!await prep.upload(sc, go, gap)) return false;
  const L = []; sc.traverse((o) => { if (o.isMesh || o.isPoints) L.push(o); });
  for (let i = 0; i < L.length;) {
    if (!go()) return false; const t0 = performance.now(), need = r.shadowMap.needsUpdate, mask = c.layers.mask, was = new Map(), keep = (o, k, v) => { let q = was.get(o); if (!q) was.set(o, q = {}); if (!(k in q)) q[k] = o[k]; o[k] = v; };
    const now = L.slice(i, i += 2); for (const o of L) keep(o, 'visible', false); for (const o of now) { for (let p = o; p; p = p.parent) keep(p, 'visible', true); keep(o, 'frustumCulled', false); if (o.isInstancedMesh && !o.count) keep(o, 'count', 1); }
    try { c.layers.enableAll(); r.shadowMap.needsUpdate = true; r.setRenderTarget(post.tiny); r.clear(); r.render(sc, c); } finally { r.setRenderTarget(null); c.layers.mask = mask; for (const [o, q] of was) Object.assign(o, q); r.shadowMap.needsUpdate = need; beat = false; }
    if (gap !== 0) await wait(moving ? 0 : performance.now() - t0 > 8 ? 40 : 12); // 玩家正等着换画面时就不歇了
  } return true;
}
async function prepare() {
  for (let i = 0; i < 100 && !ran; i++) await wait(50); await wait(400);
  r.setRenderTarget(fluid.layers[0].src); r.compile(fire.src, srcCam); r.setRenderTarget(null);
  try { // 屋里：陌生人、门、几样库存
    const [, tmpL] = await Promise.all([stranger.load(), store.warm()]); await warmUp(scene, cam, () => true); for (const m of tmpL) { scene.remove(m); m.dispose(); }
  } catch (e) { console.warn(e); } game0.ready = 1;
  for (let i = 0; i < 100 && loading; i++) await wait(150);
  try {
    const go = () => shown === 'room'; out.camera(outCam, time.value);
    post.keep(expo); post.mix = 0; if (go()) { out.step(1 / 60, time.value, fire.power); out.camera(outCam, time.value); await warmUp(out.scene, outCam, go); }
    await out.ready(['wood', 'maid', 'old']); if (!moving) await wait(300); if (go()) { out.step(1 / 60, time.value, fire.power); if (await warmUp(out.scene, outCam, go)) warm = true; }
  } catch (e) { console.warn(e); } out.dirty = 3; warm = true; game0.ready = 2; await wait(600); sheet(); new Image().src = paper;
  while (!document.querySelector('#location_path')) await wait(3000); if (!arena.now) { arena.env('forest'); await arena.hero(); await warmUp(arena.scene, arena.cam, () => !arena.on); } // 能出门了：把野外的打斗场面先备好
}
prepare();
// 村子的底图：在屋里时就悄悄备着
function stillOut(dt, n, first) {
  out.still(outCam); if (out.stock.moved) { out.stock.moved = false; out.dirty = 2; } if (out.dirty > 0) { out.dirty = 0; inOut.stale = true; } for (const p of out.pops) if (p.parts) inOut.touch(p.parts); inOut.tick(outCam, dt, { n, first });
}
inRoom.onswap = () => { if (inRoom.ok && shown === 'room') { post.keep(expo); } }; inOut.onswap = () => { if (inOut.ok && shown === 'out') post.keep(expo); };
function frame(dt) {
  ran = true; post.mix = Math.max(0, post.mix - dt / .24);
  if (flight.poll()) { time.value += dt; rulesStep(dt); flight.step(dt); sound.away('space'); expo = 1.25; r.setRenderTarget(post.scene); r.clear(); r.render(flight.scene, flight.cam); post.run(expo * Math.min(1, flight.dim * 1.4), time.value); canvas.style.cursor = 'default'; return; } // 升空
  if (!moving && arena.poll()) { // 遇敌、探险现场
    time.value += dt; rulesStep(dt); map.step(dt, time.value); arena.step(dt, time.value); sound.away(arena.inn ? 'in' : 'open'); expo = 1.5; r.setRenderTarget(post.scene); r.clear(); if (!arena.wait) { r.shadowMap.needsUpdate = true; r.render(arena.scene, arena.cam); } post.run(expo * Math.min(1, arena.k * 1.5), time.value); canvas.style.cursor = 'default'; return;
  }
  if (map.on && !moving) { time.value += dt; rulesStep(dt); map.step(dt, time.value); sound.away('map'); return; } // 看地图时后面的画面全停
  camBack += ((g.builder >= 1 ? .55 : 0) - camBack) * Math.min(1, dt * .35); // 有人进来了，视野退开一点
  const t = time.value += dt;
  cam.position.set(Math.sin(t * .11) * .05, .98 + Math.sin(t * .17) * .02, camZ + camBack); cam.lookAt(0, .60, 0); cam.updateMatrixWorld();
  igniteStep(dt); holdStep(dt); const away = shown === 'out'; fire.step(dt, away);
  const P = fire.power, wind = (n1(t * .35) - .5) * 1.5 + (n1(t * 1.3 + 9) - .5) * .8;
  embersU.value = fire.embers; coalU.value = Math.max(fire.coal, 0); if (!away) coalMesh.userData.update(fire.coal);
  if (P > .03 && t > popAt) { const k = clamp(.45 + P * .5, 0, 1); sound.pop(k * (.5 + Math.random() * .5)); sparks.emit(5 + Math.random() * 16 * k, tmp.copy(fire.center).setY(fire.center.y + .04), .28, 1.5 + k, 1.1, 1.4); popAt = t + (.8 + Math.random() * 4.5) / clamp(P + .25, .3, 1.5); }
  if (Math.random() < dt * P * 7) sparks.emit(1, fire.center, .34, 1.4, .35, 1.6, .0035);
  if (!away) sparks.step(dt, t, P); sound.update(P, fire.embers, t);

  rulesStep(dt);
  if (shown === 'out' && ecoOut()) {
    out.step(dt, t, P); stillOut(dt, weak ? 1 : 3, true); expo += (1.5 - expo) * Math.min(1, dt * 3); out.snow.material.uniforms.eye.value.copy(inOut.cam.position); tint[0].setScalar(1); tint[1].setScalar(out.spill.intensity); inOut.frame(post.scene, tint, dt, .3); post.run(expo, t); canvas.style.cursor = 'default'; return;
  }
  if (shown === 'out') {
    out.step(dt, t, P); out.camera(outCam, t); expo += (1.5 - expo) * Math.min(1, dt * 3); { const d = out.dirtyShadow(); r.shadowMap.needsUpdate = d; d ? outCam.layers.enable(2) : outCam.layers.disable(2); } // 月光的影子只在东西变了的时候重算
    r.setRenderTarget(post.scene); r.clear(); r.render(out.scene, outCam); post.settle(); post.run(expo, t); canvas.style.cursor = 'default'; return;
  }
  stranger.step(dt, t, g.builder, spot); store.step(dt);
  simT += dt; if (simT > .0155 || !eco) { const turn = Q.lite && (eco || touch) ? +beat : undefined; renderSources(turn); fluid.step(Math.min(simT, 1 / 40), t, wind + door.open * 1.1, turn); simT = 0; beat = !beat; } // 火每秒算六十次就够，屏幕刷新再快也不多算
  // 火光：强度跟着火势，抖动幅度小火大、大火小
  const amp = lerp(.42, .20, clamp(P, 0, 1)); flick = lerp(flick, (n1(t * 9.5) * .5 + n1(t * 21 + 7) * .3 + n1(t * 3.1 + 3) * .5 - .65) * 2, .5); const f = 1 + amp * flick;
  const c = fire.center, lum = Math.pow(Math.min(P, 3.2), .82);
  main.position.set(c.x * .6 + (n1(t * 6.3) - .5) * .10 + wind * .02, Math.max(fire.top, c.y) + .20 + .28 * Math.min(1, P) + (n1(t * 7.7 + 4) - .5) * .10, .06 + (n1(t * 5.9 + 8) - .5) * .10);
  main.intensity = 5.2 * lum * f; main.color.setRGB(1, lerp(.36, .44, clamp(P, 0, 1)), lerp(.075, .13, clamp(P, 0, 1)));
  fill.position.set(c.x * .5 + (n1(t * 5.1 + 2) - .5) * .2, .34 + .2 * Math.min(1, P), .72); fill.intensity = .50 * lum * (1 + amp * 1.3 * (n1(t * 11 + 5) - .5) * 2);
  bed.intensity = .55 * Math.pow(fire.embers, 1.3);
  flames.forEach((m, i) => { m.material.uniforms.S.value = fluid.layers[i].S.read.texture; m.material.uniforms.glow.value = lum * f; });
  // 眼睛适应：黑处放大微光，火大了收回来
  const want = 1.75 / (1 + 1.15 * Math.min(P, 2.6)); expo += (want - expo) * dt * (want < expo ? 1.6 : .55);
  r.shadowMap.needsUpdate = !touch || beat || calm; main.shadow.autoUpdate = P > .005; // 触屏设备影子隔帧算
  if (eco) {
    r.shadowMap.needsUpdate = false; ecoCam.copy(cam); ecoCam.position.set(0, .98, camZ + (g.builder >= 1 ? .55 : 0)); ecoCam.lookAt(0, .60, 0); ecoCam.updateMatrixWorld(); if (store.moved) { store.moved = false; inRoom.stale = true; } inRoom.tick(ecoCam, dt, { live: P > .02 && !inOut.steps.length, n: weak ? 1 : 2, gap: weak ? .031 : .0155 });
    if (warm && ecoOut() && !inRoom.stale) stillOut(dt, 1);
    tint[0].set(main.color.r, main.color.g, main.color.b).multiplyScalar(main.intensity); tint[1].setScalar(fill.intensity); tint[2].setScalar(Math.pow(fire.embers, 1.28)); inRoom.frame(post.scene, tint, dt, .13);
  } else { r.setRenderTarget(post.scene); r.clear(); r.render(scene, cam); }
  post.settle(); post.run(expo, t);
  canvas.style.cursor = S.held ? 'grabbing' : atFire() ? 'pointer' : 'default';
}
let prev = 0, hz = 60, last = 0, skip = 0; const gaps = [];
// 每秒约 60 帧就够：高刷屏上隔几次刷新画一帧，间隔均匀；窗口不在前面时再减半
function due(now) {
  const g = now - last; last = now; if (g > 2 && g < 40) { gaps.push(g); if (gaps.length > 40) { gaps.sort((a, b) => a - b); hz = 1000 / gaps[20]; gaps.length = 0; } }
  if (eco) { // 屏幕刷新一次画一次；跟不上就改成固定隔一次画一次，间隔始终均匀，过一阵再试
    if (g > 2 && g < 200) { late += ((g > 1500 / hz ? 1 : 0) - late) * .02; if (pace === 1 && hz > 85 && late > .22 && now - since > 2500) { pace = 2; since = now; hold = Math.min(hold * 2, 120000); late = 0; } else if (pace === 2 && now - since > hold) { pace = 1; since = now; late = 0; } }
    if (++skip < pace) return false; skip = 0; return true;
  }
  const every = Math.max(1, Math.round(hz / 60)) * ((touch || document.hasFocus()) && !calm ? 1 : 2); if (++skip < every) return false; skip = 0; return true;
}
let pace = 1, late = 0, since = 0, hold = 7500;
function loop(now) {
  requestAnimationFrame(loop); // 先约好下一帧：这一帧就算出错，画面也不会从此停住
  if (calm && now > rest) { calm = false; slow = 0; frames = 0; }
  if (!game.manual && due(now)) { const raw = (now - prev) / 1000; prev = now; const dt = clamp(raw, .001, eco ? 1 / 12 : 1 / 24); frame(dt);
    // 清晰度保持满的。只有长时间连每秒四十帧都跑不到的机器，才把场景分辨率降一点保住流畅
    if (raw < .2 && document.hasFocus() && !calm && game0.ready > 1) { slow = lerp(slow || raw, raw, .03); frames++;
      if (eco) { if (weak && frames > 150 && slow > 1 / 46 && scaleQ > .75) { scaleQ = Math.max(.75, scaleQ * .86); frames = 0; resize(); } }
      else if (frames > 300 && slow > 1 / 40 && scaleQ > floorQ) { if (raised) { raised = false; drops++; } scaleQ = Math.max(floorQ, scaleQ * .88); frames = 0; resize(); }
      else if (frames > 300 && slow > 1 / 34) { calm = true; rest = now + (nap = Math.min(nap * 2, 240000)); } // 实在太慢就先减半，过一阵再试全速
      else if (frames > 900 && slow < 1 / 57 && scaleQ < 1 && drops < 1) { raised = true; scaleQ = Math.min(1, scaleQ / .88); frames = 0; resize(); } } }
}
// 接着上次的火：直接摆成已经烧了一阵的样子
if (g.fire > 0) { const n = [0, 2, 2, 3, 4][g.fire]; for (let i = 0; i < n; i++) { yaw += 1.4; fire.toss(new THREE.Vector3(.1, .5 + i * .2, 0), tmp.set(0, .1, 0), .25, yaw); } for (const L of fire.logs) if (!L.twig) L.T.fill(g.fire > 1 ? .8 : .4); fire.embers = .5; fire.coal = .4; }
if (see && see !== 'stranger') setTimeout(() => Engine.travelTo({ path: Path }[args.get('at')] || window.Outside), 50);
const game = { g, scene, arena, flight, map, ui, out, stranger, get view() { return view; }, get shown() { return shown; }, get warm() { return warm; }, get ready() { return game0.ready || 0; }, door, stock: store, outCam, fire, S, sound, fluid, toss, press, frame, cam, r, post, sparks, ndc, Q, manual: false, get slow() { return slow; }, get scaleQ() { return scaleQ; }, get calm() { return calm; }, get eco() { return eco; }, set eco(v) { eco = v; resize(); }, heft, inRoom, inOut, set scaleQ(v) { scaleQ = v; resize(); }, get expo() { return expo; }, run(sec, dt = 1 / 60) { for (let i = 0; i < sec / dt; i++) { window.vt?.run(dt * 1000); frame(dt); } } };
if (args.has('debug')) window.game = game;
sound.prime(); prep.setup(r, post.tiny, cam);
try { // 火、火星这些要点了火才露面的，趁还没开场先画一遍，点火时不停顿
  for (const p of [...Object.values(fluid.p), post.down, post.half, post.up, post.final, post.hold]) r.compile(p.scene, cam); r.setRenderTarget(fluid.layers[0].src); r.compile(fire.src, srcCam); r.setRenderTarget(null); await warmUp(scene, cam, () => true, 0);
  const hot = fire.batch.hot; hot.visible = true; renderSources(); fluid.step(1 / 60, 0, 0); post.settle(); post.run(0, 0); r.setRenderTarget(null); r.clear();
} catch (e) { console.warn(e); }
requestAnimationFrame((n) => { prev = n; loop(n); });
