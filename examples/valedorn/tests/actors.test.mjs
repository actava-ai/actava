import test from 'node:test'
import assert from 'node:assert/strict'
import {actors} from './actors.mjs'
import {actor} from '../src/game/motor.js'
import {combatInput} from '../src/game/combat.js'
import {Actions} from '../src/game/input.js'

const combos=[['strike',0],['strike',1],['strike',2],['heavy',2]]
function windup(type,combo,flank){
  const contact=type==='heavy'?.554:.433
  return {type,combo,flank,duration:1,t:contact,contact}
}
test('knight strikes reach a torso at the simulation contact frame',()=>{
  const {p,pose}=actors()
  for(const [type,combo] of combos){
    p.action=windup(type,combo,1)
    const {grip,tip}=pose()
    assert.ok(Math.abs(tip.x)<.19&&tip.z< -1.57)
    assert.ok(tip.y>.93&&tip.y<1.43)
    assert.ok(Math.abs(grip.distanceTo(tip)-1.109)<.0001)
    if(combo===2&&type==='strike')assert.ok(tip.z< -1.89)
  }
})
test('guard and overhead chop close the left fist around the lower grip',()=>{
  const {p,pose}=actors()
  for(const guard of [0,1]){
    p.shield=guard
    p.action=guard?null:windup('heavy',2,1)
    const {at}=pose()
    assert.ok(at('hand.L',-.004,-.067,-.033).distanceTo(at('blade',0,0,.115))<.003)
  }
})
test('mounted swings reach the correct side of Rowan at human height',()=>{
  const {p,pose}=actors()
  p.mounted=true
  for(const flank of [-1,1]){
    for(const [type,combo] of combos){
      p.action=windup(type,combo,flank)
      const {tip,grip}=pose()
      assert.ok(tip.x*flank>1.08&&tip.z<-.96)
      assert.ok(tip.y>.92&&tip.y<1.42&&grip.x*flank>.55)
    }
  }
})
test('a mounted cut can only damage the selected flank and lands once',()=>{
  const ground={floor:()=>0}
  for(const flank of [-1,1]){
    const player=actor(ground,'hero',0,0,0,{mounted:true,stamina:99})
    const enemies=[-1,1].map(s=>actor(ground,'raider',s*1.33,-1.21,Math.PI,{hp:120}))
    const target=enemies.find(e=>e.x*flank>0)
    const collision={cast:()=>1,push:()=>{}}
    const game={time:1,player,enemies,target,inventory:{edge:0},world:{land:ground,collision},emit(){},exert(){}}
    const keys=new Actions()
    keys.tap('attack')
    for(let i=0;i<34;i++){
      combatInput(game,keys,1/60)
      keys.end()
    }
    assert.equal(target.hp,89)
    assert.equal(enemies.find(e=>e!==target).hp,120)
  }
})
test('the exported skeleton stays finite through full cuts and gallop cycles',()=>{
  const {p,h,hero,horseRig,pose}=actors()
  for(const mounted of [false,true]){
    p.mounted=mounted
    for(const [type,combo] of combos){
      p.action=windup(type,combo,-1)
      for(let i=0;i<60;i++){
        p.action.t=h.phase=p.phase=i/60
        h.speed=14.5;h.moving=1;p.speed=mounted?14.5:4;p.moving=1
        pose(p,1+i/60)
        assert.ok(hero.skeleton.boneMatrices.every(Number.isFinite)&&horseRig.skeleton.boneMatrices.every(Number.isFinite))
      }
    }
  }
})

import {strideLength} from '../src/actors/gait.js'
test('the forward, lateral and reverse support foot stays planted during stance',()=>{
  const {p,pose}=actors()
  for (const [speed,forward,strafe] of [[1.62,1,0],[4.11,1,0],[7.26,1,0],[1.87,-1,0],[1.87,0,1],[1.87,0,-1]]){
    Object.assign(p,{forward,strafe,speed,moving:1})
    const span=strideLength(p)
    let planted
    for(let i=0;i<=12;i++){
      p.phase=i/60
      p.z=-forward*p.phase*span
      p.x=strafe*p.phase*span
      const {at}=pose()
      const boot=at('boot.L')
      planted??=boot
      assert.ok(Math.hypot(boot.x-planted.x,boot.z-planted.z)<.005)
      const floor=Math.min(at('boot.L',0,-.109,-.231).y,at('boot.L',0,-.109,.08).y)
      assert.ok(Math.abs(floor)<.004)
    }
  }
})

import {beginTransfer,frameTransfer,transferPose} from '../src/actors/saddle.js'
import {animatePerson,animateHorse} from '../src/actors/motion.js'
test('mounting works from either side, keeps a foot in the iron and clears the cantle',()=>{
  for(const side of [-1,1]){
    const {p,h,hero,horseRig}=actors()
    const game={player:p,horse:h,world:{land:{floor:()=>0}}}
    p.x=side*2.86
    beginTransfer(game,true)
    p.mounted=true
    assert.equal(game.transfer.side,side)
    let previous,planted=0,high=0
    for(let i=0;i<144&&game.transfer;i++){
      const t=game.transfer,m={...p}
      const seat=animateHorse(horseRig,h,i/120)
      transferPose(m,t,h,seat)
      animatePerson(hero,m,i/120)
      const pelvis=hero.point('pelvis')
      if(previous)assert.ok(pelvis.distanceTo(previous)<.158)
      previous=pelvis
      const iron=hero.point(side>0?'boot.R':'boot.L')
      const trail=hero.point(side>0?'boot.L':'boot.R')
      if(t.v>.32&&t.v<.85){
        assert.ok(Math.abs(iron.x-side*.432)<.046&&Math.abs(iron.y-1)<.091)
        planted++
      }
      if(t.v>.51&&Math.abs(trail.x)<.136){
        assert.ok(trail.y>1.71)
        high++
      }
      frameTransfer(game,1/120)
    }
    assert.equal(game.transfer,null)
    assert.ok(planted>33&&high>2)
  }
})

test('Oathkeeper follows the grip until release and then lies inside its scabbard',()=>{
  for(const mounted of [false,true]){
    const {p,pose}=actors()
    p.mounted=mounted
    for(let i=0;i<=100;i++){
      p.sheath=i/100
      const {at,tip,grip}=pose()
      const throat=at('scabbard',-.001,0,-.017)
      const end=at('scabbard',-.309,-.716,.686)
      if(i<80)assert.ok(at('hand.R',.004,-.067,-.033).distanceTo(grip)<.01)
      if(i>=32){
        const axis=end.sub(throat)
        const off=tip.clone().sub(throat)
        const position=off.dot(axis)/axis.lengthSq()
        assert.ok(position>-.04&&position<.99)
        assert.ok(off.distanceTo(axis.multiplyScalar(position))<.001)
        if(i===100)assert.ok(position>.944)
      }
    }
  }
})
