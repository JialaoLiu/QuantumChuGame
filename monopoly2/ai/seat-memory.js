// Short memory of each seat's public choices, fed to the wide policy.
import fs from 'node:fs'
import { decisionCategory } from './features.js'
const W=JSON.parse(fs.readFileSync(new URL('./models/seats.json',import.meta.url),'utf8'))
// Use only observable commitments. Ignore private offers, cancellations and menu order.
const cards='block slow reverse steal free pardon remote redirect revenge ally equal coup frame monster'.split(' ')
function event(g,id,cat,v){
 const p=g.players[id]
 let c=-1
 if(cat==='roll_menu')c=cards.includes(v)?1:0
 if(cat==='buy'&&v)c=2
 if(['build','construct'].includes(cat)&&v)c=3
 if(cat==='fork')c=4
 if(cat==='card_target'&&Number.isInteger(v)&&v>=0)c=v===id?5:6
 if(cat==='rent_response')c=v===-1?7:8
 if(cat==='sale_choice'&&Number.isInteger(v)&&v>=0)c=9
 if(cat==='defense'&&v)c=10
 if(cat==='loan'&&v===1)c=11
 if(c<0)return
 const unit=g.std?60000:10000
 return [c,Math.max(-2,Math.min(2,p.cash/unit)),Math.min(2,(p.debt||0)/unit),p.items.length/5,+!!g.final,Math.min(1,g.round/80),g.players.filter(q=>!q.out).length/8]
}
const games=new WeakMap(),sig=x=>1/(1+Math.exp(-x))
const H=10
function linear(a,w,n,j){
 let y=w[a.length*n+j]
 for(let i=0;i<a.length;i++)y+=a[i]*w[i*n+j]
 return y
}
function record(g,id,cat,v){
 const x=event(g,id,cat,v)
 if(!x)return
 let seats=games.get(g)
 if(!seats)games.set(g,seats=[])
 const prev=seats[id],a=new Float64Array(28),h=new Float64Array(H),z=new Float64Array(H)
 a[x[0]]=1
 for(let i=1;i<x.length;i++)a[11+i]=x[i]
 if(prev)a.set(prev.h,18)
 for(let j=0;j<H;j++){
  z[j]=sig(linear(a,W.z,H,j))
  h[j]=a[j+18]*sig(linear(a,W.r,H,j))
 }
 a.set(h,18)
 for(let j=0;j<H;j++)h[j]=z[j]*(prev?.h[j]||0)+(1-z[j])*Math.tanh(linear(a,W.n,H,j))
 const p=new Float64Array(14)
 let total=0
 for(let j=0;j<12;j++)total+=p[j]=Math.exp(linear(h,W.o,14,j))
 for(let j=0;j<12;j++)p[j]/=total
 for(let j=12;j<14;j++)p[j]=sig(linear(h,W.o,14,j))
 seats[id]={p,h,n:1+(prev?.n||0)}
}
export function memoryInputs(g,id,common,actions){
 const s=games.get(g)
 // The four original maps use no extension effects. Give custom effect maps
 // exclusive use of their reserved bank; never alias an active rule.
 if(!s||Object.keys(g.m.publicEffects||{}).length)return
 let n=0,peak=0,risk=0,avg=0,draw=0
 for(const q of g.players){
  if(q.i===id||q.out)continue
  const t=s[q.i];if(!t)continue
  const c=Math.min(1,t.n/10),p=t.p
  peak=Math.max(peak,c*p[12]);risk+=c*p[13];avg+=c*p[12];draw+=c*p[1];n++
 }
 if(!n)return
 common.push(568,peak,569,risk/n,570,avg/n,571,draw/n)
 for(const a of actions){
  const t=s[a.who]
  if(!t||a.who===id||g.players[a.who]?.out)continue
  const c=Math.min(1,t.n/10)
  for(let j=0;j<14;j++)a.public.push(572+j,c*t.p[j])
  for(let j=0;j<6;j++)a.public.push(586+j,c*t.h[j])
 }
}
export function rememberChoice(g,id,text,options,data,value){
 const legal=data.routes?[...data.routes.map(r=>({label:r.steps+'步',value:r.key})),{label:'取消',value:0}]:options.map(([label,v])=>({label:String(label),value:v}))
 record(g,id,decisionCategory(g,id,text,legal),value)
}
