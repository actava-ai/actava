import test from 'node:test'
import {strict as assert} from 'node:assert'
import {testWorld,harness} from './world.mjs'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {model} from './actors.mjs'
import {V,dist} from '../src/math.js'
import {Adventure,SAVE} from '../src/game/adventure.js'
import {changeLivery,liveries} from '../src/game/stalls.js'
import {Rig} from '../src/actors/rig.js'
import {animatePerson} from '../src/actors/motion.js'
import {smithTools,forgedTools,hammerFace} from '../src/actors/forging.js'
import {blows,beatLength,blank,ringForge} from '../src/game/smith.js'
import {tradeProps,carryTools} from '../src/actors/trades.js'

const world=testWorld()
function counter(g,k){
  const m=g.traders.find(n=>n.trade===k)
  const a=m.yaw
  g.warp(m.x-2.374*Math.sin(a),m.z-2.374*Math.cos(a),a+Math.PI,false)
  assert.ok(['trade','browse'].includes(g.ctx?.id),'not in range for '+k)
  g.interact()
  assert.equal(g.dialog?.person,m)
  return m
}

test('each trade is represented by a distinct seller, meals are optional and capped at full health',()=>{
  const {game:g}=harness(world),p=g.player
  assert.equal(new Set(g.traders.map(m=>m.model)).size,12)
  g.inventory.coin=28
  for(const [style,cost,heal] of [[3,1,13],[4,3,28],[5,2,21],[7,4,38],[11,5,49]]){
    const coin=g.inventory.coin
    p.hp=24
    counter(g,style)
    g.choose(false)
    assert.equal(g.inventory.coin,coin)
    assert.equal(p.hp,24)
    counter(g,style)
    g.choose()
    assert.equal(g.inventory.coin,coin-cost)
    assert.equal(p.hp,24+heal)
    p.hp=p.maxHp
    counter(g,style)
    g.choose()
    assert.equal(g.inventory.coin,coin-cost)
  }
  g.inventory.coin=0
  p.hp=99
  counter(g,5);g.choose()
  assert.equal(p.hp,99)
  g.inventory.coin=2
  counter(g,5);g.choose()
  assert.equal(p.hp,100)
  assert.equal(g.inventory.coin,0)
})
test('a rumour marks a reachable route without advancing the quest or overriding a declined map change',()=>{
  const {game:g}=harness(world)
  for(const [style,name] of [[8,'Mount Rime'],[9,"The King's Hunt"],[10,"Widow's Cairn"]]){
    const mark=g.waypoint
    counter(g,style);g.choose(false)
    assert.deepEqual(g.waypoint,mark)
    counter(g,style);g.choose()
    assert.equal(g.objective.name,name)
    const path=g.path.find(g.player,g.objective)
    assert.ok(path.length&&dist(path.at(-1),g.objective)<3)
    assert.equal(g.step,0)
  }
})
test('dyes and the original crimson are interchangeable and persist after reloading',()=>{
  const {game:g}=harness(world)
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const data=new Map()
  Object.defineProperty(globalThis,'localStorage',{value:{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},configurable:true})
  try{
    g.autoSave=true
    assert.equal(changeLivery(g,3),false)
    counter(g,6);g.choose(false)
    assert.ok(!g.tailored)
    counter(g,6);g.choose()
    assert.ok(g.tailored)
    assert.equal(g.player.dye,1)
    for(let i=liveries.length-1;i>=0;i--){
      assert.ok(changeLivery(g,i))
      const again=new Adventure(world)
      assert.ok(again.tailored&&again.resumed)
      assert.equal(again.player.dye,i)
    }
    assert.equal(changeLivery(g,1000),false)
    const previous=JSON.parse(data.get(SAVE))
    delete previous.dye
    data.set(SAVE,JSON.stringify(previous))
    const again=new Adventure(world)
    assert.ok(!again.tailored&&again.resumed)
    assert.equal(again.player.dye,0)
  }finally{
    if(old)Object.defineProperty(globalThis,'localStorage',old)
    else delete globalThis.localStorage
  }
})
test('held goods stay in the palm through work, conversation and the fruit toss',()=>{
  const {game:g}=harness(world)
  const a=V(),b=V(),c=V()
  for(const m of g.traders){
    const rig=new Rig(world.stage,model(m.model))
    const work=rig.work=tradeProps(world,m.trade)
    let toss=0
    for(let i=0;i<240;i++){
      m.watch=i<120?0:1
      m.look=m.watch*.12
      animatePerson(rig,m,i/30)
      carryTools(rig)
      for(const {item,k} of work.tools){
        const hand=rig.point('hand.'+k,a,c.set(k==='R'?.004:-.004,-.067,-.033))
        hand.y+=m.scale*work.drop
        b.setFromMatrixPosition(item.world)
        assert.ok(item.visible&&a.distanceTo(b)<.0002,m.model+' '+k+' prop at '+i)
      }
      if(m.trade===0){
        a.set(0,-.144,0).applyMatrix4(work.tools[1].pos)
        b.set(.059,.013,0).applyMatrix4(work.tools[0].pos)
        assert.ok(a.distanceTo(b)<.056,'pestle left the cup')
      }
      if(work.yarn){
        rig.point('hand.L',a,c.set(-.004,-.067,-.033))
        b.set(1,0,0).applyMatrix4(work.yarn.world)
        assert.ok(a.distanceTo(b)<.0002)
        a.set(0,.151,0).applyMatrix4(work.tools[0].item.world)
        b.set(0,0,0).applyMatrix4(work.yarn.world)
        assert.ok(a.distanceTo(b)<.0002)
      }
      toss=Math.max(toss,work.drop)
    }
    if(m.trade===3)assert.ok(toss>.412&&toss<.451)
    else assert.equal(toss,0)
  }
})

test('residents can walk from the market to every residential threshold',()=>{
  const {game:g}=harness(world)
  const doors=world.houses.filter(h=>h.door)
  assert.ok(doors.length>=77)
  const square={x:-1,z:-12}
  for(const h of doors){
    const d=h.door,label=d.x.toFixed(2)+', '+d.z.toFixed(2)
    assert.ok(!world.collision.blocked(d.x,d.z,.388),'blocked sill '+label)
    assert.ok(Math.abs(h.y-world.land.floor(d.x,d.z))<.18,'floating sill '+label)
    assert.ok(doors.every(n=>n===h||dist(d,n.door)>1.87),'door swing '+label)
    const route=g.path.find(square,d)
    const end=route.at(-1)
    assert.ok(end&&dist(d,end)<1.7&&g.path.clear(end,d,.335),'unreachable door '+label)
  }
})

test('visitors stop, barter, and pay at all twelve counters',()=>{
  const {game:g}=harness(world)
  g.warp(-4.2,-.5,0,false)
  const buyers=new Set(), replies=new Set(),paid=new Set()
  const n=30
  for(let i=0;i<n*53;i++){
    g.time+=1/n
    g.updateCrowd(1/n)
    for(const seller of g.traders){
      const b=seller.buyer
      if(!b)continue
      assert.equal(b.browse,seller.trade)
      assert.ok(dist(b,seller)<3.84)
      if(b.inspect>.5)buyers.add(seller.trade)
      if(seller.chat>.6)replies.add(seller.trade)
      if(b.paid)paid.add(seller.trade)
    }
  }
  for(const seen of [buyers,replies,paid])assert.equal(seen.size,12,[...seen].join(','))
  const sales=g.events.filter(e=>e.type==='sale')
  assert.ok(sales.some(e=>e.glass)&&sales.some(e=>!e.glass))
})


test('the hammer, glow, and spatial cues agree at each impact, including during hitstop',()=>{
  const {game:g}=harness(world)
  const m=g.farrier
  const rig=new Rig(world.stage,model('Farrier'))
  const face=t=>{
    animatePerson(rig,m,t)
    forgedTools(rig)
    return hammerFace.clone().applyMatrix4(rig.forge.hammer.item.world)
  }
  rig.forge=smithTools(world)
  const target=V(m.x-blank.x,m.y+blank.y,m.z-blank.z)
  for(const beat of blows){
    assert.ok(face(beat).distanceTo(target)<.0001)
    assert.ok(face(beat-.05).y>target.y+.17)
    assert.ok(face(beat+.05).y>target.y+.015)
  }
  Object.assign(g.player,{x:m.x+2,z:m.z+1,y:7})
  for(let hz of [30,60,144]){
    g.events.length=0
    g.time=0
    for(let i=1;i<=Math.ceil(hz*beatLength*3);i++){
      g.time=i/hz
      ringForge(g,i%4===0?1/hz:.173/hz)
      ringForge(g,1/hz)
    }
    assert.deepEqual(g.events.map(e=>e.blow),Array.from({length:18},(_,i)=>i%6))
    for(const e of g.events)assert.ok(e.type==='smith'&&target.distanceTo(e)<.0001)
  }
})


test('rain lands on the cloth above every trader, including the gaps between the spars',()=>{
  const roofs=gunzipSync(readFileSync(new URL('../public/land/roofs.gz',import.meta.url)))
  assert.equal(world.stalls.length,12)
  for(const {x,z,yaw,style} of world.stalls){
    const s=Math.sin(yaw),c=Math.cos(yaw)
    for(let u=-1.4;u<=1.41;u+=.18)for(let v=-.72;v<1.42;v+=.18){
      const a=x-u*c-v*s,b=z+u*s-v*c
      const k=Math.floor(a*4)+2048+(Math.floor(b*4)+2048)*4096
      const top=roofs.readUInt16LE(k*2)/64-64-world.land.floor(a,b)
      assert.ok(top>2.5&&top<4.35,'uncovered cloth at stall '+style+' '+a+', '+b)
    }
  }
})
