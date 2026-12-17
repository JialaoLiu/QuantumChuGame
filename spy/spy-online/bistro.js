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

const theme=place(),create=(cv,mobile)=>Market.create(cv,mobile,theme),track=arrangement(theme,"SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYzLjEuMTAyAAAAAAAAAAAAAAD/+2jAAAAAAAAAAAAAAAAAAAAAAABJbmZvAAAADwAAACAAAC5oAA8PDxcXFx8fHyYmJi4uLjY2Nj4+PkVFRU1NTU1VVVVdXV1kZGRsbGx0dHR8fHyDg4OLi4uLk5OTm5uboqKiqqqqsrKyurq6wcHBycnJydHR0dnZ2eDg4Ojo6PDw8Pj4+P///wAAAABMYXZjNjMuMS4AAAAAAAAgIAAAAAAkBYAAAAAAAAAuaNkjgAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+2jEAAGP/iKHKgS9CjE7oEGkCmnVAAAEWsDUlAFMIFkYChABQGDeAMThiQSmOMiBXPOx80L5mpaSKTOeZ2dv///+zs7skikanzQ3N0E1f/+ZWmk0PjISaaabTTTQ3//pr/7T7EmmmhjAMpWAkMjEmkILTTSGAyNptNNNNp+nORUKYVHggoHyKZnZ3///2dnYxhwuBmDZnZtm9KrOAggSEIntaSIWvL4ba279+kjE5/yh3JmL3LF0Gi2HAKA8qEeDJuETSX4rgUP5e/SpPIMLPvgXPuXv/kOw/t7/hJv1AwBv6nRjuRp+p0I1QMXO5FAG+dz1PUDRgAR1epGQn6BCUCN9CfneuTQhKnbDi5FOs75GUhKE20AAB0fP/EB5nX8QKmqAA8oZNBPzOQYoCxGNDA2EB40hocEmy4b9qCKkUweFobOEx1L78NtByryvFpa72Js3fd+3UXO69SALOdoagoWAQD4KFi//+2jEIwAaOgEOTbDWyrkdpzWcGb9Gy+VqJG1ilHUqCQPhdOysHqGSDBSTxAAgEgeIatekPPIZfD8+HQJA86QUCAuiWT/tDEItpu2f7KjD8jn1/qa8w90nzTz7e7/ZAyojE5uhNPbHp1n1VHlZ8uI2femxrP2xDuh4xj9ZzEdMt7yPDzVRNZ8p6zI1y6eCp+QsiX/9h/n8zaDp+2597pQPkCSksttsrZJCw09Eode97H4dh+k3SsZQkOBFKi3SmkYjp/mDRJmI+OBgw9xkfWRrDyaggGCB5Yp0XsBUjEFMDAKIKILvVhLfiR5bATTJZagj4/LYzLn4jMeeBciRDXl5pGJ0NQbuzJ0miLTm09HKYBTrpSZ1l9FFdFoHUmfNwekxSVhqP10uIy3UfBnJGadzf6Hl3fzQRQLvdiJ+7fTWyv/2Y+zDIv1FDlIik3/f1QCxfSakaVEIimXZGH+I+OMualJe3x260Cr/+2jEDIAVof83R6RVqiC/Zd2DCqHAd6Hs+UYhDKtskpC31FYwDRCE1RkVroCQkXQRYTShk55r25ihBttyUhSuz8IKR3YHjonBhdthjb2KlT0gJC4baE8mHW3rFoHI0b4RnJecPOdMYogTR6QOTRpt9iHn4XD9d57aUT+7OhXQjXO/6WafedyK5CKc5wggOdBCgCh3S04x3RqIUlSeZnr2kYW0BjIBvP2IRACS22qFNiQYk5oVIt9mUiZ+9jhO43a3K3JhiIyl+Lcts61XjNSpGbG46CpmAIBpb4GA1MyqzfM+31RV0+oKO3e+Xa61HSudWdtclNJF+TklKpUfKhpnUt1K9WlzMYzlu9/dF5dOsqapVOi/0NK/+1Pt+j8ptkNN/YlN5nNL+8uVwSLivadtytUAFWMqgh3hYYGKRWYZyoGdQsMHvCwGMNgNIt1HZYWupDVhq62QqOMVcijl3wumai/S+Y/FW5P/+2jEGwOVUckeTjB2irYh5AnspTDM/LOF6TsVmHLQA4AY2cma4tutLsu0suQFKEWi6IrhWO/+11yQ7RFyx9Lbomq8cS+1F/di43zNYiBIZSM/Ode6f/DXYy3t0alOM90T8rmpSpkUlnO/8n8Mi/L/1Op6mZaPdiQo494LmeQKiQb/fO8p+3lMb6ZUwBQlAwEkwCwGTAiCuMhJGgxgATDAnAFMBAA4qACGEUEADDxp4qogbI6uDwIcpGk2tjmQYW0ZDmXThTrr6STl6mjLYbpHCaY9L+MPb2My8mBo+YJIsl98GfpdYUMplCMVyPlESexkSCc9i5E6pwdC/VVVy1SoVGe1TvCWz+f3Jj5//dbdfXdJfZawEoYBEwb2F1aVdCFYria8QrdTrKXDhyEMDBV+1tCGjt/tlABBXiACBJbMYcACqVHoEBCbDw6YDBODQUL4gUHzHwVzFEFgIBAXCcwmCY1xNM2YYJX/+2jEGIAY/fszruxNypQoJ73FlxB426QMpjh8MY9DM4DAKlbAzQwEnM5C23stxMTHxoLe7FIdhkoxuQGoHTciMNNM3nnr/z07FnW4IcTHld24H1/54Y53JZzwAITabOLKcXIahO6o250d1N0ZW2uhD7kQi3O+xEKpzEahJzyMrEX2qSdJUXVk+5K6Kv/+nIx2sx91CMRXAThzQCwswNw4SIFqJbKiRbZiu++qQAIKEAAAAa3bhUDkQCcwMAZvYdlZzIgYwdQUzWEAgJpvPCWBEcNFZlMkGEQGQpQw+x0ZY1MypSvrkM1GBWYeDEM1pSMB8oBdJZaSFwYrTa5WVdnz1kL85/iMc9UAdesKBpiFReDf5ArvlQEe82DAQZueNhDX5QEZRrSoGPQb7chtXB+jcX8nEPFNYc5idvF3xjqfVJ/YT/KV2KHktQTFLF1Keh82YDECBAIMktpUFL6m2EGDzIUIJ2sTRQD/+2jEC4AUiXFRrSjXGsDBavWWmfsJgqk6QVAk5JRFbLmBQOTB+Z6hFbPc4UHaLvtVg/vKqL8//nq+Hga+3FToN+Lw34VDOMGnhkB+iml6oC6WMUoLM9BfrKNyyajvPMZ+M9/c76Vl/RSF7AGm1mZZxBtjYCNaOF+2dPx9bfj+M3bbD2mRtuSftm7k/swHfJH8u0jgf9O5Pns05nCPJMeykR9gDMDBBQCkuq7Uraz6mfakCjlAtOkmw5qtwlPDEkw2QsLBwAzNYezGxeGoE7SxnSOqcJAK7UR3axZE9WtuX25znS3pNzPZz6l0n1HH7+lj3z/P+d3zalqZpyjkW1lvlbPpqRk60ISOSNgBAYwkmSuCCRciLq5qtmKbZytmKbZNOo1AlVPLpTJyq84OeWitmK00xGkiKjh5FpbZytnJbZ7bOTjPLU+TlXLUXgIVBkqGFNUEABmAwGiugEMKi06p7ze4hBQkRzT/+2jECoHTbTs2rmFWgpywppHdybAAGQBA0JYULgIw1HzsB+AwVl5b8LNIyKAI7DElHAy5aODajIZM8l5XdJkMDEHFCnfpZQXRxfyI3NhQ89zkPFL5Pz2NtW/65gKxfDcoLc4ctEqxKVPrab7Hbn3AQit6GgWO1At8WxtxN6in24v8l8tzy3bybxzkxbp5fy0tu/0b7Ot/Vvk/ZSAAIYCAIisIgLMAxgMwN+MexSAgFqrJzmGYRx4SAREcw+BQ58A0iVFfItg3iAxZ2PUBgRA4Sb8MpWg/BKAiF1BEKgrIbhXhBjpUJUDz0VYQi052so6IgCrras64MasFCIid6rrEwMC2smASkAvCdSMQio7aB4Brxgn2ODdvTGK+KyhyDNnDnWe5cfm3Ujzrcy805wluU0ej1q89zvv//+n7856KvRX5dQAxAAJTBPgaA5iYDHwWcdeAAkR0aH7MSBxuKDAyDTBFAN9LMwX/+2jEEoGVccE1DmVWgmImZ2XdKboElbhIDAVNBzQrxqqDhGvVFZgwVBhqcvoHQmDwoCihmqaRFeJg89hh5daimxlmvh76B1sg7pRtQj+ygCgEwFvmZiA/8vcgfZhF/hUDn92ImBE2b4OoBIzEsNuGImahQvoFnqW4lNx75Pyrcr4/4uN4jv08l6Fua/b3//p79G6evR+vneW9foACAYiAN9SUACoHogn8QhuVQAZ/EjA0CVllzkeTBUlDUkTwFSLKJBBVEPrKfOnAgN72OvyQBTBVn1mo+OHgcteSUvSOaS6dBu4FAEuxxiQYLnuZPSuD8qoqRdXLeSAb9WVZk962/Ubg/8ZoRCotjhquLx5zRRxI6jf27tyL06t2fmdBvyr/5PkKn2f690h56mvbL+Rqz9H6K2ABAQAAACTaPA8MBSkQcJjjiMCO0TCFb7LDBAOZageoIYZNJ3EdAp+FAj3g0GUtZHKaAsD/+2jEGgGVWdE7rmjtwtk6JqXdqbjpIuuLIeHIluJ2ZIUACNzPI2YRaNa5BbvIVybumxoZV9bjqtH6zEAVV/P8v7385eTLqPnVHXz3ywms1DrQTTNBDigY4ltoU6NxW3FPlupblPH+VF3Kl+3mdCfKev//3Gnm8oW5V+RtKndX5j8Ue/KV5bdqXSftrACA4wOABcg6BoEGIyb5gx+FoCgWkYmOYLhOkoSAOSgkCE1MiDABguQiTQDAWMPAW+fKZMDB2CpaSxTM8suRLlkyFxIDaa640zoxBMFr55bV0FCMD4fLBZBkHd8KAzHGAgYNDwNZ7YAoRexhgqAYWBJnW0CLH7tiDSwTx/SwED6iQClsGBrwuS+4iej8Yvxd0H/Utzm5BzRCNlR3p5H1HeUbme//8n6l9ULczzvHK1flPGPXynoqANIYMA0HAUYRBKbIuWasA+GCEljmYIA87TJQ4AjDoNzl4HB5dLr/+2jEEwGVMUU0Lu1NwrOo5pXdtbpCwIDZUHWLtSzMwQHaEiC/qQp5hYRAL5xQKiodnJdxJfQUpgUVQzapAKJSzdVnxh4DLuZNEKAnmMECMoVgr4VwsG5/I3IFlmEW8ECKn90VoOBEYrzwG0xKAv4IjdAcTid5fml+P+o+8c5VuP+UFnlR3/KcqnKFpbd+7q2V1Nk689RU7pBAYEgOvkRAUYFiyZ5amZlimYDAQl+9BgKEqc5bgQgaYJIsaiFmYcEJXhgQVLEFFsET8BEo1pH5gwhDDiXtS6MwEQn5i4c1emboYHLApsicxHyqL0utM/AIJT4elIiTrKwX7KBWe5kOh2WUtIQAwUFpt9SlY9urHBUmdyugsLovMxSfEcb8Yc9qIHWf5MP80flnUe5i/LnUQ3zpb1+d6yh1Htv+rdZusp9sr5D9KgQAABRWBEVi7phESHDuwbrEAQGWbPIBA41lQIvaYVVR1kz/+2jEEQGS8Uc4zmjtwk2352XNKbhgo0ylZgx9Ei9mX7QlwlTh5SAKObIJwmhg+aoBKN0RhyBGUkd6mLUSfmrA0dou+rI8usqEdNuLl/kIPn5OmHKp/D1G2z7wsoB1ab7QFticUcFBnhC+o36+JvO6H9G9+T6j3Kl+nlOhvls5/r3yNe2U/Lej9P6gA0PRWeBI8wEKDYvsNUCYFAdTRdYFCaPiANMQwyWzro2DkbavKSVR63jS7QSyJdciTsONNdyvacUa8OJVfUCtx7TFrPp5Tn7iQYHtc2p1P/9cUCp54bwRA/HBuoQMne+xuD94UI4Ph/DEB2DjYuFPEh+MOrcXNyHyLp6e3jnKl/9fL+3T//8zzPL9fTzevp5DvkPZACIAAAORuRRQyMDCk2L6TVQlBwKcl/CQGLmTJHQAFlyZeOwMHsjUiOPRsf9mUEgbNaFhpZ+0C/5ZTihIOms0pXhFdIcBpsbZdW3/+2jEJQKS7b87LmjtwgcnaA3NRaDzT4pvb1tsTU/xtF9EorPdon81fZ4EBaTPSnci+9aTAXFeeEfEw1TEwfy7cd9uhbjnluj9PO6E+Vf/Tqd7df//39epfq/P8v1+3KeQ/Qgo0BMTZQBQWaOi5n0EoUOPSBQAue+TnA4KhoEKwjD4oIgZRjpMsWJyB6aWHQegc2mqlUYrfRY0IiajRepmcDHkLmAYVPPKQqdagnC4vEEHok0CnNmi7P0TgNQTi8odRJ9Rb5R8vdXpnub+b+/+j1m3W/+d6zSt3/r3ydT7otXtlfQqADEAAAJcdQZNECiY0Z4DO4iLwuVDpgMFMBSkSXAieNOGEAABUHOAwUTlpDPV0qYuzqLJ7HRbute2MiAi3K6lowAEmzya/VFQOP/KhYPa5rqtf9xWMoR3nE++fWY2kNnr2q398xSHaj1oh5UJuozxEfkej8q3N9PL9fO6kOVf1bpKr/v/+2jEQYCRUR09Lmjtwisj5/G9SaAor2U7rfPe4gAQIAA8BgR4GJmBAx3/wdIDCwWyRtzAAFGlB5cphLAfmdgJcXlUvESoezS23pDy03sOp2mCgQzWvLTJrb900NAxYPPp3JQYkP1D+JUvI8TV3KIJqLaliBHpl0FwLTxWT9AzBJSJoZS50qc6W+bNzf3531ej1v1+vqNed1Z2I63W/5fyW6drr2Su+ipAIcIAAABkzoluS8QwCTEsHMNAlHp6bCVy5kJcMAkSmlQcJHuatcgeHisf479FF7TYDMXpM6iHdGqX5TRUiiWPsHE2YBYtkUhawcJD4nXGYYqsZ3skFQITZj1FnOvzvUXOt+if5n5v1v/q836/+r36////t/26/+//9K1F3VOtxnDsAZP93Oe7WukACAgACy+bS16AIXPusQHNjQgv92AgpacgyksFqs2ZoCwF8EkyTEmtnLLqPMPsAwaWec80OzL/+2jEYACRNdNHrmWtCiujp7G9HbiiA2BjE9aiANhC0Cnwrl/aPnJULA7X+o3Ft/koAq6930re93PlB6j51jN/8agjEPJniNxMP8Q+Ij8r19H5nVOvp69TuV2ytb7av+yjdJ17uvO0Vu66AAGAAAAAcXFcJJ0ZDAweiYwdCpGVskGhwTNYLstSMFADGq4KDrrOeO3B4hlqsSAJU0WlckJwNRv5IyiWyHMZai2UaJPZMghRCkPkP4vErIgyywEuKS7BcM0wEtDkEVRK3oGIDxFFSaRXpEK+SrcvNzLrbnH7+a9f26Hlrnf+l57J//b1Okas7756isAAQMAElxIyKNnJgQ7UCJzAmB28hYcEwCwhhYWbjZkUwiHeUuHaiaz7XuPFXKlzMj5dfqzbTIHsYcqykQ0j0s9xYGWa5gCkoVC6IjQCbBkesIrplwAZTzxdexmAUoy0Mvc6bcrPcr819uc9Hz/W3X6fUnz/+2jEfwCRaT09jupNAhKj6DW8taDurOxDW+3/V5CrbT7JXfb7f9EAAUAAAAAARRRrqbRKJzAnZAohTcfGMBwWSLQTLlMDlQ3aMRYDNce4dDA8YK+eats+3sVWSYQHkZrUJUBy+YpSx0qklutbGw8HevYIufXbRtfFQXZS2+BdseKkgY8bPNnHrCCSGtrEnqGOJy3Gj8v0bo3TzPbr7eS5Vv8736v///7+vQ/p5nme3RuPesAMBgaCXOUiDhEcMRAR1igOsfcgmFsOp1qAGEzec7JAQXR4edH4rnSOdoCABWZvFkpjPV38zqjIoMr0t6PgyeJS6TOoX+kHcoJR4x1uUKE/quQD37w/aBfPybGEAreHqd0WsagqKdTPCZMoEvFIdwibkOj9C3P83o3vzupDlS1ediat//r9P6P1+S9qQCAAA0+FNkO4gDYxRlAw+DJAW3B0yYM26KKofAQpzJYai/qb06IypOX/+2jEoIGRicE/rjz2gi2j52XNHbhkVFZXXFVyUS+zuum3w4ucmzw3UowIDIvcmtVSQLX/5Ig7Y/b0Md5zrOUs+dwS0/+REaKTvfU7k34Yo9rd60JeUCflQ7ULtyfv5bt5Lp6eb0K9S3+d5at9v+rdT7afbV5IAAQEAEGNDyBWDAIEmu12AqaPAZzJcLAySLNc8wcBCMalChTZegyjIrNNhmqrPN3zfwFtWzW6QhFjw6H60SBiQefTvdJGZb/NAnf5tsk7zlZDg32P7XP+uvQwnW9NlkGsLpIDi+GJXUNdRjkX406vyrcp5bo/T08v5b/K4hrf/6c/bXslKtMv5KpAMQAAAlBO3FMgKikzJ+TLonL+Nb4CQGlejYkuIFMZYMoMAPclYF6ItNmrdYcAZtyjTDj1mWhTtYkLhgyH6aAhiwmFKcsUH53uUEqCY/tTqB/+4Ohnkz/SdHe2acoLUfPaq+Wr2SKjUuP/+2jEvgCROTs7DujtwiImZ/XNHbjEnlSHMGOIOo/1blfP8/3/16kPLdPTy+Tq/7et1te7qznWwAKGAGXYAhkvU10EgBw2QbiAJ8wqcFABPVFZnJgZseSLhB00FMwsHa1fz915x+ZavkxogluXr5HjCt2YEZINBlviYon2lQVVsZhb6ImYkHwv7TIXRJF4ukZSJwBrEpzbyznD3M21El57lZ/mnpe/X06CfG6+F6j+/X//9PbqN0fk6C+nu3B6K/RVACAAAAGAQFBZYKgJmA4DgYt6BRidA1GA6AmWkLXmAiCCXEMAEAcwAADjA/EbMnELoy8LTgRJLHOEN9t/ZsADcLHgdaxKLGMYLGJmHwYPD4anJBr8mOgQ+MKfnZow0WfjPGNDSnB/PVmJie1k+JCas5rb6NEF/c27gk0vZf4WA0oAKSWQyYKQjwDPGuCS1EYL1sEQm54FUvnApbQtWw7xs3HOo71fivz/+2jE3gCRXT09LmjtwiU4KHW2iuCgU76ijmvxW5Uk5Qv29P+3P9/LdPP87p5Xynm8q/n6avUAGAFDAkDkvS6xgYFpnzBZmsFIOBJlsYEQKJfBQBRGARgEZ5m0QQGAuOrQQZRb/QTtwYFUaxJMjueGc0+WRMcTBAlrkpdEA0xLLA16uKDc9aekv5Z/G2UAu/XL6p58z9C7DXGFFy6bHSBa4MrE2FhrN8HhvoCb4KNwUTUZ6eKH475Pq/vxzqS8Y6eR8t0fp//+Z6eW9u3lun36+/Kv5TZOS22hAAEAAAAAAVqacAsAAIVNQVc0OEy9DjygcA690SG3MHAIBk0eILDtoIDY9nlla8weQOnuKHUCuZfpSEUHJ6SljpYkt1rbuIyWv3HEfcP+C2pfvJMhvsf9XPf3ExoFb56nbVrnKyCB5scU40W4U/D7cU9+M9PTr6efxTx3+Hui8Y/X//yqZla3GNxpV36Dal7/+2jE/QGZBdMxL21Nwoq6JyndHbhTDDGM4wxilUpSiIlDp4UHsuor34iPQmCIwHBkDAECANMFxeNLuCNDxYMEAJVuaaSh0lSQgEQgqDFIMnjZBAcKhrLCIQHy57IVEwQIuWg04xe49ErJgKM2FBibvg2TPWYRHgqndyfvAIPczPGXEyfB97SU6TW9zAySLUr44GBgV7kwoaY4ARXLyoClAbQUsQAo0kBTmRDpjEFDYPCfwWS+eM+pfcZDnGfjXlTOjcs+UGPQUdfHvjvKPzf/6evv0Xr5vk1WHK/J+xUAMAAAAgnBQLLwQDmFhIc/5BxIQA4VoUJrjIjSYFgMiiYlPR70ihjYv608QLBuNDsboBQZDypXdRBPNWZLRywZMh1Z06kuAQknXwdf2W9i+snhMIAs90o3Lv7eYMVgL/1y5uf07CAEJpN+rKVgLmFKFxqobTRI44ErYKB+gGPsFuVSkeDuQfhvqW//+2jE8QGUzdE/rmitwsO0ZlXdqbhuNvF3KDHXxG5UpxM/Ke/+j8c9uhfq/HupD34+3HPbQqX8r+rfIgBCFgKLeiECDAQWTMHSTKoUzAMCFVWIAUIGdINiABDB81TZciDGQFWFCsRMglfTONkWB2opROsMgxisK4UzBRIWg4cZXDzhGCMAZRPLPSgLhmG6rRAIE1N6Wy3n5UoqMqRtcuDoRhlRQ8LJcH3tKOlYJNWImIBlf9h4lpjwTviAG8ZLca9S3UY49450LdfFPUSOJi3Tx3xjlH6f//v5/l99te+2X8mqADEAAAZMJhNZZfAxCHTvmHOshcMICEbkGHgapsCAGIQMYWeZ1JTGFAe24sCwYkhJDYxiShQItujg/JUBJlM+MTqWhECw5UO/FmRCBQAYFRGtJRVGzyxDYmFJ+dbqnh+q4o6pPD6oqbvcuRdIBKHXtlKxpqzTAQhOKy7CYuRhs+Iwd1Cafxb/+2jE7oGV/dU3Tmjtwpkw5qHdnbi6FuLy3F/m8oW6+Lug94ubp4y5ReUflf//yvp1fp5nUm6vzH5J5P2goPUBwoBoFFwyM4IxtFgKAWsE0kMFZpaVhfMw0GQ5ECcSVEr1GQZcBw9YlUeCw0+yGcnQQHXI6QFu2Ig4oxY9I3wMDhgU4P3YpjAgy1lWZiAiyW5bqlABzlMlYUBV7PQMCv5ZdgiWYOv+2UrBqDccC44vTMyJ6YvHnODugLj8a8p4v8eeO8o3vxn3E/i5u/j3x3lN3+rdb76PZT5P3wARQwQAAjJu/1SB1YD2sBtwi28k8ow/LCHxJJgEUpKXWLFRMxTHvufFYKrS4arye9mi4pGpvFkxWIv8iVtlQlqGcHTUEAlwu+4zCXqzovKrDbINbmifI2x0/ebNz+/V+/tsMPuhNxAkgiY6EClndqnQSkYaP6N0/1/rtxeRhvycnQVyK/OTkJJWRii/6xT/+2jE7IKVrb81LmVWgnYoZoHdqbgn6LCJo+EeY8ieIw2QAKAAAAAAnjAUDGUpPEgXgmHQAFafz1zA0CzKS/y6TBMSjUcHRo0uhj4XgC1Cn3XEQOjZzGVDTkKnVppSQlA4/HJbDIVdizmXWa6Psn5y2TErfOvQ1HX3EqluX+emJ3vJePHp/XYNU41yuIALf8eguqcxFtcSnP0S/7R/+v/tv/nv/Lb/2/rz6vz5DNTxlZVSjSQTPc1DXloxtfz21v59d889u+NVNrm5Xe3n/Xz5bb57b3eca3IujpyTqTOyqecpdklmjWJaRw1E4G0jgMskSLBYJLNRNIwS1UAwAAIw4CXmTxFhcc6JAuFisJJdvwEDWFJfoTDCKjOYm4DFy8i/waaH1EDy2aEQiXMWgZJYytuJY4JVFIa9JoBJOKjc1doBUNSdygEFDLPfYw8usqoqHVbljxBe9yVLZLMUuXvSmxWxmhEMX9j/+2jE8IATRedHrTS2y2XE57XdGbjg8fKBPwVL8RH471flH495LoX6+Z0K8o3TyXlqnf+rdR7pb2VekAMHwqA6KRKBogGAxb4QxMFgRgWm4vMSF4RgAIgLFQIMFjpNXCaMDAHFQE4y4oQF+pBeJg7epqOqSBTe/HL1UEZsTBQDIILAncJDwJnMhUjS8utUEQupvasl3LU2SIWn630WEX/m1kAZjFO/HSsJQblAVKKgttC7MxmCp8GX4rFuPupnF3kfjTy/Xy7cWuLn6txZ6D/oWTKf//lfL9Br0fkXjnXynk/t0Hf8rv61BAAAEAwFmkhgDGFQLm46ymzAIiwpDQEMuBwwO4xQv2YfEEc9B6GMhbZKwAmouYvtGImDB9zy673DgMdoyqQhuCCqgpuKdx6FGKApW6tWo7hhQNFvwbmCkqF4XVGlX/yfQVKBu9a4NDU5WsLyAyvA17KoUCsxlEQCMpA2mQGzjEH/+2jE4AGSUTs5DmjtwrQ8pqXdKiijgjM1B9eLPjnEYtyR9CPlS/Xxr1Ezi4v18fdRt0Lc///8zyTlDenkfQnrdDkp6UA6OgIykcAQCiaZHX+Y8iSAAGWDgAwRAlgaehVAklQIVKUcA52i7AJGkOLGmtw0FAQe9VCab4MVJRGW0woDIkPj1xZwjAIXgwdn5tXh5UJyydEHkkOWLxKF/jWGLL2x1iEFzzzSfATqfD7hWC5qbCkV/2HiL5AGvD0txYfjvQtzi3O8m5X08fdB7xcX/xZ5Uzy3N//p53U3lH6eQdSbr5XyffI+5QCLksIAwAmFIYG2kSGvYUBgilABK4MHggXaroFAKYfj0dDiGJDMmopALl2GED2S0gsCSvEBLihYATMAVkaYero8Cxy2oUvIgLYdACDaCPmAe696qo8QHzG8JUUF/uoF4B4C3zzHEs8mGAh8EJv8oChSSXYkBHkzrJ0FxaiMM0z/+2jE6YKV4aMyzu1NwpI35tncKtAxD7QF4k0FjlF5GOcY+Ocq3Tx7zgtvi4v08beOdS3T/v/r5foX6+f5bJV5zqf0gBGBAMryEIDmBQpGeOTGagnGBYDpiIrmC4OoSC54UAowbPc1xJ4wRAVYRRgRlSwmXxWbEBl/0+mnCoY6P1dVLKxRUEXXil8AGB5BoSB7E0VS1T9QGDmUj5qC0CfcpSWrJhN/lOBA9vsbSkCwWY38EFYagzlAJJJwW2iD5wJviOH2oTzdSPoN+M25B5P1Le3IupTlC/duS9Depbv//+nt5evdX7JfyPuVLrI3gUBDCIRzY2xTVgQQMHyZr6GAwQMqSpBoGGEyJm5xZGOA6ryIIJb0FO8SkEeAA40JCBppIImVzjc5JBo6fAo/ZlEYFHism4Wr0U2BRmW6yfUFJEC9wT/Tyv5QSWC+AcN3AqIYakEDlZq+djrYCgVmLURApGpG0bCg0Ev/+2jE6QHVpaUyLuVWgpyw5qHdKigL6khDnEIX2Iuo7xHP4/6kXjnXxf2CzxcO8r428dfKt1//r5/Vepf307ujdI++kgAQIAMrEKAJ92kA0ImfJ2ZnB6VjvyhF9WNKxr5gYTG8AmHDAv+jQKCkeHdJlgzaEOX1uhjIOwJb4vImG9yzKRGJxoM2sUgkBayyIFGrF020wqIptRB50hHhsLyoVlUwR0W7Z3rKHUe5Obl3nUuYn+eflH26+nQ/Qf/G6m4Nunt/r4l0sK4MevopdlJvLqHZ8X6lBAAAgAlIQCAAAqYFIPBjeInGMGDgYEwCJfJbgyCMW5EIBgoBOKjfGCeJOQh4ZDaFhggykWXY49zpggbrnFARKk+zkoeKwTFY4FRKBo8/LmrAkj1BIJgCblBhcCM0t+zMxiCIHsdKoHaZZqwEBBgNBad7cFBF/J1cgQkW8t8UcKwpBVd4gAOkRqVJYhuPgSrYsBL/+2jE6ACVcYcyDu1Nwkg4KDXGiuAawrzXkJ86acmEfkk3Hnzh7347+ZidPlRH5zyPzEocr9Ju/+v1ee6/V6Xnvbov0PfnPWAGB7A3wUDMEBo3HijYwYCAmrhg4wDVQJxK9MNiw7yFx5Ml7G2gE6aW080FgUPMBjLDT3Hmg2qQhMl6oZsTYMfi0+Kd2IAdvWUpFik732yuZzcwOjG0z1mgj/LNhRcem/3oUYudqFzmKdxTygl8QFuRfkPLco/K+nT08zqQ6F/8t0LdfX//8r5/Vv83z/bp5/+Ub2UKBAAAGoBk0xCBhgUM5of1pnUL5geBCYriGCIQMqSfCwHGEKXmyJhGLhKgqAMAKguTTN6QBA0oSXqZcIQw3uPSuf2AhQ1B0QvGGnGMUCh7ic2jiBIQSrd1RILhtNjceEoCNZTiFZQK0fLhgAZlnIU9wMpQPh6iRQG0FNBINKV60yMY3TFJ8QhrqEGQ1l//+2jE8oGYjdEur3GtwlA6Z2XNHbjnCzkRDlzqJXnH6vKfOEr1FvO+W9Rvzr9X//5h0DLnSh19RzpmXY82ZNy57c43uo/SAEIAEl9mvqWGCwmcioJt0HhgQV+7Bg4DxZYVOYwktTlhSBSlia6xi0Jhs6SZEQ2VsckJYAmHtQ/qnVtFwNLFn2EFYMnS2tVCoGTd+Vg4lP87ZUJ/V0sE3V1v0H73KZbIYQne+2JWmt2uXBYvx4i8TlOCnhG3Tp48W7+X6P/lugz0L+/LeX6v///7+b5avbRutl/Ie+oAMAACLiqUCgIgEbjCb5DQsYDAYD05lgTC8EmVggAiy5h4KBzkUplQAgHVqHcgHT2EaiQEGFLkU6dMQ6SJRYnpKKERqgOzqLtiMHsEXn/pLYcOPPUrL5HkyQ9xeAiCeYXwIIkQHY7XCBSf3HVDDHgeKZ8UeJgmPZwUQFifVVKJdyaKzYhi3jlN9y7zhbX/+2jE74CXndMyzu2twlGw5yXNHbhMyzl3rMOot6/KXOmXOEfnPKfOq6z/X//V6PWb9R7zkV3TtW+j3AgMEhFdA0CwcVD7ssOxCYIJYkAEujEwTXSmUMBEQ1IzuyTBYKYiPA4wSvggPSuRZAINMVTIYkFQQbVJBMAoRHyEgFk0xpl+TDZUGko2edkhnjTm7qsghHrftR5UPMYCFFiJKz2YJm5Zc0OgC58KvbYUTC0E9OAJJEi20CrxgDSmFEKUoA8dxa8bcRyXjJOLPjvvxZ6hZaiCnq24sdRzy+6n9WekPfTusr3yVQABQAAAAUpVQGrMWBKaG4JqAOpfPrMgYFLGV+5pg87HGSALF12KuMGyXBC52uIAchdFxRwONiXdprIyODn0DTr6iMmLTZdy6XNnf+mLtW/29V393BGCi2fK6sO98iaK2eqs08uWUyMBWg+jh4qOMDXVjC1omO5W1NxH10iy6391QW3/+2jE8AGWXYcvDu2twqoo5VXMqtBQ6o7GcylQ5TC7FQwi2QWq1blonTQhqbZRuslt3uAANSdcV110IRAAGWdShYsqoAgLe3W4GVdHLZFm0bEonWlEDRmPM6h5cz5xJYZ1q8sCoYxoJw5Mz8yis0geCJlJC3JbEImIN1NT6P5Cr7q9i2lXh6ktV8LKBhTW+wxYVrp1l06gK+EgCfERbUOiuok+EQKyiq/lKoq39OodbEgM+JC3/5hZ8xv//l/1M+hv83Uv//ytqIl//rVMQU1FNC4wVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVAE1/CjATNMXHwwSZQuajCB//+2jE6oET8UUvjmitwmQ6ZA2nltDMTqoxA4wo/jEDQP3xPUSA2cygozYcesm5QG0gmovkFw07k2ggWhhhAFBxogJEiyxUKWcEni1TWIwRKjACErGCgl9lg2IP2+yGIXMIWDJ0Aia6/Ght6159aGWV6ludprUplMqjscp724adF4YMj8cm5iPxyPzdjdqllUzHpLJZRbvGoKiMMgIJMzITFWekFgmIzJkJCMyZBYXEdYqLcX/2/1C/+sV1tUxBTUU0LjBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+2jEsgPW+LzULmsJEAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=")
export {create,track};export const preview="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"