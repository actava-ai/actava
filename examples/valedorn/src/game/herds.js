import {TAU,PI,cos,sin,dist,facing,wrap,clamp,lerp,damp,smooth,hypot,random} from '../math.js'
import {actor,move,localGround,walkable} from './motor.js'

export const species=['Stag','Hind','Ram','Ewe','Hen']
const wool=[0xd2baa3,0xe3d7c1,0xfffbe9,0xe2dace,0xb9ada5]
const plumes=[0xe5a977,0xffedd1,0xa79279,0x645b57,0xe1cdac,0xffd6ab]
const fallow=[0xc3a085,0xffdfba,0xf6e6c7,0xfff7ef,0xfec784]
const groups=[
  ['sheep',144.12,162.87,8,4.91,5.12],
  ['sheep',-97.6,153.2,4,7.19,4.66],
  ['deer',101,-176,5,9.66,6.57],
  ['deer',-27.8,113.92,3,4.81,6.39],
  ['deer',-66.3,-139.15,4,6.41,6.11],
  ['deer',188,89.1,3,8.31,4.58],
  ['deer',-27.93,297,4,7.21,6.46],
  ['fowl',-84,137.69,6,5.17,3.38],
  ['fowl',69.24,100.2,4,5.61,4.22],
  ['fowl',151,150,5,5.44,3.16],
  ['fowl',2.52,15.49,4,3.64,2.86],
  ['fowl',-47.77,13.13,4,4.77,3.16]
]
const directions=[0,-.479,.479,-.946,.946,-1.46,1.46,2.11,-2.11,PI]
function walk(world,m,x,z){
  if(m.pen&&(Math.abs(x-m.home.x)>m.home.w||Math.abs(z-m.home.z)>m.home.d))return false
  const {land}=world
  return walkable(land,x,z)&&land.floor(x,z)>.39&&land.slope(x,z)<(m.deer?.728:.554)&&!world.collision.blocked(x,z,m.radius+.045)
}

export function herds(game){
  const {world}=game
  const all=game.animals=[]
  const r=random(5512)
  for(const [type,x,z,count,w,d] of groups){
    const home={x,z,w,d,alert:0}
    const sheep=type==='sheep',deer=type==='deer',pen=sheep&&x>0
    for(let i=0;i<count;i++){
      const model=deer?i===0?'Stag':'Hind':sheep?i===0?'Ram':'Ewe':'Hen'
      const size=deer?i===0?1.:r(.74,.936):sheep?i===0?1.:r(.769,.963):r(.813,1.079)
      const m=actor(world.land,'animal',x,z,r(0,TAU),{
        home,pen,deer,sheep,fowl:!sheep&&!deer,model,scale:size,
        radius:(deer?.415:sheep?.387:.176)*size,
        color:r.pick(deer?fallow:sheep?wool:plumes),
        id:all.length,seed:r(0,86),phase:r(),wait:r(.57,7.054),flee:0,look:0,graze:r()>.25?1:0,
        goal:null,cool:r(1.17,8.173),step:0,think:0,heading:0,stall:0
      })
      // Place the animals individually, without overlaps or dependence on the
      // order in which the player first reaches the pasture.
      for(let j=0;j<93;j++){
        const px=x+r(-w,w),pz=z+r(-d,d)
        if(!walk(world,m,px,pz)||all.some(n=>hypot(n.x-px,n.z-pz)<(n.radius+m.radius)*1.96))continue
        if(!m.fowl&&world.land.type(px,pz,0)+world.land.type(px,pz,1)>.436)continue
        m.x=px;m.z=pz;m.y=world.land.floor(px,pz);m.heading=m.yaw
        all.push(m)
        break
      }
    }
  }
  const tickAnimal=(m,dt)=>{
    let range=dist(m,game.player)
    if(range>126)return
    const p=game.player,h=game.horse,near=dist(m,h)
    const threat=near<range?h:p
    range=Math.min(near,range)
    const moving=threat.speed
    const vigilance=m.deer?8.62+moving*.79:m.sheep?1.78+moving*.307:1.34+moving*.239
    const alert=range<vigilance&&Math.abs(threat.y-m.y)<5.59
    if(alert&&m.flee===0){
      m.flee=m.deer?r(2.14,3.27):m.sheep?r(.647,1.46):r(.517,1.094)
      if(m.deer)m.home.alert=game.visualTime+1.768
      m.goal=null;m.think=0
      if(m.cool<2&&!m.deer){
        game.emit(m.fowl?'cluck':'bleat',m)
        m.cool=r(5.78,17.)
      }
    }
    if(m.home.alert>game.visualTime&&m.flee<.077)m.flee=1.195
    m.flee=Math.max(0,m.flee-dt)
    const running=m.flee>0
    const home=dist(m,m.home)
    m.cool-=dt;m.wait-=dt;m.think-=dt
    const t=game.visualTime+m.seed
    if(m.cool<0&&range<16.9&&!m.deer){
      if(m.fowl||m.sheep&&r()<.66)game.emit(m.fowl?'cluck':'bleat',m)
      m.cool=r(11.,29.)
    }
    const curious=!running&&range<vigilance*1.71
    const look=curious?clamp(wrap(facing(m,threat)-m.yaw),-.814,.814):sin(t*1.261)*.32
    m.look=damp(m.look,look,4.673,dt)
    const graze=!curious&&!running&&!m.goal&&m.wait>0&&sin(t*.841)>.011
    m.graze=damp(m.graze,Number(graze),graze?2.7:6.18,dt)
    if(!running&&!m.goal&&(m.wait<=0||home>Math.max(m.home.w,m.home.d)*1.63)){
      for(let j=0;j<6;j++){
        const x=m.home.x+r(-m.home.w,m.home.w)
        const z=m.home.z+r(-m.home.d,m.home.d)
        if(!walk(world,m,x,z))continue
        m.goal={x,z}
        break
      }
      m.wait=r(4.377,12.82)
      m.think=0
    }
    if(m.goal&&(dist(m,m.goal)<.53||m.wait< -5)){
      m.goal=null;m.wait=r(1.713,8.394)
    }
    if(m.think<=0){
      const aimed=running?wrap(facing(m,threat)+PI+.214*sin(m.seed)):m.goal?facing(m,m.goal):m.yaw
      let dx=-sin(aimed),dz=-cos(aimed)
      if(home>17&&running){dx+=(m.home.x-m.x)*.037;dz+=(m.home.z-m.z)*.037}
      for(const n of all){
        const nx=m.x-n.x,nz=m.z-n.z
        if(n===m||Math.abs(nx)>1.5||Math.abs(nz)>1.5)continue
        const d=hypot(nx,nz)
        const avoid=m.radius+n.radius+.432
        if(d<avoid){const v=(avoid-d)*3.73/(d+.001);dx+=nx*v;dz+=nz*v}
      }
      const bias=Math.atan2(-dx,-dz)
      const feel=running?m.deer?2.679:1.014:.716
      m.hasRoom=false
      for(const drift of directions){
        const a=bias+drift*(m.id%2?1:-1)
        let pass=true
        for(let d=feel;d>.09;d-=.578)if(!walk(world,m,m.x-sin(a)*d,m.z-cos(a)*d)){pass=false;break}
        if(pass){m.hasRoom=true;m.heading=a;break}
      }
      m.think=r(.113,.228)
    }
    const active=(running||!!m.goal)&&m.hasRoom
    const speed=running?(m.deer?6.998:m.fowl?2.944:2.587):(m.deer?1.209:m.fowl?.592:.768)
    const turning=clamp(wrap(m.heading-m.yaw),-dt*8.62,dt*8.62)
    if(active)m.yaw=wrap(m.yaw+turning)
    const moveTo=active?speed*Math.max(.0,cos(m.heading-m.yaw)):0
    m.speed=damp(m.speed,moveTo,running?12.24:7.51,dt)
    const dx=-sin(m.yaw)*m.speed*dt,dz=-cos(m.yaw)*m.speed*dt
    let travel=0
    if(walk(world,m,m.x+dx,m.z+dz))travel=move(world,m,dx,dz,m.radius,m.deer?1.61:m.fowl?.49:.957)
    else{m.think=0;m.speed*=.35}
    m.y=world.land.floor(m.x,m.z)
    m.moving=damp(m.moving,smooth(.018,.48,travel/dt),10,dt)
    const stride=(m.fowl?.308:m.deer?1.32:.96)*m.scale*(1.+.85*smooth(.83,5.68,m.speed))
    const prev=m.phase
    m.phase=(m.phase+travel/stride)%1
    if(prev>m.phase&&running&&!m.fowl&&range<17)game.emit('rustle',m)
    const lng=(m.fowl?.093:m.deer?.424:.33)*m.scale
    const pitch=Math.atan((localGround(world.land,m,0,-lng)-localGround(world.land,m,0,lng))/(2*lng))
    m.pitch=damp(m.pitch,clamp(pitch,-.47,.47),11.7,dt)
  }
  let index=0
  game.updateHerds=dt=>{
    index=(index+1)%4
    for(const m of all){
      const far=dist(m,game.player)>62
      if(far&&m.id%4!==index)continue
      tickAnimal(m,far?dt*4:dt)
    }
  }
}
