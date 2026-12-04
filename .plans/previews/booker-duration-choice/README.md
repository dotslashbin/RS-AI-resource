# booker-duration-choice — visual preview

**Date:** 2026-12-03 · **Plan:** [Vendor Settings and Booker duration picker](../../2026-12-03-vendor-settings-grouped.md) · **Status:** approved interaction reference; implementation verified locally, staging deployment user-confirmed 2026-12-04; team verification and production pending. This artifact remains a static preview.

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a
screen and a theme; query parameters select a state, e.g. `index.html?screen=default&theme=dark`.
Narrow the window below 640px for the phone layout.

## What it shows

| Screen | What to look at |
|---|---|
| Limited daily availability | Presets/custom entry stop at the first unavailable day. |
| Hourly window | Whole-unit validation and availability feedback. |
| Long-stay daily example | Historical interaction exploration only: above-30-day success is superseded by the final 30-calendar-day daily cap. |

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

The final decision on 2026-12-03 caps daily bookings at 30 calendar days, including custom
entries; multi-day blocks must fit wholly within that cap. Minute/hour/week/month retain
12 blocks. Earlier capacity conflicts or schedule boundaries shorten those maxima.
The long-stay fixture predates that decision and is not current policy. Follow the plan
and `architecture/booking-flow.md` for implementation behaviour and verification limits.

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs booker-duration-choice          # nine checks, no screenshots
node .plans/previews/_shared/shoot.mjs booker-duration-choice --shoot  # + contact sheets
```
