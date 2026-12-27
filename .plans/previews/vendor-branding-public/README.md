# vendor-branding-public — visual preview

**Date:** 2026-12-27 · **Plan:** [`2026-12-27-vendor-branding.md`](../../2026-12-27-vendor-branding.md) · **Status:** approved 2026-12-27, **not an implementation.**

## What it shows

| Screen | What to look at |
|---|---|
| `both` | 3:1 banner and 72px logo (recommended) |
| `both-4x1` | A slimmer 4:1 banner, to compare |
| `logo-only`, `banner-only` | Each image alone |
| `neither` | Today's page; also what appears if both images fail to load |
| `no-services` | Branding above an empty list |

Top of the first service card, measured 2026-12-27:

| Layout | Desktop 1280×800 | Phone 390×844 |
|---|---|---|
| Today | 214px | 233px |
| Logo only | 230px | 249px |
| 4:1 banner + logo | 473px | 355px |
| 3:1 banner + logo | 548px | 384px |

## Design fit

- Tokens: booker's own, through `_shared/booker.css`. Follows `PublicVendorPage.tsx`; only the banner
  and the logo tile are new.
- **Additional packages required: none.**

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The
`shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.
When served on localhost for review, these same files load over http, so that claim covers the
`file://` copy only.

Service cards use a placeholder where real offering photos appear.

## Findings

None.

## Regenerating and serving

```bash
source ~/.nvm/nvm.sh && nvm use stable
node .plans/previews/_shared/shoot.mjs vendor-branding-public          # nine checks
node .plans/previews/_shared/shoot.mjs vendor-branding-public --shoot  # + contact sheets
python3 -m http.server 4173 --bind 127.0.0.1 --directory /home/joshua/RS/.plans/previews
# http://localhost:4173/vendor-branding-public/index.html
```

Still needs the real build: focus movement, live announcements, real fonts, real phones.
