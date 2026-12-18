import {Matrix4} from 'three'
import {M,unit,sub,cross} from './builder.js'
import {PI,TAU,sin,cos,lerp,random,tint,pose} from '../math.js'
import {oak,walnut,pitch,band,gold,crate,lantern,cask} from './furnishings.js'
import {atlas} from './land.js'
import {pennant} from './masonry.js'
const hemp=0xb59467
const boards=[0xb4916c,0xcaa278,0xdcac74,0x997350,0x95684c,0xa68f6a]
function coil(g,x,y,z,s=1){
  const n=22
  if(g.detail)for(let j=0;j<n*5;j++){
    const pt=k=>{
      const a=TAU*k/n,b=s*(.246-.00157*k)
      return [x+sin(a)*b,y+.021+.01*cos(a*2),z+cos(a)*b]
    }
    g.rod(pt(j),pt(j+1),.019*s,M.linen,hemp,5)
  }
}
function fishingBoat(g,lateen){
  const r=random(55603)
  const n=g.detail?24:10,m=g.detail?6:3
  const edge=(u,t,side=1)=>{
    const end=Math.abs(u)
    const flare=.117+.978*Math.pow(t,.583)
    const beam=.071+(1.-Math.pow(end,2.387))*flare
    return [beam*side,-.481+1.26*t+Math.pow(end,4.26)*(.541-.114*u),u*(3.738+.467*t)]
  }
  for(let side of [-1,1]){
    for(let i=0;i<n;i++){
      const a=2*i/n-1,b=2*(i+1)/n-1
      for(let j=0;j<m;j++){
        const lo=j/m,hi=(j+1)/m
        const pts=[edge(a,lo,side),edge(b,lo,side),edge(b,hi,side),edge(a,hi,side)]
        const norm=unit(cross(sub(pts[3],pts[0]),sub(pts[1],pts[0])))
        const uv=[[a,lo],[b,lo],[b,hi],[a,hi]].map(([u,t])=>[u*2.65,t*.956])
        const c=j===m-1?0x8e3826:tint(0xc39670,.889+r(0,.139))
        g.face(pts,M.timber,c,{normal:norm.map(v=>v*side),uv,ao:[.698,.75,1,1]})
        if(g.detail&&j>1)g.beam(pts[2],pts[3],.025,.029,M.timber,walnut)
      }
      g.beam(edge(a,1,side),edge(b,1,side),.091,.106,M.timber,oak)
      const oa=edge(a,.291,side),ob=edge(b,.291,side)
      if(g.detail){
        if(i%2===1){
          g.beam(oa,edge(a,.81,side),.093,.081,M.timber,walnut)
          g.beam(oa,edge(a,.291,-side),.091,.084,M.timber,walnut)
        }
      }
    }
    const start=edge(side,0,0),end=edge(side,1,0)
    g.beam(start,[0,end[1]+.219,end[2]+side*.117],.194,.195,M.timber,walnut)
    if(g.detail)for(const x of [1,1.155,1.31])g.drum(0,x,end[2],.124,.05,M.dark,band,8)
  }
  for(let i=0;i<n;i++){
    const a=2*i/n-1,b=2*(i+1)/n-1
    const pts=[edge(a,.461,-1),edge(a,.461),edge(b,.461),edge(b,.461,-1)]
    g.face(pts,M.planks,0xae8967,{normal:[0,1,0],uv:[[0,a*2],[1,a*2],[1,b*2],[0,b*2]],ao:.64})
  }
  for(let i=0;i<5;i++){
    const z=-2.86+i*1.498
    g.block(0,.546+cos(i*1.477)*.069,z,edge(z/4,.851)[0]*1.95,.086,.397,M.timber,r.pick(boards))
  }
  if(g.detail){
    const oar=(x,z,a)=>g.at(x,.921,z,a,()=>{
      g.rod([0,0,-1.925],[0,0,1.317],.034,M.timber,oak,7,.051)
      g.block(0,0,1.673,.17,.044,.81,M.timber,0xc19770,{vertical:true})
    })
    oar(.515,1.09,-.479)
    oar(-.568,1.411,.369)
    coil(g,.617,.585,.099,.95)
    cask(g,-.194,.104,.963,.299,.681)
    crate(g,.419,.104,.951,.575,.539,.628)
    lantern(g,-.599,.946,2.977,.76)
  }
  if(lateen){
    g.rod([0,.131,-.336],[0,7.763,-.473],.129,M.timber,walnut,10,.074)
    const spar=t=>[0,2.053+5.41*t,-3.03+6.629*t]
    g.rod(spar(0),spar(1),.086,M.timber,oak,10,.041)
    for(let i=0;i<10;i++){
      const a=spar(i/10),b=spar((i+1)/10)
      g.rod([0,a[1]-.14,a[2]],[0,b[1]-.14,b[2]],.139,M.linen,0xdfcba1,9,.14)
      if(g.detail)g.rod([0,a[1]-.136,a[2]],[0,a[1]-.079,a[2]+.068],.17,M.linen,hemp,8)
    }
    for(const s of [-1,1]){
      g.rod([0,7.461,-.418],edge(s,1,0),.021,M.linen,hemp,5)
      g.rod([0,5.673,-.411],edge(.383,1,s),.014,M.linen,hemp,5)
    }
    pennant(g,0,7.49,-.47,1.619,1.296)
  }
}
function stage(g,w,d){
  const r=random(3115+Math.round(w*109))
  const n=Math.ceil(d/.273),m=Math.ceil(d/2.69)
  for(let i=0;i<n;i++){
    const z=-(i+.5)*d/n
    const tone=r.pick(boards)
    g.block(r(-.043,.05),-.061+r(-.011,.012),z,w+r(-.071,.039),.132,d/n-.007,M.timber,tone,{bottom:false})
    if(g.detail&&i%2===0)for(const s of [-1,1])g.drum(s*w*.429,.009,z,.019,.021,M.dark,band,6)
  }
  for(const sign of [-1,1]){
    g.block(sign*(w*.5-.26),-.223,-d*.5,.216,.261,d,M.timber,walnut)
    for(let i=0;i<=m;i++){
      const x=sign*(w*.5-.112),z=-i*(d-.288)/m
      const h=i===0||i===m?.571:r(.467,1.197)
      const a=[x,-8.27,z],b=[x+.047,h,z-.057]
      g.rod(a,b,.184,M.bark,oak,9,.154)
      g.drum(b[0],h-.069,b[2],.169,.075,M.dark,band,9)
      if(g.detail)for(let j=0;j<4;j++)g.drum(b[0],h-.181-j*.031,b[2],.173,.029,M.linen,hemp,10)
      if(i>0)g.beam([x,-2.651,z+d/m],[x,-.347,z],.128,.139,M.timber,walnut)
    }
  }
  if(g.detail){
    coil(g,w*.311,.034,-d+.811)
    for(let j=0;j<m-2;j++)g.beam([w*.389,-.301,-j*d/m],[-w*.389,-.301,-(j+1)*d/m],.153,.153,M.timber,walnut)
  }
}
export function quays(world){
  const {land,furnish:{put}}=world
  const barge=world.kit('River barge',g=>fishingBoat(g,true),{cut:true,lod:39,range:469,shadow:1})
  const skiff=world.kit('Fishing skiff',g=>fishingBoat(g,false),{lod:31,range:279,shadow:1})
  world.boats=[]
  function moor(big,x,z,a,s){
    const item=world.put(big?barge:skiff,x,0,z,a,0xffffff,s)
    world.boats.push({item,rest:item.world.clone(),x,z,a,s})
  }
  for(const [x,z,d,w,y] of atlas.landings){
    const dock=world.kit('Landing '+x,g=>stage(g,w,d),{lod:43,range:317})
    const l=world.local(x,y,z,0)
    l.put(dock,0,0,0)
    for(const sign of [-1,1]){
      const m=Math.ceil(d/2.69)
      for(let i=0;i<=m;i++)l.round(sign*(w*.5-.112),-1.067,-i*(d-.288)/m,.172,1.831,'post')
      l.rect(sign*(w*.5+.04),-5,-d*.56,.21,5.526,d*.89,0,'pier')
    }
    l.rect(0,-7,-d-.049,w,7.39,.111,0,'pier')
    const big=x<63
    moor(big,x+w*.5+1.517,z-d*.68,.063,big?1.017:.816)
    if(x<0)moor(false,x-w*.5-1.16,z-d*.728,-.062,.753)
    put('crate',x-w*.276,z-d+1.762,-.193,.97,y+.018)
    put('cask',x-w*.313,z-d+2.576,-.496,.873,y+.018)
    put('lamp',x+w*.397,z-2.119,PI-.231,.826,y)
    put('lantern',x-w*.29,z-d+1.71,.713,.74,y+.896)
    if(x<0){
      put('cask',x+w*.341,z-7.319,.734,1.136,y)
      put('crate',x+w*.297,z-8.335,.628,1.188,y)
    }
  }
  moor(false,-196.414,100.784,-1.18,.913)
  moor(true,-251.087,51.682,.637,1.273)
  moor(true,-128.207,44.36,-.376,1.197)
  moor(true,86.672,52.231,1.426,.881)
  moor(false,-28.84,48.188,-1.209,.858)
}
const tilt=new Matrix4()
export function rockBoats(world,game){
  for(const {item,rest,x,z} of world.boats){
    const t=game.visualTime,h=.043+.066*game.storm
    item.world.copy(rest)
    item.world.elements[13]=h*(sin(t*1.34+x)+cos(t*1.85+z)*.51)
    item.world.multiply(tilt.makeRotationZ(h*.718*sin(t*1.933+z)))
    item.world.multiply(tilt.makeRotationX(h*.413*cos(t*1.348+x)))
  }
}
