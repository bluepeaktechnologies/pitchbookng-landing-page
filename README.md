# PitchBookng landing page

Marketing site for [pitchbookng.com](https://pitchbookng.com) — book football pitches in Abuja and Nigeria.

Stack: Vite, React 19, TypeScript, Tailwind, Vercel. Pages are prerendered at build time so Google can index real HTML.

## Edit site content

Almost every public string, link, email, phone number and SEO title lives in one file:

[`src/content/site.json`](src/content/site.json)

Update that JSON, then rebuild. Header, footer, How it works, FAQ, About, Owners, the Abuja page, store buttons and structured data all read from it.

- **Emails:** `info@pitchbookng.com` (general) and `support@pitchbookng.com` (bookings / refunds)
- **WhatsApp / phone:** `+2347037656451`
- **Google Play:** set `stores.android.url` when the listing is live. While it is `null`, the button shows “Coming soon”.
- **Web apps:** `webApps.client` and `webApps.org` are the Expo hosting URLs behind `/app` and the **Book a session** / **Register your Pitch** buttons. Update both `site.json` and the matching `vercel.json` redirects if the Expo host changes.
- **Google Business Profile:** set `social.googleBusiness` to the Maps URL when the listing is live. Empty string is omitted from JSON-LD `sameAs`.

## Local development

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
```

`npm run build` typechecks, builds the client, builds an SSR bundle, prerenders every route into `dist/**/index.html`, and writes `dist/sitemap.xml`.

## Environment variables

Set these in Vercel (Production) and optionally in a local `.env`:

| Variable | Purpose |
|---|---|
| `VITE_GA_MEASUREMENT_ID` | Google Analytics 4 measurement ID (`G-XXXXXXXX`). Analytics is skipped when unset. |
| `VITE_GOOGLE_SITE_VERIFICATION` | Optional Search Console HTML tag verification token |
| `SUPABASE_FUNCTIONS_URL` | `https://<project-ref>.supabase.co/functions/v1`, used at build time to fetch venues |
| `LANDING_API_KEY` | Shared secret for the `public-venues` edge function. Build-time only: **no `VITE_` prefix**, never shipped to the browser |

## Venue pages (`/venues`, `/venues/:slug`)

Public, prerendered marketing pages for every active venue that has verified pitches.

- `npm run build` first runs `scripts/fetch-venues.mjs`, which calls the Supabase
  `public-venues` edge function and writes `src/content/venues.generated.json`
  (gitignored). Every venue then becomes a static HTML page, plus sitemap entries
  and `SportsActivityLocation` JSON-LD.
- Locally, with no env vars, an empty list is written so the site still builds.
  Put the two variables in `.env.local` to build with real data.
- On Vercel (`VERCEL=1`) a failed or empty fetch **fails the build**, so a broken
  API can't deploy an empty `/venues` and de-index the venue pages.
- "Book a slot" links go to the client web app (`webApps.client`) at
  `/venue/<slug>`. iOS Safari's smart app banner opens the installed app instead.
- The build publishes `/venues-meta.json` (`generatedAt`). The Supabase
  `trigger-landing-rebuild` function compares that with the latest venue, pitch,
  hours or price change and calls the Vercel deploy hook when the site is behind,
  or when the data is over 24h old.

**One-time setup**

1. Pick a long random key (`openssl rand -hex 32`).
2. Supabase: `supabase secrets set LANDING_API_KEY=<key> LANDING_DEPLOY_HOOK_URL=<vercel deploy hook>`,
   then `supabase functions deploy public-venues trigger-landing-rebuild`.
3. Vercel: add `SUPABASE_FUNCTIONS_URL` and `LANDING_API_KEY` to the project env,
   and create a Deploy Hook (Settings → Git → Deploy Hooks).
4. Schedule `POST <functions-url>/trigger-landing-rebuild` every 15 minutes with
   the `x-cron-secret: $CRON_SECRET` header, the same way `run-background-jobs` is scheduled.

## UTM-tagged bio links

First-touch `utm_source`, `utm_medium` and `utm_campaign` are stored in `localStorage` and appended to the App Store link as Apple’s `ct` campaign token.

Paste these into each profile:

- Instagram: `https://pitchbookng.com/?utm_source=instagram&utm_medium=social&utm_campaign=bio`
- X: `https://pitchbookng.com/?utm_source=x&utm_medium=social&utm_campaign=bio`
- TikTok: `https://pitchbookng.com/?utm_source=tiktok&utm_medium=social&utm_campaign=bio`
- Facebook: `https://pitchbookng.com/?utm_source=facebook&utm_medium=social&utm_campaign=bio`
- WhatsApp: `https://pitchbookng.com/?utm_source=whatsapp&utm_medium=social&utm_campaign=bio`

## Off-site SEO (required for ranking)

Shipping this site is not enough. You still need to:

1. Verify `pitchbookng.com` in [Google Search Console](https://search.google.com/search-console) (DNS TXT is most reliable), submit `https://pitchbookng.com/sitemap.xml`, then Request indexing on the home page.
2. Create a Google Business Profile for PitchBookng in Abuja:
   - Website: `https://pitchbookng.com` (never the Expo URL)
   - Category: sports booking / software company
   - NAP: Jahi, Abuja, `+234 703 765 6451`, Mon–Sat 9:00am–6:00pm (must match `site.json`)
   - Photos: logo, product screens, real listed pitches (with permission)
   - Paste the Maps URL into `social.googleBusiness` in `site.json`
3. In Vercel domains, redirect `www.pitchbookng.com` → `https://pitchbookng.com` with a **308** (permanent), not 307.
4. Create a GA4 property and set `VITE_GA_MEASUREMENT_ID`.
5. Put the tagged website URL in every social bio. Set pitchbookng.com as the App Store marketing and support URL.
6. Ask partner venues to link to the site.
7. Set the Supabase secret `FLUTTERWAVE_REDIRECT_URL` to `{webApps.client}/flutterwave-redirect/payment-success` (do not commit it). After `app.pitchbookng.com` exists, switch the secret to that host.

**Expectations:** “pitchbook ng” should rank once Google indexes the domain. “Book football pitch Abuja” takes weeks to months plus the Business Profile and links. Generic “football” will not rank first.

## HubSpot config

`hubspot.config.yml` holds a personal access key and is gitignored. If it was ever committed or shared, rotate that key in HubSpot.
