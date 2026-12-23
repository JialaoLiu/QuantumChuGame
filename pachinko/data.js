// 盘面和数值。单位：盘面半径 230，y 朝上。
export const R = 230, BALL = 6, NAIL = 1.7, RAIL = R - BALL * 2 - 5, A0 = 219, A1 = 138, STOP = 34;
export const UPS = { fire: { name: '打得更快', cost: 6, grow: 7, max: 14, cap: [5, 8, 11, 14] }, pay: { name: '珠子升值', cost: 10, grow: 1.33, max: 200, cap: [200, 200, 200, 200] }, nail: { name: '拨宽钉缝', cost: 30, grow: 40, max: 8, cap: [2, 4, 6, 8] } };
export const gap = l => 1.9 * .86 ** l, HOLDT = [.35, .25], TAPS = 3, rich = l => 1.23 ** l;
export const PAY = { start: 3, chu: 2, side: 1, sky: 3, wing: 2, gate: 8 }, COUNT = 8, HOLD = 4, RUSH = 24, SHOW = [.7, 2.3, 2.8]; // 大奖：几秒开始吐、几秒吐完、几秒收场
// 真账：真机一般会吐几颗。倍率、技能、额外回合都不算。一颗 4 円。
export const TRUE = { start: 3, chu: 1, side: 1, sky: 2, wing: 2, gate: 8 }, YEN = 4, NIGHTS = 104, PACE = 100; // 一年来几晚；真机一分钟最多打 100 颗
// kind：wing 翅膀接珠，croon 旋转盘，reel 三个数字。toll：一颗多少钱。odds：每次几分之一
export const MACHINES = [
  { name: '銀ツバメ', kind: 'wing', toll: 4, quota: 1e7, odds: 1 / 44, rounds: 3, date: '1990.1', hand: 0 },
  { name: '赤ダルマDX', kind: 'croon', toll: 100, quota: 5e11, odds: 1 / 38, rounds: 6, date: '1990.9', hand: 1 },
  { name: 'CR満月セブン', kind: 'reel', toll: 5000, quota: 2e16, odds: 1 / 42, rounds: 4, date: '1993.6', hand: 2 },
  { name: '超煌雷帝∞', kind: 'reel', toll: 1e6, quota: 1e23, odds: 1 / 75, rounds: 5, date: '2023.4', hand: 4 }
];
/* 换台进度按时间走：一台大约多少分钟；走到 4%、10%、20%…… 时一般打出目标的 10 的几次方。tools/play.mjs 量出来的 */
const MINS = [9, 12, 20, 32], AT = [.04, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1], CURVE = [[-3.99, -3.88, -3.18, -2.62, -2.27, -1.85, -1.34, -.99, -.66, -.26, 0], [-4.54, -3.75, -3.2, -2.44, -2.05, -1.59, -1.29, -.9, -.55, -.3, 0], [-4.27, -3.48, -2.69, -2.3, -1.72, -1.47, -.99, -.74, -.45, -.25, 0], [-5.32, -4.27, -3.16, -2.54, -1.92, -1.58, -1.13, -.69, -.44, -.22, 0]]; // 按不碰 PUSH 量的
export const done = G => { const x = G.out / G.quota, C = CURVE[G.m]; if (x >= 1) return 1; const l = Math.log10(Math.max(1e-12, x)); if (l <= C[0]) return AT[0] * x / 10 ** C[0]; let i = 1; while (l > C[i]) i++; return AT[i - 1] + (AT[i] - AT[i - 1]) * (l - C[i - 1]) / (C[i] - C[i - 1]); };
/* 还要几分钟：先按一般人算，玩得越久越按自己的快慢算 */
export const eta = G => { const p = done(G), T = MINS[G.m]; return T * (1 - p) * Math.max(.3, Math.min(3, (G.stay / 60 + 15) / (T * p + 15))); };
/* 买一把有几颗（打得越快一把越多）；赢的珠子几成掉回盘里，越小空得越勤；买一把要花「珠子升值」下一级价钱的几成（DEAR），所以越往后越贵，最多是珠子面值的几倍（DEARX，一台一个）；空盘没人按，等几秒自己买（自动买珠 0～3 级）；买不起就隔 DRIP 秒自己掉一颗 */
export const LOAD = l => 25 + 5 * l, SOAK = .25, DEAR = .7, DEARX = [3, 4, 3, 6], WAIT = [6, 4, 2, .5], DRIP = 2.5;
/* 兜底：几秒没中大奖，下一次进洞必中。手气再差也不会干坐着 */
export const THIRST = [75, 100, 100, 200];
export const STOPAT = 95000, HANDS = 5, YEARS = 34;
/* 手艺：一个年代一页，四个。need 是前一个；pct 是每级百分比；act 是冷却秒数 */
export const TREE = {
  quick: { era: 0, name: '发条', max: 5, cost: 1, pct: 10 },
  gold: { era: 0, name: '金钉', need: 'twin', max: 5, cost: 1 },
  twin: { era: 0, name: '双发', need: 'quick', max: 5, cost: 1, pct: 8 },
  burst: { era: 0, name: '拍台', need: 'gold', max: 4, cost: 1, act: 45 },
  buy: { era: 0, name: '自动买珠', need: 'burst', max: 3, cost: 2 },
  luck: { era: 1, name: '红运', max: 5, cost: 1, pct: 15 },
  split: { era: 1, name: '分裂钉', need: 'luck', max: 5, cost: 2 },
  round: { era: 1, name: '多吐', need: 'split', max: 5, cost: 2, pct: 25 },
  midas: { era: 1, name: '点金', need: 'round', max: 3, cost: 3, act: 60 },
  rush: { era: 2, name: '连庄', max: 5, cost: 3, pct: 5 },
  magnet: { era: 2, name: '磁铁', need: 'rush', max: 5, cost: 3, pct: 20 },
  again: { era: 2, name: '变色钉', need: 'magnet', max: 4, cost: 4 },
  open: { era: 2, name: '放闸', need: 'again', max: 3, cost: 5, act: 75 },
  bolt: { era: 3, name: '雷钉', max: 5, cost: 4 },
  rain: { era: 3, name: '金雨', need: 'bolt', max: 4, cost: 4, pct: 4 },
  auto: { era: 3, name: '托管', need: 'deep', max: 1, cost: 6 },
  deep: { era: 3, name: '上头', need: 'rain', max: 5, cost: 4, pct: 40 }
};
/* 特殊的钉子：碰一下就灭，过几秒再亮。第几级就有几根 */
export const PEG = { gold: 9, split: 4, again: 8, bolt: 9 }, HUE = ['gold', 'split', 'home'];
export const price = (k, l) => TREE[k].cost + l;
export function fmt(n) { if (n < 1e4) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toLocaleString('en-US'); const u = ['', '万', '亿', '兆', '京', '垓', '秭']; let i = 0; while (n >= 1e4 && i < 6) { n /= 1e4; i++; } return (n < 100 ? n.toFixed(2) : n < 1000 ? n.toFixed(1) : Math.floor(n)) + u[i]; }
export const HESO = { x: 0, y: -106, w: 8.5 }, wide = l => l * 1, guard = l => BALL + NAIL + .7 + wide(l);
/* 会跟着「拨宽钉缝」让开的钉子：中间洞两根，第一台左右两个洞各四根。洞口也一起张开 wide(l)。第一台的珠子多半从路上的漏口掉了，所以一级拨拢左边的漏口，二级拨拢右边的 */
export const guards = (m, l) => { const o = wide(l), y = HESO.y + 15, a = [[-guard(l), y], [guard(l), y]]; if (m === 0) for (const x of [-92, 92]) for (const s of [-1, 1]) a.push([x + s * (12 + o), -100], [x + s * (15 + o), -92]); if (m === 0) [-1, 1].forEach((s, i) => { const k = l > i ? 1 : 0; a.push([s * (123.2 + 5 * k), -61.4 + 1.8 * k], [s * (114.2 + 3 * k), -64.9 + 1.2 * k]); }); return a; };
/* 四台四种盘面：中间的形状、钉子的排法、洞的位置都不一样 */
const HULLS = [
  [[-92, -30], [-102, 30], [-98, 92], [-60, 124], [0, 146], [60, 124], [98, 92], [102, 30], [92, -30], [50, -46], [-50, -46], [-92, -30]],
  Array.from({ length: 21 }, (_, i) => { const a = Math.PI / 2 + i / 20 * Math.PI * 2; return [Math.cos(a) * 112, 42 + Math.sin(a) * (Math.sin(a) > 0 ? 108 : 98)]; }),
  [[-122, -30], [-134, 26], [-126, 98], [-78, 136], [0, 152], [78, 136], [126, 98], [134, 26], [122, -30], [58, -48], [-58, -48], [-122, -30]],
  [[-140, -4], [-160, 50], [-152, 108], [-104, 156], [0, 180], [104, 156], [152, 108], [160, 50], [140, -4], [96, -30], [54, -42], [-54, -42], [-96, -30], [-140, -4]]];
const inside = (H, x, y) => { let k = false; for (let i = 0; i < H.length - 1; i++) { const [a, b] = H[i], [c, d] = H[i + 1]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) k = !k; } return k; };
const near = (H, x, y) => { let m = 999; for (let i = 0; i < H.length - 1; i++) { const [a, b] = H[i], [c, d] = H[i + 1], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(x - a - u * t, y - b - v * t)); } return m; };
export function board(m) {
  const hull = HULLS[m], nails = [], put = (x, y) => { if (nails.every(p => Math.hypot(p[0] - x, p[1] - y) > 7)) nails.push([x, y]); };
  const chain = (x0, y0, x1, y1, skip = [], both = true) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 9.6); for (let i = 0; i <= n; i++) { if (skip.includes(i)) continue; const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; put(x, y); if (both) put(-x, y); } };
  const kind = MACHINES[m].kind, side = (x, y) => ({ k: 'side', x, y, w: 7.2 }), pockets = [{ k: 'start', ...HESO }, { k: 'gate', x: 0, y: -170, w: 56 }, { k: 'chu', x: 150, y: -92, w: 9 }];
  if (m === 0) pockets.push({ k: 'start', x: -92, y: -112, w: 7 }, { k: 'start', x: 92, y: -112, w: 7 }, side(-166, -92), side(-136, -124), side(136, -124));
  else if (m === 1) pockets.push({ k: 'sky', x: 0, y: 172, w: 7 }, side(-166, -92), side(-104, -128), side(104, -128));
  else if (m === 2) pockets.push(side(-166, -92), side(-104, -128), side(104, -128));
  else pockets.push(side(-168, -88), side(-112, -132), side(112, -132));
  const mills = m === 0 ? [{ x: -146, y: 34 }, { x: 146, y: 34 }] : m === 1 ? [{ x: -160, y: -34 }, { x: 160, y: -34 }] : m === 2 ? [{ x: -172, y: 0 }, { x: 172, y: 0 }] : [{ x: -188, y: 66 }, { x: 188, y: 66 }];
  if (m === 0) { chain(-168, -44, -96, -72, [4]); chain(-84, -62, -25, -88, [9]); chain(-60, 176, -26, 186); }
  else if (m === 1) { chain(-140, -70, -25, -88, [3, 7]); chain(-152, -132, -62, -168, [2]); chain(-52, 200, -13, 186); }
  else if (m === 2) { chain(-172, -36, -25, -86, [3, 7, 11]); chain(-152, -132, -62, -168, [2]); chain(-46, 186, -16, 192); chain(-92, 162, -58, 176); }
  else { chain(-206, -8, -25, -92, [4, 8, 12, 15]); put(218, 0); chain(-172, -122, -66, -166, [2, 6]); }
  for (const p of pockets) if (p.k === 'side' || p.k === 'start' && p.x) for (const s of [-1, 1]) { put(p.x + s * 12, p.y + 12); put(p.x + s * 15, p.y + 20); }
  const move = new Set; if (m === 0) for (const [x, y] of guards(0, 0).slice(2)) { const n = nails.find(q => Math.hypot(q[0] - x, q[1] - y) < 1); if (n) move.add(n); }
  const own = nails.length, gapTo = m === 3 ? 21 : 17, free = (x, y) => {
    const r = Math.hypot(x, y); if (r > R - 21 || (x < 0 && r > RAIL - 18 && y < 160) || y < -196) return false; for (let i = 0; i < own; i++) if (Math.hypot(nails[i][0] - x, nails[i][1] - y) < 16.5) return false;
    if (inside(hull, x, y) || near(hull, x, y) < gapTo) return false; if (y < -30 && y > -84 && Math.abs(x) < (m === 0 ? 40 : m === 3 ? 170 : 100)) return false; if (Math.abs(x) < 34 && y < -60) return false; if (y < -150 && Math.abs(x) < 78) return false;
    for (const p of pockets) if (p.k !== 'gate' && Math.abs(x - p.x) < 22 && y > p.y - 22 && y < p.y + 32) return false; for (const w of mills) if (Math.hypot(x - w.x, y - w.y) < 31) return false; return true; };
  const spot = (x, y) => { for (const s of x ? [-1, 1] : [1]) if (free(x * s, y)) nails.push([x * s, y]); };
  if (m === 1) for (let q = 0; q < 9; q++) { const r = 122 + q * 19.5, n = Math.round(Math.PI * r / 23); for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - (i + (q & 1 ? .5 : 0)) / n * Math.PI; spot(Math.abs(Math.cos(a) * r) < 1 ? 0 : Math.cos(a) * r, 42 + Math.sin(a) * r); } }
  else for (let q = 0; q < 21; q++) for (let k = 0; k < 11; k++) { const x = (k + (q & 1 ? .5 : 0)) * (m === 3 ? 25 : 22), y = 206 - q * (m === 3 ? 25 : 19.5) + (m === 2 ? Math.sin(x * .045) * 8 : 0); spot(x, y); }
  const near16 = Array.from({ length: 33 }, (_, i) => { const y = i * 15 - 240; return nails.filter(n => !move.has(n) && n[1] > y - 8.5 && n[1] < y + 23.5); }); // 按高度分格，珠子只查身边的钉子
  // 特殊钉子的位置：散开放，常有珠子经过的地方
  const hot = []; for (let gap = 46; hot.length < 19 && gap > 14; gap -= 4) for (let i = own; i < nails.length && hot.length < 19; i++) { const n = nails[(i - own) * 37 % (nails.length - own) + own]; if (!hot.includes(n) && n[1] > -150 && hot.every(h => Math.hypot(h[0] - n[0], h[1] - n[1]) > gap)) hot.push(n); }
  return { M: MACHINES[m], hot, hull, near: near16, nails: nails.filter(n => !move.has(n)), pockets, mills: mills.map(w => ({ ...w, a: 0, v: 0 })), segs: hull.slice(1).map((p, i) => [...hull[i], ...p, 2]) };
}
/* 升级写成实在的数：现在多少 → 买了多少。[前半句, 数字, 单位]，数字由规则算出来 */
const f1 = n => n < 10 ? String(+n.toFixed(1)) : n < 1e4 ? String(Math.round(n)) : fmt(n), to = (f, a, b) => b === null ? f(a) : f(a) === f(b) ? f(b) : `${f(a)}→${f(b)}`;
const mm = l => (guard(l) - NAIL) * 11 / BALL;
export function upSay(G, k) { const l = G.ups[k], end = l >= G.most(k); if (k === 'fire') { const r = i => 60 / gap(i) * (1 + G.p('quick')); return ['', to(f1, r(l), end ? null : r(l + 1)), '颗/分钟']; } if (k === 'pay') return ['一颗', '¥' + to(f1, G.toll * rich(l), end ? null : G.toll * rich(l + 1)), '']; return ['中间洞口', to(n => n.toFixed(1), mm(l), end ? null : mm(l + 1)), 'mm']; }
export function techSay(G, k) {
  const l = G.tech[k], t = TREE[k], end = l >= t.max, pc = t.pct || 0, T = f => to(f1, f(l), end ? null : f(l + 1)), P = (f, s = '+') => { const [a, b] = [f(l), f(l + 1)].map(v => s + Math.round(v) + '%'); return end ? a : l || !s ? `${a}→${b}` : b; }, from1 = f => l ? T(f) : f1(f(1)), cd = Math.round((t.act || 0) * (1 - .06 * Math.max(0, l - 1)));
  switch (k) {
    case 'quick': return '自动射速 ' + P(i => i * pc); case 'twin': return '概率 ' + (l ? P(i => i * pc, '') : pc + '%'); case 'gold': return `${from1(i => i)} 根，奖金 ×10`; case 'split': return `${from1(i => i)} 根，1 颗变 3 颗`; case 'again': return `${from1(i => i)} 根，三色轮换`; case 'bolt': return `${from1(i => i)} 根，附近全中`;
    case 'buy': return `打空后 ${from1(i => WAIT[i])} 秒自动买`; case 'burst': return `送 ${from1(i => 14 + i * 8)} 颗，冷却 ${cd} 秒`; case 'luck': return '大奖概率 ' + P(i => i * pc); case 'round': return `大奖吐 ${T(i => Math.round(G.M.rounds * (1 + i * pc / 100)) * COUNT)} 颗`; case 'midas': return `珠子全变金 ×10，${from1(i => i + 1)} 秒，冷却 ${cd} 秒`; case 'rush': return '再中概率 ' + P(i => 40 + i * pc, '');
    case 'magnet': return '往中间洞吸 ' + P(i => i * pc); case 'open': return `大奖口开${from1(i => 4 + i * 1.5)}秒，冷却${cd}秒`; case 'rain': return '大奖出金珠 ' + (l ? P(i => i * pc, '') : pc + '%'); case 'deep': return '奖金 ' + P(i => i * pc); case 'auto': return '拍台/点金/放闸自动放';
  }
}
