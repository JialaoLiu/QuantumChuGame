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
   const drawSides=facing.slice(0,2)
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
   const n=Math.ceil(Math.hypot(P(i+1)[0]-P(i)[0],P(i+1)[1]-P(i)[1])/(w*.14))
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
const oak=0x773927,red=0xb92642,gold=0xfbbc53,cream=0xffe6b6
const T=Math.PI
const WALLC=0x982b46,DARK=0x4b241d,WALNUT=0x6c3526,MAHOG=0x58271f,HONEY=0xd79a4e,BRASS=0xe4b05a
const CLOTHS={
 red:{main:0xb92642,top:0xcd3a54,trim:0xfbbc53},
 wine:{main:0x8f233f,top:0xa62e4b,trim:0xe8ad58},
 cream:{main:0xffe3b2,top:0xfff0cf,trim:0xb92642},
 teal:{main:0x1b756e,top:0x268e85,trim:0xfbbc53}
}
const SEATS={
 red:{main:0xd23e58,trim:0xffd27a},gold:{main:0xe6b04b,trim:0xffe9b5},
 wine:{main:0x9f2e4d,trim:0xfbbc53},teal:{main:0x258c86,trim:0xfbbc53},cream:{main:0xffe6b6,trim:0xb92642}
}
const seatMix={red:['red','gold','red','gold'],wine:['gold','red','gold','red'],cream:['teal','red','teal','red'],teal:['gold','wine','gold','wine']}
const MENUS={
 steak:['steak','lobster','gratin','salad'],gold:['chicken','lobster','bread','salad'],
 sea:['lobster','bisque','salad','bread'],chef:['steak','chicken','gratin','fruit'],
 feast:['chicken','steak','cheese','bread']
}
const specs=[
 {x:-16.5,z:1.9,r:.82,cloth:'red',menu:'steak',stools:'four'},
 {x:-13.5,z:2.0,r:.82,cloth:'cream',menu:'gold',stools:'four'},
 {x:-8.6,z:-.9,r:.82,cloth:'red',menu:'sea',stools:'four'},
 {x:-3.2,z:-1.35,r:.90,cloth:'teal',menu:'chef',stools:'four'},
 {x:8.3,z:-1.5,r:.90,cloth:'wine',menu:'feast',stools:'four'},
 {x:-18.75,z:10.3,r:.82,cloth:'teal',menu:'sea',stools:'four'},
 {x:-13.9,z:10.3,r:.82,cloth:'red',menu:'steak',stools:'four'},
 {x:-9.1,z:10.3,r:.82,cloth:'cream',menu:'gold',stools:'four'},
 {x:-3.8,z:10.3,r:.82,cloth:'wine',menu:'feast',stools:'four'},
 {x:1.5,z:10.3,r:.82,cloth:'cream',menu:'chef',stools:'four'},
 {x:6.8,z:10.3,r:.82,cloth:'red',menu:'gold',stools:'four'},
 {x:-19.0,z:-10.2,r:.72,cloth:'wine',menu:'steak',stools:'south'},
 {x:-14.0,z:-10.2,r:.72,cloth:'cream',menu:'chef',stools:'south'},
 {x:18.65,z:8.7,r:.72,cloth:'teal',menu:'sea',stools:'west'}
]
const tables=specs.map((t,i)=>{
 const d=t.r+.38;let off=[]
 if(t.stools==='four')off=[45,135,225,315].map(a=>[Math.cos(a*T/180)*d,Math.sin(a*T/180)*d])
 else if(t.stools==='south')off=[0,50,-50].map(a=>[Math.sin(a*T/180)*d,Math.cos(a*T/180)*d])
 else off=[0,50,-50].map(a=>[-Math.cos(a*T/180)*d,Math.sin(a*T/180)*d])
 const mix=seatMix[t.cloth]
 return {...t,index:i,stools:off.map((o,j)=>({x:t.x+o[0],z:t.z+o[1],color:mix[j%mix.length]}))}
})
const PALMS=[[-11.45,-11.25,.96],[-20.25,-4.85,1.0],[-18.1,12.06,.94],[-12.6,12.06,.99],[-6.9,12.06,.88],[-1.2,12.06,.96],[4.0,12.06,.91],[20.18,11.38,1.02],[16.45,6.15,1.9,1.5,2.5]]
const SCREENS=[
 {x:7.9,z:-3.9,w:3.6,d:.55,top:2.72,axis:'x',tone:'pine'},
 {x:-2.8,z:-3.75,w:3.4,d:.6,top:2.72,axis:'x',tone:'red'},
 {x:-17.92,z:1.9,w:.55,d:2.6,top:2.72,axis:'z',tone:'pine'},
 {x:-11.2,z:-3.1,w:2.4,d:1.0,top:2.72,axis:'x',tone:'red'},
 {x:-16.6,z:4.4,w:2.2,d:1.0,top:2.72,axis:'x',tone:'pine'},
 {x:3.7,z:-1.7,w:2.8,d:1.6,top:2.72,axis:'x',tone:'pine'}
]
const RACKS=[
 {x:11.05,z:.2,w:2.4,d:.62,top:2.62,axis:'x',sides:[-1,1]},
 {x:-8.6,z:1.42,w:2.4,d:.62,top:2.62,axis:'x',sides:[-1,1]},
 {x:20.68,z:1.5,w:.64,d:2.8,top:2.62,axis:'z',sides:[-1]},
 {x:11.1,z:2.1,w:2.0,d:.95,top:2.62,axis:'x',sides:[-1,1]}
]
const ETAGERES=[
 {x:-16.5,z:-10.05,w:2.5,d:1.4,top:2.62,tone:0},
 {x:-14.2,z:-2.95,w:2.8,d:1.4,top:2.62,tone:1},
 {x:-8.1,z:-4.0,w:2.8,d:1.4,top:2.62,tone:2},
 {x:-8.8,z:6.15,w:3.2,d:1.22,top:2.62,tone:0},
 {x:-1.0,z:6.45,w:3.2,d:1.22,top:2.62,tone:1},
 {x:8.9,z:6.55,w:3.2,d:1.22,top:2.62,tone:2}
]
const BOOTHS=[
 {x:-16.5,z:-11.94,w:8.6,d:.92,top:2.14,side:'north'},
 {x:20.46,z:8.7,w:1.0,d:3.3,top:2.14,side:'east'}
]
const furniture=[]
for(const t of tables){furniture.push([t.x,t.z,2*t.r,2*t.r,.94]);for(const s of t.stools)furniture.push([s.x,s.z,.56,.56,.61])}
for(const b of BOOTHS)furniture.push([b.x,b.z,b.w,b.d,b.top])
for(const q of RACKS)furniture.push([q.x,q.z,q.w,q.d,q.top])
for(const q of SCREENS)furniture.push([q.x,q.z,q.w,q.d,q.top])
for(const q of ETAGERES)furniture.push([q.x,q.z,q.w,q.d,q.top])
for(const p of PALMS)furniture.push([p[0],p[1],p[3]||.76,p[3]||.76,p[4]||1.92])
furniture.push([20.48,6.58,.7,.7,4.72])
furniture.push([-20.64,4.25,.72,1.9,1.08])
furniture.push([-19.10,7.04,2.1,3.12,1.86])
furniture.push([10.8,-10.48,1.6,.84,1.45])
furniture.push([14.1,4.0,3.2,2.0,2.33])
furniture.push([12.95,-11.69,15.1,1.62,2.42])
furniture.push([18.63,-2.575,3.46,4.65,2.56])
return {
 id:4,key:'bistro',name:'西餐厅',job:'领班',trick:'厨房冒烟',
 tasks:'牛排换拖鞋 银盖藏鸭子 红酒换酱油 价格加三零 龙虾看菜单 名画添胡子 蜡烛换大葱 插马桶塞'.split(' '),
 palette:[0xb9744f,0xc48159,red,oak],uniform:0x241936,helper:0x26273c,cloth:[0x39394e,0xb72542,0xfff7e7,0x8645a0,0xff8654,0x145575],
 areas:[[-6,4,2.81,2.3,1.16],[-14,-5,3,2.3,1.39],[4,-6,4,1.7,1.42],[14,-5,2.4,1.1,1.59],[-6,-6,4,2,1.55],[-20.55,-7,.87,4,3.7,1.571],[-14,5,3,2,1.46],[4,4,3,2.35,1.63]],
 pad:[0,-9,.95,.95,1.2],furniture,outdoor:true,ground:0x3d3a6b,
 root:60.08,tempo:.444,octave:57,level:.074,notes:['02457-','6-5-43','252-3-','40-12-','54321-','20-45-','34321-','0-0---'],chords:[0,7,9,0,5,9,7,0],
 dress({B,L,C,W,D,Y,R},p){
  if(!p.guard&&p.suit===2){C(0,1.67,0,1,.21,.96,W);for(let a of [-1,0,1])L(.34*a,1.86,0,.62,.52,.86,W);B(0,.74,.54,.21,.53,.12,R)}
  else{for(let s of [-1,1])B(s*.115,.94,.533,.23,.159,.1,p.guard?Y:D,0,0,s*.37)
  if(p.guard){for(let s of [-1,1])B(s*.5,.91,.07,.43,.16,.84,Y);B(0,.76,.53,.21,.3,.11,W);C(0,1.59,0,1.04,.17,.99,D);C(0,1.72,0,.91,.22,.86,D)}}
 },
 cleaner({B,R}){B(0,.97,.51,.38,.14,.21,R)},
 effect({L,W},left,t){for(let j=0;j<48;j++)L(Math.sin(j*2)*8,1.55+Math.sin(t+j),-12+((j*.71+t*2)%17),2.8,2.31,2.62,j%3?W:0xc6c5da)},
 backdrop(k){
 const {B,L,C,O,K,glass,label,plant,shade,W,Y,R,G,D,F,pi}=k
 const q=recipes(k)
 const darkWood=DARK,walnut=WALNUT,mahog=MAHOG,honey=HONEY,brass=BRASS,silver=0xcbd8e3,bone=0xfff3df
 // ---------- floor: warm terracotta, lit like the rest of the dining room ----------
 // recessed booth floors and tinsel-like thresholds
 B(-16.5,.018,-12.9,9.04,.014,.72,0x56271f);B(21.42,.018,8.7,.94,.014,3.5,0x56271f)
 // ---------- winding crimson runner ----------
 const route=[[-20.65,0],[-19.1,-.25],[-17.7,-.6],[-16.1,-.85],[-14.2,-1.25],[-12.2,-1.55],[-11.05,-.85],[-11.0,.8],[-11.08,2.4],[-11.05,4.0],[-11.23,5.0],[-11.45,5.85],[-11.45,6.62],[-10.9,7.48],[-9.3,7.96],[-7.0,8.03],[-4.7,8.09],[-2.5,8.08],[0,8.13],[2.5,8.14],[4.8,8.10],[7.0,8.11],[9.4,8.15],[11.2,8.38],[12.2,9.55],[12.25,10.9],[12.65,11.85],[13.0,12.45]]
 q.path(route,2.1,0xd8a441,0xb32a41)
 // ---------- dusk city through the upper-floor windows: official gradient dome, towers, neon ----------
 k.dome([[0,0xffb37a],[.14,0xf5868f],[.4,0x7f6cc6],[1,0x35408f]])
 const SKY=0xd68aa8,BODY=[0x7d6bb0,0xb56a80,0x5f74b5,0xc98a6a],LIT=0xffd27a,BASE=-14
 for(const [x,z,w,d,h,c,far,seed,sides] of [
  [-30,-29,11,8,32,BODY[0],.08,1,[0]],[-17,-27,10,8,36,BODY[2],.06,2,[0]],
  [0,-30,14,8,38,BODY[0],.03,3,[0]],[-44,-32,12,9,38,BODY[1],.26,4,[0]],
  [18.5,-30,10,8,33,BODY[3],.06,5,[0]],[-22,-44,11,9,41,BODY[2],.32,6,[0]],
  [32,-27,12,8,30,BODY[0],.10,7,[0]],[5,-46,12,9,45,BODY[1],.34,8,[0]],
  [24,-45,11,9,40,BODY[0],.31,9,[0]],[43,-43,12,9,42,BODY[2],.35,10,[0]],
  [32,-12,10,12,34,BODY[1],.08,11,[3,2]],[33,2,10,11,38,BODY[2],.06,12,[3]],
  [32,16,11,10,32,BODY[3],.08,13,[3,2]],[34,27,10,9,36,BODY[0],.09,14,[3]],
  [47,-24,11,10,43,BODY[2],.32,15,[3]],[47,-3,11,10,46,BODY[1],.34,16,[3]],
  [46,17,12,10,41,BODY[0],.32,17,[3]],[47,35,11,10,39,BODY[3],.34,18,[3]]
 ])q.tower(x,z,0,w,h,d,c,{far,sky:SKY,lit:LIT,seed,sides,base:BASE})
 q.neon('大 饭 店',0,8.75,-25.93,0,9,2.2,0x3b2560,0xff6fa8)
 // additional west-facing and south-facing blocks so every bank of tall windows opens onto the city
 for(const [x,z,w,d,h,c,far,seed,sides] of [
  [-32,-25,11,10,35,BODY[1],.06,61,[1]],[-32,-12,11,10,42,BODY[2],.05,62,[1]],
  [-33,3,11,14,37,BODY[0],.03,63,[1]],[-32,27,11,10,33,BODY[3],.06,64,[1,0]],
  [-46,-30,11,12,47,BODY[2],.30,65,[1]],[-46,-14,11,11,44,BODY[1],.32,66,[1]],
  [-47,3,12,12,51,BODY[0],.35,67,[1]],[-46,19,11,11,46,BODY[3],.32,68,[1]],[-46,34,11,11,42,BODY[2],.34,69,[1]],
  [-30,30,13,9,36,BODY[0],.07,71,[2]],[-15,29,12,9,42,BODY[1],.05,72,[2]],
  [0,30,14,9,39,BODY[2],.03,73,[2]],[19,30,10,9,34,BODY[3],.06,74,[2]],[32,29,10,9,38,BODY[0],.07,75,[2]],
  [-36,46,12,10,50,BODY[2],.31,76,[2]],[-20,45,11,10,47,BODY[0],.34,77,[2]],[-3,47,12,10,53,BODY[1],.33,78,[2]],
  [14,46,12,10,48,BODY[3],.32,79,[2]],[30,47,12,10,51,BODY[0],.34,80,[2]],[43,46,11,10,45,BODY[2],.36,81,[2]]
 ])q.tower(x,z,0,w,h,d,c,{far,sky:SKY,lit:LIT,seed,sides,base:BASE})
 k.glow(-22.8,-.026,-9,.13,.055,.26,0xffe07a);k.glow(-24.0,-.026,-10.1,.13,.055,.25,0xff4f58)
 for(let i=0;i<26;i++){const u=-16+i*1.12;k.glow(-22.85,-.026,u,.13,.055,.24,i%4===0?0xffa44f:0xffe07a);k.glow(-24.1,-.026,u+.35,.13,.055,.22,0xff4f58)}
 for(let i=0;i<30;i++){const u=(i-14.5)*1.15;k.glow(u,-.026,16.1,.25,.055,.115,i%4===0?0xffa44f:0xffe07a);k.glow(u+.35,-.026,17.35,.24,.055,.115,i%3===0?0xff7b55:0xff4c58)}
 q.neon('大 饭 店',-27.42,4.58,6.6,pi/2,4.3,1.45,0x3b2560,0xff6fa8)
 q.neon('小 酒 馆',-26.98,4.82,-12,pi/2,5,1.35,0x1f3d6b,0x6ff0e0)
 q.neon('大 饭 店',4.5,3.38,25.42,pi,4.6,1.4,0x3b2560,0xff6fa8)
 q.neon('小 酒 馆',19,4.88,25.42,pi,5,1.35,0x1f3d6b,0x6ff0e0)

 q.neon('小 酒 馆',18.5,8.35,-25.93,0,5,1.35,0x1f3d6b,0x6ff0e0)
 // warm head-lamp and ruby tail-lamp ribbons on the streets far below
 for(let i=0;i<32;i++){const u=(i-15.5)*1.18
  k.glow(u,-.026,-16.05,.26,.055,.115,i%4===0?0xffa44f:0xffdf78)
  k.glow(u+.39,-.026,-17.32,.24,.055,.115,i%3===0?0xff7b55:0xff4c58)
 }
 for(let i=0;i<26;i++){const u=-14+i*1.14
  k.glow(23.45,-.026,u,.115,.055,.24,i%4===0?0xffa44f:0xffe07a)
  k.glow(24.62,-.026,u+.32,.115,.055,.22,0xff4f58)
 }
 // ---------- interior shell: burgundy pillars, tall framed windows and gathered drapes ----------
 const wallH=5.0,wallT=.34
 const wineDrape={main:0xa93853,light:0xd7677d,dark:0x78263f}
 const tealDrape={main:0x187672,light:0x3aa39b,dark:0x0f5354}
 const glassTint=0x94c8e6
 function drapeSouth(x,inward,c){
  const z=12.335
  C(x,3.27,z,.39,1.96,.24,c.main)
  C(x+inward*.03,1.075,z,.44,2.03,.26,c.main)
  K(x+inward*.035,2.105,z+.005,.34,.19,.27,gold)
 }
 function drapeWest(z,inward,c){
  const x=-20.81
  C(x,3.27,z,.24,1.96,.39,c.main)
  C(x,1.075,z,.26,2.03,.44,c.main)
  K(x+.005,2.105,z+inward*.035,.27,.19,.34,gold)
 }
 const southBays=[[-20.35,-15.85],[-15.05,-10.15],[-9.35,-4.45],[-3.65,1.25],[2.05,6.95],[7.75,11.15],[15.10,19.95]]
 const southPiers=[[-21.34,-20.35],[-15.85,-15.05],[-10.15,-9.35],[-4.45,-3.65],[1.25,2.05],[6.95,7.75],[11.15,11.65],[14.55,15.10],[19.95,21.34]]
 // south header, top cornice
 B(0,(4.22+wallH)/2,12.5+wallT/2,42.68,wallH-4.22,wallT,WALLC)
 B(0,4.94,12.47,42.5,.11,.08,brass)
 B(0,4.24,12.44,42.3,.13,.11,darkWood)
 for(const [a,b] of southPiers){
  const w=b-a,cx=(a+b)/2
  B(cx,wallH/2,12.5+wallT/2,w,wallH,wallT,WALLC)
  B(cx,2.5,12.465,w-.2,4.48,.065,0x6f3228)
  B(cx,4.03,12.42,w-.22,.10,.08,brass);B(cx,.55,12.42,w-.12,.16,.11,darkWood)
  if(w>.7){B(cx,3.82,12.42,w*.22,.15,.08,brass);B(cx,3.65,12.42,w*.13,.3,.08,brass)}
 }
 for(let i=0;i<southBays.length;i++){
  const [a,b]=southBays[i],w=b-a,cx=(a+b)/2
  glass(cx,2.17,12.555,w-.12,4.04,.045,glassTint)
  B(cx,.075,12.61,w,.15,.25,darkWood)
  B(a+.075,2.18,12.555,.15,4.12,.18,mahog);B(b-.075,2.18,12.555,.15,4.12,.18,mahog)
  const m=w>4?3:2
  for(let j=1;j<m;j++)B(a+w*j/m,2.18,12.535,.09,4.04,.12,mahog)
  B(cx,2.66,12.532,w,.095,.125,mahog)
  B(cx,4.17,12.52,w+.1,.16,.19,darkWood)
  B(cx,4.07,12.45,w+.05,.055,.06,brass)
  C(a+.03,4.23,12.38,.11,.11,.11,gold);C(b-.03,4.23,12.38,.11,.11,.11,gold)
  B(cx,4.235,12.385,w,.065,.065,darkWood)
  const pal=i%3===1?tealDrape:wineDrape
  drapeSouth(a+.24,1,pal);drapeSouth(b-.24,-1,pal)
 }
 // the green exit door sits in its own glazed opening with a transom and walnut casing
 {
  const a=11.65,b=14.55,w=b-a,cx=(a+b)/2
  glass(cx,3.68,12.555,w-.12,1.0,.045,glassTint)
  B(cx,3.18,12.53,w+.08,.14,.15,darkWood)
  B(a+.04,1.65,12.53,.19,3.3,.19,mahog);B(b-.04,1.65,12.53,.19,3.3,.19,mahog)
  B(a+.16,2.17,12.535,.09,4.04,.12,mahog);B(b-.16,2.17,12.535,.09,4.04,.12,mahog)
  B(cx,4.17,12.52,w+.12,.16,.19,darkWood)
 }
 // signature plaque on the tall header, clear of every pane and curtain
 label('小 圆 舞 曲   ·   BISTRO',-7,4.61,12.435,10.8,.64,oak,gold,pi)
 // solid west wall behind the portrait, then a second row of tall west-facing panes
 B(-21+ -wallT/2,wallH/2,-8.67,wallT,wallH,8.16,WALLC)
 B(-20.99,4.94,-8.67,.08,.11,8.0,brass);B(-20.985,.72,-8.67,.09,.11,8.0,darkWood)
 const westBays=[[-4.45,-1.72],[1.85,4.55],[5.05,8.15],[8.60,11.90]]
 // header over the west bays
 B(-21-wallT/2,(4.22+wallH)/2,4.17,wallT,wallH-4.22,17.34,WALLC)
 B(-20.97,4.94,4.17,.08,.11,17.2,brass);B(-20.965,4.24,4.17,.11,.13,17.1,darkWood)
 // west masonry piers (both wall returns flanking the exit are substantial)
 for(const [a,b] of [[-1.72,1.70],[4.55,5.05],[8.15,8.60],[11.90,12.84]]){
  const w=b-a,zc=(a+b)/2
  if(w<=0)continue
  B(-21-wallT/2,wallH/2,zc,wallT,wallH,w,WALLC)
  if(w>.35){B(-20.965,2.5,zc,.065,4.48,w-.18,0x6f3228);B(-20.955,4.03,zc,.08,.10,w-.16,brass);B(-20.955,.55,zc,.11,.16,w-.1,darkWood)}
 }
 for(let i=0;i<westBays.length;i++){
  const [a,b]=westBays[i],w=b-a,zc=(a+b)/2
  glass(-21.15,2.17,zc,.045,4.04,w-.12,glassTint)
  B(-21.08,.075,zc,.25,.15,w,darkWood)
  B(-21.15,2.18,a+.075,.18,4.12,.15,mahog);B(-21.15,2.18,b-.075,.18,4.12,.15,mahog)
  if(w>2.95){B(-21.13,2.18,zc,.12,4.04,.09,mahog);B(-21.13,1.22,zc,.115,4.04,.075,mahog)}
  B(-21.13,2.66,zc,.125,4.04,.095,mahog)
  B(-21.1,4.17,zc,.19,.16,w+.1,darkWood);B(-20.98,4.07,zc,.06,.055,w+.05,brass)
  C(-20.91,4.23,a+.03,.11,.11,.11,gold);C(-20.91,4.23,b-.03,.11,.11,.11,gold)
  B(-20.915,4.235,zc,.065,.065,w,darkWood)
  drapeWest(a+.24,1,tealDrape);drapeWest(b-.24,-1,tealDrape)
 }
 // west exit door transom and casing
 glass(-21.15,3.68,0,.045,1.0,3.12,glassTint)
 B(-21.13,3.18,0,.15,.14,3.34,darkWood)
 B(-21.13,1.65,-1.72,.19,3.3,.19,mahog);B(-21.13,1.65,1.70,.19,3.3,.19,mahog)
 // ---------- north wall with a deep velvet booth alcove; east wall with a second recess ----------
 const nx0=-12.0
 B((nx0+21.34)/2,wallH/2,-12.5-wallT/2,21.34-nx0,wallH,wallT,WALLC)
 B(-16.5,(2.86+wallH)/2,-12.5-wallT/2,9.02,wallH-2.86,wallT,WALLC)
 B(-16.5,2.86,-12.35,9.1,.14,.24,darkWood);B(-16.5,2.76,-12.36,8.78,.065,.20,brass)
 B(-20.99,wallH/2,-12.5-wallT/2+ .0,.2,wallH,wallT,WALLC)
 B(-12.03,1.43,-12.86,.18,2.86,.82,darkWood);B(-21.04,1.43,-12.86,.18,2.86,.82,darkWood)
 B(-16.52,1.5,-13.15,8.94,3.0,.18,0x76233d)
 B(-16.52,.44,-13.03,8.9,.82,.08,0x55261e);B(-16.52,.895,-13.01,8.9,.10,.09,brass)
 for(let x=-20.25;x<=-12.5;x+=.78)B(x,1.72,-13.04,.09,1.42,.05,0x8f304c)
 B(21.045,3.93,8.7,.09,wallH-2.86,3.55,0x6f2d42)
 B(21.02,2.86,8.7,.18,.14,3.55,darkWood);B(21.0,2.76,8.7,.14,.065,3.32,brass)
 B(21.17,1.43,7.02,.75,2.86,.18,darkWood);B(21.17,1.43,10.38,.75,2.86,.18,darkWood)
 B(21.72,1.5,8.7,.18,3.0,3.4,0x136260)
 B(21.58,.44,8.7,.08,.82,3.35,0x55261e);B(21.56,.895,8.7,.09,.10,3.32,brass)
 for(let z=7.35;z<=10.05;z+=.45)B(21.595,1.72,z,.05,1.42,.09,0x238881)
 // east wall: solid north and south sections leave the alcove open between them
 B(21.17,wallH/2,-2.93,wallT,wallH,19.82,WALLC)
 B(21.17,wallH/2,11.63,wallT,wallH,2.42,WALLC)
 // engaged carved pilaster between the wine wall and the teal alcove
 B(20.48,2.36,6.58,.7,4.72,.7,WALLC)
 B(20.48,.28,6.58,.82,.56,.82,darkWood);B(20.48,.60,6.58,.77,.09,.77,brass)
 B(20.48,4.12,6.58,.80,.15,.80,darkWood);B(20.48,4.25,6.58,.87,.10,.87,gold)
 B(20.1,2.42,6.58,.07,3.2,.34,0x6e3329);B(20.48,2.42,6.24,.34,3.2,.07,0x6e3329);B(20.48,2.42,6.92,.34,3.2,.07,0x6e3329)
 // ---------- hanging brass-and-gold pendants, all above camera height ----------
 for(const x of [-18,-9,0,9,18])for(const z of [-8,-1,6]){
  B(x,4.77,z,.05,.46,.05,D)
  K(x,4.36,z,.72,.50,.72,x===0?0xf6b85c:gold)
  L(x,4.135,z,.31,.26,.31,0xfff0c2)
 }
 // slender crown moulding on the solid north and east wall tops
 B(4.68,4.94,-12.47,33.2,.11,.08,brass);B(20.97,4.94,-2.8,.08,.11,19.3,brass);B(20.97,4.94,11.63,.08,.11,2.35,brass)
 // ---------- east wall gallery: gilded mirrors ----------
 for(const z of [3.78,5.42]){
  C(20.955,2.62,z,1.08,.055,1.08,gold,0,0,pi/2)
  C(20.922,2.62,z,.84,.024,.84,0x9fc7d1,0,0,pi/2)
  C(20.904,2.67,z,.60,.012,.25,0xc4e2e3,0,0,pi/2)
 }
 // ---------- open kitchen along the north-east wall ----------
 function drawKitchen(){
  const x0=5.4,x1=20.5,cx=(x0+x1)/2,w=x1-x0,fz=-10.88,bz=-12.5
  B(cx,.47,(bz+fz)/2,w,.86,1.58,0x743528)
  B(cx,.98,(bz+fz)/2,w+.12,.145,1.66,0xffedd0)
  B(cx,.905,fz-.025,w+.08,.065,.10,brass)
  B(cx,.11,(bz+fz)/2,w+.04,.22,1.60,darkWood)
  for(let j=0;j<7;j++){
   const px=x0+.45+j*(w-.9)/6
   B(px,.48,fz+.015,1.78,.59,.075,j%3===1?0x8f2b43:0x864731)
   B(px,.49,fz-.034,1.50,.43,.045,j%3===1?0xa13a51:0x9d5a3d)
   C(px+.56,.61,fz-.09,.055,.23,.055,brass,0,0,pi/2)
  }
  // marbled backsplash and hand-painted tile lines
  B(cx,1.78,bz+.043,w-.12,1.42,.07,0xffe4bb)
  for(let x=x0+.4;x<x1;x+=.62)B(x,1.78,bz+.085,.035,1.36,.025,0xdcb37f)
  for(const y of [1.32,1.78,2.24])B(cx,y,bz+.083,w-.2,.035,.03,0xdcb37f)
  // gleaming copper hood, stacked and riveted
  B(8.2,3.93,bz+.21,.78,1.55,.38,0xa95e42);B(8.2,4.74,bz+.22,.96,.12,.50,gold)
  B(8.2,2.34,bz+.36,3.56,.23,.95,0xa75b3f);B(8.2,2.55,bz+.29,3.0,.27,.83,0xbb6c4b)
  B(8.2,2.8,bz+.24,2.32,.31,.68,0xc77b56);B(8.2,3.04,bz+.19,1.55,.26,.54,0xb36546)
  B(8.2,2.225,bz+.39,3.66,.07,.98,0xe0b05e)
  for(const x of [6.72,7.42,8.2,8.98,9.68])B(x,2.29,bz+.842,.075,.075,.04,gold)
  // range burners and cookware
  B(8.2,1.075,-11.48,2.52,.065,.74,0x252a34)
  for(const x of [7.38,8.2,9.02])B(x,1.112,-11.48,.52,.025,.52,0x11151d)
  C(7.36,1.25,-11.48,.55,.32,.55,0xb96242);C(7.36,1.425,-11.48,.58,.075,.58,0xd78b60);L(7.36,1.50,-11.48,.10,.085,.10,gold)
  B(7.08,1.29,-11.48,.08,.06,.32,0x914a36);B(7.64,1.29,-11.48,.08,.06,.32,0x914a36)
  C(8.2,1.166,-11.42,.40,.11,.40,0x34303a);B(8.2,1.177,-11.12,.09,.055,.48,0x44251d);L(8.2,1.205,-11.42,.17,.075,.17,0xffb14a)
  C(9.03,1.27,-11.5,.46,.37,.46,0xbfcbd2);C(9.03,1.475,-11.5,.48,.07,.48,0xdbe4e7);L(9.03,1.55,-11.5,.085,.08,.085,darkWood)
  // steam wisps over the stockpot: small pale teardrops
  for(const [x,y,z,s] of [[7.25,1.63,-11.44,.14],[7.45,1.74,-11.45,.17],[7.3,1.84,-11.48,.11]])L(x,y,z,s,s*1.45,s,0xfff2dd)
  // stacks of porcelain and copper pans hanging to the right of the range
  for(const [x,h,d] of [[10.3,.28,.42],[10.76,.22,.36],[11.22,.26,.40]])C(x,1.055+h/2,-12.10,d,h,d,bone)
  for(const [x,h,d] of [[10.32,.20,.36],[10.78,.25,.39]])C(x,1.055+h/2,-11.55,d,h,d,0xf6f1e4)
  for(const [x,d] of [[11.95,.48],[12.62,.40],[13.24,.44]]){C(x,2.04,bz+.105,d,.075,d,0xc37950,pi/2,0,0);B(x,2.04+d*.5,bz+.11,.10,d*.52,.075,darkWood)}
  // walnut shelf with bowls, jars and brass pots
  B(15.25,2.46,bz+.26,5.65,.11,.42,walnut);B(15.25,2.39,bz+.47,5.65,.055,.055,brass)
  for(let j=0;j<6;j++){const x=12.78+j*.86
   if(j%2===0){C(x,2.62,bz+.28,.42,.25,.34,bone);C(x,2.70,bz+.28,.30,.08,.25,0xe9d6b0)}
   else{C(x,2.69,bz+.27,.25,.36,.25,j%3?0xb96949:0x55858a);C(x,2.89,bz+.27,.17,.06,.17,gold)}
  }
  // counter pass: warm dishes waiting to be carried out
  const wy=1.053
  for(let j=0;j<3;j++)C(14.02+j*.12,wy+.04,-11.45,.36,.08,.36,bone)
  C(14.15,wy+.10,-11.45,.32,.13,.32,0xd98a3f);L(14.15,wy+.19,-11.45,.24,.10,.20,0xa84c2c)
  C(15.22,wy+.03,-11.3,.47,.07,.34,bone);L(15.22,wy+.105,-11.3,.30,.11,.20,0x9f4528);L(15.02,wy+.135,-11.35,.14,.07,.11,0x5cac56)
  L(16.25,wy+.13,-11.28,.56,.29,.46,silver);L(16.25,wy+.29,-11.28,.11,.10,.11,gold)
  C(17.15,wy+.035,-11.65,.42,.06,.42,bone);C(17.15,wy+.085,-11.65,.33,.05,.33,0xf4a5b8);L(17.15,wy+.135,-11.65,.10,.09,.10,0xb32342)
  B(18.05,wy+.045,-11.38,.95,.07,.55,0xb67a45);for(let j=0;j<3;j++)L(17.74+j*.27,wy+.12,-11.39,.25,.11,.13,0xe2a558,0,.2*j,.1*j)
  // fresh herbs in a copper pot at the end of the pass
  C(19.25,1.17,-11.5,.36,.27,.36,0xb66a47);for(let j=0;j<6;j++)L(19.25+.15*Math.cos(j*1.05),1.4+.06*(j%2),-11.5+.13*Math.sin(j*1.05),.24,.26,.20,j%2?0x4d9d55:0x82c75b)
 }
 drawKitchen()
 // original hand-lettered menu board is kept against the north wall, unobstructed
 B(0,2.04,-12.32,9,3.34,.14,cream)
 label('牛 排     ·     龙 虾     ·     红 酒',0,3.83,-12.12,8.83,.78,oak,gold)
 for(let j of [-2,-1,0,1,2]){C(j*1.62,1.07,-12.04,.93,.12,.96,D);K(j*1.62,1.72,-12.1,.64,1.3,.53,0xff9838)}
 // small brass wall lamps either side of the plaque
 for(const [x,z,ry] of [[-11.0,-12.44,0],[4.85,-12.44,0]]){
  B(x,3.92,z,.24,.32,.09,brass,0,ry,0);K(x,3.80,z,.34,.22,.24,0xd99e52);L(x,3.92,z,.13,.25,.13,0xfff0b5)
 }
 // ---------- open walnut wine cabinets ----------
 function drawRack(q){
  const ax=q.axis==='z',cx=q.x,cz=q.z,W=ax?q.d:q.w,Dp=ax?q.w:q.d
  const rb=(u,y,v,wu,hu,wv,c)=>ax?B(cx+v,y,cz+u,wv,hu,wu,c):B(cx+u,y,cz+v,wu,hu,wv,c)
  rb(0,.17,0,W+.06,.34,Dp+.03,darkWood);rb(0,.345,0,W+.05,.055,Dp+.055,brass)
  rb(0,2.34,0,W+.10,.17,Dp+.04,darkWood);rb(0,2.435,0,W+.17,.065,Dp+.07,0xe2aa55)
  for(const s of [-1,1]){
   rb(s*(W/2-.085),1.38,0,.17,2.24,Dp-.015,walnut)
   rb(s*(W/2-.085),.58,.0,.11,1.32,Dp+.035,0x7b3c2c)
   // fluted pilaster beads facing the room
   for(const v of (ax?[-1,1]:[-1,1]))rb(s*(W/2-.085),1.42,v*(Dp/2+.028),.065,1.0,.045,0x9c5639)
  }
  rb(0,1.35,0,W-.16,1.95,.07,ax?0x3c1e2f:0x471f2a)
  const shelfY=[.405,.975,1.545]
  const woodTones=[0x234b3d,0x2e5548,0x4d2636,0x3d4331,0x603642,0x2a3c50]
  const caps=[0xe6b45d,0xf2d38c,0xd35c5e,0xf4e4c2,0xe0a650]
  for(const sy of shelfY){
   rb(0,sy-.026,0,W-.17,.052,Dp-.045,0x9a5c40)
  }
  for(const sg of q.sides){
   const v=sg*Dp*.228
   for(let r=0;r<shelfY.length;r++){
    const bottom=shelfY[r]+.008,n=Math.max(4,Math.floor((W-.44)/.36))
    for(let j=0;j<n;j++){
     const u=-(W-.50)/2+j*(W-.50)/(n-1)
     rb(u,bottom+.155,v,.128,.31,.128,woodTones[(j+r*2+(sg>0?1:0))%woodTones.length])
     {const fy=bottom+.416,cap=caps[(j+r+sg+6)%caps.length];if(ax)K(cx+v,fy,cz+u,.078,.22,.078,cap);else K(cx+u,fy,cz+v,.078,.22,.078,cap)}
     if((j+r)%3!==1)rb(u,bottom+.17,v+sg*.066,.085,.105,.018,(j+r)%3===0?0xf4dfb4:(j%2?0xd45a5d:0xe7b75c))
    }
   }
  }
  // gold crest and finials
  const c0=ax?cx:cx,c1=ax?cz:cz
  if(ax){
   K(cx,2.635,cz,.28,.29,.24,gold);K(cx-W/2+.01,2.59,cz,.16,.24,.16,gold);K(cx+W/2-.01,2.59,cz,.16,.24,.16,gold)
  }else{
   K(cx,2.635,cz,.24,.29,.28,gold);K(cx,2.59,cz-W/2+.01,.16,.24,.16,gold);K(cx,2.59,cz+W/2-.01,.16,.24,.16,gold)
  }
  shade(cx,cz,W*1.6,Dp*2.2,.018)
 }
 for(const q of RACKS)drawRack(q)
 // ---------- carved rosewood garden buffets: tall grouped occluders between the seating islands ----------
 const etagerTones=[
  {body:0x6a2d34,panel:0x8d2d47,hutch:0x50232e,pot:0x2d7b91},
  {body:0x266d68,panel:0x1a766e,hutch:0x174f4f,pot:0xe3ae56},
  {body:0x7b452f,panel:0xa35d3d,hutch:0x4e2a21,pot:0x92364e}
 ]
 const etagerGreen=[0x2e8b58,0x50a961,0x7cc268,0x238367]
 function drawEtagere(q,idx){
  const x=q.x,z=q.z,w=q.w,d=q.d,c=etagerTones[q.tone],zh=z-d*.14,dh=d*.56
  shade(x,z,w*1.24,d*1.72,.02)
  // plinth, cabinet, carved end blocks
  B(x,.145,z,w+.06,.29,d+.045,darkWood)
  B(x,.525,z,w,.70,d,c.body)
  B(x,.994,z,w+.055,.10,d+.05,darkWood)
  B(x,1.052,z,w+.085,.052,d+.08,brass)
  for(const sg of [-1,1]){
   B(x,.57,z+sg*(d/2+.018),w-.30,.47,.045,c.panel)
   for(let j=-1;j<=1;j++)B(x+j*w*.255,.57,z+sg*(d/2+.05),.075,.36,.035,j===0?brass:c.hutch)
   for(const sx of [-1,1])B(x+sx*(w*.405),.57,z+sg*(d/2+.052),.11,.55,.065,walnut)
  }
  // tall hutch, velvet/glass back, gilded shelves and pilasters
  const y0=1.06,y1=2.285
  B(x,(y0+y1)/2,zh,w-.30,y1-y0,dh,c.hutch)
  const zf=zh+dh/2+.022
  B(x,1.695,zf,w-.58,1.06,.05,c.panel)
  for(const yy of [1.30,1.70,2.10])B(x,yy,zf+.032,w-.64,.07,.065,brass)
  for(const sx of [-1,1])B(x+sx*(w/2-.235),1.67,zf+.028,.17,1.16,.09,walnut)
  for(let j=0;j<3;j++){
   const bx=x+(j-1)*w*.24
   for(let k=0;k<3;k++)B(bx,1.33+k*.40,zf+.068,.25,.19,.035,[0xf1dfbd,0xc78a65,0x4a9e94][(j+k+idx)%3],0,.06*(j-1),0)
  }
  B(x,2.332,zh,w-.18,.155,dh+.16,darkWood)
  B(x,2.441,zh,w-.12,.065,dh+.20,gold)
  B(x,2.29,zf+.085,w-.38,.075,.12,walnut)
  for(const sx of [-1,1])B(x+sx*(w/2-.25),2.325,zf+.075,.19,.19,.13,brass)
  K(x,2.535,zh,.34,.20,.25,gold);K(x-w*.26,2.50,zh,.17,.17,.18,brass);K(x+w*.26,2.50,zh,.17,.17,.18,brass)
  // porcelain planters with clipped cypress topiary on the counter top
  for(const [sx,sz,sc] of [[-.285,.245,1],[.285,.245,.93],[0,-.045,.68]]){
   const px=x+sx*w,pz=z+sz*d
   C(px,1.055+.085*sc,pz,.38*sc,.17*sc,.34*sc,c.pot)
   C(px,1.055+.17*sc,pz,.405*sc,.035*sc,.365*sc,gold)
   K(px,1.055+.365*sc,pz,.47*sc,.40*sc,.41*sc,etagerGreen[(idx+0)%4],0,.22*sx,0)
   K(px,1.055+.61*sc,pz,.39*sc,.39*sc,.34*sc,etagerGreen[(idx+1)%4],0,-.18*sx,0)
   K(px,1.055+.81*sc,pz,.28*sc,.31*sc,.26*sc,etagerGreen[(idx+2)%4],0,.12*sx,0)
  }
 }
 for(let i=0;i<ETAGERES.length;i++)drawEtagere(ETAGERES[i],i)

 // ---------- carved troughs with lattice screens and cloud-pine bonsai ----------
 function bonsai(x,y,z,s,potColor,flip){
  const d=flip?-1:1
  C(x,y+.105*s,z,.42*s,.21*s,.34*s,potColor)
  C(x,y+.203*s,z,.455*s,.055*s,.375*s,0xf1d6a1)
  C(x,y+.232*s,z,.34*s,.025*s,.28*s,0x462820)
  C(x-.015*s,y+.38*s,z,.085*s,.34*s,.075*s,0x6e432b,0,0,.14*d)
  C(x+.04*s*d,y+.52*s,z,.075*s,.33*s,.07*s,0x7b4c2f,0,0,-.38*d)
  C(x+.06*s*d,y+.66*s,z,.055*s,.27*s,.055*s,0x7a4a30,0,0,-.25*d)
  K(x-.15*s*d,y+.575*s,z,.48*s,.29*s,.41*s,0x3e8f5e,0,s*.22,.08*d)
  L(x+.14*s*d,y+.67*s,z,.48*s,.29*s,.43*s,0x55aa61,0,s*.5,-.06*d)
  L(x+.04*s*d,y+.80*s,z,.40*s,.24*s,.38*s,0x78c268,0,s*.3,0)
  K(x-.18*s*d,y+.725*s,z+.02,.32*s,.23*s,.31*s,0x69b967,0,-s*.2,-.1*d)
  B(x+.12*s*d,y+.255*s,z+.10*s,.18*s,.10*s,.16*s,0x8e959c,.25,.6,.2)
  B(x-.09*s*d,y+.25*s,z-.11*s,.15*s,.085*s,.16*s,0x767e88,-.18,.3,-.2)
  K(x-.19*s*d,y+.285*s,z+.09*s,.16*s,.12*s,.16*s,0x5cad67)
  K(x+.14*s*d,y+.28*s,z-.07*s,.13*s,.11*s,.13*s,0xa5b0b4)
 }
 function drawScreen(q){
  const ax=q.axis==='z',cx=q.x,cz=q.z,W=ax?q.d:q.w,Dp=ax?q.w:q.d
  const rb=(u,y,v,wu,hu,wv,c)=>ax?B(cx+v,y,cz+u,wv,hu,wu,c):B(cx+u,y,cz+v,wu,hu,wv,c)
  rb(0,.405,0,W,.79,Dp,0x6a3326)
  rb(0,.13,0,W+.04,.24,Dp+.035,0x48211b)
  rb(0,.49,0,W-.09,.48,.045,0x8c4631)
  // gilded lozenges along the trough front
  for(let j=-Math.floor(W/.45)+1;j<Math.floor(W/.45);j++){
   rb(j*.45,.50,Dp/2+.028,.18,.18,.032,0xa9653b)
   rb(j*.45,.50,Dp/2+.047,.085,.085,.024,gold)
  }
  rb(0,.812,0,W+.06,.075,Dp+.055,honey);rb(0,.851,0,W+.03,.026,Dp+.03,0xffe0a0)
  const vLat=-Dp*.14,frame=0x55271f,bars=q.tone==='pine'?0xd99a47:0xd46e58
  rb(0,2.06,vLat,W+.035,.075,.23,gold)
  rb(0,1.975,vLat,W-.035,.115,.24,frame)
  rb(0,.94,vLat,W-.06,.085,.19,frame)
  for(const sg of [-1,1]){
   rb(sg*(W/2-.055),1.46,vLat,.13,1.08,.20,frame)
   rb(sg*(W/2-.155),1.17,vLat+.01,.10,.42,.09,frame)
   rb(sg*(W/2-.155),1.87,vLat+.01,-sg*.10,.46,.09,frame)
  }
  const n=Math.max(4,Math.round((W-.29)/.225))
  for(let j=0;j<=n;j++)rb(-(W-.29)/2+j*(W-.29)/n,1.495,vLat,.068,.93,.085,bars)
  for(let j=0;j<4;j++)rb(0,1.115+j*.245,vLat,W-.19,.075,.10,j%2?bars:0xe0aa58)
  // little porcelain trough with moss, sculpted pine and scholar rocks
  const front=Dp*.098,potA=q.tone==='pine'?0x2d7891:0x8f344c,potB=q.tone==='pine'?0xd8c199:0x2d7d82
  if(W>3){
   bonsai(cx-W*.255,.855,cz+front,1.02,potA,false)
   bonsai(cx+W*.255,.855,cz+front,.76,potB,true)
   for(let j=0;j<5;j++)L(cx-.05+j*.105,.96+(j%2)*.10,cz+front+j*.02,.20,.25,.12,j%2?0x4e9c5f:0x75bb63,0,.3*j,.16*(j%2?1:-1))
  }else{
   bonsai(cx-.52,.855,cz+front,W>2.6?1.02:.88,potA,false)
   bonsai(cx+.57,.855,cz+front,W>2.6?.80:.66,potB,true)
  }
  shade(cx,cz,ax?Dp*2.6:W*1.34,ax?W*1.34:Dp*3.6,.019)
 }
 // custom layout for the three screens, so the vertical one also gets its pair of trees in the right direction
 for(const q of [SCREENS[0],SCREENS[1],SCREENS[3],SCREENS[4],SCREENS[5]])drawScreen(q)
 // third screen is vertical: draw with along-z planter and trees offset in x toward the dining room
 {
  const q=SCREENS[2],cx=q.x,cz=q.z,W=q.d,Dp=q.w
  const rb=(u,y,v,wu,hu,wv,c)=>B(cx+v,y,cz+u,wv,hu,wu,c)
  rb(0,.405,0,W,.79,Dp,0x5d2b22);rb(0,.13,0,W+.04,.24,Dp+.035,0x421d18);rb(0,.49,0,W-.09,.48,.045,0x80402d)
  for(let j=-Math.floor(W/.45)+1;j<Math.floor(W/.45);j++){rb(j*.45,.50,Dp/2+.028,.18,.18,.032,0x996039);rb(j*.45,.50,Dp/2+.047,.085,.085,.024,gold)}
  rb(0,.812,0,W+.06,.075,Dp+.055,honey);rb(0,.851,0,W+.03,.026,Dp+.03,0xffe0a0)
  const vLat=-.078,frame=0x55271f,bars=0xd99a47
  rb(0,2.06,vLat,W+.035,.075,.23,gold);rb(0,1.975,vLat,W-.035,.115,.24,frame);rb(0,.94,vLat,W-.06,.085,.19,frame)
  for(const sg of [-1,1]){rb(sg*(W/2-.055),1.46,vLat,.13,1.08,.20,frame);rb(sg*(W/2-.155),1.17,vLat+.01,.10,.42,.09,frame);rb(sg*(W/2-.155),1.87,vLat+.01,-sg*.1,.46,.09,frame)}
  const n=12
  for(let j=0;j<=n;j++)rb(-(W-.29)/2+j*(W-.29)/n,1.495,vLat,.068,.93,.085,bars)
  for(let j=0;j<4;j++)rb(0,1.115+j*.245,vLat,W-.19,.075,.10,j%2?bars:0xe0aa58)
  bonsai(cx+.055,.855,cz-.62,1.02,0x2d7891,false);bonsai(cx+.055,.855,cz+.64,.79,0xd8c199,true)
  for(let j=0;j<5;j++)L(cx+.06,.97+(j%2)*.1,cz+.04+j*.09,.12,.25,.20,j%2?0x4e9c5f:0x75bb63,0,.3*j,.16*(j%2?1:-1))
  shade(cx,cz,Dp*2.6,W*1.34,.019)
 }
 // ---------- generous potted palms in glazed planters ----------
 const palmPot=[0x2d7a8b,0x8f344c,0x267e76,0xe0aa54]
 const palmLeaf=[0x2f8a58,0x4ea65d,0x7bbf63,0x26866a,0x3d9960]
 for(let i=0;i<PALMS.length;i++){
  const [x,z,s]=PALMS[i],pc=palmPot[i%palmPot.length]
  shade(x,z,1.3*s,1.3*s,.02)
  C(x,.275*s,z,.59*s,.50*s,.59*s,pc)
  C(x,.145*s,z,.61*s,.07*s,.61*s,gold);C(x,.535*s,z,.64*s,.075*s,.64*s,0xf0d6a4)
  C(x,.84*s,z,.095*s,.56*s,.085*s,0x6b432c,0,0,.06)
  for(let j=0;j<7;j++){
   const a=j*T*2/7+.23*i
   K(x+Math.cos(a)*.20*s,.91*s+(j%3)*.095*s,z+Math.sin(a)*.20*s,.46*s,.90*s+(j%2)*.13*s,.23*s,palmLeaf[(j+i)%palmLeaf.length],0,-a,.58+(j%3)*.09)
  }
  for(let j=0;j<2;j++)K(x+.05*s*(j*2-1),1.03*s,z-.035*s*j,.36*s,1.08*s,.2*s,palmLeaf[(j+2)%palmLeaf.length],0,.5*j,.22*(j*2-1))
 }
 // ---------- host / cashier counter ----------
 {
  const x=14.1,z=4.0,y=1.065
  shade(x,z,4.5,3.0,.019)
  B(x,.105,z,3.08,.21,1.88,darkWood)
  B(x,.54,z,2.98,.77,1.82,0x74382d)
  B(x,.94,z,3.22,.09,2.02,gold);B(x,1.0,z,3.17,.13,1.96,0xffefd3)
  for(let j=0;j<18;j++)B(x-1.33+j*.156,.55,z+.923,.078,.60,.07,j%2?0x99583d:0x864831)
  B(x,.84,z+.963,2.95,.045,.045,brass);B(x,.27,z+.963,2.95,.045,.045,brass)
  for(const s of [-1,1])B(x+s*1.495,.52,z,.085,.73,1.74,0x652d25)
  // brass till with pale display face and little keys, a bell and leather menus
  const rx=x-.55,rz=z-.12
  B(rx,1.093,rz,.68,.075,.42,0xc4944b);B(rx,1.148,rz,.61,.055,.39,0x4b2c29)
  B(rx,1.295,rz-.055,.48,.23,.25,0xc08a43);B(rx,1.31,rz+.077,.33,.13,.03,0xfff2cf)
  for(let j=0;j<3;j++)for(let k=0;k<2;k++)B(rx-.16+j*.16,1.197,rz+.107+k*.072,.088,.035,.045,gold)
  C(rx+.07,1.43,rz-.055,.17,.055,.08,gold)
  L(x+.73,1.115,z+.24,.23,.145,.23,gold);C(x+.73,1.075,z+.24,.23,.035,.23,darkWood);B(x+.73,1.205,z+.24,.07,.06,.07,0x8d5b2d)
  B(x+.71,1.088,z-.31,.53,.035,.36,0x7d2a3d,0,.15,0);B(x+.71,1.117,z-.31,.49,.022,.32,cream,0,.15,0)
  // a small ceramic posy for the host
  C(x+1.13,1.14,z-.38,.13,.16,.13,0x2b7f98);C(x+1.13,1.225,z-.38,.09,.06,.09,gold)
  for(const [dx,dz,c] of [[-.045,0,0xffd66b],[.04,.025,0xff8eae],[-.005,-.045,0xfff2df]]){
   C(x+1.13+dx,1.29,z-.38+dz,.03,.15,.03,0x4a9653)
   C(x+1.13+dx,1.378,z-.38+dz,.115,.075,.115,c)
  }
  // tall brass torchiere casting a warm pool of light over the till
  C(x+.93,1.105,z+.47,.31,.07,.31,brass);C(x+.93,1.625,z+.47,.085,1.05,.085,brass);C(x+.93,1.86,z+.47,.19,.06,.19,gold)
  L(x+.93,2.105,z+.47,.30,.34,.30,0xffe6a0);K(x+.93,2.08,z+.47,.35,.23,.35,gold)
 }
 // ---------- waiting bench against the west wall ----------
 {
  const x=-20.64,z=4.25
  shade(x+.08,z,1.0,2.25,.019)
  B(x-.03,.305,z,.60,.15,1.72,darkWood)
  for(const s of [-1,1]){B(x+.02,.13,z+s*.72,.48,.15,.10,darkWood);B(x-.22,.13,z+s*.72,.12,.22,.13,darkWood);B(x-.25,.59,z+s*.915,.11,.67,.12,darkWood);L(x-.25,.935,z+s*.915,.17,.11,.17,gold)}
  L(x+.01,.458,z,.612,.205,1.76,0xa83550)
  L(x-.285,.785,z,.25,.54,1.73,0x7e2841)
  B(x+.31,.385,z,.04,.055,1.6,brass);B(x-.36,.997,z,.08,.085,1.82,darkWood)
  L(x-.105,.685,z-.37,.22,.36,.42,0x23817b,0,.1,-.18)
  L(x-.12,.67,z+.34,.21,.34,.40,0xe3ad55,0,-.12,.16)
  for(const dz of [-.62,-.21,.21,.62])B(x-.149,.815,z+dz,.055,.055,.055,gold,0,0,.785)
 }
 // ---------- raised corner stage with a grand piano ----------
 {
  const x=-19.1,z=7.04,y=.22
  shade(x,z,2.6,3.55,.021)
  B(x,y/2,z,2.1,y,3.12,0x4a211c)
  B(x,y+.009,z,2.0,.026,3.0,0x8f2541)
  B(x,y+.024,z+.0,2.03,.012,.055,gold);B(x,y+.024,z-.0,2.03,.012,.055,gold)
  // gold piping along the stage top, inset from the edges
  for(const s of [-1,1]){B(x+s*.955,y+.026,z,.032,.015,2.94,gold);B(x,y+.026,z+s*1.455,1.94,.015,.032,gold)}
  B(x+1.048,.108,z,.045,.165,2.86,0x7a3b2b);B(x+1.066,.196,z,.025,.035,2.90,brass)
  for(let j=-2;j<=2;j++)B(x+1.067,.108,z+j*.54,.026,.085,.22,brass,0,0,.78)
  // inset half-step
  B(x+.875,.072,z,.34,.145,1.0,walnut);B(x+.875,.15,z,.35,.026,1.02,honey)
  const px=x+.01,pz=z-.25
  // gilded case rim, midnight-lacquer body, three legs
  C(px,y+.78,pz,1.29,.17,1.74,0xb68749)
  L(px,y+.835,pz,1.22,.285,1.66,0x20212d)
  for(const [dx,dz] of [[-.42,-.53],[.39,-.44],[.34,.50]]){
   C(px+dx,y+.34,pz+dz,.095,.68,.095,0x20212d);C(px+dx,y+.035,pz+dz,.165,.07,.165,gold)
  }
  C(px+.36,y+.57,pz-.16,.032,.70,.032,brass,-.13,0,0)
  // warm satin panel of the raised lid
  L(px+.035,y+1.265,pz-.025,1.18,.075,1.62,0xd09a50,0,0,.46)
  B(px+.43,y+1.26,pz+.08,.028,.42,.03,brass,0,0,-.08)
  // keyboard south end, ebony naturals, ivory accidentals and music desk
  B(px,y+.846,pz+.885,1.12,.12,.40,0x2a1c23)
  B(px,y+.932,pz+.915,1.035,.075,.33,0xfff0d2)
  B(px,y+.904,pz+1.10,1.11,.045,.05,gold)
  for(const dx of [-.405,-.265,-.115,.045,.195,.345,.48])B(px+dx,y+.994,pz+.891,.058,.058,.205,0x171923)
  B(px,y+1.025,pz+.415,.68,.045,.085,0x1d1924);B(px,y+1.132,pz+.39,.75,.285,.065,0x26212c,-.15,0,0)
  B(px,y+1.158,pz+.426,.36,.20,.025,0xfff1cf,-.15,0,0)
  for(const dx of [-.095,0,.095])B(px+dx,y+1.169,pz+.451,.045,.015,.012,0x8a6545,-.15,0,0)
  // crimson velvet piano bench
  B(px,y+.40,pz+1.405,.82,.09,.34,0x7b273c);B(px,y+.477,pz+1.405,.77,.095,.33,0xb33a53)
  B(px,y+.338,pz+1.405,.82,.035,.04,gold)
  for(const sx of [-.31,.31])for(const sz of [-.115,.115])B(px+sx,y+.19,pz+1.405+sz,.07,.38,.07,0x251b21)
 }

 // ---------- velvet banquettes tucked into the two deep alcoves ----------
 {
  const x=-16.5,cols=[0x972b47,0xa93350],backs=[0x80233f,0x902a47]
  shade(x,-12.12,10.6,1.7,.022)
  B(x,.325,-12.35,8.22,.55,1.16,0x52251d)
  B(x,.355,-11.565,8.22,.13,.12,darkWood);B(x,.425,-11.49,8.14,.04,.055,brass)
  B(x,1.0,-12.94,8.2,1.13,.15,0x5a2922);B(x,2.075,-12.94,8.26,.12,.25,darkWood);B(x,2.13,-12.935,8.22,.035,.26,brass)
  for(let j=0;j<4;j++){
   const cx=x+(j-1.5)*2.02
   B(cx,.505,-12.115,1.975,.235,1.20,cols[j%2])
   B(cx,.622,-12.12,1.90,.035,1.12,j%2?0xbd4962:0xaf3b57)
   B(cx,1.445,-12.775,1.955,1.255,.29,backs[j%2])
   B(cx,1.63,-12.635,1.70,.07,.05,j%2?0xa63d5a:0x98314d)
   // diamond buttons stitched into each back panel
   for(const dx of [-.44,.44])B(cx+dx,1.47,-12.62,.09,.09,.045,gold,0,0,.785)
  }
  B(-19.38,.742,-12.10,.38,.38,.17,0x23817b,0,.14,.12)
  B(-19.03,.72,-12.17,.35,.34,.16,0xe3ad55,0,-.25,.1)
  B(-13.93,.73,-12.11,.37,.37,.17,0xd86178,0,.16,.1)
 }
 {
  const z=8.7,cols=[0x1a7975,0x208781],backs=[0x105c5a,0x166d69]
  shade(20.78,8.7,1.95,4.05,.022)
  B(20.82,.325,8.7,1.52,.55,3.14,0x103f3f)
  B(20.065,.355,8.7,.12,.13,3.06,darkWood);B(20.0,.425,8.7,.055,.04,2.98,brass)
  B(21.50,1.0,8.7,.15,1.13,3.06,0x0d4d4d);B(21.48,2.075,8.7,.25,.12,3.15,darkWood);B(21.46,2.13,8.7,.26,.035,3.12,brass)
  for(let j=0;j<3;j++){
   const zc=z+(j-1)*1.065
   B(20.72,.505,zc,1.37,.235,1.06,cols[j%2])
   B(20.72,.622,zc,1.29,.035,.98,j%2?0x2c9b95:0x258c86)
   B(21.31,1.445,zc,.29,1.255,1.035,backs[j%2])
   B(21.175,1.63,zc,.05,.07,.90,j%2?0x1d7773:0x166c68)
   for(const dz of [-.24,.24])B(21.16,1.47,zc+dz,.045,.09,.09,gold,0,0,.785)
  }
  B(20.785,.735,8.08,.17,.38,.37,0xe3ad55,0,.15,.12)
  B(20.77,.73,9.25,.17,.37,.36,0xa93452,0,-.2,-.12)
 }
 // ---------- deep private lounge booth in the north-east alcove ----------
 {
  const x=18.63,z=-2.575
  shade(x,z,3.95,5.15,.022)
  B(x,.085,z,3.34,.17,4.53,0x2d1820)
  B(x,.195,z,3.18,.06,4.36,0x7d3037)
  // high button-tufted east banquette
  B(20.185,.62,z,.38,1.22,4.38,0x5d2030)
  for(let j=0;j<5;j++){
   const zc=-4.26+j*.85
   B(20.10,1.37,zc,.38,1.88,.80,j%2?0x8e2b49:0x842642)
   B(20.10,2.34,zc,.46,.08,.88,0x6e2940)
   for(const dz of [-.22,.22]){B(19.899,1.53,zc+dz,.035,.11,.11,gold,0,0,.785);B(19.899,1.86,zc+dz,.035,.11,.11,gold,0,0,.785)}
  }
  B(20.26,2.37,z,.50,.14,4.48,darkWood);B(20.255,2.455,z,.54,.05,4.5,brass)
  K(20.27,2.575,z,.32,.24,.32,gold)
  for(const s of [-1,1])K(20.27,2.535,z+s*1.42,.2,.19,.2,gold)
  B(19.62,.57,z,.84,.22,4.30,0xa13652);B(19.62,.692,z,.86,.042,4.22,0xb64360)
  // matching side wings form a U of tall carved, upholstered partitions
  for(const s of [-1,1]){
   const wz=z+s*2.185
   B(x-.01,1.145,wz,3.24,2.29,.44,s<0?0x672b28:0x602721)
   B(x-.01,.24,wz,3.35,.31,.51,darkWood)
   B(x-.01,2.30,wz,3.36,.14,.52,darkWood);B(x-.01,2.385,wz,3.38,.06,.55,brass)
   const inner=wz-s*.235
   B(x-.08,1.15,inner,2.74,1.69,.055,0x902c4a)
   for(let j=-1;j<=1;j++)B(x-.08+j*.90,1.15,inner-s*.035,.075,1.56,.045,j===0?brass:0x652032)
   for(const dx of [-.50,.50])for(const yy of [.86,1.42])B(x-.08+dx,yy,inner-s*.04,.10,.10,.045,gold,0,0,.785)
   B(x-.35,1.18,wz-s*.40,2.45,1.42,.06,0xa43b56)
   for(let j=0;j<4;j++)B(x-.35+(j-1.5)*.58,1.18,wz-s*.435,.06,1.28,.035,j%2?brass:0x75243b)
   B(x-.35,.57,wz-s*.32,2.44,.20,.50,0xc14966);B(x-.35,.682,wz-s*.32,2.38,.035,.48,0xd05c77)
   for(const sx of [-1,1])K(x+sx*1.625,2.495,wz,.18,.18,.18,gold)
  }
  // intimate round table inside, laid with a candle lamp, glasses and small dishes
  const tx=18.69,tz=-2.54,top=1.0
  C(tx,.62,tz,1.56,1.05,1.56,0xffe0a5);C(tx,.41,tz,1.70,.80,1.70,0xffd999)
  K(tx,.16,tz,1.83,.18,1.83,0xc38c47)
  C(tx,top+.024,tz,1.62,.048,1.62,gold);C(tx,top+.047,tz,1.58,.040,1.58,0xfff4d8)
  // turned brass lamp at the centre
  C(tx,top+.085,tz,.20,.07,.20,brass);C(tx,top+.225,tz,.075,.24,.075,brass);C(tx,top+.35,tz,.25,.045,.25,brass)
  C(tx,top+.48,tz,.19,.24,.19,0xfff0ba);K(tx,top+.68,tz,.28,.19,.28,0xffda78)
  // plates, wine goblets and a pair of candlesticks
  for(const [dx,dz] of [[-.46,-.24],[.46,-.24],[-.46,.24],[.46,.24]]){C(tx+dx,top+.075,tz+dz,.28,.035,.28,0xfff8e6);C(tx+dx,top+.10,tz+dz,.19,.036,.15,0xe3a34e)}
  for(const [dx,dz,col] of [[-.22,.45,0xc2546b],[.22,.45,0xffe089],[-.22,-.45,0xffe089],[.22,-.45,0xc2546b]])K(tx+dx,top+.13,tz+dz,.10,.12,.10,col,pi,0,0)
  for(const s of [-1,1]){K(tx+s*.62,top+.20,tz,.11,.33,.11,0xfff0c4,pi,0,0);C(tx+s*.62,top+.075,tz,.105,.05,.105,gold)}
 }
 // ---------- brass serving trolley parked at the kitchen pass ----------
 {
  const x=10.8,z=-10.48
  shade(x,z,2.08,1.35,.022)
  for(const sx of [-1,1])for(const sz of [-1,1]){
   C(x+sx*.655,.129,z+sz*.29,.25,.085,.25,0x24202b,pi/2,0,0)
   C(x+sx*.655,.129,z+sz*.29,.095,.105,.095,gold,pi/2,0,0)
   C(x+sx*.67,.67,z+sz*.28,.06,1.06,.06,brass)
  }
  B(x,.302,z,1.40,.07,.62,darkWood);B(x,.824,z,1.46,.085,.68,walnut);B(x,.875,z,1.49,.028,.71,brass)
  B(x+.765,1.08,z,.065,.065,.61,brass);B(x+.714,1.075,z-.265,.125,.055,.055,brass);B(x+.714,1.075,z+.265,.125,.055,.055,brass)
  // lower shelf: folded linen, plates and a bread basket
  B(x-.31,.355,z,.42,.07,.40,0xb2354e,0,.12,0);B(x-.31,.39,z,.39,.055,.37,0xffe8b0,0,-.08,0)
  for(let j=0;j<3;j++)C(x+.11,.387,z-.09*j,.25,.04,.25,bone)
  C(x+.36,.37,z+.13,.29,.09,.23,0xa96137)
  // top: silver cloche, a bottle in an ice bucket, patisserie and glasses
  C(x-.43,.946,z-.015,.40,.065,.40,bone);L(x-.43,1.035,z-.015,.425,.24,.425,silver);K(x-.43,1.177,z-.015,.095,.09,.095,gold)
  C(x-.43,.938,z+.13,.15,.035,.15,gold)
  C(x+.38,.965,z-.035,.275,.18,.275,silver);C(x+.38,1.052,z-.035,.30,.035,.30,0xe2ecf0)
  C(x+.38,1.13,z-.035,.10,.30,.10,0x1e493d);C(x+.38,1.31,z-.035,.052,.15,.052,0x1e493d);C(x+.38,1.397,z-.035,.064,.045,.064,gold)
  C(x+.045,1.00,z+.02,.23,.145,.23,0xc7607d);C(x+.045,1.09,z+.02,.215,.085,.215,0xffd9d3);B(x+.045,1.155,z+.02,.07,.07,.07,0xc52b4a,0,.5,0)
  for(const dx of [-.25,.27]){C(x+dx,.972,z+.04,.105,.18,.105,0xdce9e8);C(x+dx,.99,z+.04,.083,.10,.083,0xefaa57)}
 }
 // ---------- plush round stools and table linens ----------
 function drawStool(s){
  const c=SEATS[s.color]
  shade(s.x,s.z,.72,.72,.017)
  C(s.x,.47,s.z,.56,.115,.56,c.main)
  K(s.x,.392,s.z,.61,.105,.61,c.trim)
  for(let j=0;j<3;j++){const a=j*T*2/3+.36,dx=Math.cos(a),dz=Math.sin(a);B(s.x+dx*.165,.205,s.z+dz*.165,.078,.405,.078,0x4d271c,0,-a,.04)}
 }
 const TOP=.855
 function serve(kind,x,z,ry,top,u){
  const ca=Math.cos(ry),sa=Math.sin(ry),q=(lx,lz)=>[x+(lx*ca+lz*sa)*u,z+(-lx*sa+lz*ca)*u]
  if(kind==='steak'){
   C(x,top+.033,z,.49*u,.055,.335*u,gold,0,ry,0);C(x,top+.057,z,.442*u,.036,.29*u,0xfff8e7,0,ry,0)
   let [px,pz]=q(.005,0);L(px,top+.135,pz,.35*u,.15*u,.225*u,0xa94927,0,ry,0)
   for(const o of [-.054,0,.054]){let [a,b]=q(.005,o);B(a,top+.201,b,.25*u,.022,.024*u,0x632615,0,ry,0)}
   let [gx,gz]=q(-.125,-.07);B(gx,top+.188,gz,.125*u,.05,.065*u,0x4e9c55,0,ry+.4,.22)
   ;[gx,gz]=q(.10,.07);B(gx,top+.205,gz,.09*u,.045,.065*u,0xf3c55b,0,ry+.2,0)
  }else if(kind==='lobster'){
   C(x,top+.033,z,.535*u,.058,.37*u,gold,0,ry,0);C(x,top+.058,z,.49*u,.036,.325*u,0xfff8e8,0,ry,0)
   let [px,pz]=q(.05,0);L(px,top+.134,pz,.29*u,.155*u,.19*u,0xe94b35,0,ry,0)
   ;[px,pz]=q(-.126,.004);K(px,top+.148,pz,.15*u,.25*u,.15*u,0xd93c2d,0,ry,pi/2)
   ;[px,pz]=q(-.238,.016);K(px,top+.126,pz,.15*u,.11*u,.12*u,0xee653f,pi/2,ry-.2,0)
   for(const sg of [-1,1]){;[px,pz]=q(.185,.087*sg);K(px,top+.153,pz,.185*u,.125*u,.14*u,0xf15a38,0,ry-sg*.32,0)}
   ;[px,pz]=q(-.17,-.105);B(px,top+.155,pz,.105*u,.06*u,.065*u,0xffd15a,0,ry+.4,0)
   ;[px,pz]=q(-.015,.115);B(px,top+.159,pz,.12*u,.05*u,.07*u,0x5bad58,0,ry-.3,0)
  }else if(kind==='chicken'){
   C(x,top+.034,z,.515*u,.058,.36*u,gold,0,ry,0);C(x,top+.059,z,.47*u,.036,.315*u,0xfff8e8,0,ry,0)
   let [px,pz]=q(0,0);L(px,top+.145,pz,.35*u,.22*u,.25*u,0xc97d2f,0,ry,0)
   for(const sg of [-1,1]){
    ;[px,pz]=q(.175,sg*.063);K(px,top+.15,pz,.20*u,.13*u,.115*u,0xdb913e,0,ry+sg*.3,0)
    ;[px,pz]=q(.272,sg*.086);B(px,top+.164,pz,.072*u,.055,.07*u,0xffedc4,0,ry+sg*.3,0)
    ;[px,pz]=q(.02,sg*.112);B(px,top+.16,pz,.11*u,.042,.07*u,0x5cad56,0,ry+sg*.4,0)
   }
   ;[px,pz]=q(-.105,.105);B(px,top+.158,pz,.075*u,.055,.075*u,0xe94b45,0,ry+.3,0)
  }else if(kind==='bisque'){
   C(x,top+.085,z,.38*u,.16*u,.38*u,0xfff2dc);C(x,top+.176,z,.30*u,.045*u,.30*u,0xe46d3e)
   let [px,pz]=q(.035,.015);K(px,top+.205,pz,.135*u,.09*u,.10*u,0xffb06b,0,ry+.3,0)
   ;[px,pz]=q(-.065,-.035);B(px,top+.204,pz,.085*u,.036,.085*u,0x64a95a,0,ry+.4,0)
   ;[px,pz]=q(-.055,.06);B(px,top+.204,pz,.08*u,.035,.08*u,0xfff4db,0,ry+.2,0)
   ;[px,pz]=q(.075,.045);B(px,top+.20,pz,.08*u,.035,.08*u,0xaed96b,0,ry-.3,0)
  }else if(kind==='salad'){
   C(x,top+.06,z,.36*u,.125*u,.36*u,0xfff4e2)
   K(x,top+.156,z,.235*u,.16*u,.225*u,0x4ca653,0,ry+.2,0)
   let [px,pz]=q(-.07,.045);K(px,top+.158,pz,.16*u,.16*u,.14*u,0x80c653,0,ry+.5,.25)
   ;[px,pz]=q(.078,-.022);K(px,top+.153,pz,.145*u,.14*u,.13*u,0x2d915f,0,ry-.3,-.22)
   ;[px,pz]=q(.06,.068);B(px,top+.172,pz,.09*u,.075,.085*u,0xe84d4a,0,ry+.3,0)
   ;[px,pz]=q(-.066,-.07);B(px,top+.17,pz,.085*u,.065,.085*u,0xffcf53,0,ry-.4,0)
   ;[px,pz]=q(-.01,-.085);B(px,top+.165,pz,.075*u,.05,.075*u,0xa5579d,0,ry+.5,0)
  }else if(kind==='gratin'){
   C(x,top+.038,z,.43*u,.075*u,.31*u,0xd2a15b,0,ry,0);C(x,top+.056,z,.395*u,.10*u,.28*u,0xfff8e8,0,ry,0)
   let [px,pz]=q(0,0);K(px,top+.116,pz,.36*u,.115*u,.235*u,0xd28a42,0,ry,0)
   for(const [lx,lz,c] of [[-.09,-.035,0x9a6039],[.015,.035,0x7b4b30],[.09,-.025,0xa76b3e]]){
    ;[px,pz]=q(lx,lz);B(px,top+.165,pz,.075*u,.035,.06*u,c,0,ry+.3,0)
   }
   for(const [lx,lz] of [[-.04,.055],[.055,-.06]]){;[px,pz]=q(lx,lz);B(px,top+.17,pz,.06*u,.03,.035*u,0x62a64e,0,ry-.4,0)}
  }else if(kind==='bread'){
   C(x,top+.086,z,.39*u,.17*u,.31*u,0xb26735);B(x,top+.178,z,.35*u,.045,.282*u,0xffe8c4,0,ry,0)
   let [px,pz]=q(-.01,0);B(px,top+.231,pz,.235*u,.12*u,.142*u,0xd58b3d,0,ry+.18,.10)
   ;[px,pz]=q(.055,.038);B(px,top+.224,pz,.205*u,.10*u,.112*u,0xe3a24d,0,ry-.45,.12)
   ;[px,pz]=q(-.095,-.025);B(px,top+.23,pz,.125*u,.09*u,.185*u,0xcc8236,0,ry+.55,0)
  }else if(kind==='cheese'){
   C(x,top+.026,z,.455*u,.048*u,.35*u,0x9a5a3a)
   let [px,pz]=q(-.118,.018);C(px,top+.077,pz,.164*u,.045,.164*u,0xb33b49);C(px,top+.111,pz,.142*u,.032,.142*u,0xd35c63)
   ;[px,pz]=q(.045,-.068);B(px,top+.087,pz,.17*u,.085*u,.105*u,0xffc64b,0,ry+.22,0)
   ;[px,pz]=q(.065,.048);B(px,top+.079,pz,.15*u,.07*u,.10*u,0xffdd7a,0,ry-.3,0)
   for(const [lx,lz] of [[.105,.075],[.15,.087],[.128,.118]]){;[px,pz]=q(lx,lz);B(px,top+.105,pz,.062*u,.062*u,.062*u,0x8d579f,0,ry+.5,0)}
   ;[px,pz]=q(-.06,-.085);B(px,top+.071,pz,.10*u,.032,.085*u,0xf2d58f,0,ry+.4,0)
  }else if(kind==='fruit'){
   C(x,top+.032,z,.24*u,.064*u,.24*u,gold);C(x,top+.112,z,.37*u,.145*u,.37*u,0x2e7f98)
   let [px,pz]=q(-.065,-.025);L(px,top+.19,pz,.16*u,.15*u,.155*u,0xff9a3d)
   ;[px,pz]=q(.07,.025);K(px,top+.223,pz,.155*u,.155*u,.155*u,0xe94b49)
   ;[px,pz]=q(.0,.098);K(px,top+.20,pz,.13*u,.125*u,.12*u,0x9c5ca8,0,ry+.1,0)
   ;[px,pz]=q(-.005,-.088);K(px,top+.215,pz,.14*u,.155*u,.14*u,0xffcc45)
   ;[px,pz]=q(.01,-.005);B(px,top+.267,pz,.055*u,.055*u,.06*u,0x5aa856,0,ry+.4,.3)
  }
 }
 function drawFeast(t,c){
  const x=t.x,z=t.z,r=t.r,u=r/.82,a=(r-.19*u)/Math.SQRT2
  for(const [sx,sz] of [[-a,-a],[a,-a],[-a,a],[a,a]]){
   const px=x+sx,pz=z+sz
   C(px,TOP+.031,pz,.36*u,.058,.36*u,0xfff8e8)
   B(px,TOP+.079,pz,.152*u,.06,.115*u,0xe1a04c,0,.35*sx/.82,0)
  }
  // two wine goblets and a little brass candle lamp on every table
  for(const [dx,dz,col] of [[-.31,-.30,0xb72f4d],[.31,.30,0xffdf86]]){
   let gx=x+dx*u,gz=z+dz*u
   B(gx,TOP+.018,gz,.11*u,.034,.11*u,gold,0,dx*2,0);B(gx,TOP+.066,gz,.037*u,.105*u,.037*u,0xd7a84e)
   K(gx,TOP+.13,gz,.125*u,.165*u,.125*u,col,pi)
  }
  {const lx=x+.30*u,lz=z-.30*u;B(lx,TOP+.015,lz,.16*u,.03,.16*u,brass);C(lx,TOP+.105,lz,.075*u,.20*u,.075*u,gold);K(lx,TOP+.245,lz,.13*u,.20*u,.13*u,0xffe583);K(lx,TOP+.205,lz,.085*u,.12*u,.085*u,0xfff7d6)}
  // porcelain posy: ceramic vase, slender cut stems and three bright blossoms
  const vase=t.cloth==='wine'||t.cloth==='teal'?0x2b8199:0xf1e3ca
  C(x,TOP+.097,z,.132*u,.195*u,.132*u,vase)
  K(x,TOP+.218,z,.135*u,.145*u,.135*u,vase)
  const bouq={red:[0xff8fae,0xffe27a,0xfff7e2],wine:[0xffd36b,0xff8fae,0xfff3da],cream:[0xe85a7d,0xffc857,0xff9ab5],teal:[0xffd46e,0xfff0da,0xff85a6]}[t.cloth]
  const bloom=[[-.06,0],[.045,.035],[.015,-.045]]
  for(let j=0;j<3;j++){
   const dx=bloom[j][0]*u,dz=bloom[j][1]*u
   B(x+dx*.65,TOP+.322*u,z+dz*.65,.027*u,.262*u,.027*u,0x4b9453,0,0,dx>0?-.16:.18)
   K(x+dx,TOP+.42*u,z+dz,.148*u,.115*u,.148*u,bouq[j])
   B(x+dx,TOP+.455*u,z+dz,.052*u,.024*u,.052*u,j%2?0xfff1b0:0xf5b44c,0,.4*j,0)
  }
  K(x-.118*u,TOP+.36*u,z+.04*u,.105*u,.145*u,.075*u,0x4b9d59,0,.4,.55)
  K(x+.125*u,TOP+.365*u,z-.04*u,.105*u,.145*u,.075*u,0x4b9d59,0,-.4,-.55)
  // four generous dishes around the flowers, shifted from table to table
  const arr=MENUS[t.menu],K0=arr.length,shift=t.index%K0,d=r*.383
  const kinds=[arr[shift%K0],arr[(shift+1)%K0],arr[(shift+2)%K0],arr[(shift+3)%K0]]
  serve(kinds[0],x,z-d,0,TOP,u)
  serve(kinds[1],x+d,z,pi/2,TOP,u)
  serve(kinds[2],x,z+d,0,TOP,u)
  serve(kinds[3],x-d,z,pi/2,TOP,u)
 }
 function drawTable(t){
  const c=CLOTHS[t.cloth],D=2*t.r,x=t.x,z=t.z
  shade(x,z,D*1.52,D*1.48,.018)
  C(x,.43,z,D,.80,D,c.main)
  K(x,.11,z,D+.13,.095,D+.13,c.trim)
  C(x,.823,z,D+.075,.064,D+.075,c.top)
  const fold={red:0x9e1e38,wine:0x741b32,cream:0xe8c892,teal:0x145e59}[t.cloth]
  for(let i=0;i<12;i++){const a=i*T/6+.16,R=t.r+.014;let f=i%2?fold:c.main;B(x+Math.cos(a)*R,.49,z+Math.sin(a)*R,.13,.59,.065,f,0,-a-Math.PI/2,0)}
  for(const s of t.stools)drawStool(s)
  drawFeast(t,c)
 }
 for(const t of tables)drawTable(t)
 // ---------- coffered cream ceiling with rosewood beams (in-world roof for play cameras) ----------
 k.glow(0,4.985,0,42.12,.19,25.12,0xf0d6ad)
 for(const z of [-10,-6,-2,2,6,10]){k.glow(0,4.835,z,41.72,.145,.20,0x5a3026);k.glow(0,4.855,z,41.72,.055,.26,0xd9a552)}
 for(const x of [-18,-12,-6,0,6,12,18]){k.glow(x,4.832,0,.20,.15,25.05,0x5a3026);k.glow(x,4.855,0,.26,.055,25.05,0xd9a552)}
 // sunburst rosettes around the central pendants
 for(const x of [-18,-9,0,9,18])for(const z of [-8,-1,6])C(x,4.81,z,1.30,.045,1.30,0xd8ae6a)

 },
 item({B,L,C,O,K,duck,label,glass,face,cake,W,D,R,Y,G},i,bad){
 const silver=0xc6d9eb
 if([0,1,6,7].includes(i)){C(0,.46,0,2.49,.93,2.15,red);C(0,.94,0,2.73,.13,2.33,cream);C(0,1.03,0,1.92,.1,1.61,W)}
 if(!i){if(!bad){L(0,1.21,0,1.47,.34,1.05,0x9b3c1c);for(let j=-2;j<=2;j++)B(j*.211,1.36,0,.074,.055,.68,0x512018,0,.28)}
 else for(let j of [-1,1]){L(j*.36,1.19,0,.62,.19,1.49,0x0098e4);L(j*.36,1.37,-.22,.66,.41,.61,0x5fdfff)}}
 if(i===1){let y=bad?2.49:1.09;L(0,y,0,1.86,1.26,1.63,silver);C(0,y+.68,0,.31,.22,.28,gold);if(bad)duck(0,1.09,0,1.14)}
 if(i===2){B(0,.51,0,4,1,1.7,oak);for(let j=-2;j<=2;j++){C(j*.72,1.42,0,.48,.86,.47,bad?D:red);C(j*.72,1.99,0,.21,.42,.22,bad?R:gold);label(bad?'酱油':'红酒',j*.72,1.45,.25,.54,.34,cream,D)}}
 if(i===3){B(0,1,0,2.4,2,.41,oak);label('牛排',0,1.63,.23,2,.55,oak);label(bad?'￥68000':'￥68',0,.91,.24,2.27,.72,oak,Y)}
 if(i===4){B(0,.46,0,4,.92,2,oak);glass(0,1.29,0,4,1.18,2,0x35ddff)
 const h=bad?1.62:.98;face(0,h,0,1.11,R);for(let j of [-1,1]){L(j*.81,h,.17,.66,.77,.55,R);B(j*.21,h+.54,0,.045,.71,.048,R,0,0,-.41*j)}
 if(bad){B(0,1.31,.63,1.4,.72,.13,oak);label('菜单',0,1.31,.71,1.38,.7,oak,gold)}}
 if(i===5){B(0,2,0,4,3.75,.54,gold);B(0,2,.26,3.73,3.49,.17,0x207b7f);face(0,2.19,.42,2.42);L(0,3,.79,2.34,.88,1.49,D);if(bad)for(let a of [-1,1])L(.49*a,1.97,1.56,1.27,.41,.28,D,0,0,.29*a)}
 if(i===6)for(let j of [-1,0,1]){C(j*.51,1.48,0,.18,.8,.18,W);if(bad)for(let s of [-1,1])C(j*.51+s*.12,2.14,0,.17,.78,.18,G,0,0,-s*.28);else L(j*.51,1.99,0,.2,.34,.19,Y)}
 if(i===7){cake(0,1.06,0,1.06);if(bad){K(0,2.26,0,.79,.51,.79,R);C(0,2.89,0,.13,1.23,.13,oak)}}
 }
}
}

const theme=place(),create=(cv,mobile)=>Market.create(cv,mobile,theme)
export {create};export const preview="./thumbs/bistro.webp"