// 所有数值都在这里，改平衡只动这个文件。
export const WORLD = {
  hp: 8, hpGrow: 9.2,          // 方块血量：正中间的，和往外每一档的倍率
  value: 1, valueGrow: 5,    // 像素价值，同上
  crystals: [4, 1.5],          // 每颗晶体的数量：基数、每档倍率
  crumble: .992                // 打掉这么多之后，剩下的自己塌
};
// 矿区颜色，从中间到外圈：[名字, 色相, 饱和度]
export const HUES = [['白', 205, 8], ['青', 178, 78], ['绿', 128, 62], ['黄', 48, 92], ['橙', 24, 92], ['粉', 330, 84], ['紫', 268, 82], ['蓝', 214, 92]];

// 每把枪有等级上限，全图每清掉 1/12 就 +5 级，所以钱会流到每一把枪上，没有“只升一把”的玩法。
// from：全图进度到第几份开始卖。伤害每级 ×1.22，价格每级 ×1.38（五级正好 ×5，和像素价值同步）。
export const CURVE = { dmg: 1.22, cost: 1.38 };
const W = (from, unlock, c, base, o) => { const s = CURVE.dmg ** 5; return { from, unlock, cost: c * WORLD.valueGrow ** (from - 1), base, raw: l => WEAPONS[o.id].base * s ** (from - 1) * CURVE.dmg ** (l - 1), dmg: l => WEAPONS[o.id].raw(l) * LIFT[o.id](l), ...o }; };
// 同等级的武器要差不多强。后期石头硬、每秒打中的次数会变少，各自掉得不一样多，按 tools/weigh.mjs 实测补回来
const late = (from, k) => l => 1 + Math.max(0, l - from) * k;
export const LIFT = { laser: late(20, .008), missile: l => 1.5 + l * .03, arc: late(14, .03), ball: late(10, .11), rail: late(1, .06), beam: late(20, .035), hole: late(20, .012) };
export const WEAPONS = {};
for (const w of [
  W(1, 0,      14, 4,    { id: 'laser', name: '激光枪', every: l => 1 / Math.min(5, 2.9 + l * .035), tip: '单点连射，僚机也用它' }),
  W(1, 130,    16, 3.7,  { id: 'missile', name: '追踪导弹', every: () => 2.2, count: l => Math.min(6, 2 + Math.floor(l / 14)), radius: 1.7, tip: '一次几枚，炸一小片' }),
  W(2, 1100,   14, 5.1,  { id: 'arc', name: '连锁电弧', every: () => 1.1, count: l => Math.min(14, 4 + Math.floor(l / 6)), tip: '在矿里随机乱窜' }),
  W(3, 6000,   14, 4.9,  { id: 'ball', name: '弹球', every: () => .35, count: l => Math.min(5, 3 + Math.floor(l / 18)), tip: '绕着飞机荡，撞到矿就砸' }),
  W(4, 32000,  14, 7,    { id: 'rail', name: '轨道炮', every: l => Math.max(5.5, 7 - l * .03), tip: '一发实心重炮，从近到远连着打碎' }),
  W(5, 170000, 14, .42,  { id: 'beam', name: '聚能光束', every: () => .1, tip: '从外往里烧透一串，越照越烫' }),
  W(7, 6e6,  14, 1.8,   { id: 'hole', name: '矩阵', every: () => 18, size: l => Math.min(4.2, 2 + (l - 1) * .1), tip: '丢进矿堆，卷进去的全没，多硬都一样' })
]) WEAPONS[w.id] = w;
// 面板上的“威力”：单发伤害 × 实测一秒大概打中多少次，这样不同武器能直接比
export const REACH = { laser: 6.5, missile: 10, arc: 12.5, ball: 13, rail: 6, beam: 378, hole: 76 };
export const ESCORT = l => .022 + l * .004; // 一架僚机的火力是整机的百分之几，l 是编队火力的级数
export const CREW = { wing: 7, hunter: 2.3, drill: 6.6, bomb: 6.4, burn: 26 }; // 每架的轻重，按实测伤害调的。数量越少的越重，每一种配满都比前一种强一点，跟武器一样
export const cap = (id, layer) => Math.max(1, (layer - WEAPONS[id].from + 1) * 5);
// 软上限：超过之后每级 ×2.1，还买得到，但不划算
export const cost = (id, l, layer) => Math.ceil(WEAPONS[id].cost * CURVE.cost ** (l - 1) * (2.1 / CURVE.cost) ** Math.max(0, l - cap(id, layer) + 1));

// 科技树，花晶体。五列：僚机、火力、七把武器各自的改装、元素和晶体、收入。x、y 是界面里的位置，need 是前一个节点，gun 是要先有的武器。
// 从上往下长，六列各管一类：编队、火力、枪械、枪械强化、采集、精炼。at 是 [第几列, 第几行]，tier 越高越贵
export const TECH = {
  core: { name: '核心', at: [2.5, 0], tier: 0, max: 999, cost: l => 60 * 1.13 ** (l - 1), icon: 'core', tip: '没有上限。多出来的晶体都能放进来，所有伤害 +5%', val: l => `伤害 +${(l - 1) * 5}%` },
  power: { name: '过量充能', at: [1, 1], tier: 1, need: 'core', max: 5, cost: [3, 4, 9, 16, 33], icon: 'power', tip: '所有伤害 +30%', val: l => `伤害 ×${(1.3 ** l).toFixed(2)}` },
  over: { name: '过载', at: [1, 2], tier: 2, need: 'power', max: 5, cost: [4, 7, 14, 29, 58], icon: 'over', tip: '爆发一段时间：射速 ×2.5。每级多 5 秒', val: l => l ? `${5 + l * 5} 秒` : '未解锁' },
  crit: { name: '弱点', at: [1, 3], tier: 2, need: 'over', max: 5, cost: [4, 9, 19, 40, 77], icon: 'crit', tip: '暴击率 +8%，暴击伤害 ×4', val: l => `${l * 8}%` },
  cool: { name: '快速冷却', at: [1, 7], tier: 3, need: 'combo', max: 3, cost: [11, 25, 51], icon: 'cool', tip: '过载冷却少 12 秒', val: l => `冷却 ${60 - l * 12} 秒` },
  quick: { name: '蓄势', at: [1, 9], tier: 3, need: 'auto', max: 3, cost: [8, 20, 44], icon: 'cool', tip: '觉醒大招来得更勤', val: l => `间隔 ×${(.92 ** l).toFixed(2)}` },
  exec: { name: '处决', at: [1, 4], tier: 3, need: 'crit', max: 3, cost: [8, 21, 47], icon: 'exec', tip: '方块快碎的时候直接碎掉', val: l => `剩 ${l * 6}% 血就碎` },
  combo: { name: '连击', at: [1, 6], tier: 3, need: 'chain', max: 3, cost: [9, 23, 51], icon: 'combo', tip: '连着打碎就越打越疼，停下来会掉', val: l => `最多 +${l * 20}%` },
  auto: { name: '自动过载', at: [1, 8], tier: 4, need: 'cool', max: 1, cost: [23], icon: 'over', tip: '冷却好了自己开', val: l => l ? '开' : '关' },
  might: { name: '大招强化', at: [1, 10], tier: 4, need: 'quick', max: 4, cost: [12, 26, 50, 90], icon: 'elem', tip: '觉醒大招伤害 +20%', val: l => `伤害 +${l * 20}%` },
  chain: { name: '连锁崩塌', at: [1, 5], tier: 4, need: 'exec', max: 3, cost: [10, 25, 58], icon: 'chain', tip: '打碎方块有机会把周围一圈一起炸裂', val: l => `机会 ${l * 4}%` },
  split: { name: '分裂激光', at: [2, 1], tier: 1, need: 'core', gun: 'laser', max: 2, cost: [4, 14], icon: 'laser', tip: '激光枪每次多打一发，斜着飞', val: l => `多 ${l} 发` },
  focus: { name: '连射', at: [3, 1], tier: 2, need: 'split', gun: 'laser', max: 4, cost: [4, 9, 20, 42], icon: 'combo', tip: '激光枪打得更快 +12%', val: l => `射速 +${l * 12}%` },
  cluster: { name: '重型弹头', at: [2, 2], tier: 2, need: 'split', gun: 'missile', max: 3, cost: [5, 13, 31], icon: 'missile', tip: '导弹炸得更大 +18%', val: l => `范围 +${l * 18}%` },
  pierce: { name: '穿甲', at: [2, 8], tier: 3, need: 'horizon', gun: 'laser', max: 3, cost: [9, 22, 48], icon: 'laser', tip: '激光打穿方块接着往里飞', val: l => `穿 ${l} 块` },
  twin: { name: '宽轨', at: [2, 5], tier: 3, need: 'balls', gun: 'rail', max: 2, cost: [14, 40], icon: 'rail', tip: '轨道炮打得更宽', val: l => `宽 ${1 + l} 倍` },
  salvo: { name: '多弹仓', at: [3, 2], tier: 3, need: 'cluster', gun: 'missile', max: 3, cost: [8, 20, 45], icon: 'missile', tip: '导弹每次多一枚', val: l => `多 ${l} 枚` },
  rapid: { name: '快速装填', at: [3, 5], tier: 4, need: 'twin', gun: 'rail', max: 3, cost: [16, 36, 72], icon: 'speed', tip: '轨道炮打得更勤', val: l => `间隔 ×${(.88 ** l).toFixed(2)}` },
  conduct: { name: '超导', at: [2, 3], tier: 1, need: 'cluster', gun: 'arc', max: 3, cost: [6, 15, 36], icon: 'arc', tip: '电弧多跳 3 下', val: l => `多 ${l * 3} 下` },
  storm: { name: '雷暴', at: [3, 3], tier: 2, need: 'conduct', gun: 'arc', max: 3, cost: [7, 18, 40], icon: 'over', tip: '电弧放得更勤', val: l => `间隔 ×${(.88 ** l).toFixed(2)}` },
  balls: { name: '多重弹球', at: [2, 4], tier: 2, need: 'conduct', gun: 'ball', max: 3, cost: [8, 19, 44], icon: 'ball', tip: '弹球多一颗', val: l => `多 ${l} 颗` },
  heat: { name: '预热线圈', at: [2, 6], tier: 3, need: 'twin', gun: 'beam', max: 3, cost: [14, 34, 71], icon: 'beam', tip: '聚能光束热得更快，热透后更疼', val: l => `最高 ${(3 + l * .6).toFixed(1)} 倍` },
  horizon: { name: '析出', at: [2, 7], tier: 3, need: 'heat', gun: 'hole', max: 3, cost: [17, 40, 77], icon: 'hole', tip: '矩阵吞掉的方块给更多像素 +25%', val: l => `像素 +${l * 25}%` },
  bouncy: { name: '弹力', at: [3, 4], tier: 3, need: 'balls', gun: 'ball', max: 4, cost: [9, 20, 42, 80], icon: 'speed', tip: '弹球更快，连着弹能叠得更疼', val: l => `速度 +${l * 12}%` },
  depth: { name: '熔深', at: [3, 6], tier: 4, need: 'heat', gun: 'beam', max: 3, cost: [18, 40, 80], icon: 'beam', tip: '聚能光束更粗，烧得更深', val: l => `深 +${l} 格` },
  mass: { name: '引力', at: [3, 7], tier: 4, need: 'horizon', gun: 'hole', max: 3, cost: [20, 44, 88], icon: 'mag', tip: '矩阵更大', val: l => `半径 +${(l * .3).toFixed(1)} 格` },
  shatter: { name: '碎弹', at: [3, 8], tier: 4, need: 'pierce', gun: 'ball', max: 3, cost: [14, 32, 68], icon: 'splash', tip: '弹球撞上去会震到旁边的方块', val: l => `震到 ${l} 块` },
  drone: { name: '收集无人机', at: [4, 1], tier: 1, need: 'core', max: 4, cost: [2, 18, 30, 50], icon: 'drone', tip: '捡像素、运原矿都交给它，飞机专心挖', val: l => `${l} 架` },
  mag: { name: '磁场', at: [4, 2], tier: 2, need: 'drone', max: 4, cost: [3, 6, 13, 27], icon: 'mag', tip: '飞机和无人机都吸得更远 +35%', val: l => `范围 ×${(1.35 ** l).toFixed(2)}` },
  value: { name: '提纯', at: [4, 3], tier: 2, need: 'mag', max: 5, cost: [4, 6, 13, 27, 54], icon: 'value', tip: '像素价值 +25%', val: l => `价值 ×${(1.25 ** l).toFixed(2)}` },
  speed: { name: '推进器', at: [4, 5], tier: 3, need: 'cargo', max: 4, cost: [5, 8, 16, 34], icon: 'speed', tip: '飞得更快 +20%', val: l => `速度 ×${(1.2 ** l).toFixed(2)}` },
  cargo: { name: '货运', at: [4, 4], tier: 3, need: 'value', max: 3, cost: [6, 15, 34], icon: 'hold', tip: '收集无人机运原矿更快，一趟装得更多', val: l => `一趟 ${12 + l * 8} 块` },
  lucky: { name: '幸运块', at: [4, 6], tier: 3, need: 'speed', max: 3, cost: [6, 16, 38], icon: 'lucky', tip: '打碎方块有机会掉 5 倍像素', val: l => `机会 ${l * 4}%` },
  jackpot: { name: '大奖', at: [4, 7], tier: 4, need: 'lucky', max: 3, cost: [12, 28, 58], icon: 'star', tip: '幸运块给得更多', val: l => `${5 + l * 3} 倍` },
  hold: { name: '大机舱', at: [5, 1], tier: 1, need: 'core', max: 4, cost: [3, 8, 18, 38], icon: 'hold', tip: '机舱多装 6 块原矿', val: l => `多 ${l * 6} 块` },
  smelt: { name: '高温炉', at: [5, 2], tier: 2, need: 'hold', max: 3, cost: [5, 13, 30], icon: 'smelt', tip: '精炼台炼得更快 +40%', val: l => `速度 +${l * 40}%` },
  elem: { name: '元素共鸣', at: [5, 3], tier: 2, need: 'smelt', max: 3, cost: [6, 14, 36], icon: 'elem', tip: '四种元素核的范围更大', val: l => `范围 +${l}` },
  gem: { name: '切割工艺', at: [5, 4], tier: 3, need: 'elem', max: 3, cost: [11, 27, 58], icon: 'gem', tip: '晶簇给的晶体更多 +20%', val: l => `多 ${l * 20}%` },
  star: { name: '双星', at: [5, 5], tier: 3, need: 'gem', max: 3, cost: [14, 32, 66], icon: 'star', tip: '挖到星核有机会多得一颗', val: l => `机会 ${l * 25}%` },
  bounty: { name: '清片奖励', at: [5, 6], tier: 4, need: 'star', max: 3, cost: [10, 24, 50], icon: 'gem', tip: '清完一片色块送的晶体更多', val: l => `多 ${l * 50}%` },
  rich: { name: '富矿', at: [5, 7], tier: 3, need: 'bounty', max: 3, cost: [12, 29, 61], icon: 'elem', tip: '当场把一批没挖的方块变成晶簇和元素核', val: l => `变 ${l} 次` },
  twice: { name: '余震', at: [5, 8], tier: 4, need: 'rich', max: 3, cost: [14, 32, 66], icon: 'elem', tip: '元素核有机会连炸两次', val: l => `机会 ${l * 20}%` },
  wing: { name: '僚机', at: [0, 1], tier: 1, need: 'core', max: 4, cost: [5, 10, 24, 54], icon: 'wing', tip: '多一架僚机，在你附近自己找目标打。所有武器越强它越强', val: l => `${l} 架` },
  hunter: { name: '激光无人机', at: [0, 2], tier: 2, need: 'wing', max: 4, cost: [4, 12, 29, 61], icon: 'hunter', tip: '攒五秒，射一道重激光打穿一串。所有武器越强它越强', val: l => `${l} 架` },
  wingp: { name: '编队火力', at: [0, 3], tier: 2, need: 'hunter', max: 4, cost: [6, 13, 29, 64], icon: 'power', tip: '僚机和打矿的无人机都更疼', val: l => `火力 +${Math.round(l * 18)}%` },
  drill: { name: '钻头无人机', at: [0, 4], tier: 2, need: 'wingp', max: 3, cost: [10, 26, 60], icon: 'drill', tip: '往矿里面钻 10 秒，烧红了就冷却 6 秒', val: l => `${l} 架` },
  swift: { name: '快手', at: [0, 5], tier: 3, need: 'drill', max: 4, cost: [6, 14, 30, 60], icon: 'combo', tip: '僚机和打矿的无人机都更勤快 +15%', val: l => `快 ${l * 15}%` },
  bomb: { name: '爆破无人机', at: [0, 6], tier: 3, need: 'swift', max: 2, cost: [14, 40], icon: 'bomb', tip: '贴三颗炸药，接着响', val: l => `${l} 架` },
  splash: { name: '开花弹', at: [0, 7], tier: 3, need: 'bomb', max: 3, cost: [9, 23, 54], icon: 'splash', tip: '僚机的子弹和激光无人机会溅到旁边', val: l => `溅到 ${l} 块` },
  frost: { name: '冷冻无人机', at: [0, 8], tier: 3, need: 'splash', max: 1, cost: [32], icon: 'frost', tip: '给矿喷霜，喷过的方块受到 2.5 倍伤害', val: l => l ? '1 架' : '无' },
  burn: { name: '燃烧无人机', at: [0, 9], tier: 4, need: 'frost', max: 1, cost: [30], icon: 'burn', tip: '丢火球，溅开的火石把方块一直烧到碎', val: l => l ? '1 架' : '无' },
};
for (const k in TECH) if (Array.isArray(TECH[k].cost)) TECH[k].cost = TECH[k].cost.map(c => Math.round(c * [1, 2, 5, 22, 65][TECH[k].tier])); // 越靠外越贵
// 觉醒：每把武器一招，隔 every 秒自己放一次。花星核，每片色块中间埋着一颗。size 的意思各不相同：发数、枚数、跳数、甩多远、几个方向、多长、多大
export const AWAKE_AT = 12; // 武器到多少级能觉醒
// sec：一次放出整机多少秒的火力，全用来当场打碎方块
export const AWAKE = {
  laser:   { name: '充能炮', cost: [1, 3, 12], every: l => 17 - l, sec: l => 6 + l * 5, size: () => 1, tip: '蓄力一炮，在矿面上炸开一个坑', val: l => `威力 ${6 + l * 5}` },
  missile: { name: '弹幕', cost: [1, 3, 12], every: l => 25 - l, sec: l => 5 + l * 3, size: l => 12 + l * 4, tip: '一串导弹', val: l => `${12 + l * 4} 枚` },
  arc:     { name: '乱雷', cost: [2, 6, 24], every: l => 23 - l, sec: l => 5 + l * 3, size: l => 20 + l * 10, tip: '电弧乱窜，劈到就碎', val: l => `跳 ${20 + l * 10} 下` },
  ball:    { name: '闪击', cost: [2, 6, 24], every: l => 27 - l, sec: l => 5.5 + l, size: l => 2 + l, tip: '超高速的球贴着矿面到处弹，撞一下崩一片', val: l => `${2 + l} 颗` },
  rail:    { name: '贯穿', cost: [3, 9, 36], every: l => 33 - l * 2, sec: l => 8 + l * 4, size: l => 1 + l * 2, tip: '更粗更狠的一炮', val: l => `宽 ${1 + l * 2} 格` },
  beam:    { name: '熔穿', cost: [3, 9, 36], every: l => 30 - l, sec: l => 8 + l * 4, size: l => 2 + l, tip: '粗光束，一路烧透', val: l => `宽 ${2 + l} 格` },
  hole:    { name: '双重矩阵', cost: [4, 12, 48], every: () => 45, sec: () => 0, size: l => 4.4 + l * .3, tip: '更大的一个，吸得更远', val: l => `半径 ${(4.4 + l * .3).toFixed(1)} 格` }
};
// 精炼台：打碎矿脉得原矿，装进机舱，运到台子上慢慢炼成晶体。升级花像素：装得多、出得多、炼得快
export const MILL = { price: l => Math.ceil(50 * 3.6 ** l), hold: l => 14 + l * 4, rate: l => 1 + l * .08, speed: l => 1.3 + l * .35, ore: w => .5 * 1.35 ** w };
// 重生后永久保留，花白光
export const PERM = {
  dmg:   { name: '白热', max: 20, cost: l => 4 + 4 * l, tip: '所有伤害 ×1.35', val: l => `×${(1.35 ** l).toFixed(1)}` },
  val:   { name: '折射', max: 20, cost: l => 2 + 2 * l, tip: '像素价值 ×1.4', val: l => `×${(1.4 ** l).toFixed(1)}` },
  start: { name: '先遣队', max: 2, cost: l => 3 + l * 4, tip: '开局自带一架僚机', val: l => `${l} 架` },
  auto:  { name: '自动升级', max: 1, cost: () => 6, tip: '武器自己挑便宜的升，随时可以关', val: l => l ? '开' : '关' },
  recall:{ name: '觉醒记忆', max: 1, cost: () => 10, tip: '重生后保留觉醒，从 1 级开始；对应的武器买回来就能放', val: l => l ? '开' : '关' },
  keep:  { name: '武器记忆', max: 1, cost: () => 8, tip: '重生后保留已解锁的武器', val: l => l ? '开' : '关' },
  study: { name: '科技记忆', max: 1, cost: () => 12, tip: '科技自己点，挑便宜的先点，随时可以关', val: l => l ? '开' : '关' }
};
// 重生时三选一，永久保留，选过的还能再选，一层层叠上去（每种最多 FATE_MAX 层）。val 说明叠到第 n 层是多少
export const FATE_MAX = 3;
export const FATES = {
  geode: { name: '晶洞', tip: '地图里晶簇更多', val: n => `晶簇 +${n * 60}%` },
  storm: { name: '元素风暴', tip: '地图里元素核更多', val: n => `元素核 +${n * 100}%` },
  veins: { name: '富脉', tip: '矿脉更多，原矿也更多', val: n => `矿脉 +${[0, 55, 110, 170][n]}%` },
  echo:  { name: '回响', tip: '觉醒大招放完，有机会马上再来一次', val: n => `${n * 25}% 再放一次` },
  loose: { name: '松土', tip: '方块更脆', val: n => `血量 ×${(.8 ** n).toFixed(2)}` },
  gold:  { name: '淘金热', tip: '像素更值钱', val: n => `像素 ×${(1.4 ** n).toFixed(1)}` },
  swarm: { name: '蜂群', tip: '开局就带激光无人机', val: n => `${n} 架` },
  rage:  { name: '狂热', tip: '觉醒大招更勤，武器 6 级就能觉醒', val: n => `间隔 ×${(.82 ** n).toFixed(2)}` }
};
export const STEPS = 12;       // 全图进度分 12 份，武器开放和等级上限看这个
export const REBIRTH_AT = 4;   // 清掉 4/12（约 33%）后可以重生
export const lightFor = layer => layer < REBIRTH_AT ? 0 : Math.floor(3 * 1.45 ** (layer - REBIRTH_AT));
export const ELEMENTS = { 4: ['火', 14], 5: ['冰', 196], 6: ['雷', 52], 7: ['磁', 288] };
