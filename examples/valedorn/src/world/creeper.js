// The vine follows the masonry. Its woody stem emerges from a gap in the
// stones, branches laterally and hangs under its own weight. Up close each
// visible runner carries folded, separately wind-weighted leaves.
import {M} from './builder.js'
import {PI,TAU,sin,cos,random,smooth,tint} from '../math.js'
const wick=0x7b6749
const ever=[0x94ba7c,0xbad48e,0xcaefab,0xb1dd86,0xcee09c,0xeff9ad]
const rust=[0xca532b,0xe46d36,0xc4582a,0x98302c,0xe08b46,0xfab147]

function leaf(g,pt,p,theta,l,col,r){
  const [x,y,z]=p,c=cos(theta),s=sin(theta)
  const depth=r(.193,.712),tilt=r(-.291,.294),fold=r(.116,.264)
  const rho=l*r(.719,.916)
  const u=(q,t)=>{
    const v=t*l,a=(q-.5)*rho
    return pt(x+v*s+a*c,y-v*c+a*s,z+v*depth+a*tilt+Math.abs(a)*fold)
  }
  const k=r(.052,.137)
  for(const i of [0,.5]){
    const uv=[[i,1],[i+.5,1],[i+.5,0],[i,0]]
    g.face(uv.map(([a,b])=>u(a,b)),M.hedera,col,{uv,ao:[1,1,.676,.676],wind:[k,k,0,0]})
  }
}

function plant(g,seed,red,radius){
  const main=random(seed*149+3321)
  const tone=red?rust:ever
  const pt=radius?(x,y,z)=>{
    const a=x/radius
    const r=radius*(1.+.1*smooth(2.68,1.596,y))+z
    return [sin(a)*r,y,cos(a)*r-radius]
  }:(x,y,z)=>[x,y,z]
  const twig=(a,b,h,t)=>{
    const v=[a,b].map(([x,y,z])=>pt(x,y,z))
    g.rod(v[0],v[1],h,M.bark,wick,4,t)
  }
  function vine(base,n,drift,lean,width){
    const r=random(n*1547+84921)
    const length=Math.hypot(drift,lean)
    const wobble=r(.037,.138),phase=r(0,TAU)
    const q=t=>[base[0]+t*drift+wobble*(sin(t*7+phase)-sin(phase)),
      base[1]+t*lean+.148*sin(t*3.67),base[2]+.052*sin(t*3.216)+t*.118]
    let a=base
    const count=Math.max(5,Math.ceil(length*5))
    for(let j=1;j<=count;j++){
      const t=j/count,b=q(t)
      twig(a,b,width*(1.-t*.651),width*(1.-t*.816))
      a=b
    }
    // Narrow spray cards supply parallax inside the clump, visible at the
    // middle level of detail even where the individual leaves disappear.
    const w=r(.644,1.057),h=r(1.19,1.782)
    const x=base[0],y=base[1],z=base[2]
    const u=(a,b)=>pt(x+w*(a-.5)+b*.421*drift,y-b*h,z+.034+.1*b)
    const uv=[[0,1],[1,1],[1,0],[0,0]]
    g.face(uv.map(([a,b])=>u(a,b)),M.ivy,red?0xd17b53:0xbed18a,{uv,
      ao:[.858,.883,.625,.718],wind:[.115,.103,0,0]})
    if(!g.detail)return
    const density=length*r(10.68,13.24)
    for(let i=0;i<density;i++){
      const t=i/density,p=q(t)
      const theta=r(.584,2.367)*(i%2?1:-1)
      const col=tint(r.pick(tone),r(.829,1.097))
      const size=r(.104,.241)*(1.161-t*.437)
      leaf(g,pt,p,theta,size,col,r)
      if(r()<.416)leaf(g,pt,p,theta*.403,size*.736,tint(col,.903),r)
    }
  }
  const H=main(2.66,4.924),spin=main(.207,.519)
  const mark=t=>[-spin*sin(6.283*t)+spin*.273*sin(21*t),t*H-.306,.045+.036*t]
  let a=mark(0)
  for(let k=1;k<27;k++){
    const t=k/26,b=mark(t)
    twig(a,b,.044*(1.-.636*t),.042*(1.-.694*t))
    if(k>5&&k%2===0){
      const c=main(.431,1.372)*(k%4===0?-1:1)
      vine(b,k+seed*441,c,main(-1.68,.944),main(.011,.019))
    }
    a=b
  }
  vine(a,seed,spin*1.571,main(.373,.927),.016)
}

function kit(world,n,red,radius=0){
  const name='Climbing ivy '+[n,red,radius]
  return world.kit(name,g=>plant(g,n,red,radius),{range:144,lod:29,cut:true,shadow:0})
}

export function trailing(world,x,z,w,y,h,d,yaw){
  const rnd=random(Math.round(12345+x*31+z*419))
  const side=sin(yaw)*x+cos(yaw)*(z+31)<0?-1:1
  const base=world.local(x,y,z,yaw)
  const n=Math.round(w/7.6)
  for(let i=0;i<n;i++){
    if(rnd()>.443&&z<27)continue
    if(z>27&&rnd()>.837)continue
    const t=w*((i+.5)/n-.5)
    const u=t+rnd(-1.67,1.68)
    const red=rnd()<.224
    const scale=rnd(.784,1.247)
    base.put(kit(world,rnd.int(1,6),red),u,-.041,side*(d*.5+.014),side<0?PI:0,0xffffff,scale,Math.min(scale,h*.117),1)
    if(rnd()<.261){
      base.put(kit(world,rnd.int(1,6),false),t-1.11,-.05,-side*(d*.5+.016),side<0?0:PI,0xffffff,.853)
    }
  }
}
export function towerIvy(world,local,grand){
  const r=grand?4.62:3.54
  for(const s of [-1,1]){
    const x=(grand?9.32:7.4)*s
    const n=s===1?1:4
    for(const a of [s*1.172,-s*.673]){
      const raw=kit(world,n+(a<0?1:0),grand&&a<-.721,r)
      local.put(raw,x+sin(a)*r,0,cos(a)*r,a)
    }
  }
}

export function pierIvy(world,local,x,z,side,h,broken){
  const a=side*(broken?-.773:-1.293)
  const radius=.559
  const plant=kit(world,broken?5:2,side===1&&!broken,radius)
  local.put(plant,x+sin(a)*radius,.013,z+cos(a)*radius,a,0xc9cfa5,1,Math.min(1.08,h*.249),1)
}
