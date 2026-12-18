import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {Adventure,SAVE} from '../src/game/adventure.js'
import {OATH,oathStages,REGENT,vigil,advanceOath} from '../src/game/oath.js'
import {changeLivery,royalDye} from '../src/game/stalls.js'
import {Follow} from '../src/game/follow.js'
import {Stage} from '../src/renderer/mesh.js'
import {Rig} from '../src/actors/rig.js'
import {animatePerson} from '../src/actors/motion.js'
import {phrasing,delivery,eyeline} from '../src/actors/diction.js'
import {Hz,synthesize} from '../src/audio/synthesis.js'
import {dist,V} from '../src/math.js'
import {traveller} from './travel.mjs'
import {clearGate,northGate,raisePortcullis} from '../src/world/whitewatch.js'
import {actors} from './actors.mjs'
import {model} from './actors.mjs'
import {testWorld,harness} from './world.mjs'

const world=testWorld()
function court(hunt=3,oath=0){
  const h=harness(world),g=h.game
  g.step=4;g.hunt=hunt;g.oath=oath
  g.warp(32,-51.182,Math.PI,false)
  h.tick(37)
  assert.equal(g.ctx.id,'audience')
  return h
}
function withSaves(run){
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const saves=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k,v)=>saves.set(k,v),getItem:k=>saves.get(k)}})
  try{run(saves)}finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else delete globalThis.localStorage
  }
}

test('audience is optional, works before and after the hunt, and leading questions do not accept the oath',()=>{
  for(const step of [0,1,2,3,4]){
    const {game:g,press}=court(0)
    g.step=step;press('use')
    assert.equal(g.dialog.person,g.regent)
    assert.equal(g.dialog.speaker,REGENT)
    assert.equal(g.dialog.accept,'Farewell')
    press('use')
    assert.equal(g.oath,0)
    assert.equal(g.step,step)
  }
  const {game:g,press,tick}=court()
  assert.equal(g.objective,null)
  press('use');press('escape')
  assert.equal(g.oath,0)
  press('use');press('use');press('escape')
  assert.equal(g.oath,0)
  assert.equal(g.objective,null)
  press('use');press('use');tick(318)
  assert.equal(g.dialog.person,g.regent)
  press('use')
  assert.equal(g.dialog,null)
  assert.equal(g.oath,1)
  assert.equal(g.title,OATH)
  assert.equal(g.quest,oathStages[1])
  assert.equal(g.objective,vigil[0])
  assert.ok(g.path.find(g.player,g.objective).length>10)
  for(const m of g.locals.filter(m=>m.courtier||m.warden)){
    assert.equal(world.collision.blocked(m.x,m.z,.321),false,m.model+' '+m.x)
  }
})

test('the royal livery is earned once, remains interchangeable, and persists without modifying the hunt',()=>{
  withSaves(saves=>{
    const {game:g,press}=court(3,5)
    g.autoSave=true
    g.tailored=true
    assert.equal(changeLivery(g,royalDye),false)
    g.save()
    const early=JSON.parse(saves.get(SAVE))
    early.dye=royalDye
    saves.set(SAVE,JSON.stringify(early))
    assert.equal(new Adventure(world).player.dye,0)
    const start=g.inventory.coin
    press('use');press('escape')
    assert.equal(g.inventory.coin,start)
    assert.equal(g.oath,5)
    press('use');press('use')
    assert.equal(g.dialog.person,g.regent)
    assert.equal(g.oath,6)
    assert.equal(g.inventory.coin,start+110)
    assert.equal(g.player.dye,royalDye)
    press('use')
    assert.equal(g.objective,null)
    const after=new Adventure(world)
    assert.equal(after.oath,6)
    assert.equal(after.hunt,3)
    assert.equal(after.step,4)
    assert.equal(after.inventory.coin,start+110)
    assert.equal(after.player.dye,royalDye)
    assert.ok(changeLivery(after,0))
    assert.equal(new Adventure(world).player.dye,0)
    assert.ok(changeLivery(after,royalDye))
    assert.equal(new Adventure(world).player.dye,royalDye)
    after.interact();after.choose()
    assert.equal(after.inventory.coin,start+110)
    assert.equal(after.dialog,null)
    assert.equal(after.objective,null)
    early.step=3;early.oath=6
    saves.set(SAVE,JSON.stringify(early))
    assert.equal(new Adventure(world).oath,0)
    assert.equal(new Adventure(world).player.dye,0)
  })
})

test('the gift heals on a timed parry, capped at full health, independent of the chosen cloak',()=>{
  for(const [oath,missing,heal] of [[6,22,8],[6,4,4],[6,0,0],[5,22,0]]){
    const {game:g,keys,tick}=harness(world),e=g.enemies[0],p=g.player
    g.warp(162,-39,0,false)
    g.oath=oath;g.hunt=3;g.step=4
    g.enemies=[e];p.dye=0
    e.x=162;e.z=-40.65;e.home={x:e.x,z:e.z};e.yaw=Math.PI;e.cool=0
    tick(30)
    p.hp=p.maxHp-missing
    keys.push('guard');tick(13)
    const result=g.events.filter(e=>e.type==='parry')
    assert.equal(result.length,1)
    assert.equal(result[0].gain,heal)
    assert.equal(p.hp,p.maxHp-missing+heal)
  }
})

test('the hand anchors do not swim during breathing and both eyes stay inside the conversation frame',()=>{
  const {game:g,press}=court(3),m=g.regent
  press('use')
  const {dialog:d}=g
  const track=phrasing(d.text)
  const c=new PerspectiveCamera(55,16/9,.045,1e3),cam=new Follow(c,world)
  const stage=new Stage(),r=new Rig(stage,model('Elowen'))
  for(let i=0;i<303;i++){
    const t=i/30
    const line=m.line=delivery(track,t)
    m.speech=line.active
    d.elapsed=t
    cam.update(g,1/30);animatePerson(r,m,t)
    for(const [k,x,y,z] of [['R',.152,.863,-.229],['L',-.544,1.086,-.171]]){
      const wrist=r.point('hand.'+k,V())
      if(line.beat===0||line.side!==(k==='L'?-1:1)){
        assert.ok(wrist.distanceTo(V(m.x+x,m.y+y,m.z+z))<.0001)
      }
    }
    for(const s of [-1,1]){
      const eye=r.point('head',V(),V(s*.032,.073,-.107)).project(c)
      assert.ok(eye.y>-.021&&eye.y<.63&&Math.abs(eye.x)<.636)
    }
  }
})

test('the nave response has stereo early reflections followed by a long decaying tail',()=>{
  const a=synthesize('vault'),b=synthesize('vault',1)
  const rms=(a,u,v)=>{
    const w=a.slice(Math.floor(u*Hz),Math.floor(v*Hz))
    return Math.sqrt(w.reduce((p,n)=>p+n*n,0)/w.length)
  }
  assert.ok(a.length>=4.7*Hz)
  assert.ok(rms(a,0,.012)<.001)
  assert.ok(rms(a,.021,.211)>rms(a,1,1.4)*4)
  assert.ok(rms(a,1,1.4)>rms(a,3.5,4.1)*9)
  assert.ok(rms(a.map((s,i)=>s-b[i]),.1,1)>.002)
  assert.ok(rms(synthesize('choir'),.85,2)>.047)
})


test('the fires require Embersteel and light once, in order, at blade contact',()=>{
  withSaves(()=>{
    const h=harness(world),g=h.game,p=g.player
    g.step=4;g.hunt=3
    g.autoSave=true
    for(let slot=0;slot<3;slot++){
      const q=world.beacons[slot]
      g.warp(q.x,q.z+1.89,Math.PI,false)
      g.oath=slot
      assert.notEqual(g.context()?.id,'beacon')
      g.oath=slot+1;g.hunt=1
      assert.notEqual(g.context()?.id,'beacon')
      g.hunt=3
      assert.equal(g.context().id,'beacon')
      p.stowed=true;p.sheath=1
      h.press('use');h.tick(26)
      assert.ok(p.kindling)
      assert.equal(p.sheath,0)
      assert.equal(g.context(),null)
      h.press('use');h.press('attack');h.press('call');h.tick(21)
      assert.equal(p.action,null)
      assert.ok(!p.mounted)
      assert.ok(Math.abs(p.yaw)<.001)
      assert.equal(g.oath,slot+1)
      h.tick(4)
      assert.equal(g.oath,slot+2)
      assert.equal(g.events.filter(e=>e.type==='signal'&&e.slot===slot).length,1)
      const copy=new Adventure(world)
      assert.equal(copy.oath,Math.min(3,slot+2))
      assert.equal(copy.player.kindling,null)
      assert.equal(copy.player.stowed,false)
      assert.ok(dist(copy.player,p)<.001)
      h.tick(55)
      assert.ok(!p.kindling)
      assert.notEqual(g.context()?.id,'beacon')
    }
  })
})

test('on the signal stroke both hands keep the sword above the coals',()=>{
  const {p,pose}=actors()
  for(const t of [.721,.747,.81,.847,.894]){
    p.kindling={t}
    const {at,tip,grip}=pose()
    assert.ok(Math.abs(tip.x)<.032)
    assert.ok(tip.z< -1.59&&tip.z> -1.69)
    assert.ok(tip.y>1.6&&tip.y<1.68)
    assert.ok(grip.distanceTo(at('hand.R'))<.11)
    assert.ok(at('blade',0,0,.115).distanceTo(at('hand.L'))<.11)
  }
})

test('a rider can dismount, light each beacon, remount and reach the next',()=>{
  const h=harness(world),g=h.game,p=g.player
  const {to}=traveller(h)
  g.step=4;g.hunt=3;g.oath=1
  h.press('use');h.tick(116)
  to(-12,-112)
  for(const [slot,q] of vigil.entries()){
    to(q.x,q.z,{range:2.66})
    assert.ok(p.mounted)
    assert.match(g.ctx.label,/Dismount to light/)
    h.press('use');h.tick(81)
    assert.equal(g.ctx?.id,'beacon')
    h.press('use');h.tick(107)
    assert.equal(g.oath,slot+2)
    if(slot!==2){
      assert.equal(g.ctx.id,'ride')
      h.press('use');h.tick(119)
    }
  }
})

test('the iron gate opens for a walker, then a rider, and closes the path when reset',()=>{
  const h=harness(world),g=h.game
  const {x,z}=northGate,y=world.land.floor(x,z)
  const from={x,z:z+13},to={x,z:z-9}
  const walk=()=>!world.collision.blocked(x,z,.367,y,1.88)
  const ride=()=>!world.collision.blocked(x,z,.661,y,3.19)
  for(const [lift,foot,horse,nav] of [[0,false,false,false],[2.47,true,false,false],[2.83,true,false,true],
    [clearGate,true,true,true],[0,false,false,false]]){
    raisePortcullis(g,lift)
    assert.equal(walk(),foot)
    assert.equal(ride(),horse)
    assert.equal(g.path.find(from,to,6800).length>0,nav)
    assert.ok(Math.abs(world.northGate.item.world.elements[13]-y-lift)<.001)
  }
})

test('a saved rider directly under the raised portcullis remains at the same spot',()=>{
  withSaves(()=>{
    const h=harness(world),g=h.game
    const {x,z}=northGate
    g.step=4;g.hunt=3;g.oath=4
    g.warp(x,z+14.13)
    h.press('use');h.tick(106)
    advanceOath(g,5)
    h.tick(51)
    assert.ok(world.northGate.lift<.3)
    h.tick(249)
    assert.equal(world.northGate.lift,clearGate)
    assert.equal(g.events.filter(e=>e.type==='unbar').length,1)
    assert.equal(g.events.filter(e=>e.type==='latch').length,1)
    const go=traveller(h)
    go.to(x,z-9)
    assert.ok(g.player.mounted&&g.player.z<z-7.319)
    go.to(x,z,{range:.56})
    assert.ok(dist(northGate,g.player)<1.1)
    g.autoSave=true
    assert.ok(g.save())
    const later=new Adventure(world)
    assert.ok(later.player.mounted)
    assert.ok(dist(later.player,g.player)<.001)
    assert.ok(dist(later.horse,later.player)<.001)
    assert.equal(world.northGate.lift,clearGate)
    harness(world)
    assert.equal(world.northGate.lift,0)
  })
})


test('the ring draws Elowen’s gaze, then she looks back to the listener without leaving the frame',()=>{
  const {game:g,press}=court(3,5),m=g.regent
  press('use')
  const {dialog:d,player:p}=g
  const track=phrasing(d.text)
  assert.ok(track.ring&&track.loss)
  const c=new PerspectiveCamera(55,16/9,.045,1e3),cam=new Follow(c,world)
  const r=m.rig=new Rig(new Stage(),model('Elowen'))
  const gaze=new Float32Array(4)
  let blink=0,low=0,previous=0
  for(let i=0;i<Math.ceil((track.end+1)*60);i++){
    const t=i/60
    m.line=delivery(track,t)
    m.speech=m.line.active
    d.elapsed=t
    cam.update(g,1/60)
    animatePerson(r,m,t)
    eyeline(m,p,c.position,gaze)
    assert.ok(gaze.every(Number.isFinite)&&Math.abs(gaze[0])<.35&&Math.abs(gaze[1])<.26)
    assert.ok(gaze[2]>=previous&&gaze[2]<=1)
    previous=gaze[2]
    blink=Math.max(blink,gaze[3])
    low=Math.min(low,gaze[1])
    for(const s of [-1,1]){
      const pupil=r.point('head',V(),V(s*.032,.078,-.112)).project(c)
      assert.ok(pupil.y>-.18&&pupil.y<.67&&Math.abs(pupil.x)<.647,JSON.stringify(pupil))
    }
  }
  assert.ok(blink>.954&&low<-.213&&gaze[1]>low+.136)
  assert.equal(previous,1)
  assert.equal(delivery(phrasing('Welcome to the hall.'),6).under,0)
})
