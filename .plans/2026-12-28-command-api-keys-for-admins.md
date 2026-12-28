# Let admins create and revoke API keys in Command

**Date:** 2026-12-28
**App / scope:** `command/` (API Keys route, Settings tab, one `lib/` helper and its test) and `backbone/` (one new RLS migration on `api_keys`). ⚠️ **Cross-app and RLS: approval gate.** No `booker/`, `vendor/`, `affiliate/`, `api/` or mobile change.
**Status:** COMPLETE (closed 2026-12-28 by the user; L3.2 and P5 parked, F1 open as a follow-up) — release: staging ✅ · production ✅ (P5 ⏸ parked)
**TAOCP:** none applicable — RLS, route and UI work only. (The optional helper in I2 is a role check, not an algorithm.)

> One-line framing: admins get the same API Keys privilege as root (create and revoke), with keys still read-only for the API app, and no change to who can read the key list outside Command.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend (plan-local):** B# = Blocker (code or RLS change that must ship), I# = Important (docs, tests), D# = Decision, F# = Finding, S# / P# = staging / production release step. 🤖 = agent, 👤 = user. Qualify cross-plan refs by app (e.g. "command D18").

---

## ▶ RESUME HERE (plan closed 2026-12-28)
- **Done:** everything except the parked items below. Local, staging and production are live with migration `20261228000001` and the Command code.
- **Live where:** local ✅ · staging ✅ (L1, L2, L3.1, L4) · production ✅ (P1–P4 reported by the user, not verified by the agent).
- **Still open:** L3.2 ⏸ (no session possible for a non-privileged command user). P5 ⏸ (no admin on production the user can sign in as). F1 ⬜ (first sign-in refusal for jun, not reproduced). None of these is closed here.
- **Next session:** nothing left to execute in this plan. L3.2, P5 and F1 are for the user to decide; any follow-up work goes in a new plan.
- **Watch out for:** test keys `L1-admin-test` and `L2-root-test` remain as revoked rows on local and staging. D18 and migration `20261220000001` are history and must not be edited. Migrations are applied by the user, never by the agent. Seed and other passwords must not be written into any file.

---

## DECISIONS
- D1 — Admins get the same API Keys privilege as root: create and revoke → **Approved (2026-12-28, user, recorded as D23)**. Keys stay read-only for the API app (D19). Revoke is not limited to the creator, so an admin can revoke a key that root created; this follows from "same privilege".
- D18 — Root only → **Superseded by D1 / D23 (2026-12-28).** Kept as record; not edited.
- D2 — add `architecture/overview.md:48` to the docs list → **yes** (resolved 2026-12-28, user approved the recommendation). Done in I1.
- D3 — test approach for the route → **helper plus tests** (resolved 2026-12-28, user approved the recommendation), **amended 2026-12-28 during execution:** no new helper. Reason: `verifyCommandCaller` (`command/lib/commandAuth.server.ts:62-70`) already admits only `PRIVILEGED_ROLES` (admin, root), and `lib/userAccess.test.ts` already pins that list. A helper would duplicate the check. Instead, the route's source guard in `lib/apiKeyMaterial.test.ts` now asserts the new rule (refuse when `verifyCommandCaller` returns nothing, before anything else). Its old `isRoot` assertion failed on purpose. The role check itself is not unit-tested; it is covered by the live checks L1–L3.

## BLOCKERS
### B1 — New RLS migration: admin or root can read `api_keys`  ✅ DONE (local 2026-12-28; staging S1 and production P2 applied by the user). Local verified by read-only `pg_policies` query (new policy present, old one gone) and by L1.3 (admin reads the list). Staging verified by read-only `pg_policies` after the re-run.
**File:** `backbone/supabase/migrations/20261228000001_api_keys_admin_read.sql` (new; timestamp after `20261222000001`)
**SQL (as approved and written):**
```sql
-- Command admins and root read the key list (D23, superseding D18). Writes stay in Command's route.
drop policy "command root reads api keys" on public.api_keys;

create policy "command admin or root reads api keys"
  on public.api_keys for select
  to authenticated
  using (
    public.is_active()
    and public.is_portal_member('command')
    and (public.has_role('admin') or public.has_role('root'))
  );
```
**Approval gate, two reasons:** RLS policy change, and `DROP POLICY` is destructive SQL under core-rules "Ask Before". Undo: a further migration that drops this policy and recreates the root-only one from `20261220000001:190-194`.
**Gap:** `20261220000001_public_api.sql:190-194` has `create policy "command root reads api keys" … using (public.is_active() and public.is_portal_member('command') and public.has_role('root'))`. An admin would see an empty key list even after B2 allows creation.
**Fix approach:** new migration that drops and recreates the policy under a new name ("command admin or root reads api keys"), with `public.has_role('admin') or public.has_role('root')` in place of `has_role('root')`. Keep `is_active()` and `is_portal_member('command')`. Add no grant change: `authenticated` keeps `select` only (`20261220000001:196-197`). Do not edit the applied migration.
**Blast radius:** no rows change; `DROP POLICY` on `api_keys` only (not a destructive-SQL gate, but it is an RLS change, so approval gate). Lock: brief, on a small table. Reversible: a further migration restores the root-only policy.
**Approval gate:** RLS policy → 👤 user approves the exact SQL before it is written.

### B2 — Route accepts admin or root  ⏸ PARKED for L3.2 (2026-12-28, by the user). Route verified: L1, L2, L3.1 on local; L1, L2 on staging. Unblock for L3.2: a decision on holding a session for a non-privileged command user. The rest of the route change is live on production (P1–P4, user-reported).
**File:** `command/app/api/api-keys/route.ts:24-27` (`rootCaller()` returns null unless `caller.isRoot`), `:9` and `:1-3` header comments, `NOT_ROOT` message at `:29`.
**Gap:** the route, not the hidden tab, is the write boundary (`:7-8`). It rejects admins today.
**Fix approach:** `verifyCommandCaller()` already allows only active command users with the `admin` or `root` role (`command/lib/commandAuth.server.ts:62-70`, `PRIVILEGED_ROLES` = admin, root). So `rootCaller()` can return the caller as-is. Rename it, update the refusal text to "Only command admins and root can manage API keys.", and update the header comments. The `created_by: caller.user.id` insert is unchanged.
**Note:** `PATCH` (revoke) uses the same helper, so it changes in the same edit.

### B3 — Settings tab shown to admins  ✅ DONE (2026-12-28, code; local L1.1 shows the tab for admin jun and L2.1 for root). Checked: Settings is in the sidebar footer for every command user (`lib/navigation.ts:38-43`), so no nav change was needed; D4 was not raised.
**File:** `command/components/settings/SettingsPage/SettingsPage.tsx:15` (prop `isRoot`), `:33` (tab button gate), `:43` (tab render gate); `command/components/layout/AppShell/AppShell.tsx:105` (passes `isRoot`).
**Fix approach:** drop the `isRoot` gate on the API Keys tab only (`:33` and `:43`). Keep the prop only if another tab still needs it. Check during execution whether `AppShell` shows the Settings page to admins at all (nav gating is not yet verified); if not, that is a new decision to raise with the user before execution, not silently changed here.
**Component rules:** the render/hook split is unchanged. No new state or styling is added to `SettingsPage.tsx`.

## IMPORTANT
### I1 — Docs say root-only  ✅ DONE (2026-12-28). Edited: `architecture/auth-and-roles.md`, `architecture/portals.md` (three places), `architecture/schema.md`, `architecture/overview.md:48`, `command/README.md`. Grep 2026-12-28: no root-only API-key wording left, only the intended "superseded" notes.
**Files:** `architecture/auth-and-roles.md:801-816`, `architecture/portals.md:1188-1190, 1224, 1392`, `architecture/schema.md:1609`, `command/README.md:68-70`; `architecture/overview.md:48` only if D2 = yes. Mark D18 superseded by D23 in each.
**Verification:** grep for "root only" / "Root only" in those files after the edit.

### I2 — Test the admin-or-root rule  ✅ DONE (2026-12-28), amended per D3
`command/lib/apiKeyMaterial.test.ts`: the route guard test now asserts the `verifyCommandCaller` refusal instead of `isRoot` (it failed before, as intended). Verified: `npm test` 367/367 pass. The role rule's own test is `lib/userAccess.test.ts` (`PRIVILEGED_ROLES`).

Open decisions: **D2, D3.** The plan does not execute while either is OPEN (plan-authoring §7).

## DEFERRED / COSMETIC
- P5 (below) — admin check in production: ⏸ PARKED — root-only in production until an admin the user can sign in as exists. Unblock: the user creates or names an admin account on production and signs in themselves.
- Key scope, the Users page, `api_key_lookup`, and the `api/` app are out of scope (see below).

## Execution order
1. **Stage 1 (local, 🤖):** D2, D3 answered → B1 SQL shown to the user for approval → B2, B3, I1, I2 written → `npm test`, type-check, `next build` (or the app's type check) in `command/`.
2. **Stage 1 gate (👤):** user applies B1 on local and runs the local live checks (L1–L3 below), or asks the agent to run read-only SQL locally.
3. **Stage 2 — staging (see Release).** Only after stage 1 is green.
4. **Production (see Release) — last.** Root-only checks; P5 parked.

## Release (§12)
Order: DB first (the policy must exist before Command reads as admin), then the app. Safe-pause table:

| State | Safe? | Why / recovery |
|---|---|---|
| Migration applied, old app | ✅ | Root still works. Admins see nothing new (same as today). |
| App deployed, migration not applied | ❌ | Admin can create a key (insert via service role) but the list is empty for admins (RLS). Fix: apply the migration. |
| Both applied | ✅ | Target state. |

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | `migration list --linked` → `db push` (linked = staging) | ✅ 2026-12-28 — user re-ran `db push`. Agent re-checked read-only (`pg_policies`): staging `api_keys` now has `command admin or root reads api keys` (admin or root), root-only policy gone. (Earlier, before the re-run, the NOT CONFIRMED note below applied.) Earlier note: ⚠️ **NOT CONFIRMED 2026-12-28.** User reported `db push` done. Agent check (read-only role `claude_ro`, `pg_policies`): staging `api_keys` still has only `command root reads api keys` (root-only). Migration `20261228000001` is NOT in effect on staging. `migration list` cannot be read by the role (declined scope, see `architecture/staging-readonly-role.md`). Unblock: user runs `migration list --linked`, then `db push` if pending, and tells the agent. |
| S2 | 👤 | Deploy Command to staging | ✅ 2026-12-28 — user reports deployed; agent checked by curl with no session: POST and PATCH `/api/api-keys` return 403 with the new message "Only command admins and root can manage API keys.", so the new code is live. |
| S3 | 👤 + 🤖 | Test account on staging: the user chose the seeded admin `jun@bookdeck.com` instead of creating a new one. Then `/sim-manual-test` on staging: L1–L2 (and L3.1 by curl). L3.2 excluded (parked). Read-only SQL only (🤖). Run 2026-12-28 after the S1 re-run, as jun (admin), browser on staging: L1.1 ✅ (tab shows the staging keys, including root's); L1.2 ✅ (create `L1-admin-test`, key shown once and masked in `shots/l1_2b-key-shown-masked.png`); L1.3 ✅ (SQL: row exists with prefix `9f5a9edc`); L1.4 ✅ (revoked; UI shows "Revoked 29 Dec 2026 by Jun Villanueva"). L2 ✅ 2026-12-28 — root signed in on staging with the seeded password (from `backbone/supabase/seed.sql`, read at run time, not stored); created `L2-root-test` (prefix `daed97fc`) and revoked it. UI shows root as creator and revoker. Read-only SQL confirms revoked = true. Screenshot `shots/stg-l2-root.png`. L3.1 ✅ (curl, earlier). L3.2 excluded (parked by the user). L4 ✅ (read-only SQL: rows and labels match the UI; no hash or key value read into any output). The jun password was supplied by the user for this run; the agent did not store it in any file. Sign-in as jun on staging works. Observed (view only, nothing created or revoked): Settings → API Keys shows "No API keys yet" to the admin, while staging has 2 `api_keys` rows (1 active). This fails L1.1's expectation (root's keys should appear for an admin), and matches S1 not being applied. L1.2–L1.4 not run: they would write on staging while the read path is still broken. Unblock: S1 confirmed (see above). Then re-run L1–L2 on staging.| ⛔ all green |

⛔ **Staging fully green before anything touches production.**

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: `migration list --project-ref <prod>` | ✅ 2026-12-28 — user reports done. Not verified by the agent (production SQL stays with the user). |
| P2 | 👤 | `db push --project-ref <prod>` | ✅ 2026-12-28 — user reports the migration ran on production. Not verified by the agent: the read-only role is staging-only (never on production, `architecture/staging-readonly-role.md`) and production SQL stays with the user. Pending: P3, P4. |
| P3 | 👤 | Vercel **Promote** the exact tested staging deployment of Command | ✅ 2026-12-28 — user reports the staging deployment was promoted to production. Not verified by the agent. |
| P4 | 👤 | Production root-only checks (root creates, lists, revokes one test key; a non-root user is refused). `/sim-manual-test` is not run on production. | ✅ 2026-12-28 — user reports the root checks passed on production. Not run or verified by the agent. |
| P5 | — | Admin check on production | ⏸ PARKED — needs an admin the user can sign in as. |

## Live checks (for S3 and the local stage)
- **L1:** an admin who is not root sees the API Keys tab, creates a key (shown once), sees it listed, and revokes it.
- **L2:** root still works (create, list, revoke).
- **L3:** a user with no command access, or a command user with no privileged role, is refused by the route (403) and sees no keys.
- **L4 (read-only SQL, staging):** `api_keys` rows match what the UI showed; no key hash or plaintext in logs or UI beyond the one-time display.

## Verification

**Manual local checks — stage 1 (L1–L3)**  6/7 ✅, 1 ⏸ (L3.2 parked 2026-12-28; block closed with the plan) (run 2026-12-28, local only, visible Chromium over CDP; signed in by the agent with the seeded accounts `jun@bookdeck.com` (admin, command) and `root@bookdeck.com` (root), passwords read from `backbone/supabase/seed.sql` at run time, never written down; the user had asked for this)
Setup: Command on `http://localhost:3003` (in the local auth redirect allowlist; port 3000 is another project's server, pid 292754, not touched). Local Supabase 54321/54322/54324. Keys masked in every screenshot. L4 is staging-only.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L1.1 | B2, B3 | Sign in as jun (admin, not root). Settings → API Keys | Tab visible; list loads | ✅ 2026-12-28 — tab visible, list shows root's older rows (read through the new policy) — screenshot `shots/l1_1-api-keys-tab-admin.png` |
| L1.2 | B2 | Create `L1-admin-test` | Key shown once; masked in screenshot | ✅ 2026-12-28 — dialog "Copy this key now" shown; key masked in `shots/l1_2b-key-shown-masked.png` |
| L1.3 | B1 | Key listed | Label, prefix, `created_by` = admin (SQL) | ✅ 2026-12-28 — SQL: `L1-admin-test`, prefix `2bb7736f`, created_by `jun@bookdeck.com`; listed in UI |
| L1.4 | B2 | Revoke `L1-admin-test` | Listed as revoked; `revoked_by` = admin (SQL) | ✅ 2026-12-28 — SQL: revoked_at set, revoked_by `jun@bookdeck.com`; `shots/l1-revoke-end.png` |
| L2.1 | B2 | Sign in as root. Create `L2-root-test`, revoke it | Both succeed; SQL shows root as creator and revoker | ✅ 2026-12-28 — SQL: created_by and revoked_by `root@bookdeck.com`; `shots/l2-end.png` shows all four keys with correct attribution |
| L3.1 | B2 | No session: POST and PATCH to `/api/api-keys` (curl) | 403 "Only command admins and root can manage API keys."; no row created | ✅ 2026-12-28 — 403 both, message correct, `api_keys` unchanged |
| L3.2 | — | A command user with no privileged role | ⏸ PARKED (2026-12-28, by the user). Why: a command user with no admin or root role cannot get a session. The login check (`commandAccessError`, `command/lib/userAccess.ts`) refuses that combination, so the route's 403 for a signed-in non-privileged user is unreachable. The Users page refuses to create it (the lockout guard), and a SQL or seed insert would bypass that guard. Only L3.1 (no session) is checkable. Unblock: a way to hold a session for a non-privileged command user, which needs a separate decision. |

Dev log (`/tmp/claude-1000/s/027747565983/scratchpad/command-dev.log`): POST 403 and PATCH 403 (anonymous), POST 201 + PATCH 200 (jun), POST 201 + PATCH 200 (root). No 5xx, no error lines.

**Findings**
- F1 ⬜ TODO — first sign-in as jun on a fresh browser session was refused with "You do not have access to the Command portal." (`components/auth/LoginPage/useLoginPage.ts:43`). The same account signed in cleanly after clearing the browser session. The database returns the right rows for jun's own identity (SQL simulation with the `authenticated` role: profile, portal, role, `is_active()` and `has_role('admin')` all true). Likely a session-timing race in the first login, not this change, since B1 did not touch profiles, user_portals or user_roles. Not reproduced on demand; not investigated further. Owner: decide whether to chase it.

**Test data left**
- `api_keys`: `L1-admin-test` (id prefix `2bb7736f`) and `L2-root-test` (prefix `2167398b`), both revoked. No delete grant, so they stay as records.
- No users, roles or portals were created or changed.

**Stopped / cleaned:** Command dev server pid 445362 on 3003 and Chromium pid 445855 on 9222, both stopped by me; ports confirmed free. Port 3000 (another project) untouched. No env lines added.

## Verification
- **Machine (local):** `npm test` in `command/`, type-check, build; migration applied and tested on the local DB by the user (🤖 may run read-only SQL locally).
- **Needs a live environment:** L1–L4 on local and staging (user signs in). Production: P4 only.
- Nothing is marked DONE on "it should work."

## Not in scope
- The `api/` app, key scope, the Users page, `api_key_lookup`, D19 (keys stay read-only).
- Separate asks, not part of this plan: link `api/docs/ezzy-api-wordpress-guide.pdf` and `wordpress-developer-guide.html` from `api/README.md` (not approved; asked separately).

## Docs
**Docs:** architecture/auth-and-roles.md, architecture/portals.md, architecture/schema.md (migration history row and API key access), architecture/overview.md; command/README.md (command repo). `architecture/overview.md` line 48 and the others point to D23. No further docs needed.
