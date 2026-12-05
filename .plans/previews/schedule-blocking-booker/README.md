# schedule-blocking-booker — visual preview

**Date:** 2026-12-04 · **Plan:** none yet (prototype for review; `/plan-authoring` not invoked) · **Status:** for review before any plan or implementation — **not an implementation.**

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a
screen and a theme; query parameters select a state, e.g. `index.html?screen=date-step&theme=dark`.
Narrow the window below 640px for the phone layout.

⚠️ **Read this first: the example is a fixture, and the booker side is a designed state, not
existing UI.** The seed has **no car rental vendor**. The closest is *Loop Mobility Rentals*
(`backbone/supabase/seed.sql`), which offers a *Scooter Day Rental*, but it has **no schedules**
in the seed. The block, its comment and the dates below are invented. The same fixture is in
`schedule-blocking-vendor/screens.js`; the two must agree, and they do (checked by grep).

⚠️ **A blocked day must not look like "No schedule".** Today the date grid marks a day with no
rule as a grey "No schedule" dot (`booker/components/booking/steps/Step3Schedule/Step3Schedule.tsx`).
A blocked day is a *different* state with its own word, so a booker does not read a closure as
"this vendor does not run on that day".

## Decisions this prototype implements

From the user's answers to the grilling rounds (full list in
`schedule-blocking-vendor/README.md`):

- **Q1** the block applies to schedules, not the whole vendor.
- **Q5** a block may carry a daily window. On this whole-day schedule there is none.
- **Q8** blocked days are a labelled "Unavailable" state; the comment shows in a note under the
  grid when a booker taps a blocked day, and as a banner on the offering page.

## What it shows

| Screen | What to look at |
|---|---|
| `offering` | The offering page with the current block as a notice at the top, above the offering. Populated state |
| `date-step` | Step 3 of 6: the blocked week labelled "Unavailable" with ×, the 16 Dec note under the grid (tapped), Next disabled with the reason |
| `date-selected` | An available date (21 Dec) selected: no note; Next enabled; the summary line |
| `span-conflict` | A two-day booking from 19 Dec runs into 19–20 Dec: the error names the dates and the fix |
| `date-loading` | Availability loading: a message and a placeholder, not a blank panel |
| `date-error` | Availability failed to load: what failed, that nothing was booked, and Try again |

## Design fit

- Tokens are booker's own, from `booker/app/globals.css` via `_shared/booker.css`. Cards, the
  page background and the text colours use the `db-*` tokens.
- The date grid follows `Step3Schedule.tsx`: seven columns, Sunday first, the same green dot for
  an available date, the same `Step 3 of 6` placement.
- **Unavailable is not colour alone.** It uses a diagonal stripe, a × mark, the word in the legend
  and the note, and `aria-disabled` on the cell.
- New: the unavailable cell state, the notice on the offering page, the note under the grid, the
  span-conflict alert. The booker's "No schedule" grey is left as it is.
- Every tappable control is ≥44px (ux-design §5), asserted by the runner.
- Both themes render from the same markup.
- **Additional packages required: none.**

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The
`shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.

- **Simulated:** the grid is a fixed December 2026 with 4 December as today. Tapping a day does
  not select it; the states are fixed screens. Next and Back navigate between screens only.
- **Not checked against bookings.** The span-conflict screen is a fixed example; the real check
  is server-side (see F4 below and `schedule-blocking-vendor/README.md` F5).
- **Reachable from the picker:** `span-conflict`, `date-loading` and `date-error` are not linked
  from the other screens.
- **Not shown:** the other five wizard steps, the mobile app (`ezzy-booker-mobile`), and what a
  booker sees on Explore cards for an offering with a current block. Each is a separate decision.
- Fonts are a fallback — the real app self-hosts its family through `next/font`.
- Screen-reader structure is sketched in the markup; focus movement and announcements are not
  simulated.
- Fixture values are invented and internally consistent. They are not seeded data.

## Findings

- **F1 (preview-only, resolved here).** The first render had "UNAVAILABLE" overflowing each
  date cell on a phone, and the grid was 42px wide, under the 44px minimum. Fixed: a 44px minimum
  column, and the cell shows × with the full word in the legend and the note.
- **F2 (real build must resolve).** Today the booker has no way to show a note for a date, so the
  note and the banner are new surfaces. Their copy comes from the vendor's required comment, so
  the comment must be shown as plain text (no HTML) and length-limited (280 characters in the
  vendor preview).
- **F3 (real build must resolve).** `getAvailableDaysInMonth` (`booker/services/schedules.service.ts:184`)
  and `spanAvailable` (`booker/services/schedules.service.ts:412`) decide which days are selectable.
  A block has to subtract from both, *and* the server check has to reject a span that crosses a
  block; client-side hiding alone is not a guard.
- **F3a (finding: duplicated logic).** `vendor/lib/slotAvailability.ts:184` has its own
  `spanAvailable`, separate from the booker's copy. A block rule added to one and not the other
  would make the vendor and booker disagree, which is exactly what this preview is meant to prevent.
  The real build should decide where the shared rule lives before it is changed.
- **F4 (real build must resolve).** `get_date_booking_availability`
  (`backbone/supabase/migrations/20261203000001_date_booking_availability.sql`) returns counts
  per day. It does not return a blocked flag or a comment, so the booker needs either an extended
  RPC or a new one. Booker reads must not need direct table access.

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs schedule-blocking-booker          # nine checks, no screenshots
node .plans/previews/_shared/shoot.mjs schedule-blocking-booker --shoot  # + contact sheets
```
