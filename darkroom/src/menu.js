// 左上角：画质档位、保存、存档导入导出（存成文件）
import { on } from './bridge.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
let gone = 0; const say = (t) => { let n = document.getElementById('menuNote'); if (!n) { n = el('div', 'note'); n.id = 'menuNote'; document.body.append(n); } n.textContent = t; n.classList.add('on'); clearTimeout(gone); gone = setTimeout(() => n.classList.remove('on'), 2200); };
const drop = (btn, id) => { const box = el('div', 'drop'); box.id = id; box.hidden = true; btn.onclick = () => { box.hidden = !box.hidden; }; document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target) && e.target !== btn) box.hidden = true; }, true); on('view', () => { box.hidden = true; }); document.body.append(box); return box; };
export function menu({ quality, pick }) {
  const bar = document.querySelector('.menu'), old = [...bar.children].find((b) => b.textContent === _('save.'));
  const q = el('span', 'menuBtn', '画质'), qb = drop(q, 'quality'), list = [['auto', '自动', '按显卡挑，跑不动会自己降'], [2, '高', '全部动态，四倍抗锯齿'], [1, '中', '树、雪、天空照样动，镜头不晃'], [0, '低', '核显、旧电脑、平板']].map(([v, t, d]) => { const b = el('button', '', t), s = el('span', '', d); b.onclick = () => { pick(v); show(); }; qb.append(b, s); return [v, b]; });
  const show = () => { const { want, tier } = quality(); for (const [v, b] of list) b.classList.toggle('on', v === want); q.textContent = '画质 ' + ['低', '中', '高'][tier]; };
  const s = el('span', 'menuBtn', '保存'), f = el('span', 'menuBtn', '导入/导出'), fb = drop(f, 'files'), save = () => { Engine.saveGame(); return localStorage.getItem('darkroom-save'); };
  s.onclick = () => { try { say(save() ? '已保存在这个浏览器里' : '没存上，浏览器不让存'); } catch { say('没存上，浏览器不让存'); } };
  const out = el('button', '', '导出存档文件'), into = el('button', '', '导入存档文件'), pickF = el('input', ''); pickF.type = 'file'; pickF.accept = '.json,.txt,application/json,text/plain'; pickF.hidden = true; fb.append(out, into, pickF);
  out.onclick = () => { const t = save(), a = el('a', ''), d = new Date(), p = (n) => String(n).padStart(2, '0'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = `小黑屋存档-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('存档已导出，在下载文件夹里'); };
  into.onclick = () => { pickF.value = ''; pickF.click(); };
  pickF.onchange = async () => { const file = pickF.files[0]; if (!file) return; let t = (await file.text()).trim(); try { if (t[0] !== '{') t = Base64.decode(t.replace(/[\s.]/g, '')); const o = JSON.parse(t); if (!o || typeof o !== 'object' || !o.stores || !o.game) throw 0; } catch { return say('这不是小黑屋的存档文件，进度没动'); }
    if (!confirm('导入后会换掉现在的进度，确定吗？')) return; const now = save(); try { if (now) localStorage.setItem('darkroom-save-before', now); Engine.saveGame = () => {}; localStorage.setItem('darkroom-save', t); location.reload(); } catch { say('没存上，进度没动'); } }; // 换掉前的进度另留一份
  if (old) old.remove(); bar.append(q, s, f);
  // 平时只露一个齿轮，点一下那排按钮从它右边滑出来，再点收回
  const gear = el('span', 'menuBtn gear'); gear.setAttribute('role', 'button'); gear.setAttribute('aria-label', '设置'); const fold = (v) => { bar.classList.toggle('open', v); gear.setAttribute('aria-expanded', bar.classList.contains('open')); if (!bar.classList.contains('open')) for (const d of document.querySelectorAll('.drop')) d.hidden = true; }; gear.onclick = () => fold(); fold(false); bar.prepend(gear); show(); return show;
}
