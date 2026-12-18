import test from 'node:test'
import assert from 'node:assert/strict'
import {testWorld,harness} from './world.mjs'
import {bodyHit,start,stun} from '../src/game/damage.js'
import {combatInput,closest} from '../src/game/combat.js'
import {inSight,nextOpponent} from '../src/game/targeting.js'
import {bindings} from '../src/game/input.js'

const world=testWorld()

function skirmish(){
  const h=harness(world),g=h.game
  g.warp(163,-39,0,false)
  const raiders=g.enemies.slice(0,3)
  for(let i=0;i<3;i++){
    const e=raiders[i]
    Object.assign(e,{x:163+(i-1)*2.5,z:-44,y:16,yaw:Math.PI,cool:8})
  }
  return {...h,g,p:g.player,left:raiders[0],middle:raiders[1],right:raiders[2]}
}
test('brackets cycle by screen angle and a locked kill transfers to the nearest visible fighter',()=>{
  const {g,p,left,middle,right,press}=skirmish()
  press('lock')
  assert.equal(g.target?.id,middle.id)
  press(bindings.BracketRight)
  assert.equal(g.target?.id,right.id)
  press(bindings.BracketRight)
  assert.equal(g.target?.id,left.id)
  press(bindings.BracketLeft)
  assert.equal(g.target?.id,right.id)
  bodyHit(g,right,999,p)
  assert.equal(g.target?.id,middle.id)
  bodyHit(g,middle,999,p)
  assert.equal(g.target?.id,left.id)
  bodyHit(g,left,999,p)
  assert.equal(g.target,null)
})
test('cycling and initial aim ignore a raider behind stone and respect explicit unlock',()=>{
  const {g,p,left,middle,right,press}=skirmish()
  press('lock');press('lock')
  bodyHit(g,middle,999,p)
  assert.equal(g.target,null)
  // The broad pillar at the watch bell physically separates these two.
  Object.assign(p,{x:-8.47,y:7,z:2.6,yaw:0})
  Object.assign(left,{x:-8.47,y:7,z:-2.6})
  Object.assign(right,{x:-5.14,y:7,z:1.54})
  assert.equal(inSight(g,left),false)
  assert.equal(inSight(g,right),true)
  assert.equal(closest(g,19)?.id,right.id)
  assert.equal(nextOpponent(g,right,1),null)
  right.camp=1
  assert.equal(nextOpponent(g,left,0),null)
})
test('one horizontal stick flick changes a target once, even on a long deflection',()=>{
  const {g,keys,left,middle,right,tick}=skirmish()
  const pad={index:0,connected:true,mapping:'standard',buttons:Array.from({length:17},()=>({value:0})),axes:[0,0,0,0]}
  const read=(x,mode='play')=>{pad.axes[2]=x;keys.pad.sample([pad],mode,keys,1/60);tick()}
  g.target=middle
  read(0);read(1)
  assert.equal(g.target?.id,right.id)
  for(let i=0;i<12;i++)read(1)
  assert.equal(g.target?.id,right.id)
  read(1,'pages');read(1)
  assert.equal(g.target?.id,right.id)
  read(0);read(-1)
  assert.equal(g.target?.id,middle.id)
  read(0);read(-1)
  assert.equal(g.target?.id,left.id)
})
test('a buffered dodge preserves direction and spends stamina exactly once, across simulation rates',()=>{
  for(const hz of [48,60,90,120,165]){
    const {game:g,keys}=harness(world),p=g.player
    const tick=n=>{for(let i=0;i<n;i++){g.tick(keys,1/hz,0);keys.end()}}
    keys.tap('attack');tick(Math.round(.239*hz))
    assert.equal(p.action.type,'strike')
    keys.push('left');keys.tap('dodge');tick(1)
    assert.equal(p.action.type,'strike')
    assert.equal(p.stamina,88)
    keys.up('left');keys.push('right');tick(Math.ceil(.137*hz))
    assert.equal(p.action.type,'dodge')
    assert.ok(p.action.dx<-.99)
    assert.equal(p.stamina,67)
    assert.equal(g.queued,null)
    assert.equal(g.events.filter(e=>e.type==='dodge').length,1)
  }
})
test('early rolls expire and a hit interrupts a queued strike',()=>{
  const {game:g,press,tick}=harness(world)
  press('heavy');press('dodge');tick(26)
  assert.equal(g.player.action.type,'heavy')
  assert.equal(g.queued,null)
  press('attack')
  assert.equal(g.queued.type,'strike')
  stun(g,g.player,.171,g.enemies[0]);tick(18)
  assert.equal(g.queued,null)
  assert.equal(g.player.action,null)
  assert.ok(g.player.stamina>=75)
  assert.equal(g.events.some(e=>e.type==='dodge'),false)
})
test('guard release on the frame of impact cannot renew a parry',()=>{
  const {g,p,middle,keys,tick}=skirmish()
  g.enemies=[middle]
  middle.z=p.z-1.698
  keys.push('guard');tick(38)
  assert.ok(p.guardTime>.6)
  const a=start(middle,'cleave',1.,{contact:.598,combo:1,heavy:false})
  a.t=.59
  keys.up('guard');tick()
  assert.ok(g.events.some(e=>e.type==='block'))
  assert.equal(g.events.some(e=>e.type==='parry'),false)
  assert.equal(p.stamina,82)
  keys.push('guard');tick()
  assert.ok(p.guardTime>.6)
  keys.up('guard');tick(11)
  assert.equal(p.guardTime,0)
})
test('brief guard taps are effective even at high refresh rates, and held guard can cut recovery short',()=>{
  const {game:g,keys,press,tick}=harness(world),p=g.player
  keys.tap('guard')
  for(let i=0;i<4;i++){
    g.time+=1/144
    combatInput(g,keys,1/144)
    keys.end()
  }
  assert.ok(p.shield>.28&&p.guardTime<.056)
  tick(23)
  press('attack')
  keys.push('guard')
  tick(16)
  assert.equal(p.action.type,'strike')
  tick(8)
  assert.equal(p.action,null)
  assert.ok(p.shield>.28)
})
