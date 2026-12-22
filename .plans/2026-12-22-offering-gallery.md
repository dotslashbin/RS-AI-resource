# Offering gallery and multiple vendor photos

**Date:** 2026-12-22
**App / scope:** `vendor/` (photo limit and guide copy) · `booker/` (Offering page and shared-link page gallery) · root `architecture/` (docs). Cross-app: needs approval (AGENTS.md, Ask Before).
**Status:** IN PROGRESS — all build items done: stage 1 committed in `vendor/` (`91ae538`, not pushed); stage 2 in `booker/` uncommitted, awaiting your commit · release: staging ⬜ · production ⬜
**TAOCP:** none applicable — UI, guide copy and visual tests only. The cover order is the existing `sort_order` read, not a new algorithm.
**Design:** approved 2026-12-22 from the preview `.plans/previews/offering-gallery/` (open `index.html`; see its README for the design rationale and findings F1–F5).
**Schema:** none. The photo cap is an app-level rule by design (`vendor/services/offeringAttachments.service.ts:25-30`: "deliberately NOT in the database"), and the booker's gallery reads the photos it already fetches.

> One-line framing: let vendors keep several photos, and let bookers browse them in a viewer, with no change to how the cover is chosen or how photos are stored.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = Blocker · I# = Important · D# = Decision · F# = Finding · S# / P# = staging / production release step. Numbers are plan-local; cross-plan references are qualified by app (e.g. "vendor I1").

---

## ▶ RESUME HERE (updated 2026-12-22, all build items done)
- **Done so far:** stage 1 (B1, B2) committed in `vendor/` (`91ae538`). Stage 2 (B3, B4, I1, I2) written and verified in `booker/`, uncommitted. B5, I3, I4 and I5 done. Docs updated in `architecture/portals.md` (root, uncommitted).
- **Live where:** local — vendor committed `91ae538` (not pushed); booker and root docs changes UNCOMMITTED (you commit) · staging — nothing · production — nothing.
- **Next:** the release, by you: S1 (deploy vendor to staging), S2 (deploy booker to staging), S3 (manual staging check). Production (P1–P3) only after staging is green. Commit the booker and root changes first.
- **Watch out for:** the booker pilot suite has 151 failing screenshot tests on clean HEAD too (F12). They are not from this plan and were not re-baselined. The shared-link page has not been checked in a browser. The over-limit label has no test (I3). `ezzy-vendor-mobile` has uncommitted `package.json` and `package-lock.json` changes that this plan did not make (I5).

---

## Investigation findings (read from the code, 2026-12-22)

- **F1 — Why vendors cannot upload several photos.** `MAX_PHOTOS = 1` at `vendor/services/offeringAttachments.service.ts:31`, documented as a temporary launch limit lowered from 3 on 2026-09-15 (plan `2026-09-14-vendor-offering-photo-limit-and-kiosk-offering-cards.md`, I1). The editor hides the add tile at the limit (`vendor/components/offerings/OfferingAttachmentsEditor/OfferingAttachmentsEditor.tsx:83`, `useOfferingAttachmentsEditor.ts:182`), and `addPhoto` refuses past it (`useOfferingAttachmentsEditor.ts:189-190`). The editor already counts photos rather than the limit (`:183-185`, and `OfferingAttachmentsEditor.tsx:61`), so raising the constant is the whole vendor-side change, plus the guide copy.
- **F2 — Primary picture.** There is **no explicit primary or cover field**. The cover is the first photo by `sort_order`: `booker/services/offeringPhotos.service.ts` ("the FIRST photo is the cover"), `vendor/lib/types.ts:365`, and the vendor's reorder control ("Reordering photos is how the vendor picks the cover", `useOfferingAttachmentsEditor.ts:261`). **Out of scope, per the request.** This plan does not change it (D9).
- **F3 — The booker shows three photos.** `booker/components/explore/OfferingPage/OfferingPage.tsx:54` (`photos.slice(0, 3)`). The data is not capped: `getPhotos` (`booker/services/offeringPhotos.service.ts`) is called from `useOfferingPage.ts:61`, and the public RPC returns every active photo in `sort_order` (`backbone/supabase/migrations/20261117000001_public_offering_rpc.sql:61-71`). No backend change is needed for a gallery.
- **F4 — The shared-link page has the same row.** `booker/components/explore/PublicOfferingPage/PublicOfferingPage.tsx:71-87` repeats the three-photo markup, with its own inline `style` backdrop at `:78`, using the same `OfferingPage.module.css`. Anonymous visitors reach it through a share link. In scope (D5 yes).
- **F5 — Inline styles.** The booker's backdrop (`OfferingPage.tsx:60`, `PublicOfferingPage.tsx:78`) uses `style={{ backgroundImage }}`. This breaks the no-inline-style rule (`booker/AGENTS.md`/`core-rules`). The new component must not repeat it. Replacing the row removes it on the Offering page; the shared page is covered by D5.
- **F6 — Visual specs already cover the row.** `booker/visual-tests/photo-aspect.spec.ts:77` tests 2 and 3 photos; `:99` tests one photo as a banner. `booker/visual-tests/public-offering.spec.ts:44` tests the no-photo placeholder. Tile markup changes (tiles become buttons), so these baselines need reviewing.
- **F7 — Mobile apps.** `ezzy-vendor-mobile` has no offering photo editor (kiosk only, reading `kiosk.service.ts`); `ezzy-booker-mobile` reads `offering_attachments` but has no cap. Neither is changed by this plan.
- **F8 — Resolved 2026-12-22.** `20261129000001_public_vendor_offerings_rpc.sql` returns ONE cover photo per offering (`limit 1`, line 68), so the vendor's shared list is unaffected. The offering share page calls `get_public_offering` (`20261117000001`), which returns every active photo. B4 needs no backend change.

---

## BLOCKERS

### B1 — Raise the vendor photo limit  ✅ DONE (2026-12-22)
**Executed (committed `91ae538`):** `MAX_PHOTOS` 1 → 5 and the comment rewritten (`vendor/services/offeringAttachments.service.ts:27-31`). Editor logic untouched. **Verified:** `npx tsc --noEmit` exit 0; `npm run lint` exit 0; `npm test` 674/674 pass. **Not verified:** the upload path with a real bucket (live check, stage S3).
**File:** `vendor/services/offeringAttachments.service.ts:25-31` (comment and `MAX_PHOTOS = 1`)
**Gap:** The cap is 1 (F1). Vendors cannot add a second photo.
**Fix approach:** Set `MAX_PHOTOS = 5` (D1), and rewrite the "TEMPORARY LAUNCH LIMIT" comment to describe the new value. Do not change the editor logic: it already keys every photo control off the count. Offerings holding more than the limit keep their photos; the add tile stays hidden there (existing behaviour, `useOfferingAttachmentsEditor.ts:183-185`).
**Depends on:** D1 (resolved: 5).

### B2 — Vendor guide copy  ✅ DONE (2026-12-22)
**Executed:** the user-facing "Offering photos" entry (`vendor/components/dashboard/GuideModal/guideItems.ts:172`) now says up to 5 photos, first is the cover, change the cover with the Move earlier/later arrows, remove with Remove. The JSDoc note at `:152-154` updated. `ezzy-vendor-mobile` unchanged (F7). **Verified:** the guide visual specs `guide-light`, `guide-dark` and the "getting started guide modal" spec pass (3/3, Playwright, exit 0) after the assertion update in F9. **Not verified:** the wizard help text (`vendor/components/offerings/OfferingCreateWizard/wizardSteps.ts:43`, "Add a photo") is unchanged and still accurate; the full vendor visual suite was not run.
**File:** `vendor/components/dashboard/GuideModal/guideItems.ts:152-159` (the "photos" entry: "1 since 2026-09-15 … add tile hidden once full")
**Gap:** The guide tells vendors the limit is 1. The rule that the guide changes in the same commit as the UI is in `architecture/portals.md` (the vendor-guide note, ~line 768).
**Fix approach:** Update the copy to 5 photos and describe several photos, with the first as the cover. `ezzy-vendor-mobile`'s guide has no photo copy (F7), so it does not change.
**Depends on:** D1 (resolved: 5). Ships in the same commit as B1 (vendor repo).

### B3 — Booker gallery and viewer on the Offering page  ✅ DONE (2026-12-22: tsc 0, lint 0, node 418/418; browser scratch check 23/23 at 1280 and 390px, see F11)
**Files:**
- `booker/components/explore/OfferingPage/OfferingPage.tsx:52-72`: replace the `slice(0, 3)` row and the inline-style backdrop (`:60`) with the new gallery.
- New `booker/components/explore/OfferingPhotoGallery/`: `OfferingPhotoGallery.tsx` (render only: three tiles, the "View all N photos" button, the placeholder when there are none), `useOfferingPhotoGallery.ts` (open state, the index, arrow and Escape keys, focus return), `OfferingPhotoGallery.module.css`.
- New `booker/components/explore/OfferingPhotoViewer/`: `OfferingPhotoViewer.tsx` (render only), `useOfferingPhotoViewer.ts` (step and clamp, disabled ends), `OfferingPhotoViewer.module.css`. Built on the dialog primitive in `booker/components/ui/dialog.tsx`, which wraps `@base-ui/react/dialog` (`booker/package.json`, `@base-ui/react ^1.4.1`). **Not Radix.**

**Gap:** The Offering page cannot show more than three photos or enlarge one (F3).
**Fix approach:** Reuse `getPhotos` via `useOfferingPage` (no new fetch, no service change). Tiles are `<button>`s with an `aria-label` ("Open photo n of N"). The viewer shows one photo `contain` on a near-black ground in both themes, with previous/next (disabled at the ends, no wrap), a counter with `aria-live="polite"`, and a close button of at least 44×44. A single photo keeps the 21:9 banner, carries a "View photo" caption (D4), and opens the viewer with no arrows or counter. Zero photos keeps the existing "No photos yet" block.
**Step logic (D12):** the next index, the clamp, the disabled ends and the counter text live in a pure `booker/lib/offeringPhotoStep.ts`, with a node test in `lib/`. The hook only wires that function to state.
**Modal and scroll (D15):** the viewer is a modal dialog, which takes the body scroll lock from `@base-ui/react/dialog` (`useDialogRoot.js:92`). Keep `modal` at its default; do not set it to false.
**Initial focus (D15):** the dialog container takes focus on open, so arrows and Escape work at once. The close button is reachable with Tab.
**Loading and failure (D13):** each photo fades in once it decodes, with no spinner. A photo that fails to load shows a labelled "Photo unavailable" tile in the same frame; the arrows and counter keep working.
**Alt text (D14):** the photo's title when present, otherwise "<offering name>, photo n of N" (in the viewer and on the tile). 
**Caption (D16):** the "View photo" caption is a small pill below the banner, outside the image.
**Component separation (`component-separation` skill):** each `.tsx` is render-only; state, keys and focus live in the hook; styling is in `.module.css`. The backdrop uses an `<img>` with a CSS blur, not an inline `style` (F5). No inline `style` is added.
**Depends on:** D2, D3, D4 (all resolved: arrows only, no thumbnails, caption yes), D11–D16 (resolved 2026-12-22).

### B4 — Shared-link page gallery (conditional on D5)  ✅ DONE (2026-12-22: `PublicOfferingPage` renders `OfferingPhotoGallery`, inline style removed; tsc/lint/tests pass; the browser check covered the Offering page only, see F11)
**Files:** `booker/components/explore/PublicOfferingPage/PublicOfferingPage.tsx:71-87` and `PublicOfferingPage.module.css`.
**Gap:** Same three-photo row and inline-style backdrop (F4, F5).
**Fix approach:** Reuse the B3 gallery and viewer there, and remove the inline style. F8 is resolved: `get_public_offering` returns every active photo.
**Depends on:** D5 (resolved: yes), B3.

### B5 — Visual baselines and a viewer spec  ✅ DONE (2026-12-22: `photo-aspect` + `public-offering` + new `offering-viewer.spec.ts`: 29/29 pass, exit 0; no screenshot baseline depends on the gallery, so none re-recorded; see F12)
**Files:** `booker/visual-tests/photo-aspect.spec.ts` (`:77` counts 2 and 3; `:99` one photo), `booker/visual-tests/public-offering.spec.ts:44`, and a new spec for the viewer.
**Gap:** Tile markup changes. The existing baselines may differ, and no spec covers the viewer (F6).
**Fix approach:** Add a spec: five portrait/landscape/square photos, open the viewer, step with the keys, check the disabled end, close with Escape, and check focus returns to the tile. Add the node test for `lib/offeringPhotoStep.ts` (D12). Also check that a broken photo URL shows the "Photo unavailable" tile (D13). Re-baseline only after reviewing each diff. Follow the Playwright re-run rule in the project memory (no `tail` on runs, and check the failure count and exit code).
**Depends on:** B3 and B4.

---

## IMPORTANT

### I1 — Keyboard and accessibility  ✅ DONE (2026-12-22: keyboard path machine-checked by `visual-tests/offering-viewer.spec.ts` and the browser check, F11/F12; no screen reader run, as the Verification section says)
Tiles and buttons are reachable with Tab and activate with Enter or Space. Focus returns to the tile that opened the viewer. Escape closes. Each control is at least 44×44. The counter announces politely. Machine-checked by B5; a real screen reader is not checked (see Verification).

### I2 — Lone-photo affordance (D4 yes)  ✅ DONE (2026-12-22: "View photo" pill under the banner, found and clicked in the browser check, F11)
A single photo is a plain banner, which may not look tappable. Add a small "View photo" caption to the banner (see B3).

### I3 — Existing offerings  ✅ DONE (2026-12-22, checked by reading; no code change)
No data change. Checked: no migration, trigger or constraint on `offering_attachments` counts or removes rows (`backbone/supabase/migrations/20260829000001_offering_attachments.sql`, `20261117000001_public_offering_rpc.sql`, `20261129000001_public_vendor_offerings_rpc.sql`). The limit is read only in the upload guard: `vendor/components/offerings/OfferingAttachmentsEditor/useOfferingAttachmentsEditor.ts:182` (`photosFull` at `>=`) and `:190`. Over the limit the label reads "N photos · limit M" (`:183-185`), and upload stays blocked. Remove and reorder are not gated by the limit. The editor list (`getAttachments`) has no `range`/`limit`. The paged reads (`getAttachmentsForOfferings`, `getAttachmentSummaries`) go through `fetchAllPages` until every row is in. Booker `getPhotos` has no limit, and `get_public_offering` returns every active photo. The three-tile display is a booker display slice, not data. NOT verified by a test: no existing test pins the over-limit label, and none was added (the logic is inline in the hook; extracting it would be a refactor).
No data change. Offerings that already hold photos keep them. Offerings holding more than the new limit (5) keep their extra photos, and the editor shows "N photos · limit M" (`useOfferingAttachmentsEditor.ts:183-185`). The booker shows all of them in the viewer.

### I4 — Documentation  ✅ DONE (2026-12-22: `architecture/portals.md` updated in four places: booker offering photos, the viewer spec note, the vendor photo limit; `conventions.md` and `schema.md` checked and need no change, since they describe no gallery rule and the schema is unchanged)
`architecture/portals.md` (booker Offering page and shared-link page descriptions; vendor photo limit and guide copy, ~line 768) and `architecture/conventions.md` if the new component folders need a note. Closed with the `**Docs:**` line.

### I5 — Scope boundary (written, not changed)  ✅ DONE (2026-12-22, checked against git: the stage-1 vendor commit `91ae538` touches only `guideItems.ts`, `offeringAttachments.service.ts` and `pilot.spec.ts`; `booker/` changes are this plan's files only; `ezzy-booker-mobile` is clean; `ezzy-vendor-mobile` has modified `package.json` and `package-lock.json` that this plan did not touch and that are left for you, F7; primary-picture behaviour unchanged, D9; no image management added beyond the existing reorder)
`ezzy-vendor-mobile` and `ezzy-booker-mobile` are not changed (F7). Primary-picture behaviour is not changed (F2, D9). No image management beyond the existing reorder is added.

---

## FINDINGS FROM EXECUTION
- **F10 — Stage 2 deviations and state (2026-12-22).** (a) No `useOfferingPhotoViewer.ts`: the viewer is display-only and takes its state and handlers from `useOfferingPhotoGallery.ts`, which owns the open state, index, keys and image state. One hook, one owner. (b) The viewer uses `@base-ui/react/dialog` primitives directly, not the shadcn `DialogContent` in `components/ui/dialog.tsx`, because that one is a padded popover card. (c) Arrows use `aria-disabled`, not `disabled`. (d) The step logic is in `lib/offeringPhotoStep.ts`, with `lib/offeringPhotoStep.test.ts`. Verified by `npx tsc --noEmit` exit 0, `npm run lint` exit 0 and `npm test` 418/418 pass. NOT verified: any browser run. The existing visual specs (`photo-aspect.spec.ts` and `public-offering.spec.ts`) were NOT run, and their offering-page baselines will differ now (new tiles, "View all", caption). Re-baselining belongs to B5 and needs a reviewed diff. Plan items stay 🔄 until the browser check and B5.
- **F12 — B5 and a phone regression (2026-12-22).** (a) The stage-2 gallery broke the committed phone rule (plan 2026-11-04 I2/I4): on ≤640px a single photo must be a cropped square with no backdrop, and of several only the first shows. The gallery showed three tiles and a contained banner with a backdrop. Fixed in `OfferingPhotoGallery.module.css` (`@media (max-width: 640px)`). The phone assertions in `visual-tests/photo-aspect.spec.ts` caught it; the F11 browser check had not covered multi-photo phones. "View all" stays on phones as the way to the rest. (b) The spec's helpers counted the new backdrop `<img>` as a photo; they now read only the foreground image, and the backdrop's `src` for its assertion. (c) `visual-tests/offering-viewer.spec.ts` (new, behavioural, no screenshots) covers the F11 scenarios and the broken-photo case. Verified: `photo-aspect` + `public-offering` + `offering-viewer` 29/29 pass, exit 0; `tsc` 0, lint 0, node 418/418. (d) The full booker Playwright suite fails 151 tests, all in `pilot.spec.ts` (pixel drift, e.g. 294 px on `card-light`). A clean export of committed HEAD (in scratchpad, `.env.local` symlinked) also fails 151 of 154 in pilot, so the failures predate this plan. They are stale baselines and were left for you to decide.
- **F11 — Browser check of the gallery (2026-12-22).** Scratch script, not in the repo: `scratchpad/gallery-check.mjs`, run against a dev server on :3200 (started and stopped by me). 23 of 23 pass: two photos (tile open, focus into the dialog, arrows stop at both ends with no wrap, Escape returns focus to the tile, Enter opens from a tile, a tap on the dark ground closes); five photos (three tiles, View all, step to 5 of 5, close button); one photo (banner, caption, no arrows or counter); a broken second photo ("Photo unavailable" tile, arrows still work); phone 390px (square banner, 44×44 close, no horizontal overflow); zero photos (placeholder). No console or page errors in the runs that checked them. Viewer backdrop is rgba(0,0,0,0.92) as designed; the page shows faintly behind it, which I judged acceptable, not a defect. Not yet done: visual baselines (B5), the committed viewer spec (B5), a screen reader, and the shared-link page (B4) in the browser.
- **F9 — Guide assertion in the vendor visual suite (2026-12-22).** `vendor/visual-tests/pilot.spec.ts:992-994` asserted the old wording "One photo per offering". That test failed on the new copy, as intended. Updated to assert "Up to 5 photos per offering" and the old wording's absence. No screenshot baseline changed (`guide-light`/`guide-dark` pass unchanged).

## DECISIONS
<!-- No item in this plan may execute while any OPEN: line remains (plan-authoring §7). -->
- **D1 — Vendor photo limit → 5** (resolved 2026-12-22, user). Storage and kiosk impact to verify in B1 and Verification.
- **D2 — Phone swipe in the viewer → arrows only** (resolved 2026-12-22, user). Swipe is deferred.
- **D3 — Thumbnail strip in the viewer → none** (resolved 2026-12-22, user).
- **D4 — Lone-photo affordance → "View photo" caption on the single banner** (resolved 2026-12-22, user).
- **D5 — Shared-link page → include the gallery** (resolved 2026-12-22, user). B4 applies.
- **D6 — Previous and next disabled at the ends, no wrap.** → **approved** 2026-12-22 (in the preview the user approved).
- **D7 — Dark background tap closes the viewer.** → **approved** 2026-12-22 (in the preview).
- **D8 — "View all N photos" button rather than a "+N" badge on the third tile.** → **approved** 2026-12-22 (in the preview; a badge would cover a photo).
- **D9 — Primary picture.** → **no change** (2026-12-22, per the request: primary-picture changes stay out of scope). The first photo by `sort_order` remains the cover.
- **D10 — Zero-photo placeholder.** → **unchanged** (2026-12-22). It is the existing block.

---

- **D11 — "View all" at two or more photos** → **(a)** shown at two or more (resolved 2026-12-22, user: take recommendation). Two or three photos: the row shows all and "View all" also opens the viewer.
- **D12 — Step and clamp logic location** → **(a)** pure `booker/lib/offeringPhotoStep.ts` with a node test (resolved 2026-12-22, user: take recommendation).
- **D13 — Loading and broken-image states** → **(a)** fade in on decode, no spinner; a labelled "Photo unavailable" tile on failure, arrows still work (resolved 2026-12-22, user: take recommendation).
- **D14 — Alt text** → **(a)** the photo title when present, else "<offering name>, photo n of N" (resolved 2026-12-22, user: take recommendation).
- **D15 — Scroll lock and initial focus** → **(a)** keep the viewer modal (base-ui locks scroll); focus the dialog container on open (resolved 2026-12-22, user: take recommendation). Verified: `useDialogRoot.js:92` takes the scroll lock when `modal` is true.
- **D16 — "View photo" caption** → **(a)** a small pill below the banner, outside the image (resolved 2026-12-22, user: take recommendation).
- **D17 — Version bump on release** → **not in this plan.** The user manages versioning (resolved 2026-12-22, user). The Release section does not include a bump step.

## DEFERRED / COSMETIC
- **Phone swipe** — deferred (D2). Acceptable: the arrows are reachable and tested.
- **Thumbnail strip** — deferred (D3). Acceptable: five photos step quickly with the arrows.
- **Mobile galleries** (`ezzy-booker-mobile`, `ezzy-vendor-mobile`) — not in this plan (F7). A separate plan would be needed.
- **The zero-photo placeholder's colour** — it uses the neutral tile in dark mode (preview F4). Matches today; changing it is cosmetic.

---

## Execution order
1. **Stage 1 — vendor (independent, safe to ship alone):** B1 and B2. Safe before the booker change: the booker's three-tile row already shows the first three photos.
2. **Stage 2 — booker:** B3, then B4, then I1 and I2.
3. **Stage 3 — tests and docs:** B5 (baselines reviewed), I3, I4, I5.
4. **Staging release** (Release section below).
5. **Production release — always last.**

Each stage ends with a report and a new session. Stage 2 has a cross-app coupling with stage 1 only in the sense that both are in this plan; they can ship independently.

---

## Release (§12)

No migration, no Edge Function, no secret or environment variable. The release is two web apps (booker and vendor), each in its own repository, so each commit is made in that app's folder. Version numbers are managed by the user (D17), so this plan adds no version step.

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | Deploy `vendor` to staging | ⛔ staging vendor editor allows 5 photos; guide shows the new value |
| S2 | 👤 | Deploy `booker` to staging | ⛔ Offering page shows the row, "View all" opens the viewer |
| S3 | 👤 + 🤖 | Manual check on staging: a test vendor uploads 5 photos, reorders, and checks the cover; booker views 1, 2, 3, 5 photos on desktop and phone; keyboard only; shared-link page | ⛔ all green |

⛔ **Staging fully green before anything touches production.**

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: no migrations from this plan on either project; app versions match the tested staging deployments | ⛔ prod = staging minus this plan (nothing to push) |
| P2 | 👤 | Vercel **Promote** the tested staging deployments of `vendor` and `booker` | — |
| P3 | 👤 + 🤖 | Production smoke on one existing multi-photo offering | ⛔ all green |

---

## Verification
- **Machine:** `vendor` type-check, lint and tests (`npm test` runs `lib/**/*.test.ts`); `booker` type-check, lint, the node test for `offeringPhotoStep` (D12), and the visual specs (B5). Expected: the three-tile row and the banner still match, apart from reviewed baseline diffs.
- **Needs a live environment:** the upload path with a real Supabase bucket (5 photos at the 5 MB limit); real photo crops; the cover order after a reorder; the kiosk cover on a vendor with several photos (`ezzy-vendor-mobile` reads photos for the cover only, F7); the shared-link page for anonymous visitors; keyboard and phone behaviour on a device; real screen-reader output (not checked by any tool here).

## Docs
**Docs:** `architecture/portals.md` (booker offering photos and viewer, shared-link page spec note, vendor photo limit of five). `conventions.md` and `schema.md` checked: no change needed. Plan still open: I5 and the release are pending.
