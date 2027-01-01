import test from 'node:test'
import assert from 'node:assert/strict'
import { firstPlan, offer, priceLine } from '../src/launch/offer.ts'

const base = { viewer: 'signed_out', planName: 'Monthly', period: 'month', cost: '₹199', zero: '₹0', trialDays: 7, now: new Date(2027, 0, 1, 12), reminder: false }

test('signed out: Google, then the card', () => {
  const o = offer(base)
  assert.equal(o.button, 'Continue with Google')
  assert.equal(o.next, 'Next: add a card. ₹0 today.')
  assert.deepEqual(o.dates.map(d => d.title), ['Today: ₹0', 'Any day before January 8', 'January 8: first payment'])
  assert.equal(o.dates[2].text, '₹199 a month, plus any tax, if you stay.')
})
test('the dates follow the chosen plan and cross a year', () => {
  const o = offer({ ...base, planName: 'Yearly', period: 'year', cost: '$67', zero: '$0', now: new Date(2026, 11, 30, 12) })
  assert.equal(o.dates[2].title, 'January 6: first payment')
  assert.equal(o.dates[2].text, '$67 a year, plus any tax, if you stay.')
})
test('signed in with a trial to use', () => {
  assert.equal(offer({ ...base, viewer: 'trial' }).button, 'Continue to checkout')
})
test('trial already used: no trial words at all', () => {
  const o = offer({ ...base, viewer: 'no_trial' })
  assert.equal(o.button, 'Start monthly today, ₹199')
  assert.equal(o.next, '')
  assert.deepEqual(o.dates, [])
})
test('the reminder is promised only when it is on', () => {
  assert.doesNotMatch(JSON.stringify(offer(base)), /email you/)
  assert.match(offer({ ...base, reminder: true }).dates[1].text, /We’ll email you two days before\./)
})
test('an unknown plan in the address means Monthly', () => {
  assert.equal(firstPlan(null), 'pro_monthly')
  assert.equal(firstPlan('<x>'), 'pro_monthly')
  assert.equal(firstPlan('pro_yearly'), 'pro_yearly')
})
test('the line under the main buttons', () => {
  assert.equal(priceLine(7, '₹0', '₹199', '₹1,499'), '7 days free. Card needed, ₹0 today. Then ₹199 a month or ₹1,499 a year. Cancel anytime.')
})
test('a rupee payment can be collected later than the date, and the page says so', () => {
  const last = offer({ ...base, rupees: true }).dates[2]
  assert.equal(last.text, '₹199 a month, plus any tax, if you stay. Your bank may take up to three days to collect it.')
})
