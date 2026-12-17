import {readFileSync as r,writeFileSync as w} from 'node:fs'
import {build} from '../tests/.tools/node_modules/esbuild/lib/main.js'
import {plan} from './src/market/plan.mjs'
const read=f=>r(f,'utf8')
const source=name=>read('src/'+name+'.js')
const extras=['classroom','beach','zoo','bistro','wedding']
const defs=extras.map(key=>source('places/'+key))
const layouts=Function('plan','defs',source('maps')+';return [...MAPS,...defs.map((d,i)=>placeLayout(d,i+1))]')(plan,defs.map(code=>Function(code+';return place()')()))
if(!process.env.SPY_EXPORT)w('layouts.json',JSON.stringify(layouts))
const bundle=await build({entryPoints:['src/market/renderer.mjs'],bundle:true,format:'iife',globalName:'Market',minify:true,write:false,nodePaths:['../tests/.tools/node_modules']})
const license=read('../tests/.tools/node_modules/three/LICENSE')
const samples=[94989,324453,97979].map(id=>r('src/audio/'+id+'.mp3').toString('base64'))
const thumbs=Array.from({length:layouts.length},(_,i)=>r('src/ui/'+(i+1)+'.webp').toString('base64'))
const fonts=['Noto','Smile'].map(name=>{
const file='src/ui/'+name.toLowerCase()
return '/*'+read(file+'.txt')+'*/@font-face{font-family:'+name+';font-weight:100 900;src:url(data:font/woff2;base64,'+r(file+'.woff2').toString('base64')+') format("woff2")}'
}).join('\n')
const audio=key=>JSON.stringify(r('src/audio/'+key+'.mp3').toString('base64'))
const core=['const tomatoSound='+audio('tomato'),'const regions='+read('src/audio/regions.json'),'const instruments='+audio('players'),'const gasSamples='+JSON.stringify(samples),'/*'+license+'*/',bundle.outputFiles[0].text]
const modules=[source('score')+'\nconst create=(cv,mobile)=>Market.create(cv,mobile,null,'+read('src/market/stock.json')+'),track={song:waltz,length:songBeats*scores.length}',
 ...defs.map((code,i)=>code+'\nconst theme=place(),create=(cv,mobile)=>Market.create(cv,mobile,theme),track=arrangement(theme,'+audio(extras[i])+')')]
const shared=['view','sound','input','ui'].map(source)
function html(js){
 return read('src/page.html').replace('/*FONTS*/',()=>fonts).replace('/*SRC*/',()=>js.join('\n').replaceAll('</script','<\\/script'))
}
if(process.env.SPY_EXPORT){
 const dir=process.env.SPY_EXPORT+'/'
 w(dir+'rules.js',source('game'))
 modules.forEach((code,i)=>w(dir+layouts[i].key+'.js',code+'\nexport {create,track};export const preview='+JSON.stringify(thumbs[i])))
 w(dir+'base.html',html([...core,'const thumbs=[],MAPS=[],bootScene=/*BOOT*/','/*RULES*/',...shared,read('src/loop.part').split('Promise.allSettled')[0]]))
 w(dir+'layouts.json',JSON.stringify(layouts))
}else{
 const sceneData=modules.map(code=>'(()=>{'+code+';return {create,track}})()')
 const page=html([...core,'const thumbs='+JSON.stringify(thumbs),'const MAPS='+JSON.stringify(layouts),source('game'),...shared,'const scenes=['+sceneData.join(',')+']',read('src/loop.part')])
 for(const name of ['index.html','间谍过家家.html'])w(name,page)
}
