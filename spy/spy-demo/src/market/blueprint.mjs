import {plan} from './plan.mjs'
import {writeFileSync} from 'node:fs'
const dark='#192e56',blue='#3259ac',yellow='#ffc947',green='#008772',white='#ffffff'
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="984" viewBox="0 0 1640 984"><defs><pattern id="tile" width="76" height="76" patternUnits="userSpaceOnUse"><rect width="76" height="76" fill="#f5f9ff"/><path fill="#e1ebfb" d="M0 0H38V38H0ZM38 38H76V76H38Z"/></pattern></defs><g font-family="Heiti SC, sans-serif">`
function box(x,y,w,h,c,r=0){svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'}
function text(x,y,t,size=19,c=dark,anchor='start'){svg+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" text-anchor="'+anchor+'">'+t+'</text>'}
function circle(x,y,r,c){svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'}
function label(x,y,t,w=100){box(x-w/2,y-15,w,30,dark,7);text(x,y+6,t,17,white,'middle')}
function badge(x,y,i){circle(x,y,19,white);circle(x,y,16,yellow);text(x,y+7,i+1,20,dark,'middle')}
box(0,0,1640,984,'#f4f6fa')
box(56,49,9,58,yellow,3);text(85,92,'间谍过家家   /   超市平面图',40)
text(1198,92,'30 米 × 18 米     ·     每格 1 米',20,blue,'end')
svg+='<g transform="translate(57 176)">'
box(-7,-7,1154,698,dark,8);box(0,0,1140,684,'url(#tile)')
const goods=['#ffe198','#87c6f5','#f590a1','#fec258','#a69bdd']
for(let [kind,X,Y,W,H] of plan.fixtures){
let x=X*38,y=Y*38,w=W*38,h=H*38
box(x+3,y+5,w,h,'#bacbe4',5)
box(x,y,w,h,blue,4)
if(kind==='melon'){
box(x+3,y+3,w-6,h-6,yellow,5)
for(let i=0;i<6;i++)for(let j=0;j<3;j++){
let a=x+19+i*28,b=y+23+j*28,c=(i+3*j)%7===1
circle(a,b,13,c?'#e97031':'#3b873d');circle(a-3,b-3,8,c?'#ff9941':'#8ecf4f')
}
}else if(kind==='cold'){
for(let i=0;i<Math.floor(w/48);i++){let u=w/Math.floor(w/48);box(x+i*u+3,y+4,u-6,h-9,'#93d5fa',3);for(let l=0;l<4;l++)circle(x+i*u+9+l*10,y+14,4,white)}
}else if(kind==='till'){
box(x+8,y+7,w-17,h-14,'#364568',4);box(x+12,y+10,47,h-20,'#8b98b6',2);box(x+w-48,y+9,42,12,white,2);box(x,y+h-5,w,5,yellow)
}else if(kind==='carts'){
for(let j=0;j<5;j++){box(x+6,y+6+j*29,w-12,43,'#c7d2e6',4);box(x+4,y+8+j*29,w-8,6,'#6391e1',2)}
}else{
const vert=h>w
svg+='<g transform="translate('+x+' '+y+')'+(vert?' translate('+w+' 0) rotate(90)':'')+'">'
if(vert)[w,h]=[h,w]
for(let j=0;j<2;j++)for(let i=0;i<Math.floor((w-8)/14);i++)box(5+i*14,4+j*h/2,12,h/2-8,kind==='bakery'?'#e5ad62':goods[(Math.floor(i/3)+j+Math.floor(X))%5],3)
box(0,h/2-3,w,6,yellow)
svg+='</g>'
}
}
label(636,21,'玻璃门冷柜',108);label(261,351,'双面矮架');label(633,187,'面包岛');label(1003,335,'收银区');label(1056,577,'购物车');label(749,609,'西瓜堆头')
box(-12,388,24,98,green,4);box(891,673,104,23,green,4)
text(28,445,'出口',21,green);text(922,660,'出口',21,green)
svg+='<path d="M110 432H608Q692 432 692 355V303Q692 260 614 260H588Q519 260 519 333V375Q519 428 592 428H841Q943 428 943 538V602" fill="none" stroke="#259886" stroke-width="4" stroke-dasharray="10 9"/><path d="M930 591L943 611L956 591" fill="none" stroke="#259886" stroke-width="5"/>'
text(302,410,'横向主通道',20,green)
for(let [i,[x,y]] of plan.tasks.entries())badge(x*38,y*38,i)
svg+='<path d="M611 665L554 530L728 589Z" fill="#496ac9" opacity=".14"/><path d="M611 665L554 530M611 665L728 589" fill="none" stroke="#496ac9" stroke-dasharray="6 5" stroke-width="2"/>'
circle(611,665,8,blue);text(589,646,'参考机位',18,blue,'end')
svg+='</g>'
box(1240,168,344,700,white,21)
text(1272,222,'八个捣蛋点',27)
const tasks=['把西瓜换成篮球','翻倍标价','冻住酸奶','摇爆汽水','倒摆麦片','偷换购物袋','贴上免费标签','关掉收银机']
tasks.forEach((t,i)=>{badge(1290,273+i*55,i);text(1322,280+i*55,t,21)})
box(1273,703,266,2,'#dae2f2')
text(1273,746,'视线与照明',22,blue)
text(1273,788,'中岛最高 1.08 米',19)
text(1273,820,'顶棚高 4.3 米，灯带沿过道排布',17)
text(56,926,'高柜沿墙，中央留出交叉视线。虚线为一条可行走路线，两侧都能绕行。',21)
text(1585,926,'超市   /   布局预案',18,blue,'end')
writeFileSync('../../../../reports/spy-v2/market/plan.svg',svg+'</g></svg>')
