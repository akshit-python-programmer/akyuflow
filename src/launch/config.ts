/** Public settings shared with the Akyu Windows release. */
export const firebaseConfig = {
  projectId: 'akyuflow-3dc04',
  authDomain: 'akyuflow-3dc04.firebaseapp.com',
  apiKey: 'AIzaSyAzx8Ylq-tEP1bVIKWObGRjJLXZVsUm9u0',
}

export const billingApi = 'https://us-central1-akyuflow-3dc04.cloudfunctions.net/api/billing'
export const plans = [
  { key: 'pro_monthly', name: 'Monthly', amount: 9, period: 'month' },
  { key: 'pro_yearly', name: 'Yearly', amount: 69, period: 'year' },
] as const
export type PlanKey = (typeof plans)[number]['key']

const installer = import.meta.env.VITE_WINDOWS_DOWNLOAD_URL?.trim() ?? ''
export const downloadUrl = /^https:\/\//i.test(installer) ? installer : ''
