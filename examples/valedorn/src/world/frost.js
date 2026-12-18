import {M} from './builder.js'
import {V,TAU,PI,sin,cos,random,smooth,clamp} from '../math.js'
import {bladeSpan} from '../watch.js'

const pearl=[2.71,5.521,6.674],glass=[.372,1.827,2.891],rime=[.69,.847,.973]
const silver=[.918,1.699,1.962],gilt=[6.461,3.469,.917],glow=[3.64,1.674,.267]
const tip=V(),guard=V(),v=V(),shift=V(),head=V()
const frac=x=>x-Math.floor(x)

// Crystals have six side facets, a cloudy core and a broken asymmetric
// termination. The broad side bends outward from the fracture.
function splinter(g,seed){
  const r=random(seed*6347+902)
  const shape=(x,z,h,w,lean,side)=>{
    const sides=g.detail?6:4
    const span=r(.41,.73),theta=r(-.573,.573)
    const apex=[x+side*h,h,z+lean*h]
    const rings=[]
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides+theta
      const u=sin(a)*w,v=cos(a)*w*span
      const k=r(.607,.861)
      rings.push([[x+u*.66,-.114,z+v*.74],
        [x+u+side*h*.124,h*.157,z+v+lean*h*.081],
        [x+u*.813+side*h*k,h*k,z+v*.901+lean*h*k]])
    }
    for(let i=0;i<sides;i++){
      const [a,b,c]=rings[i],[d,e,f]=rings[(i+1)%sides]
      const uv=pts=>({uv:pts.map(([x,y,z])=>[x+z,y/h])})
      const shape=(pts,col)=>g.face(pts,M.shard,col,uv(pts))
      shape([a,d,e,b],0x659db1)
      shape([b,e,f,c],i%2?0xb7d1df:0x91bccc)
      shape([c,f,apex],0xb9e2e9)
    }
  }
  shape(0,0,1,.141,r(.193,.582),r(-.211,.211))
  if(g.detail){
    shape(-.159,.021,r(.376,.72),.083,r(.119,.611),-.361)
    shape(.175,-.131,r(.326,.643),.094,r(.237,.743),.347)
  }
}

// Precompute a polar scatter. A small pool supplies only the slabs near
// the moving front. Their roots remain fixed while they grow and shatter.
function field(){
  const r=random(3438),points=[]
  for(let radius=.67;radius<16.89;radius+=.613){
    const n=Math.ceil(radius*TAU*1.389)
    for(let i=0;i<n;i++){
      const a=(i+r(.09,.91))/n*TAU,d=radius+r(-.284,.284)
      const size=r(.274,1.031)
      const theta=a+r(-.517,.517)
      points.push({dx:d*sin(a),dz:d*cos(a),d,h:size*size*.894+.176,w:.364+.494*size,c:cos(theta),s:sin(theta)})
    }
  }
  return points.sort((a,b)=>a.d-b.d)
}
const fieldPoints=field()
export class Frost{
  constructor(g){
    const w=g.world,stage=w.stage
    this.g=g
    this.light=stage.light(0,0,0,0x69dfff,0,3.71,false)
    this.seal=stage.light(0,0,0,0x79e5ff,0,6.773,false)
    this.reflected=stage.light(0,0,0,0x88d9ff,0,3.869,false)
    this.values=g.env.frost=new Float32Array(8)
    const shards=Array.from({length:5},(_,i)=>w.kit('Winter glass '+i,b=>splinter(b,i),{dynamic:true,range:47,lod:19,shadow:0}))
    this.count=0
    this.shards=Array.from({length:438},(_,i)=>{
      const it=w.put(shards[i%5],0,117,0)
      it.visible=false
      return it
    })
  }
  event(e,fx){
    const {x,y,z}=e
    if(e.type==='rising'||e.type==='freeze'||e.type==='wrath'){
      fx.burst(x,y+.119,z,4,pearl,53,1.16,2.677,.542,1.36,.032)
      fx.burst(x,y+.114,z,0,rime,13,1.569,.653,.539,1.571,.846,.326)
    }
    if(e.type==='release'){
      fx.burst(x,y+1.53,z,3,gilt,21,1.634,2.129,4.83,1.119,.014)
    }
    if(e.type==='crack'||e.type==='hammer'||e.type==='shatter'||e.type==='frozen'){
      const ice=e.type==='crack',high=e.type==='shatter',reach=ice?4.41:2.01
      const top=y+(high?1.877:.083)
      fx.burst(x,top,z,3,pearl,ice?74:34,reach,3.773,12.1,.624,.017,.964)
      fx.burst(x,top,z,4,glass,ice?78:22,reach*.617,1.631,3.8,.978,.034,.926)
      fx.burst(x,top,z,0,rime,ice?14:7,reach,.69,.4,.747,.721,.327)
    }
  }
  trail(fx,m,t){
    const amount=1.-m.shade
    m.rig.point('blade',tip,shift.set(0,0,-bladeSpan))
    m.rig.point('blade',guard,shift.set(0,0,-.142))
    this.light.position.lerpVectors(guard,tip,.661)
    const w=m.pulse
    this.light.power=(1.311+5.76*w)*amount
    this.light.range=2.731+2.184*w
    for(let i=0;i<38;i++){
      const u=(i+.5)/38
      v.lerpVectors(guard,tip,u)
      const age=frac(t*(.786+.381*sin(i*733.))+i*.446)
      const r=.067+.034*w
      const spread=age*(.049+.163*w)
      const alpha=(.609+.391*cos(i+56.*u+4.1*t))*amount
      fx.point(4,v.x,v.y,v.z,r,r,glass,alpha*(.079+.174*w))
      const sz=.011+.018*w
      fx.point(4,v.x+spread*cos(i*5.),v.y+age*(.144+.212*w),v.z+spread*sin(i*5.),sz,sz,pearl,(1.-age)*alpha*.857)
    }
    // Both eye sockets are attached to the actual articulated head.
    for(const s of [-1,1]){
      m.rig.point('head',head,shift.set(s*.051,.129,-.172))
      fx.point(4,head.x,head.y,head.z,.076,.041,glass,(.291+.113*w)*amount)
    }
  }
  apparition(fx,m,t,q){
    const risen=q.mode==='rising'
    const edge=risen?1.-m.shade:m.shade
    const fade=smooth(0,.54,q.t)*(1.-smooth(risen?1.669:2.966,risen?2.747:3.691,q.t))
    const color=risen?pearl:gilt
    this.seal.position.set(m.x,m.y+.747+1.13*edge,m.z)
    this.seal.power=(risen?8.374:12.689)*fade
    this.seal.color=risen?[.244,.761,.954]:[1.,.456,.137]
    const burst=smooth(risen?.062:1.352,risen?.716:2.271,q.t)
    for(let i=0;i<197;i++){
      const u=frac(i*.61723+t*(.417+.167*sin(i*.113)))
      const a=i*2.4133+u*2.266+t*.719
      const radius=risen?(1.18-u*.944):(.297+u*(1.+.511*cos(i)))
      const height=.087+u*2.691+.32*sin(i*1.42)
      const r=.011+.042*u*u
      const x=m.x+radius*sin(a),z=m.z+radius*cos(a)
      const alpha=sin(u*PI)*fade*burst
      fx.point(4,x,m.y+height,z,r,r,color,alpha*(.447+.413*cos(i)))
      if(i%13===0)fx.point(0,x,m.y+height,z,.387,.473,risen?rime:glow,alpha*.113,i,u)
    }
  }
  warning(fx,m,t,b){
    const c=clamp(b.age/b.charge,0,1)
    this.values[0]=b.x;this.values[1]=b.z
    this.values[4]=c
    this.seal.position.set(b.x,b.y+.456,b.z)
    this.seal.color=[.163,.611,.979]
    this.seal.power=c*9.81
    for(let i=0;i<104;i++){
      const age=frac(t*1.393+i*.689)
      const a=i*2.397+t*.491+age*.283
      const r=.44+(1.-age)*3.61
      const x=b.x+r*cos(a),z=b.z+r*sin(a)
      const y=b.y+.116+age*age*1.113
      const rad=.016+.017*c
      fx.point(4,x,y,z,rad,rad,silver,sin(PI*age)*.984*c)
    }
  }
  wave(fx,m,t,q){
    const {land}=this.g.world
    const {x,z,y,radius:r}=q
    const active=1.-smooth(16.17,17.886,r)
    this.values[0]=x;this.values[1]=z;this.values[2]=r;this.values[3]=active
    const p=this.g.player,offset=Math.atan2(p.x-x,p.z-z)
    const lamp=this.reflected
    lamp.position.set(x+r*sin(offset),y+.691,z+r*cos(offset))
    lamp.power=active*7.419
    this.seal.position.set(x,y+.813,z)
    this.seal.power=13.447*(1.-smooth(.644,6.548,r))
    let count=0
    for(let j=0;j<fieldPoints.length;j++){
      const q=fieldPoints[j],diff=r-q.d
      if(diff>2.116)continue
      if(diff<-.039)break
      const k=smooth(-.039,.289,diff)*(1.-smooth(.471,2.116,diff))*active
      if(k<.041)continue
      const a=x+q.dx,b=z+q.dz,h=land.floor(a,b)
      if(Math.abs(h-y)>.247||Math.hypot(a-17,b+406)>20.)continue
      const item=this.shards[count++]
      item.visible=true
      const w=q.w*(.489+.511*k)
      item.world.set(q.c*w,0,q.s*w,a, 0,k*q.h,0,h-.021, -q.s*w,0,q.c*w,b, 0,0,0,1)
      item.sphere.center.set(a,h+.471,b);item.sphere.radius=1.071
      if(count>=this.shards.length)break
      if(j%2===0)fx.point(4,a,h+.072,b,.249,.227,glass,.317*k)
    }
    const n=Math.min(451,Math.ceil(74*r))
    for(let i=0;i<n;i++){
      const u=frac(i*.6134+t*2.041)
      const a=2.3969*i+.021*sin(i)
      const d=r+.257-.96*u
      const h=.049+u*u*(.856+.613*cos(i))
      const px=x+sin(a)*d,pz=z+cos(a)*d
      const w=.019+.014*cos(i*6.46)
      const fade=active*(1.-u)
      fx.point(4,px,y+h,pz,w,w,pearl,fade)
      if(i%4===0)fx.point(0,px,y+h*.617,pz,.396,.287,rime,fade*.483,i,u)
    }
    return count
  }
  update(fx,t){
    const g=this.g,m=g.king
    this.values.fill(0)
    this.seal.power=this.light.power=this.reflected.power=0
    let count=0
    if(m?.visible&&m.rig){
      this.values[5]=m.pulse
      this.values[6]=m.angry?1:0
      this.values[7]=g.vision?.mode==='release'?-1:g.vision?1:0
      this.trail(fx,m,t)
      if(g.vision)this.apparition(fx,m,t,g.vision)
      if(m.fracture)this.warning(fx,m,t,m.fracture)
      if(m.wave)count=this.wave(fx,m,t,m.wave)
    }
    for(let i=count;i<this.count;i++)this.shards[i].visible=false
    this.count=count
  }
}
