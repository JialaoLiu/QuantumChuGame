import * as T from 'three'
import {palette} from '../places/kit.mjs'
import {batch,cart} from './store.mjs'

// The shop interior stays in store.mjs. Everything visible past its walls lives here:
// the shell's glazing, the pavement and road, the opposite shops and the two rings of towers.
const PI=Math.PI, SKY=0xcfe3f7
const mix=(a,b,t)=>[16,8,0].reduce((n,s)=>n|Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s,0)
const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
const tint=(c,d)=>mix(c,0xffffff,d)
const darkSide=c=>mix(c,0x3a2c66,.2)
const pane=new T.MeshBasicMaterial({transparent:true,opacity:.14,depthWrite:false})
const ballGeo=new T.SphereGeometry(.5,6,4)
const tubeGeo=new T.CylinderGeometry(.5,.5,1,8)
const ringGeo=new T.TorusGeometry(.5,.098,5,16)

// Recipe towers with flat instanced window panes (2 triangles each, one extra draw call).
// Every tower gets complete inward-facing bays, deeper wainscot and a few awning doors.
function recipes({B,C,K,L,O,at,glow,shade,label,pi,W,win}){
 const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
 function tower(x,z,yaw,w,h,d,body,{far=0,sky=0xa9c8f2,lit=0xffe2a0,seed=1,sides=[0,1,2,3],step=1.95,rise=2}={}){
  const c=mix(body,sky,far),deep=far<.2?0x6f6ab0:mix(0x6f6ab0,sky,Math.min(.9,far*1.15)),on=far<.2?0xffe2a0:mix(0xffe2a0,sky,far*.5)
  const wains=mix(c,0x3a2c66,.28),trim=mix(c,0xffffff,.34),doorC=mix(0x8e615b,sky,far*.3),frameC=mix(0xfff1d9,sky,far*.3)
  const awA=far<.2?[0xf3b7a4,0x92d2c5,0xf4d48c,0xb7a4df][seed%4]:mix(0xf3b7a4,sky,far),awB=far<.2?0xfff3de:mix(0xfff3de,sky,far)
  at(x,z,yaw,()=>{
   B(0,h/2,0,w,h,d,c)
   B(0,h+.18,0,w+.5,.36,d+.5,mix(c,0xffffff,.28))
   B(w*.2,h+.95,-d*.1,w*.28,1.3,d*.3,mix(c,0x4a3f7a,.14))
   B(0,.78,0,w+.22,1.56,d+.22,wains)
   B(0,1.61,0,w+.34,.15,d+.34,trim)
   B(0,.1,0,w+.34,.2,d+.34,mix(wains,0x242044,.25))
   const cy=Math.cos(yaw),sy=Math.sin(yaw),tx=cy*(-x)-sy*(-z),tz=sy*(-x)+cy*(-z)
   const facing=[0,1,2,3].map(s=>[s,[tz,tx,-tz,-tx][s]]).sort((a,b)=>b[1]-a[1]).map(v=>v[0])
   const near=far<.22,doorCount=seed%2?2:3
   for(let k=0;k<doorCount;k++){
    const s=facing[k],a=s*pi/2,nx=Math.sin(a),nz=Math.cos(a),along=s%2?d:w,out=(s%2?w:d)/2+.125,u=(k-(doorCount-1)/2)*Math.min(2.25,along*.3),dx=Math.cos(a)*u,dz=-Math.sin(a)*u
    win(nx*out+dx,1.26,nz*out+dz,1.10,2.20,0,frameC,0,a,0)
    win(nx*(out+.012)+dx,1.22,nz*(out+.012)+dz,.88,2.06,0,doorC,0,a,0)
    B(nx*(out+.02)+dx+.29*Math.cos(a),1.17,nz*(out+.02)+dz-.29*Math.sin(a),.055,.24,.055,0xe8c879,0,a,0)
    for(let q=-1;q<=1;q++)win(nx*(out+.23)+dx+q*.37*Math.cos(a),2.46,nz*(out+.23)+dz-q*.37*Math.sin(a),q===0?.38:.37,.68,0,q%2?awA:awB,1.40,a,0)
    win(nx*(out+.43)+dx,2.38,nz*(out+.43)+dz,1.30,.12,0,awA,0,a,0)
   }
   const drawSides=facing.slice(0,near?3:2)
   for(const s of drawSides){
    const along=s%2?d:w,a=s*pi/2,out=(s%2?w:d)/2+.065
    const colStep=near?1.72:1.98,colN=Math.max(2,Math.floor((along-1.2)/colStep)+1),gap=colN>1?(along-1.2)/(colN-1):0,rowStep=near?1.78:1.94
    let row=0
    for(let y=3.62;y+.60<=h-.32;y+=rowStep,row++){
     for(let i=0;i<colN;i++){
      const u=(i-(colN-1)/2)*gap,block=rnd(seed*7+s*11+Math.floor(row/2)*13+Math.floor(i/3)*5)>.665
      const light=block||rnd(seed+s*17+row*7+i*3)>.95
      win(Math.sin(a)*out+Math.cos(a)*u,y,Math.cos(a)*out-Math.sin(a)*u,.90,1.20,0,light?on:deep,0,a,0)
     }
    }
   }
  })
 }
 function neon(text,x,y,z,yaw,w,h,bg,c){label(text,x,y,z,w,h,bg,c,yaw);at(x,z,yaw,()=>{for(const s of [-1,1]){glow(0,s*h*.56,-.04,w*1.06,.13,.1,c);glow(s*w*.53,0,-.04,.13,h*1.12,.1,c)}},y)}
 return {tower,neon}
}

export function outside(scene,roof){
 const all=batch(scene),k=palette(all,scene),{B,L,C,O,K,glow,at,pi,W,label}=k
 const winGeo=new T.PlaneGeometry(1,1),winMat=new T.MeshBasicMaterial({side:T.DoubleSide})
 const win=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>all.add(winGeo,x,y,z,w,h,d,c,rx,ry,rz,winMat)
 const c8=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>all.add(tubeGeo,x,y,z,w,h,d,c,rx,ry,rz)
 const rO=(x,y,z,w,d,c,rx=PI/2,ry=0,rz=0)=>all.add(ringGeo,x,y,z,w,w,d,c,rx,ry,rz)
 const q=recipes({...k,win})
 k.dome([[0,0xe4f3ff],[.3,0xa8dcff],[1,0x5aa9ec]])
 const blue=0x345ad4,yellow=0xffd329,navy=0x263d90,warm=0xfff1d2,cream=0xfff8e8

 // ---------- Interior side of the new shell: glazed shopfront, high ribbon windows ----------
 const sh=batch(roof)
 const FZ=12.69, BZ=-12.69, EX=21.19, WX=-21.19
 // South (front): low kick plate, full-height glass, blue posts every 3 m (grid centred on the entrance bay).
 sh.box(0,.175,FZ,42,.35,.36,0x2b4db7)
 sh.box(0,1.975,12.615,41.9,3.25,.055,0xbfeaff,0,0,0,pane)
 sh.box(0,3.98,FZ,42,.64,.36,0x2e51c3)
 sh.box(0,4.275,FZ+.03,42.25,.12,.46,0xffedbd)
 sh.box(0,.395,12.57,42,.11,.2,blue)
 sh.box(0,1.975,12.57,42,.11,.2,blue)
 sh.box(0,3.56,12.57,42,.12,.2,blue)
 const posts=[-18.5,-15.5,-12.5,-9.5,-6.5,-3.5,-.5,2.5,5.5,8.5,11.5,14.5,17.5,20.5]
 for(const x of posts){
  sh.box(x,1.975,12.55,.16,3.25,.28,blue)
  sh.box(x,.43,12.53,.26,.16,.34,0x2b4db7)
  sh.box(x,3.52,12.53,.24,.1,.32,0x2b4db7)
 }
 // North, east and west: solid blue lower walls, real openings above the shelving.
 const hiFrame=0xffedc2
 sh.box(0,1.375,BZ,42.4,2.75,.36,blue)
 sh.box(0,4.05,BZ,42.4,.5,.36,hiFrame)
 sh.box(0,.11,-12.5,42.1,.22,.11,navy)
 sh.box(0,2.59,-12.5,42.08,.09,.1,0xffd329)
 function sideBand(x,fixed){
  sh.box(fixed,1.375,0,.36,2.75,25.4,blue)
  sh.box(fixed,4.05,0,.36,.5,25.4,hiFrame)
  sh.box(x<0?-21.005:21.005,.11,0,.11,.22,25.1,navy)
  sh.box(x<0?-21.005:21.005,2.59,0,.1,.09,25.08,0xffd329)
 }
 sideBand(-21,WX);sideBand(21,EX)
 // openings: [along-centre, width]. North gets three ribbons, east three, west two.
 const north=[[-14,11],[0,11],[14,11]],east=[[-7.3,6.0],[0,6.0],[7.3,6.0]],west=[[-6.5,8.0],[6.5,8.0]]
 function openingsX(list){
  const sorted=[...list].sort((a,b)=>a[0]-b[0]);let edge=-21
  for(const [cx,w] of sorted){
   const l=cx-w/2,r=cx+w/2
   if(l>edge+.001)sh.box((edge+l)/2,3.275,BZ,l-edge,1.05,.36,hiFrame)
   sh.box(cx,3.815,BZ+.085,w+.28,.15,.5,blue);sh.box(cx,2.735,BZ+.085,w+.28,.15,.5,blue)
   sh.box(l-.035,3.275,BZ+.085,.15,1.08,.5,blue);sh.box(r+.035,3.275,BZ+.085,.15,1.08,.5,blue)
   sh.box(cx,3.275,BZ+.05,w,1.05,.04,0xc3edff,0,0,0,pane)
   edge=r
  }
  if(edge<21)sh.box((edge+21)/2,3.275,BZ,21-edge,1.05,.36,hiFrame)
 }
 function openingsZ(list,fixed,side){
  const sorted=[...list].sort((a,b)=>a[0]-b[0]);let edge=-12.5
  for(const [cz,w] of sorted){
   const l=cz-w/2,r=cz+w/2
   if(l>edge+.001)sh.box(fixed,3.275,(edge+l)/2,.36,1.05,l-edge,hiFrame)
   const fx=fixed+side*.085
   sh.box(fx,3.815,cz,.5,.15,w+.28,blue);sh.box(fx,2.735,cz,.5,.15,w+.28,blue)
   sh.box(fx,3.275,l-.035,.5,1.08,.15,blue);sh.box(fx,3.275,r+.035,.5,1.08,.15,blue)
   sh.box(fixed+side*.05,3.275,cz,.04,1.05,w,0xc3edff,0,0,0,pane)
   edge=r
  }
  if(edge<12.5)sh.box(fixed,3.275,(edge+12.5)/2,.36,1.05,12.5-edge,hiFrame)
 }
 openingsX(north);openingsZ(east,EX,1);openingsZ(west,WX,-1)

 // ---------- Ground: pavement, curb, roadway, markings ----------
 B(0,-.235,0,136,.37,136,0xcbd0df)
 // Shop-side pavement 0-4 m: warm pale stone slabs, two checker tones.
 const CURB=16.72,ROAD_END=24.72,SHOPZ=28.2
 for(let i=0;i<40;i++){
  const x=-29.25+i*1.5
  for(let j=0;j<2;j++)B(x,-.018,CURB-2.005*(2-j-.5),1.492,.08,1.998,(i+j)%2?0xd9d4e2:0xcfc9da)
 }
 B(0,.018,CURB+.02,72,.12,.26,0xece8f1)
 B(0,-.07,(CURB+ROAD_END)/2,92,.10,ROAD_END-CURB,0x6c7090)
 // opposite pavement
 for(let i=0;i<36;i++){
  const x=-31.5+i*1.8
  for(let j=0;j<2;j++)B(x,-.012,ROAD_END+.175+1.75*j,1.792,.08,1.74,(i+j)%2?0xe3d5dc:0xd8cbd5)
 }
 B(0,.012,ROAD_END-.01,80,.11,.22,0xece6ee)
 // dashed centre line, clear of the zebra crossing
 for(let x=-44;x<=44;x+=3.1){if(x>9&&x<17)continue;B(x,-.012,(CURB+ROAD_END)/2,1.62,.014,.15,0xfff6e6)}
 // zebra crossing aligned with the green exit at x=+13
 for(let j=0;j<9;j++)B(13,-.01,17.14+j*.88,3.32,.014,.46,0xfff8ee)
 B(-.2,-.012,ROAD_END-.45,92,.012,.11,0xb9bdd8)

 // ---------- Skyline: near ring (14-20 m) and far ring (22-32 m) ----------
 const pal=[0xe39a86,0x8fb0dc,0xe6c27a,0xa99ad6]
 const nearRows=[
  // south row, behind the little shops (axis-aligned so the neon has a clean sky window)
  [-38,36.6,10,15.5,9,2,.14,11],[-23,36.6,9.5,17,9,1,.13,12],[-8,38.5,10.5,20,9.5,2,.15,13],
  [24,37.2,9,16.5,8.6,3,.15,14],[38.2,37.2,9.5,18.5,9,0,.14,15],
  // east flank
  [34,-15,10,18,9.5,1,.15,21],[35,-2,9.5,15.5,9,0,.14,22],
  // west flank
  [-34,-7,9,16.5,9.5,2,.15,23],[-34,6,9,18,9,3,.14,24],
  // north flank: leaves a sky gap to the right of the centre window
  [-27,-24,10,18,9,1,.15,25],[-10,-25,10,15.5,9.2,0,.14,26],[23,-24,10,17.5,9,3,.15,27],
 ]
 for(const [x,z,w,h,d,col,fdf,seed] of nearRows)q.tower(x,z,z>20?PI:z<-15?0:x>0?-PI/2:PI/2,w,h,d,pal[col],{far:fdf,sky:SKY,seed,step:1.95,rise:2.0})
 const farRows=[
  // south, outside the neon's silhouette
  [-41,51,11.5,28,10,1,.36,31],[-25,52,11.5,31,10,0,.38,32],[-7,52.5,11,24,10,3,.34,33],[39,52,11.5,29,11,2,.36,34],
  // north
  [-41,-39,11,29,10,2,.36,41],[-25,-40,12,32,10,0,.4,42],[-7,-41,11,25,10,1,.34,43],[27,-40,11.5,27,10.5,3,.38,44],
  // east and west far walls
  [49,-10,12,30,11,0,.36,51],[51,6,11,24,11,1,.34,52],[-49,-11,12,27,11,3,.36,53],[-51,5,11,22,11,2,.33,54],
 ]
 for(const [x,z,w,h,d,col,fdf,seed] of farRows)q.tower(x,z,z>20?PI:z<-15?0:x>0?-PI/2:PI/2,w,h,d,pal[col],{far:fdf,sky:SKY,seed,sides:[0],step:2.1,rise:2.05})

 // ---------- Opposite row: five named shops and quieter neighbours ----------
const rowBlue=blue
 function shopBlock({x,w,h,depth=5.4,body,trim,roofTint}) {
  const cx=x+w/2,zc=SHOPZ+depth/2
  B(cx,h/2,zc,w,h,depth,body)
  B(cx,h-.13,zc,w+.14,.3,depth+.14,tint(body,.26))
  B(cx,h+.12,zc,w+.36,.28,depth+.36,roofTint||tint(body,.4))
  B(cx,.32,zc+.015,w+.07,.64,depth+.07,darkSide(body))
  // slim corner pilasters keep the pastel rows crisp
  for(const s of [-1,1])B(cx+s*(w/2-.09),2.05,SHOPZ-.035,.24,3.35,.16,tint(body,.16))
  return {cx,zc}
 }
 function signBoard(text,cx,y,w,h,bg,fg,frame,z=SHOPZ) {
  B(cx,y,z-.05,w+.2,h+.18,.13,frame)
  B(cx,y+h/2+.07,z-.085,w+.34,.07,.12,tint(frame,.3))
  B(cx,y-h/2-.07,z-.085,w+.34,.07,.12,darkSide(frame))
  if(text)label(text,cx,y,z-.132,w,h,bg,fg,PI)
 }
 function stripedAwning(cx,w,z0,A,Bc,yHigh=3.56,drop=.48,depth=1.6,stripe=.55) {
  const n=Math.max(4,Math.round((w-.32)/stripe)),sw=(w-.32)/n,L=Math.hypot(depth,drop),ang=Math.atan2(drop,depth)
  const yc=yHigh-drop/2,zc=z0-depth/2,outer=yHigh-drop,zOut=z0-depth
  for(let i=0;i<n;i++){
   const x=cx-(w-.32)/2+(i+.5)*sw,col=i%2?Bc:A
   B(x,yc,zc,sw-.006,.066,L,col,-ang,0,0)
   const h=.205+(i%2?.038:0)
   B(x,outer+.012-h/2,zOut-.012,sw-.006,h,.075,i%2?mix(Bc,0x3a2c66,.05):mix(A,0x3a2c66,.05))
  }
  // two small rounded brackets under the canopy, fixed to the shopfront
  for(const s of [-1,1])B(cx+s*(w*.32),yHigh-.23,z0-.22,.09,.08,.52,darkSide(A),-.5,0,0)
  return {outer,zOut}
 }
 function upperRow(cx,rowY,cols,offs,lit,w,h,z0,frame,litColor=0xffe2a1) {
  for(let i=0;i<cols;i++){
   const on=lit.includes(i)
   B(cx+offs[i],rowY,z0-.035,w+.22,h+.22,.1,frame)
   if(on)glow(cx+offs[i],rowY,z0-.1,w,h,.045,litColor)
   else B(cx+offs[i],rowY,z0-.1,w,h,.045,mix(bodySlate,frame,.12))
   // little sash shadow line + sill
   B(cx+offs[i],rowY+h*.07,z0-.128,w*.88,.045,.025,on?mix(litColor,0xffffff,.35):mix(bodySlate,frame,.3))
   B(cx+offs[i],rowY-h/2-.09,z0-.075,w+.34,.095,.22,frame)
  }
 }
 const bodySlate=0x5f709e
 function roofBoxes(cx,h,zc,items){for(const [dx,dy,dz,w,hh,d,c,rx,ry,rz] of items)B(cx+dx,h+dy,zc+dz,w,hh,d,c,rx||0,ry||0,rz||0)}

 // 1. Hardware store: sturdy blue-grey facade, orange-cream stripes, a warm window of tools.
 {
  const c={x:-24.8,w:6.8,h:7.3,depth:5.2,body:0x8fb3d0,trim:0xffe4aa}
  const {cx,zc}=shopBlock(c);const z0=SHOPZ
  // warmly lit display window
  B(cx-.98,1.72,z0-.04,3.94,1.82,.1,0x263f70)
  glow(cx-.98,1.72,z0-.105,3.62,1.52,.04,0xffe1a0)
  for(const dx of [-.98,-.58,.58,.98])B(cx-.98+dx,1.72,z0-.137,.065,1.52,.035,0x263f70)
  B(cx-.98,1.72,z0-.14,.07,1.52,.035,0x263f70)
  // shelves and silhouettes of tools / hardware jars
  for(const y of [1.23,1.72,2.16])B(cx-.98,y,z0-.15,3.54,.055,.05,0xa85f45)
  for(let j=0;j<9;j++){
   const x=cx-.98+(j-4)*.37,y=[1.39,1.88,2.3][j%3],c2=[0xb55845,0x277c95,0xd28a3c,0x4e9a78,0x795a9f][j%5]
   B(x,y,z0-.16,.16,.22+(j%2)*.05,.06,c2)
   if(j%3===1)B(x,y+.16,z0-.165,.07,.1,.075,tint(c2,.35))
  }
  // door on the right with a small warm glazed vent
  B(cx+2.13,1.25,z0-.045,1.38,2.42,.1,0x37527a)
  B(cx+2.13,1.25,z0-.095,1.16,2.15,.04,0x476c94)
  glow(cx+2.13,1.42,z0-.122,1.0,1.37,.03,0xa7d8ef)
  B(cx+2.13,1.74,z0-.14,.07,1.38,.025,0x37527a)
  B(cx+2.66,1.18,z0-.15,.08,.25,.05,yellow)
  B(cx+2.13,2.5,z0-.085,1.55,.15,.15,0x27447e)
  stripedAwning(cx,c.w,SHOPZ,0xffa94d,0xfff2d8)
  signBoard('五金店',cx,4.42,3.45,.86,0x27437b,0xffe7a6,0x203561)
  upperRow(cx,5.85,3,[-2.1,0,2.1],[1],1.0,1.22,z0,0xffe4aa,0xffe2a1)
  roofBoxes(cx,c.h,zc,[[1.9,.84,.5,1.15,1.05,1.05,0xe0c7b5],[1.9,1.41,.5,1.26,.16,1.16,0xffe8cc],[1.9,1.5,.5,.5,.08,.5,0xb59a92],[-1.5,.27,-.4,1.25,.48,.95,0xc5d3e0]])
 }
 // 2. Pharmacy: mint facade, three storeys, twin display windows and a glowing green cross.
 {
  const c={x:-18.0,w:7.4,h:9.3,depth:5.55,body:0x8ed8c3,trim:0xf5fff2}
  const {cx,zc}=shopBlock(c);const z0=SHOPZ
  for(const s of [-1,1]){
   const wx=cx+s*2.08
   B(wx,1.76,z0-.04,2.86,1.86,.1,0x1f7f75)
   glow(wx,1.76,z0-.105,2.58,1.58,.04,s<0?0xffe9a8:0xffefb3)
   B(wx,1.76,z0-.137,.075,1.58,.035,0x1f7f75)
   B(wx,1.12,z0-.148,2.45,.055,.05,0x2d9d8f)
   // medicine bottles and boxes on shelves
   for(let j=0;j<6;j++){
    const x=wx+(j-2.5)*.38,y=1.26+((j+s)%2)*.12,col=[0xff7d86,0x58b5d6,0xffd66e,0x9edc8e,0xffffff,0xbd95e6][(j+3)%6]
    B(x,y+.13,z0-.17,.18,.28,.06,col)
    B(x,y+.30,z0-.175,.12,.075,.07,tint(col,.45))
   }
  }
  // central entrance, glass door with teal frame
  B(cx,1.27,z0-.04,1.42,2.44,.11,0x227e75)
  glow(cx-.24,1.55,z0-.113,.72,1.45,.04,0xd8f3e9)
  glow(cx+.27,1.55,z0-.113,.62,1.45,.04,0xbde9df)
  B(cx,1.55,z0-.14,.09,1.50,.04,0xf5fff2)
  B(cx,2.42,z0-.09,1.38,.12,.16,0xf5fff2)
  for(const s of [-1,1])B(cx+s*.13,1.35,z0-.15,.055,.38,.05,0xf0fff8)
  // projecting cross emblem, lit green with a white halo
  B(cx-2.3,4.42,z0-.08,1.02,1.02,.16,0xf7fff9)
  glow(cx-2.3,4.42,z0-.19,.29,.82,.07,0x25cf86)
  glow(cx-2.3,4.42,z0-.19,.82,.29,.07,0x25cf86)
  stripedAwning(cx,c.w,SHOPZ,0x42c494,0xf7fff6,3.56,.46,1.55,.55)
  signBoard('药房',cx+.35,4.43,2.65,.86,0x176e67,0xf4fff4,0x12564f)
  upperRow(cx,5.95,3,[-2.12,0,2.12],[0,2],1.02,1.24,z0,0xf5fff2,0xffe7a6)
  upperRow(cx,8.04,3,[-2.12,0,2.12],[1],1.02,1.18,z0,0xf5fff2,0xffe7a6)
  roofBoxes(cx,c.h,zc,[[-1.7,.25,.2,.95,.42,.8,0xa3d5cf],[1.4,.38,-.2,1.3,.62,.95,0xd7efe8],[1.4,.73,-.2,1.1,.12,.76,0x9edbcf],[2.2,.24,.6,1.35,.34,1.1,0x7cc9be]])
 }
 // 3. Barbershop: blush pink, plum frames, red-white awning and a striped barber pole.
 {
  const c={x:-10.6,w:6.7,h:7.0,depth:5.25,body:0xf3a9bb,trim:0xfff1e2}
  const {cx,zc}=shopBlock(c);const z0=SHOPZ
  B(cx-.78,1.73,z0-.04,3.72,1.9,.1,0x672f55)
  glow(cx-.78,1.73,z0-.105,3.46,1.62,.04,0xffe2bd)
  // salon mirror, counter and bottles silhouettes
  B(cx-.78,1.88,z0-.15,.78,.92,.06,0xfff1dc)
  B(cx-.78,1.88,z0-.185,.62,.74,.03,0xfffaf0,0,0,0.0)
  B(cx-.78,.98,z0-.16,3.34,.14,.08,0x8e3a6c)
  for(let j=0;j<5;j++){
   const x=cx-2.1+j*.38,cc=[0xd34e75,0x6f9bd2,0xffc95a,0xfff4e6,0x8a5bb3][j]
   B(x,1.17+(j%2)*.06,z0-.19,.15,.27+(j%2)*.06,.07,cc);B(x,1.35+(j%2)*.06,z0-.19,.075,.1,.075,0x5b335c)
  }
  // warm-lit plum door with round porthole
  B(cx+2.03,1.24,z0-.045,1.38,2.4,.1,0x5b2a53)
  glow(cx+2.03,1.46,z0-.11,1.08,1.32,.035,0xffd9a8)
  B(cx+2.03,2.43,z0-.09,1.56,.15,.15,0x672f55)
  B(cx+2.58,1.16,z0-.155,.075,.26,.055,yellow)
  // barber pole between window and doorway: stacked enamel bands with brass caps
  const px=cx+1.16
  c8(px,.97,z0-.2,.31,.16,.31,0xffd86b)
  for(let j=0;j<10;j++)c8(px,1.13+j*.135,z0-.2,.235,.137,.235,[0xe95063,0xfff7ec,0x3b79d4,0xfff7ec][j%4])
  c8(px,2.54,z0-.2,.31,.15,.31,0xffd86b)
  all.add(ballGeo,px,2.66,z0-.2,.22,.19,.22,0xffe6a1)
  stripedAwning(cx,c.w,SHOPZ,0xf05d78,0xfff4ef)
  signBoard('理发店',cx,4.42,3.45,.86,0x5a2a54,0xffeadf,0x3e1b3c)
  upperRow(cx,5.72,3,[-2.05,0,2.05],[0],.98,1.2,z0,0xfff1e2,0xffe4ad)
  roofBoxes(cx,c.h,zc,[[-1.55,.25,.1,1.2,.42,.95,0xe8b6c9],[1.6,.29,-.4,.95,.5,.9,0xcf8eac],[1.6,.58,-.4,.72,.09,.69,0xffe1d0]])
 }
 // 4. Steamed bun shop: peach-cream facade, deep red signboard, Bamboo steamers in the window.
 {
  const c={x:-3.9,w:7.6,h:8.1,depth:5.35,body:0xffd5a6,trim:0xfff3dd}
  const {cx,zc}=shopBlock(c);const z0=SHOPZ
  B(cx-.95,1.74,z0-.04,4.08,1.88,.1,0x9a4438)
  glow(cx-.95,1.74,z0-.105,3.8,1.6,.04,0xffdda0)
  for(const dx of [-.63,.63])B(cx-.95+dx,1.74,z0-.137,.065,1.6,.035,0x9a4438)
  B(cx-.95,1.74,z0-.14,.06,1.6,.035,0x9a4438)
  // steaming stacks of bamboo baskets sitting on the counter
  for(const [dx,tiers] of [[-1.36,3],[-.55,2],[.48,3]]){
   const x=cx-.95+dx
   for(let t=0;t<tiers;t++)c8(x,1.06+t*.165,z0-.2,.58,.16,.58,t%2?0xffe8b2:0xf4ce8e)
   c8(x,1.06+tiers*.165-.04,z0-.2,.62,.075,.62,0xc58b56)
   all.add(ballGeo,x,1.1+tiers*.165,z0-.2,.26,.22,.26,0xfff4d8)
  }
  // tiny steam curls above the baskets
  for(const dx of [-1.32,-.92,-.18,.46,.9])all.add(ballGeo,cx-.95+dx,2.0+.18*Math.abs(dx),z0-.23,.16,.23,.12,0xfffaf0)
  // red wooden door with glowing pane
  B(cx+2.35,1.25,z0-.045,1.42,2.42,.1,0xa64739)
  glow(cx+2.35,1.7,z0-.11,.96,1.22,.035,0xffe4ac)
  B(cx+2.35,1.7,z0-.142,.065,1.22,.035,0xa64739)
  B(cx+2.35,2.48,z0-.09,1.59,.15,.15,0x8e3b31)
  B(cx+2.92,1.18,z0-.155,.08,.24,.055,yellow)
  // two little red lanterns under the awning
  for(const dx of [-2.7,-.3]){
   B(cx+dx,3.47,z0-.4,.05,.24,.05,0x8e3b31)
   all.add(ballGeo,cx+dx,3.23,z0-.4,.34,.36,.34,0xff5a4b)
   B(cx+dx,3.5,z0-.4,.2,.055,.2,yellow);B(cx+dx,3.0,z0-.4,.11,.16,.11,yellow)
  }
  stripedAwning(cx,c.w,SHOPZ,0xe9534b,0xfff2cf)
  signBoard('包子铺',cx,4.45,3.45,.86,0xa9333c,0xffe089,0xe2b36e)
  upperRow(cx,5.93,3,[-2.25,0,2.25],[1],1.08,1.34,z0,0xfff3dd,0xffe2a1)
  roofBoxes(cx,c.h,zc,[[-1.8,.3,-.1,1.3,.46,1.0,0xf0c18c],[-1.8,.55,-.1,.95,.08,.72,0xffe8cb],[1.5,.36,.3,1.15,.58,1.0,0xe8ae72]])
 }
 // 5. Hero: a three-storey tea house with the big rooftop neon.
 {
  const c={x:4.2,w:10.8,h:10.6,depth:6.2,body:0xffdfa8,trim:0xfff6e2}
  const {cx,zc}=shopBlock(c);const z0=SHOPZ
  // broad ground-floor windows either side of a teal glass door
  for(const s of [-1,1]){
   const wx=cx+s*2.95
   B(wx,1.78,z0-.04,3.62,1.92,.1,0x1d8b89)
   glow(wx,1.78,z0-.105,3.34,1.64,.04,0xffecb0)
   for(const dx of [-1.1,1.1])B(wx+dx,1.78,z0-.137,.07,1.64,.035,0x1d8b89)
   B(wx,1.78,z0-.14,.065,1.64,.035,0x1d8b89)
   B(wx,1.06,z0-.15,3.2,.055,.05,0x48b8aa)
   // happy little cups and tea pots inside the warm windows
   for(let j=0;j<5;j++){
    const x=wx+(j-2)*.57,cc=[0xff9e8e,0x6dcfc0,0xffd16f,0xe8a8cc,0x8cc8ef][(j+(s>0?2:0))%5]
    B(x,1.29,z0-.18,.29,.34,.085,cc)
    B(x,1.50,z0-.18,.33,.075,.085,0xfffaf0)
    B(x+.13,1.54,z0-.18,.055,.2,.055,0xff7f8c,0,0,-.24)
   }
  }
  // centre door
  B(cx,1.28,z0-.05,1.62,2.46,.12,0x1b7f80)
  glow(cx-.36,1.6,z0-.125,.71,1.5,.04,0xd5faf2)
  glow(cx+.36,1.6,z0-.125,.71,1.5,.04,0xb9efe9)
  B(cx,1.6,z0-.153,.1,1.52,.04,0xfff8e8)
  B(cx,2.46,z0-.1,1.55,.13,.17,0xfff4d9)
  for(const s of [-1,1])B(cx+s*.13,1.36,z0-.16,.06,.37,.055,0xfff8e8)
  stripedAwning(cx,c.w,SHOPZ,0x4cc9b3,0xfff9e9,3.62,.5,1.62,.55)
  signBoard('奶茶店',cx,4.56,3.75,.9,0x16747c,0xfff5c6,0xffc57c)
  // small cup mascot next to the teahouse lettering
  B(cx-2.58,4.5,z0-.12,.46,.55,.09,0xfff9e9)
  B(cx-2.58,4.36,z0-.18,.42,.25,.06,0xf6a262)
  B(cx-2.58,4.82,z0-.12,.54,.09,.13,0xfff9e9)
  B(cx-2.5,4.97,z0-.13,.075,.28,.075,0xff7491,0,0,-.22)
  upperRow(cx,6.12,4,[-3.78,-1.26,1.26,3.78],[0,1],1.02,1.25,z0,0xfff6e2,0xffe7a3)
  upperRow(cx,8.48,4,[-3.78,-1.26,1.26,3.78],[2,3],1.02,1.25,z0,0xfff6e2,0xffe7a3)
  // window-box balcony rail on the middle floor
  for(const y of [4.98,7.33]){B(cx,y,z0-.14,10.25,.11,.22,0xffb482);for(let j=0;j<8;j++)B(cx+(j-3.5)*1.34,y-.2,z0-.15,.08,.34,.12,0xffd5a9)}
  // rooftop planting + utility boxes, kept to the sides of the landmark
  roofBoxes(cx,c.h,zc,[[-4.25,.38,.7,1.3,.62,.95,0xf2bb85],[-4.25,.73,.7,1.05,.1,.75,0xffedc8],[4.15,.34,-.35,1.4,.54,1.05,0xedb17e],[4.15,.64,-.35,1.1,.08,.8,0xffefd0],[-.3,.25,-1.4,1.6,.36,.85,0xf4c793]])
  // Landmark neon, exactly 9 m wide, mounted on a navy rooftop board.
  const ng=q.neon('大润发财',cx,12.04,29.02,PI,9,2.04,0x1f3d6b,0xffd329)
  B(cx,12.04,29.19,9.22,2.2,.24,0x172e52)
  for(const s of [-1,1]){B(cx+s*3.3,10.96,29.17,.24,.88,.32,0x233c69);B(cx+s*3.3,11.42,29.05,.38,.15,.55,0x35558c)}
  for(let j=-4;j<=4;j++){if(Math.abs(j)<=2)continue;B(cx+j*1.03,13.22,29.02,.15,.11,.13,0xffd329)}
 }
 // ---- Three quieter neighbours fill the ends of the row without adding more sign textures. ----
 function neighbour({x,w,h,depth,body,trim,awnA,awnB,lit,rowY,cols,emblem}){
  const {cx,zc}=shopBlock({x,w,h,depth,body,trim});const z0=SHOPZ
  const ww=w-1.75
  B(cx,1.74,z0-.04,ww+.28,1.9,.1,darkSide(body))
  glow(cx,1.74,z0-.105,ww,1.62,.04,lit)
  for(const s of [-1,1])B(cx+s*ww*.18,1.74,z0-.137,.065,1.62,.035,darkSide(body))
  B(cx,1.08,z0-.15,ww-.1,.055,.05,mix(body,trim,.3))
  stripedAwning(cx,w,SHOPZ,awnA,awnB)
  signBoard('',cx,4.43,w*.44,.8,mix(body,0xffffff,.25),0xffffff,darkSide(body))
  // abstract shop emblem: simple pastel shapes on the blank painted board
  const ey=4.43,ez=z0-.14
  if(emblem==='flower'){for(let j=0;j<6;j++){const a=j*PI/3;all.add(ballGeo,cx+Math.cos(a)*.21,ey+Math.sin(a)*.21,ez,.19,.19,.06,0xff7fa8)}all.add(ballGeo,cx,ey,ez-.02,.19,.19,.05,0xffe078)}
  if(emblem==='cup'){B(cx-.12,ey,z0-.17,.48,.4,.06,0x6b3d4a);B(cx+.23,ey+.03,z0-.17,.2,.25,.07,0x6b3d4a);B(cx-.12,ey+.25,z0-.17,.55,.1,.09,0xfff1d6)}
  if(emblem==='book'){for(const s of [-1,1])B(cx+s*.2,ey,z0-.17,.36,.48,.065,0x34528e,-.0,s*.13,0)}
  upperRow(cx,rowY,cols,[...Array(cols)].map((_,i)=>(i-(cols-1)/2)*(w*.3)),[...Array(cols)].filter((_,i)=>i%3===0).map((_,i)=>i),1.0,1.24,z0,trim,0xffe4a8)
  for(let j=0;j<4;j++){const a=[0.38,.22,-.12,-.3][j];B(cx+w*.26*Math.cos(j*1.7),1.35+j*.16,z0-.17,.23,.26,.07,tint(body,.3+j*.05),0,0,a)}
  B(cx,h-.02,zc+.5,w-.1,.12,depth-.8,darkSide(body))
 }

 // ---------- The shop's own entrance: blue/yellow canopy, glowing sign, welcome decal ----------
 const AWN_CX=10.6,AWN_W=9.0,AWN_HIGH=3.56,AWN_DROP=.30,AWN_DEPTH=1.6,AWN_Z=12.76
 {
  const n=16,sw=AWN_W/n,L=Math.hypot(AWN_DEPTH,AWN_DROP),ang=Math.atan2(AWN_DROP,AWN_DEPTH)
  const yc=AWN_HIGH-AWN_DROP/2,zc=AWN_Z+AWN_DEPTH/2,outer=AWN_HIGH-AWN_DROP,zOut=AWN_Z+AWN_DEPTH
  for(let i=0;i<n;i++){
   const x=AWN_CX-AWN_W/2+(i+.5)*sw,col=i%2?yellow:blue
   B(x,yc,zc,sw-.006,.07,L,col,ang,0,0)
   const h=.205+(i%2?.038:0)
   // the centre of the valance is occupied by the big illuminated shop sign
   if(x<AWN_CX-3.68||x>AWN_CX+3.68)B(x,outer+.012-h/2,zOut+.02,sw-.006,h,.075,i%2?mix(yellow,0x3a2c66,.05):mix(blue,0x3a2c66,.06))
  }
  c8(AWN_CX,outer+.012,zOut+.018,.105,AWN_W+.05,.105,navy,0,0,PI/2)
  for(const s of [-1,1])B(AWN_CX+s*(AWN_W/2-.45),AWN_HIGH-.22,AWN_Z+.19,.08,.08,.58,navy,(s>0?-.52:.52),0,0)
  // marquee sign sits on the leading edge above the canopy, its glowing frame proud of the blue face
  const signY=2.76,signZ=zOut+.30
  // the marquee hangs just beyond the front lip, so it reads both from below inside and from above outside
  B(AWN_CX,signY,signZ+.20,7.18,.94,.14,0x1d3290)
  for(const s of [-1,1]){
   B(AWN_CX+s*2.7,3.18,zOut+.145,.11,.1,.33,navy)
   B(AWN_CX+s*1.9,3.165,zOut+.08,.09,.09,.14,navy)
  }
  for(const s of [-1,1])for(const dy of [-.12,.12]){
   const x=AWN_CX+s*(2.46+Math.abs(dy)*.8)
   glow(x,signY+dy,signZ-.02,.105,.105,.035,dy>0?0xfff3a6:yellow,0,0,PI/4)
  }
  q.neon('超市',AWN_CX,signY,signZ,PI,7.0,.86,0x345ad4,0xffd329)
  // doormat outside the green exit, in the same deep green as its threshold
  B(13,.042,13.15,1.8,.035,1.02,0x1b9c83);B(13,.062,13.15,1.62,.02,.84,0x2fc39c)
 }
 // Sticker on the inside of the glass, kept high above eye level like the four sale posters.
 {
  const c=document.createElement('canvas');c.width=768;c.height=216
  const g=c.getContext('2d');g.clearRect(0,0,768,216)
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  // little starbursts on a navy window sticker
  g.save();rr(8,8,752,200,44);g.fillStyle='rgba(38,61,144,.92)';g.fill();g.lineWidth=10;g.strokeStyle='#ffd329';g.stroke();g.restore()
  for(const [x,y,r,col] of [[72,70,12,'#ffd329'],[98,148,8,'#ffffff'],[670,74,10,'#ff8ca7'],[696,146,14,'#ffd329'],[132,76,6,'#7fe7ef'],[638,150,6,'#7fe7ef']]){
   g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=col;g.fillRect(-r*.68,-r*.68,r*1.36,r*1.36);g.restore()
  }
  g.fillStyle='#ffd329';g.textAlign='center';g.textBaseline='middle';g.font='900 126px Noto,sans-serif'
  g.fillText('欢迎光临',384,110,590)
  g.strokeStyle='#fff8d6';g.lineWidth=3;g.strokeText('欢迎光临',384,110,590)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(2.58,.726),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}))
  m.position.set(1.0,3.01,12.485);m.rotation.y=PI;scene.add(m)
 }


 // ---------- Sidewalk furniture, left to right ----------
 // Two street trees with a circular iron grate and a round trunk guard.
 function tree(x,z,greens,seed){
  const [gd,gm,gl,gh]=greens
  c8(x,.035,z,1.56,.045,1.56,0x354160)
  c8(x,.058,z,.88,.05,.88,0x816451)
  rO(x,.082,z,1.17,.72,0x526289)
  rO(x,.50,z,.625,.55,0x43557e)
  for(let i=0;i<8;i++){const a=i*PI/4+.2;B(x+Math.cos(a)*.615,.074,z+Math.sin(a)*.615,.06,.02,.16,0x44527a,0,PI/2-a,0)}
  for(let i=0;i<5;i++){const a=seed+i*2.3;all.add(ballGeo,x+Math.cos(a)*.31,.11,z+Math.sin(a)*.31,.17,.16,.17,i%2?gh:gl)}
  c8(x,.25,z,.49,.26,.49,0x8e6048)
  c8(x,1.22,z,.36,2.05,.36,0x9d6e50)
  c8(x,2.05,z,.27,.86,.27,0xa67959)
  all.add(ballGeo,x,2.96,z,2.05,1.76,1.94,gm)
  all.add(ballGeo,x-.61,2.76,z+.02,1.38,1.25,1.34,gd)
  all.add(ballGeo,x+.62,2.81,z-.03,1.46,1.34,1.38,gl)
  all.add(ballGeo,x+.07,3.5,z+.04,1.34,1.17,1.3,gh)
  all.add(ballGeo,x-.11,2.55,z+.47,1.28,1.06,1.22,gm)
  all.add(ballGeo,x+.13,2.75,z-.44,1.32,1.16,1.26,gd)
 }
 tree(-14.6,15.55,[0x3d9168,0x58b366,0x85d267,0xa6e272],11)
 tree(8.7,16.04,[0x3b956d,0x5cba6c,0x8bd66c,0xa9e778],27)

 // Park bench: warm wooden slats on a chunky cast-iron frame, facing the road.
 {
  const bx=-2.85,bz=15.15,wood=0xd7955b,wood2=0xe8ab73,iron=0x2e4b87
  for(let i=0;i<4;i++)B(bx,.46,bz-.215+i*.137,2.32,.075,.119,i%2?wood2:wood)
  for(let i=0;i<4;i++)B(bx,.665+i*.155,bz-.32-i*.028,2.32,.112,.07,i%2?wood:wood2,-.16,0,0)
  for(const s of [-1,1]){
   const x=bx+s*.92
   B(x,.225,bz+.15,.095,.45,.13,iron);B(x,.225,bz-.20,.095,.45,.13,iron)
   B(x,.475,bz-.02,.11,.085,.58,iron)
   B(x,.69,bz-.02,.11,.075,.66,iron)
   B(x,.77,bz-.37,.11,.11,.13,iron)
   B(x,.77,bz-.255,.1,.095,.57,iron);B(x,.775,bz+.2,.1,.095,.43,iron)
   all.add(ballGeo,x,.775,bz+.435,.13,.13,.13,iron)
   B(x,.39,bz-.35,.075,.54,.08,iron,-.15,0,0)
  }
  for(const s of [-1,1]){c8(bx+s*.63,.429,bz-.17,.065,1.0,.065,iron,0,0,PI/2)}
  for(const s of [-1,1])B(bx+s*.92,.055,bz+.15,.19,.07,.19,0x26396d)
 }

 // Street lamps: navy posts with brass collars and glowing butter-yellow lanterns.
 function lamp(x,z){
  c8(x,.13,z,.5,.22,.5,0x243d76);c8(x,.30,z,.34,.2,.34,0x2d4d91)
  c8(x,.42,z,.2,.12,.2,0xffd329)
  c8(x,2.05,z,.13,3.4,.13,0x2c4b8c)
  c8(x,3.72,z,.24,.14,.24,0x243d76);c8(x,3.79,z,.4,.08,.4,0x243d76)
  glow(x,3.95,z,.36,.43,.36,0xffe58a)
  glow(x,3.95,z,.29,.43,.29,0xfff3ac,0,PI/4,0)
  B(x,4.19,z,.5,.1,.5,0x243d76);B(x,4.19,z,.36,.1,.36,0x243d76,0,PI/4,0)
  B(x,4.265,z,.34,.085,.34,0x2d4d91);B(x,4.265,z,.245,.085,.245,0x2d4d91,0,PI/4,0)
  c8(x,4.335,z,.11,.1,.11,0xffd329);c8(x,4.42,z,.06,.11,.06,0xffd329)
 }
 lamp(-7.15,15.82);lamp(24.9,15.75)

 // Traffic lights: octagonal lamps in rounded navy housings, near side red, far side green.
 function signal(x,z,on){
  c8(x,.11,z,.4,.22,.4,0x2e4a83);c8(x,.32,z,.24,.2,.24,0x3e5b9d)
  c8(x,1.8,z,.13,3.0,.13,0x4562a0)
  B(x,3.24,z,.52,1.14,.3,0x223769)
  B(x,3.24,z-.158,.4,1.04,.06,0x192a55)
  B(x,3.84,z,.42,.12,.36,0xffd329);B(x,2.64,z,.36,.08,.32,0xffd329)
  const cols=[[3.58,0xff534e,0x673049],[3.24,0xffc53d,0x78602e],[2.9,0x3fe095,0x1d5b56]]
  cols.forEach(([y,hi,lo],i)=>{
   const c=on===i?hi:lo
   if(on===i){glow(x,y,z-.2,.21,.21,.055,c);glow(x,y,z-.205,.21,.21,.055,c,0,0,PI/4);glow(x,y,z-.214,.13,.13,.04,0xffffff)}
   else {B(x,y,z-.2,.21,.21,.055,c);B(x,y,z-.205,.21,.21,.055,c,0,0,PI/4)}
   B(x,y+.108,z-.205,.3,.045,.15,0x17274e)
  })
  // small pedestrian box lower on the pole for the crossing
  B(x,2.08,z-.1,.28,.32,.17,0x223769)
  glow(x,2.08,z-.192,.16,.16,.035,on===0?0xff6a5d:0x66e6a3)
 }
 signal(10.95,16.14,0);signal(15.62,25.02,2)

 // Bright red drinks vending machine, facing the shop under the glass frontage.
 at(-5.1,13.34,PI,()=>{
  const body=0xee5b6b,dark=0x963553,d=.74,w=1.08
  B(0,.09,0,w+.1,.18,d+.08,dark)
  B(0,.985,0,w,1.69,d,body)
  B(0,1.90,0,w+.12,.17,d+.08,0xfff2d2);B(0,1.99,0,w*.72,.055,d*.62,tint(body,.42))
  B(0,.865,.378,w,.075,.03,0xffd64c);B(0,.778,.378,w,.052,.03,0xfff8e8)
  // illuminated header panel with three little round brand dots
  B(0,1.81,.38,.9,.15,.04,0x263f78)
  for(const [dx,c] of [[-.3,0xffd329],[-.15,0x7fe7ef],[0,0xff9ab8],[.15,0xffd329],[.3,0x7fe7ef]])glow(dx,1.81,.406,.095,.085,.025,c)
  // broad lit product window and its cream frame
  B(-.14,1.315,.378,.8,.9,.045,0xfff5e2)
  glow(-.14,1.315,.404,.7,.80,.028,0xd6f4ff)
  for(const y of [1.005,1.235,1.465])B(-.14,y,.423,.69,.03,.03,0x71b9d1)
  const drinks=[0xff5f6d,0xffbe3b,0x57c7e8,0x62cf95,0xff8d54,0xa98ce8,0xfff7ea]
  for(let r=0;r<3;r++)for(let j=0;j<5;j++){
   const x=-.14+(j-2)*.132,y=[1.10,1.33,1.57][r]+((j+r)%2)*.012,hh=[.155,.172,.15][(j+r)%3],c=drinks[(r*2+j*3)%7]
   B(x,y,.425,.088,hh,.04,c)
   if((j+r)%2===0)glow(x,y+hh*.30,.448,.055,.055,.016,0xfff8e8)
   if(r===2)B(x,y+.094,.448,.075,.035,.015,tint(c,.38))
  }
  // payment column, coin slot and little buttons
  B(.36,1.32,.38,.245,.79,.05,0x243a6e)
  B(.36,1.52,.411,.11,.17,.025,0x101c3f);glow(.36,1.60,.426,.055,.045,.02,0x6ff5c1)
  for(const [dy,c] of [[.05,0xff6877],[0,0xffd44d],[-.06,0x67dcb5]])B(.36,1.31+dy,.412,.105,.045,.028,c)
  B(.36,1.08,.412,.13,.05,.025,0xe6eefc)
  // dispenser chute with a pale flap
  B(-.10,.47,.379,.73,.21,.05,0x202d56)
  B(-.10,.483,.409,.61,.115,.035,0xffe6c7)
  B(-.10,.549,.4,.69,.045,.04,body)
 })

 // Two capsule-toy machines beside the entrance, one strawberry, one mint.
 const gumCols=[0xfffdde,0xffeb63,0xff7097,0x5dd7ee,0x8be27f,0xb78dff,0xffa45b]
 function gacha(px,pz,yaw,body,accent,seed){
  at(px,pz,yaw,()=>{
   const w=.86,d=.72,dark=darkSide(body)
   B(0,.08,0,w+.1,.16,d+.08,dark)
   B(0,.63,0,w,.98,d,body)
   B(0,1.10,0,w+.05,.085,d+.05,tint(body,.3))
   B(0,1.35,0,w,.52,d,tint(body,.06))
   B(0,1.66,0,w+.11,.145,d+.09,0xfff5df)
   B(0,1.765,0,w*.76,.12,d*.78,accent)
   B(0,.68,.364,w-.08,.052,.025,tint(body,.5))
   // cream frame around the capsule chamber
   B(0,1.36,.372,.69,.49,.043,0xfff6e2)
   B(0,1.36,.399,.60,.41,.035,0x294577)
   let k=0
   const rows=[[1.215,[-.198,-.066,.066,.198]],[1.337,[-.198,-.066,.066,.198]],[1.457,[-.132,0,.132]]]
   for(const [y,xs] of rows)for(const x of xs){const dia=.137+(k%3)*.004;all.add(ballGeo,x,y,.413,dia,dia,dia,gumCols[(seed+k*3)%7],0,0,0);k++}
   // translucent-looking shine strokes on the window
   B(-.225,1.49,.466,.035,.19,.03,0xffffff,0,0,-.52);B(-.17,1.5,.466,.028,.11,.03,0xbfefff,0,0,-.52)
   // lower play panel and chunky turn knob
   B(0,.885,.37,.63,.25,.06,0xfff5dd)
   B(0,.885,.409,.13,.15,.045,0x27325e)
   c8(0,.885,.435,.24,.105,.24,0x26315c,PI/2,0,0)
   c8(0,.885,.462,.18,.1,.18,0xffd547,PI/2,0,0)
   c8(0,.885,.494,.066,.07,.066,0xfff8dc,PI/2,0,0)
   B(.225,.965,.405,.08,.15,.035,0x26315c);glow(.225,.985,.43,.045,.045,.02,accent)
   B(.225,.875,.407,.09,.05,.035,tint(body,.42))
   // capsule tray
   B(-.065,.515,.369,.57,.19,.052,0x243056)
   B(-.065,.535,.402,.47,.095,.035,tint(accent,.32))
   // rounded cap jewel
   all.add(ballGeo,0,1.87,0,.29,.23,.29,tint(accent,.3),0,0,0)
  })
 }
 gacha(4.12,13.42,PI+.035,0xff7ba7,0xffd75e,2)
 gacha(5.11,13.43,PI-.03,0x4acbb8,0xff9d7d,5)


 // Fruit stall: five slatted wooden crates piled high with glossy little fruit, on a chunky market table.
 at(-11.92,14.68,-.035,()=>{
  const wood=0xdca166,woodD=0xb5764c,woodD2=0x9f633f
  B(0,.54,0,3.12,.12,1.08,wood);B(0,.47,0,3.0,.09,1.0,woodD)
  for(const s of [-1,1]){
   B(0,.455,s*.48,2.92,.105,.075,woodD)
   for(const q of [-1,1])B(q*1.43,.26,s*.43,.125,.52,.125,woodD2)
  }
  B(0,.15,0,2.88,.085,.88,woodD2)
  B(0,.195,0,2.88,.035,.9,wood)
  function crate(x,y,z,woodC,fruitCols,seed){
   const w=.9,d=.512,h=.33
   B(x,y+.025,z,w,.055,d,darkSide(woodC))
   for(const s of [-1,1]){
    for(let j=0;j<3;j++)B(x,y+.083+j*.105,z+s*(d/2-.018),w-.04,.076,.037,j%2?tint(woodC,.14):woodC)
    for(const q of [-1,1])B(x+q*(w/2-.033),y+.167,z+s*(d/2-.032),.068,.322,.068,darkSide(woodC))
   }
   for(const q of [-1,1])for(let j=0;j<2;j++)B(x+q*(w/2-.018),y+.12+j*.13,z,.037,.095,d-.08,j%2?tint(woodC,.12):woodC)
   for(let r=0;r<3;r++)for(let c=0;c<4;c++){
    const jx=(rnd(seed+c*7+r*11)-.5)*.03,jz=(rnd(seed+c*5+r*3+.4)-.5)*.024
    const fx=x+(c-1.5)*.196+jx,fz=z+(r-1)*.158+jz
    const fy=y+.29+(r===1?.026:0)+(c===1||c===2?.018:0)+rnd(seed+c+r) *.012,dia=.186+(rnd(seed+c*2+r)*.015)
    const cc=fruitCols[(c+r*2+seed)%fruitCols.length]
    all.add(ballGeo,fx,fy,fz,dia,dia*.94,dia,cc,0,0,rnd(seed+c+r*2)*1.2-.6)
    if((c+r+seed)%5===0){B(fx+.045,fy+.072,fz,.095,.027,.052,0x5ebc6d,.28,1.1+seed%3,.4)}
   }
  }
  const red=[0xff5b68,0xf64959,0xff7380],citrus=[0xffd84f,0xffcc3d,0xffe56c],green=[0x8fdc5c,0x74cb59,0xa4e56a],orange=[0xffa63f,0xff8f32,0xffb656],purple=[0xb38aed,0x9d72df,0xc7a0f5]
  // back row first so the front crates sit cleanly over them
  crate(-.49,.60,.249,0xd1915b,orange,3);crate(.49,.60,.249,0xe2aa70,purple,5)
  crate(-.985,.60,-.253,0xe0a66c,red,1);crate(0,.60,-.255,0xd99a60,citrus,2);crate(.985,.60,-.253,0xe8b179,green,4)
  // handwritten-looking price cards clipped to the three front crates
  for(const [x,accent] of [[-.985,0xff5b68],[0,0xffc93c],[.985,0x6bcf72]]){
   B(x,.748,-.555,.29,.165,.025,0xfff6d8);B(x,.835,-.557,.33,.045,.035,0xffe16c)
   B(x-.07,.761,-.575,.07,.028,.018,0x79535a);B(x+.01,.761,-.576,.075,.028,.018,0x79535a)
   B(x+.075,.748,-.576,.085,.095,.018,accent)
  }
 })


 // Three shared bikes parked on a gentle diagonal beside the fruit stall.
 function bike(x,z,yaw,c,accent){
  at(x,z,yaw,()=>{
   const dark=0x2e3a64,tyre=0x303a62
   const bar=(x1,y1,x2,y2,r,col,z0=0)=>{const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);c8((x1+x2)/2,(y1+y2)/2,z0,r*2,L,r*2,col,0,0,Math.atan2(-dx,dy))}
   for(const cx of [-.54,.54]){
    rO(cx,.39,0,.66,.68,tyre,0,0,0)
    c8(cx,.39,0,.19,.13,.19,c,PI/2,0,0);c8(cx,.39,.072,.09,.04,.09,tint(accent,.35),PI/2,0,0)
    for(const a of [.0,PI/3,PI*2/3])B(cx,.39,.012,.55,.03,.03,tint(c,.38),0,0,a)
   }
   const bottom=[.02,.42],seatJ=[-.16,.84],headJ=[.43,.855]
   bar(bottom[0],bottom[1],headJ[0],headJ[1],.052,c)
   bar(bottom[0],bottom[1],seatJ[0],seatJ[1],.047,mix(c,0xffffff,.12))
   bar(seatJ[0],seatJ[1],headJ[0],headJ[1],.041,mix(c,0xffffff,.2))
   bar(-.54,.39,bottom[0],bottom[1],.04,mix(c,0xffffff,.16))
   bar(-.54,.39,seatJ[0],seatJ[1],.034,mix(c,0xffffff,.25))
   bar(headJ[0],headJ[1],.54,.39,.047,mix(c,0x344da0,.2))
   bar(seatJ[0],seatJ[1],-.205,.965,.04,0x405584)
   bar(headJ[0],headJ[1],.505,1.045,.043,0x405584)
   c8(.505,1.052,0,.078,.54,.078,0x344979,PI/2,0,0)
   for(const s of [-1,1])c8(.505,1.052,s*.23,.112,.17,.112,accent,PI/2,0,0)
   all.add(ballGeo,-.205,.986,0,.38,.125,.255,0x303b64,0,.05,0)
   B(-.136,.424,.058,.46,.12,.04,tint(c,.25),0,0,-.055)
   // little front basket with darker opening and a cream rim
   B(.622,.858,0,.31,.24,.43,accent)
   B(.622,.983,0,.24,.042,.36,mix(accent,0x263162,.45))
   B(.622,.982,0,.338,.04,.14,mix(accent,0xffffff,.35))
   for(const s of [-1,1])B(.622,.876,s*.221,.29,.035,.025,tint(accent,.22))
   B(.784,.87,0,.025,.17,.4,mix(accent,0xffffff,.3))
   // cute round headlamp on the fork crown
   all.add(ballGeo,.54,.86,.12,.145,.15,.16,0xfff2a8,0,0,0)
  })
 }
 bike(-10.92,13.42,.075,0x48bde8,0xffd451)
 bike(-9.48,14.10,-.06,0xffc83f,0x4fcbb8)
 bike(-8.06,14.82,.11,0xff7d9c,0x6ac4ea)

 // A neat row of five steel shopping trolleys, already waiting outside the front.
 for(let i=0;i<5;i++)cart(all,16.52+i*.72,0,13.52,false)

 // Bus stop flag: navy rounded board on a teal pole, yellow disc and a white bus pictogram.
 {
  const x=15.9,z=15.96
  c8(x,.09,z,.38,.18,.38,0x275e88);c8(x,1.38,z,.115,2.6,.115,0x2c85a8)
  c8(x,1.22,z,.25,.11,.25,0xffd329)
  B(x,2.42,z,.78,.82,.13,0x243f86)
  B(x,2.42,z-.078,.68,.72,.035,0x345fcd)
  c8(x,2.48,z-.105,.4,.055,.4,0xffd329,PI/2,0,0)
  // bus icon in white on the amber disc
  B(x,2.535,z-.145,.235,.15,.025,0xffffff);B(x,2.455,z-.15,.235,.04,.025,0xffffff)
  B(x,2.48,z-.165,.07,.085,.02,0xffd329)
  for(const s of [-1,1]){B(x+s*.155,2.49,z-.15,.055,.065,.03,0xffffff);all.add(ballGeo,x+s*.13,2.39,z-.11,.085,.085,.085,0x243f86)}
  B(x,1.88,z-.03,.48,.19,.075,0xfff8e4);B(x,1.9,z-.072,.36,.035,.025,0x7d92bd);B(x,1.84,z-.072,.28,.03,.025,0x7d92bd)
 }

 // ---------- Traffic: chubby little cars and the mint bus at the stop ----------
 function car(x,z,yaw,body){
  at(x,z,yaw,()=>{
   const lower=mix(body,0x3a2c66,.22),light=tint(body,.2),glass=0x315680
   // three soft stacked body masses, widest in the middle and a smaller rounded roof
   B(0,.49,0,3.08,.30,1.52,lower)
   B(0,.715,0,3.26,.40,1.68,body)
   B(0,.895,0,3.02,.105,1.70,light)
   B(-.1,1.095,0,1.84,.39,1.44,tint(body,.08))
   B(-.1,1.295,0,1.62,.115,1.32,tint(body,.32))
   B(-.1,1.352,0,1.34,.035,1.1,tint(body,.5))
   // side windows with pillar, plus lighter reflection strip
   for(const s of [-1,1]){
    const zz=s*.725
    B(.255,1.12,zz,.76,.275,.04,glass);B(-.43,1.12,zz,.64,.275,.04,glass)
    B(.255,1.205,zz, .65,.055,.045,0x69a9d2);B(-.43,1.205,zz,.54,.055,.045,0x69a9d2)
    B(.54,1.02,zz+s*.08,.16,.095,.15,tint(body,.2))
   }
   B(.643,1.122,0,.085,.29,1.22,glass,0,0,-.24)
   B(-.845,1.122,0,.085,.27,1.2,glass,0,0,.22)
   B(.69,1.22,0,.028,.05,1.08,0x72b6d8,0,0,-.24)
   // lamps and bumpers
   for(const s of [-1,1]){
    glow(1.625,.725,s*.535,.06,.155,.245,0xfff4b8)
    glow(-1.625,.74,s*.54,.05,.14,.22,0xff7770)
    B(1.61,.49,s*.55,.105,.19,.25,light);B(-1.61,.49,s*.55,.105,.19,.25,light)
   }
   B(1.575,.375,0,.11,.11,.78,tint(body,.3));B(-1.575,.375,0,.11,.11,.78,tint(body,.3))
   B(1.64,.675,0,.035,.13,.34,0xfff8e6);B(-1.65,.69,0,.035,.13,.34,0xfff4d4)
   // four round wheels with pale hubcaps
   for(const wx of [-1.02,1.02])for(const s of [-1,1]){
    const wz=s*.79
    c8(wx,.32,wz,.635,.245,.635,0x29344f,PI/2,0,0)
    c8(wx,.32,wz+s*.102,.345,.065,.345,0xe7eef8,PI/2,0,0)
    c8(wx,.32,wz+s*.136,.115,.03,.115,tint(body,.25),PI/2,0,0)
   }
  })
 }
 car(-8.6,18.55,PI,0xe9574f);car(-3.35,18.55,PI,0xffc132);car(2.1,18.6,PI,0x38b7b0);car(6.65,22.95,0,0xff9478)

 {
  const x=19.4,z=19.4,yaw=PI,body=0x52c9be,dark=0x259ca3,cream=0xfff3d0,coral=0xff9079,glass=0x34618e
  at(x,z,yaw,()=>{
   B(0,.435,0,8.34,.36,2.34,dark)
   B(0,.995,0,8.62,.86,2.5,body)
   B(0,1.715,0,8.56,.60,2.46,tint(body,.06))
   B(0,1.07,0,8.44,.16,2.535,coral)
   B(0,2.225,0,8.38,.38,2.42,cream)
   B(0,2.44,0,7.78,.11,2.08,0xffde76)
   // skirt stripe and wheel arches
   B(0,.47,0,8.5,.07,2.50,dark)
   for(const wx of [-2.72,2.66])for(const s of [-1,1]){
    const wz=s*1.135
    c8(wx,.45,wz,.92,.31,.92,0x29344f,PI/2,0,0)
    c8(wx,.45,wz+s*.125,.48,.07,.48,0xfff2cf,PI/2,0,0)
    c8(wx,.45,wz+s*.166,.2,.035,.2,coral,PI/2,0,0)
   }
   // long row of dark windows with sky-blue glints
   for(const s of [-1,1]){
    const zz=s*1.242
    for(const wx of [-3.52,-2.19,-.86,.47,1.8,3.13]){
     B(wx,1.725,zz,1.055,.54,.048,glass)
     B(wx-.04,1.875,zz+s*.012,.93,.075,.043,0x70bfe0,0,0,-.07)
     if(wx===-.86||wx===1.8)B(wx,1.59,zz+s*.01,.84,.05,.04,mix(coral,cream,.45))
    }
    // cream panel line under the windows
    B(0,1.42,zz,8.12,.035,.05,cream)
   }
   // windscreen, rear screen and glowing destination strip
   B(4.286,1.72,0,.055,.54,1.92,glass);B(4.315,1.86,0,.025,.075,1.64,0x70bfe0,0,0,.0)
   B(-4.286,1.72,0,.055,.5,1.84,glass)
   glow(4.318,2.0,0,.03,.145,1.18,0xffc94d)
   B(4.322,1.995,0,.045,.035,.22,0x263d68);B(4.322,1.995,0,.045,.035,.18,0x263d68,0,0,.5)
   for(const dz of [-.38,-.15,.13,.36])B(4.30,1.995,dz,.045,.035,.17,0x263d68)
   // bumpers, headlights, tail lights, mirrors
   B(4.335,.52,0,.21,.23,2.42,dark);B(-4.335,.52,0,.21,.23,2.42,dark)
   for(const s of [-1,1]){
    glow(4.33,.91,s*.82,.07,.19,.32,0xfff4b5)
    glow(-4.33,.93,s*.86,.06,.17,.27,0xff736e)
    B(4.0,1.43,s*1.39,.18,.25,.16,dark);B(4.0,1.45,s*1.46,.13,.18,.045,0xffefc5)
   }
   B(4.44,.665,0,.035,.16,.56,0xfff8e2);B(-4.445,.68,0,.03,.12,.44,0xffe6a1)
   // roof air conditioning pods and little vents
   B(-1.35,2.5,.05,1.55,.16,1.22,0xd0f0e8);B(-1.35,2.59,.05,1.18,.045,.9,0xfff3d2)
   B(.85,2.515,-.1,1.05,.14,1.15,0xffe9ae);B(.85,2.58,-.1,.72,.04,.8,0xfff3d2)
   for(const [dx,dz] of [[-3.0,.3],[-2.8,-.42],[2.4,.45]])B(dx,2.405,dz,.55,.07,.42,0x3db7b3)
   // tiny roof beacon
   all.add(ballGeo,3.25,2.45,0,.22,.19,.22,0xffd95a);B(3.25,2.38,0,.29,.055,.29,dark)
  })
 }

 neighbour({x:-32.4,w:7.3,h:8.5,depth:5.3,body:0xa9c9e8,trim:0xfff4de,awnA:0x6ea8e8,awnB:0xf9fbff,lit:0xffe9bb,rowY:5.6,cols:3,emblem:'book'})
 neighbour({x:15.55,w:7.25,h:7.7,depth:5.1,body:0xd4b6e8,trim:0xfff4e9,awnA:0xb58be0,awnB:0xfff7ee,lit:0xffe3c0,rowY:5.75,cols:3,emblem:'flower'})
 neighbour({x:23.05,w:7.7,h:9.0,depth:5.55,body:0xf4b8a8,trim:0xfff4dc,awnA:0x527bd0,awnB:0xfff7e6,lit:0xffe4ad,rowY:5.72,cols:3,emblem:'cup'})
 // second row of upper windows on the right coffee house

 all.flush();sh.flush()
}