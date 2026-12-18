import {Matrix4,Quaternion,Euler} from 'three'
import {animateDrake} from './ashwing.js'
import {Mantle} from './mantle.js'
import {M} from '../renderer/mesh.js'
import {Sight} from './sight.js'
import {phrasing,delivery} from './diction.js'
import {statuary} from '../court.js'
import {people} from '../game/crowd.js'
import {species} from '../game/herds.js'
import {Rig,readModel} from './rig.js'
import {animateHorse, animatePerson, animateAnimal} from './motion.js'
import {smithTools,forgedTools} from './forging.js'
import {parcels,carryLetter} from './dispatch.js'
import {CARRIED} from '../game/society.js'
import {tradeProps,carryTools} from './trades.js'
import {transferPose} from './saddle.js'
import {color3,dist,V,smooth,clamp} from '../math.js'
const v0=V(),v1=V()
export async function models(){
  const names=[...statuary,'Knight','Osric','Rowan','RowanFar','Ashwing','AshwingFar',...people,...people.map(n=>n+'Street'),...people.map(n=>n+'Far'),...species,...species.map(n=>n+'Far')]
  const all=await Promise.all(names.map(readModel))
  return Object.fromEntries(names.map((k,i)=>[k,all[i]]))
}
export class Company {
  constructor(game,library){
    this.game=game
    this.sight=new Sight(game)
    const {stage}=game.world
    this.hero=new Rig(stage,library.Knight)
    stage.knightBones=this.hero.item.skin
    this.mantle=new Mantle(this.hero)
    this.osric=library.Osric?new Rig(stage,library.Osric,{range:83,shadow:2}):null
    if(this.osric){
      game.king.rig=this.osric
      this.shroud=new Mantle(this.osric,M.raven,game.king.scale)
    }
    this.rowan=new Rig(stage,library.Rowan,{range:185,lod:18,far:library.RowanFar.geo})
    this.drake=new Rig(stage,library.Ashwing,{range:1100,lod:52,far:library.AshwingFar.geo,shadow:2})
    this.others=[]
    this.frame=0
    for(const man of [...game.locals,...game.enemies]){
      const which=man.model||(man.leader?'Orren':man.id%2===0?'Knife':'Wolf')
      const model=library[which]
      if(!model)continue
      const rig=new Rig(stage,model,{people:true,range:102,close:7.96,lod:31,middle:library[which+'Street'].geo,far:library[which+'Far'].geo,shadow:1})
      if(man.tint)rig.item.color=color3(man.tint)
      man.rig=rig
      let lamp
      if(man.sentry&&!man.warden){
        const light=stage.light(0,0,0,0xffac54,0,3.81)
        const item=game.world.put(game.world.furnish.shapes.lantern,0,-1,0)
        lamp={light,item,rotation:new Euler(0,0,0,'YXZ')}
      }
      const cup=man.seated?game.world.put(game.world.inn.cup,0,-1,0):null
      if(cup)rig.cup=new Matrix4()
      if(man.smith)rig.forge=smithTools(game.world)
      if(man.trade!=null)rig.work=tradeProps(game.world,man.trade)
      this.others.push({rig,man,lamp,cup,fresh:true})
    }
    this.dispatch=parcels(game)
    this.animals=game.animals.map(m=>{
      const rig=new Rig(stage,library[m.model],{range:m.fowl?50:106,lod:m.fowl?11:27,far:library[m.model+'Far'].geo,shadow:1})
      rig.item.color=color3(m.color)
      return {m,rig,fresh:true}
    })
    this.belt={rotation:new Euler(0,0,0,'YXZ'),item:game.world.put(game.world.furnish.shapes.lantern,0,-1,0),light:stage.light(0,0,0,0xffab52,0,6.37)}
    this.rider={}
    this.bit=new Matrix4()
    this.saddle=new Matrix4().makeTranslation(0,-.464,0)
    this.barrel=new Matrix4()
    this.turn=new Quaternion()
    this.align=new Quaternion()
  }
  update(dt,eye=this.game.player,free=false){
    this.sight.begin(eye,dt,free)
    const g=this.game,t=g.visualTime,h=g.horse,p=g.player
    this.drake.item.visible=g.drake.deadTime<47
    if(this.drake.item.visible)animateDrake(this.drake,g.drake,t,g.world.land)
    if(this.osric){
      const m=g.king,rig=this.osric
      rig.item.visible=m.visible
      if(m.visible){
        animatePerson(rig,m,t)
        this.shroud.update(g,m)
        this.sight.fade(m,rig,dist(m,eye))
        rig.item.fade=Math.max(rig.item.fade,m.shade)
      }
    }
    const seat=animateHorse(this.rowan,h,t)
    const m=Object.assign(this.rider,p)
    m.shift=null
    if(p.mounted&&!p.dead){
      m.x=seat.x;m.y=seat.y;m.z=seat.z;m.pitch=h.pitch*.58;m.roll=h.roll*.44
      m.footSink=0
    }
    if(g.transfer)transferPose(m,g.transfer,h,seat)
    animatePerson(this.hero,m,t)
    if(!p.dead&&(p.mounted||g.transfer)){
      const carrier=this.barrel.copy(this.rowan.item.world).multiply(this.rowan.by.barrel.matrixWorld)
      const body=this.hero.item.world
      const climbed=g.transfer?.v??1
      if(!g.transfer)body.copy(carrier).multiply(this.saddle)
      else if(climbed>.586){
        this.align.setFromRotationMatrix(carrier)
        this.turn.setFromRotationMatrix(body).slerp(this.align,smooth(.586,1.,climbed))
        body.makeRotationFromQuaternion(this.turn).setPosition(m.x,m.y,m.z)
      }
      // Pin each rein to the rider’s glove in the moving saddle frame.
      const grab=smooth(.17,.57,climbed)
      if(grab>0){
        const grip=this.hero.point('hand.L',v0,v1.set(0,-.066,-.021))
        grip.applyMatrix4(this.bit.copy(carrier).invert())
        for(const [s,k] of [[-1,'L'],[1,'R']])this.rowan.by['rein.'+k].position.lerp(grip,grab).x+=s*.029*grab
        this.rowan.sync()
      }
    }
    this.mantle.update(g,m)
    this.sight.fade(p,this.hero,dist(p,eye))
    this.sight.fade(h,this.rowan,dist(h,eye))
    beltLamp(this.belt,this.hero,m,g.glow,t)
    this.frame++
    for(const other of this.others){
      const {rig,man,lamp,cup}=other
      const d=dist(man,eye)
      rig.item.visible=d<113&&man.deadTime<28&&!man.asleep
      if(lamp){
        man.lamplight=smooth(.604,.304,g.day+.045*Math.sin(man.seed))
        lamp.item.visible=rig.item.visible&&d<72&&man.lamplight>.01
        if(!lamp.item.visible)lamp.light.power=0
      }
      if(cup)cup.visible=rig.item.visible&&d<31
      if(!rig.item.visible){
        if(rig.work)carryTools(rig)
        if(rig.forge)forgedTools(rig)
        other.fresh=true;continue
      }
      this.sight.fade(man,rig,d)
      const stride=d<21?1:d<34?2:d<63?4:8
      if(other.fresh||((this.frame+man.id)%stride===0&&(!man.dead||man.deadTime<1.4))){
        const talking=g.dialog?.person===man
        if(talking){
          const d=g.dialog
          d.phrases??=phrasing(d.text)
          man.line=delivery(d.phrases,d.elapsed-(d.saidAt||0))
          if(d.voice&&d.connected){
            const a=d.amplitude
            man.line.jaw=a*(.76+.24*Math.cos(t*37))
            man.line.active=a
            man.line.width*=a
            man.line.round*=a
            man.line.beat*=a
          }
          const height=p.y+(p.mounted?2.368:1.684)-man.y-(man.regent?1.446:1.674)*man.scale
          const pitch=clamp(.639*Math.atan2(height,Math.max(.72,dist(man,p))),-.194,.267)
          man.line.nod+=pitch*(1.-man.line.lower)
          man.speech=man.line.active
        }else{
          man.line=null
          man.speech=man.seated?smooth(.224,.59,man.side*Math.sin(t*1.268+man.table*3.1)):man.chat||0
        }
        if(man.seated){
          const phase=(t+man.seed)%(11.6+1.837*Math.sin(man.seed))
          man.sip=talking?0:smooth(.1,.956,phase)*(1.-smooth(2.284,3.3,phase))
          man.tip=smooth(.886,1.69,phase)*(1.-smooth(1.807,2.64,phase))
          man.speech*=1.-man.sip
        }
        man.letter=g.bread.state===CARRIED&&g.bread.carrier===man.uid
        animatePerson(rig,man,t)
        other.fresh=false
      }
      if(rig.work)carryTools(rig)
      if(rig.forge)forgedTools(rig)
      if(lamp?.item.visible)carryLamp(lamp,rig,man,t)
      if(cup?.visible){
        cup.world.multiplyMatrices(rig.item.world,rig.cup)
        cup.sphere.center.setFromMatrixPosition(cup.world)
        cup.fade=rig.item.fade
      }
    }
    carryLetter(g,this.dispatch)
    for(const a of this.animals){
      const {m,rig}=a
      const d=dist(m,eye)
      rig.item.visible=d<(m.fowl?52:108)
      if(!rig.item.visible){a.fresh=true;continue}
      this.sight.fade(m,rig,d)
      const step=d<19?1:d<32?2:d<57?4:8
      if(a.fresh||(this.frame+m.id)%step===0){
        animateAnimal(rig,m,t,g.world.land,d<22)
        a.fresh=false
      }
    }
    this.sight.finish()
  }
}

// Keep the bail in the guard's hand. The lamp body follows gravity even
// while its bearer lifts a spear or turns to watch a passing rider.
function carryLamp({light,item,rotation},rig,m,t){
  const grip=rig.point('hand.L',v0,v1.set(0,-.085,-.018))
  const swing=.054+Math.min(1,m.speed)*.185
  rotation.set(swing*Math.sin(t*4.5+m.seed),m.yaw+.32,.081*Math.sin(t*2.63+m.id))
  const s=.68*smooth(.01,.68,m.lamplight)
  item.world.makeRotationFromEuler(rotation).scale(v1.setScalar(s))
  const pivot=v1.set(0,.42,0).applyMatrix4(item.world)
  item.world.setPosition(grip.sub(pivot))
  item.sphere.center.copy(grip)
  light.position.copy(grip)
  light.power=2.81*m.lamplight
  item.fade=rig.item.fade
}

function beltLamp({item,light,rotation},rig,m,glow,t){
  item.visible=glow>.024&&(!m.dead||m.deadTime<.813)
  if(!item.visible){
    light.power=0
    return
  }
  const stride=m.moving||0,k=m.phase*Math.PI*2
  const anchor=rig.point('pelvis',v0,v1.set(m.mounted?.478:.307,.09,m.mounted?-.252:.141))
  rotation.set(.085*Math.sin(t*3.)+stride*.163*Math.sin(k),m.yaw,.087+.076*Math.cos(t*4.37)+.04*stride)
  const s=.458*smooth(.024,.6,glow)
  item.world.makeRotationFromEuler(rotation).scale(v1.setScalar(s))
  anchor.sub(v1.set(0,.419,0).applyMatrix4(item.world))
  item.world.setPosition(anchor)
  item.sphere.center.copy(anchor)
  item.fade=rig.item.fade
  light.position.copy(anchor)
  light.power=3.174*glow
}
