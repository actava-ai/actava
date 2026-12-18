import {Matrix4} from 'three'
import {M,unit} from './builder.js'
import {PI,TAU,cos,sin,random,lerp,tint} from '../math.js'
import {railing,fieldstone} from './roadside.js'
import {coneRoof,lancet,pennant} from './masonry.js'
import {portal,gable} from './citadel.js'
import {oak,walnut,gold,band,pitch,lantern,cask,crate,wheel} from './furnishings.js'

const cream=0xfbf4db, wheat=0xe4b45f, red=0x943426, slate=0x839798

function tower(g){
  const n=g.detail?24:12
  g.lathe(0,0,0,[[-3,3.85,.4],[.35,3.8,.61],[.67,3.77],[.88,3.61],[5.62,3.117],[7.03,2.938]],M.stone,0xe5d8ba,n)
  for(const [y,r] of [[.71,3.84],[3.87,3.47],[5.49,3.321],[6.47,4.373]])g.drum(0,y,0,r,.195,y<4?M.lime:M.timber,y<4?cream:walnut,n)
  g.drum(0,10.1,0,2.919,7.17,M.plaster,cream,12,2.4,{smooth:false,foot:.4})
  for(const [y,r] of [[6.68,2.935],[9.82,2.732],[12.87,2.518],[13.43,2.685]])g.drum(0,y,0,r,.232,M.timber,walnut,12,r,{smooth:false})
  g.at(0,0,0,1.547,()=>g.at(0,0,3.537,0,()=>portal(g,1.657,2.873,-.117,true)))
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    g.at(0,0,0,a,()=>{
      const toward=(a,r,y)=>[sin(a)*r,y,cos(a)*r]
      g.beam([0,6.613,2.91],[0,13.53,2.413],.184,.192,M.timber,pitch)
      if(i!==0)g.beam([0,6.74,2.89],toward(TAU/12,2.68,9.764),.138,.144,M.timber,walnut)
      g.beam([0,4.252,3.243],[0,6.477,4.133],.217,.207,M.timber,walnut)
      if(i%2===1&&i!==3&&i!==5)lancet(g,0,2.,3.451,.677,1.339,1,cream)
      if(i%2===1)g.at(0,0,0,-PI/12,()=>lancet(g,0,10.57,2.541,.733,1.427,1,0xcab695))
      if(i===0||i===11)return
      g.block(0,7.06,4.209,.115,1.217,.123,M.timber,walnut)
      g.beam([0,7.598,4.209],toward(TAU/12,4.209,7.598),.135,.131,M.timber,oak)
      if(!g.detail)return
      g.beam([0,6.936,4.209],toward(TAU/12,4.209,6.936),.089,.092,M.timber,walnut)
      for(let k=1;k<5;k++)g.at(0,0,0,k*TAU/60,()=>g.block(0,7.111,4.102,.064,.948,.056,M.timber,walnut))
      if(i%3===1)g.beam([0,9.949,2.68],toward(TAU/12,2.445,12.732),.119,.107,M.timber,walnut)
    })
  }
  if(g.detail){
    g.at(0,0,0,1.163,()=>{
      g.beam([0,.19,3.881],[0,3.54,3.496],.164,.179,M.timber,walnut)
      g.beam([0,3.19,3.537],[1.35,3.19,3.537],.135,.139,M.timber,oak)
      lantern(g,.11,2.83,3.55,.95)
      g.panel(.52,4.26,3.433,1.363,2.51,M.ivy,0xa7a04c)
    })
    for(let k=0;k<13;k++){
      const dx=k*.109-.691
      g.block(dx,13.443,2.386,.103,1.438,.189,M.planks,0x996344,{vertical:true})
    }
    g.at(0,0,0,2.591,()=>{
      g.rod([0,12.4,1.3],[0,1.944,10.429],.158,M.timber,walnut,10,.109)
      for(const i of [-1,1])g.rod([i*2.26,6.556,3.16],[0,1.944,10.429],.063,M.timber,oak,7)
      wheel(g,0,1.28,10.434,.903)
    })
  }
  g.rod([0,12.54,1.94],[0,12.54,4.55],.295,M.timber,walnut,10,.34)
  coneRoof(g,0,13.206,0,3.61,5.174,0xab7354,false,12)
  pennant(g,0,18.347,0,2.975,1.94)
}
// The sails are twisted continuously around the stock. Each linen panel sags
// between two ribs, so highlights move across it as the axle turns.
function sailWheel(g){
  const fine=g.detail
  for(let i=0;i<4;i++){
    g.nested(new Matrix4().makeRotationZ(i*PI/2),()=>{
      g.beam([0,.03,0],[0,9.852,0],.231,.225,M.timber,walnut)
      const count=fine?17:7, across=fine?5:2
      const edge=(u,v)=>{
        const dx=lerp(-.503,1.389,u)*(.743+.29*v)
        return [dx,2.204+7.527*v+.094*u,-.056+dx*(.31-.26*v)+.087*sin(u*PI)*sin(v*PI)]
      }
      for(const u of [0,1])g.beam(edge(u,0),edge(u,1),.067,.069,M.timber,oak)
      for(let j=0;j<=count;j++){
        const v=j/count
        g.beam(edge(0,v),edge(1,v),.064,.067,M.timber,oak)
        if(j===count)continue
        const t=(j+1)/count
        for(let k=0;k<across;k++){
          const u=k/across,w=(k+1)/across
          const uv=[[u,v],[w,v],[w,t],[u,t]]
          const cloth=(x,y)=>{
            const p=edge(x,y)
            p[2]+=.053+.085*sin(x*PI)
            return p
          }
          const pts=uv.map(q=>cloth(...q))
          const col=j===count-1||j===count-3&&fine?red:tint(cream,.983+.016*sin(j*14))
          g.face(pts,M.linen,col,{uv:uv.map(([a,b])=>[a,b*4.716]),normal:unit([-.24+.25*v-.14*cos(PI*u),.015,1]),ao:[.78,.82,.981,.981]})
        }
      }
      if(fine){
        for(const y of [.993,1.24,2.187,6.3,9.66])g.block(0,y,0,.268,.107,.256,M.dark,band)
        g.rod([0,9.67,.051],[9.67,0,.051],.018,M.linen,0x936d41,5)
        for(let j=0;j<4;j++)g.rod([0,1.4+j*.099,0],[.133,1.43+j*.099,.109],.064,M.gilt,gold,5)
      }
    })
  }
  g.rod([0,0,-.374],[0,0,.479],.524,M.dark,band,11)
  g.rod([0,0,.439],[0,0,.679],.401,M.gilt,gold,11,.246)
  g.ellipsoid(0,0,.639,.246,.246,.144,M.dark,band,9,5)
}
function mills(world){
  const {land,collision}=world
  const base=world.kit('Windmill',tower,{lod:98,cut:true})
  const wheel=world.kit('Canvas sails',sailWheel,{lod:117})
  for(const [x,z,a,s] of [[75,108.95,-1.131,1.131],[-133.18,-43.19,1.637,1.]]){
    const y=land.floor(x,z)
    const loc=world.local(x,y,z,a)
    loc.put(base,0,0,0,0,0xffffff,s)
    loc.round(0,-2,0,3.775*s,15.426*s,'mill')
    const it=loc.put(wheel,0,12.54*s,4.645*s,0,0xffffff,s)
    const rest=it.world.clone()
    it.sphere.center.setFromMatrixPosition(rest)
    const p=loc.pt(0,0,10.39*s)
    collision.circle(p[0],p[2],.52*s,p[1]-.3,2.65*s,'pole')
    world.wheels.push({it,rest,s,x,y,z,angle:a})
  }
}
function well(g){
  const r=random(221)
  const n=14
  g.drum(0,.476,0,1.19,.88,M.stone,0xccbbaa,n,1.108,{caps:false})
  g.drum(0,.331,0,1.088,.044,M.glass,0x153333,n)
  for(let j=0;j<n;j++){
    g.at(0,0,0,j*TAU/n,()=>fieldstone(g,0,.943,1.072,.492,.206,.379,0xd0c5aa,r))
  }
  for(const i of [-1,1]){
    g.block(i*1.19,1.361,0,.157,3.377,.191,M.timber,walnut,{vertical:true})
    g.beam([i*1.19,2.335,0],[i*.732,3.059,0],.103,.096,M.timber,walnut)
    g.beam([i*1.19,3,-.899],[i*1.19,3,.899],.154,.179,M.timber,walnut)
  }
  gable(g,2.56,0,3.021,1.729,1.136,slate,M.planks,oak,.229)
  g.rod([-1.388,1.983,0],[1.516,1.983,0],.134,M.timber,oak,9)
  if(g.detail){
    for(let j=0;j<23;j++)g.rod([j*.026-.371,1.983,0],[j*.026-.343,1.983,0],.178,M.linen,0xae8e61,9)
    g.rod([1.453,1.971,0],[1.453,1.618,.215],.049,M.dark,band,7)
    g.rod([1.431,1.618,.215],[1.752,1.618,.215],.047,M.timber,walnut,6)
    g.rod([.177,.386,.137],[.177,2.029,.137],.024,M.linen,0xb28a5c,5)
    cask(g,-.52,1.035,.893,.209,.447)
    g.arch(-.52,1.47,.893,.199,.174,.022,.028,M.dark,band,10)
    for(let i=0;i<3;i++)g.at(0,0,0,i*2.12,()=>g.panel(.15,.462,1.182,1.106,1.179,M.ivy,0xa4ae68))
  }
}
function hayrick(g){
  const r=random(135)
  g.lathe(0,0,0,[[-.56,1.29,.38],[.211,1.636,.731],[.996,1.423],[1.836,1.161],[2.89,.221],[2.974,.024]],M.grass,wheat,13)
  g.drum(0,1.37,0,.095,3.738,M.timber,walnut,7)
  if(!g.detail)return
  for(let j=0;j<65;j++){
    const a=j*2.394,q=j/65
    const w=1.59-1.432*q*q
    g.at(sin(a)*w,q*2.293+.141,cos(a)*w,a,()=>{
      const h=r(.9,1.28)
      g.face([[-.61,-.261,.108],[.61,-.261,.073],[.487,h-.261,-.7*q],[-.49,h-.261,-.7*q]],M.sheaf,0xe3b078,{uv:[[0,1],[1,1],[1,0],[0,0]],ao:[.68,.68,1,1],wind:[.15,.15,0,0]})
    })
  }
}
function drying(g){
  const r=random(520)
  for(const i of [-1,1])g.rod([i*3.87,-.8,0],[i*4.08,3.016,0],.087,M.bark,oak,7,.059)
  const h=x=>2.341+.031*x*x
  for(let j=0;j<12;j++){
    const x=(j/12-.5)*8.14
    g.rod([x,h(x),0],[x+.679,h(x+.679),0],.018,M.linen,0xb28a5c,5)
  }
  let a=-3.697
  for(let i=0;i<7;i++){
    const w=r(.47,1.38),x=a+w*.5,y=h(x)
    if(a+w>3.766)break
    g.hanging(x,y,0,w,r(1.119,1.756),M.linen,r.pick([0xdec7b0,0xa2b0a2,0xffefd5,0x726368,0x886050]),.743,r(0,6))
    if(g.detail)for(const s of [-1,1])g.block(x+w*.39*s,h(x+w*.39*s),0,.043,.161,.044,M.timber,oak)
    a+=w+r(.1,.45)
  }
}
function storehouse(g){
  const col=0xa76348
  g.block(0,-.39,0,7.521,1.51,10.564,M.stone,0xc5b69e,{foot:.32})
  g.block(0,2.56,0,7.289,4.573,10.411,M.planks,0xb89068,{vertical:true,foot:.57})
  gable(g,7.566,0,4.779,10.738,3.626,col,M.timber,0xa77443,.587)
  for(const i of [-1,1]){
    for(const y of [.54,2.498,4.596])g.block(3.668*i,y,0,.177,.193,10.698,M.timber,walnut)
    for(let k=0;k<6;k++){
      const z=-5.22+k*2.084
      g.block(3.667*i,2.478,z,.198,4.892,.176,M.timber,pitch)
      if(k<5)g.beam([3.68*i,.562,z],[3.68*i,2.456,z+2.09],.14,.176,M.timber,walnut)
    }
    g.at(0,0,i*5.204,i===1?0:PI,()=>{
      g.block(0,1.819,.171,3.792,3.801,.278,M.planks,0x886346,{vertical:true})
      g.block(0,4.887,.121,7.633,.252,.302,M.timber,walnut)
      g.block(0,5.887,.126,1.581,1.857,.083,M.flat,0x2f2017)
      for(const side of [-1,1]){
        g.block(1.959*side,1.876,.276,.214,4.01,.295,M.timber,pitch)
        g.block(.854*side,5.792,.168,.189,1.952,.228,M.timber,walnut)
        g.beam([side*.112,.202,.333],[side*1.878,3.55,.333],.19,.093,M.timber,oak)
        if(g.detail)for(const y of [.42,3.3])g.block(side*1.396,y,.373,1.134,.119,.076,M.dark,band)
      }
      g.block(0,3.807,.279,4.474,.291,.332,M.timber,walnut)
      g.block(0,4.921,.355,2.304,.191,.774,M.timber,oak)
      g.block(0,7.16,.584,.161,.242,1.74,M.timber,walnut)
      if(g.detail)g.rod([0,7.109,1.263],[0,3.78,1.263],.021,M.linen,0xb59868,5)
    })
  }
}
export function farms(world,home){
  mills(world)
  const {land,furnish:{put}}=world
  const wellHouse=world.kit('Wishing well',well,{cut:true,lod:36,range:269})
  const hay=world.kit('Hayrick',hayrick,{cut:true,lod:47,range:224,shadow:1})
  const clothes=world.kit('Linen drying',drying,{lod:34,range:197,shadow:1})
  const barn=world.kit('Granary',storehouse,{lod:69})
  const place=(kit,x,z,a=0,s=1)=>{
    const local=world.local(x,land.floor(x,z),z,a)
    local.put(kit,0,0,0,0,0xffffff,s)
    if(kit===wellHouse)local.round(0,-.9,0,1.164*s,4.3*s,'well')
    if(kit===hay)local.round(0,-.5,0,1.39*s,2.81*s,'hay')
    if(kit===clothes)for(const i of [-3.97,3.97])local.round(i,-1,0,.086,3.9,'post')
    if(kit===barn){
      local.rect(0,-1,0,7.79*s,7.628*s,10.747*s,0,'barn')
      world.houses.push({x,z,a,w:7.79*s,d:10.747*s,h:8.4*s,y:land.floor(x,z)})
    }
    return local
  }
  // Wren's Mill, on the south bank of the river.
  home(61.54,110.07,124,7.43,8.1,1.1,1)
  home(84.5,88.69,-13,9.2,8.75,1.07,4)
  place(wellHouse,66.31,103.25,-.326,.823)
  place(hay,80.94,104.22,1.29,.881)
  place(hay,82.795,107.6,.29,1.02)
  place(clothes,65.871,116.631,-.197)
  put('cart',71.17,102.014,-1.39,.981)
  put('cask',68.24,105.616,-.318,1.081)
  put('crate',68.714,106.681,-.217)
  put('cask',76.918,102.75,.91,.91)
  put('vase',66.36,107.17,-.16,1.13)
  put('lamp',63.11,102.914,.41)
  railing(world,[[84,119],[84,102.47],[93,102.43]],{split:true,seed:231})
  railing(world,[[97,102.47],[108.523,102.64],[108.59,123.71],[84.169,123.56]],{seed:934,holes:[10,11]})
  // Foxglove.
  home(-76.135,142,214,9.66,9.646,1.04,2)
  home(-74.35,128.67,-19,7.919,7.271,1.049,0)
  place(barn,-88.662,148.14,-2.819,.818)
  place(wellHouse,-82.89,135.11,.29,.932)
  place(clothes,-85.87,129.107,.39)
  place(hay,-95.66,145.82,1.29,1.12)
  place(hay,-99.3,146.17,.126,.896)
  put('lamp',-87.62,132.018,1.574,.91)
  put('vase',-78.962,131.606,.249)
  put('hay',-90.45,136.6,.62)
  put('cask',-73.154,133.788)
  railing(world,[[-92.36,141.761],[-92,121.689],[-109.5,121.753]],{split:true,holes:[4,5],seed:615})
  railing(world,[[-100.45,142.861],[-114,142.936],[-114,126.567]],{split:true,seed:316})
  // The Westfold.
  home(-115.86,-52.83,-17,9.342,8.19,.96,6)
  place(barn,-144.8,-51.36,.266,.762)
  place(wellHouse,-124.51,-39.844,1.63,.937)
  place(hay,-137.45,-35.136,.638)
  place(hay,-134.871,-33.217,2.041,.8)
  put('cart',-127.23,-48.254,.088,.896)
  put('cask',-127.162,-40.94)
  put('crate',-126.31,-40.21,-.675)
  put('lamp',-125.893,-34.019,-.724,.953)
  put('vase',-114.531,-47.563)
  railing(world,[[-118.773,-34.446],[-112.286,-35.85],[-111.655,-46.492]],{seed:810})
  // The Shepherd's Rest.
  home(149.26,141.641,-6,9.039,8.21,1.051,1)
  home(162.681,145.17,-55,7.55,7.418,.934,0)
  place(barn,156.62,162.51,-2.845,.937)
  place(wellHouse,144.85,151.89,-.37,.816)
  place(clothes,160.788,153.633,-.178)
  place(hay,162.55,159.706,.397,.982)
  place(hay,150.882,166.217,.244,1.3)
  put('vase',152.8,146.386,.211)
  put('lamp',142.495,147.922,.5)
  put('hay',150.811,157.92,-.814)
  put('cask',153.243,155.053)
  put('crate',153.988,155.866,.226)
  railing(world,[[147.7,156.581],[138.171,156.71],[138.541,169.929],[154.41,170.354],[154.368,168.725]],{split:true,seed:900,holes:[4,5]})
  railing(world,[[140.132,146.22],[140.225,134.731],[164.83,134.87],[169.56,140.265]],{seed:418,holes:[9]})
}
const rot=new Matrix4()
export function turnSails(world,game,dt){
  for(const w of world.wheels){
    if(game.ready)w.angle-=dt*(.21+game.storm*.311)/w.s
    w.it.world.copy(w.rest).multiply(rot.makeRotationZ(w.angle))
  }
}
