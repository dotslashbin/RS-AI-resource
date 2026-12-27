# Affiliate feature — plan 3 of 3: the affiliate app

**Date:** 2026-11-27
**App / scope:** `affiliate/` (every affiliate screen, its services, types and tests; its staging and
production deploy) — plus **one new read-only database function in `backbone/`** (M1, an approval
gate) and **env vars on Command** in the release. ⚠️ **Cross-app:** (1) `backbone/` for M1 and its
test cases; (2) Command's `PORTAL_URL_AFFILIATE` on staging and production, plus a Command
redeploy so the value takes effect (F15); (3) **only if D3 = (a)**, one line in
`backbone/supabase/config.toml` (local Auth allowlist). No Command, vendor or booker **code** changes.
**Status:** COMPLETE (2026-12-27), closed by the user's decision; the items left open are follow-ups below. release: staging ✅ S1–S5 · ⏸ S6–S7 parked (user: staging tested; not recorded as run) · production ✅ P1–P5 · ⏸ P6 two checks parked (invitation, tax-unset). Previous status line: IN PROGRESS — stage 5 (staging) started 2026-11-29 — approved by the user 2026-11-27 ("Accept all recommendations": D1–D11 resolved, M1 approved via D2); stage 1 ✅ (2026-11-27, local: M1 applied, T1 111/111, db lint clean); stages 2–3 ✅ (2026-11-28, local: machine + live L2/L3 13/13); stage 4 ✅ (2026-11-29, local: machine + live L4 12/12) — release: staging 🔄 (S1–S3 ✅, S4–S5 🔄, S6–S7 ⬜; sign-up and guides join this release: `2026-11-30-affiliate-signup-and-guides.md`, S7 waits for it) · production ⬜ · **2026-12-10: production 🔄** — migrations and the affiliate app live 2026-12-09; Command promoted 2026-12-10; production checks to run

**TAOCP:** B1 (`lib/money.ts`: money in integer centavos), B6 (`lib/commissionFilters.ts` scans; the vendor-name lookup in `services/commissions.service.ts`). Every other item is UI, schema, RLS or framework work — no TAOCP line (added 2026-11-27, when plan-authoring §3/§6 gained the rule).

> The affiliate's half of the feature: the screens an invited affiliate signs in to, drawn on top
> of plan 1's database functions. Theme to optimise: **the affiliate app draws, the database
> decides.** Every money and referral rule already lives in plan 1's SECURITY DEFINER functions
> and RLS. This plan calls them with the affiliate's own session, maps their refusals to
> sentences, and adds no second copy of any rule.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = blocker (must ship for the app to be usable) · I# = important ·
> M# = migration (approval gate, drafted inline, not written) · D# = decision · F# = finding
> (verified fact) · L#.# = manual local check · S# / S7.# = staging release step / staging check ·
> P# = production release step · C# = commit hand-off. Q#, P5–P7 = the **discovery log**
> (`2026-11-02-affiliate-dashboard-discovery.md`); "plan 1 D5", "plan 1 F23" =
> `2026-11-14-affiliate-data-layer.md`; "plan 2 D11", "plan 2 F46", "plan 2 S4.12" =
> `2026-11-23-affiliate-command.md`; "preview F15" = `.plans/previews/affiliate-dashboard/README.md`.
> "M4 `:1043`" etc. = plan 1's migration files by their M-number (M1 `20261118000001` … M6
> `20261118000006`, M7 `20261121000001`); "plan 2 M1" = `20261123000001`. All other numbers are
> local to this plan.

Predecessors: plan 1 (staging ✅, production ⏸), plan 2 (staging ✅ 2026-11-28, production ⏸),
the discovery log (closed 2026-11-14), the setup plan `2026-11-02-affiliate-app-setup.md`
(COMPLETE), the preview `.plans/previews/affiliate-dashboard/`. Successor: none. **Plans 1–3 go
to production together, in order 1 → 2 → 3, only after this plan is green on staging and the
user says go.**

---

## ▶ RESUME HERE (updated 2026-12-06 — plan 3b is green on staging; this plan's S6/S7 is next)

> **2026-12-06, current state — start here.** Plan 3b (`.plans/2026-11-30-affiliate-signup-and-guides.md`) is ✅ on
> staging: S1–S6, plus I8 (Share link), I9 (the hamburger, Change code colour) and F35, checked on the user's phone.
> **Affiliate staging** was rebuilt by the user 2026-12-06 from **`939cb75`** (v0.3.0, `release/version-0.2.0`, pushed)
> **with `NEXT_PUBLIC_VENDOR_URL=https://staging-vendor.ezzy.ph`**: the earlier `939cb75` build had lost it, so the code
> card showed no link, Copy link or Share link (plan 3b F36). 🤖 The served bundle now inlines that URL. **This rebuild is
> what P3 promotes and what S6/S7 run on** (`dpl_` id not recorded). Command staging: `dpl_Eb1h84…` (`ec39bb2`).
> ⚠️ **P3:** set `NEXT_PUBLIC_VENDOR_URL=https://vendor.ezzy.ph` on production **before** the build that gets promoted. If it's
> missing, the share links silently disappear.
> **Next:** S6 accounts, then S7.1–S7.17 on that build (with the F29 / F33 live checks, the 390px tab bar, the guide
> tabs, Command's 404 link, and the new hamburger drawer). Then the user closes the 🔄 findings they are satisfied with.
> The notes below are history.


> **2026-12-05: committed and deployed.** Commits (by the user, `/auto-git`): affiliate `6c76539` (`release/version-0.2.0`),
> command `ec39bb2` (`release/version-0.36.0`), root `4318497`. Both pushed and on staging; the agent confirmed each host
> serves its new commit: affiliate `dpl_4TbEn5w2prTxuKwx3mRL6xBrqcFo` (staging, `release/version-0.2.0` at `6c76539`, the fix batch on top of `bd445f8`) → **P3**; Command `dpl_Eb1h84QjpFJ7oy4V97r8WRBX8jfd` (staging, `release/version-0.36.0` at `ec39bb2`, the lint cleanup on top of `481e74c`) → **plan 2's P4**.
> **2026-12-05, plan 3b S6 run: the affiliate deployment changed.** Plan 3b's F32 (the confirm link used
> `affiliate-gamma-rust.vercel.app` because `NEXT_PUBLIC_APP_URL` wasn't in the build) was fixed by a redeploy by the user:
> **`affiliate-fctui85l9-thumbtapers-projects.vercel.app`** (staging, `release/version-0.2.0`, same commit; `dpl_` id
> not yet read). **It replaces `dpl_4TbEn…` as what P3 promotes, and S6/S7 run on it.** Plan 3b F33 (Settings shows
> the starter code after the guide creates the code) was then fixed (affiliate `1850a4f`) and deployed to staging by the user;
> plan 3b's S6 is ✅ on that build. ~~The staging build from `1850a4f`~~ superseded the same day: plan 3b I8 (Share link,
> `95bf7f0`) and I9 + F35 (the hamburger and Change code colour, `a14dfb7`) were added and **affiliate staging was redeployed
> from `939cb75`** (= `a14dfb7` + the 0.3.0 version bump only; the served JavaScript has the new menu and share toast).
> **That `939cb75` build (v0.3.0) is now what P3 promotes and what S6/S7 run on** (its `dpl_` id not yet read). Plan 3b S6
> ran on `1850a4f`; the two later commits touch only the header, sidebar and code card, so S6 is not re-run, and the
> I8/I9 phone checks happen on the new build.
> **Next:** the tester runs plan 3b S6, then this plan's S6/S7 (with the F29 / F33 live checks, the 390px tab bar, the guide
> tabs and Command's 404 link). Then you close the 🔄 findings you are satisfied with.


> **2026-12-04, fix batch stage B (Command) — fixed in code, not committed.** Plan 3b F22 (= plan 2 F24): lint 21 → 0
> with no rule disabled; tsc 0, `npm test` 332/332, build 0, Playwright 133/133. One runtime change: the 404 page's link
> is now a Next `<Link>` (client-side navigation). **Next (👤):** commit `affiliate` on `release/version-0.2.0` and
> `command` on `release/version-0.36.0` (your branch choice, 2026-12-04), plus root; deploy both to staging and record
> the deployment ids (affiliate → P3, Command → plan 2's P4); then the tester runs plan 3b S6 and this plan's S6/S7
> (F29/F33 live checks there). F43 decided (keep both as built).


> **2026-12-04, fix batch stage A (affiliate app) — fixed in code, on local, not committed.** F29, F33, F35 a–d, F37, F20
> and plan 3b F27, F28, F29, F31 are 🔄 "fixed in code, left open for you to close". Machine: `npm test` 160/160, tsc 0,
> lint 0, build 0, Playwright 70/70 (was 59 before the batch's 11 new cases; the new behaviour specs were shown to fail
> on the old code). New: F42 (Command has no warm-up; note), F43 (two judgement calls in F35; decided 2026-12-04: keep both as built).
> Not run: a visible WSLg look at F35 a / 3b F29 (only if you ask). **Next: stage B**, plan 3b F22, Command's lint
> cleanup in `command/` (re-count first; then lint, tsc, test, build, full Playwright). Then the user commits (drafts
> per repo: `affiliate`, `command`, root; ask which branch first), deploys new affiliate + Command staging builds
> (record the ids: affiliate → P3, Command → plan 2's P4), then the tester runs plan 3b S6 and this plan's S6/S7.


> **2026-12-04: findings round — a fix batch now comes before the tester's run.** Decided by the user (stage A now 🔄, see above):
> affiliate app — F29 (refusal signs out locally), F33 (bell refreshes on focus), F37 (hide meter for staff), F35 a–d
> (phone tab bar, repeated sentence, "0 of 0", negative line badged "Adjustment"), F20 (warm-up for the smoke test),
> plan 3b F28 (scroll sign-up error into view), F29 (hide guide tab scrollbar), F31 (two texts while no code), F27
> (no service worker under `next dev`); **Command** — plan 3b F22 (fix all 21 lint problems). Closed: F30, F39, F40.
> Accepted: plan 3b F30. Kept open: F32 (until S7.6). Parked: F41 (sign-out policy, own plan after this release).
> **Consequence:** one more affiliate staging deploy (replaces plan 3b S4's, so plan 3's P3 target moves) and one more
> Command staging deploy (replaces `command-6al0ufj4f…`, so plan 2's P4 target moves), both before plan 3b S6 and plan 3 S6/S7.

> **2026-11-30: sign-up and the Getting Started guide join this release.** Plan
> `.plans/2026-11-30-affiliate-signup-and-guides.md` (DRAFT, awaiting approval) builds them and slots its staging
> steps into this stage 5 **before S6/S7**: its migration `20261130000001`, `SUPABASE_SERVICE_ROLE_KEY` on the affiliate
> staging env (reverses S2's "Not set"), the Auth "Confirm signup" email, a **new affiliate deployment** (replaces the one
> P3 promotes) and a **Command redeploy** (moves plan 2's P4 target again). **S7 waits** until that plan's S6 checks pass,
> so S7 runs on the app with both features. Production stays parked until plans 1–3 and that plan are green on staging,
> the user has updated ezzy.ph (its P0), and the user says go. No status in this plan changed.

- **Stage 5 so far:** S1 ✅ (M1 on staging) · S2 ✅ (Vercel env, all Config, attached to "staging") · S3 ✅ (host check;
  F39 Vercel login and F40 placeholder domain fixed, both left for you to close; **affiliate deployment id still to
  record for P3**) · S4 🔄 (allowlist entry added by you; proven by the first link) · S5 🔄 (`PORTAL_URL_AFFILIATE` set,
  Command redeployed; **new Command deployment id still to record in plan 2's P4**).
- **Pick up with the invitation test:** in **`https://staging-command.ezzy.ph`** (check the address bar) → Affiliates →
  Import a one-row CSV with an address you can read → **Confirm import** → **Send invitation** → note the row's text. The
  agent then checks read-only (new affiliate row, `recovery_sent_at` set). The link must open `staging-affiliate.ezzy.ph`.
  2026-11-30: a first attempt never reached staging (no new affiliate, no `recovery_sent_at` in 24 h) — probably done
  in another Command or not confirmed; if it was production Command, check that first.
- **Then:** S6 accounts (partner invited at their own address; optionally REF one with the portal + Set password), S7
  with `/sim-manual-test`. S7.15's Summit booking auto-completes ≈ 2026-12-01 01:00 UTC.
- **How to use staging:** `architecture/affiliate-staging-guide.md` (no seed data, by plan 1's L1).

## (history) Earlier RESUME notes (2026-11-29)

- **Done so far:** stages 1–4 ✅ on local and committed (affiliate `d47111e`, `6fd3e1d`, `4247f9f`; backbone
  `8fd1abf`; root `1d4817c`, `d8b257a`, `a5bcfd8`). Machine: unit 121/121, Playwright 47/47. Live local: L2 7/7,
  L3 6/6, L4 12/12. **Stage 5 🔄:** S1 ✅ (M1 on staging, verified read-only 2026-11-29). Architecture docs synced
  for the two new migrations (I4, partly).
- **Live where:** local — everything · **staging — M1 only** (no affiliate app yet; Command's
  `PORTAL_URL_AFFILIATE` still blank) · production — nothing.
- **2026-11-29 (later):** pushed `release/version-0.2.0` (`ea6fccd` = `4247f9f` + version bump); first Vercel build failed
  on missing Supabase vars (fixed by the user: names + Config type), now deployed at `staging-affiliate.ezzy.ph`, but
  **behind Vercel Authentication (F39)** — fix that, then the agent runs S3's check. No staging seed (plan 1 L1); how
  to use staging: `architecture/affiliate-staging-guide.md`.
- **Paused here by the user (2026-11-29)** to work on another issue. Pick up with:
  1. 👤 push `affiliate` `feature/build_app` (`4247f9f`, or a `release/version-x.y.z` cut from it) to
     `thumbtaper/affiliate` — GitHub has only the setup app (`master` `523cd02`);
  2. 👤 S2–S3: Vercel project + the six env vars (Release → S2) + deploy + `staging-affiliate.ezzy.ph`; then
     🤖 the S3 host check; 👤 S4 Auth allow-list; 👤 S5 Command env + redeploy (F15, update plan 2's P4 id);
     👤 S6 accounts per D7; then S7 with `/sim-manual-test` (staging; read-only SQL only).
- **Open for you:** F29 (refused sign-in signs out everywhere — decide before S7), F33, F35, F37, F20; close
  F30/F32 if satisfied.
- **Watch out for:**
  - Staging Auth emails go to the real address; notification emails to `cto@ezzy.ph`. `ref@ezzy.oh` is not
    deliverable and TSTREF2 has no `affiliate` portal (F9, F10).
  - One browser profile per app when testing on localhost (F31); hosted hosts are separate, so it doesn't apply on staging.
  - Every affiliate read carries `.eq(owner, currentUserId())` (F27); never select `details_enc` or `*` (F4).
  - Local `command/.env.local` now points `PORTAL_URL_AFFILIATE` at `http://localhost:3003`.

---

## Scope

**In (`affiliate/`, plus M1):**
- Every screen in the preview (as amended by P7: no "reserved word" screen): **Overview** (four
  KPIs, balance card, "How you earn"), **Vendors** (Q12, Q25, code card), **Commission** (lines
  with references, the date filter, status chips, upcoming estimates, Q4e, Q20, Q23, Q24),
  **Withdraw** (every state, the request, cancel, history and receipts, Q42–Q50), **Settings**
  (code, share link, live check, self-service change, history, Q16, Q22), and a **notifications
  panel** (not drawn in the preview; D5).
- The states the preview does not draw: commission off (tax unset, Q41), withdrawals off (no
  minimum, Q45), no payout details (Q46, drawn), staff (Q48), a rejected request (Q44), a
  negative balance (Q4-neg, preview F15), no vendors yet, loading and error.
- Hand-written TypeScript interfaces for every plan-1 table and function the app reads.
- Database refusals → sentences (copying Command's matching approach, F7).
- The signed-in shell: sidebar / tab bar / header copied from Command, the theme toggle
  (setup F17), the gate change (D4).
- Unit tests, Playwright behavioural specs on the app's own port (3400).
- The new Vercel project, staging deploy, staging Auth allowlist entry, then production (§12).

**Out:** anything plan 1 or 2 owns (every Command screen, the email function, the vendor lookup);
affiliate self-entry of payout details (Q17, Q32); the 7-day refund policy (P2); the "unusual
patterns" report (Q21); fixing plan 2's F38 or F46 (D10); booker's F47 date bug (but see B1's date
rule, which avoids the same mistake here); a sidebar count badge; screenshot baselines (D9); push
notifications (the affiliate portal has no push row, plan 1 F7); switching commission on in
production (plan 2 D16).

## Assumptions (stated, not confirmed)

1. **Affiliates have tens of lines, not tens of thousands, at launch** (plan 1 Assumption 1;
   F11 of the preview: amounts are tiny). The Commission screen loads the caller's lines for the
   chosen date range in one query, capped (B6). If wrong, it needs paging.
2. **The other three apps' Vercel arrangement is the model** for the new project (how staging and
   production are split, how Promote works, domain mapping). It cannot be read from here (no
   Vercel CLI, plan 2 S2 note), so the user confirms it at D8.
3. **`staging-affiliate.ezzy.ph` and `affiliate.ezzy.ph` are the hosts** (setup plan `:502`,
   following `architecture/overview.md:103-109`). DNS is the user's.
4. **The preview's 2026-11-13 revision is approved** — the discovery log says so
   (`2026-11-02-affiliate-dashboard-discovery.md:44-45`, 2026-11-14), the README says it awaits
   review (`README.md:3`, `:15-19`). → D1; nothing is built on those screens until D1 is answered.
5. **Command's set-password link uses the implicit flow** (`command/app/api/users/route.ts:167-168`,
   `send-set-password-link/route.ts:58-59`: server-side `resetPasswordForEmail` with
   `redirectTo` = the portal origin), which the affiliate app already handles (`#access_token`,
   `affiliate/lib/supabase/client.ts:61`, `:88-93`; setup F25). Checked live only in L4 / S7.2.

---

## Findings (verified 2026-11-27 by reading the files named)

### F1 — The preview's approval record disagrees with itself  → D1
`.plans/previews/affiliate-dashboard/README.md:3` and `:15-19`: the 2026-11-13 revision (1 % after
tax, line references, withdrawals) is "awaiting the user's review". The discovery log
(`2026-11-02-affiliate-dashboard-discovery.md:44-45`) records "revised version approved by the user
2026-11-14". One of them is stale; the README was most likely never updated.

### F2 — The affiliate cannot read the rule it earns under  ⚠️ → M1, D2
`platform_fee_settings` is readable by Command admins only
(`20260726000001_platform_fee_settings_rls_tighten.sql:36-42`; plan 2 F4). The affiliate's own
`affiliates` row gives `commission_rate_percent`, NULL meaning "the default" (M1 `:93-96`; own-row
policy "affiliates read their own row" in M1), but not the default itself. `affiliate_balance()`
returns the minimum and the blocker, not the tax rate (M4 `:825-835`). `affiliate_my_upcoming()`
returns no rows while the tax rate is unset (M4 `:1001`), which looks the same as "no paid bookings
yet". So three things in scope cannot be drawn from the current surface:
1. the "commission off" state (Q41) — indistinguishable from an empty account;
2. the header pill "Your rate · 1 % of Ezzy's fee after tax" (`screens.js:157`) when the rate is the
   default;
3. "How you earn" and its worked example (`screens.js:260-262`), which needs the fee %, tax % and rate.
Hard-coding "1 %" or "12 %" in the app would be a second copy of the rule, and wrong for an
override (S4IMP01 is 1.5 % on staging, F9).

### F3 — The affiliate cannot read `vendors`; line vendor names come from `affiliate_my_vendors()`
M6 (`20261118000006_vendor_read_requires_booker_portal.sql`) narrowed the browsing policy to the
`booker` portal, so a PostgREST embed `affiliate_commissions → vendors(name)` returns NULL for an
affiliate. `affiliate_my_vendors()` (M4 `:908-957`) returns every vendor the caller refers **or has
lines from** (`:946-951`), so it covers every non-NULL `vendor_id` on the caller's lines. Manual
lines have `vendor_id` NULL (M4 kind shape). B1 joins the two in the service. No migration.

### F4 — The affiliate can read their own payout ciphertext
`affiliate_payout_methods` "affiliates read their own payout method" (M3 `:133-140`) is a row policy
with table-level SELECT (M3 grants), so `select *` would return `details_enc`. Useless without the
server key (plan 1 M3 note), but the rule is **nothing in the app selects it**: the service names
`method_type, display, status` only, and a unit test greps the services for `details_enc` (I2).
Withdrawals carry their own masked snapshot (`destination_type`, `destination_display`, M4 `:45-46`).

### F5 — The app's gate is narrower than the database's affiliate caller  → D4
`affiliate/lib/affiliateGate.ts:34-38`: active profile **and** `affiliate` portal. The database's
caller check also needs an `affiliates` row (M1 `:155-157`, raising `42501` "Only active affiliates
can do this"). Plan 2 D6 keeps portal ⇔ row on Command's own paths, but a session can still lose
access mid-use: suspension (profile status), the portal removed in Edit User, or a direct SQL grant.
Every function call then raises `42501`; today nothing in the app reacts to it.

### F6 — Nothing reads "when can I next change my code" without restating the 30-day rule  → D6
`check_my_referral_code()` returns `next_change_at` only when the verdict is `too_soon` (M2
`:335-339`), and `referral_code_verdict()` checks `current` **before** `too_soon` (M7 `:34-52`), so
asking about the current code never yields the date. `change_my_referral_code()` returns it after a
save (M2 `:385`). The app could compute it from the own-row history (M2 policy `:109-117`), but only
by writing "30 days" and "source = affiliate" into TypeScript.

### F7 — The refusals the app will meet, and how Command already words them
- `affiliate_request_withdrawal`: `22023` with `hint = 'affiliate_' || blocker` — `affiliate_staff`,
  `_withdrawals_off`, `_open_request`, `_below_minimum`, `_no_payout_details` (M4 `:1043-1046`); then
  `22023` "There is nothing available to withdraw", no hint (`:1055-1056`).
- `affiliate_cancel_withdrawal`: `P0002` "Withdrawal not found" (`:1117`); `22023`
  `hint = 'affiliate_cancel_too_late'` (`:1120-1122`).
- `change_my_referral_code`: `23505` with constraint `affiliate_referral_codes_referral_code_pkey`
  (taken); `22023` no hint with three human messages (current, too soon, format) (M2 `:370-378`).
- Every affiliate function: `42501` "Only active affiliates can do this" (M1 `:157`).
Command's `command/lib/affiliateErrors.ts:1-60` already matches hint → constraint name → `42501` →
verbatim message → generic, never on message text. B1 copies that approach (copy, not share:
`architecture/conventions.md:38-46`), with sentences written **to the affiliate** ("you", not "this
affiliate").

### F8 — Notifications need nothing new
`notifications` RLS: own rows select / update / delete (`20260525000002_notifications.sql:52-66`);
grants select / update / delete to `authenticated` (`20260620000001_api_role_grants.sql:66`); in the
Realtime publication (`20260525000002:73`). Plan 1 writes affiliate rows with `portal = 'affiliate'`
(M4 `:467-490`; M2's code-changed trigger). Command's panel and service are the pattern
(`command/services/notifications.service.ts`, `command/components/layout/NotificationPanel/`).
Command uses Realtime (`command/components/layout/AppShell/useAppShell.ts:134-157`); core rules say
Realtime only where explicitly needed → D5.

### F9 — Staging state (read-only `db query --remote --read-only`, 2026-11-28 00:49 UTC)
Newest migration `20261123000001`; portals `vendor, booker, command, affiliate`; settings tax
**12**, minimum **5**, default rate **1**, live from `2026-11-27 16:43:17 UTC`; fee 11 % (plan 2
S4.3). Affiliates:
| Code | Portal | Staff | Rate | Lines | Withdrawals | Payout method | Affiliate notifications |
|---|---|---|---|---|---|---|---|
| `TSTREF2` (REF one, `ref@ezzy.oh`) | ⚠️ **no** | no | default | 2 | 3 | bank | 7 |
| `S4STAFF02` (`s4-staff-1@example.com`) | yes | **yes** | default | 1 | 1 (payroll) | — | 1 |
| `S4IMP01` (`s4-import-1@example.com`) | yes | no | **1.5** | 0 | 0 | — | 0 |
| `S4IMP02` (Marites Bautista, `demo.booker1@example.invalid`) | yes | no | default | 0 | 0 | — | 0 |
Booking `30000000-…0003` (Summit, attributed to TSTREF2) is `returned` since 2026-11-28 00:21 UTC;
the cron should complete it around 2026-12-01 01:00 UTC (plan 2 S4.12).

### F10 — None of the staging affiliates can receive a set-password email
`ref@ezzy.oh` is not deliverable (the user), and the other three are `example.com` /
`example.invalid`. Auth emails (set-password, reset) go to the **real** address on staging;
notification emails go to `cto@ezzy.ph` (memory: staging email override). So signing in on staging
needs either a new account at an address the user controls or a re-addressed one → D7.

### F11 — Local ports
`affiliate/` serves on 3000 by default (`affiliate/AGENTS.md`, Development) and Playwright on 3400
(`affiliate/playwright.config.ts:36`, `:49`). The local Auth allowlist is `localhost:3000–3002` and
`127.0.0.1:3000` (`backbone/supabase/config.toml:160`). Command is on 3000 locally
(`PORTAL_URL_COMMAND`, plan 2 F14); plan 2 D11 tested the invite against 3002 with booker stopped.
→ D3.

### F12 — There is no local affiliate data, by decision
Plan 1 L1 ✖ (F23, option B, 2026-11-22): no seed or demo script. Local affiliates come from
Command's Add User with the Affiliate chip; money from Command's manual line
(`command_add_commission_adjustment`, which works with the tax rate unset: M4 `:1615-1662` checks
only the affiliate, the amount and the reason); withdrawals need the minimum set (Command Settings,
reversible — only the tax rate is one-way) and payout details entered in Command (needs local
`PAYOUT_ENCRYPTION_KEY`, as in plan 2's L4). Real earned lines are a staging check (S7.15).

### F13 — Dependencies already cover the preview
The preview needs no package (`README.md` "Additional packages required: none"). Command's
notification panel imports only `lucide-react` (`NotificationPanel.tsx:2`, `NotificationItem.tsx:1-5`);
vendor's `DateRangeFilter` imports `lucide-react`, `clsx` and its own utils
(`vendor/components/ui/DateRangeFilter/DateRangeFilter.tsx:2-7`). Both are in `affiliate/package.json`.
There are no Radix dialogs; Withdraw and Cancel are inline actions in the preview, not modals.
**No new dependency.**

### F14 — The share link needs a public vendor origin
Command builds the share link server-side from `PORTAL_URL_VENDOR`
(`architecture/portals.md:1102`, `buildReferralUrl`). The affiliate app has no server routes and
must not get any (`affiliate/AGENTS.md`, rules). The vendor host is not a secret, so a
`NEXT_PUBLIC_VENDOR_URL` (vendor's `NEXT_PUBLIC_BOOKER_URL` is the precedent,
`architecture/production-env-checklist.md:44`) is the plain answer. → I3.

### F15 — A Command env var change needs a Command redeploy, which moves plan 2's P4 target
Vercel binds env vars to a deployment; a `NEXT_PUBLIC_` value is baked at build
(`architecture/production-env-checklist.md:96`), and the existing order for `PORTAL_URL_BOOKER`
ends in "redeploy" (`:142-148`). Plan 2's P4 promotes `command-d3esxbe7y…` (`9ed912e`), built with
`PORTAL_URL_AFFILIATE` blank. Setting it on staging (S5) therefore means a fresh Command staging
deployment of the **same commit**; that deployment is the one then tested (S7.2) and promoted. Plan
2's P4 line must be updated to the new id at S5 (a doc edit to plan 2, no code).

### F16 — One `db push` applies every pending migration on the branch
Plan 1 M1–M7, plan 2 M1 and this plan's M1 all sit on `backbone`
`feature/affiliate_portal_groundwork` (now `d0d5f11`). On production, plan 1's P2 `db push` will
therefore apply all nine unless this plan's M1 is not yet committed. All are additive and inert
(M1 is a read-only function), so that is acceptable, but the production parity check (P1) must
expect the full list, and plans 2 and 3's own push steps then find nothing pending.

### F17 — Existing patterns this plan reuses (located, not rebuilt)
- Injectable data access for real hooks under Playwright: `command/components/affiliates/affiliatesApi.ts:1-25`
  (context whose default is the real services; `/ui-gallery` provides a fake).
- Service layer, hook-as-controller, row mapping: `architecture/conventions.md:48-98`.
- Gate and access service: `affiliate/lib/affiliateGate.ts`, `affiliate/services/affiliate-access.service.ts`.
- Shell pieces: `command/components/layout/{Sidebar,TabBar,AppHeader,NotificationPanel}`.
- Error mapping: `command/lib/affiliateErrors.ts`; display helpers: `command/lib/affiliateDisplay.ts`,
  `affiliateWithdrawalDisplay.ts` (status words — copy, then reword for the affiliate).
- The date filter and its presets: `vendor/components/ui/DateRangeFilter/` (preview F8).
- CSP `connect-src` is already derived from the Supabase URL (`affiliate/next.config.ts:51`, `:106`),
  so Realtime would work if D5 chose it.

### F18 — B2's session-loss re-check waits for the first page hook  (stage 1, 2026-11-27)  📝
B2 has two halves. The gate's third condition (the `affiliates` row) is done. The other half
(any `42501` → re-run the gate → sign out if refused) needs a caller: no page hook exists until
stage 2. Stage 1 adds `isAccessLost()` in `lib/affiliateErrors.ts` (unit-tested); stage 2 wires the
shell's re-check and the first hooks to it. B2 stays 🔄 until then.

### F19 — Playwright's server command no longer goes through `npm run dev`  (stage 1, 2026-11-27)  📝
I1 pinned `dev` to `--port 3003`; `npm run dev -- --port 3400` would then pass two `--port` flags.
`playwright.config.ts` now starts `npx next dev --webpack --port 3400` itself (comment in the file).

### F20 — The first smoke test timed out once on a cold dev server under load  (stage 1, 2026-11-27)  🔄 fixed in code 2026-12-04 (fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70, left open for you to close — **decided 2026-12-04 (you): warm up like Command** (warm `/` before the specs, or a longer timeout for that first test). Test config only
First `npm run test:visual` run: 11/12, `smoke.spec.ts:9` "loads at /…" failed `page.goto: Test timeout of
30000ms exceeded` (the first page compiles the app). Re-run of `smoke.spec.ts` alone: **12/12** (2.0 min),
load average 14–16. Same shape as plan 2's F40 in Command. Not changed; options: leave it, or raise the
smoke spec's timeout / warm `/` in the config as Command did.
**Fix (2026-12-04):** `playwright.config.ts` `globalSetup: "./visual-tests/warm-up.ts"`, which fetches `/` once
(180 s budget) after the server is up and before any spec. ⚠️ Command's config does **not** actually warm `/` (its
`webServer.url` is `/ui-gallery`, like this app's; plan 2 F40 only raised timeouts by hand), so this follows the
decision's own wording, not a copy of Command → F42.

### F21 — Two new T1 cases compared `t` with `true`  (stage 1, 2026-11-27)  ✅ fixed
`concat_ws` prints a boolean as `t`/`f`; two section-9 cases expected `true`/`false`. The function's
values were right (₱176.00 / ₱154.88 / ₱1.55; override ₱3.10). Test-only fix (`rate_is_override::text`),
re-run 111/111.

### F22 — History follows Command's URL-less pattern, not a `?page=` mirror  (stage 2, 2026-11-27)  📝 changed from B3's text
B3 said the page would be mirrored to `?page=`. Built instead as Command's useAppShell does it
(`command/components/layout/AppShell/useAppShell.ts:190-256`): each navigation pushes `{ page }`
with no URL change, Back walks back, re-selecting the current page pushes nothing, a reload returns to
Overview. Simpler, already proven, and nothing needs a deep link yet (notifications are not links).
Revisit only if a deep link is wanted. `shell.spec.ts` covers Back and the no-duplicate rule.

### F23 — The sidebar has no hook: the preview has no drawer  (stage 2, 2026-11-27)  📝
The Components table listed `useSidebar` (open/close, from Command). The preview hides the sidebar below
860px and uses the tab bar there (`preview.css` 860px block), so there is no drawer state to hold. `Sidebar`
is pure display. Command's user menu is a Radix popover; this app has no Radix, so sign-out is a plain button.

### F24 — A changing `onAccessProblem` looped page loads  (stage 2, 2026-11-27)  ✅ fixed
Found by `shell.spec.ts` (429 access re-checks in the `error` fixture): a failed read called
`onAccessProblem`, the gallery's callback changed identity on every render, so `useOverviewPage`'s
`load` re-ran forever. The real app passes a stable `useCallback`, but the hook must not depend on that.
Fixed in `useSignedInShell.ts`: the callback is held in a ref and pages get one stable function. Re-run 13/13.

### F25 — `NotBuiltYet` stands in for pages of later stages  (stage 2, 2026-11-27)  ✅ removed 2026-11-28 (stage 4, F36 d)
`components/shared/NotBuiltYet/` renders a heading for Vendors / Commission (stage 3) and Withdraw /
Settings (stage 4), so the navigation is complete. Nothing deploys before stage 4; stage 4 deletes it.

### F26 — No `trash` command on this machine  (stage 2, 2026-11-27)  📝
The core rules prefer `trash` over `rm`. Neither `trash` nor `trash-put` is installed; `gio trash` (recoverable,
`~/.local/share/Trash`) was used to remove `components/layout/SignedInPlaceholder/` (obsolete per B3).

### F27 — Owner-only reads trusted RLS, which also returns every affiliate's rows to a Command admin  (stage 3, 2026-11-27)  ✅ fixed — ⚠️ escalated stage-1 defect
Stage 1's services read `affiliate_commissions`, `affiliate_withdrawals`, `affiliate_payout_methods`,
`affiliate_referral_codes`, `affiliate_referral_code_changes` and `affiliates` with no owner filter, relying on
the own-row policies. But each table also has "command admin or root can read …" (e.g. M4 `:243-266`), and an
admin can be an affiliate (plan 2 Assumption 4). Such a person would have seen **every affiliate's** lines and
withdrawals in this app, and `getMyPayoutDestination`'s `maybeSingle()` would have failed on many rows. Not a
leak beyond what RLS already grants that admin, but wrong data on the wrong screen. **Fix:**
`services/currentUser.service.ts` (`currentUserId()` from the local session) and `.eq("affiliate_user_id" |
"user_id", me)` on every such read; `getMyCurrentCode()` no longer takes an id. **Guard:**
`lib/servicesScopeToCaller.test.ts` checks every `.from("<affiliate table>")` chain for its owner filter;
shown to fail when one is removed (throwaway copy, 2026-11-27). Notifications were already safe (own-row
policy only). RPCs were already safe (`auth.uid()` inside).

### F28 — Commission follows the preview's filters; no "lines shown" total  (stage 3, 2026-11-27)  📝 changed from B6's text
B6 said "default: Last 3 months" and B1 named a Commission filter total. The approved preview's Commission
screen defaults to **all dates** (a list's normal state is unfiltered) and shows a **count**, "N of M lines", with
no peso total; its chips are All · Upcoming · Earned · Available · Held · Withdrawn · Adjustments (cancelled and
in-withdrawal lines under All only). Built to the preview. `lib/commissionFilters.ts` was rewritten
(open-ended ranges, `withFrom`/`withTo` refuse an inverted range, `presetOf`, `rangeText`, `noMatchSentence`);
`shownTotal` removed as unused. The one peso sum the app shows is now the Overview's upcoming **estimate**.

### F29 — A refused sign-in ends the user's sessions in every app  (L2.2, 2026-11-28)  🔄 fixed in code 2026-12-04 (fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70 (new `auth-refusal.spec.ts` fails on the old global call: `Received: "global"`), left open for you to close; live check on staging in S7 — **decided 2026-12-04 (you): fix the refusal path only** — `signOut({ scope: "local" })` for a refused sign-in and the session-loss re-check, affiliate app only; the normal "Sign out" stays global. Needs a code change + a new affiliate staging deploy before the tester's S6/S7. The wider behaviour → F41
`affiliate/services/auth.service.ts` `signOut()` calls `auth.signOut()` with Supabase's default **global** scope, and both
gates (`useAppShell.ts`, `useLoginPage.ts`) call it for a refused account. Observed: sofia (booker + vendor) had 7 local
sessions; one refused sign-in at :3003 left 0 (SQL `auth.sessions`). Root's Command session ended the same way
(the local shared cookie made the affiliate app see it). On hosted environments the cookie is not shared, but a booker
or vendor who signs in to the affiliate app by mistake is still signed out of their own app everywhere. Option:
`signOut({ scope: "local" })` for the refusal path (and the session-loss re-check). Command and vendor's gates were not
checked and may behave the same (cross-app). Not changed.
**Fix (2026-12-04):** new `signOutLocally()` in `services/auth.service.ts` (`signOut({ scope: "local" })`), called by the
three refusal paths: a refused sign-in (`useLoginPage.ts`), a refused stored session at restore and the re-check after a
refused read (`useAppShell.ts`). The restore path's `unavailable` outcome shares that call, so it is local too. "Sign out"
(`handleLogout`) and the password-reset paths stay global (F41). Guards: `visual-tests/auth-refusal.spec.ts` drives a
refused sign-in with Supabase faked by `page.route` and asserts one `/logout?scope=local`;
`lib/refusalSignOutScope.test.ts` pins the two shell paths and the global "Sign out".

### F30 — "How you earn" rendered "1%of"  (L2.1, 2026-11-27)  ✅ closed by you 2026-12-04 — fixed in code 2026-11-28, seen live in L4.1 (2026-11-29)
The JSX `You earn {rate} of Ezzy's fee …` spanned several lines; the compiled text lost the space after `{rate}`
(DOM `textContent` "You earn 1%of Ezzy's"). Fixed by building the sentence as one template string in
`HowYouEarnCard.tsx`; `shell.spec.ts` now asserts "You earn 1% of Ezzy's fee after tax". Live re-check ⬜.

### F31 — Local apps on different localhost ports share one Supabase session cookie  (L2.1, 2026-11-27)  📝 local only
All four web apps use the same Supabase URL, so the same cookie name, and a `localhost` cookie is shared across
ports. Opening the affiliate app in the browser signed in to Command made the affiliate gate refuse root and sign
him out (with F29, everywhere). The run used one browser profile per app. Hosted apps are on separate hosts: not
affected. Worth a line in `affiliate/AGENTS.md` / the sim-manual-test web notes.

### F32 — Manual-line reasons are not shown, although Command says they are  (L3.3, 2026-11-28)  🔄 fixed in code 2026-11-28 — **kept open by you 2026-12-04 until the tester sees it on staging (S7.6)**: REF one's C-10001 / C-10002 should show their reasons
Command's adjustment form labels the field "Reason (shown to the affiliate)"
(`command/components/affiliates/AdjustmentModal/AdjustmentModal.tsx`), but stage 1 left `note` out of the line query
(`commissions.service.ts`). Fixed: `note` is selected, typed (`CommissionLine.note`) and shown under the reference on
the Commission table for adjustment and manual lines (as the preview does); earned lines carry an empty note.
Spec asserts it. Live re-check ⬜.

### F33 — The bell shows no unread count until the panel is opened  (L2.7, 2026-11-28)  🔄 fixed in code 2026-12-04 (fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70 (new spec fails on the old code), left open for you to close; live check on staging in S7 — **decided 2026-12-04 (you): refresh on window focus** (keep D5's no-Realtime; re-fetch notifications when the tab regains focus). Code change + next affiliate deploy
By D5 (no Realtime) notifications load at sign-in and when the panel opens. A notification that arrives later (the
code change in L2.7) has no badge until the panel is opened or the page reloaded. Options: accept (D5 as decided);
also refetch on window focus; or Realtime (D5 b).
**Fix (2026-12-04):** `useSignedInShell.ts` re-fetches notifications on `window` `focus` and on `visibilitychange` to
visible, quietly (no loading state, so an open panel does not flash) and one fetch at a time. Still no Realtime. Spec:
`shell.spec.ts` "…when the window regains focus (F33)" (the gallery fake gained `deliverNotification`, exposed by
`useGallery.ts` as `window.galleryDeliverNotification`).

### F34 — The automation used three browser profiles  (L2.1, 2026-11-27)  📝 note
Because of F31: window 1 Command (root), window 2 affiliate (Nina), window 3 vendor sign-up. Stopped at the end.

### F35 — Cosmetic, from the live run  (2026-11-27/28)  🔄 fixed in code 2026-12-04 (fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70, left open for you to close; (a) wants a live look on a phone-width window — **decided 2026-12-04 (you): fix all four** — (a) phone tab bar, (b) say it once, (c) no count when empty, (d) badge a negative manual line "Adjustment" (as the preview). Code change + next affiliate deploy
(a) At 390px the tab bar scrolls sideways with a visible desktop scrollbar and "Withdraw" cut off.
(b) The balance card says "Withdrawals aren't open yet" twice (sub-line and sentence) when no minimum is set.
(c) An empty Commission list shows "0 of 0 lines" above "No commission yet".
(d) A negative manual line is badged "Available" in green (it is, by the database's bucket); the preview's "Adjustment" badge may read better.
**Fix (2026-12-04):** (a) `TabBar.module.css`: `scrollbar-width: none` + `::-webkit-scrollbar` hidden, and tab padding
`0 8px` under 640px; measured at 390px before 393 > 390 (3px over), after 390 = 390; spec "at phone width the tab bar
fits…". (b) `balanceSentence` no longer repeats it (the card's sub-line says it); the Withdraw page's info notice now
shows only while an open request replaces the balance card (`withdrawals_off` outranks `open_request` in M4's blocker
order, so the notice is then the only place it is said). The Overview's "Available" KPI tile still says it in its detail
line, as it says "Minimum ₱5.00" otherwise: a different card, left as is → F43. (c) no count while there are no lines at
all. (d) `lineBadge()` in `lib/affiliateDisplay.ts`: a **negative adjustment or manual** line still on the balance
(available / not yet available) is badged "Adjustment"; held, in withdrawal, withdrawn and cancelled keep their words.
Wider than the finding's "manual" because the preview's own example is a negative fee correction (`adjustment` kind) →
F43. Unit-tested; spec on C-10460.

### F36 — Stage 4 build notes  (stage 4, 2026-11-28)  📝
(a) `BalanceCard` gained an `action` slot (Overview passes "Go to Withdraw", Withdraw its button and reason) instead
of a second balance card. (b) `components/shared/ActionButton/` is the one primary/secondary button (preview `.pvb`),
used by Overview, Withdraw and Settings. (c) Settings lists codes from `affiliate_referral_codes` (who set each and
when it was first held), so `getMyCodeChanges()` and the `ReferralCodeChange` type became unused and were removed.
(d) `NotBuiltYet/` removed (`gio trash`): F25 done. (e) Writes (request, cancel, check, change) call
`onAccessProblem` on a 42501 (B2's second half).

### F37 — Staff view still says "You have reached the minimum."  (L4.9, 2026-11-29)  🔄 fixed in code 2026-12-04 (fix batch, stage A), verified by `npm test` 160/160, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run build` 0, Playwright 70/70, left open for you to close — **decided 2026-12-04 (you): hide the meter and that sentence for staff** (`withdraw_blocker = 'staff'`). Code change + next affiliate deploy
For a staff affiliate the balance card shows the meter and "You have reached the minimum." although there is nothing
to withdraw (payroll). Option: hide the meter and that sentence when `withdraw_blocker = 'staff'`.
**Fix (2026-12-04):** `showsMeter()` (no minimum, or staff → no meter) and `balanceSentence` (staff → no minimum
sentence; "more becomes available by …" still shows) in `lib/affiliateDisplay.ts`; `BalanceCard` takes `showMeter` and
skips an empty sentence. Overview and Withdraw both use it. Unit tests + specs on the `staff` fixture.

### F39 — Staging affiliate is behind Vercel Authentication  (S3, 2026-11-29)  ✅ closed by you 2026-12-04 — the user turned Deployment Protection off (2026-11-29); re-check: `200`, no redirect
`curl -sIL https://staging-affiliate.ezzy.ph/` → `302` to `vercel.com/sso-api?…` → Vercel's login page, while
staging-command, staging-vendor and staging-booker each answer `200` with `x-robots-tag: noindex, nofollow, noarchive`.
So the project has Vercel **Deployment Protection** on this domain (new projects default to it). Affiliates and the
set-password link would hit a Vercel login. Fix: Vercel → affiliate project → Settings → Deployment Protection, set
as the other three staging projects are; then the agent re-runs S3's check. The build itself is fine: commit
`ea6fccd` ("Version 0.2.0", pushed as `release/version-0.2.0`) = `4247f9f` + the version bump in `package.json` /
`package-lock.json` only (`git diff --stat`). Deployment id: ⬜ to record for P3.

### F40 — The staging sign-in page shows the placeholder domain  (S3, 2026-11-29)  ✅ closed by you 2026-12-04 — fixed 2026-11-30 by the user's redeploy of a staging deployment without the build cache — verified by the agent (below)
S3's check, agent-run: `curl -sI https://staging-affiliate.ezzy.ph/` → `200`, `x-robots-tag: noindex, nofollow, noarchive`,
`robots.txt` `Disallow: /`; CSP `connect-src 'self' https://fbxbwnfeimzhgxpshdpa.supabase.co wss://…` (staging only);
the 14 first-load chunks contain the staging ref twice, the production ref 0 times, no `service_role`, no
`PAYOUT_ENCRYPTION_KEY`; a headless Chromium loads the sign-in page ("Affiliate sign in", Sign In button,
v0.2.0 badge). **But** the line under "Affiliate sign in" reads `ang.demo.app.ni.josh`, `lib/constants.ts:7`'s dev
fallback, so `NEXT_PUBLIC_APP_DOMAIN` was not set (or was set after the build) for this deployment. Fix: set
`NEXT_PUBLIC_APP_DOMAIN=staging-affiliate.ezzy.ph` (Config) and redeploy with the build cache off. Also seen: the
name is `Staging Affiliate` (the user's value; the plan's S2 said `Ezzy Affiliate`), and one console error, Vercel's
toolbar script (`vercel.live/…/feedback.js`) blocked by the app's CSP: harmless, and it goes away if the Vercel
Toolbar is turned off for the project.
**Re-checks (agent):** after the user added the variable for staging and redeployed without the build cache
(2026-11-29), the domain still served the same `0s2-imrje8qhv.js` with the placeholder: watched 15 min, then again on
2026-11-30 14:07 UTC (cached page ~20.5 h old, so the domain has not switched to any newer build). Next: the user checks
the newest deployment is Ready and in "staging", and sends its own `…vercel.app` URL for a direct check.
2026-11-30 14:12 UTC, after the user reported S3 done: still the placeholder. A freshly rendered page (a 404, cache MISS)
loads 11 files, all among the home page's 14 and with the same content-hashed names, so the build answering the domain was
made from the same inputs as the first one. The host check itself stays ✅; F40 is display text only, so S5 may go ahead.
**Fixed, 2026-11-30 (agent):** after the user redeployed a staging deployment from Deployments with the build cache off,
the home page was 64 s old; no first-load file holds the placeholder and one (`14a78o9zl7m-..js`) holds
`staging-affiliate.ezzy.ph`; headless Chromium: status 200, the sign-in page shows `staging-affiliate.ezzy.ph`, no page
errors; still staging-only `connect-src`, noindex, no production ref, no `service_role`. Lesson: the env var was missing
from the custom "staging" environment, and only a redeploy of a deployment **in that environment** picks it up.

### F41 — All four apps sign out globally, even from the normal "Sign out" button  (2026-12-04)  ⏸ PARKED — **decided 2026-12-04 (you): a separate plan after this release** (cross-app; one sign-out policy for affiliate, Command, vendor and booker). Unblocks when this release is done and that plan is written
`affiliate/services/auth.service.ts:10`, `command/services/auth.service.ts:9`, `vendor/services/auth.service.ts:10` and
`booker/services/auth.service.ts:28` all call `auth.signOut()` with Supabase's default **global** scope, so signing out
of any one app ends the person's sessions in every app and on every device. Found while deciding F29 (which fixes only
the affiliate app's refusal path). A shared policy would be a cross-app change and its own plan. Not changed.

### F42 — Command does not warm `/` in its Playwright config  (fix batch stage A, 2026-12-04)  📝 note
The batch brief said to warm `/` "as Command's config does". `command/playwright.config.ts` has no warm-up: its
`webServer.url` is `/ui-gallery` (as here) and plan 2 F40 dealt with load by raising timeouts for a run. F20 was built
from the decision's text (warm `/` before the specs) with a Playwright `globalSetup`. Nothing to do unless you want the
same in Command.

### F43 — Two judgement calls in F35  (fix batch stage A, 2026-12-04)  🔄 **decided 2026-12-04 (you): keep both as built** — (1) negative manual **and** fee-correction lines badged "Adjustment"; (2) the Overview tile keeps its "Withdrawals aren't open yet" detail line. No code change; left for you to close
(1) **F35 d is wider than written:** negative `adjustment`-kind lines (fee corrections, e.g. the gallery's C-10460, −₱0.39)
are badged "Adjustment" too, not only negative `manual` lines, because that is the preview's own example; positive
lines keep their status. (2) **F35 b covers the balance card**, plus the Withdraw page's duplicate notice; the Overview's
"Available" KPI tile still reads "Withdrawals aren't open yet" in its detail line (one per card). Say if either should
be narrower or wider.

### F38 — L4 automation notes  (2026-11-29)  📝
Command's withdrawal page's back button reads "Withdrawals", not "All affiliates", and an early fill on a re-rendering
page was lost once (retried; not app failures). The reset flow signs out after saving the password (inherited design).

---

## Stage 4 log (2026-11-28)

| Item | Files (all under `affiliate/`) | Verified |
|---|---|---|
| B7 Withdraw | `components/withdraw/{WithdrawPage,OpenRequestCard,WithdrawalHistory,DestinationCard,HowWithdrawalsWork,MiniLines}/`; `lib/withdrawalDisplay.ts` (+ test); `BalanceCard` action slot; `shared/ActionButton/` | spec: below minimum (reason, waiting lines, receipt with written-off, transfer failed, masked destination), ready → request → cancel, processing (no Cancel), no payout details, withdrawals off, staff (payroll history), 44px |
| B8 Settings | `components/settings/{SettingsPage,CodeChangeForm,CodeList}/` (+ hooks); `lib/codeDisplay.ts` (+ test); `ReferralCodeCard` `onChangeCode` optional | spec: code + link + code list, every verdict worded, Save only on ok, own old code note, save → banner + locked card with the returned date, too soon with the database's date |
| B2 writes | `useWithdrawPage`, `useCodeChangeForm` | `isAccessLost` → `onAccessProblem` (unit for the mapping; live L4 for the path) |
| I2 | `app/ui-gallery/fakeAffiliateApi.ts` (stateful withdrawals and codes; fixtures ready, requested, processing, nodetails, staff, toosoon); `visual-tests/withdraw-settings.spec.ts` (9) | unit **121/121**, tsc, lint, build clean, Playwright **47/47** |

**Not run (needs the live local stack and your go):** L4.1–L4.12.

---

## Stage 3 log (2026-11-27)

| Item | Files (all under `affiliate/`) | Verified |
|---|---|---|
| B5 Vendors | `components/vendors/{VendorsPage,VendorTable,ReferralCodeCard}/` (+ `useVendorsPage`, `useReferralCodeCard`) | spec: table + status words + no contact columns, code + share link shape, Copy code (clipboard), Change code → Settings, empty |
| B6 Commission | `components/commission/{CommissionPage,DateRangeFilter,StatusChips,CommissionLegend}/` (+ `useCommissionPage`); `CommissionTable` full mode | spec: All 10/10 + estimates, every chip's count, focus kept on chip and preset, preset + All dates, inverted range refused, no-match sentence + Clear filters, legend (9), empty, error, 390px card reflow, 44px floor |
| F27 scope fix | `services/currentUser.service.ts` (new); `services/{commissions,withdrawals,referralCodes}.service.ts`; `lib/servicesScopeToCaller.test.ts` | unit; negative check on a throwaway copy |
| F28 filters | `lib/commissionFilters.ts` (+ test, rewritten) | unit (chips, ranges, boundaries, wording) |
| I2 | `app/ui-gallery/fakeAffiliateApi.ts` (`getMyCurrentCode()`); `visual-tests/vendors-commission.spec.ts` (13); `playwright.config.ts` placeholder `NEXT_PUBLIC_VENDOR_URL` | **Playwright 38/38** (whole suite); unit **110/110**; tsc, lint, build clean |

**Not run (needs a live local stack and your go):** L3.1–L3.6 (and stage 2's L2.1–L2.7).

---

## Stage 2 log (2026-11-27)

| Item | Files (all under `affiliate/`) | Verified |
|---|---|---|
| B3 shell | `components/layout/SignedInShell/{SignedInShell.tsx,useSignedInShell.ts,shellContext.ts,SignedInShell.module.css}`; `Sidebar/`, `TabBar/`, `AppHeader/` (+ `useAppHeader.ts`); `lib/navigation.ts`; `AppShell.tsx` / `useAppShell.ts` (renders the shell; `recheckAccess`); `SignedInPlaceholder/` removed (F26) | `shell.spec.ts`: navigation, Back, no duplicate entry, tab bar + gear below 860px, theme, 44px floor |
| B2 re-check | `useAppShell.ts` `recheckAccess` (refused → sign out to the "no access" view); `shellContext.ts` `onAccessProblem`; Overview calls it on a failed read | spec `error` fixture: re-check asked once per failed load (F24). Live sign-out on a removed portal: L2.2 ⬜ |
| B4 Overview | `components/overview/{OverviewPage,KpiCard,BalanceCard,HowYouEarnCard,YourVendorsCard}/`; `components/shared/{StatusBadge,StatusNotice,NotBuiltYet}/`; `components/commission/CommissionTable/` (compact here, full in stage 3) | spec: live figures, worked example from `terms`, commission off, withdrawals off, negative, empty, error |
| B9 notifications | `components/layout/NotificationPanel/{NotificationPanel,NotificationItem,useNotificationPanel}` + CSS | spec: unread count, mark all read, archive, Escape, empty |
| I3 share link | `lib/referralLink.ts` (+ test), `lib/constants.ts` `VENDOR_URL` | unit; used on screen in stage 3 (code card) |
| lib | `lib/affiliateDisplay.ts` (preview's labels + legend text, `withdrawalColumn`, `balanceSentence`, `rateLine`), `lib/money.ts` `differencePesos`, `lib/manilaDate.ts` `fmtRelativeTime`; tests | `npm test` **100/100** |
| I2 tests | `app/ui-gallery/{fakeAffiliateApi.ts,useGallery.ts,page.tsx}` (`?mode=shell&fixture=…`); `visual-tests/shell.spec.ts` (13); `smoke.spec.ts` placeholder test → shell | Playwright `shell.spec.ts` **13/13**; `tsc`, lint, build clean; no `style={{` in any `.tsx` |

**Not run (needs a live local stack and your go):** L2.1–L2.7.

---

## Stage 1 log (2026-11-27)

| Item | Files | Verified |
|---|---|---|
| M1 | `backbone/supabase/migrations/20261127000001_affiliate_my_terms.sql` (new); `backbone/supabase/tests/affiliate_data_layer_test.sql` (+1 static entry, 3 cases in section 0, 4 in a new section 9) | ✅ applied by you; T1 **111/111** (first run 109/111: two of the new cases compared a boolean printed as `t`/`f` with `true`/`false` — a harness slip, fixed with `::text`, F21); `db lint` clean |
| D3 / I1 | `backbone/supabase/config.toml:158-161` (3003 added); `affiliate/package.json` (`dev --port 3003`); `affiliate/playwright.config.ts` (F19); `affiliate/AGENTS.md`, `affiliate/README.md` (port) | machine ✅; the allowlist takes effect after a local Supabase restart (you) |
| B1 | `affiliate/lib/types.ts`; `affiliate/lib/{money,manilaDate,affiliateDisplay,affiliateErrors,commissionFilters}.ts` + tests; `affiliate/lib/servicesSelectNoCiphertext.test.ts`; `affiliate/services/{terms,vendors,commissions,withdrawals,referralCodes,notifications}.service.ts`; `affiliate/components/affiliateApi.ts` | `npm test` 82/82 (also with `TZ=America/New_York`); `tsc` 0; lint 0; build 0; Playwright 11/12 then 12/12 on re-run (F20). Services not yet exercised against a database (stage 2 onward) |
| B2 (gate half) | `affiliate/lib/affiliateGate.ts` (+ test), `affiliate/services/affiliate-access.service.ts`, comment lines in `useAppShell.ts`, `useLoginPage.ts`; `affiliate/AGENTS.md` (gate, data access) | unit ✅; live sign-in waits on stage 2 (L2.1, L2.2) |

---

## BLOCKERS

### M1 — `affiliate_my_terms()`: the rule the affiliate earns under  ✅ DONE on local (2026-11-27) — applied by you; T1 111/111 incl. 7 new cases, `db lint` clean (machine, local). Staging S1, production P2 pending (see MIGRATIONS)
Needed for F2's three items. Without it the app either hides the rate and the "commission off"
state, or copies the rule into TypeScript. → D2.

### B1 — Types, services, the API facade, error mapping and display helpers  ✅ DONE (2026-11-27) — unit 82/82, tsc, lint, build (machine). The services first run against a database in stage 2's L-checks
**Files (new):** `affiliate/lib/types.ts`; `affiliate/services/{commissions,vendors,withdrawals,referralCodes,notifications,terms}.service.ts`;
`affiliate/components/affiliateApi.ts` (the facade, F17); `affiliate/lib/{affiliateErrors,affiliateDisplay,money,manilaDate,commissionFilters}.ts`
+ a `.test.ts` beside each.
- **Interfaces** (hand-written, repo rule): `CommissionLine` (`affiliate_commissions` columns the
  affiliate sees, plus `vendorName` from F3 and `withdrawalReference` via the one FK embed
  `affiliate_withdrawals(reference)`), `UpcomingLine` (M4 `:965-972`), `Balance` (M4 `:826-834`),
  `MyVendor` (M4 `:909-917`), `Withdrawal` (M4 `:34-76`, affiliate-facing columns only),
  `PayoutDestination` (`method_type`, `display {label, masked}`, `status`), `ReferralCode`,
  `ReferralCodeChange` (M2), `CodeCheck` (M2 `:319`), `MyTerms` (M1 of this plan), `AppNotification`
  and an `AffiliateNotificationType` union of the two affiliate-portal families (withdrawal ×3,
  code changed).
- **Services** follow `conventions.md:48-78`: async, return data or a safe fallback, never throw;
  **writes** return `{ ok: true, data } | { ok: false, error: AffiliateDbError }` so the hook can map
  the refusal (Command's shape). Explicit column lists everywhere; **no `select("*")` on
  `affiliate_payout_methods`** (F4). Every `affiliate_withdrawals` read is the caller's own rows and
  embeds no `profiles` (five FKs, plan 2 F7 — avoided entirely).
- **Rules the services must not restate:** balances only from `affiliate_balance()`; the Withdraw
  button only from `withdraw_blocker`; code validity only from `check_my_referral_code()`; amounts
  only as stored. The one client-side reading of a rule is a line's "available on" date, which is
  the stored `available_at`, not "+7 days".
- **`affiliateErrors.ts`:** hint → constraint name → `42501` (→ B2's session-loss path) → verbatim
  database message → generic; never matches message text (F7).
- **`money.ts`:** pesos formatted `en-PH`, two decimals; **any sum the app shows (since F28, only the
  Overview's upcoming estimate) is done in integer centavos**, never by adding floats.
- **`manilaDate.ts`:** `line_date` / `booked_date` are date-only strings, formatted **without**
  `new Date("YYYY-MM-DD")` (which reads as UTC midnight and shows the day before west of UTC —
  plan 2 F47's likely cause); timestamps shown in `Asia/Manila`; "This month / Last month / Last 3
  months" are Manila calendar months (preview F8).
**Verify:** `npm test` (new unit tests), `tsc`, lint; the `details_enc` grep test (I2).
**TAOCP:** `references/arithmetic.md` — money is exact integer centavos with the rounding rule
stated in the code, because float sums depend on the order of additions [Vol 2 §4.2.2, pp. 229–230]
and money needs its own rounding rule [Vol 2 §4.2.2, p. 236]. `toCentavos` rounds once per amount;
safe because every input is already a two-decimal database value, so its float error is far below
half a centavo. Tests: empty, one amount, `0.1 + 0.2`, a negative, and the same list summed in
reverse order giving an identical total (added 2026-11-27).

### B2 — Gate and session loss  ✅ DONE (2026-11-28) — three-part gate (unit); `recheckAccess` through the shell (spec, F24); live L2.2 ✅ (booker refused; suspended mid-session → signed out). Writes call it in stage 4. See F29
**Files:** `affiliate/lib/affiliateGate.ts`, `services/affiliate-access.service.ts`,
`components/layout/AppShell/useAppShell.ts` (+ their tests).
Per D4 (a): the gate also requires the caller's own `affiliates` row (readable only with the
portal and an active profile, plan 1 M1 policy), so the app and `affiliate_assert_affiliate_caller`
agree; and any `42501` from an affiliate function re-runs the gate — refused → sign out to the
existing "This account doesn't have access…" view; still allowed → show the error. The setup-era
"no portal row exists yet" comments (`affiliateGate.ts:9-11`, `affiliate-access.service.ts:22-23`,
`useAppShell.ts:18`) are removed as obsolete.
**Verify:** unit tests for the three-part rule; L2.2; S7.13.

### B3 — The signed-in shell  ✅ DONE (2026-11-28) — machine (`shell.spec.ts`, tsc/lint/build) + live L2.1, L2.3 ✅; history per F22, no sidebar hook per F23
**Files:** `components/layout/AppShell/*` (modified), new `Sidebar/`, `TabBar/`, `AppHeader/`
copied in shape from Command (preview "Design fit"), `lib/navigation.ts`, `hooks/useTheme.ts`
(already copied, unused, setup F17).
Pages: Overview · Vendors · Commission · Withdraw in the sidebar; Settings in the sidebar's
"Account" group on desktop and a gear in the top bar below 860px (preview F10, `screens.js:128-158`).
The header carries the rate pill (from M1), the bell (B9) and the theme toggle. The page is held
in the shell's state and mirrored to `?page=` (the shell owns the query string,
`conventions.md:698-720`); the recovery-link handling and the service-worker registration stay as
they are. `SignedInPlaceholder/` is deleted (made obsolete by this item).
**Verify:** behavioural spec (navigation, gear below 860px, theme persists); L2.1, L2.3.

### B4 — Overview  ✅ DONE (2026-11-28) — machine (every state in `shell.spec.ts`) + live L2.4–L2.6 ✅; F30 fixed
Four KPIs — **Available to withdraw** (`available`), **Earned · not yet available**
(`not_yet_available`), **Upcoming ≈ estimate** (sum of `share_estimate`, labelled as an estimate,
preview F6), **Held** (`held`) — the balance card (native `<progress>` against `minimum`, clamped at
empty when negative, "Go to Withdraw"), and "How you earn" with the worked example **from M1's
example columns** (no arithmetic in the app). States: see "States" below.
**Verify:** behavioural spec with fixtures for each state; L2.4–L2.6.

### B5 — Vendors  ✅ DONE (2026-11-28) — machine + live L3.1–L3.2 ✅ (referral sign-up appears as Waiting for activation)
`affiliate_my_vendors()`: name, status (worded: Active, Waiting for activation, Suspended…), signed
up, activated, earned to date (Q12, Q25). Table on desktop, cards on phones. No contact details
exist in the result, so none can leak. The code card: current code, share link (I3), Copy code /
Copy link (wired, with a "Copied" announcement), "Change code" → Settings.
**Verify:** spec; L3.1–L3.2.

### B6 — Commission  ✅ DONE (2026-11-28) — built to the preview's filters (F28); machine + live L3.3–L3.6 ✅ (incl. a New York browser); F32 fixed
Lines for the chosen range (default: Last 3 months, per preview), newest first, capped at 500 with a
"showing the latest 500" note (Assumption 1). Columns per preview: booking date, vendor + line
reference, booking, Ezzy's fee, after tax, your share, Withdrawal (the `available_at` date, or the
withdrawal reference it went into), status. Status words for all eight shown states + legend;
"Upcoming" rows from `affiliate_my_upcoming()` shown above, visibly marked as estimates. Date
filter (vendor's, at 44 px per preview F7) and status chips work **without dropping keyboard
focus** (preview Limits: the preview drops it; the build must not). Empty state names the active
filters and offers "Clear filters".
**Verify:** `commissionFilters.test.ts`; spec (chips, presets, focus stays on the pressed control,
empty state); L3.3–L3.6.
**TAOCP:** `references/searching.md` — a plain sequential scan for each filter change and one pass
for the chip counts: an unsorted list of at most 500 lines (Assumption 1), searched a few times per
interaction [Vol 3 §6.1, pp. 396–397]; no index or sorted search is warranted at that size. Ordering
is Postgres's (`order by line_date desc, reference desc`), not a client sort. The vendor-name join
uses the built-in `Map` keyed by vendor id (`references/language-defaults.md`: built-in hash maps;
keys are database UUIDs, not adversarial), replacing a per-line `find` over the vendor list. Tests:
empty list, one line, a line dated exactly `from` and exactly `to` (inclusive), no matches.


### B7 — Withdraw  ✅ DONE (2026-11-29) — machine (`withdraw-settings.spec.ts`) + live L4.2–L4.9 ✅ (request, cancel, processing, completed receipt, rejected reason, staff; no ciphertext in responses)
Driven by `affiliate_balance()` and the caller's withdrawals:
- **Open request:** the three steps (Requested → Processing → Completed), the lines it covers,
  "processed within 5 business days" (Q50c), **Cancel request** only while `requested`.
- **No open request:** the meter, the blocker sentence beside a disabled button
  (`affiliateDisplay.ts` maps each `withdraw_blocker`), or **Withdraw ₱X** with the masked
  destination and "the whole available balance is withdrawn" (Q43). Pressing it disables the
  button until the call returns (no double request; the database refuses a second anyway,
  `affiliate_open_request`), then re-reads balance and withdrawals.
- **History:** every past withdrawal; completed ones show the receipt (reference, amount, masked
  destination, transfer reference, date, its lines with written-off marked); rejected ones show the
  reason verbatim and say the money is back in the balance; transfer-failed says no money was sent;
  payroll ones say "paid through payroll".
- Refusals mapped by B1 (F7); `affiliate_cancel_too_late` → "Ezzy has started processing this
  withdrawal, so it can no longer be cancelled", then re-read.
**Verify:** spec for each state and both actions against the fake; L4.3–L4.9; S7.7–S7.10.

### B8 — Settings: the referral code  ✅ DONE (2026-11-29) — machine + live L4.10–L4.12 ✅ (every verdict, save, database next-change date, too soon)
Current code and share link; "Change your code" with a **debounced live check** through
`check_my_referral_code()` (normalised preview shown, verdict sentence, Save enabled only on `ok`);
Save through `change_my_referral_code()`; afterwards "Saved — next change from <date>" from the
returned `next_change_at`; the reassurance that old links keep working; the history from
`affiliate_referral_code_changes` with "Current" / "Still works" (codes from
`affiliate_referral_codes`). The next-change date before typing → D6.
**Verify:** spec (each verdict, save, refusal mapping); L4.10–L4.12; S7.11.

### B9 — Notifications panel  ✅ DONE (2026-11-28) — machine + live L2.7 ✅; D5 (a): no Realtime (see F33)
Command's panel and service copied, `PORTAL = "affiliate"`: list, unread count on the bell, mark
read / all read, archive, delete. Item icons for the four affiliate types (an exhaustive
`Record<AffiliateNotificationType, …>`, so a new type fails type-check — Command's F9 trick).
**Verify:** spec; L2.7; S7.14.

## IMPORTANT

### I1 — The local port  ✅ DONE (2026-11-27) — `dev` on 3003, allowlist line added, docs updated; verified by build + Playwright starting on 3400 (12/12 on re-run, F20). The allowlist entry loads at your next local Supabase restart
Per D3: the `dev` script pins the port, `affiliate/AGENTS.md` and README say so, and (option a) the
local Auth allowlist gains it. `command/.env.local`'s `PORTAL_URL_AFFILIATE` is the user's file; the
plan names the value, the user sets it.

### I2 — Tests  ✅ DONE (2026-11-28, machine) — unit 121/121 (scope + no-ciphertext guards), Playwright 47/47 over all screens and states
- `node --test` for every `lib/*.ts` added (B1), plus a test that reads `services/*.ts` and fails
  if `details_enc` appears (F4).
- Playwright **behavioural** specs on :3400 through `/ui-gallery` modes that provide a fake
  `affiliateApi` (F17), so the real hooks run without a Supabase session. **No screenshot baselines**
  (D9). Never read a run through `tail` (memory).
- M1's cases appended to plan 1's T1 (`backbone/supabase/tests/affiliate_data_layer_test.sql`):
  refused for a non-affiliate; NULL tax → NULL example values; set tax inside T1's rolled-back
  transaction → the worked example equals ₱176.00 / ₱154.88 / ₱1.55 at 11 % / 12 % / 1 %. T1's
  "tax starts unset" assertion (`:230`) is unaffected (the set happens later, in its transaction).

### I3 — `NEXT_PUBLIC_VENDOR_URL` for the share link  ✅ DONE (2026-11-27, machine) — `lib/referralLink.ts` + test; shown on the Vendors code card (spec). Set per environment at S2 / P3
Read in `lib/constants.ts` with no fallback to another environment's host; the share link is
`<vendor origin>/?ref=CODE`, matching Command's. Missing → the link is hidden and "Copy code" stays.
Set per environment in the release (S2, P3). Not a secret.

### I4 — Docs  🔄 IN PROGRESS (2026-11-29: migrations and status synced — `architecture/schema.md` (rows for `20261123000001` and `20261127000001`, the ledger section's function reads and the owner-filter note, `platform_fee_settings` RLS note), `architecture/auth-and-roles.md` (portal 4 row, the three-part gate, `affiliate_my_terms`), `architecture/overview.md` (status); `affiliate/AGENTS.md` partly during stages 1–3. Still at close: `portals.md` inventory, hosts tables once live, `production-env-checklist.md`, `supabase-production-setup.md`, `affiliate/README.md`, the preview README's approval line)
See "Docs to update" below.

### I5 — Staging test accounts  ⬜ TODO (→ D7)
Prepared by the user before S7, per D7.

---

## States every screen must handle

| State | How the app knows | What the affiliate sees |
|---|---|---|
| Loading | hook status | skeletons in place of KPIs/rows; no layout jump |
| Error (read failed) | service fallback + hook flag | "We couldn't load … Try again" with a retry; other cards still render |
| **Commission off** (tax unset) | M1 `tax_percent` NULL | Overview + Commission banner: "Commission hasn't started yet. Ezzy will switch it on; nothing is earned before then." Upcoming hidden (it would be empty, F2). Rate pill shows the rate only |
| **Withdrawals off** (no minimum) | `withdraw_blocker = 'withdrawals_off'` | Withdraw: "Withdrawals aren't open yet." Button hidden, not disabled |
| No payout details | `'no_payout_details'` | drawn in the preview: warning + "contact Ezzy support to set where your money goes" (Q32) |
| Staff | `'staff'` | balance shown, no Withdraw button: "Staff commission is paid through payroll." (Q48) |
| Below minimum | `'below_minimum'` | meter, "₱X more to reach the ₱Y minimum" |
| Open request | `'open_request'` + the row | B7's request view |
| Negative available | `available < 0` | meter empty; "Your balance is −₱X. New commission covers this first." (preview F15; wording → D11) |
| No vendors yet | `affiliate_my_vendors()` empty | the code card + "Share your link to refer a vendor" |
| No lines in range | filtered empty | names the filters, "Clear filters" |
| Session lost | `42501` | B2 |

---

## MIGRATIONS (approval gate — drafted, not written)

### M1 — `affiliate_my_terms()`  ✅ DONE on local (2026-11-27) and staging (2026-11-29, S1) — approved (D2 = a), written as `20261127000001_affiliate_my_terms.sql`, applied by you, verified by T1 + `db lint` (local) and read-only checks (staging); production P2 ⬜
File (written at stage 1, after approval): `backbone/supabase/migrations/2026MMDD000001_affiliate_my_terms.sql`,
a version after `20261123000001` (the newest on every environment, F9; re-check at stage 1).

```sql
-- The terms the caller earns under, for the affiliate app (plan 3 M1). Read-only.
-- The worked example uses the database's own maths, so the app holds no copy of the rule.
create function public.affiliate_my_terms()
returns table (
  rate_percent         numeric,      -- the effective rate: the override, else the default (Q7)
  rate_is_override     boolean,
  tax_percent          numeric,      -- NULL = commission not switched on yet (Q41)
  commission_live_from timestamptz,
  example_amount       numeric,      -- a ₱1,600.00 booking, as in the preview
  example_fee          numeric,
  example_after_tax    numeric,      -- NULL while tax_percent is NULL
  example_share        numeric       -- NULL while tax_percent is NULL
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  perform public.affiliate_assert_affiliate_caller();

  return query
  select coalesce(a.commission_rate_percent, s.affiliate_default_rate_percent),
         a.commission_rate_percent is not null,
         s.affiliate_tax_percent,
         s.affiliate_commission_live_from,
         1600.00::numeric,
         public.platform_fee_amount(1600.00, s.fee_percent),
         case when s.affiliate_tax_percent is not null then
           public.affiliate_after_tax_amount(public.platform_fee_amount(1600.00, s.fee_percent),
                                             s.affiliate_tax_percent) end,
         case when s.affiliate_tax_percent is not null then
           public.affiliate_share_amount(
             public.affiliate_after_tax_amount(public.platform_fee_amount(1600.00, s.fee_percent),
                                               s.affiliate_tax_percent),
             coalesce(a.commission_rate_percent, s.affiliate_default_rate_percent)) end
  from   public.affiliates a
  cross  join public.platform_fee_settings s
  where  a.user_id = auth.uid()
    and  s.id = 1;
end;
$$;

comment on function public.affiliate_my_terms() is
  'Affiliate only. The caller''s effective commission rate, the tax rate (NULL = commission off) and a worked example computed with the database''s own maths. No other affiliate''s data; no settings beyond these.';

revoke execute on function public.affiliate_my_terms() from public, anon;
grant  execute on function public.affiliate_my_terms() to authenticated;
```

**Why the app cannot do without it:** F2 — the affiliate has no read path to the tax rate or the
default rate, and an empty upcoming list cannot tell "commission off" from "no bookings".
**What it discloses:** the caller's own rate, the tax rate, go-live, and (through the example) the
platform fee %. Every earned line already shows the fee, the after-tax amount and the rate
(`affiliate_commissions` snapshots, Q12 columns), so nothing new about Ezzy's numbers; nothing about
any other affiliate. `affiliate_withdrawal` minimum is **not** repeated (it is in `affiliate_balance`).
**Blast radius.**
- *Data:* none — no table, column, policy or grant changes on existing objects.
- *Lock / performance:* `CREATE FUNCTION` only; no table lock. One-row join per call.
- *Downstream:* the app's B1 `terms.service.ts`; plan 1 T1 gains cases (I2). Command untouched.
  `platform_fee_amount`, `affiliate_after_tax_amount`, `affiliate_share_amount` exist with these
  signatures (`20260911000001:40-46`; M4 `:289-311`). This project's default privileges grant
  EXECUTE on new functions to `anon` directly (plan 1 F18 step 5), so the `revoke … from public,
  anon` line is required, not decorative.
- *Reversibility:* `drop function public.affiliate_my_terms();` — nothing depends on it but the app.
**Release order:** M1 before the app on every environment (safe-pause table).

---

## DECISIONS
<!-- No item in this plan may execute while any OPEN: line below remains — plan-authoring §7. -->

- **D1 — Is the preview's 2026-11-13 revision approved? (F1)** → **(a) treat the revision as approved** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** yes — the
  discovery log records approval on 2026-11-14; the README's line is stale and is corrected in I4.
  (b) Review it now, before stage 2; stage 1 (data layer) can still run.
- **D2 — M1, or no migration? (F2)** → **(a) M1 approved as drafted** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** approve M1 as drafted. (b) M1
  without the worked-example columns (the app then shows the rule in words only: "your rate · X % of
  Ezzy's fee after tax", no peso example). (c) No migration: drop the "commission off" state, the
  rate pill for default-rate affiliates and the worked example; "How you earn" becomes generic text.
- **D3 — The affiliate app's local port. (F11)** → **(a) port 3003 + the local allowlist line** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** **3003**, pinned in the
  `dev` script, plus `http://localhost:3003` in `backbone/supabase/config.toml:160` (a one-line
  backbone config change, local only, needs a local Supabase restart by the user); booker and the
  affiliate app can then run together. (b) **3002**, shared with booker (no backbone change; stop
  booker for invite checks, as plan 2 did). (c) Leave the default 3000 (collides with Command's
  `PORTAL_URL_COMMAND`, F11) — not recommended.
- **D4 — A user whose affiliate access goes away. (F5)** → **(a) gate requires the affiliates row; 42501 re-runs the gate** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** the gate also
  requires the own `affiliates` row, and any `42501` re-runs the gate and signs a refused user out
  to the existing "no access" view (B2). (b) Gate unchanged; show "Your account can't do this
  right now" on `42501` and keep the session.
- **D5 — Notifications: a panel at all, and Realtime? (F8)** → **(a) bell + panel, no Realtime** (resolved 2026-11-27, the user: "Accept all recommendations"). The preview does not draw one.
  (a) **Recommended:** Command's bell + panel, **no Realtime**: fetched at sign-in, when the panel
  opens, and after the affiliate's own withdraw / cancel / code change. Affiliate notifications are
  rare (four types). (b) The same panel with Realtime, as Command. (c) No panel in v1; emails only.
- **D6 — Showing the next code-change date before the affiliate types. (F6)** → **(a) the date only from check / save results** (resolved 2026-11-27, the user: "Accept all recommendations"). (a)
  **Recommended:** don't; the date appears as soon as a typed code is checked (`too_soon` carries it)
  and after a save. No rule copy, no migration. (b) Compute it in the app from the history (writes the
  30-day rule into TypeScript). (c) Add it to M1 (database-computed) — widens the migration.
- **D7 — Staging accounts for the S7 run. (F9, F10)** → **(a) a new affiliate at your address + TSTREF2 re-addressed** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** both — **a new
  affiliate at an address you control** (made with Add User or Import in staging Command; Import's
  "Send invitation" shows whether the email went, F46) for the invite click-through, the code change,
  staff flag and the session-loss check; and **TSTREF2 re-addressed** to an address you control (in
  the staging Supabase dashboard, by you) and given the `affiliate` portal in Command Edit User, for
  the real-data screens, the withdrawal raise / cancel and S4.12's earned line. (b) Only the new
  account; TSTREF2's history is checked by SQL only, and the new account gets a Command manual line
  and payout details so it can raise a withdrawal. (c) Only TSTREF2, re-addressed; the invite
  click-through then uses a "Send invitation" to it.
- **D8 — The Vercel project and hosts. (Assumptions 2, 3)** → **(a) a new project set up like the other three; staging-affiliate / affiliate.ezzy.ph** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** a new project
  `affiliate` set up the same way as the other three (you confirm how: one project with a staging
  domain + Promote, as `release-process` memory describes), root directory `affiliate/`, hosts
  `staging-affiliate.ezzy.ph` and `affiliate.ezzy.ph`. (b) Other host names — say which.
- **D9 — Screenshot baselines.** → **(a) no screenshot baselines** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** none in this plan; behavioural specs
  only, as Command (`affiliate/AGENTS.md` rules defer them until the look is settled). (b) Add vendor-style
  baselines for each screen in both themes (more tracked files, regenerated deliberately).
- **D10 — Plan 2's F46 and F38.** → **(a) F46 and F38 stay with plan 2** (resolved 2026-11-27, the user: "Accept all recommendations"). (a) **Recommended:** neither changes in this plan. F46
  (Add User hides the email outcome) is avoided at S7.2 by checking `recovery_sent_at` and by using
  Import's "Send invitation"; the fix stays plan 2's, for you to decide. F38 (vendor-worded payout
  messages) is shown only to Command admins, never in the affiliate app. (b) Fix F46 in Command
  inside this plan (cross-app code change, a Command redeploy anyway at S5).
- **D11 — Wording the undrawn states.** → **(a) the drafted wording** (resolved 2026-11-27, the user: "Accept all recommendations"). The "States" table above proposes the sentences
  (commission off, withdrawals off, staff, negative balance, rejected, transfer failed).
  (a) **Recommended:** accept them as drafted; reviewed live at L2 / L4 and changed in place if you
  dislike one. (b) Draw them in the preview first (a design-preview round before stage 2).

## DEFERRED / COSMETIC
- **Paging the Commission list** — not needed at tens of lines (Assumption 1); the 500 cap says so.
- **A "copy receipt" / PDF receipt** — the receipt is on screen and in the email (plan 1 E1).
- **Self-entry of payout details** (Q17) — a later version; needs a server route and the key.

---

## Components (render / hook / style split, per `.claude/skills/component-separation/SKILL.md`)

Every component with state, effects or handlers gets `useX.ts`; `.tsx` renders only; styling in
`X.module.css` (tokens are Command's `--rs-*`, already in `app/globals.css`). Pure display = no
hook, still a `.module.css` when styled.

| Component (under `affiliate/components/`) | Render `.tsx` | Hook `useX.ts` | Style `.module.css` |
|---|---|---|---|
| `layout/AppShell` (modified) | shell, page switch | `useAppShell` — auth, gate, page + `?page=` mirror, theme, notification fetch | ✅ (exists) |
| `layout/Sidebar` (new, from Command) | nav, Account group, user footer | `useSidebar` — open/close | ✅ |
| `layout/TabBar` (new) | tab bar < 860 px | — pure display (props) | ✅ |
| `layout/AppHeader` (new) | title, rate pill, gear, bell, theme | `useAppHeader` — panel open state | ✅ |
| `layout/NotificationPanel` (new, from Command) | list, actions | `useNotificationPanel` | ✅ |
| `layout/NotificationPanel/NotificationItem` | one row | — pure display (handlers via props) | ✅ |
| `overview/OverviewPage` | page | `useOverviewPage` — balance, terms, upcoming | ✅ |
| `overview/KpiCard` | one KPI | — pure | ✅ |
| `overview/BalanceCard` | meter, blocker line, link | — pure | ✅ |
| `overview/HowYouEarnCard` | rule + example | — pure | ✅ |
| `shared/StatusNotice` | banner (off / error) | — pure | ✅ |
| `shared/StatusBadge` | line / withdrawal status word | — pure | ✅ |
| `vendors/VendorsPage` | page | `useVendorsPage` | ✅ |
| `vendors/VendorTable` | table / phone cards | — pure | ✅ |
| `vendors/ReferralCodeCard` | code, link, copy buttons | `useReferralCodeCard` — clipboard, "Copied" | ✅ |
| `commission/CommissionPage` | page | `useCommissionPage` — range, chips, lines, upcoming, total | ✅ |
| `commission/DateRangeFilter` (from vendor) | presets + custom range | `useDateRangeFilter` — if the copy holds any state (vendor's keeps it in the `.tsx`; the copy moves it out) | ✅ |
| `commission/StatusChips` | chips | — pure (pressed state via props) | ✅ |
| `commission/CommissionTable` | rows / phone cards | — pure | ✅ |
| `withdraw/WithdrawPage` | page | `useWithdrawPage` — balance, withdrawals, request, cancel | ✅ |
| `withdraw/WithdrawalSteps` | three steps | — pure | ✅ |
| `withdraw/WithdrawalReceipt` | receipt | — pure | ✅ |
| `withdraw/WithdrawalHistory` | past withdrawals | — pure | ✅ |
| `settings/SettingsPage` | page | `useSettingsPage` — codes, history | ✅ |
| `settings/CodeChangeForm` | input, verdict, Save | `useCodeChangeForm` — debounce, check, save | ✅ |
| `settings/CodeHistoryList` | history | — pure | ✅ |
| `layout/SignedInPlaceholder` | ✖ deleted (obsolete) | — | — |

No inline `style={{}}` except the meter (native `<progress value max>`, no style needed). Every
tappable control ≥ 44 px (ux-design §5; preview F7).

---

## Review — where a weak build could still pass this plan (flow step 3)

1. **Balances added up in the app** instead of read from `affiliate_balance()` → B1 forbids it; the
   Overview's upcoming estimate is the one sum, in centavos, labelled "≈ estimate" (F28).
2. **Withdraw enabled by local logic** (amount ≥ minimum) → only `withdraw_blocker` decides (B7).
3. **`select("*")` on payout methods** → F4 grep test (I2).
4. **Date-only parsed as UTC** → `manilaDate.ts` rule and tests with a non-Manila `TZ` (B1).
5. **Vendor names via an embed** that silently returns NULL (F3) → service joins `affiliate_my_vendors()`;
   a spec asserts a named vendor on a line.
6. **A double click raising two requests** → button disabled while pending; database refuses anyway.
7. **Filters dropping focus** (preview limitation) → spec asserts focus.
8. **Swallowed `42501`** → B2 path, unit-tested in `affiliateErrors.test.ts`.
9. **Rate or tax typed into copy** ("1 %") → only M1 values render; a grep for `1%`/`12%` literals
   in `components/` is part of the stage 2 review.

## Check against best practice (flow step 4)

- **RLS / data:** no new policy or grant on any table; M1 is definer + `affiliate_assert_affiliate_caller()`
  + `set search_path` + revoke `public, anon` (supabase-exp checklist). No service-role key, no server
  route, no `lib/supabase/admin.ts` (`affiliate/AGENTS.md`).
- **Secrets:** the app's env is public config only (S2). The only secret-adjacent rule is F4.
- **TypeScript:** hand-written interfaces; raw rows mapped through private `DbRow` + `toX()`
  (`conventions.md:72-75`).
- **React / Next:** client components only where the shell already is (`app/page.tsx` is a client
  page around `AppShell`, as Command); no new server components are useful without server data.
  Hooks obey `react-hooks/set-state-in-effect` (eslint-config-next 16, `affiliate/AGENTS.md`).
- **Components:** split stated per component above.
- **UX (ux-design):** every screen has loading / empty / error / populated (States table); both
  themes; words carry meaning, colour decorates; ≥ 44 px.
- **Release (§12):** staging before production; production is the last stage; no earlier stage
  touches production; M1 before the app in each environment; the staging gate stops the run.
- **Critical issues found:** none blocking. Open items are decisions, not defects.

---

## Execution order

0. **Approval gate** ✅ 2026-11-27 — D1–D11 resolved as recommended; M1 approved (D2 = a).
1. **Stage 1 — Data layer (local).** ✅ 2026-11-27. 🤖 write M1 → 👤 apply locally → 🤖 T1 + `db lint`; B1; B2 (D4); I1
   (D3; 👤 restarts local Supabase if (a)). **Verify:** T1 exits 0, `db lint` clean, affiliate
   `npm test`, `tsc`, lint, build. No UI yet.
2. **Stage 2 — Shell, Overview, notifications (local).** ✅ 2026-11-28 (machine + live L2). B3, B4, B9, I3, I2 (specs for these).
   **Verify:** machine checks + L2.
3. **Stage 3 — Vendors and Commission (local).** ✅ 2026-11-28 (machine + live L3). B5, B6. **Verify:** machine + L3.
4. **Stage 4 — Withdraw and Settings, the full local loop (local).** ✅ 2026-11-29 (machine + live L4). B7, B8; the invite click-through
   from local Command. **Verify:** machine + L4.
5. **C1 — Commit hand-off (👤), before staging:** ✅ 2026-11-29 — done per stage (hashes in the Big table). drafts per repo (`affiliate`, `backbone`, root) via
   `.claude/skills/commit-drafting/SKILL.md`; the user commits through `/auto-git`.
6. **Stage 5 — Staging release** (S1–S7, below). **Stops at the staging gate.**
7. **Stage 6 — Production release, always last** — ⏸ until plans 1–3 are green on staging and the
   user says go; runs **after** plan 1's P-table and plan 2's P1, P2, P4 (P-table below).

Couplings: B1 needs M1 applied wherever the app runs; B3's rate pill and B4 need M1; B7's local loop
needs Command (manual line, minimum, payout details, Start / Complete / Reject); S5 (Command env) needs
S3's host confirmed on staging (plan 2's safe-pause ⛔ row). Stages 2 and 3 can swap; 4 needs 2.

---

## Release (§12)

**Order within each environment, and why:** M1 first (additive, inert), then the new affiliate app
(it calls M1), then the Auth allowlist entry, then — **only after the app is confirmed on that
environment's Supabase project** — Command's `PORTAL_URL_AFFILIATE` and a Command redeploy (F15).
Inviting before the app is confirmed mints set-password tokens that validate nowhere (plan 2 safe-pause).

**Safe-pause table**

| State | Safe? | Why / recovery |
|---|---|---|
| M1 applied, no affiliate app | ✅ | A read-only function nothing calls. |
| Affiliate app deployed, M1 **not** applied | ⛔ | Overview and the rate pill fail (`PGRST202`). Recover: apply M1 (or roll the app back). Hence M1 first. |
| App deployed, allowlist entry **missing**, `PORTAL_URL_AFFILIATE` blank | ⚠️ | Password sign-in works; the app's own "Forgot password" links fall back to the Site URL (another app) silently (`supabase-production-setup.md:184-189`). Recover: add the exact bare origin. |
| `PORTAL_URL_AFFILIATE` set, allowlist missing | ⛔ | Invites land on the Site URL, not the affiliate app. Recover: add the entry; re-send. |
| `PORTAL_URL_AFFILIATE` set before the app is confirmed on the same project | ⛔ | Plan 2's row: tokens validate nowhere. Recover: blank it, redeploy Command, set it after the check. |
| Command env set but **not redeployed** | ⚠️ | The running Command still reports "not configured". Recover: redeploy (F15). |
| Production app live, plan 1 not on production | ⚠️ harmless | No `affiliate` portal row → the gate refuses everyone. Plan 1's P-table runs first anyway. |

### Staging (production untouched throughout)

| # | Who | Step | Check |
|---|---|---|---|
| S1 ✅ 2026-11-29 | 👤 | `cd backbone && npx supabase migration list --remote` → `npx supabase db push --remote --dry-run` → `npx supabase db push --remote` | ⛔ only this plan's M1 pending; target line names `fbxbwnfeimzhgxpshdpa`; 🤖 read-only: `select proname from pg_proc where proname = 'affiliate_my_terms'` |
| S2 ✅ 2026-11-30 (six vars as Config, attached to "staging"; `NEXT_PUBLIC_APP_DOMAIN` added late, F40) | 👤 | New Vercel project per D8, root `affiliate/`. Staging env: `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` (staging's **publishable** key), `NEXT_PUBLIC_APP_NAME=Ezzy Affiliate`, `NEXT_PUBLIC_APP_DOMAIN=staging-affiliate.ezzy.ph` (setup F26: `.env.local` holds vendor's), `NEXT_PUBLIC_APP_URL=https://staging-affiliate.ezzy.ph`, `NEXT_PUBLIC_VENDOR_URL=https://staging-vendor.ezzy.ph`. **Not set:** `ALLOW_INDEXING`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYOUT_ENCRYPTION_KEY` (the app must never hold the last two) | ⛔ no server secret in the project |
| S3 ✅ 2026-11-30 (host check ✅; F40 fixed by a staging redeploy; deployment id still to record for P3) | 👤 | Deploy `affiliate` to staging; DNS for `staging-affiliate.ezzy.ph`; note the deployment id for P3 | 🤖 `curl -sI https://staging-affiliate.ezzy.ph/ \| grep -io "connect-src[^;]*"` names `fbxbwnfeimzhgxpshdpa`; `x-robots-tag: noindex`; sign-in page loads |
| S4 ✅ 2026-12-27 (screenshot of staging project `fbxbwnfeimzhgxpshdpa` → URL Configuration: `https://staging-affiliate.ezzy.ph` and `/**` listed, 8 redirect URLs; the earlier 2026-11-30 note: done by the user; the agent can't read Auth settings without a management token, so it is confirmed by behaviour at S7.2) | 👤 | Staging Supabase → Auth → URL Configuration: add exactly `https://staging-affiliate.ezzy.ph` (bare origin) | ⛔ entry exact, no trailing slash |
| S5 ✅ 2026-12-27 (user's decision; screenshot evidence) | 👤 | Staging Command env + redeploy · staging `PORTAL_URL_AFFILIATE` = `https://staging-affiliate.ezzy.ph` (added 2026-12-01); `AFFILIATE_PAYOUT_ENCRYPTION_KEY` present, Sensitive (added 2026-12-08); newest staging build created 14 h before 2026-12-27 (Vercel Deployments, read only), so after the variables. Not confirmed: which build holds the Current badge. Open question: the staging builds are release/version-1.1.0 and 1.2.0, not the 0.36.x builds the plans tested (user to confirm). | ⛔ `PORTAL_URL_AFFILIATE` exact
| S6 ⏸ 2026-12-27 (user's decision: staging tested; not recorded as run) | 👤 | Test accounts per D7 (re-address TSTREF2 / grant its portal / create the new affiliate) | 🤖 read-only: portals and emails as intended |
| S7 ⏸ 2026-12-27 (user's decision: staging tested; not recorded as run) | 👤 + 🤖 | Staging checks (Verification → staging, S7.1–S7.17) | ⛔ all green |

> **2026-11-30 — joined by `2026-11-30-affiliate-signup-and-guides.md`:** its S1–S6 run before S6/S7 here. S2's
> "Not set: `SUPABASE_SERVICE_ROLE_KEY`" no longer holds once its S2 runs (the key is server-only; `PAYOUT_ENCRYPTION_KEY`
> stays absent). S3's deployment id is superseded by its S4's, which is what P3 promotes. S5's Command id is
> superseded by its S5's, for plan 2's P4. **S7 waits for its S6.**

⛔ **Staging fully green before anything touches production.** A parked staging check needs a dated
user decision here before P1. **The run stops here.**

#### Staging run log (stage 5, started 2026-11-29)

- **S1 pre-check ✅ 2026-11-29 (agent, read-only):** CLI 3.4.0, backbone `feature/affiliate_portal_groundwork`, M1
  committed (`8fd1abf`), tree clean under `supabase/`. `npx supabase migration list --remote` → target
  `backbone-staging (fbxbwnfeimzhgxpshdpa)` (the CLI labels it "environment: production" — the project's own label,
  not the production project); pending = `['20261127000001']` only; remote-only none; newest applied `20261123000001`.
- **S1 ✅ 2026-11-29:** the user ran `db push --remote --dry-run` then `db push --remote`. Verified by the agent,
  read-only: `migration list --remote` → none pending, none remote-only, newest `20261127000001`;
  `affiliate_my_terms()` present, SECURITY DEFINER, the eight planned columns; `authenticated` EXECUTE yes, `anon` no;
  staging settings tax 12 / min 5 / rate 1 / fee 11 (worked example ₱1,600 → ₱176.00 → ₱154.88 → ₱1.55, as T1).
- **Before S2 (👤):** the app is **not on GitHub yet** — `origin` (`thumbtaper/affiliate`) has only `master` at
  `523cd02` (the setup app); stages 1–4 are on local `feature/build_app` (`4247f9f`). Push the branch you want
  Vercel to build (the other apps deploy staging from a `release/version-x.y.z` branch). A Vercel build refuses to run
  without `NEXT_PUBLIC_APP_NAME` (`next.config.ts:24`) and without `NEXT_PUBLIC_APP_URL` or Vercel's production URL
  (`lib/siteUrl.ts:61`).


### Production (last stage) — ⏸ PARKED (2026-11-27): plans 1–3 go to production together, in order, after this plan's staging checks are green and the user says go.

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

Runs **after** plan 1's P1–P5 and plan 2's P1, P2, P4; plan 2's P3 (`PORTAL_URL_AFFILIATE`) is this
table's P5, because it needs this plan's app confirmed first.

> **2026-11-30:** `2026-11-30-affiliate-signup-and-guides.md` adds to this table: its P0 (the user updates ezzy.ph) before
> P1; P1's parity also expects `20261130000001`; P2 pushes it if pending; P3 adds production's `SUPABASE_SERVICE_ROLE_KEY`
> and promotes **that plan's S4 deployment**; production Auth's "Confirm signup" template is checked before P6.

| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: `npx supabase migration list --remote=<prod-ref>` (the `# prod` ref in `backbone/.env`, never re-link) and `--remote` | ⛔ production = staging, or staging minus exactly plan 1 M1–M7, plan 2 M1 and this M1 (F16: plan 1's push may already have applied all nine). Affiliate deployment = the one S7 tested |
| P2 | 👤 | If M1 still pending: `npx supabase db push --remote=<prod-ref> --dry-run` → `db push --remote=<prod-ref>` | ⛔ M1 listed remote |
| P3 | 👤 | Production env on the affiliate project (as S2, with production values: production Supabase URL and publishable key, `affiliate.ezzy.ph`, `NEXT_PUBLIC_VENDOR_URL=https://vendor.ezzy.ph`) → **Promote** the exact staging deployment from S3 → domain `affiliate.ezzy.ph`. **Updated 2026-12-05: promote `dpl_4TbEn5w2prTxuKwx3mRL6xBrqcFo` (staging, `release/version-0.2.0` at `6c76539`, the fix batch on top of `bd445f8`)**, which replaces S3's (`ea6fccd`) and plan 3b S4's (`bd445f8`); found by the agent 2026-12-05 01:58 UTC, read-only: each staging page's assets carry `?dpl=<id>`; the build was matched to the commit by text only that commit has (affiliate: `scope:"local"` and both F31 sentences in the first-load chunks; Command: the 404 page's "Back to" link is now a client reference to `next/link`, where the old build rendered a plain `<a>`). The `…vercel.app` host name is not exposed to `curl`; in Vercel, open the project → Deployments and pick the one with this id (its page is `vercel.com/thumbtapers-projects/<project>/<id without dpl_>`). Promote only after plan 3b S6 and S6/S7 here pass on it | 🤖 `connect-src` names `pdkejyjidrfxksaczvfy`; noindex; sign-in page loads |
| P4 | 👤 | Production Supabase Auth allowlist: `https://affiliate.ezzy.ph` | ⛔ exact **✅ 2026-12-27** — screenshot of production project `pdkejyjidrfxksaczvfy` → URL Configuration: `https://affiliate.ezzy.ph` and `/**` listed (8 URLs; "Successfully added 1 URL" toast); Site URL `https://command.ezzy.ph` |
| P5 | 👤 | = plan 2 P3: production Command `PORTAL_URL_AFFILIATE=https://affiliate.ezzy.ph`, then redeploy / re-promote Command as tested | ✅ 2026-12-27 (user's decision; screenshot evidence) · production `PORTAL_URL_AFFILIATE` = `https://affiliate.ezzy.ph` (added 2026-12-09); `AFFILIATE_PAYOUT_ENCRYPTION_KEY` present, Sensitive (added 2026-12-09); `PAYOUT_ENCRYPTION_KEY` untouched; newest production build created 14 h before 2026-12-27, after the variables. Build confirmed 2026-12-27 (Vercel Deployments, read only): the blue Production badge is on "Vresion 1.2.0: updates for API" (rebuild of `FCgGRxwy1`, commit `c76c843`, release/version-1.1.0). That commit contains `b5ad78a` (affiliate own key) and `3c3b503` (Maya PESONet), checked in the local command repo. The version number is 1.2.0, not 0.36.2; whether 1.2.0 is the intended release is the user's call. | ⛔ production Command build created after 2026-12-09 (checked read-only 2026-12-27); a real invitation send was not tested (it sends a real email)
| P6 | 👤 + 🤖 | Production checks (Verification → production) — **read-only for the agent; the tax rate stays unset** (plan 2 D16) | ⏸ 2026-12-27 (parked by the user's decision at close; read-only, partial) · host `affiliate.ezzy.ph` loads the sign-in page, final URL `https://affiliate.ezzy.ph/`, title "Ezzy Affiliate", one email and one password field, no sign-in attempted · forgot-password test: ✅ reported by the user 2026-12-27 as manually tested by others (not run by the agent) · **not run:** the real-affiliate invitation (changes production data; your decision), the tax-unset check (needs a signed-in affiliate) · ⛔ all green not met: the two checks are follow-ups FU1–FU2 |

---

## Verification

**Machine (local), every stage:** `npm --prefix affiliate test`, `npm --prefix affiliate run lint`,
`cd affiliate && npx tsc --noEmit`, `npm --prefix affiliate run build`; Playwright
`npm --prefix affiliate run test:visual` on :3400 (stop the app's own dev server first; log to a file
and read the summary line, never `tail`). Stage 1 also: T1 and `npx supabase db lint` after the user
applies M1. After plan edits: `python3 scripts/plans-index.py --check`.

**Local setup for manual checks:** local Supabase; Command on 3000 (or 3001) with
`PORTAL_URL_AFFILIATE=http://localhost:<D3 port>`; the affiliate app on the D3 port; an affiliate
made in local Command Add User (Affiliate chip + code + an address the local mail catcher shows);
local minimum ₱5 in Command Settings; **tax left unset** (F12); payout details entered in local
Command for the withdrawal loop.

**Manual local checks (numbered; run with `/sim-manual-test` or by hand):**

| # | Stage | Check | Expected |
|---|---|---|---|
| L2.1 | 2 | Sign in as the local affiliate | Overview; sidebar / tab bar; both themes |
| L2.2 | 2 | Sign in as a booker-only account; then remove the affiliate's portal in Command while signed in and press a control | Booker refused with the "no access" view; affiliate signed out to the same view (D4) |
| L2.3 | 2 | Narrow below 860 / 640 px | Tab bar, gear for Settings, cards for tables |
| L2.4 | 2 | Overview with tax unset | "Commission hasn't started yet"; no Upcoming KPI; rate pill shows the rate |
| L2.5 | 2 | Command adds a +₱6 manual line | Available ₱6.00; meter full vs ₱5; "Go to Withdraw" |
| L2.6 | 2 | Command adds a −₱10 line | Available −₱4.00, meter empty, the negative sentence (D11) |
| L2.7 | 2 | Bell after a Command code change | Unread "code changed" item; mark read; archive |
| L3.1 | 3 | Vendors with no referrals | Empty state + code card; Copy code / Copy link work, link host = local vendor |
| L3.2 | 3 | Refer a local vendor (vendor sign-up with `?ref=`) | Listed as "Waiting for activation"; no contact fields anywhere |
| L3.3 | 3 | Commission with the two manual lines | Both listed with references; vendor column "Manual adjustment"; statuses right |
| L3.4 | 3 | Presets and chips | Counts change; focus stays; total = sum of the rows shown |
| L3.5 | 3 | A combination with no rows | Names both filters; "Clear filters" restores |
| L3.6 | 3 | Browser in a UTC−5 zone | Dates match the database's date-only values |
| L4.1 | 4 | Invite click-through: new local affiliate via Add User; open the mail-catcher link | Lands on the affiliate app's set-password view (not the sign-in form); set it; the app signs out to sign-in (by design, corrected 2026-11-29); sign in → Overview |
| L4.2 | 4 | Withdraw with no payout details | Warning, disabled with the reason |
| L4.3 | 4 | After Command saves payout details | "Withdraw ₱X to <masked>" |
| L4.4 | 4 | Withdraw | Requested view; SQL: one `requested` withdrawal, lines `in_withdrawal`; affiliate "received" notification; one `affiliate_withdrawal_requested` per local Command admin; Command's bell shows it |
| L4.5 | 4 | Cancel request | Cancelled; balance back; history shows cancelled |
| L4.6 | 4 | Withdraw again → Command Start processing | Processing step current; **no Cancel** |
| L4.7 | 4 | Command completes with a reference | Receipt in history; notification |
| L4.8 | 4 | New line → withdraw → Command rejects | Reason shown verbatim; money back |
| L4.9 | 4 | Command toggles staff on the affiliate | No Withdraw button; payroll sentence. Toggle back |
| L4.10 | 4 | Settings live check: `abc`, the current code, another affiliate's code, a free code | Format / current / taken / ok; Save only on ok |
| L4.11 | 4 | Save the free code | "Next change from <date>"; old code "Still works"; SQL change row `source = affiliate` |
| L4.12 | 4 | Type another free code | "too soon" with the date; Save disabled |

**Manual local checks — stages 2–3, run 2026-11-27/28**  ✅ 13/13 (L2.1–L2.7, L3.1–L3.6) — `/sim-manual-test`, visible Chromium on WSLg over CDP, **browser time zone America/New_York** (so every date check also covers L3.6). Signed in by the user: Command as Root Admin (window 1, profile 1), the affiliate app as `nina@bookdeck.com` (window 2, its own profile, F34), vendor sign-up in window 3 (third profile). Every data effect checked read-only with `q-readonly.sh`.

| # | Result | Evidence |
|---|---|---|
| L2.1 | ✅ 2026-11-27 | Sidebar, header, rate pill "Your rate · 1% of Ezzy's fee after tax", Overview; light and dark (`html.dark` toggled). Shots `l2_1a-light`, `l2_1b-dark` |
| L2.2 | ✅ 2026-11-28 | (a) `sofia@bookdeck.com` (booker) → "No access": auth log `POST /token` 200 then `/logout` 204 from :3003 at 03:06:06 UTC. (b) Nina suspended in Command → next click (Vendors) → "No access"; her session gone from `auth.sessions`; restored to active (SQL). ⚠️ F29 |
| L2.3 | ✅ 2026-11-27 | 800px: sidebar hidden, tab bar + gear; 390px: KPIs stack, rate pill hidden, Commission filters wrap. Cosmetic F35 |
| L2.4 | ✅ 2026-11-27 | Tax unset locally: banner "Commission hasn't started yet…", no Upcoming KPI, rate pill still shown |
| L2.5 | ✅ 2026-11-28 | Minimum ₱5 saved in Command (SQL `5.00`), +₱6 manual line C-10056 → Available ₱6.00, "Minimum ₱5.00", `<progress>` 5/5, "You have reached the minimum." |
| L2.6 | ✅ 2026-11-28 | −₱10 line C-10057 → Available −₱4.00, meter 0/5, "Your balance is −₱4.00. New commission covers this first." |
| L2.7 | ✅ 2026-11-28 | Command changed Nina's code to `NINAL2TEST` (history `NINA2026->NINAL2TEST command`); bell → "Notifications, 1 unread", item "Your referral code has changed…"; Mark read → count cleared; Archive → "You're all caught up." SQL `is_read t, is_archived t`. F33 |
| L3.1 | ✅ 2026-11-28 | Vendors: 2 rows with status words, columns Vendor · Status · Signed up · Activated · Earned to date (no contact); clipboard `NINAL2TEST` and `http://localhost:3001/?ref=NINAL2TEST` |
| L3.2 | ✅ 2026-11-28 | Vendor sign-up through that link (window 3; agent-filled with sample data at the user's request, throwaway password never logged): SQL `L3 Test Vendor · pending_activation · NINAL2TEST · nina`; Nina's Vendors list shows it "Waiting for activation · Not yet", no contact details |
| L3.3 | ✅ 2026-11-28 | Both manual lines with references C-10057 / C-10056, "Ezzy adjustment · Adjustment", "Available now", dashes for booking/fee/after tax. F32 |
| L3.4 | ✅ 2026-11-28 | Held 0 of 2, Adjustments 2 of 2, This month 2 of 2; pressed chip and preset keep focus (`document.activeElement`) |
| L3.5 | ✅ 2026-11-28 | Last month → "No commission lines match. Nothing has a booking date between 1 Oct 2026 and 31 Oct 2026."; Clear filters → 2 of 2, "Showing all dates" |
| L3.6 | ✅ 2026-11-28 | Browser at Fri 27 Nov 22:24 New York; lines show **28 Nov 2026** = DB `line_date` 2026-11-28 |

Screenshots: `/tmp/claude-1000/-home-joshua-RS/622201a8-7ae1-4d89-bc95-f80638c1e299/scratchpad/shots/` (`l2_*`, `l3_*`).

**Test data left (local):** Nina (`…0017`) holds the `affiliate` portal (had none); her code is `NINAL2TEST` (`NINA2026` still credits her); manual lines C-10056 (+₱6) and C-10057 (−₱10) on her (append-only); one archived "code changed" notification; local affiliate **minimum ₱5.00** (was unset; clearable in Command → Settings → Platform Fee); vendor **"L3 Test Vendor"** + account `l3-test-1@example.com` (pending activation, referred to Nina). `affiliate/.env.local` gained `NEXT_PUBLIC_VENDOR_URL=http://localhost:3001` (gitignored). Sofia's 7 existing local sessions were ended by F29.
**Stopped:** affiliate :3003 (pid 9676), Command :3000 (10153), vendor :3001 (10624), the three Chromium windows (:9222/:9223/:9224); all six ports confirmed free.

**Manual local checks — stage 4, run 2026-11-29 (UTC)**  ✅ 12/12 (L4.1–L4.12) — `/sim-manual-test`, visible Chromium on WSLg over CDP, browser in America/New_York. Window 1: Command as Root Admin (existing session). Window 2: a fresh profile (F31) for the new affiliate `l4-test-1@example.com`; after L4.1 the agent signed it in with the password the user chose and gave for this throwaway local account (passed by env var to one step, never written or printed). Local Supabase restarted by the user first (3003 now in the running Auth allow-list); `command/.env.local` `PORTAL_URL_AFFILIATE` 3002 → 3003 (agent, with permission).

| # | Result | Evidence |
|---|---|---|
| L4.1 | ✅ | Command Add User (Affiliate chip, `L4TEST01`) → SQL active, portal `affiliate`, `recovery_sent_at` set; mail `redirect_to=http://localhost:3003`; the user clicked it → **affiliate set-password view**; password saved (`PUT /user` 200), then the app signed out and reloaded **by design** (`useLoginPage.ts:88-110`, copied from Command) — the plan's "set it; signed in" was wrong (corrected below); signed in → Overview. F30 fix seen live ("You earn 1% of Ezzy's fee") |
| L4.2 | ✅ | +₱6 line C-10058 → "Tell Ezzy where to pay you.", Withdraw disabled with the reason, "Not set yet" |
| L4.3 | ✅ | Command saved payout details (SQL `bank`, AllBank `••••••••6789`, prefix `v2.`) → "Withdraw ₱6.00", "…1 line, sent to AllBank ••••••••6789." |
| L4.4 | ✅ | W-1038 requested; SQL line `in_withdrawal`; `affiliate_withdrawal_received` ×1 + `affiliate_withdrawal_requested` ×4 (each active Command admin); root's Command bell lists it; affiliate bell refreshed (1 unread). **No `details_enc` / `v2.` in any of 26 Supabase responses** captured during the step |
| L4.5 | ✅ | Cancel → "W-1038 · cancelled", SQL `cancelled`, C-10058 back to `earned` with no withdrawal |
| L4.6 | ✅ | W-1039 requested → Command Start processing (SQL `processing`) → affiliate: step "Processing" current, "can no longer be cancelled", no Cancel |
| L4.7 | ✅ | Command completed with `L4-TEST-0001` (SQL `completed`, line `withdrawn`) → receipt in history; notification "Ezzy sent ₱ 6.00 to AllBank ••••••••6789 (W-1039)" |
| L4.8 | ✅ | +₱7 line C-10059 → W-1040 → Command rejected with a reason → "W-1040 · rejected — <reason verbatim>. The money is back in your balance."; SQL line `earned`, no withdrawal |
| L4.9 | ✅ | Staff on (SQL `is_staff t`) → payroll sentence, no Withdraw button; switched back (SQL `f`). F37 |
| L4.10 | ✅ | `abc` invalid · own code "already your code" · Nina's `NINAL2TEST` taken · Nina's old `NINA2026` taken (reserved) · `l4-mycode` → "Saved as L4MYCODE", Save enabled |
| L4.11 | ✅ | Saved → "Your code is now L4MYCODE. L4TEST01 still credits you."; locked card "from 29 Dec 2026"; list Current / Still works; SQL `L4TEST01->L4MYCODE affiliate`; 1 code-changed notification |
| L4.12 | ✅ | Later visit, `l4other1` → "…Your next change is from 29 Dec 2026.", Save disabled |

Screenshots: `/tmp/claude-1000/-home-joshua-RS/622201a8-7ae1-4d89-bc95-f80638c1e299/scratchpad/shots/` (`l4_*`).

**Test data left (local):** user **L4 Test Affiliate One** (`l4-test-1@example.com`, code `L4MYCODE`, old `L4TEST01`); its payout method (AllBank, made-up number); lines C-10058 (+₱6, withdrawn) and C-10059 (+₱7, available); withdrawals W-1038 (cancelled), W-1039 (completed, `L4-TEST-0001`), W-1040 (rejected); their notifications (affiliate and 4 Command admins). `command/.env.local` now `PORTAL_URL_AFFILIATE=http://localhost:3003`.
**Stopped:** affiliate :3003 (pid 49540), Command :3000 (49553), browsers :9222 (49728) and :9225 (50002); ports confirmed free.

**Staging checks — S7 (with the D7 accounts; the agent reads SQL with `db query --remote --read-only` only):**

| # | Check | Expected |
|---|---|---|
| S7.1 | Host | `connect-src` = staging project; noindex; no console errors on sign-in |
| S7.2 | **Invite click-through:** Command → the new account → set-password link (Add User, or Import → "Send invitation", F46) | The email at your address; the link opens `staging-affiliate.ezzy.ph`'s set-password view; password set; Overview. SQL `recovery_sent_at` set |
| S7.3 | A non-affiliate (a staging booker) signs in | Refused, signed out |
| S7.4 | **TSTREF2 Overview** | KPIs = SQL sums of its lines by bucket; rate pill "1 %" (default); "How you earn" ₱1,600.00 → ₱176.00 → ₱154.88 → ₱1.55 |
| S7.5 | Vendors | Exactly `affiliate_my_vendors()`'s rows (incl. Summit, White Cup); no contact details |
| S7.6 | Commission | C-10001 (withdrawn, W-1001), C-10002 (earned, available); Summit booking 3 under Upcoming ≈ ₱0.90 while `returned` |
| S7.7 | Withdraw history | W-1001 receipt (BDO masked, `S4-BDO-TEST-0001`); W-1002 rejected with its reason; W-1003 "transfer failed"; ready state "Withdraw ₱20.00" |
| S7.8 | **Affiliate-raised withdrawal** | Requested; SQL `requested`, lines `in_withdrawal`; `affiliate_withdrawal_received` for TSTREF2; **`affiliate_withdrawal_requested` for each active Command admin**; both emails logged sent (delivered to `cto@ezzy.ph`); Root Admin's Command bell shows it |
| S7.9 | **Cancel before processing** | Cancelled; ₱20 back; SQL lines `earned` |
| S7.10 | Raise again → Command Start processing → complete (or reject, your choice) | Processing without Cancel; then the receipt (or reason); notifications |
| S7.11 | **Self-service code change** (new account) | Verdicts as L4.10; save; old code "Still works"; SQL change row `affiliate`; code-changed email logged; share link host `staging-vendor.ezzy.ph`; a vendor sign-up with the old code still credits (optional) |
| S7.12 | Staff flag on the new account (Command) | No Withdraw button; toggle back |
| S7.13 | Remove the new account's Affiliate portal in Command while signed in | Signed out to the "no access" view on the next action |
| S7.14 | Notifications panel (TSTREF2's 7 + new) | Only affiliate-portal rows; read / archive work |
| S7.15 | **S4.12's earned line** — *SQL half already seen 2026-12-04:* booking `30000000-…0003` completed 2026-12-01 01:00:00 UTC; TSTREF2 line `earned` ₱0.90, `available_at` 2026-12-08 01:00 UTC. In S7, check the app shows it (and, after 12-08, as available) | SQL: an earned line for TSTREF2 ≈ ₱0.90 (₱102 × 0.88 × 1 %), `available_at` = completion + 7 days; the app shows it "Earned · not yet available" with that date and it leaves Upcoming. If not completed yet: ⏸ with a dated decision |
| S7.16 | No ciphertext leaves the API | Every network response captured during S7.4–S7.10 is searched for `details_enc` / `v2.` — none; a direct `vendors` select as the affiliate returns no rows |
| S7.17 | Phone width + dark theme spot check | As L2.3 |

"Commission off" and "withdrawals off" cannot be shown on staging (both set): local only (L2.4).

**Production checks — P6 (read-only for the agent):** host check (`pdkejyjidrfxksaczvfy`); sign-in
page; the allowlist sends a test "Forgot password" for an account the user owns back to
`affiliate.ezzy.ph`; if the user invites a real affiliate, they land in the app and see "Commission
hasn't started yet" (tax unset on production). Nothing is switched on.

**Cannot be verified in this plan:** a real affiliate's first real withdrawal in production (needs
the business decision to set the tax rate, plan 2 D16); store-style device checks (web app only).

---

## Follow-ups at close (2026-12-27, user's decision)

Carried out of this plan. Each is parked with its reason; none is closed by this edit.
- **FU1 (P6, parked):** real-affiliate invitation on production. Reason: changes production data. Unblocks: your go-ahead for one named affiliate.
- **FU2 (P6, parked):** tax-unset check on a signed-in production affiliate. Reason: needs a signed-in affiliate account. Unblocks: you sign in, or name a test affiliate.
- **FU3 (S6–S7, parked):** staging test accounts and checks not recorded as run. Reason: your decision (staging tested). Unblocks: only if you want the run recorded.
- **FU4 (docs):** `architecture/supabase-production-setup.md` has no affiliate allowlist entry; `architecture/portals.md`, `affiliate/AGENTS.md`, `affiliate/README.md` and `.plans/previews/affiliate-dashboard/README.md` not verified. Unblocks: a docs pass.
- **FU5 (cross-plan):** the Command plan's P4 question (live build 1.2.0, not the tested deployment) is open in `2026-11-23-affiliate-command.md`, not here.

## Docs to update (I4, at the stage that makes each true; recorded at close)

- `affiliate/AGENTS.md` and `affiliate/README.md` — no longer "in setup"; the gate's three parts;
  services and the facade; the port (D3); env vars incl. `NEXT_PUBLIC_VENDOR_URL`; Playwright modes.
- `architecture/portals.md` — the affiliate app's feature inventory.
- `architecture/overview.md` — hosts table: `staging-affiliate.ezzy.ph`, `affiliate.ezzy.ph`.
- `architecture/auth-and-roles.md` — the app's gate; `affiliate_my_terms()` in "The affiliate portal
  and its data layer".
- `architecture/schema.md` — M1's migration row and function.
- `architecture/production-env-checklist.md` — an `affiliate` column; `PORTAL_URL_AFFILIATE` ordering.
- `architecture/supabase-production-setup.md` — the allowlist entry.
- `.plans/previews/affiliate-dashboard/README.md` — the approval line (per D1).
- Plan 2 — P4's deployment id after S5 (F15); plan 1 / plan 2 / discovery log RESUME HERE — link this plan.

**Docs:** architecture/overview.md (hosts), architecture/schema.md (M1 row), architecture/auth-and-roles.md (`affiliate_my_terms`), architecture/production-env-checklist.md (affiliate row) — updated in the 2026-12-10 release. Not yet done, carried as FU4: supabase-production-setup allowlist, portals.md, affiliate AGENTS/README, preview README.

---

## Big table

| Done | Stage | What | Owner | Notes |
|---|---|---|---|---|
| [x] | 0 | Decisions D1–D11; M1 approval | You | ✅ 2026-11-27, all recommendations accepted |
| [x] | 1 | M1 written + applied locally; B1 types/services/errors; B2 gate; I1 port | Me + You | ✅ 2026-11-27 local: T1 111/111, db lint clean, app checks green; B2's 42501 half → stage 2 (F18) |
| [x] | 2 | B3 shell, B4 Overview, B9 notifications, I3 share link | Me | ✅ 2026-11-28: machine + live L2.1–L2.7 7/7; F29, F33 for you |
| [x] | 3 | B5 Vendors, B6 Commission | Me | ✅ 2026-11-28: machine (unit 110/110, Playwright 38/38) + live L3.1–L3.6 6/6; F27, F30, F32 fixed |
| [x] | 4 | B7 Withdraw, B8 Settings; local invite + withdrawal loop | Me + You | ✅ 2026-11-29: machine + live L4.1–L4.12 12/12; F37 for you |
| [x] | C1 | Commit drafts (affiliate, backbone, root) | You | ✅ 2026-11-29 — committed per stage instead of once before staging: stage 1 affiliate `d47111e`, backbone `8fd1abf`, root `1d4817c`; stages 2–3 affiliate `6fd3e1d`, root `d8b257a`; stage 4 affiliate `4247f9f`, root `a5bcfd8` (all signed, by `/auto-git`) |
| [ ] | 5 | Staging: S1 M1 · S2–S4 app + allowlist · S5 Command env + redeploy · S6 accounts · S7 checks | You + Me | Stops at the staging gate |
| [ ] | 6 | Production P1–P6 | You | ⏸ after plans 1 and 2's P-tables; your go |
