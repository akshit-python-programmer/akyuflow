# Akyu Flow

The Windows launch site uses React and Vite. Each route has an HTML entry, so direct links and refreshes work on GitHub Pages, including under a repository subpath.

| Address | Purpose |
| --- | --- |
| `/` | The animated marketing page. It shows only what the Windows app does today; each chapter has a drawn, looping illustration. |
| `/login/` | Google sign-in. Returning members go to their account. |
| `/landing/` | Redirects to `/`, keeping any `?for=` and `#section`, so old links still work. |
| `/future/` | What's next: features that are planned but not in the app yet (Mac, help with what's on screen, focus sounds). Move a feature from here to the landing page when it ships. |
| `/pricing/` | Akyu Pro at USD 9 monthly or USD 69 yearly. |
| `/account/` | Verified plan, renewal or access end date, and billing portal. |
| `/checkout/return/` | Rechecks the signed-in account while the signed Dodo event is processed. |
| `/download/` | Microsoft Store link for an account with active access (Actions variable `VITE_WINDOWS_DOWNLOAD_URL`). |
| `/about/`, `/contact/`, `/privacy/`, `/terms/` | Product information, support, privacy and subscription terms. |

## Run locally

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm run build` for TypeScript checks and the production build. To exercise an installed build locally, use `npm run preview` and its printed address.

## Google sign-in

The site loads the pinned Firebase App and Auth browser modules from Google's CDN. The public Firebase project configuration in `src/launch/config.ts` comes from the desktop application. Google is the sole provider offered. In Firebase Authentication, enable Google and add the actual site hostname to Authorized domains. Add localhost separately when testing. Use the same Google account in Windows.

## Billing and delivery

The API is the existing `api` Cloud Function in the Akyu application repository. Deploy the matching function changes alongside this website. The Firebase ID token identifies the buyer. A server-created Dodo checkout session carries that UID. The server checks Dodo's recurring amount, currency and interval before creating a session. Subscription access comes from the signed webhook and is shared with the desktop app. Query strings and return URLs cannot grant access.

1. In Dodo, configure one USD 9 monthly recurring product and one USD 69 yearly recurring product in the intended mode. Check the renewal schedule and checkout display. The old annual test product was configured for USD 79. Use the correct product ID before testing. Existing founding members retain access.
2. Set `DODO_ENVIRONMENT` to `test_mode` or `live_mode` in the corresponding Firebase Functions environment. Set `DODO_PRODUCT_PRO_MONTHLY` and `DODO_PRODUCT_PRO_YEARLY`. Live mode has no test-product fallback. Keep test transactions in a test project when rehearsing the production cutover. Adjust the public Firebase client configuration and function endpoint when building for that test project.
3. Set the function’s existing Secret Manager entries `DODO_PAYMENTS_API_KEY` and `DODO_PAYMENTS_WEBHOOK_KEY` using credentials for that same mode. Configure Dodo's subscription lifecycle and payment succeeded/failed webhooks at `https://us-central1-akyuflow-3dc04.cloudfunctions.net/api/billing/webhook/` for the production project. Existing assistant secrets are also needed by the shared function. Deploy from the desktop repo with `firebase deploy --only functions:api`.
4. Set `AKYU_WEBSITE_URL` on the function to the canonical site URL, including any hosting subpath. The default is `https://akyu.life`. Successful and cancelled checkouts return to paths on that URL.
5. In the website repository’s Actions variables, set `VITE_WINDOWS_DOWNLOAD_URL` to the published HTTPS installer or Store listing. Local development can use `.env.local`. Production builds keep purchases closed until a delivery link exists, and only accept live checkout sessions. The prelaunch waitlist stays on the home page until an installer is configured.
6. In Dodo, retire the original deposit and lifetime links before opening sales. The website no longer distributes them. Archiving the provider products is a separate merchant action.
7. Rehearse sign-in, both plans, a delayed webhook, cancellation, account switching, and installing Windows using the same account. Check the account portal, support form and delivery link. Publish through the existing GitHub Pages workflow once the release is ready.

The website bundle contains only public Firebase identifiers and the download URL. Keep Dodo secrets, service account keys and the desktop OAuth client secret out of this repository.
