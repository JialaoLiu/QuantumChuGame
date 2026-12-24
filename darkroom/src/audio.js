// 火和风实时合成（跟着火势变）；动作音是真实录音（snd/fx.m4a）；配乐是自己谱的（snd/*.m4a，tools/music.py）
import { asset } from './asset.js';
import FX from './fx.js';
const LEN = { room: [63, 128], village: [88, 144], wild: [50, 96], fight: [116, 80], tense: [56, 40], space: [76, 128], end: [54, 68] }, LOUD = { room: .62, village: .60, wild: .78, fight: .70, tense: .72, space: .78, end: .74 };
const R = Math.random, rr = (a, b) => a + R() * (b - a);
// 噪声和混响在载入时就算好
const HZ = 48000, made = {}, raw = (sec, brown) => { const n = HZ * sec | 0, d = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { const w = R() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } const f = HZ * .05 | 0; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); } return d; };
const echo = (hz) => [0, 1].map(() => { const n = hz * .7 | 0, d = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((R() * 2 - 1) - lp) * (.65 - .5 * t); d[i] = lp * Math.pow(1 - t, 3.2); } return d; });
const early = () => { made.white ||= raw(3, 0); made.brown ||= raw(7, 1); made.echo ||= echo(HZ); };
export class Sound {
  constructor() { early(); this.vol = this.vMusic = this.vFx = 1; this.ctx = null; this.level = 0; this.next = 0; }
  // 建声音设备要占住画面几百毫秒：趁加载时先建好停着，第一次点的时候只管放
  prime() { try { const c = new (window.AudioContext || window.webkitAudioContext)(); if (c.state === 'running') c.suspend(); this.spare = c; } catch { /* 到点击时再建 */ } }
  start(ctx) {
    if (this.ctx) { if (this.ctx.state !== 'running' && this.vol && !document.hidden) this.wake().catch(() => 0); return; } if (!this.vol && !ctx) return;
    const c = this.ctx = ctx || this.spare || new (window.AudioContext || window.webkitAudioContext)(); this.spare = null;
    this.woke = performance.now(); if (c.resume && !ctx) c.resume();
    const out = c.createGain(); out.gain.value = .8 * this.vol; this.master = out; this.out = c.createGain(); this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000; this.out.connect(this.muffle); this.sfx = c.createGain(); this.sfx.gain.value = this.vFx; this.sfx.connect(out); this.muffle.connect(this.sfx); this.air = c.createGain(); this.air.connect(this.sfx);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = .002; comp.release.value = .16;
    out.connect(comp); comp.connect(c.destination);
    // 小木屋里很短的混响
    const E = c.sampleRate === HZ ? made.echo : echo(c.sampleRate), ir = c.createBuffer(2, E[0].length, c.sampleRate); E.forEach((d, i) => ir.getChannelData(i).set(d));
    const conv = c.createConvolver(); conv.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = .30; this.wet.connect(conv); conv.connect(this.out);
    this.white = this.noise(made.white); this.brown = this.noise(made.brown);
    this.wind = this.loop(this.brown, [['lowpass', 210, .4]], .0); this.gust = this.loop(this.white, [['bandpass', 520, 2.2]], 0, .8, this.air); this.wind.g.gain.setTargetAtTime(.10, c.currentTime, 2.5);
    this.roar = this.loop(this.brown, [['lowpass', 260, .5]], 0);
    this.body = this.loop(this.brown, [['bandpass', 520, .55]], 0, 1.31);
    this.hiss = this.loop(this.white, [['bandpass', 4200, .35], ['highpass', 1500, .3]], 0, .9);
    this.next = c.currentTime + .2; this.bus = c.createGain(); this.bus.gain.value = this.vMusic; this.bus.connect(out); this.fxOut = c.createGain(); this.fxOut.connect(this.sfx); this.fxWet = c.createGain(); this.fxWet.gain.value = .25; this.fxWet.connect(conv);
    this.load('fx').then((b) => { const d = b.getChannelData(0), n = b.sampleRate * .6 | 0; let i = 0; while (i < n && Math.abs(d[i]) < .01) i++; this.shift = i < n ? Math.max(-.02, Math.min(.12, i / b.sampleRate - .252)) : 0; this.sheet = b; }).catch(() => 0); if (this.want) { const w = this.want; this.want = null; this.music(w); }
  }
  wake() { if (this.ctx.state !== 'running' && this.ctx.state !== this.asked) { this.woke = performance.now(); this.asked = this.ctx.state; } const p = this.ctx.resume(); p.then(() => { this.asked = null; }, () => 0); return p; }
  // 配乐一路，火、风和动作音一路
  mix(music, fx) { this.vMusic = music; this.vFx = fx; if (!this.ctx) return; const t = this.ctx.currentTime; this.bus.gain.setTargetAtTime(music, t, .06); this.sfx.gain.setTargetAtTime(fx, t, .06); }
  volume(v) { this.vol = v; if (!this.ctx) { if (v && navigator.userActivation?.isActive) this.start(); return; } if (v && !document.hidden) this.wake(); this.master.gain.setTargetAtTime(.8 * v, this.ctx.currentTime, .08); if (!v) setTimeout(() => { if (!this.vol) this.ctx.suspend(); }, 500); }
  load(n) { return fetch(asset(`./snd/${n}.m4a`)).then((q) => { if (!q.ok) throw new Error(n); return q.arrayBuffer(); }).then((b) => new Promise((ok, no) => this.ctx.decodeAudioData(b, ok, no))); }
  // 放一段真实录音：fx('hammer', 音量, { 延迟, 音高, 左右 })
  fx(name, v = 1, { at = 0, rate = 1, pan = 0, i, wet = 1 } = {}) {
    if (!this.sheet || !this.vol || !this.vFx || this.ctx.state !== 'running') return; const L = FX[name]; if (!L) return; let k = i ?? (R() * L.length | 0); if (i === undefined && L.length > 1 && k === (this.lastFx ||= {})[name]) k = (k + 1) % L.length; (this.lastFx ||= {})[name] = k; const [o, d] = L[k % L.length], c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.sheet; s.playbackRate.value = rate * rr(.96, 1.04); g.gain.value = v * 1.5; s.connect(g); let n = g; if (pan && c.createStereoPanner) { n = c.createStereoPanner(); n.pan.value = pan; g.connect(n); } n.connect(this.fxOut); if (wet) n.connect(this.fxWet); s.start(c.currentTime + at, Math.max(0, o + (this.shift || 0) - .004), d + .02);
  }
  // 配乐：换场景时慢慢换曲，只留正在放的那首在内存里
  music(name, over) {
    if (over) this.over = name; else this.base = name; const w = this.over || this.base || null; if (!this.ctx) { this.want = this.base; return; } if (w === this.now) return; this.now = w; const c = this.ctx, old = this.track, fast = w === 'fight' || w === 'tense'; if (old) { this.track = null; old.g.gain.cancelScheduledValues(c.currentTime); old.g.gain.setTargetAtTime(0, c.currentTime, fast ? .35 : 1.1); setTimeout(() => { try { old.s.stop(); } catch {} old.s.disconnect(); old.g.disconnect(); }, fast ? 2200 : 6000); }
    const turn = this.turn = (this.turn || 0) + 1; if (!w) return; this.load(w).then((b) => { if (this.turn !== turn) return; const s = c.createBufferSource(), g = c.createGain(), [bpm, beats] = LEN[w]; s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = Math.min(b.duration - .02, .25 + beats * 60 / bpm); g.gain.value = 0; s.connect(g); g.connect(this.bus); s.start(0, .5); g.gain.setTargetAtTime(LOUD[w], c.currentTime + (fast ? 0 : .6), fast ? .25 : 1.6); this.track = { s, g }; }).catch(() => { if (this.turn === turn) this.now = null; });
  }
  // 不在屋里也不在村里：火声收掉，只剩风（洞里、船里小一点），太空里是引擎
  away(kind) { if (!this.ctx) return; const t = this.ctx.currentTime, s = (x, v, k = .4) => x.gain.setTargetAtTime(v, t, k), eng = kind === 'space'; this.next = t + .2; if (this.awayK === kind && t - (this.awayT || 0) < .25) return; this.awayK = kind; this.awayT = t; s(this.body.g, eng ? .10 : 0); s(this.hiss.g, 0); s(this.roar.g, eng ? .55 : 0); this.out.gain.setTargetAtTime(1, t, .3); this.muffle.frequency.setTargetAtTime(20000, t, .3); s(this.wind.g, kind === 'open' ? .10 : .04, 1); const gu = .5 + .5 * Math.sin(t * .37 + 1.4 * Math.sin(t * .21)); s(this.gust.g, kind === 'open' ? .05 * (.35 + gu) : .004, .6); this.gust.fs[0].frequency.setTargetAtTime(330 + 420 * gu, t, .5); if (kind === 'open' || kind === 'map') this.howl(t); }
  back() { if (this.awayK) { this.awayK = null; this.place(this.outside); } }
  howl(t) { if (!this.nextHowl) this.nextHowl = t + rr(40, 90); if (t > this.nextHowl) { this.nextHowl = t + rr(80, 200); this.fx('howl', .16, { rate: rr(.9, 1.05), pan: rr(-.7, .7) }); } }
  noise(d) { const b = this.ctx.createBuffer(1, d.length, HZ); b.getChannelData(0).set(d); return b; }
  loop(buf, filters, gain, rate = 1, to = this.out) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = buf.duration - .05; s.playbackRate.value = rate;
    let node = s; const fs = filters.map(([type, f, q]) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; node.connect(b); node = b; return b; });
    const g = c.createGain(); g.gain.value = gain; node.connect(g); g.connect(to); s.start(0, R()); return { s, g, fs };
  }
  burst(t, dur, freq, q, gain, pan = 0, type = 'bandpass', wet = .5, attack = .0006) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.white;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(gain * .001 + 1e-6, t + attack + dur);
    s.connect(f); f.connect(g); let o = g;
    if (c.createStereoPanner) { o = c.createStereoPanner(); o.pan.value = pan; g.connect(o); }
    o.connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; o.connect(w); w.connect(this.wet); }
    s.start(t, R() * 2.5, dur + attack + .05); return f;
  }
  tone(t, dur, f0, f1, gain, wet = .4) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .002); g.gain.exponentialRampToValueAtTime(1e-5, t + dur);
    o.connect(g); g.connect(this.out); const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.wet); o.start(t); o.stop(t + dur + .02);
  }
  // 静音或停在后台时不再排新的声音，不然会一直积着，打开时一起响。刚恢复的那一下状态还没变过来，也放行
  get live() { return !!this.ctx && !!this.vol && !document.hidden && (this.ctx.state === 'running' || performance.now() - this.woke < 900); }
  get t() { return this.ctx.currentTime + .004; }
  ignite() { if (!this.live) return; const t = this.t; const f = this.burst(t, 1.1, 180, .5, 1.7, 0, 'bandpass', .5, .22); f.frequency.exponentialRampToValueAtTime(760, t + .5); this.tone(t, .5, 70, 46, .16); for (let i = 0; i < 9; i++) this.crackle(t + rr(.05, 1.1), .7); }
  whoomp(k) { if (!this.live) return; const t = this.t, f = this.burst(t, .7, 160, .5, .5 * k, 0, 'bandpass', .4, .10); f.frequency.exponentialRampToValueAtTime(520, t + .3); }
  crackle(t, k = 1) {
    const big = Math.pow(R(), 3.2), f = rr(900, 2600) * (1 + 2.2 * R() * (1 - big));
    this.burst(t, rr(.003, .010) + big * .022, f, rr(.8, 3.2), (.09 + .72 * big) * k, rr(-.45, .45), 'bandpass', .55, .0004);
    if (big > .4) this.burst(t, .018, rr(400, 800), 1, .32 * big * k, 0, 'bandpass', .6);
  }
  pop(k = 1) { if (!this.live) return; const t = this.t, p = rr(-.3, .3); this.burst(t, .012, rr(1500, 2600), .8, .95 * k, p, 'bandpass', .8, .0003); this.burst(t + .001, .05, rr(420, 700), 1.4, .55 * k, p, 'bandpass', .9); this.tone(t, .07, 190, 90, .20 * k); for (let i = 0; i < 5; i++) this.crackle(t + rr(.01, .22), .5 * k); }
  thud(k) { if (!this.live) return; const t = this.t, f = rr(150, 215); [[1, .34, .13], [1.72, .20, .09], [2.6, .13, .06], [4.1, .06, .035]].forEach(([m, g, d]) => this.tone(t, d * rr(.8, 1.3), f * m, f * m * .93, g * k, .5)); this.burst(t, .022, rr(700, 1300), .8, .5 * k, 0, 'bandpass', .7); this.burst(t, .06, 300, .7, .4 * k); }
  sizzle(k) { if (!this.live) return; const t = this.t + .15; this.burst(t, rr(1.6, 2.8), rr(5200, 7500), .8, .035 * k, rr(-.3, .3), 'bandpass', .3, .4); }
  collapse() { if (!this.live) return; const t = this.t; for (let i = 0; i < 16; i++) this.crackle(t + Math.pow(R(), 1.6) * .7, .65); this.burst(t, .35, 420, .6, .22, 0, 'bandpass', .5, .03); }
  place(outside) { this.outside = outside; if (this.ctx) { const t = this.ctx.currentTime; this.muffle.frequency.setTargetAtTime(outside ? 420 : 20000, t, .25); this.out.gain.setTargetAtTime(outside ? .35 : 1, t, .25); } }
  open(fn) { const o = this.out; this.out = this.air; try { fn(); } finally { this.out = o; } } // 屋外的声音不过那层墙
  chop() { for (let i = 0; i < 4; i++) this.fx('chop', .8, { at: i * .55 + rr(0, .05), pan: .25 }); this.fx('timber', .7, { at: 2.2, pan: .25 }); }
  hammer(n = 5) { for (let i = 0; i < n; i++) this.fx('hammer', .65, { at: i * .24 + (i > 2 ? .2 : 0) + rr(0, .03), pan: -.15 }); }
  snap() { for (let i = 0; i < 3; i++) this.fx('trap', .55, { at: i * .34, pan: rr(-.5, .5) }); }
  door() { this.fx('door', .5, { wet: .5 }); for (let i = 0; i < 3; i++) this.fx('step', .30, { at: .28 + i * .30, pan: i % 2 ? .1 : -.1 }); }
  update(power, embers, now) {
    if (!this.live) return; this.back(); const t = this.ctx.currentTime, p = Math.min(1.6, power), fl = .72 + .55 * R(); if (this.outside) this.howl(t);
    const s = (x, v, k = .12) => x.gain.setTargetAtTime(v, t, k);
    s(this.roar.g, (.62 * Math.pow(p, .75) / (1 + .35 * p)) * (.8 + .35 * R()), .09); s(this.body.g, .34 * Math.pow(p, .8) / (1 + .3 * p) * fl, .05); s(this.hiss.g, .020 * Math.pow(p, .7) * (.8 + .4 * R()), .1);
    this.roar.fs[0].frequency.setTargetAtTime(150 + 190 * Math.min(1, p), t, .3);
    s(this.wind.g, .10 - .05 * Math.min(1, p), 1.5); const gu = .5 + .5 * Math.sin(now * .37 + 1.4 * Math.sin(now * .21)); s(this.gust.g, (this.outside ? .055 : .006) * (.35 + gu), .6); this.gust.fs[0].frequency.setTargetAtTime(330 + 420 * gu, t, .5);
    const rate = p > .01 ? 2.2 + 17 * Math.pow(p, .8) : embers * 3.2;
    if (this.next < t - .3) this.next = t;
    while (this.next < t + .12) {
      if (rate < .05) { this.next = t + .12; break; }
      const k = .45 + .4 * Math.min(1, p) + (p > .01 ? .15 : .2); this.crackle(this.next, k);
      if (R() < .12) { let q = this.next; for (let i = 0, n = 3 + R() * 6; i < n; i++) { q += rr(.008, .045); this.crackle(q, k * .7); } }
      this.next += -Math.log(1 - R()) / rate;
    }
  }
}
