// 纯逻辑，不碰画面。网页和自动试玩用的是同一份。
import { ESCORT, CREW, REACH, WORLD, WEAPONS, TECH, GATE, PERM, cost, lightFor, REBIRTH_AT, STEPS, AWAKE, AWAKE_AT, FATES, FATE_MAX, MILL } from './data.js';
// 一整张正方形大地图：从正中间的小洞往四面挖，越往外越硬。
export const CW = 26, CH = 22.5, COLS = 190, ROWS = 219, MAPW = COLS * CW, MAPH = ROWS * CH;
const SIDE = 4, MID = (ROWS >> 1) * COLS + (COLS >> 1); // 四边留的墙、正中间那格
const TOUGH = [0, 1, 2.6, 2, 1.5, 1.5, 1.5, 1.5, 7]; // 普通、矿脉、晶簇、四种元素核
const TAU = Math.PI * 2, ROPE = 24, AWAY = 100; // 拖精炼台的绳子有几格长
const NB = [[[1, 0], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1]], [[1, 0], [1, 1], [0, 1], [-1, 0], [0, -1], [1, -1]]];
export const neigh = r => NB[r & 1];
export const cx = (c, r) => (c + .5 + (r & 1) * .5) * CW, cy = r => (r + .5) * CH;
const MX = cx(COLS >> 1, ROWS >> 1), MY = cy(ROWS >> 1), HALF = MAPW / 2 - SIDE * CW;
const ring = (x, y) => (((x - MX) / HALF) ** 4 + ((y - MY) / HALF) ** 4) ** .25; // 0 在正中间，1 在四条边上：一圈圈圆角的方框
export function cellAt(x, y) {
  const r0 = Math.round(y / CH - .5); let b = 1e9, bc = 0, br = 0;
  for (let r = r0 - 1; r <= r0 + 1; r++) { const c = Math.round(x / CW - .5 - (r & 1) * .5), dx = cx(c, r) - x, dy = cy(r) - y, d = dx * dx + dy * dy; if (d < b) { b = d; bc = c; br = r; } }
  return [bc, br];
}
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

const BALL = 2.6; // 球少了、慢了，每撞一下就重得多
const SLUG = 24; // 轨道炮一发顶多少下普通伤害
const HOP = .05; // 电弧跳一下的秒数，眼睛刚好跟得上
export class Game {
  constructor(save, opt = {}) {
    this.max = opt.pixels || 1600; this.ev = []; this.R = rng(opt.seed || 7);
    const N = this.max, f = () => new Float32Array(N);
    this.p = { n: 0, x: f(), y: f(), vx: f(), vy: f(), v: new Float64Array(N), k: new Uint8Array(N), hue: new Uint8Array(N), tone: new Uint8Array(N), size: f(), age: f(), pull: new Int8Array(N) };
    const s = save || {}; for (const [o, a, b] of [[s.w, 'blade', 'ball'], [s.awake, 'blade', 'ball'], [s.seen, 'blade', 'ball'], [s.tech, 'blades', 'balls']]) if (o && o[a]) { o[b] = o[a]; delete o[a]; } // 旧存档里的回旋刃换成弹球
    this.px = s.px || 0; this.cr = s.cr || 0; this.light = s.light || 0; this.births = s.births || 0; this.best = s.best || 1;
    this.w = s.w || { laser: 1 }; this.tech = s.tech || {}; if (this.tech.core && !this.tech.root) { this.tech.root = 1; if (!--this.tech.core) delete this.tech.core; } /* 旧存档：核心拆成了启动和核心两个 */ this.awake = s.awake || {}; this.fates = s.fates || (s.fate ? { [s.fate === 'comb' ? 'echo' : s.fate]: 1 } : {}); this.auto = s.auto ?? true; this.study = s.study ?? true; this.sight = [535, 430]; /* 画面能看到多远，界面每帧更新 */ this.perm = s.perm || {}; this.time = s.time || 0; this.won = s.won || 0; this.seen = s.seen || {};
    this.begin(); this.start = s.start ?? 0; this.core = s.core || 0; if (s.base) { this.mill = s.mill || 0; this.ore = s.ore || [0, 0]; this.vat = s.vat || [0, 0]; }
    if (s.cells && s.cells.length === this.cur.type.length) { const L = this.cur; L.left = 0; for (let i = 0; i < L.type.length; i++) { if (L.type[i] < 9) L.type[i] = +s.cells[i] || 0; if (L.type[i] && L.type[i] < 9) { L.left++; L.hp[i] = this.full(L, i); } } if (s.core === undefined) { this.plant(L); for (let i = 0; i < L.type.length; i++) if (L.type[i] === 8) L.hp[i] = this.full(L, i); } this.tally(L); this.n = this.rank(); if (s.at && this.joined(...cellAt(...s.at))) [this.ship.x, this.ship.y] = s.at; if (s.base && this.joined(...cellAt(...s.base))) this.place(...s.base); if (!L.left) this.done = true; else if (L.left <= L.total * (1 - WORLD.crumble)) this.finish(); }
  }
  save() { return { px: this.px + this.loose(), cr: this.cr + this.loose(1), light: this.light, births: this.births, best: this.best, w: this.w, tech: this.tech, awake: this.awake, fates: this.fates, auto: this.auto, study: this.study, perm: this.perm, time: this.time, start: this.start, core: this.core, mill: this.mill, ore: this.ore, vat: this.drones.reduce((q, o) => o.load ? [q[0] + o.load[0], q[1] + o.load[1]] : q, this.vat), base: [this.base.x, this.base.y], won: this.won, seen: this.seen, cells: this.cur.type.join(''), at: this.home || [this.ship.x, this.ship.y] }; }
  loose(k = 0) { let v = 0; const p = this.p; for (let i = 0; i < p.n; i++) if (p.k[i] === k) v += p.v[i]; return k ? v : v * this.s.value; } // 还掉在地上的也算进存档
  begin() {
    this.p.n = 0; this.stats(); this.cur = this.make(); this.n = 1; this.done = false; this.hue = 0; this.sweep = null; this.intro = 0; this.home = null; this.start = this.time; this.mill = 0; this.ore = [0, 0]; this.vat = [0, 0]; this.batch = 0; this.brew = 0; this.chill = 0; this.warm = 0; this.haul = 0; this.place(MX, MY); this.from = null; // ore 机舱里的原矿 [块数, 值多少晶体]，vat 台子上还没炼的
    this.ship = { x: MX, y: MY, vx: 0, vy: 0, a: Math.PI / 2, aim: null };
    this.wings = []; this.hunters = []; this.drones = []; this.bots = []; this.mines = []; this.embers = []; this.fires = new Map; this.load = null; this.shots = []; this.rockets = []; this.holes = []; this.ray = null; this.balls = []; this.queue = []; this.acts = []; this.arcs = []; this.rest = {}; this.spare = {}; this.calm = 0; this.cd = {}; this.spin = 0;
    this.path = []; this.think = 0; this.manual = null; this.jam = 0; this.freeing = 0; this.clear = 0; this.boost = 0; this.wait = 0; this.gold = 0; this.gain = 0; this.crew();
  }
  part() { return 1 - this.cur.left / this.cur.total; }              // 全图清掉多少
  rank() { return Math.min(STEPS, 1 + Math.floor(this.part() * STEPS)); } // 武器开放和等级上限跟着它走
  stats() {
    const t = k => this.tech[k] || 0, q = k => this.perm[k] || 0;
    this.s = { dmg: 1.3 ** t('power') * (1 + t('core') * .2) * 1.35 ** q('dmg'), mag: 138 * 1.35 ** t('mag'), hunters: t('hunter') + this.lot('swarm'), wings: Math.min(6, t('wing') + q('start')), wingp: ESCORT(t('wingp')), over: t('over') ? 5 + t('over') * 5 : 0,
      drones: t('drone'), drill: t('drill'), bomb: t('bomb'), frost: t('frost'), burn: t('burn'), reset: .85 ** t('horizon'), carry: t('carry'), value: 1.4 ** this.lot('gold') * 1.25 ** t('value') * 1.4 ** q('val'), crit: t('crit') * .08, elem: t('elem'), speed: 135 * 1.2 ** t('speed'), auto: t('auto'), split: t('split'), cluster: t('cluster'), conduct: t('conduct'), balls: t('balls'), twin: t('twin'), heat: t('heat'), splash: t('splash'), exec: t('exec') * .06, chain: t('chain') * .04, cool: 60 - t('cool') * 12, gem: 1 + t('gem') * .2, lucky: t('lucky') * .04, combo: t('combo') * .2, rich: 1 + t('rich') * .3,
      quick: .92 ** t('quick'), might: 1 + t('might') * .2, focus: 1 + t('focus') * .12, pierce: t('pierce'), salvo: t('salvo'), rapid: .88 ** t('rapid'), storm: .88 ** t('storm'), bouncy: t('bouncy'), shatter: t('shatter'), depth: t('depth'), mass: t('mass') * .3, cargo: t('cargo'), jackpot: 5 + t('jackpot') * 3, hold: t('hold') * 6, smelt: 10 + t('smelt') * 10, star: t('star') * .25, bounty: 1 + t('bounty') * .5, twice: t('twice') * .2, swift: 1 + t('swift') * .15 };
  }
  might() { let n = 0; for (const id in this.w) n += WEAPONS[id].raw(this.w[id]) * REACH[id] * (id === 'rail' ? 2 : 1); return n * .55; } // 整机火力：所有武器一秒的威力加起来，飞着打不满，实测约五成半，僚机和攻击无人机按它的百分比算
  count() { return this.w.ball ? WEAPONS.ball.count(this.w.ball) + this.s.balls : 0; } // 场上几颗弹球
  crew() {
    while (this.wings.length < this.s.wings) this.wings.push({ x: this.ship.x, y: this.ship.y - 30, a: 1.5, cd: this.R() });
    this.wings.length = this.s.wings;
    while (this.hunters.length < this.s.hunters) this.hunters.push({ x: this.ship.x, y: this.ship.y - 30, a: 1.5, cd: this.R(), far: 1 }); this.hunters.length = this.s.hunters;
    while (this.drones.length < this.s.drones) this.drones.push({ x: this.ship.x, y: this.ship.y, vx: 0, vy: 0, cd: 0, tx: this.ship.x, ty: this.ship.y, think: 0 });
    this.drones.length = this.s.drones;
    for (const k of ['drill', 'bomb', 'frost', 'burn']) { let n = this.bots.filter(o => o.k === k).length; while (n < this.s[k]) { this.bots.push({ k, x: this.ship.x, y: this.ship.y - 20, vx: 0, vy: 0, a: 1.5, t: k === 'drill' ? 10 : 1 + n, heat: 0, cd: 0 }); n++; } if (n > this.s[k]) this.bots = this.bots.filter(o => o.k !== k || n-- <= this.s[k]); }
  }

  /* ---------- 地图 ---------- */
  make() {
    const S = COLS * ROWS, L = { type: new Uint8Array(S).fill(9), hp: new Float64Array(S), soft: new Uint8Array(S), crack: new Uint8Array(S), hard: new Float32Array(S), hue: new Uint8Array(S), left: 0, total: 0 };
    const R = rng(this.births * 104729 + 97), solid = [], at = (c, r) => r * COLS + c;
    // 矿区：不规则的一片片，颜色大致跟着离中心的远近走
    const any = () => [MX + (R() * 2 - 1) * HALF, MY + (R() * 2 - 1) * HALF], sites = []; for (let i = 0; i < 210; i++) { const [x, y] = any(); sites.push([x, y, Math.max(0, Math.min(7, Math.floor(ring(x, y) * 8 + (R() - .5) * 1.6)))]); } sites.push([MX, MY, 0]);
    const caves = []; for (let i = 0; i < 280; i++) { const [x, y] = any(); caves.push([x, y, (1 + R() * R() * 3.2) * CW, R() * 6]); }
    const k1 = R() * 9, k2 = R() * 9;
    for (let r = SIDE; r < ROWS - SIDE; r++) for (let c = SIDE; c < COLS - SIDE; c++) {
      const x = cx(c, r), y = cy(r), i = at(c, r), a = Math.atan2(y - MY, x - MX);
      const wx = x + 34 * Math.sin(y * .021 + k1), wy = y + 34 * Math.sin(x * .019 + k2); let b = 1e18; for (const q of sites) { const e = (q[0] - wx) ** 2 + (q[1] - wy) ** 2; if (e < b) { b = e; L.hue[i] = q[2]; } }
      if (Math.hypot(x - MX, y - MY) < CW * (4.6 + 1.1 * Math.sin(a * 3 + k1) + .7 * Math.sin(a * 7 + k2)) || caves.some(h => Math.abs(y - h[1]) < 140 && Math.hypot(x - h[0], y - h[1]) < h[2] * (1 + .22 * Math.sin(Math.atan2(y - h[1], x - h[0]) * 3 + h[3])))) { L.type[i] = 0; continue; }
      L.type[i] = Math.sin(c * .5 + k1) + Math.sin(r * .8 + c * .21 + k2) > 1.35 - .22 * this.lot('veins') ? 2 : 1; solid.push([c, r]);
    }
    this.sink(L);
    const put = (t, count, blob, near) => { while (count > 0) { const [c, r] = solid[Math.floor(R() * solid.length)], i = at(c, r); if (L.type[i] > 2 || (near && Math.hypot(cx(c, r) - MX, cy(r) - MY) > near)) continue; count--; L.type[i] = t; for (const [dx, dy] of neigh(r)) if (R() < blob && L.type[at(c + dx, r + dy)] === 1) L.type[at(c + dx, r + dy)] = t; } };
    const rich = 1 + .6 * this.lot('geode'), core = 1 + this.lot('storm'), part = solid.length / 11300; put(3, 5, .5, CW * 15); put(3, Math.round(80 * rich * part), .42); put(4, 1, 0, CW * 12); put(6, 1, 0, CW * 14); for (let t = 4; t < 8; t++) put(t, Math.round((t === 7 ? 10 : 19) * core * part), 0);
    this.parts(L); this.plant(L); for (let i = 0; i < S; i++) if (L.type[i] && L.type[i] < 9) { L.total++; L.hp[i] = this.full(L, i); }
    this.tally(L); L.left = L.total; return L;
  }
  // 被更高级的颜色整个包住的低级色块挖不到，就让它跟着包住它的那圈变色：每一级都能走低级的地方到达，清完一级再下一级才走得通
  sink(L) {
    const S = COLS * ROWS, top = new Uint8Array(S).fill(99), Q = Array.from({ length: 8 }, () => []); top[MID] = 0; Q[0].push(MID);
    for (let h = 0; h < 8; h++) while (Q[h].length) { const i = Q[h].pop(); if (top[i] !== h) continue; const c = i % COLS, r = (i - c) / COLS; for (const [dx, dy] of neigh(r)) { const x = c + dx, y = r + dy, k = y * COLS + x; if (x < 0 || y < 0 || x >= COLS || y >= ROWS || L.type[k] === 9) continue; const v = Math.max(h, L.hue[k]); if (v < top[k]) { top[k] = v; Q[v].push(k); } } }
    for (let i = 0; i < S; i++) if (top[i] < 99) L.hue[i] = top[i];
  }
  // 色块：同色又连在一起的算一片。飞机一片一片清，清完再换
  parts(L) {
    L.patch = new Int16Array(COLS * ROWS).fill(-1); L.list = [];
    for (let i = 0; i < L.patch.length; i++) { if (L.type[i] === 9 || L.patch[i] >= 0) continue; const id = L.list.length, q = [i], o = { hue: L.hue[i], n: 0, left: 0 }; L.patch[i] = id; L.list.push(o); while (q.length) { const k = q.pop(), c = k % COLS, r = (k - c) / COLS; for (const [dx, dy] of neigh(r)) { const x = c + dx, y = r + dy, m = y * COLS + x; if (x < 0 || y < 0 || x >= COLS || y >= ROWS || L.type[m] === 9 || L.patch[m] >= 0 || L.hue[m] !== o.hue) continue; L.patch[m] = id; q.push(m); } } }
    // 排清理顺序：从正中间出发，每次在已经挨着的色块里挑颜色最低、最近的。硬度跟着这个顺序一路变硬，同一片里靠中心的先软
    const cells = L.list.map(() => []), next = L.list.map(() => new Set); for (let i = 0; i < L.patch.length; i++) { const p = L.patch[i]; if (p < 0) continue; cells[p].push(i); const c = i % COLS, r = (i - c) / COLS; for (const [dx, dy] of neigh(r)) { const k = (r + dy) * COLS + c + dx; if (c + dx >= 0 && c + dx < COLS && L.patch[k] >= 0 && L.patch[k] !== p) next[p].add(L.patch[k]); } }
    const far = i => ring(cx(i % COLS, Math.floor(i / COLS)), cy(Math.floor(i / COLS))), size = cells.reduce((s, q) => s + q.length, 0), got = new Set, edge = new Set([L.patch[MID]]); let k = 0, rank = 0; let at = [MX, MY]; L.list.forEach((o, p) => { let x = 0, y = 0; for (const i of cells[p]) { x += cx(i % COLS, Math.floor(i / COLS)); y += cy(Math.floor(i / COLS)); } o.mid = [x / cells[p].length, y / cells[p].length]; o.far = cells[p].reduce((m, i) => Math.min(m, far(i)), 9); }); const cost = p => { const o = L.list[p]; return o.hue * 9 + o.far + Math.hypot(o.mid[0] - at[0], o.mid[1] - at[1]) / HALF * 1.5; }; // 同一种颜色里先去离得近的，少来回跑
    while (edge.size) { let b = -1; for (const p of edge) if (b < 0 || cost(p) < cost(b)) b = p; edge.delete(b); at = L.list[b].mid; got.add(b); L.list[b].rank = rank++; cells[b].sort((x, y) => far(x) - far(y)); for (const i of cells[b]) L.hard[i] = 1 + 11.3 * k++ / size; for (const p of next[b]) if (!got.has(p)) edge.add(p); }
  }
  plant(L) { // 每片色块最靠里的地方埋一颗星核：四面都离边上最远的那格
    const deep = new Int16Array(COLS * ROWS).fill(-1), q = []; for (let i = 0; i < deep.length; i++) if (L.patch[i] >= 0) { const c = i % COLS, r = (i - c) / COLS; if (!L.type[i] || neigh(r).some(([dx, dy]) => L.patch[(r + dy) * COLS + c + dx] !== L.patch[i])) { deep[i] = 0; q.push(i); } }
    for (let h = 0; h < q.length; h++) { const i = q[h], c = i % COLS, r = (i - c) / COLS; for (const [dx, dy] of neigh(r)) { const k = (r + dy) * COLS + c + dx; if (L.patch[k] === L.patch[i] && deep[k] < 0) { deep[k] = deep[i] + 1; q.push(k); } } }
    const best = L.list.map(() => -1); for (let i = 0; i < deep.length; i++) if (L.type[i] === 1 && (best[L.patch[i]] < 0 || deep[i] > deep[best[L.patch[i]]])) best[L.patch[i]] = i; for (const i of best) if (i >= 0) L.type[i] = 8;
  }
  tally(L) { // 数每片还剩几块
    for (const o of L.list) o.n = o.left = 0; for (let i = 0; i < L.patch.length; i++) if (L.type[i] && L.type[i] < 9) { const o = L.list[L.patch[i]]; o.n++; o.left++; } this.focus = -1; this.mark = null;
  }
  full(L, i) { return WORLD.hp * WORLD.hpGrow ** (Math.max(1, L.hard[i]) - 1) * TOUGH[L.type[i]] * .8 ** this.lot('loose'); }
  type(c, r) { return c < 0 || c >= COLS || r < 0 || r >= ROWS ? 9 : this.cur.type[r * COLS + c]; }
  live(c, r) { const t = this.type(c, r); return t > 0 && t < 9; }
  joined(c, r) { if (!this.open(c, r)) return false; const seen = new Set, q = [cellAt(MX, MY)]; while (q.length) { const [a, b] = q.pop(), k = b * COLS + a; if (seen.has(k) || !this.open(a, b)) continue; if (a === c && b === r) return true; seen.add(k); for (const [dx, dy] of neigh(b)) q.push([a + dx, b + dy]); } return false; } // 跟出发点连得通吗
  open(c, r) { return this.type(c, r) === 0; }
  bare(c, r) { const F = this.from; for (const [dx, dy] of neigh(r)) if (this.open(c + dx, r + dy) && !(F && F[(r + dy) * COLS + c + dx] === -2)) return true; return false; } // 封在矿里的空洞不算，飞机到不了

  hit(c, r, dmg, quiet, who) {
    const L = this.cur, i = r * COLS + c; if (!this.live(c, r)) return false;
    let crit = false; dmg *= this.s.dmg * (1 + (this.streak || 0) * this.s.combo); if (L.soft[i]) dmg *= 2.5; if (!quiet && this.R() < this.s.crit) { dmg *= 4; crit = true; }
    if (this.log && who) this.log[who] = (this.log[who] || 0) + Math.min(dmg, L.hp[i]); L.hp[i] -= dmg; if (L.hp[i] > (this.s.exec && this.s.exec * this.full(L, i))) { const f = L.hp[i] / this.full(L, i), k = Math.max(0, Math.min(4, Math.floor((1 - f) * 5))); if (L.crack[i] !== k) { L.crack[i] = k; this.ev.push({ e: 'dirty', c, r }); } this.ev.push({ e: 'hit', c, r }); return false; }
    this.smash(c, r, crit); return true;
  }
  smash(c, r, crit) {
    const L = this.cur, i = r * COLS + c, t = L.type[i], q = L.hue[i] + 1, w = Math.max(1, L.hard[i]) - 1; if (!t || t > 8) return;
    L.type[i] = 0; if (this.from) for (const [dx, dy] of neigh(r)) { const k = (r + dy) * COLS + c + dx; if (this.from[k] !== -2 && !L.type[k]) { this.from[i] = k; this.steps[i] = this.steps[k] + 1; break; } } L.left--; const lot = L.list[L.patch[i]]; if (!--lot.left && lot.n > 24 && !this.clear) { const gift = Math.ceil(lot.n / 45 * 1.35 ** lot.hue * this.s.bounty); this.cr += gift; this.ev.push({ e: 'patch', hue: lot.hue, gift, x: cx(c, r), y: cy(r) }); } this.streak = Math.min(1, (this.streak || 0) + .05); const lucky = this.R() < this.s.lucky, x = cx(c, r), y = cy(r), v = (lucky ? this.s.jackpot : 1) * WORLD.value * WORLD.valueGrow ** w * [0, 1, 3, 1, 4, 4, 4, 4, 10][t];
    this.ev.push({ e: 'break', c, r, x, y, t, crit, n: q }); this.spray(x, y, v, t === 2 || lucky ? 30 : 15, q); if (lucky) this.ev.push({ e: 'lucky', x, y });
    if (this.R() < this.s.chain) { this.ev.push({ e: 'chain', x, y }); this.disc(c, r, 1, (i, j) => this.later(.07, i, j, this.full(L, j * COLS + i) * .7 / this.s.dmg)); }
    if (t === 2 && this.room() > 0) { this.ore[0]++; this.ore[1] += MILL.ore(w); this.ev.push({ e: 'ore', x, y, full: this.room() <= 0 }); }
    if (t === 3) {
      const a = WORLD.crystals; this.drop(x, y, Math.ceil(a[0] * a[1] ** w / 4 * this.s.gem * (1 + this.R() * .4)), 1, q);
      for (const [dx, dy] of neigh(r)) if ((this.type(c + dx, r + dy)) === 3) this.later(.07, c + dx, r + dy, 1e9);
    } else if (t === 8) { const n = 1 + Math.floor(lot.rank / 4) + (this.R() < this.s.star ? 1 : 0); this.core += n; this.ev.push({ e: 'core', x, y, n }); } else if (t > 3) { this.element(t, c, r, x, y); if (this.R() < this.s.twice) this.element(t, c, r, x, y); }
    const n = this.rank(); if (n > this.n) { this.n = n; this.best = Math.max(this.best, n); this.ev.push({ e: 'rank', n }); }
    if (!this.clear && !this.done && L.left <= L.total * (1 - WORLD.crumble)) this.finish();
  }
  later(wait, c, r, dmg) { this.queue.push({ wait, c, r, dmg }); }
  disc(c, r, rad, fn) { const x = cx(c, r), y = cy(r); const n = Math.ceil(rad) + 1; for (let j = r - n; j <= r + n; j++) for (let i = c - n; i <= c + n; i++) { const d = Math.hypot(cx(i, j) - x, cy(j) - y) / CW; if (d <= rad + .1 && this.live(i, j)) fn(i, j, d); } }
  element(t, c, r, x, y) {
    const rad = 2 + this.s.elem, big = WORLD.hp * WORLD.hpGrow ** (Math.max(1, this.cur.hard[r * COLS + c]) - 1) * 3 / this.s.dmg; this.ev.push({ e: 'element', t, x, y, rad: (rad + (t === 5 ? 1.5 : .5)) * CW });
    if (t === 4) this.disc(c, r, rad, (i, j, d) => this.later(.05 + d * .06, i, j, big));
    if (t === 5) this.disc(c, r, rad + 1, (i, j) => { this.cur.soft[j * COLS + i] = 1; this.ev.push({ e: 'dirty', c: i, r: j }); });
    if (t === 6) { const near = []; this.disc(c, r, rad + 5, (i, j, d) => near.push([d + this.R() * 4, i, j])); near.sort((a, b) => a[0] - b[0]); let px = x, py = y; near.slice(0, 10 + this.s.elem * 5).forEach(([, i, j], k) => { this.later(.04 + k * .045, i, j, big); const nx = cx(i, j), ny = cy(j); this.ev.push({ e: 'bolt', x: px, y: py, x2: nx, y2: ny, wait: k * .045, big: 1 }); px = nx; py = ny; }); }
    if (t === 7) { this.gold = 10; this.p.pull.fill(1, 0, this.p.n); }
  }
  finish() { // 只剩零星几块：全部塌掉，通关
    this.clear = 5; const L = this.cur, s = this.ship;
    for (let i = 0; i < L.type.length; i++) if (L.type[i] && L.type[i] < 9) { const c = i % COLS, r = Math.floor(i / COLS); this.later(.1 + Math.hypot(cx(c, r) - s.x, cy(r) - s.y) * .0011, c, r, 1e300); }
    this.ev.push({ e: 'clear', x: s.x, y: s.y });
  }

  /* ---------- 像素 ---------- */
  spray(x, y, total, n, layer) { for (let i = 0; i < n; i++) this.drop(x, y, total / n, 0, layer); }
  drop(x, y, v, k, layer) {
    const p = this.p, R = this.R; let i = p.n;
    if (i >= this.max) { // 满了就并进已有的像素，钱一分不少
      if (k) { this.cr += v; return; } i = Math.floor(R() * p.n); if (p.k[i]) { this.px += v * this.s.value; return; } p.v[i] += v; p.size[i] = Math.min(5, p.size[i] + .25); return;
    }
    p.n++; const a = R() * TAU, s = 30 + R() * R() * 230;
    p.x[i] = x + (R() - .5) * 16; p.y[i] = y + (R() - .5) * 14; p.vx[i] = Math.cos(a) * s; p.vy[i] = Math.sin(a) * s - 20; p.v[i] = v; p.k[i] = k; p.hue[i] = (layer - 1) % 8; const q = R(); p.tone[i] = q < .2 ? 0 : q < .8 ? 1 : 2; p.size[i] = k ? 5 : 1.5 + R() * R() * 2.6; p.age[i] = 0; p.pull[i] = this.clear ? 1 : 0;
  }
  take(i) { const p = this.p; if (p.k[i]) { this.cr += p.v[i]; this.ev.push({ e: 'crystal', x: p.x[i], y: p.y[i] }); } else { const g = p.v[i] * this.s.value * (this.gold > 0 ? 2 : 1); this.px += g; this.gain += g; } const l = --p.n; if (i !== l) for (const k of ['x', 'y', 'vx', 'vy', 'v', 'k', 'hue', 'tone', 'size', 'age', 'pull']) p[k][i] = p[k][l]; }
  pixels(dt) {
    const p = this.p, s = this.ship, m2 = this.s.mag ** 2, drag = Math.exp(-2.6 * dt), D = this.sweep ? [...this.drones, this.sweep] : this.drones; for (const o of this.drones) o.r2 = (this.s.mag * .85) ** 2; if (this.sweep) this.sweep.r2 = 5200;
    for (let i = p.n - 1; i >= 0; i--) {
      p.age[i] += dt; let hx = s.x, hy = s.y, dx = hx - p.x[i], dy = hy - p.y[i], d2 = dx * dx + dy * dy, near = p.pull[i] || d2 < m2;
      if (!near) for (const o of D) { const ex = o.x - p.x[i], ey = o.y - p.y[i], e2 = ex * ex + ey * ey; if (e2 < o.r2) { near = 1; dx = ex; dy = ey; d2 = e2; break; } }
      if (!near && p.k[i]) { const ex = this.base.x - p.x[i], ey = this.base.y - p.y[i], e2 = ex * ex + ey * ey; if (e2 < 34000) { near = 1; dx = ex; dy = ey; d2 = e2; } } // 精炼台会把附近的晶体吸走
      if (near && p.age[i] > .5 + (i * 7 % 10) * .11) { const d = Math.sqrt(d2) || 1; if (d < 13) { this.take(i); continue; } const f = (p.pull[i] ? 2600 : 1500) * dt; p.vx[i] = p.vx[i] * drag + dx / d * f; p.vy[i] = p.vy[i] * drag + dy / d * f; p.x[i] += p.vx[i] * dt; p.y[i] += p.vy[i] * dt; continue; }
      p.vx[i] *= drag; p.vy[i] *= drag; const vx = p.vx[i], vy = p.vy[i]; if (vx * vx + vy * vy < 9) continue;
      const nx = p.x[i] + vx * dt, ny = p.y[i] + vy * dt, q = cellAt(nx, ny);
      if (this.open(q[0], q[1])) { p.x[i] = nx; p.y[i] = ny; } else { p.vx[i] = -vx * .45; p.vy[i] = -vy * .45; }
    }
  }

  /* ---------- 自动飞行：在空洞里找路，去最近的能打的地方 ---------- */
  route() {
    const s = this.ship, F = this.from || (this.from = new Int32Array(COLS * ROWS)), Q = this.q || (this.q = new Int32Array(COLS * ROWS)), W = this.steps || (this.steps = new Uint16Array(COLS * ROWS)), L = this.cur; F.fill(-2); this.fetch = 0;
    const [c0, r0] = cellAt(s.x, s.y), a = r0 * COLS + c0; let h = 0, t = 0, goal = -1, best = 1e9; Q[t++] = a; F[a] = -1; W[a] = 0; const M = this.haul ? this.base : this.manual;
    if (this.focus >= 0 && !L.list[this.focus].left || this.mark?.one >= 0 && !L.type[this.mark.one]) { this.focus = -1; this.mark = null; } // 点的是星核、晶簇、元素核：只挖到它，打碎就放开
    const D = this.mark, near = new Map; let dig = -1, bd = 1e9; // near：每个色块离得最近的那块；dig：点的那片还没露头时，往那边挖最近的一块
    while (h < t) {
      const i = Q[h++], d = W[i], c = i % COLS, r = (i - c) / COLS;
      if (M) { const e = Math.hypot(cx(c, r) - M.x, cy(r) - M.y); if (e < best) { best = e; goal = i; } }
      for (const [dx, dy] of neigh(r)) { const x = c + dx, y = r + dy; if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue; const k = y * COLS + x, o = L.type[k];
        if (!o) { if (F[k] === -2) { F[k] = i; W[k] = d + 1; Q[t++] = k; } } else if (o < 9 && !M) { const e = d - (o > 2 ? 7 : 0), p = L.patch[k], old = near.get(p); if (!old || e < old[0]) near.set(p, [e, i]); if (D) { const m = Math.hypot(cx(x, y) - D.x, cy(y) - D.y); if (m < bd) { bd = m; dig = i; } } } }
    }
    if (!M) {
      if (this.focus < 0 || !D && !near.has(this.focus)) { let b = 1e9; for (let p = 0; p < L.list.length; p++) if (L.list[p].left && L.list[p].rank < b) { b = L.list[p].rank; this.focus = p; } } // 颜色最低的先清完，再清下一级
      if (!D && this.focus >= 0 && !near.has(this.focus)) { const p = this.focus; let q = null, m = 1e18; for (let i = 0; i < L.type.length; i++) if (L.patch[i] === p && L.type[i] && L.type[i] < 9) { const e = (cx(i % COLS, Math.floor(i / COLS)) - s.x) ** 2 + (cy(Math.floor(i / COLS)) - s.y) ** 2; if (e < m) { m = e; q = i; } } if (q !== null) { const X = cx(q % COLS, Math.floor(q / COLS)), Y = cy(Math.floor(q / COLS)); m = 1e9; for (const [, [, i]] of near) { const e = Math.hypot(cx(i % COLS, Math.floor(i / COLS)) - X, cy(Math.floor(i / COLS)) - Y); if (e < m) { m = e; dig = i; } } } } // 被包住了还没露头：从离它最近的地方往里打
      const g = near.get(this.focus); goal = D?.one >= 0 ? dig : g ? g[1] : dig; this.bore = !g || !!D; if (goal < 0) for (const [, [e, i]] of near) if (e < best) { best = e; goal = i; }
      if (!this.drones.length) this.tidy(F, W, k => { goal = k; this.fetch = 1; }); // 还没有收集无人机：飞机自己去捡
      if (this.focus >= 0) this.hue = L.list[this.focus].hue;
    }
    this.path = []; for (let k = goal; k >= 0; k = F[k]) this.path.push([cx(k % COLS, Math.floor(k / COLS)), cy(Math.floor(k / COLS))]); this.path.reverse();
  }
  fly(dt) {
    const s = this.ship; this.think -= dt; if (this.manual && (this.manual.t -= dt) <= 0) this.manual = null;
    if (this.think <= 0) { this.think = .35; this.route(); }
    if (this.freeing > 0) { // 被墙顶住了：沿格子中心一格一格走，这样一定走得通
      this.freeing -= dt; let go = this.s.speed * dt; while (go > 0 && this.path.length) { const [x, y] = this.path[0], d = Math.hypot(x - s.x, y - s.y); if (d <= go) { s.x = x; s.y = y; go -= d; this.path.shift(); } else { s.x += (x - s.x) / d * go; s.y += (y - s.y) / d * go; s.vx = (x - s.x) / d * 60; s.vy = (y - s.y) / d * 60; go = 0; } }
    }
    const px = s.x, py = s.y;
    while (this.freeing <= 0 && this.path.length > 1 && Math.hypot(this.path[0][0] - s.x, this.path[0][1] - s.y) < 24) this.path.shift();
    let ax = 0, ay = 0, hover = false; const speed = this.s.speed * (this.boost > 0 ? 1.45 : 1) * (this.haul ? 2 : this.fetch ? 1.5 : 1) * (this.cruise = Math.min(2.2, (this.cruise || 1) + (this.path.length > 5 && !this.there() ? dt * 3 : -dt * 4)), this.cruise = Math.max(1, this.cruise)), n = this.path.length; // 路远就越飞越快，快到了再收住
    if (n) { const [tx, ty] = this.path[0], dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy) || 1, stay = n < 3 && !this.manual && !this.haul ? Math.min(1, d / 40) * .45 : Math.min(1, d / 16); ax = dx / d * speed * stay; ay = dy / d * speed * stay; }
    if (n && n < 9 && !this.manual && !this.haul && !this.fetch && this.freeing <= 0) { // 远程武器：离要打的地方约四格就停下，旁边的墙太近就往空处让
      const [gx, gy] = this.path[n - 1], far = Math.max(0, Math.min(1, (Math.hypot(gx - s.x, gy - s.y) - AWAY) / 45)); let ux = 0, uy = 0; const [c, r] = cellAt(s.x, s.y); for (let j = r - 5; j <= r + 5; j++) for (let i = c - 5; i <= c + 5; i++) if (!this.open(i, j)) { const X = s.x - cx(i, j), Y = s.y - cy(j), d = Math.hypot(X, Y) || 1; if (d < AWAY) { const w = (1 - d / AWAY) ** 2 / d; ux += X * w; uy += Y * w; } }
      const u = Math.hypot(ux, uy), k = Math.min(1, u) * .6 * speed / (u || 1); ax = (far ? ax * far : 0) + ux * k; ay = (far ? ay * far : 0) + uy * k; hover = far < 1;
    }
    const bob = this.time * 2.1; ax += Math.cos(bob) * 13; ay += Math.sin(bob * 1.3) * 10;
    const e = 1 - Math.exp(-5 * dt); s.vx += (ax - s.vx) * e; s.vy += (ay - s.vy) * e;
    const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, a = cellAt(nx, s.y), b = cellAt(s.x, ny);
    if (this.open(a[0], a[1])) s.x = nx; else s.vx *= -.3; if (this.open(b[0], b[1])) s.y = ny; else s.vy *= -.3;
    s.x = Math.max(16, Math.min(MAPW - 16, s.x));
    const q = cellAt(s.x, s.y); if (!this.open(q[0], q[1])) { // 斜着挤进了方块：退到最近的空格
      let b = null, bd = 1e9; for (let rr = q[1] - 6; rr <= q[1] + 6; rr++) for (let k = q[0] - 6; k <= q[0] + 6; k++) if (this.open(k, rr)) { const d = Math.hypot(cx(k, rr) - s.x, cy(rr) - s.y); if (d < bd) { bd = d; b = [cx(k, rr), cy(rr)]; } }
      if (b) { s.x += (b[0] - s.x) * Math.min(1, 14 * dt); s.y += (b[1] - s.y) * Math.min(1, 14 * dt); s.vx *= .5; s.vy *= .5; }
    }
    const A = s.nose ?? (s.aim ? Math.atan2(s.aim.y - s.y, s.aim.x - s.x) : Math.atan2(s.vy, s.vx)); s.nose = null; /* nose：要开炮了，机头先对过去 */ s.a += Math.atan2(Math.sin(A - s.a), Math.cos(A - s.a)) * (1 - Math.exp(-9 * dt));
    this.jam = n > 3 && !hover && this.freeing <= 0 && Math.hypot(s.x - px, s.y - py) < 25 * dt ? this.jam + dt : Math.max(0, this.jam - dt * 2); if (this.jam > .7) { this.jam = 0; this.freeing = 1.2; this.think = 0; }
    const W = this.wings.length, all = [...this.wings, ...this.hunters]; all.forEach((w, i) => { // 自己找目标：僚机守在飞机身边一小片，激光无人机跑得远
      const reach = w.far ? 520 : 340, out = w.far ? 300 : 130, k = w.far ? i - W : i, m = w.far ? this.hunters.length : W;
      w.think = (w.think || 0) - dt; const ok = w.t && this.live(w.t.c, w.t.r) && Math.hypot(w.t.x - s.x, w.t.y - s.y) < reach;
      if (!ok && w.t && w.think > .08) { w.think = .08; w.t = null; } if (w.think <= 0) { w.think = 1.3 + this.R() * .8; const t = this.pick(w, k + (w.far ? .5 : 0), m, out, 150); w.t = t || (ok ? w.t : null); if (!w.t) w.think = .3; }
      let tx, ty; const q = this.time * 1.7 + i * 2.1; if (w.t) { let nx = 0, ny = 0; for (const [dx, dy] of neigh(w.t.r)) if (this.open(w.t.c + dx, w.t.r + dy)) { nx += cx(w.t.c + dx, w.t.r + dy) - w.t.x; ny += cy(w.t.r + dy) - w.t.y; } const A = Math.atan2(ny, nx) + Math.sin(q * .6) * .5; for (const far of w.far ? [96, 60, 32] : [54, 32, 20]) { tx = w.t.x + Math.cos(A) * far; ty = w.t.y + Math.sin(A) * far; if (this.sees(w.t.x + Math.cos(A) * 19, w.t.y + Math.sin(A) * 19, tx, ty) && this.open(...cellAt(tx, ty))) break; } } else { const A = s.a + Math.PI + (i % 2 ? .8 : -.8); tx = s.x + Math.cos(A) * (34 + i * 7); ty = s.y + Math.sin(A) * (34 + i * 7); }
      tx += Math.cos(q) * 7; ty += Math.sin(q * 1.3) * 7; [tx, ty] = this.via(w, tx, ty, dt); const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy) || 1, v = Math.min(this.s.speed * (w.far ? 2.4 : 2.6), d * 4), f = 1 - Math.exp(-5 * dt); if (w.kick > 0) { w.kick -= dt; const e = Math.exp(-4.5 * dt); w.vx *= e; w.vy *= e; } /* 刚开完炮，先被顶着往后滑 */ else { w.vx = (w.vx || 0) + (dx / d * v - (w.vx || 0)) * f; w.vy = (w.vy || 0) + (dy / d * v - (w.vy || 0)) * f; } this.glide(w, dt);
      const B = w.t ? Math.atan2(w.t.y - w.y, w.t.x - w.x) : Math.atan2(w.vy, w.vx); w.a += Math.atan2(Math.sin(B - w.a), Math.cos(B - w.a)) * (1 - Math.exp(-10 * dt)); });
    this.drones.forEach(o => {
      if (!this.carry(o) && (o.think -= dt) <= 0) { o.think = .7 + this.R() * .5; if (this.p.n) { let b = -1, bd = 1e9; for (let i = 0; i < this.p.n; i++) if (this.p.k[i]) { const d = Math.hypot(this.p.x[i] - o.x, this.p.y[i] - o.y) + this.R() * 60; if (d < bd) { bd = d; b = i; } } if (b < 0) /* 晶体先捡，没有晶体再捡像素 */ for (let k = 0; k < 26; k++) { const i = Math.floor(this.R() * this.p.n), near = Math.hypot(this.p.x[i] - s.x, this.p.y[i] - s.y) < this.s.mag * 1.3 ? 400 : 0, d = Math.hypot(this.p.x[i] - o.x, this.p.y[i] - o.y) + near; if (d < bd) { bd = d; b = i; } } o.tx = this.p.x[b]; o.ty = this.p.y[b]; } else { o.tx = s.x + (this.R() - .5) * 120; o.ty = s.y + (this.R() - .5) * 90; } }
      const [X, Y] = this.via(o, o.tx, o.ty, dt), dx = X - o.x, dy = Y - o.y, d = Math.hypot(dx, dy) || 1, v = Math.min(this.s.speed * (o.job ? 2.6 + this.s.cargo * .5 : 1.7), d * 5), f = 1 - Math.exp(-5 * dt); o.vx += (dx / d * v - o.vx) * f; o.vy += (dy / d * v - o.vy) * f; this.glide(o, dt);
    });
  }
  // 每架无人机都这样走：看得见就直飞，中间隔着矿就沿空洞绕过去；撞到矿就贴着滑，不会穿进去
  sees(x, y, X, Y) { const d = Math.hypot(X - x, Y - y), n = Math.ceil(d / 11); for (let i = 1; i < n; i++) if (!this.open(...cellAt(x + (X - x) * i / n, y + (Y - y) * i / n))) return false; return true; }
  via(o, x, y, dt) { // 现在该往哪儿飞
    if (this.sees(o.x, o.y, x, y)) { o.way = null; return [x, y]; } o.map = (o.map || 0) - dt; const W = o.way, end = W && W[W.length - 1];
    if (!W || o.map <= 0 || Math.hypot(end[0] - x, end[1] - y) > 90) { if (o.map > 0 && W === null) return [x, y]; o.map = .5 + this.R() * .3; o.way = this.walk(o.x, o.y, x, y); }
    const P = o.way; if (!P) return [x, y]; while (P.length > 1 && (Math.hypot(P[0][0] - o.x, P[0][1] - o.y) < 15 || this.sees(o.x, o.y, ...P[1]))) P.shift(); return P[0];
  }
  walk(x, y, X, Y) { // 从 (x,y) 到最靠近 (X,Y) 的空格的路；最多找一千八百格
    const N = COLS * ROWS, V = this.trod || (this.trod = new Int32Array(N)), P = this.back || (this.back = new Int32Array(N)), Q = this.line || (this.line = new Int32Array(N)), id = this.lap = (this.lap || 0) + 1, [c0, r0] = cellAt(x, y); let h = 0, t = 0, best = -1, m = 1e9; Q[t++] = r0 * COLS + c0; V[Q[0]] = id; P[Q[0]] = -1;
    while (h < t && h < 1800) { const i = Q[h++], c = i % COLS, r = (i - c) / COLS, d = Math.hypot(cx(c, r) - X, cy(r) - Y); if (d < m) { m = d; best = i; if (d < CW * .7) break; } for (const [dx, dy] of neigh(r)) { const k = (r + dy) * COLS + c + dx; if (V[k] !== id && this.open(c + dx, r + dy)) { V[k] = id; P[k] = i; Q[t++] = k; } } }
    const out = []; for (let k = best; k >= 0 && P[k] >= 0; k = P[k]) out.push([cx(k % COLS, Math.floor(k / COLS)), cy(Math.floor(k / COLS))]); return out.length ? out.reverse() : null;
  }
  glide(o, dt) {
    const x = o.x + o.vx * dt, y = o.y + o.vy * dt; if (this.open(...cellAt(x, y))) { o.x = x; o.y = y; return; }
    if (!this.open(...cellAt(o.x, o.y))) { const [c, r] = cellAt(o.x, o.y), s = this.ship, F = this.from; let b = null, m = 1e9; for (let j = r - 4; j <= r + 4; j++) for (let i = c - 4; i <= c + 4; i++) if (this.open(i, j) && !(F && F[j * COLS + i] === -2)) { const d = Math.hypot(cx(i, j) - o.x, cy(j) - o.y); if (d < m) { m = d; b = [cx(i, j), cy(j)]; } } [o.x, o.y] = b || [s.x, s.y]; o.vx = o.vy = 0; return; }
    const N = this.slope(o.x, o.y); if (N) { const p = o.vx * N[0] + o.vy * N[1]; if (p < 0) { o.vx -= p * N[0]; o.vy -= p * N[1]; } o.vx += N[0] * 26; o.vy += N[1] * 26; } const X = o.x + o.vx * dt, Y = o.y + o.vy * dt; if (this.open(...cellAt(X, Y))) { o.x = X; o.y = Y; } else if (this.open(...cellAt(X, o.y))) { o.x = X; o.vy = 0; } else if (this.open(...cellAt(o.x, Y))) { o.y = Y; o.vx = 0; } else o.vx = o.vy = 0;
  }
  stray(x, y, range, skip) { // 随便挑一块，不管露没露头；挑不到再找最近的
    for (let i = 0; i < 16; i++) { const a = this.R() * TAU, d = range * (.25 + .75 * Math.sqrt(this.R())), [c, r] = cellAt(x + Math.cos(a) * d, y + Math.sin(a) * d); if (this.live(c, r) && !skip.has(r * 1000 + c) && (i > 10 || this.cur.hue[r * COLS + c] <= this.hue)) return { c, r, x: cx(c, r), y: cy(r) }; } return this.find(x, y, range, skip);
  }
  column(a, from, to, wide, fn, s = this.ship) { // 从 s（默认是飞机）往 a 方向的一条粗带子，里面每块只算一次
    const X = Math.cos(a), Y = Math.sin(a), h = wide * CW / 2, done = new Set, n = Math.max(1, Math.ceil(h * 2 / 12)); for (let d = from; d < to; d += 11) for (let i = 0; i <= n; i++) { const w = -h + i / n * h * 2, q = cellAt(s.x + X * d - Y * w, s.y + Y * d + X * w), k = q[1] * 1000 + q[0]; if (!done.has(k) && this.live(q[0], q[1])) { done.add(k); fn(q[0], q[1], d); } }
  }
  heart(x, y, range, rad) { // 附近哪里的矿最厚：矩阵往那儿丢，周围一圈全是方块才吃得饱
    let best = null, top = 0; const [c, r] = cellAt(x, y), n = Math.ceil(range / CW), R1 = Math.max(2, Math.floor(rad));
    for (let j = r - n; j <= r + n; j++) for (let i = c - n; i <= c + n; i++) { if (!this.live(i, j)) continue; const X = cx(i, j), Y = cy(j), d = Math.hypot(X - x, Y - y); if (d > range) continue; let k = 0; this.disc(i, j, R1, (a, b) => { const L = this.cur, i = b * COLS + a; k += this.focus < 0 || L.patch[i] === this.focus ? 1 : L.hue[i] <= this.hue ? .6 : .22; }); const w = k - d / range * 5; if (w > top) { top = w; best = { x: X, y: Y }; } }
    return best;
  }
  deep(x, y, rad, me) { // 矩阵的落点：整个埋进矿里，外面还留两圈壳。画面里没有这么厚的矿就挑最深的；都很薄才用 heart 就近丢
    const s = this.ship, a = s.aim || s, L = this.cur, [vw, vh] = this.sight, W = Math.max(280, Math.min(900, vw) - rad * CW * .5), H = Math.max(240, Math.min(700, vh) - rad * CW * .5), [c0, r0] = cellAt(s.x, s.y), nx = Math.ceil(W / CW) + 9, ny = Math.ceil(H / CH) + 9, w = nx * 2 + 1, D = new Int16Array(w * (ny * 2 + 1)).fill(-1), q = [];
    for (let r = r0 - ny; r <= r0 + ny; r++) for (let c = c0 - nx; c <= c0 + nx; c++) if (this.open(c, r)) { const k = (r - r0 + ny) * w + c - c0 + nx; D[k] = 0; q.push(k); }
    for (let n = 0; n < q.length; n++) { const k = q[n], i = k % w, j = (k - i) / w; for (const [dx, dy] of neigh(j + r0 - ny)) { const X = i + dx, Y = j + dy, z = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y > ny * 2 || D[z] >= 0) continue; D[z] = D[k] + 1; q.push(z); } } // 每格离最近的空地几圈
    const full = 3.63 * rad * rad, goal = Math.ceil(rad + 2); let best = null, top = 0;
    for (let j = 9; j < ny * 2 - 8; j++) for (let i = 9; i < nx * 2 - 8; i++) { const d = D[j * w + i], c = c0 + i - nx, r = r0 + j - ny; if (d < 3 || !this.live(c, r) || (i + j) % 2 && d < goal) continue; const X = cx(c, r), Y = cy(r); if (Math.abs(X - s.x) > W || Math.abs(Y - s.y) > H || Math.hypot(X - a.x, Y - a.y) < (rad + 3) * CW || this.holes.some(h => h !== me && Math.hypot(h.x1 - X, h.y1 - Y) < (h.top + rad + 1) * CW)) continue;
      const v = Math.min(d, goal) / goal * 8 - Math.hypot(X - x, Y - y) / CW * .015; if (v + 1 <= top) continue; let k = 0, m = 0; this.disc(c, r, rad, (p, q) => { const z = q * COLS + p; k++; m += this.focus < 0 || L.patch[z] === this.focus ? 1 : L.hue[z] <= this.hue ? .8 : .5; }); if (k < full * .7) continue; if (v + m / full > top) { top = v + m / full; best = { x: X, y: Y }; } }
    return best;
  }
  cast(h, rad) { const s = this.ship, t = this.deep(s.x, s.y, rad) || this.heart(s.x, s.y, 380, rad) || s.aim; if (!t) return; const d = Math.hypot(t.x - s.x, t.y - s.y), fly = Math.max(.15, d / 620); this.holes.push({ ...h, x: s.x, y: s.y, x0: s.x, y0: s.y, x1: t.x, y1: t.y, fly, way: fly }); } // 先飞过去，到了矿堆中间才张开
  off(i) { const L = this.cur; if (this.mark?.one === i) return -300; if (this.focus < 0 || L.patch[i] === this.focus) return 0; return 400 + 150 * Math.max(0, L.hue[i] - this.hue); } // 不是正在清的那片就往后排，颜色越高越靠后
  fair(i) { const L = this.cur; return this.bore || this.lull > 2 || this.focus < 0 || L.patch[i] === this.focus || L.hue[i] <= this.hue || L.type[i] > 2; } // 颜色比正在清的高就先不碰；当前那片被包住要开路、或者两秒都够不着时才打
  there() { const t = this.ship.aim; return !!t && (this.focus < 0 || !!this.mark || this.cur.patch[t.r * COLS + t.c] === this.focus); } // 到了要清的那片没有：大招和矩阵等到了再放，最多等五秒
  others(me, gap = 3) { // 飞机、僚机、每架无人机各打各的：别人盯着的那块，连同周围几格都不去
    const t = []; for (const w of [this.ship, ...this.wings, ...this.hunters, ...this.bots]) { if (w === me) continue; const q = w === this.ship ? w.aim : w.t0 || w.t; if (q && q.r !== undefined) t.push(q); } return { has: k => { const r = Math.floor(k / 1000), c = k % 1000; for (const q of t) if (Math.abs(q.r - r) <= gap && Math.abs(q.c - c) <= gap) return true; return false; } };
  }
  pick(me, i, n, out, range, no) { // 每架分一个方向去找，找不到再往旁边挪；实在没地方了才靠近别人
    const s = this.ship, z = this.time * .12 + i / n * TAU, L = this.cur, f = this.mark ? -1 : this.focus; if (f >= 0) for (const gap of [3, 2, 1]) { const q = this.others(me, gap), t = this.find(s.x + Math.cos(z) * out * .7, s.y + Math.sin(z) * out * .7, Math.max(230, out + 90), { has: k => { const c = k % 1000, r = (k - c) / 1000; return L.patch[r * COLS + c] !== f || no && no(k) || q.has(k); } }); if (t) return t; } // 先去正在清的那片
    for (const gap of [3, 1, 0]) { const q = this.others(me, gap), skip = no ? { has: k => no(k) || q.has(k) } : q; for (let j = 0; j < 4; j++) { const a = z + [0, .8, -.8, 3.1][j], t = this.find(s.x + Math.cos(a) * out, s.y + Math.sin(a) * out, range, skip); if (t) return t; } } return null;
  }
  apart(x, y, range, me) { // 导弹各打各的：别的导弹盯着的地方，连同炸得到的一圈都让开；实在没地方才挨近一点
    const T = this.rockets.filter(b => b !== me).map(b => b.t), far = WEAPONS.missile.radius * (1 + this.s.cluster * .18) * 1.7 * CW; for (const g of [far, far * .55, CW * .9]) { const t = this.find(x, y, range, { has: k => { const r = Math.floor(k / 1000), c = k % 1000, X = cx(c, r), Y = cy(r); return T.some(q => Math.hypot(q.x - X, q.y - Y) < g); } }); if (t) return t; } return this.find(x, y, range);
  }
  find(x, y, range, skip) {
    const [c0, r0] = cellAt(x, y), k = Math.ceil(range / CH); let best = null, bd = 1e9;
    for (let r = r0 - k; r <= r0 + k; r++) for (let c = c0 - k; c <= c0 + k; c++) { const t = this.type(c, r); if (!t || t > 8) continue; const X = cx(c, r), Y = cy(r), d = Math.hypot(X - x, Y - y); if (d > range || !this.fair(r * COLS + c)) continue; const e = d + 12 * this.cur.hard[r * COLS + c] - (t > 2 ? 30 : 0) + this.off(r * COLS + c); if (e < bd && this.bare(c, r) && !(skip && skip.has(r * 1000 + c))) { bd = e; best = { c, r, x: X, y: Y }; } }
    return best;
  }

  /* ---------- 武器 ---------- */
  fire(dt) {
    const s = this.ship, fast = this.boost > 0 ? 2.5 : 1, go = (k, every) => { this.cd[k] = (this.cd[k] || 0) - dt * fast; if (this.cd[k] > 0) return false; this.cd[k] = Math.max(0, this.cd[k] + every); return true; };
    const W = this.w, D = WEAPONS; s.aim = this.find(s.x, s.y, 165); this.lull = this.there() ? 0 : (this.lull || 0) + dt;
    const shoot = (o, t, dmg, who) => { const a = Math.atan2(t.y - o.y, t.x - o.x) + (this.R() - .5) * .07; this.shots.push({ x: o.x + Math.cos(a) * 11, y: o.y + Math.sin(a) * 11, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, dmg, who, life: .34, deep: who === 'laser' ? this.s.pierce : 0 }); };
    const each = Math.max(D.laser.dmg(W.laser) * .2 / D.laser.every(W.laser), (this.power = this.might()) * this.s.wingp); // 一架僚机一秒的火力，无人机按 CREW 往上乘；开局武器少，最低按激光枪的两成
    for (const w of this.wings) { // 僚机：连着打小子弹，不管飞机这边有没有目标
      w.cd -= dt * fast; if (w.cd > 0 || !w.t || !this.live(w.t.c, w.t.r) || Math.hypot(w.t.x - w.x, w.t.y - w.y) > 210) continue; w.cd = D.laser.every(W.laser) / this.s.swift; shoot(w, w.t, each * CREW.wing * D.laser.every(W.laser), 'wing'); }
    for (const w of this.hunters) { // 激光无人机：五秒攒一发重的，打穿一串，自己被顶回去一截
      w.cd -= dt * fast * this.s.swift; w.glow = Math.max(0, Math.min(1, 1 - w.cd / 1.6)); if (w.cd > 0 || !w.t || !this.live(w.t.c, w.t.r)) continue; const A = Math.atan2(w.t.y - w.y, w.t.x - w.x); if (Math.hypot(w.t.x - w.x, w.t.y - w.y) > 190 || Math.abs(Math.sin(A - w.a)) > .12 || Math.cos(A - w.a) < 0) continue;
      w.cd = 5; w.glow = 0; const o = { tag: 'hunter', a: A, pot: each * CREW.hunter * 5 * (1 + this.s.crit * 3) }, extra = o.pot * .12, q = this.drill(o, 330, .8, 0, true, w); if (q.rest) { let n = this.s.splash; for (const [dx, dy] of neigh(q.rest[1])) if (n && this.live(q.rest[0] + dx, q.rest[1] + dy)) { n--; this.hit(q.rest[0] + dx, q.rest[1] + dy, extra, true, 'hunter'); } }
      this.ev.push({ e: 'lance', x: w.x, y: w.y, a: A, len: q.len, stop: q.stop }); w.a = A; w.kick = .5; w.vx = -Math.cos(A) * 620; w.vy = -Math.sin(A) * 620; }
    this.robots(dt * (this.boost > 0 ? 1.6 : 1), each);
    if (this.load) { const o = this.load; s.nose = o.a; if ((o.t -= dt) <= 0) { this.load = null; s.nose = s.a; this.slug(W.rail || 1); } } // 轨道炮：机头转过去了才射
    this.bounce(dt, fast);
    if (!s.aim) { this.ray = null; for (const k in this.cd) this.cd[k] = k === 'hole' ? this.cd[k] - dt : Math.max(0, this.cd[k] - dt * fast); return; } // 赶路时没东西打：球照样飞，冷却照样走
    if (go('laser', D.laser.every(W.laser) / this.s.focus)) { shoot(s, s.aim, D.laser.dmg(W.laser), 'laser'); for (let i = 0; i < this.s.split; i++) { const A = Math.atan2(s.aim.y - s.y, s.aim.x - s.x) + (i % 2 ? -.24 : .24); shoot(s, { x: s.x + Math.cos(A) * 90, y: s.y + Math.sin(A) * 90 }, D.laser.dmg(W.laser) * .6, 'laser'); } this.ev.push({ e: 'shot' }); }
    if (W.missile && go('missile', D.missile.every())) { this.ev.push({ e: 'launch' }); for (let i = 0; i < D.missile.count(W.missile) + this.s.salvo; i++) { const t = this.apart(s.x, s.y, 300) || s.aim; const a = s.a + Math.PI + (i - 1.5) * .5; this.rockets.push({ x: s.x, y: s.y, a, v: 150, t, life: 2, dmg: D.missile.dmg(W.missile) }); } }
    if (W.arc && go('arc', D.arc.every() * this.s.storm)) this.arcs.push({ x: s.x, y: s.y, n: 0, all: D.arc.count(W.arc) + this.s.conduct * 3, t: 0, seen: new Set });
    // 一下一下往前窜：走到哪块，哪块才挨打。跳得多就窜快一点，下一发之前走完
    for (let i = this.arcs.length - 1; i >= 0; i--) { const o = this.arcs[i], gap = Math.min(HOP, .9 / o.all); o.t += dt; while (o.n < o.all && o.t >= o.n * gap) { const t = this.stray(o.x, o.y, o.n ? 100 : 175, o.seen); if (!t) { o.n = o.all; break; } o.seen.add(t.r * 1000 + t.c); this.ev.push({ e: 'bolt', x: o.x, y: o.y, x2: t.x, y2: t.y }); this.hit(t.c, t.r, D.arc.dmg(W.arc), false, 'arc'); o.x = t.x; o.y = t.y; o.n++; } if (o.n >= o.all) this.arcs.splice(i, 1); }
    if (W.rail && go('rail', D.rail.every(W.rail) * this.s.rapid)) this.aim();
    if (W.beam) { // 换目标就从头热起，三秒到三倍
      let b = this.ray; if (!b || !this.live(b.c, b.r) || Math.hypot(b.x - s.x, b.y - s.y) > 175) { const t = this.find(s.x, s.y, 165, new Set([s.aim.r * 1000 + s.aim.c])) || s.aim; b = this.ray = { ...t, heat: b ? b.heat * .85 : 0 }; }
      b.heat = Math.min(1, b.heat + dt / 3 * (1 + this.s.heat * .4)); const A = Math.atan2(b.y - s.y, b.x - s.x), d = Math.hypot(b.x - s.x, b.y - s.y); b.end = d + 50 + Math.min(90, W.beam * 3) + this.s.depth * CW;
      if (go('beam', D.beam.every())) { const m = D.beam.dmg(W.beam) * (1 + (2 + this.s.heat * .6) * b.heat), key = b.r * 1000 + b.c; this.column(A, Math.max(10, d - 30), b.end, 1.5 + this.s.depth * .4, (c, r) => { if (r * 1000 + c !== key) this.hit(c, r, m * .5, false, 'beam'); }); this.hit(b.c, b.r, m, false, 'beam'); }
    } else this.ray = null;
    if (W.hole && (this.cd.hole = (this.cd.hole || 0) - dt) <= 0 && (this.there() || this.cd.hole < -5)) { this.cd.hole = D.hole.every() * this.s.reset; const top = D.hole.size(W.hole) + this.s.mass; this.cast({ t: 2.8, life: 2.8, cd: 0, top }, top); } // 冷却固定，过载也不变快
  }
  // 星体弹球：飞机有引力，球甩出去、划着弧线落回来、从旁边荡过去；撞到矿按真实角度反弹，球和球相撞动量守恒，没有随机拐弯
  slope(x, y) { // 这一带矿面朝哪边：把附近的实心格都算进来，免得六边形的小棱角把球弹歪
    const [c, r] = cellAt(x, y); let nx = 0, ny = 0; for (let j = r - 2; j <= r + 2; j++) for (let i = c - 2; i <= c + 2; i++) if (!this.open(i, j)) { const dx = x - cx(i, j), dy = y - cy(j), d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / (CW * 2)); nx += dx / d * k; ny += dy / d * k; } const m = Math.hypot(nx, ny); return m > .05 ? [nx / m, ny / m] : null;
  }
  bounce(dt, fast) {
    const B = this.balls, s = this.ship, n = this.count(), ease = 1 + this.s.bouncy * .12, slow = 170 * ease, quick = 400 * ease * Math.min(1.35, fast); if (B.length > n) B.length = n;
    while (B.length < n) { const a = B.length * 2.4 + this.time, v = 300; B.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, run: 0, idle: 0 }); } if (!n) return;
    const dmg = WEAPONS.ball.dmg(this.w.ball || 1), top = 12 + this.s.bouncy * 4;
    for (const [i, o] of B.entries()) {
      const lag = Math.min(1, Math.max(0, Math.hypot(s.x - o.x, s.y - o.y) - 200) / 120) * 150, z = i * 2.4 + this.time * .5; let dx = s.x + Math.cos(z) * lag - o.x, dy = s.y + Math.sin(z) * lag - o.y, /* 追飞机的时候各追各的点，不挤成一团 */ d = Math.hypot(dx, dy) || 1; o.idle += dt;
      if (d > 700 || !this.open(...cellAt(o.x, o.y))) { const a = this.R() * TAU; o.x = s.x; o.y = s.y; o.vx = Math.cos(a) * 260; o.vy = Math.sin(a) * 260; o.run = 0; o.new = 1; continue; }
      const g = 62000 * d / (d * d + 6400) + Math.max(0, d - 230) * 5; o.vx += dx / d * g * dt; o.vy += dy / d * g * dt; // 近了强、远了弱，飞太远再拉一把
      if (o.idle > 1.2) { const k = 1 + dt * .55; o.vx *= k; o.vy *= k; } if (o.idle > 3) o.run = 0; // 一直在绕圈没撞上：慢慢加速，圈子越荡越大，直到够到矿
      let v = Math.hypot(o.vx, o.vy) || 1; const lim = Math.max(quick * (o.idle > 1.2 ? 1.25 : 1), d > 230 ? Math.hypot(s.vx, s.vy) * 1.35 : 0); if (v > lim) { o.vx *= lim / v; o.vy *= lim / v; v = lim; }
      const cuts = Math.max(1, Math.ceil(v * dt / 8)); for (let k = 0; k < cuts; k++) {
        const x = o.x + o.vx * dt / cuts, y = o.y + o.vy * dt / cuts, q = cellAt(x, y); if (this.open(q[0], q[1])) { o.x = x; o.y = y; continue; }
        const N = this.slope(o.x, o.y) || [-o.vx / v, -o.vy / v], p = o.vx * N[0] + o.vy * N[1]; if (p < 0) { o.vx -= 2 * p * N[0]; o.vy -= 2 * p * N[1]; } else { o.vx += N[0] * 60; o.vy += N[1] * 60; } const w = Math.hypot(o.vx, o.vy) || 1; if (w < slow) { o.vx *= slow / w; o.vy *= slow / w; }
        o.idle = 0; o.run = Math.min(top, o.run + 1); const hurt = dmg * BALL * (1 + o.run * .08); if (this.live(q[0], q[1])) this.hit(q[0], q[1], hurt, false, 'ball');
        let m = 2 + this.s.shatter; for (const [i, j] of neigh(q[1])) if (m && this.live(q[0] + i, q[1] + j)) { m--; this.hit(q[0] + i, q[1] + j, hurt * .4, true, 'ball'); } this.ev.push({ e: 'bounce', x, y }); break;
      }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 17 || d < .01) continue; const X = dx / d, Y = dy / d, p = (a.vx - b.vx) * X + (a.vy - b.vy) * Y; if (p > 0) { a.vx -= p * X; a.vy -= p * Y; b.vx += p * X; b.vy += p * Y; } }
  }
  /* ---------- 觉醒大招 ---------- */
  ults(dt) {
    const s = this.ship, D = WEAPONS, W = this.w, fast = this.boost > 0 ? 1.6 : 1; this.calm -= dt;
    for (const id in this.awake) { this.rest[id] = (this.rest[id] ?? 3 + this.R() * AWAKE[id].every(1)) - dt * fast; if (this.rest[id] > 0 || this.calm > 0 || !s.aim || !W[id] || this.rest[id] > -5 && !this.there()) continue; const l = this.awake[id]; this.rest[id] = this.R() < this.lot('echo') * .25 ? 3 : this.pause(id); this.calm = .9; this.acts.push({ id, l, t: 0, n: 0, a: Math.atan2(s.aim.y - s.y, s.aim.x - s.x), x: s.x, y: s.y, seen: new Set, hit: new Map }); this.ev.push({ e: 'awake', id, x: s.x, y: s.y }); }
    for (let i = this.acts.length - 1; i >= 0; i--) if (this.act(this.acts[i], dt)) this.acts.splice(i, 1);
  }
  pause(id) { return AWAKE[id].every(this.awake[id] || 1) * this.s.quick * .82 ** this.lot('rage'); }
  // 大招攒的是整机火力：sec 秒的火力存进 o.pot，碰到一块够打碎就当场打碎、扣掉它的血，再打下一块；不会摊成一人掉一点皮
  charge(o) { return this.might() * (1 + this.s.crit * 3) * this.s.might * AWAKE[o.id].sec(o.l); }
  crush(o, c, r, dmg) {
    const who = o.tag || o.id + '+', L = this.cur, i = r * COLS + c; if (!this.live(c, r)) return false;
    const need = L.hp[i] / (this.s.dmg * (1 + (this.streak || 0) * this.s.combo) * (L.soft[i] ? 2.5 : 1)) * 1.001; if (o.pot >= need) { o.pot -= need; return this.hit(c, r, need, true, who); }
    return dmg ? this.hit(c, r, dmg, false, who) : false;
  }
  act(o, dt) {
    const s = this.ship, D = WEAPONS, W = this.w, id = o.id, dmg = D[id].dmg(W[id] || 1) * this.s.might, size = AWAKE[id].size(o.l); o.t += dt; const due = n => o.n < Math.min(size, n);
    if (o.all === undefined) { o.all = this.charge(o); o.pot = this.spare[id] || 0; this.spare[id] = 0; } const fill = k => { o.pot += o.all * k; }, end = () => { this.spare[id] = Math.min(o.pot, o.all); return true; };
    const bore = (len, wide, base) => this.drill(o, len, wide, base, true);
    if (id === 'laser') { // 弹雨：绕着飞机一圈圈往外喷穿透弹，打穿一串才停
      const T = 1.6; o.a0 ??= s.a; while (due(o.t / T * size)) { const a = o.a0 + o.n * 2.39996, c = Math.cos(a), n = Math.sin(a); fill(1 / size); const hot = { tag: 'laser+', pot: o.pot }; o.pot = 0; this.shots.push({ x: s.x + c * 12, y: s.y + n * 12, vx: c * 760, vy: n * 760, dmg: dmg * .5, who: 'laser+', life: .62, deep: 9, hot }); if (o.n++ % 4 === 0) this.ev.push({ e: 'shot' }); } return o.n >= size; }
    if (id === 'rail') { // 充能炮：蓄 0.8 秒，打在矿的表面当场炸开，不穿进去；级别越高坑越大
      const all = o.pot + o.all; if (o.a1 === undefined) o.a1 = this.nest(all) ?? null; if (o.a1 !== null) o.a = o.a1; s.nose = o.a; if (o.t < .8) return false;
      const best = this.nest(all); if (best === null) { if ((o.hold = (o.hold || 0) + dt) < 6) { s.nose = null; o.t = .5; o.a1 = undefined; return false; } } else o.a = best;
      fill(1); const q = this.crater(o, 640, 1.2, dmg * 6);
      s.vx -= Math.cos(o.a) * 170; s.vy -= Math.sin(o.a) * 170; this.ev.push({ e: 'pulse', x: s.x, y: s.y, a: o.a, w: 1.9 * CW, len: q.len, stop: q.stop }); if (q.stop) this.slam(o.a, q.len, q.rad * 1.5, q.rad); return end(); }
    if (id === 'missile') { // 弹幕：一枚接一枚，各找各的
      while (due(o.t / .055)) { const t = this.apart(s.x, s.y, 380) || s.aim; if (t) { const a = s.a + Math.PI + (this.R() - .5) * 3; this.rockets.push({ x: s.x, y: s.y, a, v: 230, t, life: 2, dmg: dmg * .8, by: o, pack: o.all / size }); } if (o.n++ % 3 === 0) this.ev.push({ e: 'launch', big: 1 }); } return o.n >= size; }
    if (id === 'arc') { // 乱雷：一条电弧在矿里随机乱窜
      o.x0 ??= [s.x, s.y]; while (due(o.t / HOP)) { o.n++; fill(1 / size); const t = this.stray(o.x0[0], o.x0[1], o.n > 1 ? 150 : 250, o.seen); if (!t) return end(); o.seen.add(t.r * 1000 + t.c); this.ev.push({ e: 'bolt', x: o.x0[0], y: o.x0[1], x2: t.x, y2: t.y, long: 1 }); this.crush(o, t.c, t.r, dmg * 3); o.x0 = [t.x, t.y]; } return o.n >= size ? end() : false; }
    if (id === 'ball') { // 闪击：几颗超高速的球走笔直的线，撞在矿的表面就弹开，满地图跑；路上攒着力，撞一下崩掉一片
      const T = 6, V = 2300; if (o.t >= T) return end(); const L = this.cur;
      const ray = (x, y, a) => { const X = Math.cos(a) * 14, Y = Math.sin(a) * 14; for (let k = 1; k < 420; k++) { const q = cellAt(x + X * k, y + Y * k); if (!this.open(...q)) return [k * 14, this.live(...q) ? q : null]; } return [5900, null]; };
      o.late ||= 1 + 1.3 * Math.min(1, Math.max(0, (this.part() - .58) / .2)); /* 后期矿面全是硬矿，补一点力 */ const soft = o.soft ||= Math.max(1, this.ship.aim ? L.hp[this.ship.aim.r * COLS + this.ship.aim.c] : 1); const aim = (b, a, w, n) => { let best = -1e9, A = a; for (let i = 0; i < n; i++) { const c = a + (i / (n - 1) - .5) * 2 * w, [d, q] = ray(b.x, b.y, c), k = q ? q[1] * COLS + q[0] : -1, m = (q ? (L.patch[k] === this.focus ? 260 : 0) - Math.min(500, 130 * Math.log2(1 + L.hp[k] / soft)) : -1500) - (q ? Math.max(0, Math.hypot(b.x + Math.cos(c) * d - s.x, b.y + Math.sin(c) * d - s.y) - 380) * .7 : 0) - Math.abs(d - 320) * .4 - Math.max(0, 130 - d) * 3 - Math.abs(c - a) * 60 + this.R() * 60; if (m > best) { best = m; A = c; } } if (best < -1200 && w < 1) return aim(b, a, 1.25, 17); b.a = A; b.line.push([b.x, b.y]); if (b.line.length > 14) b.line.shift(); }; // 反弹角附近挑一条打得到矿的直线
      if (!o.b) { o.b = Array.from({ length: size }, () => ({ x: s.x, y: s.y, line: [] })); o.b.forEach((b, i) => aim(b, s.a + i / size * TAU, Math.PI / size, 13)); }
      o.pot = (o.pot || 0) + o.all * o.late * dt / T; for (const b of o.b) { let go = V * dt; while (go > 0) { const l = Math.min(9, go), X = Math.cos(b.a) * l, Y = Math.sin(b.a) * l, q = cellAt(b.x + X, b.y + Y); go -= l; if (this.open(...q)) { b.x += X; b.y += Y; continue; }
          const N = this.slope(b.x, b.y) || [-Math.cos(b.a), -Math.sin(b.a)], x = b.x + X, y = b.y + Y; let vx = Math.cos(b.a), vy = Math.sin(b.a); const p = vx * N[0] + vy * N[1]; if (p < 0) { vx -= 2 * p * N[0]; vy -= 2 * p * N[1]; } else { vx = N[0]; vy = N[1]; }
          if (this.live(...q)) { const near = [], hit = { tag: 'ball+', pot: o.pot }; this.disc(q[0], q[1], 3.6, (c, r, d) => near.push([d + 3 * Math.log2(1 + L.hp[r * COLS + c] / soft), c, r, d])); near.sort((m, n) => m[0] - n[0]); // 先崩软的，力气不耗在硬矿上
            let got = 0, far = 0; for (const [, c, r, d] of near) if (this.crush(hit, c, r, 0)) { got++; far = Math.max(far, d); } if (!got) this.hit(q[0], q[1], dmg * .4, false, 'ball+'); o.pot = hit.pot; this.ev.push({ e: 'dash', x, y, got, rad: (far + 1) * CW, a: Math.atan2(N[1], N[0]) }); }
          const lost = Math.hypot(b.x - s.x, b.y - s.y) > 520; aim(b, Math.atan2(vy, vx), lost ? 1.2 : .42, lost ? 17 : 9); break; /* 跑远了就挑一条弹回来的线 */ } } return false; }
    if (id === 'beam') { // 贯穿：蓄力一秒，机头先转过去，再从正前方一炮横穿整个画面
      if (!o.n) { o.n = 1; o.a = this.way(900, size, o.pot + o.all); } s.nose = o.a; if (o.t < 1) return false; s.nose = o.a = s.a;
      fill(1); const q = bore(900, size, dmg * 8);
      s.vx -= Math.cos(o.a) * 260; s.vy -= Math.sin(o.a) * 260; this.ev.push({ e: 'mega', x: s.x, y: s.y, a: o.a, w: size * CW, len: q.len, stop: q.stop }); if (q.stop) this.slam(o.a, q.len, size * CW); return end(); }
    if (id === 'hole') { this.cast({ t: 4, life: 4, cd: 0, big: 1, top: size + this.s.mass }, size); return true; } // 巨型矩阵
    return true;
  }
  // 光炮是一发实心弹：从近往远一块块打碎，碰到碎不动的就停在它表面，后面的一块都碰不到。dump：剩下的劲全砸在挡住的那块上
  shot(l) { return WEAPONS.rail.dmg(l) * SLUG * (1 + this.s.crit * 3) * (1 + this.s.twin * .6); }
  aim() { this.load = { a: this.way(680, 1.2 * (1 + this.s.twin), this.shot(this.w.rail || 1)), t: .45 }; } // 先挑好方向，机头转过去
  slug(l) { const s = this.ship; const o = { id: 'rail', tag: 'rail', pot: this.shot(l) }, wide = 1.2 * (1 + this.s.twin), a = o.a = s.a, q = this.drill(o, 680, wide, 0, true); this.ev.push({ e: 'rail', x: s.x, y: s.y, a, w: wide * CW, len: q.len, stop: q.stop }); if (q.stop) this.slam(a, q.len, wide * CW * 1.3); s.vx -= Math.cos(a) * 160; s.vy -= Math.sin(a) * 160; }
  lineup(a, len, wide, s = this.ship) { const X = Math.cos(a), Y = Math.sin(a), q = []; this.column(a, 0, len, wide, (c, r) => { q.push([c, r, (cx(c, r) - s.x) * X + (cy(r) - s.y) * Y]); }, s); return q.sort((m, n) => m[2] - n[2]); }
  drill(o, len, wide, base, dump, from) {
    let at = 1e9, rest = null; for (const [c, r, d] of this.lineup(o.a, len, wide, from)) { if (d > at + CW * .8) break; if (!this.crush(o, c, r, base) && !rest && this.live(c, r)) { rest = [c, r]; at = d; if (dump) { this.hit(c, r, o.pot, true, o.tag || o.id + '+'); o.pot = 0; } } }
    return { len: rest ? Math.max(18, at - CW * .45) : len, stop: rest ? 1 : 0, rest };
  }
  crater(o, len, wide, base) { // 充能炮：不往里钻。光束碰到的第一块矿就是落点，停在石头表面，所有的劲都在那里炸成一个坑，劲有多大坑就有多大
    const near = this.lineup(o.a, len, wide)[0]; if (!near) return { len, stop: 0 }; o.a = Math.atan2(cy(near[1]) - this.ship.y, cx(near[0], near[1]) - this.ship.x);
    const f = this.lineup(o.a, len, wide)[0] || near, t = { len: Math.max(18, f[2] - CW * .45) }, q = []; this.disc(f[0], f[1], 7, (c, r, d) => { q.push([c, r, d]); }); q.sort((m, n) => m[2] - n[2]); let far = 1.3, rest = null;
    for (const [c, r, d] of q) { if (d > far + 1.6) break; if (this.crush(o, c, r, d < 2.2 ? base : 0)) far = Math.max(far, d); else if (!rest && this.live(c, r)) rest = [c, r]; }
    if (rest && this.live(...rest)) { this.hit(rest[0], rest[1], o.pot, true, o.id + '+'); o.pot = 0; } return { len: t.len, stop: 1, rad: (far + .6) * CW };
  }
  slam(a, len, w, rad) { this.ev.push({ e: 'slam', x: this.ship.x + Math.cos(a) * len, y: this.ship.y + Math.sin(a) * len, a, w, rad }); }
  way(len, wide, pot) { // 往哪个方向打，能打碎的最多：一圈 48 个方向都比一遍；一块都碎不了，就打最接近碎的那块
    const L = this.cur, s = this.ship, m = this.s.dmg * (1 + (this.streak || 0) * this.s.combo); let best = -1, A = s.a;
    for (let i = 0; i < 48; i++) { const a = s.a + i / 48 * TAU; let p = pot, n = 0, end = null; for (const [c, r] of this.lineup(a, len, wide)) { end = [c, r]; const k = r * COLS + c, need = L.hp[k] / (m * (L.soft[k] ? 2.5 : 1)), w = this.focus < 0 || L.patch[k] === this.focus ? 1 : .8; if (p < need) { n += p / need * w; break; } p -= need; n += w; } n -= Math.abs(Math.sin((a - s.a) / 2)) * .3; if (end && n > best) { best = n; A = a; } } return A;
  }
  nest(pot) { // 充能炮往哪儿打：看得见的矿面都比一遍，挑一炮能炸碎最多的地方，返回方向
    const L = this.cur, s = this.ship, m = this.s.dmg * (1 + (this.streak || 0) * this.s.combo), done = new Set; let best = 0, A = null;
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, X = Math.cos(a), Y = Math.sin(a); let q = null; for (let d = 14; d < 640; d += 12) { const e = cellAt(s.x + X * d, s.y + Y * d); if (!this.open(...e)) { q = e; break; } } if (!q || !this.live(...q) || done.has(q[1] * COLS + q[0])) continue; done.add(q[1] * COLS + q[0]);
      const near = []; this.disc(q[0], q[1], 7, (c, r, d) => { const k = r * COLS + c; near.push([d, L.hp[k] / (m * (L.soft[k] ? 2.5 : 1)), this.focus < 0 || L.patch[k] === this.focus ? 1 : .8]); }); near.sort((x, y) => x[0] - y[0]); let p = pot, n = .001, far = 1.3; for (const [d, need, w] of near) { if (d > far + 1.6) break; if (p >= need) { p -= need; n += w; far = Math.max(far, d); } } if (n > best) { best = n; A = Math.atan2(cy(q[1]) - s.y, cx(...q) - s.x); } }
    return A;
  }
  spot(o, away) { // 站在哪儿打：目标露在外面的那一侧，退得开就退远点
    const T = o.t0; if (o.at?.t === T && this.open(...cellAt(o.at.x, o.at.y))) return [o.at.x, o.at.y]; let nx = 0, ny = 0; for (const [dx, dy] of neigh(T.r)) if (this.open(T.c + dx, T.r + dy) && !(this.from && this.from[(T.r + dy) * COLS + T.c + dx] === -2)) { nx += cx(T.c + dx, T.r + dy) - T.x; ny += cy(T.r + dy) - T.y; } const A = Math.atan2(ny, nx); let x = T.x + Math.cos(A) * 24, y = T.y + Math.sin(A) * 24; for (let d = away; d > 24; d -= 14) { const X = T.x + Math.cos(A) * d, Y = T.y + Math.sin(A) * d; if (this.open(...cellAt(X, Y)) && this.sees(T.x + Math.cos(A) * 19, T.y + Math.sin(A) * 19, X, Y)) { x = X; y = Y; break; } } o.at = { t: T, x, y }; return [x, y];
  }
  // 四种无人机。each：一架一秒的火力
  robots(dt, each) {
    const s = this.ship, L = this.cur, full = each * (1 + this.s.crit * 3), go = (o, x, y, v, hard = 6) => { const far = Math.hypot(x - o.x, y - o.y), [X, Y] = this.via(o, x, y, dt), dx = X - o.x, dy = Y - o.y, d = Math.hypot(dx, dy) || 1, q = Math.min(v, d * 6), f = 1 - Math.exp(-hard * dt); o.vx += (dx / d * q - o.vx) * f; o.vy += (dy / d * q - o.vy) * f; this.glide(o, dt); return far; }, face = (o, A, k = 9) => { o.a += Math.atan2(Math.sin(A - o.a), Math.cos(A - o.a)) * (1 - Math.exp(-k * dt)); };
    this.bots.forEach((o, i) => { const T = o.t0, ok = T && this.live(T.c, T.r), home = [s.x + Math.cos(s.a + 2.2 + i * .8) * 62, s.y + Math.sin(s.a + 2.2 + i * .8) * 62], pick = (out, no) => this.pick(o, i, this.bots.length, out, 170, no);
      if (o.k === 'drill') { // 钻头：往矿里面钻十秒，越钻越红，红透了退回来冷却六秒
        if (o.rest > 0) { o.rest -= dt * this.s.swift ** .5; o.heat = Math.max(0, o.rest / 6); o.dig = 0; go(o, ...home, 260); face(o, Math.atan2(o.vy, o.vx), 5); if (o.rest <= 0) { o.t = 10; o.t0 = null; } return; }
        if (!ok) { o.t0 = null; const [c, r] = cellAt(o.x, o.y); let b = 1e9; if (o.dig) { const no = this.others(o, 2); this.disc(c, r, 2.2, (x, y, d) => { if (no.has(y * 1000 + x) || !this.bare(x, y)) return; const X = cx(x, y) - o.x, Y = cy(y) - o.y, l = Math.hypot(X, Y) || 1, e = l - (X * Math.cos(o.a) + Y * Math.sin(o.a)) / l * 34 + this.off(y * COLS + x) * .12; if (e < b) { b = e; o.t0 = { c: x, r: y, x: cx(x, y), y: cy(y) }; } }); } if (!o.t0) { o.dig = 0; o.t0 = pick(210); } }
        if (!o.t0) { go(o, ...home, 200); return; } const A = Math.atan2(o.t0.y - o.y, o.t0.x - o.x), d = Math.hypot(o.t0.x - o.x, o.t0.y - o.y); face(o, A, o.dig ? 7 : 12); go(o, o.t0.x - Math.cos(A) * 17, o.t0.y - Math.sin(A) * 17, o.dig ? 190 : 340, 9); o.dig = d < 27 ? 1 : o.dig && d < 60 ? 1 : 0;
        if (d < 27) { o.t -= dt; o.heat = Math.min(1, 1 - o.t / 10); if ((o.cd -= dt) <= 0) { o.cd = .1; this.hit(o.t0.c, o.t0.r, full * CREW.drill * 1.6 * .1 * this.s.swift ** .5, true, 'drill'); this.ev.push({ e: 'grind', x: o.x + Math.cos(o.a) * 15, y: o.y + Math.sin(o.a) * 15, a: o.a, heat: o.heat }); } if (o.t <= 0) { o.rest = 6; this.ev.push({ e: 'spent', x: o.x, y: o.y }); } } return; }
      o.t -= dt * this.s.swift; if (!ok) o.t0 = pick(170, o.k === 'frost' ? k => L.soft[Math.floor(k / 1000) * COLS + k % 1000] : null); if (!o.t0) { go(o, ...home, 220); o.on = 0; return; }
      const A = Math.atan2(o.t0.y - o.y, o.t0.x - o.x), away = { bomb: 26, frost: 58, burn: 105 }[o.k], p = this.spot(o, away), d = go(o, ...p, 300); face(o, A); if (o.t > 0 || d > 34) return;
      if (o.k === 'bomb') { // 爆破：贴三颗，接着响
        const near = []; this.disc(o.t0.c, o.t0.r, 4, (c, r, e) => { if (this.bare(c, r)) near.push([Math.abs(e - 2.6) + this.R(), c, r]); }); near.sort((a, b) => a[0] - b[0]); const at = [[0, o.t0.c, o.t0.r], ...near.slice(0, 2)]; at.forEach(([, c, r], k) => this.mines.push({ c, r, x: cx(c, r), y: cy(r), x0: o.x, y0: o.y, t: 1.9 + k * .24, life: 1.9 + k * .24, pot: full * CREW.bomb * 9.9 / at.length })); o.t = 8; o.t0 = null; this.ev.push({ e: 'plant', x: o.x, y: o.y }); return; }
      if (o.k === 'frost') { // 冷冻：喷一秒多，把一小片喷脆，跟冰脆一样多受一倍半的伤害
        o.on = (o.on || 0) + dt; if ((o.cd -= dt) <= 0) { o.cd = .16; let b = null, m = 1e9; this.disc(o.t0.c, o.t0.r, 1.8, (c, r, e) => { if (!L.soft[r * COLS + c] && e < m) { m = e; b = [c, r]; } }); if (b) { L.soft[b[1] * COLS + b[0]] = 2; this.ev.push({ e: 'dirty', c: b[0], r: b[1] }); } } if (o.on > 1.5) { o.on = 0; o.t = 5; o.t0 = null; } return; }
      this.embers.push({ ball: 1, x0: o.x, y0: o.y, c: o.t0.c, r: o.t0.r, x: o.t0.x, y: o.t0.y, t: 0, life: .45, dmg: full * CREW.burn * 7.5 }); o.vx -= Math.cos(A) * 150; o.vy -= Math.sin(A) * 150; o.t = 7; o.t0 = null; this.ev.push({ e: 'toss', x: o.x, y: o.y }); }); // 燃烧：丢一颗火球
  }
  sparks(dt) { // 炸药倒数、火球和火石落地、烧着的方块
    const L = this.cur; for (let i = this.mines.length - 1; i >= 0; i--) { const o = this.mines[i]; if ((o.t -= dt) > 0) continue; this.mines.splice(i, 1); const near = []; this.disc(o.c, o.r, 2.6, (c, r, d) => near.push([d, c, r])); near.sort((a, b) => a[0] - b[0]); const q = { tag: 'bomb', pot: o.pot }; let rest = null; for (const [, c, r] of near) if (!this.crush(q, c, r, 0) && !rest) rest = [c, r]; if (rest && this.live(...rest)) this.hit(rest[0], rest[1], q.pot, true, 'bomb'); this.ev.push({ e: 'blast', x: o.x, y: o.y, rad: 2.6 * CW }); }
    const lit = (c, r, dmg, t, gen) => { const k = r * COLS + c; if (!this.live(c, r) || this.fires.size > 60) return; const f = this.fires.get(k); if (f) { f.dps = Math.max(f.dps, dmg / t); f.t = Math.max(f.t, t); } else this.fires.set(k, { c, r, x: cx(c, r), y: cy(r), t, dps: dmg / t, cd: this.R() * .25, gen }); };
    for (let i = this.embers.length - 1; i >= 0; i--) { const o = this.embers[i]; if ((o.t += dt) < o.life) continue; this.embers.splice(i, 1); if (!o.ball) { lit(o.c, o.r, o.dmg, 5, 0); continue; } const near = []; this.disc(o.c, o.r, 3.4, (c, r, d) => near.push([d + this.R() * 1.6, c, r])); near.sort((a, b) => a[0] - b[0]); const n = near.slice(0, 8); n.forEach(([, c, r]) => this.embers.push({ x0: o.x, y0: o.y, c, r, x: cx(c, r), y: cy(r), t: 0, life: .22 + this.R() * .25, dmg: o.dmg / n.length })); this.ev.push({ e: 'splat', x: o.x, y: o.y }); }
    for (const [k, f] of this.fires) { f.t -= dt; if (!this.live(f.c, f.r)) { this.fires.delete(k); if (f.gen < 2 && f.t > .6) { const n = neigh(f.r).map(([x, y]) => [f.c + x, f.r + y]).filter(([c, r]) => this.live(c, r) && !this.fires.has(r * COLS + c)); if (n.length) { const [c, r] = n[Math.floor(this.R() * n.length)]; lit(c, r, f.dps * f.t, f.t, f.gen + 1); } } continue; } if (f.t <= 0) { this.fires.delete(k); continue; } if ((f.cd -= dt) <= 0) { f.cd += .25; this.hit(f.c, f.r, f.dps * .25, true, 'burn'); } }
  }
  fliers(dt) {
    this.streak = Math.max(0, (this.streak || 0) - dt * .3);
    for (let i = this.holes.length - 1; i >= 0; i--) {
      const h = this.holes[i], p = this.p; if (h.fly > 0) { h.fly -= dt; const f = 1 - Math.max(0, h.fly) / h.way; h.x = h.x0 + (h.x1 - h.x0) * f; h.y = h.y0 + (h.y1 - h.y0) * f; if (h.fly <= 0 && (h.turns = (h.turns || 0) + 1) < 3) { let k = 0, q = cellAt(h.x, h.y); const full = 3.2 * h.top * h.top; this.disc(q[0], q[1], h.top, () => { k++; }); if (k < full * .6) { const t = this.deep(h.x, h.y, h.top, h) || this.heart(h.x, h.y, 320, h.top); if (t && Math.hypot(t.x - h.x, t.y - h.y) > 40) { h.x0 = h.x; h.y0 = h.y; h.x1 = t.x; h.y1 = t.y; h.fly = h.way = Math.hypot(t.x - h.x, t.y - h.y) / 620; } } } /* 路上被别人先挖空了就换个厚的地方 */ if (h.fly <= 0) this.ev.push({ e: 'hole', x: h.x, y: h.y }); continue; } const q = cellAt(h.x, h.y); h.rad = h.top * Math.min(1, ((h.life - h.t) / (h.life - .7)) ** .7); if ((h.t -= dt) <= 0) { // 收拢：吃下去的全吐给飞机
          this.holes.splice(i, 1); for (let k = 0; k < p.n; k++) if (Math.hypot(h.x - p.x[k], h.y - p.y[k]) < (h.top + 3) * CW) p.pull[k] = 1; this.ev.push({ e: 'fold', x: h.x, y: h.y, rad: h.top * CW, big: h.big }); continue; }
      if ((h.cd -= dt) <= 0) { h.cd = .08; this.disc(q[0], q[1], h.rad, (c, r) => { this.ev.push({ e: 'gulp', x: cx(c, r), y: cy(r), hx: h.x, hy: h.y, hue: this.cur.hue[r * COLS + c] }); this.hit(c, r, 1e200, true, h.big ? 'hole+' : 'hole'); }); } // 卷进去的不管多硬都没了
      for (let k = 0; k < p.n; k++) { const dx = h.x - p.x[k], dy = h.y - p.y[k], d = Math.hypot(dx, dy); if (d < h.top * CW * 1.5 + 60 && d > 8) { p.vx[k] += (dx / d * 900 - dy / d * 500) * dt; p.vy[k] += (dy / d * 900 + dx / d * 500) * dt; } }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) { const b = this.shots[i]; let dead = (b.life -= dt) <= 0; const cuts = Math.max(2, Math.ceil(dt * 110)); for (let k = 0; k < cuts && !dead; k++) { b.x += b.vx * dt / cuts; b.y += b.vy * dt / cuts; const q = cellAt(b.x, b.y); const id = q[1] * 1000 + q[0]; if (!this.open(q[0], q[1]) && b.last !== id) { b.last = id; dead = !(b.deep-- > 0 && this.live(q[0], q[1])); if (this.live(q[0], q[1])) { if (b.hot) this.crush(b.hot, q[0], q[1], b.dmg); else this.hit(q[0], q[1], b.dmg, false, b.who); if (this.s.splash && b.who === 'wing') { let n = this.s.splash; for (const [dx, dy] of neigh(q[1])) if (n && this.live(q[0] + dx, q[1] + dy)) { n--; this.hit(q[0] + dx, q[1] + dy, b.dmg * .4, true, b.who); } } } this.ev.push({ e: 'spark', x: b.x, y: b.y, who: b.who }); } } if (dead) this.shots.splice(i, 1); }
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const b = this.rockets[i]; b.life -= dt; b.v = Math.min(420, b.v + 420 * dt); if (!this.live(b.t.c, b.t.r) && b.life > .1) { const t = this.apart(b.x, b.y, 220, b); if (t) b.t = t; }
      const A = Math.atan2(b.t.y - b.y, b.t.x - b.x), da = Math.atan2(Math.sin(A - b.a), Math.cos(A - b.a)); b.a += Math.max(-8 * dt, Math.min(8 * dt, da)); b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
      if (Math.hypot(b.t.x - b.x, b.t.y - b.y) < 16 || b.life <= 0) { this.rockets.splice(i, 1); const q = cellAt(b.x, b.y), rad = WEAPONS.missile.radius * (1 + this.s.cluster * .18); this.ev.push({ e: 'boom', x: b.x, y: b.y, rad: rad * CW }); if (b.by) b.by.pot += b.pack; this.disc(q[0], q[1], Math.ceil(rad), (c, r) => { const d = Math.hypot(cx(c, r) - b.x, cy(r) - b.y) / CW; if (d < rad) { const m = b.dmg * (d < .8 ? 1 : .6); if (b.by) this.crush(b.by, c, r, m); else this.hit(c, r, m, false, 'missile'); } }); }
    }
  }

  overload() { if (!this.s.over || this.boost > 0 || this.wait > 0) return false; this.boost = this.s.over; this.wait = this.s.cool + this.s.over; this.ev.push({ e: 'over' }); return true; }
  point(x, y) { // 点星核、晶簇、元素核：先去挖它，挖到就回来；点在挖空的地方就只是飞过去
    if (Math.hypot(x - this.base.x, y - this.base.y) < 44) return -2; // 点的是精炼台：界面打开它的小卡片
    const [c, r] = cellAt(x, y), L = this.cur; let one = -1, m = 40; this.disc(c, r, 1, (i, k) => { const t = this.type(i, k), d = Math.hypot(cx(i, k) - x, cy(k) - y); if (t > 2 && t < 9 && d < m) { m = d; one = k * COLS + i; } }); // 只认星核、晶簇、元素核，手指点偏一格也算
    if (one >= 0) { this.think = 0; this.haul = 0; this.focus = L.patch[one]; this.mark = { x: cx(one % COLS, Math.floor(one / COLS)), y: cy(Math.floor(one / COLS)), one }; this.manual = null; return L.type[one]; } if (this.live(c, r)) return -1; // 普通方块点了不管
    this.think = 0; this.haul = 0; this.focus = -1; this.mark = null; // 点空地：放开锁定，飞过去看看就回来
    this.manual = { x, y, t: 3 }; return -1;
  }
  arrive() { this.intro = 1.7; } // 从画面外飞进来
  step(dt) {
    if (this.intro > 0) { const s = this.ship, t0 = 1 - this.intro / 1.7; this.home ||= [s.x, s.y]; this.intro -= dt; const t = Math.min(1, 1 - this.intro / 1.7), e = 1 - (1 - t) ** 3, p = 1 - (1 - t0) ** 3, X = k => this.home[0] - 560 * (1 - k) + Math.sin(k * 3.14) * 90, Y = k => this.home[1] - 760 * (1 - k); s.x = X(e); s.y = Y(e); if (t < 1) s.a = Math.atan2(Y(e) - Y(p), X(e) - X(p)); s.vx = s.vy = 0; this.wings.forEach((w, i) => { w.x = s.x - Math.cos(s.a + (i % 2 ? .5 : -.5)) * (26 + 12 * i); w.y = s.y - Math.sin(s.a + (i % 2 ? .5 : -.5)) * (26 + 12 * i); w.a = s.a; }); for (const o of [...this.drones, ...this.hunters, ...this.bots]) { o.x = s.x; o.y = s.y; } if (this.intro <= 0) { [s.x, s.y] = this.home; this.home = null; this.ev.push({ e: 'arrive', x: s.x, y: s.y }); } return; }
    this.time += dt; this.boost = Math.max(0, this.boost - dt); this.wait = Math.max(0, this.wait - dt); this.gold = Math.max(0, this.gold - dt); if (this.s.auto && !this.clear && !this.done) this.overload();
    this.fly(dt); if (!this.clear && !this.done) { this.fire(dt); this.ults(dt); } else { this.ray = null; this.ship.aim = null; this.acts = []; this.arcs = []; this.balls = []; this.mines = []; this.embers = []; this.fires.clear(); this.load = null; for (const o of this.bots) { o.on = 0; o.x += (this.ship.x - o.x) * dt; o.y += (this.ship.y - 40 - o.y) * dt; } } this.fliers(dt); this.sparks(dt);
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; if ((q.wait -= dt) <= 0) { this.queue.splice(i, 1); this.hit(q.c, q.r, q.dmg, true, q.who); } }
    this.pixels(dt); this.spend(dt); this.tutor(dt); this.works(dt);
    if (this.clear) { if (this.clear < 3.5) this.p.pull.fill(1, 0, this.p.n); if ((this.clear -= dt) <= 0) { this.clear = 0; this.done = true; this.won ||= this.time; this.ev.push({ e: 'won', took: this.time - this.start }); } }
  }
  /* ---------- 花钱 ---------- */
  // 一次只露一把新武器：前一把买了，下一把才出现
  offer() { for (const id in WEAPONS) if (!this.w[id]) return this.shut(id) ? null : id; return null; }
  price(id, k = 1) { const l = this.w[id]; if (!l) return WEAPONS[id].unlock; let p = 0; for (let i = 0; i < k; i++) p += cost(id, l + i, this.n); return p; } // 一次升 k 级的总价
  shut(id) { return !this.w[id] && this.n < WEAPONS[id].from; }
  buy(id, k = 1) { if (!this.w[id]) k = 1; const p = this.price(id, k); if ((!this.w[id] && this.offer() !== id) || this.px < p) return false; this.px -= p; this.seen[id] = 1; const l = this.w[id] || 0; this.w[id] = l + k; if (l && Math.floor((l + k) / 10) > Math.floor(l / 10)) this.ev.push({ e: 'jump', id }); return true; }
  tune() { const p = MILL.price(this.mill); if (this.px < p) return false; this.px -= p; this.mill++; return true; }
  /* ---------- 精炼台 ---------- */
  place(x, y) { this.base = { x, y, vx: 0, vy: 0 }; }
  size() { return MILL.hold(this.mill) + this.s.hold; }
  room() { return this.size() - this.ore[0]; }
  send() { if (!this.ore[0] || this.clear || this.done) return false; this.haul = 40; this.manual = null; this.think = 0; return true; } // 飞回去卸货，最多飞 40 秒
  tip(q) { this.vat[0] += q[0]; this.vat[1] += q[1]; this.ev.push({ e: 'tip', x: this.base.x, y: this.base.y, n: q[0] }); }
  // 掉在远处的像素和晶体攒多了，飞机就挑又多又近的一堆飞过去，捡得差不多了再回去挖
  tidy(F, W, go) {
    const p = this.p, s = this.ship, m2 = this.s.mag ** 2, heap = new Map; let n = 0; for (let i = 0; i < p.n; i++) { if (p.age[i] < 1 || p.pull[i] || (p.x[i] - s.x) ** 2 + (p.y[i] - s.y) ** 2 < m2) continue; const [c, r] = cellAt(p.x[i], p.y[i]), k = r * COLS + c; if (F[k] === -2 || W[k] > 45) continue; const v = p.k[i] ? 12 : 1, id = (r >> 2) * COLS + (c >> 2), q = heap.get(id); n += v; if (q) { q[0] += v; if (W[k] < W[q[1]]) q[1] = k; } else heap.set(id, [v, k]); }
    this.busy = n > (this.busy ? 10 : 50); if (!this.busy) return; let best = 0, k = -1; for (const [v, q] of heap.values()) { const e = Math.min(v, 60) / (W[q] + 5); if (e > best) { best = e; k = q; } } if (k >= 0) go(k);
  }
  tow(dt) { // 飞机用一根松松的绳子拖着台子：近了不动，绳子绷直了才慢慢跟上来，顺着挖空的路走
    const b = this.base, s = this.ship, F = this.from; if (!F) return; const at = (x, y) => { const q = cellAt(x, y); return q[1] * COLS + q[0]; }, mid = k => [cx(k % COLS, Math.floor(k / COLS)), cy(Math.floor(k / COLS))], k0 = at(b.x, b.y);
    let tx = s.x, ty = s.y, v = 0; if (F[k0] !== -2) { const far = this.steps[k0] - ROPE; if (far > 0 && !this.haul) { let k = k0; for (let i = 0; i < 2 && F[k] >= 0; i++) k = F[k]; [tx, ty] = mid(k); v = Math.min(this.s.speed * 1.5, far * CW * .55); } this.lost = 0; } else if ((this.lost = (this.lost || 0) + dt) > 1.2) v = 60; // 刚挖开的格子还没算进路线，等一下；真丢了才直接飘过去
    const d = Math.hypot(tx - b.x, ty - b.y) || 1, e = 1 - Math.exp(-1.2 * dt); b.vx += ((tx - b.x) / d * v - b.vx) * e; b.vy += ((ty - b.y) / d * v - b.vy) * e; const x = b.x + b.vx * dt, y = b.y + b.vy * dt;
    const step = k => { const [X, Y] = mid(k), l = Math.hypot(X - b.x, Y - b.y) || 1, go = Math.min(l, Math.max(40, v) * dt); return [b.x + (X - b.x) / l * go, b.y + (Y - b.y) / l * go]; }, free = p => this.open(...cellAt(...p));
    if (!free([b.x, b.y])) { // 万一在墙里：回最近的空格
      const [c, r] = cellAt(b.x, b.y); let m = 1e9, to = null; for (let j = r - 5; j <= r + 5; j++) for (let i = c - 5; i <= c + 5; i++) if (this.open(i, j)) { const e = Math.hypot(cx(i, j) - b.x, cy(j) - b.y); if (e < m) { m = e; to = [cx(i, j), cy(j)]; } } if (to) [b.x, b.y] = to; b.vx = b.vy = 0;
    } else if (free([x, y]) || this.lost > 1.2) { b.x = x; b.y = y; }
    else { let p = step(F[k0] >= 0 && v ? F[k0] : k0); if (!free(p)) p = step(k0); [b.x, b.y] = p; b.vx *= .8; b.vy *= .8; } // 要撞墙了：老实走格子中心，斜着会蹭到角就先回自己这格中心
    this.tight = Math.min(1, (F[k0] === -2 ? 0 : this.steps[k0]) / ROPE);
  }
  works(dt) {
    const b = this.base, s = this.ship; this.tow(dt);
    if (this.haul && (this.haul = Math.max(0, this.haul - dt)) === 0) this.think = 0;
    if (!this.haul && !this.manual && this.room() <= 0 && !(this.s.carry && this.drones.length) && (this.fed = (this.fed || 0) - dt) <= 0 && this.send()) this.fed = 3; // 舱满了自己飞回去；有了收集无人机就全交给它们
    if (this.ore[0] && Math.hypot(b.x - s.x, b.y - s.y) < 70) { this.tip(this.ore); this.ore = [0, 0]; this.haul = 0; this.think = 0; } // 路过也会顺手卸货
    // 一炉一炉地炼：一炉最多 smelt 块；炼完一定停 3 秒冷却，这时送来的矿排队等下一炉。warm 炉温：炼到哪红到哪，约六秒凉回白色
    const v = this.vat; if (!(this.brew > 0)) { this.warm = Math.max(0, (this.warm || 0) - dt / 6); this.chill = Math.max(0, (this.chill || 0) - dt); if (v[0] > 0 && !this.chill) this.brew = this.batch = Math.min(v[0], this.s.smelt); }
    if (this.brew > 0) { const n = Math.min(v[0], this.brew, this.s.smelt / MILL.time(this.mill) * dt), g = v[1] * n / v[0]; this.warm = Math.min(1, (this.warm || 0) + n / this.batch); v[0] -= n; v[1] -= g; this.brew -= n; if (v[0] < 1e-6) v[0] = v[1] = 0; if (this.brew < 1e-6 || !v[0]) { this.brew = 0; this.chill = 3; } this.cook = (this.cook || 0) + g * MILL.rate(this.mill) * this.s.gem; const w = Math.floor(this.cook); if (w) { this.cook -= w; this.cr += w; this.milled = (this.milled || 0) + w; } }
  }
  // 收集无人机的运货活：机舱有货就来接，一次只派一半的无人机；只有一架时攒到七成再一趟运完，省得顾不上捡像素
  carry(o) {
    const s = this.ship, b = this.base; if (o.load) { o.tx = b.x; o.ty = b.y; if (Math.hypot(o.x - b.x, o.y - b.y) < 26) { this.tip(o.load); o.load = null; o.job = 0; o.think = 0; } return true; }
    if (!o.job && this.s.carry && this.ore[0] >= (this.drones.length > 1 ? 6 : this.size() * .7) && !this.haul && this.drones.filter(d => d.job).length < Math.ceil(this.drones.length / 2)) o.job = 1;
    if (o.job && !this.ore[0]) o.job = 0; if (!o.job) return false; o.tx = s.x; o.ty = s.y;
    if (Math.hypot(o.x - s.x, o.y - s.y) < 34) { const n = Math.min(this.ore[0], (this.drones.length > 1 ? 12 : 30) + this.s.cargo * 8), v = this.ore[1] * n / this.ore[0]; o.load = [n, v]; this.ore[0] -= n; this.ore[1] -= v; if (!this.ore[0]) this.ore[1] = 0; } return true;
  }
  techPrice(id) { const c = TECH[id].cost, l = this.tech[id] || 0; return typeof c === 'function' ? Math.round(c(l)) : c[l]; }
  above() { let n = 0; for (const k in TECH) if (TECH[k].at[1] > 0 && TECH[k].at[1] <= GATE.row) n += this.tech[k] || 0; return n; } // 虚线上面点了几级
  gated(id) { return TECH[id].at[1] > GATE.row && this.above() < GATE.need; }
  ready(id) { const { need, needs, gun } = TECH[id]; return !!this.tech[id] || (needs || (need ? [need] : [])).every(k => this.tech[k]) && (!gun || !!this.w[gun]) && !this.gated(id); }
  next() { for (const id in WEAPONS) if (!this.w[id]) return id; return null; } // 下一把：提前露个面，只露这一把
  learn(id) { const l = this.tech[id] || 0; if (l >= TECH[id].max || !this.ready(id) || this.cr < this.techPrice(id)) return false; this.cr -= this.techPrice(id); this.tech[id] = l + 1; this.stats(); this.crew(); if (id === 'rich') this.enrich(); return true; }
  // 富矿：当场把没挖的普通方块变成一批晶簇和元素核
  enrich() { const L = this.cur, pool = []; for (let i = 0; i < L.type.length; i++) if (L.type[i] === 1) pool.push(i); const turn = (i, t) => { if (L.type[i] !== 1) return; L.type[i] = t; L.hp[i] = this.full(L, i); L.crack[i] = 0; this.ev.push({ e: 'dirty', c: i % COLS, r: Math.floor(i / COLS) }); }, pick = () => pool[Math.floor(this.R() * pool.length)]; if (!pool.length) return; const part = L.left / L.total; for (let k = 0; k < 26 * part; k++) { const i = pick(), c = i % COLS, r = Math.floor(i / COLS); turn(i, 3); for (const [dx, dy] of neigh(r)) if (this.R() < .42) turn((r + dy) * COLS + c + dx, 3); } for (let k = 0; k < 20 * part; k++) turn(pick(), 4 + k % 4); }
  // 觉醒：武器到 AWAKE_AT 级后用晶体点，之后隔一阵自己放一次大招
  get awakeAt() { return this.lot('rage') ? 6 : AWAKE_AT; }
  canAwake(id) { return (this.w[id] || 0) >= this.awakeAt; }
  awakePrice(id) { return AWAKE[id].cost[this.awake[id] || 0]; }
  wake(id) { const l = this.awake[id] || 0; if (!this.canAwake(id) || l >= 3 || this.core < this.awakePrice(id)) return false; this.core -= this.awakePrice(id); this.awake[id] = l + 1; this.rest[id] = 1.5; return true; }
  buyPerm(id) { const l = this.perm[id] || 0, p = PERM[id].cost(l); if (l >= PERM[id].max || this.light < p) return false; this.light -= p; this.perm[id] = l + 1; this.stats(); this.crew(); return true; }
  lightNow() { return lightFor(this.done ? STEPS : this.n - 1); }
  lot(k) { return this.fates[k] || 0; } // 某种重生加成叠了几层
  draw() { const R = rng(this.births * 7919 + 31), all = Object.keys(FATES).filter(k => this.lot(k) < FATE_MAX), out = []; for (let i = 0; i < 9; i++) R(); while (out.length < 3 && all.length) out.push(...all.splice(Math.floor(R() * all.length), 1)); return out; } // 这次能选的三张
  tutor(dt) { // 科技记忆：每 0.5 秒点一个，挑能点里最便宜的；攒够了才点，不跳过。核心没有上限，别的都点完才轮到它
    if (!this.perm.study || !this.study || (this.pupil = (this.pupil || 0) - dt) > 0) return; this.pupil = .5; let b = null; for (const id in TECH) if ((this.tech[id] || 0) < TECH[id].max && this.ready(id) && (!b || (id === 'core') < (b === 'core') || (id === 'core') === (b === 'core') && this.techPrice(id) < this.techPrice(b))) b = id; if (b && this.learn(b)) this.ev.push({ e: 'learnt', id: b });
  }
  spend(dt) { // 自动升级：每 0.8 秒升一把最便宜的
    if (!this.perm.auto || !this.auto || (this.clerk = (this.clerk || 0) - dt) > 0) return; this.clerk = .8; let b = null; for (const id in this.w) if (!b || this.price(id) < this.price(b)) b = id; if (b && this.price(b) <= this.px * .6) this.buy(b);
  }
  rebirth(fate) {
    const g = this.lightNow(); if (!g) return false; const offer = this.draw(); this.light += g; this.births++; this.px = 0; this.cr = 0; this.core = 0; const old = this.w; this.w = { laser: 1 };
    if (this.perm.keep) for (const k in old) this.w[k] = 1; this.tech = {}; const woke = this.awake; this.awake = {}; if (this.perm.recall) for (const k in woke) this.awake[k] = 1; if (offer.includes(fate)) this.fates[fate] = this.lot(fate) + 1; this.begin(); this.ev.push({ e: 'rebirth', fate }); return true;
  }
}
export { REBIRTH_AT };
