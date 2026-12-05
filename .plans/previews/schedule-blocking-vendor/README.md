# schedule-blocking-vendor — visual preview

**Date:** 2026-12-04 · **Plan:** none yet (prototype for review; `/plan-authoring` not invoked) · **Status:** for review before any plan or implementation — **not an implementation.**

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a
screen and a theme; query parameters select a state, e.g. `index.html?screen=calendar&theme=dark`.
Narrow the window below 760px for the phone layout.

⚠️ **Read this first: the example is a fixture.** The seed has **no car rental vendor**. The
closest is *Loop Mobility Rentals* (`backbone/supabase/seed.sql`, the `b_ride` block), which
offers a *Scooter Day Rental* and a *Van with Driver*. Loop Mobility has **no schedules** in the
seed, so it cannot be booked today. Its schedule, the block, the comment and the bookings below
are invented for this prototype. The same fixture is in `schedule-blocking-booker/screens.js`.

## Decisions this prototype implements

From the user's answers to the grilling rounds:

| Question | Answer implemented |
|---|---|
| Q1 Scope | A block applies to one or more **schedules**, never the whole vendor |
| Q2 Overlaps | The save is **refused** while existing bookings fall inside the block; the form lists them |
| Q3 Granularity | **Whole dates and partial-day** windows |
| Q4 Notes | **One required** comment, shown to bookers. No private note |
| Q5 Partial-day | A block is a **date range** with an **optional daily window**, applied to every date in the range |
| Q6 Clearing | Overlapping bookings are listed with a link to cancel them through the normal flow |
| Q7 Edit / remove | Upcoming blocks are **editable and removable**; started or ended blocks are **read-only**; removal asks first |
| Q8 Booker view | (booker preview) blocked days are a labelled state with the comment shown beside the calendar |

## What it shows

| Screen | What to look at |
|---|---|
| `calendar` | Schedule page with the blocked week (14–20 Dec) shown as a labelled, striped state; the block card on the right with Edit and Remove. Populated state |
| `empty` | No blocks yet: empty state with a clear call to action |
| `block-form` | Add-a-block form: schedule chosen, first and last date, the whole-day note, the required comment with its 280 character count |
| `block-form-partial` | Time-based schedule: the optional daily window appears; it applies to every date in the range |
| `block-form-empty-comment` | Validation: the comment is required; Review is disabled with the reason beside the field |
| `block-form-overlap` | Overlapping bookings: the save is refused and the two bookings are listed with a View action |
| `bookings-overlap` | The bookings the vendor must cancel before the block can save |
| `block-review` | What bookers will read, before saving |
| `block-saved` | After saving: confirmation, and the week shows as blocked |
| `block-remove` | Removal asks first and states that the dates reopen straight away |
| `block-history` | An ended block is read-only history |

## Design fit

- Tokens are the vendor's own, from `vendor/app/globals.css` via `_shared/vendor.css`. Cards,
  pills, inputs and the modal use the existing `sp-*` classes and `vmodal` scrim.
- **Blocked days are not colour alone.** They use a diagonal stripe *and* the word "Blocked"
  (ux-design §5). The legend repeats both.
- The calendar follows `vendor/components/schedule/ScheduleCalendar/ScheduleCalendar.tsx`
  (same card, same month header, same dot for a booking). The form follows
  `vendor/components/schedule/ScheduleFormModal/ScheduleFormModal.tsx` (the date-granular
  "Available dates" fields and the "booked by the day" copy).
- New: the blocked cell state, the block card, the overlap alert, the read-only state.
- Every tappable control is ≥44px (ux-design §5), asserted by the runner. Cells are at least
  44px wide, which is why the grid has a 44px minimum column.
- Both themes render from the same markup.
- **Additional packages required: none.**

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The
`shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.

- **Simulated:** every write is a link to another screen. "Save", "Remove" and "Cancel booking"
  do nothing. The overlap list is fixed, not computed.
- **Not a live form:** date fields are fixed text values, not date pickers, and nothing validates
  a range (for example a last date before the first). The comment counter is a static count.
- **Edit reuses the add form.** The real build needs an edit mode pre-filled from the block.
- **Reachable from the picker:** `block-form-partial`, `block-form-empty-comment`, `block-history`
  and `empty` are not linked from the other screens; use the picker.
- **Mobile apps are not shown.** `ezzy-vendor-mobile` has its own schedule surfaces, which are
  out of this prototype's scope.
- Fonts are a fallback — the real app self-hosts its family through `next/font`.
- Screen-reader structure is sketched in the markup; focus movement and announcements are not
  simulated.
- Fixture values are invented and internally consistent. They are not seeded data.

## Findings

- **F1 (preview-only, resolved here).** The first render showed "BLOCKED" and "UNAVAILABLE"
  overflowing their day cells on a phone, and the two-column layout overflowed 390px. Fixed by a
  44px minimum column, a label that fits (sentence case), and a single-column layout below 760px.
  The booker's full word moved to the legend and the note, and the cell shows ×.
- **F2 (real build must resolve).** There is no car rental in the seed. Any demo of this feature
  needs a seeded example with a schedule, or the demo is a fixture. Seed changes are data, but
  adding a vendor and schedule to `backbone/supabase/seed.sql` should be a decision.
- **F3 (real build must resolve).** The overlap list shows booker names. The vendor already sees
  booker name and contact details through `get_booker_contacts(uuid)`
  (`backbone/supabase/migrations/20260620000002_booker_contacts_rpc.sql`), so showing the name here
  is an existing pattern. The real list should show only what the vendor needs to act.
- **F4 (real build must resolve; not verified here).** Cancelling an overlapping booking goes
  through the existing cancel flow, which has refund handling
  (`backbone/supabase/migrations/20261003000001_booker_refunds_and_cancellation.sql`). I did not
  read that flow for the vendor side, so the overlap screen's line "Refunds follow your
  cancellation policy" is a claim to confirm. Decide whether the vendor sees the refund amount
  before they cancel.
- **F5 (real build must resolve).** Partial-day blocks need slot-level overlap checks against
  `check_booking_placement` (`backbone/supabase/migrations/20260828000001_schedule_window_minutes_expand.sql`).
  The prototype shows the window but cannot prove the check.

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs schedule-blocking-vendor          # nine checks, no screenshots
node .plans/previews/_shared/shoot.mjs schedule-blocking-vendor --shoot  # + contact sheets
```
