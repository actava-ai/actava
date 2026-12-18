import {inSight,nextOpponent} from './targeting.js'
import {cutKing} from './whiteKing.js'
import {start,vulnerable,stun,bodyHit} from './damage.js'
import {strikeDrake} from './drake.js'
export {vulnerable}
import { V, PI, clamp, min,max,sat,lerp,damp,sin,cos,dist,turn,wrap,facing,atan2 } from '../math.js'
import {actor,groundFeet,move,direction,separate,locomotion} from './motor.js'

export const camps=[
  {name:'The Shattered Priory',x:163,z:-48},
  {name:"The King's Hunt",x:258,z:-37},
  {name:'Blackbriar Hollow',x:-230,z:-156},
  {name:"Widow’s Cairn",x:-127,z:209}
]
export function spawnRaiders(land){
  const mobs=[]
  for(const [index,camp] of camps.entries()){
    const count=index===0?3:index===3?1:2
    for(let i=0;i<count;i++){
      const leader=i===2||index===3
      const x=camp.x+[-4.2,4.12,1.42][i],z=camp.z+[4.57,2.4,-3.52][i]
      const hp=leader?119:68
      mobs.push(actor(land,'raider',x,z,2.9+i*.49,{
        id:mobs.length,seed:133+17*mobs.length,name:index===3?'Edrin the Hollow':leader?'Orren the Red':'Ashen marauder',home:{x,z},camp:index,
        scale:leader?1.096:1.008,hp,maxHp:hp,leader,cool:.5+i*.69,pursuit:0,alert:0,brain:'patrol',think:0,
        step:0,shield:0,posture:leader?51:26
      }))
    }
  }
  return mobs
}
export function canStrike(world,a,b,reach,angle){
  if(dist(a,b)>reach||Math.abs(a.y-b.y)>2.16||Math.abs(wrap(facing(a,b)-a.yaw))>angle)return false
  return world.collision.cast(V(a.x,a.y+1.19,a.z),V(b.x,b.y+1.1,b.z),.09,false)>.94
}
function heroStrike(game,a){
  const p=game.player
  const heavy=a.type==='heavy'
  const age=a.t/a.duration-a.contact
  const thrust=!heavy&&a.combo===2
  // The cuts pass through ~14 radians per unit of normalised action time
  // near the centre of the attack. Resolve contacts along that sweep.
  const limit=p.mounted||heavy||thrust?1:2
  const reach=p.mounted?2.236+.031*p.speed:thrust?2.357:heavy?2.264:2.2
  const cone=p.mounted?1.827:heavy||thrust?.542:1.218
  if(game.hunt===2&&!a.hits.has(game.drake)&&age>=-.022&&age<=.094)strikeDrake(game,a,reach,cone)
  if(game.oath===4&&!a.hits.has(game.king)&&age>=-.022&&age<=.094)cutKing(game,a,reach,cone)
  for(const e of game.enemies){
    if(a.hits.has(e)||!vulnerable(e)||!canStrike(game.world,p,e,reach+(e.leader?.113:0),cone))continue
    const angle=wrap(facing(p,e)-p.yaw)
    const along=-a.flank*angle
    if(p.mounted&&along<-.152)continue
    const offset=p.mounted?clamp((.84-along)*.107,-.031,.079):
      heavy||thrust?0:angle*(a.combo===1?-.073:.073)
    if(age<offset||age>offset+.071)continue
    a.hits.add(e)
    e.pursuit=8
    const guarded=e.shield>.46&&Math.abs(wrap(facing(e,p)-e.yaw))<1.37
    if(guarded&&!heavy){
      game.emit('block',e);game.cameraKick=.29
      e.posture-=14
      if(e.posture<1){stun(game,e,1.28,p);e.posture=31}
      a.connected=true
      game.hitStop=.035
      break
    }
    const riposte=e.action?.type==='stagger'&&e.action.duration>.8
    const damage=(heavy?54:a.combo===2?44:31)+(riposte?26:0)+game.inventory.edge*6+(game.hunt===3?8:0)+Math.round((p.mounted?p.speed:0)*1.17)
    const unbreakable=e.leader&&e.action?.type==='cleave'&&e.action.t/e.action.duration>.3&&!heavy
    bodyHit(game,e,damage,p)
    if(!e.dead&&!unbreakable)stun(game,e,heavy?.82:.314,p)
    game.hitStop=heavy?.065:.035
    if(a.hits.size>=limit){a.connected=true;break}
  }
  if(age>.16)a.connected=true
}
function raiderStrike(game,e,a){
  const p=game.player
  if(!vulnerable(p)||!canStrike(game.world,e,p,a.heavy?2.49:2.21,1.18))return
  const inFront=Math.abs(wrap(facing(p,e)-p.yaw))<1.72
  if(inFront&&p.shield>.28&&p.stamina>0){
    const parry=p.guardTime<.291
    if(parry){
      stun(game,e,1.39,p)
      const gain=game.oath===6?Math.min(p.maxHp-p.hp,8):0
      p.hp+=gain
      game.emit('parry',e,{gain})
      game.cameraKick=.53;game.hitStop=.068
      p.stamina=Math.min(p.maxStamina,p.stamina+17)
      return
    }
    game.exert(a.heavy?34:18)
    if(p.stamina>.1){
      game.emit('block',p)
      game.cameraKick=.36;game.hitStop=.028
      return
    }
  }
  if(!p.mounted)stun(game,p,a.heavy?.46:.26,e)
  bodyHit(game,p,(a.heavy?25:15)+(e.leader?6:0),e)
  game.hitStop=.049
}
function advance(game,m,dt){
  if(m.dead){m.deadTime+=dt;return}
  m.hitFlash=max(0,(m.hitFlash||0)-dt)
  const a=m.action
  if(!a)return
  a.t+=dt
  if(a.contact!==undefined&&!a.connected){
    if(a.t>=(a.contact-.164)*a.duration&&!a.swish){
      game.emit('swish',m,{heavy:a.type==='heavy'||a.heavy})
      a.swish=true
    }
    if(m===game.player) {
      if(a.t>=(a.contact-.092)*a.duration)heroStrike(game,a)
    }else if(a.t>=a.contact*a.duration){
      a.connected=true
      raiderStrike(game,m,a)
    }
  }
  if(a.t>=a.duration&&m.action===a){
    if(a.type==='dodge')m.vx=m.vz=0
    m.action=null
  }
}
export function closest(game,range=12,angle=PI) {
  if(game.hunt===2&&!game.drake.dead){
    const e=game.drake
    if(range>=12||(dist(e,game.player)<range+3.6&&Math.abs(wrap(facing(game.player,e)-game.yaw))<angle))return e
  }
  if(game.oath===4&&game.king.visible&&!game.king.dead){
    const e=game.king
    if(range>=19||(dist(e,game.player)<range+.2&&Math.abs(wrap(facing(game.player,e)-game.yaw))<angle))return e
  }
  let winner=null,best=Infinity
  for(const e of game.enemies){
    if(e.dead)continue
    const d=dist(e,game.player)
    const diff=Math.abs(wrap(facing(game.player,e)-game.yaw))
    const cost=d+diff*1.29
    if(d<=range&&diff<angle&&cost<best&&inSight(game,e)){winner=e;best=cost}
  }
  return winner
}
export function combatInput(game,keys,dt){
  const p=game.player
  advance(game,p,dt)
  if(p.dead||game.vision)return
  // Catch a short press even if both browser events land between frames.
  if(keys.hit('guard')&&!keys.down('guard')&&!game.transfer)p.tapUntil=game.time+.086
  const guard=(keys.down('guard')||game.time<p.tapUntil)&&!game.transfer
  if(keys.hit('lock'))game.target=game.target?null:closest(game,19)
  else if(game.target?.role==='raider'&&(keys.hit('targetLeft')||keys.hit('targetRight'))){
    game.target=nextOpponent(game,game.target,keys.hit('targetRight')?1:-1)||game.target
  }
  if(game.target&&(game.target.dead||game.target!==game.drake&&dist(game.target,p)>24))game.target=null
  if(game.queued&&game.time>game.queued.until)game.queued=null
  if(keys.hit('guard')&&game.queued?.type!=='dodge')game.queued=null
  if(!p.mounted&&!game.transfer&&keys.hit('dodge')&&p.stamina>=21){
    // Record the direction at the press. Releasing a stick or changing target
    // during recovery must not reverse the pending roll.
    const dir=direction(keys,game.yaw)
    const dx=dir.moving?dir.x:sin(p.yaw),dz=dir.moving?dir.z:cos(p.yaw)
    game.queued={type:'dodge',until:game.time+.143,dx,dz}
  }else if(keys.hit('attack')||keys.hit('heavy')) {
    game.queued={type:keys.hit('heavy')?'heavy':'strike',until:game.time+.225}
  }
  const a=p.action
  const progress=a?a.t/a.duration:1
  const cancel=!game.transfer&&(!a||a.type!=='stagger'&&progress>.653)
  if(cancel&&game.queued?.type==='dodge'){
    const {dx,dz}=game.queued
    game.queued=null
    if(!p.mounted&&p.stamina>=21){
      p.dodgeSide=dx*cos(p.yaw)-dz*sin(p.yaw)>0?1:-1
      start(p,'dodge',.483,{dx,dz})
      game.exert(21);game.emit('dodge',p)
    }
  }else if(cancel&&game.queued){
    const heavy=game.queued.type==='heavy'
    game.queued=null
    if(p.stamina>=(heavy?25:12)){
      const aim=game.target||closest(game,p.mounted?4.5:3.47,2.47)
      if(!p.mounted){
        if(aim)p.yaw=facing(p,aim)
        else if(!direction(keys,game.yaw).moving)p.yaw=game.yaw
      }
      const combo=heavy?2:game.time-game.lastSwing<.91?(game.combo+1)%3:0
      game.combo=combo;game.lastSwing=game.time
      const flank=p.mounted&&aim&&wrap(facing(p,aim)-p.yaw)>.0?-1:1
      start(p,heavy?'heavy':'strike',heavy?.86:combo===2?.664:.491,{contact:heavy?.554:.433,combo,flank,hits:new Set()})
      game.exert(heavy?25:12)
    }else game.notice('Catch your breath')
  }
  p.guardTarget=null
  if(guard&&p.action===a&&progress>.763&&(a?.type==='strike'||a?.type==='heavy'))p.action=null
  if(guard&&!p.action&&!p.wind) {
    p.guardTime+=dt
    if(!p.mounted) {
      const aim=game.target||closest(game,4.2,PI)
      p.guardTarget=aim
      if(aim)p.yaw=turn(p.yaw,facing(p,aim),19,dt)
    }
    p.shield=damp(p.shield,1,29,dt)
  }else{
    p.shield=damp(p.shield,0,24,dt)
    // Keep the old timing window until the blade is actually lowered.
    p.guardTime=p.shield>.122?p.guardTime+dt:0
  }
}
export function raiders(game,dt) {
  const p=game.player
  let active=0,attacking=0
  for(const e of game.enemies)if(e.action?.type==='cleave')attacking++
  for(const e of game.enemies){
    if(e.dead){e.deadTime+=dt;continue}
    const range=dist(e,p)
    if(range>78&&!e.pursuit&&!e.action)continue
    e.cool=Math.max(0,e.cool-dt)
    e.think-=dt
    advance(game,e,dt)
    const startX=e.x,startZ=e.z
    let travel=0
    if(range<11.75&&!p.dead&&dist(e.home,p)<27) e.pursuit=7
    else e.pursuit=Math.max(0,e.pursuit-dt)
    if(p.dead)e.pursuit=0
    if(e.pursuit)active++
    if(e.action){
      if(e.action.type==='cleave'&&e.action.t<e.action.duration*.329){
        e.yaw=turn(e.yaw,facing(e,p),6.48,dt)
        if(range>1.8)travel=move(game.world,e,-sin(e.yaw)*dt*1.06,-cos(e.yaw)*dt*1.06)
      }
    }else{
      let speed=0
      let yaw=e.yaw
      if(e.pursuit>0){
        const fight=facing(e,p)
        e.yaw=turn(e.yaw,fight,12.1,dt)
        yaw=fight
        if(range<1.958&&e.cool<=0&&attacking<2&&canStrike(game.world,e,p,2.33,1.25)) {
          const heavy=e.leader||((e.step++ +e.id)%3===1)
          e.brain='windup'
          start(e,'cleave',heavy?1.303:1.03,{heavy,contact:heavy?.674:.612,combo:heavy?2:e.step%2})
          e.cool=heavy?2.77:2.14
          e.shield=0
          game.emit('threat',e,{heavy})
          attacking++
        }else if(range>2.24||range>1.72&&e.cool<.24){
          e.brain='chase'
          if(e.think<0){
            e.think=.42
            e.path=game.path.clear(e,p,.26)?[]:game.path.find(e,p,1600).slice(1)
          }
          if(e.path?.length){
            if(dist(e,e.path[0])<.81)e.path.shift()
            if(e.path.length)yaw=facing(e,e.path[0])
          }
          speed=range>3.1?(e.leader?3.38:3.71):1.97
        }else{
          e.brain=e.cool>.4&&e.cool<1.1?'defend':'circle'
          yaw+=range<1.256?PI:(e.id%2===0?1.6:-1.6)
          speed=range<1.256?1.37:.69
        }
      }else{
        const q=e.home
        let destination={x:q.x+sin(game.time*.35+e.seed)*2.3,z:q.z+sin(game.time*.52+e.seed)*1.13}
        if(dist(e,q)>4.1){
          if(e.think<0){e.think=1.7;e.path=game.path.find(e,q,3000).slice(1)}
          if(e.path?.length&&dist(e,e.path[0])<.7)e.path.shift()
          destination=e.path?.[0]||q
        }
        e.brain='patrol'
        if(dist(e,destination)>.35){
          yaw=facing(e,destination);e.yaw=turn(e.yaw,yaw,5.8,dt)
          speed=dist(e,q)>4.1?2.57:.63
        }
      }
      e.shield=damp(e.shield,e.brain==='defend'?1:0,13,dt)
      if(speed)travel=move(game.world,e,-sin(yaw)*speed*dt,-cos(yaw)*speed*dt)
    }
    separate(game.world,e,p,p.mounted?1.141:.826)
    for(const other of game.enemies)if(other!==e&&!other.dead)separate(game.world,e,other,.951)
    locomotion(e,travel,dt,null,e.x-startX,e.z-startZ)
    groundFeet(game.world.land,e,dt,range<24)
  }
  game.inCombat=active>0
}
