import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { buildDeployment, hostedVoice } from '../tools/hosting.mjs'

test('written builds never read the deployment and enabled builds require a known role', () => {
  assert.equal(hostedVoice(false, () => assert.fail('manifest read')), null)
  assert.throws(() => hostedVoice(true, () => ({ profiles: {} })), /without a deployment/)
  const base = 'https://api.example.invalid'
  const watch = { id: 'agent-1', version: 'v3' }
  assert.throws(() => hostedVoice(true, () => ({ base, profiles: { stranger: watch } })), /Unknown voice profile/)
  const operator = { base, org: 'test', profiles: { watch: { ...watch, notes: 'private' } } }
  assert.deepEqual(hostedVoice(true, () => operator), { base, profiles: { watch } })
})

async function workspace(t) {
  const root = await mkdtemp(join(tmpdir(), 'valedorn-deploy-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const parent = join(root, 'output/deploy/.vercel')
  const output = join(parent, 'output')
  return { root, parent, output }
}

async function written(folder) {
  await mkdir(join(folder, 'static'))
  await writeFile(join(folder, 'config.json'), '{}')
}

test('rebuilding without voice removes server functions and preserves project settings', async t => {
  const { root, parent, output } = await workspace(t)
  await buildDeployment(root, async folder => {
    await written(folder)
    await mkdir(join(folder, 'functions'))
    await writeFile(join(folder, 'static/call.js'), 'voice client')
  })
  await writeFile(join(parent, 'project.json'), 'project')
  await buildDeployment(root, written)
  assert.deepEqual((await readdir(output)).sort(), ['config.json', 'static'])
  assert.deepEqual(await readdir(join(output, 'static')), [])
  assert.equal(await readFile(join(parent, 'project.json'), 'utf8'), 'project')
})

test('failed builds leave the last complete output usable', async t => {
  const { root, parent, output } = await workspace(t)
  await buildDeployment(root, written)
  await assert.rejects(buildDeployment(root, async folder => {
    await writeFile(join(folder, 'config.json'), 'partial')
    throw new Error('bundle failed')
  }), /bundle failed/)
  assert.deepEqual(await readdir(parent), ['output'])
  assert.equal(await readFile(join(output, 'config.json'), 'utf8'), '{}')
  await assert.rejects(buildDeployment(root, folder => rm(folder, { recursive: true })), /ENOENT/)
  assert.equal(await readFile(join(output, 'config.json'), 'utf8'), '{}')
})

test('the deployment never follows a linked directory or replaces unrelated files', async t => {
  const { root, output } = await workspace(t)
  const link = join(root, 'output')
  await symlink(root, link, 'dir')
  await assert.rejects(buildDeployment(root, written), /local folder/)
  await rm(link)
  await mkdir(output, { recursive: true })
  const notes = join(output, 'notes.txt')
  await writeFile(notes, 'keep')
  await assert.rejects(buildDeployment(root, written), /unrelated files/)
  assert.equal(await readFile(notes, 'utf8'), 'keep')
})
