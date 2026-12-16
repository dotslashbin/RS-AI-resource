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

## ISS-09 — Booker shows "No dates yet" on month offerings whose one-time schedule started in the past

- **Severity:** medium · **Status:** Open · **Owner:** the user · **Plan:** none
- **Found:** 2026-12-11, production booker's Explore results for vendor IDEAL IGNITE after the ISS-08 fix. Both "Ideal Virtual Office Basic" (₱5,000/mo) and "Ideal Virtual Office Upgraded" (₱9,500/mo) show a "No dates yet" chip.
- **What the badge is** [code]: `unbookable` comes from `get_unbookable_offerings()` (`booker/services/offerings.service.ts:210`) and renders at `booker/components/explore/OfferingResultCard/OfferingResultCard.tsx:93` and `:109`. The function (`backbone/supabase/migrations/20261004000002_unbookable_offerings.sql:65-75`) marks an offering unbookable when no active schedule satisfies `(end_date is null or end_date >= current_date) and (recurrence <> 'none' or start_date >= current_date)`.
- **Likely cause** [inferred, from the schedule row checked on 2026-12-09]: Basic's schedule has `recurrence = 'none'`, `start_date = 2026-12-09`, `end_date` null. It passed the rule on 12-09 and fails from 12-10, because `start_date` is now before the database's `current_date`. Bookings are not blocked by that test: `booker/services/bookingAvailability.service.ts` only refuses dates before `schedule.startDate`, so the Dates step should still offer dates from today. That would make the badge and the booking step disagree. Confirm with the production SQL in the report, and by opening the Dates step.
- **Second possible cause** [inferred]: "Upgraded" has no data seen yet. If it has no active schedule, the same rule marks it unbookable. The SQL distinguishes the two.
- **Not caused by the migration push** [code + doc]: the function comes from `20261004000002`, which the 2026-12-01 production release already included (`.plans/2026-11-29-vendor-offerings-share-page.md`, "Shipped"). The 2026-12-09 push did not touch it.
- **Design question** [inferred]: for a date-granular offering, `start_date` is the first available date of an open-ended schedule, not a one-off event. The rule appears to treat it as one. This needs a decision before any change. Nothing has been changed.
- **Timezone note** [code]: `current_date` is the database server's date, which is UTC. Between midnight and 08:00 Manila time the rule can disagree with booker's date.
- **Confirm (read-only, production SQL editor):**
  1. `select o.name, o.is_active, s.id, s.is_active as schedule_active, s.start_date, s.end_date, s.recurrence, current_date as db_today, (s.end_date is null or s.end_date >= current_date) as open_ok, (s.recurrence <> 'none' or s.start_date >= current_date) as start_ok from public.offerings o join public.vendors v on v.id = o.vendor_id left join public.schedules s on s.offering_id = o.id where v.name ilike 'IDEAL IGNITE%' and o.name ilike 'Ideal Virtual Office%';`
  2. Open the Dates step for "Ideal Virtual Office Basic (6 months)" in booker: if dates from today are offered, the badge is wrong.
- **Update 2026-12-11 (query results):** the first hypothesis is **refuted** for the rows returned. "Ideal Virtual Office Basic" (`ccaed743-…`) and "Ideal Virtual Office Upgraded" (`6202fb42-…`) are both active, each with an active schedule starting 2027-01-01 with no end date, so both pass `open_ok` and `start_ok` on db_today 2026-12-11 [run, by the user]. Neither row should be in `get_unbookable_offerings()`, so either the cards are showing different offering rows, or the list the cards use is stale. Note: the Basic row returned has a different id from the one checked on 2026-12-09 (`c8b45257-…`, schedule `ec6cb791-…`, start 2026-12-09), and its name no longer carries "(6 months)". Either the vendor edited or recreated the offering and schedule, or there are several rows under this name. Next: check the id membership for every IDEAL IGNITE offering, including inactive ones, to match the ids on the screen (see the chat report).
- **Update 2026-12-11 (membership query):** the two cards in the screenshot match the current rows "Ideal Virtual Office Basic" (`d7a0b71c-a740-4048-aed4-440ae2542cce`, ₱5,000) and "Ideal Virtual Office Upgraded" (`d2dba392-d6cb-41fb-9479-80c66c77fd46`, ₱9,500). Both are active, and both have `shows_no_dates_yet = false` [run, by the user]. The database therefore does not flag either offering. The offering checked on 2026-12-09 (`c8b45257-…`) is no longer in the vendor's offering list, active or inactive, so it was removed or recreated [run]. Most likely explanation, not confirmed: the vendor recreated its offerings after the screenshot was taken, so the badge came from the earlier rows. This also means the ISS-08 in-app check was made on the old "(6 months)" offering, not on the current rows. The current rows need their own Dates-step check. Status stays Open until the user decides.
- **Update 2026-12-16 (second offering, root cause confirmed):** a different row shows the same badge: "Toyota Innova" (Autogo Car Rental, Mabalacat; offering id held by the user, not recorded here). Its one schedule (`1c4ad27f-d300-4162-b064-dfd0939ee908`) is active, `recurrence = 'none'`, `start_date 2026-12-14`, `end_date 2027-01-31`, created 2026-12-13 [run, by the user]. On db_today 2026-12-16 the RPC lists it (`listed_as_no_dates_yet = true`), while the Offering page's rule is true (`offering_page_live = true`). The vendor has no other schedules. This is the first confirmed instance; the 2026-12-11 refutation covered rows that were never listed.
  - **Mechanism** [code]: `get_unbookable_offerings()` (`backbone/supabase/migrations/20261004000002_unbookable_offerings.sql`, the `not exists` predicate) requires `recurrence <> 'none' OR start_date >= current_date`, so a one-time schedule counts only if its single date is today or later. For a date-granular offering (day/week/month) that row is a range, and `end_date` is the last day. The booker's own rule agrees: `isOccurrence` in `booker/services/schedules.service.ts:106-111` returns true for every date in `start_date..end_date` when `isDateGranular`, and `booker/lib/slots.ts:217-230` documents the range. The RPC and the booker calendar therefore disagree about the same row.
  - **Booking itself** [code + inferred]: the Dates step should offer 16 Dec to 31 Jan, because a range is available from its `start_date` and the calendar's own past-day cutoff removes days already gone. Not checked in the app; the Innova's `duration_unit` was not read from its row (inferred to be `day` from "Booked by the day").
  - **Open question answered:** the design question above is settled. For date-granular offerings `start_date`..`end_date` is the availability range, so the RPC must not treat `recurrence = 'none'` as a single date.
  - **Fix direction** (not applied; a migration needs the user's approval): in the same `not exists` predicate, let a date-granular row count as live when `end_date` is null or `>= current_date`, whatever its `start_date`. In SQL: `and (s.recurrence <> 'none' or s.start_date >= current_date or o.duration_unit in ('day','week','month'))`. The rest of the predicate is unchanged, so time-granular one-time schedules keep their rule. The header comment ("errs toward bookable") needs the same correction. Verify on local Supabase before any production push, using the local read-only SQL rule.
  - **Status and owner unchanged** (Open, the user). Nothing was changed in the database or the app.
  - **Migration written 2026-12-16** (user asked for it): `backbone/supabase/migrations/20261216000001_unbookable_offerings_date_ranges.sql`. Not applied to any database; production push is the user's. Local test, each in a transaction rolled back [run]: the function's output on the local seed differs from before by exactly three offerings, all day-granular one-time schedules with a past `start_date` and an open `end_date` (Equipment Hire, Van Rental, RS Test Day Hire); nothing was added to the list. Grants after apply: `authenticated`, `service_role`, `postgres`, no `anon`. Negative cases: an expired day range stays unbookable, and a time-granular one-time schedule with a past start stays unbookable. Booker's Dates step for the Innova has not been checked in the app.
  - **Re-verified 2026-12-16 on the user's local DB, with the migration applied** [run]: the live function matches an independent oracle of the rule (31 = 31 ids). Against the pre-migration function (rolled back): 34 → 31, the three removed being exactly the day-granular one-time schedules with a past start and an open end. Called as an authenticated active user, the list has 31 ids, and "RS Test Day Hire" (the seed's Innova-shaped row) is not in it. `get_date_booking_availability` returns dates 16–20 Dec for that schedule. Anon is refused. Seed data was not changed.
  - **Browser check 2026-12-16, local booker on :3002, signed in as a seeded test user** [run]: Explore shows 2 "No dates yet" chips, both on hourly offerings (Beginner Group Class, RS Test Free Consult), which the migration does not touch. RS Test Day Hire has no chip. Its Offering page enables "Check dates", and the calendar offers 18–20 Dec. 14–15 Dec are past, 17 Dec is blocked by a vendor `schedule_blocks` row, and the range ends 20 Dec. Screenshots are in the session scratchpad (`shots/`).
  - **Staging check 2026-12-16, `https://staging-booker.ezzy.ph`, v0.36.1, signed in by the user, read-only** [run]: "Toyota Innova" is not on staging at all, so the Innova case cannot be checked there. Explore shows 7 "No dates yet" chips, for offerings priced per hour, plus "S4 Test Day Rental" (₱0 / day). That one has no schedule: its Offering page says the vendor has not published dates, so its chip is correct. No staging offering with the Innova shape was found, so the migration's effect on staging is not yet observed in the app. The database check (migration applied, function body, candidate list) is still to be run on staging by the user.
  - **Staging database check, run by the user 2026-12-16** [run]: migration `20261216000001` is **not recorded** on staging, and the live function is still the old body (`like '%duration_unit in%'` = false). Two staging offerings match the Innova shape and are still listed as unbookable: "Toyota Vios" (`802aaa59-106f-4436-ae4c-4a3d2d5fb983`, day, one-time, start 2026-08-21, end 2026-12-31) and "Mitsubishi Mirage (5 seater)" (`99b7bb09-d83d-49a6-9119-c3041c01357e`, same dates). The Vios still returns `still_listed = true`. So the migration has not reached staging, and the fix is untested there.
  - **Staging browser check after the push, 2026-12-16, read-only, v0.36.1** [run]: Explore search for "toyota vios" and "mirage" finds both, with no "No dates yet" chip on either. "Toyota Vios" (Papa Domz Car Rental, City of Talisay) opens its Dates step, which offers 16–31 Dec (14–15 Dec past; range ends 31 Dec). The Mirage's Dates step was not opened. The staging database queries after the push are with the user and not yet re-run here.
  - **Staging SQL attempt 2026-12-16 via the read-only role (`service=rs-staging`, `claude_ro`):** the staging pooler closed the connection during login on three attempts, so none of the four queries ran. Not diagnosed further: no other credential was tried. The role may be torn down or its password changed (`architecture/staging-readonly-role.md`). The queries are still to be run.
  - **Staging SQL, retried 2026-12-16 with `claude_ro` (BYPASSRLS on, not superuser), read-only transactions** [run]: the connection worked on the fourth attempt. Query 1 (`supabase_migrations` row) was refused, `permission denied for schema`, which is outside the role's documented scope; not widened. **Query 2 (new function body live): `true`.** Query 3 (candidates): Toyota Vios and Mitsubishi Mirage (5 seater), as expected. Query 4 (`still_listed`) was refused, `permission denied for function` (no EXECUTE for `claude_ro`; not granted). Instead the rule was evaluated as a read-only `SELECT`: neither offering is flagged, as expected. So the fix is live on staging, and the function's own output is still unverified there. Pending: `supabase migration list` run by the user, to confirm the migration record.
  - **Production, 2026-12-16, after the user pushed `20261216000001`** [run, by the user]: migration recorded (query 1), new function body live (query 2 `true`), the Innova's offering id is not in `get_unbookable_offerings()` (query 3 `false`). The user did the production booker check of the Innova's card and Dates step themselves; the result was not reported to the agent, so it is unconfirmed here. Status stays **Open**: only the user closes this issue. Still open: the production `supabase migration list` run, and the backbone commit `b5bef44` (local on `feature/fix_innova`, not pushed by this session).


## ISS-10 — A vendor cannot delete an offering that has any booking, including a cancelled one

- **Severity:** low · **Status:** Open · **Owner:** the user (decision: keep the rule, or add an archive or hard-delete path) · **Plan:** none
- **Reported:** 2026-12-11, by the vendor: an old offering cannot be deleted because it has a "cancelled" booking.
- **Verdict** [code]: this is the intended behaviour, not a crash, and it can happen. Every booking row points at its offering and schedule with `on delete restrict`, and status does not change that: `bookings.offering_id` and `bookings.schedule_id` (`backbone/supabase/migrations/20260507000004_bookings.sql:23, :25`). Cancelling a booking changes its status and leaves the row in place. Nothing in the vendor app removes a booking row.
- **What the vendor sees** [code]: `deleteOffering` maps the FK refusal (`23503`) to a count-based message (`vendor/services/offerings.service.ts:109-130`). `countBookingsForOffering` has no status filter, so cancelled bookings are counted (`vendor/services/bookings.service.ts:246-253`). The message says "Cancelled and completed bookings count too" (`vendor/lib/offeringDeleteMessage.ts:49-53`). So the message is accurate. It doesn't say how to clear the booking, because there is no way for a vendor to do so.
- **Who can remove a booking** [code]: only a Command root user, by hard delete (`bookings.sql:154-160`, "Bookings are financial records"). The only other `delete from bookings` calls are in the kiosk route, for a row created moments earlier that then failed (`vendor/app/api/kiosk/booking/route.ts:215, :246, :273`). No cancel or refund action removes a row.
- **The workaround that exists** [code]: vendors can deactivate an offering (`toggleOfferingStatus`), which hides it from bookers without deleting it. This is the only route that works for a vendor with booking history.
- **Not confirmed** [inferred]: whether the vendor's offering is blocked by a cancelled booking or by a schedule. The count in the message decides it, so the vendor's exact message is the check.
- **Decision for the user:** keep the rule, and tell vendors to deactivate instead; or add an archive that hides an offering with history (its bookings stay, so no financial data is lost). Any hard delete would also cascade `booking_transactions`, status logs, disputes and attachments (`on delete cascade`), so it needs a plan. Nothing has been changed.
