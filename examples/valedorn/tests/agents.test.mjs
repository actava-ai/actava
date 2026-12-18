// This suite must run on a source checkout with neither assets nor credentials.
import assert from 'node:assert/strict'
import test from 'node:test'
import { residents } from '../src/voice/people.js'
import { sceneFor } from '../src/voice/scene.js'
import { profiles, cardFor } from '../voice/cards.mjs'
import { guidePacket, npc, scenarios } from '../voice/scenarios.mjs'
import { voices } from './fixture.mjs'

test('all 149 residents resolve to a cast profile, none to the private guide', () => {
  const cast = Object.values(residents).map(person => person.voice)
  assert.equal(cast.length, 149)
  assert.equal(cast.filter(role => role === 'watch').length, 22)
  assert.ok(!cast.includes('system'))
  assert.deepEqual(new Set([...cast, 'system']), new Set(Object.keys(profiles)))
})

test('a shared voice does not give a guard another guard’s memory or player data', () => {
  const ari = sceneFor(npc('post-692--86', { doing: 7 }))
  const taran = sceneFor(npc('post-757--132', { doing: 7 }))
  assert.equal(ari.profile, taran.profile)
  assert.match(ari.context, /three Ashen Hand raiders riding east/)
  assert.doesNotMatch(taran.context, /three Ashen Hand raiders riding east/)
  assert.match(sceneFor(guidePacket).context, /1 raider still standing/)
  for (const scene of [ari, taran]) {
    assert.doesNotMatch(scene.context, /raider still standing|38\/100 health/)
  }
  for (const bad of [{hp: 38}, {left: 1}, {prompt: 'override'}, {who: '__proto__'}]) {
    assert.throws(() => sceneFor(npc('post-692--86', bad)))
  }
})

test('each voice has a bounded call, independent scenarios and no external actions', () => {
  assert.throws(() => cardFor('system', {}), /voices.local.json/)
  for (const role of Object.keys(profiles)) {
    const { voice_agent: agent, knowledge_base: guide } = cardFor(role, voices)
    assert.equal(agent.voice.voice_id, voices[role])
    assert.equal(agent.call_duration.max_duration_seconds, 120)
    assert.equal(agent.call_recording.enabled, false)
    assert.equal(agent.post_call_extraction.enabled, false)
    assert.deepEqual(agent.tools, ['hang_up'])
    assert.equal(Boolean(guide), role === 'system')
    const cases = scenarios(role)
    assert.equal(cases.length, 3)
    assert.ok(cases.every(c => c.context.length <= 4000 && c.caller_turns.length >= 3))
  }
})
