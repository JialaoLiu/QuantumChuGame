// 开发者模式：右边库存里连点十次“木头”打开，一倍、两倍、四倍速。打斗和驾驶飞船时始终是原速
import { on } from './bridge.js';
const KEY = 'darkroom-dev', T = { speed: 1, free: false }, jobs = new Map();
const fighting = () => { const e = Events.activeEvent?.(); return !!e?.scenes[Events.activeScene]?.combat || Engine.activeModule === Space; }, rate = () => (fighting() ? 1 : T.speed);
export function dev(extra) {
  let open = false; try { open = localStorage.getItem(KEY) === '1'; if (open) Object.assign(T, JSON.parse(sessionStorage.getItem(KEY) || '{}')); } catch { /* 用默认 */ } if (![1, 2, 4].includes(T.speed)) T.speed = 1; if (!extra) T.free = false;
  // 计时：改了倍数，正在等的也跟着变
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window), ct = window.clearTimeout.bind(window), ci = window.clearInterval.bind(window);
  const arm = (j) => { j.at = Date.now(); j.v = j.fixed ? 1 : rate(); j.id = j.every ? si(j.fn, Math.max(20, j.every / j.v)) : st(() => { jobs.delete(j.key); j.fn(); }, j.left / j.v); };
  const add = (j) => { arm(j); j.key = j.id; jobs.set(j.key, j); return j.key; };
  Engine.setTimeout = (fn, ms, fixed) => add({ fn, left: ms, fixed }); Engine.setInterval = (fn, ms, fixed) => add({ fn, every: ms, fixed });
  const clear = (raw) => (id) => { const j = jobs.get(id); if (j) { jobs.delete(id); raw(j.id); } else raw(id); }; window.clearTimeout = clear(ct); window.clearInterval = clear(ci);
  const retime = () => { for (const j of jobs.values()) { if (j.fixed) continue; if (j.every) ci(j.id); else { ct(j.id); j.left = Math.max(0, j.left - (Date.now() - j.at) * j.v); } arm(j); } };
  // 冷却条
  const cool = Button.cooldown, run = (btn) => { const bar = $('div.cooldown', btn), cd = btn.data('cooldown') / (btn.data('boosted')() ? 2 : 1), left = parseFloat(bar[0].style.width) / 100 * cd; if (left > 0) bar.stop(true).animate({ width: '0%' }, left * 1000 / rate(), 'linear', () => Button.clearCooldown(btn, true)); };
  Button.cooldown = (btn, opt) => { if (T.free) { if (opt === 'state') $SM.remove('cooldown.' + btn.attr('id')); return; } cool.call(Button, btn, opt); if (btn.data('onCooldown') && rate() !== 1) run(btn); };
  const cooling = (f) => $('.button').each(function () { if ($(this).data('onCooldown')) f($(this)); });
  return () => { // 界面：左上角一个“开发者”按钮，点开选倍数
    const make = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; }, btn = make('span', 'menuBtn dev'), box = make('div', 'drop'), note = make('div', ''); box.id = 'dev'; box.hidden = true; note.id = 'devNote'; document.body.append(box, note);
    const put = (k, v, S = localStorage) => { try { v === null ? S.removeItem(k) : S.setItem(k, v); } catch { /* 记不住就算了 */ } }, list = [];
    for (const v of [1, 2, 4]) { const c = make('button', '', v + ' 倍速'); c.onclick = () => { T.speed = v; retime(); cooling(run); show(); }; box.append(c); list.push([c, () => T.speed === v]); }
    if (extra) { const c = make('button', 'wide', '无冷却'); c.onclick = () => { T.free = !T.free; if (T.free) cooling((b) => Button.clearCooldown(b)); show(); }; box.append(c); list.push([c, () => T.free]); }
    const off = make('button', 'wide', '关闭开发者模式'); off.onclick = () => { T.speed = 1; T.free = false; retime(); cooling(run); open = false; box.hidden = true; put(KEY, null); show(); say('开发者模式已关闭'); }; box.append(off);
    const show = () => { for (const [c, f] of list) c.classList.toggle('on', f()); btn.textContent = '开发者' + (T.speed > 1 ? ` ${T.speed} 倍` : '') + (T.free ? ' 无冷却' : ''); btn.classList.toggle('on', T.speed > 1 || T.free); btn.hidden = !open; put(KEY, JSON.stringify(T), sessionStorage); };
    let gone = 0; const say = (t) => { note.textContent = t; note.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => note.classList.remove('on'), 1800); };
    btn.onclick = () => { box.hidden = !box.hidden; }; document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target) && e.target !== btn) box.hidden = true; }, true); on('view', () => { box.hidden = true; });
    // 连点木头：前五下不出声，之后倒数；停两秒就重新数
    let n = 0, last = 0; document.addEventListener('pointerdown', (e) => {
      const row = document.querySelector('#stores #row_wood'); if (!row || !e.isPrimary || e.button) return; const b = row.getBoundingClientRect(); if (e.clientX < b.left - 24 || e.clientX > b.right + 24 || e.clientY < b.top - 5 || e.clientY > b.bottom + 5 || !e.target.closest('#storesContainer, #wrapper, canvas')) { n = 0; return; }
      const now = performance.now(); n = now - last < 2000 ? n + 1 : 1; last = now; if (open) { if (n === 10) { n = 0; say('开发者模式已经打开'); } return; }
      if (n >= 10) { n = 0; open = true; put(KEY, '1'); show(); box.hidden = false; say('开发者模式已打开'); } else if (n >= 5) say(`再点 ${10 - n} 下进入开发者模式`);
    });
    document.querySelector('.menu').append(btn); show();
  };
}
