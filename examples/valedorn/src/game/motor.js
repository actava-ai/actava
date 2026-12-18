import {V,pose,PI,TAU,min,max,sat,hypot,atan2,sin,cos,clamp,damp,turn,wrap,smooth,lerp,dist,facing} from '../math.js'

import {rhythm,footprints} from '../actors/hoofbeats.js'
import {strideLength,stepFor} from '../actors/gait.js'

const planL={},planR={}
export function actor(land,role,x,z,yaw=0,options={}){
  const mounted=role==='mount'
  return {
    role,x,z,y:land.floor(x,z),yaw,phase:.14,speed:0,vx:0,vz:0,sway:0,pitch:0,roll:0,
    shield:0,moving:0,strafe:0,forward:1,action:null,mounted:false,dead:false,deadTime:0,
    radius:mounted?.661:.349,scale:1,feet:{L:0,R:0},...options
  }
}
export const outdoors=(x,z)=>Math.abs(x)>80||z>39||z< -103
const tar=V()
export function walkable(land,x,z){
  if(Math.abs(x)>443||Math.abs(z)>443)return false
  if(land.bridge(x,z)||land.landing(x,z))return true
  return land.raw(x,z)>-.52&&land.slope(x,z)<1.13
}
function resolveStep(world,m,dx,dz,r,h) {
  const land=world.land
  const x=clamp(m.x+dx,-443,443),z=clamp(m.z+dz,-443,443)
  const height=land.floor(m.x,m.z)
  tar.set(x,height,z)
  // Opposing stones can push a wide body back and forth when it tries
  // to squeeze through a narrow opening. Reject any unresolved overlap
  // from an otherwise clear starting point, including at gallop speed.
  const short=Math.max(.001,r-.0001)
  const unresolved=()=>world.collision.push(tar,r,h)&&
    world.collision.blocked(tar.x,tar.z,short,height,h)&&
    !world.collision.blocked(m.x,m.z,short,height,h)
  if(unresolved())return
  const y=land.floor(tar.x,tar.z)
  const vlen=hypot(tar.x-m.x,tar.z-m.z)
  const dy=y-height
  const limit=Math.max(.078,vlen*1.15)
  if(y<-.52||dy>limit||dy< -limit*1.55){
    // Project the intended velocity onto the bank, permitting a natural slide.
    const u=land.floor(m.x+.21,m.z)-land.floor(m.x-.21,m.z)
    const v=land.floor(m.x,m.z+.21)-land.floor(m.x,m.z-.21)
    const normal=(dx*u+dz*v)/(u*u+v*v+.00001)
    tar.set(m.x+dx-u*normal,height,m.z+dz-v*normal)
    if(unresolved())return
    const q=land.floor(tar.x,tar.z)
    if(q<-.51||Math.abs(q-height)>limit)return
  }
  m.x=tar.x;m.z=tar.z
}
export function move(world,m,dx,dz,r=m.radius,h=1.84) {
  const len=hypot(dx,dz)
  if(len<.00001)return 0
  const startX=m.x,startZ=m.z
  const steps=Math.ceil(len/.16)
  for(let i=0;i<steps;i++)resolveStep(world,m,dx/steps,dz/steps,r,h)
  return hypot(m.x-startX,m.z-startZ)
}
export function localGround(land,m,u,v) {
  const c=cos(m.yaw),s=sin(m.yaw)
  const x=m.x+c*u+s*v,z=m.z-s*u+c*v
  return land.support?land.support(x,z):land.floor(x,z)
}
export function groundFeet(land,m,dt,accurate=true) {
  const y=land.floor(m.x,m.z)
  m.y=y
  if(!accurate)return
  const stand=m.moving||0
  const a=cos(m.phase*TAU)
  const combatant=m.role!=='villager'
  if(combatant){stepFor(m,-1,planL);stepFor(m,1,planR)}
  const slopeL=localGround(land,m,combatant?planL.x:-.172,combatant?planL.z:lerp(-.093,-a*.32,stand))-y
  const slopeR=localGround(land,m,combatant?planR.x:.172,combatant?planR.z:lerp(.098,a*.32,stand))-y
  const sink=clamp(-min(slopeL,slopeR),0,.133)
  m.footSink=damp(m.footSink||0,sink,27,dt)
  m.feet.L=damp(m.feet.L,clamp(slopeL+sink,0,.217),29,dt)
  m.feet.R=damp(m.feet.R,clamp(slopeR+sink,0,.217),29,dt)
}
export function groundMount(land,m,dt,emit) {
  const front=localGround(land,m,0,-.662),back=localGround(land,m,0,.687)
  const pitch=clamp(Math.atan((front-back)/1.349),-.488,.488)
  const roll=clamp(Math.atan((localGround(land,m,.21,0)-localGround(land,m,-.21,0))/.42),-.284,.284)
  const base=(front+back)*.5
  const k=m.first?1:1-Math.exp(-dt*15)
  m.pitch=lerp(m.pitch,pitch,k);m.roll=lerp(m.roll,roll*.76,k)
  m.y=base+clamp((m.y-base)*(1-k),-.025,.025)
  footprints(land,m,localGround,emit)
  m.travel=0
  m.first=false
}
export function locomotion(m,travel,dt,emit,dx=0,dz=0) {
  const horse=m.role==='mount'
  const previous=m.phase
  m.speed=damp(m.speed,travel/dt,19,dt)
  m.moving=damp(m.moving,Math.min(1,m.speed/(horse?2.83:1.42)),19,dt)
  const fighter=m.role==='hero'||m.role==='raider'||m.role==='sovereign'
  if(fighter){
    const norm=Math.hypot(dx,dz)
    if(norm>.0001){
      m.strafe=damp(m.strafe,(cos(m.yaw)*dx-sin(m.yaw)*dz)/norm,21,dt)
      m.forward=damp(m.forward,-(sin(m.yaw)*dx+cos(m.yaw)*dz)/norm,21,dt)
    }
  }
  const beat=horse?rhythm(m):null
  const stride=horse?beat.length:
    fighter?strideLength(m):lerp(1.41,3.69,smooth(1.6,7.74,m.speed))
  m.phase=(previous+travel/stride)%1
  if(horse)m.travel=travel
  else if(emit&&Math.floor(m.phase*2)!==Math.floor(previous*2))emit('step',m)
}
export function direction(keys,yaw) {
  const right=keys.axis('right','left'),f=keys.axis('forward','back')
  const magnitude=Math.min(1,hypot(right,f))
  const l=magnitude?hypot(right,f):1
  const x=(cos(yaw)*right-sin(yaw)*f)/l,z=(-sin(yaw)*right-cos(yaw)*f)/l
  return {x,z,moving:!!magnitude,magnitude,yaw:atan2(-x,-z)}
}
export function movePlayer(game,input,dt) {
  const {world,player:p,horse:h}=game
  const dir=direction(input,game.yaw)
  const swing=p.action
  const before=p.yaw
  const dash=input.down('sprint')&&dir.magnitude>.39&&p.stamina>0&&p.shield<.08&&!p.wind
  let travel=0
  const go=game.transfer?.go??1
  if(p.mounted){
    const rate=(input.down('walk')?2.36:dash?14.58:7.15)*go*dir.magnitude
    const turnRate=smooth(0,10,h.speed)
    if(dir.moving&&go>0){
      const gap=wrap(dir.yaw-h.yaw)
      h.yaw=wrap(h.yaw+clamp(gap,-dt*(5.39-2.72*turnRate),dt*(5.39-2.72*turnRate)))
    }
    const grip=Math.max(.076,cos(wrap(h.yaw-dir.yaw)))
    h.pace=damp(h.pace||0,dir.moving?rate*grip:0,dir.moving?4.2:6.2,dt)
    travel=move(world,h,-sin(h.yaw)*h.pace*dt,-cos(h.yaw)*h.pace*dt,h.radius,2.97)
    if(dash)game.exert(4.7*dt*go*dir.magnitude)
    locomotion(h,travel,dt)
    groundMount(world.land,h,dt,game.emit)
    p.x=h.x;p.y=h.y;p.z=h.z;p.yaw=h.yaw;p.speed=h.speed;p.moving=h.moving;p.phase=h.phase
  }else{
    const dodge=swing?.type==='dodge'
    const attack=['strike','heavy'].includes(swing?.type)
    let speed=input.down('walk')?1.62:dash?7.26:4.11
    if(!dir.moving)speed=0
    speed*=go*dir.magnitude
    if(p.shield>.16)speed*=.47
    if(game.target)speed*=.83
    if(swing?.type==='stagger'||p.dead)speed=0
    if(attack)speed*=.26
    if(dodge){
      const t=swing.t/swing.duration
      const burst=1.31+8.2*sin(Math.PI*t)
      p.vx=swing.dx*burst;p.vz=swing.dz*burst
    } else{
      const response=dir.moving?22:32
      p.vx=damp(p.vx,dir.x*speed,response,dt)
      p.vz=damp(p.vz,dir.z*speed,response,dt)
    }
    if(p.reach&&!dir.moving&&!swing&&p.shield<.1&&p.reach.t<.303){
      // A short step closes the gap to the stem. Movement or a combat
      // action takes priority immediately, as with any other contextual pose.
      const sprig=world.redwort[p.reach.slot]
      const dx=sprig.x-p.x,dz=sprig.z-p.z,d=Math.hypot(dx,dz)
      if(d>.896){
        const s=Math.min(3.49,(d-.859)*13.9)/d
        p.vx=dx*s;p.vz=dz*s
      }
    }
    if(attack&&swing.t<swing.duration*.58){
      const t=swing.t/swing.duration
      const push=(swing.type==='heavy'?2.58:2.04)*sin(PI*t/.58)
      p.vx-=sin(p.yaw)*push*dt*20;p.vz-=cos(p.yaw)*push*dt*20
    }
    const aim=game.target?facing(p,game.target):dir.yaw
    if(!dodge&&!attack&&!p.dead){
      if(p.shield>.16){
        if(!p.guardTarget)p.yaw=turn(p.yaw,game.yaw,16,dt)
      }else if(game.target||dir.moving)p.yaw=turn(p.yaw,aim,18,dt)
    }
    if(dash&&!swing)game.exert(7.45*dt*go*dir.magnitude)
    const fromX=p.x,fromZ=p.z
    travel=move(world,p,p.vx*dt,p.vz*dt)
    separate(world,p,h,.963)
    if(game.oath===4&&game.king.visible&&!game.king.dead)separate(world,p,game.king,.961)
    for(const e of game.enemies)if(!e.dead)separate(world,p,e,.724)
    for(const e of game.locals)separate(world,p,e,.583)
    locomotion(p,travel,dt,dodge?null:game.emit,p.x-fromX,p.z-fromZ)
    groundFeet(world.land,p,dt)
  }
  p.sway=damp(p.sway,clamp(wrap(p.yaw-before)/dt,-3,3)*.24,6,dt)
}
export function separate(world,m,other,range){
  if(other.asleep)return
  const dx=m.x-other.x,dz=m.z-other.z
  if(Math.abs(dx)>range||Math.abs(dz)>range)return
  const d=hypot(dx,dz)
  if(d>=range||d<.0001||Math.abs(m.y-other.y)>1.61)return
  const push=(range-d)/d
  move(world,m,dx*push,dz*push)
}
