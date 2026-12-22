// 音效全部现场合成，没有音频文件。整体偏低、偏软：都是圆润的正弦音，再过一道低通，把刺耳的高频切掉。
const SCALE = [0, 3, 5, 7, 10], note = (n, base = 98) => base * 2 ** (Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5] / 12);
const GAP = { lance: .15, dash: .06, blast: .09, splat: .2, grind: .13, gulp: .07, shot: .09, tick: .06, launch: .3, smash: .075, gem: .12, boom: .16, bolt: .16, buy: .05 };
export class Sound {
  constructor(on) { this.on = on; this.vol = 1; this.sky = .5; this.last = {}; this.run = 0; this.ctx = null; }
  wake() { // 浏览器要求先有一次点击
    if (!this.on) return; if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A();
      this.out = c.createGain(); this.out.gain.value = .75 * this.vol; const f = c.createBiquadFilter(), k = this.comp = c.createDynamicsCompressor(); f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = .3; k.threshold.value = -22; k.ratio.value = 6; k.attack.value = .008; k.release.value = .22; this.out.connect(f).connect(k).connect(c.destination);
      const b = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.space();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { });
  }
  level(vol, sky) { this.vol = vol; this.sky = sky; if (!this.ctx) return; const t = this.ctx.currentTime; this.out.gain.setTargetAtTime(.75 * vol, t, .05); this.bg.gain.setTargetAtTime(sky, t, .2); }
  space() { // 背景音：慢慢浮起又沉下去的低和声，偶尔远远一声，后面跟着长回声。中间留空，不会一直嗡嗡
    const c = this.ctx, g = this.bg = c.createGain(), d = c.createDelay(2), f = c.createGain(), l = c.createBiquadFilter(); g.gain.value = this.sky; d.delayTime.value = .73; f.gain.value = .52; l.type = 'lowpass'; l.frequency.value = 900; g.connect(c.destination); g.connect(d); d.connect(l).connect(f).connect(d); f.connect(c.destination);
    const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(), o = c.createOscillator(), og = c.createGain(); n.buffer = this.noise; n.loop = true; nf.type = 'lowpass'; nf.frequency.value = 240; ng.gain.value = .012; o.frequency.value = .045; og.gain.value = .01; o.connect(og).connect(ng.gain); n.connect(nf).connect(ng).connect(g); n.start(); o.start(); // 很轻的风
    const chords = [[0, 2, 4], [-2, 1, 3], [-1, 2, 5], [-3, 0, 4]]; let i = 0;
    const voice = (hz, v, up, len, pan) => { const t = c.currentTime + .05, e = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = pan; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + up); e.gain.setTargetAtTime(0, t + up, (len - up) / 4); e.connect(p).connect(g); for (const k of [-.09, .09]) { const q = c.createOscillator(); q.frequency.value = hz + k; q.connect(e); q.start(t); q.stop(t + len + 1); q.onended = () => { q.disconnect(); if (k > 0) { e.disconnect(); p.disconnect(); } }; } };
    const next = () => { if (c.state === 'running' && this.sky > 0) { chords[i++ % 4].forEach((m, j) => voice(note(m, j ? 196 : 98), .055 - j * .013, 4.5 + j, 13, (j - 1) * .5)); if (Math.random() < .6) setTimeout(() => c.state === 'running' && voice(note(5 + Math.floor(Math.random() * 6), 196), .016, .5, 5, Math.random() * 1.4 - .7), 3000 + Math.random() * 5000); } setTimeout(next, 11000 + Math.random() * 3000); }; setTimeout(next, 400);
  }
  set(on) { this.on = on; if (on) this.wake(); else this.ctx?.suspend(); }
  hide(h) { if (this.ctx) h ? this.ctx.suspend() : this.on && this.ctx.resume().catch(() => { }); }
  env(v, len, at, attack = .012) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + len); g.connect(this.out); return g; }
  tone(f, len, v, { to = f, wait = 0, attack } = {}) { const t = this.ctx.currentTime + wait, o = this.ctx.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(this.env(v, len, t, attack)); o.start(t); o.stop(t + len + .02); }
  hush(len, v, { f = 300, to = f, wait = 0, attack } = {}) { const t = this.ctx.currentTime + wait, s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); s.connect(b).connect(this.env(v, len, t, attack)); s.start(t, Math.random() * .9); s.stop(t + len + .02); }
  play(k, a = 0) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, gap = t - (this.last[k] ?? -9); if (gap < (GAP[k] || 0)) return; this.last[k] = t;
    if (k === 'smash') { this.run = gap > .6 ? 0 : (this.run + 1) % 8; const f = note(this.run), v = gap < .16 ? .16 : .3; this.tone(f * 1.25, .16, v, { to: f }); if (a) this.tone(f / 2, .24, .22); } // 圆圆的“嘟”，连着碎就慢慢往上走
    if (k === 'gem') { const n = 8 + Math.floor(Math.random() * 4); this.tone(note(n), .35, .12); }
    if (k === 'boom') { this.tone(88, .34, .34, { to: 38 }); this.hush(.3, .2, { f: 380, to: 80 }); }
    if (k === 'shot') { const f = 300 + Math.random() * 30; this.tone(f, .1, .2, { to: 95, attack: .003 }); this.hush(.03, .12, { f: 1200, to: 400, attack: .002 }); } // 激光：短促的“啾”，往下掉
    if (k === 'lance') { this.tone(420, .22, .2, { to: 90, attack: .003 }); this.hush(.12, .12, { f: 1400, to: 300, attack: .002 }); }
    if (k === 'dash') { this.hush(.05, .2, { f: 1500, to: 500, attack: .002 }); this.tone(230, .07, .14, { to: 110, attack: .003 }); }
    if (k === 'blast') { this.tone(105, .3, .34, { to: 40 }); this.hush(.2, .16, { f: 700, to: 90 }); }
    if (k === 'splat') { this.tone(80, .3, .28, { to: 40 }); this.hush(.7, .13, { f: 1400, to: 200 }); }
    if (k === 'grind') this.hush(.09, .045, { f: 520, to: 260 });
    if (k === 'gulp') this.tone(190, .09, .12, { to: 420 });
    if (k === 'fold') { this.tone(300, .5, .26, { to: 60 }); this.hush(.4, .14, { f: 900, to: 100 }); }
    if (k === 'tick') { this.tone(150 + Math.random() * 20, .05, .16, { to: 85, attack: .003 }); } // 打在方块上：闷闷的一下
    if (k === 'awake') { this.tone(74, .5, .34, { to: 148, attack: .02 }); this.tone(note(7), .5, .12, { wait: .05 }); }
    if (k === 'long') { for (let i = 0; i < 22; i++) this.hush(.035, .3 * (1 - i / 30), { f: 1500 - (i % 5) * 220, to: 260, wait: i * .026 + Math.random() * .014, attack: .002 }); this.tone(96, .75, .28, { to: 58, attack: .01 }); this.tone(145, .6, .1, { to: 82, attack: .01 }); } // 长链：一长串“滋啦”
    if (k === 'bounce') this.tone(note(2 + Math.floor(Math.random() * 3) * 2), .13, .1, { to: 150 });
    if (k === 'charge') { this.tone(55, 1, .24, { to: 170, attack: .5 }); this.hush(1, .08, { f: 140, to: 700, attack: .7 }); }
    if (k === 'mega') { this.tone(120, 1.1, .5, { to: 26 }); this.hush(1, .28, { f: 700, to: 60 }); }
    if (k === 'nova') { this.tone(90, 1.2, .46, { to: 28 }); this.hush(.9, .24, { f: 480, to: 60 }); }
    if (k === 'melt') { this.tone(58, 3.2, .12, { to: 74, attack: .4 }); this.hush(3.2, .05, { f: 160, to: 260, attack: .5 }); }
    if (k === 'wind') { this.tone(110, .8, .16, { to: 430, attack: .5 }); this.tone(165, .8, .07, { to: 640, attack: .6 }); }
    if (k === 'pulse') { this.tone(230, .16, .4, { to: 70, attack: .004 }); this.tone(82, .6, .5, { to: 28, wait: .085, attack: .008 }); this.hush(.35, .24, { f: 620, to: 70, wait: .07 }); } // 咘——咚
    if (k === 'launch') { this.hush(.34, .2, { f: 260, to: 900, attack: .05 }); this.tone(80, .3, .16, { to: 150, attack: .03 }); }
    if (k === 'bolt') { for (let i = 0; i < 5; i++) this.hush(.028, .3 - i * .04, { f: 1500 - i * 190, to: 300, wait: i * .026 + Math.random() * .012, attack: .002 }); this.tone(118, .19, .2, { to: 70, attack: .004 }); } // 电弧：一串噼啪，底下垫一声低嗡
    if (k === 'slam') { this.tone(96, .3, .4, { to: 30 }); this.hush(.22, .2, { f: 1800, to: 200 }); }
    if (k === 'rail') { this.tone(150, .7, .42, { to: 32 }); this.hush(.6, .22, { f: 600, to: 70 }); }
    if (k === 'hole') { this.tone(40, 2.3, .4, { to: 66, attack: .6 }); this.hush(2.2, .12, { f: 110, to: 320, attack: .9 }); }
    if (k === 'element') { if (a === 4) { this.tone(110, .6, .45, { to: 34 }); this.hush(.6, .28, { f: 500, to: 60 }); } if (a === 5) [11, 9, 7, 5].forEach((n, i) => this.tone(note(n), .45, .14, { wait: i * .07 })); if (a === 6) for (let i = 0; i < 4; i++) this.tone(170 - i * 22, .13, .22, { to: 70, wait: i * .08 }); if (a === 7) this.tone(70, .9, .32, { to: 240, attack: .15 }); }
    if (k === 'clear') { this.tone(58, 1.4, .45, { to: 30 }); [0, 2, 3, 5, 7, 8, 10].forEach((n, i) => this.tone(note(n), .7, .2, { wait: .15 + i * .11 })); }
    if (k === 'found') [2, 5, 7, 10].forEach((n, i) => this.tone(note(n), .6, .17, { wait: i * .09, attack: .02 }));
    if (k === 'over') { this.tone(60, .7, .35, { to: 190, attack: .06 }); this.hush(.6, .14, { f: 120, to: 700 }); }
    if (k === 'rebirth') { this.hush(1.6, .2, { f: 90, to: 800, attack: .6 }); [0, 3, 5, 8, 10].forEach((n, i) => this.tone(note(n), 1.7, .16, { wait: .25 + i * .15, attack: .06 })); }
    if (k === 'fly') { this.hush(1.8, .3, { f: 700, to: 90, attack: .25 }); this.tone(190, 1.7, .22, { to: 52, attack: .1 }); }
    if (k === 'arrive') { this.tone(92, .5, .42, { to: 40 }); this.tone(note(5), .5, .13, { wait: .08 }); }
    if (k === 'buy') this.tone(note(3 + a % 8), .13, .2);
    if (k === 'learn') [3, 5, 8].forEach((n, i) => this.tone(note(n), .3, .17, { wait: i * .07 }));
    if (k === 'tab') this.tone(147, .07, .12);
  }
  hum(heat) { // 聚能光束：开头轻轻一声低响，一秒多就淡到几乎听不见，不会一直嗡嗡
    if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime;
    if (!this.drone) { if (heat < 0) return; const g = this.ctx.createGain(), q = this.ctx.createOscillator(); g.gain.value = 0; g.connect(this.out); q.connect(g); q.start(); this.drone = { g, q, on: t, was: -1 }; }
    const d = this.drone; if (heat >= 0 && d.was < 0 && t - (d.off ?? -9) > 3) d.on = t; if (heat < 0 && d.was >= 0) d.off = t; d.was = heat; d.g.gain.setTargetAtTime(heat < 0 || !this.on ? 0 : t - d.on < 1.2 ? .022 : .005, t, .3); if (heat >= 0) d.q.frequency.setTargetAtTime(64 + heat * 14, t, .3);
  }
  events(list) {
    if (!this.on || !this.ctx) return; for (const { e, t, crit, who, id, big, long } of list) {
      if (e === 'awake') { this.play('awake'); const s = { arc: 'long', beam: 'melt', rail: 'charge', laser: 'wind' }[id]; if (s) this.play(s); continue; } if (big && (e === 'shot' || e === 'launch')) this.last[e] = -9; if (e === 'bolt' && long) continue;
      if (e === 'tip') { this.play('gem'); continue; }
      if (e === 'patch' || e === 'core') { this.play('found'); continue; }
      if (e === 'spark') { if (who === 'laser') this.play('tick'); continue; }
      if (e === 'break') this.play('smash', crit); else if (e === 'crystal') this.play('gem'); else if (e === 'element') this.play(e, t); else if (e === 'won') this.play('rebirth'); else if (['lance', 'dash', 'blast', 'splat', 'grind', 'gulp', 'fold', 'bounce', 'pulse', 'mega', 'slam', 'nova', 'shot', 'launch', 'boom', 'bolt', 'rail', 'hole', 'clear', 'over', 'rebirth', 'arrive'].includes(e)) this.play(e);
    }
  }
}
