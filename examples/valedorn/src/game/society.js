import {dist,clamp,V} from '../math.js'
import {residents,runners,residentIds} from '../voice/people.js'
import {phase,skies,interact,places} from '../voice/scene.js'
import {localWeather} from '../world/snowfall.js'

// Per-save bits record actions in the simulation. Nothing a model says is a write.
export const MET=1,SALE=2,STARTLED=4,HEARD=8,TOLD=16
export const WAITING=1,CARRIED=2,DELIVERED=3,DECLINED=4
const bit=(n,mask)=>n&mask?1:0
const secondHandLife=540

// Persist time remaining instead of a frame or an absolute clock. A reload
// cannot rewind a rumour. First-hand recollections stay with the witness.
export function savedSociety(g){
  const reports={}
  for(const [who,{from,until}] of Object.entries(g.reports)){
    if(until>g.time)reports[who]=[from,Math.ceil(until-g.time)]
  }
  return {facts:g.memories,bread:g.bread,reports}
}
export function resetSociety(g,data){
  g.memories=Object.create(null)
  g.reports=Object.create(null)
  g.marketWords=null
  g.nextExchange=0
  g.spokenAt=Object.create(null)
  if(data?.facts&&typeof data.facts==='object'){
    for(const [id,bits] of Object.entries(data.facts)){
      if(Object.hasOwn(residents,id)&&Number.isInteger(bits)&&bits>0&&bits<32)g.memories[id]=bits
    }
  }
  g.bread={state:0,carrier:null}
  g.lastDeath=0
  if(g.step!==4)return
  const {state,carrier}=data?.bread||{}
  if([WAITING,DECLINED].includes(state))g.bread.state=state
  if([CARRIED,DELIVERED].includes(state)&&runners.includes(carrier))g.bread={state,carrier}
  for(const [who,pair] of Object.entries(data?.reports||{})){
    if(!Array.isArray(pair))continue
    const [from,ttl]=pair
    if(!Object.hasOwn(residents,who)||!Object.hasOwn(residents,from)||from===who)continue
    if(!(g.memories[who]&TOLD)||!(g.memories[from]&HEARD)||!Number.isSafeInteger(ttl)||ttl<1||ttl>secondHandLife)continue
    g.reports[who]={from,until:g.time+ttl}
  }
  // Legacy saves predate witness flags.
  if(!data?.facts)recordBell(g)
}
export function remember(g,m,bits){
  if(!m?.uid||!g.memories)return
  g.memories[m.uid]=(g.memories[m.uid]||0)|bits
}
export function recordBell(g){
  for(const m of g.locals)if(!m.asleep&&Math.hypot(m.x+8.47,m.z)<28)remember(g,m,HEARD)
}
export function decideBread(g,send){
  if(g.step!==4||g.bread.state!==0||g.dialog?.person?.uid!=='mara'||!g.dialog.voice||g.dialog.connected)return false
  g.bread.state=send?WAITING:DECLINED
  remember(g,g.dialog.person,MET)
  g.save()
  return true
}
export function afterHours(g){
  return g.locals.filter(m=>runners.includes(m.uid)).every(m=>m.asleep||m.returning||m.threshold)
}
// Distinguish what the player can see from what each participant can confirm.
export function errand(g){
  if(g.step!==4||g.bread.state===DECLINED)return 0
  if(g.bread.state===0)return 5
  if(g.bread.state===WAITING&&afterHours(g))return 4
  if(g.bread.state===CARRIED)return 6+runners.indexOf(g.bread.carrier)
  return g.bread.state
}
export function orderAt(g,m){
  const {state,carrier}=g.bread
  if(m.uid==='mara'&&g.step===4)return state===WAITING&&afterHours(g)?6:[1,2,3,3,5][state]
  if(m.uid==='bran'&&state===DELIVERED)return 4
  if(m.uid===carrier)return state===CARRIED?3:4
  return 0
}
export function exchangeNews(g,seller,m){
  const a=g.memories[seller.uid]||0,b=g.memories[m.uid]||0
  // One hop from a witness, never a chain of increasingly certain rumours.
  const tell=(from,to)=>{
    remember(g,to,TOLD)
    g.reports[to.uid]={from:from.uid,until:g.time+secondHandLife}
  }
  if((a&HEARD)&&!(b&(TOLD|HEARD)))tell(seller,m)
  if((b&HEARD)&&!(a&(TOLD|HEARD)))tell(m,seller)
  const order=g.bread
  if(seller.uid==='mara'&&order.state===WAITING&&runners.includes(m.uid)){
    order.state=CARRIED
    order.carrier=m.uid
    g.save()
    g.notice('Follow '+residents[m.uid].name+' to Bran’s bakery.')
  }else if(seller.uid==='bran'&&order.state===CARRIED&&m.uid===order.carrier){
    order.state=DELIVERED
    g.save()
    g.notice('Bran set aside a loaf for the night watch.',true)
  }
}
export function runsErrand(g,m){
  return (g.bread.state===CARRIED?g.bread.carrier===m.uid:g.bread.state===WAITING&&runners.includes(m.uid))
}
export function focusedResident(g,yaw){
  const p=g.player
  if(p.mounted||p.dead||g.inCombat||g.rest||g.transfer||p.kindling||g.vision)return null
  if(g.dialog?.person?.uid)return g.dialog.person
  let best=null,score=-Infinity
  const u=-Math.sin(yaw),v=-Math.cos(yaw)
  const eye=V(p.x,p.y+1.53,p.z)
  for(const m of g.locals){
    if(m.asleep||m.alarm||m.threshold||Math.abs(m.y-p.y)>1.76)continue
    const d=dist(m,p)
    if(d>4.35||d<.18)continue
    const dot=((m.x-p.x)*u+(m.z-p.z)*v)/d
    if(dot<(d<1.32?.05:.54))continue
    // Prefer the character directly in the reticle even in a busy queue.
    const counter=m.trade!=null||m.regent||m.smith||m===g.host
    if(m.trade!=null&&((m.x-p.x)*Math.sin(m.yaw)+(m.z-p.z)*Math.cos(m.yaw))/d<.54)continue
    const q=dot*4.1-d*.174+(counter&&dot>.89?.29:0)
    if(q<=score)continue
    const head=V(m.x,m.y+(m.seated?1.21:m.regent?1.44:1.57)*m.scale,m.z)
    const seat=m.trade!=null?'stall':m.regent?'seat':m.smith?'farrier':null
    if(g.world.collision.cast(eye,head,.04,false,false,seat)<.957)continue
    best=m;score=q
  }
  return best
}
const sector=(p,to)=>(Math.round(Math.atan2(to.x-p.x,p.z-to.z)*4/Math.PI)+8)%8
export function questGoal(g){
  if(g.step===4&&g.hunt===0)return g.ysra.home
  if(g.hunt===3&&g.oath===0)return {x:32,z:-51.329}
  return g.quest.at
}
function currentPlace(g,m){
  if(!m||dist(g.player,m)<6)return places.indexOf(g.region)
  return -1
}
export function scenePacket(g,m=null,pad=false){
  const p=g.player
  const common={place:currentPlace(g,m),minute:Math.floor(g.minutes)%1440,sky:Math.max(0,skies.indexOf(localWeather(p,g.weather)||g.weather))}
  if(m){
    const who=m.uid,flags=g.memories[who]||0
    const doing=m.returning?1:m.buyer?2:m.skipAside>0?3:m.seated?5:g.bread.carrier===who&&g.bread.state===CARRIED?6:m.sentry?7:m.watch>.1?8:0
    const report=g.reports[who]
    const state={...common,who,doing,met:bit(flags,MET),sale:bit(flags,SALE),scare:bit(flags,STARTLED),bell:flags&HEARD?1:report?.until>g.time?2:0}
    if(state.bell===2)state.source=residentIds.indexOf(report.from)
    if(m.address){
      state.rise=Math.floor(m.address.rise)
      state.retire=Math.floor(m.address.retire)
    }
    if(m.captain||m.regent)state.stage=phase(g)
    if(['mara','bran',...runners].includes(who))state.note=orderAt(g,m)
    return state
  }
  const to=questGoal(g),bag=g.inventory
  let seen=0
  for(const site of g.discoveries)seen|=1<<site
  const path=to&&dist(p,to)>5?g.path.find(p,to,12000):[]
  const start=path.find(w=>dist(p,w)>4)
  const pinned=g.waypoint&&(!to||dist(g.waypoint,to)>1)
  const pin=pinned?places.indexOf(g.waypoint.name):-1
  return {...common,who:'system',stage:phase(g),left:g.remaining,pad:+pad,mounted:+p.mounted,combat:+!!g.inCombat,
    hp:Math.max(1,Math.ceil(p.hp)),maxHp:p.maxHp,stamina:clamp(Math.ceil(p.stamina),0,p.maxStamina),maxStamina:p.maxStamina,
    silver:bag.coin,flasks:bag.tonic,sprig:g.picked.size%2,edge:bag.edge,pin:pinned&&pin<0?-2:pin,
    distance:to?Math.round(dist(p,to)):0,direction:to?sector(p,to):0,turn:start?sector(p,start):8,
    seen,lit:+!!g.lit,stowed:+!!p.stowed,cloak:p.dye,tailor:+!!g.tailored,
    horseRange:p.mounted?0:Math.round(dist(p,g.horse)),horseBearing:sector(p,g.horse),
    death:g.lastDeath||0,order:errand(g),action:Math.max(0,interact.indexOf(g.context()?.id))}
}
