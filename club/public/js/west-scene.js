import { batchRoom } from './west-static.js?v=1218b';
// 西式高级赌场 · 第一步德州专属场景。原生 three.js，无外部模型/HDR/图片素材；纹理全部现场画。
import * as THREE from '../vendor/three.module.min.js';
import { makeCharacter, setPose, makeDealer } from './people.js';
const PI=Math.PI,TAU=PI*2,{sin,cos,min,max,abs,floor,sqrt,exp}=Math,rad=PI/180;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ease={out:t=>1-(1-t)**3,in:t=>t*t*t,inOut:t=>t<.5?4*t*t*t:1-(1-t)**2*2,back:t=>{const s=1.70158;return 1+(s+1)*(t-1)**3+s*(t-1)**2}};
export const TABLE_Y=1.07;
export const BODY_RADIUS=1.08;
export const SEAT_CLEARANCE=.12;
const TCOL={walnut:0x2a1812,walnutDark:0x160d0b,oak:0x4d2f20,brass:0xc8a15b,gold:0xd9b56f,ivory:0xf1e3c4,green:0x0b473a,leather:0x1a1414,glass:0xffdf9f};
function tex(w,h,draw,repeat){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}return t}
function std(col,o={}){return new THREE.MeshStandardMaterial({color:col,...o})}
function box(w,h,d,material,x,y,z,rx=0,ry=0,rz=0,cast=false,recv=false){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=cast;m.receiveShadow=recv;return m}
function cyl(rt,rb,h,material,x,y,z,seg=24,cast=false){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);m.position.set(x,y,z);m.castShadow=cast;return m}
function torus(r,t,material,seg=16,tub=96){return new THREE.Mesh(new THREE.TorusGeometry(r,t,seg,tub),material)}
function glowTex(color='#ffd38a'){return tex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,247,218,1)');gr.addColorStop(.16,color);gr.addColorStop(.45,'rgba(255,170,80,.28)');gr.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)})}
function glowSprite(tex,color,opacity,scale,x,y,z,additive=true){const m=new THREE.SpriteMaterial({map:tex,color,transparent:true,opacity,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending});const s=new THREE.Sprite(m);s.position.set(x,y,z);s.scale.setScalar(scale);return s}
/** 几何式椭圆布局：自己在近端正中；k=1..L 在左手，再顺时针到右手；远端留庄家。 */
const BAR_SEATS=[6.1,6.85,7.6,8.35,9.1,9.85,10.6];
export function layoutSeats(n){const rxs=n===2?2.75:n===3?3.3:n===4?3.85:n===5?4.35:n===6?4.7:n===7?4.95:5.2,rzs=n===2?2.0:n===3?2.35:n===4?2.65:n===5?2.9:n===6?3.1:n===7?3.25:3.4;const out=[{k:0,phi:0,x:0,z:rzs}];
 for(let k=1;k<n;k++){
   const offset=n===2?0:(2*(k-1)/(n-2)-1);
   const phi=PI-Math.asin(offset*(n<=4?.82:.99));
   out.push({k,phi,x:rxs*sin(phi),z:rzs*cos(phi)});
 }
 return out}
export const faceTableYaw=(x,z)=>Math.atan2(-x,-.12-z);
export class ClubScene{
 constructor(canvas,opts={}){this.canvas=canvas;this.opts=opts;this.isWestern=true;this.clock=0;this.running=false;this.state=null;this.actors=new Map();this.W=1200;this.H=675;this.fxLog=[];this.emoteLog=[];this.turnLog=[];this.gazeLog=[];this.openStats=[];this._rng=0x51f15e;this.lastEventId=0;this.frameNo=0;this.actorsLow=0;
  const r=this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:!!opts.preserve});r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=.98;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setPixelRatio(min(window.devicePixelRatio||1,2));
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x080d0c);this.scene.fog=new THREE.FogExp2(0x091211,.032);this.camera=new THREE.PerspectiveCamera(42,16/9,.1,70);this.cam={pos:new THREE.Vector3(0,4.86,9.2),at:new THREE.Vector3(0,1.34,-.63),fovDesktop:42,fovPhone:40};this.camera.position.copy(this.cam.pos);this.camera.lookAt(this.cam.at);
  this.buildEnvironment();this.buildRoom();batchRoom(this.scene);this.buildTable();this.buildDealer();this.buildChipPool();this.buildOwnHands();this.buildDust();this.resize();
  const warmGhost=this.makeGhost();
  warmGhost.visible=true;
  this.scene.add(warmGhost);
  this.renderer.compileAsync?.(this.scene,this.camera);
  this.scene.remove(warmGhost);
  this.spareGhost=warmGhost;this.attachDebug();}
 attachDebug(){window.__casino={scene:this,get metrics(){return window.__casinoMetrics?window.__casinoMetrics():null}};window.__casinoMetrics=()=>this.auditMetrics();}
 buildEnvironment(){const env=new THREE.Scene();env.background=new THREE.Color(0x140d0a);const add=(w,h,col,x,y,z,ry=0,rx=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);env.add(m)};const warm=new THREE.Color(0xffd29a).multiplyScalar(5),gold=new THREE.Color(0xffb457).multiplyScalar(3),cool=new THREE.Color(0x86b3b0).multiplyScalar(.65);
  add(14,6,warm,0,5,-10);add(9,2,gold,8,2,-9);add(6,2,gold,-8,2,-9);add(3,7,warm,-11,4,0,PI/2);add(3,7,gold,11,4,0,-PI/2);add(12,1.4,warm,0,7,0,0,PI/2);add(4,3,cool,5,4,11,PI);add(3,4,cool,-5,3,11,PI);add(1,8,new THREE.Color(0xffe0b0).multiplyScalar(2.5),0,3,-11);
  const pm=new THREE.PMREMGenerator(this.renderer);const rt=pm.fromScene(env,.035);this.scene.environment=rt.texture;this.envRT=rt;pm.dispose();}
 buildRoom(){const s=this.scene;
  // 深色花纹地毯：自绘近黑酒红/墨绿底，古铜金线
  const carpet=tex(512,512,(g,w,h)=>{g.fillStyle='#151216';g.fillRect(0,0,w,h);const gold='#6f5939',gold2='#44382a',wine='#341b24',teal='#102724',cream='#8a7451';
   // teal / wine medallions
   for(const [cx,cy,col] of [[128,128,wine],[384,128,teal],[128,384,teal],[384,384,wine]]){g.save();g.translate(cx,cy);g.fillStyle=col;g.beginPath();for(let i=0;i<16;i++){const a=i*TAU/16,r=i%2?82:112;g.lineTo(cos(a)*r,sin(a)*r)}g.closePath();g.fill();g.strokeStyle=gold2;g.lineWidth=4;g.stroke();g.restore();}
   g.strokeStyle=gold;g.lineWidth=2.2;for(let k=0;k<4;k++){g.beginPath();g.arc(k%2?128:384,k<2?128:384,60,0,TAU);g.stroke();g.strokeStyle=gold2;}
   g.lineWidth=3;for(let i=-256;i<768;i+=128){g.beginPath();g.moveTo(i,0);g.bezierCurveTo(i+90,110,i-42,158,i+128,256);g.stroke();g.beginPath();g.moveTo(i+128,0);g.bezierCurveTo(i+38,110,i+170,158,i,256);g.stroke();}
   for(let y=64;y<512;y+=128)for(let x=64;x<512;x+=128){g.save();g.translate(x,y);g.rotate(PI/4);g.strokeStyle=gold;g.lineWidth=2;g.strokeRect(-15,-15,30,30);g.fillStyle=cream;g.beginPath();g.arc(0,0,4.5,0,TAU);g.fill();g.restore();}
   // small flecks for woven texture
   for(let i=0;i<3500;i++){g.fillStyle='rgba(0,0,0,'+(Math.random()*.12).toFixed(3)+')';g.fillRect(Math.random()*512,Math.random()*512,2,1);}
  },[6.5,6.5]);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(24,24),std(0xffffff,{map:carpet,roughness:.88,metalness:0,emissive:0x18100c,emissiveMap:carpet,emissiveIntensity:.14}));floor.rotation.x=-PI/2;floor.position.set(0,0,-1);floor.receiveShadow=true;s.add(floor);
  // 高挑后墙：手绘深胡桃木、拱形护壁、黄铜嵌条与壁灯（作为远景底图）
  const wallTex=tex(2048,1024,(g,w,h)=>{let grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#130d0c');grad.addColorStop(.5,'#261713');grad.addColorStop(1,'#1a100e');g.fillStyle=grad;g.fillRect(0,0,w,h);
   // vertical wood grain
   for(let i=0;i<260;i++){g.strokeStyle='rgba('+(Math.random()>.5?'80,46,32':'12,7,7')+','+(0.04+Math.random()*.08)+')';g.lineWidth=1+Math.random()*4;const x=Math.random()*w;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+Math.random()*30-15,h*.3,x+Math.random()*30-15,h*.6,x+Math.random()*20-10,h);g.stroke();}
   // large dark wood panels with brass inlays
   function panel(x,y,w,h){g.fillStyle='rgba(12,8,8,.24)';g.fillRect(x,y,w,h);g.strokeStyle='#7b5b34';g.lineWidth=5;g.strokeRect(x,y,w,h);g.strokeStyle='#2f1d15';g.lineWidth=9;g.strokeRect(x+10,y+10,w-20,h-20);g.strokeStyle='rgba(225,185,110,.5)';g.lineWidth=2;g.strokeRect(x+19,y+19,w-38,h-38);g.strokeStyle='#4d2d1e';g.lineWidth=3;g.strokeRect(x+30,y+30,w-60,h-60);}
   for(const x of [60,290,520,1460,1690,1900]){panel(x,80,150,520);panel(x,650,150,240);}
   // central arched green alcove, brass outline, awaits brass club plaque
   g.fillStyle='#0a1a18';g.beginPath();g.moveTo(760,770);g.lineTo(760,380);g.quadraticCurveTo(760,230,1024,210);g.quadraticCurveTo(1288,230,1288,380);g.lineTo(1288,770);g.closePath();g.fill();g.strokeStyle='#b08a52';g.lineWidth=12;g.stroke();g.strokeStyle='#5f4326';g.lineWidth=5;g.stroke();g.fillStyle='#0c2a25';g.beginPath();g.moveTo(790,770);g.lineTo(790,392);g.quadraticCurveTo(790,260,1024,240);g.quadraticCurveTo(1258,260,1258,392);g.lineTo(1258,770);g.closePath();g.fill();
   // fluted pilasters in brass & dark wood
   for(const x of [620,1428]){const gr=g.createLinearGradient(x-55,0,x+55,0);gr.addColorStop(0,'#120b0a');gr.addColorStop(.32,'#4a2d20');gr.addColorStop(.5,'#6e4930');gr.addColorStop(.7,'#3a2218');gr.addColorStop(1,'#0e0908');g.fillStyle=gr;g.fillRect(x-55,100,110,870);g.strokeStyle='#a17e4b';g.lineWidth=4;g.strokeRect(x-55,100,110,870);g.fillStyle='#9a7746';g.fillRect(x-72,160,144,30);g.fillRect(x-78,890,156,40);g.fillStyle='#2d1b15';g.fillRect(x-64,930,128,35);}
   // sconces on wall corners warm halo
   for(const x of [210,1838]){const gr=g.createRadialGradient(x,360,0,x,360,165);gr.addColorStop(0,'rgba(255,220,155,.95)');gr.addColorStop(.12,'rgba(255,183,90,.62)');gr.addColorStop(.4,'rgba(255,150,60,.17)');gr.addColorStop(1,'rgba(255,140,40,0)');g.fillStyle=gr;g.fillRect(x-180,180,360,360);g.fillStyle='#c7a55f';g.beginPath();g.ellipse(x,365,20,46,0,0,TAU);g.fill();g.fillStyle='#ffe5ae';g.beginPath();g.ellipse(x,348,11,25,0,0,TAU);g.fill();}
   // dark vignette edges and bottom
   let vg=g.createLinearGradient(0,0,w,0);vg.addColorStop(0,'rgba(0,0,0,.72)');vg.addColorStop(.15,'rgba(0,0,0,0)');vg.addColorStop(.85,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.72)');g.fillStyle=vg;g.fillRect(0,0,w,h);
  });
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(32,11),new THREE.MeshBasicMaterial({map:wallTex,fog:true}));wall.position.set(0,5.1,-11.4);s.add(wall);
  // dark side returns to add depth
  const sideMat=std(0x1a1110,{roughness:.46,metalness:.08});s.add(box(.35,11,17,sideMat,-13.2,5.4,-3));s.add(box(.35,11,17,sideMat,13.2,5.4,-3));
  // ceiling dark coffers + brass beams (mostly in shadow)
  s.add(box(27,.25,18,std(0x0f0b0a,{roughness:.6}),0,9.1,-3));
  for(const x of [-6,-3,0,3,6])s.add(box(.09,.08,15,std(TCOL.brass,{metalness:.78,roughness:.32}),x,8.9,-3.2));
  // 远端三层：左轮盘+老虎机，右吧台酒柜（暖背光琥珀）
  this.buildBar();this.buildFarGames();s.add(glowSprite(this.glowText,0xffc27a,.27,8,0,4.9,-9.1));
  // 吊灯：三盏暖色水晶，亮片用InstancedMesh一次画
  this.buildChandeliers();
 }
 buildBar(){const s=this.scene,wood=std(0x321d15,{roughness:.38,metalness:.06}),dark=std(0x1a100d,{roughness:.43}),brass=std(TCOL.brass,{metalness:.86,roughness:.28}),amber=std(0xd99345,{roughness:.22,metalness:.05,emissive:0x8d4a13,emissiveIntensity:.9});
  // back cabinet x=6.9..11.7 z=-9.9; glowing amber mirror
  s.add(box(5.3,4.35,.22,wood,8.6,2.245,-10.15));s.add(box(4.8,3.32,.08,new THREE.MeshBasicMaterial({color:0x9b5d2c,transparent:true,opacity:.78}),8.6,2.62,-10.02));
  const grd=tex(512,256,(g,w,h)=>{const gr=g.createRadialGradient(256,130,10,256,130,260);gr.addColorStop(0,'rgba(255,208,134,.96)');gr.addColorStop(.35,'rgba(224,146,74,.68)');gr.addColorStop(1,'rgba(79,34,18,.15)');g.fillStyle=gr;g.fillRect(0,0,w,h)});const backGlow=new THREE.Mesh(new THREE.PlaneGeometry(4.6,3.1),new THREE.MeshBasicMaterial({map:grd,transparent:true,depthWrite:false}));backGlow.position.set(8.6,2.6,-9.95);s.add(backGlow);
  for(const y of [1.05,1.78,2.51,3.24,3.97]){s.add(box(4.95,.07,.52,wood,8.6,y,-9.82));s.add(box(4.95,.035,.055,brass,8.6,y+.035,-9.55));}
  // bottles on shelves, varied glass colors
  const spots=[];const cols=['#b9782d','#70451f','#2f6b55','#9a3f2c','#d0a85b','#365f77','#826b46','#5f2730'];for(const [si,y] of [1.085,1.815,2.545,3.275].entries()){for(let i=0;i<15;i++){if((i+si*3)%7===0)continue;const x=6.48+i*.29,z=-9.85+.06*sin(i*3.1+si),h=.28+.16*abs(sin(i*4.7+si));spots.push({x,y:y+.035+h/2,z,h,col:cols[(i+si*2)%cols.length]});}}
  const bm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.17,metalness:.2,transparent:true,opacity:.9});const bodies=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,10),bm,spots.length);const necks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.36,.52,1,8),bm.clone(),spots.length);const od=new THREE.Object3D();spots.forEach((s,i)=>{od.position.set(s.x,s.y,s.z);od.scale.set(.083+.012*sin(i),s.h,.083+.012*sin(i));od.rotation.set(0,i*.7,0);od.updateMatrix();bodies.setMatrixAt(i,od.matrix);bodies.setColorAt(i,new THREE.Color(s.col));od.position.y=s.y+s.h/2+.08;od.scale.set(.078,.16,.078);od.updateMatrix();necks.setMatrixAt(i,od.matrix);necks.setColorAt(i,new THREE.Color(s.col).multiplyScalar(.68));});bodies.instanceMatrix.needsUpdate=true;necks.instanceMatrix.needsUpdate=true;bodies.frustumCulled=false;necks.frustumCulled=false;s.add(bodies,necks);
  // bar counter forward right, curved-ish with brass rail and leather stools
  s.add(box(5.2,.24,1.0,std(0x3e2117,{roughness:.28,metalness:.1}),8.55,1.18,-8.82));s.add(box(5.15,.85,.86,wood,8.55,.64,-8.82));for(const x of [6.1,7.2,8.3,9.4,10.5,11.2])s.add(box(.06,.88,.06,wood,x,.64,-8.36));
  const rail=cyl(.055,.055,5.1,brass,8.55,.52,-8.28,16);rail.rotation.z=PI/2;s.add(rail);for(const x of [6.35,7.9,9.45,11]){s.add(cyl(.035,.035,.48,brass,x,.29,-8.25,10));s.add(cyl(.24,.24,.055,brass,x,.5,-8.25,20));}
  for(const x of BAR_SEATS){const st=std(0x1b1716,{roughness:.46});s.add(cyl(.25,.3,.1,st,x,.96,-7.95,20));const bk=box(.5,.52,.12,st,x,1.2,-7.72,0,0,0);s.add(bk);s.add(cyl(.035,.035,.75,brass,x,.52,-7.95,10));}
  this.scene.add(glowSprite(this.glowText,0xffb469,.2,5.5,8.5,2.7,-9.3));const warm=new THREE.PointLight(0xffb060,28,8,1.8);warm.position.set(8.3,2.9,-8.3);s.add(warm);
 }
 buildFarGames(){const s=this.scene,wood=std(0x2c1a14,{roughness:.38,metalness:.05}),brass=std(TCOL.brass,{metalness:.86,roughness:.3}),dark=std(0x120e12,{roughness:.32,metalness:.22});
  // left: roulette wheel on raised oval station, muted warm rim; behind dim haze
  const rx=-6.05,rz=-8.8;const base=cyl(1.18,1.0,.78,std(0x173b34,{roughness:.55}),rx,.56,rz,28);base.scale.set(1.35,1,1);s.add(base);const rim=torus(.84,.12,wood,12,48);rim.rotation.x=PI/2;rim.position.set(rx,1.03,rz);rim.scale.set(1.04,1.0,1);s.add(rim);
  const wheel=new THREE.Group();wheel.position.set(rx,1.06,rz);s.add(wheel);const wbase=cyl(.78,.78,.09,std(0x1c1b19,{roughness:.36,metalness:.18}),0,0,0,48);wheel.add(wbase);const segCols=[0x7b2432,0x121417,0x123e32];
  const segGeo=new THREE.BoxGeometry(.115,.035,.37),segMat=std(0xffffff,{roughness:.4,metalness:.12}),segInst=new THREE.InstancedMesh(segGeo,segMat,36),sd=new THREE.Object3D();for(let i=0;i<36;i++){const a=i*TAU/36;sd.position.set(sin(a)*.43,.056,cos(a)*.43);sd.rotation.set(0,a,0);sd.updateMatrix();segInst.setMatrixAt(i,sd.matrix);segInst.setColorAt(i,new THREE.Color(segCols[i===0?2:i%2]));}segInst.instanceColor.needsUpdate=true;segInst.frustumCulled=false;wheel.add(segInst);
  const spInst=new THREE.InstancedMesh(new THREE.BoxGeometry(.035,.055,.75),brass,8);for(let i=0;i<8;i++){const a=i*TAU/8;sd.position.set(sin(a)*.2,.07,cos(a)*.2);sd.rotation.set(0,a,0);sd.updateMatrix();spInst.setMatrixAt(i,sd.matrix);}spInst.frustumCulled=false;wheel.add(spInst);wheel.add(cyl(.15,.19,.12,brass,0,.1,0,20));wheel.add(cyl(.07,.09,.15,wood,0,.21,0,16));const handle=new THREE.Mesh(new THREE.SphereGeometry(.085,12,8),brass);handle.position.set(.08,.27,0);wheel.add(handle);
  s.add(glowSprite(this.glowText,0xffc46e,.32,2.7,rx,1.4,rz));const lamp=cyl(.16,.32,.26,std(0xd39a52,{emissive:0x9b531b,emissiveIntensity:1.2,roughness:.5}),rx,3.24,rz,16);s.add(lamp);s.add(cyl(.028,.028,1.8,brass,rx,4.1,rz,10));
  // vintage slot cabinets far-left, dark lacquered bodies with soft amber reels (generic original, no brand)
  for(const [i,x] of [-8.95,-10.05].entries()){const z=-9.42;const body=box(.88,1.75,.64,wood,x,1.55,z);s.add(body);const crown=torus(.38,.095,brass,10,24);crown.scale.set(1.08,.42,1);crown.position.set(x,2.5,z+.02);s.add(crown);const face=box(.69,.56,.05,new THREE.MeshBasicMaterial({color:0x8e6734}),x,2.14,z+.335);s.add(face);for(let k=-1;k<=2;k+=1){const reel=box(.155,.36,.035,new THREE.MeshBasicMaterial({color:[0xe5c987,0xc49052,0xf0ddac][i%3]}),x+k*.163,2.14,z+.37);s.add(reel);const stripe=box(.03,.34,.01,std(0x6e2d30,{emissive:0x612d1f,emissiveIntensity:.4}),x+k*.163+.025,2.14,z+.392);s.add(stripe);}s.add(box(.73,.085,.06,brass,x,2.475,z+.34));s.add(box(.64,.075,.04,dark,x,1.86,z+.335));s.add(box(.6,.16,.04,dark,x,1.14,z+.335));const knob=cyl(.075,.075,.12,std(0xc7b58e,{metalness:.3,roughness:.28}),x+.55,1.56,z+.04,14);knob.rotation.z=PI/2;s.add(knob);/* slot backlights removed: the warm point lights and brass crown are the only slot lighting; no rectangular halo quad. */}
  // two more very dim one-arm bandits far right edge of bar area
  for(const x of [11.25]){const body=box(.7,1.45,.55,std(0x24151a,{roughness:.38}),x,1.48,-9.5);s.add(body);s.add(box(.56,.44,.04,new THREE.MeshBasicMaterial({color:0x7c5d35}),x,1.92,-9.205));s.add(torus(.33,.07,brass,10,22).rotateX(0));}
  const muted=new THREE.PointLight(0xffb45e,14,7,1.8);muted.position.set(-6.2,2.5,-8);s.add(muted);
 }
 buildChandeliers(){const s=this.scene;this.glowText=glowTex('#ffbf68');const pts=[];const fixture=(x,y,z,sc)=>{const brass=std(TCOL.brass,{metalness:.88,roughness:.25});const stem=cyl(.035,.05,2.4*sc,brass,x,y+.6+1.2*sc,z,10);s.add(stem);const tiers=[[.54,6,0],[.86,9,-.18],[.66,7,-.42],[.34,5,-.64],[-.05,3,-.85]];for(const [r,n,dy] of tiers){const ring=torus(r*sc,.032*sc,brass,8,32);ring.rotation.x=PI/2;ring.position.set(x,y+dy*sc,z);s.add(ring);for(let i=0;i<n;i++){const a=i/n*TAU+.12;pts.push([x+sin(a)*r*sc,y+dy*sc+sin(i*2.3)*.035*sc,z+cos(a)*r*sc,.09*sc,i%5===0]);}}for(let i=0;i<7;i++)pts.push([x+.14*sin(i)*sc,y-.88*sc-.12*i/7*sc,z+.1*cos(i)*sc,.08*sc,i%2===0]);s.add(glowSprite(this.glowText,0xffb55d,.58,4.4*sc,x,y-.22*sc,z));};fixture(-4.1,3.78,-4.75,.94);fixture(3.55,3.7,-5.0,.86);fixture(8.25,3.65,-7.0,.62);fixture(-.45,4.35,-8.8,.55);
  const geo=new THREE.SphereGeometry(1,8,6);const mat=std(0xfff2d4,{emissive:0xffb050,emissiveIntensity:.8,roughness:.22,metalness:.28});const inst=new THREE.InstancedMesh(geo,mat,pts.length);const d=new THREE.Object3D();pts.forEach(([x,y,z,r,gold],i)=>{d.position.set(x,y,z);d.scale.set(r*.72,r*(gold?2.65:2.1),r*.72);d.rotation.set(0,.4*i,0);d.updateMatrix();inst.setMatrixAt(i,d.matrix);});inst.frustumCulled=false;s.add(inst);
  // warm floating dust / bokeh close to lamps
  this.bokeh=[];for(let i=0;i<20;i++){const x=(Math.random()-.5)*15,z=-4-Math.random()*5,y=1.6+Math.random()*3.2;const sp=glowSprite(this.glowText,i%3?0xffc074:0xffe1a8,.12+Math.random()*.16,.12+Math.random()*.22,x,y,z);s.add(sp);this.bokeh.push({sp,x,y,z,ph:i*1.7});}
 }


 buildLights(){const s=this.scene;s.add(new THREE.HemisphereLight(0xffe0b0,0x071012,.34));const spot=new THREE.SpotLight(0xffe1b6,66,32,.58,.72,1.65);spot.position.set(0,8.2,1.1);spot.target.position.set(0,TABLE_Y,-.05);spot.castShadow=true;spot.shadow.mapSize.set(512,512);spot.shadow.camera.near=2;spot.shadow.camera.far=22;spot.shadow.bias=-.0006;spot.shadow.normalBias=.025;s.add(spot,spot.target);this.spot=spot;
  const rim=new THREE.DirectionalLight(0xffd7a0,1.12);rim.position.set(-3.2,5.6,-8);rim.target.position.set(0,1.2,0);s.add(rim,rim.target);const soft=new THREE.DirectionalLight(0xffd2a3,.22);soft.position.set(3.5,4.2,8);soft.target.position.set(0,1.2,-.2);s.add(soft,soft.target);const bounce=new THREE.PointLight(0xb7e8c3,.11,5,2);bounce.position.set(0,2.25,.05);s.add(bounce);this.bounce=bounce;}
 ellipseShape(rx,rz){const sh=new THREE.Shape();sh.absellipse(0,0,rx,rz,0,TAU,false,0);return sh}
 ringExtrude(rxo,rzo,rxi,rzi,depth,mat,bevel=0.05,curve=72){const sh=this.ellipseShape(rxo,rzo);const hole=new THREE.Path();hole.absellipse(0,0,rxi,rzi,0,TAU,true,0);sh.holes.push(hole);const geo=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel*.78,bevelSegments:3,curveSegments:curve});const m=new THREE.Mesh(geo,mat);m.rotation.x=-PI/2;return m}
 buildTable(){const s=this.scene;this.buildLights();
  const feltTex=tex(256,256,(g,w,h)=>{const im=g.createImageData(w,h),d=im.data;for(let i=0;i<w*h;i++){const v=Math.random();const base=8+floor(v*5);d[i*4]=3;d[i*4+1]=base+62;d[i*4+2]=base+49;d[i*4+3]=255;}g.putImageData(im,0,0);for(let i=0;i<8000;i++){const v=Math.random()>.5?'rgba(180,220,190,.05)':'rgba(0,15,8,.08)';g.fillStyle=v;g.fillRect(Math.random()*w,Math.random()*h,1,1)}},[3.5,2.3]);
    const mahogany=std(0x24130f,{roughness:.32,metalness:.06,envMapIntensity:1.0});const darker=std(0x120b0a,{roughness:.42});const felt=std(0xffffff,{map:feltTex,roughness:.965,metalness:0,envMapIntensity:.25});
  // pedestal and lower apron: dark carved mahogany
  const ped=cyl(.95,1.3,1.1,std(0x22130f,{roughness:.38}),0,.495,-.12,48,true);ped.scale.set(1.45,1,1);s.add(ped);const foot=cyl(1.34,1.52,.15,std(0x190e0b,{roughness:.4}),0,.075,-.12,48);foot.scale.set(1.7,1,1.15);foot.receiveShadow=true;s.add(foot);
  const apron=cyl(3.94,3.86,.27,std(0x1a0e0b,{roughness:.38,metalness:.05}),0,TABLE_Y-.24,-.12,96);apron.scale.set(1,1,.61);apron.receiveShadow=true;s.add(apron);
  // dark polished wood outer lip
  const lipGeo=new THREE.CylinderGeometry(1,1,.16,96);const lip=new THREE.Mesh(lipGeo,mahogany);lip.scale.set(4.04,.9,2.47);lip.position.set(0,TABLE_Y-.075,-.12);lip.receiveShadow=true;lip.castShadow=true;s.add(lip);
  // deep emerald felt speed cloth
  const ft=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.075,96),felt);ft.scale.set(3.78,1,2.22);ft.position.set(0,TABLE_Y-.005,-.12);ft.receiveShadow=true;s.add(ft);this.felt=ft;
  // padded black espresso leather rail
  const leather=std(TCOL.leather,{roughness:.52,metalness:.02,envMapIntensity:.55});const rail=new THREE.Mesh(new THREE.TorusGeometry(1,.073,16,120),leather);rail.rotation.x=-PI/2;rail.scale.set(4.105,2.51,1.0);rail.position.set(0,TABLE_Y+.018,-.12);rail.castShadow=true;rail.receiveShadow=true;s.add(rail);this.rail=rail;
  // Measure the outermost table edge (leather rail) from its rendered geometry.
  const edgeBox=new THREE.Box3().setFromObject(rail);this.tableEdge={a:(edgeBox.max.x-edgeBox.min.x)/2,b:(edgeBox.max.z-edgeBox.min.z)/2,z:(edgeBox.min.z+edgeBox.max.z)/2};
  // stitched seam highlight on leather
  const stitch=std(0x3a2a24,{roughness:.68});const seam=new THREE.Mesh(new THREE.TorusGeometry(1,.009,6,140),stitch);seam.rotation.x=-PI/2;seam.scale.set(4.17,2.56,1);seam.position.set(0,TABLE_Y+.076,-.12);s.add(seam);
  // brass nailheads around outer rail
  const nailMat=std(0xc8a25e,{metalness:.9,roughness:.26});const nails=new THREE.InstancedMesh(new THREE.SphereGeometry(.046,10,7),nailMat,44);const nm=new THREE.Object3D();for(let i=0;i<44;i++){const a=i/44*TAU;nm.position.set(sin(a)*4.16,TABLE_Y-.06,-.12+cos(a)*2.565);nm.scale.setScalar(1);nm.updateMatrix();nails.setMatrixAt(i,nm.matrix);}s.add(nails);
  // thin inlaid gold racetrack lines, double line around playing surface
  const gline=std(0xc3a05b,{metalness:.66,roughness:.36});for(const [rx,rz,tube,op] of [[3.42,1.94,.014,1],[3.32,1.845,.008,.75]]){const ring=new THREE.Mesh(new THREE.TorusGeometry(1,tube,8,140),gline);ring.rotation.x=-PI/2;ring.scale.set(rx,rz,1);ring.position.set(0,TABLE_Y+.036,-.12);s.add(ring);}
  // center felt crest: original art-deco fan + THE LID CLUB lettering, no borrowed marks
  const crest=tex(768,468,(g,w,h)=>{g.clearRect(0,0,w,h);g.save();g.translate(w/2,h/2);g.strokeStyle='rgba(205,176,110,.78)';g.lineWidth=2.2;for(const [rx,ry] of [[205,116],[192,107]]){g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.stroke();}g.strokeStyle='rgba(224,201,146,.58)';g.lineWidth=1.3;g.beginPath();g.ellipse(0,0,166,90,0,0,TAU);g.stroke();
    // deco fan rays
    g.strokeStyle='rgba(211,182,118,.57)';g.lineWidth=2.3;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(0,29);g.lineTo(i*25,-45);g.stroke();}for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(0,29);g.arc(0,29,66+Math.abs(i)*3,i===0?PI:PI+ i*.08,PI+i*.08+(i===0?PI:.06),i<0);g.stroke();}g.fillStyle='rgba(222,191,123,.72)';g.beginPath();g.moveTo(0,17);g.lineTo(17,35);g.lineTo(0,53);g.lineTo(-17,35);g.closePath();g.fill();g.fillStyle='rgba(12,54,44,.95)';g.beginPath();g.moveTo(0,26);g.lineTo(9,35);g.lineTo(0,44);g.lineTo(-9,35);g.closePath();g.fill();
    g.fillStyle='rgba(228,202,143,.82)';g.textAlign='center';g.font='600 30px Georgia, "Times New Roman", serif';g.fillText('T H E   L I D   C L U B',0,80);g.font='16px Georgia, serif';g.fillStyle='rgba(211,187,132,.64)';g.fillText('P R I V A T E   G A M I N G   R O O M',0,-67);g.restore();});
  const crestMesh=new THREE.Mesh(new THREE.PlaneGeometry(2.75,1.676),new THREE.MeshBasicMaterial({map:crest,transparent:true,opacity:.82,depthWrite:false,toneMapped:false}));crestMesh.rotation.x=-PI/2;crestMesh.position.set(0,TABLE_Y+.041,-.13);s.add(crestMesh);
  // branded brass plaque on wall, classical enamel style. Chinese club name retained.
  const signTex=tex(1024,330,(g,w,h)=>{g.clearRect(0,0,w,h);const rr=26;g.fillStyle='#0b1f1b';g.beginPath();g.roundRect(8,8,w-16,h-16,rr);g.fill();g.strokeStyle='#c9a35d';g.lineWidth=9;g.stroke();g.strokeStyle='#6d5633';g.lineWidth=3;g.beginPath();g.roundRect(26,26,w-52,h-52,rr-10);g.stroke();g.fillStyle='#f4d99c';g.textAlign='center';g.textBaseline='middle';g.font='600 112px "Noto Serif SC", Noto, Georgia, serif';g.shadowColor='#8a5b1d';g.shadowBlur=6;g.fillText('掀 盖 俱 乐 部',w/2,138);g.shadowBlur=0;g.fillStyle='#c8a468';g.font='600 32px Georgia, serif';g.fillText('T H E   L I D   C L U B   ·   P R I V A T E   S A L O N',w/2,246);g.fillStyle='#b08a55';for(const x of [128,w-128]){g.beginPath();g.moveTo(x,166);g.lineTo(x+15,186);g.lineTo(x,206);g.lineTo(x-15,186);g.closePath();g.fill();}});const signMat=new THREE.MeshStandardMaterial({map:signTex,transparent:true,roughness:.4,metalness:.15,emissive:0x40301c,emissiveMap:signTex,emissiveIntensity:.85});const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.55,1.145),signMat);sign.position.set(0,3.15,-11.25);s.add(sign);const signGlow=glowSprite(this.glowText,0xffc677,.12,5.5,0,4.05,-11.0);s.add(signGlow);
 }
 buildDealer(){this.dealerFig=makeDealer();const d=this.dealerFig;d.group.scale.setScalar(1.0);d.group.position.set(0,0,-3.74);d.group.rotation.y=0;d.group.traverse(o=>{if(o.isMesh&&o.material&&o.material.transparent!==true){o.castShadow=true}});this.scene.add(d.group);this.dealer={fig:d,group:d.group,x:0,z:-3.74,yaw:0,phase:1.3,lookX:0,lookY:0,arm:0};setPose(d,{});}
 buildChipPool(){const vals=[500,100,25,5,1],cols=['#55316b','#20272a','#1b6e51','#8e2838','#cbb991'];this.chipVals=vals;this.chips={};this.chipList=[];
  for(let vi=0;vi<vals.length;vi++){const geo=new THREE.CylinderGeometry(.135,.135,.054,24,1,false).toNonIndexed();const pos=geo.attributes.position,colors=new Float32Array(pos.count*3),base=new THREE.Color(cols[vi]),cream=new THREE.Color('#fff2d6'),darken=base.clone().multiplyScalar(.78),light=base.clone().lerp(new THREE.Color('#fff4d8'),.18);for(let i=0;i<pos.count;i+=3){const cy=(pos.getY(i)+pos.getY(i+1)+pos.getY(i+2))/3;const cx=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3,cz=(pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2))/3;let col;if(Math.abs(Math.abs(cy)-.027)<.004){for(let k=0;k<3;k++){const rr=Math.hypot(pos.getX(i+k),pos.getZ(i+k)),cc=rr<.05?light:base.clone().lerp(darken,.35);colors[(i+k)*3]=cc.r;colors[(i+k)*3+1]=cc.g;colors[(i+k)*3+2]=cc.b;}}else{const a=(Math.atan2(cx,cz)+TAU)%TAU;const inSector=(a%(TAU/6))>(TAU/16);const cc=new THREE.Color(inSector?cream:darken);for(let k=0;k<3;k++){colors[(i+k)*3]=cc.r;colors[(i+k)*3+1]=cc.g;colors[(i+k)*3+2]=cc.b;}}}geo.setAttribute('color',new THREE.BufferAttribute(colors,3));const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.08,envMapIntensity:.75});const mesh=new THREE.InstancedMesh(geo,mat,380);mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;this.scene.add(mesh);this.chips[vals[vi]]={mesh,used:0};}
  this._chipObj=new THREE.Object3D();
 }
 buildOwnHands(){const g=this.ownGroup=new THREE.Group();this.scene.add(g);g.visible=false;this.ownMesh=[];
  // two softly lit male/female-neutral hands in dark dinner-jacket sleeves, resting at the near rail; replaced by gold glove cuffs for iconic lady look.
  const build=(s)=>{const gg=new THREE.Group();const skin=std(0xe3b38f,{roughness:.6});const sleeve=std(0x161516,{roughness:.48,metalness:0.02});const cuff=std(0xede1c8,{roughness:.6});const gold=std(TCOL.brass,{metalness:.86,roughness:.28});
   const arm=cyl(.20,.26,.95,sleeve,s*.84,1.02,2.07,16);arm.rotation.set(1.22,0,-s*.24);gg.add(arm);const cf=cyl(.175,.19,.12,cuff,s*.67,1.18,2.43,16);cf.rotation.set(1.22,0,-s*.24);gg.add(cf);const palm=new THREE.Mesh(new THREE.SphereGeometry(.19,12,8),skin);palm.scale.set(1.12,.58,1.38);palm.position.set(s*.535,1.265,2.52);palm.rotation.y=-s*.28;gg.add(palm);for(let f=0;f<4;f++){const fg=new THREE.Mesh(new THREE.SphereGeometry(.075,8,6),skin);fg.scale.set(.85,.68,2.05);fg.position.set(s*(.53+(f-1.5)*.088),1.23,2.68-Math.abs(f-1.2)*.035);fg.rotation.y=-s*.13+(f-1.5)*.06;gg.add(fg);}const thumb=new THREE.Mesh(new THREE.SphereGeometry(.078,8,6),skin);thumb.scale.set(1.05,.75,1.55);thumb.position.set(s*.385,1.25,2.55);thumb.rotation.y=s*.5;gg.add(thumb);const ring=gold.clone(); const rg=new THREE.Mesh(new THREE.TorusGeometry(.066,.018,8,16),gold);rg.position.set(s*.63,1.29,2.575);rg.rotation.x=PI/2.8;gg.add(rg);return gg};
  for(const s of [-1,1]){const m=build(s);g.add(m);this.ownMesh.push(m);} // two facedown cards near right hand? UI also shows own hand; subtle physical backs at table edge
  const cm=std(0x0d2824,{roughness:.45});for(let i=0;i<2;i++){const back=box(.28,.025,.39,cm,.12+i*.31,TABLE_Y+.075,1.93,0,-.06+i*.13+(i?.32:-.22),0);back.castShadow=true;g.add(back);}
 }
 buildDust(){const geo=new THREE.BufferGeometry(),arr=[];for(let i=0;i<48;i++)arr.push((Math.random()-.5)*7,1.5+Math.random()*3,(Math.random()-.5)*3.5);geo.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));const mat=new THREE.PointsMaterial({color:0xffe1aa,size:.028,transparent:true,opacity:.36,depthWrite:false,blending:THREE.AdditiveBlending});this.dust=new THREE.Points(geo,mat);this.scene.add(this.dust);}


 resize(w,h,dpr){const W=w||this.canvas.clientWidth||innerWidth,H=h||this.canvas.clientHeight||innerHeight;if(!W||!H)return;this.W=W;this.H=H;this.renderer.setPixelRatio(min(dpr||window.devicePixelRatio||1,W<H?1.25:1.5));this.renderer.setSize(W,H,false);this.camera.aspect=W/H;this.fitFov();}
 fitFov(){const W=this.W,H=this.H;let fov=W<H?56:H<500?40:42;this.cam.aspect=W/H;const check=()=>{this.camera.fov=fov;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);let mx=0;for(const a of this.actors.values()){if(a.isMe||!a.group)continue;const s=a.group.scale.y,pts=[[a.home.x,a.topH*s,a.home.z],[a.home.x-1.08*s,1.42*s,a.home.z+.15],[a.home.x+1.08*s,1.42*s,a.home.z+.15]];for(const [x,y,z] of pts){const v=new THREE.Vector3(x,y,z).project(this.camera);mx=max(mx,abs(v.x));}}return mx};let mx=check();while(mx>.92&&fov<(W<H?98:52)){fov+=1;mx=check()}this.fov=fov;return {fov,mx};}
 _rand(){this._rng=(Math.imul(this._rng,1664525)+1013904223)>>>0;return this._rng/4294967296}
 _gap(){return 8+this._rand()*12}
 buildActor(seat,isMe,pos){const look=((seat.look|0)%8+8)%8;if(isMe){this.ownGroup.visible=true;const a={seatId:seat.id,look,model:look%3,fig:null,group:this.ownGroup,home:{x:pos.x,z:pos.z},homePhi:pos.phi,topH:1.35,yaw:faceTableYaw(pos.x,pos.z),scale:1,isMe:true,seat,phase:seat.id*1.37,fx:{},gBody:0,gHead:0,gEye:0};return a}
  const fig=makeCharacter(look,{outfit:'casino'});this.scene.add(fig.group);fig.group.traverse(o=>{if(o.isMesh&&o.material&&!o.material.transparent){o.castShadow=true;o.receiveShadow=false}});const a={seatId:seat.id,look:fig.look,model:fig.model??fig.look,fig,group:fig.group,home:{x:pos.x,z:pos.z},homePhi:pos.phi,topH:[2.72,2.95,2.68,2.72,2.74,2.72,2.72,2.72][fig.model]||2.7,yaw:faceTableYaw(pos.x,pos.z),scale:1,isMe:false,seat,phase:(seat.id*1.97+.7)%TAU,phase2:(seat.id*.73)%TAU,blinkPeriod:2.8+((seat.id*.397+.31)%1)*2.7,turnSpeed:4+((seat.id*.618+.271)%1)*4,delay:[.08,.60,.34,.47,.21,.55,.28,.40][((seat.id|0)%8+8)%8],gBody:0,gHead:0,gEye:0,gLookY:0,gPitch:0,fx:{},reactAt:0,reactLogged:false};if(fig.glass)a.glass=fig.glass;if(fig.mic)a.mic=fig.mic;if(fig.chipProp)a.chipProp=fig.chipProp;a.armRest=.02;return a}
 seatPosition(phi,sc){const e=this.tableEdge,pad=BODY_RADIUS*sc+SEAT_CLEARANCE;return {phi,x:sin(phi)*(e.a+pad),z:e.z+cos(phi)*(e.b+pad)}}
 setState(raw,opts={}){if(raw.phase==='lobby' && this.ghosts?.length){
    for(const h of this.ghosts)this.scene.remove(h.group);
    this.ghosts=[];
    for(const a of this.actors.values()){
      if(a.death?.cork)this.scene.remove(a.death.cork);
      if(a.death?.xEyes)a.group.remove(a.death.xEyes);
      if(a.fig?.rig?.lid)a.fig.rig.lid.visible=true;
      if(a.fig?.rig?.pupilL)a.fig.rig.pupilL.visible=true;
      if(a.fig?.rig?.pupilR)a.fig.rig.pupilR.visible=true;
      if(a.standIn){this.scene.remove(a.group);a.standIn=false;a.fig=null;a.group=this.ownGroup}
      a.death=a.ghost=null;
      a.group.visible=true;
    }
  }
  const prev=this.state;const prevBets=new Map(prev?prev.seats.map(s=>[s.id,s.bet]):[]);this.state=raw;const seats=raw.seats||[],meIdx=seats.findIndex(s=>s.id===raw.you),n=seats.length,L=layoutSeats(max(n,1));const ids=new Set(seats.map(s=>s.id));for(const [id,a] of [...this.actors])if(!ids.has(id)){if(!a.isMe)this.scene.remove(a.group);if(a.cardMesh)this.scene.remove(a.cardMesh);this.actors.delete(id)}const sc=n<=4?.94:n>=7?.76:.89;
  seats.forEach((seat,i)=>{let a=this.actors.get(seat.id);const k=meIdx>=0?(i-meIdx+n)%n:i,raw=L[k]||L[0],pos=i===meIdx?raw:this.seatPosition(raw.phi,sc);if(a&&!a.isMe&&a.look!==(((seat.look|0)%8+8)%8)){this.scene.remove(a.group);this.actors.delete(seat.id);a=null}if(!a){a=this.buildActor(seat,i===meIdx,pos);this.actors.set(seat.id,a)}a.seat=seat;a.index=i;a.isMe=i===meIdx;a.scale=sc;a.home.x=pos.x;a.home.z=pos.z;a.homePhi=pos.phi;a.yaw=faceTableYaw(pos.x,pos.z);a.topH=[2.72,2.95,2.68,2.72,2.74,2.72,2.72,2.72][a.model]||2.7;if(!a.isMe){a.group.position.set(pos.x,0,pos.z);a.group.scale.setScalar(sc);if(a.first===undefined)a.first=false;}else{a.topH=1.35}
  });const meSeat=seats.find(s=>s.id===raw.you);this.ownGroup.visible=!!meSeat&&!meSeat.out;this.dealer.group.visible=n%2===1&&n<7&&raw.game!=='dice'&&raw.game!=='forehead';
  const active=raw.phase==='play'||raw.phase==='reveal';if(active&&raw.turn!=null&&raw.turn>=0&&raw.turn!==this.prevTurn){this.turnEpoch=this.clock;this.lastReaction=[];this.gazeLog=[];for(const a of this.actors.values()){if(a.isMe)continue;a.gazeMode='turn';a.nextGaze=this.clock+2+this._rand()*4;a.reactAt=this.clock+a.delay;a.reactLogged=false;}}this.prevTurn=active?raw.turn:null;
  if(prev&&prev.phase===raw.phase&&prev.handNo===raw.handNo){for(const seat of seats){const a=this.actors.get(seat.id);if(!a||a.isMe)continue;const old=prevBets.get(seat.id)||0;if((seat.bet||0)>old){a.betAnim={from:old,to:seat.bet,start:this.clock,delay:Math.min(.18,(a.index*.035))};this.layoutChips();}}}
  if(raw.game==='dice'){const shown=seats.some(s=>s.revealed);if(shown&&!this.diceShown){this.diceShown=true;for(const a of this.actors.values()){if(!a.isMe)this.triggerFx(a,'reveal',1.48,{delay:a.index*.085,noRestart:true});}}else if(!shown)this.diceShown=false;}else this.diceShown=false;if(raw.game!=='forehead'){for(const a of this.actors.values())if(a.cardMesh)a.cardMesh.visible=false;}if(typeof document!=='undefined'){document.body.classList.toggle('forehead-on',raw.game==='forehead');document.body.classList.toggle('dice-on',raw.game==='dice');}this.chipsUntil=this.clock+1.5;this.layoutChips();this.fitFov();}
 onFx(type,data){if(this.opts.onFx)try{this.opts.onFx(type,data)}catch(e){console.error(e)}}
 triggerFx(a,type,dur=.7,data={}){if(!a||a.isMe&&type!=='win')return;const t0=this.clock+(data.delay||0),cur=a.fx[type];if(cur&&t0<cur.t0+cur.dur&&data.noRestart)return;a.fx[type]={type,t0,dur,data};this.fxLog.push({type,seat:a.seatId,at:+this.clock.toFixed(2)});if(type==='win'&&this.opts.onFx){}}
 playEvents(events){if(!Array.isArray(events)||!this.state)return;const st=this.state;let dealN=0;for(const e of events){if(!e||typeof e!=='object')continue;if(Number.isInteger(e.id)){if(e.id<=this.lastEventId)continue;this.lastEventId=e.id}const a=this.actors.get(e.seat);switch(e.type){
   case 'deal': if(st.game==='forehead'){if(a&&!a.isMe)this.triggerFx(a,'pat',.62,{delay:dealN*.105,noRestart:true});}else if(a&&!a.isMe){this.triggerFx(a,'dealRecv',.43,{delay:dealN*.105,noRestart:true})}else if(e.seat===st.you){this.ownDealAt=this.clock+dealN*.105}this.dealer.dealAt=this.clock+dealN*.105;dealN++;this.onFx('deal',e);break;
   case 'bet': if(a){if(!a.isMe)this.triggerFx(a,'bet',.46,{kind:e.kind,noRestart:true});this.ownBetAt=this.clock}if(e.kind!=='check')this.onFx('chips',e);break;
   case 'fold': if(a&&!a.isMe)this.triggerFx(a,'fold',.56,{noRestart:true});break;
  case 'shake': if(a&&!a.isMe)this.triggerFx(a,'shake',.95,{noRestart:true});break;
   case 'reveal': if(a&&!a.isMe)this.triggerFx(a,'reveal',st.game==='dice'?1.48:.6,{delay:st.game==='dice'?a.index*.085:0,noRestart:true});break;
   case 'win': if(a){if(a.isMe){this.ownWinAt=this.clock}else this.triggerFx(a,'win',1.58,{amount:e.amount||0,noRestart:true});}this.onFx('win',e);break;
   case 'say': this.onFx('say',e); break;
   case 'eliminate': this.beginElimination(e.seat); this.onFx('eliminate',e); break;
   default: break;}}
 }
 // Chips live on the felt in front of each seat. The bankroll sits just inside the felt edge; placed bets move further toward the pot.
 // Seats are outside the rail with BODY_RADIUS*scale clearance, so these origins are well in front of the body (never inside sleeves/chest).
 bankrollOrigin(a){const rx=3.78,rz=2.22,phi=a.isMe?0:a.homePhi;return [sin(phi)*rx*.68,TABLE_Y+.064+.028,-.12+cos(phi)*rz*.66]}
 betOrigin(a){const rx=3.78,rz=2.22,phi=a.isMe?0:a.homePhi;return [sin(phi)*rx*.38,TABLE_Y+.064+.028,-.12+cos(phi)*rz*.40]}
 layoutChips(){if(!this.chips)return;for(const v of this.chipVals)this.chips[v].used=0;const st=this.state;if(!st)return;const put=(v,x,z,y,rot)=>{const b=this.chips[v];if(!b||b.used>=380)return;this._chipObj.position.set(x,y,z);this._chipObj.rotation.set(0,rot,0);this._chipObj.updateMatrix();b.mesh.setMatrixAt(b.used++,this._chipObj.matrix)};
  const arrange=(amount,origin,maxStacks=4,lvlH=.052,jitter=0)=>{const chips=this.chipsFor(amount);if(!chips.length)return;const stacks=min(maxStacks,Math.ceil(chips.length/5)),per=Math.ceil(chips.length/stacks);for(let i=0;i<chips.length;i++){const sk=floor(i/per),lv=i%per,row=floor(sk/4),col=sk%4,cols=min(stacks,4);const ox=(col-(cols-1)/2)*.235+.028*sin(row*2.1+sk*1.3+origin[0]),oz=row*.245-.06*row+.022*cos(sk*1.7);put(chips[i],origin[0]+ox,origin[2]+oz,origin[1]+min(lv,16)*lvlH,sk*.57+jitter)}};
  // every player's own bankroll in front of their seat
  for(const a of this.actors.values()){const s=a.seat;if(!s)continue;const ori=this.bankrollOrigin(a);const jitter=.12*sin(a.seatId*3.9);arrange(s.chips||0,ori,4,.052,jitter);if(a.betAnim&&this.clock<a.betAnim.start+.48){const u=clamp((this.clock-a.betAnim.start)/.48),e=ease.inOut(u);const from=ori,to=this.betOrigin(a),t0=a.betAnim.start;const mx=lerp(from[0],to[0],e)-sin(u*PI)*.5*Math.sign(a.home.x||.01)*.22,my=lerp(from[1],to[1],e)+.045*sin(u*PI),mz=lerp(from[2],to[2],e);arrange(a.betAnim.to,[mx,my,mz],2,.056,u);}else if((s.bet||0)>0){arrange(s.bet,this.betOrigin(a),3,.055,.19)}}
  if((st.pot||0)>0&&st.phase!=='result'){arrange(st.pot,[0.04,-.12+.55,TABLE_Y+.064+.028],4,.058,.33)}
  for(const v of this.chipVals){const b=this.chips[v];b.mesh.count=b.used;b.mesh.instanceMatrix.needsUpdate=true}
 }
 chipsFor(amount,cap=60){const out=[];let left=max(0,Math.round(amount||0));for(const val of this.chipVals){let n=floor(left/val);left-=n*val;n=min(n,cap-out.length);for(let k=0;k<n;k++)out.push(val);}if(!out.length&&amount>0)out.push(1);return out}
 projectPoint(x,y,z){const v=new THREE.Vector3(x,y,z).project(this.camera);return{x:(v.x+1)/2*this.W,y:(1-v.y)/2*this.H}}
 projectSeat(id){const a=this.actors.get(id);if(!a)return null;if(a.isMe){const p=this.projectPoint(-.55,1.18,2.5);return{x:p.x,y:p.y,z:0,on:true}}const g=a.group,p=g.position,v=new THREE.Vector3(p.x,p.y+a.topH*a.scale,p.z).project(this.camera);return{x:(v.x+1)/2*this.W,y:(1-v.y)/2*this.H,z:v.z,on:v.z<1&&v.z>-1}}
 projectBet(id){const a=this.actors.get(id);if(!a)return null;const [x,y,z]=this.betOrigin(a);return this.projectPoint(x,y+.07,z)}
 info(){const r=this.renderer.info;return{calls:r.render.calls,tris:r.render.triangles,geos:r.memory.geometries,textures:r.memory.textures,actors:this.actors.size,time:this.clock,fov:this.fov}}
 start(){if(this.running)return;this.running=true;let last=performance.now();this._loop=now=>{if(!this.running)return;const dt=min(.05,max(.001,(now-last)/1000));last=now;if(!this.opts.active || this.opts.active()){this.update(dt);this.render()}if(this.onFrame)this.onFrame(dt,this.clock)};this.renderer.setAnimationLoop(this._loop)}
 stop(){this.running=false;this.renderer.setAnimationLoop(null)}
 step(dt){this.update(dt);this.render()}
 enterCloseup(seatId){const a=this.actors.get(seatId);if(!a||a.isMe)return;this.cinematic=true;const tx=a.home.x,tz=a.home.z;const side=tx>0?-.72:tx<0?.72:0;this.camera.position.set(tx*.22+side,3.42,5.55);this.camTarget=new THREE.Vector3(tx*.55-side*.25,1.78,tz*.45+.15);this.camera.lookAt(this.camTarget);this.camera.fov=33;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);}
 render(){this.renderer.render(this.scene,this.camera)}


 pickGaze(a,t){const st=this.state;if(!st)return {mode:'community'};if(a.gazeMode==='turn'){return {mode:'turn',tx:(this.actors.get(st.turn)||a).home.x,tz:(this.actors.get(st.turn)||a).home.z,ly:-.035};}if(a.gazeMode==='own')return {mode:'own',tx:a.home.x*.68,tz:a.home.z*.68,ly:-.30};return {mode:'community',tx:0,tz:-.12,ly:-.16};}
 tickGaze(a,dt,t){if(a.isMe)return;const st=this.state;if(st.phase==='play'&&st.turn!=null&&st.turn>=0){if(t>=a.nextGaze){const r=this._rand();a.gazeMode=r<.58?'turn':r<.84?'community':'own';a.nextGaze=t+2+this._rand()*4;}const g=this.pickGaze(a,t);const want=wrap(Math.atan2(g.tx-a.home.x,g.tz-a.home.z)-a.yaw),body=clamp(want*.3,-.3,.3),head=clamp(want-body,-.35,.35),eye=clamp(sin(clamp(want-body-head,-1.2,1.2)),-.9,.9),k=1-exp(-dt*a.turnSpeed);a.gEye+=(eye-a.gEye)*k;if(t>=a.reactAt){a.gBody+=(body-a.gBody)*k;a.gHead+=(head-a.gHead)*k;}a.gLookY+=((g.ly||0)-a.gLookY)*k;a.gPitch+=(((g.mode==='own'?.07:g.mode==='community'?.035:.012))-a.gPitch)*k;if(t>=a.reactAt&&!a.reactLogged&&abs(a.gHead)>.012){a.reactLogged=true;this.lastReaction&&this.lastReaction.push({seat:a.seatId,at:+(t-this.turnEpoch).toFixed(3)});}}
  else {a.gBody+=(0-a.gBody)*(1-exp(-dt*a.turnSpeed));a.gHead+=(sin(t*.35+a.phase2)*.055-a.gHead)*(1-exp(-dt*a.turnSpeed));a.gEye+=(sin(t*.45+a.phase)*.2-a.gEye)*(1-exp(-dt*a.turnSpeed));}
 }
  cardTexture(code){const cv=document.createElement('canvas');cv.width=360;cv.height=504;const g=cv.getContext('2d');const w=cv.width,h=cv.height;g.clearRect(0,0,w,h);const rr=(x,y,ww,hh,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+ww,y,x+ww,y+hh,r);g.arcTo(x+ww,y+hh,x,y+hh,r);g.arcTo(x,y+hh,x,y,r);g.arcTo(x,y,x+ww,y,r);g.closePath()};g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=18;g.shadowOffsetY=9;rr(8,8,w-16,h-16,28);g.fillStyle='#fbf3dd';g.fill();g.restore();rr(8,8,w-16,h-16,28);g.strokeStyle='#c7a45c';g.lineWidth=7;g.stroke();const rank=code[0]==='T'?'10':code[0],suit=code[1],red=suit==='h'||suit==='d',sym={s:'♠',h:'♥',d:'♦',c:'♣'}[suit]||'?',col=red?'#a6293c':'#172a25';g.fillStyle=col;g.textBaseline='top';g.textAlign='left';g.font='700 103px Georgia,serif';g.fillText(rank,36,24);g.font='78px Georgia,serif';g.fillText(sym,48,124);g.textAlign='center';g.textBaseline='middle';g.font='218px Georgia,serif';g.fillText(sym,w/2,h*.59);g.font='700 66px Georgia,serif';g.save();g.translate(w-38,h-28);g.rotate(Math.PI);g.textAlign='left';g.textBaseline='top';g.font='60px Georgia,serif';g.fillText(sym,0,-64);g.restore();const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return tx;}
  tickForeheadCard(a,pose,t){const st=this.state;if(!st||st.game!=='forehead'||a.isMe){if(a.cardMesh)a.cardMesh.visible=false;return;}const s=a.seat||{},code=!s.folded&&(s.hidden||0)===0&&Array.isArray(s.cards)?String(s.cards[0]||''):'';if(!code){if(a.cardMesh)a.cardMesh.visible=false;return;}if(!a.cardMesh){const mat=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.01,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});a.cardMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);a.cardMesh.frustumCulled=false;a.cardMesh.renderOrder=30;this.scene.add(a.cardMesh);}if(a.cardCode!==code){a.cardCode=code;if(a.cardMesh.material.map)a.cardMesh.material.map.dispose();a.cardMesh.material.map=this.cardTexture(code);a.cardMesh.material.needsUpdate=true;}const sc=a.scale||.9,ang=a.group.rotation.y,rad=(this.W<this.H?3.68:3.18)*sc,zz=.24*sc;const bob=.035*sin(t*2.1+a.phase);const pos=new THREE.Vector3(a.home.x+sin(ang)*(zz+.08*sc),rad+bob,a.home.z+cos(ang)*(zz+.08*sc));const cam=this.camera,W=this.W,H=this.H,desired=W<H?Math.min(42,W/(st.seats.length+2)*.82):H<500?44:58;let depth=pos.clone().sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3()));let worldW=desired*2*depth*Math.tan(cam.fov*PI/360)/H;const mesh=a.cardMesh;mesh.visible=true;mesh.position.copy(pos);mesh.quaternion.copy(cam.quaternion);mesh.rotateZ(sin(t*1.8+a.phase2)*.045);mesh.scale.set(worldW,worldW*1.4,1);}
 tickActor(a,dt,t){if(a.isMe)return;const F=a.fx,st=this.state,seat=a.seat||{};for(const k in F){const ex=F[k];if(t>ex.t0+ex.dur+.06)delete F[k];}this.tickGaze(a,dt,t);
  const ph=a.phase,ph2=a.phase2,breath=sin(t*1.18+ph),sway=sin(t*.54+ph2);let sy=1+breath*.011,sx=1-breath*.005,sz=sx,py=abs(sin(t*.82+ph))*.006,rz=0,ry=a.yaw*.77+a.gBody;
  const pose={open:0,lookX:a.gEye||0,lookY:(a.gLookY||0)+sin(t*.37+ph2)*.025,headPitch:(a.gPitch||0),headRoll:sin(t*.47+ph2)*.012,headYaw:(a.gHead||0),armL:{x:.02*breath,y:0,z:.035},armR:{x:-.018*breath,y:0,z:.035},blink:((t+a.phase*1.13)%a.blinkPeriod)<.105,cross:0};
  // 全神贯注看牌桌：肩膀轻起伏，头盖保持合拢
  if(seat.folded){sy*=.962;py-=.015;pose.headPitch+=.105;pose.lookY-=.18;pose.armL.x+=.11;pose.armR.x+=.11;pose.headRoll+=.03;pose.blink=true;}
  if(F.dealRecv&&t>=F.dealRecv.t0){const el=t-F.dealRecv.t0,u=clamp(el/F.dealRecv.dur),ges=sin(u*PI);pose.armR.x+=-.82*ges;pose.armR.z+=.17*ges;pose.armR.y+=-.12*ges;pose.headPitch+=.045*ges;sy-=.014*ges;sx+=.01*ges;pose.lookY-=.07*ges;}
  if(F.bet&&t>=F.bet.t0){const el=t-F.bet.t0,u=clamp(el/F.bet.dur),ges=sin(u*PI);pose.armR.x+=-.62*ges;pose.armR.z+=.24*ges;pose.armR.y+=.08*ges;pose.headPitch+=.025*ges;py+=.012*ges;}
  if(F.reveal&&t>=F.reveal.t0){const el=t-F.reveal.t0,u=clamp(el/F.reveal.dur),ges=sin(u*PI);pose.armR.x+=-1.05*ges;pose.armR.z+=.55*ges;pose.headPitch+=-.035*ges;pose.headRoll+=.045*ges;sy+=.018*ges;}
  if(F.fold&&t>=F.fold.t0){const el=t-F.fold.t0,u=clamp(el/F.fold.dur),ges=sin(u*PI);sy-=.085*ges;py-=.03*ges;sx+=.035*ges;pose.headPitch+=.17*ges;pose.armL.x+=.18*ges;pose.armR.x+=.18*ges;pose.lookY-=.22*ges;pose.blink=u<.34||u>.58;}
  // 掀盖只给真正的赢家：筹码入账时开盖、笑一下、按回
  if(F.win&&t>=F.win.t0){const el=t-F.win.t0,d=F.win.dur;let op=pop(el-.07,.30,1.3)*1.32;if(el>.76){const down=ease.inOut(clamp((el-.76)/.45));op*=1-down;if(el>1.19)op+=.06*sin(clamp((el-1.19)/.34)*PI)}pose.open=max(pose.open,op);const cheer=sin(clamp(el/1.1)*PI);pose.armL.x+=-1.05*cheer;pose.armL.z+=-.72*cheer;pose.armR.x+=-1.05*cheer;pose.armR.z+=.72*cheer;py+=.07*sin(clamp(el/.65)*PI);pose.headPitch+=-.035*cheer;pose.headRoll+=.05*sin(el*23)*clamp(el/.15)*(1-clamp((el-1.05)/.5));pose.lookY=-.12*cheer;sy+=.018*sin(el*19)*clamp(1-el/1.2);}

  if(st&&st.game==='holdem'&&seat.allin&&seat.inHand!==false){ if(!a.allinAct){a.allinAct=true;this.triggerFx(a,'allin',2.5,{noRestart:true});}}else if(a.allinAct&&!seat.allin)a.allinAct=false;
  if(F.allin&&t>=F.allin.t0){const el=t-F.allin.t0,_s=x=>clamp(x,0,1),push=_s(el/.16)*(1-_s((el-.82)/.38)),relax=_s((el-1.05)/.35)*(1-_s((el-2.15)/.42));pose.armR.x+=(-.78*push-.36*relax);pose.armR.z+=(.28*push+.42*relax);pose.armL.x+=(-.78*push-.36*relax);pose.armL.z+=(-.28*push-.42*relax);pose.headPitch+=.15*push-.055*relax;py-=.025*push;sy-=.026*push;sx+=.018*push;rz+=.055*push-.035*relax;const fg=max(0,sin(clamp((el-1.62)/.42)*PI)),tw=fg*sin(el*42);pose.armR.y+=.045*tw;pose.headRoll+=.018*tw;}
  if(st&&st.game==='holdem'&&seat.allin&&seat.inHand!==false){const tw=sin(t*2.35+ph);if(tw>.82){const g=(tw-.82)/.18;pose.armR.y+=.055*g*sin(t*31);pose.headRoll+=.015*g*sin(t*25);}}
  if(F.shake&&t>=F.shake.t0){const el=t-F.shake.t0,u=clamp(el/F.shake.dur),env=sin(u*PI),osc=sin(el*24+ph);pose.armL.x+=-1.0*env;pose.armL.z+=-.52*env;pose.armR.x+=-1.0*env;pose.armR.z+=.52*env;pose.headRoll+=.075*env*osc;pose.headYaw+=.07*env*sin(el*19+ph2);pose.headPitch+=-.025*env;pose.lookY-=.09*env;rz+=.025*env*osc;sy-=.024*env*abs(cos(el*24+ph));}
  if(F.pat&&t>=F.pat.t0){const el=t-F.pat.t0,u=clamp(el/F.pat.dur),ges=sin(u*PI);pose.headPitch+=.07*ges;pose.armR.x+=-.48*ges;pose.armR.z+=.34*ges;pose.lookY+=.04*ges;py+=.018*ges;}
  if(st&&st.game==='dice'&&F.reveal&&t>=F.reveal.t0){const el=t-F.reveal.t0;let op=pop(el-.09,.25,1.08)*1.22;op*=1-ease.inOut(clamp((el-1.02)/.36));pose.open=max(pose.open,op);const joy=sin(clamp(el/1.15)*PI);pose.armL.z+=-.34*joy;pose.armR.z+=.34*joy;pose.headPitch+=-.03*op;}
  // 西式赌场专属小动作
  const EM=this.emote&&this.emote.seatId===a.seatId?this.emote:null;if(EM&&t>=EM.t0){const el=t-EM.t0,d=EM.dur;const env=x=>ease.out(clamp(x/.46))*(1-ease.inOut(clamp((x-(d-.5))/.46)));const lift=env(el);if(a.model===0){const sip=sin(clamp((el-.65)/.75)*PI);pose.armR.x+=(-.88-.08*sip)*lift;pose.armR.z+=(-.93+.05*sip)*lift;pose.armR.y+=.38*lift;pose.headPitch+=(-.07+.045*sip)*lift;pose.headRoll+=.055*lift;pose.lookY+=-.08*lift;pose.blink=sip>.25&&sip<.9;if(a.glass)a.glass.rotation.z=(-.08+.34*sip)*lift;}else if(a.model===1){const reach=ease.out(clamp(el/.38))*(1-ease.inOut(clamp((el-(d-.4))/.38)));pose.armR.x+=(-1.38+.05*sin(el*5))*reach;pose.armR.z+=(.67+.04*sin(el*5))*reach;pose.armR.y+=.24*reach;pose.headPitch+=.075*reach+.05*sin(clamp((el-.36)/.5)*PI)*reach;pose.headRoll+=.03*sin((el-.36)*4)*reach;pose.lookY+=-.05*reach;pose.blink=el>.48&&el<.68;}else if(a.model===2){const stroke=sin(el*8.5);pose.armR.x+=(-1.34+.05*stroke)*lift;pose.armR.z+=(-.84+.075*stroke)*lift;pose.armR.y+=.08*stroke*lift;pose.headPitch+=.045*lift+.035*stroke*lift;pose.headRoll+=.055*lift+.04*stroke*lift;pose.lookY+=-.13*lift;pose.blink=el>.45&&el<.72;}else if(a.model===3){const croon=sin(clamp((el-.45)/(d-.85))*PI);pose.armR.x+=(-.95-.045*croon)*lift;pose.armR.z+=(-.94)*lift;pose.armR.y+=.34*lift;pose.armL.x+=-.22*lift;pose.armL.z+=-.34*lift;pose.headPitch+=-.065*lift+.035*croon*lift;pose.headRoll+=.07*sin(el*2.7)*lift;pose.lookY+=-.06*lift;pose.blink=el>1.05&&el<1.62;rz+=.035*sin(el*2.4)*lift;if(a.mic)a.mic.rotation.z=.12*sin(el*3.1)*lift;}else if(a.model===4){const roll=el*10.5*lift;pose.armR.x+=-.58*lift;pose.armR.z+=-.45*lift;pose.armR.y+=.22+.06*sin(el*4)*lift;pose.armL.x+=-.24*lift;pose.headPitch+=.045*lift+.025*sin(el*3)*lift;pose.headRoll+=-.045*lift;pose.lookY+=-.16*lift;pose.lookX+=.09*lift;pose.blink=el>d*.35&&el<d*.35+.13;if(a.chipProp){a.chipProp.rotation.y=roll;a.chipProp.rotation.x=.55+.15*sin(el*5)*lift;}}else if(a.model===5){const blow=ease.out(clamp((el-d*.48)/(d*.32)));pose.armL.x+=(-1.0+.2*blow)*lift;pose.armL.z+=(.93-.74*blow)*lift;pose.armL.y+=(-.34+.1*blow)*lift;pose.headPitch+=.035*lift;pose.headRoll+=-.055*lift;pose.lookX+=(a.gEye||0)-.08*lift;pose.blink=el>d*.26&&el<d*.54;rz+=-.026*sin(el*4)*lift;if(a.glass)a.glass.rotation.z=.07*sin(el*7)*lift;}else if(a.model===6){const push=sin(el*10)*lift;pose.armR.x+=(-1.08+.025*push)*lift;pose.armR.z+=(.39+.05*push)*lift;pose.armR.y+=.16*lift;pose.headPitch+=.052*lift+.018*push;pose.headRoll+=-.05*lift;pose.lookY-=.04*lift;pose.blink=el>.55&&el<.86;}else if(a.model===7){const tug=sin(el*7);pose.armR.x+=-.48*lift;pose.armR.z+=(-.62+.035*tug)*lift;pose.armR.y+=.1*tug*lift;pose.armL.x+=-.48*lift;pose.armL.z+=(.62+.035*tug)*lift;pose.armL.y-=.1*tug*lift;pose.headPitch+=.055*lift+.025*tug*lift;pose.headRoll+=.035*lift;pose.lookY+=.07*lift;pose.blink=el>d*.42&&el<d*.42+.15;}}
  const liftY=min(py,.048);a.group.position.set(a.home.x,liftY,a.home.z);a.group.rotation.set(0,ry,rz);a.group.scale.set(sx*a.scale,sy*a.scale,sz*a.scale);setPose(a.fig,pose);this.tickForeheadCard(a,pose,t);a.poseOpen=pose.open;a.liftY=liftY;
 }
 tickDealer(dt,t){const d=this.dealer,f=d.fig,st=this.state;if(!d.group.visible)return;const breath=sin(t*1.02+d.phase);let tx=0,tz=4,ly=-.08;const ta=st&&(st.phase==='play'||st.phase==='reveal')?this.actors.get(st.turn):null;if(ta){tx=ta.isMe?0:ta.home.x;tz=ta.isMe?2.6:ta.home.z;ly=ta.isMe?-.08:-.05;}else{tx=sin(t*.3)*1.8;tz=2.3}const want=wrap(Math.atan2(tx-d.x,tz-d.z)-d.yaw),gHead=clamp(want*.72,-.36,.36),gEye=clamp(sin(clamp(want-gHead,-1.2,1.2)),-.9,.9),k=1-exp(-dt*4.8);d.lookX+=(gEye-d.lookX)*k;d.headYaw=(d.headYaw||0)+((gHead-(d.headYaw||0))*k);d.lookY+=((ly-d.lookY)*k);
  const pose={open:0,lookX:d.lookX,lookY:d.lookY,headPitch:.025+sin(t*.6)*.018,headRoll:sin(t*.37)*.015,headYaw:d.headYaw,armL:{x:.03*breath,y:0,z:.045},armR:{x:-.025*breath,y:0,z:.04},blink:((t+d.phase*1.7)%4.4)<.11};let lean=0;
  // 发牌：象牙袖口的手朝桌面伸出，按发牌节奏一压一送；收牌时低头看牌
  if(d.dealAt!=null){const el=t-d.dealAt;if(el>=0&&el<.52){const u=clamp(el/.52),ges=sin(u*PI);pose.armR.x+=-1.05*ges;pose.armR.z+=-.28*ges;pose.armR.y+=.24*ges;pose.headPitch+=.065*ges;lean=sin(u*PI);}}
  d.group.position.set(0,.012*breath+ .018*lean,-3.74);d.group.rotation.set(0,sin(t*.28)*.018,0);d.group.scale.set(1.0*(1-.008*breath),1.0*(1+.012*breath),1.0);setPose(f,pose);
 }
 startEmote(a){if(!a||a.isMe||this.emote)return false;const dur=[2.15,1.85,2.05,2.18,1.92,2.16,1.88,2.02][a.model]||1.9;this.emote={seatId:a.seatId,look:a.model,t0:this.clock,dur};this.emoteLog.push({phase:'start',seat:a.seatId,model:a.model,at:+this.clock.toFixed(2)});return true}
 endEmote(reason='done'){if(!this.emote)return;this.emoteLog.push({phase:'end',seat:this.emote.seatId,look:this.emote.look,at:+this.clock.toFixed(2),reason});this.emote=null;this.emoteNextAt=this.clock+this._gap()}
 tickEmotes(t,dt){const st=this.state;const waiting=!!(st&&st.phase==='play'&&st.turn!=null&&st.turn>=0&&st.turn!==st.you);if(!waiting){if(this.emote)this.endEmote('not-waiting');this.wasWaiting=false;this.emoteNextAt=Math.max(this.emoteNextAt??0,t+8);return}if(!this.wasWaiting){this.wasWaiting=true;this.emoteNextAt=t+this._gap()}if(this.emote){const a=this.actors.get(this.emote.seatId);if(!a||!a.seat||a.seat.folded||a.seat.inHand===false||t>=this.emote.t0+this.emote.dur){this.endEmote(a&&t>=this.emote.t0+this.emote.dur?'done':'busy')}return}if(t<this.emoteNextAt)return;const cands=[...this.actors.values()].filter(a=>!a.isMe&&a.seat&&a.seatId!==st.turn&&a.seat.inHand!==false&&!a.seat.folded&&!a.seat.allin&&!Object.keys(a.fx).length);if(!cands.length){this.emoteNextAt=t+.8;return}let pool=cands;if(this.emoteLog.length){const last=this.emoteLog.filter(e=>e.phase==='start').at(-1);const o=pool.filter(a=>a.seatId!==last.seat);if(o.length)pool=o}this.startEmote(pool[floor(this._rand()*pool.length)%pool.length])}
 update(dt){dt=clamp(dt||0,0,.08);this.clock+=dt;this.frameNo++;const t=this.clock,st=this.state;this.tickEmotes(t,dt);for(const a of this.actors.values()){if(a.death)this.tickEliminationActor(a,dt,t);else if(!a.isMe)this.tickActor(a,dt,t)}this.tickGhosts(t);this.tickDealer(dt,t);if(this.clock<this.chipsUntil)this.layoutChips();if(this.ownGroup.visible){let oy=0,oz=0,orx=0;if(st){const me=st.seats.find(s=>s.id===st.you);if(me&&me.folded){oy=-.08}if(this.ownDealAt!=null){const el=t-this.ownDealAt;if(el>=0&&el<.36){const g=sin(clamp(el/.36)*PI);oy+=.018*g;oz-=.025*g;}}if(this.ownBetAt!=null){const el=t-this.ownBetAt;if(el>=0&&el<.44){const g=sin(clamp(el/.44)*PI);oz-=.11*g;oy-=.018*g;}}if(this.ownWinAt!=null){const el=t-this.ownWinAt;if(el>=0&&el<1.45){const g=sin(clamp(el/1.3)*PI);oy+=.15*g;oz+=.035*g;orx=-.12*g;}}}this.ownGroup.position.set(0,oy,oz);this.ownGroup.rotation.x=orx;}
  if(this.bokeh){for(const b of this.bokeh){b.y+=.004*sin(b.ph+t*.3);b.sp.position.y=b.y+.02*sin(t*.8+b.ph);b.sp.material.opacity=.12+.1*abs(sin(t*.45+b.ph));}}
  if(this.dust){this.dust.rotation.y=t*.018;this.dust.position.y=.035*sin(t*.3);}
 }
 auditMetrics(){const st=this.state,table=!!(st&&st.phase!=='lobby');let maxOpen=0,maxY=-99,maxYawDeg=0;const openSeats=[],actors=[];for(const x of this.actors.values()){if(x.isMe)continue;const open=x.poseOpen||0;if(open>.04){maxOpen++;openSeats.push(x.seatId)}const yy=x.group.position.y||0;if(yy>maxY)maxY=yy;let yawDeg=0;if(table&&x.home){const want=Math.atan2(-x.home.x,-x.home.z);yawDeg=Math.abs(Math.atan2(Math.sin(x.group.rotation.y-want),Math.cos(x.group.rotation.y-want)))*180/Math.PI;if(yawDeg>maxYawDeg)maxYawDeg=yawDeg}actors.push({seat:x.seatId,look:x.look,open:+open.toFixed(3),y:+yy.toFixed(4),yawDeg:+yawDeg.toFixed(2),outfit:x.fig&&x.fig.outfit||null,material:x.fig&&x.fig.body&&x.fig.body.material&&x.fig.body.material.type})}return{frame:this.frameNo,phase:st&&st.phase,game:st&&st.game,maxOpen,openSeats,maxY:+maxY.toFixed(4),maxYawDeg:+maxYawDeg.toFixed(2),actors};}
}
function pop(t,d,back=1.2){const u=clamp(t/d);if(u<=0)return 0;if(u<.62)return(1+.22*back)*ease.out(u/.62);if(u<.82)return lerp(1+.22*back,1-.07*back,ease.inOut((u-.62)/.2));return lerp(1-.07*back,1,ease.inOut((u-.82)/.18))}


// ── 出局庆典：香槟塞头盖、XX 眼、后仰滑落、吧台幽灵 ─────────────────────────
ClubScene.prototype.makeGhost=function(){
 const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0xe5f7ff,emissive:0x8fd9ff,emissiveIntensity:.65,roughness:.3,transparent:true,opacity:.56,depthWrite:false});
 const head=new THREE.Mesh(new THREE.SphereGeometry(.36,20,14),mat);head.scale.set(1,1.04,.95);head.position.y=.45;g.add(head);
 const belly=new THREE.Mesh(new THREE.SphereGeometry(.56,20,14),mat);belly.scale.set(.92,1.1,.72);belly.position.y=-.02;g.add(belly);
 const tail=new THREE.Mesh(new THREE.ConeGeometry(.48,1.25,18,1,true),mat);tail.position.y=-.55;g.add(tail);
 const eyeMat=new THREE.MeshBasicMaterial({color:0x253544,transparent:true,opacity:.58});for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),eyeMat);e.scale.set(.75,1.15,.45);e.position.set(s*.135,.48,.322);g.add(e);}
 g.visible=false;return g;
}
ClubScene.prototype.beginElimination=function(seatId){
 const a=this.actors.get(seatId);if(!a||a.ghost)return;if(a.cardMesh)a.cardMesh.visible=false;const t0=this.clock;this.ghosts||=[];
 if(a.isMe){
   const standIn=makeCharacter(a.look,{outfit:'casino'});
   this.scene.add(standIn.group);
   a.fig=standIn;
   a.group=standIn.group;
   a.home.z=2.55;
   a.group.position.set(0,0,2.55);
   a.group.scale.setScalar(a.scale);
   a.yaw=0;
   a.standIn=true;
 }
 if(a.fig&&a.fig.rig.lid){
  const lid=a.fig.rig.lid;a.group.updateMatrixWorld(true);const cork=lid.clone(true),wp=new THREE.Vector3();lid.getWorldPosition(wp);
  cork.scale.multiplyScalar(a.scale);cork.position.copy(wp);cork.quaternion.copy(a.group.getWorldQuaternion(new THREE.Quaternion()));this.scene.add(cork);lid.visible=true;cork.visible=false;
  lid.rotation.set(0,0,0);
  if(a.fig.rig.pupilL)a.fig.rig.pupilL.visible=false;
  if(a.fig.rig.pupilR)a.fig.rig.pupilR.visible=false;
  const xg=new THREE.Group(),xm=std(0x241520,{roughness:.42});for(const s of [-1,1]){for(const r of [-.72,.72]){const bar=box(.34,.072,.04,xm,s*.345,1.93,1.06,0,0,r);xg.add(bar)}}a.group.add(xg);
  a.death={t0,cork,origin:wp.clone(),xEyes:xg};
 }else a.death={t0};
 const idx=this.ghosts.length,stools=BAR_SEATS.map(x=>[x,1.68,-7.95]),target=stools[idx%stools.length];
 const g=this.spareGhost||this.makeGhost();this.spareGhost=null;this.scene.add(g);const ghost={group:g,t0:t0+1.02,start:new THREE.Vector3(a.home.x,1.32,a.home.z),target:new THREE.Vector3(...target),phase:idx*1.37,idx};this.ghosts.push(ghost);a.ghost=ghost;
}
ClubScene.prototype.tickEliminationActor=function(a,dt,t){
 const d=a.death,el=t-d.t0;if(a.isMe&&!a.standIn)return;if(!a.group)return;
 const u=clamp(el/2.5);a.group.visible=el<1.62;
 if(el<.62){const shake=sin(el*62)*.022*(1-el/.62);a.group.position.set(a.home.x,0,a.home.z);a.group.rotation.set(0,0,shake);a.group.scale.setScalar(a.scale*(1+.055*sin(clamp(el/.16)*PI)))}
 else{const fall=ease.inOut(clamp((el-.62)/.48)),slide=ease.inOut(clamp((el-.72)/.78));a.group.rotation.set(-fall*1.34,a.yaw*fall,0);a.group.position.set(a.home.x+sin(a.yaw)*slide*1.28,fall*.08-slide*.68,a.home.z+cos(a.yaw)*slide*1.28);a.group.scale.setScalar(a.scale)}
 if(d.xEyes){d.xEyes.visible=el<.62;a.fig.rig.lid.visible=el<.62;}
 if(d.cork){const c=d.cork,tc=Math.max(0,el-.62),side=Math.sign(a.home.x||.1),o=d.origin;let y=o.y+6.4*tc-5.4*tc*tc;if(y<.14&&tc>1.12){const b=Math.abs(sin((tc-1.12)*9.2))*Math.exp(-(tc-1.12)*3.6);y=.14+.36*b}c.position.set(o.x+side*.52*tc,y,o.z+1.05*Math.min(tc,1.25));c.rotation.set(tc*9.2,tc*4.3+side*tc*3.1,tc*6.7);c.visible=el>=.62&&el<2.6}
}
ClubScene.prototype.tickGhosts=function(t){
 if(!this.ghosts)return;for(const h of this.ghosts){const el=t-h.t0;if(el<0){h.group.visible=false;continue}h.group.visible=true;const u=ease.inOut(clamp(el/1.15));h.group.position.set(lerp(h.start.x,h.target.x,u),lerp(h.start.y,h.target.y,u)+sin(u*PI)*1.15+sin(t*1.6+h.phase)*.075,h.start.z+(h.target.z-h.start.z)*u);h.group.scale.setScalar(.2+.39*u+.48*sin(u*PI));h.group.rotation.y=-.42+sin(t*.9+h.phase)*.17;h.group.rotation.z=sin(t*1.3+h.phase)*.055;}
}
ClubScene.prototype.syncEliminated=function(raw){
 if(!this.ghosts)this.ghosts=[];for(const seat of raw.seats||[]){const a=this.actors.get(seat.id);if(!seat.out||!a||a.ghost)continue;const idx=this.ghosts.length,stools=BAR_SEATS.map(x=>[x,1.68,-7.95]),g=this.makeGhost();this.scene.add(g);const ghost={group:g,t0:this.clock-10,start:new THREE.Vector3(),target:new THREE.Vector3(...stools[idx%stools.length]),phase:idx*1.37,idx};g.position.copy(ghost.target);g.scale.setScalar(1);g.visible=true;this.ghosts.push(ghost);a.ghost=ghost;a.death={t0:this.clock-10};if(!a.isMe){if(a.fig&&a.fig.rig.lid)a.fig.rig.lid.visible=false;a.group.visible=false}if(a.isMe)this.ownGroup.visible=false;}
}

// Portrait camera: widen the table view and pull back so every seat stays in frame in an upright phone.
{const originalFitFov=ClubScene.prototype.fitFov;ClubScene.prototype.fitFov=function(){const portrait=this.W<this.H&&this.W<600;if(!portrait){this.camera.position.copy(this.cam.pos);this.camera.lookAt(this.cam.at);return originalFitFov.call(this)}this.camera.position.set(0,6.9,14.8);this.camera.lookAt(0,1.0,-.4);return originalFitFov.call(this)}}
