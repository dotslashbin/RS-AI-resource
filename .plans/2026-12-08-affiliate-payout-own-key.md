# Affiliate payout details get their own encryption key

**Date:** 2026-12-08
**App / scope:** `affiliate/` and `command/` (cross-app, approved as part of this plan). `vendor/`, `backbone/` untouched.
**Status:** COMPLETE (2026-12-10) — stages 1–6 done: local L1–L8 8/8; docs; staging S1–S4 3/3; production P1–P3 ✅ and P4.1 ✅. P4.2 ⏸ by your decision (covered by staging L4). Findings F1–F13 left open for you. — release: staging ✅ · production ✅ (P4.2 parked, see P4)
**TAOCP:** none applicable — env-var plumbing, crypto via `node:crypto`, and tests; no algorithmic core.

> Revises `.plans/2026-12-06-affiliate-payout-self-entry.md` D17 (a). Production's `PAYOUT_ENCRYPTION_KEY` could
> not be recovered (the user, 2026-12-08), so the affiliate app can't share it. Affiliate payout details get their
> own key, `AFFILIATE_PAYOUT_ENCRYPTION_KEY`, held by the affiliate app and Command only. That is D19 (b) of that plan.
> Optimise for: the smallest change that keeps every existing row readable, and keeps the vendor key out of the affiliate app.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = build item, D# = decision, F# = finding, L# = manual local check (`/sim-manual-test`),
> S# / P# = staging / production release step. Numbers are plan-local; "self-entry D17" means the predecessor plan.

---

## ▶ RESUME HERE (updated 2026-12-10, plan COMPLETE)
- **Done:** every stage. Production: migrations 2026-12-09, affiliate 2026-12-09, Command `b5ad78a` 2026-12-10, P4.1 ✅.
- **Parked:** P4.2 (your decision 2026-12-10). The first real affiliate payout reveal in production Command is the
  live proof. If it says "could not be decrypted", re-paste Command's `AFFILIATE_PAYOUT_ENCRYPTION_KEY` from the
  password manager and redeploy.
- **Left for you:** findings F1–F13 (F8 is the only code fix), ISS-07, self-entry F12's 8 staging re-entries.
- **Watch out for:**
  - ⚠️ Never remove or change `PAYOUT_ENCRYPTION_KEY` in **Command or vendor**, anywhere. Only the affiliate app drops it.
  - On local and staging the new variable takes the value the affiliate app already has (D2), so both keys are equal
    there. A route reading the wrong variable would still work locally and on staging; only the unit tests in B2
    (which use two different keys) catch it before production (F1).

---

## Investigation (2026-12-08, read-only)

- Command decrypts affiliate details in one route only: `command/app/api/affiliate-payout/route.ts` — encrypt `:106`
  (Command staff entering details for an affiliate), decrypt `:170` (reveal) [code]. Every other Command read of
  `affiliate_payout_methods` takes masked columns only (`services/affiliates.service.ts:474`,
  `services/affiliateWithdrawals.service.ts:312`) [code].
- Vendor rows are decrypted by `command/app/api/vendor-payout/route.ts:102` and `command/app/api/payout-template/route.ts:151`
  (the PESONet workbook) [code]. They keep `PAYOUT_ENCRYPTION_KEY`, unchanged.
- The affiliate app only encrypts: `affiliate/app/api/payout-method/route.ts:4, :59` [code]. Its key is read in one
  function, `affiliate/lib/payout/crypto.server.ts:77, :104-115` (`ENV_VAR` constant) [code], and
  `affiliate/lib/payoutKeyScope.test.ts` pins which files may read it [code].
- Command's key is read in `command/lib/payout/crypto.server.ts:71, :98-110`; its test sets
  `process.env.PAYOUT_ENCRYPTION_KEY` (`command/lib/payout/crypto.server.test.ts:32, :122-127, :208-223`) [code].
- Blob format stays `v2.` with the affiliate's user id as AAD; `affiliate_payout_methods.details_enc` CHECK `^v2\.` is
  unaffected, so **no migration** [run, local catalog].
- Local `.env.local` files are gitignored in both apps [run]. Neither app has an env example, CI workflow or Playwright
  config that names the key [run: file inventory, 2026-12-08].
- **Gap check (2026-12-08, `/reverse-engineering`, read-only).** Every file naming the key: command — `README.md`,
  `app/api/vendor-payout/route.ts` (comment), `lib/payout/crypto.server.ts`, `lib/payout/crypto.server.test.ts`; affiliate —
  `AGENTS.md`, `app/api/payout-method/route.ts` (comment `:12`), `lib/payout/crypto.server.ts`, `crypto.server.test.ts`,
  `payoutKeyScope.test.ts`, `payoutMethodHandler.ts` (comment `:102`), `payoutMethodHandler.test.ts` (`:60`, a string),
  `commandVector.test.ts` (`:4`, `:28` **sets the variable**) [run: grep]. Every crypto caller: Command `affiliate-payout`
  (`:106`, `:170`), `vendor-payout` (`:102`), `payout-template` (`:151`); affiliate `payout-method` (`:59`) [run: grep].
  Vendor's docs say its key is shared with Command (`vendor/AGENTS.md:177`), which stays true: vendor needs no change.
  Corrections to the first draft are folded into B1, B2, B3, L2 and the production table, and recorded as F3–F7.

---

## BUILD ITEMS

### B1 — Affiliate app reads `AFFILIATE_PAYOUT_ENCRYPTION_KEY`  ✅ DONE (2026-12-08)
✅ 2026-12-08 — `ENV_VAR` renamed, header notes the one deliberate difference; tests, vector, comments and the handler
string updated; scope test now checks the new name **and** fails on the vendor name (lookbehind, F3). Machine-verified:
`npm test` 268/268 (incl. "no file names the vendor key"), `tsc` 0, `lint` 0, `build` 0. Grep: the vendor name remains
only in comments (stripped by the scope test) and `AGENTS.md` (B4). Live check: stage 3.
**Files:** `affiliate/lib/payout/crypto.server.ts:77` (the `ENV_VAR` constant, plus the header comments `:2-54` that
describe a shared key and a verbatim copy), `affiliate/lib/payout/crypto.server.test.ts` (`:222`, `:229` and wherever it
sets the variable), `affiliate/lib/payout/commandVector.test.ts:4, :28` (sets the old name, so it **fails** after the
rename unless changed; the blob itself stays valid, only the key's variable name changes), `affiliate/lib/payoutKeyScope.test.ts:3, :41-43`,
comments in `affiliate/app/api/payout-method/route.ts:12` and `affiliate/lib/payout/payoutMethodHandler.ts:102`, the string
in `payoutMethodHandler.test.ts:60`. (`affiliate/README.md` does not name the key [run].)
**Fix approach:** rename the constant; the error messages already use `${ENV_VAR}`, so they follow. Rewrite the comment
that says the key equals Command's. Update the scope test to look for the new name **and** to fail if any affiliate
file still names the vendor key. ⚠️ `AFFILIATE_PAYOUT_ENCRYPTION_KEY` *contains* `PAYOUT_ENCRYPTION_KEY`, so today's
pattern `/PAYOUT_ENCRYPTION_KEY/` (`payoutKeyScope.test.ts:42`) matches both: the vendor-name check must be
`/(?<!AFFILIATE_)PAYOUT_ENCRYPTION_KEY/` (F3). The same trap applies to every grep in this plan's checks.
**Verify (machine):** `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` in `affiliate/`;
`grep -rnP '(?<!AFFILIATE_)PAYOUT_ENCRYPTION_KEY' affiliate --exclude-dir=node_modules --exclude-dir=.next --exclude='.env*'`
finds only `AGENTS.md` history text.

### B2 — Command uses the affiliate key for affiliate rows only  ✅ DONE (2026-12-08; live check in stage 3)
✅ 2026-12-08 (stage 2) — `npm run build` exit 0 once your dev server was stopped; `/api/affiliate-payout` builds.
🔄 2026-12-08 — `readKey(envVar)`; `encryptAffiliateDetails` / `decryptAffiliateDetails` beside the unchanged vendor
pair; `affiliate-payout` route switched (`:40, :106, :170, :209`); D5 done with `payoutCryptoFailureReason` (passes
only this module's own messages, so a JSON.parse error quoting input never reaches a log). New
`command/lib/payout/affiliateKey.test.ts` (two different keys, missing-key isolation, the shared vector, log safety,
route imports). Machine-verified: `npm test` 348/348, `tsc` 0, `lint` 0. **Not run: `npm run build`** — your dev
server (pid 68053) runs in `command/`, and a build would overwrite its `.next`. Run it when that server is stopped
(stage 2/3). `README.md:142` row moves to B4.
**Files:** `command/lib/payout/crypto.server.ts:71, :98-110, :162, :193` and its header (`:2-21`: "ported verbatim from
vendor… change one, change both" — still true for the blob format, no longer for key selection; say so);
`command/app/api/affiliate-payout/route.ts:9, :40, :106, :170, :209`; `command/lib/payout/crypto.server.test.ts`;
`command/README.md:142` (new row for the affiliate key).
**Fix approach:** `readKey(envVar)` takes the variable name. Keep `encryptDetails` / `decryptDetails` exactly as they are
(vendor key, every vendor caller untouched). Add `encryptAffiliateDetails` / `decryptAffiliateDetails`, same signature,
reading `AFFILIATE_PAYOUT_ENCRYPTION_KEY`. Two named pairs, not an optional parameter: the file's own rule is that an
optional argument is one a caller forgets (`crypto.server.ts:155`). The affiliate route switches to the new pair at
`:106` and `:170`. ⚠️ Correction (F5): the route does **not** surface the key error. Both catches are bare `catch {}` and log only
`{ userId, stage }` (`affiliate-payout/route.ts:107-110, :171-177`), so a missing `AFFILIATE_PAYOUT_ENCRYPTION_KEY` in
Command looks exactly like tampered ciphertext: "could not be decrypted… tell the developer". See D5.
**Tests (machine):** with the two variables set to **different** random keys —
- a blob from `encryptAffiliateDetails` decrypts with `decryptAffiliateDetails` and **fails** with `decryptDetails`, and vice versa;
- `AFFILIATE_PAYOUT_ENCRYPTION_KEY` unset → the affiliate pair throws naming that variable, the vendor pair still works;
- the shared test vector from affiliate's tests (self-entry B1) decrypts with `decryptAffiliateDetails` under the
  vector's key set as the affiliate variable;
- a grep-style test: `app/api/affiliate-payout/route.ts` imports only the affiliate pair, and `vendor-payout` and
  `payout-template` import only the vendor pair.
**Verify (machine):** `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` in `command/`.

### B3 — Local env: add the new variable, copying the existing value  ✅ DONE (2026-12-08)
✅ 2026-12-08 — the user: "stopped the 3000 server, go ahead with stage 2". Done with a script that never printed a value.
Checked by `grep -c` and SHA-256 prefix: affiliate has `AFFILIATE_PAYOUT_ENCRYPTION_KEY` only (old line replaced in
place); Command has both; all three values equal the old affiliate value (same hash as before the change). No dev
server was running on :3000 or :3003, so none needed a restart; stage 3 starts fresh servers.
**Files:** `affiliate/.env.local`, `command/.env.local` (both gitignored).
**Fix approach (D2):** without printing anything, append `AFFILIATE_PAYOUT_ENCRYPTION_KEY=` with the value from
`affiliate/.env.local`'s `PAYOUT_ENCRYPTION_KEY` to both files, then delete the old line from **affiliate's file only**.
Command keeps its `PAYOUT_ENCRYPTION_KEY`. Check: `grep -c` per key name and a hash comparison, no values shown.
Both dev servers must restart to read it. ⚠️ On 2026-12-08 Command's :3000 is held by a server I did not start
(pid 68053 at check time): **you** restart it, or stop it and let me start my own for stage 3. Affiliate :3003 is not running.

### B4 — Docs  ✅ DONE (2026-12-08)
✅ 2026-12-08 — updated: `affiliate/AGENTS.md`, `command/README.md`, `architecture/production-env-checklist.md` (new
row; "two keys, each shared by two apps" section; never touch the vendor key, ISS-07), `affiliate-staging-guide.md`,
`auth-and-roles.md`, `conventions.md` (new row), `schema.md` (`affiliate_payout_methods` row), `portals.md`
(affiliate inventory); self-entry plan D17 marked superseded, P3 replaced, F14 pointed here. `portals.md:959`
(vendor + Command key) needed no change. F4 (schema.md `v1.` drift) not touched, as agreed. Verified by grep: no
doc still says the affiliate app holds `PAYOUT_ENCRYPTION_KEY`, except history notes.
`affiliate/AGENTS.md:102-108` (the ⚠️ shared-key bullet, and F4's accepted risk goes away);
`architecture/production-env-checklist.md:40, :66, :112` (new row; "identical across three apps" becomes two keys);
`architecture/affiliate-staging-guide.md:32, :128`; `architecture/auth-and-roles.md:526`; `architecture/conventions.md:325`;
`architecture/portals.md:959`; self-entry plan: D17 marked superseded by this plan, D19 resolved as (b) on 2026-12-08,
F14 and P3 pointed here. ISS-07 (production vendor key has no backup) stays open: it is not fixed by this plan.
Leave the user's uncommitted edits in other `architecture/` files alone.

---

## DECISIONS
- **D1 — Variable name** → **`AFFILIATE_PAYOUT_ENCRYPTION_KEY` in both apps** (resolved 2026-12-08, the user: "Rename in
  both"). One name for one key, so a search finds both ends.
- **D2 — Key values for local and staging** → **reuse the value the affiliate app already has** (resolved 2026-12-08, the
  user: "since I've already configured a key for local and staging … lets just use that for now"; and "Yes, I saved it"
  for staging). Every existing affiliate row stays readable; nobody re-enters anything. Consequence: on local and
  staging the two keys hold the same value (F1).
- **D3 — Production key** → **a new random 32-byte key, created at P2, saved in your password manager before it goes into
  Vercel** (follows from the user's 2026-12-08 decision; no production affiliate rows exist to keep readable).
  Generate with `openssl rand -base64 32`.
- **D5 — Log why an affiliate encrypt/decrypt failed in Command** (F5) → **(a)** (resolved 2026-12-08, the user: "D5 option (a)"). Options: (a) **recommended** — in the
  affiliate route's two catches, add the error's message to the existing `console.error` (it names the missing or
  malformed variable; it never contains key bytes or details: `readKey` messages carry only the length, and GCM failures
  are generic), so a wrong production setup is diagnosable from Vercel logs in one look; the staff-facing text stays the
  same. (b) leave as is, matching `vendor-payout`. Two lines plus a test; it touches only the affiliate route.
- **D4 — Command helper shape** → **two named pairs** (B2), not an optional key argument. Recommended per the file's own
  rule; no other reasonable option changes behaviour, so this is recorded rather than asked.

No OPEN decisions. Plan approved by the user 2026-12-08 ("approved, D5 option (a), start stage 1").

## FINDINGS
- **F1 — Local and staging can't prove the keys are separate** ⬜ (2026-12-08). With D2 both variables are equal there,
  so a route reading the wrong one works until production. Covered by B2's different-key unit tests and import checks;
  production check P4.2 is the first live proof. Separating staging's values later is a follow-up if wanted.
- **F2 — Self-entry F4 (affiliate breach exposes vendor details) is removed by design once this ships** ⬜. Left for you to close.
- **F3 — The scope test's pattern matches the new name too** ⬜ (2026-12-08, [code] `affiliate/lib/payoutKeyScope.test.ts:42`).
  `/PAYOUT_ENCRYPTION_KEY/` is a substring of `AFFILIATE_PAYOUT_ENCRYPTION_KEY`; a vendor-name guard written that way
  would fail on the correct code, or a lazy fix would drop the guard. Handled in B1 with a lookbehind.
- **F4 — `architecture/schema.md:450` documents `details_enc` as `v1.<iv>.<tag>.<ciphertext>`; the code writes `v2.`**
  ⬜ ([code] `command/lib/payout/crypto.server.ts:88`). Pre-existing doc drift, not caused by this plan; fix while in B4 only if you say so.
- **F5 — Command's affiliate route hides the key error** ⬜ ([code] `command/app/api/affiliate-payout/route.ts:107-110, :171-177`).
  The first draft wrongly said the 500 would name the variable. See D5 and L8.
- **F6 — This plan's production can't ship alone** ⬜ ([doc] `.plans/2026-11-14-affiliate-data-layer.md` status: production
  parked; `.plans/2026-11-23-affiliate-command.md` and `2026-11-27-affiliate-app.md` not on production). Command's
  production Promote also carries plan 2's Command work. Written into P0.
- **F8 — Command's affiliate payout card shows a stale "Entered by" line after a replace** ⬜ (2026-12-08, L5; pre-existing,
  not caused by this plan) [run + code]. After Command saves, the masked line updates but the provenance line still
  shows the previous change until the affiliate is reopened: `loadLog` re-runs only when `hasDetails` changes, and a
  replace keeps it true (`command/components/affiliates/AffiliatePayoutCard/useAffiliatePayoutCard.ts:33-39, :69-73`;
  last changed in command `6eba784`, plan 2). The database is right. Fix direction: call `loadLog()` in `handleSaved`.
  Cosmetic-to-misleading for staff (it names the wrong person); left for you to schedule.
- **F9 — Local dev seed passwords live in `backbone/supabase/seed.sql`** ⬜ (2026-12-08, observation). A grep during setup
  printed one seed line (nina's dev password) into this session's output. Dev-only seed value, committed already;
  no action needed beyond not grepping that file for emails again (the run then used a script that never prints).
- **F10 — WSLg's X display hung mid-run; Playwright's `page.screenshot` hangs on headless CDP pages** ⬜ (2026-12-08,
  tooling, not the apps). Both visible windows died with "X connection error"; the run continued in headless Chromium
  on the same CDP ports, signing in again, with screenshots via `Page.captureScreenshot`
  (`/tmp/claude-1000/s/263335465455/scratchpad/run.cjs`). Worth folding into the sim-manual-test skill's web reference.
- **F11 — Another seed password printed during S4 setup** ⬜ (2026-12-08, observation, same cause as F9).
  `seed.sql` lines 1–40 are a header comment listing every seed account with its plain-text password. A grep for
  "root" printed root's dev seed password into this session. Dev-only value, already committed. Grep that file only
  with passwords masked, or not at all.
- **F12 — Command's vendor list showed the old masked payout badge until reloaded** ⬜ (2026-12-08, S4, observation).
  The Vendors list was loaded before Citywide changed in the vendor app, and kept showing GCash 09•••••••23. After
  switching back to the tab it showed the new ••••6655. That's ordinary client caching, probably not a bug; noted
  for you to judge.
- **F13 — Production Command is not on the tested release** ⬜ (2026-12-10, [run]). Read-only public check:
  `https://command.ezzy.ph/api/affiliate-payout` gives 404, but staging gives 403. `/api/affiliates` gives 403 on both. The
  route was added in command `6eba784` (v0.35.0), so production Command predates v0.35.0. Production affiliate
  payout details can be saved, but Command can't reveal them, and none of plan 2's money-out screens are live.
  Fix: Promote the tested staging Command deployment (`release/version-0.36.1`, `b5ad78a`) after setting its
  `AFFILIATE_PAYOUT_ENCRYPTION_KEY` and `PORTAL_URL_AFFILIATE`, then re-run this check and P4.
  *2026-12-10:* you promoted `b5ad78a`, and the re-check now gives 403 (fixed). Left open for you to close.
- **F7 — Unknown: does the production affiliate Vercel project already hold a `PAYOUT_ENCRYPTION_KEY`?** ⬜ [inferred:
  self-entry P3 never ran, so probably not]. Production wasn't observed; you check at P2.

## Execution order
1. **Stage 1 — build (B1, B2):** independent of each other; both machine-verified. No env change yet.
2. **Stage 2 — local env (B3)**, with your yes.
3. **Stage 3 — `/sim-manual-test` on local (L1–L7 below).** ⛔ Nothing goes to staging until this is green.
4. **Stage 4 — docs (B4)** and commit drafts per repo (affiliate, command, root).
5. **Stage 5 — staging** (S1–S4). ✅ 2026-12-08
6. **Stage 6 — production**, last (P1–P4), together with or after the self-entry plan's production stage. ✅ 2026-12-10 (P4.2 parked by you)

## Verification

**Manual local checks — stage 3 (L)**  ✅ 8/8 (2026-12-08; `/sim-manual-test`, Chromium over CDP — visible until WSLg's X display hung, then headless with raw-CDP screenshots (F10); signed in from the seed as root (Command) and nina (affiliate), passwords never printed)
Setup: local only. Affiliate on :3003 and Command on :3000, visible Chromium, one browser profile per app (affiliate
AGENTS.md). Sign-in with seeded accounts (seed passwords never printed). B3 done and both dev servers restarted.
Never touch staging or production in this stage.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L1 | B3 | Read-only: key names present, values compared by hash | affiliate has only `AFFILIATE_…`; Command has both; affiliate's new value = its old value | ✅ 2026-12-08 — `grep -c` + SHA-256 prefix: affiliate old name 0 / new 1; Command both 1; all values `bfc7aed0` |
| L2 | B2 | Command: open one of the 2 affiliates whose details Command entered earlier (local has no self-entered row on 2026-12-08) → reveal | Full details shown; route 200 — rows written before the change still open under the new variable | ✅ 2026-12-08 — l2-test-1 (Command-entered 27 Nov) revealed in full; `GET /api/affiliate-payout` 200 — `shots/l2-reveal.png` |
| L3 | B1 | Affiliate app: Settings → Payout details → change to a test bank account (made-up number) | Saved, masked view; route 200; SQL: new log row, `details_enc` starts `v2.` | ✅ 2026-12-08 — nina saved BDO test account; `PUT /api/payout-method` 200; SQL: `v2.`, masked ••••3344, self-entered, +1 log row; full number not in page — `shots/l3-saved.png` |
| L4 | B2 | Command: reveal that affiliate's details | Matches what L3 entered | ✅ 2026-12-08 — Command reveal shows L3's name and number exactly; "Entered by Nina … own signed-in session"; 200 — `shots/l4-reveal.png` |
| L5 | B2 | Command: enter details for an affiliate on their behalf, then view in the affiliate app | Affiliate app shows the masked value; Command reveal matches | ✅ 2026-12-08 — Command replaced nina's details with a test GCash (PUT 200; SQL gcash, `v2.`, not self); affiliate app shows GCash 09•••••••23; Command reveal matches — `shots/l5d-affiliate-view.png`, `l5c-cmd-reopened.png`. Card's "Entered by" stayed stale until reopened: F8, pre-existing |
| L6 | B2 | Command: reveal a seeded vendor's payout details, and download the payout template / PESONet workbook | Vendor path unchanged, 200, file downloads | ✅ 2026-12-08 — Citywide reveal `GET /api/vendor-payout` 200; PESONet `POST /api/payout-template` 200, file `ezzy-pesonet-20261208-2117.xlsx`; Mark Paid cancelled, Ready to pay still 10 — `shots/l6c-vendor-revealed.png`, `l6g-cancelled.png` |
| L7 | B1 | Read-only: `grep -c '^PAYOUT_ENCRYPTION_KEY=' affiliate/.env.local` is 0, and L3 succeeded | The affiliate app runs without the vendor key | ✅ 2026-12-08 — affiliate `.env.local` has no `PAYOUT_ENCRYPTION_KEY`; L3 saved without it |
| L8 | B2 | Command dev server started **without** `AFFILIATE_PAYOUT_ENCRYPTION_KEY` (only if I started that server; restore after): reveal an affiliate, then a vendor | Affiliate reveal → 500 "could not be decrypted"; vendor reveal still 200 — proves the two keys are read separately (F1). Log line per D5 | ✅ 2026-12-08 — Command started with `AFFILIATE_PAYOUT_ENCRYPTION_KEY=` (process only; Next keeps a defined shell value over `.env.local`): nina's reveal 500 "could not be decrypted", vendor reveal 200 on the same server; log `reason: 'AFFILIATE_PAYOUT_ENCRYPTION_KEY is not set …'` (D5) — `shots/l8a-affiliate-refused.png`, `l8b-vendor-ok.png` |

Restore after the run: put the L3/L5 affiliates back to their snapshot (remove or re-save through the apps), so
self-entry T1's seed assumption (self-entry F11) still holds.

**Restored / test data left (2026-12-08):** nina's payout details removed through the affiliate app (`DELETE
/api/payout-method` 200; SQL: 0 rows), as before the run. Audit rows left by design: nina's payout log 5 → 8 (L3 add,
L5 Command change, restore removal); `affiliate_payout_view_log` 3 → 6 (L2, L4, L5 reveals; the refused L8 reveal
wrote none); the PESONet download's access record. l2-test-1 and Citywide unchanged; nothing marked paid. Shots are in
`/tmp/claude-1000/s/263335465455/scratchpad/shots/` (`l*.png`).

**Staging checks — S4**  ✅ 3/3 (2026-12-08; visible Chromium over CDP, one profile per app. Command signed in as
seeded `root@bookdeck.com` from the seed (password piped, not printed); affiliate as the staging test affiliate
`s6-test-3@example.com` with the password you gave for this run; vendor as seeded `jose@bookdeck.com`. Writes only
through the apps; SQL read-only as `claude_ro`.)

| # | Check | Result | Evidence |
|---|---|---|---|
| L3s | Affiliate app → Settings → Payout details → add a made-up BDO account | ✅ | `PUT /api/payout-method` 200; masked ••••7788, full number not on the page; SQL: S6TESTTHREE row, `v2.`, self-entered; change log 4 → 5 — `shots/l3b-saved.png`. The affiliate project no longer has `PAYOUT_ENCRYPTION_KEY`, so this also proves the new build |
| L4s | Command → Affiliates → S6TESTTHREE → Show full details | ✅ | `GET /api/affiliate-payout` 200; bank, name and number match L3 exactly; "Entered by S6 Test Affiliate Three … the affiliate's own signed-in session" — `shots/l4c-reveal.png` |
| L6s | Vendor path: Citywide re-entered in the vendor app (as jose, made-up BDO account, your yes 2026-12-08), then Command reveal + PESONet | ✅ | vendor `PUT /api/payout-method` 200, `v2.`, ••••6655; Command Vendors → Citywide → payout modal `GET /api/vendor-payout` 200, Reveal shows the made-up account; Payouts → Mark 32 paid → Download PESONet `POST /api/payout-template` 200 (`ezzy-pesonet-20261209-0740.xlsx`, holds the decrypted account; file trashed after) → **Cancel**; newest payout statement still 2026-09-17 — `shots/l6k-vendor-revealed.png`, `l6f-markpaid-open.png` |

Unchanged (fingerprints before = after): REF one (TSTREF2), and the 7 other vendor payout rows. Changed on purpose:
Citywide's payout row, which is now readable under the current staging key. That's one of self-entry F12's 9 re-entries;
F12 stays open for you. **Test data left on staging:** S6TESTTHREE's payout row (made-up BDO ••••7788) and its log
row; Citywide's made-up payout row and its log row; view-log rows (affiliate 3 → 4, vendor 8 → 11); the PESONet
download's access record. Also: maria@bookdeck.com was made an affiliate (code S7OWNKEY), then removed again through
Command at your request. SQL confirms no affiliate row, no S7OWNKEY, portals back to vendor only. The affiliate
portal grant never ran.

**Machine:** B1 and B2 test, type-check, lint and build in each app (listed at each item).

## Release (§12)

Safe-pause order: adding a variable never breaks a running build, so every env var goes in **before** the deploys,
and the old affiliate variable comes out **after**.

| State | Safe? | Why |
|---|---|---|
| New var added, old builds running | ✅ | Old builds ignore it |
| New affiliate build, old Command build | ✅ on staging (values equal) · ❌ on production (Command reads affiliate rows with the vendor key) | Deploy Command first, or both together |
| New Command build, old affiliate build | ✅ on staging · on production no affiliate rows exist yet | — |
| Old var removed from affiliate before its new build | ❌ affiliate saves fail with 500 | Re-add it, or finish the deploy |

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | Vercel staging env: add `AFFILIATE_PAYOUT_ENCRYPTION_KEY` (Sensitive) to **affiliate** and **command**, value = the staging affiliate key you saved | ⛔ Command keeps `PAYOUT_ENCRYPTION_KEY`; vendor untouched |
| S2 | 👤 | Push and deploy Command, then affiliate, to staging. Command ships as its own patch release: `3923c68` moved to `feature/affiliate_route_fix` (the user, 2026-12-08), then a release branch; deploy staging from that release, so P3 can Promote that exact deployment | 🤖 chunk scan: new build ids live **✅ 2026-12-08** — both hosts served fresh deployments; client chunks can't show a server-only change, so the proof is behavioural: Command's badge reads v0.36.1 (`release/version-0.36.1`, `b5ad78a`), and L3 saved with no `PAYOUT_ENCRYPTION_KEY` in the affiliate project, which only the new affiliate build can do |
| S3 | 👤 | Remove `PAYOUT_ENCRYPTION_KEY` from the **affiliate** staging project only, redeploy affiliate | ⛔ never from command or vendor **✅ 2026-12-08** — done by you before S4 |
| S4 | 👤 + 🤖 | Staging checks: L3, L4, L6 repeated on staging hosts; REF one and the F12 vendors stay as they were | ⛔ all green **✅ 2026-12-08 — 3/3**, see "Staging checks — S4" below |

⛔ **Staging fully green before anything touches production.** Migrations: none.

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P0 | 👤 | **Gate (F6):** production for affiliate plans 1–3 and the self-entry plan goes out in the same release. Those plans are not on production yet, so this plan's production is their production, not a separate step. This table **replaces** self-entry P3 (which said "production Command's value… never a new key") | ⛔ all four plans staging-green |
| P1 | 👤 | Parity: `migration list --project-ref <prod>` shows only plans 1–3 and self-entry migrations pending; this plan adds none | ⛔ **✅ 2026-12-09** — `db push` ran on production (the user, confirmed 2026-12-10) |
| P2 | 👤 | Generate a new key (D3), **save it in your password manager first**, then add `AFFILIATE_PAYOUT_ENCRYPTION_KEY` to production **affiliate** and **command**. In the production affiliate project, confirm there is **no** `PAYOUT_ENCRYPTION_KEY` (delete it if one was added earlier, F7) | ⛔ Command's and vendor's `PAYOUT_ENCRYPTION_KEY` untouched **🔄 2026-12-10** (Command's half is proven only by P4.2) — affiliate ✅ (your screenshot 2026-12-09: the key Sensitive, no `PAYOUT_ENCRYPTION_KEY`); Command ⬜ not confirmed |
| P3 | 👤 | Vercel **Promote** the tested staging deployments, Command before or with affiliate | — **✅ 2026-12-10** — affiliate ✅: a public read-only check on 2026-12-09 found a production build that points only at production Supabase, has `vendor.ezzy.ph` baked in, contains no key names, and gives 401 to a same-origin save with no session. Command ✅ 2026-12-10: you promoted `b5ad78a`; production `/api/affiliate-payout` now gives 403 like staging (was 404), fresh build, CSP names only production Supabase |
| P4 | 👤 + 🤖 | P4.1 vendor payout reveal still works; P4.2 an affiliate saves details and Command reveals them (first proof the keys differ correctly, F1) | ⛔ all green **P4.1 ✅ 2026-12-10** — production Command (you signed in): Vendors → a vendor's payout badge → `GET /api/vendor-payout` 200 → Reveal replaced both masked fields, no error. Only status and masking were recorded; no values were captured, and the screenshot showing the vendor list was trashed. **P4.2 ⏸ PARKED 2026-12-10 (your decision):** not run on production. You accepted staging L4 (2026-12-08, the same flow) instead. Risk: production's two copies of `AFFILIATE_PAYOUT_ENCRYPTION_KEY` were typed separately and are unproven. A mismatch would first show as "could not be decrypted" the first time Command reveals an affiliate's details (Command's log names the cause, D5). Fix: re-paste the value from the password manager into Command and redeploy. Unblocks: the first real affiliate payout reveal on production, which counts as P4.2 |

## Docs
**Docs:** affiliate/AGENTS.md, command/README.md, architecture/production-env-checklist.md, architecture/affiliate-staging-guide.md, architecture/auth-and-roles.md, architecture/conventions.md, architecture/schema.md, architecture/portals.md · 2026-12-10, at release: architecture/overview.md (affiliate live, hosts measured), architecture/affiliate-staging-guide.md, architecture/portals.md, architecture/auth-and-roles.md, architecture/production-env-checklist.md (key row fixed, `PORTAL_URL_AFFILIATE`)
