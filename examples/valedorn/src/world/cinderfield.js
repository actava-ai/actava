import {Matrix4} from 'three'
import {PI,TAU,cos,sin,random,tint} from '../math.js'
import {M,sub,cross,unit} from './builder.js'
import {horn} from '../game/drake.js'
import {wheel} from './furnishings.js'

const bronze=0xd5a665,patina=0x648578,brass=0xffdc83,basalt=0x777574,flint=0x48494c,iron=0x73695d
const arc=u=>[-1.256+2.553*u,1.543-.328*sin(u*PI)+.198*u**5,0]
function trumpet(g,detail){
  // Sweep concentric, fluted shells along a shallow curve. Keep the mouth
  // open with a rolled lip and a dark interior, including at the far LOD.
  function radius(t){return .037+.131*t+.094*t*t+.251*t**8}
  function pt(t,a,r){
    const [x,y]=arc(t)
    const slope=Math.atan2(-.328*PI*cos(PI*t)+.99*t**4,2.553)
    const d=r*(1+.0057*cos(a*16)*t)
    return [x-sin(slope)*cos(a)*d,y+cos(slope)*cos(a)*d,sin(a)*d]
  }
  const N=detail?64:20
  function sweep(profile,col,mat=M.gilt){
    for(let i=0;i<N;i++)for(let j=0;j<profile.length-1;j++){
      const [u,r,l=1]=profile[j],[v,s,h=1]=profile[j+1]
      const a=i*TAU/N,b=(i+1)*TAU/N
      const p=pt(u,a,r),q=pt(u,b,r),y=pt(v,b,s),z=pt(v,a,s)
      const n=unit(cross(sub(q,p),sub(z,p)))
      g.face([p,q,y,z],mat,col,{normal:n,ao:[l,l,h,h],uv:[[i/N,u],[(i+1)/N,u],[(i+1)/N,v],[i/N,v]]})
    }
  }
  const L=detail?32:14
  const shell=Array.from({length:L+1},(_,i)=>[i/L,radius(i/L)])
  sweep(shell,bronze)
  sweep(shell.slice().reverse().map(([u,r])=>[u,r-.026,.069+.867*u**7]),0x7a4631,M.iron)
  sweep([[.984,.485],[.994,.525],[1.,.53],[1.014,.528],[1.019,.502],[1.011,.478],[.992,.461]],brass)
  for(const t of [.004,.047,.157,.242,.476,.721,.843,.969]){
    const d=t<.2?.011:.017,r=radius(t)
    sweep([[t-d,radius(t-d)],[t-d*.81,r+.016],[t+d*.74,r+.023],[t+d,radius(t+d)]],t>.8?brass:bronze)
    if(detail)sweep([[t-.004,r+.021],[t+.004,r+.025]],patina,M.enamel)
  }
  if(detail){
    for(let i=0;i<16;i++){
      const a=TAU*i/16
      const p=pt(.844,a-.09,radius(.844)+.016),q=pt(.956,a,radius(.956)+.017),s=pt(.844,a+.09,radius(.844)+.016)
      g.rod(p,q,.0113,M.gilt,brass,5);g.rod(q,s,.0113,M.gilt,brass,5)
      g.ellipsoid(...pt(.918,a,radius(.918)+.016),.022,.021,.021,M.enamel,patina,7,4)
    }
    const grip=Array.from({length:26},(_,i)=>[.254+.008*i,radius(.254+.008*i)+.013])
    sweep(grip,0x603122,M.leather)
    for(let i=0;i<13;i++){
      const t=.254+.016*i,r=radius(t)
      sweep([[t,r+.014],[t+.004,r+.023],[t+.008,r+.016]],0x8e6147,M.leather)
    }
  }
  for(const t of [.206,.713]){
    const [x,y]=arc(t)
    g.drum(x,.901,0,.069,.411,M.iron,iron,9)
    for(const k of [-1,1]){
      const rest=[x,y-radius(t)*.799,k*(radius(t)+.042)]
      g.rod([x,.893,0],rest,.034,M.iron,iron,8)
      g.rod(rest,[x,y,k*(radius(t)+.044)],.032,M.iron,iron,8)
      g.ellipsoid(x,y,k*(radius(t)+.042),.051,.057,.048,M.gilt,brass,8,5)
    }
  }
  g.block(0,.032,0,2.191,.302,.968,M.limestone,basalt)
  g.block(0,.432,0,1.798,.541,.684,M.stone,flint,{foot:.57})
  g.block(0,.756,0,2.066,.154,.826,M.limestone,basalt)
  for(const s of [-1,1]){
    g.block(0,.664,.354*s,1.81,.057,.037,M.gilt,bronze)
    g.block(0,.213,.354*s,1.81,.057,.037,M.gilt,bronze)
    for(let i=-3;i<=3;i++){
      const a=[i*.22,.573,.354*s],b=[i*.22+.11,.391,.354*s],c=[i*.22,.296,.354*s],d=[i*.22-.11,.391,.354*s]
      for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])g.rod(p,q,.016,M.gilt,bronze,5)
    }
  }
}

function elderStone(g,detail){
  const stone=0x96948c
  const n=detail?9:6
  const profile=[[-1,.674,.36],[.12,.697,.724],[.263,.571],[2.364,.516],[2.984,.383],[3.283,.139]]
  g.lathe(0,0,0,profile,M.limestone,stone,n,{smooth:false})
  for(const h of [.446,2.45])g.drum(0,h,0,h>1?.541:.63,.146,M.lime,basalt,n,h>1?.507:.604,{smooth:false})
  for(let i=0;i<4;i++)g.at(0,0,0,PI*i*.5,()=>{
    const mark=(a,b,c,d)=>g.rod([a,b,.538],[c,d,.534],.037,M.gilt,bronze,5)
    mark(0,1.943,0,.68)
    for(const s of [-1,1]){
      mark(0,1.512,s*.18,1.736)
      mark(0,1.146,s*.142,1.294)
      mark(s*.18,1.736,s*.18,1.97)
      mark(s*.18,1.736,s*.328,1.843)
    }
    g.ellipsoid(0,2.082,.549,.064,.121,.065,M.enamel,0xe78951,7,4)
    if(detail){
      for(let k=0;k<8;k++){
        const gap=.148
        g.rod([.303,1.093+gap*k,.396],[.365,1.14+gap*k,.398],.024,M.iron,iron,5)
      }
    }
  })
}
function wreck(g,detail){
  const r=random(1572),ash=0x382e2b
  // A broken axle, blackened planks and splintered yoke.
  g.nested(new Matrix4().makeRotationZ(-.319),()=>{
    for(let i=0;i<6;i++){
      const x=-.735+i*.294
      g.beam([x,.58,-1.296],[x,.573,r(.62,1.381)],.109,.276,M.timber,tint(ash,r(.69,1.62)))
    }
    g.rod([-1.031,.453,.327],[.84,.453,.327],.119,M.timber,ash,8)
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const z=i*.479-1.094
        g.beam([.815*s,.614,z],[.851*s,r(.811,1.589),z+.071],.091,.101,M.timber,ash)
      }
      g.beam([.514*s,.6,-.497],[.429*s,.15,r(-3.287,-2.42)],.146,.127,M.timber,ash)
      g.block(.844*s,.823,-.25,.088,.217,1.819,M.timber,ash)
    }
    g.at(-1.017,.45,.327,PI*.5,()=>wheel(g,0,0,0,.673,ash))
  })
  if(detail){
    for(let i=0;i<23;i++){
      const x=r(-1.7,1.7),z=r(-2.73,1.618)
      g.rod([x,.127,z],[x+r(-.683,.674),r(.1,.433),z+r(.075,1.196)],r(.044,.101),M.timber,tint(ash,r(.696,1.4)),5,.011)
    }
  }
}

export function cinderfield(w){
  const stand=w.kit('Ward horn',trumpet,{range:186,lod:34})
  const centre=w.local(horn.x,w.land.floor(horn.x,horn.z),horn.z,-.317)
  const bugle=centre.put(stand,0,0,0)
  w.foreground(bugle,centre.rect(0,-.132,0,2.516,1.483,.889,0,'antique'),w.land.floor(horn.x,horn.z)+1.746)
  const pillar=w.kit('Cinderfield stones',elderStone,{lod:39,range:227})
  const r=random(9761)
  for(const [x,z,h] of [[24.2,-128.8,1.04],[41.2,-128.37,1.339],[50.27,-135.82,.544],[53.16,-149.41,.862],
    [43.6,-159.31,1.556],[38.42,-161.4,.579],[31.61,-161.847,.967],[24.446,-158.81,1.164],[15.77,-147.93,.716],[16.2,-137.4,1.157]]){
    const a=Math.atan2(34-x,-143-z)
    const y=w.land.floor(x,z)
    const radius=r(.989,1.313)
    const rock=w.put(pillar,x,y,z,a,tint(0xffede2,r(.791,1.036)),radius,h,radius)
    w.foreground(rock,w.collision.circle(x,z,.66*radius,y-1,1+3.189*h,'antique'))
  }
  for(const sign of [-1,1]){
    const [x,,z]=centre.pt(sign*2.854,0,-.546)
    w.furnish.put('brazier',x,z,sign*1.22,1.27)
  }
  const wreckage=w.kit('Scorched wagon',wreck,{lod:33,range:129})
  const spot=w.local(47.11,w.land.floor(47.11,-131.6),-131.6,-.976)
  spot.put(wreckage,0,0,0,0,0xcbb5a8)
  spot.rect(0,-.232,-.027,2.05,1.607,2.576,0,'cart')
  spot.rect(0,-.304,-1.914,1.144,1.214,2.15,0,'cart')
  for(const side of [-1,1]){
    const p=spot.pt(side*.49,.717,-.36)
    w.fires.push({p,size:side>0?.526:.383})
  }
  w.furnish.light(spot.pt(0,1.173,-.31),14.57,6.44)
}
