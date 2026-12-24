// 探险途中刷新、更新都不丢：每走一步、每进一个场面都把这一趟记进存档，回来接着走。
// 场面从头重来，但掉落按记下的种子算，战斗里掉的血、用掉的东西、敌人剩的血也都记着，所以刷新占不到便宜。
const LISTS = { set: () => Events.Setpieces, exec: () => Events.Executioner, enc: () => Events.Encounters };
const NOW = ['curPos', 'water', 'health', 'foodMove', 'waterMove', 'starvation', 'thirst', 'danger', 'fightMove', 'usedOutposts', 'state'];
let trip = null, pending = null, jump = null, saved = 0;
const copy = (o) => JSON.parse(JSON.stringify(o));
const find = (e) => { for (const k in LISTS) { const L = LISTS[k]() || {}; for (const id in L) if (L[id] === e) return [k, id]; } return null; };
const snap = (at, seed) => { const o = { at, seed: seed ?? Math.floor(Math.random() * 2 ** 31), outfit: Path.outfit || {} }; for (const k of NOW) o[k] = World[k]; trip = copy(o); Engine.saveGame(); };
const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { return f.call(this, (...b) => was.apply(this, b), ...a); }; };
const seeded = (seed, f) => { const was = Math.random; let s = seed | 0; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { return f(); } finally { Math.random = was; } };
// 战斗还没分胜负时，随打随记
const track = () => { if (!trip?.at || trip.won || pending || !World.state || !Events.activeEvent()?.scenes[Events.activeScene]?.combat) return; const foe = $('#enemy').data('hp'); if (foe === undefined) return; trip.foe = foe; trip.health = World.health; trip.water = World.water; trip.outfit = copy(Path.outfit); Engine.saveGame(); };

export function keepTrip() {
  wrap(Engine, 'saveGame', (go) => { if (!trip || !World.state) return go(); State.trip = trip; try { go(); } finally { delete State.trip; } });
  wrap(Engine, 'loadGame', (go) => { go(); pending = State.trip || null; delete State.trip; if (!pending) rescue(); });
  wrap(World, 'onArrival', (go) => { go(); if (!pending) snap(null); });
  wrap(World, 'move', (go, d) => { go(d); if (World.state && !Events.activeEvent()) snap(null); });
  wrap(World, 'goHome', (go) => { trip = null; go(); Engine.saveGame(); });
  wrap(World, 'die', (go) => { trip = null; go(); Engine.saveGame(); });
  wrap(World, 'updateSupplies', (go) => { go(); track(); });
  wrap(Events, 'updateFighterDiv', (go, f) => { go(f); track(); });
  wrap(Events, 'winFight', (go) => { track(); if (trip?.at && World.state && !trip.won) { trip.won = true; Engine.saveGame(); } go(); });
  wrap(Events, 'drawLoot', (go, l) => (trip?.at && World.state ? seeded(trip.seed, () => go(l)) : go(l)));
  wrap(Events, 'loadScene', (go, name) => {
    let seed; if (jump) { [name, seed] = jump; jump = null; }
    const w = World.state && Events.eventStack.length === 1 && find(Events.activeEvent()); if (!w) return go(name);
    snap([...w, name], seed); return seeded(trip.seed ^ 0x5bd1e995, () => go(name));
  });
  wrap(Events, 'endEvent', (go) => { go(); if (World.state && Events.eventStack.length === 1) snap(null); });
}
// 旧版途中刷新：这一趟接不回来，但背包里的东西还在存档里，放回仓库。背着毛皮、布料这类只有路上才会背的东西，才说明是途中
function rescue() {
  const o = State.outfit; if (!o || !Object.keys(o).some((k) => o[k] > 0 && World.leaveItAtHome(k))) return; State.stores ||= {};
  for (const k in o) { const n = o[k]; if (!(n > 0)) continue; if (k.endsWith(' blueprint')) ((State.character ||= {}).blueprints ||= {})[k.slice(0, -10)] = true; else { State.stores[k] = (State.stores[k] || 0) + n; saved += n; } if (World.leaveItAtHome(k)) o[k] = 0; }
}
export function resumeTrip() {
  if (saved) { Notifications.notify(null, '上次路上背的东西，已经放回仓库'); Engine.saveGame(); }
  const p = pending; if (!p) return; State.outfit = Path.outfit = copy(p.outfit); World.onArrival();
  const q = copy(p); for (const k of NOW) World[k] = q[k]; World.setWater(q.water); World.setHp(q.health); World.updateSupplies(); World.drawMap(); trip = p; pending = null;
  Engine.activeModule = World; Engine.setActivePanel(World); if (!(q.health > 0)) { World.die(); return; }
  Notifications.notify(World, '接着上次的路走'); Engine.saveGame();
  const e = p.at && LISTS[p.at[0]]?.()?.[p.at[1]]; if (!e || !e.scenes[p.at[2]]) return;
  Engine.keyLock = true; let n = 0; const id = setInterval(() => { // 等画面备好再开打
    if (!((window.game?.ready ?? 0) > 1 || ++n > 150)) return; clearInterval(id); jump = [p.at[2], p.seed]; Events.startEvent(e);
    const foe = $('#enemy'); if (!e.scenes[p.at[2]].combat || p.foe === undefined) return;
    if (p.won || p.foe > 0) { foe.data('hp', Math.max(0, p.foe)); Events.updateFighterDiv(foe); } if (p.won || p.foe <= 0) { Events.won = true; Events.winFight(); }
  }, 100);
}
