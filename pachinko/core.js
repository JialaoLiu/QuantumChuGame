// 规则和物理，不碰画面，node 里也能跑。
import { R, BALL, NAIL, RAIL, A0, A1, STOP, UPS, PAY, TRUE, YEN, NIGHTS, MACHINES, TREE, HESO, COUNT, HOLD, HOLDT, TAPS, LOAD, SOAK, DEAR, DEARX, WAIT, DRIP, THIRST, RUSH, SHOW, YEARS, PACE, PEG, HUE, board, guards, wide, gap, rich, price } from './data.js';
const DISC = .25, G = 720, D = Math.PI / 180, CAP = 96, KEYS = Object.keys(UPS), TK = Object.keys(TREE), ACT = TK.filter(k => TREE[k].act);
export { ACT };
export class Game {
  constructor(s, rnd = Math.random) {
    s = s || {}; this.rnd = rnd; this.balls = []; this.ev = []; const n = (k, d = 0) => Number.isFinite(s[k]) ? s[k] : d;
    for (const [k, d] of [['px', 72], ['tray', s.px === undefined ? 12 : 0], ['out', 0], ['time', 0], ['rate', 0], ['jack', 0], ['best', 0], ['feel', 0], ['cash', 0], ['fired', 0], ['back', 0], ['loop', 0], ['stay', 0], ['rush', 0], ['ren', 0], ['hits', 0], ['turn', 0]]) this[k] = n(k, d); this.hist = Array.isArray(s.hist) ? s.hist.map(Number).filter(Number.isFinite).slice(-10) : [];
    this.m = Math.max(0, Math.min(MACHINES.length - 1, Math.floor(n('m')))); this.ups = Object.fromEntries(KEYS.map(k => [k, Math.max(0, Math.min(UPS[k].max, Math.floor(s.ups?.[k] || 0)))])); this.tech = Object.fromEntries(TK.map(k => [k, Math.max(0, Math.min(TREE[k].max, Math.floor(s.tech?.[k] ?? (k === 'buy' ? s.tech?.lever : k === 'midas' ? s.tech?.slow : 0) ?? 0) || 0))])); this.cd = Object.fromEntries(ACT.map(k => [k, Math.max(0, +s.cd?.[k] || 0)])); this.fx = {}; this.titled = !!s.titled; this.kept = !!s.kept;
    this.sum = 0; this.tick = 0; this.next = 1.2; this.ring = 0; this.dry = 0; this.spins = 0; const { rush, ren } = this; this.setup(); this.rush = rush; this.ren = ren; if (s.fever?.all) this.fever = { ...s.fever }; this.base = Array.isArray(s.base) ? s.base.map(Number) : [0, 0];
  }
  setup() { this.shows = []; this.now = null; this.b = board(this.m); this.pin(); this.balls.length = 0; this.reel = { on: false, t: 0, r: [3, 5, 7], hold: [] }; this.inside = []; this.fever = null; this.rush = 0; this.ren = 0; this.chu = 0; this.flap = 0; this.fx = {}; }
  /* 把学会的钉子插到盘上 */
  pin() { const h = this.b.hot, at = { gold: 0, split: 1, again: 2, bolt: 3 }; for (const n of h) n.p = null; this.pegs = []; let used = new Set; for (const k in at) for (let i = 0; i < this.tech[k]; i++) { let j = at[k] + i * 4; while (used.has(j % h.length)) j++; j %= h.length; used.add(j); this.pegs.push(h[j].p = { k, x: h[j][0], y: h[j][1], cd: 0, v: 0, i }); } }
  hue(p) { return HUE[Math.floor(this.time / 1.7 + p.i * .75) % 3]; }
  save() { const o = {}; for (const k of ['px', 'tray', 'out', 'time', 'rate', 'jack', 'best', 'feel', 'cash', 'fired', 'back', 'loop', 'stay', 'rush', 'ren', 'm', 'ups', 'tech', 'fever', 'titled', 'kept', 'hits', 'turn', 'hist', 'cd', 'base']) o[k] = this[k]; o.at = Date.now(); return o; }
  get M() { return MACHINES[this.m]; } p(k) { return this.tech[k] * (TREE[k].pct || 0) / 100; }
  get hand() { return this.loop ? 4 : this.M.hand; }
  get bet() { return rich(this.ups.pay) * this.M.toll; } get mult() { return this.bet * (1 + this.p('deep')); } get toll() { return this.M.toll; }
  cost(k) { return Math.ceil(UPS[k].cost * UPS[k].grow ** this.ups[k] * this.M.toll * (k === 'pay' ? DISC ** this.m : 1)); }
  /* 升级一直留着；每台把上限放开一截 */
  most(k) { return UPS[k].cap[this.top]; }
  buy(k) { const c = this.cost(k); if (this.ups[k] >= this.most(k) || this.px < c) return false; this.px -= c; this.ups[k]++; this.ev.push({ e: 'up', k }); return true; }
  /* 科技树 */
  get top() { return this.loop ? 3 : this.m; }
  can(k) { const t = TREE[k]; return t.era <= this.top && this.tech[k] < t.max && (!t.need || this.tech[t.need] > 0); }
  learn(k) { const c = price(k, this.tech[k]); if (!this.can(k) || this.feel < c) return false; this.feel -= c; this.tech[k]++; if (PEG[k]) this.pin(); this.ev.push({ e: 'learn', k }); this.shows.push({ k, i: this.tech[k] - 1 }); return true; }
  get quota() { return this.M.quota; } get empty() { return this.out >= this.quota; } get right() { return this.rush > 0; }
  fresh() { this.base = [this.fired, this.back]; this.px = 28 * this.bet; this.tray = 12; this.out = 0; this.rate = 0; this.stay = 0; this.idle = 0; this.ring = 0; this.hits = 0; this.turn = 0; this.hist = []; for (const k of ACT) this.cd[k] = 0; this.setup(); }
  /* 明天再来：换下一台。钱揣走（他以为的），手艺留下 */
  move() { if (!this.empty || this.m >= MACHINES.length - 1) return null; const won = Math.floor(this.out); this.cash += won; this.m++; this.fresh(); this.ev.push({ e: 'machine' }); return won; }
  /* 再打最后一颗：回到第一台，手艺全留 */
  round2() { this.m = 0; this.loop++; this.time = 0; this.kept = false; this.stop = false; this.fired = this.back = this.cash = 0; for (const k of KEYS) this.ups[k] = 0; this.fresh(); this.ev.push({ e: 'machine' }); }
  /* 真账：整局当一晚，乘以来过的晚数 */
  get bill() { const night = Math.min(1, this.time / 60 * PACE / Math.max(1, this.fired)), k = YEARS * NIGHTS * night; return { years: YEARS, nights: YEARS * NIGHTS, fired: this.fired * k, back: this.back * k, yen: YEN, net: (this.back - this.fired) * k * YEN, dream: this.cash + this.out }; }
  /* 赢来的珠子一部分（SOAK）掉回盘里接着打，其余换成现金；盘里有一把了就全换现金 */
  back1(v) { const b = Math.max(0, Math.min(this.load - this.tray, v / this.bet * SOAK)); this.tray += b; this.px += v - b * this.bet; return b; }
  give(n, p, o) { const v = n * this.mult * (o?.gold ? 10 : 1), b = this.back1(v); this.out += v; this.sum += v; if (this.fever) this.fever.won += v; if (o && !o.free) this.back += p.k === 'gate' && this.fever && this.fever.round > this.M.rounds ? 0 : TRUE[p.k]; this.ev.push({ e: 'win', k: p.k, x: p.x, y: p.y, v, n, b, gold: o?.gold, pour: o?.pour }); }
  launch(o) { const p = this.right ? .93 + this.rnd() * .14 : .12 + this.rnd() * .72, a = A0 * D, r = R - BALL, v = 628 + 235 * p; this.balls.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, slow: 0, t: 0, lane: true, gold: !!this.fx.midas || !!this.fever && this.rnd() < this.p('rain'), ...o }); return p; }
  fire() { if (this.balls.length >= CAP) return false; const c = this.bet; if (this.tray < 1) return false; this.tray--; this.sum -= c; this.fired++; const p = this.launch({ c }); if (this.rnd() < this.p('twin')) this.twin = .09; this.ev.push({ e: 'fire', p, c }); return true; }
  /* 盘里的珠子打一颗少一颗。打空了连按三下 PUSH：钱够一把就买一把，不够就免费怼一颗，没中退一颗 */
  get left() { return Math.floor(this.tray + 1e-6); } get load() { return LOAD(this.ups.fire); }
  get full() { const v = this.load * this.bet; return Math.max(v, Math.min(v * DEARX[this.m], Math.ceil(this.cost('pay') * DEAR))); } get rich() { return this.px >= this.full; }
  refill(auto) { const n = this.load, v = this.full; this.px -= v; this.tray += n; this.ring = this.combo = this.idle = 0; this.ev.push({ e: 'refill', n, v, auto }); }
  get low() { return !this.fever && this.tray < 1; }
  tap() { if (!this.low) return false; this.ring++; this.idle = 0; this.spare = 1.2; const full = this.ring >= TAPS, buy = full && this.rich; if (full && !buy) this.combo = (this.combo || 0) + 1; this.ev.push({ e: 'tap', n: this.ring, full, buy, c: this.combo || 0 }); if (buy) this.refill(); else if (full) { this.ring = 0; this.fired++; this.launch({ dream: true }); } return true; }
  /* 按 PUSH：空盘算三下里的一下，不然打一颗。按住不放先等 HOLDT[0] 秒，再每 HOLDT[1] 秒替你按一下 */
  press() { if (this.low) this.tap(); else this.poke(); }
  hold() { this.press(); this.held = true; this.rep = HOLDT[0]; }
  /* 点一下 PUSH：马上打一颗，想点多快点多快，每颗都收钱 */
  poke() { if (this.stop) return; const ok = this.fire(); this.ev.push({ e: 'push', ok }); }
  /* 主动技能 */
  cast(k) {
    const l = this.tech[k]; if (!l || this.cd[k] > 0) return false; this.cd[k] = TREE[k].act * (1 - .06 * (l - 1));
    if (k === 'burst') { const n = 14 + l * 8; for (let i = 0; i < n && this.balls.length < CAP + 30; i++) { const x = (this.rnd() - .5) * 300; this.balls.push({ x, y: -150 - this.rnd() * 30, vx: (this.rnd() - .5) * 160, vy: 420 + this.rnd() * 120, slow: 0, t: 0, lane: false, free: true, up: .55, gold: this.rnd() < .08 + this.tech.gold * .02 }); } }
    else { this.fx[k] = k === 'midas' ? 1 + l : 4 + l * 1.5; if (k === 'midas') for (const o of this.balls) if (!o.dead) o.gold = true; } // 点金：场上的一起变金，这几秒新打出来的也是金的
    this.ev.push({ e: 'cast', k }); return true;
  }
  /* 学会一样就演给他看：光飞过去，落下的那一刻起作用。钉子是钉进去再掉一颗珠子撞它。科技树挡着盘面时（hide）先等着 */
  waiting(p) { const n = this.now; return this.shows.some(q => q.k === p.k && q.i === p.i) || !!n && !n.hit && n.k === p.k && n.i === p.i; }
  show(dt) {
    const n = this.now; if (n?.p) { const p = this.pegs.find(p => p.k === n.k && p.i === n.i); if (p && p !== n.p) { n.p = p; if (p.x !== n.x || p.y !== n.y) { n.x = p.x; n.y = p.y; if (!n.hit) this.ev.push({ e: 'aim', x: p.x, y: p.y }); } } } // 演到一半又学了别的，钉子会重排，跟着换位置
    if (!n) { if (!this.shows.length || this.hide) return; const q = this.now = { ...this.shows.shift(), t: 0 }, p = PEG[q.k] && this.pegs.find(p => p.k === q.k && p.i === q.i); if (p) { q.p = p; q.x = p.x; q.y = p.y; } this.ev.push({ e: 'show', k: q.k, x: q.x, y: q.y }); return; }
    n.t += dt * (1 + Math.min(2, this.shows.length * .5)); if (!n.hit && n.t > .62) { n.hit = true; this.ev.push({ e: 'land', k: n.k, x: n.x, y: n.y }); const drop = (x, y) => this.balls.push({ x, y, vx: 0, vy: -20, slow: 0, t: 0, lane: false, free: true }); if (n.p) { n.p.v = 1.5; n.p.cd = 0; if (n.k === 'bolt') for (const s of [-1, 1]) drop(n.x + s * 34, n.y + 26); } else if (n.k === 'twin') { this.launch({ free: true }); this.twin = .09; } }
    if (n.p && !n.drop && n.t > 1) { n.drop = true; this.balls.push({ x: n.x + (this.rnd() - .5), y: n.y + 15, vx: 0, vy: -30, slow: 0, t: 0, lane: false, free: n.k !== 'split' }); /* 送的珠子不会再分裂，演示分裂钉要用正经珠子 */ if (n.k === 'split') this.fired++; } if (n.t > 1.15) this.now = null;
  }
  step(dt) {
    if (this.stop) return; this.show(dt); if (this.spare > 0 && (this.spare -= dt) <= 0) { this.combo = 0; } this.time += dt; this.stay += dt; this.tick += dt; if (this.tick >= 1) { this.rate += (this.sum / this.tick - this.rate) * (this.stay < 30 ? .15 : .035); this.sum = 0; this.tick = 0; }
    for (const k of ACT) { if (this.cd[k] > 0) this.cd[k] = Math.max(0, this.cd[k] - dt); if (this.tech.auto && this.tech[k] && !this.cd[k] && this.stay > 5 && !(k === 'open' && this.fever)) this.cast(k); } for (const k in this.fx) if ((this.fx[k] -= dt) <= 0) delete this.fx[k];
    if (!this.fever) this.thirst = (this.thirst || 0) + dt;
    if (this.held && (this.rep -= dt) <= 0) { this.rep += HOLDT[1]; this.press(); }
    if ((this.next -= dt) <= 0) { if (!this.low && this.fire()) { this.next += gap(this.ups.fire) / (1 + this.p('quick')) * (this.fever ? .6 : 1); } else this.next = 0; }
    if (this.twin > 0 && (this.twin -= dt) <= 0) this.launch({ free: true });
    if (this.low) { this.idle = (this.idle || 0) + dt; if (this.rich) { if (this.idle > WAIT[this.tech.buy]) this.refill(true); } else if (this.idle > DRIP) { this.idle = 0; this.fired++; this.launch(); } } else this.idle = 0; // 没人按：买得起就自己买，买不起隔几秒自己掉一颗
    this.play(dt); this.spin(dt); for (const w of this.b.mills) { w.a += w.v * dt; w.v *= Math.exp(-dt * .9); } if (this.flap > 0) this.flap -= dt; for (const p of this.pegs) if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
    const B = this.balls, bd = dt; for (let i = B.length - 1; i >= 0; i--) { const o = B[i]; if (!this.roll(o, bd)) { const j = B.indexOf(o); if (j >= 0) { B[j] = B.at(-1); B.pop(); } } }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.lane || b.lane || a.home >= 0 || b.home >= 0 || a.dead || b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy, m = BALL * 2; if (q >= m * m || q < .001) continue; const d = Math.sqrt(q), nx = dx / d, ny = dy / d, h = (m - d) / 2; a.x -= nx * h; a.y -= ny * h; b.x += nx * h; b.y += ny * h; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const k = v * .82; a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny; if (v < -60) this.ev.push({ e: 'clack', x: a.x, y: a.y, v: -v }); } }
  }
  /* 大当 */
  win(d, odd) {
    const first = !this.jack; this.spare = this.ring = this.combo = 0; this.jack++; this.hits++; this.hist.push(this.turn); if (this.hist.length > 10) this.hist.shift(); this.turn = 0; this.ren++; this.best = Math.max(this.best, this.ren); this.rush = 0; const pt = 2 + (this.ren > 1 ? 1 : 0); this.feel += pt; this.reel.hold.length = Math.min(this.reel.hold.length, HOLD);
    const of = Math.round(this.M.rounds * (1 + this.p('round'))); this.thirst = 0; this.fever = { round: 0, of, n: 0, all: of * COUNT, t: 0, odd, won: 0, d }; this.ev.push({ e: 'jackpot', d, ren: this.ren, first, pt, odd });
  }
  lucky() { const first = !this.jack && !this.fever && ++this.spins === 2; return first || this.thirst > THIRST[this.m] || this.rnd() < Math.min(.9, this.M.odds * (1 + this.p('luck')) * (this.rush > 0 ? 3.5 : 1)); }
  keep() { return this.rnd() < .4 + this.p('rush'); }
  lose() { if (this.rush > 0) this.rush--; if (!this.rush && this.ren) { this.ren = 0; this.ev.push({ e: 'cold' }); } }
  play(dt) {
    this.chu += dt; const f = this.fever; if (!f) return; f.t += dt; const [a, b, c] = SHOW, to = Math.floor(f.all * Math.max(0, Math.min(1, (f.t - a) / (b - a))) + 1e-6);
    while (f.n < to) { f.n++; f.round = Math.ceil(f.n / COUNT); this.give(PAY.gate, this.b.pockets.find(p => p.k === 'gate'), { gold: this.rnd() < this.p('rain'), pour: true }); }
    if (f.t >= c) { this.fever = null; if (f.odd) this.rush = RUSH; else this.ren = 0; this.ev.push({ e: 'end', odd: f.odd, won: f.won }); }
  }
  /* 液晶：进洞那一刻就定好 */
  draw() {
    const win = this.lucky(), a = 1 + Math.floor(this.rnd() * 9); let to; if (win) { const odd = this.keep(), v = odd ? 1 + 2 * Math.floor(this.rnd() * 5) : 2 + 2 * Math.floor(this.rnd() * 4); to = [v, v, v]; } else if (this.rnd() < .17) to = [a, 1 + (a - 1 + (this.rnd() < .5 ? 1 : 8)) % 9, a]; else { const c = 1 + (a + Math.floor(this.rnd() * 8)) % 9; to = [a, 1 + Math.floor(this.rnd() * 9), c === a ? 1 + a % 9 : c]; }
    const near = to[0] === to[2], x = this.rnd(), c = win ? x < .3 ? 0 : x < .5 ? 1 : x < .7 ? 2 : x < .94 ? 3 : 4 : near ? x < .6 ? 0 : x < .85 ? 1 : x < .97 ? 2 : 3 : x < .95 ? 0 : 1; return { to, win, near, c };
  }
  spin(dt) {
    // 翅膀和旋转盘：珠子在里面滚一会儿，才知道中没中
    for (let i = this.inside.length - 1; i >= 0; i--) { const q = this.inside[i]; if ((q.t += dt) < q.len) continue; this.inside.splice(i, 1); if (this.fever) continue; if (q.win) { this.win(7, this.keep()); this.inside.length = 0; break; } this.ev.push({ e: 'miss' }); this.lose(); }
    const q = this.reel; if (!q.on) { if (!this.fever && q.hold.length && (q.rest = (q.rest || 0) - dt) <= 0) { const h = q.hold.shift(), k = (this.rush > 0 ? .55 : q.hold.length > 2 ? .75 : 1) * (this.m === 3 ? .7 : 1); Object.assign(q, h, { on: true, t: 0, hot: 0, stop: h.near ? [1.4 * k, 6.2 * (k < .6 ? .65 : 1), 2.1 * k] : [1.4 * k, 2.7 * k, 2 * k] }); this.ev.push({ e: 'spin', c: h.c }); } return; }
    const was = q.t; q.t += dt; q.stop.forEach((s, i) => { if (was < s && q.t >= s) { this.ev.push({ e: 'stop', i, win: q.win }); if (i === 2 && q.near) this.ev.push({ e: 'near' }); } });
    if (q.t > Math.max(...q.stop) + (q.near ? .8 : .35)) { q.on = false; q.rest = .15; q.r = q.to; if (this.fever) return; if (q.win) this.win(q.to[0], q.to[0] % 2 === 1); else { if (q.near) this.ev.push({ e: 'miss' }); this.lose(); } }
  }
  get wing() { return this.rush > 0 && this.chu % 2.2 < 1.5; } get flapping() { return this.M.kind === 'wing' && !this.fever && this.flap > 0 && this.flap % .9 < .72; } get gate() { return !!this.fever || !!this.fx.open; }
  enter(p, o) { if (this.inside.length > 3) return; this.give(PAY[p.k], p, o); if (this.fever) return; const win = this.lucky(); this.inside.push({ t: 0, win, len: this.M.kind === 'croon' ? 4.4 : 2.4, x: o.x, s: this.rnd() }); this.ev.push({ e: 'catch' }); }
  hit(o, cx, cy, r, e, kick = 22) { const dx = o.x - cx, dy = o.y - cy, m = r + BALL, q = dx * dx + dy * dy; if (q >= m * m) return 0; const d = Math.sqrt(q) || .01, nx = dx / d, ny = dy / d, v = o.vx * nx + o.vy * ny; o.x = cx + nx * m; o.y = cy + ny * m; if (v >= 0) return 0; o.vx -= (1 + e) * v * nx; o.vy -= (1 + e) * v * ny; if (v < -30) o.vx += (this.rnd() - .5) * kick; return -v; }
  /* 珠子碰到亮着的特殊钉子 */
  ping(p, o) {
    if (p.k !== 'again' && o.free && p.k === 'split' || !this.hide && this.waiting(p)) return; const k = p.k === 'again' ? this.hue(p) : p.k; if (k === 'gold' && o.gold) return; p.cd = PEG[p.k]; p.v = 1; this.ev.push({ e: 'peg', k, x: p.x, y: p.y });
    if (k === 'gold') o.gold = true; else if (k === 'home') { o.home = 0; o.hx = o.x; o.hy = o.y; }
    else if (k === 'split') for (const s of [-1, 1]) { if (this.balls.length < CAP) this.balls.push({ x: o.x + s * 7, y: o.y + 5, vx: s * 110, vy: 90, slow: 0, t: 0, lane: false, free: true, gold: o.gold }); }
    else { const to = []; for (const b of this.balls) { if (b === o || b.lane || b.up > 0 || b.home >= 0 || b.dead || Math.hypot(b.x - p.x, b.y - p.y) > 120) continue; to.push([b.x, b.y]); b.dead = true; this.give(PAY.side, { k: 'side', x: b.x, y: b.y }, { ...b, free: true }); } this.ev.push({ e: 'bolt', x: p.x, y: p.y, to }); }
  }
  roll(o, dt) {
    if (o.dead) return false; if (o.home >= 0) { o.home += dt * 1.7; const u = Math.min(1, o.home), v = 1 - u; o.x = v * v * o.hx + 2 * u * v * o.hx * .4 + u * u * HESO.x; o.y = v * v * o.hy + 2 * u * v * (o.hy + 60) + u * u * HESO.y; if (u < 1) return true; this.take(this.b.pockets[0], o); return false; }
    o.t += dt; o.vy -= G * dt; if (o.up > 0) { o.up -= dt; o.x += o.vx * dt; o.y += o.vy * dt; const r = Math.hypot(o.x, o.y); if (r > R - 14) { o.x *= (R - 14) / r; o.y *= (R - 14) / r; o.up = 0; } if (Math.abs(o.x) < 140 && o.y > -58 && o.y < 160) o.x += Math.sign(o.x || 1) * 420 * dt, o.up = Math.max(o.up, .02); return true; } // 喷珠：先冲上去，绕开液晶
    const s = Math.hypot(o.vx, o.vy); if (!o.lane && s > 540) { o.vx *= 540 / s; o.vy *= 540 / s; } const py = o.y;
    if (!o.lane) { const mg = this.p('magnet'); if (mg && o.y < -30 && o.y > HESO.y) o.vx += Math.max(-1, Math.min(1, (HESO.x - o.x) / 30)) * mg * 210 * dt; if (this.gate && mg && o.y < -120) o.vx -= Math.sign(o.x) * mg * 120 * dt; }
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (o.y < (o.low ?? 999) - 5) { o.low = o.y; o.slow = 0; } else if (!o.lane && (o.slow += dt) > 1.1) { o.slow = .6; o.low = o.y; o.nudge = (o.nudge || 0) + 1; o.vx += (this.rnd() - .5) * 200 * o.nudge; o.vy = 80 + 30 * o.nudge; }
    let rad = Math.hypot(o.x, o.y), a = Math.atan2(o.y, o.x) / D; if (a < -90) a += 360;
    if (rad > R - BALL) { const nx = o.x / rad, ny = o.y / rad, v = o.vx * nx + o.vy * ny; o.x = nx * (R - BALL); o.y = ny * (R - BALL); if (v > 0) { const k = v > 80 ? 1.35 : 1; o.vx -= k * v * nx; o.vy -= k * v * ny; if (v > 80) this.ev.push({ e: 'wall', v }); } }
    if (o.lane) { if (a < A1 - 3) o.lane = false; else if (a > A0 - 1 && o.vy < 0 && o.t > .1) { if (!o.free && o.c) { this.px += o.c; this.sum += o.c; this.fired--; } this.ev.push({ e: 'foul' }); return false; } }
    if (a > A1 && a < A0 + 12 && !o.lane && rad > RAIL - BALL - 1) { const nx = o.x / rad, ny = o.y / rad, v = o.vx * nx + o.vy * ny, r = RAIL - BALL - 1; o.x = nx * r; o.y = ny * r; if (v > 0) { o.vx -= 1.4 * v * nx; o.vy -= 1.4 * v * ny; } }
    if (o.x > 0) this.hit(o, Math.cos(STOP * D) * (R - 4), Math.sin(STOP * D) * (R - 4), 8, .35); if (o.lane) return true;
    for (const n of this.b.near[Math.floor((o.y + 240) / 15)] || []) { const dx = o.x - n[0]; if (dx > 8 || dx < -8) continue; const v = this.hit(o, n[0], n[1], NAIL, .5); if (v > 26) { this.ev.push({ e: 'nail', x: n[0], y: n[1], v }); if (n.p && !n.p.cd) this.ping(n.p, o); if (o.dead) return false; } }
    if (o.y < -45 && o.y > -125) { if (this.gl !== this.ups.nail || this.gb !== this.b) { this.gl = this.ups.nail; this.gb = this.b; this.gn = guards(this.m, this.gl); } for (const [x, y] of this.gn) { const v = this.hit(o, x, y, NAIL, .4); if (v > 26) this.ev.push({ e: 'nail', x, y, v }); } }
    for (const w of this.b.mills) { const v = this.hit(o, w.x, w.y, 11, .35, 50); if (v > 10) { w.v += (o.x > w.x ? -1 : 1) * (4 + v * .05); w.v = Math.max(-26, Math.min(26, w.v)); o.vx += w.v * 2.5; this.ev.push({ e: 'mill', x: w.x, y: w.y }); } }
    if (this.flapping && o.y > 96 && o.y < 168 && Math.abs(o.x) < 118) { this.enter({ k: 'wing', x: Math.sign(o.x) * 70, y: 140 }, o); return false; }
    for (const [x0, y0, x1, y1, r] of this.b.segs) { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.y - y0) * dy) / (dx * dx + dy * dy))), v = this.hit(o, x0 + dx * t, y0 + dy * t, r, .35); if (v > 40) this.ev.push({ e: 'roof', v }); }
    for (const p of this.b.pockets) { if (p.k === 'gate' && !this.gate) continue; if (p.k === 'chu' && !this.wing) { this.hit(o, p.x, p.y + 6, 7, .5, 90); continue; } const w = p.k === 'chu' ? 24 : p.k === 'start' ? p.w + wide(this.ups.nail) : p.w, top = p.y + (p.k === 'chu' ? 12 : 4);
      if (p.k !== 'gate') { this.hit(o, p.x - w - 1, top - 4, 1.4, .3); this.hit(o, p.x + w + 1, top - 4, 1.4, .3); } if (py >= top - 4 && o.y < top - 4 && Math.abs(o.x - p.x) < w) { this.take(p, o); return false; } }
    if (o.y < -200) { if (o.dream) { this.tray++; this.ev.push({ e: 'again', x: o.x, y: o.y, v: this.bet }); } this.ev.push({ e: 'lost', x: o.x, y: o.y }); return false; } return true;
  }
  take(p, o) {
    if (p.k === 'sky') return this.enter(p, o); this.give(PAY[p.k], p, o); const K = this.M.kind;
    if (p.k === 'gate') ; else if (p.k !== 'side') { if (!this.fever) this.turn++; if (K === 'wing') { if (!this.fever) this.flap = this.rush > 0 || !this.jack ? 1.8 : .9; } else if (K === 'reel' && this.reel.hold.length < HOLD) { const h = this.draw(); this.reel.hold.push(h); this.ev.push({ e: 'hold', c: h.c }); } else if (K === 'croon' && this.rush > 0 && this.inside.length < 1 && !this.fever) this.enter(p, o); }
  }
}
