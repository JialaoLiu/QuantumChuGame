// node tools/stuck.mjs [起始种子] : 给足火力跑完整张图，看会不会卡死（90 秒没打碎任何东西才算卡住；火力弱、时间内没挖完不算）
import { Game, cellAt, COLS, cx, cy } from '../core.js'; let bad = 0; const from = +process.argv[2] || 1;
const T = { core: 1, power: 5, mag: 4, wing: 4, wingp: 4, drone: 4, over: 5, crit: 5, value: 5, elem: 3, speed: 4, rich: 3, auto: 1 };
for (let seed = from; seed < from + 5; seed++) { const late = seed % 2, g = new Game({ births: late ? 1 : seed, w: late ? { laser: 30, missile: 30, arc: 30, ball: 25, rail: 22, beam: 20 } : { laser: 5, missile: 9 }, tech: late ? T : { core: 1, wing: 1 }, perm: { dmg: 90 } }, { seed, pixels: 60 }); let t = 0, left = g.cur.left, idle = 0, worst = 0;
  while (!g.done && t < 3000 && idle < 90) { g.step(1 / 30); if (g.s.drones < 2 && g.room() <= 0 && !g.haul) g.send(); g.ev.length = 0; t += 1 / 30; idle = g.cur.left < left || g.clear ? 0 : idle + 1 / 30; worst = Math.max(worst, idle); left = g.cur.left; }
  if (!g.done && idle >= 90) { bad++; const [c, r] = cellAt(g.ship.x, g.ship.y), i = g.cur.type.findIndex(v => v && v < 9); console.log({ 飞机格: [c, r], 格类型: g.type(c, r), 速度: [g.ship.vx | 0, g.ship.vy | 0], 路: g.path.length, 目标: g.path.at(-1), 剩下的一块: [i % COLS, i / COLS | 0] }); for (let y = r - 4; y <= r + 4; y++) console.log((y & 1 ? ' ' : '') + Array.from({ length: 15 }, (_, k) => c - 7 + k === c && y === r ? 'X' : '.#######9'[Math.min(8, g.type(c - 7 + k, y))]).join(' ')); }
  console.log(`图 ${seed} 完成 ${g.done} 用 ${Math.round(t)} 秒 最长没打到 ${worst.toFixed(1)} 秒 剩 ${g.cur.left}`); }
console.log('卡住', bad); process.exit(bad ? 1 : 0);
