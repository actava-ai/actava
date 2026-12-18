import {lampBuffer} from './clusters.js'
import {V,sin,cos,smooth} from '../math.js'

// Each lamp has a shortlist of skinned occluders. Capsules track the
// animated bodies while the baked depth layer handles fixed geometry.
export const limit=24,capacity=8
export const pointBuffer=lampBuffer
const a=V(),b=V()
export function packCasters(data,i,l,nearby,high){
  const info=limit*8+i*4
  const start=limit*12+i*capacity*8
  let n=0
  data[info]=start/4
  data[info+1]=0
  if(!high||!nearby?.length||l.power<.746)return
  const write=(a,b,r,strength)=>{
    if(n>=capacity)return
    const k=start+n*8
    a.toArray(data,k);b.toArray(data,k+4)
    data[k+3]=r;data[k+7]=strength
    n++
  }
  for(const {m,rig,d} of nearby){
    if(n>=capacity||d>17)break
    if(m.role==='animal'&&m.fowl)continue
    const span=l.range
    const dx=l.position.x-m.x,dz=l.position.z-m.z
    const dy=l.position.y-m.y-(m.mounted?2.03:1.07)
    const dist2=dx*dx+dy*dy+dz*dz
    if(dist2>span*span||dist2<.049)continue
    const factor=smooth(17,11,d)*smooth(span,.71*span,Math.sqrt(dist2))
    const s=m.scale
    if(m.role==='mount'||m.role==='animal'){
      const sz=m.role==='mount'?1:.651*s
      const x=sin(m.yaw)*.71*sz,z=cos(m.yaw)*.71*sz
      a.set(m.x-x,m.y+1.27*sz,m.z-z)
      b.set(m.x+x,m.y+1.26*sz,m.z+z)
      write(a,b,.382*sz,factor)
      if(m.role==='mount'){
        for(const key of ['frontFoot.L','rearFoot.R','frontFoot.R','rearFoot.L']){
          rig.point(key,a)
          b.set(m.x+(a.x-m.x)*.864,m.y+1.22,m.z+(a.z-m.z)*.864)
          write(a,b,.116,.916*factor)
        }
      }
    }else{
      rig.point('pelvis',a)
      rig.point('head',b)
      a.y-=.106*s
      b.y+=.013*s
      write(a,b,.224*s,factor)
      if(d<9.3&&!m.mounted&&!m.seated)for(const side of ['L','R']){
        rig.point('boot.'+side,a)
        rig.point('thigh.'+side,b)
        write(a,b,.091*s,.882*factor)
      }
    }
  }
  data[info+1]=n
}
