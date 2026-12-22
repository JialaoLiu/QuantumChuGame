// node tools/snap.mjs 种子 输出.json : 模拟玩家打一整局，每进一段就存一份档，给 weigh.mjs 用
import { writeFileSync } from 'fs'; const { Game } = await import('../core.js'), P = Game.prototype, step = P.step, S = {}, [seed, out] = process.argv.slice(2); process.argv.splice(2, 9, 'seed=' + seed);
let last = null; P.step = function (d) { step.call(this, d); const k = this.births + ':' + this.n; if (k !== last) { last = k; S[this.n] = JSON.parse(JSON.stringify(this.save())); } };
const log = console.log; console.table = console.log = () => {}; await import('./play.mjs'); writeFileSync(out, JSON.stringify(S)); log('段', Object.keys(S).join());
