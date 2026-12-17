function recipes({B,C,K,L,O,at,glow,shade,label,pi,W}){
 const mix=(a,b,t)=>[16,8,0].reduce((n,s)=>n|Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s,0)
 const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}      // 固定的随机数，每次一样
 const tone=(c,n)=>mix(c,rnd(n)>.5?0xffffff:0x4a3f7a,rnd(n+9)*.08)                     // 同一种家具深浅差一点

 // 楼：按朝向补齐 .9×1.2 米窗，深窗 0x6f6ab0、暖亮窗约三成成片；远楼融进天空。底层深墙裙加带雨棚的门脸。
 function tower(x,z,yaw,w,h,d,body,{far=0,sky=0xa9c8f2,lit=0xffe2a0,seed=1,sides=[0,1,2,3],base=0}={}){
  const c=mix(body,sky,far),deep=far<.2?0x6f6ab0:mix(0x6f6ab0,sky,Math.min(.86,far*1.1)),on=far<.2?0xffe2a0:mix(0xffe2a0,sky,far*.5)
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
    const s=facing[k],a=s*pi/2,nx=Math.sin(a),nz=Math.cos(a),along=s%2?d:w,out=(s%2?w:d)/2+.115,u=(k-(doorCount-1)/2)*Math.min(2.25,along*.30)
    const dx=Math.cos(a)*u,dz=-Math.sin(a)*u
    B(nx*out+dx,1.26,nz*out+dz,1.10,2.20,.10,frameC,0,a,0)
    B(nx*(out+.045)+dx,1.22,nz*(out+.045)+dz,.88,2.06,.08,doorC,0,a,0)
    B(nx*(out+.095)+dx+.29*Math.cos(a),1.17,nz*(out+.095)+dz-.29*Math.sin(a),.055,.24,.055,0xe8c879,0,a,0)
    for(let q=-1;q<=1;q++)B(nx*(out+.36)+dx+q*.38*Math.cos(a),2.48,nz*(out+.36)+dz-q*.38*Math.sin(a),q===0?.40:.38,.10,.84,q%2?awA:awB,.33,a,0)
    B(nx*(out+.73)+dx,2.305,nz*(out+.73)+dz,1.36,.14,.07,awA,0,a,0)
   }
   const drawSides=facing.slice(0,near?3:2)
   for(const s of drawSides){
    const along=s%2?d:w,a=s*pi/2,out=(s%2?w:d)/2+.085
    const colStep=near?1.72:1.98,colN=Math.max(2,Math.floor((along-1.2)/colStep)+1),gap=colN>1?(along-1.2)/(colN-1):0,rowStep=near?1.78:1.94
    let row=0
    for(let y=3.62;y+.60<=h-.32;y+=rowStep,row++){
     for(let i=0;i<colN;i++){
      const u=(i-(colN-1)/2)*gap,block=rnd(seed*7+s*11+Math.floor(row/2)*13+Math.floor(i/3)*5)>.665
      const light=block||rnd(seed+s*17+row*7+i*3)>.95
      glow(Math.sin(a)*out+Math.cos(a)*u,y,Math.cos(a)*out-Math.sin(a)*u,.90,1.20,.06,light?on:deep,0,a,0)
     }
    }
   }
  },base)
 }
 // 一面能看出去的墙：墙在窗那里断开，下面矮墙，上面过梁。沿 x 方向，len 总长，窗居中
 function windowWall(x,z,yaw,len,wall,frame,curtain,{win=3.2,sill=.95,top=3.5,high=5}={}){
  at(x,z,yaw,()=>{
   const side=(len-win)/2
   for(const s of [-1,1])B(s*(win+side)/2,high/2,0,side,high,.24,wall)
   B(0,sill/2,0,win,sill,.24,wall);B(0,(high+top)/2,0,win,high-top,.24,wall)
   const m=(sill+top)/2,t=top-sill
   for(const s of [-1,1])B(s*win/2,m,.06,.18,t+.18,.42,frame)                          // 窗框厚 0.42，凸出墙面
   B(0,top,.06,win+.18,.18,.42,frame);B(0,m,.02,.09,t,.16,frame);B(0,m+t*.18,.02,win,.08,.16,frame)
   B(0,sill,.2,win+.5,.13,.62,frame)                                                   // 窗台伸进屋里
   C(0,top+.3,.36,.09,win+1.5,.09,frame,0,0,pi/2)                                      // 窗帘杆
   for(const s of [-1,1])for(let j=0;j<5;j++)                                          // 五道褶，深浅交替
    C(s*(win/2+.5-j*.19),(top+.3+.45)/2,.36+(j%2)*.07,.25,top-.15,.2,j%2?curtain:mix(curtain,0x3a2c66,.16))
   for(const s of [-1,1])B(s*(win/2+.14),1.75,.44,1.04,.15,.28,mix(curtain,0xffffff,.45)) // 束带
  })
 }
 // 窗下的斜阳光，贴地两块平行的亮片
 function sun(x,z,yaw,c,w=1.35,l=3){at(x,z,yaw,()=>{for(const s of [-1,1])glow(s*w*.56+.5,.008,l*.56,w,.006,l,c,0,.22,0)})}
 // 墙裙：下半截深、腰线亮
 function wainscot(x,z,yaw,len,low,line){at(x,z,yaw,()=>{B(0,.6,0,len,1.2,.09,low);B(0,1.24,.03,len,.11,.16,line);B(0,.09,.03,len,.18,.15,mix(low,0x2a2350,.25));for(let i=-len/2+.8;i<len/2;i+=1.6)B(i,.66,.06,.07,.94,.05,mix(low,0xffffff,.16))})}

 // 弯路：点之间自动变圆滑，外圈深、里面浅
 function path(points,w,edge,fill){
  const P=(i)=>points[Math.max(0,Math.min(points.length-1,i))],at3=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
  for(const [y,k,c] of [[-.003,1,edge],[.001,.82,fill]])for(let i=0;i<points.length-1;i++){
   const n=Math.ceil(Math.hypot(P(i+1)[0]-P(i)[0],P(i+1)[1]-P(i)[1])/(w*.28))
   for(let j=0;j<n;j++)C(at3(P(i-1)[0],P(i)[0],P(i+1)[0],P(i+2)[0],j/n),y,at3(P(i-1)[1],P(i)[1],P(i+1)[1],P(i+2)[1],j/n),w*k,.02,w*k,c)
  }
 }

 // 椅子：粗腿、坐垫、弯一点的靠背。朝 +z 坐
 function chair(x,z,yaw,wood,pad){at(x,z,yaw,()=>{
  for(const a of [-1,1])for(const b of [-1,1])B(a*.2,.22,b*.19,.09,.44,.09,wood)
  B(0,.46,0,.54,.09,.52,wood);B(0,.53,.01,.47,.08,.45,pad)
  for(const a of [-1,1])B(a*.21,.8,-.24,.08,.66,.08,wood,-.1)
  for(const y of [.82,1.04])B(0,y,-.27,.5,.15,.07,y>1?pad:wood,-.1)
  shade(0,0,.85,.82)
 })}
 // 圆桌带桌布：布往下张开一点，底边一圈褶
 function roundTable(x,z,r,cloth,trim,seats,wood,pad){
  at(x,z,0,()=>{
   C(0,.43,0,r*1.86,.82,r*1.86,cloth)
   for(let i=0;i<18;i++){const a=i*pi/9;C(Math.cos(a)*r*.94,.41,Math.sin(a)*r*.94,r*.3,.8,r*.3,i%2?cloth:mix(cloth,0x3a2c66,.1))}
   C(0,.87,0,r*2.06,.07,r*2.06,trim);C(0,.9,0,r*1.82,.05,r*1.82,mix(trim,0xffffff,.5))
   for(let i=0;i<seats;i++){const a=i*2*pi/seats+.3,u=Math.sin(a)*r*.62,v=Math.cos(a)*r*.62
    C(u,.94,v,.4,.03,.4,W);C(u,.96,v,.27,.03,.27,0xf1dcc0);L(u,1,v,.2,.12,.17,[0xc9502f,0x78a83e,0xf2b54a][i%3])
    C(u*.55+.16,1.02,v*.55,.045,.2,.045,W);K(u*.55+.16,1.15,v*.55,.15,.15,.15,0xb3243f,pi)}
   C(0,1.0,0,.14,.2,.14,0xd8a441);L(0,1.17,0,.22,.2,.22,0xfff0b4)
   shade(0,0,r*3,r*3)
  })
  for(let i=0;i<seats;i++){const a=i*2*pi/seats+.3;chair(x+Math.sin(a)*(r+.46),z+Math.cos(a)*(r+.46),a+pi+(rnd(x+i)-.5)*.35,wood,pad)}
 }
 // 书柜：书成堆、有歪的、有空格。h 1.1 齐腰，2.3 挡人
 function bookcase(x,z,yaw,w,h,wood,cs){at(x,z,yaw,()=>{
  const d=.62,n=Math.round(h/.52)
  for(const s of [-1,1])B(s*(w/2-.05),h/2,0,.1,h,d,wood)
  B(0,h/2,0,.07*0+w-.1,h-.1,.06,mix(wood,0x3a2c66,.22));B(0,h+.02,0,w+.14,.12,d+.12,mix(wood,0xffffff,.16));B(0,.08,0,w+.06,.16,d+.06,mix(wood,0x3a2c66,.2))
  for(let i=0;i<n;i++){const y=.14+i*(h-.16)/n;B(0,y,0,w-.12,.06,d-.04,wood)
   for(const face of [-1,1])for(let u=-w/2+.2,k=0;u<w/2-.2;k++){const q=rnd(x*3+i*17+k*5+face),t=.1+q*.07;if(q<.13){u+=.28;continue}
    B(u,y+.03+(.27+q*.1)/2,face*.17,t,.27+q*.1,.23,cs[Math.floor(q*97)%cs.length],0,0,q>.9?.2:0);u+=t+.02}}
  shade(0,0,w*1.25,d*2.1)
 })}
 // 弯树篱：圆心、半径、起止角度。顶上一排球，花点在外面。按返回的点写碰撞
 function hedge(cx,cz,r,a0,a1,h,c,flower){const out=[],n=Math.max(2,Math.round(Math.abs(a1-a0)*r/.72))
  for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,g=tone(c,i+r)
   B(x,h*.43,z,.9,h*.86,.78,g,0,-a+pi/2,0);L(x,h*.86,z,1.02,.62,.96,mix(g,0xe9ff9c,.2))
   if(flower&&i%2)for(let j=0;j<3;j++)L(x+Math.cos(a)*(.43)*(j%2?1:-1),h*(.35+j*.23),z+Math.sin(a)*.43*(j%2?1:-1),.26,.24,.26,j===1?W:flower)
   out.push([x,z,.95,.95,h])}
  return out}
 // 花坛小岛：石边、土、石头、大叶。高过人头，用来挡视线
 function island(x,z,w,d,{stone=0xb9b4c4,leaf=[0x2f8f4e,0x4fae4c,0x8cc63f],flower=0xff6f91,h=2.4}={}){at(x,z,0,()=>{
  const n=Math.round((w+d)*1.5)
  for(let i=0;i<n;i++){const a=i*2*pi/n;B(Math.cos(a)*w/2,.17,Math.sin(a)*d/2,.62+rnd(i)*.2,.34+rnd(i+3)*.1,.44,tone(stone,i),0,-a+pi/2,0)}
  C(0,.15,0,w*.95,.26,d*.95,0x7a5138)
  L(-w*.18,.6,d*.1,w*.34,1.3,d*.42,stone);L(-w*.02,.45,-d*.17,w*.26,.9,d*.35,mix(stone,0xffffff,.2))
  for(let p=0;p<3;p++){const px=(p-1)*w*.27,pz=(p%2?-.16:.14)*d,H=h*(p===1?1:.72)
   for(let j=0;j<8;j++){const a=j*2.4+p,lean=.28+j%3*.23,l=H*(.95-j%3*.13);K(px+Math.cos(a)*Math.sin(lean)*l*.5,.2+Math.cos(lean)*l*.5,pz+Math.sin(a)*Math.sin(lean)*l*.5,.46,l,.13,leaf[j%3],0,-a,-lean)}}
  for(let i=0;i<9;i++){const a=i*2.4;L(Math.cos(a)*w*.37,.48+rnd(i)*.22,Math.sin(a)*d*.37,.28,.25,.28,i%3?flower:W)}
  shade(0,0,w*1.3,d*1.35)
 })}
 // 屏风加盆景：三折，木格透一点，人藏在后面只露一点
 function screen(x,z,yaw,wood,paper){at(x,z,yaw,()=>{for(const i of [-1,0,1]){const r=(i%2?1:-1)*.24
   B(i*1.02,1.12,0,.98,1.9,.05,paper,0,r,0)
   for(const s of [-.5,-.17,.17,.5])B(i*1.02+Math.cos(r)*s*.96,1.12,-Math.sin(r)*s*.96,Math.abs(s)===.5?.1:.045,2.1,.1,wood,0,r,0)
   for(const y of [.12,.75,1.45,2.14])B(i*1.02,y,0,1,.08,.1,wood,0,r,0)}
  shade(0,0,3.8,1.3)})}
 // 霓虹招牌：亮边框加字，挂楼上
 function neon(text,x,y,z,yaw,w,h,bg,c){label(text,x,y,z,w,h,bg,c,yaw);at(x,z,yaw,()=>{for(const s of [-1,1]){glow(0,s*h*.56,-.04,w*1.06,.13,.1,c);glow(s*w*.53,0,-.04,.13,h*1.12,.1,c)}},y)}
 // 灯塔，红白相间，高 h
 function lighthouse(x,z,h){at(x,z,0,()=>{for(let i=0;i<7;i++)C(0,h*(i+.5)/9,0,3.1-i*.22,h/9+.02,3.1-i*.22,i%2?W:0xe94b4b)
   C(0,h*.79,0,2.5,.22,2.5,0x3d4660);for(let i=0;i<10;i++)C(Math.cos(i*pi/5)*1.14,h*.82,Math.sin(i*pi/5)*1.14,.08,.6,.08,W)
   C(0,h*.86,0,1.2,h*.12,1.2,0x3d4660);glow(0,h*.86,0,.98,h*.09,.98,0xffe68a);K(0,h*.965,0,1.9,h*.09,1.9,0xe94b4b);C(0,.3,0,4.2,.6,4.2,0xb9b4c4)})}
 // 小教堂，正面朝 +z
 function chapel(x,z,s,wall,roof){at(x,z,0,()=>{B(0,2*s,-2.5*s,5*s,4*s,7*s,wall)
   for(const a of [-1,1])B(a*1.45*s,4.75*s,-2.5*s,3.75*s,.3*s,7.5*s,roof,0,0,-a*.62)
   B(0,4.1*s,1.3*s,2.1*s,8.2*s,2.1*s,mix(wall,0xffffff,.35));K(0,10*s,1.3*s,3*s,3.7*s,3*s,roof);glow(0,12.25*s,1.3*s,.14*s,.95*s,.14*s,0xffd66b);glow(0,12.35*s,1.3*s,.58*s,.14*s,.14*s,0xffd66b)
   B(0,1.1*s,2.4*s,1.15*s,2.2*s,.12*s,0x8a5a44);C(0,2.2*s,2.4*s,1.15*s,.12*s,1.15*s,0x8a5a44,pi/2);glow(0,6.3*s,2.38*s,.85*s,1.25*s,.06,0xffdf94)})}
 // 阳伞加两张躺椅，一组。伞面八瓣两色
 function umbrella(x,z,yaw,c1,c2){at(x,z,yaw,()=>{C(0,1.25,0,.1,2.5,.1,0xe8c08a)
   for(let i=0;i<8;i++){const a=i*pi/4;K(Math.cos(a)*.62,2.36,Math.sin(a)*.62,1.25,.5,1.05,i%2?c1:c2,0,-a,-.16)}
   C(0,2.54,0,.3,.14,.3,c1)
   for(const s of [-1,1]){B(s*.95,.34,.2,.74,.11,1.5,0xe0a35c);B(s*.95,.42,.2,.64,.08,1.42,s>0?c1:W);B(s*.95,.66,-.78,.74,.11,.8,0xe0a35c,.72);B(s*.95,.73,-.75,.64,.08,.74,s>0?c1:W,.72)
    for(const t of [-.35,.75])for(const q of [-1,1])B(s*.95+q*.3,.15,t,.09,.3,.09,0xb87a42)}
   shade(0,0,3.2,3)})}
 return {mix,rnd,tone,tower,windowWall,sun,wainscot,path,chair,roundTable,bookcase,hedge,island,screen,neon,lighthouse,chapel,umbrella}
}
function place(){
 const sand=0xfbe3a4,sea=0x1f8fd0,TAU=Math.PI*2;
 const bar={x:2.5,z:10,w:2.9,d:5.4,rot:Math.PI/2},stage={x:15.1,z:4.8,w:4.8,d:3.4},sofa={x:-4.4,z:10},sandpile={x:7.5,z:3.65},rack={x:18.55,z:-1,w:4.1,d:.8},lighthouse={x:-11.4,z:-16.6,h:17};
 const huts=[{x:16.25,z:10.7,wall:0xffa18e,roof:0xe76a62,door:0x357f98},{x:18.7,z:10.7,wall:0x62d1c5,roof:0x2a95a1,door:0xe96a61},{x:19.55,z:7.9,wall:0xffcf68,roof:0xed9a3f,door:0x3a8393}];
 const umbrellaGroups=[[-15.4,-10.72,-.12,0],[-11.8,-10.72,.09,1],[-8.2,-10.72,-.16,2],[-4.6,-10.72,.12,0],[ -1.0,-10.72,-.08,1],[-13.7,-8.0,.15,2],[-10.1,-8.0,-.11,0],[-6.5,-8.0,.17,1],[-2.9,-8.0,-.14,2]];
 const umbrellaColors=[[0xe94b4b,0xfff6e6],[0x22b8c8,0xfff6e6],[0xf3c342,0xfff6e6]];
 const canopies=[{x:-13.4,z:1.6,w:2.8,d:2.2,a:0x31bfc4,b:0xfff4da,seed:1},{x:1.1,z:2.65,w:2.7,d:2.2,a:0xff806f,b:0xfff4da,seed:2}];
 const islands=[
  {x:-10,z:-5.3,w:4,d:2.2,h:2.6,flower:0xff6f91,seed:1},{x:-19.85,z:2.9,w:2.3,d:3.8,h:2.5,flower:0xff8d5c,seed:2},{x:-1.9,z:-4,w:4.4,d:2.2,h:2.6,flower:0xffd25c,seed:3},{x:8.5,z:-3.7,w:4.4,d:2.2,h:2.6,flower:0xff6f91,seed:4},
  {x:5.1,z:-.6,w:4.8,d:2.3,h:2.7,flower:0xff9b52,seed:5},{x:-4.3,z:6.3,w:3.6,d:2.6,h:2.5,flower:0xff76a8,seed:6},{x:-10.9,z:11.4,w:3.6,d:1.8,h:2.4,flower:0xffd25c,seed:7}
 ];
 const rockeries=[
  {x:-19.7,z:-10.7,w:3.2,d:2.6,seed:51,h:2.5,palms:[[.15,-.1,.76,9]]},{x:19.65,z:-11.15,w:2.7,d:2.5,seed:52,h:2.4,palms:[[.15,-.1,.8,10]]},
  {x:20.1,z:-5.5,w:1.8,d:2.6,seed:53,h:2.4,palms:[]},{x:-19.3,z:11.2,w:3,d:2.4,seed:54,h:2.35,palms:[[-.3,.05,.74,11]]}
 ];
 const lamps=[[-9.2,3.4],[-4.8,7.3]];
 const route=[[-20.4,0],[-19,-.3],[-16.8,-.45],[-14.2,-.8],[-11.7,-2],[-9.2,-1.5],[-7.2,-2],[-4,-1.5],[-2.2,.6],[-1.4,3.2],[-.9,5.15],[0,5.85],[2,6.55],[4,7.15],[6.6,7.55],[8.7,9],[10.8,9.7],[12.4,10.9],[13,11.8]];
 const sofaBeads=[];for(let i=0;i<12;i++){const a=(i+.5)*Math.PI/12;sofaBeads.push([sofa.x+1.85*Math.cos(a),sofa.z+1.85*Math.sin(a),.58,.58,.98]);}
 const sofaArms=[[sofa.x+2.05,sofa.z+.1,.44,.9,.98],[sofa.x-2.05,sofa.z+.1,.44,.9,.98]];
 const umbrellas=umbrellaGroups.map(([x,z,a,c])=>{const w=2.84,d=2.13,cs=Math.cos(Math.abs(a)),sn=Math.sin(Math.abs(a));return [x,z,w*cs+d*sn-.06,w*sn+d*cs-.06,.95]});
 return {
 id:2,key:'beach',name:'海滩',job:'救生员',trick:'大浪来了',outdoor:true,ground:sea,
 tasks:'沙埋大叔 换蛋黄酱 沙堡售出 排球换椰子 改禁泳牌 泳圈换甜甜圈 冰棍换胡萝卜 假鲨鱼鳍'.split(' '),
 palette:[0xfbe3a4,0xf8dc98,sea,0x1396cd],uniform:0xfd363e,helper:0xff8734,
 cloth:[0x12ada8,0xffbc2d,0xf46a62,0x647ff6,0xf685b8,0x3bbc64],
 areas:[[-6,4,3.6,2,1],[-14,-5,2,1.6,1.3],[4,4,3,2,1.46],[14,-5,3,1.8,1.2],[-6,-6,2,.8,1.55],[-14,5,3,2,1.1],[4,-5,3,1.7,1.39],[13,-10.91,6,3,1]],
 pad:[0,8,.95,.95,1.24],
 furniture:[
  [bar.x,bar.z,bar.d,bar.w,3.5],[stage.x,stage.z,stage.w,stage.d,.7],...huts.map(h=>[h.x,h.z,2.3,2.4,2.6]),[rack.x,rack.z,rack.w,rack.d,2.55],
  ...islands.map(g=>[g.x,g.z,g.w,g.d,g.h]),...canopies.map(c=>[c.x,c.z,c.w,c.d,2.6]),...rockeries.map(r=>[r.x,r.z,r.w,r.d,r.h]),
  ...umbrellas,...umbrellaGroups.map(g=>[g[0],g[1],.26,.26,2.52]),...lamps.map(p=>[p[0],p[1],.5,.5,2.62]),[sandpile.x,sandpile.z,2.3,1.8,.76],...sofaBeads,...sofaArms,[sofa.x,sofa.z+.12,1.45,1.45,.82]
 ],
 root:69.39,tempo:.386,octave:62,level:.12,notes:['024-42','1-314-','242-5-','6-54--','5-342-','201-20','123431','0-4-0-'],chords:[0,7,9,7,5,0,7,0],
 dress({B,L,C,O,R,W,Y,F},p){
  if(p.guard){C(0,1.56,0,1.13,.17,1,R);B(0,1.58,.51,.72,.08,.45,R);B(0,.78,.58,.39,.109,.062,W);B(0,.78,.58,.109,.39,.062,W);O(-.86,.78,.14,.72,.77,R,0)}
  else if(p.suit%3===0)O(0,.57,0,1.46,1.23,Y)
  else if(p.suit%3===1){C(0,1.58,0,1.58,.085,1.46,sand);C(0,1.72,0,.92,.27,.9,Y);C(0,1.68,0,.94,.082,.93,R)}
  else for(const s of [-1,1])L(s*.315,1.14,.456,.164,.088,.061,0xf34b3b)
 },
 cleaner({B,C,R}){B(.64,1.4,.39,.19,.54,.17,R);B(.64,.99,.39,.064,.39,.06,sand)},
 effect({L,W},left,t){for(let i=-21;i<=21;i++)for(let j=0;j<2;j++)L(i,.08+j*.59,12.5-left*4.34+.48*Math.sin(i*.79+t)+j,2,1.25-j*.51,3-j,j?W:sea)},

 backdrop({B,L,C,O,K,glass,add,shade,plant,label,pi,at,glow,dome,W}){
  // ----- beach bar -----
  at(bar.x,bar.z,bar.rot,()=>{
   const x=0,z=0;shade(x,z,4.3,6.9);
   for(let i=0;i<6;i++)B(x-1.08+i*.432,.18,z,.416,.06,5.2,i%2?0xe1a968:0xd09758);
   for(const s of [-1,1])for(const t of [-1,1]){const px=x+s*.96,pz=z+t*2.24;C(px,1.24,pz,.23,2.12,.23,0x7b4a31);C(px,.78,pz,.278,.09,.278,0xd9a356);C(px,1.78,pz,.278,.09,.278,0xd9a356)}
   B(x+.86,.74,z,.62,1.0,4.1,0xbe7d48);B(x+.86,1.285,z,.84,.12,4.3,0xffdca0);B(x+1.175,.28,z,.08,.22,4.15,0x815033);
   for(let i=0;i<13;i++)B(x+1.176,.74,z-1.92+i*.32,.052,.7,.255,i%2?0xf1c783:0xe4b26a);
   B(x-1.04,.79,z,.35,1.28,4.15,0x8f5636);B(x-1.04,1.48,z,.12,1.32,4.15,0xa8663d);B(x-.82,1.74,z,.42,.075,4.05,0xe3b06a);B(x-.82,2.07,z,.42,.075,4.05,0xe3b06a);
   const bottleCols=[0xff6d86,0x3bbfca,0xffca4c,0x75ca6b,0xff8a4c,0xf7ead3,0x9c7bd9];
   for(let r=0;r<2;r++){const sy=r?2.108:1.778;for(let j=0;j<9;j++){const zz=z-1.7+j*.425,c=bottleCols[(j+r*2)%bottleCols.length];C(x-.81,sy+.13,zz,.142,.25,.142,c);C(x-.81,sy+.295,zz,.068,.09,.068,0xfff5dc)}}
   const cx=x+.88,top=1.345;
   C(cx,top+.085,z-1.5,.24,.18,.24,0x37445c);C(cx,top+.37,z-1.5,.32,.42,.32,0xff7b9d);C(cx,top+.605,z-1.5,.35,.075,.35,0xfff2da);L(cx+.175,top+.38,z-1.5,.09,.25,.11,0xfff2da);
   C(cx,top+.23,z-.68,.31,.38,.31,0xffb24c);C(cx,top+.45,z-.68,.36,.075,.36,0xfff8e8);B(cx+.13,top+.15,z-.57,.09,.07,.18,0xffe5a1);
   for(let j=0;j<3;j++)C(cx,top+.08+j*.035,z+.12,.18,.15,.18,0xfff8e8);C(cx,top+.13,z+.38,.17,.17,.17,0xfff8e8);
   L(cx,top+.085,z+1.42,.54,.15,.4,0xfff0d5);L(cx-.14,top+.21,z+1.4,.24,.24,.24,0xff8c42);L(cx+.12,top+.2,z+1.47,.22,.21,.22,0xf5b83f);
   C(cx,top+.23,z+1.02,.17,.44,.17,0xffdc6a);B(cx+.02,top+.51,z+1.02,.035,.26,.035,0xff6a6a,0,0,.17);
   const sx=x+1.05;for(let i=0;i<11;i++){const fc=[0xff6868,0xffd15a,0x35c6c3,0xff80a8,0x6bcf7a,0xff9a4a][i%6];B(sx,2.02,z-1.9+i*.38,.035,.035,4.22,0x735038);K(sx,1.9,z-1.9+i*.38,.095,.32,.28,fc,0,0,Math.PI)}
   K(x,2.6,z,2.96,1.04,5.42,0xdca35c);K(x,2.98,z,1.8,.72,4.08,0xecc079);
   for(let i=0;i<18;i++){const a=i*TAU/18,px=x+1.385*Math.cos(a),pz=z+2.55*Math.sin(a);K(px,2.065,pz,.25,.28,.31,i%2?0xbd8146:0xedb66b,0,0,Math.PI)}
   C(x,3.31,z,.34,.16,.34,0xa96d3f);L(x,3.42,z,.26,.14,.26,0xffd67b);
  });

  const tint=(c,m)=>{let r=Math.max(0,Math.min(255,Math.round(((c>>16)&255)*m))),g=Math.max(0,Math.min(255,Math.round(((c>>8)&255)*m))),b=Math.max(0,Math.min(255,Math.round((c&255)*m)));return (r<<16)|(g<<8)|b};
  const rnd=n=>{const v=Math.sin(n*12.9898+78.233)*43758.5453;return v-Math.floor(v)};
  const q=recipes({B,C,K,L,O,at,glow,shade,label,pi,W});
  dome([[0,0xfff0d0],[.12,0xc8f0f5],[.45,0x6fcdf5],[1,0x2f93e0]]);
  // ----- offshore hero lighthouse on its own boulder reef -----
  {
   const x=lighthouse.x,z=lighthouse.z;q.lighthouse(x,z,lighthouse.h);
   C(x,-.025,z,7.8,.22,6.4,0x8ca2b6);
   const rocks=[[-2.15,.25,.55,1.45,.85,1.15],[-1.05,-.35,.5,1.15,.78,1.0],[.25,-.8,.46,1.3,.8,1.1],[1.55,-.2,.5,1.1,.72,1.0],[2.15,.85,.4,1.0,.8,1.15],[-.3,1.25,.55,1.65,.92,1.15],[-1.65,1.2,.38,1.05,.7,.95],[.75,1.9,.32,.85,.62,.8],[.35,2.75,.24,.9,.52,.72],[-.2,3.45,.16,1.05,.48,.64]];
   for(let i=0;i<rocks.length;i++){const r=rocks[i],c=[0x9eacb9,0x879caf,0xb1bcc7,0x768da4][i%4];L(x+r[0],r[1],z+r[2],r[3],r[4],r[5],c,.08*Math.sin(i),i*.7,.12*Math.cos(i));}
   for(let i=0;i<10;i++){const a=i*.63;L(x+Math.cos(a)*2.5,.2,z+Math.sin(a)*2.15,.72,.44,.58,i%2?0xa9b5c1:0x8197aa,0,a,0)}
  }
  // ----- layered warm sand, dunes, wet shoreline, footprints and organic bay water -----
  {
   const dunes=[[-15.8,7,3.6,.026,1.6,0xffedbb],[-11.2,4.8,4.4,.026,1.5,0xf0cf86],[-8.6,10.7,3,.025,1.3,0xffedbb],[.5,1.4,3.2,.025,1.4,0xf0cf86],[8.1,8.4,4.6,.028,1.7,0xffedbb],[14.6,1.8,3.2,.03,1.9,0xf0cf86],[16.2,-7.3,3.5,.026,1.6,0xffedbb],[-1.9,11.8,3.6,.026,1.3,0xf0cf86]];
   for(const d of dunes)L(d[0],-.006,d[1],d[2],d[3],d[4],d[5],0,d[0],0);
   for(let x=-20.5;x<=20.5;x+=.78){const z=-11.86+.2*Math.sin(x*.56)+.09*Math.sin(x*1.25);B(x,.001,z,.86,.012,.78,0xe0bd82,0,-Math.cos(x*.56)*.08,0)}
   for(let i=0;i<7;i++){const x=1.25+i*1.08,z=-11.68+.17*Math.sin(x*.56),a=pi/2+.12*Math.sin(i*1.9);for(const s of [-1,1])B(x+s*.12,.001,z+s*(i%2?.14:-.13),.13,.014,.28,0xcda66b,0,a+s*.1,0)}
   // main S boardwalk; q.path draws the darker border and pale wood surface
   q.path(route,2.2,0xc98f55,0xe3b277);
   const P0=i=>route[Math.max(0,Math.min(route.length-1,i))],cr=(a,b,c,d,t)=>{const t2=t*t,t3=t2*t;return [.5*(2*b[0]+(c[0]-a[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(3*b[0]-a[0]-3*c[0]+d[0])*t3),.5*(2*b[1]+(c[1]-a[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(3*b[1]-a[1]-3*c[1]+d[1])*t3)]};
   const pts=[];for(let k=0;k<route.length-1;k++){const a=P0(k-1),b=P0(k),c=P0(k+1),d=P0(k+2);for(let j=0;j<36;j++)pts.push(cr(a,b,c,d,j/36))}pts.push(route[route.length-1]);const dist=[0];for(let i=1;i<pts.length;i++)dist[i]=dist[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);const total=dist[dist.length-1];let bi=0;for(let s=.18,i=0;s<total;s+=.42,i++){while(bi<dist.length-2&&dist[bi+1]<s)bi++;const f=(s-dist[bi])/(dist[bi+1]-dist[bi]||1),px=pts[bi][0]+(pts[bi+1][0]-pts[bi][0])*f,pz=pts[bi][1]+(pts[bi+1][1]-pts[bi][1])*f,ang=Math.atan2(pts[bi+1][0]-pts[bi][0],pts[bi+1][1]-pts[bi][1]);B(px,-.0115,pz,2,.05,.36,q.tone(0xe3b277,i*3.7),0,ang,0)}
   // a continuous curling breaker along the curved shoreline
   for(let x=-20.7;x<=20.7;x+=.46){const z=-12.78+.2*Math.sin(x*.65)+.1*Math.sin(x*1.4+.5);L(x,-.008,z,.5,.1,.48,0xf8feff,0,x*.36,0)}
  }
  // ----- nine recipe umbrellas and loungers clustered on the north-west sand terrace -----
  for(const g of umbrellaGroups){const [c1,c2]=umbrellaColors[g[3]];q.umbrella(g[0],g[1],g[2],c1,c2)}
  // ----- three joined changing huts with pointed roofs and striped curtains -----
  for(const h of huts){
   const x=h.x,z=h.z,bz=z+.12,front=bz-.89;shade(x,z,3.5,3.5);
   B(x,.1,z-.01,2.22,.2,2.3,0xb67d51);B(x,.13,z-.96,1.46,.22,.34,0xe3b277);
   B(x,1.13,bz,2.0,1.82,1.78,h.wall);for(let j=0;j<4;j++)B(x,.58+j*.38,front-.008,1.97,.03,.035,tint(h.wall,.88));
   B(x,1.03,front-.032,.84,1.5,.06,0x375b72);
   for(let j=0;j<6;j++)B(x-.33+j*.132,1.03,front-.064,.122,1.45,.055,j%2?0xfff7e6:h.door);
   C(x,1.8,front-.085,.095,1.04,.085,0x95643f,0,0,pi/2);
   for(const s of [-1,1])B(x+s*.46,1.05,front-.065,.1,1.68,.055,0xfff8e8);B(x,1.82,front-.065,1.04,.095,.055,0xfff8e8);B(x,.26,front-.045,1.98,.12,.05,0xfff8e8);
   for(const s of [-1,1]){B(x+s*.77,1.45,front-.035,.31,.34,.055,0xfff8e8);B(x+s*.77,1.45,front-.067,.21,.24,.05,0xa9def0)}
   const ang=Math.atan2(.48,1.1);B(x-.55,2.34,bz-.02,1.25,.15,2.06,h.roof,0,0,ang);B(x+.55,2.34,bz-.02,1.25,.15,2.06,h.roof,0,0,-ang);B(x,2.6,bz,.16,.12,2.08,tint(h.roof,.84));
   for(const zz of [front,bz+.89])for(let j=0;j<6;j++)B(x,2.045+j*.09,zz,1.82-j*.31,.1,.12,tint(h.wall,1.04));
   B(x,2.08,front-.035,2.22,.1,.14,0xfff8e8);K(x,2.65,bz,.18,.14,.18,h.roof);
  }
  // ----- single rack: five slightly tilted 2.3 metre surfboards -----
  {
   const x=rack.x,z=rack.z,w=rack.w;shade(x,z,w+.8,1.8);B(x,.15,z,w-.12,.25,.56,0x985f3c);
   for(const s of [-1,1]){B(x+s*(w/2-.25),.64,z+.02,.16,1.12,.16,0x77472e);B(x+s*(w/2-.25),.09,z,.62,.16,.5,0x77472e)}
   B(x,.63,z+.14,w-.28,.13,.15,0x6f452d);B(x,1.06,z+.14,w-.28,.1,.13,0xa86c40);
   const cols=[0xff6f68,0x36b8df,0x4ac8a1,0xffcd5c,0x9a7bd8],acc=[0xfff5df,0xffe47f,0xfff5df,0x368fb7,0xfff5df];
   for(let i=0;i<5;i++){const px=x+(i-2)*.78,hs=2.3,cy=.27+hs/2,tilt=(i-2)*.025;L(px,cy,z-.05,.56,hs,.16,cols[i],0,0,tilt);L(px,cy+.02,z+.048,.17,hs*.9,.125,acc[i],0,0,tilt);B(px,cy-.16,z+.07,.36,.16,.035,acc[i])}
   B(x,.96,z+.19,w-.28,.045,.045,0xffe2a3);
  }
  // ----- seven stone-edged palm gardens with broad tropical leaves -----
  {
   const stones=[0xb9b4c4,0xc4b9b3,0xaab9c7,0xcbbfce],leaves=[0x1f8f5a,0x43b45a,0x9ad24a];
   for(const g of islands)q.island(g.x,g.z,g.w,g.d,{stone:stones[(g.seed-1)%stones.length],leaf:leaves,flower:g.flower,h:g.h});
  }
  // ----- timber platforms and boulder piles pushing in from the edges/corners -----
  {
   const drawLamp=(x,z)=>{shade(x,z,.95,.95);C(x,.1,z,.36,.2,.36,0x805034);C(x,1.06,z,.19,1.82,.19,0x9a603a);C(x,.37,z,.25,.08,.25,0xd09a5a);C(x,1.82,z,.25,.07,.25,0xd09a5a);B(x,1.91,z,.43,.08,.43,0x7d4d31);B(x,2.13,z,.3,.38,.3,0xffe091);B(x,2.13,z,.36,.32,.22,0xfff2b4);for(const s of [-1,1])for(const t of [-1,1])B(x+s*.17,2.13,z+t*.17,.055,.42,.055,0x6d452f);B(x,2.36,z,.44,.07,.44,0x7d4d31);K(x,2.49,z,.54,.22,.54,0x855233);L(x,2.61,z,.125,.125,.125,0xffca60)};
   const stoneCols=[0xaab8c6,0x91a5b8,0xc0c7d0,0x8096ad,0xb4bcc9];
   const rockPalm=(x,z,s,seed)=>{const dx=Math.sin(seed*2.1)*.085*s,dz=Math.cos(seed*1.3)*.065*s,tx=x+dx*6.2,ty=3.24*s,tz=z+dz*6.2;K(x+dx*3.1,ty*.5-.015,z+dz*3.1,.61*s,ty+.03,.61*s,seed%2?0xa96c3d:0x9e6339);for(let j=0;j<6;j++){const a=j*TAU/6+seed*.6,rx=1.2+(j%3)*.12,u=Math.sin(a),v=Math.cos(a);K(tx+u*.67*s,ty+.33*s,tz+v*.67*s,.78*s,1.59*s,.19*s,[0x1f8f5a,0x36a768,0x43b45a,0x8fcb48][(j+seed)%4],rx,a,0)}for(let j=0;j<3;j++){const a=j*TAU/3+seed*.6,u=Math.sin(a),v=Math.cos(a);K(tx+u*.32*s,ty+.55*s,tz+v*.32*s,.6*s,1.28*s,.18*s,j%2?0x43b45a:0x70c34a,.82,a,0)}K(tx,ty+.18*s,tz,.38*s,.37*s,.38*s,0x43b45a)};
   const tallLeaves=(rx,rz,s,greens,seed,gy=.14)=>{const baseLen=2.28*s;for(let j=0;j<5;j++){const a=j*TAU/5+seed*.73,tilt=.38+.16*(j%3),len=baseLen*(.88+.16*rnd(seed*19+j)),u=Math.sin(a),v=Math.cos(a);K(rx+u*len*.25,gy+.33+len*.4,rz+v*len*.25,.68*s,len,.27*s,greens[(j+seed)%greens.length],tilt,a,0)}for(let j=0;j<1;j++){const a=seed*.4,len=baseLen*.9,u=Math.sin(a),v=Math.cos(a);K(rx+u*len*.12,gy+.43+len*.4,rz+v*len*.12,.5*s,len,.23*s,greens[(j+2+seed)%greens.length],.22,a,0)}};
   const deckCols=[0xd8a36b,0xe1b17b,0xd0975f,0xca8d58];
   for(const g of rockeries){
    const {x,z,w,d,seed,h}=g;shade(x,z,w*1.24,d*1.46);
    B(x,.04,z,w,.08,d,0x8d5b3d);const alongX=w>=d,n=Math.max(3,Math.round((alongX?d:w)/.33)),step=((alongX?d:w)-.12)/n;for(let i=0;i<n;i++){if(alongX)B(x,.098,z-d/2+.06+(i+.5)*step,w-.08,.06,step-.02,deckCols[(i+seed)%deckCols.length]);else B(x-w/2+.06+(i+.5)*step,.098,z,step-.02,.06,d-.08,deckCols[(i+seed)%deckCols.length])}
    const gy=.14,rc=w*d>5.2?2:1;for(let i=0;i<rc;i++){const sx=i?1:-1,px=x+sx*w*.18,pz=z+(i?-.08:.14)*d,rx=Math.min(w*.22,.82),rz=Math.min(d*.27,.8),ry=.72+.18*rnd(seed+i);L(px,gy+.2+ry*.48,pz,rx,ry,rz,stoneCols[(seed+i)%stoneCols.length],.08*Math.sin(seed+i),i*1.7,.12*Math.cos(seed+i))}
    const ring=Math.round((w+d)*1.8);for(let i=0;i<ring;i++){const a=i*TAU/ring+seed*.37,qv=rnd(seed*31+i),sx=.34+.12*qv,sy=.3+.14*rnd(seed*17+i+1),px=x+(w/2-.24)*Math.cos(a),pz=z+(d/2-.24)*Math.sin(a);K(px,gy+.05+sy*.5,pz,sx,sy,sx*.96,stoneCols[(i+seed)%stoneCols.length],(qv-.5)*.18,a,(qv-.35)*.32)}
    const ts=w<2?0.86:0.94;tallLeaves(x+(rnd(seed*7)-.5)*w*.24,z+(rnd(seed*9)-.5)*d*.24,ts,[0x1f8f5a,0x43b45a,0x9ad24a],seed,gy);
    if(g.palms)for(const p of g.palms)rockPalm(x+p[0],z+p[1],p[2],p[3]);
    for(let i=0;i<4;i++){const a=i*1.75+.6,px=x+Math.cos(a)*w*.24,pz=z+Math.sin(a)*d*.24,by=gy+.65+.08*(i%2);K(px,by,pz,.34,.15,.34,i%2?0xff8a70:0xffd15a,0,0,0)}
   }
   for(const p of lamps)drawLamp(p[0],p[1]);
  }
  // ----- curtained shade cabanas / four-poster daybeds -----
  {
   const drawCanopy=(c,idx)=>{
    const {x,z,w,d,a,b,seed}=c;shade(x,z,w*1.32,d*1.38);
    B(x,.075,z,w-.24,.15,d-.24,0xb37a4a);B(x,.17,z,w-.52,.08,d-.52,0xfff0d0);
    const ix=w/2-.18,iz=d/2-.18;for(const sx of [-1,1])for(const sz of [-1,1]){const px=x+sx*ix,pz=z+sz*iz;B(px,1.42,pz,.125,2.52,.125,0x7d4d32);B(px,.24,pz,.18,.12,.18,0xf1c36d);B(px,2.39,pz,.16,.09,.16,0xf1c36d)}
    const n=8,sw=(w+.02)/n;for(let i=0;i<n;i++)B(x-w/2-.01+(i+.5)*sw,2.605,z,sw-.015,.105,d+.06,i%2?b:a);
    B(x,2.49,z,ix*2,.13,.09,0x93613e);B(x,2.49,z,.09,.13,iz*2,0x93613e);
    B(x,2.75,z,.25,.17,.25,a);K(x,2.92,z,.22,.24,.22,0xffd266);
    for(const sz of [-1,1])B(x,2.455,z+sz*(d/2+.015),w+.04,.19,.055,a);
    for(const sx of [-1,1])B(x+sx*(w/2+.015),2.455,z,.055,.19,d+.04,a);
    const backZ=z-d/2+.115,panels=6,pw=(ix*2-.22)/panels;for(let i=0;i<panels;i++){const px=x-ix+.21+(i+.5)*pw;B(px,1.33,backZ,.15,1.93,.075,i===1||i===4?a:b);B(px,2.34,backZ+.04,pw*.42,.11,.08,tint(i%2?a:b,.9))}
    for(const sx of [-1,1])for(const sz of [-1,1]){const px=x+sx*(ix-.13),pz=z+sz*(iz-.13),col=sx===sz?b:a;B(px-.048,1.32,pz-.035,.135,1.85,.14,col);B(px+.05,1.32,pz+.035,.125,1.8,.13,tint(col,1.08));B(px,1.07,pz,.29,.085,.29,0xffd06a);B(px,.43,pz,.25,.12,.25,b);B(px-sx*.02,2.34,pz,.23,.11,.23,tint(col,1.06))}
    B(x,.42,z,w-.86,.27,d-.9,idx%2?0xfff3dc:0xffe8c2);B(x,.66,z-d/2+.5,.3,1+.05*(idx%2),.3,a);B(x,.66,z+d/2-.5,.26,.92,.26,b);
    B(x+.48,.68,z+.1,.5,.24,.38,[0xff746c,0xffd166,0x56c4c7,0xff8fb3][idx%4]);B(x-.5,.67,z-.08,.44,.22,.36,[0x56c4c7,0xff8fb3,0xffd166,0xff746c][idx%4]);B(x-.08,.61,z+.22,w-.95,.08,.45,idx%2?a:b);
    for(const sz of [-1,1])for(let i=0;i<6;i++){const px=x-w/2+.3+i*(w-.6)/5;K(px,2.345,z+sz*(d/2-.035),.23,.25,.055,i%2?b:tint(a,1.1),0,0,Math.PI)}
   };
   canopies.forEach(drawCanopy);
  }

  // ----- city ground, curved promenade edges and bay water -----
  B(0,-.11,51.24,180,.128,77.52,0xd9c9b4);
  B(55.51,-.11,27,68.98,.128,126,0xd9c9b4);B(-55.51,-.11,27,68.98,.128,126,0xd9c9b4);
  // timber threshold strips outside the unchanged walkable boundary
  for(let i=0;i<43;i++)B(-63+i*3,-.013,12.78,2.92,.062,.48,i%2?0xd39a62:0xc58b55);
  for(let i=0;i<13;i++){const zz=-18.45+i*2.4;for(const s of [-1,1]){B(s*21.58,-.013,zz,.55,.062,2.32,i%2?0xd39a62:0xc58b55);B(s*22.12,-.012,zz,.5,.058,2.32,i%2?0xc58b55:0xd39a62)}}
  // pale checker pavers along the three promenade sides
  for(let r=0;r<2;r++)for(let i=0;i<36;i++)B(-61.25+i*3.5,-.006,13.97+r*2.2,3.42,.046,2.12,(i+r)%2?0xfde3b9:0xf1cda1);
  for(const s of [-1,1])for(let r=0;r<2;r++)for(let j=0;j<7;j++)B(s*(22.95+r*2.05),-.006,-13.0+j*4.05,1.98,.042,3.95,(j+r)%2?0xfbe0b6:0xefc99b);
  for(const d of [[-7,14.35,3.2],[16,14.3,2.7],[22.8,-4.0,2.9],[-22.8,7.0,2.8],[22.9,14.3,2.8],[-22.9,14.3,2.9]])C(d[0],-.022,d[1],d[2],.075,d[2],0xcf9860);
  for(const d of [[-7,14.35,2.47],[16,14.3,2.05],[22.8,-4.0,2.22],[-22.8,7.0,2.13],[22.9,14.3,2.14],[-22.9,14.3,2.22]])C(d[0],-.003,d[1],d[2],.07,d[2],0xe2ae74);

  // ----- three-layer bay gradient and far shore -----
  B(0,-.061,-26.5,64,.018,18,0x35c3dc);B(0,-.056,-15.25,42,.022,5.5,0x8fe6dc);
  B(0,-.11,-49,140,.13,12,0xcbd4c2);
  B(0,-.11,-48,140,.13,15,0xcbd4c2);
  // folded fishing boats and anchored sailboats out on the bay
  const boat=(x,z,s,hull,sail,accent,rot)=>{const ca=Math.cos(rot),sa=Math.sin(rot);L(x,0,z,2.55*s,.48*s,.9*s,hull,0,rot,0);B(x, .11*s,z,1.85*s,.11*s,.62*s,0xcdb18e,0,rot,0);C(x, .13*s+1.07*s,z,.055*s,2.05*s,.055*s,0x8d5a3c);K(x+.06*s,1.72*s,z,.94*s,1.48*s,.115*s,sail,0,rot,0);K(x+.46*s,1.38*s,z,.5*s,1.0*s,.14*s,accent,0,rot,0);};
  boat(-29,-24,1.0,0xfff6e7,0xff6e6a,0xffd166,-.25);boat(-13,-28,.86,0xfff6e7,0x33bfd6,0xfff2d8,.2);boat(8,-25,.92,0xfff6e7,0xffce55,0xff7a6a,.32);boat(30,-31,1.08,0xfff6e7,0x8d80dc,0xffd6ea,-.38);boat(-43,-37,1.0,0xfff6e7,0xff7ca8,0xfff0c9,.25);boat(42,-39,1.12,0xfff6e7,0x30c6bd,0xfff1d8,-.22);boat(1,-38,.9,0xfff6e7,0xff8e55,0xfff1d8,.1);
  for(const d of [[-20,-14.6,0xff6a68],[16.5,-15.0,0xffcc4a],[-5,-15.7,0xfff6e6],[22,-16.2,0x38bfc4],[-33,-17.5,0xff9a58]]){C(d[0],-.005,d[1],.34,.36,.34,d[2]);K(d[0],.22,d[1],.16,.18,.16,0xfff6dc)}

  // ----- pastel city blocks built with the shared tower recipe -----
  const bodies=[0xf0a88a,0xf4d58a,0x8fc7d6,0xe8b7c4],tSky=0xd3eef2,tLit=0xffdf9a;
  const towers=[
   [36.2,2,12,14,20,.16,0],[33.5,-16.5,11,10.6,13,.18,0],[32.5,24.5,12,11.6,11,.16,Math.PI],
   [-34,-1,11,12.8,19,.16,0],[-34,-19,12,10.7,12,.18,0],[-34,24.5,11,11.2,11,.16,Math.PI],
   [-9,25,13,11.6,11,.15,Math.PI],[6.5,25.5,14,13.2,11,.16,Math.PI],[-23,25.5,9,10.2,11,.17,Math.PI],[19.5,25.5,10,10.4,11,.15,Math.PI],
   [50,-4,14,28,14,.34,0],[53,16,13,23,13,.34,0],[52,-24,12,31,14,.36,0],[50,36,14,34,12,.34,0],[58,4,14,37,14,.36,0],
   [-52,-5,14,30,15,.34,0],[-51,16,12,25,13,.34,0],[-53,-25,13,34,14,.36,0],[-51,38,13,29,13,.34,0],[-58,5,14,38,14,.36,0],
   [-28,44,14,27,14,.36,Math.PI],[-10,46,13,37,14,.38,Math.PI],[8,45,13,31,14,.36,Math.PI],[27,46,15,38,14,.36,Math.PI],[38,45,14,36,13,.38,Math.PI],[-36,47,14,34,13,.38,Math.PI],
   [-18,56,15,44,13,.42,Math.PI],[18,55,16,42,13,.42,Math.PI],
   [-40,-43,12,24,11,.38,0],[-28,-46,10,31,11,.38,0],[-17,-45,9,22,10,.4,0],[-7,-48,11,35,12,.4,0],[5,-46,10,27,10,.38,0],[16,-48,12,38,12,.4,0],[28,-45,10,28,10,.38,0],[39,-44,12,33,11,.4,0]
  ];
  towers.forEach((t,i)=>{const side=(t[6]?t[0]>0:t[0]<0)?1:3;q.tower(t[0],t[1],t[6],t[2],t[3],t[4],bodies[i%4],{far:t[5],sky:tSky,lit:tLit,seed:i*3+5,sides:[0,side]})});
  // ----- palms on the promenade corners only, never in front of the gameplay camera -----
  const palmAt=(x,z,s,seed)=>{
   const lean=1+Math.sin(seed*1.7)*.45,dx=Math.sin(seed*2.1)*.075*s,dz=Math.cos(seed*1.3)*.055*s;
   for(let j=0;j<6;j++){const w=.5*s-j*.035*s;C(x+dx*j,-.015+j*.535*s,z+dz*j,w,.61*s,w,j%2?0xb47742:0xa4683b,0,0,-dx*.6)}
   const tx=x+dx*6.2,ty=3.22*s,tz=z+dz*6.2;
   for(let j=0;j<10;j++){const a=j*TAU/10+seed*.6,rx=1.22+(j%3)*.11,u=Math.sin(a),v=Math.cos(a);K(tx+u*.66*s,ty+.33*s,tz+v*.66*s,.68*s,1.5*s,.17*s,[0x2d9959,0x44b667,0x77c64a][j%3],rx,a,0)}
   for(let j=0;j<4;j++){const a=j*TAU/4+seed*.6,u=Math.sin(a),v=Math.cos(a);K(tx+u*.31*s,ty+.54*s,tz+v*.31*s,.54*s,1.22*s,.16*s,j%2?0x39aa61:0x67c45a,.82,a,0)}
   for(let j=0;j<2;j++)K(tx+Math.sin(j*2.7+seed)*.18*s,ty+.02*s,tz+Math.cos(j*2.7+seed)*.18*s,.29*s,.32*s,.29*s,seed===1?0x9d5a35:0x8d5031,Math.PI,0,0);
   K(tx,ty+.17*s,tz,.34*s,.34*s,.34*s,0x52b767);
  };
  const palmSpots=[[23.8,-9.3,.94,1],[23.9,-1.7,1.03,2],[23.75,5.8,.88,3],[-23.8,-9.1,1.0,4],[-23.85,-1.5,.9,5],[-23.75,5.9,1.02,6],[29,-27.3,.95,7],[-29,-27.3,1.0,8]];
  for(const p of palmSpots)palmAt(p[0],p[1],p[2],p[3]);
  // ----- foot-level beach vignettes beside the boardwalk: clustered, no collision, no route change --------------------
  {
   const shell=(x,z,s,yaw,c1=0xfff0dc,c2=0xffc8d3)=>{L(x,.034*s,z,.27*s,.075*s,.18*s,c1,0,yaw,0);L(x-.015*s,.064*s,z-.035*s,.16*s,.07*s,.105*s,c2,0,yaw+.25,0);L(x+.02*s,.083*s,z-.06*s,.085*s,.06*s,.065*s,tint(c1,1.03),0,yaw)}
   const star=(x,z,s,yaw,c=0xffa65c)=>{for(let j=0;j<5;j++){const a=yaw+j*TAU/5;L(x+Math.sin(a)*.105*s,.045*s,z+Math.cos(a)*.105*s,.095*s,.05*s,.255*s,c,0,a,0)}L(x,.052*s,z,.155*s,.06*s,.155*s,tint(c,1.12))}
   const bucket=(x,z,s,yaw,c=0x38b8c8)=>{C(x,.10*s,z,.20*s,.19*s,.19*s,c);C(x,.202*s,z,.24*s,.035*s,.23*s,tint(c,1.22));C(x,.035*s,z,.21*s,.035*s,.20*s,tint(c,.76));C(x,.225*s,z,.22*s,.032*s,.032*s,tint(c,.72),0,yaw,0);B(x+.025*s,.235*s,z,.09*s,.07*s,.12*s,0xfff3da,0,yaw,0)}
   const spade=(x,z,s,yaw,c=0xff706c)=>{B(x+.2*s,.06*s,z,.045*s,.035*s,.47*s,0xd79855,0,0,.16);L(x+.16*s,.066*s,z,.15*s,.048*s,.255*s,c,0,0,.18);C(x+.26*s,.12*s,z,.07*s,.12*s,.042*s,tint(c,1.2),0,0,.42)}
   const towel=(x,z,s,col,stripe,trim)=>{B(x,.028*s,z,.76*s,.026*s,1.28*s,col);B(x,.049*s,z,.70*s,.022*s,1.22*s,stripe);for(const q of [-.42,.42])B(x,.061*s,z+q*s,.70*s,.018*s,.14*s,trim);for(let j=0;j<6;j++)for(const e of [-1,1])B(x+(-.3+j*.12)*s,.034*s,z+e*.69*s,.045*s,.03*s,.085*s,stripe)}
   const ball=(x,z,s,yaw=0)=>{L(x,.167*s,z,.34*s,.34*s,.34*s,0xfff6e8);L(x,.167*s,z,.347*s,.347*s,.105*s,0x2fbcd2,0,yaw,0);L(x,.167*s,z,.352*s,.115*s,.352*s,0xff7e6f,0,yaw+.65,0);L(x,.167*s,z,.35*s,.085*s,.35*s,0xffd15c,0,yaw-.55,0);L(x,.208*s,z+.275*s,.13*s,.075*s,.05*s,0xff8a78,0,yaw)}
   const tuft=(x,z,s,seed,c=0x4f9f61)=>{const cols=[c,0x76c267,0x3f8d63,0x8bcf68];for(let j=0;j<7;j++){const a=j*TAU/7+seed*.7,h=(.18+.14*rnd(seed*9+j))*s,lean=.28+.28*rnd(seed*5+j*3),px=x+Math.sin(a)*.06*s,pz=z+Math.cos(a)*.06*s;K(px+Math.sin(a)*h*.14,.04+.45*h,pz+Math.cos(a)*h*.14,.06+.028*rnd(seed+j),h,.055,cols[j%4],0,-a,-lean)}}
   const prints=(x,z)=>{for(let j=0;j<4;j++){const px=x+j*.22,pz=z+(j%2?.11:-.11);L(px,.017,pz,.27,.024,.115,0xd8b074);for(let k=-2;k<=2;k++)L(px+.175+(k===0?.012:0),.018,pz+k*.024,.062,.022,.031,0xd8b074)}}
   at(-16.88,1.32,.28,()=>{towel(-.18,-.2,1,0xff8fa8,0xfff3df,0x2fbcd2);ball(.43,.05,1,.4);bucket(-.44,.5,1,.2,0xffb44d);spade(-.25,.55,.9,.1,0xff776e);shell(.42,.57,1,.5)})
   at(-15.05,-2.38,-.22,()=>{shell(-.34,.10,1,.2,0xfff0dc,0xf7b6c8);shell(-.02,.36,.82,-.3,0xffd7b8,0xfff3df);shell(.30,.08,1.05,.7,0xf2d4f0,0xf8dce8);star(.02,-.32,1.05,.3,0xff9f5a);tuft(.40,.42,.9,3)})
   at(-7.40,-.15,.35,()=>{bucket(-.24,.12,1.05,.4,0x36b9ce);spade(-.04,.25,1,.35,0xff716c);ball(.36,-.12,.95,.2);shell(.12,.52,.9,.2);tuft(-.48,-.30,.88,5)})
   at(-5.44,-3.68,.12,()=>{tuft(-.36,.12,.92,1);tuft(.30,.32,.82,4,0x5aa95f);star(.08,-.26,.9,.7,0xffb057);shell(-.17,-.42,.9,.2);shell(.48,-.10,.78,-.4)})
   at(-1.18,-1.10,-.15,()=>{shell(-.30,.12,1,.1);shell(.03,.32,.85,.5);star(.30,-.04,.95,.2,0xf58f8a);prints(-.30,-.28);tuft(.45,-.33,.8,2)})
   at(-19.66,-1.94,.2,()=>{towel(-.12,-.04,.82,0x62c5a3,0xfff3dc,0xffb95c);bucket(.38,.32,.9,.1,0xffa94f);spade(.44,.40,.8,.3,0x45b8c9);shell(.02,-.50,.85,.4)})
   at(9.02,7.05,-.32,()=>{towel(-.12,.05,1,0xffcc6f,0xfff5dc,0x53b8cf);ball(.47,-.15,1,.25);bucket(-.52,.30,.95,.5,0xff757c);spade(-.34,.34,.9,.45,0xffcc5c);prints(.15,-.46)})
   at(10.16,11.34,.32,()=>{star(.14,-.15,1,.4,0xffa257);shell(-.34,.08,1.04,.2,0xfff0dc,0xf8c4d0);shell(-.06,.32,.82,.7,0xffd9b6,0xfff5de);tuft(.40,.30,.88,2);bucket(.06,-.47,.78,.2,0x56bdd1);spade(.22,-.48,.75,.1,0xff8478)})
   at(-10.75,-.08,.08,()=>{star(.10,-.10,.86,.3,0xf79268);prints(-.38,.22);shell(.35,.10,.92,.5);shell(.12,.37,.72,-.2);tuft(-.12,-.40,.8,4)})
  }
 },
 item({B,L,C,K,O,desk,label,face,colors,Y,W,R,G,D},i,bad){
  if(!i){B(0,.087,0,3.6,.14,2,0xf76153);face(-1,.69,0,1.14,0xfd9e65);L(.44,.56,0,1.96,.98,1.36,sea)
   for(let s of [-1,1])L(-1+s*.21,.74,.485,.38,.26,.099,D)
   if(bad)for(let j=0;j<8;j++)L(-.31+j*.24,.48,0,1.05,1.48-j*.076,1.99,sand)
  }else if(i===1){desk(0,0,2,1.5,.6);C(0,1.11,0,.93,1,.92,bad?Y:W);C(0,1.71,0,.54,.27,.54,bad?R:sea);label(bad?'蛋黄酱':'防晒霜',0,1.13,.48,1.19,.56,bad?R:sea)}
  else if(i===2){B(0,.51,0,2.61,1,1.59,sand);for(let s of [-1,1])for(let j of [-1,1]){C(s,.72,j*.66,.75,1.41,.75,sand);K(s,1.63,j*.66,.88,.53,.88,sand)}if(bad){B(0,1.67,0,.14,1.73,.14,D);label('已售出',0,2.21,.14,2.39,.95,R)}}
  else if(i===3){B(0,.21,0,3,.42,1.74,0xd28942);for(let j of [-1,0,1]){L(j,.91,0,1,1,1,bad?0x844222:W);if(!bad)O(j,.91,0,.92,.82,sea,.84);else for(let s of [-1,1])L(j+.12*s,1.1,.43,.12,.12,.12,D)}}
  else if(i===4){B(0,.99,0,.16,2,.16,D);B(0,1.61,0,2,.99,.18,R);label(bad?'禁止穿衣':'禁止游泳',0,1.61,.1,2,.94,R)}
  else if(i===5){for(let j=0;j<3;j++)O(0,.23+.39*j,0,1.86,1.97,bad?0xc57335:colors[j]);if(bad){O(0,1.14,0,1.87,1.5,0xff76ad);for(let j=0;j<26;j++)B(.94*Math.cos(j),1.297,.94*Math.sin(j),.143,.067,.051,colors[j%6],0,j)}}
  else if(i===6){B(0,.53,0,3,1.05,1.69,sea);label('冰 棍',0,.56,.85,2,.61,sea);for(let j=-2;j<=2;j++){if(bad){K(j*.54,1.35,0,.445,.98,.46,0xff6d12,3.14);L(j*.54,1.97,0,.23,.5,.23,G)}else B(j*.54,1.31,0,.418,.78,.43,colors[j+2])}}
  else{L(0,.05,0,6,.24,3,sea);if(bad){K(0,.99,0,2.46,2.44,.48,0x495979,0,0,.39);O(0,.18,0,2.47,.68,W)}}
 }
 }
}
const theme=place(),create=(cv,mobile)=>Market.create(cv,mobile,theme),track=arrangement(theme,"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45GeO+GOMjmxaLDoJ9LPhvTNbl1DM1cmLc+kZLcvpHCyZApFAfcVuzEqZ+RmCYu0mtLySl88ZjY4wWiSR3U1ZjY3Idxo5mRook2ZRB+KCLhmlfVAAHQL7JkRkqDa2WIgGqOfAYbEtQ7KqR5iqUWpDrwRaQT0foJvDPt77V0OrLc5fP8oH0XLDNWVxiSVrs9ynrYah3JgalwGUaCDHEqJDKJwlFCB4GZhbBpq8I4cK1Ui5VbnVz9SbnwzU5I1X2Nf3j9nme3wtGPRf48LT1LIYszK0/2aNMsv8gcunkVYhtH/+2jE74NU1hcuThh2SqbBpUW8DTmvACbXUDgT89oVoOWqa+QIBhiYGAKElFMSDAOC5dgw61DvJAMPAUMB0Fu5Ek4lsgIuuQ3RvqCrMyxp1NWqZYdboNCKGrdyTyzsQVWC2InESnnEng4oBTJxSTuTOo1EBIoYTpJrjua/spUuV5NzKvuj0kprpc2eyXodmT4ZWsmhyxsMpf1mYSKIsrULDZmdBJVQzu9ydRrihEIzIVUVm2Q1uHyDoOeuGWRdyBGpNHWGbZqTYmgYkLSV09WNyUqolWh5mdXNzMxRqkxBTUU0LjCqqqqqu6QAADqdLqwAoYLA7WDGYA7dyRBTUhs1utQgKqTIyVWZOXeMq02gni0puElt1kxEkJI4REjUpbcNR8nEqS5pE49HnFmBRKXxyJhIlU+TZ9eu+dt9Uy0arZ8/fVHJGzTotVbLZ/zt/EGCpuf03pMUN750sKYGCn6G/Kx/+ld43+P/+2jE8INTlasqTeBpyuJE48nDDuBmxDnnTfk+8IKxN8a4VJbJrI3iXXA3ZNpU5ltskaeoYWvAWpw1GF6BYxbwOSeWFM5jjvOjK5Daxq8o185ISQHESo2f1ZZDUmvtDL/VgR6x1Y2qw1lnyoyy0mpQ1DAnQ1zWQy4aw2pNSayUmX2Wlw1hl9I1igoZeTBQSH5T/+GsNdf7DWkf+sRlQ/5/+RqscmpMFcSxrD/VqTX/NY5MFqvZWMiQ4qyimkxBTUU0LjCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+2jE6YMSmQkYTbDLSkg/X42TDhGqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=")
export {create,track};export const preview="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"