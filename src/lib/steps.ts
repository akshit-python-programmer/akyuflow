/** How many people reach each step towards a trial. Only the step's name and "phone" or
 * "computer" are sent: the `steps` function in akyu-admin adds one to that day's total. */
import { stepsApi } from '../launch/config'
import { counted } from './counting'
import { onPhone } from './device'
import { stepCounter, type Step } from './stepCounter'

function tabStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

// A beacon with plain text needs no permission request first, and survives the jump to Dodo.
const count = stepCounter(
  body => void navigator.sendBeacon(stepsApi, body),
  tabStorage(),
  onPhone ? 'phone' : 'computer',
)

export function countStep(step: Step) {
  if (counted()) count(step)
}
