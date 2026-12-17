const cv=$('c'),mobile=matchMedia('(pointer:coarse)').matches
let display,project
let W,H,inset=0,bottomSafe=0,quality=1,MAP,OB
function loadMap(i=0){
 if(typeof scenes!=='undefined'&&MAP!==MAPS[i]){
  display?.dispose()
  display=scenes[i].create(cv,mobile);project=display.project
  if(track!==scenes[i].track){track=scenes[i].track;beat=nextB=0}
  size()
 }
 MAP=typeof scenes==='undefined'?MAPS[0]:MAPS[i]
 OB=MAP.ob
}
function size(){if(!display)return;W=innerWidth;H=innerHeight;
const safe=getComputedStyle($('safe'))
inset=Math.max(parseFloat(safe.paddingLeft),parseFloat(safe.paddingRight),touch&&W/H>1.86?Math.min(61,W*.075):0)
bottomSafe=parseFloat(safe.paddingBottom)
const s=Math.min((W-2*inset)/844,(H-bottomSafe)/390),u=touch?Math.min((W-2*inset)/790,(H-bottomSafe)/368):Math.min(s,1.55)
document.body.style.setProperty('--safe',inset+'px')
document.body.style.setProperty('--bottom',bottomSafe+'px')
document.body.style.setProperty('--s',s);document.body.style.setProperty('--u',u)
$('pad').style.width=(W-2*inset)/u+'px';$('pad').style.height=(H-bottomSafe)/u+'px'
display.resize(W,H,Math.min(devicePixelRatio,mobile?1.6:1.5)*quality)}
addEventListener('resize',size)
function frame(t){display.frame(G,camera(),t,MAP)}
// Interpolate public snapshots only. Touch look uses the latest pointer position.
function present(t,dt,k){
 const current=G
 if(previous&&!ending){
 const mix=(a,b)=>{
 if(!a||a.ghost!==b.ghost)return b
 const p={...b}
 for(const key of ['x','y','z','ph','eye','pitch','fall','swing']){
 if(Number.isFinite(a[key])&&Number.isFinite(b[key])&&Math.abs(a[key]-b[key])<2)p[key]=a[key]+(b[key]-a[key])*k
 }
 p.yaw=a.yaw+wrap(b.yaw-a.yaw)*k
 return p
 }
 const old=new Map(previous.ppl.map(p=>[p.token,p]))
 G={...G,animTime:G.t-(1-k)/30,shots:G.shots.map(b=>mix(previous.shots?.find(a=>a.key===b.key),b)),me:mix(previous.me,G.me),ppl:G.ppl.map(p=>mix(old.get(p.token),p)),ghosts:G.ghosts?.map(p=>mix(previous.ghosts?.find(q=>q.id===p.id),p))}
 }
 if(!G.me.guard)updCam(dt)
 aimTomato();frame(t);hud();G=current
}
const CAMD = () => (W < H ? 4.7 : 4.3),
  CAMR = () => (W < H ? 0.14 : touch ? 0.38 : 0.55);
function camLimit(x, z, cy, cp) {
  const f = [Math.sin(cy) * Math.cos(cp), 0, Math.cos(cy) * Math.cos(cp)],
    R = CAMR(),
    sx = x - Math.cos(cy) * R,
    sz = z + Math.sin(cy) * R;
  let d = CAMD();
  if (f[0] > 1e-4) d = Math.min(d, (sx + (MAP.halfX-.26)) / f[0]);
  if (f[0] < -1e-4) d = Math.min(d, ((MAP.halfX-.26) - sx) / -f[0]);
  if (f[2] > 1e-4) d = Math.min(d, (sz + (MAP.halfZ-.22)) / f[2]);
  if (f[2] < -1e-4) d = Math.min(d, ((MAP.halfZ-.22) - sz) / -f[2]);
  if (cp < 0) d = Math.min(d, 1.6 / -Math.sin(cp));
  return Math.max(0.6, d);
}
function updCam(dt) {
  const p = G.me,
    C = G.cam;
  if (!p) return;
  const k = 1 - Math.exp(-dt * 16);
  if (!C.ok) {
    C.x = p.x;
    C.z = p.z;
    C.d = camLimit(p.x, p.z, G.cy, G.cp);
    C.ok = true;
  }
  if(p.ghost){C.x=p.x;C.z=p.z}
  const px = C.x,
    pz = C.z;
  C.x += (p.x - C.x) * k;
  C.z += (p.z - C.z) * k;
  const l = p.ghost?Math.max(2.85,camLimit(C.x,C.z,G.cy,G.cp)):camLimit(C.x, C.z, G.cy, G.cp);
  let o = l;
  const bx = -Math.sin(G.cy),
    bz = -Math.cos(G.cy);
  for (const s of OB)
    if (s.high)
      if (s.r) {
        const x = s.x - C.x,
          z = s.z - C.z,
          t = x * bx + z * bz;
        if (t > 0 && t < l + s.r && Math.abs(x * bz - z * bx) < s.r + 0.44)
          o = Math.min(o, Math.max(2.45, t - s.r - 0.35));
      }
  const prev = C.d;
  C.d += clamp((o - C.d) * (1 - Math.exp(-dt * (o > C.d ? 3 : 8))), -6 * dt, 3 * dt);
  const forward = -(C.x - px) * bx - (C.z - pz) * bz;
  const angle = wrap(G.cy - (C.last ?? G.cy));
  C.last = G.cy;
  if (input.f > 0.15 && Math.abs(angle) < 0.001)
    C.d = Math.min(C.d, prev + (Math.max(0, forward) * 0.84) / Math.cos(G.cp));
  C.d = Math.min(C.d, l + 0.18);
}

function camera() {
  const p = G.me;
  if (p.guard)
    return {
      eye: [p.x, 1.56, p.z],
      dir: [Math.sin(G.cy) * Math.cos(G.cp), -Math.sin(G.cp), Math.cos(G.cy) * Math.cos(G.cp)],
      fov: W < H ? 1.32 : 1.09,
      near: 0.06,
    };
  const C = G.cam,
    R = CAMR() * clamp((C.d - 0.9) / 2, 0, 1),
    q = clamp(1 - C.d / CAMD(), 0, 1),
    d = C.d,
    sy = Math.sin(G.cy),
    cy = Math.cos(G.cy),
    fv = W < H ? 1.12 : 0.98,
    e = [
      clamp(C.x - cy * R - sy * Math.cos(G.cp) * d, -(MAP.halfX - 0.21), MAP.halfX - 0.21),
      clamp(1.49 + Math.sin(G.cp) * d + q * 0.66 + Math.max(0, 2.8 - d) * 0.84, 1.63, 3.93),
      clamp(C.z + sy * R - cy * Math.cos(G.cp) * d, -(MAP.halfZ - 0.22), MAP.halfZ - 0.22),
    ],
    near = Math.max(0.35, Math.hypot(e[0] - C.x, e[2] - C.z)),
    cp = Math.max(Math.min(0.55, G.cp) + q * 0.1, Math.atan2(e[1] - 1.35, near) - fv * 0.11);
  return { eye: e, dir: [sy * Math.cos(cp), -Math.sin(cp), cy * Math.cos(cp)], fov: fv, near: 0.12 };
}
let viewer=0
const nick=['我','豆包','阿梨','饼干','小鱼','年糕','布丁','芋圆']
function ranking(scores){
return scores.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v).map(({v,i})=>'<div class="'+(i===viewer?'me':'')+'" ><i style="background:'+['#ff6b6b','#ffd43b','#63e6be','#a9e34b','#74c0fc','#ff9cf5','#cdadff','#ffc39b'][i]+'"></i>'+nick[i]+'<b>'+v+'</b></div>').join('')
}
function aimTomato(){
 const a=G.me
 if(a.ghost)a.haunt=a.canAim?tomatoTarget(a,G.cy,G.ppl,OB)?.token:undefined
}
function pressRing(button,amount){
 button.classList.toggle('progress',amount>0)
 if(amount>0)button.style.setProperty('--pct',clamp(amount,0,1)*100+'%')
}
function hud(){
const a=G.me,t=Math.max(0,Math.ceil(G.left)),ready=a.done?.length>=a.goal
$('top').classList.toggle('closing',G.closing)
const timer=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
if($('top').textContent!==timer)$('top').textContent=timer
const status=$('status')
status.className='p '+(a.guard?'ko':'list')
let content
if(a.guard){
const required=coop?G.need-G.esc:Math.min(G.hits,n===3?2-G.esc:G.hits)
content='敲倒'+Array.from({length:required},(_,i)=>'<i class="'+(i<G.knocked?'k':'')+'"></i>').join('')+' '+G.knocked+' / '+required
}else{
const names=MAP.st.map(q=>q.short||q.name)
const left=a.list.map(id=>MAP.st[id])
const done=a.done.slice(-Math.min(ready?3:2,a.done.length))
content=done.map(i=>'<p class="ok"><u></u>'+names[i]+'</p>').join('')+left.slice(0,Math.max(0,Math.min(3-done.length,a.goal-a.done.length))).map(q=>'<p><u></u>'+names[q.id]+'</p>').join('')
if(a.ghost)content=''
if(ready&&!a.ghost)content+='<p>去绿门溜走</p>'
}
if(status.dataset.value!==content){status.dataset.value=content;status.innerHTML=content}
const use=$('use'),gas=$('gas')
const caption=a.guard?'敲':a.ghost?'丢番茄':'动手'
if(use.textContent!==caption)use.textContent=caption
use.style.fontSize=a.guard?'44px':a.ghost?'24px':'30px'
use.classList.toggle('spirit',!!a.ghost)
use.disabled=a.atPad&&!a.guard?false:a.ghost?!a.haunt:a.guard?!!(a.cool||a.blind):!(a.rescue||a.job)
pressRing(use,a.hold?a.hold/(a.rescue?3:2.5):a.cool?1-a.cool/(a.ghost?7:a.penalty||.65):0)
gas.hidden=a.guard||a.ghost
gas.disabled=!!a.gas
pressRing(gas,a.gas?1-a.gas/10:0)
const cards=ranking(G.scores)
if(cards!==lastCards)$('cards').innerHTML=lastCards=cards
$('dot').hidden=!a.guard
$('dot').style.background=G.target?'#ffcc14':'transparent'
$('fog').hidden=!a.blind
if(a.blind)$('fog').style.animationDelay=(a.blind-2)+'s'
drawLabels()
}
const tags=[]
function drawLabels(){
 const u=+document.body.style.getPropertyValue('--u'),area=$('pins')
 const spots=[],low=15*u,high=H-bottomSafe-17*u
 const camera=display.cam.position
 const labels=partyLabels(G)
 labels.sort((a,b)=>(b.kind==='help')-(a.kind==='help')||dist(camera,a.p)-dist(camera,b.p))
 let used=0
 for(const {p,kind,seat} of labels){
  let title=kind==='guard'?MAP.job:kind==='help'?'救我 · '+nick[seat]:kind==='soul'?nick[seat]+' · 灵魂':nick[seat]
  if(kind==='ally'){
   const done=G.progress[seat]||0
   title+=' '+'●'.repeat(done)+'○'.repeat(3-done)
  }
  const h=kind==='help'?1.24:kind==='soul'?2.39:2.17
  const v=project(p.x,h,p.z)
  const d=dist(camera,p)
  const edge=!v.front||v.x<inset||v.x>W-inset||v.y<0||v.y>high
  const scale=Math.max(.74,u*(edge?.76:clamp(1.22-d*.026,.76,1.12)))
  const pad=(18+Math.min(14,title.length)*6.45)*scale
  const side=(v.x<W/2)===!!v.front?-1:1
  let x=clamp(v.x,inset+pad+7,W-inset-pad-7),y=clamp(v.y,low,high)
  let dir='down'
  if(edge){
   dir=side<0?'left':'right'
   x=side<0?inset+pad+7:W-inset-pad-7
   y=clamp(H*.5+(v.front?0:37*u),low,high)
  }
  // Keep the pointer close to its owner and pack crowded rows around the HUD.
  const free=(x,y)=>{
   if(y<low||y>high||x-pad<inset||x+pad>W-inset)return false
   if(x-pad<inset+162*u&&y<(34+23*n)*u)return false
   if(x+pad>W-inset-225*u&&y<((G.me.guard?66:125)*u))return false
   if(Math.abs(x-W/2)<pad+106*u&&y<(G.me.guard?105:62)*u)return false
   if(y>H-bottomSafe-143*u&&(x+pad>W-inset-228*u||touch&&x-pad<inset+158*u))return false
   return !spots.some(q=>Math.abs(q.x-x)<pad+q.pad&&Math.abs(q.y-y)<13*(scale+q.scale))
  }
  let placed=false
  for(let col=0;col<4&&!placed;col++){
   const px=x-side*col*(pad*2+5)
   for(let row=0;row<36;row++){
    const py=y+Math.ceil(row/2)*(row%2?-1:1)*26*scale
    if(free(px,py)){x=px;y=py;placed=true;break}
   }
  }
  spots.push({x,y,pad,scale})
  let tag=tags[used++]
  if(!tag){
   tag=document.createElement('div');tag.className='badge'
   area.appendChild(tag);tags.push(tag)
  }
  const style='badge '+kind+' '+dir
  if(tag.className!==style)tag.className=style
  if(tag.textContent!==title)tag.textContent=title
  tag.hidden=false
  tag.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%) scale('+scale.toFixed(2)+')'
 }
 for(;used<tags.length;used++)tags[used].hidden=true
}