// Sandstorm and sea monster. One scene clock drives everything; positions are relative to the lost plot.
const showSeed=n=>()=>(n=n*16807%2147483647)/2147483647
const showCount=n=>globalThis.CityLife?.info?.()?.low?Math.ceil(n*.55):n
const pulse=(u,a,b,c,d)=>smooth(span(u,a,b))*(1-smooth(span(u,c,d)))
// Camera keys: [time, x, y, zoom-out]
function showCamera(keys,u){
 let i=0
 while(i<keys.length-2&&u>keys[i+1][0])i++
 const a=keys[i],b=keys[i+1],t=smooth(span(u,a[0],b[0]))
 return [mixAt(a[1],b[1],t),mixAt(a[2],b[2],t),mixAt(a[3],b[3],t)]
}
const showShade=(g,fill)=>S('rect',{x:-3200,y:-2400,width:6400,height:4800,fill,opacity:0},g)

// A cloud bank drawn as merged masses: silhouette first, then body tone, then sunlit crowns.
function billows(g,seed,width,height,colors,step){
 const r=showSeed(seed),puffs=[],[dark,mid,light,dust]=colors
 const under=fxGroup(g),body=fxGroup(g),crown=fxGroup(g),skirt=fxGroup(g)
 S('path',{d:`M${-width-400} 80V${-height*.8}H${-width*.1}Q${width*.02} ${-height*.4} ${width*.02} 80Z`,fill:dark},under)
 S('path',{d:`M${-width-400} 80V${-height*.62}H${-width*.16}Q${-width*.02} ${-height*.3} ${-width*.02} 80Z`,fill:mid},body)
 for(let row=0;row<4;row++){
  const y=-height*(.9-row*.27),end=width*([-.08,0,.05,.08][row])
  for(let x=end,n=0;x>-width-200;x-=step*(.85+r()*.35),n++){
   const size=step*(.62+r()*.34)*(1-row*.05),py=y+(r()-.5)*step*.34
   // Interior puffs only add tone, so the bank reads as one body with a rolling edge.
   const nodes=[]
   if(row===0||n<2)nodes.push([S('circle',{r:size,fill:dark},under),0,0])
   nodes.push([S('circle',{r:size*.82,fill:mid},body),-size*.1,size*.06])
   if((row+n)%2===0){
    const a=size*.62,b=size*.78
    nodes.push([S('path',{d:`M${-a} ${size*.12}A${b} ${b} 0 0 1 ${a} ${size*.02}A${b*1.5} ${b*1.25} 0 0 0 ${-a} ${size*.12}Z`,fill:light},crown),-size*.02,-size*.18])
   }
   puffs.push({nodes,x,y:py,k:r()*6.3})
  }
 }
 for(let x=width*.13;x>-width-200;x-=step*.8)puffs.push({nodes:[[S('ellipse',{rx:step*.75,ry:step*.32,fill:dust,opacity:.8},skirt),0,0]],x,y:66+r()*16,k:r()*6.3})
 return u=>{for(const o of puffs){
  const x=o.x+Math.sin(u*15+o.k)*12,y=o.y+Math.cos(u*13+o.k)*9
  for(const [n,dx,dy] of o.nodes)n.setAttribute('transform','translate('+(x+dx).toFixed(1)+' '+(y+dy).toFixed(1)+')')
 }}
}
// The same drawing cut into floors, so each piece can leave on its own.
function floorPieces(parent,prop,count,id){
 const box=prop.getBBox(),h=Math.max(20,box.height),cut=h/count
 return Array.from({length:count},(_,i)=>{
  const g=fxGroup(parent),bottom=box.y+h-i*cut
  const clip=S('clipPath',{id:id+i},g)
  S('rect',{x:box.x-20,y:i===count-1?box.y-30:bottom-cut,width:box.width+40,height:cut+(i===count-1?30:0)+(i?0:12)},clip)
  const inner=fxGroup(g);inner.setAttribute('clip-path','url(#'+id+i+')')
  const copy=prop.cloneNode(true)
  copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
  inner.append(copy)
  return {g,inner,y:bottom-cut/2}
 })
}

function sandstormShow(h,g,prop,base){
 const back=fxGroup(g),mid=fxGroup(g),front=fxGroup(g)
 g.insertBefore(back,prop)
 const night=showShade(back,'#4a1d18')
 const flash=showShade(back,'#ffe7b0')
 const far=fxGroup(back),farRoll=billows(far,77,1100,470,['#4d211d','#6d3026','#8d452e','#7a3a29'],150)
 const near=fxGroup(back),nearRoll=billows(near,1203,1000,300,['#7b3726','#a5532d','#cf8142','#d8954f'],112)
 const bolts=['M10 -400l46 92 -34 8 52 104 -26 6 40 96','M70 -390l-38 78 32 10 -44 92 26 8 -30 88'].map(d=>{
  const b=fxGroup(far)
  S('path',{d,fill:'none',stroke:'#fff3b8','stroke-width':11,'stroke-linejoin':'round'},b)
  S('path',{d,fill:'none',stroke:'#fff','stroke-width':4,'stroke-linejoin':'round'},b)
  b.setAttribute('opacity',0)
  return b
 })
 // Funnel: full rings behind the building, bright arcs in front of it.
 const rings=Array.from({length:11},(_,i)=>{
  const rx=34+i*i*1.25+i*5,ry=rx*.27,y=2-i*27
  const a=S('ellipse',{rx,ry,fill:i%2?'#f0b368':'#d9924c'},fxGroup(back))
  const b=S('path',{d:`M${-rx} 0A${rx} ${ry} 0 0 0 ${rx} 0Q0 ${ry*1.15} ${-rx} 0Z`,fill:i%2?'#ffd68d':'#e9a75c',opacity:.86},fxGroup(front))
  const c=S('ellipse',{rx,ry,fill:'none',stroke:'#ffe6b0','stroke-width':3.4,'stroke-dasharray':`${rx*.8} ${rx*1.35}`,opacity:.9},fxGroup(front))
  return {a:a.parentNode,b:b.parentNode,c,cg:c.parentNode,i,y}
 })
 const pieces=floorPieces(mid,prop,3,'sandCut')
 const r=showSeed(4111)
 const junk=Array.from({length:showCount(26)},(_,i)=>{
  const n=i%5===0?fxGroup(mid,'<path d="M-9 -4L0 -9 9 -4 0 1Z" fill="#d6603f" stroke="#58241f" stroke-width="1.5"/>'):
   S(i%2?'rect':'circle',{width:9,height:6,r:3+r()*3,fill:['#ffdf96','#8a4a38','#f0a854','#f8efd3'][i%4]},mid)
  return {n,at:r()*.2,spin:r()*6.3,size:.7+r()*.9,turn:r()*700}
 })
 const deed=fxGroup(front,'<rect x="-31" y="-21" width="62" height="42" rx="5" fill="#ffedc2" stroke="#fda644" stroke-width="3"/><path d="M-21 11H20" stroke="#a66530" stroke-width="2"/>')
 S('text',{y:4,'text-anchor':'middle',style:'font:800 15px var(--disp);fill:#b53d30'},deed).textContent='地契'
 const lines=Array.from({length:showCount(20)},()=>{
  const len=130+r()*250
  return {n:S('path',{d:`M0 0q${len*.5} ${-12+r()*24} ${len} 0`,fill:'none',stroke:r()>.4?'#ffe9b8':'#d99352','stroke-width':2+r()*5,'stroke-linecap':'round'},front),y:-330+r()*520,at:r(),v:1.5+r()*1.3}
 })
 const wash=fxGroup(front),washRoll=billows(wash,902,520,70,['#c98146','#e5a85f','#ffd796','#f3c27c'],70)
 const veil=showShade(front,'#d98d43')
 const dune=fxGroup(front,'<path d="M-62 9Q-38 -19 -8 -13Q17 -31 60 7Q32 23 0 23Q-37 23 -62 9Z" fill="#e2a457"/><path d="M-8 -13Q17 -31 60 7Q25 -2 8 5Q3 -7 -8 -13Z" fill="#f7cf87"/><path d="M-40 9q14 -8 27 -3M10 15q15 -7 28 -3" stroke="#b87539" stroke-width="2" fill="none" stroke-linecap="round"/>')
 const keys=[[0,-210,-95,2.5],[.3,-190,-95,2.45],[.45,-10,-60,1.5],[.6,0,-88,1.75],[.8,0,-88,1.75],[.93,0,0,1]]
 return u=>{
  fxMove(base,0,0,1,0,span(u,.6,.7))
  prop.setAttribute('opacity',u<.5?1:0)
  const tremble=calm?0:Math.sin(u*330)*2.6*span(u,.36,.5)
  if(u<.5)fxMove(prop,tremble,0,1,tremble*.7-7*span(u,.42,.5),1)
  night.setAttribute('opacity',.66*pulse(u,.02,.22,.76,.95))
  const spark=calm?0:Math.max(pulse(u,.205,.215,.225,.26),.8*pulse(u,.335,.345,.355,.39))
  flash.setAttribute('opacity',spark*.4)
  bolts.forEach((b,i)=>b.setAttribute('opacity',i?pulse(u,.335,.34,.355,.38):pulse(u,.205,.21,.225,.25)))
  const come=smooth(span(u,.02,.5)),away=span(u,.74,.95),gone=1-smooth(span(u,.77,.93))
  fxMove(far,-900+850*come+700*away*away,40,.62+.4*come,0,gone)
  fxMove(near,-1050+930*come+900*away*away,62,.6+.44*come,0,gone)
  if(gone>0){farRoll(u);nearRoll(u*1.25)}
  fxMove(wash,-1050+1130*smooth(span(u,.24,.57))+900*span(u,.57,.76),72,1.05,0,.85*pulse(u,.2,.3,.46,.62))
  if(u>.2&&u<.7)washRoll(u*1.5)
  veil.setAttribute('opacity',.2*pulse(u,.3,.42,.55,.9))
  const grow=smooth(span(u,.41,.55)),leave=smooth(span(u,.77,.92)),live=grow*(1-leave)
  for(const {a,b,c,cg,i,y} of rings){
   const x=(calm?0:Math.sin(u*46-i*.62)*(2+i*2.4))+leave*(120+i*22),k=(.3+.7*grow)*(1-.35*leave)
   const show=live*span(grow*12,i,i+2.5)
   fxMove(a,x,y*grow,k,0,show)
   fxMove(b,x,y*grow,k,0,show*(i<5?.2:.62))
   fxMove(cg,x,y*grow,k,0,show)
   c.setAttribute('stroke-dashoffset',-u*2600-i*40)
  }
  pieces.forEach((o,j)=>{
   const start=.5+(2-j)*.055,v=span(u,start,start+.27),rise=v*v
   const a=v*13.5+j,rad=(26+105*v)*smooth(span(v,0,.22)),depth=Math.sin(a)
   o.inner.setAttribute('transform',`translate(0 ${-o.y})`)
   fxMove(o.g,Math.cos(a)*rad+tremble,o.y-300*rise+depth*rad*.24,(1-.35*v)*(1+.2*depth*span(v,0,.2)),v*(j%2?-430:520),u<.5?0:1-span(v,.86,1))
  })
  for(const o of junk){
   const v=span(u,.45+o.at,.75+o.at*.8),a=v*17+o.spin,rad=25+140*v
   fxMove(o.n,Math.cos(a)*rad,-20-320*v+Math.sin(a)*rad*.26,o.size,v*o.turn,pulse(v,0,.08,.82,1))
  }
  const d=span(u,.56,.82),da=d*10
  fxMove(deed,Math.cos(da)*(18+100*d),-45-205*d+Math.sin(da)*22,.62+.55*d,-14+d*400,pulse(d,0,.1,.82,1))
  for(const o of lines){
   const t=(u*o.v*4+o.at)%1
   fxMove(o.n,-900+1700*t,o.y,1,0,pulse(u,.1,.3,.66,.86)*Math.sin(t*Math.PI)*.75)
  }
  const pile=smooth(span(u,.72,.84))
  fxMove(dune,0,4,.25+.75*pile,0,pile*(1-span(u,.95,1)))
  const c=showCamera(keys,u),jolt=calm?0:pulse(u,.4,.5,.68,.8)*3
  return [c[0]+Math.sin(u*410)*jolt,c[1]+Math.cos(u*370)*jolt,c[2]]
 }
}

function seaMonsterShow(h,g,prop,base){
 const back=fxGroup(g),front=fxGroup(g)
 g.insertBefore(back,prop)
 const ink='#14295c',skin='#3f8ee6',deep='#2758ad',pale='#9ad2ff'
 const night=showShade(back,'#052338')
 const waves=Array.from({length:4},(_,i)=>S('ellipse',{rx:100,ry:34,fill:'none',stroke:i%2?'#d9fff6':'#7fe3dc','stroke-width':7-i},fxGroup(back)))
 // The approach: a long shadow with coils breaking the surface.
 const shadow=fxGroup(back,'<path d="M-330 6Q-270 -34 -190 -12Q-110 22 -40 -22Q60 -58 128 -8Q156 18 96 34Q30 50 -50 28Q-130 6 -200 26Q-280 44 -330 6Z" fill="#021623"/><path d="M86 -10l34 6q-18 18 -34 -6" fill="#fff497"/>')
 const coilArt=`<path d="M-62 24Q-58 -72 0 -74Q58 -72 62 24H27Q26 -34 0 -36Q-26 -34 -27 24Z" fill="${skin}" stroke="${ink}" stroke-width="6"/><path d="M-34 -62L-46 -96 -14 -76 -4 -108 12 -76 40 -92 34 -60Q0 -84 -34 -62Z" fill="${deep}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><path d="M-45 -16q4 -24 19 -34" stroke="${pale}" stroke-width="7" fill="none" stroke-linecap="round"/>`
 const coils=Array.from({length:5},(_,i)=>{
  const o=fxGroup(back),id='coil'+i,clip=S('clipPath',{id},o)
  S('rect',{x:-90,y:-140,width:180,height:140},clip)
  const hold=fxGroup(o);hold.setAttribute('clip-path','url(#'+id+')')
  const n=fxGroup(hold,coilArt)
  S('path',{d:'M-78 0Q-44 -13 -18 0T44 0T80 1Q40 17 0 14Q-46 16 -78 0Z',fill:'#dffff8',opacity:.9},o)
  return {o,n,s:1.12-i*.13,i}
 })
 const pool=fxGroup(back,'<ellipse rx="190" ry="50" fill="#0b4d68"/><ellipse rx="160" ry="40" fill="#07374f"/><path d="M-142 -6Q-60 -38 40 -29Q120 -20 141 4M-96 17Q-10 38 92 18" fill="none" stroke="#73dfdb" stroke-width="5" stroke-linecap="round"/>')
 S('path',{d:'M-560 -760H560V-30H-560Z'},S('clipPath',{id:'seaLine'},g))
 const dry=parent=>{const n=fxGroup(parent);n.setAttribute('clip-path','url(#seaLine)');return n}
 const wet=dry(back)
 const tail=fxGroup(wet,`<path d="M-22 90Q-34 0 6 -48Q-26 -52 -40 -84Q-4 -84 16 -64Q22 -94 58 -104Q58 -66 32 -44Q8 0 24 90Z" fill="${skin}" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><path d="M-26 -76Q-4 -70 12 -54M50 -94Q40 -66 24 -52" stroke="${pale}" stroke-width="5" fill="none" stroke-linecap="round"/>`)
 const spikes=Array.from({length:7},()=>S('path',{d:'M-24 10L-7 -40 24 10Z',fill:deep,stroke:ink,'stroke-width':5.5,'stroke-linejoin':'round'},wet))
 const tube=(stroke,width,extra={})=>S('path',{fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round',...extra},wet)
 const lumpEdge=S('circle',{r:58,fill:ink},wet),edge=tube(ink,92),lump=S('circle',{r:52,fill:skin},wet),neck=tube(skin,80),belly=tube('#ffeab0',30,{'stroke-dasharray':'19 5','stroke-linecap':'butt'})
 const arms=[0,1].map(i=>{
  const n=fxGroup(wet,`<path d="M0 0L58 14" stroke="${ink}" stroke-width="42" stroke-linecap="round"/><path d="M0 0L58 14" stroke="${pale}" stroke-width="31" stroke-linecap="round"/><path d="M62 4l19 0 -13 11 14 9 -20 3Z" fill="#fff0cf"/>`)
  return {n,i}
 })
 // Lower jaw and throat stay behind the building; the grumpy face goes in front of it.
 const under=fxGroup(wet),throat=S('path',{fill:'#5c1838',stroke:ink,'stroke-width':6,'stroke-linejoin':'round'},under)
 const tongue=S('path',{d:'M14 40Q52 30 84 44Q92 58 70 58Q38 58 14 50Z',fill:'#ff7d8e'},under)
 const jaw=fxGroup(under,`<path d="M-34 14L-22 58Q38 78 98 60L102 36H40L10 30Z" fill="${skin}" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/><path d="M-12 58Q40 70 92 56" stroke="${pale}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M56 38l8 -18 9 18M80 38l8 -20 9 20" fill="#fff" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`)
 const foam=fxGroup(back,'<path d="M-182 -5Q-144 -37 -110 -10Q-72 -33 -30 -7Q8 -30 40 -7Q74 -31 112 -10Q152 -34 182 -4Q162 26 96 23Q44 43 -4 30Q-58 43 -100 24Q-164 25 -182 -5Z" fill="#e8fffa"/><path d="M-160 3Q-104 -12 -62 4T34 6T158 3Q110 26 60 16Q2 33 -52 17Q-108 24 -160 3Z" fill="#8fe5de"/>')
 const above=dry(front)
 const face=fxGroup(above,`<g stroke="${ink}" stroke-width="7" stroke-linejoin="round">
  <path d="M-46 -26L-98 -58 -86 -20 -112 -4 -82 14 -92 42 -44 26Z" fill="${deep}"/>
  <path d="M-52 42Q-72 -62 -8 -66Q36 -68 52 -32L116 -12V26H30L4 46Z" fill="${skin}"/></g>
  <path d="M-76 -40L-56 -14M-88 -2L-58 4M-74 26L-52 16" stroke="${pale}" stroke-width="4" stroke-linecap="round"/>
  <path d="M-40 -16Q-38 -50 -12 -54" stroke="${pale}" stroke-width="8" stroke-linecap="round" fill="none"/>
  <circle cx="-34" cy="16" r="5" fill="${pale}"/><circle cx="-20" cy="28" r="4" fill="${pale}"/>
  <ellipse cx="101" cy="0" rx="4" ry="6" fill="${ink}"/>
  <path d="M34 24H113L103 50 90 27 75 57 60 27 46 48Z" fill="#fff" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>`)
 const sleepy=fxGroup(face,`<path d="M-14 -32L46 -44Q42 20 -14 -32Z" fill="#fff497" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`)
 const pupil=S('circle',{r:8,fill:'#10151f'},sleepy)
 const shocked=fxGroup(face,`<circle cx="18" cy="-26" r="27" fill="#fff497" stroke="${ink}" stroke-width="5"/><circle cx="24" cy="-25" r="6" fill="#10151f"/>`)
 const pleased=fxGroup(face,`<path d="M-10 -22Q16 -50 42 -26" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/><ellipse cx="38" cy="0" rx="13" ry="7" fill="#ff8fb0" opacity=".8"/>`)
 const boater='<ellipse rx="56" ry="13" fill="#ffe29a" stroke="#5c3f3d" stroke-width="5"/><path d="M-32 -2V-27Q0 -36 32 -27V-2Q0 8 -32 -2Z" fill="#ffefbd" stroke="#5c3f3d" stroke-width="5" stroke-linejoin="round"/><path d="M-32 -14Q0 -5 32 -14V-2Q0 8 -32 -2Z" fill="#e8464f"/><path d="M-30 -2Q-46 10 -44 27L-34 19 -28 29Q-26 12 -21 2Z" fill="#e8464f" stroke="#7c2230" stroke-width="3" stroke-linejoin="round"/>'
 const hat=fxGroup(face,boater),lost=fxGroup(front,boater)
 const r=showSeed(8089)
 const jets=Array.from({length:showCount(18)},(_,i)=>{
  const n=S('path',{d:'M-11 0C-10 -40 -21 -78 -17 -98A18 18 0 0 1 18 -98C21 -78 10 -40 11 0Q0 11 -11 0Z',fill:i%3?'#a5efe9':'#efffff',opacity:0},front)
  return {n,a:(i/showCount(18)-.5)*2.5,k:.45+r()*.95}
 })
 const drops=Array.from({length:showCount(34)},(_,i)=>({n:S('circle',{r:4+r()*8,fill:i%3?'#8fe5de':'#f1fffc'},front),a:-Math.PI*r(),v:120+r()*270}))
 const crumbs=sparks(front,24,'#f7b977')
 const roar=Array.from({length:3},()=>S('path',{d:'M0 -34Q24 0 0 34',fill:'none',stroke:'#efffff','stroke-width':8,'stroke-linecap':'round'},fxGroup(front)))
 const flagOut=fxGroup(front,`<path d="M0 0V-34" stroke="#fff3cf" stroke-width="4"/><path d="M1 -34L26 -26 1 -16Z" fill="${hue(h.owner)}" stroke="${ink}" stroke-width="2"/>`)
 const bubbles=Array.from({length:6},(_,i)=>fxGroup(front,`<circle r="${7+i%3*4}" fill="#b8fff2" fill-opacity=".35" stroke="#e9fffb" stroke-width="2.5"/>`))
 const top=Math.min(-40,prop.getBBox().y),grip=top*.72,sea=-34
 const camera=[[0,-330,-60,2.5],[.21,-140,-70,2.3],[.32,-25,-128,2.15],[.52,-15,-122,2.1],[.6,-5,-86,1.8],[.72,-10,-140,2.2],[.925,-15,-112,2.1],[.99,0,-20,1.4]]
 // Head keys: [time, joint x, joint y, tilt (down is positive), mouth]
 const acts=[[.2,-84,-150,-20,0],[.32,-74,-232,-6,.05],[.36,-90,-236,-30,1],[.44,-88,-238,-28,.95],[.475,-74,-226,4,0],[.535,-70,-222,20,0],[.55,-86,-246,6,.5],[.585,-20,top*.72-74,50,1.05],[.6,-20,top*.72-70,51,.42],[.645,-26,top*.72-78,49,.42],[.69,-92,-246,-24,.4],[.705,-88,-238,-30,.55],[.72,-100,-240,-62,1.1],[.765,-102,-234,-66,1.1],[.78,-92,-228,-40,0],[.82,-78,-222,-6,0],[.86,-76,-220,4,0],[.873,-72,-226,-10,.6],[.895,-76,-222,0,.08],[1,-76,-222,8,0]]
 const pose=u=>{
  let i=0
  while(i<acts.length-2&&u>acts[i+1][0])i++
  const a=acts[i],b=acts[i+1],t=smooth(span(u,a[0],b[0]))
  return [1,2,3,4].map(k=>mixAt(a[k],b[k],t))
 }
 const turned=(x,y,deg)=>{const a=deg*Math.PI/180;return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]}
 const splash=(u,at,power,time)=>{
  const t=span(u,at,at+time)
  jets.forEach(o=>{
   const x=Math.sin(o.a)*150*(.55+.45*t)-40,up=Math.sin(Math.PI*Math.pow(t,.62))
   o.n.setAttribute('transform',`translate(${x} ${sea+14+Math.cos(o.a)*16}) rotate(${o.a*20}) scale(${o.k*power*(1-.3*t)} ${Math.max(.01,o.k*power*up*1.25)})`)
   o.n.setAttribute('opacity',t>0&&t<1?.86*(1-span(t,.6,1)):0)
  })
  drops.forEach(o=>fxMove(o.n,Math.cos(o.a)*o.v*t*1.25*power-40,sea+Math.sin(o.a)*o.v*1.65*t*power+430*t*t*power,1-.5*t,0,t>0&&t<1?1-span(t,.75,1):0))
 }
 return u=>{
  const swim=smooth(span(u,0,.24)),rise=smooth(span(u,.225,.32)),sink=smooth(span(u,.89,.935)),up=rise*(1-sink),low=430*(1-up)
  night.setAttribute('opacity',.6*pulse(u,.01,.14,.89,.98))
  const x=-1040+1000*swim,wide=pulse(u,.01,.06,.215,.26)
  fxMove(shadow,x-20,sea+14+Math.sin(u*44)*5,1.05,0,wide*.75)
  for(const {o,n,s,i} of coils){
   const wave=Math.sin(u*52-i*1.25)
   // Two coils settle behind the monster once it is up.
   const rest=i<2?pulse(u,.27,.33,.9,.94):0
   fxMove(o,rest?[-215,-318][i]:x-95-i*118,sea+(rest?2-i*14:8),rest?[.92,.7][i]:s,0,Math.max(wide*span(wave,-.35,0),rest))
   fxMove(n,0,rest?70-60*rest+Math.sin(u*30+i)*5:62-66*Math.max(0,wave),1,rest?0:wave*5)
  }
  fxMove(tail,-396,sea+150-150*pulse(u,.28,.35,.89,.93),.72,Math.sin(u*48)*15)
  fxMove(pool,-34,sea,.25+.75*smooth(span(u,.18,.29))-.6*span(u,.94,1),0,pulse(u,.17,.25,.94,1))
  waves.forEach((n,i)=>{
   const late=i>1,t=span(u,(late?.91:.23)+(i%2)*.035,(late?1:.5)+(i%2)*.03)
   fxMove(n.parentNode,-34,sea+4,1+5.5*Math.sqrt(t),0,t>0?(1-t)*.85:0)
  })
  let [jx,jy,tilt,open]=pose(u)
  const shout=pulse(u,.345,.365,.43,.46),tug=calm?0:pulse(u,.602,.61,.64,.65)
  const chew=u>.78&&u<.86?Math.sin(span(u,.78,.86)*Math.PI*4):0
  jx+=Math.sin(u*21)*5+(calm?0:shout*Math.sin(u*470)*3)+tug*Math.sin(u*260)*7
  jy+=Math.sin(u*27)*5+low+chew*4
  tilt+=Math.sin(u*24)*2+tug*Math.sin(u*260)*5
  // Neck: one curve, reused for spikes, belly and the swallowed lump.
  const p0=[-104,sea+50+low*.2],[bx,by]=turned(-66,84,tilt),p1=[-196+12*Math.sin(u*19),sea-96+low*.55],p2=[jx+bx,jy+by],p3=[jx-22+turned(0,10,tilt)[0],jy+turned(0,10,tilt)[1]]
  const point=t=>{const q=1-t;return [0,1].map(k=>q*q*q*p0[k]+3*q*q*t*p1[k]+3*q*t*t*p2[k]+t*t*t*p3[k])}
  const slope=t=>{const a=point(Math.max(0,t-.03)),b=point(Math.min(1,t+.03));return Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI}
  const curve=(dx,dy)=>`M${p0[0]+dx} ${p0[1]}C${p1[0]+dx} ${p1[1]+dy} ${p2[0]+dx} ${p2[1]+dy} ${p3[0]+dx*.3} ${p3[1]+dy}`
  edge.setAttribute('d',curve(0,0));neck.setAttribute('d',curve(0,0));belly.setAttribute('d',curve(21,5))
  spikes.forEach((n,i)=>{
   const t=.1+i*.125,[a,b]=point(t),deg=slope(t),[ox,oy]=turned(0,-46,deg)
   fxMove(n,a+ox,b+oy,1-.05*i,deg)
  })
  const gulp=span(u,.785,.86),[lx,ly]=point(.92-.9*smooth(gulp)),fat=gulp>0&&gulp<1?1:0
  fxMove(lumpEdge,lx,ly,1,0,fat);fxMove(lump,lx,ly,1,0,fat)
  arms.forEach(({n,i})=>{
   const [ax,ay]=point(.3+i*.03),panic=shout*Math.sin(u*230+i*2)*34+tug*24*Math.sin(u*200+i)
   fxMove(n,ax+(i?20:-14),ay+(i?30:-26),i?.94:.86,-34+i*46+8*Math.sin(u*33+i*2)+panic-30*pulse(u,.7,.72,.77,.8))
  })
  const headAt=n=>fxMove(n,jx,jy,1,tilt)
  headAt(under);headAt(face)
  const hinge=open*42,[tx,ty]=turned(100-6,40-28,hinge)
  jaw.setAttribute('transform',`translate(6 28) rotate(${hinge}) translate(-6 -28)`)
  throat.setAttribute('d',`M0 26L108 24L${6+tx} ${28+ty}L-14 48Z`)
  throat.setAttribute('opacity',open>.03?1:0)
  tongue.setAttribute('transform',`translate(6 28) rotate(${hinge*.8}) translate(-6 -30)`)
  tongue.setAttribute('opacity',open>.25?1:0)
  const wideEyed=shout>.4||(u>.7&&u<.776),happy=u>.782&&u<.868
  shocked.setAttribute('opacity',wideEyed?1:0);pleased.setAttribute('opacity',happy?1:0);sleepy.setAttribute('opacity',wideEyed||happy?0:1)
  const glance=pulse(u,.475,.5,.6,.69)
  pupil.setAttribute('cx',26-2*glance+4*Math.sin(u*14)*(1-glance));pupil.setAttribute('cy',-25+6*glance)
  const hop=pulse(u,.355,.375,.385,.41)*24+pulse(u,.868,.878,.882,.9)*30
  fxMove(hat,-14,-64-hop,1,-13+hop*.5+chew*4,1)
  const drift=span(u,.925,.945)
  fxMove(lost,-46,sea-2+Math.sin(u*90)*4,.86,8*Math.sin(u*70),drift*(1-span(u,.985,1)))
  fxMove(foam,-34,sea+12+Math.sin(u*60)*2,(.4+.6*rise)*(1-.35*sink),0,pulse(u,.22,.26,.95,1))
  // Bite the roof, tear the whole tower out, toss it and swallow it.
  const held=span(u,.6,.6001),toss=span(u,.705,.768)
  const [mx,my]=turned(72,40,tilt),bite=[jx+mx,jy+my]
  if(!held)fxMove(prop,calm?0:Math.sin(u*420)*1.6*shout,0,1,0,1)
  else{
   const swing=(-34*smooth(span(u,.645,.7))+tug*Math.sin(u*260)*8)*(1-toss)+toss*400
   const from=smooth(span(u,.6,.615)),k=1-.72*smooth(span(toss,.45,1))
   const at=[mixAt(0,bite[0],from),mixAt(grip,bite[1],from)-Math.sin(Math.PI*toss)*150]
   const pivot=mixAt(grip,top*.5,toss),[ox,oy]=turned(0,pivot*k,swing)
   fxMove(prop,at[0]-ox,at[1]-oy,k,swing,u<.769?1:0)
  }
  fxMove(base,0,0,1,0,span(u,.65,.67))
  if(u<.6)splash(u,.232,1.2,.15);else splash(u,.893,.8,.075)
  const [rx,ry]=turned(140,44,tilt)
  roar.forEach((n,i)=>{const t=span(u,.36+i*.026,.45+i*.026);n.setAttribute('stroke-width',8/(1+2*t));fxMove(n.parentNode,jx+rx+t*150*Math.cos(tilt*Math.PI/180),jy+ry+t*150*Math.sin(tilt*Math.PI/180),1+2.2*t,tilt+14,t>0?(1-t)*.85:0)})
  if(u<.72)crumbs(span(u,.648,.72),0,-20,110);else crumbs(span(u,.77,.85),jx+40,jy,90)
  const spit=span(u,.868,.955)
  fxMove(flagOut,jx+100+110*spit,jy+20-90*Math.sin(spit*Math.PI)+210*spit*spit,1,spit*620,pulse(spit,0,.05,.85,1)*(u<.96?1:0))
  bubbles.forEach((n,i)=>{const t=span(u,.868+i*.007,.95+i*.007);fxMove(n,-76+105+Math.sin(t*8+i)*14+i*12*t,-210-120*t,.4+t,0,t>0?1-t:0)})
  const c=showCamera(camera,u),jolt=calm?0:shout*4+tug*3+pulse(u,.235,.25,.265,.31)*6+pulse(u,.768,.772,.78,.8)*5
  return [c[0]+Math.sin(u*430)*jolt,c[1]+Math.cos(u*390)*jolt,c[2]]
 }
}
const cityShows={'沙尘暴':sandstormShow,'水怪':seaMonsterShow}
