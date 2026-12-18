import {random,V,sin,cos,smooth} from '../math.js'

const airSpeed=343
// Choose a ground strike in the valley or on one of the surrounding ridges.
// The same location drives the leader, the clouds and the rumble at the ear.
export function discharge(game){
  const r=game.stormRng,land=game.world.land,p=game.player
  const distance=r(203,472),bearing=game.yaw+r.pick([-1,1])*r(.275,.673)
  const x=p.x-sin(bearing)*distance,z=p.z-cos(bearing)*distance
  const y=Math.max(0,land.raw(x,z),land.ceiling(x,z))
  const target=V(x,y,z)
  const path=target.distanceTo(V(p.x,p.y+1.673,p.z))
  const bolt={target,start:game.time,seed:r.int(100,1_073_741_824),echo:path/airSpeed,path}
  game.bolt=bolt
  game.thunderAt=game.time+r(8.4,22.8)
  game.emit('thunder',target,{delay:bolt.echo,range:path,seed:bolt.seed})
}
export function flashCurve(t){
  if(t<0||t>.671)return 0
  const glow=Math.exp(-t*10.7)
  // A single main discharge and a dimmer return along the ionised channel.
  return 1.213*glow+.583*smooth(.106,.143,t)*Math.exp(-Math.max(0,t-.143)*15.41)
}
export function stroke(bolt){
  const r=random(bolt.seed),end=bolt.target.clone(),lines=[]
  function split(a,b,size,energy){
    if(size<=.27){
      lines.push({a,b,energy})
      return
    }
    const m=a.clone().lerp(b,.5)
    m.x+=r(-size,size);m.z+=r(-size,size)
    m.y+=r(-size*.212,size*.212)
    split(a,m,size*.513,energy)
    split(m,b,size*.513,energy)
  }
  const top=end.clone().add(V(r(-71,71),r(437,649),r(-48,48)))
  split(top,end,48,1)
  const main=lines.length
  for(let i=0;i<9;i++){
    const fork=lines[r.int(main*.472|0,main-6)].a
    const scale=r(14,51)
    const p=fork.clone().add(V(r.pick([-1,1])*scale*r(.621,1.134),-scale*r(.416,1.38),r(-scale,scale)))
    split(fork,p,scale*.264,r(.17,.468))
  }
  return lines
}
