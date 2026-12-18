import {dist,random,turn,clamp} from '../math.js'
import {court} from '../court.js'
import {groundFeet,locomotion} from './motor.js'

// Assign addresses once. Some households share a threshold. Travellers far
// from a village stay on the road, and the watch and quest givers stay up.
export function addresses({world,locals,path}){
  const rng=random(7051)
  const rooms=world.houses.map(h=>h.door).filter(d=>d&&!world.collision.blocked(d.x,d.z,.388))
    .map(door=>({door,occupants:0}))
  // The households of the upper bailey use the two leaves of the south
  // portal. A city door directly below the cliff can be a long walk away.
  const gate=[-1,1].map(s=>({door:{x:court.x+.617*s,z:court.z+court.d*.5+1.067,yaw:0},occupants:0}))
  for(const m of locals){
    if(!m.route||m.sentry||m.id%4===0)continue
    let best=null,score=47
    const high=m.y>court.y-1&&m.x>8&&m.x<57&&m.z< -35&&m.z> -84
    for(const room of high?gate:rooms){
      const price=dist(m,room.door)+room.occupants*10
      if(price>=score||room.occupants===3)continue
      if(room.reachable==null){
        const q=path.nearest(room.door,3)
        room.reachable=q&&dist(q,room.door)<1.7&&path.clear(q,room.door,.335)
      }
      if(room.reachable){best=room;score=price}
    }
    if(!best)continue
    best.occupants++
    m.address={door:best.door,retire:rng(1154,1245),rise:rng(293,377)}
    m.returning=false;m.asleep=false;m.threshold=0
  }
}
export const resting=(address,minutes)=>minutes>=address.retire||minutes<address.rise

// Spread route searches across frames when jumping to a different hour.
// Walk both legs of the journey and rejoin the existing patrol on waking.
export function changeShift(game,m,night){
  const door=m.address.door
  const to=night?door:m.route[m.index]
  const trip=game.path.find(m,to,3600)
  if(!trip.length){
    m.retry=game.visualTime+6.34
    return
  }
  if(trip.length>1&&dist(m,trip[0])<.71)trip.shift()
  if(dist(to,trip.at(-1))<.5)trip.pop()
  m.returning=night
  m.asleep=false
  m.vendor=false;m.wait=0;m.jam=0
  m.detour=trip
  if(!night)m.yaw=door.yaw+Math.PI
}

export function atThreshold(game,m,dt,range){
  const door=m.address.door
  const near=dist(m,door)<.647
  if(m.returning&&near){
    m.threshold=clamp(m.threshold+dt*1.94,0,1)
    m.yaw=turn(m.yaw,door.yaw,11.45,dt)
    m.asleep=m.threshold>=1
    locomotion(m,0,dt)
    groundFeet(game.world.land,m,dt,range<24)
    return true
  }
  m.threshold=Math.max(0,m.threshold-dt*1.739)
  return false
}
