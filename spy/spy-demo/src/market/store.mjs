import * as T from 'three'

import {plan} from './plan.mjs'
export const navy=0x263d90,blue=0x345ad4,yellow=0xffd329,white=0xfffbfb,steel=0x99acce,black=0x343655
const colors=[0xff6498,0x439cff,0xffc320,0x87cbfb,0xff9649,0xd578d8,0x84d68a]
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,12,8),cylinder=new T.CylinderGeometry(.5,.5,1,12)
const palette=new Map()
const col=c=>{if(!palette.has(c))palette.set(c,new T.Color(c));return palette.get(c)}
export const solid=new T.MeshLambertMaterial({side:T.DoubleSide})
const bright=new T.MeshBasicMaterial({side:T.DoubleSide})
const glass=new T.MeshBasicMaterial({transparent:true,opacity:.14,depthWrite:false})
const shadow=new T.MeshBasicMaterial({color:0x23396a,transparent:true,opacity:.39,depthWrite:false})
const shaded=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
function pigment(g,f){
const a=g.attributes.position,cs=[]
for(let i=0;i<a.count;i++)cs.push(...col(f(a.getX(i),a.getY(i),a.getZ(i),i)).toArray())
g.setAttribute('color',new T.Float32BufferAttribute(cs,3));return g
}
const goods={}
let plant
function loadStock(stock){
if(plant)return
for(const [name,positions] of Object.entries(stock)){
const g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals()
goods[name]=g
}
plant=pigment(goods.plantSmall1,(x,y,z,i)=>y<.36?white:[0x47963a,0x9ed932,0x70bf1f][Math.floor(i/9)%3])
}
const melon=pigment(new T.SphereGeometry(.5,32,10),(x,y,z)=>Math.cos(Math.atan2(x,z)*8+.35*Math.sin(y*18))>0?0x84ce26:0x2d8429)

const sticker=new T.PlaneGeometry()
const leaves=new T.OctahedronGeometry(.5)
function stamp(){
const c=document.createElement('canvas');c.width=c.height=96
const p=c.getContext('2d'),g=p.createRadialGradient(48,48,0,48,48,48)
g.addColorStop(0,'white');g.addColorStop(.45,'#ffffffb9');g.addColorStop(1,'#ffffff00')
p.fillStyle=g;p.fillRect(0,0,96,96)
return new T.CanvasTexture(c)
}
shadow.map=stamp()
export function batch(scene,dynamic=false){
const groups=new Map(),matrix=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),rot=new T.Euler(),scale=new T.Vector3()
let root=new T.Matrix4()
function add(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,mat=solid){
const key=g.id*100000+mat.id
let set=groups.get(key)
if(!set){set={g,mat,rows:[],n:0};groups.set(key,set)}
matrix.compose(pos.set(x,y,z),quat.setFromEuler(rot.set(rx,ry,rz,'YXZ')),scale.set(w,h,d)).premultiply(root)
if(!set.mesh)set.rows.push([matrix.clone(),col(c)])
else {set.mesh.setMatrixAt(set.n,matrix);set.mesh.setColorAt(set.n,col(c))}
set.n++
}
function flush(){
for(const a of groups.values()){
if(!a.mesh){
const m=a.mesh=new T.InstancedMesh(a.g,a.mat,Math.max(a.n,dynamic?720:0))
m.frustumCulled=!dynamic
a.rows.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)})
a.rows=null;scene.add(m)
}
const m=a.mesh
m.count=a.n
if(dynamic)m.visible=a.n>0
if(a.n)for(const attr of [m.instanceMatrix,m.instanceColor]){
 if(!attr)continue
 if(dynamic){attr.clearUpdateRanges();attr.addUpdateRange(0,a.n*attr.itemSize)}
 attr.needsUpdate=true
}
a.n=0
}
}
const box=(...a)=>add(cube,...a),ball=(...a)=>add(sphere,...a),tube=(...a)=>add(cylinder,...a)
const shade=(x,z,w,d,y=.009)=>add(sticker,x,y,z,w,d,1,white,-Math.PI/2,0,0,shadow)
return {add,box,ball,tube,shade,flush,base:m=>root=m}
}
export function basket(b,x,y,z,c=yellow){
const {box}=b
box(x,y,z,.6,.04,.39,c)
for(let s of [-1,1]){
box(x,y+.265,z+s*.19,.63,.048,.044,c)
box(x+s*.29,y+.265,z,.048,.048,.4,c)
for(let j=-3;j<=3;j++)box(x+j*.092,y+.13,z+s*.18,.041,.26,.036,c)
for(let j=-1;j<=1;j++)box(x+s*.28,y+.13,z+j*.09,.04,.26,.043,c)
box(x+s*.22,y+.366,z,.035,.232,.035,navy)
box(x+s*.114,y+.15,z,.196,s>0?.3:.222,.206,s>0?0xf75694:0x53c2ff)
}
box(x,y+.48,z,.47,.036,.04,navy)
}
export function cart(b,x,y,z,loaded=true){
const {box,tube}=b
for(let s of [-1,1]){
for(let t of [-1,1]){
tube(x+s*.32,y+.106,z+t*.395,.206,.072,.206,black,0,0,1.571)
tube(x+s*.32,y+.106,z+t*.395,.097,.078,.097,steel,0,0,1.571)
box(x+s*.32,y+.198,z+t*.395,.055,.134,.057,steel)
box(x+s*.347,y+.631,z+t*.465,.046,.519,.046,steel)
box(x+s*.345,y+.433+t*.021,z,.05,.053,1.01,steel)
}
box(x+s*.32,y+.257,z,.052,.052,.95,steel)
box(x+s*.328,y+.559,z-.486,.057,.881,.058,steel,-.22)
box(x+s*.346,y+.877,z,.056,.055,1.005,steel)
box(x,y+.876,z+s*.465,.718,.056,.049,steel)
box(x,y+.663,z+s*.465,.686,.027,.028,steel)
box(x+s*.35,y+.663,z,.022,.025,.953,steel)
for(let j=-3;j<=3;j++){
box(x+s*.344,y+.66,z+j*.115,.025,.416,.024,steel)
box(x+j*.09,y+.662,z+s*.46,.023,.415,.023,steel)
}
}
box(x,y+.984,z-.588,.78,.084,.09,blue)
box(x,y+.412,z,.692,.032,.958,steel)
if(loaded)for(let j=0;j<5;j++)box(x+(j%2-.5)*.286,y+.61,z+Math.floor(j/2)*.279-.31,.264,.32+.09*(j%3),.247,colors[j])
}
import {installPranks} from './pranks.mjs'
export function store(scene,stock){
loadStock(stock)
let b=batch(scene),{add,box,ball,tube,shade}=b
const world=new T.Matrix4()
function base(x=0,z=0,a=0){b.base(world.makeRotationY(a).setPosition(x-21,0,z-12.5))}
base()
const tiles=new T.PlaneGeometry(42,25,42,25).toNonIndexed()
pigment(tiles,(x,y,z,i)=>(Math.floor(i/6)%42+Math.floor(i/252))%2?0xdfeafa:0xb1c9f3)
const floor=new T.Mesh(tiles,shaded);floor.rotation.x=-Math.PI/2;scene.add(floor)
const roof=new T.Group();scene.add(roof);roof.name="Roof";const ceil=batch(roof)
specials(roof)
ceil.base(new T.Matrix4().makeTranslation(-21,0,-12.5))
ceil.box(21,4.42,12.5,43,.24,26,0xdce4f6)
for(let j=0;j<9;j++){
ceil.box(21,4.287,j*3,42,.038,.055,0x9caecc)
for(let i=0;i<8;i++){
ceil.box(i*5.25,4.284,j*3+1.5,.044,.036,3,0xa3b1cd)
if(j===8)continue
ceil.box(i*5.25+2.5,4.209,j*3+1.5,3.48,.145,.643,steel)
ceil.box(i*5.25+2.5,4.131,j*3+1.5,3.34,.045,.525,0xfffef8,0,0,0,bright)
}
}
ceil.flush()
// The four old box walls are replaced by glass and high windows in outside.mjs.
for(let [x,z] of plan.doors){
const door=batch(x?roof:scene),box=door.box
door.base(new T.Matrix4().makeRotationY(x?Math.PI:Math.PI/2).setPosition(x-21,0,z-12.5))
box(0,1.34,.014,2.66,2.68,.1,0x9febef)
for(let a of [-1,0,1])box(a*1.32,1.34,.089,.076,2.7,.08,white)
box(0,1.1,.11,2.68,.22,.065,0x04af8b)
box(0,2.84,.09,2.86,.54,.147,0x05966f)
box(0,.01,.686,2.666,.02,1.284,0x32d79e)
for(let s of [-1,1])box(s*.092,2.85,.185,.33,.082,.052,white,0,0,-s*.7)
box(0,2.76,.189,.082,.236,.05,white);door.flush()
}
function pot(x,y,z){
add(plant,x,y,z,.458,.521,.458,white,0,0,0,shaded)
box(x,y+.109,z,.311,.218,.311,white)
for(let j=0;j<8;j++){let a=j*Math.PI/4;add(leaves,x+.144*Math.cos(a),y+.392,z-.144*Math.sin(a),.208,.477,.191,j%2?0x75bb19:0x9bdc37,0,a,-.62)}
}
function load(x,y,z,k,c,h,w){
const type=['carton','soda-bottle','soda-can','loaf'][k]
add(goods[type],x,y,z,w,h,k===3?w*.61:w,c)
if(k===3)for(let i=-1;i<=1;i++)box(x+i*w*.23,y+h*.959,z,.037,.017,w*.32,0xfacb76,0,.38)
if(k===1){tube(x,y+h*.416,z,w*1.016,h*.287,w*1.016,white);tube(x,y+h*.964,z,w*.493,h*.095,w*.493,white)}
if(k===2){tube(x,y+h*.48,z,w*1.016,h*.438,w*1.016,white);tube(x,y+h*.98,z,w*.93,h*.041,w*.93,steel)}
if(k===0){box(x,y+h*.241,z,w*1.018,h*.151,w*1.018,white);box(x,y+h*.969,z,w*1.01,.023,w*.23,white)}
}
for(let [idx,[kind,x,z,w,d,h]] of plan.fixtures.entries()){
b.flush();b=batch(scene);({add,box,ball,tube,shade}=b)
const vert=w<d,L=Math.max(w,d),D=Math.min(w,d)
base(x+w/2,z+d/2,vert?(x<21?Math.PI/2:-Math.PI/2):0)
shade(.07,.08,L*1.73,D*2.45)
if(kind==='cold'){
base(x+w/2,z+d/2-.42)
let n=Math.round(w/1.39),u=w/n
box(0,h/2,0,w,h,d,navy)
for(let j=0;j<n;j++){
let a=(j+.5)*u-w/2
box(a,1.276,.572,u-.127,2.21,.052,0x608fce)
for(let l=0;l<4;l++){
box(a,l*.508+.244,.788,u-.09,.048,.469,0xeafaff)
if(idx===2&&[2,9,10].includes(j))continue
const k=(l+j)%4===1?0:1
for(let m=0;m<3;m++)load(a+(m-1)*(u-.17)/3,l*.508+.273,.802,k,colors[(j+2*l)%6],k?.43:.412,k?.243:.302)
}
box(a,1.283,1.035,u-.078,2.24,.019,0xbceaff,0,0,0,glass)
box(a-u*.466,1.28,1.042,.054,2.27,.047,0xb5c6dd)
box(a+u*.376,1.202,1.072,.046,.63,.056,white)
box(a,2.371,.974,u-.145,.05,.12,white,0,0,0,bright)
box(a-.238,1.96,1.07,.076,.729,.011,0xffffff,0,0,-.46,glass)
}
box(0,h,.233,w,.13,d+.47,yellow)
}else if(kind==='shelf'||kind==='pantry'){
const high=kind==='pantry',rows=high?4:2,unit=(h-.117)/rows
box(0,.084,0,L,.168,D,navy)
box(0,.134,0,L+.021,.052,D+.025,yellow)
box(0,h*.49,high?-D*.4:0,L,h*.97,.142,blue)
for(let s of [-1,1])box(s*(L/2-.055),h*.5,0,.114,h,D,blue)
for(let j=0;j<rows;j++){
const y=.148+j*unit
box(0,y,0,L-.11,.049,D-.023,0xe7edff)
if(idx===9)continue
const k=(j+idx)%3,step=high?.456:.406,N=Math.floor((L-.26)/step)
for(let side of high?[1]:[-1,1]){
for(let m=0;m<N;m++){
const c=colors[(Math.floor(m/3)+idx+j*2)%7]
load((m-(N-1)/2)*step,y+.027,side*(D/2-.225),k,c,unit*(k===2?.76:.82),step*[.858,.544,.721][k])
}
}
}
box(0,h+.013,0,L+.075,.094,D+.074,yellow)
if([6,9,10].includes(idx))pot(-L*.359,h+.066,0)
}else if(kind==='till'){
box(0,.434,0,w,.865,d,blue)
box(0,.089,0,w+.012,.119,d+.018,yellow)
box(0,.88,0,w+.061,.099,d+.063,yellow)
box(-.453,.949,0,w-.974,.043,d-.19,black)
for(let s of [-1,1])box(-.46,.984,s*.56,w-.97,.073,.08,steel)
box(.926,.954,0,.96,.072,d-.12,steel)
box(.94,1.04,0,.455,.102,.359,black);box(.94,1.192,0,.107,.324,.126,black)
box(.94,1.356,0,.641,.405,.12,black)
if(idx===12)box(.94,1.356,.064,.538,.305,.015,0x84dbdc)
for(let k=0;k<(idx===12?1:3);k++)load(-1.137+k*.491,.978,0,k,colors[k],.324,.211)
}else if(kind==='melon'){
box(0,.37,0,w,.74,d,blue)
for(let s of [-1,1]){
box(0,.755,s*(d/2-.067),w,.215,.163,yellow);box(s*(w/2-.071),.755,0,.155,.215,d,yellow)
}
}else if(kind==='bakery'){
box(0,.38,0,w,.76,d,blue);box(0,.756,0,w+.04,.094,d+.041,yellow)
for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)load(i*.483,.808,j*.396,3,0xef9f44,.252,.433)
}else if(kind==='carts'){
base(x+w/2,z+d/2,Math.PI)
for(let i=0;i<5;i++)cart(b,0,0,(i-2)*.716,false)
}
}
b.flush()
return installPranks(scene,{batch,melon,goods})
}

// Print the store's own specials once, including the fruit mascots.
function specials(scene){
 const prints=[
 ['今天不卖球','西瓜请勿运球','#ff9282','#812350'],
 ['买一送一','买一瓶，送一个盖','#bdf3cf','#10544f'],
 ['全场半价','第二半也要付钱','#ffe5ab','#903651'],
 ['本店有瓜','吃瓜请先结账','#a2ecff','#124b92'],
 ['今日特价','空气免费续杯','#ffb9d3','#82235b']
 ]
 // Four of the sale posters stay, re-hung in the low glass band below eye level.
 prints.slice(0,4).forEach(([title,line,bg,ink],i)=>{
 const c=document.createElement('canvas');c.width=768;c.height=512
 const a=c.getContext('2d')
 const circle=(x,y,r,color)=>{a.fillStyle=color;a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fill()}
 const rect=(x,y,w,h,color)=>{a.fillStyle=color;a.fillRect(x,y,w,h)}
 rect(0,0,768,512,'white');rect(12,12,744,488,bg)
 circle(565,271,163,'#ffffff82')
 a.fillStyle=ink;a.font='900 90px Noto,sans-serif';a.fillText(title,45,212,346)
 a.font='700 42px Noto,sans-serif';a.fillText(line,48,305,353)
 for(let k=0;k<3;k++)circle(65+k*33,374,10,ink)
 a.translate(565,260);a.rotate(.19)
 if(i===0||i===3){
 circle(0,0,137,'#207253');circle(0,0,124,'#daf577');circle(0,0,110,'#fc5061')
 for(let k=0;k<9;k++)circle(89*Math.cos(k*.7),89*Math.sin(k*.7),6,ink)
 }else if(i===2){
 circle(0,0,135,'#fff');circle(0,0,113,'#ed5260')
 a.fillStyle='white';a.font='bold 128px Noto,sans-serif';a.fillText('½',-54,46)
 }else{
 rect(-49,-144,98,60,'#fff');rect(-60,-162,120,42,ink)
 circle(0,-23,106,'#ff882f');rect(-106,-23,212,168,'#ff882f');rect(-106,-51,212,128,'#ffe677')
 }
 for(const s of [-1,1]){circle(s*35,-20,32,'white');circle(s*35-9,-19,9,'#242046')}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const poster=new T.Mesh(new T.PlaneGeometry(1.41,.94),new T.MeshBasicMaterial({map}))
 poster.position.set([-8,-2,4,10][i],.93,12.462);poster.rotation.y=Math.PI;scene.add(poster)
 })
}
