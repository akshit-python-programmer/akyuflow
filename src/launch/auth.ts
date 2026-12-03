/** Load only Firebase App and Auth. The SDK owns session persistence and token renewal. */
import { firebaseConfig } from './config'

export interface Member {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  getIdToken(forceRefresh?: boolean): Promise<string>
}

interface AuthSdk {
  getAuth(app: unknown): { currentUser: Member | null }
  GoogleAuthProvider: new () => { setCustomParameters(parameters: Record<string, string>): void }
  onAuthStateChanged(auth: unknown, next: (user: Member | null) => void, error: () => void): () => void
  signInWithPopup(auth: unknown, provider: unknown): Promise<unknown>
  reauthenticateWithPopup(user: Member, provider: unknown): Promise<unknown>
  signOut(auth: unknown): Promise<void>
}

async function initialize() {
  const sdkBase = 'https://www.gstatic.com/firebasejs/13.4.0/'
  const [app, sdk]: [{ initializeApp(config: typeof firebaseConfig): unknown }, AuthSdk] =
    await Promise.all([
      import(/* @vite-ignore */ sdkBase + 'firebase-app.js'),
      import(/* @vite-ignore */ sdkBase + 'firebase-auth.js'),
    ])
  const auth = sdk.getAuth(app.initializeApp(firebaseConfig))
  const provider = new sdk.GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  return {
    watch: (next: (user: Member | null) => void, error: () => void) => sdk.onAuthStateChanged(auth, next, error),
    signIn: () => sdk.signInWithPopup(auth, provider),
    /** Asks Google again (a fresh sign-in), before deleting the account. */
    reauthenticate: () => {
      const user = auth.currentUser
      if (!user) throw new Error('Sign in again first.')
      return sdk.reauthenticateWithPopup(user, provider)
    },
    signOut: () => sdk.signOut(auth),
  }
}

export type GoogleSession = Awaited<ReturnType<typeof initialize>>
let loading: Promise<GoogleSession> | undefined
export function googleSession() {
  return loading ??= initialize().catch(error => {
    loading = undefined
    throw error
  })
}
