// A clean checkout exercises the source-only suites. Any partial graphics install fails.
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { graphicsReady, instructions } from './graphics.mjs'

const source = ['agents', 'bridge', 'clusters', 'demo', 'graphics', 'hosted', 'hosting', 'music', 'occlusion', 'voice-audio']
const full = graphicsReady()
if (!full) console.log('Source-only tests. The gameplay suites need the graphics bundle.\n' + instructions)
const tests = full ? readdirSync('tests').filter(name => name.endsWith('.test.mjs')).sort()
                   : source.map(name => name + '.test.mjs')
const result = spawnSync(process.execPath, ['--test', ...process.argv.slice(2), ...tests.map(name => 'tests/' + name)], {
  stdio: 'inherit'
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
