// Indexed by rigid part so the same mesh can be instanced across the crowd.
// Local +Z is forward. Dimensions in model units, feet at y=0.
const pi=Math.PI,tau=2*pi,{sin,cos,sqrt}=Math
const dark='292134',silver='9896a7',white='fffafb',gold='ffcc26',seal='241824'
export const styles=[
['304cb7','202f7e','52223f','ffc096'],
['ba3240','572945','291e30','ffb785'],
['5cbd89','a47b54','322533','ffbe8a'],
['2a326d','1e2453','221d30','ffc494']
]
export function model(suit=0,hair=suit,theme=0){
const [cloth,pants,,skin]=styles[suit],hc=styles[hair][2],faces=[]
let part='coat',transform=p=>p
function tri(a,b,c,col){faces.push([part,col,...[a,b,c].map(transform)])}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
function rings(rows,col,n=16,phase=.5){
const loops=rows.map(([y,r,d=r,x=0,z=0])=>Array.from({length:n},(_,j)=>{
const a=(j+phase)*tau/n
return [x+r*sin(a),y,z+d*cos(a)]
}))
loops.forEach((row,k)=>{
if(k)for(let j=0;j<n;j++){let h=(j+1)%n;quad(loops[k-1][j],loops[k-1][h],row[h],row[j],col)}
})
for(let j=1;j<n-1;j++){
tri(loops[0][0],loops[0][j+1],loops[0][j],col)
const top=loops.at(-1);tri(top[0],top[j],top[j+1],col)
}
}
function oval(x,y,z,a,b,c,col,n=10,l=6){
rings(Array.from({length:l+1},(_,k)=>{const t=(k/l-.5)*pi;return [y+b*sin(t),a*cos(t),c*cos(t),x,z]}),col,n)
}
function plate(points,col,depth=.018){
const back=points.map(([x,y,z])=>[x,y,z-depth])
for(let j=1;j<points.length-1;j++)tri(points[0],points[j],points[j+1],col)
for(let j=0;j<points.length;j++){let k=(j+1)%points.length;quad(points[j],points[k],back[k],back[j],col)}
}
function rect(x,y,z,w,h,c,d){plate([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],c,d)}
function disk(x,y,z,r,c,n=12,scale=1){
plate(Array.from({length:n},(_,k)=>[x+r*cos(k*tau/n),y+r*scale*sin(k*tau/n),z]),c,.012)
}
function stem(a,b,ra,rb,c,n=10){
const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],len=Math.hypot(X,Y,Z),ang=Math.atan2(X,Y),pitch=Math.asin(Z/len),old=transform
transform=([x,y,z])=>{let h=y*cos(pitch)-z*sin(pitch);return old([a[0]+cos(ang)*x+sin(ang)*h,a[1]-sin(ang)*x+cos(ang)*h,a[2]+y*sin(pitch)+z*cos(pitch)])}
rings([[0,ra],[len,rb]],c,n);transform=old
}
for(let s of [-1,1]){
part=s<0?'footL':'footR'
const x=.365*s,shoe=suit===0?'ece7ed':'3c2b35'
rings([[.012,.184,.228,x,.04],[.046,.212,.26,x,.046],[.161,.202,.234,x,.028],[.251,.135,.162,x,0]],shoe,9)
rings([[.001,.186,.229,x,.04],[.041,.211,.263,x,.045]],suit?'291f2c':'c7c2d3',9)
}
part='coat'
rings([[.211,.57,.55],[.247,.706,.641],[.406,.86,.735],[.682,.941,.802]],pants)
const torso=[[.478,.908,.788],[.702,.994,.855],[1.015,1,.878],[1.292,.952,.837],[1.451,.863,.781]]
rings(torso,cloth)
function surface(angle,y,offset=.01){
let j=1;while(j<torso.length-1&&y>torso[j][0])j++
const lo=torso[j-1],hi=torso[j],u=(y-lo[0])/(hi[0]-lo[0]),mix=k=>lo[k]+u*(hi[k]-lo[k])+offset
return [mix(1)*sin(angle),y,mix(2)*cos(angle)]
}
function band(from,to,low,high,col,off=.012,n=14){
for(let j=0;j<n;j++){
let a=from+(to-from)*j/n,b=from+(to-from)*(j+1)/n
quad(surface(a,low(a),off),surface(b,low(b),off),surface(b,high(b),off),surface(a,high(a),off),col)
}
}
if(!suit){
const cut=a=>.94+Math.min(.254,Math.abs(a)*.34)
band(-pi,pi,cut,a=>cut(a)+.151,white,.021,40)
for(let s of [-1,1])band(s*1.38,s*1.45,()=>.48,()=>1.28,white,.039,2)
rect(0,.96,.892,.054,.964,'e2e0e9',.111)
rect(0,1.389,.917,.079,.118,silver,.071)
rings([[1.352,.914,.805],[1.502,.93,.84]],cloth)
}else if(suit===1){
rings([[.468,.912,.793],[.587,.966,.836]],'9f2538')
plate([[-.32,1.453,.771],[0,1.155,.868],[.32,1.453,.771]],white)
rect(0,.79,.871,.053,.645,'922437')
for(const y of [.614,.841,1.074]){disk(.004,y,.902,.067,'942537');disk(0,y+.008,.927,.051,'ffe6cd')}
}else{
if(suit===2){
plate([[-.128,1.422,.799],[.082,1.422,.799],[.132,1.03,.909],[-.055,1.03,.909]],'48a574')
for(const y of [1.104,1.25])disk(.016,y,.912,.033,white)
}else rect(0,1.052,.875,.017,.765,'161e47')
for(let s of [-1,1]){
if(suit===2)plate([[s*.041,1.428,.823],[s*.201,1.234,.862],[s*.75,1.352,.554],[s*.678,1.49,.544]],'74cf98',.06)
else{
const f=(a,y,o)=>surface(s*a,y,o)
plate([f(.17,1.256,.032),f(.568,1.256,.032),f(.568,1.009,.038),f(.17,1.009,.038)],'252d61')
plate([f(.16,1.28,.061),f(.576,1.28,.061),f(.576,1.184,.064),f(.36,1.152,.081),f(.16,1.184,.064)],'3b447e')
oval(...f(.36,1.195,.09),.024,.023,.024,dark)
}
}
const belt=suit===2?'533534':'292336'
rings([[.526,.958,.837],[.69,1.012,.878]],belt)
rect(0,.612,.893,.237,.166,silver,.086);rect(0,.612,.909,.167,.094,belt)
for(let s of [-1,1]){
if(suit===3){
rings([[.426,.137,.129,s*.703,.613],[.694,.148,.142,s*.703,.613],[.739,.141,.138,s*.703,.613]],'252234',6)
disk(s*.703,.662,.754,.022,silver)
}else rect(s*.4,.615,.811,.069,.158,pants,.078)
}
}

for(let s of [-1,1]){
part=s<0?'armL':'armR'
let long=suit===0||suit===3,end=long?.791:1.01
const x=s*(long?1.095:1.024)
rings([[end,.129,.163,x,.068],[end+.085,.151,.18,x,.052],[1.212,.167,.201,s*.91,.03],[1.325,.106,.133,s*.837,.019]],cloth,9)
if(!long)stem([x,1.06,.062],[s*1.11,.725,.13],.124,.103,skin)
rings([[end-.019,.139,.17,x,.069],[end+.051,.149,.176,x,.069]],suit===0?'203995':cloth,9)
if(!suit)for(let dz of [-.049,.026])stem([s*.966,1.29,.091+dz],[s*1.208,.855,.179+dz],.021,.021,white,6)
if(suit===3&&s===1)continue
rings([[.57,.059,.079,s*1.11,.15],[.605,.102,.115,s*1.119,.157],[.719,.12,.135,s*1.114,.143],[.803,.099,.104,s*1.099,.113]],skin,8)
oval(s*1.056,.702,.237,.061,.082,.057,skin,7,4)
}
part='jaw'
rings([[1.461,.845,.758],[1.49,.871,.782]],seal,20)
part="mouth"
rings([[1.489,.948,.808],[1.516,.951,.823]],seal,20)
part="tongue"
oval(0,1.475,.431,.412,.26,.34,'e95073',14)
part='lid'
rings([[1.49,.881,.793],[1.505,.882,.791]],seal,20)
const dome=[[1.506,.889,.806],[1.638,.868,.786],[1.85,.802,.727],[2.078,.668,.603],[2.24,.462,.418],[2.32,.223,.203],[2.334,.042,.043]]
rings(dome,skin,20)
function capZ(x,y){
let k=1;while(k<dome.length-1&&dome[k][0]<y)k++
let a=dome[k-1],b=dome[k],u=(y-a[0])/(b[0]-a[0]),r=a[1]+(b[1]-a[1])*u
return sqrt(Math.max(.001,r*r-x*x))*.907
}
function decal(x,y,r,c,bias,n){
const pts=Array.from({length:n},(_,j)=>{let X=x+r*cos(tau*j/n),Y=y+r*1.055*sin(tau*j/n);return [X,Y,capZ(X,Y)+bias]})
for(let j=0;j<n;j++)tri([x,y,capZ(x,y)+bias],pts[j],pts[(j+1)%n],c)
}
for(let s of [-1,1]){
decal(s*.23,1.81,.167,white,.012,24)
part=s===1?'pupilR':'pupilL'
decal(s*.23,1.81,.051,'1a1530',.032,12)
part='lid'
}
if(hair===2){
plate([[-.144,1.561,.818],[.144,1.561,.818],[.117,1.632,.801],[-.111,1.632,.801]],hc,.043)
}
// Crown with a hand-cut fringe, temple panels and a continuous nape.
const profiles=[
[2.064,2.138,2.06,2.116,1.479,1.44,1.42,1.434,1.434,1.426],
[2.21,2.193,2.148,2.057,1.878,1.7,1.59,1.544,1.512,1.508],
[2.478,2.47,2.45,2.4,2.104,1.736,1.701,1.661,1.66,1.654],
[2.22,2.2,2.15,2.06,1.876,1.726,1.66,1.63,1.61,1.6]]
const loops=[]
for(let j=0;j<=18;j++){
const a=j*pi/9,h=profiles[hair][Math.min(j,18-j)]
const side=hair===0?.204:hair===1?.116:.057
const point=(Y,R)=>[R*sin(a),Y,.92*R*cos(a)-.034]
const rad=Y=>sqrt(Math.max(.01,.921**2-(Y-1.48)**2))
if(hair===2){
if(j<5||j>13)continue
loops.push([point(h,rad(h)-.043),point(h,rad(h)+.045),point(1.94,.823),point(2.087,.699),point(2.132,.604)])
 }else if(hair===1){
const fringe=h-.092*Math.sin(2*a)+.036*Math.sin(5*a)+.22*Math.max(0,-cos(a))
loops.push([point(fringe,rad(fringe)-.05),point(fringe+.024,rad(fringe)+.048),point(fringe+(2.4-fringe)*.41,rad(fringe+(2.4-fringe)*.41)+.13),point(2.298,.613),[.32*sin(a),2.408,.29*cos(a)-.16],[-.09,2.451,-.24]])
}else{
const y2=h+(2.326-h)*.39
loops.push([point(h,rad(h)-.05),point(h,rad(h)+side+.031),point(y2,rad(y2)+side*.62+.055),point(2.305,.632),point(2.438,.329),[0,2.457,-.05]])
}
}
for(let j=1;j<loops.length;j++)for(let k=1;k<loops[j].length;k++)quad(loops[j-1][k-1],loops[j][k-1],loops[j][k],loops[j-1][k],hc)
if(hair===2)for(const [s,row] of [[1,loops[0]],[-1,loops.at(-1)]]){
const edge=[[s*.773,1.733,.212],[s*.812,1.739,.319],[s*.763,1.954,.365],[s*.655,2.04,.36],[s*.58,2.061,.295]]
for(let k=1;k<row.length;k++)quad(row[k-1],edge[k-1],edge[k],row[k],hc)
plate(edge,hc,.116)
}
if(hair===1){
for(let s of [-1,1]){
 oval(s*.808,1.89,.086,.158,.263,.26,hc,8,5)
 oval(s*.403,2.208,.36,.354,.18,.238,hc,9,5)
}
oval(-.1,2.417,-.216,.296,.105,.29,'ba3240',12,5)
oval(-.12,2.69,-.254,.425,.334,.406,hc,12,7)
for(let k=-3;k<=3;k++){
const a=k*.32
const base=[.96*sin(a),1.62+.16*cos(a),-.9*cos(a)]
const mid=[.78*sin(a),2.06,-.738*cos(a)]
stem(base,mid,.062,.119,hc,7)
stem(mid,[-.09+.26*sin(a),2.42,-.43],.119,.055,hc,7)
}
for(let j=0;j<6;j++){
const a=j*tau/6
oval(-.12+.23*sin(a),2.69,-.254+.23*cos(a),.208,.298,.214,hc,8,5)
}
}
for(let s of [-1,1]){
part='hinge'
stem([s*.836,1.485,0],[s*.964,1.485,0],.124,.104,'746e82',12)
stem([s*.964,1.485,0],[s*.989,1.485,0],.1,.087,silver,12)
}
if(suit===3){
part='lid'
if(!theme){
rings([[2.011,.822,.717],[2.132,.851,.778],[2.311,1.012,.894],[2.476,.761,.736],[2.514,.604,.602]],'262d62',12)
rings([[2.04,.857,.802],[2.142,.867,.812]],'191e47')
oval(0,2.058,.621,.655,.045,.379,'1d2044',14,4)
plate([[-.129,2.404,.9],[.129,2.404,.9],[.111,2.261,.909],[0,2.18,.9],[-.111,2.261,.909]],gold,.098)
}else{
 rings([[2.07,.69,.68],[2.29,.67,.59],[2.4,.4,.46],[2.43,.12,.14]],theme===2?'692d21':'242138',12)
}
}
if(suit===3||theme==='plaza'){
part='hammer'
const axis=(t,h)=>[1.22+.284*h+t*.954,.488+h*.958-t*.284,.311]
stem(axis(0,-.051),axis(0,.932),.05,.063,gold)
stem(axis(-.497,.933),axis(.497,.933),.166,.166,'c4253e',14)
stem(axis(-.17,.933),axis(.17,.933),.218,.218,gold,16)
for(let k=-4;k<=4;k++){
const t=.112*k,r=Math.abs(k)<2?.217:.27
stem(axis(t-.054,.933),axis(t,.933),r-.024,r,Math.abs(k)<2?gold:'f7414c',16)
stem(axis(t,.933),axis(t+.054,.933),r,r-.024,Math.abs(k)<2?gold:'eb3044',16)
}
stem([1.076,.718,.161],[1.286,.765,.301],.126,.123,skin)
oval(1.296,.765,.315,.148,.133,.152,skin,8,5)
}
return faces.map(([key,c,...vs])=>[key,c,...vs.map(([x,y,z])=>{
if(['lid','jaw','pupilL','pupilR','hinge'].includes(key))return [x*1.091,1.495+(y-1.495)*(key==='jaw'?1:.875),z*1.033]
return [x,y,z]
})])
}
export function pose([part,color,...points],{yaw=0,turn=0,look=0,pitch=0,open=0}={}){
function spin(x,y,z,a){return [x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)]}
return [color,...points.map(([x,y,z])=>{
if(part.startsWith('pupil')){
const dx=.068*look,dy=.061*pitch
z-=.94*(dx*x+.36*dy)/z;x+=dx;y+=dy
}
if(part==='lid'||part.startsWith('pupil')){
let Y=y-1.495,Z=z+.435
y=1.495+Y*cos(open)+Z*sin(open);z=Z*cos(open)-Y*sin(open)-.435
}
if(['lid','jaw','hinge','pupilL','pupilR'].includes(part))[x,y,z]=spin(x,y,z,turn)
return spin(x,y,z,yaw)
})]
}
