import { clamp, cos, sin, max, min, floor, hypot, V, pose, color3, random } from '../math.js'
import { Builder } from './builder.js'

const cell=8, rad0=.37
const key=(i,j)=>(i+1024)*2048+j+1024
// Spatial hash shared by camera collision, steering, path searches and combat.
export class Collision {
  constructor(land) {
    this.land=land
    this.cells=new Map()
    this.all=[]
    this.stamp=0
    this.buf=[]
  }
  rect(x,z,w,d,yaw=0,base=-64,height=100,tag='wall',round=false){
    const r=Math.hypot(w,d)*.5
    const o={x,z,hx:w*.5,hz:d*.5,yaw,c:cos(yaw),s:sin(yaw),min:base,max:base+height,tag,round,stamp:0}
    this.all.push(o)
    for(let i=floor((x-r)/cell);i<=floor((x+r)/cell);i++)for(let j=floor((z-r)/cell);j<=floor((z+r)/cell);j++){
      const id=key(i,j)
      if(!this.cells.has(id))this.cells.set(id,[])
      this.cells.get(id).push(o)
    }
    return o
  }
  circle(x,z,r,base=-64,h=128,tag='trunk'){
    return this.rect(x,z,r*2,r*2,0,base,h,tag,true)
  }
  // A moving cylinder fits under a curved lintel when its upper outside
  // corner is below the semi-ellipse. Base, radius and rise are in metres.
  through(b,x,r,y){
    if(!b.arch||y>=b.min+b.arch)return false
    const u=(Math.abs(x)+r)/b.hx,v=Math.max(0,y-b.min)/b.arch
    return u*u+v*v<1
  }
  nearby(x,z,r){
    const list=this.buf
    list.length=0
    const token=++this.stamp
    for(let i=floor((x-r)/cell);i<=floor((x+r)/cell);i++)for(let j=floor((z-r)/cell);j<=floor((z+r)/cell);j++){
      const bin=this.cells.get(key(i,j))
      if(bin)for(const o of bin)if(o.stamp!==token){o.stamp=token;list.push(o)}
    }
    return list
  }
  blocked(x,z,r=rad0,y=this.land.floor(x,z),h=1.8){
    for(const b of this.nearby(x,z,r)) {
      if(b.min>=y+h||b.max<=y+.2)continue
      const dx=x-b.x,dz=z-b.z
      if(b.round) {
        if(dx*dx+dz*dz<(b.hx+r)**2)return true
      }else{
        const u=Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.hx),v=Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.hz)
        if(u*u+v*v<r*r&&!this.through(b,dx*b.c-dz*b.s,r,y+h))return true
      }
    }
    return false
  }
  push(point,r=rad0,h=1.82){
    let touched=false
    for(let n=0;n<3;n++){
      let hit=false
      for(const b of this.nearby(point.x,point.z,r)) {
        if(b.min>=point.y+h||b.max<=point.y+.2)continue
        const dx=point.x-b.x,dz=point.z-b.z
        const x=dx*b.c-dz*b.s,z=dx*b.s+dz*b.c
        const u=b.round?x:x-clamp(x,-b.hx,b.hx)
        const v=b.round?z:z-clamp(z,-b.hz,b.hz)
        const reach=b.round?b.hx+r:r
        const d2=u*u+v*v
        if(d2>=reach*reach||this.through(b,x,r,point.y+h))continue
        let ax,az
        if(d2>.0000001){
          const t=reach/Math.sqrt(d2)-1
          ax=u*t;az=v*t
        }else if(b.hx-Math.abs(x)<b.hz-Math.abs(z)){
          ax=(x<0?-1:1)*(b.hx+r)-x;az=0
        }else{
          ax=0;az=(z<0?-1:1)*(b.hz+r)-z
        }
        point.x+=b.c*ax+b.s*az
        point.z+=-b.s*ax+b.c*az
        touched=true;hit=true
      }
      if(!hit)break
    }
    return touched
  }
  cast(start,end,r=.19,ground=true,camera=false,occupied=null) {
    const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z
    const l=hypot(dx,dy,dz)
    let t=1
    const list=this.nearby(start.x+dx*.5,start.z+dz*.5,hypot(dx,dz)*.5+r)
    for(const b of list){
      if(camera&&b.ghost)continue
      // A trader, farrier or seated regent occupies a movement collider.
      // Only ignore the volume enclosing the intended speaker's own position.
      if(occupied&&b.tag===occupied){
        const x=end.x-b.x,z=end.z-b.z
        if(Math.abs(x*b.c-z*b.s)<=b.hx+r&&Math.abs(x*b.s+z*b.c)<=b.hz+r)continue
      }
      let lo=0,hi=t
      const px=start.x-b.x,pz=start.z-b.z
      const a=[px*b.c-pz*b.s,start.y,px*b.s+pz*b.c]
      const v=[dx*b.c-dz*b.s,dy,dx*b.s+dz*b.c]
      const low=[-b.hx-r,b.min-r,-b.hz-r],high=[b.hx+r,b.max+r,b.hz+r]
      for(let j=0;j<3;j++){
        const p=1/(v[j]||1e-10),s=(low[j]-a[j])*p,e=(high[j]-a[j])*p
        lo=max(lo,min(s,e));hi=min(hi,max(s,e))
      }
      if(lo>=hi)continue
      if(b.round||b.arch){
        // Intersect the ray segment with the real cylinder or the open
        // elliptical soffit. The surrounding box is only a broad phase.
        const aperture=b.arch>0
        const A=aperture?b.hx-r:b.hx+r,B=aperture?b.arch-r:A
        const x=a[0]/A,u=v[0]/A,z=(aperture?a[1]-b.min:a[2])/B,w=(aperture?v[1]:v[2])/B
        const aa=u*u+w*w,ab=x*u+z*w,bb=x*x+z*z-1
        if(aperture&&aa*lo*lo+2*ab*lo+bb>=0){
          if(lo>0)t=lo
          continue
        }
        const disc=ab*ab-aa*bb
        if(aa<1e-16){
          if(aperture||bb>0)continue
        }else if(disc<0)continue
        else if(aperture)lo=Math.max(lo,(-ab+Math.sqrt(disc))/aa)
        else {
          lo=Math.max(lo,(-ab-Math.sqrt(disc))/aa)
          hi=Math.min(hi,(-ab+Math.sqrt(disc))/aa)
        }
      }
      if(lo<hi&&lo>0)t=lo
    }
    if(ground)for(let q=.24/l;q<t;q+=.24/l){
      const y=this.land.floor(start.x+dx*q,start.z+dz*q)
      if(start.y+dy*q<y+r){t=Math.max(0,q-.24/l);break}
    }
    return t
  }
}
export class World {
  constructor(stage,land){
    this.stage=stage
    this.land=land
    this.collision=new Collision(land)
    this.library=new Map()
    this.rng=random(3952)
    this.smoke=[]; this.fires=[]; this.wheels=[];this.stalls=[]
    this.props=[]
    this.obscuring=[]
  }
  foreground(item,blocker,height=blocker?.max){
    if(!blocker)return
    blocker.ghost=true
    this.obscuring.push({item,blocker,height})
  }
  kit(name,build,opts={}) {
    const prev=this.library.get(name)
    if(prev)return prev
    const make=detail=>{
      const b=new Builder(name+(detail?'':' LOD'),detail)
      build(b,detail)
      return b.build()
    }
    const geo=make(true)
    const far=opts.lod?make(false):null
    const obj=this.stage.batch(geo,{...opts,far})
    this.library.set(name,obj)
    return obj
  }
  put(batch,x,y,z,yaw=0,col=0xffffff,s=1,h=s,d=s){
    return this.stage.place(batch.geo,pose(x,y,z,yaw,s,h,d),col)
  }
  local(x,y,z,yaw){
    const c=cos(yaw),s=sin(yaw)
    const pt=(u,v,w)=>[x+u*c+w*s,y+v,z-u*s+w*c]
    const rect=(u,v,w,width,height,depth,ang=0,tag)=>{
      const [a,b,e]=pt(u,v,w)
      return this.collision.rect(a,e,width,depth,yaw+ang,b,height,tag)
    }
    const round=(u,v,w,r,h,tag)=>{
      const [a,b,e]=pt(u,v,w)
      return this.collision.circle(a,e,r,b,h,tag)
    }
    const put=(kit,u,v,w,angle=0,col=0xffffff,sc=1,h=sc,d=sc)=>this.put(kit,...pt(u,v,w),yaw+angle,col,sc,h,d)
    const arch=(u,v,w,span,rise,height,depth,ang=0)=>{
      const body=rect(u,v,w,span,height,depth,ang,'arch')
      body.arch=rise
      return body
    }
    return {pt,rect,round,put,arch}
  }
}
