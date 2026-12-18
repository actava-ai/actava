import {Euler,Matrix4} from 'three'
import {strikeAt,blank} from '../game/smith.js'
import {M} from '../world/builder.js'
import {V} from '../math.js'
import {oak,gold,band} from '../world/furnishings.js'

const metal=0x958a7c
const reach=.317
export const hammerFace=V(0,-.088,-reach)
const place=V(),twist=new Euler(0,0,0,'YXZ'),tool=V()
function mallet(g){
  g.rod([0,0,.116],[0,0,-.38],.021,M.timber,oak,9,.023)
  for(let i=-2;i<=2;i++){
    const z=i*.031
    g.rod([0,0,z-.015],[0,0,z+.014],.024,M.leather,0x633520,7,.026)
  }
  for(const z of [.081,-.084,-.261])g.rod([0,0,z-.009],[0,0,z+.009],.027,M.gilt,gold,9)
  g.block(0,-.011,-reach,.089,.089,.086,M.dark,metal)
  g.block(0,-.062,-reach,.104,.045,.098,M.iron,metal)
  g.block(0,-.085,-reach,.097,.006,.093,M.steel,0xb4b5b2)
  g.lathe(0,.028,-reach,[[0,.048],[.018,.051],[.046,.037],[.078,.01]],M.iron,metal,7)
  g.rod([0,0,-.361],[0,0,-.371],.032,M.iron,band,7)
}

// Relative to the smith's left palm. The tongs and the heated bar move
// together around the gripped end, even as the smith checks the far edge.
const palm=V(-.301,1.16,-.313)
const stock=V(-.09,blank.y-.021,blank.z).sub(palm)
function tongs(g){
  for(const side of [-1,1]){
    const p=[-.054,side*.027+.025,.061],q=[.097,-.046+.002*side,-.114]
    const r=[.17,-.109-side*.039,-.197],s=[stock.x+.017,stock.y-.023*side,stock.z]
    g.rod(p,q,.013,M.iron,metal,6,.011)
    g.rod(q,r,.016,M.dark,metal,6,.009)
    g.rod(r,s,.012,M.iron,band,6,.014)
    g.rod(s,[s[0]+.036,s[1],s[2]],.016,M.dark,metal,6,.012)
  }
  g.rod([.078,-.046,-.131],[.117,-.046,-.092],.017,M.gilt,gold,7)
  const {x,y,z}=stock
  const rings=[[0,1,1],[.247,1,1],[.481,.986,1.05],[.629,1.,1.],[.729,.992,1.],[.881,.853,1.128],[.977,.789,1.101],[1,.683,.936]]
  const section=[[-1,-.713],[-.841,-1],[.841,-1],[1,-.713],[1,.713],[.841,1],[-.841,1],[-1,.713]]
  function corner(i,j){
    const [t,h,w]=rings[i],[u,v]=section[j%8]
    return [x+t*.359,y+.021*h*v,z+.029*w*u]
  }
  const face=(i,j)=>[rings[i][0],j/8]
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){
    const a=i+1,b=j+1
    g.face([corner(i,j),corner(a,j),corner(a,b),corner(i,b)],M.billet,0xffffff,{
      uv:[face(i,j),face(a,j),face(a,b),face(i,b)]})
  }
  for(const i of [0,rings.length-1])for(let j=0;j<8;j++){
    const t=rings[i][0]
    const pts=[[x+t*.359,y,z],corner(i,j),corner(i,j+1)]
    g.face(i?pts.reverse():pts,M.billet,0xffffff,{uv:[[t,.37],[t-.003,j/8],[t,(j+1)/8]]})
  }
}
export function smithTools(world){
  const make=(name,makeMesh)=>{
    const mesh=world.kit(name,makeMesh,{range:49,dynamic:true,shadow:1})
    return {item:world.put(mesh,0,-3,0),pos:new Matrix4()}
  }
  return {hammer:make('Peening hammer',mallet),iron:make('Embersteel blank',tongs),
    light:world.stage.light(0,0,0,0xff6024,1.12,2.861,false),state:strikeAt(0)}
}

export function drawHammer(rig,t){
  return rig.forge.state=strikeAt(t)
}
export function smithHands(rig,grasp){
  const {hammer,iron,state}=rig.forge
  const {angle,lift,check}=state
  const point=(k,x,y,z,target,a=0,b=0,c=0)=>{
    tool.set(x,y,z)
    grasp(rig,k,tool,1.)
    const joint=rig.by['hand.'+k]
    joint.updateWorldMatrix(true,false)
    place.set(k==='R'?.004:-.004,-.067,-.033).applyMatrix4(joint.matrixWorld)
    target.makeRotationFromEuler(twist.set(a,b,c,'YXZ')).setPosition(place)
  }
  point('R',blank.x+.218*lift+.261*check,blank.y+.088+.495*lift,blank.z+reach+.048*lift+.095*check,
    hammer.pos,angle,.164*lift,-.114*lift)
  point('L',palm.x-.018*check,palm.y+.17*check,palm.z+.016*check,iron.pos,.177*check,-.064*check,.398*check)
}
export function forgedTools(rig){
  const {hammer,iron,state,light}=rig.forge
  for(const {item,pos} of [hammer,iron]){
    item.visible=rig.item.visible
    if(!item.visible)continue
    item.world.multiplyMatrices(rig.item.world,pos)
    item.sphere.center.setFromMatrixPosition(item.world)
    item.sphere.radius=.899
    item.fade=rig.item.fade
  }
  light.power=iron.item.visible?.614+1.193*state.glint:0
  light.position.copy(stock)
  light.position.x+=.231
  light.position.y+=.096
  light.position.applyMatrix4(iron.item.world)
}
