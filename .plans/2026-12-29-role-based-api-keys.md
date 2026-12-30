# Role-based API keys: Public, Admin and Vendor

**Date:** 2026-12-29
**App / scope:** `api/`, `command/`, `backbone/` (approved 2026-12-29). No `booker/`, `vendor/`, `affiliate/` or mobile change.
**Status:** COMPLETE (closed 2026-12-30 on the user's decision) — release: staging ✅ · production ✅ P1–P3 (reported by the user), P4 ⏸ PARKED (another team tests the release; not run by the agent). F4 fixed in code, not yet deployed (next `command` release).
**TAOCP:** none applicable — key classification, SQL functions, routing and UI only; no sort, search, hash-table or numeric algorithm is chosen here. (The key hash lookup is the existing `Map` in `api/lib/keyCache.ts`, unchanged.)

> One-line framing: extend the existing read-only API with two more kinds of key, Admin (vendor readiness) and Vendor (one vendor's own offerings and bookings), while every existing Public key keeps working exactly as today.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend (plan-local):** B# = blocker/build item, I# = important, D# = decision, F# = finding, R# = pre-check, S# = staging release step, P# = production release step. Cross-plan references are qualified by app (e.g. "command B4").

**Settled by the user (2026-12-29, Q1–Q9 "all recommended"):**
- Q1: `api_keys.key_type` (`public` | `admin` | `vendor`) plus nullable `vendor_id`; `scope` stays `'read'`.
- Q2: a Vendor key is bound to one vendor chosen in Command, and is refused when that vendor is not `active`.
- Q3: every key type is read-only in v1; writes are a later plan (D19).
- Q4: Admin readiness fields — `status`, `kyc_status`, `has_offering`, `has_active_payout`, `active_offerings`, `has_availability`, `is_bookable`, `blockers[]`. No documents, identity, bank or payout account details.
- Q5: every existing key becomes `public`. No key is upgraded automatically.
- Q6: admin and root create and revoke Public and Vendor keys; only root creates or revokes Admin keys.
- Q7: Admin and Vendor answers are `private, no-store` and never reach the shared CDN.
- Q8: a Vendor sees booking date/time, offering, quantity, status, price paid and created date. No booker name, email, phone or documents.
- Q9: new paths `/v1/admin/vendors`, `/v1/admin/vendors/{id}`, `/v1/vendor/offerings`, `/v1/vendor/bookings`. Existing `/v1` paths unchanged. A key of the wrong type gets `403`.

---

## ▶ RESUME HERE (updated 2026-12-30)
- **Done so far:** planning and decisions Q1–Q9; R1, R2; B1–B5; I2, I3; L1 (8/8 local); staging S1–S5 (S5 closed by the user's decision with two checks not run: Jun's non-root view and the pending-vendor refusal); production P1–P3 reported done by the user (I have not seen their results).
- **Live where:** local — migration applied, L1 passed · staging — migration, `api`, `command` deployed; S4 checks passed · production — migration applied and `api` then `command` promoted (user-reported); one new Public key created by the user (not checked by me); whether the old production keys were deleted is not yet reported.
- **Next:** P4 is parked for another team's test; it unblocks when they send their result. F4 (revoke dialog wording) needs the user's decision. The admin error on Command's API Keys page (ceo@ezzy.ph) is open: the access checks and policy pass, so it is a page render error. Next step is the browser console error, or a reload after promotion (stale tab). Then write the closing `**Docs:**` line (docs already in the committed api and root commits).
- **Watch out for:** no Admin or Vendor key on production until P4 passes. Do not close F1–F4 or D3 without the user. The plan is not COMPLETE while P4 is parked.

---

## PRE-CHECKS (read-only, before B1)
### R1 — Confirm the current key labels  ✅ DONE (2026-12-29)
**File:** Command → Settings → API Keys (read by the user from a screenshot).
Two keys are listed, both read only: "Ezzy Web testing" (active, created 29 Dec 2026 by Joshua) and "Production check (temporary)" (revoked 27 Dec 2026). Both classified `public` under Q5. Open question for the user: the screenshot does not show which environment this Command instance points at, so confirm the "Ezzy Web testing" key is the one intended (staging or production).

### R2 — Confirm local baseline  ✅ DONE (2026-12-29)
`api`: `npm test` → 34 tests, 34 pass, 0 fail; `npx tsc --noEmit` → no output (clean). `command`: `npm test` → 367 tests, 367 pass, 0 fail; `npx tsc --noEmit` → no output (clean). Verified by running the commands; the shell wrapper did not capture the tsc exit code, so "clean" rests on empty output. `backbone` SQL suite not run (needs the local database; the user runs it per core rules).

---

## BLOCKERS
### B1 — Backbone: key types, vendor binding, new read functions  ✅ DONE (2026-12-29, local)
**Verified:** the user applied `backbone/supabase/migrations/20261229000001_api_key_types.sql` to local. Then `psql -h localhost -p 54322 -U postgres -f backbone/supabase/tests/api_key_types_test.sql` ran with `ON_ERROR_STOP=1`: all 8 cases PASS, exit code 0, rolled back. Local only. Not yet run on staging or production.
**Not covered by the test:** a vendor with an active payout method or a schedule, booking rows in the answer, and equality with `vendor_account_completion` (L1 manual checks).
**Deviation from the plan (decided while writing):** the Admin readiness rule does not reuse `vendor_account_completion`. Its `where` clause returns no row unless an authenticated Command admin or the vendor's own admin is calling, and these functions run as owner. The two `exists` checks are repeated in `api_vendor_readiness()`. Equality with the view is checked by hand as a Command admin (test header, L1).
**Deviation from D2 wording, to confirm:** with neither date given, the default window is the last 90 days, which excludes future bookings. A vendor's external site would usually need upcoming bookings; passing `from` returns them.
**Change:**
1. `api_keys`: add `key_type text not null default 'public' check (key_type in ('public','admin','vendor'))` and `vendor_id uuid null references public.vendors(id) on delete restrict`. Check: `(key_type = 'vendor') = (vendor_id is not null)`. Index on `vendor_id`. Existing rows become `public` (Q5).
2. `api_active_keys()`: return `key_type`, `vendor_id`, and `vendor_active` (true when the vendor's status is `active`; always true for non-vendor keys). Keep the same `NULL`-without-secret rule. The old `api_key_lookup` stays untouched (follow-up plan drops it).
3. New `security definer` functions, each returning `NULL` without the database secret (same `is_public_api_caller()` gate, same grant pattern as `20261220000001`):
   - `api_admin_vendors(p_status, p_kyc, p_limit, p_offset)` — list of vendors with the Q4 fields. Derived from `vendors`, `statuses`, `vendor_kyc`, `vendor_account_completion`, `offerings`, `schedules`. `blockers[]` is built in SQL, in one place.
   - `api_admin_vendor(p_vendor_id)` — one vendor, same fields.
   - `api_vendor_offerings(p_vendor_id)` — that vendor's offerings only (active and inactive, with `is_active`).
   - `api_vendor_bookings(p_vendor_id, p_from, p_to, p_limit, p_offset)` — Q8 fields only. `p_vendor_id` is always supplied by the API from the key, never from the URL.
4. Table grants: none new on tables. `revoke all` on the new functions from `public, anon, authenticated`; `grant execute` to `anon, service_role` as the existing pattern does (secret-gated).
5. The `api_keys` check on `scope` stays `in ('read')`.

**Blast radius (approval gate, §8):**
- Data: one column with a default, one nullable column; no row rewritten. Existing rows become `public`.
- Lock: brief `ALTER TABLE api_keys` (small table, a handful of rows).
- Downstream: the old API keeps working (it ignores new fields); the old Command ignores them too.
- Reversibility: drop the functions, the two columns and the check. Keys created as `admin` or `vendor` would lose their meaning, so do not create them before a rollback.

**Fix approach:** one migration file, then a rollback-tested SQL test in the style of `public_api_rpc_test.sql`: the four functions with and without the secret, a Vendor key whose vendor is suspended (`vendor_active = false`), a Vendor's offerings never include another vendor's rows, the 60-row cap on pages, and the check constraint refusing a `vendor` key without a vendor.

### B2 — API: key type on the party, per-path authorisation, ✅ DONE (2026-12-29, L1.5, L1.6, L1.8 on local)
**Done:** `api/lib/keyCache.ts` (party carries `keyType`, `vendorId`; a vendor key with `vendor_active: false` is left out of the list, so refused like a revoked key), `api/lib/access.ts` (new: path → allowed types), `api/lib/party.ts` (new: the vendor id travels as a header the proxy sets, after deleting any the client sent), `api/proxy.ts` (key check → endpoint check → type check → 403; `key_type` in the log line). Unit tests: `access.test.ts`, `party.test.ts`, `keyCache.test.ts`. **Verified:** unit tests; live on local in L1: Public, Admin and Vendor keys refused on the wrong paths (403), a spoofed vendor header ignored, a suspended vendor's key refused (401) and restored on reinstate.
**Files:** `api/lib/keyCache.ts:26,29,67` (`Party` and `ActiveKeys` gain `type` and `vendorId`; `vendorActive` is checked here); `api/proxy.ts:17–40` (after the key check, look the path up in a table of allowed types); `api/lib/params.ts:20` (the `ENDPOINT` regex gains the four new paths); `api/lib/respond.ts` (a new `forbidden()` returning `403` with `no-store`).
**Change:**
- A path → allowed-types table: the four existing paths allow `public`, `admin` and `vendor` (they are a superset of public data; see D1). `/v1/admin/*` allows `admin` only. `/v1/vendor/*` allows `vendor` only. A wrong type gets `403 forbidden`, with no detail about the vendor.
- A Vendor key whose vendor is not active is refused as `401` (the same as a revoked key), not `403`, so a suspended vendor's key looks the same as any dead key.
- The party's `vendorId` is the only source of the vendor id for `/v1/vendor/*`. The URL has no vendor id on the Vendor paths.
- Logging: `api_call` records `party_id`, `party` and `key_type`; never the key, its hash, or the vendor's private fields.

**Reuse:** `checkKey`, `KeyList`, `callFunction` unchanged in shape.

### B3 — API: new endpoints and private responses  ✅ DONE (2026-12-29, L1 live checks, docs, check.php)
**Done:** routes `api/app/v1/admin/vendors/route.ts`, `api/app/v1/admin/vendors/[id]/route.ts`, `api/app/v1/vendor/offerings/route.ts`, `api/app/v1/vendor/bookings/route.ts`; services `api/services/adminCatalogue.service.ts`, `api/services/vendorAccount.service.ts`; `respond.ts` (`privateOk`, `privateNotFound`, `forbidden`); `params.ts` (`parseAdminVendorQuery`, `parseVendorBookingsQuery`, `isRealIsoDate`, endpoint pattern). The four public routes are untouched. Unit tests pass (62/62), type-check and lint clean. **Live checks:** passed in L1 (L1.5, L1.7, L1.8). **Docs (2026-12-29):** `api/README.md` documents the Admin and Vendor endpoints, the key types, and the 401/403 rules; `api/docs/php-guide.md` gained the key-scope note and a 403 row; `wordpress-developer-guide.html` confirmed, no change. **check.php (2026-12-29):** run in the existing local `php:8.3-cli` image against the local api (host-gateway address): `plain` 17/17 on three runs, `wp` 17/17. The bad-secret checks were skipped (no instance with a wrong database secret; `EZZY_BAD_SECRET_BASE` unset). No change to check.php or the example clients was needed. The first two attempts used `127.0.0.1` from inside the container, which could not connect; that was a harness fault, not an API one.
**Files:** new `api/app/v1/admin/vendors/route.ts`, `api/app/v1/admin/vendors/[id]/route.ts`, `api/app/v1/vendor/offerings/route.ts`, `api/app/v1/vendor/bookings/route.ts`; new `api/services/adminCatalogue.service.ts` and `api/services/vendorAccount.service.ts` (wrapping the B1 functions, the same `Result<T>` shape as `publicCatalogue.service.ts`); `api/lib/respond.ts` gains `privateOk(data, meta?)` with `Cache-Control: private, no-store` and no `Vercel-CDN-Cache-Control` (Q7).
**Change:**
- Admin list: `status`, `kyc_status` filters; `limit` 25/50/100 and `page` reuse `parseVendorQuery`'s rules, with the same unknown-parameter refusal.
- Vendor bookings: `from` and `to` (ISO dates, optional, see D2), `limit`, `page`. Unknown parameters refused.
- Errors use the existing `{ error: { code, message } }` shape and never carry database text.
- The existing four routes are not edited. Their `ok()` cache headers stay as they are.

**Reuse:** `respond.ts` `badRequest`, `unauthorized`, `unavailable`, `notFound`; `params.ts` `parseId`, `parseNoQuery`.

### B4 — Command: create a key by type, with a vendor picker  ✅ DONE (2026-12-29, local)
**Done:** `command/lib/apiKeyRequest.ts` (new, browser-safe: the type rules, the Create button rule, the Revoke rule), `command/app/api/api-keys/route.ts` (POST validates by type, Admin needs root, a vendor must be active server-side, inserts `key_type` and `vendor_id`), `command/services/apiKeys.service.ts` (`createApiKey(label, keyType, vendorId)`, `listActiveVendorsForKeys()`), hook and modal (type choice; vendor picker when Vendor; Admin option only for root). Unit tests: `lib/apiKeyRequest.test.ts` (9 cases). Command suite 376/376, tsc and eslint clean. **Visual check (2026-12-29, local, seeded root account):** list, create dialog (Public, Admin, Vendor with picker of 14 active vendors) checked in light and dark; the legend spacing was fixed in `CreateApiKeyModal.module.css` (`.legend`) and re-checked. Cancel only. **Checks:** live create and non-root refusal (L1.1, L1.3). Server refusal for a vendor that is not active: as root, a Vendor key for a pending vendor → 400 "That vendor isn't active, so it can't have a key.", no row created (2026-12-29; the vendor was pending, not suspended, because suspending it would change seeded data; the route's check is the same status test). The route itself has no unit test (it needs database mocks); its rules are tested through `parseCreateKeyBody`.
**Files:** `command/app/api/api-keys/route.ts:31–50` (POST), `command/components/settings/ApiKeysSettingsPage/CreateApiKeyModal.tsx`, `useApiKeysSettingsPage.ts`, `command/services/apiKeys.service.ts` (`createApiKey` gains `keyType`, `vendorId`).
**Change:**
- The modal gets a type selector (Public, Admin, Vendor) with one plain sentence under each. Choosing Vendor shows a picker of **active vendors** (name only). The picker loads through the signed-in client, so vendor RLS decides who appears.
- Server (`route.ts`): `keyType` must be one of the three; `vendorId` is required exactly when the type is `vendor`; the vendor must be `active` (checked server-side, not just by the picker). An Admin key requires **root**: `verifyCommandCaller()` returns `isRoot`, and a non-root admin gets `403` with a clear message.
- The `insert` adds `key_type` and `vendor_id`. The key, hash and prefix rules in `apiKeyMaterial.ts` do not change. The "shown once" rule and the no-logging test stay.
- The modal's copy keeps the rule that a key works only in its environment, and says a Vendor key stops working if its vendor is suspended.

**Reuse:** `verifyCommandCaller` (`command/lib/commandAuth.server`), `normaliseApiKeyLabel`, `ApiKeyCreatedModal`.

### B5 — Command: list shows type and vendor; revoke rules  ✅ DONE (2026-12-29, local)
**Done:** the list reads `key_type` and the vendor's name (`services/apiKeys.service.ts`), shows the type and vendor where the fixed "Read only" label was (`ApiKeysSettingsPage.tsx`); the Revoke button is hidden on Admin keys for non-root (UI only); PATCH refuses an Admin key for non-root with 403 (`route.ts`). Unit tests cover `canRevokeKey`. **Visual check (2026-12-29, light and dark):** the list shows each key's type; the existing seeded keys are all Public and revoked, so the vendor-name line was not seen on screen. Revoke for Admin keys (hidden for non-root) was not seen, because the seeded account is root. **Checks (2026-12-29, local):** the non-root Admin hiding and refusal (L1.2, L1.4) pass. Root revoked the `L1 Admin` test key from its row in the UI: the dialog confirmed, PATCH 200 (after a cold compile), SQL `revoked_at` set. The API then refused that key: 401 straight away and after about 75 s. The Public key still answered 200.
**Files:** `command/services/apiKeys.service.ts:10–54` (`ApiKeyRow` gains `keyType`, `vendorName`; select adds `key_type` and `vendor:vendors!api_keys_vendor_id_fkey(name)`); `command/app/api/api-keys/route.ts:53–71` (PATCH: an Admin key may be revoked only by root); `ApiKeysSettingsPage.tsx` (a type column replacing the static "Read only" label, and the vendor's name under a Vendor key).
**Change:**
- The list shows type, vendor name for Vendor keys, and the existing prefix, creator and revoker columns.
- PATCH on an `admin` key by a non-root caller returns `403`. Revocation stays final (existing trigger).
- The read path (RLS: admin or root, `20261228000001`) does not change.

---

## IMPORTANT
### I1 — Existing keys classified as `public`  ✅ DONE (2026-12-30)
**File:** `backbone/.../20261229000001_api_key_types.sql` (default), confirmed against R1.
Q5 decided the classification. The user confirmed the R1 label list before the migration was applied. Any label that is not a public read-only consumer is reported, and the migration does not change. There is no automatic upgrade to `admin` or `vendor`.
Verified: the migration is applied on local and production (production reported by the user, 2026-12-29), and the SQL test passed 9 of 9 on local. The existing key-classification check on production has not been run by me.

### I2 — Tests  ✅ DONE (2026-12-29)
**Done (2026-12-29):**
- **api:** the cases in this item were already in the suite from B2/B3 (`keyCache.test.ts`: a suspended vendor's key refused; `access.test.ts`: public keys refused on admin paths; `scope.test.ts`: no vendor id from the URL on `/v1/vendor/*`, and private answers are `no-store`; `params.test.ts`: the new paths, unknown and repeated parameters). No new api test was needed. Suite 62/62.
- **command:** `lib/apiKeyMaterial.test.ts` gained one source test: a vendor key is made only for an active vendor (`statuses.name = 'active'`, refused with 400). Vendor-required and admin-needs-root rules were already in `lib/apiKeyRequest.test.ts`. Suite 377/377; tsc clean. The live refusal was checked in B4 (400, no row).
- **SQL:** added case 9 to the existing `backbone/supabase/tests/api_key_types_test.sql` (the plan named a new file, `api_key_types_rpc_test.sql`; extending the existing one avoids a duplicate). Run locally in a rolled-back transaction: 9 of 9 PASS, exit 0. Note: the plan said a 60-row cap; the functions clamp pages to 1–100, and the test checks that clamp. With about 27 vendors the 100 cap itself is never reached, so the test shows the row count matches `least(total, 100)`, not the cap at work.
- **Regression:** the four public endpoints, plus a filtered list, were compared between the api at git `HEAD` (before this work, run on port 3005 from a `git archive` copy) and the current code (port 3004), with the same Public key. All five answers are byte-identical, with identical `cache-control`, `vercel-cdn-cache-control`, `content-type` and `cache-tag` headers.
- **Not covered by unit tests:** the route handlers need database mocks, which this project avoids; their rules are covered by the source tests and by the live checks in L1 and B4/B5.
- `api/lib/keyCache.test.ts`: `type` and `vendorId` carried; a suspended Vendor key refused; `public` key on an admin path refused; `vendor` key on a `/v1/vendor` path with another vendor's id in the URL still sees only its own vendor (the id is never read from the URL).
- `api/lib/scope.test.ts`: keep the source rules; add "no route reads a vendor id from the URL on `/v1/vendor/*`" and "every `privateOk` response is `no-store`".
- `api/lib/params.test.ts`: the new paths and parameters, including the unknown-parameter and duplicate refusals.
- `command`: `apiKeyMaterial.test.ts` extended; new route test for: vendor required only for `vendor`; admin key refused for non-root; inactive vendor refused; no `console` call in the route (existing rule).
- SQL: `backbone/supabase/tests/api_key_types_rpc_test.sql`, rolled back, local only (B1).
- Regression: the existing four endpoints' outputs unchanged for a Public key (compare to the pre-change responses from the local API).
- Machine-verifiable: all of the above. Needs live environment: S4 and P4 checks.

### I3 — Docs  ✅ DONE (2026-12-29)
**Done (2026-12-29):** `architecture/schema.md` (migration row `20261229000001`; `api_keys.key_type` and `vendor_id` in the table), `architecture/auth-and-roles.md` (key types, the `api_active_keys` output, what each key type reads), `architecture/portals.md` (the Command API Keys tab: types, vendor picker, root-only Admin; the API portal: admin and vendor endpoints). `api/README.md` and `api/docs/php-guide.md` were done under B3; `wordpress-developer-guide.html` confirmed unchanged. Plan F2 (`scope` unused) is noted in the schema table.
**Files:** `architecture/auth-and-roles.md` (the API keys section, currently lines ~801–830), `architecture/schema.md` (the `api_keys` table, ~line 1596), `architecture/portals.md` (Command API Keys tab), `api/README.md`, `api/docs/php-guide.md` (note that Public keys are unaffected), `api/docs/wordpress-developer-guide.html` (no change needed, only confirm).

### F1 — Anon-callable functions return data by UUID  (finding, not in scope)  ⬜ TODO — user to decide
**File:** `backbone/.../20261117000001_public_offering_rpc.sql` (`get_public_offering`), `20261129000001_public_vendor_offerings_rpc.sql` (`get_public_vendor_offerings`).
Both are executable by `anon` with no key. Anyone who knows a vendor UUID can read that vendor's active offerings, name, city and province. This is documented as intended for shared links (`architecture/auth-and-roles.md:874`), but it means the Vendor key's protection is not the only route to a vendor's offerings. Not changed by this plan. Raised for a separate decision.

### F2 — The API's `scope` field is unused  (finding)  ⬜ TODO
`api/lib/keyCache.ts:26` carries `scope`, and no route reads it. After this plan the type decides access, and `scope` stays `'read'`. Recommend a later cleanup that either removes `scope` or enforces it, as a follow-up.

### F4 — Revoke dialog copy is wrong for Admin and Vendor keys  (finding, found in S5 2026-12-29)  ✅ DONE in code (2026-12-30), not yet deployed — the fix reaches staging and production only with the next `command` release
Command's `DeleteConfirmModal` says for every key type: "their pages that use Ezzy data may go blank". That is a Public-key consequence. An Admin or Vendor key feeds no pages, so it reads as a false warning. Seen on staging for the Public key "Guide check (staging)" (screenshot `s5-revoke-dialog.png`, cancelled, not revoked). Fix direction: type-specific copy in the modal; the shared component belongs to the key page only.

### F3 — `booker_id NOT NULL` blocks external bookings  (finding, deferred)  ⏸ PARKED (2026-12-29) — write-access plan
`backbone/.../20260507000004_bookings.sql:22` makes `bookings.booker_id` a required profile reference, and `check_booking_placement()` (`20261204000002`) checks overlap by booker. A vendor's own website booking has no natural booker row. Unblock: the write-access plan (D19), which settles how an external booking is represented. Not needed for this plan, because Vendor keys are read-only (Q3).

---

## DECISIONS
- Q1–Q9 → settled 2026-12-29 (see the top of this plan).
- D1: may Admin and Vendor keys call the four existing public paths? → **Yes** (resolved 2026-12-29, user accepted recommendation) — they are a superset of public data.
- D2: Vendor bookings date filter → **`from` and `to` optional ISO dates; `to` at most 366 days after `from`; with neither, the most recent 90 days by `booked_date`** (resolved 2026-12-29, user accepted recommendation).
- OPEN D3: the post-deploy check on staging (S5) needs a tool. `/sim-manual-test` is described as local-only (its skill says "Local environment only"). Options: (a) the user runs the L1 checklist by hand on staging, with screenshots; (b) extend `/sim-manual-test` to staging, a change to that skill that needs your approval. **Recommend (a)** for this plan, and decide (b) separately. Blocks S5 only, not B1–B5 or L1.

---

## DEFERRED / COSMETIC
- Write access for Vendor keys, booking creation and the double-booking strategy — a later plan (D19; F3).
- Dropping `api_key_lookup` — a follow-up plan with its own staging and production pass (already listed in `.plans/2026-12-11-public-api-app.md`).
- Per-key "last used" tracking and key expiry — out of scope (unchanged from the public plan).
- F2 cleanup of `scope` — a later tidy-up.

---

## Execution order
1. R1, R2 (pre-checks, read only). I1 gate: user confirms the label list.
2. D1, D2 decided by the user.
3. B1 locally → `supabase db reset` is **not** run; the user applies the migration to local, and the SQL test runs there (per core rules, the user applies migrations).
4. B2, B3 in `api/` against the local database; I2 `api` tests.
5. B4, B5 in `command/`; I2 `command` tests.
6. I3 docs.
7. L1 local manual check (`/sim-manual-test`, PLAN mode, this plan's local stage). Must pass before any staging step.
8. Staging release S1–S4, then S5 post-deploy manual check (see D3).
9. Production release — last.

Manual checks: L1 runs locally before any staging step; S5 repeats the same checklist on staging after deploy (tool per D3).

Coupling: B1 must ship before B2/B3 (the API calls the new functions) and before B4/B5 (the Command insert writes `key_type`). B2/B3 must be live before any Admin or Vendor key is created (see RESUME HERE).

## Release (§12)
### Local (before staging)
| # | Who | Step | Check |
|---|---|---|---|
| L1 | 🤖 (run) + 👤 (migration applied) | `/sim-manual-test` in PLAN mode on the local stack (`api` on local, `command` on local): create a Public, Admin (root) and Vendor key; try an Admin key as a non-root admin; try a Vendor key on another vendor's id; suspend a test vendor and check its key is refused; check the four existing endpoints answer as before | ⛔ all checks pass, screenshots and SQL evidence recorded in the plan |

⛔ **L1 passes before any staging step.** Local only: `/sim-manual-test` is a local-environment skill.

**L1 run (2026-12-29, local; api on :3004, command on :3300; signed in as seeded root, and as seeded admin Jun in a separate headless context). Result: ✅ 8 of 8 checks passed (L1.6 run 2026-12-29 after your go-ahead).**
| # | Check | Result | Evidence |
|---|---|---|---|
| L1.1 | Create Public, Admin (root) and Vendor keys in Command | ✅ 2026-12-29 | SQL: `L1 Public` public; `L1 Admin` admin; `L1 Vendor` vendor → Ridgeview Guesthouse; screenshots `l1-form-*.png`, `l1-list-after-*.png` |
| L1.2 | Admin key as non-root admin: UI hides Admin option and Revoke | ✅ 2026-12-29 | Jun: Admin option count 0; 3 Revoke buttons for 4 active keys (none on `L1 Admin`); `shots/l1-jun-keys.png` |
| L1.3 | Non-root creates an Admin key (server) | ✅ 2026-12-29 | POST as Jun → 403 "Only root can create an Admin API key."; no row created |
| L1.4 | Non-root revokes an Admin key (server) | ✅ 2026-12-29 | PATCH as Jun → 403 "Only root can revoke an Admin API key."; SQL: `L1 Admin` still active |
| L1.5 | Vendor key cannot reach another vendor's data | ✅ 2026-12-29 | Spoofed `x-api-vendor-id` (Citywide) → body identical to plain call; returned offerings are Ridgeview's (`Court-side Cabana`, `Overnight Loft Room`, checked against SQL); `?vendor_id=` → 400 |
| L1.6 | Suspend a test vendor; its key is refused within about a minute | ✅ 2026-12-29 | Ridgeview Guesthouse (active, KYC approved) suspended from its Vendors card: SQL `active → suspended` 19:07:58. Vendor key → 401 on `/v1/vendor/offerings`, `/bookings`, `/v1/stats` (first call and after ~70 s); Public key still 200. Reinstated from the card: SQL `suspended → active` 19:09:52; vendor key 200 again after ~70 s. Screenshots `l1-6-*.png`. The first call already refused, so the 60 s window was not timed separately |
| L1.7 | Existing public endpoints answer as before with a Public key | ✅ 2026-12-29 | `/v1/stats`, `/v1/vendors`, `/v1/vendors/{id}/offerings`, `/v1/offerings/{id}` → 200; no key → 401 |
| L1.8 | Scope by key type on the path | ✅ 2026-12-29 | Public on `/v1/admin/vendors` and `/v1/vendor/offerings` → 403; Admin on `/v1/admin/vendors` → 200 (`private, no-store`); Admin on vendor path → 403; Vendor on `/v1/vendor/offerings` and `/bookings` → 200 (`private, no-store`); public paths answer `public, max-age=0` with CDN `max-age=300` |

**Findings:** none. A duplicate `L1 Vendor` key was created by an interrupted background run (same bound vendor, both active). It is test data; the database has one more active key than the labels suggest.

**Test data left (local, not deleted):** keys `L1 Public`, `L1 Admin`, and two `L1 Vendor` (both active). Their raw values are in `/tmp/claude-1000/sim/*.key` (scratch, not the workspace). Nothing else was changed: the probe POST and PATCH created and revoked nothing.

**Stopped:** Command on :3300 and api on :3004 (both started by this run). Port 3000 (yours) was left alone. The headed Chromium window is still open and signed in as root.

**Still open:** B5's root revoke (S4 covers it); the api docs for B3; I2 and I3. The vendor status log now has two extra rows for Ridgeview (suspend and reinstate). Those are audit rows and cannot be removed.

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | `supabase migration list --linked`, then `supabase db push` (linked = staging) | ✅ DONE (2026-12-29, reported by user). ⛔ only `20261229000001` pending |
| S2 | 👤 | Deploy `api` to staging (`staging-ezzyapi.ezzy.ph`) | ✅ DONE (2026-12-29, reported by user). ⛔ `/v1/vendor/offerings` answers `401` to a made-up key, `403` to a Public key |
| S3 | 👤 | Deploy `command` to staging | ✅ DONE (2026-12-29, reported by user). ⛔ Settings → API Keys shows the type column (seen in S4 read) |
| S4 | 👤 + 🤖 | Staging checks: create one Public, one Admin (root), one Vendor key on staging; Public key still reads `/v1/vendors` unchanged; Vendor key reads only its own vendor's data; suspend a test vendor and its key stops working within about a minute; revoke each key | ⛔ all green. ✅ DONE (2026-12-29, staging): all checks passed; the reinstate step was unblocked as below. Evidence: root signed in to staging Command; keys `S4 Public`, `S4 Admin`, `S4 Vendor` (bound to Ezzy Clinic Test) created; Public `/v1/vendors` 200, Admin `/v1/admin/vendors` 200, Admin on vendor path 403, Public on admin and vendor paths 403, no key 401, Vendor `/v1/vendor/offerings` 200 with the same offering ids as the vendor's public list. Ezzy Clinic Test suspended 02:31 UTC: Vendor key 401 within 5 s. Reinstate was blocked: the vendor's KYC was "awaiting review", so Command disables Reinstate. On your go-ahead I approved the KYC packet of Ezzy Clinic Test on staging (02:53 UTC), then reinstated it (row Active). A fresh Vendor key `S4 Vendor 2` then returned 200 for offerings (same ids as the public list) and for bookings, and 401 with no key. It was revoked at 02:54 UTC and refused within 40 s. Revoked 02:46–02:47 UTC: all three keys 401 within 2 s. Keys remain as revoked records. The plan's "deleted after S5" needs a fresh set for S5 instead. |
| S5 | 👤 + 🤖 | Post-deploy manual walkthrough on staging, repeating the L1 checklist against the deployed `api` and `command` (see D3 for the tool) | ⛔ all checks pass. ✅ CLOSED (2026-12-29) by the user's decision to go ahead with two checks not run (listed below). Short visual pass only. ✅ Create dialog light and dark (screenshots `s5-create-light.png`, `s5-create-dark.png` in `/tmp/sim-manual-test/shots/`; dark via the app's own `dark` class). ✅ Revoke dialog read, cancelled: wording finding F4. ⏸ NOT RUN, accepted by the user (2026-12-29): non-root admin view (Jun); no password available to me in this session. Local runs already showed the Admin option hidden and the server refusing a non-root call (B4/B5). ⏸ NOT RUN, accepted by the user (2026-12-29): pending-vendor refusal on staging; the picker lists active vendors only. Checked on local (B4: 400, no row). |

⛔ **Staging fully green before anything touches production.** Staging keys are deleted after S5.

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: `supabase migration list --project-ref <prod>` | ✅ DONE (2026-12-29, reported by user; result not seen by me). ⛔ prod = staging minus `20261229000001` |
| P2 | 👤 | `supabase db push --project-ref <prod>` | ✅ DONE (2026-12-29, reported by user; the migration ran). ⛔ same checks as S1. Not yet verified by me: the migration list on prod. |
| P3 | 👤 | Vercel **Promote** the tested staging deployments: `api`, then `command` | ✅ DONE (2026-12-29, reported by user: `api` first, then `command`; not checked by me) |
| P4 | 👤 + 🤖 | Production checks: Public key reads unchanged; Command lists existing keys as Public; no Admin or Vendor key created until the checks pass | ⏸ PARKED (2026-12-29), by the user's decision: production checks are not run by the agent. A separate team will test the release. Unblock: their test result, sent to the plan. Keys: the user has created one new production Public key and will not revoke it for now. Whether the old production keys were deleted, and whether P3 (promote) is done, is not yet reported. |

**Safe-pause table:**
| State | Safe? | Recovery |
|---|---|---|
| DB migrated, `api` and `command` old | ✅ new columns default to `public`; old code ignores them | — |
| DB migrated, `api` new, `command` old | ✅ old Command only creates `public` keys | — |
| `command` new creates Vendor or Admin keys, `api` old | ⛔ an old API treats a Vendor key as Public | Do not create Admin/Vendor keys until P3 is done; revoke any created early |
| DB rolled back while Admin/Vendor keys exist | ⛔ their meaning is lost | Revoke all Admin/Vendor keys first |

## Verification
- Machine-verifiable (B1–B5, I2): SQL test (local), `api` and `command` unit tests, type-check, lint.
- Needs a live environment: S4 and P4 (real keys, real vendor states, CDN headers on staging and production).

## Docs
**Docs:** `architecture/schema.md`, `architecture/auth-and-roles.md`, `architecture/portals.md` (root repo, committed in `42449ad`); `api/README.md`, `api/docs/php-guide.md` (api repo, committed in `d80ab91`); `api/AGENTS.md` (api repo, updated 2026-12-30 to eight routes and the four new functions; not yet committed). F4 is a dialog wording change in `command/lib/apiKeyRequest.ts`, so no architecture change.
