// 武器强弱：每个阶段把七把武器都升到当时的上限，看一分钟里各自真正打掉多少血
import { Game, COLS } from '../core.js'; import { WEAPONS, cap, cost } from '../data.js';
const ids = Object.keys(WEAPONS), rows = [];
for (const n of (process.argv[3] || '2,3,4,5,6,8,10').split(',').map(Number)) {
  const sum = {}; for (const seed of (process.argv[5] || '1,2,3').split(',').map(Number)) {
    const G = new Game(null, { pixels: 400, seed }), L = G.cur; G.tech = { root: 1, wing: +(process.argv[6] ?? 2), hunter: +(process.argv[6] ?? 0), wingp: +(process.argv[6] ?? 1), swift: +(process.argv[6] ?? 0), crit: 2, speed: 2 }; G.stats(); G.crew();
    // 挖到 (n-1)/12：把中间的先清掉
    const cells = []; for (let i = 0; i < L.type.length; i++) if (L.type[i] && L.type[i] < 9) cells.push(i); cells.sort((a, b) => L.hard[a] - L.hard[b]); const gone = Math.floor(L.total * (n - .6) / 12); for (const i of cells.slice(0, gone)) { L.type[i] = 0; L.left--; } G.n = n;
    const i = cells[gone], c = i % COLS, r = (i - c) / COLS; G.w = {}; for (const id of ids) if (WEAPONS[id].from <= n) if (id !== 'hole' || !process.env.NOHOLE) G.w[id] = Math.max(1, cap(id, n)); if (+process.argv[2]) for (const id in G.w) G.awake[id] = +process.argv[2]; G.log = {}; G.ship.x = (c + .5) * 26; G.ship.y = r * 22.5; G.intro = 0;
    for (let k = 0; k < 60 * 15; k++) { G.step(1 / 60); G.ev.length = 0; } G.log = {}; for (let k = 0; k < 60 * 60; k++) { G.step(1 / 60); G.ev.length = 0; }
    for (const k in G.log) sum[k] = (sum[k] || 0) + G.log[k];
  }
  const all = Object.values(sum).reduce((a, b) => a + b, 0), o = { 阶段: n }; for (const id of ids) if (WEAPONS[id].from <= n) o[WEAPONS[id].name] = Math.round((sum[id] || 0) / all * 100) + '%'; if (+process.argv[2]) o['觉醒'] = Math.round(Object.entries(sum).reduce((a, [k, v]) => a + (k.endsWith('+') ? v : 0), 0) / all * 100) + '%：' + ids.map(k => Math.round((sum[k + '+'] || 0) / all * 100)).join('/');
  o['僚机'] = Math.round(((sum.wing || 0) + (sum.hunter || 0)) / all * 100) + '%'; rows.push(o);
}
if (process.argv[4]) for (const r of rows) console.log(JSON.stringify(r)); else console.table(rows);
