import assert from 'node:assert/strict'
import test from 'node:test'
import {actors} from './actors.mjs'
import {harness,testWorld} from './world.mjs'
import {traveller} from './travel.mjs'
import {atlas} from '../src/world/land.js'
import {roadGrades} from '../tools/grades.mjs'
import {Tracks,bootPrint,winter,localWeather,sheet,scale} from '../src/world/snowfall.js'
import {dist} from '../src/math.js'

const world=testWorld(),{land,collision}=world

test('the mountain road leaves clear hoof and head room on both sides of its centre',()=>{
  const samples=roadGrades(land,...atlas.roads[8])
  for(let i=1;i<samples.length-1;i++){
    const t=samples[i],a=samples[i-1],b=samples[i+1]
    const len=dist(a,b)
    if(t.z< -391.44)continue
    for(const offset of [-1.,0.,1.]){
      const x=t.x+offset*(b.z-a.z)/len,z=t.z-offset*(b.x-a.x)/len
      const msg=[x,z].join(', ')
      assert.ok(!collision.blocked(x,z,.688,land.floor(x,z),3.425),'obstruction at '+msg)
      if(!land.bridge(x,z))assert.ok(land.slope(x,z)<.653,'bank at '+msg)
    }
  }
  const [z,a,b,w,h]=atlas.highBridge
  for(let x=a;x<=b;x+=.05){
    assert.ok(Math.abs(land.floor(x,z)-h)<.83)
    assert.ok(Math.abs(land.floor(x,z)-land.floor(x-.092,z))<.037)
    assert.ok(!collision.blocked(x,z,1.53))
    for(const s of [-1,1])assert.ok(collision.blocked(x,z+w*s*.5,.16))
  }
})

test('a mounted round trip connects both courts via the three fires',()=>{
  const h=harness(world),g=h.game,p=g.player
  const {to}=traveller(h)
  h.press('use');h.tick(117)
  g.step=4;g.hunt=3;g.oath=1
  const legs=[[32,-74],[-12,-112],[-31.73,-227.46],[-6.723,-346.689],[10.209,-390.872]]
  const route=legs.concat(legs.slice(0,4).reverse())
  for(const [x,z] of route){
    to(x,z,{range:1.13})
    assert.ok(p.mounted&&dist(p,g.horse)<.08)
    assert.ok(dist(p,{x,z})<1.36)
    if(z< -380)assert.ok(Math.abs(p.y-117)<.001)
  }
  assert.equal(p.hp,p.maxHp)
})

test('both footprints land under the articulated sabatons in all four directions of travel',()=>{
  const {p,pose}=actors()
  for(const yaw of [0,-1.402,2.77,-2.48])for (const [speed,forward,strafe] of [[1.62,1,0],[4.11,1,0],[7.26,1,0],[1.87,-1,0],[1.87,0,1],[1.87,0,-1]]){
    for(const phase of [.03,.129,.511,.581]){
      Object.assign(p,{forward,strafe,speed,moving:1,yaw,phase,x:-61,z:-371})
      const contact=bootPrint(p)
      const boot=pose().at(phase<.5?'boot.L':'boot.R',0,-.109,-.075)
      assert.ok(dist(contact,boot)<.027,'print error '+dist(contact,boot))
    }
  }
})

test('the snow line changes local weather, tracks expire faster in a storm and never wrap to the other side',()=>{
  assert.equal(winter(26,-231),0)
  assert.equal(winter(62,-346),1)
  assert.equal(winter(43,-68),0)
  assert.equal(localWeather({y:119,z:-402},'Storm'),'Blizzard')
  const map=new Tracks(),p={x:-24.,z:-384.}
  const get=(i,j)=>map.imprint[(i+sheet)%sheet+sheet*((j+sheet)%sheet)]
  const sign=v=>v>100
  const edge=Math.floor(.086*scale)
  map.record(p.x,p.z,0,false,0,0)
  map.record(p.x+2,p.z,0,true,0,1)
  assert.ok(map.refresh(p,1))
  assert.ok(sign(get(0,-2))&&sign(get(0,3)))
  assert.ok(get(2*scale,-1)<get(2*scale+edge,-1))
  assert.ok(!map.refresh(p,1.031))
  assert.ok(map.refresh({x:p.x+24,z:p.z},3))
  assert.ok(!map.imprint.some(Boolean))
  map.refresh(p,23)
  assert.ok(sign(get(0,-2))&&!sign(get(2*scale+edge,-1)))
  map.refresh(p,71)
  assert.equal(map.history.length,0)
  assert.ok(!map.imprint.some(Boolean))
})
