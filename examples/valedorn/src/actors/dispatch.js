// The courier's letter is a single prop. Its location follows the saved visit,
// so there can never be two letters in circulation.
import {Euler,Matrix4} from 'three'
import {PI,TAU,V,sin,cos} from '../math.js'
import {M} from '../world/builder.js'
import {counterHeight} from '../world/wares.js'
import {CARRIED,WAITING,DELIVERED} from '../game/society.js'
import {runners} from '../voice/people.js'

const linen=0xffe3ac,thread=0xe3b055,ribbon=0x205263
function seal(b,x,y,z){
  b.drum(x,y,z,.034,.012,M.wax,0xaf2421,13,.029)
  b.drum(x,y+.006,z,.022,.002,M.wax,0x6b1016,12)
  for(const side of [-1,1]){
    b.rod([x,y+.009,z+.01],[x+side*.011,y+.009,z-.011],.003,M.gilt,thread,5)
  }
}
function letter(b){
  b.block(0,0,0,.237,.01,.163,M.linen,0xe1b47c)
  b.block(0,.005,0,.235,.006,.161,M.linen,linen)
  b.face([[-.117,.009,-.08],[0,.011,.031],[.117,.009,-.08]],M.linen,0xf9ecd2)
  b.block(0,.003,0,.019,.023,.167,M.linen,ribbon)
  b.block(0,.003,0,.243,.024,.017,M.linen,ribbon)
  seal(b,0,.021,.008)
}
function loaf(b){
  b.ellipsoid(0,.071,0,.246,.095,.158,M.rye,0xedc696,19,9)
  // A wrapped middle leaves the ends of the bread exposed.
  for(let i=0;i<24;i++){
    const edge=(angle,x)=>[x,.069+.108*sin(angle),.169*cos(angle)]
    const a=i*TAU/24,c=(i+1)*TAU/24
    b.face([edge(a,-.16),edge(a,.16),edge(c,.16),edge(c,-.16)],M.linen,i%4?linen:0xeed5a2)
    for(const x of [-.14,.14])b.rod(edge(a,x),edge(c,x),.007,M.linen,ribbon,6)
    b.rod(edge(a,0),edge(c,0),.006,M.linen,thread,6)
  }
  b.block(0,.179,0,.343,.011,.037,M.linen,ribbon)
  for(const side of [-1,1]){
    const tip=[side*.063,.213,-.017]
    b.rod([0,.187,0],tip,.006,M.linen,thread,5)
    b.rod(tip,[0,.19,.024],.006,M.linen,thread,5)
    b.rod([0,.187,0],[side*.064,.167,.075],.005,M.linen,thread,5)
  }
  seal(b,0,.191,.009)
}
// Vendor positions and both counters are authored in the same stall space.
function counter(g,k,x,y,z,turn){
  const m=g.traders.find(m=>m.trade===k)
  return new Matrix4().makeRotationY(m.home.yaw-PI)
    .setPosition(m.home.x,m.y,m.home.z)
    .multiply(new Matrix4().makeTranslation(x+.088,counterHeight+y,z+.919))
    .multiply(new Matrix4().makeRotationY(turn))
}
const grip=V(.004,-.067,-.033),origin=V(),angles=new Euler()
function place(item,matrix){
  item.visible=true
  item.world.copy(matrix)
  item.sphere.center.setFromMatrixPosition(matrix)
  item.sphere.radius=.42
}
export function parcels(g){
  const make=(name,build)=>{
    const batch=g.world.kit(name,build,{range:29,dynamic:true,shadow:1})
    const item=g.world.put(batch,0,-2,0)
    item.visible=false
    return item
  }
  const note=make('Letter with the apothecary’s seal',letter)
  const bread=make('Bread for the night watch',loaf)
  const atMara=counter(g,0,.787,.01,.302,-.24)
  const atBran=counter(g,5,.465,.284,.012,.079)
  const couriers=g.locals.filter(m=>runners.includes(m.uid))
  return {note,bread,atMara,atBran,couriers}
}
export function carryLetter(g,props){
  const {note,bread,atMara,atBran,couriers}=props
  const {state,carrier}=g.bread
  bread.visible=false;note.visible=false
  if(state===DELIVERED)place(bread,atBran)
  if(state===WAITING){place(note,atMara);note.fade=0}
  if(state!==CARRIED)return
  const m=couriers.find(m=>m.uid===carrier)
  if(!m?.rig?.item.visible||m.asleep)return
  const t=g.visualTime
  m.rig.point('hand.R',origin,grip)
  note.world.makeRotationFromEuler(angles.set(-1.17+.09*sin(t*3.1),m.yaw+.31,.19+.054*sin(t*4.3),'YXZ'))
    .setPosition(origin)
    .multiply(offset)
  place(note,note.world)
  note.fade=m.rig.item.fade
}
const offset=new Matrix4().makeTranslation(-.094,0,-.017)
