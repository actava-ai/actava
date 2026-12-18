import {PI,sin,cos,smooth,lerp} from '../math.js'
import {bladeSpan} from '../watch.js'

// Osric grips the long sword with both hands. Positions specify the right
// fist in unscaled actor space. The left fist follows the lower grip.
const pose={}
function towards(p,w,lean,twist,roll,x,y,z,pitch,yaw,bank){
  p.lean=lerp(p.lean,lean,w)
  p.twist=lerp(p.twist,twist,w)
  p.roll=lerp(p.roll,roll,w)
  p.x=lerp(p.x,x,w);p.y=lerp(p.y,y,w);p.z=lerp(p.z,z,w)
  p.pitch=lerp(p.pitch,pitch,w);p.yaw=lerp(p.yaw,yaw,w);p.bank=lerp(p.bank,bank,w)
}

export function kingPose(m,t,action,bob,phase,lean,twist,roll,wound){
  const p=pose,torso=sin(t*1.877),foot=cos(2*PI*m.phase)
  const advance=m.moving,brace=m.shield
  p.lean=lean-.03;p.twist=.112+twist*.443;p.roll=roll*.563
  p.pitch=.339+.038*torso-.194*advance
  p.yaw=-.867+.083*foot*advance;p.bank=1.12
  p.x=.046-.021*foot*advance;p.y=1.206+.011*torso+bob;p.z=-.414-.059*advance
  p.head=-.127+.017*torso;p.gaze=0;p.knee=0
  towards(p,brace,-.171,.162,-.081,.032,1.346+bob,-.469,.691,1.241,.906)
  const state=m.state
  if(state==='rising'||state==='release'){
    const u=m.elapsed,arise=state==='rising'
    const rest=arise?1.-smooth(2.139,3.523,u):smooth(0,.837,u)
    const knee=p.knee=arise?1-smooth(1.034,2.186,u):smooth(.427,1.437,u)
    const bow=arise?1-smooth(.877,1.648,u):smooth(.863,1.981,u)
    p.head=lerp(p.head,-.44*bow+.069*(1.-bow),rest)
    p.gaze=rest*.127*(1.-bow)
    const draw=arise?sin(PI*smooth(2.138,3.327,u)):sin(PI*smooth(.0,.836,u))
    towards(p,rest,-.123-.106*bow,.019,.023,-.018,bladeSpan+.001,-.416,-PI*.5,0,.105)
    p.y+=.193*draw
    p.z-=.04*draw
  }else if(action?.type==='cast'){
    const hit=action.contact
    const wind=smooth(0,.318,phase)
    const thrust=smooth(hit-.173,hit,phase)
    const hold=1-smooth(.788,1,phase)
    const heavy=sin(PI*smooth(hit-.191,hit+.071,phase))
    const drop=(1.-thrust)*.419
    towards(p,wind*hold,.123-.294*thrust-.086*heavy,-.096+.111*thrust,.041,
      -.017,bladeSpan+.001+drop,-.498+.233*(1.-thrust),-PI*.5,-.24+.24*thrust,1.047)
    p.head=lerp(p.head,.327-.674*thrust,wind*hold)
  }else if(action?.type==='cleave'){
    const hit=action.contact
    const reach=smooth(hit-.166,hit,phase)
    const thru=smooth(hit,hit+.172,phase)
    const u=reach*.5+.5*thru
    const impact=sin(PI*u)
    const w=smooth(0,hit-.183,phase)*(1-smooth(hit+.191,1,phase))
    if(action.heavy){
      towards(p,w,.189-.521*reach-.09*thru,-.167+.279*u,-.061+.113*u,
        .017,bob+1.942-.521*reach-.326*thru,-.221-.413*reach+.139*thru,
        1.898-2.209*reach-.496*thru,-.143+.18*u,.08)
    }else if(action.combo===2){
      const push=reach-.522*thru
      towards(p,w,-.011-.396*push,-.52+.651*push,.061-.079*push,
        .171-.145*push,bob+1.169+.026*impact,-.236-.481*push,
        .112-.312*push,-.203+.222*push,1.421)
    }else{
      const side=action.combo===1?-1:1
      const arc=(smooth(hit-.166,hit+.166,phase)*2.-1.)*side
      towards(p,w,-.136-.147*u,arc*.891+.032,-.062*arc,
        -.244*arc,bob+1.285-.154*u,-.549+.363*arc*arc,
        side*(.339-.827*u)-.174,arc*1.843,side*1.153)
    }
  }
  if(wound){
    towards(p,wound,.224,-.311,.128,.201,1.041,-.251,-.51,-1.337,1.13)
    p.head-=.15*wound
  }
  return p
}

// Rest on the left knee. Roll that boot onto its toe as it goes back,
// with the right foot braced forward and the sword point on the stone.
export function kneel(foot,s,w){
  const front=s>0
  foot.pitch=lerp(foot.pitch,front?0:-1.224,w)
  foot.x=lerp(foot.x,front?.247:-.171,w)
  foot.z=lerp(foot.z,front?-.463:.384,w)
  foot.y=.1086*cos(foot.pitch)-.231*sin(foot.pitch)
  foot.yaw=lerp(foot.yaw,front?-.213:.16,w)
}
