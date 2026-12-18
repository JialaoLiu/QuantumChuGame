// 掀盖俱乐部 · 界面与联网。所有画面状态以服务器发来的 state 为准，动作只负责演出。
import * as THREE from '../vendor/three.module.min.js';
import { ClubScene, TABLE_Y } from './west-scene.js?v=1218b';
import { LOOKS } from './people.js';
import { WestFront } from './west-front.js?v=1218b';
import { mockScenario, makeLobby, legalBidsLocal, validateBidLocal, PREVIEW_NAMES } from './mock.js';
import { RULES } from './rules-text.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const IS_PREVIEW = document.body.dataset.mode === 'preview';
const GAME = {
  holdem: { name: '德州扑克', short: '德州', sub: '两张底牌，五张公共牌，七选五', ante: 20, antes: [10, 20, 50, 100, 500, 1000], color: '#1c5449' },
  dice: { name: '大话骰', short: '大话骰', sub: '揭开骰盅，五粒骰子斗心机', ante: 50, antes: [20, 50, 100, 200, 500, 1000], color: '#176152' },
  forehead: { name: '额头扑克', short: '额头', sub: '牌贴额头：看清所有人，除了自己', ante: 20, antes: [10, 20, 50, 100, 500, 1000], color: '#936b32' },
};
const SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };
const QUICK = ['你在骗我', '这口我不信', '跟！', '跟到底', '你额头上那张牌，绝了', '我全下了，你呢', '今晚手风不顺', '账房，先垫一千筹码'];
const PIPS = { 1: [[50, 50]], 2: [[29, 29], [71, 71]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[29, 29], [71, 29], [29, 71], [71, 71]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[29, 24], [71, 24], [29, 50], [71, 50], [29, 76], [71, 76]] };
function dieHTML(v, cls = '') { const p = PIPS[v] || PIPS[1]; return '<span class="die ' + cls + (v === 1 || v === 4 ? ' red' : '') + '">' + p.map(([x, y]) => '<i style="left:' + x + '%;top:' + y + '%"></i>').join('') + '</span>'; }
function cardHTML(code, cls = 'board') {
  if (!code || code.length < 2) return '<span class="card ' + cls + ' slot"></span>';
  const rank = code[0], suit = code[1], r = rank === 'T' ? '10' : rank, sym = SUITS[suit] || '♠', red = suit === 'h' || suit === 'd';
  return '<span class="card ' + cls + (red ? ' red' : '') + '"><span class="rank">' + r + '</span><span class="mini-suit">' + sym + '</span><span class="center-suit">' + sym + '</span></span>';
}
function miniCardHTML(code) { if (!code) return ''; const r = code[0] === 'T' ? '10' : code[0], suit = code[1], red = suit === 'h' || suit === 'd'; return '<span class="mini-card' + (red ? ' red' : '') + '">' + r + '<small>' + (SUITS[suit] || '♠') + '</small></span>'; }
function iconGame(g) {
  if (g === 'holdem') return '<svg viewBox="0 0 48 48"><rect x="8" y="11" width="18" height="26" rx="3" fill="#fff4dc" transform="rotate(-12 17 24)"/><rect x="21" y="10" width="18" height="26" rx="3" fill="#ff5f8b" stroke="#fff4dc" stroke-width="2" transform="rotate(9 30 23)"/><circle cx="30" cy="23" r="4.2" fill="#fff4dc"/><circle cx="12" cy="20" r="2.1" fill="#12343b"/></svg>';
  if (g === 'dice') return '<svg viewBox="0 0 48 48"><rect x="7" y="9" width="29" height="29" rx="7" fill="#ffd45a" transform="rotate(-8 21 23)"/><circle cx="15" cy="17" r="2.8" fill="#9b2348"/><circle cx="28" cy="16" r="2.8" fill="#9b2348"/><circle cx="21" cy="24" r="2.8" fill="#9b2348"/><circle cx="14" cy="31" r="2.8" fill="#9b2348"/><circle cx="28" cy="31" r="2.8" fill="#9b2348"/><circle cx="39" cy="18" r="5" fill="#ff86ad"/><circle cx="39" cy="30" r="5" fill="#ff86ad"/></svg>';
  return '<svg viewBox="0 0 48 48"><circle cx="24" cy="27" r="16" fill="#f5c39d"/><circle cx="18" cy="28" r="3" fill="#17121e"/><circle cx="30" cy="28" r="3" fill="#17121e"/><rect x="17" y="6" width="14" height="18" rx="2.6" fill="#fff4dc" stroke="#12343b" stroke-width="1.6" transform="rotate(-5 24 15)"/><rect x="16" y="11" width="16" height="4.4" rx="1" fill="#ffd45a" opacity=".85" transform="rotate(9 24 13)"/><circle cx="24" cy="16" r="2.2" fill="#c72c48"/></svg>';
}
function avatarHTML(look, name, cls = '') { const k = ((look | 0) % 8 + 8) % 8; return '<span class="p-ava ' + cls + '"><img src="./img/pick-' + k + '.png" alt="" onerror="this.style.display=\'none\';this.parentNode.textContent=\'' + String(name || '掀').slice(0, 1) + '\'"></span>'; }

function mountDOM(app) {
  app.innerHTML = [
    '<canvas id="scene"></canvas>',
    '<div id="hud">',
    '  <div id="seatLabels"></div><div id="betLabels"></div><div id="bubbleLayer"></div>',
    '  <div class="topbar"><div class="top-left"><div class="brand-chip"><b>掀盖</b><i>俱乐部</i></div><div class="game-chip" id="gameChip">德州扑克</div><div class="room-chip" id="roomChip">房间 <b>------</b></div></div>',
    '  <div class="top-center"><div class="turn-pill" id="turnPill"><span class="t-name" id="turnName"></span><span class="turn-num" id="turnNum"></span></div></div>',
    '  <div class="top-right"><button class="tbtn" id="btnRules">规则</button><button class="tbtn" id="btnChat">聊天</button><button class="tbtn" id="btnSound">音乐</button><button class="tbtn" id="btnSfx">音效</button><button class="tbtn" id="btnBill">账单</button><button class="tbtn leave" id="btnLeave">离桌</button></div></div>',
    '  <div class="center-fx" id="centerFx"></div>',
    '  <div class="hand-rack" id="handRack"></div>',
    '  <div class="raise-panel" id="raisePanel"></div>',
    '  <div class="dice-dock" id="diceDock"></div>',
    '  <div class="action-dock" id="actionDock"></div>',
    '  <div class="drawer rules-panel" id="rulesPanel"></div>',
    '  <div class="drawer chat-panel" id="chatPanel"></div>',
    '</div>',
    '<section id="screen-pick" class="screen"></section>',
    '<section id="screen-lobby" class="screen"></section>',
    '<section id="screen-result" class="screen"></section>',
    '<div id="toast"></div>'
  ].join('\n');
  if (!IS_PREVIEW) document.body.insertAdjacentHTML('beforeend', '<div id="rotate"><div class="rot-ico"></div><h2>把手机横过来</h2><p>牌桌要横着看，八位客人各有仪态</p></div>');
}

class ClubApp {
  constructor() {
    this.app = $('#app'); this.mode = IS_PREVIEW ? 'preview' : 'live'; this.ws = null; this.state = null; this.screen = 'pick';
    this.bubbles = []; this.labelEls = new Map(); this.arrowEls = new Map(); this.betEls = new Map(); this.mothShown = new Set(); this.retry = 0; this.reconnectTimer = null;
    this.raiseOpen = false; this.raiseAmount = 0; this.rulesOpen = false; this.rulesTab = 'holdem'; this.chatOpen = false; this.billPeek = false;
    this.audio = null; this.musicOn = localStorage.getItem('clubMusic') !== 'off'; this.sfxOn = localStorage.getItem('clubSfx') !== 'off'; this.audioNeedsGesture = false; this.audioGestureRetried = false; this.sfx = {}; this.sfxLast = {}; this.sfxPool = [];
    this.bidKey = null; this.uiLook = +(localStorage.getItem('clubLook') || 0) % 8; this.myName = localStorage.getItem('clubName') || '';
    this.pendingJoin = null; this.lastHudTick = 0; this.screenAt = 0;
    mountDOM(this.app);
    this.cacheEls(); this.buildPick(); this.app.classList.add('prejoin'); this.bind(); this.bindDiceWheel();
    this.initScene();
    try { this.front = new WestFront(); this.front.setPick(this.uiLook,0,true); } catch(e) { console.warn("casino front",e); this.front=null; }
    this.choosing=false; this.pendingChoose=false; this.roomRoster=[]; this.lobbyLog=[]; this.lobbySeenRoom=null; this.lobbyFresh=true; this.lobbyChatSeen=new Set(); this.introPending=null; this.rejoinNext=false; this.audioCtx=null; this.updateSoundBtn(); if (IS_PREVIEW) this.initPreview(); else this.initLive(); if(!IS_PREVIEW)setInterval(()=>{if(this.screen==='pick'&&!this.choosing&&this.ws&&this.ws.readyState===1){const r=($('#inRoom')?.value||'').trim();if(/^\d{6}$/.test(r))this.send({type:'peek',room:r});else if(this.roomRoster.length){this.roomRoster=[];this.updatePick(0)}}},650);
  }
  cacheEls() { for (const id of ['scene', 'hud', 'seatLabels', 'bubbleLayer', 'turnPill', 'turnName', 'turnNum', 'gameChip', 'roomChip', 'centerFx', 'handRack', 'raisePanel', 'diceDock', 'actionDock', 'rulesPanel', 'chatPanel', 'btnRules', 'btnChat', 'btnSound', 'btnSfx', 'btnBill', 'btnLeave', 'betLabels']) this[id] = document.getElementById(id); this.toastEl = document.getElementById('toast'); this.sceneEl = this.scene; this.screenPick = document.getElementById('screen-pick'); this.screenLobby = document.getElementById('screen-lobby'); this.screenResult = document.getElementById('screen-result'); }
  initScene() {
    try {
      this.scene = new ClubScene(this.sceneEl, { active: () => !this.introPending && (this.screen==='table' || this.screen==='result' && this.screenResult.classList.contains('farewell')), onFx: (t, d) => this.onFx(t, d) });
      this.scene.onFrame = (dt, t) => this.frame(dt, t);
      this.scene.resize(window.innerWidth, window.innerHeight);
      this.scene.start();
    } catch (e) { console.error(e); this.toast('这台设备没能点亮牌桌画面', 'err'); }
  }
  setScreen(name) {
    if (this.screen !== name) {
      this.screen = name; this.screenAt = performance.now(); this.app.dataset.screen = name; this.app.classList.remove('intro-playing');
      if (this.front) {
        if (name === 'pick') { if (!(this.choosing && this.state && this.state.phase === 'lobby')) this.front.setPick(this.uiLook, 0, true); this.front.show(); if (this.choosing) { this.app.classList.remove('prejoin'); this.app.classList.add('choosing'); } }
        else if (name === 'lobby') { this.front.show(); }
        else if (!this.introPending) this.front.hide();
      }
      if (name !== 'table') { this.rulesOpen = false; this.chatOpen = false; this.applyDrawers(); }
    }
  }
  // ———————— 帖子、提示 ————————
  toast(text, type = '') { const el = this.toastEl; if (!el) return; el.textContent = text; el.className = 'show ' + type; clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => { el.className = ''; }, 2400); }
  bind() {
    window.addEventListener('resize', () => { if (this.scene) this.scene.resize(window.innerWidth, window.innerHeight); if (this.front) this.front.resize(); if (this.screen === 'lobby') this.setLobbySafeArea(); });
    document.addEventListener('visibilitychange', () => { if (!this.scene) return; if (document.hidden) this.scene.stop(); else { this.scene.start(); } });
    const canChoose = () => this.state?.phase === 'lobby' && (this.choosing || this.screen === 'lobby');
    window.addEventListener('keydown', e => {
      if (!canChoose() || e.target.closest?.('input,textarea') || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (!e.repeat) this.changeLook(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    document.addEventListener('click', e => this.retryAudioOnButton(e), true);
    this.app.addEventListener('click', e => this.onClick(e));
    let drag;
    this.app.addEventListener('pointerdown', e => {
      drag = null;
      if (!canChoose() || !e.isPrimary || e.button || e.target.closest('button,input,.lobby-deck,.lobby-bar')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.app.setPointerCapture(e.pointerId);
    });
    this.app.addEventListener('pointercancel', () => { drag = null; });
    this.app.addEventListener('pointerup', e => {
      if (!drag || drag.id !== e.pointerId || !canChoose()) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag = null;
      if (Math.abs(dx) > 38 && Math.abs(dx) > 1.2 * Math.abs(dy)) this.changeLook(dx < 0 ? 1 : -1);
    });
    this.app.addEventListener('input', e => this.onInput(e));
    this.app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.matches('input')) { const act = e.target.dataset.enter; if (act === 'join') this.doJoin(); else if (act === 'chat') this.sendChat(e.target.value); } });
  }
  onFx(type, d) {
    if (type === 'burp') this.addBubble(d.seatId, '嗝～', 'burp');
    else if (type === 'say') this.addBubble(d.seat, d.text, '');
    else if (type === 'goosePay' && this.state) { const a = this.state.seats.find(s => s.id === d.seatId); this.addBubble(d.seatId, '拿好，回头记你账上。', 'goose big', 2100); }
    else if (type === 'win') { /* 演出由场景完成 */ }
  }
  addBubble(seatId, text, cls = '', ms = 2700) { if (seatId == null) return; const now = performance.now(); this.bubbles = this.bubbles.filter(b => !(b.seatId === seatId && b.cls === cls)); this.bubbles.push({ seatId, text: String(text).slice(0, 60), cls, until: now + ms, born: now }); this.renderBubbles(); }
  renderBubbles() {
    const layer = this.bubbleLayer; layer.innerHTML = ''; this.bubbleNodes = new Map();
    for (const b of this.bubbles) { const el = document.createElement('div'); el.className = 'bubble ' + b.cls; el.textContent = b.text; layer.appendChild(el); this.bubbleNodes.set(b, el); }
    this.layoutDom();
  }
  frame(dt, t) {
    const now = performance.now();
    if (now >= this.lastHudTick) { this.lastHudTick = now + 90; this.updateClock(); if (this.bubbles.length) { let changed = false; const before = this.bubbles.length; this.bubbles = this.bubbles.filter(b => b.until > now); if (this.bubbles.length !== before) { changed = true; const map = new Map([...this.bubbleNodes].filter(([b]) => this.bubbles.includes(b))); this.bubbleLayer.innerHTML = ''; this.bubbleNodes = new Map(); for (const b of this.bubbles) { const el = document.createElement('div'); el.className = 'bubble ' + b.cls; el.textContent = b.text; this.bubbleLayer.appendChild(el); this.bubbleNodes.set(b, el); } } } }
    if (this.screen === 'table' && (this.lastLayoutState !== this.state || now >= this.nextLayout)) {
      this.lastLayoutState = this.state;
      this.nextLayout = now + 80;
      this.layoutDom();
    }
    if (this.screen === 'lobby' && this.front) this.layoutLobbyLabels();
  }
  // ———————— 名牌排布：用投影矩形做避障，保证贴近本人又不挡脸和牌桌中央 ————————
  rectOverlap(a, b, pad = 0) { return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y; }
  domRect(el, pad = 0) { if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null; return { x: r.left - pad, y: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 }; }
  headObstacles(sc) {
    const out = [];
    for (const a of sc.actors.values()) {
      const p = a.group.position, s = a.group.scale.y, topH = a.topH || 2.7, pts = [];
      for (const dx of [-1.08, 1.08]) for (const zz of [-.52, .8]) for (const yy of [1.2, topH]) { const q = sc.projectPoint(p.x + dx * s, p.y + yy * s, a.home.z + zz * s); pts.push(q); }
      const xs = pts.map(q => q.x), ys = pts.map(q => q.y); out.push({ seat: a.seatId, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
    }
    return out;
  }
  solveWesternPlates() {
    const sc=this.scene,st=this.state,W=sc.W,H=sc.H; if(!st)return {};
    const items=[...this.labelEls.entries()].map(([id,el])=>({id,el,w:el.offsetWidth,h:el.offsetHeight})).filter(o=>o.w>0),rects=[],fixed={};
    for(const el of [this.centerFx,...this.centerFx.children]){const r=this.domRect(el,5);if(r)rects.push(r)}
    for(const el of [this.handRack,this.actionDock,this.diceDock,document.querySelector('.topbar')]){const r=this.domRect(el,3);if(r)rects.push(r)}
    const faces=this.headObstacles(sc);rects.push(...faces);
    const me=items.find(o=>o.id===st.you);if(me){const hr=this.handRack.getBoundingClientRect();fixed[me.id]={x:Math.round(hr.width?hr.right+9:170),y:Math.round(hr.height?hr.bottom-me.h-7:H-50),w:me.w,h:me.h};rects.push(fixed[me.id])}
    if(W<H || st.game==='forehead'){
      const seats=items.filter(o=>o.id!==st.you).sort((a,b)=>sc.actors.get(a.id).home.x-sc.actors.get(b.id).home.x);
      seats.forEach((o,i)=>{
        const pt=sc.projectSeat(o.id);
        const lift=st.game==='forehead'? (W<H?50:74):14;
        const row=W<H && seats.length>4 ? i%2 : 0;
        fixed[o.id]={x:clamp(pt.x-o.w/2,3,W-o.w-3),y:pt.y-lift-o.h-row*(o.h+14),w:o.w,h:o.h};
      });
      return fixed;
    }
    const opp=items.filter(o=>o.id!==st.you).map(o=>{const a=sc.actors.get(o.id),f=faces.find(x=>x.seat===o.id),bank=sc.projectBet?sc.projectBet(o.id):null;const cand=[];if(!f)return{o,cand};const cx=f.x+f.w/2;
      cand.push({kind:'above',x:Math.round(cx-o.w/2),y:Math.round(f.y-o.h-11),cost:0});
      cand.push({kind:'under',x:Math.round(cx-o.w/2),y:Math.round(f.y+f.h+4),cost:1});
      // 更多贴着头顶/肩侧的空隙候选，供 8 人满桌时错开（仍优先最近位置）
      for(const lift of [0,20,40])for(const ds of [-32,32,-64,64,-96,96]){if(lift===0&&ds===0)continue;cand.push({kind:'aboveShift',x:Math.round(cx-o.w/2+ds),y:Math.round(f.y-o.h-11-lift),cost:.42+Math.abs(ds)/180+lift/95});}
      for(const ds of [-34,34,-68,68])cand.push({kind:'underShift',x:Math.round(cx-o.w/2+ds),y:Math.round(f.y+f.h+4),cost:1.25+Math.abs(ds)/130});
      cand.push({kind:'sideR',x:Math.round(f.x+f.w+5),y:Math.round(f.y+f.h*.56-o.h/2),cost:3});
      cand.push({kind:'sideL',x:Math.round(f.x-o.w-5),y:Math.round(f.y+f.h*.56-o.h/2),cost:3});
      if(bank){cand.push({kind:'bankL',x:Math.round(bank.x-o.w-12),y:Math.round(bank.y-o.h*.25),cost:2});cand.push({kind:'bankR',x:Math.round(bank.x+12),y:Math.round(bank.y-o.h*.25),cost:2});}
      o.cand=cand.filter(k=>k.x>=5&&k.y>=42&&k.x+o.w<=W-5&&k.y+o.h<=H-5).map(k=>({...k,w:o.w,h:o.h}));return o});
    const placed=[];let best=null;const fits=k=>!rects.some(r=>this.rectOverlap(k,r,3))&&!placed.some(p=>this.rectOverlap(k,p,4));
    let budget=800;const assign=(i,list,score)=>{if(--budget<0)return;if(best&&score>=best.score)return;if(i>=opp.length){best={score,list:list.slice()};return}const o=opp[i];for(const k of o.cand.filter(fits).sort((a,b)=>a.cost-b.cost)){if(best&&score+k.cost>=best.score)break;list.push(k);placed.push(k);assign(i+1,list,score+k.cost);placed.pop();list.pop()}};assign(0,[],0);
    if(best)for(let i=0;i<opp.length;i++){const o=opp[i],k=best.list[i];if(k)fixed[o.id]={x:k.x,y:k.y,w:k.w,h:k.h}}else{for(const o of opp){const k=o.cand[0];if(k)fixed[o.id]={x:k.x,y:k.y,w:k.w,h:k.h}}}
    this.lastLabelSolved=!!best;return fixed;
  }
  solveNameplates() {
    const sc = this.scene, st = this.state, W = sc.W, H = sc.H; if (!st || !sc) return {}; if (sc.isWestern) return this.solveWesternPlates();
    const items = [...this.labelEls.entries()].map(([id, el]) => ({ id, el, w: el.offsetWidth, h: el.offsetHeight })).filter(o => o.w > 0);
    const rects = []; const fixed = {}; const owners = new Map(items.map(o => [o.id, o]));
    // 固定障碍：桌面中央的牌、底池与说明，左下底牌，底部操作区，顶栏；两两之间留 3px 呼吸
    for (const el of [this.centerFx, ...this.centerFx.children]) { const r = this.domRect(el, 4); if (r) rects.push(r); }
    const hand = this.domRect(this.handRack, 2); if (hand) rects.push(hand);
    const action = this.domRect(this.actionDock, 2); if (action) rects.push(action);
    const dice = this.domRect(this.diceDock, 2); if (dice) rects.push(dice);
    const bar = this.domRect(document.querySelector('.topbar'), 1); if (bar) rects.push(bar);
    const faces = this.headObstacles(sc); rects.push(...faces);
    for (const el of this.betEls.values()) { const r = this.domRect(el, 2); if (r) rects.push(r); }
    // 自己的牌在左下底牌右边，底对齐；别人的牌一律靠近本人身体
    const me = items.find(o => o.id === st.you);
    if (me) { const hr = this.handRack.getBoundingClientRect(); const left = hr.width ? hr.right + Math.max(7, sc.W * .007) : 150; const top = hr.height ? hr.bottom - me.h - Math.max(4, sc.H * .015) : H - 55; fixed[me.id] = { x: Math.round(left), y: Math.round(top), w: me.w, h: me.h }; rects.push(fixed[me.id]); }
    const opp = items.filter(o => o.id !== st.you).sort((a, b) => { const A = sc.actors.get(a.id), B = sc.actors.get(b.id); return (B ? B.home.z : 0) - (A ? A.home.z : 0); });
    const maxZ = Math.max(...[...sc.actors.values()].map(a => a.home.z)); const FRONT_Z = maxZ - .55;
    for (const o of opp) {
      const a = sc.actors.get(o.id); if (!a) continue; const s = a.group.scale.y, hx = a.home.x, hz = a.home.z;
      const P = (x, y, z) => sc.projectPoint(x, y, z);
      const centerX = P(hx, 1.15 * s, hz + .35).x;
      const Lh = Math.min(P(hx - 1.12 * s, .88 * s, hz + .35).x, P(hx - 1.08 * s, .74 * s, hz + .6 * s).x), Rh = Math.max(P(hx + 1.12 * s, .88 * s, hz + .35).x, P(hx + 1.08 * s, .74 * s, hz + .6 * s).x);
      const bodyL = Math.min(Lh, Rh), bodyR = Math.max(Lh, Rh);
      const chin = P(hx, 1.28 * s, hz + .48).y, feet = Math.max(P(hx, 0, hz).y, P(hx, .03 * s, hz + .72 * s).y), chest = P(hx, .74 * s, hz + .42).y, belly = P(hx, .44 * s, hz + .38).y;
      const gap = 3, candidates = [];
      const add = (kind, x, y, cost) => candidates.push({ kind, x: Math.round(x), y: Math.round(y), w: o.w, h: o.h, cost });
      const faceRect = faces.find(f => f.seat === o.id), underFace = faceRect ? faceRect.y + faceRect.h + 3 : chin + 3;
      const front = hz >= FRONT_Z;
      // 最前排（非自己）：身体正下方；投影底部再留 2px，不歪到别人身上
      if (front) add('below', centerX - o.w / 2, feet + 2, 0);
      else {
        // 胸口下方/身体外侧：优先贴躯干下缘，再外侧左右，最后脚下
        add('chest', centerX - o.w / 2, feet - o.h - 1, 4);
        add('chestUnder', centerX - o.w / 2, underFace, 5); add('chestUnderL', centerX - o.w / 2 - 14, underFace, 6); add('chestUnderR', centerX - o.w / 2 + 16, underFace, 6);
        add('below', centerX - o.w / 2, feet + 2, 8);
        add('belowL', centerX - o.w + 6, feet + 2, 12);
        add('belowR', centerX - 6, feet + 2, 12);
      }
      const cy = chest - o.h / 2;
      add('leftChest', bodyL - o.w - gap, cy, front ? 15 : 10);
      add('rightChest', bodyR + gap, cy, front ? 15 : 10);
      add('leftLow', bodyL - o.w - gap, feet - o.h * .55, 14);
      add('rightLow', bodyR + gap, feet - o.h * .55, 14);
      add('leftHigh', bodyL - o.w - gap, chin - o.h * .4, 16);
      add('rightHigh', bodyR + gap, chin - o.h * .4, 16);
      add('belowSideL', bodyL - o.w * .45, feet + 2, 18); add('belowSideR', bodyR - o.w * .55, feet + 2, 18);
      // 略偏移的守位候选（只在前面被挡时用，仍紧贴本人）
      for (const [dx, dy, c] of [[0, -3, 22], [-6, 0, 24], [6, 0, 24], [0, 5, 26], [-10, 4, 28], [10, 4, 28], [0, 10, 30]]) add('nudge' + dx + ',' + dy, centerX - o.w / 2 + dx, feet + 2 + dy, front ? 22 + c : c + 20);
      // 身体外侧扫描：从自己的脸颊外沿向外找最近的无碰撞空位（侧排角色会被前排脑袋遮到，自动绕开）
      if (faceRect) for (const side of [-1, 1]) {
        const startX = side < 0 ? faceRect.x - o.w - gap : faceRect.x + faceRect.w + gap;
        const levels = [['Crown', faceRect.y + faceRect.h * .08], ['Crown2', faceRect.y + faceRect.h * .17], ['Top', faceRect.y + faceRect.h * .32], ['Mid', faceRect.y + faceRect.h * .47], ['Low', faceRect.y + faceRect.h * .62], ['Low2', faceRect.y + faceRect.h * .82], ['Foot', feet + 2]];
        for (const [lv, yy] of levels) { let xx = startX; for (let it = 0; it < 24; it++) { const k = { kind: 'outer' + (side < 0 ? 'L' : 'R') + lv, x: Math.round(xx), y: Math.round(yy), w: o.w, h: o.h }; if (xx >= 4 && xx + o.w <= W - 4 && yy >= 4 && yy + o.h <= H - 4) { k.cost = 17 + Math.hypot(xx + o.w / 2 - centerX, yy + o.h / 2 - chest) * .035; candidates.push(k); if (rects.every(r => !this.rectOverlap(k, r, 2))) break; } xx += side * 8; } }
      }
      o.cands = candidates.filter(k => k.x >= 4 && k.y >= 4 && k.x + k.w <= W - 4 && k.y + k.h <= H - 4);
    }
    const placed = []; const used = new Map();
    const fits = (o, k) => { if (!k) return false; for (const r of rects) if (this.rectOverlap(k, r, 2)) return false; for (const p of placed) if (this.rectOverlap(k, p, 3)) return false; return true; };
    // 回溯求总分最低的无碰撞排布
    let best = null; const assign = (idx, list, score) => {
      if (best && score >= best.score) return; if (idx >= opp.length) { best = { score, list: list.slice() }; return; }
      const o = opp[idx]; const opts = o.cands.filter(k => fits(o, k)).sort((a, b) => a.cost - b.cost); let tried = 0;
      for (const k of opts) { if (best && score + k.cost >= best.score) break; list.push(k); placed.push(k); used.set(o.id, k); assign(idx + 1, list, score + k.cost); used.delete(o.id); placed.pop(); list.pop(); if (++tried >= 7) break; }
    };
    assign(0, [], 0);
    if (best) for (let i = 0; i < opp.length; i++) { const o = opp[i], k = best.list[i]; if (k) fixed[o.id] = { x: k.x, y: k.y, w: k.w, h: k.h }; }
    else for (const o of opp) { const k = o.cands[0]; if (k) fixed[o.id] = { x: k.x, y: k.y, w: k.w, h: k.h }; }
    this.lastLabelSolved = !!best;
    return fixed;
  }
  layoutDom() {
    if (!this.scene) return; const sc = this.scene;
    if (this.screen === 'table') {
      for (const [id, el] of this.labelEls) { const p = sc.projectSeat(id); if (!p || !p.on) { el.style.visibility = 'hidden'; const ar0 = this.arrowEls.get(id); if (ar0) ar0.style.visibility = 'hidden'; continue; } const ar = this.arrowEls.get(id); if (ar) { ar.style.visibility = 'visible'; ar.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + (p.y - 2).toFixed(1) + 'px) translate(-50%,-100%)'; } }
      for (const [id, el] of this.betEls) { const p = sc.projectBet ? sc.projectBet(id) : null; if (!p || p.x < 0 || p.x > sc.W || p.y < 0 || p.y > sc.H) { el.style.visibility = 'hidden'; continue; } el.style.visibility = 'visible'; el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,16%)'; }
      if (this.labelEls.size) { const sol = this.solveNameplates(); this.lastLabelSolution = sol; for (const [id, el] of this.labelEls) { const r = sol[id]; if (!r) { el.style.visibility = 'hidden'; continue; } el.style.visibility = 'visible'; el.style.left = r.x + 'px'; el.style.top = r.y + 'px'; } }
      const c = sc.projectPoint(0, TABLE_Y + .012, .05); this.centerFx.style.left = c.x.toFixed(1) + 'px'; this.centerFx.style.top = c.y.toFixed(1) + 'px';
      if (this.bubbleNodes && this.bubbleNodes.size) for (const [b, el] of this.bubbleNodes) { const p = this.labelEls.get(b.seatId); const pp = sc.projectSeat(b.seatId); if (!pp) continue; const h = p ? p.offsetHeight : 26; el.style.transform = 'translate(' + pp.x.toFixed(1) + 'px,' + (pp.y - 3 - h).toFixed(1) + 'px) translate(-50%,-100%)'; const age = performance.now() - b.born; el.style.marginTop = (-.25 * Math.max(0, 1 - age / 260)).toFixed(2) + 'rem'; }
    }
  }  // ———————— 选人物 / 进门页 ————————
  changeLook(dir){if(this.state?.phase!=='lobby')return;let n=((this.uiLook+dir)%LOOKS.length+LOOKS.length)%LOOKS.length;const taken=(this.state?.seats||[]).filter(s=>!s.bot&&s.id!==this.state.you).map(s=>s.look);for(let tries=0;tries<LOOKS.length&&taken.includes(n);tries++)n=((n+dir)%LOOKS.length+LOOKS.length)%LOOKS.length;if(n===this.uiLook||taken.includes(n))return this.toast('八位角色都到齐啦');this.uiLook=n;localStorage.setItem('clubLook',String(n));if(this.state&&this.ws&&this.ws.readyState===1){if(this.front)this.front.swapDirection=dir;this.send({type:'look',look:n});}if(this.choosing)this.updatePick(dir);}
  buildPick(){this.screenPick.innerHTML='<div class="solo-top"><div class="brand-stamp solo-stamp"><span>掀盖</span></div><strong>掀盖俱乐部 <small>西式大厅</small></strong><div class="solo-join"><input id="inName" maxlength="12" placeholder="你的外号" aria-label="名字" autocomplete="off" value="'+String(this.myName).replace(/"/g,'&quot;')+'"><input id="inRoom" inputmode="numeric" maxlength="6" placeholder="六位房号（新开桌留空）" aria-label="房号" autocomplete="off"></div></div><button class="solo-arrow prev" data-look-step="-1" aria-label="上一位">‹</button><button class="solo-arrow next" data-look-step="1" aria-label="下一位">›</button><section class="solo-info"><span class="solo-count" id="soloCount"></span><h1 id="soloName"></h1><div class="solo-tag" id="soloTag"></div><p id="soloBlurb"></p><div class="solo-move"><i>招牌动作</i><b id="soloMove"></b></div></section><button class="solo-choose" id="btnCreate">就他了</button><button id="btnJoin" hidden></button><div id="joinStatus" hidden><span class="dot wait"></span><span id="joinStatusText"></span></div><div class="solo-dots" id="soloDots">'+LOOKS.map((_,i)=>'<i data-dot="'+i+'"></i>').join('')+'</div>';this.updatePick(0,true);const room=new URLSearchParams(location.search).get('room');if(room){const r=document.getElementById('inRoom');if(r)r.value=room.replace(/\D/g,'').slice(0,6)}}
  updatePick(dir=0){const l=LOOKS[this.uiLook];const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};set('soloName',l.name);set('soloTag',l.tag||'');set('soloBlurb',l.blurb||'');set('soloMove',l.move||'');set('soloCount','第 '+(this.uiLook+1)+' / '+LOOKS.length+' 位');const taken=this.choosing&&this.state?(this.state.seats||[]).find(x=>!x.bot&&x.id!==this.state.you&&x.look===this.uiLook):null;const choose=document.getElementById('btnCreate');if(choose){choose.disabled=!!taken;choose.textContent=!this.choosing?'进入大厅':taken?('已被'+(taken.bot?'电脑':taken.name)+'选了'):'就他了'}const solo=document.getElementById('screen-pick');if(solo)solo.classList.toggle('taken-look',!!taken);for(const d of $$('#soloDots i'))d.classList.toggle('on',+d.dataset.dot===this.uiLook);if(dir&&this.front&&!this.choosing)this.front.setPick(this.uiLook,dir);}
  pickName() { const v = ($('#inName')?.value || '').trim(); if (!v) { this.toast('先起个称呼，牌桌上好喊你', 'err'); return null; } if (/^电脑/.test(v)) { this.toast('“电脑”是给机器人留的名字', 'err'); return null; } if (v.length > 12) { this.toast('称呼最多十二个字', 'err'); return null; } return v; }
  setJoinBusy(busy, text) { const b1 = $('#btnCreate'), b2 = $('#btnJoin'); if (b1) b1.disabled = busy; if (b2) b2.disabled = busy; const t = $('#joinStatusText'); if (t && text) { t.textContent = text; const d = $('#joinStatus .dot'); if (d) d.className = 'dot ' + (busy ? 'wait' : 'off'); } }
  doCreate() {
    const name = this.pickName(); if (!name) return; this.myName = name; localStorage.setItem('clubName', name); localStorage.setItem('clubLook', String(this.uiLook)); this.tryStartMusic();
    if (IS_PREVIEW) { this.toast('预览模式：这是写死的假状态，按钮只做展示'); return; }
    this._chooseSynced=false; this.pendingChoose=true; this.pendingJoin = { name, look: this.uiLook, create: true }; this.setJoinBusy(true, '正在为您推开沙龙之门…'); this.send({ type: 'create', name, look: this.uiLook });
  }
  doJoin() {
    const name = this.pickName(); if (!name) return; const room = ($('#inRoom')?.value || '').trim(); if (!/^\d{6}$/.test(room)) { this.toast('房号是六位数字', 'err'); return; } this.myName = name; localStorage.setItem('clubName', name); localStorage.setItem('clubLook', String(this.uiLook)); this.tryStartMusic();
    if (IS_PREVIEW) { this.toast('预览模式：这是写死的假状态，按钮只做展示'); return; }
    this._chooseSynced=false; this.pendingChoose=true; this.pendingJoin = { name, look: this.uiLook, room }; this.setJoinBusy(true, '正在敲 ' + room + ' 的门…'); this.send({ type: 'join', room, name, look: this.uiLook });
  }
  // ———————— 联网 ————————
  send(obj) { if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(obj)); return true; } this.toast('正在重连牌桌，稍等一下再试', 'err'); return false; }
  sendAction(action, extra = {}) {
    if (IS_PREVIEW) { this.previewAction(action, extra); return; }
    if (!this.state) return; if (!this.send({ type: 'action', action, step: this.state.step, ...extra })) return;
    if (action === 'raise' || action === 'bid' || action === 'kai' || action === 'allin') this.closeRaise();
  }
  previewAction(action, extra) { const label = { fold: '弃牌', check: '过', call: '跟注', raise: '加注', allin: '全下', bid: '叫价', kai: '开', pi: '劈', fanpi: '反劈', surrender: '投降', borrow: '借款', show: '亮牌', muck: '藏牌', reveal: '亮给大家看' }[action] || action; this.closeRaise(); this.toast('预览模式：点了「' + label + '」，真打时由服务器裁定'); }
  async initLive() {
    this.updatePick(false); this.updateSoundBtn(); this.connect();
  }
  connect() {
    if (this.intentionalClose) return; if (this.ws && (this.ws.readyState === 0 || this.ws.readyState === 1)) return;
    let url; try { url = new URL('socket', location.href); url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; } catch (e) { url = new URL((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + (location.pathname.replace(/[^/]*$/, '')) + 'socket'); }
    let ws; try { ws = new WebSocket(url.href); } catch (e) { this.scheduleReconnect(); return; }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return; this.retry = 0; this.wsOpen = true; this.hideConnError();
      const room = sessionStorage.getItem('clubRoom'); const canResume = room && !this.pendingJoin && (this.needsReconnect || !this.state);
      if (canResume) { const name = localStorage.getItem('clubName') || this.myName || '掀盖玩家'; const look = +(localStorage.getItem('clubLook') || 0); this.autoTrying = true; this.needsReconnect = false; this.pendingJoin = { name, look, room, auto: true }; this.send({ type: 'join', room, name, look }); this.updateJoinStatus('正在回到原来的座位…', 'wait'); }
      else this.updateJoinStatus('牌桌服务已连上，开门或入座吧', '');
    };
    ws.onmessage = ev => { if (this.ws !== ws) return; let m; try { m = JSON.parse(ev.data); } catch (e) { return; } this.onMessage(m); };
    ws.onclose = ev => {
      if (this.ws !== ws) return; this.ws = null; this.wsOpen = false; const hadPending = !!this.pendingJoin; this.pendingJoin = null;
      if (hadPending) this.setJoinBusy(false, '连接断开了，正在重新连牌桌…');
      if (this.state) this.needsReconnect = true; this.updateJoinStatus('连接断开，正在重连…', 'off');
      if (!this.intentionalClose && ev && ev.code !== 4001) this.scheduleReconnect();
    };
    ws.onerror = () => { if (this.ws === ws) { try { ws.close(); } catch (e) {} } };
  }
  scheduleReconnect() { clearTimeout(this.reconnectTimer); this.reconnectTimer = setTimeout(() => { this.updateJoinStatus('牌桌服务还没响应，继续重试…', 'off'); this.connect(); }, Math.min(4000, 900 + this.retry++ * 500)); }
  updateJoinStatus(text, cls) { const t = $('#joinStatusText'), d = $('#joinStatus .dot'); if (t) t.textContent = text; if (d) d.className = 'dot ' + (cls || ''); }
  hideConnError() { if (this.autoTrying) { this.autoTrying = false; if (!this.state) { this.pendingJoin = null; this.updateJoinStatus('牌桌服务已连上，开门或入座吧', ''); } } }
  onMessage(m) {
    if (!m || typeof m !== 'object') return;
    if (m.type === 'state') {
      const resumed = !!(this.pendingJoin && this.pendingJoin.auto);
      if (this.pendingJoin && m.room) { sessionStorage.setItem('clubRoom', m.room); if (m.you != null && this.pendingJoin.look != null) { const me = m.seats && m.seats.find(s => s.id === m.you); if (me && me.look != null) localStorage.setItem('clubLook', String(me.look)); } }
      this.pendingJoin = null; this.autoTrying = false; this.needsReconnect = false; this.setJoinBusy(false, '已连上牌桌'); this.updateJoinStatus('已连上牌桌', '');
      if (this.pendingChoose && m.phase === 'lobby') {
        this.choosing = true;
        this.pendingChoose = false;
        $('#screen-pick strong small').textContent = '房间 ' + m.room;
      }
      if (m.phase !== 'lobby') {
        this.choosing = this.pendingChoose = false;
        this.app.classList.remove('choosing');
      }
      this.applyState(m, { events: Array.isArray(m.events) ? m.events : [], resumed });
    } else if (m.type === 'roster') { this.roomRoster = Array.isArray(m.seats) ? m.seats : []; this.updatePick(0);
    } else if (m.type === 'error') {
      const wasAuto = !!(this.pendingJoin && this.pendingJoin.auto); this.pendingJoin = null; if (!this.state && this.pendingChoose) { this.pendingChoose=false; this.app.classList.add('prejoin'); this.app.classList.remove('choosing'); } this.setJoinBusy(false, m.text || '没成功，再试一次');
      if (wasAuto && (m.code === 'NO_ROOM' || m.code === 'ROOM_FULL')) sessionStorage.removeItem('clubRoom');
      this.toast(m.text || '这个动作没成功', 'err');
    } else if (m.type === 'pong') { /* 心跳 */ }
  }
  applyState(raw, opts = {}) {
    if (this.introPending) { const old = this.introPending; this.introPending = { raw, opts: { ...opts, events: [...(old.opts.events || []), ...(opts.events || [])] } }; this.state = raw; this.clockOffset = raw.now ? raw.now - Date.now() : 0; return; }
    const prev = this.state, fromLobby = !!(prev && prev.room === raw.room && prev.phase === 'lobby' && raw.phase !== 'lobby' && !opts.screen);
    if (fromLobby && this.front && this.scene && !IS_PREVIEW) {
      this.introPending = { raw, opts: { ...opts, events: (opts.events || []).slice() } }; this.state = raw; this.clockOffset = raw.now ? raw.now - Date.now() : 0; this.raiseOpen = false;
      this.app.classList.add('intro-playing'); this.screen = 'table'; this.app.dataset.screen = 'table'; this.front.show(); this.front.beginSeating(raw.seats || [], () => this.finishIntro()); return;
    }
    this.applyStateNow(raw, opts);
  }
  finishIntro() {
    if (!this.introPending) return; const p = this.introPending; this.introPending = null; this.app.classList.remove('intro-playing'); if (this.front) this.front.hide(); this.applyStateNow(p.raw, p.opts);
  }
  applyStateNow(raw, opts = {}) {
    const previousState = this.state;
    const backFromTable = !!(previousState && previousState.room === raw.room && previousState.phase === 'result' && raw.phase === 'lobby');
    this.currentResumed = !!opts.resumed || backFromTable;
    this.state = raw; this.clockOffset = raw.now ? raw.now - Date.now() : 0; if (this.raiseOpen && !raw.previewOpenRaise) this.closeRaise();
    if (opts.events && opts.events.length) { (this.eventLog ||= []).push(...opts.events.map(e => ({ ...e, gotAt: Date.now() }))); }
    if (this.scene) { try { this.scene.setState(raw, { instantClimb: !!opts.instantClimb }); } catch (e) { console.error(e); } }
    if (raw.phase === 'lobby' && raw.you != null) { const mine = raw.seats.find(s => s.id === raw.you); if (mine) { this.uiLook = mine.look; localStorage.setItem('clubLook',String(mine.look)); } }
    let screen = opts.screen || (raw.phase === 'lobby' ? (this.choosing ? 'pick' : 'lobby') : raw.phase === 'result' ? 'result' : 'table');
    if (this.screen === 'pick') { this.billPeek = false; }
    if (this.raiseOpen && opts.forceNoRaise) this.closeRaise();
    const events = opts.events || [];
    this.playEventSounds(events, raw);
    if (raw.phase !== 'result') this.screenResult.classList.remove('farewell');
    else if (events.some(e => e.type === 'eliminate')) {
      this.screenResult.classList.add('farewell');
      clearTimeout(this.farewellTimer);
      this.farewellTimer = setTimeout(() => this.screenResult.classList.remove('farewell'), 2850);
    }
    if (this.choosing && raw.phase === 'lobby') { this.app.classList.remove('prejoin'); this.app.classList.add('choosing'); }
    this.setScreen(screen); this.syncAll();
    if (this.scene) {
      if (events.length) this.scene.playEvents(events);
      const handKey = raw.handNo != null ? raw.handNo : 'x'; const list = raw.mothSeats ? raw.mothSeats.slice() : (raw.phase === 'result' ? (raw.seats || []).filter(s => s.chips === 0 && s.inHand !== false).map(s => s.id) : []);
      for (const id of list) { const key = handKey + ':' + id; if (this.mothShown.has(key)) continue; this.mothShown.add(key); const a = this.scene.actors.get(id); if (a) this.scene.triggerFx(a, 'moth', 1.72, { delay: .32 }); }
      if (this.scene.syncEliminated) this.scene.syncEliminated(raw);
    }
    this.updateElimNotice();
    if (raw.previewOpenRaise) { this.openRaise(); }
    this.updateClock();
  }
  // ———————— 声音：拉斯维加斯酒廊曲目；大厅/选人一组、牌桌一组，各组顺序轮播、一轮后洗牌 ————————
  musicGroupForScreen() { return this.screen === 'pick' || this.screen === 'lobby' ? 'lobby' : 'table'; }
  nextMusicTrack(group) {
    const lists = this.musicGroups || (this.musicGroups = { lobby: ['cl-bossa-novocaine', 'cl-circles-round-the-sun', 'cl-be-cool', 'cl-been-here-before'], table: ['cl-a-short-february', 'cl-casino-blue', 'cl-que-chilero', 'cl-mint-preserves', 'cl-desert-wind', 'cl-latin-groove', 'cl-guitarista', 'cl-round-the-clock'] });
    const states = this.musicStates || (this.musicStates = {}); const list = lists[group]; let state = states[group];
    if (!state) state = states[group] = { order: list.slice(), idx: -1, rounds: 0 };
    if (state.idx + 1 >= list.length) { const played = state.order; const next = list.slice(); for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; } if (next.length > 1 && next[0] === played[played.length - 1]) { const j = 1 + Math.floor(Math.random() * (next.length - 1)); [next[0], next[j]] = [next[j], next[0]]; } state.order = next; state.idx = 0; state.rounds++; } else state.idx++;
    return state.order[state.idx];
  }
  audioFailed(err, label) {
    console.warn('[音频] ' + label + '播放失败：' + ((err && err.name) || 'Error') + ((err && err.message) ? '：' + err.message : ''));
    if (err && err.name === 'NotAllowedError' && !this.audioGestureRetried) this.audioNeedsGesture = true;
  }
  playMusicAudio() {
    if (!this.audio || !this.musicOn || document.hidden) return;
    try {
      const pending = this.audio.play();
      if (pending && typeof pending.catch === 'function') pending.catch(err => this.audioFailed(err, '背景音乐'));
    } catch (err) { this.audioFailed(err, '背景音乐'); }
  }
  retryAudioOnButton(e) {
    if (!this.audioNeedsGesture || !e.target || !e.target.closest || !e.target.closest('button,[role="button"]')) return;
    this.audioNeedsGesture = false; this.audioGestureRetried = true;
    this.playMusicAudio();
  }
  musicPlay(name) { this.audio.src = './audio/' + name + '.mp3'; this.playMusicAudio(); }
  tryStartMusic() {
    if (!this.musicOn || IS_PREVIEW) return;
    if (!this.audio) { this.audio = new Audio(); this.audio.preload = 'auto'; this.audio.volume = .09; this.audio.addEventListener('ended', () => { if (!this.musicOn || document.hidden) return; const group = this.musicGroupForScreen(); this.audioGroup = group; this.musicPlay(this.nextMusicTrack(group)); }); this.musicWatch = setInterval(() => { if (!this.audio || !this.musicOn || document.hidden) return; const group = this.musicGroupForScreen(); if (group !== this.audioGroup) { this.audioGroup = group; this.musicPlay(this.nextMusicTrack(group)); } }, 250); }
    const group = this.musicGroupForScreen(); if (!this.audio.getAttribute('src') || group !== this.audioGroup) { this.audioGroup = group; this.audio.src = './audio/' + this.nextMusicTrack(group) + '.mp3'; }
    this.playMusicAudio();
  }
  toggleMusic() { this.musicOn = !this.musicOn; localStorage.setItem('clubMusic', this.musicOn ? 'on' : 'off'); if (this.musicOn) this.tryStartMusic(); else if (this.audio) this.audio.pause(); this.updateSoundBtn(); }
  // ———————— 牌桌音效：五段真实录音（Kenney Casino Audio，CC0），独立于音乐开关 ————————
  playSfx(kind) {
    if (!this.sfxOn || IS_PREVIEW || document.hidden) return;
    const files = { deal: 'sfx/deal.ogg', chips: 'sfx/chips.ogg', diceShake: 'sfx/dice-shake.ogg', diceOpen: 'sfx/dice-open.ogg', lid: 'sfx/lid.ogg' };
    const vol = { deal: .52, chips: .48, diceShake: .52, diceOpen: .5, lid: .46 }; const gap = { deal: 140, chips: 90, diceShake: 400, diceOpen: 300, lid: 180 }; const now = performance.now(); if (this.sfxLast[kind] && now - this.sfxLast[kind] < gap[kind]) return; this.sfxLast[kind] = now;
    try { const pool = this.sfx[kind] || (this.sfx[kind] = []); let au = pool.find(x => x.paused || x.ended); if (!au) { if (pool.length >= 3) au = pool[pool.length - 1]; else { au = new Audio('./audio/' + files[kind]); au.preload = 'auto'; pool.push(au); } } au.volume = vol[kind]; au.currentTime = 0; const pending = au.play(); if (pending && typeof pending.catch === 'function') pending.catch(err => this.audioFailed(err, '音效')); } catch (err) { this.audioFailed(err, '音效'); }
  }
  playEventSounds(events, raw) {
    if (!events || !events.length || IS_PREVIEW) return; const types = new Set(events.map(e => e && e.type));
    if (types.has('deal')) this.playSfx('deal');
    if (types.has('shake')) this.playSfx('diceShake');
    if (types.has('reveal') && raw && raw.game === 'dice') this.playSfx('diceOpen');
    const chipEvent = events.some(e => e && ((e.type === 'bet' && e.kind !== 'check' && e.kind !== 'knock') || e.type === 'win'));
    if (chipEvent) this.playSfx('chips');
    if (types.has('win')) this.playSfx('lid');
    if (types.has('eliminate')) this.playSfx('lid');
  }
  toggleSfx() { this.sfxOn = !this.sfxOn; localStorage.setItem('clubSfx', this.sfxOn ? 'on' : 'off'); if (!this.sfxOn) { for (const pool of Object.values(this.sfx)) for (const au of pool) { try { au.pause(); } catch (e) {} } } this.updateSoundBtn(); if (IS_PREVIEW || !this.sfxOn) return; this.playSfx('chips'); }
  updateSoundBtn() { if (this.btnSound) { this.btnSound.textContent = this.musicOn ? '音乐开' : '音乐关'; this.btnSound.classList.toggle('off', !this.musicOn); this.btnSound.classList.toggle('on', this.musicOn); } if (this.btnSfx) { this.btnSfx.textContent = this.sfxOn ? '音效' : '静音'; this.btnSfx.title = this.sfxOn ? '牌桌音效开（点击静音）' : '牌桌音效已静音'; this.btnSfx.classList.toggle('off', !this.sfxOn); this.btnSfx.classList.toggle('on', this.sfxOn); } }
  // ———————— 大厅 ————————
  ensureGreetAudio() { if (IS_PREVIEW || !this.sfxOn) return null; try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; if (!this.audioCtx) this.audioCtx = new AC(); if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {}); return this.audioCtx; } catch (e) { return null; } }
  playGreet() {
    const ctx = this.ensureGreetAudio(); if (!ctx || document.hidden) return; try { const now = ctx.currentTime; [660, 880].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, now + i * .085); g.gain.exponentialRampToValueAtTime(.036, now + i * .085 + .014); g.gain.exponentialRampToValueAtTime(.0001, now + i * .085 + .2); o.connect(g); g.connect(ctx.destination); o.start(now + i * .085); o.stop(now + i * .085 + .21); }); } catch (e) {}
  }
  setLobbySafeArea() {
    if (!this.front || !this.screenLobby) return; const bar = this.screenLobby.querySelector('.lobby-bar'), deck = this.screenLobby.querySelector('.lobby-deck'); if (!bar || !deck) return; const br = bar.getBoundingClientRect(), dr = deck.getBoundingClientRect(); const extraTop = innerHeight < 500 ? 27 : 8; this.front.setSafeArea(Math.max(0, Math.round(br.bottom + extraTop)), Math.max(0, Math.round(innerHeight - dr.top + 1)));
  }
  layoutLobbyLabels() {
    if (!this.front || !this.screenLobby) return;
    const pos = this.front.projectLobby();
    const crowded = innerWidth < 600 && this.state.seats.length >= 4;
    const labels = [...this.screenLobby.querySelectorAll('[data-lobby-label]')];
    // Keep touch targets in seat order even while a departing bot pulls the camera back.
    const slotX = el => this.front.actors.get(+el.dataset.lobbyLabel)?.qx ?? 0;
    if (crowded) labels.sort((a,b) => slotX(a) - slotX(b));
    labels.forEach((el,i) => {
      const p = pos[el.dataset.lobbyLabel];
      if (!p) { el.style.display = 'none'; return; }
      el.style.display = 'inline-flex';
      const column = (i+.5)*innerWidth/labels.length;
      const x = Math.round(clamp(crowded ? column : p.x, 28, innerWidth-28));
      const y = Math.round(p.y - (crowded && i%2 ? 57 : 0));
      el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
      el.classList.toggle('greet', !crowded && p.greet);
    });
  }
  addLobbyLog(text, kind = '') { this.lobbyLog.push({ text, kind, at: Date.now() }); if (this.lobbyLog.length > 24) this.lobbyLog.shift(); }
  renderLobby() {
    const st = this.state, g = GAME[st.game] || GAME.holdem, isHost = st.you === st.host, n = st.seats.length;
    if (this.lobbySeenRoom !== st.room) { this.lobbySeenRoom = st.room; this.lobbyLog = []; this.lobbyFresh = true; this.lobbyFirstChat = true; this.lobbyChatSeen = new Set(); }
    let report = { added: [], removed: [] };
    if (this.front && st.seats) {
      report = this.front.syncLobby(st.seats, { initial: this.lobbyFresh, you: st.you, instantAll: IS_PREVIEW || !!this.currentResumed, quiet: false });
      if (report.added && report.added.length) { for (const a of report.added) this.addLobbyLog(a.name + ' 来了', 'join'); if (!this.currentResumed) this.playGreet(); }
      if (report.removed && report.removed.length) for (const a of report.removed) this.addLobbyLog(a.name + ' 走了', 'leave');
    }
    for (const c of (st.chat || [])) { if (!this.lobbyChatSeen.has(c.id)) { this.lobbyChatSeen.add(c.id); if (!this.lobbyFirstChat) this.addLobbyLog((c.name || '牌友') + '：' + c.text, 'chat'); } } this.lobbyFirstChat = false;
    this.lobbyFresh = false;
    const games = Object.keys(GAME).map(k => { const gg = GAME[k]; return '<button class="game-card ' + (k === st.game ? 'on' : '') + '" data-lobby="game" data-game="' + k + '" ' + (isHost ? '' : 'disabled') + ' aria-label="选' + gg.name + '"><span class="g-ico" style="--gc:' + gg.color + '">' + iconGame(k) + '</span><span class="g-txt"><span class="g-name">' + gg.name + '</span><span class="g-sub">' + gg.sub + '</span></span><span class="g-pick">好</span></button>'; }).join('');
    const antes = g.antes.map(v => '<button class="ante-chip ' + (st.ante === v ? 'on' : '') + '" data-lobby="ante" data-ante="' + v + '" ' + (isHost ? '' : 'disabled') + '>' + v + '</button>').join('');
    const borrowBtn = '';
    let controls;
    if (isHost) {
      const canStart = n >= 2;
      controls = '<div class="lc-games" role="group" aria-label="玩法"><span class="lc-label">玩什么</span>' + games + '</div>' +
        '<div class="lc-lower"><div class="ante-row"><span class="ar-label">底注</span>' + antes + '</div><div class="lobby-actions">' + borrowBtn + '<button class="btn yellow" data-lobby="addBot" ' + (n >= 8 ? 'disabled' : '') + '>＋ 添台电脑</button><button class="btn red big" data-lobby="start" ' + (canStart ? '' : 'disabled') + '>' + (n < 2 ? '还差一位牌友' : '开局！') + '</button></div></div>';
    } else {
      const host = st.seats.find(s => s.id === st.host);
      controls = '<div class="lobby-wait-card"><div class="lw-face">' + (isHost ? '你' : '等') + '</div><div><h2>等房主开局</h2><p>' + esc(host ? host.name : '房主') + ' 正在点兵点将，先在大厅歇歇脚。玩法 <b>' + g.name + '</b>，底注 <b>' + (st.ante || g.ante) + '</b>。</p></div>' + borrowBtn + '</div>';
    }
    const lines = this.lobbyLog.slice(-5); const feedHTML = lines.length ? lines.map(x => '<div class="feed-line ' + x.kind + '">' + esc(x.text) + '</div>').join('') : '<div class="feed-line warm">大厅刚开门，等第一位牌友进门。</div>';
    const labels = st.seats.map(s => {
      if (isHost && s.bot) return '<button class="bot-kick" data-lobby-label="' + s.id +
        '" data-lobby="removeBot" data-seat="' + s.id + '"><span>' + esc(s.name) + '</span>请走</button>';
      const badge = s.id === st.host ? '房主' : s.id === st.you ? '你' : s.bot ? '' : '客人';
      return '<div class="lobby-name ' + (s.id === st.you ? 'me' : '') + '" data-lobby-label="' + s.id +
        '">' + (badge ? '<span class="ln-badge">' + badge + '</span>' : '') +
        '<b>' + esc(s.name) + '</b><i class="ln-hi">嗨～</i></div>';
    }).join('');
    const picker = '<div class="room-picker"><button data-look-step="-1" aria-label="上一位">‹</button><b>换角色 · ' +
      esc(LOOKS[this.uiLook].name) + '</b><button data-look-step="1" aria-label="下一位">›</button></div>';
    this.screenLobby.innerHTML = picker + '<div id="lobbyLabels">' + labels + '</div>' +
      '<header class="lobby-bar"><div class="lb-brand"><span class="lb-stamp">掀盖</span><div><strong>掀盖俱乐部</strong><small>赌场大厅 · 先唠两句，再上桌</small></div></div>' +
      '<div class="lb-facts"><span class="fact room">房号 <b>' + esc(st.room) + '</b></span><span class="fact count">已到 <b>' + n + '</b> / 8</span><span class="fact game">' + g.name + ' · 底注 ' + (st.ante || g.ante) + '</span></div>' +
      '<div class="lb-tools"><button class="tbtn ' + (this.musicOn ? 'on' : 'off') + '" data-lobby="sound">' + (this.musicOn ? '音乐开' : '音乐关') + '</button><button class="tbtn" data-lobby="rules">规则</button><button class="tbtn" data-lobby="copy">请柬</button><button class="tbtn leave" data-lobby="leave">离席</button></div></header>' +
      '<div class="lobby-middle"></div>' +
      '<footer class="lobby-deck panel"><section class="lobby-controls">' + controls + '</section><aside class="lobby-feed"><div class="feed-title"><span>大厅闲聊</span><small>谁来了，谁走了</small></div><div class="feed-lines" id="lobbyFeed">' + feedHTML + '</div></aside></footer>';
    this.lobbyBubbles = null; this.setLobbySafeArea(); this.layoutLobbyLabels();
  }
  // ———————— 结账 / 账单 ————————
  renderResult() {
    const st = this.state, g = GAME[st.game] || GAME.holdem, peek = !!this.billPeek; const ids = new Set((st.result?.wins || []).map(w => w.seat));
    const ranks = (st.rankings && st.rankings.length ? st.rankings.slice() : st.seats.map(s => ({ seat: s.id, name: s.name, chips: s.chips, out: !!s.out }))).sort((a, b) => (a.place || 99) - (b.place || 99));
    const rows = ranks.map((r, i) => { const seat = st.seats.find(s => s.id === r.seat) || { look: 0, bot: false }; return '<div class="rc-row ' + (r.seat === st.you ? 'me ' : '') + (ids.has(r.seat) ? 'win ' : '') + (r.out ? 'out ' : '') + '"><span class="rc-rank">' + (r.place || i + 1) + '</span><span class="rc-who">' + avatarHTML(seat.look, r.name) + '<span>' + esc(r.name) + (r.seat === st.you ? '（你）' : '') + '</span>' + (st.game === 'holdem' && seat.cards && seat.cards.length === 2 && seat.revealed ? '<span class="rc-mini-cards">' + seat.cards.map(miniCardHTML).join('') + '</span>' : '') + '</span><span class="rc-num">' + r.chips + '</span><span class="rc-status' + (r.out ? ' gone' : '') + '">' + ((st.matchOver && r.seat === st.champion) ? '冠军' : r.out ? '出局' : '在桌') + '</span></div>'; }).join('');
    const wins = st.result?.wins || []; const winHTML = wins.length ? wins.map(w => { const seat = st.seats.find(s => s.id === w.seat) || { name: '？', look: 0 }; return '<div class="win-line">' + avatarHTML(seat.look, seat.name, 'w-ava') + '<span class="w-txt">' + esc(seat.name) + '<small>' + (st.game === 'dice' ? (st.result?.reason === 'surrender' ? '对方投降 · 不用数骰' : ('开骰 · 全桌数出 ' + (st.result?.count ?? '—') + ' 个')) : (w.hand ? esc(w.hand) : '这一把归他')) + '</small></span><span class="w-amt">' + w.amount + '</span></div>'; }).join('') : '<div class="rc-wait">这一把还在进行，等牌局落定再开奖。</div>';
    const shownSeats = st.game === 'holdem' ? st.seats.filter(s => s.cards && s.cards.length === 2 && s.revealed) : (st.game === 'forehead' ? st.seats.filter(s => s.cards && s.cards.length >= 1) : []);
    const sdHTML = ((st.game === 'holdem' || st.game === 'forehead') && !peek) ? '<div class="rc-showdown"><div class="rs-title">' + (st.game === 'holdem' ? '本把亮牌 <small>赢家自动亮 · 其余人自动盖，也可以自己再翻开</small>' : '额头上揭下来的牌 <small>一把结束，全都公开</small>') + '</div>' + (shownSeats.length ? shownSeats.map(s => '<div class="rs-line"><span class="rs-name">' + esc(s.name) + (s.folded ? '（已弃）' : '') + '</span><span class="rs-cards">' + s.cards.map(miniCardHTML).join('') + '</span></div>').join('') : '<div class="rs-none">' + (st.game === 'holdem' ? '都盖着，牌面先留在各自心里' : '等牌局落定') + '</div>') + '</div>' : '';
    const resultSub = { showdown: '摊牌 · 亮出底牌比大小', fold: '其余人弃牌 · 直接收下底池', kai: '开！全桌数骰子', pi: '被劈 · 双倍结算', fanpi: '反劈 · 四倍结算', surrender: '投降 · 赔一半', allin: '全下 · 发完剩余公共牌' }[st.result?.reason] || '牌桌结算';
    let acts = '';
    const sa = st.actions || []; const revealBtn = (st.game === 'holdem' && !peek && sa.includes('reveal') && !st.matchOver) ? '<button class="btn teal big" data-res="reveal">亮给大家看</button>' : '';
    if (peek) acts = '<button class="btn gold big" data-res="closeBill">收起账单，回牌桌</button>';
    else if (st.matchOver) {
      if (st.you === st.host) acts += '<button class="btn gold big" data-res="next">再来一场 · 全员重置 2000</button>';
      else acts += '<div class="rc-wait">本场冠军已经诞生。等房主点「再来一场」。</div>';
    } else if (st.you === st.host) {
      acts += revealBtn;
      if (st.seats.find(s => s.id === st.you)?.out) acts += '<div class="rc-wait">你已出局，等这一场结束。仍可继续点「下一把」陪大家打完。</div>';
      acts += '<button class="btn gold big" data-res="next">' + (st.game === 'dice' ? '下一把，接着摇' : st.game === 'forehead' ? '下一把，接着贴' : '下一把，接着发') + '</button>';
      acts += '<div class="rc-switch"><span>换个玩法回大厅：</span>' + Object.keys(GAME).map(k => '<button class="sw-game ' + (k === st.game ? 'on' : '') + '" data-res="game" data-game="' + k + '" ' + (k === st.game ? 'disabled' : '') + '>' + GAME[k].short + '</button>').join('') + '</div>';
    } else { acts += revealBtn; const me = st.seats.find(s => s.id === st.you); acts += me?.out ? '<div class="rc-wait">你已出局，等这一场结束。可以继续看牌、聊天和发表情。</div>' : '<div class="rc-wait">等房主点「下一把」。可以先把筹码榜看明白。</div>'; }
    const stamp = peek ? '滚动账单' : st.matchOver ? '本场冠军' : '掀盖结账';
    this.screenResult.classList.toggle('peek', peek);
    this.screenResult.innerHTML = '<div class="receipt"><div class="rc-stamp">' + stamp + '</div><div class="rc-left"><div class="rc-brand"><h2><small>掀盖俱乐部 · 今晚加场搞笑营业</small>' + (peek ? '本桌账单（这一把还没结）' : '今晚筹码榜') + '</h2><div class="rc-meta">房间 <b>' + esc(st.room) + '</b> · ' + g.name + '<br>底注 <b>' + (st.ante || g.ante) + '</b>' + (st.handNo ? ' · 第 <b>' + st.handNo + '</b> 把' : '') + '<br>' + (peek ? '按眼下筹码减欠款试算' : '只按筹码排名 · 同把出局按本把起始筹码排') + '</div></div><div class="rc-cols"><span>名次</span><span>牌友</span><span>筹码</span><span>状态</span></div><div class="rc-list">' + rows + '</div><div class="rc-foot"><span>只算虚拟筹码 · 不兑换任何东西</span><span>输光即出局 · 没有借款</span></div></div><div class="rc-right"><h3>' + (peek ? '眼下战况' : (st.matchOver ? '本场冠军' : (wins.length > 1 ? '这把平分秋色' : '这把赢家'))) + '</h3><div class="rc-winner">' + winHTML + '</div>' + sdHTML + (peek ? '' : '<div class="rc-hand">结算：<b>' + resultSub + '</b>。' + (st.game === 'dice' ? '叫价 ' + (st.result?.bidCount || '—') + ' 个 ' + (st.result?.bidFace || '—') + '，全桌实际有 ' + (st.result?.count ?? '—') + ' 个。' : '筹码已按服务器结果入账，动作只是好看。') + '</div>') + '<div class="rc-actions">' + acts + '</div></div></div>';
  }
  // ———————— 规则图解（不弹窗，侧边抽屉） ————————
  renderRules() {
    const tab = this.rulesTab; const body = RULES[tab] || RULES.holdem;
    this.rulesPanel.innerHTML = '<div class="rp-head"><h3>掀盖规则图解</h3><button class="x-btn" data-close-rules title="收起规则">×</button></div><div class="rules-tabs">' + ['holdem', 'dice', 'forehead'].map(k => '<button class="rule-tab ' + (k === tab ? 'on' : '') + '" data-ruletab="' + k + '">' + GAME[k].name + '</button>').join('') + '</div><div class="rules-body">' + body + '</div>';
  }
  openRules(tab) { this.rulesTab = tab || (this.state && this.state.game) || 'holdem'; this.rulesOpen = true; this.chatOpen = false; this.chatPanel.classList.remove('open'); this.renderRules(); this.rulesPanel.classList.add('open'); }
  renderChat() {
    this.chatPanel.innerHTML = '<div class="chat-head"><h3>桌上闲聊 · 快捷话</h3><button class="x-btn" data-close-chat title="收起聊天">×</button></div><div class="quick-grid">' + QUICK.map((q, i) => '<button class="quick-phrase" data-chat-quick="' + i + '">' + q + '</button>').join('') + '</div><div class="chat-say"><input id="chatInput" maxlength="60" placeholder="自己写一句…" autocomplete="off" data-enter="chat"><button class="btn gold" data-send-chat>发送</button></div>';
  }
  openChat() { this.chatOpen = !this.chatOpen; this.rulesOpen = false; this.rulesPanel.classList.remove('open'); if (this.chatOpen) { this.renderChat(); this.chatPanel.classList.add('open'); const inp = $('#chatInput'); if (inp) setTimeout(() => inp.focus(), 30); } else this.chatPanel.classList.remove('open'); }
  sendChat(text) { const t = String(text || '').trim().slice(0, 60); if (!t) return; if (IS_PREVIEW) { this.toast('预览模式：这句话先留在你嘴边'); return; } if (this.send({ type: 'chat', text: t })) { const inp = $('#chatInput'); if (inp) inp.value = ''; } }
  // ———————— 点按、输入 ————————
  onInput(e) {
    const el = e.target; if (el.id === 'rpRange') { this.raiseAmount = Math.round(+el.value); this.updateRaiseDisplay(); }
    else if (el.id === 'inRoom') { const v = el.value.replace(/\D/g, '').slice(0, 6); if (v !== el.value) el.value = v; }
  }
  // ———————— 牌桌 HUD ————————
  syncAll() {
    const st = this.state; if (!st) return;
    if (this.screen === 'pick' && this.choosing && st.phase === 'lobby') { this.front?.syncLobby(st.seats, { initial: !this._chooseSynced, you: st.you, choosing: true }); this._chooseSynced = true; this.updatePick(0); return; }
    if (this.screen === 'lobby') { this.labelEls.clear(); this.arrowEls.clear(); this.betEls.clear(); this.seatLabels.innerHTML = ''; this.betLabels.innerHTML = ''; this.renderLobby(); return; }
    if (this.screen === 'result') { this.labelEls.clear(); this.arrowEls.clear(); this.betEls.clear(); this.seatLabels.innerHTML = ''; this.betLabels.innerHTML = ''; this.renderResult(); return; }
    if (this.screen === 'table') { this.gameChip.textContent = GAME[st.game].name; this.roomChip.innerHTML = '房间 <b>' + esc(st.room || '------') + '</b>'; this.updateSoundBtn(); this.renderSeatLabels(); this.renderBetLabels(); this.renderCenterFx(); this.renderHandRack(); this.renderActions(); this.applyDrawers(); if (this.raiseOpen) this.renderRaisePanel(); else { this.raisePanel.classList.remove('open'); this.raisePanel.innerHTML = ''; } }
  }
  applyDrawers() { this.rulesPanel.classList.toggle('open', this.rulesOpen && this.screen === 'table'); this.chatPanel.classList.toggle('open', this.chatOpen && this.screen === 'table'); }
  renderSeatLabels() {
    const st = this.state; if (!st) return; this.labelEls.clear(); this.arrowEls.clear(); this.seatLabels.innerHTML = '';
    for (const seat of st.seats) {
      if (!this.scene || !this.scene.actors.get(seat.id) || seat.out) continue;
      const isTurn = (st.phase === 'play' || st.phase === 'reveal') && st.turn === seat.id;
      if (seat.id !== st.you) { const arrow = document.createElement('div'); arrow.className = 'seat-arrow' + (isTurn ? ' turn' : ''); this.seatLabels.appendChild(arrow); this.arrowEls.set(seat.id, arrow); }
      const el = document.createElement('div'); el.dataset.seat = seat.id;
      el.className = 'seat-plate' + (isTurn ? ' turn' : '') + (seat.id === st.you ? ' me' : '') + (seat.folded ? ' folded' : '');
      el.innerHTML = '<span class="sp-name">' + esc(seat.name) + '</span><span class="sp-chips">' + seat.chips + '</span>';
      this.seatLabels.appendChild(el); this.labelEls.set(seat.id, el);
    }
  }
  renderBetLabels() {
    const st = this.state; this.betEls.clear(); this.betLabels.innerHTML = ''; if (!st || st.game === 'dice') return;
    for (const seat of st.seats) { if (!seat.bet) continue; const el = document.createElement('div'); el.className = 'bet-num'; el.dataset.betSeat = seat.id; el.textContent = String(seat.bet); el.title = seat.name + ' 本轮下注 ' + seat.bet; this.betLabels.appendChild(el); this.betEls.set(seat.id, el); }
  }
  bidBannerHTML(st) {
    if (!st.bid) return '<div class="bid-banner empty">还没有人叫价，等第一口</div>'; const b = st.bid, s = st.seats.find(x => x.id === b.seat); const name = s ? s.name : '有人';
    return '<div class="bid-banner"><span class="who">' + esc(name) + '</span><span class="say">叫 <b>' + b.count + '</b><i>个</i><b>' + b.face + '</b><i>点</i></span>' + (b.fly ? '<span class="tag fly">飞</span>' : b.zhai ? '<span class="tag">斋</span>' : '') + '</div>';
  }
  renderCenterFx() {
    const st = this.state, fx = this.centerFx; if (!st) return;
    if (st.game === 'holdem') {
      fx.className = 'center-fx holdem'; const board = st.board || []; let cards = ''; for (let i = 0; i < 5; i++) cards += cardHTML(board[i], 'board');
      fx.innerHTML = (st.pot > 0 || st.phase === 'play' || st.phase === 'reveal' ? '<div class="pot-badge"><span class="pot-coin"></span>底池 <b>' + (st.pot || 0) + '</b>' + (st.call > 0 ? '<small>需跟 ' + st.call + '</small>' : '') + '</div>' : '') + '<div class="board-cards">' + cards + '</div>' + (board.length === 0 ? '<div class="spot-note">翻牌前 · 等三张公共牌</div>' : '');
    } else if (st.game === 'dice') {
      const showRoll = st.phase === 'reveal' || (st.phase === 'result' && (st.result && st.seats.some(s => s.dice && s.dice.length)));
      let html = this.bidBannerHTML(st);
      fx.className = 'center-fx'; fx.innerHTML = html;
    } else {
      fx.className = 'center-fx'; fx.innerHTML = '<div class="pot-badge"><span class="pot-coin"></span>底池 <b>' + (st.pot || 0) + '</b><small>底注 ' + (st.ante || 20) + '</small></div>' + (st.phase === 'play' ? '<div class="spot-note">一张牌定胜负 · 看得见别人的，看不见自己的</div>' : '');
    }
  }
  renderHandRack() {
    const st = this.state, me = st.seats.find(s => s.id === st.you); let cls = 'hand-rack', html = '';
    if (me) {
      if (st.game === 'holdem') {
        const cards = (me.cards && me.cards.length) ? me.cards.slice(0, 2) : []; const inner = cards.length ? cards.map(c => cardHTML(c, 'hand')).join('') : '<span class="card hand back"></span><span class="card hand back"></span>';
        html = '<div class="rack-label">你的底牌 ' + (me.folded ? '<i>· 已弃牌</i>' : '<b>' + cards.length + ' 张</b>') + '</div><div class="rack-cards">' + inner + '</div>'; if (me.folded) cls += ' dim';
      } else if (st.game === 'dice') {
        const dice = me.dice || []; const inner = dice.length === 5 ? dice.map(v => dieHTML(v, 'big')).join('') : [1, 2, 3, 4, 5].map(() => dieHTML(1, 'big')).join('');
        html = '<div class="rack-label">你的骰子 ' + (me.revealed ? '<b>· 已亮出</b>' : '<i>· 只有你看得见</i>') + '</div><div class="dice-rack">' + inner + '</div>';
      } else {
        const code = me.cards && me.cards[0]; let inner = '', label = '你的额牌';
        if (me.folded) { label += ' <i>· 已经被你吞了</i>'; inner = '<span class="card hand back dim"></span>'; cls += ' dim'; }
        else if (code) { label += ' <b>· 终于看见了</b>'; inner = cardHTML(code, 'hand'); }
        else { label += ' <i>· 自己看不见，别人全看见了</i>'; inner = '<span class="card hand back"></span>'; }
        html = '<div class="rack-label">' + label + '</div><div class="rack-cards">' + inner + '</div>';
      }
    }
    this.handRack.className = cls; this.handRack.innerHTML = html;
  }
  waitingHTML(text) { return '<div class="waiting-pill">' + text + '</div>'; }
  renderActions() {
    const st = this.state, dock = this.actionDock, dd = this.diceDock; dock.innerHTML = ''; dd.classList.remove('open'); if (!st) return;
    const acts = st.actions || [], you = st.you, turnSeat = st.seats.find(s => s.id === st.turn), turnName = turnSeat ? esc(turnSeat.name) : '牌友';
    if (st.phase === 'reveal') { if (st.game === 'holdem' || st.game === 'dice') dock.innerHTML = this.waitingHTML('牌面自动亮出，稍等结账'); return; }
    if (st.phase !== 'play') return;
    if (st.game === 'dice') {
      if (acts.includes('pi')) { dock.innerHTML = '<button class="chip-btn big" data-act="pi"><span>劈！</span><small>赌注翻倍</small></button>'; return; }
      if (acts.includes('fanpi') || acts.includes('surrender')) { if (acts.includes('surrender')) dock.innerHTML += '<button class="chip-btn fold" data-act="surrender"><span>投降</span><small>赔一半</small></button>'; if (acts.includes('fanpi')) dock.innerHTML += '<button class="chip-btn big" data-act="fanpi"><span>反劈！</span><small>赌注四倍</small></button>'; return; }
      if (acts.includes('bid') && st.turn === you) { this.renderDiceDock(); return; }
      if (st.turn === you) dock.innerHTML = this.waitingHTML('等别人表态…'); else if (turnSeat) dock.innerHTML = this.waitingHTML('等 <b>' + turnName + '</b> 叫价'); return;
    }
    // 德州 / 额头：下注按钮
    if (acts.length && st.turn === you) {
      if (acts.includes('fold')) dock.innerHTML += '<button class="chip-btn fold" data-act="fold"><span>弃牌</span></button>';
      if (acts.includes('check')) dock.innerHTML += '<button class="chip-btn call" data-act="check"><span>过</span></button>';
      else if (acts.includes('call')) { const pay = Math.min(st.call || 0, st.seats.find(s => s.id === you).chips); dock.innerHTML += '<button class="chip-btn call" data-act="call"><span>跟</span><small>' + pay + '</small></button>'; }
      if (acts.includes('raise')) dock.innerHTML += '<button class="chip-btn raise" data-act="raise"><span>加注</span></button>';
      if (acts.includes('allin')) dock.innerHTML += '<button class="chip-btn allin" data-act="allin"><span>全下</span></button>';
    } else if (turnSeat) dock.innerHTML = this.waitingHTML('等 <b>' + turnName + '</b> 想清楚');
  }
  bidKeyOf(b) { return b.count + ':' + b.face + ':' + (b.zhai ? 1 : 0) + ':' + (b.fly ? 1 : 0); }
  renderDiceDock() {
    const st = this.state, dd = this.diceDock, legal = legalBidsLocal(st); if (!legal.length) { dd.classList.remove('open'); return; }
    const sig = String(st.room)+':'+st.step+':'+st.handNo;
    if (this.bidDockSig !== sig || !this.bidPick) {
      this.bidDockSig = sig; this.bidChoice = null;
      const prev = st.bid; const first = !prev ? (legal.find(b => !b.fly && !b.zhai && b.face === 2) || legal[0]) : (legal.find(b => !b.fly && b.zhai === prev.zhai) || legal[0]);
      this.bidPick = { count: first.count, face: first.face, zhai: first.zhai, fly: first.fly };
    }
    const n = st.seats.filter(s => s && s.inHand !== false).length, maxCount = 7 * n;
    let cur = { ...this.bidPick }; cur.count = Math.max(1, Math.min(maxCount, cur.count || 1)); cur.face = Math.max(1, Math.min(6, cur.face || 1)); this.bidPick = cur;
    const legalMatch = legal.find(b => this.bidKeyOf(b) === this.bidKeyOf(cur)) || null; this.bidChoice = legalMatch;
    const closest = list => list.slice().sort((a, b) => (Math.abs(a.count - cur.count) * 3 + Math.abs(faceRankOf(a) - faceRankOf(cur))) - (Math.abs(b.count - cur.count) * 3 + Math.abs(faceRankOf(b) - faceRankOf(cur))))[0] || null;
    const zWant = cur.fly ? true : !cur.zhai; const zList = legal.filter(b => !b.fly && b.zhai === zWant); const zCand = closest(zList);
    const fList = cur.fly ? legal.filter(b => !b.fly) : legal.filter(b => b.fly); const fCand = closest(fList);
    this._bidMoves = { zhai: zCand, fly: fCand };
    const upCount = cur.count < maxCount ? cur.count + 1 : null, dnCount = cur.count > 1 ? cur.count - 1 : null, upFace = cur.face < 6 ? cur.face + 1 : null, dnFace = cur.face > 1 ? cur.face - 1 : null;
    const ghost = (dir, field, val, label) => '<button class="wheel-ghost' + (val == null ? ' edge' : '') + '" data-wheel="' + dir + '" data-field="' + field + '" ' + (val == null ? 'disabled' : '') + ' aria-label="' + label + '">' + (val == null ? '·' : val) + '</button>';
    dd.innerHTML = '<div class="wheel-stack">' +
      '<div class="wheel' + (legal.some(b => b.count === cur.count) ? '' : ' invalid') + '" data-wheel-field="count" role="spinbutton" aria-label="叫几个" aria-valuemin="1" aria-valuemax="' + maxCount + '" aria-valuenow="' + cur.count + '"><div class="wheel-ghost" data-wheel="count-up" data-field="count">' + (upCount == null ? '·' : upCount) + '</div><div class="wheel-cur"><small>几个</small><b>' + cur.count + '</b></div><div class="wheel-ghost" data-wheel="count-down" data-field="count">' + (dnCount == null ? '·' : dnCount) + '</div></div>' +
      '<div class="wheel' + (legal.some(b => b.face === cur.face) ? '' : ' invalid') + '" data-wheel-field="face" role="spinbutton" aria-label="叫几点" aria-valuemin="1" aria-valuemax="6" aria-valuenow="' + cur.face + '"><div class="wheel-ghost" data-wheel="face-up" data-field="face">' + (upFace == null ? '·' : upFace) + '</div><div class="wheel-cur"><small>几点</small><b>' + cur.face + '</b></div><div class="wheel-ghost" data-wheel="face-down" data-field="face">' + (dnFace == null ? '·' : dnFace) + '</div></div>' +
      '</div><div class="bid-toggles"><button class="toggle-btn ' + (cur.zhai && !cur.fly ? 'on' : '') + '" data-toggle="zhai" ' + (zCand ? '' : 'disabled') + ' title="斋：一不当百搭">斋</button><button class="toggle-btn fly ' + (cur.fly ? 'on' : '') + '" data-toggle="fly" ' + (fCand ? '' : 'disabled') + ' title="飞：一重新当百搭，个数翻倍">飞</button></div>' +
      '<div class="dice-actions"><button class="chip-btn call' + (legalMatch ? '' : ' invalid') + '" data-act="bid" ' + (legalMatch ? '' : 'disabled') + '><span>' + (legalMatch ? '叫' : '不可叫') + '</span><small>' + cur.count + '个' + cur.face + '</small></button>' + (st.actions.includes('kai') ? '<button class="chip-btn big" data-act="kai"><span>开！</span></button>' : '') + '</div>';
    dd.classList.add('open');
  }
  setBidPick(field, dir) {
    if (!this.bidPick || !this.state) return; const st = this.state, n = st.seats.filter(s => s && s.inHand !== false).length, maxCount = 7 * n;
    if (field === 'count') this.bidPick.count = Math.max(1, Math.min(maxCount, this.bidPick.count + dir)); else this.bidPick.face = Math.max(1, Math.min(6, this.bidPick.face + dir));
    this.renderDiceDock();
  }
  bindDiceWheel() {
    const dd = this.diceDock; if (!dd || dd.dataset.wheelBound) return; dd.dataset.wheelBound = '1';
    dd.addEventListener('wheel', e => { const w = e.target.closest && e.target.closest('[data-wheel-field]'); if (!w) return; e.preventDefault(); this.setBidPick(w.dataset.wheelField, e.deltaY < 0 ? 1 : -1); }, { passive: false });
    dd.addEventListener('pointerdown', e => { const w = e.target.closest && e.target.closest('[data-wheel-field]'); if (!w || e.button > 0) return; this.wheelDrag = { field: w.dataset.wheelField, y: e.clientY, last: e.clientY, id: e.pointerId, moved: 0, acc: 0 }; });
    dd.addEventListener('pointermove', e => { const d = this.wheelDrag; if (!d || d.id !== e.pointerId) return; e.preventDefault(); const step = 18; d.acc = (d.acc || 0) + (d.last - e.clientY); d.last = e.clientY; while (Math.abs(d.acc) >= step) { const dir = d.acc > 0 ? 1 : -1; this.setBidPick(d.field, dir); d.moved += step; d.acc -= dir * step; } });
    const end = e => { const d = this.wheelDrag; if (!d || d.id !== e.pointerId) return; if (d.moved > 0) this.suppressWheelClickUntil = performance.now() + 260; this.wheelDrag = null; };
    dd.addEventListener('pointerup', end); dd.addEventListener('pointercancel', end); dd.addEventListener('lostpointercapture', end);
  }
  openRaise() {
    const st = this.state; if (!st || !(st.actions || []).includes('raise')) return; const lo = st.min || 0, hi = st.max || 0; if (!(hi >= lo)) return;
    this.raiseOpen = true; this.raiseAmount = clamp(this.raiseAmount || lo, lo, hi); if (this.raiseAmount < lo) this.raiseAmount = lo; this.renderRaisePanel(); this.raisePanel.classList.add('open');
  }
  renderRaisePanel() {
    const st = this.state; if (!st) return; const lo = st.min || 0, hi = st.max || 0; this.raiseAmount = clamp(Math.round(this.raiseAmount || lo), lo, hi);
    this.raisePanel.innerHTML = '<div class="rp-top"><span class="rp-title">加注到 <small>最少 ' + lo + ' · 最多 ' + hi + '</small></span><span class="rp-amount" id="rpAmount"></span></div><input class="rp-range" id="rpRange" type="range" min="' + lo + '" max="' + hi + '" step="1" value="' + this.raiseAmount + '"><div class="rp-bottom"><div class="rp-quick"><button data-quick="half">半池</button><button data-quick="pot">一池</button><button data-quick="allin">全下</button></div><button class="btn gray" data-raise="cancel">取消</button><button class="btn gold" data-raise="confirm">加注</button></div>';
    this.updateRaiseDisplay();
  }
  updateRaiseDisplay() { const a = $('#rpAmount'), r = $('#rpRange'), btn = $('[data-raise="confirm"]', this.raisePanel); if (a) a.textContent = this.raiseAmount; if (r) r.value = String(this.raiseAmount); if (btn) btn.textContent = '加注 ' + this.raiseAmount; }
  closeRaise() { this.raiseOpen = false; this.raisePanel.classList.remove('open'); this.raisePanel.innerHTML = ''; }
  setQuickRaise(kind) {
    const st = this.state; if (!st) return; const lo = st.min || 0, hi = st.max || 0, me = st.seats.find(s => s.id === st.you) || { bet: 0 }; const cur = (me.bet || 0) + (st.call || 0); const potAfter = (st.pot || 0) + (st.call || 0);
    let target = hi; if (kind === 'half') target = cur + Math.round(potAfter * .5); else if (kind === 'pot') target = cur + potAfter; this.raiseAmount = clamp(Math.round(target), lo, hi); this.updateRaiseDisplay();
  }
  updateClock() {
    const st = this.state; if (!st || !this.turnPill) return; const now = Date.now() + (this.clockOffset || 0); const left = st.deadline ? Math.max(0, Math.ceil((st.deadline - now) / 1000)) : 0; const active = st.phase === 'play' || st.phase === 'reveal'; const seat = st.seats.find(s => s.id === st.turn); const name = seat ? esc(seat.name) : '';
    let prefix = '轮到', nm = name;
    if (st.game === 'dice' && st.phase === 'play') {
      const piOpen = st.piUntil && st.piUntil > now;
      if (st.challenge) { prefix = '回应'; nm = name; }
      else if (piOpen) { prefix = '快劈！'; nm = ''; }
    } else if (st.phase === 'reveal') { prefix = st.game === 'dice' ? '亮骰' : '亮牌'; nm = name ? '·' + name : ''; }
    if (!active) { this.turnPill.style.display = 'none'; return; } this.turnPill.style.display = 'flex';
    this.turnName.innerHTML = prefix + (nm ? '<em>' + nm + '</em>' : ''); this.turnNum.textContent = String(left);
    this.turnPill.classList.toggle('urgent', left <= 5 && left > 0 && active); this.turnPill.classList.toggle('calm', left > 5 || !st.deadline);
    if (this.turnPillLast !== prefix + nm + left + active) { this.turnPillLast = prefix + nm + left + active; }
  }
  onClick(e) {
    const t = e.target; if (!t || !t.closest) return;
    const lookEl = t.closest('[data-look]'); if (lookEl) { this.uiLook = +lookEl.dataset.look; localStorage.setItem('clubLook', String(this.uiLook)); this.updatePick(); return; }
    const arrow=t.closest('[data-look-step]'); if(arrow){this.changeLook(+arrow.dataset.lookStep);return;}
    if (t.closest('#btnCreate')) { if (this.state && this.state.phase === 'lobby' && this.choosing) { const taken=(this.state.seats||[]).some(s=>!s.bot&&s.id!==this.state.you&&s.look===this.uiLook); if(taken){this.toast('这个角色已经被选了，换一个吧','err');return;} this.choosing=false; this.pendingChoose=false; this.app.classList.remove('choosing'); this.setScreen('lobby'); this.syncAll(); return; } const rr=($('#inRoom')?.value||'').trim(); if (rr) { this.doJoin(); } else this.doCreate(); return; }
    if (t.closest('#btnJoin')) { this.doJoin(); return; }
    // 大厅
    const lb = t.closest('[data-lobby]');
    if (lb) {
      const act = lb.dataset.lobby;
      if (act === 'sound') { this.toggleMusic(); if (this.screen === 'lobby') this.renderLobby(); return; }
      if (act === 'rules') { this.toast('开桌后点右上角「规则」，随时翻图解'); return; }
      if (act === 'copy') { this.copyInvite(); return; }
      if (act === 'leave') { this.leaveRoom(); return; }
      if (IS_PREVIEW) { this.toast('预览模式：大厅按钮只做展示'); return; }
      if (act === 'borrow') { this.sendAction('borrow'); return; }
      if (act === 'game') { this.send({ type: 'set', game: lb.dataset.game }); return; }
      if (act === 'ante') { this.send({ type: 'set', ante: +lb.dataset.ante }); return; }
      if (act === 'addBot') { this.send({ type: 'addBot' }); return; }
      if (act === 'removeBot' && this.state?.phase === 'lobby' && this.state.host === this.state.you) { this.send({ type: 'removeBot', seat: +lb.dataset.seat }); return; }
      if (act === 'start') { this.send({ type: 'start' }); return; }
      return;
    }
    // 顶栏
    if (t.closest('#btnRules')) { if (this.rulesOpen) { this.rulesOpen = false; this.rulesPanel.classList.remove('open'); } else this.openRules(); return; }
    if (t.closest('#btnChat')) { this.openChat(); return; }
    if (t.closest('#btnSound')) { this.toggleMusic(); return; }
    if (t.closest('#btnSfx')) { this.toggleSfx(); return; }
    if (t.closest('#btnBill')) { this.billPeek = true; this.setScreen('result'); this.renderResult(); return; }
    if (t.closest('#btnLeave')) { this.leaveRoom(); return; }
    // 结账页
    const rs = t.closest('[data-res]');
    if (rs) {
      const act = rs.dataset.res;
      if (act === 'closeBill') { this.billPeek = false; this.setScreen('table'); this.syncAll(); return; }
      if (IS_PREVIEW) { this.toast('预览模式：' + (act === 'next' ? '下一把会按服务器的新状态发牌' : act === 'borrow' ? '真打时这里会向账房垫付 1000' : act === 'reveal' ? '真打时会把你的底牌翻给大家看' : '换玩法会回大厅')); return; }
      if (act === 'borrow') { this.sendAction('borrow'); return; }
      if (act === 'reveal') { this.sendAction('reveal'); return; }
      if (act === 'next') { this.send({ type: 'next' }); return; }
      if (act === 'game') { this.send({ type: 'set', game: rs.dataset.game }); return; }
      return;
    }
    // 规则抽屉
    const rt = t.closest('[data-ruletab]'); if (rt) { this.rulesTab = rt.dataset.ruletab; this.renderRules(); return; }
    if (t.closest('[data-close-rules]')) { this.rulesOpen = false; this.rulesPanel.classList.remove('open'); return; }
    // 聊天
    if (t.closest('[data-close-chat]')) { this.chatOpen = false; this.chatPanel.classList.remove('open'); return; }
    const cq = t.closest('[data-chat-quick]'); if (cq) { this.sendChat(QUICK[+cq.dataset.chatQuick]); if (!IS_PREVIEW) { this.chatOpen = false; this.chatPanel.classList.remove('open'); } return; }
    if (t.closest('[data-send-chat]')) { const inp = $('#chatInput'); this.sendChat(inp ? inp.value : ''); return; }
    // 加注面板
    const qk = t.closest('[data-quick]'); if (qk) { this.setQuickRaise(qk.dataset.quick); return; }
    const rb = t.closest('[data-raise]');
    if (rb) { if (rb.dataset.raise === 'cancel') this.closeRaise(); else if (this.raiseOpen) { if (IS_PREVIEW) this.previewAction('raise', { amount: this.raiseAmount }); else this.sendAction('raise', { amount: this.raiseAmount }); } return; }
    // 大话骰拨轮
    const wb = t.closest('[data-wheel]'); if (wb) { if (performance.now() < (this.suppressWheelClickUntil || 0)) return; const mv = this._bidMoves && this._bidMoves[wb.dataset.wheel]; if (mv) { this.bidPick = { count: mv.count, face: mv.face, zhai: mv.zhai, fly: mv.fly }; this.renderDiceDock(); } else if (wb.dataset.field) { const dir = wb.dataset.wheel === 'count-up' || wb.dataset.wheel === 'face-up' ? 1 : -1; this.setBidPick(wb.dataset.field, dir); } return; }
    const tg = t.closest('[data-toggle]'); if (tg) { const mv = this._bidMoves && this._bidMoves[tg.dataset.toggle]; if (mv) { this.bidPick = { count: mv.count, face: mv.face, zhai: mv.zhai, fly: mv.fly }; this.renderDiceDock(); } return; }
    // 行动按钮
    const ab = t.closest('[data-act]');
    if (ab) {
      const act = ab.dataset.act;
      if (act === 'raise') { this.openRaise(); return; }
      if (act === 'bid') { const b = this.bidChoice; if (!b) return; if (IS_PREVIEW) this.previewAction('bid', b); else this.sendAction('bid', { count: b.count, face: b.face, zhai: b.zhai, fly: b.fly }); return; }
      this.sendAction(act); return;
    }
  }
  async copyInvite() {
    const st = this.state; if (!st) return; const link = location.origin + location.pathname + '?room=' + st.room;
    if (IS_PREVIEW) { this.toast('预览房号 ' + st.room + '，真打时这里会复制请柬'); return; }
    try { await navigator.clipboard.writeText('来掀盖俱乐部打牌！房号 ' + st.room + '：' + link); this.toast('请柬和房号已复制，发给牌友吧'); } catch (e) { this.toast('房号是 ' + st.room + '，复制链接没成功，可以截图发朋友'); }
  }
  leaveRoom() {
    if (IS_PREVIEW) { this.toast('预览模式：离席后应该回到选人物页'); return; }
    this.intentionalClose = true; try { this.send({ type: 'leave' }); } catch (e) {} sessionStorage.removeItem('clubRoom'); this.pendingJoin = null;
    setTimeout(() => { this.intentionalClose = false; location.href = location.pathname; }, 120);
  }
  // ———————— 预览模式 ————————
  initPreview() {
    const params = Object.fromEntries(new URLSearchParams(location.search).entries()); this.params = params; const sc = mockScenario(params);
    window.__club = this; window.__scene = this.scene;
    if (sc.screen === 'pick' || !sc.state) { this.setScreen('pick'); this.uiLook = +(params.look || this.uiLook || 0) % 8; this.updatePick(false); this.updateJoinStatus('预览模式 · 选个人物再开门', ''); return; }
    this.previewMode = true;
    if (sc.lobby) { this.setScreen('lobby'); this.syncAllFrameOnly = false; }
    if (sc.state.previewThrow) { const n = sc.state.seats.length, old = (sc.state.dealer - 1 + n) % n; const first = { ...sc.state, dealer: old }; first.events = []; this.applyState(first, { events: [] }); const second = { ...first, dealer: sc.state.dealer, previewThrow: false, events: [] }; setTimeout(() => { if (this.state) this.applyState(second, { events: [] }); }, 220); return; }
    if (params.step === 'borrow') { const base = mockScenario({ ...params, step: 'play', instant: true }); sc.state = base.state; sc.events = []; const bs = sc.state, victim = bs.seats.length >= 7 ? (bs.you === 6 ? 7 : 6) : (bs.you === 1 ? 2 : 1); bs.seats[victim].debt = 2000; bs.seats[victim].chips = 0; bs.events = [{ id: 1, type: 'borrow', seat: victim, amount: 1000 }]; sc.events = bs.events; bs.rankings = bs.seats.map(x => ({ seat: x.id, name: x.name, net: x.chips - x.debt, chips: x.chips, debt: x.debt })).sort((a, b) => b.net - a.net || a.seat - b.seat); sc.instantClimb = false; }
    if(params.turn!=null&&sc.state.seats.some(x=>x.id===+params.turn)){const tt=+params.turn;sc.state.turn=tt;sc.state.deadline=sc.state.now+18000;if(tt!==sc.state.you)sc.state.actions=[];}
    this.applyState(sc.state, { events: sc.events || [], instantClimb: !!sc.instantClimb });
    if(params.view==='closeup'){const tgt=+(params.focus!=null?params.focus:sc.state.turn);document.body.classList.add('cinematic');this.scene.enterCloseup(tgt);}
    if (params.step === 'allin' || params.step === 'shake' || params.step === 'win' || params.step === 'moth' || params.step === 'borrow' || params.step === 'fold' || params.step === 'reveal') { /* 事件已由 applyState 交给场景演出 */ }
    // 额头扑克拍牌：预览里直接播一次贴牌
    if (sc.state.game === 'forehead' && params.step === 'pat') { for (const a of this.scene.actors.values()) this.scene.triggerFx(a, 'pat', .55, { delay: a.index * .055 }); }
  }
}

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function faceRankOf(b) { return b.zhai ? (b.face === 1 ? 7 : b.face) : b.face; }

(async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('900 64px Smile'), document.fonts.load('700 16px Noto'), document.fonts.load('400 16px Noto')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  try { const app = new ClubApp(); window.__app = app; } catch (e) { console.error(e); const t = document.getElementById('toast'); if (t) { t.className = 'show err'; t.textContent = '页面没加载成功：' + (e && e.message || e); } }
})();

window.__ClubApp = ClubApp;

ClubApp.prototype.updateElimNotice = function(){let el=document.getElementById('elimNotice');const me=this.state&&this.state.seats?this.state.seats.find(s=>s.id===this.state.you):null;const show=this.screen==='table'&&!!me&&!!me.out;if(!show){if(el)el.remove();return}if(!el){el=document.createElement('div');el.id='elimNotice';el.className='elim-notice';document.getElementById('app').appendChild(el)}el.textContent=this.state.matchOver?'本场结束 · 你已出局':'你已出局，等这一场结束 · 还能看牌、聊天、发表情';
}
