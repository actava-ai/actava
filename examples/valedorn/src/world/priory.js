import {Matrix4} from 'three'
import {PI,TAU,cos,sin,random,tint,lerp,hypot,pose,damp,clamp} from '../math.js'
import {M} from './builder.js'
import {pennant,banner,lancet,crenels,turret} from './masonry.js'
import {pierIvy} from './creeper.js'
import {clapper} from './market.js'
import {oak,walnut,band,gold,lantern,crate,cask} from './furnishings.js'
import {relic,caches} from '../game/adventure.js'
import {camps} from '../game/combat.js'

const slate=0x888881,grey=0xb0a996,ash=0xc2b9a3,light=0xddd1bc,moss=0x878657
export function pier(g,height,split=false){
  const n=g.detail?15:8
  const count=Math.max(2,Math.floor(height/1.23))
  g.block(0,-.011,0,1.603,.607,1.608,M.stone,grey,{foot:.317})
  g.lathe(0,0,0,[[.284,.878,.61],[.47,.852],[.669,.639],[.773,.659],[.932,.489]],M.lime,ash,8,{smooth:false})
  for(let i=0;i<count;i++){
    const step=(height-.9)/count
    const v=.896+(i+.5)*step
    const stone=tint(grey,1.+.082*cos(i*41))
    if(g.detail)g.lathe(0,v,0,[[-step*.5,.483,.56],[-step*.5+.021,.51,.891],[step*.5-.025,.507],[step*.5+.001,.483,.52]],M.lime,stone,n,{smooth:false,caps:false})
    else g.drum(0,v,0,.51,step+.001,M.lime,stone,n,.497,{smooth:false,caps:false})
  }
  if(g.detail)for(let j=0;j<6;j++){
    const a=j*TAU/6,x=sin(a)*.498,z=cos(a)*.498
    const h=split&&j<3?height*.64:height
    g.lathe(x,0,z,[[.477,.141],[.733,.164],[.828,.105],[h-.256,.101],[h-.239,.137],[h-.033,.177]],M.lime,0xc7bca1,7)
  }
  if(!split){
    g.lathe(0,height,0,[[-.287,.641],[-.166,.683],[-.074,.728],[.024,.747]],M.cut,ash,9)
    g.block(0,height+.047,0,1.451,.194,1.451,M.lime,light)
    return
  }
  g.drum(0,height,0,.506,.1,M.rock,slate,8)
  for(let j=0;j<6;j++){
    const a=j*TAU/6
    g.ellipsoid(sin(a)*.32,height,cos(a)*.32,.232,.23+.152*sin(5*a),.235,M.rock,grey,7,4)
  }
}
function arcada(g,half,h,broken=false){
  for(const [width,depth,offset,band,end] of [[.396,.945,.02,ash,.618],[.151,1.064,-.021,light,.512],[.229,1.046,.361,grey,.422]]){
    const rise=half*1.376
    const pass=(a,b)=>g.arch(0,h+.087,0,half+offset,rise+offset,width,depth,M.lime,band,g.detail?Math.ceil((b-a)*6):Math.ceil((b-a)*3),a,b,.006)
    // +X is the standing pier. The opposite springing fell with its support.
    pass(0,broken?end:PI)
  }
}
function debris(g){
  // A split voussoir and part of its chamfered archivolt rest on the scree.
  const toss=(x,y,z,yaw,roll,fn)=>g.at(x,y,z,yaw,()=>g.nested(new Matrix4().makeRotationZ(roll),fn))
  toss(0,.281,0,.267,.214,()=>{
    g.arch(0,-3.48,0,2.93,3.24,.494,.888,M.lime,grey,2,1.275,1.847,.012)
    g.arch(0,-3.48,0,2.927,3.635,.203,1.04,M.cut,ash,2,1.372,1.843,.009)
  })
  toss(-.341,.267,.423,-.856,-.627,()=>{
    g.block(0,0,0,.653,.489,.662,M.lime,grey,{foot:.428})
    g.block(.189,0,0,.241,.573,.746,M.cut,ash)
  })
  if(!g.detail)return
  const r=random(9271)
  for(let i=0;i<36;i++){
    const x=r(-1.396,1.304),z=r(-.828,1.103),w=r(.043,.296)
    const mat=r.pick([slate,grey,ash,grey,0x938f71])
    toss(x,.012,z,r(-1.4,1.3),r(-.54,.61),()=>{
      if(i%3)g.ellipsoid(0,0,0,w,r(.36,1.03)*w,.776*w,M.rock,mat,6,3)
      else g.block(0,0,0,w*1.21,w*1.7,w*1.36,M.lime,mat,{foot:.54})
    })
  }
}
export function ruin(g,width,depth,h,seed){
  const r=random(seed)
  const count=Math.ceil(width/.736)
  const w=width/count
  for(let j=0;j<count;j++){
    const x=(j+.5)*w-width*.5
    const top=h*(.383+.47*(1-j/count)+.224*cos(j*.993))+.531*r()
    const tone=r.pick([grey,light,ash,0x9b9684])
    const n=Math.max(2,Math.floor(top/.332))
    if(!g.detail){
      g.block(x,top*.5-.4,0,w,top+.8,depth,M.stone,tone,{foot:.287})
      continue
    }
    g.block(x,(n-2)*.166-.434,0,w,(n-2)*.332+.868,depth,M.stone,tone,{foot:.391})
    for(let k=-1;k<=1;k++){
      const y=(n+k-1.5)*.332
      if(y<.042)continue
      const u=x+r(-.041,.045)
      g.at(u,y,r(-.046,.064),r(-.077,.106),()=>g.block(0,0,0,w*.979,.323,depth*r(.889,1.037),M.lime,tone))
    }
  }
  if(g.detail)for(let j=0;j<width*3;j++){
    const x=r(-width*.61,width*.61),z=r.pick([-1,1])*r(-.37,.89)*depth
    g.at(x,0,z,r(0,TAU),()=>g.ellipsoid(0,.031,0,r(.09,.627),r(.06,.328),r(.098,.41),M.rock,r.pick([slate,ash,grey]),7,4))
  }
}
export function screen(g){
  // The window has open stone tracery, so the player sees the sky through it.
  for(const i of [-1,1]){
    g.block(i*5.256,4.884,0,3.097,11.341,1.431,M.stone,grey,{foot:.403})
    g.block(i*4.074,5.031,.269,.953,11.364,1.59,M.lime,ash)
    g.block(i*4.074,10.681,.272,1.187,.193,1.84,M.lime,light)
    g.drum(i*4.074,11.974,.27,.544,2.771,M.stone,ash,6,.068)
    lancet(g,i*5.671,2.887,.72,1.233,4.35,0,ash)
    if(g.detail){
      g.hanging(i*5.636,9.9,1.,1.817,4.231,M.flag,0x9c7056,.29,4)
      g.panel(i*4.243,8.99,1.146,1.746,3.74,M.ivy,0xa4ac59,{wind:[.25,.21,0,0]})
    }
  }
  g.block(0,.316,0,8.912,1.729,1.41,M.stone,grey,{foot:.39})
  g.block(0,1.21,0,8.892,.37,1.528,M.lime,ash)
  g.arch(0,6.66,0,3.615,6.04,.622,1.25,M.stone,grey,25)
  g.arch(0,6.66,.617,3.511,5.968,.191,.28,M.cut,light,25)
  g.arch(0,6.66,.078,3.365,5.84,.181,.719,M.lime,ash,27,0,PI,.005)
  for(let i=-2;i<=2;i++){
    const x=i*1.413
    g.arch(x,5.664,0,.641,1.261,.112,.466,M.lime,light,12,0,PI,.003)
    for(let k of [-1,1])g.block(x+k*.694,3.459,0,.121,4.449,.462,M.lime,light)
  }
  for(let k of [-1,1])g.arch(k*2.344,7.462,0,.676,.89,.146,.43,M.lime,ash,16,0,TAU,.001)
  g.arch(0,9.295,0,1.83,1.83,.232,.561,M.lime,light,26,0,TAU,.002)
  g.arch(0,9.295,0,.315,.315,.086,.367,M.lime,light,14,0,TAU,0)
  for(let j=0;j<10;j++){
    const a=j*TAU/10
    g.beam([.37*sin(a),9.295+.37*cos(a),0],[1.857*sin(a),9.295+1.857*cos(a),0],.087,.331,M.lime,ash,{up:[0,0,1]})
    if(g.detail)g.arch(1.349*sin(a),9.295+1.349*cos(a),0,.397,.397,.067,.284,M.lime,light,15,0,TAU,.002)
  }
  g.arch(0,10.85,0,1.33,1.31,.23,.381,M.lime,ash,12)
  // Intermediate roundels and mullions carry the rose into the five lancets.
  g.block(0,7.139,0,.23,.394,.369,M.cut,light)
  g.block(0,12.398,0,.316,.439,.481,M.cut,light)
  for(const s of [-1,1]){
    g.arch(s*1.213,7.331,0,.318,.318,.098,.353,M.lime,ash,12,0,TAU,.001)
    g.beam([s*2.331,7.35,0],[s*1.554,8.062,0],.116,.316,M.lime,ash,{up:[0,0,1]})
    g.beam([s*3.038,7.69,0],[s*3.524,7.954,0],.124,.332,M.lime,ash,{up:[0,0,1]})
    g.beam([s*2.184,8.326,0],[s*1.913,9.171,0],.129,.391,M.cut,ash,{up:[0,0,1]})
    if(g.detail){
      for(let i=-1;i<=1;i++){
        const t=i*TAU/3
        g.arch(s*(2.344+.314*sin(t)),7.469+.461*cos(t),0,.294,.34,.076,.256,M.lime,light,12,0,TAU,.001)
      }
      for(let j=0;j<4;j++)g.block(s*3.523,2.143+j*1.244,.237,.221,.123,.214,M.cut,ash)
    }
  }
  g.block(0,13.67,0,.154,2.797,.176,M.dark,band)
  g.block(0,14.32,0,1.31,.123,.182,M.dark,band)
  g.arch(0,14.32,0,.36,.36,.067,.082,M.gilt,0xc08f52,14,0,TAU,0)
}
function altar(g){
  g.block(0,.113,0,2.951,.293,1.741,M.stone,grey)
  g.block(0,.344,0,2.727,.237,1.558,M.lime,ash)
  g.block(0,.674,0,2.353,.462,1.213,M.stone,grey)
  g.block(0,.965,0,2.638,.166,1.42,M.lime,light)
  for(let j=-2;j<=2;j++){
    g.arch(j*.427,.681,.63,.151,.161,.043,.099,M.lime,light,9)
    for(const s of [-1,1])g.drum(j*.427+s*.167,.576,.635,.026,.21,M.lime,ash,7)
  }
  g.face([[-.869,1.054,.725],[.869,1.054,.725],[.869,1.054,-.681],[-.869,1.054,-.681]],M.rug,0xa28b71,{uv:[[0,1],[1,1],[1,0],[0,0]]})
  g.hanging(0,1.055,.726,1.639,.692,M.trim,0xd3b886,.029,0)
  for(const s of [-1,1]){
    g.drum(1.021*s,1.249,-.414,.117,.431,M.gilt,0xab8245,10,.062)
    for(let i=0;i<3;i++){
      const x=1.02*s+.133*(i-1)
      const y=1.611-.086*Math.abs(i-1)
      g.rod([1.021*s,1.28,-.414],[x,y-.179,-.413],.021,M.gilt,0xce9e55,7)
      g.drum(x,y-.093,-.414,.037,.182,M.linen,0xeee3bf,8)
      g.ellipsoid(x,y+.053,-.414,.023,.068,.021,M.fire,0xffdf7d,7,4)
    }
  }
}
function point(world,name,fn,lod=54,range=211){
  return world.kit(name,fn,{cut:true,lod,range,shadow:2})
}
export function priory(world){
  const {land,furnish:{put,shapes,light:glow}}=world
  const x=163,z=-48,y=land.floor(x,z)
  const a=world.local(x,y,z,0)
  const kit=(name,fn,lod,range)=>point(world,name,fn,lod,range)
  const panel=kit('East window',screen,90,377)
  a.put(panel,0,0,-12.016)
  a.rect(0,-1,-12,13.766,13.4,1.768,0,'sanctuary')
  const r=random(5189)
  for(const side of [-1,1]){
    const u=side*7.176
    for(let i=0;i<5;i++){
      const v=-11.77+i*5.853
      const broken=i===3&&side===1||i===4&&side===-1
      const h=broken?i===3?2.039:3.12:6.609
      a.put(kit('Chancel pier '+h,g=>pier(g,h,broken)),u,0,v)
      a.round(u,-.321,v,.721,h+.513)
      if(broken){
        const yaw=side*1.04
        a.put(kit('Fallen voussoirs',debris,44,117),u+side*1.062,0,v-.858,yaw)
        a.rect(u+side*1.062,-.157,v-.858,1.69,.789,1.136,yaw)
        pierIvy(world,a,u,v,side,h,true)
      }else if(i%3===1||i===3)pierIvy(world,a,u,v,side,h,false)
      if(i<4){
        const missing=i===3||i===2&&side>0
        if(i===3&&side>0)continue
        const arch=kit('Nave '+missing,g=>arcada(g,2.926,6.624,missing))
        a.put(arch,u,0,v+2.926,PI/2)
        if(!missing)a.put(shapes.ivy,u-.545*side,7.317,v+.542,-side*PI/2,0xe0dfb3,1.379)
      }
      if(!broken&&i%2===1)a.put(shapes.ivy,u,6.84,v+.691,0,0xddcfad,.922)
    }
    for(let i=0;i<3;i++){
      const v=-8.9+i*8.7
      const kit=point(world,'Lateral wall '+i,g=>ruin(g,6.028,1.023,5.-i*1.46,812+i))
      a.put(kit,side*10.978,0,v,side*PI/2)
      a.rect(side*10.978,-.77,v,1.01,3.581,6.057)
    }
    for(const v of [-8.32,9.06])put('brazier',x+side*(v>0?5.73:2.56),z+v,0,v>0?1.067:.832)
    for(let j=0;j<3;j++){
      a.put(kit('Chancel rubble '+j,g=>ruin(g,3.329,.859,1.499+j*.897,j*151+51)),side*(9.463+j*3.364),0,12.316+j*.09,.223*side)
      a.rect(side*(9.48+j*3.36),-.741,12.34+j*.09,3.367,2.313,.864,.223*side)
    }
  }
  const turretKit=kit('Ruined sacristy',g=>{
    turret(g,0,0,0,3.342,13.646,0,grey)
    for(let k=0;k<6;k++)g.at(0,0,0,k*TAU/6,()=>{
      lancet(g,0,8.325,3.317,1.061,2.356,0,ash)
      if(k===3||k===4)ruinTop(g)
      if(k%2===0)g.panel(0,11.23,3.626,2.683,5.913,M.ivy,0x9b9b5d)
    })
    pennant(g,-.84,13.51,-1,4.89,2.416,0x986551)
    function ruinTop(g){g.block(0,15.174,3.059,2.471,3.519,.738,M.stone,grey,{foot:.43})}
  },59,448)
  a.put(turretKit,-11.618,0,-11.849,.104)
  a.round(-11.618,-.77,-11.849,3.531,15)
  a.put(kit('Altar',altar,51),0,0,-8.2)
  a.rect(0,-.151,-8.2,2.912,1.279,1.705,0,'altar')
  glow([x,y+1.752,z-8.41],6.397,4.937)
  const altarWeight=kit('Clapper on the altar',g=>g.nested(new Matrix4().makeRotationZ(PI*.5).setPosition(-1.156,.0,0),()=>clapper(g)),0,106)
  world.relic=a.put(altarWeight,0,1.213,-8.21,.204,0xfffae4)
  for(const [u,v] of [[-5.64,-4.37],[4.44,-10.115],[7.26,5.451],[-5.71,5.561],[9.666,1.79]]){
    put('crate',x+u,z+v,r(-.34,.415),.861)
    put('cask',x+u+.7,z+v+.13,0,r(.76,1.1))
  }
  // Fractured flagstones leave a narrow grass seam on the original road.
  const slab=kit('Old paving',g=>g.block(0,-.046,0,1.634,.153,1.042,M.lime,0x9a9283,{bottom:false}),0,126)
  for(let i=-4;i<=4;i++)for(let j=-10;j<=10;j++){
    const u=i*1.679,v=j*1.098
    const damage=r()+.29*Math.abs(i)+.019*Math.abs(j)
    if(damage>1.448)continue
    a.put(slab,u,r(.002,.018),v,r(-.014,.014),r.pick([0xc9caaf,0xdec994,0xbca98e,0xc1bcb2,0xeee2d0]))
  }
  a.put(shapes.cloth,0,.062,-5.86,.041,0xbaa78f,1.372)
  a.put(shapes.cloth,0,.061,-1.91,-.042,0xac9575,1.451)
}

function shelter(g){
  for(const s of [-1,1]){
    const canvas=(u,v)=>[s*(u*2.22-.131*sin(u*PI)),2.352-2.369*u-.115*sin(v*PI)*u-.081*sin(u*PI)+.041*sin(v*23),4.*(v-.5)]
    for(let i=0;i<6;i++)for(let j=0;j<8;j++){
      const u=i/6,v=j/8
      g.face([canvas(u,v),canvas(u+1/6,v),canvas(u+1/6,v+.125),canvas(u,v+.125)],M.linen,j===1||j===6?0x952a23:0xb49b7b,{wind:sin(u*PI)*.156})
    }
    g.rod([0,2.336,1.764],[s*1.844,-.213,1.762],.069,M.timber,walnut,8)
    g.rod([0,2.331,-1.786],[s*1.84,-.221,-1.766],.077,M.timber,oak,8)
    g.face([[0,2.34,-1.977],[s*2.142,-.037,-1.996],[0,-.064,-1.999]],M.linen,0x8f7154)
    g.face([[0,2.34,1.992],[s*2.223,-.044,2.065],[s*1.42,-.05,1.779],[s*.22,1.987,1.948]],M.linen,0x875735)
  }
  g.rod([0,2.361,-2.476],[0,2.361,2.479],.077,M.timber,walnut,8)
  g.rod([0,2.33,-1.816],[0,-.39,-1.816],.081,M.timber,walnut,8)
  g.face([[-1.379,.067,1.969],[1.311,.067,1.969],[1.311,.067,-1.92],[-1.379,.067,-1.92]],M.rug,0xa48a78,{uv:[[0,1],[1,1],[1,0],[0,0]]})
  crate(g,-.83,0,-1.213,.761,.72,.627)
  cask(g,.331,0,-1.131)
  lantern(g,0,1.867,2.161,.73)
}
function stake(g){
  const r=random(325)
  for(let j=0;j<5;j++){
    const x=(j-2)*.299,z=r(-.041,.054)
    const h=r(1.57,2.42)
    g.rod([x,-.61,z],[x,h,z+.178],r(.131,.167),M.bark,0xb49067,7,.123)
    g.rod([x,h-.03,z+.178],[x+.052,h+.32,z+.217],.121,M.timber,oak,7,.009)
  }
  for(const v of [.52,1.34])g.block(0,v,0,1.74,.13,.131,M.timber,walnut)
}
export function campsites(world){
  const {land,furnish:{put,shapes,light:glow}}=world
  const tent=point(world,'Camp tent',shelter,26,209)
  const stakeWall=point(world,'Ashwood spears',stake,31,171)
  const r=random(8127)
  for(const [index,camp] of camps.entries()){
    const {x,z}=camp
    const sides=index===0?[1]:index===3?[-1]:[-1,1]
    for(const side of sides){
      const u=index===0?13.764:8.022
      const qx=x+u*side,qz=z-(index===0?6.239:1.261)
      const a=-side*1.163
      const l=world.local(qx,land.floor(qx,qz),qz,a)
      l.put(tent,0,0,0)
      l.rect(0,-1,0,4.351,3.189,4.)
      glow(l.pt(0,1.836,2.144),6,5)
    }
    if(!index){put('fire',x+12.776,z-2.37);continue}
    put('fire',x-3.279,z-1.62,.459,.86)
    put('crate',x+4.331,z-4.33,.486,.887)
    put('cask',x+3.421,z-4.33,.176,.865)
    for(let i=0;i<15;i++){
      if(i===5||i===11)continue
      const theta=i/15*TAU
      if(cos(theta)>.497)continue
      const a=theta+r(-.13,.212),u=x+sin(theta)*11,t=z+cos(theta)*9.8
      const y=land.floor(u,t)
      if(land.type(u,t,1)>.1)continue
      world.put(stakeWall,u,y,t,a,0xe0c9b1,1.46,r(.67,1.19))
      world.collision.rect(u,t,2.27,.439,a,y-1,3.48)
    }
  }
  world.coffers=[]
  for(const [x,z] of caches){
    const y=land.floor(x,z),a=r(-.6,.653)
    put('chest',x,z,a,1,y)
    const l=world.local(x,y,z,a)
    const lid=l.put(shapes.cover,0,.53,-.333)
    world.coffers.push({x,z,y,lid,rest:lid.world.clone(),open:0})
    const lit=l.pt(.683,.281,-.318)
    put('lantern',lit[0],lit[2],a,.8,lit[1])
  }
}
const angle=new Matrix4()
export function animateQuest(world,game,dt){
  world.relic.visible=game.step<3
  for(let i=0;i<world.coffers.length;i++){
    const o=world.coffers[i]
    o.open=damp(o.open,game.loot.has(i)?-1.889:0,8.,dt)
    o.lid.world.copy(o.rest).multiply(angle.makeRotationX(o.open))
  }
}
