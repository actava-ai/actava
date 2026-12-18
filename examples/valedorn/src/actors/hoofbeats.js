import {PI,TAU,smooth,sat,lerp,sin,cos,clamp} from '../math.js'

export const feet=[
  {name:'frontFoot.L',side:-1,front:true,offset:[0,0,.306]},
  {name:'frontFoot.R',side:1,front:true,offset:[.5,.5,.514]},
  {name:'rearFoot.L',side:-1,front:false,offset:[.25,.5,.709]},
  {name:'rearFoot.R',side:1,front:false,offset:[-.25,0,-.093]}
]

// Blend the distance covered by an entire cycle separately from the length
// of stance. The quotient gives the time a hoof must support the animal.
export function rhythm(m){
  const v=m.speed,trot=smooth(2.44,5.227,v),gallop=smooth(7.3,12.83,v)
  const step=.682+.964*smooth(0,2.47,v)
  const length=lerp(lerp(step,2.942,trot),5.272,gallop)
  const support=lerp(lerp(.627*step,1.057,trot),1.092,gallop)
  return {length,trot,gallop,stance:support/length,extent:support*.5}
}

// Preserve distance through stance when the stride grows. Bring the feet
// into a new beat pattern only in the air. Blending raw offsets at a change
// of gait can move a foot backwards through its landing, especially braking.
function advance(old,target,beat,travel){
  if(!old||travel===undefined)return target
  const delta=travel/beat.length
  if(old.support){
    const back=(old.progress-old.stance*.5)*old.length
    return Math.max(0,beat.stance*.5+back/beat.length+delta)%1
  }
  const t=(old.progress-old.stance)/(1-old.stance)
  const next=beat.stance+t*(1-beat.stance)+delta
  const gap=target-next
  const error=gap-Math.round(gap)
  const rate=delta*(.166+.456*sin(t*PI))
  return (next+clamp(error,-rate,rate))%1
}

export function hoofPlan(m,foot,beat=rhythm(m),old,travel){
  const {front,side,offset:[walk,trot,gallop]}=foot
  const footfall=lerp(lerp(walk,trot,beat.trot),gallop,beat.gallop)
  const p=advance(old,(m.phase+footfall+2)%1,beat,travel)
  const d=sat((p-beat.stance)/(1-beat.stance))
  const swing=sin(PI*d)
  const moving=smooth(.014,.934,m.speed)
  const support=d===0
  // The ending velocity of the swing matches the ground speed at impact.
  const turn=(1-beat.stance)/(beat.stance*PI)
  const back=support?p*2/beat.stance-1:
    cos(d*PI)+turn*sin(d*TAU)*Math.exp(-swing*swing*turn*4.47)
  const speed=lerp(.114,.246,beat.trot)+.114*beat.gallop
  const flex=-moving*swing**1.4*(front?.861:.674)*(.858+.27*sin(TAU*d))
  const lift=Math.max(-.091*sin(flex),moving*speed*swing**1.53*(1.+.227*sin(TAU*d)))
  const x=(front?.181:.172)*side
  const rest=(front?-.678:.671)+(front?.052:-.062)*side
  const z=lerp(rest,(front?-.653:.591)+back*beat.extent,moving)
  return {x,z,flex,lift,swing:moving*swing,progress:p,support,length:beat.length,stance:beat.stance}
}

export function footprints(land,m,localGround,emit){
  const beat=rhythm(m)
  const c=cos(m.yaw),s=sin(m.yaw)
  m.shoes??={}
  for(const foot of feet){
    const k=foot.name,old=m.first?null:m.shoes[k]
    const pt=hoofPlan(m,foot,beat,old,m.travel)
    const footY=sin(m.roll)*pt.x-1.26*cos(m.roll)
    pt.x=pt.x*cos(m.roll)+1.26*sin(m.roll)
    pt.z=pt.z*cos(m.pitch)+footY*sin(m.pitch)
    if(old&&old.support&&pt.support&&m.speed>.53){
      const dx=old.worldX-m.x,dz=old.worldZ-m.z
      // Keep a planted hoof fixed in the world through a gentle turn. At a
      // sharp pivot or sudden stop, limit the twist before the next step.
      const x=dx*c-dz*s,z=dx*s+dz*c
      pt.x+=clamp(x-pt.x,-.121,.121)
      pt.z+=clamp(z-pt.z,-.09,.09)
    }
    pt.worldX=m.x+c*pt.x+s*pt.z;pt.worldZ=m.z-s*pt.x+c*pt.z
    const ground=land.floor(pt.worldX,pt.worldZ)
    const plane=-sin(m.pitch)*pt.z+sin(m.roll)*pt.x
    const height=ground-m.y
    pt.y=clamp(height,plane-.191,plane+.211)
    pt.pitch=clamp(Math.atan((localGround(land,m,pt.x,pt.z-.076)-localGround(land,m,pt.x,pt.z+.076))/.152),-.523,.523)
    // The bank is applied before the pitch in the shoe's YXZ frame.
    const bank=(localGround(land,m,pt.x+.06,pt.z)-localGround(land,m,pt.x-.06,pt.z))/.12
    pt.roll=clamp(Math.atan(bank*cos(pt.pitch)),-.359,.359)
    m.shoes[k]=pt
    if(emit&&old&&!old.support&&pt.support&&m.speed>.32){
      emit('hoof',m,{x:pt.worldX,z:pt.worldZ,foot:k,paired:beat.trot*(1-beat.gallop)})
    }
  }
}
