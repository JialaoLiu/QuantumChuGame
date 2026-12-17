let MAP,OB
const sCast=new Batch(4200,false),sKeep=new Batch(2400,false),sFloor=new Batch(4,false),dyn=new Batch(2800,true),glow=new Batch(500,true)
const LIGHTS={p:new Float32Array(NL*4),c:new Float32Array(NL*3)}
const [blue,sky,wood,leaf,lime,cream,rose,lilac,wine]=palette('2751cf 53dbff cf834a 43832f 97cf37 ffe4bc ff94b7 b582dd 771231')
function animal(b,x,z,lion,t){
const Y=.37+.06*Math.sin(t*10),c=lion?gold:leaf
b.ball(x,Y,z,.69,.34,.37,c)
if(lion)b.ball(x+.52,Y+.27,z,.52,.54,.485,color('ac4820'))
b.ball(x+.62,Y+.27,z,.389,.36,.38,c)
b.ball(x+.92,Y+.14,z,lion?.21:.52,.148,.31,lion?cream:lime)
for(let s of [-1,1]){
b.ball(x+.76,Y+.43,z+s*.24,.131,.136,.12,white)
b.ball(x+.831,Y+.438,z+s*.29,.072,.074,.062,ink)
for(let j of [-1,1])b.ball(x+.38*j+.09*Math.sin(t*10*s),.14,z+s*.26,.184,.153,.136,c)
}
}
function loadMap(i){
MAP=MAPS[i];OB=MAP.ob
for(const b of [sCast,sKeep,sFloor])b.clear()
const b=sCast,k=sKeep,box=(...a)=>b.box(...a),ball=(...a)=>b.ball(...a),cyl=(...a)=>b.cyl(...a)
const accent=[blue,mint,red,leaf,wine,lilac][i],edge=[gold,wood,cream,wood,gold,white][i]
const floor=palette('cedffa eca666 ffd491 eab16d b6795a e8c2e4')[i]
if(i===1||i===3||i===2){
k.box(0,-.101,0,32,.2,20,floor,{p:i===1?9:10})
}else for(let x=-8;x<8;x++)for(let z=-5;z<5;z++)k.box(2*x+1,-.093,2*z+1,2,.18,2,floor.map(c=>c*((x+z)%2?.81:1)))
function bush(x,y,z,c=leaf){
for(let j=0;j<9;j++)ball(x+.45*Math.cos(j*5),y+.18*Math.sin(j*3),z+.32*Math.sin(j*5),.38,.33,.33,j%2?c:lime)
}
function flowers(x,y,z){
bush(x,y,z)
for(let j=-2;j<=2;j++){
const a=x+j*.26,h=y+.363+.08*Math.cos(j*4)
for(let l=0;l<5;l++)ball(a+.09*Math.cos(l*1.26),h+.08*Math.sin(l*1.26),z+.28,.08,.08,.079,j%2?rose:white)
ball(a,h,z+.34,.07,.07,.071,gold)
}
}
function bottles(x,y,z,n){
for(let a=0;a<n;a++){
const X=x+(a-(n-1)/2)*.31,c=i===4?a%2?wine:leaf:outfits[i][a%6]
cyl(X,y,z,.11,.29,c);cyl(X,y+.28,z,.057,.133,c);cyl(X,y+.084,z,.112,.108,cream)
}
}
function rack(x,z,h){
box(x,h/2,z,3.23,h,.48,accent)
for(let j=0;j<h-.3;j+=.485){
box(x,j+.07,z,3.36,.097,1.24,edge)
for(let s of [-1,1])for(let a=-5;a<=5;a++){
const c=outfits[i][(a+6+Math.floor(j*5))%6]
box(x+a*.263,j+.29,z+s*.412,.225,.32,.274,c)
if(i===0)box(x+a*.263,j+.28,z+s*.554,.222,.09,.008,white)
}
}
box(x,h,z,3.36,.1,1.24,edge)
}
function desk(x,z){
box(x,.78,z,3.13,.147,1.28,wood)
for(let a of [-1,1])for(let s of [-1,1])box(x+a*1.34,.37,z+s*.5,.082,.74,.082,metal)
}
function wineglass(x,y,z){
cyl(x,y,z,.092,.022,white);cyl(x,y,z,.017,.19,white);ball(x,y+.235,z,.104,.106,.104,wine)
}
function palm(x,z){
cyl(x,0,z,.19,3.68,wood)
for(let j=0;j<9;j++){
const a=j*.698
b.bar([x,3.8,z],[x+1.76*Math.cos(a),3.08+.35*Math.sin(3*a),z+1.76*Math.sin(a)],.43,.035,j%2?leaf:lime)
}
for(let j=-1;j<=1;j++)ball(x+.25*j,3.21,z+.19,.207,.23,.214,brown)
}
for(let s of [-1,1]){
if(i===2){
k.box(0,-.19,s*22,110,.26,25,sky)
k.box(s*28,-.19,0,24,.26,50,sky)
for(let j=-14;j<15;j+=5)palm(j,s*10.5)
for(let a of [-1,1]){
const X=a*11,Z=s*9.47
cyl(X,0,Z,.055,2.19,wood)
cyl(X,2.18,Z,1.53,.67,white,{p:11,t:.03})
for(let l=0;l<4;l++)box(X+l*2,-.041,Z+s*(l+2),3.5,.032,.166,white)
}
for(let j=-14;j<16;j+=3)ball(j,-.12,s*10.31,2.22,.16,.39,white)
}else{
k.box(0,2,s*10.1,32,4,.38,i===3?leaf:i===5?lilac:cream)
k.box(s*16.1,2,0,.38,4,20,i===3?leaf:cream)
for(let j=-14;j<=14;j+=4){
box(j,1.92,s*9.81,.24,3.84,.29,edge)
box(j+2,2.34,s*9.84,3.47,2.37,.14,i===1?sky:accent)
if(i===3||i===5)flowers(j,3.56,s*9.49)
if(i===3){palm(j,s*10.37);bush(j+1,3.87,s*9.74);bush(j+2,4.15,s*9.64);bush(j+3,3.71,s*9.4)}
if(i===1){box(j+2,2.4,s*9.71,.085,2.18,.08,wood);box(j+2,2.41,s*9.71,3.42,.092,.08,wood)}
if(i===4){
cyl(j,2.96,s*8.94,.027,1.66,gold);cyl(j,2.69,s*8.94,.385,.425,gold,{t:.18});ball(j,2.67,s*8.94,.165,.165,.165,cream,{e:2})
}
if(i===4){box(j+2,1.17,s*9.44,3.8,.15,.74,brown);bottles(j+2,1.26,s*9.42,10)}
}
box(0,3.88,s*9.79,32,.185,.34,edge)
for(let j=-8;j<=8;j+=4){
box(s*15.76,1.9,j,.3,3.8,.18,edge)
box(s*15.87,1.4,j,.21,2.8,3.6,accent)
if(i===3||i===5)bush(s*15.3,.61,j)
}
}
for(let j of [-1,1])box(j*1.25,1.28,s*9.53,.169,2.56,.2,mint)
box(0,2.56,s*9.52,2.75,.59,.21,white,{p:31,e:.4})
box(0,.013,s*8.99,2.58,.026,1.37,mint)
const x=7*s,z=s*9.48
box(x,2.8,z,6.9,1.06,.24,white,{p:[44,41,42,43,30,40][i],e:.26})
if(i===0)for(const X of [-12,-8,-4,4,8,12])rack(X,s*9.63,2.04)
if(i===1){box(-x,2.05,z,8,2.5,.28,wood);box(-x,2.05,z-s*.17,7.74,2.3,.1,color('18604c'),{p:41})}
const X=13*s,Z=-7.4*s
if(i===2)palm(X,Z)
else if(i<2)rack(X,Z,2.52)
else {cyl(X,0,Z,.73,2.25,edge);flowers(X,2.32,Z)}
}
for(const {x,z,id:j} of MAP.st){
if(i===0){
if(j===0){box(x,.38,z,3.17,.76,1.27,blue);box(x,.79,z,3.31,.132,1.32,gold)
for(let l=-3;l<=3;l++)for(let s of [-1,1])ball(x+l*.44,.966,z+s*.26,.223,.225,.22,l%3?lime:wood,{p:l%3?16:17})}
else if(j===7||j===5){desk(x,z);box(x,.4,z,3,.8,1.11,blue);box(x+.7,1.054,z,.61,.43,.13,ink);box(x-.65,.879,z,1.4,.062,.85,ink)}
else rack(x,z,1.024)
}
if(i===1){
if(j===2||j===5)rack(x,z,1.02)
else{
desk(x,z)
for(let l of [-1,1]){
box(x+l*.85,.45,z+.55,.72,.09,.54,wood);box(x+l*.85,.68,z+.78,.72,.6,.076,wood)
box(x+l*.85,.91,z,.58,.122,.372,l>0?red:blue,{yaw:j})
}
if(j===3)ball(x,1.16,z,.329,.329,.329,blue,{p:15})
else {cyl(x,.844,z,.125,.214,gold);for(let a=-1;a<=1;a++)cyl(x+.063*a,1,z,.019,.245,a?red:blue)}
}}
if(i===2){
if(j===1||j===2||j===6){
for(let a=-4;a<=4;a++)box(x+a*.32,.39,z,.32,.21,1.19,a%2?red:white)
for(let a of [-1,1])box(x+a*1.36,.184,z,.19,.38,1,wood)
if(j===2){cyl(x,0,z,.045,1.16,wood);cyl(x,1.14,z,.62,.23,red,{t:.08})}
}else if(j===3){for(let l=-1;l<=1;l++){cyl(x+l*.7,0,z,.44,.82,wood,{t:.79});cyl(x+l*.7,.82,z,.37,.19,cream)}}
else if(j===4){flowers(x-.76,.48,z);flowers(x+.76,.48,z)}
else {box(x,.452,z,3.2,.904,1.36,wood);if(j===7)for(let s of [-1,1]){box(x+s,1.09,z,.5,.41,.36,ink);ball(x+s,1.08,z-.18,.16,.16,.052,metal)}else bottles(x,.91,z,8)}
}
if(i===3){
if(j===0||j===7){
box(x,.074,z,3.41,.15,1.48,j?sky:wood)
for(let s of [-1,1]){for(let l=-5;l<=5;l++)cyl(x+l*.31,.1,z+s*.68,.038,1,j?wood:metal);box(x,1.08,z+s*.68,3.28,.09,.08,edge)}
}else if(j%2){desk(x,z);bottles(x,.86,z,4)}
else {box(x,.21,z,3,.42,1.35,wood);flowers(x-.65,.63,z);bush(x+.65,.65,z)}
}
if(i>=4){
box(x,.42,z,3.04,.84,1.24,i===4?brown:lilac);box(x,.833,z,3.18,.115,1.36,i===4?wine:white)
if(i===4&&j===0){
box(x,.67,z,3.21,.92,1.39,sky)
for(let s of [-1,1]){ball(x,.85,z+s*.69,.487,.176,.112,red);for(let a of [-1,1])ball(x+.51,.86,z+s*.72+a*.038,.19,.14,.093,red)}
box(x,1.14,z,3.26,.093,1.42,metal)
for(let a of [-1,1])for(let s of [-1,1]){
box(x+a*1.58,.69,z+s*.68,.07,.94,.07,metal)
ball(x-.259,.932,z+s*.8,.045,.045,.047,ink)
ball(x-.702,.88+a*.133,z+s*.72,.205,.117,.104,red)
}
}else if(i===4&&(j===1||j===7))bottles(x,.9,z,9)
else if(i===5&&j===0)for(let l=0;l<3;l++){cyl(x,.885+l*.19,z,.52-l*.116,.184,white);cyl(x,.885+l*.19,z,.53-l*.116,.045,rose)}
else if(i===5&&j===7){box(x,1,z,.82,.22,.69,wine);box(x,1.24,z-.29,.82,.6,.09,wine);cyl(x,1.1,z,.21,.065,gold);ball(x,1.21,z,.135,.122,.152,sky)}
else if(i===5&&j%2)flowers(x,1,z)
else for(let s of [-1,1]){
cyl(x+s*.83,.894,z,.373,.054,white)
if(i===4){ball(x+s*.83,.986,z,.28,.07,.174,color('a84624'));for(let l=-1;l<=1;l++)box(x+s*.83+l*.109,1.047,z,.023,.024,.245,brown)}
else {box(x+s*.83,1.12,z,.37,.37,.37,rose);box(x+s*.83,1.12,z,.066,.389,.39,gold)}
wineglass(x+s*.38,.89,z+.32)
}
}
}
if(i===5){
for(let side of [-1,1])for(let col of [-1,1]){
const x=col*2.97,z=8.56*side
cyl(x,0,z,.27,3.53,white)
for(let j=0;j<6;j++)flowers(x* (1-j*.16),3.59+.51*Math.sin(j*.32),z)
for(let j=0;j<3;j++)flowers(x,j+1,z)
}
}
if(i===4||i===5){
for(const q of MAP.st)if(q.id>1&&q.id<7)for(let a of [-1,1]){
cyl(q.x+a*1.29,0,q.z+.688,.094,.45,gold);cyl(q.x+a*1.29,.43,q.z+.688,.296,.11,accent)
box(q.x+a*1.29,.83,q.z+.92,.49,.62,.086,accent)
}
}
if(i===5||i===4)k.box(0,.009,0,3.23,.015,17.33,wine)
for(const b of [sCast,sKeep,sFloor])b.up()
}
function drawProps(b,T){
for(const s of G.alarms){
b.ball(s.x,1.58,s.z,.138,.138,.138,gold,{e:3})
const t=G.t-s.t
if(t<1.3)for(let j=-1;j<=1;j++){
const x=s.x+j*t,y=1.09+Math.sin(t*2.4)*(.54+j*.15),z=s.z+.33*Math.sin(t*6)
if(MAP.id===0)b.ball(x,y,z,.237,.237,.237,wood,{p:17})
if(MAP.id===1)b.box(x,y,z,.49,.044,.326,white,{yaw:t*6+j})
if(MAP.id===2)b.ball(x,y,z,.21,.21,.21,j?red:white)
if(MAP.id===4)b.cyl(x,y,z,.26,.043,white)
if(MAP.id===5)b.ball(x,y,z,.156,.16,.156,rose)
}
}
if(MAP.id===3)for(const j of [0,7]){
const s=MAP.st[j],a=G.alarms.find(q=>q.id===j),d=a?G.t-a.t:0
animal(dyn,s.x+(j?-1:1)*d*1.5,s.z+(j?-1:1)*Math.min(3,d*2),!j,T)
}
}
