# Affiliate payout details entered by the affiliate, and Settings grouped like vendor's

**Date:** 2026-12-06
**App / scope:** `affiliate/` (Settings, Withdraw, a new server route), `backbone/` (one migration) — two repos; **Command, vendor, booker and the mobile apps are not changed** (D17 a, D18)
**Status:** IN PROGRESS — local ✅ (stages 1–3, 5, M2); staging ✅ 2026-12-07 (S1–S4, S4.5 parked) — staging ✅; production 🔄 (migrations pushed 2026-12-09; affiliate app live 2026-12-09 per `2026-12-08-affiliate-payout-own-key.md`; Command promoted 2026-12-10) — release: staging ✅ · production 🔄
**TAOCP:** none applicable — UI, a schema function, a server route and copied AES-GCM code (Node `crypto`); no sort, search, structure or numeric routine

> Let an affiliate say where they are paid (a bank account or GCash) from the affiliate app, as vendors do, instead
> of asking Ezzy support; and regroup Settings the way vendor's Settings is grouped. Optimise for: Command can still
> decrypt and pay every row, nobody can write anyone else's payout details, and nothing changes silently.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend:** B# = build item, I# = important (tests, docs), D# = decision (D11–D14 carry on from plan 3b's
> I10, where they were first asked), F# = finding, M# = migration, L# = local manual check, S# / P# = staging /
> production release step. Numbers are plan-local; other plans are named ("plan 3b I10", "command I1").

**Origin:** plan 3b (`.plans/2026-11-30-affiliate-signup-and-guides.md`) **I10**; approved preview
**`.plans/previews/affiliate-payout-settings/`** (10 screens; the user: "go with your recommendations", 2026-12-06).

---

## ▶ RESUME HERE (updated 2026-12-07, after stage 5's local checks)
- **Done so far:** preview drawn and committed (root `5bb331a`); D11–D14 resolved; this plan written.
- **Live where:** local, staging and production: nothing of this plan. The affiliate app shows a masked destination and
  "contact Ezzy support" (`affiliate/components/withdraw/DestinationCard/DestinationCard.tsx:16-23`).
- **Stage 1 ✅ (2026-12-07, local).** Gates 1–3 approved by the user; M1 on backbone `develop`. The user applied
  `20261206000001_affiliate_self_payout_method.sql` locally; T1 (`backbone/supabase/tests/affiliate_data_layer_test.sql`)
  passed 156/156, including section 11's 29 new cases; plpgsql_check found nothing on the three new functions;
  `npx supabase db lint` reported no schema errors; the run left no rows (rolled back, checked by SQL). Two small
  differences from the inline draft: the notifier reuses `affiliate_notify_affiliate()` instead of a new
  `affiliate_notify_payout_change`, and the target check mirrors `affiliate_assert_affiliate_caller` for a passed-in
  user id. The first run had 4 failures from the test code itself (`concat_ws` prints a boolean as `t`); fixed with `::text`.
- **Stage 2 ✅ (2026-12-07, local, machine checks).** B1, B2, B5 done. The user added `PAYOUT_ENCRYPTION_KEY` to
  `affiliate/.env.local`; it matches `command/.env.local` by SHA-256 and decodes to 32 bytes; the file is gitignored.
  Affiliate: `npm test` 267/267 (new: Command vector 3, route logic 18, key guard 5, plus the copied schema, phMobile and
  crypto suites), `tsc` 0, lint 0, `npm run build` ✓, key absent from `.next`. New finding F7 (sign-up routes, no Origin
  check), left for the user.
- **Stage 3 ✅ (2026-12-07, local, machine checks).** B3, B4, B7 done in affiliate. Playwright 95/95 (15 new, and the
  existing Settings/Vendors/guide specs updated for the overview), `npm test` 267/267, `tsc` 0, lint 0, build ✓, key absent
  from `.next`. New finding F8 (reader can't tell none from failed), left for the user. Not yet seen live or on a phone.
- **Stage 5, local checks ✅ 9/9 (2026-12-07).** `/sim-manual-test` drove the affiliate app (nina) and Command (root)
  in visible Chromium; every save, change and remove matched by SQL; Command decrypted a row saved in the affiliate app
  (L5.8, D17 confirmed end to end). New findings F9 (the email can't be seen locally) and F10 (the gallery fake masks GCash
  differently from the route). See "Manual local checks — stage 5" in Verification.
- **Stage 5 ✅ (2026-12-07).** I1 (all suites re-run green; F11) and I2 (docs) done; commit draft for root given.
- **D12 revised (2026-12-07, after stage 5): no notification and no email on a payout change**, because vendor's route
  has neither (the user: "remove the email", then "remove both" for the bell notice too, via a new migration). M2
  (`backbone/supabase/migrations/20261207000001_affiliate_payout_self_entry_no_notice.sql`) replaces both functions
  without the notify call and deletes the type and its notifications; T1 section 11 now checks that no notification is
  written (28 cases). The affiliate saved view's "We email you whenever these details change." is gone. ✅ Applied
  locally by the user and verified (T1 155/155, `db lint`, affiliate unit and Playwright suites green).
- **Stage 6: S1 ✅ (2026-12-07)**, both migrations on staging, checked read-only.
- **S2 ✅ (2026-12-07), by a new staging key (F12).** Staging Command's key was Sensitive and couldn't be copied, so you
  generated a new one and set it in command, vendor and affiliate (staging only), then redeployed all three. 🤖 The key
  name is in none of the 44 served scripts across the three staging hosts. Production's key is untouched.
- **S3 ✅ (2026-12-07):** first redeploy rebuilt the old commit (affiliate wasn't pushed); after your push and deploy,
  the new build is live (the served JS has the new screens; the route refuses another Origin with 403 and no session
  with 401). **Next: S4 together** (you sign in as the staging test affiliate), and the 9 re-entries (F12).
- **S4 ✅ with S4.5 parked (2026-12-07), visible Chromium over CDP; you signed in (affiliate `s6-test-3@example.com`, Command root).**
  S4.1 ✅: saved BDO "S4 Test Affiliate" ••••5432 in the affiliate app; saved view masked, full number not on the page;
  SQL (read-only): one `v2.` row by the affiliate, one log row with the self-entry identity, notifications 1 → 1 (none
  written). S4.4 ✅: Command (root) → S6 Test Affiliate Three → "Entered by S6 Test Affiliate Three … the affiliate's
  own signed-in session (affiliate app)"; Show full details → BDO Unibank / S4 Test Affiliate / the number exactly as
  typed; one view-log row. **The new staging key works across all three apps.** S4.2 ✅: GCash `09•••••••99`; log
  ∅→bank, bank→gcash; notifications still 1. S4.6 ✅ (390×844, mobile emulation): overview, form and confirm with no
  sideways scroll and every control ≥ 44px; "Back to settings" wraps to two lines (F13). S4.3 ✅: Remove → confirm →
  empty form; Withdraw shows "Not set yet" + Add payout details; SQL: no row, a removal log row, notifications still 1.
  **S4.5 ⏸ PARKED (2026-12-07, the user: "park S4.5"):** needs a processing withdrawal for the test affiliate (₱0, none);
  making one means a Command manual adjustment plus a withdrawal on staging (permanent money records). Unblock: a staging
  affiliate with a real processing withdrawal, or a decision to make one. T1 covers the
  refusal (section 11) and L5 covered the copy locally through the fake. **Staging gate:** production starts only when you
  confirm staging is green (or park S4.5 with a date).
- **Earlier:** commit backbone, affiliate and root, then stage 6 (staging, S1–S4), in a new session, once you have pushed. It stops at the
  staging gate. Staging needs `PAYOUT_ENCRYPTION_KEY` on the affiliate Vercel project, the same value as
  staging Command's (your step, compared by hash).
- **Checked 2026-12-07:** nothing of this plan has run. No migration file exists and nothing is applied anywhere. Cross-app effects are in F4–F6.
- **Watch out for:**
  1. **The encryption must be byte-compatible with Command's reader.** Copy `command/lib/payout/crypto.server.ts`, not
     vendor's: Command binds the AAD to the affiliate's `user_id` and writes `v2.`, and the table CHECK requires `^v2\.`
     (`20261123000001`). A test vector produced once with Command's `encryptDetails` and checked into affiliate's tests proves it (B1); Command's files aren't edited.
  2. **`PAYOUT_ENCRYPTION_KEY` must be the same value on the affiliate project as on Command, per environment.** A
     different key saves happily, and Command then can't decrypt: a silent failure that only shows at payout time. S3
     checks it end to end.
  3. **Branches:** `affiliate` is on `release/version-0.2.0` (plan 3's release, pushed). `backbone` is on
     `feature/blocking`, someone else's work in progress. M1 must not be written onto that branch without the user
     choosing the branch first. `command` is on `develop`.
  4. Vendor's searchable bank Combobox needs `@radix-ui/react-popover`, which the affiliate app doesn't have (a
     dependency gate). This plan uses a native `<select>` (F2).

---

## Scope

**In:**
- The affiliate enters, changes and removes their own payout details (bank account or GCash) in Settings.
- Settings is regrouped like vendor's: an overview of grouped rows, with detail views behind "Back to settings".
- Withdraw's "Not set yet" card links there.
- ~~An email whenever payout details change or are removed.~~ Removed 2026-12-07 (D12 revised, M2): vendor sends none.
- Command shows "Changed by the affiliate" in its payout history.

**Out:** Maya (left out at the user's request; the table already allows it). Any payout rail or automatic transfer.
Changing Command's own payout-entry flow, which stays as it is for support cases. A hold period after a change (D12,
not chosen). Vendor: read-only reference; the user is working on another vendor branch.

**What it reverses:** discovery Q17, Q26 and Q32 (`.plans/2026-11-02-affiliate-dashboard-discovery.md:175,184,190`):
"Command staff enter … details; affiliate self-entry … is a later version". This plan is that later version. It also
reverses `affiliate/AGENTS.md:101`: "`PAYOUT_ENCRYPTION_KEY` never belongs in this app".

---

## DECISIONS (all resolved; D17 superseded 2026-12-08 by D19 b)

- **D11 — Write path** → **(a) an affiliate-app server route, as vendor does** (resolved 2026-12-06, the user: "go with
  your recommendations"). The route checks the session and validates the details. It masks them and encrypts them in
  Command's `v2` format, then calls a new **service-role-only** definer function that writes the caller's own row (M1).
  (b), a Command endpoint, was rejected: it means a cross-origin API, and Command's routes are built for admin sessions.
- **D12 — Safeguards** → **an email on every change and removal, and "changed by the affiliate" in Command's history.**
  Command's review of every withdrawal stays (Q21). **No hold period** and **no password re-entry** (vendor has neither).
  Both can be added later without a schema change to the payout table (resolved 2026-12-06). Effect on plan 3b I6:
  the "payout details only Command enters" control is gone. The remaining controls are the review of every withdrawal,
  the change email, and the history label. Recorded in plan 3b I6 and `architecture/auth-and-roles.md` (I2).
  **Revised 2026-12-07 (the user, after stage 5):** no email and no in-app notice, to match vendor, whose payout route
  writes its log and notifies no one ("remove the email"; "remove both"). The controls are now Command's review of every
  withdrawal and Command's payout card naming who entered the details. Done by M2 (a new migration, since M1 was applied
  locally); the docs and plan 3b I6 were updated to match.
- **D13 — Settings** → **vendor's grouped overview**, with today's code content one level down (preview screens 1–3)
  (resolved 2026-12-06).
- **D14 — Remove** → **a confirm step** before removing, because removing blocks withdrawing (resolved 2026-12-06).
- **D15 — Bank picker** → **native `<select>`** of the banks list, not vendor's Radix Combobox. A Radix dependency would
  be an approval gate, and the native control is accessible and fine on phones (resolved 2026-12-06 under D11–D14's "go
  with your recommendations"; F2). The list is vendor's/Command's `banks.ts`, copied.
- **D17 — Which key encrypts affiliate rows (F4)** → **(a) the shared `PAYOUT_ENCRYPTION_KEY`** (resolved 2026-12-07,
  ⚠️ **SUPERSEDED 2026-12-08** by `.plans/2026-12-08-affiliate-payout-own-key.md` (D19 b): production's key could not be recovered, so affiliate details now use their own `AFFILIATE_PAYOUT_ENCRYPTION_KEY` (affiliate + Command). The record below is kept as written.
  the user: "lets go with a to minimize the required changes"). The affiliate app gets the same value as Command and
  vendor, per environment, so Command reads affiliate-entered rows with no change. **Accepted risk (F4):** the affiliate
  server then holds both that key and the service-role key, so a compromise of the affiliate deployment could decrypt
  every vendor's and affiliate's payout details. This is recorded in `architecture/auth-and-roles.md` and
  `affiliate/AGENTS.md` (I2), so a later plan can revisit it with options (b), a separate affiliate key, or (c), public-key
  encryption. Both were offered on 2026-12-07 and not chosen.
- **D18 — Drop B6** → **yes, dropped** (resolved 2026-12-07 with D17: "minimize the required changes"; recommended under
  D17 a). Command's existing payout card already reads correctly for a self-entered row (F5). The shared test vector
  lives in affiliate's tests only (B1).
- **D19 — If production's key can't be found** → **(b), the affiliate gets its own key** (resolved 2026-12-08, the user: production's key could not be recovered; built by `.plans/2026-12-08-affiliate-payout-own-key.md`, which supersedes D17 (a)). Raised 2026-12-07; investigated read-only with
  `/reverse-engineering`). Facts:
  - Command decrypts **affiliate** rows in one place only, `command/app/api/affiliate-payout/route.ts` (encrypt `:106`,
    read `:145`, decrypt `:170`) [code]; every other Command read of `affiliate_payout_methods` takes masked columns only.
    Vendor rows are decrypted by `vendor-payout/route.ts:102` and `payout-template/route.ts:151` [code]; vendor's own
    route encrypts and re-reads them (`vendor/app/api/payout-method/route.ts:136, :283`) [code].
  - The key is read through one seam, `readKey()` → `process.env[ENV_VAR]` (`command/lib/payout/crypto.server.ts:98-99`,
    the same in the vendor and affiliate copies) [code]. The `v2.` prefix also names the key generation: rotation is
    designed as a `v3` with a decrypt branch for `v2` (`crypto.server.ts:76-88`) [code].
  - `affiliate_payout_methods.details_enc` must match `^v2\.` and has no write grant for any API role;
    `vendor_payout_methods` has no format CHECK and `service_role` may write it [run, local catalog].
  - **Production has no affiliate payout rows:** plan 1 (the data layer) is parked for production
    (`.plans/2026-11-14-affiliate-data-layer.md`, status line) [doc; P1's migration list confirms].
  Options:
  - **(a) A new production key for all three apps.** ✖ Not recommended: every real vendor's payout row becomes
    unreadable; Command's reveal and the PESONet workbook fail until each vendor re-enters.
  - **(b) Revert D17: the affiliate payout key is its own** (`AFFILIATE_PAYOUT_ENCRYPTION_KEY` in affiliate and Command).
    ✅ **Recommended if the key can't be found.** No production data is touched (no affiliate rows exist there), no
    schema change (still `v2`, AAD = user id), and it closes F4: an affiliate-app breach could no longer decrypt vendor
    rows. Cost: a Command change after all (D18) — its affiliate route reads the second variable, about two files plus
    tests and the shared vector; the affiliate app renames its variable; the staging and local affiliate rows (made with
    the shared key) are re-entered (staging: REF one only, already unreadable under F12); docs; the new key goes in a
    password manager from day one.
  - **(c) Rotate production's key with re-encryption, keeping D17.** Command, which still holds the old key at runtime,
    decrypts each vendor row and re-encrypts it under a new key as `v3`; vendor and Command keep a `v2` decrypt branch
    until done. Recovers a known copy of the vendor key (ISS-07) with no re-entry, but it rewrites every real vendor's
    payout row in production and touches Command, vendor and affiliate. Worth its own plan for ISS-07; too heavy to
    unblock this one.
  - **(d) The affiliate route asks Command to encrypt (server to server).** ✖ Rejected before as D11 (b): a new
    cross-app API and a new shared secret, for the same result as (b).
  Note: (b) is also the safer design if the key **is** found; D17 (a) was chosen to minimise changes, accepting F4.
  Coverage: production not observed (its row counts and whether its key is Sensitive are unknown); staging read
  through `claude_ro` only; nothing was changed.
- **D16 — Release** → **its own staging → production cycle**, after plan 3's S6/S7 have run on the current staging build
  (so this doesn't change what plan 3 is testing). It may ride along with plan 3's production if staging is green by
  then (resolved 2026-12-06, default; the user can change it).

---

## Approval gates (the user approves before stage 1)

1. **Schema:** M1 (two definer functions, one notification type row). Drafted below; the file isn't written yet.
2. **Security / env:** `PAYOUT_ENCRYPTION_KEY` in the affiliate app (server-only), a new server route using the
   service-role client, and the `affiliate/AGENTS.md:101` rule rewritten.
3. **Two repos:** `backbone` + `affiliate` (Command untouched, D18).
4. **Branch for backbone** (Watch out 3).

---

## BUILD

### M1 — `affiliate_self_payout_method` migration  ✅ DONE locally 2026-12-07 (applied by the user; T1 156/156 incl. 29 new section-11 cases, plpgsql_check 0 errors on the 3 new functions, `db lint` clean; staging S1 and production P1 still ⬜)
**File (to write):** `backbone/supabase/migrations/20261206000001_affiliate_self_payout_method.sql`

```sql
-- Affiliate self-entry of payout details (plan 2026-12-06 D11). Additive: two functions, one notification type.
-- Reverses discovery Q17/Q26/Q32 for the affiliate's OWN row only; Command's set_affiliate_payout_method() is untouched.
-- Service role only: the affiliate app's server route (which holds PAYOUT_ENCRYPTION_KEY) verifies the session,
-- then calls these with p_user_id = that session's user. No browser can call them, so no browser can store an
-- unencrypted or foreign blob.

insert into public.notification_type_settings (type, label, description) values
  ('affiliate_payout_details_changed', 'Affiliate Payout Details Changed',
   'Sent to an affiliate whenever their payout details are saved or removed, by them or by Ezzy. Masked values only.')
on conflict (type) do nothing;

create function public.affiliate_assert_self_payout_target(p_user_id uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  -- The same three things the gate requires (affiliate_assert_affiliate_caller), checked for p_user_id because
  -- auth.uid() is null under the service role.
  if not exists (
    select 1 from public.profiles p
    join public.user_portals up on up.user_id = p.id
    join public.portals po on po.id = up.portal_id and po.slug = 'affiliate'
    join public.affiliates a on a.user_id = p.id
    where p.id = p_user_id and p.status = 'active'
  ) then
    raise exception 'Not an active affiliate' using errcode = '42501', hint = 'affiliate_not_active';
  end if;
end $$;

create function public.set_my_affiliate_payout_method(
  p_user_id uuid, p_method_type text, p_schema_version smallint, p_details_enc text, p_display jsonb
) returns void language plpgsql security definer set search_path = public as $$
declare v_old_type text; v_old_display jsonb;
begin
  perform public.affiliate_assert_self_payout_target(p_user_id);
  if p_method_type not in ('bank', 'gcash') then          -- Maya out of scope (D11 scope)
    raise exception 'Unsupported payout method' using errcode = '22023', hint = 'affiliate_payout_method_unsupported';
  end if;
  if exists (select 1 from public.affiliate_withdrawals w
             where w.affiliate_user_id = p_user_id and w.status = 'processing') then
    raise exception 'A withdrawal is being paid to the current details. Change them after it completes or is rejected'
      using errcode = '22023', hint = 'affiliate_withdrawal_processing';   -- same rule and words as Command's writer
  end if;
  select method_type, display into v_old_type, v_old_display
    from public.affiliate_payout_methods where user_id = p_user_id for update;
  insert into public.affiliate_payout_methods (user_id, method_type, schema_version, status, details_enc, display, created_by, updated_by)
  values (p_user_id, p_method_type, p_schema_version, 'active', p_details_enc, p_display, p_user_id, p_user_id)
  on conflict (user_id) do update set method_type = excluded.method_type, schema_version = excluded.schema_version,
    status = 'active', details_enc = excluded.details_enc, display = excluded.display, updated_by = excluded.updated_by;
  insert into public.affiliate_payout_method_log (user_id, changed_by, from_type, from_display, to_type, to_display, identity_confirmation)
  values (p_user_id, p_user_id, v_old_type, v_old_display, p_method_type, p_display,
          'the affiliate''s own signed-in session (affiliate app)');
  perform public.affiliate_notify_payout_change(p_user_id, p_display, false);
end $$;

create function public.remove_my_affiliate_payout_method(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_old_type text; v_old_display jsonb;
begin
  perform public.affiliate_assert_self_payout_target(p_user_id);
  if exists (select 1 from public.affiliate_withdrawals w
             where w.affiliate_user_id = p_user_id and w.status in ('requested', 'processing')) then
    raise exception 'You have a withdrawal in progress. Remove your payout details after it completes or you cancel it'
      using errcode = '22023', hint = 'affiliate_withdrawal_open';
  end if;
  select method_type, display into v_old_type, v_old_display
    from public.affiliate_payout_methods where user_id = p_user_id for update;
  if v_old_type is null then return; end if;               -- nothing to remove: no log row, no email
  delete from public.affiliate_payout_methods where user_id = p_user_id;
  insert into public.affiliate_payout_method_log (user_id, changed_by, from_type, from_display, to_type, to_display, identity_confirmation)
  values (p_user_id, p_user_id, v_old_type, v_old_display, null, null, 'the affiliate''s own signed-in session (affiliate app), removed');
  perform public.affiliate_notify_payout_change(p_user_id, v_old_display, true);
end $$;

-- affiliate_notify_payout_change(p_user_id, p_display, p_removed): inserts one 'affiliate' portal notification of type
-- affiliate_payout_details_changed when that type is enabled (the referral-code-changed pattern,
-- 20261118000002_affiliate_referral_codes.sql:143-147), masked text only, e.g. "Your payout details changed to
-- GCash •••• ••• 4567. If this wasn't you, contact Ezzy support now." Also called from Command's writer? NO: see F3.

revoke execute on function public.affiliate_assert_self_payout_target(uuid),
  public.set_my_affiliate_payout_method(uuid, text, smallint, text, jsonb),
  public.remove_my_affiliate_payout_method(uuid) from public, anon, authenticated;
grant execute on function public.set_my_affiliate_payout_method(uuid, text, smallint, text, jsonb),
  public.remove_my_affiliate_payout_method(uuid) to service_role;
```

**Blast radius:**
- **Data:** none rewritten; additive only.
- **Locks:** `create function` and one insert, so instant.
- **Downstream:** hand-written types in affiliate (`lib/types.ts`) (no Command change, D18).
- **Reversibility:** drop the three functions, plus the notifier. The type row can only be deleted after its
  notifications are deleted (on delete restrict, as `20261130000001` notes).
- **Execute-time checks:** the definitive column names (`portals.slug`, `profiles.status`) and the notifier body. These
  are confirmed against the schema when the file is written; the draft above shows intent and is not final SQL.

**Verify:** T1 cases in `backbone/supabase/tests/affiliate_data_layer_test.sql`, a new section:
- `authenticated` and `anon` can't execute either function.
- A suspended or non-affiliate user is refused.
- Saving bank then GCash replaces the row and writes two log rows with `changed_by = user_id`.
- Maya is refused.
- A processing withdrawal refuses a save; a requested one refuses a remove.
- Removing nothing is a no-op.
- ~~One notification per save and per remove, masked.~~ Since M2: no notification (the count is checked unchanged).

`npx supabase db lint` clean.

### M2 — `affiliate_payout_self_entry_no_notice` migration  ✅ DONE locally 2026-12-07 (applied by the user; recorded in `schema_migrations`; type and notifications gone, save function has no notify call (SQL); T1 155/155, plpgsql_check no errors (one old warning in `sync_affiliate_commission`), `db lint` clean; affiliate `npm test` 267/267, `tsc` 0, lint 0, Playwright 95/95; staging S1 and production P1 still ⬜)
D12 revised: no notification and no email on a self-entry save or removal (vendor parity).
`backbone/supabase/migrations/20261207000001_affiliate_payout_self_entry_no_notice.sql`:
- `create or replace` of `set_my_affiliate_payout_method` and `remove_my_affiliate_payout_method`: M1's bodies minus the
  `affiliate_notify_affiliate` call (checked by a mechanical diff: only the two notify blocks and one comment differ).
  Signatures, SECURITY DEFINER, search_path, owner and grants unchanged; comments updated.
- Deletes the notifications of type `affiliate_payout_details_changed`, then the type row (`on delete restrict`). Locally
  that is the 5 stage 5 test rows (no `notification_emails` rows; the notifications triggers are AFTER INSERT only, so
  the delete dispatches nothing). On staging and production it runs straight after M1 and finds none.
- T1 section 11: a notification count taken before the first save must be unchanged after the saves and the removal;
  the type must be gone; the "switched off" case is dropped (28 cases, T1 155).
- Affiliate: `components/settings/PayoutDetailsCard/PayoutSavedView.tsx` no longer says "We email you whenever these
  details change." Nothing else in the app referred to the notice.
**Verification (after you apply it):** T1, `db lint`, plpgsql_check; affiliate `npm test`, `tsc`, lint, Playwright.

### B1 — Copy Command's payout library into affiliate  ✅ DONE (2026-12-07, local: affiliate `npm test` 267/267, `tsc` 0, lint 0, `npm run build` ✓; key matched Command's by hash)
**Done:** `affiliate/lib/payout/{schema,banks,phMobile,crypto.server}.ts` + their three tests, byte-identical to
Command's below a 4-line header (checked by `diff`). The vector lives in a **separate** file,
`lib/payout/commandVector.test.ts` (not inside the copied `crypto.server.test.ts`, so the copies stay identical): a blob
made once by Command's own `encryptDetails` with a throwaway test key decrypts in affiliate, is refused under another
user id, and affiliate's own blobs round-trip. `lib/payoutKeyScope.test.ts` added. Command's `details.ts` (vendor
statements) was not copied: not needed.
**Files (new):** `affiliate/lib/payout/{schema,banks,phMobile,crypto.server}.ts` + their tests, copied from
`command/lib/payout/` (Command is the reader, so its format is the contract; `command/lib/payout/crypto.server.ts:140`
`aadFor`, `:162` `encryptDetails`). Header comment on each: "⚠️ A COPY OF command's; change one, change all."
- `crypto.server.ts` reads `PAYOUT_ENCRYPTION_KEY` and is the **only** reader. A new guard test
  `lib/payoutKeyScope.test.ts` (modelled on `lib/serviceRoleKeyScope.test.ts`) fails if any other file names the key
  or a `"use client"` file imports it, and checks no `NEXT_PUBLIC_` variable carries it.
- `schema.ts` keeps all three method types for parsing (identical to Command's). The route refuses `maya` (B2).
- `decryptDetails` is copied too, but only for the shared test vector. **No route decrypts or returns details.**

**Verify:** unit tests copied and passing; one **test vector** (test key, user id, details, and the `v2.` blob that
Command's `encryptDetails` produced for them, generated once by running Command's code read-only) checked into
`affiliate/lib/payout/crypto.server.test.ts`. Affiliate's `decryptDetails` must read it, and affiliate's
`encryptDetails` output must decrypt with the same function. Command's files are not edited (D18).

### B2 — `app/api/payout-method/route.ts` (PUT save, DELETE remove)  ✅ DONE (2026-12-07, live local L5.3–L5.6, L5.9 ✅ via `/sim-manual-test`; machine: local: affiliate `npm test` 267/267, `tsc` 0, lint 0, `npm run build` ✓; key matched Command's by hash); live L3–L6 ⬜
**Done:** the decisions are in `lib/payout/payoutMethodHandler.ts` (pure, 18 unit cases: 200/400/401/403/409/500,
Maya, body user id ignored, no submitted value echoed, same-origin), and the route only wires the session, the key and
the RPCs. Same-origin check added (Origin must match `NEXT_PUBLIC_APP_URL`); the sign-up routes have none → **F7**.
Build: `/api/payout-method` is a server (ƒ) route; the key's value is in no file under `.next`, and neither the key
name nor the crypto module is in any client bundle.
**File (new):** `affiliate/app/api/payout-method/route.ts`, modelled on `vendor/app/api/payout-method/route.ts`. Rules
copied from its header: log `{ stage }` only, never details; never return `details_enc` or details.
1. `getUser()` with the SSR client (`lib/supabase/server.ts`): no user → 401.
2. Body → `parsePayoutDetails(methodType, fields)`. `maya` → 400 "Maya isn't available. Choose a bank account or
   GCash.". Field errors → 400 with per-field messages (the form shows them; preview screen 7).
3. `display` built server-side (masked), `details_enc = encryptDetails(details, user.id)`.
4. `getAdminClient().rpc("set_my_affiliate_payout_method", { p_user_id: user.id, … })`. `p_user_id` is **only ever the
   session user**: no id is read from the body.
5. Errors by hint → a sentence for a person: `affiliate_not_active` → 403; `affiliate_withdrawal_processing` /
   `affiliate_withdrawal_open` → 409, the function's words; anything else → 500 "We couldn't save your payout details.
   Please try again." Key missing → 500 "Server configuration error" (as the sign-up routes do).
6. Returns `{ methodType, display }` only.
- DELETE: steps 1, 4 (`remove_my_affiliate_payout_method`), 5.
- Same-origin only: the route is a cookie-session API, so it checks `Origin` against `NEXT_PUBLIC_APP_URL`, as the
  sign-up routes do. Confirm at execution; if they don't, add the check here and file a finding.

**Verify:** unit tests over a pure handler core (parse → mask → call, with fakes) for each status code; the key-scope
and no-ciphertext guards stay green. Live: L3–L6.

### B3 — Settings regrouped like vendor's (D13)  ✅ DONE (2026-12-07, live local L5.1, L5.2 ✅ via `/sim-manual-test`; machine: local: affiliate Playwright 95/95 incl. 15 new in `visual-tests/payout-settings.spec.ts`; `npm test` 267/267, `tsc` 0, lint 0, build ✓; the live look and real keyboard/screen-reader checks are stage 5)
**Done:** `SettingsPage` is the overview (Referral and Payouts groups) plus the two detail views; today's body moved to
`components/settings/ReferralCodeSettings/` unchanged. The shell holds the view: `goPage(page, view?)` with
`SettingsView` in `lib/navigation.ts`; nav entries still land on the overview; history state carries the view.
Focus goes to the view's heading and back to the row's button (spec). `SettingsPage.tsx` destructures its hook (the
result holds refs; the React lint refuses `s.x` reads). Existing specs now go through the overview.
**Files:** `affiliate/components/settings/SettingsPage/{SettingsPage.tsx, useSettingsPage.ts, SettingsPage.module.css}`
(today `SettingsPage.tsx:13-79` renders the code content directly).
- **SettingsPage** becomes vendor's overview (`vendor/components/settings/SettingsPage/SettingsPage.tsx`): a **Referral**
  group (Referral code → Manage code) and a **Payouts** group (Payout details → Add details / Manage details, the
  masked destination when set, the amber "Not set up" hint when not). Plus the detail views, each with "Back to
  settings" and focus moved to the view's `<h1 tabIndex={-1}>`. Back returns focus to the row's button that opened it,
  as vendor's `payoutTrigger` / `passwordTrigger` refs do.
- **`useSettingsPage`** holds `view: "overview" | "code" | "payout"` and the focus refs. Today's code state moves to
  `ReferralCodeSettings`'s own hook.
- **ReferralCodeSettings** (new, `components/settings/ReferralCodeSettings/` with its own hook and CSS module) is today's
  `SettingsPage` body moved verbatim: code card, change form or locked note, Your codes, the saved banner.
- **Entry points into a view:** Vendors' "Change code" and the guide's Settings links today call `goPage("settings")`.
  The shell's `goPage` gains an optional `settingsView` (`useSignedInShell.ts`), so "Change code" opens the code view
  directly and Withdraw's button opens the payout view.
- Component separation: each `.tsx` render-only; state in `useX.ts`; styling in `X.module.css`, values from vendor's
  `SettingsPage.module.css` mapped to `--rs-*` (as the preview's `preview.css` `.st-*` rules do).

**Verify:** Playwright (`visual-tests/settings.spec.ts`, new or extended):
- The overview shows both groups.
- Manage code opens the code view, and Back returns focus to the row's button.
- Vendors' "Change code" lands on the code view.
- 44px floor.
- Every existing settings and code spec still passes once its navigation goes through the overview.

### B4 — Payout details card (vendor's PayoutDetailsCard, bank + GCash)  ✅ DONE (2026-12-07, live local L5.3–L5.6 ✅ via `/sim-manual-test`; machine: local: affiliate Playwright 95/95 incl. 15 new in `visual-tests/payout-settings.spec.ts`; `npm test` 267/267, `tsc` 0, lint 0, build ✓; the live look and real keyboard/screen-reader checks are stage 5)
**Done:** `PayoutDetailsCard` + `usePayoutDetailsCard`, `PayoutMethodFields` (native select of all PH_BANKS, D15),
`PayoutSavedView`, `RemovePayoutConfirm` + `useRemovePayoutConfirm` (native modal dialog; Cancel gets focus, closing
returns it to Remove), each with its CSS module, no inline styles. Every case on the verify list has a spec. An
inline saved message replaces vendor's toast (preview screen 8). See **F8** on the load-error state.
**Files (new):** `affiliate/components/settings/PayoutDetailsCard/{PayoutDetailsCard.tsx, usePayoutDetailsCard.ts,
PayoutMethodFields.tsx, PayoutSavedView.tsx, RemovePayoutConfirm.tsx, *.module.css}`, from
`vendor/components/settings/PayoutDetailsCard/`. The structure, copy and states follow the approved preview
(screens 4–9):
- radiogroup of 2;
- per-method fields (native `<select>` for the bank, D15);
- per-field errors;
- vendor's "saved details are never shown again" line while changing, with Cancel;
- the masked saved view with Change and a Remove icon button;
- the blue review note (preview).
- **Remove opens a confirm** (D14): "Remove your payout details? You won't be able to withdraw until you add them
  again." with Cancel / Remove; focus goes into the dialog and back to Remove on cancel.
- Loading skeleton and load error copied from vendor's card.
- Data through `affiliateApi` (B5's services), so `/ui-gallery` can fake it.
- Separation: vendor's card is Tailwind; affiliate uses CSS modules (the app's convention, `affiliate/AGENTS.md`), so
  classes become module rules and the `.tsx` files carry no `style={{}}`.

**Verify:** Playwright with the gallery fake:
- empty → save bank → saved view;
- switch to GCash;
- field errors show per field;
- Change → Cancel keeps the old details;
- Remove → confirm → empty;
- Remove → Cancel keeps them;
- a 409 shows the sentence;
- 44px floor, both themes.

### B5 — Services, `affiliateApi`, the gallery fake, the shared vector  ✅ DONE (2026-12-07, local: affiliate `npm test` 267/267, `tsc` 0, lint 0, `npm run build` ✓; key matched Command's by hash)
**Done:** `services/payoutMethod.service.ts` (camelCase like the other services, not `payout-method.service.ts`),
`savePayoutMethod`/`removePayoutMethod` on `affiliateApi`, a stateful gallery fake with the route's refusals, and
`PayoutDetailsInput` / `PayoutSaveResult` / `PayoutRemoveResult` in `lib/types.ts`. The vector is under B1. Only
affiliate's tests run: Command is untouched (D18). `affiliate/AGENTS.md`'s key rule was rewritten now (gate 2), as it
had become false; the rest of I2 stays in stage 5.
**Files:** `affiliate/services/payout-method.service.ts` (new: `savePayoutMethod`, `removePayoutMethod` via
`fetch("/api/payout-method")`), `components/affiliateApi.ts:7,30` (add both), `app/ui-gallery/fakeAffiliateApi.ts`
(stateful fake), `lib/types.ts` (request/response types). `getMyPayoutDestination` (`services/withdrawals.service.ts:105`)
stays the reader (`display` only).

**Verify:** `npm test` in both apps; the no-ciphertext guard (`lib/servicesSelectNoCiphertext.test.ts`) green.

### B6 — Command: "Changed by the affiliate" in payout history  ✖ ABORTED (2026-12-07) — dropped by D18 to keep Command unchanged; F5 shows Command's card already reads correctly. Kept for the record
**File:** Command's affiliate payout history display (find the component that renders `affiliate_payout_method_log`
at execution: `command/lib/affiliateWithdrawalDisplay.ts` or the affiliate detail view). When
`changed_by = user_id`, show **"Changed by the affiliate"**, and "Removed by the affiliate" when `to_type` is null.
No change to Command's writer or reveal route: same format, same key.

**Verify:** a unit test on the label function; `npm test`, `tsc`, lint, build in Command. Live: S4.4.

### B7 — Withdraw and error copy point to Settings, not support  ✅ DONE (2026-12-07, live local L5.7 ✅ via `/sim-manual-test`; machine: local: affiliate Playwright 95/95 incl. 15 new in `visual-tests/payout-settings.spec.ts`; `npm test` 267/267, `tsc` 0, lint 0, build ✓; the live look and real keyboard/screen-reader checks are stage 5)
**Done:** `DestinationCard` gains **Add payout details** (none) / **Change in Settings** (set), both opening the payout
view; `lib/affiliateErrors.ts` and `lib/affiliateDisplay.ts` now say "Add a bank account or GCash in Settings."; the
guide's Settings paragraph names Payouts (the guide's own rule: change it with the page). A grep for "contact Ezzy
support" in components/lib/app finds nothing. Withdraw's "Tell Ezzy where to pay you." warning is unchanged.
**Files:**
- `affiliate/components/withdraw/DestinationCard/DestinationCard.tsx:16-23`: "Not set yet" → "Add a bank account or
  GCash in Settings…" plus an **Add payout details** button (opens the payout view). When set, "To change this, contact
  Ezzy support" → "Change it in Settings" with a link.
- `lib/affiliateErrors.ts:38` and `lib/affiliateDisplay.ts:126`: "Contact Ezzy support to set where your money goes" →
  "Add your payout details in Settings."
- `components/guide/GuideDialog/guideItems.ts`: any Withdraw or Settings text that says support sets payout details.

**Verify:** the existing withdraw specs updated; a grep for "Contact Ezzy support to set" returns nothing.

## IMPORTANT

### I1 — Tests  ✅ DONE (2026-12-07, local, re-run at the end of the build, no output piped through `tail`: affiliate `npm test` 267/267, `npx tsc --noEmit` 0, `npm run lint` 0, `npm run test:visual` 95/95, `npm run build` ✓, the key's value in 0 files under `.next/static`; backbone T1 156/156 and `npx supabase db lint --local` clean. Command has no changes (D18), so its suites were not part of this. T1's first re-run failed case 40, "blocker: no payout details": it assumes seeded nina has no payout details, and L5.7 had left her a bank row. The agent removed it through the affiliate app (one more log row); the re-run then passed. See F11)
Summarised from B1–B7. Unit tests in affiliate and Command, Playwright in affiliate, T1 in backbone. The full suites
run green before each stage ends. The suites are never piped through `tail`.

### I2 — Docs  ✅ DONE (2026-12-07: `architecture/auth-and-roles.md` (new "Affiliate payout self-entry" section, the writes line, I6's self-referral note), `schema.md` (M1 row, the payout table's writers, the new type in the seeded list), `production-env-checklist.md` and `affiliate-staging-guide.md` (the key on the affiliate project, same value as Command; the staging guide's stale "no service role key" corrected too), `portals.md` (affiliate inventory), discovery Q17/Q26/Q32 (dated reversal notes), plan 3b I6 (update note) and I10 (status pointer). `email-notifications-guide.md` needed no change: it lists only the bespoke-template types, and this one uses the generic template. `affiliate/AGENTS.md` was done in stage 2)
- `affiliate/AGENTS.md:101`: the key rule rewritten. `PAYOUT_ENCRYPTION_KEY` is now server-only, read only by
  `lib/payout/crypto.server.ts`, used by `app/api/payout-method` only, and must equal Command's per environment.
- `architecture/auth-and-roles.md`: affiliate self-entry, the D12 controls, I6's updated note.
- `architecture/schema.md`: M1 row; the two functions; the new notification type.
- `architecture/production-env-checklist.md` and `architecture/affiliate-staging-guide.md`: the key on the affiliate
  project, the same value as Command.
- `architecture/email-notifications-guide.md`: the new type.
- `architecture/portals.md`: the affiliate inventory.
- Discovery Q17 / Q26 / Q32: a dated reversal note pointing here.
- Plan 3b I6 and I10: point here.

## FINDINGS

- **F1 — Vendor's route writes with the service role directly; affiliate can't.** `vendor/app/api/payout-method/route.ts:156-157`
  updates `vendor_payout_methods` through the admin client. `affiliate_payout_methods` has every write privilege revoked
  from `service_role` too (`20261118000003…:166-174`, append-only logs). That is why M1 adds definer functions instead of
  granting writes. Keep it that way.
- **F2 — Vendor's bank picker is a Radix Combobox** (`vendor/components/ui/Combobox/Combobox.tsx:3`
  `@radix-ui/react-popover`); affiliate has no Radix (`affiliate/AGENTS.md`, Stack). D15: native `<select>`. The preview's
  open list (screen 5) is approximate; the real control is the platform's.
- **F3 — Should Command's own writer also send the change email?** (Moot since D12's revision, 2026-12-07: there is no
  change email any more. Left for you to close.) M1 sends it only for self-entry. When Command
  enters details for an affiliate, no email goes out today. Recommend the same email from Command's writer too, so the
  affiliate always hears about a change, whoever made it. That changes `set_affiliate_payout_method()`. Not done here: a
  follow-up for the user to decide (⬜, not a gate for this plan).

- **F4 — Cross-app: the shared key widens what an affiliate-app compromise exposes (2026-12-07 check).**
  `architecture/production-env-checklist.md:110` says `PAYOUT_ENCRYPTION_KEY` is byte-identical on vendor and Command.
  To stay readable by Command, the affiliate app would need that same value. The affiliate server already holds
  `SUPABASE_SERVICE_ROLE_KEY`, which can read `vendor_payout_methods.details_enc`. With both, a compromised affiliate
  deployment could decrypt **every vendor's** bank and GCash details, not just affiliates'. The vendor rows' AAD (the
  vendor id) doesn't stop that: it's not a secret. Today only vendor and Command hold both. → D17.
- **F5 — Command needs no change to show self-entered rows correctly.**
  `command/components/affiliates/AffiliatePayoutCard/AffiliatePayoutCard.tsx:39` renders "Entered by {name} on {date}.
  Identity confirmed by: {identity_confirmation}." With `changed_by` = the affiliate, the name is the affiliate's own.
  So M1's text is changed to read well there: **"the affiliate's own signed-in session (affiliate app)"** for a save and
  **"the affiliate's own signed-in session (affiliate app), removed"** for a removal. Command's reveal route
  (`command/app/api/affiliate-payout/route.ts`) is unchanged, provided the key and format match (D17).
- **F6 — No change needed in vendor, booker, the mobile apps or the email Edge Function (2026-12-07 check).**
  The email function falls back to its generic title/body template for any type without an override
  (`backbone/supabase/functions/send-notification-email/…getRenderer`, `overrides[type] ?? renderGeneric`), so the new
  type needs no function change or redeploy. Adding it to the documentation union in `types.ts` is optional.
  Command's notification settings page lists every `notification_type_settings` row
  (`command/services/notifications-admin.service.ts:13`), so the new type appears there by itself, with an on/off
  switch: expected and harmless. Vendor, booker and the mobile apps read no affiliate table. M1 is additive: no
  existing function, table or row changes.
- **F7 — The sign-up routes don't check Origin (found 2026-12-07, stage 2).** ⬜ OPEN — for the user.
  `app/api/auth/register` and `resend-confirmation` are POSTs with no `Origin` check. Low risk: neither is a
  cookie-session write (sign-up takes the details in the body; resend answers the same for any address), and a
  cross-site JSON POST needs a CORS preflight that fails. The new payout route does check (B2). Recorded, not changed.
- **F8 — The payout reader can't tell "none" from "failed" (found 2026-12-07, stage 3).** ⬜ OPEN — for the user.
  `services/withdrawals.service.ts` `getMyPayoutDestination` returns null on a read error as well as when nothing is
  saved. So the payout card can't show vendor's load-error state: after a failed read it shows the empty form. Saving
  from it is still correct (the function replaces any existing row), and the overview would say "Not set up". The
  reader is shared with Withdraw, so it was not changed here.
- **F9 — The change email couldn't be seen locally (found 2026-12-07, stage 5).** ⬜ OPEN — moot since D12's revision
  (2026-12-07, M2: no email any more; S4 no longer checks one). Left for you to close.
  L5.3 and L5.6 made the in-app notifications (SQL: type `affiliate_payout_details_changed`, masked body, actions `saved`
  and `removed`; the bell showed them), but no email reached the local mail catcher (0 messages). The local email chain
  is not running: no `functions serve`, and the seed turns the email trigger off
  (`architecture/email-local-run-quickstart.md` §1–3). Not a fault in this work; staging delivers to the override inbox.
- **F10 — The gallery fake masks GCash differently from the route (found 2026-12-07, stage 5).** ⬜ OPEN — for the user.
  The live route (Command's masking, copied) shows `09•••••••42`; `app/ui-gallery/fakeAffiliateApi.ts` returns
  `•••• ••• 4567`, which `visual-tests/payout-settings.spec.ts:96` asserts. The tests pass but check a format users never
  see. Fix: make the fake call the copied mask helper and update the assertion. Cosmetic, test-only.
- **F14 — Production needs production's EXISTING key; never rotate it to unblock (2026-12-07).** ⬜ OPEN — for you,
  → Handled by `.plans/2026-12-08-affiliate-payout-own-key.md` (2026-12-08): production's vendor key is never touched; affiliate gets its own key. Status left for you to close.
  before stage 7. The staging rotation (F12) does not touch production: each environment has its own key, and only the
  three staging projects changed. Production vendor payout details need no re-entry **as long as production's key is
  left alone**. P3 needs that same production value in the affiliate project. If production Command's copy is Sensitive
  too, find it first: your password manager, or vendor's production copy if it isn't Sensitive. Rotating production's key
  would make every real vendor's (and any Command-entered affiliate's) payout details unreadable: Command's reveal and
  the PESONet workbook would fail for them until each vendor re-entered. If no copy exists, stage 7 needs its own decision.
- **F13 — "Back to settings" wraps to two lines at phone width (found 2026-12-07, S4.6).** ⬜ OPEN — for you.
  Cosmetic: at 390px the back button on Settings' detail views (code and payout) is "Back to / settings" on two lines.
  It still meets the 44px floor and works. Screenshot: S4.6's phone form in the session scratchpad.
- **F12 — New staging payout key: 9 staging rows can't be decrypted (2026-12-07, S2).** ⬜ OPEN — for you.
  Staging Command's `PAYOUT_ENCRYPTION_KEY` was Sensitive in Vercel, so it couldn't be copied into the affiliate
  project. You generated a new key for command, vendor and affiliate (staging only). Every staging payout row saved under
  the old key is now unreadable: Command's "Show full details" and the PESONet workbook fail for them. The masked display
  still looks normal. To re-enter (test data): vendors Acme Sports center, Citywide Sports Center, Ezzy Clinic Test,
  Harbor Sports Complex, Inday Roselene Medical Clinic, Papa Domz Car Rental, Referral Test 001, Summit Athletics Club;
  affiliate REF one. Lesson for production: keep the key in a password manager when it is generated.
  *2026-12-08:* Citywide Sports Center re-entered (made-up BDO account, via the vendor app) during own-key plan S4;
  8 left (7 vendors + REF one).
- **F11 — T1 depends on seeded nina having no payout details (found 2026-12-07, I1).** ⬜ OPEN — for the user.
  Case 40 (`backbone/supabase/tests/affiliate_data_layer_test.sql:469`) reads nina's `withdraw_blocker` and expects
  `no_payout_details`, so any manual test that leaves her details makes T1 fail with no code at fault. Nina was put back
  (details removed through the app). A sturdier test would delete her row inside its own rolled-back transaction first.
  Not changed here.

## Execution order
0. **Approval** of the plan, M1, the key and route, the cross-app scope, and the backbone branch (§Approval gates).
1. **Stage 1 — Data layer (local).** 🤖 write M1 → 👤 `npx supabase migration up` (local) → 🤖 T1 + `db lint`.
2. **Stage 2 — Server side (local).** 👤 adds `PAYOUT_ENCRYPTION_KEY` to `affiliate/.env.local`. It must be the
   **same value** as `command/.env.local`; the agent checks this with a hash comparison and never prints the key.
   🤖 B1, B2, B5 (services + vector). **Verify:** both apps' unit tests, tsc, lint, build; the guards.
3. **Stage 3 — UI (local).** B3, then B4, B7. **Verify:** affiliate Playwright full suite.
4. ~~Stage 4 — Command label~~ ✖ dropped (D18).
5. **Stage 5 — Manual local checks** with `/sim-manual-test` (L1–L8). Then I2 and commit drafts per repo; the user
   commits with `/auto-git`. **Stops** until the user pushes.
6. **Stage 6 — Staging** (S1–S4). **Stops at the staging gate.**
7. **Stage 7 — Production, always last** (P1–P5).

Couplings: B2 needs M1 wherever it runs. B4 needs B2/B5. Within an environment: M1, then the key, then the
affiliate deploy. Command is not deployed by this plan.

## Release (§12)

**Safe-pause table**

| State | Safe? | Why / recovery |
|---|---|---|
| M1 applied, old apps | ✅ | Uncalled functions, one unused type row. |
| New affiliate app, M1 missing | ⚠️ | Save/remove fail with "We couldn't save…" (500). Nothing is written. Recover: apply M1. |
| New affiliate app, key missing | ⚠️ | Save fails "Server configuration error". Nothing written. Recover: add the key, rebuild. |
| New affiliate app, **key different from Command's** | ⛔ | Saves succeed and **Command can't decrypt them**: found only at payout. Recover: fix the key, then the affiliate re-enters (rows saved with the wrong key are unreadable). Prevent: S2's hash check and S4.4's end-to-end reveal before anyone real uses it. |

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | `npx supabase migration list --linked` → `db push` (linked = staging) | ⛔ only `20261206000001` and `20261207000001` pending; 🤖 read-only: functions exist, `authenticated` can't execute them **✅ 2026-12-07** — you pushed both; `migration list` shows them applied; 🤖 as `claude_ro` (read-only): the three functions exist, all SECURITY DEFINER; `anon` and `authenticated` can't execute any; `service_role` can execute save and remove but not the target check (as T1 expects); neither function calls the notifier; 0 type rows, 0 notifications |
| S2 | 👤 | Affiliate Vercel project, staging: add `PAYOUT_ENCRYPTION_KEY` (**Sensitive**, the same value as Command staging's) | 🤖 the served JavaScript has no key name or value; 👤 confirms the two values match, without pasting either **✅ 2026-12-07** — a new key in all three staging projects (F12); key name in 0 of 44 served scripts |
| S3 | 👤 | Deploy affiliate staging (cache off) | 🤖 the served bundle shows the new Settings **✅ 2026-12-07** — you pushed and deployed (`dpl_94vMfH9X…`); 🤖 the served JS has the new Settings and payout card strings, no "We email you", no old "contact Ezzy support" line, key name in 0 of 14 scripts; `PUT /api/payout-method` from another Origin 403, same Origin without a session 401 |
| S4 | 👤 + 🤖 | Staging checks S4.1–S4.6 below | ⛔ all green **✅ 2026-12-07 (S4.5 parked)** — S4.1–S4.4 and S4.6 ✅; S4.5 ⏸ parked by you (needs a processing withdrawal) |

**S4 checks:**
1. A staging test affiliate adds a bank account. The saved view is masked, and no notification is written (SQL, read-only).
2. They switch to GCash; the history has two rows.
3. Remove → confirm. Withdraw shows "Not set yet" with the button.
4. In Command, an admin reveals that affiliate's details: **decrypts correctly** (the end-to-end key and format check).
   The history says "Changed by the affiliate".
5. With a withdrawal processing, a change is refused with the sentence.
6. Phone width: the Settings overview, the payout form and the confirm.

⛔ **Staging fully green before anything touches production.**

### Production (last stage)

> **Production progress (2026-12-10)**, shared by the affiliate plans (plans 1–3, sign-up, self-entry, own key):
> - ✅ Migrations pushed to production on 2026-12-09 (the user's `db push`, confirmed by the user 2026-12-10; the agent
>   doesn't read the production database).
> - ✅ The affiliate app is live at `affiliate.ezzy.ph`. The user set the production env vars (screenshot 2026-12-09: all 8,
>   the payout key and the service-role key Sensitive, no `PAYOUT_ENCRYPTION_KEY`). A read-only external check on
>   2026-12-09 found the bundle pointing only at production Supabase, `vendor.ezzy.ph` baked in, no key names, and a
>   same-origin save with no session refused with 401.
> - ~~⬜ Command is not promoted~~ (superseded by the update below; own-key plan F13 was on 2026-12-10, production `/api/affiliate-payout` gives 404 (staging
>   gives 403) and the home page is about 14½ days old, so production Command predates v0.35.0. Its
>   `AFFILIATE_PAYOUT_ENCRYPTION_KEY` and `PORTAL_URL_AFFILIATE` aren't confirmed either.)
> - ✅ **Update, 2026-12-10:** Command promoted (`b5ad78a`, `release/version-0.36.1`). Read-only external check:
>   `/api/affiliate-payout` now gives 403 like staging (it was 404), the home page is freshly built, and the CSP names
>   only production Supabase. The bundle has no staging host and no key names. Command's env vars are proven only by the production checks.
> - ⬜ Production checks (each plan's own) haven't run. Not confirmed yet: vendor promote (plan 1 P4), the
>   `send-notification-email` deploy (plan 1 P3), the production Auth allowlist (plan 3 P4), and the sign-up SMTP and
>   template (sign-up P3).
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Parity: `migration list --project-ref <prod>` | ⛔ prod = staging minus this plan's migration (and plans 1–3's, if they haven't shipped) |
| P2 | 👤 | `db push --project-ref <prod>` | ⛔ as S1 |
| P3 | 👤 | ⚠️ **Replaced 2026-12-08 by own-key plan P0–P2** (a new `AFFILIATE_PAYOUT_ENCRYPTION_KEY`; the affiliate project gets no `PAYOUT_ENCRYPTION_KEY`). Original text: Affiliate production env: `PAYOUT_ENCRYPTION_KEY` = **production Command's** value. ⛔ **Never a new key here** (F14): first confirm you can get production's existing value; if you can't, stop | as S2 |
| P4 | 👤 | Vercel **Promote** the tested affiliate staging deployment | — |
| P5 | 👤 + 🤖 | One real self-entry by the user's own affiliate account, then a Command reveal of it, then remove it | ⛔ decrypts |

## Verification
- **Machine:**
  - affiliate: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm run test:visual`.
  - Command: `npm test`, `tsc`, lint, build.
  - backbone: T1, `db lint`.
  - Guards: the key scope (B1), the service-role scope, no ciphertext selected, and no key in `.next/static`.
- **Local live (L, stage 5):**
  - L1 overview;
  - L2 code view and entry points;
  - L3 save bank, with the email in the local notifications;
  - L4 GCash;
  - L5 field errors;
  - L6 remove confirm;
  - L7 Withdraw link;
  - L8 Command reveal of a locally entered row (decrypts).
- **Staging:** S4. **Production:** P5 only (the first real use).

**Manual local checks — stage 5 (L5)**  ✅ 9/9 (run 2026-12-07) — `/sim-manual-test`, visible Chromium on WSLg over CDP, one profile per app. The agent started affiliate :3003 and Command :3000 and signed in seeded nina and root with the seed passwords (the user's choice for this run; passed by env var, never printed or written). Screenshots in the session scratchpad.
Setup: local Supabase; affiliate on :3003 and Command on :3000, both started by the agent; visible Chromium on WSLg,
one profile per app (affiliate AGENTS.md: a shared localhost cookie signs the other app out). **The user signs in**:
nina (seeded affiliate, `NINAL2TEST`, no payout details) in the affiliate window, root in the Command window. The agent
never sees a password. Data: nina's payout row, log rows and notifications are created by the checks; nina had none
before (SQL 2026-12-07). Evidence: screenshots, read-only SQL, the affiliate server log, the local mail catcher.
Never: staging or production; nothing one-way.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L5.1 | B3 | nina → Settings | Referral group with `NINAL2TEST` and Manage code; Payouts group "Not set up…" (amber) with Add details | ✅ 2026-12-07 — both groups; `NINAL2TEST` · Manage code; "Not set up…" in amber (rgb 180,83,9) · Add details |
| L5.2 | B3 | Manage code → Back; then Vendors → Change code | Code view, focus on its heading; Back returns focus to Manage code; Change code lands on the code view | ✅ 2026-12-07 — focus H1 "Referral code"; Back → focus on Manage code; Vendors → Change code → code view, focus on H1 |
| L5.3 | B2, B4 | Add details → Bank: BDO, an L5 test name, a test number → Save | Saved view masked; server log `PUT /api/payout-method 200`; SQL: one `v2.` row by nina, a log row `changed_by` nina with the self-entry text, one masked notification; the bell shows it; mail catcher checked | ✅ 2026-12-07 — `PUT 200`; masked `••••••••5678`, full number absent from the page; SQL: one `v2.` row (161 chars, no plain digits), created/updated by nina, log row with the self-entry text, notification masked; bell "1 unread". Email: F9 |
| L5.4 | B4 | Change → GCash → name + `09171234567` → Save | Saved view GCash `•••• ••• 4567`-style mask; SQL: row now gcash, two log rows | ✅ 2026-12-07 — form opened empty with the re-enter line; `PUT 200`; saved view `09•••••••42` (F10); SQL: gcash, log ∅→bank, bank→gcash |
| L5.5 | B4 | Change → bad name and number → Save | An error under each field; no request in the server log | ✅ 2026-12-07 — an error under bank, name and number; "Mobile number can't contain letters." as typed; 0 requests in the server log |
| L5.6 | B4 | Remove → Cancel; Remove → Remove | Cancel keeps it, focus back on Remove; confirm empties it; SQL: row gone, a removal log row, a "removed" notification | ✅ 2026-12-07 — dialog focus on Cancel; Cancel kept the details, focus back on Remove; Remove → `DELETE 200`, empty form; SQL: no row, log gcash→∅ "…, removed", one `removed` notification |
| L5.7 | B7 | Withdraw with no details → Add payout details; save; Withdraw → Change in Settings | Each opens Settings' payout view | ✅ 2026-12-07 — no details: "Not set yet" + Add payout details → payout view, focus on H1; after a save: Change in Settings → payout view with `••••••••5678` |
| L5.8 | D17 | Save a bank account as nina; Command (root) → nina → payout card → reveal | Decrypts to exactly what was typed; card reads "Entered by Nina… Identity confirmed by: the affiliate's own signed-in session (affiliate app)" | ✅ 2026-12-07 — Command: "Entered by Nina Villanueva … Identity confirmed by: the affiliate's own signed-in session (affiliate app)."; Show full details → BDO Unibank / L5 Test Nina Santos / 005512345678, exactly as typed; `GET /api/affiliate-payout 200`; a view-log row by root |
| L5.9 | B2 | `curl` PUT/DELETE from another Origin, and from the right Origin with no session | 403 Forbidden; then 401; nothing written | ✅ 2026-12-07 — PUT and DELETE: other Origin 403, no Origin 403, right Origin without a session 401 "Please sign in again."; SQL: row and `updated_at` unchanged, log count unchanged |

Test data left (local, nina `…0017`): **no payout row** (the L5.7 bank row was removed through the app on 2026-12-07 for T1, F11); 5 rows in
`affiliate_payout_method_log` (append-only); 5 `affiliate_payout_details_changed` notifications; 1 `affiliate_payout_view_log`
row by root. Nina is back to the seed's "no payout details". The 5 notifications are deleted when M2 is applied; the log and
view-log rows stay until a `db reset` (the user's call). These checks ran before M2: L5.3's and L5.6's notification evidence
describes the notice M2 removes.

## Docs
**Docs:** to be recorded at close (I2 lists them).
