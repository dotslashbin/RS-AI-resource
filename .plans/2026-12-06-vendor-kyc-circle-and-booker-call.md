# Bug fixes — vendor completion-modal circles, booker "Call vendor" on the offering page

**Date:** 2026-12-06
**App / scope:** cross-app, independent small fixes: `vendor/components/onboarding/AccountCompletionModal/` (+ 6 visual baselines), `vendor/components/kyc/KycSubmitForm/` (I3, + 4 baselines) and `booker/components/explore/OfferingPage/`. No backbone, schema, RLS, env or mobile changes. Cross-app approved by the user 2026-12-06 (D3).
**Status:** COMPLETE (2026-12-07) — release: staging ✅ · production ✅ (vendor 0.64.2, booker 0.35.1; tested and promoted by the user). F7 stays open for the user.
**TAOCP:** none applicable — UI markup only

> Two small UI bug fixes the user reported together. Optimise for the smallest change that
> follows an existing pattern, and prove each one live (`/sim-manual-test`) before anything is committed.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** I# = Important, D# = Decision, F# = Finding, L3.# = manual local check
> (stage 3), S# / P# = staging / production release step. Numbers are plan-local; qualify
> cross-plan refs by app (e.g. "vendor I1").

---

## ▶ RESUME HERE (updated 2026-12-07, plan closed)
- **Done:** I1, I2, I3 shipped. Vendor **0.64.2** (`c2fe7bb`, `b14acf8`, `e342064`, `e1bdd61`) and booker **0.35.1** (`f3de9c6`) are tagged and merged into `master` and `develop` in both repos. The user tested staging (S1–S4) and promoted to production (P1–P4), reported 2026-12-07.
- **Live where:** local, staging and production: all three fixes.
- **Next:** nothing in this plan. **F7** (stale booker `step3date` baselines) is open for the user. Do it on a fresh branch from booker `develop`, **not** from `feature/date_blocking` (see F7).
- **Watch out for:** `feature/date_blocking` (vendor and booker) predates these releases. Vendor's copy still has the old KYC label, and booker's changes the same `OfferingPage.tsx` destructure line. Merge `develop` into it and keep both `phoneHref` and `notice`.

---

## Findings (investigation 2026-12-06)

- **F1 — The "bullet" is a JSX icon, not CSS.** [code] `AccountCompletionModal.tsx:106-108` renders
  lucide `<Circle size={17}>` for an unfinished step and `<CheckCircle2>` (emerald) for a finished
  one. No CSS rule draws it, so the user's "CSS-only" guess is close but not exact: one JSX branch
  and an import go.
- **F2 — Vendor blast radius is one component.** [code] Mounted only by `components/layout/AppShell/AppShell.tsx:267`
  and the gallery fixture `app/ui-gallery/page.tsx:1046`. No other vendor component imports `Circle`.
  `ezzy-vendor-mobile` has no completion modal (grep, 2026-12-06).
- **F3 — State stays legible without the icon.** [code] The "Complete"/"Incomplete" word
  (`AccountCompletionModal.tsx:114-118`) carries the state in words, not colour (ux-design §5 still met).
  `visual-tests/pilot.spec.ts:1229-1262` asserts on the word, not the icon, so the behaviour tests stay green.
- **F4 — Six vendor baselines change.** [code] `visual-tests/pilot.spec.ts-snapshots/completionmodal{,-offering,-payout}-{light,dark}-chromium-linux.png`.
- **F5 — Booker already loads the phone and already has the pattern.** [code] `CatalogueVendor.phone`
  (`booker/lib/types.ts:191`) is selected in `services/offerings.service.ts:75,108`. `VendorPage.tsx:70-75`
  renders `tel:` + "Call vendor", hidden when `vendor.phone` is `''` (`vendors.phone` is `NOT NULL DEFAULT ''`,
  `architecture/schema.md:277`). `BookingDetailModal`'s hook builds the href in the hook (`useBookingDetailModal.ts:191`).
  The offering page's rail tells users to "ask them directly" (`OfferingPage.tsx:180-182, 194-196`) with no way to.
- **F6 — Booker has no OfferingPage baseline.** [code] The only gallery mode (`offeringphotos`,
  `app/ui-gallery/page.tsx:781`) is never baselined, and every gallery vendor has `phone: ""`, so no booker
  baseline changes. The signed-out `PublicOfferingPage` withholds phone by design (`lib/types.ts:212-215`) — untouched.

- **F7 — Booker `step3date-{light,dark}` baselines are stale on `develop`, not caused by this plan.** [run] 2026-12-06:
  the full suite fails only these two, by 697 px — the wizard's duration `<select>` is narrower than its baseline.
  `cc2c32c` "Keep duration choices compact" (2026-12-04) changed `components/booking/steps/Step3Schedule/DurationPicker.module.css`
  only; the baselines were last written in `1479717`. This plan touches neither file. **Left for the user**: re-record
  `-g step3date` on the branch that owns `cc2c32c` (look at the diff first). ⬜ open, not this plan's to close.
  **Where, checked 2026-12-07:** `cc2c32c` is in booker `master` and `develop` (shipped with 0.35.1), so production has the
  same stale pair. Do it on a **new branch from `develop`** (e.g. `bugfix/step3date_baselines`), with
  `npx playwright test visual-tests/pilot.spec.ts -g step3date --update-snapshots`, then look at both PNGs.
  ⚠️ **Not on `feature/date_blocking`:** it changes `Step3Schedule.{tsx,module.css}` and `useStep3Schedule.ts` (+192/−20 vs
  `develop`), so a re-record there would bake unreleased closure UI into the baseline. The closed release branch is not
  needed: F7 never belonged to it.
  **Executed 2026-12-07 on booker `develop`** (at `1f6505c`, at the user's request): reproduced first (light 697 px, dark
  12,060 px, both only the duration `<select>`, now compact), re-recorded with `-g step3date --update-snapshots` (2 files),
  dark PNG viewed by eye. Full `npm run test:visual` **232 passed**, exit 0 (was 230 + 2 failed). Committed as `0b745d5` on booker
  `develop` (local, not pushed). **Status left for the user to close** (core rules: follow-ups are not closed by Claude).

---

## IMPORTANT

### I1 — vendor: remove both state icons from "Complete your account"  ✅ DONE (2026-12-06) — code + machine checks ✅, live L3.2–L3.4 ✅, L3.1 accepted on baseline coverage by the user (D4)
**File:** `vendor/components/onboarding/AccountCompletionModal/AccountCompletionModal.tsx:3, 103-108`
Each step row starts with a hollow circle (unfinished) or green check (finished) that reads as a
list bullet (user report + screenshot, 2026-12-06).
**Fix approach (D1 = Option B):**
- Delete the `{isDone ? <CheckCircle2 …/> : <Circle …/>}` ternary and its comment (`:103-108`).
- Drop `CheckCircle2, Circle` from the lucide import (`:3`); keep `Layers, Wallet, X`.
- Replace the deleted comment with one line at the status word (`:114`): the word carries the state, never colour alone (ux-design §5).
- Keep the `flex items-start gap-2.5` wrapper as is (with one child it has no visual effect). Removing it is unrelated cleanup.
- `visual-tests/pilot.spec.ts:1237` comment says "Icon AND word": reword to "The word". Comment only, no assertion change.
- Regenerate the 6 baselines in F4 with `npm --prefix vendor run test:visual:update -- -g "completionmodal"`, then look at each PNG (rows aligned, no circle, both themes) before accepting.

**Component separation:** still a pure display component (no state, effects, handlers or non-trivial
styling); no hook or module CSS needed, unchanged from today.
**Verification:** machine: `npx tsc --noEmit`, `npm run lint` (0/0), `npm test`, full `npm run test:visual`
(112 baselines, only the 6 intended diffs regenerated). Live local: L3.1–L3.4.

✅ **Executed 2026-12-06** on vendor branch `bugfix/kyc_circle`: ternary + `CheckCircle2`/`Circle` import removed, comment moved
to the status word, `pilot.spec.ts:1238` comment reworded. Machine-verified: `tsc --noEmit` clean; `npm run lint` 0/0;
`npm test` 616/616; `-g completionmodal --update-snapshots` rewrote exactly the 6 F4 PNGs (git status shows no other
snapshot), two inspected by eye (dark both-incomplete, light offering-done: no icon, rows aligned, no CTA on the done row);
full `npm run test:visual` **233 passed**, exit 0. Not yet verified: live app (stage 3).

### I2 — booker: "Call <number>" link on the offering page  ✅ DONE (2026-12-06) — code, machine checks and live L3.5–L3.9 all ✅; real-phone dialler is S4 (staging)
**File:** `booker/components/explore/OfferingPage/useOfferingPage.ts:194`, `OfferingPage.tsx:2, 143-152`
A signed-in user looking at an offering has no way to contact the vendor (F5).
**Fix approach (D2 = Option A):**
- Hook: add `phoneHref: vendor.phone ? \`tel:${vendor.phone.replace(/\s+/g, "")}\` : null` next to
  `directions` in the return object. Same normalisation as `VendorPage.tsx:72` and `useBookingDetailModal.ts:191`, so all three stay identical.
- Render: in `.vendorActions`, between "Get directions" and "All N services":
  `{phoneHref && <a href={phoneHref} className={styles.secondary}><Phone size={14} aria-hidden /> Call {vendor.phone}</a>}`.
  Label shows the number as the vendor stored it. No `target`: `tel:` must not open a new tab.
- Import `Phone` from `lucide-react` (`:2`).
- No new CSS: `.secondary` already sets 40px (44px on phones) min-height and wraps with `flex-wrap`.
- Behaviour, stated so nobody "improves" it: a phone opens its dialler pre-filled and the user presses
  call (no browser auto-dials). A desktop hands `tel:` to its OS calling app (Phone Link / FaceTime / Skype),
  and the number is readable in the label for manual dialling. No user-agent sniffing and no copy button: out of scope (D2).

**Component separation:** the href is derived in the hook; the `.tsx` only renders it. Styling uses the
existing module class. No inline style.
**Verification:** machine: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run test:visual` (expected
unchanged per F6). Live local: L3.5–L3.9. Real-phone tap: S4.

✅ **Executed 2026-12-06** on booker branch `bugfix/vendor_call_link`: `phoneHref` in the hook return, `Phone` import,
`phoneHref` destructured, link between "Get directions" and "All N services". ⚠️ Line refs above were taken from a
newer working copy: this branch's base has no `CurrentBlockNotice` (schedule-blocking work is on `feature/date_blocking`),
so `OfferingPage.tsx` lines sit ~2 earlier; the diff applies cleanly. Machine-verified: `tsc --noEmit` clean; `npm run lint`
0 problems; `npm test` 373/373; full `npm run test:visual` **230 passed, 2 failed**: `step3date-{light,dark}`, pre-existing
and unrelated (F7). No OfferingPage baseline changed (F6 held). Not yet verified: live app (stage 3).

---

### I3 — vendor: reword the "Individual" applicant type in KYC step 1  ✅ DONE (2026-12-06)
**File:** `vendor/components/kyc/KycSubmitForm/KycSubmitForm.tsx:49`
Added by the user 2026-12-06 (screenshot of "Verify your business → Applicant type"). The Individual card's
description read "Sole proprietor or freelancer".
**Fix approach (D6):** description only → "Individual service provider (e.g. freelancers, skilled workers, contractors)".
The card title "Individual" and the stored `individual` value are unchanged, so no data, Command or mobile impact
(grep 2026-12-06: the string exists nowhere else in vendor, command, booker, ezzy-vendor-mobile, backbone or architecture/).
**Component separation:** text in an existing literal; no structural change.
✅ **Executed 2026-12-06** on vendor `release/version-0.64.2` (D6). Machine-verified: `tsc` clean; lint 0; `npm test` 616/616;
re-recorded 4 baselines — `kycsubmit-{light,dark}` and `kycstatus-none-suspended-{light,dark}` (the latter embeds the same step;
the label wraps to two lines and the centred card grows ~17px). Both viewed by eye. Full `npm run test:visual` **233 passed**, exit 0.
Not run live: plain text in a screenshot-covered view; S3 on staging covers it (no separate `/sim-manual-test` asked for).
✅ **Revised 2026-12-06 (D7)** — examples changed to "Individual service provider (e.g. helpers, cleaners, painters, plumbers)",
same branch. Same checks re-run: `tsc` clean; lint 0; 616/616; the same 4 baselines re-recorded (still two lines), viewed by eye;
full `npm run test:visual` **233 passed**, exit 0. Committed as `e1bdd61` on `release/version-0.64.2`, after `e342064`.

## DECISIONS
- D1 — vendor: drop only the hollow circle, or both state icons? → **Option B, both** (resolved 2026-12-06,
  user, from the side-by-side preview) — rows align; the word carries the state.
- D2 — booker: how to show the contact? → **Option A, one `tel:` button labelled "Call <number>"** in the
  "Where" card (resolved 2026-12-06, user) — one control, number visible on desktop.
- D4 — L3.1 (two-steps-left modal) unreachable locally → **accept the re-recorded `completionmodal-{light,dark}` baselines as its coverage** (resolved 2026-12-06, user). I1 closed on that basis.
- D5 — order before release → **commit first, then release** (2026-12-06, user): the user manages the branches before S1.
- D6 — I3 wording and branch → **"Individual service provider (e.g. freelancers, skilled workers, contractors)"**, made directly on vendor `release/version-0.64.2` so it ships in 0.64.2 with I1 (resolved 2026-12-06, user).
- D7 — I3 examples revised by the user ("helpers. cleaners, painter. plumber and etc") → tidied to **"(e.g. helpers, cleaners, painters, plumbers)"**: plurals and commas, "and etc" dropped because "e.g." already says the list is open (2026-12-06, user request; tidy-up by Claude, same approach as D6).
- D3 — two apps in one task (core-rules approval gate) → **approved** (2026-12-06, user asked for both
  fixes in this one plan). The fixes share no code and ship as separate commits and releases per app.

## DEFERRED / COSMETIC
- **`ezzy-booker-mobile` offering screen has no call link either** (only `BookingDetail` has `tel:`).
  Parity gap, out of scope: another app; needs its own plan if wanted.
- **The rail's "ask them directly" note** (`OfferingPage.tsx:180-182, 194-196`) could link to the same
  number. Not requested; the Where card button sits on the same page.
- **Signed-out public offering page** keeps withholding the phone (share plan D3). Not changed.

## Execution order
1. **Stage 1 — I1 vendor.** Code, then the machine checks, then the 6 baselines regenerated and inspected.
2. **Stage 2 — I2 booker.** Independent of stage 1; either order works.
3. **Stage 3 — `/sim-manual-test .plans/2026-12-06-vendor-kyc-circle-and-booker-call.md 3`.** Runs the L3 table below on
   local, for both apps. ⛔ **Nothing is committed until stage 3 is green.** Then a commit draft per repo
   (`vendor`, `booker`, root for this plan) per `.claude/skills/commit-drafting/SKILL.md`. The user commits.
4. **Stage 4 — staging release** (S1–S4).
5. **Stage 5 — production release**, always last (P1–P4).

## Release (§12)
No migrations, Edge Functions, secrets or env vars. Order within each environment: the two apps
are independent, so either goes first, and every in-between state is safe (each fix is self-contained UI).

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | vendor: merge the fix into `develop`, cut `release/version-0.64.2` (version bump only), deploy to vendor staging | Deployment URL + commit noted here for P3; footer shows v0.64.2 |
| S2 | 👤 | booker: same, `release/version-0.35.1`, deploy to booker staging | Deployment URL + commit noted here; footer shows v0.35.1 |
| S3 | 👤 + 🤖 | Staging repeat of L3.1–L3.2 (vendor) and L3.5–L3.7 (booker); vendor KYC step 1 shows the I3 wording | ⛔ all green |
| S4 | 👤 | **Real phone** on booker staging: open an offering whose vendor has a phone, tap "Call <number>" | ⛔ dialler opens with the number filled in; no new tab |

**Result:** S1–S4 ✅ 2026-12-07, tested on staging by the user (reported in chat; not re-checked by Claude). Evidence in git: tags `v0.64.2` / `v0.35.1`. S1's release branch was cut by the user and already held the I3 commits.

⛔ **Staging fully green before anything touches production.**

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: nothing else pending in either app (`git log` main..release branch shows only this fix + bump) | ⛔ only this plan's changes |
| P2 | 👤 | No DB or function step | — |
| P3 | 👤 | Vercel **Promote** the exact tested staging deployments (vendor, booker) | Footers v0.64.2 / v0.35.1 |
| P4 | 👤 | Production smoke: modal has no circles; offering page shows "Call <number>" for a vendor with a phone | ⛔ all green |

**Result:** P1–P4 ✅ 2026-12-07, promoted and checked by the user (reported in chat; not re-checked by Claude). All fix commits are ancestors of `master` and `develop` in both repos (`git merge-base --is-ancestor`, 2026-12-07). The release branches were closed before this plan was. That does no harm: both are fully merged and tagged.

## Verification

Machine checks per item are listed under I1 and I2. Manual checks:

**Manual local checks — stage 3 (L3)**  ✅ 9/9 — 8 observed live, L3.1 accepted on baseline coverage (D4) (run 2026-12-06 by `/sim-manual-test`: visible Chromium on WSLg over CDP; vendor dev :3000, booker dev :3001; signed in with local seed accounts at the user's instruction — vendor admin `maria@bookdeck.com` (Harbor Sports Complex), booker `carla@bookdeck.com`; passwords read from `seed.sql` at run time, never printed)
Setup: local Supabase running; vendor dev on :3000 or the port `/sim-manual-test` picks, booker dev on its own
port (see repo-app-ports). Vendor: a local vendor account with at least one step unfinished. Confirm with read-only
SQL (no offering, or no payout method); if none exists, register a new vendor locally rather than editing rows.
Booker: a seeded booker account; find with read-only SQL one active vendor with a non-empty `phone` and, if any,
one with `phone = ''`. ⚠️ Do not edit `vendors` rows to make a case; if no empty-phone vendor exists, L3.8 is ⏸ and the user is asked.
Never place a real call.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L3.1 | I1 | Vendor: sign in as the incomplete vendor; the modal auto-opens (or open it from the top-bar reminder) | No circle/check before any step; icon + title + "Incomplete" row starts at the card's left padding | ✅ 2026-12-06 — **accepted on baseline coverage by the user (D4)**, not run live. Why: the **two-steps-left** state needs a vendor with no offering; locally only the 11 `pending_activation` vendors qualify, and they are hand-registered (not in `seed.sql`), so no login. The unfinished-row half was observed live in L3.2/L3.3 (payout row). Covered by the re-recorded `completionmodal-{light,dark}` baselines. |
| L3.2 | I1 | Same, OS/app theme switched light ↔ dark | Same in both themes; status word readable | ✅ 2026-12-06 — `emulateMedia(dark)` → `html.dark`; 0 circle icons in the dialog; rows aligned, words readable (`/tmp/claude-1000/s/971869697896/scratchpad/sim/shots/l3_2-modal-dark.png`) |
| L3.3 | I1 | With one step finished (e.g. after creating an offering locally through the UI), reopen the modal | Finished row: title + green "Complete", no check icon, no button; both rows left-aligned identically | ✅ 2026-12-06 — seeded Harbor already has offerings (no data created): "1 step left", Complete / Incomplete words; DOM: 0 circle/check svgs, 1 svg per row (Layers/Wallet), both titles at x=492; no CTA on the done row (`/tmp/claude-1000/s/971869697896/scratchpad/sim/shots/l3_3-modal-dark.png`, light theme despite the name) |
| L3.4 | I1 | Press "Create offering" / "Add payout details" | Still routes to the existing flows (unchanged behaviour) | ✅ 2026-12-06 — "Add payout details" closed the modal and opened `?page=settings` → Payout details form; nothing saved (`/tmp/claude-1000/s/971869697896/scratchpad/sim/shots/l3_4-payout-cta.png`). "Create offering" not pressable for this vendor (step done); its code is unchanged |
| L3.5 | I2 | Booker: sign in, open an offering whose vendor has a phone (desktop width) | "Where" card shows "Get directions", "Call <stored number>", "All N services" | ✅ 2026-12-06 — Citywide Sports Center → Private Coaching Session: actions = [Get directions, Call +63 917 800 0001, All 10 services]; label matches `vendors.phone` by SQL (`/tmp/claude-1000/s/971869697896/scratchpad/sim/shots/l3_5-offering-desktop.png`) |
| L3.6 | I2 | Inspect the link | `href` = `tel:` + number with whitespace removed; no `target` | ✅ 2026-12-06 — `href="tel:+639178000001"`, `target` null, 40px tall at desktop |
| L3.7 | I2 | Same page at 390px width | Button wraps cleanly, ≥44px tall, number not truncated | ✅ 2026-12-06 — own row, 44px × 188px, inside the card, `scrollWidth ≤ clientWidth` (`/tmp/claude-1000/s/971869697896/scratchpad/sim/shots/l3_7-offering-390.png`) |
| L3.8 | I2 | Open an offering of a vendor with `phone = ''` | No call button; card otherwise unchanged | ✅ 2026-12-06 — no local vendor has an empty phone (SQL: 25/25 set), so checked on `/ui-gallery?mode=offeringphotos` (real `OfferingPage`, fixture vendor `phone: ""`), no row edited: 0 "Call" links, 0 `tel:` hrefs, card = "All 1 service" only (`/tmp/claude-1000/s/971869697896/scratchpad/sim/shots/l3_8-no-phone.png`) |
| L3.9 | I2 | Click the link on desktop (headless/WSLg browser) | Browser hands off to a `tel:` handler or does nothing; page does not navigate away or error | ✅ 2026-12-06 — real click: URL unchanged, offering still shown, 0 new tabs, 0 page/console errors (no `tel:` handler on WSL Chromium) (`/tmp/claude-1000/s/971869697896/scratchpad/sim/shots/l3_9-click-desktop.png`) |

Real-device dialler behaviour cannot be shown locally on WSL: S4 covers it on staging.

**Test data left:** none. No rows created or edited; L3.4 opened the payout form without saving. Dev logs: 0 errors in either app.
**Stopped:** vendor dev :3000 (pid 75712), booker dev :3001 (pid 75733), Chromium CDP :9222 (pid 76012); all three ports confirmed free. No env lines added.

## Docs
**Docs:** `architecture/portals.md` (booker offering page: the "Call <number>" link), `architecture/vendor-kyc.md` (step 1 card wording). No change to the account-completion line: it never described the icons.
