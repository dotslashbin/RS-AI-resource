# Code Conventions

Patterns established across all three portals. New code should follow these without deviation unless there is a documented reason.

> **Scope of this document.** Everything below describes the **three Next.js portals** unless it says otherwise. The Expo mobile apps share the *principles* — service layer, hook-as-controller, no shared code, RLS-first — but almost none of the mechanics: no `@supabase/ssr`, no Route Handlers, no Tailwind, no CSS Modules, no server components. Their divergences are collected in **Mobile (Expo) Conventions** near the end of this file; read that section instead of adapting the web rules by eye.

---

## Project Structure

Each portal is a self-contained Next.js 16 App Router application. The root of each app looks like:

```
app/
  layout.tsx          Root layout — ThemeProvider, SessionProvider (if used)
  page.tsx            Single-page SPA shell (all routing is internal state)
  globals.css         shadcn CSS variables + Tailwind directives
components/
  layout/             AppShell, Sidebar, TopBar, TabBar
  <domain>/           Feature components grouped by domain
hooks/                Reusable hooks (e.g. useGeolocation)
lib/
  constants.ts        Seed data, style constants, static lookup arrays
  types.ts            All TypeScript types and interfaces for this app
  utils.ts            Pure utility functions (cn, fmt*, haversine)
  supabase/
    client.ts         Browser Supabase client (createBrowserClient)
    server.ts         Server Supabase client (createServerClient)
services/
  <domain>.service.ts One file per DB domain, async functions only
public/               Static assets
```

All three apps follow this same layout. There is no `src/` directory. (The Expo apps do have one — see Mobile Conventions.)

---

## No Shared Code Between Apps

The booker, vendor, and command portals do not share any code. They are independent applications — no shared npm package, no symlinks, no monorepo tooling.

When the same utility (e.g., `fmt24to12`, `cn`) is needed in two portals, it is copied intentionally. This is a deliberate tradeoff: coupling the apps through a shared package creates deployment dependencies and forces version coordination that is premature at this scale.

**When to revisit:** If the same bug appears in the same copied utility across multiple apps, or if a shared domain type (e.g., a `Booking` shape) needs to stay in sync, that is a signal to evaluate a shared package.

---

## Service Layer

Each DB domain has exactly one service file: `services/<domain>.service.ts`.

Rules:
- Service files contain only `async` functions (or pure synchronous helpers that operate on data already fetched)
- Functions return typed data or a safe fallback (empty array, `null`) — they do not throw
- Error handling pattern: `if (error || !data) return []` (or `return null`)
- No UI code, no React imports, no state mutations inside service files
- Services use the browser Supabase client (`@/lib/supabase/client`) — never the server client from a client component
- No raw SQL — all queries go through the Supabase JS client

**Example pattern:**

```ts
// services/offerings.service.ts
export async function getActiveOfferings(): Promise<DbOffering[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("offerings")
    .select("id, name, code, description, price, duration, requirements, category")
    .eq("is_active", true)
    .order("code")
  if (error || !data) return []
  return (data as unknown as DbRow[]).map(toOffering)
}
```

**Row mapping:** Define a private `interface DbRow` that matches the raw Supabase response shape. Map it to the clean app type via a private `function toX(row: DbRow): X`. Never pass raw DB row shapes to components.

---

## Hook-as-Controller Pattern

Complex components use a custom hook that owns all state, fetching, validation, and submission logic. The component itself is a thin render layer.

```
useBookingWizard.ts    ← owns: state, effects, canNext, confirmBooking, reset
BookingWizard.tsx      ← owns: JSX layout, wires props from hook to step components
Step3Schedule.tsx      ← owns: local UI details (calendar cells, click handling)
```

Rules for hooks:
- State lives in the hook, not in the component
- Fetch logic (useEffect + service call) lives in the hook
- Validation / derived state (`canNext`, `allDocsUploaded`) lives in the hook
- The hook returns only what the component needs — no raw `setX` unless the component genuinely needs direct state control
- Where possible, expose named handler functions (`handleSelectTime`, `handleUpload`) rather than raw setters

**When not to use a hook:** Simple stateless presentational components don't need a hook. A hook is warranted when: (a) there is async data fetching, (b) there are multiple interdependent state fields, or (c) the component's logic is complex enough that mixing it with JSX would make either hard to read.

### Setting state from an effect (`react-hooks/set-state-in-effect`)

Vendor's lint is clean since 0.60.2 (2026-11-16, `.plans/2026-09-25-vendor-eslint-cleanup.md`),
and this rule caused most of the 29 problems it cleared. The rule flags a **synchronous**
`setState` in an effect body; a `setState` inside an async callback (`.then`, a listener) is fine.
The plan used four patterns, in this order of preference:

| Pattern | Use when | Example |
|---|---|---|
| **P1 — lazy initialiser** `useState(() => …)` | State seeded once from a browser API | `useInstallPrompt.ts`; `useAppShell.ts` `sideOpen` |
| **P2 — derive from a keyed result** | A loading flag or list that belongs to an id | `useProfilePage.ts`, `useOfferingsPage.ts`, `useTransactionsPage.ts` (`refreshing`) |
| **P3 — adjust state during render** | Re-seed or reset state when a prop changes | `useStaffForm.ts`, `useCombobox.ts`, `useScheduleForm.ts` |
| **P4 — targeted disable with a reason** | The effect genuinely syncs an external resource and no rewrite is correct | `useIdentityStep.ts` (object URLs), `useGuideModal.ts`, the recovery skip in `useAppShell.ts` |

⚠️ **Three traps the cleanup hit:**
- **A hook in a client component still runs during the server render**, even when the component
  returns `null`. A P1 initialiser that touches `window`/`localStorage` must guard with
  `typeof window !== "undefined"` unless the component is genuinely never server-rendered
  (`useAppShell.ts` guards; `useInstallPrompt.ts` needs no guard because it mounts only inside
  AppShell after the auth gate).
- **P3 must key on every input the old effect depended on.** `useScheduleForm.ts` re-seeds when
  `offerings` changes identity, and `useSchedulePage.ts` relies on that to select a preset offering.
- **The rule reports only the first synchronous `setState` per effect.** Fixing it can expose the
  next one in the same effect (that is how the recovery skip surfaced).

P4 is an exception, not a shortcut: write `// eslint-disable-next-line react-hooks/set-state-in-effect -- <why>`
on the one line, never a file-wide disable, and get the plan's approval (D1 there).

---

## Supabase Client Usage

| Context | Client to use | File |
|---------|--------------|------|
| Client components (browser) | `createBrowserClient` from `@supabase/ssr` | `lib/supabase/client.ts` |
| Server components / Route Handlers | `createServerClient` from `@supabase/ssr` | `lib/supabase/server.ts` |
| Server Route Handlers requiring RLS bypass | `createAdminClient()` from `@supabase/supabase-js` | `lib/supabase/admin.ts` |

Never use `createClient` from `@supabase/supabase-js` directly in Next.js apps — it does not handle cookie-based sessions correctly with SSR. The one exception is `lib/supabase/admin.ts`, which explicitly opts out of session management (`autoRefreshToken: false, persistSession: false`) because it is server-only and uses the service role key.

The browser client is used in all service files because those services are called from client components (hooks). If a service is ever needed in a Server Component or Route Handler, create a separate server-side version that uses `lib/supabase/server.ts`.

**Never expose** `SUPABASE_SERVICE_ROLE_KEY` to client-side code. It must only appear in server-side code (Route Handlers, Server Actions) and must never be in a `NEXT_PUBLIC_` environment variable.

### Admin Client (`lib/supabase/admin.ts`)

Exists as a shared module in the **vendor portal**. The **booker portal** also has a server-side registration Route Handler that uses the service role key, but creates the admin client inline (no `admin.ts` module file). Prefer the module pattern (vendor style) for any new portal — it keeps service-role instantiation in one place and makes it easy to audit.

```ts
// lib/supabase/admin.ts — server-only, never import from client components
import { createClient } from "@supabase/supabase-js"

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}
```

### Route Handlers (`app/api/`)

Used when an operation must bypass RLS or use server-only secrets. Current examples:

- `vendor/app/api/auth/register/route.ts` — vendor self-registration (public, **KYC-gated**): a multipart submit (form fields + applicant type + document files) that atomically creates a confirmed user, activates their profile, grants portal access, creates the vendor (pending activation), assigns vendor-admin, creates the `vendor_kyc` header, uploads the files to the `vendor-kyc` bucket, and inserts the document rows — rolling back all of it (objects + vendor + user) on any failure. See `vendor-kyc.md`.
- `vendor/app/api/divisions/route.ts` — public GET, serves the active `divisions` list for the registration form's division select. Exists because the registration page is shown pre-account (`anon`, which has zero table grants in this schema — `20260620000001_api_role_grants.sql`) — a direct browser query against `divisions` 401s. Reads via `createAdminClient()` instead, the same public/anonymous exception the register route itself already relies on.
- `booker/app/api/register/route.ts` — booker self-registration (public): creates a confirmed user, sets profile to active, grants booker portal access, assigns the member role atomically.
- `command/app/api/users/route.ts` — admin user create/delete: **caller-gated** (see rule below) before any service-role action; DELETE also blocks self-deletion.
- `booker/app/api/payment/create-session/route.ts` — **caller-gated**; verifies the booking belongs to the caller and derives the amount from the DB (never the request body).

Rules:
- Import `createAdminClient()` from `lib/supabase/admin` — never the browser or SSR client
- **Verify the caller before any privileged action.** If a route acts *on behalf of an authenticated user* (anything except deliberately-public self-registration), authenticate the caller server-side with the SSR client (`lib/supabase/server.ts` → `auth.getUser()`), confirm the required status/role/ownership, and return `401`/`403` **before** touching the admin client. The service-role key bypasses RLS, so the route handler is the only place this check can live — RLS will not save you here.
- **Never trust amounts, ids, prices, or roles from the request body** for privileged operations — read them from the DB using the verified caller's identity.
- Public self-registration routes are the exception to caller-verification, but still validate/trim all input before writes.
- Validate all input fields before any DB writes
- Roll back (delete user / vendor) on any step failure to avoid partial state
- Return `NextResponse.json({ error })` on failure; `NextResponse.json({ ... })` on success
- Never put Route Handler logic in a client component or service file

---

## Supabase Storage

First live use: the private `vendor-kyc` bucket (vendor KYC documents). Patterns
established there, to follow for future buckets (see `vendor-kyc.md`, `schema.md`):

- **Buckets are private** (`public = false`) and provisioned **via migration**
  (`insert into storage.buckets …` + `storage.objects` RLS policies), not the
  dashboard — reproducible across local/hosted.
- **Path convention** puts the owning entity id first: `{vendor_id}/{uuid}-{filename}`.
  Storage RLS keys on it with `(storage.foldername(name))[1]::uuid`, mirroring the
  table's ownership helper (`has_vendor_role`).
- **Never expose public URLs** — read private files through short-lived
  `createSignedUrl(path, seconds)` (~60 s), wrapped in a service function
  (`signMyKycDocUrl`, `signKycUrl`).
- **Uploads from a client session** go through Storage RLS; uploads with **no
  session** (e.g. pre-account onboarding) go through a **service-role Route
  Handler**. Sanitize filenames before building a path.
- **Storage is not Postgres.** `db reset` and row/cascade deletes never remove
  file blobs — delete objects explicitly (`.remove([...])`) when deleting their
  metadata rows, or they orphan and keep consuming quota. A maintenance script
  lives at `backbone/scripts/wipe-kyc-storage.mjs`.

### Opening a private file from the browser (2026-10-04, learned the hard way twice)

⚠️ **Sign the URL BEFORE the click, and render a plain `<a>`.** Two traps, and the second is
silent:

1. Signing inside the click handler puts the subsequent `window.open` **outside the user
   gesture**, where a pop-up blocker swallows it. Safari especially.
2. The obvious workaround — open a blank tab first, redirect it once the URL arrives — **does
   not work**: `window.open(url, target, "noopener")` **returns `null`**, because severing the
   opener means no handle comes back. Every click then leaves an empty page, and a `tab?.close()`
   fallback looks defensive while doing nothing.

**The pattern that works**, established by `vendor/components/kiosk/KioskBooking/useStepAgreements.ts`
and reused by the booking-documents reader: sign every file when the list mounts, **re-sign on a
timer inside the URL's lifetime** (240 s against a 300 s signature — a user can sit on a screen
longer than the link lives), and render `<a target="_blank" rel="noopener noreferrer">`. A file
whose signature failed shows a message, never a dead link.

⚠️ The cost is one round trip per file on open, for files that may never be viewed. Pay it; the
alternative is a link that works on a fast machine and not on a blocked one.

- **A metadata row can outlive its object.** Seeded `booking_documents` rows have no blob behind
  them, so a reader must handle "signed URL unavailable" as an ordinary state. Write the **object
  first and the row second**, removing the object if the row insert fails, so application code
  never creates the reverse.

---

## Auth Service Pattern

Each portal has a thin `services/auth.service.ts` that wraps the Supabase Auth client methods. Components and hooks import from this file rather than calling `createClient().auth.*` directly.

```ts
// services/auth.service.ts — same structure in all three portals
import type { AuthChangeEvent, Session } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"

export async function signIn(email: string, password: string) {
  return createClient().auth.signInWithPassword({ email, password })
}

export async function signOut() {
  return createClient().auth.signOut()
}

export async function getUser() {
  return createClient().auth.getUser()
}

export async function resetPassword(email: string, redirectTo?: string) {
  return createClient().auth.resetPasswordForEmail(
    email,
    redirectTo ? { redirectTo } : undefined,
  )
}

export async function updatePassword(newPassword: string) {
  return createClient().auth.updateUser({ password: newPassword })
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
) {
  return createClient().auth.onAuthStateChange(callback)
}
```

This is the only file that ever calls `createClient().auth.*`. Do not scatter auth calls across components.

`resetPassword(email, redirectTo?)` forwards `redirectTo` (the app origin) so the recovery link returns to the app, and `updatePassword(newPassword)` sets the new password once recovery is detected. See `auth-and-roles.md` for the password-recovery flow.

**Browser client flow type.** The browser client (`lib/supabase/client.ts` in each portal) passes `{ auth: { flowType: "implicit" } }` — **and it has never taken effect.** `@supabase/ssr`'s `createBrowserClient` hardcodes `flowType: "pkce"` *after* spreading the caller's `auth` options, so the value is silently discarded. **The web portals are PKCE.**

This paragraph previously claimed the opposite, and that false claim survived long enough to cost several production failures in August 2026 — Forgot Password worked only because the same client both requested and consumed the link, which hid the truth. A link requested by the *server* arrives implicit and auth-js refuses it. The option is left in the code so that removing it stays a deliberate act; do not "restore" implicit by editing that line. Full account: `architecture/auth-and-roles.md` → "Two link shapes, and why only one of them used to work".

The same file exposes `isRecoveryDetected()` (latched from a module-load `PASSWORD_RECOVERY` listener), `recoverySessionReady()` and `isRecoveryResolving()`, which the app shell reads on mount.

---

## Access Verification Services

In addition to the database-level RLS, each portal has a client-side access check function that runs on session restore and drives the login gate UI. These functions are in the portal's domain service file and are **not** a replacement for RLS — they are a UX layer that shows meaningful error states (wrong portal, suspended, pending activation) when a user tries to access a portal they are not permitted to use.

**`booker.service.ts` → `verifyBookerAccess()`**

```ts
export type AccessDeniedReason = "no_access" | "suspended" | "pending"

export async function verifyBookerAccess(): Promise<{ allowed: boolean; reason: AccessDeniedReason | null }>
```

Checks: active Supabase session + `user_portals` row for `booker` + `user_roles` row for `member` + `profiles.status_id = active`. Returns `{ allowed: true, reason: null }` on full pass, or one of the three denial reasons.

**`command.service.ts` → `verifyCommandAccess()`**

```ts
export async function verifyCommandAccess(): Promise<{ allowed: boolean }>
```

Checks: active session + `user_portals` row for `command` + `user_roles` row for `admin` or `root` + `profiles.status_id = active`.

**Pattern rules:**
- These functions use the browser Supabase client (anon key, subject to RLS)
- They call `profiles`, `user_portals`, and `user_roles` in parallel via `Promise.all`
- They do not call `is_active()` or other DB helper functions directly — they read through RLS like any other client query
- Each portal that has a login gate must have one of these functions; add a new one if a new portal is created

---

## Environment Variables

| Variable | Side | Purpose |
|----------|------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Public (client + server) | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (client + server) | Anon key for RLS-protected access |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Bypasses RLS — never expose to client |
| `NEXT_PUBLIC_APP_NAME` | Public (client + server) | App display name; re-exported as `APP_NAME` from each app's `lib/constants.ts` with a placeholder fallback. Also read server-side in booker's `create-session/route.ts` |
| `NEXT_PUBLIC_APP_DOMAIN` | Public (client + server) | App domain; re-exported as `APP_DOMAIN` from each app's `lib/constants.ts` with a placeholder fallback |
| `NEXT_PUBLIC_APP_URL` | Public (client + server) | Two consumers. (1) Booker payment return URL — base for PayMongo success/cancel redirects. (2) Since 2026-08-21, the highest-precedence input to `lib/siteUrl.ts` → `resolveSiteUrl()`, which supplies `metadata.metadataBase` for Open Graph URLs in **all three** portals. Optional on `command`/`vendor` (they fall through to `VERCEL_PROJECT_PRODUCTION_URL`); if you do set it there, it wins. Must be scheme + host — any path is discarded, because `metadataBase` would otherwise treat it as a prefix for every relative asset URL |
| `VERCEL_PROJECT_PRODUCTION_URL` | Vercel system var — set by the platform, not by us | Fallback input to `resolveSiteUrl()`. The per-**project** production domain, so the staging Vercel project resolves to the staging host and production to production. ⚠️ Not `VERCEL_URL`, which is the unique per-**deployment** hostname and would make production advertise a random `*.vercel.app`. A Vercel build with neither this nor `NEXT_PUBLIC_APP_URL` **fails loudly** rather than publishing `localhost` in every link preview |
| `ALLOW_INDEXING` | **Server only** — deliberately not `NEXT_PUBLIC_` | The single switch letting search engines index a portal. Unset, or anything other than `"1"`, is the fail-closed default: `Disallow: /` plus a `noindex` header. See "Search-engine exposure is off by default" below |
| `PAYOUT_ENCRYPTION_KEY` | **Server only** — deliberately not `NEXT_PUBLIC_` | AES-256-GCM key (32 random bytes, base64) for vendor payout destinations. Read **lazily inside** `vendor/lib/payout/crypto.server.ts`, never at module scope — a module-level read makes `next build` fail wherever the variable is unset. ⚠️ **Losing it makes every stored payout destination permanently unreadable**; there is no recovery path. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. ⚠️ **One key per Supabase project, shared by the two apps that read it** — `vendor` and `command` must hold the **byte-identical** value for a given database, while local / staging / production each get their **own** key. Set it in **Vercel** project settings (one per portal, and mind the Production/Preview/Development scoping), **never in Supabase** — storing it there would hand a database dump both the ciphertext and the means to read it, which is the entire threat this design exists to remove |
| `AFFILIATE_PAYOUT_ENCRYPTION_KEY` | **Server only** — deliberately not `NEXT_PUBLIC_` | The same kind of key, for **affiliate** payout destinations only (`affiliate_payout_methods.details_enc`), byte-identical in `affiliate` and `command` per environment (`.plans/2026-12-08-affiliate-payout-own-key.md`). Read lazily in `affiliate/lib/payout/crypto.server.ts` and, in Command, only through `encryptAffiliateDetails` / `decryptAffiliateDetails`. The affiliate app never holds `PAYOUT_ENCRYPTION_KEY`. Same loss rule: losing it makes every affiliate destination unreadable |
| `NEXT_PUBLIC_APP_VERSION` | Public (client + server) | Injected via `next.config.ts` from `package.json` version; read by `components/dev/DevVersionBadge.tsx`. Present in all three portals (uniform since 2026-07; command's badge is styled with Tailwind arbitrary-value classes rather than a CSS Module, unlike the rest of its CSS-Modules-first codebase — a deliberate exception for parity with booker/vendor) |

Each portal has its own `.env.local`. All three point to the same Supabase project URL and keys.

---

## TypeScript Conventions

- Strict mode is enabled in all three portals
- All shared types for an app live in `lib/types.ts` — no inline type definitions in component files unless they are truly local to that component (e.g., a props interface)
- Use `interface` for object shapes, `type` for unions and aliases
- Do not use `any` — use `unknown` with a type narrowing assertion where the DB returns untyped data (`as unknown as DbRow[]`)
- Type DB response shapes with private `interface DbRow` in the service file, map to clean types before returning

### `*.server.ts` — modules that must never reach the browser (2026-08)

First use: `vendor/lib/payout/crypto.server.ts` and `authz.server.ts`. A module that
reads a server-only secret carries the `.server.ts` suffix **and** a module-top guard:

```ts
if (typeof window !== "undefined") {
  throw new Error("… was imported into client code — it must stay server-only")
}
```

Three layers, no new dependency: the suffix signals intent to a reader, the guard turns
a bundling mistake into a loud failure instead of a silent key leak, and the variable
being un-prefixed keeps Next from inlining it into the client bundle. The `server-only`
npm package would be the idiomatic first layer, but adding a dependency is an AGENTS.md
approval gate and the guard is equivalent at this scale — revisit if a second such
module appears.

**Verify it, don't assume it:** after `npm run build`, `grep -rl <VAR> .next/static/`
must return nothing, and so must a grep for the key's actual value across all of
`.next/`.

### Unit tests in the web apps (`vendor`, `command`, `booker`)

**All three** web apps carry the same zero-dependency runner the mobile apps use:
`npm test` → `node --test --experimental-strip-types "lib/**/*.test.ts"`. No framework, no new
dependency. `vendor` first, `command` since 2026-08-16, `booker` since the Home/search redesign.

⚠️ **This section said "`booker` has none yet" until 2026-10-02, and that was long stale** —
booker had 171 passing tests by then, including the contrast guard `lib/palette.test.ts` that
other docs already referenced. Anyone acting on the old line would have reached for a test
framework the app already had.

Counts when last measured (2026-10-02) — treat as a scale, not a contract:
`vendor` **525** · `booker` **171** · `command` **140**.

`command`'s suite exists for one specific reason worth knowing: the payout blob format
is duplicated between `vendor/lib/payout/` and `command/lib/payout/` (no shared-code
path), and the ported tests are what pin the two together. They prove each app is
self-consistent; only a cross-app run — save in vendor, read through Command's route —
proves the two agree.

**The same rule applies as on mobile: pure logic that needs a test lives in its own
module.** `node --test` has no bundler, so a test can only load files that resolve
without one. Three consequences, each of which cost a debugging cycle when
`lib/occurrence.ts` was first added:

1. **No `@/` alias in a module a test loads.** `node` cannot resolve it. Use relative
   imports (`./types`), which are identical under `tsc` and webpack.
2. **Value imports need an explicit `.ts` extension** (`from "./occurrence.ts"`).
   *Type-only* imports do not — type-stripping erases them before Node ever resolves
   them, which is why a file can look fine until its first value import.
3. **`allowImportingTsExtensions: true`** in `tsconfig.json` makes (2) legal. Prefer
   it over excluding `**/*.test.ts` from the config — excluding drops the tests out
   of `tsc --noEmit` entirely, which is how a broken test file goes unnoticed.

`npm run build` is the arbiter that Next still accepts the extension; it does.

### Visual regression tests (`/ui-gallery` + Playwright)

Each web app has a fixture route, `app/ui-gallery/page.tsx`, that renders components in
isolation against hand-built props — no auth, no Supabase, no network. Query params pick
what to render and in which theme (`/ui-gallery?mode=step3&theme=light`). The spec at
`visual-tests/pilot.spec.ts` drives that route, screenshots it in light and dark, and also
makes ordinary DOM assertions against it.

```
npx playwright test                                            # from inside the app folder
npx playwright test --grep "ui-gallery <mode>-" --update-snapshots   # re-record ONLY the modes you changed
```

**Coverage is uneven — do not assume it:**

| App | `/ui-gallery` | `playwright.config.ts` | `visual-tests/` |
|---|---|---|---|
| `vendor` | ✅ | ✅ port 3100, `localhost` | ✅ specs **+ committed baselines** (committed since 2026-08-26; **112 PNGs** in `pilot.spec.ts-snapshots` as of 2026-10-02) |
| `booker` | ✅ | ✅ port 3200, `localhost` | ✅ specs **+ committed baselines** (**81 PNGs** as of 2026-10-02, since 2026-08-26) |
| `command` | ✅ | ✅ port 3300, `localhost` (fixed 2026-08-21) | ⚠️ **behavioural specs only** — `closures`, `payouts`, `seo`, `settings-withholding`; **no `pilot.spec.ts` and no baselines**, so no pixel coverage (`.plans/2026-08-25-vendor-launch-followups.md` F2). ⚠️ Re-confirmed 2026-10-02: nothing in `visual-tests/` calls `toHaveScreenshot`, so its `expect.toHaveScreenshot` config block is **dead** — kept, with `threshold`, only so the first screenshot anyone adds is correct |

Two things about this setup are load-bearing:

- **`baseURL` and `webServer.url` must use `localhost`, never `127.0.0.1`.** Next refuses
  its own dev resources cross-origin over `127.0.0.1` (`⚠ Blocked cross-origin request to
  Next.js dev resource /_next/webpack-hmr`), so the page renders, **React never hydrates**,
  and no `onClick` fires anywhere. Every interaction test fails while the screenshot looks
  correct, which sends you hunting in the tests rather than the config. Fixed in `vendor`
  and `booker` on 2026-08-04, and in `command` on 2026-08-21 (it also moved off vendor's
  port to 3300). Any interactive baseline recorded on `127.0.0.1` before a fix is worthless. See I15 in
  `.plans/2026-08-03-offering-duration-and-booking-units.md`.
- ⚠️ **`maxDiffPixels: 0` IS NOT "exact" ON ITS OWN — this bullet said it was, and it was
  wrong (corrected 2026-10-02).** `toHaveScreenshot` takes two knobs: `maxDiffPixels` bounds
  how many pixels may differ, and **`threshold` decides what "differ" means**. Playwright
  compares via pixelmatch, which counts a pixel only when its YIQ delta exceeds
  `35215 × threshold²` — and `threshold` **defaults to 0.2**, a tolerance of **1409**. All
  three apps carried `maxDiffPixels: 0` with no `threshold`, under a comment claiming
  pixel-exactness none of them had.
  **What it cost:** in `booker`, ten panes passed against stale colours. A pipe rendering
  `#4a5b58` against a `#5b21b6` baseline scores dy=-18.2, di=-4.22, dq=63.15 → delta **953**,
  comfortably under 1409, so a purple-to-green change counted as **zero** differing pixels.
  Diagnosed in `.plans/2026-09-18-booker-home-search-redesign.md` F64/F66.
  **Now `threshold: 0.02` in all three** (tolerance 14 — catches that delta 68× over).
  Deliberately not `0`: text sub-pixel anti-aliasing produces neutral deltas up to ~24/255
  (≈291 YIQ) that no source change explains, and at `0` untouched text panes fail.
  ⚠️ `vendor`'s 112 baselines were re-run after the fix and **all passed**, so nothing had
  actually been masked there; `command` has no screenshots at all, so its setting is
  preventative. Only `booker` had live damage.
- **A diff is a real change**, with animations disabled and the caret hidden; regenerate deliberately with
  `--update-snapshots` **scoped by `--grep`** to the modes you mean to change (the bare flag
  re-records every baseline and silently accepts any drift), read the diff before
  committing it, and re-run without the flag to prove the new baseline is stable.
- **Baselines ARE committed, in both `vendor` and `booker`** (since 2026-08-26). They
  were gitignored until then, in both apps, while `.gitignore`'s own comment and this
  table both claimed the opposite. Two consequences worth keeping in mind: a
  `--update-snapshots` is now a **reviewable, revertible diff** rather than a silent
  local overwrite; and the PNGs are **platform-locked** — the filenames say
  `*-chromium-linux.png`, so they only reproduce on this OS and font stack. CI must pin
  a matching container or the whole suite fails wholesale.
  ⚠️ **Amended 2026-09-29 — "font stack" now means different things in the two apps.**
  `booker` self-hosts Poppins for *all* its text (`next/font` + `theme.extend.fontFamily.sans`),
  so the family no longer depends on what the machine has installed; only rasterisation and
  hinting still do. `vendor` is unchanged and still renders in the system stack, so its baselines
  remain sensitive to both. Neither app is portable across platforms — the point stands — but a
  booker baseline diff can no longer be explained away as "a different font was installed".
- **What happens with a missing baseline** (measured 2026-08-26, after an earlier claim
  here got it backwards): `toHaveScreenshot` **fails** — *"A snapshot doesn't exist at
  …, writing actual."* — but **writes the file while failing**. So a single clean CI
  checkout fails honestly (neither app sets `retries`), while the *next* run in the same
  workspace passes, comparing the code against a baseline generated from itself. The
  silent-green case needs a cached workspace, `retries` > 0, or someone running it twice
  locally. The plainer reason baselines are committed: without them a fresh checkout has
  nothing to compare against at all.
- ⚠️ **Read the summary line, never a piped tail.** `npx playwright test 2>&1 | tail -25`
  is how a **43-failure** run was misread as "115 passed" on 2026-08-25: `tail` cut off
  the `43 failed` line, leaving Playwright's *failure list* — bare test names — which
  reads exactly like a list of passes. Worse, **a pipeline's exit status is `tail`'s, so
  it is always 0**, and the "exit code 0" was quoted as proof. Run it unpiped, or via a
  script that propagates the exit code, and read the `N failed` line.
- **Next's dev overlay must be suppressed two ways, in every app with visual tests.**
  It renders into `<nextjs-portal>`, a **shadow-root host**, so `mask` cannot reach it
  and `devIndicators: false` alone does not remove it — the element still paints, in the
  bottom-**left** of every fullPage capture, appearing and disappearing with compile
  state. Both halves are required: `playwright-screenshot.css` (wired up via
  `expect.toHaveScreenshot.stylePath`) hides the host, and `PW_TEST=1` on the
  `webServer` command switches `devIndicators` off in `next.config.ts`. ⚠️ `booker` had
  **neither** until 2026-08-26 — its specs masked the version badge at bottom-*right*,
  so that corner was covered and this one never was, and **all 55** of its screenshot
  baselines were failing on it. Do not add a visual suite to an app without both.
- **`expect.timeout` is 15s, not Playwright's 5s default**, in both apps. That is the
  *stability* budget — `toHaveScreenshot` re-shoots until two consecutive frames match
  before it compares at all. Modal overlays use `backdrop-blur`, and `backdrop-filter`
  is GPU-composited and not bit-identical frame to frame in headless Chromium, so at
  `maxDiffPixels: 0` a hair's difference reads as *"Failed to take two consecutive
  stable screenshots"*. It must live on `expect`, not inside `toHaveScreenshot`, which
  rejects a `timeout` key (TS2769).
- **The version badge is hidden in screenshots, not masked** (vendor, since 2026-10-01).
  `DevVersionBadge` renders `v{NEXT_PUBLIC_APP_VERSION}` in a `fixed bottom-4 right-4`
  pill. It used to be covered with `mask: badgeMask(page)`, but Playwright paints a mask
  **at the element's size**, and the badge's width follows the version string: the bump
  0.55.9 → 0.55.10 widened the box and failed 106 of 199 baselines at once. Vendor's
  `playwright-screenshot.css` now sets the badge to `visibility: hidden`, so version
  bumps of any length change no screenshot. **Do not reintroduce a badge mask.** In an
  app whose specs still mask it (`booker`), the same breakage waits for the next
  length-changing bump; port the CSS rule there before relying on its baselines
  (`.plans/2026-10-01-vendor-post-signup-welcome.md` W-F1).

### Search-engine exposure is off by default

All three portals ship **fail-closed**: unless `ALLOW_INDEXING` is exactly `"1"`, nothing
is indexable. Two independent layers, identical in each app, because either one alone can
be missed by a crawler that ignores it:

| Layer | File | Off (default) | On |
|---|---|---|---|
| `robots.txt` | `app/robots.ts` | `Disallow: /` | `Allow: /` plus `Disallow: /api/` |
| Response header | `next.config.ts` | `X-Robots-Tag: noindex, nofollow, noarchive` | header absent |

`ALLOW_INDEXING` is **server-only and deliberately not `NEXT_PUBLIC_`** — both consumers
run on the server, and a public prefix would put the deployment's indexing posture in the
client bundle for no reason. Getting this wrong fails in both directions: leave it set on
`command` and the internal ops portal turns up in Google; leave it unset on `booker` at
launch and the customer-facing portal is never indexed at all. See
`.plans/2026-08-02-web-apps-search-engine-exposure.md`.

> ⚠️ **The env var is inert if the deployed build predates the guard.** On 2026-08-10
> `booker.ezzy.ph` was serving v0.7.0 while the repo was at v0.15.0 — the SEO guards
> (commit `37953af`) had never been deployed. `ALLOW_INDEXING` was correctly unset and the
> app was still fully indexable: no `robots.txt` (404), no header, no meta tag, because the
> running code contained nothing that read the variable. **Verify the deployment, not the
> dashboard:**
>
> ```bash
> curl -s https://<host>/robots.txt      # expect: User-Agent: * / Disallow: /
> curl -sI https://<host> | grep -i x-robots-tag
> ```
>
> A 404 from `robots.txt` means the guard is not deployed, whatever the variable says. Note
> that Next adds `noindex` to *every* 404 response automatically, so checking a missing
> path proves nothing — test the homepage.

### Open Graph metadata is per-deployment, and is not an indexing change

All three portals emit `openGraph` + `twitter` tags from their root `layout.tsx`
(2026-08-21). This is for **link previews** — a portal URL pasted into Messenger, Viber
or WhatsApp — and changes nothing about indexing: the portals remain `noindex`, and
`robots.txt` and `X-Robots-Tag` are untouched.

The absolute base for those URLs comes from `lib/siteUrl.ts` → `resolveSiteUrl()`,
duplicated per app. Precedence: `NEXT_PUBLIC_APP_URL` → `VERCEL_PROJECT_PRODUCTION_URL`
→ `http://localhost:3000`. Three rules are load-bearing:

- ⚠️ **Never derive it from `NEXT_PUBLIC_APP_DOMAIN`.** That is a *branding* string
  rendered under the login form; setting all three portals to a prettier `ezzy.ph` is a
  legitimate copy change that would silently make every portal advertise the wrong
  origin. It also has a placeholder fallback, so unset yields a confident URL for a
  domain that does not exist.
- ⚠️ **`VERCEL_PROJECT_PRODUCTION_URL`, never `VERCEL_URL`.** The former is the
  per-*project* production domain, so the staging project resolves to the staging host;
  the latter is the unique per-*deployment* hostname and would make production advertise
  a random `*.vercel.app`.
- ⚠️ **No `alternates.canonical` and no `openGraph.url`.** A canonical is a claim about
  which URL should rank and these portals claim none. Their absence is also what makes it
  structurally impossible for staging to emit a production URL.

A Vercel build with no resolvable site URL **fails** rather than publishing `localhost`;
so does a Vercel build with `NEXT_PUBLIC_APP_NAME` unset, which would otherwise ship the
dev placeholder brand name. Both guards are gated on `VERCEL`, not `NODE_ENV`, so a local
`npm run build` still works offline. `command/lib/siteUrl.test.ts` and
`vendor/lib/siteUrl.test.ts` pin every branch.

**Security headers are not the same thing.** All three portals now send the full set
(CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
`Permissions-Policy`). `booker` was the last to get them — it had been excluded on the
assumption it was not deploying, an assumption that stopped being true — and they landed
2026-08-21 via `.plans/2026-08-21-web-apps-seo-indexing-audit.md` I2, closing the booker
arm of `B7` in `.plans/2026-08-02-web-apps-production-launch-readiness.md`.

Two of booker's directives differ from `vendor`/`command`, and **both were wrong in an
earlier version of this note**. Recorded precisely, because each was a silent breakage:

- ~~**The map tile host is CARTO, not OpenStreetMap.**~~ **Obsolete 2026-09-22** — the map
  and `MapWidget/` were deleted and Leaflet uninstalled (booker redesign D4/S6-a). The
  original note read: the host was `https://*.basemaps.cartocdn.com` (`{s}` expands to
  a/b/c/d), and it belonged in **`img-src`**, not `connect-src`, because Leaflet fetches
  tiles as `<img>`; the guessed `tile.openstreetmap.org` blocked every tile and left a blank
  grey square with no error naming the map.
  ⚠️ **`booker/next.config.ts` still allows that host in `img-src`** as of 2026-09-27 —
  nothing requests it any more, so it is a dead allowance in a security header. Removing it
  is an approval gate; tracked as S7-b in the redesign plan.
  `booker/visual-tests/csp.spec.ts` was **repointed**, not deleted: it now asserts the
  division PNGs and the self-hosted font actually load. ⚠️ Its trap is worth keeping in
  mind — `next/image` rewrites `/division-icons/x.png` to
  `/_next/image?url=%2Fdivision-icons%2Fx.png`, so the test decodes each URL before
  matching; matching the raw URL finds nothing and the test goes green having checked
  nothing.
- **`geolocation=(self)`, NOT `geolocation=()` — live and load-bearing again as of 2026-10-17**
  (`booker/next.config.ts:256`; plan `.plans/2026-10-16-booker-barangay-near.md` B4, gate **G2**).
  ⚠️ **This directive has now been flipped three times, so read the history before touching it.**
  Originally `(self)` for `hooks/useGeolocation.ts` and the deleted booking-step "You are here"
  marker; set to `()` on 2026-09-22 when that hook was deleted; **restored to `(self)` on
  2026-10-17** for `hooks/useDeviceCity.ts`, which asks for a fix to **suggest a city the booker
  confirms** (nothing is sent anywhere — the point is matched against the shipped city centroids
  in the browser).
  ⚠️ **A `Permissions-Policy` denial is SILENT** — `getCurrentPosition` simply never calls back, no
  error, indistinguishable from a booker ignoring the prompt. That is why
  `booker/visual-tests/csp.spec.ts` **asserts the shipped header value** rather than trusting that
  it stayed: it pins `geolocation=(self)` *and* that `camera`, `microphone` and `payment` remain
  `()`. Any change here is a security-header change and therefore an **approval gate**.

⚠️ **booker does NOT need `api.paymongo.com`, and an earlier version of this note wrongly
said it did**, calling booker "the only app with … a browser-side payment provider". It
has none. The PayMongo call is made **server-side** in
`booker/app/api/payment/create-session/route.ts:47` with the secret key; the browser only
performs a top-level navigation (`window.location.href = checkout_url`,
`components/booking/BookingWizard/useBookingWizard.ts:216`), which is governed by neither
`connect-src` nor `form-action`. Adding the origin would be harmless but would
misdescribe the payment flow in the file people trust for exactly this.

In every portal, `connect-src` must be **derived** from `NEXT_PUBLIC_SUPABASE_URL`, never
copied as a wildcard — copying is precisely what broke sign-in on the other two portals
(see below).

### CSP `connect-src` must be derived, never hardcoded

`vendor/next.config.ts` and `command/next.config.ts` build `connect-src` from
`NEXT_PUBLIC_SUPABASE_URL` at config time via `supabaseConnectSrc()`, falling back to a
wildcard with a warning if the variable is missing or unparseable.

This exists because the first version hardcoded the hosted wildcard, which silently
excluded the local Supabase origin: **both portals became completely unusable against a
local stack** — no sign-in, no query, no Realtime, no Storage upload — and the browser
reported only `TypeError: Failed to fetch`. Two further details worth keeping:

- The derivation must match `^https?`, not `^http`, when converting the origin to a
  WebSocket scheme. Matching `http` leaves the `s` behind and produces `wsss://`, which
  breaks Realtime **in production only** — the one environment where it is hardest to spot.
- Dev builds need `'unsafe-eval'` in `script-src` for Next's HMR. Without it React never
  hydrates, and the symptom is Playwright tests failing with "element not found" and no
  mention of CSP anywhere.

See `.plans/2026-08-08-csp-blocks-supabase-connections.md`.

### Anything derived from `resolvedTheme` needs a `mounted` guard

`next-themes` returns `resolvedTheme === undefined` during SSR **and on the first client
render**. Any markup derived from it therefore differs between the server HTML and the
first hydration pass, and React logs a hydration mismatch.

`ThemeProvider` sets `defaultTheme="dark"` in `booker` and `vendor`, which makes this
worse than it looks: a visitor with **no stored preference** resolves to dark on the
client while the server rendered light. So the mismatch fires for *first-time visitors in
both colour schemes*, not just for dark-mode users — the failure mode that made
`booker`'s Settings toggle warn on every fresh visit until 2026-08-10.

The fix is the standard one, and it belongs in the companion hook, never the `.tsx`:

```ts
const { resolvedTheme, setTheme } = useTheme()
const [mounted, setMounted] = useState(false)
useEffect(() => { setMounted(true) }, [])
const dark = mounted && resolvedTheme === "dark"   // matches the server until mounted
```

Not every consumer needs it — only those whose **rendered output** depends on the value.
Measured across `booker` on 2026-08-10, `TopBar` and `Step2Vendor` also read
`resolvedTheme` but produced no warning; they were deliberately left alone rather than
"fixed" speculatively. Measure before changing one.

⚠️ **Both halves of that paragraph have since changed** (2026-09-27). `Step2Vendor` no longer
exists. And `TopBar` **did** warn — its theme icon was a real hydration mismatch that had been
live for weeks; it was found only when the app was first opened in a browser during the
redesign's polish stage, because the fixture it would have shown up in was itself full of
hydration noise. "No warning observed" was a statement about where anyone had looked.

The guard is now a shared hook — **`booker/hooks/useMounted.ts`** — used by `TopBar` and by
the `/ui-gallery` fixture. Prefer it over a third hand-rolled copy; it also carries the single
`react-hooks/set-state-in-effect` disable, which the pattern cannot avoid.

### Display order is never database data

A UI array's **index must never be used as a stored value.** The vendor day-of-week
picker did exactly that — it wrote `WD_SHORT`'s array index into
`schedules.days_of_week`, whose encoding is `0=Mon … 6=Sun`. Reordering those labels
for display (Sunday-first) would silently have remapped every day a vendor picked,
with **no type error, no constraint violation and no failing test** — schedules would
simply have run on the wrong days.

Both apps now carry the encoding explicitly:

```ts
export const WEEKDAYS: { label: string; dbDow: number }[] = [
  { label: "Su", dbDow: 6 }, { label: "Mo", dbDow: 0 }, …
]
```

Read `dbDow` for anything that touches data; reorder the array freely for display.
Generalise the habit: when a list is both rendered and persisted, carry the stored
value on the item rather than relying on position.

### The shell owns the query string — read arrivals at module load (`vendor`, 2026-08)

In `vendor`, **`useAppShell` owns `window.location.search` and rewrites it from
scratch.** Its URL-mirror effect builds a fresh query string with
`serialiseAppParams` — which emits only `page`, `from`, `to`, `status` — and
`replaceState`s the result. Every other parameter is **discarded, not merged**.

Two consequences, both learned the expensive way:

1. **That rewrite happens before `LoginPage` exists.** `useAppShell()` is called
   above every early return in `AppShell.tsx`, so the mirror effect fires during the
   first commit — while `isCheckingAuth` is still `true` and the shell is rendering
   `null`. By the time any login/registration component mounts, the URL is already
   clean.
2. **So an arrival parameter cannot be read in a component, at any point.** Not in an
   effect, not in a `useState` initialiser, and least of all inside a `.then()` after
   a fetch. It must be captured at **module load**, guarded with
   `typeof window === "undefined"` for prerender, and exposed through a getter.

Three modules do this; a fourth case should follow them rather than invent a
mechanism: `lib/supabase/client.ts` (`authUrlError`, for the auth error hash),
`lib/divisionDeepLink.ts` (`?division=`, for the registration deep link) and
`lib/referralDeepLink.ts` (`?ref=`, the affiliate referral code, 2026-09-18). Each
carries a comment naming the hazard; keep that habit, because the failure is
invisible — the parameter simply appears to have never been passed. For `?ref=` it is
more invisible still: an unrecognised code is ignored in silence by design, so a
broken capture would stop crediting affiliates with no error anywhere.
`visual-tests/referral-deeplink.spec.ts` is mutation-tested against exactly that.

**Reading the URL and applying the value are different steps — only the first is
restricted.** "Not in a `useState` initialiser" above means *do not read
`window.location` there*. Applying a value that was already captured at module load is
fine in an initialiser, and is the better place for it: `useLoginPage.ts` seeds
`loginError` from `getAuthUrlError()` and `regForm` / `loginView` from
`peekDeepLinkReferral()` exactly that way. Compared with applying it from an effect,
the component never renders a frame without the value, there is no setState inside an
effect, and precedence over anything restored later (a saved draft) is an explicit
expression rather than a consequence of which effect happens to be declared first.

If an arrival parameter is a **one-shot instruction** (do this once on landing), make
it one-shot explicitly. A value read from the URL dies when the URL is rewritten; a
value held in a module lives until the tab reloads, so it will re-apply on every
later remount. `divisionDeepLink.ts` splits `peek` from `consume` for exactly this
reason — sign-out is a soft state reset with no page reload, so the login surface
remounts inside the same page load.

Recorded from `.plans/2026-08-25-vendor-division-deeplink-regression.md`, where an
in-effect read silently lost `?division=` for eleven days behind a green suite, and
extended by `.plans/2026-09-17-affiliate-referral-codes-interim.md` (B14, K6, K8).

---

## Component Conventions

- **Prefer server components** unless interactivity, browser APIs, or React state are required. Add `"use client"` only when necessary.
- **Leaflet** must always be dynamically imported (`ssr: false`) — never imported at module level from a server component. This applies to the booker portal only.
- **shadcn/ui components** are added via `npx shadcn@latest add <component>` — never hand-edited. They live in `components/ui/`.
- **Naming:** Component files use `PascalCase.tsx`. Hook files use `camelCase.ts`. Service files use `camelCase.service.ts`.
- **Co-location:** A component that owns a hook lives in the same folder: `ComponentName/ComponentName.tsx` + `ComponentName/useComponentName.ts`.
- **Modals use Radix Dialog — always (vendor).** Every dialog in the app is `@radix-ui/react-dialog`; there is no hand-rolled alternative left to reach for. The old `components/ui/ModalOverlay` was deleted on 2026-08-15 once the last consumer was converted (`.plans/2026-08-15-vendor-form-modals-to-radix-dialog.md`) — it was a bare backdrop with no focus trap, no Escape handling and no scroll lock, and a hand-written `role="dialog"` has the same gaps. The shape:
  - `Dialog.Root` with a **constant** `open`, and the **parent conditionally renders the modal**. Do not switch to an always-mounted `<Dialog.Root open={flag}>`: form state then survives close, and the next "New …" opens pre-filled with the last edit. That failure reads as a form bug, not a modal one.
  - `Dialog.Title` supplies the accessible name (it renders an `<h2>`; Tailwind preflight makes it visually identical to the `<span>`/`<p>` it replaces). Use `Dialog.Description` only where real subtitle copy already exists — otherwise `aria-describedby={undefined}`, Radix's documented opt-out, rather than inventing text to silence the warning.
  - `onInteractOutside={e => e.preventDefault()}` on **forms**, so a mis-aimed backdrop click cannot discard half-filled work. Skip it on full-bleed surfaces, where there is no outside.
  - Keep the `sp-card` shell so dialogs stay one visual family.
  - ⚠️ This version of Radix does **not** emit `aria-modal`; it marks everything outside the dialog `aria-hidden` via `hideOthers()`. Assert on that, never on `aria-modal`.
- **Separation of concerns (mandatory):** Every component with state, effects, or handlers gets a companion `useComponentName.ts` hook. The `.tsx` is a pure render layer — no `useState`/`useEffect`, no business logic, and no static inline `style={{}}`. Non-trivial styling goes in Tailwind utilities/tokens or a co-located `ComponentName.module.css`; only genuinely dynamic, one-off values (e.g. a width computed from state) may stay inline. A pure display component (no state/effects/handlers, no non-trivial styling) is the only exception and may have just the `.tsx`. See `.claude/skills/component-separation/SKILL.md`.

---

## Styling Conventions

- Tailwind utility classes for layout and spacing
- CSS custom properties (`var(--db-strong)`, `var(--db-text)`, etc.) for all theme-sensitive colours — never hardcode light/dark values
- Static inline `style` objects are **not** acceptable — move static styling to Tailwind utilities/tokens or a co-located `.module.css`. Only genuinely dynamic, state/data-driven one-off values (e.g. a width or transform computed at runtime) may remain inline. See `.claude/skills/component-separation/SKILL.md`.
- **CSS Modules** (`Component.module.css`) usage differs by app. **booker** and **vendor** are Tailwind-first, leaning on `db-*` token utility classes (`text-db-strong`, `db-sub`, `bg-[var(--db-card-bg)]`, etc.), with CSS Modules reserved for awkward geometry (e.g. the KYC camera widget: `CameraCapture.module.css`, `IdentityStep.module.css` — masked cut-out overlay, card frames, face dot). **command** is effectively CSS-Modules-first (~45 `.module.css` files). The login surfaces across the apps also use CSS Modules. When a component uses a CSS Module, keep the `.tsx` free of inline `style={{}}` and reference `styles.x`.
- `cn()` from `lib/utils.ts` for conditional class merging
- Theme variables are defined in `globals.css` under `:root` (light) and `.dark` selectors
- **Print styles** (first use: the vendor Transactions page, 2026-07). Per-component show/hide uses Tailwind `print:` variants (`print:hidden`, `hidden print:block`); **structural** resets on shared layout containers live in one `@media print` block in `globals.css`. The shell is built for a fixed-height scrolling viewport — `.sp-page` is `min-height:100vh; display:flex`, `<main>` is `overflow-hidden`, its content div `overflow-y-auto` — and any of those silently clips a printed document to a single page unless released.

> **Printing a paginated list — non-obvious, do not "simplify".** `window.print()` serialises the DOM as it stands; it does not re-render. A page that renders only the current page of rows will therefore print only those rows, silently truncating an export. The vendor Transactions page deliberately renders its filtered data **twice**: the paginated view (`print:hidden`) and a full unpaginated view (`hidden print:block`) that always receives every row matching the active filter. Collapsing these into one render reintroduces the truncation bug. See `.plans/2026-07-25-vendor-transactions-platform-fee.md` (I4).

**Booker portal design tokens (examples):**

| Token | Light | Dark |
|-------|-------|------|
| `--db-strong` | `#0f172a` | `#f1f5f9` |
| `--db-text` | `#64748b` | `#94a3b8` |
| `--db-divider` | `#e2e8f0` | `#1e293b` |
| `--db-card-bg` | `#ffffff` | `#0f172a` |

---

## Schema and Migration Conventions

- Every schema change must be a new migration file in `./backbone/supabase/migrations/`
- File naming: `YYYYMMDDNNNNNN_short_description.sql` where `NNNNNN` is a 6-digit sequence
- Never edit an applied migration — create a corrective migration instead
- After every migration, hand-update the TypeScript interface(s) in the relevant service — this repo does **not** use `supabase gen types` (types are hand-authored)
- Every new table must have RLS enabled (`alter table ... enable row level security`) and at least one policy
- New policies follow the helper function patterns in `auth-and-roles.md` — do not write raw `auth.uid()` checks without also checking `is_active()`
- Destructive SQL (`DROP`, `TRUNCATE`, `DELETE` without `WHERE`) requires explicit approval before running

---

## Mobile (Expo) Conventions

Applies to `ezzy-vendor-mobile` and `ezzy-booker-mobile`. These **override** the web rules above wherever they conflict. `ezzy-vendor-mobile` is the reference implementation; `ezzy-booker-mobile` is a scaffold whose own plan predates it.

**Read the versioned docs.** https://docs.expo.dev/versions/v57.0.0/ — SDK 57 is new enough that most recalled patterns for navigation, notifications and config are stale.

### Project structure

Unlike the portals, the mobile apps **do** have a `src/` directory, and `@/*` resolves to it.

```
src/
  app/                    expo-router file-based routes
    _layout.tsx           providers + Stack.Protected guards
    (app)/                the signed-in tab group
  components/<domain>/    ComponentName/{.tsx, .styles.ts, use*.ts}
  hooks/                  TanStack Query wrappers, Realtime subscriptions
  lib/
    supabase/client.ts    createClient from @supabase/supabase-js (NOT @supabase/ssr)
    supabase/secureStorageAdapter.ts
    constants.ts  format.ts  queryClient.ts  notifications.ts  pushModule.ts
  providers/              SessionGate, Snackbar, Push
  services/<domain>.service.ts
  theme/                  tokens.ts, AppThemeProvider, useAppTheme
```

Package and toolchain commands are **app-local**, not root-relative: `npm --prefix ezzy-vendor-mobile run start`, or run from inside the folder.

### Brand assets are generated, not hand-drawn

`ezzy-vendor-mobile/assets/brand/` holds the vector source and every icon/splash PNG derived from it. **Do not hand-edit the PNGs** — regenerate:

```bash
node scripts/generate-brand-assets.js      # from inside the app folder
```

| File | Role |
|---|---|
| `ezzy-mark-source.svg` | Supplier file, never modified — provenance |
| `ezzy-mark.svg` | Generated; a stray white trace artifact stripped out |
| `_master.png` | 2048² intermediate render |
| `icon-ios.png` · `icon-android-{foreground,monochrome}.png` · `splash-mark.png` | Outputs wired into `app.json` |

Three constraints make these non-obvious, and the script asserts all three so a regeneration cannot quietly break them:

- **The iOS icon must carry no alpha channel at all** — App Store Connect rejects one even when every pixel is opaque. Written with PNG colour type 2, not merely composited onto an opaque background.
- **Android adaptive layers are 108dp, but only a centred 66dp circle is guaranteed visible** — ~626px on a 1024 canvas. The mark is inscribed in that circle (483×398); anything larger gets cropped by some launcher's mask. This is why the Android mark is visibly smaller than the iOS one — it is the safe zone, not an inconsistency.
- **The Android foreground looks blank in an image viewer.** It is a white mark on transparency, so it composites white-on-white. Verify by compositing over `adaptiveIcon.backgroundColor`, not by opening the file.

Rasterization (SVG → master PNG) uses headless Chrome or Edge, auto-detected on the Windows side under WSL and writing back through a `\\wsl.localhost\<distro>\…` UNC path. No rasterizer is installed; derivation uses `jimp-compact`, which arrives transitively via `@expo/image-utils`. On a machine without a browser the script says to supply `_master.png` by hand and continues from there.

**Icons and splash are baked into the binary at build time** — they never appear on a Metro reload, and a preview build shows them only after a rebuild.

### Supabase client

`@supabase/ssr` does not apply — there is no SSR and no cookie jar. Use `createClient` from `@supabase/supabase-js` directly, which is the exact opposite of the web rule above.

```ts
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: secureStorageAdapter,   // OS keystore, not AsyncStorage
    detectSessionInUrl: false,       // no URL bar; deep links handled explicitly
    flowType: "pkce",                // web portals use implicit — deliberate divergence
    autoRefreshToken: true,
    persistSession: true,
  },
})
```

Four things that are all load-bearing:

- **`react-native-url-polyfill/auto` must be imported before the client is constructed.** Hermes ships an incomplete `URL` that realtime-js needs.
- **Session storage is `expo-secure-store` behind a chunking adapter.** iOS caps a Keychain value near 2 KB and a Supabase session exceeds it, so the adapter splits the value across numbered keys with a small manifest. Plain AsyncStorage is unencrypted on disk — acceptable for cached reads, never for a token that authorises approvals.
- **`flowType: "pkce"`** is correct for a public client that cannot hold a secret. Do not "align" it with the web portals.
- **Auto-refresh is tied to `AppState`** — a backgrounded app must not keep a refresh timer running.

### There are no Route Handlers

The mobile apps have no server. Anything needing the service-role key is called **over HTTPS against a deployed web app's Route Handler**; the key never enters the binary. Public config uses the `EXPO_PUBLIC_` prefix, and *anything* under that prefix is readable by anyone who unpacks the app.

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Publishable/anon key — RLS-protected access |
| `EXPO_PUBLIC_APP_NAME` | Display name; also read by `app.config.js` so the home-screen label and in-app branding cannot drift |
| `EXPO_PUBLIC_VENDOR_PORTAL_URL` | Where mobile links out to for registration, KYC, account deletion, privacy policy. Optional — links hide rather than break when unset |

**`.env` is gitignored and is not uploaded to EAS.** A build that bundles JS on EAS servers (`preview`, `production`) reads **EAS environment variables** instead, which must be set per environment with `eas env:set` and pinned by an `"environment"` field on the build profile. Skipping this produces a build that installs and then dies at startup — see `.plans/2026-07-28-vendor-mobile-preview-crash.md`.

**Configuration is validated without throwing.** `lib/constants.ts` exports `MISSING_CONFIG: string[]` and the root layout renders a `ConfigErrorScreen` when it is non-empty. A module-scope `throw` is a red box in a development build but a *silent process death* in a release build — do not reintroduce one.

### Component conventions — RN variant

The render/hook split is **unchanged**: every component with state, effects or handlers gets a companion `useComponentName.ts`, and the `.tsx` stays a pure render layer.

What differs: React Native has no CSS modules. Static styling lives in a co-located `ComponentName.styles.ts`, and in a theme-aware app it exports a **`makeStyles(tokens)` factory** that the component memoises — a module-level `StyleSheet.create` singleton would freeze one theme's colours at import time.

```ts
// ComponentName.styles.ts
export const makeStyles = (t: Tokens) => StyleSheet.create({ … })
```
```tsx
const { tokens } = useAppTheme()
const styles = useMemo(() => makeStyles(tokens), [tokens])
```

Static inline `style={{}}` remains prohibited; only genuinely dynamic values (a gesture-driven transform, a width from state) may stay inline. Pure display components with no state, effects, handlers or non-trivial styling are the only exception to the companion hook.

**A screen renders its own title, inside its own scroll container (2026-08-06).** `ScreenShell` pins only the action row; the title and subtitle travel down through `ScreenTitleContext` and are rendered by `<ScreenTitle />` wherever that screen's content actually scrolls — a `FlashList` header on the list screens, a `ScrollView` child on Dashboard and Settings. Any new screen must place `<ScreenTitle />` itself. **Forgetting it costs the title with no diagnostic**: the context's default is `null` and `<ScreenTitle />` renders nothing rather than throwing, deliberately — this app has no error boundary, so a throw here would take the whole screen down in a release build. Same shape of failure as the `initialRouteName` trap under Routing below: the code is valid, and the screen is simply wrong.

### Layout traps — where a style is silently ignored

Four library defaults quietly override or discard what a component asks for. All have cost build cycles in `ezzy-vendor-mobile`, and they share a failure mode worth naming: **the code is accepted, type-checks, lints, bundles and does the wrong thing.** No tool in the toolchain can see any of them. When a spacing, sizing or focus behaviour appears not to take on device, suspect the container before re-tuning the value.

**A horizontal `ScrollView` fills its cross axis.** React Native puts `flexGrow: 1` in the base style of *every* `ScrollView` — `baseHorizontal: { flexGrow: 1, flexShrink: 1, … }` at `react-native/Libraries/Components/ScrollView/ScrollView.js:1887-1892`, applied unconditionally at `:1763`. In a `flex: 1` column parent, a horizontal scroller therefore expands to fill all remaining *vertical* space, and its content container's default `alignItems: "stretch"` stretches every child to that height. A filter-chip strip built this way rendered chips roughly 400pt tall, filling half the screen, while `minHeight` and `paddingVertical` on the chip had no effect whatsoever. Pass `style={{ flexGrow: 0 }}` to the ScrollView itself — not `contentContainerStyle`, which is a different element — and set `alignItems: "center"` on the content container as a second line of defence. Vertical scrollers want the default and must be left alone.

**`gap` on a FlashList content container is inert.** FlashList v2 lays every cell out absolutely (`ViewHolder.js:44`, `position: "absolute"`), so a flex `gap` in `contentContainerStyle` has nothing to act on; `padding` *is* honoured, which makes the failure look selective. Row spacing goes through `ItemSeparatorComponent`. Two further details: a separator renders only when `trailingItem !== undefined` (`ViewHolder.js:32`), so the last row has none by design, and the cell memo compares `ItemSeparatorComponent` **by identity** (`:75`) — an inline arrow component remounts every separator on each render, so memoise it.

**A list header must be an element, never a component type.** The same reference-identity rule as `ItemSeparatorComponent`, with a worse symptom. React reconciles an element by its `type`, so `header={<Toolbar />}` written inline is stable across renders and `Toolbar` keeps its state; `ListHeaderComponent={() => <Toolbar />}` is a **new function identity every render**, which remounts the entire header subtree. `RefreshableList` therefore types its `header` prop as `ReactElement` to make the wrong form a type error. The symptom that found it: the Transactions header contains a search field, and remounting it dropped focus and closed the keyboard on every keystroke — the list itself looked perfectly fine.

**The tab bar's height is a constant, not a hook.** Anything that must clear the floating tab bar uses `TAB_BAR_HEIGHT + insets.bottom` from `theme/tokens.ts`, never a re-derived literal. The correct API is unreachable: `useBottomTabBarHeight` is vendored *inside* `expo-router` (`build/react-navigation/bottom-tabs/utils/`) and is not re-exported from the public entry point, which forwards only `./native` and `./elements`. Installing `@react-navigation/bottom-tabs` to obtain it is worse than hardcoding — expo-router carries its own copy, so a second install brings a **different** `BottomTabBarHeightContext` that the tab navigator never populates. That fix looks clean and silently returns nothing. The constant exists because the number was previously written out at two call sites that disagreed (49 in `SnackbarProvider`, 64 in `DashboardView`), with nothing able to catch the drift.

### Routing

`expo-router` on `standard-navigation`. **`@react-navigation/*` is forbidden** — removed from the SDK at 56. Auth gating uses `Stack.Protected` guards in `app/_layout.tsx`.

Two traps: a route file and a group index that both resolve to `/` collide silently (hence `(app)/dashboard.tsx`, not `(app)/index.tsx`), and typed routes regenerate only when `expo start` actually runs — no flag does it.

**A guarded `<Stack>` must set `initialRouteName` explicitly.** A false guard removes the screen from the navigator entirely. If that empties the stack — which happens on every auth transition, because the access gate spends a network round trip in `checking` with no guard passing — `StackRouter` falls back to `initialRouteName`, or, absent it, to `routeNames[0]`: the first *declared* `<Stack.Screen>`. In `ezzy-vendor-mobile` that was the deliberately unguarded `reset-password` screen, so sign-in, sign-out and vendor switch all landed on a "this reset link is missing its code" error. Point it at the unguarded anchor route (`index`), whose job is deciding where a user belongs.

`unstable_settings.anchor` does **not** substitute: it only sorts *undeclared* routes, while the router reads the navigator prop. Related: a "back to sign in" affordance should replace to `/`, never `/sign-in` — that screen sits behind a `!signedIn` guard, so the navigation is silently dropped whenever a session exists.

### Native modules that throw on import

`expo-notifications` throws **during module evaluation** on Expo Go for Android, taking down every module that imports it — including the root layout, producing a crash with no logs. It is loaded through a guarded accessor (`lib/pushModule.ts`) and every consumer goes through that:

```ts
const Notifications = loadNotifications()
if (!Notifications) return
```

A plain `import * as Notifications from "expo-notifications"` is a bug even when guarded at the call site, because the guard sits inside a file that never finishes loading. `import type * as … from "expo-notifications"` is fine — type imports are erased and emit no `require`.

Detect Expo Go with `Constants.appOwnership === "expo"`. It is deprecated, but its replacement `executionEnvironment` reports `storeClient` for both Expo Go *and* dev clients, which is precisely the distinction needed.

### Services and state

Services follow the web pattern — one file per domain, `async` functions, no React imports, map `DbRow` to clean types, return safe fallbacks. Types and service logic are **copied and adapted** from the web app, never imported across the repo boundary.

Server state is TanStack Query with an `AppState` focus manager and bounded AsyncStorage persistence. Writes are never queued offline.

**Pure logic that needs testing must live in its own module.** Tests run under `node --test --experimental-strip-types` with no test framework, so anything importing `lib/supabase/client` cannot load. Extract the testable part (`vendorMapping.ts`, `bookingErrors.ts`, `transactionTotals.ts`) and leave the Supabase call in the service.

### Store compliance is a build requirement

Read `.claude/skills/mobile-dev/SKILL.md` before implementing or reviewing a mobile feature. The rules that most often change code rather than metadata: permission minimalism (re-read the *merged* manifest after `expo prebuild` — dependencies add permissions you did not ask for), every blocked/empty state needing real copy and a way forward, push tokens counting as a device identifier in data-safety declarations, and Apple 4.2 requiring genuine native capability rather than a web wrapper.

---

## Git and Deployment

- Apps deploy independently to Vercel — one Vercel project per portal
- There is no shared CI/CD pipeline
- Environment variables are set in the Vercel project settings for each app
- The `./backbone` folder contains the Supabase project config — migrations are applied via the Supabase CLI (`supabase db push` or via the Supabase dashboard)
- Migrations are version-controlled and must be committed before being applied to the production DB
- **Each app folder is its own git repository.** The workspace root repo tracks only `architecture/`, `.plans/`, `.claude/` and the top-level Markdown — a commit for an app must be made **inside that app's folder**, because the root repo does not contain its history
- **Mobile ships through EAS Build**, not Vercel. Environment variables live in EAS (`eas env:set`) per environment, separately from the app's gitignored `.env`. See `ezzy-vendor-mobile/EAS-SETUP.md`

---

## What to Avoid

| Anti-pattern | Why |
|-------------|-----|
| `service_role_key` in client code | Bypasses all RLS — security critical |
| Filtering in app code instead of RLS | App-layer filtering can be bypassed; DB-layer cannot |
| Raw `setX` returned from hook when a named handler would be clearer | Makes the hook interface hard to understand |
| Importing directly from Supabase response without mapping | Raw DB shapes leak into components, making refactoring painful |
| Sharing types or utilities between apps via relative imports | Creates hidden coupling — use copy-by-intent instead |
| Editing a migration that has been applied | Can cause irrecoverable schema drift |
| Adding `NEXT_PUBLIC_` prefix to sensitive keys | Exposes secrets to the browser bundle |
| `import leaflet from "leaflet"` at the module level in any Next.js component | Breaks SSR — always use dynamic import with `ssr: false` |
| Importing `lib/supabase/admin.ts` from a client component or service file | Exposes `SUPABASE_SERVICE_ROLE_KEY` to the browser bundle — admin client is server-only |
| Calling `createClient().auth.*` directly in components instead of via `auth.service.ts` | Scatters auth calls — all auth operations go through the service wrapper |
| Adding access verification logic to RLS policies instead of separating it into a service | RLS is a security gate, not a UX layer — denial reasons belong in the app-level service |

**Mobile-specific (Expo apps):**

| Anti-pattern | Why |
|-------------|-----|
| `import * as Notifications from "expo-notifications"` at module level | Throws during evaluation on Expo Go/Android and takes the whole module graph above it down, crashing with no logs. Use `loadNotifications()` from `lib/pushModule.ts` |
| `@react-navigation/*` imports | Removed from the SDK at 56 — `expo-router` on `standard-navigation` is the only navigator |
| Any secret under `EXPO_PUBLIC_` | The prefix is inlined into the bundle; anyone who unpacks the app can read it |
| Session tokens in AsyncStorage | Unencrypted on disk. Use the SecureStore chunking adapter — a Supabase session exceeds iOS's ~2 KB Keychain cap |
| A module-scope `throw` for missing configuration | Silent process death in a release build. Report through `MISSING_CONFIG` + `ConfigErrorScreen` |
| Module-level `StyleSheet.create` in a theme-aware component | Freezes one theme's colours at import time — export `makeStyles(tokens)` instead |
| Optimistic write for booking approval | `validate_booking_status_transition` forbids `confirmed → pending`, so it cannot be undone. Use the deferred-commit pattern |
| Importing types or services from a web app across the repo boundary | Same copy-by-intent rule as between portals, plus the toolchains are incompatible |
| Assuming a feature verified on Android is done | No phase is complete until both platforms are exercised, and iOS has never been run here |
