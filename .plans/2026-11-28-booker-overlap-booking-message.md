# Booker — say why a booking was refused when the customer already holds that time

**Date:** 2026-11-28
**App / scope:** booker/ only — `services/bookings.service.ts`, `components/booking/BookingWizard/useBookingWizard.ts` (incl. the B2 date-mode fix found in stage 2), the three booking summaries for I5 (F9), one new pure helper in `lib/` with its unit test; docs in `architecture/schema.md`. No `backbone/` migration, no vendor/command/affiliate change.
**Owner:** the user (sole owner; not assigned to anyone else)
**Status:** COMPLETE (2026-11-29) — release: staging ✅ · production ✅ v0.33.2 live (P3 scripted checks ⏸ — user spot-checked and agreed to close, 2026-11-29)
**TAOCP:** none applicable — error classification and message copy only; no sort, search, hash or numeric routine. (The deferred held-slot marking, DF1, would be a short sequential scan; see DF1.)

> Fixes ISS-01, ISS-02 and ISS-03 (`ISSUES.md`). A customer who tries to book a time they already hold
> is told "Booking failed. Please try again." — an instruction that can never work. Replace it with a
> message that says what happened and where to look, and leave a trace for any other unexplained refusal.
> Optimise for: smallest booker-only change, releasable on its own, independent of the affiliate work.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = Blocker, I# = Important, D# = Decision, F# = Finding, DF# = Deferred,
> R# = read-only pre-check, L# = local manual check (agent, `/sim-manual-test`), U# = local end-to-end check
> run by the agent with the seeded accounts, reported to the user for approval (before staging), S# = staging release step / staging check,
> P# = production release step. Numbers are plan-local — qualify cross-plan refs by app or plan
> (e.g. "payment-lifecycle B4"). ISS-## refers to the root `ISSUES.md`.

---

## ▶ RESUME HERE (updated 2026-11-29, plan CLOSED)
- **Closed 2026-11-29.** Shipped: booker **v0.33.2** (`0154d80`) on staging and production — B1 overlap message, I1
  logging, I2 comment, I3 tests, B2 date-granular booking fix, I5 date-only summaries. Docs: `architecture/schema.md`,
  `architecture/auth-and-roles.md`, `ISSUES.md`.
- **Left with the user:** close ISS-01–03 and ISS-06 in `ISSUES.md`; the P3 scripted production checks were not run
  (⏸, user agreed); staging still shows the version badge (`NEXT_SHOW_VERSION` on staging's Vercel environment, not
  this plan); test data on staging and local (listed below); F10 (admins need `member` to use booker).
- **Deferred, not lost:** DF1 (mark held slots in the pickers), DF2 (an errcode/hint for the overlap exceptions).

---

## Background — what is established

Root cause **confirmed 2026-11-28** (ISS-01 in `ISSUES.md` carries the full evidence):

- The toast "Booking failed. Please try again." fires only when the `bookings` INSERT fails, before any
  PayMongo call (`useBookingWizard.ts:219-232`). A PayMongo failure shows a different toast (`:340-346`).
- `createBooking` maps every insert error other than 23505 and "fully booked" to `"error"`
  (`bookings.service.ts:68-71`) and discards the code and message.
- `check_booking_placement()` refuses a booking that overlaps one the same customer already holds on the
  same schedule: `'You already have a booking that overlaps this time'` / `'…overlaps those dates'`
  (`backbone/supabase/migrations/20260828000001_schedule_window_minutes_expand.sql:393, :433`). It runs
  before the unique index, so an **active** booking on the identical slot gives this message, not 23505.
- Slot availability counts everyone's bookings anonymously (`services/schedules.service.ts:289, :387-402`),
  so on a schedule with capacity ≥ 2 a slot the customer holds still looks open.
- Reproduced locally (`/sim-manual-test`, 2026-11-28) and confirmed against production data: the tester
  held a free 09:00 booking for 2026-11-30 (capacity 30), the price was raised, and they tried 09:00 again.
- The free-to-paid change was incidental; any second booking of a held time fails the same way. A
  non-overlapping time books normally (production shows a booker holding 09:00 and 12:00 the same day).

---

## BLOCKERS

### B1 — Recognise the overlap refusal and say what happened (ISS-01)  ✅ DONE (local + staging S4, 2026-11-29)
✅ built (2026-11-29, stage 1) — tsc clean; `npm test` 362/362 incl. 8 new; lint 18 problems before and after, none new; build ok; `test:visual` 216/216. Runtime ✅ (2026-11-29) — runtime-verified locally: L.1–L.3, L.7, U.3, U.6, U.7 (both wordings, Pay and Confirm, phone width, both themes). Staging S4 ✅ 2026-11-29.
**Files:** `booker/services/bookings.service.ts:32` (result type), `:68-71` (error mapping);
`booker/components/booking/BookingWizard/useBookingWizard.ts:219-232` (toasts); new
`booker/lib/bookingInsertError.ts` + `booker/lib/bookingInsertError.test.ts`.

The overlap refusal currently falls through to `"error"` → "Booking failed. Please try again."

**Fix approach (D1 = message match, no migration):**
1. New pure helper `classifyInsertError(err: { code?: string; message?: string }):
   "already_booked" | "full" | "overlap" | "error"` in `lib/bookingInsertError.ts`, moving the existing
   two checks out of `bookings.service.ts:69-70` **in the same order**: `code === "23505"` → `already_booked`;
   message includes `"fully booked"` → `full`; message includes
   `"You already have a booking that overlaps"` → `overlap` (covers both the "this time" and "those dates"
   variants); anything else → `error`. A comment names the two trigger lines it depends on and that the
   wording is string-matched, like the existing "fully booked" match (`architecture/schema.md:759`).
   - *Why a helper:* booker's unit tests run only over `lib/**/*.test.ts` with no Supabase client, and the
     service imports the browser client. Same pattern as `lib/bookerActions.ts` / `lib/payments.ts`. Only
     the classification moves; the service keeps the insert.
2. `CreateBookingResult` gains `"overlap"` (keeping `not_signed_in` and `unreachable`, which are decided
   before the insert); inside `if (error)` only, `createBooking` returns `classifyInsertError(error)`.
   The helper has no imports; its test imports it as `./bookingInsertError.ts` (the `.ts` extension that
   `node --test --experimental-strip-types` needs, as in `lib/payments.test.ts:15`).
3. Wizard (`useBookingWizard.ts`, after the `already_booked` branch): `overlap` shows (D3, amended 2026-11-28)
   - time-based: **"You already have a booking at this time. You can find it in Activity."**
   - day-based (`dateGranular`): **"You already have a booking on these dates. You can find it in Activity."**
   No "cancel": cancelling does not free the same slot for this customer (`bookings_no_duplicate`, see
   RESUME HERE), so the retry would end at "You've already booked this slot." — a second dead end.
   The hook already holds `dateGranular`; choose the wording there, not by matching the two DB variants.
   Same `toast.error` call and duration as its neighbours; `setIsSubmitting(false)` and the early return are
   unchanged, so the customer stays on the step and can go Back to pick another time.

**Component separation:** no component or render change. The toast lives in the existing hook
(`useBookingWizard.ts`), which is already the controller for `BookingWizard.tsx`; the new helper is pure.
**UX (`.claude/skills/ux-design/SKILL.md`):** error-state copy only. Says what happened and what to do next,
no blame, Canadian English, fits the existing toast width (check at phone width in L-checks).
**Not changed:** the database refusal itself (deliberate), the other toasts, PayMongo handling.

### B2 — Date-granular bookings could not be submitted (F6)  ✅ DONE (local + staging S4.4, 2026-11-29)
**File:** `booker/components/booking/BookingWizard/useBookingWizard.ts` `handleSelectTime` (now :164-171), caller
`components/booking/steps/Step3Schedule/Step3Schedule.tsx:51-55` (`pickDay` calls `onSelectDate(d)` then `onSelectTime("")`).
`handleSelectDate` resolves the day's schedule; the `onSelectTime("")` straight after it overwrote `selectedSchedule`
with `resolveScheduleForTime(…, "")` = null, so `confirmBooking()` returned early: **Confirm/Pay did nothing, no
request, no message**, for every day/week/month offering. Pre-existing since the 2026-10-03 K1 fix (both lines older).
**Fix (2026-11-29, under the user's stage 3 instruction):** `if (dateGranular) return` at the top of `handleSelectTime`, with a
comment. Smallest change: the date mode has no time, `handleSelectDate` already resets quantity, and the time
mode is untouched. Not changed: `Step3Schedule` (its reset is right for the time mode).
✅ DONE (2026-11-29) — controlled proof on local: with the line removed (service-worker caches cleared), booking
2026-12-16 on the day offering made **no row**; with it restored, the same booking was created. L.3 then green.
Machine checks re-run after it: tsc clean, `npm test` 362/362, lint 18 (unchanged), `test:visual` 216/216. No unit test:
the hook has no test harness in this repo (unit tests are `lib/` only); covered by L.3 and staging S4.4.

## IMPORTANT

### I1 — Log unmapped insert refusals (ISS-02)  ✅ DONE (local + staging S4.6, 2026-11-29)
✅ built (2026-11-29, stage 1) — tsc clean; `npm test` 362/362 incl. 8 new; lint 18 problems before and after, none new; build ok; `test:visual` 216/216. Runtime ✅ (2026-11-29) — runtime-verified locally: L.6 logged `{code: P0001, message: "Start time 12:00:00 is not one of this schedule's slots"}` only; U.8 no log for mapped refusals.
**File:** `booker/services/bookings.service.ts:68-71`
An unrecognised refusal leaves no trace on the client; diagnosing one needs hosted Postgres logs.
**Fix approach:** when `classifyInsertError` returns `"error"`, `console.error("[createBooking] insert refused",
{ code: error.code, message: error.message })` before returning. **Code and message only** — never
`details` or the request body (a 23505 `details` carries key values; it is mapped anyway, but the rule keeps
the log free of row data). Booker has no client telemetry, so this only helps when someone has devtools
open (a tester, a reproduction); production diagnosis still relies on Supabase logs. Stated as a limit, not
a gap to fill here.

### I2 — Correct the wizard comment about same-slot retries (ISS-03)  ✅ DONE (2026-11-29, stage 1) — tsc clean; `npm test` 362/362 incl. 8 new; lint 18 problems before and after, none new; build ok; `test:visual` 216/216.
**File:** `booker/components/booking/BookingWizard/useBookingWizard.ts:318-320`
The comment says a retry from the Pay step "would hit the slot's unique constraint and report 'You've
already booked this slot'". For an **active** booking the overlap trigger fires first (now B1's message);
only a **cancelled** booking on the same slot reaches `bookings_no_duplicate`.
**Fix approach:** reword those lines to state both cases. Comment only.

### I3 — Unit tests for the classification  ✅ DONE (2026-11-29, stage 1) — tsc clean; `npm test` 362/362 incl. 8 new; lint 18 problems before and after, none new; build ok; `test:visual` 216/216. All 8 listed cases, by name in the run.
**File:** new `booker/lib/bookingInsertError.test.ts` (style: `node:test` + `node:assert/strict`, as `lib/payments.test.ts`).
Cases, using the **exact** database wording (fixtures must be shapes the DB really returns — the K6 lesson in
`bookings.service.ts:154-156`):
- `{ code: "23505", message: 'duplicate key value violates unique constraint "bookings_no_duplicate"' }` → `already_booked`
- `{ code: "P0001", message: "Schedule is fully booked for this date (capacity: 2)" }` → `full`
- `{ code: "P0001", message: "You already have a booking that overlaps this time" }` → `overlap`
- `{ code: "P0001", message: "You already have a booking that overlaps those dates" }` → `overlap`
- `{ code: "P0001", message: "Start time 09:30:00 is not one of this schedule's slots" }` → `error`
- `{ code: "42501", message: 'new row violates row-level security policy for table "bookings"' }` → `error`
- `{}` (no code, no message) → `error`
- precedence: a 23505 whose message happened to contain "overlaps" → `already_booked`

### I4 — Docs  ✅ DONE (2026-11-29) — `architecture/schema.md` placement-trigger paragraph names both wordings and the helper; `ISSUES.md` ISS-01–03 carry a Progress line (still Open).
`architecture/schema.md:759` — extend "the exact 'Schedule is fully booked' wording, which
`booker/services/bookings.service.ts` string-matches" to name the overlap wording too and the helper that now
holds both matches, so a future edit of either trigger message knows booker depends on it.
Mark ISS-01–03 in `ISSUES.md` with this plan's progress (status stays Open until the user closes them).

### I5 — Date-granular summaries print an empty time (F9)  ✅ DONE (local + staging S4.8 on v0.33.2, 2026-11-29)
*Added 2026-11-29 at the user's request ("is F9 doable here? if so, yes lets do that here, patch it in").*
**Files:** `booker/components/booking/steps/Step6Confirm/Step6Confirm.tsx:26`,
`booker/components/booking/steps/StepPayment/StepPayment.tsx:21`,
`booker/components/booking/BookingConfirmation/BookingConfirmation.tsx:30`.
The wizard passes `timeLabel = ""` for a date-granular offering (`useBookingWizard.ts:389`); these three pure display
components printed it anyway: an empty "Time" row on Review, and "2026-12-04 ·" under "Date & Time" on Pay and on the
success screen.
**Fix approach:** no Time row when `time` is empty (Review); "Date" + the date alone instead of "Date & Time" +
`date · time` when `time` is empty (Pay, success). Hour-based bookings unchanged. Pure display components with no
state, effects or handlers, so no hook and no CSS module is needed (component-separation exception). Out of scope:
showing a multi-day end date (a week or month booking still shows its start date only, as before).
✅ built (2026-11-29) — tsc clean; `npm test` 362/362; lint 18 problems before and after, none new (the two `quantity`
warnings in these files were there before); build ok; `test:visual` 216/216 (the gallery's timed Review, Pay and
success baselines unchanged, so hour-based rendering is pixel-identical). Runtime ✅ local (2026-11-29, booker :3002,
carla): RSTDAY 2026-12-18 free → Review shows "Date 2026-12-18" with no Time row, success shows "Date 2026-12-18";
RSTDAY at ₱10 (temporary, restored to ₱0) → Pay shows "Date 2026-12-19" (not submitted); U3TEST 11:00 at ₱10 → Pay
still shows "Date & Time 2026-12-08 · 11:00 AM" (not submitted). Committed as booker `207a510`, released in v0.33.2. Staging ✅ S4.8 (2026-11-29).

## DECISIONS
<!-- No item may execute while any OPEN: line remains (§7). None remain. -->
- **D1** How booker recognises the overlap refusal → **match the message text, no migration** (resolved
  2026-11-28, user: "go with your recommendations"). Follows the documented "fully booked" convention
  (`architecture/schema.md:759`). A migration adding an errcode/hint would be dated after the affiliate set
  (`20261118000001`–`20261127000001`, on staging but not production), so `db push` could only take it to
  production with the whole affiliate batch, and it would share `backbone/` with the parallel affiliate session.
  The sturdier errcode version is recorded as DF2, not planned.
- **D2** Also mark the customer's own held slots in the slot pickers? → **No, deferred** (resolved 2026-11-28) —
  the message fixes the reported problem; marking is a UX change on two screens. See DF1.
- **D3** Wording → **points to Activity** (resolved 2026-11-28) — texts in B1. **Amended 2026-11-28 (user,
  gap review):** "See Activity to view or cancel it" → "You can find it in Activity". Cancelling does not
  let the customer rebook that slot (F5), and they already hold the booking, so the message points only to
  what works.
- **D4** Release while staging carries the unreleased affiliate migrations → **yes, booker ships on its own**
  (resolved 2026-11-28). None of the nine affiliate migrations touch the insert path (checked: no redefinition
  of `check_booking_placement`, `check_booking_consistency`, `settle_booking_on_insert`, `get_slot_occupancy`,
  `bookings_no_duplicate`, the bookings INSERT policy or `is_active()`; the only affiliate trigger on bookings
  is AFTER UPDATE OF status, `20261118000004:709`). Production parity is therefore checked as an **app-only**
  release: staging DB = production DB + the affiliate migrations, a known and accepted difference.
- **D5** Production stage → **⏸ PARKED** (user, 2026-11-28: "Leave all the production testing and
  verification later"). Unblock: the user says go after staging is green.
  → **Un-parked 2026-11-29**: after staging S4 went 8/8 green, the user promoted and redeployed booker to production
  ("I've deployed and redeployed both staging and production").

## FINDINGS
- **F1** Root cause confirmed — see Background and ISS-01. ✅ (2026-11-28, local repro + production read-only query run by the user + the user's confirmation of a single tester account).
- **F2** Side issues seen during the repro, out of scope here: ISS-04 (Activity showed a booking one day early
  in a browser behind UTC) and ISS-05 (a failed attempt leaves a "Resume… You reached Pay" draft). ⬜ — open in `ISSUES.md`, for the user to schedule.
- **F3** Production query showed a ₱50 booking for 2026-11-30 09:00 that is `pending` and unpaid (created
  2026-11-28 13:40 UTC, another customer) — possibly an abandoned checkout, which
  `architecture/booker-abandoned-checkout-cleanup.md` covers. Unrelated to this plan. ⬜ — for the user.
- **F4** The overlap check and the "fully booked" check are matched by message text, so rewording either
  trigger message silently returns the generic toast. Mitigated by I3's fixtures and I4's doc note; removed
  only by DF2. ⬜ (accepted risk under D1).

- **F5** Gap review 2026-11-28 (code re-read; trigger messages re-checked at
  `20260828000001…:378, :393, :422, :433`; no later migration redefines them, only comments mention them):
  1. D3's "or cancel it" sent the customer into a second dead end → wording amended (user).
  2. `CreateBookingResult` also has `not_signed_in` / `unreachable` → B1 now says the helper replaces only
     the `if (error)` mapping.
  3. Booker is on `feature/error_message_enhancement` → noted in RESUME HERE and at S1.
  4. L.5 and S4.3 create a real `pending`, unpaid booking when they reach PayMongo, which holds a place like
     an abandoned checkout → each now ends by cancelling it in Activity.
  5. The plan went from the agent's local checks straight to staging → stage 3 (U-table) added: the user
     tries it on their own local before anything is pushed (user request). **Changed 2026-11-28 (user):** the
     agent runs it end to end with the seeded accounts and the user approves the report.
  ✅ (2026-11-28, folded into the plan).

- **F6** Date-granular booking silently impossible in booker v0.33.0 — found by L.3 on 2026-11-29; fixed as B2.
  Logged as ISS-06. ✅ fixed locally; release with this plan.
- **F7** Stage 2–3 testing notes (2026-11-29): (1) booker's `public/sw.js` serves same-origin JS **cache-first**, so after
  the B2 edit the browser kept running old code until the SW was unregistered and its cache deleted. That cost one false
  "fix doesn't work" round. Re-tests and staging checks must start from a cleared SW. (2) Booker and vendor share the `localhost`
  Supabase auth cookie, so one browser profile per app. (3) The offering page shows only the next two weeks of times,
  so U.1's first schedule (2026-12-21) showed "No times available"; the vendor added a 2026-12-08 schedule. Not defects. ✅ noted.
- **F8** Seen again in stage 3, still out of scope: Activity showed carla's 2026-12-08 booking as "Dec 7" (ISS-04,
  browser in EST), and the failed attempt left a "Resume… You reached Pay" card (ISS-05). ⬜ for the user.
- **F9** Cosmetic, pre-existing, seen on staging S4.4 (2026-11-29): for a date-granular booking the wizard still
  prints a time — an empty "Time" row on Confirm (`booker/components/booking/steps/Step6Confirm/Step6Confirm.tsx:26`)
  and "2026-12-04 ·" with a trailing separator on the success screen
  (`booker/components/booking/BookingConfirmation/BookingConfirmation.tsx:30`; same pattern on Pay,
  `steps/StepPayment/StepPayment.tsx:21`). Not caused by this plan (the success screen was simply unreachable
  before B2). → patched here as **I5** at the user's request (2026-11-29); ✅ verified on staging v0.33.2 (S4.8).
- **F10** Found 2026-11-29 while preparing P3: admin@ezzy.ph could not use production booker ("You do not have access").
  `verifyBookerAccess` (`booker/services/booker.service.ts:15-17`) requires the `member` role exactly; the account held
  only `admin` (read-only query run by the user on production). The user added `member` alongside `admin` by SQL
  (Command models one role per user, `command/services/users.service.ts:67`, so it cannot do this), then signed in.
  Pre-existing, not caused by this plan. Side effect: Command's Users page may show the account as "member" (it shows
  the first of root/admin/member it finds). Whether booker should accept admin/root is an access-rule change (approval
  gate) for a separate plan. Documented in `architecture/auth-and-roles.md`. ⬜ for the user.

## DEFERRED / COSMETIC
- **DF1** Mark slots the customer already holds in the offering page's "Next open times" and the wizard's
  schedule step (`components/booking/steps/Step3Schedule/useStep3Schedule.ts`, `services/schedules.service.ts:387-429`),
  so the dead end is prevented rather than explained. Deferred by D2: two components, ux-design pass, and
  plumbing the shell's bookings (`components/layout/AppShell/useAppShell.ts:97`) to both pickers. If picked up:
  **TAOCP:** `references/searching.md` — per slot, a sequential scan of the customer's own active bookings for an
  overlap is right for a list this short [Vol 3 §6.1, p. 396–397]; standard library `Array.prototype.some`; test
  no bookings, one booking, adjacent (10:00 after 9:00–10:00 must **not** count), a multi-unit span covering
  several slots, and a cancelled booking (must not count).
- **DF2** Give the two overlap exceptions a distinct `hint` (and errcode) in a new migration and match on it
  instead of the text. Would remove F4. Must ride with the affiliate production batch (D1). Not planned.

## Execution order
1. **Stage 1 — build + machine checks (🤖):** B1 → I3 (write the tests with B1's helper) → I1 → I2 → I4.
   Then the machine checks in Verification. Stop and report.
2. **Stage 2 — local manual checks (🤖 via `/sim-manual-test`, user's permission per run):** L-table. Stop and report.
3. **Stage 3 — local end-to-end check (🤖 runs it, 👤 approves the report):** U-table, run by the agent with the
   seeded local accounts (changed by the user 2026-11-28). On a problem: fix it, re-run stage 1's machine checks
   and every L/U row the fix could affect, then re-run the U-table. ⛔ **Local gate:** the agent suggests pushing
   to staging only after the user approves the stage 3 report.
4. **Stage 4 — staging release + staging checks (👤 deploy, 👤 + 🤖 checks):** R1, S1–S4. Stop at the staging gate.
   *Amended 2026-11-29:* I5 (F9) was added after S4.1–S4.7 passed on v0.33.1. It needs its own staging release, then
   S4.8 (and a quick S4.4 re-run), before the staging gate.
5. **Stage 5 — production:** ✅ (D5 un-parked 2026-11-29) — P1 ✅, P2 ✅, P3 ⏸ (user spot-check, agreed to close).

---

## Release (§12)

**Order within each environment: app only.** No migration, no Edge Function, no secret or env var.
**Safe-pause table not needed:** booker's old and new builds work against the same database in every
state; rollback is promoting (production) or redeploying (staging) the previous booker deployment.

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| R1 | 👤 (🤖 can draft) | Read-only on staging: confirm a test booker account (booker portal, `member` role, active) and a test vendor with an active offering exist, or decide to seed (S2) | Accounts named in the plan (no passwords) |
| S1 | 👤 | Merge `feature/error_message_enhancement` into booker `develop`, then cut `release/version-0.33.1` from `develop` (version bump only on top of stage 1's commit) and deploy it to booker staging (Vercel) | Deployment URL + commit noted here for P2; the footer reads `v0.33.1` |
| S2 | 👤 | **Seed staging if R1 found nothing usable.** Preferred: through the vendor portal, create a time-based offering at ₱0 and a schedule with capacity ≥ 2 on a future date (this is also what the real vendor did). Optional: a day-based offering, capacity ≥ 2, for S4.4. Test booker: sign up through booker staging (confirmation mail goes to the staging override inbox) or reuse an existing test booker | Offering + schedule visible on booker staging with "2 left" (or more) on a slot |
| S3 | 👤 | Confirm no migration is part of this release: `supabase migration list --linked` shows nothing new from this plan | ⛔ no migration added by this plan |
| S4 | 👤 + 🤖 | Staging checks (below) | ⛔ all green |

**Staging checks — S4**  ✅ DONE 2026-11-29 — 8/8 green (S4.1–S4.7 on v0.33.1; S4.8 and an S4.4 re-run on v0.33.2) (agent, with the user's permission to use staging for this run; visible Chromium over CDP, two profiles: carla on booker staging, jose on vendor staging; row counts by read-only `supabase db query --remote --read-only`; screenshots in that session's scratchpad `shots/s4-*`)
Setup: booker staging URL from S1; the test booker signed in by the user; the S2 offering. Never use a real
customer account. Do not complete a real payment: on the paid check, stop at PayMongo's page.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| S4.1 | B1 | Book slot A on the ₱0 offering → vendor raises the price (vendor portal) → book slot A again, through to **Pay** | Toast "You already have a booking at this time. You can find it in Activity."; stays on Pay; no new row | ✅ 2026-11-29 — carla booked S4TEST 2026-12-03 09:00 free; jose set ₱10; rebook → Pay ₱10.00 → new toast, stayed on Pay; S4TEST rows still 1; 0 `create-session` |
| S4.2 | B1 | Still holding slot A, offering free again (or a second free offering): book slot A again, through to **Confirm booking** | Same new toast on the Confirm step | ✅ 2026-11-29 — jose set ₱0; rebook 09:00 → Confirm booking → same toast; rows unchanged |
| S4.3 | B1 | Book a slot that starts when A ends (adjacent), paid | Redirects to PayMongo checkout — stop there, then cancel that unpaid booking in Activity so it does not hold the place | ✅ 2026-11-29 — 10:00 paid → `checkout.paymongo.com` (₱10, stopped there); then cancelled in Activity (row `cancelled`, `is_paid` false) |
| S4.4 | B1 + B2 | **Required (B2):** a day-based offering (seed one if needed, capacity ≥ 2); clear the service worker first (F7); book a day (must succeed), then the same day again | "You already have a booking on these dates. You can find it in Activity." | ✅ 2026-11-29 — service worker cleared first (1 reg, 1 cache); S4DAY 2026-12-04 → "Booking submitted", row `pending` (B2 works on staging); same day again → "You already have a booking on these dates…", rows still 1. Saw F9 (cosmetic, pre-existing) |
| S4.5 | B1 / regression | Cancel the slot-A booking in Activity, book slot A again | "You've already booked this slot." (unchanged) | ✅ 2026-11-29 — cancelled 09:00 in Activity; rebook → "You've already booked this slot." (409) |
| S4.6 | I1 | With devtools open, any refusal from S4.1/S4.2 | **No** `[createBooking]` log (overlap is mapped); see L.6 for the unmapped case | ✅ 2026-11-29 — S4.1, S4.2, S4.4: no `[createBooking]` log; console only the browser's 400 line and Vercel's blocked `vercel.live` feedback script (CSP, not booker) |
| S4.7 | B1 | Phone width (or a real phone) for S4.1 | Toast fits, readable in both themes | ✅ 2026-11-29 — 390 px, light and dark: toast fits on two lines, readable |
| S4.8 | I5 | *Added 2026-11-29, after the I5 release reaches staging.* Clear the service worker; S4DAY: Review, then book a free day (success screen); set S4DAY to ₱10 and open Pay for another day (do not pay), then set it back to ₱0; S4TEST at ₱10: open Pay for a slot (do not pay) | Day-based: "Date <date>" only, no Time row, no trailing "·"; hour-based Pay still "Date & Time <date> · <time>" | ✅ 2026-11-29 on v0.33.2 (footer checked; service worker cleared, 1 reg + 1 cache) — S4DAY 2026-12-05 free: Review "Date 2026-12-05", no Time row; success "Date 2026-12-05"; S4DAY at ₱10: Pay "Date 2026-12-06" (not paid), back to ₱0; S4TEST at ₱10: Pay "Date & Time 2026-12-03 · 11:00 AM" (not paid), back to ₱0. S4.4 re-run: 2026-12-04 again → "You already have a booking on these dates…" |

⛔ **Staging fully green before anything touches production.**
**Release steps run 2026-11-29:** R1 ✅ (read-only: jose@bookdeck.com = Citywide Sports Center, active; carla@bookdeck.com
confirmed, no upcoming bookings) · S1 ✅ (user merged and deployed; booker footer on staging reads `v0.33.1`; commit `dc08a11`,
tag `v0.33.1`) · S2 ✅ (agent, as jose in the vendor portal) · S3 ✅ (`supabase migration list --remote`: staging = local,
last `20261127000001`, nothing from this plan).

**Test data left on staging:** offering **S4TEST** "S4 Test Free Session" (`257e4623-7a4c-4186-ac74-6101246e82d0`, Citywide,
now ₱0, session) with a one-time schedule 2026-12-03 09:00–12:00, 2 per slot; carla's bookings on it: 09:00 `cancelled`,
10:00 `cancelled` (unpaid, PayMongo session created). Offering **S4DAY** "S4 Test Day Rental" (Citywide, ₱0, per day,
custody) with dates 2026-12-01..10, 2 at a time, now ₱0; carla's bookings 2026-12-04 and 2026-12-05 `pending` (free). Booking notification
emails from these went to the staging override inbox (cto@ezzy.ph). Nothing restored; deactivate or delete at the user's
discretion.

### Production (last stage) — ✅ DONE 2026-11-29 (D5 un-parked by the user; P3 ⏸ with the user's agreement)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity (app-only, D4): no migration in this plan; production `migration list` unchanged by it; the deployment to promote is S1's | ⛔ promoting exactly the S1 deployment (commit noted at S1) — ✅ 2026-11-29: no migration in this plan; the deployment is v0.33.2 (`0154d80`), the one S4.8 tested (amended from S1's `dc08a11` by I5) |
| P2 | 👤 | Vercel **Promote** the tested booker staging deployment (S1) | footer reads `v0.33.1` on booker.ezzy.ph — *amended 2026-11-29: the footer badge is now hidden (`NEXT_SHOW_VERSION=0`, set by the user), so the check is the served code* — ✅ 2026-11-29 (agent, read-only HTTP): booker.ezzy.ph serves the same JS chunk as staging v0.33.2 (`0bahzkvqkgcx0.js`), containing the B1 overlap toast and the I5 date-only summary; badge absent |
| P3 | 👤 + 🤖 | Production checks: the user's test account repeats S4.1 on a test offering and stops at the toast; and one normal booking flow still reaches PayMongo (stop there) | ⛔ all green — ⏸ PARKED (2026-11-29): the scripted checks were not individually run. The user signed in to production booker as admin@ezzy.ph (after F10's fix) and reported "things are still good", and agreed to close the plan this way. Unblock: run the two checks above if a production problem is suspected |

---

## Verification

**Machine (stage 1)** — run in `booker/` (`source ~/.nvm/nvm.sh && nvm use stable`):
- `npx tsc --noEmit` clean.
- `npm test` — all unit tests pass, including I3's new file (count reported, not tail-piped).
- `npm run lint` — no new warnings over the current baseline (record the baseline first).
- `npm run build` succeeds.
- `npm run test:visual` (port 3200) — unchanged baselines; the change is a toast text, so no baseline should move.
- `grep -n "Booking failed" booker/components/booking/BookingWizard/useBookingWizard.ts` — still present, now
  only for unmapped refusals.

**Local manual checks — stage 2 (L)**  ✅ DONE 2026-11-29 (booker :3002 with the stage 1 build, visible Chromium over CDP; screenshots in that session's scratchpad `shots/`)
Setup: booker on `http://localhost:3002`; local Supabase. Reuse the 2026-11-28 repro data where it fits —
test booker `rs-test-booker-1@example.com` (password in that session's scratchpad, or reset locally),
offering `RSTEST` (`a0000000-…f101`, Citywide Sports Center), schedule `a0000000-…f201` (now capacity 1 —
set back to 2 for L.1), existing bookings 09:00 (cancelled) and 10:00 (pending, free). Use a fresh slot or
date where the existing rows would interfere. Test-data changes by SQL on test rows only; no seeded rows.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L.1 | B1 | Capacity 2, price 0: book 11:00 free → price ₱10 → book 11:00 again to **Pay** | New toast (time wording) on Pay; Postgres log shows the overlap error; no new row | ✅ toast on Pay; Postgres `ERROR: You already have a booking that overlaps this time`; row count unchanged; 0 `create-session` |
| L.2 | B1 | Price 0, holding a free slot: book it again to **Confirm booking** | New toast on Confirm (closes the "free-only retry" gap from the investigation) | ✅ same toast on Confirm (10:00, free); no new row |
| L.3 | B1 | Day-based offering (seed one, capacity 2): book a day twice | Day wording | ✅ after B2: first booking 2026-12-14 created; second → "You already have a booking on these dates. You can find it in Activity."; Postgres `…overlaps those dates`. Before B2 the first booking silently did nothing (F6) |
| L.4 | regression | Cancelled slot rebooked (e.g. the existing cancelled 09:00) | "You've already booked this slot." | ✅ "You've already booked this slot."; Postgres 23505 `bookings_no_duplicate` |
| L.5 | regression | Paid, non-overlapping adjacent slot | Redirects toward PayMongo checkout (test mode; stop there), then cancel that unpaid booking in Activity | ✅ redirected to `checkout.paymongo.com` (test); unpaid 12:00 booking then cancelled in Activity |
| L.6 | I1 | Provoke an unmapped refusal: open the wizard on a slot, then move the schedule's `start_time` by SQL so the slot is no longer a boundary, then submit | Generic "Booking failed…" toast **and** one `console.error("[createBooking] insert refused", { code, message })` with no row data | ✅ generic toast + one `[createBooking] insert refused {code: P0001, message: …}` (no row data); start_time restored |
| L.7 | B1 | Phone width (DevTools device mode) for L.1, both themes | Toast fits and reads well | ✅ 390 px, dark and light: toast fits on two lines, readable |

**Local end-to-end check — stage 3 (U)**  ✅ DONE 2026-11-29 — all rows green; report approved by the user 2026-11-29 ("approved, stage 3"); tsc clean and `npm test` 362/362 re-run before sign-off
*Changed 2026-11-28 (user): "Test the whole thing by yourself, use my local data to login… If everything works as
intended, show me a report so I can approve. If there are problems, go ahead and fix it then test again."*

The agent drives the whole flow the way the real vendor and customer did, in a visible browser
(`/sim-manual-test`, web route), with the stage 1 build. Unlike the L-table, nothing is set by SQL: the vendor
creates and re-prices the offering in the vendor portal.

Setup:
- Local Supabase; booker on `http://localhost:3002`, vendor on `http://localhost:3001` (start and stop both,
  recording the listening PIDs).
- **Accounts from `backbone/supabase/seed.sql`** (header table, lines 7–23; the passwords are there, not copied
  into this plan or the report):
  - Vendor: `jose@bookdeck.com`, vendor-admin of Citywide Sports Center (one vendor only, so no vendor picker).
  - Booker: `carla@bookdeck.com`, active booker (7 active bookings locally on 2026-11-28, so use a date
    well clear of them; check by read-only SQL before starting).
  - If a seeded account can't sign in (for example after a local reset changed the data), stop and report;
    don't reset passwords.
- Test data is created through the apps only and listed in the report at the end, so it can be removed.

| # | Item | Steps (agent, in the browser) | Expected | Status |
|---|---|---|---|---|
| U.1 | setup | Vendor (jose): create a time-based offering at **₱0** with a schedule of capacity **≥ 2** on a future date | Offering live; booker sees it with "2 left" (or more) on a slot | ✅ jose created **U3TEST** "U3 Test Free Session" (₱0, 1 hour) and schedules for 2026-12-21 and 2026-12-08 (09:00–12:00, 2 per slot) in the vendor portal; booker showed "2 left" on 9, 10, 11 AM (2026-12-08; see F7(3)) |
| U.2 | baseline | Booker (carla): book slot A on it | Free booking confirmed, no PayMongo; shows in Activity | ✅ carla booked 2026-12-08 09:00: "Booking submitted… nothing to pay"; row `pending`, ₱0, `is_paid`; 0 `create-session` |
| U.3 | B1 | Vendor: raise the price (e.g. ₱10). Booker: open the offering again and book slot A through to **Pay** | "You already have a booking at this time. You can find it in Activity."; stays on Pay; no new row (read-only SQL); no `create-session` request | ✅ jose set ₱10 (Edit → Save Changes); carla 09:00 → Pay ₱10.00 → new toast, stayed on Pay; row count unchanged; Postgres overlap error; 0 `create-session` |
| U.4 | B1 | Follow the message: open Activity | The slot-A booking is there, at the right time | ✅ Activity "Up next": U3 Test Free Session, 9:00–10:00 AM, "Awaiting confirmation · Free", View booking. Date shown as Dec 7: ISS-04 (F8), not this change |
| U.5 | B1 / regression | Back in the wizard: pick a non-overlapping slot, paid | Redirects to PayMongo test checkout; stop there, then cancel that unpaid booking in Activity | ✅ 10:00 paid → `checkout.paymongo.com` (test); then cancelled in Activity (row `cancelled`, unpaid) |
| U.6 | B1 | Free again (vendor sets ₱0), book slot A through to **Confirm booking** | Same new toast on Confirm | ✅ jose set ₱0; carla 09:00 → Confirm booking → same toast; no new row |
| U.7 | B1 | Phone width (DevTools device mode), light and dark, for U.3 | Toast fits and reads well | ✅ jose set ₱10 again; 390 px light and dark: toast fits, readable |
| U.8 | I1 | Browser console during U.3 and U.6 | No `[createBooking] insert refused` line (overlap is mapped) | ✅ U.3, U.6, U.7: console shows only the browser's own 400 line, no `[createBooking]` log |

**If a row fails:** record it here as a finding (F#) with the screenshot and log evidence, fix it in booker
(within this plan's scope; anything needing a migration, another app or another approval gate stops and asks
instead), re-run stage 1's machine checks and every L/U row the fix could affect, then re-run the U-table from U.1
on fresh data. The report lists every attempt, not just the last green one.

**Test data left on local (2026-11-29)** — all test rows, none seeded:
- RS test booker `a0000000-…f001`: RSTEST bookings 09:00 cancelled, 10:00 pending, 11:00 pending, 12:00 cancelled
  (2026-12-07); RSTEST now ₱10, schedule `…f201` capacity 2, window 240 min. New day offering **RSTDAY** `…f102`
  (₱0) + schedule `…f202` (2026-12-14…20, capacity 2), bookings 2026-12-14 and 2026-12-16 pending.
- carla: U3TEST 2026-12-08 09:00 pending (free), 10:00 cancelled. Offering **U3TEST** (Citywide, now ₱10) with two
  schedules (2026-12-08, 2026-12-21), created through the vendor portal.
- A `local db reset` removes all of it.

**Report for approval:** every row with its outcome and screenshot path, the SQL and log evidence, the fixes
made (if any) and their re-test, and the test data left behind. ⛔ **Local gate:** green only when the user
approves the report. Only then does the agent suggest the staging push (stage 4).

**Needs a live environment:** L-table and U-table (local), S4 (staging), P3 (production, parked).
**Not verifiable before release:** whether real customers read and act on the new message.

## Docs
**Docs:** `architecture/schema.md` (I4: booker matches the overlap wording), `architecture/auth-and-roles.md` (F10: an admin or root needs `member` to use booker), `ISSUES.md` (progress on ISS-01–03 and ISS-06; still Open for the user)
