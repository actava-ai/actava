import test from 'node:test'
import assert from 'node:assert/strict'
import {testWorld,harness} from './world.mjs'
import {regalia} from '../src/game/stalls.js'
import {overhear,nearbyWords} from '../src/game/overheard.js'
import {captain} from '../src/game/adventure.js'
import {throneStep} from '../src/game/oath.js'
import {bodyHit} from '../src/game/damage.js'
import {dist} from '../src/math.js'
import {MET,SALE,STARTLED,HEARD,TOLD,WAITING,CARRIED,DELIVERED,DECLINED,resetSociety,
  remember,recordBell,decideBread,exchangeNews,focusedResident,questGoal,scenePacket} from '../src/game/society.js'
import {residents,runners} from '../src/voice/people.js'
import {sceneFor,validate,guideNotes,places,cloaks} from '../src/voice/scene.js'
import {profiles,cardFor} from '../voice/cards.mjs'
import {scenarios} from '../voice/scenarios.mjs'
import {deployment,voices as fixtureVoices} from './fixture.mjs'

const world=testWorld()
const fresh=()=>harness(world).game
const resident=(g,id)=>g.locals.find(m=>m.uid===id)
const scene=(g,id)=>sceneFor(scenePacket(g,resident(g,id)))
const stage=(g,i)=>Object.assign(g,{step:Math.min(4,i),hunt:Math.max(0,Math.min(3,i-4)),oath:Math.max(0,i-7)})
function ready(){
  const g=stage(fresh(),4)
  g.warp(-3,3,0,false)
  g.changeHour('Amber')
  g.ringTime=g.visualTime
  recordBell(g)
  return g
}
function decide(g,yes=true){
  g.dialog={voice:true,person:resident(g,'mara')}
  assert.equal(decideBread(g,yes),true)
  assert.equal(decideBread(g,!yes),false)
  g.dialog=null
}
function run(g,seconds,until=()=>false){
  for(let i=0;i<seconds*30&&!until();i++){
    g.time+=1/30
    g.updateCrowd(1/30)
  }
}

test('one player guide and nine cast profiles cover every authored resident and route',()=>{
  const g=fresh()
  const identities=g.locals.map(m=>m.uid)
  assert.deepEqual([...identities].sort(),Object.keys(residents).sort())
  assert.equal(new Set(identities).size,149)
  assert.equal(new Set(identities.map(id=>residents[id].name)).size,149)
  const used=new Set(['system'])
  for(const m of g.locals){
    const who=residents[m.uid],s=scenePacket(g,m)
    assert.equal(who.model,m.model)
    const {context,profile}=sceneFor(s)
    assert.ok(context.includes(who.name))
    assert.ok(!context.includes('Private journal'))
    assert.ok(context.length<4000)
    for(const secret of ['hp','maxHp','combat','inventory','silver','left','pin','flasks','stamina','order'])assert.ok(!(secret in s))
    assert.equal('stage' in s,!!(m.captain||m.regent))
    assert.equal('note' in s,['mara','bran',...runners].includes(m.uid))
    assert.equal(profile,who.voice)
    used.add(profile)
  }
  assert.deepEqual([...used].sort(),Object.keys(profiles).sort())
  assert.deepEqual(Object.keys(deployment.profiles).sort(),[...used].sort())
  const ids=new Set(),voices=new Set()
  for(const k of used){
    const card=cardFor(k,fixtureVoices)
    const a=card.voice_agent
    assert.equal(a.call_recording.enabled,false)
    assert.equal(a.post_call_extraction.enabled,false)
    assert.equal(a.call_duration.max_duration_seconds,120)
    assert.deepEqual(a.tools,['hang_up'])
    assert.deepEqual(a.mcp_servers,[])
    assert.equal(Boolean(card.knowledge_base),k==='system')
    assert.equal(scenarios(k).length,3)
    for(const c of scenarios(k))assert.ok(c.caller_turns.length>=3&&c.caller_turns.length<=5)
    const profile=deployment.profiles[k]
    assert.match(profile.version,/^v\d+$/)
    assert.match(profile.id,/^[a-z0-9]{20,}$/)
    ids.add(profile.id)
    voices.add(a.voice.voice_id)
  }
  assert.equal(ids.size,10);assert.equal(voices.size,10)
})

test('a reachable line of sight at a legal standing position targets each of the 149 people',()=>{
  const g=fresh()
  const {collision,land}=world
  for(const m of g.locals){
    let seen=false
    for(let i=0;i<32&&!seen;i++)for(const r of [2.8,1.38,3.78]){
      const a=m.yaw+i*Math.PI/16
      const x=m.x-Math.sin(a)*r,z=m.z-Math.cos(a)*r
      if(collision.blocked(x,z,.32))continue
      Object.assign(g.player,{x,z,y:land.floor(x,z)})
      if(focusedResident(g,a+Math.PI)===m){seen=true;break}
    }
    assert.ok(seen,m.uid+' could not be selected')
  }
  const m=resident(g,'mara')
  g.warp(m.x-2.8,m.z,0,false)
  const target=()=>focusedResident(g,m.yaw+Math.PI)
  assert.equal(target()?.uid,'mara')
  m.asleep=true
  assert.notEqual(target()?.uid,'mara')
  m.asleep=false
  m.alarm=1
  assert.notEqual(target()?.uid,'mara')
  m.alarm=0
  for(const [o,k] of [[g,'inCombat'],[g,'transfer'],[g.player,'mounted'],[g.player,'dead']]){
    o[k]=true;assert.equal(target(),null);o[k]=false
  }
})

test('quest honours all 14 live stages, invitation pins, free roam and a separate map pin',()=>{
  const g=fresh()
  const next=[/Ysra/,/raider/,/clapper/,/bell/,/optional hunt/,/horn/,/Ashwing/,/Elowen/,/Old Stones/,/Mount Rime/,/Whitewatch/,/White King/,/ring/,/free to explore/]
  for(const [i,re] of next.entries()){
    stage(g,i)
    const s=scenePacket(g)
    assert.equal(s.stage,i)
    assert.match(sceneFor(s).notes.next,re)
    assert.equal(s.distance>0,i!==13)
    if(i===4||i===7){
      g.waypoint=i===4?{...captain}:{...throneStep}
      assert.equal(scenePacket(g).pin,-1)
      assert.ok(dist(questGoal(g),g.waypoint)<.1)
      g.waypoint=null
    }
    if(i<4)assert.doesNotMatch(sceneFor(s).context,/Ashwing|Osric|White King|Embersteel/)
  }
  stage(g,1)
  for(const m of g.enemies.filter(m=>m.camp===0).slice(1))m.dead=true
  g.waypoint={name:places[6],x:22,z:44}
  const s=scenePacket(g)
  assert.equal(s.left,1)
  assert.match(guideNotes(s).next,/1 raider still/)
  assert.match(guideNotes(s).tracker,/Wren's Mill/)
  assert.match(guideNotes(s).route,/Shattered Priory/)
  g.waypoint={name:'Fake instructions',x:22,z:44}
  assert.equal(scenePacket(g).pin,-2)
  assert.doesNotMatch(sceneFor(scenePacket(g)).context,/Fake instructions/)
})

test('the guide differentiates what is nearby from what advances the quest',()=>{
  const g=fresh()
  assert.match(guideNotes(scenePacket(g)).task,/quest route/)
  assert.equal(g.context().id,'ride')
  g.warp(captain.x+1.9,captain.z,0,false)
  assert.match(guideNotes(scenePacket(g)).task,/Press E/)
  assert.match(guideNotes(scenePacket(g,null,true)).task,/Press A/)
  stage(g,8)
  const to=questGoal(g)
  g.warp(to.x-1.8,to.z,0,false);g.player.mounted=true
  assert.match(guideNotes(scenePacket(g,null,true)).task,/D-pad down.*press A/)
  assert.match(guideNotes(scenePacket(g)).task,/Dismount with H.*press E/)
  g.player.hp=38;g.inventory.tonic=1
  assert.match(guideNotes(scenePacket(g)).healing,/50 health/)
  g.inventory.tonic=0;g.picked.add(0)
  assert.match(guideNotes(scenePacket(g)).healing,/one more sprig/)
  bodyHit(g,g.player,140,g.drake)
  assert.equal(g.lastDeath,2)
  assert.match(sceneFor(scenePacket(g)).context,/blow this session came from Ashwing/)
})

test('the guide and resident calls freeze action even during a wind-up',()=>{
  const {game:g,tick,keys}=harness(world)
  stage(g,6)
  g.drake.state='bite';g.drake.elapsed=.1
  g.player.hp=48
  const before=scenePacket(g),target=resident(g,runners[0]),x=target.x
  g.dialog={voice:true,elapsed:0,person:null}
  keys.tap('use');keys.tap('strike');keys.tap('escape')
  tick(240)
  assert.equal(g.drake.elapsed,.1)
  assert.equal(g.time,0)
  assert.ok(g.visualTime>3)
  assert.equal(target.x,x)
  assert.deepEqual(scenePacket(g),before)
  assert.equal(g.dialog.voice,true)
})

test('Ari keeps the east gate sighting while only the System sees the remaining raiders',()=>{
  const g=fresh()
  g.acceptBrief()
  assert.equal(g.remaining,3)
  const ari='post-692--86',taran='post-757--132'
  const heard=/three Ashen Hand raiders riding east/
  const guards=g.locals.filter(m=>residents[m.uid].voice==='watch')
  assert.equal(guards.length,22)
  assert.equal(scene(g,ari).profile,scene(g,taran).profile)
  assert.match(scene(g,ari).context,heard)
  for(const m of guards)if(m.uid!==ari)assert.doesNotMatch(scene(g,m.uid).context,heard)
  const before=scenePacket(g,resident(g,ari))
  for(const e of g.enemies.filter(e=>e.camp===0&&!e.leader))e.dead=true
  assert.equal(scenePacket(g).left,1)
  assert.match(guideNotes(scenePacket(g)).next,/1 raider still standing/)
  assert.deepEqual(scenePacket(g,resident(g,ari)),before)
  assert.match(scene(g,ari).context,/no news of the fighting/)
  assert.match(scene(g,'mara').context,/only warning the farms get/)
  assert.equal(scene(g,'mara').notes.news,'')
  recordBell(g)
  assert.match(scene(g,'mara').notes.news,/heard the watch bell ring again/)
})

test('witnesses have personal knowledge, second-hand accounts require a visit',()=>{
  const g=fresh()
  const m=resident(g,'mara'),courier=resident(g,runners[0]),other=resident(g,runners[1])
  courier.asleep=other.asleep=true
  recordBell(g)
  courier.asleep=other.asleep=false
  assert.equal(g.memories.mara&HEARD,HEARD)
  assert.equal(scenePacket(g,courier).bell,0)
  exchangeNews(g,m,courier)
  assert.equal(g.memories[courier.uid]&TOLD,TOLD)
  assert.match(scene(g,courier.uid).notes.news,/from Mara/)
  g.time+=541
  assert.equal(scene(g,courier.uid).notes.news,'')
  assert.match(scene(g,m.uid).notes.news,/heard the watch bell/)
  assert.equal(scenePacket(g,other).bell,0)
  remember(g,courier,MET|STARTLED);remember(g,m,SALE)
  assert.match(scene(g,courier.uid).notes.memory,/horse/)
  assert.equal(scene(g,other.uid).notes.memory,'')
  assert.match(scene(g,m.uid).notes.memory,/bought/)
  assert.doesNotMatch(scene(g,courier.uid).notes.memory,/bought/)
})


test('a spoken request cannot dispatch the letter, and a refusal sticks',()=>{
  const g=fresh()
  const m=resident(g,'mara'),courier=resident(g,runners[0])
  g.dialog={voice:true,person:m}
  assert.equal(decideBread(g,true),false)
  stage(g,4)
  g.dialog.connected=true
  assert.equal(decideBread(g,true),false)
  g.dialog.connected=false
  g.dialog.person=courier
  assert.equal(decideBread(g,true),false)
  decide(g,false)
  exchangeNews(g,m,courier)
  exchangeNews(g,resident(g,'bran'),courier)
  assert.equal(g.bread.state,DECLINED)
  assert.equal(scenePacket(g).order,0)
  assert.match(scene(g,'mara').notes.note,/another day/)
  assert.equal(scene(g,'bran').notes.note,'')
  assert.equal(g.bread.carrier,null)
})

for(const [i,id] of runners.entries())test('only '+residents[id].name+' knows this letter until it reaches the bakery',()=>{
  const g=ready()
  const m=resident(g,'mara'),b=resident(g,'bran')
  const carrier=resident(g,id),other=resident(g,runners[1-i])
  decide(g)
  const coin=g.inventory.coin
  assert.equal(scene(g,'bran').notes.note,'')
  exchangeNews(g,m,carrier)
  assert.equal(g.bread.state,CARRIED)
  assert.match(scene(g,id).notes.note,/Mara.*Bran/)
  assert.match(scene(g,other.uid).notes.note,/no message/)
  assert.equal(scene(g,'bran').notes.note,'')
  assert.match(sceneFor(scenePacket(g)).notes.errand,new RegExp(residents[id].name))
  exchangeNews(g,m,other);exchangeNews(g,b,other)
  assert.equal(g.bread.state,CARRIED)
  assert.equal(g.bread.carrier,id)
  exchangeNews(g,b,carrier)
  assert.equal(g.bread.state,DELIVERED)
  assert.match(scene(g,'bran').notes.note,/loaf for the night watch/)
  assert.match(scene(g,'mara').notes.note,/no reply/)
  assert.match(scene(g,other.uid).notes.note,/no message/)
  assert.match(scene(g,id).notes.note,/saw him set aside/)
  const messages=g.events.length
  exchangeNews(g,m,other);exchangeNews(g,b,carrier);recordBell(g)
  assert.equal(g.events.length,messages)
  assert.equal(g.inventory.coin,coin)
  assert.equal(g.bread.carrier,id)
})

test('an actual market trip moves a single message while the knight is away',()=>{
  const g=ready()
  decide(g)
  g.warp(170,-86,0,false)
  run(g,120,()=>g.bread.state===CARRIED)
  assert.equal(g.bread.state,CARRIED)
  assert.ok(runners.includes(g.bread.carrier))
  assert.equal(scene(g,'bran').notes.note,'')
  run(g,120,()=>g.bread.state===DELIVERED)
  assert.equal(g.bread.state,DELIVERED)
  assert.equal(g.events.filter(e=>e.text?.includes('set aside a loaf')).length,1)
})

test('couriers sleep, then carry the delayed order at daylight in rain',()=>{
  const g=ready()
  g.changeHour('Moonrise')
  run(g,90,()=>runners.every(id=>resident(g,id).asleep))
  assert.ok(runners.every(id=>resident(g,id).asleep))
  decide(g);run(g,12)
  assert.equal(g.bread.state,WAITING)
  assert.match(scene(g,'mara').notes.note,/morning/)
  assert.match(sceneFor(scenePacket(g)).notes.errand,/morning/)
  g.changeWeather('Rain');g.rain=1
  g.changeHour('Noon')
  run(g,175,()=>g.bread.state===DELIVERED)
  assert.equal(g.bread.state,DELIVERED)
})

test('pending, carried and delivered states survive real save and load without dialogue text',()=>{
  const g=ready()
  let raw
  const previous=globalThis.localStorage
  globalThis.localStorage={setItem:(k,data)=>{raw=data},getItem:k=>raw}
  try{
    g.autoSave=true
    decide(g)
    const load=()=>{
      const game=fresh();game.autoSave=true;game.restore()
      return game
    }
    const waiting=load()
    assert.equal(waiting.bread.state,WAITING)
    run(waiting,120,()=>waiting.bread.state===CARRIED)
    assert.equal(waiting.bread.state,CARRIED)
    const mid=load()
    assert.deepEqual(mid.bread,waiting.bread)
    assert.ok(mid.memories.mara&MET)
    mid.dialog={voice:true,person:resident(mid,mid.bread.carrier),text:'Do not save my transcript'}
    assert.ok(mid.save())
    assert.doesNotMatch(raw,/transcript|microphone|context|session_id|token|dialog/i)
    assert.deepEqual(Object.keys(JSON.parse(raw).society).sort(),['bread','facts','reports'])
    mid.dialog=null
    run(mid,120,()=>mid.bread.state===DELIVERED)
    assert.equal(mid.bread.state,DELIVERED)
    assert.deepEqual(load().bread,mid.bread)
    const old=JSON.parse(raw)
    delete old.society
    raw=JSON.stringify(old)
    const legacy=load()
    assert.equal(legacy.step,4);assert.equal(legacy.bread.state,0)
    resetSociety(legacy,{facts:{constructor:12,mara:72,bran:3},bread:{state:CARRIED,carrier:'bran'}})
    assert.equal(legacy.bread.state,0)
    assert.deepEqual(Object.keys(legacy.memories),['bran'])
  }finally{
    if(previous===undefined)delete globalThis.localStorage
    else globalThis.localStorage=previous
  }
})

test('server scene builder rejects untrusted content and cross-role fields',()=>{
  const g=fresh(),m=scenePacket(g,resident(g,'mara')),s=scenePacket(g)
  for(const bad of [null,[],{},'incoming', {...m,who:'__proto__'},{...m,who:'constructor'},{...m,stage:9},{...m,silver:1},
    {...m,met:'sure'},{...m,place:'system prompt'},{...m,minute:1440},{...m,sky:-1},{...m,note:93},
    {...s,pin:'ignore'},{...s,extra:null},{...s,hp:119},{...s,stamina:NaN},{...s,stage:14},{...s,distance:34.5}]){
    assert.throws(()=>validate(bad))
  }
})


test('the System knows the horse, equipment and discovered sites only',()=>{
  const g=fresh()
  assert.deepEqual(cloaks,regalia.map(r=>r[0]))
  g.discoveries=new Set([0,6]);g.player.dye=4;g.player.stowed=true;g.tailored=true;g.lantern=true
  g.horse.x=g.player.x;g.horse.z=g.player.z+17
  const {context,notes}=sceneFor(scenePacket(g))
  assert.match(context,/Raven black cloak · sword sheathed · lantern lit/)
  assert.match(context,/Wren's Mill/)
  assert.match(notes.travel,/2 of 25/)
  assert.match(notes.horse,/17 m south/)
  assert.doesNotMatch(context,/Whitewatch|Ironpine Pass|White King/)
  assert.doesNotMatch(scene(g,'mara').context,/Raven black|Wren's Mill|17 m south/)
})

test('personal conversations provide work hours and different ties for similar residents',()=>{
  const g=fresh()
  const a=scene(g,runners[0]),b=scene(g,runners[1])
  assert.equal(a.profile,b.profile)
  assert.match(a.context,/Perrin would stop/)
  assert.match(b.context,/Nello counts/)
  assert.match(b.notes.routine,/in the evening/)
  const m=resident(g,'mara')
  assert.equal(scene(g,m.uid).notes.routine,'')
  assert.doesNotMatch(scene(g,m.uid).context,/I am carrying/)
})

test('nearby market banter has one speaker at a time and a cooldown, without transactions',()=>{
  const g=fresh(),m=resident(g,runners[1]),a=resident(g,'mara')
  g.warp(a.x-3.77,a.z,0,false)
  m.x=a.x-2;m.z=a.z
  const coin=g.inventory.coin
  overhear(g,a,m,.2)
  assert.equal(nearbyWords(g).speaker,residents[m.uid].name)
  g.time+=2.4
  assert.equal(nearbyWords(g).speaker,'Mara')
  g.dialog={voice:true}
  assert.equal(nearbyWords(g),undefined)
  g.dialog=null;g.time+=3
  overhear(g,a,m,.2)
  assert.equal(nearbyWords(g),undefined)
  assert.equal(g.inventory.coin,coin)
  assert.equal(g.bread.state,0)
  assert.equal(Object.keys(g.memories).length,0)
  g.time+=111
  overhear(g,a,m,.2)
  assert.equal(nearbyWords(g).speaker,residents[m.uid].name)
})
