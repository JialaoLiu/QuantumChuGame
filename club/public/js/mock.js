// 预览用假状态：只影响画面，不参与规则与输赢
export const PREVIEW_NAMES = ['赌场保安', '花西装豪客', '老虎机阿姨', '三流魔术师', '代客泊车小哥', '夏威夷游客', '过气驻场猫王', '算牌会计'];
export const LOOK_BY_SEAT = [0, 1, 2, 3, 4, 5, 6, 7];
const SUITS = ['s', 'h', 'd', 'c'];
function emptySeat(id, look, chips = 2000, debt = 0) { return { id, name: PREVIEW_NAMES[look], look, bot: id !== 0, online: true, auto: id !== 0, chips, debt, net: chips - debt, bet: 0, folded: false, allin: false, inHand: true, cards: [], dice: [], hidden: 0, revealed: false }; }
export function mockSeats(n, you = 0) { const out = []; for (let i = 0; i < n; i++) { const look = (i + you) % 8; out.push(emptySeat(i, look)); } out[0].name = PREVIEW_NAMES[you % 8]; out[0].bot = false; out[0].auto = false; out[0].look = you % 8; return out; }
function base(game, phase, n, you = 0) {
  const now = Date.now(); const seats = mockSeats(n, you);
  return { room: '882101', host: 0, you: 0, game, phase, now, deadline: 0, step: 101, seats, dealer: -1, turn: -1, pot: 0, pots: [], board: [], min: 0, max: 0, call: 0, bid: null, challenge: null, actions: [], result: null, events: [], ante: game === 'dice' ? 50 : 20, smallBlind: game === 'holdem' ? 10 : 0, bigBlind: game === 'holdem' ? 20 : 0, blind: game === 'holdem' ? 20 : 0, street: 0, handNo: 1, chat: [],
    rankings: seats.map(s => ({ seat: s.id, name: s.name, net: s.chips - s.debt, chips: s.chips, debt: s.debt })).sort((a, b) => b.net - a.net || a.seat - b.seat) };
}
function dealHole(st, i, cards) { st.seats[i].cards = cards; st.seats[i].hidden = 0; }
function rank(s) { return s.seats.map(x => ({ seat: x.id, name: x.name, net: x.chips - x.debt, chips: x.chips, debt: x.debt })).sort((a, b) => b.net - a.net || a.seat - b.seat); }

export function makeLobby(game = 'holdem', n = 3, you = 0) {
  const now = Date.now(); const st = base(game, 'lobby', n, you); Object.assign(st, { dealer: -1, turn: -1, actions: [], rankings: rank(st) });
  st.seats.forEach((s, i) => { s.chips = 2000; s.bet = 0; s.hidden = 1; });
  if (st.seats[you].chips < (game === 'dice' ? 50 : 20)) st.actions = ['borrow'];
  return { state: st, events: [], lobby: true };
}

export function mockScenario(params = {}) {
  const game = ['holdem', 'dice', 'forehead'].includes(params.game) ? params.game : 'holdem';
  const step = params.step || 'play'; const n = Math.max(2, Math.min(8, +(params.n || (params.n === 0 ? 5 : 8)))); const you = Math.max(0, Math.min(n - 1, +(params.you || 0)));
  if (params.screen === 'pick' || step === 'pick') return { screen: 'pick', state: null };
  if (params.screen === 'lobby' || step === 'lobby') { const r = makeLobby(game, n, you); r.state.yourLook = +(params.look || 0); return r; }
  const st = base(game, 'play', n, you); st.you = you; const now = st.now;
  // 每个场景的事件编号从这里开始递增
  let evId = 1; const ev = (type, seat, extra = {}) => ({ id: ++evId, type, seat, ...extra });
  if (game === 'holdem') {
    st.dealer = 2 % n; st.board = ['Qh', 'Jd', '7s']; st.street = 1; st.turn = (you + 1) % n; st.pot = 300; st.min = 40; st.max = 1960; st.hiddenCount = 2;
    st.ante = 20; st.smallBlind = 10; st.bigBlind = 20; st.blind = 20;
    const bets = [40, 120, 40, 0, 80, 20, 0, 0]; const hands = [['As', 'Kh'], ['Qd', 'Qc'], ['9s', '9d'], ['Ts', '8s'], ['Ad', '5d'], ['Jc', 'Th'], ['Kd', '2c'], ['7c', '6c']];
    st.seats.forEach((s, i) => { s.bet = bets[i % 8] || 0; s.chips = 2000 - s.bet; s.hidden = 2; s.cards = []; s.inHand = i !== 6 || n < 7; if (i === 6 && n === 8) { s.folded = true; s.bet = 0; s.chips = 2000; } });
    const me = st.seats[you]; me.cards = hands[you % 8].slice(); me.hidden = 0;
    st.pot = st.seats.reduce((a, s) => a + s.bet, 0) + 120;
    if (step === 'turn') { st.turn = you; st.call = 80; st.min = 160; st.actions = ['fold', 'call', 'raise', 'allin']; me.bet = 40; st.pot = 420; st.max = me.chips + me.bet; st.deadline = now + 22000; }
    else if (step === 'raise') { st.turn = you; st.call = 80; st.min = 160; st.actions = ['fold', 'call', 'raise', 'allin']; me.bet = 40; st.pot = 420; st.max = me.chips + me.bet; st.previewOpenRaise = true; st.deadline = now + 22000; }
    else if (step === 'reveal') {
      st.phase = 'reveal'; st.board = ['Qh', 'Jd', '7s', '2c', 'As']; st.street = 3; st.pot = 760; st.deadline = now + 11000; st.turn = you; st.actions = ['show', 'muck']; st.hiddenCount = 0;
      st.seats.forEach((s, i) => { s.bet = 0; s.hidden = 0; if ([0, 1, 3, 4].includes(i) && s.inHand) { s.cards = hands[i % 8].slice(); s.hidden = 0; } });
      st.seats[you].cards = hands[you % 8].slice(); st.seats[you].hidden = 0;
    } else if (step === 'result' || step === 'win' || step === 'moth' || step === 'borrow') {
      st.phase = 'result'; st.board = ['Qh', 'Jd', '7s', '2c', 'As']; st.street = 3; st.pot = 0; st.turn = -1; st.hiddenCount = 0; st.handNo = 2;
      const winner = 1 % n, winAmt = 820; st.result = { wins: [{ seat: winner, amount: winAmt, hand: '葫芦' }], count: 0, reason: 'showdown', handNo: 2 };
      st.seats.forEach((s, i) => { s.bet = 0; s.revealed = true; s.hidden = 0; if (i === winner || i === you || i === 3 || i === (n - 1)) s.cards = hands[(i === winner ? 1 : i) % 8].slice(); if (i !== winner) s.folded = false; });
      st.seats[winner].chips += winAmt; st.seats[winner].chips = 2000 + winAmt - 200;
      if (step === 'moth') { const victim = ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n) === you ? (you + 1) % n : ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n); st.seats[victim].chips = 0; st.seats[victim].debt = 0; st.seats[victim].folded = false; st.mothSeats = [victim]; }
      if (step === 'borrow') { const victim = ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n) === you ? (you + 1) % n : ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n); st.seats[victim].debt = 2000; st.seats[victim].chips = 0; st.seats[victim].folded = false; st.events = [ev('borrow', victim, { amount: 1000 })]; st.rankings = rank(st); }
      if (step === 'win') { const wActor = (you + 2) % n; st.result.wins = [{ seat: wActor, amount: winAmt, hand: '葫芦' }]; st.seats[wActor].chips = 2600; st.events = [ev('win', wActor, { amount: winAmt, hand: '葫芦' })]; }
      if (winner !== you && st.seats[you].inHand) { st.seats[you].revealed = false; st.actions = ['reveal']; } else st.actions = []; st.rankings = rank(st);
    } else if (step === 'allin') { const who = (you + 2) % n; st.seats[who].allin = true; st.seats[who].chips = 0; st.seats[who].bet = 620; st.pot = 980; st.turn = (who + 1) % n; st.seats[you].bet = 40; st.seats[you].chips = 1960; st.max = 1960; }
    else if (step === 'smoke') { st.turn = (you + 2) % n; st.deadline = now + 3800; }
    else if (step === 'pat' || step === 'fold') { /* fallthrough to play visuals */ }
    else if (step === 'throw') { st.dealer = (2 % n); st.previewThrow = true; }
    if (!st.deadline && st.phase === 'play') st.deadline = now + 18000;
    if (!st.rankings || step === 'turn' || step === 'raise') st.rankings = rank(st);
    return { state: st, events: st.events.slice(), instantClimb: !!params.instant, forceSmoke: null };
  }
  if (game === 'dice') {
    st.ante = 50; st.smallBlind = 0; st.bigBlind = 0; st.blind = 0; st.pot = 0; st.dealer = -1; st.street = 0; st.handNo = 1; st.starter = (you + 1) % n; st.turn = st.starter; const rolls = [[2, 3, 5, 5, 6], [1, 1, 4, 4, 6], [3, 3, 3, 5, 2], [6, 6, 2, 3, 3], [4, 4, 4, 4, 1], [1, 3, 3, 3, 6], [2, 2, 2, 5, 5], [6, 2, 4, 4, 4]];
    st.seats.forEach((s, i) => { s.bet = 0; s.chips = 2000; s.inHand = true; s.folded = false; s.allin = false; s.cards = []; s.hidden = 5; s.dice = []; s.revealed = false; s.cards = []; });
    st.seats[you].dice = rolls[you % 8].slice(); st.seats[you].hidden = 0;
    st.rolls = rolls;
    const assignRolls = (all) => st.seats.forEach((s, i) => { s.revealed = all; s.dice = all || i === you ? rolls[i % 8].slice() : []; s.hidden = all || i === you ? 0 : 5; });
    if (step === 'turn' || step === 'bid' || step === 'smoke') {
      assignRolls(false); st.bid = { seat: (you + n - 1) % n, count: 6, face: 4, zhai: false, fly: false }; st.turn = you; st.actions = ['bid', 'kai']; st.deadline = now + (step === 'smoke' ? 4200 : 17000); st.pot = 0;
      if (step === 'smoke') st.actions = ['bid', 'kai'];
    } else if (step === 'shake' || step === 'deal') {
      assignRolls(false); st.bid = null; st.turn = -1; st.deadline = now + 20000; st.events = []; for (let i = 0; i < n; i++) st.events.push(ev('deal', i)); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) st.events.push(ev('shake', i));
    } else if (step === 'reveal' || step === 'result' || step === 'win' || step === 'moth' || step === 'borrow') {
      assignRolls(true); st.bid = { seat: 1 % n, count: 9, face: 4, zhai: false, fly: false }; st.turn = -1; st.deadline = 0; st.actions = [];
      if (step !== 'reveal') {
        st.phase = 'result'; const winner = 1 % n; st.result = { wins: [{ seat: winner, amount: 100, hand: '9', count: 9 }], count: 9, reason: 'kai', bidCount: 9, bidFace: 4, zhai: false, stake: 100, loser: 0, trueBid: true }; st.seats[winner].chips = 2100; st.seats[0].chips = 1900;
        if (step === 'moth') { const victim = ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n) === you ? (you + 1) % n : ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n); st.seats[victim].chips = 0; st.mothSeats = [victim]; }
        if (step === 'borrow') { const victim = ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n) === you ? (you + 1) % n : ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n); st.seats[victim].chips = 0; st.seats[victim].debt = 2000; st.events = [ev('borrow', victim, { amount: 1000 })]; }
        if (step === 'win') { const wActor = (you + 2) % n; st.result.wins = [{ seat: wActor, amount: 820, hand: '9', count: 9 }]; st.events = [ev('win', wActor, { amount: 820 })]; st.seats[wActor].chips = 2500; }
        st.rankings = rank(st);
      } else { st.events = [ev('reveal', 0)]; st.phase = 'reveal'; st.result = null; st.rankings = rank(st); }
    } else if (step === 'pi') {
      assignRolls(false); st.bid = { seat: 3 % n === you ? (you + 1) % n : 3 % n, count: 7, face: 5, zhai: false, fly: false }; st.turn = (st.bid.seat + 1) % n; st.actions = ['pi']; st.deadline = now + 2800; st.piUntil = st.deadline; st.piSubmitted = []; st.challenge = null;
    } else if (step === 'challenge' || step === 'fanpi') {
      assignRolls(false); st.bid = { seat: 3 % n === you ? (you + 1) % n : 3 % n, count: 7, face: 5, zhai: true, fly: false };
      if (step === 'challenge') { st.challenge = { type: 'kai', by: 4 % n === you ? (you + 1) % n : 4 % n, target: you, until: now + 5000 }; st.turn = you; st.actions = ['surrender']; }
      else { st.challenge = { type: 'pi', by: 4 % n === you ? (you + 1) % n : 4 % n, target: you, until: now + 5000 }; st.turn = you; st.actions = ['fanpi', 'surrender']; }
      st.deadline = now + 5000; st.hidden = 0;
    } else if (step === 'allin') { assignRolls(false); st.bid = { seat: you, count: 8, face: 3, zhai: false, fly: false }; st.turn = (you + 1) % n; st.actions = []; st.events = [ev('bid', you, { count: 8, face: 3, zhai: false, fly: false })]; }
    else { assignRolls(false); st.turn = st.starter; st.bid = null; st.deadline = now + 18000; }
    return { state: st, events: st.events.slice(), instantClimb: !!params.instant };
  }
  // 额头扑克
  st.dealer = 1 % n; st.board = []; st.pot = 20 * n; st.ante = 20; st.street = 0; st.call = 0; st.min = 40; st.deck = ['As', 'Kh', 'Qs', 'Jd', '9h', '7c', '5s', '3d']; st.turn = (you + 2) % n; st.hiddenCount = 1;
  st.seats.forEach((s, i) => { s.bet = 20; s.chips = 1980; s.folded = false; s.inHand = true; s.cards = [st.deck[i % 8]]; s.hidden = 0; s.revealed = false; });
  st.seats[you].cards = []; st.seats[you].hidden = 1;
  st.min = 40; st.max = 2000; st.actions = [];
  if (step === 'turn' || step === 'raise') { st.turn = you; st.call = 0; st.pot = 20 * n; st.actions = ['fold', 'check', 'raise', 'allin']; st.min = 40; st.max = 2000; if (step === 'raise') st.previewOpenRaise = true; st.deadline = now + 20000; }
  else if (step === 'result' || step === 'win' || step === 'moth' || step === 'borrow') {
    st.phase = 'result'; st.pot = 0; st.turn = -1; st.hiddenCount = 0; st.seats.forEach((s, i) => { s.revealed = true; s.cards = [st.deck[i % 8]]; s.hidden = 0; }); const w = 0; st.result = { wins: [{ seat: w, amount: 160, hand: 'A 大' }], count: 0, reason: 'showdown', handNo: 1 }; st.seats[w].chips = 2160; st.actions = [];
    if (step === 'moth') { const victim = ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n) === you ? (you + 1) % n : ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n); st.seats[victim].chips = 0; st.seats[victim].debt = 0; st.mothSeats = [victim]; }
    if (step === 'borrow') { const victim = ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n) === you ? (you + 1) % n : ((you === 1 ? (n >= 5 ? 4 : 2) : 1) % n); st.seats[victim].debt = 2000; st.seats[victim].chips = 0; st.events = [ev('borrow', victim, { amount: 1000 })]; }
    if (step === 'win') { const wActor = (you + 2) % n; st.result.wins = [{ seat: wActor, amount: 160, hand: 'A 大' }]; st.seats[wActor].chips = 2160; st.seats[0].chips = 1980; st.events = [ev('win', wActor, { amount: 160 })]; }
    st.rankings = rank(st); st.seats.forEach(s=>{ if(s.chips===2000)s.chips=1980; });
  } else if (step === 'allin') { const who = (you + 2) % n; st.seats[who].allin = true; st.seats[who].chips = 0; st.seats[who].bet = 220; st.pot = 20 * n + 200; st.turn = (who + 1) % n; st.seats[you].bet = 20; st.seats[you].chips = 1980; st.max = 2000; }
  else if (step === 'smoke') { st.turn = (you + 2) % n; st.deadline = now + 3800; st.pot = 20 * n; }
  else if (step === 'fold') { st.events = []; st.events.push(ev('fold', (you + 1) % n)); st.seats[(you + 1) % n].folded = true; st.turn = (you + 2) % n; st.deadline = now + 9000; }
  else { st.deadline = now + 18000; }
  st.rankings = rank(st);
  return { state: st, events: st.events.slice(), instantClimb: !!params.instant };
}

/** 客户端独立复算大话骰合法叫法（与 rules/dice.js 的 validateBid/legalBids 同规则），只用于禁用选不到的拨轮档位 */
function faceRank(face, zhai) { return zhai ? (face === 1 ? 7 : face) : face; }
function openingMin(n, zhai) { return zhai ? n : Math.ceil(n * 1.5); }
function normalizeBid(raw) { if (!raw) return null; const count = raw.count, face = raw.face; if (!Number.isInteger(count) || count < 1 || !Number.isInteger(face) || face < 1 || face > 6) return null; const fly = raw.fly === true; const zhai = face === 1 ? true : raw.zhai === true; if (fly && (zhai || face === 1)) return null; return { count, face, zhai, fly }; }
export function validateBidLocal(state, raw) {
  const n = state.seats.filter(s => s && s.inHand !== false).length, maxCount = 7 * n, b = normalizeBid(raw); if (!b) return null; if (b.count > maxCount) return null;
  const prev = state.bid;
  if (!prev) { if (b.fly) return null; if (b.count < openingMin(n, b.zhai)) return null; return b; }
  if (b.fly) { if (!prev.zhai) return null; if (b.count < prev.count * 2) return null; return b; }
  if (prev.zhai) { if (!b.zhai) return null; if (b.count > prev.count) return b; if (b.count === prev.count && faceRank(b.face, true) > faceRank(prev.face, true)) return b; return null; }
  if (b.count > prev.count) return b;
  if (b.count === prev.count) { if (b.zhai) { if (b.face === 1 || b.face > prev.face) return b; return null; } if (b.face > prev.face && b.face <= 6) return b; }
  return null;
}
export function legalBidsLocal(state) {
  const n = state.seats.filter(s => s && s.inHand !== false).length, maxCount = 7 * n, out = [], prev = state.bid;
  const push = raw => { const v = validateBidLocal(state, raw); if (v) out.push(v); };
  if (!prev) { for (let count = openingMin(n, false); count <= Math.min(maxCount, openingMin(n, false) + 6); count++) for (const face of [2, 3, 4, 5, 6]) for (const zhai of [false, true]) push({ count, face, zhai, fly: false }); for (let count = n; count <= Math.min(maxCount, n + 3); count++) push({ count, face: 1, zhai: true, fly: false }); }
  else { const start = Math.max(1, prev.count), top = Math.min(maxCount, Math.max(prev.count + 1, prev.count * 2)); for (let count = start; count <= top; count++) { for (let face = 1; face <= 6; face++) { for (const zhai of [false, true]) push({ count, face, zhai, fly: false }); if (count >= prev.count * 2 && count > prev.count) push({ count, face, zhai: false, fly: true }); } } }
  const seen = new Set(); return out.filter(b => { const k = b.count + ':' + b.face + ':' + (b.zhai ? 1 : 0) + ':' + (b.fly ? 1 : 0); if (seen.has(k)) return false; seen.add(k); return true; });
}
