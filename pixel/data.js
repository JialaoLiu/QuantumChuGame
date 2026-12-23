// 所有数值都在这里，改平衡只动这个文件。
export const WORLD = {
  hp: 8, hpGrow: 10.4,          // 方块血量：正中间的，和往外每一档的倍率
  value: 1, valueGrow: 5,    // 像素价值，同上
  crystals: [4, 1.5],          // 每颗晶体的数量：基数、每档倍率
  crumble: .992                // 打掉这么多之后，剩下的自己塌
};
// 矿区颜色，从中间到外圈：[名字, 色相, 饱和度]
export const HUES = [['白', 205, 8], ['青', 178, 78], ['绿', 128, 62], ['黄', 48, 92], ['橙', 24, 92], ['粉', 330, 84], ['紫', 268, 82], ['蓝', 214, 92]];

// 价格只跟等级走，每级 ×1.38，只涨不降。每升 10 级火力翻一倍，方块血量按这个配过，总时长不变。
// from：全图进度到第几份（一共 12 份）开始卖；晚来的武器一级就跟得上，相当于每份 5 级
export const CURVE = { dmg: 1.14, cost: 1.38, jump: 2 };
const W = (from, unlock, c, base, o) => { const s = CURVE.dmg ** 5 * CURVE.jump ** .5; return { from, unlock, cost: c * WORLD.valueGrow ** (from - 1), base, raw: l => WEAPONS[o.id].base * s ** (from - 1) * CURVE.dmg ** (l - 1) * CURVE.jump ** Math.floor(l / 10), dmg: l => WEAPONS[o.id].raw(l) * LIFT[o.id](l), ...o }; };
// 同等级的武器要差不多强。后期石头硬、每秒打中的次数会变少，各自掉得不一样多，按 tools/weigh.mjs 实测补回来
const late = (from, k) => l => 1 + Math.max(0, l - from) * k;
export const LIFT = { laser: late(8, .05), missile: l => 1.5 + l * .03, arc: late(14, .03), ball: late(10, .06), rail: late(1, .06), beam: late(20, .035), hole: late(20, .012) };
export const WEAPONS = {};
for (const w of [
  W(1, 0,      14, 4,    { id: 'laser', name: '机炮', every: l => 1 / Math.min(5, 2.9 + l * .035), tip: '' }),
  W(1, 130,    16, 3.7,  { id: 'missile', name: '追踪导弹', every: () => 2.2, count: l => Math.min(6, 2 + Math.floor(l / 14)), radius: 1.7, tip: '齐射追踪，炸一片' }),
  W(2, 1100,   14, 5.1,  { id: 'arc', name: '连锁电弧', every: () => 1.1, count: l => Math.min(14, 4 + Math.floor(l / 6)), tip: '连着跳' }),
  W(3, 6000,   14, 4.9,  { id: 'ball', name: '弹球', every: () => .35, count: l => Math.min(5, 3 + Math.floor(l / 18)), tip: '环绕机身，撞矿反弹' }),
  W(4, 32000,  14, 9,    { id: 'rail', name: '轨道炮', every: l => Math.max(5.5, 7 - l * .03), tip: '一炮打穿一条线' }),
  W(5, 170000, 14, 1.15,  { id: 'beam', name: '聚能光束', every: () => .1, tip: '越照越烫' }),
  W(7, 6e6,  14, 1.8,   { id: 'hole', name: '矩阵', every: () => 18, size: l => Math.min(4.2, 2 + (l - 1) * .1), tip: '无视硬度，直接吞掉' })
]) WEAPONS[w.id] = w;
// 面板上的“威力”：单发伤害 × 实测一秒大概打中多少次，这样不同武器能直接比
export const REACH = { laser: 6.5, missile: 10, arc: 12.5, ball: 13, rail: 6, beam: 378, hole: 76 };
export const ESCORT = l => .022 + l * .004; // 一架僚机的火力是整机的百分之几，l 是编队火力的级数
export const CREW = { wing: 7, hunter: 2.3, drill: 6.6, bomb: 6.4, burn: 26 }; // 每架的轻重，按实测伤害调的。数量越少的越重，每一种配满都比前一种强一点，跟武器一样
export const cap = (id, layer) => Math.max(1, (layer - WEAPONS[id].from + 1) * 5);
export const cost = (id, l) => Math.ceil(WEAPONS[id].cost * CURVE.cost ** (l - 1));

// 科技树，花晶体。从上往下长，六列：无人机、火力、武器、强化、采集、精炼。at 是 [第几列, 第几行]，need 是前一个节点，gun 是要先有的武器，tier 越高越贵
export const ARMS = ['无人机', '火力', '武器', '强化', '采集', '精炼'];
export const GATE = { row: 4, need: 20 }; // 虚线画在第 4 行下面：上面合计点满 20 级，才能往下点
export const TECH = {
  root: { name: '启动', at: [2.5, 0], tier: 0, max: 1, cost: [2], icon: 'over', tip: '打开科技树' },
  wing: { name: '僚机', at: [0, 1], tier: 1, need: 'root', max: 4, cost: [5, 10, 24, 54], icon: 'wing', tip: '', val: l => `${l} 架` },
  hunter: { name: '激光无人机', at: [0, 2], tier: 2, need: 'wing', max: 4, cost: [4, 12, 29, 61], icon: 'hunter', tip: '', val: l => `${l} 架` },
  wingp: { name: '编队火力', at: [0, 3], tier: 2, need: 'hunter', max: 4, cost: [6, 13, 29, 64], icon: 'power', tip: '无人机火力', val: l => `+${Math.round(l * 18)}%` },
  drill: { name: '钻头无人机', at: [0, 4], tier: 2, need: 'wingp', max: 3, cost: [10, 26, 60], icon: 'drill', tip: '', val: l => `${l} 架` },
  swift: { name: '快手', at: [0, 5], tier: 3, need: 'drill', max: 4, cost: [6, 14, 30, 60], icon: 'combo', tip: '无人机射速', val: l => `+${l * 15}%` },
  bomb: { name: '爆破无人机', at: [0, 6], tier: 3, need: 'swift', max: 2, cost: [14, 40], icon: 'bomb', tip: '', val: l => `${l} 架` },
  splash: { name: '开花弹', at: [0, 7], tier: 3, need: 'bomb', max: 3, cost: [9, 23, 54], icon: 'splash', tip: '僚机和激光溅射', val: l => `${l} 块` },
  frost: { name: '冷冻无人机', at: [0, 8], tier: 3, need: 'splash', max: 1, cost: [32], icon: 'frost', tip: '冻过的方块受伤 ×2.5' },
  burn: { name: '燃烧无人机', at: [0, 9], tier: 4, need: 'frost', max: 1, cost: [30], icon: 'burn', tip: '一直烧到碎' },
  power: { name: '过量充能', at: [1, 1], tier: 1, need: 'root', max: 5, cost: [3, 4, 9, 16, 33], icon: 'power', tip: '所有伤害', val: l => `×${(1.3 ** l).toFixed(2)}` },
  crit: { name: '弱点', at: [1, 2], tier: 2, need: 'power', max: 5, cost: [4, 9, 19, 40, 77], icon: 'crit', tip: '暴击，伤害 ×4', val: l => `概率 ${l * 8}%` },
  over: { name: '过载', at: [1, 3], tier: 2, need: 'crit', max: 5, cost: [4, 7, 14, 29, 58], icon: 'over', tip: '射速 ×2.5', val: l => `持续 ${5 + Math.max(1, l) * 5} 秒` },
  exec: { name: '处决', at: [1, 4], tier: 3, need: 'over', max: 3, cost: [8, 21, 47], icon: 'exec', tip: '残血直接击碎', val: l => `${l * 6}% 以下` },
  cool: { name: '快速冷却', at: [1, 5], tier: 3, need: 'exec', max: 3, cost: [11, 25, 51], icon: 'cool', tip: '过载冷却', val: l => `${60 - l * 12} 秒` },
  combo: { name: '连击', at: [1, 6], tier: 3, need: 'cool', max: 3, cost: [9, 23, 51], icon: 'combo', tip: '连着打碎，越打越疼', val: l => `最多 +${l * 20}%` },
  auto: { name: '自动过载', at: [1, 7], tier: 4, need: 'combo', max: 1, cost: [23], icon: 'over', tip: '过载好了自己开' },
  chain: { name: '连锁崩塌', at: [1, 8], tier: 4, need: 'auto', max: 3, cost: [10, 25, 58], icon: 'chain', tip: '击碎时引爆周围', val: l => `概率 ${l * 4}%` },
  split: { name: '分裂弹', at: [2, 1], tier: 1, need: 'root', gun: 'laser', max: 2, cost: [4, 14], icon: 'laser', tip: '机炮多打一发', val: l => `+${l}` },
  cluster: { name: '重型弹头', at: [2, 2], tier: 2, need: 'split', gun: 'missile', max: 3, cost: [5, 13, 31], icon: 'missile', tip: '导弹范围', val: l => `+${l * 18}%` },
  conduct: { name: '超导', at: [2, 3], tier: 1, need: 'cluster', gun: 'arc', max: 3, cost: [6, 15, 36], icon: 'arc', tip: '电弧多跳', val: l => `+${l * 3} 下` },
  balls: { name: '多重弹球', at: [2, 4], tier: 2, need: 'conduct', gun: 'ball', max: 3, cost: [8, 19, 44], icon: 'ball', tip: '弹球数量', val: l => `+${l}` },
  twin: { name: '宽轨', at: [2, 5], tier: 3, need: 'balls', gun: 'rail', max: 2, cost: [14, 40], icon: 'rail', tip: '轨道炮宽度', val: l => `${1 + l} 倍` },
  quick: { name: '蓄势', at: [2, 6], tier: 3, need: 'twin', max: 3, cost: [8, 20, 44], icon: 'cool', tip: '觉醒冷却', val: l => `×${(.92 ** l).toFixed(2)}` },
  heat: { name: '预热线圈', at: [2, 7], tier: 3, need: 'quick', gun: 'beam', max: 3, cost: [14, 34, 71], icon: 'beam', tip: '光束热透后伤害', val: l => `×${(3 + l * .6).toFixed(1)}` },
  horizon: { name: '快速重构', at: [2, 8], tier: 3, need: 'heat', gun: 'hole', max: 3, cost: [17, 40, 77], icon: 'hole', tip: '矩阵冷却', val: l => `${(18 * .85 ** l).toFixed(1)} 秒` },
  focus: { name: '连射', at: [3, 1], tier: 2, need: 'root', gun: 'laser', max: 4, cost: [4, 9, 20, 42], icon: 'combo', tip: '机炮射速', val: l => `+${l * 12}%` },
  pierce: { name: '穿甲', at: [3, 2], tier: 2, need: 'focus', gun: 'laser', max: 3, cost: [9, 22, 48], icon: 'laser', tip: '机炮打穿方块', val: l => `${l} 块` },
  salvo: { name: '多弹仓', at: [3, 3], tier: 2, need: 'pierce', gun: 'missile', max: 3, cost: [8, 20, 45], icon: 'missile', tip: '每次多打导弹', val: l => `+${l} 枚` },
  storm: { name: '雷暴', at: [3, 4], tier: 2, need: 'salvo', gun: 'arc', max: 3, cost: [7, 18, 40], icon: 'over', tip: '电弧冷却', val: l => `×${(.88 ** l).toFixed(2)}` },
  bouncy: { name: '弹力', at: [3, 5], tier: 3, need: 'storm', gun: 'ball', max: 4, cost: [9, 20, 42, 80], icon: 'speed', tip: '弹球速度', val: l => `+${l * 12}%` },
  might: { name: '觉醒强化', at: [3, 6], tier: 3, need: 'bouncy', max: 4, cost: [12, 26, 50, 90], icon: 'elem', tip: '觉醒伤害', val: l => `+${l * 20}%` },
  shatter: { name: '碎弹', at: [3, 7], tier: 3, need: 'might', gun: 'ball', max: 3, cost: [14, 32, 68], icon: 'splash', tip: '弹球撞击溅射', val: l => `${l} 块` },
  rapid: { name: '快速装填', at: [3, 8], tier: 4, need: 'shatter', gun: 'rail', max: 3, cost: [16, 36, 72], icon: 'speed', tip: '轨道炮冷却', val: l => `×${(.88 ** l).toFixed(2)}` },
  depth: { name: '熔深', at: [3, 9], tier: 4, need: 'rapid', gun: 'beam', max: 3, cost: [18, 40, 80], icon: 'beam', tip: '光束更粗更深', val: l => `+${l} 格` },
  mass: { name: '引力', at: [3, 10], tier: 4, need: 'depth', gun: 'hole', max: 3, cost: [20, 44, 88], icon: 'mag', tip: '矩阵半径', val: l => `+${(l * .3).toFixed(1)} 格` },
  drone: { name: '收集无人机', at: [4, 1], tier: 1, need: 'root', max: 4, cost: [2, 18, 30, 50], icon: 'drone', tip: '自动捡像素', val: l => `${l} 架` },
  mag: { name: '磁场', at: [4, 2], tier: 2, need: 'drone', max: 4, cost: [3, 6, 13, 27], icon: 'mag', tip: '拾取范围', val: l => `×${(1.35 ** l).toFixed(2)}` },
  value: { name: '提纯', at: [4, 3], tier: 2, need: 'mag', max: 5, cost: [4, 6, 13, 27, 54], icon: 'value', tip: '像素价值', val: l => `×${(1.25 ** l).toFixed(2)}` },
  speed: { name: '推进器', at: [4, 4], tier: 3, need: 'value', max: 4, cost: [5, 8, 16, 34], icon: 'speed', tip: '飞机速度', val: l => `×${(1.2 ** l).toFixed(2)}` },
  carry: { name: '原矿搬运', at: [4, 5], tier: 3, need: 'speed', max: 1, cost: [14], icon: 'hold', tip: '收集无人机帮忙运原矿' },
  cargo: { name: '货运', at: [4, 6], tier: 3, need: 'carry', max: 3, cost: [6, 15, 34], icon: 'hold', tip: '无人机一趟多运', val: l => `${12 + l * 8} 块` },
  lucky: { name: '幸运块', at: [4, 7], tier: 3, need: 'cargo', max: 3, cost: [6, 16, 38], icon: 'lucky', tip: '掉落 5 倍像素', val: l => `概率 ${l * 4}%` },
  jackpot: { name: '大奖', at: [4, 8], tier: 4, need: 'lucky', max: 3, cost: [12, 28, 58], icon: 'star', tip: '幸运块倍率', val: l => `${5 + l * 3} 倍` },
  hold: { name: '大机舱', at: [5, 1], tier: 1, need: 'root', max: 4, cost: [3, 8, 18, 38], icon: 'hold', tip: '机舱多装', val: l => `+${l * 6} 块` },
  smelt: { name: '高温炉', at: [5, 2], tier: 2, need: 'hold', max: 3, cost: [5, 13, 30], icon: 'smelt', tip: '一炉炼', val: l => `${10 + l * 10} 块` },
  elem: { name: '元素共鸣', at: [5, 3], tier: 2, need: 'smelt', max: 3, cost: [6, 14, 36], icon: 'elem', tip: '元素核范围', val: l => `+${l}` },
  gem: { name: '切割工艺', at: [5, 4], tier: 3, need: 'elem', max: 3, cost: [11, 27, 58], icon: 'gem', tip: '晶簇产出', val: l => `+${l * 20}%` },
  star: { name: '双星', at: [5, 5], tier: 3, need: 'gem', max: 3, cost: [14, 32, 66], icon: 'star', tip: '星核多掉一颗', val: l => `概率 ${l * 25}%` },
  bounty: { name: '清片奖励', at: [5, 6], tier: 4, need: 'star', max: 3, cost: [10, 24, 50], icon: 'gem', tip: '清片晶体', val: l => `+${l * 50}%` },
  rich: { name: '富矿', at: [5, 7], tier: 3, need: 'bounty', max: 3, cost: [12, 29, 61], icon: 'elem', tip: '立刻变出晶簇和元素核', val: l => `${l} 次` },
  twice: { name: '余震', at: [5, 8], tier: 4, need: 'rich', max: 3, cost: [14, 32, 66], icon: 'elem', tip: '元素核连爆两次', val: l => `概率 ${l * 20}%` },
  core: { name: '核心', at: [2.5, 11.2], tier: 0, needs: ['burn', 'chain', 'horizon', 'mass', 'jackpot', 'twice'], max: 999, cost: l => 900 * 1.35 ** l, icon: 'core', tip: '所有伤害', val: l => `+${l * 20}%` }
};
for (const k in TECH) if (Array.isArray(TECH[k].cost)) TECH[k].cost = TECH[k].cost.map(c => Math.round(c * [1, 2, 5, 22, 65][TECH[k].tier])); // 越靠外越贵
// 觉醒：每把武器一招，隔 every 秒自己放一次。花星核，每片色块中间埋着一颗。size 的意思各不相同：发数、枚数、跳数、甩多远、几个方向、多长、多大
export const AWAKE_AT = 12; // 武器到多少级能觉醒
// sec：一次放出整机多少秒的火力，全用来当场打碎方块
export const AWAKE = {
  laser:   { name: '弹雨', cost: [1, 3, 12], every: l => 17 - l, sec: l => 3 + l * 2, size: l => 48 + l * 24, tip: '环形喷射穿透弹', val: l => `${48 + l * 24} 发` },
  missile: { name: '弹幕', cost: [1, 3, 12], every: l => 25 - l, sec: l => 5 + l * 3, size: l => 12 + l * 4, tip: '', val: l => `${12 + l * 4} 枚` },
  arc:     { name: '乱雷', cost: [2, 6, 24], every: l => 23 - l, sec: l => 5 + l * 3, size: l => 20 + l * 10, tip: '劈中即碎', val: l => `跳 ${20 + l * 10} 下` },
  ball:    { name: '闪击', cost: [2, 6, 24], every: l => 27 - l, sec: l => 5.5 + l, size: l => 2 + l, tip: '超高速反弹', val: l => `${2 + l} 颗` },
  rail:    { name: '充能炮', cost: [3, 9, 36], every: l => 27 - l * 2, sec: l => 8 + l * 6, size: () => 1, tip: '蓄力轰出大坑', val: l => `威力 ${8 + l * 6}` },
  beam:    { name: '贯穿', cost: [3, 9, 36], every: l => 31 - l * 2, sec: l => 12 + l * 6, size: l => 1 + l * 2, tip: '蓄力，横贯全屏', val: l => `宽 ${1 + l * 2} 格` },
  hole:    { name: '巨型矩阵', cost: [4, 12, 48], every: () => 45, sec: () => 0, size: l => 4.4 + l * .3, tip: '', val: l => `半径 ${(4.4 + l * .3).toFixed(1)} 格` }
};
// 精炼台：打碎矿脉得原矿，装进机舱，运到台子上慢慢炼成晶体。升级花像素：装得多、出得多、炼得快
export const MILL = { price: l => Math.ceil(50 * 3.6 ** l), hold: l => 14 + l * 4, rate: l => 1 + l * .08, time: l => 9 / (1 + l * .05), ore: w => .5 * 1.35 ** w };
// 重生后永久保留，花白光
export const PERM = {
  dmg:   { name: '白热', max: 20, cost: l => 4 + 4 * l, tip: '所有伤害', val: l => `×${(1.35 ** l).toFixed(2)}` },
  val:   { name: '折射', max: 20, cost: l => 2 + 2 * l, tip: '像素价值', val: l => `×${(1.4 ** l).toFixed(1)}` },
  start: { name: '先遣队', max: 2, cost: l => 3 + l * 4, tip: '开局自带僚机', val: l => `${l} 架` },
  auto:  { name: '自动升级', max: 1, cost: () => 6, tip: '自动升最便宜的武器', val: l => l ? '开' : '关' },
  recall:{ name: '觉醒记忆', max: 1, cost: () => 10, tip: '重生保留觉醒，回到 1 级', val: l => l ? '开' : '关' },
  keep:  { name: '武器记忆', max: 1, cost: () => 8, tip: '重生保留武器', val: l => l ? '开' : '关' },
  study: { name: '自动研发', max: 1, cost: () => 12, tip: '自动点最便宜的科技', val: l => l ? '开' : '关' }
};
// 重生时三选一，永久保留，选过的还能再选，一层层叠上去（每种最多 FATE_MAX 层）。val 说明叠到第 n 层是多少
export const FATE_MAX = 3;
export const FATES = {
  geode: { name: '晶洞', tip: '', val: n => `晶簇 +${n * 60}%` },
  storm: { name: '元素风暴', tip: '', val: n => `元素核 +${n * 100}%` },
  veins: { name: '富脉', tip: '', val: n => `矿脉 +${[0, 55, 110, 170][n]}%` },
  echo:  { name: '回响', tip: '觉醒放完再来一次', val: n => `概率 ${n * 25}%` },
  loose: { name: '松土', tip: '', val: n => `血量 ×${(.8 ** n).toFixed(2)}` },
  gold:  { name: '淘金热', tip: '', val: n => `像素 ×${(1.4 ** n).toFixed(1)}` },
  swarm: { name: '蜂群', tip: '开局自带激光无人机', val: n => `${n} 架` },
  rage:  { name: '狂热', tip: '6 级就能觉醒', val: n => `觉醒冷却 ×${(.82 ** n).toFixed(2)}` }
};
export const STEPS = 12;       // 全图进度分 12 份，武器开放和等级上限看这个
export const REBIRTH_AT = 4;   // 清掉 4/12（约 33%）后可以重生
export const lightFor = layer => layer < REBIRTH_AT ? 0 : Math.floor(3 * 1.45 ** (layer - REBIRTH_AT));
export const ELEMENTS = { 4: ['火', 14], 5: ['冰', 196], 6: ['雷', 52], 7: ['磁', 288] };
