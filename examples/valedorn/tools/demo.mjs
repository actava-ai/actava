// A terminal walkthrough of the game's scene builder. Local commands never mutate a save.
// Each speaker receives a fresh, validated scene. The terminal prints facts, not LLM output.
import assert from 'node:assert/strict'
import { createInterface } from 'node:readline'
import { residents } from '../src/voice/people.js'
import { sceneFor } from '../src/voice/scene.js'
import { guidePacket, npc } from '../voice/scenarios.mjs'

const voices = new Set(Object.values(residents).map(person => person.voice))
const help = [
  'Talk       guide · ysra · mara · ari · taran',
  'Inspect    facts (the current speaker’s full scene)',
  'Act        accept · fight · take · ring',
  'Other      help · restart · quit'
].join('\n')

function fact(scene, phrase) {
  const line = scene.notes.facts.find(line => line.includes(phrase))
  assert.ok(line, `Missing fact for ${scene.profile}`)
  return line
}

function quest() {
  let stage = 0, left = 3, briefed = false, current
  const bell = () => Number(stage === 4)
  const guard = id => sceneFor(npc(id, { doing: 7, bell: bell() }))
  function turn(question, speaker, scene, evidence) {
    current = scene
    console.log(`Player   ${question}\n${speaker} [${scene.profile}]   ${evidence}\n`)
  }
  function guide() {
    const atPriory = stage === 2 || (stage === 1 && left < 3)
    const scene = sceneFor({
      ...guidePacket, pin: -1, stage, left, place: atPriory ? 5 : 2,
      direction: stage === 3 ? 6 : 2, distance: atPriory || stage === 3 ? 1 : 178,
      combat: Number(atPriory && left > 0), action: stage === 2 ? 2 : stage === 3 ? 3 : 0
    })
    turn(stage === 1 ? 'How many are left?' : 'What do I do now?', 'System', scene, scene.notes.next)
  }
  function action(expected, message) {
    if (stage === expected) return true
    console.log(message)
    return false
  }
  const commands = {
    guide,
    ysra() {
      const scene = sceneFor(npc('ysra', { stage, bell: bell() }))
      briefed = true
      turn(stage ? 'What have you heard?' : 'Why is the bell silent?', 'Ysra', scene, scene.notes.report)
      if (!stage) console.log('Choose “accept” to take the quest.\n')
    },
    mara() {
      const scene = sceneFor(npc('mara', { note: 0, bell: bell() }))
      turn('Why does the bell matter?', 'Mara', scene, fact(scene, 'only warning'))
    },
    ari() {
      const scene = guard('post-692--86')
      turn('Did you see the riders?', 'Ari', scene, fact(scene, 'three Ashen Hand raiders riding east'))
    },
    taran() {
      const scene = guard('post-757--132')
      turn('You saw three riders too, right?', 'Taran', scene, fact(scene, 'Ari stands watch') + ' No sighting in this scene.')
    },
    facts() {
      console.log(`--- ${current.profile} · scene sent by the game ---\n${current.context}\n---\n`)
    },
    accept() {
      if (!briefed) return console.log('Ask Ysra for the briefing first.')
      if (!action(0, 'You already accepted the quest.')) return
      stage = 1
      console.log('› The player accepts the quest. Talk to Mara and the guards, or choose “fight”.\n')
    },
    fight() {
      if (!action(1, 'There is no active fight. Ask the guide what to do next.')) return
      left -= 1
      if (!left) stage = 2
      console.log(left ? '› A raider falls at the priory.\n' : '› The altar is clear. Choose “take” to recover the clapper.\n')
    },
    take() {
      if (!action(2, 'The clapper is not within reach. Ask the guide what to do next.')) return
      stage = 3
      console.log('› The knight returns to Dawnmarket with the clapper. Choose “ring” at the watch bell.\n')
    },
    ring() {
      if (!action(3, 'You need the clapper and an unrestored bell.')) return
      stage = 4
      console.log('› The warning rings across the farms.\n')
      guide()
    },
    help() { console.log(help) }
  }
  return command => {
    if (Object.hasOwn(commands, command)) commands[command]()
    else console.log('Unknown command. Type “help” for the list.')
  }
}

async function play() {
  let run = quest()
  console.log(help, '\n')
  run('guide')
  const input = createInterface({ input: process.stdin, output: process.stdout, prompt: 'Valedorn › ' })
  if (input.terminal) input.prompt()
  for await (const line of input) {
    const command = line.trim().toLowerCase()
    if (command === 'quit' || command === 'exit') break
    if (command === 'restart') {
      run = quest()
      run('guide')
    } else if (command) run(command)
    if (input.terminal) input.prompt()
  }
}

const args = process.argv.slice(2)
if (args.length > 1 || (args.length && !['--play', '--help'].includes(args[0]))) {
  console.error('Usage: node tools/demo.mjs [--play | --help]')
  process.exitCode = 2
} else if (args[0] === '--help') {
  console.log('Run without arguments for a walkthrough. Use --play to choose each step.\n' + help)
} else {
  console.log('VALEDORN  /  THE SILENT BELL')
  console.log(`${Object.keys(residents).length} residents · ${voices.size} cast profiles · 1 private guide`)
  console.log('Offline scene facts from the game. No generated replies or cloud calls.\n')
  if (args[0] === '--play') await play()
  else {
    const run = quest()
    for (const command of ['guide', 'ysra', 'accept', 'mara', 'ari', 'taran', 'fight', 'fight', 'guide']) run(command)
    console.log('Ari remembers three riders. Taran has no count. Only the System knows how many remain.\n')
    for (const command of ['fight', 'take', 'ring']) run(command)
    console.log('Try it yourself with npm run demo -- --play')
  }
}
