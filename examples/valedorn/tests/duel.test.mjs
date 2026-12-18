import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {PerspectiveCamera} from 'three'
import {bindings} from '../src/game/input.js'
import {Follow} from '../src/game/follow.js'
import {Adventure} from '../src/game/adventure.js'
import {beginWatch,wakeKing,withinCourt} from '../src/game/whiteKing.js'
import {king,bladeSpan,vigil} from '../src/watch.js'
import {clearGate} from '../src/world/whitewatch.js'
import {dist,V,facing} from '../src/math.js'
import {Rig} from '../src/actors/rig.js'
import {Stage} from '../src/renderer/mesh.js'
import {animatePerson} from '../src/actors/motion.js'
import {duelControls} from '../tools/osric.mjs'
import {testWorld,harness} from './world.mjs'
import {model} from './actors.mjs'
import {Hz,synthesize} from '../src/audio/synthesis.js'

const world=testWorld()
const beacon=vigil[2]
function approach(){
  const h=harness(world),g=h.game,p=g.player,m=g.king
  g.step=4;g.hunt=3;g.drake.dead=true;g.drake.deadTime=90
  g.oath=3;p.maxHp=p.hp=120
  g.warp(beacon.x,beacon.z+2.1,0,false)
  return {...h,g,m,p}
}
function square(distance=2.073,which=0){
  const h=approach(),{g,m,p}=h
  g.oath=4
  g.warp(king.x,king.z+distance,0,false)
  beginWatch(g)
  h.tick(24)
  h.press('enter')
  assert.equal(g.target,m)
  m.cool=0;m.moveCount=which
  return h
}
const emitted=(g,name)=>g.events.filter(e=>e.type===name)

test('the third beacon calls Osric once after the whole ritual, skippable with a brief input guard',()=>{
  for(const skip of ['enter','use','dodge',null]){
    const {g,m,p,press,tick}=approach()
    press('use');tick(63)
    assert.equal(g.oath,4)
    assert.equal(m.visible,false)
    tick(36)
    assert.equal(g.vision.mode,'rising')
    press('use');press('attack');press('call')
    assert.ok(g.vision&&!g.ready&&!g.ctx&&m.visible)
    assert.ok(!p.action&&!p.mounted)
    const start=g.vision.t
    g.paused=true;tick(111);g.paused=false
    assert.equal(g.vision.t,start)
    tick(34)
    if(skip)press(skip)
    else tick(227)
    assert.equal(g.vision,null)
    assert.equal(g.target,m)
    assert.ok(g.ready&&g.inCombat)
    assert.equal(p.stamina,p.maxStamina)
    assert.equal(emitted(g,'rising').length,1)
    assert.equal(emitted(g,'rejoin').length,1)
    assert.equal(emitted(g,'signal').length,1)
    assert.equal(g.world.northGate.lift,0)
  }
})

test('an early block spends stamina and a timed parry opens the guard for a riposte',()=>{
  for(const [which,cost] of [[0,23],[1,36],[4,23]]){
    const {g,m,p,tick,keys}=square(2.293,which)
    keys.push('guard')
    tick()
    assert.equal(m.action.type,'cleave')
    while(!m.action.connected)tick()
    assert.equal(p.stamina,p.maxStamina-cost)
    assert.equal(p.hp,120)
    assert.equal(emitted(g,'parry').length,0)
    assert.equal(emitted(g,'block').length,1)
  }
  const {g,m,p,tick,keys,press}=square()
  tick(34);keys.push('guard');tick(14)
  keys.up('guard')
  assert.equal(emitted(g,'parry').length,1)
  assert.equal(m.state,'stagger')
  assert.equal(p.hp,120)
  press('heavy');tick(41)
  assert.ok(m.hp<=m.maxHp-87)
  assert.equal(emitted(g,'hit').length,1)
})

test('a heavy blow breaks a fresh guard, a light cut only reduces posture, and a missed cut does neither',()=>{
  for(const [cut,d,broken,contact] of [['heavy',1.9,true,true],['attack',1.9,false,true],['heavy',6.9,false,false]]){
    const {g,m,tick,press}=square(d)
    m.cool=2;m.guarding=1.31;m.shield=1
    press(cut);tick(36)
    assert.equal(m.hp,m.maxHp)
    assert.equal(m.state==='stagger',broken)
    assert.equal(emitted(g,'block').length,Number(contact))
    if(!broken)assert.equal(m.posture,contact?43:68)
  }
})

test('the ring crosses once, bypasses shield, and does not hit after the protected frames of a forward dodge',()=>{
  for(const dodge of [false,true]){
    const {g,m,p,tick,press,keys}=square(6,2)
    tick(82)
    assert.ok(m.fracture?.age>1.3&&m.action.type==='cast')
    tick(7)
    assert.ok(m.wave&&!m.fracture)
    const home={...m.wave}
    if(!dodge)keys.push('guard')
    tick(33)
    assert.ok(!m.wave.passed)
    if(dodge){keys.push('forward');press('dodge');keys.up('forward')}
    tick(42)
    assert.ok(m.wave.passed)
    assert.equal(dist(m.wave,home),0)
    tick(52)
    assert.equal(p.hp,dodge?120:91)
    assert.equal(emitted(g,'frozen').length,dodge?0:1)
    assert.equal(emitted(g,'crack').length,1)
    tick(34)
    assert.equal(m.wave,null)
  }
})


test('defeat returns to the third fire with health, a tonic and the same rig for a second attempt',()=>{
  const {g,m,p,press,tick}=square()
  m.rig={id:'same'}
  g.inventory.tonic=0
  tick(1080)
  assert.ok(p.dead)
  assert.equal(g.oath,4)
  assert.equal(m.visible,true)
  press('use')
  assert.equal(g.oath,3)
  assert.ok(!m.visible&&!m.action&&!m.dead&&!m.wave&&!g.inCombat)
  assert.equal(p.hp,p.maxHp)
  assert.equal(g.inventory.tonic,1)
  assert.equal(g.target,null)
  assert.equal(g.ctx.id,'beacon')
  press('use');tick(113)
  assert.equal(g.vision.mode,'rising')
  assert.equal(g.king.rig.id,'same')
  assert.equal(g.king.hp,g.king.maxHp)
  assert.equal(world.northGate.lift,0)
})

test('the knight can mount and ride west to leave the battle without crossing a wall',()=>{
  const {g,m,p,tick,press,keys}=approach()
  g.warp(5.823,-390.077,Math.PI/2)
  g.oath=4
  beginWatch(g)
  tick(22);press('use')
  assert.equal(g.ctx.id,'ride')
  press('use');tick(98)
  assert.ok(p.mounted)
  keys.push('forward')
  for(let i=0;i<221&&p.x>-.32;i++)tick(1,Math.PI/2)
  assert.ok(p.x<1.,'x='+p.x+' z='+p.z)
  assert.ok(!withinCourt(p))
  assert.equal(g.oath,3)
  assert.equal(g.quest.at,beacon)
  assert.ok(!m.visible&&!g.target&&!m.wave&&!g.inCombat&&!g.vision)
  assert.equal(emitted(g,'retreat').length,1)
})

test('the full duel plays through at several frame rates using only actions and never duplicates the reward',()=>{
  for(const fps of [30,60,90,144]){
    const {g,p,m,keys,press,tick}=approach()
    press('use')
    let count=0
    const step=dt=>{
      g.tick(keys,dt,facing(p,m));keys.end()
    }
    while(g.oath<5&&!p.dead&&count++<fps*34){
      const {tap,keys:hold}=duelControls(g)
      for(const k of keys.held)if(!hold.some(code=>bindings[code]===k))keys.up(k)
      for(const k of hold)keys.push(bindings[k])
      for(const k of tap)keys.tap(bindings[k])
      const n=Math.ceil(1/(fps*.022))
      for(let j=0;j<n;j++)step(1/(fps*n))
    }
    assert.equal(g.oath,5,'fps '+fps+' hp '+p.hp)
    assert.equal(p.hp,120)
    assert.ok(m.dead&&m.unbound&&m.visible)
    assert.equal(g.vision.mode,'release')
    assert.ok(emitted(g,'parry').length>=2)
    assert.ok(emitted(g,'crack').length>=1)
    assert.ok(!emitted(g,'frozen').length)
    assert.equal(emitted(g,'release').length,1)
    if(fps<50){tick(24);press('enter')}
    else tick(311)
    assert.ok(!m.visible&&!g.inCombat&&!g.target&&!g.vision)
    assert.equal(g.world.northGate.lift,clearGate)
    assert.equal(g.quest.at.name,'Hall of the Hart')
    const start=g.inventory.coin
    g.warp(32,-51.182,Math.PI,false)
    press('use');press('use');press('use')
    assert.equal(g.oath,6)
    assert.equal(g.inventory.coin,start+110)
    assert.equal(g.objective,null)
    press('use');press('use')
    assert.equal(g.inventory.coin,start+110)
  }
})

test('a save in either royal shot resumes at an actionable objective, without a live boss or a stuck gate',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const saves=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k,v)=>saves.set(k,v),getItem:k=>saves.get(k)}})
  try{
    const {g,tick,press}=approach()
    g.autoSave=true
    press('use');tick(141)
    assert.equal(g.vision.mode,'rising')
    assert.ok(g.save())
    const copy=new Adventure(world)
    assert.equal(copy.oath,3)
    assert.equal(copy.context().id,'beacon')
    assert.ok(copy.ready&&!copy.king.visible&&!copy.inCombat)
    const end=square(1.981)
    end.g.autoSave=true
    end.m.hp=19
    end.press('attack');end.tick(16)
    assert.equal(end.g.vision.mode,'release')
    assert.ok(end.g.save())
    const done=new Adventure(world)
    assert.equal(done.oath,5)
    assert.ok(!done.king.visible&&done.ready&&!done.target)
    assert.equal(done.world.northGate.lift,clearGate)
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else delete globalThis.localStorage
  }
})


test('the moving camera keeps both faces in view on wake-up and clears the battlements on release',()=>{
  const {g,m,tick}=approach()
  const camera=new PerspectiveCamera(55,16/9,.077,500)
  const follow=new Follow(camera,world)
  beginWatch(g)
  for(let i=0;i<261;i++){
    if(g.vision){
      follow.update(g,1/60)
      const c=camera.position
      assert.ok(c.y>world.land.floor(c.x,c.z)+.117)
      const point=V(m.x,m.y+(g.vision.t>1.79?2.29:1.617),m.z).project(camera)
      assert.ok(Math.abs(point.x)<.59&&Math.abs(point.y)<.62,JSON.stringify(point))
    }
    tick()
  }
  for(const [x,z] of [[17,-419],[28.8,-408],[8.66,-391.91]]){
    m.x=x;m.z=z;m.y=world.land.floor(x,z)
    for(let yaw=-3;yaw<3;yaw+=.417){
      m.yaw=yaw;g.vision={mode:'release',length:4.91,t:0}
      for(let i=0;i<299;i+=6){
        g.vision.t=i/60
        follow.update(g,1/60)
        const c=camera.position
        assert.ok(Number.isFinite(c.length()))
        assert.ok(c.y>world.land.floor(c.x,c.z)+.118)
      }
    }
  }
})

test('both gauntlets stay on Heartwinter throughout the two shots and every cut, with a planted point on the cast',()=>{
  const rig=new Rig(new Stage(),model('Osric')),m=wakeKing(world.land)
  const inspect=(type,u)=>{
    const contact=({sweep:.596,backhand:.596,lunge:.662,sunder:.615,cast:.637,stagger:.5})[type]
    m.action=contact?{type:type==='stagger'||type==='cast'?type:'cleave',t:u,duration:1,contact,
      heavy:type==='sunder',combo:type==='sweep'?0:type==='backhand'?1:2}:null
    m.state=type
    m.elapsed=u*(type==='rising'?4.34:4.91)
    m.wave=type==='cast'&&u>.641?{radius:2.4}:null
    m.unbound=m.dead=type==='release'
    animatePerson(rig,m,1.3+u*3)
    for(const side of [-1,1]){
      const hand=rig.point(side<0?'hand.L':'hand.R',V(),V(side*.004,-.067,-.033))
      const grip=rig.point('blade',V(),V(0,0,side<0?.115:0))
      const err=hand.distanceTo(grip)
      assert.ok(err<.001,type+' '+u+' gap '+err)
    }
    const tip=rig.point('blade',V(),V(0,0,-bladeSpan))
    assert.ok(tip.y>m.y-.011)
    assert.ok(Number.isFinite(rig.point('head').length()))
    if(type==='cast'&&u>.641&&u<.757||type==='rising'&&u<.438)assert.ok(tip.y<m.y+.011)
  }
  for(const type of ['sweep','backhand','lunge','sunder','cast','stagger','rising','release']){
    for(let i=0;i<=120;i++)inspect(type,i/120)
  }
})

test('the attack, moving ice, gate and strings are finite, distinct procedural sounds',()=>{
  for(const name of ['rime','fissure','splinters','chains','revenant','rebec']){
    const a=synthesize(name)
    assert.ok(a.length>Hz*.49)
    let energy=0
    for(const value of a){assert.ok(Math.abs(value)<=1);energy+=value*value}
    assert.ok(Math.sqrt(energy/a.length)>.016,name)
    assert.ok(Math.abs(a.at(-1))<.021||name==='splinters')
  }
})
