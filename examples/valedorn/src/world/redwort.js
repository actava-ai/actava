import {M,add,mult,unit,cross} from './builder.js'
import {random,TAU,PI,sin,cos,tint,smooth} from '../math.js'

// Order is part of the save format. New patches go at the end.
export const patches=[
  [7.85,151.2],[4.25,112],[-29.75,126.95],[-74.75,121.25],[-114,103],[-273.75,115.25],
  [-325.25,98],[-205,-96.5],[-178.25,-75],[-150.75,-32.75],[-118.5,-118],[-67,-151],
  [-6.25,-118],[-13,-136],[7.25,-157.75],[39,-164],[83,-165],[113,-174],
  [149,-155],[169.75,-115.75],[172.75,-75],[145,-30.5],[119,-10],[189.5,-26],
  [246.5,-22.75],[317.25,-19.25],[368.25,-27.5],[352,111.75],[295,123.25],[242.25,83],
  [178,97],[144.5,109.25],[131.75,81],[95,102],[51,97],[124,148],
  [112,202],[20,230.5],[-32,292.75],[-53,363],[-125.5,215],[-106,154.5],
  [-1,185],[-39,-251.5],[-29.25,-294.5],[-193.25,-188.75]
]

function sprout(g,r,a,span,h,rise,base){
  const x=sin(a),z=cos(a)
  const lateral=[-z,0,x]
  const point=(t,v)=>{
    const w=Math.pow(Math.max(0,sin(PI*t)),.64)*span*(.182+.041*sin(11*t))*v
    const distance=span*t
    const y=h+rise*t+.061*sin(PI*t)+span*.127*Math.abs(v)*sin(PI*t)-.067*t*t
    return add(base,[x*distance-z*w,y,z*distance+x*w])
  }
  const tone=r.pick([0x788739,0x89944b,0x5d7221,0x6d8930,0x687a2e])
  const rows=g.detail?6:3
  for(let i=0;i<rows;i++){
    const u=i/rows,v=u+1/rows
    for(const s of [-1,1]){
      const n=unit(add(mult(lateral,-s*.322),[-x*rise,span,-z*rise]))
      const col=tint(tone,.918+s*.052)
      g.face([point(u,0),point(u,s),point(v,s),point(v,0)],M.sage,col,
        {normal:n,ao:[.38+u*.51,.53+u*.46,.53+v*.46,.38+v*.51]})
    }
  }
}
function floret(g,p,dir,size,shade){
  const w=.031*size
  const u=unit(cross(dir,[0,1,0])),v=cross(u,dir)
  const count=g.detail?10:6
  const lathe=(a,span,t,b)=>{
    const section=add(mult(u,cos(a)),mult(v,sin(a)))
    const pos=add(p,add(mult(dir,w*(t+b)),mult(section,w*span)))
    return [pos,unit(add(section,mult(dir,t<.41?-.68:.073)))]
  }
  const rings=g.detail?[[.16,-.1,.56],[.59,.386,.782],[.779,1.17,.976],[.645,1.527,1],[.341,1.16,.387],[0,.43,.163]]:
    [[.19,-.07,.71],[.807,1.124,.957],[.466,1.522,1],[0,1.269,.27]]
  for(let i=0;i<rings.length;i++)for(let j=0;j<=count;j++){
    const a=j*TAU/count
    const [radius,t,ao]=rings[i]
    const petal=smooth(1,1.5,t)
    const [q,n]=lathe(a,radius*(1.+.213*petal*cos(5*a)),t,petal*cos(5*a)*.227)
    const k=g.vertex(q,n,[j/count,t],M.rose,tint(shade,.879+.231*petal+.072*sin(3*a)),ao)
    if(i>0&&j)g.quad(k-count-2,k-count-1,k,k-1)
  }
  if(!g.detail)return
  const tip=add(p,mult(dir,w*1.657))
  g.rod(add(p,mult(dir,w*.693)),tip,.00163*size,M.sage,0xffcf72,4,.0027*size)
  g.ellipsoid(...tip,.0046*size,.0054*size,.0046*size,M.rose,0xffc949,5,3)
}
function stand(g,seed,blooms){
  const r=random(3461+seed)
  // Both LODs share the same root position, growth curve and stalk lengths.
  for(let i=0;i<7;i++){
    const a=2.399*i+r(-.174,.151)
    const root=i===0?0:r(.123,.227),k=r(.093,.189)
    const stem=t=>[sin(a)*(root+t*k)+t*.023*sin(t*4.71+i),t*h,cos(a)*(root+t*k)+t*.018*sin(t*3.41+i)]
    const h=(i===0?.973:r(.571,.946))
    const s=random(seed*971+i+173)
    const green=0x717e29
    if(!blooms){
      g.rod(stem(-.284),stem(.376),.012,M.sage,green,6,.007)
      for(let j=0;j<5;j++)sprout(g,s,j*2.39+a,s(.12,.251),s(.01,.14),s(.08,.215),stem(.021+j*.036))
      continue
    }
    for(let j=2;j<6;j++)g.rod(stem(j/6.),stem((j+1)/6.),.01-j*.001,M.sage,green,6,.009-j*.001)
    for(let j=0;j<3;j++)sprout(g,s,j*2.4+a,s(.08,.129),.013,s(.061,.111),stem(.402+j*.076))
    const shade=s.pick([0xef3324,0xc91729,0xce271e,0xe30e19,0xed2817])
    for(let j=0;j<13;j++){
      const phase=j*2.39+a+.131
      const t=j/12,b=.171+t*t*1.62
      const dir=unit([sin(phase),b,cos(phase)])
      const p=stem(.68+t*.32)
      const size=s(.976,1.32)*(1.-t*.47)
      if(g.detail||j%2===0)floret(g,p,dir,size,shade)
    }
  }
  for(let i=0;i<g.count;i++)g.u[i*32+15]=Math.round(19.*smooth(.052,1.,g.f[i*8+1])**.81)
}
export function growRedwort(world){
  const r=random(76183)
  const plants=Array.from({length:3},(_,seed)=>[false,true].map(bloom=>world.kit(
    'Redwort '+(bloom?'flowers ':'leaves ')+seed,g=>stand(g,seed,bloom),{lod:bloom?7.4:5,range:47,shadow:0})))
  world.redwort=patches.map(([x,z],slot)=>{
    const [root,top]=plants[slot%plants.length],a=r(0,TAU),h=r(.913,1.19)
    const y=world.land.raw(x,z),w=r(1.,1.19)
    const at=[x,y,z,a,0xffffff,w,h,w]
    const leaves=world.put(root,...at),flowers=world.put(top,...at)
    return {x,y,z,slot,flowers,leaves,h}
  })
}
export function updateRedwort(game){
  const p=game.player
  for(const patch of game.world.redwort){
    const show=!game.picked.has(patch.slot)||p.reach?.slot===patch.slot&&p.reach.t<.324
    patch.flowers.visible=show
  }
}
