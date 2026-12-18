// Inventory preflight only. Artists may change their renders without changing a release hash.
// Use npm run assets:verify to check the exact bytes of a released installation.
import { lstatSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import inventory from '../assets.json' with { type: 'json' }

const directory = fileURLToPath(new URL('../public/', import.meta.url))
export const instructions = `Install ${inventory.archive} with "python3 tools/assets.py install <zip>" or regenerate the artwork as described in WORKSHOP.md. For the offline quest use "npm run demo".`

export function graphicsReady(root = directory, names = Object.keys(inventory.files)) {
  if (!lstatSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error('The public directory must be a local folder.')
  }
  const expected = new Set(names)
  const groups = new Set(names.map(name => name.split('/')[0]))
  let present = false
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isFile() && ['mark.svg', '.DS_Store'].includes(entry.name)) continue
    if (!groups.has(entry.name) || !entry.isDirectory()) {
      throw new Error(`Unexpected public file or link: ${entry.name}. Move it outside public before building.`)
    }
    present = true
    for (const item of readdirSync(join(root, entry.name), { withFileTypes: true })) {
      if (item.isFile() && item.name === '.DS_Store') continue
      const name = entry.name + '/' + item.name
      if (!item.isFile() || !expected.delete(name)) {
        throw new Error(`Unexpected asset or link: ${name}. Check assets.json before building.`)
      }
    }
  }
  if (!present) return false
  if (expected.size) throw new Error(`Missing ${expected.size} graphics files, including ${expected.values().next().value}. ${instructions}`)
  return true
}

export function requireGraphics() {
  if (!graphicsReady()) throw new Error(instructions)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { requireGraphics() }
  catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
