# affiliate-payout-settings — visual preview

**Date:** 2026-12-06 · **Plan:** [`2026-11-30-affiliate-signup-and-guides.md`](../../2026-11-30-affiliate-signup-and-guides.md) item **I10** · **Status:** ⬜ **waiting for the user's approval** — design only, no app code written (the user is on another vendor branch).

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a screen and a theme, e.g.
`index.html?screen=payout-bank&theme=dark`. Narrow the window below 860px for the tab-bar layout. Buttons that move
between states work (`data-goto`): Add details → the form → Save → the saved view → Change → Cancel.

> ⚠️ **Read this first: this reverses an earlier decision about who enters payout details.** Discovery Q17, Q26
> and Q32 (2026-11-11/13) settled that **Ezzy staff enter an affiliate's payout details in Command**, after
> confirming identity by phone, and that affiliate self-entry is "a later version". Today the affiliate app only
> *shows* a masked destination and says "contact Ezzy support". These screens let the affiliate enter it
> themselves, as vendors do. That needs a server route and the payout encryption key in the affiliate app, which
> `affiliate/AGENTS.md` currently forbids. It also weakens the control that I6's decision (2026-12-06) relies on.
> See **F1** and plan I10. The look can be approved separately from those decisions.

## What it shows

| # | Screen | What to look at |
|---|---|---|
| 1 | Settings, grouped | Vendor's Settings overview pattern: titled groups of rows, each with an icon, a one-line hint and a pill button on the right. **Referral** → "Referral code · RINA2026 · you can change it once every 30 days" → **Manage code**. **Payouts** → "Payout details · Not set up. You need this before you can withdraw." (amber) → **Add details**. |
| 2 | Settings, payout on file | The Payouts row shows the masked destination (`GCash · •••• ••• 4567`) and **Manage details**. |
| 3 | Referral code | Today's Settings content (code card with Copy code / Copy link / Share link, Change your code, Your codes), moved **one level down** behind "Back to settings". Nothing in it changes. |
| 4 | Payout details · Bank account | Vendor's PayoutDetailsCard: "Choose where you'd like to receive your payouts", a two-way choice **Bank account / GCash** (a radiogroup), then Bank (searchable list), Account name, Account number, **Save payout details**. One addition: a blue note saying Ezzy checks the details before the first payout and reviews every withdrawal, and that the account name should match theirs. |
| 5 | Choosing the bank | The bank list open. Vendor's list is strict: only a bank from the list can be saved. |
| 6 | GCash | GCash account name and GCash mobile number (`09XXXXXXXXX`). |
| 7 | Errors | One message under each wrong field, vendor's wording style. |
| 8 | Saved | Green "Payout details saved. You can now withdraw." Then the masked destination (icon, kind, name, last digits), "The full number is never shown again… We email you whenever these details change", **Change payout details** and a red **Remove** icon button. |
| 9 | Changing | The form again, empty, with vendor's line "For your security, saved details are never shown again. Please re-enter them in full." and **Cancel** (keeps the old details). |
| 10 | Withdraw | "Where you're paid · Not set yet" now says "Add a bank account or GCash in Settings" with an **Add payout details** button (instead of "contact Ezzy support"); Withdraw stays disabled with "Add your payout details first." |

**Not drawn:** the Remove confirmation (vendor removes on one press; see F4); loading and load-error states (vendor's
skeleton and "Could not load your payout details. Reload the page to try again." are copied as they are); the
notification email; anything in Command.

## Design fit

- **Shell:** the approved affiliate-dashboard shell (copied from `affiliate-signup-guide`'s preview.css, verbatim up to
  its marker), plus the hamburger shipped in plan 3b I9. The sidebar keeps one **Settings** entry under Account: the
  grouping lives on the Settings page, as on vendor (vendor has no separate payout page in its sidebar).
- **Settings overview:** `vendor/components/settings/SettingsPage/SettingsPage.tsx` + `SettingsPage.module.css` (row,
  `.action` pill, detail view with "Back to settings", 48rem page / 32rem detail widths), values mapped to `--rs-*`.
- **Payout card:** `vendor/components/settings/PayoutDetailsCard/` (`PayoutDetailsCard.tsx`, `PayoutMethodFields.tsx`,
  `PayoutSavedView.tsx`): the same header, radiogroup, field labels, placeholders, masked saved view and buttons.
  **Maya is left out** at the user's request (bank or GCash); vendor offers three.
- **New dependencies implied:** none in the UI. The bank list is vendor's `Combobox` + `lib/payout/banks.ts`, copied
  (the apps share no code). The **data side** needs a server route, `PAYOUT_ENCRYPTION_KEY` in the affiliate app and a
  database function change: approval gates, see plan I10.

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The `shoot.mjs` run asserts zero
non-`file://` requests and fails if one is attempted.

The bank list is five sample banks, not vendor's full list. Fonts are the system fallback.

## Findings

- **F1 — Reverses Q17/Q26/Q32 and the affiliate app's key rule (real build must resolve).** Today only Command can
  write `affiliate_payout_methods`, through `set_affiliate_payout_method()` with an admin's session, encrypted with
  `PAYOUT_ENCRYPTION_KEY` held only by Command. Self-entry needs (like vendor's `app/api/payout-method/route.ts`) a
  server route in the affiliate app holding that key, plus a function that lets an active affiliate write **their own**
  row. Plan I10 lists the options.
- **F2 — It weakens I6's self-referral control (decision).** I6 (decided 2026-12-06, option A) relies on "payout details
  that only Command enters". With self-entry, the remaining control is Command's review of each withdrawal (Q21). The
  preview adds two small mitigations for approval: the "Ezzy checks before your first payout" note, and an email
  whenever the details change.
- **F3 — The Settings regroup moves today's Settings content one level down (preview shows it).** Vendors' "Change
  code" button and the guide's links to Settings would then open the Referral code view directly. Small, but it
  changes where people land.
- **F4 — Vendor removes payout details on one press, with no confirmation (real build: decide).** For an affiliate it
  would also block withdrawing until re-entered. Recommend a confirm step ("Remove your payout details? You won't be
  able to withdraw until you add them again.").

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs affiliate-payout-settings            # the nine checks
node .plans/previews/_shared/shoot.mjs affiliate-payout-settings --shoot    # + contact sheets
```

Last run 2026-12-06: **10 screens × 2 viewports × 2 themes = 40 cells, 9 checks, 0 failures, 4 contact sheets.** The
run cannot check focus movement into "Back to settings" / the detail heading, live announcements of the saved message,
the bank list's keyboard behaviour, or real fonts: those need the real build.
