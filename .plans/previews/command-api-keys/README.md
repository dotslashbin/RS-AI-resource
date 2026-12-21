# command-api-keys — visual preview

**Date:** 2026-12-17 · **Plan:** [`2026-12-11-public-api-app.md`](../../2026-12-11-public-api-app.md) (B5) · **Status:** approved by the user 2026-12-17; to be built in the plan's stage 2 — **not an implementation.**

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a
screen and a theme; query parameters select a state, e.g. `index.html?screen=created&theme=dark`.
Narrow the window below 640px for the phone layout.

> ⚠️ **Read this first.** This tab replaces the manual key steps first planned in B4. The plan
> now includes it as B5, with the user's decisions of 2026-12-17: root only, no expiry, no "last
> used", revocation within 60 seconds (D18–D21).

## What it shows

| Screen | What to look at |
|---|---|
| `list` | Command → Settings → a fifth tab, **API Keys**. Each key shows its name, its first 8 characters, "Read only", who made it and when, and Active or Revoked. Only active keys have **Revoke**. Revoked keys stay listed and struck through as a record |
| `empty` | First use: why a key is needed and one clear action |
| `create` | Naming the key. The read-only scope is stated, not chosen: there is nothing else to pick yet |
| `created` | The key appears **once**, with Copy, a warning that it can't be shown again, and the two rules for sending and using it. The only way out is "I've copied it" |
| `revoke` | Confirmation naming the key, what stops working, how fast, and that it can't be undone |

## Design fit

- Tokens are command's own, copied from `command/app/globals.css` via `_shared/command.css`.
- The tab strip copies `command/components/settings/SettingsPage/SettingsPage.module.css`. The intro and card follow `SecuritySettingsPage.module.css`, as the other Settings tabs do.
- The modals copy `components/ui/ModalOverlay` and `components/ui/DeleteConfirmModal`. The revoke confirmation is the existing delete modal with new words.
- Every tappable control is ≥44px (ux-design §5), asserted by the runner.
- Both themes render from the same markup.
- **Additional packages required: none.** Copy uses the browser's clipboard; the key is generated on Command's server with Node's built-in `crypto`.

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The
`shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.

- The buttons only move between screens. Nothing is created, copied or revoked.
- The key on `created` is invented for the mock. It is not a real key.
- Fonts are a fallback — the real app self-hosts its family through `next/font`, a build
  artefact that cannot load offline. Letter shapes and spacing differ slightly.
- Screen-reader structure is sketched in the markup, but focus movement, focus trapping in the
  modals and the "Copied" announcement are **not** simulated; those get checked in the real build.
- Fixture values are invented and internally consistent. They are not seeded data.

## Findings

- **F1 — Command's real Settings tabs are 37px tall, under the 44px minimum (real app, pre-existing).** The runner flagged the copied tab strip at every size. This preview raises it to 44px. The real build should do the same for all five tabs, since adding a tab is the moment to fix it.
- **F2 — On a phone, the new tab is off-screen.** At 390px, "Password" and "API Keys" sit past the right edge of the scrolling tab strip with no hint they exist. Real build: scroll the active tab into view, or wrap the strip onto two lines.
- **F3 — The page title says "Notification Settings" on every Settings tab (real app, pre-existing).** `command/lib/navigation.ts` sets `PAGE_TITLES.settings` to that. This preview shows "Settings". Not fixed by this plan unless the user wants it.
- **F4 — The Copy button must not use a tick icon (preview-only, fixed).** A tick read as "already copied". The real button should change to "Copied" only after the clipboard write succeeds, and say so to screen readers.

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs command-api-keys          # nine checks, no screenshots
node .plans/previews/_shared/shoot.mjs command-api-keys --shoot  # + contact sheets
```

Last run 2026-12-17: 5 screens × 2 viewports × 2 themes = 20 cells, 9 checks, 0 failures.
Still needs a real build: focus movement and trapping, the clipboard, real fonts.
