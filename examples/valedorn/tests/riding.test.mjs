import test from 'node:test'
import assert from 'node:assert/strict'
import {actors,model} from './actors.mjs'
import {V} from '../src/math.js'
import {groundMount,locomotion,movePlayer,actor} from '../src/game/motor.js'
import {animateHorse} from '../src/actors/horse.js'
import {feet,rhythm,hoofPlan} from '../src/actors/hoofbeats.js'

test('each shod foot clears the bank and remains planted in support at every gait',()=>{
  const {horseRig}=actors()
  const dt=1/120
  const shoe=Array.from({length:12},(_,i)=>V(.076*Math.sin(i*Math.PI/6),-.098,-.016+.09*Math.cos(i*Math.PI/6)))
  const spot=V(),center=V(0,-.098,-.016)
  for(const [slope,bank] of [[0,0],[.229,-.061],[-.192,.16]]){
    const land={floor:(x,z)=>z*slope+x*bank}
    for(const speed of [1.35,2.36,4,7.15,9.36,11.59,14.58]){
      const m=actor(land,'mount',0,0,0,{speed,phase:0,first:true,moving:Math.min(1,speed/2.83)})
      const last={},contacts=new Set()
      let slip=0,clearance=0,error=0
      for(let i=0;i<167;i++){
        m.z-=dt*speed
        locomotion(m,speed*dt,dt)
        groundMount(land,m,dt)
        animateHorse(horseRig,m,dt*i)
        for(const {name} of feet){
          const {support}=m.shoes[name]
          for(const edge of shoe){
            horseRig.point(name,spot,edge)
            const y=spot.y-land.floor(spot.x,spot.z)
            clearance=Math.min(clearance,y)
            if(support)error=Math.max(error,Math.abs(y))
          }
          if(support){
            const c=horseRig.point(name,V(),center)
            contacts.add(name)
            if(last[name])slip=Math.max(slip,last[name].distanceTo(c))
            last[name]=c
          }else last[name]=null
        }
      }
      assert.equal(contacts.size,4)
      assert.ok(slip<.0001&&error<.0002&&clearance>-.0002,JSON.stringify({slope,bank,speed,slip,error,clearance}))
    }
  }
})

test('shifting between a walk, trot and gallop keeps hoof sounds and footprints together',()=>{
  const land={floor:()=>0}
  for(const hz of [30,60,120]){
    const player=actor(land,'hero',0,0,0,{mounted:true,stamina:97})
    const horse=actor(land,'mount',0,0,0)
    const calls=new Set(),dt=1/hz
    const game={player,horse,world:{land,collision:{push(){}}},yaw:0,exert(){},emit:(k,m,s)=>{if(k==='hoof')calls.add(s.foot)}}
    groundMount(land,horse,dt)
    let steps=0,maxSlip=0
    for(const move of ['forward sprint','forward walk','forward','forward sprint','']){
      const input={down:k=>move.split(' ').includes(k),axis:(k,j)=>+input.down(k)-input.down(j)}
      for(let i=0;i<hz*2;i++){
        const old={...horse.shoes}
        calls.clear()
        movePlayer(game,input,dt)
        for(const {name} of feet){
          const a=old[name],b=horse.shoes[name]
          if(b.support&&a.support&&horse.speed>1)
            maxSlip=Math.max(maxSlip,Math.hypot(a.worldX-b.worldX,a.worldZ-b.worldZ))
          assert.equal(calls.has(name),!a.support&&b.support&&horse.speed>.32)
        }
        steps+=calls.size
      }
      if(move){
        const beat=rhythm(horse)
        for(const f of feet){
          const offset=horse.shoes[f.name].progress-hoofPlan(horse,f,beat).progress
          assert.ok(Math.abs(offset-Math.round(offset))<.012,move+' failed to synchronise '+f.name)
        }
      }
    }
    assert.ok(maxSlip<.0001&&steps>58,JSON.stringify({maxSlip,steps}))
  }
})

import {strain} from './deformation.mjs'
test('both levels of Rowan use the same joints and no seam tears in the chest at a gallop',()=>{
  const close=model('Rowan'),distant=model('RowanFar')
  assert.deepEqual(close.joints,distant.joints)
  assert.ok(distant.indices<close.indices*.16)
  assert.ok(distant.ambient&&close.ambient)
  const {edges}=strain()
  assert.ok(edges[0].ratio<4.6)
  assert.ok(edges[Math.floor(edges.length*.01)].ratio<3.)
})

test('the rider posts with both sabatons in contact with the iron treads',()=>{
  const {p,h,pose}=actors()
  p.mounted=true
  for(const v of [0,2.36,7.15,14.58]){
    h.speed=p.speed=v
    h.moving=p.moving=Math.min(1,v/2.83)
    let lo=3,hi=0
    for(let i=0;i<96;i++){
      h.phase=p.phase=i/96
      const {at,seat}=pose(p,i/96)
      const y=at('pelvis').sub(seat).y
      lo=Math.min(lo,y);hi=Math.max(hi,y)
      for(const [k,side] of [['L',-1],['R',1]]){
        const foot=at('boot.'+k,0,-.109,-.103).sub(seat)
        assert.ok(Math.abs(foot.x-side*.428)<.007)
        assert.ok(Math.abs(foot.z+.18)<.007)
        assert.ok(Math.abs(foot.y-(.956-.796))<.009)
      }
    }
    if(v>6)assert.ok(hi-lo>.037)
  }
})
