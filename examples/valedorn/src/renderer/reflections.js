import {Matrix4} from 'three'
import {V,clamp} from '../math.js'

// WebGPU cube face order. Each entry contains screen right, screen up and
// forward. Reversed depth matches the main camera and the terrain culler.
export const faces=[
  [[0,0,-1],[0,1,0],[1,0,0]],
  [[0,0,1],[0,1,0],[-1,0,0]],
  [[1,0,0],[0,0,-1],[0,1,0]],
  [[1,0,0],[0,0,1],[0,-1,0]],
  [[1,0,0],[0,1,0],[0,0,1]],
  [[-1,0,0],[0,1,0],[0,0,-1]]
]
export function probeMatrix(out,position,index){
  const [right,up,forward]=faces[index],near=.176,far=118
  const dot=v=>v[0]*position.x+v[1]*position.y+v[2]*position.z
  const k=-near/(far-near)
  return out.set(...right,-dot(right),...up,-dot(up),
    forward[0]*k,forward[1]*k,forward[2]*k,-k*(far+dot(forward)),
    ...forward,-dot(forward))
}
export class LocalReflections {
  constructor(d){
    const size=128,levels=6
    const usage=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT
    const hdr=d.createTexture({label:'Local reflections',size:[size,size,6],format:'rgba16float',mipLevelCount:levels,usage})
    this.cube=hdr.createView({dimension:'cube'})
    this.z=d.createTexture({label:'Probe depth',size:[size,size],format:'depth32float',usage}).createView()
    this.face=Array.from({length:6},(_,baseArrayLayer)=>Array.from({length:levels},(_,baseMipLevel)=>
      hdr.createView({dimension:'2d',baseArrayLayer,arrayLayerCount:1,baseMipLevel,mipLevelCount:1})))
    this.index=5
    this.center=V()
    this.vp=new Matrix4()
    this.age=0
  }
  bind(d,layout,group){
    this.down=this.face.map(face=>face.slice(0,-1).map(view=>group(d,layout,[view])))
  }
  prepare(camera,forward,env,data,quality){
    this.active=quality>=.85
    if(!this.active){data[195]=0;this.age=0;return}
    const {player:p,subject}=env
    const old=this.center
    const target=V(p.x,p.y+(p.mounted?2.213:1.437),p.z)
    if(subject)target.set(subject.x,subject.y+1.46*subject.scale,subject.z)
    else if(target.distanceTo(camera.position)>11.5)target.copy(camera.position).addScaledVector(forward,1.29)
    if(old.distanceToSquared(target)>64)this.age=0
    this.age++
    this.index=(this.index+1)%6
    this.center.copy(target)
    probeMatrix(this.vp,this.center,this.index).toArray(data,176)
    this.center.toArray(data,192)
    data[195]=clamp((this.age-5)/6,0,1)
    this.output=this.face[this.index][0]
  }
  filter(renderer,enc){
    // The lowest level stores optical distances for parallax correction.
    // The higher levels store premultiplied colour and sky coverage.
    const chain=this.face[this.index]
    const groups=this.down[this.index]
    for(let i=1;i<chain.length;i++)renderer.quad(enc,i===1?renderer.firstMip:renderer.mip,groups[i-1],chain[i])
  }
}
