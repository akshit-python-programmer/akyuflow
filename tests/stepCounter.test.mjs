import test from 'node:test'
import assert from 'node:assert/strict'
import { stepCounter } from '../src/lib/stepCounter.ts'

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) } }
const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }

test('sends only the step and the device, once per tab', () => {
  const sent = [], store = memory()
  const count = stepCounter(b => sent.push(b), store, 'phone')
  count('pricing_opened'); count('pricing_opened')
  stepCounter(b => sent.push(b), store, 'phone')('pricing_opened') // the next page in the same tab
  assert.deepEqual(sent.map(JSON.parse), [{ step: 'pricing_opened', device: 'phone' }])
})
test('blocked storage still counts once on the page', () => {
  const sent = []
  const count = stepCounter(b => sent.push(b), blocked, 'computer')
  count('signed_in'); count('signed_in')
  assert.equal(sent.length, 1)
})
test('a blocked request never reaches the page', () => {
  assert.doesNotThrow(() => stepCounter(() => { throw new Error('blocked') }, null, 'computer')('checkout_opened'))
})
