// 精炼台跟随：离飞机多远（沿路几格）、有没有卡进墙里、跟丢没有
import { Game, cellAt, COLS } from '../core.js'; let bad = 0;
for (const seed of [1, 2, 3, 4]) { const g = new Game({ births: seed, w: { laser: 30, missile: 30, arc: 20, ball: 15 }, tech: { root: 1, speed: seed, drone: seed > 2 ? 3 : 1 }, perm: { dmg: 90 } }, { seed, pixels: 60 }); let wall = 0, n = 0, top = 0, lost = 0, run = 0, trips = 0, away = 0; const all = [];
  for (let t = 0; t < 300 && !g.done; t += 1 / 60) { g.step(1 / 60); g.ev.length = 0; if (g.s.drones < 2 && g.room() <= 0 && !g.haul) { g.send(); trips++; } if (g.haul) away += 1 / 60; const q = cellAt(g.base.x, g.base.y), k = q[1] * COLS + q[0]; n++; if (!g.open(q[0], q[1])) wall++; if (g.from) { if (g.from[k] === -2) run += 1 / 60; else { run = 0; all.push(g.steps[k]); } } lost = Math.max(lost, run); }
  all.sort((a, b) => a - b); top = all.at(-1); if (wall || lost > 2) bad++; console.log(`图 ${seed} 清到 ${Math.round(g.part() * 100)}% 在墙里 ${wall} 帧 最久跟丢 ${lost.toFixed(1)} 秒 离飞机格数 中位 ${all[all.length >> 1]} 95% ${all[Math.floor(all.length * .95)]} 最远 ${top} 自己运 ${trips} 趟，每趟 ${(away / (trips || 1)).toFixed(1)} 秒`); }
console.log('有问题的图', bad); process.exit(bad ? 1 : 0);
