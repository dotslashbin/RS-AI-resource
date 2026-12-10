# Issues

Problems found during investigation (see `.claude/skills/reverse-engineering/SKILL.md` → Outputs).
Recording an issue here does not fix it; fixing needs a plan. No secrets, personal data or sample rows.

Fields: **Severity** (high / medium / low) · **Status** (Open / In progress / Fixed / Won't fix — only
the user closes an issue) · **Owner** · **Found** (date, how) · evidence tags as in the
reverse-engineering skill ([code] / [run] / [doc] / [inferred]).

---

## ISS-01 — Booker shows "Booking failed. Please try again." when the customer already holds an overlapping booking

- **Severity:** medium · **Status:** Fixed (closed by the user 2026-11-29, released in booker v0.33.2) · **Owner:** the user · **Plan:** `.plans/2026-11-28-booker-overlap-booking-message.md` (B1)
- **Progress:** fix built on booker 2026-11-29 (`f5c9f0a`), verified locally (plan stages 2–3) and on staging (plan S4, green); released to production in booker v0.33.2 (2026-11-29).
- **Found:** 2026-11-28, investigating a customer report (free offering made paid, then "payment failed",
  no PayMongo redirect). Screenshot: booker.ezzy.ph v0.33.0, Pay step, toast "Booking failed. Please try again."
- **What happens** [code]:
  - That toast is shown only when the `bookings` INSERT fails
    (`booker/components/booking/BookingWizard/useBookingWizard.ts:219-232`) — before any PayMongo call.
    A PayMongo failure shows "Your booking is saved but not paid…" instead (`:340-346`).
  - `createBooking` maps every insert error other than 23505 and "fully booked" to `"error"`
    (`booker/services/bookings.service.ts:68-71`).
  - `check_booking_placement()` raises a plain exception (SQLSTATE P0001, no hint) for
    "You already have a booking that overlaps this time" / "…those dates"
    (`backbone/supabase/migrations/20260828000001_schedule_window_minutes_expand.sql:393, :433`).
  - Slot availability counts all bookings anonymously (`get_slot_occupancy`,
    `booker/services/schedules.service.ts:289, :387-402`), so on a schedule with capacity ≥ 2 a slot the
    booker already holds still shows as available and can be selected again.
- **Likely sequence for the report** [inferred — confirm with production logs / the customer's bookings]:
  free booking on slot X stays active → vendor adds a price → customer books slot X (or an overlapping one)
  again → overlap trigger rejects → generic "Booking failed".
- **Reproduced locally 2026-11-28** [run] (booker v0.33.0 on :3002, local Supabase, seeded test data):
  free ₱0 offering, schedule capacity 2 → booked 9:00 (free, `pending`, `is_paid = true`, `price_paid = 0`)
  → offering price set to ₱10 → same booker reopened the offering; 9:00 offered as "Last spot" → Pay ₱10.00
  → toast "Booking failed. Please try again." on the Pay step, identical to the customer's screenshot.
  Postgres log: `ERROR: You already have a booking that overlaps this time`. No new row; no
  `create-session` request in the dev log (PayMongo never called).
  Controls: after cancelling the first booking, the same retry shows "You've already booked this slot."
  (log: `bookings_no_duplicate`, 23505); with capacity 1, a slot the booker actively holds is not offered.
  So the reported toast needs **an active overlapping booking by the same booker on a schedule with
  capacity ≥ 2**. The free-to-paid change is incidental: any second booking of a held slot fails the same way.
- **Confirmed for the reported case 2026-11-28** (read-only production query run by the user; no customer
  details recorded here): the offering's schedule has capacity 30. A free booking (`price_paid 0`, settled at
  insert, now `confirmed`) for 2026-11-30 09:00–10:00 was created 2026-11-28 04:06 UTC (12:06 PHT), about nine
  minutes before the screenshot (phone clock 12:15 PHT; file saved 04:19 UTC). The offering was last edited
  04:17 UTC (price now ₱50; the ₱10 shown in the screenshot was an intermediate price, inferred). Other bookers
  booked the same 09:00 slot later that day without trouble, so the slot and schedule were valid. The user
  confirmed only one tester with one account was active at that time, which ties the free booking to the
  account that saw the error. **Status of the root cause: confirmed.** The Postgres log line was not checked.
- **Impact:** the customer is told to retry an action that can never succeed, with no hint they already
  hold the slot. Indistinguishable from other insert failures (bad slot, inactive profile, schedule edits).
- **Fix direction (needs a plan; the DB part is a schema-change approval gate):** give the overlap
  exceptions a distinct hint in a new migration; map it in `createBooking` to a specific message pointing
  to Activity; optionally mark the booker's own held slots in the picker.

## ISS-02 — Unmapped booking-insert errors are not logged anywhere on the client

- **Severity:** low · **Status:** Fixed (closed by the user 2026-11-29, released in booker v0.33.2) · **Owner:** the user · **Plan:** `.plans/2026-11-28-booker-overlap-booking-message.md` (I1)
- **Progress:** fix built on booker 2026-11-29 (`f5c9f0a`), verified locally (plan stages 2–3) and on staging (plan S4, green); released to production in booker v0.33.2 (2026-11-29).
- **Found:** 2026-11-28, same investigation.
- **What happens** [code]: `booker/services/bookings.service.ts:68-71` discards `error.code` and
  `error.message` when returning `"error"`. No `console.error`, no telemetry. The only trace of which check
  failed is the Supabase API / Postgres log.
- **Impact:** every "Booking failed" report needs hosted log access to diagnose.
- **Fix direction:** log the SQLSTATE and message (no personal data) for the unmapped branch.

## ISS-03 — Wizard comment wrongly says a same-slot retry reports "already booked"

- **Severity:** low (documentation) · **Status:** Fixed (closed by the user 2026-11-29, released in booker v0.33.2) · **Owner:** the user · **Plan:** `.plans/2026-11-28-booker-overlap-booking-message.md` (I2)
- **Progress:** fix built on booker 2026-11-29 (`f5c9f0a`), verified locally (plan stages 2–3) and on staging (plan S4, green); released to production in booker v0.33.2 (2026-11-29).
- **Found:** 2026-11-28, same investigation.
- **What happens** [code]: `booker/components/booking/BookingWizard/useBookingWizard.ts:318-320` says
  retrying from the Pay step "would hit the slot's unique constraint and report 'You've already booked
  this slot'". BEFORE INSERT triggers run before the unique index check, so for an **active** booking the
  overlap trigger fires first (→ "Booking failed"). Only a **cancelled** booking on the same slot reaches
  `bookings_no_duplicate` (23505 → "already booked").
- **Fix direction:** correct the comment when ISS-01 is fixed. Confirmed at runtime 2026-11-28 (see ISS-01).

## ISS-04 — Activity showed a booking one day early in a browser behind UTC

- **Severity:** low (unconfirmed impact) · **Status:** Open · **Owner:** the user
- **Found:** 2026-11-28, side observation during the ISS-01 local repro.
- **What happens** [run]: a booking stored as `booked_date = 2026-12-07` showed as "Dec 6, 2026" on Activity's
  "Up next" card. The wizard and confirmation showed 2026-12-07 correctly. The machine's timezone was EST.
- **Cause** [inferred]: a date-only string parsed as UTC midnight and formatted in local time. Not traced in
  code. Customers in Asia/Manila (UTC+8) would probably not see it; anyone in a timezone behind UTC would.
  Confirm by finding the formatter used on that card.

## ISS-05 — A failed booking leaves a "Resume… You reached Pay" draft card

- **Severity:** low (cosmetic) · **Status:** Open · **Owner:** the user
- **Found:** 2026-11-28, side observation during the ISS-01 local repro.
- **What happens** [run]: after the "Booking failed" attempt, Activity showed "Resume your RS Test Free Consult
  booking — You reached Pay". [code] The draft is cleared only on success
  (`booker/components/booking/BookingWizard/useBookingWizard.ts:235`), so resuming leads the customer back
  into the same failing attempt.

## ISS-06 — Booker cannot submit a day/week/month booking: Confirm/Pay does nothing

- **Severity:** high · **Status:** Fixed (closed by the user 2026-11-29, released in booker v0.33.2) · **Owner:** the user · **Plan:** `.plans/2026-11-28-booker-overlap-booking-message.md` (B2, F6)
- **Found:** 2026-11-29, plan stage 2 check L.3, on local booker v0.33.0 code.
- **What happens** [run]: on a date-granular offering, the customer picks a date, reaches Confirm (or Pay) and presses it;
  nothing happens, with no request, no message and no row. Proven by removing and restoring the fix on local.
- **Cause** [code]: `Step3Schedule.tsx:51-55` `pickDay` calls `onSelectDate(d)` then `onSelectTime("")`; the wizard's
  `handleSelectTime` reset `selectedSchedule` to null (`resolveScheduleForTime(…, "")`), and `confirmBooking()` returns early
  without a schedule (`useBookingWizard.ts`).
- **Impact** [inferred]: every day/week/month offering is unbookable from booker web wherever v0.33.0 runs, including
  production. Not checked against production data.
- **Progress:** fixed on booker 2026-11-29 (`f5c9f0a`, one guard in `handleSelectTime`), verified
  locally and on staging (plan S4.4: a day booking submitted, 2026-11-29); released to production in booker v0.33.2
  (2026-11-29).

## ISS-07 — The production payout encryption key may have no recoverable copy

- **Severity:** high · **Status:** Open · **Owner:** the user · **Plan:** `.plans/2026-12-06-affiliate-payout-self-entry.md` (F14, D19)
- **Found:** 2026-12-07, while copying staging Command's `PAYOUT_ENCRYPTION_KEY` into the affiliate project: the
  staging value was Sensitive in Vercel and no other copy existed, so staging was given a new key (plan F12).
- **What it is** [code]: every vendor's payout destination is AES-256-GCM ciphertext in
  `vendor_payout_methods.details_enc`, readable only with `PAYOUT_ENCRYPTION_KEY`
  (`command/lib/payout/crypto.server.ts:48`, "LOSING PAYOUT_ENCRYPTION_KEY IS UNRECOVERABLE"). The key is held only in
  the Vercel environments of command and vendor; the database deliberately never stores it
  (`architecture/production-env-checklist.md`, the key's section).
- **The risk** [inferred from the staging case; not checked on production]: if production's value is also Sensitive
  with no copy elsewhere, it lives only inside Vercel. Deleting or overwriting the variable in both projects, or a
  mistaken rotation, would make every real vendor's payout details unreadable, with Command's reveal and the PESONet
  workbook failing for each of them until they re-enter.
- **Confirm:** the user checks their password manager, and whether vendor's or command's production copy can be revealed.
- **Fix direction** (needs a plan): keep a copy outside Vercel. If none can be found, a rotation that **re-encrypts**
  existing rows inside Command, while the old key is still in its runtime, recovers a known key without losing data
  (the `v2` prefix is the designed rotation point, `crypto.server.ts:76-88`).

## ISS-08 — Production booker cannot book any day/week/month offering: "Availability could not be checked"

- **Severity:** high · **Status:** Fixed (closed by the user 2026-12-09; all five pending migrations pushed to production, no app change) · **Owner:** the user · **Plan:** none (the function was built in `.plans/2026-12-03-vendor-settings-grouped.md`, whose production step P1 was done 2026-12-09)
- **Found:** 2026-12-08, investigating a production report on "Ideal Virtual Office Basic (6 months)" (vendor IDEAL IGNITE, a 1-month-unit offering). Screenshot: Dates step, "How many 1 month blocks?", then "Availability could not be checked. Please try again." with Try again.
- **Cause** [run + code]: the production database has no `public.get_date_booking_availability` function, but the live booker build calls it.
  - [run] On production (read-only, run by the user): `pg_proc` has no function of that name, and `supabase_migrations.schema_migrations` has no version from `20261201` onward. The function comes from `20261203000001_date_booking_availability.sql`.
  - [code] For a day, week or month offering, `getBookingMaximum` calls that RPC and throws this message on any error (`booker/services/bookingAvailability.service.ts:24-27`). `useBookingDuration` shows it with a Try again button that repeats the same call (`booker/components/booking/BookingWizard/useBookingDuration.ts:15-19`).
  - [code] The live build is v0.35.0 or later: the message and the "How many … blocks?" prompt first appear in v0.35.0 (`DurationPicker.tsx:17`). Neither exists in v0.34.0. Every release from v0.35.0 on (v0.35.1, v0.36.0) contains the RPC call (booker `1479717`).
- **Not the offering's data** [run]: the offering and vendor are active, and its one schedule is active and open-ended from 2026-12-09. It uses `duration_unit` month with `duration_minutes` 43200 (exactly 30 days, so a whole-day `p_days`) and capacity 1. The largest request is 12 × 30 = 360 days, inside the function's 4,320 limit.
- **Impact** [inferred from the code path]: every day, week and month offering on production fails at the Dates step for every booker. Minute and hour offerings use a different path (`get_slot_occupancy`) and are not affected.
- **Also missing on production** [run, from the same query]: `20261204000001` and `20261204000002` (schedule blocks), `20261206000001` and `20261207000001` (affiliate payout self-entry). Booker v0.35.x needs none of these. Booker v0.36.0 also calls `get_schedule_blocks`, but it handles that failure by showing no closures, logging only to the console (`booker/services/scheduleBlocks.service.ts:30-33`, at v0.36.0). Vendor's blocking screens use the schedule-blocks objects (`vendor/services/scheduleBlocks.service.ts`).
- **How it likely happened** [inferred, from plan P1 and the empty migration history]: a booker build of v0.35.0 or later was promoted to production without first pushing `20261203000001`. Plan P1 says to apply the migration before booker.
- **Pending set** [doc + run]: the 2026-12-01 production release pushed every migration up to `20261130000001` (102 of 102; `.plans/2026-11-29-vendor-offerings-share-page.md` "Shipped" and F32). The repo now holds 107, so exactly these five are pending; this agrees with the empty Q1 result. Re-reviewed 2026-12-08 [code, every statement]: all five are additive. The only existing object they change is `check_booking_placement`; a diff against `20260828000001` shows one added declaration and one closure check, which does nothing while `schedule_blocks` is empty. Top-level data statements touch only the new `affiliate_payout_details_changed` type row, which `20261206000001` adds and `20261207000001` deletes. Every function and table they reference exists in a migration up to `20261130000001`. New callable functions refuse `anon`, and the affiliate ones are service-role only.
- **Confirm:** (1) the booker version shown on production; (2) the dry run lists exactly these five; (3) optionally, the `rpc/get_date_booking_availability` response in the browser's Network tab (expected: 404, `PGRST202`).
- **Fix direction** (needs the user's decision): applying `20261203000001` to production fixes this without an app change. It only adds a function and changes no data, and it passed local and staging checks under the vendor-settings plan.
- **Progress:** 2026-12-09, the user pushed all five pending migrations to production. They chose all five over `20261203000001` alone, so production's migrations match staging's. A read-only post-push check run on production by the user passed 17 of 17 [run]:
  - all five versions are recorded; the newest is `20261207000001`, and there are 107 in total
  - all nine new functions exist, and their execute rights are as intended (none for `anon`; the affiliate functions are service-role only)
  - `schedule_blocks` exists with RLS on, and `anon` cannot read it
  - `check_booking_placement` carries the closure check, and `bookings_check_placement` is still enabled
  - the temporary notification type is gone

  **In-app check:** ✅ 2026-12-09. The user confirmed the offering now books on production ("all good now") [run, by the user]. The booker version on production was not recorded. Follow-ups for the user: the schedule-blocking and affiliate payout self-entry plans should record that their migrations reached production ahead of their apps; the blocking race check (S4.5) still gates vendor 0.65.0.
