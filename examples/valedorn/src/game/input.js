import {Controller} from './controller.js'
import { clamp } from '../math.js'
export const bindings={
  KeyY:'system',KeyX:'speak',KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right',
  ArrowLeft:'lookLeft',ArrowRight:'lookRight',ArrowUp:'lookUp',ArrowDown:'lookDown',
  ShiftLeft:'sprint',ShiftRight:'sprint', AltLeft:'walk',AltRight:'walk',
  KeyJ:'attack',KeyC:'sheathe',KeyL:'lantern',KeyF:'heavy',KeyQ:'guard',KeyE:'use',KeyH:'call',KeyR:'tonic',KeyV:'lock',Space:'dodge',
  BracketLeft:'targetLeft',BracketRight:'targetRight',
  Tab:'journal',KeyM:'map',KeyI:'pack',KeyP:'hide',KeyO:'photo',Equal:'zoomIn',Minus:'zoomOut',KeyT:'weather',KeyG:'hour',
  Escape:'escape',Enter:'enter',KeyK:'pause',Slash:'help',KeyN:'mute',KeyB:'stats',KeyZ:'focus',
  Digit1:'one',Digit2:'two',Digit3:'three',Digit4:'four',Digit5:'five'
}
export class Actions {
  constructor(){
    this.held=new Set()
    this.pad=new Controller()
    this.usingPad=false
    this.edges=new Set()
    this.mx=0;this.my=0;this.zoom=0
    this.sensitivity=1
  }
  push(name){
    if(!this.held.has(name))this.edges.add(name)
    this.held.add(name)
  }
  tap(name){this.edges.add(name)}
  up(name){this.held.delete(name)}
  down(name){return this.held.has(name)||!!this.pad.values[name]}
  hit(name){return this.edges.has(name)}
  consume(name){return this.edges.delete(name)}
  axis(a,b){
    const keyboard=Number(this.held.has(a))-Number(this.held.has(b))
    return keyboard||clamp((this.pad.values[a]||0)-(this.pad.values[b]||0),-1,1)
  }
  end(){this.edges.clear();this.mx=this.my=this.zoom=0}
  clear(){this.pad.clear();this.held.clear();this.end()}
}
export class Controls extends Actions {
  constructor(canvas,hooks={}){
    super()
    this.canvas=canvas
    this.hooks=hooks
    this.locked=false
    this.capture=true
    this.drag=false
    this.lastLocked=0
    const wake=()=>{this.usingPad=false;hooks.wake?.()}
    this.readable=typeof navigator.getGamepads==='function'
    // A menu redraw while a pointer is held would detach the element before
    // the click event. Change prompt families at activation, not on press.
    window.addEventListener('click',e=>{
      if(e.isTrusted)this.usingPad=false
    },{capture:true})
    window.addEventListener('keydown',e=>{
      const action=bindings[e.code]
      if(!action||e.metaKey||e.ctrlKey)return
      if(e.target.matches?.('input,select')&&e.code.startsWith('Arrow'))return
      if(e.target.matches?.('input,textarea')&&e.target.type==='text')return
      if(e.target.matches?.('button')&&(e.code==='Enter'||e.code==='Space')&&hooks.menu?.())return
      wake()
      e.preventDefault()
      if(!e.repeat)this.push(action)
    })
    window.addEventListener('keyup',e=>this.up(bindings[e.code]))
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('pointerdown',e=>{
      if(this.photo){wake();this.drag=true;return}
      if(e.pointerType==='touch'||hooks.menu?.())return
      wake();e.preventDefault()
      canvas.focus({preventScroll:true})
      if(e.button===1){this.drag=true;return}
      if(e.button===0)this.push('attack')
      if(e.button===2)this.push('guard')
      if(!this.locked&&this.capture)this.lock()
    })
    window.addEventListener('pointerup',e=>{
      if(e.button===0)this.up('attack')
      if(e.button===2)this.up('guard')
      if(e.button===1||this.photo)this.drag=false
    })
    window.addEventListener('mousemove',e=>{
      if(!this.locked&&!this.drag&&!this.down('guard')||!this.photo&&hooks.menu?.())return
      if(e.movementX||e.movementY)this.usingPad=false
      this.mx+=clamp(e.movementX,-170,170)
      this.my+=clamp(e.movementY,-170,170)
    })
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      this.usingPad=false
      if(this.photo||!hooks.menu?.())this.zoom+=clamp(e.deltaY*.006,-.59,.59)
    },{passive:false})
    document.addEventListener('pointerlockchange',()=>{
      this.locked=document.pointerLockElement===canvas
      if(!this.locked) {
        this.clear()
        if(!hooks.menu?.()&&performance.now()-this.lastLocked>200)this.tap('escape')
      } else this.lastLocked=performance.now()
    })
    document.addEventListener('pointerlockerror',()=>{this.locked=false})
    window.addEventListener('blur',()=>{this.drag=false;this.clear();hooks.blur?.()})
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clear();hooks.blur?.()}})
  }
  poll(mode,dt){
    if(!this.readable||document.hidden)return
    let pads
    // Some embedded frames explicitly disable the Gamepad permission.
    try{pads=navigator.getGamepads()}catch{this.readable=false;return}
    const change=this.pad.sample(pads,mode,this,dt)
    if(change==='active'){
      this.usingPad=true
      this.hooks.wake?.()
    }else if(change==='lost'&&this.usingPad){
      this.usingPad=false
      if(mode==='play')this.tap('pause')
    }
  }
  async lock(){
    if(!this.canvas.requestPointerLock||!this.capture)return
    try{await this.canvas.requestPointerLock()}catch{this.locked=false}
  }
  unlock(){
    if(document.pointerLockElement===this.canvas)document.exitPointerLock()
  }
}
