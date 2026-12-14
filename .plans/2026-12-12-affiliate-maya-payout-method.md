# Affiliate payout: add Maya as a method (draft, not approved)

**Date:** 2026-12-12
**App / scope:** `affiliate/` (form, handler, route) · `command/` (PESONet file rule, affiliate payout route, affiliate payout modal) · `backbone/` (one new migration for `affiliate_self_payout_method`)
**Status:** IN PROGRESS (2026-12-14) — release: staging ✅ affiliate and Command, vendor PESONet parked · production ⬜ (user to run P1–P4)
**TAOCP:** none applicable — form, validation and SQL function work; no algorithmic core

> One-line framing: decide whether affiliates may save a Maya wallet as their payout destination, and if so, make the three layers (form, route, database function) accept it without letting Command produce a PESONet file that PayMongo may reject.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = blocker · I# = important · D# = decision · F# = finding · S# / P# = staging / production release step. Numbers are plan-local; cross-plan refs are qualified by app (e.g. "command F14").
> **Personal data:** none in this file.

**Scope in one sentence:** let an affiliate save a Maya wallet (mobile number and name) as their payout destination, the same way vendors can, and make sure Command handles that destination correctly when it pays out.
**Not in scope:** payout rails or automatic transfers; Maya Bank (a digital bank, a different destination, see `affiliate/lib/payout/banks.ts:90`); changing vendor behaviour; commission settings.

---

## ▶ RESUME HERE (updated 2026-12-12, end of build stage)
- **Done so far:** D1 and D2 resolved by the user. Tests updated first, then code. Affiliate unit tests 268/268 pass; Command unit tests 348/348 pass; `tsc --noEmit` clean in both apps. The new migration `20261212000001_affiliate_payout_maya.sql` is written and **not applied** (the user runs migrations). The Command visual spec and the affiliate visual spec were edited but **not run**.
- **Live where:** local code only. Staging and production untouched.
- **Next (👤):** apply the migration locally (`db push` to local, or per your usual step), then run the visual specs if you want them checked. Then the staging stage (S1–S3) is yours to run. Nothing goes to production until staging is green.
- **Watch out for:** PayMongo has not confirmed the Maya account format; the first real Maya row in a PayMongo upload is the proof (see D2). Command's bank-list citation (command F14) is stale: the current list (2026-11-09) marks Maya Philippines PESONet Y.

---

## Why Maya is off today (the history, for reference)
- **2026-09-13 (command plan D3):** wallets refused in the PESONet file until PayMongo confirms the format. The switch is code: `command/lib/payout/pesonetBanks.ts:100` (`PESONET_WALLETS_ENABLED`) and the check in `command/lib/payout/pesonet.ts:75`.
- **2026-09-14 (commit `5e40e98`, "Implemented special case for Gcash"):** the user turned GCash on and kept Maya off. PayMongo's list of banks (2026-07-08) marks PayMaya's PESONet receiver as **N**, so Maya's route is unconfirmed (command F14, still open).
- **2026-12-06 (affiliate self-entry plan):** Maya left out of affiliate self-entry "at the user's request". Three layers refuse it: the database function (`backbone/supabase/migrations/20261206000001_affiliate_self_payout_method.sql:96`), the handler (`affiliate/lib/payout/payoutMethodHandler.ts:57,71,85`), and the form (`affiliate/components/settings/PayoutDetailsCard/PayoutDetailsCard.tsx:16`, bank and GCash only).
- **Table:** `affiliate_payout_methods` has allowed `maya` since its creation (`backbone/supabase/migrations/20261118000003_affiliate_payout_methods.sql:26`). The "refuse" lives in the function and the app, not the table.

---

## DECISIONS
- **D1 — Should affiliates be able to save Maya at all?** → **A, resolved 2026-12-12 (user): "lets go through with the plan".**
  - **A. Yes, now, paid by hand.** Matches vendors: Command already says "Pay this vendor by hand" for Maya (`pesonet.ts:76`). Lets affiliates who only have Maya be paid, by a person. Reverses the 2026-12-06 out-of-scope line.
  - **B. Not until PayMongo confirms Maya's PESONet route.** Keeps the current behaviour. Nothing changes until command F14 is resolved.
  - **Recommendation: A**, if the 2026-12-06 exclusion was about the file, not about Maya itself. Confirm which. If you're not sure, choose B; it is a one-line reversal later.
- **D2 — Should Command's PESONet file include Maya?** → **ON, resolved 2026-12-12 (user): "treat Maya like gcash… a phone number is the account".** Risk accepted by the user: PayMongo's current bank list marks Maya's receiver Y (command F14 is stale), but PayMongo does not state an e-wallet account format. The first real Maya row in a PayMongo upload is the proof; if PayMongo rejects it, set `maya` back to false (one line in `command/lib/payout/pesonetBanks.ts`). The flag is flipped in this build (`PESONET_WALLETS_ENABLED.maya = true`), with the tests updated to match. My earlier recommendation was to keep it off until the test upload.
- **D4 — Staging gate for production (2026-12-14, user):** production may go ahead with the vendor PESONet check (M5, S3 vendor half) parked, because payouts are sent by hand and the file is not used for Maya yet. Follow-up: `.plans/2026-08-16-payout-deferred-followups.md` D6.
- **D3 — Affiliate Maya fields.** → **resolved 2026-12-12 (default taken):** Copy and fields follow the vendor form (`vendor/components/settings/PayoutDetailsCard/PayoutMethodFields.tsx:32`, `WALLET_COPY`): account name and mobile number, with the "Formerly PayMaya" hint. Recommendation: reuse that copy, not invent new copy. Decided by default unless you object.

---

## BLOCKERS
### B1 — The database function refuses `maya`  ✅ DONE (staging 2026-12-14; local 2026-12-13): migration applied locally, DB check passed (F-M3); staging: the affiliate Maya save succeeded (S2). Production: ⬜ P2
**File:** `backbone/supabase/migrations/20261206000001_affiliate_self_payout_method.sql:95–96`
`p_method_type not in ('bank', 'gcash')` raises for Maya.
**Fix approach:** a **new** migration (`backbone/supabase/migrations/20261212000001_affiliate_payout_maya.sql`) that `create or replace`s the function (its latest body is in `20261207000001`, not `20261206000001`) with `('bank', 'gcash', 'maya')`. Do not edit the applied migration (core-rules invariant). It is a schema change, so it stops for approval (core-rules → Ask Before) and needs the blast-radius note in §8 before it is written.
**Blast radius:** no row changes; the function's allowed set grows. Reversible by a further migration that restores the old list (no rows would be stored as Maya until the app allows it).

### B2 — The affiliate handler refuses `maya`  ✅ DONE (2026-12-12): `MAYA_REFUSED` removed; `handleSave` accepts `maya`. Verified: affiliate unit tests 268/268 (new test: Maya saves as `Maya Wallet`, masked `09•••••••67`).
**File:** `affiliate/lib/payout/payoutMethodHandler.ts:57,71,85` (`MAYA_REFUSED`)
**Fix approach:** remove the refusal for Maya; use the wallet path the GCash branch uses, with the Maya copy. The route `affiliate/app/api/payout-method/route.ts` calls this handler and needs no change of its own.
**Coupling:** must ship with B1 in the same batch. Shipping the handler without the function fails at the database; shipping the function alone changes nothing visible.

### B3 — The affiliate form offers only Bank and GCash  ✅ DONE (2026-12-12): Maya option added; wallet fields and mobile copy per method; hook no longer hides Maya. Verified: affiliate `tsc --noEmit` exit 0. Not yet checked in a browser.
**File:** `affiliate/components/settings/PayoutDetailsCard/PayoutDetailsCard.tsx:16`; `affiliate/components/settings/PayoutDetailsCard/PayoutMethodFields.tsx:21` (type `"bank" | "gcash"`); `affiliate/lib/types.ts:152`; `affiliate/services/payoutMethod.service.ts:22`; `affiliate/components/settings/PayoutDetailsCard/usePayoutDetailsCard.ts:20`
**Fix approach:** widen the method type to include `maya`, add the Maya option, reuse the wallet field component for GCash and Maya. `PayoutSavedView.tsx:9` already has a Maya label. Strings that say "bank or GCash" (`affiliate/lib/affiliateDisplay.ts:126`) change to match.
**Depends on:** D1 = A.

### B4 — Command must read the Maya destination without failing  ✅ DONE (2026-12-13 code read and local M3; 2026-12-14 staging): Sofia's Maya row shows in Command's Affiliates record
**Correction 2026-12-13:** affiliate withdrawals are NOT in the PESONet file. The file is built only for vendor statements (`command/app/api/vendor-payout/route.ts`, `payout-template/route.ts`, `usePayoutsPage.ts`). So a Maya *affiliate* is not put in the file, and the earlier "goes in the file" wording and S3's check for affiliates were wrong. The D2 flag change affects **vendors** only.
**File:** `command/app/api/affiliate-payout/route.ts:90` (accepts `maya` already) and `:223` (label); `command/components/affiliates/PayoutDetailsModal/PayoutDetailsModal.tsx:20,31,84` (labels already cover Maya).
**Check (code read):** `command/app/api/affiliate-payout/route.ts:90` accepts `maya`; `:223` labels it; `PayoutDetailsModal.tsx:20,31,84` labels and explains it. No code change needed. Still to verify on a live environment (staging): the modal shows a Maya affiliate's row.

---

## IMPORTANT
### I1 — Tests  ✅ DONE (2026-12-13): unit tests (affiliate 268/268, Command 348/348); visual: affiliate payout-settings 16/16 incl. the new Maya test; Command payouts 28/28 incl. the Maya Mark Paid test (after fix F-M4); full Command payouts spec re-run 2026-12-14: 28 passed, exit 0
- `affiliate/lib/payout/schema.test.ts` (or the nearest existing): Maya parses, masks and saves like GCash.
- Handler test: Maya is accepted; Maya Bank (`MAYABANK`) is still not a Maya wallet.
- Database: a SQL check (local only, read-only where possible) that the function accepts `maya` and still refuses unknown values.
- Visual: one payout-settings spec for Maya (the existing GCash spec is the model, `affiliate/visual-tests/payout-settings.spec.ts:84`).

### I2 — Copy  ✅ DONE (2026-12-12): "bank account or GCash" → "bank account, GCash or Maya" in `affiliateDisplay.ts`, `affiliateErrors.ts`, `DestinationCard.tsx`, and the affiliate visual spec's expected text. Not yet seen in the browser.
Strings that say "bank or GCash" move to "bank, GCash or Maya" in the form hint, the Withdraw card and the Overview notice (`affiliate/lib/affiliateDisplay.ts:126`). Check each one; do not change unrelated copy.

### I3 — Documentation  ✅ DONE (2026-12-14)
Done 2026-12-14: `architecture/portals.md` (Settings line: bank, GCash or Maya; was "no Maya") and `architecture/auth-and-roles.md` (affiliate payout self-entry: Maya added, `20261212000001`, not in the PESONet file). Checked by reading the edited lines; no other docs needed for this plan.

---

## Execution order
1. ✅ Tests first (I1), updated before the code (2026-12-12).
2. ✅ B2, B3, I2 and the Command flag. 🔄 B1: migration written; apply it locally (user).
3. ⬜ B4 check and the visual specs, on a running environment. Then the documentation (I3).
4. ⬜ Staging stage (below), including S3a. Production only after staging is green and S3a is accepted.

## Release (§12)
### Staging (production untouched)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | `migration list --linked` → `db push` (the new migration only) | ⛔ only this plan's migration pending. ⬜ `migration list` not re-run; the staging Maya save succeeding (2026-12-14, S2 row) shows the function accepts `maya` |
| S2 | 👤 | Deploy the affiliate app | ⛔ Maya saves and shows on Settings. ✅ 2026-12-14: deployed by user (tag `v0.4.2` contains `d4353d3`); sim check on staging: Sofia (seeded, affiliate `SOFIASTG01`) saved Maya, Settings shows "Maya Wallet 09•••••••67", "Payout details saved"; Command's record for her shows the same card, entered by her own session
| S2b | 👤 | Deploy the Command app (`command/`, commit `3c3b503`). Needed for the vendor PESONet change; no database step for it | ⛔ Command's PESONet download includes a test Maya vendor (S3); the affiliate Maya row shows in Command (M3). ✅ 2026-12-14: deployed by user (tag `v0.36.2` contains `3c3b503`); footer shows v0.36.2; root login works; the affiliate Maya row shows (see S2). PESONet download not yet checked (S3)
| S3 | 👤 + 🤖 | Staging checks: a test affiliate saves Maya; Command's affiliate payout modal shows it. A test **vendor** with Maya appears in the PESONet file with `MAYA PHILIPPINES, INC.` and the mobile number as the account (D2, vendors only) | ⛔ affiliate half ✅ 2026-12-14 (see S2). Vendor half ⏸ PARKED 2026-12-14 with M5 (follow-up D6) | 
| S3a | 👤 | PayMongo test upload with one Maya **vendor** row (and one GCash row) on staging. Accepted = PayMongo takes the file | ⏸ PARKED (2026-12-14, user: "not for now"). Unblock: the first file-based Maya vendor payout, which must not happen before PayMongo accepts a Maya row (command F14). Follow-up: D6 |

⛔ **Staging fully green before anything touches production.**

**Staging test data left (2026-12-14, sim run):** Sofia Bautista (seeded `sofia@bookdeck.com`) given an affiliate record with code `SOFIASTG01` (made by root in Command) and the Affiliate portal; her payout is Maya 09•••••••67 (entered by her own session). On S6 Test Affiliate Two (`s6-test-2@example.com`, code `S6TESTTWO`), Maya payout recorded by root with the confirmation "Phone call to the number on file" and the note "STAGING TEST DATA, no call was made". That confirmation is not a real call: the user owns cleanup. Nothing was emailed.

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: `migration list --project-ref <prod>` | ⛔ production = staging minus this plan |
| P2 | 👤 | `db push --project-ref <prod>` | ⛔ same check as S1 |
| P3 | 👤 | Vercel Promote the tested affiliate deployment | — |
| P4 | 👤 + 🤖 | Production check with one real affiliate (their own consent) | ⛔ green |

## Findings (2026-12-13)
- **F-M4 — Mark Paid hook hardcoded the Maya block (fixed 2026-12-13).** `command/components/payouts/MarkPaidModal/useMarkPaidModal.ts` treated every Maya vendor as blocked, so the warning and the download block stayed on after the flag changed. The hook now reads `PESONET_WALLETS_ENABLED`, the same rule as the server. Verified: Command tsc clean, unit 348/348, visual Maya test passes. Note: the `walletNote` text still says "Maya" only; if GCash is ever switched off, that text needs making generic.
- **F-M1 — vendor impact (production):** `PESONET_WALLETS_ENABLED.maya = true` changes live vendor payouts. Maya vendors, refused from the file until now, will be included in the next PESONet file. That is the real-money effect of D2. S3a must be accepted before any production Maya vendor is included, or the flag goes back to false.
- **F-M2 — affiliates are not in the PESONet file** (see B4). The plan's D2 rationale does not apply to affiliates.
- **F-M3 — database check (local, 2026-12-13):** run in a transaction and rolled back. Maya save for a local test affiliate: stored as `maya`, display "Maya Wallet", log row `to_type=maya`, `changed_by` = the affiliate. `paymaya` refused with hint `affiliate_payout_method_unsupported`. After rollback: 0 payout rows and 0 log rows for that affiliate. Machine-verified, local only.

## Manual local checks — Maya (2026-12-13)  ✅ 5/5 local (M5 staging) (run by agent, visible Chromium, signed in as seeded accounts)
| # | Item | Steps | Expected | Result |
|---|---|---|---|---|
| M1 | B3 | Affiliate app, Sofia: Settings → Add details → Maya → name + 09 number → Save | Saved view: Maya, "Maya Wallet", masked 09•••••••67 | ✅ 2026-12-13 — screenshot `a3b_maya_saved.png`; server `PUT /api/payout-method 200`; DB: `affiliate_payout_methods` method `maya`, display `{"label":"Maya Wallet","masked":"09•••••••67"}`, status active |
| M2 | B3 / I1 | Same save | Audit log row written by the affiliate | ✅ 2026-12-13 — `affiliate_payout_method_log`: to_type `maya`, changed_by = the affiliate, identity_confirmation "the affiliate's own signed-in session (affiliate app)" |
| M3 | B4 | Command, root: Affiliates → Sofia → "Where they are paid" | Maya Wallet with masked number, "Entered by … affiliate app" | ✅ 2026-12-13 — screenshot `c2_sofia_payout_card.png` |
| M4 | B4 | Command: "Show full details" | Full details decrypt for a Maya row, and the reveal is logged | ✅ 2026-12-13 (your OK) — screenshot `m4_full_details.png`: account name and mobile shown; `affiliate_payout_view_log`: 1 row for the affiliate, viewed by root |
| M5 | D2 | Vendor Maya row in a PESONet file | Included with `MAYA PHILIPPINES, INC.` | ⏸ PARKED (2026-12-14): payouts are sent by hand, so the file is not used for Maya yet. Unblock: the first file-based payout to a Maya vendor. Follow-up: `.plans/2026-08-16-payout-deferred-followups.md` D6 |

**Test data left (local):** Sofia (`00000000-0000-0000-0000-000000000011`, code SOFIATRIAL1) has one `affiliate_payout_methods` row (maya), one `affiliate_payout_method_log` row, and one `affiliate_payout_view_log` row (from M4), all from this run. To restore the earlier state (no payout row, no log rows), those two rows would need deleting. Not done, pending your OK.

**Harness note (not an app failure):** my first save step waited for a POST; the route is PUT, so that wait timed out after the save had succeeded. Fixed in the step, not in the app.

**Stopped:** Command dev server (port 3000, pid 15406), affiliate dev server (3003, pid 15839), browser (9222, pid 16077); ports confirmed free.

## Verification
- Machine-verifiable: type check and unit tests for the affiliate app and Command; the migration applied on local.
- Needs a live environment: the database function on staging; the affiliate form on staging; the Command modal with a real Maya affiliate.

## Docs
**Docs:** none yet — to be filled at close (`architecture/portals.md`, `architecture/auth-and-roles.md`).
