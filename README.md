# Akyu Flow

Akyu's website, for Windows and Mac, uses React and Vite. Each route has an HTML entry, so direct links and refreshes work on GitHub Pages, including under a repository subpath.

| Address | Purpose |
| --- | --- |
| `/` | The home page, kept to seven short parts (about 600 words): the headline with a recording of the real app, three things it does, privacy, a short founder's note, the plans, six questions and one last button. The main button goes to `/pricing/`; the Microsoft Store is a small link. On phones the film comes first, then the "email me the link" form. `/?from=app` (where the app sends a signed-in account with no plan) adds a short welcome line. |
| `/features/` | Everything the Windows app does today, one chapter each, with drawn illustrations and scripted demos. Old home page links such as `/#talk` land here (`src/lib/moved.ts`). `?ask=plan` (or `talk`, `fix`, `lost`) runs that demo: the home page's corner ghost uses it. |
| `/login/` | Google sign-in. Returning members go to their account. |
| `/landing/` | Redirects to `/`, keeping any `?for=` and `#section`, so old links still work. |
| `/future/` | What's next: features that are planned but not in the app yet (help with what's on screen, focus sounds). Move a feature from here to the Features page when it ships. |
| `/pricing/` | Akyu Pro at USD 9 monthly or USD 99 yearly (USD 67 if started by 7 January 2027) (INR 199 or INR 1,499 in India), with a 7-day free trial for accounts that never had one. `?plan=` (from the home page) goes straight to Dodo's checkout once signed in, but only when that checkout starts the free trial; a checkout that charges today always waits for a click. |
| `/account/` | The plan: trial days left and the first charge date, renewal or access end date, payment problems, and the billing portal. |
| `/account/settings/` | Google profile, billing history with invoice PDFs, sign out everywhere, and delete the account. |
| `/checkout/return/` | Rechecks the signed-in account while the signed Dodo event is processed. |
| `/download/` | The Microsoft Store listing (Actions variable `VITE_WINDOWS_DOWNLOAD_URL` can override it) and the Mac beta, whichever fits the visitor first. The Mac disk image is a GitHub release of this repository, named `mac-<version>`; `macVersion` in `src/launch/config.ts` picks it. |
| `/about/`, `/contact/`, `/privacy/`, `/terms/` | Product information, support, privacy and subscription terms. |

## Run locally

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm run build` for TypeScript checks and the production build. To exercise an installed build locally, use `npm run preview` and its printed address.

Visits from localhost or a home-network address are not counted (`src/lib/counting.ts`). Opening any page with `?count=off` keeps that browser out of the numbers until `?count=on`. Tests: `npm test`. In the dev server, each event is written to the browser console instead.

The home page opens with the film, in two layers (`src/components/HeroFilm.tsx`): `public/film-loop.mp4` is twelve silent seconds that loop in the page, and "Watch the film" opens `public/film.mp4` (45 seconds, with sound, captions in `film.vtt`) over it. The long file is only downloaded when someone opens it. Two events are counted: `film_open` (from the button or the picture) and `film_reached` (25, 50, 75 and 95 percent, by the furthest point). The button under the film counts as `cta_click` with the placement `film`. Set `film.src` to `''` in `src/site.config.ts` to go back to the recording.

The recording, now for people who came for the productivity wording, is `public/demo.mp4` (17 seconds, on a loop, muted until someone presses Unmute) with `public/demo-poster.webp` as its picture before it plays. The words shown beside it, and when, are in `src/components/DemoVideo.tsx`. Replace all three together, or set `demoVideo.src` to `''` in `src/site.config.ts` to show the drawn scene instead.

## Google sign-in

The site loads the pinned Firebase App and Auth browser modules from Google's CDN. The public Firebase project configuration in `src/launch/config.ts` comes from the desktop application. Google is the sole provider offered. In Firebase Authentication, enable Google and add the actual site hostname to Authorized domains. Add localhost separately when testing. Use the same Google account in Windows.

## Billing and delivery

The API is the existing `api` Cloud Function in the Akyu application repository. Deploy the matching function changes alongside this website. The Firebase ID token identifies the buyer. A server-created Dodo checkout session carries that UID. The server checks Dodo's recurring amount, currency and interval before creating a session, and the rupee price too when the page showed rupees. Subscription access comes from the signed webhook and is shared with the desktop app. Query strings and return URLs cannot grant access.

1. In Dodo, configure one USD 9 monthly recurring product and one USD 99 yearly recurring product (USD 67 until 8 January 2027, 12:00 UTC, then change it) in the intended mode. Check the renewal schedule and checkout display. The old annual test product was configured for USD 79. Use the correct product ID before testing. Existing founding members retain access.
2. Set `DODO_ENVIRONMENT` to `test_mode` or `live_mode` in the corresponding Firebase Functions environment. Set `DODO_PRODUCT_PRO_MONTHLY` and `DODO_PRODUCT_PRO_YEARLY`. Live mode has no test-product fallback. Keep test transactions in a test project when rehearsing the production cutover. Adjust the public Firebase client configuration and function endpoint when building for that test project.
3. Set the function’s existing Secret Manager entries `DODO_PAYMENTS_API_KEY` and `DODO_PAYMENTS_WEBHOOK_KEY` using credentials for that same mode. Configure Dodo's subscription lifecycle and payment succeeded/failed webhooks at `https://us-central1-akyuflow-3dc04.cloudfunctions.net/api/billing/webhook/` for the production project. Existing assistant secrets are also needed by the shared function. Deploy from the desktop repo with `firebase deploy --only functions:api`.
4. Set `AKYU_WEBSITE_URL` on the function to the canonical site URL, including any hosting subpath. The default is `https://akyu.life`. Successful and cancelled checkouts return to paths on that URL.
5. The Microsoft Store listing is built in (`src/launch/config.ts`). `VITE_WINDOWS_DOWNLOAD_URL` in the Actions variables (or `.env.local`) can point somewhere else; anything that is not an https address is ignored. Production builds only accept live checkout sessions.
6. In Dodo, retire the original deposit and lifetime links before opening sales. The website no longer distributes them. Archiving the provider products is a separate merchant action.
7. In Dodo's dashboard, turn on Prevent Trial Misuse for the subscription products. The trial length is set by the function on each checkout session (never on the product), so the products themselves stay at no trial.
8. Rehearse sign-in, both plans with and without the trial, cancelling during the trial, a delayed webhook, cancellation, account switching, and installing Windows using the same account. Check the account portal, support form and delivery link. Publish through the existing GitHub Pages workflow once the release is ready.

### Prices in India

India pays INR 199 a month or INR 1,499 a year, before tax. The page shows rupees when the computer's time zone is India's (`src/lib/currency.ts`), and the switch under the plans changes it. Dodo charges by the billing country, so its checkout has the final say. The amounts are kept in three places that must agree: `src/launch/config.ts` here, `PRICES_INR` in the app repository's `functions/akyu_ai/config.py`, and Dodo.

Both live Dodo products have had the India prices since 30 December 2026 (localized prices by country; the USD prices are unchanged). Dodo adds 18% GST on top: INR 234.82 a month, INR 1,768.82 a year. UPI and cards are both offered with the free trial.

The billing function that goes with them was deployed the same day: it waits three days for a rupee renewal, because Indian banks take 48 to 51 hours, and sets the limit that Indian banks show at INR 2,000 instead of Dodo's INR 15,000 (`MANDATE_LIMIT_INR`). Still to release: the admin panel, which counts rupees apart from dollars, and the Windows app.

The website bundle contains only public Firebase identifiers and the download URL. Keep Dodo secrets, service account keys and the desktop OAuth client secret out of this repository.
