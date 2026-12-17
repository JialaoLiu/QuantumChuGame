import core from '../spy-demo/src/game.js'
import maps from '../spy-demo/layouts.json' with {type:'json'}
const N=+process.argv[2]||12
for(const coop of [false,true])for(let n=coop?1:2;n<=8;n++){
let wins=0,time=0,gas=0,wrong=0
for(let i=0;i<N;i++){
let s=i+7101
const r=()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296
const g=core.match(maps[i%maps.length],[],r,core.series(n,coop,r)[0])
while(!g.over)g.step(1/(+process.argv[3]||10))
wins+=g.over==='spy';time+=g.t;gas+=g.stats.gas;wrong+=g.stats.wrong
}
console.log(coop?'coop':'vs',n,wins,N,Math.round(time/N),gas,wrong)
}
