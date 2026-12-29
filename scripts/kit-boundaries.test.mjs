import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'

test('workspace buttons and glass effects go through Kit', () => {
  const app = new URL('../app/', import.meta.url)
  const violations = []
  for (const file of readdirSync(app, { recursive: true })) {
    if (!file.endsWith('.blood') || file.endsWith('_tests.blood')) continue
    const lines = readFileSync(new URL(file, app), 'utf8').split('\n')
    lines.forEach((line, index) => {
      const code = line.split('//')[0]
      if (/\bv\.button(?:_styled|_box)?\s*\(|\bkit\.(?:glaze|edge_light)\s*\(|\bglass_rim\s*:/.test(code)) {
        violations.push(`${file}:${index + 1}: ${line.trim()}`)
      }
    })
  }
  assert.deepEqual(violations, [], 'Use a Kit control or extend its shared variants in kit/')
})
