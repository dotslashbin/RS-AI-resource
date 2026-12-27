# Import the affiliate accounts from the sheet into production

**Date:** 2026-12-10
**App / scope:** `command/` (Affiliates → Import, existing route, no change) · production Supabase data (rows written through Command, not SQL) · production Command + Supabase Auth settings (checked, not changed)
**Status:** COMPLETE (2026-12-12) — release: none (data action only) · production ⏸ PARKED: the import is done and verified; what remains is the affiliates' own confirmations and three production checks, listed under *Carried forward*. Closed by the user's decision on 2026-12-12 ("we can close it if I am only waiting for a result from the affiliates").
**TAOCP:** none applicable — import is a DB write through existing routes, no algorithmic core

> One-line framing: bring 11 people from the sheet into the Ezzy Affiliate portal on production, using the import that already exists, with the fewest writes and the easiest way back.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = blocker · I# = important · D# = decision · F# = finding · R# = read-only production check (R1 per-email, R1 global, R2 after import) · L# = local trial step (L1–L7) · P# = production step (👤 user / 🤖 agent). Numbers are plan-local; cross-plan refs are qualified by app (e.g. "affiliate-app plan 3 P4").
> **Personal data:** the names and emails are in the sheet, not in this file. The sheet is a Google Sheet export kept outside the repo, in the scratchpad (`/tmp/claude-1000/s/893361844165/scratchpad/sheet.csv`). The SQL in R1 uses placeholders for the 11 rows.

**Scope in one sentence:** import the 11 sheet rows that have an email (sheet IDs 27, 26, 25, 24, 23, 22, 20, 19, 18, 17, 16) as affiliates on production, then invite them to set a password.
**Not in scope:** the 4 rows with no email (IDs 5–8); commission and tax settings (the tax rate stays unset); the code changes of anyone else; any staging work.

---

## ▶ RESUME HERE (updated 2026-12-12, plan closed)
- **Done so far:** production import done (R2 on production, 2026-12-12: 11 rows, `affiliate` portal, history `command / changed_by NULL`). Reset emails were sent to all 11 on purpose (John Louie first, then "Send to all listed"; F13). The 5 existing accounts got the same reset email. Local trial L2, L4, L5, L6 and the existing-account path (F10–F12) passed on the local stack.
- **Live where:** production — 11 accounts imported; invitations sent; nothing confirmed yet by any affiliate. Local — trial data still present (see *Carried forward*).
- **Next (when the user has results):** (1) John Louie reports: mail arrived? link opened `affiliate.ezzy.ph`? password set and signed in? (2) the other 10 report the same; (3) production Auth URL configuration checked (B3). Nothing else on this plan is pending.
- **Watch out for:** the sheet (scratchpad) and the generated CSV contain personal data; they are not in the repo. A reset link expires after one hour; the person can then use "Forgot password". `recovery_sent_at` keeps only the latest send. The placeholder R1 query (F5) must not be used. A deleted account retires its referral code (F1).

---

## Migration or not — recommendation: **no migration**

The import already exists and is tested: Command → Affiliates → Import (`command/app/api/affiliates/import/route.ts`). It creates each account the same way the Users page does (`lib/users/createAccount.server.ts`), checks admin and reserved codes, rolls back on failure, and records the code history as `import` through the existing guard.

Why not a migration or hand-written SQL:
- A migration is the wrong tool for data. It would be a new file under `backbone/`, a schema-approval gate (core rules), and it can't be edited after it is applied. Its SQL would also skip `createAccount`, the admin and reserved-code checks, and the per-row rollback.
- Raw SQL inserts from an app or console would bypass the same checks and are not allowed outside migrations (core rules: "No app writes raw SQL outside of migration files").
- The UI is also dry-run first, and the import is safe to repeat: rows already imported are skipped.

→ **D1** — recommended: no migration; import through the Command UI, once, as in P2–P3. **OPEN:** user confirms.

---

## Password and first login (verified from code, 2026-12-10)

1. **The import creates the account with no password.** `createAccount` calls `auth.admin.createUser({ email, email_confirm: true })` with no password and sends no email (`command/lib/users/createAccount.server.ts`; the import route says "NO email"). The person has no password until step 3.
2. **Someone sends the invitation.** On the Import result, each imported row has "Send invitation". It calls `POST /api/users/send-set-password-link`, which is **root only** (`command/app/api/users/send-set-password-link/route.ts`). It calls `resetPasswordForEmail(email, { redirectTo })`, where the origin comes from `PORTAL_URL_AFFILIATE` (`command/lib/portalOrigins.server.ts:30`). If that variable is unset, the button says "not configured" and nothing is sent.
3. **The person sets a password in the affiliate app.** The mail link opens `affiliate.ezzy.ph` with the recovery token in the URL hash. The recovery client is implicit, so the link works in any browser (`affiliate/lib/supabase/recoveryRequestClient.ts`). The app shows the reset form (`affiliate/components/auth/LoginPage/useLoginPage.ts:124-145`): at least 8 characters, the two must match, then `updateUser({ password })`. It then signs them out and returns them to the login screen.
4. **First login** is the normal sign-in: email and the new password (`signIn`). The app then checks access (`affiliate/services/affiliate-access.service.ts`): active profile, the `affiliate` portal and an `affiliates` row. If any is missing, they see a "refused" view and are signed out.
5. **Existing accounts** (the `existing` verdict) keep their current password. They get the affiliate portal and the code, and they sign in with what they already have. If they don't know it, "Forgot password" on the login page works (implicit link, same path).
6. **Later links:** the same invitation can be re-sent from the root-only action, and the per-address cooldown from Supabase applies between sends.

**What the person has to do:** open the email, click the link, choose a password of at least 8 characters, sign in. There is no temporary password and no OTP.

---

## BLOCKERS

### B1 — Read production before writing anything  ✅ DONE (2026-12-11)
**Verified:** the user ran `r1_prod_FILLED.sql` (per-email, 11 rows) and the global block on production, read only, and pasted both results. Read: 6 new (no auth account), 5 existing (auth account, password set, booker or vendor portal, no affiliate row, no code). 0 admin or root, 0 codes in use, 0 code owners, 0 duplicate or case-only matches, so no D2 stop rule fires. Global: affiliate portal id 4; 1 affiliate row (backfill, 2026-09-19); no `import` history; default rate 1.00; tax rate and `affiliate_commission_live_from` both NULL. Machine check: the agent compared the rows against the `classifyImportRow` rules in `command/lib/affiliateImport.ts`: expected verdicts 6 × `new`, 5 × `existing`.
**Why:** the 11 emails may already exist on production (as a person, an admin, or with a code someone else holds). The import route classifies each row (`new` / `existing` / `already` / `refused` / `invalid`), but it is safer to see the answer first. Also, a case-only email match is not found by the route's exact `.in("email", …)` lookup (`command/app/api/affiliates/import/route.ts`, `readFacts`), so a profile stored with capitals could be missed.
**How:** R1 below, run by the user in the production Supabase SQL editor (read-only, `select` only). Paste the result back.
**Verification:** machine-checked by the agent against the decision table below; needs the production database (live).

### B2 — Production Command has `PORTAL_URL_AFFILIATE` set  ✅ DONE (2026-12-27, user's decision; screenshot of production Command env, value read as `https://affiliate.ezzy.ph`, added 2026-12-09; variable name only in the plan, value confirmed via the reveal toggle)
**Why:** without it, "Send invitation" says "not configured" and sends nothing. The affiliate plans list this as a production step and do not confirm it. The payout-key plan mentions it as set before promoting, but it does not record the check.
**How:** 👤 check the production Command project's env in Vercel (the variable name only, never the value in chat). Or press "Send invitation" on one row after P2: if it says not configured, stop.
**Verification:** live (Vercel env listing, or the button's reply).

### B3 — Production Auth: allowlist, and the reset email  ⬜ TODO (allowlist ✅ 2026-12-27; reset template and expiry still unchecked)
**Why:** the reset link's `redirectTo` must be on Supabase's allowlist, or the link lands on the Site URL, not the affiliate app (`architecture/supabase-production-setup.md:173`). The affiliate plan's production Auth allowlist step (`affiliate-app` plan 3 P4, `https://affiliate.ezzy.ph`) is not recorded as done. Production Auth's SMTP and "Reset password" template are also unconfirmed (`2026-11-27-affiliate-app.md` production checks list).
**How:** 👤 Supabase dashboard, production project (read only): Authentication → URL configuration → confirm `https://affiliate.ezzy.ph` is listed exactly; → Email templates: the Reset password template sends the link; → Authentication settings: note the reset-link expiry (local default is 1 hour, `jwt_expiry = 3600`) and the minimum password length (the affiliate form enforces 8 characters, the server rule is not checked by this plan). Record the values in the plan.
**Verification:** live. Test with one invitation to an address the user controls, before the 11 (see P4).

### B4 — Production Command has the import route  ✅ DONE (2026-12-10, public read-only check)
`curl` on `https://command.ezzy.ph/api/affiliates/import` → **405** (a POST-only route exists). `/api/affiliates` → 403 and `/api/affiliate-payout` → 403 (both exist). A 404 would mean the route is missing. Machine-verified from the public surface only; the Affiliates → Import tab is not checked (it needs a root sign-in) — P2's dry run shows it.

---

## IMPORTANT

### I1 — Commission does not start until the tax rate is set  ⬜ TODO (decision D4)
**Why:** an imported affiliate earns nothing until the tax rate is set and the go-live time is stamped (`2026-11-14-affiliate-data-layer.md`, "How go-live (Q36) and the unset tax rate (Q41) gate the first line"). The 2026-12-01 check found the tax rate unset on production. So the 11 can log in and see an empty Overview, not earnings.
**Fix:** none in this plan. Tell the 11 that earnings are not live yet, if that is true when they are invited (D5).

### I2 — The import does not record consent  ⬜ TODO (decision D3)
**Why:** the sheet has a `Consent` column (1 for all 11 with emails). The import route takes only name, email, code, rate. Nothing in the import writes a consent record.
**Fix:** record the consent source outside the import, or accept that the sheet is the record. Decide before P2.

### I3 — One import file, no edits to the sheet  ⬜ TODO
**Why:** the import header must be exactly `name,email,code,rate` (`IMPORT_HEADER`). The sheet has 21 columns. The file must be built from the 11 rows with the four columns and a blank `rate` (default rate), and it must be UTF-8 (`Maaño`). Lower-case codes are fine: the route upper-cases them, and `ricogsison` becomes `RICOGSISON`.
**Fix:** build the file by hand from the 11 rows (or with `Name, Email, Referral Code` columns renamed); save it outside the repo. Keep the sheet's names as they are.
**Verification:** the dry run (P2) reports the file's line errors before anything is written.

---

## FINDINGS

### F1 — A rollback that deletes an account burns its referral code  📌 (accepted: must be known before P2)
**Where:** `affiliate_referral_codes.user_id` is `on delete set null` (`backbone/supabase/migrations/20261118000002_affiliate_referral_codes.sql:47`). The migration comment: "Deleting the account nulls it, which retires the code for good."
**Effect:** if an import row is rolled back by deleting its new account (the route does this when the `affiliates` insert fails), the code stays reserved to nobody and can never be used again. A re-import of the same row is refused (`REFERRAL_CODE_TAKEN`) and would need a different code.
**Fix:** no code change. Process: run the dry run first; import the 11 in one batch only after the dry run is clean; if one row fails, leave the rest, read the message, and decide that row's code with the user rather than retrying blindly.

### F2 — The import route's name lookup is case-sensitive  📌 (checked by R1)
**Where:** `command/app/api/affiliates/import/route.ts`, `readFacts` (`.in("email", emails)` against lower-cased input). Emails from the sheet are lower-cased before the lookup, so a stored `Name@Gmail.com` would be missed.
**Effect:** the row would be classified `new`, and `createUser` would fail if GoTrue treats the address as taken. The failure is contained (`outcome: failed`, rolled back), but the verdict would be wrong.
**Fix:** R1 checks lower(email) on `auth.users` and `profiles`. If any case-only match appears, stop (D2 below).

### F3 — Sending the invitations is the real-world step  📌
The reset mail goes to a real person with no prior contact from the app. Each "Send invitation" sends one email. "Send to all listed" sends them all at once.
**Fix:** D5 and D6 below.

---

### F4 — An L7 result was pasted, but it is not the trial's result (2026-12-11)  📌
The paste holds 19 affiliate rows created between 2026-10-09 and 2026-12-05: test accounts (`example.com`, `su-test-*`, `t9-test-*`, `l5-*`, `l2-*`, `l4-*`) and two `bookdeck.com` accounts. It has **no** sheet codes and **no** `import` history. L1–L6 have not been run, so L7 cannot yet show the trial's result. The database it came from is **not recorded**: the rows fit a database that had earlier test runs, so it is not a fresh local reset and may not be local at all. The source must be confirmed (local Studio at `127.0.0.1:54323`, or staging or production) before any of this paste is read as evidence. **Not counted as a pass for L1–L7 or R1.**
- **Resolved 2026-12-11:** the user confirmed it is local. The agent re-ran the same query read-only on the local database (`supabase_db_fbxbwnfeimzhgxpshdpa`, `psql` via `docker exec`, `default_transaction_read_only = on`): 19 rows, identical to the paste. Still not a trial result: L1–L6 are not run, and the L7 query is a check of the trial, not of this data.
- **Standing instruction from the user (2026-12-11):** the agent runs the SQL for the local-test steps itself (read-only), on the local database only. Production SQL is still the user's to run.

### F6 — Production R1 result: 6 new, 5 existing, no stop rule (2026-12-11)  📌
See B1 for the read. Two things the import plan had not said: (a) five of the eleven are existing booker or vendor customers, so the import changes their portal set (D9); (b) production has one affiliate row already (`backfill`, 2026-09-19), so the affiliate launch is not empty. Neither stops the plan. Commission is still off (I1).

### F7 — D9 vendor check on production (2026-12-11)  📌
Read only, run by the user. Anwar, Charles and Rico are each `vendor-admin` of their own vendor: Anwar Car Rental Services; Crescent Aquatica Ph; House of Rico Sison. Jane and John Louie have no `vendor_members` row. The affiliate rule (Q11, plan 2026-11-14) bars earning only on the vendor the person is a member of, so each of the three could still earn from other vendors. Decision needed: D9.


### F8 — Imported accounts have a password hash; the plan said none (2026-12-11, local)  📌
The 11 local accounts from the import have a bcrypt hash in `auth.users.encrypted_password` (60 chars, `$2a$`), although `createAccount` passes no password. Whether GoTrue generated a random one is not known from here. Nobody knows it, so sign-in still needs the reset email, and the 'no password' wording in the Password section is wrong: it should read 'a password nobody knows; the person sets one with the reset link'. Also check the production values when R2 is run.
### F9 — The history label is `command`, not `import` (2026-12-11, local)  📌
The L7 and R2 queries expect `source = 'import'`. Nothing writes that label; the local import wrote `command` rows with `changed_by` NULL (D4). Expectations in L7 and R2 must read `command`.
### F10 — Local trial, steps run so far (2026-12-11)  📌
L2 ✅ local env (both `.env.local` files use `127.0.0.1:54321`; `PORTAL_URL_AFFILIATE` = `localhost:3003`; both apps return 200). L4 ✅ dry run: 11 new, 0 existing, 0 refused. L5 ✅ import: 11 imported; 11 affiliate rows, 11 affiliate portal grants, 0 emails sent (recovery_sent_at not set). L6 ✅ (see F11, after the user approved the local send 2026-12-11). Earlier: invitation blocked: sending it would email a real address (marf_435@yahoo.com). The auth reset mail is caught by the local mail catcher, not Resend, but the step was stopped pending the user's decision. The existing-account path (verdict `existing`) is not exercised locally: none of the 11 exist in the local seed.


### F11 — L6 done locally: a password set from the reset link signs in (2026-12-11)  ✅
Local, end to end, one imported account (John Louie, `JOHNLOUIEMAR`): Send invitation (re-run of the file: 11 already imported, nothing written) → Mailpit caught 'Reset your password' to the local address → the link (`/auth/v1/verify`, `type=recovery`, `redirect_to=http://localhost:3003`) → the affiliate app's reset form → password set → signed out → sign-in with the new password reached the Overview (screenshot `10-after-signin.png`). DB after: `last_sign_in_at` set, one `affiliates` row, one history row. `recovery_sent_at` is cleared once the link is used, so it is no longer evidence of a mail: use the mail catcher instead. Not tested: sign-in *before* the reset (expected to fail, not run). The 10 others are still un-invited.
Observation (not a blocker): the Overview's share link shows `http://localhost:3001/?ref=…`. Locally this is the configured origin; check that production shows the production booker or vendor origin before the invitations go out.


### F12 — Existing-account path verified locally (2026-12-11)  ✅
Local seed account `sofia@bookdeck.com` (booker and vendor portals, no affiliate row, existing password), one-row file `existing_one.csv`, code `SOFIATRIAL1`. Dry run: verdict `existing` ("Has an account already: it will be made an affiliate"), as predicted. Confirm: "1 imported", row "Made an affiliate, with the Affiliate portal." DB after (read only): password fingerprint unchanged (md5 match), portals `vendor,booker,affiliate`, affiliate code `SOFIATRIAL1`, one `command` history row with changed_by NULL, `recovery_sent_at` not set. Sofia then signed in to the affiliate app with her existing password and reached the Overview (`13-existing-signin.png`). This is the D9 path: Anwar, Charles and Rico are in the same situation as Sofia (existing accounts, with vendor-admin roles on their own vendors). Jane and John Louie are existing booker-only accounts on production, so they take this same path too. The other six are new accounts.
Local test data left in place: the 11 imported accounts (the file's codes), `SOFIATRIAL1` on Sofia. Tell me if you want them removed before the production work; removing them is a local write and I will ask first.


### F13 — Production import done; reset emails already sent to all 11 in one burst (2026-12-12)  📌
R2 on production (read only, user pasted 2026-12-12): the 11 import rows exist with portal `affiliate`, history `command / changed_by NULL`, and each has `recovery_sent_at` set. Those timestamps run 02:02:28 → 02:03:47 UTC, about 8 seconds apart, in the order the rows were listed: John Louie first, then the rest. That is **one batch of reset emails to all 11, including the 5 existing accounts**. It is not the plan's D6 order (one invitation, check the mail and the sign-in, then the rest). The plan said recovery_sent_at would be empty at R2. Not yet verified: whether the mails were delivered, and whether the links point at `https://affiliate.ezzy.ph` (the B3 allowlist and Site URL). The emails were sent, so `PORTAL_URL_AFFILIATE` on production Command must be set (B2 likely satisfied, but not read directly). The `JOHN` row (john.marfil@ezzytech.ph, created 2026-12-11 04:04 UTC, changed_by an admin) is not from this import: it was created earlier by an admin and is outside this plan.
Status: P2 and P3 done as far as R2 shows (11 rows); P4 and P5 effectively happened without the agreed check (see above). Owner: user. **Confirmed 2026-12-12 by the user: intended.** The user sent John Louie's invitation first, then pressed "Send to all listed". Not yet verified: (a) the check between the two sends (the batch's John Louie entry is only ~10 s after the 02:02:28 timestamp, so the mail check may not have happened before the batch; `recovery_sent_at` keeps only the latest send, so the first send is not visible here); (b) John Louie may have received two reset mails; (c) whether the link opens `affiliate.ezzy.ph` (B3). Next check: John Louie reports whether his mail arrived and the link opened the affiliate app.

### F5 — The first R1 paste was run with placeholders, so it is not a production result (2026-12-11)  📌
The pasted R1 output has `input_email` = `<email from sheet id NN>` and `input_code` = `CODEFROMSHEETID NN`. The query checked those literal strings, so every zero is meaningless. The 11 real rows were **not** checked, and the global block was not run. **R1 is still not done.**
- **Fix:** the real-value query is at `/tmp/claude-1000/s/893361844165/scratchpad/r1_prod_FILLED.sql` (contains personal data; scratchpad only, not in the repo). It has no placeholders and ran cleanly against the local database inside a read-only transaction (the local DB has none of these people, so its output is all zeros, which is expected there).
- **Owner:** user — paste that file into the production SQL editor and return the result. The global block still needs to be run too.

## DECISIONS
<!-- No P-step may run while any OPEN: line below remains (§7). -->
- **D0 — Production only, no staging rehearsal** → **as the user asked (2026-12-10):** "not staging, the production". The Affiliates → Import path was exercised on staging on 2026-11-27 (S4.16, fixture emails). Recorded as a deliberate deviation from the §12 order, for this data action only.
- **D1 — Migration or not** — recommended **no migration**; import through Command's existing Import tab (see above). → Resolved 2026-12-11 (user, following suggestion): no migration. Import through Command's Import tab using the CSV `scratchpad/affiliate_import_11.csv` (CSV, not JSON: the browser parses the CSV and the server route takes rows).
- **D2 — Stop rule for R1** — recommended: stop if any row shows an existing admin/root, a code owned by someone else, a case-only email match, or more than one auth user for an address. Those rows are dropped from the import file and reported to the user; the rest go ahead after the user agrees. → Resolved 2026-12-11 (user, following suggestion): stop rules as written. R1 fired none.
- **D3 — Consent** — the sheet shows consent 1 for all 11, but the import records nothing. Keep the sheet as the record, or add a note in Command? Recommended: keep the sheet as the record, no code change. → Resolved 2026-12-11 (user, following suggestion): keep the sheet as the consent record; no code change. The sheet's `Consent` column (1 = ticked the consent box in the old system) is not stored by the import.
- **D4 — Commission timing** — the 11 can be invited before earnings are live. Recommended: invite anyway; earnings are not promised in the invite email. → Resolved 2026-12-11 (user, following suggestion): invite anyway; do not promise earnings in the invitation.
- **D5 — Heads-up** — send the 11 a short note saying a reset email is coming and what it is for, before the invitations. Recommended: yes; the wording is the user's. → Resolved 2026-12-11 (user, following suggestion): heads-up before the invitations; the user writes the wording.
- **D6 — Invitation pacing** — recommended: first invitation to one address the user controls (or a volunteer from the 11), check the mail and the sign-in, then the rest in one go. → Resolved 2026-12-11 (user, following suggestion): one invitation first, check mail and sign-in, then the rest. Named 2026-12-11 by the user: the first invitation goes to John Louie Marfil (marf_435@yahoo.com).
- **D7 — EZZYLifeClub (sheet ID 25)** — the name looks like a business or shared account, not a person. Include it or leave it out? Recommended: ask the user; it passes every technical check. → Resolved 2026-12-11 (user): EZZYLifeClub is a person. Include and proceed as normal.
- **D8 — Rows 5–8 and ID gaps** — no email on 5–8, excluded. IDs 9–15 and 21 are not in the sheet. Recommended: the user confirms the sheet is the full list of people to import. → Resolved 2026-12-11 (user): exclude rows without an email (IDs 5–8). IDs 9–15 and 21 were not re-asked; treat the sheet as the complete list unless the user says otherwise.

---
- **D9 — The five existing accounts** (Jane, Anwar, Charles, John Louie, Rico; from R1, 2026-12-11) are booker or vendor customers. Importing them gives each the affiliate portal and a code. Confirm each one, or drop it from the file. Note: a vendor who is also a `vendor_members` row of the referring vendor cannot earn on that vendor (Q11). Also: "Send invitation" sends these five a password-reset mail they did not ask for, so they may need a heads-up too (D5). → Partly resolved 2026-12-11 (user, following suggestion): include Jane (agentjane60) and John Louie (marf_435). Anwar, Charles and Rico stay in the file only if the vendor check returns no rows for them (`vendor_members`; query below). Otherwise drop them. **Resolved 2026-12-11 (user): include all three (Anwar, Charles, Rico) as well as Jane and John Louie. Their own vendor is excluded from their commission by the Q11 rule (F7). The CSV already holds all 11 rows.**

- **D10 — Commission rate (new, 2026-12-11)** — the sheet has no rate column, so every row takes the default (1.00% on production, R1 global). → Resolved 2026-12-11 (user, following suggestion): keep the default for all 11; change individual rates later from their page.

## Execution order

1. **R1** (👤, read-only, first) — user runs `scratchpad/r1_prod_FILLED.sql` (per-email) and the global block in the production SQL editor, then pastes both results. Not the placeholder query in §R1 (F5).
2. **Decide** D1–D8 with the result of R1. Agent reads R1 against the table below and writes the file.
2a. **Local trial** (👤, on your own machine, L1–L7 below) — the full path (dry run, import, invitation, set password, sign in) on the local stack. Must pass before P2. Touches no production data. Guide: an artifact published alongside this plan.
3. **B2, B3** (👤, read-only checks: Vercel env name, Supabase URL configuration and email template).
4. **P1 — Build the file** (🤖 agent, outside the repo): 11 rows (or fewer after D2/D7), header `name,email,code,rate`.
5. **P2 — Dry run** (👤): Affiliates → Import → choose the file → dry run (the default). Expect the verdicts R1 predicted: `new` for the no-match rows, `existing` for a non-admin account with no code. Any other verdict → stop.
6. **P3 — Import** (👤): Confirm import. Expect "N imported". Then R2 (below) → confirm N `affiliates` rows, N `import` history rows, portal `affiliate`, no `recovery_sent_at` on the new users.
7. **P4 — First invitation** (👤): Send invitation to the one address chosen in D6. Mail arrives; the link opens `affiliate.ezzy.ph`; set password; sign in; Overview. If any step fails, stop (B3 is the likely cause).
8. **P5 — The rest** (👤): Send invitation to each remaining row, or "Send to all listed" once P4 is green.
9. **Close**: record the import result and the invitation results in this plan; update the status line and the index.

**Stop rules:** any verdict other than the one predicted; any "refused"; any rollback message in the result; B2 or B3 not confirmed before P4.

## Local trial — L1–L7 (on your machine, before P2)  ⬜ TODO (L1 reset skipped, see row L1; 2026-12-11)

Purpose: prove the whole path on the local stack before production: the dry run, the import, the invitation, the password and the sign-in. Local data only.

⛔ **Safety rule:** the local Command must point at the **local** Supabase (`127.0.0.1:54321`). A local Command pointed at production has the service-role key for production and would import into it. Check the URL before L3.

| # | Who | Step | Check |
|---|---|---|---|
| L1 | 👤 | **Reset not needed (2026-12-11):** the local stack is running (`supabase_db_fbxbwnfeimzhgxpshdpa`). A reset would wipe the local test data, so it is skipped unless the user asks. Check: none of the 11 sheet emails or codes exist locally (read-only, 2026-12-11: 0 auth matches, 0 code matches for all 11) | Studio at `127.0.0.1:54323`; the affiliate portal row exists |
| L2 | 👤 | Local Command env: `PORTAL_URL_AFFILIATE=http://localhost:3003`, and the Supabase URL is local. Start Command (`npm run dev`, port 3000) and affiliate (`npm run dev`, port 3003) | ⛔ `NEXT_PUBLIC_SUPABASE_URL` is `127.0.0.1:54321` or `localhost:54321`; the invitation origin is `localhost:3003` (allowlisted in `backbone/supabase/config.toml`) |
| L3 | 👤 | Build the 11-row CSV (`name,email,code,rate`, blank rate) outside the repo | Opens as UTF-8; `Maaño` intact |
| L4 | 👤 | Command → Affiliates → Import, signed in as a seeded root account → dry run | Verdicts `new` for every row (the local DB is fresh); no write |
| L5 | 👤 | Confirm import; then re-run the same file | First run "11 imported"; re-run every row "Already imported", nothing written |
| L6 | 👤 | Send invitation to one row → open the mail at the local mail catcher `127.0.0.1:54324` → open the link → set a password (8+ characters) → sign in at `localhost:3003` | Mail arrives in the catcher only (no real person gets it); sign-in reaches Overview |
| L7 | 👤 | Compare with R2 on the local DB (Studio SQL) | N `affiliates` rows, N `import` history rows with `changed_by` NULL, `recovery_sent_at` set only for the invited row |

Stop rule: any L-check that differs from its expected result → fix it in the plan first, then repeat from L1. Do not start P2 until L1–L7 pass.

## Release
**Release: none (code).** No code, schema, Edge Function or env change is part of this plan. The only production action is the user's data import (P2–P5), through the existing Command UI. Under §12 a production data fix belongs in the production stage, which is last: here it is the only stage. There is no staging stage for this plan; see D0. Production runs only after the local trial (L1–L7) passes and B2, B3 are confirmed.

## R1 — Read-only check on production (run first)

> ⚠️ **Do not run the query below as written.** It has placeholders and checks nothing real (F5). Use `/tmp/claude-1000/s/893361844165/scratchpad/r1_prod_FILLED.sql` (per-email, real values, generated from the sheet's 11 rows). The global block below it is still correct and must be run too.

Paste the 11 rows from the sheet (the 11 rows with an email; email and code, lower and upper case as in the sheet) into the `input` list. Run in the production Supabase SQL editor. Read-only: only `select`.

```sql
with input(email, code) as (values
  ('<email from sheet ID 27>', '<code from sheet ID 27>'),
  ('<email from sheet ID 26>', '<code from sheet ID 26>'),
  ('<email from sheet ID 25>', '<code from sheet ID 25>'),
  ('<email from sheet ID 24>', '<code from sheet ID 24>'),
  ('<email from sheet ID 23>', '<code from sheet ID 23>'),
  ('<email from sheet ID 22>', '<code from sheet ID 22>'),
  ('<email from sheet ID 20>', '<code from sheet ID 20>'),
  ('<email from sheet ID 19>', '<code from sheet ID 19>'),
  ('<email from sheet ID 18>', '<code from sheet ID 18>'),
  ('<email from sheet ID 17>', '<code from sheet ID 17>'),
  ('<email from sheet ID 16>', '<code from sheet ID 16>')
),
norm as (
  select lower(trim(email)) as email,
         upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g')) as code
  from input
)
select
  n.email                                                     as input_email,
  n.code                                                      as input_code,
  (select count(*) from auth.users u where lower(u.email) = n.email)     as auth_matches,
  (select count(*) from profiles p where lower(p.email) = n.email)       as profile_matches,
  u.id                                                        as auth_id,
  u.email                                                     as auth_email_as_stored,
  u.created_at                                                as auth_created,
  u.last_sign_in_at,
  (u.encrypted_password is not null and u.encrypted_password <> '') as has_password,
  pr.status_id,
  (select string_agg(pt.name, ',') from user_portals up join portals pt on pt.id = up.portal_id
     where up.user_id = u.id)                                 as portals,
  (select string_agg(r.name, ',') from user_roles ur join roles r on r.id = ur.role_id
     where ur.user_id = u.id)                                 as roles,
  af.referral_code                                            as affiliate_code,
  (select count(*) from affiliates a2 where a2.referral_code = n.code)  as code_in_affiliates,
  (select user_id from affiliate_referral_codes c where c.referral_code = n.code) as code_owner,
  (select count(*) from affiliate_referral_codes c where c.referral_code = n.code) as code_in_registry
from norm n
left join auth.users u on lower(u.email) = n.email
left join profiles pr on pr.id = u.id
left join affiliates af on af.user_id = u.id
order by n.email;
```

**Global checks (same SQL editor, read-only):**

```sql
select 'affiliate portal id' as check, (select id::text from portals where name = 'affiliate') as value
union all select 'affiliates rows', (select count(*)::text from affiliates)
union all select 'history by source',
  (select string_agg(source || ' ' || n || ' (' || first_at::date || '→' || last_at::date || ')', '; ')
     from (select source, count(*) n, min(changed_at) first_at, max(changed_at) last_at
           from affiliate_referral_code_changes group by source) s)
union all select 'platform_fee_settings', (select to_jsonb(p)::text from platform_fee_settings p limit 1);
```

**Decision table for R1 (the agent applies this; the import's own verdict must match it):**

| R1 shows | Expected Command verdict | Action |
|---|---|---|
| no auth match, no code in use | `new` | import (P3) |
| auth match, no roles admin/root, no affiliate row, code free or owned by that same person | `existing` | import; their password stays; they sign in with it or use Forgot password |
| roles include `admin` or `root` | `refused` | drop from the file; report |
| `affiliate_code` already set (any other code) | `refused` | drop; the code change belongs on their page (D2) |
| code owned by someone else (`code_owner` set and not this user) | `refused` | drop, or the user picks a new code (D2) |
| `auth_matches` > 1, or `profile_matches` > 1, or a case-only match | — | **stop**, do not import (F2, D2) |
| `history by source` already shows `import` rows | — | the 11 may already be partly imported: check them one by one before P2 (the route skips `already`) |
| `platform_fee_settings` missing or `affiliate_default_rate_percent` not 1.00 | — | not a blocker: the rate column is blank, so the default applies. Note the value in the plan (I1) |

## R2 — After the import (P3)

```sql
select a.referral_code, u.email, pr.status_id, a.created_at, a.created_by,
       (select string_agg(pt.name, ',') from user_portals up join portals pt on pt.id = up.portal_id where up.user_id = a.user_id) as portals,
       u.recovery_sent_at,
       (select h.source || ' ' || coalesce(h.changed_by::text, 'NULL') from affiliate_referral_code_changes h
          where h.user_id = a.user_id and h.to_code = a.referral_code order by h.changed_at limit 1) as history
from affiliates a
join auth.users u on u.id = a.user_id
join profiles pr on pr.id = a.user_id
where a.created_at > now() - interval '1 day'
order by a.created_at;
```

Expect: one row per imported account, portal `affiliate`, `recovery_sent_at` NULL (no mail yet), history `import NULL`.

## Verification
- **R1 / R2:** live production read, by the user; the agent checks the output against the decision table. Not machine-verified on production by the agent.
- **B4:** done — public route check (405 on the import route).
- **P2 dry run:** live Command production; compared against R1 by the user.
- **P4:** live: mail arrives, link opens `affiliate.ezzy.ph`, password set, sign-in reaches Overview. Not verifiable from here.
- **Password and login path (§Password):** verified by reading the code. Not run end to end on production.

## Carried forward (open at close — NOT verified, NOT done)
These stay open. The plan closes on the import, not on these. Their markers are unchanged on purpose; the user closes them.
- **Affiliate confirmations (user, when they reply):** John Louie first (he may have two reset mails: his own send, then the batch). For each of the 11: mail arrived, link opened `https://affiliate.ezzy.ph`, password set, sign-in reached the Overview. Record each in a new dated note in this plan.
- **B3 — production Auth:** `https://affiliate.ezzy.ph` on the allowlist and the Site URL. Not checked. The mails were sent, so the link target is the open question. Read-only check in the Supabase dashboard, or from a received link.
- **B2 — `PORTAL_URL_AFFILIATE` on production Command:** ✅ 2026-12-27, read in Vercel (env screenshot, read only) as `https://affiliate.ezzy.ph`.
- **Share link origin:** the affiliate Overview shows a share link built from an origin. Locally it is `localhost:3001`. On production it must be the production booker or vendor origin. Not checked (F11 observation).
- **Heads-up for the 5 existing accounts** (Jane, Anwar, Charles, John Louie, Rico): they received a reset mail they did not ask for, and the heads-up (D5) was not sent first. A message from the user, if wanted.
- **Commission (I1):** off by design until the tax rate and go-live are set. Not a defect here.
- **Consent (I2):** accepted under D3 (the sheet is the record). The I2 marker is still ⬜ in this plan; the user closes it.
- **Local test data:** the 11 imported local accounts and Sofia (`SOFIATRIAL1`) remain on the local database. **User decided 2026-12-12: leave them in place; no cleanup.**
- **Outside this plan:** `john.marfil@ezzytech.ph` (code `JOHN`) on production was created by an admin on 2026-12-11; not part of this import.

## Docs
**Docs:** none needed — a one-off production data import through an existing route. No code, schema or architecture behaviour changed. The findings (F8 password hash, F9 history label `command`, F13 the batch send) are in this plan for any future import.
