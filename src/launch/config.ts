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
/** What each plan costs, before tax. India pays the rupee price. Keep in step with PRICES_USD and
 * PRICES_INR in the app repository's functions/akyu_ai/config.py and with the prices in Dodo:
 * checkout refuses to open when they differ. */
export const plans = [
  { key: 'pro_monthly', name: 'Monthly', amount: { USD: 9, INR: 199 }, period: 'month' },
  { key: 'pro_yearly', name: 'Yearly', amount: { USD: 69, INR: 1499 }, period: 'year' },
] as const
export type PlanKey = (typeof plans)[number]['key']

/** The free trial: the server decides who gets it; this is only the number the page shows.
 * Keep in step with TRIAL_DAYS in the app repository's functions/akyu_ai/config.py. */
export const TRIAL_DAYS = 7

/** Akyu's Microsoft Store listing. `VITE_WINDOWS_DOWNLOAD_URL` (an Actions variable) can point
 * the site somewhere else; anything that is not an https address is ignored. */
const STORE_LISTING = 'https://apps.microsoft.com/store/detail/9PLHNX3LH8RF?cid=DevShareMCLPCB'
const installer = import.meta.env.VITE_WINDOWS_DOWNLOAD_URL?.trim() ?? ''
export const storeUrl = /^https:\/\//i.test(installer) ? installer : STORE_LISTING
