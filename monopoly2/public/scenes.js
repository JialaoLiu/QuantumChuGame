// Scene timing follows the authoritative phase clock, including on reconnect.
const fxGroup = (parent, markup = '') => {
  const g = S('g', {}, parent)
  g.innerHTML = markup
  return g
}
const fxMove = (el, x, y, k = 1, a = 0, opacity = 1) => {
  el.setAttribute('transform', `translate(${x} ${y}) rotate(${a}) scale(${k})`)
  el.setAttribute('opacity', clamp(opacity, 0, 1))
}
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1)
const smooth = (u) => u * u * (3 - 2 * u)
const mixAt = (x, y, t) => x + (y - x) * t
function fxText(parent, text, y, color = '#fff0cf', size = 14) {
  const el = S(
    'text',
    {
      y,
      'text-anchor': 'middle',
      style: `font:800 ${size}px var(--disp);paint-order:stroke;stroke:#0b1020;stroke-width:4px;stroke-linejoin:round;fill:${color}`,
    },
    parent,
  )
  el.textContent = text
  return el
}
function paymentMark(parent,ratio) {
  if (ratio < .15) return null
  const icon = ratio >= .5
    ? '<path fill="#70d9ff" stroke="#edfbff" stroke-width="1.2" d="M0 -8C-1 -4 -5 0 -5 3A5 5 0 0 0 5 3C5 0 1 -4 0 -8Z"/>'
    : '<path fill="none" stroke="#ff605b" stroke-width="2.6" stroke-linecap="round" d="M-8 -2.5Q-2.5 -2.5 -2.5 -8M2.5 -8Q2.5 -2.5 8 -2.5M8 2.5Q2.5 2.5 2.5 8M-2.5 8Q-2.5 2.5 -8 2.5"/>'
  return fxGroup(parent,icon)
}
function lossMark(parent) {
  const mark=fxGroup(parent,'<path fill="#ff6875" d="M-1 -5C-9 -15 -13 -2 -3 5L-1 2 -4 0ZM1 -5C10 -14 12 -1 0 8L2 2 -1 0Z"/>')
  fxMove(mark,-34,-60)
  mark.animate([{opacity:0},{opacity:1,offset:.16},{opacity:1,offset:.72},{opacity:0}],1550).onfinish=()=>mark.remove()
}
function actorFx(parent, p) {
  const g = fxGroup(parent, '<ellipse rx="22" ry="6" fill="#06091b" opacity=".7"/>' + figure(p.look))
  fxText(g, p.name, -84, p.c)
  p.tok.style.visibility = 'hidden'
  return g
}
function stride(g, t, power = 1) {
  const angle = Math.sin(t * 44) * 43 * power
  for (const [joint, a] of [
    ['l0', angle],
    ['l1', -angle],
    ['a0', -angle],
    ['a1', angle],
  ])
    g.querySelector('.' + joint)?.setAttribute('transform', 'rotate(' + a + ')')
  return Math.abs(angle) / 10
}
function constable(parent) {
  return fxGroup(
    parent,
    `<ellipse rx="22" ry="6" fill="#080d20"/>
 <g stroke-linecap="round" stroke-width="10" stroke="#172544"><g transform="translate(-6 -15)"><path class="l0" d="M0 0V14"/></g><g transform="translate(6 -15)"><path class="l1" d="M0 0V14"/></g></g>
 <rect x="-14" y="-36" width="28" height="24" rx="5" fill="#3574da"/><path fill="#ffd459" d="M3-30h8v5l-4 3-4-3z"/><path stroke="#121f39" stroke-width="5" d="M-14-16H14"/>
 <g stroke-linecap="round" stroke-width="9" stroke="#2461bd"><g transform="translate(-13 -29)"><path class="a0" d="M0 0l-6 13"/></g><g transform="translate(13 -29)"><path class="a1" d="M0 0l7 11"/></g></g>
 <rect x="-21" y="-67" width="42" height="36" rx="15" fill="#ffc58b"/><path d="M-19-53H19M-17-53Q-13-34-3-53M17-53Q13-34 3-53" fill="#111a31" stroke="#111a31" stroke-width="3"/>
 <path d="M-21-61L-27-71Q0-88 27-71L21-59Z" fill="#2858ae" stroke="#0e1f40" stroke-width="3"/><path d="M-21-60Q9-45 34-58L21-62Z" fill="#101931"/><path fill="#ffda61" d="M-6-73H6V-65L0-61-6-65Z"/><circle cx="-20" cy="-45" r="5" fill="#f1a671"/><path d="M-21-45Q-14-32 3-36" fill="none" stroke="#142138" stroke-width="2"/><path d="M-5-38h10" stroke="#75412d" stroke-width="3"/>`,
  )
}
function cuffs(parent, w) {
  const g = fxGroup(parent)
  for (const [stroke, width] of [
    ['#101832', 7],
    ['#def4ff', 3.5],
  ]) {
    const layer = S('g', { stroke, 'stroke-width': width, fill: 'none' }, g)
    for (const cx of [-w, w]) S('circle', { cx, r: 7 }, layer)
    S('path', { d: `M${7 - w} 0Q0 12 ${w - 7} 0`, 'stroke-dasharray': '5 1' }, layer)
  }
  return g
}
function sparks(parent, n, color) {
  const bits = Array.from({ length: n }, (_, i) =>
    S(
      i % 2 ? 'circle' : 'rect',
      { r: 2 + (i % 4), width: 6, height: 6, fill: i % 3 ? color : '#fff' },
      parent,
    ),
  )
  return (t, x, y, r = 65) =>
    bits.forEach((b, i) => {
      const a = i * 2.4,
        d = r * (0.55 + i / n) * t
      fxMove(
        b,
        x + Math.cos(a) * d,
        y + Math.sin(a) * d - 32 * t + 42 * t * t,
        1 - t,
        360 * t,
        t > 0 ? 1 - t * t : 0,
      )
    })
}
function policeScene(h, g) {
  const mode = h.scene,
    p = pl[h.target],
    other = pl[h.dest],
    victim = actorFx(g, p)
  const officer = constable(g),
    revenge = mode === 'revenge',
    redirect = mode === 'redirect' || mode === 'point'
  const partner = revenge ? actorFx(g, pl[h.source]) : redirect ? actorFx(g, other) : null
  const chain = cuffs(g, revenge ? 21 : 14)
  const flash = sparks(g, 16, '#92ddff')
  const paper = fxGroup(
    g,
    '<rect x="-24" y="-33" width="48" height="66" rx="3" stroke="#ebbd66" stroke-width="4" fill="#fff6d8"/><path stroke="#bd9860" stroke-width="2" d="M-16-23H16M-16 9H16M-16 16H5"/><circle cx="12" cy="20" r="7" fill="#d73448"/>',
  )
  S(
    'text',
    { 'text-anchor': 'middle', style: 'font:bold 17px var(--disp);fill:#a5283a' },
    paper,
  ).textContent = '免罪'
  const hand = fxGroup(
    g,
    '<path d="M0 0L18 -7H38" stroke="#201c34" stroke-width="13" stroke-linecap="round"/><path d="M0 0L18 -7H38" stroke="#ffd5a6" stroke-width="9" stroke-linecap="round"/><circle cx="24" cy="-5" r="8" fill="#ffd5a6"/><path d="M52-18L65-7 52 4M67-18L80-7 67 4" stroke="#ffe076" stroke-width="5" fill="none"/>',
  )
  const alert = fxText(g, '!', -97, '#ff626a', 26)
  const origin = P[p.pos],
    end = redirect ? P[other.pos] : origin
  const dx = end.x - origin.x,
    dy = end.y - origin.y,
    dir = dx < 0 ? -1 : 1
  return (t) => {
    const travel = redirect ? smooth(span(t, 0.29, 0.62)) : 0
    const leave = ['arrest', 'redirect', 'revenge'].includes(mode)
      ? smooth(span(t, redirect ? 0.78 : 0.58, 1))
      : 0
    const fade = span(leave, 0.68, 1)
    const lock = span(t, redirect ? 0.62 : 0.34, redirect ? 0.72 : 0.44)
    const run = mode === 'frame' ? smooth(span(t, 0.1, 0.8)) : h.approach ? smooth(span(t, 0.04, 0.36)) : 1
    const freed = mode === 'pardon' ? smooth(span(t, 0.44, 0.97)) : 0
    const x = travel * dx,
      y = travel * dy
    const offset = revenge ? 34 : 0
    const ox = redirect
      ? dir * (-63 + 116 * Math.sin(travel * Math.PI) - leave * 170)
      : -63 - 180 * (1 - run) - freed * 190 - offset - leave * 170
    const moving = run < 1 || freed > 0 || leave > 0 || (travel > 0 && travel < 1)
    const bob = stride(officer, t, moving ? 1 : 0)
    fxMove(officer, x + ox, y - bob, 1, moving ? -7 : 0, mode === 'point' ? 0 : 1 - Math.max(freed, fade))
    const turn = redirect ? span(t, 0.22, 0.68) : mode === 'pardon' ? span(t, 0.36, 0.48) : 0
    const facing = redirect ? dir : 1
    officer.setAttribute(
      'transform',
      officer.getAttribute('transform') +
        ' scale(' +
        facing * Math.cos((redirect ? turn * 2 : turn) * Math.PI) * Math.cos(leave * Math.PI) +
        ' 1)',
    )
    officer
      .querySelector('.a0')
      .setAttribute('transform', 'rotate(' + (moving ? Math.sin(t * 44) * 42 : -42) + ')')

    const bounce = stride(victim, t, redirect ? 0 : leave > 0 ? 1 : 0)
    fxMove(
      victim,
      redirect ? 0 : -offset * lock - leave * 170,
      -bounce,
      1,
      0,
      redirect ? 1 : 1 - fade,
    )
    if (partner) {
      const come = revenge ? smooth(span(t, 0, 0.36)) : 1
      const bob = stride(partner, t, leave > 0 || come < 1 ? 1 : 0)
      fxMove(
        partner,
        revenge ? 34 + 148 * (1 - come) - leave * 170 : dx - dir * leave * 170,
        (revenge ? 0 : dy) - bob,
        1,
        0,
        come * (1 - fade) * (redirect ? travel : 1),
      )
    }
    const arrested = ['arrest', 'redirect', 'revenge'].includes(mode)
    fxMove(
      chain,
      x - (redirect ? dir : 1) * leave * 170,
      y - 14,
      1 + 0.45 * Math.sin(lock * Math.PI),
      0,
      arrested ? lock * (1 - fade) : 0,
    )
    fxMove(paper, 29, -48 - 13 * Math.sin(t * 3), mode === 'pardon' ? smooth(span(t, 0.05, 0.32)) : 0, -10)
    fxMove(hand, dir * 10, -26, redirect ? (1 - travel) * smooth(span(t, 0, 0.14)) : 0, dir < 0 ? 180 : 0)
    fxMove(alert, -64, 0, 1, 0, mode === 'frame' ? run : 0)
    if (arrested) flash(span(t, redirect ? 0.65 : 0.4, redirect ? 0.84 : 0.62), x, y - 15)
    else if (mode === 'pardon') flash(span(t, 0.25, 0.65), 26, -56)
    return [x, y, 1 + Math.sin(travel * Math.PI) * Math.min(3, Math.hypot(dx, dy) / 220)]
  }
}
// The strip stays on the board throughout the transfer, including the final balances.
function bend(g,part,angle,y=0) {
  g.querySelector('.'+part)?.setAttribute('transform','rotate('+angle+' 0 '+y+')')
}
function visitScene(h,g){
  const guest=actorFx(g,pl[h.target])
  const cell=fxGroup(g,'<rect x="-37" y="-79" width="74" height="81" rx="9" fill="#10172c" stroke="#536289" stroke-width="5"/>')
  const inmate=h.inmate==null?null:actorFx(cell,pl[h.inmate])
  fxGroup(cell,'<path stroke="#a2adcb" stroke-width="5" stroke-linecap="round" d="M-30 -76V0M-16 -76V0M16 -76V0M30 -76V0M-36 -73H36M-36 -3H36"/>')
  const grip=inmate&&fxGroup(cell,'<g fill="'+SKIN[pl[h.inmate].look]+'" stroke="#714036"><circle cx="-16" r="5"/><circle cx="16" r="5"/></g>')
  if(!inmate)fxText(cell,'空牢房',-32)
  fxMove(cell,36,0)
  return t=>{
    const u=smooth(span(t,.12,.42)),wave=Math.sin(24*t)
    const hop=stride(guest,t,1-u)
    fxMove(guest,-98+66*u,5-hop,1,4*u)
    bend(guest,'head',wave*3,-34)
    bend(guest,'a1',u*(inmate?-125+wave*29:-76))
    if(inmate){
      fxMove(inmate,0,4)
      bend(inmate,'head',wave*3,-35)
      fxMove(grip,0,-9)
    }
  }
}
function rentScene(h,g){
  const owner=pl[h.transfer],payer=pl[h.target],visitor=pl[h.visitor]||payer
  const name=p=>p.i===my?'你':p.name
  const paid=Math.abs(h.amt), ratio=h.due/Math.max(1,payer.cash+paid-h.raised)
  const level=ratio>=.5?2:ratio>=.15?1:0
  const guest=actorFx(g,payer),host=actorFx(g,owner)
  const where=name(visitor)+' 踩到 '+name(owner)+' 的'+(h.place||L[h.zoom].name)
  const caption=fxText(g,where,-115,'#ffeec0',Math.min(13,220/where.length))
  const line=[visitor!==payer?'嫁祸给'+name(payer):'',h.reason,h.raised?'变卖筹得 '+money(h.raised):'',h.due>paid?'应付 '+money(h.due):''].filter(Boolean).join(' · ')
  const detail=fxText(g,line,-99,'#e1ebff',11)
  if(h.limit)fxText(g,h.limit,-132,'#ffdc89',12)
  const label=money(paid)
  const amount=fxText(g,label,0,level===2?'#ffb963':'#ffdf79',Math.min(25,151/label.length))
  if(h.rentSeats?.includes(my))fxText(g,'轻点跳过',25,'#cad6ed',9)
  const bill=fxGroup(g,'<path d="M-10 -6H10V6H-10Z" fill="#8eeeba" stroke="#195449" stroke-width="2"/><circle r="4" fill="#258567"/>')
  const icon=paymentMark(g,ratio)
  const coins=Array.from({length:paid?(paid>=100000?15:h.large?11:7):0},()=>fxGroup(g,'<circle r="6" fill="#ffbf30" stroke="#fff296" stroke-width="2"/><path d="M0 -3V3" stroke="#b76614" stroke-width="2"/>'))
  const update=(p,delta)=>{
    const el=p.card.querySelector('.m')
    let changed=false
    return f=>{
      if(!changed && f>0 && delta){changed=true;cashChange(p,delta)}
      el.textContent=shortCash(Math.round(p.cash-delta*(1-f)))
    }
  }
  const debit=update(payer,-paid),credit=update(owner,paid)
  return t=>{
    const give=smooth(span(t,.08,.24))*(1-smooth(span(t,.36,.54)))
    const take=smooth(span(t,.24,.41))*(1-smooth(span(t,.62,.75)))
    fxMove(guest,-72,4)
    fxMove(host,73,4,1,0,smooth(span(t,0,.10)))
    bend(guest,'a1',-64*give)
    bend(host,'a0',64*take)
    // A single small nod, with both feet planted.
    const nod=Math.sin(Math.PI*span(t,.55,.73))
    host.querySelector('.head').setAttribute('transform','translate(0 '+1.7*nod+')')
    if(icon)fxMove(icon,-107,-56,1,0,smooth(span(t,.06,.14))*(1-smooth(span(t,.77,.90))))
    // Keep the banknote anchored to the rotated wrist.
    const angle=64*give*Math.PI/180
    fxMove(bill,-62+4*Math.cos(angle)+13*Math.sin(angle),-21+13*Math.cos(angle)-4*Math.sin(angle),give*(1-span(t,.28,.35)),6)
    fxMove(amount,0,-42,1+.07*Math.sin(Math.PI*span(t,0,.16)))
    debit(smooth(span(t,.21,.38)));credit(smooth(span(t,.52,.68)))
    const dest=owner.card.querySelector('.m').getBoundingClientRect()
    const ex=cam.x+(dest.left+dest.width*.3-innerWidth/2)*cam.w/innerWidth-P[h.zoom].x
    const ey=cam.y+(dest.top+dest.height*.5-innerHeight/2)*cam.h/innerHeight-P[h.zoom].y
    const hands=pl.map(p=>p.card.querySelector('.hand').getBoundingClientRect()).filter(b=>b.width)
    coins.forEach((coin,i)=>{
      const delay=i/coins.length*.1,u=span(t,.21+delay,.40+delay),v=span(t,.48+delay,.68+delay)
      const cx=mixAt(-46+96*u,ex,v),cy=mixAt(-22+13*Math.sin(Math.PI*u),ey,v)
      const [sx,sy]=toScreen(P[h.zoom].x+cx,P[h.zoom].y+cy)
      const hide=hands.some(b=>sx>b.left-9&&sx<b.right+9&&sy>b.top-9&&sy<b.bottom+9)
      fxMove(coin,cx,cy,h.large?1:.8,360*u,u>0&&v<1&&!hide&&!(cy< -28&&Math.abs(cx)<48)?1:0)
    })
    return [0,-18,1]
  }
}
function brokeScene(h, g) {
  const p = pl[h.target],
    body = actorFx(g, p),
    soul = fxGroup(g, figure(p.look))
  S('ellipse', { cy: -79, rx: 18, ry: 5, fill: 'none', stroke: '#ffec8b', 'stroke-width': 3 }, soul)
  soul.style.filter = 'grayscale(1) brightness(1.6)'
  const streak = sparks(g, 26, '#c4edff')
  const sign = fxText(g, '破产', 42, '#ff8976', 25)
  const purse = fxGroup(
    g,
    '<path d="M-21-13H20V13H-21Z" fill="#b7583d" stroke="#f9b477" stroke-width="3"/><path d="M5-6H23V6H5Z" fill="#ffa55c"/><circle cx="11" r="3" fill="#543331"/>',
  )
  lossMark(body)
  return (t) => {
    const fall = smooth(span(t, 0.18, 0.38)),
      rise = smooth(span(t, 0.35, 0.96))
    fxMove(body, 0, 0, 1, 0, 1 - rise)
    bend(body, "head", 4 * fall, -34)
    fxMove(
      soul,
      22 * Math.sin(rise * 7),
      -145 * rise,
      0.83,
      8 * Math.sin(t * 15),
      span(t, 0.32, 0.48) * 0.77 * (1 - span(t, 0.74, 1)),
    )
    fxMove(
      purse,
      44,
      2 - 50 * (1 - fall) - 30 * Math.sin(fall * Math.PI),
      0.85,
      fall * 160,
      span(t, 0.09, 0.18) * (1 - rise),
    )
    fxMove(sign, 0, 0, 1 + 0.24 * Math.sin(Math.PI * span(t, 0.35, 0.47)), 0, span(t, 0.27, 0.36))
    streak(span(t, 0.32, 0.66), 0, -30, 96)
    return [0, -45 * rise, 1.13]
  }
}
// The board is always authoritative. Only the temporary scene draws the old building.
let restoreProperty=()=>{}
function changingLot(h,g,prev){
  const current=snapshot.lots[h.zoom]
  const old=h.before?.find(([i])=>i===h.zoom)?.[1] || prev?.lots?.[h.zoom] || current
  const pieces=lots.filter((_,i)=>snapshot.lots[i][6]===current[6])
  for(const o of pieces)o.b.style.opacity=o.n.style.opacity='0'
  restoreProperty=()=>{
    for(const o of pieces)o.b.style.opacity=o.n.style.opacity=''
    restoreProperty=()=>{}
  }
  const tag=fxGroup(g)
  fxText(tag,L[h.zoom].name,18,'#fff6e1',13)
  const caption=fxText(tag,'',35,'#ffdf79',12)
  const label=row=>row[0]<0?'待售 '+money(current[3]):(row[1]?row[1]+'级':'地皮')+' · '+(row[5]==='商业中心'?'底租':'租金')+money(row[2])
  const split=h.scene==='monster'?.42:h.scene==='coup'?.65:h.weather==='水怪'?.77:cityShows[h.weather]?.72:.51
  return u=>{
    const next=label(u<split?old:current)
    if(caption.textContent!==next)caption.textContent=next
    if(u>=1){
      restoreProperty()
      g.remove()
    }
  }
}
function floorMotion(g,prop,base,up,flatten){
  const dust=fxGroup(g)
  const puffs=Array.from({length:18},(_,i)=>S('ellipse',{
    fill:i%3?'#dfd5c2':'#fff2d8',rx:8+i%4,ry:6+i%3
  },dust))
  const height=Math.max(45,-prop.getBBox().y)
  const distance=flatten?height:Math.max(16,height+base.getBBox().y)
  const mask=S('clipPath',{id:'workMask'},g)
  S('rect',{x:-100,y:-220,width:200,height:229},mask)
  const sleeve=fxGroup(g)
  sleeve.setAttribute('clip-path','url(#workMask)')
  sleeve.append(prop,base)
  g.append(dust)
  return u=>{
    const tremor=span(u,.25,.43),drop=span(u,.41,.59)
    const k=up?smooth(drop):drop*drop
    const shift=up?0:Math.sin(10*Math.PI*tremor)*Math.sin(tremor*Math.PI)*3
    fxMove(prop,shift,up?0:k*distance,1,shift*.6,1-span(drop,.52,1))
    fxMove(base,0,up?(1-k)*Math.max(22,-base.getBBox().y*.55):0,1,0,span(drop,.35,.9))
    const t=span(u,.42,.78)
    puffs.forEach((p,i)=>{
      const a=i*Math.PI/9,r=17+55*Math.sqrt(t)
      fxMove(p,Math.cos(a)*r,Math.sin(a)*r*.24-4-t*(12+(i%4)*4),.45+t*1.45,0,
        span(t,0,.18)*(1-smooth(span(t,.24,1)))*.86)
    })
  }
}
// Step through the real lower floors, using the scene clock even after a tab resumes.
function collapseMotion(g,prop,base,original){
  const dust=fxGroup(g)
  const puffs=Array.from({length:18},(_,i)=>S('ellipse',{
    fill:i%3?'#d6b995':'#fff1da',rx:6+i%4,ry:5+i%3
  },dust))
  let visible=original.level
  return u=>{
    const duration=.09+.042*original.level
    const progress=span(u,.4,.4+duration)*original.level
    const left=original.level-Math.floor(progress)
    if(left!==visible){
      visible=left
      prop.replaceChildren()
      if(left)building(prop,{...original,level:left})
    }
    const step=progress%1
    const shake=Math.sin(progress*11)*Math.sin(step*Math.PI)
    prop.setAttribute('transform','translate('+shake*3+' 0) scale(1 '+(1-.28*step*step)+')')
    base.setAttribute('opacity',left?0:1)
    const t=span(u,.4,.51+duration)
    puffs.forEach((node,i)=>{
      const a=i*Math.PI/9,r=15+47*Math.sqrt(t)
      fxMove(node,Math.cos(a)*r,Math.sin(a)*r*.19-6-t*(10+5*(i%4)),
        .35+1.2*t,0,span(t,0,.14)*(1-smooth(span(t,.46,1)))*.83)
    })
  }
}
function propertyScene(h, g, prev) {
  const t = L[h.zoom],
    old = h.before?.find(([i])=>i===h.zoom)?.[1]||prev?.lots?.[h.zoom],
    burst = sparks(g, 32, '#ffe19b')
  const prop = fxGroup(g)
  const original = {
    ...t,
    owner: old?.[0] ?? h.owner ?? h.source,
    level: old?.[1] ?? h.floors ?? t.level,
    building: old?.[5],
    rubble: !!old?.[8],
  }
  if (original.owner >= 0) building(prop, original)
  const base = fxGroup(g)
  if (t.owner >= 0) building(base, t)
  else if(t.rubble)groundLot(base,t,null,flag)
  if(cityShows[h.weather])return cityShows[h.weather](h,g,prop,base)
  const motion=h.scene==='monster'?collapseMotion(g,prop,base,original):h.scene!=='coup'&&floorMotion(g,prop,base,h.scene==='build',!t.level)
  if(h.weather)return weatherEffect(g,h,motion,prop)
  if(h.scene==='build'||h.scene==='demolish')return motion
  if (h.scene === 'sell') {
    const rub = fxText(g, '+' + money(h.refund), -87, '#97ffc4', 19)
    const who = actorFx(g, pl[h.target])
    lossMark(who)
    return (u) => {
      fxMove(who, -64, 16, 0.83)
      motion(u)
      fxMove(rub, 0, -33 * u)
      burst(u, 0, -20)
    }
  }
  if (h.scene === 'coup') {
    const oldOwner = actorFx(g, pl[h.source]),
      buyer = actorFx(g, pl[h.target])
    const deed = fxGroup(
      g,
      '<rect x="-31" y="-21" width="62" height="42" rx="5" fill="#ffedc2" stroke="#fda644" stroke-width="3"/><path d="M-21 11H20" stroke="#a66530" stroke-width="2"/>',
    )
    S(
      'text',
      { y: 4, 'text-anchor': 'middle', style: 'font:800 15px var(--disp);fill:#b53d30' },
      deed,
    ).textContent = '地契'
    const seal = fxText(g, '过户', -24, '#ffe685', 20)
    return (u) => {
      const swap = smooth(span(u, 0.16, 0.63)),
        stamp = span(u, 0.58, 0.79)
      fxMove(oldOwner, -75, 12, 0.84)
      fxMove(buyer, 75, 12, 0.91)
      fxMove(prop, 0, 0, 1, 0, 1 - stamp)
      fxMove(base, 0, 0, 1 + 0.28 * Math.sin(stamp * Math.PI), 0, stamp)
      fxMove(deed, -75 + 150 * swap, -98 - 32 * Math.sin(swap * Math.PI), 1, 15 - 30 * swap, 1 - stamp)
      fxMove(seal, 0, 0, 2 - stamp, -12, stamp)
      burst(span(u, 0.55, 0.94), 0, -42, 90)
    }
  }
  const beast = fxGroup(
    g,
    `<path fill="#873883" stroke="#471553" stroke-width="4" d="M-27-58L-54-88-51-54-72-60-48-15Q-100 3-118-36Q-114 15-32 4L22 1Z"/>
 <path fill="#d45ab3" stroke="#512358" stroke-width="4" d="M-41-56Q-43-98-18-102L-20-126-1-108Q23-110 30-88L56-75V-56H19L35-24 38 0H8L0-19-10 0H-42Z"/>
 <path d="M-32 -48L-56-20M12-44L45-29" stroke="#fa95d8" stroke-width="19" stroke-linecap="round"/>
 <path d="M-16-88L18-94Q15-63-16-88" fill="#fff497"/><circle cx="7" cy="-86" r="5"/>
 <path d="M13-69H52L46-55 39-68 30-55 25-67 19-60Z" fill="white"/><path d="M-32-6L-24-15-20-6M15-6L23-15 30-6" fill="#fff0cf"/>`,
  )
  return (u) => {
    const hit = span(u, 0.39, 0.54),
      jump = smooth(span(u, 0.11, 0.4)),
      exit = span(u, 0.43, 0.68)
    motion(u)
    fxMove(
      beast,
      -145 + 110 * jump - 123 * exit,
      4 - 53 * Math.sin(Math.PI * jump) - 54 * Math.sin(Math.PI * exit),
      0.76,
      -10 + 15 * jump,
      jump * 3 * (1 - exit),
    )
    burst(span(u, 0.4, 0.69), 0, -23, 92)
    return [Math.sin(135 * u) * 4 * (1 - hit) * jump, 0, 1.08]
  }
}
function playScene(h, prev) {
  const origin = P[h.zoom],
    layer = fxGroup($('scene'))
  fxMove(layer, origin.x, origin.y)
  const render =
    h.scene === 'visit' ? visitScene(h,layer) : h.scene === 'rent'
      ? rentScene(h, layer, prev)
      : h.scene === 'broke'
        ? brokeScene(h, layer)
        : ['sell','coup','monster','demolish','build'].includes(h.scene)
          ? propertyScene(h, layer, prev)
          : policeScene(h, layer)
  const property=['sell','coup','monster','demolish','build'].includes(h.scene)
  const change=property&&changingLot(h,layer,prev)
  const short=!h.weather&&h.scene==='demolish'&&!h.brief&&my!==turn&&my!==h.owner
  const start = { ...cam }
  function frame() {
    if (snapshot?.phase !== h) return
    const u = clamp((Date.now() + offset - h.start) / (h.end - h.start), 0, 1)
    if(property)change(u)
    const [x, y, z] = render(u) || [0, 0, 1]
    const top = phone ? $('tl').getBoundingClientRect().bottom : 0
    const bottom = property ? $('dock').getBoundingClientRect().top : innerHeight
    const room = Math.max(112, bottom - top)
    const k = Math.min(innerWidth / 255, innerHeight / 335, 3.1, room / 165) / z
    const a = smooth(span(u, 0, h.scene === 'sell' ? 0.24 : h.scene === 'rent' ? 0.08 : 0.15))
    Object.assign(aim, { x: origin.x + x, y: origin.y + y - 34 + (h.scene === 'rent' ? (innerHeight - top - bottom) / (2 * k) : 0), w: innerWidth / k, h: innerHeight / k })
    for (const key in cam) cam[key] = mixAt(start[key], aim[key], a)
    if(property){
      const show=cityShows[h.weather]
      const zoom=show?Math.min(k*z,room/196,innerWidth/235)/z:Math.min(k,room/196,innerWidth/235)
      const enter=smooth(span(u,short?.125:0,show?.13:.24))
      const leave=smooth(span(u,short?.74:.82,short?.875:1))
      const weight=show?enter:enter*(1-leave)
      const focus={x:origin.x+x,y:origin.y-39+(innerHeight-top-bottom)/(2*zoom),w:innerWidth/zoom,h:innerHeight/zoom}
      if(h.weather==='红色激光')laserView(focus,origin,u,top,bottom)
      for(const key in cam)cam[key]=aim[key]=mixAt(start[key],focus[key],weight)
    }
    view()
    if (h.scene === 'wait' && u > 0.02) return
    if (u < 1) animationId = requestAnimationFrame(frame)
  }
  frame()
}
// Local silhouettes share a 72-unit isometric footprint. Build once per district.
function landmark(name) {
  const ivory='#fff1cd',stone='#ceb599',ink='#303759',glow='#ffcb62',red='#ee5366',mint='#50cbad',glass='#77c5ea',blue='#4278af',snow='#eef6ff',purple='#9279bb'
  let svg=''
  const path=(d,c=ivory)=>svg+='<path d="'+d+'" fill="'+c+'"/>'
  const line=(d,c=ivory,w=2)=>svg+='<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'
  const oval=(x,y,r,h,c)=>svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'"/>'
  const rect=(x,y,w,h,c)=>path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z',c)
  const at=(x,y,k,draw)=>{svg+='<g transform="translate('+x+' '+y+') scale('+k+')">';draw();svg+='</g>'}
  const tower=(x,w,h,c=glass,b=blue)=>{
    rect(x-w,-h,2*w,h,c)
    path('M'+(x+w)+' '+(-h)+'l5 -4v'+h+'l-5 4z',b)
    path('M'+(x-w)+' '+(-h)+'l5 -4h'+(w*2)+'l-5 4z',snow)
    for(let i=6;i<h;i+=8)rect(x-w+2,-i,2*w-4,3,b)
  }
  const spire=(x,y,c)=>path('M'+x+' '+y+'l-9 19h18z',c)
  const clock=(x,y)=>{oval(x,y,8,8,ink);oval(x,y,6.5,6.5,ivory);line('M'+x+' '+(y-5)+'v5l4 2',ink)}
  const pearl=()=>{line('M-15 0L0 -36 15 0M-4 -4V-63M4 -4V-63',snow,4);line('M0 -1V-91',red,3)
    for(const [y,r] of [[-27,14],[-61,10],[-76,4]]){oval(0,y,r,r,'#ad3564');oval(-1,y-2,r*.89,r*.8,red);oval(-r*.4,y-r*.45,r*.24,r*.17,snow)}}
  const roof=(y,w,c)=>at(0,y,1,()=>{path('M-'+w+' 0Q-9 -1 0 -15Q9 -1 '+w+' 0L'+(w-6)+' 5H-'+(w-6)+'Z',c);line('M-'+w+' -3Q0 6 '+w+' -3',glow,2.5)})
  const hall=(c,n)=>{for(let i=0;i<n;i++)at(0,-17*i,1-i*.14,()=>{rect(-21,-16,42,17,red);rect(-14,-13,28,13,ink);line('M-5 0V-13M5 0V-13',glow,3);roof(-17,32,c)})}
  const arch=(x,y,w,h)=>at(x,y,1,()=>path('M-'+w+' 0v-'+h+'a'+w+' '+w+' 0 0 1 '+(2*w)+' 0V0Z',ink))
  const trees=()=>{for(const [x,y] of [[-23,-20],[-11,-28],[22,-19]]){rect(x-2,y,4,16,stone);oval(x,y,9,13,'#278676');oval(x-2,y-4,7,9,mint)}}
  const water=()=>{oval(0,-5,34,9,blue);line('M-27 -6h14m5 5h13m3 -6h19',glass,2)}
  const quay=()=>{water();rect(-30,-13,58,6,stone);rect(-26,-11,4,10,ink);rect(21,-11,4,10,ink)}
  const ship=()=>{rect(-5,-45,10,21,red);rect(-5,-46,10,5,ink);rect(-16,-34,32,14,snow);rect(-22,-26,44,10,ivory);line('M-12 -30H12M-20 -22H18',blue,4);path('M-32 -18H33L21 -5H-22Z',red);rect(-29,-18,57,4,ink)}
  switch(name){
    case '曼谷':
      for(const [x,k] of [[-21,.45],[21,.45],[0,1]])at(x,0,k,()=>{path('M-21 0L-12 -29 -7 -55 0 -85 7 -55 12 -29 21 0Z');for(let i=1;i<7;i++){const w=22-i*2.6;rect(-w,-10*i,2*w,5,i%2?glow:stone)}arch(0,0,5,12)})
      break
    case '吉隆坡':
      for(const x of [-16,16])at(x,0,1,()=>{line('M0 0V-86',snow);for(let i=0;i<12;i++){const w=12-Math.max(0,i-5)*1.45;rect(-w,-6*(i+1),w*2,6,glass);rect(-w-1,-6*(i+1),w*2+2,2,snow)}})
      line('M-9 -36L0 -27 9 -36',snow);rect(-10,-39,20,5,ivory);break
    case '首尔':tower(0,26,8,stone,ink);at(0,-8,1,()=>hall('#31766e',2));break
    case '台北':
      line('M0 -54V-90',snow,3);tower(0,9,18,mint,blue)
      for(let i=0;i<8;i++)at(0,-14-8*i,1,()=>{path('M-12 -9H12L9 0H-9Z','#218e8a');path('M-12 -9H0V0H-9Z',mint);rect(-13,-10,26,2,snow);path('M-13 -8L-9 0H-14ZM13 -8L9 0H14Z',ink)})
      break
    case '新加坡':
      water();path('M-23 -8Q1 -15 -11 -36L-24 -50 -14 -63 3 -68 19 -57 21 -37 13 -41Q9 -22 27 -7L17 -11Q8 1 -23 -8',snow)
      path('M-13 -60L-23 -48 -11 -46 -16 -40 -3 -41 4 -56',ivory);oval(-10,-55,2,2,ink);line('M-15 -46Q-34 -48 -34 -13',glass,4);line('M12 -60L7 -45 14 -50M-3 -31l6 5 6 -5M-4 -22l7 5 7 -5',blue,3);break
    case '东京':case '巴黎':{
      const c=name==='东京'?red:glow
      line('M-26 0Q-6 -23 0 -76Q6 -23 26 0M-20 -7Q0 -27 20 -7',c,6)
      line('M-14 -20L8 -38H-8L14 -20M0 -73V-87',c,3)
      rect(-21,-24,42,6,ink);rect(-21,-24,42,3,c)
      rect(-13,-46,26,7,name==='东京'?snow:c)
      if(name==='东京')line('M-11 -32H11M-5 -60H5M0 -79V-72',snow,5)
      break}
    case '香港':
      path('M-20 0V-69L22 -28V0Z',blue);path('M-11 -59V-78L10 -57V-38Z',glass)
      line('M-20 0V-69L22 -28V0M-11 -60V-88M-5 -72V-86M-20 -29L10 -57V0M-20 -29L10 0M-18 0L10 -28',snow,2.5);break
    case '上海':pearl();break
    case '北京':oval(0,-4,33,8,snow);for(let i=0;i<3;i++)at(0,-8-i*14,1-i*.18,()=>{rect(-21,-12,42,14,red);line('M-12 1V-11M0 1V-11M12 1V-11',glow,3);roof(-13,34,blue)});oval(0,-57,3,5,glow);break
    case '悉尼':water();path('M-33 -10H32L25 -4H-28',stone);path('M-26 -11Q-26 -37 -34 -46Q-13 -46 -5 -12M-11 -11Q-15 -46 -26 -59Q4 -55 11 -11M7 -11Q8 -39 31 -39Q22 -23 24 -11',snow);path('M-26 -11L-33 -45 -16 -11M-8 -11L-24 -56 2 -11M8 -11L30 -38 17 -11',glass);break
    case '莫斯科':
      for(const [x,h,c] of [[0,60,glow],[-21,34,mint],[21,37,red],[0,24,blue]])at(x,0,1,()=>{rect(-8,-h,16,h,red);rect(-3,-h,6,h,ivory);at(0,-h,1,()=>{path('M-7 0Q-19 -11 0 -23Q19 -11 7 0Z',c);line('M-6 -3L4 -17M0 -1L8 -11M0 -22V-29',ivory,2.5)})});break
    case '柏林':for(let i=-25;i<=25;i+=10)rect(i-3,-31,6,31,ivory)
      rect(-32,-43,64,13,stone);rect(-34,-43,68,4,ivory);for(let i=-12;i<=12;i+=8){rect(i-2,-52,5,9,mint);oval(i-1,-53,3,4,mint)}line('M0 -50V-65M-6 -60H6',glow);break
    case '罗马':path('M-32 -40Q-21 -54 0 -51L13 -31 32 -29V-6Q0 6 -32 -6Z',stone);for(let i=0;i<3;i++)for(let j=-25;j<30;j+=10){if(i===2&&j>0)continue;arch(j,-5-i*14-Math.abs(j)*.13,3.5,6)}break
    case '马德里':rect(-33,-31,66,31,stone);rect(-35,-34,70,5,ivory);rect(-12,-43,24,12,ivory);spire(0,-53,stone);for(let i=-2;i<=2;i++){arch(i*13,0,4.5,Math.abs(i)<2?17:10);oval(i*13,-36,3,4,glow)}break
    case '伦敦':tower(0,10,58,stone,ink);rect(-13,-63,26,23,glow);clock(0,-52);spire(0,-84,mint);rect(-14,-66,28,4,ivory);break
    case '阿姆斯特丹':for(let i=-1;i<=1;i++)at(i*21,0,1,()=>{const h=i===0?48:35+i*5;tower(0,9,h,[red,stone,mint][i+1],ink);rect(-7,-h-8,14,8,ivory);rect(-4,-h-13,8,6,ivory)});break
    case '纽约':tower(0,17,39,glass,blue);tower(0,11,60,glass,blue);tower(0,6,74,snow,blue);line('M0 -77V-93',snow,3);break
    case '洛杉矶':path('M-35 0Q-9 -47 35 -18V0Z','#378575');svg+='<text y="-13" text-anchor="middle" fill="white" font-family="Arial" font-size="10" font-weight="900">HOLLYWOOD</text>';line('M-21 -21L-25 -53',stone,3);path('M-25 -53Q-33 -65 -36 -50L-27 -52 -33 -40 -24 -50 -14 -43 -20 -53 -8 -54Q-13 -63 -25 -53',mint);break
    case '迪拜':path('M-18 0V-15H-12V-37H-6V-58H-2V-76H3V-48H7V-26H14V0Z',glass);line('M0 -2V-94M-9 -2V-36M6 -2V-47',snow,2);break
    case '硅谷':for(const y of [-12,-15,-19,-24]){oval(0,y,34,15,y===-24?snow:blue);oval(0,y,23,8,y===-24?mint:ink)}break
    case '苏黎世':for(const x of [-14,14]){tower(x,7,44,stone,ink);oval(x,-49,8,10,blue);line('M'+x+' -55v-10',glow)}rect(-9,-30,18,30,ivory);arch(0,0,5,12);break
    case '人民广场':rect(-6,-45,36,35,glass);path('M-8 -55Q13 -44 34 -55L30 -42H-4Z',snow);rect(-29,-23,46,22,stone);oval(-6,-24,23,8,ivory);oval(-6,-27,19,6,stone);line('M-21 -26v-12h7v9M2 -29v-9h7v12',ivory,4);arch(-6,0,7,10);break
    case '十六铺':quay();ship();break
    case '豫园':water();at(3,-15,.82,()=>hall(ink,2));line('M-31 -4L-17 -11 -5 -4 8 -11 19 -5 32 -11',ivory,4);break
    case '中心公园':oval(0,-8,33,14,mint);trees();oval(2,-6,19,7,blue);line('M-8 -6h10m3 3h8',glass);break
    case '八佰伴':for(let i=0;i<5;i++)at(0,-i*9,1,()=>{path('M-27 -15Q0 -3 27 -15V-5Q0 7 -27 -5Z',i===4?red:ivory);line('M-27 -11Q0 1 27 -11',i===4?glow:blue,4)});break
    case '世纪大道':oval(0,-3,29,6,stone);line('M-16 -5L0 -36 16 -5',ivory,5);svg+='<ellipse cy="-35" rx="31" ry="15" transform="rotate(-38 0 -35)" fill="none" stroke="'+glow+'" stroke-width="5"/>';line('M14 -7L-16 -67',snow,4);break
    case '四川路':tower(0,25,24,stone,ink);tower(-5,9,53,stone,ink);clock(-5,-44);oval(-5,-59,10,9,mint);rect(-17,-55,24,3,ivory);break
    case '外滩':tower(-15,14,27,stone,ink);tower(11,13,49,ivory,stone);rect(1,-67,21,21,stone);clock(11,-57);rect(-2,-69,26,4,ivory);break
    case '南京路':tower(-6,17,47,stone,ink);spire(-5,-68,mint);tower(16,9,25,red,ink);line('M-25 -38V-6M10 -46V-14',red,6);line('M-25 -34V-8M10 -42V-17',glow,2);break
    case '陆家嘴':tower(19,7,67,glass,blue);tower(-21,7,41,blue,ink);at(-3,0,.91,pearl);break
    case '老西门':tower(0,25,32,'#ad5e51',ink);rect(-12,-29,24,29,ivory);rect(-8,-24,16,24,ink);line('M0 0V-23',stone);path('M-18 -29L0 -45 18 -29Z',stone);line('M-19 -28L0 -44 19 -28',ivory,4);break
    case '东昌路':quay();rect(-26,-31,52,18,glass);path('M-31 -31Q-8 -51 30 -31Z',snow);line('M-20 -24H21',blue,6);at(10,2,.48,ship);break
    case '昌邑路':water();for(const x of [-17,17]){line('M'+x+' -51L'+(x-19)+' -15M'+x+' -51L'+(x+19)+' -15',ivory);rect(x-3,-55,6,50,red)}rect(-34,-18,68,6,red);break
  }
  return svg
}

// Buildable lots have no skyline until a floor is purchased.
function groundLot(g,t,color,flag){
  const b=S('g',{'data-ground':t.i},g)
  if(t.rubble){
    const debris=S('g',{'data-rubble':'',transform:'translate(0 -9)'},b)
    S('path',{d:'M-44 5L-17 -9 0 -14 33 -5 43 4 20 9 -19 9Z',fill:'#1c162a',opacity:.29},debris)
    S('path',{d:'M-45 4L-27 1 -21 -4 -7 -2 1 1 16 -4 28 -2 39 -4M-26 1L-15 7 -7 7M1 1L10 5 9 10M16 -4L15 -10',fill:'none',stroke:'#241e31','stroke-width':2.4,'stroke-linejoin':'round'},debris)
    for(const [x,y,a,c] of [[-30,-3,15,'#eb8557'],[-17,3,-15,'#dda37d'],[-8,-7,12,'#ffe1a6'],[20,3,20,'#f27d51'],[29,-5,-16,'#ffd098']]){
      const brick=S('g',{transform:'translate('+x+' '+y+') rotate('+a+')'},debris)
      S('path',{d:'M-5 -2H5V2L2 4H-6Z',fill:'#743e39',stroke:'#473143','stroke-width':1.2},brick)
      S('path',{d:'M-5 -2L-2 -4H6L3 0H-6Z',fill:c},brick)
    }
  }else if(color){
    S('path',{d:'M-27 -9L0 -21 27 -9 0 1Z',fill:color,opacity:.56},b)
  }
  if(t.owner>=0)flag(b,-10,t.owner)
  return b
}
// Uses the existing landmark(name) for fast city crowns. Coordinates are local to the tile.
function drawCityMark(group,name){
  for(const key of M.art){
    const art=globalThis[key]
    if(typeof art?.[name]==='function'){art[name](group,name);break}
    const markup=art?.render?.(name)||art?.markup?.(name)
    if(markup){group.innerHTML=markup;break}
  }
  group.setAttribute('data-landmark',name)
  group.querySelectorAll('animate,animateTransform,animateMotion,set').forEach(n=>n.remove())
}
const cityStyles=[3,4,8,12,13,14,19,20,21,22,29,30,31,32,33,36,39,40,41,43,44,45,46,48,49,52,53,54,57,61,62,63,65,66,67,69,70,71,72,73,74,75,78,79,81,82]
function drawDistrict(g,t,mode,color,flag){
  if(MODES[mode]?.frontage && (t.type==="prop"||t.type==="big"))return townHouse(g,t,color,flag)
  if(!t.level && (t.type==='prop'||t.type==='big'))return groundLot(g,t,color,flag)
  const n=t.level, fast=mode==='fast'
  const key=MODES[mode]?.art||t.type==='airport'||t.name.includes('机场')?null:fast?({1:'bkk',27:'par',11:'tyo'})[t.i]:({6:'bank',7:'clock',35:'tea',77:'pearl',55:'mall',56:'annex'})[t.i]
  const air=fast&&(t.type==='airport'||t.name.includes('机场'))
  const serviceLot=fast&&(air||t.type==='rail'||t.type==='util')
  const H=serviceLot?57:(fast?[15,30,47,66,92]:[15,30,43,57,72,92])[n], top=H===92||serviceLot
  const I='#fff0ca',S='#ccab91',D='#23294a',B='#4873ac',A='#83dafa',R='#fa5161',G='#ffbf49',M='#43d4ae',T='#147575',W='#f6faff',P='#ff79ae',L=top?G:D
  let svg=''
  const p=(d,c=I)=>svg+='<path fill="'+c+'" d="'+d+'"/>'
  const r=(x,y,w,h,c)=>p('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',c)
  const l=(d,c=I,w=2)=>svg+='<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>'
  const o=(x,y,a,b,c)=>svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'"/>'
  const blink=(x,y,c=G)=>{if(top)svg+='<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+c+'"><animate attributeName="opacity" values="1;.2;1" dur="2.6s" repeatCount="indefinite"/></circle>'}
  const arch=(x,y,w,h,c)=>p('M'+(x-w)+' '+y+'v'+(w-h)+'a'+w+' '+w+' 0 0 1 '+w*2+' 0V'+y+'Z',c)
  function windows(x,y,count,dx,w,h,c){for(let i=0;i<count;i++)r(x+i*dx,y,w,h,c)}
  function eaves(y,w,c){
    p('M-'+w+' '+y+'q'+w+' 5 '+w+' -13q'+w+' 18 '+w+' 13l-6 8H-'+(w-6)+'Z',c)
    l('M-'+w+' '+y+'q'+w+' 12 '+w*2+' 0',G,2.5)
  }
  function lamp(x,y){r(x-1,y,2,-y,S);o(x,y,4,4,G);o(x,y,2,2,I)}
  function river(){o(0,-4,27,5,B);l('M-20 -4h10m6 2h11m4 -3h9',A)}
  function bulb(y,a){o(0,y,a,a,'#ab3264');o(-1,y-2,a*.88,a*.8,R);o(-a*.38,y-a*.48,a*.26,a*.17,W)}
  const i=MODES[mode]?.art?cityStyles[t.i%cityStyles.length]:t.i,big=t.type==='big',hotel=t.building==='大饭店'
  const both=f=>{f(-1);f(1)}
  function row(y,w,c,h=4){r(-w,y,2*w,h,c)}
  function ring(x,y,a,c,w=3){svg+='<circle cx="'+x+'" cy="'+y+'" r="'+a+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'}
  function dial(x,y){
    o(x,y,9,9,D);o(x,y,7,7,I)
    l('M'+x+' '+y+'l4 2',D)
    svg+='<path d="M'+x+' '+y+'v-6" stroke="'+D+'" stroke-width="2"><animateTransform attributeName="transform" type="rotate" from="0 '+x+' '+y+'" to="360 '+x+' '+y+'" dur="30s" repeatCount="indefinite"/></path>'
  }
  function tree(x,y,c=M){r(x-2,y,4,-y,S);o(x,y,8,11,T);o(x-2,y-3,6,7,c)}
  function airport(){
    r(-22,-21,44,21,B);windows(-18,-16,5,8,5,12,A)
    p('M-29 -19Q-6 -40 27 -25L22 -19Z',W)
    r(11,-46,7,24,I);p('M6 -48H24L20 -39H10Z',A);r(14,-55,2,8,R)
    p('M-30 -39L-17 -40L-24 -50H-18L-7 -42L2 -43Q9 -41 3 -38L-7 -36L-16 -27H-21L-17 -35L-27 -34Z',W)
    blink(15,-54,R)
  }
  function service(){
    if(air)return airport()
    if(i===12){
      l('M-18 0L0 -57L18 0M-14 -13L8 -32H-8L14 -13ZM-19 -39H19M-24 -26H24',A,4)
      p('M4 -47L-13 -19H-2L-7 -2L14 -28H3Z',G);blink(-21,-27,W)
    }else if(i===28){
      l('M-15 0L-10 -33H10L15 0M-12 -5L12 -23M12 -5L-12 -23',I,3)
      row(-44,18,B,22);o(0,-24,18,5,B);row(-40,18,A,9)
      p('M-22 -43L0 -57L22 -43Z',R);windows(-15,-29,6,5,2,3,W)
      l('M16 -24h9v10',I,3);blink(25,-9,A)
    }else{
      row(-4,30,S)
      if(i===5){
        arch(0,-7,21,46,B);row(-38,21,G);windows(-16,-32,3,12,8,11,I)
        row(-17,21,G);both(d=>o(d*13,-10,4,4,G));blink(-13,-10,W)
      }else if(i===15){
        p('M11 -5L21 -48L31 -5Z',M);r(-24,-35,37,29,T);r(-27,-39,26,5,G)
        r(-19,-31,13,12,I);r(2,-42,7,12,D);o(6,-47,5,4,W);o(14,-54,7,4,A)
        r(-25,-15,44,7,R);blink(11,-22)
      }else if(i===25){
        r(-26,-45,31,17,R);windows(-23,-42,5,6,3,12,G);r(-26,-27,40,19,G)
        r(4,-34,18,27,D);r(8,-30,12,11,A);r(24,-48,3,46,I);ring(25,-45,4,W);blink(25,-45,R)
      }else{
        p('M-29 -41H-7Q12 -41 29 -14L24 -7H-29Z',W)
        p('M-29 -35H-6Q4 -35 13 -23H-29Z',B);r(-29,-16,48,4,A);blink(19,-16,G)
      }
      both(d=>o(d*14,-5,4,4,D))
    }
  }
  // One palette, street prop, shop profile, facade and roof per deed.
  const palette=[R,G,M,A,B,I,T,P,S,'#bb5d49','#a68fea',W]
  const spec=fast?{
    3:'216 palm grill slats step',6:'096 jar tent timber tile',8:'267 scooter drink arc flat',
    9:'721 wave toast tile arch',13:'023 cab wok neon flat',14:'958 laundry pan gate peak',
    16:'048 stone skew gate tile',18:'314 gull fish rail flat',19:'035 pine urn timber peak',
    21:'149 stop dog dorm peak',23:'917 jet cone slats flat',24:'051 bench fry rail peak',
    26:'904 post book dorm step',29:'026 bike bloom narrow step',31:'943 taxi bun stair flat',
    32:'726 board wrap porch peak',34:'815 sail date wind step',37:'432 plug garage glass flat',
    39:'475 swan choc slats peak'
  }:{
    3:'865 case bell gate step',4:'586 bollard bloom arc flat',8:'854 cleat card arc tile',
    12:'519 sign book arc peak',13:'817 hat hat round arch',14:'075 bag sweet neon flat',
    19:'345 flock ticket glass wing',20:'851 bronze craft gate flat',21:'432 grid model grid flat',
    22:'271 bed cone porch peak',29:'435 rope ticket rail wing',30:'918 crate fruit timber flat',
    31:'034 buoy hull ship flat',32:'504 drum paper tile tile',33:'041 lantern lamp timber tile',
    36:'562 rock sweet gate tile',39:'985 basket pan stair peak',40:'965 books book gate arch',
    41:'859 well tea timber peak',43:'324 lily boat porch tile',44:'623 stump plant glass arch',
    45:'275 box bloom slats wing',46:'236 egret coffee round wing',48:'692 kite mill timber flat',
    49:'861 cone picnic porch peak',52:'730 hanger dress glass flat',53:'103 menu wok round flat',
    54:'407 stub corn neon step',57:'185 ticks guide stair flat',61:'342 tree coffee glass wing',
    62:'434 rack paper grid arch',63:'321 lawn model glass arch',65:'043 life ticket ship arch',
    66:'984 pole repair stair step',67:'263 reed drink rail wing',69:'625 mail stamp gate flat',
    70:'856 fence bloom round peak',71:'795 cloth sew slats arch',72:'987 line bun stair peak',
    73:'269 plane fruit slats peak',74:'854 seat repair tile step',75:'349 shed bread round arch',
    78:'435 vane guide wind wing',79:'184 steps bell grid step',81:'342 pool door round flat',
    82:'423 art craft glass step'
  }
  function street(id,c,a){
    switch(id){
      case 'palm':l('M-4 0L0 -13M-14 -7Q-10 -19 0 -13Q10 -20 15 -9M-5 -4L0 -13L7 -5',M,3);break
      case 'jar':for(const x of [-9,6]){o(x,-6,7,7,S);r(x-6,-14,12,4,R)}break
      case 'scooter':case 'bike':case 'rack':
        both(d=>ring(d*12,-4,5,I,2));l('M-12 -4L-5 -13L3 -4H-12M3 -4L9 -13H-3M12 -4L8 -17H15',c,3)
        if(id==='scooter')r(-14,-13,15,9,P)
        if(id==='rack')row(-3,21,B)
        break
      case 'wave':river();l('M-19 -12q5 -6 10 0t10 0t10 0',W,3);break
      case 'cab':case 'taxi':row(-10,20,c===R?R:G,8);p('M-13 -10L-7 -17H8L14 -10Z',A);both(d=>o(12*d,-2,4,4,D));if(id==='cab')row(-18,8,W,3);break
      case 'laundry':case 'line':l('M-19 0V-16H19V0',I);windows(-14,-15,3,10,8,10,a);r(-4,-15,8,7,c);break
      case 'stone':case 'bollard':case 'pole':case 'drum':
        both(d=>{r(12*d-5,-12,10,12,c);o(12*d,-12,6,id==='drum'?6:3,a)});l('M-7 -8Q0 0 7 -8',I);break
      case 'gull':case 'flock':case 'egret':case 'swan':
        o(0,-2,19,3,id==='flock'?S:B);l('M-16 -12Q-10 -18 -4 -10Q2 -19 10 -15',W,3)
        if(id==='flock')l('M6 -8l6 4 7 -5',I,3)
        if(id==='swan'||id==='egret'){o(5,-6,9,4,W);l('M11 -7q-5 -13 6 -9',I,3);if(id==='egret')r(15,-16,7,2,G)}break
      case 'pine':case 'cone':p('M-16 0L-7 -18L2 0ZM-1 0L9 -13L17 0Z',c===R?M:T);l('M-11 -10L-7 -16L-4 -10',a,3);break
      case 'stop':case 'sign':case 'menu':case 'vane':r(-2,-15,4,15,I);p('M-13 -17H10L16 -12L10 -7H-13Z',c);r(-9,-14,14,3,a);if(id==='menu')l('M-9 0L0 -13L10 0',G);break
      case 'jet':case 'pool':case 'lily':river();if(id==='jet')l('M-8 -9Q0 -23 0 -4Q2 -20 10 -11',A,3);else o(0,-9,id==='pool'?12:6,5,a);break
      case 'bench':case 'seat':case 'board':
        row(-8,19,c,5);both(d=>r(12*d-2,-6,4,7,S));if(id==='board')l('M-23 -13l5 6h36l5 -6',M,3);else{row(-15,18,a,4);windows(-16,-13,4,10,3,7,c)}break
      case 'post':case 'mail':case 'plug':case 'lantern':case 'buoy':case 'hat':
        arch(0,0,id==='hat'?13:8,17,c);row(-12,6,I,3);row(-4,id==='hat'?19:10,a)
        if(id==='plug')l('M6 -12q15 2 7 10',M,3)
        if(id==='buoy')river()
        if(id==='lantern')ring(0,-9,7,G)
        break
      case 'sail':case 'kite':case 'art':p('M-16 -5L0 -18L14 -5Z',c);p('M0 -18V0L12 -6Z',a);l('M-18 -3H17',I,3);if(id==='sail')river();break
      case 'rope':case 'life':case 'cleat':case 'ticks':ring(0,-8,7,c,5);l('M-18 -4H-6M6 -4H18',a,4);if(id==='life')row(-10,11,W,3);break
      case 'reed':river();l('M-9 -4l-6 -10M-7 -4v-14M-5 -4l5 -11M9 -5l2 -9',M,3);break
      case 'plane':tree(-7,-8);tree(7,-6,G);break
      case 'tree':case 'stump':tree(-6,-8,a);r(5,-9,10,9,S);o(10,-10,6,4,c);break
      case 'grid':case 'steps':case 'lawn':case 'shed':case 'rock':case 'bronze':
        row(-4,19,c);row(-10,14,a,5);row(-16,9,c,5);windows(-7,-13,3,6,2,10,id==='lawn'?T:I);break
      case 'fence':windows(-21,-16,6,8,3,16,I);row(-13,24,T,3);row(-5,24,S,3);break
      case 'box':row(-7,19,S,7);for(let x of [-12,0,12]){r(x,-14,2,10,T);o(x,-13,5,4,x?G:P)}break
      case 'hanger':l('M-3 -15q7 -6 4 4L17 -2H-17L1 -11',P,3);break
      default:
        row(-12,15,c,12);row(-11,16,a,3)
        if(['bag','case','basket','well'].includes(id))l('M-7 -12V-17H7V-12',I,3)
        if(['crate','books','cloth','stub'].includes(id))l('M-14 -1L14 -12M-14 -12L14 -1',I)
        if(['bed'].includes(id))for(let x of [-10,0,10])o(x,-13,4,5,x?P:G)
    }
  }
  function shop(kind,c,a,b){
    if(kind==='model'){row(-12,21,c,12);row(-14,23,I);r(-15,-23,7,10,a);r(-5,-31,8,18,b);r(6,-26,9,13,G);return}
    if(kind==='guide'){r(-15,-20,30,20,c);r(-11,-16,22,11,I);l('M-7 -8l5 -5 5 4 5 -5',b,3);p('M-20 -20L0 -30L20 -20Z',a);return}
    if(kind==='hull'||kind==='boat'){
      river();p('M-26 -14H25L16 -4H-16Z',c);r(-12,-24,24,10,I);windows(-9,-22,3,7,5,6,b);row(-29,15,a);return
    }
    const groups=[
      'grill skew dog bun fruit corn repair bloom mill card',
      'tent fry wrap tea picnic lamp drink coffee bread date',
      'garage ticket book guide model paper craft stamp door',
      'urn choc bell hat sweet plant dress sew',
      'toast wok fish pan cone'
    ]
    const k=groups.findIndex(s=>s.split(' ').includes(kind))
    row(-17,16,k===2?c:D,17);row(-7,17,b,7);row(-10,19,I,4)
    both(d=>r(d*14-1,-23,3,18,a))
    if(k===0){both(d=>o(12*d,-1,4,4,D));p('M-24 -19L-16 -29H12L22 -19Z',c);row(-22,24,a)}
    if(k===1){p('M-24 -17L0 -30L24 -17Z',c);p('M-9 -17L0 -30L9 -17Z',I);row(-18,23,a,3)}
    if(k===2){row(-29,18,b,10);row(-26,14,I,4);r(-16,-18,8,16,a);r(4,-17,9,7,A)}
    if(k===3){arch(0,-16,18,15,c);row(-20,21,b);row(-17,16,a,4)}
    if(k===4){p('M-23 -20L-18 -29H19L23 -20Z',c);windows(-21,-23,5,9,6,7,a)}
    switch(kind){
      case 'grill':case 'skew':case 'dog':case 'bun':case 'fruit':case 'sweet':case 'bloom':case 'plant':
        for(let x of [-9,0,9]){l('M'+x+' -9l-2 -9',I);o(x,-14,4,4,x?a:c)}
        if(kind==='skew'||kind==='bloom')for(let y of [-12,-19,-26])o(18,y,4,4,kind==='skew'?R:P)
        break
      case 'mill':case 'repair':case 'door':case 'bell':case 'hat':case 'stamp':case 'coffee':
        ring(0,-15,6,G);l('M-6 -15H6M0 -21V-9',a,3);if(kind==='bell')row(-11,8,G);break
      case 'wok':case 'pan':case 'fry':case 'fish':case 'toast':case 'date':case 'bread':
        p('M-11 -15H12L6 -9H-6Z',a);l('M-4 -17q4 -3 0 -6M4 -17q4 -3 0 -6',W);break
      case 'dress':case 'sew':case 'wrap':case 'picnic':case 'tent':
        p('M-4 -19H4L9 -5H-9Z',a);row(-15,5,I,2);break
      case 'lamp':case 'tea':case 'drink':case 'urn':case 'cone':case 'corn':
        o(0,-15,6,7,kind==='lamp'?R:a);row(-22,5,G,3);row(-10,5,c,3);break
      default:windows(-10,-18,3,7,5,8,a);r(-3,-17,5,7,c)
    }
  }
  function roof(kind,y,w,c,a){
    switch(kind){
      case 'tile':eaves(y+13,w+6,c);break
      case 'peak':p('M-'+(w+4)+' '+(y+14)+'l'+(w+4)+' -14 '+(w+4)+' 14Z',c);row(y+12,w+4,a,3);break
      case 'step':row(y,w*.43,c,7);row(y+6,w*.78,a,6);row(y+11,w+2,c);break
      case 'arch':p('M-'+w+' '+(y+14)+'q'+w+' -28 '+2*w+' 0Z',c);row(y+11,w+2,a,4);break
      case 'wing':p('M-'+(w+5)+' '+y+'q'+(w+5)+' 14 '+(2*w+10)+' 0l-6 15h-'+(2*w-2)+'Z',c);row(y+12,w,a);break
      default:row(y,w,c,12);row(y+3,w+3,a,4);row(y+11,w+1,I,3)
    }
  }
  function facade(kind,cap,c,a,b,h=H,w=20){
    const y=13-h
    if(kind==='narrow')w=13
    row(y,w,c,-y);r(w-5,y,5,-y,b)
    switch(kind){
      case 'gate':case 'arc':
        if(kind==='gate'){row(y+3,13,I,-y-3);arch(0,0,9,-y-6,D);row(-16,1,a,16)}
        else{for(let x of [-13,0,13])arch(x,0,5,17,D);windows(-16,y+3,4,9,6,7,I)}
        break
      case 'round':case 'rail':case 'porch':case 'ship':
        for(let z=-11;z>y;z-=13){
          windows(-16,z,4,9,5,9,D)
          if(kind==='round')p('M-22 '+(z+3)+'q22 8 44 0v6q-22 8 -44 0Z',a)
          else{row(z+5,23,a);windows(-20,z,6,7,2,7,I)}
        }
        if(kind==='ship'){p('M-27 -9H27L18 0H-18Z',b);row(y-6,5,R,7)}
        if(kind==='porch')both(d=>r(17*d-2,y,4,-y,I))
        break
      case 'timber':case 'slats':case 'tile':case 'wind':
        windows(-16,y+3,3,11,8,-y-4,b);row(-13,20,I,3)
        if(kind==='slats')for(let z=-6;z>y;z-=6)row(z,17,a,2)
        if(kind==='timber')windows(-18,y,4,11,3,-y,a)
        if(kind==='tile')windows(-18,-10,6,6,4,5,a)
        if(kind==='wind')both(d=>r(d*16-4,y-9,8,23,I))
        break
      case 'glass':case 'grid':
        row(y+2,w-3,B,-y-3);windows(3-w,y+3,5,(2*w-6)/5,5,-y-4,A)
        if(kind==='grid')for(let z=-7;z>y;z-=8)row(z,w,I,2)
        else l('M-15 -4L5 '+(y+3)+'M-6 -4L14 '+(y+3),W,2)
        break
      default:
        for(let z=-10;z>y;z-=13)windows(3-w,z,3,(2*w-5)/3,w*.4,8,D)
        if(kind==='stair')for(let k=0;k<4;k++)r(-22,-4*k-4,18-4*k,4,I)
        if(kind==='neon'){r(9,y,10,-y-5,a);windows(-18,-12,4,6,4,10,G)}
        if(kind==='dorm')both(d=>r(d*12-4,y-7,8,15,I))
    }
    roof(cap,-h,w,b,a)
  }
  function fastBuild(c,a,b){
    if(top){
      const [h,x,y]=({3:[86,16,-83],6:[56,12,-19],8:[90,0,-88],9:[70,-29,-29],13:[88,-11,-85],14:[91,0,-89],16:[62,0,-57],18:[62,17,-6],19:[89,0,-86],21:[65,0,-61],23:[52,-19,-34],24:[53,0,-49],26:[84,0,-81],29:[61,0,-29],31:[93,0,-91],32:[61,22,-17],34:[94,0,-92],37:[46,23,-16],39:[65,14,-62]})[i]
      svg+='<g transform="scale(.9 '+(92/h)+')">'+landmark(t.name)
      if(i===37)row(-43,3,G,9)
      if(i===26)dial(0,-52)
      else if(i===9)svg+='<circle r="2.8" fill="'+W+'"><animateMotion path="M-16 -46Q-34 -48 -34 -12" dur="1.6s" repeatCount="indefinite"/></circle>'
      else blink(x,y,i===19?W:G)
      svg+='</g>'
      return
    }
    switch(i){
      case 3:both(d=>{r(15*d-10,-60,20,60,A);for(let y=-64;y<0;y+=9)r(15*d-11,y,22,4,W)});break
      case 6:case 16:
        if(i===16)o(0,-7,29,8,I);else{row(-24,28,S,24);arch(0,0,9,18,D)}
        row(-42,20,R,i===16?34:18);windows(-17,-39,4,10,4,23,G);eaves(-51,30,i===6?T:B);break
      case 8:row(-65,8,T,65);for(let y=-65;y<-8;y+=12){p('M-15 '+y+'h30l-4 10h-22Z',M);r(0,y,10,10,T)}break
      case 9:river();p('M-24 -7Q4 -24 -8 -55L13 -65L22 -40L13 -43Q7 -18 25 -8Z',W);l('M-2 -44l8 6 7 -8M-1 -31l7 5 6 -6',B,4);break
      case 13:p('M-19 0V-65L20 -31V0Z',B);l('M-19 0L18 -31L-19 -64V0M-19 -33L18 0V-31',W,3);break
      case 14:l('M-22 0L0 -31L22 0M-6 0V-65M6 0V-65',W,5);row(-65,2,R,65);bulb(-30,16);break
      case 18:river();p('M-24 -8Q-17 -43 -28 -66Q12 -55 24 -8Z',W);p('M-20 -9L-26 -61L4 -9Z',A);row(-10,28,S);break
      case 19:for(let x of [-18,18,0]){let h=x?42:64;r(x-8,-h,16,h,R);r(x-3,-h,6,h,I);r(x-9,-h,18,6,G)}break
      case 21:windows(-26,-53,6,10,5,53,I);row(-66,29,S,14);row(-65,30,I);break
      case 23:p('M-28 0V-56Q-10 -73 28 -55V0Z',S);for(let x of [-20,-7,7,20])arch(x,0,5,42,D);row(-52,29,I);break
      case 24:facade('arc','flat',S,G,I,46);both(d=>{r(16*d-9,-59,18,59,I);r(16*d-5,-50,10,29,B);r(16*d-10,-65,20,6,S)});break
      case 29:both(d=>{svg+='<g transform="translate('+d*13+' 0) scale(.88 1)">';facade('narrow','step',d<0?R:M,I,S,d<0?54:66);svg+='</g>'});break
      case 31:case 34:for(let k=0;k<3;k++){let w=21-6*k,h=32+k*17;r(-w+(i===34?k*3:0),-h,w*2,h,A);if(i===31)for(let z=-h+3;z<0;z+=8)row(z,w-2,B,3);else r(-w+k*3,-h,3,h,W)}break
      case 32:p('M-28 0Q-18 -52 28 -31V0Z',T);l('M-16 -24L-19 -56',S,4);p('M-20 -55Q-31 -66 -32 -52L-20 -55L-28 -41L-17 -52L-6 -44L-13 -55H0Q-7 -68 -20 -55',M);windows(-14,-22,5,8,6,14,I);break
      case 37:arch(0,0,27,64,B);arch(0,0,18,51,M);l('M-26 -13V-36A26 26 0 0 1 26 -36V-13',W,6);windows(-24,-26,6,9,3,24,I);break
      case 39:r(-19,-49,17,49,S);o(-11,-54,10,12,B);r(-14,-41,6,24,D);r(-3,-26,24,26,I);arch(9,0,6,18,D);break
      default:facade('narrow','step',S,G,T,66,12);row(-49,14,I);windows(-7,-42,3,6,3,39,D)
    }
  }
  function shBuild(kind,cap,c,a,b){
    const h=H,k=n-3,y=-h,gl=top?G:A
    function block(x,w,z,wall,win,step=12){
      r(x-w,-z,w*2,z,wall)
      for(let j=-z+5;j<-4;j+=step)r(x-w+3,j,2*w-6,step*.45,win)
    }
    function terrace(w,z,wall){row(-z,w,wall,z);windows(3-w,4-z,5,(w*2-5)/5,4,z-5,L);row(-z,w+2,I)}
    function crown(w,z,cl){p('M-'+w+' '+(y+z)+'L0 '+y+'L'+w+' '+(y+z)+'Z',cl)}
    function round(w,z,cl){o(0,y+z,w,z,cl);o(0,y+z,w-5,z*.5,b)}
    function curve(w,z,cl){p('M-'+w+' '+z+'q'+w+' 11 '+w*2+' 0v8q-'+w+' 11 -'+w*2+' 0Z',cl)}
    function waterline(){river();row(-12,26,I,5)}
    function pier(){both(d=>r(d*19-2,-28,5,26,S));row(-23,27,I,7)}
    function greenhouse(){arch(0,0,22,h,A);arch(0,0,16,h-8,T);windows(-18,y+19,5,9,2,h-19,I);row(y+29,23,W)}
    switch(i){
      case 3:
        terrace(24,39,S);terrace(16,h-(top?26:8),I);row(y+(top?22:0),18,S,7)
        if(top){crown(18,23,T);p('M0 -92V-69H-17Z',M)}break
      case 4:
        terrace(24,h-14,I);row(y+10,27,T,6);windows(-20,y+1,5,9,4,11,S)
        if(top){row(y,24,M);both(d=>o(16*d,y+2,6,6,M))}break
      case 8:facade('arc','flat',S,I,T,44);terrace(16,h-14,I);if(top)eaves(y+13,25,T);else row(y,12,S,15);break
      case 12:facade('arc','flat',I,S,R,h-24);both(d=>r(10*d-2,y+5,4,22,I));row(y,16,S,6);if(top)dial(0,y+15);break
      case 13:row(y+19,23,S,h-19);for(let j=y+18;j<-8;j+=15)curve(24,j,I)
        arch(0,y+21,13,21,top?T:G);windows(-9,y+8,3,7,4,12,D);break
      case 14:block(7,16,h,S,B);windows(-9,y,5,7,3,h,I);block(-18,9,h-26,R,G);r(-29,y+21,29,9,top?P:A);break
      case 19:row(y+16,24,B,h-16);windows(-21,y+18,6,8,5,h-20,A);roof('wing',y,24,W,gl);curve(26,-18,I);break
      case 20:terrace(24,h-24,S);round(26,13,I);both(d=>l('M'+(d*17)+' '+(y+11)+'v-11h'+(-d*8)+'v8',I,4));arch(0,0,8,19,D);break
      case 21:facade('grid','flat',A,I,B,h-12,22);windows(-25,y,6,9,6,19,I);row(y,28,gl);break
      case 22:{
        const cy=y+26
        l('M-20 0L0 '+cy+'L20 0',M,6);o(0,cy,6,6,G)
        if(n>3){ring(0,cy,24,I);for(let j=0;j<8;j++){let x=24*Math.cos(j*Math.PI/4),z=cy+24*Math.sin(j*Math.PI/4);l('M0 '+cy+'L'+x+' '+z,A);if(top)o(x,z,5,5,[R,G,M,P][j%4])}}
        else {l('M-24 -4L0 -56L24 -4',I,4);row(-33,16,G)}
        break}
      case 29:terrace(23,h-18,B);roof('wing',y,21,A,I);pier();waterline();break
      case 30:facade('timber','peak','#b95b46',I,S,39);r(-18,y,5,h-29,G);r(-22,y,50,6,G);l('M-16 '+(y+21)+'l29 -18M22 '+y+'v24',I,3);if(top)r(12,y+23,18,13,R);break
      case 31:case 65:
        river()
        if(i===65){arch(0,-14,27,h-14,A);arch(0,-12,21,h-23,B);windows(-16,y+24,4,9,5,h-32,I)}
        else{row(y,5,R,19);row(y,6,D);row(y+18,14,I,h-29);if(top)r(10,-69,8,17,R)}
        for(let j=-30;j>=y+16;j-=17){let w=i===65?17:25+(j+30)/5;row(j,w,W,14);row(j+3,w-3,B,6);if(i===65)break}
        p(i===65?'M-20 -16H23L15 -4H-13Z':'M-29 -19H29L19 -5H-18Z',i===65?G:R);break
      case 32:case 36:
        row(y+24,25,I,h-24);arch(0,0,13,34,D)
        both(d=>{r(d*19-6,y+10,12,h-10,I);r(d*19-8,y+9,16,5,B);r(d*19-4,y+20,7,16,T)})
        if(i===32){row(y,13,I,28);row(y,15,D,6);row(y+18,16,D);both(d=>o(d*17,-16,5,8,R))}
        else{l('M-28 '+(y+12)+'q14 -20 28 0t28 -3',T,6);if(top){o(19,y+8,8,7,M);o(21,y+6,2,2,I)}}break
      case 33:
        for(let j=0;j<n-1;j++){let z=-j*(h-13)/(n-1),w=22-j*2;row(z-21,w,R,22);windows(-w+3,z-17,4,(w*2-4)/4,5,14,L);eaves(z-21,w+7,T)}
        if(top)both(d=>o(22*d,-29,5,8,R));break
      case 39:facade('stair','peak','#b04c37',S,D,h-12);row(y+4,9,I,19);row(y+6,6,B,11);roof('peak',y,9,D,S);l('M-26 -35H25',I);windows(-20,-34,4,11,7,11,A);break
      case 40:facade('gate','tile','#a95939',I,D,h);row(y+20,22,S,19);windows(-19,y+22,6,7,4,13,L);row(y+37,24,D);break
      case 41:facade('timber','tile',S,I,D,h);row(-33,23,I,33);eaves(-32,29,T);arch(0,0,10,22,'#884632');both(d=>o(d*16,-18,4,7,R));break
      case 43:
        river();p('M-28 -23Q0 -39 28 -23V-11Q0 -29 -28 -11Z',I)
        l('M0 -21V'+y+'M0 -23Q-6 '+y+' -23 '+(y+20)+'M0 -23Q7 '+(y+6)+' 24 '+(y+18),A,5)
        if(top)both(d=>o(d*18,y+8,4,5,W));break
      case 44:greenhouse();tree(-9,y+29);tree(11,y+42);ring(0,y+22,22,I,2);break
      case 45:facade('slats','wing',I,M,T,h);for(let j=-16;j>y+12;j-=21){row(j,25,S,6);for(let x of [-17,-5,7,17])o(x,j-3,6,5,x<0?M:P)}break
      case 46:for(let j=0;j<n;j++){let z=-h+j*h/n,w=12+j*4;row(z,w,T,21);row(z,w+2,M,6);r(-6,z,11,21,A);r(-4,z,3,20,W)}river();break
      case 48:tree(-14,y+13);tree(14,y+22);row(y+29,27,S,9);row(y+18,27,I,3);windows(-24,y+18,7,8,2,13,I);tree(0,-19);break
      case 49:l('M-19 0L-10 '+(y+20)+'H10L19 0M-16 -7L12 '+(y+28)+'M16 -7L-12 '+(y+28),S,5);row(y+12,18,T,17);windows(-14,y+15,4,8,5,10,gl);roof('peak',y,21,T,I);break
      case 52:block(0,22,h,W,P);p('M-15 -7L3 '+y+'H16L-3 -7Z',B);r(-21,y+9,6,h-9,P);break
      case 53:block(0,18,h-15,R,I);for(let j=-12;j>y+17;j-=18)curve(24,j,G);roof('arch',y,21,R,I);if(top)l('M-6 -76q-5 -6 1 -14M5 -76q-5 -6 1 -14',W,3);break
      case 54:row(y,22,B,h);row(y+6,18,D,h-22);p('M-9 '+(y+13)+'v28l23 -14Z',R);row(-19,27,P,12);windows(-24,-15,8,6,3,4,I);break
      case 57:o(0,-6,27,7,S);l('M-16 -6L0 -38L16 -6M16 -7L-17 '+y,I,5);if(n>3)svg+='<ellipse cy="'+(y*.55)+'" rx="31" ry="16" transform="rotate(-42 0 '+(y*.55)+')" fill="none" stroke="'+G+'" stroke-width="6"/>';break
      case 61:p('M-22 0V'+y+'l44 22V0Z',B);p('M-22 '+y+'L7 0H-22Z',A);l('M-21 '+y+'l43 22M-20 -5L11 '+(y+19),I,3);break
      case 62:greenhouse();arch(0,0,15,h-18,D);arch(0,0,11,h-27,B);l('M-8 0l6 -27M8 0L2 -27',gl,4);break
      case 63:row(-29,26,B,29);o(0,y+26,27,27,A);ring(0,y+26,25,W);o(-7,y+17,10,6,W);curve(28,-29,I);windows(-19,-16,5,9,4,15,A);break
      case 66:facade('rail','flat','#b45441',I,D,h);r(-6,y+5,11,h-5,S);windows(-3,y+12,2,4,3,h-14,L);break
      case 67:block(0,18,h-14,T,A);for(let j=-15;j>y+8;j-=17)curve(24,j,I);roof('wing',y,19,M,W);waterline();break
      case 69:terrace(25,36,S);terrace(12,h-16,I);round(13,10,M);row(y+15,15,T);if(top)dial(0,y+29);break
      case 70:river();both(d=>{r(d*18-4,y+6,8,h-15,S);o(d*18,y+5,6,6,I);l('M'+d*18+' '+(y+7)+'L0 -30',I,3)});row(-31,28,I,9);arch(0,-7,16,19,D);break
      case 71:facade('round','arch',S,I,'#a84359',h);r(-23,y,12,h-11,R);for(let z=y+5;z<-14;z+=12)r(-20,z,6,7,G);break
      case 72:facade('stair','peak','#b65e4e',I,D,h);for(let z=-19;z>y+14;z-=21){row(z,24,I,3);windows(-20,z,3,13,7,10,A)}break
      case 73:facade('slats','flat',S,M,T,h-13);windows(-18,y,4,10,3,14,I);row(y,23,T);tree(-20,-17);break
      case 74:block(-8,14,h,I,B);block(11,13,h-17,S,gl);r(-14,y+4,5,h-4,S);break
      case 75:block(0,22,h,A,B);for(let z=-14;z>y;z-=16)p('M-24 '+z+'h30l9 7h-39Z',I);r(12,y,4,h,W);break
      case 78:p('M-23 0L-15 '+y+'H15L23 0Z',B);p('M-23 0L-15 '+y+'L7 0Z',A)
        if(n>3){p('M-12 '+(y+6)+'h24l-5 16h-14Z',D);row(y,16,W,5)}else row(y,5,D,27);break
      case 79:for(let j=0;j<k+4;j++){let w=24-j*3,z=-j*(h-15)/(k+3);row(z-11,w,B,12);row(z-12,w+1,I,3);windows(2-w,z-9,4,(w*2-3)/4,2,8,G)}if(top)row(y,2,W,15);break
      case 81:p('M-24 0Q-4 '+(y*.52)+' -12 '+(y+6)+'L11 '+y+'Q8 -42 23 0Z',B)
        p('M-24 0Q3 -32 11 '+y+'Q-8 -12 7 0Z',A);l('M-19 -2Q7 -28 10 '+y+'M-12 '+(y+6)+'L11 '+y,W,3);break
      case 82:block(-6,17,h,B,A);block(14,11,h-23,T,I);curve(26,y+25,W);curve(26,-18,M);l('M-21 -14L6 '+(y+9),W,3);break
    }
    if(top&&![12,69].includes(i))blink(i===57?-16:i===70?18:i===61?-20:0,y+5,i===43?W:G)
  }
  if(serviceLot)service()
  else if(!key){
    if(!spec[i])return false
    const [colors,prop,stall,kind,cap]=spec[i].split(' ')
    const [c,a,b]=[...colors].map(x=>palette[x])
    if(n===0)street(prop,c,a)
    else if(n===1)shop(stall,c,a,b)
    else if(n===2)facade(kind,cap,c,a,b)
    else if(fast)fastBuild(c,a,b)
    else shBuild(kind,cap,c,a,b)
  }
  if(key==='bkk'){
    if(!n){
      l('M-17 -4v-10H4l6 9',I);r(-19,-9,21,7,M);r(4,-7,11,5,R);r(-20,-16,24,4,G)
      for(let x of [-12,11]){o(x,-2,5,5,D);o(x,-2,2,2,I)}
    }else if(n===1){
      p('M-24 -7H25L14 0H-14Z',S);l('M-15 -9v-12H14V-8',I,3)
      p('M-23 -18L-14 -28H13L23 -18Z',M);r(-23,-20,46,4,G)
      for(let x of [-11,-3,5,13])o(x,-9,4,4,x<0?R:G)
    }else if(n===2){
      r(-18,-26,36,26,'#b94a40');windows(-14,-18,3,11,6,15,I)
      p('M-26 -21L0 -47L26 -21Z',T);l('M-27 -29l4 9L0 -45L23 -20l4 -9M-19 -21H19',G,3);p('M-8 -24L0 -36L8 -24Z',R)
    }else{
      for(let x of [-21,21]){p('M'+(x-8)+' 0l8 -'+(top?40:26)+' 8 '+(top?40:26)+'Z');r(x-6,-12,12,4,G)}
      p(top?'M-22 0L-12 -32L-7 -58L0 -92L7 -58L12 -32L22 0Z':'M-22 0L-12 -32L-7 -66H7L12 -32L22 0Z')
      for(let i=1;i<=(top?7:5);i++){let w=23-i*2.55;r(-w,-10*i,2*w,5,i%2?G:S)}
      arch(0,0,5,17,D);blink(0,-89)
    }
  }
  if(key==='par'){
    if(!n){lamp(-13,-13);l('M-4 -9H15M5 -9V0M-2 0H12',M,3);o(5,-12,4,3,I)}
    else if(n<=2){
      r(-18,12-H,36,H-12,I);r(-14,-16,28,16,T)
      if(n===2){p('M-22 -33L-16 -46H16L22 -33Z',B);windows(-14,-40,3,11,6,6,I);windows(-14,-30,3,11,6,9,D);r(-20,-23,40,3,S)}
      for(let i=-3;i<=3;i++){let x=i*6;p('M'+x+' -15l2 -11h5l1 11q-4 6 -8 0',i%2?R:I)}
      r(-10,-9,3,9,I);o(7,-6,6,2,G);r(6,-5,2,5,G)
    }else{
      p('M-29 0Q-10 -24 -7 -54H7Q10 -24 29 0H21Q0 -30 -21 0Z',G)
      p('M-7 -29L0 -47L7 -29Z',D);l('M-21 -23H21M-13 -51H13',I,5)
      p(top?'M-7 -54L-2 -83H2L7 -54Z':'M-6 -54V-65H6V-54Z',G)
      if(top){r(-1,-92,2,10,I);blink(0,-90,W)}
      l('M-9 -38L8 -29M9 -38L-8 -29',G,2)
    }
  }
  if(key==='tyo'){
    if(!n){l('M-16 -2H14M-11 -1V-13H9V-1',I);r(-17,-16,31,4,R);o(0,-7,5,6,R);r(-2,-10,4,6,G)}
    else if(n<=2){
      r(-19,-H+8,35,H-8,'#aa503d');r(-16,-17,26,17,D)
      if(n===2){windows(-15,-35,4,8,5,11,I);p('M-24 -36L-13 -46H12L22 -36Z',B);r(-24,-38,46,3,I)}
      p('M-24 -20L-17 -29H14L23 -20Z',D);r(-24,-23,47,3,S)
      windows(-19,-20,4,8,7,9,n===1?R:B);r(-19,-7,30,3,G)
      o(17,-13,6,9,R);r(15,-18,4,10,I)
      if(n===1)for(let x of [-13,6])o(x,-1,3,3,D)
    }else{
      l('M-26 0L-13 -20L-5 -56H5L13 -20L26 0M-20 -10Q0 -28 20 -10',R,6)
      l('M-10 -25L7 -39H-7L10 -25M-16 -25H16',W,3)
      r(-13,-48,26,9,W);r(-11,-46,22,4,B);r(-6,-H,12,H-49,R)
      if(top){r(-6,-92,12,17,D);r(-2,-92,4,18,R);r(-6,-72,12,7,W);blink(0,-90,R)}
    }
  }
  if(key==='bank'||key==='clock'){
    const bank=key==='bank'
    if(!n){l('M-21 -9H21M-21 -3H21',S);windows(-21,-11,5,10,2,12,I);lamp(bank?-14:14,-15);if(bank)lamp(-6,-12);else r(-14,-14,12,6,M)}
    else if(n===1){
      if(bank){r(-16,-19,32,19,T);r(-12,-15,24,9,I);windows(-9,-14,3,7,4,7,S);p('M-21 -19L-8 -29H8L21 -19Z',M);r(-21,-21,42,3,G)}
      else{r(-15,-24,30,24,R);arch(0,0,9,20,I);r(-19,-26,38,5,S);r(-10,-30,20,4,I);r(-6,-12,12,6,B);lamp(21,-15)}
    }else{
      const h=n===2?34:n===3?46:52
      r(-25,-h,50,h,bank?S:'#e6c7a0')
      for(let y=15;y<h-3;y+=12)windows(-21,-y,5,9,6,7,L)
      r(-27,-h,54,4,I);r(-27,-19,54,3,I)
      if(bank){
        for(let x of [-17,-8,1,10,19])r(x-3,7-h,4,h-7,I)
        p('M-23 '+(-h)+'l23 -9 23 9Z');arch(0,0,4,12,D)
        if(n>=4){r(-13,-69,26,15,I);windows(-9,-66,4,5,3,9,L);r(-16,-72,32,5,S)}
        if(top){p('M-17 -72A17 17 0 0 1 17 -72Z',T);p('M-16 -72Q-11 -90 0 -89Q-8 -84 -6 -72Z',M);r(-2,-93,4,6,G);blink(0,-91)}
      }else{
        for(let x of [-17,0,17])arch(x,0,5,15,D)
        r(-13,-H+(top?11:0),26,H-(top?11:0)-h+6,I)
        if(n>=3){r(-10,4-H+(top?11:0),20,6,B);r(-15,-H+(top?11:0),30,3,S)}
        if(top){p('M-16 -81L0 -92L16 -81Z',T);o(0,-67,11,11,D);o(0,-67,9,9,I);l('M0 -67l5 3',D,2.5);svg+='<path d="M0 -67v-8" stroke="'+D+'" stroke-width="2"><animateTransform attributeName="transform" type="rotate" from="0 0 -67" to="360 0 -67" dur="24s" repeatCount="indefinite"/></path>'}
      }
    }
  }
  if(key==='tea'){
    river()
    if(!n){o(-6,-6,10,4,M);p('M-6 -7Q-19 -17 -9 -14L-6 -19L-3 -14Q8 -17 -6 -7',P);o(12,-5,6,3,M)}
    else{
      let y=n===1?-3:-8
      r(-16,y-15,32,15,R);windows(-12,y-13,3,9,6,11,I)
      if(n===1){eaves(-17,23,T);o(16,-10,4,5,R)}
      else{
        l('M-28 -2l12 -6 15 6 13 -6 14 5',I,4)
        r(-20,-30,40,9,R);windows(-17,-28,6,6,4,5,G)
        eaves(-30,30,B)
        if(n===3){r(-15,-44,30,14,R);windows(-12,-42,3,9,6,11,L);eaves(-44,25,T)}
        if(n>=4){r(-16,-59,32,24,R);windows(-12,-56,3,9,6,16,L);r(-18,-42,36,3,G);eaves(-59,25,B)}
        if(top){p('M-20 -61Q0 -66 0 -89Q0 -66 20 -61Z',T);l('M-18 -61L0 -83L18 -61',M);blink(0,-88);for(let x of [-21,21])o(x,-31,4,6,R)}
      }
    }
  }
  if(key==='pearl'){
    if(n<=1){river();if(!n){l('M-16 -12q6 -6 12 1q5 -8 12 -4',W,3);r(11,-10,9,5,R)}
      else{r(-16,-18,32,14,A);windows(-13,-16,3,10,6,10,B);p('M-24 -17Q-6 -40 24 -18Z',W);r(-21,-21,42,4,R)}}
    else{
      l('M-22 0L0 -34L22 0M-6 0V-'+(H-4)+'M6 0V-'+(H-4),W,5)
      r(-2,-H,4,H,R);bulb(-25,15)
      if(n===3){r(-11,-56,22,6,A);r(-9,-50,18,6,B)}
      if(n>=4)bulb(-60,11)
      if(top){bulb(-76,5);blink(0,-90)}
    }
  }
  if(key==='mall'||key==='annex'){
    const annex=key==='annex',hotel=t.building==='大饭店',h=annex?Math.round(H*.6):H
    if(!n&&annex){row(-4,18,P);both(d=>{r(d*10-3,-14,6,11,A);o(d*10,-14,5,4,G)})}
    else if(!n){for(let x of [-12,0,12]){r(x-5,-10,10,10,x?P:A);l('M'+(x-3)+' -9v-5h6v5',I)}}
    else{
      const w=annex?19:n===1?17:27
      r(-w,-h+8,w*2,h-8,B)
      for(let y=-h+6,i=0;y<-6;y+=13,i++){
        p('M-'+w+' '+y+'q'+w+' 8 '+2*w+' 0v7q-'+w+' 8 -'+2*w+' 0Z',hotel?I:[P,A,G,M][i%4])
      }
      r(-9,-10,18,10,D);r(-12,-12,24,4,I)
      if(annex){p('M-25 '+(-h+6)+'l25 -8 25 8Z',G)}
      else if(n===1){r(-18,-28,36,9,P);o(0,-24,4,4,I)}
      else if(n>=3){
        r(-18,-H,36,27,I);r(-15,3-H,30,21,D)
        p('M-14 '+(23-H)+'l12 -13 8 7 8 -10v16Z',M);o(-7,10-H,4,4,G)
        if(top){blink(11,-85,P);windows(-25,-62,2,47,3,49,I)}
      }else r(-w,-h,w*2,6,P)
    }
  }
  if(big&&n){
    if(hotel){
      if(n===1)svg+='<g transform="translate(8 0) scale(.65 .6)">'
      row(-16,18,'#922747',16);arch(0,0,7,14,G)
      p('M-24 -10L-15 -20H15L24 -10Z',R);row(-12,24,G)
      both(d=>{r(d*17-2,-10,4,10,I);o(d*19,-19,4,4,G)})
      p('M0 -31L3 -25L10 -24L5 -19L6 -12L0 -16L-6 -12L-5 -19L-10 -24L-3 -25Z',G)
      if(n===1)svg+='</g>'
    }else{
      row(-13,18,D,13);windows(-15,-10,4,8,6,10,A);row(-16,21,M,4)
    }
  }
  const b=document.createElementNS('http://www.w3.org/2000/svg','g')
  const owned=t.owner>=0
  b.innerHTML=(owned?'<path d="M-33 -11L0 -22L33 -11L0 -2Z" fill="'+color+'"/>':'')+'<g transform="translate(0 -10)">'+svg+'</g>'
  g.append(b)
  if(owned)flag(b,-10-(key==='annex'?Math.max(n?31:15,Math.round(H*.6)):H),t.owner)
  return b
}


// The ledger is final before the wave starts. Reconstruct only the changed plots.
function cityWave(h,prev){
  const growth=h.scene==='growth', before=new Map(h.before||[])
  const start={...cam}, top=phone?$('tl').getBoundingClientRect().bottom+42:75
  const bottom=$('dock').getBoundingClientRect().top-10
  const pad=phone?0:Math.min(innerWidth*.24,254)
  const xs=P.map(pt=>pt.x),ys=P.map(pt=>pt.y)
  const left=Math.min(...xs)-HW,right=Math.max(...xs)+HW
  const north=Math.min(...ys)-135,south=Math.max(...ys)+55
  const scale=Math.min((innerWidth-pad-10)/(right-left),Math.max(140,bottom-top)/(south-north))
  const target={x:(left+right)/2-pad/2/scale,y:(north+south)/2+(innerHeight-top-bottom)/2/scale,w:innerWidth/scale,h:innerHeight/scale}
  const order=[...h.roots].sort((a,b)=>P[b].y-P[a].y||P[a].x-P[b].x)
  const work=[]
  document.body.classList.add('cityWave')
  for(let i=0;i<L.length;i++){
    const root=snapshot.lots[i][6],idx=order.indexOf(root)
    if(idx<0)continue
    const old=before.get(i)||prev?.lots?.[i]
    if(!old)continue
    const o=lots[i],newArt=o.b.firstElementChild
    const prior=fxGroup(o.b)
    building(prior,{...L[i],owner:old[0],level:old[1],building:old[5],rubble:old[8]})
    const fx=fxGroup($('scene'))
    fxMove(fx,P[i].x,P[i].y)
    const ring=S('polygon',{points:poly(dia(3)),fill:growth?'#ffd567':hue(h.target),stroke:'#fff5ba','stroke-width':4},fx)
    const dust=growth?Array.from({length:7},(_,j)=>S('circle',{fill:j%2?'#fff4d6':'#d8b282',r:8+j%4},fx)):[]
    const text=i===root?fxText(fx,growth?'+1':pl[h.target].name.slice(0,2),-75,growth?'#ffe99a':hue(h.target),growth?47:35):null
    work.push({o,prior,newArt,fx,ring,dust,text,idx,at:.2+.52*idx/Math.max(1,order.length-1)})
  }
  const waves=new Set()
  restoreProperty=()=>{
    for(const {o,prior,newArt,fx} of work){
      prior.remove();fx.remove()
      newArt.style.removeProperty('transform')
      newArt.style.removeProperty('opacity')
      o.t.style.removeProperty('fill')
    }
    document.body.classList.remove('cityWave')
    restoreProperty=()=>{}
  }
  function frame(){
    if(snapshot.phase!==h)return
    const u=clamp((Date.now()+offset-h.start)/(h.end-h.start),0,1)
    const pan=calm?1:smooth(span(u,0,.21))
    for(const k in cam)cam[k]=aim[k]=mixAt(start[k],target[k],pan)
    view()
    for(const w of work){
      const t=span(u,w.at,w.at+.19)
      if(w.last===t)continue
      w.last=t
      const {prior,newArt,o,ring,dust,text}=w
      const wave=Math.floor(w.idx*3/order.length)
      if(growth && t>0 && !waves.has(wave)){
        waves.add(wave)
        if(t<.35)sfx('build',0,.48)
      }
      if(!growth)o.t.style.fill=mix(hue(t<.5?h.source:h.target),'#0b1020',.8)
      prior.style.opacity=String(1-span(t,0,.44))
      newArt.style.opacity=String(span(t,.08,.42))
      if(!calm)newArt.style.transform=growth?
        'scaleY('+(0.22+.78*smooth(span(t,0,.63))+.115*Math.sin(Math.PI*span(t,.38,1)))+')':
        'scaleX('+(.12+.88*smooth(span(t,0,.62)))+')'
      ring.setAttribute('opacity',Math.sin(Math.PI*t)*.75)
      dust.forEach((d,j)=>fxMove(d,(j-3)*(8+12*t),-t*(16+j%3*12),1+t,0,Math.sin(Math.PI*t)*.86))
      if(text)fxMove(text,0,-32*t,1,0,span(t,0,.25)*(1-span(u,w.at+.15,w.at+.30)))
    }
    if(u<1)animationId=requestAnimationFrame(frame)
    else restoreProperty()
  }
  frame()
}
