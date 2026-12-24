// 界面用的就是原版自己的按钮和面板，这里只加：分栏开关、卡片图、缺料标红、冷却中点击的提示
import { g, on } from './bridge.js';

const q = (s) => document.querySelector(s), body = document.body;
const make = (cls, text) => { const e = document.createElement('div'); e.className = cls; if (text) e.textContent = text; return e; };
const PANELS = [
  { id: 'build', text: '建造', body: '#buildBtns' },
  { id: 'folk', text: '村民', body: '#workers' },
  { id: 'buy', text: '购买', body: '#buyBtns' },
  { id: 'craft', text: '制造', body: '#craftBtns' },
];

export class UI {
  constructor({ thumb }) {
    this.thumb = thumb; this.dirty = true; this.bar = make(''); this.bar.id = 'hands'; q('#wrapper').append(this.bar);
    for (const b of document.querySelectorAll('.menu > .menuBtn')) if (!['restart.', 'save.'].some((k) => b.textContent === _(k)) && !b.classList.contains('volume') && !b.classList.contains('dev')) b.remove();
    $.Dispatch('stateUpdate').subscribe(() => { this.dirty = true; });
    new MutationObserver(() => { this.dirty = true; }).observe(q('#wrapper'), { childList: true, subtree: true });
    on('view', () => this.show(null));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.show(null); });
    // 冷却中也要有反应：晃一下，告诉还要多久
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest?.('.button.disabled'); if (!b || !$(b).data('onCooldown')) return;
      const bar = b.querySelector('.cooldown'), left = parseFloat(bar.style.width) / 100 * $(b).data('cooldown');
      b.dataset.left = `还要 ${Math.max(1, Math.ceil(left))} 秒`; b.classList.remove('wait'); void b.offsetWidth; b.classList.add('wait'); clearTimeout(b._w); b._w = setTimeout(() => b.classList.remove('wait'), 1300);
    }, true);
  }
  get open() { return body.dataset.open || null; }
  show(id) { if (id && body.dataset.open !== id) body.dataset.open = id; else delete body.dataset.open; this.dirty = true; }
  // 每帧问一次，有变化才动
  refresh() {
    if (!this.dirty) return; this.dirty = false;
    const pack = q('#worldOuter'); if (pack && this.pack !== pack) { this.pack = pack; new ResizeObserver(() => body.style.setProperty('--pack', pack.offsetHeight + 'px')).observe(pack); } // 背包栏有几行，上面的东西就让几行
    const v = q('.menu .volume'), loud = !!$SM.get('config.soundOn'); if (v) { v.classList.toggle('off', !loud); v.setAttribute('role', 'button'); v.setAttribute('aria-label', '声音设置'); }
    // 常用的都在同一排，屋里村里一样点，不用来回切
    for (const id of ['lightButton', 'stokeButton', 'gatherButton', 'trapsButton']) { const b = document.getElementById(id); if (b && b.parentNode !== this.bar) this.bar.append(b); }
    for (const p of PANELS) {
      const box = q(p.body);
      if (!p.btn) { p.btn = make('toggle'); p.btn.dataset.id = p.id; p.btn.onclick = () => this.show(p.id); this.bar.append(p.btn); }
      const text = p.id === 'folk' && g.pop ? `${p.text} ${g.pop}/${Outside.getMaxPopulation()}` : p.text; if (p.btn.textContent !== text) p.btn.textContent = text;
      p.btn.classList.toggle('on', !!box && box.children.length > 0); p.btn.classList.toggle('cur', this.open === p.id);
    }
    // 库存数字变了：亮一下，旁边飘出加减了多少
    for (const w of document.querySelectorAll('#stores .storeRow > .row_val, #weapons .storeRow > .row_val')) { const v = parseInt(w.textContent, 10), row = w.parentNode, was = row._v; row._v = v; if (was === undefined || was === v || isNaN(v)) continue; row.dataset.d = (v > was ? '+' : '−') + Math.abs(v - was); row.classList.remove('up', 'down'); void row.offsetWidth; row.classList.add(v > was ? 'up' : 'down'); clearTimeout(row._w); row._w = setTimeout(() => row.classList.remove('up', 'down'), 1700); }
    for (const b of document.querySelectorAll('#buildBtns .button, #craftBtns .button, #buyBtns .button')) {
      const k = b.getAttribute('buildthing'), item = Room.Craftables[k] || Room.TradeGoods[k]; if (!item) continue;
      if (!b.dataset.dressed) { b.dataset.dressed = 1; const src = this.thumb(k); if (src) { const i = new Image(); i.src = src; i.alt = ''; b.prepend(i); } }
      this.price(b, item.cost()); const n = item.type === 'building' ? g.buildings[k] : g.stores[k]; n ? b.dataset.n = Math.floor(n) : delete b.dataset.n;
    }
    for (const b of document.querySelectorAll('#fabricateButtons .button')) this.price(b, Fabricator.Craftables[b.getAttribute('fabricatething')].cost());
  }
  price(b, cost) { const v = b.querySelectorAll('.tooltip .row_val'); Object.entries(cost).forEach(([k, n], i) => { v[i]?.classList.toggle('no', (g.stores[k] || 0) < n); }); }
}
