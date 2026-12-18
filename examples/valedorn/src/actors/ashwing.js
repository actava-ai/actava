import {Euler,Quaternion} from 'three'
import {V,TAU,cos,sin,sat,smooth,lerp,clamp} from '../math.js'
const sides=[[-1,'L'],[1,'R']]
const q=()=>new Quaternion()
const rotation=(x,y,z)=>q().setFromEuler(new Euler(x,y,z,'YXZ'))
const aim=(base,dir)=>q().setFromUnitVectors(base.clone().normalize(),dir.clone().normalize())
const relative=(a,b)=>a.clone().invert().multiply(b)

// Store the absolute orientation of each digit in the folded wing. Blending
// the solutions in chest space keeps all five spars together while the upper
// arm and forearm swing through large opposing rotations.
function folded(rig,s,k){
  const b=rig.base
  const point=(x,y,z)=>V(x*s,y,z)
  const arm=aim(b['elbow.'+k],point(.846,.654,1.48))
  const fore=aim(b['wrist.'+k],point(.103,1.942,-1.74))
  const rays=[]
  for(let i=0;i<5;i++){
    const t=i*.25
    const d=point(.833+.16*sin(t*3)-t*1.346,-1.562-2.21*t,4.612-t*1.146)
    const inner=aim(b['tip'+i+'.'+k],d.clone().add(point(.35,.62,-.04)))
    const outer=aim(b['end'+i+'.'+k],d.clone().add(point(-.31,-.57,-.08)))
    rays.push({inner,outer})
  }
  return {arm,fore,rays}
}
function wing(rig,m,t,s,k,down){
  const b=rig.by,spread=m.spread
  const fold=rig.folds[k]
  const power=m.beat*m.air
  const flap=m.flap
  const swing=.051*sin(t*1.74)+.094*m.roar
  const base=.086+.516*power*sin(flap)+.271*m.roar+.352*(spread-m.air)
  const wrist=base+.232*power*sin(flap-.89)+.061
  const flex=.183*power*cos(flap)
  const tuck=rotation(-.19*down,-.324*s*down,s*(swing-.796*down))
  const upper=tuck.clone().multiply(fold.arm)
  const lower=tuck.multiply(fold.fore)
  upper.slerp(rotation(.086+flex*.31,-.167*s*flex,base*s),spread)
  lower.slerp(rotation(.12+flex,-s*(flex+.086),wrist*s),spread)
  b['shoulder.'+k].quaternion.copy(upper)
  b['elbow.'+k].quaternion.copy(relative(upper,lower))
  for(let i=0;i<5;i++){
    const {inner,outer}=fold.rays[i],u=i*.25
    const bend=.32*power*sin(flap-1.404+u*.223)-.156-.036*sin(t*3.544)
    const flexion=-.068*power*sin(flap-.53)
    const a=lower.clone().multiply(relative(fold.fore,inner).slerp(rotation(flex*.387,flexion*s,bend*s),spread))
    const c=relative(inner,outer).slerp(rotation(flex*.19,flexion*s*.47,(bend-.123)*.747*s),spread)
    b['ray'+i+'.'+k].quaternion.copy(relative(lower,a))
    b['tip'+i+'.'+k].quaternion.copy(c)
  }
}

// Two-link solve above the hock plus a rigid paw. Diagonals lift in pairs
// with a small delay between the hind and fore limbs.
function foot(rig,m,land,s,k,rear,down){
  const pro=rear?'back':'front',name=i=>pro+i+'.'+k
  const rest=rig.base,body=rig.by.body
  const a=rest[name(0)],b=rest[name(1)],c=rest[name(2)],d=rest[name(3)]
  const phase=m.step*TAU+(s<0?Math.PI:0)+(rear?3.579:0)
  const walk=m.walk*(1.-down)
  const place=a.clone().add(b).add(c).add(d).add(rest.body)
  place.z+=cos(phase)*.63*walk+(rear?.569:-.867)*down
  place.x+=s*(.681*down+.077*walk*sin(phase))
  if(m.air<1){
    const x=m.x+place.x*cos(m.yaw)+place.z*sin(m.yaw)
    const z=m.z+place.z*cos(m.yaw)-place.x*sin(m.yaw)
    place.y+=clamp(land.floor(x,z)-m.y,-.314,.442)+Math.max(0,sin(phase))**1.8*.323*walk
  }
  const inverse=body.quaternion.clone().invert()
  const ankle=place.sub(d).sub(body.position).applyQuaternion(inverse).sub(a)
  const length=clamp(ankle.length(),Math.abs(b.length()-c.length())+.001,b.length()+c.length()-.002)
  ankle.setLength(length)
  const reach=.5*(length+(b.lengthSq()-c.lengthSq())/length)
  const guide=V(s*(.247+.34*down),0,rear?-1:1)
  guide.addScaledVector(ankle,-guide.dot(ankle)/(length*length))
  const knee=guide.setLength(Math.sqrt(Math.max(.0,b.lengthSq()-reach**2))).addScaledVector(ankle,reach/length)
  const upper=aim(b,knee).slerp(rotation(rear?1.178:-.236,0,.074*s),m.air)
  const lower=aim(c,ankle.sub(knee)).slerp(rotation(rear?.342:1.351,0,-.093*s),m.air)
  const paw=inverse.slerp(rotation(rear?.909:1.387,0,.068*s),m.air)
  rig.by[name(0)].quaternion.copy(upper)
  rig.by[name(1)].quaternion.copy(relative(upper,lower))
  rig.by[name(2)].quaternion.copy(relative(lower,paw))
}

export function animateDrake(rig,m,t,land){
  rig.reset()
  if(!rig.folds)rig.folds=Object.fromEntries(sides.map(([s,k])=>[k,folded(rig,s,k)]))
  const down=smooth(.136,1.18,m.deadTime)
  const alive=1.-down
  const wave=sin(1.951*t)*alive,phase=m.step*TAU
  const {air,dip,cast,roar,flinch,bite,lash,aim:turn}=m
  const rise=(.043*wave-.044*m.walk*(1.+sin(phase*2))-.318*dip-.176*bite+.131*roar-.153*flinch)
  rig.translate('body',-.116*down,rise-1.065*down, .125*flinch-.204*bite)
  rig.rotate('body',.033*wave+.069*roar-.066*bite-.045*cast,lash*.574+.053*sin(phase)*m.walk,-.314*down+.032*m.walk*cos(phase))
  const tilt=.419*roar-.373*dip-.241*bite-.18*cast-.223*air+.174*flinch-.354*down
  const scan=.249*sin(t*.994)*air+.132*sin(t*.843)*(1.-air)*(1.-m.cast)*(1.-m.bite)
  for(let i=0;i<4;i++){
    rig.rotate('neck.'+i,tilt*(.376-.063*i)+alive*.034*sin(t*1.919-.77*i),.236*(turn+scan)-.122*down+.08*flinch,-.027*lash)
  }
  rig.rotate('skull',-.193*roar+.117*air+.11*dip-.176*cast+.098*down,turn*.076,.08*wave-.322*down)
  rig.rotate('jaw',-.016-alive*(.022*(1.+wave)+.751*m.jaw)-down*.177)
  rig.rotate('tongue',.17*sin(t*9.26)*m.jaw)
  rig.by.lids.scale.y=1.-.953*Math.max(down,smooth(.989,1.,cos(t*1.503+.978)))
  for(let i=0;i<10;i++){
    const trail=alive*(.089*sin(t*1.757-i*.591)+.04*m.walk*sin(phase-i))+.043*down
    rig.rotate('tail.'+i,.018*wave-.038*alive*sin(t*1.896-.353*i)+.037*air-.057*down,trail+.164*lash,0)
  }
  for(const [s,k] of sides){
    foot(rig,m,land,s,k,false,down)
    foot(rig,m,land,s,k,true,down)
    wing(rig,m,t,s,k,down)
  }
  rig.update(m.x,m.y,m.z,m.yaw,m.scale,m.flightPitch,m.flightRoll)
  rig.point('skull',m.mouth,V(0,-.227,-1.457))
  rig.point('tail.9',m.tail,V(0,.097,.793))
}
