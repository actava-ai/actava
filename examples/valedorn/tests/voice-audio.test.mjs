import assert from 'node:assert/strict'
import test from 'node:test'
import {VoiceCall} from '../src/voice/call.js'
import {fingerprint,verify} from '../tools/verify-voices.mjs'
import {deployment,voices} from './fixture.mjs'
import {scenarios} from '../voice/scenarios.mjs'

function simulated(level){
  return {
    analyser:{getFloatTimeDomainData(samples){samples.fill(level)}},
    samples:new Float32Array(512),participant:{isSpeaking:false}
  }
}
function call(){
  const c=Object.create(VoiceCall.prototype)
  return Object.assign(c,{room:{localParticipant:{isSpeaking:false}},tracks:new Map(),speech:0,lastActivity:0})
}
test('a secondary audio feed cannot suppress the voice driving the face',()=>{
  for(const reversed of [true,false]){
    const c=call()
    c.tracks.set('background',simulated(.0046))
    assert.equal(c.update(),0)
    assert.ok(!c.firstAudio)
    c.tracks.set('agent',simulated(.134))
    if(reversed)c.tracks=new Map([...c.tracks].reverse())
    assert.ok(c.update()>.5)
    assert.ok(c.firstAudio>0)
    c.tracks.delete('agent')
    for(let i=0;i<20;i++)c.update()
    assert.ok(c.speech<.001)
  }
})
test('mute disables the transmitted track, hold-to-talk opens it only while held',()=>{
  const c=call()
  c.mic={mediaStreamTrack:{enabled:true}}
  c.connected=1
  for(const [muted,held,enabled] of [[true,false,false],[true,true,true],[true,false,false],[false,false,true]]){
    c.microphone(muted,held)
    assert.equal(c.mic.mediaStreamTrack.enabled,enabled)
  }
  c.microphone(true,false);c.closed=true;c.microphone(false,false)
  assert.equal(c.mic.mediaStreamTrack.enabled,false)
})
test('Watch rehearsals must match the profile, questions, version and evidence',()=>{
  const role='watch'
  const manifest={...deployment,profiles:{watch:deployment.profiles.watch}}
  const answers={
    guard:['Ari','Captain Ysra','The east gate'],
    detour:['I have no idea.','Rolf','The Hall of the Hart'],
    refuse:['I have not seen them.','I cannot do that.','Ysra'],
  }
  const cases=scenarios(role).map(({name,caller_turns})=>({
    ...manifest.profiles.watch,profile:role,scenario:name,questions:caller_turns,
    draft:{source:'draft',session:name+'-draft',tools:[],costOU:0},
    published:{source:'live',session:name+'-live',tools:[],costOU:0,answeredBy:'3',answers:answers[name]},
  }))
  const data={environment:manifest.environment,synthetic:true,localCards:{watch:fingerprint(role,voices)},cases}
  const check=()=>verify(data,manifest,voices)
  const result=check()
  assert.equal(result.cases,3)
  assert.equal(result.sessions,6)
  assert.equal(result.answers,9)
  cases[0].published.answeredBy='4'
  assert.throws(check)
  cases[0].published.answeredBy='3'
  cases[0].published.answers[0]='Taran'
  assert.throws(check,/manual review/)
})
