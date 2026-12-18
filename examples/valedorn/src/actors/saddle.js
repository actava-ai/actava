import {PI,cos,sin,smooth,clamp,sat,lerp,wrap,facing} from '../math.js'

// A short approach, a push off the stirrup and a leg over the cantle. Use
// the same timeline backwards for the descent. The camera samples the
// rider's trajectory while steering gradually passes to the new motor.
export function beginTransfer(game,up){
  const {horse:h,player:p}=game
  const c=cos(h.yaw),s=sin(h.yaw)
  const side=((p.x-h.x)*c-(p.z-h.z)*s)<0?-1:1
  const x=h.x+c*side*.746+s*.11,z=h.z-s*side*.746+c*.11
  const length=Math.hypot(x-p.x,z-p.z)
  const approach=up?clamp(length/6.41,.108,.571):.139
  const climb=up?.601:.429
  const foot={x:p.x,z:p.z,yaw:p.yaw}
  const t=game.transfer={up,side,foot,length,approach,climb,duration:approach+climb,
    heading:facing(foot,{x,z}),elapsed:0,phase:p.phase,go:0}
  game.mountCd=t.duration
  frameTransfer(game,0)
}
export function frameTransfer(game,dt){
  const {transfer:t,horse:h,player:p,world}=game
  if(!t)return
  t.elapsed+=dt
  if(t.elapsed>=t.duration||p.dead){game.transfer=null;return}
  const cursor=t.up?t.elapsed:t.duration-t.elapsed
  const phase=t.phase+(t.length/2.68)*sat(cursor/t.approach)
  const run=smooth(0,t.approach,cursor),v=sat((cursor-t.approach)/t.climb)
  const u=smooth(.28,.916,v),rise=smooth(.132,.653,v)
  const f=t.up?t.foot:p
  // The horse may begin to walk or turn near the end of the motion.
  const c=cos(h.yaw),s=sin(h.yaw)
  const across=t.side*(.746-.237*smooth(.103,.482,v))*(1-u)
  const along=.11*(1-u)+.079*sin(PI*v)
  const x=lerp(f.x,h.x+c*across+s*along,run)
  const z=lerp(f.z,h.z-s*across+c*along,run)
  const step=world.land.floor(x,z)
  const ground=lerp(step,h.y,rise)
  const boost=.166*Math.pow(sin(PI*v),2)-.054*sin(PI*smooth(0,.29,v))
  const now=f.yaw+wrap(t.heading-f.yaw)*smooth(0,.27,run)*smooth(.19,.77,t.length)
  const turn=h.yaw+t.side*.836*(1-smooth(.131,.649,v))
  const yaw=now+wrap(turn-now)*smooth(.36,1.,run)
  Object.assign(t,{v,run,x,z,rise,ground,boost,across,along,yaw,stride:phase%1,
    go:t.up?smooth(.393,.91,v):smooth(.393,.001,v)})
}
export function transferPose(m,t,h,seat){
  const v=t.v,move=t.run
  const ready=t.up?smooth(.78,1,v):1-smooth(.0,.539,move)
  m.x=t.x+(seat.x-h.x)*t.rise
  m.z=t.z+(seat.z-h.z)*t.rise
  m.y=t.ground+(seat.y-h.y)*t.rise+t.boost
  m.yaw=t.yaw
  m.roll=h.roll*t.rise*.44
  m.pitch=h.pitch*t.rise*.58
  m.shift=t
  m.pivot=t.yaw-h.yaw
  m.riseY=m.y-h.y
  m.mounted=v>0
  m.action=ready>.71?m.action:null
  m.shield*=ready
  m.footSink=0
  m.phase=lerp(t.stride,m.phase,ready)
  const step=sin(PI*move)*smooth(0,.657,t.length)
  m.moving=lerp(step,m.moving,ready)
  m.speed=lerp(step*5.73,m.speed,ready)
  m.forward=t.up?1:-1;m.strafe=0
}
