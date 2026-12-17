import * as T from 'three'
import {batch} from '../market/store.mjs'
const torus=new T.TorusGeometry(.5,.098,7,22),leaf=new T.OctahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,10)
const pane=new T.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false})
const ink=new T.MeshBasicMaterial()
const W=0xfff9ec,Y=0xffc132,R=0xed454f,G=0x62ad49,D=0x272744,F=0xffbe8c
const colors=[R,Y,0x89d3eb,0xf481bb,0x7cc059,0x965bd7]
const pi=Math.PI
export function palette(b,group){
 const {box:B,ball:L,tube:C,add,shade}=b
 const O=(x,y,z,w,d,c,rx=pi/2,ry=0,rz=0)=>add(torus,x,y,z,w,w,d,c,rx,ry,rz)
 const K=(...args)=>add(cone,...args)
 const glass=(x,y,z,w,h,d,c)=>B(x,y,z,w,h,d,c,0,0,0,pane)
 function label(text,x,y,z,w,h,bg,fg=W,angle=0,tilt=0){
  const c=document.createElement('canvas');c.width=512;c.height=Math.max(64,Math.round(512*h/w))
  const g=c.getContext('2d')
  g.fillStyle='#'+bg.toString(16).padStart(6,'0');g.fillRect(0,0,c.width,c.height)
  g.fillStyle='#'+fg.toString(16).padStart(6,'0');g.textAlign='center';g.textBaseline='middle'
  g.font='700 '+Math.min(c.height*.77,457/text.length)+'px Noto,sans-serif'
  g.fillText(text,256,c.height*.51,472)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
  obj.position.set(x,y,z);obj.rotation.set(tilt,angle,0,'YXZ');group.add(obj)
 }
 function plant(x,z,s=1,y=0,flower=false){
  C(x,y+.23*s,z,.62*s,.45*s,.62*s,W)
  for(let j=0;j<7;j++){
   const a=j*2.4,u=Math.cos(a),v=Math.sin(a)
   add(leaf,x+.27*u*s,y+(.68+j%2*.17)*s,z+.27*v*s,.53*s,.99*s,.47*s,[G,0x208f61,0x98c942][j%3],0,-a,-.62)
   if(flower)L(x+.29*u*s,y+(.94+j%2*.21)*s,z+.29*v*s,.32*s,.29*s,.32*s,j%3?0xff88b6:W)
  }
  shade(x,z,.91*s,.83*s)
 }
 function face(x,y,z,s,c=F){
  L(x,y,z,1*s,.86*s,.92*s,c)
  for(const i of [-1,1]){
   L(x+i*.18*s,y+.06*s,z+.418*s,.24*s,.25*s,.12*s,W)
   L(x+i*.18*s,y+.07*s,z+.477*s,.09*s,.104*s,.045*s,D)
  }
 }
 function duck(x,y,z,s){
  L(x,y+.31*s,z,1.01*s,.63*s,.91*s,Y);face(x,y+.69*s,z+.2*s,.66*s,Y)
  L(x,y+.61*s,z+.52*s,.48*s,.15*s,.38*s,0xff7636)
  for(const i of [-1,1])L(x+i*.44*s,y+.32*s,z,.24*s,.34*s,.62*s,0xffad1f)
 }
 function cake(x,y,z,s){
  for(let i=0;i<3;i++){
   const w=s*(1.5-.32*i)
   C(x,y+s*(i*.32+.16),z,w,.32*s,w,i===1?0xffb7d7:W)
   for(let j=0;j<10;j++)L(x+w*.47*Math.cos(j*.628),y+s*(i*.32+.26),z+w*.47*Math.sin(j*.628),.143*s,.14*s,.143*s,i===1?W:R)
  }
 }
 function desk(x,z,w=2,d=1.22,h=.85,c=0xe49a57,y=0){
  B(x,y+h-.068,z,w,.136,d,c)
  for(let a of [-1,1])for(let b of [-1,1])B(x+a*(w*.5-.14),y+h*.46,z+b*(d*.5-.12),.103,h*.92,.103,0x805441)
  shade(x,z,w*1.42,d*1.54)
 }
 // Build in local coordinates, then place and turn the whole piece. label() is not affected.
 function at(x,z,yaw,fn,y=0){b.base(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));fn();b.base(new T.Matrix4())}
 const glow=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>B(x,y,z,w,h,d,c,rx,ry,rz,ink)
 // stops: [[0,0x...],[1,0x...]] from the horizon up
 function dome(stops){
  const c=document.createElement('canvas');c.width=4;c.height=256
  const g=c.getContext('2d'),f=g.createLinearGradient(0,256,0,0)
  for(const [p,h] of stops)f.addColorStop(p,'#'+h.toString(16).padStart(6,'0'))
  g.fillStyle=f;g.fillRect(0,0,4,256)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.SphereGeometry(66,32,12,0,2*pi,0,pi/2),new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false}))
  m.renderOrder=-10;m.frustumCulled=false;m.onBeforeRender=(r,q,cam)=>{m.position.set(cam.position.x,-1,cam.position.z);m.updateMatrixWorld()}
  group.add(m)
 }
 return {b,B,L,C,O,K,glass,label,plant,face,duck,cake,desk,shade,at,glow,dome,colors,W,Y,R,G,D,F,pi}
}
export function locationScene(scene,d){
 const roof=new T.Group();roof.name='Roof';scene.add(roof)
 const all=batch(scene),k=palette(all,scene),{B,L,C,plant,label}=k
 const [tile,alternate,wall,trim]=d.palette
 B(0,-.15,0,42,.24,25,tile)
 for(let i=0;i<21;i++)for(let j=0;j<25;j++)B(i*2-20,-.05,j-12,1.996,.1,.995,(i+j)%2?tile:alternate)
 if(!d.outdoor){
  for(let sign of [-1,1]){
   B(0,2.48,sign*12.62,42,5,.24,wall)
   B(sign*21.12,2.48,0,.24,5,25,wall)
   for(const [y,h] of [[.69,1.36],[4.46,.18]]){
    B(0,y,sign*12.45,42,h,.1,trim)
    B(sign*20.95,y,0,.1,h,25,trim)
   }
  }
  const r=batch(roof)
  r.box(0,5,0,42,.25,25,W)
  for(let i=-18;i<=18;i+=6)for(let j=-9;j<=9;j+=6){
   r.box(i,4.78,j,3.6,.15,1.04,trim);r.box(i,4.68,j,3.4,.06,.9,W,0,0,0,ink)
  }
  r.flush()
 }else{
  B(0,-.18,0,190,.22,180,d.ground||tile)
  for(let i=0;i<12;i++){
   const x=(i*17)%59-30,z=i%2?-32:33
   for(let a=-1;a<=1;a++)L(x+a*1.82,6+i%3*1.7,z,4-a*a,2.84-a*a,3,W)
  }
 }
 for(const [x,z,a] of [[-20.81,0,pi/2],[13,12.31,pi]]){
  const m=new T.Matrix4().makeRotationY(a).setPosition(x,0,z)
  all.base(m);B(0,1.32,0,2.72,2.64,.19,0x8cdecf)
  for(let i of [-1,0,1])B(i*1.34,1.35,.09,.08,2.7,.1,W)
  B(0,2.88,0,2.98,.61,.29,0x079966)
  for(let i of [-1,1])B(i*.11,2.91,.175,.38,.08,.06,W,0,0,-i*.68)
  B(0,2.8,.18,.081,.26,.07,W);B(0,.012,.6,2.8,.023,1.25,0x13ba81)
  all.base(new T.Matrix4())
 }
 d.backdrop(k)
 const [x,z]=d.pad
 C(x,.51,z,.82,1.02,.82,trim);C(x,1,z,.94,.15,.94,W);C(x,1.16,z,.57,.22,.57,R)
 B(x,.68,z,1.53,.52,.9,trim)
 for(const sign of [-1,1])label(d.trick,x,.68,z+sign*.46,1.48,.5,trim,W,sign===1?0:pi)
 d.switch?.(k,x,z)
 all.flush()
 const pairs=d.areas.map(([x,z,w,h,top,yaw=0],i)=>[false,true].map(bad=>{
  const group=new T.Group();scene.add(group)
  group.position.set(x,0,z);group.rotation.y=yaw
  const b=batch(group);b.shade(0,0,w*1.43,h*1.6)
  d.item(palette(b,group),i,bad);b.flush()
  return group
 }))
 return (changed,t)=>{
  pairs.forEach(([normal,wrong],i)=>{
   const bad=changed[i]!=null
   normal.visible=!bad;wrong.visible=bad
   if(bad){
    const f=Math.min(1,Math.max(0,(t-changed[i])/.69)),pop=Math.sin(2*pi*f)*(1-f)
    wrong.scale.set(1-pop*.13,1+pop*.39,1-pop*.13);wrong.rotation.z=pop*.117
   }
  })
 }
}
