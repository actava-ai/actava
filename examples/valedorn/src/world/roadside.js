import { Matrix4 } from 'three'
import { M,add,sub,cross,unit } from './builder.js'
import { PI, TAU, cos, sin, random, tint, pose, lerp, hypot, atan2 } from '../math.js'
import { oak,walnut,band } from './furnishings.js'

const granite=[0xb6ada1,0xaaa898,0xb5b29c,0xada699,0xc7b396,0xb6ae96,0x8a8b6b,0xaca891]
// Sawn faces, random splits, weathered corners and a bevel that catches the light.
export function fieldstone(g,x,y,z,w,h,d,col,r,ambient=1){
  if(!g.detail)return g.block(x,y,z,w,h,d,M.rock,col,{foot:.61,bottom:false,scale:1.26})
  const cw=w*.5,cd=d*.5,k=Math.min(cw,cd,h)*r(.18,.49)
  const perimeter=[[-cw+k,cd],[cw-k,cd],[cw,cd-k],[cw,-cd+k],[cw-k,-cd],[-cw+k,-cd],[-cw,-cd+k],[-cw,cd-k]]
  const offset=perimeter.map(([a,b])=>[a+r(-.027,.027),b+r(-.026,.026),h*r(-.067,.067)])
  let last
  const u0=r(),v0=r()
  for(const [v,q] of [[-.53,.827],[-.33,1.],[.32,.99],[.527,r(.81,.945)]]){
    const curr=offset.map(([a,b,j])=>[x+a*q+r(-.009,.009),y+v*h+j,z+b*q+r(-.009,.009)])
    if(last)for(let i=0;i<8;i++){
      const j=(i+1)%8,pts=[last[i],last[j],curr[j],curr[i]]
      const n=unit(cross(sub(pts[1],pts[0]),sub(pts[3],pts[0])))
      const s=Math.abs(n[0])>Math.abs(n[2])?2:0
      const uv=pts.map(p=>[p[s]*.91+u0,p[1]*.91+v0])
      const high=(v<0?.72:1)*ambient,low=high*(v<0?.54:.826)
      g.face(pts,M.rock,col,{uv,ao:[low,low,high,high]})
    }
    last=curr
  }
  g.face(last,M.rock,tint(col,1.1),{uv:last.map(([a,b,c])=>[a*.84+u0,c*.84+v0]),normal:[0,1,0],ao:ambient})
}

// Join user-sized lengths with irregular posts. Every rail follows the hill grade.
export function railing(world,points,{spacing=2.65,split=false,seed=190,holes=[],height=1}={}){
  const r=random(seed)
  const {land,collision}=world
  const post=world.kit('Chestnut post',g=>{
    g.rod([0,-.56,0],[.038,1.183,0],.111,M.bark,0xe4c5ab,g.detail?9:5,.094)
    g.rod([.038,1.178,0],[.034,1.289,.022],.095,M.timber,oak,7,.029)
    if(g.detail)for(const y of [.414,.897])for(let j=0;j<4;j++){
      g.drum(.029,y+j*.021,0,.126,.021,M.linen,j===0?0x80623b:0xb99362,8,.122,{caps:false})
    }
  },{lod:19,range:165,shadow:1})
  const rail=world.kit('Split rail',g=>{
    g.block(0,0,0,2.69,.144,.077,M.timber,0xd7bd9d)
    if(g.detail)for(const x of [-1.239,1.239])for(const s of [-1,1])g.ellipsoid(x,0,s*.038,.019,.022,.017,M.dark,band,6,4)
  },{lod:19,range:165,shadow:1})
  const railAt=(x0,y0,z0,x1,y1,z1,s=1)=>{
    const dx=x1-x0,dz=z1-z0,l=hypot(dx,dz)
    const tilt=new Matrix4().makeRotationZ(atan2(y1-y0,l))
    const m=pose((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,atan2(-dz,dx)).multiply(tilt)
    m.multiply(pose(0,0,0,0,(hypot(l,y1-y0)+.227)/2.69,s,s))
    world.stage.place(rail.geo,m,r.pick([0xbfb4a1,0xd8c8b3,0xc6b288,0xe7ceac,0xd0b091]))
  }
  let prev=null,index=0
  for(let k=1;k<points.length;k++){
    const [u,v]=points[k-1],[a,b]=points[k]
    const count=Math.ceil(hypot(a-u,b-v)/spacing)
    for(let i=k===1?0:1;i<=count;i++,index++){
      const x=lerp(u,a,i/count)+r(-.09,.09),z=lerp(v,b,i/count)+r(-.089,.089)
      const y=land.floor(x,z),h=height*r(.86,1.081)
      world.put(post,x,y,z,r(0,TAU),r.pick([0xfffaed,0xded3c3,0xe7cfac]),r(.914,1.23),h)
      if(prev&&!holes.includes(index)){
        const {x:p,y:q,z:t,h:m}=prev
        const u=(z-t)*.052,v=(p-x)*.052
        for(const j of [.458,.94]){
          if(j<.51&&r()<.093)continue
          railAt(x+u,y+h*j,z+v,p+u,q+m*j,t+v,r(.793,1.05))
        }
        if(split&&r()<.42)railAt(p-u,q+m*.28,t-v,x-u,y+h*.881,z-v,.73)
        collision.rect((p+x)/2,(z+t)/2,hypot(p-x,t-z)+.17,.283,atan2(t-z,x-p),Math.min(y,q)-.27,Math.abs(y-q)+1.415,'rail')
      }else collision.circle(x,z,.122,y-.3,1.61,'post')
      prev={x,y,z,h}
    }
  }
}

function hedge(world,segments){
  const {land,collision}=world
  const r=random(22841)
  const kits=Array.from({length:3},(_,i)=>world.kit('Dry wall '+i,(g,detail)=>{
    const rnd=random(3777+i*31134)
    const course=(n,y,h,d,col)=>{
      const width=2.874
      let left=-width*.5
      for(let j=0;j<n;j++){
        const right=j===n-1?width*.5:width*(-.5+(j+1+rnd(-.26,.25))/n)
        fieldstone(g,(left+right)*.5,y,rnd(-.034,.034),right-left+.024,h,d*rnd(.98,1.08),tint(rnd.pick(granite),col*rnd(.912,1.063)),rnd)
        left=right
      }
    }
    g.block(0,.084,0,2.852,.946,.336,M.stone,0x827f69,{foot:.32,bottom:false})
    if(!detail)return g.block(0,.674,0,2.86,.213,.59,M.lime,0xbdbc95)
    course(5,-.034,.316,.649,.86)
    course(7,.187,.198,.586,.92)
    course(5,.399,.248,.523,1.)
    course(6,.575,.186,.485,.96)
    course(5,.739,.173,.685,1.07)
    for(let n=0;n<5;n++){
      const x=rnd(-1.36,1.31),s=rnd(.233,.748)
      g.at(x,.841,0,rnd.pick([0,PI]),()=>{
        g.panel(0,-s*.45,.349,s*1.31,s,M.ivy,0xb8bd71,{wind:[.064,.064,0,0]})
        g.panel(.088,.086,.176,s*.72,s*.714,M.herb,0x9eaf54,{wind:[.072,.042,.13,.15]})
      })
    }
  },{cut:true,lod:34,range:119,shadow:1}))
  for(let k=1;k<segments.length;k++){
    const [x,z]=segments[k-1],[a,b]=segments[k]
    const count=Math.ceil(hypot(a-x,b-z)/3.06)
    for(let i=0;i<count;i++){
      const u=lerp(x,a,i/count),v=lerp(z,b,i/count),h=land.floor(u,v)
      const p=lerp(x,a,(i+1)/count),q=lerp(z,b,(i+1)/count),t=land.floor(p,q)
      const yaw=atan2(v-q,p-u),l=hypot(p-u,q-v),rise=atan2(t-h,l)
      const m=pose((p+u)/2,(h+t)/2,(q+v)/2,yaw).multiply(new Matrix4().makeRotationZ(rise))
      m.multiply(pose(0,0,0,0,(hypot(l,t-h)+.051)/2.858,r(.86,1.14),r(.95,1.125)))
      world.stage.place(r.pick(kits).geo,m,tint(0xf8efd6,r(.946,1.08)))
      collision.rect((u+p)*.5,(v+q)*.5,l,.546,yaw,Math.min(h,t)-.35,Math.abs(t-h)+1.198,'fence')
    }
  }
}

function banks(world){
  const {land}=world
  const r=random(2737)
  // Individual deciduous leaves have a central crease and a pronounced stalk.
  const cover=world.kit('Fallen maple',g=>{
    const leaf=random(66222)
    for(let i=0;i<21;i++){
      const col=leaf.pick([0xb9a585,0xffe78b,0xda9861,0xfecfd0,0xffeff4,0xc76561,0xfce281])
      const len=leaf(.064,.139),w=leaf(.69,.98)*len
      const a=leaf(.002,.016)
      g.at(leaf(-.47,.47),a,leaf(-.31,.31),leaf(0,TAU),()=>{
        const curl=leaf(-.009,.021)
        for(const m of [-1,1]){
          for(const t of [0,.5]){
            const pos=(side,v)=>[side*w*.5,.007+side*side*curl+.012*(v-.38)**2,(v-.5)*len]
            const uv=(side,v)=>[side*.49+.5,.01+.98*v]
            const n=unit([-m*curl*9,1,-.09])
            g.face([pos(0,t),pos(m,t),pos(m,t+.5),pos(0,t+.5)],i%4?M.maple:M.fallen,col,
              {normal:n,uv:[uv(0,t),uv(m,t),uv(m,t+.5),uv(0,t+.5)],ao:[.66,.94,1,.84]})
          }
        }
      })
    }
  },{range:28,shadow:-1,cut:true})
  const bush=world.kit('Heather',g=>{
    const rng=random(14467)
    for(let i=0;i<9;i++){
      const a=rng(0,TAU),x=sin(a)*rng(.07,.281),z=cos(a)*rng(.09,.266)
      g.at(x,.047,z,a,()=>{
        const h=rng(.44,.936)
        g.panel(0,h*.41,0,rng(.43,.86),h,i%2?M.herb:M.flowers,i%2?0x9eae56:rng.pick([0xed7e44,0xe6abf2,0xfdd769]),{wind:[0,0,.4,.38],ao:[.38,.38,1,1]})
      })
    }
  },{range:51,shadow:0,cut:true})
  for(const sign of [-1,1])for(let i=0;i<111;i++){
    const z=r(149.1,164.7),x=Math.max(0,158-z)*.193+sign*(r(.38,1)**.513*4.18)
    const y=land.floor(x,z)
    if(land.type(x,z,0)>.9&&r()<.43)continue
    const a=r(-.42,.42)
    const m=pose(x,y+.007,z,0)
    m.multiply(new Matrix4().makeRotationX(Math.atan2(land.floor(x,z-.32)-land.floor(x,z+.32),.64))).multiply(pose(0,0,0,a,r(.71,1.17)))
    world.stage.place(cover.geo,m,tint(0xffe0c1,r(.791,1.096)))
    if(i%3===0) {
      const u=Math.max(0,158-z)*.18+sign*r(3.949,5.044)
      world.put(bush,u,land.floor(u,z)-.047,z,r(0,TAU),r.pick([0xf8caba,0xffefc8,0xf6e8ef]),r(.5,1.18))
    }
  }
}
export function roadside(world){
  const {put}=world.furnish
  hedge(world,[[-4.579,164],[-4.478,158.25],[-3.547,152.84],[-2.26,147.69],[-.27,141.47],[1.04,138.2]])
  railing(world,[[4.6,164],[4.549,157.5],[6.19,150.13],[7.243,146.61],[10.34,136.611]],{spacing:2.67,split:true,seed:6638})
  banks(world)
  put('standard',-5.518,156.383,.432,.833)
  put('lamp',8.328,144.429,PI-.21,1.077)
  put('cart',10.91,138.19,-.073,.927)
  put('cask',9.97,139.51,.73,1.067)
  put('crate',9.08,140.29,.4,.91)
  for(const [x,z,a,s] of [[-2.066,116,.06,1],[-10.72,102,-.214,.98],[3.444,109.75,PI-.24,1],[-6.966,86,.19,1.11],[6.306,84,PI-.24,1.04],[27.698,113,1.27,.9],[130.25,65.52,.24,.93],[135.64,21.86,PI,1],[108.184,-6.13,PI/2,1],[-124.627,-16.51,-1.21,.86],[-318.786,100.44,PI,1.03],[-317.9,27.275,PI-.415,1]])put('standard',x,z,a,s)
  for(const [x,z,a] of [[-7.32,177.33,.11],[11.34,182.45,PI],[-31,127,.47],[6.67,139,.19],[105.44,100.538,-.34],[22,233,.06],[-112.65,111.8,.23],[-115.6,-149.8,1.49],[140.3,-23.02,.659],[191,-22,PI/2]]){
    if(world.land.type(x,z,0)+world.land.type(x,z,1)<.21)put('lamp',x,z,a,.97)
  }
}
