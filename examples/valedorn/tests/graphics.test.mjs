import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { graphicsReady } from '../tools/graphics.mjs'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'valedorn-art-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, 'mark.svg'), '')
  return { root, ready: () => graphicsReady(root, ['maps/sky.jpg', 'land/world.gz']) }
}

test('source-only, partial and installed graphics have distinct outcomes', t => {
  const { root, ready } = fixture(t)
  assert.equal(ready(), false)
  mkdirSync(join(root, 'maps'))
  writeFileSync(join(root, 'maps/sky.jpg'), 'custom render')
  assert.throws(ready, /Missing 1 graphics files.*land\/world.gz/)
  mkdirSync(join(root, 'land'))
  writeFileSync(join(root, 'land/world.gz'), 'custom terrain')
  assert.equal(ready(), true)
  writeFileSync(join(root, 'maps/extra.jpg'), '')
  assert.throws(ready, /Unexpected asset/)
})

test('a build cannot include a public directory redirected to unrelated files', t => {
  const { root, ready } = fixture(t)
  symlinkSync(root, join(root, 'maps'), 'dir')
  assert.throws(ready, /Unexpected public file or link/)
})
