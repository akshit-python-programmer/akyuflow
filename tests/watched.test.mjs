import test from 'node:test'
import assert from 'node:assert/strict'
import { marksPassed } from '../src/lib/watched.ts'

test('each mark is reported once, on the way past it', () => {
  assert.deepEqual(marksPassed(0, 11, 45), [])
  assert.deepEqual(marksPassed(11, 11.25, 45), [25])
  assert.deepEqual(marksPassed(11.25, 12, 45), [])
  assert.deepEqual(marksPassed(42, 45, 45), [95])
})
test('a jump ahead reports every mark it passes, and going back reports none', () => {
  assert.deepEqual(marksPassed(0, 40, 45), [25, 50, 75])
  assert.deepEqual(marksPassed(40, 5, 45), [])
})
test('a film whose length is not known yet reports nothing', () => {
  assert.deepEqual(marksPassed(0, 1, NaN), [])
  assert.deepEqual(marksPassed(0, 1, 0), [])
})
