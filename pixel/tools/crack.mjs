// 受损等级只能是 0 到 4，超出就会画出盖住整块地图的白色六边形。新开局和读档各查一遍
import { Game } from '../core.js'; let fail = 0;
const look = (name, G) => { const L = G.cur; let bad = 0, n = 0, wrong = 0; for (let i = 0; i < L.type.length; i++) if (L.type[i] && L.type[i] < 9) { n++; if (Math.abs(L.hp[i] / G.full(L, i) - 1) > .001) wrong++; G.hit(i % 126, Math.floor(i / 126), .001, true); if (L.crack[i] > 4) bad++; } console.log(name, '方块', n, '血量不对', wrong, '受损等级超出', bad); fail += bad + wrong; };
const a = new Game(null, { seed: 3 }); for (let i = 0; i < 3600; i++) a.step(1 / 60); const s = JSON.parse(JSON.stringify(a.save())), hue = [...a.cur.hue].join('');
look('新开局', new Game(null, { seed: 3 })); const b = new Game(s, { seed: 99 }); console.log('读档后矿区颜色一样吗', [...b.cur.hue].join('') === hue); look('读档', b);
const c = new Game({ ...s, tech: { core: 1, rich: 3 }, cr: 9999 }, { seed: 5 }); look('点过富矿的读档', c);
const t = s.cells.split(''); for (let i = 0; i < t.length; i++) if (t[i] === '3') t[i] = '1'; else if (t[i] === '1' && i % 9 === 0) t[i] = '3'; look('旧版地图的存档', new Game({ ...s, cells: t.join('') }, { seed: 5 })); // 审查发现过的几种坏状态
{ const ok = (n, v) => { console.log(v ? '通过' : '失败', n); if (!v) fail++; }, run = (g, s) => { for (let i = 0; i < s * 60; i++) { g.step(1 / 60); g.ev.length = 0; } }, all = { laser: 30, missile: 30, arc: 30, ball: 25, rail: 22, beam: 20, hole: 12 };
  { const g = new Game({ births: 1 }, { seed: 2 }); g.n = 7; g.arrive(); run(g, .5); g.rebirth(); g.arrive(); run(g, 60); ok('入场时重生不卡死，一分钟打碎 ' + (g.cur.total - g.cur.left), g.cur.total - g.cur.left > 20); }
  { const g = new Game({ w: all, awake: { ball: 3, beam: 3, laser: 3 }, tech: { core: 1, over: 1, auto: 1 }, perm: { dmg: 90 } }, { seed: 2 }); let k = 0; while (!g.done && k++ < 200) run(g, 3); const w = g.wait; run(g, 90); ok('通关后没有残留', g.done && !g.ray && !g.ship.aim && !g.acts.length && g.boost === 0); }
  { const g = new Game(null, { seed: 2 }); g.drop(g.ship.x + 300, g.ship.y, 7, 1, 1); ok('地上的晶体进存档', g.save().cr === 7); }
  { const g = new Game({ tech: { core: 1, wing: 4 }, perm: { start: 2 } }, { seed: 2 }); ok('僚机六架都在', g.wings.length === 6); }
  { const g = new Game({ core: 0 }, { seed: 2 }), n = g.cur.type.filter(t => t === 8).length; ok('每片一颗星核 ' + n + '/' + g.cur.list.length, n === g.cur.list.length); const s = JSON.parse(JSON.stringify(g.save())); ok('读档星核不多不少', new Game(s, { seed: 9 }).cur.type.filter(t => t === 8).length === n); }
  { const g = new Game({ w: { laser: 5, blade: 9 }, awake: { blade: 2 }, tech: { core: 1, blades: 2 }, seen: { blade: 1 } }, { seed: 2 }); run(g, 1); ok('旧存档的回旋刃变弹球', g.w.ball === 9 && !g.w.blade && g.awake.ball === 2 && g.balls.length >= 4); }
  { const g = new Game(null, { seed: 2 }); g.fire = () => { }; const c = [g.ship.x, g.ship.y + 10]; g.s.mag = 1; g.base.x += 1e5; g.tow = () => { }; for (let i = 0; i < 40; i++) g.drop(...c, 1, 0, 1); run(g, 4); let y0 = 0, y1 = 0, m = g.p.n; for (let i = 0; i < m; i++) y0 += g.p.y[i]; run(g, 20); for (let i = 0; i < m; i++) y1 += g.p.y[i]; ok('像素不会往下掉 ' + ((y1 - y0) / m).toFixed(2), g.p.n === m && Math.abs(y1 - y0) / m < 2); }
  { let sum = 0, left = 0, late = 0; for (const seed of [1, 2, 3]) { const g = new Game({ births: seed, w: { laser: 12, missile: 10 } }, { seed }); for (let i = 0; i < 60 * 240; i++) { g.step(1 / 60); for (const e of g.ev) if (e.e === 'crystal') sum++; g.ev.length = 0; } for (let i = 0; i < g.p.n; i++) if (g.p.k[i]) { left++; if (g.p.age[i] > 20) late++; } } ok(`没有无人机也会捡晶体：捡了 ${sum}，地上 ${left}，躺了 20 秒以上 ${late}`, sum > 10 && late <= sum * .15); }
}
process.exit(fail ? 1 : 0);
