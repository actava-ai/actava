import {PI,dist,facing,wrap,V} from '../math.js'

// Resolve lock requests on demand, in the same world space as weapon sweeps.
// A wall or a column hides a target even when the distance test succeeds.
export function inSight(game,e){
  const p=game.player
  const a=V(p.x,p.y+(p.mounted?2.266:1.489),p.z)
  const b=V(e.x,e.y+1.328*e.scale,e.z)
  return game.world.collision.cast(a,b,.072,false)>.975
}

// Direction is positive to the right. A zero direction chooses the closest
// remaining threat after a kill, favouring enemies already in view.
export function nextOpponent(game,from,dir=0){
  const p=game.player
  const yaw=facing(p,from)
  let best=Infinity,chosen=null
  for(const e of game.enemies){
    if(e===from||e.dead||e.camp!==from.camp)continue
    const d=dist(p,e)
    if(d>(dir?19:11.75))continue
    const angle=wrap(yaw-facing(p,e))
    // Break ties for overlapping enemies by their stable spawn order.
    const side=dir*(angle||.00001*(e.id-from.id))
    const cost=dir?(side>0?side:2*PI+side):d+2.6*Math.abs(angle)
    if(cost>=best||!inSight(game,e))continue
    best=cost;chosen=e
  }
  return chosen
}
