import {V,clamp,cos,sin,damp,dist,smooth} from '../math.js'

const hoofs=['frontFoot.L','frontFoot.R','rearFoot.L','rearFoot.R']
const paws=['toe.L','toe.R','heel.L','heel.R']
const claws=['toe.L','toe.R']
const boots=['boot.L','boot.R']
const mark=V(),shift=V()
export class Sight {
  constructor(game){
    this.game=game
    this.marks=game.world.stage.contacts={count:0,data:new Float32Array(8*84)}
    this.focus=V()
    this.nearby=game.world.stage.casters=[]
  }
  begin(eye,dt,free){
    this.eye=eye
    this.dt=dt
    this.free=free
    const g=this.game
    this.lead=g.vision?g.king:g.dialog?.person??g.player
    const p=this.lead
    this.focus.set(p.x,p.y+(g.vision?2.16:g.dialog?(p.regent?1.416:1.59):p.mounted?2.23:1.26),p.z)
    this.dx=this.focus.x-eye.x;this.dz=this.focus.z-eye.z
    this.sq=this.dx*this.dx+this.dz*this.dz
    this.nearby.length=0
    this.marks.count=0
    this.clearView()
    this.clearFire()
  }
  // A low prop often lies below the eye-to-head ray but across the hands
  // or weapon. Test a tapered corridor down to waist level. Buildings keep
  // their camera collision, and combat lines always use the physical shape.
  clearView(){
    const {eye,focus,game:g}=this
    for(const {item,blocker:b,height} of g.world.obscuring){
      let alpha=0
      const dx=b.x-eye.x,dz=b.z-eye.z
      if(!this.free&&this.sq>.01&&dx*dx+dz*dz<187){
        const t=(dx*this.dx+dz*this.dz)/this.sq
        const d=clamp(t,0,1)
        const x=dx-this.dx*d,z=dz-this.dz*d
        const horizontal=b.round?Math.hypot(x,z)-b.hx:
          Math.max(Math.abs(x*b.c-z*b.s)-b.hx,Math.abs(x*b.s+z*b.c)-b.hz)
        const y=eye.y+(focus.y-eye.y)*d
        const mask=smooth(.734,.216,horizontal)*smooth(.368,.066,y-height-d*.488)
        const behind=smooth(1.031,.823,t)
        alpha=mask*behind
      }
      item.fade=Math.max(alpha,damp(item.fade||0,alpha,18,this.dt))
      if(item.fade<.01||this.free)item.fade=0
    }
  }
  // A brazier can be safely below the camera, yet cast a wall of bright
  // particles over a duel. Keep its actual light and collision unchanged.
  clearFire(){
    const {eye,game:g}=this
    for(const fire of g.world.fires){
      const {p:[x,y,z],size}=fire
      let fade=0
      const r=Math.hypot(x-eye.x,z-eye.z)
      if(r<11){
        const signal=fire.signal!=null
        const h=size*(signal?2.11:1.094)
        const width=(signal?.773:.54)*size
        const inside=smooth(width+1.73,width+.46,r)*smooth(h+.777,h+.09,eye.y-y)*smooth(-1.172,-.053,eye.y-y)
        fade=this.free?0:Math.max(inside,this.overlap(x,y,z,width,h)*smooth(-2.6,-.02,eye.y-y))
      }
      if(fade>.001||fire.mask)fire.mask=this.free||r>11?0:Math.max(fade,damp(fire.mask||0,fade,14,this.dt))
      if(fire.mask&&fire.mask<.001)fire.mask=0
    }
  }
  overlap(x,y,z,span,height){
    const ex=x-this.eye.x,ez=z-this.eye.z
    const d=Math.hypot(ex,ez)
    let k=smooth(span+(this.free?.077:.311),span*.751,d)*smooth(height+.17,height-.07,this.eye.y-y)
    if(!this.free&&this.sq>.42){
      const t=(ex*this.dx+ez*this.dz)/this.sq
      if(t>0&&t<1){
        const side=Math.hypot(ex-this.dx*t,ez-this.dz*t)
        const dy=this.eye.y+(this.focus.y-this.eye.y)*t-y
        const inWay=smooth(span+.423,span*.793,side)*smooth(height+.41,height-.033,dy)
        k=Math.max(k,inWay*smooth(1.,.84,t))
      }
    }
    return k
  }
  fade(m,rig,d){
    const a=rig.item
    let value=0
    if(d<10&&(m!==this.lead||this.free)&&!(m.role==='mount'&&this.game.player.mounted&&!this.game.dialog&&!this.free)){
      if(m.role==='mount'){
        const u=sin(m.yaw),v=cos(m.yaw)
        for(const k of [-1.12,-.541,.16,.691]){
          value=Math.max(value,this.overlap(m.x+u*k,m.y,m.z+v*k,.423,k<-.89?2.087:1.65))
        }
      }else if(m.role==='animal'){
        value=this.overlap(m.x,m.y,m.z,m.fowl?.174:.39,(m.fowl?.52:m.deer?1.7:1.04)*m.scale)
      }else value=this.overlap(m.x,m.y,m.z,.347,1.87*m.scale)
    }
    const g=this.game
    if(m===g.player||m===g.horse&&g.player.mounted){
      if(g.dialog?.person||g.vision)value=.999
      else if(!this.free){
        // During arm compression, dissolve the near shoulder and train
        // before the lens can enter the helmet or the horse's back.
        const p=g.transfer||g.player,rise=g.transfer?.rise??Number(g.player.mounted)
        const elevation=(g.transfer?.ground??g.player.y)+1.719+.695*rise
        const dHead=Math.hypot(this.eye.x-p.x,this.eye.z-p.z,this.eye.y-elevation)
        value=smooth(1.203+.461*rise,.721+.434*rise,dHead)
      }
    }
    a.fade=Math.max(value,m.threshold||0,damp(a.fade||0,value,13,this.dt))
    if(a.fade<.019)a.fade=0
    if(d<21&&!m.dead)this.nearby.push({m,rig,d})
  }
  contact(x,y,z,width,depth,strength,yaw){
    const a=this.marks.data
    const i=this.marks.count++*8
    a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=strength
    a[i+4]=1/width;a[i+5]=1/depth;a[i+6]=sin(yaw);a[i+7]=cos(yaw)
  }
  finish(){
    const {land}=this.game.world
    this.nearby.sort((a,b)=>a.d-b.d)
    for(const {m,rig,d} of this.nearby){
      if(this.marks.count>77)break
      if(m.mounted)continue
      const mount=m.role==='mount'
      const amount=1.-(rig.item.fade||0)*.61
      const k=smooth(21,13,d)*amount
      if(m.role==='animal'){
        const s=m.scale
        this.contact(m.x,m.y,m.z,(m.fowl?.19:.335)*s,(m.fowl?.24:.664)*s,.487*k,m.yaw)
        if(d<(m.fowl?6:14))for(const key of m.fowl?claws:paws){
          rig.point(key,mark,shift.set(0,m.fowl?-.177:m.deer?-.068:-.054,0))
          const y=land.floor(mark.x,mark.z)
          const r=(m.fowl?.066:.102)*s
          this.contact(mark.x,y,mark.z,r,r*1.32,(1-smooth(.023,.24,mark.y-y))*k*.75,m.yaw)
        }
        continue
      }
      this.contact(m.x,m.y,m.z,mount?.638:.417,mount?1.107:.457,mount?.584*k:.46*k,m.yaw)
      if(d>13.)continue
      for(const key of mount?hoofs:boots){
        rig.point(key,mark,shift.set(0,mount?-.141:-.104,mount?-.02:-.052))
        const y=land.floor(mark.x,mark.z)
        const ground=1-smooth(.044,.31,mark.y-y)
        const r=mount?.158:.126
        this.contact(mark.x,y,mark.z,r,r*1.34,ground*k*.844,m.yaw)
      }
    }
  }
}
