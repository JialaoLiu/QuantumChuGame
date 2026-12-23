// 背景视频：店里的人来人往、大奖时的梦，都提前录好，循环放。没准备好就返回空，由代码现画。
import * as T from './vendor/three.module.min.js';
export const RECT = { l: [-975.2, 975.2, -393.7, 473.1], p: [-498.6, 498.6, -754.7, 575.5] }, WIDE = { l: 2, s: 1.45, p: .6 }, LIVE = new URLSearchParams(location.search).has('live');
const all = new Map;
class Clip {
  constructor(src) { const v = this.v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.disableRemotePlayback = true; v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; v.src = src; document.body.append(v); const t = this.t = new T.VideoTexture(v); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; this.on = false; }
  play() { this.on = true; if (this.v.paused) this.v.play().catch(() => { }); } stop() { if (this.on) { this.on = false; this.v.pause(); } }
  get ready() { return this.v.readyState >= 2 && !this.v.error; } get live() { return this.ready && !this.v.paused && this.v.currentTime > 0; }
  drop() { this.v.pause(); this.v.removeAttribute('src'); this.v.load(); this.v.remove(); this.t.dispose(); }
}
export const clip = (base, name) => { if (LIVE) return null; let c = all.get(name); if (!c) all.set(name, c = new Clip(`${base}film/${name}.mp4`)); c.used = performance.now(); if (all.size > 4) { const [k, o] = [...all].filter(([k, o]) => !o.on && k !== name).sort((a, b) => a[1].used - b[1].used)[0] || []; if (o) { o.drop(); all.delete(k); } } return c; };
// 有的浏览器要先点一下才肯放；切回来也要接着放
const wake = () => { if (!document.hidden) for (const c of all.values()) if (c.on && c.v.paused) c.v.play().catch(() => { }); }; addEventListener('pointerdown', wake); document.addEventListener('visibilitychange', wake);
