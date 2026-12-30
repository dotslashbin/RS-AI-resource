# Database Schema

> **Deploying these migrations?** See `database-reset-and-deploy.md` — which
> command is safe in which environment, what `seed.sql` will and will not do to a
> remote project, and the ordering that matters (notably: enable `pg_cron` before
> any reset, or the chain fails half-applied).


All schema lives in `./backbone/supabase/migrations/`. Migrations are applied in filename order and must never be edited after being applied — create a new migration instead.

---

## Migration History

**October consolidation (2026-10-10; committed and deployed to staging 2026-10-12):** the repo replaces the four historical `20261003000001_booker_cancel_booking.sql`, `20261003000002_refund_requests.sql`, `20261003000003_resolve_dispute_status_note.sql` and `20261004000001_refund_from_delivered.sql` files with `20261003000001_booker_refunds_and_cancellation.sql`. Their entries below are retained as historical provenance, not four additional files to apply alongside the replacement. Claude reports successful local replay/validation on 2026-10-09; Codex independently checked source-body equivalence and repaired declarations/comments, not the live database. The replacement remains untracked and the originals are uncommitted deletions at this checkpoint. Staging/production migration history and durable replay evidence remain B7 inputs in [CHECKOUT-HANDOFF.md](../CHECKOUT-HANDOFF.md#evidence-completion-request--2026-10-10). This inventory is not deployment approval or authority to rewrite any applied migration.

| File | Description |
|------|-------------|
| `20261003000001_booker_refunds_and_cancellation.sql` | Consolidation of the four historical October cancellation/refund migrations named above. **Applied to local, staging and production** (production confirmed in its migration ledger 2026-10-23). Staging equivalence verified 2026-10-12 — all four live function bodies hash-identical to the originals, column/constraint/trigger/ACLs matching, via `db dump` + `db diff --linked`. Adds `booking_disputes.kind`; preserves the final `validate_booking_status_transition()`, `booker_cancel_booking()`, UUID-returning three-argument `raise_booking_dispute()` and `resolve_booking_dispute()` definitions, comments and RPC grants. Local replay reported by Claude. No custom-checkout expiry implementation is introduced by consolidation. |
| `20260504000001_lookup_tables.sql` | Seed data: `statuses`, `portals`, `roles` |
| `20260504000002_schema.sql` | Core tables: `profiles`, `user_portals`, `user_roles`, `vendors`, `vendor_members` + all RLS helper functions |
| `20260504000003_rls.sql` | RLS policies for core tables |
| `20260506000001_offerings.sql` | `offerings` (free-text `category`) |
| `20260507000001_staff.sql` | `staff` |
| `20260507000002_schedules.sql` | `schedules` (with recurrence model) |
| `20260507000004_bookings.sql` | `bookings`, `booking_documents` |
| `20260511000001_vendor_approval.sql` | Fields/policies supporting vendor approval flow |
| `20260513000001_vendor_profile_fields.sql` | Additional profile fields for vendor portal |
| `20260515000001_booker_vendor_read_policy.sql` | RLS: allows active bookers to read active vendors |
| `20260515000002_offerings_requirements_jsonb.sql` | Converts `offerings.requirements` from `text[]` to `jsonb` (`[{id, label, required}]`) |
| `20260515000003_profiles_phone.sql` | Adds `phone` column to `profiles` |
| `20260516000001_vendors_region_branches.sql` | Adds `region` (text) and `branches` (smallint) to `vendors` for Command portal use |
| `20260516000002_booking_capacity_trigger.sql` | `check_booking_capacity()` BEFORE INSERT trigger — blocks overbooking against `schedules.max_capacity` |
| `20260516000003_booking_unique_and_rejection.sql` | `UNIQUE (booker_id, schedule_id, booked_date)` constraint; adds `rejection_reason text` column |
| `20260516000004_booking_status_transition.sql` | `validate_booking_status_transition()` BEFORE UPDATE trigger — enforces directed state transitions |
| `20260516000005_booking_cancelled_by.sql` | Adds `cancelled_by uuid → profiles` column to `bookings` |
| `20260516000006_booking_status_log.sql` | `booking_status_log` table + AFTER UPDATE trigger + RLS; immutable audit trail of status changes |
| `20260518000001_booking_payment_reference.sql` | Adds `payment_reference text` and `is_paid boolean not null default false` to `bookings`; used by PayMongo Checkout Session flow |
| `20260525000001_notification_type_settings.sql` | `notification_type_settings` table + RLS + seed rows for all 7 notification types |
| `20260525000002_notifications.sql` | `notifications` table + RLS (SELECT/UPDATE/DELETE own rows; no INSERT policy — trigger/service-role only) + Realtime publication |
| `20260525000003_notification_triggers.sql` | `notify_on_new_booking()` AFTER INSERT + `notify_on_booking_status_change()` AFTER UPDATE triggers; both SECURITY DEFINER; guard on `is_enabled` before inserting |
| `20260620000001_api_role_grants.sql` | Table-level GRANTs for the API roles (PostgREST needs DML before RLS runs). `anon` → none; `authenticated` → exactly the operations each table's RLS policies permit (no TRUNCATE); `service_role` → full DML. Revokes the inherited `Dxtm` default (incl. TRUNCATE) from anon/authenticated and revokes their schema-`public` default privileges, so **new tables must grant explicitly** |
| `20260620000002_booker_contacts_rpc.sql` | `get_booker_contacts(uuid)` SECURITY DEFINER RPC — returns booker `full_name/email/phone` to a vendor-admin for bookers who booked their vendor (`profiles` RLS otherwise blocks the join) |
| `20260624000001_notification_email_settings.sql` | `notification_email_settings` table + RLS (authenticated read; command-admin update) + seed one row per portal. Per-portal outbound-email kill-switch |
| `20260624000002_notification_emails.sql` | `notification_emails` table + RLS (service-role only). Outbound-email delivery log; `unique(notification_id)` is the idempotency guard |
| `20260624000003_notification_email_dispatch.sql` | `dispatch_notification_email()` AFTER INSERT trigger (`notifications_dispatch_email`) on `notifications`; enables `pg_net` + `supabase_vault`; `net.http_post`s the notification id to the `send-notification-email` Edge Function. Function URL + shared secret read from Supabase Vault; no-ops if Vault secrets are absent |
| `20260706000001_vendor_kyc.sql` | Vendor KYC: `kyc_document_types` (per-type suggested-document guidance, seeded), `vendor_kyc` (per-vendor header — applicant type + whole-packet review state), `vendor_kyc_documents` (one row per uploaded file) + RLS + grants. See `vendor-kyc.md` |
| `20260706000002_vendor_kyc_storage.sql` | Private `vendor-kyc` Storage bucket (10 MB; jpeg/png/pdf) + `storage.objects` RLS policies keyed on `(storage.foldername(name))[1]::uuid` = vendor id |
| `20260716161916_remote_schema.sql` | db-diff redeclaration (existing functions re-emitted via `CREATE OR REPLACE`); the only material change is recreating the `pg_net` extension in schema `public` |
| `20260718000001_bookings_realtime.sql` | `alter publication supabase_realtime add table public.bookings` — enables Realtime on `bookings` (previously only `notifications` was published). Booker subscribes to `UPDATE` (own bookings, live status changes); vendor subscribes to `INSERT`+`UPDATE` (own vendor's bookings, live incoming bookings + status/payment changes). Delivery is scoped by the existing `bookings` RLS SELECT policies — no new policies or grants needed |
| `20260722000001_vendor_address_fields.sql` | Adds `address_line1`, `barangay`, `city`, `city_code`, `province`, `province_code`, `zip_code` to `vendors`; backfills `address_line1` from the old `address` value. No RLS/grant changes (row-scoped policy, table-level grants already cover new columns) |
| `20260722000002_vendor_barangay_strict.sql` | Corrective migration (not an edit of `20260722000001` — see `AGENTS.md`): adds `barangay_code`, since barangay was revised from free text to a strict pick-from-list needing the same code-based edit-time resolution as `city_code`/`province_code` |
| `20260724000001_kyc_document_types_grant_fix.sql` | Grants `insert, update, delete` on `kyc_document_types` to `authenticated` — closes a gap where the table's RLS policy already permitted command admin/root writes but the table-level grant only covered `select`, so writes failed with `permission denied` regardless of RLS |
| `20260724000002_vendor_members_vendor_id_index.sql` | Adds `vendor_members_vendor_id_idx` on `vendor_members(vendor_id)` — the existing `(user_id, vendor_id)` PK couldn't efficiently support the `vendor_id`-only lookup `notify_on_new_booking()` runs on every booking insert |
| `20260724000003_booking_capacity_lock.sql` | Redefines `check_booking_capacity()` to `select ... for update` the `schedules` row before counting existing bookings — closes a TOCTOU race where two concurrent inserts for the last slot could both pass the capacity check before either committed |
| `20260724000004_divisions.sql` | ⚠️ **NOT ON THIS BRANCH — see the caveat under `divisions` below.** `divisions` (Ezzy business-vertical taxonomy, seeded with 13 rows) + `vendors.division_id` FK (nullable, `ON DELETE RESTRICT`, indexed) + RLS/grants. Every vendor is associated with exactly one division. See the `divisions` table entry below |
| `20260725000001_platform_fee_settings.sql` | `platform_fee_settings` — single-row (`id smallint check (id = 1)`) global platform commission percentage + `set_updated_at()` trigger + RLS/grants. Seeded at `0` so no environment charges a fee until Command configures one |
| `20260725000002_booking_transactions.sql` | `booking_transactions` (immutable per-payment ledger: amount paid, fee %, fee amount, payout) + `create_booking_transaction()` SECURITY DEFINER trigger on `bookings` `AFTER UPDATE OF is_paid`, firing only on a false→true transition + RLS/grants. Snapshots the fee percentage at payment time so changing it never alters historical payouts |
| `20260726000001_platform_fee_settings_rls_tighten.sql` | Narrows the `platform_fee_settings` RLS policies |
| `20260728000001_device_push_tokens.sql` | `device_push_tokens` (per-install Expo push token, shared across portals, own-rows-only RLS) + `notification_push_settings` (per-portal push kill switch, mirroring `notification_email_settings`) + `dispatch_notification_push()` trigger on `notifications` `AFTER INSERT` → pg_net → `send-push-notification` Edge Function + RLS/grants. Same pg_net + Vault chokepoint as the email dispatcher, and silently no-ops when Vault is unconfigured so local dev and `seed.sql` are never blocked |
| `20260801000001_fulfilment_patterns.sql` | `fulfilment_patterns` lookup (seeded `session` / `custody`) + `offerings.fulfilment_pattern` and `bookings.fulfilment_pattern` FK columns + snapshot/pin logic folded into `check_booking_consistency()`. The pattern is a **fulfilment shape, not a business category** — business taxonomy stays in `offerings.category` and `divisions` |
| `20260801000002_booking_fulfilment_states.sql` | Widens `bookings_status_values` to nine states, adds `bookings.status_changed_at`, and rewrites `validate_booking_status_transition()` to be **actor-aware**. Also extends `log_booking_status_change()` to write `notes` |
| `20260801000003_booking_payout_status.sql` | `booking_transactions.payout_status` / `released_at` + backfill + `sync_booking_payout_status()` trigger. Gates the vendor payout on mutual completion |
| `20260801000004_booking_acknowledgement_rpc.sql` | `acknowledge_booking(uuid, boolean)` — the booker's only write path to `bookings.status` |
| `20260801000005_booking_disputes.sql` | `booking_disputes` (flag-only) + `raise_booking_dispute()` / `resolve_booking_dispute()` RPCs + RLS/grants |
| `20260801000006_auto_acknowledge_bookings.sql` | `auto_acknowledge_bookings()` + `pg_cron` hourly job. Promotes `fulfilled`/`returned` after 3 days; **never** touches `in_progress` |
| `20260801000007_fulfilment_notifications.sql` | Six new `notification_type_settings` rows + rewritten `notify_on_booking_status_change()`. Undo transitions emit nothing |
| `20260801000008_payout_release_and_override.sql` | `release_booking_payouts(uuid[])` (bulk, Command-only) + `admin_override_booking_status()` (Command-only, reason required) |
| `20260801000009_auto_acknowledge_date_gate.sql` | Replaces `auto_acknowledge_bookings()` so a `fulfilled` booking cannot auto-complete **before its `booked_date`** (Asia/Manila). Closes the hole where a vendor marks a session done weeks early and the unattended timer releases the payout for work that has not happened. **`returned` is exempt** — reaching it required the booker to state the item came back, which is direct evidence; `fulfilled` is a unilateral vendor claim. The gate is on the **timer, not the vendor's action**: early handover by agreement stays legal, and only the unattended path is closed |
| `20260803000001_offering_duration_units.sql` | Replaces free-text `offerings.duration` with `duration_minutes` (normalised) + `duration_unit` (the vendor's frame, and the **granularity discriminator**). Parses and backfills the old text — reporting any row it had to default — then drops the column. `month` is fixed at 30 days |
| `20260803000002_schedule_availability.sql` | A schedule becomes an **availability rule**: `max_capacity` → `capacity_per_slot` (default 20 → **1**), `start_time`/`end_time` nullable, `end_date` added. **Also repoints `check_booking_capacity()`** — plpgsql resolves column names at runtime, so the rename alone would have broken every booking insert |
| `20260803000003_booking_units.sql` | `bookings` gains `start_time`, `end_time`, `end_date`, `quantity` — the bookable unit that never existed. Backfills from each booking's schedule. Widens `bookings_no_duplicate` to a unique **index** including `coalesce(start_time,'00:00')`, so a booker may hold several slots on one date |
| `20260803000004_booking_derive_price_and_span.sql` | `check_booking_consistency()` now **derives** `price_paid` (`offering.price * quantity`) and the booking's span, and pins them plus `quantity` against UPDATE. Closes a hole where the client wrote `price_paid` and the PayMongo route then trusted it |
| `20260803000005_booking_slot_and_capacity.sql` | `check_booking_placement()` replaces `check_booking_capacity()`: slot-boundary legality, window fit, **recurrence validity in the DB** (previously app-layer only), per-covered-slot capacity, and same-booker overlap. Renamed so it sorts **after** `bookings_check_consistency` — BEFORE triggers fire alphabetically and this one reads the span that one computes |
| `20260807000001_command_access_grant_root_only.sql` | **Only root may grant or revoke Command access.** Adds `is_privileged_user(uuid)` and splits the Command write policies on `profiles`, `user_portals` and `user_roles`, so a non-root admin cannot change an admin or root. Details in `auth-and-roles.md` |
| `20260807000002_prevent_last_root_removal.sql` | **The platform always keeps at least one root.** Two SECURITY DEFINER triggers: `prevent_last_root_profile_delete` (BEFORE DELETE on `profiles`, so it also covers `auth.admin.deleteUser()` through the cascade) and `prevent_last_root_demotion` (BEFORE DELETE OR UPDATE on `user_roles`). They fire for `service_role` too. Break-glass: a table owner can disable the trigger for one transaction |
| `20260808000001_vendor_lifecycle_notification_types.sql` | Three `notification_type_settings` rows, no other change: `vendor_registration_received`, `kyc_approved`, `kyc_rejected`. `notifications.type` is a foreign key to this table, so none could be written before |
| `20260816000002_completion_view_service_role_grant.sql` | Corrective: grants `service_role` SELECT on `vendor_account_completion`, which `20260816000001` omitted. Not a live bug at the time (every reader was `authenticated`), but the first server-side reader would have failed |
| `20260828000001_schedule_window_minutes_expand.sql` | **EXPAND.** `schedules` gains `window_minutes`; backfilled from `end_time − start_time`. Both trigger functions move their time arithmetic onto **timestamps** (`date + time`), which carry the day and cannot wrap — so `check_booking_consistency()` drops its "would run past midnight" guard and starts populating `bookings.end_date` for a span that finishes the next day. A temporary `schedules_sync_window` trigger keeps `window_minutes` and `end_time` in step so the pre- and post-refactor app builds can both write during the deploy. **Changes no behaviour:** `end_time` and its CHECK both survive, so an overnight window is still refused |
| `20260828000002_schedule_window_minutes_contract.sql` | **CONTRACT.** Drops the sync trigger, adds `schedules_window_minutes_range` (`0 < window_minutes <= 1440`) and `schedules_window_shape` (`start_time` and `window_minutes` are NULL together), drops `schedules_end_after_start` and **drops `end_time`**. This is the migration that makes overnight windows legal. Run only after both app builds are deployed — the old builds name `end_time` in their select lists and 400 the moment it goes |
| `20260828000003_schedules_no_duplicate_rule.sql` | Unique index on `(vendor_id, offering_id, staff_id, start_date, end_date, start_time, window_minutes, days_of_week, recurrence) WHERE is_active`, `NULLS NOT DISTINCT`. One active availability rule per vendor — the backstop for a double-submitting form, which produced three identical schedules in testing |
| `20260829000001_offering_attachments.sql` | `offering_attachments` (photos and documents a vendor attaches to an offering) and `booking_acknowledgements` (append-only proof a customer accepted them). Also widens `legal_acceptances_source_check` to admit `kiosk_booking`. ⚠️ Two kinds only — `photo` \| `document`; there is **no `requires_agreement`**, because every document must be accepted and a column carrying `true` forever is a constant pretending to be data. `offering_attachments_photo_no_signature` refuses a photo that demands a signature |
| `20260829000002_attachment_storage.sql` | Three buckets: `offering-attachments` (private, documents), **`offering-photos` (PUBLIC**, display images — a kiosk grid fetches them on every load, and signed URLs would be a round trip per tile plus expiry), and `booking-signatures` (private, **no `authenticated` write policy at all** — signatures are service-role-written, because a vendor-writable signature is a forgeable one) |
| `20260829000003_booking_origin.sql` | `bookings.booked_via` (`booker` \| `kiosk`, default `booker`) plus `bookings_pin_origin`, a BEFORE UPDATE trigger that refuses any change to it. ⚠️ **The pin is the load-bearing half:** the bookings UPDATE policy lets a vendor-admin write any column on their own rows, so an unpinned marker could be flipped to `kiosk` to unlock the widened rules below |
| `20260829000004_kiosk_customer_close_out.sql` | Replaces `validate_booking_status_transition()` to let a **vendor-admin** make the two booker-reserved moves — `in_progress → returned` and `fulfilled → completed` — **only** where `booked_via = 'kiosk'`. A kiosk walk-in never logs in, so `v_booker` is unsatisfiable for their bookings and both transitions deadlocked. ⚠️ The database cannot tell whether the customer or the vendor tapped; the marker only guarantees the widening reaches nothing else |
| `20260910000001_command_payout_bucket_totals.sql` | `command_payout_bucket_totals()` — read-only Command-only definer RPC returning count + payout sum per payout bucket. **Its `CASE` is the single definition of bucket membership**: a `released` payout on a refunded/cancelled booking classifies as `owed_back` and NOT as `released`, so the five buckets are disjoint and their totals can be summed. Command's `payouts.service.ts` applies the same rule to the row lists — move one without the other and a card disagrees with the list beneath it |
| `20260911000001_withholding_tax.sql` | **Withholding tax**, configurable and snapshotted at payment. Two pure functions — `platform_fee_amount()` and `withholding_amount()` — become the ONLY definition of the money maths; `platform_fee_settings` gains `withholding_rate_percent` / `withholding_base_percent` (default 1.00 / 50.00); `booking_transactions` gains the two snapshot percentages, `withholding_amount`, and **generated** `net_payout_amount`, backfilled for existing rows; `create_booking_transaction()` snapshots the rule alongside the fee; `command_payout_bucket_totals()` returns withholding and net sums too. ⚠️ Defaults are **not** 0, unlike `fee_percent` — a tax obligation the business already has, where a zero default would make every "to transfer" figure overstate the transfer |
| `20260911000002_payout_corrections.sql` | `booking_transaction_corrections` (append-only log) + `preview_booking_transaction_correction()` and `correct_booking_transaction()`, both Command-only definers. **Ends the ledger's absolute immutability**: money figures can change after payment, but only through the RPC, which requires a reason and writes old → new values in the same transaction |
| `20260911000003_audit_logs_append_only.sql` | `revoke all … from service_role`, then `grant select, insert`, on `booking_status_log`, `vendor_payout_method_log`, `vendor_payout_view_log` and `booking_transaction_corrections`. **Found by a test, not an audit**: a `GRANT` only adds, so the schema's default privileges had been leaving `service_role` with UPDATE, DELETE and TRUNCATE on four logs documented here as append-only |
| `20260913000001_payout_statements.sql` | **Payout statements** (Command Mark Paid). `payout_statements` + `payout_statement_items` (append-only; `transaction_id` UNIQUE), the internal builder `payout_statement_groups()` with the one money/date format (`payout_statement_peso()` / `payout_statement_amount()`), `preview_payout_statements()` and `release_payouts_with_statements()` (lock → all releasable → no blocking problems → fingerprints equal → release + statements + notifications, one transaction; request-id replay), and the `payout_statement` notification type. **Additive only** — `release_booking_payouts()` stays granted until the separate contract migration (`supabase/pending/retire_release_booking_payouts.sql`, promoted with a fresh timestamp after Command is live in production). Tests: `supabase/tests/payout_statements_test.sql` |
| `20260917000001_affiliates_and_vendor_referrals.sql` | **Affiliate referrals (interim).** `affiliates` (one row per affiliate user; admin-chosen `referral_code`, `^[A-Z0-9]{4,32}$`, unique) and `vendor_referrals` (one row per referred vendor). **No role is added** — affiliate is a capability, not a role (see `auth-and-roles.md`). Both tables: Command admin/root SELECT only; **no `authenticated` write grant** — written only by Command's and the vendor app's service-role routes. `vendor_referrals.affiliate_user_id` is `on delete set null` so account closure cannot fail at its last step. Additive: no existing table altered, nothing backfilled |
| `20260922000001_slot_occupancy_rpc.sql` | `get_slot_occupancy(uuid[], date, date)`: SECURITY DEFINER, **counts only**, for active signed-in users, so the booker's slot grid can count everyone's bookings. Raises on a refused caller or an out-of-range request rather than returning an empty set. See `booking-flow.md` |
| `20260930000001_vendor_activation_requires_kyc.sql` | **Activation requires an approved KYC packet.** `enforce_vendor_activation_requires_kyc()` (SECURITY DEFINER, `search_path` pinned) + a BEFORE INSERT OR UPDATE OF `status_id` trigger on `vendors`: refuses any move into `active` — pending→active, suspended→active, or insert as active — unless `vendor_kyc.status = 'approved'`, raising hint `kyc_not_approved` (Command maps it to its own message). **No exemption** for service role / no session; the seed activates vendors by UPDATE after an approved header. Existing rows untouched; suspending and edits that leave `status_id` unchanged are unaffected. Reverses command D6 (KYC advisory). Plan `.plans/2026-09-30-vendor-signup-before-kyc.md` C1 |
| `20260930000002_vendor_status_notifications.sql` | **Vendor status notices.** AFTER UPDATE OF `status_id` trigger on `vendors` (SECURITY DEFINER) writes one notification per vendor-admin: → active from `pending_activation` or `suspended` → `vendor_activated` ("is active" / "has been reinstated"); active → suspended → `vendor_suspended`, **skipped while a vendor-closure request is pending** (closure reuses `suspended`). Two new `notification_type_settings` rows; each skipped when disabled. Generic email template, no function redeploy. A local `db reset` now leaves one "is active" notice per seeded vendor-admin. Plan `.plans/2026-09-30-vendor-signup-before-kyc.md` N1 |
| `20261001000001_vendor_kyc_review_notifications.sql` | **KYC review notices — a bug fix.** AFTER UPDATE OF `status` trigger `notify_vendor_kyc_review` on `vendor_kyc`: → approved → `kyc_approved`; → rejected → `kyc_rejected` (with the reason); rejected → submitted → `kyc_submitted`. Never on INSERT; the first submission's `kyc_submitted` is written by the vendor route after it fully succeeds. Adds the `kyc_submitted` type. ⚠️ Before this, Command inserted `kyc_approved`/`kyc_rejected` from the browser, which `notifications` RLS refused (no INSERT for `authenticated`), so **none was ever sent**; that insert was removed. Not back-filled. Plan N2 |
| `20261016000001_popular_offerings_by_city_code.sql` | **Popularity keyed on `city_code`, not the city name.** Drops the `(date, date, text, int)` signature of `get_popular_offerings` and recreates it with `p_city_code`, filtering `v.city_code = p_city_code`. **114 of the 1,634 PSGC municipality names are shared by more than one municipality — 331 municipalities in all** — so `lower(v.city) = lower(p_city)` pooled their booking counts together, and the shelf renders the count as a figure, so the wrong number looked like a right one. Also raises `22023` on a **blank** `p_city_code` (`city_code` is `not null default ''`, so `= ''` would pool every pre-PSGC vendor into one pseudo-city) and re-issues `revoke … from public, anon` — a DROP + CREATE is a new object, so `20260927000001`'s revoke does **not** carry over. ⚠️ **DROP + CREATE, not `create or replace`**: Postgres refuses to rename an input parameter. Either deploy order is safe — an unknown RPC argument name fails resolution with `PGRST202`, so booker's `getPopularOfferings` returns `[]` and the shelf hides itself (probed, not assumed). ✅ **APPLIED to local (2026-10-16) and STAGING (2026-10-17); ⚠️ PRODUCTION STILL PENDING** — the user runs it in a few days against the runbook's Phases 0–3. No data read or rewritten. Staging is verified at all three layers: one overload with `p_city_code`, grants without `anon`, the `22023` raise on a blank code, `null` still platform-wide, per-city counts matching an **independent recomputation** (Pila 2/3, Talisay 2/3, Bacolod 1/1, platform-wide 5/7), and a logged-in render with **no 404** on the RPC. ⚠️ **Order matters in production too: migration first, deploy second.** ⚠️ **There is no down migration** — recovery is a new migration recreating `20260927000001`'s signature *plus* reverting booker's deploy; never hand-edit the function in the hosted SQL editor. Plan `.plans/2026-10-14-booker-near-me-discovery.md` I6/D10, stage S3d |
| `20261002000001_booking_documents_storage.sql` | The **private `booking-documents` bucket** (10 MB, JPEG/PNG/PDF) + 4 policies. ⚠️ Until this existed `booking_documents` had had a booker INSERT policy since 2026-05 with **no bucket a booker could write to** — `vendor-kyc` and `offering-attachments` both gate insert on `has_vendor_role`, which a booker never holds. So the wizard kept the file in React state, said "N of M uploaded", and discarded it. Every policy keys on `(storage.foldername(name))[1]::uuid`, which **raises** on a path whose first segment is not a UUID rather than denying politely |
| `20261003000001_booker_cancel_booking.sql` | Booker-initiated cancellation: `booker_cancel_booking()` + `validate_booking_status_transition()` widened so a **booker** is an accepted actor for `pending → cancelled` and `confirmed → cancelled`. ⚠️ The RPC is required, not a preference — a booker holds no UPDATE on `bookings`, and `20260801000002` explains why an UPDATE policy would expose `price_paid`/`is_paid`/`payment_reference`. ⚠️ Based on `20260829000004`, not `20260801000002`: replacing the older text would have silently reverted kiosk close-out. The **conditions** (unpaid only; 24 h once confirmed) live in the RPC, because the trigger cannot tell a booker-initiated write from any other |
| `20261003000002_refund_requests.sql` | `booking_disputes.kind` (`complaint` \| `refund_request`) + `pending`/`confirmed` → `refunded` for **Command only** + `raise_booking_dispute` **dropped and recreated** with `p_kind`. ⚠️ `create or replace` would have made an **overload**: the old 2-arg form would survive and every 2-arg call would fail as ambiguous. A refund request keeps the booking's real status (decision D8-c) — the booker may ask, never decide |
| `20261003000003_resolve_dispute_status_note.sql` | **Corrective, same day.** `resolve_booking_dispute()` now sets `app.status_change_note` from the notes it already receives. ⚠️ Without it **no refund request could be closed**: the transition trigger exempts dispute resolution from its "Command must say why" rule only when `old.status = 'disputed'`, and a refund request never is. Found by running the flow in a rolled-back transaction before it shipped. ⚠️ It would have passed a casual local test — the note is required only when the admin is a *third party*, and this repo's seed gives Root Admin and a booker the same id |
| `20261004000001_refund_from_delivered.sql` | `fulfilled → refunded` and `returned → refunded`, **Command only** (plan K7). Without it a refund request on a booking the vendor had marked delivered could only be resolved as "Complete it" — the booking stands and the vendor is paid, the opposite of what the customer asked. Seen on two real bookings. ⚠️ `in_progress` still has **no** path to `refunded`, deliberately: an item still out on rental is `returned` or `disputed` first. Built from the **live `pg_proc` body** — this trigger has now been replaced five times |
| `20261004000002_unbookable_offerings.sql` | `get_unbookable_offerings()` → `uuid[]` of active offerings with no schedule that still has a future occurrence (booker's Explore marks them). ⚠️ **`security invoker`, not definer** — both tables it reads are already visible to the caller, so definer rights would add privilege it has no use for. ⚠️ **Returns one array, not a set**: a single-column `returns table` collapses back to a scalar set, and the two render differently over PostgREST, so a client written for the wrong shape marks nothing silently. Errs toward "bookable" — a false *unbookable* would hide a real offering |
| `20261216000001_unbookable_offerings_date_ranges.sql` | Replaces `get_unbookable_offerings()` (ISS-09). A date-granular (day/week/month) one-time schedule is a **range**: live while `end_date` is null or ≥ today, whatever its `start_date`. Before, a one-time schedule required `start_date >= today`, so a range that had started was hidden from search while the Offering page offered it. Time-granular one-time schedules keep the old rule. Function body only; grants restated |
| `20261220000001_public_api.sql` | **Read-only API for outside servers** (`.plans/2026-12-11-public-api-app.md` B1). `api_keys` (see below); `is_public_api_caller()` (internal: does the request's `x-public-api-secret` header match the Vault secret `public_api_secret`?); `get_public_stats()`, `get_public_vendors(division, bookable, limit, offset)` and `api_key_lookup(hash)`, executable by `anon` but `NULL` without that secret. ⚠️ **Needs the Vault secret created by hand in each environment**; without it every new function answers `NULL` (fails closed), and a `db reset` removes it. No existing table, policy or grant changes |
| `20261222000001_api_active_keys.sql` | **The API's in-memory key check** (`.plans/2026-12-11-public-api-app.md` B6, F19). `api_active_keys()`: every active key's hash, id, label and scope, `NULL` without the database secret; executable by `anon` and `service_role`. The API loads it once a minute per instance, so made-up keys never reach the database. Additive: `api_key_lookup` stays until production runs the new code. |
| `20261228000001_api_keys_admin_read.sql` | **Command admins can read the API key list** (D23, superseding D18). Replaces `command root reads api keys` with `command admin or root reads api keys` (`has_role('admin') or has_role('root')`). Table grants unchanged. Plan `2026-12-28-command-api-keys-for-admins.md` B1. |
| `20261229000001_api_key_types.sql` | **Key types and vendor-scoped reads** (`.plans/2026-12-29-role-based-api-keys.md` B1). `api_keys.key_type` (`public` default, `admin`, `vendor`) and `api_keys.vendor_id` (FK to `vendors`, `on delete restrict`), with `api_keys_vendor_binding`: a vendor key names one vendor, and no other key does. `api_active_keys()` also returns `key_type`, `vendor_id` and `vendor_active`. New reads, all executable by `anon` and `service_role` only, each answering `NULL` without the database secret: `api_admin_vendors(status, kyc, limit, offset)`, `api_admin_vendor(id)`, `api_vendor_offerings(vendor)` and `api_vendor_bookings(vendor, from, to, limit, offset)` (default window: the last 90 days; at most 366 days). Internal `api_vendor_readiness(uuid)` (blockers and `is_bookable`) runs for nobody directly. Applied to local only; not yet on staging or production. ⬜ |
| `20261227000001_vendor_branding.sql` | `vendor_branding` (one row per vendor: logo and banner paths) + public `vendor-branding` bucket (WebP, 2 MB, no client write policy) + `get_public_vendor_branding(uuid)`. Written only by the vendor app's service-role route. ⬜ Not applied anywhere yet |
| `20261028000001_booker_welcome_notification_type.sql` | One `notification_type_settings` row, `booker_welcome`: the welcome email booker's `/api/register` sends without blocking sign-in (`.plans/2026-10-27-booker-v1-pre-release.md` I2). Generic template |
| `20261111000001_booker_insert_settlement.sql` | **Insert-time guard on `bookings` for signed-in callers** (`bookings_settle_on_insert`, BEFORE INSERT): `is_paid` is derived (true only when the trigger-derived `price_paid` is 0), `payment_reference` is cleared, `status` is forced to `pending` and `booked_via` to `booker`, whatever the client sent. Closes a hole where the INSERT policy had no column guard, so a booker could POST a priced booking already paid/confirmed (reproduced 2026-11-11). Settling a free booking **at insert** writes no ₱0 ledger row, the same as the kiosk. System actors (no JWT: kiosk route, seed, cron) are untouched. Also replaces `booker_cancel_booking()`: "paid" now means paid **and** priced, so a booker can cancel a settled free booking. Plan `.plans/2026-11-11-booker-free-offerings.md` |
| `20261117000001_public_offering_rpc.sql` | **One public read for shared offering links: `get_public_offering(uuid) → jsonb`**, `SECURITY DEFINER`, `stable`, `search_path = public`, callable by `anon`. Returns the agreed public fields of ONE active offering of an `active` vendor (offering name, category, description, price, duration; division; vendor name, city, province; active photo paths) and `NULL` for every unavailable case alike. No table, column, policy or table grant changes; `anon` still cannot read any table. Grants: revoke from `public, anon, authenticated`, then execute to `anon, authenticated, service_role`. ⚠️ **The version is deliberately earlier than its write date (2026-11-19)** so it sorts before the unapplied affiliate set `20261118000001`–`06`, which ships after it. Test: `supabase/tests/public_offering_rpc_test.sql`. Rollback: `drop function public.get_public_offering(uuid);`. ✅ Applied to local (2026-11-19), staging (user-confirmed 2026-11-20) and production (user-confirmed 2026-11-21). Plan `.plans/2026-11-19-offering-share-links.md` B1. See `auth-and-roles.md` → "Public shared-offering read" |
| `20261118000001_affiliate_portal_and_settings.sql` | **Affiliate data layer, part 1** (plan `.plans/2026-11-14-affiliate-data-layer.md` M1). The `affiliate` portal row (4) and its `notification_email_settings` row (no push row: a missing push row means push off); four `platform_fee_settings` columns (`affiliate_tax_percent`, `affiliate_default_rate_percent` default 1.00, `affiliate_min_withdrawal`, `affiliate_commission_live_from`) with a trigger that **stamps go-live the first time the tax rate is set and never lets it change**, and a CHECK that the tax rate cannot be cleared afterwards; `affiliates.commission_rate_percent` (NULL = default) and `affiliates.is_staff`; affiliates read their own row; `set_affiliate_terms()`. ✅ Local and staging (2026-11-22) · production (2026-12-01) |
| `20261118000002_affiliate_referral_codes.sql` | M2. `affiliate_referral_codes` (every code ever held, reserved to its holder forever; backfilled) and `affiliate_referral_code_changes` (append-only history), both append-only for `service_role` too; one guard trigger on `affiliates.referral_code` for **every** write path (format, reserved-to-someone-else → `23505`, history row, "code changed" notification); `resolve_referral_code()` (**service role only** — the vendor register route) and the check / change functions. No blocked-word list (the user's decision P7, 2026-11-15). ✅ Local and staging; ⏸ production |
| `20261118000003_affiliate_payout_methods.sql` | M3. `affiliate_payout_methods` (app-encrypted, masked `display`, mirrors `vendor_payout_methods`) + `affiliate_payout_method_log` + `affiliate_payout_view_log`. Written only through `set_affiliate_payout_method()`, called with the Command admin's own session; refuses the admin's own account. ✅ Local and staging; ⏸ production |
| `20261118000004_affiliate_commissions_and_withdrawals.sql` | M4, the ledger. `affiliate_commissions` (one earned line per paid booking, ± adjustment lines per fee correction, manual lines), `affiliate_commission_status_log`, `affiliate_withdrawals`; the AFTER trigger **`bookings_sync_affiliate_commission`** on `bookings` status changes; two triggers on `booking_transaction_corrections` (Q8 guard and the adjustment line); the balance / vendors / upcoming read functions and the withdrawal functions; four withdrawal notification types. **Writes nothing while the tax rate is unset.** ✅ Local and staging; ⏸ production |
| `20261118000005_vendor_referral_changes.sql` | M5. `vendor_referral_changes` (append-only) + `change_vendor_referrer()` (forward-only) and `credit_vendor_referral()` (within 30 days of signup), Command only, reason required, never on the caller's own account. ✅ Local and staging; ⏸ production |
| `20261118000006_vendor_read_requires_booker_portal.sql` | M6. Replaces "active users can read active vendors" (`20260515000001`) with **"active bookers can read active vendors"**: the booker portal is now required, so affiliates and other portal-less users no longer read vendor contact details through the raw API. Vendor members and Command keep their own policies. ✅ Local and staging; ⏸ production |
| `20261121000001_fix_referral_code_verdict.sql` | M7, corrective for M2 (plan F19): `referral_code_verdict()` declared `v_held uuid` for a text code, so every code check past "taken" raised. Body otherwise identical. Found by `db lint` and the plan's T1 on the first local apply. ✅ Local and staging; ⏸ production |
| `20261123000001_affiliate_payout_details_v2.sql` | **Affiliate feature plan 2 (Command) M1**, corrective for M3: `affiliate_payout_methods.details_enc` CHECK changed from `^v1\.` to **`^v2\.`**, the format Command's `lib/payout/crypto.server.ts` writes (AES-256-GCM bound to the row's `user_id` as additional authenticated data, so a blob copied to another row fails to decrypt). M3 had copied the old `v1` note, so no payout details could be saved. Table was empty on every environment (plan 2 R1). ✅ Local and staging (2026-11-27); ⏸ production. Plan `.plans/2026-11-23-affiliate-command.md` M1, F1 |
| `20261127000001_affiliate_my_terms.sql` | **Affiliate feature plan 3 (the affiliate app) M1.** One read-only function, **`affiliate_my_terms()`** — `SECURITY DEFINER`, `stable`, affiliate callers only (`affiliate_assert_affiliate_caller`): the caller's effective rate (override, else the default) and whether it is an override, the tax rate (NULL = commission not switched on), go-live, and a ₱1,600 worked example computed with the database's own maths (`platform_fee_amount`, `affiliate_after_tax_amount`, `affiliate_share_amount`; the after-tax and share columns are NULL while the tax rate is unset). Exists because affiliates cannot read `platform_fee_settings` (Command admins only, `20260726000001`), so the app had no honest way to show "commission hasn't started", the rate, or "How you earn". No table, column, policy or table-grant change. Grants: revoke from `public, anon`; execute to `authenticated`. Test: cases in `supabase/tests/affiliate_data_layer_test.sql` (section 0 and 9). Rollback: `drop function public.affiliate_my_terms();`. ✅ Local (2026-11-27) and staging (2026-11-29); ⏸ production. Plan `.plans/2026-11-27-affiliate-app.md` M1, F2 |
| `20261129000001_public_vendor_offerings_rpc.sql` | **Public read for shared vendor links: `get_public_vendor_offerings(uuid) → jsonb`**, `SECURITY DEFINER`, `stable`, `search_path = public`, callable by `anon`, `authenticated`, `service_role` (revoked from `public` first). Returns an active vendor's name, city, province and division, and its active offerings (id, name, category, price, duration, one cover photo) in `code, id` order; `NULL` for an unknown or non-active vendor. No table grant or policy changes. ⚠️ Versioned after the affiliate set, so production took them together (2026-12-01). Plan `.plans/2026-11-29-vendor-offerings-share-page.md` B1 |
| `20261130000001_affiliate_self_signup.sql` | **Affiliate self sign-up** (reverses discovery Q10). (1) `affiliate_referral_codes_source_check` and `affiliate_referral_code_changes_source_check` gain **`signup`**: the hidden starter code a self sign-up holds until they pick their own; the app reads "no code yet" from it. (2) `legal_acceptances_source_check` gains **`affiliate_signup`** (keeping `kiosk_booking`) and `legal_acceptances_document_key_check` gains **`rewards`** (the Deals & Rewards Policy). (3) Notification type **`affiliate_signup_confirm`** (the confirm-your-email link; generic template; always sent). (4) **`affiliate_signup_create(uuid)`** — `SECURITY DEFINER`, `service_role` only, returns nothing: inserts the `affiliates` row with a random `NEW` + 12-hex starter code, source `signup`, retrying on a collision. (5) `affiliate_referral_code_record()` replaced: no "code changed" notification when the old code was a starter. All CHECK changes are strict supersets. Test: section 10 of `supabase/tests/affiliate_data_layer_test.sql` (17 cases). Down-script in the file header. ✅ Local (2026-11-30); ⬜ staging; ⏸ production. Plan `.plans/2026-11-30-affiliate-signup-and-guides.md` M1 |
| `20261203000001_date_booking_availability.sql` | Additive `get_date_booking_availability(uuid,date,integer)` aggregate RPC for active authenticated callers; stable SECURITY DEFINER with `search_path = public`. Returns ordered `day`, `occupied`, caller-only `own_conflict`, including earlier-start reservations and excluding cancelled/refunded bookings. Requests bounded to 1–4320 days; execute revoked from PUBLIC/anon and granted to authenticated/service_role (active-user gate still applies). No table, policy or placement-trigger changes; the 30-day daily limit is Booker policy. Local verification passed; staging user-confirmed 2026-12-04; on production since 2026-12-09. Plan `.plans/2026-12-03-vendor-settings-grouped.md` B4. |
| `20261206000001_affiliate_self_payout_method.sql` | **Affiliate payout self-entry** (reverses discovery Q17/Q26/Q32 for the affiliate's own row). Additive: (1) notification type **`affiliate_payout_details_changed`** (generic template; masked values; a security notice). (2) `affiliate_assert_self_payout_target(uuid)`: the affiliate gate's three checks (active profile, `affiliate` portal, `affiliates` row) for a passed-in user id, hint `affiliate_not_active` (42501). (3) **`set_my_affiliate_payout_method(uuid, text, smallint, text, jsonb)`** and **`remove_my_affiliate_payout_method(uuid)`** — `SECURITY DEFINER`, **`service_role` only** (revoked from public/anon/authenticated); called only by the affiliate app's `app/api/payout-method` with the session user's id and a `v2.` blob it encrypted. Bank or GCash only (`affiliate_payout_method_unsupported`); refused while a withdrawal is open (`affiliate_withdrawal_open`) or processing (`affiliate_withdrawal_processing`). Each writes `affiliate_payout_method_log` with `changed_by` = the affiliate and identity "the affiliate's own signed-in session (affiliate app)" (", removed" on removal), and notifies the affiliate. Command's `set_affiliate_payout_method()` is unchanged. Test: section 11 of `supabase/tests/affiliate_data_layer_test.sql` (29 cases). Rollback in the file header. ✅ Local (2026-12-07); ⬜ staging; ⬜ production. Plan `.plans/2026-12-06-affiliate-payout-self-entry.md` M1 ⚠️ The notification type and both notify calls were removed by `20261207000001` (vendor parity). |
| `20261207000001_affiliate_payout_self_entry_no_notice.sql` | **Payout self-entry: no notice** (D12 revised, vendor parity). `create or replace` of `set_my_affiliate_payout_method` and `remove_my_affiliate_payout_method` with the same bodies minus the `affiliate_notify_affiliate` call (grants unchanged); deletes the notifications of type `affiliate_payout_details_changed`, then the type row. Test: section 11 of `supabase/tests/affiliate_data_layer_test.sql` (28 cases). ✅ Local (2026-12-07); ⬜ staging; ⬜ production. Plan `.plans/2026-12-06-affiliate-payout-self-entry.md` M2 |
| `20261212000001_affiliate_payout_maya.sql` | **Affiliate payout: Maya as a method.** The only change is the allowed list in `set_my_affiliate_payout_method`: `('bank', 'gcash')` becomes `('bank', 'gcash', 'maya')`. Body copied from `20261207000001`; signature, `SECURITY DEFINER`, owner and grants unchanged. No backfill; the table CHECK already allowed `maya` (`20261118000003`). ✅ Local; ✅ staging; ✅ production (plan `.plans/2026-12-12-affiliate-maya-payout-method.md`, status as of 2026-12-15). |
| `20261204000001_schedule_blocks.sql` | **Schedule blocks** (vendor closures). `schedule_blocks`: one row per block and schedule, with `group_id` tying one vendor save together. A date range with an optional daily window (time-based schedules only), a required 1–280 character comment shown to bookers, and a soft delete (`removed_at`). Vendor-admin and command-admin SELECT only; no write policy. Triggers: vendor must match the schedule's vendor; a started block is immutable except `removed_at`. Plan: `.plans/2026-12-04-schedule-blocking.md` (B1) |
| `20261204000002_schedule_block_guard_and_rpcs.sql` | **Schedule blocks: booking guard and RPCs.** `check_booking_placement()` refuses a booking that falls in a live block (copied from `20260828000001` plus the block check), under the same `schedules` row lock the save takes. New: `schedule_block_hits()` (pure overlap rule, per blocked date), `schedule_block_for_booking()`, `save_schedule_block()` and `remove_schedule_block()` (the only write path; they refuse a save over live bookings and return the overlapping ones), `get_schedule_blocks()` (booker read: comment, dates and window only). anon gets none of them. Plan: B2–B4 |
| `20260819000001_legal_acceptances.sql` | `legal_acceptances` — append-only proof that a user agreed to Ezzy's policies at signup. One row **per document**, not per signup |
| `20260819000002_legal_acceptances_service_role_grant.sql` | Corrective: grants `service_role` SELECT + INSERT on `legal_acceptances`. `20260819000001` wrongly assumed the `on all tables` grant in `20260620000001` covers new tables — it does not, and **every signup would have failed** at the consent insert. Second occurrence of this gap after `20260816000002` |
| `20260821000001_account_deletion_requests.sql` | `account_deletion_requests` — vendor-initiated account closure. Actor FKs are **nullable + `set null` with email/name snapshots** (same call as `legal_acceptances`): the row must survive the deletion it records. `authenticated` gets SELECT only — creation snapshots an email and computes eligibility server-side, and execution is destructive, so both are service-role routes. Grants `service_role` **explicitly**, the gap that produced `20260816000002` and `20260819000002` |
| `20260821000002_account_deletion_notification_types.sql` | Four `notification_type_settings` rows for the closure flow. ⚠️ `account_deletion_completed` is dispatched **before** the account is deleted — `notifications` cascades from `profiles`, and the Edge Function resolves the recipient from `profiles`/`auth.users`, so the reverse order sends nothing and reports no error. Needs the `NotificationType` union updated **and the function redeployed** |
| `20260816000001_command_payout_access.sql` | Command admin/root SELECT policies on both payout tables (no write policy — staff must not edit a destination) + `vendor_payout_view_log` (append-only record of **who decrypted a destination and when**, storing no payout data) + the `vendor_account_completion` **view**, which becomes the single definition of a complete vendor account for both the vendor portal and Command. ⚠️ The view is `security_invoker = on` **and** carries an explicit authorisation `where` clause: without the latter a booker (who may read active vendors, `20260515000001`) would get a row per vendor reading `is_account_complete = false` — a *wrong* answer rather than a hidden one |
| `20260815000001_vendor_payout_methods.sql` | `vendor_payout_methods` (one row per vendor — where they are paid; sensitive fields held as **app-encrypted ciphertext the database cannot read**, beside a masked `display` JSONB) + `vendor_payout_method_log` (immutable, masked-only change audit). Vendor-admin SELECT only; **no `authenticated` write path** — writes go through the vendor app's service-role route, which holds the encryption key. Command access was deliberately omitted here and added by `20260816000001` once Command had a key |

---

## Entity Relationship Overview

```
auth.users
    │
    └─── profiles (1:1)
              │
              ├─── user_portals ────────► portals
              ├─── user_roles ──────────► roles
              ├─── notifications ───────► notification_type_settings
              ├─── device_push_tokens ──► portals (one row per mobile install;
              │                            push delivery addresses)
              └─── vendor_members ─────► vendors ──► statuses
                                              │
                                              ├──► divisions (business-vertical taxonomy)
                                              │
                                         offerings ◄─┐
                                              │       │
                                         schedules ──► staff
                                              │       │
                                              │   staff_specialties (staff ↔ offerings)
                                         bookings
                                              │
                                              ├──► booking_documents
                                              │
                                              ├──► booking_disputes (flag; freezes the payout
                                              │                      until Command resolves)
                                              │
                                         booking_transactions (immutable payment ledger,
                                              1:1, created on first payment)

  fulfilment_patterns (session | custody — the SHAPE of how a booking completes)
        ▲                    ▲
        │                    └── bookings.fulfilment_pattern (snapshot, pinned at insert)
        └── offerings.fulfilment_pattern

  platform_fee_settings (single row — global commission %; snapshotted onto
                         booking_transactions at payment time, never joined)

  notification_email_settings / notification_push_settings (one row per portal —
                         per-channel kill switches read by the two dispatchers)

  vendors ──► vendor_status_log (status-change audit trail)
  profiles ──► affiliates (0..1 per user; the referral code) ──► vendor_referrals ◄── vendors
                 │  affiliate_referral_codes (every code ever held) + _changes (history)
                 │  affiliate_payout_methods (+ _log, _view_log)
                 └► affiliate_commissions ◄── booking_transactions (one earned line per paid
                       │                       booking; ± lines per correction)
                       └► affiliate_withdrawals  (+ affiliate_commission_status_log)
                (affiliate is a capability, not a role)          (0..1 per vendor)
  vendors ──► vendor_kyc (1:1 header) ──► vendor_kyc_documents
                  (kyc_type + review state)   (label + storage_path)
  kyc_document_types (per-type suggested-document guidance; no FK)
```

---

## Tables

### `statuses`
Shared lifecycle-state lookup. Seeded once; not user-editable.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `smallint` | PK, identity |
| `name` | `text` | `active` (1), `suspended` (2), `pending_activation` (3) |

Used by: `profiles.status_id`, `vendors.status_id`

---

### `portals`
Lookup of the application portals. Seeded by migration; not user-editable.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `smallint` | PK, identity |
| `name` | `text` | `vendor` (1), `booker` (2), `command` (3), `affiliate` (4, since `20261118000001`) |

---

### `roles`
Platform-wide and vendor-scoped role types. Seeded once; not user-editable.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `smallint` | PK, identity |
| `name` | `text` | `root` (1), `admin` (2), `member` (3), `vendor-admin` (4) |

`root` and `admin` are platform-wide (used in `user_roles`). `member` is used in `user_roles` for standard portal users. `vendor-admin` is used exclusively in `vendor_members` — it is scoped to a specific vendor.

---

### `profiles`
One-to-one extension of `auth.users`. Created automatically on signup via the `handle_new_user()` trigger.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK, FK → `auth.users` ON DELETE CASCADE |
| `full_name` | `text` | |
| `email` | `text` | Kept in sync with `auth.users.email` via trigger |
| `phone` | `text NOT NULL DEFAULT ''` | Contact phone number |
| `notes` | `text` | Internal notes (Command use) |
| `status_id` | `smallint` | FK → `statuses`. Default `3` (pending_activation) |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated by trigger |

> A user is only considered active when `status_id = 1`. All RLS policies for authenticated data access check `public.is_active()` first. Only Command admins may change `status_id`.

---

### `user_portals`
Junction table: which portals a user has access to. Without a row here, a user cannot log in to that portal.

| Column | Type | Notes |
|--------|------|-------|
| `user_id` | `uuid` | FK → `profiles` ON DELETE CASCADE |
| `portal_id` | `smallint` | FK → `portals` ON DELETE CASCADE |
| `granted_at` | `timestamptz` | |

PK: `(user_id, portal_id)`

---

### `user_roles`
Platform-wide role assignments. For vendor-scoped roles, see `vendor_members`.

| Column | Type | Notes |
|--------|------|-------|
| `user_id` | `uuid` | FK → `profiles` ON DELETE CASCADE |
| `role_id` | `smallint` | FK → `roles` ON DELETE CASCADE |
| `granted_at` | `timestamptz` | |

PK: `(user_id, role_id)`

---

### `vendors`
Vendors (businesses) that sell bookable offerings. The central entity in the platform.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `name` | `text` | Vendor display name |
| `accreditation_no` | `text` | Optional accreditation/license number (nullable). Not all verticals are accredited |
| `year_established` | `smallint` | Optional |
| `address` | `text` | Full formatted address, recomputed by the app (`formatFullAddress()`) from the structured fields below on every write. Read-only display string for booker/command — those apps only ever read it, never write it |
| `address_line1` | `text NOT NULL DEFAULT ''` | Street / building / unit — free text |
| `barangay` | `text NOT NULL DEFAULT ''` | Barangay display name — PSGC reference data, strict pick (filtered by city). Paired with `barangay_code` |
| `barangay_code` | `text NOT NULL DEFAULT ''` | PSGC barangay code — authoritative for cascading lookups and edit-time dropdown resolution, not the display name |
| `city` | `text NOT NULL DEFAULT ''` | City / municipality display name — PSGC reference data, strict pick (filtered by province). Paired with `city_code` |
| `city_code` | `text NOT NULL DEFAULT ''` | PSGC city/municipality code — authoritative for cascading lookups and edit-time dropdown resolution |
| `province` | `text NOT NULL DEFAULT ''` | Province display name — PSGC reference data, strict pick. Paired with `province_code`. Includes 3 synthetic pseudo-provinces (`NCR`/"Metro Manila", `ISABELA-CITY`, `COTABATO-CITY`) for the 19 PSGC cities that have no real province |
| `province_code` | `text NOT NULL DEFAULT ''` | PSGC province code (or synthetic pseudo-province code) — authoritative for cascading lookups and edit-time dropdown resolution |
| `zip_code` | `text NOT NULL DEFAULT ''` | Postal/ZIP code — free text, 4 digits typical for PH addresses |
| `phone` | `text NOT NULL DEFAULT ''` | ⚠️ **NOT NULL** — this row said plain `text` until 2026-08-21, and it has been `not null default ''` since `20260504000002_schema.sql:66`. Writing `null` here raises |
| `email` | `text NOT NULL DEFAULT ''` | ⚠️ **NOT NULL** — same correction, `:67` |
| `tagline` | `text NOT NULL DEFAULT ''` | Short one-line vendor tagline (vendor portal) |
| `description` | `text NOT NULL DEFAULT ''` | Longer vendor description (vendor portal) |
| `website` | `text NOT NULL DEFAULT ''` | Vendor website URL (vendor portal) |
| `operating_hours` | `text NOT NULL DEFAULT ''` | Free-text, e.g. "Mon–Sat 8AM–5PM". ⚠️ **NOT NULL** — same correction as `phone`/`email`, `:68` |
| `branch` | `text` | Optional display label for a single campus, e.g. `"Main Branch"`. `NULL` means no branch distinction. |
| `region` | `text NOT NULL DEFAULT ''` | Geographic coverage area. Entered by Command admins; not collected during self-registration. |
| `branches` | `smallint NOT NULL DEFAULT 1` | Count of branches. Managed by Command portal only; defaults to `1` for self-registered vendors. |
| `division_id` | `smallint` | FK → `divisions`. `ON DELETE RESTRICT`, indexed. Nullable — `NULL` only for vendors that existed before this column shipped; required going forward at both self-registration and Command's manual vendor-creation form. Unrelated to `region`/`branches` — a business-vertical grouping, not geography |
| `status_id` | `smallint` | FK → `statuses`. Default `3` (pending_activation) |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated by trigger |

> Vendors default to `pending_activation`. Command admins activate them after review — and since `20260930000001`, **only once their `vendor_kyc` packet is `approved`** (trigger `enforce_vendor_activation_requires_kyc`). Only active vendors are visible in the booker booking flow. The vendor portal additionally requires the packet to be approved *now* (a packet re-rejected after activation routes the vendor back to the KYC surface).

> **Correction, 2026-08-21.** `phone`, `email` and `operating_hours` were documented above as
> nullable and are not — all three are `not null default ''` in `20260504000002_schema.sql:66-68`
> and always have been. The divergence was found when the account-closure scrub
> (`command/lib/accountDeletion/execute.server.ts`) set them to `null` and would have raised a
> NOT NULL violation **after** deleting the vendor's KYC documents — a half-executed closure.
> `accreditation_no` genuinely is nullable. Anything writing to `vendors` should check the
> migration, not this table, until the whole table has been re-verified against the database.

#### Two write paths to `vendors`

Two independent forms insert into this table:

| Writer | Location | Fields written |
|--------|----------|----------------|
| Vendor self-registration | `vendor/app/api/auth/register/route.ts` | `name`, `accreditation_no`, `year_established`, `address` (computed), `address_line1`, `barangay`, `barangay_code`, `city`, `city_code`, `province`, `province_code`, `zip_code`, `phone`, `email`, `operating_hours`, `division_id` |
| Command admin VendorFormModal | `command/components/vendors/VendorFormModal` | `name`, `accreditation_no`, `region`, `branches`, `phone`, `email`, `division_id` |

`region` and `branches` are not collected during self-registration — they default to `''` and `1`. They can be set or updated by Command admins at any time without affecting the vendor portal. `division_id`, by contrast, **is** collected at self-registration (required) — Command can still reassign it at any time via the same form.

#### `branch` vs `branches` — important distinction

| Column | Type | Purpose |
|--------|------|---------|
| `branch` (singular) | `text` nullable | A display label for the campus, e.g. `"Davao Branch"`. Set per-record. Not surfaced in the Command form. |
| `branches` (plural) | `smallint NOT NULL DEFAULT 1` | A count of how many branches the vendor has. Set via the Command admin form. |

If per-branch registration (individual branches each with their own name, address, and schedule) is ever needed, the right model is a dedicated `vendor_branches` table — not repurposing either of these columns.

**Future fields to consider:** `lat`, `lng` (geographic coordinates for map markers). The logo lives in `vendor_branding`, not here.

---

### `divisions`

> ✅ **Deployment status (re-verified 2026-08-02).** The earlier caveat here — that
> `20260724000004_divisions.sql` lived only on `feature/division_assoc_reg` and was absent
> from hosted — is **no longer true**. The migration is merged to `develop`, and
> `supabase migration list --linked` reports `20260724000004` as applied on the hosted
> project. Divisions ships via **migration, not `seed.sql`** (which inserts zero rows into
> this table), so every environment gets the 13 seeded rows from `db push` alone.
> ⚠️ **Not every division is in that migration (2026-11-17).** EzzyShots (`ezzy-shots`) was
> created in Command as hosted data, so it exists only where someone created it, and a local
> `db reset` has none. No migration was needed: nothing in the schema restricts division values
> (plan `.plans/2026-11-16-ezzy-shots-division.md` F8, F10, F14).

Ezzy business-vertical taxonomy (EzzyDrive, EzzyCare, EzzyWell, EzzyCourt, EzzyFood, EzzyRide, EzzyHome, EzzyPets, EzzyLaw, EzzyPark, EzzyLearn, EzzyWork, EzzyStay), plus **EzzyShots**, added 2026-11 as hosted data with no migration row. Seeded with those 13 rows; **full CRUD by Command admins** (add/edit/soft-disable) via the Divisions settings page — unlike most other lookup tables in this schema, which are seed-fixed. Every vendor is associated with exactly one.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `smallint` | PK, identity |
| `name` | `text` | Unique, e.g. `"EzzyDrive"`. ⚠️ **This is the canonical name, and the booker portal does not print it** (2026-10-02): booker shows a short label — "Drive", not "EzzyDrive" — derived by `booker/lib/divisions.ts` → `divisionLabel(slug, name)`, which reads a curated label per slug and falls back to stripping the brand prefix from this value for a division added after that build. Nothing is stored for it, Command still edits `name`, and vendor and Command still display `name` in full. So a Command admin renaming a division **will not change what booker shows for the thirteen seeded ones** — that needs an edit to booker's label list. If per-division display control is ever wanted, the smallest change is a nullable `display_name` column plus the Command form field and a `display_name ?? name` read |
| `slug` | `text` | Unique, kebab-case, e.g. `"ezzy-drive"`. Derived from `name` client-side at creation (⚠️ Command's `slugify()`, `command/lib/utils.ts:9`, does not split camel case: "EzzyShots" became `ezzyshots` and was corrected by SQL, plan `.plans/2026-11-16-ezzy-shots-division.md` F1. Command cannot edit a slug afterwards, so the next camel-case name needs the same fix until `slugify` changes); treated as immutable afterward though **not** DB-enforced immutable. ⚠️ The "future filter URLs" this column was reserved for **now exist** (2026-08): it is the public handle in the vendor registration deep link `/?division=<slug>` (see `portals.md`), so renaming a slug silently breaks every campaign link already in circulation — and the break is invisible, looking identical to a mistyped link. Matching is normalised (case- and punctuation-insensitive), so a rename that only changes case or hyphens is safe; any other edit is not. Lookup key only — it resolves to `id`, which is what is stored and validated |
| `sort_order` | `smallint` | Default `0`. Display order |
| `is_active` | `boolean` | Default `true`. Soft-disable — hides from new vendor selection (app-layer filter, not RLS) without breaking existing `vendors.division_id` references |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated by trigger |

**RLS:** all authenticated users SELECT (needed by Command's assignment/CRUD UI — both active and disabled rows, since Command must be able to see and re-enable disabled ones); `admin`/`root` (command portal) manage (insert/update/delete) via a single `for all` policy, mirroring `kyc_document_types`. **`anon` has no grant** (matches every other table in this schema) — the vendor **registration** form is pre-account (no session yet), so it cannot read this table directly; it goes through `vendor/app/api/divisions/route.ts` (public GET, service-role) instead. See `conventions.md`'s Route Handlers list.

**Delete semantics:** `vendors.division_id` is `ON DELETE RESTRICT` — a division referenced by any vendor cannot be hard-deleted; Command's UI only ever offers disable (`is_active = false`), never delete, for exactly this reason.

#### Division icons — the named prerequisite of the Command icon feature (recorded 2026-09-27)

⚠️ **There is no icon column on this table, and no Storage bucket for one.** The booker portal
now shows all 14 divisions (13 seeded + EzzyShots) as icon tiles on its Home screen, and every mark it draws is a
**file in the repo**: `booker/public/division-icons/<slug>.png`, resolved by
`booker/lib/divisionIcon.ts`. An admin cannot change any of them; a deploy is the only way.
⚠️ **A replaced mark does not reach returning bookers.** The path is built from the slug, so it
cannot carry a `-v1`/`-v2` suffix like the promo banners, and booker's service worker caches
same-origin images forever (`booker/public/sw.js`). Replacing a mark needs a new filename and a
`divisionIcon.ts` change, so ship the final artwork the first time (plan `.plans/2026-11-16-ezzy-shots-division.md` F13).

⚠️ **If that upload feature is ever built, the marks are not interchangeable images.** Measured
2026-10-02 over each PNG's opaque pixels: `ezzy-food` has a mean luminance of **1** (100% of its
pixels under 70), `ezzy-home` 38, `ezzy-care` 48, `ezzy-learn` 68, and `ezzy-shots` 10 (2026-11-17). Five of the fourteen are
near-black line art, which is why booker's tile tint stays light in dark mode and why any surface
that drops the tinted disc paints the mark through a CSS mask instead of drawing it as an image.
An upload path would need either the same constraint on what can be uploaded or the same
mask treatment. See `booker/AGENTS.md` → "Division colours and icons".

This is written down because the redesign plan
(`.plans/2026-09-18-booker-home-search-redesign.md`, F27) was asked to "account for a future
Command feature that lets an admin set a division's icon", and the honest answer was that the
data layer for it does not exist. The booker side was built so that adding it is a small
change and not a rewrite:

- `divisionIcon(slug, name, iconPath)` already takes an **`iconPath` first**, falls back to the
  bundled file, then to a monogram. Nothing passes `iconPath` today — it is the seam.
- `ezzy-ride` has no bundled logo at all and renders the monogram "ER" in production right now,
  so the fallback path is on a shipping screen rather than untested.
- The tile's colours come from `data-division` and the `--div-*` tokens in CSS, never from
  TypeScript, so a swapped image does not need a code change to stay on-brand.

**What a future feature would need**, none of which exists yet: a nullable `icon_path text`
column on this table; a Storage bucket to hold the uploads; an upload + validation surface in
Command; and a read path that feeds `iconPath` through from the `divisions` row. All four are an
approval gate — **do not add them inside a booker task**.

⚠️ **Public or private is an open question, not a detail.** Every surface that draws a division
mark today is behind auth (booker's Home), which `vendor-kyc`'s private + signed-URL model
would serve. But signed URLs expire, and these are brand assets on a grid of 14 — a public-read
bucket is the obvious fit *if* nothing ever needs them pre-auth. Decide it against the surfaces
that exist at the time rather than assuming; the vendor registration deep link
(`/?division=<slug>`) is pre-auth and shows a division **name** only, so it does not settle the
question today.

---

### `vendor_members`
Junction table: user membership in a specific vendor with a per-vendor role.

| Column | Type | Notes |
|--------|------|-------|
| `user_id` | `uuid` | FK → `profiles` ON DELETE CASCADE |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE |
| `role_id` | `smallint` | FK → `roles`. Must be `member` (3) or `vendor-admin` (4) |
| `granted_at` | `timestamptz` | |

PK: `(user_id, vendor_id)` — one role per user per vendor. A user can be a member of multiple vendors (different `vendor_id` rows).

---

### `vendor_status_log`
Immutable audit trail of every vendor status change. Written only by the `log_vendor_status_change()` AFTER UPDATE trigger — never by application code. Read by the Command portal for approval history.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE |
| `changed_by` | `uuid` | FK → `profiles` ON DELETE SET NULL. The user (via `auth.uid()`) whose session triggered the change; preserved as NULL if the profile is later deleted |
| `from_status` | `smallint` | FK → `statuses`. Nullable — NULL on the first log entry if status was never explicitly set |
| `to_status` | `smallint` | FK → `statuses`. NOT NULL. The status after the update |
| `notes` | `text NOT NULL DEFAULT ''` | Optional reason recorded by the Command admin. Empty in all trigger-written rows |
| `changed_at` | `timestamptz` | Default `now()` |

Two BEFORE UPDATE triggers on `vendors` gate status changes before this log is written: `prevent_vendor_status_self_update()` (only Command admins/root may change `status_id`) and `validate_vendor_status_transition()` (enforces `pending → active|suspended`, `active ↔ suspended`). `log_vendor_status_change()` then writes this row AFTER UPDATE.

**RLS:**
- Command admins/root can SELECT all rows
- Vendor admins can SELECT rows for their own vendor (`has_vendor_role`)
- INSERT policy is `with check (false)` — no direct inserts; trigger-only writes (executed via `SECURITY DEFINER`). No UPDATE/DELETE policies

---

### `vendor_branding`

The logo and banner on the logged-out vendor page. One row per vendor (`20261227000001`, plan `2026-12-27-vendor-branding.md`).

| Column | Type | Notes |
|---|---|---|
| `vendor_id` | `uuid` | PK, FK → `vendors`, CASCADE |
| `logo_path` / `banner_path` | `text` | Nullable = no image. CHECK: must start with `{vendor_id}/logo-` or `{vendor_id}/banner-`. Path in the public `vendor-branding` bucket |
| `created_at` / `updated_at` | `timestamptz` | Default `now()`; `updated_at` bumped by `set_vendor_branding_updated_at` |

**RLS:** vendor-admins read their own row; no `authenticated` write. Visitors read through `get_public_vendor_branding(uuid)`, active vendors only. It is separate from `get_public_vendor_offerings` because the public API passes on everything that one returns.

### `vendor_payout_methods`
Where a vendor receives payouts. **One row per vendor** — `vendor_id` is the PK, so switching Bank → GCash → Maya *replaces* the row rather than adding one. That is what makes "which destination is current?" unrepresentable rather than a rule to enforce.

⚠️ **There is no payout rail in this system.** `release_booking_payouts()` records a disbursement made elsewhere, and PayMongo is wired for collection only. These rows are read by **a human at Ezzy making a manual InstaPay/PESONet transfer** — which is why there is no provider recipient token here.

| Column | Type | Notes |
|--------|------|-------|
| `vendor_id` | `uuid` | **PK**, FK → `vendors` ON DELETE CASCADE. One destination per vendor |
| `method_type` | `text` | NOT NULL. CHECK in (`bank`, `gcash`, `maya`). Adding a method means a value here plus a validation schema in `vendor/lib/payout/schema.ts` — **never a new column** |
| `schema_version` | `smallint` | NOT NULL, default `1`. Version of the `details` shape for this `method_type`. A client finding a version above the one it knows must treat the row as read-only rather than guess |
| `status` | `text` | NOT NULL, default `'active'`. CHECK in (`active`, `disabled`). Only `active` counts toward account completion; flipping it withdraws a method without destroying the vendor's details |
| `details_enc` | `text` | NOT NULL. **AES-256-GCM ciphertext**, `v1.<iv>.<tag>.<ciphertext>` base64. The key (`PAYOUT_ENCRYPTION_KEY`) is server-only and **not stored in this database** — Postgres cannot read this column and neither can any RLS-bound client. ⚠️ Losing that key makes every row permanently unreadable |
| `display` | `jsonb` | NOT NULL. **Masked, already-safe values only** — `{ label, masked }`, e.g. `{"label":"BDO Unibank","masked":"••••••••7890"}`. Computed server-side at write time; the only payout data any browser receives. A CHECK constrains it to exactly those two string keys |
| `created_by` / `updated_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `created_at` / `updated_at` | `timestamptz` | Default `now()`; `updated_at` bumped by `set_vendor_payout_methods_updated_at` |

**RLS:**
- Vendor admins can SELECT their own row (`is_active()` **and** `has_vendor_role(vendor_id,'vendor-admin')` — both, because `has_vendor_role()` does not check the caller's own status and `vendor_members`' own-row SELECT policy carries no `is_active()`)
- **No INSERT/UPDATE/DELETE policy or grant for `authenticated`, deliberately.** Encryption happens server-side, so a browser cannot produce a valid `details_enc`. Writes go exclusively through `vendor/app/api/payout-method/route.ts` under `service_role` — the same trigger/definer-only pattern as `booking_transactions` and `notifications`
- **Command admins/root can SELECT every row** (added by `20260816000001`; `20260815000001` deliberately created no Command policy while Command still held no key). They read it through `command/app/api/vendor-payout/route.ts`, which decrypts server-side and **records the access in `vendor_payout_view_log`** — a read that cannot be audited is refused. There is **no Command write policy**: staff must not be able to edit where a vendor's money goes
- The read policy does **not** require the *vendor* to be active, while the write route does. Asymmetric on purpose: a suspended vendor reading their own masked destination is harmless; changing where money goes is not

---

### `vendor_payout_method_log`
Immutable record of every payout-destination change. Mirrors `vendor_status_log`. **Masked values only — never ciphertext, never plaintext**: a second copy of the secret defeats the point of encrypting the first, and a log is the copy most likely to be exported or retained after the row it describes is gone.

Exists because there is **no re-authentication gate** on changing a payout destination (a deliberate v1 decision) — this is the compensating control that makes an unauthorised change reviewable after the fact.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE |
| `changed_by` | `uuid` | FK → `profiles` ON DELETE SET NULL — the record survives the person |
| `from_type` / `from_display` | `text` / `jsonb` | Nullable. NULL = the vendor's **first** destination |
| `to_type` / `to_display` | `text` / `jsonb` | Nullable. NULL = the destination was **removed**. `to_type` is deliberately *not* CHECK-constrained, unlike `vendor_payout_methods.method_type`: a historical row must stay writable for a method type since withdrawn from the live enumeration |
| `changed_at` | `timestamptz` | Default `now()` |

Two CHECKs: at least one side must be non-NULL (a row with both NULL records nothing), and both `display` columns follow the same masked two-key shape as the live table, NULL permitted.

Index: `vendor_payout_method_log_vendor_idx on (vendor_id, changed_at desc)` — every read is "this vendor's changes, newest first".

**RLS:** vendor admins SELECT their own rows. Grants are `select` for `authenticated`, `select, insert` for `service_role` — **no UPDATE or DELETE for anyone**, because append-only is the point.

⚠️ **That was false until `20260911000003`.** A `GRANT` only adds; it never restricts. `service_role` kept the schema's default privileges — UPDATE, DELETE and TRUNCATE included — so this log was append-only in intent only. The fix revokes everything from `service_role` first, then grants `select, insert`. Found by a test written for a *new* log, not by anyone reading this line.

---

### `vendor_payout_view_log`
Every decrypt of a payout destination by Command staff. **Append-only**; stores **no payout data at all** — not even the mask. What was seen already lives in `vendor_payout_methods`; duplicating it would make the audit trail a second place to leak from.

Exists because Command can now read bank details (`20260816000001`). Reading is the more sensitive event: it is what an insider needs, and it otherwise leaves no trace.

**Two writers, both server routes in Command, both fail closed** (nothing is returned if the row cannot be written): `/api/vendor-payout` (one vendor's details, "Show full details") and, since 2026-09-13, `/api/payout-template` — **one row per vendor in a downloaded PESONet file**, written before the file is returned. A download of five vendors is five rows; the row does not say which of the two routes wrote it.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE |
| `viewed_by` | `uuid` | FK → `profiles` ON DELETE SET NULL — deleting a *person* must not erase what they looked at |
| `viewed_at` | `timestamptz` | Default `now()` |

Two indexes, because it answers two questions: `(vendor_id, viewed_at desc)` "who touched vendor X", and `(viewed_by, viewed_at desc)` "what has this admin been looking at" — the second is the insider-risk query and is useless without its own index.

**RLS:** Command admin/root SELECT only. **Deliberately no vendor-side read policy** — a vendor seeing which named staff member opened their record is a different feature with its own privacy questions. Grants: `authenticated` SELECT, `service_role` SELECT+INSERT — **no UPDATE or DELETE for anyone**, enforced by the explicit `revoke` in `20260911000003` (the grant alone never restricted `service_role` — see `vendor_payout_method_log`).

**Written by** `command/app/api/vendor-payout/route.ts`, **before** the plaintext is returned. A read that cannot be audited is refused (503) — an audit control a failing insert can skip is not a control.

---

### `vendor_account_completion` (view)
**THE** definition of a complete vendor account: at least one offering (any status) **AND** an active payout method. Read by both the vendor portal and Command; **do not re-derive this rule in application code**. It replaced a TypeScript `deriveCompletion()` in the vendor app on 2026-08-16 precisely so a second copy could not exist.

| Column | Type | Notes |
|--------|------|-------|
| `vendor_id` | `uuid` | |
| `has_offering` | `boolean` | `exists` over `offerings` — **any status** |
| `has_payout_details` | `boolean` | `exists` over `vendor_payout_methods` where `status = 'active'` |
| `is_account_complete` | `boolean` | Both of the above |

⚠️ **Two things are load-bearing.** `security_invoker = on`, without which the view runs as its owner and bypasses RLS on the underlying tables. And an explicit authorisation `where` clause restricting rows to a Command admin/root or the vendor's own admin — without it a booker gets a **wrong** answer rather than no answer. Together they mean the view returns **a correct answer or no row**.

⚠️ **Cannot be embedded** in a `vendors` select — PostgREST infers embeds from foreign keys and a view has none. Read it as a separate bulk query.

**Grants:** `authenticated` SELECT, and `service_role` SELECT (added by `20260816000002` — `20260816000001` omitted it, so a server-side reader would have hit `permission denied for view`). No write privileges for anyone: it is a view.

---

### `fulfilment_patterns`
The set of booking fulfilment **shapes** — who acknowledges what, in what order. Seeded by migration (`20260801000001`), not by `seed.sql`, because the FK defaults on `offerings`/`bookings` depend on the rows existing in every environment.

| Column | Type | Notes |
|--------|------|-------|
| `code` | `text` | PK, e.g. `session`. Referenced by `offerings.fulfilment_pattern` and `bookings.fulfilment_pattern`. Treat as immutable after creation |
| `name` | `text` | Display name, e.g. "Session" |
| `description` | `text` | Default `''` |
| `sort_order` | `smallint` | Default `0` |
| `is_active` | `boolean` | Default `true`. Soft-disable — hides from new offering selection (app-layer filter, not RLS) without breaking existing offerings. Mirrors `divisions.is_active` |

**Seeded rows:**

| Code | Flow | Fits |
|---|---|---|
| `session` | vendor marks done → booker confirms | exams, lessons, consults, treatments, callouts |
| `custody` | vendor hands over → booker returns → vendor confirms | vehicles, equipment, rooms, courts, bays |

**A shape, not a business category.** Business taxonomy lives in `offerings.category` (vendor-defined free text) and `divisions`. All 13 divisions collapse to these two shapes, because a shape is defined by which party can truthfully attest to which fact.

⚠️ **This table carries no behaviour — do not make the state machine data-driven.** The state machine that enforces each shape lives in `validate_booking_status_transition()`, so a row inserted here **without** a matching trigger branch is inert by design: the offering can be tagged, but no fulfilment transition will be permitted. Turning it into configuration would mean a bad seed row could let a vendor acknowledge in the booker's place and release their own money, and the transition test matrix could no longer be exhaustive. Step labels live in each app's TypeScript (`bookingActionCopy.ts`), not here — UI copy in the DB would force every client to fetch it and rule out localisation.

**RLS:** all authenticated users SELECT (the vendor offering form lists them; both portals resolve a booking's pattern for display); `admin`/`root` on the `command` portal manage via a single `for all` policy — deliberately narrow, since adding one without a trigger branch produces an inert pattern.

---

### `offerings`
Bookable services defined by a vendor. Each vendor defines its own offerings independently.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE |
| `category` | `text` | **Vendor-defined free text** (e.g. "Rental", "Coaching", "Class"). No lookup table — the distinct values across `offerings.category` drive the UI filters/suggestions. Default `''` |
| `name` | `text` | Display name, e.g. "1-Hour Court Rental" |
| `code` | `text` | Short badge, e.g. `RENT`. Max 6 chars, uppercase. Unique per vendor. ⚠️ **Vendor-editable — never group or join on it.** Unique-per-vendor makes it *look* like a key, but a rename silently re-attributes anything keyed on it. Use `offerings.id`: the vendor booking counts, the offering performance modal and the assigned-staff list on the offering card all learned this the hard way |
| `description` | `text` | |
| `price` | `numeric(10,2)` | Philippine Peso. Non-negative. **Per block** of `duration_minutes` (e.g. one 4-hour block): not per hour, and not per booking, since a booking of N blocks pays `price × N` |
| `duration_minutes` | `integer` | NOT NULL, default `60`, `check (> 0)`. Length of ONE bookable unit, normalised to minutes. The single source of truth for all slot and overlap arithmetic |
| `duration_unit` | `text` | NOT NULL, default `hour`. CHECK in (`minute`, `hour`, `day`, `week`, `month`). The vendor's chosen frame — and the granularity discriminator. See the note below |
| `requirements` | `jsonb` | Array of `{id, label, required}` objects defining documents bookers must upload. Default `[]` |
| `fulfilment_pattern` | `text` | FK → `fulfilment_patterns(code)`. NOT NULL, default `'session'`. Indexed. Which fulfilment *shape* this offering uses — not a business category |
| `is_active` | `boolean` | Default `true`. Inactive offerings hidden from bookers |
| `created_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated by trigger |

Unique constraint: `(vendor_id, code)` — a code is unique within a vendor but the same code can exist at multiple vendors.

> **Categories are free text (no lookup table).** There is no `offering_categories` table; `offerings.category` is a plain text column. The UI derives the distinct category set client-side from loaded offerings (filters, the offering-form datalist of suggestions). Colour-coding uses a small fixed map for known values with a neutral fallback for custom ones.

> **Note on `requirements`:** A JSONB array of `{id: string, label: string, required: boolean}` objects. Vendor admins define these in the offering form; bookers see them in Step 4 of the booking wizard and upload a file per item. The `id` is a stable UUID generated when the item is created — it is used as the key in the booker's upload record even if the label is later edited. Items with `required: true` block progression past Step 4 until uploaded; optional items can be skipped.

> **Duration: one normalised number, two jobs for the unit.** `duration_minutes` is
> the single source of truth — every slot boundary, span and overlap calculation
> uses it and nothing else. `duration_unit` is the frame the vendor chose, and it
> does double duty: it drives rendering (1440 shows as "1 day", not "1440 minutes")
> **and it is the granularity discriminator**, because minutes alone cannot
> distinguish "1 day" from "24 hours" and only the vendor knows which they meant.
>
> ```
> granularity(unit) = minute | hour      -> time-granular (booker picks a time of day)
>                     day | week | month -> date-granular (booker picks whole dates)
> ```
>
> This is a **separate axis from `fulfilment_pattern`** and must not be folded into
> it: a 3-day training course is `session` + date-granular, a 2-hour court booking is
> `custody` + time-granular. All four combinations are real.
>
> **A `CHECK`, not a lookup table** — deliberately diverging from the
> `fulfilment_patterns` / `divisions` idiom. That idiom exists so a *third* value can
> be added without an `ALTER`; granularity is exhaustive by construction.
>
> **`month` = exactly 30 days (43,200 min).** A calendar month has no honest minute
> count, so representing one would make `duration_minutes` a lie. 30 keeps the
> arithmetic exact and matches how Postgres converts `interval → epoch`. The offering
> form states this at the point of entry rather than letting a booker discover it at
> the point of booking.

> **Price is per BLOCK (one `duration_minutes` length), not per hour and not per booking.** `price_paid` is derived by
> `check_booking_consistency()` as `price * quantity` and pinned — clients do not
> supply it. See `bookings`.

---

### `staff`
Staff (people who deliver offerings — coaches, trainers, attendants) associated with a vendor.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE |
| `first_name` | `text` | NOT NULL |
| `last_name` | `text` | NOT NULL |
| `email` | `text` | Optional. `staff_email_format` CHECK validates shape when present |
| `phone` | `text` | Default `''` |
| `experience` | `text` | Free-text experience summary, e.g. "4 yrs". Default `''` |
| `status` | `text` | Default `active`. CHECK in (`active`, `on_leave`, `inactive`). Inactive staff are archived; on_leave are temporarily unavailable |
| `created_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated by trigger |

Unique index: `staff_vendor_email_key on (vendor_id, email) where email is not null` — email is unique per vendor when provided.

The offerings a staff member is qualified to deliver live in the `staff_specialties` junction table (below), not on this table.

> ⚠️ **RLS returns whole rows to any active user** (noted 2026-09-21). "active users can read active staff" (`20260507000001_staff.sql:59-66`) exists for the booker, but RLS gates rows, not columns, so any active user can read every active staff member's `email` and `phone`. Booker code should select names only (`.plans/2026-09-18-booker-home-search-redesign.md` F6); closing it properly needs column grants or a view (parked there as P4).

---

### `staff_specialties`
Junction table: the offerings a staff member is qualified for. Powers staff-to-offering assignment in the vendor portal.

| Column | Type | Notes |
|--------|------|-------|
| `staff_id` | `uuid` | FK → `staff` ON DELETE CASCADE |
| `offering_id` | `uuid` | FK → `offerings` ON DELETE CASCADE |

PK: `(staff_id, offering_id)`. Index on `offering_id`.

**Integrity:** A `check_staff_specialty_vendor()` BEFORE INSERT OR UPDATE trigger ensures the staff member and the offering belong to the same vendor — the cross-vendor constraint cannot be expressed as an FK (no shared `vendor_id` column).

**RLS:** Any active authenticated user can SELECT (non-sensitive; `staff` RLS filters at query time). Vendor admins can INSERT/DELETE specialties for their own staff (`has_vendor_role` on the staff's vendor). No UPDATE policy.

---

### `schedules`
Vendor-defined availability slots for a specific offering. Stores a recurrence rule; individual occurrence dates are expanded at application time, not stored.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE |
| `offering_id` | `uuid` | FK → `offerings` ON DELETE RESTRICT |
| `staff_id` | `uuid` | FK → `staff` ON DELETE SET NULL. Nullable |
| `title` | `text` | Display label for this schedule slot |
| `start_date` | `date` | First available date |
| `end_date` | `date` | Last available date, inclusive. NULL = open-ended. For date-granular offerings this and `start_date` **are** the availability; for time-granular it bounds the recurrence |
| `start_time` | `time` | Start of the daily availability **window** — not a bookable slot. **Nullable**: NULL for date-granular offerings, which have no time of day |
| `window_minutes` | `integer` | Length of the window from `start_time`, in minutes. **Replaced `end_time` in `20260828000001`.** Nullable, same reason as `start_time`. `0 < window_minutes <= 1440` |
| `days_of_week` | `smallint[]` | 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun. Empty for one-time |
| `recurrence` | `text` | `none` / `weekly` / `biweekly` / `monthly` |
| `capacity_per_slot` | `integer` | NOT NULL, default **`1`**, `check (> 0)`. How many bookings may share ONE derived slot (time-granular) or one date (date-granular). Was `max_capacity` default `20`, which conflated "seats in a class" with "simultaneous holders of one asset" **and** was the only thing preventing a double-booking. Now it does exactly one job: sharing |
| `is_active` | `boolean` | Default `true` |
| `contact_name` | `text` | Optional pre-assigned contact for this slot |
| `contact_phone` | `text` | Optional |
| `created_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated by trigger |

**Recurrence model** (time-granular only): `none` means a single occurrence on `start_date`. For recurring schedules, `days_of_week` specifies which days the schedule runs and `recurrence` controls the frequency (weekly, every two weeks, or the same week-of-month as `start_date`). Occurrence dates are expanded client-side for display — and, since `20260803000005`, **also validated in the database**, so a crafted insert can no longer book a date the schedule never runs on.

**Integrity:** A cross-vendor trigger ensures `offering.vendor_id` and `staff.vendor_id` both match `schedule.vendor_id`, preventing data mixing between vendors.

**Unique index:** `schedules_no_duplicate_rule` on `(vendor_id, offering_id, staff_id, start_date, end_date, start_time, window_minutes, days_of_week, recurrence) WHERE is_active`, `NULLS NOT DISTINCT` (`20260828000003`). One active availability *rule* per vendor. `title` and `capacity_per_slot` are deliberately **not** part of the key — both are attributes of a rule rather than its identity, and including title would let the same rule exist twice under two names. Two identical active rules derive the same slots (the booker dedupes them to one) while giving the placement trigger two separate capacity buckets, which is how one hour gets sold twice. Raises `23505`, mapped to plain English in `vendor/services/schedules.service.ts`.

**A schedule is an availability RULE, not a bookable thing.** `start_time` plus
`window_minutes` is the daily **window**; the bookable units inside it are **derived** by
dividing that window by the offering's `duration_minutes`. Nothing stores them — a 09:00–17:00 window
against a 1-hour offering yields eight slots, computed identically by
`check_booking_placement()` in the DB, `vendor/lib/slots.ts` in the schedule form's
preview, and `booker/lib/slots.ts` in Step 3. **If that rule changes, all three change
together**; a preview that disagrees with the trigger invites a vendor to publish slots
the database will refuse.

A **remainder is allowed and surfaced, not an error**: 09:00–17:30 at a 1-hour duration
is 8 slots plus 30 idle minutes, and the vendor form says so. Forcing an exact multiple
would reject a legitimate window.

**Two shapes, chosen by the offering's `duration_unit`:**

| Offering granularity | Uses | NULL / empty |
|---|---|---|
| time (`minute`/`hour`) | `start_time`, `window_minutes`, `recurrence`, `days_of_week` | `end_date` |
| date (`day`/`week`/`month`) | `start_date`, `end_date` | `start_time`, `window_minutes`; `recurrence` = `none`, `days_of_week` empty |

`schedules_window_shape` enforces the pairing at the table since `20260828000002`, and
`check_booking_placement()` enforces the rest, so a direct insert cannot create a
mismatched row even though the vendor form no longer offers one.

**A window is a START plus a LENGTH** (`start_time` + `window_minutes`), since
`20260828000001`. It replaced `end_time`, and with it the rule that a window may not cross
midnight.

That rule was never a product decision. `schedules_end_after_start` began as an ordinary
sanity check in `20260507000002`; `20260803000004` then leaned on it so that
`time + interval`'s silent wrap (`23:00 + 2h = 01:00`) could never arise, which promoted it
into a load-bearing invariant and made overnight trading impossible as a side effect. The
arithmetic now runs on **timestamps** (`date + time`), which carry the day and cannot wrap,
so the constraint had nothing left to protect. A length cannot cross midnight in the first
place — the invalid state stopped being representable rather than being forbidden.

`window_minutes` is capped at 1440. That is a correctness property, not a display
convenience: without it, consecutive daily occurrences of one schedule would overlap
themselves, and the capacity trigger — which counts per `(schedule_id, booked_date)` —
would not see it.

**Future:** `cancelled_at` for soft-cancellation of a series. A `bookings_count` denormalisation is **no longer the obvious next step** — capacity is now a per-slot overlap question, not a per-occurrence count, so a single counter column could not answer it.

---

### `schedule_blocks`
A vendor's closure of one or more schedules for a date range, with an optional daily window. Bookers see the dates as Unavailable and read the comment as the reason. Written only by `save_schedule_block()` and `remove_schedule_block()`, which take the same `schedules` row lock as the booking guard, so a save and a booking on the same schedule cannot both pass.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `group_id` | `uuid` | One vendor save = one group, across the schedules it chose. Edit and remove act on the group |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE CASCADE. Must equal the schedule's vendor (trigger) |
| `schedule_id` | `uuid` | FK → `schedules` ON DELETE CASCADE |
| `start_date` / `end_date` | `date` | Inclusive; `end_date >= start_date` |
| `window_start` / `window_end` | `time` | Both null (whole day) or both set with `window_start < window_end <= 24:00`. Asia/Manila clock time; only on a time-based schedule |
| `comment` | `text` | Required, 1–280 characters after trimming. Shown to bookers as plain text |
| `created_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `removed_at` | `timestamptz` | Soft delete. Only a block that has not started may be removed |
| `created_at` / `updated_at` | `timestamptz` | |

**Rules enforced in the database:**
- A block with a window needs a time-based schedule.
- Once the block has started (first date today or earlier, Manila time), only `removed_at` and `updated_at` may change.
- A save or removal over a live booking is refused, and the RPC returns the overlapping bookings so the vendor can clear them.

**Access:** `authenticated` has SELECT only. Vendor admins read their own vendor's blocks (including removed history); command admins read all. Bookers have no table policy and read through `get_schedule_blocks()`, which returns active schedules only and at most 400 days ahead. `service_role` has full DML. No `anon` access.

**RPCs** (all `SECURITY DEFINER`; `anon` has no execute):

| Function | Who | Purpose |
|---|---|---|
| `save_schedule_block(...)` | Vendor admins of the vendor | Create or edit a group; refuses overlaps with live bookings |
| `remove_schedule_block(vendor, group)` | Vendor admins of the vendor | Soft-delete a not-yet-started group |
| `get_schedule_blocks(uuid[], date, date)` | Any active signed-in user | Booker calendar read: comment, dates and window only |
| `schedule_block_for_booking(...)` | Booker's own insert, via the guard | Returns the comment for a refused booking |
| `schedule_block_hits(...)` | Pure rule | Overlap test per blocked date; timestamps, so a booking across midnight is caught |

Migrations: `20261204000001` (table, RLS, triggers), `20261204000002` (guard and RPCs).

### `bookings`
A booker's reservation of a specific schedule occurrence.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `booker_id` | `uuid` | FK → `profiles` ON DELETE RESTRICT |
| `schedule_id` | `uuid` | FK → `schedules` ON DELETE RESTRICT |
| `vendor_id` | `uuid` | Denormalised from schedule. FK → `vendors` ON DELETE RESTRICT |
| `offering_id` | `uuid` | Denormalised from schedule. FK → `offerings` ON DELETE RESTRICT |
| `booked_date` | `date` | The occurrence date selected — for a date-granular booking, the FIRST date. Validated against the recurrence rule by `check_booking_placement()` (was app-layer only) |
| `start_time` | `time` | Start of the booked slot. NULL for date-granular. **Snapshotted and pinned**, not read from the schedule |
| `end_time` | `time` | `start_time + duration × quantity`. NULL for date-granular. Derived server-side; clients never supply it |
| `end_date` | `date` | Last date of a date-granular booking, inclusive. NULL for time-granular |
| `quantity` | `integer` | NOT NULL, default `1`, `check (> 0)`. How many units were booked. Drives `price_paid` and the span |
| `status` | `text` | Nine values: `pending` / `confirmed` / `fulfilled` / `in_progress` / `returned` / `completed` / `disputed` / `cancelled` / `refunded`. CHECK constraint enforces allowed values; a BEFORE UPDATE trigger enforces valid, **actor-aware** transitions. Widened from five by `20260801000002` |
| `status_changed_at` | `timestamptz` | When `status` last changed. Nullable — NULL for rows that have never transitioned, which the auto-acknowledge job treats as not-due. Maintained by `validate_booking_status_transition()`, deliberately **not** `updated_at` (which any column write bumps — restarting a booker's acknowledgement window on an unrelated edit would be a money bug) |
| `fulfilment_pattern` | `text` | FK → `fulfilment_patterns(code)`. NOT NULL, default `'session'`. **Snapshot** of the offering's pattern at booking time, populated on INSERT and pinned against UPDATE by `check_booking_consistency()`. Clients never supply it |
| `price_paid` | `numeric(10,2)` | **Derived** as `offering.price × quantity` by `check_booking_consistency()` and pinned. Clients do not write it — before `20260803000004` the booker did, and the PayMongo route then charged whatever it found |
| `booked_via` | `text` | NOT NULL, default `'booker'`. CHECK in (`booker`, `kiosk`). Where the booking originated. **Pinned against UPDATE** by `bookings_pin_origin` (`20260829000003`) — it decides whether the widened close-out transitions apply, so it must not be editable after creation |
| `notes` | `text` | Optional booker/vendor notes |
| `rejection_reason` | `text NOT NULL DEFAULT ''` | Reason provided by vendor when rejecting/cancelling. Empty string if not applicable |
| `cancelled_by` | `uuid` | FK → `profiles` ON DELETE SET NULL. Records which user performed the cancellation or rejection |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated by trigger |

`booker_id` and `schedule_id` use RESTRICT on delete — booking history must be preserved even if a user is deactivated or a schedule is retired.

`vendor_id` and `offering_id` are denormalised for efficient RLS filtering. A trigger (`check_booking_consistency`) validates they match the referenced schedule on every insert/update.

**Unique index:** `(booker_id, schedule_id, booked_date, coalesce(start_time,'00:00'))` — a booker cannot hold the *same slot* twice, but may hold several slots on one date. The `coalesce` is load-bearing: NULLs compare distinct in a unique index, so date-granular rows would otherwise duplicate freely. Still raises `23505`, so the booker service's `"already_booked"` mapping is unchanged.

**The span is a snapshot, and immutable.** `start_time`/`end_time`/`end_date`/`quantity`/`price_paid` are all computed at INSERT and raise on UPDATE. Same reasoning as `fulfilment_pattern`: the schedule and the offering are mutable, and a vendor editing either must never move a booking that has already been sold. A booking therefore describes its own span with no join — which is why all three clients read these columns rather than joining `schedules`.

⚠️ **`time + interval` wraps in Postgres** (`23:00 + 2h = 01:00`), and an inverted range would make the overlap capacity test match nothing and pass everything. Until `20260828000001` the guard was **ordering** — the window-fit check ran before the arithmetic, and a window could not cross midnight, so a booking that fitted inside one provably could not wrap. **That guard is gone, and so is the need for it:** every time-granular comparison now runs on `timestamp` (`date + time`), which carries the day. The wrap is not avoided; it is unreachable.

⚠️ **`booked_date` is the date the booking STARTS, not the date its schedule's window opened.** For a same-day window those coincide. For a Friday 23:00–01:00 window they do not: the 00:00 slot is stored as **Saturday** 00:00. The *occurrence* is still Friday, and `check_booking_placement()` derives it back (a start earlier in the clock than the window opens can only belong to the previous day's window). Booked date is the primitive because a booking must describe its own span with no join; filing it under the occurrence would make `booked_date + start_time` resolve twenty-four hours early.

**Placement trigger:** `check_booking_placement()` (BEFORE INSERT, `20260803000005`) replaces `check_booking_capacity()`. It answers the whole "can this booking go here" question in one pass, since the parts share the same fetches: shape matches the offering's granularity, the start lands on a real slot boundary inside the window, `booked_date` is a genuine occurrence, capacity is free on **every** slot or date the booking covers, and the same booker holds nothing overlapping. It keeps the `select … for update` row lock from `20260724000003` — that is what closed the TOCTOU race — and the exact `'Schedule is fully booked'` and `'You already have a booking that overlaps'` wordings, which booker string-matches in `booker/lib/bookingInsertError.ts` (called from `services/bookings.service.ts`) to tell the customer the slot filled up or that they already hold that time. ⚠️ Reword either message and booker silently falls back to "Booking failed. Please try again." (`.plans/2026-11-28-booker-overlap-booking-message.md`).

⚠️ **Capacity is checked PER COVERED SLOT, not as one overlap count.** With multi-unit bookings the naive version is wrong: at capacity 2, if A holds 09:00–10:00 and B holds 10:00–11:00, a new 09:00–11:00 booking overlaps *two* bookings and a flat count refuses it — yet slot 09:00 would hold {A, C} = 2 and slot 10:00 {B, C} = 2, both legal.

⚠️ **Trigger timing and NAME are both load-bearing.** BEFORE ROW triggers fire in **alphabetical order of trigger name**. `bookings_check_placement` sorts after `bookings_check_consistency`, which is the only reason the span it reads has already been computed — the old name `bookings_check_capacity` sorted *before* it. And placement is **INSERT only**, while consistency is **INSERT OR UPDATE** (pinning needs UPDATE): making placement match would re-validate every booking against the schedule *as it is now*, so a vendor narrowing a window would render existing bookings un-confirmable, un-completable and un-cancellable, and the hourly auto-acknowledge job would start raising.

**Insert guard:** `bookings_settle_on_insert` (`settle_booking_on_insert()`, BEFORE INSERT, `20261111000001`) runs third: `bookings_check_consistency → bookings_check_placement → bookings_settle_on_insert`. It reads the `price_paid` that consistency derived, so its name must keep sorting after `bookings_check_consistency`. For a caller with a JWT subject it sets `is_paid = (price_paid = 0)`, clears `payment_reference`, and forces `status = pending`, `booked_via = booker`; with no subject (service_role, seed, cron) it returns the row unchanged.

**Status transition trigger:** `validate_booking_status_transition()` fires BEFORE UPDATE and is **actor-aware** as of `20260801000002` — it enforces *who* may make each move, not merely the direction, because "the booker acknowledges" is not expressible in RLS (RLS gates rows, not values). The actor is derived from `auth.uid()`; **NULL means the system actor** (service_role or the pg_cron job).

Nine states, two fulfilment shapes:

```
session:  pending → confirmed → fulfilled  ──(booker)──→ completed
custody:  pending → confirmed → in_progress ─(booker)→ returned ─(vendor)→ completed
```

| From | To | Who may |
|---|---|---|
| `pending` | `confirmed` / `cancelled` | vendor-admin, command |
| `confirmed` | `cancelled` | vendor-admin, command |
| `confirmed` | `fulfilled` *(session)* / `in_progress` *(custody)* | vendor-admin, command |
| `fulfilled` | `completed` | **booker**, system (3d), command |
| `in_progress` | `returned` | **booker**, command |
| `returned` | `completed` | **vendor-admin**, system (3d), command |
| `fulfilled` / `in_progress` | `confirmed` *(undo)* | vendor-admin, command |
| `returned` | `in_progress` *(undo)* | **booker**, command |
| `fulfilled`/`in_progress`/`returned`/`completed` | `disputed` | booker or vendor-admin |
| `disputed` | `completed` / `refunded` / `cancelled` | **command only** |
| `completed` | `refunded` | **command only** |

Three deliberate narrowings versus the pre-2026-08 machine:
1. `completed → refunded` was previously open to any caller passing RLS — including vendor-admins on their own bookings. Now Command-only.
2. **Cancellation is closed once fulfilment starts.** `fulfilled` / `in_progress` / `returned` have no path to `cancelled`; the route is `disputed`, which freezes the payout and puts a human in the loop.
3. A Command admin who is **neither** the booker nor a vendor-admin of the booking must supply a reason via the `app.status_change_note` transaction setting (see `admin_override_booking_status()`), which lands in `booking_status_log.notes`. Dispute resolution is exempt — it carries its own `resolution_notes`.

**`in_progress` has no timer, by design.** `auto_acknowledge_bookings()` never advances it: an asset that never came back must never auto-complete and pay the vendor. Command's Overview surfaces stale ones (`oversight.service.ts`) as the only escape.

**Audit trigger:** `log_booking_status_change()` fires AFTER UPDATE and writes a row to `booking_status_log` whenever `status` changes. As of `20260801000002` it also populates `notes` from `current_setting('app.status_change_note')`, so an administrative override is legible afterwards rather than looking identical to a decision the two parties made themselves.

**Payment columns:** `payment_reference text` stores the PayMongo Checkout Session ID; `is_paid boolean default false` is set to `true` by the webhook handler when payment is confirmed. **A free (₱0) booking is settled at INSERT instead** (`20261111000001` for booker, the kiosk route for kiosk), so it never reaches PayMongo and writes no ledger row. For a signed-in caller the database derives `is_paid` and clears `payment_reference`; the client cannot set either. ⚠️ Never settle a free booking with a later UPDATE: that fires `bookings_create_transaction` and writes a ₱0 ledger row.

**Future:** `start_time` snapshot (so if a schedule's time changes, the booking still shows the original time), rating/review join.

---

### `offering_attachments`
Files a vendor attaches to an offering. Added `20260829000001` for Kiosk Mode.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `offering_id` | `uuid` | FK → `offerings` ON DELETE CASCADE |
| `kind` | `text` | CHECK in (`photo`, `document`). **The whole taxonomy** — an earlier draft had `info`/`waiver`/`terms`, but "Court Rules" vs "Waiver" is carried by `title`, so those values were a vocabulary nothing read |
| `title` | `text` | |
| `storage_path` | `text` | Object key. **Which bucket it points at is derived from `kind`** — `photo` → the public `offering-photos`, otherwise the private `offering-attachments`. There is no bucket column, so that rule lives in exactly two places: this table's comment and the service that resolves a URL. NULL for a document written as inline text |
| `body` | `text` | Inline text, for a document with no uploaded file |
| `version` | `integer` | Bumped when wording materially changes; snapshotted onto acknowledgements |
| `requires_signature` | `boolean` | Document only, enforced by `offering_attachments_photo_no_signature` |
| `sort_order` | `integer` | Photos: gallery order — **the first is the cover the kiosk shows**. Documents: reading order |
| `is_active` | `boolean` | Soft delete. Prefer deactivating over deleting once acknowledged: `attachment_id` below is ON DELETE SET NULL, so a hard delete blanks the link on historical proof |

> **There is no `requires_agreement`, deliberately.** Every document must be accepted
> before payment — that is the product rule, not a per-row choice — so the column would
> have carried `true` forever. `kind = 'document'` **is** the agreement requirement, and
> `requires_signature` is the only per-document lever. The consequence, accepted: an
> offering cannot attach a read-only leaflet (a map, parking directions) without forcing
> an acceptance tick.

> **Uploaded documents are opened at the kiosk** (2026-09-12) through a signed URL on
> `offering-attachments`, minted under the kiosk's vendor-admin session — the
> `attachments active users read` policy already allows it. A document written as text is
> shown inline instead. Editing a document's `body` does **not** bump `version`
> (`updateAttachment` never touches it), so acknowledgements cannot tell two wordings of the
> same version apart — a recorded follow-up.

> **The kiosk's conditional steps read the flags, never "has attachments."** Photos live
> in this same table, so an offering with two photos and no waiver *has attachments* — an
> existence test would put an empty agreements step in front of the most ordinary
> offering there is.

---

### `booking_acknowledgements`
Append-only proof that a customer accepted an offering's documents. One row **per
document**, not per booking — the same shape, and for the same reason, as
`legal_acceptances`.

**Read by** (2026-09-12) the vendor portal's booking details modal
(`vendor/services/bookingAcknowledgements.service.ts`): title, version, `agreed_at`,
`signer_name` and `signature_path`, with the signature fetched from `booking-signatures` as a
short-lived signed URL — once per distinct path, since one kiosk signature is shared by every
signed row. `ip_address` and `user_agent` are deliberately not selected. No policy or grant
changed: the existing vendor-admin SELECT policy and the `signatures vendor admin read own`
storage policy already permitted both reads.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK. **Generated by the writer before the row is inserted** — the signature object is keyed on it, and the row is written once, complete |
| `booking_id` | `uuid` | FK → `bookings` ON DELETE CASCADE. The booking is the subject of the evidence; the row has no meaning without it |
| `attachment_id` | `uuid` | FK → `offering_attachments` **ON DELETE SET NULL** — deleting an attachment must not destroy the proof that a customer agreed to it |
| `attachment_title` / `attachment_version` / `attachment_kind` | | **Snapshots.** What keeps the row legible after the attachment it refers to is edited or retired |
| `signature_path` | `text` | Object in `booking-signatures`. NULL when the document required agreement only |
| `signer_name`, `ip_address`, `user_agent` | | Evidentiary context; the last two are nullable because a proxy may strip either |

> **Append-only, and structurally so.** SELECT policies only — there is no INSERT,
> UPDATE or DELETE policy for any role. ⚠️ **A grant alone would not have been enough:**
> `20260620000001` revokes default privileges from `anon` and `authenticated` but **not**
> from `service_role`, and the platform's default ACL for postgres-owned tables is
> `service_role=arwdDxtm`. Granting `select, insert` therefore restricted nothing —
> measured on a live database, service_role still held UPDATE, DELETE and TRUNCATE. An
> explicit `revoke update, delete, truncate … from service_role` is what makes the
> guarantee real. **A grant is additive; it cannot take away what the default ACL
> already gave.**

---

### `booking_documents`
Files uploaded by the booker at booking time.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `booking_id` | `uuid` | FK → `bookings` ON DELETE CASCADE |
| `label` | `text` | Document name, e.g. "Valid Government ID" |
| `storage_path` | `text` | Supabase Storage object path |
| `is_required` | `boolean` | Whether this document was required at booking time |
| `uploaded_at` | `timestamptz` | |

Write-once semantics — to replace a document, delete + insert. Only bookers may insert documents for their own bookings (INSERT policy checks ownership + `is_active()`). The `pending`-only restriction applies to DELETE: bookers may remove documents only while the booking is still `pending`.

> **Current state (2026-10-03):** ✅ **Live.** The booker uploads to the private
> **`booking-documents`** bucket (`20261002000001_booking_documents_storage.sql`) and writes
> these rows, in `booker/services/bookingDocuments.service.ts`. Path is
> `{booking_id}/{uuid}.{ext}`, which every storage policy keys on.
> ⚠️ **Writes happen after the booking row exists** — both this table's INSERT policy and the
> storage policies resolve ownership through `bookings`, so there is nothing to own before then.
> ⚠️ **No vendor UI reads these rows yet**, despite the vendor-admin SELECT policy that has
> existed since this table shipped. Tracked as C1 in
> `.plans/2026-10-02-booker-search-and-booking-gaps.md`.

---

### `booking_status_log`
Immutable audit trail of every booking status change. Written only by the `log_booking_status_change()` AFTER UPDATE trigger — never by application code directly. No INSERT RLS policy exists for authenticated users.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `booking_id` | `uuid` | FK → `bookings` ON DELETE CASCADE |
| `changed_by` | `uuid` | FK → `profiles` ON DELETE SET NULL. The user whose session triggered the change (via `auth.uid()`) |
| `from_status` | `text` | The status before the update |
| `to_status` | `text` | The status after the update |
| `notes` | `text NOT NULL DEFAULT ''` | The reason supplied via the `app.status_change_note` transaction setting, which Command overrides are **required** to set (`admin_override_booking_status()`). Empty for ordinary party-driven transitions. Went unwritten from `20260516000006` until `20260801000002` taught the logger to populate it |
| `changed_at` | `timestamptz` | Default `now()` |

**RLS:**
- Bookers can SELECT rows for their own bookings (`booker_id = auth.uid()`)
- Vendor admins can SELECT rows for bookings at their vendor
- Command admins/root can SELECT all rows
- No INSERT/UPDATE/DELETE policies for app users — trigger-only writes (executed as service role via `SECURITY DEFINER`)
- ⚠️ Policies were not the whole story: `service_role` held every table privilege here by default until `20260911000003` revoked them, leaving `select, insert`. "Immutable audit trail" is enforced from that migration onward, not from this table's own (see `vendor_payout_method_log`)

---

### `booking_disputes`
A flag raised on a booking by either party. Freezes the vendor payout until a Command admin resolves it. **Flag-only by design** — there is no counterparty-response step and no self-service withdrawal; "Command resolves manually" *is* the model. A flag raised in error is resolved back to `completed`, the same single action that resolves a real one.

⚠️ **Two kinds since 2026-10-03** (`kind`): an ordinary **complaint**, and a **refund request** raised from booker. ⚠️ **A booker may only ASK for a refund before delivery** — `refundBlockedReason` offers the control on `pending`/`confirmed` only. After delivery their route is a complaint, and a Command admin decides. That rule is not written anywhere else and is the reason the obvious route is sometimes absent.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `booking_id` | `uuid` | FK → `bookings` ON DELETE CASCADE |
| `raised_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `raised_role` | `text` | CHECK in (`booker`, `vendor`). **Derived server-side** by the RPC from the caller's actual relationship to the booking — never accepted from the client |
| `kind` | `text` | CHECK in (`complaint`, `refund_request`). Default `complaint` (`20261003000002`). ⚠️ **Not cosmetic — it changes which outcomes are legal.** A complaint moves the booking to `disputed`, where all three outcomes apply. A **refund request leaves the booking's real status alone** (decision D8-c), so only the outcomes that status permits are offered; "Complete it" on an undelivered booking would be refused by the transition trigger. Command's `lib/flagOutcomes.ts` mirrors that table |
| `reason` | `text` | CHECK `char_length` between 10 and 2000 |
| `status` | `text` | CHECK in (`open`, `resolved`). Default `open` |
| `resolution_notes` | `text NOT NULL DEFAULT ''` | Command's note on how this was resolved |
| `resolution_outcome` | `text` | CHECK in (`completed`, `refunded`, `cancelled`). Nullable until resolved |
| `resolved_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `resolved_at` | `timestamptz` | Nullable |
| `created_at` / `updated_at` | `timestamptz` | `updated_at` maintained by `set_updated_at()` |

**Indexes:** `booking_disputes_one_active_idx` — a **partial** unique index on `(booking_id) where status = 'open'`, so a booking has at most one live flag but may be flagged again after an earlier one is resolved. Plus `booking_disputes_booking_idx` and a partial `booking_disputes_open_idx on (created_at) where status = 'open'` powering Command's queue oldest-first.

**Write path — RPC only.** No INSERT/UPDATE/DELETE policies exist for `authenticated`, mirroring `booking_status_log` and `booking_transactions`. Both `SECURITY DEFINER` RPCs move `bookings.status` in the **same transaction** as the dispute row, so the two can never disagree about whether a booking is under dispute:

- `raise_booking_dispute(p_booking_id uuid, p_reason text) → uuid` — either party. Derives `raised_role`, refuses a Command admin who is neither party, rejects a second open flag, inserts, and moves the booking to `disputed` (which is what freezes the payout via `bookings_sync_payout_status`).
- `resolve_booking_dispute(p_dispute_id uuid, p_outcome text, p_notes text default '') → void` — **Command only**. Closes the flag and moves the booking to the chosen outcome.

⚠️ **Resolution text belongs in `resolution_notes`, never in `bookings.rejection_reason`.** `notify_on_booking_status_change()` treats any transition to `cancelled` carrying a non-empty `rejection_reason` as a vendor **rejection** and would email the booker "Booking Rejected" with these internal notes in the body. `resolve_booking_dispute()` deliberately never writes that column.

**RLS — SELECT only:** bookers read their own bookings' flags; vendor admins read their vendor's, gated `is_active() and has_vendor_role(...)` (the helper checks membership and role only, so without `is_active()` a **suspended** vendor-admin would keep reading dispute detail); Command admins/root read all.

> The fuller workflow (counterparty response, withdrawal, photo evidence) is a deferred follow-up. This table is a strict **subset** of that target shape, so reaching it is additive — nothing built here has to be undone.

---

### `platform_fee_settings`
Single-row global **money policy**: the commission the platform takes from every booking payment, and (since `20260911000001`) the withholding-tax rule applied to what vendors are transferred. Managed by Command admins via the Settings → Platform Fee tab. Both apply across the board — there is no per-vendor rate.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `smallint` | PK, `default 1`, `check (id = 1)` — makes the table physically single-row, so no query has to decide which config row is current |
| `fee_percent` | `numeric(5,2)` | NOT NULL, default `0`, `check (>= 0 and <= 100)`. Percentage deducted from each payment |
| `withholding_rate_percent` | `numeric(5,2)` | NOT NULL, default `1.00`, `check (0–100)`. Withholding = payout × rate% × base% |
| `withholding_base_percent` | `numeric(5,2)` | NOT NULL, default `50.00`, `check (0–100)`. The portion of the payout the rate applies to; `50` is "of one half". Saved as a pair with the rate — half a rule snapshotted onto payments is a rule nobody chose |
| `affiliate_tax_percent` | `numeric(5,2)` | Nullable, `0 ≤ x < 100` (`20261118000001`). The tax taken off Ezzy's fee before affiliate commission. **Starts NULL: no commission is calculated until it is set** (affiliate Q34, Q41) |
| `affiliate_default_rate_percent` | `numeric(5,2)` | NOT NULL, default `1.00`. The affiliate rate when `affiliates.commission_rate_percent` is NULL (Q35) |
| `affiliate_min_withdrawal` | `numeric(10,2)` | Nullable, `> 0`. **Withdrawals are off while NULL** (Q45) |
| `affiliate_commission_live_from` | `timestamptz` | Stamped by the `platform_fee_settings_stamp_affiliate_live_from` trigger the first time the tax rate is set; never changes afterwards, and a CHECK refuses clearing the tax rate once it is stamped. Commission counts only bookings first completed at or after it (Q36) |
| `updated_by` | `uuid` | FK → `profiles` ON DELETE SET NULL. The Command admin who last changed the rate. Written by the app layer — `set_updated_at()` only maintains `updated_at` |
| `updated_at` | `timestamptz` | Default `now()`; maintained by the `set_updated_at()` trigger |

**`fee_percent` is seeded at `0` deliberately** — a migration must be environment-neutral and must never start charging vendors a fee on its own. Local dev sets a demonstration rate (12%) in `seed.sql`; production is configured through the Command UI.

**The withholding columns deliberately do NOT follow that rule** (`20260911000001`): they default to 1.00 / 50.00. The commission is a commercial choice a migration must not make; withholding is a tax obligation the business already has, and a zero default would make every "to transfer" figure on the Payouts page overstate what staff should send — while the backfill recorded zero withholding on existing rows.

**RLS:** **Command admin/root SELECT only** since `20260726000001` narrowed the earlier "all authenticated" read (the ledger trigger and the affiliate functions read it as SECURITY DEFINER; affiliates see the minimum through `affiliate_balance()` and the rate, tax rate and go-live through `affiliate_my_terms()`, `20261127000001`); only `admin`/`root` on the `command` portal UPDATE. No INSERT/DELETE for authenticated — the single row is seed-fixed, mirroring `notification_email_settings`.

> **Neither rule is applied live at read time.** Both are snapshotted onto each `booking_transactions` row when payment is confirmed. Editing them affects future payments only; a saved payout changes afterwards only through `correct_booking_transaction()`, which logs it — see `booking_transactions` and `booking_transaction_corrections`.

---

### `booking_transactions`
Immutable ledger of confirmed payments — one row per booking, created the moment that booking is first paid. Holds the financial breakdown: what the booker paid, the platform's cut, and what the vendor is owed. Read by the vendor Transactions page.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `booking_id` | `uuid` | FK → `bookings` ON DELETE CASCADE. **`NOT NULL UNIQUE`** — enforces 1:1 and is the idempotency guard against the trigger firing twice |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE RESTRICT. Denormalised from `bookings.vendor_id` for efficient RLS filtering, same rationale as `bookings.vendor_id` itself |
| `amount_paid` | `numeric(10,2)` | NOT NULL. Copied from `bookings.price_paid` |
| `platform_fee_percent` | `numeric(5,2)` | NOT NULL. The `platform_fee_settings.fee_percent` value **in force when this payment was confirmed** — a historical record, not a live lookup |
| `platform_fee_amount` | `numeric(10,2)` | NOT NULL. `round(amount_paid * platform_fee_percent / 100, 2)` |
| `payout_amount` | `numeric(10,2)` | NOT NULL. `amount_paid - platform_fee_amount`. Computed from a single rounded fee value, so `platform_fee_amount + payout_amount = amount_paid` exactly |
| `withholding_rate_percent` | `numeric(5,2)` | NOT NULL. The `platform_fee_settings.withholding_rate_percent` in force when this payment was confirmed (`20260911000001`) |
| `withholding_base_percent` | `numeric(5,2)` | NOT NULL. Likewise for the base. Both are recorded so a rate change never re-prices history |
| `withholding_amount` | `numeric(10,2)` | NOT NULL. `withholding_amount(payout_amount, rate, base)`, i.e. `round(payout × rate% × base%, 2)`. CHECK `>= 0 and <= payout_amount`. ⚠️ A **record** of a deduction — the platform transfers nothing; a human sends the money |
| `net_payout_amount` | `numeric(10,2)` | **GENERATED** `payout_amount - withholding_amount`, stored. What staff actually transfer. Generated so no write path can make it disagree with its inputs |
| `payout_status` | `text` | NOT NULL, default `'held'`. CHECK in (`held`, `releasable`, `released`, `reversed`). The payout lifecycle — the one mutable part of this row. Moved by the `sync_booking_payout_status()` trigger or a Command-only definer RPC — `release_payouts_with_statements()` since `20260913000001` (formerly `release_booking_payouts()`) — never by an `authenticated` write |
| `released_at` | `timestamptz` | When the platform recorded the payout as disbursed. Set alongside `payout_status = 'released'`; NULL otherwise |
| `created_at` | `timestamptz` | Default `now()`. **When payment was confirmed** — this is the transaction date the apps filter and summarise by, *not* `bookings.booked_date` (when the service occurs) |

Indexes: `booking_transactions_vendor_created_idx on (vendor_id, created_at desc)` — every read is "this vendor's transactions, newest first", optionally within a date range. `booking_transactions_payout_status_idx on (vendor_id, payout_status)` — Command's payout queue and the payable rule.

**`payout_status` transitions** (`20260801000003`): `held → releasable` when the booking reaches `completed`; back to `held` if it is flagged (`disputed`); `→ reversed` on `cancelled`/`refunded`. **`released` is never downgraded** — money that has left really has left, so a refund after release surfaces in Command's Payouts → Owed back rather than being papered over. Both vendor clients key their "payable" rule on this column, **never** on booking status.

**Write path — trigger only.** `bookings_create_transaction` (`create_booking_transaction()`, SECURITY DEFINER) fires `AFTER UPDATE OF is_paid on bookings`, guarded by `when (old.is_paid is distinct from new.is_paid and new.is_paid = true)`. That is exactly the write the PayMongo webhook performs (`booker/app/api/payment/webhook/route.ts` does `update bookings set is_paid = true ... where is_paid = false`), so **a failed, abandoned, or expired payment never produces a row here** — `is_paid` simply stays `false` and the trigger never fires. Anchoring to the *column* rather than the webhook means the ledger stays correct no matter which code path confirms a payment in future (e.g. a manual "mark as paid" admin action), and required no changes to the booker app.

**Why the fee is snapshotted, not recomputed:** so that changing the global percentage never retroactively moves a vendor's historical payout figures. Mirrors how `booking_status_log` and `vendor_status_log` preserve history rather than deriving it.

**Amended 2026-08-01 — the ledger is immutable in its FIGURES, not in every column.** `20260801000003` adds `payout_status` (`held → releasable → released`, or `reversed`) and `released_at`. `amount_paid`, `platform_fee_percent`, `platform_fee_amount` and `payout_amount` remain written-once and never recomputed, so changing the global fee still cannot move a vendor's historical figures. The payout lifecycle is explicitly mutable — but there is still **no `authenticated` write path**: it moves by trigger (`sync_booking_payout_status`) or by the Command-only `release_booking_payouts()` definer RPC.

**Amended 2026-09-11 — the figures are no longer absolutely immutable, and the rule that replaced immutability is worth stating exactly.** `20260911000002` allows a money figure to change after payment **only** through `correct_booking_transaction()`: Command-only, a reason of at least 10 characters, amounts recomputed from rates by the same functions used at payment, and the before/after values written to `booking_transaction_corrections` **in the same transaction** — so a corrected figure without a log entry cannot exist. There is still no `authenticated` write path. What remains true from 2026-08-01: nothing recomputes on read, and editing a rate in Settings never touches a saved row.

⚠️ **Correcting the commission is visible to vendors.** `platform_fee_percent`, `platform_fee_amount` and `payout_amount` are displayed by the vendor web and mobile apps, which are not notified and show no explanation. The withholding columns are not read by either vendor app.

⚠️ **`payout_status = 'reversed'` means the VENDOR will not be paid.** It says nothing about whether the *booker* was refunded — there is no refund mechanism in this system (PayMongo's refund API is never called). Never label it "Refunded" in any UI.

**Status is deliberately NOT stored here.** The financial figures must never drift, but booking status is live and mutable (`pending → confirmed → completed → refunded`); freezing it would show a booking as permanently "confirmed" after it was refunded. Readers join `bookings` for current status. Refunded/cancelled rows **stay in the ledger** (the payment really happened) but the apps exclude them from payout totals.

**No backfill.** Bookings already `is_paid = true` before this migration shipped have no ledger row — the trigger only fires on a fresh false→true transition. This was a deliberate decision: there is no historical fee percentage to snapshot for payments made before any fee policy existed, so inventing one would be more misleading than an admittedly-incomplete ledger.

**RLS:**
- Vendor admins SELECT their own vendor's rows — `is_active() and has_vendor_role(vendor_id, 'vendor-admin')`. The `is_active()` guard is **required**: `has_vendor_role()` checks membership and role only and does *not* consider profile status, so without it a **suspended** vendor-admin would retain access to financial data
- Command admins/root SELECT all rows
- No INSERT/UPDATE/DELETE policies for authenticated — trigger-only writes, mirroring `booking_status_log`. The ledger is append-only by construction

---

### `booking_transaction_corrections`
Append-only record of every change to a `booking_transactions` money figure after payment (`20260911000002`). Written **only** by `correct_booking_transaction()`, in the same transaction as the change it describes.

Exists because the ledger stopped being absolutely immutable. A saved commission or withholding rule can be wrong — mistyped in Settings before a batch of payments — and the alternative to correcting it was leaving vendors' figures wrong forever, or editing rows by hand with no record.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `transaction_id` | `uuid` | FK → `booking_transactions` ON DELETE CASCADE |
| `corrected_by` | `uuid` | FK → `profiles` ON DELETE SET NULL — the record survives the person |
| `corrected_at` | `timestamptz` | Default `now()` |
| `reason` | `text` | NOT NULL, CHECK ≥ 10 characters after trimming. The RPC refuses anything shorter |
| `payout_status` | `text` | NOT NULL. The payout's status **at the time of correction** — `released` means the money had already been sent, so the correction changed a record and not a transfer |
| `from_*` / `to_*` | `numeric` | Both sides of each figure: fee percent, fee amount, payout amount, withholding rate/base percent, withholding amount |

Index: `(transaction_id, corrected_at desc)` — every read is "this payout's corrections, newest first".

**RLS:** Command admin/root SELECT only. Grants: `authenticated` SELECT, `service_role` SELECT+INSERT, and `20260911000003` **revokes everything else from `service_role`** so append-only is actually enforced rather than merely intended. The definer RPC inserts as the table owner.

---

### `payout_statements`
One row per vendor per Mark Paid confirmation in Command (`20260913000001`): the payout statement **exactly as the admin reviewed it and as the vendor's admins were emailed it**. Written only by `release_payouts_with_statements()`.

It is a **stored snapshot, not a view over the ledger**, because a paid payout's figures can still be corrected (`correct_booking_transaction()`); a statement already sent must not change with them.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `reference` | `text` | NOT NULL, UNIQUE. `'EZP-'` + first 12 hex chars of `fingerprint`, upper-cased. Known at preview, so the modal and the PESONet file's Remarks carry it before confirming |
| `vendor_id` | `uuid` | FK → `vendors` ON DELETE RESTRICT (mirrors `booking_transactions.vendor_id`) |
| `run_id` | `uuid` | NOT NULL. Shared by every statement from one confirmation |
| `request_id` | `uuid` | NOT NULL. The client's idempotency key for one review; `unique (request_id, vendor_id)` |
| `fingerprint` | `text` | NOT NULL, CHECK 32 hex. md5 of the statement's vendor, items and totals — excluding `reference` and `issued_on_display` |
| `snapshot` | `jsonb` | NOT NULL, CHECK object with `version = 1`. `{version, currency, reference, issued_on_display, vendor{id,name}, items[…], totals{…}}`; raw amounts are 2-decimal strings, `*_display` strings are rendered verbatim by Command and by the email |
| `created_by` | `uuid` | FK → `profiles` ON DELETE SET NULL |
| `created_at` | `timestamptz` | Default `now()` |

Indexes: `(vendor_id, created_at desc)`, `(created_by)`.

### `payout_statement_items`
Which payouts each statement covers, in statement order. Figures live once, in the parent's `snapshot`.

| Column | Type | Notes |
|--------|------|-------|
| `statement_id` | `uuid` | FK → `payout_statements` ON DELETE RESTRICT |
| `transaction_id` | `uuid` | FK → `booking_transactions` ON DELETE RESTRICT, **UNIQUE** — the database backstop for "a payout is never on two statements" |
| `position` | `integer` | CHECK > 0. PK `(statement_id, position)` |

⚠️ The RESTRICT from `booking_transactions` means deleting a booking whose payout is on a statement fails. `supabase/demo/demo-teardown.sql` removes demo payouts from statements first (and a statement only when no real payout remains on it) for exactly this reason.

**RLS (both tables):** Command admin/root SELECT only. **Grants:** `revoke all` from `anon`, `authenticated`, `service_role`, then `select` to `authenticated` and `service_role` — append-only for everyone, including `service_role` (the `20260911000003` lesson). The definer RPC writes as the table owner.

---

### `notification_type_settings`
Platform-wide on/off controls per notification type. Seeded in migration; managed by Command admins through the Notification Settings page. Disabling a type suppresses future inserts of that type — it does not delete existing rows.

| Column | Type | Notes |
|--------|------|-------|
| `type` | `text` | PK. One of 7 known values (see below) |
| `label` | `text` | Human-readable name, e.g. "Booking Confirmed" |
| `description` | `text` | Explains when/why this notification fires |
| `is_enabled` | `boolean` | Default `true`. Triggers and app-layer writes check this before inserting |

**Seeded types:**

| Type | Recipient portal | Trigger |
|------|-----------------|---------|
| `booking_confirmed` | booker | Vendor approves a booking |
| `booking_rejected` | booker | Vendor rejects a booking |
| `booking_cancelled` | booker | Vendor cancels a confirmed booking |
| `new_booking` | vendor | Any booking is inserted — booker app **or kiosk** (AFTER INSERT trigger, so it fires for service-role inserts too) |
| `payment_confirmed` | vendor | PayMongo webhook confirms payment (booker app and paid kiosk bookings) |
| `kiosk_booking_confirmed` | booker | The kiosk customer's confirmation (`20260908000001`): written by the webhook for a **paid** kiosk booking, and by the kiosk booking route for a **free** one (2026-09-12). Never for booker-app bookings |
| `vendor_pending_approval` | command | Vendor self-registers |
| `new_user_registration` | command | Any user self-registers (source: `booker` or `vendor_admin` in `data`) |
| `account_deletion_requested` | vendor | A vendor-admin requests account closure |
| `account_deletion_completed` | vendor | A closure has been executed. **Written before the account is deleted** — see `account_deletion_requests` |
| `account_deletion_rejected` | vendor | Command cannot action a closure request |
| `account_deletion_pending_review` | command | A vendor requests account closure |
| `affiliate_referral_code_changed` | affiliate | An affiliate's referral code changed (not on import). Generic template (`20261118000002`) |
| `affiliate_withdrawal_requested` | command | An affiliate (or Command on their behalf) opened a withdrawal; one row per active admin/root (`20261118000004`) |
| `affiliate_withdrawal_received` | affiliate | The affiliate's withdrawal request was received |
| `affiliate_withdrawal_completed` | affiliate | Ezzy sent the withdrawal. **Bespoke receipt template** listing its lines |
| `affiliate_withdrawal_rejected` | affiliate | Command rejected the withdrawal, with the reason |

**RLS:** All authenticated users can SELECT (needed by triggers and the app layer's `is_enabled` check). Only `admin` / `root` roles can UPDATE. No app-layer INSERT or DELETE.

---

### `notifications`
Persistent in-app alerts for all three portals. Written exclusively by SECURITY DEFINER triggers and the service-role app layer (register routes, webhook). Never written by client-side code.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | FK → `profiles` ON DELETE CASCADE |
| `portal` | `text` | FK → `portals(name)`. One of `booker`, `vendor`, `command`. Used in all queries and Realtime filter to prevent cross-portal contamination for dual-role users |
| `type` | `text` | FK → `notification_type_settings(type)` ON DELETE RESTRICT |
| `title` | `text` | Short headline |
| `body` | `text` | Full notification message |
| `data` | `jsonb` | Contextual payload (booking_id, vendor_name, booker_name, source, etc.) |
| `is_read` | `boolean` | Default `false`. Bidirectional — can be toggled back to unread |
| `is_archived` | `boolean` | Default `false`. Hides from main panel; visible in archive view |
| `created_at` | `timestamptz` | |

**Fan-out model:** Command notifications are written once per target user (one row per admin/root user). This preserves per-user read/archive state at the cost of N rows per event — acceptable at Ezzy Command scale (< 10 users).

**Write paths:**
- `notify_on_new_booking()` trigger: writes `new_booking` to all `vendor-admin` members of the booking's vendor
- `notify_on_booking_status_change()` trigger: writes `booking_confirmed` / `booking_rejected` / `booking_cancelled` to the booker
- `vendor/app/api/auth/register/route.ts`: writes `vendor_pending_approval` + `new_user_registration` to all command admins/root
- `booker/app/api/register/route.ts`: writes `new_user_registration` to all command admins/root
- `booker/app/api/payment/webhook/route.ts`: writes `payment_confirmed` to all vendor-admin members of the booking's vendor, and `kiosk_booking_confirmed` to the customer when the paid booking is a kiosk one
- `vendor/app/api/kiosk/booking/route.ts`: writes `kiosk_booking_confirmed` to the customer for a **free** (₱0) kiosk booking, which never reaches the webhook (2026-09-12)

**Lifecycle:** `is_read` is toggled by the user (bidirectional). `is_archived` hides from main panel; appears in archive view. Delete is permanent (user-initiated, with confirmation). Main panel shows `is_archived = false`; archive view shows `is_archived = true`.

**Realtime:** `notifications` is added to the `supabase_realtime` publication. Each portal subscribes to INSERTs filtered by `user_id=eq.<uid>,portal=eq.<portal>` — the `portal` filter prevents dual-role users from seeing another portal's notifications in the wrong app.

**RLS:** Users SELECT, UPDATE, and DELETE their own rows (`user_id = auth.uid()`). No INSERT policy — trigger-only and service-role writes only.

**Email dispatch:** An AFTER INSERT trigger `notifications_dispatch_email` (function `dispatch_notification_email()`, migration `20260624000003`) fires on every insert. It uses `pg_net` (`net.http_post`) to POST only the new `id` to the `send-notification-email` Edge Function, which re-reads the row with service role, renders a template, and sends via Resend. So one notification row = one email. The Edge Function URL + shared secret live in Supabase Vault (never in the migration); if they are absent (e.g. local dev without setup) the trigger no-ops so inserts and `db reset` seeding are never blocked. `net.http_post` is fire-and-forget and delivers after commit, so a send failure can never roll back or slow the insert. The three Next.js apps contain **no** Resend code — email is centralized in this one Edge Function (`backbone/supabase/functions/send-notification-email/`).

---

### `notification_email_settings`
Per-portal master switch for outbound notification emails. Seeded one row per portal (all enabled). Managed by Command admins. Gates **only** the email channel — the in-app notification still fires when a portal's email is disabled. (Contrast with `notification_type_settings.is_enabled`, which gates whether the notification row is created at all.)

| Column | Type | Notes |
|--------|------|-------|
| `portal` | `text` | PK. FK → `portals(name)`. One of `booker`, `vendor`, `command` |
| `is_email_enabled` | `boolean` | Default `true`. The Edge Function reads the target notification's portal and skips sending (log `skipped`) when this is `false` |

**RLS:** All authenticated users can SELECT (needed by the Command UI). Only `admin` / `root` roles can UPDATE. No INSERT or DELETE for authenticated — rows are seed-fixed, one per portal.

---

### `notification_push_settings`
Per-portal master switch for outbound **push** notifications — the exact counterpart of `notification_email_settings`, deliberately mirroring its shape so Command manages both channels the same way. Gates only the push channel; the in-app notification and the email are unaffected.

| Column | Type | Notes |
|--------|------|-------|
| `portal` | `text` | PK. FK → `portals(name)`. One of `booker`, `vendor`, `command` |
| `is_push_enabled` | `boolean` | Default `true`. Read by the `dispatch_notification_push()` trigger before it calls the Edge Function |

**A missing row counts as disabled, not enabled.** The trigger tests `is not true`, so a portal nobody has configured never starts pushing to lock screens.

**RLS:** All authenticated users can SELECT (Command UI). Only `admin` / `root` in the `command` portal can UPDATE. No INSERT or DELETE for authenticated — seed-fixed, one row per portal.

---

### `device_push_tokens`
One row per app install that has been granted notification permission. Written by the mobile clients for their own user; read for dispatch by `service_role` inside the `send-push-notification` Edge Function, **never by a client**.

**Shared across portals, not vendor-specific.** `ezzy-vendor-mobile` was the first consumer; `ezzy-booker-mobile` uses the same table with `portal = 'booker'`.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `user_id` | `uuid` | FK → `profiles(id)` ON DELETE CASCADE |
| `token` | `text` | `NOT NULL UNIQUE` — an `ExpoPushToken[...]`. Unique because reinstalling or restoring a backup can hand the same token to a different user; one row per token is what stops a notification reaching whoever held it previously |
| `platform` | `text` | CHECK in (`ios`, `android`) |
| `portal` | `text` | FK → `portals(name)`. Which app this install is |
| `device_name` | `text` | Nullable, for the user to recognise a device |
| `created_at` | `timestamptz` | Default `now()` |
| `last_seen_at` | `timestamptz` | Default `now()`. Touched after each successful send |

**Indexes:** `device_push_tokens_user_portal_idx` on `(user_id, portal)` — the dispatch lookup.

**Token hygiene:** the Expo Push API returns `DeviceNotRegistered` for uninstalled apps and revoked permissions; the Edge Function deletes those rows. Without that the table accumulates dead addresses and every send slows.

**RLS:** own rows only, in all four directions (`user_id = auth.uid()`). There is deliberately **no** cross-user SELECT policy — a push token is a delivery address, and dispatch runs under `service_role`, which bypasses RLS.

---

### `notification_emails`
Outbound-email delivery log and idempotency guard. One row per notification. Written exclusively by the `send-notification-email` Edge Function via service role.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `notification_id` | `uuid` | FK → `notifications(id)` ON DELETE CASCADE. `NOT NULL UNIQUE` — the uniqueness is the idempotency guard |
| `recipient_email` | `text` | The address the email was (or would be) sent to |
| `status` | `text` | CHECK in (`sending`, `sent`, `failed`, `skipped`). `sending` is the claim-first state inserted before the send, then updated to `sent`/`failed` |
| `provider_message_id` | `text` | Resend message id on success. Nullable |
| `error` | `text` | Error detail on failure. Nullable |
| `attempted_at` | `timestamptz` | Default `now()` |

**Idempotency:** the function inserts a `sending` row first; a concurrent retry hits the `unique(notification_id)` violation and bails, so a notification is never emailed twice.

**RLS:** Enabled with **no** authenticated policies — service-role-only operational data. `authenticated` has no grants either. (A command-admin SELECT policy can be added later to surface delivery failures.)

---

### `kyc_document_types`
Per-applicant-type list of **suggested** verification documents — guidance only (D-1 = B). Seeded; managed by Command admins. Not referenced by any FK: uploads carry a free-text label. ⚠️ **Dormant — no app queries this table.** The "Suggested: …" hint comes from hardcoded arrays (`vendor/services/kyc.service.ts`, `command/services/kyc-admin.service.ts`), and since 2026-10-19 the vendor's first submission uses fixed slots defined in `vendor/lib/kycDocumentSlots.ts` whose stored labels (`dti-document`, `mayors-permit`, companies only — individuals upload no documents) are **not** this table's `code` values. See `vendor-kyc.md`.

| Column | Type | Notes |
|--------|------|-------|
| `code` | `text` | PK, e.g. `business_permit` |
| `label` | `text` | Display name, e.g. "Business Permit" |
| `description` | `text` | Default `''` |
| `applies_to` | `text` | CHECK in (`company`, `individual`, `both`). Default `both`. Suggestions shown to a vendor = rows where `applies_to in (vendor kyc_type, 'both')` |
| `sort_order` | `smallint` | Default `0` |

**RLS:** all authenticated users SELECT (guidance is not sensitive); `admin`/`root` manage. Seeded rows cover both types (e.g. business permit, DTI/SEC registration → company; government ID, selfie with ID → individual; proof of address → both).

---

### `vendor_kyc`
One KYC header row per vendor. Carries the applicant type **and** the whole-packet review state (D-2/D-6 = B). Created by `POST /api/kyc/submit` (`vendor/app/api/kyc/submit/route.ts`, service role) when the signed-in vendor first submits; **no header** means "not submitted yet". Since 2026-09-30 the vendor already exists from signup — before that, the header was created with the account by the old atomic register route.

| Column | Type | Notes |
|--------|------|-------|
| `vendor_id` | `uuid` | PK, FK → `vendors` ON DELETE CASCADE |
| `kyc_type` | `text` | CHECK in (`company`, `individual`) |
| `status` | `text` | CHECK in (`submitted`, `approved`, `rejected`). Default `submitted` |
| `review_notes` | `text` | Reviewer notes (shown to the vendor on rejection). Nullable |
| `reviewed_by` | `uuid` | FK → `profiles` ON DELETE SET NULL. The Command reviewer |
| `reviewed_at` | `timestamptz` | Nullable |
| `submitted_at` | `timestamptz` | Default `now()` |

**RLS:** vendor admins SELECT their own header and may UPDATE it to resubmit (rejected → submitted); Command admins/root SELECT all and UPDATE the review fields. Approve/reject writes here. `authenticated` has no INSERT — the first header is written by the service-role route above. Since `20260930000001` an **approved** header is required for any move of `vendors` into `active`.

---

### `vendor_kyc_documents`
One row per uploaded KYC file (file bytes live in the `vendor-kyc` Storage bucket; rows are metadata). Free-form label per document (D-1 = B). Mirrors `booking_documents`.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `vendor_id` | `uuid` | FK → `vendor_kyc(vendor_id)` ON DELETE CASCADE |
| `label` | `text` | Vendor-provided free text, e.g. "Business Permit". The identity photos are stored as `"Valid ID"` / `"Selfie with ID"` |
| `storage_path` | `text` | Object path in `vendor-kyc`: `{vendor_id}/{uuid}-{filename}` |
| `uploaded_at` | `timestamptz` | Default `now()` |

Write-once (replace = delete + insert). **RLS:** vendor admins SELECT their own docs and may INSERT/DELETE **only while the header is `rejected`** (the resubmit window); Command admins/root SELECT all. No UPDATE. Deleting a doc during resubmit also removes its Storage object (app-level cleanup in `resubmitKyc`) — a `db reset` alone would orphan the blobs.

### `legal_acceptances`

Append-only proof that a user agreed to Ezzy's policies. Written **only** by the two
service-role registration routes (`booker/app/api/register`,
`vendor/app/api/auth/register`); nothing else writes here and nothing ever updates or
deletes.

**One row per document agreed to** — 3 for a booker signup (`terms`, `privacy`,
`acceptable`), 4 for a vendor registration (plus `refunds`) — rather than one row per
signup, so a policy set that changes shape over time stays legible.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | FK → `auth.users(id)` **ON DELETE SET NULL** — not CASCADE; see below |
| `email` | `text` | Snapshot at acceptance. Once `user_id` is nulled this is the only route back to the record |
| `source` | `text` | CHECK `booker_signup` \| `vendor_registration` \| `kiosk_booking` (`20260829000001`) \| `affiliate_signup` (`20261130000001`) |
| `document_key` | `text` | CHECK `terms` \| `privacy` \| `acceptable` \| `refunds` \| `cookies` \| `rewards` (the Deals & Rewards Policy, affiliate sign-up, `20261130000001`) |
| `document_ver` | `text` | `LEGAL_VERSION` **as reported by the client** — what the user was actually shown, which a client on a cached bundle may lag |
| `document_url` | `text` | Resolved server-side from the app's own link table, never from the request |
| `accepted_at` | `timestamptz` | Default `now()` |
| `ip_address` | `inet` | Nullable; parsed with `node:net`'s `isIP` so a malformed header cannot fail a registration |
| `user_agent` | `text` | Nullable, capped at 512 chars |

**Why `ON DELETE SET NULL`:** deleting an account must not destroy the evidence that
its owner accepted the terms — that is precisely when the record matters. This is a
retained personal-data record after deletion and is justified under the PH Data
Privacy Act as necessary to establish or defend a legal claim.

**RLS:** a user SELECTs their own rows; Command admin/root SELECT all (via
`is_privileged_user`). **No INSERT/UPDATE/DELETE policy exists for `authenticated`
at all** — append-only is enforced by the absence of both policy and privilege, not
by convention.

**Grants:** `authenticated` SELECT; `service_role` SELECT + INSERT (and deliberately
*not* UPDATE/DELETE); `anon` nothing.

**Ordering constraint in the writers:** both routes insert these rows **last**, after
every step that could still roll back. Because `user_id` is nulled rather than
cascaded, a row written earlier would survive a failed registration's rollback as a
null-user row claiming someone consented — so the ordering makes orphans impossible
instead of leaving a cleanup path to chase them.

Nothing reads this table yet; the proof-lookup screen in Command is deferred.

---

### `account_deletion_requests`

A vendor's request to close their account, and the record of what Ezzy did about it.
Written **only** by service-role routes (the vendor portal creates and cancels; Command
executes and rejects); nothing else writes here and rows are resolved, never deleted.

Plan of record: `.plans/2026-08-21-vendor-account-deletion.md`.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` | PK |
| `requested_by` | `uuid` | FK → `profiles` **ON DELETE SET NULL** — not CASCADE; see below |
| `requester_email` | `text` | Snapshot at request time. Once `requested_by` is nulled this is the only route back to the person |
| `requester_name` | `text NOT NULL DEFAULT ''` | Snapshot |
| `vendor_id` | `uuid` | FK → `vendors` **ON DELETE SET NULL**. Nullable because the zero-history case really is hard-deleted |
| `vendor_name` | `text NOT NULL DEFAULT ''` | Snapshot, for the same reason |
| `scope` | `text` | CHECK `vendor_and_user` \| `vendor_only` \| `user_only`. What the vendor asked to close |
| `reason` | `text NOT NULL DEFAULT ''` | Optional free text from the vendor |
| `status` | `text` | CHECK `pending` \| `cancelled` \| `completed` \| `rejected` \| `failed`. Default `pending` |
| `blockers` | `jsonb NOT NULL DEFAULT '{}'` | Eligibility as computed **at request time**. Advisory only — the execution route re-computes before acting |
| `scheduled_for` | `timestamptz` | `created_at` + the 7-day grace window. Advisory; Command executes manually and no cron reads it |
| `reviewed_by` | `uuid` | FK → `profiles` ON DELETE SET NULL. The Command admin who executed or rejected |
| `review_notes` | `text NOT NULL DEFAULT ''` | Command's note, surfaced to the vendor on a rejection |
| `completed_at` | `timestamptz` | Nullable until executed |
| `created_at` / `updated_at` | `timestamptz` | `updated_at` maintained by `set_updated_at()` |

**Indexes:** `account_deletion_requests_one_open_idx` — a **partial** unique index on
`(vendor_id) where status = 'pending'`, so a vendor has at most one live request but may
request again after cancelling. Mirrors `booking_disputes_one_active_idx`. Plus a partial
`account_deletion_requests_pending_idx on (created_at) where status = 'pending'` powering
Command's queue oldest-first, and plain indexes on `vendor_id` and `requested_by`.

**Why `ON DELETE SET NULL` on both actor columns:** this row must survive the deletion it
records. A closure whose evidence disappears along with the account is no evidence at all.
Identical reasoning, and identical shape, to `legal_acceptances.user_id`.

⚠️ **`requested_by` is also load-bearing for the vendor portal's own UI.** After a
`vendor_only` closure the user keeps their login but loses the `vendor` portal grant and
their `vendor_members` row — so the vendor-scoped policy below can no longer see this row.
The `requested_by` policy is what keeps it readable, and that is what lets the portal say
*"closed at your request"* instead of the generic *"no vendor access — contact support"*.

⚠️ **`reviewed_by` is the only record of who executed a closure.** The obvious audit trail
is unavailable: `log_vendor_status_change()` writes `changed_by` from `auth.uid()`, and the
execution route runs as **service role**, whose `auth.uid()` is NULL — so the
`vendor_status_log` row attributes the suspension to nobody, and a NULL there already means
"the profile was later deleted" too, making it ambiguous as a signal. Any Command admin may
execute a closure, so this column carries the whole accountability story.

**Why a request table rather than an immediate delete:** `bookings.vendor_id` and
`booking_transactions.vendor_id` are both `ON DELETE RESTRICT`, so a single booking of any
status — `cancelled` included — makes `delete from vendors` raise permanently. Closure is
therefore *scrub the business record, destroy the personal data*, retaining the financial
rows under BIR record-keeping and the DPA's legal-claims ground. A true row delete is
possible only for a vendor that never traded.

**RLS — SELECT only:** the requester reads their own rows (`requested_by = auth.uid()`,
deliberately not vendor-scoped, per the note above); vendor admins read their vendor's,
gated `is_active() and has_vendor_role(...)` — without `is_active()` a **suspended**
vendor-admin would keep reading them; Command admins/root read all. **No
INSERT/UPDATE/DELETE policy exists for `authenticated` at all** — creation snapshots an
email and computes eligibility server-side, and execution is destructive, so both are
service-role route work.

**Grants:** `authenticated` SELECT; `service_role` full DML — granted **explicitly**,
because `20260620000001`'s `on all tables` grant binds only tables that existed when it ran
and no default-privilege rule covers new ones (the gap behind `20260816000002` and
`20260819000002`). `anon` nothing.

---

---

### `affiliates`

One row per affiliate user (2026-09-18). **Membership of this table is the whole
definition of "affiliate"** — there is no affiliate role, and a user's role and portals
are untouched by having a row here. See `auth-and-roles.md` → *Affiliates*.

| Column | Type | Notes |
|--------|------|-------|
| `user_id` | `uuid` | PK, FK → `profiles` ON DELETE CASCADE. One code per user, at most |
| `referral_code` | `text NOT NULL UNIQUE` | `CHECK (~ '^[A-Z0-9]{4,32}$')`. Typed by a Command admin, always stored upper-cased — which is what makes the unique index effectively case-insensitive |
| `created_by` | `uuid` | FK → `profiles` ON DELETE SET NULL. The admin who created it. No index — accepted, the table is tiny |
| `commission_rate_percent` | `numeric(5,2)` | Nullable, `0–100` (`20261118000001`). Per-affiliate override; NULL = `platform_fee_settings.affiliate_default_rate_percent` |
| `is_staff` | `boolean` | NOT NULL, default `false`. Staff affiliates are paid through payroll and cannot request withdrawals (Q48) |
| `created_at` / `updated_at` | `timestamptz` | `set_updated_at()` trigger |

**RLS:** Command admin/root SELECT; since `20261118000001` an affiliate also reads **their own
row** (active profile + `affiliate` portal). **Grants:** `authenticated` SELECT only; `service_role`
full DML; `anon` nothing. Writes go through Command's `/api/users` and `/api/affiliates`, and
the terms columns through `set_affiliate_terms()`.

**Every write to `referral_code` passes one guard** (`affiliates_referral_code_guard` /
`affiliates_referral_code_record`, `20261118000002`), whatever the path: a code reserved to
someone else in `affiliate_referral_codes` raises `23505`; each change writes a history row and,
except for imports, a "code changed" notification. Old codes stay reserved to their holder and
keep crediting them (affiliate Q16a).

> ⚠️ **Two FKs to `profiles`** (`user_id`, `created_by`) make any bare embed between the
> two tables **ambiguous** — PostgREST refuses the entire request with `PGRST201`, not
> just the embed. Always name the FK: `affiliates!affiliates_user_id_fkey(...)` from
> `profiles`, `profiles!affiliates_user_id_fkey(...)` from `affiliates`. This broke
> Command's whole users list once during development.

### `vendor_referrals`

Which affiliate referred a self-registered vendor (2026-09-18). One row per referred
vendor; a vendor with no referral simply has no row.

| Column | Type | Notes |
|--------|------|-------|
| `vendor_id` | `uuid` | PK, FK → `vendors` ON DELETE CASCADE. At most one referrer per vendor |
| `affiliate_user_id` | `uuid` (nullable) | FK → `affiliates(user_id)` **ON DELETE SET NULL**, indexed. NULL means the affiliate's account was deleted — the referral still happened |
| `referral_code` | `text NOT NULL` | The code as used at signup, **snapshotted**. The only surviving attribution once `affiliate_user_id` is nulled, and what keeps history true if an affiliate's code is later changed |
| `created_at` | `timestamptz` | Time of attribution. For "when did they sign up", use `vendors.created_at` |

**RLS:** Command admin/root SELECT. **Grants:** as `affiliates`. Written by the vendor app's
`POST /api/auth/register`, inside the same rollback-safe request that creates the vendor, and
only when `resolve_referral_code()` returns an **active** affiliate. Since `20261118000002` that
includes an affiliate's **old** codes: the snapshot keeps the code as used. Since
`20261118000005` Command also writes here through `change_vendor_referrer()` and
`credit_vendor_referral()`, each logged in `vendor_referral_changes`.

**Why it is not a column on `vendors`.** The `vendors` UPDATE policy lets a vendor-admin
update their whole row, so a referral column there would be editable — and erasable — by
the referred vendor. This table has no `authenticated` write grant at all.

**Why `SET NULL`, not `RESTRICT`.** Account closure deletes the auth user as its final,
un-undoable step; that cascades through `profiles` → `affiliates`, and a RESTRICT here
raised at that point, leaving the closure half done after the person had already been
told it was complete. Command's `DELETE /api/users` and `DELETE /api/affiliates` refuse
when referrals exist — those checks, not the FK, now stop careless deletion.

**Primary vendor user.** A vendor can have several `vendor-admin`s and there is no owner
column. The user who registered the vendor is always its first `vendor-admin` membership,
so reporting defines the primary vendor user as **the vendor-admin with the earliest
`vendor_members.granted_at`** (ties broken by `user_id`).

**Reporting.** Command exports a per-affiliate summary as CSV (Users → *Export all
affiliates*). The per-vendor detail is a query, run as `postgres` in the SQL editor:

```sql
select
  coalesce(ap.full_name, '(closed account)')                       as affiliate_name,
  ap.email                                                         as affiliate_email,
  vr.referral_code                                                 as referral_code,
  v.name                                                           as vendor_name,
  owner.full_name                                                  as vendor_user_name,
  nullif(trim(owner.email), '')                                    as vendor_user_email,
  to_char(v.created_at at time zone 'Asia/Manila', 'YYYY-MM-DD HH24:MI') as signed_up_at
from public.vendor_referrals vr
join      public.vendors  v  on v.id  = vr.vendor_id
left join public.profiles ap on ap.id = vr.affiliate_user_id
left join lateral (
  select p.full_name, p.email
  from   public.vendor_members vm
  join   public.roles    r on r.id = vm.role_id and r.name = 'vendor-admin'
  join   public.profiles p on p.id = vm.user_id
  where  vm.vendor_id = v.id
  order  by vm.granted_at asc, vm.user_id asc
  limit  1
) owner on true
order by affiliate_name, v.created_at;
```

A closed vendor still appears (closure scrubs the vendor row but keeps its name) with
blank vendor-user columns, because closure deletes its memberships.

---

### Affiliate ledger, codes and payouts (`20261118000002`–`20261118000005`, `20261123000001`, `20261127000001`, `20261206000001`)

Plan of record: `.plans/2026-11-14-affiliate-data-layer.md` — its function table lists every
callable function with its caller, and its findings explain the non-obvious choices. Summary:

| Table | What it holds | Writes | Reads |
|---|---|---|---|
| `affiliate_referral_codes` | Every code ever held, PK on the code; `user_id` → `profiles` SET NULL (a NULL owner still blocks reuse) | the `affiliates` guard trigger and the backfill only; append-only | the affiliate (own), Command |
| `affiliate_referral_code_changes` | Each change: from, to, source (`backfill` / `command` / `affiliate` / `import` / `signup` — the hidden starter code of a self sign-up, `20261130000001`), actor | the guard trigger only; append-only | the affiliate (own), Command |
| `affiliate_payout_methods` | One destination per affiliate: `details_enc` (app-encrypted with `AFFILIATE_PAYOUT_ENCRYPTION_KEY` since 2026-12-08, not the vendor key; format `v2.` since `20261123000001`), masked `display` | `set_affiliate_payout_method()` (Command) and, for the affiliate's own row, `set_my_affiliate_payout_method()` / `remove_my_affiliate_payout_method()` (the affiliate app's server route, `20261206000001`) | the affiliate (own; the affiliate app selects `display` only, never `details_enc`), Command |
| `affiliate_payout_method_log` / `affiliate_payout_view_log` | Masked change history incl. how identity was confirmed / who decrypted | the functions above / Command's decrypt route (service role insert) | Command |
| `affiliate_commissions` | Lines: `earned` (one per paid booking, UNIQUE on the transaction), `adjustment` (UNIQUE per correction), `manual`. Money and rate snapshotted; status `earned` → `held` / `in_withdrawal` → `withdrawn` / `cancelled` / `written_off`. "Available" = `earned` and `available_at` (7 days after completion) passed | definer functions and triggers only; a pin trigger refuses changing any money column | the affiliate (own), Command |
| `affiliate_commission_status_log` | Every status change, linked to the `booking_status_log` row that caused it | definer functions only; append-only | Command |
| `affiliate_withdrawals` | Requests: `requested` → `processing` → `completed`, or `cancelled` / `rejected` (`transfer_failed` when rejected after processing); one open per affiliate | definer functions only | the affiliate (own), Command |
| `vendor_referral_changes` | Command's referrer changes and late credits, with reason | the two M5 functions only; append-only | Command |

**What drives the ledger.** `bookings_sync_affiliate_commission` (AFTER UPDATE OF `status` on
`bookings`; sorts after `bookings_log_status_change` so it can link to that row) writes an earned
line on a booking's **first** completion when the tax rate is set, go-live has passed, the vendor
has an active referrer, and that referrer is not a member of the vendor. It **does not** read
`booking_transactions.payout_status`, which never leaves `released` on a later refund. Disputes
hold lines, refunds cancel them, and a refund after withdrawal writes the line off. Fee
corrections add a ± line through a trigger on `booking_transaction_corrections`, which also
refuses a correction made by the transaction's own referrer.

**What the affiliate app reads through functions** (all `SECURITY DEFINER`, affiliate callers only):
`affiliate_balance()` (the only definition of the balance buckets and of `withdraw_blocker`, which
decides the Withdraw button), `affiliate_my_vendors()` (the only way an affiliate learns vendor names,
since `vendors` needs the booker portal), `affiliate_my_upcoming()` (estimates; empty while the tax
rate is unset) and `affiliate_my_terms()` (rate, tax rate, go-live and the worked example,
`20261127000001`). Table reads are own rows only, but the "command admin or root can read …" policies
mean a Command admin who is also an affiliate can read every affiliate's rows, so the app filters every
query to the signed-in user as well (plan 3 F27).

**Grants.** None of these tables has a write grant for any API role; the append-only ones also
`revoke all … from service_role` before granting SELECT (the `20260911000003` lesson). No
affiliate-readable table carries a booking id or anything about the booker.

### `api_keys`

Keys that let outside servers read the `api/` app (`20261220000001`). One row per key; **only the hash is stored**.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | PK; logged by the API to identify the caller |
| `label` | text | Who the key is for, 1–100 characters |
| `key_hash` | text | SHA-256 of the key, 64 hex characters, unique |
| `key_prefix` | text | First 8 characters, shown in Command to tell keys apart |
| `scope` | text | `read` only (D19); not read by any route (plan F2) |
| `key_type` | text | `public` (default), `admin` or `vendor` (`20261229000001`). Admin is root-only to make and revoke; vendor keys are bound to one vendor |
| `vendor_id` | uuid | Set for vendor keys only (`api_keys_vendor_binding`); FK to `vendors`, `on delete restrict` |
| `created_at` / `created_by` | timestamptz / uuid → `profiles` | `created_by` SET NULL on delete |
| `revoked_at` / `revoked_by` | timestamptz / uuid → `profiles` | Set once when revoked; `revoked_by` SET NULL on delete |

**Access:** select policy for active Command **admin or root** (D23, 2026-12-28, superseding the root-only D18 policy; migration `20261228000001`, live on local, staging and production since 2026-12-28, see `.plans/2026-12-28-command-api-keys-for-admins.md` B1); `authenticated` has `SELECT` only.
`service_role` (Command's route) has `SELECT, INSERT, UPDATE (revoked_at, revoked_by)` after a
`revoke all`; **no one can delete**. Trigger `api_keys_guard_update` refuses to un-revoke or
re-attribute a revoked key, but lets `on delete set null` through. The API reads it only through
`api_active_keys()` (once a minute per instance); `api_key_lookup(hash)` remains but is unused. See `auth-and-roles.md` → "API keys for outside servers".

---

## Storage buckets

| Bucket | Public | Limits | Path convention | Access |
|--------|--------|--------|-----------------|--------|
| `vendor-kyc` | No (private) | 10 MB; `image/jpeg`, `image/png`, `application/pdf` | `{vendor_id}/{uuid}-{filename}` | `storage.objects` RLS keyed on `(storage.foldername(name))[1]::uuid` = vendor id: vendor admins read own + write while `rejected`; Command admins read all. Viewed via time-limited signed URLs only |

> ✅ **Booking-document uploads went live 2026-10-03** — the private `booking-documents` bucket (`20261002000001`), written by the booker after the booking row exists. `vendor-kyc` was the first live bucket.
>
> ⚠️ **There is no bucket for division icons either**, and the booker's Home screen draws 13 of
> them. They are repo files under `booker/public/division-icons/`. See `divisions` → "Division
> icons" above before planning the Command feature that would change that. **`db reset` never deletes Storage blobs** — use `backbone/scripts/wipe-kyc-storage.mjs` to reclaim space (see `vendor-kyc.md`).

---

## Delete Behaviour Summary

| Relationship | On Delete |
|-------------|-----------|
| `auth.users` → `profiles` | CASCADE |
| `profiles` → `user_portals`, `user_roles`, `vendor_members` | CASCADE |
| `profiles` → `notifications` | CASCADE |
| `notifications` → `notification_emails` | CASCADE |
| `vendors` → `offerings`, `staff`, `schedules` | CASCADE |
| `vendors` → `vendor_status_log` | CASCADE |
| `vendors` → `bookings` | RESTRICT |
| `offerings` → `schedules` | RESTRICT |
| `offerings` → `staff_specialties` | CASCADE |
| `staff` → `staff_specialties` | CASCADE |
| `schedules` → `bookings` | RESTRICT |
| `vendors` → `schedule_blocks` | CASCADE |
| `schedules` → `schedule_blocks` | CASCADE |
| `profiles` → `schedule_blocks.created_by` | SET NULL |
| `bookings` → `booking_documents` | CASCADE |
| `bookings` → `booking_status_log` | CASCADE |
| `bookings` → `booking_transactions` | CASCADE |
| `bookings` → `booking_disputes` | CASCADE |
| `fulfilment_patterns` → `offerings`, `bookings` | NO ACTION (Postgres default) — a pattern in use cannot be deleted |
| `booking_disputes.raised_by` / `.resolved_by` → `profiles` | SET NULL |
| `vendors` → `booking_transactions` | RESTRICT |
| `vendors` → `vendor_kyc` | CASCADE |
| `vendor_kyc` → `vendor_kyc_documents` | CASCADE |
| `vendors` → `vendor_payout_methods`, `vendor_payout_method_log` | CASCADE — the only path that hard-deletes a vendor is the registration rollback, which runs before any payout row can exist |
| `profiles` → `account_deletion_requests.requested_by` / `.reviewed_by` | SET NULL — the record must outlive the account it describes |
| `profiles` → `api_keys.created_by` / `.revoked_by` | SET NULL — a key outlives the person who made or revoked it |
| `vendors` → `account_deletion_requests.vendor_id` | SET NULL — same reason; `vendor_name` is snapshotted beside it |
| `vendor_payout_methods.created_by` / `.updated_by` → `profiles` | SET NULL |
| `vendor_payout_method_log.changed_by` → `profiles` | SET NULL |
| Staff → schedules | SET NULL |
| Profile → offerings, schedules, staff | SET NULL (created_by) |
| `bookings.cancelled_by` → `profiles` | SET NULL |
| `booking_status_log.changed_by` → `profiles` | SET NULL |
| `vendor_status_log.changed_by` → `profiles` | SET NULL |
| `platform_fee_settings.updated_by` → `profiles` | SET NULL |

RESTRICT is used on relationships where deletion would leave orphaned financial or booking records. SET NULL preserves the record when its creator is removed.

---

## RLS Philosophy

See `auth-and-roles.md` for the full access control model. Schema-level summary:

- RLS is enabled on every table without exception.
- All RLS policies call one or more of the helper functions (`is_active()`, `is_portal_member()`, `has_role()`, `has_vendor_role()`, `is_vendor_member(uuid)`) defined in `20260504000002_schema.sql`. These helpers are `SECURITY DEFINER` to avoid recursion.
- **`has_vendor_role()` and `is_vendor_member()` do not check whether the caller is active.** They test membership and role only, so a **suspended** user still passes them. Every vendor-scoped policy must therefore be written as `is_active() and has_vendor_role(...)` — see `bookings`, `booking_status_log`, `booking_transactions`. Omitting `is_active()` silently leaves suspended vendor staff with read access. (Command-admin policies are gated by `is_portal_member('command') and has_role(...)` instead and do not add `is_active()`, matching the existing policies on those same tables.)
- **`get_booker_contacts(p_vendor_id uuid)` RPC** (`20260620000002_booker_contacts_rpc.sql`): a `SECURITY DEFINER` function returning `booker_id / full_name / email / phone` for bookers who have booked a given vendor. `profiles` RLS only permits self + Command-admin reads, so a vendor-admin's profile join returns null; this RPC lets vendor-admins surface booker contact details for their own bookings. Scoped two ways — the caller must be a `vendor-admin` of `p_vendor_id` (`has_vendor_role`), and only bookers who actually booked that vendor are returned. It exposes only the three contact columns, never `notes`/`status_id`. `EXECUTE` granted to `authenticated` and `service_role` (not `anon`).
- **The fulfilment write paths are `SECURITY DEFINER` RPCs, not RLS.** RLS gates *rows*, not *values*, so "only the booker may acknowledge" is not expressible as a policy. Four definer functions carry those writes, each re-checking the caller itself:

  | RPC | Caller | Effect |
  |---|---|---|
  | `acknowledge_booking(uuid, boolean)` | the booker | The booker's **only** write path to `bookings.status` (`fulfilled → completed`, `in_progress → returned`, and the `returned → in_progress` undo) |
  | `raise_booking_dispute(uuid, text)` | booker or vendor-admin | Flags a booking and freezes the payout, in one transaction |
  | `resolve_booking_dispute(uuid, text, text)` | Command admin/root | Closes the flag and moves the booking to the outcome |
  | `release_booking_payouts(uuid[])` | Command admin/root | Bulk `releasable → released`. Takes **`booking_transactions` ids**, not booking ids. **Superseded** by `release_payouts_with_statements()` (`20260913000001`); retired for `authenticated` by the pending contract migration once Command is live in production |
  | `release_payouts_with_statements(uuid[], text[], uuid)` | Command admin/root | Mark Paid. Locks the rows (id order), replays a repeated request id, requires **every** id releasable and **no** blocking problem (no destination / disabled / newer schema / no vendor-admin email), requires the rebuilt statement fingerprints to equal the reviewed ones, then releases, stores one `payout_statements` row per vendor and inserts a `payout_statement` notification per vendor-admin (if the type is enabled) — one transaction, so a refused run emails nobody. ≤ 500 ids |
  | `admin_override_booking_status(...)` | Command admin/root | Third-party override; **reason required**, lands in `booking_status_log.notes` |

  Read-only companion, not a writer: **`command_payout_bucket_totals()`** (`20260910000001`) returns count + payout sum per payout bucket for Command's Payouts page. Same caller check as `release_booking_payouts` (Command portal, admin/root) and it **raises** rather than returning an empty set when that check fails — a silent ₱ 0 on a money screen is worse than an error. Its counts are exact regardless of PostgREST's `max_rows` ceiling, which is what lets the page show truncated *lists* without ever showing understated *totals*. Since `20260911000001` it also returns `withholding_total` and `net_total`, so the Ready-to-pay card can show what will actually be transferred.

  **Payout statements (`20260913000001`)** add a read-only companion, **`preview_payout_statements(uuid[])`** (STABLE, same caller check, ≤ 500 ids): what Mark Paid would record and email, from the same internal builder `payout_statement_groups()` the release uses. The builder is not executable by any API role; it groups by `vendor_id`, orders rows, sums exactly, and formats money (`₱ 1,234.50`) and dates (`01 Sep 2026`) **once**, so Command and the email Edge Function render identical strings without sharing code. Preview returns per-vendor `recipient_count` (never addresses) and the email switch states as warnings.

  **Corrections (`20260911000002`)** add two more: `preview_booking_transaction_correction()` (STABLE, read-only — returns the figures a correction *would* save, so Command reviews the database's arithmetic rather than its own) and `correct_booking_transaction()`, the **only** way a `booking_transactions` money figure changes after payment. Same Command-only caller check; requires a ≥10-character reason; locks the row; recomputes every amount from the rates via `platform_fee_amount()` / `withholding_amount()`; and writes the before/after values to `booking_transaction_corrections` in the same transaction.

  `auto_acknowledge_bookings()` is the fifth writer — an hourly `pg_cron` job running as the system actor (`auth.uid()` NULL). It promotes `fulfilled`/`returned` after 3 days, **never** `in_progress`, and (since `20260801000009`) never promotes a `fulfilled` booking before its `booked_date` in Asia/Manila.

- Policies follow the principle of least privilege: read access is only granted to the specific roles that need it, not to `authenticated` broadly (with narrow exceptions for lookup tables and the booker-readable vendors policy).
- **Table-level GRANTs are required in addition to RLS.** PostgREST enforces table privileges *before* RLS runs, and the `public` default privileges grant the API roles no DML. Every new table must add explicit `GRANT`s (in its own migration) following `20260620000001_api_role_grants.sql`: `anon` gets none, `authenticated` gets only the operations its RLS policies permit (never `TRUNCATE`), `service_role` gets full DML. Skipping this makes the table return `permission denied` for logged-in users even with correct RLS.

---

## Future Schema Additions

The following tables are anticipated but not yet created. They should follow the same migration and RLS conventions.

| Table | Purpose | Notes |
|-------|---------|-------|
| `wallet_accounts` | Booker wallet balance | One row per booker profile |
| `wallet_transactions` | Credits, debits, booking payments | Immutable ledger rows. **Not the same thing as `booking_transactions`** (which already exists): that one records the platform-fee/payout split of a confirmed booking payment. `wallet_transactions` would be a booker-side balance ledger. Do not conflate them |
| `reviews` | Booker reviews of vendors post-booking | One review per completed booking |
| `vendor_photos` | Gallery images for vendor profiles | Supabase Storage paths |

> When adding these, consider whether they need to be visible across portals and design RLS accordingly before writing the migration — and include the table-level `GRANT`s (see the RLS Philosophy note above), or logged-in reads will fail with `permission denied`.
