import {Quaternion,Euler} from 'three'
import {TAU,V,hypot,atan2,sin,cos,lerp,clamp,smooth} from '../math.js'
import {feet,rhythm,hoofPlan} from './hoofbeats.js'
const euler=new Euler(0,0,0,'YXZ')
const ground=new Quaternion(),body=new Quaternion(),inv=new Quaternion(),axis=new Quaternion()
const fetlock=new Quaternion(),sole=new Quaternion(),temp=new Quaternion()
const xAxis=V(1,0,0)
const trunk=V(),shoulder=V(),goal=V(),offset=V(),shift=V()
const flex=(l,m,d)=>Math.acos(clamp((l*l+d*d-m*m)/(2*l*d),-1,1))

function legChain(rig,foot){
  const {front,side}=foot
  const bones=front?['fore','elbow','knee','wrist','frontFoot']:['hind','stifle','hock','fetlock','rearFoot']
  const keys=bones.map(b=>b+(side<0?'.L':'.R'))
  const [a,b,c,d,e]=keys.map(k=>rig.by[k])
  const [start,A,B,C,end]=keys.map(k=>rig.base[k])
  const tilt=v=>atan2(-v.z,-v.y)
  return {a,b,c,d,e,start,end,t0:tilt(A),t1:tilt(B),t2:tilt(C),l0:A.length(),l1:B.length(),l2:C.length()}
}

function plant(rig,m,foot,beat,i){
  const {front,side}=foot
  const {a,b,c,d,e,start,end,t0,t1,t2,l0,l1,l2}=rig.chains[i]
  const plan=m.shoes?.[foot.name]||hoofPlan(m,foot,beat)
  const {x,z,lift,flex:heel,swing}=plan
  const slope=plan.pitch??m.pitch??0
  const bank=plan.roll??m.roll??0
  const height=plan.y??(-z*sin(slope)+x*sin(bank))
  // Work backwards from the middle of the shoe. Both pastern and hoof
  // roll with the bank, then curl independently in the recovery arc.
  sole.setFromEuler(euler.set(slope+heel,0,bank,'YXZ'))
  fetlock.setFromEuler(euler.set(slope+heel*.61,0,bank*.79,'YXZ'))
  goal.set(x,height+lift,z)
  goal.sub(offset.set(0,-.098,-.016).applyQuaternion(sole))
  goal.sub(offset.copy(end).applyQuaternion(fetlock))
  shoulder.copy(start).applyQuaternion(body).add(trunk)
  // The scapula slides on the ribcage as the leg reaches. Translate the
  // proximal joint only as far as required to respect all three bone lengths.
  shift.set(goal.x-shoulder.x,0,clamp((goal.z-shoulder.z)*(front?.236:.168),-.156,.156))
  const ahead=shoulder.z+shift.z-goal.z
  const down=shoulder.y-goal.y
  const reach=l0+l1+l2-.008
  const maximum=Math.sqrt(Math.max(.04,reach*reach-ahead*ahead))
  const minimum=Math.sqrt(Math.max(.01,(.354+Math.abs(l1-l2))**2-ahead*ahead))
  shift.y=clamp(down,minimum,maximum)-down
  const deltaY=down+shift.y
  const extent=hypot(ahead,deltaY)
  const aim=atan2(ahead,deltaY)
  const spread=flex(l0,l1+l2-.003,extent)
  const preference=t0+ahead*(front?.869:.886)+swing*(front?.523:.617)
  const first=clamp(preference,aim-spread,aim+spread)
  const forward=ahead-l0*sin(first)
  const drop=deltaY-l0*cos(first)
  const middle=atan2(forward,drop)
  const d12=clamp(hypot(forward,drop),Math.abs(l1-l2)+.0001,l1+l2-.0001)
  const direction=front?1:-1
  const second=middle+direction*flex(l1,l2,d12)-t1
  const third=middle-direction*flex(l2,l1,d12)-t2
  a.position.copy(start).add(shift.applyQuaternion(inv))
  a.quaternion.copy(inv).multiply(axis.setFromAxisAngle(xAxis,first-t0))
  b.quaternion.setFromAxisAngle(xAxis,second-first+t0)
  c.quaternion.setFromAxisAngle(xAxis,third-second)
  d.quaternion.setFromAxisAngle(xAxis,-third).multiply(fetlock)
  e.quaternion.copy(fetlock).invert().multiply(sole)
}

export function animateHorse(rig,m,t) {
  rig.reset()
  rig.chains??=feet.map(f=>legChain(rig,f))
  const beat=rhythm(m)
  const walk=m.moving||0,{trot,gallop}=beat
  const phase=m.phase*TAU
  const step=lerp(sin(phase*2),sin(phase-.44),gallop)
  const slow=-.011+.017*sin(phase*2+.8)
  const spring=-.024+.036*cos(phase*2+.831)
  const bound=-.016+.052*cos(phase)
  const bob=.0051*sin(t*1.91)+walk*lerp(lerp(slow,spring,trot),bound,gallop)
  const pitch=walk*lerp(.019*cos(phase+.15),.094*sin(phase-.027),gallop)
  const head=.057*sin(t*.81)+.021*sin(4.7*t)
  const wait=Math.pow(Math.max(0,sin(t*.646-2)),4)*(1.-walk)
  // Rotate around the barrel instead of the ground, keeping the saddle
  // above the horse's centre of gravity on a steep slope.
  ground.setFromEuler(euler.set(m.pitch||0,0,m.roll||0,'YXZ'))
  trunk.set(.014*walk*sin(phase),rig.base.barrel.y*cos(m.pitch||0)*cos(m.roll||0)+bob,0)
  rig.by.barrel.position.copy(trunk).applyQuaternion(temp.copy(ground).invert())
  rig.rotate('barrel',pitch,0,.018*walk*sin(phase))
  body.copy(ground).multiply(rig.by.barrel.quaternion)
  inv.copy(body).invert()
  rig.rotate('neck',-.021+head*.54+step*.054*walk-.261*wait,-.126*(1-walk)*sin(t*.673),0)
  rig.rotate('poll',head*.61-.27*wait-.075*gallop+.044*step*walk,(1-walk)*(.19*sin(t*1.014)+.086),.024*sin(t*1.27))
  for(let i=0;i<4;i++)plant(rig,m,feet[i],beat,i)
  const cycle=(t+.31*sin(t*.69)+.14*cos(t*.463))%5.17
  const blink=smooth(0,.056,cycle)*(1.-smooth(.089,.174,cycle))
  const snort=.42+.18*walk+.37*sin(3.621*t)+.091*step*walk
  for(const k of ['L','R']){
    const s=k==='L'?-1:1
    rig.rotate('ear.'+k,.184*sin(t*5+s)*Math.pow(sin(.754*t),6),.14*s,.092*cos(t*3+s))
    rig.translate('eyelid.'+k,s*.0033*blink,-.0312*blink,-.00114*blink)
    const close=smooth(.496,1.,blink)
    rig.translate('globe.'+k,-s*.00631*close,0,.00214*close)
    rig.translate('flare.'+k,s*.0059*snort,.0014*snort,-.0022*snort)
  }
  rig.rotate('tail',-.12-.63*walk+.12*sin(t*3.9),0,.16*cos(3.3*t)+.23*sin(.89*t))
  rig.rotate('switch',.17*sin(t*4.2),.12*sin(t*3.3),.31*sin(t*2.94))
  rig.update(m.x,m.y,m.z,m.yaw,1,m.pitch||0,m.roll||0)
  return rig.point('barrel',V(),V(0,-.464,0))
}
