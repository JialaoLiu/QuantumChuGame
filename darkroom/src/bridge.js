// 原版游戏（public/adr，MPL-2.0）和画面之间的接线：规则、计时、存档全由原版负责，
// 这里只把“发生了什么”告诉画面和声音，并把当前状态读出来。
import { keepTrip, resumeTrip } from './trip.js';
const handlers = {};
export const on = (name, fn) => { (handlers[name] ||= []).push(fn); };
export const emit = (name, ...args) => { for (const fn of handlers[name] || []) fn(...args); };

// 原版每个该出声的地方都会报一个名字，画面的动作也跟着这个名字走（名字表在 index.html 里先建好，事件脚本一加载就要用）
Object.assign(AudioEngine, {
  playSound: (key) => emit('cue', key),
  playBackgroundMusic: (key) => emit('music', key),
  playEventMusic: (key) => emit('eventMusic', key),
  stopEventMusic: () => emit('eventMusic', null),
  setMasterVolume: (v) => emit('volume', v),
});

const NAMES = [['room', () => Room], ['out', () => Outside], ['path', () => Path], ['fabricator', () => Fabricator], ['ship', () => Ship], ['world', () => World], ['space', () => Space]];
export const moduleName = (m) => NAMES.find(([, get]) => get() === m)?.[0];
const setPanel = Engine.setActivePanel;
Engine.setActivePanel = (m) => { setPanel(m); const name = moduleName(m); document.body.dataset.at = name; emit('view', name); };

// 建造者自己添柴：看木头少没少
const cool = Room.coolFire;
Room.coolFire = () => { const before = g.stores.wood; cool(); if (g.stores.wood < before) emit('builderStokes'); };
// 屋里和村里的按钮摆在一起，算同一个地方：消息当场就说，两边的随机事件都可能来（频率照原版）
const near = () => Engine.activeModule === Room || Engine.activeModule === Outside, notify = Notifications.notify;
Notifications.notify = function (m, ...a) { return notify.call(Notifications, (m === Room || m === Outside) && near() ? null : m, ...a); };
// 原版是“去了趟森林再回来，她已经站在火边”。现在在屋里就能伐木，伐完一趟同样算回来
const gather = Outside.gatherWood, waiting = () => Engine.activeModule === Room && $SM.get('game.builder.level') === 3;
Outside.gatherWood = (...a) => { gather.apply(Outside, a); if (waiting()) Engine.setTimeout(() => { if (waiting()) Room.onArrival(0); }, 2500); };
$.Tween.propHooks.width = { set(t) { if (t.unit === '%' && t.elem.className === 'cooldown') { if (t.now !== t.end && Math.abs((t.was ?? 1e3) - t.now) < .35) return; t.was = t.now; } $.style(t.elem, 'width', t.now + t.unit); } };
const trigger = Events.triggerEvent;
Events.triggerEvent = () => {
  if (!near()) return trigger.call(Events);
  if (Events.activeEvent() == null) {
    const here = Engine.activeModule; let can; try { can = Events.EventPool.filter((e) => [Room, Outside].some((m) => { Engine.activeModule = m; return e.isAvailable(); })); } finally { Engine.activeModule = here; }
    if (!can.length) return Events.scheduleNextEvent(.5); Events.startEvent(can[Math.floor(Math.random() * can.length)]);
  }
  Events.scheduleNextEvent();
};
Notifications.clearHidden = () => { $('.notification').slice(9).remove(); };

const num = (path) => $SM.get(path, true) || 0;
export const g = {
  get fire() { return num('game.fire.value'); },
  get temp() { return num('game.temperature.value'); },
  get builder() { return $SM.get('game.builder.level') ?? -1; },
  get stores() { return $SM.get('stores') || {}; },
  get buildings() { return $SM.get('game.buildings') || {}; },
  get workers() { return $SM.get('game.workers') || {}; },
  get pop() { return num('game.population'); },
  get forest() { return !!$SM.get('features.location.outside'); },
  get freeWood() { return $SM.get('stores.wood') === undefined; },
};

// 把一份简单的进度写成原版的存档格式（旧版试玩存档、测试用的预设都走这里）
export function toState(o) {
  const s = {
    version: 1.3, features: { location: { room: true } }, stores: { ...o.stores }, character: o.character || {}, income: {}, timers: {}, playStats: {}, previous: {}, outfit: o.outfit || {}, config: {}, wait: {}, cooldown: {},
    game: { builder: { level: o.builder ?? -1 }, temperature: Room.TempEnum.fromInt(o.temp || 0), fire: Room.FireEnum.fromInt(o.fire || 0), buildings: { ...o.buildings }, population: o.pop || 0, workers: { ...o.workers } },
  };
  if (o.forest) s.features.location.outside = true; else delete s.stores.wood;
  if (o.seenForest) s.game.outside = { seenForest: true };
  if (s.game.builder.level >= 4) s.income.builder = { delay: 10, stores: { wood: 2 }, timeLeft: 0 };
  return s;
}

const SAVE = 'darkroom-save', OLD = 'darkroom-1';
export function start(preset) {
  if (preset) { Engine.saveGame = () => {}; Engine.deleteSave = () => location.reload(); Engine.import64 = () => {}; Engine.init({ state: toState(preset) }); return; }
  try { const old = localStorage.getItem(OLD); if (old && !localStorage.getItem(SAVE)) localStorage.setItem(SAVE, JSON.stringify(toState(JSON.parse(old)))); } catch { /* 旧存档读不出来就从头开始 */ }
  keepTrip(); Engine.init(); resumeTrip();
  // 陌生人倒下到森林出现有 15 秒，原版在这期间刷新就再也等不到森林；补上这一下
  if ($SM.get('game.builder.level') >= 1 && $SM.get('stores.wood') === undefined) Engine.setTimeout(Room.unlockForest, Room._NEED_WOOD_DELAY);
}
