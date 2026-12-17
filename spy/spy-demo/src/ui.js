let G,game,rounds,round=0,mapI=-1,coop=false,n=5,touch=matchMedia('(pointer:coarse)').matches,paused=true
let input={},keys={},stick,drag,action,lastCards=''
let previous,ending=0,enteredAt=0
function setup(){
ending=0
loadMap(rounds[round].map)
game=match(MAP,[0],Math.random,rounds[round])
initialScores=game.scores.slice();G=game.observe(0)
G.cam={};previous=null;G.cy=Math.PI+(G.me.x>0?.28:-.28);game.ppl[0].yaw=G.cy;G.me.yaw=G.cy;G.cp=G.me.guard?.124:.31
updCam(0);reset()
}
function play(){
restMusic(false)
enteredAt=performance.now();reset();paused=false;screenName='play';$('mute').className='ic playing';$('notice').hidden=true;hud();$('menu').hidden=true;$('hud').hidden=false
$('right').hidden=$('stick').hidden=!touch
wake()
if(!touch)cv.requestPointerLock?.()?.catch(()=>{})
}
let prepareMap=null,deck={},loadingRound=false
try{deck=JSON.parse(localStorage.getItem('spy.maps'))||{}}catch{}
async function beginRound(totals){
 if(loadingRound)return
 loadingRound=true
 try{
  const count=thumbs.length
  let bag=deck.bag?.filter(i=>Number.isInteger(i)&&i>=0&&i<count)||[]
  if(mapI>=0&&!bag.includes(mapI))bag=[]
  if(!bag.length){
   bag=shuffle(Array.from({length:count},(_,i)=>i),Math.random)
   if(count>1&&bag.at(-1)===deck.last)bag.unshift(bag.pop())
  }
  const i=bag.splice(mapI<0?-1:bag.indexOf(mapI),1)[0]
  if(prepareMap)await prepareMap(i)
  rounds[round].map=i
  if(totals)rounds[round].scores=totals
  setup();play()
  deck={last:i,bag};mapI=-1
  try{localStorage.setItem('spy.maps',JSON.stringify(deck))}catch{}
 }finally{loadingRound=false}
}
function start(totals){
 round=0;rounds=series(n,coop,Math.random,0)
 return beginRound(Array.isArray(totals)?totals:null)
}
function update(dt){
if(paused)return
if(ending){
 ending-=dt
 for(const q of G.ghosts||[])q.age+=dt
 G.me.swing=Math.max(0,G.me.swing-dt)
 for(const p of G.ppl){
 if(p.down)p.fall=Math.min(1,p.fall+dt*1.55)
 if(p.guard)p.swing=Math.max(0,p.swing-dt)
 }
 if(ending<=0)menu('end')
 return
}
if(!stick){
input.f=+(keys.KeyW||keys.ArrowUp||0)- (keys.KeyS||keys.ArrowDown||0)
input.r=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0)
}

const [x,z]=steer(dt)
game.step(dt,{0:{x,z,yaw:G.cy,pitch:G.cp,use:G.me.ghost?input.haunt!=null:input.use,target:input.haunt,gas:input.gas}})
previous={shots:G.shots,me:G.me,ppl:G.ppl,ghosts:G.ghosts};Object.assign(G,game.observe(0))
if(G.me.guard||G.me.ghost)input.use=false
input.gas=false;input.haunt=null
for(const e of G.events)hear(e,G.me)
footsteps()
if(G.over){
 if(G.me.ghost&&!previous.me.ghost)ending=.96
 else if(G.events.some(e=>e.kind==='bonk'))ending=.74
 else menu('end')
}
}
let screenName='',initialScores,totals=false,noticeTimer,previews
function notice(txt){
 clearTimeout(noticeTimer);$('notice').textContent=txt;$('notice').hidden=false
 noticeTimer=setTimeout(()=>$('notice').hidden=true,1350)
}
function poseScene(type,t=0){
 if(display.pose)return display.pose(type,t)
 let eye=[1,1.35,9],at=[1,1.22,3],deg=36
 const actor=(suit,hair,x,z,yaw,eye,extra={})=>({token:3,suit,hair,x,z,yaw,eye,ph:0,pitch:0,mv:0,swing:0,...extra})
 const guard=(x,z,yaw)=>actor(0,0,x,z,yaw,-.7,{guard:true,posing:true})
 let ppl=[actor(0,0,2.35,5.1,.55,-.75,{acting:true}),guard(.75,2.2,-.7),actor(1,1,-1.3,.6,.5,0),actor(2,5,3.2,.6,-.6,0)]
 if(type==='end'){
 at[1]=1.15;ppl=[actor(0,0,2.3,4.6,-.2,.7,{angry:2.3}),guard(3.3,2.2,-.3),actor(2,2,1.5,2.2,.2,0,{angry:2.2})]
 }
 const bare=typeof type==='number'
 if(bare){
 eye=[0,1.05,type?6:4.6];at=[0,type?.82:.86,0];deg=24
 ppl=type?[actor(0,0,-1.45,0,.2,.7),actor(2,2,0,.25,0,-.7),actor(1,1,1.45,0,-.2,-.7)]:[guard(0,0,.15)]
 }else{
 deg=360/Math.PI*Math.atan(Math.tan(Math.PI/10)*Math.max(1,844/390*H/W))
 for(const p of ppl)p.eye+=.12*Math.sin(t*1.9+p.x)
 }
 if(type==='home'&&$('menu').classList.contains('table')){
  if(W<H){
   deg=59;eye=[.75,1.56,9];at=[.75,-1.75,2.2]
   ppl=[guard(.75,2.2,-.42),actor(1,1,-.65,1.1,.42,.2),actor(2,5,2.19,1.15,-.47,-.5)]
  }else{
   ppl[1].x=1.19
   ppl[1].yaw=-.38
   ppl[0].x=3.55
  }
 }
 const d=at.map((v,i)=>v-eye[i]),len=Math.hypot(...d)
 display.frame({bare,pose:true,changed:[],t,ppl,me:{token:-1,guard:true,x:999,z:999},smoke:[],alarms:[]},{eye,dir:d.map(v=>v/len),fov:deg*Math.PI/180},t*.35)
}
function cards(){
 if(!previews){
 display.resize(464,236,1)
 previews=[0,1].map(i=>{poseScene(i);return cv.toDataURL()})
 size()
 }
 return previews
}
function guide(){
 $('guide').showModal()
}
function choose(){
 const guards=coop?1+(n>=6):n>=6?2:1
 $('panel').innerHTML='<button class="b q" id="back" style="left:28px;top:20px;height:40px;padding:0 20px;font-size:15px">返回</button><h1 style="left:126px;top:20px">今天怎么闹？</h1><button id="how" class="b q" style="right:32px;top:16px;height:43px">玩法说明</button>'+
 cards().map((url,i)=>'<button class="card '+(i===+coop?'on':'')+'" style="left:'+(28+i*248)+'px"><img src="'+url+'"><h2>'+(i?'一起捣蛋':'抓人')+'</h2><p>'+(i?'电脑当保安，各做三件再溜':'轮流当保安，捣蛋各做三件')+'</p></button>').join('')+
 '<div id="maps">'+['超市','教室','海滩','动物园','西餐厅','婚礼'].slice(0,thumbs.length).map((m,i)=>'<button class="map '+(i===mapI?'on':'')+'" style="background-image:url(data:image/webp;base64,'+(thumbs[i]||thumbs[0])+')"><b>'+m+'</b></button>').join('')+'</div>'+
 '<section style="left:28px;bottom:34px"><button class="b q" id="less" style="width:48px;height:48px;padding:0;font-size:26px">−</button><span style="font:400 38px/1 var(--sm)">'+n+' 人</span><button id="more" class="b q" style="width:48px;height:48px;padding:0;font-size:26px">+</button><span>'+guards+' 个'+(coop?'电脑':'')+'保安，'+(coop?n:n-guards)+' 个捣蛋</span></section>'+
 '<button id="rand" class="b q" style="left:540px;bottom:32px;padding:0 20px;font-size:16px">' + (mapI<0?'自动轮换':'恢复轮换') + '</button><button class="b" id="begin" style="left:668px;bottom:32px;width:148px">开始</button>'
 $('back').onclick=()=>menu('home')
 document.querySelectorAll('.card').forEach((b,i)=>b.onclick=()=>{coop=!!i;n=Math.max(coop?1:2,n);choose()})
 document.querySelectorAll('.map').forEach((b,i)=>b.onclick=()=>{mapI=i;choose()})
 $('less').onclick=()=>{n=Math.max(coop?1:2,n-1);choose()}
 $('more').onclick=()=>{n=Math.min(8,n+1);choose()}
 $('rand').onclick=()=>{mapI=-1;choose()}
 $('how').onclick=guide;$('begin').onclick=start
}
function results(){
 const final=round===rounds.length-1,points=G.scores.map((v,i)=>({i,v:totals?v:v-initialScores[i]})).sort((a,b)=>b.v-a.v)
 const title=totals?(final&&!coop?'冠军榜':'总分榜'):G.over==='spy'?'捣蛋方赢了':'保安赢了'
 $('panel').innerHTML='<h1 style="left:34px;top:26px;font-size:52px">'+title+'</h1><div style="left:303px;top:54px;opacity:.85">'+MAP.name+'，第 '+(round+1)+' 局，共 '+rounds.length+' 局</div><table style="left:34px;top:96px;width:392px;--row:'+Math.min(42,212/n)+'px">'+points.map(({i,v},rank)=>{
 const p=game.ppl[i],desc=p.guard?'保安，敲倒 '+(p.knocks||0)+' 个':'捣蛋 '+p.done.length+' 样'+(p.out?'，溜了':p.down?'，躺了':'')
 return '<tr class="'+(i?'':'me')+'"><td>'+nick[i]+'</td><td>'+(totals?(final&&!coop&&v===points[0].v?'冠军':'第 '+(points.findIndex(q=>q.v===v)+1)+' 名'):desc)+'</td><td>'+(!totals&&v>0?'+':'')+v+'</td></tr>'
 }).join('')+'</table><section style="left:34px;bottom:20px;gap:10px"><button class="b" id="next">'+(final?'再来':'下一局')+'</button><button class="b q" id="sum">'+(totals?'看本局':'看总分')+'</button><button class="b q" id="home">首页</button></section>'
 $('next').onclick=()=>{if(loadingRound)return;if(final)return start(G.scores.slice());round++;beginRound()}
 $('sum').onclick=()=>{totals=!totals;results()}
 $('home').onclick=()=>menu('home')
}
function menu(state){
 restMusic(state==="pause")
 paused=true;screenName=state;document.exitPointerLock?.();reset()
 $('mute').className='ic';$('notice').hidden=true;$('menu').className=state
 $('menu').hidden=false;$('hud').hidden=true
 if(state==='choose')return choose()
 if(state==='end'){totals=false;results();poseScene(state);return}
 if(state==='home'){
 $('panel').innerHTML='<h1>间谍过家家</h1><p>装成路人，干完坏事，溜</p><section style="left:36px;bottom:32px"><button id="go" class="b">开始玩</button><button id="friends" class="b q">和朋友玩</button></section>'
 if(touch&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches)$('panel').insertAdjacentHTML('beforeend','<small class="install">想全屏玩？点分享，选“添加到主屏幕”</small>')
 $('go').onclick=()=>menu('choose');$('friends').onclick=()=>notice('和朋友玩还没做好')
 poseScene(state);return
 }
 $('panel').innerHTML='<h1 style="left:34px;top:60px">歇一会儿</h1><div style="left:34px;top:135px;line-height:2">'+MAP.name+'，第 '+(round+1)+' 局，共 '+rounds.length+' 局</div><section style="left:34px;bottom:58px"><button class="b" id="resume">继续</button><button class="b q" id="home">回首页</button></section>'
 $('panel').insertAdjacentHTML('beforeend','<label class="speed">转视角快慢 <input type="range" id="speed" min="45" max="200" step="5" value="'+Math.round(sensitivity*100)+'"><output id="pct"></output></label>')
 $('speed').oninput=()=>{sensitivity=+$('speed').value/100;$('pct').textContent=$('speed').value+'%';try{localStorage.setItem('spy-look',sensitivity)}catch{}}
 $('speed').oninput()
 $('resume').onclick=play;$('home').onclick=()=>menu('home')
}
$('stop').onclick=()=>menu('pause')
