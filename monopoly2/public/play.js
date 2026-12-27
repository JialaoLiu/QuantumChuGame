// Public hands and nonblocking turn indicators.
const shortCash=n=>Math.abs(n)>=1000000?'$'+(n/10000).toFixed(1)+'万':money(n)
let opening=60000, roundOptions = [], duelRound = 0,
  warned = false
// [UI-RULES-PURE-BEGIN]
const DEVELOPER_STORAGE_KEY = 'night-city/developer'
const DEVELOPER_STORAGE_VALUE = 'true'
const DEVELOPER_TAPS_REQUIRED = 10
const DEVELOPER_RESET_MS = 2000
const DEVELOPER_HINT_FROM = 6

function readDeveloperFlag(storage) {
  try { return storage?.getItem(DEVELOPER_STORAGE_KEY) === DEVELOPER_STORAGE_VALUE } catch { return false }
}
function saveDeveloperFlag(storage) {
  try { storage.setItem(DEVELOPER_STORAGE_KEY, DEVELOPER_STORAGE_VALUE); return true } catch { return false }
}
function createDeveloperState(enabled = false) {
  return { enabled: !!enabled, count: 0, lastTap: null, hint: '' }
}
function tapDeveloper(state, now, storage = null) {
  if (state.enabled) return { ...state, hint: '你已经是超级开发者了' }
  const gap = state.lastTap == null ? null : now - state.lastTap
  const count = gap == null || gap > DEVELOPER_RESET_MS || gap < 0 ? 1 : state.count + 1
  if (count >= DEVELOPER_TAPS_REQUIRED) {
    if (storage) saveDeveloperFlag(storage)
    return { enabled: true, count: DEVELOPER_TAPS_REQUIRED, lastTap: now, hint: '已进入超级开发者模式' }
  }
  return {
    enabled: false, count, lastTap: now,
    hint: count >= DEVELOPER_HINT_FROM ? '还有 ' + (DEVELOPER_TAPS_REQUIRED - count) + ' 步进入超级开发者模式' : '',
  }
}
function shouldShowPilot({ developer = false, activePilot = false, viewing = false, hasPlayer = false, out = false, ended = false } = {}) {
  return !viewing && hasPlayer && !out && !ended && (developer || activePilot)
}

const GUIDE_CARD_COPY = {
  路障: {
    brief: '前方设障，到达即停',
    detail: '可选自己或对手，在目标前方相邻格设障；目标下次移动到达该格就停。',
  },
  乌龟: {
    brief: '限行两次，每次一格；遥控骰子除外',
    detail: (G) => '可指定自己或对手，目标接下来 ' + G.slow + ' 次自身行动各只走一格（对自己用从本次开始），之后冷却 ' + G.guard + ' 次行动；限行和冷却期间不能再被施加乌龟。遥控骰子可选 1 至 ' + G.remote + ' 步，不受乌龟限行，但仍消耗一天限行。',
  },
  转向: {
    brief: '沿原路掉头',
    detail: '下次掷骰沿来路反向走。',
  },
  抢夺: {
    brief: '随机拿走对手一张手牌',
    detail: '指定一名有手牌的对手，随机拿走其一张手牌；打出的抢夺进弃牌堆，抢来的牌补回空位。',
  },
  免租: {
    brief: '免租也免住宿',
    detail: '落地付租时可免本次租金及大饭店住宿。在线超时且现金不足会自动用；托管会结合现金和租金决定是否使用。自有地和同盟免租不耗卡。',
  },
  免罪: {
    brief: '可挡一次入狱，不能免罚款',
    detail: '可挡他人陷害、被嫁祸入狱、进监狱格或机会翻到坐牢；不能挡罚款，自己用陷害自囚也不可用。在线超时自动用，托管会按局面处理。',
  },
  遥控骰子: {
    brief: '自己选步数',
    detail: (G) => '掷前使用，可选 1 至 ' + G.remote + ' 步及路线；当次不受乌龟限行，但仍消耗一天限行。',
  },
  嫁祸: {
    brief: '让别人替你承担，不转住宿',
    detail: (G, snapshot, money) => '他人陷害、机会坐牢或进监狱格时可转；自己用陷害自囚、或已被转嫁入狱时不能再转。罚款或补税满 ' + money(G.fine) + '，或决战保护后的实付租金达到 ' + money(snapshot.highRent) + ' 也可转。可转给其他存活玩家；给房东或其盟友实付零，第三人可用免租但不能继续转。大饭店住宿仍由原踩地者承担。',
  },
  复仇: {
    brief: '拉陷害者一起坐牢',
    detail: (G) => '被他人用陷害卡指定后，可消耗复仇使陷害者与你一起坐牢 ' + G.stay + ' 天。',
  },
  同盟: {
    brief: '结盟后互不收租',
    detail: (G) => '出牌者可选一名未结盟对手。从本次行动开始，双方各 ' + G.alliance + ' 次自身轮次互免租金，停走也计一次；免租时也不触发对方大饭店住宿。陷害盟友立即解盟，一方出局同盟结束。',
  },
  均贫: {
    brief: '与对手近乎平分现金',
    detail: '指定现金差额至少 $2 的存活对手，按差额的一半转账，只动现金；差额为奇数时双方最终相差 $1。',
  },
  政变: {
    brief: '强购脚下地产',
    detail: '仅可对本次落脚处的他人地产使用。付给原业主地价与各层重建费合计的两倍，地契和全部楼层一并过户；免本次租金及大饭店住宿。现金不足不能用。',
  },
  陷害: {
    brief: '送目标进监狱',
    detail: (G) => '令对手坐牢 ' + G.stay + ' 天；对方可用免罪、嫁祸或复仇，被其嫁祸者也可免罪。选自己则立即结束回合并坐牢 ' + G.stay + ' 天，不可解救、同盟保留。',
  },
  怪兽: {
    brief: '拆光对方一处的楼，地契作废',
    detail: '只能对对手一处有楼地产使用，无目标时不能打出。拆光该处全部楼层、原地主失去地契且无退款；双格大地两格一起变为无主空地，之后谁踩到都按原价购买。',
  },
}

function guideCardDetail(name, G, snapshot, money) {
  const copy = GUIDE_CARD_COPY[name]
  if (!copy) throw new Error('Missing guide copy: ' + name)
  return typeof copy.detail === 'function' ? copy.detail(G, snapshot, money) : copy.detail
}
function guideCardRows(G, snapshot, money) {
  return Object.entries(G.cards).map(([name, [price, weight]]) => {
    const copy = GUIDE_CARD_COPY[name]
    if (!copy) throw new Error('Missing guide copy: ' + name)
    const shown = name === '免租' && snapshot.mode !== 'fast' ? G.freeShanghai : price * snapshot.shopScale
    return [name, copy.brief, guideCardDetail(name, G, snapshot, money) + '　全桌 ' + weight + ' 张 · ' + money(shown)]
  })
}
function guideDeckNote(G) {
  const cards = Object.values(G.cards)
  const total = cards.reduce((sum, card) => sum + card[1], 0)
  return '牌堆只含这 ' + cards.length + ' 种道具牌，全桌共用 ' + total + ' 张，每人手牌上限 ' + G.handLimit + ' 张。用掉、换掉、没买的和出局者的牌都进弃牌堆；牌堆空了才洗回弃牌。抢来的牌直接补回抢夺卡的空位；满手抽牌或买牌时，超时放弃新牌，托管会比较手牌后选择。点牌堆看弃牌。'
}
function guideChanceRows(G) {
  return [
    ['拆迁队', '有楼才拆，只拆一层', '这是机会事件；场上有楼时，当场拆除当前租金最高的一处有楼地产的顶层一层（可能拆到自己的楼）。产权保留；无楼则无事发生。', '拆迁队'],
  ]
}
function guideCityRow(mode) {
  if (mode === 'dubai') return [
    '沙尘暴', '预告该街，次日清空一处地产',
    '仅迪拜图。首次预定第 20 至 30 天；场上有有主有楼的物业时，提前一天随机选一条有楼街道，预告沙尘暴经过。次日若该街仍有有主有楼的物业，就在其中随机选一处：全部楼层清空，原地主失去地契且无补偿；双格大地两格一起恢复无主空地并按原价待售。若预告街提前无楼且尚未到第 30 天，会重新选街并再次预告次日；到第 30 天该街仍无楼则本局不触发，即使别街有楼也不改道。若第 29 天仍无合格楼而未形成预告，第 30 天也不能补发。每局最多命中一次，沙尘暴不拦路、不停租。',
    'tile:news',
  ]
  if (mode === 'venice') return [
    '水怪', '冒泡提示候选，符合条件次日命中',
    '仅威尼斯图。首次预定第 20 至 30 天；场上有有主有楼的物业时，提前一天在水面冒泡提示候选，若仍符合条件次日命中。若候选已不再有主有楼，次日从届时其他合格地产中随机另选一处。命中时全部楼层清空，原地主失去地契且无补偿；双格大地两格一起恢复无主空地并按原价待售。若原定日无楼可顺延，但最晚只能命中第 30 天，当天不再新发预告；届时没有有效预告或已无合格地产，本局不触发。每局最多命中一次。',
    'tile:news',
  ]
  return [
    '东方明珠', '有楼才发激光，随机打掉一层',
    '仅标准上海图。首次预定第 20 至 30 天；有可拆的楼才提前一天闪红光，次日从当时有主有楼的物业中随机选一处，打掉顶层一层并保留地契（降到 0 级也不易主）。首次命中后，下一次预定在 22 至 28 天后。到预定日若场上无合格楼就顺延，直到某天有楼才预告次日发射，因此实际首次可能晚于第 30 天。',
    'tile:news',
  ]
}
function guideCardSections({ G, snapshot, mode, std, money }) {
  const cards = Object.values(G.cards)
  const total = cards.reduce((sum, card) => sum + card[1], 0)
  const sections = [
    { id: 'cards', title: '可入手道具牌（' + cards.length + ' 种 · ' + total + ' 张）', note: guideDeckNote(G), rows: guideCardRows(G, snapshot, money) },
    { id: 'chance', title: '机会事件（不是手牌）', note: '只在机会格翻到对应结果时结算；不会进入手牌，也不在 ' + total + ' 张道具牌堆里。', rows: guideChanceRows(G) },
  ]
  if (std) sections.push({ id: 'city', title: '城市事件（不是卡牌）', note: '按日期自动结算的城市天气；不是道具牌，不进入牌堆，也不能留在手里或打出。', rows: [guideCityRow(mode)] })
  return sections
}
function flattenGuideSections(sections) {
  return sections.flatMap(section => [{ section: section.id, title: section.title, note: section.note }, ...section.rows])
}
// [UI-RULES-PURE-END]
const help = {}
for (const name of Object.keys(GUIDE_CARD_COPY)) Object.defineProperty(help, name, { enumerable: true, get: () => guideCardDetail(name, G, snapshot, money) })
const developerStore = { getItem: key => store(key), setItem: (key, value) => store(key, value) }
let developerState = createDeveloperState(readDeveloperFlag(developerStore))
const symbols = {
  遥控骰子:
    '<rect x="4" y="4" width="24" height="24" rx="6" fill="#5276ce"/><path stroke="white" stroke-width="4.2" d="M10 10h.1M22 10h.1M16 16h.1M10 22h.1M22 22h.1"/>',
  路障: '<path d="M8 9v19M24 9v19" stroke-width="4"/><path fill="#fff" d="M2 7h28v14H2z"/><path stroke="#ed5b37" stroke-width="5" d="M5 17l5-6m4 6 5-6m4 6 4-5"/>',
  乌龟: '<path fill="#70c254" d="M3 20Q5 5 17 9Q23 10 23 16A5 5 0 1 1 26 21L22 22V26H17V23H10V26H5V22Z"/><path d="M4 19h17M12 10l-3 5 3 4m4-9 3 5-3 4m11-4h.2"/>',
  转向: '<path fill="#38a9b3" d="M23 29V16Q23 12 16 12H13V18L2 9 13 2V6H18Q30 6 30 17V29Z"/>',
  抢夺: '<path fill="#735aba" d="M2 10Q16 16 30 10L28 21Q23 28 16 21Q7 28 4 21Z"/><path stroke="white" stroke-width="3" d="M8 17l4 1m8 0 4-1"/><path d="M5 6l5 2m17-2-5 2"/>',
  免租: '<path fill="#ffb649" d="M5 14L16 4 27 14V26H5Z"/><path d="M3 14L16 3 29 14M13 26v-8h6v8"/><path stroke="#e43743" stroke-width="4" d="M4 28L28 5"/>',
  免罪: '<path fill="#48b697" d="M16 2L28 7Q28 24 16 30Q4 24 4 7Z"/><path stroke="white" stroke-width="3.5" d="M9 15l5 5 9-10"/>',
  政变: '<path fill="#e99120" d="M6 23L2 8 11 14 16 4 21 14 30 8 26 23Z"/><path d="M7 27h18"/><circle cx="16" cy="17" r="2" fill="#ed3851"/>',
  陷害: '<rect x="3" y="4" width="26" height="24" rx="3" fill="#8da2b6"/><path d="M10 5v22M16 5v22M22 5v22"/><path fill="#ffb839" d="M10 15h12v9H10z"/>',
  嫁祸: '<path fill="#ee682e" d="M2 23Q5 10 17 10V4L30 15 17 25V18Q8 17 2 23Z"/><path d="M5 27h6"/>',
  复仇: '<path stroke="#94374b" stroke-width="4" d="M6 26L26 6M6 6L26 26"/><path d="M5 18l9 9m4 0 9-9M5 11V5h6m10 0h6v6"/>',
  同盟: '<g transform="rotate(-35 16 16)" stroke-width="4"><rect x="1" y="10" width="18" height="12" rx="6" stroke="#31578a"/><rect x="13" y="10" width="18" height="12" rx="6" stroke="#ae4c39"/></g>',
  均贫: '<path d="M16 3v25M4 8h24M10 28h12M8 8L2 20h12ZM24 8L18 20h12Z"/><path fill="#ad7031" d="M2 20h12Q8 30 2 20M18 20h12Q24 30 18 20"/>',
  怪兽: '<path fill="#932946" d="M5 15L3 3 12 9Q16 7 20 9L29 3 27 15V24Q16 33 5 24Z"/><path stroke="#ffee82" stroke-width="3" d="M9 15l4 2m6 0 4-2"/><path fill="#fff" d="M9 21l3 5 4-4 4 4 3-5Z" stroke="white"/>',
}
// A single 5:7 face at every display size. The rank marks the illustration only.
const facesByName = {
  路障: '2r', 乌龟: '3c', 转向: '4s', 抢夺: '5s', 免租: '6r', 免罪: '7c', 遥控骰子: '8h',
  同盟: 'Jh', 均贫: 'Jc', 嫁祸: 'Qr', 复仇: 'Qs', 陷害: 'Ks', 政变: 'Kh', 怪兽: '*r',
}
const suits = {
  r: 'M0 -8 6 0 0 8 -6 0Z',
  h: 'M0 7Q-12 -2 -6 -6Q-3 -8 0 -4Q4 -9 7 -5Q10 -1 0 7Z',
  s: 'M0 -8Q12 1 6 4Q3 6 1 3L3 8H-3L-1 3Q-4 6 -7 3Q-10 0 0 -8Z',
  c: 'M-3 0A4.6 4.6 0 1 1 3 0A4 4 0 1 1 1 4L3 8H-3L-1 4A4 4 0 1 1 -3 0',
}
function court(rank, ink, name) {
  const robe = ink === '#b51c33' ? '#c32335' : '#224679'
  const hat = rank === 'J'
    ? `<path fill="${robe}" d="M24 26Q13 10 39 10L57 19 53 29Z"/><path fill="#ffc743" d="M38 19Q39 4 58 6L51 13Z"/>`
    : '<path fill="#ffca46" d="M24 25L20 9 32 16 40 5 48 16 60 9 56 25Z"/><path fill="#d72136" d="M40 13l4 5-4 4-4-4Z"/>'
  return `<g stroke="#192842" stroke-width="2" stroke-linejoin="round">
    <path fill="${robe}" d="M16 65V54L33 43H47L64 54V65Z"/>
    <path fill="#ffca46" d="M18 53L29 48 54 65H40ZM62 53L51 48 26 65H40Z"/>
    <path fill="${rank==='Q'?'#ec932e':'#192842'}" d="M23 25H57L59 49 48 46H32L21 49Z"/>
    <path fill="#ffe0ae" d="M27 24H53V37Q40 59 27 37Z"/>
    ${hat}<path fill="#ffcb43" d="M23 22H57V27H23Z"/>
    <path stroke-width="3" d="M32 32l4 1m8 0 4-1"/>
    ${rank==='K'?'<path fill="#18263f" d="M40 38L26 42 40 53 54 42Z"/><path stroke="white" d="M37 43h6"/>':'<path d="M36 40q4 4 8 0" stroke="#af212f"/>'}
    <circle cx="54" cy="54" r="15" fill="white" stroke="#ae7014"/>
    <g transform="translate(42 42) scale(.75)">${symbols[name]}</g></g>`
}
function miniCard(name) {
  const el = document.createElement('i')
  const [rank, suit] = facesByName[name]
  const ink = 'rh'.includes(suit) ? '#b51c33' : '#122344'
  const royal = 'JQK'.includes(rank), joker = rank === '*'
  const edge = royal ? '#ba7911' : joker ? '#bf1535' : '#b1bac7'
  const corner = `<g fill="${ink}"><text x="10" y="18" font-family="Georgia,serif" font-size="18" text-anchor="middle" font-weight="bold">${joker?'★':rank}</text><path transform="translate(9 28) scale(.7)" d="${suits[suit]}"/></g>`
  const emblem = joker
    ? `<path fill="#cd1438" d="M17 33Q8 6 31 18L40 5 50 18Q72 4 63 33L40 27Z"/><path fill="#ffc541" d="M31 18L40 5 50 18 40 31Z"/><g transform="translate(13 17) scale(1.7)">${symbols[name]}</g>`
    : royal ? court(rank,ink,name) : `<g transform="translate(15 17) scale(1.55)">${symbols[name]}</g>`
  el.className = 'mini' + (royal ? ' gold' : joker ? ' red' : '')
  el.innerHTML = `<svg viewBox="0 0 80 112" aria-hidden="true">
    <rect x="1" y="1" width="78" height="110" rx="7" fill="white" stroke="${edge}" stroke-width="2"/>
    ${corner}<g transform="rotate(180 40 56)">${corner}</g>
    <g stroke="#182941" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round">
    ${royal||joker?`<path stroke="${edge}" d="M20 6H60L61 34 74 38V71H6V38L19 34Z"/><path fill="${edge}" stroke="none" d="M11 40l4 8-4 8-4-8Zm58 0 4 8-4 8-4-8ZM17 101l5-4 5 4-5 4zm13 0h25v2H30z"/>`:''}
    ${emblem}</g>
    <text x="34" y="93" fill="${joker?'#b20c2a':'#101e38'}" font-size="26" font-weight="900" font-family="sans-serif" text-anchor="middle">${name.slice(0,2)}</text></svg>`
  el.title = name + ' · ' + help[name]
  return el
}
function renderHand(p) {
  const hand = p.card.querySelector('.hand')
  const limit = phone ? 3 : 5,
    count = p.goods.length
  const visible = count > limit ? limit - 1 : count
  const signature = [phone, ...p.goods].join('/')
  if (hand.dataset.signature === signature) return
  hand.dataset.signature = signature
  hand.replaceChildren()
  for (let i = 0; i < visible; i++) {
    const chip = miniCard(p.goods[i])
    const tilt = i - (visible - 1) / 2
    chip.style.transform = 'translateY(' + Math.abs(tilt) * 1.5 + 'px) rotate(' + tilt * 4 + 'deg)'
    hand.append(chip)
  }
  if (visible < count) {
    const more = document.createElement('b')
    more.textContent = '+' + (count - visible)
    hand.append(more)
  }
  hand.classList.toggle('tight', count >= limit)
}
function cashChange(p, delta) {
  const d = p.card.querySelector('.delta')
  d.textContent = (delta < 0 ? '−' : '+') + shortCash(Math.abs(delta))
  d.style.color = delta < 0 ? '#ff9999' : '#93ffbc'
  d.classList.remove('go')
  void d.offsetWidth
  d.classList.add('go')
}
function landmarkNotice(m,prev){
  const rule=m.landmarks
  if(!rule || m.phase.kind==='end')return
  const notes=[]
  for(const i of m.turnOrder){
    const p=m.players[i],before=prev?.players[i]
    if(p.out)continue
    const count=p.landmarkIds.length, name=p.name+' 地标 '+count+'/'+rule.required
    if(p.heldSince!=null){
      if(before?.heldSince!==p.heldSince || prev?.round!==m.round){
        notes.unshift(name+'，守 '+(rule.days+p.heldSince-m.round)+' 天获胜')
      }
    }else if(before?.heldSince!=null)notes.push(name+'，守卫中断')
    else if(count===rule.required-1 && before?.landmarkIds?.length!==count)notes.push(name+'，还差一块')
  }
  if(notes.length)statusText(notes.join(' · '),3800)
}
function explain(p) {
  const strip = $('inspect')
  strip.replaceChildren()
  const title = document.createElement('b')
  title.textContent = p.name + ' · 总资产 ' + money(p.worth)
  strip.append(title)
  const timing=document.createElement('div')
  timing.textContent='房租 ×'+snapshot.mult+' · '+rentTiming(snapshot)+(p.treaties.length?' · 同盟 '+p.treaties.join('、'):'')
  strip.append(timing)
  const rule=snapshot.landmarks
  if(rule){
    const group=document.createElement('section')
    group.className='landList'
    const line=document.createElement('strong')
    line.textContent='地标 '+p.landmarkIds.length+'/'+rule.required+' · '+rule.level+'级起算 · '+(p.heldSince==null?'守满 '+rule.days+' 天获胜':'再守 '+(p.heldSince+rule.days-snapshot.round)+' 天获胜')
    group.append(line)
    for(const [id,name] of Object.entries(rule.sites)){
      const [owner,level]=snapshot.lots[id]
      const item=document.createElement('span')
      item.className=owner===p.i?(level>=rule.level?'met':'mine'):''
      item.textContent=name+' · '+(owner===p.i?(level?level+'级':'空地'):'未拥有')
      group.append(item)
    }
    strip.append(group)
  }
  if(p.slow||p.slowGuard){
    const state=document.createElement('div')
    state.textContent=p.slow?'乌龟限行还剩 '+p.slow+' 天':'乌龟冷却还剩 '+p.slowGuard+' 天'
    strip.append(state)
  }
  if (M !== MODES.fast) {
    const track = document.createElement('div')
    track.textContent = '钱 '+money(p.cash)+' · 待还 '+money(p.debt)+ ' · 经过银行领 ' + money(snapshot.bankAward)
    strip.append(track)
  }
  for (const name of new Set(p.goods)) {
    const row=guideBox(guideCards().find(r=>r[0]===name))
    row.querySelector('strong').textContent+=' ×'+p.goods.filter(n=>n===name).length
    strip.append(row)
  }
  if (!p.goods.length) strip.append(' 暂无手牌')
  strip.onclick = (e) => e.stopPropagation()
  strip.hidden = false
  strip.scrollTop = 0
}
function handFlight(name, start, end, delay = 0, reveal = false, target) {
  const chip = miniCard(name)
  chip.classList.add('flying')
  if (reveal) {
    const back = document.createElement('span')
    back.className = 'pokerBack'
    chip.append(back)
    for (const [side, angle] of [[back, 0], [chip.firstChild, -180]]) {
      side.animate([0, 0, 180, 180].map((turn, i) => ({
        transform: 'perspective(380px) rotateY(' + (angle + turn) + 'deg)',
        offset: [0, 0.24, 0.5, 1][i],
      })), { duration: 960, fill: 'both', delay })
    }
  }
  document.body.append(chip)
  const point = (x, y, s, a) => 'translate(' + x + 'px,' + y + 'px) rotate(' + a + 'deg) scale(' + s + ')'
  const anim = chip.animate(
    [
      { transform: point(...start, reveal ? 0.94 : 0.68, -12), opacity: reveal ? 1 : 0.3 },
      {
        transform: point(
          reveal ? start[0] : clamp((start[0] + end[0]) / 2 + 65, 40, innerWidth - 40),
          reveal ? innerHeight * 0.4 : Math.max(64, (start[1] + end[1]) / 2 - 42),
          reveal ? 1.65 : 1.32,
          6,
        ),
        opacity: 1,
        offset: reveal ? 0.6 : 0.47,
      },
      { transform: point(...end, 0.7, 0), opacity: 0.75 },
    ],
    { duration: reveal ? 960 : 640, delay, easing: 'ease-in-out', fill: 'both' },
  )
  if (target) {
    const followSlot = () => {
      if (!chip.isConnected || !target.isConnected) return
      const r = target.getBoundingClientRect()
      const x = r.left + r.width / 2, y = r.top + r.height / 2
      if (x !== end[0] || y !== end[1]) {
        end = [x, y]
        const keys = anim.effect.getKeyframes()
        keys.at(-1).transform = point(x, y, 0.7, 0)
        anim.effect.setKeyframes(keys)
      }
      requestAnimationFrame(followSlot)
    }
    followSlot()
  }
  anim.onfinish = () => chip.remove()
}
function hands(prev, h) {
  const center = (e) => {
    const r = e.getBoundingClientRect()
    return [r.x + r.width / 2, r.y + r.height / 2]
  }
  const old = pl.map((p) => [...p.card.querySelector('.hand').children].map(center))
  const origin = (i, idx) => old[i][idx] || old[i].at(-1) || src
  const src = [innerWidth * 0.55, innerHeight * 0.49]
  for (const p of pl) renderHand(p)
  if (!prev?.players) return
  const steal = h.transferCard
  let drawn = false,
    used = false
  for (const p of pl) {
    const before = prev.players[p.i].goods,
      after = p.goods
    const slots = [...p.card.querySelector('.hand').children]
    const animateIn = (idx, origin, delay) => {
      const chip = slots[idx] || slots.at(-1)
      if (!chip) return
      handFlight(after[idx], origin, center(chip), delay, !steal, chip)
      chip.animate([{ opacity: 0 }, { opacity: 0, offset: 0.78 }, { opacity: 1 }], { duration: delay + (steal ? 680 : 960) })
    }
    if (steal && steal.from === p.i) continue
    if (steal && steal.to === p.i) {
      const idx = prev.players[p.i].items.indexOf('steal')
      if(idx>=0)handFlight('抢夺', origin(p.i, idx), src)
      animateIn(after.length - 1, origin(steal.from, steal.slot), 210)
      drawn = used = true
    } else if (after.length===before.length && after.some((k,i)=>k!==before[i])) {
      const idx=before.findIndex((s,i)=>s!==after[i])
      handFlight(before[idx],origin(p.i,idx),src)
      animateIn(after.length-1,src,160)
      drawn=true
    } else if (after.length > before.length) {
      const count = after.length - before.length
      for (let j = 0; j < count; j++) {
        const x = innerWidth / 2 + (j - (count - 1) / 2) * 110
        animateIn(before.length + j, [x, src[1]], j * 90)
      }
      drawn = true
    } else if (after.length < before.length) {
      const idx = before.findIndex((s, i) => s !== after[i])
      handFlight(before[idx], origin(p.i, idx) || src, src)
      used = true
    }
  }
  if (used) sfx('use')
  if (drawn) sfx('draw')
}
function updateClock() {
  if (!snapshot?.phase || !playing || !$('clock')) return
  const m=snapshot, remaining=m.duelRound?m.duelRound-m.round:Infinity
  $('clock').textContent=m.duel?m.raiseText:m.duelRound?'离决战 '+remaining+' 天':'不限'
  $('round').classList.toggle('pairDay',!!m.pairDay)
  if(m.duel){
    $('round').firstChild.textContent='第 '+m.round+' 天'
  }
  $('clock').classList.toggle('urgent', remaining<=3)
  if (!warned && remaining<=3 && remaining>0 && m.phase.kind!=='end') {
    warned = true
    store('night-city/warn/' + tableId, String(m.matchId))
    statusText('还有 '+remaining+' 天决战，每 '+m.growthEvery+' 天免费长一层。', 3600)
    sfx('warn')
  }
}

function celebrate() {
  const el = $('end')
  for (let i = 0; i < 80; i++) {
    const bit = document.createElement('i')
    bit.className = 'confetti'
    bit.style.cssText = 'left:' + Math.random() * 100 + '%;background:' + HUE[i % 8]
    el.append(bit)
    bit.animate(
      [{ transform: 'translateY(-10vh) rotate(0)' }, { transform: 'translateY(112vh) rotate(630deg)' }],
      { duration: 1900 + Math.random() * 2300, delay: Math.random() * 1600 },
    ).onfinish = () => bit.remove()
  }
}
// Keep labels out of the silhouettes of the news stand, bank and neighboring towers.
function arrangeLabels() {
  if (!lots.length) return
  const obstacles = lots.flatMap((o, i) => {
    if (!o.b.childElementCount) return []
    const b = o.b.getBBox()
    return [{ x: P[i].x + b.x, y: P[i].y + b.y, w: b.width, h: b.height, i }]
  })
  const occupied = pl
    .filter((p) => !p.out && P[p.pos])
    .map((p) => ({ x: P[p.pos].x - 27, y: P[p.pos].y - (roster[p.i]?.managed?130:113), w: 54, h: roster[p.i]?.managed?132:115 }))
  const hit = (a, b) =>
    a.x < b.x + b.w + 2 && a.x + a.w + 2 > b.x && a.y < b.y + b.h + 2 && a.y + a.h + 2 > b.y
  const bank=i=>L[i]?.type==='bank'
  for (const [i, o] of [...lots.entries()].sort(([a],[b])=>Number(bank(b))-Number(bank(a)))) {
    const { x, y } = P[i],
      height = o.n2.textContent ? 31 : 17
    const w=Math.max(o.n1.getComputedTextLength(),o.n2.getComputedTextLength())+3
    const pad=o.crown?19:0
    if(o.crown)o.crown.setAttribute('transform','translate('+(-w/2-9)+' 9)')
    const box = { x:x-w/2-pad, y:y+1, w:w+pad, h:height }
    const offsets = [
      [0, 0],
      [0, 9],
      [-14, 6],
      [14, 6],
      [0, -14],
      [-28, 12],
      [28, 12],
      [0, 22],
      [0, -34],
      [0, 32],
      [-36, 23],
      [36, 23],
      ...(bank(i)?[[0,44],[0,58],[-70,28],[70,28],[0,-105]]:[]),
    ]
    // Keep the name by its deed even when a taller building stands directly in front.
    let best, penalty=Infinity
    for (const [dx,dy] of offsets.concat([[-34,0],[34,0],[-44,9],[44,9],[-44,-16],[44,-16]])) {
      const candidate={...box,x:box.x+dx,y:box.y+dy}
      if(occupied.some(b=>hit(candidate,b)))continue
      let score=Math.abs(dx)+Math.abs(dy)*1.5
      for(const b of obstacles){
        if((b.i===i && dy>=0)||!hit(candidate,b))continue
        const overlap=(a,w,c,v)=>Math.max(0,Math.min(a+w,c+v)-Math.max(a,c))
        score+=overlap(candidate.x,w,b.x,b.w)*overlap(candidate.y,height,b.y,b.h)/6
      }
      if(score<penalty){best={candidate,dx,dy};penalty=score}
      if(!score)break
    }
    if(best){
      o.n.setAttribute('transform','translate('+(x+best.dx)+' '+(y+best.dy)+')')
      occupied.push(best.candidate)
    }
    o.n.style.visibility=best?'':'hidden'
  }
}
const rentTiming=s=>s.duel?'还有 '+(s.growthEvery-s.duel%s.growthEvery)+' 天长楼':'决战前租金固定'
function routeInfo(t, path, funds) {
  if(t.type==='bank')return '银行 +'+money(funds.reward)+'，利息 '+money(funds.interest)
  if(t.type.startsWith('cash'))return '现金 +'+money(snapshot.cashTile)
  if (!t.price) return t.name
  if (t.owner === my) return '自己的地'
  if (t.owner < 0) return funds.balance >= t.price
    ? '可买 '+money(t.price)+'，余 '+money(funds.balance-t.price)
    : '不足 '+money(t.price)
  if (snapshot.players[t.owner].jailed > 0 || snapshot.players[t.owner].stay === 'jail') return '地主坐牢，免租'
  if (pl[my].allies.includes(pl[t.owner].name)) return '免租'
  const raw=t.type==='util'?utilMult(t)*path.length:rent(t)
  const due=Math.min(raw,funds.rentLimit??Infinity)
  if(t.building==='大饭店')return '付 '+money(due)+' · 停1天'
  if(t.building==='商业中心' && due===raw && funds.rentLimit!==raw)return '付 '+money(due)+'～'+money(Math.min(3*raw,funds.rentLimit??Infinity))
  return '付租 '+money(due)
}
const routeColors = ['#65c2ff', '#ffab57', '#64e4c1', '#deb0ff', '#ff91ad','#f2d562','#85def4','#fb9477','#c4eb6c','#c5c7ff','#ffbede']
let guides=[]
function alignGuides(){
  const step=192
  for(const g of guides){
    const pts=g.ids.map(id=>toScreen(P[id].x,P[id].y))
    const signature=pts.map(x=>x.map(Math.round)).join()
    if(g.signature===signature)continue
    g.signature=signature
    let angle
    const frames=[]
    const add=(x,y,deg,scale,offset)=>frames.push({transform:'translate3d('+x+'px,'+y+'px,0) rotate('+deg+'deg) scale('+scale+')',offset})
    const n=pts.length-1
    for(let j=0;j<n;j++){
      const [x,y]=pts[j],[u,v]=pts[j+1]
      let a=Math.atan2(v-y,u-x)*180/Math.PI
      if(angle!=null){
        while(a-angle>180)a-=360
        while(a-angle< -180)a+=360
      }
      const at=(p,k,q)=>add(x+(u-x)*p,y+(v-y)*p,a,k,(j+q)/n)
      if(!j)at(0,0,0)
      at(.16,1,.16)
      at(.84,1,.84)
      if(j===n-1)at(1,g.last?.88:0,1)
      angle=a
    }
    g.anim?.cancel()
    g.anim=g.arrow.animate(frames,{duration:n*step,fill:'both'})
    g.anim.startTime=g.start+g.begin*step
  }
}
let pins = []
function alignPins() {
  if (!pins.length) return
  alignGuides()
  const boxes = []
  const floor = $('dock').getBoundingClientRect().top - 40
  const ceiling = phone ? $('tl').getBoundingClientRect().bottom + 4 : 70
  const sizes = pins.map(({el})=>[el.offsetWidth,el.offsetHeight])
  pins.forEach(({el,pos},i)=>{
    const [x,y] = toScreen(pos.x,pos.y)
    const [w,height] = sizes[i]
    const left = clamp(x-w/2,8,innerWidth-w-8)
    const bottom = floor+32-height
    const below=pins.some(({pos:q})=>q.y<pos.y && Math.abs(q.x-pos.x)*innerWidth/cam.w<w && (pos.y-q.y)*innerHeight/cam.h<height+50)
    const base = clamp(below ? y+21 : y-height-21,ceiling,bottom)
    let top=base
    for(const step of [0,1,-1,2,-2,3,-3,4,-4]){
      const ty=base+step*(height+4)
      if(ty<ceiling || ty>bottom || boxes.some(b=>Math.abs(ty-b.top)<height+3 && left<b.right+4 && left+w>b.left-4))continue
      top=ty
      break
    }
    el.style.transform='translate('+left+'px,'+top+'px)'
    boxes.push({left,right:left+w,top})
  })
}
// Route keys come from the server. The board only chooses between those offers.
let remoteMap=null
function remoteAim(){
  const W=innerWidth,H=innerHeight,small=W<=760
  const left=small?6:Math.min(388,W*.31),right=W-(small?6:W<=900?220:316)
  const top=small?$('tl').getBoundingClientRect().bottom+48:H<500?57:95
  const bottom=small?H-185:H-(H<500?110:135)
  const points=remoteMap.entries.flatMap(e=>e.cells.map(i=>P[i]))
  if(!remoteMap.monster)points.push(P[pl[my].pos])
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const z=Math.min(1.65,Math.max(100,right-left-12)/(w+128),Math.max(90,bottom-top-12)/(h+64))
  Object.assign(aim,{w:W/z,h:H/z,x:x+w/2+(W-left-right)/2/z,y:y+h/2+(H-top-bottom)/2/z})
  remoteMap.bounds={left,right,top,bottom}
  remoteMap.layout=null
}
function alignRemote(){
  const {entries,bounds}=remoteMap
  if(!bounds)return
  if(!remoteMap.layout){
    // Spread touch targets around their projected tile centres. Keep stems attached.
    const {left,right,top,bottom}=bounds
    const placed=[]
    const columns=Math.floor((right-left)/44),rows=Math.floor((bottom-top)/44)
    const centres=entries.flatMap(e=>e.cells.map(i=>({
      x:(P[i].x-aim.x)*innerWidth/aim.w+innerWidth/2,
      y:(P[i].y-aim.y)*innerWidth/aim.w+innerHeight/2
    })))
    const dense=entries.length>columns*rows*.47
    for(const e of entries){
      const pt=P[e.r.end],k=innerWidth/aim.w
      const x=(pt.x-aim.x)*k+innerWidth/2,y=(pt.y-aim.y)*k+innerHeight/2
      let best=Infinity
      for(let radius=0;radius<400&&radius<best;radius+=4){
        const n=radius?32:1
        for(let j=0;j<n;j++){
          const snap=(a,origin,count)=>dense?origin+22+44*clamp(Math.round((a-origin-22)/44),0,count-1):a
          const u=snap(clamp(x+radius*Math.cos(j*2*Math.PI/n),left+22,right-22),left,columns)
          const v=snap(clamp(y-30+radius*Math.sin(j*2*Math.PI/n),top+22,bottom-22),top,rows)
          if(placed.some(p=>Math.abs(p.u-u)<44 && Math.abs(p.v-v)<44))continue
          const d=Math.hypot(u-x,v-y+30)+(centres.some(c=>Math.abs(c.x-u)<23 && Math.abs(c.y-v)<23)?60:0)
          if(d<best){best=d;e.u=u;e.v=v}
        }
      }
      if(!Number.isFinite(best)){e.u=x;e.v=y}
      placed.push(e)
      e.dx=(e.u-x)/k;e.dy=(e.v-y)/k
      e.stem.setAttribute('x2',pt.x+e.dx)
      e.stem.setAttribute('y2',pt.y+e.dy)
    }
    remoteMap.layout=true
  }
  for(const e of entries){
    const pt=P[e.r.end],[x,y]=toScreen(pt.x+e.dx,pt.y+e.dy)
    e.button.style.transform='translate3d('+(x-22)+'px,'+(y-22)+'px,0)'
  }
}
function openRemote(h,reply,monster=false){
  const layer=$('gFork'),entries=[],start=pl[my].pos
  // Use the server's deed ID for both halves of a building, never the street name.
  const targets=new Map()
  if(monster){
    for(const [label,key] of h.options){
      if(Number.isInteger(key) && key>=0)targets.set(key,{key,label,end:key,cells:[]})
    }
    snapshot.lots.forEach((lot,i)=>targets.get(lot[6]??i)?.cells.push(i))
  }
  remoteMap={entries,monster}
  document.body.classList.add('remoteAim')
  S('rect',{x:-6000,y:-6000,width:12000,height:12000,fill:'#050b20',opacity:.45},layer)
  const tiles=S('g',{},layer)
  const line=S('polyline',{fill:'none',stroke:'#ffda71','stroke-linejoin':'round','stroke-linecap':'round','stroke-width':5,'vector-effect':'non-scaling-stroke','pointer-events':'none'},layer)
  if(!monster)S('polygon',{points:poly(dia()),transform:'translate('+P[start].x+' '+P[start].y+')',class:'homeGlow'},layer)
  let picked,armed,done=false
  function preview(e){
    if(picked===e)return
    picked=e
    const r=e.r,t=L[r.end]
    for(const a of entries){
      a.button.classList.toggle('selected',e===a)
      for(const tile of a.tiles){
        tile.setAttribute('fill',e===a?'#ffbb45':'#309ead')
        tile.setAttribute('stroke',e===a?'#ffdf87':'#aff9ff')
        tile.setAttribute('stroke-width',e===a?3:1.5)
      }
    }
    if(monster){
      $('who').textContent=phone?'再点一次拆除':'怪兽 · 拆除建筑'
      $('what').textContent=r.label
      return
    }
    line.setAttribute('points',[start,...r.path].map(i=>P[i].x+','+P[i].y).join(' '))
    const info=t.type==='tax'?'缴税 '+money(DATA[r.end][2]*snapshot.index):
      t.type==='util' && rent(t)>0 && t.owner>=0 && t.owner!==my && !pl[my].allies.includes(pl[t.owner].name)
      ? '付租 '+money(Math.min(utilMult(t)*r.steps,r.funds.rentLimit??Infinity)):routeInfo(t,r.path,r.funds).replace(/，余 .*/,'')
    const due=t.owner>=0 && t.owner!==my ? info.replace(/^付租? /,'付'+pl[t.owner].name+' ') : info
    const via=r.salary?'过起点 +'+money(r.salary):r.funds.reward && t.type!=='bank'?'过银行 +'+money(r.funds.reward):''
    $('who').textContent=r.steps+' 步 · '+sitePrefix(r.end)+t.name
    $('what').textContent=[via,due===t.name?'':due].filter(Boolean).join(phone?'\n':' · ')||'到达'+t.name
  }
  const seen=new Set()
  for(const r of monster?targets.values():h.routes){
    const signature=monster?r.key:r.path.join('/')
    if(seen.has(signature))continue
    seen.add(signature)
    const p=P[r.end]
    const cells=r.cells||[r.end]
    const markers=cells.map(i=>S('polygon',{points:poly(dia(1)),transform:'translate('+P[i].x+' '+P[i].y+')',
      stroke:'#aff9ff','stroke-width':1.5,'vector-effect':'non-scaling-stroke',fill:'#309ead','fill-opacity':.32,'data-lot':i},tiles))
    const stem=S('line',{x1:p.x,y1:p.y,stroke:'#c2ffff','stroke-width':1.3,'vector-effect':'non-scaling-stroke','pointer-events':'none'},tiles)
    const button=document.createElement('button')
    button.className='stepPin'
    if(isVictorySite(r.end))button.style.outline='2px solid #ffda72'
    button.setAttribute('aria-label',monster?'拆除'+r.label:r.steps+' 步到'+sitePrefix(r.end)+L[r.end].name)
    const dot=document.createElement('b')
    button.dataset.place=L[r.end].name
    dot.textContent=monster?r.key+1:r.steps
    button.append(dot)
    $('pins').append(button)
    const e={r,button,tiles:markers,cells,stem}
    entries.push(e)
    button.onfocus=()=>preview(e)
    for(const node of [...markers,button]){
      node.onpointerenter=ev=>{if(ev.pointerType==='mouse')preview(e)}
      node.onpointerdown=()=>preview(e)
      node.onclick=ev=>{
        ev.stopPropagation()
        if(done || snapshot.phase.id!==h.id)return
        preview(e)
        if(ev.detail && (phone || ev.pointerType==='touch') && armed!==e){armed=e;return}
        done=true
        reply(r.key)
      }
    }
  }
}
function forkUI(h, reply) {
  remoteMap=null
  document.body.classList.remove('remoteAim')
  const layer = $('gFork')
  layer.replaceChildren()
  $('pins').replaceChildren()
  guides=[]
  pins = []
  document.body.classList.toggle('routing', !!h)
  $('btns').classList.toggle('optionsGrid', !!h && h.paths.length>2)
  if (!h) {
    for(const layer of $('mapLayers').querySelectorAll('svg'))layer.unpauseAnimations()
    return
  }
  for(const layer of $('mapLayers').querySelectorAll('svg'))layer.pauseAnimations()
  const at = pl[turn].pos
  const entries = h.paths.map((path,i)=>({path,i,pos:P[path.at(-1)]}))
    .sort((a,b)=>a.pos.x-b.pos.x || a.pos.y-b.pos.y)
  const buttons = [...$('btns').children]
  const multi = entries.length>2
  const tiles = new Map(), edges = new Map()
  entries.forEach(({path},rank)=>{
    let last = at
    for (const id of path) {
      if (!tiles.has(id)) tiles.set(id,new Set())
      tiles.get(id).add(rank)
      if (!edges.has(last)) edges.set(last,new Set())
      edges.get(last).add(id)
      last=id
    }
  })
  const choose = rank => e=>{
    e.stopPropagation()
    if (snapshot.phase===h) reply(h.fork[entries[rank].i])
  }
  const moveTo = id => 'translate('+P[id].x+' '+P[id].y+')'
  S('polygon',{points:poly(dia()),transform:moveTo(at),class:'homeGlow'},layer)
  for (const [id,ranks] of tiles){
    const rank=[...ranks][0]
    const marker=S('polygon',{points:poly(dia(2)),transform:moveTo(id),fill:'transparent'},layer)
    if(ranks.size===1){marker.style.cursor='pointer';marker.onclick=choose(rank)}
  }
  for(const [from,targets] of edges)for(const to of targets){
    const lanes=tiles.get(to)
    S('line',{x1:P[from].x,y1:P[from].y,x2:P[to].x,y2:P[to].y,
      stroke:lanes.size===1?routeColors[[...lanes][0]]:'#eef6ff','stroke-opacity':.45,
      'stroke-width':3,'stroke-linecap':'round','stroke-dasharray':'1 12','pointer-events':'none'},layer)
  }
  const start=document.timeline.currentTime+340
  const shapes=new Map()
  entries.forEach(({path},rank)=>{
    let i=0
    while(i<path.length){
      const group=tiles.get(path[i]), begin=i
      while(i<path.length&&tiles.get(path[i]).size===group.size)i++
      const key=path.slice(begin,i).join('.')
      if(shapes.has(key))continue
      shapes.set(key,true)
      const color=group.size===1?routeColors[rank]:'#d2e6ff'
      const arrow=document.createElement('div')
      arrow.className='guideArrow'
      arrow.innerHTML='<svg viewBox="-30 -24 60 48"><path fill="'+color+'" d="M-15 -2H5L-2 -10H4L15 0 4 10H-2L5 2H-15Z"/></svg>'
      $('pins').append(arrow)
      guides.push({arrow,start,begin,end:i,ids:[begin?path[begin-1]:at,...path.slice(begin,i)],last:i===path.length})
    }
  })
  entries.forEach(({path,pos,i},rank)=>{
    const t=L[path.at(-1)], b=buttons[i], color=routeColors[rank]
    const label=(multi ? (rank+1)+' · ' : '')+sitePrefix(t.i)+t.name
    const info=routeInfo(t,path,h.funds[i])
    const note=(path.length<h.steps?'路障 · '+path.length+'步 ':'')+(info===t.name?'':info)
    b.className='btn route'
    b.style.background=color
    b.style.color='#0b172a'
    b.textContent=label
    if(note){
      const small=document.createElement('small')
      small.textContent=note
      b.append(small)
    }
    $('btns').append(b)
    const pin=document.createElement('button')
    pin.textContent=label
    if(note){
      const text=document.createElement('small')
      text.textContent=note
      pin.append(text)
    }
    pin.style.borderColor=color
    pin.style.color=color
    $('pins').append(pin)
    pins.push({el:pin,pos})
    pin.onclick=choose(rank)
  })
  alignPins()
}
function bankFlight(h) {
  if(h.payout){
    const o=lots[h.bankAt]
    o.b.animate([{filter:'brightness(1)'},{filter:'brightness(1.8) drop-shadow(0 0 14px #ffde62)'},{filter:'brightness(1)'}],1000)
    const label=fxText(o.b,'+'+money(h.payout),-82,'#ffea91',21)
    label.setAttribute('x',82)
    label.animate([{transform:'translateY(0)'},{transform:'translateY(-27px)',opacity:1,offset:.82},{transform:'translateY(-35px)',opacity:0}],1070).onfinish=()=>label.remove()
  }
  const dest = pl[turn].card.querySelector('.m').getBoundingClientRect()
  const coins = Array.from({ length: 7 }, () => {
    const el = document.createElement('span')
    el.className = 'coin bankCoin'
    document.body.append(el)
    return el
  })
  function frame() {
    const t = (Date.now() + offset - h.start) / (h.end - h.start)
    if (snapshot.phase !== h || t >= 1) return coins.forEach(el => el.remove())
    const [x, y] = toScreen(P[h.bankAt].x, P[h.bankAt].y - 22)
    coins.forEach((el, i) => {
      const u = clamp((t - 0.08 - i * 0.046) / 0.6, 0, 1)
      const arc = Math.sin(u * Math.PI)
      const left = x + (dest.left + dest.width / 2 - x) * u + arc * (i - 3) * 9
      const top = y + (dest.top + dest.height / 2 - y) * u - arc * 46
      el.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + (0.55 + arc * 0.6) + ')'
      el.style.opacity = Math.min(1, arc * 6)
    })
    requestAnimationFrame(frame)
  }
  frame()
}
function playPhase(h, prev) {
  if (!prev?.players || prev.phase?.id === h.id) return
  if(h.facility==='hospital'){
    const car=fxGroup($('scene'),'<path d="M-35 -6v-33h46v9h13l12 15v9z" fill="#fff7dd" stroke="#243141" stroke-width="2"/><path fill="#eb454a" d="M-16 -34h6v6h6v6h-6v6h-6v-6h-6v-6h6zM-6 -44h10v5H-6z"/><path d="M14 -27h8l8 11H14z" fill="#4a9dc3"/><circle cx="-20" cy="-6" r="7" fill="#28324b"/><circle cx="22" cy="-6" r="7" fill="#28324b"/>')
    fxMove(car,P[h.zoom].x-56,P[h.zoom].y+2)
    car.animate([{translate:'-100px 0',opacity:0},{translate:'0 0',opacity:1,offset:.42},{translate:'0 0',opacity:1,offset:.84},{translate:'0 0',opacity:0}],1360)
  }
  if (h.bankAt != null) {
    bankFlight(h)
    sfx('earn', .7)
    return
  }
  const cue = {

    monster: 'monster',
    sell: 'sell',
    frame: 'siren',
    redirect: 'siren',
    arrest: 'siren',
    revenge: 'siren',
    pardon: 'draw',
    coup: 'build',
  }[h.scene]
  if(h.scene==='build')sfx('build',.36,.74)
  if(cityShows[h.weather])weatherSound(h)
  if(h.scene==='visit'){sfx('tap',.25,.7);sfx('wood',.38,.55)}
  if (cue) sfx(cue, h.scene === 'monster' ? 0.55 : 0)
  if (h.kind === 'dice') {
    const elapsed = (Date.now() + offset - h.start) / 1000
    sfx('tap', 0.71 - elapsed, 0.46)
    for (let i = 0; i < 2; i++) sfx('roll', diceImpact[i] - elapsed - 0.018, i ? 0.26 : 0.36, diceSample(h, i))
  }
  if (h.kind === 'card') sfx('paper')
  if (h.kind === 'end') sfx('end', 0.78)
  if (h.kind === 'broke') {
    sfx('fall', 0.06, 0.65)
    sfx('broke', 1.25, 0.87)
  }
  if (h.scene === 'rent' && h.amt) {
    const cueAt=(part,key,volume=1)=>{
      const wait=h.start+(h.end-h.start)*part-Date.now()-offset
      if(wait>0)setTimeout(()=>{if(snapshot.phase===h)sfx(key,0,volume)},wait)
    }
    cueAt(.20,'pay')
    if(Math.abs(h.amt)>=100000)cueAt(.39,'pay',.66)
    cueAt(.55,'earn',h.large?.95:.75)
  }
  if (['redirect', 'revenge', 'arrest'].includes(h.scene)) sfx('cuff', h.scene === 'redirect' ? 1.86 : 1.08)
  if (h.kind === 'walk')
    h.path.forEach((_, i) => sfx('step', ((i + 0.52) * (h.end - h.start)) / 1000 / h.path.length, 0.68))
  if (!h.scene && h.kind === 'result') {
    if (
      snapshot.lots.some(
        ([owner, level], i) => owner >= 0 && (owner !== prev.lots[i][0] || level > prev.lots[i][1]),
      )
    )
      sfx('build', 0, 0.74)
    else if (pl.some((p) => p.cash < prev.players[p.i].cash)) sfx('pay')
    else if (pl.some((p) => p.cash > prev.players[p.i].cash)) sfx('earn')
  }
}

// Illustrated field guide. Only illustrations in the viewport run.
const illustrated=new IntersectionObserver(entries=>{
  for(const e of entries){e.target.classList.toggle('visibleArt',e.isIntersecting);if(!e.target.isConnected)illustrated.unobserve(e.target)}
})
function sketch(key,level){
  const root=document.createElement('span')
  root.className='sketch'
  const svg=S('svg',{viewBox:'0 0 180 92','aria-hidden':true},root)
  const group=(x,y,k=1,cls='')=>{
    const node=S('g',{transform:'translate('+x+' '+y+') scale('+k+')'},svg)
    return S('g',{class:cls},node)
  }
  const actor=(x,i=0,cls='')=>{group(x,78,.76,cls).innerHTML=figure(pl[i].look)}
  const word=(x,y,text,color='#ffdf86',cls='')=>{const el=S('text',{x,y,fill:color,'text-anchor':'middle',class:cls,style:'font:bold 16px var(--disp);paint-order:stroke;stroke:#16203a;stroke-width:3px'},svg);el.textContent=text}
  const house=(x,n,cls='',k=.65)=>building(group(x,74,k,cls),{...L.find(t=>t.type==='prop'),level:n,owner:0})
  const cash=(x,cls='')=>special(group(x,64,.8,cls),{type:'cash5000'})
  const icon=(x,name,k=1,cls='')=>{
    const g=group(x,20,k,cls)
    g.setAttribute('fill','none');g.setAttribute('stroke','#17223f');g.setAttribute('stroke-width',2);g.innerHTML=symbols[name]
  }
  S('ellipse',{cx:95,cy:76,rx:76,ry:9,fill:'#101931'},svg)
  if(G.cards[key]){
    const face=miniCard(key)
    root.append(face)
  }
  if(level!=null)house(92,level,'riseArt',.68)
  else if(key.startsWith('tile:'))special(group(90,75,.83,'floatArt'),L.find(t=>t.type===key.slice(5)))
  else switch(key){
    case '先后手':
      group(52,79,.72).innerHTML=figure(7)
      group(126,79,.72).innerHTML=figure(0)
      word(52,20,'1');word(126,20,'2')
      break
    case '掷骰子':actor(47);icon(89,'遥控骰子',1.65,'floatArt');break
    case '买地':actor(44);house(126,0);cash(60,'passArt');break
    case '盖楼':case '大饭店':case '商业中心':
      house(105,3,'riseArt');if(key==='大饭店'){actor(43);word(43,84,'住店')}else if(key==='商业中心'){cash(42,'floatArt');word(42,84,'转盘')}else actor(43);break
    case '拆迁队':case '怪兽':house(134,1);house(134,3,'fallArt');if(key==='怪兽')icon(66,key,1.37,'floatArt');else word(48,48,'−1');break
    case '获胜':actor(91);S('path',{d:'M73 15L68 1 82 8 90 0 99 8 112 1 107 15Z',fill:'#ffce59',class:'floatArt'},svg);break
    case '乌龟':case '路障':case '转向':
      for(const x of [78,111,144])S('path',{d:'M'+x+' 66l17 9-17 9-17-9z',fill:'#53749a'},svg)
      actor(key==='转向'?111:76,0,key==='转向'?'backArt':'stepArt')
      icon(132,key,1.1);break
    case '免罪':case '陷害':case '复仇':
      actor(82);constable(group(142,78,.72,'backArt'))
      if(key==='免罪')S('path',{d:'M115 17v61',stroke:'#f45c67','stroke-width':6},svg)
      else {cuffs(group(110,60,.65),28);if(key==='复仇')actor(154,1)}
      break
    case '免租':case '政变':house(139,2);cash(85,'floatArt')
      if(key==='免租')S('path',{d:'M65 65l40-40',stroke:'#f15967','stroke-width':6},svg)
      else word(87,83,'×2');break
    case '遥控骰子':actor(86);word(136,51,'1–'+G.remote,'#89eff1','floatArt');break
    case '商店':case '抢夺':actor(75);actor(154,1);icon(121,'免租',.85,'backArt');break
    case '同盟':case '均贫':actor(83);actor(149,1);word(116,53,key==='均贫'?'＝':'＋','#90ebbe','floatArt');break
    case '嫁祸':case '收租':actor(68);actor(149,1);cash(70,'passArt');break
    case '决战':actor(51);actor(130,1);word(90,50,'决战');break
    case '涨租':
      for(let i=0;i<4;i++)S('rect',{x:26+i*34,y:61-i*15,width:26,height:16+i*15,rx:4,fill:['#7198ff','#88d6dd','#ffcc64','#ff9275'][i],class:'riseArt'},svg)
      break
    case '变卖':house(57,3,'fallArt');cash(126,'floatArt');break
    default:actor(47);special(group(130,73,.83),{type:'bank'});cash(50,'passArt')
  }
  illustrated.observe(root)
  return root
}
function guideCards(){
  return guideCardRows(G,snapshot,money)
}
function guidePages(){
  const std=M!==MODES.fast,s=snapshot
  const tiles={bank:['银行','经过领 '+money(s.bankAward),'停下另加现金一成，最多 '+money(G.interest*s.index)+'。出生、换位不领。'],
    start:['起点','经过领 '+money(s.bonus),'停下也领，出生不发。'],
    minigame:['机会','当场翻牌结算',std?Object.entries(G.shanghaiEvents).map(([name,pct])=>name+' '+pct+'%').join('，')+'。抽卡可留一张道具卡。':'可能得钱、付罚款、拆楼或补贴末位。'],
    news:['新闻','全城一起看结果','可能发红包或让首富补税。'],
    jail:['监狱','停在这里是探监','探监不罚停。'+(std?'服刑结束自动回路口。':'')],
    gotojail:['进监狱','送到监狱停一天','免罪可挡，也可嫁祸。'],
    hospital:['医院','休息一天','付 '+money(s.index*G.fee)+'，期满自动回路口。住院和坐牢照收租。'],
    cash5000:['现金','领取 '+money(s.cashTile),'停下才领，金额固定。'],
    shop:['商店','随机上架 '+G.stock+' 张','从共用牌堆上架，未售进弃牌堆。满手先选要换的牌，取消不扣钱。'],
    magic:['魔法屋','随机换位','互换位置，不触发经过奖励。'],
    rail:['铁路','多买多收','每多一条铁路，租金翻倍。'],
    util:['公用事业','按骰子点数计租','两家都买下会提高租金。'],
    tax:['税格','按格子金额交税','所得税 $1,000，奢侈税 $750。']}
  tiles.chance=tiles.minigame
  for(const n of [2,3])tiles['card'+n]=['抽卡','抽 '+n+' 张留着用','停下才抽。全桌共用 100 张，每人最多 5 张。牌堆空了才洗回弃牌。']
  const floors=std?G.street:G.quick
  const buildings=std?[['商业中心','转盘决定租金','空地至五级底租为地价 × '+G.mall.join('、')+'，盖楼后再乘转盘 1～3。'],['大饭店','固定租金，停一天','空地至五级为地价 × '+G.hotel.join('、')+'。只收一次。']]:[]
  return [
    [['先后手','开局两骰，大点先走','同点的人单独重掷。头像数字是行动顺序。玩家卡按现金降序，同额按行动顺序，出局者排最后。断线后按普通托管继续，会选路、出牌、买卡和处理租金。重连自动接手。主动开启的托管则保留到手动取消。'],['掷骰子','按点数走','掷前可出一张主动卡。'+(std?'经过或停在银行领钱。':'经过起点领钱。')],['买地',std?'踩到空地可以买':'地价全局固定',std?'放弃就留空，不拍卖。':'空地按标价购买，盖一层花地价的一半。两项都不随收入涨。放弃后仍是空地。'],['盖楼','回到自家地加盖','每次加一层，升级提高房租。'],['收租','别人踩到就付钱',std?'小地空地收地价 ×'+G.street[0]+'，同主同街相邻的地合收。':'决战前房租不随天数涨，凑齐同组租金翻倍。'],['获胜','最后没破产的人赢','付不起先变卖，仍不足就出局。']],
    flattenGuideSections(guideCardSections({ G, snapshot, mode, std, money })),
    Object.entries(tiles).filter(([k])=>L.some(t=>t.type===k)).map(([k,row])=>[...row,'tile:'+k]),
    [...buildings,...floors.slice(1).map((v,i)=>[(i+1)+' 级'+(i===floors.length-2?' · 顶级':''),(std?'小地地价 ×':'基础租金 ×')+v,'地价乘此倍数，再乘当前租金倍率 '+s.mult+'。','楼',i+1]),['变卖','先挑一处卖','按'+(std?'实际花费':'固定地价和建造费')+'退一半，免费层不退钱。超时尽量少损失本金。']],
    [['决战',s.duelRound?'第 '+s.duelRound+' 天开始':'本局不限','每人走一次算一天。进入决战后房租逐步上涨。'],
      ['长楼','每 '+s.growthEvery+' 天免费长一层','有主的可建地免费长楼，免费层变卖不退钱。'+(std?'最高五层，大地首层随机建饭店或商场。':'最高四级酒店。起点和现金格照常发钱。'),'楼',3],
      ['涨租','每 5 天加 0.25 倍','决战第 1 至 5 天按平时收租，第 6 天起 1.25 倍，第 11 天起 1.5 倍，之后照此递增。剩两人也一样。'],
      ['单笔保护','决战每笔最多付 25% 至 50%','家当是现金加买地和盖楼成本。达到在场平均的一半，单笔上限从 25% 起，每 3 天加 5 个百分点，最多 50%。不足一半就付全租。嫁祸看代付人。','收租'],
      ['破产','卖掉的地恢复为无主空地','半价变卖，免费层退零。卖光仍不够就出局，房东只收实际凑到的钱。','收租'],
      ['变卖','不够就卖楼卖地','可挑先卖哪处，付不起就出局。'],
      ...(std?[['贷款','决战前可救急','决战期间银行、现金格和新闻红包照常发钱，不再新增贷款。累计上限 '+money(s.creditLimit)+'，每次收租拿四分之一还。']]:[]),
      ...(s.landmarks?[['地标胜利',s.landmarks.required+' 块达 '+s.landmarks.level+' 级，守 '+s.landmarks.days+' 天','金边空心皇冠是地标，达标后变实心。双格只算一处。决战免费长楼也算，跌破四处要重新计时。点头像查看等级。','获胜']]:[]),
      ['获胜','最后一人获胜',s.landmarks?'也可守住地标提前获胜。':'其他人按出局先后倒排。']]
  ]
}
function guideBox(row,open=false){
  const [name,short,detail,key=name,n]=row
  const b=document.createElement('button')
  b.className='guideBox'
  b.append(sketch(key,n))
  for(const [tag,text] of [['strong',name],['span',short],['small',detail]]){
    const e=document.createElement(tag);e.textContent=text;b.append(e)
  }
  b.lastChild.hidden=!open
  b.onclick=e=>{e.stopPropagation();b.lastChild.hidden=!b.lastChild.hidden}
  return b
}
function openBook(page=0){
  const panel=$('rules')
  panel.hidden=false
  panel.querySelectorAll('.sketch').forEach(el=>illustrated.unobserve(el))
  const tabs=panel.querySelector('nav'),grid=panel.querySelector('section')
  tabs.replaceChildren();grid.replaceChildren()
  ;['怎么玩','卡片','格子','盖楼','决战'].forEach((name,i)=>{
    const b=document.createElement('button');b.textContent=name;b.classList.toggle('selected',i===page)
    b.onclick=()=>openBook(i);tabs.append(b)
  })
  for(const row of guidePages()[page]){
    if(typeof row.section==='string'){
      const heading=document.createElement('div')
      heading.className='guideHeading'
      heading.dataset.section=row.section
      const title=document.createElement('b'),note=document.createElement('small')
      title.textContent=row.title;note.textContent=row.note
      heading.append(title,note);grid.append(heading)
    }else grid.append(guideBox(row))
  }
  grid.classList.toggle('steps',!page)
  panel.scrollTop=0
}

let lineupFrame,openingSound
function clearLineup(){
  const root=$('lineup')
  if(root.hidden)return
  cancelAnimationFrame(lineupFrame)
  root.hidden=true
  root.replaceChildren()
  document.body.classList.remove('starting')
}
function drawLineup(h){
  const root=$('lineup'),ranked=h.kind==='lineup'
  cancelAnimationFrame(lineupFrame)
  root.hidden=false
  document.body.classList.add('starting')
  root.style.setProperty('--count',pl.length<=4?pl.length:Math.ceil(pl.length/2))
  if(root.dataset.match!==String(snapshot.matchId)){
    root.replaceChildren()
    root.dataset.match=snapshot.matchId
  }
  if(!root.childElementCount)for(const p of pl){
    const el=document.createElement('div')
    el.className='starter'
    el.style.setProperty('--c',p.c)
    el.innerHTML='<div class="pair"></div><strong></strong>'+bigFigure(p.look)+'<b></b>'
    for(const cube of cubes)el.firstChild.append(cube.cloneNode(true))
    root.append(el)
  }
  const rolling=[]
  for(const p of pl){
    const node=root.children[p.i],rank=snapshot.turnOrder.indexOf(p.i)+1
    node.lastChild.textContent=p.i===my?'你':p.name
    const roll=h.rolls[p.i],active=h.active?.includes(p.i)
    node.style.order=rank
    node.classList.toggle('locked',!active&&!ranked)
    const pair=node.firstChild,label=node.querySelector('strong')
    pair.hidden=!roll||ranked
    if(ranked||!active){
      pair.hidden=true
      label.textContent=rank
      label.className='number'
    }else if(!roll){
      label.className=''
      label.textContent='待掷'
    }else{
      label.className=''
      const sum=roll.dice[0]+roll.dice[1]
      rolling.push({pair,label,roll,sum})
    }
  }
  const sound=snapshot.matchId+'-'+h.attempt
  if(rolling.length && openingSound!==sound){
    openingSound=sound
    if(Date.now()+offset-rolling[0].roll.at<260)sfx('roll',.06,.48,diceSample(h,0))
  }
  function frame(){
    let busy=false
    for(const {pair,label,roll,sum} of rolling){
      const t=clamp((Date.now()+offset-roll.at)*snapshot.speed/505,0,1)
      const time=.33+1.17*t
      const flat=clamp((time-1.31)/.19,0,1)
      busy ||= t<1
      label.textContent=t===1?sum+' 点':''
      for(let i=0;i<2;i++){
        const cube=pair.children[i],side=i?1:-1
        const beats=contacts[i],elapsed=time-diceImpact[i]
        const drift=clamp(elapsed/.6,0,1)
        const rot=diceRotation(roll.dice[i],i,time,.33,diceImpact[i]+beats.at(-1),drift,0,flat)
        const j=beats.findIndex(v=>v>elapsed)
        const u=j>0?(elapsed-beats[j-1])/(beats[j]-beats[j-1]):0
        const lift=elapsed<0?18*Math.sin(Math.PI*t*4):4*u*(1-u)*[0,8,4,2,1,.5,.3,.1][j<0?0:j]
        cube.style.transform='translate('+side*(14+6*Math.sin(Math.PI*t))+'px,'+(-lift)+'px) scale(.43) '+rot.toString()
        cube.classList.toggle('flat',t===1)
        cube.dataset.face=roll.dice[i]
      }
    }
    if(busy)lineupFrame=requestAnimationFrame(frame)
  }
  frame()
}

// Connection identity is per tab. Explicit exits never request automatic seating.
function forgetSeat(){
  try{sessionStorage.removeItem(sessionKey);sessionStorage.removeItem('view/'+sessionKey)}catch{}
}
function rememberSeat(){
  forgetSeat()
  try{sessionStorage.setItem((viewing?'view/':'')+sessionKey,viewing?viewName:resumeName)}catch{}
}
let leaveTimer
function armLeave(){
  const button=$('leave')
  button.textContent='确定离开'
  button.classList.add('sure')
  clearTimeout(leaveTimer)
  leaveTimer=setTimeout(()=>{button.textContent='离开';button.classList.remove('sure')},4200)
}
$('leave').onclick=()=>{
  if(leaving)return
  const confirmed=$('leave').classList.contains('sure')
  if(!viewing && playing && snapshot?.phase?.kind!=='end' && !confirmed)return armLeave()
  leaving=true
  forgetSeat()
  if(socket?.readyState!==1)return location.reload()
  send({type:'leave',confirmed})
  setTimeout(()=>{if(leaving)location.reload()},2000)
}

const chatPhrases=['快点快点','别来我这','谢谢老板','算你狠','结盟吗','等我一下','这也行','我要翻盘']
let chatLines=[],chatHintTimer,chatName='',chatUnread=0
const chatPanel=$('chatPanel'),chatLog=$('chatLog'),chatText=$('chatText')
const chatButton=$('chatToggle'),chatNew=$('chatNew'),chatSend=$('chatForm').querySelector('button')
const chatNearEnd=()=>chatLog.scrollHeight-chatLog.scrollTop-chatLog.clientHeight<24
let chatFraction=0
function readChat(){
  chatFraction=0
  chatLog.scrollTop=chatLog.scrollHeight
  chatNew.hidden=true
}
function chatBadge(n){
  if(n>chatUnread && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    chatButton.animate([{translate:'0 0'},{translate:'0 -5px'},{translate:'0 0'}],{duration:280})
  chatUnread=n
  chatButton.classList.toggle('unread',n>0)
  chatButton.dataset.count=n>9?'9+':String(n)
  chatButton.setAttribute('aria-label',n?'聊天，未读 '+n+' 条':'聊天')
}
let chatKey=''
function mountChat(){
  const key=seated?'night-city/chat/'+chatName:'night-city/preview-chat'
  if(chatKey===key)return
  chatKey=key
  toggleChat((store(key)??(seated?'open':'closed'))==='open')
}
function chatSize(){
  if(!chatKey)return
  const pinned=chatNearEnd()
  const v=window.visualViewport
  const offset=v?.offsetTop||0,height=v?.height||innerHeight
  const typing=document.activeElement===chatText
  const keyboard=typing && height<innerHeight-80
  const portrait=innerWidth<=760 && innerWidth<=innerHeight
  const small=portrait || innerHeight<=500 || innerWidth<=900
  const compact=small && (!typing || (!keyboard && (document.body.classList.contains('lobby') || !portrait)))
  const width=small?Math.min(innerWidth-20,compact?202:310):284
  const dock=$('dock').getBoundingClientRect()
  chatPanel.classList.toggle('compact',small)
  const inset=parseFloat(getComputedStyle(chatPanel).right)
  const obstacle=dock.height && !document.body.classList.contains('remoteAim') && dock.right>innerWidth-width-inset-4
  let bottom=keyboard?offset+height-4:innerHeight-(small?9:16)
  if(!keyboard && portrait && $('end').classList.contains('on'))bottom=$('end').querySelector('.panel').getBoundingClientRect().top-8
  else if(!keyboard && obstacle)bottom=Math.min(bottom,dock.top-6)
  if(!keyboard && portrait && document.body.classList.contains('routing'))bottom=Math.min(bottom,dock.top-10)
  const top=keyboard?offset+4:Math.max(offset+4,$('tools').getBoundingClientRect().bottom+5,portrait?$('tl').getBoundingClientRect().bottom+4:0)
  const size=Math.min(compact?162:typing?334:302,Math.max(112,bottom-top))
  for(const el of [chatButton,chatPanel]){
    el.style.bottom=keyboard?(innerHeight-bottom)+'px':'max('+ (innerHeight-bottom)+'px, calc(9px + var(--sb)))'
  }
  chatPanel.style.width=width+'px'
  chatPanel.style.height=size+'px'
  chatPanel.classList.toggle('short',compact||size<230)
  chatPanel.classList.toggle('typing',typing)
  if(pinned)readChat()
}
for(const target of [window,window.visualViewport])target?.addEventListener('resize',chatSize)
window.visualViewport?.addEventListener('scroll',chatSize)
const chatLayout=new ResizeObserver(chatSize)
for(const id of ['tl','tools','dock','btns','begin','menu','end'])chatLayout.observe($(id))
function toggleChat(open){
  chatButton.hidden=open
  chatPanel.hidden=!open
  store(chatKey,open?'open':'closed')
  chatButton.setAttribute('aria-expanded',String(open))
  if(open){
    chatBadge(0)
    chatSize()
    readChat()
  }else {chatText.blur();chatSize()}
}
chatButton.onclick=()=>toggleChat(true)
$('chatClose').onclick=()=>toggleChat(false)
chatNew.onclick=readChat
chatLog.onscroll=()=>{if(chatNearEnd())chatNew.hidden=true}
for(const node of [chatPanel,chatButton,$('social')])node.addEventListener('click',e=>e.stopPropagation())
chatText.oninput=()=>chatSend.disabled=!chatText.value.trim()
chatText.onfocus=chatText.onblur=()=>requestAnimationFrame(chatSize)
function chatHint(message){
  $('chatNote').textContent=message
  clearTimeout(chatHintTimer)
  chatHintTimer=setTimeout(()=>$('chatNote').textContent='',2600)
}
function postChat(text){
  if(!text||!seated)return false
  if(socket?.readyState!==1){chatHint('重连中，请稍后发送');return false}
  send({type:'chat',text})
  return true
}
chatSend.onpointerdown=e=>e.preventDefault()
$('chatQuick').onmousedown=e=>e.preventDefault()
$('chatForm').onsubmit=e=>{
  e.preventDefault()
  if(postChat(chatText.value.trim())){
    chatText.value=''
    chatSend.disabled=true
    if(chatPanel.classList.contains('compact'))chatText.blur()
  }
}
$('chatQuick').addEventListener('wheel',e=>{
  if(e.deltaX || e.ctrlKey)return
  e.preventDefault()
  $('chatQuick').scrollLeft+=e.deltaY
},{passive:false})
for(const phrase of chatPhrases){
  const b=document.createElement('button')
  b.textContent=phrase
  b.onclick=()=>{
    if(!postChat(phrase))return
    const keys=$('chatQuick').children
    for(const key of keys)key.disabled=true
    setTimeout(()=>{for(const key of keys)key.disabled=false},1500)
  }
  $('chatQuick').append(b)
}
function ownChat(line){
  return seated && line.viewer===viewing && line.name===chatName
}
function chatAvatar(line){
  const icon=document.createElement('span')
  icon.className='chatAvatar'
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg')
  svg.setAttribute('aria-hidden','true')
  const shape=document.createElementNS(ns,line.viewer?'path':'use')
  if(line.viewer){
    svg.setAttribute('viewBox','0 0 24 24')
    shape.setAttribute('d','M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0')
  }else{
    svg.setAttribute('class','chatFace')
    svg.setAttribute('viewBox','0 0 40 40')
    shape.setAttribute('href','#f'+line.look)
  }
  svg.append(shape)
  icon.append(svg)
  return icon
}
function chatRow(line,prev,fresh=false){
  if(line.system){
    const note=document.createElement('div')
    note.className='chatSystem'
    note.dataset.id=line.id
    note.textContent=line.text
    return note
  }
  const row=document.createElement('div'),text=document.createElement('div')
  const mine=ownChat(line)
  row.className='chatLine'+(mine?' mine':line.viewer?' viewer':'')+(fresh?' fresh':'')
  row.dataset.id=line.id
  if(prev && prev.name===line.name && prev.viewer===line.viewer && prev.look===line.look)row.classList.add('continued')
  if(!mine){
    row.style.setProperty('--sender',HUE[line.look]||'#a8bef2')
    const name=document.createElement('span')
    name.className='chatName'
    name.textContent=line.name+(line.viewer?' · 观战':'')
    row.append(chatAvatar(line),name)
  }
  text.className='chatBalloon'
  text.textContent=line.text
  row.append(text)
  return row
}
function boardChat(line){
  if(!playing||!seated)return
  const seat=roster.findIndex(s=>s.look===line.look)
  const anchor=line.viewer?$('social'):pl[seat]?.card
  if(!anchor)return
  anchor.querySelector('.speech')?.remove()
  const bubble=document.createElement('span'),text=document.createElement('span')
  bubble.className='speech'+(ownChat(line)?' mine':line.viewer?' viewer':'')
  text.textContent=(line.viewer?line.name+' · 观战　':'')+line.text
  bubble.append(text)
  anchor.append(bubble)
  setTimeout(()=>bubble.remove(),4100)
}
function receiveChat(m){
  if(m.type==='chatError'){
    return chatHint(m.message)
  }
  const last=chatLines.at(-1),history=m.type==='history'
  if(!history && m.line.id<=(last?.id||0))return
  if(!history && m.line.id!==(last?.id||0)+1){syncRoom();return}
  const pinned=chatNearEnd()
  // Anchor the visible message when the oldest of fifty rows expires.
  const anchor=!pinned && !chatPanel.hidden && [...chatLog.children].find(r=>r.getBoundingClientRect().top>=chatLog.getBoundingClientRect().top)
  const y=anchor && anchor.getBoundingClientRect().top
  if(history){
    chatLines=m.lines
    chatLog.replaceChildren(...chatLines.map((line,i)=>chatRow(line,chatLines[i-1])))
  }else{
    chatLines.push(m.line)
    chatLog.append(chatRow(m.line,last,true))
    if(chatLines.length>50){
      chatLines.shift()
      chatLog.firstChild.remove()
      chatLog.firstChild.classList.remove('continued')
    }
    if(!m.line.system)boardChat(m.line)
  }
  const incoming=(history?chatLines.filter(l=>last && l.id>last.id):[m.line]).filter(l=>!l.system && !ownChat(l)).length
  if(chatPanel.hidden){
    if(incoming)chatBadge(chatUnread+incoming)
  }else if(pinned)readChat()
  else{
    const row=anchor && chatLog.querySelector('[data-id="'+anchor.dataset.id+'"]')
    if(row){
      // Some browsers round scrollTop to whole pixels on every eviction.
      const wanted=chatLog.scrollTop+row.getBoundingClientRect().top-y+chatFraction
      chatLog.scrollTop=wanted
      chatFraction=wanted>0?wanted-chatLog.scrollTop:0
    }else chatFraction=0
    if(incoming)chatNew.hidden=false
  }
}

// Connection state is independent of the active decision and its deadline.
let linkDelay,linkHide
function linkLost(){
  if(updating||away || leaving)return
  if(!playing || !seated || viewing)return statusText('断线了，正在重连…',0)
  const n=$('linkNotice')
  if(linkDelay || (!n.hidden && !n.classList.contains('back')))return
  linkDelay=setTimeout(()=>{
    linkDelay=null
    if(away || leaving)return
    clearTimeout(linkHide)
    n.hidden=false
    n.classList.remove('back')
    n.querySelector('b').textContent='断线了，正在重连'
  },650)
}
function linkRestored(){
  clearTimeout(linkDelay)
  linkDelay=null
  const n=$('linkNotice')
  if(n.hidden)return
  n.classList.add('back')
  n.querySelector('b').textContent='回来了'
  clearTimeout(linkHide)
  linkHide=setTimeout(()=>n.hidden=true,800)
}
const robotHead='<path d="M10 6V3m-8 8v3m16-3v3" fill="none" stroke="#83dafa" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="3" r="1.6" fill="#ffbf49"/><rect x="3" y="6" width="14" height="11" rx="4" fill="#b4ebff"/><path class="botEyes" stroke="#14203b" stroke-width="2.2" stroke-linecap="round" d="M7.5 10v2m5-2v2"/>'
function addTrustBadge(card,look){
  const face=card.firstElementChild
  face.classList.add('seatFace')
  const glasses=[1,3,7].includes(look)
  const skin=glasses?(look===3?'#fff':'#191932'):look===2?'#ffcfa6':look===4?'#f2c49c':'#ffd9b8'
  const eyelids=S('g',{class:'sleepEyes',transform:'translate(0 '+(look===2?-2:0)+')'},face)
  for(const x of [15.6,24.4]){
    S('ellipse',{cx:x,cy:22,rx:glasses?2.8:3.7,ry:2.6,fill:skin},eyelids)
    S('path',{d:'M'+(x-2.2)+' 21.5q2.2 2.6 4.4 0',fill:'none',stroke:glasses&&look!==3?'#fff':'#281d31','stroke-width':1.6,'stroke-linecap':'round'},eyelids)
  }
  card.insertAdjacentHTML('beforeend','<span class="signalOff"><svg viewBox="0 0 16 16"><path d="M2 4Q8 0 14 4M5 7Q8 5 11 7M7 10q1-1 2 0M2 2l12 12"/></svg></span>'+
    '<span class="trustBadge"><svg viewBox="0 0 20 20">'+robotHead+'</svg><b>托管中</b></span>')
}
function addTrustToken(p){
  const badge=S('g',{class:'tokenTrust',transform:'translate(0 -107)'},p.tag)
  S('rect',{x:-24,y:-10,width:48,height:20,rx:10,fill:'#141d38',stroke:'#83dafa','stroke-width':1.5},badge)
  S('g',{class:'tokenBot',transform:'translate(-23 -9) scale(.9)'},badge).innerHTML=robotHead
  S('text',{x:8,y:4,'text-anchor':'middle',style:'font:700 12px var(--disp);fill:#e9f7ff'},badge).textContent='托管'
}
function updateTrust(p,managed){
  const c=p.card, gold=managed&&!!roster[p.i]?.evolved
  const advanced=managed&&!!roster[p.i]?.strategic
  const title=advanced?'高级托管':gold?'超级托管':'托管中'
  p.tok?.classList.toggle('superPilot',gold)
  c.classList.toggle('superPilot',gold)
  c.classList.toggle('strategicPilot',advanced)
  if(managed)c.querySelector('.trustBadge b').textContent=title
  const label=p.tok?.querySelector('.tokenTrust text')
  if(label)label.textContent=advanced?'高级':gold?'超级':'托管'
  p.tok?.classList.toggle('managed',managed)
  if(managed===c.classList.contains('managed') && !(p.out&&c.classList.contains('returned')))return
  const back=!managed&&!p.out&&snapshot.phase.kind!=='end'
  clearTimeout(c.badgeTimer)
  c.classList.toggle('managed',managed)
  arrangeLabels()
  c.classList.toggle('returned',back)
  c.querySelector('.trustBadge b').textContent=back?'回来了':title
  if(back)c.badgeTimer=setTimeout(()=>c.classList.remove('returned'),1200)
}

// The draw order never leaves the server. Only discards can be inspected.
const superKey=DEVELOPER_STORAGE_KEY+'/super'
let superState=createDeveloperState(developerState.enabled&&store(superKey)==='1')
const superEnabled=()=>developerState.enabled&&superState.enabled
function tapMonster(){
  if(!developerState.enabled||superEnabled()||$('discardList').hidden)return
  superState=tapDeveloper(superState,Date.now())
  if(superState.enabled){
    store(superKey,'1')
    refreshHud()
  }
}
$('deckKey').onclick=()=>{
  if(!superEnabled())superState=createDeveloperState()
  const list=$('discardList')
  list.hidden=!list.hidden
  $('deckKey').setAttribute('aria-expanded',String(!list.hidden))
}
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#shoe')&&!$('discardList').hidden)$('deckKey').click()
},true)
function updateDeck(prev){
  const m=snapshot,key=$('deckKey'),list=$('discardList')
  $('shoe').hidden=m.phase.kind==='end'
  key.querySelector('b').textContent='剩 '+m.remaining
  const cycle=!prev||prev.shuffles!==m.shuffles
  if(cycle&&!calm)key.firstElementChild.animate([
    {transform:'rotate(-12deg)'},{transform:'translateX(-14px) rotate(-28deg)'},{transform:'rotate(10deg)'},{transform:'none'}
  ],500)
  if(!prev&&!list.hidden)key.click()
  if(cycle||prev.discards.length!==m.discards.length){
    const header=document.createElement('strong')
    header.textContent='弃牌堆 · '+m.discards.length+' 张'
    list.replaceChildren(header)
    for(const name of Object.keys(G.cards)){
      const count=m.discards.filter(x=>x===name).length
      const row=document.createElement('span'),n=document.createElement('b')
      row.textContent=name
      n.textContent=count
      row.append(n)
      if(name==='怪兽'){
        row.style.touchAction='manipulation'
        row.style.userSelect='none'
        row.onclick=tapMonster
      }
      row.classList.toggle('empty',!count)
      list.append(row)
    }
  }
  const grow=$('growClock')
  grow.hidden=!m.duel
  grow.textContent=m.phase.scene==='growth'?'今天长楼':'还有 '+(m.growthEvery-m.duel%m.growthEvery)+' 天长楼'
}
function swapHand(h,actions,reply){
  const offer=document.createElement('div')
  offer.className='newCard'
  const info=document.createElement('div'),title=document.createElement('b'),detail=document.createElement('small')
  title.textContent=h.text
  detail.textContent=help[h.swap]
  info.append(title,detail)
  offer.append(miniCard(h.swap),info)
  actions.append(offer)
  for(const [name,i] of h.options){
    const b=document.createElement('button')
    b.className='btn'
    if(i<0){
      b.textContent=h.price?'取消购买':'不要新牌'
      b.classList.add('decline')
    }else{
      b.setAttribute('aria-label','换掉'+name)
      b.append(miniCard(name),document.createTextNode('换掉'))
    }
    b.onclick=()=>reply(i)
    actions.append(b)
  }
}

// Project server paths onto the isometric board. Never infer a heading from screen motion.
function showHeadings(h, reversed=false) {
  const trail=$('headingTrail')
  trail.replaceChildren()
  const paths=h.actor===my && h.kind==='ask' && (reversed?h.aboutFace:h.headingRoutes)
  // One source of truth for every arrow: the player's own HUD/token colour.
  const tone=pl[my]?.c||HUE[my]||'#ff5a5f'
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI
  for(const player of pl){
    const group=player.pointerGroup
    group.replaceChildren()
    if(player.out || player.stay || h.rolls || h.scene || h.path || h.kind==='end')continue
    const active=player.i===my && paths
    const color=player.c||HUE[player.i%HUE.length]
    const origin=P[player.pos]
    const targets=active?new Set(paths.map(path=>path[0])):player.heading
    for(const id of targets??[]){
      const dir=angle(origin,P[id]),rad=dir*Math.PI/180,ux=Math.cos(rad),uy=Math.sin(rad)
      // Step the badge just off the pawn: below it for board directions, to its right if vertical.
      const beside=Math.abs(ux)>=Math.abs(uy)?[0,1]:[ux>=0?1:-1,0],gap=active?5:7
      // Start the arrow beyond the pawn silhouette: larger arrows must not cover it or its name tag.
      const base=S('g',{transform:'translate('+beside[0]*gap+' '+beside[1]*gap+') rotate('+dir+') translate('+(active?13:8)+' 0) scale('+(active?1.15:1.4)+')'},group)
      const shape=active?'M15 -5H30V-13L49 0 30 13V5H15Z':'M16 -7L30 0 16 7 19 0Z'
      // Pale 2px outer keyline under the dark outline keeps every colour legible on any tile.
      S('path',{d:shape,fill:'none',stroke:'#fff8e6','stroke-width':active?7.6:6.2,'stroke-linejoin':'round','stroke-linecap':'round',opacity:1},base)
      S('path',{d:shape,fill:color,stroke:'#0a1d32','stroke-width':active?4:2.5,'stroke-linejoin':'round',opacity:1},base)
    }
  }
  if(!paths)return
  const edges=new Set()
  for(const path of paths){
    let from=pl[my].pos
    for(const [i,to] of path.entries()){
      const key=from+'-'+to, a=P[from], b=P[to]
      from=to
      if(edges.has(key))continue
      edges.add(key)
      const len=Math.hypot(b.x-a.x,b.y-a.y)
      const segment=S('g',{transform:'translate('+a.x+' '+(a.y-5)+') rotate('+angle(a,b)+')',
        opacity:1-i*.13,stroke:tone,fill:'none','stroke-linecap':'round'},trail)
      S('path',{d:'M4 0H'+(len-4),'stroke-width':5,opacity:reversed?.72:.45,...(reversed?{'stroke-dasharray':'10 8'}:{})},segment)
      const tip=S('g',{transform:'translate('+(len*.58)+' 0)'},segment)
      const arrow=S('path',{d:'M-7 -8L2 0 -7 8 M4 -8L13 0 4 8','stroke-width':4.5,
        'stroke-linejoin':'round',class:'flowTip'},tip)
      arrow.style.animationDelay=(-i*.24)+'s'
    }
  }
}
