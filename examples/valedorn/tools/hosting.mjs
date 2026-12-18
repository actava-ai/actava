// Publish a complete local build or leave the last one in place. No Vercel API calls.
import { lstat, mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { profiles as cast } from '../voice/cards.mjs'
import { loadDeployment } from '../voice/config.mjs'

export function hostedVoice(enabled, read = loadDeployment) {
  if (!enabled) return null
  const { base, profiles } = read()
  if (!base || !Object.keys(profiles).length) {
    throw new Error('Voice build requested without a deployment. See VOICE.md.')
  }
  // The operator's manifest may include other local data. Only these fields
  // belong in the private functions. No manifest is sent to a browser.
  const selected = {}
  for (const [role, { id, version }] of Object.entries(profiles)) {
    if (!Object.hasOwn(cast, role)) throw new Error('Unknown voice profile in voice/deployment.json.')
    selected[role] = { id, version }
  }
  return { base, profiles: selected }
}

async function directory(path) {
  try { await mkdir(path) }
  catch (error) { if (error.code !== 'EEXIST') throw error }
  if (!(await lstat(path)).isDirectory()) throw new Error(`Expected a local folder at ${path}`)
}

export async function buildDeployment(root, build) {
  let parent = root
  for (const name of ['output', 'deploy', '.vercel']) {
    parent = join(parent, name)
    await directory(parent)
  }
  const target = join(parent, 'output')
  const existing = (await readdir(parent, { withFileTypes: true })).find(entry => entry.name === 'output')
  if (existing) {
    if (!existing.isDirectory()) throw new Error('Refusing to replace a link or file at the build destination.')
    const items = await readdir(target, { withFileTypes: true })
    const recognized = items.every(item => item.name === 'config.json' ? item.isFile()
      : ['functions', 'static'].includes(item.name) && item.isDirectory())
    if (!recognized) throw new Error('Move unrelated files out of .vercel/output before rebuilding.')
  }

  const work = await mkdtemp(join(parent, '.game-'))
  const next = join(work, 'next')
  const previous = join(work, 'previous')
  let keepBackup = false
  try {
    await mkdir(next)
    await build(next)
    if (existing) await rename(target, previous)
    try {
      await rename(next, target)
    } catch (error) {
      if (existing) {
        keepBackup = true
        await rename(previous, target)
        keepBackup = false
      }
      throw error
    }
  } finally {
    if (!keepBackup) await rm(work, { recursive: true, force: true })
  }
}
