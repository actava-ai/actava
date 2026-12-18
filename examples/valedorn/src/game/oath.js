import {clearGate,raisePortcullis,northGate} from '../world/whitewatch.js'
import {vigil,king,bowl,brandTime,kindleTime} from '../watch.js'
import {V,facing,turn,damp,smooth} from '../math.js'
import {royalDye} from './stalls.js'
import {inNave,courtName} from '../court.js'

export const OATH='The Third Fire'
export const REGENT='Elowen · Lady Regent'
export const throneStep={name:courtName,x:32,z:-51.329}
export {vigil,king}
export const fireTitles=['An invitation','The valley','The tower','The summit','The duel','Homecoming','Completed']
export const oathStages=[
  {title:'Visit Elowen in the High Citadel',at:throneStep,story:'Ashwing is dead. A rider bearing Elowen’s seal has brought word from the citadel. Take the stone climb behind the Gilded Stag, turn through the gate at the top and enter the hall on foot.'},
  {title:'Light the beacon at the Old Stones',at:vigil[0],story:'Elowen’s brother swore to hold Whitewatch until three signal fires released him. Nine winters have passed. Carry the drakefire in your sword through the north gate. Find the first beacon among the standing stones.'},
  {title:'Light the beacon on Mount Rime',at:vigil[1],story:'A line of gold cuts through the frost. Follow the mountain road to the watchtower. The second beacon stands in the snow west of the broken rampart.'},
  {title:'Light the last beacon at Whitewatch',at:vigil[2],story:'The third beacon stands at the entrance to the king’s court, high above Mount Rime. Stock up on redwort and leave Rowan outside the court. The king will challenge whoever lights the fire.'},
  {title:'Break the White King’s oath',at:king,story:'Osric is bound to the pass. Parry his sword and strike when his guard breaks. When the sword strikes the ground, roll into the oncoming ring of ice.'},
  {title:'Return the ring to Elowen',at:throneStep,story:'The watch has ended. In the king’s place lies a ring, still warm. Ride back to the High Citadel and give it to his sister.'},
  {title:'The watch has ended',at:null,story:'For the first time in nine winters, the gate at Whitewatch stands open. The king’s oath ring rests on his sister’s hand. A perfect parry now restores eight health.'}
]

export function advanceOath(g,next){
  g.oath=next
  if(next===5)g.gateStart=g.time
  g.waypoint=null
  g.emit('oath',g.player,{stage:next})
  g.save()
}

export function meetRegent(g){
  const say=(text,accept,next,decline)=>g.speak(REGENT,text,accept,next,decline,g.regent)
  if(g.oath===5){
    say('The dent on the edge. I made that, trying to open a walnut when I was seven. He took the blame. You’ve carried him a long way, knight.', 'Give her the ring',()=>{
      g.reward(110,g.regent)
      g.player.hp=g.player.maxHp
      g.player.stamina=g.player.maxStamina
      g.tailored=true
      g.player.dye=royalDye
      advanceOath(g,6)
      say('Wear the colours of my house. Let every blow you turn give you a little of the life you brought back to these halls.', 'Take the oath')
    },'Keep it for now')
  }else if(g.oath===6){
    say('I had a letter from the first caravan to cross the pass. They found a swallow’s nest inside my brother’s helm. He would have liked that.', 'Farewell')
  }else if(g.oath){
    say('On a clear night I can see all three beacons from the east tower. Start at the Old Stones, then Mount Rime. Save Whitewatch for last. His oath will make him fight you.', 'Farewell')
  }else if(g.hunt===3){
    say('My brother Osric swore to hold the pass until three fires called him home. Nine winters ago an avalanche buried the signalmen. The king died at Whitewatch. He still guards it.', 'How can I release him?',()=>{
      say('Your blade carries Ashwing’s fire. Light the beacons at the Old Stones, Mount Rime and Whitewatch. When Osric draws his sword, stand your ground. Bring me his ring.', 'I’ll light the fires',()=>advanceOath(g,1),'Not yet')
    },'Take your leave')
  }else if(g.step===4){
    say('I heard the bell. It shook the glass in every window. Then that shadow passed over us. Hunt the drake for Ysra and come back to me. I have a use for its fire.', 'Farewell')
  }else{
    say('My father had this hall built so he could hear the watch bell through the open door. I would give a good deal to hear it again. Captain Ysra is in the market.', 'Farewell')
  }
}

export function oathPrompt(g){
  const p=g.player
  if(!p.action&&!p.reach&&p.shield<.21&&canKindle(g))return {id:'beacon',label:'Light the beacon'}
  if(inNave(p)&&p.z<g.regent.z&&g.spot(g.regent,4.46)){
    return {id:'audience',label:g.oath===5?'Return Osric’s ring':'Speak to Elowen'}
  }
  return null
}

export function canKindle(g){
  const site=vigil[g.oath-1]
  if(g.hunt!==3||!site||!g.spot(site,g.player.mounted?5.17:3.61))return false
  const p=g.player
  const from=V(p.x,p.y+1.64,p.z)
  const end=V(site.x,g.world.land.floor(site.x,site.z)+bowl,site.z)
  end.lerp(from,.991/end.distanceTo(from))
  return g.world.collision.cast(from,end,.041,false)>.986
}
export function kindle(g){
  const p=g.player
  if(p.mounted||p.kindling||g.inCombat||!canKindle(g))return
  p.kindling={slot:g.oath-1,t:0,yaw:facing(p,vigil[g.oath-1])}
  p.speed=p.vx=p.vz=0
  g.target=g.recall=g.queued=null
  if(p.stowed)g.emit('sword',p,{draw:true})
  p.stowed=false
  g.emit('raise',p)
}
export function tendSignal(g,dt){
  const p=g.player,c=p.kindling
  if(!c)return false
  const t=c.t
  c.t+=dt
  p.yaw=turn(p.yaw,c.yaw,12.,dt)
  p.moving=damp(p.moving,0,16.,dt)
  p.shield=damp(p.shield,0,22.,dt)
  p.sheath=Math.max(0,p.sheath-4.96*dt)
  g.ctx=null
  if(t<brandTime&&c.t>=brandTime){
    const site=g.world.beacons[c.slot]
    g.emit('signal',site,{slot:c.slot})
    advanceOath(g,c.slot+2)
  }
  if(c.t>=kindleTime){
    p.kindling=null
    g.ctx=g.context()
  }
  return true
}


export function syncGate(g,stage=g.oath){
  const elapsed=stage<5?0:g.time-(g.gateStart??-10.)
  const height=clearGate*smooth(.623,4.739,elapsed)
  const prev=g.world.northGate?.lift||0
  if(height>prev&&prev<=.00001)g.emit('unbar',{...northGate,y:g.world.land.floor(northGate.x,northGate.z)+3.86})
  if(height>=clearGate&&prev>0&&prev<clearGate)g.emit('latch',{...northGate,y:g.world.land.floor(northGate.x,northGate.z)+7.3})
  raisePortcullis(g,height)
}
