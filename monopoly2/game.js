import { randomInt } from 'node:crypto'
import { MODES } from './board.js'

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
const tier = (k) => (deck.indexOf(k) < 6 ? 0 : deck.indexOf(k) < 11 ? 1 : k === 'monster' ? 3 : 2)
export const weights = {
  monster: 2,
  equal: 2,
  ally: 2,
  redirect: 4,
  revenge: 4,
  frame: 4,
  coup: 4,
  block: 14,
  remote: 14,
  steal: 11,
  free: 11,
  pardon: 11,
  reverse: 9,
  slow: 8,
}
export const bag = deck.flatMap((k) => Array(weights[k]).fill(k))
export const draw = () => sample(bag)
const spend = (p, k) => p.items.splice(p.items.indexOf(k), 1)
const label = (t) => t.name + '·' + (t.i + 1) + '号' + (t.level ? ' ' + t.level + '级' : '')

const ownable = ['prop', 'big', 'rail', 'util']

// A game owns the ledger, map, random draws and a single pending decision.
// The transport may only identify a seat and submit one of the offered values.
export class Game {
  constructor(mode, names, io) {
    this.mode = mode
    this.io = io
    const m = (this.m = MODES[mode])
    this.std = mode === 'std'
    this.treaties = new Map()
    this.every = m.every
    this.round = m.round
    this.turn = this.final = this.boom = 0
    this.seq = this.matchId = randomInt(1, 2 ** 40)

    this.log = []
    this.eliminations = 0
    this.minutes = [0, 30, 60].includes(io.minutes) ? io.minutes : 60
    this.speed = io.rate || 1
    this.deadline = this.minutes ? Date.now() + (60000 * this.minutes) / this.speed : null
    this.players = names.map((name, i) => ({
      i,
      name,
      pos: this.std ? 11 : 0,
      from: this.std ? 10 : 39,

      slow: 0,
      cash: m.cash,
      items: [],
      out: false,
      skip: false,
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
  get mult() {
    if (this.std) return 1 + Math.floor((this.round - 1) / this.every)
    let n = 1
    for (const [round, k] of this.m.steps) if (this.round >= round) n = k
    if (this.final) n *= 2 ** (1 + Math.floor((this.round - this.final) / this.m.every))
    return this.round <= this.boom ? n * 2 : n
  }
  // rounds until the next rent increase
  get raise() {
    if (this.std) return this.every - ((this.round - 1) % this.every)
    const step = this.m.steps.find((s) => s[0] > this.round),
      a = step ? step[0] - this.round : Infinity,
      b = this.final ? this.m.every - ((this.round - this.final) % this.m.every) : Infinity
    return Math.min(a, b, 999)
  }
  get bonus() {
    return this.round < this.m.pay ? 2000 : 0
  }
  lot(i) {
    return this.lots[this.m.root?.[i] ?? i]
  }
  price(t) {
    return Math.round(t.price * (this.std ? 1 + 0.2 * (this.mult - 1) : 1))
  }
  cost(t) {
    if (!this.std) return t.price / 2
    const base = (t.type === 'big' ? [2000, 3000, 7000, 18000, 40000] : [1000, 1500, 6000, 15000, 35000])[
      t.level
    ]
    return Math.round((base || 0) * (1 + 0.2 * (this.mult - 1)))
  }
  mine(p) {
    return this.lots.filter((t) => t.owner === p.i)
  }
  worth(p) {
    return p.cash + this.mine(p).reduce((s, t) => s + t.costs.reduce((a, v) => a + v, 0), 0)
  }
  get expired() {
    return this.deadline !== null && (this.pausedAt ?? Date.now()) >= this.deadline
  }
  ranking() {
    return [...this.players].sort(
      (a, b) =>
        Number(!!a.out) - Number(!!b.out) ||
        (a.out ? b.exitOrder - a.exitOrder : this.worth(b) - this.worth(a) || a.i - b.i),
    )
  }
  group(t) {
    return this.lots.filter((x) => x.type === 'prop' && x.group === t.group)
  }
  full(t, owner = t.owner) {
    return !this.std && t.type === 'prop' && this.group(t).every((x) => x === t || x.owner === owner)
  }
  // owner and level can be overridden to quote the rent before buying or building
  rent(t, d = 1, owner = t.owner, level = t.level) {
    if (owner < 0) return 0
    if (this.std) {
      if (t.type === 'big') {
        const rates =
          t.building === '大饭店' ? [0.5, 0.4, 0.8, 1.6, 2.8, 4.4] : [0.5, 0.5, 1.25, 2.5, 4.25, 6.5]
        return Math.round(t.price * rates[level] * this.mult)
      }
      const rates = [0.5, 1, 2.5, 5, 10, 15]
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
    if (t.type === 'util') return d * (count > 1 ? 100 : 40) * this.mult
    if (t.type === 'rail' || t.type === 'big')
      return (t.type === 'big' ? t.price * 0.3 : 250) * 2 ** (count - 1) * this.mult
    return Math.round(t.price * [0.3, 0.9, 1.8, 3, 4.5][level] * (this.full(t, owner) ? 2 : 1) * this.mult)
  }
  snapshot() {
    return {
      mode: this.mode,
      matchId: this.matchId,
      deadline: this.deadline,
      speed: this.speed,
      pausedAt: this.pausedAt,
      round: this.round,
      raise: this.raise,
      turn: this.turn,
      mult: this.mult,
      bonus: this.bonus,

      players: this.players.map((p) => ({
        ...p,
        allies: this.alive.filter((q) => this.allied(p, q)).map((q) => q.name),
        worth: this.worth(p),
        goods: p.items.map((k) => items[k]),
      })),
      lots: this.lots.map(({ i }) => {
        const t = this.lot(i)
        return [t.owner, t.level, this.rent(t), this.price(t), this.cost(t), t.building, t.i]
      }),
      log: this.log,
      phase: this.phase,
    }
  }
  async show(kind, text, ms = 1050, data = {}, decision = null) {
    while (this.paused && !this.closed) await new Promise((ok) => (this.wake = ok))
    if (this.closed) throw new Error('closed')
    const start = Date.now(),
      duration = Math.max(8, Math.round(ms / this.io.rate))
    if (['result', 'broke', 'news'].includes(kind)) {
      this.log.push(text)
      if (this.log.length > 4) this.log.shift()
    }
    const phase = (this.phase = { id: ++this.seq, kind, text, start, end: start + duration, ...data })
    if (decision) phase.options = decision.options
    return new Promise((resolve) => {
      const done = (v) => {
        clearTimeout(this.timer)
        this.pending = null
        resolve(v)
      }
      this.pending = { done, decision }
      this.timer = setTimeout(() => done(decision?.auto), duration)
      this.io.publish(this)
    })
  }
  submit(i, msg) {
    if (msg.type !== 'answer' || Object.keys(msg).some((k) => !['type', 'id', 'value'].includes(k)))
      return false
    return this.answer(i, msg.id, msg.value)
  }
  answer(i, id, value) {
    const pending = this.pending
    if (this.paused || !pending?.decision || this.phase.id !== id || Date.now() >= this.phase.end)
      return false
    if ((this.phase.actor ?? this.turn) !== i) return false
    if (!pending.decision.options.some((o) => o[1] === value)) return false
    pending.done(value)
    return true
  }
  // A question freezes at once; a running animation finishes and the next step waits.
  pause() {
    if (this.paused || this.closed) return
    this.pausedAt = Date.now()
    this.paused = true
    if (!this.pending?.decision) return
    clearTimeout(this.timer)
    this.left = Math.max(0, this.phase.end - this.pausedAt)
  }
  resume() {
    if (!this.paused) return
    if (this.deadline !== null) this.deadline += Date.now() - this.pausedAt
    this.pausedAt = null
    this.paused = false
    const { pending } = this
    if (pending?.decision) {
      const start = Date.now()
      this.phase = { ...this.phase, id: ++this.seq, start, end: start + this.left }
      this.timer = setTimeout(() => pending.done(pending.decision.auto), this.left)
      this.io.publish(this)
    }
    this.wake?.()
  }
  close() {
    this.closed = true
    this.wake?.()
    this.pending?.done(this.pending.decision?.auto)
  }
  async choose(text, options, bot, data = {}, auto = options[0][1], actor = this.turn) {
    if (!this.io.online(actor)) {
      await this.show(
        'auto',
        data.shop ? '商店选卡' : text + ' · ' + options.find((o) => o[1] === bot)[0],
        540,
        { actor },
      )
      return bot
    }
    return this.show(
      'ask',
      text,
      data.remote ? 25000 : data.defense ? 20000 : 15000,
      { ...data, actor },
      { options, auto, bot },
    )
  }
  pair(p, q) {
    return [p.i, q.i].sort().join('/')
  }
  allied(p, q) {
    return this.treaties.get(this.pair(p, q)) >= this.round
  }
  get index() {
    return this.std ? this.mult : 1
  }
  get highRent() {
    return this.std ? 10000 : 5000
  }
  async penalty(p, attacker = null, fine = 0, move = false) {
    const options = [['不用', -1]]
    if (attacker && p.items.includes('pardon')) options.push(['免罪', 'pardon'])
    if (attacker && p.items.includes('revenge')) options.push(['复仇 · 一起坐牢', 'revenge'])
    if (p.items.includes('redirect'))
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
      ? attacker.name + ' 陷害你 · 坐牢两回合'
      : fine
        ? '罚款 ' + cash(fine)
        : '坐牢一回合'
    const choice =
      options.length === 1
        ? -1
        : await this.choose(
            reason,
            options,
            options.find((x) => x[1] === 'pardon')?.[1] ?? options.find((x) => x[1] >= 0)?.[1] ?? 'revenge',
            {
              defense: !!attacker,
              portraits: 'redirect',
              zoom: p.pos,
              scene: attacker ? 'wait' : undefined,
              target: p.i,
            },
            -1,
            p.i,
          )
    if (choice === 'pardon') {
      spend(p, choice)
      return this.show('result', p.name + ' 亮出免罪，警察离开', 2450, {
        scene: 'pardon',
        target: p.i,
        source: attacker.i,
        zoom: p.pos,
      })
    }
    let q = p,
      note = ''
    if (choice === 'revenge') {
      spend(p, choice)
      attacker.skip = Number(attacker.skip) + 2
      note = p.name + ' 复仇，' + attacker.name + ' 和 '
    } else if (choice >= 0) {
      spend(p, 'redirect')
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
    if (move) {
      q.from = 9
      q.pos = 10
    }
    q.skip = Number(q.skip) + (attacker ? 2 : 1)
    if (approach) note = attacker.name + ' 陷害，'
    await this.show('result', note + q.name + ' 坐牢' + (attacker ? '两' : '一') + '回合', 2800, {
      approach: !!approach,
      scene: choice === 'revenge' ? 'revenge' : q !== p ? 'redirect' : 'arrest',
      source: attacker?.i,
      target: p.i,
      dest: q.i,
      zoom: p.pos,
    })
  }
  async charge(p, n, to, lot = p.pos, detail = '') {
    // Only the top floor of each property is available for liquidation.
    const assets = this.mine(p).map((t) => ({ t, stack: [...t.costs] }))
    const sales = []
    let balance = p.cash
    while (balance < n && assets.length) {
      assets.sort(
        (a, b) => Number(b.stack.length > 1) - Number(a.stack.length > 1) || a.stack.at(-1) - b.stack.at(-1),
      )
      const { t, stack } = assets[0]
      const refund = stack.pop() / 2
      if (!Number.isFinite(refund)) throw Error('Missing purchase cost')
      sales.push({ t, refund })
      balance += refund
      if (!stack.length) assets.shift()
    }
    const interval = Math.min(500, Math.floor(4000 / sales.length))
    for (const { t, refund } of sales) {
      const floor = t.level
      t.costs.pop()
      if (floor) t.level--
      else t.owner = -1
      if (!t.level) t.building = null
      p.cash += refund
      const gap = Math.max(0, n - p.cash)
      await this.show(
        'result',
        p.name + ' · ' + (floor ? '拆楼' : '卖地') + ' ' + t.name + ' +' + cash(refund),
        interval,
        {
          scene: 'sell',
          target: p.i,
          zoom: t.i,
          refund,
          gap,
          floor,
          title: (floor ? '拆除第' + floor + '层' : '卖出土地') + ' · ' + t.name + ' +' + cash(refund),
          note: p.name + ' · ' + (gap ? '还差 ' + cash(gap) : '已凑足 ' + cash(n)),
        },
      )
    }
    const paid = Math.min(p.cash, n)
    p.cash -= paid
    if (to && (to !== p || paid === n)) to.cash += paid
    const title = p.name + ' 付给 ' + (to?.name || '银行')
    await this.show('result', title + ' ' + cash(paid), to ? (n >= this.highRent ? 1500 : 1000) : 950, {
      scene: to ? 'rent' : undefined,
      target: p.i,
      transfer: to?.i,
      zoom: lot,
      title,
      amt: -paid,
      note: detail,
      large: n >= this.highRent,
    })
    if (paid >= n) return
    p.out = this.round
    p.exitOrder = ++this.eliminations
    await this.show('broke', p.name + ' 破产出局', 4600, {
      scene: 'broke',
      zoom: p.pos,
      target: p.i,
      victim: p.i,
    })
    if (!this.std && this.alive.length === 2 && !this.final) {
      this.final = this.round
      await this.show('news', '决赛开始，每五轮租金再翻倍', 1700)
    }
  }
  target(p) {
    return this.lots
      .filter((t) => t.owner >= 0 && t.level && (!p || t.owner !== p.i))
      .sort((a, b) => this.rent(b) - this.rent(a))[0]
  }
  async demolish(t) {
    if (!t) return this.show('result', '没有可以拆除的楼')
    t.costs.pop()
    t.level--
    if (!t.level) t.building = null
    await this.show('result', t.name + ' 被拆掉一层', 1150, { zoom: t.i })
  }
  paths(p, n) {
    const paths = []
    const visit = (i, from, path) => {
      if (path.length === n || (path.length && i === p.block)) return paths.push(path)
      for (const j of !path.length && p.reverse != null ? [p.reverse] : this.m.next(i, from))
        visit(j, i, [...path, j])
    }
    visit(p.pos, p.from, [])
    return paths
  }
  score(p, path) {
    const t = this.lot(path.at(-1))
    if (t.price) {
      if (t.owner < 0) return p.cash >= this.price(t) ? t.price * 0.55 : 0
      if (t.owner === p.i) return this.cost(t) && p.cash >= this.cost(t) ? t.price * 0.8 : 0
      return -this.rent(t, path.length)
    }
    return (
      {
        cash5000: 5000 * this.mult,
        cash10000: 10000 * this.mult,
        shop: 700,
        bank: 600,
        tax: -t.amount,
        jail: -500,
        gotojail: -500,
      }[t.type] || 0
    )
  }
  shopChoice(p, stock) {
    const rivals = this.alive.filter((q) => q !== p)
    const reserve = Math.max(
      this.std ? 4500 : 2500,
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
      wants.find((k) => k && stock.includes(k) && !p.items.includes(k) && p.cash - priceOf(k) >= reserve) || 0
    )
  }
  async roll(p) {
    const targets = this.alive.filter((q) => q !== p).sort((a, b) => b.cash - a.cash)
    const buildings = this.lots
      .filter((t) => t.level && t.owner !== p.i)
      .sort((a, b) => this.rent(b) - this.rent(a))
    const available = [...new Set(p.items)].filter(
      (k) =>
        !['pardon', 'revenge', 'redirect', 'coup'].includes(k) &&
        (k !== 'monster' || buildings.length) &&
        (k !== 'steal' || targets.some((q) => q.items.length)),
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
      'free',
      'reverse',
    ].find((k) => available.includes(k) && (k !== 'equal' || targets[0].cash > p.cash + 1000))
    const k = await this.choose(
      '准备出发',
      [...available.map((k) => [items[k], k]), ['掷骰子', 'roll']],
      use || 'roll',
      {},
      'roll',
    )
    if (k === 'remote') {
      const opts = Array.from({ length: 12 }, (_, i) => {
        const routes = this.paths(p, i + 1)
        return [
          i + 1 + '步',
          i + 1,
          [...new Set(routes.map((r) => this.lot(r.at(-1)).name))].join('/'),
          Math.max(...routes.map((r) => this.score(p, r))),
        ]
      })
      const n = await this.choose(
        '遥控骰子 · 选步数',
        [...opts, ['取消', 0]],
        opts.reduce((a, b) => (a[3] >= b[3] ? a : b))[1],
        { remote: true },
        0,
      )
      if (n) {
        spend(p, k)
        return [n, 0]
      }
    } else if (k === 'monster') {
      const id = await this.choose(
        '怪兽 · 拆光建筑',
        [...buildings.map((t) => [label(t) + ' · ' + this.players[t.owner].name, t.i]), ['取消', -1]],
        buildings[0].i,
        {},
        -1,
      )
      if (id >= 0) {
        const t = this.lots[id]
        spend(p, k)
        const floors = t.level
        t.level = 0
        t.building = null
        t.costs.length = 1
        await this.show('result', '怪兽夷平了' + label(t), 3000, {
          scene: 'monster',
          zoom: id,
          floors,
          owner: t.owner,
        })
      }
    } else if (k !== 'roll') {
      let q = p
      if (!['free', 'reverse'].includes(k)) {
        const eligible = targets.filter((q) => k !== 'steal' || q.items.length)
        if (k === 'steal') {
          const value = (q) => q.items.reduce((sum, key) => sum + priceOf(key), 0) / q.items.length
          eligible.sort((a, b) => value(b) - value(a))
        }
        const id = await this.choose(
          items[k] + ' · 选择对手',
          [...eligible.map((q) => [q.name, q.i]), ['取消', -1]],
          eligible[0].i,
          k === 'frame' ? { portraits: 'frame' } : {},
          -1,
        )
        q = this.players[id]
      }
      if (q) {
        spend(p, k)
        if (k === 'slow') q.slow = 3
        if (k === 'block') q.block = sample(this.m.next(q.pos, q.from))
        let transfer
        if (k === 'steal') {
          const slot = randomInt(q.items.length)
          transfer = { from: q.i, to: p.i, slot, key: q.items[slot] }
          p.items.push(...q.items.splice(slot, 1))
        }
        if (k === 'free') p.shield = true
        if (k === 'reverse') {
          p.reverse = p.from
          p.from = this.m.next(p.pos, p.from)[0]
        }
        if (k === 'equal') {
          const n = Math.floor((q.cash - p.cash) / 2)
          p.cash += n
          q.cash -= n
        }
        if (k === 'ally') this.treaties.set(this.pair(p, q), this.round + 2)
        if (k === 'frame') this.treaties.delete(this.pair(p, q))
        if (k !== 'frame')
          await this.show('result', p.name + ' 使用' + items[k] + (q === p ? '' : ' → ' + q.name), 1000, {
            transferCard: transfer,
          })
        if (k === 'frame') await this.penalty(q, p)
      }
    }
    return [randomInt(1, 7), randomInt(1, 7)]
  }
  async move(p, dice) {
    const sum = dice[0] + dice[1]
    let steps = sum
    const slowed = p.slow > 0
    if (slowed) p.slow--
    if (slowed && dice[1]) {
      steps = 1
      await this.show('result', '乌龟 · 只走一步', 650)
    }
    const paths = this.paths(p, steps)
    let path = paths[0]
    if (paths.length > 1) {
      const scores = paths.map((r) => this.score(p, r))
      const fork = paths.map((_, j) => j)
      path =
        paths[
          await this.choose(
            '选择路线 · ' + steps + ' 步',
            fork.map((j) => [this.lot(paths[j].at(-1)).name, j]),
            scores.indexOf(Math.max(...scores)),
            { paths, fork },
          )
        ]
    }
    await this.show('walk', '走 ' + path.length + ' 步', path.length * 215 + 160, { path })
    p.from = path.at(-2) ?? p.pos
    p.pos = path.at(-1)
    delete p.reverse
    delete p.block
    for (const i of path) {
      const t = this.lot(i)
      if (!i && this.bonus) {
        p.cash += this.bonus
        await this.show('result', p.name + ' 经过起点 +' + cash(this.bonus), 750)
      }
      if (t.type.startsWith('card')) {
        const count = Number(t.type.at(-1))
        for (let j = 0; j < count; j++) p.items.push(draw())
        if (count) await this.show('result', p.name + ' 抽到' + count + '张卡', 550)
      }
    }
    await this.land(p, path.length)
    p.shield = false
  }
  quote(t, p) {
    const n = this.rent(t, 1, p.i)
    if (this.std) return '租金 ' + cash(n) + (t.type === 'big' ? ' · 双格共用' : ' · 同街相邻相加')
    if (t.type === 'util') return '租金是骰子点数 × ' + n
    if (t.type !== 'prop') return '租金 ' + cash(n) + '，同类越多越贵'
    const g = this.group(t),
      own = g.filter((x) => x.owner === p.i).length + 1
    return '租金 ' + cash(n) + (own === g.length ? '，买下就集齐同组' : '，同组 ' + own + ' / ' + g.length)
  }
  async property(p, t, d) {
    const price = this.price(t)
    if (t.owner < 0) {
      if (p.cash < price) return
      const buy = await this.choose(
        t.name + ' · ' + cash(price),
        [
          ['放弃', 0],
          ['买下', 1],
        ],
        Number(p.cash - price > 1200 || !randomInt(3)),
        { title: '买下 ' + t.name + '？', amt: price, plain: true, note: this.quote(t, p) },
      )
      if (!buy) return
      p.cash -= price
      t.costs = [price]
      t.owner = p.i
      return this.show('result', p.name + ' 点亮 ' + t.name + (this.full(t) ? '，集齐同组，租金翻倍' : ''))
    }
    if (t.owner !== p.i) {
      const other = this.players[t.owner],
        factor = t.level && t.type === 'big' ? randomInt(1, 4) : 1,
        n = this.rent(t, d) * factor
      const total = 2 * t.costs.reduce((a, b) => a + b, 0)
      if (
        total &&
        p.cash >= total &&
        p.items.includes('coup') &&
        (await this.choose(
          t.name + ' · 政变含建筑，免租 ' + cash(n),
          [
            ['不用', 0],
            ['政变 ' + cash(total), 1],
          ],
          Number(n >= total / 2),
        ))
      ) {
        spend(p, 'coup')
        p.cash -= total
        other.cash += total
        t.owner = p.i
        return this.show(
          'result',
          p.name + ' 政变 · 付给' + other.name + ' ' + cash(total) + ' 买下' + t.name,
          2050,
          { scene: 'coup', zoom: p.pos, source: other.i, target: p.i },
        )
      }
      if (this.allied(p, other)) return this.show('result', '同盟免租 ' + cash(n))
      if (p.shield) return this.show('result', p.name + ' 免租，省下 ' + cash(n))
      if (t.building === '大饭店') p.skip += factor
      let payer = p
      if (n >= this.highRent && p.items.includes('redirect')) {
        const targets = this.alive.filter((x) => x !== p)
        const id = await this.choose(
          t.name + ' · 租金 ' + cash(n),
          [['自己付', -1], ...targets.map((x) => [x.name, x.i])],
          other.i,
          { portraits: 'redirect' },
          -1,
          p.i,
        )
        if (id >= 0) {
          spend(p, 'redirect')
          payer = this.players[id]
          await this.show('result', p.name + ' 嫁祸给 ' + payer.name + ' · 租金 ' + cash(n), 2400, {
            scene: 'point',
            target: p.i,
            dest: id,
            zoom: p.pos,
          })
        }
      }
      return this.charge(
        payer,
        n,
        other,
        p.pos,
        t.name +
          (t.building
            ? ' · ' + t.building + (t.building === '大饭店' ? ' 住 ' + factor + ' 天' : ' ×' + factor)
            : ''),
      )
    }
    const cost = this.cost(t)
    if (t.type === 'big' && cost && p.cash >= cost) {
      const types = t.level ? [t.building] : ['商业中心', '大饭店']
      const choice = await this.choose(
        t.name + ' · ' + cash(cost) + ' · 转盘或住店 1–3 天',
        [['不盖', 0], ...types.map((k) => [(t.level ? '升级' : '') + k, k])],
        p.cash > cost + 1500 ? sample(types) : 0,
      )
      if (choice) {
        t.costs.push(cost)
        p.cash -= cost
        t.level++
        t.building = choice
        return this.show('result', t.name + choice + ' ' + t.level + '级')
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
        Number(p.cash - cost > 2000),
        {
          title: t.name + (!this.std && t.level === 3 ? ' 升级成酒店？' : ' 加盖一层？'),
          amt: cost,
          plain: true,
          note: '租金 ' + cash(this.rent(t)) + ' → ' + cash(this.rent(t, 1, p.i, t.level + 1)),
        },
      ))
    ) {
      t.costs.push(cost)
      p.cash -= cost
      t.level++
      return this.show(
        'result',
        t.name + (!this.std && t.level === 4 ? ' 酒店开业' : ' 升到 ' + t.level + ' 级'),
      )
    }
    return this.show('result', p.name + ' 回到 ' + t.name, 680)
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
    const key = cards[pick],
      a = this.alive.sort((x, y) => this.worth(y) - this.worth(x))
    await this.show('card', key, 1230, { pick, key })
    if (key === '劫富济贫') {
      const n = Math.min(a[0].cash, 1500 * this.index)
      a[0].cash -= n
      a.at(-1).cash += n
      return this.show('result', a[0].name + ' 补贴 ' + a.at(-1).name + ' ' + cash(n))
    }
    if (key === '拆迁队') return this.demolish(this.target())
    if (key === '停车罚单') return this.penalty(p, null, 800 * this.index)
    p.cash += 2000 * this.index
    return this.show('result', p.name + ' 捡到 ' + cash(2000 * this.index))
  }
  async news() {
    const q = this.alive.sort((a, b) => this.worth(b) - this.worth(a))[0]
    const n = Math.round(q.cash * 0.015) * 10
    const [text, apply] = sample(
      [
        [
          '楼市大涨，本轮和下轮租金翻倍',
          () => {
            this.boom = this.round + 1
          },
        ],
        [
          '全城发红包，每人领 ' + cash(1000 * this.index),
          () => this.alive.forEach((x) => (x.cash += 1000 * this.index)),
        ],
        [
          '首富 ' + q.name + ' 补税 ' + cash(n),
          () => {
            if (n >= 750) return this.penalty(q, null, n)
            q.cash -= n
          },
        ],
      ].slice(this.std ? 1 : 0),
    )
    await this.show('news', text, 1700)
    await apply()
  }
  async land(p, d) {
    const t = this.lot(p.pos)
    if (t.price) return this.property(p, t, d)
    let msg = t.name
    switch (t.type) {
      case 'cash5000':
      case 'cash10000': {
        const n = Number(t.type.slice(4)) * this.mult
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
        return this.penalty(p, null, t.amount)
      case 'hospital':
        p.skip++
        await this.charge(p, 500 * this.index)
        if (p.out) return
        msg = '住院休息一回合'
        break
      case 'gotojail':
      case 'jail':
        return this.penalty(p, null, 0, t.type === 'gotojail')
      case 'metro':
        p.pos = this.lots.find((x) => x.type === 'metro' && x.i !== p.pos).i
        msg = '坐地铁到下一站'
        break
      case 'magic': {
        const other = sample(this.alive.filter((q) => q !== p))
        ;[p.from, other.from] = [other.from, p.from]
        ;[p.pos, other.pos] = [other.pos, p.pos]
        msg = '和 ' + other.name + ' 互换位置'
        break
      }
      case 'bank': {
        const n = Math.min(1500 * this.index, Math.round(p.cash / 100) * 10)
        p.cash += n
        msg = '领取利息 ' + cash(n)
        break
      }
      case 'shop': {
        const stock = Array.from({ length: 4 }, () => draw())
        while (stock.length) {
          const cards = stock.map((k) => [items[k], k, cash(priceOf(k)), priceOf(k) > p.cash])
          const options = [...cards.filter((o) => !o[3]), ['离开', 0]]
          const k = await this.choose(
            '商店 · 剩 ' + stock.length + ' 张',
            options,
            this.shopChoice(p, stock),
            { shop: true, stock: cards },
            0,
          )
          if (!k) break
          stock.splice(stock.indexOf(k), 1)
          p.cash -= priceOf(k)
          p.items.push(k)
          msg = '已购卡'
        }
        break
      }
    }
    return this.show('result', p.name + ' · ' + msg)
  }
  async run() {
    while (!this.closed) {
      const p = this.players[this.turn]
      if (!p.out) {
        if (p.skip) {
          p.skip--
          await this.show('result', p.name + ' 休息一回合', 760)
        } else {
          const dice = await this.roll(p)
          if (!dice[1]) await this.show('result', '遥控骰子 · ' + dice[0] + ' 步', 1100)
          else await this.show('dice', dice.join(' + ') + ' = ' + (dice[0] + dice[1]) + ' 步', 1500, { dice })
          await this.move(p, dice)
        }
      }
      if (this.alive.length === 1) break
      this.turn = (this.turn + 1) % this.players.length
      if (this.turn === 0) {
        if (this.expired) break
        const old = this.mult,
          bonus = this.bonus
        this.round++
        if (old !== this.mult || bonus !== this.bonus)
          await this.show(
            'news',
            '第 ' + this.round + ' 轮 · 租金 ×' + this.mult + (bonus && !this.bonus ? ' · 起点停发奖励' : ''),
            1500,
          )
      }
    }
    if (this.closed) return
    const [winner] = this.ranking()
    this.turn = winner.i
    this.phase = {
      id: ++this.seq,
      kind: 'end',
      timed: this.alive.length > 1,
      order: this.ranking().map((p) => p.i),
      text: winner.name + ' 获胜',
      winner: winner.i,
    }
    this.io.publish(this)
  }
}
