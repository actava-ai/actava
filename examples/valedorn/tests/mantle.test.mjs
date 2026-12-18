import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Matrix4} from 'three'
import {V} from '../src/math.js'
import {Company} from '../src/actors/company.js'
import {harness,testWorld} from './world.mjs'
import {model} from './actors.mjs'

function studio(){
  const world=testWorld()
  const {game:g,keys}=harness(world)
  const library=new Proxy({},{get:(cache,name)=>cache[name]??=model(name)})
  const company=new Company(g,library)
  // Retain the actual mount, player, time steps and scene allocations, but
  // leave unrelated animation out of the simulation loop.
  g.drake.deadTime=70
  company.others=[]
  company.animals=[]
  const tick=(dt,yaw=0)=>{
    const steps=Math.ceil(dt/.022)
    for(let n=0;n<steps;n++){
      g.tick(keys,dt/steps,yaw)
      keys.end()
    }
    company.update(dt,g.player,true)
  }
  return {g,keys,tick,cape:company.mantle}
}

test('the cloth palette follows every sample without sliding the collar and freezes with the world',()=>{
  const {g,tick,cape}=studio()
  const {bones,joints}=cape.rig.stage
  assert.ok(joints<=bones.length/16)
  for(let i=0;i<65;i++)tick(1/60)
  const matrix=new Matrix4(),a=V(),b=V()
  const [,start,width]=cape.rig.stage.drape
  let displaced=0
  for(let k=0;k<cape.x.length;k+=3){
    matrix.fromArray(bones,16*(start+k/3))
    a.fromArray(cape.rest,k).applyMatrix4(matrix).applyMatrix4(cape.rig.item.world)
    b.fromArray(cape.x,k)
    assert.ok(a.distanceTo(b)<.00002)
    const d=a.distanceTo(b.fromArray(cape.pose,k))
    if(k<3*width)assert.ok(d<.00002)
    displaced=Math.max(displaced,d)
  }
  assert.ok(displaced>.036)
  const temps=cape.x.slice()
  g.paused=true
  for(let i=0;i<24;i++)tick(1/30)
  assert.deepEqual(cape.x,temps)
  g.paused=false
  g.warp(1,32,2.71,false)
  tick(1/60)
  assert.deepEqual(cape.x,cape.pose)
  assert.ok(cape.v.every(v=>v===0))
})

test('the mantle stays attached through reversals, attacks, transfers, galloping and a hard stop',()=>{
  const {g,tick,keys,cape}=studio()
  const p=g.player
  const sequences=[
    [1.8], [1.74,['forward','sprint']], [.955,['forward','sprint'],null,Math.PI],
    [.583,['left'],'dodge',Math.PI], [.42,['guard']], [.511,['right'],'attack',.2],
    [1.24,['left'],'heavy'], [1], [1.17,[],'use'], [2.91,['sprint','forward']],
    [.85], [.624,[],'use'], [1.3]
  ]
  const a=V(),b=V()
  for(const hz of [30,60,144]){
    const dt=1/hz
    g.warp(-.6,160,-.085,true)
    let peak=0,total=0,n=0,fastest=0
    for(const [length,held=[],tap,yaw=0] of sequences){
      keys.clear()
      if(tap==='use'&&!p.mounted)g.warp(-.6,160,-.085,true)
      for(const key of held)keys.push(key)
      if(tap)keys.tap(tap)
      for(let i=0;i<length*hz;i++){
        tick(dt,yaw)
        if(p.mounted)fastest=Math.max(fastest,p.speed)
        const e=cape.edges,x=cape.x
        for(let k=0;k<x.length;k+=3){
          assert.ok(x[k+1]>g.world.land.floor(x[k],x[k+2]))
          assert.ok(a.fromArray(x,k).distanceTo(b.fromArray(cape.pose,k))<.54)
        }
        for(let k=0;k<e.length;k+=4){
          const stretch=a.fromArray(x,e[k]).distanceTo(b.fromArray(x,e[k+1]))/e[k+2]-1
          peak=Math.max(peak,stretch)
          total+=Math.abs(stretch);n++
        }
      }
    }
    assert.ok(!p.mounted&&fastest>14)
    assert.ok(peak<.16&&total/n<.006,JSON.stringify({hz,peak,mean:total/n}))
  }
})
