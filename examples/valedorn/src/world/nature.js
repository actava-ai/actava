import { IcosahedronGeometry, Sphere } from 'three'
import { Builder,M,add,mult,sub,cross,unit } from './builder.js'
import { PI,TAU,cos,sin,lerp,random,pose,hypot,clamp,smooth,sat,tint,V,color3 } from '../math.js'
import { putMatrix } from '../renderer/mesh.js'
import {atlas} from './land.js'
import {vigil} from '../watch.js'
import {winter} from './snowfall.js'
import {geology} from './geology.js'
import {specimen} from './arbor.js'
import {mycelium,groundfall} from './understory.js'

const GOLD=[0xffa52f,0xffb336,0xffbc54,0xf79837,0xf77722,0xf3be48]
const GREEN=[0x94ab6b,0x9ab386,0xc3c574,0xe0c471,0xadc87d,0xbace8a]
const FIR=[0x919e94,0x95aba6,0xadc1ac,0xcbd6c2,0xa8aeb3]
function card(g,p,dir,width,mat,color,options={}){
  const {ao=.5,tip=1,n=[0,1,0],wind=.5,root=0}=options
  const a=sub(p,width),b=add(p,width)
  const c=add(b,dir),d=add(a,dir)
  g.face([a,b,c,d],mat,color,{normal:n,uv:[[.001,.001],[.999,.001],[.999,.999],[.001,.999]],wind:[root,root,wind,wind],ao:[ao,ao,tip,tip]})
}
function farTree(conifer,variation) {
  const g=new Builder('Distant '+(conifer?'spruce ':'beech ')+variation,false)
  const width=conifer?[3.963,4.461,3.931][variation]:5.984
  const h=conifer?12.786:10.766
  const choices=conifer?[M.firFar,M.firSlender,M.firBroad]:[M.oakFar,M.beechFar,M.aspenFar]
  for(let i=0;i<2;i++){
    const a=PI*.5*i,s=sin(a),c=cos(a)
    const normal=side=>unit([c*side*.811+s*.18,.922,s*side*.811-c*.18])
    card(g,[0,-.19,0],[0,h,0],[c*width,0,s*width],choices[(variation+i)%3],0xffffff,
      {ao:.51,wind:.07,n:[normal(-1),normal(1),normal(1),normal(-1)]})
  }
  return g.build()
}
function boulder(g,seed) {
  const fine=g.detail
  const sphere=new IcosahedronGeometry(1,fine?3:1)
  const a=sphere.attributes.position
  const displace=(x,y,z)=>{
    const d=1+.093*sin(x*5+y*9-z*4+seed)+.072*sin(3*y+z*5+x*3)+.063*sin(x*8+z*5+seed*3)
    return [clamp(x*d,-.877,.83)+.14*y,Math.min(.79,y*d*.932)+.09*x-.074*z,clamp(z*d,-.93,.82)]
  }
  for(let i=0;i<a.count;i+=3){
    const points=[i,i+1,i+2].map(k=>displace(a.getX(k),a.getY(k),a.getZ(k)))
    let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])))
    const alignment=Math.abs(normal[1])>.72?1:Math.abs(normal[0])>.61?0:2
    const ns=points.map(p=>unit(add(normal,mult(p,.77))))
    const col=normal[1]>.58&&seed%4===0?0xa3a772:0xece9dd
    const uv=points.map(([x,y,z])=>[(alignment===0?z:x)*.81,(alignment===1?z:y)*.84])
    g.face(points,M.rock,col,{uv,normal:ns,ao:points.map(p=>.28+.7*smooth(-.19,.63,p[1]))})
  }
  sphere.dispose()
}
export function plantWorld(world) {
  const {land,stage,collision}=world,r=random(29434)
  const firs=[],oaks=[],rock=[]
  const distant=conifer=>[0,1,2].map(i=>stage.batch(farTree(conifer,i),{range:conifer?1830:1260,cut:true,shadow:2,near:111,tree:true}))
  const distantFir=distant(true),distantOak=distant(false)
  for(let j=0;j<4;j++){
    firs.push(specimen(world,'Fir '+j,1023+j*79,true))
    oaks.push(specimen(world,'Copper beech '+j,9012+j*1512,false))
  }
  for(let i=0;i<7;i++)rock.push(world.kit('Granite '+i,g=>boulder(g,i*173),{lod:43,range:360,shadow:1}))
  const trees=world.trees=[]
  function tree(x,z,kind=0,scale=1,solid=true,farOnly=false,girth=1,stretch=1) {
    const y=land.raw(x,z)
    const fir=kind===0
    const s=r(.76,1.11)*scale*girth, h=scale*r(.91,1.17)*stretch
    const col=r.pick(fir?FIR:kind===1?GREEN:GOLD)
    const a=r(0,TAU)
    if(!farOnly){
      world.put(r.pick(fir?firs:oaks),x,y-.27,z,a,col,s,h)
      if(solid)collision.circle(x,z,(fir?.265:.44)*s,y-1,7*h,'tree')
      trees.push([x,z,kind,s])
    }
    const variety=Math.abs(Math.floor(14.93*x-47.08*z))%3
    world.put((fir?distantFir:distantOak)[variety],x,y-.27,z,a,col,s,h)
  }
  function stone(x,z,s,h=s,d=s,solid=false){
    const y=land.raw(x,z)
    const col=r.pick([0xada392,0xdbd5c6,0xccbbb0,0xcac8be,0xaea99b,0x9c9f9e,0xfff5dc])
    const shape=r.pick(rock),yaw=r(0,PI)
    let sink=.213
    if(solid){
      // Keep talus away from the tracks and let the large limestone formations
      // handle the steeper slopes. Random calls stay in the same sequence.
      const grade=land.slope(x,z,1.61)
      if(grade>1.152)return
      const c=cos(yaw),t=sin(yaw)
      for(let i=0;i<12;i++){
        const u=cos(i*PI/6)*(s+.381),v=sin(i*PI/6)*(d+.381)
        const a=x+c*u+t*v,b=z-t*u+c*v
        if(land.type(a,b,0)+land.type(a,b,1)>.015)return
      }
      sink=.259+.153*grade
      collision.circle(x,z,.777*Math.min(s,d),y-h,h*1.684,'rock')
    }
    world.put(shape,x,y-h*sink,z,yaw,col,s,h,d)
    if(h>.218)land.bedrock(x,z,s*.879,d*.892,yaw)
  }
  // Hero trees: their trunks and negative spaces frame the road and silhouette.
  for(const [x,z,k,s,girth,stretch] of [[-6.87,155.7,2,1.18,.847,1.176],[9.64,155.1,0,1.21],[-14.8,149.1,0,1.27],[14.45,147,2,1.08],[-14.2,143.6,0,.81],[21.24,141,0,1.32],[-18.63,145,0,1.49],[22.7,136.7,0,1.12],[16.14,124,1,.66],[-19.1,130,2,1.09],[-10.5,126,1,.51],[-21.4,111,0,1.17],[25.02,118,0,.91],[-13.21,107,1,1.07],[-18.2,97.82,0,1.26],[9.61,103.21,2,.73],[31,88,1,1.12],[19,80,2,.94],[-24.1,84.7,1,1.01],[13.61,89.18,0,.97],[-21.13,139.17,0,1.89],[18.79,148.41,0,1.28],[-16.2,147.4,0,1.67],[-8.33,135.4,0,.8],[12.4,99.51,0,.8],[-7.4,161.7,0,.93],[-12.45,73.96,2,.67]])tree(x,z,k,s,true,false,girth,stretch)
  for(const [x,z,k,s] of [[-18,12,2,.84],[12,11,1,.91],[-16,-10,1,.66],[-37,-36,2,.73],[-54,-37,1,.72],[16,-40,2,.81],[51,-41,1,.68],[-6,-84,1,1.06],[60,16,2,.82],[15,23,1,.61],[41,-5,1,.53],[-10.1,-73,2,.7],[-10.1,-62,1,.61],[6.7,-28.6,0,1.03],[-56,20,0,.81]]) {
    if(!collision.blocked(x,z,.8))tree(x,z,k,s)
  }
  const protectedPlot=(x,z)=>z< -221&&vigil.some(q=>Math.abs(q.x-x)<3.28&&Math.abs(q.z-z)<3.28)||
    land.bridge(x,z,1.928)===atlas.highBridge||
    Math.abs(x-17)<22.617&&Math.abs(z+406)<23.26||Math.abs(x-17)<8.861&&Math.abs(z+430.57)<7.613||
    Math.abs(x-163)<14&&Math.abs(z+48)<14||
    Math.abs(x-258)<10&&Math.abs(z+37)<9||Math.abs(x+230)<10&&Math.abs(z+156)<9||Math.abs(x+127)<9&&Math.abs(z-209)<10
  for(let i=0;i<56000;i++){
    const x=r(-540,540),z=r(-536,531)
    if(Math.abs(x)<81&&z>-105&&z<41)continue
    if(protectedPlot(x,z)||z>56&&z<177&&Math.abs(x)<20)continue
    if(land.type(x,z,0)>.015||land.type(x,z,1)>.015)continue
    const forest=land.type(x,z,2)
    if(!r.chance(.016+forest*.378))continue
    const y=land.raw(x,z)
    if(y<1.52||land.slope(x,z,2)>1.61||collision.blocked(x,z,1.42,y,4))continue
    const canopy=y<28?.59:y<56?.835:.949
    const k=r.chance(canopy)?0:r.chance(.41)?2:1
    tree(x,z,k,r(.52,1.55))
  }
  for(let i=0;i<32300;i++){
    let a=r(0,TAU),d=r(479,1810)
    const x=cos(a)*d,z=sin(a)*d
    if(Math.abs(x)<533&&Math.abs(z)<527)continue
    const h=land.raw(x,z)
    if(h<2||h>232+r(-36,35)||land.slope(x,z,7)>.99||r.chance(.43))continue
    tree(x,z,0,r(.66,1.94),false,true)
  }
  for(let j=0;j<3260;j++){
    const x=r(-466,466),z=r(-431,428)
    if(protectedPlot(x,z)||Math.abs(x)<83&&z>-108&&z<41)continue
    const y=land.raw(x,z),slope=land.slope(x,z,1.34)
    if(y<-.9||land.type(x,z,0)+land.type(x,z,1)>.001)continue
    const tall=slope>.49
    if(!tall&&!r.chance(.28))continue
    const s=r(.4,tall?5.7:2.4)
    if(collision.blocked(x,z,s))continue
    stone(x,z,s,s*r(.51,1.43),s*r(.87,1.58),s>1.)
  }
  for(let i=0;i<520;i++){
    const x=r(-282,298),z=r(-41,133),y=land.raw(x,z)
    if(y>4.51||y<-.87||land.bridge(x,z,2)||land.landing(x,z,4))continue
    for(let k=0;k<4;k++)stone(x+r(-2,2),z+r(-1.6,1.6),r(.28,1.84),r(.37,1.72),r(.22,1.8))
  }
  // Exposed beds beneath the walls, descending into the river.
  for(let k=0;k<79;k++){
    const x=r(-81,82),z=r(30,44)
    if(Math.abs(x)<7||land.type(x,z,0)>.14||land.raw(x,z)>6.3)continue
    stone(x,z,r(1.77,4.75),r(.87,3.77),r(1.2,3.26))
  }
  for(let k=0;k<47;k++){
    const x=r(11.5,56.6),z=r(-31,-22)
    if(land.raw(x,z)>9)stone(x,z,r(1.8,4.4),r(2.49,7.29),r(2.,4.12))
  }
  for(let i=0;i<91;i++){
    const x=r.pick([-1,1])*r(4.96,13.67),z=r(140,176)
    if(land.type(x,z,0)<.06)stone(x,z,r(.18,1.34),r(.13,1.),r(.21,1.11))
  }
  geology(world,protectedPlot)
  world.tree=tree;world.stone=stone
}

function tuft(g,mat,h,w,seed) {
  const r=random(541+seed*545)
  const nums=g.detail?(mat===M.herb?7:mat===M.fern?5:4):2
  for(let k=0;k<nums;k++){
    const a=k*(g.detail?2.37:PI/2)
    const t=r(.67,1.16)
    const reach=r(.044,.28)
    const width=w*t*(mat===M.sprig?1.183:1)
    const dir=mat===M.herb||mat===M.fern?r(.13,.42):r(.04,.16)
    card(g,[cos(a)*reach,-.084,sin(a)*reach],[cos(a)*dir,h*t,sin(a)*dir],[sin(a)*width,0,-cos(a)*width],mat,0xffffed,
      {ao:.33,n:[cos(a)*.54,.82,sin(a)*.54],wind:r(.41,.88)})
  }
  if(!g.detail||mat!==M.sprig)return
  // Near field individual blades arc outwards from the root.
  for(let i=0;i<43;i++){
    const a=r(0,TAU),b=r(0,TAU),hh=h*r(.23,.816)
    const p=[cos(a)*r(.036,.684),-.022,sin(a)*r(.04,.673)]
    const br=r(.003,.012)
    const right=[sin(a)*br,0,cos(a)*br]
    const tip=[cos(b)*hh*.41,hh,sin(b)*hh*.42]
    const mid=add(p,[tip[0]*.29,hh*.66,tip[2]*.31])
    const pts=[sub(p,right),add(p,right),add(mid,mult(right,.57)),sub(mid,mult(right,.57))]
    const n=[cos(b)*.772,.61,sin(b)*.772]
    const color=r.pick([0xb8af58,0xb2ab5a,0xa2aa51,0xc8c671])
    const uv=Array(4).fill([p[0],p[2]])
    g.face(pts,M.blade,color,{uv,normal:n,ao:[.17,.17,.68,.68],wind:[0,0,.23,.23]})
    g.face([pts[3],pts[2],add(tip,p)],M.blade,color,{uv,normal:n,ao:[.68,.68,1],wind:[.23,.23,.61]})
  }
}
function scatter(g) {
  const r=random(746)
  for(let j=0;j<(g.detail?12:5);j++){
    const x=r(-.62,.61),z=r(-.58,.49),s=r(.019,.094)
    g.ellipsoid(x,.016,z,s,s*r(.33,.76),s*r(.67,1.58),M.rock,r.pick([0x928880,0xd3cdb2,0xbfae94,0xb2a498]),5,3,.27)
  }
}
function leaves(g) {
  const r=random(815)
  for(let i=0;i<8;i++){
    const a=r(-.41,.41),b=r(-.45,.35)
    const d=r(.33,.79)
    g.face([[a-d,.009,b],[a,.011,b+d],[a+d,.012,b],[a,.011,b-d]],M.litter,r.pick([0xc6ad83,0xffd484,0xd59e6b]),{uv:[[0,0],[1,0],[1,1],[0,1]]})
  }
}
// A bounded, deterministic pool follows the player. Only the incoming 9m
// strips are reseeded when crossing a cell edge on horseback.
export class Meadow {
  constructor(world) {
    this.world=world
    this.tiles=new Map()
    this.items=[]
    const kit=(name,mat,h,w,range,lod)=>world.kit(name,g=>tuft(g,mat,h,w,mat),{cut:true,range,lod,shadow:0})
    this.sprig=kit('Orchard grass',M.sprig,.581,.732,44,12)
    this.wild=kit('Fireweed',M.flowers,.57,.46,39,13)
    this.ferns=kit('Bracken',M.fern,.71,.61,55,22)
    this.herb=kit('Shrubs',M.herb,1.268,.79,70,23)
    this.reed=kit('Cattails',M.reed,1.03,.72,64,19)
    this.wheat=kit('Barley',M.sheaf,.94,.62,103,22)
    this.stones=world.kit('Gravel',scatter,{lod:6,range:19,shadow:-1})
    this.leaves=world.kit('Dry leaves',leaves,{cut:true,range:26,shadow:-1})
    this.fungi=[0,1,2].map(i=>world.kit('Autumn caps '+i,g=>mycelium(g,i*2863),{range:12,lod:4.2,shadow:0}))
    this.windfall=[0,1].map(i=>world.kit('Leaf litter '+i,g=>groundfall(g,i*5269),{range:14,lod:5.6,cut:true,shadow:-1}))
    this.batches=[...this.fungi,...this.windfall,this.sprig,this.wild,this.ferns,this.herb,this.reed,this.stones,this.leaves,this.wheat]
    this.reserve=[]
    this.visible=new Set()
  }
  makeCell(i,j){
    const x=i*9,z=j*9
    const list=[]
    const r=random((i+481)*2150747+(j+792)*2747377)
    const {land,collision}=this.world
    const put=(kind,x,y,z,col,scale,h=scale)=>{
      const rot=r(0,TAU)
      const i=land.scatterAt(x,z)
      const cover=land.carpet[i]/255
      const rocky=land.stone[i]/255
      if(rocky>.378)return
      if(kind===this.sprig||kind===this.herb||kind===this.wild){
        const t=1.-.874*smooth(.035,.698,cover)-rocky*.683
        if(t<.16)return
        h*=t
        scale*=.66+.34*t
      }
      const item=this.reserve.pop()||{world:pose(),sphere:new Sphere(),color:[1,1,1],visible:true,skin:0}
      item.batch=kind
      const u=cos(rot),v=sin(rot)
      item.world.set(u*scale,0,v*scale,x,0,h,0,y,-v*scale,0,u*scale,z,0,0,0,1)
      item.color[0]=(col>>16&255)/255;item.color[1]=(col>>8&255)/255;item.color[2]=(col&255)/255
      item.sphere.center.set(x,y+h*.26,z)
      item.sphere.radius=Math.max(1,scale)
      list.push(item)
    }
    for(let k=0;k<349;k++){
      const a=x+r()*9,b=z+r()*9
      const h=land.raw(a,b)
      if(h<-.18||land.bridge(a,b,.5)||land.landing(a,b,.27))continue
      if(Math.abs(a-163)<2.98&&Math.abs(b+49)<11.233)continue
      const road=Math.max(land.type(a,b,0),land.type(a,b,1)),density=land.type(a,b,2)
      const cold=winter(h,b)
      const scalar=land.type(a,b,3)
      if(cold>.3&&r.chance(cold)){
        if(road<.52&&k<18&&land.slope(a,b)<.97){
          if(k<3)put(this.stones,a,h,b,0xe6e6e2,r(.429,1.117))
          else if(k<8)put(this.sprig,a,h-.076,b,0xb79969,r(.37,.637),r(.29,.646))
        }
        continue
      }
      const town=scalar>.68&&h>5.48
      const grain=sin(a*.85+b*.23)*.31+sin(b*1.16-a*.51)*.26+cos(a*.21+b*.86)*.22
      const height=sat(.58+grain*.43-.61*road)
      if(road>.65||town){
        if(k>77||land.slope(a,b)>.2)continue
        if(r.chance(town?.02:.087))put(this.leaves,a,h+.006,b,0xeec183,r(.46,1.28))
        else if(r.chance(town?.023:.11))put(this.stones,a,h,b,0xe6ddc6,r(.23,.54))
        if(town&&!road&&r.chance(.13))put(this.sprig,a,h,b,0xa2a56a,r(.31,.61))
        continue
      }
      if(land.slope(a,b)>.87||h>113)continue
      if(road>.29&&r.chance(.15))put(this.stones,a,h,b,0xd6c7b2,r(.37,.97))
      if(h<.63){
        if(k<61)put(this.reed,a,h,b,0xb2ad6a,r(.67,1.24))
        continue
      }
      if(density>.52&&k<21)put(this.ferns,a,h,b,r.pick(GREEN),r(.42,1.37))
      else if(k<6&&r.chance(.41)&&road<.03)put(this.herb,a,h,b,r.pick(GREEN),r(.46,1.36))
      else if(k<42&&grain>.077&&r.chance(.54))put(this.wild,a,h,b,r.pick([0xffeadd,0xffd798,0xe1cdeb,0xff7348]),r(.61,1.32))
      else if(Math.abs(a-96)<11&&Math.abs(b-113)<10||Math.abs(a+103)<10&&Math.abs(b-133)<9)
        put(this.wheat,a,h,b,0xf7dcaa,r(.91,1.34))
      else if(k<325&&r.chance(.619*(1.-road*.934))){
        const col=r.pick(grain>0?[0xbac575,0xc3cf84,0xe4db95,0xf3d99c,0xb6c676]:[0x8fa665,0x9cab6c,0xa7b078,0xeac575])
        put(this.sprig,a,h,b,col,r(.78,1.19),r(.32,.769)+height*.81-density*.17)
      }
    }
    for(let k=0;k<172;k++){
      const a=x+r()*9,b=z+r()*9
      const idx=land.scatterAt(a,b)
      if(land.carpet[idx]<62||land.stone[idx]>.15*255)continue
      if(land.type(a,b,3)>.37||land.type(a,b,1)+land.type(a,b,0)>.02)continue
      if(land.slope(a,b)>.782)continue
      const amount=land.carpet[idx]/255
      if(!r.chance(.173+.48*amount))continue
      const h=land.raw(a,b)
      if(h<1.12||land.type(a,b,2)<.08||winter(h,b)>.463)continue
      put(r.pick(this.windfall),a,h,b,r.pick([0xe5c195,0xc59873,0xead6b4,0xeaced3]),r(.826,1.274))
      if(k<42&&r.chance(.289)&&!collision.blocked(a,b,.48))
        put(r.pick(this.fungi),a,h,b,0xfff3ea,r(.764,1.497))
    }
    return list
  }
  update(x,z){
    const a=Math.floor(x/9), b=Math.floor(z/9)
    if(this.a===a&&this.b===b)return
    this.a=a;this.b=b
    const wanted=this.visible
    wanted.clear()
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)if(i*i+j*j<33)wanted.add((i+a+1000)*2000+j+b+1000)
    for(const [id,items] of this.tiles)if(!wanted.has(id)){
      this.reserve.push(...items);this.tiles.delete(id)
    }
    for(const batch of this.batches)batch.items.length=0
    for(const id of wanted) {
      let list=this.tiles.get(id)
      if(!list){
        list=this.makeCell(Math.floor(id/2000)-1000,id%2000-1000)
        this.tiles.set(id,list)
      }
      for(const obj of list)obj.batch.items.push(obj)
    }
  }
}
