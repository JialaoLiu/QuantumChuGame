// node tools/early.mjs [起始种子]：只有 1 到 5 级激光的开局，按真实的每秒 60 步跑 4 分钟，看会不会很久打不碎东西
import { Game } from '../core.js'; let bad = 0; const from = +process.argv[2] || 1;
for (let seed = from; seed < from + 10; seed++) { const g = new Game({ births: seed % 4, w: { laser: 1 + seed % 5 } }, { seed, pixels: 200 }); let left = g.cur.left, idle = 0, worst = 0; for (let i = 0; i < 60 * 240; i++) { g.step(1 / 60); g.ev.length = 0; if (i % 600 === 0) g.buy('laser'); if (g.room() <= 0 && !g.haul) g.send(); idle = g.cur.left < left ? 0 : idle + 1 / 60; left = g.cur.left; worst = Math.max(worst, idle); } if (worst > 40) bad++; console.log(`种子 ${seed} 打碎 ${g.cur.total - left} 最长没打碎 ${worst.toFixed(0)} 秒`); }
console.log('卡住', bad); process.exit(bad ? 1 : 0);
