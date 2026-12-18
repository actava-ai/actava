import { Euler, Quaternion, Matrix4 } from 'three'
import { PI,TAU,sin,cos,atan2,lerp,clamp,sat,hypot,smooth,wrap,V } from '../math.js'

import {melody,eighth} from '../game/ballad.js'
import {drawHammer,smithHands} from './forging.js'
import {occupation,handsAtWork} from './trades.js'
import {kingPose,kneel} from './osric.js'
import {heightLimit,stepFor} from './gait.js'

const feet={L:{},R:{}}
const sides=[[-1,'L'],[1,'R']]
const euler=new Euler(),q0=new Quaternion(),q1=new Quaternion(),q2=new Quaternion(),inv=new Quaternion()
const v0=V(),v1=V()
const full=(t,start,duration)=>smooth(start,start+duration,t)
const stride=(phase,stance)=>{
  if(phase<stance)return 1-phase*2/stance
  const u=(phase-stance)/(1-stance)
  return -cos(u*PI)-.289*sin(u*TAU)
}
const flex=(l,m,d)=>Math.acos(clamp((l*l+d*d-m*m)/(2*l*d),-1,1))
function hinge(forward,drop,l1,l2,start1,start2,inversion=1) {
  const d=clamp(hypot(forward,drop),Math.abs(l1-l2)+.001,l1+l2-.00001)
  const aim=atan2(forward,drop)
  const a=aim+flex(l1,l2,d)*inversion-start1
  const b=aim-flex(l2,l1,d)*inversion-start2-a
  return [a,b]
}

function legs(rig,motion,time,amount,run,bob,pose) {
  const {mounted,phase}=motion
  const human=motion.role!=='villager'
  const stance=.602-.289*run
  const guard=pose.guard
  for(const [side,k] of sides){
    if(human&&!mounted&&(!motion.dead||motion.unbound)){
      const foot=feet[k]
      const dh=(motion.feet?.[k]||0)-(motion.footSink||0)
      const toward=side*(motion.dodgeSide||1)
      const dive=pose.dodge
      const start=rig.by['thigh.'+k],knee=rig.by['calf.'+k],boot=rig.by['boot.'+k]
      const lateral=motion.strafe||0
      aimPoint.set(foot.x+side*.129*dive,foot.y+dh+.077*dive*(1+toward),foot.z+.168*toward*dive)
      palm.copy(boot.position)
      pole.set(.124*side+.31*lateral,.092,-1)
      bend(start,knee,aimPoint,1)
      boot.quaternion.copy(knee.quaternion).premultiply(start.quaternion).premultiply(rig.by.pelvis.quaternion).invert()
      boot.quaternion.multiply(q0.setFromEuler(euler.set(foot.pitch,foot.yaw,0,'YXZ')))
      continue
    }
    const p=(phase+(side>0?.5:0))%1
    const swing=smooth(stance,1,p)
    const lift=sin(PI*swing)
    const placement=motion.feet?.[k]||0
    const z=(.096+guard*.096)*-side*(1-amount)+amount*(.282+.256*run)*stride(p,stance)
    const down=.829+bob-amount*lift*(.138+.247*run)-placement-.043*guard
    let [thigh,knee]=hinge(z,down,.416,.426,.048,-.047)
    let tilt=-lift*(.39+.61*run)*amount+.177*amount*cos(p*TAU)
    const spread=(human?.068:.029)+guard*.114+pose.dodge*.18
    let roll=side*spread*(1.-.73*amount)
    if(pose.dodge){
      thigh+=pose.dodge*(.54+side*.49);knee-=pose.dodge*.41
    }
    if(mounted){
      // The feet stay in the stirrups as the rider posts in the saddle.
      const thigh=rig.by['thigh.'+k],knee=rig.by['calf.'+k],boot=rig.by['boot.'+k]
      palm.copy(boot.position)
      aimPoint.set(.415*side,.273,-.083)
      pole.set(1.574*side,.13,-1.17)
      bend(thigh,knee,aimPoint,1)
      boot.quaternion.copy(knee.quaternion).premultiply(thigh.quaternion).premultiply(rig.by.pelvis.quaternion).invert()
      boot.quaternion.multiply(q0.setFromEuler(euler.set(-.043,-side*.129,0,'YXZ')))
      if(motion.shift)stepUp(rig,motion,side,k)
      continue
    }
    rig.rotate('thigh.'+k,thigh,0,roll)
    rig.rotate('calf.'+k,knee,0,0)
    rig.rotate('boot.'+k,tilt-thigh-knee,-side*.10,-roll*.47)
  }
}
// Keep the lead boot in the iron while the trailing boot clears the tack.
function stepUp(rig,m,side,k){
  const {v,side:approach,across,along}=m.shift
  const weight=1-smooth(.824,1.,v)
  if(weight<=0)return
  const c=cos(m.pivot),s=sin(m.pivot)
  let x,y,z,t
  const lead=side===approach
  if(lead){
    t=smooth(.015,.29,v)
    x=.432*side
    y=1.069+(1.-t)*.14
    z=-.076
  }else{
    t=smooth(.184,.422,v)
    const sweep=smooth(.305,.905,v),high=sin(sweep*PI)
    x=lerp(approach*.736,side*.434,sweep)
    y=.113+.949*smooth(.25,.581,v)+.912*Math.pow(sin(PI*smooth(.325,.944,v)),.83)
    z=.041+.732*high-.117*sweep
  }
  const dx=x-across,dz=z-along
  const lift=lead?sin(t*PI)*.041:0
  aimPoint.set(lerp(side*.18,c*dx-s*dz,t),lerp(.109-m.riseY,y-m.riseY,t)+lift,
    lerp(.096*side,s*dx+c*dz,t))
  const thigh=rig.by['thigh.'+k],knee=rig.by['calf.'+k],boot=rig.by['boot.'+k]
  palm.copy(boot.position)
  pole.set(side*(lead?.712:1.12),.41,-.936)
  bend(thigh,knee,aimPoint,weight)
  q1.copy(knee.quaternion).premultiply(thigh.quaternion).premultiply(rig.by.pelvis.quaternion).invert()
  q1.multiply(q0.setFromEuler(euler.set(lead?-.064:-.58*sin(PI*v),side*.092,0,'YXZ')))
  boot.quaternion.slerp(q1,weight)
}
// Two-bone IK in the actor's space. The pole vector gives the direction
// the knee or elbow bends when the limb is not fully extended.
const aimPoint=V()
const palm=V(),aim=V(),elbow=V(),forearm=V(),pole=V(),hilt=V(),handGoal=V()
function grasp(rig,k,target,weight){
  if(weight<=0)return
  const side=k==='L'?-1:1
  const upper=rig.by['upper.'+k],lower=rig.by['lower.'+k],hand=rig.by['hand.'+k]
  palm.set(.004*side,-.067,-.033).applyQuaternion(hand.quaternion).add(hand.position)
  pole.set(.79*side,-.71,.436)
  bend(upper,lower,target,weight)
}
// Solve to the wrist itself. Roll the palm onto the cloth or gilded
// sphere after solving the elbow, preserving both pins as the torso breathes.
function regentHand(rig,m,s,k){
  const hand=rig.by['hand.'+k],upper=rig.by['upper.'+k],lower=hand.parent
  const beat=m.line?.side===s?m.line.beat:0
  const lap=s>0
  palm.copy(hand.position)
  pole.set(s*.918,lap?-.723:-1.076,.469)
  if(lap)handGoal.set(.152+.047*beat,.863+.283*beat,-.229-.049*beat)
  else handGoal.set(-.544+.163*beat,1.086+.119*beat,-.171-.062*beat)
  bend(upper,lower,handGoal,1)
  lower.updateWorldMatrix(true,false)
  lower.getWorldQuaternion(inv).invert()
  const angle=lap?.69-.384*beat:.207-.19*beat
  const tilt=lap?-.143+.651*beat:.189+.361*beat
  const roll=s*(1.443-1.317*beat)
  q0.setFromEuler(euler.set(tilt,angle,roll,'YXZ'))
  q1.setFromEuler(euler.set(PI*.5,0,0,'XYZ'))
  hand.quaternion.copy(inv).multiply(q0).multiply(q1)
}

function bend(upper,lower,target,weight){
  upper.parent.updateWorldMatrix(true,false)
  upper.parent.getWorldQuaternion(inv).invert()
  v0.copy(upper.position).applyMatrix4(upper.parent.matrixWorld)
  const l1=lower.position.length(),l2=palm.length()
  aim.copy(target).sub(v0)
  const dist=clamp(aim.length(),.064,l1+l2-.00001)
  aim.normalize()
  const reach=(l1*l1-l2*l2+dist*dist)/(2*dist)
  const elbowOut=Math.sqrt(Math.max(.0,l1*l1-reach*reach))
  pole.addScaledVector(aim,-pole.dot(aim)).normalize()
  elbow.copy(aim).multiplyScalar(reach).addScaledVector(pole,elbowOut)
  forearm.copy(aim).multiplyScalar(dist).sub(elbow).applyQuaternion(inv).normalize()
  elbow.applyQuaternion(inv).normalize()
  q0.setFromUnitVectors(v1.copy(lower.position).normalize(),elbow)
  q2.setFromUnitVectors(palm.normalize(),forearm.applyQuaternion(q1.copy(q0).invert()))
  upper.quaternion.slerp(q0,weight)
  lower.quaternion.slerp(q2,weight)
}
// The pommel and the lower hand must follow the edge during a two-handed cut.
function orientSword(rig,pitch,yaw,roll,weight) {
  const bone=rig.by.blade
  if(!bone)return
  grasp(rig,'R',hilt,weight)
  bone.parent.updateWorldMatrix(true,false)
  bone.parent.getWorldQuaternion(inv).invert()
  q1.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'))
  bone.quaternion.copy(inv.multiply(q1))
  if(weight>0){
    bone.updateWorldMatrix(false,false)
    handGoal.set(0,0,.115).applyMatrix4(bone.matrixWorld)
    grasp(rig,'L',handGoal,weight)
  }
}
// A straight channel in the scabbard fixes the line of the draw. First
// align the point with the mouth, slide it home, then let go of the hilt.
const mouth=V(),handle=V(),out=V(),edge=V(),across=V()
const line=new Matrix4(),swordQ=new Quaternion(),freeQ=new Quaternion(),restGrip=V()
function carrySword(rig,w,mounted){
  const {scabbard,blade}=rig.by
  scabbard.updateWorldMatrix(true,false)
  const tm=scabbard.matrixWorld
  mouth.set(-.001,0,-.017).applyMatrix4(tm)
  out.set(.308,.716,-.703).transformDirection(tm)
  edge.set(1,0,0).transformDirection(tm)
  across.crossVectors(edge,out).normalize()
  edge.crossVectors(out,across).normalize()
  swordQ.setFromRotationMatrix(line.makeBasis(across,edge,out))
  const aim=smooth(.01,.314,w),slide=smooth(.316,.787,w)
  const hold=1-smooth(.806,1,w)
  handle.copy(mouth).addScaledVector(out,.101+1.041*(1-slide))
  blade.updateWorldMatrix(true,false)
  blade.getWorldPosition(restGrip)
  blade.getWorldQuaternion(freeQ)
  handle.lerp(restGrip,1-aim)
  swordQ.slerp(freeQ,1-aim)
  if(!mounted){
    handGoal.copy(mouth).addScaledVector(out,-.112)
    grasp(rig,'L',handGoal,aim*hold)
  }
  grasp(rig,'R',handle,hold*smooth(0,.051,w))
  // The weapon is normally parented to the glove. Express the socket
  // transform in the glove's frame so the hand can release it.
  blade.parent.updateWorldMatrix(true,false)
  blade.position.copy(handle).applyMatrix4(line.copy(blade.parent.matrixWorld).invert())
  blade.parent.getWorldQuaternion(inv).invert()
  blade.quaternion.copy(inv).multiply(swordQ)
}
export function animatePerson(rig,m,t){
  rig.reset()
  const enemy=m.role==='raider',civil=m.role==='villager',hero=m.role==='hero',royal=m.role==='sovereign'
  const amount=m.moving||0,phase=m.phase||0,speed=m.speed||0
  const run=smooth(2.2,6.8,Math.abs(speed))
  const swing=cos(TAU*phase)*(civil||m.mounted?1:m.forward??1),twice=cos(TAU*phase*2)
  const breathe=sin(t*2.18+(m.seed||0)*1.16)
  const action=m.action
  const type=action?.type||''
  const v=action?clamp(action.t/action.duration,0,1):0
  const guard=m.shield||0,mounted=m.mounted
  const stow=m.sheath||0,reachHilt=smooth(.014,.3,stow)*(1.-smooth(.779,.991,stow))
  const dodge=type==='dodge'?Math.pow(sin(v*PI),.7):0
  const wound=type==='stagger'?sin(PI*Math.pow(v,.58)):0
  const attack=type==='strike'||type==='heavy'||type==='cleave'
  const heavy=type==='heavy'||action?.heavy
  const death=m.dead&&!m.unbound?smooth(0,1,m.deadTime/.81):0
  const strideHeight=amount*((.021+.058*run)*-twice-.056+.032*run)
  let bob=mounted?0:strideHeight-.038*guard-.19*dodge-.059*wound-.031*Number(attack)
  if(!civil&&!mounted&&(!m.dead||m.unbound)){
    const wave=cos(2*TAU*(phase+.044))
    const walk=.053+.016*run+.005*sin(PI*run)+(.038+.026*run)*wave
    bob-=strideHeight+amount*walk
    for(const [s,k] of sides){
      const foot=stepFor(m,s,feet[k])
      const limit=heightLimit(foot,s,m.feet?.[k]||0)
      const h=Math.max(0,.041-Math.abs(bob-limit))
      bob=Math.min(bob,limit)-h*h/.164
    }
  }
  const pluck=m.reach&&!m.dead&&!m.mounted?
    smooth(.012,.332,m.reach.t)*(1.-smooth(.339,.716,m.reach.t))*(1.-smooth(1.1,4.41,speed)):0
  bob-=.201*pluck
  const wait=sin(.88*t+(m.seed||0))
  const crouch=m.crouch||0
  const gallop=mounted?smooth(7.3,12.83,speed):0
  const post=mounted?amount*lerp(.006+run*(.019-.022*cos(2*TAU*phase+.39)),.048-.022*cos(TAU*phase-.044),gallop):0
  const pelvisY=(m.regent?-.234:m.seated?-.342:bob)+post-.79*death-(m.footSink||0)-crouch*.18
  rig.translate('pelvis',mounted?0:amount*sin(TAU*phase)*.027,pelvisY,-.025*dodge-(mounted?.029*gallop+.573*post:0))
  rig.rotate('pelvis',death*1.387,mounted?0:-.117*swing*amount,death*.28+(mounted?0:amount*sin(TAU*phase)*.039))
  let lean=-.054-breathe*.009-amount*(.075+.152*run)-.41*dodge+.238*wound-.122*guard
  let twist=(hero?-.137:0)+amount*swing*.266+guard*.143+.025*wait
  let roll=-.052*amount*sin(TAU*phase)+.11*wound-.36*dodge*(m.dodgeSide||1)
  if(!civil&&!mounted){
    roll-=(m.strafe||0)*amount*(.088+.068*run)
    lean+=amount*(1.-(m.forward??1))*.079
  }
  let right=(-.12+.51*amount*swing),rightTurn=0,rightOut=.14+run*.085
  let left=-.15-.58*amount*swing,leftTurn=.0,leftOut=-.138
  let elbowRight=.221+run*.71,elbowLeft=.228+run*.78
  let pitch=-.493-.054*amount+.051*breathe, yaw=-1.041-.092*amount*swing,bank=.11
  if(enemy){right+=.19;elbowRight+=.22;pitch=.29;yaw=-.82}
  if(mounted){
    const rocking=lerp(.046*twice,.137*sin(TAU*phase-.1),gallop)
    lean=-.099-.009*breathe-.073*amount-.154*run-.237*gallop-rocking*amount
    twist=.022;roll=-.038*swing*amount+.059*(m.sway||0)
    left=.39-run*.017;leftTurn=-.38;leftOut=.415;elbowLeft=.854-run*.14
    right=.011-.16*run+.079*gallop*swing;rightOut=.47;elbowRight=.64+.143*run
    pitch=-.27;yaw=-1.41;bank=-.14
    if(m.shift){
      const {v,side}=m.shift
      const pull=sin(v*PI)
      lean=-.059-.69*pull
      roll=.316*pull*side
      twist=.223*pull*side
      rightOut=lerp(.171,.47,v)+.618*pull
      right-=.311*pull
      pitch+=.791*pull
      yaw-=.361*pull
    }
  }else if(civil){
    lean=-.043+breathe*.009-amount*.07
    leftOut=-.083;rightOut=.083
    right=-.14+.45*amount*swing;left=-.132-.45*amount*swing
    if(m.sentry){right=.168;rightOut=.217;elbowRight=.281;leftOut=-.104}
    if(m.lamplight){
      left=lerp(left,.179+.061*wait,m.lamplight)
      leftOut=lerp(leftOut,-.32,m.lamplight)
      elbowLeft=lerp(elbowLeft,1.25+.052*breathe,m.lamplight)
    }
    if(m.captain){right=-.051;left=.15;elbowLeft=.418;leftTurn=.039;leftOut=.108}
    if(m.line){
      const {beat,side,active}=m.line
      if(side<0){
        left+=.243*beat
        leftOut-=.269*beat
        elbowLeft+=.871*beat
        leftTurn-=.287*beat
      }else{
        right+=.217*beat
        rightOut+=.128*beat
        rightTurn+=.361*beat
        elbowRight+=1.04*beat
      }
      twist+=.081*beat*side
      lean-=.022*active+.031*beat
    }else if(m.speech){
      const motion=m.speech*(.5+.5*sin(t*2.54))
      left+=.128*motion;leftOut-=.139*motion;elbowLeft+=.684*motion
      lean-=.028*motion
    }
    if(!m.captain&&!m.sentry&&!m.vendor){
      const style=.5+.5*cos((m.id||1)*1.945)
      const shift=(1.-amount)*.091*sin(t*.91+m.seed)
      lean-=.012*style+amount*.031
      right+=.034*wait+shift
      left-=.026*breathe+shift
      roll+=shift*.41
      rightOut+=.038*style;leftOut-=.024*style
      const rest=(1.-amount)*style
      leftTurn-=.42*rest;elbowLeft+=.59*rest
    }
    if(rig.forge){
      const {lift,check}=drawHammer(rig,t)
      lean=-.293+.297*lift+.088*check
      twist=.086-.379*lift+.063*check
      roll=-.109+.176*lift
    }else if(rig.work){
      occupation(rig.work,m,t)
      const {focus,gesture,attend}=rig.work
      lean-=.074*focus+.036*attend*gesture
      roll+=.043*(gesture-.5)
      twist+=.09*focus*sin(t*1.623+m.seed)
    }else if(m.inspect>.012){
      const k=m.inspect,move=k*(.5+.5*sin(4.9*t+m.seed))
      right+=k*.543+.17*move;rightTurn+=.37*k
      elbowRight+=.753*k-.221*move
      left+=.073*k;elbowLeft+=.912*k;leftTurn-=.343*k
      twist-=.21*k;lean-=.116*k+.052*move
    }else if(m.vendor){
      const gesture=m.line?0:Math.pow(Math.max(0,sin(t*1.96+m.seed)),3)
      right+=gesture*.36;rightOut+=.14*gesture;elbowRight+=.81*gesture
      left+=.15;elbowLeft+=.35+.19*wait
    }
    const rain=m.coatRain||0
    const dodge=m.brace||0
    const wave=m.wave||0
    if(dodge>.01){
      lean-=.187*dodge;roll+=.068*dodge*wait
      elbowLeft+=.61*dodge
      left+=.479*dodge;leftOut-=.137*dodge
      if(!m.sentry){
        rightOut+=.176*dodge;right+=.396*dodge;elbowRight+=.178*dodge
      }
    }
    if(rain>.01){
      lean-=.136*rain
      const w=rain*(.38+.62*smooth(-.317,.05,sin(t*.72+m.seed)))
      left=lerp(left,1.338,w);elbowLeft=lerp(elbowLeft,1.694,w)
      leftTurn=lerp(leftTurn,-.546,w);leftOut=lerp(leftOut,-.628,w)
    }
    if(wave>.01){
      const up=sin(t*8.+m.seed)
      const cheer=wave*(.926+.074*sin(t*4.41+m.seed))
      lean+=.123*wave
      twist+=wave*.065*cos(t*4.21+m.seed)
      left=lerp(left,2.193+.21*up,cheer)
      leftOut=lerp(leftOut,-.471+.258*cos(t*7.64+m.seed),cheer)
      elbowLeft=lerp(elbowLeft,.373+.212*up,cheer)
      if(!m.sentry&&m.id%3===0){
        right=lerp(right,2.13-.26*up,cheer)
        rightOut=lerp(rightOut,.564,cheer);elbowRight=lerp(elbowRight,.42,cheer)
      }
    }
  }
  if(enemy&&!(m.action||m.pursuit)){right=-.09;elbowRight=.19;pitch=-.439;yaw=-.89}
  let twoHands=mounted?0:guard,rideCut=0
  hilt.set(.016,1.358+bob,-.421)
  if(guard>0){
    right=lerp(right,.876,guard);rightTurn=lerp(rightTurn,.197,guard)
    elbowRight=lerp(elbowRight,.986,guard);rightOut=lerp(rightOut,.072,guard)
    left=lerp(left,.49,guard);leftTurn=lerp(leftTurn,.129,guard)
    elbowLeft=lerp(elbowLeft,1.34,guard);leftOut=lerp(leftOut,.31,guard)
    pitch=lerp(pitch,.705,guard);yaw=lerp(yaw,1.01,guard);bank=lerp(bank,1.,guard)
  }
  if(attack&&!royal) {
    const impact=action.contact??.45
    const wind=full(v,0,Math.max(.12,impact-.191))
    const cut=full(v,impact-.165,.339)
    const release=1-full(v,impact+.185,1.-impact-.185)
    const intent=wind*release
    const cross=action.combo===1?-1:1
    const side=(cut*2-1)*cross
    const hit=smooth(0,.48,cut),follow=smooth(.48,1,cut)
    if(mounted){
      const flank=action.flank??1
      const offSide=flank<0
      const chop=heavy?1:action.combo===2?.63:.42
      rideCut=intent
      const arc=2*cut-1
      // Come across above the poll and cut down the unprotected flank.
      const brace=sin(PI*cut)
      lean=lerp(lean,-.192-.23*brace,intent)
      twist=lerp(twist,(offSide?1.436:-.434)+flank*arc*.482,intent)
      roll=lerp(roll,-flank*(.13+.282*brace),intent)
      right=lerp(right,1.211+.934*chop*(1-hit)-.114*brace-.708*follow,intent)
      rightTurn=lerp(rightTurn,offSide?.82:-.31,intent)
      rightOut=lerp(rightOut,offSide?-.18:.344,intent)
      elbowRight=lerp(elbowRight,.172+.64*arc*arc,intent)
      left=lerp(left,.14,intent);leftTurn=lerp(leftTurn,-.38-twist*.39,intent)
      elbowLeft=lerp(elbowLeft,.625,intent)
      const angle=.742+1.48*(1-hit)-.446*follow
      hilt.set(flank*(.682+.137*(1-hit)-.146*follow),1.105+.666*(1-hit)+.104*follow,-.461+.376*(1-hit)-.149*follow)
      // Clear the neck when the sword passes across the reins.
      const high=offSide?sin(PI*intent)*1.184:0
      pitch=lerp(pitch,lerp(1.19*chop,-.726,hit)+.389*follow,intent)+high
      yaw=lerp(yaw,-flank*angle,intent)
      bank=lerp(bank,flank*.834,intent)
    }else if(heavy){
      lean+=intent*lerp(.22,-.36,cut)
      twist+=intent*lerp(-.39,.49,cut)
      right=lerp(right,2.427-1.79*cut,intent);rightTurn=lerp(rightTurn,-.066,intent)
      rightOut=lerp(rightOut,.067+.023*cut,intent)
      elbowRight=lerp(elbowRight,.91-.69*cut,intent)
      pitch=lerp(pitch,lerp(1.936,-.261,sat(cut/.48))-.844*follow,intent)
      yaw=lerp(yaw,-.253+.302*hit+.161*follow,intent)
      bank=lerp(bank,.044,intent)
      twoHands=lerp(twoHands,1,intent)
      hilt.set(.037-.069*cut,bob+1.964-.518*hit-.409*follow,-.188-.407*hit+.139*follow)
      left=lerp(left,1.73-1.81*cut,intent);elbowLeft=lerp(elbowLeft,1.1,intent)
      leftOut=lerp(leftOut,.21,intent)
    }else if(action.combo===2){
      // Point-first lunge. Keep the point extended through the impact beat.
      const reach=hit*(1-.438*follow)
      twist=lerp(twist,-.573+1.32*reach,intent)
      roll=lerp(roll,-.136+.25*reach,intent)
      lean=lerp(lean,-.064-.327*reach,intent)
      right=lerp(right,-.533+1.757*reach,intent)
      rightTurn=lerp(rightTurn,.362-.89*reach,intent)
      rightOut=lerp(rightOut,.341-.423*reach,intent)
      elbowRight=lerp(elbowRight,1.397-1.35*reach,intent)
      left=lerp(left,.62-1.32*reach,intent)
      leftOut=lerp(leftOut,-.49,intent)
      elbowLeft=lerp(elbowLeft,.674-.436*reach,intent)
      pitch=lerp(pitch,.146-.266*reach,intent)
      yaw=lerp(yaw,.365-.389*reach,intent)
      bank=lerp(bank,1.26,intent)
    }else{
      twist+=intent*(side*.911+.149)
      lean+=intent*(-.067-.096*cut)
      roll+=intent*side*.126
      right=lerp(right,1.314+.207*cross*(1.-cut)-.317*cut,intent)
      rightTurn=lerp(rightTurn,.041+.433*side,intent)
      rightOut=lerp(rightOut,.175+.184*(1-cut),intent)
      elbowRight=lerp(elbowRight,.191+.654*side*side,intent)
      left=lerp(left,-.06+.26*side,intent)
      leftOut-=intent*(.53-.27*side)
      elbowLeft+=intent*.329
      pitch=lerp(pitch,cross*(.486-1.054*cut)-.031,intent)
      yaw=lerp(yaw,side*1.69+.417,intent)
      bank=lerp(bank,cross*(1.19-.23*cut),intent)
    }
  }
  if(reachHilt>0){
    twist=lerp(twist,.653,reachHilt)
    lean=lerp(lean,.078,reachHilt)
  }
  if(m.bard){
    lean=-.029+.034*sin(t*TAU/(6*eighth))
    roll=.045*sin(t*TAU/(12*eighth))
    twist=.073*sin(t*TAU/(12*eighth)+.832)
  }
  if(m.seated){
    const talk=m.speech||0
    lean=.117+.041*wait+.037*talk
    twist=.168*breathe
    right=.174+.18*talk;elbowRight=1.164+.38*talk
    left=.244;elbowLeft=1.322+.062*wait
    rightOut=.176;leftOut=-.226
  }
  if(m.regent){
    const beat=m.line?.beat||0
    lean=.025+.014*breathe-.086*beat
    twist=.031*wait+.081*beat*(m.line?.side||0)
    roll=.012*wait
  }
  if(pluck>0){
    lean-=.702*pluck;twist-=.235*pluck;roll+=.09*pluck
    right-=.659*pluck;rightOut+=.428*pluck
    pitch+=.209*pluck;bank-=.519*pluck
  }
  let king
  if(royal){
    king=kingPose(m,t,action,bob,v,lean,twist,roll,wound)
    lean=king.lean;twist=king.twist;roll=king.roll
    hilt.set(king.x,king.y,king.z)
    twoHands=1
    pitch=king.pitch-.31*wound;yaw=king.yaw;bank=king.bank
    if(king.knee){
      for(const [side,k] of sides)kneel(feet[k],side,king.knee)
      rig.translate('pelvis',0,lerp(pelvisY,-.419,king.knee),0)
    }
  }
  rig.rotate('spine',lean+death*.24,twist,roll)
  rig.translate('spine',0,.004*breathe,0)
  rig.rotate('neck',-.32*lean+death*.53,-twist*.41,-roll*.5)
  const speech=m.speech||0,line=m.line
  const nod=royal?king.head:-(m.smith?.468:0)-.351*(rig.work?.focus||0)-.313*pluck+.176*(m.tip||0)+(line?line.nod:.036*speech*sin(t*5.513))+.128*(civil&&m.wave||0)-.076*(m.coatRain||0)
  rig.rotate('head',-.47*lean+.021*wait-.231*wound+nod,-twist*.39+(royal?king.gaze+.023*wait:(line?.029:.088)*wait)+(m.look||0)+.113*(line?.glance||0),.018*breathe+.027*speech*sin(t*2.87))
  if(rig.by.eyelid){
    const dt=(t+(m.seed||0))%(3.81+.294*sin(m.id||0))
    const lid=death?1:Math.max(line?.squint||0,smooth(0,.073,dt)*(1-smooth(.073,.157,dt)))
    rig.translate('eyelid',0,-lid*.00986,-lid*.00349)
    const syllable=Math.max(0,.481+.26*sin(t*19.51)+.25*sin(t*30.6)*sin(t*4.087)+.136*cos(t*9.47))
    rig.rotate('jaw',-(line?.087*line.jaw:.075*speech*syllable)-.0036*amount-.071*(civil&&m.wave||0)-.044*(m.brace||0))
    if(rig.by.lip&&line){
      const {round,width,smile,jaw}=line
      rig.translate('lip',0,.0014*jaw+.00048*width,-.00198*round-.0007*jaw)
      for(const [s,k] of sides)rig.translate('corner.'+k,
        s*(.00147*width-.0021*round+.00148*smile),.00362*smile-.00093*jaw,-.00138*round+.00129*smile)
    }
    if(rig.by['brow.L'])for(const [s,k] of sides){
      const lift=line?.871*line.lift-.136*line.jaw+.273*s*line.glance:(.515+.375*sin(t*4.133+s*.684)+.186*cos(t*8.24))*speech
      const frown=line?.frown||0,sad=line?.grief||0
      rig.translate('brow.'+k,-s*(frown*.00186+sad*.00121),
        lift*.00248-.000341*lid-.00169*frown+.00223*sad,-lift*.000244-.00024*sad)
      rig.rotate('brow.'+k,0,0,s*(-.048*lift+.096*frown-.119*sad))
    }
  }
  rig.rotate('upper.R',right-.47*dodge-.34*wound,rightTurn,rightOut+.49*dodge+.34*wound)
  rig.rotate('upper.L',left+.51*dodge,leftTurn,leftOut-.386*wound)
  rig.rotate('lower.R',elbowRight,.0,.012)
  rig.rotate('lower.L',elbowLeft,0,.013)
  rig.rotate('hand.R',-.068,.074,0)
  rig.rotate('hand.L',-.081,-.057,0)
  if(m.regent){
    for(const [s,k] of sides){
      regentHand(rig,m,s,k)
      rig.rotate('thigh.'+k,1.374,-s*.112,s*.013)
      rig.rotate('calf.'+k,-1.412)
    }
  }else if(m.seated)for(const [s,k] of sides){
    // The bench top is 53 cm high. Knees project under the trestle.
    rig.rotate('thigh.'+k,1.358,-s*.125,s*.052)
    rig.rotate('calf.'+k,-1.431)
    rig.rotate('boot.'+k,.073,-s*.086)
  }else legs(rig,m,t,amount,run,bob,{guard,dodge})
  if(pluck>0){
    const reach=clamp(m.reach.distance,.342,.966)
    const lift=.187*smooth(.313,.596,m.reach.t)
    handGoal.set(-reach*.208,.73+clamp(m.reach.offset,-.141,.198)+lift,-reach*.944+lift)
    grasp(rig,'L',handGoal,pluck)
  }
  if(rig.forge)smithHands(rig,grasp)
  if(rig.work)handsAtWork(rig,m,grasp)
  if(m.letter){
    const reach=m.inspect||0
    handGoal.set(.176+.056*reach,1.118+.064*reach+.025*sin(3.7*t),-.313-.207*reach)
    grasp(rig,'R',handGoal,1)
  }
  if(m.seated&&rig.cup){
    // From the board to the lower lip, rotate the vessel around its rim.
    // The right wrist follows the handle throughout the motion.
    const sip=m.sip||0,tip=m.tip||0
    const cup=rig.cup.makeRotationX(.642*sip+.627*tip)
    rig.by.head.updateWorldMatrix(true,false)
    v0.set(0,.004,-.137).applyMatrix4(rig.by.head.matrixWorld)
    v1.set(0,.176,.061).applyMatrix4(cup)
    v0.sub(v1).lerp(v1.set(.127,.894,-.511),1-sip)
    v0.y+=sin(sip*PI)*.052
    cup.setPosition(v0)
    handGoal.set(.109,.091,0).applyMatrix4(cup)
    grasp(rig,'R',handGoal,1.)
    handGoal.set(-.397,.944+.144*speech,-.506+.127*speech)
    grasp(rig,'L',handGoal,1.)
  }
  if(m.bard){
    const beat=t/eighth,index=Math.floor(beat)
    const fret=k=>.513-.0233*(melody(k)%7)
    const finger=lerp(fret(index),fret(index+1),smooth(.54,1.,beat-index))
    const pick=.083*sin(beat*PI)
    const play=(side,u,v,depth)=>{
      const x=.139+.936*u+.351*v,y=1.236-.351*u+.936*v
      rig.by.spine.updateWorldMatrix(true,false)
      handGoal.set(x,y-1.084,-depth).applyMatrix4(rig.by.spine.matrixWorld)
      grasp(rig,side,handGoal,1)
    }
    play('L',-finger,.0,.376)
    play('R',.015,pick,.437)
  }
  if(mounted){
    grasp(rig,'R',hilt,rideCut)
    handGoal.set(.014,1.18-.037*run+.451*post,-.348-.059*run-.081*gallop)
    if(m.shift){
      const {v,across,along}=m.shift
      const reach=smooth(0,.164,v)*(1-smooth(.59,1,v))
      const c=cos(m.pivot),s=sin(m.pivot)
      const u=-across,z=-.342-along
      handGoal.lerp(aimPoint.set(c*u-s*z,1.799-m.riseY,s*u+c*z),reach)
      grasp(rig,'L',handGoal,smooth(0,.16,v))
    }else grasp(rig,'L',handGoal,1)
  }
  if(m.kindling){
    // Both gauntlets close round the hilt, draw the sword over the
    // right shoulder, then bring the point down over the signal bowl.
    const u=m.kindling.t,w=smooth(.096,.46,u)*(1.-smooth(1.248,1.631,u))
    const out=smooth(.449,.744,u),rise=smooth(.861,1.391,u)
    hilt.set(.238-.193*out,1.474+bob-.044*out+.189*rise,-.304-.235*out+.136*rise)
    twoHands=w
    pitch=lerp(pitch,1.19-.995*out+.621*rise,w)
    yaw=lerp(yaw,-.589+.641*out-.043*rise,w)
    bank=lerp(bank,.231+.931*out,w)
  }
  if(rig.by.blade)orientSword(rig,pitch+wound*.31,yaw,bank,twoHands)
  if(rig.by.scabbard){
    const angle=mounted?-.417-.047*amount:-.118-.142*amount
    rig.rotate('scabbard',lerp(angle,-.157,reachHilt),lerp(mounted?-.312:-.155,-.565,reachHilt),.051)
    if(stow>0)carrySword(rig,stow,mounted)
  }
  if(rig.by['cape.0']){
    const trail=amount*(.48+.247*run)+.216*dodge
    const sway=(m.sway||0)*.33
    for(let i=0;i<=6;i++){
      const f=i/6,wave=t*3.37-i*.83
      const ripple=(.04+.063*amount)*sin(wave)+.02*sin(wave*2.16)
      let a=i===0?-.017-trail*.79-lean*.62:i===1?-.041-trail*.27:trail*.055
      if(royal&&king.knee)a+=king.knee*[-.057,-.086,-.039,.004,.013,-.253,-.293][i]
      if(mounted)a=[-.08,-.26,-.24,-.37,-.18,.09,.11][i]+(i===0?-.071-lean-.103*run:0)
      rig.rotate('cape.'+i,a+ripple*(.51+f*.57),.045*cos(wave)+sway*(1-f),.042*sin(wave+1)+sway*.21)
    }
    rig.rotate('crest',.035*sin(t*3.71)-amount*.13,-.08+.096*sin(t*2.91),-.088*sin(t*4.21))
  }
  rig.update(m.x,m.y,m.z,m.yaw,m.scale||1,m.pitch||0,m.roll||0)
}

export {animateHorse} from './horse.js'

// Each hoof moves through a support and a recovery arc. Solve the knee in
// the plane of travel after compensating for the terrain at that hoof.
function hoofPose(rig,m,land,side,k,front,gallop,bob,near){
  const suffix='.'+k
  const leg=(front?'fore':'hind')+suffix,knee=(front?'knee':'hock')+suffix,ankle=(front?'toe':'heel')+suffix
  const A=rig.base[knee],B=rig.base[ankle]
  const f=rig.base[leg],step=m.moving
  const walk=front?side<0?0:.5:side<0?.736:.236
  const bound=front?side<0?.132:.236:side<0?.606:.718
  const phase=(m.phase+lerp(walk,bound,gallop))%1
  const stance=lerp(.648,.273,gallop)
  const u=sat((phase-stance)/(1-stance))
  const swing=sin(PI*u)*step
  const fwd=step*(m.deer?.234:.162)*(1+.427*gallop)*stride(phase,stance)+side*.016*(1-step)
  const lift=(m.deer?.121:.095)*(1+gallop)*swing
  const z=f.z+A.z+B.z-fwd
  let offset=0
  if(near){
    const x=f.x*m.scale,v=z*m.scale
    const c=cos(m.yaw),s=sin(m.yaw)
    const h=land.floor(m.x+c*x+s*v,m.z-s*x+c*v)
    offset=clamp((h-m.y)/m.scale+sin(m.pitch)*z,-.072,.137)
  }
  const [a,b]=hinge(-A.z-B.z+fwd,-A.y-B.y+bob-lift-offset,A.length(),B.length(),atan2(-A.z,-A.y),atan2(-B.z,-B.y),front?1:-1)
  rig.rotate(leg,a)
  rig.rotate(knee,b)
  rig.rotate(ankle,-a-b-swing*.60)
}
export function animateAnimal(rig,m,clock,land,near=true){
  rig.reset()
  const t=clock+m.seed,phase=m.phase*TAU
  const {moving:step,graze}=m
  const gallop=smooth(m.deer?1.51:.969,m.deer?6.25:2.541,m.speed)
  if(m.fowl){
    const peck=graze*(.56+.44*Math.pow(.5+.5*sin(9.13*t),2))
    const body=step*(.013*sin(phase*2)-.008)-.036*peck
    rig.translate('spine',0,body,0)
    rig.rotate('spine',-.196*peck-.062*step,.011*sin(phase),.049*step*sin(phase))
    rig.rotate('neck',-1.952*peck+.153*sin(1.683*t)+.218*step*sin(phase*2),m.look)
    rig.rotate('face',.994*peck+.069*cos(8.159*t),.161*sin(t*4.19),.102*cos(4.41*t))
    rig.rotate('tail',-.201+.132*cos(t*4.4),.147*sin(3.84*t))
    for(const [s,k] of sides){
      rig.rotate('wing.'+k,0,(.061+gallop*.448)*s,s*(.061+gallop*(.665+.47*sin(32*t))))
      rig.rotate('toe.'+k,.196*peck+step*(s*.473*cos(phase)+.062))
      rig.translate('toe.'+k,0,-body+step*.041*Math.max(0,s*sin(phase)),0)
    }
  }else{
    const pulse=lerp(sin(phase*2),sin(phase-.445),gallop)
    const bob=-.009+.004*sin(2.331*t)+step*(pulse*(.032+.057*gallop)-.025)
    const lower=(m.deer?2.279:2.31)*graze
    const nod=.068*sin(t*1.176)+.028*cos(t*3.163)+.093*step*pulse
    rig.translate('spine',.012*step*sin(phase),bob,0)
    rig.rotate('neck',-lower+nod+.042*gallop,m.look*.616)
    rig.rotate('face',lower*.502+.03*cos(7.97*t)+.056*cos(t*1.22),m.look*.443,.056*sin(t*1.6))
    rig.rotate('tail',-.45*gallop+.082*cos(6.726*t),.131*sin(t*1.937),sin(8.68*t)*(.081+.344*Math.pow(sin(t*1.32),8)))
    for(const [s,k] of sides){
      rig.rotate('ear.'+k,.291*sin(t*13+s)*Math.pow(sin(2.105*t+s),12),.147*s-.168*m.look,.087*cos(t*3.6+s))
      hoofPose(rig,m,land,s,k,true,gallop,bob,near)
      hoofPose(rig,m,land,s,k,false,gallop,bob,near)
    }
  }
  rig.update(m.x,m.y,m.z,m.yaw,m.scale,m.pitch)
}
