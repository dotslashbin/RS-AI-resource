# booker-duration-choice — visual preview

**Date:** 2026-12-03 · **Plan:** [`<plan file>`](../../<plan file>) · **Status:** for review before execution approval — **not an implementation.**

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a
screen and a theme; query parameters select a state, e.g. `index.html?screen=default&theme=dark`.
Narrow the window below 640px for the phone layout.

## What it shows

| Screen | What to look at |
|---|---|
| Replace me | |

## Design fit

- Tokens are booker's own, copied from `booker/app/globals.css` via `_shared/booker.css`.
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

<!-- What building this preview revealed. Mark each as preview-only or something the real build
     must resolve. This section is why near-me's dark-mode contrast defect (F1) was caught at
     all — do not delete it as empty boilerplate; write "None" if there were none. -->

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs booker-duration-choice          # nine checks, no screenshots
node .plans/previews/_shared/shoot.mjs booker-duration-choice --shoot  # + contact sheets
```
