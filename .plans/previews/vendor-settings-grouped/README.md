# vendor-settings-grouped — visual preview

**Date:** 2026-12-03 · **Plan:** [Vendor Settings and Booker duration picker](../../2026-12-03-vendor-settings-grouped.md) · **Status:** approved design reference; implementation verified locally, staging deployment user-confirmed 2026-12-04; team verification and production pending. This artifact remains a static preview.

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a
screen and a theme; query parameters select a state, e.g. `index.html?screen=default&theme=dark`.
Narrow the window below 640px for the phone layout.

## What it shows

| Screen | What to look at |
|---|---|
| Grouped settings overview | Whether the sections make payout setup the obvious first job, while password and account closure recede into their own contexts. |
| Payout details focus | Whether the payout task feels self-contained with a clear method choice, fields, privacy reassurance, and one save action. |

## Design fit

- Tokens are vendor's own, copied from `vendor/app/globals.css` via `_shared/vendor.css`.
- The dashboard shell and active Settings navigation copy `_shared/vendor.js` and the existing vendor shell treatment.
- Rounded cards, blue gradient primary actions, subdued pills, and dark translucent surfaces copy the existing vendor patterns.
- The new grouping is an information-architecture proposal only; it does not imply new data or API behaviour.
- Every tappable control is ≥44px (ux-design §5), asserted by the runner.
- Both themes render from the same markup.
- **Additional packages required: none.** 

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The
`shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.

- Fonts are a fallback — the real app self-hosts its family through `next/font`, a build
  artefact that cannot load offline. Letter shapes and spacing differ slightly.
- Screen-reader structure is sketched in the markup, but focus movement and live announcements
  are **not** simulated — those get checked in the real build.
- Fixture values are invented and internally consistent. They are not seeded data.

## Findings

- **F1 — preview finding:** separating “Close account” into a danger area makes the destructive action visible without letting it compete with payout setup.
- **F2 — implementation follow-up:** the real build should preserve keyboard focus movement when opening payout details and announce save/error states; this static preview cannot verify either.
- **F3 — implementation follow-up:** the existing appearance control should remain an accessible switch/button rather than relying on a click-only visual control.
- **F4 — tooling note:** the shared `shoot.mjs` runner reported false `node --check` failures for all preview scripts even though the exact child-process checks pass directly; browser rendering was therefore verified with the vendor-installed Playwright package instead.

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs vendor-settings-grouped          # nine checks, no screenshots
node .plans/previews/_shared/shoot.mjs vendor-settings-grouped --shoot  # + contact sheets
```
