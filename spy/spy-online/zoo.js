function place(){
const brown=0x905234,leaf=0x4b933f,rock=0x898592
return {
 id:3,key:'zoo',name:'动物园',job:'饲养员',trick:'猴子偷帽',outdoor:true,ground:0x77bb4d,
 tasks:'挂猴子牌 企鹅戴领结 长颈鹿围巾 狮子戴假发 河马吃蛋糕 彩虹斑马 猴子拍游客 请喂我'.split(' '),
 palette:[0xffe0ab,0xffdca6,leaf,brown],uniform:0x506936,helper:0xff8c32,cloth:[0x29868a,0xf4536a,0x9660cd,0x225da9,0xfba525,0x3eb679],
 areas:[[-6,4,3,1.7,1.46],[-14,-5,4,2,1.42],[4,-11,4,2.89,4.3],[14,-5,4,2,1.57],[-6,-6,4,2.56,1.42],[-14,5,3,2,1.55],[4,4,3,2,1.54],[14,4,2,1,1.48]],
 pad:[0,8,.95,.95,1.2],// Every solid prop inside the play area has one matching [x,z,width,depth,top] rectangle here.
 furniture:[
  [-1.8,-9.35,4.0,4.1,3.68],
  [-11.4,8.97,5.2,2.64,2.2],
  [16.9,7.8,4.0,4.0,3.55],
  [-17.6,8.4,2.2,1.9,2.4],
  [0.8,-1.45,3.0,2.4,2.15],
  [-17.7,-9.55,4.2,4.9,3.35],
  [18.45,-9.65,3.3,4.3,3.25],
  [9.3,0.4,4.0,3.6,2.68],
  [-10.6,0.4,4.2,3.8,2.35],
  [14.05,-2.05,1.9,0.70,1.05],
  [-10.25,6.55,1.9,0.70,1.05],
  [5.9,11.12,1.9,0.70,1.05],
  [15.2,5.1,0.56,0.56,0.88],
  [-8.3,6.75,0.56,0.56,0.88],
  [15.78,-1.95,0.56,0.56,0.88],
  [-4.5,-0.9,2.4,0.32,2.05],
  // Bays and lobed beds that push in from the edges and round the corners.
  [19.4,1.3,2.6,4.0,2.35],
  [-19.4,-4.4,2.6,4.2,2.6],
  [-19.6,3.8,2.4,3.0,2.5],
  [-19.4,11.1,3.0,2.6,2.0],
  [19.5,11.25,3.0,2.7,2.0],
  [-3.8,12.32,4.4,1.65,1.28],
  [9.2,12.15,2.4,1.5,1.2],
  // Three more grouped tall islands in the open centre.
  [4.15,8.3,3.5,3.0,2.32],
  [2.0,-5.7,2.4,2.4,2.45],
  [0.8,3.1,2.4,2.4,2.2],
  // stone back wall of the lion cage (sits inside the lion exhibit footprint)
  [14.0,-5.65,3.9,1.0,3.42]
 ],
 root:53,tempo:.47,octave:46,level:.093,notes:['0-0-4-','3-221-','2--420','1-1-4-','5-54--','20242-','13431-','0-----'],chords:[0,7,9,7,5,0,7,0],
 dress({B,L,C,D,Y,W},p){
 if(p.guard||p.suit%2===0&&!p.prank){
 C(0,1.6,0,1.55,.067,1.45,p.guard?0x768637:Y);C(0,1.69,0,.93,.23,.9,p.guard?0xb2a569:Y);C(0,1.65,0,.96,.069,.93,brown)}
 if(p.guard)for(let s of [-1,1])C(s*.14,.84,.61,.25,.39,.25,D,1.57)
 else if(p.suit%3===1){B(0,.77,.56,.6,.36,.19,D);C(0,.78,.7,.28,.13,.27,0x88d0e2,1.57)}
 else {
  const bag=[
   {main:0x4b8fd9,hi:0x7bb8ee,lo:0x376fbd,pocket:0x3a76c5,flap:0xffe29a,strap:0x2e5d9e},
   {main:0xf47d72,hi:0xffa796,lo:0xd55d60,pocket:0xd96663,flap:0xffedb0,strap:0xb24954},
   {main:0x52bea3,hi:0x87dcc5,lo:0x399685,pocket:0x3a9d8b,flap:0xffeb9f,strap:0x2a796e},
   {main:0x9b7cd8,hi:0xc0a4ec,lo:0x7c60bd,pocket:0x8163c3,flap:0xffd477,strap:0x5d4598},
  ][Math.max(0,p.suit|0)%4]
  // 小书包：三块圆椭叠出倒角，前袋、翻盖、提手和两条肩带都收在背后，不影响碰撞；颜色只跟衣服序号轮换。
  L(0,.52,-.555,.72,.39,.45,bag.lo);L(0,.73,-.565,.77,.78,.46,bag.main);L(0,.91,-.54,.59,.39,.40,bag.hi)
  L(0,.575,-.772,.47,.28,.16,bag.pocket);L(0,.612,-.835,.30,.14,.065,bag.flap)
  L(0,.936,-.724,.62,.24,.155,bag.flap,0,0,-.05);B(0,.823,-.814,.095,.07,.035,bag.strap);L(0,.824,-.832,.065,.045,.03,bag.flap)
  C(-.115,1.125,-.47,.073,.275,.073,bag.strap);C(.115,1.125,-.47,.073,.275,.073,bag.strap);C(0,1.26,-.47,.255,.073,.073,bag.strap)
  for(const s of [-1,1]){B(s*.305,.855,-.728,.088,.34,.09,bag.strap,0,.08,-s*.16);B(s*.33,.60,-.67,.095,.22,.12,bag.strap,0,s*.22,-s*.22);L(s*.335,.50,-.61,.095,.09,.105,bag.flap)}
 }
 },
 effect({face,C,Y},left,t,G){
 for(const p of G.ppl)if(!p.down&&!p.guard&&p.suit%2===0){
 const y=1.61+Math.min(1,left*3,(6-left)*3)*(.75+.42*Math.sin(t*5+p.token))
 face(p.x,y,p.z,.63,brown);C(p.x,y+.31,p.z,1.3,.09,1.28,Y)
 }},
 backdrop({B,L,C,O,K,glow,glass,plant,label,face,W,G,Y,R,D,F,colors,b,shade}){
 // ---------- small construction helpers (everything is merged into the scene batches) ----------
 const PI=Math.PI
 const turn=(x,z,a,lx,lz)=>[x+lx*Math.cos(a)+lz*Math.sin(a),z-lx*Math.sin(a)+lz*Math.cos(a)]
 const iron=0x3d4660,woodA=0xe0a35c,woodB=0xc9854a,cream=0xfff3d8,stoneHi=0xc6c4d2
 // Broad leaves are pointed low-poly blades (cheap cones) fanning from one crown.
 function fan(cx,cy,cz,len,wid,thick,cols,lean=.64,n=6,off=0){
  const root=cy+len*(len>1.5?.15:.055)
  C(cx,cy+(root-cy)/2,cz,len*.2,Math.max(.08,root-cy),len*.2,cols[0])
  for(let j=0;j<n;j++){
   const a=off+j*2*PI/n,u=Math.cos(a),v=Math.sin(a)
   const l=len*(.9+.1*((j*3)%n)/Math.max(1,n-1)),ln=lean*(.92+.08*((j*2)%3)/2)
   K(cx+u*Math.sin(ln)*l*.5,root+Math.cos(ln)*l*.5,cz+v*Math.sin(ln)*l*.5,wid*1.22*(.9+.15*((j%3)/2)),l,thick*1.05,cols[j%cols.length],0,-a,-ln)
  }
 }
 // A few hero plants use soft puffed ellipsoid leaves for the big banana-leaf look.
 function softFan(cx,cy,cz,len,wid,thick,cols,lean=.64,n=6,off=0){
  for(let j=0;j<n;j++){
   const a=off+j*2*PI/n,u=Math.cos(a),v=Math.sin(a)
   const l=len*(.9+.1*((j*3)%n)/Math.max(1,n-1)),zz=(j%2)*.035*l
   L(cx+u*l*.27,cy+l*.68+zz,cz+v*l*.27,wid*(.9+.15*((j%3)/2)),l,thick,cols[j%cols.length],0,-a,-lean*(.9+.1*((j*2)%3)/2))
  }
 }
 function blade(bx,by,bz,a,len,wid,lean,c){
  const u=Math.cos(a),v=Math.sin(a)
  K(bx+u*Math.sin(lean)*len*.5,by+Math.cos(lean)*len*.5,bz+v*Math.sin(lean)*len*.5,wid,len,wid*.7,c,0,-a,-lean)
 }
 function planter(x,z,w,d,wall,cap,soil){
  B(x,.105,z,w,.25,d,wall)
  B(x,.245,z,w-.56,.09,d-.56,soil)
  const t=.3
  B(x,.245,z-d/2+t/2,w,.105,t,cap);B(x,.245,z+d/2-t/2,w,.105,t,cap)
  B(x-w/2+t/2,.245,z,t,.105,d-2*t,cap);B(x+w/2-t/2,.245,z,t,.105,d-2*t,cap)
 }
 function bench(x,z,a,ca,cb){
  const P=(lx,ly,lz,w,h,d,c)=>B(...(()=>{const [wx,wz]=turn(x,z,a,lx,lz);return [wx,ly,wz]})() ,w,h,d,c,0,a,0)
  for(const s of [-1,1]){
   P(s*.8,.52,-.29,.10,1.04,.10,iron)
   P(s*.82,.245,.18,.095,.49,.095,iron)
   P(s*.83,.74,-.03,.10,.085,.63,iron)
   P(s*.8,.43,-.03,.08,.085,.58,iron)
  }
  for(let j=0;j<4;j++)P(0,.485,-.225+j*.135,1.78,.072,.128,j%2?cb:ca)
  for(let j=0;j<3;j++)P(0,.675+j*.15,-.315,1.78,.128,.08,j%2?ca:cb)
 }
 function bin(x,z,body,lid,band){
  C(x,.345,z,.46,.70,.46,body)
  C(x,.70,z,.52,.10,.52,lid)
  C(x,.765,z,.44,.06,.44,lid)
  C(x,.54,z,.47,.07,.47,band)
 }
 function lotus(fx,fy,fz,s,pink,light){
  L(fx,fy+.075*s,fz,.6*s,.15*s,.6*s,pink)
  L(fx,fy+.135*s,fz,.4*s,.16*s,.4*s,light)
  L(fx,fy+.205*s,fz,.18*s,.16*s,.18*s,0xffd75e)
 }
 // ---------- warm winding path and soft lawn tongues (flat ground paint; no collision) ----------
 const baseFloor=0xffe0ab
 const route=[[-20.85,.0],[-19.0,-.05],[-17.2,-.58],[-15.5,-1.05],[-13.8,-1.3],[-12.1,-1.28],[-10.55,-1.25],[-8.75,-.85],[-7.6,-.25],[-6.75,.75],[-6.15,1.55],[-4.8,1.75],[-3.2,1.65],[-1.6,1.45],[0,1.35],[1.6,1.35],[3.2,1.45],[4.8,1.6],[6.4,1.9],[7.0,3.05],[8.0,4.35],[9.05,5.6],[9.35,7.0],[9.0,8.35],[9.45,9.65],[10.5,10.8],[11.8,11.55],[13.05,12.1]]
 function cat(p0,p1,p2,p3,t){const t2=t*t,t3=t2*t;return [.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]}
 const samples=[]
 for(let i=1;i<route.length-1;i++){
  const a=route[i-1],c=route[i],d=route[i+1],e=route[i+2]||d
  const span=Math.hypot(d[0]-c[0],d[1]-c[1]),steps=Math.max(1,Math.round(span/.5))
  for(let j=0;j<steps;j++)samples.push(cat(a,c,d,e,j/steps))
 }
 for(const [sx,sz] of samples)C(sx,-.003,sz,1.62,.02,1.62,0xe7a66d)
 for(const [sx,sz] of samples)C(sx,.001,sz,1.3,.016,1.3,0xf9c187)
 // round button forecourt and a gentle branch to the south bench
 C(0,.001,8,3.7,.02,3.7,0xe7a66d);C(0,.004,8,3.38,.02,3.38,0xf9c187)
 const branch=[[-6.15,1.55],[-4.9,2.35],[-3.1,3.0],[-2.3,4.25],[-2.45,5.65],[-1.85,7.0],[-1.55,8.55],[-.55,9.75],[1.15,10.25],[2.85,10.16],[4.45,10.55],[5.9,10.35]]
 const bs=[]
 for(let i=1;i<branch.length-1;i++){
  const a=branch[i-1],c=branch[i],d=branch[i+1],e=branch[i+2]||d
  const span=Math.hypot(d[0]-c[0],d[1]-c[1]),steps=Math.max(1,Math.round(span/.42))
  for(let j=0;j<steps;j++)bs.push(cat(a,c,d,e,j/steps))
 }
 for(const [sx,sz] of bs)C(sx,-.0015,sz,1.3,.02,1.3,0xe7a66d)
 for(const [sx,sz] of bs)C(sx,.002,sz,1.02,.016,1.02,0xf9c187)
 // organic lawn tongues spilling in over the straight slab edge
 const lawn=[[-17.2,-12.25,4.6,1.75,0x76bf58],[-10.6,-12.6,3.2,1.25,0x86ca60],[-5.2,-12.7,2.5,.95,0x7cc35c],[3.9,-12.4,3.4,1.5,0x80c75d],[10.4,-12.9,3.7,1.4,0x78c159],[17.7,-12.55,3.3,1.7,0x7fc45e],
  [21.0,-10.8,1.6,3.5,0x78c05a],[21.1,-5.2,1.2,2.3,0x84c861],[20.95,1.35,1.9,3.1,0x75bd58],[21.0,7.8,1.35,2.6,0x80c65e],[20.9,11.2,1.9,2.1,0x77c05c],
  [19.6,12.5,2.7,1.2,0x79c15c],[14.9,12.8,1.35,.8,0x83c961],[6.1,12.85,2.4,.95,0x84c961],[.3,12.9,2.2,.95,0x7ac25c],[-7.6,12.8,2.9,1.1,0x82c85f],[-14.8,12.65,3.0,1.4,0x77bf59],[-20.9,11.6,2.1,1.7,0x7cc25d],
  [-21.05,5.8,1.4,2.35,0x78c05a],[-21.1,.1,.9,1.4,0x82c65c],[-21.0,-4.7,1.75,2.9,0x77bf5a],[-20.45,-10.9,2.2,2.1,0x7ac25d],[-12.0,-12.6,2.5,1.2,0x80c75d]]
 for(const [x,z,w,d,c] of lawn)C(x,-.001,z,w,.02,d,c)
 // ---------- plaza fountain ----------
 {
  const fx=.8,fz=-1.45
  B(fx,.065,fz,3.0,.19,2.4,0x8c97ab)
  B(fx,.36,fz,2.86,.38,2.26,0xaebbd0)
  const rim=0xdde5f0
  B(fx,.598,fz+.98,2.98,.13,.30,rim);B(fx,.598,fz-.98,2.98,.13,.30,rim)
  B(fx+1.34,.598,fz,.30,.13,2.26,rim);B(fx-1.34,.598,fz,.30,.13,2.26,rim)
  B(fx,.542,fz,2.52,.018,1.78,0x35b9d1)
  L(fx-.55,.553,fz+.18,1.15,.022,.42,0x63d9e2);L(fx+.42,.553,fz-.28,1.05,.02,.36,0x76e2e7);L(fx+.2,.553,fz+.33,.68,.018,.26,0x9eedf0)
  O(fx,.57,fz,1.28,.22,0xa8f0f2,PI/2)
  C(fx,.735,fz,.86,.22,.86,0xb4c3d8)
  C(fx,.985,fz,.36,.40,.36,0xd9e4ef)
  L(fx,1.245,fz,1.14,.30,1.14,0xe4eef5)
  C(fx,1.405,fz,.2,.20,.2,0xc7d9e6)
  C(fx,1.515,fz,.095,.28,.095,0x74e1f2)
  L(fx,1.605,fz,.16,.15,.16,0xb3f3fb)
  C(fx,1.67,fz,.32,.20,.32,0xd9e4ef)
  L(fx,1.805,fz,.56,.17,.56,0xe4eef5)
  C(fx,1.94,fz,.08,.32,.08,0x74e1f2)
  L(fx,2.075,fz,.16,.15,.16,0xb3f3fb)
  const cols=[0x9cecf8,0x7ee3f4,0xbff6fc]
  for(let k=0;k<4;k++){
   const a=k*PI/2+.25,u=Math.cos(a),v=Math.sin(a)
   const drops=[[.47,1.48,.14],[.78,1.29,.13],[1.05,.99,.12]]
   drops.forEach(([r,y,s],i)=>L(fx+u*r,y,fz+v*r,s*1.35,s*.82,s*1.35,cols[(i+k)%3]))
  }
 }
 // ---------- benches, bins and direction sign ----------
 bench(14.05,-2.05,PI,0xe3a65f,0xcb8a4d)
 bench(-10.25,6.55,0,0xdb995b,0xbd7846)
 bench(5.9,11.12,PI,0xefb665,0xdc9e52)
 bin(15.2,5.1,0x4fa9a3,0x2f7f89,0xffd166)
 bin(-8.3,6.75,0xf29a4a,0xb76635,0xffe7a8)
 bin(15.78,-1.95,0x5e9ddb,0x386eaa,0xd9efff)
 {
  const sx=-4.5,sz=-1.1,post=0x8b5a3c,gold=0xffcb52,teal=0x3dbfae,ink=0x4d3223,ty=1.68,by=1.30
  C(sx,.93,sz,.13,1.92,.13,post);L(sx,1.925,sz,.22,.22,.22,gold)
  B(sx+.325,ty,sz,1.08,.36,.14,gold);K(sx+.865+.15,ty,sz,.40,.30,.13,gold,0,0,-PI/2)
  B(sx-.335,by,sz,1.08,.36,.14,teal);K(sx-.875-.15,by,sz,.40,.30,.13,teal,0,0,PI/2)
  for(const s of [1,-1]){
   const a=s===1?0:PI,z=sz+s*.073
   label('狮子馆',sx+.325,ty,z,.98,.285,gold,ink,a)
   label('荷花池',sx-.335,by,z,.98,.285,teal,ink,a)
  }
 }
 // ---------- lotus pond ----------
 {
  const px=-11.4,pz=8.97,pw=5.2,pd=2.64
  B(px,.07,pz,pw,.2,pd,0x8e91a8)
  const tones=[0xbfc0d0,0xa9aabd,0xb5b6c9,0xcbccd8]
  for(const zc of [pz-pd/2+.19,pz+pd/2-.19])for(let i=0;i<9;i++)B(px-pw/2+(i+.5)*pw/9,.212,zc,pw/9+.012,.372,.38,tones[i%tones.length])
  for(const xc of [px-pw/2+.19,px+pw/2-.19])for(let i=0;i<4;i++)B(xc,.212,pz-(pd-.76)/2+(i+.5)*(pd-.76)/4,.38,.372,(pd-.76)/4+.012,tones[(i+1)%tones.length])
  B(px,.195,pz,4.52,.26,1.98,0x2ea8c4)
  B(px,.325,pz,4.46,.04,1.92,0x45c6d8)
  L(px-1.0,.345,pz+.18,1.5,.028,.52,0x7ee3e6);L(px+.86,.345,pz-.24,1.25,.026,.44,0x70dce3);L(px+.15,.345,pz+.38,1.0,.022,.3,0xa1edf0)
  const pads=[[-1.58,.06,.52,.46,0x4ba96b],[-1.08,.5,.4,.37,0x74c866],[-.64,-.3,.66,.56,0x3e9d72],[-.28,.36,.36,.33,0x8bd36b],[-1.55,-.43,.32,.3,0x5dbd70],[.56,.18,.6,.5,0x4fae67],[1.3,.42,.46,.4,0x75cc6b],[1.62,-.22,.35,.33,0x3d9b70],[1.05,-.55,.3,.28,0x84d06c]]
  for(const [dx,dz,w,d,c] of pads)C(px+dx,.351,pz+dz,w,.05,d,c)
  lotus(px-.64,.37,pz-.3,1.0,0xff79ad,0xffb4d4)
  lotus(px+.66,.37,pz+.13,.86,0xff8fbd,0xffc1db)
  lotus(px-1.08,.37,pz+.5,.58,0xffe07a,0xfff0b0)
  fan(px+2.02,.245,pz-.64,.8,.34,.12,[0x2f9c76,0x44af80,0x62c193],.74,5,.3)
  fan(px-2.04,.245,pz+.68,.72,.33,.11,[0x3c9f64,0x5cba72,0x85cd74],.78,4,.2)
  fan(px-1.45,.245,pz-.5,1.95,.58,.24,[0x3fae7e,0x55bf8f,0x2f9775,0x74cc93,0x49b987],.56,7,.2)
  for(const s of [1,-1])label('荷花池',px+1.08,.73,pz+pd/2+.011+ (s===1?0:.002),1.26,.43,0x1c8798,0xfff8e3,s===1?0:PI)
 }
 // ---------- snack kiosk (faces west into the plaza) ----------
 {
  const cx=16.9,cz=7.8,ry=-PI/2
  const P=(lx,ly,lz)=>[cx-lz,ly,cz+lx]
  const KB=(lx,ly,lz,w,h,d,c,rx=0,rz=0)=>B(cx-lz,ly,cz+lx,w,h,d,c,rx,ry,rz)
  const butter=0xffdfa6,cream2=0xfff4dd,coral=0xff8179,coralD=0xff6b70,teal=0x2cb4a8,tealD=0x1b8f96,gold2=0xffca63,trim=0xb87248,trimD=0x8e5638,choco=0x345b68
  KB(0,.064,0,3.96,.188,3.96,0xd7a173)
  KB(0,1.19,-.52,3.34,2.08,2.24,butter)
  KB(0,.43,-.52,3.38,.56,2.28,0xe7a974)
  for(const lx of [-1.66,1.66])KB(lx,1.19,.60,.16,2.08,.16,trim)
  for(const lx of [-1.66,1.66])KB(lx,1.19,-1.62,.16,2.08,.16,trim)
  KB(0,2.27,-.46,3.56,.16,2.58,0xfff1d5)
  KB(0,1.55,.617,2.56,1.04,.08,choco)
  KB(0,2.11,.635,2.86,.16,.14,trim)
  for(const lx of [-1.39,1.39])KB(lx,1.55,.635,.16,1.12,.14,trim)
  // drinks and little lights painted inside the hatch
  KB(0,2.04,.665,2.3,.055,.03,0xffd776)
  for(const lx of [-.82,-.27,.3,.84]){
   KB(lx,1.9,.668,.19,.24,.035,[0x9be3db,0xffc47a,0xff9aae,0x9bc8f2][ (lx+2)%4|0 ])
   KB(lx,1.9,.69,.13,.15,.02,0xfff3d8)
  }
  KB(0,1.01,.99,3.06,.14,1.12,cream2)
  KB(0,.55,1.47,2.98,.78,.14,teal)
  for(const lx of [-1.07,-.54,0,.54,1.07])KB(lx,.55,1.548,.085,.7,.035,0xfff1d2)
  KB(0,.955,1.57,3.04,.09,.08,gold2)
  // striped sloping awning
  const th=.236,slats=7
  for(let i=0;i<slats;i++)KB((i-3)*.506,2.19,1.125,.522,.105,1.45,i%2?coralD:cream2,th)
  for(let i=0;i<slats;i++){
   const [wx,,wz]=P((i-3)*.506,2.0,1.85)
   B(wx,2.02,wz,.43,.24,.17,i%2?cream2:coral)
  }
  for(const lx of [-1.62,1.62]){
   const [wx,,wz]=P(lx,1.125,1.68)
   C(wx,1.14,wz,.15,1.98,.15,0xc58758)
  }
  // snack menu board
  KB(0,2.575,.58,3.0,.64,.13,0x1b6d78)
  KB(0,2.915,.58,3.08,.07,.17,gold2)
  for(const lx of [-1.28,1.28])KB(lx,2.575,.64,.1,.4,.06,gold2)
  label('零食小亭',16.9-.58-.066-.006,2.575,7.8,2.55,.52,0x1b6d78,0xfff4d4,-PI/2)
  // rooftop popcorn bucket
  {
   const [tx,,tz]=P(-.95,0,-.72)
   C(tx,2.80,tz,.65,.9,.65,0xff6b78)
   for(const yy of [2.48,2.80,3.12])C(tx,yy,tz,.672,.075,.672,0xfff0cc)
   const pops=[[0,3.29,.02,.3],[.2,3.31,.08,.25],[-.18,3.32,.1,.25],[.04,3.37,-.16,.24],[-.08,3.35,.19,.22]]
   for(const [dx,dy,dz,s] of pops)B(tx+dx,dy,tz+dz,s,s*.9,s,dy>3.34?0xfff6c8:0xffe789,dy*1.1,dy*2.1)
  }
  // treats on the counter
  const cup=(lx,lz,body,lid,straw)=>{const [wx,,wz]=P(lx,0,lz);C(wx,1.19,wz,.24,.23,.24,body);C(wx,1.315,wz,.265,.06,.265,lid);if(straw){C(wx+.045,1.46,wz,.05,.26,.05,straw,0,0,-.18)}}
  cup(-.98,1.1,0xff6976,0xfff1d4,0xffd257)
  cup(-.26,1.13,0x5fc8e8,0xf7fbff,0xff7d91);cup(-.02,1.25,0xffa35c,0xfff1d4,0x8ed86a);cup(.24,1.1,0x7bd690,0xfff8e8,0xff6c8a)
  // popcorn tub
  {const [wx,,wz]=P(-.64,0,1.26);C(wx,1.19,wz,.28,.23,.28,0xff6b78);C(wx,1.29,wz,.3,.055,.3,0xfff2d6);for(const [dx,dz,s] of [[-.06,.02,.15],[.07,.0,.14],[0,-.07,.14],[.03,.06,.13]])B(wx+dx,1.37,wz+dz,s,s*.82,s,0xffe786,.3+dx*5,.2+dz*4)}
  // cotton candy clouds
  for(const [lx,lz,sy,pc] of [[1.06,1.08,1.84,0xffa6d5],[.7,1.2,1.68,0x8cdcff]]){
   const [wx,,wz]=P(lx,0,lz)
   C(wx,1.41,wz,.045,.68,.045,0xfff3dd)
   L(wx,sy,wz,.48,.42,.44,pc);L(wx-.12,sy+.11,wz+.03,.3,.28,.3,pc);L(wx+.13,sy+.07,wz-.02,.27,.25,.27,pc);L(wx+.02,sy-.03,wz+.17,.25,.24,.23,0xffd1ea)
  }
 }
 // ---------- balloon cart ----------
 {
  const bx=-17.6,bz=8.4,ry=PI/2
  const PB=(lx,ly,lz,w,h,d,c)=>B(bx+lz,ly,bz-lx,w,h,d,c,0,ry,0)
  PB(0,.07,-.06,1.84,.17,1.42,0x8f775f)
  PB(0,.48,-.15,1.66,.72,.95,0x2bb5a8)
  PB(0,.89,-.05,1.84,.11,1.26,0xfff1d8)
  PB(0,.52,.34,1.48,.44,.06,0xff7f88)
  for(const lx of [-.49,-.17,.17,.49])PB(lx,.52,.375,.065,.38,.035,0xfff3dd)
  PB(0,.82,.31,1.56,.085,.12,0xffd166)
  C(bx-.2,.36,bz+.9,.70,.14,.70,0x3d4660,PI/2)
  C(bx-.2,.36,bz-.9,.70,.14,.70,0x3d4660,PI/2)
  C(bx-.2,.36,bz+.975,.26,.07,.26,0xffd166,PI/2)
  C(bx-.2,.36,bz-.975,.26,.07,.26,0xffd166,PI/2)
  label('气球',bx+.385,.55,bz,.82,.285,0xff7f88,0xfff7e5,PI/2)
  const bcs=[0xff6b7c,0xffd35c,0x53c7e8,0x9b7bea,0xff9d58,0x5bd6a0,0xff8ccf,0x5b8def,0xffe27a,0xff7f6e,0x7fd8d0]
  const balloons=[[-.55,-.34,2.95,.58,0],[.02,-.52,3.28,.62,1],[.52,-.30,3.05,.55,2],[-.78,.10,2.72,.50,3],[-.25,.02,3.42,.60,4],[.32,.22,3.30,.58,5],[.72,.24,2.82,.52,6],[-.45,.46,2.60,.50,7],[.11,.55,2.86,.54,8],[.80,-.04,3.18,.52,9],[-.10,-.76,2.72,.48,10]]
  for(const [dx,dz,py,s,ci] of balloons){
   const wx=bx+dx,wz=bz+dz,col=bcs[ci]
   C(wx,(.96+py-s*.62)/2,wz-.005,.024,py-s*.62-.96,.024,0xfff3d9)
   L(wx,py,wz,s,s*1.17,s,col)

   C(wx,py-s*.59,wz,.085,.075,.085,col)
  }
 }
 // ---------- monkey rockery ----------
 {
  const rx=-1.8,rz=-9.35
  planter(rx,rz,4.0,4.1,0x8b8ea4,0xb4b3c6,0x4f9b63)
  const rk=(dx,dy,dz,w,h,d,c,rxr=0,rzr=0)=>L(rx+dx,dy,rz+dz,w,h,d,c,rxr,0,rzr)
  rk(-1.02,.83,.78,1.82,1.58,1.86,0x7f839c,0,.14)
  rk(.96,.71,.92,1.86,1.32,1.72,0x9797aa,0,-.06)
  rk(-1.02,.99,-.72,1.88,1.92,2.15,0x727b92,0,-.1)
  rk(.94,1.08,-.68,2.02,2.12,2.32,0x868da5,0,.08)
  rk(-.08,1.41,-.02,2.55,2.72,2.46,0x9294aa,0,.12)
  rk(.28,2.21,-.38,1.72,1.65,1.68,0x989eb3,0,-.1)
  rk(.12,2.90,-.24,1.06,1.05,1.08,0xafadc1,0,0)
  rk(-.48,1.95,.18,1.15,1.25,1.18,0x777f98,0,.24)
  rk(.25,.64,.60,1.0,.72,.9,0x9d9bb1,0,-.12)
  // mossy cushions between boulders
  // broad tropical leaves hugging the base
  fan(rx-1.22,.36,rz+.85,1.32,.5,.22,[0x69bd57,0x86cf5d,0x52ab5b,0x97d669],.62,6,.3)
  fan(rx+1.36,.34,rz+.86,1.22,.46,.21,[0x3d9f69,0x50b277,0x64c184,0x47a879],.68,6,.1)
  fan(rx-1.22,.33,rz-.86,1.15,.43,.19,[0x2f936f,0x42a67e,0x56b68b,0x359a78],.65,5,.42)
  fan(rx+.12,.33,rz+1.05,.92,.4,.18,[0x6ec561,0x8dd46e,0x52b36a],.74,5,.55)
  // little blossoms at the foot
  for(const [dx,dy,dz,s,c] of [[-1.25,.98,.74,.22,0xff6f86],[-1.09,.94,.98,.18,0xff9a6e],[1.2,.93,.86,.19,0xffdf65],[1.34,1.0,.6,.16,0xff7ca4]])K(rx+dx,dy-.1*s,rz+dz,s*1.25,s*1.65,s*1.25,c)
  // three small resident monkeys
  const monkey=(x,y,z,k)=>{
   const mb=0x8b5640,mf=0xf0bf95
   for(const s of [-1,1]){
    L(x+s*.6*k,y+.36*k,z+.12*k,.24*k,.5*k,.28*k,mb,0,0,s*.36)
    L(x+s*.61*k,y+1.46*k,z,.46*k,.5*k,.39*k,mb)
   }
   L(x,y+.62*k,z,1.1*k,1.03*k,1*k,mb)
   face(x,y+1.39*k,z,1.44*k,mb)
   L(x,y+1.17*k,z+.5*k,.81*k,.49*k,.56*k,F)
  }
  monkey(rx+.22,2.995,rz-.30,.32)
  monkey(rx+1.16,1.195,rz+.47,.32)
  monkey(rx-1.26,1.47,rz+.37,.3)
 }
 // ---------- north-west tropical palm bed ----------
 {
  const nx=-17.7,nz=-9.55
  planter(nx,nz,4.2,4.9,0x8f93a8,0xbab9cb,0x4c9758)
  const tx=nx+.36,tz=nz+.16
  C(tx,1.56,tz,.36,2.6,.36,0xb27a52)
  for(let yy=.58;yy<2.8;yy+=.7)C(tx,yy,tz,.415,.075,.415,0x996341)
  L(tx,2.85,tz,.66,.32,.66,0x6aa94f)
  const fr=[0x349669,0x46ab73,0x5ebd7e,0x2e8c65,0x79c86e]
  for(let j=0;j<8;j++){
   const a=j*PI/4+.24,len=1.58+.16*((j%3)/2),lean=1.33+.06*((j+1)%3),wid=.42+.05*(j%2),th=.22
   K(tx+Math.cos(a)*Math.sin(lean)*len*.5,2.85+Math.cos(lean)*len*.5,tz+Math.sin(a)*Math.sin(lean)*len*.5,wid*1.62,len,.24,fr[j%fr.length],0,-a,-lean)
  }
  fan(nx-1.12,.285,nz+1.26,1.56,.56,.24,[0x7bc957,0x96d862,0x64b95d,0xa4dc6b],.58,6,.4)
  fan(nx+.99,.285,nz+1.45,1.35,.52,.22,[0x8bd25c,0xa0d96c,0x6dc05d,0x7dcb63],.68,6,.15)
  fan(nx-1.05,.285,nz-1.15,1.28,.48,.2,[0x2d9270,0x42a781,0x56b78f,0x339774],.7,5,.5)
  fan(nx+1.28,.285,nz-.98,1.1,.46,.19,[0x3a9d62,0x53b475,0x70c584],.76,5,.22)
  rk: {
   L(nx-.1,.62,nz+.62,1.02,.74,.9,0x8e8da4)
   L(nx+1.15,.53,nz-.18,.92,.55,.84,0xa5a2b6)
   L(nx-.78,.48,nz-.2,.68,.43,.64,0x7b839a)
  }
  // hanging banana buds and little red flowers
  for(const [dx,dy,dz,s,c] of [[-1.22,.9,1.02,.2,0xff6c87],[-.86,.96,1.42,.18,0xff9b62],[1.06,1.02,1.4,.18,0xffdc63],[.68,1.12,1.53,.16,0xff7c9f]])K(nx+dx,dy-.1*s,nz+dz,s*1.25,s*1.65,s*1.25,c)
 }
 // ---------- north-east bamboo grove ----------
 {
  const bx=18.45,bz=-9.65
  planter(bx,bz,3.3,4.3,0x8fa7a5,0xb6c9c2,0x4f9561)
  const stalks=[[-.9,.95,2.52,.2,0x62b36b],[-.35,1.35,2.32,.17,0x7cc47a],[-1.05,.1,2.8,.21,0x4fa86a],[-.55,-.85,2.68,.19,0x69b96d],[.05,-.3,2.82,.22,0x56ad74],[.75,.6,2.42,.18,0x86c97c],[.9,-.95,2.74,.2,0x5db67a],[.35,1.25,2.26,.16,0x75c281],[1.05,-.15,2.58,.17,0x51a983]]
  const leafCols=[0x4da667,0x6abd72,0x8bd47c,0x3f9967,0xa2d987,0x5bb97e]
  stalks.forEach(([dx,dz,h,diam,col],si)=>{
   const sx=bx+dx,sz=bz+dz,top=.25+h
   C(sx,.25+h/2,sz,diam,h,diam,col)
   for(let yy=.25+.4;yy<top-.08;yy+=.4)C(sx,yy,sz,diam+.04,.052,diam+.04,0xaad991)
   let li=0
   for(const yy of [top-.16,top-.48,top-.82]){
    if(yy<.72)continue
    for(let j=0;j<3;j++){
     const a=si*.72+li*2.1+j*2.25,len=.5+.16*((si+j)%3)/2,lean=1.08+.14*((li+j)%3)/2,wid=.14+.035*((si+j+1)%3)/2
     blade(sx,yy,sz,a,len,wid,lean,leafCols[(si+li+j)%leafCols.length])
    }
    li++
   }
   blade(sx,top-.04,sz,si*.9,.42,.13,1.0,leafCols[(si+1)%leafCols.length]);blade(sx,top-.04,sz,si*.9+PI*.9,.44,.13,1.08,leafCols[(si+3)%leafCols.length])
  })
  L(bx-.72,.52,bz+1.48,.86,.54,.74,0x87969b);L(bx+.84,.48,bz+1.34,.64,.42,.6,0xa1adb0);L(bx+.52,.48,bz-1.55,.62,.4,.58,0x7d8f96)
  fan(bx-.95,.3,bz+1.42,.78,.35,.14,[0x64bb68,0x84cc72,0x9bd77e],.8,5,.2)
 }
 // ---------- east garden of rocks and huge leaves ----------
 {
  const ex=9.3,ez=.4
  planter(ex,ez,4.0,3.6,0x9294a9,0xc4c3d2,0x4d9b57)
  const rockAt=(dx,dz,w,h,d,c,ry=.0,rz=0)=>L(ex+dx,.28+h/2,ez+dz,w,h,d,c,0,ry,rz)
  rockAt(-.45,-.3,1.55,1.62,1.5,0x888ca3,.2)
  rockAt(.72,-.48,1.35,1.38,1.3,0x9b9cb0,.1,-.08)
  rockAt(.92,.52,1.3,1.02,1.15,0x7c839b,0,.12)
  rockAt(-.95,.72,.78,.62,.72,0xb1aebf)
  rockAt(-.62,.28,.5,.4,.48,0x9da0b3)
  softFan(ex-.95,.3,ez+.72,1.98,.57,.24,[0x7fc957,0x96d85c,0x64bb58,0xa6dc65,0x8acf5e],.6,7,.2)
  fan(ex+.92,.3,ez-.12,2.02,.6,.25,[0x379b67,0x4aaf72,0x62c07c,0x2f9165,0x54b67a],.57,8,.1)
  fan(ex-1.05,.3,ez-.68,1.55,.52,.22,[0x8bcf56,0xa8dd68,0x6cbf5e,0x9bd96b],.68,6,.5)
  fan(ex+.35,.3,ez+.98,1.25,.46,.2,[0x72c65b,0x93d964,0x5eb56a,0x84d06d],.78,6,.3)
  fan(ex+1.28,.3,ez+.28,.96,.4,.17,[0x5eb266,0x7fc66c,0x9ad77c],.82,5,.44)
  // red ginger blossoms and a little yellow cluster
  for(const [dx,dz,hh,lean] of [[.66,.72,1.5,-.08],[.48,.82,1.34,-.2],[.82,.58,1.28,.15]]){
   C(ex+dx,.28+hh/2,ez+dz,.055,hh,.055,0x4f9d5a)
   K(ex+dx+lean,hh+.22,ez+dz,.28,.55,.25,0xff5968,0,0,lean)
   K(ex+dx+lean*1.3,hh+.45,ez+dz,.2,.3,.18,0xff8c5a,0,0,lean)
  }
  for(const [dx,dy,dz,s,c] of [[-1.12,1.15,.72,.22,0xffdc5e],[-1.28,1.05,.55,.18,0xffa94f],[-.8,.98,.86,.16,0xff798d]])K(ex+dx,dy-.1*s,ez+dz,s*1.25,s*1.65,s*1.25,c)
 }
 // ---------- west rainforest island: a big high cluster of slate, fans and flowers ----------
 {
  const wx=-10.6,wz=.4
  planter(wx,wz,4.2,3.8,0x8f91a8,0xc2bfd2,0x4d9865)
  const rockAt=(dx,dz,w,h,d,c)=>L(wx+dx,.28+h/2,wz+dz,w,h,d,c)
  rockAt(-1.0,-.35,1.65,1.35,1.5,0x858aa2)
  rockAt(.85,.55,1.25,.9,1.15,0xaeacbe)
  rockAt(.65,-.62,1.1,.98,1.0,0x7a89a2)
  rockAt(-.35,.86,.9,.66,.82,0x9d9cb2)
  fan(wx-1.05,.3,wz+.45,1.95,.57,.24,[0x2b9072,0x3ea786,0x54b696,0x27876b,0x63c09c],.58,7,.2)
  fan(wx+.95,.3,wz-.35,2.05,.56,.24,[0x7bc957,0x96d862,0x64b95d,0xa4dc6b,0x86d05e],.6,7,.42)
  fan(wx+.15,.3,wz-.85,1.75,.5,.22,[0x2d9270,0x42a781,0x56b78f,0x339774],.66,6,.1)
  fan(wx+1.5,.3,wz+1.1,.94,.42,.18,[0xa4d964,0x87cb5b,0xb8e070,0x93d362],.78,5,.3)
  fan(wx-.6,.3,wz+1.25,.84,.38,.17,[0x3aa78a,0x50b79a,0x6bc6a7],.82,5,.5)
  for(const [dx,dy,dz,sx,sy,sz,c,rz] of [[-.55,1.42,.8,.24,.36,.24,0xff5f78,-.18],[-.78,1.3,.58,.2,.3,.2,0xff8f5a,.16],[-.28,1.27,.98,.17,.25,.17,0xff7aa2,-.1],[.95,1.14,.78,.21,.32,.21,0xffdf5c,.12],[.76,1.08,.96,.17,.25,.17,0xffb84d,-.13],[1.13,1.12,.95,.17,.25,.17,0xfff08a,.15]])K(wx+dx,dy,wz+dz,sx*1.3,sy,sz*1.3,c,0,0,rz)
 }
 // ---------- bays and lobed beds that push in from the edges ----------
 {
  // east bay: wet rocks and tall leaves
  const ex=19.4,ez=1.3
  planter(ex,ez,2.6,4.0,0x8ea5a3,0xb6c9c2,0x4e9964)
  L(ex+.12,.7,ez+.3,1.18,.98,1.2,0x8994a4,0,0,.1);L(ex-.28,.54,ez-.65,.82,.64,.86,0xa1a8b6);L(ex+.34,.58,ez+1.28,.9,.68,.86,0x7c899b)
  fan(ex-.38,.3,ez+.5,1.52,.5,.22,[0x359b68,0x46ab73,0x5ebd7e,0x2e8c65],.62,6,.3)
  fan(ex+.22,.3,ez-1.02,1.42,.47,.21,[0x83cb58,0x9ad764,0x68bc5c,0xa2da6a],.7,5,.55)
  fan(ex-.35,.3,ez+1.42,1.05,.4,.18,[0x79c95c,0x96d66a,0x62b967],.76,5,.1)
  C(ex+.42,.25+.96,ez+.86,.17,1.92,.17,0x5eb47a)
  for(let yy=.55;yy<2.2;yy+=.33)C(ex+.42,yy,ez+.86,.205,.052,.205,0xaad991)
  for(const [a,len,li] of [[.2,.78,1.1],[1.4,.68,1.12],[2.7,.72,1.06],[4.1,.62,1.18],[5.3,.74,1.1]])blade(ex+.42,2.02,ez+.86,a,len,.17,li,[0x4da667,0x6abd72,0x8bd47c,0x3f9967][Math.floor(a)%4])
 }
 {
  // west bay: a piled slate outcrop under a small fan palm
  const wx=-19.4,wz=-4.4
  planter(wx,wz,2.6,4.2,0x8b8ea5,0xb6b6c9,0x4b9460)
  L(wx+.15,.72,wz-.3,1.55,1.18,1.6,0x7e879f,0,0,.2);L(wx-.25,.62,wz+.95,1.15,.95,1.25,0x989aad,0,0,.3);L(wx+.48,.55,wz-1.15,1.0,.82,1.1,0x8992a6)
  fan(wx+.35,.3,wz+1.42,1.35,.5,.21,[0x2d9270,0x42a781,0x56b78f,0x339774],.66,6,.1)
  fan(wx+.1,.3,wz-1.05,1.55,.5,.22,[0x6ec17a,0x83cf82,0x4fae77,0x96d78a],.6,6,.3)
  C(wx-.3,.245+1.025,wz+.28,.18,2.05,.18,0xa97552)
  for(let yy=.62;yy<2.2;yy+=.68)C(wx-.3,yy,wz+.28,.215,.065,.215,0x8e5d3f)
  for(let j=0;j<6;j++){
   const a=j*PI/3+.3,len=.8+.1*((j%2)),lean=1.18+.06*((j+1)%2),wid=.25
   K(wx-.3+Math.cos(a)*Math.sin(lean)*len*.5,2.29+Math.cos(lean)*len*.5,wz+.28+Math.sin(a)*Math.sin(lean)*len*.5,wid*1.55,len,.16,[0x4fb27a,0x67c287,0x3ea272][j%3],0,-a,-lean)
  }
 }
 {
  // west low flower bank: soft rounded cushions rather than a wall
  const bx=-19.6,bz=3.8
  const mounds=[[-.5,.48,.18,1.12,.72,1.02,0x4fa66b],[.42,.4,-.25,1.18,.66,1.08,0x5bb56d],[.12,.43,.6,1.12,.7,1.02,0x69bd70],[-.25,.31,.9,.92,.5,.82,0x76c76e]]
  for(const [dx,y,dz,w,h,d,c] of mounds)L(bx+dx,y,bz+dz,w,h,d,c)
  for(const [dx,dy,dz,s,c] of [[-.55,.95,.25,.24,0xff7aae],[.05,1.02,-.1,.22,0xffe066],[.45,.9,-.35,.2,0xff9b62],[-.1,.96,.62,.23,0xb797ee],[.5,.82,.38,.19,0xfff1e6],[-.78,.82,.48,.2,0xff8c9b],[.28,.86,.78,.18,0xff748a],[.72,.74,.46,.17,0xffd45c]])K(bx+dx,dy-.1*s,bz+dz,s*1.25,s*1.65,s*1.25,c)
  for(const [dx,dz,a,len,li] of [[-.7,.62,.4,.62,.8],[.68,.22,2.8,.7,.75],[.18,-.52,4.5,.66,.9],[-.3,-.42,5.6,.6,.82]])blade(bx+dx,.55,bz+dz,a,len,.18,li,[0x4fa66b,0x76c76e,0x8bd27c,0x5eb775][Math.floor(a*2)%4])
  // a small fan palm lifts this bank above head height
  C(bx-.1,.245+.93,bz-.22,.17,1.86,.17,0xb07653)
  for(let yy=.48;yy<2.08;yy+=.76)C(bx-.1,yy,bz-.22,.205,.07,.205,0x8d5b3e)
  for(let j=0;j<7;j++){
   const a=j*2*PI/7+.35,len=.78+.1*((j%2)),lean=1.1+.08*((j+1)%2),wid=.26
   K(bx-.1+Math.cos(a)*Math.sin(lean)*len*.5,2.1+Math.cos(lean)*len*.5,bz-.22+Math.sin(a)*Math.sin(lean)*len*.5,wid*1.5,len,.16,[0x49ac78,0x66c38d,0x379c6d,0x82d29a][j%4],0,-a,-lean)
  }
 }
 {
  // south-west corner: rounded rock shelf with aloes and succulents
  const x=-19.4,z=11.1
  L(x,.21,z,2.94,.56,2.55,0x8b8da3)
  L(x-.48,.62,z-.12,1.25,.92,1.05,0x7f879f,0,0,.15);L(x+.58,.52,z+.3,.92,.68,.86,0xa09fb3);L(x-.05,.44,z+.68,1.0,.48,.76,0x9394a9)
  fan(x-.18,.42,z-.05,.88,.4,.17,[0x2f9b79,0x47b089,0x60bd97,0x278b6d],.84,7,.2)
  fan(x-.2,.42,z+.15,1.55,.46,.2,[0x2e9a78,0x3fae88,0x58bf99,0x268c6d],.62,6,.35)
  fan(x+.2,.42,z+.44,.78,.35,.15,[0x8fcf5b,0xa9dc6b,0x6bbd60],.86,6,.45)
  fan(x+.72,.38,z-.42,.64,.32,.14,[0x3aa57f,0x54b892,0x75cba4],.88,5,.1)
  for(const [dx,dy,dz,s,c] of [[-.4,.96,.3,.2,0xffe06a],[.66,.9,.16,.2,0xff8b62],[.15,.82,.74,.17,0xff82ad],[-.78,.82,.5,.16,0xfff0c0]])K(x+dx,dy-.1*s,z+dz,s*1.25,s*1.65,s*1.25,c)
 }
 {
  // south-east corner: layered low boulders with teal rosettes and flowers
  const x=19.5,z=11.25
  L(x,.2,z,2.94,.54,2.62,0x8e90a5)
  L(x-.3,.7,z-.25,1.1,.9,.95,0x7f879f,0,.2,.1);L(x+.5,.62,z+.32,.95,.72,.85,0x9b9bb0);L(x+.3,.48,z+.62,.88,.4,.72,0x9196aa)
  fan(x+.42,.44,z-.43,.95,.4,.17,[0x2f9b79,0x42af87,0x5bbd92,0x278b6d],.8,6,.15)
  fan(x+.1,.44,z+.05,1.5,.44,.19,[0x3ba185,0x4fb594,0x6ac6a2,0x2d9176],.58,6,.2)
  fan(x-.55,.44,z+.4,.86,.38,.16,[0x8bd25c,0xa0d96c,0x6dc05d],.85,6,.4)
  fan(x+.42,.44,z+.58,.68,.3,.14,[0x49ae7f,0x69c499,0x8bd4a7],.88,5,.5)
  for(const [dx,dy,dz,s,c] of [[-.46,1.05,.05,.21,0xff7fa8],[.42,.97,-.42,.19,0xffe066],[-.05,.92,.5,.18,0xffa35c],[.72,.86,.55,.17,0xff8c8c]])K(x+dx,dy-.1*s,z+dz,s*1.25,s*1.65,s*1.25,c)
 }
 {
  // south long flower bank under the path lamps, broken into soft pillows
  const x=-3.8,z=12.32
  const mounds=[[-1.5,.23,.04,1.3,.62,1.02,0x4fa56a],[-.78,.23,-.06,1.42,.8,1.2,0x6fc16e],[-.03,.23,.03,1.5,.9,1.3,0x87cf6d],[.76,.23,-.02,1.4,.78,1.2,0x64b96d],[1.5,.23,.05,1.3,.6,1.02,0x50a76b]]
  for(const [dx,bottom,dz,w,h,d,c] of mounds)L(x+dx,bottom+h/2,z+dz,w,h,d,c)
  const blooms=[[-1.55,1.0,.05,.21,0xffe06a],[-1.32,.88,.35,.18,0xff8ab2],[-1.02,.98,.22,.22,0xff7788],[-.82,1.12,.32,.2,0xfff0e0],[-.62,1.06,.05,.21,0xffd65c],[-.5,.92,.48,.18,0xff9b62],[-.18,1.16,.36,.23,0xff7aae],[-.08,1.12,.04,.21,0xffe87c],[.18,.98,.5,.18,0xb797ee],[.26,1.12,.12,.22,0xfff4e4],[.52,1.02,.38,.2,0xff7e9b],[.64,.96,.66,.18,0xffde62],[.82,.9,.05,.22,0xff8cc0],[1.08,.98,.28,.2,0xffeb78],[1.5,.9,.42,.19,0xff99b0],[1.28,.9,-.08,.2,0xffc95f]]
  for(const [dx,y,dz,s,c] of blooms)K(x+dx,y-.1*s,z+dz,s*1.25,s*1.65,s*1.25,c)
  for(const [dx,dz,a,len,li] of [[-1.75,.2,.3,.55,.82],[1.68,.12,2.9,.6,.78],[.28,.6,1.7,.5,.86],[-.35,.52,5.4,.52,.9]])blade(x+dx,.62,z+dz,a,len,.17,li,[0x4fa66b,0x84cc72,0x9bd77e,0x5db775][Math.floor(a*2)%4])
 }
 {
  // small south rockery between the bench and the exit lane
  const x=9.2,z=12.15
  L(x,.155,z,2.4,.42,1.48,0x8d8fa5)
  L(x-.2,.545,z,.98,.74,.82,0x8893a8,0,.15,.1);L(x+.52,.475,z-.1,.76,.56,.68,0xa3a6b8)
  fan(x+.12,.3,z+.12,.76,.34,.15,[0x8bd25c,0xa0d96c,0x6dc05d],.82,5,.25)
  fan(x+.72,.3,z-.15,.6,.3,.13,[0x2f9b79,0x49b48d,0x69c4a0],.86,5,.4)
  for(const [dx,dy,dz,s,c] of [[-.42,.93,.04,.19,0xffdf66],[.3,.88,.34,.18,0xff8fb7],[.66,.82,-.05,.17,0xfff0d4]])K(x+dx,dy-.1*s,z+dz,s*1.25,s*1.65,s*1.25,c)
 }
 // ---------- three grouped tall islands in the middle ----------
 {
  // south tropical leaf garden, between the button forecourt and the kiosk side
  const px=4.15,pz=8.3
  planter(px,pz,3.5,3.0,0x9495a8,0xc8c5d3,0x4c9861)
  const rk=(dx,dy,dz,w,h,d,c)=>L(px+dx,dy,pz+dz,w,h,d,c)
  rk(-.55,.905,-.15,1.25,1.25,1.15,0x8990a6)
  rk(.6,.71,.35,1.05,.86,.95,0xabaac0)
  rk(.15,.57,-.72,.72,.58,.68,0x7c89a1)
  softFan(px-.75,.3,pz+.45,1.72,.54,.23,[0x7fc957,0x96d85c,0x64bb58,0xa6dc65,0x8acf5e],.62,7,.25)
  fan(px+.68,.3,pz-.25,1.95,.55,.24,[0x2f9b79,0x42b087,0x5bbf98,0x278b6d,0x74cc9b],.58,7,.4)
  fan(px-.55,.3,pz-.38,1.75,.52,.23,[0x2d9270,0x42a781,0x56b78f,0x339774],.66,6,.15)
  fan(px+1.0,.3,pz+.82,.95,.4,.18,[0x8bd25c,0xa0d96c,0x6dc05d,0xb8e070],.78,5,.3)
  fan(px-.9,.3,pz+.95,.78,.36,.16,[0x3aa78a,0x50b79a,0x6bc6a7],.84,5,.1)
  for(const [dx,dy,dz,sx,sy,sz,c,rz] of [[-1.25,1.02,.85,.2,.32,.2,0xff7aae,-.1],[.95,1.0,.55,.19,.3,.19,0xffe066,.12],[-.35,1.08,.62,.18,.28,.18,0xff8c5a,.08],[1.32,.97,.15,.18,.28,.18,0xfff1e6,-.15],[-1.3,.98,.25,.17,.27,.17,0xb797ee,.1]])K(px+dx,dy,pz+dz,sx*1.3,sy,sz*1.3,c,0,0,rz)
 }
 {
  // central-north rock spur: stacked slate peaks hugged by cool teal leaves
  const cx=2.0,cz=-5.7
  planter(cx,cz,2.4,2.4,0x8d92a8,0xbcbfd1,0x4a9963)
  L(cx-.05,1.055,cz-.1,1.45,1.55,1.4,0x858da4)
  L(cx+.48,.67,cz+.42,.95,.78,.9,0x9d9fb4)
  L(cx-.55,.63,cz+.45,.82,.7,.8,0x78849d)
  L(cx+.18,2.0,cz-.22,.84,.82,.8,0xa9a8bc,0,.2,.12)
  fan(cx-.25,.3,cz+.45,1.62,.48,.21,[0x278b6d,0x339774,0x42a781,0x56b78f],.64,6,.25)
  fan(cx+.28,.3,cz+.42,1.55,.46,.2,[0x7dca5b,0x94d665,0x63b85f,0xa0db6e],.66,6,.4)
  fan(cx+.58,.3,cz+.62,.9,.36,.16,[0x3aa78a,0x50b79a,0x6bc6a7],.82,5,.1)
  for(const [dx,dy,dz,sx,sy,sz,c,rz] of [[-.78,1.02,.55,.21,.34,.2,0xff6f86,-.14],[.78,1.0,.64,.2,.32,.19,0xffdf65,.12],[.15,1.06,.76,.18,.3,.18,0xfff1d0,-.08],[-.62,.92,.26,.17,.27,.17,0xff9a6e,.16]])K(cx+dx,dy,cz+dz,sx*1.3,sy,sz*1.3,c,0,0,rz)
 }
 {
  // central-south bird-of-paradise island: tall fans, orange and pink blooms
  const wx=.8,wz=3.1
  planter(wx,wz,2.4,2.4,0x9993ad,0xc9c0d6,0x4f9863)
  L(wx+.48,.67,wz+.45,.95,.78,.9,0x989caf)
  L(wx-.38,.6,wz+.5,.76,.58,.7,0xa8a6b9)
  fan(wx-.18,.3,wz-.05,1.72,.55,.24,[0x278b6d,0x2e9876,0x3faa82,0x58b893],.55,7,.15)
  fan(wx+.3,.3,wz+.15,1.55,.5,.22,[0x8bd25c,0xa6dd68,0x6dbf5b,0x9bd96b],.62,6,.5)
  fan(wx-.05,.3,wz+.35,1.35,.44,.19,[0x25876c,0x32957b,0x49a98e],.7,5,.3)
  const stalks=[[-.48,.18,1.58],[.35,-.22,1.72],[-.06,.3,1.9]]
  for(const [dx,dz,ty] of stalks)C(wx+dx,(.3+ty)/2,wz+dz,.055,ty-.3,.055,0x4f9d5a)
  K(wx-.56,1.61,wz+.18,.3,.54,.25,0xff944d,0,0,-.52);K(wx-.43,1.52,wz+.2,.2,.38,.18,0xff5c72,0,0,.32)
  K(wx+.46,1.75,wz-.22,.28,.52,.24,0xffa347,0,0,.45);K(wx+.38,1.6,wz-.17,.19,.35,.17,0xff6a8f,0,0,-.3)
  K(wx-.1,1.94,wz+.3,.28,.52,.23,0xff7a5c,0,0,-.38);K(wx+.01,1.82,wz+.34,.18,.34,.17,0xffd45c,0,0,.28)
  for(const [dx,dy,dz,s,c] of [[-.82,.98,.66,.19,0xff8fb7],[.8,.96,.68,.18,0xffe066],[.18,.98,.86,.16,0xfff1e0],[-.55,.88,-.42,.16,0xb797ee]])K(wx+dx,dy,wz+dz,s*1.25,s*1.6,s*1.25,c)
 }
 // ---------- iron-barred lion cage and golden bamboo pens around the giraffe and zebra ----------
 {
  // back rock wall inside the lion exhibit rectangle
  const lx=14,lz=-5.77,g1=0x7d869e,g2=0x8d91a8,g3=0x9fa0b3,g4=0x707b93
  B(lx,1.36,lz-.09,3.82,2.66,.24,g1)
  L(lx-1.45,.9,lz+.02,1.1,1.55,1.05,g2,0,0,.08)
  L(lx+1.42,.85,lz+.02,1.16,1.48,1.05,g3,0,0,-.08)
  L(lx-.95,2.3,lz-.03,1.28,1.5,1.02,g4,0,0,.1)
  L(lx+.72,2.45,lz-.03,1.55,1.62,1.05,g2,0,0,-.08)
  L(lx+.03,2.87,lz-.09,1.32,1.02,.96,g3)
  // rounded cave shadow behind the mane
  L(lx,.98,lz+.15,1.35,1.82,.46,0x5f6b88)
  const barC=0x3e4762,tipC=0xd9ad61
  const front=-4.075,topY=3.2
  for(let i=0;i<=10;i++){
   const bx=12.24+i*.352
   C(bx,1.63,front,.09,3.28,.09,barC)
   K(bx,3.37,front,.17,.23,.17,tipC)
  }
  for(const x of [12.06,15.94])for(let i=0;i<=4;i++){
   const z=-5.46+i*.34625
   C(x,1.63,z,.09,3.28,.09,barC)
  }
  B(lx,topY,front,3.78,.15,.15,barC);B(lx,.45,front,3.78,.115,.125,barC);B(lx,1.52,front,3.78,.07,.08,barC)
  for(const x of [12.06,15.94]){
   B(x,topY,-4.77,.15,.15,1.48,barC);B(x,.45,-4.77,.125,.115,1.48,barC);B(x,1.52,-4.77,.08,.07,1.48,barC)
  }
  // posts at the two gate-side corners
  for(const x of [12.08,15.92]){C(x,1.72,front,.15,3.46,.15,barC);L(x,3.5,front,.25,.25,.25,tipC)}
 }
 {
  const bam=[0xe4b653,0xf2cf78,0xdca445,0xefc468],bamD=0xb8863f
  const bambooPen=(x1,x2,z1,z2,skipFront=false)=>{
   const posts=[],put=(x,z)=>posts.push([x,z])
   const nx=Math.round((x2-x1)/.68),nz=Math.round((z2-z1)/.68)
   for(let i=0;i<=nx;i++){put(x1+(x2-x1)*i/nx,z1);if(!skipFront||i%2===0)put(x1+(x2-x1)*i/nx,z2)}
   for(let j=1;j<nz;j++){put(x1,z1+(z2-z1)*j/nz);put(x2,z1+(z2-z1)*j/nz)}
   posts.forEach(([x,z],i)=>{
    const c=bam[i%bam.length],h=1.02+(i%3)*.035
    C(x,h/2+.025,z,.135,h,.135,c)
    for(const yy of [h*.48,h*.8])C(x,yy,z,.165,.052,.165,bamD)
    L(x,h+.06,z,.17,.13,.17,c)
   })
   const rail=(xa,za,xb,zb,y,r,c)=>{
    const dx=xb-xa,dz=zb-za,len=Math.hypot(dx,dz),mx=(xa+xb)/2,mz=(za+zb)/2
    if(Math.abs(dx)>Math.abs(dz))C(mx,y,mz,r,len,r,c,0,0,PI/2)
    else C(mx,y,mz,r,len,r,c,PI/2,0,0)
    const n=Math.max(1,Math.round(len/.52))
    for(let j=1;j<n;j++){
     const xx=xa+dx*j/n,zz=za+dz*j/n
     if(Math.abs(dx)>Math.abs(dz))C(xx,y,zz,r+.032,.075,r+.032,bamD,0,0,PI/2)
     else C(xx,y,zz,r+.032,.075,r+.032,bamD,PI/2,0,0)
    }
   }
   rail(x1,z1,x2,z1,.55,.07,bam[0]);rail(x1,z2,x2,z2,.55,.07,bam[1]);rail(x1,z1,x1,z2,.55,.07,bam[2]);rail(x2,z1,x2,z2,.55,.07,bam[3])
   rail(x1,z1,x2,z1,.86,.085,bam[2]);rail(x1,z2,x2,z2,.86,.085,bam[0]);rail(x1,z1,x1,z2,.86,.085,bam[1]);rail(x2,z1,x2,z2,.86,.085,bam[3])
  }
  // giraffe paddock (all rails stay inside its existing collision rectangle)
  bambooPen(2.16,5.84,-11.84,-10.16)
  // rainbow zebra paddock
  bambooPen(-15.34,-12.66,4.16,5.84)
 }
 // ---------- irregular garden fringe: clustered trees, palms and soft banks (outside walk bounds) ----------
 {
  const roundTree=(x,z,top,r,cols,tr=.24)=>{
   const cy=top-.75*r
   C(x,(cy-.07)/2,z,tr*2,cy+.07,tr*2,0x9a6a4e)
   L(x,cy,z,2.08*r,1.5*r,2.04*r,cols[0])
   L(x-.56*r,cy-.22*r,z+.16*r,1.52*r,1.22*r,1.48*r,cols[1])
  }
  const palmOut=(x,z,trunkTop,R,cols,off=0)=>{
   C(x,(trunkTop-.07)/2,z,.36,trunkTop+.07,.36,0xb17a54)
   for(let yy=.62;yy<trunkTop-.2;yy+=.86)C(x,yy,z,.41,.075,.41,0x97613f)
   const n=8
   for(let j=0;j<n;j++){
    const a=off+j*2*PI/n,len=R*(.86+.14*((j%3)/2)),lean=1.1+.1*((j+1)%3),wid=.39*R/1.6
    K(x+Math.cos(a)*Math.sin(lean)*len*.5,trunkTop+Math.cos(lean)*len*.5,z+Math.sin(a)*Math.sin(lean)*len*.5,wid*1.45,len,.2,cols[j%cols.length],0,-a,-lean)
   }
  }
  const bush=(x,z,w,h,d,c)=>L(x,h/2-.07,z,w,h,d,c)
  const greenA=[0x4f9c58,0x3c8b63,0x69b765,0x7bc46c],greenB=[0x5aa95c,0x448f65,0x75c16a,0x8acd72],greenC=[0x3f9563,0x4ca769,0x62b775,0x76c680]
  // north fringe: clusters left and right, low flowers in the open vista
  roundTree(-13.9,-14.5,5.15,1.08,greenA,.25)
  palmOut(-11.25,-15.25,4.5,1.65,[0x349669,0x46ab73,0x5ebd7e,0x2e8c65,0x79c86e],.35)
  fan(-9.95,-.07,-14.15,1.7,.58,.25,[0x58b76b,0x72c97a,0x4da769,0x8bd486],.6,6,.15)
  fan(4.12,-.07,-14.05,1.62,.56,.24,[0x6ec27a,0x86d087,0x4eaa6d],.64,6,.3)
  roundTree(3.95,-15.45,4.55,.94,greenB,.24)
  fan(7.55,-.07,-14.05,2.08,.62,.26,[0x6fc55c,0x8bd56b,0x59b965,0xa2dc76],.59,7,.2)
  fan(8.55,-.07,-14.35,2.15,.6,.26,[0x3aa27a,0x52b88a,0x6bc79a,0x2e936c],.56,7,.45)
  fan(9.45,-.07,-13.95,1.62,.55,.23,[0x82cd59,0x9edb68,0x68bd5a],.68,6,.1)
  roundTree(9.55,-16.1,4.75,.92,greenA,.22)
  palmOut(16.2,-15.3,4.45,1.62,[0x3c9d70,0x51b284,0x6bc394,0x35936a],.55)
  roundTree(20.55,-15.1,5.0,1.0,greenC,.24)
  palmOut(22.9,-11.55,4.6,1.68,[0x4aa36c,0x62b77d,0x7bc990,0x389667],.2)
  // east fringe: gaps between tree crowns let the skyline show through
  roundTree(23.25,-8.5,5.0,.98,greenB,.24)
  palmOut(23.45,-5.85,4.65,1.64,[0x349669,0x46ab73,0x5ebd7e,0x2e8c65],.6)
  bush(22.2,-3.55,1.25,1.05,1.4,0x59aa78)
  roundTree(23.35,-.65,4.35,.9,greenA,.22)
  palmOut(23.3,3.55,4.85,1.7,[0x42a278,0x5ab68d,0x74c99f,0x32946b],.1)
  roundTree(23.15,7.1,4.8,.95,greenB,.24)
  bush(22.15,8.8,1.15,1.2,1.5,0x4fa66e)
  roundTree(23.3,12.85,5.35,1.02,greenA,.25)
  // south fringe: big crowns stay well behind the play boundary so the camera stays clear
  roundTree(-19.85,16.35,4.95,1.0,greenC,.25)
  palmOut(-15.7,16.75,4.6,1.7,[0x3a9a6a,0x4eaf7e,0x66c194,0x2e8c62],.42)
  roundTree(-9.5,17.15,4.75,.94,greenA,.24)
  fan(-4.5,-.07,16.65,1.68,.56,.24,[0x6dc05b,0x88d06c,0x54b366,0x9ddc71],.6,6,.25)
  palmOut(1.95,16.55,4.8,1.68,[0x3f9d6c,0x54b47f,0x6fc593,0x33915f],.3)
  fan(7.55,-.07,16.85,1.85,.6,.25,[0x369d79,0x4eb38b,0x69c59f,0x2f8f68],.6,7,.18)
  roundTree(18.0,16.65,5.05,1.0,greenB,.25)
  palmOut(22.65,17.0,4.55,1.62,[0x47a876,0x62bb88,0x7dcb9d,0x389668],.5)
  // west fringe
  palmOut(-23.1,-8.35,4.55,1.65,[0x359869,0x49ae7c,0x64c08e,0x2e8b62],.25)
  roundTree(-23.25,-6.45,4.65,.92,greenA,.23)
  palmOut(-23.25,3.35,4.5,1.62,[0x3d9d6b,0x55b37e,0x70c797,0x2f8f63],.5)
  roundTree(-23.05,8.65,5.05,.98,greenB,.24)
  palmOut(-22.75,13.25,4.65,1.65,[0x349669,0x46ab73,0x5ebd7e,0x79c86e],.15)
  // low scalloped shrub banks along the edges (all below eye height)
  const banks=[
   [-17.1,-13.05,1.35,.98,1.05,0x5aa86b],[-15.9,-13.2,1.05,.82,.92,0x77c17a],[-8.6,-13.25,1.1,.78,.9,0x63b578],[-6.5,-13.1,1.3,.9,1.0,0x4da36b],[-4.1,-13.3,1.05,.72,.86,0x77c17a],[-1.65,-13.15,1.3,.92,1.0,0x5caf72],[.85,-13.3,1.05,.74,.86,0x69b978],[6.15,-13.05,1.25,.88,1.0,0x4fa36e],[11.4,-13.06,1.3,1.02,.98,0x5cb071],[13.05,-13.2,1.05,.82,.88,0x77c17a],[14.7,-13.1,1.12,.9,.92,0x4fa36e],[18.45,-12.95,1.1,.8,.82,0x6cbb79],
   [22.05,-9.9,1.05,.9,1.5,0x5aa86b],[22.05,-7.15,1.02,.8,1.35,0x77c17a],[22.1,-4.45,1.0,.86,1.1,0x4fa36e],[21.95,-2.45,1.05,.82,1.05,0x5caf72],[22.05,.45,1.05,.86,1.35,0x63b578],[22.15,5.55,1.1,.96,1.25,0x4fa36e],[22.1,9.35,1.02,.82,1.2,0x5aa86b],[22.2,11.25,1.05,.88,1.1,0x77c17a],
   [22.35,13.35,1.25,.86,1.05,0x5caf72],[20.5,13.55,1.1,.8,.9,0x4fa36e],[16.4,13.45,1.3,.94,1.0,0x6cbb79],[14.55,13.8,.98,.76,.8,0x77c17a],[-.95,13.35,1.35,.96,1.02,0x5aa86b],[-2.35,13.85,1.05,.82,.85,0x77c17a],[-8.3,13.45,1.25,.9,.95,0x4fa36e],[-9.55,13.85,1.05,.8,.85,0x63b578],[-11.6,13.3,1.15,.86,.92,0x6cbb79],[-13.35,13.55,1.0,.8,.85,0x77c17a],[-16.2,13.35,1.2,.88,.95,0x4fa36e],[-17.75,13.45,1.05,.84,.88,0x5caf72],
   [-22.15,1.55,.95,.72,1.05,0x63b578],[-22.05,4.75,1.0,.82,1.1,0x5aa86b],[-22.1,6.35,1.0,.88,1.15,0x4fa36e],[-22.05,9.15,1.05,.92,1.25,0x5caf72],[-21.95,12.45,1.08,.82,1.05,0x77c17a]
  ]
  banks.forEach(([x,z,w,h,d,c],i)=>{if(i%3===1||i%4===2)return;bush(x,z,w,h,d,c)})
  // little flower speckles on the low banks
  const speckles=[[-8.6,.7,-13.25,0xffe06a],[-6.7,.76,-13.1,0xff89ae],[-4.1,.62,-13.3,0xfff1d6],[-1.65,.8,-13.15,0xffe06a],[.85,.62,-13.3,0xff9a76],[-17.1,.82,-13.05,0xff88b2],[-15.9,.7,-13.2,0xfff3df],[22.05,.74,-9.9,0xffe06a],[22.1,.7,-4.45,0xff9b7c],[22.15,.78,5.55,0xfff1d6],[16.4,.82,13.45,0xffe06a],[-2.35,.68,13.85,0xff9a76],[-8.3,.78,13.45,0xfff1d6],[-16.2,.76,13.35,0xff89ae],[-22.05,.8,9.15,0xffe06a]]
  for(const q of speckles)if(q[4])K(q[0],q[1],q[2],.26,.34,.26,q[4])
  // 楼前高低错落的一排树：挡住楼脚，让暖色楼身从树冠后露出；北面给大门和摩天轮留出视廊。
  {
   const angles=[-133,-117,-36,-20,-4,12,28,44,60,76,92,108,124,140,156,172,188,204,220,236,252]
   const sets=[greenA,greenB,greenC]
   angles.forEach((deg,i)=>{
    const a=deg*PI/180,R=27.15+.65*Math.sin(i*1.93),top=4.45+.95*Math.abs(Math.sin(i*2.41+.6)),r=.94+.26*Math.abs(Math.sin(i*1.37+.2)),cols=sets[i%3]
    roundTree(R*Math.cos(a),R*Math.sin(a),top,r,cols,.22+.05*(i%3))
    if(i%2===0){const a2=a+.055,R2=R+.35;L(R2*Math.cos(a2),top-.86,R2*Math.sin(a2),1.15,.95,.98,cols[2])}
   })
  }
 }
 // ---------- the city all around: medium near ring + taller, paler back ring ----------
 {
  const y0=-.07
  const nearCols=[0xf0b48c,0xf3cf86,0x9cc7dc,0xd9a6c4,0xf0b48c,0xf3cf86,0x9cc7dc]
  const farCols=[0x9cc7dc,0xd9a6c4,0xf3cf86,0xaed9ea,0xd7b3d9,0xf1c89e,0xb1d8e8,0xf0b48c]
  const crownNear=0x9eacb9,crownFar=0x8aa2be
  const mix=(a,b,t)=>[16,8,0].reduce((n,s)=>n|Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s,0)
  const litCols=[0xffe2a0,0xffe9ae,0xffdd98]
  const darkCols=[0x6f6ab0]
  function windows(x,z,w,d,base,h,seed,far,blend,faceX,faceZ){
   const gapY=far?2.36:2.24,colGap=far?2.08:2.30,ww=far?1.04:1.18,wh=far?1.30:1.50
   const zdir=faceZ,xdir=faceX
   const zf=z+zdir*(d/2+.035),xf=x+xdir*(w/2+.035),first=base+1.08
   const colsZ=Math.max(1,Math.floor((w-1.25)/colGap)+1),colsX=Math.max(1,Math.floor((d-1.25)/colGap)+1)
   const marginZ=colsZ>1?(w-1.15-(colsZ-1)*colGap)*.5+.575:w*.2,marginX=colsX>1?(d-1.15-(colsX-1)*colGap)*.5+.575:d*.2
   const dark=far?mix(0x6f6ab0,0x9fd9ff,blend):0x6f6ab0,light=far?mix(0xffe2a0,0x9fd9ff,blend*.6):0xffe2a0
   for(let r=0;r<Math.max(1,Math.floor((h-1.15)/gapY));r++){
    const py=first+r*gapY;if(py+wh*.5>base+h-.14)break
    for(let i=0;i<colsZ;i++){
     const px=x-w/2+marginZ+i*(colsZ>1?(w-2*marginZ)/(colsZ-1):0)
     const lit=((Math.floor(r/2)*7+Math.floor(i/2)*13+seed*(far?3:5))%7)<2||((r*11+i*17+seed)%29===0)
     glow(px,py,zf,ww,wh,.075,lit?light:dark)
    }
    for(let i=0;i<colsX;i++){
     const pz=z-d/2+marginX+i*(colsX>1?(d-2*marginX)/(colsX-1):0)
     const lit=((Math.floor(r/2)*11+Math.floor(i/2)*5+seed*3+4)%7)<2||((r*13+i*7+seed+2)%31===0)
     glow(xf,py,pz,.075,wh,ww,lit?light:dark)
    }
   }
  }
  function tower(x,z,w,d,h,c,seed,far,style){
   const blend=far?.28+(seed%5)*.07:0,bc=far?mix(c,0x9fd9ff,blend):c
   const crown=far?mix(bc,0xffffff,.18):mix(c,0xffffff,.27),wains=mix(bc,0x3a2c66,.26),trim=mix(bc,0xffffff,.33)
   const faceX=x>0?-1:1,faceZ=z>0?-1:1
   const doorC=mix(0x8e615b,0x9fd9ff,blend*.8),frameC=mix(0xfff1d9,0x9fd9ff,blend*.8),awA=far?mix([0xf3b7a4,0x92d2c5,0xf4d48c,0xb7a4df][seed%4],0x9fd9ff,blend):[0xf3b7a4,0x92d2c5,0xf4d48c,0xb7a4df][seed%4],awB=far?mix(0xfff3de,0x9fd9ff,blend):0xfff3de
   const door=(axis,dir,u,idx)=>{
    const dep=axis==='x'?.74:.82
    if(axis==='x'){
     const xx=x+dir*(w/2+.13);
     B(xx,y0+1.25,z+u,.10,2.10,1.06,frameC);B(xx+dir*.045,y0+1.20,z+u,.08,1.96,.86,doorC);B(xx+dir*.095,y0+1.15,z+u+.27*faceZ,.055,.24,.055,0xe8c879)
     B(xx+dir*.23,y0+2.42,z+u,.70,.10,1.36,idx%2?awB:awA,-.14,0,0);B(xx+dir*.45,y0+2.34,z+u,.08,.12,1.36,awA)
    }else{
     const zz=z+dir*(d/2+.13);
     B(x+u,y0+1.25,zz,1.06,2.10,.10,frameC);B(x+u,y0+1.20,zz+dir*.045,.86,1.96,.08,doorC);B(x+u+.27*faceX,y0+1.15,zz+dir*.095,.055,.24,.055,0xe8c879)
     B(x+u,y0+2.42,zz+dir*.23,1.36,.10,.70,idx%2?awB:awA,.14,0,0);B(x+u,y0+2.34,zz+dir*.45,1.36,.12,.08,awA)
    }
   }
   B(x,y0+.78,z,w+.20,1.56,d+.20,wains);B(x,y0+1.60,z,w+.30,.12,d+.30,trim)
   door('x',faceX,0,seed);door('z',faceZ,0,seed+1);if((seed+style)%3===0)door('z',faceZ,faceZ*-1.15,seed+2)
   if(style===1){
    const h1=h*.7,h2=h-h1,c1=far?mix(bc,0x9fd9ff,.06):bc
    B(x,y0+h1/2,z,w,h1,d,c1);windows(x,z,w,d,y0,h1,seed,far,blend,faceX,faceZ);windows(x,z,w,d,y0,h1,seed+9,far,blend,-faceX,-faceZ)
    B(x,y0+h1+.08,z,w+.32,.18,d+.32,crown)
    const w2=w*.62,d2=d*.65
    B(x,y0+h1+.17+(h2-.17)/2,z,w2,h2-.17,d2,c1);windows(x,z,w2,d2,y0+h1+.2,h2-.2,seed+4,far,blend,faceX,faceZ);windows(x,z,w2,d2,y0+h1+.2,h2-.2,seed+13,far,blend,-faceX,-faceZ)
    B(x,y0+h+.04,z,w2+.24,.16,d2+.24,crown);B(x,y0+h+.36,z,w2*.45,.48,d2*.5,c1)
   }else if(style===2){
    B(x,y0+h/2,z,w,h,d,bc);windows(x,z,w,d,y0,h,seed,far,blend,faceX,faceZ);windows(x,z,w,d,y0,h,seed+9,far,blend,-faceX,-faceZ)
    B(x,y0+h+.12,z,w+.22,.25,d+.22,crown);B(x,y0+h+.55,z,w*.44,.9,d*.46,bc);B(x,y0+h+1.12,z,w*.3,.25,d*.34,crown)
    C(x,y0+h+1.62,z,.14,1.05,.14,far?mix(0x8099b5,0x9fd9ff,.3):0x9aa6b4);B(x,y0+h+2.12,z,.2,.2,.2,far?0xffe78f:0xffd57a)
   }else{
    B(x,y0+h/2,z,w,h,d,bc);windows(x,z,w,d,y0,h,seed,far,blend,faceX,faceZ);windows(x,z,w,d,y0,h,seed+9,far,blend,-faceX,-faceZ)
    B(x,y0+h+.1,z,w+.24,.22,d+.24,crown);B(x,y0+h+.44,z,w*.52,.56,d*.56,bc)
    if(seed%3===0){B(x+w*.24,y0+h+.68,z-d*.16,.42,.72,.42,crown);B(x-w*.25,y0+h+.45,z+d*.12,.5,.18,.5,crown)}
   }
  }
  const nj=[-3,2,-1,3,-2,1,-3,2,0,3,-2,1,-1,2,-3,1,3,-2]
  const nr=[30.2,29.6,31.0,29.8,30.6,29.9,31.2,30.0,29.4,30.9,30.1,29.7,31.1,30.3,29.5,30.7,29.9,30.4]
  const nh=[11.2,13.8,10.1,15.2,12.4,14.0,10.6,15.8,11.6,13.2,9.8,14.6,12.0,15.0,10.9,13.6,11.9,14.2]
  for(let i=0;i<18;i++){
   if(i===14||i===15)continue // leave open air in front of the Ferris wheel
   const a=((4+i*20+nj[i])*PI/180),R=nr[i],w=6.4+((i*7)%5)*.45,d=5.9+((i*5+2)%4)*.5
   tower(R*Math.cos(a),R*Math.sin(a),w,d,nh[i],nearCols[(i*5+1)%nearCols.length],i*7+5,false,i%4===0?1:(i%5===2?2:0))
  }
  const fj=[2,-2,1,-1,2,0,-2,1,-1,2,0,-1,1,2,-2,0,1,-1,2,0]
  const fr=[36.6,38.9,37.4,39.6,36.9,38.2,39.9,37.1,39.2,36.8,38.6,40.0,37.6,39.4,36.7,38.3,39.7,37.3,38.8,39.5]
  const fh=[21,27.5,18.5,30,23,25.5,19.5,29,22,26,18.8,31,24,20.2,28,23.5,30.5,19.2,26.8,21.8]
  for(let i=0;i<20;i++){
   const a=((6+i*18+fj[i])*PI/180),R=fr[i],w=8.0+((i*5+1)%4)*.65,d=7.0+((i*3+1)%4)*.55
   tower(R*Math.cos(a),R*Math.sin(a),w,d,fh[i],farCols[(i*3+2)%farCols.length],i*13+11,true,i%3===0?1:(i%4===1?2:0))
  }
  // ---------- grand zoo entrance, in front of the towers and left of the wheel ----------
  {
   const gx=-3.5,gz=-23.4
   // paved forecourt from the gate toward the garden
   B(gx,-.035,gz+4.6,12.2,.07,9.5,0xf5d2a2)
   B(gx,-.005,gz+4.6,11.5,.03,8.8,0xffe0b1)
   for(let j=0;j<8;j++){const zz=gz+1.0+j*.96;C(gx,0,zz,2.4-j*.12,.014,1.09-j*.055,0xf3c794)}
   for(const s of [-1,1]){
    const px=gx+s*3.45
    C(px,.52,gz,2.26,1.18,2.26,0xe89b76)
    C(px,.65,gz,2.34,.16,2.34,0xffd26e)
    C(px,4.45,gz,1.86,7.08,1.86,0xffe2b0)
    C(px,6.98,gz,2.0,.3,2.0,0xffca63)
    C(px,8.06,gz,2.24,.36,2.24,0xffd26e)
    K(px,9.38,gz,2.68,2.2,2.68,0x3fb7a8)
    L(px,10.52,gz,.36,.36,.36,0xffd35f)
    C(px,10.74,gz,.075,.3,.075,0xffe59a)
   }
   // overhead gate board and gold edging
   B(gx,7.98,gz,9.5,1.92,1.02,0x905234)
   B(gx,9.02,gz+.02,9.72,.16,1.14,0xffcc5c)
   B(gx,6.94,gz+.02,9.72,.16,1.14,0xffcc5c)
   for(const s of [-1,1])B(gx+s*4.73,7.98,gz+.02,.2,2.22,1.12,0xffcc5c)
   // little ornamental sunburst on top
   L(gx,9.48,gz+.26,.92,.92,.45,0xffd166)
   L(gx,9.48,gz+.52,.56,.56,.3,0xff8f79)
   for(let j=0;j<8;j++){const a=j*PI/4;B(gx+Math.cos(a)*.46,9.48+Math.sin(a)*.46,gz+.68,.17,.17,.12,0xfff0b0,0,0,a+PI/4)}
   label('欢乐动物园',gx,7.98,gz+.521,5.9,1.1,0x905234,0xfff6dc,0)
   // closed wrought-iron gate under the board
   const barC=0x255e6b,brass=0xe8bb60
   for(let i=0;i<=11;i++){
    const bx=gx-2.28+i*.456
    C(bx,3.43,gz+.06,.105,6.78,.105,barC)
    K(bx,6.9,gz+.06,.19,.24,.19,brass)
   }
   for(const yy of [.62,2.05,4.3,6.25])B(gx,yy,gz+.06,5.08,.16,.16,yy===6.25?brass:barC)
   for(let i=0;i<5;i++){
    const bx=gx-1.824+i*.912
    O(bx,2.88,gz+.08,1.05,.16,0x3a7e86,0,0,0)
   }
   L(gx,4.32,gz+.21,.96,.96,.24,brass);L(gx,4.32,gz+.34,.62,.62,.15,0xff8d78)
  }
  // ---------- pastel Ferris wheel, between the gate and the skyline ----------
  {
   const wx=13.2,wz=-27.15,cy=9.4,Rc=6.2
   const rimCoral=0xff8c78,rimGold=0xffd56f,spokeC=0xfff3dd,steel=0x46aebe
   // supports behind the wheel
   const foot=4.25,legLen=Math.hypot(foot,cy)
   for(const s of [-1,1]){
    const ang=Math.atan2(cy,-s*foot)
    const mx=wx+s*foot/2,my=cy/2
    B(mx,my,wz-.42,legLen,.32,.3,steel,0,0,ang)
    B(wx+s*foot,.14,wz-.42,.95,.32,.8,steel)
   }
   B(wx,2.15,wz-.42,6.35,.2,.24,steel)
   for(const s of [-1,1])B(wx+s*1.9,1.15,wz-.42,4.15,.15,.18,steel,0,0,s*.56)
   // the big wheel: thick rounded ring, inner golden ring, spokes and hub
   O(wx,cy,wz,Rc*2,.82,rimCoral,0,0,0)
   O(wx,cy,wz,(Rc-0.72)*2,.48,rimGold,0,0,0)
   for(let j=0;j<8;j++){
    const a=j*PI/4+.1
    B(wx+Math.cos(a)*Rc*.49,cy+Math.sin(a)*Rc*.49,wz+.1,Rc*.93,.17,.16,spokeC,0,0,a)
   }
   for(let j=0;j<16;j++){
    const a=j*PI/8+.1
    B(wx+Math.cos(a)*Rc,cy+Math.sin(a)*Rc,wz+.43,.28,.28,.17,j%4===0?0xfff5c4:0xffe08a,0,0,a)
   }
   L(wx,cy,wz+.28,1.6,1.6,.8,rimGold);L(wx,cy,wz+.68,1.05,1.05,.5,0xfff3cd);L(wx,cy,wz+.95,.48,.48,.28,rimCoral)
   // gondolas hanging around the outer ring
   const gcols=[0xff6f88,0x4fd1c5,0xffd35c,0xa78bfa,0x5fb0f2,0xff9f68,0xff7ea8,0x62d3a5,0xffc24d,0x8aa4f5]
   for(let j=0;j<10;j++){
    const a=j*2*PI/10+.48,gx=wx+Math.cos(a)*(Rc+.68),gy=cy+Math.sin(a)*(Rc+.68)
    B(gx,gy-.08,wz+.18,.07,.52,.07,0xfff0d0)
    const bc=gcols[j]
    B(gx,gy-.55,wz+.18,.62,.16,.56,bc,0,0,0)
    B(gx,gy-.35,wz+.18,.6,.46,.54,bc)
    B(gx,gy-.1,wz+.18,.72,.12,.3,0xfff3d8)
    B(gx,gy+.01,wz+.18,.44,.12,.24,bc)
   }
  }
 }
 },
 item({label,B,L,C,O,face,cake,colors,D,W,Y,R,F},i,bad){
 L(0,.12,0,i===7?2:3,.34,i===7?1:1.97,i===1||i===4?0x59caeb:0x84c855)
 if(i===0||i===7){for(let a of [-1,1])B(a*.73,.77,0,.18,1.55,.22,brown)
 B(0,1.43,0,2.18,.87,.18,brown)
 for(const s of [-1,1])label(i===0?(bad?'猴 子':'游客合影'):(bad?'请喂我':'请勿喂食'),0,1.42,s*.115,2.16,.85,bad?R:brown,W,s===1?0:Math.PI)}
 if(i===1)for(let x of [-1,0,1]){
 L(x,.89,0,.97,1.47,.85,D);L(x,.74,.209,.82,.92,.62,W);face(x,1.4,0,.8,D);L(x,1.34,.38,.28,.14,.19,Y)
 if(bad)for(let a of [-1,1])B(x+.14*a,1,.54,.29,.24,.1,R,0,0,a*.49)}
 if(i===2){L(0,.95,0,1.77,1.74,1.4,Y);C(0,2.37,0,.69,2.97,.69,Y);face(0,4,0,1.46,Y)
 for(let a of [-1,1])C(a*.37,4.64,0,.17,.49,.16,brown)
 for(let j=0;j<8;j++){L(.18*Math.sin(j*3),1.41+j*.3,.29,.21,.23,.14,brown);if(bad)B(.56,3.32-j*.38,.64,.51,.39,.14,j%2?R:W)}
 if(bad)C(0,3.36,0,1.29,.56,1.31,R)}
 if(i===3){L(0,.85,0,2,1.19,1.2,Y);for(let a=0;a<15;a++)L(.76*Math.sin(a*.42),1.32+.68*Math.cos(a*.42),.3,.62,.59,.62,brown)
 face(0,1.31,.57,1.39,Y);L(0,1.12,1.2,.41,.24,.24,D)
 if(bad)for(let a=-4;a<=4;a++)L(a*.25,2.19-.057*a*a,.99,.66,.67,.66,0xff49a2)}
 if(i===4){face(-.62,1,0,1.93,rock);L(-.62,.77,.81,1.69,.69,.97,0xb094ae)
 if(bad)cake(1.02,.32,.46,1.18);else for(let a=-1;a<=1;a++)L(1.08,.5,a*.38,.81,.41,.68,leaf)}
 if(i===5){L(0,.93,0,2.38,1.01,1.08,W);face(.96,1.59,0,.94,W)
 for(let a=0;a<6;a++)O(-.93+.37*a,.93,0,.94,.76,bad?colors[a]:D,0,1.57)
 for(let a of [-1,1])for(let j of [-1,1])C(a*.76,.53,j*.27,.24,.85,.24,W)}
 if(i===6){L(0,.62,0,1.1,1.03,1,brown);for(let a of [-1,1])L(a*.634,1.46,0,.46,.5,.39,brown)
 face(0,1.39,0,1.44,brown);L(0,1.17,.51,.81,.49,.56,F)
 if(bad){B(0,1.13,.83,1.2,.73,.45,D);C(0,1.14,1.1,.62,.29,.62,0x72cef2,1.57);B(.31,1.59,.82,.38,.22,.21,W)}}
 }
}
}

const theme=place(),create=(cv,mobile)=>Market.create(cv,mobile,theme)
export {create};export const preview="./thumbs/zoo.webp"