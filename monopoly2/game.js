import { pilotChoice } from './pilot.js'
import { randomInt } from 'node:crypto'
import { MODES, MAPS } from './board.js'

const cash = (n) => '$' + n.toLocaleString('en-US')
const sample = (a) => a[randomInt(a.length)]
const items = {
  block: '路障',
  slow: '乌龟',
  reverse: '转向',
  steal: '抢夺',
  free: '免租',
  pardon: '免罪',
  remote: '遥控骰子',
  redirect: '嫁祸',
  revenge: '复仇',
  ally: '同盟',
  equal: '均贫',
  coup: '政变',
  frame: '陷害',
  monster: '怪兽',
}
export const deck = Object.keys(items)
const priceOf = (k) => [800, 1500, 3000, 5000][tier(k)]
const tier = (k) => (k==='revenge' || deck.indexOf(k) < 6 ? 0 : deck.indexOf(k) < 11 ? 1 : k === 'monster' ? 3 : 2)
export const weights = {
  monster: 2,
  equal: 3,
  ally: 2,
  redirect: 4,
  revenge: 4,
  frame: 8,
  coup: 5,
  block: 11,
  remote: 8,
  steal: 12,
  free: 11,
  pardon: 11,
  reverse: 11,
  slow: 8,
}
export const shanghaiEvents = {
  抽卡:20, 住院:20, 坐牢:8, 横财:16, 罚单:12, 拆迁队:12, 劫富济贫:12,
}
const chancePool=Object.entries(shanghaiEvents).flatMap(([key,count])=>Array(count).fill(key))
const reasons = {
  坐牢: [
    '没扶老奶奶过马路',
    '买蜜雪冰城不买星巴克',
    '穿睡衣逛恒隆广场',
    '跟弄堂爷叔下棋悔棋三次',
    '在静安寺求暴富不给香火钱',
    '点一杯美式在咖啡店坐8小时',
    '在法餐厅问有没有老干妈',
    '在相亲角给自己贴简历',
    '在爱马仕门口问有没有拼单',
    '穿拖鞋去喝下午茶',
    '在西餐厅用筷子吃牛排',
    '给老板的咖啡换成速溶',
    '在静安寺门口卖盗版平安符',
    '在健身房只洗澡不健身',
    '偷吃邻居腊肉',
    '带丈母娘吃沙县小吃',
    '在迪士尼冒充米老鼠收合影费',
  ],
  罚单: [
    '共享单车停到别人家大厅',
    '偷开邻居老奶奶的电动轮椅',
    '被上海人听出浙江口音',
    '当着上海人的面说浦东是乡下',
    '喝咖啡没拍照直接喝',
    '在安福路穿得太普通影响街拍',
    '住在昆山说自己是上海人',
    '喝完蜜雪冰城把杯子扔在星巴克',
    '带茶叶蛋进米其林餐厅',
    '在咖啡店点豆浆',
    '遛狗没给狗穿衣服',
    '在武康路骑车没有松弛感',
    '说上海话只会一句侬好',
    '在弄堂晒被子挡了阿姨的太阳',
    '拿咖啡杯装白开水假装上班',
    '在外滩放风筝缠住东方明珠',
    '朋友圈定位陆家嘴其实在松江',
    '去进口超市只试吃不买',
  ],
  住院: [
    '看到一杯咖啡58块犯高血压',
    '地铁上装睡不让座落枕',
    '在网红店排队3小时站到腿抽筋',
    '听爷叔讲股票犯高血压',
    '去city walk崴脚',
    '听到隔壁拆迁拿了八套房气晕',
    '在安福路假装被街拍笑到脸僵',
    '喝中药拿铁喝出内伤',
    '点了一份上海菜甜到血糖爆表',
    '在地铁上跟阿姨抢座被包砸',
    '被相亲角阿姨问有没有房胸口痛',
    '在陆家嘴抬头看楼扭到脖子',
    '给咖啡拍照拍到手腕扭伤',
    '健身房只拍照没热身拉伤',
  ],
}
function shuffled(lines, previous) {
  const stack = [...lines]
  for (let i=stack.length-1;i>0;i--) {
    const j=randomInt(i+1)
    ;[stack[i],stack[j]]=[stack[j],stack[i]]
  }
  if (stack.at(-1)===previous) stack.reverse()
  return stack
}
export const guideData={
  shanghaiEvents,handLimit:5,
  cards:Object.fromEntries(deck.map(k=>[items[k],[priceOf(k),weights[k]]])),
  hotel:[.5,.8,1.9,4,7,11],mall:[.5,.5,1.25,3,5,8],
  street:[.5,1,1.75,4,7,11],quick:[.3,.9,1.8,3,4.5],
  freeShanghai:1500,stock:4,fine:750,slow:2,guard:2,remote:12,
  stay:2,alliance:3,interest:1500,fee:500,maxRent:9000000
}
export const bag = deck.flatMap((k) => Array(weights[k]).fill(k))
const keepValue = {
  free:100, remote:94, steal:82, frame:72, monster:68, coup:62, block:56, slow:52,
  reverse:46, equal:38, ally:32, redirect:12, revenge:6, pardon:2,
}
const label = (t) => t.name + '·' + (t.i + 1) + '号' + (t.level ? ' ' + t.level + '级' : '')

const ownable = ['prop', 'big', 'rail', 'util']

// A game owns the ledger, map, random draws and a single pending decision.
// The transport may only identify a seat and submit one of the offered values.
export const funds = [20000,40000,60000]
const presets = {
  std:[[40,75,120],[35,80,125],[35,75,105],[25,30,55,65,84],[25,48,63],[20,40,54],[18,35,42]],
  fast:[[28,60,100],[45,64,90],[30,46,66],[24,37,53],[23,33,43],[23,30,39],[23,30,38]],
}
for (const [key,city] of Object.entries(MAPS)) presets[key]=presets[city.presets]
export const choices = (mode,n) => [...presets[mode][Math.max(2,n)-2],0]
export const defaultLimit = (mode,n) => choices(mode,n)[0]
export const limits = Object.fromEntries(Object.entries(presets).map(([k,v])=>[k,[0,...v.flat()]]))

export function showdownRules(mode,count,day) {
  return {growthEvery:mode!=='fast'?4:16,maxLevel:mode!=='fast'?5:4,rentStep:0.25,rentEvery:5}
}

export class Game {
  constructor(mode, names, io) {
    this.mode = mode
    this.io = io
    this.duelRound = limits[mode].includes(io.duelRound) ? io.duelRound : defaultLimit(mode, names.length)
    const m = this.m = MODES[mode]
    this.std = mode !== 'fast'
    Object.assign(this,showdownRules(mode,names.length,this.duelRound))
    if (this.std) {
      this.reasonDecks = new Map(Object.entries(m.text?.reasons??reasons).map(([key,lines])=>[key,shuffled(lines)]))
      this.usedSpecials = new Set()
      this.recentRent = new Set()
    }
    this.treaties = new Map()
    this.round = m.round
    this.turnOrder = names.map((_,i)=>i)
    this.turn = this.final = 0
    this.seq = this.matchId = randomInt(1, 2 ** 40)

    this.log = []
    this.pile = shuffled(bag)
    this.discard = []
    this.stock = []
    this.shuffles = 0
    this.pairDay = 0
    this.eliminations = 0

    this.speed = io.rate || 1
    this.players = names.map((name, i) => ({
      i,
      name,
      pos: m.start?.[0] ?? (this.std ? 11 : 0),
      from: m.start?.[1] ?? (this.std ? 10 : 39),

      slow: 0, slowGuard: 0,
      cash: this.std && funds.includes(io.opening) ? io.opening : m.cash,
      debt: 0, borrowed: 0,
      items: [],
      out: false,
      skip: false,
      stay: null,
    }))
    this.lots = m.data.map(([type, name, v, group], i) => ({
      i,
      type,
      name,
      group,
      price: ownable.includes(type) ? v : 0,
      amount: type === 'tax' ? v : 0,
      owner: -1,
      level: 0,
      costs: [],
    }))
  }
  get alive() {
    return this.players.filter((p) => !p.out)
  }
  get market() { return 1 }
  cardPrice(k) {
    if(this.std && k==='free')return guideData.freeShanghai
    return priceOf(k)
  }
  get duel() {
    return this.final ? this.round - this.final + 1 : 0
  }
  get creditLimit() { return this.players.length >= 7 ? 40000 : this.players.length <= 4 ? 150000 : 100000 }
  factorAt(day) {
    return 1+Math.floor((day-1)/this.rentEvery)*this.rentStep
  }
  get rentPercent() {
    return Math.min(50,25+5*Math.floor((this.duel-1)/3))
  }
  rentLimit(p,income=0) {
    if(!this.duel)return Infinity
    const alive=this.alive
    // Free floors cost nothing. Debt does not reduce the gross basis.
    const gross=p.cash+income+2*this.recovery(p)
    const total=income+alive.reduce((sum,q)=>sum+q.cash+2*this.recovery(q),0)
    if(!gross || gross*2*alive.length<total)return Infinity
    return Math.floor(gross*this.rentPercent/100)
  }
  collectibleRent(p,n) {
    return Math.min(n,this.rentLimit(p))
  }
  get showdownFactor() { return this.factorAt(this.duel) }
  duelRent(day) {
    return Math.round(this.factorAt(day)*100)/100
  }
  get mult() {
    return this.duel ? this.duelRent(this.duel) : 1
  }
  get raiseText() {
    return this.duel?'还有 '+this.raise+' 天涨到 '+this.duelRent(this.duel+this.raise)+' 倍':''
  }
  get raise() {
    return this.duel ? this.rentEvery-(this.duel-1)%this.rentEvery : null
  }
  get cashTile() { return this.std ? 2000 : 1000 }
  get bonus() { return this.std ? 0 : this.m.salary }
  lot(i) {
    return this.lots[this.m.root?.[i] ?? i]
  }
  price(t) {
    return t.price
  }
  cost(t,level=t.level) {
    if (!this.std) return this.price(t) / 2
    const base = (t.type === 'big' ? [2000, 3000, 7000, 18000, 40000] : [1000, 1500, 6000, 15000, 35000])[
      level
    ]
    return base || 0
  }
  coupPrice(t) {
    let replacement=this.price(t)
    for(let level=0;level<t.level;level++)replacement+=this.cost(t,level)
    return 2*replacement
  }
  mine(p) {
    return this.lots.filter((t) => t.owner === p.i)
  }
  worth(p) {
    return p.out ? 0 : p.cash - p.debt + this.mine(p).reduce((s, t) => s + (this.saleCosts(t).reduce((a,v)=>a+v,0)), 0)
  }
  get expired() {
    return this.duelRound > 0 && this.round + 1 >= this.duelRound
  }
  ranking() {
    return [...this.players].sort(
      (a, b) =>
        Number(!!a.out) - Number(!!b.out) ||
        (a.out ? b.exitOrder - a.exitOrder : this.worth(b) - this.worth(a) || a.i - b.i),
    )
  }
  group(t) {
    if (this.m.streets?.[t.group]) return this.m.streets[t.group].map(i=>this.lots[i])
    return this.lots.filter((x) => x.type === 'prop' && x.group === t.group)
  }
  full(t, owner = t.owner) {
    return !this.std && t.type === 'prop' && this.group(t).every((x) => x === t || x.owner === owner)
  }
  inJail(p) {
    return p.jailed > 0 || p.stay === 'jail'
  }
  // owner and level can be overridden to quote the rent before buying or building
  rent(t, d = 1, owner = t.owner, level = t.level) {
    if (owner < 0 || this.inJail(this.players[owner])) return 0
    if (this.std) {
      if (t.type === 'big') {
        const rates =
          t.building === '大饭店' ? guideData.hotel : guideData.mall
        return Math.round(t.price * rates[level] * this.mult)
      }
      const rates = guideData.street
      const street = this.group(t),
        k = street.indexOf(t)
      let n = t.price * rates[level]
      for (const dir of [-1, 1]) {
        for (let j = k + dir; street[j]?.owner === owner; j += dir)
          n += street[j].price * rates[street[j].level]
      }
      return Math.round(n * this.mult)
    }
    const count = this.lots.filter((x) => x.type === t.type && (x === t || x.owner === owner)).length
    if (t.type === 'util') return d * Math.round((count > 1 ? 100 : 40) * this.mult)
    if (t.type === 'rail' || t.type === 'big')
      return Math.round((t.type === 'big' ? t.price * 0.3 : 250) * 2 ** (count - 1) * this.mult)
    return Math.min(guideData.maxRent,Math.round(t.price * guideData.quick[level] * (this.full(t, owner) ? 2 : 1) * this.mult))
  }
  snapshot() {
    return {
      mode: this.mode,
      forecast:this.forecast, landmarks:this.m.landmarks,
      ...(this.mode==='std'?{pearlStage:this.laserDay===this.round||this.phase?.weather==='红色激光'?3:
        this.forecast?.event==='红色激光'?2:this.nextEvent===this.round+2&&this.lots.some(t=>t.owner>=0&&t.level>0)?1:0}:{}),
      eventIn: (this.mode==='dubai'||this.mode==='venice') && this.forecast?.day ? this.forecast.day-this.round : (this.mode==='dubai'||this.mode==='venice') && this.nextEvent>this.round ? this.nextEvent-this.round : null,
      omenTarget: this.mode==='venice' && this.forecast ? (this.omenTarget??null) : null,
      remaining:this.pile.length, discards:this.discard.map(k=>items[k]), shuffles:this.shuffles,
      pairDay:this.pairDay,growthEvery:this.growthEvery,rentEvery:this.rentEvery,raiseText:this.raiseText,
      matchId: this.matchId,
      duelRound: this.duelRound,
      speed: this.speed,
      pausedAt: this.pausedAt,
      round: this.round,
      raise: this.raise,
      turn: this.turn,
      turnOrder: this.turnOrder,
      mult: this.mult,
      duel: this.duel, rentStep:this.rentStep, rentPercent:this.duel?this.rentPercent:null,
      creditLimit:this.creditLimit,highRent:this.highRent,bonus: this.bonus, bankAward:this.bankAward, cashTile: this.cashTile,
      index: this.index,
      shopScale: 1,

      players: this.players.map((p) => ({
        ...p,
        stay: p.out ? null : (p.stay ?? null),
        heading: p.out ? [] : this.paths(p, 1).map(path => path[0]),
        heldSince:p.heldSince??null,
        landmarkIds:this.m.landmarks?this.landmarkIds(p):undefined,
        allies: this.alive.filter((q) => this.allied(p, q)).map((q) => q.name),
        treaties: this.alive.filter(q=>this.allied(p,q)).map(q=>q.name+' 还剩'+this.treatyLeft(p,q)+'次'),
        worth: this.worth(p),
        goods: p.items.map((k) => items[k]),
      })),
      lots: this.lots.map(({ i }) => {
        const t = this.lot(i)
        return [t.owner, t.level, this.rent(t), this.price(t), this.cost(t), t.building, t.i, t.owner>=0?this.coupPrice(t):0, !!t.rubble]
      }),
      log: this.log,
      phase: this.phase,
    }
  }
  async show(kind, text, ms = 1050, data = {}, decision = null) {
    while (this.paused && !this.closed) await new Promise((ok) => (this.wake = ok))
    if (this.closed) throw new Error('closed')
    const start = Date.now(),
      duration = data.until?Math.max(1,data.until-start):Math.max(8, Math.round(ms / this.io.rate))
    if (['result', 'broke', 'news'].includes(kind)) {
      this.log.push(text)
      if (this.log.length > 4) this.log.shift()
    }
    delete data.until
    const phase = (this.phase = { id: ++this.seq, kind, text, start, end: start + duration, ...data })
    if (decision) phase.options = data.routes
      ? [...data.routes.map(r=>[r.steps+'步',r.key]),['取消',0]]
      : decision.options
    return new Promise((resolve) => {
      const done = (v) => {
        clearTimeout(this.timer)
        clearTimeout(this.pilotTimer)
        this.pending = null
        resolve(v)
      }
      this.pending = { done, decision }
      this.timer = setTimeout(() => done(decision?.auto), duration)
      this.schedulePilot()
      this.io.publish(this)
    })
  }
  submit(i, msg) {
    if (msg.type === 'openingRoll') {
      const h=this.phase
      if (this.closed || this.paused || !this.pending || h?.kind!=='opening' ||
          msg.id!==h.id || Object.keys(msg).length!==2 || Date.now()>=h.end ||
          !h.active.includes(i) || h.rolls[i] || !this.io.online(i)) return false
      h.rolls[i]=this.openingDice()
      this.io.publish(this)
      if(h.active.every(j=>h.rolls[j])) this.pending.done()
      return true
    }
    if (msg.type === 'skipGrowth') {
      if (this.closed || this.paused || !this.pending || this.phase.scene !== 'growth' ||
          this.phase.id !== msg.id || !this.io.online(i) || this.players[i]?.out) return false
      this.pending.done()
      return true
    }
    if (msg.type === 'skipRent') {
      const h = this.phase
      if (this.closed || this.paused || !this.pending || this.pending.decision ||
          h.kind !== 'result' || h.id !== msg.id || !h.rentSeats?.includes(i) ||
          Date.now() >= h.end || Object.keys(msg).length !== 2) return false
      this.pending.done()
      return true
    }
    if (msg.type !== 'answer' || Object.keys(msg).some((k) => !['type', 'id', 'value'].includes(k)))
      return false
    return this.answer(i, msg.id, msg.value)
  }
  answer(i, id, value) {
    const pending = this.pending
    if (this.piloting(i) || this.paused || !pending?.decision || this.phase.id !== id || Date.now() >= this.phase.end)
      return false
    if ((this.phase.actor ?? this.turn) !== i) return false
    if (!this.phase.options.some(o=>o[1]===value))return false
    pending.done(value)
    return true
  }
  // A question freezes at once; a running animation finishes and the next step waits.
  pause() {
    if (this.paused || this.closed) return
    this.pausedAt = Date.now()
    this.paused = true
    clearTimeout(this.pilotTimer)
    if (!this.pending || (!this.pending.decision && this.phase.kind!=='opening')) return
    clearTimeout(this.timer)
    this.left = Math.max(0, this.phase.end - this.pausedAt)
  }
  resume() {
    if (!this.paused) return
    this.pausedAt = null
    this.paused = false
    const { pending } = this
    if (pending && (pending.decision || this.phase.kind==='opening')) {
      const start = Date.now()
      this.phase = { ...this.phase, id: ++this.seq, start, end: start + this.left }
      this.timer = setTimeout(() => pending.done(pending.decision?.auto), this.left)
      this.schedulePilot()
      this.io.publish(this)
    }
    this.wake?.()
  }
  close() {
    this.closed = true
    this.wake?.()
    this.pending?.done(this.pending.decision?.auto)
  }
  // A timeout can happen after a disconnect, or after a seat has reconnected.
  piloting(i) {
    return !!this.io.pilot?.(i) && !this.io.bot?.(i)
  }
  schedulePilot() {
    clearTimeout(this.pilotTimer)
    const pending=this.pending, h=this.phase
    if(!pending?.decision || this.paused || this.closed || !this.piloting(h.actor))return
    const ms=h.headingRoutes?1650:h.shop||h.routes?1450:1150
    this.pilotTimer=setTimeout(()=>{
      if(this.pending===pending && !this.paused && this.piloting(h.actor))
        pending.done(pending.decision.auto)
    },Math.max(1,Math.round(ms/this.io.rate)))
  }
  managed(i) {
    return this.io.bot?.(i) === false && !this.io.online(i) && !this.piloting(i)
  }
  async choose(text, options, bot, { trustee = bot, strategy, ...data } = {}, auto = options[0][1], actor = this.turn) {
    const fallback = () => typeof trustee === 'function' ? trustee() : trustee
    if (!this.io.online(actor) && !this.piloting(actor)) {
      const managed = this.managed(actor)
      const value = managed ? fallback() : bot
      const prompt = managed ? text.replace(' · 超时自动免罪','') : text
      await this.show(
        'auto',
        data.shop ? '商店选卡' : prompt + ' · ' + options.find((o) => o[1] === value)[0],
        540,
        { actor },
      )
      if (managed && this.io.online(actor) && !this.closed)
        return this.choose(text, options, bot, { ...data, trustee, strategy }, auto, actor)
      this.io.decided?.(this, actor, text, options, data, value)
      return value
    }
    const game = this
    const value = await this.show(
      'ask',
      text,
      data.remote ? 25000 : data.defense ? 20000 : 15000,
      { ...data, actor },
      { options, get auto() {
        if(!game.piloting(actor))return game.managed(actor) ? fallback() : auto
        const pick=game.io.choosePolicy?.(game,game.players[actor],options,bot,data,strategy,text)??pilotChoice(game,game.players[actor],options,bot,data,strategy)
        return (data.routes||options).some(o=>(data.routes?o.key:o[1])===pick)?pick:auto
      }, bot },
    )
    this.io.decided?.(this, actor, text, options, data, value)
    return value
  }
  pair(p, q) {
    return [p.i, q.i].sort().join('/')
  }
  treatyLeft(p,q) {
    const value=this.treaties.get(this.pair(p,q))
    if(typeof value==='number')return Math.max(0,value-this.round+1)
    return value?.[p.i]??0
  }
  allied(p,q) {
    return !p.out && !q.out && this.treatyLeft(p,q)>0
  }
  finishTreaties(p) {
    for(const [key,left] of this.treaties){
      if(typeof left==='number')continue
      if(left[p.i])left[p.i]--
      if(Object.keys(left).some(i=>this.players[i].out)||!Object.values(left).some(Boolean))this.treaties.delete(key)
    }
  }
  get index() {
    return 1
  }
  get highRent() {
    return this.std ? 10000 : 5000
  }
  spend(p,k) {
    const slot=p.items.indexOf(k)
    if(slot<0)throw Error('Missing card: '+k)
    this.discard.push(...p.items.splice(slot,1))
  }
  async pardon(p, cause) {
    this.spend(p, 'pardon')
    return this.show('result', cause + ' · ' + p.name + ' 使用免罪卡', 3000, {
      scene: 'pardon', target: p.i, zoom: p.pos,
      title: p.name + ' 用掉一张免罪卡',
      note: cause + ' · 免于坐牢',
    })
  }
  async penalty(p, attacker = null, fine = 0, move = false) {
    const options = [['不用', -1]]
    const self = attacker === p
    const canPardon = !self && !fine && p.items.includes('pardon')
    const cause = !attacker && this.std && !fine ? '机会 · 坐牢' : attacker ? attacker.name + ' 陷害 ' + p.name : p.name + ' 踩到' + (move ? '入狱格' : '监狱格')
    if (canPardon) options.push(['免罪', 'pardon'])
    if (!self && attacker && p.items.includes('revenge')) options.push(['复仇 · 一起坐牢', 'revenge'])
    if (!self && (!fine || fine >= guideData.fine) && p.items.includes('redirect'))
      for (const q of this.alive) if (q !== p) options.push(['嫁祸给' + q.name, q.i])
    const approach = attacker && options.length === 1
    if (attacker && !approach)
      await this.show('result', attacker.name + ' 陷害 ' + p.name, 2150, {
        scene: 'frame',
        zoom: p.pos,
        source: attacker.i,
        target: p.i,
      })
    const reason = attacker
      ? attacker.name + ' 陷害你 · 坐牢两天'
      : fine
        ? '罚款 ' + cash(fine)
        : this.std ? '机会 · 坐牢两天' : '坐牢一天'
    const choice =
      options.length === 1
        ? -1
        : await this.choose(
            reason + (canPardon ? ' · 超时自动免罪' : ''),
            options,
            options.find((x) => x[1] === 'pardon')?.[1] ?? options.find((x) => x[1] >= 0)?.[1] ?? 'revenge',
            {
              trustee: -1, defense: !!attacker, strategy:{attacker:attacker?.i},
              portraits: 'redirect',
              zoom: p.pos,
              scene: attacker ? 'wait' : undefined,
              target: p.i,
            },
            canPardon ? 'pardon' : -1,
            p.i,
          )
    if (choice === 'pardon') return this.pardon(p, cause)
    let q = p,
      note = ''
    if (choice === 'revenge') {
      this.spend(p, choice)
      attacker.jailed = (attacker.jailed || 0) + 2
      attacker.skip = Number(attacker.skip) + 2
      note = p.name + ' 复仇，' + attacker.name + ' 和 '
    } else if (choice >= 0) {
      this.spend(p, 'redirect')
      q = this.players[choice]
      note = p.name + ' 嫁祸，'
    }
    if (fine) {
      if (note)
        await this.show('result', note + q.name + ' 代缴罚款', 2300, {
          scene: 'point',
          target: p.i,
          dest: q.i,
          zoom: p.pos,
        })
      return this.charge(q, fine)
    }
    let intervened = false
    if (q !== p && q.items.includes('pardon')) {
      const transfer = cause + '，' + p.name + ' 嫁祸给 ' + q.name
      await this.show('result', transfer, 2400, {
        scene: 'point', target: p.i, dest: q.i, zoom: p.pos,
      })
      const answer = await this.choose(
        p.name + ' 嫁祸给你 · 坐牢' + (attacker || this.std ? '两' : '一') + '天 · 超时自动免罪',
        [['不用', -1], ['免罪', 'pardon']], 'pardon',
        { trustee: -1, defense: true, scene: 'wait', target: q.i, zoom: q.pos }, 'pardon', q.i,
      )
      if (answer === 'pardon') return this.pardon(q, transfer)
      intervened = true
    }
    if (move || (self && !this.std)) {
      q.from = 9
      q.pos = 10
    }
    q.jailed = (q.jailed || 0) + (attacker || this.std ? guideData.stay : 1)
    q.skip = Number(q.skip) + (attacker || this.std ? guideData.stay : 1)
    if (approach) note = attacker.name + ' 陷害，'
    await this.show('result', self ? p.name+' 把自己送进监狱 · 坐牢两天' : note + q.name + ' 坐牢' + (attacker || this.std ? '两' : '一') + '天', this.std ? 2190 : 2800, {
      approach: !!approach,
      scene: choice === 'revenge' ? 'revenge' : q !== p && !intervened ? 'redirect' : 'arrest',
      source: attacker?.i,
      target: intervened ? q.i : p.i,
      dest: q.i,
      zoom: intervened ? q.pos : p.pos,
    })
    if(this.std)await this.admit(choice==='revenge'?[q,attacker]:[q],'jail')
  }
  async admit(group,facility) {
    const jail=facility==='jail', pos=this.m.data.findIndex(([type])=>type===facility)
    for(const p of group){
      p.pos=pos
      p.from=this.m.facilities?.[facility][0] ?? (jail?1:59)
      p.stay=facility
      delete p.reverse
    }
    await this.show('result',group.map(p=>p.name).join('、')+(jail?' 押到监狱':' 送往医院 · 休息一天'),jail?850:1400,
      {zoom:pos,transport:group.map(p=>p.i),facility})
  }
  async release(p) {
    const path=this.m.facilities?.[p.stay] ?? (p.stay==='jail'?[1,2,3]:[59,58,57])
    await this.show('walk',p.name+(p.stay==='jail'?' 出狱':' 出院')+' · 返回路口',805,{path,release:true})
    p.pos=path[2]
    p.from=path[1]
    p.stay=null
  }
  saleCosts(t) {
    return this.std ? [...t.costs] : [this.price(t), ...Array.from({length:t.level},(_,i)=>t.costs[i+1]===0?0:this.cost(t))]
  }
  recovery(p) {
    return this.mine(p).reduce((sum,t)=>sum+this.saleCosts(t).reduce((a,b)=>a+b,0)/2,0)
  }
  trusteeRent(p,n) {
    if (!p.items.includes('free') || p.cash >= n) return -1
    const credit = this.std && !this.duel ? Math.max(0,this.creditLimit-p.borrowed) : 0
    return p.cash + this.recovery(p) + credit < n ? 'free' : -1
  }
  useFree(p) {
    this.spend(p,'free')
    if (this.managed(p.i)) this.io.notice?.(p.name+' 托管中，用免租保命')
  }
  async salePlan(p,gap,lot) {
    // Each title offers prefixes of its exposed floors, then its land.
    const assets=this.mine(p).map(t=>({
      t, stack:this.saleCosts(t)
    })).filter(a=>a.stack.length)
    const total=assets.reduce((sum,a)=>sum+a.stack.reduce((v,c)=>v+c/2,0),0)
    const plan=[]
    const value=a=>a.stack.at(-1)/2
    assets.sort((a,b)=>this.rent(a.t)-this.rent(b.t))
    if (assets.length>1 && total>gap && assets.some(a=>total-a.stack[0]/2>=gap) && (this.io.online(p.i) || this.piloting(p.i))) {
      const options=[['自动挑选',-1,'损失最小'],...assets.map(a=>[
        a.t.name+' · '+(a.t.i+1)+'号',a.t.i,(a.t.level?'拆一层':'卖地')+' +'+cash(value(a))
      ])]
      const first=await this.choose('先变卖哪处？',options,-1,{
        sale:true,zoom:lot,title:'还差 '+cash(gap)+' · 先变卖哪处？',
        note:'不足部分和超时自动挑选，尽量少损失本金'
      },-1,p.i)
      const chosen=assets.find(a=>a.t.i===first)
      if (chosen) {
        const refund=chosen.stack.pop()/2
        plan.push({t:chosen.t,refund})
        gap-=refund
      }
    }
    if (gap<=0) return plan
    const all=assets.flatMap(({t,stack})=>stack.slice().reverse().map(cost=>({t,refund:cost/2})))
    if (total<=gap || assets.length===1) {
      for (const sale of all) {
        plan.push(sale)
        gap-=sale.refund
        if (gap<=0) break
      }
      return plan
    }
    // Minimize principal written off; on equal totals preserve more titles.
    const best=new Map([[0,{lost:0,items:[]}]])
    let enough=Infinity
    for(const {t,stack} of assets){
      const prior=[...best]
      let amount=0
      const items=[]
      for(let j=stack.length-1;j>=0;j--){
        amount+=stack[j]/2
        items.push({t,refund:stack[j]/2})
        for(const [sum,path] of prior){
          const next=sum+amount, lost=path.lost+Number(j===0)
          if(next>enough || best.get(next)?.lost<=lost)continue
          best.set(next,{lost,items:path.items.concat(items)})
          if(next>=gap)enough=next
        }
      }
    }
    return plan.concat(best.get(enough)?.items ?? all)
  }
  async charge(p, n, to, lot = p.pos, detail = '', bill = {}) {
    if (to === p) return
    if (to && this.duel) {
      const due=this.collectibleRent(p,n)
      if(due<n){
        const limit='决战单次最多付家当的 '+this.rentPercent+'%，实付 '+cash(due)
        detail=[limit,detail].filter(Boolean).join(' · ')
        bill={...bill,limit}
        n=due
      }
    }
    const large = n >= this.highRent
    const bots = to && [p.i, to.i, bill.visitor ?? p.i].every(i => this.io.bot?.(i))
    const duration = bots ? (large ? 2000 : 1500) : (large ? 3000 : 2400)
    const room = this.creditLimit - p.borrowed
    if (room > 0 && this.std && !this.duel && n > p.cash) {
      const recovery = this.recovery(p)
      const advance = Math.min(room,n-p.cash)
      if (p.cash+recovery < n && p.cash+recovery+advance >= n) {
        const approved = await this.choose('变卖仍不够付款 · 银行可借 '+cash(advance),
          [['不借，破产',0],['借款',1]],1,
          {rescue:true,title:'还差 '+cash(n-p.cash)+' · 可借 '+cash(advance),
            note:'付给'+(to?.name||'银行')+' '+cash(n)+' · 以后每笔租金收入还25%，不计息。超时不借'},0,p.i)
        if (approved === 1) {
          p.borrowed+=advance
          p.debt+=advance
          p.cash+=advance
          await this.show('result',p.name+' 获得银行贷款 '+cash(advance)+' · 待还 '+cash(p.debt),2100,{advance,zoom:lot})
        }
      }
    }
    const startingCash = p.cash
    const sales = n>p.cash ? await this.salePlan(p,n-p.cash,lot) : []
    if (sales.length) {
      const reason = to ? (bill.place || this.lot(lot).name) + ' · 应付' + to.name + '租金 ' : '应付银行 '
      await this.show('result', p.name + ' 现金不足，开始变卖', 2450, {
        title: p.name + ' 还差 ' + cash(n - startingCash), zoom: lot,
        note: reason + cash(n) + '，按需变卖',
      })
    }
    const interval = Math.min(1200, Math.floor(6500 / sales.length))
    for (const { t, refund } of sales) {
      const floor = t.level
      t.costs.pop()
      if (floor) t.level--
      else t.owner = -1
      if (t.type==='big') this.trackLandmarks()
      if (!t.level) t.building = null
      p.cash += refund
      const gap = Math.max(0, n - p.cash)
      await this.show(
        'result',
        p.name + ' · ' + (floor ? '拆楼' : '卖地') + ' ' + t.name + ' +' + cash(refund),
        interval,
        {
          scene: 'sell',
          salesCount: sales.length,
          target: p.i,
          zoom: t.i,
          refund,
          gap,
          floor,
          title: (floor ? '拆除第' + floor + '层' : '卖出土地') + ' · ' + t.name + ' +' + cash(refund),
          note: p.name + (to ? ' 筹租金 · ' : ' 筹款 · ') + (gap ? '还差 ' + cash(gap) : '已凑足 ' + cash(n)),
        },
      )
    }
    const paid = Math.min(p.cash, n)
    p.cash -= paid
    if (to) to.cash += paid
    if (this.std && to && paid>=this.highRent) this.recentRent.add(to.i)
    const title = detail.includes('医药费') ? p.name+' 支付医药费' : p.name + ' 付给 ' + (to?.name || '银行')
    await this.show('result', title + ' ' + cash(paid), to ? duration : 1150, {
      ...bill, due: n, raised: p.cash + paid - startingCash,
      scene: to ? 'rent' : undefined,
      rentSeats: to ? [...new Set([p.i,to.i,bill.visitor ?? p.i])] : undefined,
      target: p.i,
      transfer: to?.i,
      zoom: lot,
      title,
      amt: -paid,
      note: detail,
      large: n >= this.highRent,
    })
    if(to?.debt && paid>=4){
      const repayment=Math.min(to.debt,Math.floor(paid/4))
      to.cash-=repayment
      to.debt-=repayment
      await this.show('result',to.name+' 用租金还贷 '+cash(repayment)+' · 待还 '+cash(to.debt),1100,{repayment})
    }
    if (paid >= n) return
    if (this.duel && to) p.debt=0
    await this.eliminate(p)
  }
  async eliminate(p) {
    this.discard.push(...p.items.splice(0))
    p.out = this.round
    p.stay=null
    p.skip=0
    p.jailed=0
    if(this.duel && this.alive.length===2)this.pairDay=this.duel
    p.exitOrder = ++this.eliminations
    await this.show('broke', p.name + ' 破产出局', 4600, {
      scene: 'broke',
      zoom: p.pos,
      target: p.i,
      victim: p.i,
    })
  }
  target(p) {
    return this.lots
      .filter((t) => t.owner >= 0 && t.level && (!p || t.owner !== p.i))
      .sort((a, b) => this.rent(b) - this.rent(a))[0]
  }
  async cityDawn() {
    if(this.nextEvent===0)return
    const eligible=this.lots.filter(t=>t.owner>=0&&t.level>0)
    const alert=this.forecast, hinted=this.mode==='venice'?this.omenTarget:null
    this.forecast=null
    this.omenTarget=null
    if(alert?.day===this.round){
      const pool=alert.street?eligible.filter(t=>t.name===alert.street):eligible
      if(pool.length){
        const t=(hinted!=null&&pool.find(x=>x.i===hinted))||sample(pool)
        if(this.mode==='std'){
          this.laserDay=this.round
          this.nextEvent=this.round+25+randomInt(-3,4)
          await this.demolish(t,alert.event)
        }else{
          this.nextEvent=0
          await this.clearDeed(t,alert.event)
        }
        return
      }
    }
    this.nextEvent??=randomInt(20,31)
    // Sandstorm and sea monster belong to days 20-30. A missed forecast expires rather than firing late.
    if(this.mode!=='std'&&this.round>=30){this.nextEvent=0;return}
    if(this.round<this.nextEvent-1||!eligible.length)return
    const street=this.mode==='dubai'?sample(eligible).name:null
    const event=this.mode==='dubai'?'沙尘暴':this.mode==='venice'?'水怪':'红色激光'
    // Venice keeps its forecast text generic. A private omen target lets the forecast bubbles gather
    // around the candidate that the next dawn will destroy if it is still eligible.
    this.omenTarget=this.mode==='venice'?sample(eligible).i:null
    this.forecast={day:this.round+1,street,event}
    await this.show('news',street?'明天沙尘暴经过'+street:event==='水怪'?'水面冒泡了，明天水怪出没':'东方明珠闪红光，明天发射激光',1650)
  }
  async clearDeed(t,weather) {
    const {owner,level:floors,i:zoom}=t
    const lost=t.costs.reduce((a,b)=>a+b,0)
    Object.assign(t,{level:0,owner:-1,costs:[],rubble:true,building:null})
    this.trackLandmarks()
    const title=(weather||'怪兽')+' · '+this.players[owner].name+' 失去了'+t.name+'（第'+(zoom+1)+'格）'
    await this.show('result',title,weather==='水怪'?5400:weather?4600:3000,{
      scene:weather?'demolish':'monster',weather,zoom,owner,floors,lost,title,note:'地契作废 · 空地待售',
    })
  }
  async demolish(t,weather) {
    if (!t) return this.show('result', '没有可以拆除的楼')
    const lost=t.costs.pop()
    t.level--
    this.trackLandmarks()
    if (!t.level) {
      t.building = null
      t.rubble = true
    }
    if(weather){
      const title=weather+' · '+this.players[t.owner].name+' 的'+t.name
      return this.show('result',title+' 损失一层',2700,{
        scene:'demolish',weather,zoom:t.i,owner:t.owner,title,note:'掉一层 · 地仍归原主',lost,
      })
    }
    const brief=this.io.bot?.(this.turn) && this.io.bot?.(t.owner)
    await this.show('result', t.name + ' 被拆掉一层', brief?1500:2000, {
      scene:'demolish',zoom:t.i,owner:t.owner,brief:!!brief,
      title:'拆迁队 · '+this.players[t.owner].name+' 的'+t.name,
      note:'拆掉一层',
    })
  }
  approach(p, backwards = false) {
    // Use actual legal prefixes, including the exact-length spur at the junction.
    const origin = backwards ? { ...p, reverse: p.from } : p
    const depth = p.slow ? 1 : 4
    const routes = this.paths(origin, depth)
    if (this.mode==='std' && depth > 3)
      for (const path of this.paths(origin, 3))
        if (!routes.some(r => path.every((v,i) => r[i] === v))) routes.push(path)
    return routes
  }
  paths(p, n) {
    if (p.selfBlock) return [[p.block]]
    const paths = []
    const visit = (i, from, path) => {
      if (path.length === n || (path.length && i === p.block)) return paths.push(path)
      if (this.mode==='std' && i === 3 && from !== 2 && n - path.length === 3 && (path.length || p.reverse == null)) visit(2, i, [...path, 2])
      for (const j of !path.length && p.reverse != null ? [p.reverse] : this.m.next(i, from))
        visit(j, i, [...path, j])
    }
    visit(p.pos, p.from, [])
    return paths
  }
  bankInterest(balance) {
    return Math.min(guideData.interest*this.index, Math.floor(balance/10))
  }
  routeFunds(p,path) {
    const reward=path.reduce((sum,i)=>sum+(this.lot(i).type==='bank'?this.bankAward:0),0)
    const interest=this.lot(path.at(-1)).type==='bank'?this.bankInterest(p.cash+reward):0
    const funds={reward,interest,balance:p.cash+reward+interest}
    if(this.duel){
      const limit=this.rentLimit(p,reward+interest+(path.includes(0)?this.bonus:0))
      if(Number.isFinite(limit))funds.rentLimit=limit
    }
    return funds
  }
  capped(t) {
    return !this.std && t.owner>=0 && t.type==='prop' && t.level<4 && this.rent(t,1,t.owner,t.level+1)<=this.rent(t)
  }
  score(p, path, funds=this.routeFunds(p,path)) {
    const t = this.lot(path.at(-1))
    const {reward,interest,balance}=funds
    if (t.price) {
      if (t.owner < 0) return reward+(balance >= this.price(t) ? t.price * 0.55 : 0)
      if (t.owner === p.i) return reward+(this.cost(t) && !this.capped(t) && balance >= this.cost(t) ? t.price * 0.8 : 0)
      return reward+(this.allied(p, this.players[t.owner]) ? 0 : -this.rent(t, path.length))
    }
    return reward+interest+({
      cash5000: this.cashTile,
      cash10000: this.cashTile,
      shop: 700,
      tax: -t.amount * this.market,
      card2: 2400, card3: 3600,
      jail: 0,
      gotojail: -500,
    }[t.type] || 0)
  }
  shopChoice(p, stock) {
    const rivals = this.alive.filter((q) => q !== p)
    const reserve = Math.max(
      this.std ? 4500 : 2500 * this.market,
      ...this.lots.filter((t) => t.owner >= 0 && t.owner !== p.i).map((t) => this.rent(t)),
    )
    const wants = [
      rivals.some((q) => q.cash > p.cash + 3000) && 'equal',
      'remote',
      'free',
      rivals.some((q) => q.items.length) && 'steal',
      rivals.some((q) => q.items.includes('frame')) && 'pardon',
      this.mult > 1 && 'redirect',
      this.target(p) && 'monster',
      'frame',
      'ally',
      'coup',
    ]
    return (
      wants.find((k) => k && stock.includes(k) && !p.items.includes(k) && p.cash - this.cardPrice(k) >= reserve) || 0
    )
  }
  async roll(p,until=0,retry=null) {
    const resume=(card=null)=>{
      if(this.closed||(!this.io.online(p.i)&&!this.piloting(p.i))||this.phase?.kind==='ask'&&this.phase.end<=Date.now())return [randomInt(1,7),randomInt(1,7)]
      return this.roll(p,this.phase?.kind==='ask'?this.phase.end:until,card)
    }
    const targets = this.alive.filter((q) => q !== p).sort((a, b) => b.cash - a.cash)
    const buildings = this.lots
      .filter((t) => t.level && t.owner !== p.i)
      .sort((a, b) => this.rent(b) - this.rent(a))
    const canTargetSelf = k => ['frame','slow','block'].includes(k)
    const eligibleFor = k => (canTargetSelf(k) && (this.io.online(p.i)||this.piloting(p.i)) ? [...targets,p] : targets).filter(q => {
      if (k === 'steal') return q.items.length > 0
      if (k === 'equal') return Math.abs(q.cash - p.cash) > 1
      if (k === 'ally') return !this.allied(p, q)
      if (k === 'slow') return !q.slow && !q.slowGuard
      if (k === 'block') return q.block == null
      return true
    })
    const available = [...new Set(p.items)].filter(
      (k) =>
        !(k==='reverse' && this.mode==='std' && (p.pos===57 && p.from===58 || p.pos===3 && p.from===2)) &&
        !['pardon', 'revenge', 'redirect', 'coup', 'free'].includes(k) &&
        (k !== 'monster' || buildings.length) &&
        eligibleFor(k).length,
    )
    const use = [
      'equal',
      'monster',
      'remote',
      'steal',
      'frame',
      'ally',
      'slow',
      'block',
      'reverse',
    ].find((k) => available.includes(k) && eligibleFor(k).some(q=>q!==p) && (k !== 'equal' || targets[0].cash > p.cash + 1000))
    const k = retry ?? await this.choose(
      '准备出发',
      [...available.map((k) => [items[k], k]), ['掷骰子', 'roll']],
      use || 'roll',
      {until, trustee:'roll', headingRoutes: this.approach(p),
        aboutFace: available.includes('reverse') ? this.approach(p, true) : null},
      'roll',
    )
    const deadline=this.phase?.kind==='ask'?this.phase.end:until
    if (k === 'remote') {
      const routes=[]
      const opts = Array.from({ length: guideData.remote }, (_, i) => {
        const paths = this.paths(p, i + 1)
        paths.forEach((path,index)=>{
          const end=path.at(-1),steps=i+1
          const funds=this.routeFunds(p,path)
          const salary=path.includes(0)?this.bonus:0
          funds.balance+=salary
          routes.push({key:[steps,index,end].join('/'),steps,index,end,path,funds,salary})
        })
        return [
          i + 1 + '步',
          i + 1,
          [...new Set(paths.map((r) => this.lot(r.at(-1)).name))].join('/'),
          Math.max(...paths.map((r) => this.score(p, r))),
        ]
      })
      const n = await this.choose(
        '遥控骰子 · 选落点',
        [...opts, ['取消', 0]],
        opts.reduce((a, b) => (a[3] >= b[3] ? a : b))[1],
        { trustee: 0, remote: true, routes, until:until||0 },
        0,
      )
      if (n) {
        this.spend(p, k)
        const route=routes.find(r=>r.key===n)
        return route ? [route.steps,0,route.index] : [n,0]
      }
      return resume()
    } else if (k === 'monster') {
      const id = await this.choose(
        '怪兽 · 拆光建筑，地块归公',
        [...buildings.map((t) => [label(t) + ' · ' + this.players[t.owner].name, t.i]), ['取消', -1]],
        buildings[0].i,
        {until:deadline, trustee:-1, strategy:{card:k}},
        -1,
      )
      if(id<0)return resume()
      if (id >= 0) {
        const t = this.lots[id]
        this.spend(p, k)
        await this.clearDeed(t)
      }
    } else if (k !== 'roll') {
      let q = p
      if (k !== 'reverse') {
        const eligible = eligibleFor(k)
        if (k === 'steal') {
          const value = (q) => q.items.reduce((sum, key) => sum + this.cardPrice(key), 0) / q.items.length
          eligible.sort((a, b) => value(b) - value(a))
        }
        const id = await this.choose(
          items[k] + (canTargetSelf(k) ? ' · 选择对象' : ' · 选择对手'),
          [...eligible.map((q) => [q===p?'自己':q.name, q.i]), ['取消', -1]],
          eligible.find(q=>q!==p)?.i ?? -1,
          { trustee:-1, strategy:{card:k}, until:deadline, portraits:canTargetSelf(k)?k:undefined, turtle:k==='slow' },
          -1,
        )
        if(id<0)return resume()
        q = this.players[id]
      }
      if (q) {
        if (k === 'block') {
          const exits = this.m.next(q.pos, q.from)
          const destination = exits.length === 1 ? exits[0] : await this.choose(
            '路障 · 选择' + (q===p?'自己':q.name) + '前方的格子',
            [...exits.map(i => [this.lot(i).name + ' · ' + (i + 1) + '号', i]), ['取消', -1]],
            exits[0], {trustee:-1, strategy:{blockTarget:q}, until:this.phase?.end}, -1,
          )
          if (destination < 0) return resume('block')
          q.block = destination
          if(q===p)q.selfBlock=true
        }
        this.spend(p, k)
        if (k === 'slow') q.slow = guideData.slow
        let transfer
        if (k === 'steal') {
          const slot = randomInt(q.items.length)
          transfer = { from: q.i, to: p.i, slot, key: q.items[slot] }
          p.items.push(...q.items.splice(slot,1))
        }
        if (k === 'reverse') {
          p.reverse = p.from
          p.from = this.m.next(p.pos, p.from)[0]
        }
        if (k === 'equal') {
          const n = Math.floor((q.cash - p.cash) / 2)
          p.cash += n
          q.cash -= n
        }
        if (k === 'ally') this.treaties.set(this.pair(p,q),{[p.i]:guideData.alliance,[q.i]:guideData.alliance})
        if (k === 'frame') {
          if(q!==p)this.treaties.delete(this.pair(p,q))
          await this.penalty(q,p)
          if(q===p)return null
        } else {
          const action=q===p && k==='slow' ? ' 对自己用了乌龟'
            : q===p && k==='block' ? ' 在自己前方放了路障'
            : ' 使用'+items[k]+(q===p?'':' → '+q.name)
          await this.show('result', p.name + action +
            (k === 'block' ? ' · ' + this.lot(q.block).name + (q.block + 1) + '号' : ''), 1000, {
            transferCard: transfer,
          })
        }
      }
    }
    return [randomInt(1, 7), randomInt(1, 7)]
  }
  get bankAward() { return this.std ? 3000*this.index : 0 }
  tickTurtle(p) {
    if (p.slow) {
      if (!--p.slow) p.slowGuard=guideData.guard
    } else if (p.slowGuard) p.slowGuard--
  }
  async move(p, dice) {
    const sum = dice[0] + dice[1]
    let steps = sum
    const slowed = p.slow > 0
    this.tickTurtle(p)
    if (slowed && dice[1]) {
      steps = 1

    }
    const paths = this.paths(p, steps)
    let path = paths[dice[2]??0]
    if (paths.length > 1 && dice[2]==null) {
      const funds = paths.map(r=>this.routeFunds(p,r))
      const scores = paths.map((r,i) => this.score(p, r, funds[i]))
      const fork = paths.map((_, j) => j)
      path =
        paths[
          await this.choose(
            '选择路线 · ' + steps + ' 步',
            fork.map((j) => [this.lot(paths[j].at(-1)).name, j]),
            scores.indexOf(Math.max(...scores)),
            { paths, fork, steps, funds },
          )
        ]
    }
    const reason = path.length < steps ? '路障拦截'
      : slowed && dice[1] ? '乌龟限行'
      : !dice[1] ? '遥控骰子' : ''
    await this.show('walk', (reason ? reason + '，实际' : '') + '走 ' + path.length + ' 步',
      path.length * 215 + 160, { path, reason })
    if (path.length < steps)
      await this.show('result', '遇到路障 · ' + path.length + ' 步', 1750, {zoom:path.at(-1)})
    p.from = path.at(-2) ?? p.pos
    p.pos = path.at(-1)
    delete p.reverse
    delete p.block
    delete p.selfBlock
    for (const i of path) {
      const t = this.lot(i)
      const payout = t.type==='bank'?this.bankAward:0
      if (payout) {
        p.cash += payout
        await this.show('result', p.name + ' 经过银行 +' + cash(payout), 1100, { bankAt: i, payout, zoom: i })
      }
      if (!i && this.bonus) {
        p.cash += this.bonus
        await this.show('result', p.name + ' 经过起点 +' + cash(this.bonus), 1100, { bankAt: 0, zoom: 0 })
      }
    }
    await this.land(p, this.lot(p.pos).type === 'util' ? sum : path.length)
  }
  quote(t, p) {
    const n = this.rent(t, 1, p.i)
    if (this.std) return '租金 ' + cash(n) + (t.type === 'big' ? ' · 双格共用' : ' · 同街相邻相加')
    if (t.type === 'util') return '租金是骰子点数 × ' + n
    if (t.type !== 'prop') return '租金 ' + cash(n) + '，同类越多越贵'
    const missing=this.group(t).filter(x=>x!==t && x.owner!==p.i).map(x=>x.name)
    return '租金 ' + cash(n) + (missing.length ? ' · 还差'+missing.join('、') : '，买下就集齐同组')
  }
  async property(p, t, d) {
    const price = this.price(t)
    if (t.owner < 0) {
      if (p.cash < price) return this.show('result', t.name + ' 地价 ' + cash(price) + ' · 现金不足，未购买', 1100)
      const buy = await this.choose(
        t.name + ' · ' + cash(price),
        [
          ['放弃', 0],
          ['买下', 1],
        ],
        Number(p.cash - price > 1200 * this.market || !randomInt(3)),
        { strategy:{cost:price}, title: '买下 ' + t.name + '？', amt: price, plain: true, note: this.quote(t, p) },
      )
      if (!buy) return
      p.cash -= price
      t.costs = [price]
      t.owner = p.i
      return this.show('result', p.name + ' 买下' + t.name + ' · ' + cash(price) + (this.full(t) ? '，集齐同组，租金翻倍' : ''), 1100)
    }
    if (t.owner !== p.i) {
      const other = this.players[t.owner],
        factor = t.level && t.type === 'big' && t.building !== '大饭店' ? randomInt(1, 4) : 1,
        raw = this.rent(t, d) * factor
      let n=this.collectibleRent(p,raw)
      const total = p.items.includes('coup') ? this.coupPrice(t) : 0
      if (
        total &&
        p.cash >= total &&
        (await this.choose(
          other.name + ' 的' + t.name + ' · 地楼现价两倍，免租 ' + cash(n),
          [
            ['不用', 0],
            ['政变', 1, '付 '+cash(total)],
          ],
          Number(n >= total / 2),
          {coup:true, trustee:0, strategy:{lot:t}},
        ))
      ) {
        this.spend(p, 'coup')
        p.cash -= total
        other.cash += total
        t.owner = p.i
        this.trackLandmarks()
        return this.show(
          'result',
          p.name + ' 政变 · 付给' + other.name + ' ' + cash(total) + ' 买下' + t.name,
          2050,
          { scene: 'coup', zoom: p.pos, source: other.i, target: p.i },
        )
      }
      const reasons = []
      if(total>p.cash)reasons.push('政变需 '+cash(total)+'，现金不足')
      if (this.std && t.type === 'prop') {
        const street = this.group(t)
        let left = street.indexOf(t), right = left
        while (street[left - 1]?.owner === other.i) left--
        while (street[right + 1]?.owner === other.i) right++
        if (right > left) reasons.push('同街' + (right - left + 1) + '块连片合收')
      } else if (this.full(t)) reasons.push('集齐同组 ×2')
      if (t.building) reasons.push(t.building + (t.building === '大饭店' ? ' 住' + factor + '天' : ' ×' + factor))
      else if (t.level) reasons.push(t.level + '级')
      if (t.type === 'util') reasons.push('骰子 ' + d + ' 步')
      if (this.mult > 1) reasons.push('租金 ×' + this.mult)
      const bill = { visitor: p.i, place: t.name, reason: reasons.join(' · ') }
      const landing = p.name + ' 踩到 ' + other.name + ' 的' + t.name
      const waive = reason => this.show('result', landing + ' · ' + reason, 1500, {
        rentSeats: [p.i,other.i],
        title: reason + ' · 实付 $0', note: landing + '，省下 ' + cash(n), zoom: p.pos,
      })
      if (this.inJail(other)) return this.show('result', landing + ' · 地主正在坐牢，免付租金', 1500, {
        title: '地主正在坐牢 · 实付 $0', note: landing, zoom: p.pos,
      })
      if (n <= 0) return waive('决战单次最多付家当的 '+this.rentPercent+'%')
      if (this.allied(p, other)) return waive('同盟免租')
      const free = p.items.includes('free')
      const redirect = n >= this.highRent && p.items.includes('redirect')
      const hotel = t.building === '大饭店'
      let payer = p
      if (free || redirect) {
        const options = [['付钱', -1]]
        if (free) options.unshift(['用免租', 'free'])
        if (redirect) for (const q of this.alive) if (q !== p) options.push(['嫁祸给' + q.name, q.i])
        const protect = free && p.cash < n
        const useFree = free && (hotel || protect || n >= this.cardPrice('free') || n >= p.cash / 4)
        const action = await this.choose(
          other.name + ' 的' + t.name + ' · 租金 ' + cash(n),
          options,
          redirect && !(hotel && free) ? other.i : useFree ? 'free' : -1,
          {
            trustee: () => this.trusteeRent(p,n), strategy:{rent:n,owner:other.i},
            title: other.name + ' 的' + t.name + ' · 租金', amt: n, plain: true,
            note: [...reasons, free ? (protect ? '现金不足，超时自动免租' : '超时付钱') : ''].filter(Boolean).join(' · '),
            portraits: redirect ? 'redirect' : undefined,
          },
          protect ? 'free' : -1,
          p.i,
        )
        if (action === 'free') {
          this.useFree(p)
          return waive('免租卡生效')
        }
        if (action >= 0) {
          this.spend(p, 'redirect')
          payer = this.players[action]
          n=this.collectibleRent(payer,raw)
          if (hotel) p.skip += factor
          const waived = payer === other || this.allied(payer, other)
          const title = payer === other ? '嫁祸给房东 · 实付 $0'
            : waived ? payer.name + ' 与房东同盟 · 实付 $0' : '嫁祸 · ' + payer.name + ' 代付'
          await this.show('result', landing + ' · ' + title, waived ? 2000 : 1450, {
            rentSeats: [p.i,other.i,payer.i],
            title, waived, note: landing + ' · 原租金 ' + cash(raw),
            scene: 'point',
            target: p.i,
            dest: action,
            zoom: p.pos,
          })
          if (waived) return
          if (payer.items.includes('free')) {
            const use = await this.choose(
              p.name + ' 嫁祸给你 · ' + other.name + ' 的' + t.name + '租金 ' + cash(n),
              [['用免租', 'free'], ['付钱', -1]], 'free',
              { trustee: () => this.trusteeRent(payer,n), strategy:{rent:n}, title: '代付' + other.name + ' 的' + t.name + '租金', amt: n, plain: true,
                note: p.name + ' 嫁祸 · ' + (payer.cash < n ? '现金不足，超时自动免租' : '超时付钱') },
              payer.cash < n ? 'free' : -1, payer.i,
            )
            if (use === 'free') {
              this.useFree(payer)
              return waive(payer.name + ' 用免租卡挡住代付')
            }
          }
        }
      }
      if (hotel && payer === p) p.skip += factor
      return this.charge(payer, raw, other, p.pos, bill.reason, bill)
    }
    if (this.capped(t)) return this.show('result',t.name+' · 租金已到顶',1150,{
      title:t.name+' · '+cash(this.rent(t)),capped:true,
    })
    const cost = this.cost(t)
    if (t.type === 'big' && cost && p.cash >= cost) {
      const types = t.level ? [t.building] : ['商业中心', '大饭店']
      const safe = p.cash-cost<12000*this.index || this.ranking().slice(0,Math.ceil(this.alive.length/3)).includes(p)
      const preferred = t.level ? t.building : (safe?'大饭店':'商业中心')
      const choice = await this.choose(
        t.name + ' · ' + cash(cost) + ' · ' + (t.building==='大饭店'?'只住一天':t.building?'转盘 1–3 倍':'转盘 1–3 倍或住一天'),
        [['不盖', 0], ...types.map(k=>{
          const due=this.rent({...t,building:k},1,p.i,t.level+1)
          return [(t.level?'升级':'')+k,k,'收 '+cash(due)+(k==='大饭店'?'，对方停一天':'～'+cash(due*3)+'，看转盘')]
        })],
        p.cash > cost + 1500 ? preferred : 0,
        {construction:true,strategy:{cost}},
      )
      if (choice) {
        t.costs.push(cost)
        p.cash -= cost
        t.level++
        t.rubble = false
        t.building = choice
        this.trackLandmarks()
        return this.show('result', p.name + ' · ' + t.name + choice + ' ' + t.level + '级 · ' + cash(cost), 1150, {scene:'build',zoom:t.i})
      }
    }
    if (
      t.type === 'prop' &&
      t.level < (this.std ? 5 : 4) &&
      p.cash >= cost &&
      (await this.choose(
        t.name + ' · 加盖 ' + cash(cost),
        [
          ['不盖', 0],
          ['盖房', 1],
        ],
        Number(p.cash - cost > 2000 * this.market),
        {
          strategy:{cost}, title: t.name + (!this.std && t.level === 3 ? ' 升级成酒店？' : ' 加盖一层？'),
          amt: cost,
          plain: true,
          note: '租金 ' + cash(this.rent(t)) + ' → ' + cash(this.rent(t, 1, p.i, t.level + 1)),
        },
      ))
    ) {
      t.costs.push(cost)
      p.cash -= cost
      t.level++
      t.rubble = false
      return this.show(
        'result',
        p.name + ' · ' + t.name + (!this.std && t.level === 4 ? ' 酒店开业' : ' 升到 ' + t.level + ' 级') + ' · ' + cash(cost), 1150, {scene:'build',zoom:t.i},
      )
    }
    return this.show('result', p.name + ' 回到 ' + t.name, 680)
  }
  async hospital(p) {
    p.skip++
    await this.admit([p],'hospital')
    return this.charge(p,guideData.fee*this.index,null,p.pos,'住院一天 · 医药费')
  }
  // Cards waiting for a decision stay on the table, never in a sixth hand slot.
  deal(count) {
    for(let i=0;i<count;i++){
      if(!this.pile.length){
        if(!this.discard.length)break
        this.pile=shuffled(this.discard.splice(0))
        this.shuffles++
      }
      this.stock.push(this.pile.pop())
    }
  }
  async takeOffer(p,slot,source) {
    const k=this.stock[slot]
    const price=source==='商店'?this.cardPrice(k):0
    if(p.items.length>=guideData.handLimit){
      let lowest=keepValue[k], bot=-1
      p.items.forEach((old,i)=>{
        if(keepValue[old]<lowest){lowest=keepValue[old];bot=i}
      })
      const drop=await this.choose(
        source+' · '+items[k]+(price?' '+cash(price):''),
        [...p.items.map((old,i)=>[items[old],i]),['不要新牌',-1]],bot,
        {swap:items[k],price,trustee:-1,strategy:{incoming:k}},-1,p.i)
      if(!Number.isInteger(drop)||drop<0)return false
      this.discard.push(...p.items.splice(drop,1))
    }
    p.cash-=price
    p.items.push(...this.stock.splice(slot,1))
    return true
  }
  async drawCards(p,count,source) {
    let gained=0
    for(let j=0;j<count;j++){
      this.deal(1)
      if(!this.stock.length)return this.show('result','没牌了',1200)
      if(await this.takeOffer(p,0,source))gained++
      else this.discard.push(this.stock.pop())
    }
    return this.show('result',p.name+' '+source+' · '+(gained?'收下'+gained+'张卡':'未留新牌'),1550,{drawn:gained})
  }
  async shop(p) {
    this.deal(guideData.stock)
    const stock=this.stock
    if(!stock.length)return this.show('result','没牌了',1200)
    let bought=0
    const declined=new Set()
    try{
      while(stock.length){
        const cards=stock.map(k=>[items[k],k,cash(this.cardPrice(k)),this.cardPrice(k)>p.cash])
        const k=await this.choose('商店 · 剩 '+stock.length+' 张',
          [...cards.filter(o=>!o[3]),['离开',0]],this.shopChoice(p,stock.filter(k=>!declined.has(k))),
          {shop:true,stock:cards,trustee:0,strategy:{declined}},0,p.i)
        if(!k)break
        if(await this.takeOffer(p,stock.indexOf(k),'商店'))bought++
        else if((!this.io.online(p.i)&&!this.piloting(p.i))||this.phase?.end<=Date.now())break
        else declined.add(k)
      }
    } finally {
      this.discard.push(...stock.splice(0))
    }
    return this.show('result',bought?'已购卡':'离开商店',1050)
  }
  chanceReason(key,p) {
    const stack=this.reasonDecks?.get(key)
    if (!stack) return
    if (key==='住院') {
      const roll=randomInt(10)
      const line=roll<3 && this.alive.every(q=>p.cash>=q.cash) ? '数钱数到手抽筋'
        : roll>=3 && roll<6 && this.recentRent.has(p.i) ? '收租笑得太大声' : null
      if (line && !this.usedSpecials.has(line)) {
        this.usedSpecials.add(line)
        return line
      }
    }
    const line=stack.pop()
    if (!stack.length) this.reasonDecks.set(key,shuffled((this.m.text?.reasons??reasons)[key],line))
    return line
  }
  async event(p) {
    const cards = ['劫富济贫', '拆迁队', '横财', '停车罚单']
    for (let i = cards.length - 1; i > 0; i--) {
      const j = randomInt(i + 1)
      ;[cards[i], cards[j]] = [cards[j], cards[i]]
    }
    const pick = await this.choose(
      '翻一张事件卡',
      cards.map((_, i) => ['第 ' + (i + 1) + ' 张', i]),
      randomInt(cards.length),
      { cards: true },
    )
    const key = this.std ? sample(chancePool) : cards[pick],
      a = this.alive.sort((x, y) => this.worth(y) - this.worth(x))
    const limit=(this.std ? 8000 : 1500)*this.index
    const n=Math.min(a[0].cash,limit)
    const reason=this.chanceReason(key,p)
    await this.show('card', key, reason?2100:1150, { pick, key, reason, ...(key==='劫富济贫'?{limit,subsidy:n}:{}) })
    if(key==='抽卡')return this.drawCards(p,1,'机会')
    if(key==='坐牢')return this.penalty(p)
    if(key==='住院')return this.hospital(p)
    if (key === '劫富济贫') {
      a[0].cash -= n
      a.at(-1).cash += n
      return this.show('result', a[0].name + ' 补贴 ' + a.at(-1).name + ' ' + cash(n), 1100)
    }
    if (key === '拆迁队') return this.demolish(this.target())
    if (key === '罚单' || key === '停车罚单') return this.penalty(p, null, 800 * this.index)
    p.cash += 2000 * this.index
    return this.show('result', p.name + ' 捡到 ' + cash(2000 * this.index), 1100)
  }
  async news() {
    const words=this.m.text?.news
    const q = this.alive.sort((a, b) => this.worth(b) - this.worth(a))[0]
    const n = Math.round(q.cash * 0.015) * 10
    const [text, apply] = sample(
      [
        [
          words?.gift.replace('{amount}',cash(1000*this.index)) ?? '全城发红包，每人领 ' + cash(1000 * this.index),
          () => {
            this.alive.forEach((x) => (x.cash += 1000 * this.index))
            return this.show('result', '红包到账 · 每人 +' + cash(1000 * this.index), 1100)
          },
        ],
        [
          words?.tax.replace('{name}',q.name).replace('{amount}',cash(n)) ?? '首富 ' + q.name + ' 补税 ' + cash(n),
          () => {
            if (n >= guideData.fine) return this.penalty(q, null, n)
            q.cash -= n
            return this.show('result', q.name + ' 已补税 ' + cash(n), 1100)
          },
        ],
      ],
    )
    await this.show('news', text, 1450)
    await apply()
  }
  async land(p, d) {
    const t = this.lot(p.pos)
    if (t.price) return this.property(p, t, d)
    let msg = t.name
    switch (t.type) {
      case 'card1':
      case 'card2':
      case 'card3':
        return this.drawCards(p,Number(t.type.at(-1)),'停在抽卡格')
      case 'cash5000':
      case 'cash10000': {
        const n = this.cashTile
        p.cash += n
        msg = '领取 ' + cash(n)
        break
      }
      case 'minigame':
      case 'quiz':
      case 'chance':
      case 'fate':
      case 'fortune':
        return this.event(p)
      case 'news':
        return this.news()
      case 'tax':
        return this.penalty(p, null, t.amount * this.market)
      case 'hospital':
        return this.hospital(p)
      case 'gotojail':
        return this.penalty(p, null, 0, true)
      case 'jail': {
        const inmate = this.alive.find(q => q !== p && this.inJail(q))
        return this.show('result', p.name + ' 探监 · ' + (inmate ? '和' + inmate.name + '打招呼' : '空无一人'), 1050,
          { scene: 'visit', zoom: p.pos, target: p.i, inmate: inmate?.i, note: '只是探监，不用停留' })
      }
      case 'metro':
        p.pos = this.lots.find((x) => x.type === 'metro' && x.i !== p.pos).i
        msg = '坐地铁到下一站'
        break
      case 'magic': {
        const mobile=this.alive.filter(q=>q!==p && !q.stay)
        if(!mobile.length)return this.show('result','没有可换位的玩家')
        const other = sample(mobile)
        ;[p.from, other.from] = [other.from, p.from]
        ;[p.pos, other.pos] = [other.pos, p.pos]
        msg = '和 ' + other.name + ' 互换位置'
        break
      }
      case 'bank': {
        const interest = this.bankInterest(p.cash)
        p.cash += interest
        return this.show('result','利息 +'+cash(interest),1100,{interest,zoom:p.pos})
      }
      case 'shop': return this.shop(p)
    }
    return this.show('result', p.name + ' · ' + msg, t.type.startsWith('cash') ? 1100 : 1050)
  }
  async showdownDawn(begin) {
    if (!this.pairDay && this.alive.length===2)this.pairDay=this.duel
    if(this.duel%this.growthEvery===0){
      const roots=[]
      for(const t of this.lots){
        if(t.owner<0 || this.lot(t.i)!==t || !['big','prop'].includes(t.type) || t.level>=this.maxLevel)continue
        if(t.type==='big' && !t.level)t.building=sample(['商业中心','大饭店'])
        t.level++
        t.rubble=false
        t.costs.push(0)
        roots.push(t.i)
      }
      this.trackLandmarks()
      this.io.checkpoint?.()
      if(roots.length)return this.show('result',roots.length+' 处地产免费长一层',2480,{scene:'growth',roots,note:'每 '+this.growthEvery+' 天长一层 · 最高 '+this.maxLevel+' 级'})
    }
    if(this.duel%this.growthEvery!==0)this.io.checkpoint?.()
    const info=this.raiseText
    await this.show('news', (begin?'决战开始':'决战第 '+this.duel+' 天')+' · 房租 ×'+this.mult,begin?3900:1350,{
      showdown:begin,title:begin?'决战开始':'决战第 '+this.duel+' 天',note:'房租 ×'+this.mult+' · '+info,
    })
  }
  openingDice() {
    return {dice:[randomInt(1,7),randomInt(1,7)],at:Date.now()}
  }
  async start() {
    // Keep seat indices stable. Split each tied group without crossing its boundaries.
    let groups=[this.turnOrder], attempt=0
    const rolls=this.turnOrder.map(()=>null)
    while(groups.some(group=>group.length>1)){
      const active=groups.filter(group=>group.length>1).flat()
      for(const i of active) rolls[i]=this.io.online(i)?null:this.openingDice()
      const data={rolls:[...rolls],active,attempt:++attempt}
      const label=attempt===1?'掷骰子定先后':'同点加掷'
      if(active.some(i=>!rolls[i])){
        await this.show('opening',label,attempt===1?2000:540,data)
        for(const i of active) rolls[i]=data.rolls[i]
      }
      for(const i of active) rolls[i]??=this.openingDice()
      await this.show('openingResult',label,attempt===1?965:830,{...data,rolls:[...rolls]})
      groups=groups.flatMap(group=>{
        const buckets=new Map()
        for(const i of group){
          const [a,b]=rolls[i].dice
          if(!buckets.has(a+b)) buckets.set(a+b,[])
          buckets.get(a+b).push(i)
        }
        return [...buckets.keys()].sort((a,b)=>b-a).map(sum=>buckets.get(sum))
      })
      this.turnOrder=groups.flat()
    }
    this.turn=this.turnOrder[0]
    this.io.checkpoint?.()
    await this.show('lineup',this.players[this.turn].name+' 先走',1130,{rolls,attempt})
    return this.run()
  }
  landmarkIds(p) {
    const rule=this.m.landmarks
    if(!rule || p.out)return []
    return Object.keys(rule.sites).map(Number).filter(i=>{
      const t=this.lots[i]
      return t.owner===p.i && t.level>=rule.level
    })
  }
  trackLandmarks() {
    const rule=this.m.landmarks
    if(!rule)return
    for(const p of this.players){
      if(this.landmarkIds(p).length>=rule.required)p.heldSince??=this.round
      else p.heldSince=null
    }
  }
  winners() {
    const remaining=this.alive
    if(remaining.length===1)return remaining
    const rule=this.m.landmarks
    if(rule){
      const winner=this.turnOrder.map(i=>this.players[i]).find(p=>!p.out &&
        p.heldSince && this.round-p.heldSince>=rule.days && this.landmarkIds(p).length>=rule.required)
      if(winner){
        this.winningSites=this.landmarkIds(winner).slice(0,rule.required).map(i=>rule.sites[i])
        return [winner]
      }
    }
    return null
  }
  async run() {
    this.trackLandmarks()
    let winners=this.winners()
    while (!this.closed && !winners) {
      const p = this.players[this.turn]
      if (!p.out) {
        this.io.checkpoint?.()
        if (p.skip) {
          this.tickTurtle(p)
          p.skip--
          const jail = p.jailed > 0
          if (jail) p.jailed--
          await this.show('result', p.name + (jail ? ' 服刑一天' : ' 休息一天'), 1250)
        } else {
          if(p.stay)await this.release(p)
          const dice = await this.roll(p)
          if (dice===null) {
            // Voluntary arrest ends this turn before either jail day begins.
            this.tickTurtle(p)
          } else if (p.skip) {
            this.tickTurtle(p)
            p.skip--
            if (p.jailed) p.jailed--
            await this.show('result', p.name + ' 已入狱 · 本次不能掷骰', 1650)
          } else {
          const restricted = p.slow > 0 && !!dice[1]
          const intended = restricted ? 1 : dice[0]+dice[1]
          const paths = p.block == null ? null : this.paths(p,intended)
          const steps = paths && paths.every(r=>r.length===paths[0].length) ? paths[0].length : intended
          const why = restricted ? '乌龟限行' : steps<intended ? '路障拦截' : ''
          if (!dice[1]) await this.show('result', '遥控骰子 · ' + steps + ' 步', 1750, { title: '遥控骰子 · ' + steps + ' 步', note: why || (p.slow ? '本次解除乌龟限行' : ''), controlled: true })
          else await this.show('dice', steps+' 步'+(why?' · '+why:''), 3200, { dice, restricted,steps,why })
          await this.move(p, dice)
          }
        }
      }
      this.finishTreaties(p)
      winners=this.winners()
      if(winners)break
      this.recentRent?.delete(p.i)
      const next=(this.turnOrder.indexOf(this.turn)+1)%this.turnOrder.length
      this.turn=this.turnOrder[next]
      if (next===0) {
        const begin = !this.final && this.expired
        this.round++
        winners=this.winners()
        if(winners)break
        if (begin) this.final=this.round
        if(this.final)await this.showdownDawn(begin)
        if(this.std)await this.cityDawn()
      }
    }
    if (this.closed) return
    const [winner] = winners
    this.turn = winner.i
    this.phase = {
      id: ++this.seq,
      kind: 'end',
      showdown: !!this.final,
      order: [winner.i,...this.ranking().filter(p=>p!==winner).map(p=>p.i)],
      winningSites:this.winningSites,
      text: winner.name+(this.winningSites?' 地标胜利':' 获胜'),
      winners: winners.map(p=>p.i),
      winner: winner.i,
    }
    this.io.publish(this)
  }
}
