/** Flag stretched skin in the continuous remeshed neck, shoulder and hindleg. */
import {actors} from '../tests/actors.mjs'
import {animateHorse} from '../src/actors/horse.js'
import {V} from '../src/math.js'
export function strain(samples=72){
  const {horseRig:rig,h}=actors()
  const {geo,parts}=rig.model
  const idx=geo.index.array
  const pos=geo.attributes.position
  const bytes=new Uint8Array(pos.data.array.buffer)
  const [,start,count]=parts.find(p=>p[0]==='Chestnut skin')
  const verts=[],ids=new Set(idx.slice(start,start+count))
  for(const id of ids){
    const [a,b,w]=bytes.slice(id*32+29,id*32+32)
    verts[id]={p:V().fromBufferAttribute(pos,id),a,b,w:w/255,q:V(),r:V()}
  }
  const edges=[]
  for(let i=start;i<start+count;i+=3){
    for(let j=0;j<3;j++){
      const a=verts[idx[i+j]],b=verts[idx[i+(j+1)%3]]
      if(a.p.x>b.p.x)continue
      edges.push({a,b,rest:a.p.distanceTo(b.p),ratio:0})
    }
  }
  const clips=Array.from({length:samples},(_,k)=>k/samples)
  for(const phase of clips){
    Object.assign(h,{phase,speed:14.58,moving:1})
    animateHorse(rig,h,.74)
    const m=rig.skeleton
    const transforms=m.bones.map((b,i)=>b.matrixWorld.clone().multiply(m.boneInverses[i]))
    for(const id of ids){
      const {a,b,w,p,q,r}=verts[id]
      q.copy(p).applyMatrix4(transforms[a]).lerp(r.copy(p).applyMatrix4(transforms[b]),w)
    }
    for(const e of edges){
      const stretch=e.a.q.distanceTo(e.b.q)
      const ratio=stretch/(.006+e.rest)
      if(ratio>e.ratio){e.ratio=ratio;e.stretch=stretch;e.phase=phase}
    }
  }
  edges.sort((a,b)=>b.ratio-a.ratio)
  return {edges,joints:rig.model.joints}
}
