// One character per eighth note, lower case starts at C5. A dash sustains.
const pitches={G:67,A:69,B:71,c:72,d:74,e:76,f:77,g:79,h:80,a:81,b:83,k:84,l:86,q:82,s:78,H:68,Q:70,F:65,E:64,D:62,C:60}
const harmony={
 a:[45,60,64,69],d:[50,62,65,69],E:[40,59,64,68],F:[41,60,65,69],
 G:[43,59,62,67],C:[48,60,64,67],e:[40,59,64,67],A:[45,61,64,67],
 D:[50,62,66,69],B:[46,62,65,70],g:[43,58,62,67],S:[48,58,64,67]
}
// The final eight bars lead into the next key, including the turn back to A minor.
const parts=[
 [
 'adEaFGCE ....EA A-c-e- B-H-E- A---.. A-c-f- B-d-g- e--dc. B---..',
 'adEaFGCE e---c. d---f. e---B. c---.. f---a. g---d. e---g. h---e.',
 'aFdGCeEa a--geg f.edc. d-f-a. g--dB. c-e-g. b--ag. h-e-B. A---..',
 'adEaFGCE e.ddc. d.A.df e.d.B. ceA-c. f.efa. g.fed. e.dcg. h--be.',
 'CeFGadGE g--eg. b.ag.. a--gf. g--dB. A.ceg. f-edA. B.d.g. e---..',
 'FdGeFaEE c--Af. d---A. B-G-d- e---B. c--Ae. A-c-e- h--ge. B---..',
 'aGFCdEaE A.Bcd. B.cde. c.def. e--gc. d-f-ed B-H-E. A-c-e. B..de.',
 'adEaFGCG e---c. d-ef-a e--dB. c--BA. f--ga. g-f-d. e---c. B-d-f.'
 ],[
 'CGaFdGCG c.e.g. d--BG. A--ce. f--ec. d-f-A. B---d. c--GE. G...AB',
 'CGaFdGCG c.gec. B--dG. A.ecA. G-A-c. d.fa.f g.d.B. c-edc. B---..',
 'CeFaDGGC g-a-g. e---B. f-g-a. e--cA. d-s-a. b--ag. d.B.G. c---..',
 'aGeFdGCG A.B.ce d--BG. e.g.be a-g-f. A.c.df g-f-d. e.c.G. B..AB.',
 'FGCeFaDG f---A. g---B. g--ec. B---G. A-c-f. e--cA. s-edA. B---..',
 'CeFaDGGC e-g-k. b.g.e. a--gf. e.c.A. d-s-a. b.agd. B-d-f. e---..',
 'CGaFdGCG c..dge d--BG. A--Bce f.e.c. d.effa g..fed e--dc. B.G.AB',
 'CGaFdGCS k--ge. g--dB. e.c.A. c.A.F. A-d-f. B-d-f. e--dc. Q-G-E.'
 ],[
 'FCdBgSFS A-c-f. e--cG. A--df. q---.. g-d-Q. G-c-e. f--cA. G---..',
 'FCdBgSFS f-afc. e--dc. d-f-a. q.a.f. g--dQ. c.d.e. f-c-A. G---..',
 'BdFgCSFF d--fQ. A--df. a-g-f. d--gQ. c.e.g. q-g-e. f--ec. A---..',
 'dBgSFdCS A.d.fd Q.d.fd G.Q.d. e--dc. A.cfag f.d.A. G.c.e. g--eq.',
 'FgCSBdSF a---f. g---d. e-g-k. q---g. f--dQ. A--df. e--dc. A---..',
 'BgdAFgSF Q--df. g--dQ. A.c.da g-e-A. f--ec. d--QG. e--dc. A---..',
 'FCdBgSFS f--gaf e.g.c. d.e.fa q--af. g.q.gd e--gc. f.A.c. Q-G-E.',
 'FBgSCdEE f--ac. d--fQ. G-Q-d. e--dc. G-c-e. f-d-A. B-e-h. e--dB.'
 ]
]
// Phrase, lead, accompaniment, dynamics. A second voice answers in open spaces.
const orchestration=[
 [0,'harp',0,.76],[1,'reed',1,1],[2,'wind',2,.93],[3,'wood',3,1],
 [4,'reed',2,.93],[5,'harp',0,.78],[6,'wind',3,.98],[1,'wood',4,.95],
 [2,'reed',1,.9],[5,'wind',5,.64],[4,'harp',5,.77],[3,'reed',2,1],
 [6,'wood',4,.94],[2,'wind',1,.94],[4,'wood',3,1],[6,'reed',4,.96],
 [1,'wind',2,.92],[7,'harp',1,.81]
]
const scores=parts.map((piece,i)=>orchestration.flatMap(([section,lead,style,volume],j)=>{
 const [chords,...lines]=piece[section].split(' ')
 const voice=lead==='harp'?lead:['reed','wind','wood'][(['reed','wind','wood'].indexOf(lead)+i)%3]
 return lines.map((line,k)=>({line,chord:harmony[chords[k]],voice,style,volume:volume*(k===7?.86:1),section:j}))
}))
const songBeats=scores[0].length*3
function waltz(t,index,beatLength,level){
 const piece=Math.floor(index/songBeats)%scores.length
 const {line,chord,voice,style,volume,section}=scores[piece][Math.floor(index%songBeats/3)]
 const b=index%3,bar=Math.floor(index/3),v=volume*level
 function note(key,n,gain,delay=0,duration=2){
  playSample(key,n,v*gain,t+delay,duration,musicBus)
 }
 if(!b&&style!==5)note('bass',chord[0],.105)
 if(style===5||style===0){
  note('harp',chord[1+b],.043,.009)
 }else if(b){
  const second=b===2,soft=second?.78:1
  if(style===2||style===4){
   note('harp',chord[b],.045*soft)
   note('harp',chord[3],.038*soft,beatLength*.5)
  }else{
   note('pluck',chord[1],.043*soft,.005)
   note('pluck',chord[second?2:3],.055*soft,.014)
  }
 }
 if(style===3&&b===2&&bar%2)note('wood',chord[3],.042,beatLength*.5)
 if(style===4&&b===0&&bar%2===0)note('bell',chord[3]+12,.023)
 for(let i=b*2;i<b*2+2;i++){
  const n=pitches[line[i]]
  if(!n)continue
  let len=1
  while(line[i+len]==='-')len++
  const delay=(i%2?.52:0)*beatLength+(bar%3)*.003
  const short=voice==='reed'||voice==='wind'
  const duration=short?Math.max(.19,beatLength*len*.48):1.3
  const amp=({harp:.119,reed:.061,wind:.064,wood:.098})[voice]
  note(voice,n,amp*(i===0?1:i%2?.74:.89),delay,duration)
  if(style===4&&i===0)note('pluck',n-12,.052,.014)
  if(section===16&&i===0)note('harp',n-12,.046,.008)
 }
 if((style===2||style===3)&&b===2&&line.endsWith('..'))note('pluck',chord[3],.052,.018)
}
