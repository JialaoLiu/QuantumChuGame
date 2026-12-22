// node tools/ults.mjs seed=7 : 照 play.mjs 从头打到通关，看每个觉醒大招放一次打中几块、当场打碎几块、每块平均掉多少血
const { Game, COLS } = await import('../core.js'); const S = {}, P = Game.prototype, hit = P.hit, step = P.step;
const at = (g, id) => (S[id] ??= {})[g.n] ??= { cast: 0, hit: 0, kill: 0, hp: 0, dmg: 0 }, sum = {};
P.hit = function (c, r, d, q, who) { if (!who) return hit.call(this, c, r, d, q, who); const L = this.cur, i = r * COLS + c, ok = this.live(c, r), was = ok ? L.hp[i] : 0, full = ok ? this.full(L, i) : 1, dead = hit.call(this, c, r, d, q, who), did = ok ? dead ? was : was - L.hp[i] : 0; sum[this.n] = (sum[this.n] || 0) + did; if (ok && (who.endsWith('+') || who === 'rail')) { const o = at(this, who === 'rail' ? '轨道炮' : who.slice(0, -1)); o.hit++; o.kill += dead; o.hp += did / full; o.dmg += did; } return dead; };
P.step = function (d) { step.call(this, d); for (const e of this.ev) if (e.e === 'awake') at(this, e.id).cast++; else if (e.e === 'rail') at(this, '轨道炮').cast++; };
const log = console.log, table = console.table; console.table = () => {}; await import('./play.mjs'); console.table = table;
for (const id in S) log(id.padEnd(8), Array.from({ length: 12 }, (_, n) => { const o = S[id][n + 1]; return (o && o.cast > 2 ? `${(o.kill / o.cast).toFixed(1)}(${Math.round(o.dmg / sum[n + 1] * 100)}%)` : '-').padEnd(11); }).join('')); // 每次打碎几块（占这一段总伤害）
