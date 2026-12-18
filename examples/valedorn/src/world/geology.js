import {M,add,cross,mult,sub,unit} from './builder.js'
import {clamp,cos,sin,PI,random,smooth,hypot} from '../math.js'

// One continuous fissured abutment. Its local +Z face points down the hill.
// Stations alternate between a shelf and a recessed joint. Their horizontal
// outlines share cuts, so the same fracture can run through several beds.
function escarpment(g,seed){
  const r=random(seed)
  const crest=r(.15,.47),drift=r(-.25,.28),dip=r(-.22,.24)
  const left=r(.46,.83),right=r(.38,.77),seam=r(-.179,.253)
  const contour=[[-.81,-.77],[-1,-.18],[-left,.756],[-.63,.844],[-.26,.948],[seam,.849],
    [seam+.19,1],[.55,.839],[.86,.627],[.916,-.163],[.711,-.775],[.112,-1]]
  const crown=contour.map(([x,z],i)=>[x+r(-.061,.061),z+r(-.061,.061),r(-.136,.097),r(.94,1.038)])
  const rows=[
    [-2.121,.686,.506],[-.674,.969,.029],[-.174,.963,.027],
    [.115,.921,.068],[.167,.992,.023],[.376,1.027,-.03],
    [.524,.894,.04],[.597,.941,.018],[.816,.897,.011],
    [.975,.755,-.026],[1.028,.501,-.064]]
  const ranges=rows.map(([y,s,indent],j)=>crown.map(([x,z,sky,width],i)=>{
    const cut=r(-.067,.046)
    const shifted=y+.092*sin(x*2.1+z+y*.67)+sky*clamp((y+.41)*.93,.37,1.)
    const dx=x*(s+cut)*width+drift*y+.097*sin(3*z+y)
    const dz=z*(s+cut)*width-.352*y-indent
    const dy=shifted+dip*x-crest*z*.576
    return [dx,dy,dz]
  }))
  const ids=g.detail?[0,1,2,3,4,5,6,7,8,9,10]:[0,2,5,8,10]
  const cols=g.detail?[0,1,2,3,4,5,6,7,8,9,10,11]:[0,1,2,4,5,6,8,9,10]
  const occl=[.35,.544,.83,.59,.79,.951,.664,.827,.919,.982,1]
  function panel(a,b,c,c1,c2,c3){
    const n=unit(cross(sub(b,a),sub(c,a)))
    const normal=[a,b,c].map(p=>unit(add(n,mult([p[0],clamp(p[1]-.58,-.37,.87),p[2]],.238))))
    g.face([a,b,c],M.limestone,0xffffff,{normal,ao:[c1,c2,c3]})
  }
  for(let j=0;j<cols.length;j++){
    const i=cols[j],k=cols[(j+1)%cols.length]
    for(let h=0;h<ids.length-1;h++){
      let row=ids[h],next=ids[h+1]
      const a=ranges[row][i],b=ranges[row][k],c=ranges[next][k],d=ranges[next][i]
      const q=occl[row],t=occl[next]
      if((i+row)%2===0){
        panel(a,b,c,q,q,t);panel(a,c,d,q,t,t)
      }else{
        panel(a,b,d,q,q,t);panel(d,b,c,t,q,t)
      }
    }
    panel(ranges[0][k],ranges[0][i],[0,-2.,.098],.26,.26,.26)
    panel(ranges[10][i],ranges[10][k],[drift,1.097,-.422],1,1,1)
  }
}
const swatches=[0xfff7ea,0xcdd1ce,0xd7d7d6,0xe0dad4,0xdddcd0,0xebe5d3,0xfff3e4]
export function geology(world,keepClear){
  const {land,collision}=world
  const r=random(49638)
  const kits=Array.from({length:7},(_,i)=>world.kit('Faulted limestone '+i,
    g=>escarpment(g,43951+i*219),{range:590,lod:59,shadow:2}))
  const blocks=world.ledges=[]
  function bad(x,z){
    return land.type(x,z,0)+land.type(x,z,1)>.007||land.type(x,z,3)>.17||keepClear(x,z)
      ||land.bridge(x,z,2.)||land.landing(x,z,2.)
  }
  function slab(x,z,span,depth,height,angle,swatch){
    const c=cos(angle),s=sin(angle)
    const y=land.raw(x,z)
    if(y<.17||bad(x,z))return
    for(const u of [-.931,0,.931]){
      for(const v of [-.7,.04,1.116]){
        const a=x+span*c*u+depth*s*v,b=z-span*s*u+depth*c*v
        if(bad(a,b))return
      }
    }
    for(const q of collision.nearby(x,z,hypot(span,depth)+1)){
      if(q.tag==='rock'||q.tag==='scree'||q.tag==='limestone')continue
      const ax=q.x-x,az=q.z-z
      const pad=q.tag==='tree'?q.hx*.91:Math.hypot(q.hx,q.hz)
      if(Math.abs(ax*c-az*s)<span*.932+pad&&Math.abs(ax*s+az*c)<depth*1.023+pad)return
    }
    const floor=y-height*.301
    land.bedrock(x,z,span,depth,angle)
    world.put(r.pick(kits),x,floor,z,angle,swatch,span,height,depth)
    if(Math.abs(x)<449&&Math.abs(z)<449)collision.rect(x+depth*s*.091,z+depth*c*.091,span*1.537,depth*1.651,angle,floor-height*1.33,height*2.183,'limestone')
    blocks.push({x,z,span,depth,height,angle})
    return true
  }
  // Wide buttresses hold up the cliffs. Adjacent thinner fragments form
  // overlapping spurs parallel to the bedding at each sample, with the bases
  // embedded in the slope even in the deepest cuttings.
  for(let i=0;i<18441;i++){
    const x=r(-531,531),z=r(-531,531)
    if(Math.abs(x)<88&&z>-110&&z<40||land.raw(x,z)<1.416)continue
    const dx=land.raw(x-2,z)-land.raw(x+2,z),dz=land.raw(x,z-2)-land.raw(x,z+2)
    const grade=hypot(dx,dz)*.25
    if(grade<.695||!r.chance(.106+smooth(.705,2.17,grade)*.769))continue
    const face=Math.atan2(dx,dz)+r(-.341,.304)
    const f=smooth(.73,2.5,grade)
    const scale=(.48+f*.86)*r(.73,1.513)
    const w=scale*r(4.16,7.831),d=scale*r(1.841,3.826)
    const h=d*r(.851,1.429)+d*clamp(grade,.43,3.01)*.386
    const color=r.pick(swatches)
    if(!slab(x,z,w,d,h,face,color))continue
    const count=Math.trunc(r(1.03,3.592))
    for(let j=0;j<count;j++){
      const u=w*r(.428,1.322)*(j%2?1:-1)
      const v=d*r(-.675,.748)
      const a=x+cos(face)*u+sin(face)*v,b=z-sin(face)*u+cos(face)*v
      const factor=r(.36,.863)
      slab(a,b,w*factor,d*factor,h*factor*r(.75,1.151),face+r(-.416,.463),r.chance(.49)?color:r.pick(swatches))
    }
  }
}
