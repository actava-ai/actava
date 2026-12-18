import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Sight} from '../src/actors/sight.js'
import {signals} from '../src/world/watchfires.js'
import {testWorld,harness} from './world.mjs'

const world=testWorld()
const {collision,land,library}=world

test('every springing in the ruined arcade is bedded into a surviving capital at both distances',()=>{
  const pillars=library.get('Chancel pier 6.609')
  for(const detail of ['geo','far']){
    const supports=pillars.items.map(it=>pillars[detail].boundingBox.clone().applyMatrix4(it.world))
    let ends=0
    for(const broken of [true,false]){
      const batch=library.get('Nave '+broken)
      const pos=batch[detail].getAttribute('position')
      const spring=batch[detail].boundingBox.min.y
      assert.ok(spring>6)
      for(const it of batch.items){
        const sides=new Set()
        for(let i=0;i<pos.count;i++){
          if(pos.getY(i)-spring>.017)continue
          const v=new Vector3().fromBufferAttribute(pos,i)
          sides.add(Math.sign(v.x))
          v.applyMatrix4(it.world)
          assert.ok(supports.some(b=>b.containsPoint(v)),v.toArray().join(','))
        }
        assert.equal(sides.size,broken?1:2)
        ends+=sides.size
      }
    }
    assert.equal(ends,12)
  }
})

test('fallen arch stones touch the floor and have collision, leaving the nave clear',()=>{
  const fallen=library.get('Fallen voussoirs')
  assert.equal(fallen.items.length,2)
  for(const item of fallen.items){
    const box=fallen.geo.boundingBox.clone().applyMatrix4(item.world)
    const {x,z}=new Vector3().setFromMatrixPosition(item.world)
    const floor=land.floor(x,z)
    assert.ok(box.min.y<=floor&&box.max.y>floor+.3)
    assert.equal(collision.blocked(x,z,.22),true)
  }
  for(let z=-51;z< -34;z+=.45)for(const x of [160,163,166])
    assert.equal(collision.blocked(x,z,.45),false)
})

test('a beacon between shoulder and lens dissolves without dimming its light',()=>{
  const {game:g}=harness(world)
  const q=world.beacons[2]
  const sight=new Sight(g)
  g.oath=4
  const {x,y,z}=q
  Object.assign(g.player,{x,y,z:z-2.9})
  const eye=new Vector3(x,y+3.263,z+1.93)
  const flames=()=>{
    let n=0
    signals({game:g,point:(type,a,b,c)=>{if(type===2&&Math.hypot(a-x,c-z)<1)n++}},eye,4)
    return n
  }
  sight.begin(eye,.016,true)
  assert.ok(flames()>6)
  const power=q.lamp.power
  assert.ok(power>0)
  sight.begin(eye,.016,false)
  assert.equal(q.item.fade,0)
  assert.equal(q.fire.mask,1)
  assert.equal(flames(),0)
  assert.equal(q.lamp.power,power)
  assert.equal(collision.blocked(x,z,.21),true)
  eye.x+=6
  sight.begin(eye,.016,false)
  assert.ok(q.fire.mask>0&&q.fire.mask<1)
  for(let i=0;i<40;i++)sight.begin(eye,.016,false)
  assert.ok(flames()>6)
  assert.equal(q.fire.mask,0)
})
