import {PI,TAU,cos,sin,smooth,sat,lerp} from '../math.js'

// One cycle advances both feet. Jogging has a shorter stance and an aerial
// phase, whereas a walk has two short periods with both boots on the ground.
export const strideLength=m=>{
  const sideways=Math.abs(m.strafe||0)
  return (.98+.232*smooth(.65,1.83,m.speed)+2.14*smooth(1.6,7.24,m.speed))*(1-.292*sideways)
}

export function stepFor(m,side,out){
  const forward=m.forward??1,lateral=m.strafe||0
  const guard=m.shield||0,speed=Math.abs(m.speed),move=m.moving
  const run=smooth(1.85,6.95,speed)
  const stance=(.575-.356*Math.pow(run,.672))*(1-.159*Math.abs(lateral))
  const phase=(m.phase+(side>0?.5:0))%1
  const slide=sat(phase/stance)
  const s=sat((phase-stance)/(1-stance))
  const swing=sin(PI*s)
  const span=.5*strideLength(m)*stance
  // Plant the sole at a fixed position in the street until toe-off.
  const step=phase<=stance?1-2*slide:-cos(s*PI)-sin(s*TAU)*(.284+.133*run)
  const reach=span*move*step
  const inward=side*lateral<0
  const offset=.185-.066*move+.066*guard+(.181-.066*guard)*Math.abs(lateral)*move
  out.x=side*offset+lateral*reach
  if(side*out.x<.068)out.x=side*.068
  out.z=side*(.099+.093*guard)*(1-move)-forward*reach+(inward?.051:-.051)*Math.abs(lateral)*swing
  // Roll over the heel and toe on contact. The raised leg tucks back.
  const heel=(1-smooth(.0,.243,slide))*.129
  const toe=smooth(.729,1,slide)*(.217+.268*run)
  const tilt=phase<=stance?heel-toe:lerp(-toe,.129,smooth(.086,.947,s))-swing*(.344+.53*run)
  out.pitch=tilt*move*forward
  const boot=.1086*cos(out.pitch)+Math.max(.08*sin(out.pitch),-.231*sin(out.pitch))
  out.y=boot+move*(swing*swing*(.089+.196*run)+swing*(.032+.019*run))
  out.yaw=-side*(.087+.067*guard)-lateral*.23*move
  return out
}

// Both heels must be reachable at double support. Keep clearance in the
// knees even if a foot is above or below the centre of the pelvis.
export function heightLimit(foot,side,dy){
  const dx=foot.x-.115*side
  const len=Math.sqrt(Math.max(.25,.838*.838-dx*dx-foot.z*foot.z))
  return len+foot.y-.95+dy
}
