// Public hands and nonblocking turn indicators.
let limitMinutes = 60,
  seatCode = '',
  lastFive = false
const help = {
  路障: '在对手前方设障，遇到就停',
  乌龟: '让对手接下来三次各走一步',
  转向: '沿来路掉头',
  抢夺: '随机拿走对手一张手牌',
  免租: '本次免租和住宿',
  免罪: '抵消陷害',
  遥控骰子: '自己选 1 到 12 步',
  嫁祸: '转嫁入狱、罚款或大额租金',
  复仇: '陷害者一起入狱',
  同盟: '含当轮，三轮互免租金',
  均贫: '和一人平分现金',
  政变: '两倍投入强购落点地产',
  陷害: '让对手坐牢两回合',
  怪兽: '夷平一块地上的建筑',
}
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
function miniCard(name) {
  const el = document.createElement('i')
  el.className =
    'mini ' +
    (name === '怪兽' ? 'red' : ['均贫', '同盟', '嫁祸', '复仇', '陷害', '政变'].includes(name) ? 'gold' : '')
  el.innerHTML =
    '<svg viewBox="0 0 32 32" fill="none" stroke="#243455" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    symbols[name] +
    '</svg>'
  el.append(name.slice(0, 2))
  el.title = name + ' · ' + help[name]
  return el
}
function renderHand(p) {
  const hand = p.card.querySelector('.hand')
  const limit = phone ? 3 : 5,
    count = p.goods.length
  const visible = count > limit ? limit - 1 : count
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
  d.textContent = (delta < 0 ? '−' : '+') + money(Math.abs(delta))
  d.style.color = delta < 0 ? '#ff9999' : '#93ffbc'
  d.classList.remove('go')
  void d.offsetWidth
  d.classList.add('go')
}
function explain(p) {
  const strip = $('inspect')
  strip.replaceChildren()
  const title = document.createElement('b')
  title.textContent = p.name + ' · 总资产 ' + money(p.worth)
  strip.append(title)
  for (const name of new Set(p.goods)) {
    const row = document.createElement('div')
    row.append(miniCard(name), '×' + p.goods.filter((n) => n === name).length + '　' + help[name])
    strip.append(row)
  }
  if (!p.goods.length) strip.append(' 暂无手牌')
  if (p.i === my) {
    const code = document.createElement('button')
    code.textContent = '查看换设备回座码'
    code.onclick = (e) => {
      e.stopPropagation()
      code.textContent = seatCode
      code.style.userSelect = 'all'
    }
    strip.append(code)
  }
  strip.onclick = (e) => e.stopPropagation()
  strip.hidden = false
  strip.scrollTop = 0
}
function handFlight(name, start, end, delay = 0) {
  const chip = miniCard(name)
  chip.classList.add('flying')
  document.body.append(chip)
  const point = (x, y, s, a) => 'translate(' + x + 'px,' + y + 'px) rotate(' + a + 'deg) scale(' + s + ')'
  const anim = chip.animate(
    [
      { transform: point(...start, 0.68, -12), opacity: 0.3 },
      {
        transform: point(
          clamp((start[0] + end[0]) / 2 + 65, 40, innerWidth - 40),
          Math.max(64, (start[1] + end[1]) / 2 - 42),
          1.32,
          6,
        ),
        opacity: 1,
        offset: 0.47,
      },
      { transform: point(...end, 0.7, 0), opacity: 0.75 },
    ],
    { duration: 640, delay, easing: 'ease-in-out', fill: 'both' },
  )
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
      handFlight(after[idx], origin, center(chip), delay)
      chip.animate([{ opacity: 0 }, { opacity: 0, offset: 0.78 }, { opacity: 1 }], { duration: delay + 680 })
    }
    if (steal && steal.from === p.i) continue
    if (steal && steal.to === p.i) {
      const idx = prev.players[p.i].items.indexOf('steal')
      handFlight('抢夺', origin(p.i, idx), src)
      animateIn(after.length - 1, origin(steal.from, steal.slot), 210)
      drawn = used = true
    } else if (after.length > before.length) {
      for (let i = before.length; i < after.length; i++) animateIn(i, src, (i - before.length) * 90)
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
  const m = snapshot,
    remaining =
      m.deadline == null
        ? Infinity
        : Math.max(0, Math.ceil(((m.deadline - (m.pausedAt ?? Date.now() + offset)) * m.speed) / 1000))
  const text =
    remaining === Infinity
      ? '不限时'
      : remaining === 0
        ? '最后一圈'
        : Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')
  $('clock').textContent = text
  $('clock').classList.toggle('urgent', remaining <= 300)
  if (!lastFive && remaining <= 300 && remaining > 0 && m.phase.kind !== 'end') {
    lastFive = true
    store('night-city/warn/' + tableId, String(m.matchId))
    statusText('最后 5 分钟，到点走完这一圈', 3600)
    sfx('warn')
  }
}
setInterval(updateClock, 200)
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
    .map((p) => ({ x: P[p.pos].x - 27, y: P[p.pos].y - 113, w: 54, h: 115 }))
  const hit = (a, b) =>
    a.x < b.x + b.w + 2 && a.x + a.w + 2 > b.x && a.y < b.y + b.h + 2 && a.y + a.h + 2 > b.y
  for (const [i, o] of lots.entries()) {
    const { x, y } = P[i],
      height = o.n2.textContent ? 31 : 17
    const box = { x: x - 29, y: y + 1, w: 58, h: height }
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
    ]
    let found = false
    for (const [dx, dy] of offsets) {
      const candidate = { ...box, x: box.x + dx, y: box.y + dy }
      if (
        obstacles.some((b) => (b.i !== i || dy < 0) && hit(candidate, b)) ||
        occupied.some((b) => hit(candidate, b))
      )
        continue
      o.n.setAttribute('transform', 'translate(' + (x + dx) + ' ' + (y + dy) + ')')
      occupied.push(candidate)
      found = true
      break
    }
    o.n.style.visibility = found ? '' : 'hidden'
  }
}
function routeInfo(t, path) {
  if (!t.price) return t.name
  if (t.owner === my) return '自己的地'
  if (t.owner < 0) return (pl[my].cash >= t.price ? '可买 ' : '不足 ') + money(t.price)
  if (pl[my].shield || pl[my].allies.includes(pl[t.owner].name)) return '免租'
  return (t.building ? '底租 ' : '付租 ') + money(t.type === 'util' ? utilMult(t) * path.length : rent(t))
}
const routeColors = ['#57bdff', '#ff9945']
let pins = []
function alignPins() {
  const boxes = []
  const floor = $('dock').getBoundingClientRect().top - 32
  const ceiling = phone ? $('tl').getBoundingClientRect().bottom + 3 : 70
  for (const { el, pos } of pins) {
    const [x, y] = toScreen(pos.x, pos.y)
    const w = el.offsetWidth
    const left = clamp(x - w / 2, 10, innerWidth - w - 10)
    let top = clamp(y - 45, ceiling, floor)
    for (const step of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const ty = top + step * 30
      if (
        ty < ceiling ||
        ty > floor ||
        boxes.some((b) => Math.abs(ty - b.top) < 29 && left < b.right + 4 && left + w > b.left - 4)
      )
        continue
      top = ty
      break
    }
    el.style.transform = 'translate(' + left + 'px,' + top + 'px)'
    boxes.push({ top, left, right: left + w })
  }
}
function forkUI(h, reply) {
  const layer = $('gFork')
  layer.replaceChildren()
  $('pins').replaceChildren()
  pins = []
  document.body.classList.toggle('routing', !!h)
  if (!h) return
  const at = P[pl[turn].pos]
  S(
    'polygon',
    { points: poly(dia()), transform: 'translate(' + at.x + ' ' + at.y + ')', class: 'homeGlow' },
    layer,
  )
  const entries = h.paths
    .map((path, i) => ({ path, i, pos: P[path.at(-1)] }))
    .sort((a, b) => a.pos.x - b.pos.x || a.pos.y - b.pos.y)
  const buttons = [...$('btns').children]
  // A long roll may cross several junctions. Keep both main branches and all legal destinations.
  const multi = entries.length > 2
  const split = entries[0].path.findIndex((v, j) => entries.some((e) => e.path[j] !== v))
  const branches = [...new Set(entries.map((e) => e.path[split]))]
  if (multi) branches.sort((a, b) => P[a].x - P[b].x || P[a].y - P[b].y)
  const groups = multi
    ? branches.map(() => {
        const group = document.createElement('div')
        group.className = 'branch'
        $('btns').append(group)
        return group
      })
    : []
  entries.forEach(({ path, pos, i }, rank) => {
    const side = multi ? branches.indexOf(path[split]) : rank
    const color = routeColors[side],
      t = L[path.at(-1)]
    const pts = [at, ...path.map((j) => P[j])]
    const g = S('g', { style: 'cursor:pointer' }, layer)
    const shift = (side - 0.5) * 9
    const d = pts.map((p, j) => (j ? 'L' : 'M') + p.x + ' ' + (p.y + shift)).join(' ')
    const line = S(
      'path',
      {
        d,
        fill: 'none',
        stroke: '#101a32',
        'stroke-width': 13,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      },
      g,
    )
    S(
      'path',
      {
        d,
        fill: 'none',
        stroke: color,
        'stroke-width': 5,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      },
      g,
    )
    const len = line.getTotalLength()
    for (let u = 22; u < len - 5; u += 32) {
      const chevron = S(
        'path',
        {
          d: 'M-7 -8L3 0L-7 8',
          stroke: color,
          fill: 'none',
          'stroke-width': 6,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        g,
      )
      const m = S(
        'animateMotion',
        {
          dur: '1.1s',
          path: d,
          rotate: 'auto',
          keyPoints: Math.max(0, u - 28) / len + ';' + u / len,
          keyTimes: '0;1',
          calcMode: 'linear',
          repeatCount: 'indefinite',
        },
        chevron,
      )
      m.beginElement()
    }
    const b = buttons[i],
      info = routeInfo(t, path)
    b.className = 'btn route'
    b.style.background = color
    b.style.color = '#0b172a'
    const dir = (side ? '→' : '←') + (multi ? ' ' + (rank + 1) : '')
    b.textContent = dir + ' ' + t.name
    const small = document.createElement('small')
    small.textContent = info
    b.append(small)
    const container = multi ? groups[side] : $('btns')
    container.append(b)
    const pin = document.createElement('button')
    pin.textContent = (multi ? rank + 1 + ' · ' : '') + info
    pin.style.borderColor = color
    pin.style.color = color
    $('pins').append(pin)
    pins.push({ el: pin, pos })
    pin.onclick = g.onclick = (e) => {
      e.stopPropagation()
      reply(h.fork[i])
    }
  })
  alignPins()
}
function playPhase(h, prev) {
  if (!prev?.players || prev.phase?.id === h.id) return
  const cue = {
    rent: 'pay',
    monster: 'monster',
    sell: 'sell',
    frame: 'siren',
    redirect: 'siren',
    arrest: 'siren',
    revenge: 'siren',
    pardon: 'draw',
    coup: 'build',
  }[h.scene]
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
  if (h.scene === 'rent') sfx('earn', h.large ? 1.1 : 0.71, 0.75)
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
