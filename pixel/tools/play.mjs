// node tools/play.mjs [种子] : 模拟一个普通玩家从头打到通关，打印每清 1/12 的耗时、几下打碎、各武器贡献
import { Game } from '../core.js'; import * as Dt from '../data.js'; const { WEAPONS, TECH, PERM, WORLD } = Dt;
const arg = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), seed = +arg.seed || 7; for (const k of ['hp', 'hpGrow', 'valueGrow']) if (arg[k]) WORLD[k] = +arg[k]; for (const id in WEAPONS) if (arg[id]) WEAPONS[id].base = +arg[id];
const goals = (arg.goals || '5,8,10').split(',').map(Number), g = new Game(null, { seed, pixels: 500 }), T = { power: 1, wing: 2, over: 3, value: 4, mag: 5, drone: 0, hunter: 4, wingp: 7, crit: 8, elem: 9, speed: 10, auto: 11, rich: 12 };
let t = 0, last = 0, n = 1, wait = 0, buys = 0, gap = 0, bg = 0; const D = 1 / (+arg.fps || 20), rows = []; let lit = 0, trips = 0, left = [], away = 0, ore = 0; g.log = {};
const mult = { missile: l => WEAPONS.missile.count(l) * 2.8, arc: l => WEAPONS.arc.count(l), ball: l => WEAPONS.ball.count(l) * 1.2, rail: () => 22, beam: () => 2.2, hole: () => 25 * 12 };
const dps = (id, l) => l ? WEAPONS[id].dmg(l) / WEAPONS[id].every(l) * (mult[id] ? mult[id](l) : 1 + g.wings.length * g.s.wingp) : 0;
const hits = () => WORLD.hp * WORLD.hpGrow ** (g.n - 1) / (WEAPONS.laser.dmg(g.w.laser) * g.s.dmg); let h0 = hits();
while (!g.done && t < 17000) {
  g.step(D); for (const e of g.ev) if (e.e === 'tip') ore += e.n; g.ev.length = 0; t += D; gap += D; if (g.haul) away += D;
  if ((wait -= D) <= 0) { wait = 1.2;
    let b = null, bv = 0; for (const id in WEAPONS) { const l = g.w[id] || 0, v = (dps(id, l + 1) - dps(id, l)) / g.price(id) * (l ? 1 : 3); if ((g.w[id] || g.offer() === id) && (l || g.price(id) < g.px * 1.01) && v > bv) { bv = v; b = id; } } if (b && g.buy(b)) { buys++; bg = Math.max(bg, gap); gap = 0; }
    const c = Object.keys(TECH).filter(k => g.ready(k) && (g.tech[k] || 0) < TECH[k].max).sort((a, b) => g.techPrice(a) * (1 + (T[a] ?? 5) * .08) - g.techPrice(b) * (1 + (T[b] ?? 5) * .08))[0]; if (c && g.learn(c)) buys++;
    if (Dt.MILL.price(g.mill) < g.px * .15) g.tune(); if (!(g.s.drones && g.s.carry) && g.room() <= 0 && !g.haul) { g.send(); trips++; }
    for (const k of Object.keys(WEAPONS)) if (g.canAwake(k) && (g.awake[k] || 0) < 3 && g.wake(k)) buys++;
    for (const k of ['auto', 'dmg', 'val', 'start', 'keep', 'recall']) g.buyPerm(k); g.overload();
    // 不给 goals 就像真人那样：这一段磨了三分钟以上、换到的白光又够多，就重生
    if (!arg.goals && !g.done && t - last > 180 && g.lightNow() >= Math.max(1, lit * .5)) { lit += g.lightNow(); rows.push({ 轮: g.births + 1, 重生于: Math.round(g.part() * 100) + '%', 分钟: +((t - last) / 60).toFixed(1), 累计: +(t / 60).toFixed(0), 最长没得买秒: Math.round(bg), 白光: lit }); const crb = g.cr, lv = { ...g.tech }; g.rebirth(g.draw()[0]); n = 1; left.push(Math.round(crb) + (Object.keys(TECH).every(k => k === 'core' || lv[k] >= TECH[k].max) ? '满' : '')); last = t; g.log = {}; h0 = hits(); } }
  if (g.n !== n || g.done) { bg = Math.max(bg, gap); const sum = Object.values(g.log).reduce((a, b) => a + b, 0), L = g.done ? 12 : g.n - 1; rows.push({ 轮: g.births + 1, 清到: Math.round(L / 12 * 100) + '%', 分钟: +((t - last) / 60).toFixed(1), 累计: +(t / 60).toFixed(0), 几下碎: h0.toFixed(1) + '→' + (WORLD.hp * WORLD.hpGrow ** (L - 1) / (WEAPONS.laser.dmg(g.w.laser) * g.s.dmg)).toFixed(1), 购买: buys, 最长没得买秒: Math.round(bg), 伤害占比: Object.entries(g.log).map(([k, v]) => k + Math.round(v / sum * 100)).join(' '), 等级: Object.values(g.w).join('/'), 晶体: g.cr, 科技: Object.values(g.tech).reduce((a, b) => a + b) - 1 });
    n = g.n; last = t; buys = 0; bg = 0; g.log = {}; if (arg.goals ? g.births < goals.length && L >= goals[g.births] : 0) { g.rebirth(); n = 1; } h0 = hits(); }
}
if (arg.quiet) console.log(JSON.stringify(arg), '总分钟', Math.round(t / 60), '自己运', trips, '趟 平均秒', (away / (trips || 1)).toFixed(1), '共运', Math.round(ore), '首次重生', rows.filter(r => r.轮 === 1).at(-1).累计, '最长没得买', Math.max(...rows.map(r => r.最长没得买秒)), rows.filter(r => r.重生于).map(r => r.累计 + '分@' + r.重生于).join(' '), '重生时剩晶体', left.join(' '), '最后', Math.round(g.cr), '核心', g.tech.core); else { console.table(rows); console.log('通关分钟', Math.round(t / 60)); }
