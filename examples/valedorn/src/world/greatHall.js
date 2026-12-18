import {PI,TAU,cos,sin,random,tint} from '../math.js'
import {parvis} from './parvis.js'
import {audience} from './regalia.js'
import {court as c} from '../court.js'
import {M} from './builder.js'
import {gable,portal} from './citadel.js'
import {banner,pennant,crenels,lancet} from './masonry.js'
import {windowTrace,roseTrace,walls,windowWall,glazing,openHatch} from './archways.js'

const ivory=0xfdf4e0,cream=0xf3e6cc,ochre=0xd1b991,slate=0x67798c,gold=0xf8cb68
const ash=0xe2d3bf,brass=0xcb9844
const h=c.eaves,w=c.w,d=c.d,pitch=12.6,sleeve=c.thickness
const edge=(w-sleeve)*.5,end=(d-sleeve)*.5
const bay=d/c.bays
const line=5.22

function palace(g){
  gable(g,w,0,h,d,pitch,slate,M.lime,cream,.7)
  g.block(0,h-.37,0,w+.93,.633,d+.93,M.lime,cream)
  for(const sign of [1,-1]){
    g.at(0,0,end*sign,sign===1?0:PI,()=>{
      walls(g,sign<0)
      roseTrace(g,false)
      if(sign<0)openHatch(g)
      else g.at(0,0,sleeve*.5+.044,0,()=>portal(g,4.19,6.3,.06,true))
      g.at(0,0,0,PI,()=>{
        roseTrace(g,true)
        if(sign<0)openHatch(g)
      })
      for(const k of [-1,1]){
        const x=k*(w*.5-.55)
        g.block(x,h*.5,.55,1.03,h,1.72,M.lime,cream)
        g.block(x,h-.361,.81,1.56,.54,1.72,M.cut,ivory)
        g.block(x*.682,1.02,.66,w*.28,.512,.49,M.lime,ochre)
        g.block(x*.682,1.284,.67,w*.284,.116,.666,M.cut,cream)
        banner(g,w*.316*k,h*.573,1.237,1.64,h*.356,k)
        if(g.detail)lancet(g,k*w*.319,h*.659,.512,1.176,4.1,2)
        g.beam([k*(w*.5+.15),h,.81],[0,h+pitch+.37,.81],.57,.92,M.cut,ivory)
      }
      lancet(g,0,h+1.26,.516,2.1,pitch*.45,2)
      if(g.detail){
        for(let i=-4;i<=4;i++)g.block(i*w*.09,h-.977,.851,.3,.93,.64,M.lime,ivory)
        for(const k of [-1,1])lancet(g,k*2.02,h+1.06,.517,.93,pitch*.32,1)
      }
      pennant(g,0,h+pitch,.71,4.56,3.91)
    })
    g.at(sign*edge,0,0,sign*PI/2,()=>{
      windowWall(g)
      windowTrace(g,false)
      g.at(0,0,0,PI,()=>windowTrace(g,true))
      for(let i=0;i<5;i++){
        const x=bay*(i-2),a=x-bay*.5
        g.block(a,h*.5-.341,.72,.792,h-.43,1.054,M.lime,ash)
        g.block(a,2.19,.72,1.021,4.42,1.423,M.stone,cream)
        g.block(a,4.29,.79,1.188,.361,1.51,M.lime,ivory)
        crenels(g,x,h,1.,bay,.567,2)
        if(g.detail)lancet(g,x,h-5.794,.532,1.32,3.09,1)
      }
      for(const y of [1.173,16.25,h-1.22])g.block(0,y,.569,d,.442,.673,M.lime,ivory)
    })
  }
}

function pillar(g){
  const n=g.detail?16:8
  for(const [y,w,h,m] of [[.117,1.631,.219,M.marble],[.286,1.474,.194,M.ivory],[.427,1.296,.179,M.marble]]){
    g.block(0,y,0,w,h,w,m,cream,{scale:2.61})
  }
  g.lathe(0,.44,0,[[0,.638],[.21,.617],[.32,.546],[.38,.471],[.542,.436],
    [.714,.394],[6.771,.347],[7.06,.368],[7.233,.428],[7.31,.51],[7.63,.597],[7.78,.638]],
    M.ivory,ivory,n,{scale:3.81})
  for(const y of [.801,1.003,7.905,8.184])g.drum(0,y,0,y>8?.678:.551,.093,M.gilt,brass,n)
  g.block(0,8.306,0,1.448,.183,1.448,M.lime,ivory)
  g.block(0,8.493,0,1.619,.198,1.619,M.ivory,cream)
  for(let k=0;k<8;k++){
    const a=k*PI/4
    const x=cos(a)*.435,z=sin(a)*.435
    g.drum(x,4.43,z,.109,6.738,k%2?M.marble:M.ivory,ivory,g.detail?9:5,.091)
    if(!g.detail)continue
    for(const y of [1.135,1.287,7.434]){
      g.drum(x,y,z,.154,.122,M.gilt,gold,9)
    }
    g.at(x,7.561,z,PI/2-a,()=>{
      g.lathe(0,0,0,[[0,.139],[.129,.121],[.254,.152],[.423,.215],[.647,.241]],M.ivory,ivory,8)
      for(const i of [-1,1]){
        g.rod([0,.071,.116],[.114*i,.308,.175],.043,M.gilt,gold,7,.019)
        g.arch(i*.097,.417,.177,.062,.11,.029,.053,M.gilt,gold,11,0,TAU,0)
      }
    })
  }
}

function canopy(g){
  // Diagonal ribs and tiercerons support the blue webs of each bay.
  // A pointed two-centred section meets at the boss on the ridge.
  const n=g.detail?16:8,h0=8.563
  const shape=t=>Math.sqrt(Math.max(0,(1.56**2-(Math.abs(t)+.56)**2)/(1.56**2-.56**2)))
  function shell(x,span,rise,central){
    const z=bay*.5
    const point=(a,b)=>[x+span*a,h0+rise*Math.max(shape(a),shape(b)),z*b]
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const a=i*2/n-1,b=j*2/n-1,u=a+2/n,v=b+2/n
      const four=[[a,b],[u,b],[u,v],[a,v]]
      if(a*b<0)four.push(four.shift())
      g.face(four.map(([x,y])=>point(x,y)),M.plaster,central?0x374965:0x998368,
        {uv:four.map(([a,b])=>[(a+1)*1.4,(b+1)*.74])})
    }
    for(const s of [-1,1])for(const t of [-1,1]){
      for(let i=0;i<n;i++){
        const rib=u=>point(cos(u)*s,cos(u)*t)
        const a=rib(i*PI/(2*n)),b=rib((i+1)*PI/(2*n))
        g.rod(a,b,.158,M.lime,cream,7)
        if(g.detail){
          g.rod([a[0],a[1]-.151,a[2]],[b[0],b[1]-.151,b[2]],.046,M.gilt,brass,6)
        }
      }
    }
    for(const s of [-1,1]){
      for(let i=0;i<n;i++){
        const arc=t=>point(s*cos(t),-1)
        g.rod(arc(i*PI/(2*n)),arc((i+1)*PI/(2*n)),.221,M.lime,ivory,8)
      }
    }
    g.drum(x,h0+rise-.321,0,.289,.681,M.gilt,brass,10,.484)
    g.ellipsoid(x,h0+rise-.752,0,.197,.247,.197,M.gilt,gold,9,5)
  }
  shell(0,line,10.571,true)
  for(const s of [-1,1])shell(s*(line+1.571),1.571,7.431,false)
  if(!g.detail)return
  for(const s of [-1,1]){
    g.at(s*line,0,0,PI/2,()=>{
      for(let j=0;j<13;j++){
        const a=j*PI/13,b=(j+1)*PI/13
        g.beam([bay*.5*cos(a),h0+7.4*sin(a),0],[bay*.5*cos(b),h0+7.4*sin(b),0],.396,.422,M.lime,ivory)
      }
    })
    g.block(s*8.166,8.413,-bay*.5,.648,16.85,.59,M.lime,cream)
  }
}

function pavement(g){
  const rng=random(6172)
  const span=1.064,breadth=1.064
  // Book-matched stones are laid on a common level. They share the
  // reflection plane, down to the inlaid gold key around the runner.
  const ink=0xd5ccc0
  g.block(0,.002,0,16.77,.056,21.114,M.marble,ink,{scale:3.731})
  const y=c.polish
  for(let j=-10;j<10;j++)for(let i=-8;i<8;i++){
    const mid=(i+.5)*span,z=(j+.5)*breadth
    const dark=(i+j+20)%2===0
    const v=(g.detail?.007:.001)
    const x0=mid-.5*span+v,x1=mid+.5*span-v,z0=z-.5*breadth+v,z1=z+.5*breadth-v
    const u=rng(.0,.56),t=rng(.0,.62),a=rng.chance(.56)?.441:-.39
    g.face([[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]],dark?M.marble:M.ivory,
        tint(dark?0xe0e6ec:0xefe7de,rng(.907,1.061)),{uv:[[u,t],[u+a,t],[u+a,t+.418],[u,t+.418]]})
    if(g.detail){
      const x=x0-.007,k=z0-.007
      const scale=.142
      g.face([[x-scale,y+.0021,k],[x,y+.0021,k+scale],[x+scale,y+.0021,k],[x,y+.0021,k-scale]],M.gilt,brass)
    }
  }
}

export function greatHall(world,library){
  const l=world.local(c.x,c.y,c.z,0)
  const put=(name,build,opts={})=>l.put(world.kit(name,build,opts),0,0,0)
  put('Hall of the Hart',palace,{cut:true,lod:137})
  put('Leaded panels',glazing,{lod:144,shadow:-1})
  put('Book-matched floor',pavement,{range:66,lod:36})
  const post=world.kit('Fluted pier',pillar,{range:74,lod:25})
  const cross=world.kit('Azure vault',canopy,{range:83,lod:37})
  for(let i=-2;i<=2;i++){
    const z=i*bay
    l.put(cross,0,0,z)
    if(i===2)continue
    for(const s of [-1,1]){
      l.put(post,s*line,0,z+bay*.5)
      l.rect(s*line,0,z+bay*.5,1.487,10.44,1.487)
    }
  }
  l.rect(0,17.52,0,w,16.22,d)
  for(const side of [-1,1]){
    l.rect(side*edge,-.72,0,sleeve+.472,h+1,d)
    l.rect(side*(w+c.portal)*.25,-.72,-end,(w-c.portal)*.5+.239,h+1,sleeve+.47)
  }
  l.arch(0,c.doorSpring,-end,c.portal,c.portal*.5,h,sleeve+1.18)
  l.rect(0,-.72,end,w,h+1,sleeve+.577)
  const statuary=audience(world,l,library)
  parvis(world,statuary)
}
