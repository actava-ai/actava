import {clamp,smooth,cos,sin} from '../math.js'
import {stepFor} from '../actors/gait.js'

// A frosty, sheltered hanging valley. The snow line descends further north.
export function winter(y,z){
  return smooth(209,309,-z)*smooth(27,58.5,y-(z+338)*.129)
}
const mountain={Fair:'Flurries',Mist:'Frost',Rain:'Snowfall',Storm:'Blizzard'}
export const localWeather=(player,key)=>winter(player.y,player.z)>.579?mountain[key]:null
export const sheet=1152,scale=48
export const snowField=`
const imprintSize=${sheet}.;
const imprintSpan=${sheet/scale}.;
fn winter(p:vec3f)->f32{
    return smoothstep(209.,309.,-p.z)*smoothstep(27.,58.5,p.y-(p.z+338.)*.129);
}
`

const sole={}
export function bootPrint(p){
  const leg=p.phase<.5?-1:1
  stepFor(p,leg,sole)
  const a=p.yaw+sole.yaw
  sole.x*=p.scale||1;sole.z*=p.scale||1
  return {x:p.x+cos(p.yaw)*sole.x+sin(p.yaw)*sole.z-sin(a)*.075,
    z:p.z-sin(p.yaw)*sole.x+cos(p.yaw)*sole.z-cos(a)*.075,yaw:a}
}
function depth(u,v,horse){
  if(horse){
    // The iron shoe leaves a ring open at the heels.
    const r=Math.hypot(u/.104,(v+.016)/.116)
    return smooth(1.16,.785,r)*(.391+.612*smooth(.43,.711,r))*
      (1.-smooth(.017,.096,v)*smooth(.063,.027,Math.abs(u)))
  }
  // Split sole and raised heel. The leather under the arch only brushes
  // the powder. Small transverse grooves mark the toe of the sabaton.
  const toe=Math.hypot(u/.079,(v+.071)/.121)
  const heel=Math.hypot(u/.069,(v-.096)/.079)
  const arch=Math.hypot((u+.006)/.071,(v-.022)/.122)
  return Math.max(smooth(1.05,.669,heel),.72*smooth(1.11,.62,arch),smooth(1.07,.731,toe)*(.883+.13*cos(v*114)))
}

export class Tracks{
  constructor(){
    this.history=[]
    this.imprint=new Uint8Array(sheet*sheet)
    this.next=0
    this.dirty=false
    this.hadMarks=false
  }
  record(x,z,yaw,horse,time,rain){
    if(this.history.length>=176)this.history.shift()
    this.history.push({x,z,yaw,horse,time,lifetime:68.-rain*48.})
    this.dirty=true
  }
  clear(){
    this.history.length=0
    this.dirty=true
  }
  // World-aligned wrapping texture. The shader only reads the central
  // disc, leaving a gutter between the two ends at maximum gallop speed.
  refresh(player,time){
    if(!this.history.length&&!this.hadMarks)return false
    if(!this.dirty&&time<this.next)return false
    this.next=time+.125
    this.dirty=false
    const data=this.imprint
    data.fill(0)
    let count=0,visible=0
    for(const mark of this.history){
      const {x,z,yaw,horse,time:then,lifetime}=mark
      const age=(time-then)/lifetime
      if(age>=1)continue
      this.history[count++]=mark
      if(Math.abs(player.x-x)>11.72||Math.abs(player.z-z)>11.72)continue
      visible++
      const y=cos(yaw),s=sin(yaw)
      const cx=x*scale,cz=z*scale
      const exponent=clamp(1.-age*age,.0,1.)
      for(let j=Math.floor(cz)-10;j<=Math.ceil(cz)+10;j++){
        const iz=((j%sheet+sheet)%sheet)*sheet
        const b=(j+.5-cz)/scale
        for(let i=Math.floor(cx)-10;i<=Math.ceil(cx)+10;i++){
          const a=(i+.5-cx)/scale
          const idx=(i%sheet+sheet)%sheet+iz
          const amt=depth(a*y-b*s,a*s+b*y,horse)
          data[idx]=Math.max(data[idx],Math.min(255,Math.round(amt*255*exponent)))
        }
      }
    }
    this.history.length=count
    const changed=!!visible||this.hadMarks
    this.hadMarks=!!visible
    return changed
  }
}
