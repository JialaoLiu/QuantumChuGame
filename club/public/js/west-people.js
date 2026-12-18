// 西式赌场人物：三位原创主角（晚礼服女士 / 德州牛仔 / 退休绅士）+ 荷官。保持圆头圆脑低多边形与可掀头盖。
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, geometryFromFaces } from './sculpt.js';
const P_LID=[0,1.50,-.43], TAU=Math.PI*2, {sin,cos}=Math;
export const LOOKS=[
 {name:'EVELYN',cn:'伊芙琳',en:'EVELYN',role:'THE DEBUTANTE · 晚礼服名媛',move:'端杯轻抿香槟',blurb:'一袭酒红天鹅绒晚礼裙，象牙色长手套与金珠耳坠。她举杯时总先看你一眼。',tint:'#5a1c30',model:0},
 {name:'COLT',cn:'柯尔特',en:'COLT',role:'THE COWBOY · 德州牛仔',move:'抬手压帽檐',blurb:'从牧场直接走进高额厅。深棕宽檐帽、麂皮马甲与黄铜波洛领带从不服输。',tint:'#5c4128',model:1},
 {name:'REGINALD',cn:'雷金纳德',en:'REGINALD',role:'THE GENTLEMAN · 退休绅士',move:'抚须沉吟',blurb:'银发与修剪齐整的白胡须，墨绿丝绒吸烟衫、怀表链和一撮旧派傲慢。',tint:'#1d4438',model:2},
 {name:'MARGO',cn:'玛戈',en:'MARGO',role:'THE CHANTEUSE · 爵士名伶',move:'举麦低吟一曲',blurb:'午夜蓝丝绒长裙、香槟金卷发与复古银麦。她一开嗓，整座沙龙都安静下来。',tint:'#1c2e57',model:3},
 {name:'JACK',cn:'杰克',en:'JACK',role:'THE PROFESSIONAL · 职业牌手',move:'指尖旋一枚泥码',blurb:'酒红晚宴西装、乌黑背头与修整的山羊胡。他读人总比读牌快半步。',tint:'#6e1d31',model:4},
 {name:'MIRA',cn:'米拉',en:'MIRA',role:'THE HEIRESS · 豪门千金',move:'隔空飞吻致意',blurb:'翡翠绿丝绒晚裙、蜜金长发与一顶钻石冠冕。筹码在她眼里只是小费。',tint:'#0f614e',model:5},
 {name:'DEAN',cn:'迪恩',en:'DEAN',role:'THE RACER · 赛车手',move:'推起风镜致意',blurb:'刚下领奖台就赶来摸牌。酒红皮夹克、额顶黄铜风镜和一条漫不经心的象牙丝巾。',tint:'#8c2b32',model:6},
 {name:'ARTHUR',cn:'阿瑟',en:'ARTHUR',role:'THE PATRON · 富家继承人',move:'整理袖扣想加注',blurb:'象牙色双排扣猎装、墨绿领巾与沙金卷发。信托基金还没到期，派头已经练成。',tint:'#d8c69d',model:7},
];
const hexCache=new Map(); function C(hex){hex=hex.replace('#','');let v=hexCache.get(hex);if(!v){v=new THREE.Color('#'+hex);hexCache.set(hex,v)}return v}
const matSkin=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}); 
function geoFor(S,part){let faces=S.faces.filter(f=>f[0]===part).map(f=>[f[1],...f.slice(2)]);if(!faces.length)return null;if(part==='lid')faces=faces.map(([c,...pts])=>[c,...pts.map(([x,y,z])=>[x-P_LID[0],y-P_LID[1],z-P_LID[2]])]);if(part==='armL'||part==='armR'){const pv=part==='armL'?[-.985,1.31,.02]:[.985,1.31,.02];faces=faces.map(([c,...pts])=>[c,...pts.map(([x,y,z])=>[x-pv[0],y-pv[1],z-pv[2]])]);}return geometryFromFaces(faces)}
const ARM={armL:[-.985,1.31,.02],armR:[.985,1.31,.02]};
function baseHead(S,skin,opts={}){const {brow='332116',hair='2a1a17',iris='2a1710'}=opts;
 // lower bowl (seen when the lid opens)
 S.part='body'; S.rings([[1.30,.36,.32],[1.34,.62,.52],[1.48,.80,.69],[1.66,.89,.78],[1.76,.92,.80]],skin,18,0.5,false);
 S.oval(0,1.70,.03,.72,.085,.58,'b95570',18,4); S.oval(0,1.72,.1,.39,.07,.34,'e17c90',16,4);
 // lid: dome + features
 S.part='lid'; S.rings([[1.70,.925,.805],[1.79,.975,.855],[1.96,.995,.88],[2.14,.945,.84],[2.30,.76,.68],[2.42,.46,.42],[2.455,.06,.06]],skin,20);
 // eye whites, cheeks, tiny nose, lips
 for(const s of [-1,1]){S.oval(s*.345,1.925,.846,.235,.275,.085,'fff7e8',14,5); S.oval(s*.61,1.765,.767,.115,.07,.04,'d67f76',10,3);}
 S.oval(.02,1.79,.895,.095,.115,.10,opts.nose||skin,10,4); S.oval(0,1.642,.875,.14,.055,.055,opts.lips||'8e3f4d',12,4);
 // eyebrows
 for(const s of [-1,1]){S.box(s*.34,2.205,.90,.38,.065,.07,brow,0,0,s*.16);}
 return {skin,iris};
}
function addPupils(fig,iris='251915'){const m=new THREE.MeshLambertMaterial({color:C(iris)});const lid=fig.rig.lid;fig.eyeBase={};for(const [key,s] of [['pupilL',-1],['pupilR',1]]){const p=new THREE.Mesh(new THREE.SphereGeometry(.108,12,9),m);const x=s*.335,y=1.918,z=.907;const pos=[x-P_LID[0],y-P_LID[1],z-P_LID[2]];p.position.set(...pos);lid.add(p);fig.rig[key]=p;fig[key]=p;fig.eyeBase[key]=pos;}}
function armsAdd(S,part,rows){S.part=part;for(const [col,...R] of rows)S.rings(R,col,12);}
function makeRig(look,dealer=false){
 const S=new Sculpt(); let skin,iris='261717',eyeGLow=false,glass=false;
 if(look===0){ // EVELYN · 酒红velvet晚礼裙 + 象牙长手套 + 珍珠金饰 + 栗色盘发
  skin='f2c7a5';iris='3a211a';baseHead(S,skin,{brow:'40211e',lips:'8d233b'});
  // lashes / eye shadow
  S.part='lid'; for(const s of [-1,1]){S.box(s*.35,2.165,.925,.44,.06,.075,'52252d',0,0,s*.10); S.box(s*.52,2.12,.87,.17,.045,.06,'52252d',0,0,s*.45);}
  // elegant updo hair: crown back + bun + side waves
  S.rings([[1.78,1.01,.9,0,-.11],[1.93,1.06,.96,0,-.13],[2.16,1.02,.9,0,-.14],[2.36,.82,.72,0,-.17],[2.55,.46,.43,0,-.28],[2.64,.15,.18,0,-.32]],'3a1e20',20);
  S.oval(.03,2.52,-.42,.54,.38,.48,'4a2424',16,6); S.oval(-.48,2.24,-.2,.27,.32,.34,'482224',12,5); S.oval(.48,2.24,-.2,.27,.32,.34,'482224',12,5);
  // sweeping fringe (two sculpted waves)
  S.tube([[-.52,2.33,.64],[-.35,2.47,.77],[-.05,2.49,.82],[.24,2.39,.84],[.47,2.25,.8]],[.12,.16,.15,.12,.055],'3f2022',10);
  S.oval(-.55,2.10,.28,.22,.36,.14,'3f2022',10,5); S.oval(.55,2.1,.28,.22,.36,.14,'3f2022',10,5);
  // gold and diamond hair comb + earrings
  for(let i=0;i<5;i++){S.oval(-.2+i*.13,2.52+.035*sin(i),.85-.07*i,.055,.055,.035,i===2?'fff5d6':'d8b46a',9,3);}
  S.oval(-.12,2.59,.77,.075,.075,.04,'f5e6bd',10,4); S.oval(.13,2.60,.75,.07,.07,.04,'f5e6bd',10,4);
  for(const s of [-1,1]){S.oval(s*.96,1.69,.02,.075,.11,.07,'d5ae62',12,4); S.oval(s*.96,1.53,.025,.055,.075,.055,'fff1d0',12,4);}
  // body: shoulders skin, decolletage, gown
  S.part='body'; S.oval(0,1.41,0,1.0,.28,.69,'e8b696',24,7); S.oval(0,1.43,.26,.45,.105,.33,'f4c9aa',18,5);
  S.rings([[.03,.64,.5],[.15,.84,.62],[.38,.8,.58],[.68,.66,.51],[.95,.54,.43],[1.17,.46,.39],[1.32,.53,.38],[1.45,.63,.405],[1.53,.585,.38]],'701d33',24);
  // gown side drape / velvet folds highlights
  S.oval(-.55,1.13,.02,.21,.82,.35,'862945',14,6); S.oval(.55,1.15,.02,.22,.78,.34,'5b142a',14,6);
  // gold satin sash + buckle
  S.rings([[1.06,.545,.45],[1.10,.555,.46],[1.145,.54,.45]],'c7a158',24,0.5,false); S.oval(0,1.10,.49,.17,.12,.07,'e4c77a',12,4); S.oval(0,1.10,.535,.085,.06,.03,'7b263b',10,3);
  // pearl necklace: graded pearls following neckline
  for(let i=-8;i<=8;i++){const t=i/8, x=t*.59,z=.33+.23*Math.sqrt(Math.max(0,1-t*t));const rr=.064+.016*(1-Math.abs(t));S.oval(x,1.45-.11*t*t,z,rr,rr*.94,rr*.8,i%2?'fff1d6':'ead7ae',9,4);}
  // arms (ivory opera gloves, upper arm bare skin visible)
  for(const [part,s] of [['armL',-1],['armR',1]]){
   armsAdd(S,part,[['f0c4a2',[1.06,.14,.15,s*.99,.015],[1.25,.16,.17,s*.94,.01],[1.42,.13,.15,s*.87,0]]]);
   armsAdd(S,part,[['f6e9d0',[.57,.10,.115,s*1.105,.255],[.67,.128,.14,s*1.085,.24],[.88,.135,.15,s*1.045,.105],[1.055,.15,.16,s*.995,.025],[1.115,.155,.165,s*.975,.01]]]);
   armsAdd(S,part,[['e4c26f',[1.055,.156,.166,s*.994,.023],[1.085,.158,.168,s*.989,.02]]]);
   glass=true;
  }
 }else if(look===1){ // COLT · 德州牛仔
  skin='d9a475';iris='2a1b15';baseHead(S,skin,{brow:'43291a',lips:'8c4d40',nose:'d29a6b'});
  // sideburns/stubble & moustache
  S.part='lid'; for(const s of [-1,1]){S.oval(s*.76,1.83,.45,.19,.34,.25,'6b422b',12,5); S.box(s*.32,1.625,.925,.31,.07,.075,'4a2b1e',0,0,s*.22); S.box(s*.64,1.76,.82,.12,.055,.06,'a66b51',0,0,s*.3);}
  S.oval(0,1.63,.93,.12,.065,.06,'7b4736',12,4);
  // authentic wide-brim cattleman hat: brim, dented crown, leather band, brass buckle
  const hat='3f2a20',band='171312'; S.rings([[2.16,1.32,1.11,0,.01],[2.19,1.34,1.13,0,.025],[2.24,1.30,1.1,0,.05],[2.255,1.12,.95,0,.03]],hat,24,0.5,false);
  S.rings([[2.24,.79,.72,0,-.01],[2.33,.80,.71,0,-.035],[2.48,.72,.64,0,-.045],[2.68,.55,.49,0,-.07],[2.85,.34,.32,0,-.08],[2.9,.12,.12,0,-.08]],hat,20);
  S.oval(0,2.74,.05,.34,.14,.28,'342119',14,5); // center crease
  S.oval(.52,2.78,-.08,.19,.22,.2,'352119',10,5);S.oval(-.52,2.78,-.08,.19,.22,.2,'352119',10,5);
  S.rings([[2.285,.813,.733,0,-.018],[2.355,.8,.72,0,-.035],[2.39,.78,.70,0,-.04]],band,20,0.5,false);
  S.box(0,2.335,.715,.25,.2,.06,'c6a45e'); S.oval(0,2.335,.75,.072,.072,.03,'4a8b88',10,4); S.oval(0,2.335,.775,.04,.04,.02,'c1ded0',8,3);
  for(const s of [-1,1])S.oval(s*.93,2.18,.19,.055,.055,.05,'b79855',9,4);
  // bandana around neck
  S.part='body'; S.rings([[1.38,.68,.52],[1.45,.78,.56],[1.56,.72,.52]],'9d302d',20);
  S.box(0,1.51,.60,.27,.34,.10,'c39a59',0,0,0); S.box(0,1.51,.655,.17,.24,.07,'8e352c',0,0,0); S.oval(0,1.50,.69,.075,.075,.04,'dbc389',10,4);
  // tailored ivory shirt torso + dark suede waistcoat with brass buttons & fringe
  S.rings([[1.01,.72,.49],[1.14,.77,.52],[1.35,.78,.52],[1.50,.77,.5]],'e5d8bd',24);
  S.rings([[.98,.74,.51],[1.14,.80,.55],[1.36,.81,.56],[1.50,.80,.53]],'3d2d23',24);
  // shirt V and lapels
  S.plate([[-.26,1.52,.525],[.26,1.52,.525],[.075,1.16,.56],[0,1.12,.565],[-.075,1.16,.56]],'f1e6d1',.05);
  S.oval(0,1.25,.605,.06,.06,.04,'c9a65e',10,4);S.oval(0,1.36,.6,.06,.06,.04,'c9a65e',10,4);
  for(const s of [-1,1]){for(let i=0;i<6;i++){S.stem([s*.43,1.1-i*.03,.5+i*.003],[s*.43,1.1-i*.03,.57+i*.006],.065,.016,i%2?'69503a':'4d382a',6);}}
  // leather belt + big brass buckle
  S.rings([[.91,.755,.525],[.99,.755,.53]],'2a1c16',24,0.5,false); S.box(0,.955,.565,.3,.19,.07,'c4a15c'); S.oval(0,.955,.608,.07,.07,.03,'5a3926',10,4);
  // legs: dark denim, leather chaps hints and boots
  for(const s of [-1,1]){S.rings([[.08,.31,.33,s*.38,.02],[.28,.30,.32,s*.38,.01],[.58,.3,.31,s*.36,0],[.95,.33,.34,s*.34,0],[1.05,.25,.3,s*.3,0]],'252d3a',16); S.rings([[.02,.34,.44,s*.39,.12],[.1,.35,.45,s*.39,.12],[.18,.33,.42,s*.39,.11]],'332117',16); S.box(s*.38,.14,.47,.58,.065,.1,'765336',0,.2,0); S.oval(s*.39,.07,.56,.29,.07,.2,'2b1a16',12,4);}
  // arms: rolled ivory sleeves + tan forearms
  for(const [part,s] of [['armL',-1],['armR',1]]){
   armsAdd(S,part,[['d9a475',[.55,.105,.12,s*1.11,.255],[.63,.125,.14,s*1.09,.245],[.84,.142,.154,s*1.045,.12],[.9,.14,.15,s*1.03,.09]]]);
   armsAdd(S,part,[['e6d9bd',[.84,.147,.158,s*1.04,.112],[.91,.17,.175,s*1.025,.07],[1.13,.18,.185,s*.97,.025],[1.35,.185,.19,s*.89,.01],[1.45,.14,.17,s*.86,0]]]);
   armsAdd(S,part,[['c8b38d',[.875,.168,.172,s*1.033,.088],[.92,.17,.176,s*1.02,.064]]]);
  }
 }else if(look===2){ // REGINALD · 退休绅士
  skin='edc4a4';iris='3b2d27';baseHead(S,skin,{brow:'d7d2ca',lips:'9b5a52',nose:'e5ad91'});
  S.part='lid'; // silver swept-back hair + lush sideburns and white moustache
  S.rings([[1.86,1.01,.90,0,-.06],[2.08,1.035,.93,0,-.075],[2.32,.92,.82,0,-.09],[2.49,.68,.6,0,-.12],[2.58,.36,.34,0,-.14],[2.60,.05,.05,0,-.14]],'c9c7c2',20);
  S.oval(-.34,2.39,.63,.38,.14,.22,'e1dfd8',14,5); S.oval(.38,2.36,.61,.32,.13,.2,'a5a5a2',14,5);
  for(const s of [-1,1]){S.oval(s*.83,1.92,.3,.22,.36,.25,'d4d1ca',12,5); S.box(s*.32,1.638,.945,.37,.095,.085,'f2efe6',0,0,s*.27); S.oval(s*.48,1.687,.90,.14,.065,.06,'dedbd3',10,4); S.box(s*.34,2.205,.925,.38,.07,.08,'dedbd3',0,0,s*.13);}
  S.oval(0,1.627,.965,.11,.06,.055,'dba79a',10,4);
  // gold monocle on his left eye
  const ring=new THREE.Mesh; // sculpt ring via torus tube segments manually around lid coords
  for(let j=0;j<14;j++){const a=j/14*TAU,b=(j+1)/14*TAU;S.stem([.345+.285*cos(a),1.935+.285*sin(a),.935],[.345+.285*cos(b),1.935+.285*sin(b),.935],.028,.028,'d4ad64',6);}
  S.tube([[.58,1.79,.925],[.67,1.62,.90],[.63,1.48,.82],[.55,1.38,.7]],[.024,.024,.022,.018],'d4ad64',7);
  // velvet smoking jacket deep bottle green, satin shawl lapels, gold buttons
  S.part='body'; S.rings([[.94,.73,.51],[1.06,.8,.53],[1.28,.82,.53],[1.47,.78,.5],[1.55,.64,.45]],'173c34',24);
  S.plate([[-.29,1.55,.505],[.29,1.55,.505],[.08,1.06,.555],[0,1.02,.56],[-.08,1.06,.555]],'f0e5d0',.05);
  // black bow tie
  for(const s of [-1,1])S.oval(s*.135,1.565,.55,.165,.105,.07,'111419',12,4); S.oval(0,1.565,.595,.065,.085,.065,'23272e',10,4);
  // lapels in darker green-black satin with fine gold edge
  for(const s of [-1,1]){S.tube([[s*.23,1.56,.525],[s*.34,1.31,.55],[s*.25,1.05,.565]],[.075,.09,.06],'0f2a25',7);S.tube([[s*.29,1.52,.56],[s*.385,1.31,.575],[s*.3,1.08,.58]],[.018,.018,.014],'b89556',6);}
  for(let i=0;i<3;i++)S.oval(-.04,1.25-i*.125,.572,.062,.062,.035,'d1aa61',10,4);
  // gold pocket watch chain draping to waistcoat pocket
  for(let j=0;j<11;j++){const t=j/10;S.oval(.085+t*.43,1.155-.105*sin(t*Math.PI)+t*.015,.57+.025*sin(t*Math.PI),.042,.043,.038,'d7b56b',9,3);}
  S.oval(.51,1.16,.565,.1,.13,.045,'d6ae64',12,4);
  // ivory waistcoat beneath and trousers + oxford shoes
  S.plate([[-.22,1.02,.53],[.22,1.02,.53],[.11,.82,.545],[-.11,.82,.545]],'e2d3b3',.05);
  for(const s of [-1,1]){S.rings([[.10,.30,.31,s*.39,.01],[.28,.30,.32,s*.39,0],[.58,.31,.32,s*.37,0],[.88,.34,.34,s*.35,0],[.98,.25,.29,s*.3,0]],'252c32',16);S.oval(s*.39,.07,.17,.34,.085,.5,'1a1514',16,4);S.oval(s*.39,.105,.35,.22,.06,.2,'3a2b23',12,4);}
  // jacket arms with ivory shirt cuffs + skin hands
  for(const [part,s] of [['armL',-1],['armR',1]]){
   armsAdd(S,part,[['e7b999',[.53,.10,.115,s*1.115,.255],[.61,.125,.135,s*1.10,.25],[.67,.13,.14,s*1.085,.245]]]);
   armsAdd(S,part,[['e9dcc4',[.635,.133,.142,s*1.093,.245],[.71,.14,.148,s*1.075,.23]]]);
   armsAdd(S,part,[['15382f',[.69,.155,.16,s*1.08,.22],[.9,.17,.18,s*1.03,.1],[1.11,.185,.195,s*.965,.03],[1.35,.18,.19,s*.885,.01],[1.48,.14,.17,s*.84,0]]]);
   armsAdd(S,part,[['c5a05c',[.704,.16,.164,s*1.077,.225],[.74,.17,.173,s*1.068,.213]]]);
  }
 }else if(dealer){ // DEALER · 象牙衬衫、墨绿马甲、黑领结、背头与洁白袖口
  skin='e2b28f';iris='241b17';baseHead(S,skin,{brow:'2f2420',lips:'96574e'}); S.part='lid';S.rings([[1.94,.965,.82,0,-.23],[2.06,1.01,.87,0,-.215],[2.29,.99,.845,0,-.195],[2.49,.77,.67,0,-.205],[2.64,.45,.42,0,-.19],[2.72,.08,.08,0,-.18]],'2a201b',20);
  S.oval(-.22,2.49,.48,.45,.16,.27,'382a23',14,5);S.tube([[-.34,2.53,.59],[-.08,2.585,.69],[.22,2.53,.68],[.46,2.38,.55]],[.055,.105,.11,.065],'33261f',9);
  for(const s of [-1,1]){S.oval(s*.88,1.93,.22,.17,.34,.23,'30241e',12,5);} S.part='body';
  // crisp white dress shirt torso with pique front studs
  S.part='body'; S.rings([[.98,.72,.5],[1.10,.8,.53],[1.32,.82,.53],[1.50,.76,.49]],'efe6d2',24);
   // black/very deep green waistcoat with pointed hem, brass buttons
  S.rings([[.97,.73,.51],[1.03,.82,.545],[1.26,.84,.55],[1.45,.8,.53],[1.52,.7,.5]],'102c27',24);
  S.plate([[-.25,1.52,.53],[.25,1.52,.53],[.085,1.105,.565],[0,1.03,.575],[-.085,1.105,.565]],'f2ead8',.055);
  for(let i=0;i<4;i++)S.oval(0,1.39-i*.09,.585,.045,.045,.03,'c9a35d',10,3);
  S.plate([[-.24,.98,.53],[.24,.98,.53],[.14,.83,.555],[0,.9,.565],[-.14,.83,.555]],'102c27',.055);
  // bow tie deep black green, wings + knot
  for(const s of [-1,1]){S.oval(s*.175,1.49,.80,.205,.125,.08,'174236',14,4);S.box(s*.17,1.49,.87,.18,.031,.022,'e1c17b',0,0,s*.28)} S.oval(0,1.49,.876,.074,.094,.065,'e5c986',10,4);
  // trousers
  for(const s of [-1,1])S.rings([[.08,.29,.31,s*.39,.01],[.28,.305,.32,s*.39,0],[.58,.31,.32,s*.37,0],[.9,.34,.34,s*.34,0],[1.0,.23,.28,s*.3,0]],'171d20',16);
  for(const [part,s] of [['armL',-1],['armR',1]]){
   armsAdd(S,part,[['e2b28f',[.55,.10,.115,s*1.11,.255],[.61,.12,.13,s*1.10,.25]]]);
   armsAdd(S,part,[['f1e8d6',[.60,.13,.14,s*1.10,.25],[.72,.15,.16,s*1.075,.23],[.94,.175,.185,s*1.015,.105],[1.15,.185,.195,s*.95,.025],[1.35,.185,.19,s*.885,.01],[1.48,.14,.17,s*.84,0]]]);
   armsAdd(S,part,[['bcbbaf',[.72,.153,.162,s*1.07,.225],[.78,.173,.178,s*1.055,.19]]]);
  }
 }
 const mat=matSkin; const fig={look,model:dealer?'D':look,group:new THREE.Group(),rig:{},rest:{armL:{x:.02,z:.05},armR:{x:.02,z:.05}},faces:S.faces.length};
 for(const part of ['body','lid','armL','armR']){const g=geoFor(S,part);if(!g)continue;const m=new THREE.Mesh(g,mat);if(part==='lid'){const lg=new THREE.Group();lg.position.set(...P_LID);lg.add(m);fig.group.add(lg);fig.rig.lid=lg;fig.lid=m;}else if(part==='armL'||part==='armR'){const ag=new THREE.Group();ag.position.set(...ARM[part]);ag.add(m);fig.group.add(ag);fig.rig[part]=ag;}else{fig.group.add(m);fig.body=m;}}
 addPupils(fig,iris);
 if(glass){ // champagne coupe in Evelyn's right hand; moves with the arm
  const g=new THREE.Group(), clear=new THREE.MeshStandardMaterial({color:0xfff2cf,roughness:.08,metalness:.15,transparent:true,opacity:.36,depthWrite:false}),gold=new THREE.MeshStandardMaterial({color:0xe2a84a,roughness:.2,metalness:.35,emissive:0x3b1b05}),rim=gold.clone();
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.165,.065,.24,14,1,true),clear);bowl.position.y=.20;g.add(bowl);const drink=new THREE.Mesh(new THREE.CylinderGeometry(.142,.068,.115,14),gold);drink.position.y=.145;g.add(drink);const fizz=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.025,14),new THREE.MeshStandardMaterial({color:0xffe8a6,roughness:.4,emissive:0x5a3608}));fizz.position.y=.208;g.add(fizz);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.018,.027,.21,8),clear);stem.position.y=.045;g.add(stem);const foot=new THREE.Mesh(new THREE.CylinderGeometry(.095,.118,.025,14),clear);foot.position.y=-.067;g.add(foot);
  g.position.set(.125,-.735,.29);g.rotation.set(-.03,0,-.08);fig.rig.armR.add(g);fig.glass=g;
 }
 return fig;
}

function recolorFig(fig,map){const pairs=map.map(([a,b])=>[C(a),C(b)]);fig.group.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.color)return;const a=o.geometry.attributes.color;for(let i=0;i<a.count;i++){const r=a.getX(i),g=a.getY(i),b=a.getZ(i);for(const [f,t] of pairs){if(Math.abs(r-f.r)<.0025&&Math.abs(g-f.g)<.0025&&Math.abs(b-f.b)<.0025){a.setXYZ(i,t.r,t.g,t.b);break;}}a.needsUpdate=true;}});return fig;}
function finishExtra(S,look,iris){const fig={look,model:look,group:new THREE.Group(),rig:{},rest:{armL:{x:.02,z:.05},armR:{x:.02,z:.05}},faces:S.faces.length};for(const part of ['body','lid','armL','armR']){const g=geoFor(S,part);if(!g)continue;const m=new THREE.Mesh(g,matSkin);if(part==='lid'){const lg=new THREE.Group();lg.position.set(...P_LID);lg.add(m);fig.group.add(lg);fig.rig.lid=lg;fig.lid=m;}else if(part==='armL'||part==='armR'){const ag=new THREE.Group();ag.position.set(...ARM[part]);ag.add(m);fig.group.add(ag);fig.rig[part]=ag;}else{fig.group.add(m);fig.body=m;}}addPupils(fig,iris);return fig;}
function makeExtra(model){const S=new Sculpt();let skin,iris='261717';
 if(model===4){ // JACK · 职业牌手：酒红晚宴西装、乌黑背头、山羊胡、黑领结、袖扣
  skin='d7a17d';iris='2d1a12';baseHead(S,skin,{brow:'211718',lips:'82454d'});S.part='lid';S.rings([[1.94,.965,.82,0,-.23],[2.06,1.01,.87,0,-.215],[2.29,.99,.845,0,-.195],[2.49,.77,.67,0,-.205],[2.64,.45,.42,0,-.19],[2.72,.08,.08,0,-.18]],'181415',20);S.oval(-.22,2.47,.46,.44,.15,.27,'241a19',14,5);for(const s of [-1,1])S.oval(s*.88,1.92,.2,.16,.31,.22,'241a19',12,5);S.oval(0,1.57,.76,.24,.085,.10,'201718',14,4);for(const s of [-1,1])S.box(s*.125,1.69,.865,.19,.035,.045,'24191a',0,0,s*.18);
  S.part='body';S.rings([[.98,.72,.5],[1.12,.81,.52],[1.32,.84,.53],[1.5,.77,.49]],'6e1d31',24);S.plate([[-.27,1.54,.53],[.27,1.54,.53],[0,1.08,.572]],'efe2c6',.055);for(let i=0;i<3;i++)S.oval(0,1.33-i*.095,.59,.045,.045,.03,'d5af66',10,3);for(const s of [-1,1])S.box(s*.17,1.315,.56,.09,.55,.07,'1a1719',s*.28,0,s*.014);for(const s of [-1,1]){S.oval(s*.185,1.50,.79,.21,.12,.08,'121819',14,4);S.box(s*.18,1.50,.86,.19,.028,.022,'b99b63',0,0,s*.28);}S.oval(0,1.50,.866,.074,.085,.065,'c9a967',10,4);
  for(const s of [-1,1])S.rings([[.08,.29,.31,s*.39,.01],[.28,.305,.32,s*.39,0],[.58,.31,.32,s*.37,0],[.9,.34,.34,s*.34,0],[1.0,.23,.28,s*.3,0]],'17191d',16);
  for(const [part,s] of [['armL',-1],['armR',1]]){armsAdd(S,part,[['d7a17d',[.57,.1,.115,s*1.105,.25],[.64,.12,.13,s*1.1,.245]]]);armsAdd(S,part,[['efe2c6',[.61,.13,.145,s*1.095,.245],[.74,.15,.16,s*1.065,.22]]]);armsAdd(S,part,[['6e1d31',[.73,.165,.175,s*1.07,.215],[.95,.18,.19,s*1.01,.1],[1.17,.19,.2,s*.945,.025],[1.35,.185,.19,s*.885,.01],[1.48,.14,.17,s*.84,0]]]);for(const y of [.76,.90])armsAdd(S,part,[['d5af66',[y,.171,.181,s*(1.062-(y-.73)*.24),.198-(y-.73)*.35]]]);}
 }else if(model===6){ // DEAN · 赛车手： oxblood皮夹克、炭黑内搭、象牙丝巾、额顶黄铜风镜
  skin='dda97f';iris='28211a';baseHead(S,skin,{brow:'3a241b',lips:'8a4d49'});S.part='lid';S.rings([[1.93,.965,.82,0,-.23],[2.07,1.01,.865,0,-.215],[2.29,.99,.845,0,-.19],[2.49,.77,.67,0,-.2],[2.63,.44,.42,0,-.19],[2.7,.08,.08,0,-.18]],'3a241c',20);for(const s of [-1,1])S.oval(s*.88,1.9,.2,.16,.3,.21,'35221a',12,5);S.tube([[-.35,2.5,.58],[-.08,2.58,.69],[.22,2.52,.67],[.48,2.28,.49]],[.065,.12,.11,.055],'4a2d21',9);for(const s of [-1,1]){S.oval(s*.285,2.55,.675,.235,.155,.085,'d9ad60',16,4);S.oval(s*.285,2.552,.75,.168,.102,.035,'213732',14,4);S.oval(s*.285,2.56,.773,.05,.05,.018,'bcd2b8',10,3);}
  S.part='body';S.rings([[.98,.72,.5],[1.12,.82,.52],[1.32,.86,.53],[1.5,.78,.49]],'202426',20);S.rings([[.985,.735,.51],[1.04,.835,.54],[1.25,.865,.55],[1.42,.84,.54],[1.52,.76,.5]],'8c2b32',24);S.rings([[1.34,.48,.43],[1.43,.58,.445],[1.52,.52,.43]],'f1e2c1',22);S.plate([[-.17,1.49,.47],[.15,1.51,.47],[.02,1.06,.575]],'ece1c6',.048);for(let i=0;i<3;i++)S.oval(0,1.25-i*.095,.575,.04,.04,.03,'b8aa8f',10,3);
  for(const s of [-1,1])S.rings([[.08,.29,.31,s*.39,.01],[.28,.305,.32,s*.39,0],[.58,.31,.32,s*.37,0],[.9,.34,.34,s*.34,0],[1.0,.23,.28,s*.3,0]],'141b21',16);
  for(const [part,s] of [['armL',-1],['armR',1]]){armsAdd(S,part,[['1f2426',[.57,.1,.115,s*1.105,.25],[.66,.125,.135,s*1.09,.235]]]);armsAdd(S,part,[['8c2b32',[.64,.135,.145,s*1.09,.24],[.78,.155,.165,s*1.07,.215],[.98,.177,.188,s*1.01,.095],[1.18,.185,.195,s*.945,.02],[1.36,.185,.19,s*.88,.01],[1.48,.14,.17,s*.84,0]]]);armsAdd(S,part,[['d7a877',[.71,.147,.155,s*1.078,.227],[.79,.157,.163,s*1.064,.208]]]);armsAdd(S,part,[['c49a57',[.64,.138,.148,s*1.087,.238],[.67,.14,.15,s*1.082,.234]]]);}
 }else if(model===7){ // ARTHUR · 富家继承人：象牙双排扣猎装、墨绿领巾、沙金卷发、古金袖扣
  skin='f0c6a7';iris='38505b';baseHead(S,skin,{brow:'9e7542',lips:'a55760',nose:'eab794'});S.part='lid';S.rings([[1.92,.975,.835,0,-.21],[2.06,1.015,.875,0,-.2],[2.3,.98,.83,0,-.185],[2.5,.77,.66,0,-.195],[2.65,.45,.42,0,-.19],[2.72,.08,.08,0,-.18]],'b78a50',20);S.tube([[-.42,2.35,.63],[-.25,2.5,.75],[0,2.54,.8],[.24,2.47,.8],[.45,2.27,.72]],[.11,.145,.13,.12,.055],'d2a96b',10);S.oval(-.18,2.61,.47,.36,.17,.27,'c69a5e',14,5);S.oval(.4,2.22,.35,.2,.29,.22,'bf9257',12,5);S.tube([[-.5,2.22,.55],[-.53,2.04,.5],[-.5,1.93,.45]],[.075,.065,.035],'c69a5e',9);
  S.part='body';S.rings([[.98,.72,.5],[1.11,.83,.52],[1.32,.86,.53],[1.5,.79,.49]],'e4d6b7',24);S.plate([[-.3,1.53,.53],[.3,1.53,.53],[.035,1.15,.565],[-.025,1.15,.565]],'174a3b',.05);for(let i=0;i<3;i++)for(const s of [-1,1])S.oval(s*.18,1.36-i*.095,.574,.05,.05,.035,'c6a057',10,3);S.tube([[-.25,1.42,.54],[-.1,1.34,.59],[0,1.46,.60],[.11,1.34,.59],[.25,1.42,.54]],[.08,.09,.125,.09,.08],'17614e',9);S.oval(0,1.36,.665,.075,.07,.045,'ddb86c',10,3);
  for(const s of [-1,1])S.rings([[.08,.29,.31,s*.39,.01],[.28,.305,.32,s*.39,0],[.58,.31,.32,s*.37,0],[.9,.34,.34,s*.34,0],[1.0,.23,.28,s*.3,0]],'18283a',16);
  for(const [part,s] of [['armL',-1],['armR',1]]){armsAdd(S,part,[['e4d6b7',[.6,.13,.14,s*1.10,.25],[.72,.155,.165,s*1.07,.225],[.94,.175,.185,s*1.015,.105],[1.15,.185,.195,s*.95,.025],[1.35,.185,.19,s*.885,.01],[1.48,.14,.17,s*.84,0]]]);armsAdd(S,part,[['f0c6a7',[.52,.10,.115,s*1.11,.255],[.61,.12,.13,s*1.10,.25]]]);for(const y of [.75,.89])armsAdd(S,part,[['c6a057',[y,.176,.185,s*(1.06-(y-.72)*.21),.19-(y-.72)*.27]]]);armsAdd(S,part,[['f3e7cb',[.585,.125,.138,s*1.103,.252],[.64,.137,.145,s*1.09,.24]]]);}
 }else return null;return finishExtra(S,model,iris);}
export function makeCharacter(look=0){const variant=((look|0)%8+8)%8;if(variant===3){const fig=makeRig(0,false);fig.variant=3;fig.look=3;fig.model=3;if(fig.glass){fig.glass.parent.remove(fig.glass);delete fig.glass;}recolorFig(fig,[['701d33','1b2e5b'],['862945','2e4b86'],['5b142a','111a36'],['3a1e20','e1cda0'],['4a2424','ead8af'],['482224','d7bd8e'],['3f2022','d9c090'],['40211e','856b46'],['f6e9d0','e6d4aa'],['e4c26f','d7b260']]);const g=new THREE.Group(),silver=new THREE.MeshStandardMaterial({color:0xd8dde2,roughness:.16,metalness:.86}),dark=new THREE.MeshStandardMaterial({color:0x18191c,roughness:.3,metalness:.65}),handle=new THREE.Mesh(new THREE.CylinderGeometry(.036,.05,.36,10),dark);handle.position.y=.02;g.add(handle);const band=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.045,12),new THREE.MeshStandardMaterial({color:0xd8b46a,metalness:.8,roughness:.22}));band.position.y=.18;g.add(band);const head=new THREE.Mesh(new THREE.SphereGeometry(.105,14,10),silver);head.scale.set(1,.9,.9);head.position.y=.245;g.add(head);g.position.set(.125,-.735,.30);fig.rig.armR.add(g);fig.mic=g;return fig;}if(variant===5){const fig=makeRig(0,false);fig.variant=5;fig.look=5;fig.model=5;recolorFig(fig,[['701d33','0f614e'],['862945','168067'],['5b142a','0a463a'],['3a1e20','c59452'],['4a2424','d6a35d'],['482224','c69452'],['3f2022','d8a866'],['40211e','72512d']]);const gold=new THREE.MeshStandardMaterial({color:0xf1d583,metalness:.72,roughness:.2,emissive:0x3b2808}),pearl=new THREE.MeshStandardMaterial({color:0xf7f1df,metalness:.35,roughness:.18,emissive:0x25221a});const lid=fig.rig.lid;for(let i=-2;i<=2;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(i===0?.15:i===1||i===-1?.115:.085,0),i===0?pearl:gold);m.position.set(i*.145-P_LID[0],2.57+(2-Math.abs(i))*.035-P_LID[1],.77-Math.abs(i)*.06-P_LID[2]);m.rotation.z=i*.12;lid.add(m);}for(let i=-1;i<=1;i++){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.045,0),gold);m.position.set(i*.16-P_LID[0],2.48-P_LID[1],.87-P_LID[2]);lid.add(m);}return fig;}if(variant===4){const fig=makeExtra(4),gm=new THREE.MeshStandardMaterial({color:0xd3a95f,emissive:0x2b1a05,metalness:.55,roughness:.26}),wm=new THREE.MeshStandardMaterial({color:0xf4e7ca,roughness:.35});const ch=new THREE.Group();ch.add(new THREE.Mesh(new THREE.CylinderGeometry(.098,.098,.034,24),gm));for(let i=0;i<6;i++){const a=i*Math.PI/3,m=new THREE.Mesh(new THREE.BoxGeometry(.023,.039,.012),wm);m.position.set(Math.cos(a)*.089,0,Math.sin(a)*.089);m.rotation.y=-a;ch.add(m);}ch.position.set(.13,-.725,.30);ch.rotation.x=.55;fig.rig.armR.add(ch);fig.chipProp=ch;return fig;}return variant<3?makeRig(variant,false):makeExtra(variant);}
export function makeDealer(){return makeRig('dealer',true)}
export function setPose(fig,p={}){const r=fig.rig;if(r.lid){r.lid.rotation.set(-(p.open||0)+(p.headPitch||0),p.headYaw||0,p.headRoll||0);}if(fig.eyeBase)for(const [key,s] of [['pupilL',-1],['pupilR',1]]){const m=r[key],b=fig.eyeBase[key];if(m){const vx=clamp((p.lookX||0)+s*(p.cross||0),-.66,.66),vy=clamp(p.lookY||0,-.72,.72);m.position.set(b[0]+vx*.058,b[1]+vy*.038,b[2]);m.scale.set(1,p.blink?.12:1,1);}}for(const k of ['armL','armR']){const rest=fig.rest[k]||{},add=p[k]||{},g=r[k];if(g)g.rotation.set((rest.x||0)+(add.x||0),(rest.y||0)+(add.y||0),(rest.z||0)+(add.z||0));}}
export default {LOOKS,makeCharacter,makeDealer,setPose};
