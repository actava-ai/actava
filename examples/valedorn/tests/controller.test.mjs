import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Actions} from '../src/game/input.js'
import {radial} from '../src/game/controller.js'
import {direction} from '../src/game/motor.js'
import {Follow} from '../src/game/follow.js'
import {testWorld,harness} from './world.mjs'

const virtual=()=>({index:0,connected:true,mapping:'standard',buttons:Array.from({length:17},()=>({value:0,pressed:false})),axes:[0,0,0,0]})
const sample=(pad,keys,mode='play')=>keys.pad.sample([pad],mode,keys,1/60)
test('radial dead zone cancels drift while preserving direction, including diagonals',()=>{
  assert.deepEqual(radial(.07,.1),[0,0])
  let speed=0
  for(let i=16;i<=100;i++){
    const [x,y]=radial(.006*i,-.008*i)
    const d=Math.hypot(x,y)
    assert.ok(d>=speed-1e-9&&d<=1.0000001)
    assert.ok(Math.abs(x/y+.75)<.000001)
    speed=d
  }
  assert.equal(speed,1)
  const keys=new Actions(),pad=virtual()
  pad.axes[0]=.44;pad.axes[1]=-.44
  assert.equal(sample(pad,keys),'active')
  const dir=direction(keys,0)
  assert.ok(dir.magnitude>.45&&dir.magnitude<.57)
  assert.equal(dir.x,-dir.z)
  assert.ok(Math.abs(Math.hypot(dir.x,dir.z)-1)<1e-8)
  keys.push('forward');keys.push('right')
  assert.equal(direction(keys,0).magnitude,1)
})
test('menu changes do not repeat a selection, and a held button never fires after dismissal',()=>{
  const keys=new Actions(),p=virtual()
  sample(p,keys)
  p.buttons[0].pressed=true
  sample(p,keys)
  assert.equal(keys.hit('use'),true)
  keys.clear()
  sample(p,keys,'choose')
  assert.equal(keys.hit('use'),false)
  assert.equal(keys.down('use'),false)
  p.buttons[0].pressed=false
  sample(p,keys,'choose')
  p.buttons[1].pressed=true
  sample(p,keys,'choose')
  assert.ok(keys.hit('escape'))
  keys.clear()
  sample(p,keys)
  assert.ok(!keys.hit('dodge')&&!keys.down('dodge'))
  p.buttons[1].pressed=false
  p.buttons[4].pressed=true
  sample(p,keys)
  assert.ok(keys.down('guard'))
  keys.end()
  assert.ok(keys.down('guard')&&!keys.hit('guard'))
  assert.equal(keys.pad.sample([],'play',keys,1/60),'lost')
  assert.ok(!keys.down('guard'))
})
test('holding the stick to enter a menu cannot immediately change a setting',()=>{
  const keys=new Actions(),p=virtual()
  p.axes[0]=.98
  sample(p,keys)
  sample(p,keys,'pages')
  assert.ok(!keys.hit('east'))
  p.axes[0]=0;sample(p,keys,'pages')
  p.axes[0]=.98
  const steps=[]
  for(let i=0;i<60;i++){
    sample(p,keys,'pages')
    if(keys.hit('east'))steps.push(i)
    keys.end()
  }
  assert.ok(steps.length>3&&steps.length<9)
  assert.equal(steps[0],0)
  assert.ok(steps[1]>=20)
  assert.equal(sample({...p,mapping:''},keys,'pages'),'lost')
})
test('partial stick penetration changes speed on foot and in the saddle without shortening dodges',()=>{
  const world=testWorld()
  const run=(tilt,mounted,dodge=false)=>{
    const {game,keys,press,tick}=harness(world),p=virtual(),g=game.player
    if(mounted){press('use');tick(79);assert.ok(g.mounted)}
    const {x,z}=g
    p.axes[1]=-tilt;p.buttons[1].pressed=dodge
    for(let i=0;i<(dodge?28:104);i++){
      sample(p,keys)
      tick()
    }
    return Math.hypot(g.x-x,g.z-z)
  }
  for(const riding of [true,false]){
    const walk=run(.46,riding),ride=run(1,riding)
    assert.ok(walk>1.46&&walk<ride*.5,walk+' / '+ride)
  }
  assert.ok(Math.abs(run(.46,false,true)-run(1,false,true))<.015)
  const {game,keys}=harness(world),p=virtual()
  keys.usingPad=true
  const follow=new Follow({},world)
  p.axes[2]=1
  sample(p,keys)
  follow.input(game,keys,.05)
  assert.ok(follow.yaw<-.11)
})
