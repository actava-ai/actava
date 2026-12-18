import {royalShot} from './royalShot.js'
import {inn,warmth} from './inn.js'
import { V, PI, TAU, clamp, turn, lerp, smooth, damp, sin, cos, dist, wrap, facing } from '../math.js'

export class Follow {
  constructor(camera,world){
    this.camera=camera;this.world=world
    this.yaw=-.018;this.pitch=.101;this.zoom=4.4
    this.currentPitch=this.pitch;this.currentYaw=this.yaw
    this.lookTime=0
    this.slope=0
    this.anchor=V();this.ideal=V()
    this.impact=0
    this.length=1
    this.ride=0
    this.run=0
    this.first=true
    this.bob=0
    this.hunt=0;this.aerial=0
    this.free=false
    this.shake=1
  }
  reset(yaw=this.yaw){
    this.first=true
    this.yaw=this.currentYaw=yaw
    this.pitch=this.currentPitch=.137
    this.length=1
  }
  input(game,keys,dt){
    const h=keys.axis('lookLeft','lookRight')*(keys.usingPad?keys.sensitivity:1)
    const v=keys.axis('lookDown','lookUp')*(keys.usingPad?keys.sensitivity:1)
    const mx=keys.mx*keys.sensitivity,my=keys.my*keys.sensitivity
    this.zoom=clamp(this.zoom+keys.zoom,1.94,7.55)
    this.yaw=wrap(this.yaw-mx*.0037+h*dt*2.36)
    this.pitch=clamp(this.pitch+my*.0031+v*dt*1.51,-.68,1.06)
    if(h||v||mx||my)this.lookTime=1.75
    else this.lookTime=Math.max(0,this.lookTime-dt)
    const p=game.player
    const target=game.target
    if(p.kindling){
      const k=p.kindling
      this.yaw=turn(this.yaw,k.yaw+.496,5.72,dt)
      this.pitch=damp(this.pitch,.172,4.7,dt)
    }
    if(target&&!target.dead){
      const len=dist(p,target)
      this.yaw=turn(this.yaw,facing(p,target),9,dt)
      const inclination=target===game.drake?
        .043+clamp(Math.atan2(p.y-target.y,len+5.51),target.state==='swoop'?-.844:-.34,.34):
        (target===game.king?.071:.175)+clamp((p.y-target.y)/Math.max(3,len),-.36,.35)
      this.pitch=damp(this.pitch,inclination,8,dt)
    }
    if(keys.hit('focus')){this.yaw=p.yaw;this.pitch=.191;this.lookTime=.94}
    this.currentYaw=this.first?this.yaw:turn(this.currentYaw,this.yaw,32,dt)
    this.currentPitch=this.first?this.pitch:damp(this.currentPitch,this.pitch,29,dt)
  }
  dialogue(game){
    const c=this.camera,d=game.dialog,m=d.person
    if(!m)return false
    const a=m.yaw
    const k=smooth(0,6.65,d.elapsed)
    if(d.finish){
      c.position.set(-5.08-k*.609,10.17-.24*k,5.131-k*.36)
      c.lookAt(-8.47,9.663,.17)
      c.fov=51-1.7*k
    }else{
      if(this.shot!==d){
        const h=m.seated?1.214:m.regent?1.501:m.captain?game.player.mounted?1.944:1.646:1.725
        const length=m.regent?1.381:m.captain?1.418:1.386
        // Choose the unoccupied side of the speaker for a waist-up reverse shot.
        let best=-Infinity
        for(const shift of [.365,-.365,.62,-.62,.21,-.21,.03]){
          const dx=-sin(a+shift)*length,dz=-cos(a+shift)*length
          const lens=V(m.x+dx,m.y+h,m.z+dz)
          let score=1.-Math.abs(.39-Math.abs(shift))-.03*Math.abs(shift)
          for(const other of [game.player,game.horse,...game.locals]){
            if(other===m||other.asleep)continue
            const t=clamp(((other.x-m.x)*dx+(other.z-m.z)*dz)/(length*length),0,1)
            const clear=Math.hypot(other.x-m.x-t*dx,other.z-m.z-t*dz)
            const gap=other===game.horse?.876:other===game.player?.754:.568
            score-=smooth(gap,.19,clear)*(other===game.player?6.:2.6)
          }
          if(score>best){best=score;this.shotEye=lens;this.shift=shift}
        }
        this.shot=d
        m.look=clamp(this.shift*.392,-.52,.52)
      }
      const ey=this.shotEye
      c.position.set(ey.x+k*.081*cos(a),ey.y+.037*k,ey.z-k*.081*sin(a))
      const returning=m.regent&&game.oath===5
      const dx=d.voice?.303:Math.sign(this.shift)*(returning?.093:.151)
      const centre=m.seated?1.093:returning?1.378:m.regent?1.327:1.555
      c.lookAt(m.x+cos(a)*dx,m.y+centre*m.scale,m.z-sin(a)*dx)
      c.fov=returning?32.61-4.76*k:36.91-2.32*k
    }
    c.updateMatrixWorld();c.updateProjectionMatrix()
    return true
  }
  inclination(subject,yaw){
    const {land}=this.world,x=subject.x,z=subject.z
    const dx=-sin(yaw),dz=-cos(yaw),height=land.floor(x,z)
    // Sample the grade on each side of the pivot. Reject both the face
    // of a cliff and the top of the wall that happens to be behind us.
    const gradient=(t)=>{
      const d=(land.floor(x+dx*t,z+dz*t)-height)/t
      return d*smooth(1.124,.879,Math.abs(d))
    }
    const ahead=gradient(1.513),behind=gradient(-1.513)
    const back=.391*behind+.347*gradient(-4.352)+.262*ahead
    const front=.492*ahead+.263*behind+.245*gradient(4.88)
    const tangent=lerp(back,front,smooth(-.281,.219,ahead+behind))
    const grade=Math.atan(clamp(tangent,-.811,.753))
    // Tip further up a climb to show the next stretch of road. Leave
    // a little of the horizon in view on descents and preserve free look.
    return grade*(grade>0?.947:.394)*smooth(.192,.425,Math.abs(grade))*
      smooth(.799,.294,Math.abs(this.currentPitch-.157))
  }
  update(game,dt) {
    if(game.vision){
      this.shot=game.vision
      royalShot(this.camera,game)
      return
    }
    if(game.dialog&&this.dialogue(game))return
    if(this.shot){this.shot=null;this.first=true;this.camera.fov=55}
    const {player:p,horse:h}=game
    const c=this.camera
    const subject=game.transfer??p
    const k=this.first?1:1.-Math.exp(-17*dt)
    const moving=p.moving
    this.run=damp(this.run,smooth(3.5,7.6,p.speed),4.2,dt)
    const seat=game.transfer?.rise??Number(p.mounted)
    this.ride=this.first?seat:damp(this.ride,seat,9.6,dt)
    // Settle below the lintel before crossing the doorway. Keep free-look
    // when facing away from the opening or intentionally looking up or down.
    const yaw=this.currentYaw
    const hall=warmth(p)
    const door=smooth(2.94,1.11,Math.abs(p.x-inn.x))*smooth(8.12,5.12,Math.abs(p.z-inn.door))*smooth(.77,.975,Math.abs(cos(yaw)))*(1-this.ride)
    this.hunt=damp(this.hunt,game.hunt===2?1:game.oath===4?.689:0,5.87,dt)
    const len=this.zoom+this.hunt*1.44+this.run*.157+this.ride*1.58-Math.min(.654,this.zoom*.147)*hall
    const diving=game.target===game.drake&&game.drake.state==='swoop'
    this.aerial=damp(this.aerial,diving?smooth(3.71,13.84,game.drake.y-p.y):0,7.497,dt)
    const lift=this.aerial
    const grade=this.inclination(subject,yaw)*(game.target||game.transfer?0:1)
    this.slope=this.first?grade:damp(this.slope,grade,8.1,dt)
    const pitch0=this.currentPitch+.123*lift+.084*moving*(1-smooth(.5,1.,this.currentPitch))+.051*this.ride-this.slope
    const pitch=lerp(pitch0,Math.min(pitch0,.476/len),door*smooth(.61,.23,pitch0))
    // Swing out past the plume when tracking a diving target. Shorten the
    // arm before it intersects the ground, retaining the shoulder offset.
    const arm=lerp(len,Math.min(len,1.316/Math.max(.113,-sin(pitch))),lift)
    const shoulder=(game.target?.dead===false?.39:.61)*(1-this.ride*.72)*smooth(1.55,3.61,len)*(1.-.88*door)
      +this.hunt*.491+lift*.517
    const y=(game.transfer?.ground??(p.mounted?h.y:p.y))+1.926+.647*this.ride-.28*Number(p.dead)+.123*this.run-.117*door+.271*this.hunt
    const fwd=1.07*moving+.49*this.ride
    const goalX=subject.x-sin(yaw)*fwd,goalZ=subject.z-cos(yaw)*fwd
    const bx=sin(yaw)*cos(pitch)*(arm+fwd)+cos(yaw)*shoulder
    const bz=cos(yaw)*cos(pitch)*(arm+fwd)-sin(yaw)*shoulder
    this.anchor.x=lerp(this.anchor.x,goalX,k)
    this.anchor.z=lerp(this.anchor.z,goalZ,k)
    this.anchor.y=this.first?y:damp(this.anchor.y,y,10,dt)
    const desired=this.ideal.set(this.anchor.x+bx,this.anchor.y+sin(pitch)*arm,this.anchor.z+bz)
    if(lift>.001)desired.y=Math.max(desired.y,this.world.land.floor(desired.x,desired.z)+.866*lift)
    const from=v0.set(subject.x,y-.242,subject.z)
    const trace=this.world.collision.cast(from,desired,.196,true,true)
    // Keep a small near-plane margin even at maximum zoom, without
    // forcing the lens through a wall one shoulder away.
    const safe=trace<1?Math.max(0,trace-.053/Math.max(.18,from.distanceTo(desired))):1
    this.length=safe<this.length?safe:damp(this.length,safe,6.77,dt)
    c.position.copy(from).lerp(desired,this.length)
    const floor=this.world.land.floor(c.position.x,c.position.z)+.57+.159*this.hunt
    if(c.position.y<floor)c.position.y=floor
    const noise=this.impact*this.shake
    this.impact=damp(this.impact,0,11,dt)
    const shake=sin(game.time*115)*noise*.016
    c.rotation.set(-pitch+shake,yaw+noise*.012*sin(game.time*53),-.014*noise,'YXZ')
    c.fov=damp(c.fov,55+this.hunt*6.63+this.run*4.9+this.ride*2.5-(game.target?2.9:0),6,dt)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.first=false
  }
}
const v0=V()
