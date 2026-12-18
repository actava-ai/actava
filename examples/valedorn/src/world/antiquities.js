import { Matrix4 } from 'three'
import { PI,TAU,cos,sin,hypot,lerp,random,tint,pose } from '../math.js'
import { M,unit,sub,cross } from './builder.js'
import { banner,turret,pennant,lancet } from './masonry.js'
import { pier,ruin,screen } from './priory.js'
import { fieldstone,railing } from './roadside.js'
import { portal } from './citadel.js'
import { coals,oak,walnut,band,gold } from './furnishings.js'
const pale=0xddd3bd, stone=0xc4b99e, ash=0x9f9a8a, moss=0x97955f, dark=0x776e62
function conduit(g,cracked){
  const h=8.881,n=g.detail?29:13
  const max=cracked?.46:PI
  for(let j=0;j<(cracked?2:1);j++){
    const a=j?PI-1.17:0,b=j?PI:max
    g.arch(0,-h,0,6.176,5.777,.939,3.004,M.stone,stone,n,a,b,0)
    for(const s of [-1,1])g.arch(0,-h,s*1.407,6.089,5.669,.481,.59,M.lime,pale,n,a,b,.006)
  }
  const summit=cracked?-4.827:7.583
  if(!cracked){
    g.block(0,-1.371,0,15.12,2.111,3.057,M.stone,stone,{foot:.649})
    for(const s of [-1,1])g.block(0,-.161,s*1.292,15.228,.852,.631,M.lime,pale)
    g.block(0,-1.917,0,15.224,.25,3.229,M.lime,ash)
  }
  const limit=cracked?4:18
  for(let j=0;j<limit;j++){
    const w=.842
    const x=(j+.5)*w-7.56
    const len=6.798*(1-Math.sqrt(Math.max(0,1-(x/7.078)**2)))
    g.block(x,-2.177-len*.5,0,w,len+.527,2.961,M.stone,stone,{bottom:false,foot:.58})
  }
  if(g.detail)for(let k=0;k<4;k++){
    const x=lerp(-7.372,summit,k*.271+.057),s=1-2*(k%2)
    g.at(x,-2.02,s*1.618,k%2?PI:0,()=>g.panel(0,0,.041,3.47,4.211,M.ivy,0x93a75b,{wind:[.17,.17,0,0]}))
  }
}
function aqueduct(world){
  const cols=world.kit('Flume footing',g=>{
    g.block(0,-21.781,0,2.883,26.33,3.828,M.stone,stone,{bottom:false,foot:.276})
    g.block(0,-8.821,0,3.408,.711,4.22,M.lime,pale)
    for(const i of [-1,1])g.at(0,0,0,i>0?0:PI,()=>{
      g.block(0,-23.203,2.034,1.482,27.95,.943,M.stone,ash,{bottom:false})
      g.block(0,-10.619,2.078,1.664,.26,1.059,M.lime,stone)
      g.block(0,-16.677,2.113,1.706,.45,1.293,M.lime,pale)
      if(g.detail){
        g.block(0,-9.371,2.05,2.128,.723,1.173,M.lime,stone)
        g.panel(.586,-12.354,2.596,1.884,5.112,M.ivy,0x9fb357,{wind:[.22,.22,0,0]})
      }
    })
  },{lod:78,cut:true})
  const full=world.kit('Aqueduct span',g=>conduit(g,false),{lod:104,cut:true})
  const gap=world.kit('Broken span',g=>conduit(g,true),{lod:104,cut:true})
  const loc=world.local(-285,25.88,-17.39,.1637)
  for(let i=0;i<12;i++){
    const x=i*15.12
    loc.put(cols,x,0,0)
    loc.rect(x,-38,0,3.089,30.289,4.792,0,'antique')
    if(i===11)continue
    loc.put(i===4||i===5||i===9?gap:full,x+7.56,0,0)
    if(i!==4&&i!==5&&i!==9)loc.rect(x+7.56,-3.29,0,15.12,3.61,3.116,0,'aqueduct')
  }
}
// A roofless ring tower with an accessible breach. The same radial stations
// define the damaged parapet, internal foundation and playable collision.
function wreck(g){
  const r=random(9877)
  const n=28
  for(let i=0;i<n;i++){
    const a=i*TAU/n,c=cos(a),s=sin(a)
    if(c>.91)continue
    const u=(i<9&&i>5)*2.55
    const h=5.18-3.812*c+1.71*sin(3*a)+r(-.81,.51)+u
    g.at(4.29*s,0,4.29*c,a,()=>{
      g.block(0,h*.5-.53,0,1.107,h+1.06,1.301,M.stone,stone,{foot:.478})
      g.block(0,.414,.097,1.177,1.391,1.616,M.stone,ash,{foot:.396})
      g.block(0,1.173,.136,1.14,.212,1.616,M.lime,stone)
      if(g.detail){
        fieldstone(g,.018,h+.141,.047,1.058,.355,1.371,i%3?ash:moss,r)
        if(r()<.47)fieldstone(g,r(-.27,.29),h+.477,-.06,.642,.339,1.173,stone,r)
        if(r()<.47)g.panel(0,h-1.184,.742,1.951,3.436,M.ivy,0x829c45,{wind:[.251,.253,0,0]})
        if(h>6&&i%4===2)lancet(g,0,3.11,.69,.623,2.246,0,stone)
      }
    })
  }
  g.beam([-3.582,6.431,-1.6],[2.756,.372,-1.55],.256,.239,M.timber,walnut)
  g.beam([-3.582,5.971,-1.233],[-.51,-.282,-2.33],.146,.211,M.timber,oak)
  if(g.detail)for(let k=0;k<34;k++){
    const a=r(.57,TAU-.53),q=r(4.867,6.07)
    g.at(sin(a)*q,.149,cos(a)*q,r(0,TAU),()=>fieldstone(g,0,0,0,r(.311,.907),r(.282,.69),r(.384,.773),r.pick([stone,ash,pale]),r))
  }
}
function sentinel(g){
  turret(g,0,0,0,4.11,17.575,0,0xc4bca8,false,false)
  g.drum(0,17.854,0,1.357,.553,M.lime,stone,12)
  g.nested(pose(0,18.091,0,0,2.14),()=>coals(g))
  g.at(0,0,4.417,0,()=>portal(g,1.81,3.112,.004,true))
  for(const sign of [-1,1])g.at(0,0,0,.904*sign,()=>{
    banner(g,0,14.977,4.216,1.918,5.641,1.7)
    if(g.detail)g.panel(.397,2.198,4.704,2.612,4.332,M.ivy,0xb1a357)
  })
  pennant(g,3.539,17.75,-1.043,5.672,4.323)
}
function stations(world){
  const {land,furnish:{put}}=world
  const watch=world.kit('Watchfire tower',sentinel,{cut:true,lod:85})
  const broken=world.kit('Drowned tower',wreck,{cut:true,lod:63})
  const wall=world.kit('Crumbling rampart',g=>ruin(g,7.59,1.46,4.813,3334),{cut:true,lod:47,range:371})
  const addWall=(x,z,a,s=1)=>{
    const l=world.local(x,land.floor(x,z),z,a)
    l.put(wall,0,0,0,0,0xffffff,s)
    l.rect(0,-2,0,7.783*s,6.181*s,1.52*s,0,'antique')
  }
  for(const [x,z,a,s] of [[7.19,-354.43,-.51,1.24],[-52.611,374.44,2.258,1.062]]){
    const y=land.floor(x,z)
    const loc=world.local(x,y,z,a)
    loc.round(0,-22,0,4.487*s,40.383*s,'antique')
    loc.put(watch,0,0,0,0,0xffffff,s)
    world.fires.push({p:loc.pt(0,21.73*s,0),size:2.993*s})
    world.smoke.push(loc.pt(0,23.087*s,0))
    world.stage.light(x,y+22.237*s,z,0xff8136,74,13)
    for(const i of [-1,1]){
      const [u,v,w]=loc.pt(i*3.178*s,0,4.163*s)
      put('brazier',u,w,.41,1.423)
    }
  }
  addWall(10.633,-345.272,1.219,1.158)
  addWall(-2.482,-357.784,-.363)
  addWall(-43.547,378.113,.362,1.279)
  addWall(-56.382,365.423,2.134)
  put('standard',-40.19,367.514,-.486)
  put('cask',-45.693,373.29,.737,1.17)
  put('crate',-46.927,372.551,-.61)
  put('lamp',-2.756,-351.086,1.317)
  for(const [x,z,a] of [[-203.891,-83.281,1.478],[-253.297,-31.19,-2.28],[305.24,144.13,-.921]]){
    const loc=world.local(x,land.floor(x,z),z,a)
    loc.put(broken,0,0,0)
    for(let i=2;i<=26;i++){
      const t=TAU*i/28
      loc.rect(sin(t)*4.29,-1,cos(t)*4.29,1.1,5.69-3.881*cos(t),1.41,t,'antique')
    }
    loc.rect(-.414,-1,-1.576,6.36,4.146,.32,0,'beam')
    loc.rect(-1.979,-1,-1.762,3.887,4.103,.256,.312,'beam')
  }
  addWall(-193.162,-86.942,.631,.962)
  addWall(-196.731,-78.463,-.526,.818)
  put('brazier',-199.71,-87.11,.615)
  put('crate',-199.699,-80.319,.116)
  const rear=world.kit('Cairn stained stone',screen,{cut:true,lod:83})
  const l=world.local(-126,land.floor(-126,197),197,.124)
  l.put(rear,0,0,0,0,0xe0d7c6,.85)
  l.rect(0,-2,0,11.714,14.14,1.395,0,'antique')
  addWall(-135.167,199.063,1.019,.901)
  addWall(-120.588,198.447,-1.539,.627)
}


function monolith(g,seed){
  const r=random(seed*567+78),n=10
  const rows=[[-1,1.18,.54],[.14,1.19,.57],[.69,1.03,.939],[2.919,1.009,.97],[4.747,.877,.92],[5.07,.724,1],[5.251,.538,1]]
  let before=null
  const profile=Array.from({length:n},(_,i)=>[r(.887,1.071)*sin(i*TAU/n),r(.86,1.)*cos(i*TAU/n)])
  for(const [y,s,ao] of rows){
    const now=profile.map(([a,b])=>[a*s+y*.065,y+r(-.104,.093),b*s*.676])
    if(before)for(let j=0;j<n;j++){
      const k=(j+1)%n
      const points=[before[j],before[k],now[k],now[j]]
      const normal=unit(cross(sub(before[k],before[j]),sub(now[j],before[j])))
      const uv=points.map(([x,y,z])=>[(x+z*.496)*.37+j*.17,y*.43])
      g.face(points,M.rock,j%4?ash:0xb3b28e,{uv,normal,ao})
    }
    before=now
  }
  g.face(before,M.rock,moss,{normal:[0,1,0],uv:before.map(([x,y,z])=>[x,z])})
  g.at(.18,3.221,.549,0,()=>{
    g.arch(0,0,0,.326,.334,.061,.179,M.dark,dark,15,0,TAU,0)
    g.arch(0,0,.087,.328,.338,.038,.024,M.gilt,0x958b53,15,0,TAU,0)
    for(let j=0;j<5;j++){
      const a=j*TAU/5+seed
      g.beam([.051*cos(a),.05*sin(a),.076],[.546*cos(a),.638*sin(a),.037],.037,.069,M.gilt,0xab9163,{up:[0,0,1]})
    }
    if(g.detail){
      g.panel(.051,-1.569,.059,1.721,3.13,M.ivy,0xa4ae51,{wind:[.043,.015,0,0]})
      for(let j=0;j<24;j++){
        const a=j*TAU/24
        const pt=t=>[cos(t)*.473,sin(t)*.485,.082]
        const [x,y,z]=pt(a)
        g.ellipsoid(x,y,z,.021,.023,.013,M.gilt,gold,4,3)
      }
    }
  })
}
function stones(world){
  const {land,furnish:{put}}=world
  const ring=Array.from({length:4},(_,k)=>world.kit('Standing stone '+k,g=>monolith(g,k),{cut:true,lod:42,range:353}))
  const r=random(54618)
  const place=(x,z,a,s)=>{
    const y=land.floor(x,z)
    world.put(r.pick(ring),x,y,z,a,0xf7efd3,s)
    world.collision.rect(x,z,1.944*s,1.299*s,a,y-2,5.211*s+2,'antique')
  }
  const ringAt=(x,z,n,radius,skip)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      if(skip.includes(i))continue
      const q=radius+r(-.421,.475)
      place(x+sin(a)*q,z+cos(a)*q,a+PI,r(.638,1.384))
    }
  }
  ringAt(-29,-231,12,8.599,[1,5,11])
  ringAt(356,108,8,7.812,[2,4,6])
  const altar=world.kit('Slab of offerings',g=>{
    const rr=random(7726)
    for(const j of [-1,1])fieldstone(g,j*.966,.451,0,.71,1.512,.988,stone,rr)
    fieldstone(g,0,1.363,0,3.512,.578,1.671,ash,rr)
    g.drum(0,1.723,0,.473,.249,M.dark,dark,11,.614)
    g.drum(0,1.841,0,.626,.058,M.gilt,0xc59253,11)
    g.drum(0,1.878,0,.546,.031,M.fire,0xca714d,11)
    for(let j=0;j<3;j++)g.at(j*.075,0,0,j*2.462,()=>g.panel(.43,1.047,.749,1.421,1.427,M.ivy,0xabc66a,{wind:[.18,.14,0,0]}))
  },{lod:52,cut:true,range:263})
  for(const [x,z,a] of [[-29.538,-233.8,.544],[351,108,1.162]]){
    const l=world.local(x,land.floor(x,z),z,a)
    l.put(altar,0,0,0)
    l.rect(0,-1,0,3.223,2.611,1.442,0,'antique')
    const p=l.pt(0,1.944,0)
    world.fires.push({p,size:.527})
    world.stage.light(...p,0xfb8b37,10,6)
  }
  for(const [x,z] of [[-22.129,-228.777],[-33.33,-232.5],[359,111],[350.33,111.871],[-123.91,215],[-132.4,216.65]]){
    put('brazier',x,z,.477,r(.83,1.341))
  }
}
function sanctuary(world){
  const {land}=world
  const shrine=world.kit('Forest chapel',g=>{
    g.block(0,.213,0,3.629,1.077,2.056,M.stone,stone,{foot:.422})
    g.block(0,.733,0,3.816,.23,2.21,M.lime,pale)
    g.block(0,2.341,-.669,3.439,4.14,.691,M.stone,stone)
    for(const sign of [-1,1])g.at(sign*1.377,.763,.598,0,()=>pier(g,3.671))
    g.arch(0,4.544,.481,1.368,1.948,.358,1.01,M.lime,pale,19)
    g.arch(0,4.522,-.37,1.357,1.926,.36,1.11,M.stone,stone,21)
    g.panel(0,2.714,-.271,2.431,2.93,M.mosaic,0xfeae68)
    g.panel(1.433,3.678,1.369,1.759,2.954,M.ivy,0xa5a944,{wind:[.11,.21,0,0]})
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.199,h=.194+.124*(1+sin(j*776))
      g.drum(x,.901+h*.5,.562,.054,h,M.linen,0xfdf6c5,7)
      g.ellipsoid(x,.973+h,.562,.037,.117,.035,M.fire,0xffbe40,7,4)
    }
    g.beam([0,6.323,.079],[0,7.921,.079],.117,.157,M.gilt,gold)
    g.beam([-.481,7.294,.079],[.481,7.294,.079],.117,.157,M.gilt,gold)
  },{cut:true,lod:68,range:373})
  for(const [x,z,a] of [[106.86,-194.231,.189],[-99.76,230.113,-1.271],[237.56,91.24,-.345],[-111.57,-133.26,2.962],[35.264,102.56,-.96]]){
    const y=land.floor(x,z)
    const l=world.local(x,y,z,a)
    l.put(shrine,0,0,0)
    l.rect(0,-1,0,3.956,7.676,2.343,0,'antique')
    world.stage.light(...l.pt(0,1.746,.968),0xe89c53,8,5.5)
  }
}
export function antiquities(world){
  stations(world)
  stones(world)
  sanctuary(world)
  aqueduct(world)
}
