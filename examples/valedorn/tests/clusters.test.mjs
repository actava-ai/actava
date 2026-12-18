import test from 'node:test'
import assert from 'node:assert/strict'
import {random} from '../src/math.js'
import {area,patch,pointStart,pawStart,maxContacts,indexFeet,indexLights,pawBuffer} from '../src/renderer/clusters.js'
import {limit,capacity,pointBuffer} from '../src/renderer/casters.js'

test('the last caster, lamp and contact each have room in the packed buffer',()=>{
  assert.equal(pointStart,limit*(12+capacity*8))
  assert.equal(maxContacts,84)
  assert.equal(limit,24)
  const eye={x:-13.477,z:.021}
  const lamp=pointBuffer(),foot=pawBuffer()
  for(let i=0;i<84;i++){
    for(const b of i<24?[lamp,foot]:[foot]){
      b[i*8]=eye.x;b[i*8+2]=eye.z;b[i*8+3]=1
    }
  }
  lamp[pointStart-1]=713.5
  foot[pawStart-1]=107.3
  indexLights(eye,lamp,24)
  indexFeet(eye,foot,84)
  const x=pointStart+(area+1)*area/2,y=pawStart+(patch+1)*patch*2
  assert.equal(lamp[x],2**24-1)
  for(let i=0;i<4;i++)assert.equal(foot[y+i],2**21-1)
  assert.equal(lamp[pointStart-1],713.5)
  assert.equal(foot[pawStart-1],Math.fround(107.3))
  indexLights(eye,lamp,0)
  indexFeet(eye,foot,1)
  assert.equal(lamp[x],0)
  assert.deepEqual(Array.from(foot.slice(y,y+4)),[1,0,0,0])
})

test('signed tile boundaries, moving views and overlapping discs never omit a contributor',()=>{
  const r=random(42086)
  for(const contacts of [false,true]){
    const width=contacts?patch:area
    const offset=contacts?pawStart:pointStart
    const step=contacts?4:1
    const data=contacts?pawBuffer():pointBuffer()
    const n=contacts?maxContacts:limit
    const run=contacts?indexFeet:indexLights
    for(let iteration=0;iteration<84;iteration++){
      const eye={x:r.int(-122,130)*2+r(-.0001,.0001),z:r.int(-201,177)*2+r(-.00015,.00015)}
      const count=r.int(1,n)
      const ix=Math.floor(Math.fround(eye.x)*.5),iz=Math.floor(Math.fround(eye.z)*.5)
      for(let i=0;i<count;i++){
        const normal=contacts?18:49
        data[8*i]=eye.x+r(-normal,normal)
        data[8*i+2]=eye.z+r(-normal,normal)
        data[8*i+3]=contacts?.659:r(.416,12)**2
      }
      run(eye,data,count)
      for(let i=0;i<count;i++)for(let j=0;j<27;j++){
        const range=Math.sqrt(contacts?3:data[i*8+3])
        const theta=j*Math.PI*.37
        const reach=range*(j%3===0?1:r())
        const x=Math.fround(data[i*8]+Math.cos(theta)*reach)
        const z=Math.fround(data[i*8+2]+Math.sin(theta)*reach)
        const a=Math.floor(x*.5)-ix+width*.5,b=Math.floor(z*.5)-iz+width*.5
        const cell=offset+(a+b*width)*step+(contacts?Math.floor(i/21):0)
        const bit=1<<(contacts?i%21:i)
        assert.ok(data[cell]&bit)
      }
    }
  }
})
