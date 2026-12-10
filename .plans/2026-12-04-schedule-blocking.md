# Schedule blocking — vendor closes dates on a schedule, with a booker-visible comment

**Date:** 2026-12-04
**App / scope:** `backbone/` (schema, RPCs, guards) · `vendor/` (schedule page, block form) · `booker/` (Step 3 date grid, offering notice). Cross-app: approved as part of the proposal the user accepted on 2026-12-04.
**Status:** COMPLETE (2026-12-10). All in-scope items ✅, confirmed by the user on 2026-12-10. The staging race check (S4.5, with I5) and the production paid-booking check (P4) are handed to other teams; see "Handed to other teams". — release: staging ✅ · production ✅ (2026-12-09)
**TAOCP:** none applicable — overlap is an interval test on dates and times; no sort, hash, tree or numeric routine.
**Predecessors checked (§2, 2026-12-04):** `2026-08-04-vendor-schedule-calendar-and-availability.md` (COMPLETE), `2026-08-27-overnight-schedule-windows.md` (COMPLETE), `2026-08-03-offering-duration-and-booking-units.md` (COMPLETE). None plans closures or blocks. Lessons carried: G10 (trigger timing, from 08-03) and the schedule row lock (see F6).
**Prototype:** `.plans/previews/schedule-blocking-vendor/` and `.plans/previews/schedule-blocking-booker/` (approved 2026-12-04). Design reference only; not code.

> One-line framing: a vendor closes one or more schedules for a date range (optionally a daily time window) with one required comment; bookers see the closure as "Unavailable" with that comment, and no booking can cross a closure. The database is the authority; the UI mirrors it.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = blocker (schema, guards, RPCs), I# = important (data layer, UI, tests, copy), D# = decision, F# = finding, R# = read-only pre-check, S# / P# = staging / production release step. Numbers are plan-local; cross-plan references are qualified by app.

---

## ▶ RESUME HERE (updated 2026-12-10, plan closed)
- **Closed:** every in-scope item is ✅. The user confirmed on 2026-12-10 that everything except the handed-off items checks out. Release: S1–S4 staging checks done, P1–P3 production done on 2026-12-09.
- **Handed to other teams:** the staging race check (S4.5, and I5's last part) and the production paid-booking check (P4). Both are recorded under "Handed to other teams" below and are not open in this plan.
- **Still open, not closed here:** findings F24–F26 and F28–F32. None blocks production; the user has not closed them.
- **Watch out for:** production went live before the race check ran. The plan's staging gate normally forbids that, and the user chose it.
- **Docs:** updated 2026-12-09 (see Docs).
---

## Decisions already made (from the approved proposal, 2026-12-04)

- **D3 ✅ Scope:** a block applies to one or more **schedules**, never the whole vendor. (Grill Q1; resolved 2026-12-04.)
- **D4 ✅ Overlaps:** a save is **refused** while live bookings fall inside the block. The form lists them. No auto-cancel. (Grill Q2, Q6; resolved 2026-12-04.)
- **D5 ✅ Granularity:** whole dates **and** partial-day. A block is a date range with an optional daily window; the window applies to every date in the range and is only allowed on time-based schedules. (Grill Q3, Q5; resolved 2026-12-04.)
- **D6 ✅ Comment:** one required comment, 1–280 characters, booker-visible, plain text. No private note. (Grill Q4; resolved 2026-12-04.)
- **D7 ✅ Edit and remove:** a block is editable and removable until its first date (Manila time). Once started or ended it is read-only. Removal asks for confirmation and is a soft delete (`removed_at`), so history is kept. (Grill Q7; resolved 2026-12-04.)
- **D8 ✅ Booker view:** blocked days are an "Unavailable" state with a stripe, a × and the word in the legend; tapping a blocked day shows the comment under the grid; a current block shows as a notice on the offering page. (Grill Q8; resolved 2026-12-04.)
- **D9 ✅ Notifications:** no new notifications. Blocked dates cannot hold new bookings. Overlapping bookings are cancelled by the vendor through the existing flow, which already emails the booker (see F3). (Recommended default; resolved 2026-12-04.)
- **D10 ✅ Time zone:** partial-day windows are local clock times for Asia/Manila (all seeded vendors are in the Philippines). "Started" and "in the past" use the Manila date. (Recommended default; resolved 2026-12-04.)
- **D11 ✅ Mobile apps:** out of scope for this plan. The booking guard in the database still applies to mobile bookings (F7). (Recommended default; resolved 2026-12-04.)

## DECISIONS

- **D1 ✅ resolved 2026-12-04 → (c), seed left alone.** The car-rental example. The seed has **no car rental vendor** (`backbone/supabase/seed.sql`; Loop Mobility Rentals, the `b_ride` block, has offerings and no schedules).
  - (a) Add a schedule to Loop Mobility in the seed so the example is bookable. Touches `backbone/supabase/seed.sql` (seed data, not a migration).
  - (b) Add a new car rental vendor to the seed.
  - (c) Leave the seed alone; the example is demo-only.
  - **Recommendation:** (c). The feature does not depend on seed data.
- **D2 ✅ resolved 2026-12-04 → (a), keep both copies and add a parity test.** Duplicated availability logic (F2). `booker/services/schedules.service.ts:412` (`spanAvailable`) and `vendor/lib/slotAvailability.ts:184` (`spanAvailable`) are separate copies.
  - (a) Keep both, add the block rule to each, and add a parity test that runs the same fixtures through both.
  - (b) Move the rule to a shared module used by both apps. Cross-app refactor.
  - **Recommendation:** (a). The database guard (B2) is the authority; the copies decide only what the UI offers.
- **D12 ✅ resolved 2026-12-04 → functions only (RPC-only writes).** Who can write blocks. The plan writes blocks **only through RPCs** (B3), so the RPCs can hold the schedule row lock (F6). Direct table writes are not granted to `authenticated`. Alternative: direct insert/update policies (as `schedules` does, `20260507000002_schedules.sql:141-150`), which would leave the race open unless a trigger takes the lock.
  - **Accepted:** RPC-only writes.
- **D13 ✅ resolved 2026-12-04 → (a), refuse while paid bookings overlap.** Overlapping bookings that were paid (F3, R1). Evidence: `bookings.is_paid` records payment (`20260518000001`, `20261111000001`). Refunds are Command-only, and **`cancelled` has no outgoing status transition**, so a booking cancelled while paid can never be recorded as `refunded` (`20261003000001`, the transition arms and the default refusal).
  - (a) **Recommended.** The save is refused while any **paid** overlapping booking exists; the vendor sees them marked "Paid: Command refunds first". Command refunds from `pending`/`confirmed` to `refunded`, which frees the range (`refunded` is not live). **Unpaid** overlapping bookings are cancelled by the vendor, as D4. The vendor UI offers Cancel only for unpaid bookings (I3).
  - (b) Vendor cancels paid bookings as well. **Rejected:** the money could not be recorded as refunded afterwards (F3).
  - (c) Vendor cancel with no "Booking Rejected" email. Needs a new cancel path; follow-up plan.
  - **Accepted with the approval of this plan:** (a). Copy for unpaid cancels ("Booking Rejected" email) is in I6.

## FINDINGS

- **F1 ✅ verified 2026-12-04:** no car rental vendor in the seed; Loop Mobility Rentals has offerings and no schedules (`backbone/supabase/seed.sql`, `b_ride` block; the seed comment at `seed.sql:476` also says this plan's first seed run kept schedules out).
- **F2 ⬜ (see D2):** duplicated span logic in booker (`booker/services/schedules.service.ts:412`) and vendor (`vendor/lib/slotAvailability.ts:184`).
- **F3 ✅ verified 2026-12-04 (read-only):**
  - Vendor cancel is a direct update: `vendor/services/bookings.service.ts:169` sets `status: "cancelled"` and `rejection_reason`.
  - The notification trigger reads any cancel with a `rejection_reason` as a **vendor rejection** and emails "Booking Rejected" (`20261003000001`, the comment around line 246).
  - Vendors may cancel only from `pending` or `confirmed` (`20261003000001`, the status arms around lines 113 and 121).
  - Refunds (`refunded`) are Command-only (`20261003000001`, lines 60–70).
  - **Consequence:** the prototype's overlap-screen line "Refunds follow your cancellation policy" is not accurate. It must change (I6). D13 (a) keeps the vendor from cancelling paid overlaps **in the UI only**; the database still allows it (F10).
- **F4 ⬜ Edit uses the add form:** the prototype's Edit reuses the add form. I3 needs an edit mode pre-filled from the block.
- **F5 ✅ verified 2026-12-04:** the status set is `pending, confirmed, fulfilled, in_progress, returned, completed, disputed, cancelled, refunded` (`20260801000002_booking_fulfilment_states.sql`). The existing availability functions treat only `cancelled` and `refunded` as free (`20260828000001_schedule_window_minutes_expand.sql:389`; `20261203000001` line 29). This plan uses the same rule.
- **F6 ✅ verified 2026-12-04 (race):** `check_booking_placement` takes `select … from schedules … for update` before its checks (`20260828000001`, the function body from line 248; the lock is around its line 283). A save that also locks the schedule rows, in the same order, serialises against bookings. Without that, a booking and a save could both pass. B3 relies on this.
- **F7 ✅ verified 2026-12-04:** mobile bookings also insert into `bookings`, so the database guard in B2 applies to them even though the mobile UI is out of scope. I5 tests this.
- **F8 ✅ verified 2026-12-04 (architecture):** no conflict. `architecture/auth-and-roles.md:768` lets bookers read active schedules only; this plan keeps bookers off `schedule_blocks` and reads them through B4. `architecture/schema.md` does not describe blocks; it will be updated at close.
- **F9 ✅ verified 2026-12-04:** `get_booker_contacts` (`20260620000002`) already shows booker names to vendor admins, so the overlap list may show names. It does not show contact details here.
- **F12 ✅ found and fixed 2026-12-04 (round 4, by test):** the window test compared times of day, so a booking that crosses midnight (22:00 on the 13th to 02:00 on the 14th, stored as `end_date` + `end_time` by `20260828000001:166-168`) was accepted into a 00:00–03:00 window on the 14th. Fix: one shared rule, `schedule_block_hits`, comparing timestamps per blocked date (B2 step 1a), used by the guard and the save. The client copies must follow it (I2, I7).
- **F13 ✅ found and fixed 2026-12-04 (round 4, by test, security):** `save_schedule_block` trusted the client's `p_group_id`. Vendor W, passing vendor V's group id with W's own schedule, soft-deleted V's block and added a row to V's group. Fix: a new block passes `null` and the server picks the id; an edit must name a live group of the caller's vendor; every group statement also filters by `vendor_id`.
- **F14 ✅ found and fixed 2026-12-04 (round 4):** `on delete restrict` on `schedule_id` would make a vendor's schedule delete fail once the schedule ever had a block (soft-deleted rows stay). Schedules are hard-deleted (`vendor/services/schedules.service.ts:164`). Fix: `on delete cascade` on both FKs, as `schedules.vendor_id` does.
- **F15 ✅ verified 2026-12-04:** the guard's message is not mapped anywhere. Booker puts it in the generic `"error"` bucket (`booker/lib/bookingInsertError.ts:19-24`); the kiosk route returns it raw with HTTP 500 (`vendor/app/api/kiosk/booking/route.ts:192-196`). Fix in I4 and I7.
- **F16 ✅ verified 2026-12-04:** two surfaces the plan missed. The booker's time-slot list (`getSlotsForDate`, `booker/services/schedules.service.ts:209`) must drop slots inside a window (I2). The vendor **kiosk** offers dates and slots from `vendor/lib/slotAvailability.ts` (`vendor/components/kiosk/KioskBooking/useKioskBooking.ts:255`, `:286`), so it would offer closed dates and then fail (I7).
- **F17 ✅ verified 2026-12-04:** the trigger is `before insert` only (`20260803000005:213-216`) and no later migration redefines `check_booking_placement` (only `20260803000005` and `20260828000001` define it), so `20260828000001` is the body to copy. Bookings have no reschedule path that changes dates (checked `vendor/services/bookings.service.ts`), so an update cannot move a booking into a block.
- **F18 ✅ updated 2026-12-04:** `updated_at` was never maintained; B1 now adds the repo's `set_updated_at()` trigger.
- **F19 ✅ found and fixed 2026-12-04 (Stage 1, writing B1):** against the `schedules` pattern and the Supabase checklist. (a) The vendor read policy lacked `public.is_active()`, which `schedules` requires (`20260507000002_schedules.sql:123-129`), so a deactivated vendor admin could still read blocks. Added. (b) `schedule_id` had only a partial index, which the cascade from `schedules` cannot use to find removed rows; now a full index `schedule_blocks_schedule_idx`. (c) `created_by` had no index (every FK column gets one); added `schedule_blocks_created_by_idx`. Tests T25 (inactive admin and other vendor read nothing) and T26 (no direct writes) added.
- **F20 ✅ noted 2026-12-04 (pattern, not changed):** the command-admin read policy has no `is_active()` check. It copies `schedules` exactly (`20260507000002_schedules.sql:132-138`), so a suspended command admin keeps reading both. Pre-existing across tables; left as is to match the pattern. Flag to the user if it should change platform-wide.
- **F21 ✅ found and handled 2026-12-05 (Stage 3, writing I1):** Postgres `btrim(text)` strips only spaces, so `char_length(btrim(comment))` counts a trailing newline or tab, while JavaScript `trim()` strips all whitespace. A 280-character comment ending in a newline would pass the form and be refused by the table's check. Handled in I1 without a schema change: `saveScheduleBlock` sends `comment.trim()`, and `blockCommentLength` counts code points (`[...s]`), as `char_length` does, not UTF-16 units. Confirmed on local: `char_length(btrim(E'  x\n'))` = 2; 280 emoji = 280.
- **F22 ✅ decided in build 2026-12-05 (Stage 4, I3):** the prototype gives each block a title ("Fleet servicing week"), but neither the plan nor `schedule_blocks` has a title column, and D6 settled on one comment only. Block cards head with their dates (and daily window) instead; no schema change. The daily window uses 15-minute selects rather than `<input type="time">`, because a native time input cannot express `24:00`, which is how a window running to midnight is stored.
- **F23 ✅ decided in build 2026-12-05 (Stage 4, I3):** the overlap list's Cancel uses the Bookings page's existing write (`rejectBooking`, status `cancelled` with a reason), after a confirm, with the block comment as the reason the booker is emailed. It appears only for unpaid `pending`/`confirmed` bookings (`overlapAction`, D13 a). Adding a calendar legend entry changed the committed `/ui-gallery` `schedule-light`/`schedule-dark` baselines (163 and 165 pixels, the legend only); both regenerated scoped and stable on two re-runs.
- **F26 ⬜ found 2026-12-06 (Stage 5, pre-existing, not this plan):** booker's `step3date-light` and `step3date-dark` visual baselines fail (697 px, the duration select only). Booker commit `cc2c32c` ("Keep duration choices compact", 2026-12-04 12:39) made the select fit its text after `1479717` (08:45) committed those baselines full width; they were not regenerated. The other 230 tests pass with this stage's changes. Regenerating them (scoped `--grep step3date`) is the user's call; not done here. *Re-checked 2026-12-10: appears fixed — commit `0b745d5` "Re-record step3date baselines for compact picker" is on `master` and `develop`. Status left ⬜ for the user to close.*
- **F27 ✅ decided in build 2026-12-06 (Stage 5, I4):** (a) Step 3's "Unavailable (×)" legend entry shows only in a month that has an Unavailable day, so a vendor with no closures looks as before and no booker baseline changed. (b) The wizard loads closures beside the schedules (yesterday to +400 days, B4's limit) and Step 3 waits for both, so a closed date is never offered and then withdrawn. (c) A "closed" refusal (F15) toasts "<vendor> has closed these dates: “<comment>” Please choose another date.", clears the time, reloads the closures and returns to the schedule step. (d) Date mode: a span that runs into closed dates shows the preview's alert and disables Next (`spanConflict` in `useBookingWizard`). (e) Offering page: the notice shows the closure in progress or starting within 30 days, as "Unavailable <dates>[, <window> each day]" with the comment and the vendor's name; its open-slot list now also subtracts closures (F16), since the closures are loaded there anyway. (f) `fmt24to12("24:00")` returns "12:00 PM" (pre-existing in `booker/lib/utils.ts`); the notice uses its own label (`blockWhenLabel`, "midnight") rather than changing that shared function.
- **F28 ⬜ found 2026-12-06 (Stage 5, out of I4 scope):** Home's "Available today" (`booker/components/home/HomePage/useHomePage.ts`, `getSlotsForDate` without blocks) can still offer a slot inside a closure. Choosing it opens the wizard; Step 3 no longer lists the slot, but the preselected time is kept, so the booking reaches the database and is refused with the comment (F27 c), which then sends the booker back to Step 3. Safe, but a wasted trip. Fix in a follow-up: load closures for Home's candidates, or drop a preselected time Step 3 does not offer. *Re-checked 2026-12-10: still true — `components/home/HomePage/useHomePage.ts:84` passes `getSlotsForDate` with no closures.*
- **F29 ⬜ found 2026-12-06 (Stage 5, L5.4):** in date mode the duration hint and select ignore closures: from Wed 16 Dec on RS Test Day Hire it still says "Choose 1–5 … Available through December 20" although 17 Dec is closed. Choosing 2 or more shows the span alert and disables Next (F27 d), so no bad booking is possible. Cosmetic; a follow-up could cap the maximum at the first closed date (`booker/lib/slots.ts` span maximum, fed the blocks). *Re-checked 2026-12-10: still true — `lib/slots.ts` takes no closure input, so the duration maximum ignores closures.*
- **F30 ⬜ found 2026-12-06 (Stage 5, L5.6):** on an overnight schedule the striped date can be the day **before** the closure's date. Cooking class runs 23:00 for 14 hours; closing Thu 10 Dec removes the Wed 9 Dec occurrence's after-midnight slots (on 10 Dec) and the 10 Dec 23:00 start, so 9 Dec (already without its 23:00 start, closure B2) has no slots and is striped, while 10 Dec stays selectable with its after-midnight slots on 11 Dec. This is the agreed timestamp rule (F12), identical to the guard and vendor, so it is correct; the booker calendar is keyed on the occurrence's start date. From reading (not tapped in the run): the note's comment comes from `blockOnDate`, which looks for a closure **dated** the tapped day, so tapping 9 Dec here shows B2's comment rather than the 10 Dec closure's, and with no closure dated 9 Dec the note would show its title with an empty comment (`booker/components/booking/steps/Step3Schedule/useStep3Schedule.ts:131`). Fix in a follow-up: fall back to the closure that covers the occurrence's slots. Also for the user: should the vendor form warn that closures on overnight schedules reach into the previous evening's occurrence? No change made. *Re-checked 2026-12-10: mechanism still true — `useStep3Schedule.ts:131` takes the note's comment from `blockOnDate`; the browser case was not re-run.*
- **F31 ⬜ found 2026-12-06 (Stage 5, L5.3, L5.5):** offering notice wording. (a) A one-day window reads "Unavailable December 8, 1:00 PM to 2:00 PM each day"; "each day" only fits a range. (b) It names the earliest live closure, even one on a day the schedule does not run (Court Rental shows "Unavailable December 6" for a Sunday closure while the Monday 7 Dec closure that does matter is not mentioned). Cosmetic; a follow-up could drop "each day" for one date and skip closures with no effect on the schedule. *Re-checked 2026-12-10: (a) still true — `lib/scheduleBlocks.ts:112` appends "each day" to any window; (b) not re-checked.*
- **F32 ⬜ found 2026-12-07 (S4 staging, S4.8) — pre-existing, not caused by this plan:** booker's `fmtDate` (`booker/lib/utils.ts:31`) parses a `YYYY-MM-DD` `booked_date` with `new Date(iso)`, which is UTC midnight, then formats in the viewer's timezone. Any viewer west of UTC sees every booking one day early in Activity (`BookingList`, `UpNextCard`, `NeedsYouCard`): the test browser (America/Toronto) showed Ben's 22 Dec booking as Dec 21, and older bookings the same way (vendor 2026-08-12 / 07-18 / 05-31 vs booker Aug 11 / Jul 17 / May 30). Manila viewers (UTC+8) are unaffected, so real users likely never see it; testers abroad will. Fix direction: parse as local (`${iso}T00:00:00`) or format with `timeZone: "Asia/Manila"`, as `lib/scheduleBlocks.ts:109` already does. Screenshot `/tmp/claude-1000/s/872534934652/scratchpad/shots/s4_8d-booking-detail.png`. *Re-checked 2026-12-10: still true — `lib/utils.ts:31` still uses `new Date(iso)`; 13 call sites, including Activity and the booking detail.*
- **F33 ✅ found 2026-12-07 (user, on staging); fixed and verified 2026-12-08:** vendor Schedule Maker on wide screens put the Blocks section after the whole calendar/schedule-list grid, so with a long schedule list it sat far below the calendar. Fixed on local 2026-12-07 in `vendor/components/schedule/SchedulePage/SchedulePage.tsx`: Blocks is now row 2 of the same grid (`lg:grid-rows-[auto_1fr]`, list `lg:row-span-2`, Blocks `lg:col-span-3 lg:self-start`), so it starts right under the calendar; phone order unchanged (calendar → list → Blocks). Verified: `tsc` 0, lint 0; local browser at 1600 px — Blocks top 16 px below the calendar, list on the right; at 390 px — Blocks after the list, no horizontal scroll. Committed `3257814` on vendor `release/version-0.65.0`, pushed and deployed to staging; the user checked it on staging (2026-12-08). No visual baseline covers this page.
- **F34 ✅ found 2026-12-07 (user); fixed and verified 2026-12-08:** in vendor's Add a block form the date fields, daily-window dropdowns and comment box had no inner padding, so text touched the border (`.sp-input` sets none; the form's `.field` / `.text` only set height). Fixed on local 2026-12-07 in `vendor/components/schedule/ScheduleBlockFormModal/ScheduleBlockFormModal.module.css`: `.field` padding `0 12px`, `.text` padding `10px 12px` (other vendor forms pad `.sp-input` 12–14px). Verified in a local browser, both themes: computed padding 12px each side on the dates and 10px/12px on the comment box. No visual baseline covers this form. Committed `aae7403` on vendor `release/version-0.65.0`, pushed and deployed to staging; the user checked it on staging (2026-12-08).
- **F24 ⬜ found 2026-12-06 (Stage 4, L4.9):** the local notification-email pipeline is not configured on this machine (no `edge_function_base_url` / `notification_email_secret` vault secrets, no `functions serve`, mail catcher empty), so the "Booking Rejected" email from the overlap Cancel could not be observed locally. The cancel itself is the Bookings page's existing `rejectBooking` write, verified by SQL. Moved to staging S4 check 8. Setting the local pipeline up (`architecture/email-local-run-quickstart.md`) is the user's call. *Re-checked 2026-12-10 (read-only): still true — local vault has no secrets (`vault.secrets`, 0 rows); mail catcher on 54324 is up. Config only.*
- **F25 ⬜ found 2026-12-06 (Stage 4, pre-existing, not this plan):** the kiosk day chips and the vendor Schedule calendar take "today" from the browser's clock. With the machine on EST at 08:18 Manila on 6 Dec, the kiosk showed "Today · Dec 5" and the calendar highlighted 5 Dec. Block state ("In progress", read-only) uses `phToday()` and was right. Harmless on a Manila device; flag only, fix in its own plan if wanted. *Re-checked 2026-12-10: partly stale — vendor schedule calendar now uses `phToday()` (`useSchedulePage.ts:143`); kiosk still uses `new Date()` (`useKioskBooking.ts:136`, `:168`).*
- **F11 ✅ found and fixed 2026-12-04 (round 3, by test):** `save_schedule_block` could replace a **started** block: it removed the started rows (the trigger allows `removed_at`) and inserted rows for a different schedule. Fix: the save refuses any group with a started row. Test: `behaviour.sql` T15 in the scratchpad, now passing.
- **F10 ✅ verified 2026-12-04 (pre-existing gap, not in this plan's scope):** the status trigger lets a vendor cancel a `confirmed` booking (`20261003000001`, the `confirmed` arm), whether or not it is paid. A cancelled booking cannot then move to `refunded`. A paid booking cancelled by a vendor today may have no refund path in the status model. Flag to the user; fix in its own plan.

---

## BLOCKERS

### B1 — Schema: `schedule_blocks`, RLS, grants, triggers  ✅ DONE (2026-12-04) — migration `20261204000001` written, applied locally by the user, structure verified read-only, and the I5 B1 checks passed on local (see I5 results)
**Approval gate:** schema change (core rules → Ask Before). Not applied until the user says go. The user applies migrations locally and on staging.
**File:** `backbone/supabase/migrations/20261204000001_schedule_blocks.sql` (written 2026-12-04, after `20261203000001`). **Not applied:** the user applies it locally and runs the I5 "Table and triggers" and "RLS and grants" checks.
**Exact change (the migration body, kept identical to the file):**

```sql
create table public.schedule_blocks (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null,
  -- cascade on both, as schedules.vendor_id does: schedules are hard-deleted by vendor
  -- admins (vendor/services/schedules.service.ts), and a block has no meaning without
  -- its schedule. restrict would make that delete fail for any schedule that ever had a
  -- block, removed ones included (plan F14).
  vendor_id    uuid not null references public.vendors(id)   on delete cascade,
  schedule_id  uuid not null references public.schedules(id) on delete cascade,
  start_date   date not null,
  end_date     date not null,
  window_start time,
  window_end   time,
  comment      text not null check (char_length(btrim(comment)) between 1 and 280),
  -- set null: the block outlives the profile of whoever made it.
  created_by   uuid references public.profiles(id) on delete set null,
  removed_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint schedule_blocks_dates_order  check (end_date >= start_date),
  constraint schedule_blocks_window_shape check (
    (window_start is null and window_end is null)
    or (window_start is not null and window_end is not null and window_start < window_end)),
  constraint schedule_blocks_no_overnight check (window_end is null or window_end <= '24:00'::time)
);

comment on table public.schedule_blocks is
  'Closures of one or more schedules for a date range, optionally a daily time window. Written only through save_schedule_block / remove_schedule_block, which refuse a closure over live bookings. The comment is booker-visible.';
comment on column public.schedule_blocks.group_id is
  'One vendor save = one group, spanning the schedules chosen in it. Edit and remove act on the group.';
comment on column public.schedule_blocks.window_start is
  'Optional daily window (Asia/Manila clock time), applied to every date in the range. Only on a time-based schedule (start_time not null).';
comment on column public.schedule_blocks.comment is
  'Shown to bookers as plain text. 1 to 280 characters after trimming.';
comment on column public.schedule_blocks.removed_at is
  'Soft delete. Only a block that has not started may be removed; a removed block keeps its row as history.';

-- schedule_id: full index (not partial), so the booking guard's lookup and the cascade
-- from schedules, which must also find removed rows, both use it.
create index schedule_blocks_schedule_idx   on public.schedule_blocks (schedule_id);
create index schedule_blocks_vendor_idx     on public.schedule_blocks (vendor_id);
create index schedule_blocks_group_idx      on public.schedule_blocks (group_id);
create index schedule_blocks_created_by_idx on public.schedule_blocks (created_by);

alter table public.schedule_blocks enable row level security;

-- Vendor admins read their own vendor's blocks (incl. removed history).
create policy "vendor admins can read their schedule blocks"
  on public.schedule_blocks for select
  to authenticated
  using (
    public.is_active()
    and public.has_vendor_role(vendor_id, 'vendor-admin')
  );

-- Command admins read all blocks across all vendors.
create policy "command admins can read all schedule blocks"
  on public.schedule_blocks for select
  to authenticated
  using (
    public.is_portal_member('command')
    and (public.has_role('admin') or public.has_role('root'))
  );

revoke all on public.schedule_blocks from anon, authenticated;
grant select                         on public.schedule_blocks to authenticated;  -- writes are SECURITY DEFINER RPCs only (D12); no write policy
grant select, insert, update, delete on public.schedule_blocks to service_role;
-- service_role keeps the schema's default privileges as well; this table is not append-only,
-- so no revoke is needed for it (core rules: a GRANT only adds).

-- ── Triggers ─────────────────────────────────────────────────────────────────

-- A block's vendor must be its schedule's vendor, and a daily window needs a time-based
-- schedule. SECURITY DEFINER so the lookup sees the schedule whatever the caller's RLS.
create function public.schedule_blocks_check_vendor()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sched_vendor     uuid;
  v_sched_start_time time;
begin
  select s.vendor_id, s.start_time
    into v_sched_vendor, v_sched_start_time
    from public.schedules s
   where s.id = new.schedule_id;

  if v_sched_vendor is distinct from new.vendor_id then
    raise exception 'Block vendor does not match its schedule';
  end if;
  if new.window_start is not null and v_sched_start_time is null then
    raise exception 'A daily window needs a time-based schedule';
  end if;
  return new;
end $$;

create trigger schedule_blocks_check_vendor
  before insert or update on public.schedule_blocks
  for each row
  execute function public.schedule_blocks_check_vendor();

-- Once a block has started (its first date is today or earlier, Manila time), only
-- removed_at and updated_at may change (D7, D10). Reads only OLD/NEW, so it needs no
-- SECURITY DEFINER.
create function public.schedule_blocks_immutable_once_started()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.start_date <= (now() at time zone 'Asia/Manila')::date then
    if (new.id, new.group_id, new.vendor_id, new.schedule_id, new.start_date, new.end_date,
        new.window_start, new.window_end, new.comment, new.created_by, new.created_at)
       is distinct from
       (old.id, old.group_id, old.vendor_id, old.schedule_id, old.start_date, old.end_date,
        old.window_start, old.window_end, old.comment, old.created_by, old.created_at) then
      raise exception 'A block that has started cannot be changed, only removed';
    end if;
  end if;
  return new;
end $$;

create trigger schedule_blocks_immutable_once_started
  before update on public.schedule_blocks
  for each row
  execute function public.schedule_blocks_immutable_once_started();

-- The repo's existing helper (20260504000002), as schedules uses it.
create trigger schedule_blocks_set_updated_at
  before update on public.schedule_blocks
  for each row
  execute function public.set_updated_at();
```

**Trigger names:** `schedule_blocks_check_vendor`, `schedule_blocks_immutable_once_started` and `schedule_blocks_set_updated_at` are on this table only, so their order is not shared with `bookings` triggers.
**Blast radius (§8):**
- *Data:* additive; no existing rows. Nothing fails.
- *Lock:* `create table` and indexes on an empty table. Negligible.
- *Downstream:* hand-written types in `vendor/lib/types.ts` and `booker/lib/types.ts` (I1, I2).
- *Delete behaviour:* blocks are deleted with their schedule or vendor (`on delete cascade`, matching `schedules.vendor_id`). A vendor admin hard-deletes schedules (`vendor/services/schedules.service.ts:164`; policy `20260507000002_schedules.sql:163-169`); `restrict` would make that delete fail for any schedule that ever had a block (F14).
- *Reversibility:* a new migration that drops the table and its functions (this repo does not run down migrations). Nothing depends on it until B2–B4 apply.
**Coupling:** B2, B3 and B4 depend on this table. Ships before them.
**Verification:** machine — SQL checks in I5 (table, constraints, RLS, grants, both triggers). Local, run by the user.

### B2 — Guard: booking placement refuses closed dates and windows  ✅ DONE (2026-12-05) — in `20261204000002`, applied on local by the user; verified by the I5 Stage 2 local checks (see I5 results)
**Approval gate:** replaces a hot trigger function (core rules: schema). Not applied until the user says go.
**File:** new migration, not an edit. Replaces `public.check_booking_placement()` from its current body in `backbone/supabase/migrations/20260828000001_schedule_window_minutes_expand.sql` (function starts line 248; schedule row lock is line ~283).

**Exact change, step 1a — one overlap rule, used by B2 and B3 (F12).** Windows are compared as timestamps per blocked date, because a time booking can cross midnight (`check_booking_consistency` stores it as `end_date` + `end_time`, `20260828000001:166-168`; a midnight end is `24:00`, `:164`). Comparing times of day alone missed a 22:00–02:00 booking into a 00:00–03:00 window (tested 2026-12-04).

```sql
create function public.schedule_block_hits(
  k_start date, k_end date, k_win_start time, k_win_end time,
  b_date date, b_end_date date, b_start time, b_end time
) returns boolean
language sql immutable set search_path = public
as $$
  select k_start <= coalesce(b_end_date, b_date)
     and k_end   >= b_date
     and (k_win_start is null or b_start is null
          or exists (
            select 1
              from generate_series(greatest(k_start, b_date)::timestamp,
                                   least(k_end, coalesce(b_end_date, b_date))::timestamp,
                                   interval '1 day') d
             where tsrange(d::date + k_win_start, d::date + k_win_end)
                && tsrange(b_date + b_start, coalesce(b_end_date, b_date) + b_end)));
$$;
revoke all on function public.schedule_block_hits(date,date,time,time,date,date,time,time) from public, anon;
grant execute on function public.schedule_block_hits(date,date,time,time,date,date,time,time) to authenticated, service_role;
```
A booking with no times (a date-granular booking) on a windowed block counts as a hit: conservative, and a window is only allowed on time-based schedules (B1).

**Exact change, step 1b — helper (SECURITY DEFINER, because RLS on `schedule_blocks` hides blocks from the booker's own insert, F8):**

```sql
create function public.schedule_block_for_booking(
  p_schedule_id uuid, p_booked_date date, p_end_date date,
  p_start_time time, p_end_time time
) returns text
language sql stable security definer set search_path = public
as $$
  select k.comment
  from public.schedule_blocks k
  where k.schedule_id = p_schedule_id
    and k.removed_at is null
    and public.schedule_block_hits(k.start_date, k.end_date, k.window_start, k.window_end,
                                   p_booked_date, p_end_date, p_start_time, p_end_time)
  order by k.start_date
  limit 1;
$$;
revoke all on function public.schedule_block_for_booking(uuid,date,date,time,time) from public, anon;
grant execute on function public.schedule_block_for_booking(uuid,date,date,time,time) to authenticated, service_role;
```

**Exact change, step 2 — `check_booking_placement()` (copy the current body verbatim, then insert after line 283, its `for update` schedule lock, and before its first `raise exception`):**

```sql
  -- Closures: a live schedule block refuses the booking (B2).
  v_block_comment := public.schedule_block_for_booking(
    new.schedule_id, new.booked_date, new.end_date, new.start_time, new.end_time);
  if v_block_comment is not null then
    raise exception 'This schedule is closed for the selected dates: %', v_block_comment;
  end if;
```
Declare `v_block_comment text;` in the existing `declare` block.

**Why after the lock:** the lock serialises this booking against a concurrent save (F6). The helper must run after the lock is taken, or a save committed in between would be missed.
**Coupling:** B3 (the save takes the same lock). I4 must not ship before B2 is live, or a booker could still book a closed date.
**Blast radius:**
- *Data:* no rows change. Existing bookings are not re-checked.
- *Behaviour:* every booking path is affected (booker, vendor kiosk, mobile). Only bookings that overlap a live block are refused.
- *Hot path:* adds one indexed lookup (`schedule_blocks_schedule_idx`) per booking insert. Cheap.
- *Risk:* a copy error in the replaced function silently drops an existing check. Mitigation: the diff of the new body against `20260828000001` must show only the two additions (I5 test list).
- *Reversibility:* re-apply the previous body in a new migration.
**Verification:** machine — diff check of the function body; SQL checks in I5 (refused inside a block; accepted the day after; accepted once `removed_at` is set; refused for a time booking inside a window and accepted outside it; kiosk path refused). Local, run by the user.

### B3 — Save and remove RPCs (the only write path)  ✅ DONE (2026-12-05) — in `20261204000002`, applied on local by the user; verified by the I5 Stage 2 local checks (see I5 results)
**Approval gate:** part of the schema batch (D12, RPC-only writes).
**File:** new migration: `public.save_schedule_block(...)` and `public.remove_schedule_block(...)`, both SECURITY DEFINER, `set search_path = public`, `grant execute … to authenticated`.

**Exact change — `save_schedule_block`:**

```sql
create function public.save_schedule_block(
  p_vendor_id uuid, p_group_id uuid, p_schedule_ids uuid[],
  p_start date, p_end date, p_window_start time, p_window_end time, p_comment text
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_group uuid := coalesce(p_group_id, gen_random_uuid());  -- null = a new block; the server picks the id (F13)
  v_locked int;
  v_overlaps jsonb;
begin
  if auth.uid() is null or not public.is_active()
     or not public.has_vendor_role(p_vendor_id, 'vendor-admin') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  if p_start < v_today then raise exception 'A block cannot start in the past'; end if;
  if p_end < p_start then raise exception 'The last date is before the first date'; end if;
  if p_comment is null or char_length(btrim(p_comment)) not between 1 and 280 then
    raise exception 'The comment must be 1 to 280 characters';
  end if;
  if p_schedule_ids is null or cardinality(p_schedule_ids) = 0 then
    raise exception 'Choose at least one schedule';
  end if;

  -- Lock the schedules in id order, the same row lock check_booking_placement takes (F6).
  select count(*) into v_locked from (
    select id from public.schedules
     where id = any(p_schedule_ids) and vendor_id = p_vendor_id
     order by id for update) s;
  if v_locked <> cardinality(p_schedule_ids) then
    raise exception 'Unknown schedule for this vendor';
  end if;

  -- An edit must name a live group of this vendor. One message for "another vendor's" and
  -- "missing", so the call does not reveal other vendors' group ids (F13).
  if p_group_id is not null then
    if exists (select 1 from public.schedule_blocks where group_id = p_group_id and vendor_id <> p_vendor_id)
       or not exists (select 1 from public.schedule_blocks
                       where group_id = p_group_id and vendor_id = p_vendor_id and removed_at is null) then
      raise exception 'Block not found';
    end if;
    -- A started group is read-only (D7). Checked here, because a schedule swap would otherwise
    -- remove the started rows (the trigger allows removed_at) and insert new ones (F11).
    if exists (select 1 from public.schedule_blocks
                where group_id = p_group_id and removed_at is null and start_date <= v_today) then
      raise exception 'This block has started and cannot be edited';
    end if;
  end if;

  -- Overlapping live bookings: same live-status rule as the availability functions (F5),
  -- same overlap rule as the guard (schedule_block_hits, F12).
  select coalesce(jsonb_agg(jsonb_build_object(
           'booking_id', b.id, 'booked_date', b.booked_date,
           'end_date', coalesce(b.end_date, b.booked_date), 'status', b.status,
           'is_paid', b.is_paid)
         order by b.booked_date), '[]'::jsonb)
    into v_overlaps
    from public.bookings b
   where b.schedule_id = any(p_schedule_ids)
     and b.status not in ('cancelled', 'refunded')
     and public.schedule_block_hits(p_start, p_end, p_window_start, p_window_end,
                                    b.booked_date, b.end_date, b.start_time, b.end_time);
  if jsonb_array_length(v_overlaps) > 0 then
    return jsonb_build_object('status', 'overlaps', 'bookings', v_overlaps);
  end if;

  -- Edit = replace the group's rows (dates, window, comment, schedule set).
  update public.schedule_blocks set removed_at = now()
   where group_id = v_group and vendor_id = p_vendor_id and removed_at is null
     and schedule_id <> all(p_schedule_ids);
  update public.schedule_blocks
     set start_date = p_start, end_date = p_end, window_start = p_window_start,
         window_end = p_window_end, comment = btrim(p_comment)
   where group_id = v_group and vendor_id = p_vendor_id and removed_at is null;
  insert into public.schedule_blocks
    (group_id, vendor_id, schedule_id, start_date, end_date, window_start, window_end, comment, created_by)
  select v_group, p_vendor_id, s, p_start, p_end, p_window_start, p_window_end, btrim(p_comment), auth.uid()
    from unnest(p_schedule_ids) s
   where not exists (select 1 from public.schedule_blocks k
                      where k.group_id = v_group and k.schedule_id = s and k.removed_at is null);

  return jsonb_build_object('status', 'saved', 'group_id', v_group);
end $$;
revoke all on function public.save_schedule_block(uuid,uuid,uuid[],date,date,time,time,text) from public, anon;
grant execute on function public.save_schedule_block(uuid,uuid,uuid[],date,date,time,time,text) to authenticated, service_role;
```

**Exact change — `remove_schedule_block`:**

```sql
create function public.remove_schedule_block(p_vendor_id uuid, p_group_id uuid)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_removed int;
begin
  if auth.uid() is null or not public.is_active()
     or not public.has_vendor_role(p_vendor_id, 'vendor-admin') then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  -- Only a block that has not started can be removed (D7). A started block is read-only history.
  update public.schedule_blocks set removed_at = now()
   where group_id = p_group_id and vendor_id = p_vendor_id and removed_at is null
     and start_date > v_today;
  get diagnostics v_removed = row_count;
  if v_removed = 0 then
    raise exception 'Nothing to remove: the block is not found, or it has started';
  end if;
  return jsonb_build_object('status', 'removed', 'group_id', p_group_id);
end $$;
revoke all on function public.remove_schedule_block(uuid,uuid) from public, anon;
grant execute on function public.remove_schedule_block(uuid,uuid) to authenticated, service_role;
```
Removing a started group is refused: the update matches only groups whose first date is after today, and the function raises when nothing matches. D7 makes started blocks read-only, and the UI hides Remove for them.

**Concurrency:** the save and a booking both take `schedules … for update` in id order, so the overlap check sees every committed booking, and the booking's guard sees every committed block (F6).
**Validation:** the RPC repeats the checks the table would enforce, so a bad request gets a readable message rather than a constraint error.
**Coupling:** B2 (lock order, and the shared `schedule_block_hits`), I3 (the form depends on the response shape, fixed here: `{status: 'saved', group_id}` or `{status: 'overlaps', bookings: [{booking_id, booked_date, end_date, status, is_paid}]}`). A new block is saved with `p_group_id = null`; an edit passes the group's id.
**Blast radius:**
- *Data:* none on existing rows.
- *Lock:* row locks on the chosen schedules for the length of the save. Short.
- *Security:* SECURITY DEFINER, so the function checks the caller itself (`is_active`, `has_vendor_role`). Owner-only `search_path`.
- *Reversibility:* drop the functions.
**Verification:** machine — SQL checks in I5 (non-vendor refused; past start refused; comment bounds refused; overlap returns list and saves nothing; edit that moves into a booking refused; started block not removable; concurrent save and booking test in I5). Local, run by the user.

### B4 — Booker read RPC  ✅ DONE (2026-12-05) — in `20261204000002`, applied on local by the user; verified by the I5 Stage 2 local checks (see I5 results)
**Approval gate:** part of the schema batch.
**File:** new migration: `public.get_schedule_blocks(p_schedule_ids uuid[], p_from date, p_to date)`.
**Exact change:**

```sql
create function public.get_schedule_blocks(p_schedule_ids uuid[], p_from date, p_to date)
returns table (group_id uuid, schedule_id uuid, start_date date, end_date date,
               window_start time, window_end time, comment text)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_active() then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 400 then
    raise exception 'Invalid range' using errcode = '22023';
  end if;
  return query
    select k.group_id, k.schedule_id, k.start_date, k.end_date, k.window_start, k.window_end, k.comment
      from public.schedule_blocks k
      join public.schedules s on s.id = k.schedule_id
     where k.schedule_id = any(p_schedule_ids)
       and s.is_active
       and k.removed_at is null
       and k.start_date <= p_to and k.end_date >= p_from
     order by k.start_date;
end $$;
revoke all on function public.get_schedule_blocks(uuid[],date,date) from public, anon;
grant execute on function public.get_schedule_blocks(uuid[],date,date) to authenticated, service_role;
```
Returns only comment, dates and window: no vendor or booker identifiers. The 400-day cap bounds the result size.
**Coupling:** I2 and I4 call it.
**Blast radius:** read-only; no existing object changes.
**Verification:** machine — SQL checks in I5: anon refused; booker sees a live block's comment; a removed block is not returned; an inactive schedule is not returned; range over 400 days refused.

---

## IMPORTANT

### I1 — Vendor data layer: types and service  ✅ DONE (2026-12-05) — `ScheduleBlock` and `ScheduleBlockOverlap` in `vendor/lib/types.ts`; `vendor/services/scheduleBlocks.service.ts` (`listScheduleBlocks` live rows under RLS, `saveScheduleBlock` returning `saved` / `overlaps` / `error`, `removeScheduleBlock`); `vendor/lib/scheduleBlock.ts` (`validateScheduleBlock`, `blockHasStarted`, `blockCommentLength`). Machine-verified: `lib/scheduleBlock.test.ts` 22 tests (empty, one day, last before first, 280/281 including emoji, window equal to start, past 24:00, Manila midnight rollover); full suite 638/638; `tsc --noEmit` clean; lint 0 findings. Not live-tested: the service's calls run in I3's sim-manual-test. Also F21
- Hand-written `ScheduleBlock` interface in `vendor/lib/types.ts`.
- `vendor/services/scheduleBlocks.service.ts` (new): `saveScheduleBlock`, `removeScheduleBlock`, `listScheduleBlocks` (direct select, allowed by the vendor select policy in B1). Follows `vendor/services/schedules.service.ts`.
- `vendor/lib/scheduleBlock.ts` (new, pure): date-range validation, window validation, comment length, Manila "started" check.
- Tests: `vendor/lib/scheduleBlock.test.ts`.
**Component-separation:** no components in this item.
**Verification:** machine — type-check; unit tests for each pure helper, with empty, one-day, last-before-first, 280 and 281 character comments, window equal to start, and a Manila date at midnight.

### I2 — Booker data layer: types, service, availability merge  ✅ DONE (2026-12-06) — `booker/lib/types.ts` `ScheduleBlock`; new `booker/services/scheduleBlocks.service.ts` (`getScheduleBlocks`, B4; [] on failure, the guard still refuses); new pure `booker/lib/scheduleBlocks.ts` (`blockHitsSpan`, `slotBlocked`, `dateBlocked`, plus I4's helpers), because `schedules.service.ts` imports the Supabase client and cannot be loaded by `node --test`. `getSlotsForDate` and `getAvailableDaysInMonth` take `blocks` (default none); `spanAvailable` needs no parameter, since its `slots` come from `getSlotsForDate` with the blocks and a covered closed slot is absent (comment at the function). Machine: `tsc` clean, lint 0, `npm test` 401/401 under the machine TZ and UTC; `lib/scheduleBlocks.test.ts` 25/25 under UTC and Asia/Manila, with vendor's seven `blockHitsSpan` cases copied case for case (D2 parity) and vendor's closure cases (overnight, 24:00, day-before window, other schedule, date-granular).
- Hand-written `ScheduleBlock` type in `booker/lib/types.ts`.
- `booker/services/scheduleBlocks.service.ts` (new): calls B4.
- `getAvailableDaysInMonth` (`booker/services/schedules.service.ts:184`), `getSlotsForDate` (`:209`) and `spanAvailable` (`:412`) take the blocks as an input and subtract them. A whole-day block removes the date; a windowed block removes only the slots it hits, using the same rule as `schedule_block_hits` (timestamps per blocked date, so an overnight slot is caught, F12).
- Parity test (D2, option a) with the same fixtures as `vendor/lib/slotAvailability.ts:184`. Fixtures include a booking that crosses midnight into a window, a window ending at `24:00`, and a window on the day before.
**Verification:** machine — type-check, unit tests including the parity test. No live check in this item.

### I3 — Vendor UI  ✅ DONE (2026-12-08) — machine: tsc, lint and unit tests green (2026-12-05). Live: L4.1–L4.13 passed on local (2026-12-06); the "Booking Rejected" email (S4.8 / F24) confirmed on staging by the user (2026-12-07); the paid overlap row (L4.14, S4.7) passed on staging 2026-12-08 — shows "Paid: Command refunds it first" with no Cancel, and the save succeeded after the refund.
**Coupling:** needs B3 applied locally, and B3's response shape.
- `vendor/components/schedule/ScheduleCalendar/ScheduleCalendar.tsx` (`:47-56` the day-cell map and button): Blocked state (stripe + word), legend entry. `getDayMarkers` (`vendor/lib/utils.ts:359`) gets a block marker.
  - **Component-separation:** `.tsx` stays render-only; the blocked-day mapping comes from the hook it already uses; the stripe lives in the existing `.module.css` or the schedule tokens. No `style={{}}`.
- New `vendor/components/schedule/ScheduleBlockFormModal/` — schedule chips, date range, daily window (time-based only), comment with counter, overlap list, Review step, edit mode (F4). The overlap list marks each booking **Paid** or **Unpaid** from the save's `is_paid` field. It offers Cancel only for an **unpaid** booking in `pending` or `confirmed` (the only statuses a vendor may cancel, F3). A paid one says "Command refunds first" (D13 a, F10). Any other live status (`in_progress`, `fulfilled`, `returned`, `completed`, `disputed`) says it cannot be cancelled here and to choose other dates. Booker names come from the vendor's existing bookings read, not from the save.
  - **Component-separation:** `ScheduleBlockFormModal.tsx` render only; `useScheduleBlockForm.ts` owns the state, validation calls, the save call and the overlap handling; `ScheduleBlockFormModal.module.css` for layout. No `style={{}}`.
- New `vendor/components/schedule/ScheduleBlockCard/` — block card with Edit and Remove; no Edit or Remove for a started or ended block.
  - **Component-separation:** render in `.tsx`; `useScheduleBlockCard.ts` for the remove confirmation state; styles in `.module.css`.
- Remove confirmation dialog (the prototype's `block-remove` screen), inside the card's hook.
- `vendor/components/schedule/SchedulePage/SchedulePage.tsx` and `useSchedulePage.ts`: load the blocks, wire "Add a block".
**Verification:** machine — type-check, unit tests in I1, a grep for `style=` in the new files. Live — sim-manual-test on local against the prototype screens (desktop and mobile, both themes), including the overlap screen with the corrected copy (I6).

### I4 — Booker UI  ✅ DONE (2026-12-06) — machine: `tsc` clean, lint 0, `npm test` 401/401 (machine TZ and UTC), Playwright 230/232 (the 2 are F26, pre-existing). Live on local: L5.1–L5.7 all passed (sim-manual-test, signed in as `ben@bookdeck.com`). Decided in build: F27. Found: F29–F31 (cosmetic or behaviour notes, not fixed)
**Coupling:** must not ship before B2 is live (Stage 5). Needs I2.
- `booker/components/booking/steps/Step3Schedule/Step3Schedule.tsx` (`:83` the date-cell map): Unavailable state, legend entry, note under the grid on a blocked tap (`aria-live="polite"`), span-conflict alert.
  - **Component-separation:** render only; the blocked set and tapped-day note come from `useStep3Schedule.ts`.
- `booker/components/booking/steps/Step3Schedule/useStep3Schedule.ts`: the blocked-date set and the note for a tapped day.
- `booker/lib/bookingInsertError.ts:19`: a new `"closed"` refusal for the guard's message ("This schedule is closed for the selected dates"), with copy that shows the vendor's comment and sends the booker back to Step 3 (F15). Unit test beside the existing ones.
- `booker/components/explore/OfferingPage/OfferingPage.tsx`: current block as a banner, plain text. **Component-separation:** a small pure `CurrentBlockNotice.tsx` with no state; its hook call sits in the page hook.
**Verification:** machine — type-check, unit tests (I2). Live — sim-manual-test on local against the prototype.

### I7 — Vendor kiosk: closed dates and the guard message  ✅ DONE (2026-12-06) — machine: type-check, lint, 670 unit tests, availability tests under Manila and UTC. Live on local: L4.5 (closed Monday not offered, Wednesday is), L4.6 (forced POST → 409 with the comment, no row), L4.7 (walk-in on an open date books)
**Why:** F15, F16. The kiosk is a vendor booking path (D11 covers only mobile). Without this it offers closed dates and slots, then fails with a raw 500.
**Scope note:** added in review round 4; not in the approved prototype. Confirm at approval. **Confirmed in scope by the user 2026-12-05.**
- `vendor/components/kiosk/KioskBooking/useKioskBooking.ts` (`:255`, `:286`): load the vendor's live blocks with `listScheduleBlocks` (I1) and pass them to the `vendor/lib/slotAvailability.ts` and `vendor/lib/kioskAvailability.ts` helpers, so closed dates and window slots are not offered. Same rule as `schedule_block_hits`, tested with its own fixtures here (overnight, `24:00`, day-before window); the D2 parity test against the booker copy follows in Stage 5 (I2).
- `vendor/app/api/kiosk/booking/route.ts:192-196`: map the guard's message to HTTP 409 with "This schedule is closed for these dates:" and the comment.
- **Component-separation:** no new component; the hook already owns availability. No `style={{}}`.
**Verification:** machine — type-check, `vendor/lib/kioskAvailability.test.ts` and `slotAvailability.test.ts` extended with block fixtures. Live — sim-manual-test: a kiosk booking on a closed date is not offered; a forced request gets the 409 message.

### I5 — SQL, RLS and integration checks  ✅ DONE (2026-12-10, user confirmed). B1–B4 SQL checks ✅ on local; I1 unit tests ✅ 2026-12-05; I2 unit tests and the D2 parity test ✅ 2026-12-06. The committed race outcome on staging (S4 check 5) was handed to the testing team; see "Handed to other teams".
Run by the user locally; results pasted into the plan.
- **Table and triggers (B1):** a window on a date-granular schedule refused; vendor mismatch refused; comment empty and 281 characters refused; a started block's dates cannot change; a started block's `removed_at` can change.
- **RLS and grants (B1, B4):** `anon` cannot select; `authenticated` booker cannot select `schedule_blocks` directly; the vendor-admin of another vendor cannot select; command admin can.
- **Guard (B2):** booking inside a live block refused with the comment; booking the day after accepted; booking after removal accepted; time booking inside the window refused, outside accepted; kiosk-origin booking refused (`vendor/app/api/kiosk/booking/route.ts`); a mobile-shaped insert refused (F7). Diff check: the new `check_booking_placement` body differs from `20260828000001` only by the two additions.
- **Overnight and windows (F12):** a 22:00–02:00 booking into a 00:00–03:00 window on the second day refused; into a 23:00–24:00 window on the first day refused; a booking ending at `24:00` against a window starting 00:00 the next day accepted.
- **Group ownership (F13):** another vendor's group id refused with "Block not found" and nothing changes; a new block with a null group id gets a server id.
- **Delete (F14):** deleting a schedule that has a removed block succeeds and removes the block rows.
- **Save and remove (B3):** non-vendor refused; start in the past refused; comment bounds refused; overlap returns the list and saves nothing; an edit that moves into a booking refused; removing a started block refused; save with a schedule not owned by the vendor refused; **a save that swaps a started group's schedules is refused** (review round 3, F11).
- **Race (B2 + B3):** two sessions: session A starts a booking into a range; session B saves a block over the same range. Exactly one succeeds; the other returns the overlap list or the guard message. Repeat with the order reversed. Record both outputs.
- **Read RPC (B4):** see B4 verification.
- **Unit:** I1 and I2 helpers.

**Results — Stage 2 before apply (2026-12-04, throwaway Postgres 16, stand-in tables):**
- Migration `20261204000002` is generated by script from `20260828000001` and this plan's SQL blocks. `diff` of the old and new `check_booking_placement` shows exactly the two additions (the declaration and the closure check after the lock). The function's comment is re-issued with "not inside a live schedule block" added.
- Both migrations (`…0001`, `…0002`) load in order; 34 checks pass, including five on the **real** `check_booking_placement` body: overnight booking into a window refused with the comment (G1), outside the window accepted (G2), date booking across a closure refused (G3), day after accepted and a removed closure no longer refuses (G4), the existing capacity check unchanged (G5).
- **Race, both orders (two sessions):** booking first → the save waited for the commit and returned `overlaps`; save first → the booking waited and was refused at the closure check, and no booking row was written.
- Not yet: the same checks on local with the real schema and seed data (after the user applies `…0002`).

**Results — Stage 2 on local (2026-12-05, machine-verified):** run by the agent after the user applied `…0002`. One transaction ended by `ROLLBACK`; seeded users (a vendor admin who is not a command admin, another vendor's admin, a booker) and fixture offerings and schedules created inside the transaction. Script: `/tmp/claude-1000/s/872534934652/scratchpad/stage2_local_checks.sql`, generated by `gen_stage2_local.py` (scratchpad, not kept). A separate session confirmed 0 blocks, 0 fixture offerings and 0 fixture schedules left behind.
- **Apply check:** `migration list` shows `20261204000002` applied; all five functions present, SECURITY DEFINER where planned, execute for `authenticated` and `service_role` only. Live `check_booking_placement` source is identical to the file; its comment carries "not inside a live schedule block".
- **Guard:** G1 date booking inside a closure refused with `This schedule is closed for the selected dates: Closed for repairs` ✅ · G1b two-day booking ending on the closure's first day refused ✅ · G2 day after accepted ✅ · G3/G3b removed closure no longer refuses ✅ · G4a 13:00 inside a 12:00–14:00 window refused ✅ · G4b 11:00–13:00 reaching into it refused ✅ · G4c 11:00–12:00 ending at the window start accepted ✅ · G4d 15:00 accepted ✅ · G5 kiosk-shaped insert (service role, `booked_via='kiosk'`) refused ✅ · G6 mobile-shaped insert (booker, default `booked_via`) refused ✅
- **Overnight (F12):** O1 22:00–02:00 into a second-day 00:00–03:00 window refused ✅ · O2 into a first-day 23:00–24:00 window refused ✅ · O3 22:00 booking stored ending `24:00` accepted against a 00:00 window the next day ✅ · O4 a save of 01:00–02:00 the next day returns the overnight booking and saves nothing ✅
- **Group ownership (F13):** F13a another vendor's admin naming this vendor's group refused `Block not found` ✅ · F13b the group unchanged ✅ · F13c acting for another vendor refused `Not permitted` ✅ · F13d null group id gets a server id ✅
- **Save and remove:** SR1 booker refused ✅ · SR2 start in the past ✅ · SR3a–d blank comment, 281 characters, dates reversed, empty schedule list refused ✅ · SR4 overlap returns the booking (`booking_id`, `booked_date`, `end_date`, `status`, `is_paid`) and saves nothing ✅ · SR5 an edit onto a booking returns the overlap and leaves the block ✅ · SR6 edit moves dates, changes the comment, adds a schedule; dropping a schedule soft-removes its row ✅ · SR7 removing a started block refused ✅ · SR8 another vendor's schedule refused ✅ · SR9/SR9b swapping a started group's schedules refused and the group untouched (F11) ✅ · SR10 another vendor's admin cannot remove ✅
- **Read RPC (B4):** RD1 `anon` refused by grant ✅ · RD2 booker gets only live comments on active schedules, in date order ✅ · RD3 inactive schedule's block not returned ✅ · RD4 over 400 days refused ✅ · RD5 exactly 400 accepted ✅
- **Delete (F14):** D1 deleting a schedule with a removed block succeeds and removes the row ✅
- **Race (two sessions, both rolled back):** booking first → the save waited 3.0 s until the booking's transaction ended, and a third session saw it waiting on a lock; save first → the booking waited 3.0 s the same way. Both rolled back, so the waiting side then succeeded; the committed outcome (`overlaps` / the guard message) was shown in the throwaway cluster and is repeated on staging (S4 check 5). Not committed on local because a committed booking fires notification and money triggers. Script: `race_local.sh` (scratchpad).
- Test fixes on the way (no migration change): a fixture schedule duplicated another's rule (`schedules_no_duplicate_rule`); bare RPC calls in the checks needed `perform`; apostrophes in labels. Each failed run aborted its transaction, so nothing persisted.

**Results — B1 on local (2026-12-04, machine-verified):** run by the agent in one transaction ended by `ROLLBACK`, with real seeded users (a vendor admin who is not a command admin, another vendor's admin, a booker, a command admin). Script: `/tmp/claude-1000/s/872534934652/scratchpad/b1_local_checks.sql` (scratchpad, not kept). A separate session confirmed 0 rows left behind.
- C1 window on a date-granular schedule refused ✅ · C2 vendor mismatch refused ✅ · C3 blank and 281-character comments refused, 280 accepted ✅ · C3b last date before first refused ✅ · C4 started block's dates refused ✅ · C5 started block's `removed_at` set ✅ · C6 future block edited and `updated_at` reset ✅
- R1 `anon` refused by grant ✅ · R2 vendor admin reads own blocks, removed included ✅ · R3 vendor admin cannot insert, update or delete directly ✅ · R4 another vendor's admin reads none ✅ · R5 booker reads none ✅ · R6 command admin reads all ✅ · R7 deactivated vendor admin reads none ✅
- D1 deleting a schedule removes its blocks ✅
- Test fixes on the way (no migration change): C6 first compared `updated_at > created_at`, which cannot hold inside one transaction (`now()` is fixed); R7 first picked a vendor admin who is also a command admin, so the command policy (F20) let them read.

### I6 — Correct the overlap copy  ✅ DONE (2026-12-05) — `screens.js` overlap line and README F4 rewritten to D13's wording (a cancel emails "Booking Rejected"; Command refunds a paid booking). Machine-verified: `shoot.mjs` nine checks, 0 failures on both previews, vendor contact sheets re-shot; no "Refunds follow" left in screens.
**Why:** F3. The prototype's overlap screen says "Refunds follow your cancellation policy", which is not accurate (vendor cancel does not refund; refunds are Command's).
**Where:** `.plans/previews/schedule-blocking-vendor/screens.js`, the `bookings-overlap` screen (the line "Refunds follow your cancellation policy") and the `block-form-overlap` note. Also the README "Limits" and F4 wording.
**Fix:** replace with the wording D13 settles, for example "Cancelling emails the booker 'Booking Rejected'. Payment is refunded by Command, not here." Re-run `shoot.mjs` for both previews.
**Verification:** machine — the nine checks; grep for "Refunds follow".

### R1 — Read-only pre-check: Command's refund path for cancelled paid bookings  ✅ DONE (2026-12-04)
**Executed:** read Command's dispute and refund code and the status trigger (read only, no changes).
**Result:**
- Command's queue is driven by `booking_disputes` (`command/services/disputes.service.ts:11-15`): booker complaints and refund requests. A vendor cancel creates no queue item.
- Refunds are Command-only and move `pending`/`confirmed`/`fulfilled`/`returned`/`disputed` → `refunded` (`20261003000001`).
- `cancelled` has no outgoing transition (F3, F10).
**Verification:** read-only; `file:line` above. Result feeds D13 (a).

---

## DEFERRED / COSMETIC

- Private vendor note — deferred (D6); revisit only on request.
- Whole-vendor blocks, bulk blocks, recurring blocks — deferred (D3, scope).
- Explore card indicator for a current block — deferred; not in the approved prototype.
- Mobile UI for blocks — deferred (D11). The database guard still applies to mobile bookings (F7).
- A cancel path that writes no `rejection_reason` (D13, option c) — follow-up plan.
- Seed example (D1) — decided (c), no seed change.
- Closure notice on the **signed-out** shared offering page (`PublicVendorPage`, `booker/components/layout/AppShell/AppShell.tsx:200`) — deferred. B4 refuses `anon` (as `get_date_booking_availability` does, `20261203000001:36-39`). A signed-out visitor cannot book, and sees the closure in Step 3 after signing in. Revisit only on request.

---

## Execution order

Coupled items are grouped; each stage passes its **local gate** before the next starts. The local gate is: type-check and unit tests green for the app touched, and the migrations applied and checked locally by the user with I5 results pasted here.

1. **Stage 0 — read-only:** R1 done 2026-12-04. Nothing outstanding.
2. **Stage 1 — schema foundation:** B1 only. Local gate: I5 "Table and triggers", "RLS and grants".
3. **Stage 2 — guards and RPCs (one coupled batch):** B2, B3, B4 applied together, because B2 and B3 share the schedule lock and B3 writes what B2 reads. Local gate: I5 "Guard", "Save and remove", "Race", "Read RPC".
4. **Stage 3 — vendor data layer:** I1 only. Local gate: unit tests. (I2 moved to Stage 5 on 2026-12-04, at the user's request: booker branches are not ready.)
5. **Stage 4 — vendor UI:** I3, I6 and I7 (kiosk). Local gate: type-check; unit tests; sim-manual-test. Needs D13.
6. **Stage 5 — booker data layer and UI:** I2, then I4. Local gate: type-check; unit tests including the D2 parity test; sim-manual-test. Coupled with B2: must not ship before the guard is live on the same environment. First stage that touches the `booker` repo.
7. **Release — staging, then production** (below). Production is always last.

Each stage ends with a report and a `RESUME HERE` update. Start the next stage in a fresh session with this plan.

**Start rule:** nothing executes until the plan is approved (§7 hard gate). All decisions are now resolved.

---

## Release (§12)

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | `migration list --linked` → `db push` (B1–B4 migrations) | ⛔ only this plan's migrations pending |
| S2 | — | No Edge Functions, secrets or env vars in this plan | — |
| S3 | 👤 | Deploy `booker` and `vendor` to staging (after S1) | — |
| S4 | 👤 + 🤖 | Staging checks: (7) a paid overlapping booking is refunded by Command, and the vendor's save then succeeds; (1) vendor creates a block; (2) booker sees Unavailable, the note, and the offering notice; (3) a booking across the block is refused with the comment; (4) a save over a booking is refused with the list; (5) the race test from I5 on staging data; (6) mobile is unchanged for browsing; (7) also: before the refund, the overlap row shows "Paid: Command refunds it first" and no Cancel (L4.14); (8) Cancel from the overlap list emails the booker "Booking Rejected" with the block comment (L4.9, F24; staging mail goes to the override inbox) | ⛔ all green |

⛔ **Staging fully green before anything touches production.**

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: `migration list --project-ref <prod>` | ✅ 2026-12-09 — user confirmed (production not read from the agent) |
| P2 | 👤 | `db push --project-ref <prod>` | ✅ 2026-12-09 — user confirmed |
| P3 | 👤 | Vercel **Promote** the tested staging deployments of `vendor` and `booker` | ✅ 2026-12-09 — user confirmed both; production probes passed (webhook refuses an unsigned request, no localhost, bundle points to production booker and Supabase) |

### Safe-pause table
The order is DB first, then apps (S1 before S3; P2 before P3).

| In-between state | Safe? | What the user sees | Recovery |
|---|---|---|---|
| DB applied (B1–B4), old apps | Yes | Nothing changes. No block exists, so the new guard refuses nothing | None needed |
| DB applied, vendor new, booker old | Yes, short-term | Vendor can create blocks. Old booker still shows the dates as open; a booking attempt is refused by the guard and shows the generic booking error (F15) | Deploy booker in the same window; keep the window short |
| DB applied, booker new, vendor old | Yes | Booker reads blocks; vendor cannot create one yet | Deploy vendor |
| Apps new, DB old | **No** | Save and read RPCs do not exist; errors on the schedule page and in the booker's date step | Do not deploy apps before S1/P2 |

---

## Handed to other teams (recorded 2026-12-10)
Removed from the user's checklists on 2026-12-10 at the user's request. Kept here so the record survives. These are not open items of this plan.

| Item | Status when handed off | Owner | Unblock |
|---|---|---|---|
| S4.5 — race test on staging data (also I5's last part) | ⏸ PARKED 2026-12-07 (user decision) | Testing team | Run the race on staging and report which side won and what the other saw |
| P4 — production checks, incl. a real paid booking (`is_paid` true on production) | ⏸ PARKED 2026-12-09 | Other teams (the user cannot run payment tests) | Someone confirms a real paid booking on production |

Order note: production (P2/P3, 2026-12-09) went live before S4.5 ran, although the staging gate says staging must be fully green first. This was the user's decision.

## Verification

- **Machine-verifiable:** type-check and unit tests for `vendor` and `booker`; SQL checks in I5 (run by the user, outputs pasted); a grep for `style=` in new components; the diff check of `check_booking_placement`; the nine preview checks for I6.
- **Needs a live environment:** UI on local via sim-manual-test (I3, I4); the race test (I5, local then staging); staging checks (S4); production checks (P4).
- **Verified by reading (2026-12-04):** R1 (refund path). Still needs a live check of Command's queue on staging before release (S4 check 7).
- **Verified by running (2026-12-04, review rounds 3–4):** every SQL block in B1–B4 (the table, `schedule_block_hits`, the guard helper, save, remove, read) compiles and runs on Postgres 16.15 in a throwaway cluster with stub `public`/`auth` objects (vendors, profiles, schedules, bookings; `is_active`, `has_vendor_role`, `is_portal_member`, `has_role`, `set_updated_at`; `auth.uid()`). 27 behaviour checks pass, extracted from this file's own SQL: triggers, comment bounds, save, overlap list with `is_paid`, refusals, guard with the comment, booker and anon access, the 400-day cap, remove, started-block refusals (F11), overnight windows (F12), cross-vendor group (F13), schedule delete cascade (F14), `updated_at` (F18), and an own-group edit.
- **Not run (2026-12-04):** the real `check_booking_placement` body (the guard was tested as a stub trigger that uses the same lock and insert); the kiosk route and mobile inserts (no app run); real RLS policies and grants (stubs); the two-session race test (I5). These remain on the I5 list and S4.

**Manual local checks — stage 4 (L4)**  ✅ 12/14 · L4.9 email not observed locally · L4.14 covered by S4.7 on staging (user confirmed the rest, 2026-12-10) — run 2026-12-06 by the agent in a visible Chromium on WSLg over CDP, signed in as `maria@bookdeck.com` with the local seed password (user-authorised while AFK). Screenshots: `/tmp/claude-1000/s/872534934652/scratchpad/shots/` (not durable)
Setup: `vendor` dev server on `http://localhost:3001` (started by the agent), visible Chromium on WSLg over CDP. The user signs in as `maria@bookdeck.com`, vendor admin of **Citywide Sports Center** (not a command admin). Schedule under test: "Court Rental — Morning" (09:00–11:00, Mon/Wed/Fri, ₱850, so a kiosk booking stays unpaid until payment). Dates: Mon 7 Dec, Wed 9 Dec 2026 (Manila). Test data is tagged `L4`: closure comments start "L4 test", the walk-in is `sb4-walkin-1@example.com` (`l4-test-1` already exists from an earlier plan). Never pay at the kiosk payment step; never cancel a booking that is not the L4 walk-in.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L4.1 | I3 | Open Schedule | "Blocks" section with the empty state; calendar legend shows "Blocked" | ✅ 2026-12-06 — "Blocks" section, empty-state text, "Blocked" legend swatch (`l4_1-schedule.png`, `l4_1b-blocks.png`) |
| L4.2 | I3 | Add a block; leave fields empty; type then clear the comment and leave it | Review disabled with the reason; comment error under the field; counter `n/280` | ✅ 2026-12-06 — Review disabled with "Choose at least one schedule"; cleared comment shows the 1–280 error under the field (`l4_2b-comment-error.png`) |
| L4.3 | I3 | Choose "Court Rental — Morning" | Daily window selects appear (time-based schedule) | ✅ 2026-12-06 — window start and end selects present after choosing Court Rental |
| L4.4 | I3 | Mon 7 Dec, whole day, comment "L4 test: closed Monday" → Review → Save block | Review lists schedule, dates, Whole day, the comment; toast; card "Upcoming"; 7 Dec striped "Blocked". SQL: one live row | ✅ 2026-12-06 — Review lists Court Rental, 07 Dec 2026, Whole day, the comment; toast "Block saved…"; card "Upcoming"; 7 Dec striped "Blocked". SQL: one live row, group `679d4bdf…` (`l4_4a-review.png`, `l4_4c-card.png`) |
| L4.5 | I7 | Kiosk → Court Rental, Mon 7 Dec chip | No times offered on Mon 7 Dec (chip dimmed); Wed 9 Dec offers 09:00 | ✅ 2026-12-06 — Mon chip "No times", "No times left on this day"; Wed 9 Dec offers 09:00–11:00, 20 left (`l4_5g-monday.png`) |
| L4.6 | I7 | Forced `POST /api/kiosk/booking` for Mon 7 Dec 09:00 from the signed-in page | HTTP 409, "This schedule is closed for these dates: L4 test: closed Monday". SQL: no booking | ✅ 2026-12-06 — HTTP 409 `{"error":"This schedule is closed for these dates: L4 test: closed Monday"}` (dev log `POST /api/kiosk/booking 409`). SQL: 0 bookings on 7 Dec |
| L4.7 | I7, I3 | Kiosk walk-in `sb4-walkin-1@example.com` books Wed 9 Dec 09:00; stop at payment | SQL: one booking, pending, unpaid, `booked_via` kiosk | ✅ 2026-12-06 — booking `cee8dea5…` pending, unpaid, `booked_via` kiosk; stopped at PayMongo test checkout, not paid |
| L4.8 | I3 | Add a block Wed 9 Dec, comment "L4 test: closed Wednesday" → Review → Save | Form returns with the overlap list: the walk-in, "Unpaid", "Cancel booking". SQL: no new block | ✅ 2026-12-06 — overlap alert "1 booking falls in this block", SB4 Walkin One · 09 Dec 2026 · Pending · Unpaid · Cancel booking, with the I6 copy. SQL: no Wednesday block (`l4_8c-overlap.png`) |
| L4.9 | I3 | Cancel booking → confirm → Review → Save | Booking cancelled (SQL `cancelled`, reason = the comment); "Booking Rejected" email in the mail catcher; then the block saves | 🔄 2026-12-06 — confirm text names the booker and the "Booking Rejected" email; SQL `cancelled`, `rejection_reason` = "L4 test: closed Wednesday"; block then saved. **Email not observed:** the local email pipeline is not set up (F24) — check on staging (S4 check 8) |
| L4.10 | I3 | Edit the Monday block: comment "L4 test: closed Monday, edited" | Toast; card shows the new comment; SQL updated, same group | ✅ 2026-12-06 — toast "Block updated…"; card shows the new comment. SQL: same group `679d4bdf…`, comment updated (`l4_11b-removed.png` before removal) |
| L4.11 | I3 | Remove the Wednesday block: Keep block, then Remove block | Keep changes nothing; Remove: toast, card gone, stripe gone. SQL `removed_at` set | ✅ 2026-12-06 — dialog "Remove the block for 09 Dec 2026?"; Keep left the card; Remove: toast, card gone, 9 Dec stripe gone. SQL `removed_at` set (`l4_11a-remove-dialog.png`, `l4_13g-dark-phone-calendar.png`) |
| L4.12 | I3 | Add a block starting today (Sun 6 Dec), "L4 test: started" | Card "In progress", no Edit or Remove, "Read only" note | ✅ 2026-12-06 — card "In progress", "Read only: this block has started", no buttons (`l4_12-started.png`) |
| L4.13 | I3 | Dark theme and a phone-width window: Schedule page and the form | Stripe, tag, card, form and overlap colours readable in both themes; form fields stack | ✅ 2026-12-06 — dark desktop, dark phone form (chips wrap, fields stack), light phone cards, dark phone calendar stripes all readable (`l4_13a`, `l4_13c`, `l4_13f`, `l4_13g`) |
| L4.14 | I3 | Overlap list with a **paid** booking | Row says "Paid: Command refunds it first", no Cancel | ✅ covered by S4.7 on staging (2026-12-08). Locally, no paid booking can be made: PayMongo's webhook never settles `is_paid` locally. Covered by `overlapAction` unit tests; check on staging (S4) |

Test data left on local (2026-12-06): blocks group `679d4bdf…` (7 Dec, "L4 test: closed Monday, edited", live), `435f25ed…` (9 Dec, removed), and "L4 test: started" (6 Dec, live; cannot be removed because it has started, and ends the same day; Court Rental does not run on Sundays); booking `cee8dea5-e5d6-4689-9c96-ffa0ff9d454e` (cancelled) and booker `sb4-walkin-1@example.com`; one PayMongo test checkout session, unpaid. Nothing deleted; a `db reset` is the user's call.

**Manual local checks — stage 5 (L5)**  ✅ 7/7 — run 2026-12-06 by the agent (user said go 2026-12-06) in a visible Chromium on WSLg over CDP, signed in as `ben@bookdeck.com` with the local seed password. Screenshots: `/tmp/claude-1000/s/872534934652/scratchpad/shots/l5_*.png` (not durable)
Setup: `booker` dev server on `http://localhost:3200` (started by the agent), visible Chromium on WSLg over CDP, signed in as the seeded booker `ben@bookdeck.com` (`pia` is pending activation in the seed) with the local seed password (read at run time, never printed). Vendor: **Citywide Sports Center**. Closures are added through `save_schedule_block` signed in as `maria@bookdeck.com` (the same call the vendor form makes), comments start "L5 test". Existing: Court Rental — Morning closed Mon 7 Dec ("L4 test: closed Monday, edited"). Added: (A) Court Rental — Morning, 14–18 Dec whole day, "L5 test: courts resurfaced"; (B) Private Coaching — Afternoon, Tue 8 Dec 13:00–14:00, "L5 test: coach away 1–2 PM"; (C) RS Test day schedule, Thu 17 Dec, "L5 test: day hire closed 17th"; (B2) Cooking class (free, overnight 23:00 for 14 h, 60-min slots, Mon–Fri), Wed 9 Dec 23:00–24:00, "L5 test: kitchen shut 11 PM to midnight" — added during the run because Private Coaching has one 3-hour slot a day, so its window closes the whole date; (D) Cooking class, Thu 10 Dec whole day, "L5 test: forced closure", added only after the wizard reached Confirm. Never pay; the forced booking uses the free Cooking class (the "RS Test Free Consult" costs ₱10).

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L5.1 | I4 | Book Court Rental → Step 1, December | 7 Dec and 14/16/18 Dec striped with ×, not selectable; legend "Unavailable (×)"; other Mon/Wed/Fri dates selectable | ✅ 2026-12-06 — cells `7/14/16/18 December — Unavailable` (aria-disabled, ×, stripe); legend "Unavailable (×)"; 9, 11, 21… selectable; Sun 6 Dec not striped (Court Rental does not run Sundays) (`l5_1-step1.png`) |
| L5.2 | I4 | Tap 7 Dec | Note under the grid: "Monday, December 7 is unavailable" with "L4 test: closed Monday, edited" | ✅ 2026-12-06 — note "Monday, December 7 is unavailable" / “L4 test: closed Monday, edited” under the grid; the selected Wed 9 Dec slot kept (`l5_2-note.png`) |
| L5.3 | I4 | Book Private Coaching → Tue 8 Dec; Cooking class → Wed 9 Dec and Thu 10 Dec | A windowed closure drops only the slots it meets: a date with other slots stays selectable | ✅ 2026-12-06 — Private Coaching: its only slot (13:00–16:00) meets the window, so 8 Dec is striped, and the offering notice reads "Unavailable December 8, 1:00 PM to 2:00 PM each day". Cooking class (B2): Wed 9 Dec not striped, 13 starts (12:00 AM–1:00 PM), the 11:00 PM start gone; Thu 10 Dec lists 14 including 11:00 PM; notice "…11:00 PM to midnight each day" (`l5_3b-dec8.png`, `l5_3d-cooking-9.png`, `l5_3d-cooking-10.png`) |
| L5.4 | I4 | Book RS Test Day Hire → start 16 Dec, length running past 17 Dec | Span alert naming 17 Dec; Next disabled. Start 18 Dec: no alert | ✅ 2026-12-06 — 3 days from 16 Dec: alert "This booking runs into unavailable dates — Your booking from Wednesday, December 16 includes December 17, which is unavailable…", Next disabled; 3 days from 18 Dec: no alert, Next enabled (`l5_4b-span-alert.png`, `l5_4c-start18.png`). See F29 |
| L5.5 | I4 | Court Rental offering page | Notice "Unavailable …" with the comment and "From Citywide Sports Center" | ✅ 2026-12-06 — Court Rental: "Unavailable December 6 / “L4 test: started” / From Citywide Sports Center"; Next open times skip Mon 7 Dec (Wed 9, Fri 11). RS Test Day Hire and Cooking class notices also shown (`l5_5-click.png`). See F31 |
| L5.6 | I4, I2 | Cooking class: pick Thu 10 Dec 11:00 PM, go to Confirm; add closure (D); confirm | Toast "Citywide Sports Center has closed these dates: “L5 test: forced closure” …"; back on Step 1, time cleared, the closed slot gone. SQL: no booking | ✅ 2026-12-06 — Cooking class Thu 10 Dec 11:00 PM, ID file attached, at Confirm; closure (D) saved; Confirm → toast "Citywide Sports Center has closed these dates: “L5 test: forced closure” Please choose another date."; back on Step 1, no time selected, the 11:00 PM start gone. SQL: Cooking class bookings 2 before and after; no storage object written. 10 Dec stays selectable and **9 Dec** is striped instead — correct under the F12 rule for an overnight schedule, see F30 (`l5_6b-toast.png`, `l5_6c-back.png`) |
| L5.7 | I4 | Dark theme and phone width: Step 1 with an Unavailable day and the note | Stripe, ×, note and alert readable in both themes | ✅ 2026-12-06 — 390 px wide, dark and light: stripe, ×, legend swatch, note, span alert and offering notice readable (`l5_7a-dark-phone.png`, `l5_7b-light-phone.png`, `l5_7d-light-phone-notice.png`, `l5_7e-light-phone-alert.png`) |

Test data left on local (2026-12-06, L5): live closures — group `c91097a4…` (Court Rental, 14–18 Dec, "L5 test: courts resurfaced"), `089b0495…` (Private Coaching, 8 Dec 13:00–14:00), `f7fae413…` (RS Test day schedule, 17 Dec), `9b959a6f…` (Cooking class, 9 Dec 23:00–24:00), `51b06509…` (Cooking class, 10 Dec, "L5 test: forced closure"). All upcoming, so the vendor Schedule page can remove them. No booking and no storage object was written. Nothing deleted; a `db reset` is the user's call.

**Staging checks — S4 (run by the agent)**  ✅ 8/9; S4.5 handed to other teams (added and run 2026-12-07; user approved writes on staging; visible Chromium on WSLg over CDP, signed in by the agent as maria and ben; the user confirmed the rest, 2026-12-10)
Setup: staging — migrations `20261204000001`/`…0002` confirmed applied (`migration list --linked`, 2026-12-07); `https://staging-vendor.ezzy.ph` and `https://staging-booker.ezzy.ph`. Visible Chromium on WSLg over CDP; the agent signs in as `maria@bookdeck.com` (vendor) and `ben@bookdeck.com` (booker) with the seed passwords, read at run time, never printed. Test data: closure notes start "SB test" (staging already has "S4 Test …" schedules from an earlier plan); one unpaid booking by ben. Never pay, never refund, no SQL on staging. Staging notification email goes to the override inbox (`staging-email-override` memory), so the agent cannot read it.

| # | S4 | Steps | Expected | Status |
|---|---|---|---|---|
| S4.1 | (1) | Vendor: add a whole-day closure on a time-based schedule about a week out, note "SB test: closed" | Toast; card "Upcoming"; date striped "Blocked" | ✅ 2026-12-07 — Court Rental — Morning 14–20 Dec, "SB test: courts closed for resurfacing": "Block saved", Upcoming card, 8 "Blocked" labels (`s4_1d-after.png`) |
| S4.2 | (2) | Booker: that offering's calendar and page | Date striped with ×; tap shows the note; offering notice with the note | ✅ 2026-12-07 — offering "Court Rental TO TEST": notice "Unavailable December 14 – December 20" + note; calendar 14–20 Dec `aria-disabled` Unavailable; tap 14 shows "Monday, December 14 is unavailable" + note (`s4_2a-offering.png`, `s4_2b-calendar.png`) |
| S4.3 | (3) | Booker at Confirm on an open date; vendor closes that date; booker confirms | Refused with the note (toast), back to step 1, no booking | ✅ 2026-12-07 — ben at the payment step for 21 Dec 9:00; maria closed 21 Dec; Pay → toast "Citywide Sports Center has closed these dates: “SB test: forced closure” Please choose another date.", back to step 1, 21 Dec now Unavailable, no checkout opened (`s4_3b-toast.png`). Note: the booking is inserted on "Pay", not on "Proceed to payment" |
| S4.4 | (4) | Booker makes an unpaid booking (stop at payment); vendor tries to close that date | Save refused; overlap list shows the booking, "Unpaid", "Cancel booking" | ✅ 2026-12-07 — ben booked 22 Dec 9:00, stopped at checkout.paymongo.com unpaid; maria's 22 Dec save refused: "1 booking falls in this block", "Ben Alcantara · 22 Dec 2026 · Pending · Unpaid · Cancel booking" (`s4_4c-overlap.png`) |
| S4.8 | (8) | Cancel the booking from the overlap list; save again | Booking cancelled; block saves. Email in the override inbox | ✅ 2026-12-07 — confirm dialog named Ben and 22 Dec; "Booking cancelled." toast; save then succeeded ("Block saved"); vendor Bookings shows 2026-12-22 Cancelled, booker Activity shows it Cancelled (dated Dec 21 by F32). Email: the user confirmed the "Booking Rejected" emails arrived in the staging override inbox (2026-12-07) |
| S4.7 | (7) | Paid overlapping booking; Command refunds; save succeeds | Row says "Paid: Command refunds it first", no Cancel | ✅ 2026-12-08 — user paid a PayMongo test booking (Ben, Court Rental TO TEST, 26 Dec 9:00). Vendor's 26 Dec save showed the paid row with "Paid: Command refunds it first. Then save again.", no Cancel. First refund (user) hit a different booking (Practice court), so Ben's booking then got a booker refund request (`refund_request`), which the user marked refunded in Command (2026-12-08 03:05 UTC). Save then succeeded ("Block saved."); the test closure "S4.7 test: closed Saturday" was removed 2026-12-08 (soft delete, `removed_at` set) |
| S4.6 | (6) | Mobile browse | Unchanged | ✅ 2026-12-07 — the user confirmed mobile browsing works on staging |
| S4.9 | extra | Vendor: New schedule form | Opens on Weekly (vendor `95f0547`) | ✅ 2026-12-07 — New schedule dialog: Weekly selected, One-time not (`s4_9-weekly.png`) |

Staging test data left (2026-12-07, S4): closures on Citywide's **Court Rental — Morning** — 14–20 Dec ("SB test: courts closed for resurfacing"), 21 Dec ("SB test: forced closure"), 22 Dec ("SB test: closed Tuesday"); all Upcoming, removable from vendor Schedule Maker → Blocks. One booking by `ben@bookdeck.com`, Court Rental TO TEST, 22 Dec 9:00, Cancelled (an unpaid PayMongo checkout session for it was opened, never paid). No SQL run on staging.

## Docs

**Docs:** updated 2026-12-09 — `architecture/schema.md` (table, RPCs, migrations, delete rules), `architecture/booking-flow.md` (closed dates section), `architecture/portals.md` (vendor Blocks, booker closed dates, parity row), `architecture/auth-and-roles.md` (access to `schedule_blocks`). `conventions.md` not changed: no new RPC pattern. Previously planned for close: `architecture/schema.md` (new table, guards, RPCs), `architecture/booking-flow.md` (block check at placement), `architecture/portals.md` (vendor and booker features), `architecture/auth-and-roles.md` (RLS and grants for `schedule_blocks`), `architecture/conventions.md` only if a new RPC pattern is introduced.
