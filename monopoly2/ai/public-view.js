import { memoryInputs } from './seat-memory.js'
// Encodes one decision for the wide policy from what every player at the table can see.
// Only public decisions. Never encode bot defaults, deck order, unrevealed targets or RNG.
const cards='block slow reverse steal free pardon remote redirect revenge ally equal coup frame monster'.split(' ')
const CARD_NAMES=Object.fromEntries(cards.map((k,i)=>[k,'路障 乌龟 转向 抢夺 免租 免罪 遥控骰子 嫁祸 复仇 同盟 均贫 政变 陷害 怪兽'.split(' ')[i]]))
const types='prop big bank cash5000 cash10000 shop card1 card2 card3 jail gotojail hospital news metro magic quiz chance fate fortune minigame tax start rail util path dock'.split(' ')
const knownTypes=new Set(types)
const money=s=>Number(String(s||'').match(/\$([\d,]+)/)?.[1]?.replaceAll(',','')||0)
const stays=['jail','hospital','hotel']
const width=224
function publicRows(g,id,text,opts,o,data={}){
 const p=g.players[id],unit=g.std?60000:10000,cat=o.category,site=g.m.landmarks,alert=g.forecast
 const shared=new Float32Array(width),n=g.players.length,order=g.turnOrder||[]
 const amt=cat==='coup'?g.coupPrice(g.lot(p.pos)):money(text),rent=cat==='rent_response'?amt:0
 shared.set([amt/unit,rent/unit,(cat==='rent_response'?0:money(data.title)||0)/unit,(g.rentPercent||0)/100,(g.rentEvery||0)/10,
  g.rentStep||0,(g.pairDay||0)/50,(g.highRent||0)/unit,(g.bonus||0)/unit,(g.bankAward||0)/unit,(g.cashTile||0)/unit,
  (g.creditLimit-p.borrowed)/unit,(g.shuffles||0)/10,+!!alert,alert?(alert.day-g.round)/5:0,+!!alert?.street,
  +(g.turn===id),(p.slowGuard||0)/5,+(p.block!=null),+(p.reverse!=null),g.index||0,
  +(cat==='blind_event'),+(cat==='shop_offer'),+(cat==='swap_offer')])
 if(data.shop&&Array.isArray(data.stock))for(const [,k,,locked] of data.stock){
  const i=cards.indexOf(k);if(i>=0)shared[24+i+(locked?14:0)]+=.2
 }
 
 for(const q of g.players){
  const k=52+((q.i-id+n)%n)*8
  shared.set([+!q.out,q.cash/unit,q.debt/unit,(q.skip||0)/4,(q.slow||0)/3,
   q.heldSince==null?0:(g.round-q.heldSince+1)/(site?.days||1),
   q===p?0:g.treatyLeft(p,q)/6,(stays.indexOf(q.stay)+1)/3],k)
 }
 const here=g.lot(data.billTile??p.pos)
 let attack=-1
 if(cat==='defense'&&Number.isInteger(data.publicAttacker))attack=data.publicAttacker
 const billOwner=Number.isInteger(data.publicOwner)?data.publicOwner:here.owner
 const paths=new Map()
 for(const [i,a] of o.actions.entries()){
  const v=opts[i].value,ix=Number.isInteger(v)&&v>=0,extra=shared.slice()
  const pay=cat==='rent_response',drop=cat==='swap_offer',sell=cat==='sale_choice'
  
  const t=g.lot(sell&&ix?v:a.tile),owner=g.players[t.owner]
  let who=a.who
  if(cat==='defense'&&v==='revenge'&&attack>=0)who=attack
  const q=g.players[who],kind=types.indexOf(t.type)
  if(kind>=0)extra[116+kind]=1
  const card=drop&&ix?p.items[v]:v
  const ci=cards.indexOf(card)
  if(ci>=0)extra[142+ci]=1
  if(drop)for(let j=0;j<cards.length;j++)if(text.includes(CARD_NAMES[cards[j]]))extra[156+j]=1
  const cost=pay?(v===-1?rent:0):drop?(ix?amt:0):cat==='shop_offer'&&v?g.cardPrice(v):
   !v?0:cat==='buy'?g.price(t):cat==='build'||cat==='construct'?g.cost(t):cat==='coup'?g.coupPrice(t):0
  const refund=sell&&ix?(g.saleCosts(t).at(-1)||0)/2:0
  const after=p.cash-cost+refund
  const owned=t.owner>=0,fee=owned?g.rent(t):0,base=fee/Math.max(g.mult||1,1)
  const qualified=!!site?.sites[t.i]&&t.level>=site.level
  const resultLevel=t.level+(v&&['build','construct'].includes(cat)?1:0)
  const pathsHere=cat==='remote_route'&&typeof v==='string'?v.split('/').map(Number):cat==='fork'?[Number(text.match(/(\d+)\s*步/)?.[1]),v]:null
  let bank=0,start=0
  if(pathsHere){
   const [steps,index]=pathsHere
   if(!paths.has(steps))paths.set(steps,g.paths(p,steps))
   for(const k of paths.get(steps)[index]||[]){if(g.lot(k).type==='bank')bank++;if(!k)start++}
  }
  extra.set([cost/unit,after/unit,cost/Math.max(1,p.cash),refund/unit,+(after<0),Math.max(0,-after)/unit,
   +!!t.rubble,+(t.building==='大饭店'),+(t.building==='商业中心'),+(v==='大饭店'),+(v==='商业中心'),
   base/unit,fee/unit,(t.amount||0)/unit,t.i/g.lots.length,+(t.i!==a.tile),+(t.level===g.maxLevel),
   +qualified,+(!!site?.sites[t.i]&&resultLevel>=site.level),+(!!alert?.street&&alert.street===t.name),
   owner?owner.cash/unit:0,owner?g.treatyLeft(p,owner)/6:0,owner?owner.items.length/5:0,
   q?q.debt/unit:0,q?(q.slowGuard||0)/4:0,q?+(q.block!=null):0,q?+(q.reverse!=null):0,
   q?q.items.length/5:0,q&&q!==p?g.treatyLeft(p,q)/6:0,q&&q.items.length?1/q.items.length:0,
   q&&q.heldSince!=null?(1+g.round-q.heldSince)/(site?.days||1):0,
   bank*(g.bankAward||0)/unit,start*g.bonus/unit,t.type==='bank'?g.bankInterest(p.cash+bank*(g.bankAward||0))/unit:0,
   /^cash/.test(t.type)?g.cashTile/unit:0,+(v==='free'),+(v==='revenge'),+(v==='pardon'),+(pay&&ix),
   +(pay&&v===-1),+(drop&&ix),+(sell&&ix),+(cat==='loan'&&v===1),+(q?.i===attack&&attack>=0),
   +!!(q&&q.items.includes('free')),+(g.mode==='std'),+(g.mode==='dubai'),+(g.mode==='venice'),+(g.mode==='fast'),
   +((p.jailed>0||p.stay==='jail')),+(p.stay==='hospital'),+(p.stay==='hotel'),(p.from??0)/g.lots.length,+(v==='roll')],170)
  const compact=[]
  for(let k=0;k<extra.length;k++){
   if(!Number.isFinite(extra[k]))throw Error('Invalid public field '+k+' '+cat)
   if(extra[k])compact.push(k,Math.max(-4,Math.min(4,extra[k])))
  }
  a.public=compact
 }
}

// Path frequencies on the public board. Routes are equally weighted within a roll.
const routes=new WeakMap()
function chances(g,p){
 let cache=routes.get(g.m)
 if(!cache)routes.set(g.m,cache=new Map())
 const key=[p.pos,p.from,p.slow,p.block,p.selfBlock,p.reverse,p.skip].join('/')
 if(cache.has(key))return cache.get(key)
 let origins=[{p,mass:1}],out=[]
 for(let step=0;step<2;step++){
  if(step<(p.skip||0)){out.push([[p.pos,1]]);continue}
  const sums=new Map(),next=new Map()
  for(const {p:q,mass} of origins){
   const slow=(p.slow||0)>step
   for(let n=slow?1:2;n<=(slow?1:12);n++){
    const paths=g.paths(q,n),w=mass*(slow?1:(6-Math.abs(7-n))/36)/paths.length
    for(const path of paths){
     const pos=path.at(-1),from=path.at(-2)??q.pos,k=pos*512+from
     sums.set(pos,(sums.get(pos)||0)+w)
     if(!step){
      if(!next.has(k))next.set(k,{p:{pos,from},mass:0})
      next.get(k).mass+=w
     }
    }
   }
  }
  origins=next.values();out.push([...sums])
 }
 if(cache.size>4096)cache.clear()
 cache.set(key,out);return out
}
const families='roll_menu fork remote_route shop_offer swap_offer card_target monster_target block_dest rent_response defense buy build construct coup loan sale_choice blind_event'.split(' ')
export function buildPublic(g,id,text,opts,category,target,data={}){
 const p=g.players[id],r=g.m.landmarks,unit=g.std?60000:10000,N=g.lots.length
 if(!families.includes(category))throw Error('Unmapped public decision: '+category+' '+text)
 if(category==='rent_response'&&id!==g.turn&&g.players[g.turn]&&g.players[g.turn].i===g.turn){
  const bill=g.lot(g.players[g.turn].pos)
  if(bill.owner>=0)data={...data,billTile:bill.i,publicOwner:bill.owner}
 }
 const paths=new Map()
 const actions=opts.map(({value:v})=>{
  let tile=(category==='rent_response'?data.billTile:null)??p.pos,who
  if(category==='remote_route'&&typeof v==='string'||category==='fork'){
   const [n,i]=category==='fork'?[Number(text.match(/(\d+)\s*步/)?.[1]),v]:v.split('/').map(Number)
   if(!paths.has(n))paths.set(n,g.paths(p,n))
   tile=paths.get(n)[i]?.at(-1)??tile
  }
  if(['monster_target','block_dest','sale_choice'].includes(category)&&Number.isInteger(v)&&v>=0)tile=v
  if(['card_target','defense','rent_response'].includes(category))who=Number.isInteger(v)&&v>=0?v:undefined
  else who=category==='block_dest'?target:g.lot(tile).owner
  return {who,tile}
 })
 const v={actions,category}
 publicRows(g,id,text,opts,v,data)
 const z=new Float32Array(256),fees=new Float64Array(N).fill(NaN)
 const fee=t=>{
  const cached=fees[t.i]
  if(cached===cached)return cached
  return fees[t.i]=t.owner<0?0:g.rent(t)
 }
 const positions=g.players.map(q=>q.out?[]:chances(g,q))
 for(const q of g.players){
  const j=(q.i-id+g.players.length)%g.players.length
  for(const c of q.items)if(cards.includes(c))z[14*j+cards.indexOf(c)]+=.2
  z[112+j]=q.pos/N;z[120+j]=(q.from??0)/N
  z[128+j]=(q.block==null?0:(1+q.block)/N)
  z[136+j]=q.reverse==null?0:(q.reverse+1)/N
  z[144+j]=r?g.landmarkIds(q).length/r.required:0
  for(const [step,dist] of positions[q.i].entries()){
   for(const [k,m] of dist){
    const t=g.lot(k),i=152+step*8
    if(q===p){
     if(t.owner>=0&&t.owner!==id&&!g.allied(p,g.players[t.owner]))z[i]+=m*fee(t)/unit
     if(t.owner<0&&t.price)z[i+1]+=m
     if(t.type==='bank')z[i+2]+=m
     if(t.type==='shop')z[i+3]+=m
     if(/^card/.test(t.type))z[i+4]+=m
     if(/^cash/.test(t.type))z[i+5]+=m
     if(r?.sites[t.i])z[i+6]+=m
    }else if(t.owner===id&&!g.allied(q,p))z[i+7]+=m*fee(t)/unit
   }
  }
 }
 for(const k of g.discard)if(cards.includes(k))z[168+cards.indexOf(k)]+=.1
 z[182]=(data.remaining??0)/100;z[183]=(data.eventIn??0)/30;z[184]=(data.pearlStage??0)/3
 z[185]=(data.omenTarget==null?0:(1+data.omenTarget)/N)
 z[186]=(r?.required||0)/8;z[187]=(r?.level||0)/5;z[188]=(r?.days||0)/5
 z[189]=(g.growthEvery||0)/10;z[190]=(g.duel||0)/50;z[191]=+(g.duelRound===0)
 // Spatial moments keep public board changes visible even off the selected path.
 for(let k=0;k<N;k++){
  const t=g.lot(k),i=192+(k%8)*8,w=(k+1)/N/8
  z[i]+=w*(types.indexOf(t.type)+1)/26
  z[i+1]+=w*(t.owner+1)/8;z[i+2]+=w*t.level/5;z[i+3]+=w*fee(t)/unit
  z[i+4]+=w*t.price/unit;z[i+5]+=w*(t.building==='大饭店'?2:+!!t.building)
  z[i+6]+=w*(+!!t.rubble+2*(+!!r?.sites[t.i]));z[i+7]+=w*(g.m.links?.[k]?.length||2)/4
 }
 const common=[]
 for(const q of g.players)for(const c of q.items)if(!cards.includes(c)){
  const fx=g.m.publicEffects?.[c]
  if(!fx)throw Error('Unregistered card '+c)
  effect(common,fx,unit,1+(q.i+g.players.length-id)%g.players.length)
 }
 const clips=(i,x)=>{if(!Number.isFinite(x))throw Error('Input '+i);if(x)common.push(i,x)}
 const limit=g.rentLimit(p)
 clips(672,Number.isFinite(limit)?limit/unit:0);clips(673,+Number.isFinite(limit))
 clips(674,(g.raise||0)/10);clips(675,Number(g.duel>0))
 clips(676,g.bankInterest(p.cash)/unit)
 clips(677,Number(!!g.forecast?.day));clips(678,Number(!!g.m.links))
 clips(679,(g.round-(g.final||0))/100)
 for(const q of g.players){
  const j=(q.i-id+g.players.length)%g.players.length
  clips(680+j,Number((q.jailed>0||q.stay==='jail')));clips(688+j,Number(q.stay==='hospital'))
  clips(696+j,Number(q.stay==='hotel'))
  clips(704+j,(q.heldSince??0)/100)
  clips(712+j,Number(!!q.selfBlock))
  for(const z of g.players)if(z!==q)clips(720+j,g.treatyLeft(q,z)*((z.i-id+g.players.length)%g.players.length+1)/48)
 }
 for(const [k,k2] of cards.entries())clips(728+k,g.cardPrice(k2)/unit)
 clips(742,Number(!!g.players[id].jailed));clips(743,Number(!!p.out))
 const capitals=new Float64Array(g.players.length)
 for(const t of g.lots)if(t.owner>=0)capitals[t.owner]+=g.saleCosts(t).reduce((x,y)=>x+y,0)
 for(const q of g.players){
  const j=(q.i+g.players.length-id)%g.players.length
  const capital=capitals[q.i]
  common.push(640+j,(g.turnOrder.indexOf(q.i)+1)/8,592+j,capital/unit,600+j,(q.slowGuard||0)/5,608+j,(q.borrowed||0)/unit,616+j,Number(!!q.stay))
 }
 for(let k=0;k<g.lots.length;k++){
  const t=g.lot(k)
  if(t.rubble)common.push(624+(k%8),(1+k)/N)
  if(t.amount)common.push(632,t.amount/unit)
  if(!knownTypes.has(t.type)){
   const spec=g.m.publicEffects?.[t.type]
   if(!spec)throw Error('Unregistered tile '+t.type)
   effect(common,spec,unit,(k+1)/N)
  }
 }
 common.push(633,g.players.filter(x=>!x.out).length/8)
 
 for(let k=0;k<z.length;k++)if(z[k])common.push(k+224,z[k])
 for(const [i,a] of actions.entries()){
  const t=g.lot(a.tile),q=g.players[a.who]
  a.public.push(480+families.indexOf(category),1)
  const f=[(t.owner+1)/8,fee(t)/unit,t.level/5,t.price/unit,+!!r?.sites[t.i],(g.m.links?.[a.tile]?.length||2)/4,
   q?((q.i-id+g.players.length)%g.players.length+1)/8:0,q?q.cash/unit:0,category==='coup'?g.coupPrice(t)/unit:0,t.price?g.cost(t)/unit:0,
   +(t.owner===id),+(t.owner<0),+(g.forecast?.event==='水怪'),+(g.forecast?.event==='红色激光'),+(g.forecast?.event==='沙尘暴')]
  for(let j=0;j<f.length;j++)if(f[j])a.public.push(497+j,f[j])
 }
 const schema=g.m.publicEffects||{}
 for(const [i,a] of actions.entries()){
  const t=g.lot(a.tile),q=g.players[a.who],v=opts[i].value
  const features=a.public
  if(category==='shop_offer'&&v)features.push(634,g.cardPrice(v)/unit)
  if(category==='card_target')features.push(635,Number(v===id))
  if(category==='loan')features.push(636,v?money(text)/unit:0)
  if(category==='swap_offer'&&v>=0)features.push(637,g.cardPrice(p.items[v])/unit)
  features.push(638,Number(!!g.final),639,Number(!!r))
  const push=(j,x)=>{if(!Number.isFinite(x))throw Error('Bad public value '+j);if(x)features.push(j,Math.max(-4,Math.min(x,4)))}
  push(512,(g.turnOrder.indexOf(id)+1)/8)
  push(513,(g.turn+1)/8)
  push(514,g.creditLimit/unit);push(515,(g.raise||0)/10)
  push(516,g.mult||1);push(517,g.round/100);push(518,g.duelRound/100)
  push(519,p.cash/unit);push(520,p.debt/unit);push(521,(p.borrowed||0)/unit)
  push(522,(g.players.length)/8);push(523,Number(g.std))
  push(524,t.owner>=0?g.coupPrice(t)/unit:0)
  push(525,t.owner>=0?(g.saleCosts(t).at(-1)||0)/2/unit:0)
  push(526,(p.skip||0)/4);push(527,(p.slow||0)/3)
  push(528,t.type==='prop'?g.group(t).filter(b=>b.owner===id).length/8:0)
  push(529,t.type==='prop'?g.group(t).length/8:0)
  push(530,t.owner>=0?+(g.full(t)):0)
  push(531,q?.out?1:0)
  push(532,typeof v==='string'&&v.includes('/')?Number(v.split('/')[0])/12:0)
  push(533,Number.isInteger(data.publicAttacker)&&data.publicAttacker>=0?((data.publicAttacker-id+g.players.length)%g.players.length+1)/8:0);push(534,Number.isInteger(data.publicOwner)&&data.publicOwner>=0?((data.publicOwner-id+g.players.length)%g.players.length+1)/8:0)
  push(535,Number(t.i!==a.tile))
  if(q)for(const c of [...q.items].sort())if(cards.includes(c))push(536+cards.indexOf(c),.2)
  for(const k of [t.type,v]){
   const fx=schema[k]
   if(fx)effect(features,fx,unit)
  }
  if(!knownTypes.has(t.type)&&!schema[t.type])throw Error('Unknown tile '+t.type)
  if(q&&(category==='card_target'||category==='block_dest')){
   const subject=q
   for(let n=1;n<=3;n++){
    const ps=g.paths(subject,n)
    for(const path of ps){
     const b=g.lot(path.at(-1)),k=550+(n-1)*4
     push(k,+(b.owner===id)/ps.length);push(k+1,fee(b)/unit/ps.length)
     push(k+2,+!!r?.sites[b.i]/ps.length);push(k+3,+(b.owner<0&&b.price>0)/ps.length)
    }
   }
  }
  const next=t.price&&['buy','build','construct'].includes(category)&&v?g.rent(t.type==='big'&&category==='construct'?{...t,building:v}:t,1,id,category==='buy'?0:t.level+1):0
  push(562,next/unit);push(563,(t.group!=null?1:0))
  push(564,Number(t.i===data.omenTarget))
  push(565,Number(g.m.landmarks?.sites?.[t.i]!=null))
  push(648,t.owner>=0?(t.owner+1)/8:0)
  push(649,(t.type==='util'?g.rent(t,7):fee(t))/unit)
  push(650,t.owner>=0?g.rent(t,1,t.owner,0)/unit:0)
  push(651,Number(a.tile===p.pos))
  push(652,(g.index||0)/10);push(653,Number(data.publicAttacker===v))
  push(654,category==='sale_choice'?money(data.title)/unit:0)
  push(655,Number(v===-1))
  const using=cards.findIndex(c=>text.startsWith(CARD_NAMES[c]+' ·'))
  if(using>=0)push(656+using,1)
  if(category==='fork'||category==='remote_route'){
   const steps=category==='fork'?Number(text.match(/(\d+)\s*步/)?.[1]):Number(String(v).split('/')[0])
   push(670,steps/12)
  }
  if(category==='monster_target')push(671,fee(t)/unit)
  push(566,Number(!!p.selfBlock));push(567,(g.maxLevel||0)/5)
 }
 memoryInputs(g,id,common,actions)
 return {actions,common}
}
const dimension=744
const effects='cash cost draw buy sell rent fee move skip card shop tax bank teleport level credit debt shield event chance bonus loss value turns'.split(' ')
function effect(out,node,unit,mass=1){
 if(Array.isArray(node)){
  const sum=node.reduce((n,x)=>n+x.probability,0)
  if(Math.abs(sum-1)>1e-8||!Number.isFinite(sum))throw Error('Invalid public probabilities')
  for(const x of node)effect(out,x.effects,unit,mass*x.probability)
 }else for(const [k,v] of Object.entries(node)){
  const i=effects.indexOf(k)
  if(i<0||!Number.isFinite(v))throw Error('Unknown public effect '+k)
  out.push(568+i,mass*v/(['cash','cost','rent','fee','tax','debt','credit','bonus','loss'].includes(k)?unit:1))
 }
}
export function hints(g,data={},strategy={}){
 const f=g.forecast
 const h={title:data.title,shop:data.shop,stock:data.shop?data.stock:undefined,publicAttacker:strategy?.attacker,publicOwner:strategy?.owner}
 // Compute only quantities already visible in the client snapshot.
 h.remaining=g.pile.length
 if(g.mode==='std')h.pearlStage=g.laserDay===g.round?3:f?.event==='红色激光'?2:g.nextEvent===g.round+2&&g.lots.some(t=>t.owner>=0&&t.level>0)?1:0
 if(g.mode==='venice'||g.mode==='dubai')h.eventIn=f?.day?f.day-g.round:g.nextEvent>g.round&&g.nextEvent-g.round<=3?g.nextEvent-g.round:0
 if(g.mode==='venice'&&f)h.omenTarget=g.omenTarget
 return h
}
// Never classify a seat by its display name. Retain engine IDs for execution.
export function seatMenu(text,opts){
 if(!text.includes(' · 选择对象')&&!text.includes(' · 选择对手'))return opts
 return opts.map(x=>Number.isInteger(x.value)&&x.value>=0?{...x,label:'seat'}:x)
}
// Retain the public amount and decision kind, never user-provided prefixes.
export function promptOnly(text){
 const rent=text.lastIndexOf('租金 ')
 if(rent>=0&&text.includes(' 的')&&text.includes('$'))return '租金 '+text.slice(rent+3)
 if(text.startsWith('路障 · 选择')&&text.endsWith('前方的格子'))return '路障 · 选择前方的格子'
 const jail=text.lastIndexOf(' · 坐牢')
 if(jail>0&&(text.includes(' 陷害你')||text.includes(' 嫁祸给你')))return text.slice(jail+3)
 return text
}
