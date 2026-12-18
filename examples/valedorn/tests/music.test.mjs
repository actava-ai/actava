import test from 'node:test'
import assert from 'node:assert/strict'
import {Score} from '../src/audio/music.js'
import {bank,Hz,synthesize} from '../src/audio/synthesis.js'

function play(position,overrides={}){
  const calls=[]
  const game={clock:'Amber',storm:0,player:position,...overrides}
  const score=new Score({buffers:new Set(bank),voice:(name,gain,where,pitch,when,group,pan)=>{
    calls.push({name,gain,where,pitch,when,group,pan})
  }})
  for(let i=0;i<11*60;i++)score.update(i/60,game)
  return name=>calls.filter(c=>c.name===name)
}

test('the hill pipe yields to the pass horn, the choir and the combat drum',()=>{
  const road=play({x:0,y:25,z:156}),summit=play({x:9,y:117,z:-394})
  const hall=play({x:32,z:-57,y:28.5})
  assert.ok(road('pipe').length>8)
  assert.equal(road('huntingHorn').length,0)
  assert.ok(summit('huntingHorn').length>0)
  assert.equal(summit('pipe').length,0)
  assert.ok(hall('choir').length>0)
  assert.equal(hall('pipe').length,0)
  const field=play({x:147,y:31,z:-38},{inCombat:true})
  assert.ok(field('tabor').length>0)
  assert.equal(field('pipe').length,0)
  const storm=play({x:0,y:25,z:156},{storm:1})
  assert.ok(storm('pipe')[0].gain<road('pipe')[0].gain*.17)
  for(const sample of road('pipe'))assert.ok(sample.pitch>0&&sample.pitch<3.6&&sample.group==='score')
})

test('synthesized instruments have finite tails, headroom and deterministic excitation',()=>{
  for(const voice of ['pipe','huntingHorn','tabor']){
    const samples=synthesize(voice)
    assert.deepEqual(samples,synthesize(voice))
    assert.ok(samples.length>Hz/2)
    let peak=0
    for(const v of samples)peak=Math.max(peak,Math.abs(v))
    assert.ok(peak>.82&&peak<.971,voice+' level '+peak)
    assert.ok(Math.abs(samples.at(-1))<.007)
  }
})
