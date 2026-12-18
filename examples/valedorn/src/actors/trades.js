import {Euler,Matrix4} from 'three'
import {PI,TAU,V,cos,sin,smooth} from '../math.js'
import {M} from '../world/builder.js'
import {sampleGear} from '../world/outfitters.js'
import {sampleWare} from '../world/wares.js'

function toolMesh(g,style,extra){
  if(!extra){
    sampleGear(g,style)
    sampleWare(g,style)
  }else if(style===0){
    g.rod([0,-.146,0],[0,.074,0],.019,M.lime,0xe3d3bc,8,.014)
    g.ellipsoid(0,-.144,0,.026,.031,.026,M.lime,0xd6c5a8,9,4)
  }else if(style===7){
    g.rod([0,-.124,0],[0,.137,0],.012,M.iron,0x98938f,6)
    g.drum(0,-.023,0,.016,.098,M.leather,0x623123,7)
  }else{
    g.ellipsoid(0,-.013,0,.057,.022,.062,M.linen,0xceaf84,10,5)
    g.ellipsoid(-.033,-.042,-.036,.026,.051,.024,M.linen,0xe8c8a8,8,4)
  }
}

export function tradeProps(world,style){
  const tools=[]
  for(let i=0;i<([0,1,7,10].includes(style)?2:1);i++){
    const mesh=world.kit('Hand tool '+style+'/'+i,g=>toolMesh(g,style,i),{range:22,dynamic:true,shadow:0})
    const item=world.put(mesh,0,-3,0)
    tools.push({item,k:(style===0)!==Boolean(i)?'L':'R',pos:new Matrix4()})
  }
  let yarn
  if(style===6){
    // A length of unspun wool hangs from the spindle to the left palm.
    const thread=world.kit('Wool on distaff',g=>{
      const p=u=>[u,-.036*sin(u*PI),.002*sin(u*TAU)]
      for(let i=0;i<10;i++)g.rod(p(i/10),p((i+1)/10),.004,M.linen,0xe48f4b,5)
    },{range:13,dynamic:true,shadow:0})
    yarn=world.put(thread,0,-3,0)
  }
  return {tools,style,attend:0,focus:0,gesture:0,right:V(),left:V(),yarn}
}

const euler=new Euler(),actual=V()
const place=(tool,w=0,tilt=0,angle=0)=>tool.pos.makeRotationFromEuler(euler.set(w,angle,tilt,'YXZ'))

export function occupation(work,m,t){
  const {tools:[prop,other],style:k,right:R,left:L}=work
  const a=t+m.seed
  const offer=work.attend=Math.max(m.watch||0,m.selling||0,m.line?1:0)
  const active=1.-offer*.809
  const stroke=sin(a*3.6)
  const rise=.5+.5*sin(a*1.733)
  const show=work.gesture=.5+.5*cos(a*2.236)
  const hold=offer*(.63+.37*sin(t*3.176))
  const lift=hold*.135+.018*sin(a*2.33)
  const z=-.342-.116*hold
  work.focus=active*(.7+.3*cos(a*1.233))
  R.set(.178,1.207+lift,z)
  L.set(-.19,1.123+.084*rise,z+.057)
  work.drop=0
  if(k===0){
    // The pestle follows the inside of Mara's small stone cup.
    const theta=a*4.293
    const x=-.095+.025*cos(a*1.376),y=1.198+lift
    L.set(x,y,z)
    const off=.021*active
    R.set(x+.168+off*sin(theta),y+.143+.019*active*sin(theta*2),z+off*cos(theta))
    place(prop)
    place(other,.116*cos(theta),-.677-.029*stroke)
  }else if(k===1||k===7){
    // Wipe towards the point, then turn the blade over.
    const y=R.y=1.188+lift+.063*rise
    R.x=.157+.048*sin(a*1.362)
    const travel=k===7?(a*1.16)%1:.5+.5*stroke
    const sweep=smooth(.048,.781,travel)*(k===7?1-smooth(.79,1,travel):1)
    const gap=.183+.195*sweep
    const theta=.097+.17*offer
    place(prop,.131+show*.621,-theta)
    L.set(R.x-gap,y+gap*sin(theta)+.04,z-.012+active*.023*cos(a*3.6))
    if(k===7){
      L.y-=.06-.094*sin(travel*TAU)
      place(other,.382,-.412)
    }else place(other,stroke*.294,-theta)
  }else if(k===2){
    R.set(.134,1.289+.074*show+lift,z)
    place(prop,.139*stroke,.412*active*sin(a*1.364),.474*cos(a*1.721))
    L.set(-.088-.139*offer,1.146+lift+.042*rise,z+.037+.018*stroke)
  }else if(k===3){
    // A short toss follows a ballistic arc until the catching hand rises.
    const duration=.548,offset=a%3.84-.785
    const toss=Math.max(0,Math.min(duration,offset))
    const tossWeight=1-smooth(.58,1.,offer)
    const flick=smooth(-.27,-.024,offset)*(1-smooth(-.011,.19,offset))
    const catchUp=smooth(.29,.531,offset)*(1-smooth(.561,.847,offset))
    const value=tossWeight*(flick+catchUp)
    work.drop=tossWeight*4.905*toss*(duration-toss)+.067*tossWeight*sin(PI*toss/duration)
    R.set(.203,1.128+lift+.095*value,z-.033)
    place(prop,.127*stroke,0,toss/duration*TAU)
    work.focus*=1.-value
  }else if(k===4){
    R.set(.122,1.249+lift+.029*show,z)
    L.set(-.114-.125*show,1.151+lift+.15*rise,z+.067*stroke)
    place(prop,.18*sin(a*1.715),1.27+.324*rise,stroke*.286)
  }else if(k===5){
    R.set(.115+.023*show,1.129+lift+.078*rise,z)
    L.set(R.x-.223, R.y+.021*stroke,z-.021)
    place(prop,.343*active,.043*stroke,.089*show)
  }else if(k===6){
    R.set(.119,1.142+.073*show+lift,z)
    L.set(-.171-.111*rise,1.189+.359*rise+lift,z+.038)
    place(prop,.056,.113*stroke,a*6.481)
  }else if(k===8){
    R.set(.164,1.317+lift+.087*stroke,z+.016)
    L.set(-.113-.045*show,1.043+lift+.123*rise,z)
    place(prop,.079*stroke,.137*sin(a*3.6-.319),.287*cos(a*1.86))
  }else if(k===9){
    R.x=.216
    L.set(-.104,1.207+lift+.053*show,z+.013*stroke)
    place(prop,1.046*stroke,-.142*show,.041)
  }else if(k===10){
    R.x=.118
    L.set(.059,1.322+lift+.024*stroke,z+.036*sin(a*3.341))
    place(prop,.147*stroke,.029,.196*stroke)
    place(other,.58*stroke,-.267)
  }else if(k===11){
    R.set(.196,1.403+lift+.059*rise,z+.052)
    place(prop,.077*sin(a*2.311),.194*sin(a*2.016),-.272+.642*show)
    L.set(-.195,1.181+.19*rise,z-.043)
  }
}

export function handsAtWork(rig,m,grasp){
  const work=rig.work,w=(1.-(m.brace||0))*(1.-(m.wave||0))
  grasp(rig,'R',work.right,w)
  const free=[3,4,6,8,11].includes(work.style)
  grasp(rig,'L',work.left,w*(free?.638:1))
  for(const tool of work.tools){
    const {k,pos}=tool
    const joint=rig.by['hand.'+k]
    joint.updateWorldMatrix(true,false)
    actual.set(k==='R'?.004:-.004,-.067,-.033).applyMatrix4(joint.matrixWorld)
    if(work.drop>0)actual.y+=work.drop
    pos.setPosition(actual)
  }
}

const tangent=V(),vertical=V(),depth=V(),palm=V(-.004,-.067,-.033)
export function carryTools(rig){
  for(const {pos,item} of rig.work.tools){
    item.visible=rig.item.visible
    if(!item.visible)continue
    item.world.multiplyMatrices(rig.item.world,pos)
    item.sphere.center.setFromMatrixPosition(item.world)
    item.sphere.radius=.612
    item.fade=rig.item.fade
  }
  const {yarn,tools}=rig.work
  if(!yarn)return
  yarn.visible=rig.item.visible
  if(!yarn.visible)return
  const spool=tools[0].item
  actual.set(0,.151,0).applyMatrix4(spool.world)
  rig.point('hand.L',tangent,palm).sub(actual)
  depth.crossVectors(tangent,vertical.set(0,1,0)).normalize()
  vertical.crossVectors(depth,tangent).normalize()
  yarn.world.makeBasis(tangent,vertical,depth).setPosition(actual)
  yarn.sphere.center.copy(actual).addScaledVector(tangent,.5)
  yarn.sphere.radius=.528
  yarn.fade=rig.item.fade
}
