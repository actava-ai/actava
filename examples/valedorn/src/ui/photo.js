import {clamp,PI,V} from '../math.js'
import {makeCamera} from '../renderer/renderer.js'
import {castLens,lensToFov,fovToLens,fStops,saveFrame} from '../renderer/lens.js'
import {icon} from './ornament.js'
import {padKey} from './controller.js'
import './photo.css'

const specs=[
  ['mm','Focal length',14,144,1],
  ['stop','Aperture',0,fStops.length-1,1],
  ['distance','Focus',0,300,1],
  ['ev','Exposure',-25,25,1],
  ['roll','Roll',-45,45,1],
  ['thirds','Grid',0,1,1],
  ['large','Output',0,1,1]
]
const logScale=Math.log(500/.25)/300
const toSlide=distance=>clamp(Math.log(distance/.25)/logScale,0,300)
const fromSlide=slide=>.25*Math.exp(slide*logScale)
const controls=pad=>{
  const key=k=>'<kbd>'+k+'</kbd>'
  const data=pad?
    [['LS','Move'],['RS','Look'],['LB / RB','Height'],['LT / RT','Zoom'],['X','Focus'],['View','Hide']]:
    [['W A S D','Move'],['Q E','Height'],['Drag','Look'],['Scroll','Zoom'],['Click','Focus'],['P','Hide']]
  return data.map(([k,t])=>'<span>'+(pad?padKey(k):key(k))+' '+t+'</span>').join('')
}
const toText=s=>[Math.round(s.mm)+' mm',s.stop?'ƒ / '+fStops[s.stop]:'All sharp',s.focus>499?'∞':s.focus.toFixed(s.focus<10?2:1)+' m',
  (s.ev>0?'+':'')+(s.ev/10).toFixed(1)+' EV',s.roll+'°',s.thirds?'Thirds':'Off',s.large?'4K':'Screen']

export class Photo {
  constructor(hud){
    this.hud=hud
    this.active=false
    this.view=makeCamera()
    this.lens=makeCamera()
    this.velocity=V();this.forward=V();this.next=V()
    const el=this.node=document.createElement('section')
    el.id='photo';el.hidden=true
    el.setAttribute('aria-label','Photo mode')
    el.innerHTML='<div class="thirds" hidden></div><div class="finder" hidden></div>'+
      '<aside><header>'+icon('arrow')+'Photo mode<button data-photo="exit" aria-label="Return to game">×</button></header>'+
      '<div>'+specs.map(([key,label,min,max,step])=>
        '<label>'+label+'<output></output><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-optic="'+key+'"></label>').join('')+
      '</div><footer><button data-photo="reset">Reset</button><button data-photo="save">Save PNG</button></footer></aside>'+
      '<div class="photo-keys"></div><div class="photo-message" role="status" hidden></div>'
    hud.root.appendChild(el)
    this.fields=[...el.querySelectorAll('input')]
    this.outputs=[...el.querySelectorAll('output')]
    this.status=el.querySelector('.photo-message')
    this.finder=el.querySelector('.finder')
    el.addEventListener('input',e=>{
      const key=e.target.dataset.optic
      if(this.capturing||!key)return
      this.change(key,Number(e.target.value))
    })
    el.addEventListener('click',e=>{
      const action=e.target.closest('button')?.dataset.photo
      if(action==='exit')this.close()
      else if(action==='reset'&&!this.capturing)this.reset()
      else if(action==='save')this.capture()
    })
    const canvas=hud.input.canvas
    canvas.addEventListener('pointerdown',e=>{
      if(!this.active)return
      canvas.focus({preventScroll:true})
      this.down={x:e.clientX,y:e.clientY}
    })
    canvas.addEventListener('pointerup',e=>{
      if(this.active&&this.down&&Math.hypot(e.clientX-this.down.x,e.clientY-this.down.y)<4){
        this.focusAt(e.clientX/innerWidth,e.clientY/innerHeight)
      }
      this.down=null
    })
    window.addEventListener('resize',()=>{if(this.active)this.index=0})
  }
  open(){
    const {game:g,menu,input,engine}=this.hud
    if(g.dialog||g.player.dead||g.rest||this.active)return
    if(menu.page)menu.close()
    this.active=true
    g.paused=true
    input.photo=true
    input.unlock();input.clear()
    input.canvas.focus({preventScroll:true})
    this.padMode=null
    this.node.hidden=false
    this.hidden=false
    this.capturing=false
    this.node.className=''
    this.status.hidden=this.finder.hidden=true
    this.anchor=V(g.player.x,g.player.y+(g.player.mounted?2.215:1.56),g.player.z)
    this.selected=0
    this.reset()
    engine.history=false
  }
  close(){
    const {game:g,input,engine}=this.hud
    this.showProgress(false)
    this.active=input.photo=input.drag=g.paused=false
    this.node.hidden=true
    this.request=null
    this.down=null
    input.clear();input.canvas.focus({preventScroll:true})
    engine.history=false
  }
  reset(){
    const base=this.hud.view,v=this.view
    v.position.copy(base.position)
    v.rotation.setFromQuaternion(base.quaternion,'YXZ')
    this.velocity.set(0,0,0)
    this.focus=clamp(this.forward.copy(this.anchor).sub(v.position).dot(v.getWorldDirection(this.next)),.25,500)
    this.values={mm:clamp(fovToLens(base.fov),14,144),stop:0,distance:toSlide(this.focus),ev:0,roll:0,thirds:0,large:this.values?.large??0}
    this.request=null
    this.index=0
    this.refresh()
  }
  change(key,value){
    this.values[key]=value
    if(key==='distance'){
      this.focus=fromSlide(value)
      if(!this.values.stop)this.values.stop=7
    }
    if(!['thirds','large','ev'].includes(key))this.index=0
    this.refresh()
  }
  refresh(){
    const v=this.values
    const str=toText({...v,focus:this.focus})
    this.fields.forEach((range,i)=>{
      range.value=v[specs[i][0]]
      this.outputs[i].textContent=str[i]
      range.parentElement.classList.toggle('targeted',this.padMode&&this.selected===i)
    })
    this.node.querySelector('.thirds').hidden=!v.thirds
  }
  focusAt(x=.5,y=.5){
    if(this.capturing)return
    this.finder.style.left=x*100+'%'
    this.finder.style.top=y*100+'%'
    this.finder.hidden=false
    this.finderAt=performance.now()+690
    this.index=0
    const action=this.request={x,y,accept:d=>{
      if(!this.active||this.request!==action||this.capturing)return
      this.request=null
      this.change('distance',toSlide(d))
    },reject:()=>this.message('Focus unavailable')}
  }
  message(s){
    this.status.textContent=s
    this.status.hidden=false
    this.until=performance.now()+1970
  }
  showProgress(active){
    this.capturing=active
    this.node.classList.toggle('capturing',active)
    this.node.querySelector('aside').inert=active
    this.index=0
    this.status.hidden=true
  }
  capture(){
    if(this.capturing)return
    this.request=null
    this.showProgress(true)
    this.total=this.values.stop?96:32
    this.message('Exposing  ·  0%')
  }
  render(){
    const {engine,game:g,input}=this.hud
    const v=this.values
    const shot={index:this.index,focus:this.focus,mm:v.mm,aperture:fStops[v.stop],large:this.capturing&&v.large,pick:this.request&&!this.request.sent?this.request:null}
    if(shot.pick)this.request.sent=true
    this.view.fov=lensToFov(v.mm)
    this.view.rotation.z=v.roll*PI/180
    castLens(this.lens,this.view,shot)
    engine.render(this.lens,{...g.env,shot,damage:0,subject:null,exposure:g.env.exposure*2**(v.ev/10)})
    this.index++
    if(this.capturing){
      this.status.textContent='Exposing  ·  '+Math.floor(100*this.index/this.total)+'%'
      if(this.index>=this.total){
        this.showProgress(false)
        saveFrame(input.canvas,text=>{if(this.active&&!this.capturing)this.message(text)})
      }
    }
  }
  update(keys,dt){
    if(keys.hit('escape')||keys.hit('pause')||keys.hit('photo')){
      if(this.capturing)this.showProgress(false)
      else this.close()
      return
    }
    if(this.capturing)return
    if(performance.now()>this.until)this.status.hidden=true
    if(performance.now()>this.finderAt)this.finder.hidden=true
    if(this.padMode!==keys.usingPad){
      const pad=this.padMode=keys.usingPad
      this.node.querySelector('.photo-keys').innerHTML=controls(pad)
      for(const [action,k,c,label] of [['reset','R','Y','Reset'],['save','Enter','A','Save PNG'],['exit','Esc','B','']]){
        this.node.querySelector('[data-photo='+action+']').innerHTML=(pad?padKey(c):'<kbd>'+k+'</kbd>')+label
      }
      this.refresh()
    }
    if(keys.hit('hide')){
      this.hidden=!this.hidden
      this.node.classList.toggle('clean',this.hidden)
    }
    if(keys.hit('reset')||keys.hit('tonic'))this.reset()
    if(keys.hit('autoFocus')||keys.hit('heavy'))this.focusAt()
    if(keys.hit('capture')||keys.hit('enter')){this.capture();return}
    const row=Number(keys.hit('down'))-Number(keys.hit('up'))
    if(row){
      this.selected=(this.selected+row+specs.length)%specs.length
      this.refresh()
    }
    const delta=Number(keys.hit('east'))-Number(keys.hit('west'))
    if(delta){
      const [key,,lo,hi,step]=specs[this.selected]
      this.change(key,clamp(Math.round(this.values[key])+delta*step,lo,hi))
    }
    const v=this.view
    const zoom=(keys.pad.values.magnify||0)+keys.axis('zoomIn','zoomOut')
    if(zoom||keys.zoom)this.change('mm',clamp(this.values.mm*Math.exp(zoom*dt*1.16-keys.zoom*.366),14,144))
    const h=keys.axis('lookLeft','lookRight')*dt*1.636-keys.mx*.0035
    const t=keys.axis('lookUp','lookDown')*dt*1.288-keys.my*.00325
    if(h||t){
      const f=clamp(24/this.values.mm,.18,1.35)*keys.sensitivity
      v.rotation.y+=h*f
      v.rotation.x=clamp(v.rotation.x+t*f,-1.562,1.562)
      this.index=0
    }
    const rise=keys.axis('rise','sink')+keys.axis('use','guard')
    const vel=this.velocity.set(keys.axis('right','left'),0,keys.axis('back','forward')).applyQuaternion(v.quaternion)
    vel.y+=rise
    if(vel.lengthSq()>.00001){
      const rate=keys.down('walk')?.533:keys.down('sprint')?16.4:4.42
      const dest=this.next.copy(v.position).addScaledVector(vel,rate*dt/Math.max(1,vel.length()))
      dest.sub(this.anchor).clampLength(0,51).add(this.anchor)
      const world=this.hud.game.world
      dest.y=Math.max(.154,dest.y,world.land.floor(dest.x,dest.z)+.169)
      const allowed=(a,b)=>world.collision.cast(a,b,.116,false,true)
      const gap=allowed(v.position,dest)
      if(gap===1)v.position.copy(dest)
      else{
        // Resolve each component independently to slide along walls.
        const next=this.forward.copy(v.position)
        for(const axis of ['y','x','z']){
          next[axis]=dest[axis]
          const r=allowed(v.position,next)
          v.position.lerp(next,Math.max(0,r-.006))
          next.copy(v.position)
        }
      }
      this.index=0
    }
  }
}
