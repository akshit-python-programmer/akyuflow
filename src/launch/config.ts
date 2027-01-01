/** Public settings shared with the Akyu Windows release. */
export const firebaseConfig = {
  projectId: 'akyuflow-3dc04',
  authDomain: 'akyuflow-3dc04.firebaseapp.com',
  apiKey: 'AIzaSyAzx8Ylq-tEP1bVIKWObGRjJLXZVsUm9u0',
}

const functions = 'https://us-central1-akyuflow-3dc04.cloudfunctions.net'
export const billingApi = `${functions}/api/billing`
/** The account routes (sign out everywhere, delete the account) on the same function. */
export const accountApi = `${functions}/api/account`
/** Personal messages from the admin panel (the `inbox` function in the akyu-admin repository). */
export const inboxApi = `${functions}/inbox`
/** Emails someone on a phone the link to open on their PC (`pclink`, also in akyu-admin). */
export const pcLinkApi = `${functions}/pclink`
/** Counts how many people reach each step towards a trial (`steps`, also in akyu-admin). */
export const stepsApi = `${functions}/steps`
/** The New Year price of the yearly plan, in dollars only (India keeps its own price). It ends when
 * January 7 is over everywhere on Earth. Keep in step with SALE_USD and SALE_ENDS in the app
 * repository's functions/akyu_ai/config.py, and change the price in Dodo to $99 at that moment. */
const SALE_ENDS = Date.UTC(2027, 0, 8, 12)
export const sale = { usd: 67, after: 99, lastDay: 'January 7' } as const
export const saleOn = () => Date.now() < SALE_ENDS

/** What each plan costs, before tax. India pays the rupee price. Keep in step with PRICES_USD and
 * PRICES_INR in the app repository's functions/akyu_ai/config.py and with the prices in Dodo:
 * checkout refuses to open when they differ. */
export const plans = [
  { key: 'pro_monthly', name: 'Monthly', amount: { USD: 9, INR: 199 }, period: 'month' },
  { key: 'pro_yearly', name: 'Yearly', amount: { get USD(): number { return saleOn() ? sale.usd : sale.after }, INR: 1499 }, period: 'year' },
] as const
export type PlanKey = (typeof plans)[number]['key']

/** The free trial: the server decides who gets it; this is only the number the page shows.
 * Keep in step with TRIAL_DAYS in the app repository's functions/akyu_ai/config.py. */
export const TRIAL_DAYS = 7

/** Full refund of someone's first payment, for any reason, once per person, when they ask within
 * this many days of it. The owner refunds and cancels by hand in Dodo. */
export const REFUND_DAYS = 7

/** Akyu's Microsoft Store listing. `VITE_WINDOWS_DOWNLOAD_URL` (an Actions variable) can point
 * the site somewhere else; anything that is not an https address is ignored. */
const STORE_LISTING = 'https://apps.microsoft.com/store/detail/9PLHNX3LH8RF?cid=DevShareMCLPCB'
const installer = import.meta.env.VITE_WINDOWS_DOWNLOAD_URL?.trim() ?? ''
export const storeUrl = /^https:\/\//i.test(installer) ? installer : STORE_LISTING

/** The Mac beta: a disk image on this repository's Releases page. It is not signed with an Apple
 * Developer ID yet, so the download page explains how to allow it (src/launch/MacApp.tsx). For a
 * new version, add a release named mac-<version> with the new disk image, then change macVersion. */
export const macVersion = '0.1.4'
export const macUrl = `https://github.com/akshit-python-programmer/akyuflow/releases/download/mac-${macVersion}/Akyu-${macVersion}-arm64.dmg`
/** Which Macs can run it: the on-device voice engine needs these. */
export const MAC_NEEDS = 'a Mac with an Apple chip (M1 or newer) and macOS 15 or newer'
