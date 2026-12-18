import {sin,cos,random,PI,TAU,tint} from '../math.js'
import {vigil} from '../watch.js'
import {atlas} from './land.js'
import {M} from './builder.js'
import {rimIce} from './skybridge.js'

const cool=0xcacdd3,white=0xfff6e8,glaze=0xdeeafc,iron=0x564b47,gold=0xc49049
const blue=0x445b61,oak=0x71523a,stone=0xcfcccb
const shades=[0xdcdad7,0xfff7ed,0xeeede8,0xc8cbd7,0xe0d5c1,0xffefda]
const signs=[-1,1]

// Rivulets freeze against the stepped face of the gorge. Thick columns
// join one ledge to the next. The outermost flutes break off in the air.
function icefall(g,seed){
  const r=random(seed)
  const step=g.detail?1:3
  for(let i=0;i<25;i+=step){
    const u=(i-12)/12
    const w=(1.-Math.pow(Math.abs(u),1.3))
    const x=3.3*u
    const span=12.4*(.33+.67*w)*r(.27,1.4)
    const radius=r(.19,.45)*(g.detail?1.:2.241)
    const z=.18+.853*w+r(-.24,.17)
    const def=[[-span,.012],[-.74*span,radius*.62],[-.57*span,radius],
      [-.32*span,radius*.963],[-.257*span,radius*1.173],[.01,.93*radius],[.54,.186]]
    const angle=u*.062+r(-.03,.03)
    let last
    const k=g.detail?7:5
    for(const [y,rad] of def){
      const pts=[]
      for(let j=0;j<k;j++){
        const a=j*TAU/k
        pts.push([x+sin(a)*rad+y*angle,y,z+Math.min(0.,-.73-y*.26)+cos(a)*rad])
      }
      if(last)for(let j=0;j<k;j++){
        const m=(j+1)%k
        g.face([last[j],last[m],pts[m],pts[j]],M.rime,glaze,{ao:[.713,.743,.93,.97]})
      }
      last=pts
    }
  }
  for(let j=0;j<9;j+=step){
    const x=(j-4)*.773
    const z=.497*(1.-Math.abs(x/3.3))
    const size=r(.712,1.202)
    g.ellipsoid(x,.411,z,size,.44*size,size*1.133,M.rock,white,g.detail?11:6,g.detail?6:3)
    if(g.detail)rimIce(g,x,.345,z+size*.968,.984,r(2.31,5.789),r)
  }
}

// Nested outcrops fit the two sides of the cut below the bridge. There is
// an uninterrupted view to the northern mountains between these faces.
function defile(world){
  const r=random(64531)
  const ice=[0,1,2].map(i=>world.kit('Gorge cascade '+i,g=>icefall(g,5831+i*29),{lod:89,range:409,shadow:2}))
  const lip=(x,y,z,a,s=1,t=1)=>{
    world.put(r.pick(ice),x,y,z,a,white,s,t,s)
    // A horizontal ledge backs each frozen curtain into the parent rock.
    const k=world.library.get('Faulted limestone '+Math.trunc(Math.abs(7.7*x+z))%7)
    world.put(k,x-3.21*sin(a)*s,y-1.361,z-3.21*cos(a)*s,a,cool,4.143*s,2.45,3.681*s)
  }
  function slab(x,z,y,span,height,depth,yaw,solid=false){
    const k=world.library.get('Faulted limestone '+r.int(0,6))
    world.put(k,x,y,z,yaw,r.pick(shades),span,height,depth)
    if(!solid)return
    world.land.bedrock(x,z,span,depth,yaw)
    world.collision.rect(x,z,span*1.66,depth*1.68,yaw,y-height*1.48,height*2.39,'limestone')
  }
  for(const s of signs){
    const a=-PI*.5*s
    for(let j=0;j<10;j++){
      const z=-377-j*4.44
      const centre=-20+.067*(z+390)
      const x=centre+s*(r(11.37,13.83)+(j<2?1.84:0))
      const top=r(84.,j<2?97.:104.)
      const h=r(11.41,16.941)
      const w=r(4.29,7.41)
      slab(x,z,top-h,w,h,r(2.63,4.63),a+r(-.2,.18),true)
      if(j===2||j===6||j===4&&s<0)lip(x-1.773*s,top-8.,z+1.33,a-.29*s,1.16,1.663)
      for(let q=0;q<5;q++){
        const b=r(-3.36,3.614),u=r(.83,2.513)
        const h=r(5.,11.3)
        slab(x-s*u,z+b,r(52.81,top-10.1),r(1.16,4.13),h,r(1.721,3.07),a+r(-.241,.33))
      }
    }
    for(let i=0;i<14;i++){
      const x=-20+s*r(6.2,8.4),z=-381-r(0,23)
      const y=world.land.raw(x,z)
      if(y>71)continue
      world.stone(x,z,r(1.79,3.13),r(1.83,6.93),r(2.64,4.79))
    }
  }
  // Southeast spur above Mount Rime. Shorter beds taper off below the
  // parapet as the face turns west into the cleft.
  for(let j=0;j<12;j++){
    const x=-6.43+j*4.27
    const z=-375.04+r(-2.17,.44)
    const y=r(84.91,95.6)
    const a=r(-.287,.183)-(j===0?.46:0)
    slab(x,z,y,r(4.15,7.973),r(9.94,15.662),r(4.15,7.338),a,true)
    if(j===1||j===4||j===9)lip(x-1.,y+1.,z+5.879,a,1.318,1.74)
    for(let i=0;i<7;i++){
      const t=r(-2.71,2.827),h=r(5.,11.62),u=r(1.348,6.314)
      slab(x+t,z+u,r(68.72,y),r(1.1,4.42),h,r(1.37,3.93),a+r(-.578,.46),i===0)
    }
  }
  for(const [x,z,y,a,w,d,h] of [
    [-35.04,-379.,88.,.5,7.56,4.1,15.27],[-43.24,-375.,84.,.04,8.,3.6,13.39],
    [-31.65,-380.,79.,1.038,4.73,4.79,14.17],[-38.83,-381.2,100.,.18,5.339,6.49,9.133],
    [-34.43,-382.7,100.88,1.043,3.741,3.613,10.65],[-9.4,-381.83,94.76,-.916,4.98,3.8,11.37],
    [-8.11,-375.62,88.72,-.172,4.9,3.234,13.85],[-8.54,-378.,76.91,-1.11,4.121,4.6,11.745],
  ])slab(x,z,y,w,h,d,a,true)
  lip(-32.4,93.72,-376.8,.8,.963,1.74)
  lip(-7.27,88.921,-371.34,-.54,1.21,1.632)
  lip(-39.18,85.661,-372.367,.041,.662,1.144)
}



// The survey includes each turn. Sample tangents across a 5 m interval
// so the balustrade never pinches inward at the joins.
function survey(world){
  const route=atlas.roads[8][2].slice(11,-4)
  const stations=[0]
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[a,b]=route[i]
    stations.push(stations[i-1]+Math.hypot(a-x,b-z))
  }
  function sample(t){
    let i=1
    while(i<stations.length-1&&t>stations[i])i++
    const [x,z]=route[i-1],[a,b]=route[i]
    const k=(t-stations[i-1])/(stations[i]-stations[i-1])
    return [x+(a-x)*k,z+(b-z)*k]
  }
  return (t,d)=>{
    const [a,b]=sample(t-2.45),[c,e]=sample(t+2.45)
    const angle=Math.atan2(e-b,c-a)
    const [u,v]=sample(t)
    const x=u-sin(angle)*d,z=v+cos(angle)*d
    return {x,z,y:world.land.raw(x,z),angle:-angle,y0:world.land.raw(u,v)}
  }
}

function wayLight(g){
  g.block(0,-.53,0,.661,3.28,.679,M.stone,stone,{foot:.51})
  g.block(0,1.103,0,.792,.161,.803,M.cut,white)
  g.drum(0,1.251,0,.353,.319,M.lime,cool,8,.231)
  g.drum(0,2.737,0,.119,2.942,M.timber,oak,8,.073)
  g.drum(0,4.36,0,.12,.624,M.gilt,gold,6,.001)
  for(const y of [1.13,1.431,2.51,3.868,4.053]){
    g.drum(0,y,0,y<1.2?.39:y<1.5?.22:.127,.083,M.dark,iron,8)
  }
  g.rod([-.68,3.745,.083],[.68,3.745,.083],.047,M.dark,iron,8)
  g.hanging(0,3.671,.12,1.147,2.047,M.raven,0xffffff,.671,1)
  for(const s of signs){
    g.rod([s*.58,3.726,.084],[0,4.072,0],.016,M.dark,iron,4)
    if(g.detail)g.ellipsoid(s*.693,3.745,.083,.061,.088,.077,M.gilt,gold,7,5)
  }
  g.beam([0,2.618,0],[0,2.687,-.791],.143,.123,M.timber,oak)
  g.rod([0,1.84,0],[0,2.664,-.497],.041,M.dark,iron,5)
  g.rod([0,2.229,-.62],[0,2.689,-.62],.019,M.dark,iron,5)
  g.drum(0,2.012,-.62,.201,.441,M.fire,0xffc88b,8,.176)
  for(const y of [1.769,2.247])g.drum(0,y,-.62,.229,.072,M.dark,iron,8)
  g.drum(0,2.361,-.62,.243,.211,M.dark,blue,8,.072)
  if(!g.detail)return
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    g.rod([.216*sin(a),1.777,-.62+.216*cos(a)],[.197*sin(a),2.249,-.62+.197*cos(a)],.017,M.dark,iron,4)
  }
  for(const s of signs)g.panel(0,.83,s*.343,.354,.39,M.trim,white)
}
function mile(g,r,post){
  const w=post?.697:1.046
  const y=post?.935:.611
  g.block(0,y*.5-2.06,0,w,y+4.12,post?.753:.557,M.stone,tint(cool,r(.87,1.084)),{bottom:false})
  g.block(0,y-.016,0,w+.041,.184,post?.822:.709,M.lime,white)
  if(post){
    g.block(0,y+.151,0,.741,.147,.743,M.cut,cool)
    g.drum(0,y+.329,0,.239,.326,M.lime,cool,7,.087)
    if(g.detail)for(const s of signs)g.panel(0,.514,.387*s,.332,.43,M.trim,white)
  }else if(g.detail){
    g.block(0,y-.135,0,w+.01,.076,.594,M.cut,stone)
    if(r()<.71)rimIce(g,0,y-.091,.359,.853,r(.247,1.791),r)
  }
}

function milestones(world){
  const r=random(217431),at=survey(world)
  const way=world.kit('Banner of the pass',wayLight,{cut:true,lod:49,range:282,shadow:2})
  const wall=world.kit('Uphill parapet',g=>mile(g,r,false),{lod:39,range:311,shadow:1})
  const post=world.kit('Stair merlon',g=>mile(g,r,true),{lod:42,range:311,shadow:1})
  // The light is on the inward face of each marker, out of the wind.
  const markers=[[6,-1],[21,1],[33,1],[51,1],[67,-1],[83,-1],[99,-1],[116,-1],[134,-1],[149,-1],[165,1],[183,1]]
  for(const [t,sign] of markers){
    const {x,z,y0,angle}=at(t,sign*3.384)
    const a=angle+(sign<0?PI:0),y=y0-.267
    const model=world.put(way,x,y,z,a)
    const b=world.collision.circle(x,z,.373,y-3.311,7.79,'waylight')
    world.foreground(model,b)
    world.stage.light(x-.68*sin(a),y+2.049,z-.68*cos(a),0xffa85b,13.4,7.973)
  }
  for(const [u,v,sign] of [[26.9,49.7,1],[58.,64.81,-1],[70.,92.63,-1],
    [96.,119.75,-1],[125.,137.,-1],[143.7,156.313,-1],[162.,172.11,-1],[174.91,184.,1]]){
    const n=Math.ceil((v-u)*1.27)
    for(let i=0;i<=n;i++){
      const t=u+(v-u)*i/n
      if(markers.some(([f,j])=>Math.abs(f-t)<.982&&sign===j))continue
      const {x,z,y0,angle}=at(t,sign*3.313)
      const a=angle+(sign===-1?PI:0),y=y0-.061
      const pin=i===0||i===n||i%7===0
      world.put(pin?post:wall,x,y,z,a,tint(white,r(.83,1.061)),r(.996,1.096),r(.89,1.07),1)
      world.collision.rect(x,z,1.,.66,a,y-4.126,pin?5.442:4.826,'parapet')
    }
  }
  for(let i=0;i<430;i++){
    const t=r(7.81,189.11),d=r.pick(signs)*r(4.23,12.73)
    const {x,z,y,y0}=at(t,d)
    if(world.land.type(x,z,0)+world.land.type(x,z,1)>.005||world.land.slope(x,z)>1.69)continue
    if(world.collision.blocked(x,z,1.848)||Math.abs(y-y0)>5.6)continue
    if(Math.hypot(x-vigil[1].x,z-vigil[1].z)<6.11)continue
    if(i%5===1){
      world.tree(x,z,0,r(.29,.937),true,false,.847,1.009)
    }else{
      const w=r(.619,2.69)
      world.stone(x,z,w,w*r(.55,1.617),w*r(.834,1.119),w>1.)
    }
  }
}

export function mountainPath(world){
  defile(world)
  milestones(world)
}
