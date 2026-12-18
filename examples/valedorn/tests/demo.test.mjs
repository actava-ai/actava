import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const demo = fileURLToPath(new URL('../tools/demo.mjs', import.meta.url))
function walk(commands) {
  const result = spawnSync(process.execPath, [demo, ...(commands ? ['--play'] : [])], {
    input: commands?.join('\n') ?? '', encoding: 'utf8', timeout: 5000, env: {}
  })
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  return result.stdout
}

test('the unattended walkthrough finishes the quest offline', () => {
  const transcript = walk()
  assert.match(transcript, /System \[system\][^\n]+Captain Ysra/)
  assert.match(transcript, /Mara \[mara\][^\n]+only warning/)
  assert.match(transcript, /1 raider still standing/)
  assert.match(transcript, /The Silent Bell is complete/)
})

test('a leading question never becomes Taran’s own sighting', () => {
  const transcript = walk(['ysra', 'accept', 'ari', 'facts', 'fight', 'fight', 'taran', 'facts', 'guide', 'quit'])
  const scenes = [...transcript.matchAll(/--- watch · scene sent by the game ---\n([\s\S]*?)\n---/g)]
  assert.equal(scenes.length, 2)
  assert.match(scenes[0][1], /three Ashen Hand raiders/)
  assert.doesNotMatch(scenes[1][1], /three|raiders|still standing|38\/100/)
  assert.match(transcript, /1 raider still standing/)
})

test('the demo requires game actions and resets progress between attempts', () => {
  const transcript = walk(['accept', 'ring', '__proto__', 'ysra', 'accept', 'fight', 'fight', 'take',
    'fight', 'guide', 'take', 'ysra', 'ring', 'restart', 'accept', 'quit', 'mara'])
  assert.equal(transcript.match(/Ask Ysra for the briefing first/g)?.length, 2)
  assert.match(transcript, /Unknown command/)
  assert.match(transcript, /not within reach/)
  assert.match(transcript, /Take the bronze clapper from the altar/)
  assert.match(transcript, /You have the clapper/)
  assert.equal(transcript.match(/The Silent Bell is complete/g)?.length, 1)
  assert.doesNotMatch(transcript, /Mara \[mara\]/)
})
