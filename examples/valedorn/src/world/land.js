import {king,dialRim,dialStep} from '../watch.js'
import { Sphere } from 'three'
import {palaceFloor,court} from '../court.js'
import {tread,onStairs,stairHeight} from './steps.js'
import atlas from './atlas.json' with {type:'json'}
import {clamp, lerp, binary, pose, V} from '../math.js'
import {MeshData, M} from '../renderer/mesh.js'

export { atlas }
const SIZE=1537, FAR=1025
export async function loadLand(){
  return new Land(...await Promise.all([binary('./land/vale.bin'),binary('./land/range.bin'),binary('./land/biome.gz',true),binary('./land/ambient.gz',true)]))
}
export class Land {
  constructor(heights,range,biome,ambient){
    this.heights=new Uint16Array(heights)
    this.range=new Uint16Array(range)
    this.biome=new Uint8Array(biome)
    this.stone=new Uint8Array(SIZE*SIZE)
    this.carpet=new Uint8Array(SIZE*SIZE)
    this.ambient=ambient?new Uint8Array(ambient):new Uint8Array(SIZE*SIZE).fill(255)
  }
  // Reserve the elliptical footprint of each outcrop in the same grid as
  // the grass roots. Small crevices at the edge can still take short growth.
  bedrock(x,z,rx,rz,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const width=Math.max(rx,rz)*1.22+.486
    const i0=Math.max(0,Math.floor((x-width)/.75+768)),i1=Math.min(SIZE-1,Math.ceil((x+width)/.75+768))
    const j0=Math.max(0,Math.floor((z-width)/.75+768)),j1=Math.min(SIZE-1,Math.ceil((z+width)/.75+768))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const dx=(i-768)*.75-x,dz=(j-768)*.75-z
      const u=(dx*c-dz*s)/(rx+.28),v=(dx*s+dz*c)/(rz+.28)
      const edge=clamp(1.51-u*u-v*v,0,1)
      const idx=j*SIZE+i
      this.stone[idx]=Math.max(this.stone[idx],Math.round(255*edge))
    }
  }
  scatterAt(x,z){
    const i=Math.round(x/.75)+768,j=Math.round(z/.75)+768
    return i<0||j<0||i>=SIZE||j>=SIZE?0:j*SIZE+i
  }
  mulch(){
    const xy=new Uint8Array(this.ambient.length*2)
    for(let i=0;i<this.ambient.length;i++){
      xy[i*2]=this.ambient[i]
      xy[i*2+1]=this.carpet[i]
    }
    return xy
  }
  attachLight(roofs,probes){
    this.roofs=new Uint16Array(roofs)
    this.probes=new Uint8Array(probes)
  }
  ceiling(x,z){
    if(!this.roofs||Math.abs(x)>=512||Math.abs(z)>=512)return -64
    const i=Math.floor(x*4)+2048,j=Math.floor(z*4)+2048
    return this.roofs[i+4096*j]/64-64
  }
  shelter(x,y,z){
    if(!this.roofs)return 0
    const test=(a,b)=>Number(this.ceiling(a,b)>y+.077)
    return .36*test(x,z)+.16*(test(x+.5,z)+test(x-.5,z)+test(x,z+.5)+test(x,z-.5))
  }
  sky(x,y,z){
    if(!this.probes)return 1
    const i=Math.floor(x/.75+128),j=Math.floor(z/.75+156),k=Math.floor((y-2)/.75)
    if(i<0||j<0||k<0||i>=256||j>=224||k>=64)return 1
    return this.probes[4*(i+256*(j+224*k))]/255
  }
  // Stamp the projected footprints of permanent objects into the sky
  // visibility field. These broad shadows remain stable beyond the cascades.
  occlude(collision){
    for(const b of collision.all){
      const tree=b.tag==='tree'
      const span=Math.min(2.3,Math.max(.88,(b.max-b.min)*.227))
      const fall=tree?Math.min(4.5,9.1*b.hx):span
      const radius=fall+Math.hypot(b.hx,b.hz)
      const i0=Math.max(0,Math.floor((b.x-radius)/.75)+768),i1=Math.min(SIZE-1,Math.ceil((b.x+radius)/.75)+768)
      const j0=Math.max(0,Math.floor((b.z-radius)/.75)+768),j1=Math.min(SIZE-1,Math.ceil((b.z+radius)/.75)+768)
      const opacity=tree?.44:Math.min(.75,.31+(b.max-b.min)*.071)
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        const k=j*SIZE+i,y=this.heights[k]/64-64
        if(y<b.min-1.4||y>b.max+.4)continue
        const dx=(i-768)*.75-b.x,dz=(j-768)*.75-b.z
        const u=Math.max(0,Math.abs(b.c*dx-b.s*dz)-b.hx)
        const v=Math.max(0,Math.abs(b.s*dx+b.c*dz)-b.hz)
        const gap=b.round?Math.max(0,Math.sqrt(dx*dx+dz*dz)-b.hx):Math.sqrt(u*u+v*v)
        if(gap>fall)continue
        const f=1-gap/fall
        const soft=1-opacity*f*f*(3.-2.*f)
        const foot=tree?.42*Math.max(0,1.-gap*.986):0
        if(tree){
          const reach=clamp(1-gap/(fall*1.067),0,1)
          const drift=reach*reach*(3.-2.*reach)
          this.carpet[k]=Math.max(this.carpet[k],Math.round(255*drift))
        }
        this.ambient[k]=Math.max(24,this.ambient[k]*(soft-foot))
      }
    }
  }
  sample(x,z,field=this.heights,w=SIZE,spacing=.75,scale=64) {
    const a=clamp(x/spacing+(w-1)*.5,0,w-1.0001)
    const b=clamp(z/spacing+(w-1)*.5,0,w-1.0001)
    const i=Math.floor(a),j=Math.floor(b)
    const k=j*w+i,t=a-i,s=b-j
    // Same diagonal as the render patches. Avoids foot sliding on small ledges.
    return ((t+s<=1 ? field[k]+(field[k+1]-field[k])*t+(field[k+w]-field[k])*s :
      field[k+w+1]+(field[k+w]-field[k+w+1])*(1-t)+(field[k+1]-field[k+w+1])*(1-s))/scale)-64
  }
  raw(x,z) {
    return Math.abs(x)>576||Math.abs(z)>576?this.sample(x,z,this.range,FAR,9,16):this.sample(x,z)
  }
  bridge(x,z,border=0) {
    const high=atlas.highBridge
    if(Math.abs(z-high[0])<high[3]*.5+border&&x>high[1]-border&&x<high[2]+border)return high
    for(const b of atlas.bridges) {
      if(Math.abs(x-b[0])<b[3]*.5+border&&z>b[1]-border&&z<b[2]+border)return b
    }
  }
  landing(x,z,border=0){
    if(z>113+border||z<38-border)return
    for(const a of atlas.landings){
      if(Math.abs(x-a[0])<a[3]*.5+border&&z<a[1]+border&&z>a[1]-a[2]-border)return a
    }
  }
  support(x,z) {
    if(Math.abs(x-court.x)<9&&Math.abs(z-court.z)<11){
      return this.raw(x,z)+palaceFloor(x,z,true)
    }
    return onStairs(x,z)?stairHeight(this,x,z):this.floor(x,z)
  }
  floor(x,z) {
    if(z< -393&&(x-king.x)**2+(z-king.z)**2<dialRim*dialRim)return this.raw(x,z)+dialStep
    if(Math.abs(x-court.x)<9&&Math.abs(z-court.z)<11)return this.raw(x,z)+palaceFloor(x,z)
    if(onStairs(x,z)){
      const amount=clamp((Math.abs(x-1)-2.87)*3.067,0,1)
      return this.raw(x,z-tread*.5*amount)+.019*amount
    }
    const b=this.bridge(x,z)
    if(b===atlas.highBridge)return b[4]+.028+.781*Math.sin((x-b[1])/(b[2]-b[1])*Math.PI)
    if(b)return b[4]+.055+Math.sin((z-b[1])/(b[2]-b[1])*Math.PI)*.68
    // Bevel the abutment into the riverbank to match the stone ramp.
    const bank=this.bridge(x,z,1.1)
    if(bank&&bank!==atlas.highBridge&&Math.abs(x-bank[0])<bank[3]*.5){
      const gap=Math.max(bank[1]-z,z-bank[2])
      return Math.max(this.raw(x,z),bank[4]+.055-.423*gap)
    }
    const pier=this.landing(x,z)
    return pier?Math.max(pier[4],this.raw(x,z)):this.raw(x,z)
  }
  type(x,z,channel=0){
    const i=Math.round(x/.75)+768,j=Math.round(z/.75)+768
    return i<0||j<0||i>=SIZE||j>=SIZE?0:this.biome[(j*SIZE+i)*4+channel]/255
  }
  slope(x,z,dx=.7) {
    return Math.hypot(this.raw(x+dx,z)-this.raw(x-dx,z),this.raw(x,z+dx)-this.raw(x,z-dx))/(dx*2)
  }
  create(stage){
    const mesh=tile(32,M.vale), outer=tile(32,M.peaks), sparse=tile(16,M.peaks),horizon=tile(8,M.peaks)
    stage.batch(mesh,{terrain:true,range:4000,shadow:2})
    for(const terrain of [outer,sparse,horizon]){
      const reflected=terrain===outer?sparse:horizon
      stage.batch(terrain,{terrain:true,range:6800,shadow:-1,reflected})
    }
    this.roots=[]
    const add=(x,z,w,isFar=false)=>{
      let bottom=Infinity,top=-Infinity
      for(let i=0;i<=5;i++) for(let j=0;j<=5;j++){
        const h=this.raw(x+i*w/5,z+j*w/5)
        bottom=Math.min(bottom,h);top=Math.max(top,h)
      }
      const cy=(bottom+top)*.5
      // Select the permanent detail of a remote ridge by its angular height
      // in the view from the valley. The skyline stays still during travel.
      const r=Math.hypot(x+w*.5,z+w*.5)
      const profile=r<2050||(r<3470&&top>r*.15)?outer:r<4200||top>r*.126?sparse:horizon
      const p=stage.place(isFar?profile:mesh,pose(x,0,z,0,w,1,w))
      p.sphere=new Sphere(V(x+w*.5,cy,z+w*.5),Math.hypot(w*.72,(top-bottom)*.5+(isFar?60:5)))
      p.width=w
      if(!isFar&&w>24){
        const h=w*.5
        p.children=[add(x,z,h),add(x+h,z,h),add(x,z+h,h),add(x+h,z+h,h)]
      }
      p.visible=isFar
      return p
    }
    for(let x=-576;x<576;x+=192)for(let z=-576;z<576;z+=192)this.roots.push(add(x,z,192))
    for(let x=-4608;x<4608;x+=288)for(let z=-4608;z<4608;z+=288) {
      if(x>=-576&&x<576&&z>=-576&&z<576)continue
      add(x,z,288,true)
    }
    const lake=tile(1,M.water)
    this.water=stage.place(lake,pose(-576,0,-160,0,1152,1,380),0xffffff,{shadow:-1})
    this.wetCells=[]
    for(let z=-159;z<220;z+=9)for(let x=-576;x<576;x+=9){
      if(this.raw(x,z)<1.8)this.wetCells.push(new Sphere(V(x,0,z),8.15))
    }
    this.stage=stage
  }
  nearRiver(frustum){
    const p=this.stage.camera
    if(p.y<.005||p.y>121||p.z< -183||p.z>246)return false
    if(p.x>-72&&p.x<62&&p.z>-96&&p.z<22&&p.y<15.73)return false
    for(const tile of this.wetCells){
      if(p.distanceToSquared(tile.center)<128*128&&frustum.intersectsSphere(tile))return true
    }
    return false
  }
  update(){
    const cam=this.stage.camera
    const ratio=1.72*this.stage.quality
    function visit(p,enabled){
      if(!enabled&&!p.active)return
      p.active=enabled
      const split=!!p.children&&p.sphere.center.distanceToSquared(cam)<p.width*p.width*ratio*ratio
      p.visible=enabled&&!split
      if(p.children)for(const c of p.children)visit(c,enabled&&split)
    }
    for(const p of this.roots)visit(p,true)
  }
}

function tile(n,mat){
  const g=new MeshData('Terrain '+mat+'/'+n)
  const first=mat===M.water?0:-1
  const last=n-first, stride=last-first+1
  for(let j=first;j<=last;j++)for(let i=first;i<=last;i++) {
    const skirt=i<0||i>n||j<0||j>n
    const a=clamp(i/n,0,1),b=clamp(j/n,0,1)
    const k=g.v([a,skirt?-1:0,b],[0,1,0],[a,b],mat)
    if(i>first&&j>first)g.quad(k-stride,k-stride-1,k-1,k)
  }
  return g.build()
}
