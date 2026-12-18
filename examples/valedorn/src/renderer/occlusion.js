import {Sphere,Vector3} from 'three'

// A low-resolution conservative depth buffer built from solids inside the
// architecture. All bounds remain in homogeneous eye depth (clip W). This
// stays valid under the wide, off-centre and oblique reflection matrices.
const width=112,height=64
const halfW=width*.5,halfH=height*.5
const near=.059
const clipEdges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]
const turn=(p,q,t)=>(q.x-p.x)*(t.y-p.y)-(q.y-p.y)*(t.x-p.x)
const byX=(a,b)=>a.x-b.x||a.y-b.y

export class OcclusionGrid {
  constructor(){
    this.boxes=[]
    this.mask=new Float32Array(width*height)
    this.left=new Float32Array(height+1)
    this.right=new Float32Array(height+1)
    this.vertices=Array.from({length:8},()=>({u:0,v:0,w:0}))
    this.hull=[]
    this.points=[]
    this.scratch=Array.from({length:21},()=>({x:0,y:0}))
    this.enabled=true
    this.culled=0
    this.written=0
  }
  // Only opaque, static volumes that remain present at all LODs qualify.
  // The box is inset so even wall copings and textured corner joints are
  // guaranteed to extend beyond the occluder, never the reverse.
  box(x,y,z,w,h,d,yaw=0){
    const a=w*.5-.116,b=d*.5-.116,t=h-.23
    if(Math.min(a,b,t)<=0)return
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const corners=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v])
    const sphere=new Sphere(new Vector3(x,y+h*.5,z),Math.hypot(a,b,h*.5))
    this.boxes.push({corners,bottom:y+.115,top:y+h-.115,sphere})
  }
  point(x,y){
    const pt=this.scratch[this.points.length]
    pt.x=x*halfW+halfW;pt.y=y*halfH+halfH
    this.points.push(pt)
  }
  raster(b,minY){
    const e=this.proj,q=this.vertices
    const floor=Math.max(b.bottom,minY)
    if(b.top-floor<.03)return
    let back=0,front=Infinity
    for(let i=0;i<8;i++){
      const corner=b.corners[i&3],x=corner[0],y=i<4?floor:b.top,z=corner[1]
      const p=q[i]
      p.u=x*e[0]+y*e[4]+z*e[8]+e[12]
      p.v=x*e[1]+y*e[5]+z*e[9]+e[13]
      p.w=x*e[3]+y*e[7]+z*e[11]+e[15]
      front=Math.min(front,p.w);back=Math.max(back,p.w)
    }
    // A camera inside a volume can only occur during a cut or in free
    // camera mode. In that case do not mask the exterior through the box.
    if(back<=near||front<near&&b.sphere.containsPoint(this.eye))return
    const P=this.points,H=this.hull
    P.length=H.length=0
    for(let i=0;i<8;i++){
      const p=q[i]
      if(p.w>near)this.point(p.u/p.w,p.v/p.w)
    }
    if(front<=near)for(let i=0;i<clipEdges.length;i++){
      const p=q[clipEdges[i][0]],r=q[clipEdges[i][1]]
      if((p.w>near)===(r.w>near))continue
      const a=(near-p.w)/(r.w-p.w)
      this.point((p.u+a*(r.u-p.u))/near,(p.v+a*(r.v-p.v))/near)
    }
    if(P.length<3)return
    P.sort(byX)
    for(let i=0;i<P.length;i++){
      while(H.length>1&&turn(H[H.length-2],H[H.length-1],P[i])<=0)H.pop()
      H.push(P[i])
    }
    const low=H.length
    for(let i=P.length-2;i>=0;i--){
      while(H.length>low&&turn(H[H.length-2],H[H.length-1],P[i])<=0)H.pop()
      H.push(P[i])
    }
    // Intersect the convex hull at each scanline boundary. Intersecting
    // BOTH intervals certifies the whole pixel, including all four corners.
    const L=this.left,R=this.right
    L.fill(Infinity);R.fill(-Infinity)
    let lo=height,hi=0
    for(let i=1;i<H.length;i++){
      const a=H[i-1],b=H[i]
      if(Math.abs(b.y-a.y)<1e-7)continue
      const from=Math.max(0,Math.ceil(Math.min(a.y,b.y)))
      const to=Math.min(height,Math.floor(Math.max(a.y,b.y)))
      if(from>to)continue
      lo=Math.min(lo,from);hi=Math.max(hi,to)
      const edge=b.y<a.y?L:R,slope=(b.x-a.x)/(b.y-a.y)
      for(let y=from;y<=to;y++)edge[y]=a.x+(y-a.y)*slope
    }
    const mask=this.mask,far=back+.18
    for(let y=lo;y<hi;y++){
      const x1=Math.max(0,Math.ceil(Math.max(L[y],L[y+1])+.003))
      const x2=Math.min(width,Math.floor(Math.min(R[y],R[y+1])-.003))
      for(let pos=y*width+x1,to=y*width+x2;pos<to;pos++){
        if(mask[pos]>far){mask[pos]=far;this.written++}
      }
    }
  }
  prepare(matrix,frustum,eye,minY=-Infinity){
    this.culled=this.written=0
    if(!this.enabled||!this.boxes.length)return false
    this.mask.fill(Infinity)
    this.eye=eye
    const e=this.proj=matrix.elements
    this.sx=Math.hypot(e[0],e[4],e[8])
    this.sy=Math.hypot(e[1],e[5],e[9])
    this.sw=Math.hypot(e[3],e[7],e[11])
    for(let i=0;i<this.boxes.length;i++){
      const box=this.boxes[i]
      if(frustum.intersectsSphere(box.sphere))this.raster(box,minY)
    }
    return this.written>0
  }
  hidden(s,padding=0){
    const e=this.proj,c=s.center,r=s.radius+padding
    const w=c.x*e[3]+c.y*e[7]+c.z*e[11]+e[15]
    const front=w-r*this.sw
    if(front<.31)return false
    const back=w+r*this.sw
    const u=c.x*e[0]+c.y*e[4]+c.z*e[8]+e[12],du=this.sx*r
    const v=c.x*e[1]+c.y*e[5]+c.z*e[9]+e[13],dv=this.sy*r
    const x0=Math.max(0,Math.floor(((u-du)/(u<du?front:back)+1)*halfW-.001))
    const x1=Math.min(width,Math.ceil(((u+du)/(u< -du?back:front)+1)*halfW+.001))
    const y0=Math.max(0,Math.floor(((v-dv)/(v<dv?front:back)+1)*halfH-.001))
    const y1=Math.min(height,Math.ceil(((v+dv)/(v< -dv?back:front)+1)*halfH+.001))
    if(x0>=x1||y0>=y1)return false
    const mask=this.mask
    for(let y=y0;y<y1;y++){
      for(let pos=y*width+x0,to=y*width+x1;pos<to;pos++)if(mask[pos]>=front)return false
    }
    this.culled++
    return true
  }
}
