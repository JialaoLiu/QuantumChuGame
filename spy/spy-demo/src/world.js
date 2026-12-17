const color=h=>lin('#'+h), palette=s=>s.split(' ').map(color)
const [ink,white,gold,red,pink,brown,metal,mint]=palette('23192b fff7ef ffb91a f62643 ff6489 78402e 888398 35dd99')
const skins=palette('ffbc86 ffd1a4 f2a370 d98d5d'),hairs=palette('50213f 271f30 402426 98462d 211f33 f3aa42')
const uniforms=palette('28366c 8f2543 f32938 637539 201931 9924cd')
const outfits=['254cde cc2840 39bb89 ffb62a 874cce ff7543','2d55db dd3942 32ae8a 56aad5 fbb33c 89488b','0bbfc7 ff6942 ffbd12 ff6ea7 55bf71 4970ee','2469ca f7474d 3ac89a ffad2c b060c7 e98c56','3c4cb8 b61c49 298977 c48c54 6b3b84 eb7846','384178 c83856 498375 f7a098 674b92 fe91ba'].map(palette)
function hammer(b,f){
b.bar(f(0,-.15,0),f(0,.63,0),.046,.05,gold)
for(let i=-4;i<=4;i++){
const r=Math.abs(i)<2?.145:i%2?.177:.194
b.bar(f(i*.082-.045,.59,0),f(i*.082+.045,.59,0),r,r,Math.abs(i)<2?gold:red,{},CYL)
}
}
function drawMan(b,p,T,lod){
const i=MAP.id,u=p.guard?i:-1,shirt=p.guard?uniforms[i]:outfits[i][p.suit],skin=skins[p.skin],hs=p.guard?[4,1,3,2,4,4][i]:p.hair,hair=hairs[hs],formal=i>=4||u===1,track=!p.guard&&!formal&&p.suit%3===0
const fall=p.shield>2.55?(p.shield-2.55)/.45:p.fall||0, tilt=fall*1.57,step=Math.sin(p.ph)*p.mv,shake=p.angry?Math.sin(34*T)*.09:0
const yaw=p.yaw+shake+(p.shaken?Math.sin(T*33)*.15:0),sy=Math.sin(yaw),cy=Math.cos(yaw),bounce=.045*Math.abs(step)+.01*Math.sin(T*3+p.token)+Math.sin(fall*Math.PI)*(p.down?.83:0)+fall*.67
function body(x,y,z){
const Y=y*Math.cos(tilt)+z*Math.sin(tilt),Z=z*Math.cos(tilt)-(y-.82)*Math.sin(tilt)
return [p.x+cy*x+sy*Z,Y+bounce,p.z-sy*x+cy*Z]
}
function shape(f,k,x,y,z,w,h,d,c){
const o=f(x,y,z),axis=(a,b,c)=>f(x+a,y+b,z+c).map((v,j)=>v-o[j])
b.put(k,...axis(w,0,0),...axis(0,h,0),...axis(0,0,d),...o,c)
}
const B=(...a)=>shape(body,...a)
B(7,0,.255,0,.655,.718,.61,shirt)
B(CYL,0,.957,0,.603,.034,.561,shirt);B(CYL,0,.99,0,.594,.016,.55,ink)
B(CYL,0,.17,0,.435,.172,.41,p.guard?ink:track?shirt:formal?ink:brown)
B(SPH,0,.28,0,.538,.113,.504,p.guard?ink:track?shirt:formal?ink:brown)
const open=p.down?Math.sin(Math.min(1,fall*1.25)*Math.PI)*.72:p.angry>2?.48:0
const turn=clamp(p.eye*.73,-1,1),ct=Math.cos(turn),st=Math.sin(turn)
function head(x,y,z){
const Y=(y-1)*Math.cos(open)+(z+.47)*Math.sin(open),Z=(z+.47)*Math.cos(open)-(y-1)*Math.sin(open)-.47
return body(ct*x+st*Z,1.005+Y,-st*x+ct*Z)
}
const H=(...a)=>shape(head,...a)
if(open){B(SPH,0,1,.22,.28,.11,.27,pink);H(CYL,0,.989,0,.59,.02,.55,ink)}
H(6,0,1,0,.603,.625,.56,skin)
if(hs!==2){
H(6,0,1.376,-.055,.546,.31,.509,hair)
H(SPH,0,1.27,-.27,.578,.389,.355,hair)
}
for(const s of [-1,1]){
B(SPH,s*.29,.117,.055+step*s*.185,.164,.127,.211,track?white:ink)
const slap=p.slap>2?Math.sin(T*28):0,raised=p.acting?.34:p.angry?.67:0
const hand=(x,y,z)=>body(s*(.723+x-.32*raised)+slap*.21,y+.49+raised+step*s*.06,z+(raised?.56:.02)-step*s*.18)
b.bar(body(.54*s,.83,0),hand(0,.07,0),.151,.11,shirt)
b.ball(...hand(0,0,0),.108,.126,.107,skin)
if(p.guard&&s===-1)hammer(b,(x,y,z)=>hand(x,y*Math.cos(p.swing*6),z+y*Math.sin(p.swing*6)+.08))
H(SPH,s*.566,1.01,0,.065,.083,.084,metal)
if(hs===0||hs===2||hs===5)H(SPH,s*.49,1.246,-.059,.162,hs===2?.183:.32,.33,hair)
if(u===1)H(SPH,s*.149,1.195,.507,.148,.148,.043,ink)
H(SPH,s*.147,1.195,.523,.116,.116,.043,white)
H(SPH,s*.147+clamp(p.eye-turn,-.55,.55)*.115,1.195-clamp(p.pitch,-.55,.55)*.108,.566,.031,.032,.018,ink)
if(track){B(BOX,s*.21,.808,.562,.42,.09,.076,white)}
if(formal){B(BOX,s*.052,.801,.59,.103,.254,.032,white);B(SPH,s*.075,.859,.593,.094,.055,.045,p.guard?ink:white)}
if(u===0||u===3)B(BOX,s*.252,.716,.545,.181,.1,.044,shirt)
}
if(hs===0||hs===5)for(let j=-1;j<=1;j++)H(SPH,j*.22,1.438,.309,.155,.12,.111,hair)
if(hs===1)H(SPH,0,1.706,-.23,.235,.187,.224,hair)
if(hs===2||u===4)H(BOX,0,1.064,.562,.154,.038,.028,hair)
if(!lod){
for(let k=0;k<3;k++)B(SPH,0,.55+.135*k,.61-k*.009,.027,.027,.028,p.guard?gold:white)
if(track)B(BOX,0,.665,.607,.034,.59,.025,white)
if(u===0||u===3||p.suit===2&&!p.guard){B(CYL,0,.437,0,.658,.094,.617,brown);B(BOX,0,.48,.632,.154,.103,.035,gold)}
}
if([0,2,3].includes(u)){
const c=u===3?color('deac65'):shirt
H(CYL,0,1.435,0,u===3?.74:.57,.055,u===3?.74:.634,c)
H(6,0,1.46,0,.59,.27,.553,c)
H(SPH,0,1.567,.548,.083,.098,.033,gold)
}
if(u===4||u===5)B(SPH,.3,.83,.53,.076,.081,.055,u===4?red:gold)
if(u===1)B(BOX,.61,.559,.29,.234,.403,.198,mint)
if(u===3)for(let j of [-1,1])B(CYL,j*.098,.598,.641,.085,.216,.085,ink)
if(u===2){B(BOX,0,.7,.611,.27,.086,.034,white);B(BOX,0,.7,.61,.086,.27,.038,white)}
if(u===5)b.bar(body(.69,.52,.09),body(.72,.94,.28),.053,.064,ink),b.ball(...body(.72,.96,.28),.1,.1,.1,metal)
}
