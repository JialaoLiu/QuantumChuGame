// Wide policy used by Super Autoplay on maps whose model stores `wp` weights.
import { createHash } from 'node:crypto'
import { decisionCategory } from './features.js'
import { promptOnly, seatMenu, buildPublic, hints } from './public-view.js'
const keys=['block','slow','reverse','steal','free','pardon','remote','redirect','revenge','ally','equal','coup','frame','monster'];
const clip=(x,n=4)=>Math.max(-n,Math.min(n,Number.isFinite(x)?x:0));
function bucket(s,n){return createHash('sha256').update(String(s)).digest()[0]%n;}
export function observe(g,id,text,options,view){
 const p=g.players[id],players=g.players,counts=Array.from({length:players.length},()=>[0,0,0]);
 let plots=0,empty=0;
 const seen=new Set();
 for(const t of g.lots){
  const root=g.lot(t.i);if(root.i!==t.i||seen.has(t.i)||!t.price)continue;
  seen.add(t.i);plots++;
  if(t.owner<0){empty++;continue;}
  const c=counts[t.owner];if(c){c[0]++;c[1]+=t.level;c[2]+=Number(!!g.m.landmarks?.sites[t.i]);}
 }
 const scale=g.std?60000:10000,r=g.m.landmarks;
 const state=[1,clip(g.round/100),clip(g.duelRound/100),clip(Math.max(0,g.duelRound-g.round)/60),
  +!!g.duel,+!!g.std,players.filter(q=>!q.out).length/8,players.length/8,
  clip((p.debt||0)/scale),clip(p.cash/scale),g.lots.length/200,empty/Math.max(1,plots),
  counts[id][2]/Math.max(1,r?.required||1),counts[id][1]/20,clip(g.mult||1)/4,(p.skip||0)/4];
 for(let j=0;j<8;j++){
  const q=players[(id+j)%players.length];
  state.push(...(j<players.length?[+!q.out,clip(q.cash/scale),q.pos/Math.max(1,g.lots.length),counts[q.i][0]/12]:[0,0,0,0]));
 }
 const hand=Array(14).fill(0);
 for(const card of p.items){const i=keys.indexOf(card);if(i>=0)hand[i]++;}
 state.push(...hand.map(n=>n/5),counts[id][2]/6,clip(counts[id][1]/30));
 if(state.length!==64)throw Error('State dimension');
 text=promptOnly(text)
 const cat=decisionCategory(g,id,text,seatMenu(text,options))
 const seats=['card_target','defense','rent_response'].includes(cat)
 const wealth=seats?players.map(q=>g.worth(q)):null
 const lower=String(text||'');
 const actions=options.map(({label,value},i)=>{
  const numeric=typeof value==='number'&&Number.isFinite(value),q=numeric&&['card_target','defense','rent_response'].includes(cat)?players[value]:null;
  const t=['sale_choice','monster_target','block_dest'].includes(cat)&&numeric&&Number.isInteger(value)&&value>=0&&value<g.lots.length?g.lot(value):null;
  const a=[1,+numeric,+!!value,+!(value),numeric?clip(value/100):0,typeof value==='string'?1:0,
   options.length>1?0.5:0,options.length/20,
   q?clip(q.cash/scale):0,q?q.pos/Math.max(1,g.lots.length):0,q?counts[q.i][0]/12:0,
   t?clip(t.price/scale):0,t?t.level/5:0,t?+(t.owner===id):0,t?+(t.owner<0):0,
   t?+!!r?.sites[t.i]:0,+(value===1),typeof value==='string'?String(value).length/32:0,
   +lower.includes('遥控'),+lower.includes('盖'),...Array(4).fill(0)];
  if(seats){
   const rel=q?(q.i-id+players.length)%players.length:-1
   a[2]=+!!q;a[3]=+(value===-1);a[4]=(rel+1)/8;a[16]=+(rel===0)
   if(q){
    const ahead=wealth.reduce((n,x,j)=>n+Number(!players[j].out&&x>wealth[q.i]),0)
    a[20]=clip(wealth[q.i]/scale);a[21]=(ahead+1)/8;a[22]=+(ahead===0);a[23]=+(q.i===id)
   }else a[20+bucket(cat+'|'+String(value),4)]=1
  }else if(cat==='swap_offer'){
   a[2]=+(value>=0);a[3]=+(value<0);a[4]=0;a[16]=0
   a[20+bucket('swap|'+(value<0?'none':p.items[value]),4)]=1
  }else a[20+bucket(String(label)+'|'+String(value),4)]=1;
  if(a.length!==24)throw Error('Action dimension');
  return a;
 });
 const ext=buildPublic(g,id,text,options,cat,view.target,view)
 return {state,actions,ext,cat};
}

function project(h,w,a){
 const width=h.length
 for(let i=0;i<a.length;i+=2){
  const k=a[i]*width,v=a[i+1]
  for(let j=0;j<width;j++)h[j]+=v*w[k+j]
 }
}
function score(w,x,common,extra){
 const H=w.wp.length,h=new Float64Array(H)
 for(let j=0;j<H;j++){let z=w.b1[j];for(let i=0;i<x.length;i++)z+=x[i]*w.w1[i*H+j];h[j]=z}
 project(h,w.pub,common);project(h,w.pub,extra)
 let z=w.bp[0]
 for(let j=0;j<H;j++)z+=Math.tanh(h[j])*w.wp[j]
 return z
}
const order=o=>JSON.stringify([typeof o.value,o.value,String(o.label??'')])
export function widePick(model,g,id,text,legal,data,context,indices){
 if(indices.length===1)return legal[indices[0]].value
 const view={...hints(g,data,context),fullMenu:legal,target:context?.blockTarget?.i}
 const {state,actions,ext}=observe(g,id,text,legal,view)
 const key=new Map(indices.map(i=>[i,order(legal[i])]))
 const sorted=[...indices].sort((a,b)=>key.get(a)<key.get(b)?-1:key.get(a)>key.get(b)?1:0)
 let best=-Infinity,pick
 for(const i of sorted){
  const z=score(model,state.concat(actions[i]),ext.common,ext.actions[i].public)
  if(!Number.isFinite(z))throw Error('Invalid wide policy score')
  if(z>best){best=z;pick=i}
 }
 return legal[pick].value
}
