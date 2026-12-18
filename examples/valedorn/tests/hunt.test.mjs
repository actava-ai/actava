import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {testWorld,harness} from './world.mjs'
import {model} from './actors.mjs'
import {huntControls} from '../tools/hunt.mjs'
import {Adventure,captain,bell,SAVE} from '../src/game/adventure.js'
import {Follow} from '../src/game/follow.js'
import {bindings} from '../src/game/input.js'
import {contract,horn,roost,updateDrake,spawnDrake,summon,acceptHunt} from '../src/game/drake.js'
import {Rig} from '../src/actors/rig.js'
import {animateDrake} from '../src/actors/ashwing.js'
import {Hz,synthesize} from '../src/audio/synthesis.js'
import {dist,V,wrap} from '../src/math.js'
import {holdingPose} from '../src/game/flight.js'
const world=testWorld(),{land}=world

function start(x=29.81,z=-126){
  const h=harness(world),{game:g,press}=h
  g.step=3
  g.warp(bell.x+2.9,bell.z,0,false)
  press('use')
  assert.equal(g.step,4)
  press('use')
  assert.equal(g.objective,null)
  g.warp(captain.x+.34,captain.z+2,0,false)
  assert.equal(g.ctx.id,'offer')
  press('use');press('escape')
  assert.equal(g.hunt,0)
  press('use');press('use')
  assert.equal(g.hunt,1)
  assert.equal(g.objective,horn)
  const path=g.path.find(g.player,horn)
  assert.ok(dist(path.at(-1),horn)<3.54)
  g.warp(x,z,-.196,false)
  assert.equal(g.ctx.id,'horn')
  press('use')
  assert.equal(g.hunt,2)
  assert.equal(g.target,g.drake)
  return h
}
function duel(h,every=1){
  const {game:g,keys}=h
  const f=new Follow(new PerspectiveCamera(),world)
  const states=new Set()
  f.reset(g.yaw)
  for(let i=0;i<60*66;i++){
    states.add(g.drake.state)
    if(g.player.dead||g.drake.dead)break
    if(i%every===0){
      const moves=huntControls(g)
      for(const name of Object.keys(bindings)){
        if(moves.keys.includes(name))keys.push(bindings[name])
        else keys.up(bindings[name])
      }
      for(const name of moves.tap)keys.tap(bindings[name])
    }
    f.input(g,keys,1/60)
    g.tick(keys,1/60,f.currentYaw);keys.end()
    assert.ok(Number.isFinite(g.drake.yaw)&&Number.isFinite(g.drake.y))
  }
  return states
}
test('Ashwing clears the peaks on patrol and never forces the hunt on a traveller',()=>{
  const {game:g}=harness(world)
  g.warp(horn.x,horn.z+2.3,0,false)
  assert.equal(g.context(),null)
  const m=g.drake
  let min=Infinity,start=m.angle
  while(m.angle<start+Math.PI*2){
    updateDrake(g,.041)
    min=Math.min(min,m.y-land.floor(m.x,m.z))
    assert.ok(m.angle<start+7)
  }
  assert.ok(min>29)
  assert.ok(!g.inCombat&&!g.target&&g.hunt===0)
})
test('the folded wing clears the flank and grounded paws follow uneven ground',()=>{
  const {game:g}=start()
  const m=g.drake
  assert.deepEqual(model('Ashwing').joints,model('AshwingFar').joints)
  const rig=new Rig(world.stage,model('Ashwing'))
  Object.assign(m,{x:roost.x,z:roost.z,y:land.floor(roost.x,roost.z),air:0,spread:0,flightPitch:0,flightRoll:0,yaw:0})
  for(let i=0;i<128;i++){
    const t=i*.063
    m.step=i/116;m.walk=+(i>35)
    animateDrake(rig,m,t,land)
    for(const k of ['L','R']){
      const wing=rig.point('end0.'+k)
      assert.ok(wing.y>m.y+2.9&&Math.abs(wing.x-m.x)>2&&Math.abs(wing.x-m.x)<3.2)
      for(const name of ['front3.','back3.']){
        const foot=rig.point(name+k),height=foot.y-land.floor(foot.x,foot.z)
        assert.ok(height>.151&&height<(m.walk?.512:.18))
      }
    }
  }
  m.air=m.spread=1;m.beat=0
  animateDrake(rig,m,0,land)
  assert.ok(rig.point('end0.L').distanceTo(rig.point('end0.R'))>16)
  assert.ok(m.mouth.distanceTo(V(m.x,m.y,m.z))>4.49)
})
test('the optional hunt rewards timed parries and dodges, preserves free roam and pays once',()=>{
  const h=start(),g=h.game,inv=g.inventory.coin
  const states=duel(h)
  for(const state of ['swoop','fire','tail','bite','dazed','vault','dead'])assert.ok(states.has(state),state)
  assert.equal(g.step,4)
  assert.equal(g.hunt,3)
  assert.ok(g.drake.dead&&g.ready)
  assert.equal(g.quest,contract[3]);assert.equal(g.objective,null)
  assert.ok(!g.target&&!g.inCombat)
  assert.ok(g.events.some(e=>e.type==='parry'))
  assert.ok(g.events.some(e=>e.type==='dodge'))
  assert.equal(g.events.filter(e=>e.type==='impact').length,2)
  assert.equal(g.inventory.coin,inv+85)
  g.warp(30,-126.3,0,false)
  h.press('use')
  assert.equal(g.hunt,3)
  assert.equal(g.inventory.coin,inv+85)
})
test('delayed inputs and approaches from the far sides of the horn remain playable',()=>{
  for(const [angle,stride] of [[1.45,4],[2.9,7],[7.25,11]]){
    const h=start(horn.x+Math.sin(angle)*2.87,horn.z+Math.cos(angle)*2.87)
    duel(h,stride)
    assert.equal(h.game.hunt,3)
  }
})
test('a defeat returns the player to the field with the horn available for another attempt',()=>{
  const {game:g,press,tick}=start()
  tick(2600)
  assert.ok(g.player.dead)
  press('use')
  assert.ok(g.ready&&g.player.hp===120&&!g.inCombat)
  assert.equal(g.hunt,1)
  assert.equal(g.objective,horn)
  assert.ok(dist(g.player,horn)<6)
  assert.ok(!world.collision.blocked(g.player.x,g.player.z,.34))
  g.warp(horn.x,horn.z+2,0,false);press('use')
  assert.equal(g.drake.hp,g.drake.maxHp)
  assert.equal(g.drake.state,'swoop')
})
test('a save during the hunt allows retry and a finished hunt keeps its reward',()=>{
  const prior=globalThis.localStorage
  const slots={}
  globalThis.localStorage={getItem:k=>slots[k]??null,setItem:(k,v)=>slots[k]=v}
  try{
    const h=start(),g=h.game
    g.autoSave=true
    assert.ok(g.save())
    assert.equal(JSON.parse(slots[SAVE]).hunt,1)
    const restored=new Adventure(world)
    assert.equal(restored.hunt,1)
    assert.equal(restored.ctx.id,'horn')
    duel(h)
    const winner=new Adventure(world)
    assert.equal(winner.hunt,3)
    assert.ok(winner.drake.dead&&winner.drake.deadTime>47)
    assert.equal(winner.inventory.coin,g.inventory.coin)
    assert.equal(winner.objective,null)
  }finally{
    if(prior)globalThis.localStorage=prior
    else delete globalThis.localStorage
  }
})
test('the horn, creature calls and fire signals are finite and normalized',()=>{
  for(const k of ['ward','roar','snarl','wing','inhale','torrent']){
    const a=synthesize(k)
    assert.ok(a.length>Hz*.6)
    const peak=a.reduce((v,x)=>Math.max(v,Math.abs(x)),0)
    assert.ok(peak>.88&&peak<1.,k+' amplitude '+peak)
  }
})

test('Ashwing banks in from its patrol and lifts off on retreat without replacing the actor',()=>{
  const {game:g}=harness(world)
  const p=g.player
  const step=(m,dt=1/30)=>{
    const {x,y,z,yaw}=m
    updateDrake(g,dt)
    assert.equal(g.drake,m)
    assert.ok(Math.hypot(m.x-x,m.y-y,m.z-z)<dt*43,'excessive flight speed')
    assert.ok(Math.abs(wrap(m.yaw-yaw))<dt*1.7,'abrupt turn')
  }
  for(let i=0;i<72;i++){
    g.warp(horn.x-1.91,horn.z+1.81,0,false)
    const m=g.drake=spawnDrake(land,i*Math.PI/36)
    const initial=V(m.x,m.y,m.z)
    acceptHunt(g)
    assert.equal(initial.distanceTo(m),0)
    assert.equal(m.state,'circuit')
    const stop=i%3===2?34:i%3===1?427:0
    for(let j=0;j<stop;j++){
      step(m)
      assert.ok(m.y-land.floor(m.x,m.z)>22.)
    }
    const prior=V(m.x,m.y,m.z)
    summon(g)
    assert.equal(prior.distanceTo(m),0)
    assert.ok(m.elapsed> -19)
    while(m.elapsed<3.67)step(m)
    assert.ok(m.landed&&m.air===0&&dist(m,roost)<.03)
    assert.ok(Math.abs(m.y-land.floor(m.x,m.z))<.03)
    p.z+=36.
    step(m)
    assert.equal(g.hunt,1)
    assert.equal(m.state,'circuit')
    assert.equal(g.target,null)
    for(let j=0;j<396;j++)step(m)
    assert.ok(!m.path&&m.y>110&&m.air===1)
  }
})

test('the locked camera frames the incoming drake and rider across the ward horn approach',()=>{
  const {game:g,keys}=harness(world)
  const p=g.player
  let approaches=0
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18
    const x=horn.x+Math.sin(a)*2.791,z=horn.z+Math.cos(a)*2.791
    if(world.collision.blocked(x,z,.34))continue
    approaches++
    g.warp(x,z,0,false)
    const c=new PerspectiveCamera(55,16/9,.08,6600)
    const f=new Follow(c,world)
    f.reset(0)
    const m=g.drake=spawnDrake(land,a)
    holdingPose(m,a*1.911)
    summon(g)
    const prior=V()
    while(m.elapsed<4.31){
      prior.copy(c.position)
      f.input(g,keys,1/60)
      updateDrake(g,1/60)
      f.update(g,1/60)
      if(m.elapsed<-.5)continue
      const helmet=V(p.x,p.y+1.625,p.z).project(c)
      const chest=V(m.x,m.y+1.9,m.z).project(c)
      assert.ok(Math.abs(helmet.x)<.9&&Math.abs(helmet.y)<.84,'player outside frame')
      assert.ok(Math.abs(chest.x)<.74&&Math.abs(chest.y)<.75,'boss outside frame')
      assert.ok(prior.distanceTo(c.position)<.167,'camera snapped')
    }
  }
  assert.ok(approaches>=28)
  const from=V(horn.x,land.floor(horn.x,horn.z)+1,horn.z+3)
  const to=from.clone();to.z-=6
  assert.ok(world.collision.cast(from,to,.1,false)<1)
  assert.equal(world.collision.cast(from,to,.1,false,true),1)
})
