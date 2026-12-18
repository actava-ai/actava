import {M} from './builder.js'
import {loop,gallery,bridgePost,standard} from './stonework.js'
import {trailing,towerIvy} from './creeper.js'
import {insignia} from './heraldry.js'
import {entrance,gateCollision,gateLights} from './barbican.js'
import {PI,TAU,cos,sin,hypot,tint,random,V} from '../math.js'
import {atlas} from './land.js'

const lime=0xf6ebd8, white=0xfff6dd, slate=0x8396aa, blue=0x658597
const old=0xd4c9b6, oak=0xab8766, brass=0xf5bf5b
export function crenels(g,x,y,z,w,d,n,tone=lime,h=1.15) {
  const step=w/n
  for(let j=0;j<n;j++){
    const cx=x-w*.5+(j+.5)*step
    g.block(cx,y+h*.5,z,step*.57,h,d,M.lime,tone,{bottom:false,foot:.78})
    if(g.detail)g.block(cx,y+h,z,step*.63,h*.14,d+.16,M.cut,white)
  }
}
export function banner(g,x,y,z,w,h,seed=0,cloth=M.flag,tone=0xffffff){
  g.rod([x-w*.62,y,z],[x+w*.62,y,z],.047,M.gilt,brass,7)
  if(g.detail)for(const i of [-1,1]) {
    g.ellipsoid(x+w*.633*i,y,z,.102,.12,.106,M.gilt,brass,8,4)
    g.rod([x+w*.45*i,y,z-.36],[x+w*.45*i,y,z+.096],.047,M.dark,0x665646)
  }
  g.hanging(x,y,z+.055,w,h,cloth,tone,.52,seed)
}
export function pennant(g,x,y,z,h=4,w=2.5,col=0xffffff) {
  g.drum(x,y+h/2,z,.044,h+.3,M.dark,0x625340,6)
  g.drum(x,y+h+.3,z,.12,.45,M.gilt,brass,6,.008)
  const N=g.detail?9:4,steps=g.detail?3:1
  for(let j=0;j<=steps;j++)for(let i=0;i<=N;i++){
    const u=i/N,v=j/steps
    const a=sin(u*7.5)*.092
    const k=g.vertex([x+u*w,y+h-v*w*(.49-u*.22)+a*w*.74-u*.174,z+sin(u*8.4)*.116*w],
      [-.26*cos(u*8.4),.04,1],[u,v],M.crest,col,1,u*.88)
    if(i&&j)g.quad(k-N-2,k-1,k,k-N-1)
  }
}
// A recessed arch with a fan of discrete stone blocks above the spring line.
export function lancet(g,x,base,z,w,h,style=0,tone=lime) {
  const s=w*.5, rise=w*(style===2?.9:.58),leg=h-rise,k=base+leg,thick=w*.124
  const mat=style===2?M.mosaic:style===1?M.trellis:M.flat
  const color=style===2?0xc09576:style===1?0x977449:0x201c18
  const height=leg+rise
  const rect=(pts,off)=>{
    g.face(pts.map(([a,b])=>[x+a,base+b,z+off]),mat,color,{uv:pts.map(([a,b])=>[.5+a/w,1-b/height])})
  }
  rect([[-s,0],[s,0],[s,leg],[-s,leg]],.032)
  const n=g.detail?10:5
  for(let j=0;j<n;j++){
    const a=j*PI/n,b=(j+1)*PI/n
    rect([[0,leg],[s*cos(a),leg+rise*sin(a)],[s*cos(b),leg+rise*sin(b)]],.032)
  }
  g.block(x,base-.037,z+.055,w+thick*3.3,thick*.86,.32,M.lime,tone)
  if(!g.detail)return
  g.arch(x,k,z+.07,s,rise,thick,.19,M.lime,tone,11,0,PI,.009)
  for(const i of [-1,1]){
    g.block(x+i*(s+thick*.5),base+leg*.5,z+.07,thick,leg,.22,M.lime,tone)
    g.block(x+i*(s+thick*.5),k,z+.12,thick*1.52,thick*1.2,.31,M.cut,tone)
  }
  if(style>0) {
    g.block(x,base+height*.5,z+.063,.063,height,.115,M.cut,tone)
    g.block(x,k-.26,z+.066,w,.06,.125,M.cut,tone)
  }
  if(style===2){
    g.arch(x,k+.18*rise,z+.1,s*.39,s*.39,.068,.1,M.lime,tone,15,0,TAU,0)
    for(const i of [-1,1])g.arch(x+i*s*.5,k-.24,z+.12,s*.418,s*.72,.067,.105,M.cut,tone,9,0,PI,0)
  }
}
export function coneRoof(g,x,y,z,r,height,col,spires=false,n=12) {
  const m=g.detail?n:Math.max(7,Math.floor(n*.7))
  g.drum(x,y,z,r*1.01,.24,M.timber,0xa48771,m)
  const rings=g.detail?[[.04,r],[height*.14,r*.78],[height*.5,r*.42],[height*.93,r*.071],[height,.0]]:[[0,r],[height*.16,r*.74],[height,.0]]
  g.lathe(x,y,z,rings,M.tile,col,m,{smooth:false,caps:false})
  if(g.detail){
    g.drum(x,y+.11,z,r*1.012,.13,M.dark,0x877366,m)
    g.drum(x,y+height*.935,z,r*.075,.11,M.gilt,brass,m)
    if(spires)for(let j=0;j<n;j+=2){
      g.at(x,y,z,j*TAU/n,()=>{
        g.beam([0,.024,r],[0,height*.14,r*.78],.074,.074,M.gilt,0xd9ad6b)
        g.beam([0,height*.14,r*.78],[0,height*.50,r*.42],.069,.069,M.dark,0x7b6a4d)
        g.beam([0,height*.50,r*.42],[0,height*.93,r*.075],.056,.056,M.gilt,0xcf9c54)
      })
    }
  }
  g.lathe(x,y+height,z,[[-.41,.075],[-.14,.107],[0,.176],[.24,.106],[1.17,0]],M.gilt,brass,7)
}
export function turret(g,x,y,z,r,h,cap=1,wall=lime,jewel=false,flag=false) {
  const n=g.detail?Math.max(14,Math.min(32,Math.round(r*7))):Math.max(9,Math.min(16,Math.round(r*4)))
  const parapet=r+.51
  g.lathe(x,y,z,[[-22,r*1.1,.48],[1.6,r*1.1,.78],[2.65,r,1],[h-2.3,r,1],[h-1.42,r,.64],[h-.62,parapet,.77],[h+.2,parapet,1]],jewel?M.stone:M.ashlar,wall,n,{smooth:false})
  g.drum(x,y+h-.83,z,parapet+.1,.28,M.lime,white,n)
  g.drum(x,y+h+.21,z,parapet+.13,.26,M.lime,wall,n)
  if(g.detail){
    g.drum(x,y+2.65,z,r+.12,.28,M.lime,wall,n)
    g.drum(x,y+h-3.99,z,r+.087,.19,M.lime,white,n)
    for(let i=0;i<n;i++)g.at(x,y,z,TAU*i/n,()=>{
      g.block(0,h-1.35,r+.17,.33,1.04,.42,M.cut,lime)
      if(jewel&&i%3===0)g.block(0,h*.46,r-.04,.42,h-.26,.33,M.lime,wall)
    })
  }
  const count=Math.max(6,Math.floor(r*2.46))
  for(let j=0;j<count;j++)g.at(x,y,z,j*TAU/count,()=>{
    if(cap===0||cap===2){
      const w=TAU*(parapet-.23)/count*.56
      g.block(0,h+.64,parapet-.24,w,.91,.54,M.lime,wall,{bottom:false})
      if(g.detail)g.block(0,h+1.14,parapet-.24,w+.1,.14,.64,M.cut,white)
    }
    if(r>=1.75){
      if(jewel){
        lancet(g,0,h-5.7,r+.012,.94,2.87,j%2===0?2:0)
      }else{
        loop(g,0,h-2.9,r,1.19,false)
        if(j%2===0&&h>10.56)loop(g,0,h-7.5,r,1.36,true)
      }
    }
  })
  let peak=h+.63
  if(cap){
    const sr=cap===1?parapet+.41:parapet-.45
    const sh=r*(jewel?3.24:2.06)
    coneRoof(g,x,y+h+.3,z,sr,sh,cap===2?blue:slate,jewel,Math.max(9,Math.floor(n*.7)))
    peak=h+.3+sh
  }
  if(flag)pennant(g,x,y+peak-.09,z,jewel?5.6:4.4,jewel?4.6:3.)
}
function curtain(g,w,h,d,seed) {
  g.block(0,h*.5-4,0,w,h+8,d,M.ashlar,old,{bottom:false,foot:.36})
  g.block(0,h-.23,0,w,.62,d+.62,M.lime,lime,{bottom:false})
  g.block(0,h+.14,0,w,.26,d+.82,M.cut,white)
  const count=Math.round(w/2.48)
  for(const s of [-1,1]){
    g.at(0,0,0,s===1?0:PI,()=>{
      const z=d*.5
      crenels(g,0,h+.27,z,w,.72,count)
      const bays=Math.round(w/7.6)
      for(let i=0;i<bays;i++){
        const x=(i+.5)*w/bays-w*.5
        if(g.detail){
          loop(g,x,h-2.91,z,1.473,true)
          const xx=x-w/(2*bays)
          g.block(xx,h/2-4,z,.99,h+6,1.23,M.stone,lime,{bottom:false,foot:.44})
          g.block(xx,h-1.97,z,1.12,.38,1.46,M.lime,lime)
          for(let j=0;j<4;j++)g.block(x-2.6+j*1.72,h-.91,z+.15,.39,.85,.39,M.cut,lime)
        }
      }
      if(s===1&&w>13&&seed%2===0)banner(g,w*.23,h-.47,z+.78,2.19,5.13,seed)
    })
  }
}

function gate(g,w,h,d,grand) {
  const s=w*.5,leg=grand?4.68:3.82,rise=grand?4.01:2.93
  const flank=grand?4.9:3.28
  entrance(g,w,leg,rise,d,grand)
  for(const a of [-1,1])g.block((s+flank*.5)*a,h*.5-1,0,flank,h+2,d,M.ashlar,lime,{bottom:false,foot:.49})
  // Arch soffit spans the road, with no hidden plane across the opening.
  const N=g.detail?24:11
  for(let i=0;i<N;i++){
    const q=(a,z)=>[s*cos(a),leg+rise*sin(a),z],z=d*.5
    const a=i*PI/N,b=(i+1)*PI/N
    const v=q(a,z),u=q(b,z),a2=q(a,-z),b2=q(b,-z)
    g.face([v,u,b2,a2],M.stone,old,{ao:.616,uv:[[a*s/4.6,0],[b*s/4.6,0],[b*s/4.6,d/4.6],[a*s/4.6,d/4.6]]})
    for(const j of [-1,1]){
      const p=q(a,j*z),r=q(b,j*z)
      const pts=[r,p,[p[0],h,p[2]],[r[0],h,r[2]]]
      const uv=pts.map(([x,y])=>[x/4.836,y/4.836])
      g.face(pts,M.ashlar,lime,{uv,normal:[0,0,j]})
    }
  }
  g.block(0,h-.12,0,w+2*flank,.72,d+.97,M.lime,white)
  const over=s+flank
  for(const side of [0,PI])g.at(0,0,0,side,()=>{
    const z=d*.5
    g.arch(0,leg,z+.14,s,rise,.69,.44,M.lime,white,23,0,PI,.009)
    if(g.detail){
      g.arch(0,leg,z+.23,s+.69,rise+.69,.154,.52,M.cut,white,25,0,PI,.006)
      for(const j of [-1,1])for(let k=0;k<8;k++)g.block(j*(s+.34),leg*(k+.5)/8,z+.087,.687,leg/8-.01,.57,M.lime,white)
      for(let k=-7;k<=7;k++)g.block(k*over/7.6,h-.72,z+.2,.36,1.17,.48,M.cut,lime)
      for(const side of [-1,1]) {
        if(grand)banner(g,side*(s+.65),h-.87,z+.99,1.66,4.65,1.21*side)
        g.block(side*(s+.36),leg,z+.13,1.04,.29,.91,M.cut,white)
      }
      g.block(0,leg+rise+.42,z+.29,.68,1.151,.43,M.cut,white)
    }
    if(grand){
      if(g.detail)gallery(g,h,z)
      for(let k=-1;k<=1;k++)lancet(g,k*1.54,h-3.31,z+.03,.84,1.89,1)
    }
    crenels(g,0,h+.18,z,over*2,.73,Math.round(over*.89))
  })
  if(grand){
    g.block(0,h+.79,0,9.7,1.47,4.61,M.stone,lime)
    for(const k of [-1,1]){
      g.face([[0,h+6,-3.03],[0,h+6,3.03],[k*5.63,h+1.39,3.03],[k*5.63,h+1.39,-3.03]],M.tile,slate,{normal:[.64*k,.76,0]})
      g.face([[-5.61,h+1.39,3*k],[5.61,h+1.39,3*k],[0,h+6,3*k]],M.stone,lime,{normal:[0,0,k]})
    }
    pennant(g,0,h+5.7,0,4.1,3.63)
    banner(g,0,h+4.8,3.18,2.36,4.15)
  }
}
export function buildWalls(world) {
  const stage=world.stage,land=world.land
  const wall=(x1,z1,x2,z2,y,h,d=3,seed=0)=>{
    const x=(x1+x2)/2,z=(z1+z2)/2,w=hypot(x2-x1,z2-z1)
    const yaw=Math.atan2(z1-z2,x2-x1)
    const batch=world.kit('rampart'+w+'-'+h+'-'+seed%2,g=>curtain(g,w,h,d,seed),{lod:88,cut:true})
    world.put(batch,x,y,z,yaw)
    world.collision.rect(x,z,w,d+.48,yaw,y-8,h+10)
    stage.occlusion.box(x,y-5.8,z,w,h+5.79,d,yaw)
    if(y===7)trailing(world,x,z,w,y,h,d,yaw)
  }
  const tower=(x,z,y,r,h,roof,jewel=false,flag=false,angle=0)=>{
    const batch=world.kit(['bastion',r,h,roof,jewel,flag].join('/'),g=>{
      turret(g,0,0,0,r,h,roof,lime,jewel,flag)
      if(r>=3.49&&!jewel)banner(g,0,h-1.68,r+.72,r*.63,h*.414,3)
    },{lod:122,cut:true})
    world.put(batch,x,y,z,angle)
    world.collision.circle(x,z,r*1.09,y-22,h+26,'tower')
    for(const yaw of [angle,angle+PI*.25]){
      stage.occlusion.box(x,y-5,z,r*1.31,h+5,r*1.31,yaw)
    }
  }
  const entry=(x,z,y,yaw,grand=false)=>{
    const w=grand?8.7:6.8,d=grand?8.1:5.8,h=grand?14.06:9.71
    const batch=world.kit('portcullis'+grand,g=>gate(g,w,h,d,grand),{lod:144,cut:true})
    const local=world.local(x,y,z,yaw)
    local.put(batch,0,0,0)
    const arch=grand?8.69:6.75,flank=grand?4.9:3.28
    stage.occlusion.box(x,y+arch,z,w+flank*2,h-arch,d,yaw)
    for(const s of [-1,1]){
      const [u,v,t]=local.pt(s*(w+flank)*.5,-1.87,0)
      stage.occlusion.box(u,v,t,flank,h+1.75,d,yaw)
    }
    gateCollision(local,w,d,grand)
    towerIvy(world,local,grand)
    gateLights(world,local,w,d,grand)
    insignia(world,local,grand,grand?'Valedorn':z===-98?'Rime':x>0?'Priory':'Westfold',d)
    for(const i of [-1,1]) {
      const a=grand?9.32:7.4
      const [u,v,t]=local.pt(i*a,0,0)
      tower(u,t,y,grand?4.62:3.54,grand?18.7:13.28,grand?2:1,false,true,yaw)
      local.rect(i*(w/2+1.7),-2,0,3.4,h+3,d+.7)
    }
    // The lowered portcullis teeth take a little more than a metre out
    // of the opening. Keep the central headroom for a mounted camera.
    local.arch(0,grand?4.:3.121,0,w,grand?3.3:2.243,h,d+.61)
  }
  entry(0,34,7,0,true)
  entry(73,-11,7,PI/2)
  entry(-73,-21,7,-PI/2)
  entry(-12,-98,7,PI)
  for(const s of [-1,1]){
    const front=s===1
    wall(9*s,34,35*s,34,7,9.1,3,1)
    wall(35*s,34,53*s,32,7,9.11,3,2)
    wall(53*s,32,73*s,14,7,8.7,3,2)
    tower(35*s,34,7,3.16,12.7,0,false)
    tower(53*s,32,7,4.08,14.2,1,false,true,s*.34)
    tower(73*s,14,7,3.78,13.6,0,false,false,s*1.04)
  }
  wall(-73,14,-73,-14,7,8.9)
  wall(-73,-28,-73,-51,7,10)
  wall(-73,-51,-73,-76,7,10)
  wall(-73,-76,-54,-98,7,9.7)
  wall(-54,-98,-20,-98,7,9.7)
  tower(-73,-51,7,3.66,13.6,1)
  tower(-73,-76,7,4.1,14.4,0)
  tower(-54,-98,7,3.76,12.1,2)
  wall(73,14,73,-3.5,7,9.1)
  wall(73,-18,73,-49,7,10.6)
  wall(73,-49,73,-79,7,10.6)
  wall(73,-79,55,-98,7,11)
  wall(55,-98,29,-98,7,11)
  wall(29,-98,-5,-98,7,11)
  tower(73,-49,7,3.59,14.4,0)
  tower(73,-79,7,3.93,15.4,1)
  tower(55,-98,7,4.23,16.8,2)
  tower(29,-98,7,3.64,13.3,1)
  return {wall,tower,entry}
}

export function bridges(world) {
  for(const [x,z0,z1,w,top] of atlas.bridges){
    const span=z1-z0, n=Math.round(span/12)
    const a=span/n, size=x===0
    const level=z=>.055+.68*sin(z/span*PI)
    const batch=world.kit('span'+w,g=>{
      for(const s of [-1,1]){
        const edge=s<0?0:span
        const verts=[[-s*w/2,.055,edge],[s*w/2,.055,edge],[s*w/2,.055-.423*1.1,edge+1.1*s],[-s*w/2,.055-.423*1.1,edge+1.1*s]]
        verts.reverse()
        g.face(verts,M.setts,0xffffff,{uv:verts.map(([x,y,z])=>[x*.249,z*.249])})
      }
      const base=z=>level(z)-1.44
      for(let j=0;j<n;j++){
        const mid=(j+.5)*a
        const spring=base(mid)-3.54
        const floorSpan=a/(g.detail?10:5)
        const side=g.detail?16:8
        for(let k=0;k<side;k++){
          const za=j*a+a*k/side,zb=j*a+a*(k+1)/side
          const height=level(za),end=level(zb)
          const p=[[w/2,height,za],[-w/2,height,za],[-w/2,end,zb],[w/2,end,zb]]
          g.face(p,M.setts,0xffffff,{uv:p.map(([x,y,z])=>[x*.249,z*.249])})
        }
        for(const i of [-1,1]) {
          g.at(i*w/2,spring,mid,i*PI/2,()=>{
            const s=a*.41
            const b=3.64
            g.arch(0,0,0,s,b,.46,.76,M.lime,lime,g.detail?21:13,0,PI,.006)
            for(let k=0;k<side;k++) {
              const angle=k*PI/side, next=(k+1)*PI/side
              const x1=s*cos(angle),x2=s*cos(next)
              const p=[[x2,b*sin(next),.0],[x1,b*sin(angle),.0],[x1,level(mid-i*x1)-spring,.0],[x2,level(mid-i*x2)-spring,.0]]
              g.face(p,M.stone,old,{uv:p.map(([x,y])=>[x*.22,y*.22])})
              if(i===1){
                const v=p[0],u=p[1]
                g.face([v,u,[u[0],u[1],-w],[v[0],v[1],-w]],M.stone,old,{ao:.47})
              }
            }
            for(const k of [-1,1]){
              const u=k*(s+a*.5)*.5
              const h=level(mid-i*u)-spring+1.04
              g.block(u,h*.5-1,-.02,a*.5-s+.03,h,.39,M.stone,old)
            }
          })
          const z=j*a
          for(let k=0;k<5;k++) {
            const rest=z+k*a/5
            const y=level(rest+.1*a)
            g.block(i*(w*.5-.19),y+.34,rest+.1*a,.59,.79,a/5+.024,M.stone,old,{bottom:false})
            g.block(i*(w*.5-.19),y+.81,rest+.1*a,.76,.2,a/5-.009,M.cut,lime)
            g.block(i*(w*.5-.19),y-.24,rest+.1*a,.92,.42,a/5,M.lime,white)
          }
        }
      }
      for(let k=0;k<=n;k++) {
        const z=a*k,h=level(z)
        g.block(0,h*.5-6,z,w+1.33,h+10.8,a*.17+.22,M.ashlar,old,{bottom:false,foot:.45})
        for(const s of [-1,1]){
          g.drum(s*w/2,h*.5-5.16,z,1.67,10+h,M.ashlar,old,8,1.24)
          g.drum(s*w/2,h-.41,z,1.28,.29,M.lime,lime,8)
          const pole=size&&k>0&&(k%2===0||k===n)
          bridgePost(g,s*(w*.5-.18),h,z,pole,size)
          if(pole){
            standard(g,s*(w*.5-.131),h,z)
            banner(g,s*(w*.5-.851),h+7.9,z,1.51,3.98,s*k,M.flag)
          }
        }
      }
    },{lod:140,cut:true})
    world.put(batch,x,top,z0)
    for(const s of [-1,1])world.collision.rect(x+s*(w/2-.21),(z0+z1)/2,.74,span+.67,0,-14,top+16)
  }
}
