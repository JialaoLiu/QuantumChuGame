import * as T from 'three'
import {locationScene,palette} from '../places/kit.mjs'
import {model} from './cast.mjs'
import {store,batch,cart,basket,yellow,black,white,blue} from './store.mjs'
import {outside} from './outside.mjs'
const limit=(x,min,max)=>Math.max(min,Math.min(x,max))
const matrix=()=>new T.Matrix4()
const translate=(x,y,z)=>matrix().makeTranslation(x,y,z)
function pivot(parent,x,y,z,angle){
return parent.clone().multiply(translate(x,y,z)).multiply(matrix().makeRotationX(angle)).multiply(translate(-x,-y,-z))
}
// Shared keyframes in seconds. Contact coincides with the sixth rules tick.
function strike(p){
 const t=.6-p.swing
 const rise=1-(1-limit(t/.1,0,1))**3
 const drop=limit((t-.1)/.1,0,1)**2
 const recovery=limit((t-.27)/.33,0,1)
 const slam=drop*(1-recovery*recovery*(3-2*recovery))
 const rebound=p.impact?Math.sin(limit((t-.206)/.19,0,1)*Math.PI):0
 const squash=p.impact?Math.max(0,1-Math.abs(t-.22)/.062):0
 return {up:rise*(1-drop),slam,rebound,squash,t}
}
function rig(scene,theme,spirit=false){
const pieces=new Map(),outfits=new Map()
const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,transparent:spirit,opacity:spirit?.7:1,depthWrite:!spirit})
if(spirit){material.emissive=new T.Color(0x0b5666);material.emissiveIntensity=.32}else material.onBeforeCompile=s=>{
s.vertexShader='varying float crowdFade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
crowdFade=smoothstep(.8,1.74,distance(cameraPosition,instanceMatrix[3].xyz+vec3(0.,1.15,0.)));
`)
s.fragmentShader='varying float crowdFade;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
float fade=.06+.94*crowdFade;
if(fade<1.0 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))>fade)discard;`)
}
const cloth=theme?.cloth||[0x3355cc,0xc42d45,0x50b788,0x8e48b7,0xeb7344,0x2699a7]
function get(p){
const suit=p.guard?3:p.suit%3,hair=p.guard?3:p.hair%3,key=p.guard?'guard':p.suit*10+p.hair
if(outfits.has(key))return outfits.get(key)
const set={},lists={}
for(const [part,c,...vs] of model(suit,hair,theme?.id)){
let id=part==='hinge'?'jaw':part
const list=lists[id]??={pos:[],color:[]}
let color=new T.Color('#'+c)
if(p.plaza&&['ffc096','ffb785','ffbe8a'].includes(c))color.setHex(theme.skin[p.suit])

if(p.guard&&theme&&['2a326d','1e2453','262d62','191e47'].includes(c))color.setHex(theme.uniform)
if(p.plaza&&['52223f','291e30','322533'].includes(c))color.setHex(theme.hair[p.suit])
if(!p.guard){
if(['304cb7','ba3240','5cbd89'].includes(c))color.setHex(cloth[p.suit])
if(['52223f','291e30','322533'].includes(c)&&p.hair>2&&!p.plaza)color.setHex([0x803620,0x413746,0x644029][hair])
}
for(const v of vs){list.pos.push(...v);list.color.push(...color.clone().multiplyScalar(.81+.19*limit(v[1]/1.45,0,1)).toArray())}
}
for(const [part,{pos,color}] of Object.entries(lists)){
let id=part+':'+(['lid'].includes(part)?hair+':'+p.hair+':'+suit:['pupilL','pupilR','jaw'].includes(part)?0:p.guard?'guard':p.suit)
if(p.plaza)id+=":"+p.suit
if(!pieces.has(id)){
const geo=new T.BufferGeometry()
geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
geo.computeVertexNormals()
const mesh=new T.InstancedMesh(geo,material,50)
mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
pieces.set(id,mesh);scene.add(mesh)
}
set[part]=pieces.get(id)
}
outfits.set(key,set);return set
}
const put=(m,M)=>m.setMatrixAt(m.count++,M)
let dressTools
function draw(p,time,tools){
const set=get(p)
const fall=p.shield>2.54?(p.shield-2.54)/.46:p.fall||0
const tilt=limit((fall-.39)/.61,0,1),walk=Math.sin(p.ph)*p.mv*(p.ghostStyle?.5:1)
const lift=p.down?.68*Math.sin(fall*Math.PI):p.fright?.42*Math.sin(Math.PI*limit((1.65-p.fright)/.52,0,1)):0
const turn=p.fright?Math.PI*limit((p.fright-.65)/.43,0,1):0
const angle=p.yaw+turn+(p.shaken||p.angry||p.blind||p.fright?Math.sin(time*31)*.13:0)
const origin=translate(p.x,p.air||0,p.z).multiply(matrix().makeRotationY(angle)).multiply(matrix().makeScale(p.riseScale??1,p.riseScale??1,p.riseScale??1))
if(p.plaza)origin.scale(new T.Vector3(p.width,p.height,p.width))
tools.base(origin)
if(!p.portrait){tools.shade(0,0,1.61,1.04);tools.shade(.17,-.088,2.27,1.64)}
const root=origin.clone().multiply(translate(0,.012+.021*Math.abs(walk)+lift-.17*tilt,0)).multiply(matrix().makeScale(.673,.673,.673))
const body=pivot(root,0,1.22,0,-tilt*1.54)
put(set.coat,body)
const idle=!p.mv&&!p.guard&&!p.down&&!p.fright&&!p.acting?.135*Math.sin(time*.83+p.token):0
const head=body.clone().multiply(matrix().makeRotationY(limit(p.eye*.5+idle,-.62,.62)))
if(p.plaza)head.multiply(translate(0,1.49,0)).multiply(matrix().makeRotationX(-.22)).multiply(translate(0,-1.49,0))
put(set.jaw,head)
const open=p.dizzy?.84:p.down?.69*Math.sin(Math.PI*Math.min(1,fall*1.42)):p.fright?.74:p.angry>1.94?.541:0
if(open>.03){put(set.tongue,head);put(set.mouth,head)}
const lid=pivot(head,0,1.49,-.33,-open)
put(set.lid,lid)
if(p.blind||p.fright){
 tools.base(lid.clone().multiply(translate(0,2.13,0)).multiply(matrix().makeScale(1/.673,1/.673,1/.673)))
 tools.ball(0,0,.504,.83,.5,.22,0xf23817)
 for(let i=0;i<9;i++){
  const a=i*2.4
  tools.ball(.39*Math.cos(a),.217*Math.sin(a),.48,.22,.17+.09*Math.sin(a),.16,0xef3519)
  tools.ball(.24*Math.cos(a),.142*Math.sin(a),.603,.05,.073,.034,0xffc64d)
 }
 tools.ball(.05,-.2,.55,.092,.29,.094,0xe8200d)
 tools.base(origin)
}
const dx=limit(p.eye*1.48,-1,1)*.082,dy=limit(-p.pitch*1.7,-1,1)*.064
const tote=!p.ghostStyle&&!theme&&!p.fright&&!p.guard&&!p.down&&!p.acting&&p.token%5===1
const push=!p.ghostStyle&&!theme&&!p.fright&&!p.guard&&!p.down&&!p.acting&&p.token%10===2
for(let s of [-1,1]){
const side=s<0?'L':'R'
put(set['pupil'+side],lid.clone().multiply(translate(dx,dy,-dx*s*.31-dy*.55+.007)))
put(set['foot'+side],pivot(body,0,.31,0,walk*s*.59))
let swing=p.acting?-(1.18+Math.sin(time*6+s)*.115):p.angry||p.fright?-2.1:push?-1.21:tote&&s===-1?-.62:-walk*s*.245
const hit=(p.guard||p.plaza)&&!p.blind&&s===1?strike(p):null
if(hit)swing=p.posing?-1.4:-.22-hit.up*2.64-hit.slam*1.09-hit.rebound*.48
if(p.blind)swing=-2.18+.18*Math.cos(time*27+s)
const castAge=p.ghostStyle?time-(p.cast??-99):99
if(p.ghostStyle&&s===-1&&castAge>=0&&castAge<.42)swing=-2.4*Math.sin(Math.PI*castAge/.42)
const arm=pivot(body,s*.86,1.25,0,swing)
if(p.blind){
 arm.copy(body).multiply(translate(-s*.77,.2,.35)).multiply(matrix().makeRotationX(-2.38)).multiply(translate(0,-1.25,0)).premultiply(translate(0,.79,0))
 tools.ball(s*.219,1.24,.52,.32,.29,.25,0xffbc90)
}
if(push||p.slap>0)arm.multiply(translate(-s*(push?.44:.55),.06,p.slap>2?.45*Math.sin(time*26):.33))
put(set['arm'+side],arm)
if(hit){
 const grip=arm.clone().multiply(translate(1.29,.76,.31))
 const angle=p.posing?.35:.12-.42*hit.up+1.58*hit.slam-.54*hit.rebound
 grip.multiply(matrix().makeRotationX(angle-swing)).multiply(matrix().makeRotationZ(.36*hit.slam))
 grip.scale(new T.Vector3(1+.21*hit.squash,1,1-.48*hit.squash))
 put(set.hammer,grip.multiply(translate(-1.29,-.76,-.31)))
}
}
if(theme&&!p.down){
 tools.base(origin)
 theme.dress(dressTools??=palette(tools),p)
}
if(tote)basket(tools,-.73,.075,.38,p.token%2?yellow:blue)
if(push){cart(tools,0,0,1.22);tools.shade(0,1.22,1.36,1.81)}
}
return {clear(){for(let m of pieces.values())m.count=0},draw,flush(){for(let m of pieces.values()){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true}},get}
}
function light(scene){
scene.add(new T.HemisphereLight(0xfffaff,0xb6beda,2.31))
const key=new T.DirectionalLight(0xffead5,1.98)
key.position.set(-4,8,4);scene.add(key)
const rim=new T.DirectionalLight(0xe1ecff,.86)
rim.position.set(3,4,-6);scene.add(rim)
}
export function create(canvas,mobile,theme,stock){
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
renderer.autoClear=false
const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.043,70)
const sky=new T.Color(theme?.outdoor?0x8fd9ff:theme?0xd9e5ff:0xcfe3f7)
light(scene)
const fixtures=new T.Group();scene.add(fixtures);const updateStore=theme?locationScene(fixtures,theme):store(fixtures,stock),roof=scene.getObjectByName('Roof')
// Furniture between the camera and the player fades towards 25% instead of pushing the camera.
const faded=new Set(),nearFadeLimit={value:3.2}
for(const mesh of fixtures.children.filter(o=>o.isMesh&&o.material?.isMeshLambertMaterial)){
 if(faded.has(mesh.material))continue
 const material=mesh.material.clone();faded.add(mesh.material);mesh.material=material
 material.transparent=true;material.depthWrite=true
 material.onBeforeCompile=shader=>{
shader.uniforms.nearFadeLimit=nearFadeLimit
  shader.vertexShader='varying float vNearHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 nearWorld=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nnearWorld=instanceMatrix*nearWorld;\n#endif\nvNearHeight=(modelMatrix*nearWorld).y;')
  shader.fragmentShader='varying float vNearHeight;\nuniform float nearFadeLimit;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','float nearDepth=length(vViewPosition);\nfloat nearFade=smoothstep(0.3,max(1.0,nearFadeLimit),nearDepth);\nfloat raised=smoothstep(0.14,0.3,vNearHeight);\ndiffuseColor.a*=mix(1.0,mix(0.25,1.0,nearFade),raised);\n#include <opaque_fragment>')
 }
 material.needsUpdate=true
}
if(!theme)outside(fixtures,roof)
const actors=rig(scene,theme),ghostActors=rig(scene,theme,true),tools=batch(scene,true)
// A separate depth pass keeps the owner visible inside shelves and crowds.
const selfLayer=new T.Scene(),selfBatch=batch(selfLayer,true),selfGhostActors=rig(selfLayer,theme,true)
light(selfLayer)
const hands=new T.Scene(),handCam=new T.PerspectiveCamera(54,1,.01,10)
light(hands)
const hammer=new T.Mesh(actors.get({guard:true}).hammer.geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
hammer.geometry=hammer.geometry.clone().translate(-1.31,-.7,-.31)
hands.add(hammer)
const mist=new T.MeshLambertMaterial({opacity:.49,transparent:true,depthWrite:false})
const orb=new T.SphereGeometry(.5,10,7)
const world=matrix()
const v=new T.Vector3()
function soul(x,y,z){
tools.ball(x,y,z,.68,.794,.677,0x5edfff)
for(let s of [-1,1])tools.ball(x+s*.119,y+.067,z+.306,.071,.126,.069,black)
}
const loop=new T.TorusGeometry(1,.045,6,42)
const glow=new T.MeshBasicMaterial({side:T.DoubleSide})
// Task arrows billboard toward the camera; each of the three jobs owns its own fading materials.
const arrowOutline=[0,1,2].map(()=>new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}))
const arrowFill=[0,1,2].map(()=>new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}))
const headMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x133842})
const shine=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
const haze=new T.MeshBasicMaterial({transparent:true,opacity:.21,depthWrite:false})
function spirit(q,G,t,tools){
 const age=q.age,k=limit(age/(q.escaped?.82:.68),0,1)
 const seed=q.id??q.key??0,y=.10+.82*k+.065*Math.sin(t*2.7+seed*.83)
 const pose={...q,x:q.x,z:q.z,air:y,riseScale:.72+.28*k,down:false,guard:false,blind:false,fright:0,angry:0,acting:false,slap:0,shield:0,eye:0,pitch:0,mv:q.mv??0,ph:q.ph??0,cast:q.cast??-1,token:seed+1,ghostStyle:true,fall:0}
 if(q.mine)selfGhostActors.draw(pose,t,selfBatch)
 else ghostActors.draw(pose,t,tools)
 const aura=q.mine?selfBatch:tools
 aura.base(world)
 const tint=q.mine?0x8df8ff:0x8fc8ef
 for(let j=0;j<5;j++){
  const a=t*.9+j*1.257,rise=(t*.34+j*.23)%1,d=.035+.045*(1-rise)
  aura.add(orb,q.x+.58*Math.cos(a)*(1-.25*rise),y+.12+rise*1.15,q.z+.48*Math.sin(a),d,d,d,tint,0,0,0,glow)
 }
 aura.base(world)
}
function clerk(q,t){
 const u=1-q.left/1.6,show=Math.min(1,u*6,(1-u)*7)
 const {x,z}=q.slot,yaw=Math.atan2(q.x-x,q.z-z)
 const bob=Math.sin(t*23),reach=Math.sin(t*14)
 const m=translate(x,-1.71*(1-show),z).multiply(matrix().makeRotationY(yaw))
 tools.base(m)
 const set=actors.get({suit:5,hair:0})
 if(theme)theme.cleaner?.(palette(tools))
 for(const part of ['coat','lid','jaw','pupilL','pupilR','footL','footR','armL','armR'])
 tools.add(set[part].geometry,0,.04*bob,0,.65,.65,.65,white,0,0,0,headMat)
 tools.tube(0,1.5,0,.97,.19,.97,theme?.helper||0x079890)
 tools.box(0,1.43,.41,.84,.05,.65,theme?.helper||0x0bc7b0)
 tools.box(0,.72,.61,.57,.36,.06,0xfff6df)
 tools.box(0,.79,.65,.35,.06,.025,0xf46b38)
 // Sweep the price rail with a long-handled duster.
 const sweep=.69+.31*reach
 tools.box(.36*reach,1.22,.84,.076,.081,1.22,0xf45832,-.34,.51*reach)
 tools.box(sweep*reach,1.49+.12*bob,1.43,.76,.18,.39,yellow,0,0,.21*reach)
 for(let j=-2;j<=2;j++)tools.ball(sweep*reach+.14*j,1.39+.12*bob,1.45,.23,.21,.42,white)
 tools.ball(.34*reach,1.21+.09*bob,.78,.31,.28,.26,0xffc699)
 for(let j=0;j<9;j++){
 const a=j*4.7,d=.08+.12*Math.cos(t*11+j)**2
 tools.add(orb,.87*Math.sin(a),1.32+((t*1.44+j*.31)%1),1.4+.38*Math.cos(a),d,d,d,j%2?white:0x9ffff6,0,0,0,glow)
 }
 tools.base(world)
}
function frame(G,view,t,MAP){
fixtures.visible=!G.bare
scene.background=G.bare?new T.Color(G.ppl.length===1?0x8fb0ff:0x4655c4):sky
updateStore(G.changed,G.t)
const {eye,dir}=view
roof.visible=eye[1]<4.3
cam.position.fromArray(eye);cam.fov=view.fov*180/Math.PI
cam.lookAt(v.fromArray(dir).add(cam.position))
const {up,slam,rebound,squash,t:age}=strike(G.me)
if(G.me.guard&&G.me.impact&&age>=.2&&age<.34){
 const kick=(.34-age)*Math.cos((age-.2)*71)
 cam.rotateX(-kick*.17);cam.rotateZ(kick*.069)
}
if(G.me.blind){cam.rotateZ(Math.sin(t*22)*.068);cam.rotateX(Math.sin(t*29)*.055)}
cam.updateProjectionMatrix();cam.updateMatrixWorld()
actors.clear();ghostActors.clear();selfGhostActors.clear()
const focus=G.me.ghost&&G.ppl.find(o=>o.token===G.me.haunt||o.blind||o.fright)
for(const p of G.ppl){
if(G.me.ghost&&p.token===G.me.token)continue
const x=p.x-eye[0],z=p.z-eye[2],d=Math.hypot(x,z)
if(!G.me.guard&&(p.token!==G.me.token||G.me.ghost)){
const u=G.me.x-eye[0],w=G.me.z-eye[2],len=Math.hypot(u,w)||1,along=(u*x+w*z)/len
if(focus&&focus!==p){
 const fx=focus.x-eye[0],fz=focus.z-eye[2],range=Math.hypot(fx,fz)
 if(d<range-.45&&Math.abs(fx*z-fz*x)<range*.92)continue
}
if(p.token!==G.me.haunt&&!p.blind&&!p.fright&&(d<1.52||along<len-.32&&along>0&&Math.abs(u*z-w*x)<1.02*len))continue
}
const front=x*dir[0]+z*dir[2]
if(!G.pose&&p.token!==G.me.token&&eye[1]<5&&(front< -1.55||Math.abs(x*dir[2]-z*dir[0])>Math.max(0,front)*Math.tan(view.fov/2)*cam.aspect+3.4))continue
actors.draw({...p,prank:G.mechanism?.left||0},G.pose?t:G.animTime??G.t,tools)
tools.base(world)
if(p.shield>2.21&&p.returnFrom){
let k=(p.shield-2.21)/.79;soul(p.x+(p.returnFrom.x-p.x)*k,.77+1.44*k,p.z+(p.returnFrom.z-p.z)*k)
}
}
tools.base(world)
if(theme&&G.mechanism?.left)theme.effect(palette(tools),G.mechanism.left,G.animTime??G.t,G)
if(theme&&G.mechanism?.ready){
 const [x,z]=theme.pad
 tools.add(loop,x,.08,z,.77,.77,.77,0xffdb32,1.57,0,0,glow)
}
for(const q of G.cleaning||[])clerk(q,t)
for(const q of G.ghosts||[])spirit(q,G,G.animTime??G.t,q.mine?selfBatch:tools)
for(const p of G.ppl){
 if(p.token===G.me.haunt)tools.add(loop,p.x,.93,p.z,.94,.94,.94,0xffdb2e,1.57,0,0,glow)

}
for(const q of G.shots||[]){
 tools.ball(q.x,q.y,q.z,.51,.45,.51,0xff3218)
 tools.ball(q.x-.09,q.y+.092,q.z+.184,.1,.078,.1,0xffba87)
 for(let i=0;i<3;i++)tools.box(q.x,q.y+.206,q.z,.1,.06,.37,0x47a62f,0,i*1.05,0)
}
if(!G.pose&&!G.me.guard&&!G.me.ghost){
 const pulse=.5+.5*Math.sin(t*4)
 G.me.available.forEach(id=>{
  const idx=G.me.list.indexOf(id)
  const q=MAP.st[id],active=id===G.me.jobId,w=q.w*2,d=q.d*2
  // A white 0.14 m rail with a 0.07 m deep-blue outer rail follows the real footprint on the floor.
  const rail=(offset,thick,color)=>{
   const rw=w+offset*2,rd=d+offset*2,y=.044
   tools.box(q.x,y,q.z+rd/2,rw+thick,.028,thick,color)
   tools.box(q.x,y,q.z-rd/2,rw+thick,.028,thick,color)
   tools.box(q.x-rw/2,y,q.z,thick,.028,rd+thick,color)
   tools.box(q.x+rw/2,y,q.z,thick,.028,rd+thick,color)
  }
  if(active){rail(.175,.07,0x2bff88);rail(.07,.14,0x2bff88)}else{rail(.175,.07,0x1b2250);rail(.07,.14,0xffffff)}
  // Only the three jobs on the player's own list receive a fat rounded down-chevron.
  const dist=Math.hypot(G.me.x-q.x,G.me.z-q.z),fade=limit((12.5-dist)/2.5,0,1)
  if(idx>=0&&fade>0){
   const h=q.top||(id===2||id===3?2.42:1.23),bounce=active?.1*Math.max(0,Math.sin(t*8)):0
   const cy=h+.5+.15*Math.sin(t*4.2)+bounce,scale=active?(1+.12*Math.max(0,Math.sin(t*8))):1
   const yaw=Math.atan2(cam.position.x-q.x,cam.position.z-q.z)
   const m=translate(q.x,cy,q.z).multiply(matrix().makeRotationY(yaw))
   const o=arrowOutline[idx],f=arrowFill[idx];o.opacity=fade;f.opacity=fade
   tools.base(m)
   const stroke=(mat,z,color,extra)=>{
    for(const sign of [-1,1])tools.ball(sign*.105, .045,.0+(z), .19+extra,.44+extra,.1+extra,color,0,0,-sign*.57,mat)
    tools.ball(0,.205,z,.19+extra,.25+extra,.1+extra,color,0,0,0,mat)
   }
   stroke(o,0,0xffffff,.075);stroke(f,.018,active?0x2bff88:0xff2d87,0)
   tools.base(world)
  }
 })
 if(G.me.done.length>=G.me.goal)for(const door of MAP.doors){
  const side=Math.abs(door.x)>MAP.halfX-.1
  tools.base(translate(door.x,0,door.z).multiply(matrix().makeRotationY(side?Math.PI/2:Math.PI)))
  for(let i of [-1,1])tools.box(i*1.31,1.49,.18,.16,3,.22,0x46ff99,0,0,0,glow)
  tools.box(0,3,.18,2.78,.17,.2,0x4bff99,0,0,0,glow)
  tools.box(0,1.55,.21,3.15,3.23,.35,0x00ff79,0,0,0,haze)
  tools.add(orb,0,1.5,.24,4.6,4.9,1.55,0x33ff76,0,0,0,haze)
  for(let i of [-1,1])for(let j=0;j<3;j++)tools.box(.34*i,.024,.62+j*.75+.27*(1-pulse),.91,.03,.26,0x55ffaf,0,-i*.6,0,glow)
  tools.base(world)
 }
}
for(const a of G.alarms)tools.ball(a.x,1.79,a.z,.39,.39,.39,yellow)
for(const q of G.smoke)for(let j=0;j<7;j++)tools.add(orb,q.x+.4*Math.sin(j),.48+(G.t-q.t)*.47+.18*Math.sin(j*4),q.z+.4*Math.cos(j),.73,.74,.72,0x92da37,0,0,0,mist)
actors.flush();ghostActors.flush();tools.flush()
nearFadeLimit.value=Math.max(1.25,Math.hypot(eye[0]-G.me.x,eye[1]-1.15,eye[2]-G.me.z))
renderer.clear();renderer.render(scene,cam)
if(G.me.ghost){
 selfGhostActors.flush();selfBatch.flush()
 renderer.clearDepth()
 renderer.render(selfLayer,cam)
}
if(G.me.guard&&!G.pose){
const x=.242*cam.aspect-.065*up-.294*slam
hammer.position.set(x,-.441+.66*up+.291*slam+.075*rebound,-1)
hammer.rotation.set(-.14+.6*up-.98*slam+.54*rebound,-.31+.34*slam,.61-.45*up+.41*slam)
hammer.scale.set(.315*(1+.22*squash),.315,.315*(1-.64*squash))
renderer.clearDepth();renderer.render(hands,handCam)
}
}
function pose(type,t){
 const angle=t*.053
 const eye=[3+Math.sin(angle),2.43,7],at=[0,1,-5]
 const dir=new T.Vector3(...at).sub(new T.Vector3(...eye)).normalize().toArray()
 const ppl=Array.from({length:7},(_,i)=>({x:i%4*2.1-2.85,z:i>3?-.25:3.6,token:i+1,suit:i%6,hair:i%4,ph:i+t,mv:0,pitch:0,eye:0,yaw:.27+Math.sin(t+i)*.17,guard:i===2,swing:0}))
 frame({pose:true,changed:[],t,ppl,me:{token:-1,guard:true},smoke:[],alarms:[]},{eye,dir,fov:.96},t)
}
function dispose(){
 const resources=new Set()
 for(const layer of [scene,selfLayer,hands])layer.traverse(obj=>{
  if(obj.geometry)resources.add(obj.geometry)
  for(const mat of [obj.material].flat())if(mat){
   resources.add(mat)
   for(const item of Object.values(mat))if(item?.isTexture)resources.add(item)
  }
 })
 for(const resource of resources)resource.dispose()
 renderer.dispose()
}
return {pose:theme?pose:undefined,dispose,frame,renderer,scene,cam,resize(w,h,s){renderer.setPixelRatio(s);renderer.setSize(w,h,false);handCam.aspect=cam.aspect=w/h;handCam.updateProjectionMatrix()},project(x,y,z){
v.set(x,y,z).project(cam)
return {front:v.z<1&&v.z>0,x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2}
}}
}

import {makePlaza} from './plaza.mjs'
export function plaza(renderer,props){return makePlaza(renderer,rig,light,props)}