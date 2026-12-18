import {Effects} from './world/effects.js'
import {Sound} from './audio/sound.js'
import {getChart} from './ui/chart.js'
import {HUD} from './ui/hud.js'
import {Stage} from './renderer/mesh.js'
import {loadLand} from './world/land.js'
import {loadImages} from './renderer/textures.js'
import {Renderer,initializeGPU,makeCamera} from './renderer/renderer.js'
import {updateRedwort} from './world/redwort.js'
import {animateQuest} from './world/priory.js'
import {rockBoats} from './world/quays.js'
import {turnSails} from './world/farms.js'
import {animateTown} from './world/market.js'
import {makeWorld} from './world/world.js'
import {Meadow} from './world/nature.js'
import {Company,models} from './actors/company.js'
import {Adventure} from './game/adventure.js'
import {Follow} from './game/follow.js'
import {Controls} from './game/input.js'
import {V,clamp} from './math.js'

const canvas=document.getElementById('world')
const params=new URLSearchParams(location.search)
const audit=params.has('audit')
function fail(e) {
  if(window.failure)return
  window.failure=true
  if(document.pointerLockElement)document.exitPointerLock()
  const detail=String(e?.stack||e)
  console.error(detail)
  const message=String(e?.message||e)
  const unsupported=/WebGPU|graphics adapter|requestDevice/i.test(message)
  const lost=/device lost/i.test(message)
  const title=lost?'Graphics connection lost':unsupported?'WebGPU is unavailable':'The game could not load'
  const note=lost?'Reload to return to the valley.':
    unsupported?'Open Valedorn in a desktop browser with WebGPU and hardware acceleration enabled. Use the offline edition, localhost or an HTTPS address.':
    'Reload to try again. If this persists, check that all the game files are present and your browser has enough memory.'
  const box=document.getElementById('error')
  box.innerHTML='<section><img alt=""><small>Valedorn</small><h1></h1><p></p><button>Reload game</button><details><summary>Technical details</summary><pre></pre></details></section>'
  box.querySelector('img').src=document.querySelector('link[rel=icon]').href
  box.querySelector('h1').textContent=title
  box.querySelector('p').textContent=note
  box.querySelector('pre').textContent=detail.slice(0,3900)
  box.querySelector('button').onclick=()=>location.reload()
  document.getElementById('loading')?.remove()
}
async function run(){
  const loading=document.getElementById('loading')
  const step=(label,k)=>{
    loading.style.setProperty('--loaded',k+'%')
    loading.querySelector('small').textContent=label
  }
  const frameReady=()=>new Promise(done=>requestAnimationFrame(done))
  step('Checking graphics',12)
  const gpu=await initializeGPU()
  step('Reading the valley',18)
  const [land,images,library,paper]=await Promise.all([loadLand(),loadImages(66),models(),getChart()])
  step('Raising the citadel',53)
  await frameReady()
  land.attachLight(images.roof,images.probes)
  const stage=new Stage()
  const view=makeCamera()
  const world=makeWorld(stage,land,library)
  const engine=new Renderer(canvas,gpu,stage,land,images,{onError:fail})
  const ready=engine.setup()
  const grass=new Meadow(world)
  const game=new Adventure(world,{save:!audit})
  const company=new Company(game,library)
  const effects=new Effects(game,company)
  const follow=new Follow(view,world)
  const audio=new Sound(game)
  const input=new Controls(canvas,{wake:()=>audio.wake(),menu:()=>game.paused||game.dialog||game.player.dead})
  game.atmosphere(0)
  step('Opening the gates',86)
  await ready
  const hud=new HUD({audio,game,view,engine,follow,input,paper,audit})
  paper.close()
  if(params.has('clean'))hud.hidden=true
  step('Entering Valedorn',100)
  const env=game.env
  const debug={hud,audio,engine,view,env,stage,land,world,hero:company.hero,horseRig:company.rowan,times:[],company,game,input,follow,free:false}
  debug.see=(x,z,y,yaw,pitch)=>{
    debug.free=true
    view.position.set(x,land.floor(x,z)+y,z)
    view.rotation.set(pitch,yaw,0,'YXZ');view.fov=55
    engine.history=false
  }
  debug.look=(x,y,z,a,b,c,fov=55)=>{
    debug.free=true
    view.fov=fov;view.position.set(x,y,z);view.lookAt(a,b,c);engine.history=false
  }
  debug.warp=(x,z,yaw=0,horse=true)=>{game.warp(x,z,yaw,horse);debug.free=false}
  debug.returnToPlay=()=>{debug.free=false;follow.reset(game.yaw);engine.history=false}
  let prev=performance.now()
  function frame(t){
    const elapsed=(t-prev)*.001
    const dt=clamp(elapsed,.001,.06667)
    prev=t
    const photo=hud.photo
    input.poll(hud.voice.active?'pages':photo.active?'photo':hud.menu.page==='map'?'chart':hud.menu.page?'pages':game.dialog||game.player.dead||game.vision?'choose':'play',dt)
    hud.shortcut(input,dt)
    if(game.ready)follow.input(game,input,dt)
    const steps=Math.ceil(dt/.022)
    for(let i=0;i<steps;i++){
      game.tick(input,dt/steps,follow.currentYaw)
      input.end()
    }
    for(const event of game.events){
      if(['dialog','dismiss','rising','release','gateShot'].includes(event.type))engine.history=false
      if(event.type==='rejoin'){follow.reset(event.yaw);engine.history=false}
      if(event.type==='warp'){follow.reset(game.player.yaw);engine.history=false}
      hud.handle(event)
      audio.handle(event)
      effects.event(event)
    }
    game.events.length=0
    if(game.cameraKick){
      follow.impact=game.cameraKick
      game.cameraKick=0
    }
    if(!debug.free&&!photo.active)follow.update(game,dt)
    const eye=photo.active?photo.view:view
    audio.update(eye)
    company.update(dt,eye.position,debug.free||photo.active)
    effects.update(eye.position)
    rockBoats(world,game)
    turnSails(world,game,dt)
    animateTown(world,game)
    animateQuest(world,game,game.paused?0:dt)
    updateRedwort(game)
    debug.times.push(Math.round(elapsed*1e4)/10)
    if(debug.times.length>240)debug.times.shift()
    grass.update(eye.position.x,eye.position.z)
    env.freeCamera=debug.free||photo.active
    env.subject=debug.free?null:game.vision?game.king.shade<.91?game.king:null:game.dialog&&!game.dialog.finish?game.dialog.person:null
    if(photo.active)photo.render()
    else engine.render(view,env)
    hud.render(dt,debug.times)
    if(engine.tick===2){loading.style.opacity=0;setTimeout(()=>loading.remove(),570)}
    if(!window.failure)requestAnimationFrame(frame)
  }
  if(!audit)window.addEventListener('pagehide',()=>game.save())
  if(audit)window.vale=debug
  requestAnimationFrame(frame)
}
window.addEventListener('error',event=>{if(event.error)fail(event.error)})
run().catch(fail)
