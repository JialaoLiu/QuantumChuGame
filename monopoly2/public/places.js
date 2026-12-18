// Terrain is behind the road mesh. All positions use board units.
function placeName(i){
 const name=M.frontage?.[i]
 return M.shortNames?.[name]||name
}
function cityTerrain(g){
 const sand=M===MODES.dubai
 let r=3141
 const rnd=n=>((r=r*16807%2147483647)/2147483647)*n
 const path=(d,fill,stroke='none',w=1,opacity=1)=>S('path',{d,fill,stroke,'stroke-width':w,opacity},g)
 S('rect',{x:-3800,y:-2200,width:7600,height:5600,fill:sand?'#cd8f54':'#197589'},g)
 if(globalThis.CityLife?.paintGround)CityLife.paintGround(g,M,sand)
 const put=(x,y,k,html)=>{const a=fxGroup(g,html);fxMove(a,x,y,k);return a}
 const camel='<path fill="#824733" stroke="#66312d" stroke-width="3" stroke-linejoin="round" d="M-19 -1l3 -19q-3 -9 5 -11q8 -13 17 0q9 6 9 -13q1 -9 13 -3l3 5h-9q2 23 -9 25l3 17h-4l-5 -16h-16l-5 15z"/><path fill="#bf5342" stroke="#f2b84b" stroke-width="2" d="M-12 -28h17v9h-17z"/>'
 const palm='<ellipse rx="20" ry="6" fill="#624939" opacity=".4"/><path d="M0 0q-1 -23 8 -44" stroke="#704537" stroke-width="7"/><path d="M8 -40q-18 -27 -36 -2q16 -6 25 1q-22 -3 -20 22q14 -19 30 -18q22 4 25 19q5 -23 -14 -25q16 -8 25 1q-10 -23 -33 -5q-7 -21 -22 -14Z" fill="#36755c" stroke="#2f5349" stroke-width="2"/><path d="M-19 -48q17 -8 27 7l18 -13" stroke="#8daa50" fill="none" stroke-width="3"/>'
 const boat='<ellipse rx="41" ry="7" fill="#134964"/><path d="M-43 -15Q-12 4 32 -10L43 -21Q39 3 1 1Q-39 1 -43 -15" fill="#15283e" stroke="#edbc78" stroke-width="2"/><path d="M-12 -4l5 -10h14l5 10" fill="#e06946"/><path d="M-25 -21l30 28" stroke="#ddcb99" stroke-width="3"/>'
 if(sand){
  for(let j=-4;j<16;j++)for(let i=-4;i<=4;i++){
   const x=i*480+rnd(175),y=j*116+rnd(65)
   path('M'+x+' '+y+'q222 -151 528 7q-175 -75 -341 10z',j%2?'#eab368':'#dda05b')
   path('M'+x+' '+y+'q96 -59 252 -63q-151 24 -71 84z','#ac6745','#f6c674',2,.69)
  }
  for(let i=0;i<1350;i++){
   const x=rnd(3800)-1900,y=rnd(1800)-340
   path('M'+x+' '+y+'l8 -2m-4 5l4 -1','none','#8c563f',1.5,.38)
  }
  const coast='M-1800 -14Q-840 -115 -422 23T131 172Q377 465 780 391T1904 94V-990H-1800Z'
  for(const [c,w] of [['#ffe498',42],['#67d1c5',23],['#238ca2',13]])path(coast,'#196782',c,w)
  path('M-1450 89Q-831 62 -473 309T-330 631Q-542 896 -1490 984','none','#f2cc82',112)
  path('M-1450 89Q-831 62 -473 309T-330 631Q-542 896 -1490 984','none','#257d8e',89)
  for(let i=0;i<220;i++)path('M'+(rnd(2050)-740)+' '+(rnd(250)-125)+'q12 6 37 -1','none','#8cd7d0',1.6,.56)
  for(let j=0;j<6;j++)for(let s of [-1,1]){
   path('M640 '+(300-33*j)+'q'+(s*100)+' -69 '+(s*(240-j*22))+' -12','none','#edc17f',16)
  }
  path('M640 430V74M359 302A295 148 0 1 1 923 302','none','#efc682',22)
  for(const [x,y,k] of [[-763,188,1],[635,130,.8],[910,321,.9],[-403,531,.8]])put(x,y,k,boat)
  for(const [x,y,rx] of [[834,673,92],[160,878,58],[-1054,645,90],[-606,774,68],[1150,1010,104]]){
   S('ellipse',{cx:x,cy:y,rx,ry:rx*.38,fill:'#41ada7',stroke:'#f3c880','stroke-width':9},g)
   for(let j=0;j<4;j++)put(x-rx+j*29,y-10+rnd(20),.67+rnd(.52),palm)
  }
  for(const [x,y] of [[535,850],[130,1005],[966,533],[314,560],[-926,740],[-480,967],[1012,922]]){
   if(CityLife.avoidStatic(x,y,'camel',M))continue
   for(let i=0;i<3;i++)put(x+i*51,y-i*12,i===1?.72:.92,camel)
  }
  for(const [x,y] of [[-610,284],[-1,272],[-296,271],[-28,435]]){
   for(let j=0;j<4;j++){
    const pos=put(x+j*35,y+Math.abs(j-2)*12,.85,'<ellipse cx="9" cy="3" rx="30" ry="9" fill="#53363b" opacity=".2"/><ellipse cx="6" cy="1.5" rx="23" ry="6.5" fill="#53363b" opacity=".21"/><ellipse cx="3" cy=".5" rx="14" ry="4" fill="#53363b" opacity=".24"/><path d="M-22 -1v-33l21 -11 23 8v32L0 7Z" fill="#c79264" stroke="#905946" stroke-width="2"/><path d="M-11 -35v-32h20v32l-10 5Z" fill="#ecc68d" stroke="#995f44" stroke-width="3"/><path d="M-6 -61v16m10 -16v16M-13 -26v12M3 -20v14M14 -26v14" stroke="#7e503e" stroke-width="5"/>')
    pos.setAttribute('opacity','.76')
   }
   put(x+140,y+22,1,palm)
  }
  for(let i=0;i<55;i++){
   const x=rnd(2450)-1200,y=350+rnd(740),k=.4+rnd(.54)
   if(!CityLife.avoidStatic(x,y,'palm',M))put(x,y,k,palm)
  }
  for(const {x,y} of P)path('M'+(x-65)+' '+(y+10)+'l65 32 65 -32','none','#fbce82',10,.78)
 }else{
  for(let i=0;i<1750;i++)path('M'+(rnd(3600)-1800)+' '+(rnd(2040)-430)+'q12 5 29 -1t24 1','none',i%3?'#83e8d1':'#064663',1+rnd(2),.34)
  const island=(x,y,n,k)=>{
   const a=put(x,y,k,'<path d="M-140 0L-22 -69 137 -1 9 72Z" fill="#236076" stroke="#46b3bc" stroke-width="13"/><path d="M-140 -10L-22 -79 137 -11 9 62Z" fill="#ccac8c" stroke="#84655e" stroke-width="5"/><path d="M-108 -10L-20 -62 102 -12 11 39Z" fill="#b79379" stroke="#ebc995" stroke-width="3"/>')
   const count=[3,4,5,2,4,3,5][n%7]
   for(let j=0;j<count;j++){
    const h=31+Math.floor(rnd(45)),c=['#e39067','#eabe83','#c3664f','#dcab82','#95b4a5'][(n+j)%5]
    const f=fxGroup(a,'<ellipse cx="9" cy="2" rx="26" ry="7.4" fill="#17465e" opacity=".22"/><ellipse cx="6" cy="1" rx="20" ry="5.5" fill="#17465e" opacity=".24"/><ellipse cx="3" cy=".3" rx="13" ry="3.8" fill="#12364e" opacity=".26"/><path d="M-17 0h34v-'+h+'h-34z" fill="'+c+'" stroke="#534458" stroke-width="2"/><path d="M-22 -'+h+'l22 -14 22 14z" fill="#aa4938" stroke="#773937" stroke-width="3"/><path d="M-9 -5v-19M0 -5v-19M9 -5v-19M-8 -30v-9M8 -30v-9" stroke="#455064" stroke-width="5"/>')
    fxMove(f,-69+j*(139/(count-1)), -11-Math.min(j,count-1-j)*13, .77+(j+n)%4*.14)
    if((n+j)%5===2)f.insertAdjacentHTML('beforeend','<path d="M-17 -'+h+'q0 -47 34 0Z" fill="#64bdaa" stroke="#604757" stroke-width="2"/>')
    if((n+j)%6===1)f.insertAdjacentHTML('beforeend','<path d="M-12 -17h23l5 9h-34Z" fill="#f1bc68"/>')
   }
   const well=fxGroup(a,'<ellipse rx="22" ry="10" fill="#568c91" stroke="#f8d49c" stroke-width="6"/><path d="M-19 0v-22q16 -19 38 0v22" fill="none" stroke="#614752" stroke-width="4"/>')
   if(n%3===1)well.innerHTML='<path d="M-32 7h60v-8h-60Z" fill="#e4d0ac"/><path d="M-19 0v-36M18 0v-36" stroke="#ffdfba" stroke-width="8"/><circle cy="-39" cx="-19" r="6" fill="#876645"/><circle cy="-39" cx="18" r="6" fill="#876645"/>'
   if(n%3===2)well.innerHTML='<path d="M-23 3v-19M3 8v-42M21 3v-15" stroke="#773f35" stroke-width="5"/><g fill="#36695a"><ellipse cx="-23" cy="-22" rx="8" ry="20"/><ellipse cx="3" cy="-38" rx="11" ry="29"/><ellipse cx="21" cy="-17" rx="9" ry="20"/></g>'
   fxMove(well,(n%5-2)*15,14)
   a.firstChild.setAttribute('transform','scale('+(1+(n%3)*.09)+' 1)')
   if(n%2===0)a.setAttribute('transform',a.getAttribute('transform')+' scale(-1 1)')
   a.setAttribute('opacity',.82)
   put(x+91*k,y+56*k,.89*k,boat)
  }
  ;[[-92,287],[110,322],[-302,402],[-577,520],[-413,610],[-674,694],[454,725],[598,788],[113,926],[-96,988],[292,1014],[1011,469],[775,279],[-1058,236],[-905,387],[-820,1010],[605,1120],[1430,708],[-214,78],[370,72]].forEach(([x,y],i)=>island(x,y,i,i%3===1?.78:.96))
  for(const [x,y] of [[16,287],[-484,539],[184,924],[528,730],[-658,612]]){
   put(x,y,1,'<path d="M-61 14Q-15 -63 64 15H36Q-2 -28 -39 14Z" fill="#eccb9e" stroke="#885c53" stroke-width="4"/><path d="M-57 -1Q0 -83 61 0" fill="none" stroke="#ecd5ac" stroke-width="5"/>')
  }
  for(let i=0;i<42;i++)put(rnd(2720)-1360, rnd(1320)-120,.48+rnd(.52),boat)
 }
 if(globalThis.CityLife?.mount)CityLife.mount(M)
 if(globalThis.CityLife?.finishGround)CityLife.finishGround(g,M,sand)
}
function townHouse(g,t,color,flag){
 if(t.rubble&&!t.level)return groundLot(g,t,color,flag)
 const i=t.i,n=M.frontage[i]||t.name,d=M===MODES.dubai,l=t.level||0
 const b=S('g',{'data-place':n},g)
 const key=d?M.art.some(k=>typeof globalThis[k]?.[n]==='function'):M.spots.some(s=>s.name===n)
 const h=22+l*9,w=14+i%6,c=['#e4835b','#59b3be','#edb95e','#df6d89','#82b992','#fbcda5','#aba0d4'][i%7]
 const fig=S('g',{transform:'translate(0 -9)','stroke-linejoin':'round',stroke:'#282940','stroke-width':1.5},b)
 const line=(d,fill='none',stroke='#282940',width=1.6)=>S('path',{d,fill,stroke,'stroke-width':width},fig)
 const disc=(x,y,r,fill)=>S('circle',{cx:x,cy:y,r,fill},fig)
 const boat=/船|泊位|码头|渡口|帆板|桨/.test(n)
 const tent=/摊|伞|铺|橱窗|市集|市场|餐厅|咖啡|菜市|小馆|商行|茶楼|气球|彩布|商铺|报亭|高筐/.test(n)
 const arch=/桥|栈道|长廊|连廊|回廊|栈桥|水廊|拱|水门|门廊|隧道/.test(n)
 const garden=/花|玫瑰|公园|喷泉|水池|广场|露台|花园|乐园|海滩/.test(n)
 if(key){
  const mark=S('g',{stroke:'none'},fig)
  drawCityMark(mark,n)
  const bounds=mark.getBBox()
  const k=Math.min((60+l*6)/Math.max(1,bounds.width),(58+l*9)/Math.max(1,bounds.height),1.12)
  fxMove(mark,0,0,k)
  if(mark.childElementCount){if(t.owner>=0)flag(b,-10-Math.min(68,bounds.height*k*.8),t.owner);return b}
  mark.remove()
 }
 const high=d&&i<22,old=d&&i>52&&i<95
 const icon={
  '香料高筐':'<path d="M-22 -15h19l-4 16h-12ZM1 -23h20l-4 23H4Z" fill="#d3914f"/><path d="M-22 -16l9 -10 10 10Z" fill="#e44841"/><path d="M1 -24l10 -12 10 12Z" fill="#ffcc52"/>',
  '水上乐园':'<path d="M-32 -4q9 -9 16 0t16 0t16 0t16 0" fill="none" stroke="#51d9ee" stroke-width="6"/><circle cy="-21" r="15" stroke="white" stroke-width="6" fill="none"/><path d="M0 -39v7M0 -10v7M-19 -21h8M11 -21h8" stroke="#ff705e" stroke-width="7"/>',
  '塔下水池':'<ellipse rx="33" ry="11" cy="-7" fill="#27b4cc" stroke="#d5f2ff" stroke-width="3"/><path d="M-18 -6l12 -4 10 3 12 -4" fill="none" stroke="white" stroke-width="3"/>',
  '迪拜喷泉':'<path d="M-25 -10Q-15 7 0 -6Q15 7 25 -10Z" fill="#eee3b4"/><path d="M-30 -26Q-20 -44 -6 -11Q-8 -44 -17 -40M30 -26Q20 -44 6 -11Q8 -44 17 -40M0 -11v-36" stroke="#92e9ff" stroke-width="4" fill="none"/>',
  '彩珠铺':'<path d="M-20 -35Q-4 31 22 -35" stroke="#ffcd69" stroke-width="7" fill="none" stroke-dasharray="3 2"/><circle cy="-4" r="8" fill="#53c6dc"/><circle cy="-14" cx="-13" r="6" fill="#ff7581"/><circle cy="-14" cx="14" r="6" fill="#b994ef"/>',
  '骆驼驿站':'<path d="M-26 0l3 -18q-3 -9 5 -11q8 -13 17 0q9 6 9 -13q1 -9 13 -3l3 5h-9q2 23 -9 25l3 15h-4l-5 -16h-16l-5 16z" fill="#f6b665"/><path d="M-17 -26h13v9h-13z" fill="#d65a45"/>',
  '篝火营位':'<path d="M-32 0L-14 -31 9 0Z" fill="#f9c881"/><path d="M-24 0l10 -22 6 22Z" fill="#a6552c"/><path d="M10 0Q2 -7 14 -22Q19 -10 24 -11Q34 4 10 0Z" fill="#ff8447"/><path d="M12 0l5 -11 6 11Z" fill="#ffdf45"/>',
  '风筝海滩':'<path d="M-14 -3q33 8 21 -28" stroke="white" fill="none"/><path d="M-6 -36l13 -12 13 12 -13 16Z" fill="#fa5841"/><path d="M7 -48v28M-6 -36h26" stroke="#ffce5e"/>',
  '塔台':'<path d="M-7 0v-24l-10 -14h36l-12 14V0Z" fill="#f1e9c2"/><path d="M-18 -34h34l-3 7h-27Z" fill="#61bafa"/><path d="M0 -38v-15" stroke="#dc5654" stroke-width="4"/>',
  '停机坪':'<path d="M-32 0l13 -24h48L18 0Z" fill="#8891a6"/><path d="M-2 0V-12L-27 -10V-16L-2 -28Q1 -51 5 -28L29 -16V-10L5 -12V0Z" fill="white"/>',
  '鲜花客机':'<path d="M-31 -12l14 -3 14 -20 7 2 -2 17h17l4 -8h6v17h-27l5 10h-8l-12 -10Z" fill="#ed6580" stroke="#ffb665"/>',
  '水上滑梯':'<path d="M-20 -1v-35h12" stroke="#ffd75a" fill="none" stroke-width="5"/><path d="M-11 -34C36 -31 -19 -5 24 -5" stroke="#4dcaff" stroke-width="8" fill="none"/>',
  '双翼柱':'<path d="M-24 0h47M-14 -1v-32M14 -1v-32" stroke="#ffedbf" stroke-width="7"/><path d="M-24 -41l11 6 10 -6 -8 11h-6ZM4 -41l11 6 10 -6 -8 11h-6Z" fill="#ffb149"/>',
  '石井广场':'<path d="M-17 -10v10h34v-10Z" fill="#f0c395"/><ellipse cy="-10" rx="17" ry="6" fill="#518b96" stroke="#ffdec4" stroke-width="4"/><path d="M-14 -11v-19q14 -12 28 0v19" fill="none" stroke="#966c57" stroke-width="4"/>'
 }[n]
 if(!l&&icon){fxGroup(fig,icon);if(t.owner>=0)flag(b,-27,t.owner);return b}
 if(l||!(boat||tent||arch||garden)){
  const roof=d?(old?'#d4915e':'#b6e2f3'):'#c84c41'
  line('M-'+w+' -4L3 2V-'+h+'l-'+(w+3)+' -6Z',high?'#9bdded':old?'#f4c889':c)
  line('M3 2l'+w+' -8v-'+(h+2)+'L3 -'+h+'Z',high?'#397fa5':old?'#aa7253':'#915458')
  const top='M-'+(w+3)+' -'+(h+6)
  line(top+'l'+(w+3)+' 7 '+(w+4)+' -8 -'+(w+2)+' -7Z',roof)
  if(!d)line(top+'l10 -'+(7+i%9)+' 19 6 12 '+(i%9+6)+' -20 4z','#ed8050')
  for(let j=0;j<2+l;j++){
   let y=-6-j*9
   line('M-'+(w-3)+' '+(y-3)+'l'+(w-2)+' 5M7 '+y+'l'+(w-7)+' -4','none',high?'#ecfcff':j%2?'#ffe28f':'#30455b',high?2.7:4)
   if(!high)line('M-8 '+(y-5)+'v7M10 '+(y-7)+'v6','none',c,2.3)
  }
  if(old||/塔|烟囱|钟楼|钟表|灯|厂|磨坊/.test(n)){
   const top=h+21+i%10
   line('M-7 -'+(h+6)+'V-'+top+'h15v'+(top-h-6)+'Z',old?'#edc28e':'#fba866')
   line('M-10 -'+top+'l10 -9 11 9z',roof)
   if(/钟/.test(n))disc(0,-top+7,5,'#fff5c9')
   else line('M-3 -'+(top-3)+'v8m6 -8v8','none','#564656',3)
  }else if(/教堂|修道|清真/.test(n)){
   line('M-14 -'+(h+6)+'q0 -12 14 -21q14 9 14 21Z','#71d1c2')
   line('M0 -'+(h+26)+'v-9m-4 4h8','none','#ffe5a5',3)
  }else if(high||/滑雪|龙鳞|亭|塔|台|展厅/.test(n))line('M-11 -'+(h+7)+'l9 -'+(12+i%18)+' 16 12 -11 6z',c)
  else if(!d)line('M-14 -14l16 5v6l-16 -5z','#fff4bb')
 }
 if(i%3===0&&tent)line('M-17 -27v-14l19 6 -19 5',c)
 if(boat){
  line('M-34 -13Q-15 -4 32 -11L20 0H-21Z',c)
  line('M-8 -9v-29L'+(14+i%10)+' -16Z',i===65?'#fa4742':'#fff0bb')
  if(i%2)line('M-14 -28l-13 12h13Z','#92d8df')
 }else if(tent){
  line('M-21 -1v-21h42v21Z','#bc815b')
  line('M-28 -17l9 -12h36l11 12Z',c)
  line('M-13 -19l4 -9m9 9v-9m13 9l-5 -9','none','#fffae0',5)
  for(let j=0;j<4;j++)disc(j*10-15,-7,3+(i+j)%3,['#ffc242','#e65c41','#82cb6b'][(i+j)%3])
 }else if(arch){
  const a=32+i%15
  line('M-32 0Q0 -'+a+' 32 0H17Q0 -22 -17 0Z',c)
  line('M-31 -8Q0 -'+(a+11)+' 31 -8','none','#ffde9a',3)
 }else if(garden){
  line('M-29 -4l25 -13 34 12 -27 9Z','#69c092')
  if(/喷泉|池|乐园|广场/.test(n))line('M-21 -18Q1 -41 0 -4Q3 -28 22 -21M0 -4v-31','none','#87e8ff',4)
  else for(let j=-1;j<=1;j++){disc(j*14,-14-((j+i)%3)*5,9,'#4a915c');disc(j*14,-19-((j+i)%3)*5,5,c)}
 }else if(/冲沙车|高架|缆车|停机坪|滑梯/.test(n)){
  line('M-24 -4v-13h9l5 -9H9l5 9 10 1V-4Z',c)
  for(let x of [-14,14])disc(x,-4,5,'#303249')
 }else if(!d)line('M-24 -1v-22m0 9v-4m51 16v-18','none',i%2?'#fff1cb':'#e96657',4)
 if(!d&&/阳台|宅|馆|坊|宿|舍|商|书|室|栈/.test(n)){
  line('M-22 -18h38','none','#fff4d1',2)
  for(let x=-19;x<12;x+=9)line('M'+x+' -18v8h7v-8Z',['#168990','#ffcf50','#ff7256','#fff4c6'][(x+19+i)%4])
 }
 if(icon)fxMove(fxGroup(fig,icon),17,-6,.6)
 if(t.building)line('M-20 -6h40v5h-40Z',t.building==='大饭店'?'#ee5c60':'#35d2b7')
 if(t.owner>=0)flag(b,-h-11,t.owner)
 return b
}
function towerTop(){return {x:48,y:229}}
function pearlTower(g,stage){
 const steel=['#53607c','#89788a','#c38590','#ffdfc6'][stage]
 const ruby=['#772748','#a3224f','#ce2051','#f01d45'][stage]
 const trim=['#98617a','#ca8491','#f69690','#fff4c1'][stage]
 const ink='#141a32'
 const path=(d,fill)=>S('path',{d,fill},g)
 const line=(d,stroke,w)=>S('path',{d,stroke,'stroke-width':w,fill:'none'},g)
 const oval=(x,y,rx,ry,fill)=>S('ellipse',{cx:x,cy:y,rx,ry,fill},g)
 const ball=(y,r)=>{
  oval(0,y,r,r,'#421c39')
  oval(-r*.07,y-r*.12,r*.91,r*.87,ruby)
  oval(-r*.32,y-r*.52,r*.27,r*.12,trim)
  path(`M-${r} ${y-2}q${r} 5 ${2*r} 0v4q-${r} 5 -${2*r} 0Z`,ink)
  line(`M-${r-1} ${y}q${r-1} 5 ${2*r-2} 0`,trim,1.8).setAttribute('stroke-dasharray','2.4 1.8')
 }
 path('M-48 224L-4 204 48 224 4 246Z','#19223b')
 oval(0,225,37,11,'#0d1226')
 oval(0,222,37,10,'#303e5d')
 oval(0,220,30,7,ink)
 line('M0 1V58',steel,2.5)
 line('M0 12V50',ruby,3.4).setAttribute('stroke-dasharray','5 5')
 path('M-3 46H3L6 103H-6Z',steel)
 path('M0 46H3L6 103H1Z','#374366')
 line('M-4 67H4M-5 74H5M-5 80H5',trim,2)
 oval(0,56,6.5,7,ruby)
 oval(-1.5,54,3,1.6,trim)
 for(const x of [-7,0,7]){
  line('M'+x+' 92v127',steel,5.5)
  line('M'+(x+2)+' 92v127','#354267',1.6)
 }
 for(const y of [118,130,142,154,166]){
  oval(0,y,4.6,4.5,'#48233f')
  oval(-.6,y-.5,4,3.8,ruby)
  line('M-3 '+y+'h6',trim,1.3)
 }
 for(const [x,y] of [[-29,219],[27,217],[4,229]]){
  const d='M'+x+' '+y+'L0 181'
  line(d,'#25304c',10)
  line(d,steel,6.2)
  oval(x,y,5,2.6,steel)
 }
 ball(188,17)
 ball(98,13.7)
 oval(0,0,stage===3?5:2.3,stage===3?5:2.3,stage===3?'#fff9cd':ruby)
}
function updateBeacon(alert,force=false,stage=snapshot?.pearlStage??(alert?2:0)){
 const slab=$('gSlab'),key=(alert?.day||0)+'/'+(alert?.street||'')+(M===MODES.std?'/'+stage:'')
 if(!force&&slab.dataset.signal===key)return
 slab.dataset.signal=key
 $('beacon')?.remove()
 const g=S('g',{id:'beacon','pointer-events':'none'},slab)
 if(M===MODES.std){
  const top=towerTop()
  g.setAttribute('transform','translate('+top.x+' '+top.y+')')
  pearlTower(g,stage)
 }else if(alert?.street){
  for(const t of L.filter(t=>t.name===alert.street)){
   const a=fxGroup(g,'<path d="M-69 -10L0 24 69 -10 0 -44Z" fill="none" stroke="#ffdc72" stroke-width="9"><animate attributeName="opacity" values=".35;1;.35" dur="1.3s" repeatCount="indefinite"/></path>')
   fxMove(a,P[t.i].x,P[t.i].y+10)
  }
 }
}
function laserView(f,origin,u,top,bottom){
 const w=1-smooth(span(u,.41,.68)),tip=towerTop()
 if(phone&&!$('chatPanel').hidden)bottom=Math.min(bottom,$('chatPanel').getBoundingClientRect().top-16)
 const left=Math.min(origin.x-80,tip.x-54),right=Math.max(origin.x+80,tip.x+54)
 const high=Math.min(origin.y-112,tip.y-45),low=Math.max(origin.y+46,tip.y+252)
 const margin=phone?12:Math.min(210,innerWidth*.18)
 const k=Math.min((innerWidth-2*margin)/(right-left),Math.max(120,bottom-top)/(low-high),1.7)
 const wide={x:(left+right)/2,y:(low+high)/2+(innerHeight-bottom-top)/(2*k),w:innerWidth/k,h:innerHeight/k}
 for(const key in f)f[key]=mixAt(f[key],wide[key],w)
}
function weatherEffect(g,h,motion,prop){
 const art=fxGroup(g),burst=sparks(g,30,'#ffdb80')
 if(h.weather==='红色激光'){
  const x=towerTop().x-P[h.zoom].x,y=towerTop().y-P[h.zoom].y
  const light=fxGroup(art,'<circle r="32" fill="#ff264b" opacity=".5"/><circle r="12" fill="white"/>')
  const rays=[27,11,3].map((w,i)=>S('line',{x1:x,y1:y,stroke:['#ff1523','#ff0016','#fff7bc'][i],opacity:i?.98:.42,'stroke-width':w,'stroke-linecap':'round'},art))
  return u=>{
   motion(u)
   const t=span(u,.27,.415)
   fxMove(light,x,y,1+.21*Math.sin(u*89),0,span(u,.09,.2)*(1-span(u,.52,.62)))
   for(const r of rays){r.setAttribute('x2',x*(1-t));r.setAttribute('y2',mixAt(y,-25,t));r.style.visibility=u>.27&&u<.6?'':'hidden'}
   burst(span(u,.405,.75),0,-25,100)
  }
 }
 if(h.weather==='水怪'){
  const splash=fxGroup(art,'<ellipse rx="60" ry="14" fill="#2298be" stroke="#92f3ee" stroke-width="4"/>')
  const beast=fxGroup(art,'<g stroke="#193752" stroke-width="3" stroke-linejoin="round"><path d="M-30 -52L-54 -78 -42 -42 -61 -45 -38 -14Z" fill="#f6ac45"/><path d="M-37 1Q-30 -30 -38 -51Q-49 -93 -1 -89Q44 -91 40 -48Q37 -28 13 -28L26 1Z" fill="#32b5a7"/><path d="M-27 -81l-8 -22 20 16M8 -88l19 -16 -4 22" fill="#ffe082"/><path d="M-17 0Q-35 -34 -11 -47Q-1 -55 29 -48Q44 -44 34 -34Q3 -23 14 0" fill="#f8dc93"/><path d="M-7 -41Q13 -36 30 -44" fill="none"/><path d="M1 -39l5 10 5 -10M18 -40l6 8 3 -11" fill="white"/><circle cx="-9" cy="-62" r="11" fill="white"/><circle cx="24" cy="-62" r="9" fill="white"/><path d="M-24 -77L1 -69M17 -70l16 -9" stroke-width="5"/><circle cx="-5" cy="-60" r="5"/><circle cx="27" cy="-60" r="4"/><path d="M-22 -29Q-57 -49 -48 -14L-20 -8" fill="#56d1b5"/></g>')
  const paw=fxGroup(art,'<path d="M-3 9Q27 12 61 9Q85 11 78 -2L71 -4Q84 -18 63 -17Q36 -20 0 -9" stroke="#153c56" stroke-width="4" fill="#49cfaf"/><path d="M60 -5l17 9M58 4l9 9" stroke="#ecffff" stroke-width="4"/>')
  return u=>{
   motion(u)
   const rise=smooth(span(u,.06,.29))*(1-smooth(span(u,.67,.91)))
   fxMove(splash,-67,-3,rise)
   fxMove(beast,-67,26-33*rise,.88*rise,4+Math.sin(u*20)*5)
   fxMove(paw,-57,-42,rise,-68+83*smooth(span(u,.32,.438))-56*smooth(span(u,.49,.65)))
   burst(span(u,.42,.74),0,-25,80)
  }
 }
 if(h.weather==='沙尘暴'){
  // The one-shot wall, sand, yellow veil and flying shards live in #traffic (CityLife.weather).
  // Here only the scene camera tracks the wall and the old building facade is carried off.
  const roof=prop.cloneNode(true)
  roof.querySelectorAll('[data-flag]').forEach(n=>n.remove())
  roof.style.pointerEvents='none'
  art.append(roof)
  fxMove(roof,0,0,1,0,0)
  const keys=[[0,-820,-45],[.24,-560,-28],[.58,-120,-8],[.72,0,0]]
  const camAt=u=>{
   let i=0;while(i<keys.length-2&&u>keys[i+1][0])i++
   const a=keys[i],b=keys[i+1],t=clamp((u-a[0])/(b[0]-a[0]),0,1)
   return {x:Math.min(0,mixAt(a[1],b[1],t)),y:Math.min(0,mixAt(a[2],b[2],t))}
  }
  return u=>{
   motion(u)
   const v=span(u,.56,.86),lift=smooth(span(v,0,.74)),a=span(v,0,.1)*(1-span(v,.72,1))
   fxMove(roof,18*v+128*v*v,-15*lift-72*lift+19*v,1-.28*v,-8+235*v,a)
   const c=camAt(u)
   return [c.x,c.y,1]
  }
 }
 const curls=Array.from({length:10},(_,j)=>S('path',{d:'M-61 2Q-10 22 62 0Q-4 10 -42 -10',fill:j%2?'#e59640':'#ffdb8e',stroke:'#ffd687','stroke-width':2},art))
 const roof=prop.cloneNode(true)
 roof.querySelectorAll('[data-flag]').forEach(n=>n.remove())
 art.append(roof)
 return u=>{
  motion(u)
  const v=span(u,.39,.81),a=span(u,.07,.36)*(1-span(u,.63,.91))
  curls.forEach((p,j)=>fxMove(p,Math.sin(u*42+j*.6)*14,-j*10,.34+j*.095,Math.cos(j+u*32)*8,a*.82))
  fxMove(roof,Math.sin(v*10)*34,-115*v,1-v*.65,v*310,u<.39?0:1-span(v,.48,1))
 }
}