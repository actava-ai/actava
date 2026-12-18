import {flight,descent,circleField,holdingPose,lineUp} from './flight.js'
import {actor,move,separate} from './motor.js'
import {bodyHit,stun,vulnerable} from './damage.js'
import {V,PI,TAU,sin,cos,hypot,atan2,smooth,lerp,clamp,dist,facing,wrap,damp,turn,min,max,abs} from '../math.js'

export function spawnDrake(land,angle=1.116){
  const m=actor(land,'drake',0,0,0,{
    name:'Ashwing',state:'soar',angle,flap:.683,air:1,spread:1,beat:.4,
    flightPitch:0,flightRoll:0,step:0,walk:0,cast:0,roar:0,bite:0,
    flinch:0,dip:0,lash:0,aim:0,jaw:0,breath:0,mouth:V(),tail:V(),
    radius:1.23,hp:440,maxHp:440,elapsed:0,tell:'',glow:0,pattern:0,angry:false,info:''
  })
  soar(m,0)
  return m
}

// A figure eight over the city, western cataract and mountain pass. Advance
// along the path by approximate arc length to keep the speed continuous.
function course(a){
  return V(6+229*cos(a),85-19*sin(2*a)+7*cos(a*3),-66+137*sin(2*a))
}
function soar(m,dt){
  const v=15.93+1.813*cos(m.angle*3)
  m.angle+=v*dt/hypot(229*sin(m.angle),274*cos(2*m.angle))
  const a=m.angle,p=course(a),slope=course(a+.002).sub(p),tangent=p.clone().sub(course(a-.012))
  const curvature=atan2(slope.x*tangent.z-slope.z*tangent.x,slope.x*tangent.x+slope.z*tangent.z)
  m.yaw=atan2(-slope.x,-slope.z)
  m.flightPitch=clamp(atan2(slope.y,hypot(slope.x,slope.z)),-.28,.28)
  m.flightRoll=clamp(-curvature*16,-.55,.55)+.064*cos(a*11)
  m.beat=.183+.736*smooth(-.327,.646,sin(a*9))
  m.flap+=dt*(3.13+1.547*m.beat)
  m.x=p.x;m.z=p.z
  m.y=p.y+.27*cos(m.flap)*m.beat
}

export const HUNT='Ash on the Wind'
export const horn={x:31.75,z:-128.28,name:'The ward horn'}
export const roost={x:34,z:-143,name:'Ashwing'}
export const contract=[
  {title:'Speak to Captain Ysra',story:'A shadow passed over the city at the first toll of the watch bell. The captain has a second request.'},
  {title:'Sound the ward horn at Cinderfield',at:horn,story:'Riders found a burned cart north of the city. Beyond the north gate, a great bronze horn stands at the edge of the meadow. Its call will lure Ashwing down from the peaks.'},
  {title:'Slay Ashwing',at:roost,story:'Step aside when the drake breathes fire. Dodge its sweeping tail. A last-second guard against its bite will stagger the beast and expose its head to a heavy blow.'},
  {title:'The skies are clear',at:null,story:'No shadow crosses the fields of Valedorn. Among the ashes, a drop of molten gold settled into your sword. Its edge still burns.'}
]
export function acceptHunt(g){
  g.hunt=1;g.waypoint=null
  circleField(g,g.drake)
  g.emit('hunt',g.player)
  g.save()
}
function phase(m,state){
  m.state=state;m.elapsed=0;m.tell='';m.struck=false;m.whoosh=false
}
export function summon(g){
  const m=g.drake
  m.hp=m.maxHp;m.cried=m.landed=m.angry=false;m.pattern=0
  m.tell='';m.info='';m.embersAt=0
  g.waypoint=null;g.hunt=2;g.target=m;g.inCombat=true
  phase(m,'swoop')
  lineUp(g,m,g.world.land.floor(roost.x,roost.z))
  g.emit('horn',horn,{y:g.world.land.floor(horn.x,horn.z)+1.61})
}
export function resetHunt(g){
  g.hunt=1
  g.target=null;g.inCombat=false
  const m=g.drake
  if(g.player.dead){
    const fresh=g.drake=spawnDrake(g.world.land)
    holdingPose(fresh,-.533)
  }else{
    m.tell='';m.breath=m.glow=m.cast=m.lash=m.bite=m.walk=m.roar=m.aim=m.jaw=m.flinch=0
    if(m.air<.991)g.emit('wing',m)
    circleField(g,m,true)
  }
}
function burnish(g,m){
  g.hunt=3;g.target=null;g.inCombat=false
  m.tell='';m.breath=m.glow=m.walk=m.cast=m.roar=m.lash=m.bite=m.aim=0
  m.spread=.229;m.state='dead';m.jaw=.577
  g.reward(85,m)
  g.emit('slain',m)
  g.cameraKick=.916
  g.save()
}

// Resolve a swept strike against the chest, flank, legs and flexible neck.
// Keep the hit test independent of camera distance, rig LOD and frame rate.
export function strikeDrake(g,a,reach,cone){
  const m=g.drake,p=g.player
  if(m.dead||m.air>.21||Math.abs(m.y-p.y)>1.44||dist(m,p)>reach+5.03)return
  const heavy=a.type==='heavy'
  const bend=m.aim*.66+m.lash*.43
  const exposed=m.state==='dazed'
  let contact=null,cost=Infinity
  for(const [along,radius] of [[4.26,.579],[3.31,.573],[2.36,.537],[1,1.139],[0,1.074],[-1.11,1.136],[-2.26,.49]]){
    const head=along>2.7
    if(head&&m.roar>.254&&!p.mounted)continue
    const dir=m.yaw+(head?bend:0)
    const x=m.x-sin(dir)*along,z=m.z-cos(dir)*along
    const d=hypot(x-p.x,z-p.z)
    if(d>reach+radius)continue
    const angle=abs(wrap(facing(p,{x,z})-p.yaw))
    if(angle>cone+Math.asin(min(1,radius/max(.001,d)))&&d>radius)continue
    const score=d-radius+(head?-.39:0)
    if(score>=cost)continue
    cost=score
    const k=min(1,radius/max(.001,d))
    contact={x:lerp(x,p.x,k),z:lerp(z,p.z,k),y:p.y+(head?.51:.16),head}
  }
  if(!contact)return
  const power=(heavy?49:a.combo===2?37:27)+6*g.inventory.edge+(p.mounted?p.speed*.89:0)
  const multiplier=exposed?1.49:contact.head?1.169:.84
  a.hits.add(m);a.connected=true
  bodyHit(g,m,Math.round(power*multiplier),p,contact)
  g.hitStop=heavy?.072:.036
  m.flinch=heavy?.91:.551
  if(m.dead)burnish(g,m)
}

// The flight crosses the northern tree line and decelerates over the meadow.
// The legs extend before contact, then the chest absorbs the landing.
function landDrake(g,m,dt){
  if(m.path){
    if(flight(m,dt))return
    m.tell=''
  }
  const t=m.elapsed
  const {x,y,z,yaw,u}=descent(g.world.land.floor(roost.x,roost.z),t)
  m.x=x;m.y=y;m.z=z;m.yaw=yaw
  const flare=-.427*smooth(.171,.53,u)+.218*smooth(.221,.04,u)*smooth(.0,.039,u)
  m.flightPitch=damp(m.flightPitch,flare,13.4,dt)
  m.flightRoll=damp(m.flightRoll,.272*sin(u*PI),9.36,dt)
  m.air=smooth(.001,.067,u)
  m.spread=1.-smooth(3.87,4.881,t)
  m.beat=.374+.615*smooth(1.703,2.837,t)
  m.flap+=4.64*dt
  m.dip=smooth(3.497,3.696,t)*smooth(4.149,3.696,t)
  m.roar=smooth(3.774,4.41,t)*smooth(5.331,4.726,t)
  m.jaw=m.roar
  if(t>2.53&&!m.struck){m.struck=true;g.emit('wing',m)}
  if(t>=3.591&&!m.landed){
    g.emit('impact',m);g.cameraKick=1.33;m.landed=true
  }
  if(t>3.966&&!m.cried){g.emit('roar',m);m.cried=true}
  if(t>5.29){phase(m,'stalk');m.cool=.26}
}

function hurt(g,m,attack){
  const p=g.player
  if(!vulnerable(p))return
  const bite=attack==='bite',fire=attack==='fire'
  const front=abs(wrap(facing(p,m)-p.yaw))<1.682
  if(front&&p.shield>.253&&p.stamina>0&&!fire){
    if(bite&&p.guardTime<.31){
      phase(m,'dazed')
      m.tell='Staggered   ·   Strike the head'
      g.emit('parry',p)
      g.cameraKick=.82;g.hitStop=.094
      p.stamina=min(p.maxStamina,p.stamina+24)
      return
    }
    g.exert(bite?31:53)
    if(p.stamina>.1){
      g.emit('block',p)
      g.cameraKick=.63;g.hitStop=.041
      return
    }
  }
  if(!p.mounted&&(!fire||!m.singed))stun(g,p,bite?.396:fire?.243:.52,m)
  bodyHit(g,p,fire?13:bite?31:35,m)
  g.hitStop=fire?.031:.073
  if(fire)m.singed=true
}

function stalk(g,m,p,dt){
  m.cool-=dt
  m.embersAt=(m.embersAt||0)-dt
  const len=dist(m,p),dir=facing(m,p),error=abs(wrap(dir-m.yaw))
  const rate=clamp(wrap(dir-m.yaw),-dt*1.574,dt*1.574)
  m.yaw=wrap(m.yaw+rate)
  m.aim=clamp(wrap(dir-m.yaw),-.536,.536)
  const canBite=len<5.938&&error<.978
  const canLash=len<5.65&&(error>1.226||len<3.41||m.angry&&m.pattern%3===0)
  const canBurn=m.embersAt<=0&&len>4.504&&len<19.643&&error<.677
  if(m.cool<=0){
    if(!m.angry&&m.hp<m.maxHp*.474){
      phase(m,'vault')
      m.angry=true
      m.origin={x:m.x,z:m.z,y:m.y,yaw:m.yaw}
      m.goal={x:roost.x+sin(dir)*5.18,z:roost.z+cos(dir)*5.18}
      g.emit('roar',m)
      return
    }
    const wantFire=m.pattern%3===0||!canBite
    const strike=canLash?'tail':canBurn&&wantFire?'fire':canBite?'bite':null
    if(strike){
      phase(m,strike)
      m.pattern++
      m.startYaw=m.yaw
      m.sign=wrap(dir-m.yaw)<0?-1:1
      m.singed=false;m.nextBurn=0
      m.tell=strike==='tail'?'Tail sweep   ·   Dodge':strike==='bite'?'Bite   ·   Parry':'Fire   ·   Move to the side'
      g.emit(strike==='fire'?'inhale':'snarl',m)
      return
    }
  }
  const advance=len>5.41&&error<1.23
  const speed=advance?min(m.angry?3.49:2.777,len-4.937):0
  const x=m.x-sin(m.yaw)*dt*speed,z=m.z-cos(m.yaw)*dt*speed
  const d=hypot(x-roost.x,z-roost.z)
  const k=min(1,8.73/max(.001,d))
  const dx=lerp(roost.x,x,k)-m.x,dz=lerp(roost.z,z,k)-m.z
  const travel=hypot(dx,dz)+.796*abs(rate)
  m.x+=dx;m.z+=dz;m.y=g.world.land.floor(m.x,m.z)
  m.walk=damp(m.walk,min(1,travel/max(.001,dt*1.42)),8,dt)
  const prev=m.step
  m.step+=travel/2.564
  if(Math.floor(m.step*2)!==Math.floor(prev*2))g.emit('tread',m)
}
export function updateDrake(g,dt){
  const m=g.drake,p=g.player
  if(m.state==='soar'){soar(m,dt);return}
  if(m.state==='circuit'){m.elapsed+=dt;flight(m,dt);return}
  if(m.dead){m.deadTime+=dt;return}
  if(g.hunt!==2)return
  g.inCombat=true
  if(dist(p,roost)>28.52){
    resetHunt(g)
    g.notice('Ashwing withdrew. Sound the horn to try again.')
    return
  }
  m.elapsed+=dt
  m.flinch=damp(m.flinch,0,9.7,dt)
  if(m.state==='swoop')landDrake(g,m,dt)
  else if(m.state==='stalk')stalk(g,m,p,dt)
  else attack(g,m,p,dt)
  if(m.air<.19&&!g.transfer)repel(g,m)
}

function repel(g,m){
  const {player:p,horse:h,world}=g
  const body=p.mounted?h:p
  // A capsule across the ribs and haunches. Players can get under the chin
  // but neither the knight nor Rowan can walk through the chest.
  const along=clamp((m.x-body.x)*sin(m.yaw)+(m.z-body.z)*cos(m.yaw),-1.468,1.153)
  const at={x:m.x-sin(m.yaw)*along,z:m.z-cos(m.yaw)*along,y:m.y}
  if(dist(at,body)<.001)at.x+=.002
  separate(world,body,at,p.mounted?2.19:1.576)
  const y=world.land.floor(body.x,body.z)
  if(p.mounted){p.x=h.x;p.z=h.z;h.y=p.y=y}
  else p.y=y
}

function attack(g,m,p,dt){
  const state=m.state,t=m.elapsed*(m.angry&&state!=='vault'&&state!=='dazed'?1.136:1)
  const curve=(a,b,c,d)=>smooth(a,b,t)*smooth(d,c,t)
  const reset=()=>{
    phase(m,'stalk')
    m.bite=m.roar=m.cast=m.aim=m.jaw=m.dip=m.lash=m.spread=m.breath=m.glow=m.air=0
    m.cool=m.angry?.396:.573
  }
  const lock=(rate,end)=>{
    if(t<end){
      m.yaw=turn(m.yaw,facing(m,p),rate,dt)
      m.aim=damp(m.aim,0,9,dt)
    }
  }
  m.walk=damp(m.walk,0,9,dt)
  if(state==='bite'){
    lock(4.64,.497)
    m.roar=.593*curve(0,.38,.473,.682)
    m.bite=curve(.476,.772,.933,1.454)
    m.dip=.245*m.bite
    m.jaw=.876*curve(.179,.513,.703,.829)+.157*curve(.87,1.02,1.17,1.467)
    if(t>.746&&!m.struck){
      m.struck=true;m.tell=''
      g.emit('snap',m)
      if(dist(m,p)<6.27&&abs(wrap(facing(m,p)-m.yaw))<.738)hurt(g,m,'bite')
    }
    if(t>1.476)reset()
  }else if(state==='tail'){
    m.lash=m.sign*(.797*curve(.006,.449,.518,.767)-.383*curve(.787,1.031,1.163,1.573))
    m.yaw=wrap(m.startYaw-m.sign*TAU*smooth(.528,1.452,t))
    m.spread=.19*curve(.34,.962,1.311,1.847)
    m.dip=.293*curve(.01,.41,.653,1.134)
    if(t>.598&&!m.whoosh){m.whoosh=true;g.emit('wing',m)}
    // Test one moving sector. A dodge through the leading edge protects
    // against the same sweep even if the tail is still passing afterwards.
    const angle=abs(wrap(facing(m,p)-m.yaw-PI-m.lash*.977))
    if(t>.672&&t<1.418&&!m.struck&&angle<.621&&dist(m,p)<6.91){
      m.struck=true;m.tell=''
      hurt(g,m,'tail')
    }
    if(t>1.271)m.tell=''
    if(t>1.889){m.whoosh=false;reset()}
  }else if(state==='fire'){
    lock(5.81,.66)
    m.roar=.686*curve(0,.691,.778,1.186)
    m.spread=.42*curve(.013,.918,2.218,2.957)
    m.jaw=.89*curve(.316,1.048,2.423,2.827)
    m.cast=curve(.798,1.166,2.53,2.967)
    m.glow=curve(.126,.921,2.417,2.874)
    m.breath=curve(1.109,1.334,2.39,2.599)
    m.dip=.481*curve(2.55,2.942,3.151,3.593)
    m.aim=m.sign*.159*sin((t-1.81)*3.023)*m.cast
    if(t>1.07&&!m.struck){m.struck=true;g.emit('flame',m)}
    if(t>2.539)m.tell=''
    const dir=wrap(facing(m,p)-m.yaw-m.aim)
    const d=dist(p,m),r=d*cos(dir)
    if(t>=m.nextBurn&&r>3.247&&r<4.73+15.271*m.breath&&abs(d*sin(dir))<.723+r*.148){
      if(m.breath>.561)hurt(g,m,'fire')
      m.nextBurn=t+.326
    }
    if(t>3.617){m.embersAt=3.08;reset()}
  }else if(state==='dazed'){
    m.jaw=.269*curve(0,.271,1.104,1.479)
    m.bite=damp(m.bite,0,7,dt)
    m.dip=curve(0,.31,1.043,1.477)
    if(t>1.479)reset()
  }else if(state==='vault'){
    const from=m.origin,to=m.goal
    const leap=smooth(.628,2.784,t)
    m.yaw=turn(m.yaw,facing(m,p),3.12,dt)
    m.spread=curve(.12,.741,2.51,3.244)
    m.roar=curve(0,.478,.651,1.013)
    m.jaw=m.roar
    m.dip=.694*curve(2.533,2.764,2.799,3.263)
    m.air=curve(.614,1.146,2.247,2.761)
    m.flap=t*5.548-2.35;m.beat=1
    m.x=lerp(from.x,to.x,leap);m.z=lerp(from.z,to.z,leap)
    m.y=lerp(from.y,g.world.land.floor(to.x,to.z),leap)+5.47*sin(leap*PI)
    m.tell='Ashwing takes flight'
    if(t>.657&&t<2.673&&!m.struck){m.struck=true;g.emit('wing',m)}
    if(t>2.673&&m.struck){m.struck=false;g.emit('impact',m);g.cameraKick=.77;m.tell=''}
    if(t>3.284){reset();m.cool=.144;m.pattern=3}
  }
}
