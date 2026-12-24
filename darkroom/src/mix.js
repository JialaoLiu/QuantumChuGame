// 左上角的声音：背景音乐、音效各调各的，点名字单独静音
import { on } from './bridge.js';
const KEY = 'darkroom-mix', cl = (v) => Math.min(1, Math.max(0, +v || 0));
export class Mix {
  constructor(sound) {
    this.sound = sound; this.v = { music: 1, fx: 1, musicOn: true, fxOn: true }; let had = false; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { had = true; this.v = { music: cl(s.music), fx: cl(s.fx), musicOn: !!s.musicOn, fxOn: !!s.fxOn }; } } catch { /* 用默认 */ } this.had = had; this.ready = false; this.apply();
    on('volume', (v) => { sound.volume(v); if (!this.ready || this.busy) return; const V = this.v; if (!v) V.musicOn = V.fxOn = false; else if (!this.loud) { V.musicOn = V.fxOn = true; if (!V.music && !V.fx) V.music = V.fx = 1; } this.save(); }); // 开机时原版会先发一次 0，不算玩家的选择
  }
  get loud() { const V = this.v; return (V.musicOn && V.music > 0) || (V.fxOn && V.fx > 0); }
  apply() { const V = this.v, k = (v, o) => (o ? Math.pow(v, 1.7) : 0); this.sound.mix(k(V.music, V.musicOn), k(V.fx, V.fxOn)); this.show?.(); }
  save() { this.apply(); try { localStorage.setItem(KEY, JSON.stringify(this.v)); localStorage.setItem('darkroom-sound', this.loud ? '1' : '0'); } catch { /* 记不住就算了 */ } }
  set(k, v) { Object.assign(this.v, { [k]: v }); this.save(); if (!!$SM.get('config.soundOn') !== this.loud) { this.busy = true; Engine.toggleVolume(this.loud); this.busy = false; } }
  // 存档载入之后：以前只有一个总开关，关着的就两样都关
  start() {
    if (!this.had) { let on_ = true; try { on_ = localStorage.getItem('darkroom-sound') !== '0'; } catch { /* 默认开 */ } if ($SM.get('config.soundOn') === false && $SM.get('playStats.soundSet')) on_ = false; this.v.musicOn = this.v.fxOn = on_; }
    $SM.set('playStats.soundSet', true); this.busy = true; Engine.toggleVolume(this.loud); this.busy = false; this.ready = true; this.ui(); this.apply();
  }
  ui() {
    const btn = document.querySelector('.menu .volume'), box = document.createElement('div'), rows = []; if (!btn) return; box.id = 'mix'; box.className = 'drop'; box.hidden = true; $(btn).off('click');
    for (const [k, text] of [['music', '背景音乐'], ['fx', '音效']]) {
      const b = document.createElement('button'), r = document.createElement('input'), n = document.createElement('span'); b.textContent = text; r.type = 'range'; r.min = 0; r.max = 100; r.step = 1; r.setAttribute('aria-label', text + '音量');
      b.onclick = () => { if (this.v[k + 'On'] && this.v[k] > 0) this.set(k + 'On', false); else { if (!this.v[k]) this.v[k] = .5; this.set(k + 'On', true); } }; r.oninput = () => { this.v[k + 'On'] = +r.value > 0; this.set(k, r.value / 100); }; r.onchange = () => { r.blur(); if (k === 'fx') this.sound.fx('hammer', .65); }; box.append(b, r, n); rows.push([k, b, r, n]);
    }
    this.show = () => { for (const [k, b, r, n] of rows) { const live = this.v[k + 'On'] && this.v[k] > 0, p = Math.round(this.v[k] * 100); b.classList.toggle('on', live); b.setAttribute('aria-pressed', live); r.value = live ? p : 0; r.style.setProperty('--p', (live ? p : 0) + '%'); n.textContent = live ? p : '静音'; } };
    btn.addEventListener('click', () => { box.hidden = !box.hidden; }); document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target) && e.target !== btn) box.hidden = true; }, true); on('view', () => { box.hidden = true; }); document.body.append(box); this.show();
  }
}
