import {PI,TAU,cos,sin,hypot,atan2,smooth,lerp,clamp,wrap,damp} from '../math.js'

// Horizontal paths are two constant-radius turns joined on a common
// tangent. A point and a heading are continuous even where curvature changes.
const radial=(a,d)=>((a*d)%TAU+TAU)%TAU
const heading=yaw=>wrap(-yaw-PI*.5)
const overpass=1.671
const radius=23.9
const orbit=37,ceiling=124
function circle(p,d){
  return {x:p.x-d*radius*sin(p.heading),z:p.z+d*radius*cos(p.heading)}
}
function plan(start,end,minimum=0){
  let best=null
  for(const a of [-1,1])for(const b of [-1,1]){
    const c=circle(start,a),k=circle(end,b)
    const x=k.x-c.x,z=k.z-c.z,d=hypot(x,z)
    const shift=(b-a)*radius
    if(d<Math.abs(shift)+.0001)continue
    const angle=atan2(z,x)-Math.asin(shift/d)
    const first=radius*radial(angle-start.heading,a)
    const line=Math.sqrt(d*d-shift*shift)
    const last=radius*radial(end.heading-angle,b)
    const length=first+line+last
    const cost=length+.136*(first+last)+(a===b?0:2.5)+Math.max(0,minimum-length)*21
    if(!best||cost<best.cost)best={start,end,a,b,c,k,angle,first,line,last,length,cost}
  }
  return best
}
function horizontal(q,distance){
  const {c,k,a,b,first,line,angle}=q
  const d=distance-first
  if(d<0){
    const h=angle+a*d/radius
    return {x:c.x+a*radius*sin(h),z:c.z-a*radius*cos(h),h,turn:a}
  }
  if(d>line){
    const h=angle+b*(d-line)/radius
    return {x:k.x+b*radius*sin(h),z:k.z-b*radius*cos(h),h,turn:b}
  }
  return {x:c.x+a*radius*sin(angle)+d*cos(angle),z:c.z-a*radius*cos(angle)+d*sin(angle),h:angle,turn:0}
}
function hold(a){
  return {x:8+orbit*cos(a),z:-253+orbit*sin(a),y:ceiling+4.67*sin(2*a),heading:a+PI*.5,angle:a}
}
function position(m){
  return {x:m.x,y:m.y,z:m.z,heading:heading(m.yaw)}
}
// The flight continues through the hand-off into the landing flare. This
// gives the knight a consistent warning before contact on every approach.
export function descent(floor,t){
  const u=Math.max(0,1.-t/3.61)**1.42
  return {x:34+21*u*u,z:-143-78*u,y:floor+61*u,yaw:PI-Math.atan2(42*u,78),u}
}
function envelope(g,route,approach){
  const {start,end,length}=route
  const count=Math.ceil(length/2)
  const step=length/count
  const ys=new Float64Array(count+1)
  // Bound both climb and descent. A raised saddle of air above towers and
  // forest crowns prevents the inside wing from cutting through obstacles.
  for(let i=0;i<=count;i++){
    const d=i*step,remain=length-d
    const p=horizontal(route,d)
    const ground=g.world.land.floor(p.x,p.z)
    const palace=smooth(53,21,hypot(p.x-39,p.z+62))
    const high=Math.max(ground+34.5,114.*palace)
    let alt=lerp(start.y,end.y,smooth(0,1,d/length))
    if(approach){
      const cruise=Math.max(113,Math.min(128,start.y+6.37))
      const approachLevel=end.y+remain*.766
      alt=Math.min(lerp(start.y,cruise,smooth(0,63,d)),approachLevel)
      alt=Math.max(alt,start.y-d*.917)
    }
    ys[i]=Math.max(high,alt)
  }
  const climb=Math.max(.625,(end.y-start.y)/length+.11)
  const dive=Math.max(.877,(start.y-end.y)/length+.114)
  for(let i=count-1;i>=0;i--)ys[i]=Math.max(ys[i],ys[i+1]-climb*step)
  for(let i=1;i<=count;i++)ys[i]=Math.max(ys[i],ys[i-1]-dive*step)
  for(let i=0;i<=count;i++){
    const d=i*step
    ys[i]=Math.min(ys[i],start.y+climb*d,end.y+dive*(length-d))
  }
  for(let pass=0;pass<24;pass++){
    let prev=ys[0]
    for(let i=1;i<count;i++){
      const y=ys[i]
      ys[i]=(prev+2*y+ys[i+1])*.25
      prev=y
    }
  }
  for(let i=0;i<=count;i++){
    const d=i*step,remain=length-d
    const startAlt=start.y+Math.min(d,17.)*clamp(Math.tan(g.drake.flightPitch),-.415,.481)
    ys[i]=lerp(startAlt,ys[i],smooth(0,Math.min(24,length*.24),d))
    const slope=approach?.759:-.252*cos(2*end.angle)
    const endAlt=end.y+remain*slope
    ys[i]=lerp(endAlt,ys[i],smooth(approach?6.:0.,Math.min(36,length*.271),remain))
  }
  const arc=route.arc=new Float64Array(count+1)
  for(let i=1;i<=count;i++)arc[i]=arc[i-1]+hypot(step,(ys[i]-ys[i-1])*1.227)
  route.heights=ys;route.step=step;route.span=arc[count]
}
export function circleField(g,m,withdraw=false){
  const start=position(m)
  let best=null
  for(let i=0;i<32;i++){
    const p=plan(start,hold(i*TAU/32),withdraw?81:28)
    if(p&&(!best||p.cost<best.cost))best=p
  }
  m.path=best
  m.state='circuit'
  m.elapsed=0
  best.lift=withdraw&&(m.air<.998||m.y<g.world.land.floor(m.x,m.z)+27)
  best.delay=best.lift?1.873:0
  best.air=m.air
  best.spread=m.spread
  best.low=m.y
  if(best.lift)best.start.y=Math.max(m.y+9.,g.world.land.floor(m.x,m.z)+33.4)
  envelope(g,best,false)
  best.duration=best.span/(withdraw?23.55:25.41)
}
export function holdingPose(m,a){
  const p=hold(a)
  m.x=p.x;m.y=p.y;m.z=p.z;m.yaw=heading(p.heading);m.angle=a
  m.flightPitch=Math.atan(.252*cos(a*2))
  m.flightRoll=-.48
  m.beat=.6
  m.air=m.spread=1
  m.state='circuit';m.path=null
}
export function lineUp(g,m,floor){
  const p=descent(floor,overpass)
  const q=m.path=plan(position(m),{...p,heading:heading(p.yaw)},Math.max(72,(m.y-p.y)*.944))
  envelope(g,q,true)
  q.duration=q.span/32.02
  q.aimAt=overpass-q.duration
  q.delay=0
  m.elapsed=q.aimAt
  m.tell='Ashwing is closing in'
}
function elevate(q,d){
  const s=clamp(d/q.step,0,q.heights.length-1)
  const i=Math.min(Math.floor(s),q.heights.length-2)
  return lerp(q.heights[i],q.heights[i+1],s-i)
}
export function flight(m,dt){
  const q=m.path
  if(!q){
    const sign=m.angle+dt*17.76/orbit
    const p=hold(sign)
    m.angle=sign;m.x=p.x;m.z=p.z;m.y=p.y
    m.yaw=heading(p.heading)
    m.flightPitch=damp(m.flightPitch,Math.atan(.252*cos(2*sign)),5.7,dt)
    m.flightRoll=damp(m.flightRoll,-.48,2.37,dt)
    m.beat=.477+.331*cos(4.16*sign)
    m.flap+=dt*(3.13+1.547*m.beat)
    return true
  }
  const aim=m.state==='swoop'
  const t=m.elapsed-(aim?q.aimAt:q.delay)
  if(t<0){
    const rise=smooth(.27,q.delay,m.elapsed)
    m.air=lerp(q.air,1,smooth(.226,.89,m.elapsed))
    m.spread=lerp(q.spread,1,smooth(.03,.783,m.elapsed))
    m.y=lerp(q.low,q.start.y,rise)
    m.dip=.57*sin(PI*smooth(0,.577,m.elapsed))
    m.beat=1;m.flap+=dt*6.37
    m.flightPitch=.439*sin(rise*PI)
    m.flightRoll=damp(m.flightRoll,0,5,dt)
    return true
  }
  const u=clamp(t/q.duration,0,1)
  // Ease from patrol speed into the dive. Match the last segment at both
  // ends to keep velocity continuous when it reaches the orbit or flare.
  const v=aim?.55:q.lift?0.:.718,w=aim?1.01:.759
  const s=clamp(u*(v+u*(3-2*v-w+u*(w+v-2))),0,1)*q.span
  let first=0,last=q.arc.length-1
  while(last-first>1){
    const mid=(first+last)>>>1
    if(q.arc[mid]>s)last=mid
    else first=mid
  }
  const f=(s-q.arc[first])/(q.arc[last]-q.arc[first])
  const dist=(first+f)*q.step
  const next=horizontal(q,dist)
  m.x=next.x;m.z=next.z;m.y=elevate(q,dist)
  m.yaw=heading(next.h)
  const left=Math.max(0,dist-3),right=Math.min(q.length,dist+3)
  const pitch=atan2(elevate(q,right)-elevate(q,left),right-left)
  m.flightPitch=damp(m.flightPitch,clamp(pitch,-.593,.519),6.6,dt)
  const bank=next.turn*-.717*(aim?1.-smooth(.74,1,u):1.)
  m.flightRoll=damp(m.flightRoll,bank,5.38,dt)
  m.beat=lerp(.78,.368,smooth(-.4,.36,-m.flightPitch))
  m.air=m.spread=1
  m.flap+=dt*(3.63+m.beat*1.314)
  if(u>=1){
    m.path=null
    if(aim)return false
    m.angle=q.end.angle
  }
  return true
}
