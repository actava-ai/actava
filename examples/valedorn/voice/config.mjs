// Server and operator tools only. A missing manifest means written dialogue.
import { readFileSync } from 'node:fs'

export function readLocal(name) {
  try {
    return JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return undefined
    throw new Error(`Cannot read voice/${name}. Check its JSON and file permissions.`)
  }
}

export function loadDeployment() {
  const config = readLocal('deployment.json')
  if (!config) return { profiles: {} }
  const { base, environment, org, profiles } = config
  let url
  try { url = new URL(base) } catch {}
  if (!url || url.protocol !== 'https:' || url.origin !== base || !environment || !org ||
      !profiles || typeof profiles !== 'object' || Array.isArray(profiles) ||
      Object.values(profiles).some(p => !p || !/^[\w-]+$/.test(p.id || '') || !/^v\d+$/.test(p.version))) {
    throw new Error('Invalid voice/deployment.json. See VOICE.md for the required fields.')
  }
  return { base, environment, org, profiles }
}
