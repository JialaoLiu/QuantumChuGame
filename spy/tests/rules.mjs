import assert from 'node:assert/strict'
import {load,seed,source} from './load.mjs'
const {MAPS,match,series,patrol,wrap}=load()
const tick=(g,n,cmd={})=>{for(let j=0;j<n;j++)g.step(1/30,cmd)}
// 新版动物园在旧原点旁放了景观石；规则用例改在一处空地按相同相对站位执行。
const origin=map=>({beach:{x:-2.5,z:0},zoo:{x:6,z:-4}}[map.key]??{x:0,z:0})
const spot=(map,x,z)=>{const o=origin(map);return {x:o.x+x,z:o.z+z}}
function fixture(map=MAPS[0]){
const g=match(map,Array.from({length:5},(_,i)=>i),seed(543),{n:5,guards:[0],coop:false,scores:[0,0,0,0,0]})
for(const p of g.ppl)Object.assign(p,{human:true,x:10,z:-1,out:p.id>5||p.id===3||p.id===4})
Object.assign(g.ppl[0],{...origin(map),yaw:0})
Object.assign(g.ppl[1],spot(map,0,1.5))
// 新版教室在右侧放了柜子；把旁观者放在左侧，仍检验六图同一视线可见性。
Object.assign(g.ppl[5],spot(map,-1.42,1.5))
return g
}
for(const map of MAPS){
const g=fixture(map),[a,b,c]=g.ppl
const v=g.observe(0)
assert.equal(v.ppl.length,2)
for(const p of v.ppl)for(const key of ['name','spy','human','done','id','dest','brain','wait','gas','hold'])assert(!Object.hasOwn(p,key))
assert(!Object.hasOwn(v,'ghosts'))
assert.equal(g.observe(1).ppl.find(p=>p.token===b.token).name,1)
const cmd=patrol(structuredClone(v),{},map,seed(32),1/30)
Object.assign(b,{human:false,spy:false,done:[1,2],gas:2})
Object.assign(g.ppl[5],{spy:true,human:false})
// With identical visible poses the underlying role must remain private.
assert.deepEqual(g.observe(0),v)
assert.deepEqual(patrol(g.observe(0),{},map,seed(32),1/30),cmd)
Object.assign(b,{human:true,spy:true,done:[],gas:0})
Object.assign(g.ppl[5],{spy:false,human:true})
tick(g,1,{1:{gas:true}})
assert.equal(g.scores[1],1);assert.equal(g.observe(0).smoke.length,0)
assert.equal(g.observe(0).events[0].kind,'gas')
tick(g,45,{1:{gas:true}})
assert.equal(g.observe(0).smoke.length,1);assert.equal(g.scores[1],1)
tick(g,7,{0:{use:true}})
assert.equal(g.scores[0],20);assert(b.down)
tick(g,30)
Object.assign(c,{x:b.x+1,z:b.z})
tick(g,89,{2:{use:true}});tick(g,1)
assert(b.down);assert.equal(c.hold,0)
tick(g,90,{2:{use:true}})
assert(!b.down&&b.shield>2.9)
Object.assign(a,{x:b.x,z:b.z-1.5})
tick(g,7,{0:{use:true}});assert(!b.down)
tick(g,94);tick(g,7,{0:{use:true}})
assert(b.down);assert.equal(g.scores[0],20)
const h=fixture(map)
Object.assign(h.ppl[1],spot(map,12,0))
Object.assign(h.ppl[5],spot(map,0,1))
tick(h,6,{0:{use:true}});tick(h,1,{1:{gas:true}})
assert.equal(h.ppl[0].cool,3);assert.equal(h.scores[0],-5);assert.equal(h.scores[1],0)
tick(h,91);tick(h,7,{0:{use:true}});assert.equal(h.ppl[0].cool,4)
assert(h.observe(0).changed.every(t=>t===null))
for(const q of map.st){
Object.assign(h.ppl[1],q.slots[0])
tick(h,74,{1:{use:true}});tick(h,1)
assert.equal(h.ppl[1].hold,0);assert.equal(h.observe(0).changed[q.id],null);tick(h,75,{1:{use:true}})
assert(h.ppl[1].done.includes(q.id))
assert.equal(h.observe(0).changed[q.id],h.t)
assert.deepEqual(h.observe(0).changed,h.observe(1).changed)
}
tick(h,220)
assert.equal(h.observe(0).alarms.length,0)
assert(h.observe(0).changed.some(t=>t===null))
assert(fixture(map).observe(0).changed.every(t=>t===null))
tick(h,80,{1:{use:true}});assert.equal(h.scores[1],55)
Object.assign(h.ppl[1],map.doors[0]);tick(h,1);assert.equal(h.scores[1],75)
}
for(let n=2;n<=8;n++){
const rounds=series(n,false,seed(n))
assert.equal(new Set(rounds.flatMap(o=>o.guards).filter(id=>id<n)).size,n)
for(let j=1;j<rounds.length;j++){assert.notEqual(rounds[j].map,rounds[j-1].map);assert.equal(rounds[j].scores,rounds[0].scores)}
}
for(const coop of [false,true]){
const r=seed(23),rounds=series(5,coop,r)
for(const opt of rounds){
const g=match(MAPS[opt.map%MAPS.length],[],r,opt)
tick(g,Math.ceil(g.deadline*30)+2)
assert(g.over);assert.equal(g.scores,opt.scores)
}
console.log(coop?'coop':'versus',rounds[0].scores)
}

// A stationary player must not be able to seal an entrance or a task.
for(const map of MAPS){
 for(const [j,q] of [...map.doors,...map.st].entries()){
  const door=j<2,d=door?q:q.slots[0]
  const base=door?j?Math.PI:Math.PI/2:Math.atan2(d.x-q.x,d.z-q.z)
  // 新场景的家具变多，正面被挡时可从其他方向绕到同一交互点；静止玩家不应封死全部方向。
  let passed=false,sawOverlap=false
  for(let turn=0;turn<16&&!passed;turn++){
   const g=match(map,[0,1],seed(12),{n:2,guards:[0],scores:[0,0]})
   g.ppl.slice(2).forEach(p=>p.out=true)
   const [a,b]=g.ppl
   Object.assign(a,{x:d.x+(j===0?.6:0),z:d.z-(j===1?.6:0)})
   const yaw=base+turn*Math.PI/8
   Object.assign(b,{x:a.x+1.55*Math.sin(yaw),z:a.z+1.55*Math.cos(yaw),done:door?[1,2,3]:[]})
   for(let i=0;i<240&&!g.over;i++){
    g.step(1/30,{1:{x:q.x-b.x,z:q.z-b.z,use:true}})
    if(!b.out&&Math.hypot(a.x-b.x,a.z-b.z)<=1.24)sawOverlap=true
   }
   passed=door?g.esc===1:b.done.includes(q.id)
  }
  assert(!sawOverlap,`${map.key} ${door?'door':'task'} ${q.id??''} overlapped stationary player`)
  assert(passed,`${map.key} ${door?'door':'task'} ${q.id??''} was sealed from every approach`)
 }
 const g=fixture(map)
 tick(g,5400,{1:{gas:true}})
 assert.equal(g.stats.gas,5)
 assert.equal(g.scores[1],5)
 const h=fixture(map)
 tick(h,7,{0:{yaw:Math.PI,use:true}})
 assert.equal(h.events[0].kind,'swish')
 assert.equal(h.scores[0],0)
 tick(h,14,{0:{yaw:0,use:true}})
 assert(!h.ppl[1].down)
 tick(h,10,{0:{yaw:0,use:true}})
 assert(h.ppl[1].down)
 tick(h,25)
 const ghost=h.ppl[1].ghost
 let nearest=10
 for(let i=0;i<60;i++){
 tick(h,1,{1:{z:-1,gas:true}})
 nearest=Math.min(nearest,Math.hypot(ghost.x-h.ppl[0].x,ghost.z-h.ppl[0].z))
 }
 assert(nearest<.11&&ghost.z<h.ppl[0].z)
 assert.equal(h.scores[1],0)
 const stunned=fixture(map)
 Object.assign(stunned.ppl[1],spot(map,-7,2))
 Object.assign(stunned.ppl[5],spot(map,0,1.6))
 tick(stunned,7,{0:{use:true}})
 tick(stunned,89,{0:{use:true,x:1,yaw:2}})
 assert.equal(stunned.scores[0],-5)
 assert.equal(stunned.ppl[0].x,origin(map).x)
 assert(stunned.ppl[0].cool>0)
 const far=fixture(map)
 Object.assign(far.ppl[1],spot(map,-13,2))
 tick(far,301,{1:{gas:true}})
 assert.equal(far.scores[1],0)
 const tapping=fixture(map)
 Object.assign(tapping.ppl[1],map.st[0].slots[0])
 for(let j=0;j<160;j++)tick(tapping,1,{1:{use:j%2===0}})
 assert.equal(tapping.scores[1],0)
 tick(tapping,600,{1:{use:true}})
 assert.equal(tapping.scores[1],10)
 const replay=seed(239),crowd=match(map,[],replay,series(8,true,replay,0)[0])
 for(let i=0;i<1900&&!crowd.over;i++){
 tick(crowd,1)
 for(const p of crowd.ppl)if(!p.out&&!p.down){
 assert(Math.abs(p.x)<=map.halfX-.59&&Math.abs(p.z)<=map.halfZ-.59)
 for(const o of map.fixtures)assert(Math.abs(p.x-o.x)>o.w||Math.abs(p.z-o.z)>o.d)
 }
 }
}
for(const map of MAPS){
 const look=fixture(map),[guard,player]=look.ppl,shopper=look.ppl[5]
 Object.assign(player,{yaw:Math.PI,z:origin(map).z+2.2})
 Object.assign(shopper,{yaw:Math.PI,z:origin(map).z+2.2})
 tick(look,1,{1:{yaw:Math.PI},5:{yaw:Math.PI}})
 tick(look,1,{1:{yaw:Math.PI+.4},5:{yaw:Math.PI+.4}})
 const face=()=>look.observe(0).ppl.find(p=>p.token===player.token)
 assert(face().eye>.4)
 assert.equal(shopper.eye,0)
 assert(!patrol(look.observe(0),{},map,seed(32),1/30).use)
 player.z=origin(map).z+6
 assert.equal(face()?.eye??0,0)
 player.z=origin(map).z+3.7;shopper.x=origin(map).x
 assert.equal(face()?.eye??0,0)
 shopper.x=origin(map).x+2;player.yaw=0
 assert.equal(face()?.eye??0,0)
 for(const s of map.st){
 for(const slot of s.slots){
 const g=fixture(map),b=g.ppl[1]
 Object.assign(b,slot)
 tick(g,40,{1:{use:true}})
 assert(b.hold>1)
 b.x+=Math.sign(slot.x-s.x)*.48
 b.z+=Math.sign(slot.z-s.z)*.48
 tick(g,35,{1:{use:true}})
 assert.deepEqual(b.done,[s.id])
 }
 }
 for(const side of [-1,1]){
 const g=fixture(map),s=map.st[0]
 Object.assign(g.ppl[1],{x:s.x+side*(s.w+.62),z:s.z})
 tick(g,75,{1:{use:true}})
 assert.equal(g.scores[1],10)
 }
 const extra=fixture(map)
 for(const id of [0,1,4,6]){
 Object.assign(extra.ppl[1],map.st[id].slots[0])
 tick(extra,75,{1:{use:true}})
 tick(extra,1)
 }
 assert.equal(extra.scores[1],35)
 const g=match(map,[0,1],seed(34),{n:1,guards:[1],coop:true,scores:[0]})
 g.ppl.slice(2).forEach(p=>p.out=true)
 g.ppl[0].done.push(1,2)
 Object.assign(g.ppl[0],map.st[0].slots[0])
 tick(g,75,{0:{use:true}})
 assert(g.closing&&g.left===40&&g.events.filter(e=>e.kind==='closing').length===1)
 const {x,z}=g.ppl[0]
 Object.assign(g.ppl[1],{x:x+2,z})
 tick(g,1199,{0:{gas:true,use:true}})
 assert.equal(g.scores[0],10)
 assert.equal(g.over,null)
 Object.assign(g.ppl[0],map.doors[0])
 tick(g,1)
 assert.equal(g.over,'guard')
 assert.equal(g.esc,0)
}
// Two players finishing on the same tick cannot both damage or score a fixture.
for(const coop of [false,true]){
 const g=match(MAPS[0],Array.from({length:40},(_,i)=>i),seed(41),{n:5,coop,guards:[4],scores:Array(5).fill(0)})
 const [a,b]=g.ppl,q=MAPS[0].st[0]
 for(const p of g.ppl.slice(5))p.out=true
 Object.assign(a,q.slots[0]);Object.assign(b,q.slots[2])
 tick(g,75,{0:{use:true},1:{use:true}})
 assert.equal(g.scores[0]+g.scores[1],10)
 assert(!g.observe(1).me.available.includes(0))
 assert(!g.observe(1).me.job)
 tick(g,720,{1:{use:true}})
 assert.equal(g.observe(1).cleaning[0].id,0)
 assert.equal(g.scores[1],0)
 tick(g,30)
 assert.equal(g.changed[0],null)
 assert(!g.observe(0).me.available.includes(0))
 if(!coop){
  assert(g.observe(1).me.available.includes(0))
  tick(g,75,{1:{use:true}})
  assert.equal(g.scores[1],10)
 }
}
// Escape, aim and wait for the tomato to land. A second ghost cannot chain throws.
{
 const g=fixture(MAPS[0]),[guard,a,b]=g.ppl
 Object.assign(a,MAPS[0].doors[0],{done:[0,1,2]})
 tick(g,1)
 assert(a.out&&g.observe(1).ghosts.find(p=>p.mine&&p.hair===a.hair))
 const before=g.scores[1]
 tick(g,5,{1:{x:1}})
 assert.equal(g.observe(1).me.x,a.ghost.x)
 Object.assign(a.ghost,{x:0,z:.8})
 assert.equal(g.observe(1).me.haunt,guard.token)
 tick(g,1,{1:{use:true,yaw:Math.PI}})
 assert.equal(guard.blind,0)
 assert.equal(g.observe(1).shots.length,1)
 tick(g,11)
 assert.equal(g.events[0].kind,'splat')
 assert.equal(guard.blind,2)
 assert.equal(g.observe(0).ppl.length,0)
 assert(!g.observe(0).ghosts)
 Object.assign(b,{down:true,born:g.t,fall:1,ghost:{x:0,z:.9}})
 tick(g,63)
 assert.equal(guard.blind,0)
 assert.notEqual(g.observe(2).me.haunt,guard.token)
 Object.assign(g.ppl[5],{x:1.6,z:.9})
 tick(g,1,{2:{use:true,yaw:Math.PI}})
 assert.equal(b.cool,0)
 tick(g,1,{2:{use:true,yaw:Math.PI/2}})
 assert(!g.ppl[5].fright)
 tick(g,12)
 assert(g.ppl[5].fright>1)
 assert.equal(g.scores[1],before)
 tick(g,151)
 assert.notEqual(g.observe(1).me.haunt,guard.token)
 tick(g,90)
 assert.equal(g.observe(1).me.haunt,guard.token)
}
// Check every scheduled note, including the last beat of each tune.
{
 const {scores,songBeats,waltz}=Function('playSample','musicBus',source('score')+';return {scores,songBeats,waltz}')(
  (key,n,v,t,d)=>assert([n,v,t,d].every(Number.isFinite)),{})
 assert.equal(scores.length,3)
 assert(songBeats*.43>180)
 for(let i=0;i<songBeats*scores.length;i++)waltz(i*.43,i,.43,1)
 assert(!/createOscillator|speechSynthesis|createBuffer\(/.test(source('sound')))
 const r=seed(42),g=match(MAPS[0],[],r,series(5,false,r,0)[0])
 assert.equal(g.ppl.filter(p=>!p.guard&&!p.spy).length,30)
}
// Reproduce a congested eight-player round, ignoring deliberate stops and stun.
for(const [team,key] of [[true,2272],[false,2291],[false,2277],[true,2288]]){
 const r=seed(key),opt=series(8,team,r,0)[0]
 const g=match(MAPS[0],[],r,opt)
 assert.equal(g.ppl.length-g.ppl.filter(p=>p.guard||p.spy).length,34)
 const anchors=new Map()
 for(let i=0;i<g.deadline*30+2&&!g.over;i++){
 tick(g,1)
 for(const p of g.ppl){
 const a=anchors.get(p)
 if(!a||!p.mv||p.down||p.out||p.hold||p.stun&&p.cool||Math.hypot(p.x-a.x,p.z-a.z)>.25)anchors.set(p,{x:p.x,z:p.z,t:g.t})
 else assert(g.t-a.t<1.0001)
 }
 }
 assert(g.over)
}
// A soul follows its own camera smoothly behind the avatar, faces the throw target, starts the tomato at its hand,
// and hands that same heading back to the body when revived.
{
 const map=MAPS[0],g=match(map,[0,1,2],seed(77),{n:5,guards:[0],coop:false,scores:[0,0,0,0,0]})
 g.ppl.slice(3).forEach(p=>p.out=true)
 const [guard,spy,waker]=g.ppl
 Object.assign(spy,{x:0,z:0,yaw:Math.PI});guard.x=0;guard.z=1.46;guard.yaw=Math.PI
 tick(g,8,{0:{use:true,yaw:Math.PI,pitch:.11}})
 assert(spy.down&&spy.ghost)
 assert.equal(spy.ghost.yaw,Math.PI)
 const look=0;tick(g,1,{1:{yaw:look}})
 assert(Math.abs(wrap(spy.ghost.yaw-look))>.75,'soul should not snap instantly')
 tick(g,4,{1:{yaw:look}})
 assert(Math.abs(wrap(spy.ghost.yaw-look))<.1,'soul should reach camera heading in about 0.15s')
 const seenByGuard=g.observe(0).ghosts.find(q=>q.key===spy.token)
 assert.equal(seenByGuard.yaw,spy.ghost.yaw)
 assert(!Object.hasOwn(seenByGuard,'id')&&!Object.hasOwn(seenByGuard,'name')&&seenByGuard.mine===false)
 assert.equal(g.observe(2).ghosts.find(q=>q.id===1).yaw,spy.ghost.yaw)
 tick(g,24,{1:{yaw:look}})
 Object.assign(guard,{x:0,z:2,yaw:Math.PI,stun:false,cool:0,swing:0});Object.assign(spy,{x:0,z:0,fall:1,launch:{x:0,z:0},ghost:{x:0,z:0,yaw:look,mv:0,ph:0,cast:-1}});spy.cool=0;spy.release=false
 tick(g,1,{1:{use:true,yaw:look,target:guard.token}})
 const shot=g.observe(0).shots[0]
 assert(shot,'soul should launch a tomato at its target')
 assert(shot.x<-.5&&shot.z>.2&&shot.y>1.65,'tomato starts at the throwing hand')
 assert.equal(spy.ghost.cast,g.t)
 assert(Math.abs(wrap(spy.ghost.yaw-look))<.08)
 const beforeWake=spy.ghost.yaw
 Object.assign(waker,{x:.5,z:.2,yaw:0,down:false,out:false});guard.pending=false;guard.swing=0;guard.cool=2
 tick(g,92,{2:{use:true,yaw:0}})
 assert(!spy.down&&!spy.ghost&&spy.shield>0,'soul returns to body')
 assert(Math.abs(wrap(spy.yaw-beforeWake))<1e-6,'revived body keeps the direction the soul was looking')
}
console.log('Passed')