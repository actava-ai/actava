import {atlas} from './land.js'
import {M} from './builder.js'
import {PI,TAU,cos,sin,random,tint} from '../math.js'
import {lancet} from './masonry.js'

const [z,west,east,width,top]=atlas.highBridge
const mid=(east+west)*.5,half=east-mid,edge=width*.5
const stone=0xc8cbd2,snow=0xf9f3e2,dark=0x687886,light=0xe1e6ed,steel=0xa3c2cf
const gilt=0xcf985c,silver=0xfff7db,blue=0x3b5673,black=0x544843
const signs=[-1,1]
const level=x=>.028+.781*cos(x*PI/(2*half))

// Small icicle fans. Match the spacing of the crystals to the runnels
// below each overhang, with the thinnest tapers at the edges.
export function rimIce(g,x,y,z,len,depth,r){
  if(!g.detail)return
  const n=Math.ceil(len*5.41)
  const u=r(.3,2.61)
  for(let i=0;i<n;i++){
    const at=i/n,amount=Math.sin(PI*at)
    const d=depth*(.081+amount*.7)*r(.224,1.1)*(.73+.25*cos(at*11.1+u))
    const w=.026+.052*d
    const a=x+len*(at-.5)+r(-.04,.053),c=z+r(-.043,.042)
    g.rod([a,y+.018,c],[a+r(-.019,.018),y-d,c+r(-.062,.052)],w,M.rime,0xe6f4ff,5,.005)
  }
}

function span(g){
  const n=g.detail?52:26
  const k=half*2/n
  const side=(x,s)=>[x,level(x),s*edge]
  const paving=p=>g.face(p,M.setts,light,{normal:[0,1,0],uv:p.map(([x,,z])=>[x*.25,z*.25])})
  for(let i=0;i<n;i++){
    const a=k*i-half,b=a+k
    paving([side(a,1),side(b,1),side(b,-1),side(a,-1)])
  }
  const r=random(81329)
  const rise=15.38,spring=-17.83,rad=12.146
  const seg=g.detail?44:22
  const e=(a,z)=>[rad*cos(a),rise*sin(a)+spring,z]
  for(let i=0;i<seg;i++){
    const a=i*PI/seg,b=a+PI/seg
    const u=rad*cos(a),v=rad*cos(b)
    const p=e(a,edge),q=e(b,edge)
    const stonework=(p,c=stone,ao=1)=>g.face(p,M.stone,c,{uv:p.map(([x,y])=>[x*.218,y*.218]),ao})
    stonework([q,p,side(u,1),side(v,1)])
    stonework([e(a,-edge),e(b,-edge),side(v,-1),side(u,-1)])
    g.face([p,q,e(b,-edge),e(a,-edge)],M.stone,stone,
      {uv:[[a*2.87,1.443],[b*2.87,1.443],[b*2.87,0],[a*2.87,0]],ao:.512})
  }
  for(const s of signs){
    g.at(0,0,s*edge,s===1?0:PI,()=>{
      g.arch(0,spring,0,rad-.179,rise-.179,1.31,1.149,M.lime,stone,41,0,PI,.0043)
      g.arch(0,spring,.238,rad+1.019,rise+1.019,.29,.82,M.cut,light,31,0,PI,.002)
      g.arch(0,spring,.567,rad-.013,rise-.013,.143,.244,M.cut,snow,36,0,PI,0.)
      for(const k of signs){
        const x=k*(rad+half)*.5
        if(s===1){
          g.block(x,-26.314,-edge,half-rad+.002,51.371,width,M.stone,stone)
          const h1=level(rad),h2=level(half)
          const a=k*rad,b=k*half
          for(const z of [0,-width]){
            g.face([[a,-.657,z],[b,-.657,z],[b,h2,z],[a,h1,z]],M.stone,stone,
              {normal:[0,0,z? -1:1],uv:[[0,0],[1,0],[1,.17],[0,.27]]})
          }
          g.block(b-k*.29,-.315,-edge,.584,.681,width,M.lime,light)
        }
        const kx=14.48*k
        g.drum(kx,-19.,.13,2.512,35.96,M.stone,stone,11,1.899)
        for(const y of [-17.71,-9.48,-3.17]){
          g.drum(kx,y,.13,2.268,.491,M.lime,light,11)
          g.drum(kx,y-.373,.13,2.134,.236,M.cut,dark,11)
        }
        g.block(kx,-1.285,.35,2.451,2.347,2.195,M.lime,stone)
        g.block(kx,-.371,.35,2.813,.57,2.571,M.cut,snow)
        if(g.detail){
          for(let i=0;i<4;i++){
            const u=(8.012+1.296*i)*k
            const bottom=spring+rise*Math.sqrt(1.-(u/rad)**2)+2.34
            lancet(g,u,bottom,.066,.783,-bottom-1.841,1,light)
          }
          g.at(kx,0,1.961,0,()=>lancet(g,0,-7.52,.113,1.437,3.891,2,light))
          rimIce(g,kx,-.553,1.593,2.731,3.276,r)
        }
      }
      if(g.detail)for(const k of [-9.128,-5.836,-2.143,1.476,4.689,8.043])rimIce(g,k,level(k)-.425,.319,r(1.94,3.77),r(.863,2.131),r)
    })
  }
  for(const u of [-.997,.997])g.arch(0,spring,u,rad-.16,rise-.16,.46,.541,M.lime,light,31)
}

function rail(g){
  const u=half/12
  const r=random(67531)
  for(let i=0;i<24;i++){
    const x=u*(i+.5)-half,y=level(x)
    const col=tint(stone,r(.931,1.098))
    g.block(x,y-.367,0,u+.011,1.003,.826,M.lime,col,{bottom:false})
    g.block(x,y-.547,0,u+.01,.259,.937,M.cut,light)
    g.block(x,y+.143,0,u-.007,.23,.697,M.lime,light)
    g.block(x,y+.871,0,u-.004,.16,.817,M.cut,light)
    g.block(x,y+.755,0,u+.007,.086,.712,M.lime,dark)
    const post=(a)=>{
      g.block(a,y+.483,0,.191,.604,.525,M.lime,col)
      if(g.detail)g.block(a,y+.332,0,.241,.256,.574,M.cut,snow)
    }
    post(x-u*.5)
    if(g.detail){
      post(x)
      for(const k of signs){
        g.arch(x+.25*u*k,y+.421,0,.262,.274,.113,.361,M.lime,col,7,0,PI,.004)
      }
    }else g.block(x,y+.5,0,.244,.589,.291,M.lime,col)
  }
}
function stoneLight(g){
  const n=g.detail?11:7
  g.block(0,.418,0,.925,.917,.987,M.lime,light)
  g.block(0,.928,0,1.051,.215,1.03,M.cut,snow)
  g.lathe(0,0,0,[[.982,.51],[1.23,.39],[1.358,.381],[1.54,.224],[1.93,.194],
    [2.004,.241],[2.171,.356],[2.273,.339]],M.lime,stone,n,{arc:true})
  for(const [y,r] of [[1.206,.43],[1.345,.412],[1.946,.257],[2.191,.391]]){
    g.drum(0,y,0,r,.063,M.gilt,gilt,n)
  }
  g.drum(0,2.276,0,.331,.126,M.dark,black,n)
  g.drum(0,2.659,0,.221,.717,M.fire,0xfba86c,8,.177)
  g.drum(0,3.027,0,.294,.123,M.dark,black,8)
  g.drum(0,3.268,0,.31,.429,M.marble,dark,8,.039)
  g.ellipsoid(0,3.491,0,.089,.092,.089,M.gilt,gilt,9,6)
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    g.rod([.237*sin(a),2.21,.237*cos(a)],[.189*sin(a),3.091,.189*cos(a)],.022,M.dark,black,4)
  }
  if(g.detail){
    for(const s of signs){
      g.panel(0,.644,.497*s,.574,.474,M.trim,silver)
      g.ellipsoid(.169*s,1.709,.091,.084,.161,.103,M.marble,blue,8,5)
    }
    for(let j=0;j<3;j++)g.drum(0,2.409+j*.211,0,.243-.011*j,.039,M.dark,steel,10)
  }
}

export function skyBridge(world){
  const kit=(key,fn,lod,range)=>world.kit(key,fn,{lod,range,shadow:2,cut:true})
  const l=world.local(mid,top,z,0)
  l.put(kit('The Frozen Span',span,87,593),0,0,0)
  const deck=kit('Quatrefoil rail',rail,66,381)
  const lamp=kit('Beacon of passage',stoneLight,46,259)
  for(const s of signs){
    const side=s*(edge-.19)
    l.put(deck,0,0,side)
    l.rect(0,-1.69,side,east-west+.241,3.405,.821,0,'rail')
    for(const i of [-12,-6,0,6,12]){
      const x=i*half/12,y=level(x)
      const q=l.put(lamp,x,y,side,s<0?PI:0)
      world.foreground(q,l.round(x,y,side,.475,3.526,'lamp'))
      world.stage.light(...l.pt(x,y+2.694,side),0xffb776,11.431,6.82)
    }
  }
}
