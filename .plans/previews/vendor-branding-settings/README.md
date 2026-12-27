# vendor-branding-settings — visual preview

**Date:** 2026-12-27 · **Plan:** [`2026-12-27-vendor-branding.md`](../../2026-12-27-vendor-branding.md) · **Status:** approved 2026-12-27, **not an implementation.**

> ⚠️ **Read this first.** Choosing a file, the checks on it, cropping, zooming, dragging, the page
> preview, Remove and Cancel really work. **Uploading and saving are simulated.** A file you choose
> is read in your browser only. "Use a sample" is a preview-only link.

## What it shows

| Screen | What to look at |
|---|---|
| `overview` | The new Branding row under Business & payouts |
| `empty` | Nothing uploaded yet. Start here to try the whole flow |
| `saved` | Both images saved, with desktop and mobile page previews |
| `crop-banner`, `crop-logo` | Drag, pinch, wheel, slider, + and −, arrow keys |
| `unsaved` | A new banner beside a saved logo, and the save bar |
| `uploading` | Progress, frozen at 60% |
| `errors` | A file that is too small, and a failed save that keeps the crop |

## Design fit

- Tokens: vendor's own, through `_shared/vendor.css`. Layout follows `SettingsPage.module.css`.
- The crop dialog uses the existing vendor modal: a card on desktop, full screen on a phone.
- **Additional packages:** none here. The real build proposes `react-easy-crop` and `sharp`.

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The
`shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.
When served on localhost for review, these same files load over http, so that claim covers the
`file://` copy only.

## Findings

- **F1 (real build):** a logo with a white background disappears on the white card without an outline.
- **F2 (real build):** the save error has to sit beside the Save button. At the page end it was off screen.

## Regenerating and serving

```bash
source ~/.nvm/nvm.sh && nvm use stable
node .plans/previews/_shared/shoot.mjs vendor-branding-settings          # nine checks
node .plans/previews/_shared/shoot.mjs vendor-branding-settings --shoot  # + contact sheets
python3 -m http.server 4173 --bind 127.0.0.1 --directory /home/joshua/RS/.plans/previews
# http://localhost:4173/vendor-branding-settings/index.html
```

Still needs the real build: focus movement, live announcements, real fonts, real phones.
