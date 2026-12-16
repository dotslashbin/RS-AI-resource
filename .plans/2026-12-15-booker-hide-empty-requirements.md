# Booker — hide empty requirements, and two small booker copy/date fixes

**Date:** 2026-12-15
**App / scope:** booker/ web only — frontend only (no backbone/, no migration, no schema, no RLS, no env, no vendor/command change)
**Status:** COMPLETE (closed 2026-12-16 by the user's decision) — I1–I3 and F1 ✅; F2 ✖ aborted by the user; T.6 ⏸ parked and closed with it parked. Release: staging ✅ (S1 confirmed by the user, S2 T.1–T.5 run 2026-12-15) · production: none (user instruction 2026-12-15, out of scope).
**TAOCP:** none applicable — UI rendering, copy and a date format only
**Release:** staging only. Production is out of scope by the user's instruction (2026-12-15): "we are not going to be testing it on production, so skip that." Recorded as a dated decision, not a silent omission of plan-authoring §12.

> One-line framing: stop showing an empty "0 of 0 required" step, and fix two small booker display bugs the user asked to bring into this round. Nothing that needs a migration or another app.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** I# = Important item, D# = Decision, F# = Finding, S# = staging release step. Numbers are plan-local. Cross-plan references are qualified by plan (e.g. "booker-followups F3").

---

## Scope

**In scope:**
- The booker wizard's step 2 ("Upload Requirements") when the offering has no requirements, or no required ones (I1).
- A free (₱0) booking's timeline copy (I2, from `.plans/2026-11-04-booker-followups.md` F3).
- Dates on the Activity "Up next" card showing one day early in a browser behind UTC (I3, from `ISSUES.md` ISS-04).

**Out of scope (and why):**
- Removing the Documents step, renumbering steps, and the free-draft step dots (`booker-followups` F2) — the draft-step change is its own plan (D1 b). It is also where `ISSUES.md` ISS-05 (resume card after a failed booking) goes, since both touch the saved draft.
- `booker-followups` F1 (`npm run lint`, 18 pre-existing problems) — several hook-level changes that need tests. Its own plan.
- `booker-followups` F4 (dates and slots follow the browser's time zone) — a wide audit of `new Date(<plain date>)` and slot filtering. Its own plan.
- `booker-followups` F5 and `ISSUES.md` ISS-07, ISS-09, ISS-10 — need a migration, a data action, or work in another app. Excluded per the user's instruction (2026-12-15).
- Production release.

## Findings (reverse-engineering, read-only, 2026-12-15)

- **F1 — the bar is pure display.** [code] `booker/components/booking/steps/Step4Documents/Step4Documents.tsx:26-34` renders it; counts come from `useStep4Documents.ts:17-19` (`reqRequired`, `selectedCount`, `selectedPct`). The heading, subtitle and footer lines (`Step4Documents.tsx` top and bottom) render regardless.
- **F2 — step 2 always exists.** [code] `booker/lib/constants.ts:113` `WIZARD_STEPS = ["Schedule", "Documents", "Review", "Pay"]`; `useBookingWizard.ts:34` removes only "Pay" for free. `BookingWizard.tsx:94` renders step 2 unconditionally.
- **F3 — zero required docs already passes.** [code] `useBookingWizard.ts:166` `allDocsUploaded = requiredDocs.length === 0 || …`; `canNext` at `:190` lets step 2 through.
- **F4 — "0 of 0" also appears with optional-only items.** [code] `reqRequired` counts only required items, while `reqs` lists all of them.
- **F5 — step numbers are positional.** [code] `BookingWizard.tsx:94,103,115` and `useBookingWizard.ts:190` compare `step` to literals; the saved draft stores `step` (`WIZARD_DRAFT_KEY`); `InProgressCard.tsx:48` maps it to `WIZARD_STEPS`. Removing step 2 would renumber later steps and change what saved drafts mean. This is why the step removal is out of this plan.
- **F6 — free timeline copy.** [code] `booker/lib/bookingTimeline.ts:36` `Completed: "Closed — payment released to vendor"` applies to every booking. `isFree()` is in `booker/lib/payments.ts:26`.
- **F7 — Up next date shifts a day behind UTC.** [code] `booker/components/activity/UpNextCard/UpNextCard.tsx:50` renders `fmtDate(booking.bookedDate)`. `booker/lib/utils.ts:31-33` `fmtDate` does `new Date(iso).toLocaleDateString("en-PH", …)`. A plain date such as `2026-12-07` parses as UTC midnight, then formats in the browser's zone (EST shows Dec 6). Found in `ISSUES.md` ISS-04 [run]; cause confirmed here [code].
  - `fmtDate` is shared, so the fix touches every caller. Callers are listed under I3 before any change.

## Decisions

- D1 — When an offering has **no requirements at all**, what does step 2 show?
  - **→ (a) Keep step 2 and hide its whole body** (bar, heading, subtitle and footer lines) when there are no requirements; the step has only Back/Next. Resolved 2026-12-15 by the user ("go with your suggestions").
  - (b) Skipping the Documents step is a separate plan (renumbers steps; touches the stepper, InProgressCard and saved drafts; to be paired with `booker-followups` F2 and ISS-05).

- D2 — Which condition hides the "0 of 0 required selected" bar?
  - **→ (a) Hide when there are no required items.** Optional-only offerings keep their optional list, without the bar. Resolved 2026-12-15 by the user ("go with your suggestions").

- D3 — Which items come into this plan? (decided 2026-12-15)
  - **→ I1, I2 and I3 in; everything else out**, as listed under Scope.

## Important

### I1 — Hide step 2's body when there are no requirements, and the bar when there are no required ones  ✅ DONE (2026-12-15) — F1 fixed; T.3–T.5 pass locally. — code built; machine-verified (`tsc` exit 0, eslint exit 0). Local manual checks (below): no-requirements step hides the body ✅, required step keeps the bar ✅. Left open by F1: the empty card shell still shows on the no-requirements step. Optional-only case passed locally (T.5), with the test offering reverted.
**File:** `booker/components/booking/steps/Step4Documents/Step4Documents.tsx` (render); `booker/components/booking/steps/Step4Documents/useStep4Documents.ts` (conditions).
**Gap:** F1–F4 above.
**Fix approach:**
- The hook returns two booleans: `hasRequirements = reqs.length > 0` and `hasRequired = reqRequired.length > 0`.
- The `.tsx` returns nothing for the body when `!hasRequirements`, and wraps the bar in `{hasRequired && (…)}`.
- Keep the hook as the only place that decides the conditions. No `useState`, no `useEffect`, no new inline style. The render layer stays pure (component-separation).
- Navigation is unchanged: `allDocsUploaded` already passes with zero required, so Next still works.
**Verification:**
- Machine: `tsc --noEmit`; `npm run lint` with no new findings in the touched files (count stays at the pre-existing 18); `npm test` covering the two booleans (the hook's test, if a hook test pattern exists for `useStep4Documents`; otherwise a pure test of the condition helper).
- Live (needs a browser, not in this plan's machine checks): step 2 for a no-requirement offering shows nothing but Back/Next; a required-item offering shows the bar as before; an optional-only offering shows the optional list and no bar.

### I2 — A free booking's timeline says "payment released to vendor"  ✅ DONE (2026-12-15) — `bookingTimeline` takes an optional `free` flag, passed as `isFree(booking)` from `useBookingDetailModal.ts`. Machine-verified: new test in `lib/bookingDetail.test.ts` (6/6 pass); `npm test` 404/404; eslint and tsc clean. Visual baseline refresh and live check in S2.
**Source:** `.plans/2026-11-04-booker-followups.md` F3.
**File:** `booker/lib/bookingTimeline.ts:36` (the `Completed` note) and its caller.
**Fix approach:** a free variant of the closing note ("Closed"), chosen by `isFree()` (`booker/lib/payments.ts:26`) on the booking passed in. Paid bookings keep the current text. The `NOTES` map stays keyed by label; the free branch is one lookup, not a second map.
**Verification:**
- Machine: a unit test in `lib/bookingTimeline.test.ts` (or beside it) asserting the free and paid text; `npm test`.
- Live: the booking-detail modal for a free booking shows "Closed" (the `bookingdetailfree-*` visual baselines will change and need a deliberate refresh, not a blanket regenerate).

### I3 — Up next shows a booking one day early behind UTC  ✅ DONE (2026-12-15) — `fmtDate` formats plain `YYYY-MM-DD` dates in UTC, not Manila (see deviation below). Machine-verified: new `lib/utils.test.ts` passes under `TZ=America/New_York`, `Asia/Manila` and `Pacific/Honolulu`; the old code gives "Dec 6, 2026" for `2026-12-07` in New York, so the test fails without the fix. `npm test` 404/404. Live check in S2.

**Deviation (2026-12-15, recorded at execution):** the fix formats in UTC, not `Asia/Manila`. A plain date parses as UTC midnight, so UTC formatting shows the stored day in every zone. Manila formatting would also move the timestamp callers (`createdAt`, status-log times, print date), which this plan did not intend. Timestamps keep the viewer's zone.

**Caller audit (2026-12-15, grep `fmtDate(`, 14 call sites):**
- Plain booked date (`bookedDate`, `YYYY-MM-DD`, `services/bookings.service.ts:11`), now the stored day: `NeedsYouCard.tsx:63`, `BookingDetailModal.tsx:101`, `BookingList.tsx:100`, `useBookAgainCard.ts:19`, `PaymentMonthGroup.tsx:53`, `UpNextCard.tsx:50`, `PaymentsPrintView.tsx:65`, `PaymentReceipt.tsx:60`.
- Timestamp, unchanged (viewer's zone): `PaymentMonthGroup.tsx:44`, `BookingDetailModal.tsx:89` (status-log `at`), `PaymentsPrintView.tsx:64` (`createdAt`), `PaymentsPrintView.tsx:77` (`new Date().toISOString()`), `PaymentReceipt.tsx:56` (`createdAt`).
**Source:** `ISSUES.md` ISS-04.
**File:** `booker/lib/utils.ts:31-33` (`fmtDate`).
**Fix approach:** format a plain `YYYY-MM-DD` booked date in `Asia/Manila` (the zone `lib/manila.ts` already uses elsewhere), so the calendar date shown is the stored date for every viewer. Before changing it:
- **Audit every caller of `fmtDate`** (grep `fmtDate(`) and list them here. Each one either gains the Manila date (intended) or shows a time-stamp date that the change would also move. Any caller that must keep the viewer's local date is a stop-and-ask, not a silent change.
- Keep the change to `fmtDate`; do not add a second formatter. Slot filtering against the device clock is `booker-followups` F4, out of scope.
**Verification:**
- Machine: a unit test for `fmtDate` run with `TZ=America/New_York` (and `TZ=Asia/Manila`) asserting `2026-12-07` renders as Dec 7, 2026; `npm test`.
- Live: Activity "Up next" for a booking dated 2026-12-07 shows Dec 7 in a non-Manila browser (Playwright `timezoneId`).

## Findings from the 2026-12-15 review and manual checks

- **F1 — The empty card shell still shows on a no-requirements step.** ✅ DONE (2026-12-15). `useBookingWizard.ts` returns `documentStepEmpty` (step 2 with no requirements); `BookingWizard.tsx` drops the `db-card p-6` class when it is true. Verified: tsc 0, eslint 0, `npm test` 404/404; live check on E2E Free Consult shows no card (DOM probe and screenshot `f1-step2-empty-fixed.png`), required-item Cooking class keeps its card and bar (`f1-required-kept.png`); full visual suite 232/232. Note: the first live check still showed the box because the browser's service worker had cached the old bundle; clearing it fixed the check. (found 2026-12-15, `sim-manual-test` T.3, screenshot `wizard-step2-e2e.png`). `BookingWizard.tsx:74` wraps every step in `<div className="db-card p-6">`. I1 hides the step's content, so an empty rounded box remains above Back/Next. **Fix direction (applied 2026-12-15 as `documentStepEmpty`):** render the shell only when the step has content, or have the wizard ask the step whether it renders (e.g. skip the shell on step 2 when there are no requirements). It touches the wizard's shell, so it needs a decision. Surface it before changing.
- **F2 — The optional-only subtitle says "required".** ✖ ABORTED (2026-12-16). Reason: the user chose to skip it. With only optional items, `Step4Documents.tsx` still reads "Submit the required documents for your …". Copy-only; reopen as a new item if the wording matters later.

## Manual local checks — 2026-12-15 (`sim-manual-test`, instructions mode, local only)

Run on the local stack (booker dev server on 3002, stopped after the run; browser stopped). Signed in as `sim-test-1@example.com`, a test booker created on 2026-12-15 through the sign-up form. One test booking created (E2E Free Consult, 2026-12-16 11:00, pending, ₱0). No other writes. Evidence in the session scratchpad screenshots.

| # | Item | Result | Evidence |
|---|---|---|---|
| T.1 | I3 — Up next date | ✅ | Activity → Up next shows "Dec 16, 2026", the stored `booked_date` (`activity-upnext.png`). |
| T.2 | I2 — free detail note; I3 — detail date | ✅ | Booking detail: Completed step "Closed"; "Dec 16, 2026 · 11:00 AM" (`booking-detail-free.png`). |
| T.3 | I1 — no-requirements step 2 | ✅ (after F1) | E2E Free Consult (no requirements): no heading, no bar, no upload list ✅; the empty card shell remains — F1 (`wizard-step2-e2e.png`). |
| T.4 | I1 — required item keeps the bar | ✅ | Cooking class (1 required): "0 of 1 required selected", 0%, upload row, Next disabled (`wizard-step2-required.png`). Booking not confirmed. |
| T.5 | I1 — optional-only, no bar | ✅ | Local offering E2E Free Consult temporarily set to one optional requirement (direct local SQL, reversed afterwards to `[]`). Step 2: no "required selected" bar; Optional row with badge; Next enabled; subtitle still says "required" (F2). Booking not confirmed (`t5-optional-only.png`). |
| T.6 | I2 — paid note unchanged | ⏸ | Needs a paid booking. Creating one goes through PayMongo checkout, which cannot settle on localhost. The paid text is covered by the unit test in `lib/bookingDetail.test.ts`. |

**T.5 setup and revert:** E2E Free Consult (`e2e00000-0000-0000-0000-000000000001`) requirements set to one optional item, then reset to `[]` (confirmed by SQL). Booker dev server and browser restarted for this check and stopped again; ports free.

**Test data left:** user `sim-test-1@example.com` (auth id not recorded here; created 2026-12-15 20:27 UTC); booking `584315bb-3857-4878-902a-357319e82e74` (E2E Free Consult, 2026-12-16, pending). `sim-test-2` was not created (the second sign-up attempt failed on the form). Remove with the user's go-ahead.

**Stopped:** booker dev server (port 3002, pid 1365730) and the Chromium on CDP port 9222 (pid 1368677), both started for this run; ports confirmed free.

## Execution order

1. I1 — the smallest, most visible change. Its own commit-ready diff.
2. I2 — independent of I1.
3. I3 — run the caller audit first, record it in this plan, then change `fmtDate`.
4. Staging release (below).

Each item is a separate stage in the run so the user can check it; one stage at a time unless the user says otherwise (AGENTS.md → Execution Cadence).

## Release

### Staging (production untouched)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | Deploy booker to staging (version bump per booker's release convention) | ✅ 2026-12-16 — confirmed by the user; staging shows the change (T.3, T.5 on staging) |
| S2 | 👤 + 🤖 | Check on staging: I1 (no-requirement offering → no body; required offering → bar unchanged; optional-only → list, no bar); I2 (free booking → "Closed"); I3 (Up next date matches the stored date) | ✅ 2026-12-15 — T.1–T.5 pass on staging (below); T.6 ⏸ |

**Staging checks — 2026-12-15 (`sim-manual-test`, instructions mode, hosted staging, run by the agent in the user's open browser)**

The user approved these runs on staging. The booker was signed in as a test account created on staging, `sim-staging-booker@example.com` (sign-up form, 2026-12-15). The vendor was signed in by the user as Maria (Citywide Sports Center), and the agent drove that session. Every staging write is listed under "Test data left on staging".

| # | Item | Result | Evidence |
|---|---|---|---|
| T.1 | I3 — Up next date | ✅ | Activity → Up next: "Dec 16, 2026" for the Pickleball lesson (`stg-t1-activity.png`). |
| T.2 | I2 — free detail note | ✅ | Vendor approved and marked done; booker confirmed "Yes, all done". Detail timeline: "Completed · Closed", price Free, no payment-released wording (`stg-t2-detail.png`). |
| T.3 | I1 — no-requirements step 2 | ✅ | "Intro Lesson on Pickleball" (no requirements): step 2 shows no heading, bar or card (`stg-step2-nreq.png`). |
| T.4 | I1 — required item keeps the bar | ✅ | "Consultation" (one required ID): "0 of 1 required selected", 0%, upload row, Next disabled (`stg-t4-consultation.png`). Draft only, no booking. |
| T.5 | I1 — optional-only, no bar | ✅ | Pickleball temporarily set to "Valid ID — Optional" in the vendor app. Booker step 2: "Valid ID Optional" row, no bar (`stg-t5b-pickleball.png` / `stg-t5b.png`). Reverted afterwards: the requirement was removed and saved, and the vendor card shows no requirements. |
| T.6 | I2 — paid note unchanged | ⏸ | Still needs a paid booking with PayMongo. Not attempted on staging. |

Notes from the run:
- A first booker check showed a blank step 2 for the optional-only offering. The cause was stale data in the booker session, not the change. A service-worker and cache clear, then a reload, showed the expected result.
- Staging's footer read `v0.36.1` throughout, so the build that holds this change is not confirmed by version. The behaviour above shows the change is live on staging. S1 is still the user's to confirm.
- F2 is confirmed on staging: the optional-only step still reads "Submit the required documents for your Intro Lesson on Pickleball." Not fixed here.

**Test data left on staging:**
- User `sim-staging-booker@example.com` (booker account, created on staging 2026-12-15). Password stored in a scratch file only: `/tmp/claude-1000/s/631611822113/scratchpad/steps/stg_signup.cjs`, which the user asked to keep. Move it to a password manager.
- One booking, "Intro Lesson on Pickleball", Citywide Sports Center, 2026-12-16 13:00–14:00, free, now Completed. Its id was not recorded.
- Offering "Intro Lesson on Pickleball" (Citywide Sports Center): requirements were added and then removed, and the test left the requirement list as it was.

⛔ Staging checks green before the plan is closed. No production step (user instruction, 2026-12-15). Staging checks are green apart from T.6, and the user closed the plan on 2026-12-16 with T.6 parked (PayMongo). **Unblock T.6 later:** an approved paid test booking on staging, or a decision that the unit test is enough.

## Verification

- **Machine-verifiable:** `tsc`, lint (no new findings), `npm test` for the new unit tests, and the visual suite for the affected baselines (Step 4, the free booking detail). Baselines are refreshed only where the change is intended.
- **Needs a live environment:** the five staging checks in S2.
- **Visual suite, 2026-12-15 (`npm run test:visual`, machine clock EST):** 194 passed, **38 failed**. All 38 are in `visual-tests/pilot.spec.ts` (ui-gallery modes). The same spec on a clean HEAD copy passes 154/154, so the failures come from this change. Sampled diffs are date text only: `upnext-light` and `card-light` show the fixture booking `2026-04-12` (or `2026-04-11`) now rendered as the stored day, where the baseline showed it one day early. `bookingdetailfree-light` shows the intended "Closed" note (I2). The other 36 were not inspected image by image. Pixel counts are small (about 800–1,400 px, under 1% of the image). **Baselines updated 2026-12-15 by the user's instruction, scoped to `pilot.spec.ts`:** `npx playwright test visual-tests/pilot.spec.ts --update-snapshots` gave 154/154 passed; 38 PNGs changed under `visual-tests/pilot.spec.ts-snapshots/`, and no other file was touched.

## Follow-up plans this round creates (not started)

- **Wizard draft and step list:** D1 (b) skipping the Documents step, `booker-followups` F2 (free draft dots), `ISSUES.md` ISS-05 (resume card after a failed booking). One plan, since all three touch the saved draft.
- **Lint:** `booker-followups` F1.
- **Time zone audit:** `booker-followups` F4.

## Docs

**Docs:** `architecture/booking-flow.md` — Step 4 now says what the step shows in each of the three cases, and "Free offerings" records the Closed timeline note (I2) and the UTC rule for plain booking dates (I3). `architecture/conventions.md` was checked and has no date section, so it is unchanged.
