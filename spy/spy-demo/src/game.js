const TAU = Math.PI * 2,
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function clearance(p,o){
 const x=Math.max(0,Math.abs(p.x-o.x)-o.w),z=Math.max(0,Math.abs(p.z-o.z)-o.d)
 return Math.sqrt(x*x+z*z)
}
const navCache = new WeakMap();
function navigation(map) {
  if (navCache.has(map)) return navCache.get(map);
  const {halfX,halfZ}=map,cols=halfX*4+1,rows=halfZ*4+1
  const points = [],
    grid = [],
    paths = new Map();
  for (let i = 0; i < cols * rows; i++) {
    const p = { x: (i % cols) * 0.5 - halfX, z: Math.floor(i / cols) * 0.5 - halfZ, i };
    if (Math.abs(p.x)<=halfX-.6&&Math.abs(p.z)<=halfZ-.6&&map.fixtures.every(o=>clearance(p,o)>.592)) {
      points.push(p);
      grid[i] = p;
    }
  }
  for (const p of points)
    p.edges = [1, -1, cols,-cols,cols-1,1-cols,1+cols,-1-cols].map((j) => grid[p.i + j]).filter((q) => q && dist(p, q) < 1);
  function nearest(p) {
    const k = Math.round(p.x * 2) + halfX*2 + cols * (Math.round(p.z * 2) + halfZ*2);
    if (grid[k]) return grid[k];
    let best,
      d = 99;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const q = grid[k + cols * i + j];
        if (q && dist(p, q) < d) {
          d = dist(p, q);
          best = q;
        }
      }
    return best || points[0];
  }
  function direct(p,q){
    const dx=q.x-p.x,dz=q.z-p.z
    for(const o of map.fixtures){
      const x=o.x-p.x,z=o.z-p.z,w=o.w+.62,d=o.d+.62
      if(Math.abs(x-dx*.5)>w+Math.abs(dx)*.5||Math.abs(z-dz*.5)>d+Math.abs(dz)*.5)continue
      if(!dx||!dz)return false
      const tx=x/dx,tz=z/dz,wx=w/Math.abs(dx),wz=d/Math.abs(dz)
      if(Math.abs(tx-tz)<=wx+wz)return false
    }
    return true
  }
  function route(p, q) {
    if (dist(p, q) < 0.85) return q;
    // Skip the full flow field for an unobstructed straight aisle.
    if(!p.spy&&!p.guard&&direct(p,q))return q
    const a = nearest(p),
      b = nearest(q);
    if (!paths.has(b)) {
      const field = new Int16Array(cols*rows).fill(-1),
        queue = [b];
      field[b.i] = b.i;
      for (const n of queue)
        for (const e of n.edges)
          if (field[e.i] < 0) {
            field[e.i] = n.i;
            queue.push(e);
          }
      if(paths.size>=128)paths.delete(paths.keys().next().value)
      paths.set(b, field);
    }
    if(a===b)return q
    const field=paths.get(b),first=grid[field[a.i]]
    if(!first)return q
    const next=grid[field[first.i]]
    if(!next||next===b&&dist(p,q)<1.3)return next===b?q:first
    const mid={x:(next.x+p.x)/2,z:(next.z+p.z)/2}
    return map.fixtures.some(o=>clearance(mid,o)<.63)?first:next
  }
  const data = { points, route };
  navCache.set(map, data);
  return data;
}
const dist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2), angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const closest=(a,list)=>list.reduce((b,c)=>!b||dist(a,c)<dist(a,b)?c:b,null)
const live=p=>!p.down&&!p.out
function shuffle(list,r){
for(let i=list.length-1;i;i--){const j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
return list
}
function series(n,coop,r=Math.random,first=Math.floor(r()*6)){
const order=shuffle(Array.from({length:n},(_,i)=>i),r),scores=Array(n).fill(0),rounds=[]
for(let i=0;i<(coop?1:n);i+=n>=6?2:1){
const guards=coop?[n,...(n>=6?[n+1]:[])]:order.slice(i,i+(n>=6?2:1))
if(!coop&&n===7&&guards.length===1)guards.push(n)
rounds.push({n,guards,coop,scores,map:first})
first=(first+1+Math.floor(r()*5))%6
}
return rounds
}
const highOnly=new WeakMap()
function clearPath(a,b,ob,high=false){
if(high){
 if(!highOnly.has(ob))highOnly.set(ob,ob.filter(o=>o.high))
 ob=highOnly.get(ob)
}
const x=b.x-a.x,z=b.z-a.z
for(const o of ob){

const t=clamp(((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z||1),0,1)
if((a.x+x*t-o.x)**2+(a.z+z*t-o.z)**2<o.r**2)return false
}
return true
}
// The controller receives only the same public observation as the first-person client.
function eyesVisible(a,p,bodies){
 const d=dist(a,p)
 if(d>5.4||Math.abs(wrap(angle(p,a)-p.yaw-clamp(p.eye*.5,-.62,.62)))>1.05)return false
 return !bodies.some(o=>{
 if(o.token===a.token||o.token===p.token||o.out||o.down)return false
 const x=o.x-a.x,z=o.z-a.z,u=(p.x-a.x)/d,w=(p.z-a.z)/d,t=x*u+z*w
 return t>0&&t<d-.34&&Math.abs(x*w-z*u)<.67
 })
}
function patrol(v,m,map,r,dt){
const duo=v.scores.length===3&&v.hits===2
const a=v.me, visible=v.ppl.filter(p=>!p.guard&&!p.down&&!p.angry&&!p.shield)
m.time=(m.time||0)-dt
if(m.time<=0){
m.time=.18
let best=0
for(const p of visible){
const d=dist(a,p),old=m.tracks?.get(p.token)
let score=(old&&v.t-old.t<.65?old.score:0)*.923
if(v.alarms.some(s=>v.t-s.t<.82&&dist(s,p)<2.24))score+=1.15
const crowd=v.hits<v.scores.length&&v.scores.length>=3
if(p.acting&&map.st.some(q=>clearance(p,q)<1.4))score+=duo?1.14:crowd?1.88:v.scores.length===2&&v.hits===2?1.85:v.scores.length>=5?1.65:1.14
const gaze=eyesVisible(a,p,v.ppl)?p.eye:null
if(gaze!=null&&old?.gaze!=null&&v.t-old.t<.32)score+=Math.min(crowd?.93:.51,Math.abs(gaze-old.gaze)*(crowd?1.21:.69))
if(p.slap>0)score+=3;

if(v.smoke.some(s=>dist(s,p)<2.2))score+=.65
if(!m.tracks)m.tracks=new Map()
m.tracks.set(p.token,{score,gaze,t:v.t})
if(score>best+.23*d){best=score-.23*d;m.suspect=p.token}
}
const paired=v.scores.length===6&&v.hits===3
const busy=v.hits===3&&v.scores.length===5||v.scores.length===3
if(best<(v.hits===v.scores.length&&v.hits>1?4.7:duo?4.8:busy?1.68:v.hits>=7?4.18:v.hits===1?(v.scores.length===1?3.4:4.1):paired?3.32:v.scores.length===2?1.7:v.hits===4&&v.scores.length===7?2.78:v.hits>=3?3.14:2.86))m.suspect=null
}
const scream=v.events.find(e=>e.kind==='splat')
if(scream){m.goal=scream;m.until=v.t+2.5;m.suspect=null}
const noise=v.events.find(e=>e.kind==='gas')
if(noise&&(v.scores.length===3||v.scores.length===5&&v.hits===3)){m.goal=noise;m.until=v.t+3}
const suspect=visible.find(p=>p.token===m.suspect)
if(suspect){m.goal=suspect;m.until=v.t+2}
else if(!m.goal||v.t>m.until||dist(a,m.goal)<.8||v.alarms.at(-1)?.t>m.last){
m.last=v.t
const alarm=v.alarms.at(-1)
const fresh=alarm&&v.t-alarm.t<4&&m.visited!==alarm.t
const choice=fresh?map.st[alarm.id]:map.st[Math.floor(r()*map.st.length)]
if(fresh)m.visited=alarm.t
m.goal=closest(a,choice.slots)
m.until=v.t+9
}
const q=navigation(map).route(a,m.goal),yaw=a.yaw+clamp(wrap(angle(a,suspect||q)-a.yaw),-dt*4,dt*4)
return {x:q.x-a.x,z:q.z-a.z,yaw,pitch:.1,use:!!suspect&&dist(a,suspect)<2.05&&Math.abs(wrap(angle(a,suspect)-yaw))<.39}
}
function constrain(p,map){
 p.x=clamp(p.x,-map.halfX+.6,map.halfX-.6);p.z=clamp(p.z,-map.halfZ+.6,map.halfZ-.6)
 for(const o of map.fixtures){
 const u=p.x-o.x,v=p.z-o.z,R=.585
 if(Math.abs(u)>=o.w+R||Math.abs(v)>=o.d+R)continue
 const dx=u-clamp(u,-o.w,o.w),dz=v-clamp(v,-o.d,o.d),l2=dx*dx+dz*dz
 if(!l2){
 if(o.w-Math.abs(u)<o.d-Math.abs(v))p.x=o.x+Math.sign(u||1)*(o.w+R)
 else p.z=o.z+Math.sign(v||1)*(o.d+R)
 }else if(l2<R*R){
 const k=R/Math.sqrt(l2)-1;p.x+=dx*k;p.z+=dz*k
 }
 }
}
// Both the reticle and the authoritative throw use the camera bearing.
function tomatoTarget(origin,yaw,bodies,ob){
 let best,score=Infinity
 for(const b of bodies){
  if(b.down||b.out||b.spy||b.name!=null||b.protected||b.blind||b.fright)continue
  const d=dist(origin,b)
  if(d>6.5||d<.08)continue
  const error=Math.abs(wrap(angle(origin,b)-yaw))
  if(error>.18+Math.atan2(.49,d)||!clearPath(origin,b,ob,true))continue
  const cost=error+.055*d
  if(cost<score){score=cost;best=b}
 }
 return best
}
function match(map,humans=[],r=Math.random,opt=series(5,false,r)[0]){
const {n,coop,scores}=opt,{ob,st,doors}=map,{points,route}=navigation(map)
const pick=a=>a[Math.floor(r()*a.length)],ppl=[],guards=[],spies=[],tokens=shuffle(Array.from({length:60},(_,i)=>i+1),r)
const count=Math.max(n,...opt.guards.map(i=>i+1))
const shoppers=map.shoppers??Math.min(34,25+n+(n===8?1:0))
for(let id=0;id<count+shoppers;id++){
let q,attempts=0
do {
 if(++attempts>2000)throw new Error('Insufficient spawn space')
 q=pick(map.spawns||points)
}while(doors.some(d=>dist(q,d)<3)||ppl.some(p=>dist(p,q)<2.05)||!opt.online&&humans.includes(id)&&id<n&&(Math.abs(q.x)>7||Math.abs(q.z)>2))
const guard=opt.guards.includes(id),spy=!guard&&id<n
const p={id,token:tokens.pop(),guard,spy,human:humans.includes(id),x:q.x,z:q.z,yaw:Math.atan2(-q.x,-q.z),ph:r()*6,mv:0,hair:map.hairstyles?pick(map.hairstyles):Math.floor(r()*6),skin:Math.floor(r()*4),done:[],hold:0,miss:0,cool:0,gas:0,angry:0,shield:0,fright:0,blind:0,swing:0,down:false,out:false,wait:Math.max(0,r()*8-2.65),brain:{},eye:0,pitch:0}
walls(p);ppl.push(p);if(guard)guards.push(p);if(spy)spies.push(p)
}
if(opt.online){
 const locations=shuffle(ppl.map(({x,z,yaw})=>({x,z,yaw})),r)
 for(const p of ppl)Object.assign(p,locations.pop())
}
shuffle(ppl.slice(),r).forEach((p,i)=>p.suit=map.wardrobe?.[i%map.wardrobe.length]??i%6)
const actors=ppl.slice(0,count),order=[...guards,...ppl.filter(q=>!q.guard)]
const need=coop?spies.length:[0,0,1,2,2,2,2,2,3][n],hits=coop?n:n===3?2:spies.length-need+1
const goal=map.goal??3
const duration=coop?map.coopSeconds??(195+5*n):map.seconds??175
const g={ppl,t:0,left:duration,deadline:duration,closing:false,esc:0,hits,need,goal,coop,changed:st.map(()=>null),alarms:[],clouds:[],events:[],over:null,scores,stats:{extra:0,gas:0,wrong:0}}
 const beginGhost=p=>({x:p.x,z:p.z,yaw:p.yaw,mv:0,ph:p.ph||0,cast:-1})
function walls(p){constrain(p,map)}
// Build nearby pairs once per tick. Push back against fixtures on every pass.
const pairs=[]
function separate(dt){
 pairs.length=0
 // Start making room while the rescuer is slapping, before the body stands up.
 for(const p of ppl)p.radius=live(p)?.65:0
 for(const p of spies)if(live(p)&&p.action?.down&&p.hold>2.25)p.action.radius=Math.max(p.action.radius,.65*(p.hold-2.25)/.75)
 for(let i=0;i<ppl.length;i++){
 const a=ppl[i];if(!a.radius)continue
 for(let j=i+1;j<ppl.length;j++){
 const b=ppl[j];if(!b.radius||a.down&&b.down)continue
 let x=b.x-a.x,z=b.z-a.z,d2=x*x+z*z
 if(d2>3.61)continue
 pairs.push(a,b)
 if(!a.mv&&!b.mv)continue
 // Pass on the right, with a stronger sidestep for free-roaming shoppers.
 const d=Math.sqrt(d2)||1;x/=d;z/=d
 const approach=(a.vx-b.vx)*x+(a.vz-b.vz)*z
 if(approach<=0)continue
 const k=dt*Math.min(1,approach)*(1.9-d)*2.3
 for(const p of [a,b]){
 if(p.down||p.stun&&p.cool||p.spy&&p.hold||p.human&&d>1.31)continue
 const sign=p===a?1:-1,s=sign*k*(p.human?.45:p.guard||p.spy?.54:1)
 p.x-=z*s;p.z+=x*s;walls(p)
 }
 }
 }
 for(let iter=0;iter<24;iter++){
 let worst=0
 for(let i=0;i<pairs.length;i+=2){
 const a=pairs[i],b=pairs[i+1]
 let x=b.x-a.x,z=b.z-a.z,d2=x*x+z*z
 const span=a.radius+b.radius
 if(d2>=span*span)continue
 let d=Math.sqrt(d2)
 if(!d){x=.001;d=.001}
 const overlap=span-d
 worst=Math.max(worst,overlap)
 const weight=p=>p.down ? 0 : (p.human||p.spy&&p.hold) ? .42 : p.escape ? .11 : p.detourUntil>g.t ? .49 : p.guard ? .52 : 1
 // Break a head-on deadlock if both normal corrections meet solid walls.
 if(iter===10&&overlap>.055&&d>.01){
 const slide=Math.min(.12,overlap*.75)
 for(const p of [a,b]){
 if(p.down)continue
 const side=p===a?1:-1,oldX=p.x,oldZ=p.z
 p.x+=side*z/d*slide;p.z-=side*x/d*slide
 walls(p)
 if(Math.hypot(oldX-p.x,oldZ-p.z)<slide*.33){
 p.x=oldX-side*z/d*slide;p.z=oldZ+side*x/d*slide;walls(p)
 }
 }
 continue
 }
 const share=weight(a)/(weight(a)+weight(b)),k=Math.min(.28,overlap)/d
 x*=k;z*=k
 a.x-=x*share;a.z-=z*share;b.x+=x*(1-share);b.z+=z*(1-share)
 walls(a);walls(b)
 }
 if(worst<.002)break
 }
}
function move(p,c,dt,ghost=false){
let {x=0,z=0}=c
if(!x&&!z&&!ghost&&!p.guard&&!p.spy){p.mv=p.eye=p.pitch=0;return}
const d=Math.hypot(x,z),speed=ghost?4:p.fright||!p.spy&&!p.guard&&g.t-trigger<6&&(map.key==='classroom'||map.key==='wedding')?4.15:p.guard?3.26:2.64
if(d>.001){
p.x+=speed*x/d*dt;p.z+=speed*z/d*dt
if(!ghost)walls(p)
else {p.x=clamp(p.x,-map.halfX+.46,map.halfX-.46);p.z=clamp(p.z,-map.halfZ+.46,map.halfZ-.46)}
}
if(ghost||p.down)return
p.mv=d>.001?1:0;p.ph+=p.mv*dt*(p.guard?9.8:8.15)
if(p.guard)p.yaw=c.yaw??p.yaw
else if(p.mv){
 const turn=wrap(Math.atan2(x,z)-p.yaw)
 const speed=p.human||p.fright?7:2.25
 p.yaw+=clamp(turn*(p.human?1:dt*6),-dt*speed,dt*speed)
}
if(!p.spy&&!p.guard){p.eye=p.pitch=0;return}
const gaze=c.yaw??(p.yaw+.49*Math.sin(g.t*1.08+p.token)+.18*Math.sin(2.6*g.t+p.token))
const delta=wrap(gaze-(p.gaze??gaze))
p.gaze=gaze
p.eye=clamp(wrap(gaze-p.yaw)+clamp(delta*3,-.52,.52),-2.1,2.1)
p.pitch=c.pitch??Math.sin(g.t*2+p.token)*.21
if(!p.mv&&Math.abs(p.eye)>1.3)p.yaw+=Math.sign(p.eye)*dt*2
}
function tasks(p){return p.done}
// Each fixture has a public state. Personal credit is independent of repairs.
const repair=st.map(()=>0)
function taken(p,id){
 return g.changed[id]!=null||p.done.includes(id)
}
// Keep unfinished assignments when another player damages a station.
function list(p){
 const left=Math.max(0,goal-p.done.length)
 const ids=(p.list||[]).filter(id=>!taken(p,id)).slice(0,left)
 if(ids.length<left){
  const fresh=st.filter(q=>!taken(p,q.id)&&!ids.includes(q.id))
  fresh.sort((a,b)=>clearance(p,a)-clearance(p,b))
  for(const q of fresh.slice(0,left-ids.length))ids.push(q.id)
 }
 return p.list=ids
}
function cleanUp(){
 for(const q of st)if(g.changed[q.id]!=null&&repair[q.id]<=g.t+1e-6){
  g.changed[q.id]=null
  g.alarms=g.alarms.filter(a=>a.id!==q.id)
 }
}
function schedule(){
 // Call the clerk early when only two fresh choices remain.
 for(const p of spies){
  if(p.out||tasks(p).length>=goal)continue
  const possible=st.filter(q=>!p.done.includes(q.id))
  const free=possible.filter(q=>repair[q.id]<=g.t+1.7).length
  if(free<3){
   const queue=possible.filter(q=>repair[q.id]>g.t+1.7).sort((a,b)=>repair[a.id]-repair[b.id])
   for(const q of queue.slice(0,3-free))repair[q.id]=g.t+1.6
  }
  list(p)
 }
}
let trigger=-100
const padReady=()=>map.pad&&g.t-trigger>=18
const atPad=p=>!!padReady()&&clearance(p.ghost||p,map.pad)<1.13
const shots=[]
let shotId=0
function cancelShots(p){
 for(let i=shots.length-1;i>=0;i--){
  const shot=shots[i]
  if(!p||shot.source===p||shot.target===p){
   shot.target.safeUntil=0
   shots.splice(i,1)
  }
 }
}
function haunt(p){
 if(!p.ghost||p.cool||p.release||p.down&&p.fall<1)return null
 return tomatoTarget(p.ghost,p.aim??p.yaw,ppl.filter(q=>!(q.safeUntil>g.t)),ob)
}
function fly(){
 for(let i=shots.length-1;i>=0;i--){
  const shot=shots[i],q=shot.target
  if(!live(q)||!shot.source.ghost){q.safeUntil=0;shots.splice(i,1);continue}
  if(g.t+1e-6<shot.end)continue
  shots.splice(i,1)
  if(q.guard){q.blind=2;q.pending=false}
  else{
   q.fright=1.65;q.wait=0;q.hold=0;q.detourUntil=0
   const yaw=angle(shot,q)
   q.flee={x:Math.sin(yaw),z:Math.cos(yaw)}
  }
  g.events.push({kind:'splat',sound:true,x:q.x,z:q.z})
 }
}
function work(p){
const friend=closest(p,spies.filter(q=>q.down&&dist(p,q)<1.85&&clearPath(p,q,ob)))
if(friend)return friend
if(coop&&p.done.length>=goal)return null
const assigned=coop?list(p):null
const active=p.action
if(active&&active.w&&!taken(p,active.id)&&clearance(p,active)<1.72)return active
let best=null,range=1.22
for(const s of st){
 const d=clearance(p,s)
 if(d<range&&!taken(p,s.id)&&(!assigned||assigned.includes(s.id))){range=d;best=s}
}
return best
}
function eventsFor(id){
 const at=ppl[id].ghost||ppl[id]
 return g.events.filter(e=>e.to===id||e.to==null&&(!e.sound||dist(at,e)<10)).map(({kind,x,z})=>({kind,x,z}))
}
function observe(id,shared){
const a=ppl[id],at=a.ghost||a
const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw)
const reused=!a.guard&&shared?.bodies
const bodies=reused||[]
if(!reused){
for(const p of ppl){
if(p.out)continue
if(a.guard){
 const x=p.x-a.x,z=p.z-a.z
 if(p===a||a.blind)continue
 if(!p.guard){
 if(Math.abs(x*cos-z*sin)>Math.tan(.81)*(x*sin+z*cos))continue
 const d=Math.sqrt(x*x+z*z)
 if(d<.36||Math.abs(Math.atan2(.32,d)-a.pitch)>.545+Math.atan2(.53,d)||!clearPath(a,p,ob,true))continue
 }
}
const {blind,fright,x,z,token,yaw,ph,mv,hair,skin,suit,guard,eye,pitch,down,angry,shield,swing,impact,fall}=p
const b={blind,fright,shaken:down&&spies.some(q=>q.action===p&&q.hold>0),x,z,token,yaw,ph,mv,hair,skin,suit,guard,eye,pitch,down,angry,shield,swing,impact,fall,acting:!!p.hold,slap:p.action?.down?p.hold:0,returnFrom:p.shield?{...p.returnFrom}:null}
if(a.guard){
 // The visible idle reach is derived from position, never from task state.
 b.returnFrom=null
 b.acting=!guard&&!down&&!mv&&Math.sin(g.t*1.8+token)>.36&&map.fixtures.some(o=>clearance(b,o)<1.25)
}
if(a.guard&&(eye||pitch)&&!eyesVisible(a,p,ppl)){b.eye=0;b.pitch=0}
if(!a.guard&&p.spy)b.name=p.id
if(!a.guard&&p.safeUntil>g.t)b.protected=true
bodies.push(b)
}
bodies.sort((a,b)=>a.token-b.token)
if(!a.guard&&shared)shared.bodies=bodies
}
const target=a.guard?closest(a,bodies.filter(p=>!p.guard&&!p.down&&dist(a,p)<2.15&&Math.abs(wrap(angle(a,p)-a.yaw))<.44&&clearPath(a,p,ob))):null
const me={x:at.x,z:at.z,yaw:a.yaw,guard:a.guard,stun:!!a.stun&&!!a.cool,penalty:a.stun?a.miss+2:0,cool:a.cool,blind:a.blind,swing:a.swing,impact:a.impact,token:a.token,ph:a.ph,mv:a.mv}
 if(a.ghost)Object.assign(me,{yaw:a.ghost.yaw??a.yaw,ph:a.ghost.ph??a.ph,mv:a.ghost.mv??0,cast:a.ghost.cast??-1})
const v={me,closing:g.closing,knocked:spies.filter(p=>p.down).length,ppl:bodies,t:g.t,left:g.left,esc:g.esc,need,hits,over:g.over,scores:[...scores],target:target?.token,changed:g.changed.slice(),cleaning:st.filter(q=>g.changed[q.id]!=null&&repair[q.id]-g.t<=1.6).map(q=>({id:q.id,left:repair[q.id]-g.t,x:q.x,z:q.z,slot:q.slots[0]})),alarms:g.alarms.map(s=>({...s})),smoke:g.clouds.filter(s=>g.t>=s.t).map(s=>({...s})),events:eventsFor(id)}
if(map.pad){
 v.mechanism={left:Math.max(0,6-g.t+trigger),ready:!!padReady()}
 me.atPad=atPad(a)
}
v.shots=[]
if(shots.length&&!a.blind){
 for(const shot of shots){
  const q=shot.target,k=clamp((g.t-shot.start)/(shot.end-shot.start),0,1)
  const yaw=q.yaw+clamp(q.eye*.5,-.62,.62)
  const arc=Math.sin(k*Math.PI)*.52,x=shot.x+(q.x+.5*Math.sin(yaw)-shot.x)*k-Math.cos(yaw)*arc,z=shot.z+(q.z+.5*Math.cos(yaw)-shot.z)*k+Math.sin(yaw)*arc,y0=shot.y??1.58
  if(a.guard&&(Math.abs(wrap(angle(a,{x,z})-a.yaw))>.86||!clearPath(a,{x,z},ob,true)))continue
  v.shots.push({x,z,y:y0+(1.42-y0)*k+.42*Math.sin(k*Math.PI),key:shot.key})
 }
}
 const ghostVisible=p=>!a.guard||(!a.blind&&(()=>{const x=p.ghost.x-a.x,z=p.ghost.z-a.z,ahead=x*sin+z*cos;return ahead>0&&Math.abs(x*cos-z*sin)<=Math.tan(.81)*ahead&&clearPath(a,p.ghost,ob,true)})())
 const ghosts=spies.filter(p=>p.ghost&&ghostVisible(p)).map(p=>a.guard?{
  x:p.ghost.x,z:p.ghost.z,yaw:p.ghost.yaw??p.yaw,mv:p.ghost.mv??0,ph:p.ghost.ph??p.ph,cast:p.ghost.cast??-1,mine:false,hair:p.hair,suit:p.suit,key:p.token,
  age:g.t-p.born,escaped:p.out
 }:{
  x:p.ghost.x,z:p.ghost.z,yaw:p.ghost.yaw??p.yaw,mv:p.ghost.mv??0,ph:p.ghost.ph??p.ph,cast:p.ghost.cast??-1,mine:a===p,hair:p.hair,suit:p.suit,id:p.id,key:p.token,
  age:g.t-p.born,escaped:p.out
 })
if(ghosts.length)v.ghosts=ghosts
if(!a.guard){
 v.progress=spies.reduce((counts,p)=>{counts[p.id]=Math.min(p.done.length,goal);return counts},{})
 const target=haunt(a),job=a.ghost?null:work(a)
 Object.assign(me,{done:[...tasks(a)],list:[...list(a)],goal,gas:a.gas,hold:a.hold,ghost:!!a.ghost,down:a.down,
  job:job?.name,jobId:job&&!job.down?job.id:undefined,rescue:!!job?.down,haunt:target?.token,canAim:!!a.ghost&&!a.cool&&!a.release&&(!a.down||a.fall>=1),
  available:coop?[...a.list]:st.filter(q=>!taken(a,q.id)).map(q=>q.id)})
}
return v
}
function add(p,k){if(p.id<n)scores[p.id]+=k}
function bot(p,dt){
if(p.guard){
 if(!opt.online)return patrol(observe(p.id),p.brain,map,r,dt)
 // The network edition gives both types of guard a new observation at 10 Hz.
 if(!p.brain.command||g.t>=p.brain.next-1e-6||g.events.length){
  const elapsed=p.brain.last==null?dt:g.t-p.brain.last
  p.brain.command=patrol(observe(p.id),p.brain,map,r,elapsed)
  p.brain.last=g.t;p.brain.next=g.t+.1
 }
 return p.brain.command
}
const a=p.ghost||p,guard=p.spy?closest(a,guards):null,d=guard?dist(a,guard):0
if(p.ghost){
 if(p.release)return {}
 const friend=closest(a,spies.filter(live))
 if(!friend)return {}
 const q=closest(friend,guards.filter(x=>!(x.safeUntil>g.t)))
 const rush=q&&!p.cool&&dist(friend,q)<5
 const target=rush?q:friend
 return dist(a,target)<(rush?3.7:1)?{use:!!rush,yaw:angle(a,target)}:{x:target.x-a.x,z:target.z-a.z}
}
if(p.fright){p.hold=0;return p.flee}
if(!p.spy&&g.t-trigger<6&&(map.key==='classroom'||map.key==='wedding')){
 const target=map.key==='classroom'?closest(p,doors):{x:0,z:0}
 const q=route(p,target)
 p.hold=0;p.wait=0
 if(dist(p,target)<1.6)return {}
 return {x:q.x-p.x,z:q.z-p.z}
}
if(!p.spy){
 // Yield to an approaching player, not to everyone merely passing nearby.
 if(p.yieldTo>g.t)return p.avoid
 let source,range=2.12**2
 for(const q of actors){
  if(!live(q)||!q.mv)continue
  const dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz
  if(d2>=range||dx*q.vx+dz*q.vz<=0||Math.abs(dx*q.vz-dz*q.vx)>1.38*Math.hypot(q.vx,q.vz))continue
  range=d2;source=q
 }
 if(source){
  const yaw=Math.atan2(source.vx,source.vz),side=wrap(angle(source,p)-yaw)>0?1:-1
  for(const sign of [side,-side]){
   const dir=yaw+sign*1.28,x=Math.sin(dir),z=Math.cos(dir)
   const space={x:p.x+x*.85,z:p.z+z*.85}
   walls(space)
   if(dist(p,space)<.59)continue
   p.avoid={x,z};p.yieldTo=g.t+.32;p.hold=0
   return p.avoid
  }
 }
}
const urgent=p.spy&&(tasks(p).length>=goal||spies.some(q=>q.down&&dist(q,p)<(coop?16:6)))
if(urgent)p.wait=0
if((p.wait-=dt)>0){
 if(!p.spy){
  if(!(p.checkShelf>g.t)){p.checkShelf=g.t+.5;p.shelf=map.fixtures.find(o=>clearance(p,o)<1.08)}
  const shelf=p.shelf
  p.hold=shelf&&Math.sin(g.t*1.8+p.token)>.36?1:0
  if(shelf)p.yaw+=clamp(wrap(angle(p,shelf)-p.yaw),-dt*.56,dt*.56)
 }
 return {}
}
if(!p.spy)p.hold=0
if(!urgent&&!p.hold&&(p.stride??0)<=0){
 p.stride=2.35+r()*1.55
 if(p.started&&doors.every(q=>dist(q,p)>2.8)&&st.every(q=>clearance(p,q)>1.38)){
  p.wait=5.1+r()*4.5
  return {}
 }
 p.started=true
}
if(p.spy){
const save=closest(p,spies.filter(q=>q.down))
if(save&&dist(p,save)<(coop?16:n===5||n===3?3:6))p.dest=save
else if(tasks(p).length>=goal+(!coop&&n===5&&p.token%3!==0?1:0)){
 const free=doors.filter(q=>guards.every(a=>dist(a,q)>3))
 p.dest=closest(p,free.length?free:doors)
}
else if(!p.dest||p.dest.token||taken(p,p.dest.job)||g.t>p.until){
const choices=coop?list(p).map(id=>st[id]):st.filter(s=>!taken(p,s.id))
const opts=coop?choices.filter(s=>!spies.some(q=>q!==p&&live(q)&&q.dest?.job===s.id)):choices
const s=pick(opts.length?opts:choices)
if(!s){
 if(tasks(p).length>=goal)p.dest=closest(p,doors)
 else return {}
}else p.dest={...closest(p,s.slots),job:s.id};p.until=g.t+50
}
if(p.dest.down&&dist(p,p.dest)<1.78&&clearPath(p,p.dest,ob)||p.dest.job!=null&&clearance(p,st[p.dest.job])<1.12&&!taken(p,p.dest.job))return {use:true,yaw:angle(p,p.dest.down?p.dest:st[p.dest.job])}
}else if(!p.dest||dist(p,p.dest)<.7||g.t>p.until){
const arrived=!!p.dest
for(let j=0;j<40;j++){
 p.dest=pick(points)
 if(dist(p,p.dest)>5&&dist(p,p.dest)<13&&doors.every(d=>dist(d,p.dest)>3.2)&&st.every(s=>clearance(p.dest,s)>1.45)&&!ppl.some(q=>q.dest&&dist(p.dest,q.dest)<2))break
}
p.until=g.t+40
if(arrived&&doors.every(q=>dist(q,p)>2.8)&&st.every(q=>clearance(p,q)>1.38)){
 p.stride=2.35+r()*1.55;p.wait=5.1+r()*4.5;return {}
}
}
p.stride=(p.stride??0)-dt
const q=route(p,p.dest)
return {x:q.x-p.x,z:q.z-p.z,gas:p.spy&&d<9&&r()<dt*.055}
}
function step(dt,commands={}){
if(g.over)return
if(g.t+dt>=g.deadline-1e-7){
 cancelShots();g.t=g.deadline;g.left=0;g.over='guard';g.events=[]
 for(const a of guards)add(a,10)
 return
}
g.t+=dt;g.left=g.deadline-g.t;cleanUp()
g.alarms=g.alarms.filter(s=>g.t-s.t<7);g.clouds=g.clouds.filter(s=>g.t-s.t<2.8)
const inputs=ppl.map(p=>{
 const c=p.human?commands[p.id]||{}:bot(p,dt)
 if(p.human||!live(p)||c.use||p.stun&&p.cool)return c
 if(p.detourUntil>g.t)return {...c,...p.detour}
 return c
})
g.events=[]
for(const p of order){
if(p.guard||p.spy||p.angry||p.fright){
 for(const key of ['cool','gas','angry','shield','blind','swing','fright'])if(p[key])p[key]=p[key]<dt+1e-8?0:p[key]-dt
}
let c=inputs[p.id];p.vx=p.vz=0
if(p.human&&c.use&&atPad(p)&&!p.blind&&!(p.guard&&p.cool)){
 trigger=g.t;c={...c,use:false}
}
if(p.ghost){
p.ghost.yaw??=p.yaw;p.ghost.mv??=0;p.ghost.ph??=p.ph;p.ghost.cast??=-1
if(p.down&&p.fall<1){p.fall=Math.min(1,p.fall+dt*1.55);move(p,p.launch,dt)}else move(p.ghost,c,dt,true)
if(p.down&&p.fall<1)Object.assign(p.ghost,{x:p.x,z:p.z,mv:0})
p.aim=c.yaw??p.aim??p.yaw
let heading
if(p.ghost.turnUntil>g.t)heading=p.ghost.turnTo
else if(p.human)heading=p.ghost.turnTo=p.aim
else if(c.yaw!=null)heading=c.yaw
else if(c.x||c.z)heading=Math.atan2(c.x||0,c.z||0)
else heading=p.ghost.yaw
if(heading!=null)p.ghost.yaw+=wrap(heading-p.ghost.yaw)*(1-Math.exp(-dt/.045))
if(!p.down||p.fall>=1){p.ghost.mv=Math.hypot(c.x||0,c.z||0)>.001?1:0;if(p.ghost.mv)p.ghost.ph+=dt*4.4}
const q=c.use?haunt(p):null
if(!c.use)p.release=false
if(q&&(c.target==null||c.target===q.token)){
 p.cool=7;p.release=true
 const end=g.t+.31+Math.min(.19,dist(p.ghost,q)*.034),yaw=angle(p.ghost,q)
 p.ghost.turnTo=yaw;p.ghost.turnUntil=g.t+.32;p.ghost.cast=g.t
 p.ghost.yaw+=wrap(yaw-p.ghost.yaw)*(1-Math.exp(-dt/.03))
 const k=clamp((g.t-(p.born??g.t))/.68,0,1),air=.10+.82*k+.065*Math.sin(g.t*2.7+p.id*.83)
 shots.push({x:p.ghost.x-.56*Math.cos(yaw)+.27*Math.sin(yaw),z:p.ghost.z+.56*Math.sin(yaw)+.27*Math.cos(yaw),y:air+1.67,start:g.t,end,source:p,target:q,key:++shotId})
 q.safeUntil=end+(q.guard?10:5)
}
continue
}
if(p.guard&&p.stun&&p.cool>0){p.mv=0;p.yaw=c.yaw??p.yaw;p.pitch=c.pitch??0;continue}
const prevX=p.x,prevZ=p.z;move(p,c,dt);p.vx=(p.x-prevX)/dt;p.vz=(p.z-prevZ)/dt
if(p.guard&&c.use&&!p.cool&&!p.blind){p.stun=false;
p.cool=.65;p.swing=.6;p.pending=true;p.impact=false
}
if(p.guard&&p.pending&&p.swing<=.401){
p.pending=false
const token=opt.contact&&p.human?opt.contact(p,ppl,ob):observe(p.id).target
const q=ppl.find(a=>a.token===token)
if(!q||q.shield){g.events.push({kind:'swish',sound:true,x:p.x,z:p.z});continue}
p.impact=true
if(!q.spy){p.stun=true;p.cool=3+p.miss++;add(p,-5);q.angry=2.8;g.stats.wrong++;g.events.push({kind:'wrong',sound:true,x:q.x,z:q.z});continue}
p.knocks=(p.knocks||0)+1
if(!q.hit)add(p,20)
Object.assign(q,{release:!!inputs[q.id].use,born:g.t,hit:true,down:true,fall:0,launch:{x:q.x-p.x,z:q.z-p.z},ghost:beginGhost(q),hold:0})
g.events.push({kind:'bonk',x:q.x,z:q.z,sound:true})
}
if(!p.spy||p.down)continue
if(c.gas&&!p.gas&&g.left>1e-5){
p.gas=10
if(!g.closing&&(p.gasPoints||0)<5&&guards.some(a=>dist(a,p)<10)){p.gasPoints=(p.gasPoints||0)+1;add(p,1);g.stats.gas++}
g.events.push({kind:'gas',sound:true,x:p.x,z:p.z});g.clouds.push({x:p.x,z:p.z,t:g.t+1.45})
}
const q=c.use?work(p):null
if(p.action!==q||!q)p.hold=0
p.action=q
if(!c.use)p.blockedJob=null
if(q&&p.human&&q.id===p.blockedJob&&!q.down)p.hold=0
else if(q){
p.yaw+=clamp(wrap(angle(p,q)-p.yaw),-dt*6,dt*6);p.hold+=dt
if(p.hold+1e-7>=(q.down?3:2.5)){
if(q.down){
const yaw=q.ghost?.yaw??q.yaw;q.cool=0;q.returnFrom={...q.ghost};Object.assign(q,{down:false,ghost:null,shield:3,fall:0,dest:null,yaw,mv:0})
g.events.push({kind:'wake',from:{...q.returnFrom},sound:true,x:q.x,z:q.z})
}else{
const scored=!p.done.includes(q.id)
p.blockedJob=q.id;tasks(p).push(q.id)
const extra=p.done.length>goal
if(!p.human){p.stride=2.35+r()*1.55;p.wait=2+r()*2}
if(coop){
 if(spies.every(q=>q.done.length>=goal)&&!g.closing){
 g.closing=true;g.deadline=Math.min(g.deadline,g.t+40);g.left=g.deadline-g.t
 g.events.push({kind:'closing'})
 }
}
if(scored){add(p,extra?5:10);if(extra)g.stats.extra++}
repair[q.id]=g.t+(coop?Math.min(25,125/n):25)
g.changed[q.id]=g.t;schedule()
g.alarms.push({x:q.x,z:q.z,id:q.id,t:g.t});g.events.push({kind:'job',to:p.id})
}
p.hold=0
}
}
if(tasks(p).length>=goal&&doors.some(d=>Math.abs(d.x-p.x)<1.32&&Math.abs(d.z-p.z)<1.32)){
p.out=true;p.release=!!c.use;p.born=g.t;p.ghost=beginGhost(p);g.esc++;add(p,20);g.events.push({kind:'exit'})
}
}
fly()
separate(dt)
for(const p of ppl){
 if(p.human||!p.mv||!live(p)||p.stun&&p.cool||p.hold){p.escape=false;p.jam=null;p.anchor=null;continue}
 // Relieve sustained pressure when a moving body is pinned against a wall.
 if(!p.jam||dist(p,p.jam)>.51)p.jam={x:p.x,z:p.z,t:g.t}
 p.escape=g.t-p.jam.t>.37
 if(!p.anchor||dist(p,p.anchor)>.5)p.anchor={x:p.x,z:p.z,t:g.t}
 else if(g.t-p.anchor.t>.29){
 const c=inputs[p.id],ang=Math.atan2(c.x,c.z)
 let best=-Infinity
 for(const offset of [1.1,-1.1,1.8,-1.8,2.45,-2.45,Math.PI]){
 const x=Math.sin(ang+offset),z=Math.cos(ang+offset),q={x:p.x+x*1.17,z:p.z+z*1.17}
 if(Math.abs(q.x)>map.halfX-.6||Math.abs(q.z)>map.halfZ-.6||map.fixtures.some(o=>clearance(q,o)<.6))continue
 const score=Math.min(2,...ppl.filter(o=>o!==p&&live(o)).map(o=>Math.min(dist(o,q),Math.hypot(o.x+.18*o.vx-q.x,o.z+.18*o.vz-q.z))))-.13*Math.abs(offset)
 if(score>best){best=score;p.detour={x,z}}
 }
 if(best>-Infinity)p.detourUntil=g.t+.45
 p.anchor=null
 }
}
if(g.esc>=need)g.over='spy'
else if(g.left<1e-5||spies.filter(p=>p.down).length>=hits||(coop||n===3)&&spies.every(p=>!live(p)))g.over='guard'
if(g.over)cancelShots()
if(g.over)for(const p of [...guards,...spies])if(p.guard===(g.over==='guard'))add(p,10)
}
return Object.assign(g,{step,observe,eventsFor,cancelShots})
}
// Consume only a recipient's public snapshot. A guard never looks up roster names.
function partyLabels(view){
 const a=view.me,labels=[]
 if(a.blind)return labels
 for(const p of view.ppl){
  if(p.token===a.token)continue
  if(p.guard)labels.push({p,kind:'guard'})
  else if(!a.guard&&p.name!=null)labels.push({p,kind:p.down?'help':'ally',seat:p.name})
 }
 if(!a.guard)for(const p of view.ghosts||[]){
  if(!p.mine&&p.escaped)labels.push({p,kind:'soul',seat:p.id})
 }
 return labels
}
if(typeof module!=='undefined')module.exports={partyLabels,match,series,patrol,constrain,dist,angle,wrap,clearPath}