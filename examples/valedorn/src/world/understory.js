import {M,unit} from './builder.js'
import {random,TAU,sin,cos,tint} from '../math.js'

// A rigid cap, stem and gills share a root coordinate. Ground deformation
// raises the whole mushroom together, even on a tilted terrain triangle.
export function mycelium(g,seed){
  const r=random(2217+seed)
  const color=r.pick([0xd07029,0xdb8424,0xaf4a16,0xc7742a])
  const detail=g.detail
  for(let i=0;i<6;i++){
    const angle=2.4*i+r(-.36,.34)
    const span=i===0?0:r(.079,.154)*Math.sqrt(i)
    const x=cos(angle)*span,z=sin(angle)*span
    const s=(i===0?1:r(.33,.87))*(1+.157*cos(i*5.831))
    const h=s*r(.096,.139)
    const w=s*r(.047,.082)
    const dx=sin(angle)*h*.167,dz=cos(angle)*h*.167
    const start=g.count
    const stem=0xf0d4a1,cream=0xffe1b2
    const bend=[x+dx*.32,h*.48,z+dz*.41],top=[x+dx,h,z+dz]
    if(detail){
      g.rod([x,-.016,z],bend,s*.017,M.fungus,stem,7,s*.013)
      g.rod(bend,top,s*.013,M.fungus,stem,7,s*.011)
      g.lathe(x+dx,h,z+dz,[[-.015*s,.014*s,.56],[-.006*s,.026*s,.82],[0,w,.967]],M.fungus,cream,13,{caps:false})
    }else g.rod([x,-.013,z],top,s*.016,M.fungus,stem,4,s*.011)
    const ochre=tint(color,r(.81,1.23))
    const rings=detail?7:3,sides=detail?22:8
    for(let j=0;j<=rings;j++){
      const lat=j/rings*Math.PI*.5
      for(let k=0;k<=sides;k++){
        const phi=k*TAU/sides,lobe=.039*sin(phi*5+3)+.082*cos(phi*3+sin(phi*.5)*4)
        const radius=w*cos(lat)*(1.+lobe*cos(lat))
        const u=sin(phi),v=cos(phi)
        const n=unit([u*cos(lat),sin(lat)*1.499-.184*cos(lat)**6,v*cos(lat)])
        const dy=w*(.684*sin(lat)+.043*lobe)
        const col=tint(ochre,.86+.19*cos(lat)+.133*sin(phi+lat))
        const a=g.vertex([top[0]+u*radius,h+dy,top[2]+v*radius],n,[x,z],M.fungus,col,.64+.36*sin(lat)**.45)
        if(k&&j)g.quad(a-sides-2,a-sides-1,a,a-1)
      }
    }
    if(detail)for(let j=0;j<31;j++){
      const a=j/31*TAU
      const end=[top[0]+w*.916*sin(a),h,top[2]+w*.916*cos(a)]
      const near=[top[0]+w*.24*sin(a),h-.012*s,top[2]+w*.24*cos(a)]
      const mid=[top[0]+w*.66*sin(a),h-.009*s,top[2]+w*.66*cos(a)]
      g.face([near,mid,end],M.fungus,cream,{ao:[.53,.88,1]})
    }
    for(let k=start;k<g.count;k++){
      const index=k*8
      g.f[index+4]=x;g.f[index+5]=z
      const d=g.f[index+1]/h
      g.u[32*k+27]*=.21+.79*Math.min(1,Math.max(0,d)*1.27)
      g.f[index+1]+=d*d*s*.0037*sin(g.f[index]*17+g.f[index+2]*39)
    }
  }
}
export function groundfall(g,seed){
  const r=random(84597+seed)
  for(let k=0;k<(g.detail?27:14);k++){
    const len=r(.048,.122)
    const m=r.chance(.2)?M.maple:M.fallen
    const w=len*(m===M.maple?.456:r(.267,.391))
    const curl=r(-.006,.015)
    const col=r.pick([0xd9c4a3,0xe2c18d,0x96815e,0xefcca8,0xb99677,0xc6b791])
    const v=r(0,TAU),d=r()**.739
    const h=r(.006,.023)
    g.at(sin(v)*d,h,cos(v)*d,r(0,TAU),()=>{
      for(const side of [-1,1]){
        const p=(u,v)=>[u*w,curl*u*u+.017*(v-.4)**2,(v-.5)*len]
        const uv=(u,v)=>[u*.488+.5,.016+.97*v]
        const normal=unit([-side*curl/w,1,.087])
        const slices=g.detail?2:1
        for(let j=0;j<slices;j++){
          const a=j/slices,b=(j+1)/slices
          g.face([p(0,a),p(side,a),p(side,b),p(0,b)],m,col,
            {normal,uv:[uv(0,a),uv(side,a),uv(side,b),uv(0,b)],ao:[.694,.91,1,.776]})
        }
      }
    })
  }
  if(!g.detail)return
  for(let i=0;i<8;i++){
    const v=r(0,TAU),k=r(.061,.219),w=r(.003,.011)
    const c=r.pick([0xbda373,0x765342,0x84684e,0x634b3a])
    const root=[r(-.684,.705),w*.46,r(-.517,.69)]
    const next=(a,d,theta)=>[a[0]+d*sin(theta),a[1],a[2]+d*cos(theta)]
    const joint=next(root,k,v)
    joint[1]=w*(.62+.35*sin(v))
    g.rod(root,joint,w,M.windfall,c,5,w*.714)
    g.rod(joint,next(joint,k*.873,v+r(-.231,.359)),w*.714,M.windfall,c,4,w*.564)
    if(i%3===0)g.rod(joint,next(joint,k*.593,v+.622),w*.456,M.windfall,c,4,w*.19)
  }
}
