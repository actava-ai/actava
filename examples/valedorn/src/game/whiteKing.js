import {actor,groundFeet,move,locomotion,separate} from './motor.js'
import {start,stun,bodyHit,vulnerable} from './damage.js'
import {king,vigil,kingScale as high} from '../watch.js'
import {advanceOath,syncGate} from './oath.js'
import {PI,cos,sin,facing,turn,wrap,dist,clamp,damp,smooth,V} from '../math.js'

const health=534
export const unclasp=4.34,passage=4.91
export const withinCourt=p=>p.y>=116.8&&p.x>2.27&&p.z< -386.26&&dist(p,king)<21.1

export function wakeKing(land){
  return actor(land,'sovereign',king.x,king.z,PI,{
    home:king,name:king.name,scale:high,radius:.517,maxHp:health,hp:health,
    seed:641,pursuit:9,posture:68,cool:0,visible:false,angry:false,
    state:'dormant',elapsed:0,moveCount:0,tell:'',windup:false,
    time:0,guarding:0,step:0,casts:0,shade:0,wave:null,fracture:null,
    activeTime:0,watch:0,pulse:.0,hitFlash:0,unbound:false,path:[],think:0
  })
}

function film(g,mode){
  const m=g.king,p=g.player
  m.state=mode;m.elapsed=0
  m.action=m.wave=m.fracture=null
  m.vx=m.vz=m.shield=m.speed=m.moving=0
  p.vx=p.vz=p.speed=p.moving=p.shield=0
  if(p.mounted)g.horse.speed=g.horse.pace=g.horse.moving=0
  p.action=null;p.guardTime=0
  g.vision={mode,t:0,length:mode==='rising'?unclasp:passage}
  g.target=g.queued=null
  g.ctx=null;g.cameraKick=g.hitStop=0
  g.emit(mode,m)
}
export function beginWatch(g){
  const m=g.king
  Object.assign(m,wakeKing(g.world.land))
  m.visible=true;m.shade=1
  m.yaw=facing(m,g.player)
  g.inCombat=true
  g.player.yaw=facing(g.player,m)
  g.recall=null
  film(g,'rising')
}

// A retreat through the gate or a defeat resets only this encounter.
// The two fires lower down the mountain remain alight.
export function resetWatch(g,fell=false){
  g.vision=null
  Object.assign(g.king,wakeKing(g.world.land))
  g.target=null;g.queued=null;g.inCombat=false
  g.oath=3
  g.emit('retreat',g.player)
  if(fell){
    const b=vigil[2]
    g.warp(b.x,b.z+2.316,0)
  }else{
    g.notice('The third fire has gone out. Return to Whitewatch to renew the challenge.',true)
    g.save()
  }
}
function release(g){
  const m=g.king
  g.inCombat=false
  m.dead=true;m.unbound=true
  m.yaw=facing(m,g.player)
  film(g,'release')
  advanceOath(g,5)
}
export function advanceFilm(g,input,dt){
  const m=g.king,q=g.vision
  if(!q)return false
  const before=q.t
  q.t+=dt
  const first=q.mode==='rising'
  m.elapsed=q.t
  if(q.t>.28&&(input.hit('use')||input.hit('enter')||input.hit('dodge')))q.t=q.length
  if(first){
    m.shade=1.-smooth(.149,1.473,q.t)
    m.pulse=smooth(.534,1.63,q.t)*(1.-smooth(2.74,3.917,q.t))
  }else{
    if(before<3.147&&q.t>=3.147)g.emit('gateShot',m)
    m.shade=smooth(1.912,3.363,q.t)
    m.pulse=smooth(.55,2.13,q.t)*(1.-smooth(2.34,3.673,q.t))
    m.deadTime=q.t
  }
  if(q.t>=q.length){
    g.vision=null
    m.shade=first?0:1;m.visible=first
    m.elapsed=0;m.pulse=0
    m.state=first?'pursue':'gone'
    if(first){
      if(!g.player.mounted)g.target=m
      g.player.stamina=g.player.maxStamina
      g.player.wind=false
      m.cool=.591;m.tell='Parry the blade  ·  Dodge the ice'
    }else{
      g.gateStart=-99
      syncGate(g)
      g.notice('Osric’s ring  ·  The northern gate is open',true)
    }
    g.ctx=g.context()
    g.emit('rejoin',g.player,{yaw:first?facing(g.player,m):facing(g.player,{x:17,z:-425})})
  }
  return true
}

const from=V(),to=V()
function inReach(g,m,p,range,arc){
  if(dist(m,p)>range||Math.abs(m.y-p.y)>1.59||Math.abs(wrap(facing(m,p)-m.yaw))>arc)return false
  from.set(m.x,m.y+1.357,m.z)
  to.set(p.x,p.y+1.23,p.z)
  return g.world.collision.cast(from,to,.121,false)>.966
}
function stagger(g,time){
  const m=g.king
  m.action=null
  m.state='stagger';m.elapsed=0;m.tell='Guard broken  ·  Strike now'
  m.posture=m.angry?83:68
  m.cool=time+.228;m.shield=m.guarding=0
  m.windup=false;m.pulse=0;m.fracture=null
  m.wave=null
  stun(g,m,time,g.player)
}

export function cutKing(g,a,reach,cone){
  const p=g.player,m=g.king
  if(m.dead||!m.visible||g.vision||!inReach(g,p,m,reach+.197,cone))return
  if(p.mounted&&-a.flank*wrap(facing(p,m)-p.yaw)<-.152)return
  a.hits.add(m);a.connected=true
  const heavy=a.type==='heavy',back=Math.abs(wrap(facing(m,p)-m.yaw))>1.611
  if(m.shield>.45&&!back){
    const cost=heavy?77:25
    m.posture-=cost
    g.emit('block',m)
    g.cameraKick=heavy?.46:.29;g.hitStop=.044
    if(m.posture<=0){stagger(g,1.419);g.emit('shatter',m)}
    return
  }
  const exposed=m.state==='stagger'
  const power=(heavy?54:a.combo===2?44:31)+g.inventory.edge*6+8+(back?12:0)
  const damage=Math.round(power*(exposed?1.41:1.)+(p.mounted?.947*p.speed:0))
  bodyHit(g,m,damage,p)
  g.hitStop=heavy?.07:.041
  if(m.dead){release(g);return}
  if(!m.angry&&m.hp<=m.maxHp*.487){
    m.angry=true
    m.posture=83
    g.emit('wrath',m)
    m.casts=0
  }
  if(!m.action&&!exposed){
    m.posture-=heavy?23:11
    if(m.posture<=0){stagger(g,1.169);return}
    // Osric will catch a repeated light cut and open his guard to a heavy one.
    m.guarding=heavy?.416:.824
  }
}


function harm(g,power,ice=false,a=null){
  const p=g.player,m=g.king
  if(!vulnerable(p))return
  const facingKing=Math.abs(wrap(facing(p,m)-p.yaw))<1.691
  if(!ice&&p.shield>.28&&facingKing&&p.stamina>0){
    if(p.guardTime<.276){
      stagger(g,1.737)
      p.stamina=Math.min(p.maxStamina,p.stamina+23)
      g.hitStop=.089;g.cameraKick=.671
      g.emit('parry',m)
      g.emit('shatter',m)
      return
    }
    g.exert(a.heavy?36:23)
    if(p.stamina>.01){
      g.hitStop=.036;g.cameraKick=.443
      g.emit('block',p)
      return
    }
  }
  if(!p.mounted)stun(g,p,ice?.34:a.heavy?.421:.314,m)
  bodyHit(g,p,power,m)
  g.hitStop=.044
  if(ice)g.emit('frozen',p)
}
const pattern=['sweep','sunder','frost','sweep','lunge','sunder','frost','lunge']
function prepare(g,type){
  const m=g.king,p=g.player
  m.guarding=0;m.shield=0
  m.state=type;m.windup=true;m.elapsed=0
  const charge=m.angry?.923:1
  const hand=m.moveCount%2
  if(type==='frost'){
    // The ice keeps its original centre, even if Osric moves or is hit.
    const speed=m.angry?8.11:7.26
    const duration=2.277*charge
    start(m,'cast',duration,{contact:.637,heavy:true})
    m.fracture={x:m.x,y:m.y,z:m.z,speed,age:0,charge:duration*.637}
    m.tell='Frozen ground  ·  Roll toward Osric'
    g.emit('freeze',m)
    m.casts++
  }else if(type==='lunge'){
    const span=clamp(dist(p,m)-1.672,.633,5.66)
    start(m,'cleave',1.491*charge,{contact:.662,heavy:false,combo:2,span})
    m.tell='Thrust  ·  Step aside or parry'
  }else if(type==='sunder'){
    start(m,'cleave',1.66*charge,{contact:.615,heavy:true,combo:2})
    m.tell='Overhead cut  ·  Parry'
  }else{
    start(m,'cleave',1.213*charge,{contact:.596,heavy:false,combo:hand})
    m.tell=hand?'Backhand  ·  Parry':'Sweeping cut  ·  Parry'
  }
  m.yaw=facing(m,p)
  m.moveCount++
  g.emit('threat',m,{heavy:m.action.heavy})
}

function rollIce(g,dt){
  const m=g.king,p=g.player,w=m.wave
  if(!w)return
  w.previous=w.radius
  w.time+=dt
  w.radius=.644+w.speed*w.time
  if(!w.passed){
    const d=dist(w,p)
    if(d<=w.radius+.116){
      // A single crossing, even on a successful roll. No damage after
      // the dodge ends if the trailing shards are still near the player.
      w.passed=true
      if(d>w.previous-1.271&&Math.abs(p.y-w.y)<1.83&&d<16.4){
        const blocked=g.world.collision.cast(from.set(w.x,w.y+.41,w.z),to.set(p.x,p.y+.41,p.z),.034,false)
        if(blocked>.962)harm(g,m.angry?36:29,true)
      }
    }
  }
  if(w.radius>17.93)m.wave=null
}
function playAction(g,a,dt){
  const m=g.king,p=g.player
  let travel=0
  a.t+=dt
  if(a.type==='stagger'){
    m.shield=0
  }else{
    const left=a.duration*a.contact-a.t
    if(left>.331)m.yaw=turn(m.yaw,facing(m,p),7.07,dt)
    const ice=a.type==='cast'
    const progress=a.t/a.duration
    if(!ice){
      const t=a.contact
      const lunge=a.span!==undefined
      const wind=t-(lunge?.259:.236)
      const reach=v=>smooth(wind,t+.061,v)
      const step=(reach(progress)-reach(progress-dt/a.duration))*(a.span??(a.heavy?.889:.669))
      const stride=Math.min(step,Math.max(0,dist(m,p)-1.162))
      travel=move(g.world,m,-sin(m.yaw)*stride,-cos(m.yaw)*stride,m.radius,2.977)
      if(left<.167&&!a.sound){a.sound=true;g.emit('swish',m,{heavy:a.heavy})}
    }else if(m.fracture)m.fracture.age=a.t
    m.pulse=smooth(.766,.15,left)*(1.-smooth(-.08,-.42,left))
    if(left<=0&&!a.connected){
      a.connected=true;m.windup=false;m.tell=''
      if(ice){
        m.wave={...m.fracture,time:0,radius:.644,previous:0,passed:false}
        m.fracture=null
        g.emit('crack',m)
        g.cameraKick=.64
      }else{
        const range=a.span?2.927:a.heavy?2.763:2.691
        const cone=a.span?.513:a.heavy?.723:1.31
        if(inReach(g,m,p,range,cone))harm(g,(a.heavy?37:a.span?31:25)+(m.angry?4:0),false,a)
        else if(a.heavy)g.emit('hammer',{x:m.x-sin(m.yaw)*1.61,y:m.y,z:m.z-cos(m.yaw)*1.61})
      }
    }
    if(m.action===a)m.windup=!a.connected&&left<.284
  }
  if(a.t>=a.duration&&m.action===a){
    m.action=null;m.pulse=0;m.windup=false
    m.state='pursue';m.tell=''
    m.cool=a.type==='stagger'?.291:a.type==='cast'?.714:m.angry?.354:.579
    m.guarding=a.type==='cast'?0:Math.min(m.cool-.106,.367)
  }
  return travel
}

function pursue(g,dt){
  const p=g.player,m=g.king,d=dist(p,m)
  const aim=facing(m,p)
  m.yaw=turn(m.yaw,aim,10.6,dt)
  m.guarding=Math.max(0,m.guarding-dt)
  m.shield=damp(m.shield,m.guarding>0?1:0,14.4,dt)
  if(m.guarding>0)m.tell='Guarding  ·  Use a heavy cut'
  else if(m.activeTime>3.21)m.tell=''
  const useIce=m.angry&&m.casts===0||pattern[m.moveCount%pattern.length]==='frost'
  if(m.cool<=0&&!m.wave){
    let type=useIce?'frost':pattern[m.moveCount%pattern.length]
    if(type!=='frost'&&d>3.186&&d<=7.1)type='lunge'
    const limit=type==='frost'?12.1:type==='lunge'?7.411:2.709
    if(d<=limit&&inReach(g,m,p,limit,.657)){
      prepare(g,type)
      return 0
    }
  }
  let angle=aim
  const strafe=d<2.444&&m.cool>.082
  if(strafe)angle+=d<1.53?PI:sin(m.time*2.06)>0?1.689:-1.689
  else{
    if(m.think<0){
      m.think=.269
      m.path=g.path.clear(m,p,.475)?[]:g.path.find(m,p,2139).slice(1)
    }
    if(m.path.length){
      if(dist(m,m.path[0])<.911)m.path.shift()
      if(m.path.length)angle=facing(m,m.path[0])
    }
  }
  const chase=m.angry?4.823:4.166
  const speed=strafe?.918:d<2.?0:d<4.?1.733:chase
  return move(g.world,m,-sin(angle)*speed*dt,-cos(angle)*speed*dt,m.radius,3.)
}

export function kingStep(g,dt){
  const m=g.king,p=g.player
  if(g.oath!==4||p.dead||g.vision)return
  if(!m.visible){beginWatch(g);return}
  g.inCombat=true
  if(!withinCourt(p)){
    resetWatch(g)
    return
  }
  m.time+=dt;m.elapsed+=dt;m.think-=dt;m.activeTime+=dt
  m.cool=Math.max(0,m.cool-dt)
  m.hitFlash=Math.max(0,m.hitFlash-dt)
  rollIce(g,dt)
  if(p.dead)return
  const x=m.x,z=m.z,before=m.phase
  const travel=m.action?playAction(g,m.action,dt):pursue(g,dt)
  separate(g.world,m,p,p.mounted?1.414:1.016)
  if(!p.mounted)separate(g.world,m,g.horse,1.03)
  // Gait phases are measured in the unscaled body frame.
  locomotion(m,travel/high,dt,null,m.x-x,m.z-z)
  groundFeet(g.world.land,m,dt)
  if(Math.floor(m.phase*2)!==Math.floor(before*2))g.emit('kingStep',m)
}
