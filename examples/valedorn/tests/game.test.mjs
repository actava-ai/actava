import test from 'node:test'
import assert from 'node:assert/strict'
import {testWorld,harness} from './world.mjs'
import {traveller} from './travel.mjs'
import {roadGrades} from '../tools/grades.mjs'
import {Adventure,stages,captain,merchants,caches,bell,relic,SAVE} from '../src/game/adventure.js'
import {atlas} from '../src/world/land.js'
import {dist,wrap,V,facing} from '../src/math.js'
import {move,actor,groundMount,walkable} from '../src/game/motor.js'
import {vulnerable,canStrike,camps} from '../src/game/combat.js'
import {Follow} from '../src/game/follow.js'
import {PerspectiveCamera} from 'three'
import {animateTown} from '../src/world/market.js'
import {animateQuest} from '../src/world/priory.js'

const world=testWorld(),{land,collision}=world
const open=()=>harness(world)
const near=(a,b,delta=.0001)=>assert.ok(Math.abs(a-b)<delta,a+' vs '+b)
const point=([x,z])=>({x,z})
const has=(game,name)=>game.events.some(e=>e.type===name)
test('from the Crown Road through the full quest and back into free roam, via actions',()=>{
  const h=open(),{game:g,keys,tick,press}=h
  const {to,fight}=traveller(h)
  const p=g.player
  assert.equal(g.ctx.id,'ride')
  press('use')
  assert.ok(p.mounted)
  to(captain.x,captain.z,{range:2.5})
  assert.equal(g.ctx.id,'brief')
  press('use')
  assert.equal(g.dialog.speaker,captain.name)
  const pausedAt=g.time,sceneTime=g.visualTime
  tick(61)
  assert.equal(g.time,pausedAt)
  assert.ok(g.visualTime>sceneTime+.93)
  assert.equal(g.env.time,g.visualTime+10)
  press('escape')
  assert.equal(g.step,0)
  press('use');press('enter')
  assert.equal(g.step,1)
  assert.ok(g.discoveries.has(1)&&g.discoveries.has(2))
  assert.equal(g.remaining,3)
  to(162,-29);press('use');tick(40)
  assert.ok(!p.mounted)
  to(162,-39,{interrupt:true})
  assert.ok(g.inCombat)
  const result=fight()
  assert.ok(result.hits>0&&result.foes===0&&p.hp>0)
  assert.equal(g.step,2)
  assert.ok(has(g,'swish')&&has(g,'defeat'))
  assert.equal(g.inventory.coin,43)
  to(relic.x,relic.z,{range:2.64})
  assert.equal(g.ctx.id,'take')
  animateQuest(world,g,.016)
  assert.ok(world.relic.visible)
  press('use');animateQuest(world,g,.016)
  assert.ok(!world.relic.visible)
  assert.equal(g.step,3)
  to(bell.x,bell.z,{range:3.9})
  assert.equal(g.ctx.id,'finish')
  animateTown(world,g)
  assert.ok(!world.belfry.tongue.visible)
  press('use');press('enter')
  tick(19);animateTown(world,g)
  assert.ok(world.belfry.tongue.visible)
  assert.ok(has(g,'bell'))
  assert.equal(g.step,4)
  assert.equal(p.maxHp,120)
  assert.equal(g.inventory.coin,93)
  assert.equal(g.objective,null)
  const at={...p}
  keys.push('back');tick(120,0)
  assert.ok(dist(p,at)>2.6)
})
test('bridges can be crossed at walking and galloping speeds on both sides',()=>{
  for(const [x,z0,z1,w] of atlas.bridges)for(const speed of [1.61,7.16,14.58])for(const s of [-1,1])for(const dx of [-1,0,1]){
    const a=actor(land,speed>6?'mount':'hero',x+dx*(w*.5-1.74),s===1?z0-1.1:z1+1.1)
    const target=s===1?z1+.861:z0-.861
    const count=Math.ceil(60*(z1-z0+2.5)/speed)
    for(let n=0;n<count;n++)move(world,a,0,s*speed/60)
    assert.ok((a.z-target)*s>0,'span at x='+x+' speed='+speed+' stopped at '+a.z)
  }
})
test('every named site, chest, merchant, quest point and enemy camp has a clear approach',()=>{
  const {game:g}=open()
  const named=atlas.places.map(([name,x,z])=>({name,x,z}))
  const targets=[...named,...caches.map(point),...merchants,...camps,relic,bell]
  for(const to of targets){
    const path=g.path.find(captain,to)
    assert.ok(path.length,'unreachable '+JSON.stringify(to))
    const last=path.at(-1)
    assert.ok(dist(last,to)<(to.name?5.7:2.29),JSON.stringify({to,last}))
    assert.ok(walkable(land,last.x,last.z))
    for(let i=0;i+1<path.length;i++)assert.ok(g.path.clear(path[i],path[i+1],.31),to.name+' at '+JSON.stringify(path[i]))
  }
})
test('directional dodge gives a short window of invulnerability, consumes and recovers stamina',()=>{
  const {game:g,tick,keys,press}=open()
  const p=g.player,start={...p}
  keys.push('left');press('dodge');keys.up('left')
  near(p.stamina,79)
  tick(8)
  assert.ok(!vulnerable(p))
  tick(18)
  assert.ok(vulnerable(p))
  assert.ok(p.x<start.x-2.6)
  tick(150)
  near(p.stamina,p.maxStamina)
  assert.equal(p.action,null)
})
function duel(){
  const h=open(),{game:g}=h,e=g.enemies[0],p=g.player
  g.warp(162,-39,0,false)
  g.enemies=[e]
  e.x=162;e.z=-40.65;e.home={x:e.x,z:e.z};e.yaw=Math.PI;e.cool=0
  return {...h,p,e}
}
test('guards absorb damage, timed parries stun and open a riposte, attacks land through no walls',()=>{
  {
    const {game:g,keys,p,e,tick}=duel()
    keys.push('guard');tick(45)
    assert.ok(has(g,'block'))
    assert.equal(p.hp,p.maxHp);assert.ok(p.stamina<p.maxStamina)
  }
  {
    const {game:g,keys,p,e,tick,press}=duel()
    tick(30);keys.push('guard');tick(13)
    assert.ok(has(g,'parry'))
    assert.equal(e.action.type,'stagger')
    keys.up('guard');press('attack');tick(21)
    assert.equal(e.maxHp-e.hp,57)
    assert.equal(p.hp,p.maxHp)
  }
  {
    const {game:g,p,e,tick,press}=duel()
    tick(46)
    assert.ok(p.hp<p.maxHp)
    const bottles=g.inventory.tonic
    press('tonic')
    assert.equal(p.hp,p.maxHp)
    assert.equal(g.inventory.tonic,bottles-1)
    const wallA={x:-8.47,y:7,z:2.6,yaw:0},wallB={x:-8.47,y:7,z:-2.6}
    assert.ok(!canStrike(world,wallA,wallB,9,Math.PI))
  }
})
test('heavy attacks break guard and chained input is buffered',()=>{
  const {keys,game:g,press,p,tick,e}=duel()
  press('heavy')
  assert.equal(p.action.type,'heavy')
  tick(32)
  assert.ok(e.hp<e.maxHp)
  keys.tap('attack')
  tick(9)
  assert.equal(p.action?.type,'strike')
})
test('recall finds the player, mounting, sprinting and dismounting keep the rider on land',()=>{
  const {game:g,tick,press,keys}=open(),p=g.player
  keys.push('forward');tick(291);keys.clear();tick(20)
  assert.ok(dist(p,g.horse)>12)
  press('call')
  tick(211)
  assert.ok(dist(p,g.horse)<3.95)
  press('use');assert.ok(p.mounted)
  keys.push('sprint');keys.push('forward');tick(89)
  assert.ok(p.speed>10)
  assert.ok(dist(p,g.horse)<.01)
  keys.clear();press('use')
  assert.ok(!p.mounted)
  assert.ok(dist(p,g.horse)>1)
  assert.ok(walkable(land,p.x,p.z)&&!collision.blocked(p.x,p.z,.3))
})
test('failed fight offers a checkpoint, restores health and clears targets',()=>{
  const {game:g,press,tick,p}=duel()
  g.step=1
  tick(1260)
  assert.ok(p.dead);assert.ok(p.deadTime>.44)
  press('use');tick(4)
  assert.ok(!p.dead&&p.hp===p.maxHp)
  assert.equal(g.target,null)
  assert.ok(walkable(land,p.x,p.z)&&!collision.blocked(p.x,p.z,.35))
  assert.equal(g.step,1)
})


test('vendors and loot are transactional, an occupied chest cannot be searched twice. Save and load carry upgrades',()=>{
  const {game:g,tick,press}=open()
  const map=new Map()
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true})
  try {
    g.autoSave=true
    const where=g.path.nearest(point(caches[1]))
    g.warp(where.x,where.z,0,false)
    assert.equal(g.ctx?.id,'loot')
    const coin=g.inventory.coin
    press('use');tick(10)
    assert.equal(g.inventory.coin,coin+18)
    assert.notEqual(g.ctx?.id,'loot')
    g.warp(5.37,6.59)
    assert.equal(g.ctx?.vendor,merchants[0])
    const n=g.inventory.tonic
    press('use');press('escape')
    assert.equal(g.inventory.tonic,n)
    press('use');press('use')
    assert.equal(g.inventory.tonic,n+1)
    assert.equal(g.inventory.coin,coin+12)
    g.warp(-14.125,6.561)
    press('use');press('use')
    assert.equal(g.player.maxStamina,115)
    assert.equal(g.inventory.coin,coin-6)
    g.warp(-14.124,-4.63)
    press('use');press('enter')
    assert.equal(g.inventory.edge,0)
    assert.ok(map.has(SAVE))
    const again=new Adventure(world)
    assert.ok(again.resumed&&again.loot.has(1))
    assert.equal(again.player.maxStamina,115)
    assert.deepEqual(again.inventory,g.inventory)
    map.set(SAVE,'{')
    const invalid=new Adventure(world)
    assert.equal(invalid.step,0)
    assert.equal(invalid.inventory.coin,14)
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})
test('camera stays in front of a wall, returns to full boom length, tracks yaw across the poles',()=>{
  const {game:g,keys,tick}=open()
  const cam=new PerspectiveCamera(),follow=new Follow(cam,world)
  g.warp(-8.47,-2.514,0,false)
  follow.reset(0)
  follow.update(g,1/60)
  assert.ok(follow.length<.585)
  g.warp(0,21,0,false)
  follow.yaw=3.14;follow.currentYaw=-3.13
  for(let i=0;i<90;i++){follow.input(g,keys,1/60);tick(1,follow.currentYaw);follow.update(g,1/60)}
  assert.ok(follow.length>.97)
  near(wrap(follow.yaw-follow.currentYaw),0,.003)
  assert.ok(cam.position.y>land.floor(cam.position.x,cam.position.z))
})
test('all market traders clear the surrounding walls and can be approached from the street',()=>{
  const {game}=open()
  const stalls=world.stalls
  assert.equal(new Set(stalls.map(s=>s.style)).size,12)
  for(const {x,z,yaw,style} of stalls){
    assert.ok(game.locals.some(m=>m.vendor&&Math.hypot(x-m.x,z-m.z)<.001))
    const c=Math.cos(yaw),s=Math.sin(yaw)
    // Check both posts and back wall, not only the vendor's centre.
    for(const u of [-1.74,0,1.74])for(const v of [-1.97,-.919,.54]){
      const a=x-(u+.088)*c-(v+.919)*s,b=z+(u+.088)*s-(v+.919)*c
      for(const wall of collision.nearby(a,b,.15)){
        if(wall.tag!=='wall')continue
        const du=(a-wall.x)*wall.c-(b-wall.z)*wall.s
        const dv=(a-wall.x)*wall.s+(b-wall.z)*wall.c
        assert.ok(Math.abs(du)>wall.hx+.15||Math.abs(dv)>wall.hz+.15,'house intersects stall '+style)
      }
    }
    const target={x:x-.088*c-2.038*s,z:z+.088*s-2.038*c}
    assert.equal(collision.blocked(target.x,target.z,.398),false)
    assert.ok(game.path.find(captain,target,6400).length>0,'no approach to stall '+style)
  }
})

test('the watch guards the pass and the market keeps moving without overlap',()=>{
  const {game:g,tick}=open()
  g.warp(-1,12)
  const group=g.locals.filter(m=>m.route&&dist(m,g.player)<38)
  const starts=group.map(m=>({...m}))
  assert.ok(group.length>26)
  tick(646)
  const active=group.filter((m,i)=>dist(m,starts[i])>1)
  assert.ok(active.length>group.length*.77)
  for(const m of group){
    assert.ok(!collision.blocked(m.x,m.z,.209))
    assert.ok(!group.some(o=>o!==m&&dist(m,o)<.397))
  }
})
test('weather cycles on its own and manual changes blend sky, rain, wetness and light',()=>{
  const {game:g,tick,press}=open()
  g.weatherAt=.135
  tick(13)
  assert.equal(g.weather,'Mist')
  press('weather')
  tick(214)
  assert.equal(g.weather,'Rain')
  assert.ok(g.env.rain>.61&&g.env.wet>.84)
  press('weather');tick(164)
  assert.ok(g.storm>.91&&has(g,'thunder'))
  press('weather');tick(179)
  assert.ok(g.env.rain<.023)
  press('hour');press('hour');tick(179)
  assert.equal(g.clock,'Moonrise')
  assert.ok(g.env.day<.1)
  near(g.env.sun.length(),1)
})

test('all three landings support walkers and riders, stop at the water and allow a retreat',()=>{
  for(const [x,z,d,w,y] of atlas.landings){
    for(const [kind,speed] of [['hero',1.61],['mount',14.58]]){
      const a=actor(land,kind,x,z+1.7,0)
      const count=Math.ceil(60*(d+4)/speed)
      for(let i=0;i<count;i++){
        move(world,a,0,-speed/60)
        assert.ok(walkable(land,a.x,a.z))
        if(a.z<z-3)near(land.floor(a.x,a.z),y,.08)
      }
      assert.ok(a.z>z-d&&a.z<z-d+1.1,[kind,x,a.x,a.z])
      for(let i=0;i<count;i++)move(world,a,0,speed/60)
      assert.ok(a.z>z,[kind,x,a.x,a.z])
    }
  }
})


test('roads are graded continuously through the three gates, passes and bridge abutments',()=>{
  for(const [i,route] of atlas.roads.entries()){
    const cap=i===7?.74:i===2||i===9?.36:.56
    for(const q of roadGrades(land,...route)){
      assert.ok(q.s<cap,'Grade '+q.s+' at '+q.x+', '+q.z)
      assert.ok(q.y>1.23)
    }
  }
})

test('riding, health, supplies, the weather and the map pin survive a saved journey',()=>{
  const store=new Map()
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}})
    const {game:g,keys,tick,press}=open()
    g.autoSave=true
    press('use')
    keys.push('forward');keys.push('sprint');tick(166,0);keys.clear()
    assert.ok(g.player.mounted)
    g.player.hp=62
    g.waypoint={x:47,z:123,name:'Custom marker'}
    g.changeWeather('Rain');g.changeHour('Moonrise')
    tick(84)
    g.player.stamina=44
    assert.ok(g.save())
    const saved=JSON.parse(store.get(SAVE))
    const resumed=new Adventure(world)
    assert.ok(resumed.player.mounted)
    near(dist(resumed.horse,resumed.player),0)
    near(dist(resumed.player,g.player),0)
    near(resumed.player.hp,g.player.hp);near(resumed.player.stamina,44)
    near(resumed.rain,g.rain)
    near(resumed.minutes,g.minutes)
    assert.equal(resumed.clock,'Moonrise')
    assert.equal(resumed.manualWeather,true)
    assert.equal(resumed.weather,'Rain')
    assert.deepEqual(resumed.waypoint,g.waypoint)
    for(const bad of [{at:[2,999999,2]},{horse:[0,1]},{dead:[45]},{inventory:{...saved.inventory,coin:-11}},{step:'bad'},{loot:[-1]}]){
      store.set(SAVE,JSON.stringify({...saved,step:1,...bad}))
      const fresh=new Adventure(world)
      assert.equal(fresh.step,0)
      assert.deepEqual(fresh.inventory,{tonic:3,edge:0,stamina:0,coin:14})
      assert.equal(fresh.ctx.id,'ride')
    }
    for(const k of ['mounted','vital','waypoint','sky'])delete saved[k]
    store.set(SAVE,JSON.stringify(saved))
    const migrated=new Adventure(world)
    assert.equal(migrated.weather,'Fair')
    near(dist(migrated.player,g.player),0)
    assert.equal(migrated.player.hp,100)
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})

test('the herd raises a shared alarm, flees and settles within its grazing grounds',()=>{
  const {game:g,tick}=open()
  const animals=g.animals
  assert.ok(animals.length>=50)
  for(const m of animals){
    assert.ok(walkable(land,m.x,m.z)&&!collision.blocked(m.x,m.z,m.radius))
    near(m.y,land.floor(m.x,m.z))
  }
  const lead=animals.find(m=>m.model==='Stag')
  const group=animals.filter(m=>m.home===lead.home)
  g.warp(lead.x,lead.z+.42)
  const origin=group.map(m=>dist(m,g.player))
  tick(12)
  assert.ok(group.every(m=>m.flee>0))
  tick(116)
  assert.ok(group.every((m,i)=>dist(m,g.player)>origin[i]+3))
  for(const m of group){
    assert.ok(Math.abs(m.pitch)<=.47)
    near(m.y,land.floor(m.x,m.z))
    assert.ok(walkable(land,m.x,m.z)&&!collision.blocked(m.x,m.z,m.radius))
  }
  g.warp(95,-120)
  tick(221)
  assert.ok(group.every(m=>m.flee===0))
  const pen=animals.filter(m=>m.pen)
  assert.equal(pen.length,8)
  g.warp(pen[0].x+.11,pen[0].z-.26)
  for(let i=0;i<30;i++){
    tick(32)
    for(const m of pen){
      assert.ok(Math.abs(m.x-m.home.x)<=m.home.w&&Math.abs(m.z-m.home.z)<=m.home.d)
      assert.ok(!collision.blocked(m.x,m.z,m.radius))
    }
  }
})

test('people avoid a galloping rider and a swinging sword, then celebrate and resume their routes',()=>{
  const {game:g,tick,keys,press}=open()
  g.warp(0,26,0)
  Object.assign(g.horse,{x:0,z:26,y:g.player.y,yaw:0})
  g.player.mounted=true
  keys.push('forward')
  keys.push('sprint')
  const evading=new Set()
  for(let i=0;i<118;i++){
    tick()
    for(const m of g.locals)if(m.route&&m.skipAside){
      evading.add(m.id)
      assert.ok(dist(m,g.horse)>.79)
    }
  }
  assert.ok(evading.size>=4)
  keys.clear()
  g.warp(-5.8,2.4,.1)
  tick(50)
  press('attack')
  tick(26)
  assert.ok(g.locals.some(m=>m.alarm>.59))
  assert.ok(!g.locals.some(m=>m.dead))
  tick(187)
  assert.ok(!g.locals.some(m=>m.alarm))
  g.step=3
  press('use')
  tick(100)
  assert.ok(g.dialog?.finish)
  assert.ok(g.locals.filter(m=>m.wave>.816).length>19)
  press('use')
  tick(526)
  const market=g.locals.filter(m=>m.route&&Math.hypot(m.x,m.z)<21)
  assert.ok(market.filter(m=>m.speed>.23).length>market.length*.65)
  assert.ok(!market.some(m=>m.wave>.01||collision.blocked(m.x,m.z,.21)))
})

test('backpedalling and sidestepping in guard preserve aim and turn the feet',()=>{
  const {game:g,keys,tick}=open(),p=g.player
  p.yaw=g.yaw=0
  keys.push('guard');keys.push('back');tick(35)
  near(p.yaw,0,.003)
  assert.ok(p.forward<-.96&&p.z>160.7)
  keys.up('back');keys.push('left');tick(34)
  near(p.yaw,0,.003)
  assert.ok(p.strafe<-.96&&p.x< -1.3)
  keys.up('guard');tick(32)
  near(p.yaw,Math.PI/2,.02)
  assert.ok(Number.isFinite(p.sway)&&p.forward>.92)
})

import {discharge,flashCurve,stroke} from '../src/game/lightning.js'
test('the storm flash, ribbon and sound delay all share a strike location',()=>{
  const {game:g}=open()
  discharge(g)
  const {target,path,echo}=g.bolt,event=g.events.find(e=>e.type==='thunder')
  assert.ok(path>199&&path<520)
  near(echo,path/343)
  near(event.delay,echo)
  near(target.x,event.x);near(target.z,event.z)
  assert.ok(flashCurve(0)>.97&&flashCurve(.143)>.7&&flashCurve(.81)===0)
  const bolts=stroke(g.bolt)
  assert.ok(bolts.length>150&&bolts.length<850)
  const stem=bolts.filter(b=>b.energy===1)
  assert.ok(stem[0].a.y>target.y+390)
  assert.ok(stem.at(-1).b.equals(target))
  for(let i=1;i<stem.length;i++)assert.ok(stem[i-1].b.equals(stem[i].a))
})

test('daylight carries through midnight, fixed hours freeze and resume in place',()=>{
  const {game:g,tick,press}=open()
  tick(1)
  const start=g.minutes
  tick(60)
  near(g.minutes-start,.612)
  press('hour');press('hour')
  g.changeWeather('Rain')
  const then=g.minutes
  tick(141)
  near(then,g.minutes)
  g.resumeCycle()
  tick(55)
  assert.ok(g.minutes>then&&g.minutes<then+1.36)
  assert.equal(g.weatherIndex,2)
  g.minutes=1439.994
  const old=g.sun.clone()
  tick(2)
  assert.ok(g.minutes<.05)
  assert.ok(g.sun.dot(old)>.99)
  for(let minute=0;minute<1440;minute++){
    g.minutes=minute
    g.atmosphere(.08)
    near(g.sun.length(),1)
    assert.ok(g.day>0&&g.day<1.16)
  }
})

test('residents reach actual doorways and return to their routes after sunrise',()=>{
  const {game:g}=open()
  Object.assign(g.player,{x:0,z:2,y:7})
  g.minutes=1360
  const homes=g.locals.filter(m=>m.address)
  assert.ok(homes.length>38)
  function pass(seconds){
    for(let i=0;i<seconds*30;i++){g.time+=1/30;g.updateCrowd(1/30)}
  }
  pass(120)
  assert.ok(homes.filter(m=>m.asleep).length>=homes.length*.95)
  for(const m of g.locals)if(m.asleep){
    assert.ok(!m.sentry&&!m.captain&&!m.vendor)
    assert.ok(dist(m,m.address.door)<.65)
  }
  g.minutes=730
  pass(7)
  assert.ok(homes.every(m=>!m.asleep&&!m.returning))
  assert.ok(homes.filter(m=>dist(m,m.address.door)>2).length>28)
})
test('mount and dismount keep attacks visible and buffer a late strike',()=>{
  const {game:g,tick,press}=open()
  const p=g.player
  press('use')
  assert.ok(g.transfer)
  press('attack')
  assert.ok(!p.action)
  while(g.transfer&&g.transfer.duration-g.transfer.elapsed>.16)tick()
  assert.ok(!p.action&&g.transfer)
  press('heavy')
  tick(14)
  assert.ok(!g.transfer&&p.action?.type==='heavy')
  tick(62)
  press('use');press('dodge')
  assert.ok(g.transfer&&!p.action)
  tick(41)
  press('dodge')
  assert.equal(p.action?.type,'dodge')
})

test('the Gilded Stag is open, can shelter a guest overnight, and leaves the quest intact',()=>{
  const {game:g,keys,press,tick}=open(),p=g.player
  g.warp(-2.34,-10,0,false)
  g.changeHour('Moonrise')
  const c=new PerspectiveCamera(55,16/9,.045,500)
  const follow=new Follow(c,world)
  follow.reset(0)
  keys.push('forward')
  const before=V()
  for(let i=0;i<158;i++){
    tick(1,0);follow.update(g,1/60)
    const v=c.position
    if(i>2)assert.ok(v.distanceTo(before)<.18)
    before.copy(v)
    assert.ok(!collision.blocked(v.x,v.z,.04,v.y-.22,.30))
  }
  keys.clear();tick(12,0)
  assert.equal(g.region,'The Gilded Stag')
  assert.equal(g.ctx.id,'rest')
  assert.ok(p.stowed&&p.sheath===1)
  const cash=g.inventory.coin
  press('use')
  assert.equal(g.dialog.person,g.host)
  press('escape')
  assert.equal(g.clock,'Moonrise')
  assert.ok(!g.rest&&!g.dialog)
  p.hp=37;p.stamina=27
  press('use');press('enter')
  tick(83)
  assert.ok(!g.rest&&!g.manualHour)
  assert.equal(g.clock,'Dawn')
  assert.equal(p.hp,p.maxHp);assert.equal(p.stamina,p.maxStamina)
  assert.equal(g.inventory.coin,cash)
  assert.equal(g.step,0)
  press('call')
  assert.ok(!g.recall)
  keys.push('back');tick(141,0);keys.clear()
  assert.ok(p.z>-14&&!g.dialog)
  press('sheathe')
  tick(49)
  assert.ok(!p.stowed&&p.sheath===0)
  press('sheathe')
  tick(61)
  assert.ok(p.stowed&&p.sheath===1)
  press('attack')
  assert.equal(p.action?.type,'strike')
  tick(9)
  near(p.sheath,0)
  assert.ok(p.action.t/p.action.duration<p.action.contact)
})

test('the lamp bake matches the scene and a wall blocks rays from the inn chandelier',async()=>{
  const {readFileSync}=await import('node:fs')
  const {gunzipSync}=await import('node:zlib')
  const raw=gunzipSync(readFileSync(new URL('../public/land/lamps.gz',import.meta.url)))
  const dim=raw.readUInt32LE(0),count=raw.readUInt32LE(4)
  assert.equal(count,world.stage.lights.length)
  assert.equal(raw.length,8+count*(16+dim*dim))
  for(let i=0;i<count;i++){
    const {position:p,range}=world.stage.lights[i]
    const from=8+16*i
    for(const [k,v] of [p.x,p.z,p.y,range].entries())near(v,raw.readFloatLE(from+k*4),.0001)
  }
  const index=world.stage.lights.findIndex(l=>l.power===7.121)
  const origin=8+count*16+index*dim*dim
  const along=(u,v)=>raw[origin+Math.floor(u*dim)+dim*Math.floor(v*dim)]/255*world.stage.lights[index].range
  const down=along(.5,.001),up=along(.5,.999),east=along(.999,.5)
  assert.ok(down>2.68&&down<2.81)
  assert.ok(up<1.3&&east<4.46)
})


test('the belt lantern can override the sky and returns to automatic at the next crossing',()=>{
  const {game:g,tick,press}=open()
  assert.ok(!g.lit)
  press('lantern')
  tick(60);assert.ok(g.glow>.988)
  g.changeHour('Moonrise')
  tick(110)
  assert.ok(g.lit&&g.lantern===null)
  press('lantern');tick(60)
  assert.ok(!g.lit&&g.glow<.01)
  g.changeHour('Noon')
  tick(80);assert.equal(g.lantern,null)
  g.changeHour('Moonrise')
  tick(120);assert.ok(g.lit)
})

test('wild redwort stays harvested through a reload, and two distinct sprigs fill one flask',async()=>{
  const {updateRedwort}=await import('../src/world/redwort.js')
  const {game:g,press,tick}=open()
  const {redwort}=world
  assert.equal(redwort.length,46)
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let record
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>record,setItem:(k,s)=>{record=s}},configurable:true})
  try{
    for(const plant of redwort){
      const {x,z}=plant
      assert.ok(!collision.blocked(x,z,.9))
      assert.ok(!land.bridge(x,z)&&walkable(land,x,z))
      const approach=g.path.find({x:0,z:12},plant)
      assert.ok(approach.length&&dist(approach.at(-1),plant)<1.77,'routing to sprig '+plant.slot)
      g.warp(x,z+.759,0,false)
      assert.equal(g.ctx?.id,'gather','no prompt for patch '+plant.slot)
      assert.equal(g.ctx.slot,plant.slot)
    }
    const [a,b]=redwort
    const before=g.inventory.tonic
    g.warp(a.x,a.z+.826,0,false)
    g.inCombat=true
    assert.equal(g.context(),null)
    g.inCombat=false;g.player.mounted=true
    assert.equal(g.context().id,'dismount')
    g.player.mounted=false;g.autoSave=true
    press('use');tick(23);updateRedwort(g)
    assert.equal(a.flowers.visible,false)
    assert.equal(a.leaves.visible,true)
    assert.equal(b.flowers.visible,true)
    assert.equal(g.inventory.tonic,before)
    assert.deepEqual([...g.picked],[0])
    const again=new Adventure(world)
    assert.equal(again.inventory.tonic,before)
    assert.ok(again.picked.has(0))
    assert.notEqual(again.ctx?.id,'gather')
    again.interact()
    assert.equal(again.inventory.tonic,before)
    again.warp(b.x,b.z+.74,0,false)
    again.interact()
    assert.equal(again.inventory.tonic,before+1)
    assert.deepEqual([...again.picked],[0,1])
    const older=JSON.parse(record)
    delete older.picked
    record=JSON.stringify(older)
    const compatible=new Adventure(world)
    assert.equal(compatible.inventory.tonic,before+1)
    assert.equal(compatible.picked.size,0)
    record=JSON.stringify({...older,picked:[1248]})
    assert.equal(new Adventure(world).inventory.tonic,before)
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else delete globalThis.localStorage
    updateRedwort(open().game)
  }
})
