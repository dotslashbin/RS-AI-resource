# Vendor Settings and Booker availability-based duration picker

**Date:** 2026-12-03
**App / scope:** Vendor web Settings and its dashboard entry points; Booker web schedule selection and its availability contract.
**Status:** IN PROGRESS — local stages 1–4 complete (2026-12-04) · release: staging ⬜ · production ⬜
**TAOCP:** B4 — first unavailable unit in a bounded chronological span. Vendor Settings has fixed presentation order.

> ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED. Numbers are plan-local. B = blocker, I = important, S = staging, P = production. L4 = local manual check. F = finding.

## ▶ RESUME HERE — 2026-12-04

Design references: [Vendor Settings](previews/vendor-settings-grouped/index.html) and [Booker duration picker](previews/booker-duration-choice/index.html). Retain the dashboard shell and existing themes. The workstreams are independent. Mobile apps, Command and payment processing are outside scope. Any new shared availability API or persisted vendor setting requires a separate contract and approval before implementation. The user manages Booker Git operations.

Local stages 1–4 are complete. The user applied the migration locally and explicitly authorized local commands, seeded credentials and test mutations for this run. Visible WSLg Chromium checks used isolated Maria/Vendor and Ben/Booker profiles. L4 results and restoration evidence are below. Next is stage 5 / S1: user-managed staging deployment, approved additive backend first for Booker, then both app revisions; record SHAs and verify staging before any production promotion. No hosted actions or Git writes were performed. Existing F1/F2 follow-ups remain open. Recommend a new session with this plan and stage 5.

## Blockers

### B1 — Carry the vendor’s intent into Settings ✅ DONE (2026-12-03) — local machine checks passed; live scenarios scheduled in L4

`vendor/components/layout/AppShell/AppShell.tsx:183,275` currently mounts Settings with a vendor ID and sends the completion modal’s “Add payout” action to generic Settings. Use the existing page-intent pattern (`vendor/lib/types.ts:74`, `vendor/components/layout/AppShell/useAppShell.ts:677`) to open payout directly. Normal Settings navigation opens the overview. Inside Settings, Add/Manage opens payout and Back to settings returns to the overview. Treat the detail as a local view: refreshing the existing Settings URL returns to overview, browser Back retraces shell page navigation. Verify repeated entry, the modal opened while already on Settings, leaving/re-entering Settings, and vendor switching. Clear prior vendor drafts, focus and masked summaries on switch. Keep navigation callbacks in the shell hook and pass them through the render layer.

### B2 — Give each task a clear home ✅ DONE (2026-12-03) — local machine checks passed; live scenarios scheduled in L4

`vendor/components/settings/SettingsPage/SettingsPage.tsx:17` currently stacks all four cards. Build the overview from the preview: Business & payouts first (Add/Manage payout details and an Open business profile shortcut to the existing profile page), Preferences (appearance), Security (explicit Change password action), then a quieter, separate Close account area. Open security details only on request. Retain pending closure status, blockers, cancellation and confirmation using the existing closure flow (`vendor/components/settings/AccountDeletionCard/AccountDeletionCardBody.tsx:209`). Label the action as a request wherever the operation submits a request. Verify that opening the closure area alone sends no mutation.

On the payout screen mount only the payout task within the existing shell. Reuse `vendor/components/settings/PayoutDetailsCard/PayoutDetailsCard.tsx:27`, its hook, fields and saved view. Keep bank, GCash and Maya validation, masked display, read-only treatment, blank replacement fields, cancel, remove, save failure and in-flight controls. Use the existing form’s actual fields and eligibility rules. After save show the saved masked view and provide Back to settings. For overview status use the selected vendor’s existing completion context (`vendor/hooks/useAccountCompletion.ts:29,96`): missing → Add details, present → Manage, unknown → neutral Payout details link. Only a confirmed missing payout warrants the setup prompt. Verify save/remove refresh the overview and completion indicator.

### B3 — Keep forms and navigation accessible ✅ DONE (2026-12-03) — local machine checks passed; live scenarios scheduled in L4

`vendor/components/settings/SettingsPage/SettingsPage.tsx:34` uses a clickable div for appearance. Use a labelled keyboard-operable switch reflecting the resolved theme. In `vendor/components/settings/PayoutDetailsCard/PayoutDetailsCard.tsx:76` verify arrow-key choice and single tab stop for method selection (prefer native radio inputs). Focus the detail heading on entry, restore focus to the triggering row on return, and announce load/save errors and success. Use vendor tokens and visible focus rings. Verify with keyboard, both themes, desktop and 390px web width, 44px targets and text contrast.

**Component boundaries for B1–B3.** SettingsPage renders the groups and active view. Its co-located useSettingsPage owns disclosure, theme, handlers and focus. Use existing token utilities or SettingsPage.module.css for layout. AppShell renders and passes hook callbacks. PayoutDetailsCard renders with usePayoutDetailsCard owning mutation/field behaviour and token utilities owning appearance. Compose SecurityCard and AccountDeletionCard with their existing hooks. Keep their auth and closure logic in place.

### B4 — Compute the bookable run from the chosen start ✅ DONE locally (2026-12-04; L4.4, RPC/placement parity and browser checks)

In Booker, one booking consumes successive whole offering units on one schedule. Minute/hour spans must fit one occurrence, including overnight windows. Daily, weekly and monthly spans occupy every covered day (a month here is 30 days). The effective maximum is the smallest of the applicable booking limit, remaining schedule window and number of complete consecutive units before capacity runs out or the booker's own booking overlaps. Zero means the start cannot be booked. Count capacity per covered slot/day: another booking only cuts the run short when it exhausts capacity or conflicts with Ben's own span. Keep the DB placement check at confirmation for concurrent changes.

**Contract checkpoint before coding.** Trace `booker/components/booking/steps/Step3Schedule/useStep3Schedule.ts:147`, `booker/services/schedules.service.ts:344`, `booker/lib/slots.ts:284` and `backbone/supabase/migrations/20260828000001_schedule_window_minutes_expand.sql:335`. The date RPC filters booking *starts* within a bounded window (`20260922000001_slot_occupancy_rpc.sql:74`). Paging forward alone misses earlier bookings still in progress. Specify an authenticated, overlap-aware availability read returning a maximum and limiting reason without exposing other bookings. Include in-flight changes, stale responses on start/vendor change, and failure/retry with no speculative availability. Prove parity with placement on local fixtures before connecting the picker. Draft exact backend changes, grants, bounds and rollback if needed; submit for approval before writing a migration.

**TAOCP:** references/searching.md, sequential search [Vol 3 §6.1, p. 397]. For a bounded ordered set of per-unit availability results, stop at the first insufficient unit; avoid recomputing every shorter prefix. Occupancy can become available again after a conflict, so searching for the last available date is incorrect. Test empty, one, first/middle/last conflict, overlapping reservations and a fully available run.

### B5 — Offer preset and custom whole-unit durations ✅ DONE locally (2026-12-04; L4.5, unit boundaries, browser guards and race recovery)

Replace the duplicated selectors in `booker/components/booking/steps/Step3Schedule/Step3Schedule.tsx:134,199` with options 1 through min(30, effective maximum), followed by **Enter another duration…**. For zero availability show a different-start action. Label the custom field in the actual offering units. Use a numeric keyboard, accept positive safe whole numbers only, and validate typing, paste and submission. Blank, fractional, signed, nonnumeric, excessively large and over-limit values cannot advance or reuse an old valid quantity. At the exact maximum accept the value and announce “Maximum reached”; above it explain the maximum and limiting date/time. Show inclusive last day or exclusive end time, and keep price and review consistent with the validated quantity (`useBookingWizard.ts:56,118,171`). Revalidate when start, schedule or availability changes. Step3Schedule renders; useStep3Schedule owns draft/validation and selection handlers; use existing Booker theme tokens and co-located styles. Associate help/errors with the field, announce changes and retain keyboard focus.

**Decision record (2026-12-03, user confirmed).** For existing and new daily offerings, cap each booking at 30 calendar days across both preset and custom input. For multi-day blocks, offer only whole blocks that fit those 30 days. An earlier conflict or schedule end shortens the maximum. Keep vendor controls and existing minute/hour/week/month ceilings. The earlier long-stay preview illustrates the interaction; its above-30 successes are superseded.

**Acceptance cases.** June 1 start, one car booked June 8–10 → “Choose 1–7 days. The car is available through June 7.” Seven is valid, eight is rejected. With 45 available days, 30 is the last one-day preset and a valid custom entry; 31, 35 and 45 are rejected. For two-day units, accept at most 15 blocks. Verify the same limit at submission. With a free hourly window of 14 blocks, allow 12; shorten that for a mid-window conflict. Test where a second car remains free, a reservation began before the selected start, a date conflict cuts through a week/month, an overnight window crosses midnight, occupancy is unknown, and availability changes before confirmation. Exercise both themes, phone/desktop, keyboard and paste. The static preview passed its 12 layout/theme cells; runtime placement and validation remain to be tested.

## Important

## Stage 3 contract checkpoint — 2026-12-03

Booker working tree was clean at pre-flight. The existing `get_slot_occupancy` filters booking starts and cannot establish arbitrary overlapping date availability. Repeating that call with forward windows cannot repair this. Keep its contract for existing consumers and add the following read. SQL below is a draft for approval, with migration creation and local application pending.

The new function returns one row per covered calendar day, with aggregate occupancy and whether the caller has an overlapping booking. The service scans these ordered rows once, stops at the first full or self-conflicting day and rounds down to complete offering units. For daily offerings, bound requested days to 30; for week/month offerings retain 12 units. The request ceiling is 4,320 days (12 blocks of 12×30 days); reject larger offerings explicitly rather than treating failure as availability. UI must disable advancement on unknown results and provide retry. Selected schedule start/end bounds remain checked in the service and placement trigger.

```sql
create function public.get_date_booking_availability(
  p_schedule_id uuid, p_from date, p_days integer
)
returns table (day date, occupied integer, own_conflict boolean)
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_active() then
    raise exception 'Not permitted' using errcode = '42501';
  end if;
  if p_from is null or p_days is null or p_days < 1 or p_days > 4320 then
    raise exception 'Invalid availability range' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.schedules s join public.offerings o on o.id = s.offering_id
    where s.id = p_schedule_id and s.is_active and o.duration_unit in ('day','week','month')
  ) then
    raise exception 'Schedule unavailable' using errcode = '22023';
  end if;
  return query
    select d.value::date, count(b.id)::integer,
      coalesce(bool_or(b.booker_id = auth.uid()), false)
    from generate_series(p_from::timestamp,
                         (p_from + p_days - 1)::timestamp,
                         interval '1 day') d(value)
    left join public.bookings b
      on b.schedule_id = p_schedule_id
      and b.status not in ('cancelled','refunded')
      and b.booked_date <= d.value::date
      and coalesce(b.end_date,b.booked_date) >= d.value::date
    group by d.value order by d.value;
end;
$$;
revoke all on function public.get_date_booking_availability(uuid,date,integer)
  from public, anon;
grant execute on function public.get_date_booking_availability(uuid,date,integer)
  to authenticated, service_role;
```

**Review before migration approval.** This follows the existing occupancy accessor's active-user gate. Verify catalogue eligibility and actual local grants/RLS under Ben's session, all occupancy statuses against the deployed placement trigger, and explain the bounded query locally before finalizing. Returning counts plus caller-only conflict reveals no identities or other booking fields. Empty days return explicit zero rows per day; failures raise and remain distinct from zero occupancy. No existing function, table, stored booking, pricing or vendor control changes. DDL locks the new function only; query cost depends on overlapping reservations and at most 4,320 day buckets. Existing clients continue using the old read. Rollback drops only this new function after reverting its Booker consumer. No speed-up is claimed.

**Approval requested:** this exact additive function, its authenticated execution grant and bounded overlap query. Local authorization, completeness, query-cost and placement-parity tests are required after approval. The daily maximum is a Booker selection policy in this scope; making it a universal DB write restriction would affect Vendor/kiosk and requires a separately reviewed trigger change.

**Remaining Stage 3 implementation files:** `booker/services/schedules.service.ts` for the hand-written result type and bounded RPC wrapper; `useStep3Schedule.ts` for request-keyed availability/retry; `Step3Schedule.tsx` and co-located hook/styles for labelled custom input; `useBookingWizard.ts` for an invalid-selection guard through review/submission; focused unit/browser fixtures for first conflict, prior-start rentals, capacity and input boundaries. Hourly self-conflicts use the caller's own RLS-visible bookings with bounded overlap reads. Capture the final exact migration timestamp only after approval and repository-order checks.

### I1 — Prove both ways into payout ✅ DONE (2026-12-03) — local machine checks passed; live scenarios scheduled in L4

Extend vendor’s settings, payout and completion fixtures (`vendor/app/ui-gallery/page.tsx:1041,1061,1090,1158`). Exercise overview → payout → overview and completion CTA → payout. Assert the payout view contains neither password nor closure controls. Cover unknown/missing/saved/read-only, load error, rejected save, all three methods, keyboard return and theme switching. Capture the changed views in light/dark on phone and desktop. Review changed snapshots individually. Check Settings → Profile reaches the current vendor and that password and closure controls remain reachable.

## Decisions and predecessor checks

The user confirmed both preview directions. Vendor has no outstanding design question. The B5 duration policy is settled. Approve the B4 contract before execution approval.

The completed [vendor onboarding and payout plan](2026-08-15-vendor-account-completion-and-payout-details.md) established the completion flow. Its [deferred follow-ups](2026-08-16-payout-deferred-followups.md) retain their own scope. Architecture checks: `architecture/portals.md:764,928` (Settings and masked payouts) and `architecture/conventions.md:80` (hook-as-controller). No additional cosmetic or cross-app work is scheduled.

## Execution order and verification

1. ✅ DONE (2026-12-03) **Local baseline and acceptance cases.** Sidebar Settings (Sidebar.tsx:23) and onboarding Add payout details (AccountCompletionModal.tsx:68 → AppShell.tsx:275–278) both land on the SettingsPage at AppShell.tsx:183. Current order: payout, appearance, security, closure. Acceptance delta: sidebar → grouped overview; onboarding → payout directly. Source-traced both paths; gallery completion callbacks are no-ops, so a signed-in click-through remains in L4.1. Gallery inventory (vendor/app/ui-gallery/page.tsx:1038–1175): completion states; bank/GCash/Maya forms and errors; masked saved bank/Maya; closure eligibility/loading/error/pending and modal; composed Settings with stub context. Vendor unit tests 51/51 passed. Targeted Chromium pilot groups ‘account completion modal’ and ‘payout details’ passed 23/23 in light/dark, including behavioural and visual checks. Build/lint/full suite belong to stage 2.
2. ✅ DONE (2026-12-03) **Vendor implementation.** Settings overview, focused payout/password/closure, onboarding arrival, focus return, vendor remount, theme switch and native payout radios implemented. Unit tests 51/51; lint, typecheck and production build passed. Final browser suite 233/233 passed against restarted Vendor via 3100 → 3000 forwarding (/tmp/vendor-settings-restarted.log). Earlier interrupted runs failed after server resets; final complete run supersedes them. Stage 4 still verifies signed-in flows and mutations.
3. ✅ DONE locally (2026-12-04) **Booker local** — B4 contract approved by user. Created backbone migration `20261203000001_date_booking_availability.sql`. Added `bookingAvailability.service.ts`, pure `bookingDuration.ts` with regression tests, wizard `useBookingDuration.ts`, and DurationPicker render/hook/CSS files. Updated wizard navigation/submission guards and Step3Schedule composition. The selected duration is rechecked on submission; invalid custom text cannot advance. Date availability includes earlier-start bookings and stops at the first capacity/self conflict. Daily requests stay within 30 calendar days; minute/hour/week/month retain 12 units. Paged date RPC results in batches of 500 to cover long monthly spans without silent row truncation. Removed the obsolete date-mode occupancy/max computation from the Step 3 hook. Gallery now calls its hook-free Body function directly so fixture state does not remount the picker.

   Verification: final 36 unit test files, TypeScript and production build passed (logs `/tmp/booker-stage4-final-{tests,types,build}.log`). New-file ESLint passed. Final targeted browser suite passed 12/12 (`/tmp/booker-stage4-visual.log`): duration interactions, existing Step3 behaviour and four light/dark snapshots, each deliberately updated and visually inspected. Full lint retains 13 pre-existing errors and four warnings (F2); the full Booker visual suite was not run. Integrated RPC authorization, overlap and placement checks passed, followed by real hourly/daily wizard checks and network-fixture failure/race checks below.

   Database application was performed locally by the user. No hosted deployment occurred. Local migration, RPC and real wizard paths are verified.
4. ✅ DONE locally (2026-12-04) **Manual local tests** — L4.1–L4.5 completed with browser, unit and SQL evidence below. Staging remains unverified.
5. **Staging** — S1 for Vendor; for Booker apply only approved additive backend changes first, then deploy Booker, record its deployment ID/SHA and repeat B4/B5 acceptance cases. Stop for user confirmation.
6. **Production** — P1 for Vendor; for Booker compare staged/production backend versions, apply the exact approved backend release and promote the exact tested Booker deployment. Read-only smoke check. Roll back app deployments independently, keeping any compatible additive backend in place.
### F1 — Gallery hydration diagnostic ⬜ TODO (2026-12-03)

The passing payout gallery run emitted a hydration diagnostic showing an input style difference (caret-color). Cause and user impact unverified. During stage 2 compare the ordinary gallery load with snapshot capture before attributing the diagnostic to the redesign.

### F2 — Booker full-lint baseline ⬜ TODO (2026-12-03)

Full lint has 13 errors and four warnings in existing code, including set-state-in-effect in wizard/schedule hooks, existing any types in booker.service, unescaped text in InstallPrompt and a home link in not-found. The first run had an additional gallery static-components error; calling the hook-free Body directly removed it as required for the new interactive fixture. No new-file lint findings. Record this baseline when judging Stage 3 changes; broader cleanup needs its own scope.


### F3 — Date and overnight summaries ⬜ TODO for user review (2026-12-04)

Manual testing found exclusive next-day date copy and an overnight clock labelled 23:00 PM. Scoped corrections are implemented: inclusive last-day copy in `useStep3Schedule.ts`/`Step3Schedule.tsx`, modulo-day `durationEndClock` in `bookingDuration.ts` with regression tests, and matching pilot assertions. Live retest shows 11:00 PM–11:00 AM; date snapshots show two days through January 16 from January 15. Phone picker fields now use 16px text; date summary uses theme-aware contrast. Verified locally; leave the finding open for user review. The test profile's stale service-worker assets were cleared before retesting; no service-worker application change was made.

## Manual local checks — stage 4 (L4) ✅ 5/5 groups complete (2026-12-04)

Run `/sim-manual-test .plans/2026-12-03-vendor-settings-grouped.md stage 4` in visible local web browsers. Confirm run-specific server, sign-in and test-data permissions. Use Maria/Ben for appropriate local roles, with synthetic fixtures for mutations. Capture screenshots per case and read-only SQL or redacted logs for data effects. Record failures, fixes and retest evidence before S1. Restore reversible changes and list remaining fixtures.

| # | Items | Steps | Expected | Status |
|---|---|---|---|---|
| L4.1 | B1–B2, I1 | Enter from Settings and onboarding, return, refresh, re-enter and switch vendor. Open Profile, appearance, password and closure review; cancel closure. | Correct destination, theme and vendor; no stale draft or closure submission. | ✅ 2026-12-04 — visible Maria/Summit navigation, same-page onboarding, heading/return focus, theme and profile; password/closure review without submission; reload returns overview. `vendor-navigation-verified.png`, `same-page-onboarding.png`, final `vendor-refreshed.png`. |
| L4.2 | B2, I1 | Exercise missing, unknown, saved and read-only payouts; add/change all methods, cancel, remove and simulate load/save failures. | Correct masking, permissions, recovery and completion status; security and closure stay outside payout. | ✅ 2026-12-04 — GCash, Maya and bank saves returned 200 with masked views; blank replacement/cancel, removal and Add/Manage status verified. Failed-load and read-only responses simulated; rejected save retained draft. SQL restoration: Summit 0 payout rows, Citywide existing 1. Screenshots `summit-*-saved.png`, `summit-payout-restored.png`, `payout-load-error.png`, `payout-read-only.png`. |
| L4.3 | B3, B5 | Drive both flows by keyboard at desktop and phone widths in both themes. | Labels, focus return, announcements, target sizes and contrast match acceptance criteria. | ✅ 2026-12-04 — 390/1280 light/dark browser checks; native radio arrows, theme Space, heading/return focus; Booker field boundaries and no document overflow, phone fields ≥16px. Browser tests exercise custom input. Four updated Step3 snapshots individually inspected. Evidence `vendor-*`, `payout-*`, final `booker-390-{light,dark}.png`. This is Chromium web coverage, not a native-device or screen-reader audit. |
| L4.4 | B4 | Exercise every B4/B5 availability fixture: mid-span conflict, two-car capacity, pre-existing overlap, same-booker conflict, zero/open-ended and finite schedules, overnight and partial weeks/months. | Maximum counts whole consecutive units; unknown/stale reads offer retry. Compare UI with local placement. | ✅ 2026-12-04 — RPC auth/grants/bounds/parity and rollback SQL fixtures: prior-start conflict, 7 accepted/8 refused, capacity two, own conflict, multi-day/week/month whole units 3/1/0. Real finite daily and open-ended daily wizard plus overnight hourly verified; 12 hourly accepted/13 refused. Forced unknown read disabled Next and Try again recovered. Weekly/monthly placement verified in SQL and unit cases, not separately booked through UI. `fresh-hour.png`, `availability-recovered.png`; SQL files below. |
| L4.5 | B5 | Exercise the B5 scenarios with the confirmed 30-day limit, type and paste invalid values, use exact max and max+1, change start, review price/end, and simulate competing booking before confirmation. | Correct unit-aware message and total; invalid drafts cannot advance; race handled at confirmation. | ✅ 2026-12-04 — Van Rental 30 accepted/31 refused; finite start Dec17 max4 then Dec18 max3/reset1; valid span reached free-price review. Unit/browser fixtures cover invalid numeric drafts and exact maximum. Mock competing occupancy at confirmation returned to Schedule with availability-changed toast and no insert. `van-limit.png`, `ben-race.png`, final responsive screenshots; 12 targeted browser checks passed. |

## Release

**Local evidence (2026-12-04):** `/tmp/settings-stage4-rpc-check.sql` verifies authorization and aggregate parity. `/tmp/settings-stage4-overlap-check.sql`, `/tmp/settings-stage4-unit-parity.sql`, and `/tmp/settings-stage4-capacity.sql` used local BEGIN/ROLLBACK fixtures; no fixture schedules remain (SQL count 0). Browser screenshots are in `/tmp/settings-stage4/shots/`, with final clock/responsive/retry/refresh evidence in `/tmp/sim-manual-test/shots/`. Seed credentials were used in memory under explicit user authorization, never printed or written to files. Separate test profiles avoid localhost cross-port cookie interference; the sidebar's hardcoded Admin Account label is not identity evidence.

**Test data left:** one free local booking `848e96ad-9aa4-46e9-91a7-8f507395aa57` was unintentionally submitted when an initial race interception missed its query string. It was cancelled through the existing authenticated cancellation RPC, and final SQL confirms `cancelled`. It was created before test-profile isolation, so do not attribute it to Ben. Its history and payout-change audit entries remain; no financial payment was made. Summit's synthetic payout was removed (0 rows); Citywide's pre-existing payout remains (1). No password or account closure was submitted. No environment variables, dependency installs, hosted actions or Git writes.

**Cleanup:** test Chromium profiles on CDP 9233 (PID 38308) and 9234 (PID 56754) are closed after the run. Booker was restarted to load current code and again around the final passing production build; the restored development server remains on :3001 for the user. Vendor :3000 remains running. F1/F2 remain open; F3 records the corrected summaries for user review.

- **S1 ⬜ TODO · 👤 deploy, 👤 + 🤖 verify.** In the vendor Vercel project manually deploy the reviewed revision to staging and record its deployment URL and SHA. With an authorized staging test vendor exercise onboarding, add/change/remove a synthetic destination, masked reload, cancel and error recovery, profile navigation, password entry and closure request review. Check an existing configured vendor as well as one missing details. Stop before submitting an account closure. Gate production on green evidence or a dated user decision for a parked check.
- **P1 ⬜ TODO · 👤 promote and verify.** Confirm the staged deployment ID/SHA matches S1 and that the release diff contains vendor UI/tests only, with no pending backend dependencies. In Vercel select that exact vendor deployment → Promote to Production. Smoke-test the Settings overview and masked payout view read-only. For regression restore the previously recorded good vendor deployment via Vercel rollback. Route corrections through local and staging.

## Docs

Updated `architecture/portals.md` Settings inventory and `architecture/booking-flow.md` duration rules on 2026-12-04, explicitly labelled as locally verified with hosted release pending. Record both release outcomes before marking the overall plan complete.
