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
   const sideOrder=[0,1,2,3].map(s=>[s,[tz,tx,-tz,-tx][s]]).sort((a,b)=>b[1]-a[1]),facing=sideOrder.map(v=>v[0])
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
   const drawSides=near?facing.slice(0,3):(sideOrder[1][1]>0&&sideOrder[1][1]>.55*sideOrder[0][1]?facing.slice(0,2):facing.slice(0,1))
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
   const n=Math.ceil(Math.hypot(P(i+1)[0]-P(i)[0],P(i+1)[1]-P(i)[1])/(w*.12))
   for(let j=0;j<n;j++)C(at3(P(i-1)[0],P(i)[0],P(i+1)[0],P(i+2)[0],j/n),y,at3(P(i-1)[1],P(i)[1],P(i+1)[1],P(i+2)[1],j/n),w*k,.02,w*k,c)
  }
 }

 // 椅子：粗腿、坐垫、弯一点的靠背。朝 +z 坐
 function chair(x,z,yaw,wood,pad,s=1){at(x,z,yaw,()=>{
  for(const a of [-1,1])for(const b of [-1,1])B(a*.2*s,.22*s,b*.19*s,.09*s,.44*s,.09*s,wood)
  B(0,.46*s,0,.54*s,.09*s,.52*s,wood);B(0,.53*s,.01*s,.47*s,.08*s,.45*s,pad)
  for(const a of [-1,1])B(a*.21*s,.8*s,-.24*s,.08*s,.66*s,.08*s,wood,-.1)
  for(const y of [.82,1.04])B(0,y*s,-.27*s,.5*s,.15*s,.07*s,y>1?pad:wood,-.1)
  shade(0,0,.85*s,.82*s)
 })}
 // 圆桌带桌布：布往下张开一点，底边一圈褶
 function roundTable(x,z,r,cloth,trim,seats,wood,pad,phase=.3){
  at(x,z,0,()=>{
   C(0,.43,0,r*1.86,.82,r*1.86,cloth)
   for(let i=0;i<12;i++){const a=i*pi/6;C(Math.cos(a)*r*.94,.41,Math.sin(a)*r*.94,r*.3,.8,r*.3,i%2?cloth:mix(cloth,0x3a2c66,.1))}
   C(0,.87,0,r*2.06,.07,r*2.06,trim);C(0,.9,0,r*1.82,.05,r*1.82,mix(trim,0xffffff,.5))
   for(let i=0;i<seats;i++){const a=i*2*pi/seats+phase,u=Math.sin(a)*r*.62,v=Math.cos(a)*r*.62
    C(u,.94,v,.4,.03,.4,W);B(u,1.02,v,.2,.155,.2,[0xc9502f,0x78a83e,0xf2b54a][i%3],0,a,0)
    B(u*.55+.16,1.02,v*.55,.045,.2,.045,W);K(u*.55+.16,1.15,v*.55,.15,.15,.15,0xb3243f,pi)}
   C(0,1.0,0,.14,.2,.14,0xd8a441);K(0,1.17,0,.22,.25,.22,0xfff0b4)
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
 // 弯树篱：深绿篱芯，侧壁错落叠三色叶块（凸出约 .06-.12 米）；顶上圆润，小花三五朵成丛。
 function hedge(cx,cz,r,a0,a1,h,c,flower){
  const out=[],n=Math.max(2,Math.round(Math.abs(a1-a0)*r/.72)),leafCols=[0x4f9a52,0x62ad5c,0x3f8547],bloomCols=[0xff8fc0,0xfff9ec,0xb08be0]
  for(let i=0;i<=n;i++){
   const a=a0+(a1-a0)*i/n,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,ry=-a+pi/2,u=Math.cos(a),v=Math.sin(a),tx=-v,tz=u
   B(x,h*.43,z,.88,h*.86,.64,tone(0x3f8547,i+r*.37),0,ry,0)
   L(x,h*.866,z,1.03,.61,.95,mix(tone(0x4f9a52,i*.7+r),0xe9ff9c,.13),0,a*.25,0)
   for(const side of [-1,1])for(let row=0;row<3;row++)for(let col=0;col<2;col++){
    const id=i*31+row*7+col*3+(side>0?11:0)+Math.floor(r*13),th=.09+.06*rnd(id),ww=.33+.13*rnd(id+5),hh=.31+.14*rnd(id+9)
    const off=side*(.32+th*.38),tang=(col?.5:-.5)*(.39+.03*rnd(id+3))+(rnd(id+7)-.5)*.08,yy=Math.min(h*.94,h*(.23+row*.255)+(rnd(id+11)-.5)*.06)
    B(x+u*off+tx*tang,yy,z+v*off+tz*tang,ww,hh,th,leafCols[(row+col+(side>0?1:0)+i)%3],0,ry,.08*(rnd(id+13)-.5))
   }
   if(flower){
    const stamp=(i*17+Math.floor(r*11))%7
    if(stamp===2||((i*13+Math.floor(r*3))%19===5)){
     const side=((i+Math.floor(r*5))%2)?1:-1,count=3+((i*3+Math.floor(r))%3),baseY=h*(.57+.21*rnd(i*29+3))
     for(let j=0;j<count;j++){
      const spread=(j-(count-1)/2)*.18,off=side*(.49+.07*rnd(i*11+j*5)),tang=spread+(rnd(i*17+j*7)-.5)*.05,yy=Math.min(h*.97,baseY+.13*rnd(i*19+j*3)+.045*Math.cos(j*2.1)),sz=.21+.10*rnd(i*23+j*11)
      L(x+u*off+tx*tang,yy,z+v*off+tz*tang,sz,sz*.82,sz,bloomCols[j%3],0,ry+j*.5,0)
     }
    }
   }
   out.push([x,z,.95,.95,h])
  }
  return out
 }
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
const rose=0xfb7fab,lilac=0xb98bde,silk=0xffedf7,red=0xcb205c,pi=Math.PI,archZ=-10.45
const furniture=[[-18.765,-3.489,0.95,0.95,2.22],[-18.968,-4.178,0.95,0.95,2.22],[-19.049,-4.891,0.95,0.95,2.22],[-19.005,-5.608,0.95,0.95,2.22],[-18.839,-6.306,0.95,0.95,2.22],[-18.555,-6.966,0.95,0.95,2.22],[-18.161,-7.566,0.95,0.95,2.22],[-17.67,-8.09,0.95,0.95,2.22],[-17.096,-8.521,0.95,0.95,2.22],[-16.457,-8.847,0.95,0.95,2.22],[-15.77,-9.058,0.95,0.95,2.22],[-15.058,-9.147,0.95,0.95,2.22],[-14.341,-9.112,0.95,0.95,2.22],[-13.641,-8.954,0.95,0.95,2.22],[-12.978,-8.678,0.95,0.95,2.22],[-12.373,-8.292,0.95,0.95,2.22],[-11.843,-7.807,0.95,0.95,2.22],[-11.405,-7.238,0.95,0.95,2.22],[-11.072,-6.602,0.95,0.95,2.22],[-10.853,-5.919,0.95,0.95,2.22],[-10.755,-5.207,0.95,0.95,2.22],[-11.699,-2.358,0.95,0.95,2.2],[-12.194,-1.853,0.95,0.95,2.2],[-12.768,-1.44,0.95,0.95,2.2],[-13.403,-1.129,0.95,0.95,2.2],[-14.082,-0.931,0.95,0.95,2.2],[-14.785,-0.852,0.95,0.95,2.2],[-15.491,-0.892,0.95,0.95,2.2],[-16.18,-1.052,0.95,0.95,2.2],[-16.832,-1.327,0.95,0.95,2.2],[14.513,-7.983,0.95,0.95,2.22],[14.332,-8.69,0.95,0.95,2.22],[14.311,-9.42,0.95,0.95,2.22],[14.451,-10.137,0.95,0.95,2.22],[14.745,-10.806,0.95,0.95,2.22],[15.18,-11.393,0.95,0.95,2.22],[15.732,-11.871,0.95,0.95,2.22],[16.377,-12.215,0.95,0.95,2.22],[17.081,-12.409,0.95,0.95,2.22],[17.81,-12.443,0.95,0.95,2.22],[18.53,-12.316,0.95,0.95,2.22],[19.204,-12.034,0.95,0.95,2.22],[19.799,-11.611,0.95,0.95,2.22],[20.286,-11.067,0.95,0.95,2.22],[20.642,-10.429,0.95,0.95,2.22],[20.849,-9.728,0.95,0.95,2.22],[20.897,-9,0.95,0.95,2.22],[20.783,-8.278,0.95,0.95,2.22],[20.513,-7.599,0.95,0.95,2.22],[20.1,-6.996,0.95,0.95,2.22],[19.565,-6.499,0.95,0.95,2.22],[18.934,-6.132,0.95,0.95,2.22],[18.237,-5.912,0.95,0.95,2.22],[17.51,-5.851,0.95,0.95,2.22],[16.786,-5.952,0.95,0.95,2.22],[14.377,6.425,0.95,0.95,2.12],[14.972,6.034,0.95,0.95,2.12],[15.646,5.805,0.95,0.95,2.12],[16.356,5.754,0.95,0.95,2.12],[17.056,5.884,0.95,0.95,2.12],[17.701,6.186,0.95,0.95,2.12],[18.249,6.641,0.95,0.95,2.12],[18.664,7.22,0.95,0.95,2.12],[18.92,7.884,0.95,0.95,2.12],[19,8.592,0.95,0.95,2.12],[18.899,9.297,0.95,0.95,2.12],[18.623,9.953,0.95,0.95,2.12],[18.191,10.519,0.95,0.95,2.12],[17.629,10.958,0.95,0.95,2.12],[16.976,11.24,0.95,0.95,2.12],[16.272,11.349,0.95,0.95,2.12],[15.564,11.277,0.95,0.95,2.12],[-13.278,10.427,0.95,0.95,2.16],[-13.855,10.904,0.95,0.95,2.16],[-14.536,11.218,0.95,0.95,2.16],[-15.274,11.347,0.95,0.95,2.16],[-16.02,11.283,0.95,0.95,2.16],[-16.725,11.029,0.95,0.95,2.16],[-17.342,10.604,0.95,0.95,2.16],[-17.829,10.034,0.95,0.95,2.16],[-18.154,9.359,0.95,0.95,2.16],[-18.295,8.623,0.95,0.95,2.16],[-18.243,7.876,0.95,0.95,2.16],[-18.001,7.167,0.95,0.95,2.16],[-5.928,6.934,0.95,0.95,2.14],[-5.63,7.593,0.95,0.95,2.14],[-5.504,8.305,0.95,0.95,2.14],[-5.558,9.026,0.95,0.95,2.14],[-5.789,9.711,0.95,0.95,2.14],[-6.182,10.318,0.95,0.95,2.14],[-6.713,10.809,0.95,0.95,2.14],[-7.349,11.153,0.95,0.95,2.14],[-8.051,11.329,0.95,0.95,2.14],[-8.774,11.326,0.95,0.95,2.14],[-9.474,11.144,0.95,0.95,2.14],[-10.107,10.795,0.95,0.95,2.14],[-15.4,8.45,2.1,2.1,1.44],[-14.954,9.893,0.64,0.64,1.12],[-13.928,8.785,0.64,0.64,1.12],[-14.374,7.342,0.64,0.64,1.12],[-15.846,7.007,0.64,0.64,1.12],[-16.872,8.115,0.64,0.64,1.12],[-16.426,9.558,0.64,0.64,1.12],[-8.4,8.45,2.1,2.1,1.44],[-7.954,9.893,0.64,0.64,1.12],[-6.928,8.785,0.64,0.64,1.12],[-7.374,7.342,0.64,0.64,1.12],[-8.846,7.007,0.64,0.64,1.12],[-9.872,8.115,0.64,0.64,1.12],[-9.426,9.558,0.64,0.64,1.12],[16.2,8.55,2.1,2.1,1.44],[16.646,9.993,0.64,0.64,1.12],[17.672,8.885,0.64,0.64,1.12],[17.226,7.442,0.64,0.64,1.12],[15.754,7.107,0.64,0.64,1.12],[14.728,8.215,0.64,0.64,1.12],[15.174,9.658,0.64,0.64,1.12],[17.2,-2.15,2.1,2.1,1.44],[15.884,-2.89,0.64,0.64,1.12],[15.901,-1.38,0.64,0.64,1.12],[17.217,-0.64,0.64,0.64,1.12],[18.516,-1.41,0.64,0.64,1.12],[18.499,-2.92,0.64,0.64,1.12],[17.183,-3.66,0.64,0.64,1.12],[-6,-8.6,2.1,2.1,1.44],[-5.554,-7.157,0.64,0.64,1.12],[-4.528,-8.265,0.64,0.64,1.12],[-4.974,-9.708,0.64,0.64,1.12],[-6.446,-10.043,0.64,0.64,1.12],[-7.472,-8.935,0.64,0.64,1.12],[-7.026,-7.492,0.64,0.64,1.12],[-17,3.65,2.1,2.1,1.44],[-16.554,5.093,0.64,0.64,1.12],[-15.528,3.985,0.64,0.64,1.12],[-15.974,2.542,0.64,0.64,1.12],[-17.446,2.207,0.64,0.64,1.12],[-18.472,3.315,0.64,0.64,1.12],[-18.026,4.758,0.64,0.64,1.12],[-3.15,-10.45,0.76,0.76,2.5],[3.15,-10.45,0.76,0.76,2.5],[-14.9,-5,3,3,1.65],[17.15,-8.9,2.9,1.24,1.62],[-2.08,2.6,0.5,0.5,1.52],[2.08,2.6,0.5,0.5,1.52],[-2.08,6.95,0.5,0.5,1.52],[10.75,8.35,0.5,0.5,1.52],[-10.45,2.35,0.5,0.5,1.52],[-10,-1.85,0.5,0.5,1.52],[-11.6,3.1,2.5,2.5,2.5],[8.35,6.55,2.5,2.5,2.5],[18.25,2.65,2.5,2.5,2.5],[-3.12,-6.22,0.78,0.78,1.34],[-2.34,-6.22,0.78,0.78,1.34],[2.34,-6.22,0.78,0.78,1.34],[3.12,-6.22,0.78,0.78,1.34],[-3.12,-4.95,0.78,0.78,1.34],[-2.34,-4.95,0.78,0.78,1.34],[2.34,-4.95,0.78,0.78,1.34],[3.12,-4.95,0.78,0.78,1.34],[-3.12,-3.68,0.78,0.78,1.34],[-2.34,-3.68,0.78,0.78,1.34],[2.34,-3.68,0.78,0.78,1.34],[3.12,-3.68,0.78,0.78,1.34],[-3.12,-2.41,0.78,0.78,1.34],[-2.34,-2.41,0.78,0.78,1.34],[2.34,-2.41,0.78,0.78,1.34],[3.12,-2.41,0.78,0.78,1.34],[6.822,-3.156,0.95,0.95,2.3],[7.506,-3.192,0.95,0.95,2.3],[8.176,-3.048,0.95,0.95,2.3],[8.786,-2.734,0.95,0.95,2.3],[9.292,-2.271,0.95,0.95,2.3],[9.659,-1.693,0.95,0.95,2.3],[9.863,-1.038,0.95,0.95,2.3],[9.888,-0.353,0.95,0.95,2.3],[9.734,0.315,0.95,0.95,2.3],[7.3,-0.6,2.1,2.1,1.44],[7.746,0.843,0.64,0.64,1.12],[8.772,-0.265,0.64,0.64,1.12],[8.326,-1.708,0.64,0.64,1.12],[6.854,-2.043,0.64,0.64,1.12],[5.828,-0.935,0.64,0.64,1.12],[6.274,0.508,0.64,0.64,1.12],[5.31,0.12,0.56,0.56,2.4],[5.593,0.457,0.56,0.56,2.4],[5.876,0.794,0.56,0.56,2.4],[6.159,1.131,0.56,0.56,2.4],[6.441,1.469,0.56,0.56,2.4],[6.724,1.806,0.56,0.56,2.4],[7.007,2.143,0.56,0.56,2.4],[7.29,2.48,0.56,0.56,2.4],[9.1,1.55,0.32,0.32,2.7],[9.1,3.75,0.32,0.32,2.7],[12.1,1.55,0.32,0.32,2.7],[12.1,3.75,0.32,0.32,2.7],[10.6,1.55,2.7,0.28,2.55],[12.1,2.65,0.28,2.36,2.55],[-14.436,3.217,0.95,0.95,2.2],[-14.419,3.964,0.95,0.95,2.2],[-14.615,4.686,0.95,0.95,2.2],[-15.008,5.321,0.95,0.95,2.2],[-15.566,5.819,0.95,0.95,2.2],[-16.242,6.137,0.95,0.95,2.2],[-16.981,6.25,0.95,0.95,2.2],[-6.75,1,2.1,2.1,1.44],[-6.304,2.443,0.64,0.64,1.12],[-5.278,1.335,0.64,0.64,1.12],[-5.724,-0.108,0.64,0.64,1.12],[-7.196,-0.443,0.64,0.64,1.12],[-8.222,0.665,0.64,0.64,1.12],[-7.776,2.108,0.64,0.64,1.12],[-5.5,-4.5,2.1,2.1,1.44],[-4.342,-3.531,0.64,0.64,1.12],[-4.082,-5.018,0.64,0.64,1.12],[-5.24,-5.987,0.64,0.64,1.12],[-6.658,-5.469,0.64,0.64,1.12],[-6.918,-3.982,0.64,0.64,1.12],[-5.76,-3.013,0.64,0.64,1.12],[-16.34,-11.31,1.54,0.9,2.98],[15.4,-8,0.55,0.55,1.08]]
const TASK=[[-6,4,3,2.2,1.66],[14,4,2.1,1.9,1.26],[5,4,2.22,2,1.49],[0,-8.8,4,1.13,2.6],[-12.5,-11.9,6,1,3.87],[1.8,7.2,1.7,1.1,.16],[10.6,-8.9,3,2,1.55],[13,-5,4,2,1.22]]
const roundTables=[[-15.4,8.45,6,0xb79be0,0xf5d7a2,0xf4c6da],[-8.4,8.45,6,0xfff3e6,0xdac4e4,0xffd7e6],[16.2,8.55,6,0xb79be0,0xf5d7a2,0xf4c6da],[17.2,-2.15,6,0xfff3e6,0xdac4e4,0xe7d2f2,4.2],[-6,-8.6,6,0xb79be0,0xf5d7a2,0xffd7e6],[-17,3.65,6,0xb79be0,0xf5d7a2,0xf4c6da],[7.3,-.6,6,0xc7b2ea,0xf8e0b0,0xf3c6de],[-6.75,1,6,0xb79be0,0xf5d7a2,0xffd7e6],[-5.5,-4.5,6,0xffe4ef,0xe3c5e0,0xffd0e2,.874]]
const ceremonyRows=[[-6.22,0xf3c573],[-4.95,0xffa6c4],[-3.68,0xc4a1ea],[-2.41,0xb7d9f2]],ceremonyCols=[-3.12,-2.34,2.34,3.12]
const lamps=[[-2.08,2.6],[2.08,2.6],[-2.08,6.95],[10.75,8.35],[-10.45,2.35],[-10.0,-1.85]]
const hedges=[['fountain',-14.9,-5.0,4.15,2.769,2*Math.PI-.05,2.22,0xff8fc0],['fountain2',-14.9,-5.0,4.15,.690,2.055,2.20,0xfff9ec],['sweets',17.6,-9.15,3.30,2.780,2*Math.PI+1.820,2.22,0xff8fc0],['tableSE',16.2,8.55,2.80,-2.28,1.80,2.12,0xfff9ec],['tableSW',-15.4,8.45,2.90,.75,3.60,2.16,0xff8fc0],['tableS',-8.4,8.45,2.90,-.55,2.20,2.14,0xff8fc0]]
return {
 id:5,key:'wedding',name:'婚礼',job:'伴郎团',trick:'抛捧花',outdoor:true,ground:0x8fcf74,
 tasks:'蛋糕换双鸭 戒指换洋葱圈 捧花换西兰花 新人斗鸡眼 百年好饿 红毯铺香蕉皮 香槟换可乐 席牌写前任'.split(' '),
 palette:[0xd9c6e6,0xcdb8de,0xd9c6e6,lilac],uniform:0x813cbd,helper:0x792983,cloth:[0x203550,0xb92159,0xff96b4,0x664098,0xfbb955,0x428f9a],
 areas:[TASK[0],TASK[1],TASK[2],TASK[3],TASK[4],TASK[5],TASK[6],TASK[7]],
 pad:[0,8,.91,.91,1.21],furniture,
 root:82.86,tempo:.466,octave:67,level:.118,notes:['4-4-54','7-6-4-','5-432-','4-----','3-5-76','5-43--','214-31','0-----'],chords:[0,7,9,0,5,9,7,0],
 dress({B,L,C,O,W,R,D,Y},p){
  for(let j of [-1,1])B(j*.092,.94,.53,.22,.14,.1,p.guard?Y:R,0,0,j*.46)
  if(p.guard){C(0,1.56,0,1.26,.071,1.15,D);C(0,1.76,0,.86,.42,.82,D);C(0,1.64,0,.89,.09,.86,lilac);B(-.69,.68,.47,.12,.49,.12,D);L(-.69,.95,.47,.24,.24,.24,D)}
  else if(p.suit%3===2){for(let j=0;j<10;j++)L(.47*Math.cos(j*.628),1.59,.47*Math.sin(j*.628),.24,.21,.23,j%2?rose:W)}
  else L(.33,.82,.51,.18,.18,.17,rose)
 },
 cleaner({B,L,D}){L(-.62,1,.56,.31,.29,.28,D);B(-.62,.78,.56,.12,.41,.13,D)},
 effect({L,C,W,G},left,t){
  const k=Math.min(1,(6-left)/1.7),z=8*(1-k),y=1.67+4*Math.sin(k*Math.PI)-1.2*k
  C(0,y,z,.32,.91,.29,G)
  for(let i=0;i<13;i++)L(.5*Math.sin(i),y+.33+.21*Math.cos(3*i),z+.42*Math.cos(i),.52,.5,.49,i%2?rose:W)
 },
 backdrop(k){
  const {B,L,C,K,O,W,Y,G,D,F,pi,at,glow,dome,shade}=k,q=recipes(k),mix=q.mix
  dome([[0,0xffd9b0],[.18,0xffb3bd],[.5,0xb9a5ea],[1,0x7f9be6]])
  // -------- sunset city: warm pastel towers part around the chapel and leave open sky --------
  const bodies=[0xd98f86,0x9d93d4,0xc79acb,0xe6b48f]
  const nearT=[
   [-17.2,-23.4,8.4,18,7.2,0,.10,11],[17.0,-23.7,8.0,16,7.0,1,.11,12],[-29.0,-21.0,9.2,15,7.8,2,.13,13],[29.0,-22.0,8.6,19,7.6,3,.14,14],
   [32.0,-15.0,8.4,18,8.0,0,.16,15],[32.4,-4.0,8.8,14.5,8.2,1,.16,16],[32.0,12.0,8.6,20,8.0,2,.16,17],[32.2,22.8,8.4,15.5,7.6,3,.15,18],
   [-32.0,-15.0,8.6,18,8.0,1,.15,19],[-32.4,-4.5,8.8,15,8.2,2,.16,20],[-31.8,12.2,8.4,19,8.0,3,.16,21],[-32.3,22.6,8.8,16,8.0,0,.14,22],
   [-29.0,23.8,8.8,18,7.8,2,.14,23],[-19.0,23.4,8.8,15,7.8,3,.13,24],[-2.5,23.6,8.8,19.5,7.8,0,.13,25],[8.1,23.8,9.0,15.5,7.8,1,.14,26],[18.5,23.6,9.0,17.5,7.8,2,.14,27]
  ]
  const farT=[
   [-36.0,-36.5,11.0,29,9.0,2,.32,31],[-22.8,-37.5,11.0,25,9.0,0,.35,32],[23.0,-38.0,11.0,31,9.2,3,.32,33],[37.2,-36.8,11.0,26,9.0,1,.36,34],
   [42.0,-22.0,9.4,28,9.8,1,.33,35],[42.6,-9.0,9.8,31,10.0,3,.35,36],[42.2,6.2,9.2,24.5,9.8,0,.37,37],[42.8,21.5,9.8,28.5,9.8,2,.34,38],
   [-42.2,-21.5,9.6,27,9.8,3,.34,39],[-42.8,-8.0,9.8,30,10.0,2,.36,40],[-42.0,7.0,9.2,25,9.8,1,.37,41],[-42.6,21.0,9.8,29,9.8,0,.34,42],
   [-32.0,35.2,10.2,26,9.2,0,.34,43],[-20.0,36.0,10.2,23.5,9.2,2,.36,44],[-7.8,35.8,10.2,29,9.2,3,.33,45],[4.5,35.4,9.8,24,9.2,1,.36,46],[17.0,35.8,10.4,28,9.2,2,.34,47],[30.0,35.2,10.2,25.5,9.2,0,.36,48]
  ]
  for(const [x,z,w,h,d,ci,far,seed] of nearT)q.tower(x,z,(seed%3-1)*.025,w,h,d,bodies[ci%4],{far,sky:0xf3c0c8,lit:0xffe2a0,seed})
  for(const [x,z,w,h,d,ci,far,seed] of farT){const side=Math.abs(x)>Math.abs(z)*1.15?(x>0?3:1):(z>0?3:0);q.tower(x,z,(seed%3-1)*.04,w,h,d,bodies[ci%4],{far,sky:0xf3c0c8,lit:0xffe2a0,seed,sides:[side]})}
  // -------- chapel directly behind the red carpet and arch --------
  q.chapel(0,-21,1.2,0xfff0e2,0xb06a8c)
  // pale garden approach outside the aisle, continuing the carpet axis
  const edge=0xa98bc4,fill=0xf3dfe6
  q.path([[0,-10.6],[0,-13.0],[0,-16.6]],2.0,edge,fill)
  // curved walks linking the red carpet to both green doors and to the fountain garden
  q.path([[13.0,12.15],[12.2,10.8],[10.2,9.95],[7.7,9.55],[5.2,9.75],[2.7,9.25],[1.0,9.2],[0,8.55]],2.0,edge,fill)
  q.path([[-20.6,.12],[-18.6,.45],[-16.2,.55],[-14.2,.30],[-12.4,.45],[-10.6,.8],[-8.8,.6],[-7.0,.32],[-5.3,.58],[-3.7,.12],[-2.2,-.7],[-.8,-1.6],[0,-2.5]],2.0,edge,fill)
  q.path([[-11.08,-3.72],[-9.7,-3.35],[-8.2,-2.75],[-6.4,-2.15],[-4.4,-1.85],[-2.4,-1.65],[-.75,-1.9]],2.0,edge,fill)
  // -------- six curved clipped hedges (collision points are written literally in furniture above) --------
  for(const [name,cx,cz,r,a0,a1,h,flower] of hedges)q.hedge(cx,cz,r,a0,a1,h,0x4f9d4e,flower)
  // -------- right-middle: new clipped crescent hedge (arc 5.5 m, h 2.3 m; chord at 40 degrees to the aisle), wrapping the new round table --------
  q.hedge(7.3,-.6,2.6,-1.755824,0.359561,2.3,0x4f9d4e,0xffa6c4)
  // -------- left-middle: a shorter 4.5 m clipped hedge curving the opposite way around the existing west table --------
  q.hedge(-17,3.65,2.6,-0.167253,1.563516,2.2,0x4f9d4e,0xffa6c4)
  // -------- freestanding flower-wall screen (3.2 m long, 2.4 m high), parallel to the hedge chord and staggered 2.2 m clear of it --------
  {
   const fwIvory=0xfff5ea,fwGold=0xeac38b,fwLeaf=[0x2f8057,0x3e9a61,0x57b26d,0x78c477],fwBloom=[0xff8fbd,0xffb6d2,0xfff0dc,0xd0a8ee,0xf56f9f,0xffd38c]
   const rnd=q.rnd
   at(6.3,1.3,-50*pi/180,()=>{
    // plinth, gilded trim and white frame
    for(const x of [-1.3,0,1.3])B(x,.075,0,.5,.15,.48,fwGold)
    B(0,.23,0,3.2,.20,.36,fwIvory);B(0,.31,0,3.235,.06,.385,fwGold)
    B(0,2.33,0,3.3,.14,.36,fwIvory);B(0,2.385,0,3.32,.03,.34,fwGold);B(0,2.255,0,3.12,.06,.325,fwGold)
    for(const s of [-1,1]){B(s*1.555,1.28,0,.13,2.04,.32,fwIvory);B(s*1.54,.38,.01,.2,.12,.36,fwGold);B(s*1.54,2.18,.01,.2,.1,.36,fwGold);B(s*1.49,1.27,.03,.035,1.86,.34,fwGold)}
    // dense green foliage panel, both faces modelled
    B(0,1.29,0,2.96,1.94,.16,0x367e57)
    for(const s of [-1,1]){
     // leaf sprays behind the blooms
     for(let j=0;j<24;j++){const u=rnd(j*7.3+s*11+1),v=rnd(j*3.1+s*5+21),x=-1.37+2.74*u,y=.44+1.72*v,sz=.2+.14*rnd(j*5+s+3);B(x,y,s*(.125+.02*rnd(j+9)),sz,sz*.7,.075,fwLeaf[j%4],.25*(rnd(j+s)-.5),rnd(j*2+s)*1.5-.75,.42*(rnd(j+4+s)-.5))}
     // climbing roses in gently staggered rows
     for(let row=0;row<7;row++){
      const n=row%2?6:7,step=2.62/(n-1),y=.53+row*.287
      for(let j=0;j<n;j++){const id=row*13+j*3+(s>0?1:0),x=-1.31+j*step+.055*(rnd(id)-.5),yy=y+.045*(rnd(id+4)-.5),sz=.255+.095*rnd(id+8),col=fwBloom[(j*2+row*3+(j%2)+(s>0?1:0))%fwBloom.length];
       B(x,yy,s*(.155+.022*rnd(id+2)),sz,sz*.86,.12,col,.18*(rnd(id+5)-.5),.42*(rnd(id+11)-.5),.36*(rnd(id+17)-.5))
       if((j+row*2)%3===0)B(x,yy,s*(.215+.02*rnd(id+2)),sz*.32,sz*.3,.055,col===0xfff0dc?0xf7b54a:0xffe6a0,.2*(rnd(id+5)-.5),.4*rnd(id+11),.5*rnd(id+17))
      }
     }
     // a few ivy leaves spilling over the top rail and the frame edges
     for(let j=0;j<9;j++){const x=-1.42+j*.355+rnd(j+s*3)*.07,sz=.2+.07*rnd(j*2+s);B(x,2.33+.03*Math.sin(j*1.7),s*.17,sz,.22+sz*.25,.1,j%3?fwLeaf[(j+s+9)%4]:fwBloom[j%fwBloom.length],.2,.3*Math.sin(j+s),.5*Math.sin(j*1.3))}
     for(const side of [-1,1])for(let j=0;j<3;j++){const y=1.95-j*.28;for(const e of [-1,1])B(side*(1.555+(s>0?.06:0)),y+e*.075,s*.13,.2,.23,.19,fwLeaf[(j+(s>0?1:0)+(e>0?1:0))%4],.5*e,.4*s*e,.55*e*side)}
    }
   })
  }
  // -------- wisteria pergola on the right, slightly south: four white columns, overhead crossbeams, two sides hung with purple racemes --------
  {
   const pgWhite=0xfff7ee,pgPearl=0xefe3f3,pgGold=0xe9c48e,pgBeam=0xfff1e6,pgLeaf=[0x3c8e5e,0x4fa365,0x62b774,0x82c984]
   const pgPurple=[[0xd1b3f4,0xb996ea,0xa781e2,0x9771d9,0x8462cf],[0xe1c8f8,0xceb0f1,0xb78fe9,0xa479dc,0x8d66d1],[0xb79deb,0x9d85e3,0x8a70d8,0x775ccc,0x684dbb]]
   at(10.6,2.65,0,()=>{
    for(const sx of [-1.5,1.5])for(const sz of [-1.1,1.1]){
     B(sx,.08,sz,.46,.16,.46,0xf2e9f4);B(sx,.2,sz,.36,.09,.36,pgGold);C(sx,1.29,sz,.29,2.12,.29,pgWhite);B(sx,2.385,sz,.4,.1,.4,pgPearl);B(sx,2.46,sz,.48,.09,.48,pgWhite)
    }
    // main beams carried by the posts, secondary crossbeams, and a row of pale rafters
    for(const sz of [-1.1,1.1]){B(0,2.565,sz,3.34,.17,.2,pgBeam);B(0,2.66,sz,3.36,.035,.08,pgGold)}
    for(const sx of [-1.5,1.5])B(sx,2.565,0,.19,.17,2.42,pgBeam)
    for(const sx of [-1.2,-.6,0,.6,1.2])B(sx,2.675,0,.11,.09,2.52,pgWhite)
    for(const sx of [-1.62,1.62])for(const sz of [-1.1,1.1])B(sx,2.565,sz,.09,.21,.25,pgGold)
    // one dangling raceme: tapering flattened blossoms ending in a small inverted purple cone
    const raceme=(x,y,z,span,pal,lean=0,phase=0)=>{
     for(let t=0;t<5;t++){const f=t/4,yy=y-.13-f*(span-.34),ww=.275-.08*f,A=.28*Math.sin(t*1.9+phase);B(x+lean*f*f,yy,z+.018*Math.sin(t*2.3+phase),ww,.215-.035*f,ww*.78,pal[t],A*.35,.42*Math.sin(t*1.4+phase),A*.8)}
     K(x+lean,y-(span-.1),z,.17,.34,.16,pal[4],0,.2*Math.sin(phase),.1*Math.cos(phase)+Math.PI)
    }
    // north face: a curtain of racemes hanging from the back beam
    for(let j=0;j<14;j++){const u=q.rnd(j*3.7+11),x=-1.4+j*.215+.03*(u-.5),top=2.51+.025*(q.rnd(j+3)-.5),span=1.18+.72*q.rnd(j*5.1+2),pal=pgPurple[(j+(j>6?1:0))%3];raceme(x,top,-1.085+.07*(j%2),span,pal,.06*(u-.5),j*.8)}
    // east face: racemes cascade from the side beam, closing the second side
    for(let j=0;j<11;j++){const u=q.rnd(j*4.3+31),z=-1.01+j*.205+.025*(u-.5),top=2.51+.02*(q.rnd(j+13)-.5),span=1.14+.75*q.rnd(j*6.3+7),pal=pgPurple[(j+2)%3];raceme(1.085+.07*(j%2),top,z,span,pal,.06*(u-.5),j*.7+1.3)}
    // green wisteria foliage and little lilac buds gathered along the two beams
    for(let j=0;j<19;j++){const x=-1.43+j*.159,u=q.rnd(j*7+4),z=-1.1+(j%2?.115:-.06);B(x,2.5+.045*(u-.5),z,.25,.15+.06*u,.2,pgLeaf[j%4],.5*(u-.4),.3*(q.rnd(j+8)-.5),.6*(q.rnd(j+2)-.5));if(j%3===0)B(x+.04,2.455-.04*u,z+.1,.15,.12,.14,pgPurple[0][j%5],.4*(u-.5),.4*u,.7*(q.rnd(j+5)-.5))}
    for(let j=0;j<14;j++){const z=-1.07+j*.163,u=q.rnd(j*9+24),x=1.1+(j%2?.07:-.05);B(x,2.5+.04*(u-.5),z,.2,.15+.06*u,.25,pgLeaf[(j+1)%4],.6*(u-.4),.4*(q.rnd(j+6)-.5),.5*(q.rnd(j+9)-.5));if(j%3===1)B(x-.08,2.45-.04*u,z+.03,.14,.12,.15,pgPurple[1][j%5],.4*(u-.5),.5*u,.7*(q.rnd(j+7)-.5))}
   })
  }
  // -------- six purple / ivory dressed round tables with white chairs and flower posies --------
  const posyCols=[[0xffa6c5,0xffe0ed,0xd7b6ef],[0xf7c0d8,0xfff0d6,0xc8b1eb]]
  for(let ti=0;ti<roundTables.length;ti++){
   const [x,z,seats,cloth,trim,pad,phase]=roundTables[ti],wood=0xfff5ec
   q.roundTable(x,z,1.05,cloth,trim,seats,wood,pad,phase)
   const fc=posyCols[ti%2]
   for(let j=0;j<5;j++){const a=j*1.257+ti*.4,r=j===4?0:.13,bl=j===4?.19:.155;L(x+Math.cos(a)*r,1.285+(j%2)*.028,z+Math.sin(a)*r,bl*2,bl*1.72,bl*2,j===4?0xfff1de:fc[j%3],0,a,0)}
   for(let j=0;j<3;j++){const a=j*2.094+.5;K(x+.245*Math.cos(a),1.24,z+.245*Math.sin(a),.17,.2,.15,j%2?0x74b96c:0x589b61,0,a,-.72)}
  }
  // -------- four rows of four enlarged ceremony chairs (1.2x) beside the aisle, each turned gently inward --------
  for(let ri=0;ri<ceremonyRows.length;ri++){
   const [rowZ,ribbon]=ceremonyRows[ri]
   for(const x of ceremonyCols){const inward=(x>0?1:-1)*((ri+1)*.032+.045);q.chair(x,rowZ,inward,0xfff5e9,0xf4c6da,1.2)}
  }
  // -------- wedding cake table stays at its familiar spot --------
  // -------- central sweet buffet: a long white-clothed table with soft pleats and a three-tier stand --------
  const dx=17.15,dz=-8.90,ivory=0xfff4e8,ivory2=0xfffaf2,blush=0xffd7e2,goldCake=0xe9bb66,lilacIcing=0xd9b9ed
  B(dx,.43,dz,2.9,.82,1.14,ivory);B(dx,.872,dz,3.0,.10,1.24,ivory2);B(dx,.807,dz,3.0,.085,1.24,0xf4dfd2)
  for(let i=0;i<8;i++)C(dx-1.21+i*.345,.62,dz+.568,.22,.68,.12,i%2?0xfff9ee:0xf8e8dc,0,0,0)
  C(dx,.23,dz,3.005,.075,1.24,lilacIcing);B(dx,.81,dz,3.01,.055,.05,goldCake);B(dx,.81,dz+.606,3.01,.055,.05,goldCake)
  // Three-tier pastry stand with a brass stem, embossed plates and little pink and lavender pastries.
  let sx=dx-.9,sz=dz-.02
  C(sx,.943,sz,.62,.06,.62,goldCake);C(sx,.95,sz,.54,.045,.54,0xfff1c4);C(sx,.978,sz,.09,.095,.09,goldCake)
  C(sx,1.10,sz,.09,.25,.09,goldCake);C(sx,1.16,sz,.62,.07,.62,0xffe2a4);C(sx,1.215,sz,.46,.055,.46,0xfff3cf)
  C(sx,1.285,sz,.085,.22,.085,goldCake);C(sx,1.36,sz,.38,.07,.38,goldCake);C(sx,1.40,sz,.31,.05,.31,0xfff4d6);L(sx,1.49,sz,.185,.175,.185,0xff8caf)
  for(let j=0;j<5;j++){const a=j*1.257;L(sx+.255*Math.cos(a),1.025,sz+.255*Math.sin(a),.19,.16,.19,[0xf6a7c8,0xffe4a6,0xc9b0e8,0xa9d9cd,0xf7c5a5][j],0,a)}
  for(let j=0;j<3;j++){const a=j*2.094+.6;L(sx+.165*Math.cos(a),1.165,sz+.165*Math.sin(a),.175,.145,.175,[0xf7b3cf,0xf6d59a,0xd2b8ee][j],0,a)}
  for(let j=0;j<2;j++){const a=j*3.14+.8;L(sx+.10*Math.cos(a),1.315,sz+.10*Math.sin(a),.15,.135,.15,j?0xffd7e5:0xf9c1db,0,a)}
  // A tray of six little frosted cakes and a jug of strawberry lemonade complete the buffet.
  sx=dx+.05;sz=dz+.02;C(sx,.932,sz,.90,.055,.86,0xfff0c8);C(sx,.965,sz,.82,.028,.78,goldCake)
  for(let j=0;j<6;j++){const a=j*pi/3+.35,r=j===5?0:.235,cx=sx+r*Math.cos(a),cz=sz+r*Math.sin(a),cu=[0xe3bfef,0xffb3ce,0xffe29d,0xb6e0d5,0xf8b99d,0xffd3e6][j];C(cx,1.012,cz,.18,.14,.18,mix(cu,0xc686a7,.18));L(cx,1.13,cz,.235,.205,.235,cu);L(cx,1.183,cz,.115,.14,.115,j%2?0xff7fab:0xfff5e5)}
  sx=dx+.985;sz=dz+.01;C(sx,.932,sz,.50,.06,.5,goldCake);C(sx,.98,sz,.35,.28,.35,0xffc6d9);C(sx,1.13,sz,.23,.09,.23,goldCake);C(sx,1.20,sz,.085,.16,.085,goldCake);L(sx,1.31,sz,.18,.17,.18,0xffd3e3);L(sx-.10,1.25,sz,.32,.08,.12,0xff7fab,0,0,.42)
  // -------- stone fountain in its own hedged garden: three dishes, glowing water, thin cone jets --------
  const fx=-14.9,fz=-5.0,stone=0xd9d2e6,stoneHi=mix(stone,0xffffff,.34),stoneLo=mix(stone,0x5b4a8c,.25),water=0x9fe3f5
  C(fx,.17,fz,4.0,.34,4.0,stoneLo);C(fx,.34,fz,4.06,.045,4.06,stoneHi);C(fx,.352,fz,3.55,.03,3.55,water,0,0,0,undefined)
  // bright water sits just above the first dish; glow gives it a lit-from-within ripple
  C(fx,.37,fz,3.36,.016,3.36,0xa9ecfa)
  for(let j=0;j<10;j++){const a=j*pi/5;C(fx+1.52*Math.cos(a),.39,fz+1.52*Math.sin(a),.32,.028,.28,j%2?0xdaf7ff:water)}
  C(fx,.57,fz,.78,.44,.78,stone);C(fx,.76,fz,2.4,.14,2.4,stoneLo);C(fx,.835,fz,2.44,.055,2.44,stoneHi);C(fx,.86,fz,2.06,.03,2.06,water)
  C(fx,1.01,fz,.42,.36,.42,stone);C(fx,1.17,fz,1.2,.12,1.2,stoneLo);C(fx,1.235,fz,1.24,.05,1.24,stoneHi);C(fx,1.255,fz,.96,.035,.96,water)
  K(fx,1.65,fz,.30,1.0,.30,0xbceffb);K(fx-.22,1.50,fz+.02,.16,.62,.16,water,0,0,-.18);K(fx+.22,1.48,fz-.04,.15,.58,.15,0xc9f4ff,0,0,.2)
  glow(fx,1.46,fz,.095,1.18,.095,0xdaf8ff);glow(fx,2.085,fz,.16,.16,.16,0xf3fdff)
  // -------- six mauve stone lanterns, 1.5 m tall, glow heads --------
  for(const [x,z] of lamps){
   const mauve=0xd9d2e6,light=mix(mauve,0xffffff,.35),dark=mix(mauve,0x5c4b86,.22)
   B(x,.07,z,.50,.14,.50,dark);C(x,.21,z,.40,.17,.40,light);C(x,.62,z,.245,.66,.245,mauve);C(x,.955,z,.40,.10,.40,light)
   B(x,1.035,z,.34,.06,.34,dark);glow(x,1.205,z,.275,.265,.275,0xfff0b4)
   for(const sx of [-1,1])for(const sz of [-1,1])B(x+sx*.145,1.205,z+sz*.145,.045,.30,.045,dark)
   K(x,1.445,z,.54,.19,.54,mix(0xb06a8c,0x4a2f72,.25));L(x,1.505,z,.085,.085,.085,0xfff0b4)
  }
  // -------- ceremony dais and the rose arch: two round columns and a half-circle of oversized blooms --------
  C(0,.034,-9.78,7.10,.068,3.86,0xf3dfef);C(0,.071,-9.78,6.78,.040,3.58,0xf9eaf4);C(0,.089,-9.78,6.44,.026,3.28,0xe5c994)
  B(0,.045,-8.05,3.8,.09,.54,0xf9eaf4);B(0,.035,-7.74,4.3,.07,.48,0xf3dfef)
  for(const s of [-1,1]){const x=s*3.15,z=archZ
   C(x,.105,z,.72,.21,.72,goldCake);C(x,.83,z,.46,1.38,.46,0xfff0e2);C(x,1.60,z,.62,.16,.62,goldCake);C(x,1.69,z,.70,.055,.70,0xfff5df)
  }
  const aBerry=3.02,aUp=2.06,aBase=1.57,flowerCols=[0xff9cc0,0xfff9ec,0xb08be0,0xffb6d2,0xd0b1ee,0xff9cc0],leafC=0x6fb35c,nArch=15
  for(let layer=0;layer<2;layer++)for(let i=0;i<nArch;i++){
   const th=.035+(pi-.07)*i/(nArch-1),u=Math.cos(th),v=Math.sin(th),diam=layer===0?.62+.10*((i*2)%3):.55+.30*((i*3)%4)/3
   const x=aBerry*u+(layer===0?.10*(i%2?1:-1):0),y=aBase+aUp*v+(layer===0?-.10-.04*(i%3):.04+.03*Math.sin(i*2.1)),z=archZ+(layer===0?-.055:.055)
   L(x,y,z,diam,diam*.93,diam,layer===0?leafC:flowerCols[i%flowerCols.length],0,i*.3,0)
  }
  for(const s of [-1,1])for(let j=0;j<4;j++){const rr=.19+.055*(j%3);L(s*(3.15+.24*Math.sin(j*1.8)),.38+j*.29,archZ+.25+.13*Math.cos(j),rr*2,rr*1.85,rr*2,flowerCols[(j+(s>0?2:0))%flowerCols.length])}
  L(-3.30,1.59,archZ+.28,.32,.30,.30,leafC);L(3.28,1.60,archZ+.27,.34,.30,.32,leafC)
  // -------- three big flowering topiary trees: clipped green heads, ribbed stone planters and pastel blossoms --------
  const blossom=[[-11.6,3.1],[8.35,6.55],[18.25,2.65]];
  for(let ti=0;ti<blossom.length;ti++){const [x,z]=blossom[ti],g=0x4f9d4e;
   C(x,.17,z,2.52,.34,2.52,stoneLo);C(x,.365,z,2.44,.085,2.44,stoneHi);C(x,.43,z,2.06,.085,2.06,mix(g,0x203a60,.28));
   L(x,1.46,z,2.30,2.13,2.30,g,0,ti*.4,0);L(x-.15,1.57,z+.10,2.08,1.86,1.98,mix(g,0xa8e36d,.26),0,.5,.08)
   const petals=[0xff8fc0,W,0xb08be0,0xffb6d2];for(let j=0;j<15;j++){const a=j*2.399+ti*.7,yy=1.46+Math.sin(a*.7+ti)*.72,rr=Math.cos(Math.asin(Math.max(-.98,Math.min(.98,(yy-1.46)/1.065))))*1.12;const px=x+Math.cos(a)*rr,pz=z+Math.sin(a)*rr*.98,sz=.155+.035*((j+ti)%3);B(px,yy,pz,sz*1.65,sz*1.5,sz,petals[j%4],.35*Math.sin(j),a,.58)}
  }
  // -------- red aisle runner to the altar and the small banana-peel sample mat --------
  B(0,.014,-1.4,2.89,.03,21,0xce1e58)
  for(const j of [-1,1])B(1.44*j,.03,-1.4,.075,.042,21,0xf5cd72)
  // fallen petals in loose clusters near the carpet and bends
  const petalCols=[0xffa6c4,0xfff3f8,0xffc2d8,0xffffff]
  const clusters=[[1.72,7.15,.55,.36,8],[-1.72,4.85,.48,.42,7],[1.72,.9,.44,.54,6],[-1.72,-1.2,.55,.38,7],[4.8,8.75,.48,.32,6],[10.25,9.4,.46,.30,5]]
  let pi0=0
  for(const [cx,cz,rx,rz,n] of clusters)for(let j=0;j<n;j++){const a=j*2.399+pi0*.71,r=Math.sqrt((j+.6)/n),x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz;C(x,.024+j*.0004,z,.14,.014,.14,petalCols[(j+pi0)%4],0,a*.7,0);pi0++}
  // ================= garden landscaping: outer lawns, trees, flowerbeds, footpaths and the scalloped lawns covering the stone edges =================
  {
   const rndG=q.rnd,gLawn=[0x74c66f,0x88d37d],gLawnDark=0x6dbf6b,gLawnHi=0x97dd86,gOutDark=0x79c66d,gOutLight=0xa5df87
   // ---- outer park: broad light and deep green mowing shapes surround the terrace ----
   const outerBlocks=[[-11.2,15.1,18.5,5.2,gOutDark],[10.2,15.2,17.5,5.0,gOutLight],[-9.2,-15.3,16.5,5.2,gOutLight],[10.6,-15.4,16.8,5.0,gOutDark],[-24.7,-5.2,6.8,11.0,gOutLight],[-24.8,6.1,6.8,10.4,gOutDark],[24.6,-6.0,6.8,10.8,gOutDark],[24.7,6.2,6.8,10.6,gOutLight]]
   for(const [x,z,w,d,c] of outerBlocks)C(x,-.026,z,w,.08,d,c)
   // ---- little garden walks outside the three open sides (thin ribbons laid above the outer lawn) ----
   const walk=(pts,w,edge,fill)=>{for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz)+.1,yaw=-Math.atan2(dz,dx),cx=(x0+x1)/2,cz=(z0+z1)/2;B(cx,.002,cz,len,.04,w+.2,edge,0,yaw,0);B(cx,.012,cz,len,.036,w,fill,0,yaw,0)}}
   walk([[-21.4,14.2],[-17.0,14.7],[-12.2,15.05],[-7.2,14.75],[-2.0,14.3],[3.2,14.65],[8.4,15.1],[13.2,14.55],[17.4,14.15],[21.3,14.8]],1.08,0xe6c9da,0xfdf0e2)
   walk([[-22.1,-11.4],[-23.1,-9.2],[-23.9,-6.6],[-24.4,-4.0],[-24.0,-1.5],[-23.2,1.0],[-23.8,3.6],[-24.4,6.0],[-23.3,8.4],[-22.2,10.8]],.96,0xd8c0e6,0xf8e9f3)
   walk([[22.3,11.4],[23.2,9.2],[24.0,6.6],[24.5,4.0],[24.1,1.4],[23.3,-1.2],[23.9,-3.8],[24.6,-6.2],[23.5,-8.8],[22.4,-10.8]],.96,0xe4c8d4,0xfdf0dc)
   walk([[13.05,13.1],[13.25,13.55],[12.75,14.15]],.86,0xe6c9da,0xfdf0e2)
   // ---- trees in the surrounding lawn: rounded flowering-green crowns and a few clipped conifers ----
   const roundTree=(x,z,s,c,hi)=>{at(x,z,(x*7+z*3)%6*.13,()=>{C(0,.74*s,0,.3*s,1.62*s,.3*s,0x9a7358);L(0,2.16*s,0,2.28*s,2.02*s,2.28*s,c);if(hi)L(.42*s,2.58*s,.08*s,1.36*s,1.32*s,1.36*s,hi)})}
   const fir=(x,z,s,c1,c2)=>{at(x,z,0,()=>{C(0,.55*s,0,.24*s,1.24*s,.24*s,0x8d6a54);K(0,1.72*s,0,1.95*s,2.5*s,1.95*s,c1);K(0,3.02*s,0,1.42*s,2.25*s,1.42*s,c2)})}
   const treesR=[[-16.6,16.5,.95,0x55b06c,0x83d586],[-5.0,16.6,.93,0x4fa868,null],[4.0,16.65,1.02,0x57b36e,0x8edc88],[-22.3,-8.2,.95,0x52ac6e,0x82d586],[-22.6,4.5,.9,0x5bb574,null],[22.35,-5.8,.96,0x52ac6e,0x86d687],[22.45,2.75,.9,0x57b36e,null],[-17.9,-14.75,.9,0x53ae6f,null],[-5.6,-15.6,.98,0x58b470,null],]
   for(const t of treesR)roundTree(...t)
   const treesC=[[16.1,16.15,.88,0x3f9e78,0x5cbd8f],[-25.4,-3.9,.92,0x3d9a75,0x57b688],[25.35,9.0,.9,0x44a37b,0x61c090],[9.9,-15.3,.9,0x3f9e78,0x5cbd8f]]
   for(const t of treesC)fir(...t)
   // ---- three oval flowerbeds outside: pale stone edging, leaves and bright little blossoms ----
   const outerBed=(x,z,w,d,cols)=>{C(x,-.035,z,w+.36,.075,d+.36,0xf1ddea);C(x,-.025,z,w,.08,d,0x4fa465);for(let j=0;j<9;j++){const a=j*2.399+.4,r=j===8?0:.33,col=cols[j%cols.length];const u=Math.cos(a)*r*w,v=Math.sin(a)*r*d;B(x+u-.06,.055,z+v,.2,.1,.16,0x3d9a61,.3*j,.5*a,.3);K(x+u,.105+.025*(j%2),z+v,.21+.04*(j%3),.19+.05*(j%2),.21+.04*(j%3),col,0,a,-.16*(j%3-1))}}
   outerBed(-10.7,15.95,3.3,1.42,[0xff8fbd,0xfff0da,0xc9a3ee,0xffc867,0xffb0cf])
   outerBed(19.3,16.15,2.8,1.36,[0xc7a1ef,0xfff0da,0xff8fbd,0xa9ddf3,0xffc867])
   outerBed(-12.0,-15.35,3.1,1.32,[0xffa0c6,0xfff2dd,0xffd06e,0xc7a1ef,0xff8fbd])
   // ---- inner terrace: four corners softened by clipped lawns with a lighter mown heart, and three or four flattened lawn tongues along every side (top +0.02 m) ----
   const lawnLobe=(x,z,w,d,c)=>L(x,-.008,z,w,.05,d,c)
   for(const [x,z,w,d] of [[-20.35,-11.75,6.0,4.7],[20.45,-11.95,5.8,4.3],[-20.5,12.1,5.3,4.1],[20.3,12.05,5.8,4.2]])lawnLobe(x,z,w,d,gLawnDark)
   for(const [x,z,w,d] of [[-19.25,-11.05,3.5,2.35],[19.4,-11.2,3.4,2.15],[-19.45,11.35,3.05,2.15],[19.3,11.3,3.45,2.15]])C(x,.002,z,w,.036,d,gLawnHi)
   const tongues=[
    [-8.0,-12.1,2.9,2.4,gLawn[0]],[6.8,-12.05,3.2,2.7,gLawn[1]],
    [-1.5,12.1,3.0,2.5,gLawn[1]],[3.2,12.15,2.8,2.2,gLawn[0]],[7.9,12.15,3.0,2.3,gLawn[1]],
    [-20.25,-3.0,2.5,2.9,gLawn[1]],[-20.3,3.3,2.55,3.0,gLawn[0]],[-20.25,6.7,2.4,2.5,gLawn[1]],
    [20.25,-4.6,2.5,3.0,gLawn[0]],[20.3,-.05,2.45,2.8,gLawn[1]],[20.3,4.9,2.5,2.8,gLawn[0]]
   ]
   for(const [x,z,w,d,c] of tongues){const westEast=x<-15||x>15;if(westEast)C(x,.002,z,w,.036,d,c);else L(x,-.005,z,w,.05,d,c)}
   // ---- four corner flower clusters: hydrangea-like balls of colour with leaves, set just outside the walkable boundary on the corner lawns ----
   const cluster=(x,z,set)=>{at(x,z,0,()=>{L(0,.25,0,1.5,.72,1.35,0x3f995e);L(-.43,.4,.06,.52,.48,.5,0x4fae67,0,.4);L(.4,.4,-.06,.5,.46,.48,0x58b56c,0,1.1);const arr=[[-.29,.62,.04,.69],[.05,.70,-.04,.75],[.35,.58,.06,.65],[-.06,.48,.25,.52]];for(let j=0;j<arr.length;j++){const [px,py,pz,w]=arr[j];L(px,py,pz,w,w*.92,w*.94,set[j%set.length],0,j*.8,0)}for(let j=0;j<7;j++){const a=j*1.7;B(Math.cos(a)*.58,.44+.12*Math.sin(j*2),Math.sin(a)*.42,.24,.06,.15,j%2?0x58b56c:0x77cd7c,0,a,.5*Math.sin(a))}})}
   cluster(-20.8,-11.72,[0xff9fc4,0xffc4d9,0xfff1e0,0xffb0d0,0xc9a3ef])
   cluster(20.9,-11.55,[0xc9a3ef,0xb890e8,0xffd8ea,0xe4ccf7,0xffb6d4])
   cluster(-20.95,11.42,[0xffb4c8,0xffd9c2,0xfff0da,0xd3b0ee,0xff9fc0])
   cluster(20.85,11.45,[0xd3b0ee,0xffbcd6,0xfff0da,0xb291e3,0xffd18c])
   // a few loose petals and tiny meadow flowers on the corner lawns inside the boundary
   const cornerBits=[[-19.2,-11.0,0xffb7d3],[-18.7,-10.5,0xfff2de],[-19.6,-10.4,0xd0a8ee],[19.25,-11.15,0xfff2de],[19.8,-10.6,0xd0a8ee],[18.8,-10.85,0xffb7d3],[-19.45,11.35,0xffb7d3],[-19.0,10.95,0xfff2de],[-18.75,11.55,0xd0a8ee],[19.3,11.25,0xfff2de],[19.75,10.95,0xffb7d3],[19.1,10.85,0xd0a8ee]]
   for(let bi=0;bi<cornerBits.length;bi++){const [x,z,c]=cornerBits[bi];K(x,.082,z,.17,.155,.17,c,0,bi*.7,0)}
  }
  // ================= keepsakes and flowers: balloon bouquet with gift pile beside the photo wall, flower basket beside the dessert buffet =================
  {
   // ---- gift pile + balloons, tucked against the left end of the photo wall ----
   at(-16.3,-11.18,0,()=>{
    // lavender present under the pile
    B(-.22,.27,.02,.62,.54,.56,0xb99be8);B(-.22,.565,.02,.66,.09,.60,0xd0b8f2);B(-.22,.617,.02,.125,.02,.605,0xffe9a8);B(-.22,.618,.02,.665,.02,.11,0xffe9a8);B(-.22,.29,.312,.125,.52,.03,0xffe9a8);B(.098,.29,.02,.03,.52,.11,0xffe9a8)
    // blush present beside it
    B(.30,.22,.07,.48,.44,.46,0xffb6d1);B(.30,.48,.07,.52,.08,.50,0xffcfe0);B(.30,.526,.07,.105,.02,.505,0xfff3dc);B(.30,.527,.07,.525,.02,.095,0xfff3dc);B(.30,.25,.306,.1,.44,.028,0xfff3dc);B(.544,.25,.07,.026,.44,.09,0xfff3dc)
    // small golden present stacked on top, with a pink ribbon and bow
    B(-.2,.77,0,.38,.32,.36,0xffd47a);B(-.2,.9675,0,.42,.075,.40,0xffe3a0);B(-.2,1.01,0,.085,.018,.405,0xff8fb5);B(-.2,1.011,0,.425,.018,.085,0xff8fb5);B(-.2,.77,.186,.085,.32,.026,0xff8fb5);B(-.004,.77,0,.026,.32,.085,0xff8fb5);B(-.242,1.035,0,.095,.052,.06,0xff8fb5,0,0,.46);B(-.158,1.035,0,.095,.052,.06,0xff8fb5,0,0,-.46);B(-.2,1.035,0,.06,.055,.058,0xffa8c4)
    // seven pastel balloons, slightly tilted outward
    const bals=[[-.08,2.08,-.24,.60,.72,.58,0xff8fb5,-.10],[.24,2.30,-.22,.62,.75,.60,0xc9a2ef,.08],[-.36,2.32,-.25,.58,.70,.56,0xfff0cf,-.12],[.02,2.56,-.22,.55,.69,.54,0xffc39c,.02],[.46,2.02,-.20,.52,.66,.50,0xa9ddf2,.14],[-.20,2.64,-.27,.47,.61,.46,0xffb1c9,-.06],[-.55,2.02,-.23,.50,.64,.50,0xd7b3f5,-.16]]
    for(const [x,y,z,w,h,d,c,rz] of bals)L(x,y,z,w,h,d,c,0,0,rz)
    // fine satin strings gathered into a bow on top of the gifts
    const kx=-.05,ky=1.02,kz=-.12
    for(const [x,y,z,w,h,d,c,rz] of bals){const ex=x+rz*.5,ey=y-h*.47,ez=kz+(z-kz)*.55,dx=ex-kx,dy=ey-ky,len=Math.hypot(dx,dy);B((kx+ex)/2,(ky+ey)/2,(kz+ez)/2,len,.032,.032,c===0xfff0cf?0xffd9b8:0xfff1df,0,0,Math.atan2(dy,dx))}
    B(kx,ky,kz,.13,.065,.055,0xffd47a,0,0,.45);B(kx,ky,kz,.13,.065,.055,0xffd47a,0,0,-.45);B(kx,ky,kz,.066,.07,.07,0xffe7a6)
   })
  }
  {
   // ---- woven flower basket beside the sweet buffet, inside the crescent hedge ----
   at(15.4,-8.0,0,()=>{
    C(0,.30,0,.52,.4,.52,0xd8a66c);C(0,.49,0,.60,.085,.60,0xf0c583)
    for(let j=0;j<8;j++){const a=j*Math.PI/4+.2;B(Math.cos(a)*.243,.3,Math.sin(a)*.243,.05,.32,.05,0xc7945c,0,-a,0)}
    let prev=null;for(let j=0;j<=6;j++){const th=Math.PI*j/6,x=.31*Math.cos(th),y=.5+.38*Math.sin(th);if(prev){const dx=x-prev[0],dy=y-prev[1];B((x+prev[0])/2,(y+prev[1])/2,0,Math.hypot(dx,dy)+.025,.06,.062,0xf0c583,0,0,Math.atan2(dy,dx))}prev=[x,y]}
    for(let j=0;j<8;j++){const a=j*.82+.3;B(Math.cos(a)*.235,.57+.045*Math.sin(j*2),Math.sin(a)*.235,.24,.06,.15,j%2?0x4fa465:0x6bbf72,0,a,.5*Math.sin(a))}
    L(-.18,.665,-.02,.39,.37,.38,0xff8fb5);L(.17,.68,.03,.40,.38,.39,0xc9a2ef);L(0,.82,0,.43,.4,.42,0xfff2da);L(-.12,.76,.15,.35,.33,.35,0xffbf9f);L(.2,.62,.14,.33,.32,.33,0xffd76f)
    B(-.07,.44,.305,.16,.07,.045,0xff9fc0,0,0,.45);B(.07,.44,.305,.16,.07,.045,0xff9fc0,0,0,-.45);B(0,.43,.312,.08,.08,.05,0xffd1e0)
   })
  }
 },
 item({B,L,C,K,O,label,face,duck,cake,W,Y,R,D,G},i,bad){
  if(![3,4,5,7].includes(i)){C(0,.45,0,i===1?1.96:2.37,.9,2,i===1?0x8d6bcb:0x9d79d5);C(0,.92,0,i===1?2.07:2.49,.15,2.13,W);if(i===0)C(0,.855,0,2.4,.07,2.04,0xf5ccd0)}
  if(i===0){cake(0,1,0,1.25);for(let j of [-1,1]){if(bad)duck(j*.33,2.18,0,.72);else{K(j*.28,2.43,0,.61,.66,.53,j<0?W:D);face(j*.28,2.84,0,.54)}}}
  if(i===1){B(0,1.16,0,1.58,.39,1.29,0xd6244b);B(0,1.92,-.61,1.59,1.49,.15,0xd6244b)
  O(0,1.78,0,.91,bad?1.94:1,bad?0xc97819:Y,0)
  if(!bad)L(0,2.26,0,.51,.41,.44,0x78ddff)
  else O(.44,1.61,.42,.64,1.5,0xe38d27,.71)}
  if(i===2){C(0,1.36,0,.46,.78,.48,G);for(let j=0;j<15;j++)L(.57*Math.sin(j),1.88+.26*Math.cos(3*j),.5*Math.cos(j),.54,.59,.54,bad?0x278035:j%2?W:rose)}
  if(i===3){
   const bx=-.56,gx=.66
   L(bx-.06,1.55,-.38,1.48,1.60,.52,0xfff0f4);L(bx,.46,0,1.06,.90,.86,W);C(bx,.115,0,1.12,.12,.91,0xffedf5);C(bx,.235,0,.955,.065,.79,0xffe0ee);L(bx,.975,0,.60,.64,.50,W);C(bx,1.045,0,.615,.095,.523,0xf4a9cb)
   for(let s of [-1,1]){L(bx+s*.31,1.005,.075,.25,.54,.28,W,0,0,-s*.27);L(bx+s*.105,1.12,.31,.235,.39,.23,W,0,0,s*.56)}
   L(bx,1.947,.025,1.30,.76,.96,0xffeef5);L(bx,2.104,-.13,.48,.43,.45,D);L(bx-.12,2.12,-.025,.095,.095,.095,rose);L(bx+.03,2.16,.005,.105,.105,.105,0xffb8d4);L(bx+.135,2.115,-.02,.09,.09,.09,rose)
   face(bx,1.58,.12,1.22);C(bx+.08,.995,.39,.11,.30,.11,0x77bca1);L(bx+.08,1.035,.425,.25,.16,.20,0xffd0de);L(bx+.08,1.16,.405,.31,.22,.34,rose);L(bx+.08,1.185,.595,.205,.195,.145,0xffd9e6);L(bx-.215,1.155,.405,.20,.19,.24,W);L(bx+.225,1.145,.42,.205,.195,.22,0xffa6c5);L(bx+.03,1.225,.42,.185,.18,.22,0xfff1e6)
   for(const s of [-1,1]){B(gx+s*.17,.058,.11,.275,.115,.38,0x211d3d);C(gx+s*.17,.345,.02,.235,.57,.265,D);L(gx+s*.44,1.005,.015,.275,.80,.295,D,0,0,-s*.16)}
   L(gx,1.005,0,.985,1.06,.74,D);B(gx,1.165,.335,.36,.54,.105,W);for(const s of [-1,1])B(gx+s*.117,1.325,.40,.20,.115,.07,W,0,0,s*.46)
   for(const s of [-1,1]){L(gx+s*.114,1.285,.432,.215,.145,.105,0x242244,0,0,s*.15);B(gx+s*.235,1.19,.345,.105,.47,.085,0x343354,0,0,-s*.26)}
   B(gx,1.285,.462,.088,.093,.075,0x15142b);L(gx+.265,1.16,.305,.16,.16,.16,0xff96bb);L(gx+.265,1.185,.381,.085,.085,.075,0xffd6df);face(gx,1.665,.125,1.28);L(gx,2.015,.025,1.38,.595,.975,D);L(gx-.45,1.81,.01,.22,.38,.49,D);L(gx+.45,1.81,.01,.22,.38,.49,D)
   if(bad){for(const [sx,sy,ss,zz] of [[bx,1.58,1.22,.618],[gx,1.665,1.28,.66]])for(const j of [-1,1]){L(sx+j*.182*ss,sy+.062*ss,zz+.024,ss*.375,ss*.38,ss*.145,W);L(sx+j*.066*ss,sy+.07*ss,zz+.079,ss*.12,ss*.148,ss*.054,D)}}
  }
  if(i===4){
   // 拍照墙：粉紫花框、鎏金环、手写体祝福牌，字坏掉时整块牌子仍清晰立在花墙中央。
   const cream=0xffeadb,gold=0xeac38b,frameW=5.84,postX=2.78
   B(0,.10,0,5.92,.20,.50,gold);B(0,.24,.02,5.76,.13,.43,cream)
   for(const s of [-1,1]){B(s*postX,1.89,.02,.25,3.48,.32,cream);B(s*(postX-.05),.42,.09,.34,.20,.38,gold);B(s*(postX-.02),3.26,.09,.36,.16,.39,gold)}
   B(0,3.62,.025,5.86,.24,.36,gold);B(0,3.50,.075,5.50,.09,.32,cream)
   B(0,1.97,.07,5.22,2.94,.12,0xcdb5e8)
   // blush sunrise arch is built from nested cylinders laid on the backdrop
   C(0,1.46,.142,3.05,.035,3.05,0xf5bfda,pi/2,0,0);C(0,1.46,.164,2.42,.03,2.42,0xffd8e8,pi/2,0,0)
   // curtain swags at both upper corners
   for(const s of [-1,1]){C(s*1.98,3.02,.18,.72,.08,.38,s>0?0xf5bfda:0xd3b6ec,0,0,-s*.38);C(s*2.24,2.82,.2,.46,.07,.32,0xffe7f0,0,0,-s*.5);L(s*2.15,3.27,.21,.46,.38,.34,s>0?0xff9dc4:0xc29bea)}
   // wedding rings just above the plaque
   O(-.17,3.075,.22,.63,.42,0xffcf6e,0);O(.15,3.10,.235,.63,.42,0xf49bbf,0)
   B(0,2.07,.25,4.55,2.22,.12,0xfff3fa);B(0,2.07,.318,4.61,.12,.09,gold);B(0,3.21,.318,4.61,.12,.09,gold)
   label(bad?'百年好饿':'百年好合',0,2.11,.395,4.18,1.88,0xfff3fa,0xc12051)
   // roses climb both posts and crown the frame
   const rc=[0xff8fbd,0xffc2d9,0xfff1e4,0xbb94e6]
   for(let j=0;j<7;j++){const x=-2.54+j*.84,y=3.66+.09*Math.sin(j*1.9),rr=.165+.035*((j*2)%3);L(x,y,.22+.055*Math.cos(j),rr*2,rr*1.8,rr*2,rc[j%4],0,j,Math.sin(j))}
   for(let j=0;j<8;j++){const s=j<4?-1:1,k=j%4,x=s*(2.78+.06*Math.sin(k*2)),y=3.20-k*.39;L(x+.10*Math.cos(k*1.7),y,.24,.35,.32,.30,rc[(j+1)%4]);L(x-.11,y-.15,.26,.27,.21,.24,0x74b965,0,k*.6,s*.6);if(k%2===1)L(x+.02,y-.2,.26,.25,.24,.24,rc[(j+2)%4])}
   for(let j=0;j<5;j++){const x=-2.1+j*.48,y=.54+.09*Math.sin(j*2.1);L(x,y,.27,.32,.27,.27,rc[j%4]);L(x+.11,y+.15,.265,.27,.235,.26,0xffc2d9)}
  }
  if(i===5){
   // small velvet runner sample: gold fringe, embroidered rose medallion, bananas scattered only when pranked
   const crimson=0xb51f55,deep=0x8e1847,gold=0xf3c65f,cream=0xfff0ca
   B(0,.064,0,1.68,.05,.98,deep);B(0,.102,0,1.59,.052,.90,crimson)
   for(const s of [-1,1]){B(s*.795,.085,0,.042,.055,.94,gold);B(0,.085,s*.493,.042,.055,1.62,gold)}
   O(0,.139,0,.44,.25,gold,pi/2,0,0);O(0,.145,0,.26,.18,0xffaccb,pi/2,0,0);L(0,.16,0,.15,.10,.15,0xffe8b0)
   for(const s of [-1,1])for(let j=0;j<6;j++)B(s*.865,.055,-.38+j*.152,.075,.031,.06,j%2?gold:cream,0,0,s*.14)
   if(bad){for(let j=0;j<3;j++){const bx=-.48+j*.49,bz=(j%2?.14:-.13),a=.55+j*.85;for(let k=-1;k<=1;k++){L(bx+k*.105*Math.cos(a),.202+ .045*(1-Math.abs(k)),bz+k*.105*Math.sin(a),.22,.095,.14,0xffe14b,0,a,.25*k)}L(bx+.02*Math.cos(a),.248,bz+.02*Math.sin(a),.10,.09,.10,0xf2b53c,0,a)}}
  }
  if(i===6){
   // four little coupe-glass tiers: 1 + 2 + 3 + 4 gold glasses with pale sparkling rims
   const glassC=bad?0x5c1d3a:Y,rim=bad?0xff8c78:0xfff1c4,foot=bad?0x3c142d:0xd6a52e
   for(let level=0;level<4;level++){
    const n=level+1,zBase=(level-1.5)*.355,y=1.035+level*.325
    for(let j=0;j<n;j++){const x=(j-(n-1)/2)*.655
     C(x,y,zBase,.46,.07,.46,foot);C(x,y+.04,zBase,.065,.23,.065,bad?0x74263e:0xf2c143)
     C(x,y+.18,zBase,.48,.055,.48,glassC);C(x+.11,y+.26,zBase-.09,.37,.24,.37,rim)
    }
   }
  }
  if(i===7){B(0,.46,0,4,.93,2,silk);for(let j=-1;j<=1;j++){B(j*1.28,1.31,0,1.13,.73,.16,0xf6a4bd);label(bad?'前任':['同学','亲友','同事'][j+1],j*1.28,1.31,.094,1.1,.69,bad?red:lilac)}}
 }
}
}
const theme=place(),create=(cv,mobile)=>Market.create(cv,mobile,theme)
export {create};export const preview="./thumbs/wedding.webp"