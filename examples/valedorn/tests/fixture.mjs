// The fake provider never uses a developer's organization or voice selection.
import { profiles } from '../voice/cards.mjs'

const roles = Object.keys(profiles)
export const voices = Object.fromEntries(roles.map(role => [role, 'test-voice-' + role]))
export const deployment = {
  base: 'https://api.example.invalid',
  environment: 'sandbox',
  org: 'synthetic',
  profiles: Object.fromEntries(roles.map((role, i) => [
    role, { id: String(i).padStart(24, '0'), version: 'v3' },
  ])),
}
