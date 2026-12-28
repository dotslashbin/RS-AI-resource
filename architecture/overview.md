# Platform Overview

## What This Is

"Ezzy" is a multi-portal platform — a general booking marketplace. It connects three distinct user groups — vendor operators, bookers, and the Ezzy internal team — through three independent web portals that share a single Supabase backend.

Since July 2026 there is a fourth kind of thing in the workspace: **native mobile clients** (Expo/React Native). These are *not* portals. They are additional clients onto the same backend and the same RLS boundaries — `ezzy-vendor-mobile` is a companion to the vendor portal, not a replacement for it. See "The Mobile Clients" below and `portals.md`.

The platform's core purpose is to let vendors sell bookable offerings (facility rentals, coaching sessions, classes, appointments — any vertical) and let bookers discover and reserve them online. Vendors manage their offerings, schedules, and staff through their own portal; and the Ezzy team controls platform access and vendor approval through an internal admin portal.

> **Note on the brand name.** The real brand is **Ezzy**. All three Next apps — `booker`, `command`, `vendor` — render it live via `NEXT_PUBLIC_APP_NAME`/`NEXT_PUBLIC_APP_DOMAIN` env vars, re-exported as `APP_NAME`/`APP_DOMAIN` from each app's `lib/constants.ts`. The earlier "Bookdeck" placeholder is fully removed from **application source** in all three apps. It is **not** gone from the database seed: `backbone/supabase/seed.sql` still contains 16 distinct `@bookdeck.com` dev-login addresses across 36 textual occurrences — each account appears twice, once in the header comment table and once in the `insert into auth.users` block (plus two scratch files under `backbone/supabase/snippets/`), tracked as D3 in `.plans/2026-07-14-app-name-env-var.md` and still outstanding. Those are mock credentials for local dev, not a user-facing brand surface. **`NEXT_PUBLIC_APP_NAME` holds the complete per-app product name** ("Ezzy Command", "Ezzy Vendor", "Ezzy booker") — code renders `APP_NAME` verbatim and must never append a portal word to it, which is what produced the "Ezzy Command Command" title fixed on 2026-07-29. Sub-title descriptors under the brand ("Command Portal", "Back Office", "Vendor Portal") are deliberate copy, not app names. The DB portal identifiers `booker` / `vendor` / `command` are separate from the brand and unaffected — the word "Command" in role labels, notification-audience labels, and auth errors refers to those identifiers.

---

## The Three Portals

### Ezzy Booker (`./booker`)
**Audience:** Vendor bookers  
**Purpose:** Book offerings, track booking history, upload required documents  
**Domain:** `booker` portal in Supabase

A customer-facing booking application. Bookers **discover** on a storefront Home (division tiles, popular this month, what is available today, book again) or in Explore — which shows the whole catalogue by default and narrows as they type or filter — open a vendor's offering, then run a guided **4-step** wizard: pick a schedule slot, upload requirement documents, review, and pay. The Pay step creates a PayMongo Checkout Session and redirects the booker to a hosted payment page (Card, GCash, GrabPay, Maya, BillEase, QRPh). Booking history, status and the acknowledgement actions live on an **Activity** tab; spend lives on **Payments**. *(Rewritten 2026-09-27 — it was a 6-step wizard starting with "which service?", a Dashboard and a Transactions page.)*

### Vendor Portal (`./vendor`)
**Audience:** Vendor administrators (vendor-admin role)  
**Purpose:** Manage the vendor's offerings, schedules, staff, and incoming bookings  
**Domain:** `vendor` portal in Supabase

An operations dashboard for vendors. Each vendor's admin can define what services they offer, set up recurring or one-time schedule slots, manage their staff, and review and action incoming bookings from bookers — approving or rejecting them, then driving them through fulfilment to the point where the payout is released.

### Ezzy Command (`./command`)
**Audience:** Ezzy internal operations team (admin / root roles)  
**Purpose:** Platform-wide user management, vendor approval, operational oversight  
**Domain:** `command` portal in Supabase

An internal ops portal. Command staff approve new vendors (verifying accreditation where applicable), grant or revoke portal access for users, and monitor platform-wide activity. It is the only portal with the authority to change user and vendor status — and, since 2026-08, the only one that can resolve a flagged booking, release a vendor payout, or override a booking's status (with a reason on record).

### The Affiliate portal (`./affiliate`, on production since 2026-12-09)
**Status (2026-12-10):** **live on production** at `affiliate.ezzy.ph` (its own Vercel project), and on staging at `staging-affiliate.ezzy.ph`. It's the app from `.plans/2026-11-27-affiliate-app.md`, plus sign-up (`.plans/2026-11-30-affiliate-signup-and-guides.md`) and payout self-entry with its own key (`.plans/2026-12-06-affiliate-payout-self-entry.md`, `.plans/2026-12-08-affiliate-payout-own-key.md`). **Its data layer** (`.plans/2026-11-14-affiliate-data-layer.md` and the migrations of the plans above) is on production: the data layer and sign-up migrations since 2026-12-01, payout self-entry since 2026-12-09, Maya since 2026-12-14 (the user's `db push` each time). **Command's side** (plan 2, `.plans/2026-11-23-affiliate-command.md`) went to production on 2026-12-10 (`b5ad78a`, release 0.36.1). Production checks for all of these plans are still to run.

Two ways in: Command creates affiliates (Users page, with a referral code) and mails a set-password link to `PORTAL_URL_AFFILIATE`, or people sign up themselves on the sign-in page (since `.plans/2026-11-30-affiliate-signup-and-guides.md`). The gate requires an active profile, the `affiliate` portal **and** an `affiliates` row, with no role check (an affiliate is a capability, not a role; see `auth-and-roles.md`). Locally the app runs on port 3003. Hosts: `affiliate.ezzy.ph` (production) and `staging-affiliate.ezzy.ph` (staging), both in the domain tables below. Setup: `.plans/2026-11-02-affiliate-app-setup.md`.

---

### The read-only API (`./api`; live on staging 2026-12-22 and production 2026-12-27)
**Status (2026-12-27):** live on staging and production (`.plans/2026-12-11-public-api-app.md`, closed). No outside caller holds a production key yet: the website's key waits for its developer. A JSON API for other **servers** — the Ezzy WordPress site first — to read active vendors and offerings: four `GET` endpoints under `/v1`, no pages, no browser callers. Not a portal: nobody signs in to it, and it has no `portals` row.

Every call needs an `X-API-Key`, made and revoked by a Command admin or root in Command (Settings → API Keys; D23, 2026-12-28). `proxy.ts` checks the key **before** Vercel's CDN cache, so cached answers are protected too. The app holds the public key plus a database secret (`API_DB_SECRET`, matching the Vault secret `public_api_secret`), never the service-role key. Locally it runs on port 3004. Hosts: `ezzyapi.ezzy.ph` (production) and `staging-ezzyapi.ezzy.ph` (staging). Callers' guide: `api/docs/php-guide.md`. See `auth-and-roles.md` → "API keys for outside servers".

---

## The Mobile Clients

Two Expo/React Native apps sit alongside the portals. They share the Supabase project, the schema, and every RLS policy — **a mobile app is a new client, never a new backend.**

### Ezzy Vendor Mobile (`./ezzy-vendor-mobile`)
**Audience:** the same vendor administrators who use the vendor portal
**Purpose:** approve bookings and check the day's position from a phone
**Portal identity:** `vendor` (the same `user_portals` row — there is no separate mobile grant)

A deliberately narrow companion, not a port. It covers the jobs that are urgent and time-sensitive — approving or rejecting an incoming booking, seeing today's numbers, reading notifications — and leaves offerings, schedules, staff and printing on the web, where they belong. A vendor who only ever used the phone would still need the portal.

### Ezzy Booker Mobile (`./ezzy-booker-mobile`)
A mock-data prototype is in progress (`.plans/2026-09-21-booker-mobile-app.md`): no auth or real Supabase calls yet. It follows the web booker redesign (`.plans/2026-09-18-booker-home-search-redesign.md`) for look and behaviour, and uses the vendor app as the reference implementation (`StyleSheet` + `Name.styles.ts`). The earlier buildout plan was deleted 2026-09-21; its still-relevant notes live in the prototype plan.

### Why the mobile apps are separate repos too

The same reasoning as the portals, plus one more: an Expo app's toolchain (Metro, EAS, native build config) has nothing in common with Next.js, and mixing them creates dependency conflicts with no upside. Types and service logic are **copied and adapted** across the boundary, exactly as they are between the three portals — never imported.

---

## Why the Portals Are Separate Apps

The three portals are independent Next.js applications — not a monorepo, not micro-frontends, not a single app with route-based access control. This was a deliberate early decision:

- **Security isolation.** Each app can only access the data its users are authorised to see, enforced at the DB layer via RLS. There is no shared session or cookie between portals.
- **Deployment independence.** Each portal can be deployed, updated, or taken down without affecting the others. This is particularly important for Command, which is an internal tool that may have different release cadence.
- **UI divergence.** The three audiences have very different workflows. A booker portal optimised for mobile-first booking and an admin portal optimised for dense data tables should not share a component tree.
- **Simplicity now.** The tradeoff is duplicated utility code. This is acceptable at the current scale. A shared package or monorepo can be introduced later if the duplication cost becomes significant.

---

## Shared Backend

All three portals **and the mobile clients** connect to the same Supabase project *within a given environment*. There is no inter-app API — all communication goes through Supabase (PostgreSQL + RLS). Key shared resources:

- **Database:** All tables, RLS policies, and helper functions are defined in `./backbone/supabase/migrations/`
- **Auth:** Supabase Auth is the only authentication mechanism across all portals. Each user has one auth identity; access to a specific portal is determined by their `user_portals` rows, not by which app they open
- **Storage:** Supabase Storage — the private `vendor-kyc` bucket is live (vendor KYC/verification documents, see `vendor-kyc.md`); booking documents go to the private `booking-documents` bucket with a `booking_documents` row each (since 2026-10-03, see `portals.md`)

---

## Environments — which app talks to which database

**Two Supabase projects exist as of 2026-08-10.** Until that date there was only one, and every doc that says "the shared Supabase project" was written under that assumption. Verified live on 2026-08-10 by reading each deployed bundle for its `NEXT_PUBLIC_SUPABASE_URL`.

| Domain | Supabase project | Notes |
|---|---|---|
| `command.ezzy.ph` | **production** `pdkejyjidrfxksaczvfy` | live |
| `vendor.ezzy.ph` | **production** `pdkejyjidrfxksaczvfy` | live |
| `booker.ezzy.ph` | **production** `pdkejyjidrfxksaczvfy` | ✅ repointed 2026-09-07, measured via CSP. **Launched to customers 2026-10-29** (`.plans/2026-10-27-booker-v1-pre-release.md`). It was deployed earlier because vendor's kiosk cannot settle payments without a booker on the production database. `PORTAL_URL_BOOKER` was set in production Command *after* this host was confirmed on production, in the required order (a production-minted recovery token cannot validate against a staging booker). See `auth-and-roles.md` → "How a Command-created user gets a password" |
| `affiliate.ezzy.ph` | **production** `pdkejyjidrfxksaczvfy` | live since 2026-12-09 |
| `staging-command.ezzy.ph` | staging `fbxbwnfeimzhgxpshdpa` | |
| `staging-vendor.ezzy.ph` | staging `fbxbwnfeimzhgxpshdpa` | |
| `staging-booker.ezzy.ph` | staging `fbxbwnfeimzhgxpshdpa` | |
| `staging-affiliate.ezzy.ph` | staging `fbxbwnfeimzhgxpshdpa` | |
| `ezzyapi.ezzy.ph` | **production** `pdkejyjidrfxksaczvfy` | the read-only API, live since 2026-12-27 |
| `staging-ezzyapi.ezzy.ph` | staging `fbxbwnfeimzhgxpshdpa` | the read-only API, since 2026-12-22 |
| local dev | local stack on `127.0.0.1:54321` | `supabase start` in `backbone/` |

**Ten hosted domains, five apps × two environments** (affiliate added 2026-12-09, the API 2026-12-27). Every `staging-` prefixed host is
backed by the **staging** project and every unprefixed one by **production**. That rule now
holds without exception — `booker.ezzy.ph` was the last host out of line, and was repointed
on 2026-09-07.

| App | Production | Staging |
|---|---|---|
| command | `command.ezzy.ph` | `staging-command.ezzy.ph` |
| vendor | `vendor.ezzy.ph` | `staging-vendor.ezzy.ph` |
| booker | `booker.ezzy.ph` | `staging-booker.ezzy.ph` |
| affiliate | `affiliate.ezzy.ph` | `staging-affiliate.ezzy.ph` |
| api | `ezzyapi.ezzy.ph` | `staging-ezzyapi.ezzy.ph` |

The API serves no web page, so the CSP check below doesn't apply to it. Its database is shown by `/v1/stats` answering with that environment's key: a staging key works only on staging.

⚠️ **Verify, do not assume, which project a host serves.** The CSP header names it, because
`connect-src` is derived from `NEXT_PUBLIC_SUPABASE_URL` at build:

```bash
curl -sI https://<host>/ | grep -io "connect-src[^;]*"
```

That check is how the `booker.ezzy.ph` mismatch was originally caught (2026-09-05) and how
its repointing was confirmed (2026-09-07) — faster and more reliable than reading
configuration, and the only *external* evidence of which database a host serves. A host can
be freshly deployed and answering every request correctly while wired to the wrong project;
"deployed" and "connected to the right database" are separate claims needing separate proof.

**Measured on all six hosts, 2026-09-07** — every one matches the rule above:

| Host | `connect-src` names | |
|---|---|---|
| `command.ezzy.ph` | `pdkejyjidrfxksaczvfy` | ✅ production |
| `vendor.ezzy.ph` | `pdkejyjidrfxksaczvfy` | ✅ production |
| `booker.ezzy.ph` | `pdkejyjidrfxksaczvfy` | ✅ production |
| `staging-command.ezzy.ph` | `fbxbwnfeimzhgxpshdpa` | ✅ staging |
| `staging-vendor.ezzy.ph` | `fbxbwnfeimzhgxpshdpa` | ✅ staging |
| `staging-booker.ezzy.ph` | `fbxbwnfeimzhgxpshdpa` | ✅ staging |
| `affiliate.ezzy.ph` | `pdkejyjidrfxksaczvfy` | ✅ production — measured 2026-12-09 from the served JavaScript, not CSP |
| `staging-affiliate.ezzy.ph` | `fbxbwnfeimzhgxpshdpa` | ✅ staging — measured 2026-12-10, same way |

Both booker hosts also return `robots.txt` → `Disallow: /`, and neither leaks
`localhost:3000` into its HTML.

### PayMongo webhooks — one per environment

`is_paid` is written **only** by `booker/app/api/payment/webhook`. There is deliberately no
vendor webhook: a kiosk Checkout Session carries `metadata.booking_id`, and booker's handler
keys purely on that with no app-scoping, so one endpoint settles **both** booking origins
(see `booking-flow.md`).

| PayMongo mode | Registered endpoint | Settles payments from |
|---|---|---|
| **test** | `https://staging-booker.ezzy.ph/api/payment/webhook` | staging — `sk_test_` |
| **live** | `https://booker.ezzy.ph/api/payment/webhook` | production — `sk_live_` |

The two never collide: a test-mode webhook receives events only from `sk_test_` payments and
a live-mode one only from `sk_live_`. That is **not** the "two endpoints racing one
transition" case the single-webhook design rejects — that would be two webhooks in the *same*
mode on the *same* account.

⚠️ **Three failure modes here are invisible — no delivery, no log, and the payment still
succeeds.** All three were hit during the 2026-09 kiosk rollout:
1. **Wrong mode** — a live-mode webhook never fires for `sk_test_` payments.
2. **Different PayMongo accounts** — PayMongo scopes webhooks to the *account*, so `vendor`
   and `booker` must hold the same account's `PAYMONGO_SECRET_KEY` per environment. Compare
   the **values**, not just the `sk_test_`/`sk_live_` prefix.
3. **A stale registration** — a webhook left pointing at a staging host becomes a live
   endpoint the day live keys are set, and would try to settle production bookings against
   the staging database.

`PAYMONGO_WEBHOOK_SECRET` belongs to **booker only**, never vendor, and is **different per
mode**. Full variable-by-variable guidance, with value sources, is in
`production-env-checklist.md`.

> **Auth SMTP is configured per project, by hand, in the dashboard** — it is in no
> migration and no repo file. Production has Resend (`no-reply@ezzy.ph`); **staging was
> found without it on 2026-08-18**, which makes every password-reset and Command-created
> set-password email fail there with *"Error sending recovery email"* while production
> works. See `auth-and-roles.md` → Password recovery.

Setting up production is documented in `supabase-production-setup.md`.

### Three traps this arrangement sets

**`NEXT_PUBLIC_*` is baked in at build time.** Changing the variables in Vercel does nothing until you **redeploy with the build cache disabled** — Turbopack will otherwise reuse chunks with the old URL compiled in. Both crossed-over deployments found on 2026-08-10 (`staging-command` writing to *production*, `booker` reading *staging*) survived an env-var edit for exactly this reason.

**Vercel scopes variables per environment.** A value set on Preview leaves Production untouched, and the settings page looks correct either way. Confirm which environment a domain actually builds from before editing.

**Verify from outside, not from the dashboard.** The only trustworthy check is what the served bundle contains:

```bash
H=https://command.ezzy.ph; curl -s $H \
  | grep -oE '/_next/static/chunks/[^"]+\.js' | sort -u | sed "s|^|$H|" \
  | xargs -n1 curl -s | grep -ohE 'https://[a-z]{20}\.supabase\.co' | sort -u
```

Name the host once as `$H`. Any version of this that repeats the hostname eventually has one copy go stale and silently reports on the wrong app.

### Which branch goes live where — and how to tell it actually did (2026-09-19)

Learned the expensive way while releasing affiliate referrals
(`.plans/2026-09-17-affiliate-referral-codes-interim.md` K11, K12, K17, K18).

**Vendor's Vercel project** (read from its Environments settings on 2026-09-19):

| Environment | Tracks branch | Domain |
|---|---|---|
| Production | `production` | `vendor.ezzy.ph` |
| staging *(custom)* | `release/*` | `staging-vendor.ezzy.ph` |
| Preview | every other branch | `*.vercel.app` only |

Command's project was **not** checked — confirm its mapping before assuming it matches.

**Promoting is not the same as releasing.** *Promote* on a staging deployment rebuilds it with
Production variables and makes it live — but the `production` **branch** does not move. The
next push to `production` rebuilds from that branch and silently replaces what you promoted. After
any promote, bring the branch up to what is live.

**After an Instant Rollback, production deploys come out "Staged".** Vercel stops attaching the
production domain to new production deployments: the deployment page reads *Production · Staged*
and lists only `*.vercel.app` domains, and the site keeps serving the rolled-back build. Only
**Promote** puts one live again — **Redeploy** just adds another staged build.

**Deployments can take minutes to appear and to go live.** Do not read "it's deployed" off the
dashboard. Read the deployment the domain is actually serving — Vercel stamps its id on every
static asset URL:

```bash
H=https://vendor.ezzy.ph; curl -s $H | grep -oE 'dpl=dpl_[A-Za-z0-9]+' | head -1
```

Compare that id with the deployment you expect in the dashboard. Same `$H` rule as above.

### The CLI link is a loaded gun

`backbone/supabase/.temp/project-ref` decides which project every `supabase` command hits. **Check it before every command that writes.**

```bash
cat backbone/supabase/.temp/project-ref
```

⚠️ **Never run `supabase config push`.** It writes the *local* `config.toml` to the linked project, and that file declares `site_url = "http://localhost:3000"` with localhost-only redirects — pushing it would overwrite production's auth URL configuration with development values. `config.toml` governs the local stack only; localhost is correct there and must stay.

---

## Regional / Domain Context

The platform launches in the Philippine market but is vertical-agnostic. Notes:

- **Accreditation:** optional. Vendors may record an accreditation/license number (`accreditation_no`, nullable) if their vertical has one; many (e.g. facility rentals) won't. Command approves vendors after review.
- **Offering codes & categories:** each offering has a short vendor-defined `code` (badge, ≤6 chars) and a free-text `category` (e.g. "Rental", "Coaching", "Class"). There is no fixed category set — categories are whatever vendors type, surfaced dynamically in filters.
- **Offering duration & booking units (2026-08):** every offering carries a duration as a normalised minute count plus the unit the vendor chose. That unit also decides *how* the offering is booked — minutes/hours mean the booker picks a time of day, days/weeks/months mean whole dates. Bookable slots are **derived** by dividing a schedule's availability window by the offering's duration, never stored. See `schema.md`.
- **Currency:** Philippine Peso (₱). All prices are stored as `numeric(10,2)`.
- **Phone format:** `+63 9XX XXX XXXX`
- **Locale:** `en-PH` is used for date formatting.

---

## Core Constraints (Non-Negotiable)

These are architectural invariants that must not be violated regardless of how features evolve:

| Constraint | Reason |
|-----------|--------|
| RLS enabled on every table, no exceptions | All data isolation is enforced at the DB layer — app-layer filtering is not sufficient |
| No custom authentication — Supabase Auth only | Rolling custom auth introduces security surface area and maintenance burden. One approved exception (2026-12-20): the API keys that let outside servers read `api/`. People still sign in only through Supabase Auth |
| No `SUPABASE_SERVICE_ROLE_KEY` in client-side code or `NEXT_PUBLIC_` vars | Service role bypasses all RLS — exposing it to the client breaks the entire security model |
| Schema changes via migration files only | Mutations to a shared DB without a migration leave other portals in an unknown state |
| Update the hand-written TypeScript interfaces after a schema change | This repo does **not** use `supabase gen types` — types are hand-authored per service (e.g. `NotificationTypeSetting`). Stale interfaces cause silent runtime errors TypeScript can't catch |
| No shared code between apps — including the mobile ones | Until a monorepo decision is made, copy intentionally rather than import across app boundaries |
| `SUPABASE_SERVICE_ROLE_KEY` never reaches a mobile binary under any prefix | Anything under `EXPO_PUBLIC_` is readable by anyone who unpacks the app. Service-role work stays behind a web app's Route Handler, called over HTTPS |

---

## Tech Stack Summary

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | Next.js 16 (App Router) | All three portals |
| Language | TypeScript 5.7 (strict) | All three portals |
| Styling | Tailwind CSS 3.4 + shadcn/ui (base-nova) | All three portals |
| Typography | **Diverges by portal since 2026-09-29.** **booker:** Poppins, one self-hosted family for body *and* headings, declared with `next/font` and made the base through `theme.extend.fontFamily.sans` (weights 400–800 preloaded; 400 italic declared separately, not preloaded). **vendor** and **command:** unchanged — no webfont, still the system stack Tailwind's preflight supplies | Deliberate: booker went first as the trial. `vendor`, `command` and the two Expo apps are intended to follow, each under its own plan — `ezzy-vendor-mobile` already has one in progress. ⚠️ Anyone repeating this elsewhere should read `.plans/2026-09-29-booker-poppins-base-font.md` first: the family belongs in `tailwind.config.ts` and not in a CSS rule, `next dev` must be restarted after that file changes or it fails **silently**, and `style: ["italic"]` on the main weight array preloads an italic at every weight |
| Theming | next-themes (light/dark via `class`) | All three portals |
| Icons | lucide-react | All three portals |
| Notifications | sonner | All three portals |
| Maps | **MapLibre GL JS 6.14 on OpenFreeMap vector tiles** — booker only, since 2026-10-16. ⚠️ Leaflet was removed 2026-09-22 and briefly reinstalled 2026-10-15; it **cannot draw vector tiles** and was uninstalled again a day later — do not reintroduce it | Loads only when a booker opens the map (0 bytes of initial JS). ⚠️ **A marker is a CITY with a vendor count, never a vendor pin.** ⚠️ `vendors` still has no coordinates, so there is no per-vendor distance — but **proximity DOES exist**: a five-tier PSGC *membership* ranking (barangay → city → province → region → elsewhere), ordered internally by administrative **centroid** distance that is **never rendered**. See `portals.md` → "How far 'near' is allowed to go" |
| Database | Supabase (PostgreSQL) | Shared |
| Auth | Supabase Auth | Shared |
| Storage | Supabase Storage | Shared. Live for vendor KYC (private `vendor-kyc` bucket); and booking documents (private `booking-documents` bucket) |
| Realtime | Supabase Realtime | In-app notification delivery (all three portals) + live booking updates (booker: own booking status changes; vendor: incoming bookings + status/payment changes). `bookings` and `notifications` are the two tables published for Realtime |
| Email | Resend (integrated) | Two independent paths: (1) app notification emails — one row in `notifications` sends one email via a single `send-notification-email` Edge Function that calls the Resend **API**; (2) auth emails (password recovery) via Resend **SMTP** for Supabase Auth. Local dev uses Supabase's built-in mailer (Mailpit). |
| Hosting | Vercel | All three portals |
| PWA | Web App Manifest + hand-rolled service worker (offline-fallback page on failed navigations; cache-first for fingerprinted `/_next/static/` build output **only** — never `/api` GETs, RSC payloads or cross-origin data) + a dismissible "Install App" banner (real one-tap install on Android/Chromium via `beforeinstallprompt`; instructions-only on iOS Safari, since no equivalent API exists there) | **Booker and vendor** (2026-07), **Command** (2026-08-18). ⚠️ The "static only" rule was not actually enforced in the original worker: vendor was narrowed on 2026-09-14 and Command on 2026-09-19 (it had been caching decrypted payout details — `portals.md`, Command → Installable PWA). **Booker's worker still has the unrestricted version**; it is latent only because booker has no GET API routes. See `.plans/2026-07-18-booker-vendor-pwa-readiness.md` |

### Mobile stack (the Expo apps only)

None of the web stack above applies to the mobile clients. There is no Next.js, no `@supabase/ssr`, no Tailwind, no shadcn/ui, no next-themes.

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | Expo SDK 57 + React Native 0.86 | React 19.2.3 |
| Routing | `expo-router` (file-based, under `src/app/`) | On `standard-navigation`. `@react-navigation/*` is **forbidden** — removed from the SDK at 56 |
| Language | TypeScript (strict), `@/*` → that app's `./src/*` | Each app has its own `tsconfig.json` and `node_modules` |
| Styling | `StyleSheet.create` via a co-located `Name.styles.ts` | **No NativeWind.** Tokens are hand-ported from the web app's `--sp-*` CSS variables into `theme/tokens.ts` |
| Theming | Custom `AppThemeProvider` — OS scheme + a persisted override | next-themes has no RN equivalent |
| Server state | TanStack Query + `AppState` focus manager | Bounded AsyncStorage cache persistence for a useful cold offline open |
| Session storage | `expo-secure-store` behind a **chunking adapter** | The OS keystore caps values near 2 KB on iOS; a Supabase session exceeds it |
| Icons | `lucide-react-native` | Same icon set as the web, different package |
| Lists | `@shopify/flash-list` | |
| Auth flow | `flowType: "pkce"` | A mobile client cannot hold a secret. ⚠️ This is **not** a divergence from the web portals: they pass `flowType: "implicit"` but `@supabase/ssr` overrides it to `pkce`, so every long-lived client is PKCE. The one exception is the reset-request client (`recoveryRequestClient.ts`, implicit) in each web portal, so reset links open in any browser. See `auth-and-roles.md` → "Two link shapes". |
| Push | `expo-notifications` + Expo Push API | Needs a **development or production build and a physical device** — removed from Expo Go at SDK 53. See `schema.md`'s `device_push_tokens` |
| Build / distribution | EAS Build | See `ezzy-vendor-mobile/EAS-SETUP.md` |
| Tests | `node --test` with `--experimental-strip-types` | No test framework dependency. Pure logic is extracted into importable modules so tests never load the RN runtime |

---

## Current State (August 2026)

| Portal | Status |
|--------|--------|
| Ezzy Booker (booker) | **Redesigned 2026-09-27** (`.plans/2026-09-18-booker-home-search-redesign.md`): four tabs — Home · Explore · Activity · Payments. Core booking wizard fully functional and Supabase-wired, now **4 steps** and entered from an offering page. PayMongo Checkout Sessions integrated — booking creates a payment session and redirects the booker to PayMongo's hosted page; webhook sets `is_paid` on return. **Activity** shows booking history fetched from DB with **status updating live** (Realtime, no refresh) when a vendor confirms/rejects/cancels, plus a derived stat strip. In-app notifications live (bell icon, panel, Realtime delivery, arrival toast). **Payments** (was Transactions) is wired to real bookings with period presets, filters, CSV export, print view and pagination; its totals count money actually received, over the filtered set. Home's "Popular this month" shelf is designed but **not built** — it needs an approved `SECURITY DEFINER` count function (D26-gate). **Booker-side fulfilment shipped 2026-08** — "Yes, all done" / "I've returned it" and flagging, via the `acknowledge_booking()` and `raise_booking_dispute()` RPCs, which are the booker's only write paths to a booking's status. Installable as a PWA (manifest, icons, offline fallback, install banner); the standalone-mode PayMongo checkout round-trip is not yet live-tested on real devices (see `.plans/2026-07-18-booker-vendor-pwa-readiness.md`). |
| Ezzy Vendor (vendor) | Offerings, schedules, staff, profile, and bookings management (approve/reject) are Supabase-wired, with **incoming bookings and status/payment changes appearing live** (Realtime, no refresh). In-app notifications live (arrival toast). Vendor sign-up creates the account and a pending vendor first (since 2026-09-30); the vendor then completes a required **KYC stage** (applicant type → documents → ID + selfie capture) with a private Storage bucket and Command review, and cannot be activated until that is approved (see `vendor-kyc.md`). Installable as a PWA (manifest, icons, offline fallback, install banner). **Full vendor-side booking fulfilment shipped 2026-08** — approve/reject plus hand over / mark as done / got it back / undo / flag across all nine statuses, with the bookings list grouped into six lifecycle filters and the payout gated on mutual completion. A Transactions page reads the real payout ledger. **Kiosk Mode shipped 2026-08-29** — a customer-facing self-service booking surface at `/kiosk` with offering photos, documents and signatures; since 2026-09-12 uploaded documents can be opened at the kiosk and the idle reset pauses while one is being read (`booking-flow.md` → Kiosk Mode). **Bookings (2026-09-12):** search (including by booking-reference prefix), a short-code filter, latest-first default, and a booking details modal showing contact, reference, payment/payout and kiosk agreements with the same actions as the list. Packages are still mock; the calendar reads real bookings and schedules (*this row said "calendar still mock" until 2026-09-12 — `portals.md`'s status table already recorded it as Supabase-wired*). There is **no** Wallet page (an earlier revision of this document claimed one — see `portals.md`). |
| Ezzy Vendor Mobile (ezzy-vendor-mobile) | **Ph0–Ph6 code complete** (2026-07-28): sign-in, password recovery via deep link, session persistence in the OS keystore, vendor access gate + multi-vendor picker, blocked states, tab shell with theme override, dashboard stats, bookings list + approve/reject with a deferred-commit undo, transactions summary + search, in-app notifications with Realtime and an unread badge. **Full vendor-side booking fulfilment shipped 2026-08-02** — hand over / mark as done / got it back / undo / flag, all nine statuses, six lifecycle filters, an auto-confirm countdown, and a payable rule driven by `booking_transactions.payout_status` rather than booking status (`.plans/2026-08-02-vendor-mobile-fulfilment-sync.md`). **First successful run on a real Android device 2026-07-28** via an EAS preview build against hosted Supabase. Push (Ph7) is client- and schema-complete but has no FCM credentials, so it is untested. Store submission (Ph8) still needs listing assets, a privacy policy and a Play account decision — **brand assets no longer block** (2026-07-30). **Nothing has ever run on iOS.** See `.plans/2026-07-27-ezzy-vendor-mobile-companion.md` |
| Ezzy Booker Mobile (ezzy-booker-mobile) | **Built on mock data** (2026-09-22, `.plans/2026-09-21-booker-mobile-app.md`): Home, Explore, Bookings, offering, vendor, booking, notifications and account screens. Not connected to Supabase; real data needs its own plan |
| Ezzy Command (command) | Users and vendors fully Supabase-wired (create/edit/delete), with a **manual refresh button** on each table to pull in changes made elsewhere (e.g. a new registration) without a page reload. In-app notifications live (arrival toast) with platform-wide Notification Type Settings admin page. **Fulfilment oversight shipped 2026-08** — a Flag Queue that resolves booking disputes, a Payouts page that releases vendor payouts in bulk, and an Overview card surfacing stale `in_progress` bookings (the one status with no auto-complete timer). The separate platform-wide Transactions page and most KPI widgets are still seeded. |

Platform-wide since June 2026: every in-app notification also sends one email via Resend (centralized in the `send-notification-email` Edge Function — no Resend code in any app), gated by a per-portal email kill-switch in `notification_email_settings`. Password recovery is implemented end-to-end in all three portals (reset request + set-new-password), with auth emails delivered via Resend SMTP when hosted and Mailpit locally.

---

## What This Platform Is Not (Scope Limits)

To avoid scope creep, the following are explicitly out of scope for the current phase:

- **External accreditation/registry integration.** There is no API link to any external licensing/registry system. Accreditation verification, where relevant, is manual (Command admin reviews the `accreditation_no`).
- **Real-time communication.** There is no chat or messaging system, and no SMS. In-app notifications (bell icon, persistent DB-backed alerts via Supabase Realtime) are implemented as a distinct, narrower feature — not a messaging system. Every in-app notification also sends one email (via Resend, through the `send-notification-email` Edge Function), and password recovery uses Resend SMTP — but these are notification/auth emails, not a chat channel. **Mobile push is no longer out of scope** as of 2026-07: `device_push_tokens`, `notification_push_settings` and a `send-push-notification` Edge Function exist, dispatched from the same `notifications` insert that sends the email. It is *infrastructure-complete but unproven* — no FCM/APNs credentials are configured and no push has been delivered end to end. Push reaches the mobile clients only; the web portals have no push. SMS remains out of scope entirely.
- **Multi-tenancy beyond vendors.** There is no concept of regions or franchises beyond the individual vendor record. As of 2026-07, vendors *are* grouped by **division** — a fixed, Command-managed taxonomy of Ezzy business verticals (EzzyDrive, EzzyCare, EzzyWell, etc.) that every vendor is associated with exactly one of, picked at self-registration or set by Command. See `schema.md`'s `divisions` table. This is a flat one-to-many grouping (no hierarchy, no per-branch sub-grouping) — not a broader multi-tenancy model.
- **A native app replacing the portals.** The mobile track is a *companion* track, not a migration. `ezzy-vendor-mobile` covers the urgent, time-sensitive vendor jobs (approve a booking, check today's numbers, read notifications) and deliberately omits offerings, schedules, staff management and printing — those stay on the web. No portal is being retired, and feature parity is an explicit non-goal. `ezzy-booker-mobile` runs on mock data only.
- **Shipping to the stores.** Neither mobile app has been submitted to the App Store or Google Play. Distribution today is EAS internal builds only. iOS has never been built or run — it needs an Apple Developer Program membership the project does not hold. See `ezzy-vendor-mobile/STORE-SUBMISSION.md`.
