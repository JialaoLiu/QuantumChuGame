const MAPS=[marketLayout(plan)]
function marketLayout(plan){
const ob=[],fixtures=[],halfX=plan.width/2,halfZ=plan.depth/2
for(const [kind,x,z,w,d,h] of plan.fixtures){
 fixtures.push({x:x+w/2-halfX,z:z+d/2-halfZ,w:w/2,d:d/2})
 const r=Math.min(w,d)/2,dx=w-2*r,dz=d-2*r,n=Math.max(1,Math.ceil((dx+dz)/.52))
 for(let j=0;j<=n;j++)ob.push({x:x+r+dx*j/n-halfX,z:z+r+dz*j/n-halfZ,r,high:h>1.8})
}
const names='把西瓜换成篮球 翻倍标价 冻住酸奶 摇爆汽水 倒摆麦片 偷换购物袋 贴上免费标签 关掉收银机'.split(' ')
const st=plan.jobs.map((index,id)=>{
 const area={...fixtures[index]},slots=[]
 // Only the labelled fridge doors belong to a job.
 if(index===2){
 area.x+=-area.w+area.w*(id===2?2.5:10)/6
 area.w*=id===2?1/12:1/6
 }
 for(const sign of [1,-1]){
 for(const axis of ['x','z']){
 const q={x:area.x,z:area.z}
 q[axis]+=sign*((axis==='x'?area.w:area.d)+.94)
 if(Math.abs(q.x)<=halfX-.6&&Math.abs(q.z)<=halfZ-.6&&fixtures.every(o=>Math.hypot(Math.max(0,Math.abs(q.x-o.x)-o.w),Math.max(0,Math.abs(q.z-o.z)-o.d))>.59))slots.push(q)
 }}
 return {...area,id,name:names[id],short:'西瓜换篮球 翻倍标价 冻住酸奶 摇爆汽水 倒摆麦片 偷换购物袋 贴免费标签 关收银机'.split(' ')[id],slots}
})
return {id:0,key:'market',wardrobe:[0,1,2,3,4,5],hairstyles:[0,1,2,3,4,5],name:'超市',job:'保安',halfX,halfZ,fixtures,ob,st,doors:plan.doors.map(([x,z])=>({x:x-halfX,z:z-halfZ}))}
}

function placeLayout(d,id){
 const areas=[...d.areas,d.pad,...d.furniture]
 const fixtures=areas.map(([x,z,w,h])=>({x,z,w:w/2,d:h/2}))
 const ob=[]
 areas.forEach(([x,z,w,h,top],i)=>{
  const r=Math.min(w,h)/2,axis=w>h?'x':'z',length=Math.abs(w-h),count=Math.max(1,Math.ceil(length/.48))
  for(let j=0;j<=count;j++)ob.push({x,z,r,high:top>1.8,[axis]:(axis==='x'?x:z)+length*(j/count-.5)})
 })
 const st=d.tasks.map((name,i)=>{
  const q=fixtures[i],slots=[]
  for(const k of [1,-1])for(const axis of ['x','z']){
   const p={x:q.x,z:q.z}
   p[axis]+=k*((axis==='x'?q.w:q.d)+.92)
   if(Math.abs(p.x)<20.4&&Math.abs(p.z)<11.9&&fixtures.every(o=>Math.hypot(Math.max(0,Math.abs(p.x-o.x)-o.w),Math.max(0,Math.abs(p.z-o.z)-o.d))>.60))slots.push(p)
  }
  if(!slots.length)throw Error('No access to '+name)
  return {...q,slots,id:i,name,short:name,top:d.areas[i][4]}
 })
 return {key:d.key,id,job:d.job,name:d.name,wardrobe:[0,1,2,3,4,5],hairstyles:[0,1,2,3,4,5],halfX:21,halfZ:12.5,st,ob,fixtures,pad:fixtures[8],doors:[{x:-21,z:0},{x:13,z:12.5}]}
}
