import {clamp} from '../math.js'

// W3C "standard" layout in physical button order. The player can move from a
// keyboard to a controller without getting an attack from a held menu button.
const play=['use','dodge','attack','heavy','guard','sprint','lock','attack','map','pause','sprint','focus','tonic','call','lantern','sheathe']
const choose=['use','escape']
const pages=['select','escape',null,null,'previous','next',null,null,'map','pause',null,null,'up','down','west','east']
const chart=['mark','escape','unmark','focus','previous','next',null,null,'map','pause',null,null,'up','down','west','east']
const photo=['capture','escape','autoFocus','reset','sink','rise',null,null,'hide','escape','sprint',null,'up','down','west','east']
const layout={play,choose,pages,chart,photo}
const bit=i=>1<<i
const value=b=>b?.pressed?1:(b?.value||0)

export function radial(x=0,y=0,threshold=.154,shape=.23){
  const d=Math.hypot(x,y)
  if(d<=threshold)return [0,0]
  const f=clamp((d-threshold)/(.957-threshold),0,1)
  const s=f*(1-shape+shape*f)/d
  return [x*s,y*s]
}
function readButtons(pad){
  let mask=0
  for(let i=0;i<16;i++)if(value(pad.buttons[i])>.43)mask|=bit(i)
  return mask
}
function usable(pad){
  return pad?.connected!==false&&pad?.mapping==='standard'&&pad.buttons.length>=16&&pad.axes.length>=4
}
export class Controller {
  constructor(){
    this.index=-1
    this.mask=0
    this.mode=''
    this.values={}
    this.engaged=false
    this.repeat=0
    this.nav=null
    this.axisReady=true
    this.flick=false
    this.ignore=0
  }
  clear(){
    this.values={}
    this.nav=null
    this.ignore=this.mask
    this.flick=false
  }
  sample(pads,mode,keys,dt){
    let pad=pads[this.index]
    const lost=this.index!==-1&&!usable(pad)
    if(!usable(pad)){
      pad=Array.prototype.find.call(pads,usable)
      this.index=pad?.index??-1
      this.mask=this.ignore=0
      this.nav=null;this.engaged=false;this.mode=''
      if(!pad){
        if(lost)this.clear()
        return lost?'lost':null
      }
    }
    const mask=readButtons(pad)
    const changes=mask&~this.mask
    this.mask=mask
    this.ignore&=mask
    const table=layout[mode]||play
    if(this.mode!==mode){
      this.mode=mode;this.nav=null;this.axisReady=false;this.flick=false
    }
    const [x,y]=radial(pad.axes[0],pad.axes[1])
    const [u,v]=radial(pad.axes[2],pad.axes[3],.137,.67)
    if(Math.abs(u)<.25)this.flick=true
    if(mode==='play'&&this.flick&&Math.abs(u)>.716){
      keys.tap(u<0?'targetLeft':'targetRight')
      this.flick=false
    }
    const target=this.values={}
    if(mode==='play'||mode==='photo'){
      if(mode==='photo')target.magnify=value(pad.buttons[7])-value(pad.buttons[6])
      Object.assign(target,{right:Math.max(0,x),left:Math.max(0,-x),back:Math.max(0,y),forward:Math.max(0,-y),
        lookRight:Math.max(0,u),lookLeft:Math.max(0,-u),lookUp:Math.max(0,-v),lookDown:Math.max(0,v)})
    }else if(mode==='chart'){
      target.panX=x;target.panY=y
      target.magnify=value(pad.buttons[7])-value(pad.buttons[6])-v
    }
    for(let i=0;i<table.length;i++){
      const action=table[i]
      if(!action||!(mask&bit(i))||this.ignore&bit(i))continue
      target[action]=1
      if(changes&bit(i))keys.tap(action)
    }
    const moving=Math.max(Math.abs(x),Math.abs(y))
    if(moving<.22)this.axisReady=true
    let direction=null
    if(mode==='pages'||mode==='chart'||mode==='photo'){
      direction=['up','down','west','east'].find(k=>target[k])
      if(!direction&&mode==='pages'&&moving>.47&&this.axisReady){
        direction=Math.abs(x)>Math.abs(y)?x<0?'west':'east':y<0?'up':'down'
      }
      if(direction){
        if(direction!==this.nav||(this.repeat-=dt)<=0){
          keys.tap(direction)
          this.repeat=this.nav===direction?.119:.349
        }
      }
      this.nav=direction
    }
    const sticks=moving>.075||Math.abs(u)>.033||Math.abs(v)>.033
    const onset=sticks&&!this.engaged
    this.engaged=sticks
    return changes||onset?'active':null
  }
}
