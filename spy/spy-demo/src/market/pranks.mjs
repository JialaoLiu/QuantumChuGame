import {plan} from './plan.mjs'
import * as T from 'three'
const white=0xfffcf3,navy=0x202451,lemon=0xffce24,pink=0xff699b,red=0xf5334a,aqua=0x48c8fc
const panel=new T.PlaneGeometry(),band=new T.TorusGeometry(.495,.02,5,28)
const frost=new T.MeshLambertMaterial({transparent:true,opacity:.65,depthWrite:false})
const facets=new T.MeshLambertMaterial({vertexColors:true})
const spike=new T.ConeGeometry(.5,1,6)
function print(text,bg,fg){
 const c=document.createElement('canvas');c.width=384;c.height=144
 const ctx=c.getContext('2d')
 ctx.fillStyle=bg;ctx.fillRect(0,0,384,144)
 ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.strokeRect(7,7,370,130)
 ctx.font='900 107px Noto,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle=fg;ctx.fillText(text,192,77,345)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}
// Two immutable local sets per fixture. Replaying an action restarts only its bounce.
export function installPranks(scene,{batch,melon,goods}){
 const changes=[],labels=new Map()
 function label(b,x,y,z,w,h,text,bg='#fff4ce',fg='#232655',yaw=0,roll=0){
 const key=text+bg+fg
 if(!labels.has(key))labels.set(key,print(text,bg,fg))
 b.add(panel,x,y,z,w,h,1,white,0,yaw,roll,labels.get(key))
 }
 function fixture(id,x,y,z,build,animate){
 const pair=[false,true].map(done=>{
 const g=new T.Group(),b=batch(g)
 const [,u,v,w,d]=plan.fixtures[plan.jobs[id]]
 const cx=u+w/2,cz=v+d/2
 g.position.set((id===2||id===3?x:cx+(id===7?.94:id===5?-.08:0))-plan.width/2,y,(id===2||id===3?z:cz+(id===0?z:0))-plan.depth/2)
 build(b,done);b.flush();scene.add(g)
 return g
 })
 changes.push((stamps,t)=>{const stamp=stamps[id]
 const done=stamp!=null
 pair[0].visible=!done;pair[1].visible=done
 if(!done)return
 const g=pair[1],age=t-stamp,u=Math.min(1,age/1.08)
 const jump=Math.abs(Math.sin(u*Math.PI*2))*(1-u)**1.35
 g.position.y=y;g.rotation.set(0,0,0);g.scale.set(1,1,1)
 animate(g,u,jump)
 })
 }
 function price(b,x,y,z,text,bg,fg,w=.86,roll=0){
 b.box(x,y,z,w,.325,.058,navy,0,0,roll)
 for(const s of [-1,1])label(b,x,y,z+s*.031,w,.327,text,bg,fg,s===1?0:Math.PI,s*roll)
 }
 // The orange balls land in four alternating waves.
 for(let row=0;row<4;row++)fixture(0,19.765,.935,(row-1.5)*.555,(b,done)=>{
 for(let i=0;i<8;i++){
 const x=(i-3.5)*.543,y=.063*Math.sin(i*3+row*7)
 if(!done)b.add(melon,x,y,0,.554,.581,.552,white,.11*row,i*.32,.18*i,facets)
 else{
 b.ball(x,y,0,.556,.556,.556,0xff7812)
 for(const a of [0,Math.PI/2])b.add(band,x,y,0,.56,.56,.56,navy,0,a,i*.63)
 b.add(band,x,y,0,.56,.56,.56,navy,Math.PI/2,0,i*.63)
 }
 }
 },(g,u)=>{const k=Math.max(0,(u-row*.068)/(1-row*.068));g.position.y+=1.37*Math.abs(Math.sin(k*3*Math.PI))*(1-k)**1.5;g.rotation.x=k*Math.PI*2})
 fixture(1,5.725,1.327,4.76,(b,done)=>{
 for(let j=-1;j<=1;j++){
 b.box(j*.97,-.151,0,.044,.18,.046,navy)
 price(b,j*.97,0,0,'￥'+[4,8,6][j+1]*(done?2:1),done?'#e83038':'#fff2c1',done?'#fff87d':'#232655',.881,done?j*.126:0)
 }
 if(done)for(const s of [-1,1])label(b,0,-.373,s*.797,1.426,.414,'翻倍啦','#ffda11','#cd1027',s===1?0:Math.PI,.074)
 },(g,u,j)=>{g.rotation.x=2*Math.PI*u;g.position.y+=j*.69})
 const coldX=j=>plan.fixtures[2][1]+(j+.5)*16/12
 fixture(2,coldX(2),1.274,1.33,(b,done)=>{
 for(let l=0;l<4;l++)for(let j=0;j<3;j++){
 const y=l*.508-.83,x=(j-1)*.367
 b.tube(x,y,-.27,.307,.302,.307,white)
 b.tube(x,y,-.27,.31,.19,.31,done?0x579ae3:pink)
 b.tube(x,y+.165,-.27,.34,.038,.34,done?aqua:0xbe2477)
 if(done)b.box(x,y,-.195,.351,.414,.351,0x86edff,0,0,0,frost)
 }
 label(b,0,1.089,.236,1.21,.279,done?'冰冻酸奶':'鲜酸奶',done?'#2063bf':'#cb3172','#ffffff')
 if(done){
 for(let j=-4;j<=4;j++)b.add(spike,j*.135,.764-.06*Math.sin(j*5),.047,.157,.41+.26*Math.cos(j*4),.164,0x92ecff,Math.PI)
 for(const [x,y,r] of [[-.241,.37,.247],[.25,-.204,.256],[-.28,-.741,.141]]){
 for(let j=0;j<6;j++){
 const a=j*Math.PI/3
 b.box(x+r*.5*Math.sin(a),y+r*.5*Math.cos(a),.058,.042,r,.037,white,0,0,-a)
 for(const s of [-1,1])b.box(x+r*.79*Math.sin(a)+s*.045*Math.cos(a),y+r*.79*Math.cos(a)-s*.045*Math.sin(a),.058,.026,.126,.035,white,0,0,-a-s*.77)
 }
 }
 }
 },(g,u,j)=>{g.rotation.y=.12*Math.sin(u*41)*(1-u);g.scale.x=1-.34*j})
 fixture(3,(coldX(9)+coldX(10))/2,1.26,1.33,(b,done)=>{
 for(let k of [-1,1]){
 for(let l=0;l<4;l++)for(let m=0;m<4;m++){
 const x=k*.667+(m-1.5)*.288,y=l*.508-.984
 b.add(goods['soda-bottle'],x,y,-.292,.192,.407,.192,l%2?0xff751a:0xbf4428)
 b.tube(x,y+.18,-.29,.195,.108,.194,red)
 if(!done)b.tube(x,y+.397,-.29,.103,.052,.103,lemon)
 }
 label(b,k*.667,1.095,.356,1.21,.27,'橘子汽水','#ff6c12','#ffffff')
 }
 if(done){
 for(let j=0;j<22;j++){
 const x=(j-10.5)*.108
 b.ball(x,-.999,.128,.381,.194+.12*Math.sin(8*j),.39,white)
 b.ball(x,.819,.108,.32,.211+.114*Math.cos(3*j),.351,white)
 if(j%3===1){const h=.43+.53*(1+Math.sin(j*1.7));b.ball(x,.81-h/2,.077,.173,h,.183,0xffc452)}
 }
 for(let j=0;j<39;j++)b.ball(1.127*Math.cos(j*5),-.83+(j%12)*.141,.155,.109,.116,.121,j%3?white:lemon)
 for(let k of [-1,1]){
 const mat=new T.Matrix4().makeRotationZ(k*.48).setPosition(.57*k,-.943,.271)
 b.base(mat)
 b.add(goods['soda-bottle'],0,0,0,.339,.86,.339,0xf7760c)
 b.tube(0,.364,0,.353,.24,.351,red)
 b.tube(0,.363,0,.356,.068,.354,white)
 for(let i=0;i<7;i++)b.ball(0,.86+.065*i,.01,.067+.027*i,.117,.126,i%2?white:lemon)
 b.base(new T.Matrix4())
}
 }
 },(g,u,j)=>{g.rotation.z=.093*Math.sin(u*51)*(1-u);g.position.y+=.24*j})
 // Separate shelf rows keep the boxes hinged about their own centres.
 for(let l=0;l<2;l++)fixture(4,11.79,.388+l*.481,5.81,(b,done)=>{
 for(let s of [-1,1])for(let i=-3;i<=3;i++){
 const x=s*.596,z=i*.54,c=[0xff9245,0x5a9eee,0xf66487][l]
 b.box(x,0,z,.279,.405,.495,c)
 label(b,x+s*.141,0,z,.484,.297,'麦片','#ffed75','#631824',s*Math.PI/2,done?Math.PI:0)
 }
 if(l===1)for(let i=-2;i<=2;i++){
 const z=i*.517,y=.539
 b.box(0,y,z,.29,.534,.46,done?pink:lemon)
 for(let s of [-1,1])label(b,.146*s,y,z,.454,.279,'麦片',done?'#d73256':'#ffed75',done?'#ffffff':'#631824',s*Math.PI/2,done?Math.PI:0)
 b.box(0,y+(done?-.244:.244),z,.301,.037,.475,navy)
 }
 },(g,u,j)=>{g.position.y+=.32*j;g.rotation.x=.21*Math.sin(u*4*Math.PI)*(1-u)})
 fixture(5,26.33,1.279,6.57,(b,done)=>{
 const c=done?pink:0xdb9147
 b.box(0,0,0,.703,.61,.39,c)
 for(let s of [-1,1]){
 b.box(.168*s,.387,0,.046,.218,.059,c)
 b.box(.343*s,0,0,.037,.61,.399,done?0xe3387e:0xb6682e)
 if(done){
 b.add(spike,.242*s,.387,0,.24,.274,.161,pink,0,0,-s*.36)
 for(let a of [-1,1]){
 b.ball(.145*s,.098,.202*a,.07,.085,.039,navy)
 b.ball(0,-.044,.214*a,.308,.184,.063,0xffbdd3)
 b.ball(.066*s,-.04,.249*a,.047,.081,.029,navy)
 }
 }else label(b,0,0,s*.201,.564,.209,'购物袋','#fff4d9','#8d4e13',s>0?0:Math.PI)
 }
 b.box(0,.486,0,.38,.051,.059,c)
 },(g,u,j)=>{g.rotation.y=2*Math.PI*u;g.position.y+=j*.93;g.scale.set(1+.31*j,1-.29*j,1+.31*j)})
 fixture(6,5.925,1.293,13.96,(b,done)=>{
 for(let i=-2;i<=2;i++){
 b.box(i*.936,-.11,0,.032,.146,.05,navy)
 price(b,i*.936,0,0,done?'免费':'￥5',done?'#ffde14':'#fff6df',done?'#e51538':'#192657',.782,done?.114*Math.sin(i*4):0)
 }
 if(done)for(let s of [-1,1])for(let i=-2;i<=2;i++)label(b,i*.98,-.66,s*.778,.808,.384,'免费','#e5193f','#ffffff',s>0?0:Math.PI,i*.137)
 },(g,u,j)=>{g.position.y+=j*.61;g.scale.x=1-.49*j;g.rotation.z=.14*Math.sin(u*17)*(1-u)})
 fixture(7,27.35,1.356,10.77,(b,done)=>{
 for(let s of [-1,1])label(b,0,0,s*.092,.581,.335,done?'关机':'￥36.00',done?'#09091c':'#85fff9',done?'#fb4e68':'#133e70',s>0?0:Math.PI)
 if(done){
 for(let j=0;j<3;j++)for(let s of [-1,1])label(b,-.183*j,.303+j*.182,s*.025,.184+j*.063,.153+j*.046,'Z','#20204b','#ffffc0',s>0?0:Math.PI,-.19)
 for(let j=0;j<11;j++)b.box(-.373-j*.118,-.131+.126*Math.cos(j*.91),.394,.202,.022,.301,white,0,0,Math.sin(j*.91)*.736)
 }
 },(g,u,j)=>{g.position.y+=j*.067;g.rotation.z=.176*Math.sin(21*u)*(1-u)})
 return (stamps,time)=>{for(const update of changes)update(stamps,time)}
}
