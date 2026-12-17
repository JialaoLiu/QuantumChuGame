// 间谍过家家 场景配方。把要用的函数抄进自己文件的 backdrop 里，参数随便改。
// 坐标：x 左右，y 高度，z 前后，单位米。B/C/K 的 y 是物体中心，不是底。人高约 1.7 米，肚子宽约 1.2 米。
// at(x,z,转角,()=>{...}) 里面用自己的小坐标搭一件家具，整件一起放、一起转。
// glow(...) 跟 B 一样，但不受灯光影响，用来做亮窗、灯泡、霓虹、阳光。
// dome([[0,色],[1,色]]) 画天空渐变，0 是地平线。相机最远只看到 70 米，楼放在离场地中心 60 米以内。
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
 const wood=0xda8544,mint=0x68c5a0,green=0x166253,blue=0x3456ca
 return {
 id:1,key:'classroom',name:'教室',job:'教导主任',trick:'下课铃',
 tasks:'试卷改满分 骨架穿校服 地球仪换瓜 鱼缸放鸭子 黑板画老师 拨到放学 放屁垫 粉笔换薯条'.split(' '),
 outdoor:true,ground:0xb7d4c3,palette:[0xe8b878,0xdfab69,0xfbe9cf,0x5fb08f],uniform:0x5a2554,helper:0x2367db,
 cloth:[blue,0xcb3a36,0x45ae94,0x6c6aa8,0xed9741,0x4992d1],
 areas:[[-6,4,3.6,1.75,1],[-14,-6,3,2,1.52],[5,4,2.9,1.65,1.3],[14,-5,3.5,1.65,1.59],[0,-11.96,8,.96,3.98],[-20.56,-7,.82,2.4,3,1.571],[-6,-5,2.1,2.05,1.15],[5,-5,3.4,1.55,1.15]],
 pad:[0,8,.95,.95,1.24],
 furniture:[
  // 两片课桌区：左前7张、右后7张，整片4–8度。碰撞箱按整片旋转后的外包矩形。
  [-14.0,7.2,8.75,4.50,1.44],[9.33,-9.91,8.76,4.52,1.44],
  // 中部偏西：2.3米双面高书柜转12度，接一座齐腰矮书柜，围出读书角。
  [-15.0,.45,4.64,1.78,2.40],[-12.62,1.24,.82,2.57,1.16],
  // 读书角圆地毯上的四个软垫，各自有矮碰撞箱。
  [-15.78,2.52,.72,.72,.36],[-14.28,2.42,.72,.72,.36],[-15.66,3.8,.72,.72,.36],[-14.32,3.76,.72,.72,.36],
  // 中部偏东：移动黑板加木边绿植岛，两个高件错开成组。
  [9.6,0,2.36,.95,2.38],[10.2,2.7,3.84,2.90,2.48],
  // 讲台区；墙边的书柜、储物柜、卫生角和鱼缸保持原来的细节，只做背景收边。
  [-8.8,-9.9,2.4,1.85,2.12],
  [-18.55,-11.72,2.85,1.25,3.92],[19.67,-11.45,2.6,1.95,3.84],[19.05,11.85,3.8,1.25,3.9],[-14.47,11.87,9.86,1.22,3.08],[-5.82,11.87,7.44,1.22,2.82],[20.35,2,1.36,9,2.83],[-20.05,11.55,1.26,1.26,3.58],
  // 成组的中型/高型书柜与陈列柜，尺寸、朝向、色彩错开。
  [-13.55,-9.45,3.2,1.2,2.56],[-1.5,-7.5,3.2,1.2,2.56],[3.3,.15,6.2,2.2,2.11],[-3.6,8.75,2.0,1.3,2.51],[17.5,8.6,2.0,1.3,2.54],[-.3,4.3,3.8,1.8,2.11],
  [-6.5,.46,3.0,1.7,2.45],[11.8,8.8,3.0,.82,2.56],[15.4,-1.1,3.8,1.4,2.56],
  // 最后补上的三组生活区：每组一个整体外包碰撞箱，组内小件紧贴；不移动任何既有家具。
  [15.65,5.46,3.6,1.3,2.24],[-6.35,-9.42,2.8,.95,1.72],[6.0,10.66,2.44,2.52,2.24]
 ],
 root:71.94,tempo:.427,octave:72,level:.055,notes:['0-224-','343210','2-4-5-','4--21-','32345-','4-2-0-','121-6-','0-----'],chords:[0,7,9,0,5,0,7,0],
 dress({B,L,C,O,D,R,W},p){
  if(p.guard){
   for(const a of [-1,1])O(a*.174,1.275,.513,.273,.102,D,0)
   B(0,1.3,.54,.12,.038,.037,D);B(0,.72,.585,.13,.41,.054,R)
   B(0,1.605,0,1.17,.09,.98,D);C(0,1.56,0,.78,.16,.7,D)
   B(.48,1.45,.34,.045,.34,.04,0xffc831)
  }else if(p.suit%3===0){B(0,.71,-.52,.87,.68,.33,0xf58431);B(0,.65,-.72,.63,.31,.07,0xffcf33)}
  else if(p.suit%3===1){for(let a of [-1,1])B(.09*a,.93,.547,.28,.15,.08,R,0,0,a*.4)}
  else B(0,.74,.57,.23,.19,.036,W)
 },
 cleaner({B,Y}){B(.67,.74,0,.19,.22,.67,Y)},
 switch({O,Y}){O(0,1.48,8,.76,.35,Y,0)},
 effect({O,Y},left,t){for(let i=0;i<3;i++)O(0,1.43,8,1+(t*4+i)%3,.64,Y,0)},
 backdrop(k){ classroomBackdrop(k) },
 item({B,L,C,O,glass,desk,label,face,duck,colors,W,Y,R,D,F},i,bad){
  if(i===0){
   desk(0,0,3.6,1.75)
   for(let x of [-1.1,0,1.1]){
    B(x,.94,0,.95,.18,1.22,W)
    label(bad?'100':'59',x,1.04,0,.91,.82,W,bad?R:D,0,-1.57)
    label(bad?'100':'59',x,.72,.888,.94,.52,W,bad?R:D)
   }
  }else if(i===1){
   const x=bad?.53:-.65
   B(.53,.34,0,1.18,.68,.85,wood);B(.53,.84,-.42,1.18,1.4,.14,wood)
   face(x,1.7,0,.92,W)
   for(let a of [-1,1]){
    L(x+a*.17,1.78,.42,.29,.32,.13,D)
    B(x+a*.48,1.02,0,.141,.64,.17,W,0,0,.42*a);B(x+a*.21,.355,bad?.36:0,.141,.69,.17,W)
   }
   if(bad){L(x,1,0,1.19,.88,.96,blue);B(x,1,.45,.117,.79,.072,W);B(x,1.16,.45,1,.158,.09,W)}
   else{B(x,1,0,.11,.94,.15,W);for(let j=0;j<4;j++)B(x,.79+j*.147,0,.75,.085,.25,W)}
  }else if(i===2){
   desk(0,0,2.9,1.6,.61)
   C(0,.69,0,.97,.16,.97,D);L(0,1.37,0,1.28,1.28,1.28,bad?0x48af38:0x23a7e8)
   if(bad)for(let j=0;j<5;j++)L(0,1.37,0,1.316,1.321,.18,0x146035,0,j*.628)
   else{O(0,1.37,0,1.29,.27,Y,0);for(let j=0;j<9;j++)L(.51*Math.sin(j*2),1.36+.22*Math.sin(j*3),.51*Math.cos(j*2),.4,.51,.36,0x91c94a)}
  }else if(i===3){
   B(0,.34,0,3.5,.68,1.65,mint);glass(0,1.25,0,3.5,1.2,1.65,0x2cdbff)
   for(let h of [.69,1.81])B(0,h,0,3.5,.081,1.65,D)
   if(bad)duck(0,1,0,1.32)
   else for(let j of [-1,0,1]){L(j,1.26+j*.22,0,.63,.38,.27,0xff7713);L(j+.28,1.26+j*.22,0,.29,.43,.14,Y)}
  }else if(i===4){
   B(0,2.26,0,8,3.38,.66,wood);B(0,2.26,.34,7.77,3.19,.1,green)
   if(!bad)label('1 + 1 = ？',0,2.29,.41,6,1.6,green)
   else{face(0,2.25,.39,2.89);L(0,3.21,.88,2.83,.71,1.83,D);for(let s of [-1,1])O(.54*s,2.41,1.79,.78,.31,D,0);B(0,1.86,1.72,.79,.18,.14,D)}
  }else if(i===5){
   B(0,1.25,0,2.24,2.5,.55,wood)
   C(0,2.27,.12,2.18,.61,2.18,bad?R:blue,1.57);C(0,2.27,.45,1.93,.1,1.93,W,1.57)
   B(0,2.69,.51,.105,.83,.071,D);B(bad?.18:-.32,bad?1.94:2.27,.54,.12,.74,.05,R,0,0,bad?.52:1.57)
   label(bad?'放学了':'上课中',0,.76,.33,2.06,.79,bad?R:green)
  }else if(i===6){
   B(0,.4,0,2.1,.8,1.84,wood);B(0,1.19,-.79,2.1,1.9,.21,wood)
   if(bad){L(0,.96,0,1.69,.4,1.49,0xff538c);B(0,1,.78,.29,.12,.48,0xff5989);label('噗',0,1.45,-.65,.81,.68,R)}
  }else{
   desk(0,0,3.4,1.55)
   for(let x of [-1,0,1]){
    B(x,1.1,0,.91,.51,.7,bad?R:blue);label(bad?'薯条':'粉笔',x,1.11,.365,.79,.37,bad?R:blue)
    for(let j=-2;j<3;j++)B(x+j*.146,bad?1.61:1.42,0,.114,bad?.77+j*.06:.36,.135,bad?Y:W,0,0,-j*.097)
   }
  }
 }
 }
}
// 从教室向外看是一座夹着小学操场的城市；教室自身无顶棚，方便俯看全场。
const CB={wall:0xffebc9,wallLight:0xfff5df,cream:0xfff0d2,mint:0x68c5a0,mintDeep:0x3fa994,mintLight:0x9fe3cf,wood:0xda8544,woodLight:0xe9a860,woodPale:0xf4c483,woodDark:0x995937,green:0x166253,blue:0x3456ca,slate:0x6d88a6,brass:0xffcc55,books:[0xef6a69,0xf7b84b,0x57b7e8,0x8ccf63,0xa889e0,0xf28bb8,0x4cc5b5,0xf18b4b]}
function classroomBackdrop(k){
 const q=recipes(k);
 // S 形主路：西绿门到南绿门，穿两片课桌与中部高件之间。
 q.path([[-20.8,0],[-18.4,.25],[-16.2,1.85],[-13.7,3.3],[-11.4,4.6],[-9.4,4.9],[-7.1,4.15],[-4.5,3.5],[-1.8,3.9],[.2,5.55],[.4,7.05],[2.1,8.85],[4.8,10.0],[7.9,9.4],[9.8,8.1],[10.9,9.5],[12.8,11.4],[13,12.25]],2.02,0xc98f55,0xf2cd94);
 cbShell(k); cbSunbeams(k);
 cbCity(k); cbPodium(k); cbMobileBoards(k);
 cbCornerBookcase(k); cbStorageWalls(k); cbEastLockers(k); cbAquarium(k); cbHygiene(k);
 cbTwinDesks(k,q); cbReadingNook(k,q); cbGardenScreen(k,q); cbAddedCabinets(k,q); cbLastZones(k); cbCabinetTops(k);
}

// 室内暖色格砖保持原画风；三层圆地毯在阅读角，纯地面装饰，不挡路。
function cbFloor(){}
function cbRug({C}){
 const x=-15.5,z=9.95;
 C(x,.011,z,2.34,.014,2.34,0xffcf7a);
 C(x,.018,z,2.04,.012,2.04,0xfff0d2);
 C(x,.024,z,1.72,.012,1.72,0x59c4ad);
 C(x,.031,z,.64,.012,.64,0xffe59a);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  C(x+Math.sin(a)*.47,.037,z+Math.cos(a)*.47,.16,.012,.16,i%2?0xfff5df:0xffb17d);
 }
}

// 城市外景：暖色椭圆跑道围住绿茵场，操场南北两栋中型楼夹着，远处再围一圈高楼。
function cbCityLegacy(k){
 const {B,C,L}=k;
 const rgb=(c,f)=>((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
 // 浅暖色校园前庭和安静的蓝灰色街道，都是贴地背景，不参与碰撞。
 B(-2,-.058,0,50,.028,30,0xffe5c1);
 B(0,-.064,27.5,74,.024,8.5,0xa9bac6);
 B(0,-.064,-32,74,.024,8.0,0xa9bac6);
 B(32.0,-.064,0,8.0,.024,64,0xa9bac6);
 B(-45,-.064,0,8.0,.024,64,0xa9bac6);
 // 椭圆操场：陶土色跑道、奶白分道线和草绿色内场。
 const fx=-35.4,fz=0;
 C(fx,-.038,fz,25.2,.064,20.4,0xe9a27f);
 C(fx,-.035,fz,24.45,.064,19.65,0xffe0c2);
 C(fx,-.031,fz,23.35,.064,18.55,0xe89575);
 C(fx,-.027,fz,18.8,.064,13.8,0x82c78a);
 C(fx,-.012,fz,8.0,.028,5.5,0x90d097);
 C(fx,.004,fz,2.3,.022,2.3,0xf4ffe9);
 B(fx,.013,fz,.11,.014,12.15,0xf4ffe9);
 for(const s of [-1,1]){
  B(fx+.02,.014,fz+s*5.58,16.1,.014,.095,0xf4ffe9);
  B(fx+s*8.0,.014,fz,.095,.014,10.8,0xf4ffe9);
  // 两端的小球门。
  for(const e of [-1,1])B(fx+s*8.05,.52,fz+e*.58,.09,1.04,.09,0xfffbe9);
  B(fx+s*8.05,1.04,fz,.09,.085,1.25,0xfffbe9);
 }
 // 篮球架、树和路灯：小体量，只从窗外看见。
 function hoop(x,z,dir){
  B(x,1.25,z,.11,2.5,.11,0x5d7893);B(x-.28,1.64,z-dir*.35,.52,.35,.085,0xfff8e8);
  B(x-.33,1.47,z-dir*.4,.075,.25,.26,0xf28852);
 }
 hoop(-31.0,-11.05,1); hoop(-39.8,11.05,-1);
 function tree(x,z,s,color=0x70bf79){
  C(x,.43*s,z,.22*s,1.0*s,.22*s,0x9b7051);
  L(x,1.24*s,z,1.48*s,1.44*s,1.46*s,color);
  L(x-.2*s,1.46*s,z+.06*s,.88*s,.88*s,.86*s,rgb(color,1.12));
 }
 for(const [x,z,s,c] of [[-49.4,-11.2,1.1,0x70c090],[-49.4,11.2,1.05,0x82c875],[-44.1,-12.9,1.0,0x6fbd85],[-34.6,-13.0,1.1,0x80c86e],[-25.8,-12.8,1.0,0x62b88a],[-44.1,12.9,.95,0x75bd80],[-34.6,13.0,1.05,0x8ccd75],[-25.8,12.8,1.0,0x68ba90],[-54.2,0,1.2,0x72bb94],[-8.5,-16.2,.95,0x7ac58a],[3.7,-16.2,.9,0x72bf8d],[22.0,-15.5,.95,0x84ca7a],[25.0,-4.5,.95,0x68bc95],[25.0,6.9,1.0,0x82c879],[24.9,15.2,.9,0x70bf88],[23.3,17.0,.86,0x8bcb76],[3.2,16.2,.95,0x77c28b],[15.3,16.15,.9,0x71bd97],[27.0,29.4,.95,0x8ccf82]]) tree(x,z,s,c);

 // 主角：正西方向的教学楼钟楼，从两个绿门和西窗都看得到。
 cbSchoolClock(k);
 function tower(t){
  const {x,z,w,d,h,c,seed}=t,roof=rgb(c,.78),base=rgb(c,.88);
  B(x,h/2,z,w,h,d,c);
  B(x,.36,z,w+.10,.72,d+.10,base);
  B(x,h+.085,z,w+.26,.17,d+.26,roof);
  if(t.extra===1){B(x-w*.12,h+.57,z+d*.08,w*.5,1.0,d*.44,rgb(c,1.04));B(x-w*.12,h+1.09,z+d*.08,w*.54,.09,d*.48,roof)}
  else if(t.extra===2){B(x+w*.18,h+.34,z-d*.1,w*.32,.52,d*.32,rgb(c,.86));B(x-w*.25,h+.72,z+.08,.1,1.1,.1,0x8497a8)}
  else if(t.extra===3){B(x+w*.21,h+.28,z+d*.12,w*.27,.4,d*.3,rgb(c,.82));C(x-w*.22,h+.5,z-.08,.85,.72,.85,0xd7d1c3);B(x-w*.22,h+.9,z-.08,.92,.09,.92,rgb(c,.75))}
  let state=(seed*2654435761)>>>0||1;
  const rnd=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
  const lit=['#ffe49a','#ffd67d','#fff0bd'].map(s=>parseInt(s.slice(1),16)),dim=[0x58759a,0x6886a6,0x4d698e];
  const rowStep=t.rowStep||1.32,colStep=t.colStep||1.38,ratio=t.lit??.4;
  const rows=Math.max(2,Math.floor((h-1.15-.65)/(rowStep)))+0;
  // 朝学校的两面装窗：近楼较密，远楼用较大的窗格压住三角面。
  const faces=x<0?'east':'west', front=z<0?'south':'north';
  for(const face of [faces,front]){
   const along=face==='east'||face==='west'?d:w;
   const cols=Math.max(2,Math.floor((along-1.15)/colStep));
   const gap=(along-1.15)/cols;
   const ww=gap*(t.fill||.53),wh=rowStep*(t.fillH||.5),stair=Math.floor((seed*7%100)/100*cols);
   for(let r=0;r<rows;r++){
    const y=.98+r*rowStep,band=(r+Math.floor(seed%3))%8;
    for(let j=0;j<cols;j++){
     const a=(j+.5)*gap-(along-1.15)/2;
     // 暖灯约三成：两层连续亮灯为主，再留一两列楼梯间长明，避免均匀撒点。
     const litNow=band<2||(j===stair&&band<6),u=litNow?lit[(r+j+seed)%lit.length]:dim[(r*2+j+seed)%dim.length];
     if(face==='east'||face==='west'){
      const px=x+(face==='east'?1:-1)*(w/2+.018);
      B(px,y,z+a,.055,wh,ww,u);

     }else{
      const pz=z+(face==='south'?1:-1)*(d/2+.018);
      B(x+a,y,pz,ww,wh,.055,u);

     }
    }
   }
  }
 }
 // 近处一圈：米白、粉橙、灰蓝、鼠尾草绿的中层住宅，把操场夹在楼间。
 [
  {x:-35.5,z:-19.4,w:14.4,d:8.8,h:8.6,c:0xe0aa9c,seed:11,lit:.42,extra:1,sills:true},
  {x:-35.5,z:19.4,w:14.4,d:8.8,h:10.2,c:0xc3b3d8,seed:12,lit:.36,extra:2,sills:true},
  {x:-11,z:-24.0,w:17.2,d:9.2,h:8.9,c:0xdeca97,seed:13,lit:.47,extra:3,sills:true},
  {x:9.5,z:-23.2,w:15.6,d:8.8,h:11.0,c:0xa3c4d9,seed:14,lit:.39,extra:1,sills:true},
  {x:34.0,z:-7.0,w:10.2,d:12.2,h:10.0,c:0xe4b99d,seed:15,lit:.43,extra:2,sills:true},
  {x:34.5,z:8.5,w:10.2,d:12.4,h:8.4,c:0xadcdbf,seed:16,lit:.47,extra:1,sills:true},
  {x:-7.5,z:24.8,w:17.6,d:9.6,h:8.6,c:0xe8b9af,seed:17,lit:.4,extra:3,sills:true},
  {x:12.3,z:24.2,w:14.6,d:9.0,h:11.2,c:0xb6c9df,seed:18,lit:.44,extra:1,sills:true},
 ].forEach(tower);

 // 远处更高的一圈：每栋都略换高度、屋顶形状、色彩和亮灯比例。
 [
  // 西面正中让给学校钟楼；两翼的居民楼压低，让钟楼约高出一倍。
  {x:-57.0,z:-17.0,w:10.0,d:9.0,h:16.2,c:0xaec7dd,seed:21,extra:1},
  {x:-57.4,z:16.9,w:10.2,d:9.1,h:15.6,c:0xbfd1bd,seed:24,extra:1},
  {x:-55.2,z:-27.0,w:9.0,d:8.3,h:16.4,c:0xc9d3df,seed:25,extra:3},
  {x:-55.6,z:27.4,w:9.2,d:8.8,h:17.2,c:0xead0ad,seed:26,extra:2,lit:.36},
  {x:-39,z:-42,w:11.5,d:11,h:21,c:0xe6c7ab,seed:31,extra:1},
  {x:-23.5,z:-43.5,w:11,d:10.8,h:28,c:0xb9cce0,seed:32,extra:2,lit:.35},
  {x:-8,z:-43,w:10.3,d:11.4,h:23,c:0xdcbccd,seed:33,extra:3},
  {x:8,z:-44,w:11.6,d:11.2,h:30,c:0xdbcda8,seed:34,extra:1,lit:.31},
  {x:23,z:-42.5,w:10.5,d:11,h:24,c:0xb6cdc7,seed:35,extra:2},
  {x:37.5,z:-40,w:10.8,d:11,h:20,c:0xc9c1df,seed:36,extra:3,lit:.46},
  {x:52.5,z:-17,w:10.5,d:11,h:23,c:0xc7bde0,seed:41,extra:1},
  {x:53,z:-5.5,w:10.2,d:10,h:27,c:0xa5ced6,seed:42,extra:3,lit:.36},
  {x:52,z:5.6,w:10.4,d:11.4,h:20,c:0xe8cbb0,seed:43,extra:2},
  {x:53.5,z:17.2,w:11,d:10.5,h:29,c:0xb8cde3,seed:44,extra:1,lit:.39},
  {x:50.5,z:28,w:9.6,d:9.8,h:18,c:0xdccccf,seed:45,extra:3},
  {x:49.5,z:-29,w:10,d:9.5,h:22,c:0xd4c6de,seed:46,extra:2,lit:.43},
  {x:-36,z:41,w:11,d:10.5,h:21,c:0xafd0d6,seed:51,extra:2},
  {x:-21,z:43.5,w:11,d:10.8,h:28,c:0xe4c5b0,seed:52,extra:1,lit:.36},
  {x:-6,z:44,w:10,d:11,h:22,c:0xcbbfde,seed:53,extra:3,lit:.42},
  {x:8.5,z:45,w:11.4,d:11,h:27,c:0xb8d0dd,seed:54,extra:2,lit:.38},
  {x:23,z:42.6,w:10.4,d:11,h:23,c:0xe2c8a1,seed:55,extra:1},
  {x:37,z:40,w:10.2,d:10.5,h:20,c:0xd8b8c5,seed:56,extra:3,lit:.44},
 ].forEach(t=>tower({rowStep:2.08,colStep:1.52,lit:.4,fill:.56,fillH:.53,...t}));
}

// 真正的窗洞、木窗框、玻璃和系带窗帘。四面墙高度错开，墙角由圆柱和嵌入式储物柜收掉。
function cbShell(k){
 const {B,C,L,glass,plant,label}=k, wall=0xfbe9cf,trim=0xf6d094,mint=0x5fb08f,mintL=0xf5cf6b,woodL=CB.woodLight;
 const rgb=(c,f)=>((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
 function curtain(axis,P,inward,center,bay,top,bottom,color,opt={}){
  const plane=P+inward*(opt.plane??.34),topY=top+.018,botY=bottom+.072,tieY=bottom+.84;
  const topW=opt.topW??(bay>6?.82:bay>3.4?.58:.46),botW=topW*.67,rodC=opt.rod??0xc98a50;
  const rodY=topY+.071,rodLen=bay+.46;
  if(axis==='x')C(plane,rodY,center,.085,rodLen,.085,rodC,Math.PI/2,0,0);
  else C(center,rodY,plane,.085,rodLen,.085,rodC,0,0,Math.PI/2);
  for(const s of [-1,1]){
   const at=axis==='x'?[plane,rodY,center+s*(rodLen/2+.045)]:[center+s*(rodLen/2+.045),rodY,plane];
   B(...at,.145,.185,.145,opt.finial??0xffd36f,0,.35,0);
  }
  const put=(u,y,h,ww,dd,c,off=0)=>{
   if(axis==='x')B(plane+inward*off,y,center+u,dd,h,ww,c);
   else B(center+u,y,plane+inward*off,ww,h,dd,c);
  };
  for(const s of [-1,1]){
   const u=s*(bay/2-(opt.edge??.31));
   put(u,(tieY+topY)/2,topY-tieY,topW,.14,color);
   const ribs=[rgb(color,1.18),rgb(color,.82),rgb(color,1.08)];
   for(let r=0;r<3;r++)put(u+(r-1)*topW*.29,(tieY+topY)/2+.01,topY-tieY-.025,topW*.205,.09,ribs[r],.061);
   const midH=tieY-(botY+.265); put(u,(tieY+botY+.265)/2,midH,botW,.15,rgb(color,.9));
   put(u+s*topW*.035,botY+.13,.285,topW*.86,.145,color);
   const lowRibs=[rgb(color,1.12),rgb(color,.84)];
   for(let r=0;r<2;r++)put(u+(r-.5)*botW*.42,(tieY+botY+.265)/2,midH-.025,botW*.24,.085,lowRibs[r],.066);
   put(u,tieY,.115,topW*.83,.205,opt.tie??0xffd36b,.012);
   const knot=axis==='x'?[plane+inward*.108,tieY-.105,center+u+s*topW*.13]:[center+u+s*topW*.13,tieY-.105,plane+inward*.108];
   B(...knot,.105,.14,.105,opt.tie??0xffd36b,0,.32,0);
  }
 }
 function frameX(P,inward,center,bay,bottom,top,div=1){
  const fx=P+inward*.155,mid=(top+bottom)/2,h=top-bottom,wood=0xda8544,bar=0xc87b47;
  B(fx,top+.046,center,.195,.13,bay+.25,wood);
  B(fx,bottom-.046,center,.195,.12,bay+.23,wood);
  for(const s of [-1,1])B(fx,mid,center+s*(bay/2-.055),.185,h+.17,.115,wood);
  for(let i=1;i<div;i++)B(fx+inward*.004,mid,center-bay/2+i*bay/div,.11,h-.035,.085,bar);
  B(fx+inward*.004,bottom+h*.615,center,.105,.085,bay-.115,bar);
  glass(P+inward*.095,mid,center,.026,h-.075,bay-.085,0xd9f1ff);
  B(P+inward*.272,bottom-.044,center,.49,.088,bay+.44,woodL);
 }
 function frameZ(P,inward,center,bay,bottom,top,div=1){
  const fz=P+inward*.155,mid=(top+bottom)/2,h=top-bottom,wood=0xda8544,bar=0xc87b47;
  B(center,top+.046,fz,bay+.25,.13,.195,wood);
  B(center,bottom-.046,fz,bay+.23,.12,.195,wood);
  for(const s of [-1,1])B(center+s*(bay/2-.055),mid,fz,.115,h+.17,.185,wood);
  for(let i=1;i<div;i++)B(center-bay/2+i*bay/div,mid,fz+inward*.004,.085,h-.035,.11,bar);
  B(center,bottom+h*.615,fz+inward*.004,bay-.115,.085,.105,bar);
  glass(center,mid,P+inward*.095,bay-.085,h-.075,.026,0xd9f1ff);
  B(center,bottom-.044,P+inward*.272,bay+.44,.088,.49,woodL);
 }
 function capX(x,z,len,h,color=trim){B(x,h+.045,z,.48,.13,len+.085,color)}
 function capZ(x,z,len,h,color=trim){B(x,h+.045,z,len+.085,.13,.48,color)}
 function dadoX(P,inward,z,len){B(P+inward*.016,.375,z,.035,.63,len-.15,mint);B(P+inward*.026,.704,z,.062,.07,len-.15,mintL)}
 function dadoZ(P,inward,x,len){B(x,.375,P+inward*.016,len-.15,.63,.035,mint);B(x,.704,P+inward*.026,len-.15,.07,.062,mintL)}

 // ——西墙：四扇朝操场的大窗，围裙板薄荷绿，窗台放盆栽 ——
 const wx=-21.15,west=[[-9.15,3.9,.88,4.03,4.26],[-4.35,3.9,.84,4.0,4.36],[4.35,3.9,.82,4.02,4.3],[9.15,3.9,.9,3.9,4.15]];
 for(const [z,len,h] of [[-11.8,1.4,4.2],[-6.75,.9,4.38],[-1.925,.95,4.36],[1.925,.95,4.3],[6.75,.9,4.32],[11.8,1.4,4.15]]){B(wx,h/2,z,.3,h,len,wall);dadoX(-21,1,z,len);capX(-21.08,z,len,h)}
 B(wx,3.77,0,.3,1.06,2.9,wall);capX(-21.08,0,2.9,4.3);
 const westCurtain=[0x76cfe9,0xffd06e,0xf59a92,0x74d4b0],westPlants=[.54,.47,.5,.46];
 for(let i=0;i<west.length;i++){
  const [z,len,bottom,top,H]=west[i];
  B(wx,bottom/2,z,.3,bottom,len,wall);dadoX(-21,1,z,len);
  B(wx,(top+H)/2,z,.3,H-top,len,wall);capX(-21.08,z,len,H);
  frameX(-21,1,z,len,bottom,top,2);
  curtain('x',-21,1,z,len,top,bottom,westCurtain[i],{topW:i%2?.61:.57,tie:0xffd875});
  plant(-20.68,z+(i%2?-.76:.78),westPlants[i],bottom+.008);
 }

 // ——东墙：北侧陈列大窗、南侧小窗，中间让薄荷绿储物柜凸出来 ——
 const ex=21.15;
 for(const [z,len,H] of [[-10.875,3.25,4.25],[1.55,11.2,4.4],[11.675,1.65,4.08]]){B(ex,H/2,z,.3,H,len,wall);dadoX(21,-1,z,len);capX(21.08,z,len,H)}
 const eastBays=[[-6.65,5.2,.9,3.56,4.28,0xffbd8a],[9.0,3.7,.94,3.43,4.08,0xc5b5ea]];
 for(let i=0;i<eastBays.length;i++){
  const [z,len,bottom,top,H,col]=eastBays[i];
  B(ex,bottom/2,z,.3,bottom,len,wall);dadoX(21,-1,z,len);B(ex,(top+H)/2,z,.3,H-top,len,wall);capX(21.08,z,len,H);
  frameX(21,-1,z,len,bottom,top,i===0?3:2);
  curtain('x',21,-1,z,len,top,bottom,col,{topW:i===0?.64:.57,edge:i===0?.32:.3,tie:0xffd875});
 }

 // ——南墙：一整面明亮的观景窗，左边转角书柜，右边玻璃门和鱼缸角 ——
 const sz=12.64;
 // 南墙不再画实心外翻墙板：大窗、玻璃门和靠墙书柜本身就是完整的南立面。
 {
  const x=4.65,len=12.2,bottom=.82,top=3.52,H=4.33,center=(top+H)/2;
  B(x,bottom/2,sz,len,bottom,.28,wall);dadoZ(12.5,-1,x,len);B(x,center,sz,len,H-top,.28,wall);capZ(x,12.58,len,H);
  frameZ(12.5,-1,x,len,bottom,top,4);
  curtain('z',12.5,-1,x,len,top,bottom,0xffa98c,{topW:.88,edge:.42,tie:0xffd36f});
 }

 // ——北墙：两扇夹在黑板上方信息区的采光大窗，高度错开 ——
 const nz=-12.64;
 for(const [x,len,H] of [[-14.15,13.7,4.2],[.0625,10.125,4.98],[14.1875,13.625,4.47]]){B(x,H/2,nz,len,H,.28,wall);dadoZ(-12.5,1,x,len);capZ(x,-12.58,len,H)}
 const northBays=[[-6.15,2.3,1.02,3.48,4.31,0xffd06e],[6.25,2.25,.98,3.42,4.37,0x86d6ed]];
 for(let i=0;i<northBays.length;i++){
  const [x,len,bottom,top,H,col]=northBays[i];
  B(x,bottom/2,nz,len,bottom,.28,wall);dadoZ(-12.5,1,x,len);B(x,(top+H)/2,nz,len,H-top,.28,wall);capZ(x,-12.58,len,H);
  frameZ(-12.5,1,x,len,bottom,top,2);
  curtain('z',-12.5,1,x,len,top,bottom,col,{topW:.47,edge:.285,tie:0xffd875});
  plant(x+(i?-.78:.76),-12.41,.39,bottom+.008);
 }

 // 保留原教室所有墙面标语和班级牌，字面迎着室内，前方不放高物。
 for(let x of [-15,-10,10,15]){
  B(x,2.55,-12.32,3.94,2.84,.2,CB.wood);B(x,2.55,-12.195,3.72,2.56,.09,CB.green);
  label(['好好学习','天天向上','下课了吗','还差五分钟'][[-15,-10,10,15].indexOf(x)],x,2.52,-12.14,3.62,1,CB.green);
 }
 label('一 年 一 班',0,4.37,-12.43,4.8,.74,CB.wood);
}

// 四张一组的课桌椅：七组位置沿用已排好的方案，只把造型、配色和桌面小物画出来。
function cbPods({B,C,L,shade}){
 const pods=[
  {x:-14,z:4,rot:-.06,top:0xf3b064,frame:0x6d88a6,cup:0xffcc4d,seed:0,chairs:[0xff8b7b,0xffd166,0x69c8ef,0x77d8b7]},
  {x:14,z:4,rot:.05,top:0xf6b875,frame:0x748ca8,cup:0xff8f7f,seed:1,chairs:[0x75dbbd,0x73c9f1,0xff9b8a,0xb8a1e8]},
  {x:8.25,z:-9.22,rot:.07,top:0xf2ad64,frame:0x6a85a3,cup:0xffe070,seed:2,chairs:[0x6dc9f2,0xffd86b,0xb19aeb,0x7ad9bb]},
  {x:-15.6,z:-1.15,rot:-.045,top:0xf5bb79,frame:0x6d88a6,cup:0xff8f7f,seed:3,chairs:[0xffd36b,0xffa27d,0xff8f9e,0x72c9eb]},
  {x:-1.65,z:-.72,rot:.04,top:0xf4b879,frame:0x748ba6,cup:0x71cfe9,seed:4,chairs:[0xbda6ea,0x7bdac0,0xff9a91,0xffda74]},
  {x:4.2,z:7.9,rot:-.06,top:0xf3b16c,frame:0x6887a6,cup:0xffc94d,seed:5,chairs:[0x7edcc2,0xffdc78,0xff9b91,0x75c7ec]},
  {x:-8,z:7.95,rot:.05,top:0xf6b36a,frame:0x6d88a6,cup:0xffdf70,seed:6,chairs:[0xffab73,0xff8b9c,0xffdc78,0x83d5bc]},
 ];
 const bookCols=[0xff7b78,0xffd064,0x68bdea,0x86cf76,0xa995e4,0xf58ebc];
 for(const p of pods){
  const co=Math.cos(p.rot),si=Math.sin(p.rot),at=(lx,lz)=>[p.x+lx*co+lz*si,p.z-lx*si+lz*co];
  const put=(lx,y,lz,w,h,d,c,yaw=0,rx=0,rz=0)=>{const [x,z]=at(lx,lz);B(x,y,z,w,h,d,c,rx,p.rot+yaw,rz)};
  shade(p.x,p.z,3.55,3.15);
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const q=(sx===1?1:0)+(sz===1?2:0),dx=sx*.61,dz=sz*.34,cc=p.chairs[q],topY=.795;
   // 单人课桌：木纹色桌面、蓝灰桌腿和开放式书箱。
   put(dx,.752,dz,1.12,.086,.62,p.top,0,0,sx*.006);
   put(dx,.695,dz,1.02,.068,.52,0xd58c50);
   put(dx,.552,dz,.69,.19,.37,rgb(cc,.58));
   for(const ax of [-1,1])for(const az of [-1,1])put(dx+ax*.445,.348,dz+az*.218,.068,.68,.068,p.frame);
   // 椅子：每把绕自己的中心转 3.4°–11.5°，四把各自斜着，靠背再轻轻后仰。
   const seatZ=sz*(.34+.54),chair=p.chairs[q],spin=(.06+.035*q+.012*((p.seed+q)%4))*(sx*sz>0?1:-1),cs=Math.cos(spin),sn=Math.sin(spin);
   const cp=(ox,oz)=>[dx+ox*cs+oz*sn,seatZ-ox*sn+oz*cs];
   put(dx,.448,seatZ,.46,.09,.44,chair,spin);
   let [rxp,rzp]=cp(0,sz*.185);
   put(rxp,.786,rzp,.47,.51,.078,rgb(chair,.96),spin,sz*.105,sx*sz*.02);
   [rxp,rzp]=cp(0,sz*.14);put(rxp,.548,rzp,.37,.08,.05,rgb(chair,.79),spin);
   for(const ax of [-1,1])for(const az of [-1,1]){const [lx,lz]=cp(ax*.175,az*.16);put(lx,.224,lz,.062,.43,.062,p.frame,spin)}
   [rxp,rzp]=cp(0,sz*.167);put(rxp,.677,rzp,.31,.07,.055,rgb(chair,.72),spin);
   // 桌面的书本、摊开的作业本、笔筒或小尺子，让每张桌子略有不同。
   const kind=(q+p.seed)%4;
   if(kind===0){
    put(dx-.225,topY+.035,dz+.095,.43,.058,.29,bookCols[(q+p.seed)%bookCols.length],.08);
    put(dx-.195,topY+.091,dz+.075,.39,.054,.27,bookCols[(q+p.seed+2)%bookCols.length],-.12);
    if((q+p.seed)%3===0)put(dx-.2,topY+.141,dz+.08,.34,.04,.24,0xfff1bf,.045);
   }else if(kind===1){
    const c=bookCols[(q+p.seed+1)%bookCols.length];
    put(dx-.01,topY+.018,dz+.015,.46,.03,.33,c,.11);
    put(dx-.01,topY+.04,dz+.015,.43,.028,.31,0xfff9e9,.11);
    put(dx+.025,topY+.063,dz+.028,.035,.03,.27,0xff8b6c,.05);
    put(dx-.07,topY+.061,dz+.02,.085,.028,.12,0xffe27b,-.14);
   }else if(kind===2){
    const [cx,cz]=at(dx+.305,dz-.115);
    C(cx,topY+.104,cz,.145,.208,.145,p.cup);
    for(let j=0;j<3;j++)put(dx+.305+(j-1)*.034,topY+.209,dz-.115+(j%2)*.022,.031,.248,.031,[0xed575e,0x49a6df,0x58bd8a][j],0,(j-1)*.035,(j-1)*.07);
    put(dx-.06,topY+.022,dz+.085,.35,.045,.25,bookCols[(p.seed+q)%bookCols.length],-.07);
   }else{
    put(dx+.025,topY+.032,dz+.045,.39,.064,.27,bookCols[(p.seed+q+3)%bookCols.length],-.09);
    put(dx-.02,topY+.085,dz+.035,.33,.055,.23,0xfff4d6,.06);
    put(dx-.25,topY+.018,dz+.08,.24,.036,.095,0xffec91,.18);
   }
  }
 }
 function rgb(c,f){return((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)))}
}

// 木质讲台在黑板左前方，带抽屉、教师椅、作业本、红苹果和笔筒。
function cbPodium({B,C,L,shade}){
 const x=-8.8,z=-9.72;
 shade(-8.8,-9.82,3.15,2.35);
 // 讲台后侧立着教师资料书柜，高过学生的头，成为北侧第一道挡视线的大件。
 cbBookcase({B,shade},x,-10.575,2.08,.46,0,171,{h:2.08,rows:4,top:.11,base:.21,wood:0xc9854e,dark:0x965a3b,light:0xe8a561,back:0x9f5c3f,bookWidth:.085,bookDepth:.25});
 // 讲台柜体和浅色台面。
 B(x,.565,z,2.04,.79,1.04,0xc67a45);
 B(x,.935,z,2.23,.095,1.18,0xf0ad63);
 B(x,1.004,z,2.28,.115,1.22,0xe9a25a);
 B(x,.123,z,2.08,.17,1.08,0x995937);
 // 面向学生的三组抽屉与金色拉手。
 for(const s of [-1,1]){
  B(x+s*.704,.68,z+.545,.48,.23,.065,0xdd9253);B(x+s*.704,.41,z+.545,.48,.265,.065,0xd5894d);
  L(x+s*.704,.68,z+.592,.105,.105,.065,CB.brass);L(x+s*.704,.41,z+.592,.105,.105,.065,CB.brass);
 }
 B(x,.48,z+.545,.88,.39,.062,0xd0854c);B(x,.747,z,1.02,.05,.66,0xe09a59);
 // 台面左端叠着三本作业本。
 B(-9.27,1.099,z+.02,.62,.07,.43,0x4f8fc9,0,.055,.03);
 B(-9.245,1.162,z+.01,.56,.065,.39,0xffd166,0,-.07,-.05);
 B(-9.21,1.218,z+.025,.48,.055,.34,0xf27f7b,0,.05,.08);
 B(-9.21,1.254,z+.025,.52,.03,.29,0xfff2cd,0,.05,.08);
 // 红苹果、叶片、笔筒和露出杯口的彩色铅笔。
 L(-8.16,1.237,z+.13,.29,.275,.29,0xed5564);
 L(-8.235,1.264,z+.193,.085,.115,.075,0xff987f);
 B(-8.16,1.388,z+.13,.033,.13,.033,0x805035,0,0,.1);
 L(-8.075,1.388,z+.13,.175,.07,.1,0x62ad55,0,.3,-.35);
 C(-7.96,1.167,z-.13,.19,.245,.19,0xffcc45);
 B(-7.96,1.147,z-.13,.207,.057,.207,0xff9b52);
 for(let j=0;j<3;j++)B(-7.997+j*.036,1.298,z-.13+(j%2)*.022,.03,.245,.03,[0xec5d68,0x4ca8e0,0x55bf85][j],(j-1)*.035,.035,(j-1)*.085);
 // 小铃铛和粉笔盒。
 L(-8.78,1.145,z+.24,.25,.2,.23,0xffcf4d);
 B(-8.78,1.073,z+.24,.25,.07,.24,0xd49b36);
 L(-8.78,1.238,z+.24,.09,.08,.09,0xffe785);
 B(-8.37,1.1,z+.34,.24,.105,.19,0x79cde0);B(-8.37,1.147,z+.34,.22,.026,.17,0xfff6dd);
}

// 两架带脚轮的移动黑板：一横一竖放在中部，是真高的遮视线家具。
function cbMobileBoards({B,C,L,label,shade}){
 function board(cx,cz,rot,face,frame,text,fg,tint){
  const co=Math.cos(rot),si=Math.sin(rot),at=(lx,lz)=>[cx+lx*co+lz*si,cz-lx*si+lz*co];
  const put=(lx,y,lz,w,h,d,c,yaw=0,rx=0,rz=0)=>{const [x,z]=at(lx,lz);B(x,y,z,w,h,d,c,rx,rot+yaw,rz)};
  shade(cx,cz,rot?1.55:2.95,rot?2.95:1.55);
  for(const ax of [-.98,.98]){
   for(const az of [-.31,.31]){
    const [x,z]=at(ax,az);
    C(x,.13,z,.245,.115,.245,0x272744,0,rot,Math.PI/2);
    C(x,.13,z,.105,.132,.105,CB.brass,0,rot,Math.PI/2);
   }
   put(ax,.245,0,.12,.085,.78,0x936044);
   put(ax,1.25,0,.108,2.08,.115,frame);
  }
  put(0,2.31,0,2.18,.095,.115,frame);
  put(0,1.6,0,2.14,1.52,.12,frame);
  put(0,1.61,.068,1.96,1.35,.045,face);
  put(0,1.61,-.068,1.96,1.35,.045,face);
  for(const zz of [.155,-.155])put(0,.835,zz,1.54,.07,.2,0xe7a45e);
  put(0,.903,.19,1.54,.035,.045,tint);
  for(const [ax,c] of [[-.53,0xffffff],[-.34,0xffd36e],[-.16,0xff9da7]])put(ax,.9,.178,.14,.038,.05,c,ax*.5);
  put(.4,.902,.17,.27,.085,.13,0xff8d6e,-.05);put(.4,.863,.17,.255,.03,.115,0x62b9dc,-.05);
  // 正面粉笔字和几枚彩色磁贴；背面留成学生作品展示。
  const [lx,lz]=at(0,.094);
  label(text,lx,1.665,lz,1.62,.51,face,fg,rot);
  for(let j=0;j<5;j++){
   const [x,z]=at(-.58+j*.29, j%2?.17:-.12);
   const y=1.18+Math.sin(j*1.9)*.07;
   B(x,y,z,.095,.095,.032,[0xff8da5,0xffd66b,0x82dcf0,0xb8a0ef,0xffa572][j],.35,rot+.68,.22);
  }
  for(let j=0;j<3;j++){
   const [x,z]=at(.48-j*.1,.098);
   put(.48-j*.11,1.13+j*.01,.098,.07, .28-j*.03,.035,[0xffd66b,0xff8da5,0x82dcf0][j],0,0,(j-1)*.26);
  }
  for(let j=0;j<4;j++){
   const [x,z]=at(-.53+j*.28,-.098);
   B(x,1.72+Math.cos(j*1.7)*.09,z,.215,.155,.032,[0xffd66b,0xff92a8,0x7bdcf0,0xaadd7d][j],.2,rot+(j-1.5)*.14,.16);
  }
  for(let j=0;j<3;j++){
   const [x,z]=at(-.4+j*.38,-.098);
   B(x,1.3+Math.sin(j*2)*.06,z,.215,.215,.032,[0xa7a0ed,0xffb777,0x7ad6b5][j],.15,rot+.65+j*.12,.15);
  }
 }
 board(9.6,0,0,0x1d7e6b,0xd98a52,'2+3=5',0xfff1a8,0xffcf60);
}

// 通用木书柜：局部坐标排书，整柜只有一本书厚的装饰凸出，碰撞箱仍按整柜尺寸。
function cbBookcase({B,shade},cx,cz,len,dep,rot,seed,opt={}){
 const H=opt.h??1.13,R=opt.rows??2,T=opt.top??.105,btm=opt.base??.22;
 const wood=opt.wood??0xd28a4e,woodD=opt.dark??0x995937,woodL=opt.light??0xe6a15c,back=opt.back??0xa65f3f,palette=opt.books??CB.books;
 const co=Math.cos(rot),si=Math.sin(rot),at=(lx,lz)=>[cx+lx*co+lz*si,cz-lx*si+lz*co];
 const put=(lx,y,lz,w,h,d,c,yaw=0,rx=0,rz=0)=>{const [x,z]=at(lx,lz);B(x,y,z,w,h,d,c,rx,rot+yaw,rz)};
 const worldW=Math.abs(len*co)+Math.abs(dep*si),worldD=Math.abs(len*si)+Math.abs(dep*co);
 shade(cx,cz,worldW+.42,worldD+.62);
 // 踢脚、底板、背板、侧板、层板与顶板。
 put(0,.083,0,len-.07,.166,dep-.07,woodD);
 put(0,btm-.045,0,len-.085,.09,dep-.075,wood);
 const sideH=H-T-(btm-.09);
 put(0,(btm-.09+H-T)/2,-dep/2+.06,len-.09,sideH+.02,.08,back);
 for(const s of [-1,1])put(s*(len/2-.068),(btm-.09+H-T)/2,0,.136,sideH,dep,wood);
 const gap=(H-T-btm)/R;
 for(let k=1;k<R;k++)put(0,btm+k*gap-.036,0,len-.14,.072,dep-.085,woodL);
 put(0,H-T/2,0,len,T,dep,woodL);
 put(0,H+.012,-dep*.05,len-.16,.025,dep-.075,0xf6c984);
 // 可重复但每格不同的小书脊，偶尔留空、偶尔斜靠。
 let state=(seed*1103515245+12345)>>>0;
 const rnd=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
 const maxBook=gap*.93,bwBase=opt.bookWidth??(H>2?.093:.081),bd=Math.min(opt.bookDepth??.37,dep-.22);
 const lz=dep/2-.07-bd/2;
 for(let r=0;r<R;r++){
  const floorY=btm+r*gap,left=-len/2+.15,right=len/2-.15;
  let x=left+(rnd()<.45?rnd()*.15:0);
  while(x<right-.11){
   const roll=rnd();
   if(roll<.075){x+=.08+rnd()*.16;continue}
   let bw=bwBase*(.68+rnd()*.68);
   if(x+bw>right-.05)break;
   const bh=Math.min(maxBook,Math.max(.17,gap*(.64+rnd()*.29))),c=palette[Math.floor(rnd()*palette.length)];
   const lean=rnd()<.105?(rnd()<.5?-1:1)*(.055+rnd()*.085):0;
   if(lean)x+=.024;
   put(x+bw/2,floorY+bh/2,lz,bw,bh,bd,c,0,0,lean);
   // 部分书脊下端加一条浅色书标，远看更像绘本和作业本混排。
   if(H<2&&rnd()<.24)put(x+bw/2,floorY+bh*.7,lz+bd/2+.008,bw*.74,.045,.014,0xfff0c8);
   x+=bw+.009+rnd()*.011;
  }
 }
}

// 嵌在角部的圆润砂岩柱，带薄荷色柱脚、腰线和金边柱头；各角高度不一。
function cbColumn({B,C},x,z,r,h,color=0xffd7a6,accent=CB.mintDeep,baseColor=0x4eaa9a){
 const rgb=(c,f)=>((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
 C(x,.19,z,2*r+.24,.38,2*r+.24,rgb(baseColor,.8));
 C(x,.44,z,2*r+.10,.16,2*r+.10,baseColor);
 C(x,(.52+h-.12)/2,z,2*r,h-.64,2*r,color);
 C(x,h*.69,z,2*r+.085,.105,2*r+.085,accent);
 C(x,h*.56,z,2*r+.03,.065,2*r+.03,rgb(color,.86));
 C(x,h-.1,z,2*r+.17,.14,2*r+.17,accent);
 C(x,h-.026,z,2*r+.25,.075,2*r+.25,CB.brass);
}
function cbCornerBookcase(k){
 const {B,C,L,plant}=k;
 cbColumn(k,-19.48,-11.82,.37,3.9,0xffd7a6,CB.mintDeep,0x4eaa9a);
 cbBookcase(k,-18.215,-11.73,2.18,1.13,0,51,{h:2.48,rows:4,top:.135,wood:0xd28a4e,dark:0x995937,light:0xe9a65e,back:0xa65f3f,bookWidth:.096,bookDepth:.39});
 plant(-18.38,-11.76,.35,2.48);
}

// 南墙的靠墙书柜和后排储物格，以及西南角嵌着书脊图案的圆柱书塔。
function cbStorageWalls(k){
 const {B,C,L,plant,shade}=k;
 const rgb=(c,f)=>((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
 // 西南角：鼓形底座绕着彩色书脊，上半截是奶油色圆柱，接入薄荷绿和金边。
 C(-20.05,.07,11.55,1.26,.12,1.26,0x368f84);
 C(-20.05,.475,11.55,1.2,.89,1.2,0x4caf9c);
 for(let j=0;j<11;j++){
  const a=j*.571,m=j%CB.books.length;
  B(-20.05+Math.sin(a)*.577,.505,11.55+Math.cos(a)*.577,.225,.43,.07,CB.books[m],0,a,0);
 }
 C(-20.05,.92,11.55,1.27,.095,1.27,CB.brass);
 C(-20.05,2.23,11.55,.77,2.57,.77,0xffd7a6);
 C(-20.05,1.61,11.55,.835,.11,.835,CB.mintDeep);
 C(-20.05,2.46,11.55,.805,.075,.805,0xf1c38e);
 C(-20.05,3.29,11.55,.9,.115,.9,CB.brass);
 C(-20.05,3.51,11.55,.96,.105,.96,CB.mintDeep);
 // 三段高书柜贴着南墙，连成一排但柱子和柜顶摆设让轮廓有起伏。
 const left=-19.4,unit=9.86/3,z=11.87;
 for(let i=0;i<3;i++){
  const cx=left+unit*(i+.5);
  cbBookcase(k,cx,z,unit+.018,1.22,Math.PI,101+i*11,{h:2.54,rows:4,top:.12,base:.21,wood:0xd28a4e,dark:0x985937,light:0xe9a55e,back:0xa55c3e,bookWidth:.095,bookDepth:.40});
 }
 plant(-17.63,11.82,.38,2.54);
 B(-14.94,2.68,11.86,.6,.28,.48,0xff9a8b,0,.08,.04);B(-14.94,2.865,11.86,.54,.12,.43,0xffd37d,0,.08,.04);
 plant(-10.82,11.83,.36,2.54);

 // 后排储物格：2.08 米高的木质开放格，六列两行，马卡龙色收纳箱和绘本交错。
 const cx=-5.82,cz=11.87,H=2.08,w=7.44,d=1.22,wood=0xe6a05d,light=0xf6b972,back=0x9b5b41;
 shade(cx,cz-.18,w+.45,d+.85);
 B(cx,.1,cz,w-.12,.2,d-.08,CB.woodDark);
 B(cx,H-.075,cz,w,.15,d,wood);
 B(cx,.272,cz,w-.26,.07,d-.16,light);
 B(cx,.72,cz+d/2-.05,w-.16,H-.24,.08,back);
 for(const s of [-1,1])B(cx+s*(w/2-.075),(H-.14)/2+.02,cz,.15,H-.17,d,wood);
 const colW=(w-.3)/6,inner=cx-w/2+.15;
 for(let i=1;i<6;i++)B(inner+i*colW,.92,cz,.09,1.64,d-.12,wood);
 B(cx,1.06,cz+.005,w-.3,.09,d-.12,light);
 const binCols=[0xff979f,0x7fd2ee,0xffd36d,0x7fd9b9,0xb8a4ec,0xffab78];
 function bin(x,y,ww,hh,c){
  const zf=cz-.15;
  B(x,y,zf,ww,hh,.70,rgb(c,.93));B(x,y+hh*.49,zf+.005,ww+.055,.07,.755,c);
  B(x,y+hh*.22,zf-.353,.24,.052,.016,rgb(c,.43));
  B(x,y-hh*.095,zf-.357,.27,.14,.018,0xfff8e9);
 }
 for(let i=0;i<6;i++){
  const x=inner+(i+.5)*colW;
  bin(x,.5,.82,.42,binCols[i]);
  if(i%2===0)bin(x,1.295,.78,.35,binCols[(i+3)%6]);
  else{
   const cols=[CB.books[(i+1)%8],CB.books[(i+4)%8],CB.books[(i+6)%8]];
   B(x,1.145,cz-.17,.62,.075,.43,cols[0],0,.06,.02);
   B(x+.02,1.205,cz-.17,.56,.073,.39,cols[1],0,-.07,-.035);
   B(x-.015,1.262,cz-.16,.48,.067,.34,cols[2],0,.055,.025);
  }
 }
 plant(cx-2.88,cz-.02,.4,H);
 B(cx-.32,H+.16,cz-.03,.84,.32,.62,0xff9e8d,0,.07,.035);B(cx-.3,H+.43,cz-.02,.7,.24,.54,0x7fd4ea,0,-.08,-.04);
 L(cx-.28,H+.62,cz-.03,.22,.21,.2,0xffd45e);
 B(cx+1.62,H+.14,cz-.03,.74,.28,.57,0xffd06d,0,-.06,.03);B(cx+1.56,H+.355,cz-.02,.55,.15,.46,0xffb082,0,.06,-.07);
}

// 东墙一排六只薄荷绿系储物柜，颜色从青绿过渡到浅水蓝，金色把手和透气孔都朝室内。
function cbEastLockers({B,shade}){
 const rgb=(c,f)=>((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
 const cols=[0x68c5a0,0x71cbae,0x60c2a6,0x69c9b5,0x69c5aa,0x76ceb5];
 shade(20.12,2,1.9,10.15);
 for(let i=0;i<6;i++){
  const z=2+(i-2.5)*1.5,c=cols[i];
  B(20.35,1.39,z,1.24,2.78,1.47,c);
  B(19.715,1.39,z,.037,2.64,1.345,rgb(c,1.065));
  B(20.35,2.793,z,1.29,.065,1.50,rgb(c,.8));
  for(let j=0;j<3;j++)B(19.69,2.17+j*.105,z,.032,.055,.74,0x267b6e);
  B(19.692,1.47,z+.39,.056,.27,.105,0xffd36b);
  B(19.694,1.81,z-.25,.032,.21,.34,i%2?0xfff1c9:0xffe6b0);
  B(19.685,1.81,z-.25,.022,.055,.19,[0xff8c85,0xffd166,0x7fd4ec,0xc2a6ed][i%4]);
 }
}

// 齐腰高的两座矮书架：西南横放当阅读角的屏风，东南竖放分隔去出口的路。
function cbLowShelves(k){
 const {B,L,plant,label}=k;
 cbBookcase(k,-15.1,8.38,3.8,.82,0,203,{h:1.14,rows:2,top:.1,base:.21,wood:0xdc9552,dark:0xa9613d,light:0xf0b574,back:0xb36a45,bookWidth:.081,bookDepth:.33});
 // 阅读角：小盆栽、叠书和立在架上的“读书角”牌。
 plant(-16.48,8.38,.41,1.14);
 B(-15.28,1.172,8.39,.58,.062,.4,0x79bde2,0,.06,.025);
 B(-15.25,1.232,8.39,.54,.06,.36,0xffd36e,0,-.075,-.02);
 B(-15.23,1.286,8.395,.44,.05,.31,0xf58d98,0,.045,.045);
 B(-13.74,1.29,8.36,.085,.33,.085,0xb87345);
 B(-13.74,1.47,8.31,1.38,.43,.10,CB.wood);B(-13.74,1.47,8.366,1.25,.33,.045,0x176253);
 label('读书角',-13.74,1.47,8.39,1.16,.28,0x176253,0xfff6d8);
 L(-13.05,1.535,8.39,.105,.105,.095,0xffd36e);

 // 东侧这一座改成高过人头的百科书塔，是把中部和出口错开的高墙；阅读角那一座仍是齐腰矮架。
 cbBookcase(k,9.55,7.15,3.0,.82,-Math.PI/2,307,{h:2.08,rows:4,top:.105,base:.21,wood:0xd69252,dark:0xa9653d,light:0xefb675,back:0xb56d48,bookWidth:.088,bookDepth:.36,books:[CB.books[2],CB.books[5],CB.books[1],CB.books[3],CB.books[4],CB.books[0],CB.books[6],CB.books[7]]});
 plant(9.55,6.18,.32,2.108);
 B(9.55,2.141,8.17,.43,.062,.57,0x8fcf76,0,.07,.035);
 B(9.55,2.201,8.17,.39,.06,.52,0xff98a6,0,-.08,-.035);
 B(9.55,2.255,8.17,.34,.055,.45,0xffdf77,0,.04,.05);
}

// 三只绿植箱：中央和东南是带花的小灌木岛，西窗下是木槽香草与小花。
function cbPlanters(k){
 const {B,L,shade}=k;
 const rgb=(c,f)=>((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
 function box(cx,cz,len,dep,rot,seed,opt){
  const co=Math.cos(rot),si=Math.sin(rot),at=(lx,lz)=>[cx+lx*co+lz*si,cz-lx*si+lz*co];
  const put=(lx,y,lz,w,h,d,c,yaw=0)=>{const [x,z]=at(lx,lz);B(x,y,z,w,h,d,c,0,rot+yaw,0)};
  const worldW=Math.abs(len*co)+Math.abs(dep*si),worldD=Math.abs(len*si)+Math.abs(dep*co);
  shade(cx,cz,worldW+.38,worldD+.58);
  put(0,.08,0,len-.07,.16,dep-.07,opt.dark);
  put(0,.3,0,len,.52,dep,opt.main);
  put(0,.596,0,len+.035,.115,dep+.035,opt.light);
  put(0,.654,0,len-.16,.062,dep-.16,opt.soil);
  for(const s of [-1,1]){
   put(0,.335,s*(dep/2+.008),len-.3,.255,.034,rgb(opt.main,1.1));
   put(s*(len/2-.09),.33,0,.125,.48,dep+.025,rgb(opt.main,.86));
  }
  let state=(seed*2654435761)>>>0;const rnd=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
  const greens=[0x46b477,0x6ccb67,0x2ca68a,0x92d665,0x56bd70,0x7bd283],soil=.685,tall=!!opt.tall;
  // 后排灌木：普通花槽是齐腰圆叶球，中央大绿植岛长成高过人头的浓密绿墙。
  const n=tall?10:len>2?9:8;
  for(let j=0;j<n;j++){
   const u=n===1?.5:j/(n-1),lx=(-.5+u)*(tall?len-.75:len-.63),lz=Math.sin(j*2.37+seed)*dep*.065;
   const wave=Math.abs(Math.sin(j*2.17+seed*.7));
   const hh=tall?.95+.39*wave:(len>2?.57:.43)+(len>2?.24:.18)*wave;
   const ww=tall?.49+.12*Math.sin(j*1.7+seed)+.08*wave:(len>2?.51:.44)+(len>2?.07:.06)*Math.sin(j*1.7+seed);
   const dd=dep*(tall?.52+.07*Math.sin(j+seed):.53+.08*Math.sin(j+seed));
   const [x,z]=at(lx,lz);
   L(x,soil+hh*(tall?.45:.43),z,ww,hh,dd,greens[(j+seed)%greens.length],0,rot,0);
   if(j%2===0||tall&&j%3===1){const f=opt.flowers[(j+seed)%opt.flowers.length];B(x+ww*.17,soil+hh*.94,z+dd*.18,ww*(tall?.25:.27),ww*.18,ww*.22,f,.22,rot+.58,.24)}
  }
  // 前排矮叶丛和星星点点的小花。
  const m=tall?10:len>2?8:7;
  for(let j=0;j<m;j++){
   const lx=(-.5+(j+.3)/(m+.1))*(len-.58),lz=dep*(.115+.065*Math.cos(j*2.6+seed));
   const hh=tall?.38+.17*Math.abs(Math.sin(j*1.93+seed*.5)):(len>2?.37:.3)+.1*Math.abs(Math.sin(j*1.93+seed*.5)),ww=(tall?.34:len>2?.4:.33)+.05*Math.cos(j*1.4);
   const [x,z]=at(lx,lz);
   L(x,soil+hh*.42,z,ww,hh,Math.min(dep*.46,ww*.88),rgb(greens[(j+seed+2)%greens.length],1.12),0,rot,0);
   if(j%2===0||rnd()<.35){const f=opt.flowers[(j*2+seed)%opt.flowers.length];B(x-ww*.1,soil+hh*.95,z+ww*.17,ww*.25,ww*.17,ww*.23,f,.2,rot-.52,.26)}
  }
  // 竖起的叶片：矮花槽只冒一点嫩芽，中央大绿植岛则向上抽出高低错落的剑叶。
  if(tall){
   for(let j=0;j<6;j++){
    const lx=(-.5+(j+.75)/6.65)*(len-.58),lz=-dep*.14+Math.sin(j*1.9)*dep*.11,hgt=1.48+.055*j,rz=(j%2?-1:1)*(.06+.028*j);
    const half=Math.cos(rz)*hgt/2+Math.abs(Math.sin(rz))*.12;
    const [x,z]=at(lx,lz);L(x,2.045-half,z,.24,hgt,.22,j%2?0x82d96d:0x45b58a,0,rot,rz);
   }
  }else for(let j=0;j<3;j++){
   const lx=(-.5+(j+1)/4)*(len-.52),lz=-dep*.13+Math.sin(j*1.7)*dep*.08,hh=(len>2?.5:.36)+.07*j;
   const [x,z]=at(lx,lz);L(x,soil+hh*.66,z,.18,.44,.16,j%2?0x80d66b:0x4cb78b,0,rot,.18*(j-1));
  }
 }
 box(-6.5,.46,2.7,1.4,0,23,{main:0x4db69a,light:0x90e4cb,dark:0x349889,soil:0x76513f,tall:true,flowers:[0xff8caf,0xfff2d0,0xffd76d,0xffad8d]});
 box(13.55,8.55,2.1,.95,0,37,{main:0xe99879,light:0xffc2a5,dark:0xc77961,soil:0x76513f,flowers:[0xbca8f0,0xfff1b1,0xff8c91,0xffd36f]});
 box(-20.55,7.4,1.9,.76,Math.PI/2,49,{main:0xce8550,light:0xf1b878,dark:0xa46341,soil:0x72503c,flowers:[0xfff2d7,0xffd468,0xff9fb1,0xffe9a0]});
}

// 东南角的鱼缸柜：薄荷橱柜托着金边玻璃缸，金鱼、水草、砂砾和气泡都是静态小景。
function cbAquarium(k){
 const {B,C,L,glass,shade}=k,cx=19.05,cz=11.85;
 shade(cx,cz-.25,4.42,2.18);
 // 圆润的角柱从鱼缸柜台后方升起，打断东南角的直角。
 C(20.52,2.975,12.10,.5,1.79,.5,0xffd7a6);
 C(20.52,2.155,12.10,.61,.17,.61,CB.mintDeep);
 C(20.52,2.75,12.10,.555,.09,.555,0xf1c38e);
 C(20.52,3.79,12.10,.67,.14,.67,CB.mintDeep);
 C(20.52,3.862,12.10,.71,.07,.71,CB.brass);
 // 橱柜、三扇柜门、奶油金拉手和蜂蜜色台面。
 B(cx,.098,cz,3.68,.17,1.1,0x2e8a80);
 B(cx,.535,cz,3.72,.82,1.1,0x55bba2);
 const doorCols=[0x79d9c0,0x6fd3b8,0x86dfc9];
 for(let i=-1;i<=1;i++){
  const dx=cx+i*1.2;
  B(dx,.54,cz-.557,1.085,.66,.055,doorCols[i+1]);
  B(dx,.54,cz-.588, .91,.49,.018,i===0?0x6acfb3:0x7bd9be);
  B(dx+.385,.555,cz-.596,.062,.235,.04,0xffefc8);
  B(dx+.385,.68,cz-.62,.06,.055,.034,0xfff8dc,.25,0,.35);
  for(let j=-1;j<=1;j++)B(dx+j*.25,.245,cz-.588,.035,.055,.02,0x3e9d8d);
 }
 B(cx,1.002,cz,3.8,.108,1.25,0xffd18c);
 // 深蓝缸架、玻璃水体、浅海蓝背景和砂床。
 B(cx,1.114,cz,3.48,.12,.96,0x2b3b64);B(cx,1.925,cz,3.49,.09,.97,0x2b3b64);
 for(const s of [-1,1])B(cx+s*1.705,1.52,cz,.09,.82,.96,0x2b3b64);
 glass(cx,1.535,cz,3.34,.72,.88,0x63dcf0);
 B(cx,1.535,cz+.04,3.3,.72,.055,0x65d5e9);
 B(cx,1.793,cz+.01,3.24,.175,.02,0x9cebf4);
 B(cx,1.52,cz+.008,1.45,.26,.018,0x78def0);
 B(cx,1.198,cz-.08,3.2,.072,.72,0xf5dfb3);
 B(cx,1.169,cz-.08,3.23,.035,.75,0xd4b98e);
 for(const [x,y,s,c] of [[17.95,1.245,.16,0xffe4bc],[18.32,1.248,.14,0xffc6a8],[18.8,1.246,.19,0xfff2dc],[19.23,1.249,.13,0xd9d1f2],[19.72,1.246,.17,0xffdcae],[20.15,1.249,.14,0xbde3e8],[20.48,1.246,.17,0xffefd0],[20.66,1.244,.12,0xffc3b5]])B(x,y,cz-.35,s,.055,s*.62,c,.15,.3,.12);
 // 左右两丛水草，长短、明暗和倾斜方向都错开。
 for(const [x,y,z,w,h,d,c,rz] of [
  [17.73,1.45,cz-.06,.085,.55,.15,0x2ba78a,-.19],[17.85,1.48,cz-.045,.085,.63,.145,0x4ec37b,.07],[17.98,1.43,cz-.04,.085,.5,.155,0x85d762,.21],[18.1,1.385,cz-.055,.085,.41,.14,0x2ca58e,-.13],[17.63,1.33,cz-.075,.085,.32,.155,0x58c987,.36],
  [20.25,1.44,cz-.06,.085,.56,.15,0x34ae8b,.2],[20.11,1.39,cz-.05,.085,.44,.14,0x76d366,-.12],[20.4,1.47,cz-.04,.085,.63,.15,0x2da68a,.09],[20.54,1.35,cz-.065,.085,.33,.15,0x66cf88,.35],[19.63,1.33,cz-.085,.085,.27,.13,0x55c77e,.12],[19.51,1.325,cz-.07,.085,.25,.13,0x8ad966,-.2]])B(x,y,z,w,h,d,c,0,0,rz);
 // 四尾金鱼：橙色、金黄、珊瑚红和一只小的，都有尾鳍、背鳍和亮眼睛。
 function fish(x,y,z,s,dir,c,fin){
  L(x,y,z,.335*s,.17*s,.125*s,c);
  L(x-dir*.183*s,y+.042*s,z,.158*s,.112*s,.068*s,fin,0,0,-dir*.37);
  L(x-dir*.183*s,y-.018*s,z,.158*s,.112*s,.068*s,fin,0,0,dir*.37);
  L(x-dir*.018*s,y+.079*s,z,.155*s,.102*s,.056*s,fin,0,0,-dir*.22);
  L(x+dir*.018*s,y-.055*s,z-.008,.19*s,.075*s,.076*s,0xffe3a4);
  L(x+dir*.103*s,y+.03*s,z-.061*s,.067*s,.072*s,.03*s,0xffffff);
  L(x+dir*.116*s,y+.03*s,z-.075*s,.035*s,.04*s,.018*s,0x25243f);
 }
 fish(cx-1.02,1.565,cz-.325,.94,1,0xff8c3e,0xffb650);
 fish(cx+.14,1.675,cz-.325,.79,-1,0xffb63f,0xffd86a);
 fish(cx+.9,1.41,cz-.33,.86,1,0xff7364,0xffb56b);
 fish(cx-.33,1.33,cz-.31,.61,-1,0xffa64c,0xffd06d);
 for(const [x,y,s] of [[cx-.76,1.685,.11],[cx-.71,1.75,.085],[cx-.68,1.805,.07],[cx+.28,1.785,.1],[cx+.32,1.838,.075],[cx+1.08,1.53,.095],[cx+1.13,1.59,.07],[cx-.17,1.43,.075]])B(x,y,cz-.29,s,s*.82,s*.9,0xe3fbff,.28,x*3+y*5,.42);
 // 深蓝的缸顶灯罩与薄荷色灯条。
 B(cx+.91,2.005,cz+.01,.94,.13,.6,0x28365d);
 B(cx+.91,1.985,cz-.295,.58,.045,.025,0x8ee8f1);
}

// 东北角卫生角：薄荷矮柜、叠毛巾、洗手液、黄色水桶、拖把和扫帚，后面升起圆角柱。
function cbHygiene(k){
 const {B,C,L,label}=k;
 cbColumn(k,20.16,-11.91,.39,3.82,0xffd7a6,CB.mintDeep,0x4eaa9a);
 const cx=19.55,cz=-12.02;
 B(cx,.07,cz,2.26,.14,.72,0x2e8f83);
 B(cx,.7,cz,2.30,1.24,.78,0x4fb69e);
 B(cx,1.37,cz,2.36,.12,.84,0xffd18c);
 for(const s of [-1,1]){
  B(cx+s*.555,.69,cz+.4,.995,.93,.065,s<0?0x76d4ba:0x84dcc5);
  B(cx+s*.555,.69,cz+.434,.9,.82,.018,s<0?0x6bcdb2:0x79d6bc);
  B(cx+s*.088,.69,cz+.458,.06,.245,.038,0xfff0c4);
  L(cx+s*.088,.81,cz+.48,.052,.052,.032,0xfff9dc);
 }
 // 台面的叠毛巾、按压瓶和湿巾筒。
 B(18.99,1.473,-12.02,.54,.075,.35,0x8ad8f0,0,.04,.025);B(18.985,1.544,-12.02,.53,.075,.34,0xffd36d,0,-.05,-.02);B(18.98,1.611,-12.02,.5,.07,.32,0xff9da8,0,.035,.04);
 C(19.55,1.585,-11.985,.18,.31,.18,0x96dff2);C(19.55,1.748,-11.985,.085,.065,.085,0xfff6dd);B(19.585,1.781,-11.985,.15,.052,.065,0xfff6dd);
 C(20.23,1.555,-11.99,.245,.25,.22,0xbda8ec);C(20.23,1.691,-11.99,.265,.045,.24,0xfff6e5);L(20.23,1.648,-11.875,.12,.12,.035,0xfff6e5);
 // 地上的水桶、拖把头、拖把杆和小簸箕。
 C(19.0,.268,-11.01,.51,.4,.51,0xffd14c);C(19.0,.474,-11.01,.59,.075,.59,0xffe788);C(19.0,.501,-11.01,.47,.035,.47,0x69c4df);
 for(const [x,y,z,s,c] of [[18.81,.502,-10.97,.09,0xf3fdff],[18.97,.513,-10.92,.065,0xf3fdff],[19.15,.505,-10.99,.075,0xf3fdff]])L(x,y,z,s,s*.8,s,c);
 B(20.36,.772,-10.88,.074,1.45,.074,0xc98a50,-.118,0,.03);
 L(20.355,.118,-10.783,.33,.15,.28,0xff9ca8);L(20.24,.115,-10.8,.2,.125,.23,0xffb1b6);L(20.46,.115,-10.79,.2,.125,.23,0xffb1b6);
 B(19.58,.04,-10.91,.39,.075,.29,0x64bddb,0,.24,.04);B(19.58,.087,-10.91,.32,.04,.21,0x91dff0,0,.24,.04);
 L(19.77,.075,-10.8,.16,.12,.16,0x399fc4);
 // 墙上木框绿底小牌，字在柱子左侧不被挡。
 B(18.9,2.6,-12.305,1.64,.66,.19,CB.wood);B(18.9,2.6,-12.195,1.48,.52,.09,CB.green);
 label('卫生角',18.9,2.6,-12.143,1.36,.36,CB.green,0xfff6d8);
}

// 北侧开放展示架：奶油黄木框、奖杯、绘本、手作星球和一小盆绿植。
function cbDisplay({B,C,L,shade}){
 const x=14.3,z=-9.1,H=2.12,wood=0xe8ae67,light=0xf8cb86,back=0xffdfad;
 shade(x,z+.05,3.02,1.58);
 B(x,.085,z,2.26,.17,.88,0xb8794a);
 B(x,.19,z,2.34,.08,.94,wood);
 B(x,.55,z+.39,2.34,1.02,.07,wood);
 B(x,1.06,z-.36,2.31,2.02,.085,back);
 for(const s of [-1,1])B(x+s*1.135,1.09,z,.13,1.98,1.0,wood);
 B(x,.88,z,2.17,.075,.9,light);
 B(x,1.47,z,2.17,.075,.9,light);
 B(x,H-.055,z,2.4,.11,1.0,0xf3bd75);
 B(x,H+.006,z-.03,2.24,.022,.82,0xffd391);
 function cup(cx,bottom,cz,s,color,hi,base=0x365a78){
  B(cx,bottom+.035*s,cz,.275*s,.07*s,.19*s,base);
  B(cx,bottom+.078*s,cz,.21*s,.04*s,.155*s,hi);
  C(cx,bottom+.155*s,cz,.095*s,.18*s,.095*s,color);
  L(cx,bottom+.29*s,cz,.275*s,.255*s,.195*s,color);
  for(const d of [-1,1])B(cx+d*.145*s,bottom+.29*s,cz,.06*s,.112*s,.088*s,hi,0,0,d*.32);
  B(cx,bottom+.412*s,cz,.095*s,.1*s,.11*s,hi,0,.65,.08);
  B(cx,bottom+.302*s,cz-.093*s,.11*s,.035*s,.025*s,hi);
 }
 // 下层：金杯、叠书、手绘小星球、银杯。
 cup(13.56,.232,-8.98,1.06,0xffc94f,0xffedaa);
 B(14.08,.263,-8.99,.46,.066,.31,0xff8d9d,0,.05,.035);B(14.09,.321,-8.99,.42,.058,.28,0xffd46a,0,-.07,-.03);B(14.08,.373,-8.99,.37,.045,.25,0x70c6e6,0,.045,.04);
 C(14.72,.292,-8.99,.22,.125,.18,0xff9a71);L(14.72,.466,-8.99,.285,.285,.235,0x68c8d7);B(14.635,.515,-9.065,.13,.085,.06,0x8fd87f,.15,.2,.28);B(14.79,.425,-9.064,.15,.075,.06,0x58b89d,.1,.2,-.25);B(14.72,.466,-8.864,.19,.07,.06,0x4baec5,.18,.15,.2);
 cup(15.15,.232,-8.985,.86,0xc6d5e9,0xffffff,0x405679);
 // 上层：小号金杯、彩虹叠叠乐、橙色盆栽和绘本。
 cup(13.62,.919,-8.98,.87,0xffcd58,0xfff0b0);
 for(let j=0;j<4;j++)C(14.29,.919+.058+j*.09,-8.98,.40-j*.065,.09,.27-j*.035,[0xff8d95,0xffd269,0x7fd6b1,0x80c9e9][j]);
 B(14.29,.919+.438,-8.98,.105,.12,.105,0xfff1a8,0,.6,.1);
 C(14.88,.919+.1,-8.99,.225,.2,.21,0xff9a71);C(14.88,.919+.187,-8.99,.245,.04,.23,0xffb994);
 for(const [dx,dy,dz,s,c] of [[-.075,.02,0,.2,0x59be80],[.08,.035,.008,.185,0x82d36d],[0,.105,.005,.215,0x4bb68a]])B(14.88+dx,.919+.22+dy,-8.99+dz,s,s*.95,s*.8,c,.2,dx*4,.25+dx*2);
 B(15.12,1.009,-8.985,.05,.18,.26,0x8dce88,0,.12,-.03);B(15.19,1.01,-8.97,.05,.185,.26,0xffd069,0,-.1,-.08);B(15.255,1.006,-8.985,.048,.18,.26,0xf28bb0,0,.06,.08);
 // 第三层（1.51 米起）：小奖杯、叠放的科学绘本和一颗彩色黏土行星。
 cup(13.62,1.508,-8.985,.72,0xffcd58,0xfff0b0);
 B(14.05,1.537,-8.99,.41,.06,.29,0x8ad7bf,0,.06,.035);B(14.07,1.589,-8.99,.37,.055,.26,0xff9cae,0,-.07,-.03);B(14.055,1.636,-8.99,.31,.045,.22,0xffd36a,0,.04,.04);
 C(14.76,1.573,-8.985,.18,.125,.18,0xffa877);L(14.76,1.692,-8.985,.255,.25,.215,0xb6a5ec);B(14.71,1.72,-9.05,.105,.07,.05,0xffd76e,.25,.2,.3);B(14.82,1.676,-9.05,.09,.065,.05,0x7ed9c4,.25,.2,-.25);
 B(15.16,1.545,-8.985,.29,.075,.27,0x7bc9e0,0,.09,.03);B(15.14,1.593,-8.985,.25,.068,.23,0xfff0cf,0,-.05,-.03);
 // 高柜顶上仍放画册和一颗小星星，整组陈列柜高约 2.3 米。
 B(13.78,H+.038,z-.03,.57,.07,.39,0xff8d9d,0,.07,.035);B(13.82,H+.096,z-.03,.49,.055,.34,0xffd36d,0,-.09,-.03);
 B(13.77,H+.153,z-.03,.115,.13,.115,0xfff2b0,.1,.6,.15);
 B(14.93,H+.034,z-.02,.45,.066,.31,0x78c7df,0,-.08,.04);
}

// 中部与东部错开摆放的成组大件：胡桃木参考书墙、米白绘本柜、薄荷/珊瑚色书塔、蜜桃色双面书墙和彩色储物柜岛。
function cbFeatureShelves(k){
 const {B,C,L,plant,shade}=k;
 const rgb=(c,f)=>((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)));
 // A：西北区博学书墙，盖住资料缺口又留出讲台与黑板通路。
 cbBookcase(k,-13.55,-9.45,3.2,1.2,0,401,{h:2.10,rows:4,top:.11,base:.21,wood:0xcd8851,dark:0x955a3d,light:0xe9ad68,back:0x9f6042,bookWidth:.096,bookDepth:.39});
 plant(-14.62,-9.47,.30,2.129);
 B(-12.72,2.164,-9.49,.6,.066,.41,0x63b7df,0,.06,.025);B(-12.7,2.221,-9.49,.54,.06,.36,0xffd36b,0,-.07,-.025);B(-12.71,2.273,-9.49,.47,.05,.3,0xff96a8,0,.04,.04);
 // F：北部中间米白绘本柜，位于黑板右前方偏左处，不挡黑板字。
 cbBookcase(k,-1.5,-7.5,3.2,1.2,0,411,{h:2.10,rows:4,top:.11,base:.21,wood:0xd8a773,dark:0xa97654,light:0xf1d4a4,back:0xbb8b69,bookWidth:.095,bookDepth:.39});
 plant(-.72,-7.47,.30,2.129);
 B(-2.76,2.162,-7.49,.56,.066,.4,0xb49be6,0,.06,.03);B(-2.74,2.217,-7.49,.5,.06,.35,0x7bd5bd,0,-.07,-.03);
 // C、D：南侧的书塔向室内转身，一冷一暖，分别挨着阅读角和东南出口。
 cbBookcase(k,-3.6,8.75,2.0,1.3,Math.PI,421,{h:2.08,rows:4,top:.105,base:.21,wood:0x61b9a6,dark:0x3c968b,light:0xa8e6d5,back:0x79c9bc,bookWidth:.091,bookDepth:.4});
 plant(-4.15,8.73,.28,2.109);
 cbBookcase(k,17.5,8.6,2.0,1.3,Math.PI,425,{h:2.08,rows:4,top:.105,base:.21,wood:0xefaa8d,dark:0xcf806d,light:0xffd2b5,back:0xf4b69b,bookWidth:.091,bookDepth:.4});
 plant(17.98,8.72,.30,2.109);
 // 两座朝北书塔的南侧背板也做成儿童画展板，从南侧看不是空柜背。
 B(-4.06,1.38,9.386,.68,.83,.014,0xfff7df);B(-4.06,1.38,9.391,.54,.66,.012,0xff9bb4);
 B(-4.06,1.57,9.396,.54,.24,.008,0xffd976);B(-4.2,1.28,9.396,.14,.18,.008,0xff8a80);B(-3.91,1.25,9.396,.16,.12,.008,0x7bcf90);
 B(-3.22,1.29,9.386,.55,.64,.014,0xfff1d6);B(-3.22,1.29,9.391,.42,.5,.012,0x70bddd);B(-3.28,1.19,9.396,.2,.16,.008,0xfff5cc);B(-3.14,1.38,9.396,.12,.12,.008,0xffd36f);
 B(-3.62,1.91,9.386,.55,.15,.014,0xfff0b5);B(-3.67,1.98,9.397,.15,.19,.006,0xff8d9b);B(-3.55,1.99,9.397,.15,.19,.006,0xffc95e);
 B(17.5,1.34,9.236,1.12,.98,.012,0xfff7e4);
 for(let j=0;j<5;j++)B(17.5,1.02+j*.105,9.24,1.0-j*.13,.072,.01,[0xff8d9d,0xffb66c,0xffdf70,0x84d392,0x76c8eb][j]);
 B(16.96,.97,9.24,.22,.13,.01,0xffffff);B(18.04,.97,9.24,.22,.13,.01,0xffffff);
 B(17.5,1.68,9.24,.78,.06,.01,0x8dccd7);B(17.5,1.58,9.24,.56,.055,.01,0xd1a8e5);
 // G：讲台正南、红按钮西北的蜜桃木双面书墙，两排学生正对的两面都能取书。
 for(const [zz,rot,seed] of [[4.75,0,441],[3.85,Math.PI,442]])cbBookcase(k,-.3,zz,3.8,.9,rot,seed,{h:2.08,rows:4,top:.1,base:.2,wood:0xe2a15d,dark:0xae7149,light:0xf8c480,back:0xcb8860,bookWidth:.095,bookDepth:.4});
 // B：全教室最大的双面书墙，4.6 米长、高过人头，北面和南面的书脊不同。
 cbBookcase(k,3.8,.7,4.6,1.1,0,431,{h:2.08,rows:4,top:.1,base:.2,wood:0xd08b52,dark:0x975c3e,light:0xecac65,back:0xaa6c4b,bookWidth:.099,bookDepth:.45});
 cbBookcase(k,3.8,-.4,4.6,1.1,Math.PI,432,{h:2.08,rows:4,top:.1,base:.2,wood:0xd08b52,dark:0x975c3e,light:0xecac65,back:0xaa6c4b,bookWidth:.099,bookDepth:.45,books:[CB.books[3],CB.books[6],CB.books[1],CB.books[0],CB.books[4],CB.books[2],CB.books[7],CB.books[5]]});
 // W：西窗与入口之间的天蓝色窄高书柜，朝东开口，把西侧长走廊拦成可绕的几段。
 cbBookcase(k,-18.2,3.3,2.6,1.4,Math.PI/2,451,{h:2.08,rows:4,top:.105,base:.21,wood:0x70b7d5,dark:0x4b8fa9,light:0xa9dfef,back:0x86c8df,bookWidth:.092,bookDepth:.42});
 plant(-18.24,2.58,.30,2.109);
 lockerIsland(15,.13);
 function lockerIsland(cx,cz){
  const w=3.98,d=1.30,H=1.90,wood=0xefb06b,cols=[0x75c8e9,0xffd16e,0xffa097,0x7ad9bb];
  shade(cx,.03,w+.5,d+.88);
  B(cx,.095,cz,3.94,.19,1.28,0x346e80);
  B(cx,1.045,cz,w,H,d,wood);
  B(cx,2.035,cz,4.04,.105,1.36,0xd89458);
  for(let i=0;i<4;i++){
   const x=cx+(i-1.5)*1.0,c=cols[i];
   B(x,1.12,cz+.662,.90,1.65,.06,c);
   B(x,1.12,cz+.695,.77,1.48,.022,rgb(c,1.12));
   for(let j=0;j<3;j++)B(x,1.77+j*.095,cz+.708,.56,.043,.016,rgb(c,.47));
   B(x+.33,1.01,cz+.691,.064,.29,.05,0xffe69b);
   B(x-.195,1.54,cz+.697,.32,.17,.02,0xfff8ea);
   B(x-.195,1.54,cz+.71,.16,.07,.012,[0xef6a69,0xf7b84b,0x57b7e8,0x53b99a][i]);
  }
  // 朝北的背面也不留白：六块彩绘板做成走廊展板。
  const art=[0xffa095,0xffd36e,0x77cbe3,0x8bd69c,0xb9a4ea,0xff9fbd];
  for(let j=0;j<6;j++){const x=cx+(j-2.5)*.59,hh=1.12+.1*Math.sin(j*1.7);B(x,1.05,cz-.665,.5,hh,.025,art[j]);B(x,1.05+hh*.22,cz-.68,.25,.15,.015,rgb(art[j],.72));}
  // 柜顶的盆栽和收纳篮，也是真实放在碰撞箱里的摆设。
  plant(cx-1.26,cz+.03,.32,2.09);
  B(cx+.55,2.23,cz,.63,.28,.54,0xff9e8f,0,.05,.025);B(cx+.55,2.342,cz,.65,.07,.56,0xffd27d,0,.05,.025);
  B(cx+1.23,2.207,cz,.5,.235,.48,0x7bcee5,0,-.06,-.03);
 }
}

// 窗外的教学楼主楼与钟楼：暖奶油墙、陶土瓦顶、分层面包式塔檐、象牙面圆钟和金色塔尖。
// 钟楼总高约 33.8 米；紧邻的两翼居民楼压到 15.6–16.2 米，约为一倍关系。
function cbSchoolClock({B,C,L}){
 const bx=-56,bz=0,bh=9.6,bw=10,bd=22;
 // 三叠式主楼屋顶，檐口伸出、有屋脊。
 B(bx,.48,bz,bw+.16,.96,bd+.16,0xe6c5a3);
 B(bx,bh/2,bz,bw,bh,bd,0xffe2b8);
 B(bx,3.42,bz,bw+.13,.24,bd+.13,0xf4d4a5);B(bx,6.44,bz,bw+.13,.22,bd+.13,0xefd0a0);
 B(bx,bh+.22,bz,bw+.92,.44,bd+.95,0xd47d68);
 B(bx,bh+.72,bz,bw+.22,.62,bd-.85,0xe5967e);
 B(bx,bh+1.14,bz,bw-2.8,.32,bd-4.4,0xf1ad92);
 // 主楼东立面三排教室窗，中间一排两侧成片亮灯，约三成。
 const front=bx+bw/2+.015,darkW=[0x6686aa,0x7897b5],warmW=[0xffdd88,0xffe9a9];
 for(let r=0;r<3;r++)for(let j=0;j<15;j++){
  const zz=-9.1+j*1.3,lit=(r===1&&(j<5||j>10))||(r===0&&j%6===3)||(r===2&&j===7);
  const col=lit?warmW[(j+r)%2]:darkW[(j+2*r)%2];
  B(front,2.12+r*2.98,zz,.06,1.24,.7,col);
  B(front+.04,1.48+r*2.98,zz,.08,.1,.82,0xfff1d5);
 }
 // 塔身、底座、转角壁柱、层间线脚。
 const tx=-51.5,tz=0,tw=7,td=7,th=25.4,face=tx+tw/2;
 B(tx,1.04,tz,tw+.30,2.08,td+.30,0xf0d0a3);
 B(tx,th/2,tz,tw,th,td,0xffe9c5);
 for(const s of [-1,1]){
  B(face+.085,12.45,tz+s*(td/2-.25),.26,23.3,.48,0xfff2d7);
  B(tx+tw/2-.12,12.45,tz+s*(td/2+.08),.3,23.3,.22,0xf8d9b0);
 }
 for(const y of [6.05,12.7,17.55,24.42])B(tx,y,tz,tw+.28,.23,td+.28,y===24.42?0xf1b07f:0xf1d3a6);
 B(tx,25.16,tz,tw+1.08,.24,td+1.08,0xd98069);
 // 塔身下两层瘦高拱窗与正门。
 for(let r=0;r<2;r++)for(let j=-1;j<=1;j++){
  const lit=(r===1&&j!==0)||r===0&&j===1,u=lit?0xffd985:0x668bb1;
  B(face+.018,8.15+r*5.1,j*1.82,.06,2.4,1.02,u);
  B(face+.054,7.48+r*5.1,j*1.82,.08,.11,1.19,0xfff2d9);
  B(face+.03,8.2+r*5.1,j*1.82,.07,1.6,.28,rgb(u,.68));
 }
 B(face+.02,1.93,0,.075,2.68,1.72,0x286f78);B(face+.066,1.32,0,.08,.15,1.86,0xffd68a);
 // 大钟：陶土外圈、金色内圈、象牙表盘、十二个立体时标、长短指针和中心轴。
 const cy=21.25,cz=0,faceX=face+.015;
 C(faceX+.06,cy,cz,4.62,.25,4.62,0xd4826b,0,0,Math.PI/2);
 C(faceX+.175,cy,cz,4.08,.20,4.08,0xffd05c,0,0,Math.PI/2);
 C(faceX+.315,cy,cz,3.71,.14,3.71,0xfffbeb,0,0,Math.PI/2);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6,major=j%3===0,rr=1.48;
  B(faceX+.43,cy+Math.cos(a)*rr,cz-Math.sin(a)*rr,.06,major?.21:.135,major?.105:.085,0x34536d,-a,0,0);
 }
 const hand=(len,angle,off,thick,col)=>{const dy=Math.cos(angle)*len/2,dz=Math.sin(angle)*len/2;B(faceX+.50,cy+dy,cz+dz,thick,len,.13,col,angle,0,0)};
 hand(1.62,.56,.01,.105,0x2d4b66); // 分针斜指右上
 hand(1.07,-.73,.01,.13,0x2d4b66);  // 时针斜指左上
 C(faceX+.54,cy,cz,.58,.13,.58,0x2d4b66,0,0,Math.PI/2);
 C(faceX+.60,cy,cz,.31,.085,.31,0xffd05c,0,0,Math.PI/2);
 // 塔冠五重陶土色收分屋面和金色尖顶。
 B(tx,26.03,tz,7.34,1.42,7.34,0xd87e67);
 B(tx,27.29,tz,6.05,1.12,6.05,0xe28b73);
 B(tx,28.42,tz,4.72,1.02,4.72,0xea9980);
 B(tx,29.40,tz,3.38,.94,3.38,0xf1a68b);
 B(tx,30.25,tz,2.02,.82,2.02,0xf7b397);
 C(tx,32.02,tz,.66,3.35,.66,0xffd05c);
 C(tx,31.48,tz,1.02,.20,1.02,0xf4b045);
 L(tx,33.57,tz,.58,.58,.58,0xffdf74);
 C(tx,33.94,tz,.14,.58,.14,0xffe68a);
 function rgb(c,f){return((Math.min(255,Math.round(((c>>16)&255)*f))<<16)|(Math.min(255,Math.round(((c>>8)&255)*f))<<8)|Math.min(255,Math.round((c&255)*f)))}
}

// ===== 新配方场景：天空、城市、北窗外的钟楼主角 ===== 
function cbCity(k){
 const {B,C,K,L,O,at,glow,dome}=k,q=recipes(k),pi=Math.PI;
 dome([[0,0xd8f0ff],[.35,0x9fd8ff],[1,0x58a8ee]]);
 const sky=0xc4e4fb,lit=0xfff0b8,cols=[0xe39a86,0x8fb0dc,0xe6c27a,0xa5c9a0],farCols=[0xa9b4dc,0xb9a9d6];
 // 近一圈中层楼：离开窗8米，四色轮换、成片暖窗；高度错开并留出天空缺口。
 const near=[
  [-17,-25.8,0,14,15.4,10,0], [16.1,-25.3,0,15,13.6,10,1],
  [34.2,-8.2,0,11,17.0,13,2], [34.6,8.8,0,11,14.4,13,3],
  [-11,25.9,0,16.5,15.0,10,1], [11.8,26.1,0,15,17.2,10,2],
  [-35.5,-19.8,0,15,15.6,9,3], [-35.5,19.8,0,15,17.4,9,0],
 ];
 for(const [x,z,yaw,w,h,d,i] of near){const sides=[z<0?0:2,x<0?1:3];q.tower(x,z,yaw,w,h,d,cols[i],{far:.14+(i%3)*.018,sky,lit,seed:11+i,sides})}
 // 远一圈塔楼：更高、更淡；北面让出钟楼两侧，不挡主角。
 const far=[
  [-34,-43.5,0,12,22,11,0],[-12.4,-46.2,0,11.6,24.5,11,1],[13.2,-45.4,0,12,27.5,11,2],[35,-42.8,0,11.5,23,11,3],
  [53.5,-19,0,10.5,23,11,0],[54,-6,0,10.5,28,10,1],[53,7,0,10.5,22,11,2],[54,20.5,0,10.5,26,10,3],
  [-36,42.2,0,12,23.5,11,0],[-21,44.4,0,11.5,27,10.5,1],[-5,44.8,0,11,22.5,11,2],[11,45.4,0,12,29,11,3],[27,43.3,0,11,24,10.5,0],[42.3,41.2,0,10.5,21,10.5,1],
  [-53.2,-17.6,0,10.5,22.5,9.5,2],[-53.6,-6.0,0,10.2,28,9,3],[-53.0,6.0,0,10.2,24.5,9.2,0],[-53.6,18.1,0,10.4,26,9.4,1],
 ];
 for(let i=0;i<far.length;i++){const [x,z,yaw,w,h,d,c]=far[i],side=Math.abs(z)>Math.abs(x)?(z<0?0:2):(x<0?1:3);q.tower(x,z,yaw,w,h,d,farCols[i%2],{far:.35+[0,.08,.03,.1,.06,.04][i%6],sky,lit,seed:31+i,sides:[side]})}
 // 主角：正北窗外26米（z=-38.5）的6×24×6钟楼，四角白柱，四面18米高圆钟，青绿尖顶。
 const tx=0,tz=-12.5-26,dark=0x34354f,white=0xfff8e7;
 B(tx,12,tz,6,24,6,0xc9705a);
 for(const sx of [-1,1])for(const sz of [-1,1]){
  B(tx+sx*2.98,12.2,tz+sz*2.98,.68,24.4,.68,white);
  B(tx+sx*2.98,.38,tz+sz*2.98,.88,.76,.88,0xffead0);
  B(tx+sx*2.98,24.03,tz+sz*2.98,.9,.3,.9,0xffead0);
 }
 for(const y of [5.25,11.25,16.9,23.0]){
  B(tx,y,tz+3.045,6.08,.18,.09,0xf0c2a6);B(tx,y,tz-3.045,6.08,.18,.09,0xf0c2a6);
  B(tx+3.045,y,tz,.09,.18,6.08,0xf0c2a6);B(tx-3.045,y,tz,.09,.18,6.08,0xf0c2a6);
 }
 // 朝南、朝北的一面。
 for(const s of [1,-1]){
  const zf=tz+s*3.06;
  C(tx,18,zf,3.4,.18,3.4,white,pi/2,0,0);
  O(tx,18,zf+s*.09,3.9,.42,dark,0,0,0);
  C(tx,18,zf+s*.065,.26,.1,.26,0xffd36b,pi/2,0,0);
  B(tx,18.55,zf+s*.075,.16,1.24,.07,dark);B(tx+.41,18.03,zf+s*.075,.94,.16,.07,dark);
 }
 // 朝东、朝西的一面。
 for(const s of [1,-1]){
  const xf=tx+s*3.06;
  C(xf,18,tz,3.4,.18,3.4,white,0,0,pi/2);
  O(xf+s*.09,18,tz,3.9,.42,dark,0,pi/2,0);
  C(xf+s*.065,18,tz,.26,.1,.26,0xffd36b,0,0,pi/2);
  B(xf+s*.075,18.55,tz,.07,1.24,.16,dark);B(xf+s*.075,18.03,tz-s*.41,.07,.16,.94,dark);
 }
 // 钟楼下方的竖向长窗，让塔身有尺度。
 for(const y of [7.6,13.2])for(const x of [-1.55,1.55]){
  B(x,y,tz+3.025,1.15,3.25,.08,0x438597);B(x,y+.2,tz+3.07,1.05,2.9,.06,y>10?0xffdf91:0x4e9cac);
  B(x,y,tz-3.025,1.15,3.25,.08,0x438597);B(x+3.025,y,tz,1.15,3.25,.08,0x438597);B(x-3.025,y,tz,1.15,3.25,.08,0x438597);
 }
 K(tx,28.25,tz,8.35,8.5,8.35,0x3f7d78);
 C(tx,32.56,tz,.32,.22,.32,0xffd36b);L(tx,32.82,tz,.54,.54,.54,0xffdf74);
}

// 仅贴在地砖上的装饰，不参与碰撞：一条从西绿门弯到南绿门的 S 形暖陶色拼砖主路，以及斜照进西窗的阳光条。
function cbFloorDecor({B}){
 const way=[[-20.95,0],[-19.35,.02],[-18.05,.24],[-16.75,.78],[-15.25,1.28],[-13.55,1.68],[-11.9,2.02],[-10.15,2.16],[-8.45,2.16],[-6.65,2.15],[-4.95,2.25],[-3.6,3.02],[-3.22,4.32],[-3.08,5.42],[-1.92,6.36],[-.48,6.72],[.95,6.55],[1.86,5.95],[3.25,5.79],[4.85,5.74],[6.05,5.38],[7.25,5.06],[8.65,5.02],[10.72,5.08],[11.24,6.1],[11.28,7.65],[11.42,9.42],[12.1,10.35],[12.92,10.98],[13,12.28]];
 for(let i=1;i<way.length;i++){
  const a=way[i-1],b=way[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ang=Math.atan2(-dz,dx),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  B(cx,.0032,cz,len+.11,.0064,1.08,i%2?0xef9f78:0xec9b74,0,ang,0);
  B(cx,.0068,cz,Math.max(.05,len+.02),.0032,.085,0xffe2ad,0,ang,0);
 }
 // 斜阳从四扇西窗落在室内地板上：每扇窗三条平行、由西向东偏南的光带。
 for(const [wz,len] of [[-9.15,2.48],[-4.35,2.48],[4.35,1.55],[9.15,2.42]]){
  const ang=-.305,co=Math.cos(ang),si=Math.sin(ang),startX=-20.22;
  for(const off of [-.47,0,.47]){
   const sx=startX,sz=wz+off*(len>2?1:.86);
   B(sx+co*len/2,.0031,sz-si*len/2,len,.0062,.285,0xfff7d9,0,ang,0);
  }
 }
}

// 两片课桌：左前与右后各七张；at 整片旋转4–8度，椅子直接调用配方 chair，木色配两种软垫。
// 两片真正占地方的课桌：左前、右后各 2 排×4 列。桌 1.35×.8、台面高 .78；列心距 2.35（净空1.0），排心距2.7（两排对坐，中间净走道1.9）。
// 每张桌上都摆摊开的书、铅笔盒和水杯；椅子照 recipe.chair 全部放大1.25倍并各自转3–8度。
function cbTwinDesks(k,q){
 const {B,C,L,at,shade}=k,wood=0xc98a52,pads=[0x7cc4b2,0xf2a65a],top=q.mix(wood,0xffffff,.26),edge=q.mix(wood,0x3a2c66,.07),legs=q.mix(wood,0x3a2c66,.14);
 const cols=[-3.525,-1.175,1.175,3.525],rows=[-2.025,.675];
 const books=[0xff8d9d,0x7cc4b2,0xf2a65a,0x6baed6,0xb49be6,0xffd36b];
 const twists=[.075,-.115,.055,.125,-.085,.105,-.06,.095];
 function bigChair(cx,cz,yaw,pad){
  const s=1.25;at(cx,cz,yaw,()=>{
   for(const a of [-1,1])for(const b of [-1,1])B(a*.2*s,.22*s,b*.19*s,.09*s,.44*s,.09*s,wood);
   B(0,.46*s,0,.54*s,.09*s,.52*s,wood);B(0,.53*s,.01*s,.47*s,.08*s,.45*s,pad);
   for(const a of [-1,1])B(a*.21*s,.8*s,-.24*s,.09*s,.66*s,.09*s,wood,-.1);
   for(const y of [.82,1.04])B(0,y*s,-.27*s,.5*s,.15*s,.075*s,y>1?pad:wood,-.1);
   shade(0,0,.85*s,.82*s);
  });
 }
 function cluster(cx,cz,yaw,seed){
  const co=Math.cos(yaw),si=Math.sin(yaw);
  at(cx,cz,yaw,()=>{
   let i=0;
   for(let r=0;r<2;r++)for(const x of cols){
    const z=rows[r],dir=r===0?1:-1,idx=i+seed*3,color=books[idx%books.length],yawTilt=((idx%5)-2)*.055;
    // 厚实桌面与倒角、粗桌腿、桌肚。
    B(x,.7375,z,1.35,.085,.8,q.tone(top,i+seed));B(x,.772,z,1.295,.024,.748,q.mix(top,0xffffff,.3));
    B(x,.672,z,1.23,.075,.69,edge);
    for(const sx of [-1,1])for(const sz of [-1,1])B(x+sx*.565,.35,z+sz*.315,.105,.70,.105,legs);
    B(x,.565,z,.86,.2,.48,r%2?q.mix(0x7cc4b2,wood,.42):q.mix(0xf2a65a,wood,.34));
    B(x+.2*dir,.645,z+.371,.18,.045,.045,0xffe6a8);
    // 摊开的书：彩色封皮、两叠米白书页、中间书脊，略微斜放。
    const bx=x-.13*dir,bz=z+.045*dir;
    B(bx,.793,bz,.63,.026,.42,color,yawTilt,.025,.035);
    B(bx-.146,.817,bz+.008,.276,.033,.375,0xfff7df,yawTilt,.03,-.025);
    B(bx+.146,.817,bz+.008,.276,.033,.375,0xfffbea,yawTilt,.03,.025);
    B(bx,.83,bz+.009,.025,.028,.38,q.mix(color,0x3a2c66,.22),yawTilt,0,0);
    for(let l=0;l<3;l++){B(bx-.16,.837,bz+.009+(l-1)*.078,.19,.009,.018,q.mix(color,0x3a2c66,.22),yawTilt,0,0);B(bx+.16,.837,bz+.009+(l-1)*.078,.19,.009,.018,q.mix(color,0x3a2c66,.22),yawTilt,0,0)}
    // 铅笔盒（有拉链色边和两支短铅笔）。
    const px=x+.37*dir,pz=z+.145*dir,pc=[0x7cc4b2,0xf2a65a,0xff93a2,0x86bfdf][idx%4];
    B(px,.823,pz,.295,.086,.16,pc,0,0,.025*dir);B(px,.87,pz,.24,.022,.142,q.mix(pc,0xffffff,.35),0,0,.025*dir);B(px,.845,pz+.083*dir,.2,.022,.025,q.mix(pc,0x3a2c66,.3),0,0,0);
    B(px+.24*dir,.808,pz+.05*dir,.24,.035,.04,0xffd36b,.25*dir,.03,.04);B(px+.275*dir,.816,pz-.015*dir,.22,.035,.04,0xff8e9e,.08*dir,.02,-.03);
    // 水杯：有杯盖、杯垫和淡色杯套。
    const wx=x+.47*dir,wz=z-.195*dir,wc=[0x71c7e6,0xffd36d,0xff9c99,0x8dd9b8][(idx+1)%4];
    C(wx,.796,wz,.215,.036,.215,q.mix(wc,0xffffff,.4));C(wx,.895,wz,.158,.21,.158,wc);C(wx,.895,wz,.166,.092,.166,0xfff8e8);C(wx,1.008,wz,.174,.034,.174,0xfff8e8);B(wx,.87,wz+.082,.034,.085,.022,q.mix(wc,0xffffff,.5));
    i++;
   }
  });
  let i=0;for(let r=0;r<2;r++)for(const x of cols){
   const z=rows[r],dir=r===0?1:-1,wx=cx+co*x+si*z,wz=cz-si*x+co*z;
   bigChair(wx,wz,yaw+(r===0?0:Math.PI)+twists[(i+seed)%twists.length],pads[(i+seed)%2]);i++;
  }
 }
 cluster(-14.0,7.2,-.0873,0);
 cluster(9.33,-9.91,.1047,1);
}
function cbReadingNook(k,q){
 const {B,C,L,at,shade}=k,cx=-15.0,cz=3.0;
 // 圆毯：外圈湖蓝、内圈浅蓝，另有浅色花边圆心。
 C(cx,.009,cz,3.6,.02,3.6,0x6fb7d8);
 C(cx,.022,cz,2.72,.012,2.72,0x9bd8ed);
 C(cx,.031,cz,1.66,.012,1.66,0x6fb7d8);
 C(cx,.039,cz,.56,.012,.56,0xffecb7);
 for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=1.32;C(cx+Math.cos(a)*rr,.036,cz+Math.sin(a)*rr,.2,.012,.2,i%2?0xfff6da:0xffd36f)}
 const woods=0xd59b64,honey=q.mix(woods,0xffffff,.22);
 q.bookcase(-15.0,.45,12*Math.PI/180,4.4,2.3,woods,[0xff8f91,0xf7bf51,0x6fb9dc,0x83cb88,0xa993df,0xf291b0,0xf4d98e]);
 q.bookcase(-12.62,1.24,Math.PI/2,2.4,1.1,q.mix(woods,0xffffff,.08),[0x6fb9dc,0xff8f91,0xf7bf51,0x83cb88,0xa993df,0xf291b0]);
 // 四个软垫：粗圆座、深色坐窝、浅色钮扣，微微错开，每只都有独立矮碰撞箱。
 const cus=[[-15.78,2.52,0xffd36d,0xf2a65a],[-14.28,2.42,0x7cc4b2,0x4fae9d],[-15.66,3.8,0xff9a9a,0xe97580],[-14.32,3.76,0xbda8ec,0x9482d1]];
 for(const [x,z,c,d] of cus){
  C(x,.055,z,.69,.11,.69,d);C(x,.135,z,.66,.19,.66,c);C(x,.232,z,.55,.03,.55,q.mix(c,0xffffff,.28));C(x,.255,z,.12,.036,.12,d);
 }
}

// 中部偏东：移动黑板后侧是2.4米高的绿植岛，石边改为木边色，三丛剑叶和花朵高过人；大小、间距与读书角不同。
function cbGardenScreen(k,q){
 q.island(10.2,2.7,3.2,2.3,{stone:0xe0a35c,leaf:[0x2f8f62,0x4fb06a,0x8bcf5a],flower:0xff8a9c,h:2.4});
}

// 每扇西窗下用四层由宽到窄的暖色椭圆光斑叠出柔和边缘，不再用硬边白杠。
function cbSunbeams({C}){
 const ang=-.305,co=Math.cos(ang),si=Math.sin(ang),startX=-20.18;
 for(const [wz,len,count] of [[-9.15,2.55,3],[-4.35,2.55,3],[4.35,1.55,2],[9.15,2.45,3]]){
  for(let j=0;j<count;j++){
   const off=(j-(count-1)/2)*.47,sz=wz+off*(len>2?1:.9),cx=startX+co*len/2,cz=sz-si*len/2;
   for(const [w,c,ln,yy,th] of [[.76,0xf0bd72,len*1.06,.004,.004],[.60,0xf7ca84,len*1.02,.011,.004],[.44,0xffd18d,len*.97,.018,.004],[.30,0xffda9b,len*.92,.025,.004],[.16,0xffe1a8,len*.86,.032,.004]])C(cx,yy,cz,ln,th,w,c,0,ang,0);
  }
 }
}

// 其余错落大中小：胡桃参考柜、米白绘本柜、薄荷/珊瑚高书柜、蜜桃双面书墙、天蓝高柜、金褐报刊柜与小植物岛。
function cbAddedCabinets(k,q){
 const {B,C,L,plant,shade}=k;
 cbBookcase(k,-13.55,-9.45,3.2,1.2,0,401,{h:2.10,rows:4,top:.11,base:.21,wood:0xcd8851,dark:0x955a3d,light:0xe9ad68,back:0x9f6042,bookWidth:.096,bookDepth:.39});
 plant(-14.62,-9.47,.30,2.129);
 B(-12.72,2.164,-9.49,.6,.066,.41,0x63b7df,0,.06,.025);B(-12.7,2.221,-9.49,.54,.06,.36,0xffd36b,0,-.07,-.025);B(-12.71,2.273,-9.49,.47,.05,.3,0xff96a8,0,.04,.04);
 cbBookcase(k,-1.5,-7.5,3.2,1.2,0,411,{h:2.10,rows:4,top:.11,base:.21,wood:0xd8a773,dark:0xa97654,light:0xf1d4a4,back:0xbb8b69,bookWidth:.095,bookDepth:.39});
 plant(-.72,-7.47,.30,2.129);
 B(-2.76,2.162,-7.49,.56,.066,.4,0xb49be6,0,.06,.03);B(-2.74,2.217,-7.49,.5,.06,.35,0x7bd5bd,0,-.07,-.03);
 // 中央最宽的双面书墙：面向南北两面，两个朝向的书脊顺序不同。
 cbBookcase(k,3.3,.7,6.2,1.1,0,431,{h:2.08,rows:4,top:.1,base:.2,wood:0xd08b52,dark:0x975c3e,light:0xecac65,back:0xaa6c4b,bookWidth:.099,bookDepth:.45});
 cbBookcase(k,3.3,-.4,6.2,1.1,Math.PI,432,{h:2.08,rows:4,top:.1,base:.2,wood:0xd08b52,dark:0x975c3e,light:0xecac65,back:0xaa6c4b,bookWidth:.099,bookDepth:.45,books:[CB.books[3],CB.books[6],CB.books[1],CB.books[0],CB.books[4],CB.books[2],CB.books[7],CB.books[5]]});
 cbBookcase(k,-3.6,8.75,2.0,1.3,Math.PI,421,{h:2.08,rows:4,top:.105,base:.21,wood:0x61b9a6,dark:0x3c968b,light:0xa8e6d5,back:0x79c9bc,bookWidth:.091,bookDepth:.4});
 plant(-4.15,8.73,.28,2.109);
 cbBookcase(k,17.5,8.6,2.0,1.3,Math.PI,425,{h:2.08,rows:4,top:.105,base:.21,wood:0xefaa8d,dark:0xcf806d,light:0xffd2b5,back:0xf4b69b,bookWidth:.091,bookDepth:.4});
 plant(17.98,8.72,.30,2.109);
 for(const [zz,rot,seed] of [[4.75,0,441],[3.85,Math.PI,442]])cbBookcase(k,-.3,zz,3.8,.9,rot,seed,{h:2.08,rows:4,top:.1,base:.2,wood:0xe2a15d,dark:0xae7149,light:0xf8c480,back:0xcb8860,bookWidth:.095,bookDepth:.4});
 // 东侧偏北的窄高书柜（天蓝）和东南的金褐报刊柜。
 cbBookcase(k,15.4,-1.1,3.8,1.4,0,455,{h:2.10,rows:4,top:.105,base:.21,wood:0x70b7d5,dark:0x4b8fa9,light:0xa9dfef,back:0x86c8df,bookWidth:.094,bookDepth:.44});
 plant(14.55,-1.08,.30,2.129);
 cbBookcase(k,11.8,8.8,3.0,.82,0,513,{h:2.08,rows:4,top:.105,base:.21,wood:0xd9a25d,dark:0xa67345,light:0xf1cb88,back:0xb98455,bookWidth:.088,bookDepth:.36,books:[CB.books[2],CB.books[5],CB.books[1],CB.books[3],CB.books[4],CB.books[0],CB.books[6],CB.books[7]]});
 plant(11.07,8.78,.32,2.109);
 B(12.15,2.143,8.78,.43,.062,.57,0x8fcf76,0,.07,.035);B(12.15,2.203,8.78,.39,.06,.52,0xff98a6,0,-.08,-.035);B(12.15,2.257,8.78,.34,.055,.45,0xffdf77,0,.04,.05);
 // 中央的小植物岛：青瓷色石边、三丛宽叶，填住读书角与中央书墙之间的空档。
 q.island(-6.5,.46,2.4,1.12,{stone:0x7cc4b2,leaf:[0x2f8f62,0x4fae6b,0x94cd68],flower:0xffd36d,h:2.15});
}

// 南侧储物柜与西南书柜顶面：按组摆作业本、立书、地球仪、奖杯和小盆栽，全部落在原有柜顶，不改碰撞。
function cbCabinetTops(k){
 const {B,C,L,O,K,at,plant}=k,yHi=2.54+.0245,yLow=2.08+.003
 const stack=(x,z,yaw,y,cols)=>at(x,z,yaw,()=>{cols.forEach((c,j)=>{const w=.45*(1-.045*(j%3)),d=.34*(1-.04*((j+1)%3));B((j%2?.022:-.016),.035+j*.064,(j%3?-.012:.014),w,.065,d,c,0,(j%2?.13:-.09),0);B((j%2?.022:-.016),.061+j*.064,(j%3?-.012:.014)+.012,w*.62,.014,d*.52,0xfff1d0,0,(j%2?.13:-.09),0)})},y)
 const upright=(x,z,yaw,y,cols)=>at(x,z,yaw,()=>{const ws=cols.map((_,j)=>.048+.022*((j*3+1)%3)),tot=ws.reduce((a,b)=>a+b,0)+.012*(cols.length-1);let px=-tot/2;cols.forEach((c,j)=>{const w=ws[j],h=.235+.065*((j*5+2)%4),lean=j===cols.length-1?.11:(j%2?.025:-.02);B(px+w/2,.018+h/2,0,w,h,.245,c,0,0,lean);if(j%2===0)B(px+w/2,.018+h*.62,.127,w*.70,.04,.012,0xfff1d2,0,0,lean);px+=w+.012})},y)
 const globe=(x,z,yaw,y,s=1)=>at(x,z,yaw,()=>{C(0,.035*s,0,.24*s,.07*s,.24*s,0x8f5f43);C(0,.105*s,0,.07*s,.12*s,.07*s,0xd5a354);C(0,.165*s,0,.14*s,.04*s,.14*s,0xffd26d);L(0,.335*s,0,.335*s,.335*s,.335*s,0x4ba4da);L(.055*s,.37*s,.145*s,.12*s,.12*s,.06*s,0x73bf6a,0,.25,.3);L(-.09*s,.30*s,.142*s,.10*s,.095*s,.05*s,0x83c975,0,-.45,-.25);L(.04*s,.275*s,.155*s,.085*s,.075*s,.04*s,0x9bd384,0,.25,-.3);C(0,.545*s,0,.055*s,.07*s,.055*s,0xffcb55)},y)
 const trophy=(x,z,yaw,y,s=1)=>at(x,z,yaw,()=>{B(0,.03*s,0,.27*s,.06*s,.21*s,0x8f5a3f);B(0,.095*s,0,.18*s,.085*s,.16*s,0xba7c4d);C(0,.18*s,0,.065*s,.13*s,.065*s,0xf0b43e);C(0,.29*s,0,.165*s,.21*s,.165*s,0xffca4e);C(0,.402*s,0,.235*s,.055*s,.23*s,0xffe28b);for(const e of [-1,1])O(e*.162*s,.31*s,0,.18*s,.15*s,0xffd15c,0,0,0);L(0,.46*s,0,.115*s,.115*s,.06*s,0xfff1a6)},y)
 // 西南三段高书柜顶：每段书、绿植与奖杯/地球仪错落。
 stack(-19.02,11.86,.06,yHi,[0xff8e8e,0x7dc8ec,0xffd46c,0x9fd58a]);
 upright(-18.36,11.78,-.08,yHi,[0x7088da,0xffb56f,0x6cc6aa,0xf48dac]);
 globe(-17.08,11.82,.08,yHi,.94);trophy(-16.52,11.86,-.05,yHi,.96);
 stack(-15.83,11.82,-.04,yHi,[0xffd36d,0x8dcfed,0xff9b9b]);
 globe(-15.83,11.60,.04,yHi,.86);
 upright(-14.12,11.78,.09,yHi,[0x88c9ed,0xf7b861,0x9ed88a,0xf599b2]);
 trophy(-13.58,11.84,-.06,yHi,.94);
 plant(-13.05,11.84,.25,yHi);
 stack(-12.28,11.84,.05,yHi,[0x8dd0eb,0xffd36b,0xff97a5,0xa8d78f]);
 upright(-11.72,11.76,-.06,yHi,[0xf699a9,0x6dc5b0,0xffc45c]);
 globe(-11.23,11.72,.04,yHi,.82);trophy(-10.25,11.82,.07,yHi,.96);
 stack(-9.86,11.82,-.06,yHi,[0xffb28d,0x8fcbdc,0xffe080]);
 // 后排六格储物柜顶：沿前缘点缀，和原有彩箱、盆栽留出间隔。
 globe(-7.88,11.58,.06,yLow,.92);
 upright(-7.22,11.57,-.08,yLow,[0xef8c99,0x6abbd5,0xf6c758,0x8bcf72,0xa28bd8]);
 trophy(-6.68,11.58,.05,yLow,.90);
 stack(-5.38,11.57,-.05,yLow,[0x8bcfef,0xffbe72,0xff9caa,0x9ad391]);
 upright(-4.94,11.58,.06,yLow,[0x7fc6aa,0xf4b765,0xd39ce0]);
 stack(-3.47,11.58,.04,yLow,[0xffd16e,0x85c6e8,0xee919e,0xa0d38d]);
 trophy(-2.96,11.6,-.05,yLow,.84);plant(-2.48,11.62,.24,yLow);
}

// ===== 最后补上的三组生活区，全部落在既有空隙，不移动任何既有家具 ===== 
function cbLastZones(k){
 const {B,C,L,K,O,glow,glass,plant,shade}=k;
 // ① 右侧中部到右下：木框失物架（挂外套、书包、雨伞）挨着齐腰柜、水桶拖把和垃圾桶。
 {
  const x=16.43,z=5.24;
  shade(15.6,5.46,3.2,1.42);
  // 2.2 米木架：背板、四角收边、顶帽、底托、挂杆与一排铜钩。
  B(x,1.105,z-.17,1.72,2.02,.08,0xdca56d);
  for(const s of [-1,1])B(x+s*.835,1.1,z+.02,.135,2.2,.46,0xc98a52);
  B(x,2.165,z+.02,1.94,.085,.50,0xf1bb75);B(x,.11,z+.02,1.86,.22,.48,0xb97849);
  B(x,1.955,z+.075,1.53,.075,.085,0xf3c680);
  for(const hx of [15.87,16.28,16.72,17.1])B(hx,1.88,z+.118,.07,.13,.09,0xffd36b,0,.5,.15);
  // 两件外套：珊瑚粉、湖水绿，领口浅色，袖子自然垂下。
  B(15.88,1.27,z+.11,.48,1.1,.145,0xf58c8b,0,0,.035);B(15.58,1.24,z+.09,.15,.72,.14,0xffa1a1,-.16,0,.14);B(16.17,1.22,z+.09,.15,.68,.14,0xffa1a1,.13,0,-.14);
  B(15.88,1.705,z+.105,.17,.2,.16,0xfff2d8,0,0,.03);
  for(let j=0;j<3;j++)B(15.9,1.48-j*.23,z+.189,.07,.07,.035,0xffe7b0);
  B(16.34,1.24,z+.105,.46,1.06,.145,0x69c6b3,0,0,-.04);B(16.05,1.2,z+.085,.145,.68,.13,0x8edac9,.15,0,.12);B(16.62,1.17,z+.085,.145,.64,.13,0x8edac9,-.15,0,-.14);
  B(16.34,1.68,z+.10,.165,.2,.155,0xd5f3e7,0,0,-.03);for(let j=0;j<2;j++)B(16.34,1.4-j*.23,z+.186,.07,.07,.035,0xffe7b0);
  // 橙黄书包和蓝色长柄雨伞。
  B(16.79,1.24,z+.115,.37,.55,.25,0xf2a65a);B(16.79,1.05,z+.252,.28,.24,.085,0xffbf73);B(16.79,1.072,z+.30,.21,.055,.025,0xfff0cc);B(16.79,1.515,z+.115,.2,.085,.11,0xd5824a);B(16.63,1.29,z+.238,.06,.42,.055,0xe38f4e,0,0,-.05);B(16.95,1.29,z+.238,.06,.42,.055,0xe38f4e,0,0,.05);
  C(17.13,1.655,z+.13,.06,.25,.06,0x95613c);K(17.13,1.205,z+.13,.23,.73,.2,0x6c8fd8,Math.PI,0,0);C(17.13,1.56,z+.13,.075,.05,.075,0xffd36b);
  // 朝教室的一面也挂满：北侧衣杆、铜钩、两件外套、书包和雨伞，让主视角一眼认出失物架。
  B(x,1.955,z-.207,1.53,.075,.085,0xf3c680);for(const hx of [15.87,16.28,16.72,17.1])B(hx,1.88,z-.24,.07,.13,.09,0xffd36b,0,.5,.15);
  B(15.88,1.27,z-.245,.48,1.1,.145,0xf58c8b,0,0,.035);B(15.58,1.24,z-.225,.15,.72,.14,0xffa1a1,-.16,0,.14);B(16.17,1.22,z-.225,.15,.68,.14,0xffa1a1,.13,0,-.14);B(15.88,1.705,z-.237,.17,.2,.16,0xfff2d8,0,0,.03);for(let j=0;j<3;j++)B(15.9,1.48-j*.23,z-.323,.07,.07,.035,0xffe7b0);
  B(16.34,1.24,z-.242,.46,1.06,.145,0x69c6b3,0,0,-.04);B(16.05,1.2,z-.222,.145,.68,.13,0x8edac9,.15,0,.12);B(16.62,1.17,z-.222,.145,.64,.13,0x8edac9,-.15,0,-.14);B(16.34,1.68,z-.237,.165,.2,.155,0xd5f3e7,0,0,-.03);for(let j=0;j<2;j++)B(16.34,1.4-j*.23,z-.32,.07,.07,.035,0xffe7b0);
  B(16.79,1.24,z-.25,.37,.55,.25,0xf2a65a);B(16.79,1.05,z-.386,.28,.24,.085,0xffbf73);B(16.79,1.072,z-.432,.21,.055,.025,0xfff0cc);B(16.79,1.515,z-.25,.2,.085,.11,0xd5824a);
  C(17.13,1.655,z-.255,.06,.25,.06,0x95613c);K(17.13,1.205,z-.255,.23,.73,.2,0x6c8fd8,Math.PI,0,0);C(17.13,1.56,z-.255,.075,.05,.075,0xffd36b);
  // 齐腰三格柜：木框、薄荷柜门、金把手，顶上叠彩巾。
  const cx=14.46,cz=5.27;
  B(cx,.07,cz,1.16,.14,.6,0x8f5b40);B(cx,.485,cz,1.18,.77,.61,0xd99b62);B(cx,.895,cz,1.2,.085,.68,0xf2c17d);
  for(const s of [-1,1]){
   B(cx+s*.287,.49,cz+.318,.54,.61,.04,s<0?0x7cc4b2:0x8dd5c4);
   B(cx+s*.287,.49,cz+.344,.43,.49,.018,s<0?0x8ed9c9:0x9bdfd0);B(cx+s*.085,.5,cz+.37,.055,.18,.045,0xffe8a6);
  }
  B(cx,.968,cz,.56,.068,.36,0x89d5c4,0,.06,.03);B(cx-.01,1.023,cz,.52,.055,.33,0xffd36d,0,-.07,-.03);
  // 北面也做成完整柜门，朝教室中心同样好看。
  for(const s of [-1,1]){B(cx+s*.287,.49,cz-.318,.54,.61,.04,s<0?0x7cc4b2:0x8dd5c4);B(cx+s*.287,.49,cz-.344,.43,.49,.018,s<0?0x8ed9c9:0x9bdfd0);B(cx+s*.085,.5,cz-.37,.055,.18,.045,0xffe8a6);}
  // 黄色水桶、灰蓝垃圾桶、拖把杆和粉白拖把头；全部落在同一组碰撞箱内。
  C(15.42,.252,5.82,.46,.385,.46,0xffd14c);C(15.42,.438,5.82,.53,.072,.53,0xffe78a);C(15.42,.478,5.82,.42,.032,.42,0x77cfe6);
  for(const [px,py,pz,ps] of [[15.27,.493,5.77,.085],[15.42,.498,5.73,.07],[15.56,.493,5.8,.075]])L(px,py,pz,ps,ps*.78,ps,0xf0fbff);
  C(15.99,.31,5.83,.43,.55,.43,0x7793a6);C(15.99,.6,5.83,.47,.065,.47,0x536d82);B(15.99,.648,5.83,.24,.05,.085,0xa8bccb);B(15.99,.095,5.83,.18,.07,.12,0x4f687d);
  for(let j=0;j<3;j++)B(15.83+j*.075,.35,6.058,.045,.33,.025,0x5e788d);
  B(16.46,.81,5.8,.083,1.42,.083,0xcb8b59,-.095,0,.035);L(16.44,.11,5.86,.35,.16,.25,0xffa1aa);L(16.33,.105,5.85,.17,.13,.22,0xffc0c3);L(16.55,.105,5.86,.17,.13,.22,0xffc0c3);
 }
 // ② 黑板前偏左：1.6×.7 的薄荷鱼缸柜，柜高 .9，上面 .7 高玻璃缸；发光浅水里三条小鱼和水草，两侧各一盆绿植。
 {
  const cx=-6.35,cz=-9.42;
  shade(cx,cz+.06,2.5,1.04);
  B(cx,.075,cz,1.48,.15,.6,0x2d8d83);B(cx,.47,cz,1.6,.80,.70,0x5abda5);B(cx,.872,cz,1.68,.058,.76,0xffd18c);
  for(const s of [-1,1]){
   B(cx+s*.385,.47,cz+.355,.67,.6,.04,s<0?0x79d6be:0x86dec8);B(cx+s*.385,.47,cz+.382,.54,.46,.016,s<0?0x89dcc7:0x99e4d1);B(cx+s*.1,.48,cz+.405,.055,.19,.04,0xffe9ab);
  }
  // 缸底、压条、四立柱、发光水体和玻璃罩。
  B(cx,.934,cz,1.59,.06,.69,0x29415b);B(cx,1.584,cz,1.59,.062,.69,0x29415b);
  for(const s of [-1,1])B(cx+s*.765,1.26,cz,.062,.65,.67,0x31516b);
  glow(cx,1.272,cz+.015,1.45,.565,.56,0x9fe3f5);
  glass(cx,1.272,cz,1.52,.67,.64,0xd4f4ff);
  B(cx,1.0,cz+.293,1.41,.065,.052,0xffe4a6);
  for(const [px,py,ps,pc] of [[-6.86,1.013,.095,0xffd9c0],[-6.62,1.016,.075,0xffd0c9],[-6.1,1.013,.08,0xd5d0ee],[-5.87,1.012,.1,0xffe4ba],[-5.64,1.012,.07,0xbadfe4]])L(px,py,cz+.319,ps,ps*.52,ps*.6,pc);
  // 水草：左右两丛细长叶片，前后明暗交错。
  for(const [px,py,h,d,c,rz] of [[-6.89,1.22,.28,.11,0x2f9d7c,-.18],[-6.8,1.25,.37,.105,0x55be79,.05],[-6.71,1.2,.23,.1,0x8ad565,.22],[-5.91,1.25,.34,.1,0x3bae8d,.13],[-5.8,1.3,.42,.11,0x62c97c,-.09],[-5.68,1.21,.26,.1,0x44b28e,.24]])B(px,py,cz+.305,.075,h,d,c,0,0,rz);
  // 三条小鱼：橙色、金黄、珊瑚粉，尾巴、背鳍、白眼球和黑瞳孔都朝室内。
  const fish=(fx,fy,fz,s,dir,c,fin)=>{L(fx,fy,fz,.25*s,.125*s,.085*s,c);L(fx-dir*.135*s,fy+.012*s,fz,.145*s,.13*s,.06*s,fin,0,0,-dir*.38);L(fx-dir*.135*s,fy-.025*s,fz,.13*s,.09*s,.055*s,fin,0,0,dir*.32);L(fx-dir*.012*s,fy+.062*s,fz,.11*s,.075*s,.05*s,fin,0,0,-dir*.2);B(fx+dir*.075*s,fy+.018*s,fz+.047*s,.04*s,.044*s,.018,0xffffff);B(fx+dir*.083*s,fy+.018*s,fz+.057*s,.022*s,.026*s,.012,0x25324f)};
  fish(cx-.43,1.34,cz+.298,.95,1,0xff8b43,0xffc45a);fish(cx+.12,1.435,cz+.298,.8,-1,0xffc247,0xffe27a);fish(cx+.44,1.165,cz+.298,.72,1,0xff7d86,0xffb36b);
  // 左右各一盆从地面长起的绿植，陶盆和叶片把鱼缸夹在中间。
  plant(-7.3,-9.39,.53,0);plant(-5.4,-9.38,.51,0);
 }
 // ③ 南墙中段：2.4×1.1 木制手工大桌、六只彩面小凳、彩纸、颜料罐、剪刀；后面靠墙是2.2米高儿童作品展示架。
 {
  const cx=6.0,tz=10.36,rz=11.78;
  shade(cx,10.4,2.95,2.46);
  // 展示架：双脚、背板、上帽、下托，后斜撑；正面朝室内贴满孩子的画。
  for(const s of [-1,1]){
   B(cx+s*1.08,1.1,rz,.12,2.2,.135,0xb97948);B(cx+s*1.08,.085,rz-.04,.24,.17,.62,0xa56840);B(cx+s*.92,.76,rz+.16,.085,1.44,.085,0xb97948,-.2,0,0);
  }
  B(cx,1.22,rz+.012,2.06,1.82,.08,0xffdfa6);B(cx,2.165,rz,2.36,.09,.19,0xe9aa66);B(cx,.31,rz-.035,2.12,.09,.24,0xf1bb75);
  // 六幅稚拙小画：太阳、房子、彩虹、花和手印，各有不同淡彩画纸。
  const sheets=[5.19,6.0,6.81],rowsY=[1.62,.98],arts=[0xfff6d9,0xddf3ff,0xffe4eb,0xdff5df,0xfff0d4,0xe9e0ff];
  let ai=0;for(let r=0;r<2;r++)for(let c=0;c<3;c++){
   const ax=sheets[c],ay=rowsY[r],ac=arts[ai];B(ax,ay,rz-.034,.61,.52,.022,ac,0,0,(c-1)*.025);
   if(ai===0){B(ax-.12,ay-.03,rz-.05,.19,.19,.014,0xffce4f,0,.35,.08);for(let j=0;j<4;j++)B(ax-.12,ay-.03,rz-.056,.045,.275,.012,0xffd86b,0,0,j*.785)}
   else if(ai===1){B(ax,ay-.09,rz-.052,.33,.25,.014,0xff9b90);B(ax,ay+.077,rz-.052,.42,.085,.014,0xe36f62);B(ax-.065,ay-.035,rz-.056,.12,.14,.012,0x71bfe0);B(ax+.065,ay-.1,rz-.056,.095,.17,.012,0x8b7ccc)}
   else if(ai===2){for(let j=0;j<4;j++)B(ax,ay+.16-j*.1,rz-.054,.4-j*.065,.065,.014,[0xf07f88,0xf7bc5a,0x86cf82,0x73b9dd][j])}
   else if(ai===3){B(ax,ay-.055,rz-.054,.05,.32,.014,0x63b988);for(let j=0;j<5;j++)B(ax+Math.cos(j*1.257)*.1,ay+.065+Math.sin(j*1.257)*.1,rz-.058,.115,.115,.016,[0xff8fa8,0xffc857,0x9d8ee0,0xff9d7a,0xff8fa8][j],0,0,.5)}
   else if(ai===4){const cols=[0xff8a90,0xffbf62,0xffdc73,0x7dcc91,0x73b8df,0xa593e0];for(let j=0;j<6;j++)B(ax,ay+.15-j*.074,rz-.055,.43-j*.046,.068,.014,cols[j])}
   else{for(let j=0;j<5;j++){const a=j*1.256;B(ax+Math.cos(a)*.105,ay-.02+Math.sin(a)*.11,rz-.057,.085,.19,.014,[0xffa6b8,0xffc176,0x8fcf9f,0x86bde6,0xb09be2][j],0,0,-a+1.57)}}
   ai++;
  }
  // 大桌：2.4×1.1 桌面、蜂蜜木倒角、粗腿和桌裙。
  B(cx,.75,tz,2.4,.105,1.1,0xf0b36a);B(cx,.795,tz,2.32,.018,1.02,0xf8c986);B(cx,.685,tz,2.2,.08,.93,0xca8c52);
  for(const sx of [-1,1])for(const sz of [-1,1])B(cx+sx*1.02,.35,tz+sz*.42,.115,.70,.115,0xb97949);
  // 六只小凳：北侧三只、南侧三只，彩面、木腰、深木底盘。
  const stoolCols=[0x7cc4b2,0xffd36d,0xff9a9a,0xbda8ec,0xf2a65a,0x86c9df];let si=0;
  for(const sz of [.61,11.14])for(const sx of [5.0,6.0,7.0]){const c=stoolCols[si++];C(sx,.275,sz,.35,.09,.35,c);C(sx,.155,sz,.245,.24,.245,0xb9794d);C(sx,.034,sz,.36,.066,.36,0x99603f);C(sx,.268,sz,.27,.014,.27,qMix(c,.32));}
  // 彩纸摊满桌心：歪着的桃红、湖蓝、柠檬黄、薄荷、淡紫和橙色纸。
  const paperCols=[0xff8fa3,0x71bfe6,0xffd45f,0x83d6b1,0xb8a4e8,0xffad72,0xfff1c8];
  for(let j=0;j<7;j++){const px=cx-.78+[0,.48,.81,.37,-.1,-.55,.95][j],pz=tz+[.12,.24,-.02,.27,-.19,.25,-.22][j];B(px,.821,pz,[.52,.56,.48,.5,.58,.49,.42][j],.018,[.35,.34,.37,.32,.3,.36,.26][j],paperCols[j],0,0,[.12,-.16,.08,-.09,.17,.06,-.2][j]);}
  // 颜料罐：白瓷罐身、彩色颜料口、木盖与搅棒。
  const paints=[0xff6b75,0xffc33f,0x5aaee8,0x65c78a,0x9b7edb];
  for(let j=0;j<5;j++){const jx=cx-.62+j*.265,jz=tz+.385; C(jx,.868,jz,.155,.14,.155,0xfff7ea);C(jx,.946,jz,.132,.04,.132,paints[j]);C(jx,.98,jz,.145,.032,.145,0xe7b77e);B(jx+.025,.997,jz,.032,.15,.032,0xfff1d7,.15,.06,.12)}
  // 两把儿童剪刀：灰蓝刀刃交叉，粉/紫指环。
  for(const [dx,dz,ry,col] of [[.88,.255,.22,0xff859d],[.96,.105,-.26,0x9a86df]]){const sx=cx+dx,sz=tz+dz;B(sx,.831,sz,.32,.024,.052,0xb8c7d1,0,ry,.07);B(sx+.02,.839,sz+.015,.29,.022,.045,0xd6e0e4,0,-ry,-.05);O(sx-.16,.835,sz+.012,.16,.15,col);}
 }
}
function qMix(c,n){return ((Math.min(255,Math.round(((c>>16)&255)*(1-n)+255*n))<<16)|(Math.min(255,Math.round(((c>>8)&255)*(1-n)+255*n))<<8)|Math.min(255,Math.round((c&255)*(1-n)+255*n)))}


const theme=place(),create=(cv,mobile)=>Market.create(cv,mobile,theme),track=arrangement(theme,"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")
export {create,track};export const preview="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"