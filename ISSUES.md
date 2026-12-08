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
