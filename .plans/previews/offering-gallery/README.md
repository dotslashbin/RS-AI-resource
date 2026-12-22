# offering-gallery — visual preview

**Date:** 2026-12-22 · **Area:** booker, Offering page (`components/explore/OfferingPage/`) · **Status:** for review. **This is not an implementation.** No app code, no schema, no vendor change is part of this preview.

Open [index.html](index.html) directly in a browser (no server needed). The **PREVIEW** bar picks a screen and a theme. Query parameters select a state, e.g. `index.html?screen=open-portrait&theme=dark`.

> ⚠️ **Read this first: the photos are placeholders.** Every picture in `./photos/` is a drawn SVG labelled `PLACEHOLDER n of 5` with its shape and size. Each one has a different shape on purpose (landscape, portrait, square, wide), so you can see how the viewer frames a portrait photo. Real photos crop differently. The offering name, vendor and copy are invented.
>
> ⚠️ **Scope:** the only thing this preview changes is the photo row and the new viewer on the Offering page. Explore cards, the Home shelves, the booking wizard's cover thumbnail and the vendor's own editor are unchanged.

## What it shows

| Screen | What to look at |
|---|---|
| Five photos · the page (default) | Today's three-tile row, plus a **View all 5 photos** button. Nothing is laid over a photo, so no picture is hidden by a control. |
| Viewer · photo 1 of 5 | Full-screen (phone) or a centred dark panel (desktop). Close top-right. The **previous** button is disabled on the first photo. |
| Viewer · photo 2 of 5 (portrait) | A portrait photo is shown **whole** (`contain`), never cropped to fill the frame. |
| Viewer · photo 5 of 5 | The **next** button is disabled on the last photo. There is no wrap-around. |
| One photo · the page | The banner of today, now a button. Tapping it opens the viewer. |
| Viewer · one photo | No arrows and no counter, because there is nothing to step through. Close only. |
| No photos · the page | The existing "No photos yet" placeholder. No gallery control at all. |

Interaction (desktop and phone, light and dark, checked by script, see Regenerating):
- Tap a tile or **View all** → the viewer opens on that photo and takes focus.
- **← / →** keys, or the on-screen buttons, step between photos. Keys work without a Tab.
- **Esc**, the **×** button, or a tap on the dark background closes the viewer. Focus returns to the tile that opened it.

## Design fit

- **Tokens:** booker's own (`--db-*`, `--div-none-*`), through the generated `tokens.css`. The viewer uses fixed near-black colours in both themes, because a photo is judged against a neutral dark ground.
- **Tiles** keep today's metrics: 1:1 squares, 16px radius, 8px gap, three per row. A single photo keeps today's 21:9 banner with its blurred copy behind.
- **The viewer is a modal dialog.** In the build it uses the dialog primitive booker already has: `booker/components/ui/dialog.tsx`, which wraps `@base-ui/react/dialog` (`@base-ui/react` is in `booker/package.json`). That primitive is expected to supply the focus trap, scroll lock and focus return. The preview only approximates those, and the build's behaviour is not verified here.
- **Targets:** every control is ≥44×44 (close 44, arrows 48, "View all" 44 tall, "Back" 44 tall).
- **Additional packages required: none.**

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The `shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.

- **Not verified here:** real photo sizes and crops; real fonts; device safe areas; VoiceOver and TalkBack announcements; a real focus trap (the preview does not trap Tab); touch swipe (not built, see decisions).
- **Interaction** was checked with a scratch Playwright script (the same browser the runner uses), not by the runner. See Findings F3.

## Decisions for you to make

1. **Swipe on phones.** The design relies on the on-screen arrows. Horizontal swipe is the usual phone gesture, and it is cheap to add, but it needs a touch handler and a rule for vertical scroll. Include it, or arrows only?
2. **Thumbnail strip** in the viewer. Left out to keep it simple. Useful for offerings with many photos; adds a row of tiles to the phone layout.
3. **One-photo affordance.** A lone banner looks like a plain picture, so bookers may not know it opens. Add a small "View photo" label, or leave it as a tap target only?
4. **Ends: disabled arrows (shown) or wrap-around.** Disabled is shown because it tells the booker where they are.
5. **Dark background tap closes the viewer.** Shown. It is standard, but a booker who taps near the photo edge could close by accident; the photo itself does not close it.
6. **Count of photos on the page.** Shows three tiles and a **View all** button. The alternative is a "+2" badge laid over the third tile; that hides part of a photo, so it is not shown.

## Findings

- **F1 — Focus and Escape (fixed in this preview).** The first draft listened for keys on the viewer element. At the last photo the Next button became disabled while it had focus, focus dropped to `<body>`, and **Escape stopped working**: the viewer stayed open. The preview now reads keys from the document while the viewer is open, and removes that listener on close. The build must do the same, or rely on the dialog primitive handling Escape. Confirm it does.
- **F2 — The top bar covered the viewer (fixed in this preview).** The sticky top bar (`z-index: 20`) was drawn over a `z-index: 10` viewer, hiding the close button on both widths. The preview viewer is now `z-index: 50`. The build should portal the dialog, so it sits above all app chrome.
- **F3 — The runner does not load `checks.mjs`.** `design-preview/SKILL.md` §6 describes `checks.mjs` as an optional per-preview hook, but `_shared/shoot.mjs` never imports it. The interaction flow was therefore checked with a one-off script in the scratchpad, not in the repo. Whether the runner should load it is a harness change, and I have not made it.
- **F4 — Zero-photo placeholder is neutral here, not division-tinted.** The shipped "No photos yet" block (`OfferingPage.tsx:70`) carries `data-division`, so it is tinted by division. This preview draws it with the neutral `--div-none-tile`, which is light in both themes. The preview is not a faithful copy of that block's colour. Nothing about the zero-photo state is changed by this design.
- **F5 — Vendor cap is one photo.** Not a design finding, but it decides whether this gallery is ever reached: `MAX_PHOTOS = 1` in `vendor/services/offeringAttachments.service.ts:31`. See the note below.

### Note for the implementation plan (not a design decision)

- **Primary picture today:** there is **no explicit primary or cover field**. The cover is simply the first photo by `sort_order`: `booker/services/offeringPhotos.service.ts` (header comment and `getCoverPhotos`), `vendor/lib/types.ts:365` ("first is the cover") and the vendor editor's `movePhoto` ("reordering photos is how the vendor picks the cover", `useOfferingAttachmentsEditor.ts:261`). Changing that is a decision for you, and this preview does not change it.
- **Why vendors can't upload several:** the add tile is hidden once `photos.length >= MAX_PHOTOS` (`OfferingAttachmentsEditor.tsx:83`; the hook guards the same at `useOfferingAttachmentsEditor.ts:189-190`). `MAX_PHOTOS` is documented as a temporary launch limit, lowered from 3 on 2026-09-15 (plan `2026-09-14-vendor-offering-photo-limit-and-kiosk-offering-cards.md`, I1). Offerings already holding more photos keep them.
- **Booker shows up to three** on the page today: `OfferingPage.tsx:54` (`photos.slice(0, 3)`).

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs offering-gallery           # the nine checks
node .plans/previews/_shared/shoot.mjs offering-gallery --shoot   # + contact sheets
```

The nine checks passed on 2026-12-22 (28 cells: 7 screens × 2 viewports × 2 themes, 0 failures).

The interaction flow (open, keys, buttons, clamping at both ends, Escape, focus return, View all, close button, backdrop click, the zero and one cases) was run as a scratch script against this preview in both themes and both widths, and passed. It is not in the repo, because the runner does not load preview checks (F3).

Still needs a real build: focus movement under the base-ui dialog, screen-reader announcements of the counter, real photo crops, and the touch behaviour on a device.
