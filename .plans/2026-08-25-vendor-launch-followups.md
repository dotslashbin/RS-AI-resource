# Vendor launch — outstanding follow-ups

**Date:** 2026-08-25
**App / scope:** `vendor`, `command`, `backbone`, Play Console, `ezzy.ph`
**Status:** DRAFT — holding document. **2026-10-29: F18, F2 and F21 were picked up into `.plans/2026-10-29-vendor-followups-batch-1.md`** (DRAFT, three decisions open) — that plan owns their execution; their entries here stay as the record and close when it ships. **Audited 2026-10-29 (every machine-checkable item re-opened at its `file:line`), at the user's request, before choosing what to implement:** five items closed — **L3** ✅ (fixed 2026-10-01 by a DB trigger, not from here), **F25** ✅ (the check was run; booker is correct), **F14** ✖ (moot at `MAX_PHOTOS` = 1), **F13** ✖ (the user declined it on 2026-09-12; parking it kept it in the pick-list), **F4** ✖ here (duplicate pointer; the payout plan owns D5) — and four shrunk against the real code: **F26** (the badge already ships; only the `pending` condition and the filter remain), **F8** (the mobile detail screen, filter toolbar and guide Kiosk entry all landed; search and on-phone agreements/signatures did not), **F21** (now 29 problems / 26 errors, so the cleanup plan's counts are stale too), **F2** (re-verified: still zero snapshots). **Still true, unchanged at their cited lines:** F6, F12, F15, F16, F17, F18, F19, F22. **2026-11-15:** F27 added (local Auth enforces no password policy), deferred from F4 of `.plans/2026-11-15-vendor-kyc-filename-validation.md` by the user. **2026-10-29:** F26 added (unpaid badge/filter on vendor Bookings) from `.plans/2026-10-27-booker-v1-pre-release.md`. **2026-09-25:** F21–F25 added from `.plans/2026-09-25-vendor-password-recovery-cross-browser-fix.md` (its K4 and F1–F4). **2026-09-16:** F19 (no vendor reminder to mark done, parked) and F20 (real-money kiosk end-to-end, user-owned) added. **2026-09-15:** F18 added (delete-refusal wording, deferred by the user); F14 annotated after the one-photo limit shipped. **2026-09-12 (closed):** F5, F7, F9, F11, C2, C3 ✅ and F10 closed via `.plans/2026-09-12-vendor-kiosk-hardening.md` (COMPLETE). Earlier the same day they were unparked into `.plans/2026-09-12-vendor-kiosk-hardening.md`; F15 added. **Reviewed 2026-09-12:** L2 and F3 are resolved
(✅, evidence at each); L3 re-verified still broken; F2 partly overtaken; F5–F14, C2, C3
carried in from `.plans/2026-09-12-vendor-bookings-details-search-and-kiosk-guide.md`.
Originally the successor to `.plans/2026-08-21-vendor-account-deletion.md` (COMPLETE).

> One-line framing: everything left over once vendor account deletion shipped — one live
> verification that has never run, one pre-existing bug that silently affects vendors today,
> and the test-coverage debt that made both harder to find than they should have been.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** L# = launch blocker, F# = follow-up, C# = cosmetic. Numbers are
> plan-local. Items carried from another plan keep a reference to their origin.

---

## Where this came from

`.plans/2026-08-21-vendor-account-deletion.md` shipped account closure across `backbone`,
`vendor`, `command`, `ezzy-vendor-mobile` and `ezzy.ph` between 2026-08-21 and 2026-08-25.
Everything in that plan is done and committed.

Three categories were deliberately left out of it, and are gathered here so the reasoning
survives:

1. **Verification that needs a running stack** — the plan could type-check, unit-test and
   database-verify, but never exercised a route over HTTP with a real session.
2. **Pre-existing defects found while working** — reported at the time, not fixed, because
   fixing them inside a feature plan is how scope quietly doubles.
3. **Test-coverage debt** — two apps, two different gaps, and it is why (2) went unnoticed.

**A second source was added on 2026-09-12:** everything left ⏸ PARKED when
`.plans/2026-09-12-vendor-bookings-details-search-and-kiosk-guide.md` (bookings search +
details modal, kiosk documents, guide Kiosk tab) closed. Those are **F5–F14, C2, C3**, each
keeping its origin id ("bookings F#") and the unblock condition it was parked with. Parking is
a decision, not a gap: moving an item here does not schedule it.

⚠️ **The user owns L1 and L2** and has said so explicitly. Everything else is unassigned.

---

## LAUNCH BLOCKERS

### L1 — No route has ever run over HTTP with a session ⬜ TODO — **user-owned**
**Owner:** the user, who is running this during testing.
**Review 2026-09-12:** still open — **confirmed by the user on 2026-09-12: "L1 hasn't been run
yet, leave it open."** Stays ⬜ and user-owned. Note that L2's un-evidenced staging RLS re-check
was folded into this pass.

Every route in the closure feature is type-checked, unit-tested, and — for the destructive
sequence — verified step by step against the local database. **None has been called from a
browser with a real session.** Three things in particular have never executed:

| Never run | Why it matters |
|---|---|
| **B5 step 5 — the email wait** | `execute.server.ts` writes the confirmation, then polls `notification_emails` for `sent`/`failed` before deleting the auth user. If that ordering is wrong the email silently never sends: `notifications` cascades from `profiles`, and the Edge Function resolves the recipient from `profiles`/`auth.users`. **No error is raised in the failure case** — that is the whole reason the wait exists |
| **I9 — `SIGNED_OUT`** | `auth.admin.deleteUser` invalidates refresh tokens but leaves the issued access JWT valid. supabase-js should emit `SIGNED_OUT` when the pre-expiry refresh fails; nothing offline can prove it does in this app |
| **I4 — the co-admin fan-out** | Needs a vendor with two administrators. No fixture has one |

**What a full pass looks like:** sign in as a vendor-admin → Settings → Close account →
submit → confirm the acknowledgement email arrives → check Command's Closures queue shows it
→ execute → confirm the completion email arrives **before** the account disappears → confirm
the co-admin was notified → for `vendor_only`, sign in again and confirm the "closed at your
request" message (I8) rather than "contact support".

**Verification:** live environment only, by definition.

### L2 — Migrations are on local only ✅ DONE (resolved by later deploys, recorded 2026-09-12) — **user-owned**
<!-- ✅ 2026-09-12 — Overtaken, not executed from this plan. Migrations apply in order, and both
     hosted environments now carry later ones: `.plans/2026-09-11-command-payout-details-withholding-ezzy-fee.md`
     is "shipped to production" with `20260911*`, and the user confirmed on 2026-09-12 that
     staging's migrations are intact after deploying the bookings/kiosk work (`20260829*`).
     Both therefore include `20260821000001/2`. NOT evidenced: the RLS role re-check against
     staging that this item also asked for — fold it into L1's live pass. The agent did not
     run `supabase migration list --linked` itself. -->
**Owner:** the user. Migrations are never applied by the agent in this repo.

`20260821000001_account_deletion_requests.sql` and
`20260821000002_account_deletion_notification_types.sql` exist and are verified on the local
database (10 behavioural RLS tests). **Neither has reached staging or production.**

```bash
cd backbone
supabase db push
supabase migration list --linked   # confirm both 20260821* applied
```

⚠️ The `backbone` CLI is linked to **staging**, not production. Production is a second pass.
Re-run the RLS checks against staging after applying — the local seed is not staging's shape,
and the helpers read real membership rows.

**Carried from:** account-deletion plan I10.

### L3 — Command's KYC emails to vendors have never sent ✅ DONE (fixed elsewhere 2026-10-01, recorded 2026-10-29)
<!-- ✅ 2026-10-29 — Fixed by `.plans/2026-09-30-vendor-signup-before-kyc.md` N2, not from this plan.
     The browser-client insert is GONE. `command/services/kyc-admin.service.ts:93-99` now documents
     that the vendor is told by the DATABASE: trigger `notify_vendor_kyc_review`
     (`backbone/supabase/migrations/20261001000001_vendor_kyc_review_notifications.sql`, verified
     present 2026-10-29) writes `kyc_approved` / `kyc_rejected` for every vendor-admin when the
     status changes, and the dispatch trigger emails it. The file carries its own
     "⚠️ Do not bring back a browser-side insert" note with this item's history. Verified by
     reading the service and the migration; an email actually arriving is still only provable live.
     The text below is the state on 2026-08-25. -->
**File:** `command/services/kyc-admin.service.ts:118-150` (`notifyVendorOfReview`, browser `createClient()` at `:123`, insert inside the `try`)
**Re-verified 2026-09-12 — still broken:** the function still inserts into `notifications`
with the browser client, and no migration since `20260620000001` grants `authenticated`
INSERT on `notifications` or adds an INSERT policy.

`notifyVendorOfReview()` inserts into `notifications` using the **browser** client.
`20260620000001_api_role_grants.sql:66` grants `authenticated` **select, update, delete** —
no insert — and no INSERT policy exists. The insert cannot succeed.

The surrounding `try/catch` never fires either: PostgREST returns an error *object* rather
than throwing, so the failure is discarded silently.

**Consequence, today:** every vendor whose KYC packet Command approves or rejects is told
nothing. The `kyc_approved` / `kyc_rejected` notification types have existed since
`20260808000001`; nothing has ever used them successfully.

**Why this is a launch blocker and not a follow-up:** vendor onboarding is the flow being
launched, and this is the message that tells an applicant whether they got in.

**Fix approach:** a small service-role route, mirroring
`command/app/api/users/route.ts`'s shape. The notification bodies already exist and are
correct — only the write path is wrong. Roughly one route file plus a service change.

**Verification:** machine-verifiable that the route exists and type-checks; **needs a live
environment** to prove an email actually arrives. Fold into L1's pass if the timing works.

**Carried from:** account-deletion plan I5 (reported there, deliberately not fixed).

---

## FOLLOW-UPS

### F1 — Put the deletion URL in Play Console ⬜ TODO
Data safety form → account-deletion field → **`https://ezzy.ph/account-data-deletion/`**.

⚠️ **Not `/legal-policies/`.** That page carries the same text, but it is a single scrolling
document with all seven policies inline, the deletion section is **sixth**, and the section
anchors are auto-generated hashes (`id="05ca377"`) that change when the page is re-edited —
so there is nothing stable to link to. A reviewer opening it lands on the Privacy Policy.

The form is editable independently of the app binary; changes are reviewed with the next
Data safety submission. Deferred by the user, 2026-08-23.

### F2 — `command` has no visual regression suite ⬜ TODO — **pre-existing** — 🔜 scheduled 2026-10-29 as I2 of `.plans/2026-10-29-vendor-followups-batch-1.md`
**Review 2026-09-12 — partly overtaken:** `command/visual-tests/` now also has
`payouts.spec.ts` and `settings-withholding.spec.ts` (behavioural, from the 2026-09-10/11
payout plans), and the config is on port 3300 / `localhost`. What is still true is the gap
below: **no `pilot.spec.ts` and zero snapshots**, so no pixel coverage anywhere in Command.

`command/visual-tests/` contains `seo.spec.ts` and (since 2026-08-23) `closures.spec.ts`.
There is **no `pilot.spec.ts` and there are no snapshots**, so every Command surface — Users,
Vendors, Payouts, Flags, Closures — has zero pixel coverage.

⚠️ **`.plans/2026-08-16-payout-deferred-followups.md` D4 describes this and is now STALE.**
It says the config *"uses port 3100, colliding with vendor, and still points at 127.0.0.1"*.
Both were fixed on 2026-08-21 — it is port 3300 and `localhost` now. **Correct D4 or point it
here**, or the next reader will go fix something already fixed.

What remains of D4's ask: port the throwaway script into a real `pilot.spec.ts`.

> **Re-verified 2026-10-29 — still true, and the gap is unchanged.** `command/visual-tests/` now
> holds five specs (`closures`, `flags`, `payouts`, `seo`, `settings-withholding` — `flags.spec.ts`
> is new since the 2026-09-12 review), and **still no `pilot.spec.ts` and still zero snapshots**:
> a `find` for `*.png` / `*-snapshots*` under that directory returns nothing. So every Command
> surface continues to have zero pixel coverage, and the behavioural specs are what stands in for
> it. The ⚠️ above about the STALE D4 wording in
> `.plans/2026-08-16-payout-deferred-followups.md` is also still unresolved — fix that line
> wherever this item is next touched, or the next reader goes and re-fixes a port and a host that
> were corrected on 2026-08-21.

**Carried from:** account-deletion plan I11 + payout plan D4.

### F3 — 29 pre-existing failures in the vendor visual suite ✅ DONE (resolved elsewhere, recorded 2026-09-12)
<!-- ✅ 2026-09-12 — Resolved by `.plans/2026-08-25-vendor-visual-baseline-instability.md`
     (COMPLETE 2026-08-26: 43 failing → 157 passed, EXIT=0; the login family and sidebar were
     diagnosed and re-baselined there, including the legal-links footer this item was holding
     back). Re-confirmed 2026-09-12: full vendor suite **177 passed, EXIT=0**, read unpiped from
     the summary line. The text below is the state on 2026-08-25. -->
`npx playwright test` in `vendor` reports **`29 failed / 123 passed`**, exit 1.

**Failing:** `ui-gallery sidebar` (light + dark), the whole `login-*` group (10),
`login-mobile-info`, and all 12 `payout details` tests.

**Proven pre-existing, not inferred:** with every tracked vendor change of the account-deletion
plan stashed, `-g "ui-gallery sidebar"` fails with the **identical 260-pixel diff** (269 dark).

**Symptoms:** small diffs (ratio 0.01 — drift, not a broken render) plus repeated React
**hydration mismatches** in the dev-server log on `DashboardSection`.

**Leading hypothesis, unconfirmed:** `pilot.spec.ts`'s own header documents that `page.clock`
patches **only the browser, not the Next server**, and that baselines expiring as the real
date advances has bitten this repo twice before. But the 260px sidebar diff is not obviously
date-shaped — diagnose rather than assume.

⚠️ **Blocks a related task:** the 13 `login-*` baselines are also affected by I15's legal-menu
addition (two new links render in the login footer). They were deliberately **not**
re-recorded, because doing so would bake this undiagnosed drift into the baselines alongside
a known-good change. **Diagnose F3 first, then re-record.**

**Carried from:** account-deletion plan I17.

### F4 — Vendor's completion matrix no longer fails fast ✖ ABORTED here (2026-10-29) — not this plan's item
<!-- ✖ 2026-10-29 — Closed as a DUPLICATE POINTER, not as work. The item itself is alive and ⬜ TODO
     as **D5** in `.plans/2026-08-16-payout-deferred-followups.md` (re-read 2026-10-29: still true,
     no `vendor/lib/*.test.ts` exercises the `vendor_account_completion` rule). That plan owns it and
     is where it unparks. Carrying a second copy here only put a non-item into every list of work
     this plan offers. -->
Unchanged from `.plans/2026-08-16-payout-deferred-followups.md` **D5** — listed here only so
the test-coverage picture is in one place. **That plan remains its owner**; do not duplicate
the item, and unpark it there.

### F5 — ₱0 offerings fail at kiosk payment, after the customer has done everything ✅ DONE (2026-09-12, hardening H1 — live checks passed)
**→ Unparked 2026-09-12 into `.plans/2026-09-12-vendor-kiosk-hardening.md` Stage 1 (H1a–H1e), which now owns it.** The user chose **(b)-shaped behaviour, not (a)**: free offerings stay bookable and skip the payment step, with the booking settled at creation by the kiosk route. The fix options below are superseded; kept as the record.
**Origin:** bookings F11 (found 2026-09-12). **Unblocks when:** the user wants either fix below.
A ₱0 offering passes kiosk eligibility (`vendor/lib/kioskEligibility.ts:47-75` never checks
price) but `vendor/app/api/kiosk/payment/create-session/route.ts:80-81` refuses any amount
that is not > 0. By then `app/api/kiosk/booking/route.ts` has inserted a `pending` booking and
its acknowledgements, and the customer has typed their details and signed. The guide's Kiosk
tab tells vendors to price kiosk offerings above ₱0 meanwhile.
**Fix options:** (a) small — exclude `price <= 0` in `classifyKioskOfferings` with a launcher
reason, plus a `kioskEligibility.test.ts` case; (b) larger — support free kiosk bookings
(skip payment), a product decision.

### F6 — Editing a document's text does not bump its version 🔄 OPEN — local ✅ 2026-12-17 (`.plans/2026-12-17-f6-f22-followups.md` step 1); vendor staging check and promotion not confirmed
**Origin:** bookings F10 (found 2026-09-12). **Unblocks when:** the user wants the evidence
gap closed. `vendor/services/offeringAttachments.service.ts:193-208` (`updateAttachment`)
patches `title`/`body`/`requires_signature`/`sort_order` and never `version`, while
`booking_acknowledgements` snapshots title and version but **not the text**. After an edit, a
past acceptance cannot show which wording was agreed to.
**Fix options:** bump `version` in the service when `body` changes (app-layer), or a BEFORE
UPDATE trigger (schema change → approval gate). Snapshotting the body onto acknowledgements is
a third, heavier option. The guide deliberately makes no versioning claim until this lands.

### F7 — A failed Approve leaves the button disabled ✅ DONE (2026-09-12, hardening H2 — evidence there)
**→ Unparked 2026-09-12 into `.plans/2026-09-12-vendor-kiosk-hardening.md` H2, which now owns it.**
**Origin:** bookings F9 (found 2026-09-12). **Unblocks when:** the user asks.
`vendor/components/bookings/BookingActions/useBookingActions.ts` sets `approving = true` on
click and never resets it. When `approveB` fails, `useAppShell.ts:660-667` rolls the status
back to `pending` and toasts, but Approve stays greyed until the row (or the details modal)
remounts. Fix: reset `approving` when `b.status` changes or on failure. One line, but it
touches the shared action hook, so re-run the row parity check.

### F8 — `ezzy-vendor-mobile` has none of the 2026-09-12 bookings/kiosk/guide changes ⏸ PARKED
**Origin:** bookings F8. **Unblocks when:** mobile parity is wanted.
No bookings search/short-code filter/latest-first default, no booking details modal (so no way
to see kiosk agreements or signatures on a phone), and its own guide has no Kiosk tab.
**Kiosk parity is NOT this item** — `.plans/2026-09-03-vendor-mobile-kiosk-mode.md` owns it and
carries a 2026-09-12 parity note at I3 (openable documents, 10-minute idle cap). Read
`.claude/skills/mobile-dev/SKILL.md` first; mobile uses `Name.styles.ts`, not CSS modules.

> **Shrunk 2026-10-29 — about two thirds of this landed since 2026-09-12.** Read from
> `ezzy-vendor-mobile/src/` on 2026-10-29:
>
> | Was missing | Now |
> |---|---|
> | booking details modal — "no way to see kiosk agreements or signatures on a phone" | ✅ `src/components/bookings/BookingDetail/` exists (render + hook + styles), and `BookingActionBar` / `ActionInfoSheet` with it |
> | no filtering | ✅ `src/components/bookings/BookingsFilterToolbar/` — status and date-range sheets (`ActiveSheet = "status" \| "dates"`) |
> | its guide has no Kiosk tab | ✅ `src/components/dashboard/GuideModal/guideItems.ts:105` — a "Kiosk Mode" entry covering launch/exit, the customer lookup and reset behaviour |
>
> **Still genuinely missing, and all this item is now about:**
> 1. ⬜ **No bookings search and no short-code filter.** The toolbar has status and dates only;
>    grepped its hook for `search` / `shortCode` / `short_code` — nothing.
> 2. ⬜ **`BookingDetail` shows no kiosk agreements and no signature.** Grepped the folder for
>    `acknowledg` / `signature`: the one hit is a comment in `useBookingDetail.ts:34` about a prop
>    shape, not a rendered agreement or signature image. So the original complaint — a kiosk
>    booking's signed documents cannot be seen on a phone — still stands, even though the screen
>    that would hold them now exists.
> 3. ⬜ Latest-first default: not re-checked, and F13 is ✖ ABORTED on web, so there is nothing to
>    be at parity *with*. Drop it from this item unless the user asks.
>
> Verified by directory listing and grep only — no device run, no build. Nothing here was checked
> against a running app.

### F9 — The shared `SearchInput` has no accessible label ✅ DONE (2026-09-12, hardening H4 — evidence there)
**→ Unparked 2026-09-12 into `.plans/2026-09-12-vendor-kiosk-hardening.md` H4, which now owns it.**
**Origin:** bookings F12 (found 2026-09-12). **Unblocks when:** an accessibility pass happens.
`vendor/components/ui/SearchInput/SearchInput.tsx:10-21` renders an `<input>` with only a
placeholder, which screen readers fall back to as its name — on Bookings and Transactions.
Fix: an optional `ariaLabel` prop passed by both callers. Touches two pages.

### F10 — Hydration error on the `bookings` gallery fixture ✅ CLOSED (2026-09-12) — diagnosed test-only; accepted and documented by the user's decision (hardening H7/D8)
**→ Unparked 2026-09-12 into `.plans/2026-09-12-vendor-kiosk-hardening.md` H7 (diagnosis first; the fix is decided afterwards), which now owns it.**
**Origin:** bookings F13 (found 2026-09-12). **Unblocks when:** someone investigates, or it
appears on a real page. Every Playwright run logs `Hydration failed because the server rendered
text didn't match the client` for `ui-gallery?mode=bookings`, on the code before and after the
2026-09-12 refactor, so it is pre-existing. Screenshots pass because the client re-renders.
Unconfirmed lead: render-time `Date.now()` in the auto-confirm countdown (the same line lint
flags as `Cannot call impure function during render`, now in `useBookingActions.ts`). Related to
the date-vs-`page.clock` notes in `pilot.spec.ts`. Diagnose; do not assume.

### F11 — Kiosk signature ink colour follows the kiosk's theme ✅ DONE (2026-09-12, hardening H5 — evidence there)
**→ Unparked 2026-09-12 into `.plans/2026-09-12-vendor-kiosk-hardening.md` H5 (normalise to dark-on-white at export; the pad looks unchanged), which now owns it.**
**Origin:** bookings F14 (found 2026-09-12). **Unblocks when:** signatures are used outside the
booking details modal (print, export, email). `vendor/components/kiosk/KioskSignaturePad/useKioskSignaturePad.ts:54-55`
strokes in the canvas's computed text colour on a transparent PNG, so a dark-themed kiosk
stores near-white ink. The modal compensates with a mid-slate ground. Fix at the source: always
stroke a fixed dark ink on an opaque white canvas (changes only new signatures).

### F12 — Kiosk bookings arrive `pending` even when paid ⏸ PARKED — **user decision**
**Origin:** bookings F6. **Parked by the user, 2026-09-12: "leave that for now."**
**Unblocks when:** the user decides kiosk bookings should auto-confirm.
`vendor/app/api/kiosk/booking/route.ts:153` inserts `status: "pending"`, and the payment
webhook sets only `is_paid`, so a paid walk-in still waits under **Needs you**. Changing it
touches the booking route and possibly the status trigger, and deserves its own plan. The
guide describes the current behaviour.

### F13 — Latest-first sort puts far-future bookings above today's ✖ ABORTED (recorded 2026-10-29) — user declined 2026-09-12
<!-- ✖ 2026-10-29 — Re-filed from ⏸ PARKED to ✖ ABORTED. "Ignore, do not do anything about it"
     (user, 2026-09-12) is a decision against, not a deferral, and parking it kept it appearing in
     lists of work to choose from. The behaviour is unchanged and deliberate: *Soonest first*
     remains one pick away. Reopen only if the user raises it. -->
**Origin:** bookings F5. **Parked by the user, 2026-09-12: "ignore, do not do anything about it."**
**Unblocks when:** the user raises it. The default sort is now *Date — latest first* on
`bookedDate + startTime` (by request), so a booking months out leads the list and pending
requests may not be at the top of **Needs you**. *Soonest first* remains one pick away.

### F14 — The kiosk shows only the first offering photo ✖ ABORTED (2026-10-29) — moot while `MAX_PHOTOS` = 1
<!-- ✖ 2026-10-29 — Closed, not fixed. `MAX_PHOTOS = 1`
     (`vendor/services/offeringAttachments.service.ts:30`, verified 2026-10-29), so a new offering
     has no second photo for the kiosk to hide. The 2026-09-15 update below already said this was
     "mostly moot"; this closes it. ⚠️ REVIVES if the limit goes back to 3 — offerings uploaded
     before 2026-09-15 may still hold up to 3 photos, so the kiosk is still showing only the
     first of those. Reopen this item in the same change that raises `MAX_PHOTOS`. -->
**Origin:** bookings F3. **Accepted by the user, 2026-09-12: "ok with only first for now."**
**Unblocks when:** a kiosk gallery is wanted. Vendors may upload 3 photos
(`MAX_PHOTOS`, `offeringAttachments.service.ts`), but `vendor/components/kiosk/KioskBooking/StepOffering.tsx:33-45`
renders only `photos[0]` and no other step shows photos. The guide says so.
> **Update 2026-09-15** (`.plans/2026-09-14-vendor-offering-photo-limit-and-kiosk-offering-cards.md`):
> `MAX_PHOTOS` is now **1**, a temporary launch limit, so for new offerings there is no second photo
> to show and this is mostly moot; offerings uploaded earlier may still hold up to 3. The cover is
> now shown whole over a blurred fill, and an offering with no photo shows its short code. If the
> limit goes back to 3, this item becomes live again.

### F15 — The booker app also cannot book a ₱0 offering ✅ DONE (closed 2026-12-17 on the user's approval)
> **Addressed 2026-11-11 by `.plans/2026-11-11-booker-free-offerings.md`** (booker `a40cd5c`, backbone `62b9aa7`, live on staging and production by the user's report). Closed 2026-12-17 on the user's approval, after checking that booker's `create-session` route still refuses zero amounts, which is consistent with free bookings never reaching PayMongo.
**Origin:** found while planning `.plans/2026-09-12-vendor-kiosk-hardening.md` (2026-09-12).
**Unblocks when:** free offerings are wanted in the booker app too (cross-app: `booker/`).
`booker/app/api/payment/create-session/route.ts:55-56` refuses `amount ≤ 0` exactly as the
kiosk route did, and the booker wizard always redirects to payment
(`booker/components/booking/BookingWizard/useBookingWizard.ts:216`). A ₱0 booker booking is
therefore created `pending` and unpaid, then fails at checkout. The kiosk fix (settle at
creation in the server route) is kiosk-only by decision (hardening D2); a booker fix needs its
own route change, or the database-wide rule the user declined for now.

### F16 — Nothing refuses a booking for a time that has already started ⏸ PARKED
**Origin:** found while planning `.plans/2026-09-12-vendor-kiosk-hardening.md` H9 (2026-09-12).
**Unblocks when:** the user wants the rule enforced for every client (schema change → approval gate; cross-app).
`check_booking_placement()` (`20260828000001`) validates window, occurrence, capacity and
overlap but **not** that the start is in the future, and `availabilityForDay`
(`vendor/lib/slotAvailability.ts`) lists every slot of the day. Hardening H9 closes it **for the
kiosk only** (client filter + kiosk route check). Still open: a database-level refusal (for
example `booked_date + start_time` in Asia/Manila must be later than `now()` on INSERT).
**Revised 2026-12-17:** the booker half is answered. `booker/components/booking/steps/Step3Schedule/useStep3Schedule.ts:90`
drops every slot whose start is not after the current time (`now` refreshes each minute), so booker's
slot step already filters past times client-side. It has no database-level refusal either, which is the
same open gap as vendor's.
Mobile clients port the vendor helpers, so they inherit whatever the helpers do.

### F17 — A rolled-back kiosk booking still emails the vendor "New Booking Received" ⏸ PARKED
**Origin:** found 2026-09-13 while answering which emails vendors receive.
**Unblocks when:** the user wants it fixed.
`notify_on_new_booking()` (`20260525000003`) runs **AFTER INSERT** on `bookings` and writes a
`new_booking` notification for every vendor-admin; the dispatch trigger then emails it. The kiosk
booking route (`vendor/app/api/kiosk/booking/route.ts`) inserts first and **deletes the booking**
if a later step fails: signature upload, acknowledgement insert, or the H1a free-price race
correction. Each PostgREST call is its own transaction, so the notification row (no FK to
`bookings`) and its email survive the delete. The vendor gets an email and an in-app alert for a
booking that no longer exists. Rare (those failure paths only), and pre-existing for the first two.
**Fix options:** (a) the route deletes the matching `new_booking` notification rows on rollback
(the email may already have gone); (b) create kiosk bookings through a single RPC so the whole
write is one transaction (schema change → approval gate); (c) accept and document.

### F18 — The delete refusal always blames schedules, even when a booking is the blocker ⏸ PARKED — 🔜 scheduled 2026-10-29 as I1 of `.plans/2026-10-29-vendor-followups-batch-1.md`
<!-- 🔜 2026-10-29 — That plan's D1 picks between the three options below, recommends (a), and writes
     out the exact copy for each count case plus a both-zero fallback. Two findings there change the
     shape of option (a): only `bookings` and `schedules` can raise 23503 (the other two offering FKs
     cascade), and `lib/bookingCounts.ts` must NOT be reused for the message because it excludes
     cancelled/refunded rows, which still hold the FK. -->
**Origin:** `.plans/2026-09-15-vendor-delete-error-placement-and-kiosk-payment-methods.md` F2,
found while moving that message into the offering card. **Deferred by the user, 2026-09-15.**
**Unblocks when:** the user wants the message to name the real blocker.
`offerings.service.ts:101-109` maps **every** Postgres `23503` on `offerings` to
"This offering is used in one or more schedules and cannot be deleted." A booking row references
the offering too and raises the same code, so a vendor whose offering has bookings but no schedules
is told something untrue, and may go looking for a schedule that does not exist. Only the wording
is wrong — the refusal itself is correct, and the message is now shown inside that card's
confirmation (2026-09-15), so it is at least read at the right moment.
**Fix options:** (a) on `23503`, count `schedules` and `bookings` for the offering and word the
message from the result (one extra query, only on the failure path); (b) read the constraint name
out of the error detail and map each to its own sentence (no extra query, but it couples the copy
to constraint names); (c) soften the wording to "is in use by schedules or bookings" (one line, no
query, less specific). (a) is the most useful to a vendor; (c) is the cheapest honest fix.

### F19 — Nothing reminds a vendor to mark a kiosk booking done ⏸ PARKED — options re-presented to the user 2026-10-29 as C1 of `.plans/2026-10-29-vendor-followups-batch-1.md`; still parked, not scheduled
**Origin:** `.plans/2026-09-16-vendor-kiosk-finish-booking-status-messages.md` F3, from a staging
report on 2026-09-16. **Deferred to follow-ups by the user, 2026-09-16.**
**Unblocks when:** the user wants vendors prompted.
A session booking moves `confirmed → fulfilled` **only** when the vendor (or Command) taps
**Mark as done**. If they never do, nothing advances it: `auto_acknowledge_bookings()`
(`20260801000009`) only completes `fulfilled` / `returned` rows, so the booking stays `confirmed`
indefinitely and its payout stays `held`. Since 2026-09-16 the kiosk at least tells the customer
("Your booking is confirmed. Once the vendor marks the service as done, you can finish it here."), but
nothing tells the **vendor**. Rentals have the same shape at **Hand over** (`confirmed → in_progress`).
**Fix options:** (a) a "Needs you" surfacing on the vendor dashboard for `confirmed` bookings whose
service date has passed; (b) an in-app/email notification once the service time has passed and the
booking is still `confirmed`; (c) accept — vendors are motivated by their payout.

**Option (a), drafted 2026-12-16 — the dashboard "Needs you" prompt (not yet chosen; the user decides at the C1 gate).**
Checked against the code on 2026-12-16; nothing is built.

- **What it shows.** A card on the vendor dashboard, placed beside the existing **Pending Approvals** card
  (`vendor/components/dashboard/PendingApprovalsCard/PendingApprovalsCard.tsx`), titled along the lines of
  "Mark as done", listing `confirmed` bookings whose service has ended, with a count and the first three rows.
  Each row carries the booker, offering code, date and time, and a **Mark as done** action that reuses the
  existing `fulfilB` handler (`components/layout/AppShell/useAppShell.ts:744`) and its copy in
  `lib/bookingActionCopy.ts:73`. Empty state: "All caught up!", as Pending Approvals has.
- **Which rows count as "ended".** Status is exactly `confirmed`. A booking has `endDate` and `endTime`
  (`lib/types.ts`), so "ended" compares the booking's own end, in Asia/Manila (`phToday` and the `phDayStart`
  helpers in `lib/utils.ts`), with now. Use `endDate` and `endTime`, not the schedule's window, because
  bookings no longer share their schedule's time (see the `startTime` comment in `lib/types.ts`).
  `pending`, `cancelled`, `refunded` and `in_progress` are out. Rentals still at **Hand over**
  (`in_progress`) are not covered by this option. Whether they should be is an open question for the user.
- **Not scoped to the dashboard period.** Like Pending Approvals (`useDashboardPage.ts:50`), it is a live
  queue. A period filter would hide work the vendor still has to do.
- **Data.** No schema, no RLS, no new query. `getBookings` already pages every booking for the vendor
  (`services/bookings.service.ts:74–102`), so the list is complete. The filter is a pure derivation in
  `useDashboardPage.ts`, next to `pendingCount`.
- **Components (`component-separation`).** One new presentational card, `components/dashboard/…`, plus its
  companion hook for the list and the action. The `.tsx` holds no logic and no inline styles. The card is
  rendered from `DashboardPage.tsx` beside Pending Approvals.
- **Tests, when built.** A pure function in `lib/` with unit tests for: a booking whose end equals now; one
  ending a minute later; a multi-day rental whose `endDate` is in the future; each excluded status; and a
  Manila-midnight boundary.
- **Decisions the user owns before coding.** (1) Grace period: show as soon as the end passes, or only after
  a set delay, so that a vendor who is still finishing up is not nagged. (2) Dashboard card only, or also
  a count on the **Active** filter tab. (3) Whether Hand-over rentals join the prompt.
- **Not this option.** It only surfaces work on screen. It sends nothing, so a vendor who never opens the
  dashboard is not reached. That is option (b), and it needs a trigger.

### F20 — Kiosk end-to-end with real money has not been run ⬜ TODO — **user-owned**
**Origin:** `.plans/2026-09-14-vendor-offering-photo-limit-and-kiosk-offering-cards.md` Stage 5 and
`.plans/2026-09-15-vendor-delete-error-placement-and-kiosk-payment-methods.md`, closed on 2026-09-16
after the user's **staging** testing. The user will do the real-money pass later.
**What it covers:** on production, with a real card/e-wallet: a kiosk booking paid through PayMongo
(no method list on the review step), the confirmation email, the vendor approving and marking done,
the customer finishing it at **Finish a booking**, and the payout becoming releasable. Also worth
doing on the real tablet: orientations, themes, flick-scroll, blurred-photo smoothness, the signature
pad, and a real photo upload including save-on-first-upload.

### F21 — 28 pre-existing ESLint errors across vendor ✅ DONE (closed 2026-12-17 on the user's approval) — **pre-existing, planned** — ⚠️ count re-measured 2026-10-29, see below — 🔜 baseline refresh scheduled as I3 of `.plans/2026-10-29-vendor-followups-batch-1.md` — ✅ **2026-11-16: the cleanup plan is COMPLETE — vendor lint 0/0 in 0.60.2, staging green. Re-verified 2026-12-17: `npx eslint .` in `vendor/` exits 0.**
**Origin:** `.plans/2026-09-25-vendor-password-recovery-cross-browser-fix.md` K4, found 2026-09-25 and
carried here by the user on 2026-09-25.
**Plan:** `.plans/2026-09-25-vendor-eslint-cleanup.md` (DRAFT, 2026-09-25). It has 4 stages; both decisions
were resolved 2026-09-25, and it is awaiting your approval to execute.
**What:** `npx eslint .` in `vendor/` reports **28 errors and 3 warnings in 20 files**:
- errors: 16 `react-hooks/set-state-in-effect`, 6 `@typescript-eslint/no-explicit-any`,
  2 `react/no-unescaped-entities`, and 1 each of `ban-ts-comment`, `react-hooks/purity`,
  `react-hooks/static-components` and `@next/next/no-html-link-for-pages`;
- warnings: 2 `no-unused-vars`, 1 `react-hooks/exhaustive-deps`.

The three that were in `useLoginPage.ts` were fixed under the recovery plan's K2.
**Unblocks when:** the plan's decisions are resolved and you approve it.

> ⚠️ **Re-measured 2026-10-29: the numbers above are STALE, and so are the cleanup plan's.**
> `npx eslint .` in `vendor/` now reports **29 problems — 26 errors, 3 warnings** (read from the
> summary line, not a tail), against the 28 errors / 3 warnings recorded on 2026-09-25. The item
> itself is unchanged in kind; only its size moved, and two `@typescript-eslint/no-explicit-any`
> errors were seen at the end of the run.
> **Consequence for execution:** `.plans/2026-09-25-vendor-eslint-cleanup.md` enumerates findings
> per file and stages them by rule. Re-measure and refresh that plan's counts and file list as its
> first step, or its stage checks will not match what the linter reports and a "green" stage will
> mean nothing. The error breakdown above was not re-derived here — only the totals.

### F22 — Booker and Command web reset links only work in the browser that requested them ✅ DONE — **cross-app** (booker and command on staging and production, 2026-12-18; closed on the user's instruction; `.plans/2026-12-17-f6-f22-followups.md`; callback guard not ported, D5)
**Origin:** `.plans/2026-09-25-vendor-password-recovery-cross-browser-fix.md` F1 (2026-09-25).
**What:** `booker/services/auth.service.ts:35` and `command/services/auth.service.ts:16` request the
reset through the `@supabase/ssr` browser client, which forces PKCE. The emailed `?code=` link then
works only where the verifier cookie lives. Opened in another browser or a phone's mail app, the user
gets a plain login screen with no message. Vendor had the identical bug.
**Fix direction:** port vendor's fix, one app at a time:
- `lib/supabase/recoveryRequestClient.ts` + `resetPassword` (the implicit-flow requester);
- `lib/authCodeCallback.ts` + the `codeCallback` guard in `client.ts`;
- the `pkce_verifier_missing` copy.

This also brings each app's `client.ts` back in line with vendor's (see that plan's K3).
**Unblocks when:** the user approves each app (a cross-app change; AGENTS.md approval gate).
> **Re-verified 2026-12-17 — still open.** Code: booker `services/auth.service.ts:36` and command
> `services/auth.service.ts:17` still call `resetPasswordForEmail` on the main `@supabase/ssr` browser client
> (`lib/supabase/client.ts`); vendor `services/auth.service.ts:20` alone uses `getRecoveryRequestClient()`.
> Run, local Supabase (`127.0.0.1:54321`), made-up address, nothing sent and no user touched: a reset
> request from booker and from command each left a `sb-…-auth-token-code-verifier` cookie in the browser;
> vendor's implicit requester left no verifier cookie. Probe script:
> `/tmp/claude-1000/s/460891564214/scratchpad/f22/probe.cjs`. Not checked: the emailed link itself.

### F23 — `ezzy-vendor-mobile` password reset works on the same device only ⏸ PARKED — **user decision**
**Origin:** `.plans/2026-09-25-vendor-password-recovery-cross-browser-fix.md` F2 (2026-09-25).
**What:** `useForgotPasswordForm.ts:22` requests a deep-link reset (`/reset-password`) and
`useResetPasswordForm.ts:49` calls `exchangeCodeForSession`. The PKCE verifier lives on the device
that asked, so a reset requested in the app but opened on a desktop cannot complete.
**Unblocks when:** the user decides whether a mobile-requested reset must be completable elsewhere
(e.g. on the web portal). If yes, it needs its own plan together with the mobile redirect URLs still
missing from Auth config (`architecture/portals.md:853`).

### F24 — Consider `token_hash` recovery links platform-wide ⏸ PARKED — **user decision**
**Origin:** `.plans/2026-09-25-vendor-password-recovery-cross-browser-fix.md` F3 / D2 (2026-09-25).
**What:** Supabase's documented SSR pattern is a recovery email template with
`{{ .TokenHash }}`, plus a server `/auth/confirm` route calling `verifyOtp`. The recovery template is
**project-wide**, so adopting it changes every client at once: vendor, booker, Command browser, Command
server onboarding, and vendor mobile. It also means hand-editing hosted templates on staging and prod.
Vendor chose the implicit-flow requester instead (vendor-only, no config).
**Unblocks when:** the user wants one recovery mechanism across all clients. That would be one
coordinated plan.

### F25 — Check that booker shows offering prices with centavos correctly ✅ DONE (checked 2026-10-29 — booker is correct, no change needed)
<!-- ✅ 2026-10-29 — The check this item asked for was RUN, and found nothing to fix. Every booker
     price surface formats through `fmtPeso` (`booker/lib/utils.ts:92`), which pins
     `minimumFractionDigits: 2` / `maximumFractionDigits: 2` — so "₱1,499.5" cannot render.
     Call sites read 2026-10-29: `components/explore/OfferingResultCard/OfferingResultCard.tsx:93`
     and `components/explore/OfferingPage/useOfferingPage.ts:152` (the offering page's
     `priceLabel`). Machine-verified by reading the formatter and its callers.
     ⚠️ One COSMETIC cross-app difference, deliberate and NOT a defect: booker prints
     "₱ 1,200.00" where vendor's `fmtOfferingPrice` prints "₱1,200". booker's own comment
     (`utils.ts:88`) explains why it always shows two decimals — "₱ 1,200" beside "₱ 1,200.50"
     in one column reads as a different kind of number. Do not "align" the two without a
     decision; the plan that wants them to match owns that call. -->
**Origin:** `.plans/2026-09-25-vendor-password-recovery-cross-browser-fix.md` F4, following that plan's B3 (2026-09-25).
**What:** since 2026-09-25 vendors can save prices like ₱1,499.50; before that, `parseInt` made every
price whole. Vendor's own surfaces (offering card, kiosk) now render 2 decimals via
`vendor/lib/price.ts` `fmtOfferingPrice`. Booker's displays were never checked and may show "₱1,499.5".
Payments are unaffected: both payment routes use `Math.round(price_paid * 100)`.
**Fix direction:** grep booker for price rendering and apply the same whole-peso-unchanged,
centavos-as-2-digits rule.
**Unblocks when:** the user approves a booker change.

---

## COSMETIC

### C1 — Closure option ordering on `ezzy.ph` ⬜ TODO
`/account-data-deletion/` §1 lists: *The Business and My Login → My Login Only → The Business
Only*. Reading better: the two common choices adjacent, the conditional one last —
*The Business and My Login → The Business Only → My Login Only*. Nothing is wrong as it
stands.

### C2 — Kiosk document cards at phone width ✅ DONE (2026-09-12, hardening H6 — evidence there)
**→ Unparked 2026-09-12 into `.plans/2026-09-12-vendor-kiosk-hardening.md` H6, which now owns it.**
**Origin:** bookings F15 (found 2026-09-12). **Unblocks when:** the kiosk is expected to run on
a phone. Below ~450px a long document title runs under the "Signature required" tag, and
"I have read and agree" centres and wraps (`.docHead` / `.agree` in
`vendor/components/kiosk/KioskBooking/KioskBooking.module.css`). Pre-existing; kiosks are
tablets, where neither occurs.

### C3 — `BookingsPage` never passes `onFlagged` ✅ DONE (2026-09-12, hardening H3 — evidence there)
**→ Unparked 2026-09-12 into `.plans/2026-09-12-vendor-kiosk-hardening.md` H3, which now owns it.**
**Origin:** bookings F7 (noted 2026-09-12, not parked by a decision — carried so it is not lost).
`BookingRow` / the details modal accept `onFlagged` so the caller can refetch after "Something's
wrong", but `BookingsPage` never passes it. Harmless in practice: the Realtime UPDATE patches
`status → disputed`. Only matters if Realtime is ever unavailable for bookings.

---

## DECISIONS

<!-- No item may execute while an OPEN: line remains. There are none. -->

- **One plan rather than two** (user, 2026-08-25). A split was suggested — feature follow-ups
  separate from test-coverage — because F2/F3 span two source plans and neither owns them.
  The user chose a single document; the sections above keep the separation legible.
- **L3 is a launch blocker, not a follow-up** (2026-08-25). It is a live defect in the
  onboarding flow being launched, not a deferred improvement.
- **This plan also holds the 2026-09-12 bookings/kiosk parked items** (user, 2026-09-12:
  "place them in that plan that contained things to do later"). Chosen over
  `.plans/2026-08-16-payout-deferred-followups.md`, which is scoped to payouts.

### F26 — Vendor Bookings list does not show which bookings are unpaid ⬜ TODO — options re-presented to the user 2026-10-29 as C2 of `.plans/2026-10-29-vendor-followups-batch-1.md`; still unscheduled
**Origin:** `.plans/2026-10-27-booker-v1-pre-release.md`, D1 (2026-10-29), at the user's request.
**What:** booker checkouts abandoned at PayMongo stay `pending` and unpaid, holding their slot
until someone releases them (daily routine, `architecture/booker-abandoned-checkout-cleanup.md`).
The vendor's Bookings list does not say a booking is unpaid: only `BookingDetailsModal`
(`vendor/components/bookings/BookingDetailsModal/BookingDetailsModal.tsx:191`) shows "Not paid",
and there is no unpaid filter. So a vendor cannot find these bookings without being told which
ones they are.
**Fix direction:** an "Unpaid" badge on `BookingRow` when `pricePaid > 0 && !isPaid`
(`isPaid` is already on the booking), and optionally an unpaid filter on `BookingsPage`. Vendor
only, no schema. Follow `ux-design` and `component-separation`.
**Unblocks when:** the user schedules vendor work; booker is the priority as of 2026-10-29.
Retire or shrink once kiosk checkout plan B4 expires unpaid bookings automatically.

> **Shrunk 2026-10-29 — most of this is already built, and the remaining gap is one condition.**
> The badge EXISTS: `BookingRow.tsx:77` renders a red "Not paid" chip (and
> `BookingDetailsModal.tsx:73` the same), driven by `unpaidWarning` in
> `vendor/components/bookings/BookingActions/useBookingActions.ts:99`. So the fix direction above
> ("an Unpaid badge on `BookingRow`") was written against stale knowledge — it shipped with the
> kiosk/booking hardening work. What is actually left:
>
> 1. ⬜ **`pending` is deliberately excluded from the badge**, and that is exactly this item's case.
>    The condition is `!b.isPaid && b.status !== "cancelled" && b.status !== "pending"`, and the
>    comment above it frames the warning around a vendor "about to deliver work they will not be
>    paid for" — a judgement about *fulfilment*, which `pending` has not reached. An abandoned
>    booker checkout is `pending` + unpaid + holding a slot, so it shows no chip today.
>    ⚠️ **This is a DECISION, not a bug to fix quietly.** Dropping `pending` from the exclusion
>    would badge **every** booking in the window between creation and the PayMongo webhook
>    settling `is_paid` — i.e. every honest booking, briefly — and kiosk bookings insert `pending`
>    too (F12). A narrower condition (e.g. `pending` + unpaid + older than the checkout window)
>    needs the expiry concept that kiosk checkout plan B4 owns and that B3 of
>    `.plans/2026-10-27-booker-v1-pre-release.md` parked. Resolve it before coding.
> 2. ⬜ **No unpaid filter exists** — grepped `vendor/components/bookings/BookingsPage/` for
>    `unpaid` / `isPaid` on 2026-10-29: nothing. This half is unbuilt and is the part that answers
>    "a vendor cannot find these bookings without being told which ones they are".
>
> Render/hook/style: both halves land in the existing `BookingsPage` / `BookingActions` hooks and
> their current Tailwind classes — no new component, so `component-separation` is satisfied by
> following what is there. Still vendor-only, still no schema.

---

### F27 — Local Supabase Auth enforces no password policy ⏸ PARKED — deferred by the user 2026-11-15
**Origin:** F4 of `.plans/2026-11-15-vendor-kyc-filename-validation.md` (deferred there to this
holding document, at the user's request, 2026-11-15).
**What:** staging and production refuse weak and leaked passwords at `auth.admin.createUser`
(booker pre-release plan B2-e). The local stack does not: a 2026-11-15 probe created users with
`pass1234` and with a 5-character password, below `config.toml`'s own minimum of 6. So
password-policy behaviour — such as vendor B3's "known data leak" message — can only be seen on
staging, never locally.
**Fix direction:** set the local `[auth]` password settings in `backbone/supabase/config.toml` to
match staging (minimum length 8 and, if the local CLI supports it, leaked-password protection),
then restart local Supabase. ⚠️ Changes shared config and needs a local Auth restart, so it is
the user's call. Check first whether the admin API honours the setting locally at all (the probe
suggests even the minimum is ignored on that path).
**Unblocks when:** the user schedules it. Until then, test password-policy behaviour on staging.

> **2026-11-16 — re-confirmed by the user: test on staging only.** The user saw `pass1234` accepted
> on local signup and asked whether the vendor fix had been undone. It had not: B3/I2's code is
> intact and unchanged since `67f7525`, and local Auth simply never refuses the password
> (`minimum_password_length = 6`, `password_requirements = ""`, no leaked-password check). Staging and
> production refuse it (KYC plan S5/P4). The user chose to keep this parked (option 1 of 3; the
> others were matching local to staging, or adding a leaked-password check inside vendor).

---

## Execution order

1. **L2** — migrations to staging. Everything else that touches a live environment needs this.
2. **L1** — the full closure pass. Highest information value per minute spent.
3. ~~**L3**~~ — ✅ done elsewhere 2026-10-01; nothing to execute. An email actually arriving is
   still only provable live, so fold that observation into L1's pass rather than planning work.
4. **F3** — diagnose before touching any baseline.
5. **F3 follow-through** — re-record the `login-*` baselines once the drift is understood.
6. **F1** — whenever the Play submission is next touched.
7. **F2** — its own piece of work; the vendor suite is 112 committed baselines (vendor `AGENTS.md`,
   2026-10-15), so this is not small. The "123 tests" figure was the 2026-08-25 count.
8. **C1** — any time.
9. **F5, F7, F9, F10, F11, C2, C3** — scheduled 2026-09-12 in `.plans/2026-09-12-vendor-kiosk-hardening.md` (see that plan's execution order).
   **F6, F8, F12, F15–F19** remain unscheduled; each waits on its own unblock condition. **F20** is the user's real-money pass, whenever they run it. **F26** (added 2026-10-29, shrunk the same day) is unscheduled, vendor-only, and its `pending` half is a decision before it is code. **F21–F24** are unscheduled: F21 needs its own plan (and that plan's counts re-measured first); F22 is cross-app and needs approval; F23 and F24 wait on your decisions.
   ~~F4~~, ~~F13~~, ~~F14~~, ~~F25~~ and ~~L3~~ were closed on 2026-10-29 — see the Status line and each item.

   **Cheapest surviving work, measured 2026-10-29** (all vendor-only, no schema, no live environment):
   **F18 (c)** — one sentence of copy, no query → **F26** part 2, the unpaid filter (part 1 is a
   decision first) → **F6** — one service-side `version` bump → **F17 (a)** — delete the matching
   `new_booking` rows on rollback. **F22** is the largest real user impact left in this plan (a
   booker or Command user opening a reset link on another device gets a blank login screen), but it
   is cross-app and gated on your approval per app.
   *(Original note, 2026-09-12:)* **F5–F14, C2, C3** (added 2026-09-12) — unscheduled; each waits on its own unblock condition.
   Cheapest if ever wanted: **F7** (one line) → **F5a** (eligibility rule + test) → **F9**
   (prop on a shared component) → **F6** (service-side version bump) → **F11** → **F10**
   (diagnosis). **F8** and **F12** each need their own plan.

**F2 and F3 are independent of L1–L3** and can start whenever; they need no live environment
beyond a dev server.

---

## Verification

| Item | How | Kind |
|---|---|---|
| L1 | The full pass described above, on a running stack | **live only** |
| L2 | `supabase migration list --linked`; re-run the RLS role checks against staging | live only |
| ~~L3~~ | ✅ 2026-10-29, machine: the trigger and its migration read; the browser-client insert is gone. An email actually arriving is **still unverified** — fold it into L1 | both |
| F1 | The URL resolves 200 and is saved in the Data safety form | manual |
| F2 | A `pilot.spec.ts` exists and passes; snapshots committed. Re-verified absent 2026-10-29 (`find` for `*.png` under `command/visual-tests/` → nothing) | machine |
| F3 | `npx playwright test` in `vendor` exits 0 — **read the summary line and the exit code, never the tail** | machine |
| F21 | `npx eslint .` in `vendor/` reports 0 problems. ⚠️ Baseline re-measured 2026-10-29: **29 problems (26 errors, 3 warnings)**, read from the summary line — not the 28/3 recorded on 2026-09-25 | machine |
| C1 | Visual check of §1 | manual |
| F5 | `kioskEligibility.test.ts` case for a ₱0 offering; launcher names the reason | machine |
| F6 | Editing a written document's body increments `version`; a new acknowledgement snapshots it | machine + DB |
| F7 | Forced `approveBooking` failure → status back to pending **and** Approve enabled again (row and modal) | browser |
| F8 | Per its future plan; mobile device checks. ⚠️ The 2026-10-29 shrink was a listing + grep only — **nothing was run on a device or a build** | device |
| F9 | Search inputs expose a real accessible name (`getByRole("textbox", { name })`) | machine |
| F10 | `ui-gallery?mode=bookings` logs no hydration error in a Playwright run | machine |
| F11 | A signature captured on a dark-themed kiosk stores dark ink on white | device |
| F12 | Decided per its own plan | — |
| ~~F13~~ / ~~F14~~ | ✖ closed 2026-10-29 — nothing to verify. F14's only check, `MAX_PHOTOS = 1`, was read at `offeringAttachments.service.ts:30` | machine |
| ~~F25~~ | ✅ 2026-10-29, machine: `fmtPeso` (`booker/lib/utils.ts:92`) pins two decimals, and both offering-price call sites go through it | machine |
| F26 | **Part 1 is a decision, not a check** — what `pending` + unpaid should show, given every honest booking is `pending` until the webhook settles. Once decided: that booking shows the badge in the list; a paid one, a ₱0 one and a cancelled one do not. **Part 2:** the unpaid filter returns exactly those rows | browser |
| C2 | Kiosk agreements step at 400px: no overlap, label on one line | browser |
| C3 | After "Something's wrong" with Realtime disabled, the row shows the new status | browser |

⚠️ **The F3 verification note is not pedantry.** During the account-deletion plan this suite
was twice reported as green from a tail of the output that read `123 passed`, while the real
summary was `29 failed / 123 passed` thirty lines above. Both reports were wrong.
