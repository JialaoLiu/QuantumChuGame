import { MODES } from './board.js'
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync, unlinkSync, chmodSync } from 'node:fs'
import { join } from 'node:path'
import { bag } from './game.js'

const cards = [...bag].sort().join(',')
const fields = ['matchId','round','turn','turnOrder','boom','final','baseRent','pairDay','duelRound',
  'nextEvent','laserDay','forecast','omenTarget','eliminations','players','lots','pile','discard','shuffles','log']
const validName = /^[\w-]{1,24}$/

// Only capture settled boundaries. Never serialize timers, sockets or a pending shop.
export function checkpoint(g,opening=false) {
  if(g.stock.length)throw Error('Unsettled card offer')
  const data={opening,treaties:[...g.treaties]}
  for(const key of fields)data[key]=g[key]
  if(g.std)for(const key of ['reasonDecks','usedSpecials','recentRent'])data[key]=[...g[key]]
  return structuredClone(data)
}
export function restoreGame(g,data) {
  const {players,lots,turnOrder}=data
  if(players.length!==g.players.length || lots.length!==g.lots.length ||
    [...turnOrder].sort().join()!==g.turnOrder.join() || !turnOrder.includes(data.turn) ||
    !Number.isInteger(data.round) || data.round<1)throw Error('Invalid turn')
  const restored=players.map((p,i)=>{
    if(!Number.isSafeInteger(p.cash)||p.cash<0||!Array.isArray(p.items)||p.items.length>5)throw Error('Invalid balance')
    const heldSince=g.m.landmarks && Number.isInteger(p.heldSince) && p.heldSince>=1 && p.heldSince<=data.round ? p.heldSince : null
    return {...g.players[i],...p,i,name:g.players[i].name,heldSince}
  })
  const all=[...data.pile,...(data.discard??[]),...restored.flatMap(p=>p.items)]
  if(all.sort().join(',')!==cards)throw Error('Invalid card inventory')
  const titles=lots.map((t,i)=>{
    const lot={...g.lots[i],...t,i}
    // Old desert bonus squares had no deeds. Restore their new map definitions.
    if(g.mode==='dubai' && t.owner===-1 && t.type!==g.lots[i].type &&
        [107,108,109,110,112,115,122,124,128,129].includes(i)) Object.assign(lot,g.lots[i])
    if(!Number.isInteger(lot.owner)||lot.owner < -1||lot.owner>=players.length||
       !Array.isArray(lot.costs)||lot.costs.length!==(lot.owner<0?0:1+lot.level))throw Error('Invalid property')
    return lot
  })
  for(const key of fields)if(data[key]!=null)g[key]=data[key]
  g.players=restored
  if(g.duel && !g.pairDay && g.alive.length===2)g.pairDay=g.duel
  g.lots=titles
  g.trackLandmarks()
  if(!Array.isArray(g.log)||!Array.isArray(g.discard)||!Array.isArray(g.pile))throw Error('Invalid arrays')
  g.treaties=new Map(data.treaties??[])
  if(g.std){
    if(data.reasonDecks)g.reasonDecks=new Map(data.reasonDecks)
    g.usedSpecials=new Set(data.usedSpecials??[])
    g.recentRent=new Set(data.recentRent??[])
  }
}
export function storage(dir) {
  mkdirSync(dir,{recursive:true,mode:0o700})
  const file=id=>join(dir,'table-'+id+'.json')
  try{writeFileSync(join(dir,'.gitignore'),'*\n',{mode:0o600,flag:'wx'})}
  catch(e){if(e.code!=='EEXIST')throw e}
  function remove(id){
    try{unlinkSync(file(id))}catch(e){if(e.code!=='ENOENT')throw e}
  }
  function save(r){
    if((!r.seats.length && !r.roomName)||r.game?.phase?.kind==='end')return remove(r.id)
    const {id,mode,opening,stdRounds,fastTier,active,chat,autoPaused}=r
    const data={version:1,id,mode,roomName:r.roomName,isPrivate:r.isPrivate,opening,stdRounds,fastTier,active,chat,autoPaused,
      owner:r.seats.indexOf(r.owner),paused:!!r.game?.paused,
      seats:r.seats.map(s=>({name:s.name,look:s.look,bot:s.bot,client:s.client,pilot:!!s.pilot,evolved:!!s.evolved,strategic:!!s.strategic,
        expected:!!s.ws||!!s.expected,managed:!!r.game&&s.managed===r.game.matchId})),
      game:r.game?r.saved:null}
    const tmp=file(id)+'.tmp'
    writeFileSync(tmp,JSON.stringify(data),{mode:0o600,flush:true})
    chmodSync(tmp,0o600)
    renameSync(tmp,file(id))
  }
  function load(accept){
    for(const name of readdirSync(dir)){
      if(!name.startsWith('table-')||!name.endsWith('.json')||!validName.test(name.slice(6,-5)))continue
      const path=join(dir,name)
      try{
        const r=JSON.parse(readFileSync(path,'utf8'))
        if(r.version!==1||name!=='table-'+r.id+'.json'||!Object.hasOwn(MODES,r.mode)||
           !Array.isArray(r.seats)||(!r.seats.length&&!r.roomName)||r.seats.length>8||
           r.seats.some(s=>typeof s.name!=='string'||!Number.isInteger(s.look)||s.look<0||s.look>=8)||
           (r.chat&&!Array.isArray(r.chat)))throw Error('Invalid table')
        if(Date.now()-r.active>(r.seats.length?86400000:300000)){remove(r.id);continue}
        accept(r)
      }catch(e){
        console.error('Unreadable table',name,e.message)
        try{renameSync(path,path+'.bad-'+Date.now())}catch(err){console.error(err.message)}
      }
    }
  }
  return {save,load,remove}
}
