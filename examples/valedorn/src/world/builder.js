import {Matrix4} from 'three'
import { MeshData, M } from '../renderer/mesh.js'
import {TAU,PI,V,cos,sin,hypot,pose,sat,color3,tint,lerp} from '../math.js'

export {M}
export const length=p=>Math.hypot(...p)
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const mult=(v,k)=>[v[0]*k,v[1]*k,v[2]*k]
export const unit=v=>mult(v,1/(length(v)||1))
const scales=[4.6,4.,2.3,4.,3.3,5.,3.5,3.5,2.6,.65,1.,1.6,.42,5.1,2.1]
const zero=[0,0,0]
const corners=[[0,0],[1,0],[1,1],[0,1]]
const tileSize=m=>scales[m]??(m===M.cut?4.5:m===M.ashlar?4.836:1)
export class Builder extends MeshData {
  constructor(name,detail=true){
    super(name)
    this.detail=detail
    this.transform=new Matrix4()
    this.ambient=1
    this.windows=[]
  }
  build(){
    const geo=super.build()
    if(this.windows.length)geo.userData.windows=this.windows
    return geo
  }
  nested(matrix,fn) {
    const saved=this.transform
    this.transform=saved.clone().multiply(matrix)
    fn()
    this.transform=saved
  }
  at(x,y,z,yaw,fn){
    this.nested(pose(x,y,z,yaw),fn)
  }
  position(x,y,z){
    const m=this.transform.elements
    return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]
  }
  vertex(p,n,uv,mat,c,ao=1,wind=0){
    const m=this.transform.elements,[x,y,z]=n
    return this.v(this.position(...p),[m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z],uv,mat,c,ao*this.ambient,wind)
  }
  // Winding is outward. uv can also be supplied in centimetres for painted details.
  face(points,mat,c=0xffffff,options={}) {
    const {uv,normal,ao=1,wind=0,cols}=options
    const a=points[0],b=points[1],d=points[points.length-1]
    const u=sub(b,a),v=sub(d,a)
    const n=normal??unit(cross(u,v))
    const size=options.size??tileSize(mat)
    const base=this.count
    const w=length(u)/size,h=length(v)/size
    for(let i=0;i<points.length;i++){
      const t=uv?.[i]??[corners[i][0]*w,corners[i][1]*h]
      this.vertex(points[i],Array.isArray(n[0])?n[i]:n,t,mat,cols?.[i]??c,Array.isArray(ao)?ao[i]:ao,Array.isArray(wind)?wind[i]:wind)
      if(i>1)this.tri(base,base+i-1,base+i)
    }
    return this
  }
  // A rectangular panel faces +Z. Decorative cloth and paintings are top first.
  panel(x,y,z,w,h,mat,c=0xffffff,opt={}){
    if(mat===M.casement&&this.detail){
      this.windows.push({p:this.position(x,y,z),right:this.position(x+w*.5,y,z),top:this.position(x,y+h*.5,z),tint:color3(c)})
    }
    const grow=mat>=32&&mat<=42&&mat!==M.ivy&&!(opt.wind?.[0]>opt.wind?.[2])
    const uv=grow?corners:mat>=32?[[0,1],[1,1],[1,0],[0,0]]:null
    return this.face([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],mat,c,{uv,...opt})
  }
  block(x,y,z,w,h,d,mat,c=0xffffff,opt={}) {
    const a=x-w/2,b=x+w/2,l=y-h/2,r=y+h/2,i=z-d/2,j=z+d/2
    const {top=true,bottom=true,ao=1,scale=tileSize(mat),vertical=false}=opt
    const s=[a,l,i],t=[b,l,i],u=[b,l,j],v=[a,l,j],p=[a,r,i],q=[b,r,i],g=[b,r,j],k=[a,r,j]
    const start=this.count
    const side=(A,B,C,D,n,w,h,turn,base=ao)=>{
      const U=w/scale,V=h/scale
      const o=this.count
      // Adjacent wing walls join the arch on the same bedding course.
      if(mat===M.ashlar&&n[1]===0){
        const axis=n[0]===0?0:2
        for(const p of [A,B,C,D])this.vertex(p,n,[p[axis]/scale,p[1]/scale],mat,c,p===A||p===B?base:ao)
        this.quad(o,o+1,o+2,o+3)
        return
      }
      this.vertex(A,n,zero,mat,c,base)
      this.vertex(B,n,turn?[0,U]:[U,0],mat,c,base)
      this.vertex(C,n,turn?[V,U]:[U,V],mat,c,ao)
      this.vertex(D,n,turn?[V,0]:[0,V],mat,c,ao)
      this.quad(o,o+1,o+2,o+3)
    }
    const low=ao*(opt.foot??1)
    side(v,u,g,k,[0,0,1],w,h,vertical,low)
    side(t,s,p,q,[0,0,-1],w,h,vertical,low)
    side(s,v,k,p,[-1,0,0],d,h,vertical,low)
    side(u,t,q,g,[1,0,0],d,h,vertical,low)
    if(top)side(k,g,q,p,[0,1,0],w,d,false)
    if(bottom)side(s,t,u,v,[0,-1,0],w,d,false)
    return this
  }
  // Place a beam's local X axis on an arbitrary segment.
  along(a,b,fn,up=[0,1,0]){
    const d=sub(b,a),l=length(d)
    if(l<1e-5)return
    const u=unit(d)
    if(Math.abs(u[0]*up[0]+u[1]*up[1]+u[2]*up[2])>.999)up=[0,0,1]
    const w=unit(cross(u,up)),v=unit(cross(w,u)),mid=mult(add(a,b),.5)
    const m=new Matrix4().makeBasis(V(...u),V(...v),V(...w)).setPosition(...mid)
    this.nested(m,()=>fn(l))
  }
  beam(a,b,w,d=w,mat=M.timber,c=0xffffff,opt={}){
    this.along(a,b,l=>this.block(0,0,0,l,w,d,mat,c,opt),opt.up)
    return this
  }
  rod(a,b,r,mat,c=0xffffff,sides=8,r2=r) {
    this.along(a,b,l=>this.nested(new Matrix4().makeRotationZ(-PI/2),()=>this.drum(0,0,0,r,l,mat,c,sides,r2)))
  }
  // Contour entries specify height, radius and optionally AO at that course.
  lathe(x,y,z,profile,mat,c=0xffffff,n=16,opt={}){
    const {scale=tileSize(mat),smooth=true,caps=true,phase=0,wind=0}=opt
    const maxR=Math.max(...profile.map(a=>a[1]))
    let arc=0
    for(let j=0;j<profile.length-1;j++){
      const [a,r0,l0=1]=profile[j],[b,r1,l1=1]=profile[j+1]
      const start=opt.arc?arc:a/scale
      if(opt.arc)arc+=Math.hypot(r0-r1,b-a)/scale
      const end=opt.arc?arc:b/scale
      const slope=Math.atan2(r0-r1,b-a)
      const sc=cos(slope),up=sin(slope)
      const wrap=TAU*maxR/scale
      const du=(mat===M.ashlar?Math.max(1,Math.round(wrap)):wrap)/n
      const st=this.count
      for(let i=0;i<=(smooth?n:n-1);i++){
        const alpha=i*TAU/n+phase
        const theta=smooth?alpha:alpha+PI/n
        const normal=[sin(theta)*sc,up,cos(theta)*sc]
        const s=sin(alpha),co=cos(alpha)
        const k=this.vertex([x+r0*s,y+a,z+r0*co],normal,[i*du,start],mat,c,l0,wind)
        this.vertex([x+r1*s,y+b,z+r1*co],normal,[i*du,end],mat,c,l1,wind)
        if(smooth) {
          if(i>0)this.quad(k-2,k,k+1,k-1)
        }else{
          const u=sin(alpha+TAU/n),v=cos(alpha+TAU/n)
          this.vertex([x+r0*u,y+a,z+r0*v],normal,[(i+1)*du,start],mat,c,l0,wind)
          this.vertex([x+r1*u,y+b,z+r1*v],normal,[(i+1)*du,end],mat,c,l1,wind)
          this.quad(k,k+2,k+3,k+1)
        }
      }
    }
    if(caps)for(const end of [false,true]){
      const [dy,r,ao]=profile[end?profile.length-1:0]
      if(r<.002)continue
      const k=this.count
      for(let i=0;i<n;i++) {
        const a=i*TAU/n+phase,s=r*sin(a),q=r*cos(a)
        this.vertex([x+s,y+dy,z+q],[0,end?1:-1,0],[s/scale,q/scale],mat,c,ao)
        if(i>=2)end?this.tri(k,k+i-1,k+i):this.tri(k,k+i,k+i-1)
      }
    }
    return this
  }
  drum(x,y,z,r,h,mat,c=0xffffff,n=12,r2=r,opt={}){
    return this.lathe(x,y,z,[[-h*.5,r,opt.foot],[h*.5,r2]],mat,c,n,opt)
  }
  ellipsoid(x,y,z,rx,ry,rz,mat,c=0xffffff,n=12,m=8,shade=.77){
    for(let j=0;j<=m;j++){
      const beta=PI*(j/m-.5),t=cos(beta),b=sin(beta)
      for(let i=0;i<=n;i++){
        const a=i*TAU/n,s=sin(a)*t,d=cos(a)*t
        const k=this.vertex([x+s*rx,y+b*ry,z+d*rz],unit([s/rx,b/ry,d/rz]),[i/n,j/m],mat,c,lerp(shade,1,j/m))
        if(i&&j)this.quad(k-n-2,k-n-1,k,k-1)
      }
    }
    return this
  }
  // A radial course of separate voussoirs in the XY plane, extruded along Z.
  arch(x,y,z,rx,ry,band,depth,mat,c=0xffffff,n=17,start=0,end=PI,gap=.01){
    const p=(a,w,d)=>[x+cos(a)*(rx+w),y+sin(a)*(ry+w),z+d]
    const f=(a,b,w,u,k,h,col)=>this.face([p(a,w,k),p(b,w,k),p(b,u,h),p(a,u,h)],mat,col)
    for(let i=0;i<n;i++){
      const a=lerp(start,end,i/n)+gap*.5,b=lerp(start,end,(i+1)/n)-gap*.5
      const v=depth*.5
      const col=tint(c,.93+.069*cos(i*13.52))
      f(a,b,band,0,v,v,col)
      f(b,a,band,0,-v,-v,col)
      f(a,b,0,0,v,-v,col)
      f(b,a,band,band,v,-v,col)
      if(this.detail&&gap>.001){
        this.face([p(a,0,-v),p(a,band,-v),p(a,band,v),p(a,0,v)],mat,col)
        this.face([p(b,band,-v),p(b,0,-v),p(b,0,v),p(b,band,v)],mat,col)
      }
    }
  }
  hanging(x,top,z,w,h,mat=M.flag,c=0xffffff,sway=1,seed=0) {
    const nx=this.detail?12:5,ny=this.detail?20:5
    const point=(u,v)=>[x+w*(u-.5)+h*v*v*.072*sway,top-h*v+.03*w*sin(u*14+v*5),z+w*(.035*sin(u*19-v*2+seed)+.018*sin(u*36+seed+v*2)+v*.08*sin(v*10+seed))]
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny
      const p=point(u,v)
      const n=unit(cross(sub(point(u,v+.01),p),sub(point(u+.01,v),p)))
      const k=this.vertex(p,n,[u,v],mat,c,.81+.19*cos(u*19-v*2+seed),Math.min(.98,v*v*sway))
      if(i*j)this.quad(k-nx-2,k-1,k,k-nx-1)
    }
  }
}
