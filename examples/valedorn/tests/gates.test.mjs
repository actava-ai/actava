// All four portcullises are open. Validate the same capsule and camera
// sweep used in play, in local coordinates to exercise the rotated gates.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {testWorld} from './world.mjs'
import {actor,move} from '../src/game/motor.js'

const world=testWorld()
const {land,collision}=world
const gates=[
  ['King’s Span',0,34,0,8.7,8.1],
  ['Priory',73,-11,Math.PI/2,6.8,5.8],
  ['Westfold',-73,-21,-Math.PI/2,6.8,5.8],
  ['Rime',-12,-98,Math.PI,6.8,5.8]
]
for(const [name,x,z,heading,w,d] of gates){
  const c=Math.cos(heading),s=Math.sin(heading)
  const pos=(u,v,h=0)=>({x:x+c*u+s*v,z:z-s*u+c*v,y:7+h})
  test(name+' has headroom for a gallop on both sides',()=>{
    for(const direction of [-1,1])for(const lane of [0,-w*.275,w*.275]){
      const n=(d*.5+.994)*direction,a=pos(lane,-n),b=pos(lane,n)
      const m=actor(land,'mount',a.x,a.z,heading)
      const length=Math.hypot(b.x-a.x,b.z-a.z)
      const travelled=move(world,m,b.x-a.x,b.z-a.z,m.radius,2.97)
      assert.ok(Math.abs(travelled-length)<.006,[direction,lane,travelled,length].join(' '))
      assert.ok(Math.hypot(m.x-b.x,m.z-b.z)<.009)
      assert.equal(collision.cast(pos(lane,-n,2.84),pos(lane,n,3.09),.179,true,true),1)
    }
  })
  test(name+' doors and raised teeth still obstruct bodies and the follow camera',()=>{
    const bottom=x===0?5.448:4.164
    for(const side of [-1,1]){
      const p=pos(side*(w*.5-.222),0)
      assert.equal(collision.blocked(p.x,p.z,.354,p.y,1.85),true)
      const q=pos(side*(w*.5-1.041),0)
      assert.equal(collision.blocked(q.x,q.z,.354,q.y,1.85),false)
      const door=collision.cast(pos(0,0,1.54),pos(side*w*.5,0,1.54),.173,false,true)
      assert.ok(door<.96&&door>.809,'camera against the open door '+door)
      const v=(d*.5-.837)*side
      const grill=collision.cast(pos(0,v,2),pos(0,v,6),.15,false,true)
      assert.ok(Math.abs((bottom-.15-2)*.25-grill)<.012,'camera against the iron '+grill)
    }
  })
}
