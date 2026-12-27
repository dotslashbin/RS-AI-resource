# Affiliate sign-up and the Getting Started guide

**Date:** 2026-11-30
**App / scope:** `affiliate/` (sign-up on the sign-in page, a server route, the guide, the "no code yet"
states). ⚠️ **Cross-app, flagged up front (approval gate: more than one app):**
1. **`backbone/`**: one migration (M1, approval gate: schema), plus test cases in plan 1's T1.
2. **`command/`**: one label for the new code source `signup` (I3, two lines + a test). Moves plan 2's P4
   target (a Command redeploy).
3. **`affiliate/`** gains a **server route and `SUPABASE_SERVICE_ROLE_KEY`** (security gate; reverses
   `affiliate/AGENTS.md` and plan 3's S2 check).
4. **Hosted Supabase Auth** (staging, then production): the "Confirm signup" email path (👤 dashboard).
5. **Possibly `backbone/supabase/config.toml`**: local `enable_confirmations`, only if D10's path needs it locally.

No vendor or booker code changes.
**Status:** IN PROGRESS — stages 1–4 ✅ and this plan's staging checks ✅ (S1–S6 all ✅ 2026-12-06; I8, I9 and F35 added 2026-12-05 and passed on the user's phone on the `939cb75` staging build). B1 ⏸ (D10 resolved as (b) 2026-11-30 without the probe); I6 decided 2026-12-06 (A for launch, B after). Approved 2026-11-30 (stages 0–4). — release: staging ✅ for this plan (plan 3's S6/S7 still to run on the same build) · production ⬜ (joins plan 3's release) · **2026-12-10: production 🔄** — migrations and the affiliate app live 2026-12-09; Command promoted 2026-12-10; production checks to run
**TAOCP:** M1 (starter-code generation: random code with a retry on collision). Every other item is UI,
auth, schema or framework work, so no TAOCP line.

> Lets anyone become an affiliate from the sign-in page, agreeing to the referral terms. The first
> sign-in then opens a guide whose job is to get the new affiliate to **create their own referral
> code**. Theme carried over from plans 1–3: **the app draws, the database decides.** The code rules
> stay in plan 1's functions (`check_my_referral_code`, `change_my_referral_code`). Sign-up writes the
> same three things the gate already requires, and nothing else.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = blocker (must ship for the feature to work) · I# = important · M# =
> migration (approval gate, drafted inline, not written) · D# = decision · F# = finding (verified) ·
> L# = manual local check (run with `/sim-manual-test`) · S# / S6.# = this plan's staging step / staging
> check · P# = production step · C# = commit hand-off. "Plan 3 S7", "plan 3 F29" =
> `2026-11-27-affiliate-app.md`; "plan 2 P4" = `2026-11-23-affiliate-command.md`; "plan 1 D4" =
> `2026-11-14-affiliate-data-layer.md`; Q# = the discovery log `2026-11-02-affiliate-dashboard-discovery.md`;
> "preview F2", "preview screen 5" = `.plans/previews/affiliate-signup-guide/README.md`. All other
> numbers are local to this plan.

Predecessors: plans 1–3 (plan 3 is mid-staging); overlaps the booker plan
`2026-10-29-booker-email-confirmation-flag.md` (same confirm-email questions; F17, D10). Design: the preview
`.plans/previews/affiliate-signup-guide/` (11 screens), **approved by the user 2026-11-30**. Successor:
none. **This plan joins plan 3's release:** plan 3's S7 checks run on the app *with* these features, and
plans 1–3 plus this one go to production together, after staging is green and the user says go.

---

## ▶ RESUME HERE (updated 2026-12-06 — this plan's staging is green; plan 3's S6/S7 is next)

- **Where it stands (2026-12-06):** stages 1–4 ✅; staging S1–S6 ✅ (S6.1–S6.8 all ✅). Extras added at the user's request
  and on staging: I8 Share link (`95bf7f0`), I9 the hamburger and Change code colour + the F35 fix (`a14dfb7`), all
  checked by the user on their phone. B1 ⏸ (not needed under D10 b). I6 decided (A for launch, B after).
- **Live where:** **staging** = affiliate rebuilt by the user 2026-12-06 from `939cb75` (v0.3.0 = `a14dfb7` + version
  bump, `release/version-0.2.0`, pushed) **with `NEXT_PUBLIC_VENDOR_URL` set** (F36); Command from `release/version-0.36.0`
  (S5); M1 applied (S1). This rebuild is what plan 3's P3 promotes (`dpl_` id not recorded). **Production:** untouched.
- **Open, for the user to close:** F22, F27–F29, F31 (fixed in code 2026-12-04, plan 3's fix batch). F36 closed 2026-12-06.
- **Moved out:** I10 → `.plans/2026-12-06-affiliate-payout-self-entry.md` (its own plan and release).
- **Next:** plan 3's S6 accounts and S7.1–S7.17 on the same staging build, in a new session from
  `.plans/2026-11-27-affiliate-app.md`. Then production with plans 1–3 (P0–P6 here; P3 needs the production vendor URL).

### Earlier resume notes (superseded 2026-12-06)

- **Done so far:** the preview (approved 2026-11-30); this plan (approved 2026-11-30); stage 0 ⏸ parked by
  the user; stages 1–3 built 2026-11-30 (M1 written; B2–B5, I3, I5 machine-verified; see each item).
- **Live where:** local: stages 2–3 code built and machine-checked, M1 written but not applied · staging: plan 3's app without these features (`release/version-0.2.0`,
  `ea6fccd`) · production: untouched.
- **Next (2026-11-30, end of stage 4):** stage 4 ✅ (L1–L12, docs). 👤 C1: commit the four drafts (branch choice
  first: backbone and command sit on `feature/share_offering_list`). Then stage 5 inside plan 3's stage 5:
  run the parked B1 probe on staging first (needs staging's service-role key and an inbox), then S1–S6.
  Findings F27–F31 (dev service worker, cosmetics) and F22 (Command lint) wait for your decision.
- **Earlier next (superseded):** stage 1 ✅ (M1 applied locally, T1 127/127, lint clean); `affiliate/.env.local` has the
  local secret key and `NEXT_PUBLIC_APP_URL=http://localhost:3003` (F25). Start stage 4 (`/sim-manual-test` L1–L12). Locally the confirmation email is not delivered while the Edge
  runtime is stopped; read the link from the `notifications` row (read-only SQL) or run
  `npx supabase functions serve`.
- **Superseded (approval gate, done):** the approval gate. Approve the plan (D5–D9 recommendations, M1, the service-role-key gate, the
  Command label, and **stage 0's staging probe**, which creates and then deletes one throwaway account on
  staging). Then stage 0 (B1, staging probe → D10) and stage 1 (M1 on local) can run in either order.
- **Watch out for:** (1) **no app in this workspace sends a sign-up confirmation email today.** Booker,
  vendor and Command all create users with `email_confirm: true` (F6). Staging and production have
  `disable_signup: true` (F17), and local GoTrue can't answer how hosted Auth behaves. B1 is a **staging**
  probe that shares its questions with the booker plan `2026-10-29-booker-email-confirmation-flag.md`
  (R1–R3, never run). Its answers settle D10 for both plans. (2) The starter code must **never be shown**, anywhere the
  affiliate or a vendor could copy it (B5). (3) Plan 3's S5 Command deployment id was never recorded.
  I3 redeploys Command again, so record only the **last** one for plan 2's P4.

---

## Scope

**In:**
- Sign-up from the existing sign-in page (preview screens 1–4): name, email, password ×2, one required
  agreement to the referral terms (Deals & Rewards Policy), Terms of Use and Privacy Policy, and a
  confirm-your-email step (D3).
- A server route that creates the account, the profile, the portal grant, the `affiliates` row with a
  hidden starter code, and the consent rows, rolling all of it back on failure (vendor's pattern).
- The Getting Started guide (preview screens 5–9): vendor's guide, in affiliate tokens. It opens on
  **Create your referral code** while the affiliate has no code of their own. The compass in the header
  reopens it.
- "No code yet" everywhere the code shows: the Overview nudge (screen 10), the Vendors code card, and
  Settings.
- Copy changes for "invite only" (sign-in page, `affiliate/AGENTS.md`, docs).

**Out (named so they aren't built by accident):**
- **The ezzy.ph website.** The user will make the Deals & Rewards Policy and the Refer & Earn page match
  the app (D1, D9). No agent change to ezzy.ph.
- Changing the commission rule (stays 1% of Ezzy's fee after tax, discovery Q34/Q35).
- Turning an **existing** Ezzy account (vendor, booker, Command staff) into an affiliate by sign-up.
  Command's import already does that (plan 2). Sign-up only creates new accounts (D6).
- Captcha, sign-up rate limiting beyond Supabase's own, and a Command "new sign-ups" notice (Deferred).
- Payout details: still entered by Command only (Q46).

## Assumptions (stated, not confirmed)

| # | Assumption | If wrong |
|---|---|---|
| A1 | Hosted GoTrue refuses a password sign-in for an unconfirmed user (`mailer_autoconfirm: false`, F17), and **some** way of mailing a confirmation link works with `disable_signup: true`: GoTrue's own (`auth.resend({ type: "signup" })` after `createUser({ email_confirm: false })`), or the app minting one (`admin.generateLink({ type: "signup" })` → `hashed_token` → its own confirm route → `verifyOtp`). | B1's staging probe answers it and D10 picks the path. If neither works, D3 goes back to the user ("sign in straight away" is the fallback). |
| A2 | The confirmation link returns to the affiliate origin as an implicit `#access_token…&type=signup` and supabase-js signs the user in. `lib/supabase/client.ts` latches recovery only on `type=recovery`, so a signup link is an ordinary sign-in. | Applies to D10 (a) only; (b) lands on the app's own confirm route instead. B1 records the real shape; B3 adds the handling. |
| A3 | Hosted Auth SMTP (Resend, `no-reply@ezzy.ph`) is configured on staging and production (`architecture/supabase-production-setup.md:23`), so GoTrue-sent confirmations send the way recovery emails already do. GoTrue emails count against Auth's **30/h** email limit (booker pre-release F8). | S3 checks SMTP and the limit before S6. Only matters if D10 = (a). |
| A4 | The default rate applies to a self-signed-up affiliate with no `commission_rate_percent` (`20261127000001_affiliate_my_terms.sql:32`, `coalesce(a.commission_rate_percent, s.affiliate_default_rate_percent)`). | It does, by reading. Nothing to do. |
| A5 | The user updates ezzy.ph before production (D1). | Production is not blocked by the agent. The user owns this as P0. |

## Findings (verified 2026-11-30 by reading the files named)

### F1 — Where the referral terms are
ezzy.ph's Terms of Use (`https://ezzy.ph/terms-use/`) has **no affiliate section**. The referral terms
are §3–9, §15 and §21 of the **Deals & Rewards Policy**, `https://ezzy.ph/deals-rewards-policy/`
(effective 23 August 2026). `/affiliate-terms/` and `/affiliate-program/` return 404. It is in no
app's `lib/legal.ts`. → B2 adds it to `affiliate/lib/legal.ts` (trailing slash, as that file's header requires).

### F2 — The published rate differs from the app's  → D1
Policy §4: "1% of the applicable completed transaction value" (₱10,000 → ₱100). Refer & Earn: "1%
commission on eligible transactions". The app: 1% of Ezzy's fee after tax (≈ ₱9.68). **D1: the user will
make the website follow the app.** Recorded as P0 (👤) before production.

### F3 — ezzy.ph has its own affiliate sign-up form  → D9
`https://ezzy.ph/refer-earn/` has a "Generate My Referral Link" form that collects name, email, mobile
and payout details. It is a second way in and collects payout details the app keeps from affiliates (Q46).

### F4 — Every affiliate must have a code  → D2, M1
`affiliates.referral_code text not null unique`, `^[A-Z0-9]{4,32}$`
(`backbone/supabase/migrations/20260917000001_affiliates_and_vendor_referrals.sql:58-60`).

### F5 — How a code's source is recorded, and what it triggers
- The guard writes the registry row with `source = coalesce(current_setting('app.referral_code_source'), 'command')`
  (`20261118000002_affiliate_referral_codes.sql:150-152`), and the record trigger writes a change row with
  the same source (`:180-189`).
- The 30-day limit counts **only** `source = 'affiliate'` changes (`:302-305`). So a starter code written
  with any other source does not use up the limit, and the first pick through `change_my_referral_code`
  starts the 30-day window, as the guide's copy says.
- ⚠️ **Every non-import UPDATE sends "Your referral code has changed … Your old code X still credits
  you"** (`:193-205`). The first pick would name the hidden starter code. M1 suppresses that.
- The source CHECKs on both tables allow only `backfill, command, affiliate, import` (staging, read-only
  2026-11-30: `affiliate_referral_codes_source_check`, `affiliate_referral_code_changes_source_check`).
- The affiliate can read their own registry rows, including `source` (RLS "affiliates read their own
  referral codes", `:92-96`). The app already selects it (`affiliate/services/referralCodes.service.ts:25`).
  So **"no code yet" = the current code's source is `signup`**. No new read function is needed.

### F6 — No app sends a sign-up confirmation email today  → D3, B1
Booker (`booker/app/api/register/route.ts:65`), vendor (`vendor/app/api/auth/register/route.ts:122`) and
Command (`command/lib/users/createAccount.server.ts:49`) all call `admin.createUser({ email_confirm: true })`.
Local `config.toml:224` has `enable_confirmations = false`. D3 (confirm first) is new ground, hence B1's staging probe (F17).

### F7 — Vendor's register route is the pattern  (`vendor/app/api/auth/register/route.ts`)
Validate → `admin.createUser` → look up the status, role and portal ids → profile `active` → `user_portals`
→ domain rows → **consent rows last** (`:213-240`, because `legal_acceptances.user_id` is `on delete set
null` and a consent row written before a failure would outlive the rollback) → `rollback()` deletes in
reverse (`:108-118`). Errors from `createUser` are mapped by `createUserFailure` (`vendor/lib/registration`).
Consent rows come from `buildAcceptanceRows` (`vendor/lib/legalAcceptance.ts:32-60`): the URL is resolved
server-side, and the version is the client-reported one, length-capped.

### F8 — The new-user trigger makes a pending profile
`handle_new_user()` inserts `profiles (id, full_name, email, status_id = 3 pending_activation)` from
`raw_user_meta_data.full_name` (`20260504000002_schema.sql:111-127`). The route sets it `active`, as vendor
does (`:153-159`). Sign-in is still blocked until the email is confirmed (A1).

### F9 — The gate needs exactly three things
`isAffiliateAllowed`: profile `active`, a `user_portals` row for `affiliate`, an `affiliates` row
(`affiliate/lib/affiliateGate.ts`). The route writes all three, so a confirmed sign-up passes the
existing gate unchanged.

### F10 — Command's import is the affiliate-row precedent
`command/app/api/affiliates/import/route.ts:194-205` creates the user, then inserts `affiliates` and
deletes the user if that fails. `created_by` is nullable (`20260917000001:61`), so a self sign-up sets
`null`.

### F11 — Consent CHECKs don't allow an affiliate sign-up yet  → M1
`legal_acceptances_source_check (source in ('booker_signup','vendor_registration'))` and
`legal_acceptances_document_key_check (… 'terms','privacy','acceptable','refunds','cookies')`
(`20260819000001_legal_acceptances.sql:45-48`). `affiliate/lib/legal.ts` has no `LEGAL_VERSION` or
`CONSENT_KEYS`, because its header assumes no sign-up.

### F12 — Both code-source label maps are closed unions  → I3, B5
Command: `CodeSource = "backfill" | "command" | "affiliate" | "import"` and `codeSourceLabel`
(`command/lib/affiliateDisplay.ts:148-161`), `ReferralCodeSource` (`command/services/affiliates.service.ts:293`).
Affiliate: `codeSourceLabel` (`affiliate/lib/codeDisplay.ts:23-30`). A `signup` row would render a blank
label in both.

### F13 — Vendor's guide is Radix; affiliate has no Radix  → D5
`vendor/components/dashboard/GuideModal/GuideModal.tsx` uses `@radix-ui/react-dialog` and `react-tabs`.
Its once-ever auto-open (a localStorage flag) is in `useGuideModal.ts:56-75`, and its items in
`guideItems.ts` are tested as documentation. `affiliate/AGENTS.md`: "No Radix or shadcn components yet".
Adding a package is a gate.

### F14 — Existing pieces the guide reuses
- The code form's logic: `affiliate/components/settings/CodeChangeForm/useCodeChangeForm.ts` (live check
  through `check_my_referral_code`, save through `change_my_referral_code`).
- The code card: `affiliate/components/vendors/ReferralCodeCard/` (copy code / copy link).
- The header: `affiliate/components/layout/AppHeader/AppHeader.tsx` (theme and bell icon buttons; the
  compass joins them).

### F15 — Self-referral gets easier  → I6
Anyone can now sign up as an affiliate and register a vendor with their own code. Q8 refuses the caller
as referrer only on Command's manual credit. Q21's controls assume Command creates every affiliate.
**The money control that remains:** a withdrawal needs payout details that only Command enters (Q46),
and Command reviews each withdrawal (Q21, reworded 2026-11-14).

### F17 — Hosted Auth refuses public sign-ups; a booker plan already asked the same questions  → B1, D10
- Staging and production: `disable_signup: true`, `mailer_autoconfirm: false`, email the only provider
  (read from `/auth/v1/settings`, `2026-10-27-booker-v1-pre-release.md:88-95`, F6). `admin.createUser` is
  not gated by the flag. Whether `resend` / `generateLink({ type: "signup" })` are is undocumented.
- `2026-10-29-booker-email-confirmation-flag.md` (DRAFT, stage 0 never run) plans the same probes on
  staging: R1 (does `generateLink` signup work with `disable_signup`), R2 (does it **send** GoTrue's
  mail or only return the link), R3 (`verifyOtp({ token_hash, type: "signup" })` server-side). It notes
  that **`generateLink` replaces `createUser`**, it does not follow it (`GoTrueAdminApi.d.ts:150`), and that
  local can't answer any of it (different GoTrue settings, no Resend).
- Its F4 applies here too: an unconfirmed account is fully provisioned and nothing purges it, so the
  address stays taken (D6's sentence plus "Send it again" covers the person; Command's list shows them).
- Production's Auth email limit is **30/h** and counts GoTrue mail only (pre-release F8). Notification
  emails (the Edge Function → Resend) don't count, and on staging they go to `cto@ezzy.ph`.

### F18 — The draft M1 would have dropped `kiosk_booking` from the consent sources  (stage 1, 2026-11-30)  ✅ fixed before writing
`legal_acceptances_source_check` is `('booker_signup','vendor_registration','kiosk_booking')` since
`20260829000001:275` (read on staging, read-only, 2026-11-30). The plan's draft listed only the first two,
which would have made every kiosk walk-in's consent insert fail. The written migration keeps all three
plus `affiliate_signup`, and T1 asserts `kiosk_booking` is still allowed.

### F19 — Local Supabase answers the API half of D10 (b)  (stage 2, 2026-11-30)  📝
Throwaway users on the **local** stack, deleted after (scratchpad `probe/local-probe*.mjs`):
`generateLink({ type: "signup" })` creates an unconfirmed user; password sign-in is refused with
`email_not_confirmed` (400); `verifyOtp` returns a session and sets `email_confirmed_at`; a newer link
invalidates the older one (`otp_expired`, 403); after confirmation `generateLink` signup →
`email_exists` (422). For an existing unconfirmed user, `generateLink({ type: "magiclink" })` (no
password) + `verifyOtp({ type: "magiclink" })` also confirms the email. **So the build uses
`createUser({ email_confirm: false })` (vendor's order and rollback) and `magiclink` links for both
the first email and "Send it again".** The `signup` type needs a password in the TypeScript types, and
"Send it again" has none. ⚠️ Staging (`disable_signup: true`) is still unmeasured: the parked B1 probe.

### F20 — The confirm link lands on `/?confirm=<token_hash>`, not a server route  (stage 2, 2026-11-30)  📝 changed from B2's text
The app's session lives in the browser client (`lib/supabase/client.ts`, implicit flow), so a server
`GET /api/auth/confirm` could not hand it over without new cookie plumbing. Instead `client.ts` spends
the token with `verifyOtp` at load, `useAppShell` awaits `confirmSignupReady()` before its gate, and a
failed token takes the recovery path's error route (`signup_link_invalid` in `lib/authHashError.ts`).
The confirmation notification never appears in the bell (`services/notifications.service.ts` excludes
the type), so its one-time link is email-only.

### F21 — The guide's first-visit auto-open covered every page in the existing Playwright specs  (stage 3, 2026-11-30)  ✅ fixed
The first full run failed 11 Vendors/Commission specs: the modal made the page inert. The gallery now
marks the guide seen unless `?guide=auto` (`app/ui-gallery/useGallery.ts`). An affiliate with no code
still gets the guide regardless (D7), so the `fresh` specs close it first.

### F22 — Pre-existing: Command's lint has 21 problems in files this plan does not touch  (stage 3, 2026-11-30)  🔄 fixed in code 2026-12-04 (plan 3 fix batch, stage B), verified by lint 0 / tsc 0 / test 332/332 / build 0 / Playwright 133/133, left open for you to close — **decided 2026-12-04 (you): fix all 21 in this release** (same backlog as plan 2 F24). Touches unrelated Command files: needs its own machine checks (tests, tsc, build, Playwright) and a **new Command staging deploy**, which moves plan 2's P4 target off `command-6al0ufj4f…` again; do it before the tester's run
`npm run lint` in `command/` reports 16 errors and 5 warnings in `app/api/users/route.ts`,
`components/closures/ClosureQueue/`, `hooks/mutations/…`, `services/users.service.ts` and others. The three
files I3 changed lint clean (`npx eslint` on each). Not fixed here (surgical changes).
**Fix (2026-12-04, plan 3 fix batch stage B, branch `release/version-0.36.0`):** re-counted 21 (16 errors, 5 warnings);
now **0**, no rule disabled. 14 `no-explicit-any` and 2 more in `useCreateVendor`/`useUpdateVendor` were casts on
PostgREST embeds or a `statuses` lookup; each `as any` became the shape the code already read (`{ name?: string } | null`,
`{ status?: string } | null`, `{ id: number } | null`, typed `user_portals`/`user_roles` rows), so the emitted JavaScript
is the same (TypeScript casts are erased). `app/not-found.tsx`: `<a href="/">` → `<Link href="/">` (⚠️ the one runtime
change: a client-side navigation instead of a full page load; same destination). `ClosureQueue.tsx`: dropped the unused
`active` from the destructure (the hook still returns it). `lib/constants.ts`: dropped the unused `VendorStatus` import.
`useAppShell.ts`: dropped the unused `Dispatch`/`SetStateAction` imports; the notifications effect now reads a
`currentUserId` local and depends on `[currentUserId]`, the same value its old `[currentUser?.id]` deps tracked.
Machine: `npm run lint` 0, `npx tsc --noEmit` 0, `npm test` 332/332, `npm run build` 0, Playwright 133/133 (6.2 min).
Not machine-proven: the 404 page's "Back to Ezzy Command" link (no spec covers it) and the access-check / role-gate
paths' identical behaviour beyond the type change (no runtime change was made there; covered by the suite's existing cases).

### F23 — No `server-only` import in `lib/supabase/admin.ts`  (stage 2, 2026-11-30)  📝 changed from B2's text
B2 said to copy vendor's admin client "with `import "server-only"` as vendor has it". Vendor's has no such
import, and the package is not a dependency here (adding one is a gate). The guard is instead
`lib/serviceRoleKeyScope.test.ts`: only `lib/supabase/admin.ts` names the key, only `app/api/` and
`*.server.ts` modules import it, and no `"use client"` file imports a `*.server` module. It caught one
real slip during the build (a log line naming the key in the register route).

### F24 — Two T1 harness slips on the first runs  (stage 1, 2026-11-30)  ✅ fixed
(1) The `kiosk_booking` case passed a boolean to `pg_temp.expect` (text only), the same slip as plan 3 F21.
(2) The "still notifies" case combined the change and the check in one `a and b` expression; SQL does not
promise left-to-right evaluation, so the `exists` ran first. Split into two cases. Neither was a migration
defect.

### F25 — The local key line used `NAME: value`  (2026-11-30)  ✅ fixed
`affiliate/.env.local` had `SUPABASE_SERVICE_ROLE_KEY: …` (YAML style), which dotenv does not read. The
value was right: the **Authentication Keys → Secret** key (`sb_secret_…`, matched against
`npx supabase status` without printing it), not a Storage (S3) key. The separator was changed to `=`.

### F26 — The spent confirm token stayed in the address bar  (L6, 2026-11-30)  ✅ fixed
After a successful confirm the URL kept `?confirm=<token>` (and the history entry). Traced in the page:
`client.ts`'s `history.replaceState` ran, then Next's app router (`app-router.js`) wrote its initial URL,
token included, back as it mounted. Fixed in `lib/supabase/client.ts`: after `verifyOtp` succeeds, wait for
the load event plus one task, then `location.replace` the clean URL (the session is already stored, so the
person lands signed in); `confirmSignupReady()` never resolves on that path, so the shell keeps its spinner.
Re-run with a fresh account: real `GET /`, URL `http://localhost:3003/`, guide on step 1. The token was
one-time, so a replay could not sign anyone in; the fix is about not leaving it in history.

### F27 — Pre-existing: the service worker serves stale dev chunks  (L6, 2026-11-30)  🔄 fixed in code 2026-12-04 (plan 3 fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70 (the new spec fails on the old code), left open for you to close — **decided 2026-12-04 (you): don't register the worker under `next dev`, affiliate app only** (production unchanged; Command's copy stays, plan 2 F43)
`public/sw.js` (plan 3, copied from command) caches `/_next/static/`. In `next dev` chunk names carry no
content hash (`app/page.js`), so after a code change the browser kept running the old `client.ts` until the
worker and its `offline-v2` cache were cleared (two of the first F26 fix attempts looked like failures
for this reason). Production chunks are hashed, so deployed builds are not affected. Options: skip
registration in development, or clear site data when testing a change locally.
**Fix (2026-12-04):** `useAppShell.ts` returns early from the registration effect when `NODE_ENV === "development"`;
`public/sw.js` and production are unchanged (the smoke test still fetches `/sw.js`). A worker a browser registered
before this keeps running until site data is cleared once (`affiliate/AGENTS.md` updated). Spec: smoke "is not
registered under next dev".

### F28 — The sign-up form's error line can sit below the fold  (L12, 2026-11-30)  🔄 fixed in code 2026-12-04 (plan 3 fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70 (the new spec fails on the old code), left open for you to close — **decided 2026-12-04 (you): scroll the error into view and focus it** (layout unchanged). Code change + next affiliate deploy
At an ~800px-tall window the red line under the policy links (e.g. the D6 sentence) renders below the
visible area; the person has to scroll to see why nothing happened. Option: move the error above the
agreement, or scroll it into view.
**Fix (2026-12-04):** `useSignUpForm.ts` counts each error shown and, after render, scrolls the line into view
(`block: "nearest"`) and focuses it (`tabIndex={-1}` on the `role="alert"` line; looked up by id because the lint's
`react-hooks/refs` rejects a returned ref). Layout unchanged. Spec at a 560px-tall window: focused and fully in view.

### F29 — The guide's tab strip shows a horizontal scrollbar  (L6/L10, 2026-11-30)  🔄 fixed in code 2026-12-04 (plan 3 fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70 (the new spec fails on the old code), left open for you to close — **decided 2026-12-04 (you): hide the scrollbar** (`scrollbar-width: none` + WebKit equivalent on `.tabs`; still scrollable). Next affiliate deploy
In Chromium on Linux (classic scrollbars) a grey scrollbar shows under the tabs; the preview had none.
Option: `scrollbar-width: none` on `.tabs` (the edge fade already says there is more).
**Fix (2026-12-04):** `GuideDialog.module.css` `.tabs` `scrollbar-width: none` + `.tabs::-webkit-scrollbar { display: none }`;
`overflow-x: auto` kept. Spec checks both computed values at 390px. A visible WSLg look is still to do.

### F30 — "New to Ezzy Affiliate? Create an account" wraps to two lines  (L1, 2026-11-30)  ✖ accepted as is — **decided 2026-12-04 (you): no change** (two lines reads fine)
The 252px panel puts the link on its own line; the preview showed one line.

### F31 — Two copy lines assume a code exists  (L8, 2026-11-30)  🔄 fixed in code 2026-12-04 (plan 3 fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70 (the new spec fails on the old code), left open for you to close — **decided 2026-12-04 (you): fix both texts** (while no code is chosen, point to "Create your referral code"). Next affiliate deploy
While only the starter code exists: Settings' subtitle "Your referral code and the codes you have used
before.", and Vendors' empty state / Overview's "Your vendors" card "Share your link…" (there is no link yet).
**Fix (2026-12-04):** while `codeChosen === false`: Settings' subtitle "Create your referral code to start referring
vendors."; Vendors' empty state "Create your referral code, then share your link to refer a vendor. They appear here as
soon as they sign up."; the Overview card "No vendors yet. Create your referral code to refer one." (`YourVendorsCard`
gained `noCodeYet`). The usual texts otherwise. Spec on the `fresh` and `empty` fixtures.

### F32 — Staging's confirm link points at `affiliate-gamma-rust.vercel.app`, which answers 404  (S6.1, 2026-12-05)  ✅ DONE — closed by the user 2026-12-05 — **decided 2026-12-05 (you): option (a)** → 🔄 2026-12-05: the user redeployed staging (`affiliate-fctui85l9-thumbtapers-projects.vercel.app`, environment staging, `release/version-0.2.0`, Ready; `dpl_` id not read); 🤖 `og:image` on `staging-affiliate.ezzy.ph` is now `https://staging-affiliate.ezzy.ph/icons/icon-512.png`, and the re-run S6.1 link points at `staging-affiliate.ezzy.ph` and confirmed the account. Closed by the user 2026-12-05; production's P4 note stands
Seen on `dpl_4TbEn5w2prTxuKwx3mRL6xBrqcFo` (`6c76539`). The `affiliate_signup_confirm` notification for
`s6-test-1@example.com` holds a link to `https://affiliate-gamma-rust.vercel.app/?confirm=…` (read-only SQL, host
and path only), and that host answers **404** (`curl -sI`), so the account can't be confirmed. The same build's
`og:image` is `https://affiliate-gamma-rust.vercel.app/icons/icon-512.png`. `lib/siteUrl.ts` `resolveSiteUrl()`
(used by `lib/signupEmail.server.ts:26`) falls back to `VERCEL_PROJECT_PRODUCTION_URL` only when
`NEXT_PUBLIC_APP_URL` is empty, so **this build ran without `NEXT_PUBLIC_APP_URL`**, even though plan 3's S2 records
it as set to `https://staging-affiliate.ezzy.ph`. Not verified why (the agent can't read Vercel env vars). Likely
causes: the variable isn't attached to the environment this deployment was built for, its value is blank, or the
build reused a cache from before it was added.
**Risk beyond staging:** once the production custom domain is added to this Vercel project,
`VERCEL_PROJECT_PRODUCTION_URL` becomes the production host, so a staging build without the variable would send
staging tokens to **production's** app. Production's P4 should check that `NEXT_PUBLIC_APP_URL` is in the
production build, not only in the env list.
**Fix (👤, proposed):** Vercel → affiliate project → staging env: check that `NEXT_PUBLIC_APP_URL=https://staging-affiliate.ezzy.ph`
(Config, attached to staging); redeploy with the build cache off; record the new deployment id (it becomes what
plan 3's P3 promotes). 🤖 Check that `og:image` shows `staging-affiliate.ezzy.ph`, then re-run S6.1 (a fresh sign-up,
or "Send it again" on `s6-test-1` after its 5-minute throttle) and S6.3–S6.6.

### F33 — After the guide creates the code, Settings shows the starter code until a reload  (S6.3/S6.4, 2026-12-05)  ✅ DONE — closed by the user 2026-12-05; fixed in code 2026-12-05 (the user: "fix F33 now, then I'll redeploy"), committed as affiliate `1850a4f`, **verified on staging 2026-12-05 by the S6.4 re-run**
Seen on staging (`affiliate-fctui85l9-…`) as `s6-test-2`. Settings was open (in its "Create your code" state) when
the code was made in the guide (opened from the compass). Behind the guide, and after closing it, Settings changed
to its "code chosen" layout but showed **the starter code** as "Your referral code", with a **Copy code** button, and
named it in the keep-note ("Links you've already shared keep working. NEW… will still credit you…"). The starter
string was in the page's DOM. After a reload, Settings showed `S6TESTTWO` and listed only `S6TESTTWO`
(`s6_3c-created.png`, `s6_4b-settings-noreload.png`, `s6_4b-settings-reload.png`). The database was right
throughout.
**Cause (read in the code, not proven by a fix):** `components/settings/SettingsPage/useSettingsPage.ts` and
`components/vendors/VendorsPage/useVendorsPage.ts` load their own `code` once, on mount. The guide's `onCodeCreated` →
the shell's `refreshCode` only flips `codeChosen` to `true`, so the page shows the "chosen" layout with its stale
`code`. **Vendors has the same pattern** (`codeKnown` → code and `?ref=` link from the stale `code`). That is inferred
from the code, not seen. Overview doesn't show the code. Local L7 created the code with Overview behind the guide,
which is why it wasn't caught.
**Fix (2026-12-05, affiliate, committed as `1850a4f`):** the shell context now also carries the `code` it already reads
(`shellContext.ts`, `SignedInShell.tsx`). `useSettingsPage.ts` and `useVendorsPage.ts` re-read when it changes,
and report `loading` while their own copy differs from it, so a stale starter is never drawn, not even for one
frame. New spec in `visual-tests/signup-guide.spec.ts`: "creating the code with Settings / Vendors open shows the
new code there, never the starter (3b F33)". **Red first:** Vendors failed on the old code (the new code never
appeared). Settings first failed on F34; with F34 fixed and only the Settings part of this fix taken out, it failed
the same way, and passed once the fix was restored. **Machine:** `npx tsc --noEmit` 0, `npm run lint` 0, `npm test`
160/160, `npm run build` 0, `npm run test:visual` 72/72 (70 + the 2 new), no `SUPABASE_SERVICE_ROLE_KEY` in
`.next/static`. **Staging (2026-12-05):** committed as `1850a4f`, deployed to staging by the user, S6.4 re-run ✅ (see the S6 table).
**Live, local (2026-12-05, `/sim-manual-test`):** with **Settings** behind the guide (`t9-test-1`) and with **Vendors**
behind it (`t9-test-2`, the case staging couldn't cover): the guide's field found by its label, all ids unique (F34);
the exact starter string in the page in **0/69** and **0/70** checks over 4 s after Create; the page showed the new
code without a reload. SQL: change rows `NEW… → T9TESTONE / T9TESTTWO` source `affiliate`, no code-changed notification.

### F34 — The code form's ids clash when Settings and the guide show it together  (found fixing F33, 2026-12-05)  ✅ DONE — closed by the user 2026-12-05; fixed in code 2026-12-05 (`1850a4f`), seen on staging in the S6.4 re-run (the guide's field is found by its label with Settings behind)
`components/settings/CodeChangeForm/CodeChangeForm.tsx` hard-coded `id="code-new"`, `code-msg` and `change-title`.
With Settings in its "Create your code" state behind the guide, both copies render. The guide's label, error
description and section title then pointed at the **Settings** copy: the guide's field had no accessible name
(Playwright snapshot: `textbox` with no name; Settings' named "Your code Your code"). Clicking the guide's label
focused the field behind the dialog. **Fix:** `useCodeChangeForm.ts` takes ids from React's `useId()` and returns
them as `ids`; the `.tsx` only uses them. `visual-tests/withdraw-settings.spec.ts` now finds the message as the
"Change your code" region's alert instead of `#code-msg`. Verified by the same runs as F33 (the F33 Settings spec
fills the guide's field by its label).


### F35 — A sidebar toggle made at one width carries into the other  (I9 live local, 2026-12-05)  ✅ DONE — closed by the user 2026-12-05 after testing on their phone ("tested on my phone, all good"); fixed in code (2026-12-05, affiliate `a14dfb7`; affiliate staging redeployed by the user 2026-12-05 from `939cb75` (= `a14dfb7` + the 0.3.0 version bump only, checked with `git diff --stat`; on `origin/release/version-0.2.0`); 🤖 the served JavaScript holds "Hide the menu" and "Link copied. Paste it anywhere to share.")
Seen on local: on desktop, hide then show the sidebar (state "open"), then narrow the window to 390px: the drawer is
**already open** over the page (with its backdrop) instead of closed. The reverse also holds: a drawer left open
keeps the sidebar open after widening. Cause: `useSignedInShell.ts` keeps one `sideOpen` whatever the width; it only
falls back to the width's default while it's `null`. Command and vendor behave the same (their `open` flag also
carries across), but it reads as a bug on a rotating tablet or a resized window. **Fix (proposed, not decided):** keep
the toggle together with the width it was made at, and use it only while the width class is the same (no effect
needed). Plus a spec that toggles at 1280px, resizes to 390px and expects the drawer closed.
**Fixed (2026-12-05):** `useSignedInShell.ts` stores the toggle as `{ open, narrow }` and applies it only while the
width class matches (derived during render, no effect). New spec `shell.spec.ts` "a sidebar toggle made at one width
doesn't carry into the other (3b F35)": desktop show → 390px closed with no backdrop; open drawer → 1280px shown with
no backdrop; desktop hide → 390px → the menu still opens. **Red on the old hook** (sidebar visible after the resize),
green after. `npx tsc --noEmit` 0, `npm run lint` 0, `npm test` 0, `npm run test:visual` **80/80**. Not re-run live
(a real phone rotation stays with the I9 staging check).

### F36 — Staging's `939cb75` build has no vendor URL, so no link, Copy link or Share link  (user report, 2026-12-06)  ✅ DONE — closed by the user 2026-12-06; fixed on staging by the user's rebuild with the variable set
The user found no share links on staging. The code is there (`95bf7f0`/`a14dfb7`; the served bundle holds "Share link"
and its toast), but the card shows the link, Copy link and Share link only when `NEXT_PUBLIC_VENDOR_URL` is set
(`lib/referralLink.ts`: unset → no link rather than a wrong one). 🤖 Read-only, staging's served JavaScript
(2026-12-06): `APP_DOMAIN` and `APP_NAME` are inlined (`staging-affiliate.ezzy.ph`, "Staging Affiliate"), but the
vendor URL is still `process.env.NEXT_PUBLIC_VENDOR_URL ?? null`, and `staging-vendor` appears nowhere. So the variable
**was not set when that build ran**. Plan 3's S2 (2026-11-30) set it to `https://staging-vendor.ezzy.ph`, and plan 3's
earlier staging run showed a link to that host, so it has since been removed, renamed, or not attached to the
environment this deployment builds in. Nothing in Command turns it on. Local was unaffected (`.env.local` has it).
**Fix (the user's, Vercel):** on the affiliate project, check `NEXT_PUBLIC_VENDOR_URL=https://staging-vendor.ezzy.ph`
exists for the environment the staging deployment uses, then **build again with the build cache off** (a
`NEXT_PUBLIC_` value is fixed at build time; a Redeploy that reuses the build won't pick it up). 🤖 Then re-read the
bundle for `staging-vendor` and check the card on Vendors, Settings and the guide. **The same applies to production
(plan 3 P3: `https://vendor.ezzy.ph`).**

**Fixed on staging (2026-12-06):** the user set `NEXT_PUBLIC_VENDOR_URL` on the affiliate project and rebuilt staging from
`939cb75` ("redeployed with the vendor URL. All good in staging now"). 🤖 Read-only: the served bundle now inlines
`"VENDOR_URL",0,"https://staging-vendor.ezzy.ph"`. The user saw the link, Copy link and Share link on staging. The `dpl_` id
of this build isn't recorded. Production: P3 must set `https://vendor.ezzy.ph` before building (noted in
`architecture/production-env-checklist.md` and `architecture/affiliate-staging-guide.md` §8).

### F16 — Pre-existing: the live sign-in inputs are 42px tall
`affiliate/components/auth/LoginPage/LoginPage.module.css` `.input` / `.pwInput` (12px padding, 14px text).
Under the 44px floor (ux-design §5). The preview draws 44px. → I5.

---

## BLOCKERS

### B1 — Stage 0: probe the confirm-email path on staging (shared with the booker plan)  ⏸ PARKED (2026-11-30) — the user: "skip stage 0, build stages 1–3 for D10 (b)". The probe script is ready (scratchpad `probe/confirm-probe.mjs`, not committed). **Unblocks:** run it before staging S4 (it needs staging's service-role key and an inbox). If it shows `generateLink` fails with `disable_signup: true`, or sends GoTrue mail itself, the sign-up email part (B2 step 2/7, the confirm route) is reworked before staging.
**Why first:** F6, F17. Every later sign-up item assumes A1, and local can't answer it.
**Approval:** a staging **write**. One throwaway account is created and then deleted. Nothing is deployed
and no setting is changed. Never production.
**Steps (🤖 a throwaway script in the scratchpad with staging's service-role key, which the user supplies
for the run; nothing committed, nothing printed):**
- **R1:** `admin.createUser({ email: <throwaway the user can read>, password, email_confirm: false })` →
  `auth.resend({ type: "signup", email, options: { emailRedirectTo: "https://staging-affiliate.ezzy.ph" } })`
  from an anon client. Record the error, if any (`disable_signup`?).
- **R2:** delete that user; `admin.generateLink({ type: "signup", email, password, options: { redirectTo } })`.
  Record the response shape, and whether a GoTrue "Confirm signup" email **arrives** anyway (the user checks
  the inbox; Resend's log).
- **R3:** `verifyOtp({ token_hash: <from R2>, type: "signup" })` from a server-side anon client → a session,
  `email_confirmed_at` set.
- **R4:** `signInWithPassword` for an unconfirmed user → the exact error code/message (B3 maps it).
- Clean up in `finally`: delete the throwaway user (cascades the profile).
Paste each raw response (minus tokens) into this plan as a finding, and the same into the booker plan's
R1–R3 so it doesn't repeat them.
**Outcome:** settles D10. If nothing works with `disable_signup: true`, stop. Re-enabling public sign-ups
project-wide affects every app, and that is a decision for the user.
**Verify:** the recorded responses (machine, staging) and the user's inbox check (human).

### B2 — The server route `POST /api/auth/register` in `affiliate/`  ✅ DONE (2026-11-30) — machine + live local; built (+ `POST /api/auth/resend-confirmation`, `lib/signupEmail.server.ts`, `lib/signupConfirmation.ts`, `lib/registration.ts`, `lib/legalAcceptance.ts`, `lib/supabase/admin.ts`, `lib/legal.ts` consent set; magiclink per F19, landing per F20, no `server-only` per F23); machine-verified (unit, key-scope guard, tsc, lint, build: both routes `ƒ`, key name absent from `.next/static`). Live L3–L5, L12 ✅ 2026-11-30 against local Supabase  ⚠️ security gate
**Files (new):** `affiliate/app/api/auth/register/route.ts`; `affiliate/lib/supabase/admin.ts` (copied
from vendor's server-only admin client, with `import "server-only"` as vendor has it); `affiliate/lib/registration.ts`
(copied subset: `readFields`, `validateFields`, `createUserFailure`); `affiliate/lib/legalAcceptance.ts`
(copied `buildAcceptanceRows`, `source: "affiliate_signup"`). **Changed:** `affiliate/lib/legal.ts`
(add `rewards` → `https://ezzy.ph/deals-rewards-policy/`, label "Deals & Rewards Policy", short "Referral
terms"; add `LEGAL_VERSION = "2026-11-30"` and `CONSENT_KEYS = ["rewards", "terms", "privacy"]`; rewrite
the header comment that says affiliates cannot sign up). `affiliate/lib/types.ts` (the request and response
types).
**Order (F7, F8, F9), each failure → `rollback()` → a mapped sentence:**
1. Read and validate: name (1–120 characters), email, password (≥ 8; Auth's own weak-password reasons
   mapped as vendor does), `acceptedLegal === true`, `legalVersion` string. **Refuse without
   `acceptedLegal`, server-side.** The disabled button is a convenience, not the check.
2. `admin.createUser({ email, password, email_confirm: false, user_metadata: { full_name } })`. An
   existing email → 409, "This email already has an Ezzy account. Sign in with it, or ask the Ezzy team
   to add affiliate access." (D6).
3. Look up the `active` status and the `affiliate` portal ids. Profile → `active` (check the row came back,
   vendor `:153-159`).
4. `user_portals` insert.
5. `rpc("affiliate_signup_create", { p_user_id })` (M1) → the `affiliates` row with the hidden starter code.
6. `legal_acceptances` rows **last** (F7), three of them: `rewards`, `terms`, `privacy`.
7. Send the confirmation, **per D10**: (a) `auth.resend({ type: "signup" })` with an anon client, so
   GoTrue mails it; or (b) the user is created by `generateLink({ type: "signup" })` **in place of** step 2
   (F17: it replaces `createUser`), and the app emails its own link to `GET /api/auth/confirm?token_hash=…`,
   which calls `verifyOtp` and signs the user in. If sending fails, the account stays (all rows are good)
   and the response says so, so the view offers "Send it again" (a throttled resend, as the booker plan's I4).
8. `rollback()`: delete the user (cascades the profile, `user_portals` and `affiliates`; the starter code's
   registry row keeps `user_id = null`, which retires a code no one ever saw).
**Never:** select or return the starter code; touch `affiliate_payout_methods`; log the password.
`PAYOUT_ENCRYPTION_KEY` stays out of this app.
**Env:** `SUPABASE_SERVICE_ROLE_KEY` in `affiliate/.env.local` (user adds; the agent reads only the key's
presence, per memory "env file reading") and in Vercel staging/production, **server-only** (no `NEXT_PUBLIC_`).
**Verify:** unit tests for validation, `createUserFailure` mapping and acceptance rows (`node --test`);
a grep guard that `SUPABASE_SERVICE_ROLE_KEY` appears only under `lib/supabase/admin.ts`, and that no
file under `components/` imports it; L1–L5.

### B3 — Sign-up on the sign-in page  ✅ DONE (2026-11-30) — machine + live local; built (`SignUpForm` render/hook/CSS module composing LoginPage's styles; LoginPage copy, `signup` / `signupSent` views, "Send it again" for `email_not_confirmed`; `client.ts` confirm landing; `useAppShell` waits on it); Playwright 7 specs green (stubbed route). Live L1–L6 ✅ 2026-11-30 (L6 after F26)
**Files:** `affiliate/components/auth/LoginPage/LoginPage.tsx` (copy: badge "Free to join", third feature,
the "New to Ezzy Affiliate? Create an account" row; renders two new views `signup` / `signupSent` by
delegating to the new component), `useLoginPage.ts` (`goSignup`; the `LoginView` union gains the two views);
`LoginPage.module.css` (`.switch`, `.switchLink`; inputs to 44px, I5). **New:** `components/auth/SignUpForm/`
(below). `lib/supabase/client.ts` / `lib/authHashError.ts`: accept a `type=signup` landing as a normal
sign-in, and map a rejected or expired confirmation link to "That link has expired. Sign in and we'll
send a new one", since they're the same fragment errors as recovery (A2).
**Behaviour:** preview screens 1–4. Create account is disabled until the box is ticked, with the reason
under it. Errors use the page's existing red line (`role="alert"`). On success → `signupSent` (the email
shown). A sign-in attempt by an unconfirmed user → "Confirm your email first. We sent a link to …" with
"Send it again".
**Verify:** Playwright specs for the four views and the disabled state (fake API, as `/ui-gallery`);
L1–L5.

### B4 — The Getting Started guide  ✅ DONE (2026-11-30) — machine + live local; built (`components/guide/GuideDialog/`: native `<dialog>`, WAI-ARIA tabs, `guideItems.ts` checked against the built pages; `useGuideOpenState` in the shell; compass in `AppHeader`); Playwright specs green (auto-open rules, Escape, focus back to the compass, arrow/Home/End). Live L6, L9, L10 ✅ 2026-11-30
**Files (new):** `components/guide/GuideDialog/` (`GuideDialog.tsx`, `useGuideDialog.ts`,
`GuideDialog.module.css`, `guideItems.ts`). **Changed:** `components/layout/AppHeader/AppHeader.tsx`
(+ the compass button, `onGuideOpen` prop, `aria-label="Open the Getting Started guide"`), the signed-in
shell (`components/layout/SignedInShell/` or `AppShell/`, wherever the header's handlers live today:
owns the guide's open state through `useGuideDialog`).
**Behaviour (preview screens 5–9):**
- Native `<dialog>` with `showModal()` (D5), so Escape closes, focus moves in and returns, and the
  background is inert. Tabs follow the WAI-ARIA tab pattern (roving `tabindex`, arrow keys, Home/End) in
  the hook. A 560px max, 85vh, panel scrolls, tab strip doesn't.
- **No code yet** (B5's `codeChosen === false`): title "Welcome to Ezzy Affiliate", opens on **Your code**
  with the gold dot, and the panel is the create form (B5). Closing it is allowed. The footer says "You can
  also do this later from the Overview".
- **Code exists:** title "Getting Started". The Your code tab shows `ReferralCodeCard` (reused). Right after
  creating, it shows the green "Your code is X" line. The footer shows the tip.
- Other tabs: Overview, Vendors, Commission, Withdraw, Settings. Text from the preview, **checked against
  the built screens at build time**, as vendor's `guideItems.ts` header requires. A claim the app doesn't
  back is a bug.
- **Auto-open (D7):** at every sign-in (once per page load) while `codeChosen === false`. Otherwise once ever
  per user (localStorage key with the user id), so invited affiliates see the tour once. Never while a
  recovery link resolves (plan 3's shell skips the gate then).
**Verify:** Playwright (open on no code, tab keys, Escape, compass reopens, focus returns to the
compass); L6–L10.

### B5 — "No code yet": detect it, create the first code, hide the starter  ✅ DONE (2026-11-30) — machine + live local; built (`isStarterCode` / `visibleCodes` + tests; shell `codeChosen`; `CreateCodeCard` on Overview and Vendors; Settings create mode; `CodeChangeForm mode="create"`; the guide shows the save's own result, never the shell's stale code); Playwright asserts the starter string is absent from the page on the guide, Vendors and Settings. Live L7, L8, L11 ✅ 2026-11-30
**Files:** `affiliate/lib/codeDisplay.ts` (`CodeSource` + `"signup"`; `isStarterCode`; `codeSourceLabel`
never called for it); `services/referralCodes.service.ts` (no query change; F5); the shell (loads the code
list once, exposes `codeChosen` and `refreshCode()`); **new** `components/overview/CreateCodeCard/`
(pure display: `onCreate` prop, CSS module; no hook needed, per component-separation's pure-display
exception); `OverviewPage.tsx` (the card above the KPIs when `!codeChosen`); `VendorsPage` /
`ReferralCodeCard` (the same card **instead of** the code card when `!codeChosen`, so the starter code is
never shown or copyable); `SettingsPage` (when `!codeChosen`: the create form titled "Create your code",
no history list, no "Links you've already shared keep working" note); `CodeChangeForm` +
`useCodeChangeForm` (a `mode: "create" | "change"` prop: title, button label "Create my code", and the
keep-note hidden in create mode. The save path is unchanged, `change_my_referral_code`).
**Rules:** the starter code never renders: not in the header, not on Vendors, not in history, not in
"still credits you" lists (`SettingsPage.tsx:33`, `CodeChangeForm.tsx:44`), not in notifications (M1).
After the first save → `refreshCode()` → `codeChosen === true` everywhere without a reload.
**Verify:** unit (`isStarterCode`, the history filter); Playwright (each page in both states; a DOM
assertion that the starter code string appears nowhere while `!codeChosen`); L7–L11.

## IMPORTANT

### I1 — Tests  ✅ DONE — closed by the user 2026-12-05 (latest: affiliate unit 166/166 and Playwright 76/76 on 2026-12-05, with I8) — affiliate unit 152/152 (was 121: +registration, signupConfirmation, legalAcceptance, serviceRoleKeyScope, codeDisplay starter cases); new `visual-tests/signup-guide.spec.ts` 14/14; gallery `fresh` fixture and `?guide=auto`; full Playwright suite **61/61** (47 existing + 14 new, 2026-11-30), and after the F26 fix the signup-guide, smoke and shell specs 39/39; unit 152/152; T1 127/127
`npm test` (new units in B2, B5), Playwright specs in B3–B5 extended into the `/ui-gallery` fake API (a
"fresh sign-up" fixture). T1 cases for M1 (below). Existing suites stay green: affiliate 121 unit / 47
Playwright at plan 3's stage 4. Command's `affiliateDisplay.test.ts` gains the `signup` label case.

### I2 — `affiliate/AGENTS.md` and the "invite only" copy  ✅ DONE (2026-11-30) — AGENTS.md "Two ways in", the starter code, the guide, the service-role key rule (one module, the scope test, the Secret key locally), `NEXT_PUBLIC_APP_URL` locally, the service-worker trap (F27), the gallery switches; LoginPage header comment rewritten in B3
Rewrite "Invite only. There is no sign-up" and "No `SUPABASE_SERVICE_ROLE_KEY`, and no server routes" to
describe the one route and where the key may appear (`lib/supabase/admin.ts`, server only). Remove the
"Invite only" line from `LoginPage.tsx`'s header comment.

### I3 — Command: the `signup` source label  ✅ DONE (2026-11-30, machine) — `command/lib/affiliateDisplay.ts`, `command/services/affiliates.service.ts`, +1 test; Command `npm test` 332/332, `tsc` clean, the three files lint clean (F22 is pre-existing). Seen live at staging S6.6  (cross-app)
`command/lib/affiliateDisplay.ts:148-161` and `command/services/affiliates.service.ts:293`: add `"signup"`,
labelled **"Starter code (sign-up)"**. Command's affiliate history then reads correctly for self-signed-up
affiliates. No other Command change: self sign-ups appear in the existing Affiliates list (plan 2), with
no "Added by". **Release coupling:** Command staging redeploy (S5), so plan 2's P4 target moves (record
the new id there).

### I4 — Hosted "Confirm signup" email  ✅ DONE — closed by the user 2026-12-05 ("we've seen that working"). For the record: what staging S6.1 showed working is the D10 (b) path, the confirmation sent as an `affiliate_signup_confirm` notification email (from the notification sender, link to `staging-affiliate.ezzy.ph`). The Supabase Auth **Confirm signup** template described below wasn't opened or checked; under D10 (b) the app doesn't use it
Staging and production Supabase → Authentication → Emails → Templates → **Confirm signup**: check the
template isn't the bare default and that its link uses `{{ .ConfirmationURL }}` (so `emailRedirectTo` is
honoured). The redirect origin is already allow-listed by plan 3's S4 / P4. On staging this email goes to
the **real** address (Auth emails have no staging override; `architecture/auth-and-roles.md:44-53`).

### I5 — Sign-in inputs to 44px (F16)  ✅ DONE (2026-11-30, machine) — `min-height: 44px` on `.input` and `.pwInput`; the sign-up spec's 44px check covers the composed inputs
`min-height: 44px` on `.input` and `.pwInput`. One line each.

### I6 — Self-referral with open sign-up (F15)  🔄 **decided 2026-12-06 (you): A for launch, B after** ("go with A for launch, B after") — A ✅ (documented 2026-11-30 in `architecture/auth-and-roles.md`), B ⬜ after launch
**Decision (2026-12-06):** **A for launch.** Nothing is built: Command's review of each withdrawal (Q21) and payout details
only Command enters (Q46) are the control, and the risk is documented. **B after launch:** a flag-only report for Command
listing referrals where the affiliate and the vendor look like the same person (same user, email, phone or payout
account). It only flags; Command decides. This is Q21's "soon after v1" item, and needs its own plan (a query, a Command
view, possibly a read-only function). **C (an automatic block) was not chosen:** a second email gets round it, it needs
a schema change, and it could refuse real referrals.
**Update (2026-12-07):** "payout details only Command enters" (Q46) no longer holds: affiliates enter their own
(`.plans/2026-12-06-affiliate-payout-self-entry.md`, D12). The controls now are Command's review of each withdrawal
(Q21) and Command's payout card naming who entered the details. (A change email was planned, then dropped on
2026-12-07 to match vendor.)
`architecture/auth-and-roles.md` is updated to match. B is unchanged; a shared payout account stays one of its signals.
Not built here. Record in `architecture/auth-and-roles.md` that open sign-up makes self-referral possible
and that the control is Command's review of withdrawals (Q21, Q46). A flag-only report was already Q21's
"soon after v1" item.

### I7 — Docs  ✅ DONE (2026-11-30) — `architecture/auth-and-roles.md` (new "Affiliate self-registration path", incl. I6 self-referral note), `architecture/schema.md` (migration row, `legal_acceptances` CHECKs, code-change sources), `architecture/portals.md` (Ezzy Affiliate stub), `architecture/affiliate-staging-guide.md` (sign-up test data, the confirm link goes to the override inbox), `architecture/production-env-checklist.md` (affiliate needs the key; never the payout key), `architecture/email-notifications-guide.md` (`affiliate_signup_confirm`), the preview README approval line, discovery Q10 reversal note. Staging/production status lines in these docs update at release

### I8 — Share link on the referral-code card  ✅ DONE in code (2026-12-05, affiliate `95bf7f0`) — added at the user's request ("I forgot one feature"); on staging in the `939cb75` build (deployed 2026-12-05); the user reported it "all good" on their phone 2026-12-05, then on 2026-12-06 found **no share links on staging**: see F36 (no vendor URL in that build). Fixed by the user's rebuild 2026-12-06; the user saw the links on staging
The card that shows the affiliate's code (`components/vendors/ReferralCodeCard/`, used on **Vendors**, **Settings**
and the guide's "Your code is …" step) gains **Share link** next to Copy code / Copy link, shown only when a link
exists (`NEXT_PUBLIC_VENDOR_URL` set). It works like vendor's offering share (`vendor/lib/shareLink.ts`): the
system share sheet where the browser has one (title "Ezzy referral code CODE", the `?ref=` link); otherwise it
copies the link and toasts "Link copied. Paste it anywhere to share."; a dismissed sheet does nothing (no
silent clipboard write); a failure toasts "Couldn't share your link. Please try again."
- `affiliate/lib/shareLink.ts` + `lib/shareLink.test.ts`: a **copy** of vendor's generic `shareLink` (body
  byte-identical, checked with `diff`) and its 6 cases. The offering/vendor URL builders stay in vendor. The apps
  share no packages.
- `useReferralCodeCard.ts` gains `share` (shareLink + the sonner toast already mounted in `app/layout.tsx`);
  `ReferralCodeCard.tsx` renders the button (`Share2` icon, existing `.btn` style, 44px). No new CSS, no new dependency.
- **Shown in the guide too**, because it's the same card. Not asked for explicitly; one prop hides it if unwanted.
- **Verified (machine):** 4 new Playwright specs in `visual-tests/vendors-commission.spec.ts` (share sheet used,
  clipboard untouched; no sheet → copied + toast; dismissed sheet → no copy, no toast; Settings has the button),
  **all 4 failed on the old code** (no button) and pass now. `npx tsc --noEmit` 0, `npm run lint` 0, `npm test`
  166/166 (+6), `npm run build` 0, `npm run test:visual` 76/76 (+4), no `SUPABASE_SERVICE_ROLE_KEY` in
  `.next/static`. Screenshots at 1280px and 390px (Vendors' four buttons wrap 2 + 2).
- **Live, local (2026-12-05, `/sim-manual-test`, instructions mode, user-authorised):** visible Chromium on WSLg,
  affiliate dev server on `localhost:3003` started and stopped by the agent, local Supabase. New sign-ups
  `t9-test-1` / `t9-test-2@example.com` through the form (`POST /api/auth/register` 200), confirmed with the link
  read from the local `notifications` row (read-only SQL, never printed). Share link on Vendors, Settings and the guide: Chromium has no `navigator.share`, so each copied `http://localhost:3001/?ref=T9TESTONE` (clipboard read back) and showed the toast ✅.
- **Not verified:** a real share sheet (phone or desktop Safari/Edge). Headless Chromium has none, so that path was
  checked with a stubbed `navigator.share`. To check on staging after the next affiliate deploy (👤 + 🤖), ideally
  on a phone.

### I9 — "Change code" colour and the menu button (hamburger)  ✅ DONE in code (2026-12-05, affiliate `a14dfb7`) — at the user's request; affiliate staging redeployed by the user 2026-12-05 from `939cb75` (= `a14dfb7` + the 0.3.0 version bump only, checked with `git diff --stat`; on `origin/release/version-0.2.0`); 🤖 the served JavaScript holds "Hide the menu" and "Link copied. Paste it anywhere to share."; the user tested it on their phone on staging 2026-12-05: all good
**Reverses plan 3 B3's "no drawer and no open/close state"** for the affiliate sidebar (the user: "I want the
hamburger menu from vendor (or the other apps) here too, and it should hide/show the left sidebar like the others").
- **Change code** (`ReferralCodeCard`): `.btnAccent`, a brand-blue tint (text `#2563eb`, 8 % fill, 30 % border; dark
  `#60a5fa`), so it no longer looks like Copy/Share. Not the filled primary, so it stays secondary. Contrast ≈ 5.2:1
  light, ≈ 7:1 dark.
- **Menu button**, from command's `AppHeader` `.menuBtn` + `useSidebar` / vendor's `TopBar` (`Menu` icon, leftmost,
  44px, "Hide the menu" / "Show the menu", `aria-expanded`, `aria-controls="app-sidebar"`). Above 860px the
  sidebar shows by default and the button hides it (content takes the full width). At or below 860px it is a
  drawer over a backdrop; a tap outside, its ✕ ("Close the menu") or any page (including the current one) closes
  it. The tab bar and the gear stay. Files: `useSignedInShell.ts` (state; the 860px breakpoint read with
  `useSyncExternalStore`, so there's no hydration mismatch and no effect), `SignedInShell.tsx/.module.css`
  (backdrop), `Sidebar.tsx/.module.css`, `AppHeader.tsx/.module.css`.
- **Deliberate differences from command / vendor:** on desktop, choosing a page **keeps** the sidebar (both close it
  on every navigation); a hidden sidebar is `visibility: hidden`, so its buttons leave the tab order (theirs stay
  focusable off-screen); nothing slides in on load (the CSS sets the default and state only records a toggle);
  reduced motion turns the slide off. Say if the desktop behaviour should match theirs exactly.
- **Verified (machine):** 3 new Playwright specs (`shell.spec.ts`: desktop hide/show + navigation keeps it; phone
  drawer closes by navigation, backdrop, ✕ and re-selecting; `vendors-commission.spec.ts`: Change code styled apart
  from Copy/Share in light and dark). **All 3 failed on the old components** (swapped in from `HEAD`, then
  restored and byte-checked). 3 existing bell specs located the bell as "the only button with
  `aria-expanded`"; scoped to the Notifications button. `npx tsc --noEmit` 0, `npm run lint` 0, `npm test`
  166/166, `npm run build` 0, `npm run test:visual` **79/79** (+3). Screenshots: desktop shown/hidden, phone
  closed/drawer, the card in dark mode.
- **Live, local (2026-12-05, `/sim-manual-test`, instructions mode, user-authorised):** visible Chromium on WSLg,
  affiliate dev server on `localhost:3003` started and stopped by the agent, local Supabase. New sign-ups
  `t9-test-1` / `t9-test-2@example.com` through the form (`POST /api/auth/register` 200), confirmed with the link
  read from the local `notifications` row (read-only SQL, never printed). Change code: `#2563eb` light / `#60a5fa` dark vs grey Copy/Share ✅. Desktop: hide moves the sidebar off-screen with `visibility: hidden`, content at x=0, label/`aria-expanded` flip, **0/25 Tab presses** reached the hidden sidebar, navigating keeps it ✅. 390px from a fresh load: drawer + backdrop; closes by navigation, backdrop tap, ✕, re-selecting ✅. **Found F35** (a desktop toggle carries into the narrow layout).
- **Not verified:** a real phone (the drawer's touch behaviour), and staging. Check after the next affiliate deploy.

### I10 — Payout details entered by the affiliate, and Settings grouped like vendor's  ⏸ MOVED (2026-12-06) — D11–D14 resolved by the user ("go with your recommendations"); the build is its own plan, **`.plans/2026-12-06-affiliate-payout-self-entry.md`** (IN PROGRESS: local ✅ 2026-12-07, staging and production ⬜). Nothing to do here; kept for the record
The user (2026-12-06): add a "payout settings" page under Settings, grouped "like how it is on vendor", asking where the
affiliate wants to be paid: a bank account number or GCash, "follow how it is configured on vendor".

**Preview:** `.plans/previews/affiliate-payout-settings/` (10 screens × 2 widths × 2 themes, 9 checks, 0 failures). It shows:
- Settings regrouped as vendor's overview: **Referral** (Referral code → Manage code) and **Payouts** (Payout details →
  Add / Manage details).
- Today's Settings content moved one level down behind "Back to settings".
- Vendor's PayoutDetailsCard, limited to Bank account / GCash: the form, errors, the masked saved view, Change and Remove.
- Withdraw's "Not set yet" card links to the payout form instead of "contact Ezzy support".

⚠️ **Reverses discovery Q17 / Q26 / Q32.** Those said Ezzy staff enter payout details in Command after confirming identity
by phone, with affiliate self-entry "a later version". **This item is that later version.** Today:
- `affiliate_payout_methods` is written only by `set_affiliate_payout_method()`, with a Command admin's session.
- It's encrypted with `PAYOUT_ENCRYPTION_KEY`, which only Command holds. `affiliate/AGENTS.md`: the key "never belongs in this app".
- The affiliate app reads `display` only.

**Decisions needed before planning the build (recommendations first):**
- **D11 — Write path.** **(a, recommended)** Copy vendor's route: an affiliate-app server route `POST/DELETE
  /api/payout-method` (from `vendor/app/api/payout-method/route.ts` + `vendor/lib/payout/{schema,crypto.server,banks,phMobile}.ts`).
  It encrypts with the **same `v2`** format Command writes (bound to `user_id`), so Command's decrypt route keeps working.
  The new function `set_my_affiliate_payout_method()` (SECURITY DEFINER) lets an **active affiliate write only their own
  row** and logs `source='affiliate'`. **(b)** A Command endpoint the affiliate app calls: no key in the affiliate app, but
  a cross-app API with cross-origin auth. Both need approval: a schema change (a new function, possibly a log-column
  value), a security change, an env var (`PAYOUT_ENCRYPTION_KEY` on the affiliate project), and an `affiliate/AGENTS.md`
  rule change.
- **D12 — Safeguards, now that payout details are self-entered (the I6 control weakens).** Recommend:
  - Email the affiliate whenever the details change or are removed.
  - Command sees "changed by the affiliate" in the payout log.
  - Keep Command's review of every withdrawal (Q21).
  - Optional: hold a withdrawal for N days after a change.
  - Vendor does none of the extra checks (no password re-entry).
- **D13 — Settings regroup.** Accept the vendor-style overview with the code content one level down (preview screens 1–3),
  or keep today's Settings page and add Payouts as a second card on it.
- **D14 — Remove.** Vendor removes on one press; recommend a confirm step, since removing blocks withdrawing.
- **Maya:** left out at the user's request. The table already allows `maya`, so it could be added later.

**Cross-app:** if D11 = (a), Command needs no change except the log label and confirming its decrypt route reads
affiliate-written rows; (b) changes Command. **Next:** the user reviews the preview and D11–D14. Then a separate plan, or
stages here, written after approval.

## MIGRATIONS (approval gate — drafted, not written)

### M1 — Affiliate self sign-up: a `signup` code source, consent keys, the create function  🔄 IN PROGRESS (2026-11-30) — **written** as `backbone/supabase/migrations/20261130000001_affiliate_self_signup.sql` (with `kiosk_booking` kept, F18, and the `affiliate_signup_confirm` notification type for D10 = b) and 17 T1 cases in section 10 of `affiliate_data_layer_test.sql`. ✅ **DONE on local (2026-11-30)** — applied by you; T1 **127/127** (first runs: a boolean passed to `expect` without `::text`, and an `a and b` case relying on evaluation order — both harness slips, fixed, F24); `npx supabase db lint` clean (machine, local). Staging S1, production P2 pending
**File (when approved):** `backbone/supabase/migrations/20261130000001_affiliate_self_signup.sql`.
**Must run after:** `20261127000001` (plan 3 M1). Pure additions plus one function body replaced.

```sql
-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: Affiliate self sign-up
-- Plan: .plans/2026-11-30-affiliate-signup-and-guides.md (M1; D2, D3)
--
-- 1. 'signup' as a referral-code source: the hidden starter code a sign-up gets
--    until the affiliate picks their own (F4, F5). The app reads "no code yet" as
--    "the current code's source is 'signup'".
-- 2. Consent from the affiliate sign-up, and the referral terms ('rewards' =
--    https://ezzy.ph/deals-rewards-policy/) as a document key (F11).
-- 3. affiliate_signup_create(): service role only. Inserts the affiliates row
--    with a random starter code, recorded as source 'signup'.
-- 4. affiliate_referral_code_record(): no "code changed" notification when the
--    old code was a starter code (it was never shown, F5).
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. 'signup' code source ──────────────────────────────────────────────────
alter table public.affiliate_referral_codes
  drop constraint affiliate_referral_codes_source_check,
  add  constraint affiliate_referral_codes_source_check
       check (source in ('backfill', 'command', 'affiliate', 'import', 'signup'));

alter table public.affiliate_referral_code_changes
  drop constraint affiliate_referral_code_changes_source_check,
  add  constraint affiliate_referral_code_changes_source_check
       check (source in ('backfill', 'command', 'affiliate', 'import', 'signup'));

-- ── 2. Consent ───────────────────────────────────────────────────────────────
alter table public.legal_acceptances
  drop constraint legal_acceptances_source_check,
  add  constraint legal_acceptances_source_check
       check (source in ('booker_signup', 'vendor_registration', 'affiliate_signup'));

alter table public.legal_acceptances
  drop constraint legal_acceptances_document_key_check,
  add  constraint legal_acceptances_document_key_check
       check (document_key in ('terms', 'privacy', 'acceptable', 'refunds', 'cookies', 'rewards'));

-- ── 3. The affiliates row for a self sign-up ─────────────────────────────────
create function public.affiliate_signup_create(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_try int := 0;
begin
  if exists (select 1 from public.affiliates where user_id = p_user_id) then
    raise exception 'This account is already an affiliate' using errcode = '23505';
  end if;

  -- Read by the guard and record triggers (transaction-local).
  perform set_config('app.referral_code_source', 'signup', true);

  loop
    v_try := v_try + 1;
    begin
      insert into public.affiliates (user_id, referral_code, created_by)
      values (p_user_id,
              'NEW' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
              null);
      exit;
    exception when unique_violation then
      -- A starter code collided with a reserved code: draw again.
      if v_try >= 5 then raise; end if;
    end;
  end loop;
end;
$$;

comment on function public.affiliate_signup_create(uuid) is
  'Service role only. The affiliates row for a self sign-up, with a random starter code (source ''signup'') the app never shows; the affiliate replaces it with change_my_referral_code. Returns nothing: the starter code is not meant to leave the database.';

revoke execute on function public.affiliate_signup_create(uuid) from public, anon, authenticated;
grant  execute on function public.affiliate_signup_create(uuid) to service_role;

-- ── 4. No notification when the old code was a starter code ──────────────────
create or replace function public.affiliate_referral_code_record()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source text := coalesce(nullif(current_setting('app.referral_code_source', true), ''), 'command');
begin
  if tg_op = 'UPDATE' and old.referral_code = new.referral_code then
    return new;
  end if;

  insert into public.affiliate_referral_code_changes (user_id, from_code, to_code, source, changed_by)
  values (new.user_id,
          case when tg_op = 'UPDATE' then old.referral_code end,
          new.referral_code, v_source, auth.uid());

  -- Imports never notify. Nor does replacing a starter code: the affiliate never saw it.
  if tg_op = 'UPDATE' and v_source <> 'import'
     and not exists (select 1 from public.affiliate_referral_codes
                     where referral_code = old.referral_code and source = 'signup')
     and exists (select 1 from public.notification_type_settings
                 where type = 'affiliate_referral_code_changed' and is_enabled) then
    insert into public.notifications (user_id, portal, type, title, body, data)
    values (
      new.user_id, 'affiliate', 'affiliate_referral_code_changed',
      'Your referral code has changed',
      'Your referral code is now ' || new.referral_code || '. Your old code ' || old.referral_code
        || ' still credits you, so vendors who used it are not affected.',
      jsonb_build_object('from_code', old.referral_code, 'to_code', new.referral_code)
    );
  end if;

  return new;
end;
$$;
```
⚠️ At write time, copy §4's body from the **latest** definition of `affiliate_referral_code_record`
(grep every migration after `20261118000002` for it, and `20261121000001` in particular). The body above
is `20261118000002:173-208`. If a later migration changed it, start from that one.

**Blast radius:**
- **Data:** the four CHECKs only widen. Every existing row passes, so validation can't fail. No rows written.
- **Lock / performance:** each `alter table … drop/add constraint` takes `ACCESS EXCLUSIVE` and scans to
  validate. The tables are tiny (codes: tens of rows; `legal_acceptances`: one row per registration
  document), so milliseconds. `create or replace function` swaps atomically.
- **Downstream:** booker and vendor insert only their existing `source` / `document_key` values, so they
  are unaffected. Command's label map gains `signup` (I3). The affiliate app's `CodeSource` type (B5).
  Hand-written types only, no `gen types`.
- **Security:** `affiliate_signup_create` is SECURITY DEFINER, `search_path` pinned, `service_role` only.
  It writes only the caller-supplied user's `affiliates` row and returns nothing. `authenticated` cannot call it.
- **Reversibility:** `drop function affiliate_signup_create(uuid)`; restore §4's previous body; restore the
  narrower CHECKs **only after** deleting or re-sourcing any `signup` / `affiliate_signup` / `rewards` rows,
  or the re-add fails. Write the down-script into the migration's header comment.
**TAOCP:** standard library: `gen_random_uuid()` (built in since Postgres 13, from a strong random
source) gives the 12 hex characters, and the insert is retried on `unique_violation`. That is 16¹² ≈
2.8 × 10¹⁴ possible codes against hundreds of reserved ones, so a collision is ~10⁻¹² per draw and five
tries is ample. The trap it avoids: `random()` is a per-backend PRNG and not meant for unique tokens. The
code need not be secret (it is never shown), only unique. A collision can't be forced deterministically
in SQL, so the retry branch is covered by reading. The tests cover the boundaries that can be checked:
the format `^NEW[0-9A-F]{12}$`, 50 sign-ups giving 50 distinct codes, a second call for the same user
(refused, 23505), and `authenticated` calling it (refused, 42501).
**T1 cases (append to `backbone/supabase/tests/affiliate_data_layer_test.sql`, a new section):**
1. Service role creates → one `affiliates` row, code matches `^NEW[0-9A-F]{12}$`, registry row
   `source = 'signup'`, change row `source = 'signup'`, `created_by is null`.
2. Same user again → 23505.
3. `authenticated` → permission denied.
4. That user's first `change_my_referral_code` → succeeds (not `too_soon`), **no** notification row.
5. A second change within 30 days → `too_soon` (the window started at the first pick).
6. An invited affiliate's change → still notifies (no regression).
7. `legal_acceptances` accepts `('affiliate_signup', 'rewards')` and still refuses an unknown key.
**Verify:** 👤 applies locally (`npx supabase migration up`); 🤖 T1 all green, `npx supabase db lint`
clean. Staging S1, production P2.

## DECISIONS

- **D1 — The published rate differs from the app (F2)** → **build to the app's rule now; the user makes
  ezzy.ph follow** (resolved 2026-11-30, the user: "Build the thing to spec now, and I will ensure that the
  website will follow."). Recorded as P0 (👤), before production.
- **D2 — Storing "no code yet" (F4)** → **(a) a hidden starter code, source `signup`** (resolved 2026-11-30,
  the user picked the recommendation). Rejected: (b) nullable `referral_code` (touches plan 1's functions
  and triggers and Command's list); (c) pick the code on the sign-up form (differs from the approved preview).
- **D3 — Confirm the email before first sign-in** → **yes** (resolved 2026-11-30, the user picked the
  recommendation). Proven first by B1. If B1 fails, the user picks a fallback (A1).
- **D4 — Where the implementation lives** → **this new plan, joining plan 3's release** (resolved
  2026-11-30, the user picked the recommendation). Plan 3 carries a dated note, and its S7 waits for this plan.
- **D5 — The guide's dialog: native `<dialog>` + hand-written tabs, or Radix** → recommend **native**.
  No new dependency (`affiliate/AGENTS.md`). `showModal()` gives inertness and Escape; the tab keys are
  ~30 lines in the hook. Radix would be `@radix-ui/react-dialog` + `react-tabs` at vendor's ranges, an
  approval gate. **Resolved 2026-11-30: native** (the user: "Accept all recommendations").
- **D6 — Existing Ezzy accounts** → recommend **sign-up creates new accounts only**. An existing email gets
  "This email already has an Ezzy account. Sign in with it, or ask the Ezzy team to add affiliate access."
  Command's import already grants the capability to existing users (plan 2 D13). Same email-exists
  disclosure as vendor's route. **Resolved 2026-11-30 as recommended** (the user: "Accept all recommendations").
- **D7 — When the guide opens** → recommend **every sign-in while there is no code; otherwise once ever per
  user per browser**, and always from the compass (preview F8). **Resolved 2026-11-30 as recommended** (the user: "Accept all recommendations").
- **D8 — Command label for `signup`** → recommend **include I3** (two lines and a test). The cost is one
  more Command staging redeploy, and plan 3's S5 deployment id hasn't been recorded yet anyway. The
  alternative is a blank label in Command's code history. **Resolved 2026-11-30 as recommended** (the user: "Accept all recommendations").
- **D10 — Who sends the confirmation link** → **(b) the app mints and sends it** (resolved 2026-11-30, the user: "skip stage 0, build stages 1–3 for D10 (b)"; to be re-checked by the parked B1 probe before staging). (opens when B1 reports; **stages 2–3 may not start
  while it is open**). (a) **GoTrue sends it** from the project-wide "Confirm signup" template via
  `resend`: no new route or notification type, but it counts against Auth's 30/h, goes to the real
  address on staging, and the template is shared by every app. (b) **The app mints and sends it**:
  `generateLink` → `hashed_token` → its own `GET /api/auth/confirm` → `verifyOtp`, mailed through the
  notification pipeline. That needs a new notification type (a migration row, added to M1) and the Edge
  Function's generic template. It doesn't count against 30/h, staging mail follows the `cto@ezzy.ph`
  override, and it is the booker plan's recommended D2(a). **Leaning (b)** if R2 shows `generateLink`
  sends nothing itself. Whichever is chosen, the booker plan should reuse it.
  2026-11-30: the user accepted the recommendations, so **(b) applies if R2 shows `generateLink` sends no
  email itself**. Any other probe result reopens D10 for the user.
- **D9 — ezzy.ph's own Refer & Earn sign-up form (F3)** → recommend **the user points it at
  `https://affiliate.ezzy.ph` (or retires it) when updating the site for D1.** Out of this plan's code.
  Listed so it isn't forgotten. **Resolved 2026-11-30 as recommended** (the user: "Accept all recommendations").

**Open decisions:** D10 (after B1). D5–D9 close when the user approves the plan.

## DEFERRED / COSMETIC

- **Captcha / sign-up rate limiting.** Booker's and vendor's register routes are equally open. Confirmation
  emails are rate-limited by Auth (`Authentication → Rate Limits`), and an unconfirmed account can do
  nothing. Revisit if junk sign-ups appear.
- **Telling Command about new sign-ups** (a notification type). Self sign-ups already show in the
  Affiliates list. Add if the team wants a feed.
- **A per-affiliate "terms version" re-consent** when the Deals & Rewards Policy changes. Booker and vendor
  don't re-consent either.

## Components (render / hook / style split, per `.claude/skills/component-separation/SKILL.md`)

| Component | Render (`.tsx`) | Hook | Style | Notes |
|---|---|---|---|---|
| `auth/SignUpForm/SignUpForm` (new) | fields, agreement row, policy links row, button + reason, errors | `useSignUpForm.ts`: field state, `agreed`, submit → `POST /api/auth/register`, mapped errors, resend | `SignUpForm.module.css` (values copied from `LoginPage.module.css`; the box style) | Rendered by `LoginPage` for `signup` / `signupSent`. Keeps `useLoginPage` from growing a second form. |
| `auth/LoginPage/LoginPage` (changed) | badge, feature copy, switch row, delegates the two views | `useLoginPage.ts`: `goSignup`, the view union | `LoginPage.module.css`: `.switch`, `.switchLink`, inputs 44px | |
| `guide/GuideDialog/GuideDialog` (new) | `<dialog>`, header, tablist, panels, footer | `useGuideDialog.ts`: open/close via the ref's `showModal`, auto-open (D7), active tab, roving tabindex | `GuideDialog.module.css` (vendor's values in `--rs-*`, from the preview) | `guideItems.ts` = data, tested as documentation. The code panel renders `CodeChangeForm mode="create"` or `ReferralCodeCard`. |
| `overview/CreateCodeCard/CreateCodeCard` (new) | icon, title, line, button | none: pure display, `onCreate` prop | `CreateCodeCard.module.css` | Used by Overview and Vendors. |
| `settings/CodeChangeForm` (changed) | title, button and keep-note by `mode` | `useCodeChangeForm.ts`: unchanged save path; `mode` only affects copy | unchanged | |
| `layout/AppHeader` (changed) | + compass button | `useAppHeader.ts` unchanged (the handler arrives by prop) | `.iconBtn` reused | |
| signed-in shell (changed) | renders `GuideDialog` | shell hook: `codeChosen`, `refreshCode`, guide open state | — | |

No `style={{}}` anywhere. Vendor's guide uses inline colour styles per item; ours maps `data-c` in CSS,
as the preview does.

## Review — where a weak build could still pass this plan (flow step 3)

- **Showing the starter code.** A build that renders `ReferralCodeCard` with the starter code "until the
  user picks" passes a casual look. B5's DOM assertion and L8 forbid it.
- **Client-only consent.** A route that trusts the disabled button. B2 refuses without `acceptedLegal`, L3.
- **Consent rows before the rollback point.** Must be written last (F7). The unit test asserts the call order.
- **Service role key leaking into the client bundle.** B2's grep guard, plus `next build` output checked for
  the key name in `.next/static` (L5).
- **The guide's text drifting** from what the screens do (vendor's guideItems lesson). B4: checked at build
  against the built pages.
- **Using up the 30-day window at sign-up** (writing the starter with source `affiliate`). M1 case 4.

## Check against best practice (flow step 4)

- **Supabase (`supabase-exp`):** SECURITY DEFINER with pinned `search_path`, no `anon`/`authenticated`
  execute, CHECKs widened in place by name, no RLS change, no new table (so no new grants).
  `legal_acceptances` keeps its insert path (service role).
- **Auth:** Supabase Auth only, no custom auth. The service role key is server-only, in one module.
  Unconfirmed users can't sign in.
- **Component separation:** table above. **UX:** every control ≥ 44px; the disabled button states its reason;
  errors announced; the dialog is a real modal; both themes (the sign-in page stays always dark).
- **Release path:** below; production last; no production step before the last stage.

## Execution order

0. **Approval gate** ✅ 2026-11-30 ("Accept all recommendations, go ahead with stage 0-4"). The user approves: the plan, M1 (schema), B2 (server route + service role key in
   `affiliate/`, security), I3 (Command, cross-app), D5–D9, and B1's staging probe.
   **Stage 0 — B1 probe on staging** (🤖 script, 👤 supplies the key for the run and checks the inbox) →
   findings → **D10 asked and resolved.** If D10 = (b), M1 gains the notification-type row before it is
   written.
1. **Stage 1 — Data layer (local).** 🤖 write M1 → 👤 `npx supabase migration up` (local) → 🤖 T1 cases +
   `db lint`. **Verify:** T1 green, lint clean.
2. **Stage 2 — Sign-up (local).** Needs D10 resolved. 👤 adds `SUPABASE_SERVICE_ROLE_KEY` to
   `affiliate/.env.local` → B2, B3, I5. Locally the email arrives in Mailpit (D10 a) or the local
   notification mailbox (D10 b). **Verify:** `npm test`, `tsc`, lint, build, Playwright.
3. **Stage 3 — Guide and "no code yet" (local).** B5, then B4; I3 (Command). **Verify:** machine checks in both apps.
4. **Stage 4 — Manual local checks with `/sim-manual-test`** (L1–L12, below; the user asked for this before
   staging). Findings go back into this plan. Then I1, I2, I7 (docs), and **C1** commit drafts per repo
   (`affiliate`, `backbone`, `command`, root) via `.claude/skills/commit-drafting/SKILL.md`. The user commits
   with `/auto-git`. **Stops here** until the user pushes a release branch.
5. **Stage 5 — Staging, inside plan 3's stage 5** (S1–S6 below). Plan 3's S6 accounts and S7 checks run
   after this plan's S5, so S7 sees one app with everything. **Stops at the staging gate.**
6. **Stage 6 — Production, always last.** ⏸ with plans 1–3 until all four are green on staging, P0 is
   done, and the user says go.

Couplings: B2 needs M1 wherever it runs. B4's code panel needs B5. B3's view needs B2's route. I3 must
deploy before staging S6 checks Command's history label. Stages 2 and 3 can swap after stage 1.

## Release (§12) — joins plan 3's release

**Order within each environment, and why:** M1 first (additive; nothing calls it yet), then the Auth email
check, then the affiliate app with the service role key (it calls M1), then Command (label only, harmless
before or after). The app must not deploy before M1: the route's `rpc` would 404 and every sign-up roll back.

**Safe-pause table**

| State | Safe? | Why / recovery |
|---|---|---|
| M1 applied, old app | ✅ | Wider CHECKs and an uncalled function. Invited affiliates unaffected. |
| New app, M1 **not** applied | ⛔ | Every sign-up fails at step 5 and rolls back (no stray accounts), with the error "couldn't create your account". Recover: apply M1. Hence M1 first. |
| New app, `SUPABASE_SERVICE_ROLE_KEY` **missing** | ⚠️ | Sign-up returns 500 "Server configuration error". Sign-in and the dashboard work. Recover: add the env var, redeploy. |
| New app, Confirm signup template **unchecked** | ⚠️ | Emails still send (default template). Recover: fix the template, no redeploy. |
| Command not redeployed (I3) | ⚠️ cosmetic | A blank source label in Command's code history for sign-ups. |

### Staging — slots into plan 3's stage 5, **before plan 3's S6/S7**

| # | Who | Step | Check | Plan 3 effect |
|---|---|---|---|---|
| S1 ✅ 2026-12-04 (applied by the user; agent, read-only: `migration list --remote` target backbone-staging, none pending, none remote-only, `20261130000001` listed; codes and history CHECKs include `signup`; `legal_acceptances` accepts `affiliate_signup` / `rewards`; `affiliate_signup_confirm` type row and `affiliate_signup_create()` present; newest `20261203000001` from another plan) | 👤 | `cd backbone && npx supabase migration list --remote` → `npx supabase db push --remote --dry-run` → `db push --remote` | ⛔ only `20261130000001` pending; target `fbxbwnfeimzhgxpshdpa`; 🤖 read-only: the function exists, `service_role`-only, CHECKs widened | none (plan 3's S1 is done) |
| S2 ✅ 2026-12-04  — closed by the user 2026-12-06; proven by S6.1's working sign-up on staging and the `939cb75` build serving the latest app (added as Sensitive and redeployed, per the user; agent: no `sb_secret_…`, no `service_role` JWT, no `SUPABASE_SERVICE_ROLE_KEY` name and no production ref in any of the 14 public files; that the key works is proven by S6.1's sign-up) | 👤 | Affiliate Vercel project, **staging** env: add `SUPABASE_SERVICE_ROLE_KEY` (staging's service-role/secret key; server-only, not `NEXT_PUBLIC_`) | ⛔ no `NEXT_PUBLIC_` name holds it; `PAYOUT_ENCRYPTION_KEY` still absent | **Reverses plan 3's S2 "Not set: `SUPABASE_SERVICE_ROLE_KEY`"** (note added there) |
| S3 ✅ 2026-12-04 (nothing to do: D10 = (b), the confirmation goes as an `affiliate_signup_confirm` notification; S1 verified that type row on staging) | 👤 | **If D10 = (a):** staging Auth → Emails: SMTP is Resend; Templates → **Confirm signup** checked (I4); Rate Limits → emails/h noted (A3). **If (b):** nothing here (the notification type ships in M1) | ⛔ SMTP on (a) | none |
| S4 ✅ 2026-12-04  — closed by the user 2026-12-06; proven by S6.1's working sign-up on staging and the `939cb75` build serving the latest app (live: the sign-in page shows "New to Staging Affiliate? Create an account" (headless Chromium, no page errors); `GET /api/auth/register` and `/api/auth/resend-confirmation` → 405, so both routes are deployed; 200, noindex, staging-only `connect-src` as plan 3's S3; deployed from `release/version-0.2.0`, which holds `bd445f8`; superseded 2026-12-05 by the fix-batch deployment `dpl_4TbEn5w2prTxuKwx3mRL6xBrqcFo` (staging, `release/version-0.2.0` at `6c76539`, the fix batch on top of `bd445f8`), which is what plan 3's P3 now promotes) | 👤 | Deploy `affiliate` to staging from a new release branch (e.g. `release/version-0.3.0`) with this plan's commits | 🤖 `curl -sI` as plan 3's S3; sign-in page shows "Create an account"; **record the deployment id** | **Replaces the deployment plan 3's P3 promotes** (`ea6fccd` → the new one) |
| S5 ✅ 2026-12-04 (deployed: `command-6al0ufj4f-thumbtapers-projects.vercel.app` (staging, created 2026-12-01, `release/version-0.36.0` at `481e74c` = plan 2's tested `9ed912e` + plan 3b's `a0407d7` label + the 0.36.0 bump only, checked with `git log`/`git diff`); staging-command answers 200 from that build; the label itself is checked in S6.6) | 👤 | Redeploy Command staging with I3 | 🤖 Command code history shows "Starter code (sign-up)" for the S6.1 account | **Moves plan 2's P4 target** (record this id, not S5's) |
| S6 ✅ 2026-12-05 (this plan's S6.1–S6.8 all ✅; S6.4 re-run on the `1850a4f` build after the F33 fix; plan 3's S6/S7 still to run, on that build; F32 fixed by the user's redeploy `affiliate-fctui85l9-…`, which now replaces `dpl_4TbEn…` as what plan 3's P3 promotes) | 👤 + 🤖 | This plan's staging checks S6.1–S6.8 (below), **then** plan 3's S6 and S7 on the same deployment | ⛔ all green | plan 3's S7 waits for this |

⛔ **Staging fully green (this plan's S6 + plan 3's S7) before anything touches production.**

### Production (last stage) — ⏸ PARKED (2026-11-30): with plans 1–3, after staging is green, P0 is done, and the user says go

> **Production progress (2026-12-10)**, shared by the affiliate plans (plans 1–3, sign-up, self-entry, own key):
> - ✅ Migrations pushed to production on 2026-12-09 (the user's `db push`, confirmed by the user 2026-12-10; the agent
>   doesn't read the production database).
> - ✅ The affiliate app is live at `affiliate.ezzy.ph`. The user set the production env vars (screenshot 2026-12-09: all 8,
>   the payout key and the service-role key Sensitive, no `PAYOUT_ENCRYPTION_KEY`). A read-only external check on
>   2026-12-09 found the bundle pointing only at production Supabase, `vendor.ezzy.ph` baked in, no key names, and a
>   same-origin save with no session refused with 401.
> - ~~⬜ Command is not promoted~~ (superseded by the update below; own-key plan F13 was on 2026-12-10, production `/api/affiliate-payout` gives 404 (staging
>   gives 403) and the home page is about 14½ days old, so production Command predates v0.35.0. Its
>   `AFFILIATE_PAYOUT_ENCRYPTION_KEY` and `PORTAL_URL_AFFILIATE` aren't confirmed either.)
> - ✅ **Update, 2026-12-10:** Command promoted (`b5ad78a`, `release/version-0.36.1`). Read-only external check:
>   `/api/affiliate-payout` now gives 403 like staging (it was 404), the home page is freshly built, and the CSP names
>   only production Supabase. The bundle has no staging host and no key names. Command's env vars are proven only by the production checks.
> - ⬜ Production checks (each plan's own) haven't run. Not confirmed yet: vendor promote (plan 1 P4), the
>   `send-notification-email` deploy (plan 1 P3), the production Auth allowlist (plan 3 P4), and the sign-up SMTP and
>   template (sign-up P3).

Runs inside plan 3's production stage. The changes to plan 3's P-table are noted there.

| # | Who | Step | Check |
|---|---|---|---|
| P0 | 👤 | **ezzy.ph:** the Deals & Rewards Policy and Refer & Earn state the app's rule (1% of Ezzy's fee after tax); the Refer & Earn form points at the affiliate app or is retired (D1, D9) | the user confirms; 🤖 re-fetches both pages and quotes §4 |
| P1 | 👤 | Parity (plan 3's P1): production = staging minus plans 1–3's migrations and this `20261130000001` | ⛔ nothing else pending |
| P2 | 👤 | `db push --remote=<prod-ref>` (dry run first), if `20261130000001` is still pending | ⛔ listed remote |
| P3 | 👤 | Production Auth: SMTP and **Confirm signup** template (as S3) | ⛔ |
| P4 | 👤 | Affiliate production env: add `SUPABASE_SERVICE_ROLE_KEY` (production's) → plan 3's P3 **Promotes S4's deployment** | 🤖 `connect-src` names `pdkejyjidrfxksaczvfy` |
| P5 | 👤 | Command: plan 2's P4 promotes S5's deployment | — |
| P6 | 👤 + 🤖 | Production checks: sign-in page shows "Create an account"; **one** real sign-up by the user with their own address (confirm, sign in, create a code); 🤖 read-only: rows and `source='signup'` replaced | ⛔ all green |

## Verification

### Machine (every stage)
- `affiliate`: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm run test:visual`
  (never piped through `tail`, per memory).
- `command`: `npm test` (the label case), `tsc`, lint, build.
- `backbone`: T1 green, `npx supabase db lint` clean.
- Guards: `grep -rn SUPABASE_SERVICE_ROLE_KEY affiliate --include=*.ts* | grep -v node_modules` → only
  `lib/supabase/admin.ts` (and tests); after build, `grep -r SUPABASE_SERVICE_ROLE_KEY affiliate/.next/static`
  → nothing; the no-ciphertext guard (`lib/servicesSelectNoCiphertext.test.ts`) still green.

### Manual local checks — stage 4 (L)  🔄 12/12 ✅ (run 2026-11-30 with `/sim-manual-test`; L6 passed after the F26 fix)
Visible Chromium on WSLg over CDP (fresh profile `/tmp/sim-manual-test/affiliate-l4`), affiliate dev server on
`localhost:3003` started by the agent, local Supabase. Accounts made through the form or the route as
`su-test-N@example.com` (an `l4-test-1` from plan 3 already existed). Confirm links read from the
`notifications` row by read-only SQL (the user's choice: the local Edge runtime is stopped, so no email is
delivered). nina@bookdeck.com signed in by the user for L12. Screenshots in the session scratchpad `sim/shots/`.

| # | Item | Check | Status |
|---|---|---|---|
| L1 | B3 | Sign-in page: "Free to join" badge and point, "Create an account"; nothing else moved | ✅ 2026-11-30 — screenshot `l1.png`; "There is no sign-up" gone (F30: the switch row wraps to two lines) |
| L2 | B3 | Sign-up form: Create account disabled with its reason until ticked; three policy links | ✅ 2026-11-30 — disabled + reason before, enabled after; links `deals-rewards-policy/`, `terms-use/`, `privacy-policy/`, `target=_blank rel=noopener noreferrer` (hrefs checked, pages not opened) |
| L3 | B2 | Route without the agreement | ✅ 2026-11-30 — 400 with the sentence, also for `acceptedLegal: "true"`; `auth.users` and `profiles` 0 rows for the address |
| L4 | B2 | Happy path | ✅ 2026-11-30 — "Confirm your email" with the address; SQL: unconfirmed, profile `active`, portal `affiliate`, code `^NEW…` with registry `signup`, `created_by` null, 3 `affiliate_signup` consent rows (rewards/terms/privacy, version 2026-11-30), 1 confirm notification with a `localhost:3003/?confirm=` link; dev log `POST /api/auth/register 200` |
| L5 | B2, B3 | Before confirming: refused sign-in, "Send it again" | ✅ 2026-11-30 — "Confirm your email first…" + Send it again; inside 5 min the resend writes nothing (throttle, still 1 row); after 5 min a second, different link |
| L6 | B3 | Confirm link | ✅ 2026-11-30 (after F26) — the superseded link shows "This confirmation link has expired…"; the new link confirms (`email_confirmed_at` set), signs in, opens "Welcome to Ezzy Affiliate" on step 1, no starter code in the page; **first run ❌: the spent token stayed in the URL (F26); fixed and re-run with `su-test-10`: real reload, URL `http://localhost:3003/`** |
| L7 | B5 | Create the code in the guide | ✅ 2026-11-30 — `ninal2test` refused (taken, button disabled); `su-test-one` → SUTESTONE, green line, link, "Getting Started"; SQL: current code `affiliate`, no `affiliate_referral_code_changed` row |
| L8 | B5 | Starter code never shown | ✅ 2026-11-30 — `su-test-2`: starter string absent on Overview, Vendors, Settings and the bell; create card on Overview and Vendors (no Copy code); Settings "Create your code", no history, no keep-note; the bell does not list the confirmation (F31: two copy nits) |
| L9 | B4 | Close without a code | ✅ 2026-11-30 — the Overview card reopens the guide on step 1; after close + reload it auto-opens again |
| L10 | B4 | Compass and tour | ✅ 2026-11-30 — compass opens by keyboard; ArrowRight / End / wrap / Home move selection and focus; each tab's text matches the built pages; Escape returns focus to the compass (F29: visible tab scrollbar) |
| L11 | B5 | After the code | ✅ 2026-11-30 — Settings shows SUTESTONE; "Your codes" lists only SUTESTONE; a second change → "once every 30 days… from 31 Dec 2026" |
| L12 | B4, B2 | Regressions | ✅ 2026-11-30 — nina: "Getting Started" with her code once, not after reload, no create card; existing email → 409 + D6 sentence (route) and the same sentence on the form (F28: below the fold), `auth.users` unchanged at 36; the consent CHECK still allows `booker_signup`, `vendor_registration`, `kiosk_booking` |

**Test data left (local):** auth users `su-test-1` … `su-test-10@example.com` (all confirmed, all affiliates;
`su-test-1` has code SUTESTONE, the rest hold starter codes), their profiles, `user_portals`, `affiliates`,
registry and change rows, 3 consent rows each, and `affiliate_signup_confirm` notifications. nina's
browser-local "guide seen" flag in the test profile only. Nothing was deleted; a `db reset` is yours.

### Staging checks (S6; Auth emails go to the **real** address; notification emails go to `cto@ezzy.ph`)
| # | Check |
|---|---|
**Run 2026-12-05 (`/sim-manual-test`): ✅ 8/8** (S6.4 ✖ at first → F33 fixed → re-run ✅ on the `1850a4f` build). Started on `dpl_4TbEn5w2prTxuKwx3mRL6xBrqcFo` (`6c76539`): S6.1 first run ✖ (F32), S6.2, S6.7, S6.8 ✅. **S6.1 (re-run), S6.3–S6.5 ran on the user's F32 redeploy `affiliate-fctui85l9-thumbtapers-projects.vercel.app`** (staging, `release/version-0.2.0`; S6.7 and S6.8 don't depend on the env var). Both runs:
in a visible Chromium on WSLg over CDP (fresh profile `/tmp/sim-manual-test/affiliate-s6`). The user authorised the agent
to sign up by itself: test address `s6-test-1@example.com`, random password kept in the session scratchpad only.
SQL read-only with `npx supabase db query --remote --read-only` (linked to `fbxbwnfeimzhgxpshdpa`). Screenshots in the
session scratchpad `sim/shots/`. The confirmation goes as a notification (D10 = b), so on staging it arrives at
**`cto@ezzy.ph`**, not at the address typed.

| # | Check | Status |
|---|---|---|
| S6.1 | Sign up with an address the user can read → "Confirm your email"; the email arrives from `no-reply@ezzy.ph`; its link opens `staging-affiliate.ezzy.ph` | ✅ 2026-12-05 (re-run on the redeploy, `s6-test-2@example.com`): 200 and "Confirm your email" (`s6_1r-confirm.png`); `notification_emails` `sent`; the link's host is `staging-affiliate.ezzy.ph`; the user opened it from `cto@ezzy.ph` in the test browser → `email_confirmed_at` and `last_sign_in_at` 02:34:03 UTC, signed in, the token gone from the URL. **First run ✖ 2026-12-05 (`s6-test-1`, old build): `POST /api/auth/register` 200 and "Confirm your email" for the address (`s6_1-confirm.png`); `notification_emails` status `sent` with a Resend id (to `cto@ezzy.ph` by the override; **the user found it there 2026-12-05: "it looks good"**). **But the link's host is `affiliate-gamma-rust.vercel.app`, which answers 404 → F32** |
| S6.2 | 🤖 read-only: the rows as L4 | ✅ 2026-12-05: unconfirmed; profile "S6 Test Affiliate One" `active`; portal `affiliate`; `affiliates` code `NEW…` (15 chars), `created_by` null, rate null, not staff; registry `signup`; change row `null → NEW…` source `signup`; 3 `affiliate_signup` consents (privacy/rewards/terms, version 2026-11-30, ezzy.ph URLs); 1 `affiliate_signup_confirm` notification (`affiliate` portal) with a `?confirm=` link; users 105 → 106, affiliates 4 → 5 |
| S6.3 | Signed in → the guide on step 1; create a code; 🤖 read-only: `source='affiliate'`, no notification | ✅ 2026-12-05: the guide opened by itself on "Step 1 · Start here — Create your referral code", tab "Your code" selected (`s6_3b-guide.png`); `s6testtwo` → "Saved as S6TESTTWO" → Create my code → "Your code is S6TESTTWO. You're ready to share it." (`s6_3c-created.png`); SQL: current `S6TESTTWO`, registry `S6TESTTWO` source `affiliate`, change row `NEW… → S6TESTTWO` source `affiliate`, notifications still only `affiliate_signup_confirm` (no code-changed). See F33 for what Settings showed meanwhile |
| S6.4 | The starter code shown nowhere (L8) | ✅ 2026-12-05 (re-run after the F33 fix, on the staging build from affiliate `1850a4f`, deployed by the user; 🤖 the served JavaScript no longer holds the old `code-new` id and does hold the new `-input` one, and `og:image` is still `staging-affiliate.ezzy.ph`): new sign-up `s6-test-3@example.com` (200, notification `sent`, link `staging-affiliate.ezzy.ph`), confirmed by the user's pasted link. Settings opened in its create state with no starter; the guide's field is labelled again (F34); `s6testthree` created from the compass with Settings behind: **the exact starter string was in the page in 0 of 60 checks over the 4 s after Create**; Settings showed "Your referral code S6TESTTHREE", the keep-note naming S6TESTTHREE and "Your codes: S6TESTTHREE · Changed by you · Current" **without a reload** (`s6_4r-guide-created.png`, `s6_4r-settings-after.png`); Vendors then showed S6TESTTHREE and its card, no starter (`s6_4r-vendors-after.png`); Overview no starter, no create card. SQL: current `S6TESTTHREE`, change source `affiliate`, no code-changed notification. Vendors as the page behind the guide is covered by the spec only (one first pick per account). **First run ✖ 2026-12-05: before** the code: the exact starter string (compared from a private file, never printed) wasn't in the DOM or browser storage on Overview, Vendors, Commission, Withdraw, Settings, the guide or the bell ("You're all caught up."), and there was no Copy button (`s6_4-*.png`). **After** creating the code in the guide, Settings showed the starter code with Copy code until a reload → **F33** |
| S6.5 | Compass, tabs, Escape (L10) on a phone-sized window too; no tab scrollbar (F29); no-code texts (F31) | ✅ 2026-12-05: desktop 1300px and phone 390×844. The compass ("Open the Getting Started guide") opens the guide by keyboard (Enter); ArrowRight/ArrowLeft/End/Home move selection and focus together, wrapping at both ends; Escape closes it and returns focus to the compass (when the guide opened by itself, focus goes to the body: there's no opener). F29: the tablist has `scrollbar-width: none`, no visible bar, and at 390px it scrolls (559/356px) with no bar (`s6_5-phone-settings-tab.png`). F31 before the code: Overview "No vendors yet. Create your referral code to refer one."; Vendors "Create your referral code, then share your link…"; Settings "Create your referral code to start referring vendors." |
| S6.6 | Command staging → Affiliates: the new affiliate is listed; code history label "Starter code (sign-up)" | ✅ 2026-12-05: signed in by the user (Command v0.36.0); Affiliates lists "S6 Test Affiliate Two · s6-test-2@example.com · Partner · S6TESTTWO · 1%" (and S6 Test Affiliate One with its starter code: Command admins may see it); detail → Referral codes: "S6TESTTWO · Changed by the affiliate · 05 Dec 2026 · was NEW…" over **"Starter code (sign-up) · 05 Dec 2026"** (`s6_6c-detail.png`) |
| S6.7 | Existing email (one of the staging test accounts) → the D6 sentence; no new rows | ✅ 2026-12-05: `s4-import-1@example.com` → 409 and "This email already has an Ezzy account. Sign in with it, or ask the Ezzy team to add affiliate access."; at a 1300×560 window the error scrolled into view and held focus (F28, `s6_7-existing.png`); before = after: users 106, profiles 106, affiliates 5, codes 7, consents 308, notifications 1084, nothing new for that user |
| S6.8 | Policy links open the live ezzy.ph pages (Deals & Rewards Policy included) | ✅ 2026-12-05: from the sign-up form, all 9 distinct links (Referral terms, Terms, Privacy, Acceptable Use, Cookies, Refunds, Deletion, Payments, About) opened in a new tab at the expected `ezzy.ph/…` page with the matching title, `rel="noopener noreferrer"`, each 200 by `curl` (`s6_8b-deals-rewards.png`) |

**Test data left (staging):** `s6-test-1@example.com` (unconfirmed, its link dead), `s6-test-2@example.com`
(confirmed, code `S6TESTTWO`) and `s6-test-3@example.com` (confirmed, code `S6TESTTHREE`). None can be signed in to
again: the generated passwords were shredded, and `example.com` can't receive a reset. Each has a profile, `user_portals` row, `affiliates` row, registry and change rows,
3 consent rows, and 1 `affiliate_signup_confirm` notification with its `notification_emails` row. The test
browser's profile keeps `s6-test-2`'s session. Nothing deleted, nothing changed by SQL.
Then plan 3's S6 and S7.1–S7.17 on the same deployment.

## Docs to update (I7, at stage 4; recorded at close)

- `affiliate/AGENTS.md`: sign-up, the route, where the service role key may appear (I2).
- `architecture/auth-and-roles.md`: the affiliate self-registration path (beside vendor's and booker's
  sections at `:203` / `:269`); the `signup` code source; I6's self-referral note.
- `architecture/schema.md`: M1 row; the new source and consent values; `affiliate_signup_create`.
- `architecture/portals.md`: the affiliate inventory (sign-up, guide).
- `architecture/affiliate-staging-guide.md`: making a test affiliate by signing up (the real address gets
  the email).
- `architecture/production-env-checklist.md`: `SUPABASE_SERVICE_ROLE_KEY` on the affiliate project.
- `.plans/previews/affiliate-signup-guide/README.md`: the approval line.
- Discovery log Q10: a dated note that this plan reversed it (2026-11-30, the user).

## Big table

| Done | Stage | What | Owner | Notes |
|---|---|---|---|---|
| ✅ | Design | Preview `affiliate-signup-guide`, 11 screens | 🤖 / 👤 approved 2026-11-30 | 44 cells, 9 checks, 0 failures |
| ✅ 2026-11-30 | 0 · Approval | Plan, M1, service-role route, Command label, D5–D9 | 👤 | D1–D4 answered 2026-11-30 |
| ⏸ | 0 · Staging probe | B1 (R1–R4, shared with the booker plan) → D10 | 🤖 script · 👤 key + inbox | Parked 2026-11-30 by the user (D10 = b chosen). Run before staging S4 |
| ✅ 2026-11-30 | 1 · Data layer (local) | M1 + 17 T1 cases + `db lint` | 🤖 write · 👤 apply | Applied by you; T1 127/127; db lint clean |
| 🔄 | 2 · Sign-up (local) | B2 route → B3 views → I5 | 🤖 · 👤 adds the local key | Built; unit, tsc, lint, build, Playwright green; live run needs M1 + the local key |
| 🔄 | 3 · Guide + no code (local) | B5, B4, I3 (Command) | 🤖 | Built; Playwright green; I3 ✅ machine; live checks in stage 4 |
| ✅ 2026-11-30 | 4 · Manual local checks | `/sim-manual-test` L1–L12, docs (I2, I7) | 🤖 | L1–L12 ✅ (F26 fixed in the run); docs ✅ |
| 🔄 | C1 · Commits | Committed by the user via `/auto-git` 2026-12-01: root `2cbe1cd`, command `a0407d7` (`feature/share_offering_list`), affiliate `bd445f8` (`release/version-0.2.0`), backbone `2f02dda` (`feature/share_offering_list`); all signed, local, not pushed | 👤 | Left: a root follow-up (`.plans/INDEX.md` + the email-guide line) and this plan edit. Deploy branches must contain these commits (S1, S4, S5) |
| ⬜ | 5 · Staging (in plan 3's stage 5) | S1 migration → S2 key → S3 Auth email → S4 app → S5 Command → S6 checks, then plan 3's S6/S7 | 👤 + 🤖 | New deployment ids for plan 3's P3 and plan 2's P4 |
| ⏸ | 6 · Production (with plans 1–3) | P0 website → P1–P6 | 👤 + 🤖 | Parked until staging is green, P0 done, and the user says go |
