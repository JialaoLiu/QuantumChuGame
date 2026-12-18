// Strict public-observation feature extractor.
// Allowed engine reads are limited to public board, cash, titles, visible
// landmarks, self hand, public opponent summaries, and offered legal actions.
// Never reads g.pile/g.discard/g.stock, opponent items, io/bot/strategy, or RNG.

export const FEATURE_SCHEMA = 'observable-v1';
export const CARD_KEYS = ['block','slow','reverse','steal','free','pardon','remote','redirect','revenge','ally','equal','coup','frame','monster'];
export const CARD_NAMES = {
  block: '路障', slow: '乌龟', reverse: '转向', steal: '抢夺', free: '免租', pardon: '免罪',
  remote: '遥控骰子', redirect: '嫁祸', revenge: '复仇', ally: '同盟', equal: '均贫',
  coup: '政变', frame: '陷害', monster: '怪兽',
};
const CARD_BY_NAME = Object.fromEntries(Object.entries(CARD_NAMES).map(([k, v]) => [v, k]));
const CARD_SET = new Set(CARD_KEYS);

const stateNames = [
  'bias','round_norm','round_progress','duel_active','duel_day_norm','mult_minus1','growth_phase','final_active',
  'alive_fraction','alive_count_norm','nplayers_norm',
  'own_cash_norm','own_cash_log','own_debt_norm','own_borrowed_fraction','own_credit_room_fraction',
  'own_skip_norm','own_slow_norm','own_jailed_norm','own_hand_count','own_hand_unique',
  'own_props_norm','own_levels_norm','own_developed_roots','own_worth_norm','own_worth_log','own_recovery_norm',
  'own_landmark_count_norm','own_landmark_progress','own_landmark_hold_fraction','own_landmark_ready','own_guarded_norm',
  'own_income_potential_norm','own_best_rent_norm','own_full_groups_fraction',
  'current_pos_norm','current_owner_self','current_owner_rival','current_rent_norm','current_level_norm','current_price_norm',
  'rival_cash_avg_norm','rival_cash_max_norm','rival_worth_max_norm','rival_props_avg_norm','rival_levels_avg_norm',
  'rival_threat_max_norm','rival_threat_sum_norm','rival_landmark_max_norm','rivals_ready_fraction','rivals_skip_fraction','rivals_slow_fraction',
  'cash_rank_fraction','worth_rank_fraction','unowned_ownable_fraction','rival_owned_ownable_fraction',
  ...CARD_KEYS.map((k) => 'hand_' + k),
];
export const STATE_NAMES = Object.freeze(stateNames);

const actionNames = [
  'bias',
  'type_roll','type_card_use','type_decline','type_finish','type_buy','type_build','type_construct',
  'type_rent_response','type_target','type_route','type_shop_card','type_swap_accept','type_blind_event',
  'type_loan','type_sale','type_other',
  'value_norm','action_cost_norm','immediate_gain_norm','cash_after_norm','worth_delta_norm',
  'prop_count_delta','level_delta','income_delta_norm',
  'tile_owner_self','tile_owner_rival','tile_owner_none','tile_price_norm','tile_rent_norm','tile_next_rent_norm',
  'tile_level_norm','tile_landmark','tile_landmark_qualified','group_self_fraction','group_rival_fraction',
  'target_cash_norm','target_property_norm','target_threat_norm','target_landmark_norm','target_disrupted',
  'target_is_self','target_skip_norm','target_slow_norm',
  'route_reward_norm','route_length_norm','route_risk_norm','rent_relief_norm','rent_paid_norm','escape_bankruptcy',
  ...CARD_KEYS.map((k) => 'card_' + k),
];
export const ACTION_NAMES = Object.freeze(actionNames);
export const ACTION_DIM = ACTION_NAMES.length;
const ActionIndex = Object.fromEntries(ACTION_NAMES.map((n, i) => [n, i]));

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const norm = (x, scale) => clamp(Number(x) || 0, -8 * scale, 8 * scale) / scale;
const normPos = (x, div = 1) => clamp((Number(x) || 0) / div, 0, 4);

function isDepleted(g, t) {
  if (t.owner < 0) return false;
  if (g.capped(t)) return true;
  return t.level >= g.maxLevel;
}

function incomeAndRent(g, owner) {
  let income = 0, best = 0, count = 0, levels = 0, developed = 0, guarded = 0;
  for (const t of g.lots) {
    if (t.owner !== owner) continue;
    const r = g.rent(t);
    count++; levels += t.level; if (t.level > 0) developed++;
    income += r; if (r > best) best = r;
    if (g.guarded(t)) guarded++;
  }
  return { income, best, count, levels, developed, guarded };
}

function propGroups(g) {
  const groups = new Map();
  for (const t of g.lots) {
    if (t.type !== 'prop') continue;
    if (!groups.has(t.group)) groups.set(t.group, g.group(t));
  }
  return [...groups.values()];
}

export function stateFeatures(g, actor) {
  const p = g.players[actor];
  const scale = g.std ? 60000 : 10000;
  const unit = g.std ? 6000 : 2000;
  const mine = g.mine(p);
  const own = incomeAndRent(g, actor);
  const rivals = g.alive.filter((q) => q.i !== actor);
  const worth = g.worth(p);
  const recovery = g.recovery(p);
  const rule = g.m.landmarks;
  const landmarks = g.landmarkIds(p).length;
  const required = rule?.required ?? 1;
  const days = rule?.days ?? 1;
  const holdFrac = p.heldSince != null ? clamp((g.round - p.heldSince) / days, 0, 1.5) : 0;
  const groups = propGroups(g);
  const fullOwn = groups.filter((xs) => xs.length > 0 && xs.every((t) => t.owner === actor)).length;
  const tpos = g.lot(p.pos);
  const vals = [];
  vals.push(1);
  vals.push(normPos(g.round, 100));
  vals.push(clamp(g.duelRound > 0 ? g.round / g.duelRound : g.round / 200, 0, 2));
  vals.push(g.duel > 0 ? 1 : 0);
  vals.push(g.duel > 0 ? normPos(g.duel, 50) : 0);
  vals.push(clamp((g.mult || 1) - 1, 0, 5));
  vals.push(g.duel > 0 ? (g.growthEvery - ((g.duel - 1) % g.growthEvery)) / g.growthEvery : 1);
  vals.push(g.final ? 1 : 0);
  vals.push(rivals.length / Math.max(1, g.players.length));
  vals.push(normPos(rivals.length, 5));
  vals.push(normPos(g.players.length, 5));
  vals.push(norm(p.cash, scale));
  vals.push(Math.log1p(Math.max(0, p.cash)) / Math.log1p(scale * 4));
  vals.push(norm(p.debt, scale));
  vals.push(clamp(p.borrowed / Math.max(1, g.creditLimit), 0, 3));
  vals.push(clamp((g.creditLimit - p.borrowed) / Math.max(1, g.creditLimit), -2, 1));
  vals.push(normPos(p.skip, 4));
  vals.push(normPos(p.slow, 2));
  vals.push(normPos(p.jailed, 2));
  vals.push(p.items.length / 5);
  vals.push(new Set(p.items).size / 5);
  vals.push(normPos(mine.length, 10));
  vals.push(normPos(own.levels, 20));
  vals.push(normPos(own.developed, 10));
  vals.push(norm(worth, scale));
  vals.push(Math.log1p(Math.max(0, worth)) / Math.log1p(scale * 4));
  vals.push(norm(recovery, scale));
  vals.push(normPos(landmarks, Math.max(1, required)));
  vals.push(clamp(landmarks / Math.max(1, required), 0, 2));
  vals.push(holdFrac);
  vals.push(rule && landmarks >= rule.required ? 1 : 0);
  vals.push(normPos(own.guarded, Math.max(1, required)));
  vals.push(norm(own.income, scale));
  vals.push(norm(own.best, scale));
  vals.push(groups.length ? fullOwn / groups.length : 0);
  vals.push(clamp(p.pos / Math.max(1, g.lots.length), 0, 2));
  vals.push(tpos.owner === actor ? 1 : 0);
  vals.push(tpos.owner >= 0 && tpos.owner !== actor ? 1 : 0);
  vals.push(norm(g.rent(tpos), scale));
  vals.push(clamp(tpos.level / Math.max(1, g.maxLevel), 0, 1));
  vals.push(norm(tpos.price, scale));

  let cashSum = 0, cashMax = 0, worthMax = 0, propSum = 0, levelSum = 0;
  let threatMax = 0, threatSum = 0, lmMax = 0, ready = 0, skipping = 0, slowed = 0;
  for (const q of rivals) {
    const qm = g.mine(q);
    const qw = g.worth(q);
    const qi = incomeAndRent(g, q.i);
    const qlm = g.landmarkIds(q).length;
    cashSum += q.cash; cashMax = Math.max(cashMax, q.cash); worthMax = Math.max(worthMax, qw);
    propSum += qm.length; levelSum += qi.levels;
    threatMax = Math.max(threatMax, qi.best); threatSum += qi.income;
    lmMax = Math.max(lmMax, qlm); if (rule && qlm >= rule.required) ready++;
    if (q.skip) skipping++; if (q.slow) slowed++;
  }
  const rc = Math.max(1, rivals.length);
  vals.push(norm(cashSum / rc, scale));
  vals.push(norm(cashMax, scale));
  vals.push(norm(worthMax, scale));
  vals.push(normPos(propSum / rc, 10));
  vals.push(normPos(levelSum / rc, 20));
  vals.push(norm(threatMax, scale));
  vals.push(norm(threatSum, scale));
  vals.push(normPos(lmMax, Math.max(1, required)));
  vals.push(rivals.length ? ready / rivals.length : 0);
  vals.push(rivals.length ? skipping / rivals.length : 0);
  vals.push(rivals.length ? slowed / rivals.length : 0);
  const denom = Math.max(1, g.alive.length - 1);
  vals.push(rivals.filter((q) => q.cash > p.cash).length / denom);
  vals.push(rivals.filter((q) => g.worth(q) > worth).length / denom);
  const ownable = g.lots.filter((t) => t.price > 0);
  const od = Math.max(1, ownable.length);
  vals.push(ownable.filter((t) => t.owner < 0).length / od);
  vals.push(ownable.filter((t) => t.owner >= 0 && t.owner !== actor).length / od);
  const hand = new Set(p.items);
  for (const k of CARD_KEYS) vals.push(hand.has(k) ? 1 : 0);
  if (vals.length !== STATE_NAMES.length) throw new Error('State feature schema drift');
  return Float32Array.from(vals);
}

function classify(g, actor, text, options) {
  const vals = new Set(options.map((o) => o.value));
  const labels = new Set(options.map((o) => o.label));
  const cardFromPrompt = () => {
    const prefix = text.split(' · ')[0];
    return CARD_BY_NAME[prefix] || null;
  };
  const incoming = () => CARD_KEYS.find((k) => text.includes(CARD_NAMES[k])) || null;
  if (vals.has('roll')) return { category: 'roll_menu' };
  if (text.startsWith('遥控骰子')) return { category: 'remote_route' };
  if (text === '翻一张事件卡') return { category: 'blind_event' };
  if (text.startsWith('商店 · 剩')) return { category: 'shop_offer' };
  if (labels.has('不要新牌')) return { category: 'swap_offer', incoming: incoming(), shop: text.startsWith('商店') };
  if (labels.has('买下')) return { category: 'buy' };
  if (labels.has('政变')) return { category: 'coup' };
  if (text.includes('先变卖哪处')) return { category: 'sale_choice' };
  if (text.includes('银行可借')) {
    const m = text.match(/\$([\d,]+)/);
    return { category: 'loan', amount: m ? Number(m[1].replaceAll(',', '')) : 0 };
  }
  if (labels.has('盖房') || labels.has('加盖') || text.includes('加盖 ')) return { category: 'build' };
  if (vals.has('商业中心') || vals.has('大饭店')) return { category: 'construct' };
  if (labels.has('付钱') || (vals.has('free') && text.includes('租金'))) return { category: 'rent_response' };
  if (text.includes('选择路线 · ')) {
    const m = text.match(/选择路线 · (\d+) 步/);
    return { category: 'fork', steps: m ? Number(m[1]) : 0 };
  }
  if (text.includes('路障 · 选择') && text.includes('前方的格子')) return { category: 'block_dest' };
  if (text.startsWith('怪兽 ·')) return { category: 'monster_target' };
  if (vals.has('pardon') || vals.has('revenge') || [...labels].some((l) => l.startsWith('嫁祸给'))) return { category: 'defense' };
  if (text.includes(' · 选择对象') || text.includes(' · 选择对手')) return { category: 'card_target', cardKey: cardFromPrompt() };
  return { category: 'unknown' };
}

function fillTile(v, g, actor, t, nextRent = 0, groupSelfOverride = null) {
  if (!t) return;
  v[ActionIndex.tile_owner_self] = t.owner === actor ? 1 : 0;
  v[ActionIndex.tile_owner_rival] = t.owner >= 0 && t.owner !== actor ? 1 : 0;
  v[ActionIndex.tile_owner_none] = t.owner < 0 ? 1 : 0;
  const scale = g.std ? 60000 : 10000;
  v[ActionIndex.tile_price_norm] = norm(t.price, scale);
  v[ActionIndex.tile_rent_norm] = norm(g.rent(t), scale);
  v[ActionIndex.tile_next_rent_norm] = norm(nextRent, scale);
  v[ActionIndex.tile_level_norm] = clamp(t.level / Math.max(1, g.maxLevel), 0, 1);
  const rule = g.m.landmarks;
  const isSite = !!(rule?.sites && Object.prototype.hasOwnProperty.call(rule.sites, t.i));
  v[ActionIndex.tile_landmark] = isSite ? 1 : 0;
  v[ActionIndex.tile_landmark_qualified] = isSite && t.level >= rule.level ? 1 : 0;
  if (t.type === 'prop') {
    const group = g.group(t);
    if (group?.length) {
      let self = 0, rivalBest = 0; const counts = new Map();
      for (const x of group) {
        if (x.owner === actor) self++;
        else if (x.owner >= 0) counts.set(x.owner, (counts.get(x.owner) || 0) + 1);
      }
      for (const c of counts.values()) rivalBest = Math.max(rivalBest, c);
      v[ActionIndex.group_self_fraction] = groupSelfOverride ?? self / group.length;
      v[ActionIndex.group_rival_fraction] = rivalBest / group.length;
    }
  }
}

function fillTarget(v, g, actor, id) {
  const q = g.players[id];
  if (!q || id == null || id < 0) return;
  const scale = g.std ? 60000 : 10000;
  const qm = g.mine(q);
  const threat = qm.reduce((best, t) => Math.max(best, g.rent(t)), 0);
  const rule = g.m.landmarks;
  v[ActionIndex.target_cash_norm] = norm(q.cash, scale);
  v[ActionIndex.target_property_norm] = normPos(qm.length, 10);
  v[ActionIndex.target_threat_norm] = norm(threat, scale);
  v[ActionIndex.target_landmark_norm] = normPos(g.landmarkIds(q).length, Math.max(1, rule?.required ?? 1));
  v[ActionIndex.target_disrupted] = (q.skip || q.slow || q.jailed) ? 1 : 0;
  v[ActionIndex.target_is_self] = id === actor ? 1 : 0;
  v[ActionIndex.target_skip_norm] = normPos(q.skip, 4);
  v[ActionIndex.target_slow_norm] = normPos(q.slow, 2);
}

function nextOwnedRent(g, t, actor) {
  if (!t || t.owner !== actor || isDepleted(g, t)) return 0;
  if (!['prop', 'big'].includes(t.type) || t.level >= g.maxLevel) return g.rent(t);
  if (t.type === 'big') return g.rent({ ...t, building: t.building || '商业中心' }, 1, actor, t.level + 1);
  return g.rent(t, 1, actor, t.level + 1);
}

function routeSummary(g, actor, path, steps) {
  const p = g.players[actor];
  const end = g.lot(path[path.length - 1]);
  const funds = g.routeFunds(p, path);
  const gain = funds.reward + funds.interest + (path.includes(0) ? g.bonus : 0);
  let risk = 0;
  if (end.price > 0 && end.owner >= 0 && end.owner !== actor && !g.allied(p, g.players[end.owner])) {
    const raw = g.rent(end, steps) * (end.building === '商业中心' ? 3 : 1);
    risk = Math.max(0, g.collectibleRent(p, raw));
  }
  return { end, gain, risk, path };
}

function mobilitySummary(g, actor) {
  const p = g.players[actor];
  const scale = g.std ? 60000 : 10000;
  let gain = 0, risk = 0, stepsAvg = 0, mass = 0;
  if (p.slow) {
    for (const path of g.paths(p, 1)) {
      const r = routeSummary(g, actor, path, 1);
      gain += r.gain; risk += r.risk; mass++;
    }
    return { gain: gain / Math.max(1, mass), risk: risk / Math.max(1, mass), steps: 1 };
  }
  for (let s = 2; s <= 12; s++) {
    const w = (6 - Math.abs(7 - s)) / 36;
    const paths = g.paths(p, s);
    let gs = 0, rs = 0;
    for (const path of paths) { const r = routeSummary(g, actor, path, s); gs += r.gain; rs += r.risk; }
    const c = Math.max(1, paths.length);
    gain += w * gs / c; risk += w * rs / c; stepsAvg += w * s; mass += w;
  }
  return { gain: gain / Math.max(1, mass), risk: risk / Math.max(1, mass), steps: stepsAvg / Math.max(1, mass) };
}

function markCard(v, key) { if (key && ActionIndex['card_' + key] != null) v[ActionIndex['card_' + key]] = 1; }
function markDecline(v) { v[ActionIndex.type_decline] = 1; }

export function buildDecision(g, actor, { text, options }) {
  const p = g.players[actor];
  const scale = g.std ? 60000 : 10000;
  const unit = g.std ? 6000 : 2000;
  const state = stateFeatures(g, actor);
  const ctx = classify(g, actor, text, options);
  const posTile = g.lot(p.pos);
  const rivalMine = posTile.owner >= 0 && posTile.owner !== actor;
  let mobility = null;
  const candidates = [];
  const nopts = Math.max(1, options.length);

  for (const opt of options) {
    const value = opt.value;
    const label = opt.label;
    const v = new Float64Array(ACTION_DIM);
    v[ActionIndex.bias] = 1;
    const numVal = typeof value === 'number' ? value : NaN;
    if (Number.isFinite(numVal)) v[ActionIndex.value_norm] = clamp(numVal / Math.max(1, nopts), -1, 1);
    let cashAfter = p.cash;
    let worthDelta = 0;
    const cat = ctx.category;

    if (cat === 'roll_menu') {
      if (value === 'roll') {
        v[ActionIndex.type_roll] = 1; v[ActionIndex.type_finish] = 1; v[ActionIndex.value_norm] = 0;
        if (!mobility) mobility = mobilitySummary(g, actor);
        v[ActionIndex.route_reward_norm] = norm(mobility.gain, scale);
        v[ActionIndex.route_risk_norm] = norm(mobility.risk, scale);
        v[ActionIndex.route_length_norm] = clamp(mobility.steps / 12, 0, 1);
        v[ActionIndex.action_cost_norm] = norm(mobility.risk, scale);
        v[ActionIndex.immediate_gain_norm] = norm(mobility.gain, scale);
        v[ActionIndex.cash_after_norm] = norm(p.cash + mobility.gain - mobility.risk, scale);
        v[ActionIndex.worth_delta_norm] = norm(mobility.gain - mobility.risk, scale);
      } else if (CARD_SET.has(value)) {
        v[ActionIndex.type_card_use] = 1; v[ActionIndex.value_norm] = 0; markCard(v, value);
        v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      } else { v[ActionIndex.type_other] = 1; v[ActionIndex.cash_after_norm] = norm(p.cash, scale); }
    } else if (cat === 'remote_route' || cat === 'fork') {
      v[ActionIndex.type_route] = 1;
      let steps = 0, index = 0;
      if (cat === 'remote_route' && typeof value === 'string') {
        const bits = value.split('/').map(Number); steps = bits[0] || 0; index = bits[1] || 0;
        v[ActionIndex.value_norm] = clamp(steps / 12, 0, 1);
      } else if (cat === 'fork') {
        steps = ctx.steps || 0; index = Number.isInteger(numVal) ? numVal : 0;
        v[ActionIndex.value_norm] = clamp(index / Math.max(1, nopts - 1), -1, 1);
      } else {
        if (value === 0 || value === '0') markDecline(v);
        v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      }
      if (cat === 'remote_route' && (value === 0 || value === '0')) {
        v[ActionIndex.type_route] = 0; markDecline(v);
        v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      } else {
        const paths = g.paths(p, steps);
        const path = paths[index];
        if (path?.length) {
          const r = routeSummary(g, actor, path, steps);
          const next = nextOwnedRent(g, r.end, actor);
          fillTile(v, g, actor, r.end, next);
          v[ActionIndex.route_reward_norm] = norm(r.gain, scale);
          v[ActionIndex.route_risk_norm] = norm(r.risk, scale);
          v[ActionIndex.route_length_norm] = clamp(path.length / Math.max(1, g.duelRound || 100), 0, 1);
          v[ActionIndex.action_cost_norm] = norm(r.risk, scale);
          v[ActionIndex.immediate_gain_norm] = norm(r.gain, scale);
          v[ActionIndex.worth_delta_norm] = norm(r.gain - r.risk, scale);
          cashAfter = p.cash + r.gain - r.risk;
          if (r.end.owner === actor && next > 0) {
            v[ActionIndex.income_delta_norm] = norm(next - g.rent(r.end), scale);
            if (p.cash + r.gain >= g.cost(r.end)) v[ActionIndex.level_delta] = 1;
          }
        }
        v[ActionIndex.cash_after_norm] = norm(cashAfter, scale);
      }
    } else if (cat === 'blind_event') {
      v[ActionIndex.type_blind_event] = 1; v[ActionIndex.value_norm] = 0; v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      v[ActionIndex.action_cost_norm] = norm(unit, scale);
    } else if (cat === 'shop_offer') {
      if (value === 0 || value === '0') {
        v[ActionIndex.type_finish] = 1; v[ActionIndex.value_norm] = 0; v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      } else if (CARD_SET.has(value)) {
        v[ActionIndex.type_shop_card] = 1; markCard(v, value);
        const cost = g.cardPrice(value);
        v[ActionIndex.action_cost_norm] = norm(cost, scale); v[ActionIndex.immediate_gain_norm] = -norm(cost, scale);
        v[ActionIndex.worth_delta_norm] = -norm(cost, scale);
        v[ActionIndex.cash_after_norm] = norm(p.cash - cost, scale);
        v[ActionIndex.prop_count_delta] = 0;
      } else { v[ActionIndex.type_other] = 1; v[ActionIndex.cash_after_norm] = norm(p.cash, scale); }
    } else if (cat === 'swap_offer') {
      markCard(v, ctx.incoming);
      if (numVal >= 0 && Number.isInteger(value) && value < p.items.length) {
        v[ActionIndex.type_swap_accept] = 1;
        const m = ctx.shop ? text.match(/\$([\d,]+)/) : null;
        const cost = m ? Number(m[1].replaceAll(',', '')) : 0;
        v[ActionIndex.action_cost_norm] = norm(cost, scale); v[ActionIndex.immediate_gain_norm] = -norm(cost, scale);
        v[ActionIndex.cash_after_norm] = norm(p.cash - cost, scale); v[ActionIndex.worth_delta_norm] = -norm(cost, scale);
      } else {
        markDecline(v); v[ActionIndex.value_norm] = -1; v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      }
    } else if (cat === 'buy') {
      const t = posTile;
      const group = t.type === 'prop' ? g.group(t) : null;
      const groupBefore = group?.length ? group.filter((x) => x.owner === actor).length / group.length : 0;
      if (label === '买下' || value === 1) {
        v[ActionIndex.type_buy] = 1;
        const price = g.price(t); const after = p.cash >= price ? p.cash - price : p.cash;
        v[ActionIndex.action_cost_norm] = norm(price, scale); v[ActionIndex.immediate_gain_norm] = -norm(price, scale);
        v[ActionIndex.cash_after_norm] = norm(after, scale);
        v[ActionIndex.prop_count_delta] = 1;
        const next = g.rent(t, 1, actor, 0);
        v[ActionIndex.income_delta_norm] = norm(next, scale);
        const gs = group?.length ? (group.filter((x) => x.owner === actor).length + 1) / group.length : 0;
        fillTile(v, g, actor, t, next, gs);
      } else {
        markDecline(v); v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
        fillTile(v, g, actor, t, 0, groupBefore);
      }
    } else if (cat === 'coup') {
      const t = posTile;
      fillTile(v, g, actor, t, g.rent(t, 1, actor, t.level));
      if (label === '政变' || value === 1) {
        v[ActionIndex.type_card_use] = 1; v[ActionIndex.type_target] = 1; markCard(v, 'coup');
        const cost = g.coupPrice(t); const after = p.cash - cost;
        v[ActionIndex.action_cost_norm] = norm(cost, scale); v[ActionIndex.immediate_gain_norm] = -norm(cost, scale);
        v[ActionIndex.cash_after_norm] = norm(after, scale);
        v[ActionIndex.worth_delta_norm] = norm(g.rent(t, 1, actor, t.level) + g.cost(t), scale);
        v[ActionIndex.prop_count_delta] = 1; v[ActionIndex.level_delta] = t.level;
        v[ActionIndex.income_delta_norm] = norm(g.rent(t, 1, actor, t.level), scale);
        v[ActionIndex.tile_owner_self] = 1; v[ActionIndex.tile_owner_rival] = 0;
      } else {
        markDecline(v); v[ActionIndex.cash_after_norm] = norm(p.cash, scale); v[ActionIndex.action_cost_norm] = norm(g.collectibleRent(p, g.rent(t, 1, actor, t.level)), scale);
      }
    } else if (cat === 'build' || cat === 'construct') {
      const t = posTile;
      const cost = g.cost(t);
      const old = g.rent(t);
      if (value === 0 || label === '不盖' || label === '不盖') {
        markDecline(v); v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
        fillTile(v, g, actor, t, nextOwnedRent(g, t, actor));
      } else {
        v[cat === 'build' ? ActionIndex.type_build : ActionIndex.type_construct] = 1;
        const nl = t.level + 1;
        const nr = t.type === 'big' && t.owner === actor
          ? g.rent({ ...t, building: value }, 1, actor, nl)
          : t.type === 'big' && t.owner < 0 ? g.rent({ ...t, building: value }, 1, actor, nl)
          : g.rent(t, 1, actor, nl);
        v[ActionIndex.action_cost_norm] = norm(cost, scale); v[ActionIndex.immediate_gain_norm] = -norm(cost, scale);
        v[ActionIndex.cash_after_norm] = norm(p.cash - cost, scale);
        v[ActionIndex.level_delta] = 1; v[ActionIndex.income_delta_norm] = norm(nr - old, scale);
        fillTile(v, g, actor, t, nr);
        v[ActionIndex.tile_owner_self] = 1; v[ActionIndex.tile_owner_rival] = 0; v[ActionIndex.tile_owner_none] = 0;
      }
    } else if (cat === 'rent_response') {
      const t = posTile;
      const raw = g.rent(t, 1) * (t.building === '商业中心' ? 3 : 1);
      const due = rivalMine ? Math.max(0, g.collectibleRent(p, raw)) : 0;
      fillTile(v, g, actor, t, 0);
      v[ActionIndex.type_rent_response] = 1;
      v[ActionIndex.rent_paid_norm] = 0;
      if (value === 'free') {
        markCard(v, 'free'); v[ActionIndex.rent_relief_norm] = norm(due, scale);
        v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      } else if (typeof value === 'number' && value >= 0) {
        markCard(v, 'redirect'); v[ActionIndex.type_target] = 1; fillTarget(v, g, actor, value);
        v[ActionIndex.rent_relief_norm] = norm(due, scale); v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      } else {
        v[ActionIndex.rent_paid_norm] = norm(due, scale); v[ActionIndex.action_cost_norm] = norm(due, scale);
        v[ActionIndex.immediate_gain_norm] = -norm(due, scale); v[ActionIndex.worth_delta_norm] = -norm(due, scale);
        v[ActionIndex.cash_after_norm] = norm(p.cash - due, scale);
      }
    } else if (cat === 'card_target' || cat === 'monster_target' || cat === 'block_dest') {
      const key = ctx.cardKey || (cat === 'monster_target' ? 'monster' : 'block');
      markCard(v, key);
      if (cat === 'card_target') {
        if (typeof value === 'number' && value >= 0) {
          v[ActionIndex.type_target] = 1; v[ActionIndex.type_card_use] = 1; fillTarget(v, g, actor, value);
          v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
        } else { markDecline(v); v[ActionIndex.cash_after_norm] = norm(p.cash, scale); }
      } else if (typeof value === 'number' && value >= 0 && g.lots[value]) {
        v[ActionIndex.type_target] = 1; v[ActionIndex.type_card_use] = 1;
        const t = g.lots[value]; fillTile(v, g, actor, t, 0); fillTarget(v, g, actor, t.owner);
        v[ActionIndex.value_norm] = clamp(value / Math.max(1, g.lots.length), 0, 1);
        v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
      } else { markDecline(v); v[ActionIndex.cash_after_norm] = norm(p.cash, scale); }
    } else if (cat === 'defense') {
      v[ActionIndex.type_card_use] = 1;
      if (value === 'pardon') { markCard(v, 'pardon'); v[ActionIndex.escape_bankruptcy] = 1; }
      else if (value === 'revenge') { markCard(v, 'revenge'); v[ActionIndex.type_target] = 1; }
      else if (typeof value === 'number' && value >= 0) { markCard(v, 'redirect'); v[ActionIndex.type_target] = 1; fillTarget(v, g, actor, value); }
      else { markDecline(v); v[ActionIndex.type_card_use] = 0; }
      v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
    } else if (cat === 'loan') {
      v[ActionIndex.type_loan] = 1;
      if (value === 1) {
        v[ActionIndex.escape_bankruptcy] = 1; v[ActionIndex.immediate_gain_norm] = norm(ctx.amount, scale);
        v[ActionIndex.cash_after_norm] = norm(p.cash + ctx.amount, scale); v[ActionIndex.value_norm] = 1;
      } else { markDecline(v); v[ActionIndex.value_norm] = 0; v[ActionIndex.cash_after_norm] = norm(p.cash, scale); }
    } else if (cat === 'sale_choice') {
      v[ActionIndex.type_sale] = 1;
      if (typeof value === 'number' && value >= 0 && g.lots[value]) {
        const t = g.lots[value]; const stack = g.saleCosts(t);
        const refund = (stack.at(-1) || 0) / 2;
        v[ActionIndex.immediate_gain_norm] = norm(refund, scale); v[ActionIndex.cash_after_norm] = norm(p.cash + refund, scale);
        if (t.level > 0) v[ActionIndex.level_delta] = -1; else v[ActionIndex.prop_count_delta] = -1;
        fillTile(v, g, actor, t, 0);
      } else { v[ActionIndex.cash_after_norm] = norm(p.cash, scale); }
    } else {
      v[ActionIndex.type_other] = 1; v[ActionIndex.value_norm] = Number.isFinite(numVal) ? clamp(numVal / Math.max(1, nopts), -1, 1) : 0;
      if (label === '取消' || label === '放弃' || label === '不用' || label === '不要新牌' || label === '离开') markDecline(v);
      v[ActionIndex.cash_after_norm] = norm(p.cash, scale);
    }
    candidates.push({ value, x: Float32Array.from(v) });
  }
  return { actor, text, category: ctx.category, state, candidates };
}

export function decisionCategory(g, actor, text, options) {
  return classify(g, actor, text, options).category;
}

export function emptyActionVector() { return new Float32Array(ACTION_DIM); }
export function actionValueIndex() { return ActionIndex; }
