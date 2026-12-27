# Public read API at ezzyapi.ezzy.ph

**Date:** 2026-12-11
**App / scope:** new `api/` app, `command/` (an "API Keys" settings tab), `backbone/` (one table and five functions, one of them a trigger), a guide for PHP and WordPress callers (in `api/`). ⚠️ **Cross-app** (approval gate). No `booker/`, `vendor/`, `affiliate/` or mobile change.
**Status:** COMPLETE (closed 2026-12-27 by the user; P3b and P5 parked as follow-ups) — approved by the user 2026-12-20; design agreed 2026-12-11 (Q1–Q16), reviewed for gaps (G1–G13), access keys added 2026-12-11, Command key management added 2026-12-17 (B5, D18–D22), that revision reviewed and fixed 2026-12-20 (G25–G36), a manual local stage added before staging 2026-12-21 (stage 6, L6) — release: staging ✅ (2026-12-23, S5 parked) · production ✅ (2026-12-27, P3b and P5 parked)
**TAOCP:** B4 only, standard library (a `Map`). Otherwise SQL aggregation, HTTP routing and caching.

> One-line framing: a small, read-only, cached API that only the parties the user gives a key to can read vendor and offering data from, starting with the WordPress site, which connects itself by following our guide, with the fewest moving parts that work.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend (plan-local):** B# = Blocker, I# = Important, D# = Decision, F# = Finding, G# = gap found in review, M# = local manual check (scripted), L# = manual local check run with `/sim-manual-test` (stage 6), S# / P# = staging / production release step. 👤 = user, 🤖 = agent.

> **Out of scope:** building a WordPress plugin or the site's integration (D23), moving Booker to the API, browser access (CORS), database-triggered cache clearing, user logins or expiring tokens, key expiry, "last used" tracking, write access (every key is read-only), per-party rate limits, Redis, any write endpoint, vendor contact details, non-active vendors, vendor slugs or logos, mobile apps.

---

## ▶ RESUME HERE (updated 2026-12-27, plan closed)
- **Done:** stages 1–8. The API is live on staging (`staging-ezzyapi.ezzy.ph`) and production (`ezzyapi.ezzy.ph`, D24), keys managed by root in Command (`v1.1.0`, `3748b43`), firewall 100 per 60 s per IP (I1). Production checks P1–P4 passed 2026-12-27; the user skipped two of them by decision (P1's Command comparison, P4's log search).
- **Live where:** local ✅ · staging ✅ · production ✅. Production holds one revoked key, "Production check (temporary)"; staging holds "Guide check (staging)" (active) and "Test key" (revoked).
- **Follow-ups (not part of this plan any more):** P3b + P5, the website's key and handover, when its developer is ready (the user) · G11 vendor terms, before an outside company gets a key or the site lists vendors publicly (the user) · drop `api_key_lookup`, a new plan with its own staging and production pass · S5 cache-tag clearing, never read · D13 cache clearing on change, D3 Booker on the API, D19 write keys (each its own plan) · F27 watch DDoS challenges once the site calls the API · F23, F16, F18, F9 (the user's) · the ✅ findings F19–F22, F24–F26, F28, F29 await the user's close · finish api `release/version-0.1.3` and Command `release/version-1.1.0`.

**Approval gates in this plan (all approved by the user 2026-12-20):** a new table `api_keys` with its row security, grants and trigger, plus five new functions, one of them the trigger's (B1, schema) · access keys, the database secret and Command creating keys (B4, B5, security) · a new app and its dependencies (B2) · work across more than one app.

---

## BLOCKERS

### B1 — Key table and read functions, closed to everyone but the API  ✅ DONE (2026-12-20)  (approval gate: schema and security)
**Files:** new `backbone/supabase/migrations/20261220000001_public_api.sql` (newest on 2026-12-20: `20261216000001`; if a newer one exists when this is written, use a later number and update S1, P1 and P2) and `backbone/supabase/tests/public_api_test.sql`.
**Gap:** nothing public returns totals or lists vendors. `anon` can only execute `get_public_offering` and `get_public_vendor_offerings` (`architecture/auth-and-roles.md:823`), which are reused unchanged.
**Pattern followed:** `20261129000001_public_vendor_offerings_rpc.sql`.
**✅ Verified 2026-12-20 on local**, after the user applied the migration (`20261216000001` was the only one before it) and created the secret: all 9 test cases pass, and the rollback left no rows, with the user's secret still in place. Over local PostgREST with the public key: stats and the vendor list return `null` with no secret and with a wrong one, and answer with the right one (14 bookable vendors, 46 offerings, 14 divisions; list keys exactly the whitelist); the lookup gives `null` without the secret and `{"found": false}` with it; calling `is_public_api_caller` and reading `api_keys` are refused; the existing `get_public_vendor_offerings` still answers without a secret.
**Before that:** both files written. In a throwaway Postgres container (same image as local, restored from a copy of the local database, since removed), the migration applied cleanly, all 9 test cases passed, and the test caught all 14 deliberate breakages, including the G25 guard bug, a missing caller check, a leaked column and over-wide grants. 
**Exact change (as written in the migration):**
```sql
-- True only when the request carries the API's secret (D6). Fails closed: no Vault secret, or
-- no matching header, means false. PostgREST lower-cases header names.
create function public.is_public_api_caller()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select length(s.decrypted_secret) >= 32
       and sha256(convert_to(s.decrypted_secret, 'UTF8'))
         = sha256(convert_to(nullif(current_setting('request.headers', true), '')::json
                             ->> 'x-public-api-secret', 'UTF8'))
    from   vault.decrypted_secrets s
    where  s.name = 'public_api_secret'
  ), false);
$$;

-- The functions below return NULL to any other caller.
-- Totals for public display. A vendor counts when it is active AND has at least one active offering (D10).
create function public.get_public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with bookable as (
    select v.id, v.division_id, count(*) as offerings
    from   public.offerings o
    join   public.vendors   v on v.id = o.vendor_id
    join   public.statuses  s on s.id = v.status_id and s.name = 'active'
    where  o.is_active
    group  by v.id, v.division_id
  )
  select case when public.is_public_api_caller() then jsonb_build_object(
    'vendors',   (select count(*) from bookable),
    'offerings', (select coalesce(sum(b.offerings), 0) from bookable b),
    'divisions', coalesce((
      select jsonb_agg(
               jsonb_build_object('slug', x.slug, 'name', x.name,
                                  'vendors', x.vendors, 'offerings', x.offerings)
               order by x.sort_order, x.name)
      from (
        select d.slug, d.name, d.sort_order,
               count(b.id) as vendors, coalesce(sum(b.offerings), 0) as offerings
        from   public.divisions d
        left   join bookable b on b.division_id = d.id
        where  d.is_active or b.id is not null
        group  by d.id
      ) x
    ), '[]'::jsonb)
  ) end;
$$;

-- Public directory of ACTIVE vendors (D11). Never returns pending or suspended vendors.
create function public.get_public_vendors(
  p_division text    default null,
  p_bookable boolean default false,
  p_limit    integer default 50,
  p_offset   integer default 0
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with matches as (
    select v.id, v.name, v.tagline, v.city, v.province, s.name as status,
           d.slug as division_slug, d.name as division_name,
           (select count(*) from public.offerings o
            where  o.vendor_id = v.id and o.is_active) as offerings_count
    from       public.vendors   v
    join       public.statuses  s on s.id = v.status_id and s.name = 'active'
    left join  public.divisions d on d.id = v.division_id
    where      p_division is null or d.slug = p_division
  ),
  filtered as (
    select * from matches
    where  not coalesce(p_bookable, false) or offerings_count > 0
  ),
  page as (
    select * from filtered
    order  by name, id
    limit  least(greatest(coalesce(p_limit, 50), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select case when public.is_public_api_caller() then jsonb_build_object(
    'total',   (select count(*) from filtered),
    'vendors', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'id', p.id, 'name', p.name, 'tagline', p.tagline,
                 'city', p.city, 'province', p.province, 'status', p.status,
                 'division', case when p.division_slug is null then null
                                  else jsonb_build_object('slug', p.division_slug, 'name', p.division_name) end,
                 'offerings_count', p.offerings_count)
               order by p.name, p.id)
      from page p
    ), '[]'::jsonb)
  ) end;
$$;

comment on function public.get_public_stats() is
  'Public totals of bookable vendors and active offerings, for api.ezzy.ph (plan 2026-12-11 B1).';
comment on function public.get_public_vendors(text, boolean, integer, integer) is
  'Public directory of active vendors, for api.ezzy.ph (plan 2026-12-11 B1/D11). security definer: anon has no table access; the whitelist in the body is the whole exposure.';

-- Internal: only called from inside this file's other functions, which run as their owner.
revoke all on function public.is_public_api_caller() from public, anon, authenticated, service_role;
revoke all on function public.get_public_stats() from public, anon, authenticated;
grant execute on function public.get_public_stats() to anon, authenticated, service_role;
revoke all on function public.get_public_vendors(text, boolean, integer, integer) from public, anon, authenticated;
grant execute on function public.get_public_vendors(text, boolean, integer, integer) to anon, authenticated, service_role;

-- ── API keys (B4, B5). Only the SHA-256 hash of a key is stored; the key itself never reaches the database.
create table public.api_keys (
  id          uuid        primary key default gen_random_uuid(),
  label       text        not null check (length(btrim(label)) between 1 and 100),
  key_hash    text        not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  key_prefix  text        not null check (key_prefix ~ '^[0-9a-f]{8}$'),
  scope       text        not null default 'read' check (scope in ('read')),  -- write access: a later plan (D19)
  created_by  uuid        references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz,
  revoked_by  uuid        references public.profiles(id) on delete set null,
  check (revoked_by is null or revoked_at is not null)
);
create index api_keys_created_by_idx on public.api_keys (created_by);
create index api_keys_revoked_by_idx on public.api_keys (revoked_by);
comment on table public.api_keys is
  'Keys for api.ezzy.ph (plan 2026-12-11 B4/B5). Hash only. Rows are never deleted; revoking sets revoked_at once.';

-- A revoked key can never be brought back or re-attributed. The column grants below already limit
-- service_role to the two revoke columns, so this guards only those.
-- ⚠️ It must let created_by and revoked_by become NULL: `on delete set null` is an UPDATE and fires
-- this trigger, so a stricter guard blocks deleting any user who made or revoked a key (G25).
create function public.api_keys_guard_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.revoked_at is not null and (
       new.revoked_at is distinct from old.revoked_at
       or (new.revoked_by is not null and new.revoked_by is distinct from old.revoked_by)
     ) then
    raise exception 'API key % is already revoked', old.id;
  end if;
  return new;
end;
$$;
create trigger api_keys_guard_update
  before update on public.api_keys
  for each row execute function public.api_keys_guard_update();

alter table public.api_keys enable row level security;

-- Root only (D18). Command's list reads through this; writes go through Command's route (B5).
create policy "command root reads api keys"
  on public.api_keys for select
  to authenticated
  using (public.is_active() and public.is_portal_member('command') and public.has_role('root'));

-- ⚠️ A GRANT only adds (core rules), so revoke everything first, service_role included.
revoke all on public.api_keys from public, anon, authenticated, service_role;
grant select on public.api_keys to authenticated;
-- No authenticated insert or update: Command's route writes with the service role after its root check.
grant select, insert on public.api_keys to service_role;
grant update (revoked_at, revoked_by) on public.api_keys to service_role;
-- No delete for anyone: a revoked key stays as the record.

-- The API's key check (B4). Three distinct answers, so a wrong secret never looks like a bad key (G26):
--   NULL             the caller did not send the right database secret
--   {"found":false}  no active key has this hash (unknown and revoked alike)
--   {"found":true,…} the party's id, label and scope
create function public.api_key_lookup(p_key_hash text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case when public.is_public_api_caller() then coalesce((
    select jsonb_build_object('found', true, 'id', k.id, 'label', k.label, 'scope', k.scope)
    from   public.api_keys k
    where  k.key_hash = p_key_hash
      and  k.revoked_at is null
  ), jsonb_build_object('found', false)) end;
$$;
revoke all on function public.api_key_lookup(text) from public, anon, authenticated;
grant execute on function public.api_key_lookup(text) to anon, service_role;
```
**Blast radius:**
- *Data:* no existing row changes. One new, empty table.
- *Lock:* a brief lock on `profiles` while the two foreign keys are added; `api_keys` is new and empty.
- *Downstream:* no existing caller. Deleting a user clears their name from the keys they made or revoked; the keys keep working. `offerings_active_vendor_idx` (`20260506000001_offerings.sql:47`) already covers the counts, so no new index.
- *Reversibility:* drop the trigger, the five functions and `api_keys` (losing the key list; every key stops working), after the API stops using them.
- *Exposure:* vendors, taglines and offering counts become listable by every party holding an API key. The new functions can't be used with Booker's public key alone (D6). The two **existing** functions stay open because Booker's share pages call them from the browser, so one vendor's offerings can still be read without an API key by anyone who knows its ID.
- *Secret:* one Vault row per environment, `public_api_secret`, as the email dispatcher does (`20260624000003_notification_email_dispatch.sql:51-56`). Created by hand, never in a migration. A `db reset` wipes it.

**Test:** modelled on `public_vendor_offerings_rpc_test.sql`, rolled back, local only. Cases:
- grants, definer and `search_path`; `anon` still refused on the tables
- exact key whitelist for both functions
- with no header, a wrong header, an empty header or no Vault secret, both functions return `NULL`; with the right header they answer (the test sets the header and a throwaway secret inside its rolled-back transaction)
- no API role can execute `is_public_api_caller`
- `api_keys`: `anon` refused; an `authenticated` non-root (an admin) sees no rows and a root sees all; `authenticated` can't insert, update or delete; `service_role` can insert and revoke but not delete or truncate; a second revoke, un-revoking and changing who revoked it all raise; `service_role` is refused on every other column; **deleting the profile that created an active key, and the one that revoked a key, both succeed and leave the key's state unchanged**; malformed hash, prefix, empty label and scope `write` are refused
- `api_key_lookup`: active key → `found: true` with its id, label and scope; revoked or unknown key → `found: false`; without the database secret → `NULL`
- pending and suspended vendors absent from the list and the totals
- active vendor with no active offerings: in the list, absent with `p_bookable`, absent from the totals
- stats `vendors` equals the list `total` with `p_bookable => true`
- vendor with no division; unknown division gives total 0 and `[]`
- limits of 0, negative, null and 1000 are clamped; pages neither overlap nor skip

### B2 — The `api/` app  ✅ DONE (2026-12-21, local)  (approval gate: new app and dependencies)
**✅ Verified 2026-12-21, local:** `tsc --noEmit` and eslint clean; `next build` lists all four routes as dynamic (`ƒ`) plus the proxy, with no root layout needed (settles "to settle during the build"); 32 unit tests pass; 35/35 live checks against the local database through `next start` (see M1). Next 16.5.3. **Not yet a git repository** (the user creates it).
**As built:** unknown paths get a JSON `404` with `no-store` from the proxy instead of Next's HTML page (F14), using `isEndpoint` in `lib/params.ts`; ids must be lower-case UUIDs and `page` has no leading zeros, so no two addresses share one answer.
**Files:** new `api/` folder with its own git repository (the user creates it). Configuration follows `affiliate/`, trimmed.
**Dependencies:** `next`, `react`, `react-dom`, `@supabase/supabase-js` at the versions `affiliate/package.json` uses; dev: `typescript`, `@types/*`, `eslint`, `eslint-config-next`. Not needed: Tailwind, `@supabase/ssr`, `@vercel/functions`.
**Layout:**
- `app/v1/**/route.ts`: one thin handler per endpoint
- `lib/supabase.ts`: the only file that reads the environment, used by the service and the key check
- `services/publicCatalogue.service.ts`: the four function calls, with hand-written row types
- `lib/respond.ts`: response format and cache headers, in one place
- `lib/params.ts`: input validation
- `proxy.ts` and `lib/keyCache.ts`: the key check (B4)
- Local port **3004** (`affiliate` uses 3003)

**Endpoints (`GET` only):**

| Endpoint | Query | Function | Tags |
|---|---|---|---|
| `/v1/stats` | none | `get_public_stats` | `catalogue`, `stats` |
| `/v1/vendors` | `division`, `bookable`, `limit`, `page` | `get_public_vendors` | `catalogue`, `vendors` |
| `/v1/vendors/{id}/offerings` | none | `get_public_vendor_offerings` | `catalogue`, `vendor:{id}` |
| `/v1/offerings/{id}` | none | `get_public_offering` | `catalogue`, `offering:{id}` |

**Rules an implementation must meet:**
- **Format:** success is `{ "data": … }`; the list adds `"meta": { "total", "limit", "page" }`; vendor offerings add `"meta": { "count" }`. Errors are `{ "error": { "code", "message" } }` and never carry database text.
- **Photos:** return a full `url` built with `getPublicUrl` on the public `offering-photos` bucket, not `storage_path`.
- **Validation before any database call:** IDs are UUIDs, `division` matches `^[a-z0-9-]{1,50}$`, `bookable` is `true` or `false`, `limit` is 25, 50 (default) or 100, `page` is 1–200 (G1). The service turns `page` into the function's offset. Anything else, including an unknown or repeated parameter, is `400`. Query strings are part of Vercel's cache key (F3), so ignoring unknown ones would let anyone bypass the cache.
- **Status codes:** `200`; `400`; `401` (B4); `404` for an unknown or non-active vendor or offering, with the same body; `503` when Supabase fails, takes over 2 seconds, or returns `NULL` for stats or the vendor list, which means the database secret is wrong. Log that case clearly.
- **Cache headers:**
  - `200`: `Vercel-CDN-Cache-Control: max-age=300, stale-while-revalidate=60`. No `stale-if-error`: the key check needs Supabase too, so it could never deliver (G30)
  - `404`: `Vercel-CDN-Cache-Control: max-age=60`
  - `400`, `401` and `503`: `Cache-Control: no-store`
  - `200` and `404` also send `Cache-Control: public, max-age=0, must-revalidate`, so clients re-check
- **Supabase client:** server-side only, sends `x-public-api-secret`, no session storage or refresh, and a 2-second `AbortSignal` on each call, so a request never takes much over 4 seconds (G32).
- **Always run per request:** every route sets `dynamic = "force-dynamic"`, so no answer is frozen in at build time. The build output must list all four as dynamic (G2).
- **Never** read cookies, set cookies, add CORS headers, or cache the Supabase call inside Next.
- **Environment:** a missing one fails the Vercel build. Locally the same three go in `api/.env.local` (D22). **No service-role key in this project.**

  | Variable | Holds |
  |---|---|
  | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | As in the other apps |
  | `API_DB_SECRET` | Same value as that environment's Vault `public_api_secret`. Secret, never `NEXT_PUBLIC_` |

- **Headers:** `nosniff`, HSTS and `X-Robots-Tag: noindex`.

**Tests:** `node --test` units for `params`, `respond` and `keyCache`, plus a source check that no file mentions the service-role key and only `lib/supabase.ts` reads `API_DB_SECRET` (as `affiliate/lib/serviceRoleKeyScope.test.ts`).
**To settle during the build:** whether Next 16 builds cleanly with route handlers and no root layout. If not, add the smallest layout it accepts.

### B3 — Guide for PHP and WordPress callers  ✅ DONE (2026-12-21, local)
**✅ Verified 2026-12-21, local:** `php -l` clean on all three files; `check.php` in Docker (`php:8.3-cli`) against the local API (`next start` on 3004, plus a copy with a wrong database secret on 3005) with a throwaway local key, since deleted: **plain 17/17, WordPress 17/17** (first written as 18/18, a miscount: F17). Since F20 (2026-12-22) both run 18/18: one new check each. Covered: good answers; 5-minute reuse with no request; unreachable API → last good copy, logged, no retry within 60 s; copy over 24 h → reported (plain) / admin notice for admins only (WordPress); no copy → nothing shown; wrong and missing key → `401` reported / admin notice, last good copy kept; wrong database secret → `503` handled; `404` → nothing; `400` → logged; vendor text with HTML escaped; a good answer clears both notices; the key in no output or log (also grepped outside the container). **Still to do:** run it against staging (S7). The link from `api/README.md` comes with I2.
**As built:** the WordPress example has two shortcodes, `[ezzy_stat]` and `[ezzy_vendors]` (the plan said one), so escaping is tested through a real list. `check.php` simulates outages in its stand-in for `wp_remote_get`, because the example's address and key are constants.
Replaces the plugin first planned here (✖ ABORTED 2026-12-20, D23: the user wants a guide instead). We write how to connect; whoever runs the WordPress site, or any other PHP app, builds their own integration from it.

**Files (all in `api/`):**
- `docs/php-guide.md`: the guide, linked from `api/README.md`.
- `docs/examples/ezzy-api-client.php`: plain PHP, no framework, using the `curl` extension. One function that fetches a path and returns the decoded data or `null`, plus a small file cache with a last good copy.
- `docs/examples/wordpress-example.php`: the same in WordPress terms (`wp_remote_get`, transients, one example shortcode), written as a starting point, not a finished plugin.
- `docs/examples/check.php`: runs both examples against a live API address; used by the checks below, not by callers.

**What the guide covers, in this order:**
1. **Before you start:** ask for a key (made in Command, sent through a password manager or one-time link); the addresses (`https://api.ezzy.ph`, and `https://staging-ezzyapi.ezzy.ph` with a staging key for testing). Keys are per environment.
2. **Keep the key on the server:** in an environment variable, or a constant in `wp-config.php`, never in the database, page source, JavaScript, a log or version control. Send it only as the `X-API-Key` header. Turn redirects off so it is never sent to another address.
3. **The endpoints:** the four from B2 with their query rules, a sample response for each, and the response format.
4. **Answers and what to do with them:** `200` use it · `400` a bug in your request, don't retry · `401` key missing or revoked, tell an admin, don't retry · `404` not found or no longer active, show nothing · `503` or a timeout: try again later, keep showing your last good copy.
5. **Caching, required:** keep each answer for 5 minutes (the API's own data is up to 6 minutes old anyway, F6), and keep a separate last good copy. On failure show that copy and wait 60 seconds before trying again, so an outage can't slow every page. With no copy, show nothing, never `0` or an error. Never call the API once per page view.
6. **Timeouts:** 5 seconds, longer than the API's own limit (G32).
7. **Showing the data:** escape every text field (`htmlspecialchars`, or `esc_html` in WordPress), because vendors write their own names and taglines. `limit` only accepts 25, 50 or 100: trim lists on your side.
8. **Knowing when it breaks:** alert an admin on `401` straight away, and when the last good copy is over 24 hours old, because the cache hides outages by design (G3). In WordPress, an admin notice.
9. **Replacing a key** (B4) and the `/v1` change rule (G23).
10. **Before going live:** a checklist matching the checks below.

**Verification:** `check.php` runs in Docker (`php:8.3-cli`, PHP isn't installed here) against the local API with a local key: a good answer, a wrong key (`401`), a wrong address, a wrong database secret on the API (`503`), the last good copy used on failure, a vendor name containing HTML coming out escaped, and the key absent from all output. The WordPress example runs with a few stubbed WordPress functions in the same container; a real WordPress install is not part of this plan.

<details><summary>✖ ABORTED 2026-12-20 — the plugin as first planned (kept for the record)</summary>

**File:** new `public_stats/ezzy-public-stats.php`, separate from `partner_routing/` (D12).
**Shortcodes:**

| Shortcode | Shows |
|---|---|
| `[ezzy_stat name="vendors"]` or `name="offerings"`, optional `division="ezzy-well"` | One number |
| `[ezzy_vendor_offerings_count id="…"]` | One vendor's active offering count |
| `[ezzy_vendors]`, optional `division`, `bookable`, `limit` | Plain list: name, tagline, city, count |

**Rules:**
- Server-side `wp_remote_get`, 5-second timeout, longer than the API's own limit (G32). The API address defaults to `https://api.ezzy.ph` and can be overridden by a constant in `wp-config.php`.
- The API key comes from `EZZY_API_KEY` in `wp-config.php`, not a settings page, so it isn't stored in the site's database. It is sent as `X-API-Key` from PHP only, never printed, logged or put in page source, and with redirects switched off so it can't be passed to another site.
- A `401` counts as a failure, and shows an admin notice straight away ("API key missing or rejected").
- A good answer is saved for 5 minutes, and separately as the last good copy. On failure, show the last good copy and wait 60 seconds before trying again, so an outage can't slow every page. With no copy, show nothing. Never show `0` or an error.
- If the last good copy is over 24 hours old, show a notice in WordPress admin. Otherwise an outage would leave old numbers up with nobody knowing (G3).
- `limit` on `[ezzy_vendors]` is trimmed in PHP, because the API only accepts 25, 50 or 100.
- Escape everything with `esc_html`, because vendors write their own names and taglines.
- The list is unstyled, with class names the site's theme can target.

**Test:** a PHP harness with stubbed WordPress functions, run in Docker (`php:8.3-cli`) because PHP isn't installed here, as the partner-routing plan did: success, timeout, `401`, `503`, bad JSON, missing key, no saved copy, a stale copy, and a vendor name containing HTML.

</details>

### B4 — Access keys, checked before the cache  ✅ DONE (2026-12-21, local)  (approval gate: security)
**✅ Verified 2026-12-21, local:** 9 unit tests (every branch of `checkKey`, including 5,000 made-up keys leaving one entry) and the live checks: missing, malformed, upper-case and unknown keys `401`; a key made in Command works and is logged by its label; revoked in Command, refused after 60 s; wrong database secret `503` with a clear log; key and hash in no log. **Still only provable on staging:** that the check runs on an answer already in Vercel's cache (S4, G17).
**TAOCP:** standard library: a `Map` keyed by the hash. It holds at most the active keys, so no eviction structure is needed.
**Files:** `api/proxy.ts` (all paths, locally too, D22), `api/lib/keyCache.ts` (pure, unit-tested).
**Why here:** middleware runs before the CDN cache (F11). A check inside a route would be skipped whenever the answer is already cached.

**How a request is checked:**
1. `X-API-Key` must be 64 lowercase hex characters, or the answer is `401` with no database call.
2. Hash it with SHA-256 and look the hash up in the instance's memory. On a miss, call `api_key_lookup` (B1). Remember **valid keys only**, for **60 seconds** (D21). The memory can't grow past the number of active keys, and made-up keys can't push real ones out (G31).
3. `found: false`: `401`, the same body as a missing key.
4. `NULL`, a timeout or an error: `503`, never `401`, and nothing is remembered. Log `NULL` clearly as "database secret missing or wrong" (G26).
5. On a match, log the party's id, label (JSON-encoded) and the path, so the user can see who is calling. **Never log the key or its hash.**

**What follows from this:**
- Keys live in the database, made in Command (B5). There are no key variables in Vercel and no redeploy to add or remove a party.
- A revoked key stops working **within about 60 seconds**: each running instance forgets it by then.
- Staging and production use different keys automatically, because each Command writes to its own database.
- Rollbacks and old deployments check the same table, so they can't bring a removed key back. That supersedes the host check and rollback warning from 2026-12-11 (G14, G15).
- The check runs on **every** request, cached or not, so Vercel bills each as a small function run, and the first request with a key waits for one database call. Fine at WordPress's volume; worth watching if a party sends heavy traffic (G21).
- **If Supabase is down**, callers start getting `503` within about 60 seconds, even for answers still in the CDN. A caller that follows the guide keeps showing its last good copy (G30).

**Replacing a key (no downtime):** create a second key for the party in Command, have them switch, check the log shows no more calls with the old key's id, then revoke the old one. Two active keys may share a name; the first 8 characters tell them apart.

**Test:** units for a right key, wrong key, missing key, wrong length, upper case, a revoked key after 60 seconds, many made-up keys not displacing a valid one, `NULL` giving `503`, and a database failure not being remembered. The cached-answer case can only be proven on staging (S4).

### B5 — "API Keys" tab in Command (root only)  ✅ DONE (2026-12-21)  (approval gate: security, cross-app)
**✅ Verified 2026-12-21, local:** `tsc --noEmit` clean, eslint clean on every changed file, `npm test` 361/361 (13 new), and M1.1–M1.4 26/26 in a headless browser against local Command and the local database (details under M1). Uncommitted in `command/`, which is on branch `release/version-0.36.3`.
**As built:** the label rule moved to its own browser-safe `lib/apiKeyLabel.ts`, because the create dialog can't import `lib/apiKeyMaterial.ts` (Node `crypto`). The two dialogs (`CreateApiKeyModal`, `ApiKeyCreatedModal`) are pure render files with their own `.module.css`; all state is in `useApiKeysSettingsPage.ts`. The source test lives in `lib/apiKeyMaterial.test.ts` (no `console` in the route; every answer goes through one `no-store` reply).
**Design:** the reviewed preview `.plans/previews/command-api-keys/` (screens `list`, `empty`, `create`, `created`, `revoke`; approved by the user on 2026-12-17).
**Files (`command/`):**
- `components/settings/ApiKeysSettingsPage/ApiKeysSettingsPage.tsx` (render only), `useApiKeysSettingsPage.ts` (list, create, revoke, the one-time key, the copy state), `ApiKeysSettingsPage.module.css`. Component separation as the skill requires: no `useState` or inline style in the `.tsx`.
- The create and "key shown once" dialogs are two small components in the same folder, each with its own hook if it holds state. **Revoke reuses `components/ui/DeleteConfirmModal`** with its existing `confirmLabel` option.
- `services/apiKeys.service.ts`: `listApiKeys()` through the signed-in client (row security, D18), and `createApiKey(label)` / `revokeApiKey(id)` through the route below. Hand-written `ApiKeyRow` type.
- `app/api/api-keys/route.ts`:
  - `POST { label }`: `verifyCommandCaller()` (`lib/commandAuth.server.ts:55`), refuse with `403` unless `isRoot`; trim the label to 1–100 characters; make the key with `crypto.randomBytes(32).toString("hex")`; store its SHA-256 hash, the first 8 characters and `created_by` with the admin client (`lib/supabase/admin.ts`); return the key **once** with `Cache-Control: no-store`.
  - `PATCH { id }`: same root check; set `revoked_at` and `revoked_by` where `revoked_at is null`; `404` if no such active key.
  - Never logs, stores or echoes the key afterwards. Error answers never include it.
- `lib/apiKeyMaterial.ts`: the pure key, hash and prefix helpers, with tests.
- `components/settings/SettingsPage/SettingsPage.tsx` and `useSettingsPage.ts`: an "API Keys" tab, **shown only to root**. `isRoot` is passed down from `AppShell` as `UsersPage` gets it (`components/layout/AppShell/AppShell.tsx:100`, `:105`). The real boundary is the route and row security; hiding the tab is only tidiness.
- Preview findings to apply: all five tabs at least 44px tall, and the active tab scrolled into view on a phone (preview F1, F2). Copy changes to "Copied" only after the clipboard write succeeds, and is announced to screen readers (F4).

**Behaviour that must hold:**
- The created-key dialog has no close button and doesn't close on a click outside; only "I've copied it" ends it, and the key is dropped from memory then.
- After create or revoke, the list reloads from the database rather than being edited in place.
- A failed create or revoke shows the error and leaves the list unchanged.

**Tests:** `node --test` for `apiKeyMaterial` (64 hex characters, hash matches the API's, prefix is the first 8, two keys differ) and a source check that the route file never passes the key to a log. Live checks: M1 below.

### B6 — Check keys in memory, so made-up keys never reach the database (F19)  ✅ DONE (2026-12-22, local)
**Approved by the user 2026-12-22** (option A of the F19 analysis: an in-memory list of active keys, with the firewall limit I1 kept as the outer guard). Schema change: one new function, no table change.
**Files:** new `backbone/supabase/migrations/20261222000001_api_active_keys.sql`; `backbone/supabase/tests/public_api_test.sql` (case 10, and the new function in cases 1 and 2); `api/lib/keyCache.ts` (`KeyList` replaces `KeyCache`), `api/lib/keyCache.test.ts`, `api/proxy.ts`; docs: `api/README.md`, `api/AGENTS.md`, `api/docs/php-guide.md`, `architecture/auth-and-roles.md`, `architecture/schema.md`.
**Why:** `api_key_lookup` answers one key per call, so each request with a well-formed made-up key cost a database call, and made-up keys are free to generate (F19). A "not found" cache doesn't help: an attacker uses a new key each time.
**Change:** `api_active_keys()` returns every active key's hash, id, label and scope, or `NULL` without the database secret (same check as the other functions, so a wrong secret stays `503`, G26). Each API instance loads it at most once a minute; requests that arrive during a load share that call; a failed load is never kept (`503`, and the next request tries again). Keys are checked against the list in memory.
**What changes for people:** a new key starts working within about a minute, not at once (a revoked key already took up to a minute, D21). The guide and README say so. Command's "key created" dialog makes no promise about timing, so it is unchanged.
**Blast radius:** additive. No data touched, no lock beyond creating a function. `api_key_lookup` stays, so an API deployment still on the old code keeps working until the new one is promoted; dropping it is a follow-up once production runs the new code. Rollback: `drop function public.api_active_keys();` and redeploy the previous API build. The hashes go only to a caller holding the database secret (the API app), which keeps them in memory and never logs them; a hash of a 256-bit random key can't be turned back into the key.
**TAOCP:** standard library — a `Map` keyed by hash, holding only the active keys (a handful).
**Verified so far (2026-12-22, machine):** `api` unit tests 34/34 (new: 5,000 made-up keys refused with **one** list load in total; 20 simultaneous requests share one load; new key works after the reload; failed reload doesn't keep serving the old list; `NULL` → 503 "secret"); `tsc` and eslint clean.
**✅ Verified 2026-12-22, local** (migration applied by the user): `public_api_test.sql` all 10 cases pass (case 10 new; the new function added to cases 1 and 2). Rebuilt API (`next build`) on 3004, plus a wrong-secret copy on 3005, with throwaway keys, since deleted: key reads `/v1/stats` 200; no key and malformed key 401; wrong secret 503, logged as "api_active_keys returned NULL"; **300 fresh made-up keys all 401 with 0 `api_key_lookup` and 0 `api_active_keys` calls** (`pg_stat_statements` before and after); a key added and another revoked at the same moment: before the reload the new one gets 401 and the revoked one 200, the new one works after 57 s and the revoked one then gets 401; `check.php` plain 18/18 and WordPress 18/18; no 64-hex string and neither test hash in any server log. Live staging check: S4–S5 cover the key check there.

## IMPORTANT

### I1 — Firewall rate limit  ✅ DONE (2026-12-23)
Vercel dashboard, `api` project: 100 requests per 60 seconds per IP on `/v1/`. Start in **log** mode, confirm WordPress stays well below it, then switch to **deny**. Counters are per region, so this is a brake, not an exact limit (F5). Billed by usage. The limit is per address, not per party; Pro can't count by header unless the project is a Priority project.
**✅ Verified 2026-12-23, staging:** rule `API rate limit /v1` added by the user in the `ezzyapi` project's Firewall (Request Path starts with `/v1/`; Fixed Window 60 s, 100 requests, key IP; no environment or hostname condition, so it covers every deployment, production included once promoted; no persistent action). Log mode: 130 keyless requests in 23 s → 130 × our `401`, the Firewall overview showed exactly 30 logged. Switched to **Too Many Requests (429)**: the same burst gave 100 × `401` then 30 × `429` from request #101; the refusal is Vercel's plain text `Too Many Requests` with `no-store` and `x-vercel-mitigated: deny`, no `Retry-After`. 65 s later requests passed again. The PHP examples treat `429` like `503` (last good copy, 60 s wait), so no code change; the guide and README now list it (F28).

### I2 — Workspace wiring and docs  ✅ DONE (2026-12-21, local docs)
- ✅ 2026-12-21 `.gitignore` (root): `api/` added before the folder existed; `git check-ignore` confirms it. Without it the root repository would pick up the new app's files.
- ✅ 2026-12-21 `api/AGENTS.md` (+ `CLAUDE.md` importing it, as in affiliate), `api/README.md`, including the endpoint reference, the `/v1` rule, `401`/`503` meanings and replacing a key. Claims checked against the code (function names, test coverage, ports); one port claim corrected before saving.
- ✅ 2026-12-21 `auto-git` (`SKILL.md`, `scripts/auto-commit.sh`), `commit-drafting`, core rules (workspace tree, D17 wording in both places): `api` added; `.codex/` copies are byte-identical (`cmp`). Script checked: `bash -n` clean; on a scratch workspace with an `api` repository the dry run accepts `api`; on the real workspace it refuses `api/` as "not its own repository root" until `git init`; an unknown name is still refused.
- ✅ 2026-12-21 `architecture/`: `overview.md` (new API section, planned hosts, the auth constraint's exception), `auth-and-roles.md` (new section "API keys for outside servers"; the `anon` lines in Table Grants, What Each Portal Can See and Security Notes now name the three secret-closed functions), `schema.md` (migration row, `api_keys` table, two SET NULL rows), `portals.md` (Command's API Keys tab, its Live row, a new Ezzy API section), `production-env-checklist.md` (the `api` app's three variables, names only). `command/README.md` lists the route. `api/` tests 32/32, eslint and `tsc` clean after the doc files were added.
- **Left for later:** `affiliate-staging-guide`-style hosted notes belong to stage 7 (staging); the "local only" wording in these docs changes as each environment goes live.
- `.claude/skills/core-rules/SKILL.md`: workspace table. `auto-git` (including `scripts/auto-commit.sh`) and `commit-drafting`: their project lists need `api`. Each has a `.codex/skills/` copy to match (G4).
- `architecture/`: `overview.md` (app, domains), `portals.md`, `auth-and-roles.md` (two open `anon` functions plus three that need the API's secret, lines 624, 801 and 823), `schema.md` (migration row), `production-env-checklist.md` (new variables and the Vault secret, names only).
- Core rules: clarify that "never implement custom authentication" is about user sign-in (D17).
- `architecture/schema.md` (`api_keys`, its trigger and grants), `auth-and-roles.md` (root-only policy, `api_key_lookup`), `portals.md` (Command's API Keys tab), `command/README.md` (the route).
- `api/README.md`: the `/v1` change rule (new fields may be added; removing or renaming anything means `/v2`) the `401` and `503` meanings for callers (G23), and how to replace a key (B4).

## FINDINGS
- **F1 [doc] File caching can't work on Vercel.** Function disk is read-only; `/tmp` belongs to one instance and is lost with it. [Vercel runtimes](https://vercel.com/docs/functions/runtimes)
- **F2 [doc] Vercel's CDN caches `200` and `404`, but not `400` or `5xx`,** and not requests carrying an `Authorization` header. That is why the key is sent as `X-API-Key`. [CDN cache](https://vercel.com/docs/caching/cdn-cache)
- **F3 [doc] The full URL with its query string is part of the cache key,** and each deployment starts with an empty cache. [Purge docs](https://vercel.com/docs/caching/cdn-cache/purge)
- **F4 [doc] Tags can be cleared by CLI, REST or code,** scoped to project and environment. Some users report clears not taking effect ([thread](https://community.vercel.com/t/cache-tag-purge-not-working-on-vercel/26992)), so S5 proves it before the later plan relies on it.
- **F5 [doc] Firewall counters are per region;** Pro has fixed windows from 10 seconds to 10 minutes. [WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- **F6 [inferred] Worst-case age on a WordPress page is about 11 minutes:** 5 + 1 at the CDN plus 5 in WordPress, and longer if the site has its own page cache. A newly suspended vendor can stay visible that long, or for as long as an outage lasts, because WordPress then shows its last good copy.
- **F7 [code] `/v1/offerings/{id}` can't be tagged with its vendor,** because `get_public_offering` doesn't return the vendor's ID. Harmless now. The later cache-clearing plan must clear `catalogue` or extend that function.
- **F8 [code] Division totals can add up to less than the overall total:** `vendors.division_id` may be null for older vendors.
- **F9 [code] The partner-routing plugin in this repo is not the version its plan says is live.** Root commit `eaa5e5a` (2026-09-18, "Updated plans for referral") took `partner_routing/ezzy-partner-routing.php` from 1.3.0 back to 1.2.2 and removed the 30-day referral cookie and the code that captures `ezzy_referral_code`. Its plan says 1.3.0 was deployed on 2026-09-17. Which one is live wasn't checked. Out of scope and not touched. **Don't upload the repo copy until that's settled:** it could stop affiliate referral tracking on ezzy.ph.
- **F10 [doc] The CDN cache is separate in each Vercel region.** Each region fetches its own first copy. WordPress calls from one server, so it should mostly use one region.
- **F12 [code, pre-existing] Command's phone menu button has no accessible name** (`command/components/layout/AppHeader/AppHeader.tsx:41`, an icon-only `<button>`). Screen readers announce it as "button". Found during M1.4; not fixed here.
- **F13 [code, pre-existing] `DeleteConfirmModal` animates with `slideUp`, which its module doesn't define** (`command/components/ui/DeleteConfirmModal/DeleteConfirmModal.module.css`; CSS modules scope keyframes per file), so it never animates. The new dialogs leave the animation out rather than copy it. Not fixed here.
- **F14 [code] With a valid key, an unknown path got Next's HTML 404 page.** Found by the stage 3 live check. The proxy now answers any path that isn't one of the four endpoints with our JSON `404`, not cached.
- **F15 [measured] Revocation took the full 60 seconds locally,** as designed: the instance had just remembered the key. D21 allows "up to 60 seconds"; callers' guides should say "about a minute".
- **F16 [measured 2026-12-21, test environment] Command's service worker served stale app code in dev.** After the branch change the dev server had the new Settings code (`curl` of the chunk showed it), but the browser kept getting the old chunk, even with `fetch(…, {cache:"no-store"})`, because `public/sw.js` (cache `offline-v2`) answered it. Unregistering the worker in the test profile fixed it. Dev chunk names aren't hashed, so this only bites local runs after a code change; production chunks are hashed. Worth a line in the sim-manual-test web notes; not fixed here. ⬜
- **F17 [correction 2026-12-21] The WordPress check has 17 checks, not 18.** Stage 4 recorded "plain 17/17, WordPress 18/18"; its own output lists 16 WordPress checks plus the key check, 17. L6.8 counted 17 again. B3's note is corrected below. ✅ corrected
- **F18 [code, pre-existing, cosmetic] Command's header says "Notification Settings" on every Settings tab,** including Divisions, Password and API Keys (seen in L6.1/L6.12 screenshots). Not caused by this plan; not fixed. ⬜
- **F19 [code review 2026-12-22, Medium] Anyone with a made-up (well-formed) key can make every request reach the database.** (Title corrected 2026-12-22: a request with no key, or a malformed one, never reached the database.) `api/lib/keyCache.ts` `checkKey` never remembers a "not found" answer (deliberate, G31), so each request with a well-formed but unknown key calls `api_key_lookup`. No cache of any kind stands in front of that path. **Options (user's call):** rely on the firewall limit (I1, stage 7) and set it with this path in mind; or also remember "not found" for a few seconds in a size-limited map kept separate from database failures (a new key would then be refused for those seconds at most). **User's choice 2026-12-22:** neither as such: check keys against an in-memory list of active keys (B6), and keep the firewall limit (I1) as the outer guard. Fix shipped locally as B6 (✅ 2026-12-22); open for the user to close.
- **F20 [code review 2026-12-22, Medium] The PHP examples' cache names left out the API address.** A copy saved while testing on staging would be shown on the live site after switching `EZZY_API_BASE`, during its first outage, with no time limit. ✅ fixed 2026-12-22: both examples name copies by address + path (`ezzy-api-client.php` `ezzy_api_base()`, `wordpress-example.php` `$slot`); the guide's caching section says so; `check.php` now simulates an outage by copying saved files to the unreachable address's names and adds two checks ("a copy saved from one address is never shown for another", "cache names include the address"). Run in Docker against the local API (3004, plus a wrong-secret copy on 3005) with a throwaway key, since deleted: **plain 18/18, WordPress 18/18**, key in neither output. `php -l` clean on all three files.
- **F21 [code review 2026-12-22, Low] A key holder can still get around the cache.** `api/lib/params.ts` refuses unknown and repeated parameters, but the same answer is reachable at different addresses: parameters in another order, an explicit default (`bookable=false`), percent-encoding (`limit=%32%35`), and any made-up division slug (an empty answer, cached 5 minutes). The README and `api/AGENTS.md` claim the rules prevent this. **Options (user's call):** accept it and soften that wording (key holders only, and I1 caps the rate); or require one form (fixed parameter order, no explicit defaults, no `%` in the query, divisions checked against known slugs). **User's choice 2026-12-22: option 1, accept it.** Only known parties hold keys (and since B6 only valid keys get past the proxy); every call is logged with the key's label; revoking stops a key within about a minute; I1 limits each IP. `api/README.md` and `api/AGENTS.md` now say the rules stop accidental cache-splitting, not deliberate bypass. Revisit (canonical form, divisions checked against the real list) if the logs show one key spraying URL variants. Wording ✅ 2026-12-22; open for the user to close.
- **F22 [found 2026-12-22] S1 and P2 used CLI flags that 3.2 no longer lists** (`--linked`, `--project-ref`). 3.2 uses `--remote` (the linked project, staging) and `--remote=<ref>` (production); `migration list` without it reads the local stack. Rewritten in S1 and P2. ✅ 2026-12-22 (text only)
- **F23 [found 2026-12-22, Low] The staging read-only role `claude_ro` can read `api_keys`** (its default privileges give it `SELECT` on new `public` tables, and it bypasses RLS: `architecture/staging-readonly-role.md`). It sees hashes, labels and prefixes, never keys; a hash can't be turned back into a key. Goes away when the role is torn down, as that doc already plans. Nothing to do now. ⬜ open for the user
- **F24 [found 2026-12-22, S2] Vercel refused `PUBLIC_API_DB_SECRET` as a secret:** "Environment variables with a public framework prefix cannot use `visibility: secret`". `PUBLIC_` is SvelteKit's and Astro's browser prefix; Next.js wouldn't have exposed it, but Vercel's only alternative was `visibility: config`, readable in the dashboard. Renamed to **`API_DB_SECRET`** (user's OK 2026-12-22) in `api/lib/supabase.ts`, `api/next.config.ts`, `api/.env.local`, `api/README.md`, `architecture/production-env-checklist.md`, `architecture/overview.md` and this plan (earlier records here now use the new name too). The Vault secret `public_api_secret` and the header `x-public-api-secret` are unchanged. ✅ 2026-12-22 — local: unit tests 34/34, `tsc` clean, `next build` OK; rebuilt API on 3004 reading `API_DB_SECRET` from `.env.local`: a throwaway key got 200 (deleted after), no key 401, no `key_check_unavailable` line. 👤 Vercel: `API_DB_SECRET` set as a secret for staging
- **F25 [found 2026-12-22] The staging domain is `staging-ezzyapi.ezzy.ph`, not the planned `staging-api.ezzy.ph`.** Either is fine; S4–S7, the guide's examples (`docs/php-guide.md` uses `https://staging-ezzyapi.ezzy.ph` as the example base) and the production name (`api.ezzy.ph`) need to agree with whatever the user keeps. **User's choice 2026-12-22: keep `staging-ezzyapi.ezzy.ph`.** Updated in `api/docs/php-guide.md`, `api/docs/examples/wordpress-example.php`, `architecture/overview.md` (its apps table also now says the API is on staging) and this plan's steps. Production stays `api.ezzy.ph`. ✅ 2026-12-22 (docs); open for the user to close.
- **F26 [found 2026-12-22, staging] Every well-formed key gets `503` on staging** (20/20 made-up keys on both addresses; a made-up key should get `401`). The key list call (`api_active_keys`) returns NULL or fails. The Vault secret exists (S1b ✅), so the likely causes are: `API_DB_SECRET` in Vercel differs from the Vault value (a stray space or newline, or a different value), or `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` don't point at staging. The API logs which: a `key_check_unavailable` line with reason "database secret missing or wrong" (secret) or "database unreachable, timed out or errored" (URL or key). Env var changes in Vercel need a redeploy to apply. **Diagnosed and fixed 2026-12-22.** Evidence on the way: each `503` came back in 0.9–1.7 s (under the 2 s limit, so not a timeout); staging's `pg_stat_statements` counted one completed `api_active_keys` call per request (so the URL and public key worked and the function returned `NULL`, i.e. the secret didn't match). Causes, in order: (1) the first Vault update stored the placeholder text instead of the value (the SQL-editor test `select public.is_public_api_caller()` with the header set, inside `begin … rollback`, said `false` until it was redone); (2) the staging environment had **no deployment**: the domain was attached to the first build while later builds went to Preview, so the corrected secret never reached the domain; a push to the `release/` branch after branch tracking was in place built into staging. Fixed by the user setting the secret in both places from one fresh value, confirming `matches = true`, and pushing a build into staging; then 🤖 saw `401` for made-up keys. ✅ 2026-12-22; open for the user to close.
- **F27 [found 2026-12-23, staging, Low] Vercel's built-in DDoS mitigation challenged 896 requests to `ezzyapi` over a day** (a spike of about 650 in one interval), and `managed_malicious_client` denied 10. Not our rule. A challenge is a browser check page that a server can't pass, so a WordPress site would quietly fall back to its last good copy. Probably our own S2–S4 bursts, but the overview can't say. Watch it once production has real callers; if a caller's server gets challenged, look at a bypass rule for `/v1/` (System Bypass or a custom rule). ⬜
- **F28 [found 2026-12-23, S6] The guide and README didn't list `429`,** the firewall's answer over the limit. Added one row to each (`api/docs/php-guide.md` §4, `api/README.md` status table); the examples already handle it as "no answer". ✅ 2026-12-23, open for the user to close.
- **F29 [found 2026-12-26, P2b] Production's Vault secret was stored with a line break** (66 characters: the 64-character value plus `\r\n` carried over from copying out of a Windows terminal). The test query caught it before any deploy (`length` 66, `looks_right` false, `matches` false); a read-only check showed the trimmed value was the right 64 hex characters. Fix: `vault.update_secret(id, btrim(decrypted_secret, e' \r\n\t'))`, then the test again. Root cause: `openssl rand -hex 32 | clip.exe` copies openssl's trailing line break as `\r\n`. After the trim the user chose to make a new value with `printf '%s' "$(openssl rand -hex 32)" | clip.exe` and the clipboard checked with `powershell.exe -NoProfile -Command '(Get-Clipboard -Raw).Length'` (64). A further `matches: false` was the test run with the placeholder still in it (`length('PASTE_HERE')` = 10). Final test 2026-12-26: 1 row, 64, hex, matches. Lesson for any future secret: copy without the line break, check the clipboard length, and always run the length / format / matches test after setting it. ✅ 2026-12-26, open for the user to close
- **F11 [doc] The firewall and routing middleware both run before the cache** ([middleware](https://vercel.com/docs/routing-middleware), [firewall rules](https://vercel.com/docs/vercel-firewall/vercel-waf/rule-configuration)). A check inside a route handler does **not** run on a cached answer. So the key check lives in middleware (B4), and S4 proves it.

## HOW CACHING WORKS
| Layer | Where | How long | What it does |
|---|---|---|---|
| 1. The caller | Its own cache: transients in WordPress, a file or memory elsewhere, as the guide asks (B3) | 5 minutes, plus a last good copy | Most page views never call the API |
| 2. Vercel CDN | Vercel's network, in front of the `api` app, per region | 5 minutes, then up to 1 more while it refreshes | Answers without touching Supabase. Only the key check runs first, on every request |
| 3. Supabase | The database | Not a cache | Asked only when layer 2 has nothing fresh |

All parties share the same cached copy, because they all get the same data.

Our code only sets response headers (`lib/respond.ts`). There is no cache server, file or scheduled job. The CDN copy is cleared by expiry, by a new deployment, or by tag.

## DECISIONS
Resolved by the user on 2026-12-11, except where a later date is given.
- D1 (Q1) Data exposed → **public data only**.
- D2 (Q2) Caller → **servers only**, never a browser: WordPress first, then any party given a key.
- D3 (Q3, Q9) Freshness → **about 5 minutes, timer only**; responses are tagged now so clearing on change can come with Booker's move.
- D4 (Q4) Home → **new app and Vercel project**.
- D5 (Q5) Database access → **public key plus approved functions**.
- D6 (Q7) Direct calls to the functions on Supabase → ~~accepted~~ **closed with a secret for every new function** (changed by the user 2026-12-11, once keys were required). The two existing functions stay open for Booker's share pages.
- D7 (Q6) Cache → **Vercel CDN only**; no Redis, no files.
- D8 (Q8) Access → ~~open, with a firewall limit~~ **a key per party, plus the firewall limit** (changed by the user 2026-12-11).
- D9 (Q10) Endpoints → **the three proposed plus `/v1/vendors`**.
- D10 (Q11) Counted vendor → **active with at least one active offering**. The user confirms there are no test vendors in production.
- D11 (Q14, Q15) Vendor list → **active vendors only**, optional `bookable` filter, **with a `status` field** at the user's request. Because only active vendors are listed, `status` is always `"active"` today. Listing pending or suspended vendors would be a new decision that changes B1.
- D12 (Q13) WordPress → ~~a new separate plugin~~ **superseded by D23**.
- D13 (Q12) Booker's move → **a separate later plan**.
- D14 (Q16) List → **division filter, sorted by name, 50 per page, 100 at most**. Refined in review: page sizes are 25, 50 or 100 (G1).
- D15 Keys → ~~made by hand, hash stored as a Vercel variable, removed by redeploying~~ **replaced by D18–D21 on 2026-12-17**: keys are made and revoked in Command and checked against the database. Still one key per party, only the hash stored, sent as `X-API-Key`.
- D16 Scope of keys → **every endpoint needs one**, and every key can read every endpoint.
- D17 Core rule "never implement custom authentication" → **exception, taken from the user's request for keys; confirmed by the user's approval on 2026-12-20**. It covers both the API checking keys and Command creating them. These keys identify other servers. User sign-in stays with Supabase Auth.
- D18 Who manages keys → **root only** (the user, 2026-12-17). Row security shows them to root only, and Command's route refuses anyone else.
- D19 Key scope → **read only for now** (the user, 2026-12-17). `scope` is a column with one allowed value; write access is a later plan that widens it.
- D20 Expiry and "last used" → **neither** (the user, 2026-12-17). Keys last until revoked; the API's logs show which party called.
- D21 Revocation delay → **up to 60 seconds** (the user, 2026-12-17), from each instance remembering lookups for that long.
- D22 Keys locally → **required** (the user, 2026-12-17). Local Command makes local keys in the local database.
- D23 WordPress → **no plugin from us; a guide with tested examples instead** (the user, 2026-12-20). The site's developer, or any PHP party, builds their own integration. B3 rewritten; the plugin is aborted.
- D24 Production address → **`ezzyapi.ezzy.ph`, not `api.ezzy.ph`** (the user, 2026-12-26, option B). The user had added `ezzyapi.ezzy.ph` to the production project and its CNAME at Hostinger (target `e168272054bdd227.vercel-dns-016.com`, as staging); asked whether to add `api.ezzy.ph` too or adopt `ezzyapi`, the user chose to keep it, matching staging's `staging-ezzyapi`. Renamed in `api/` (README, AGENTS, guide, both PHP examples' default address, a `next.config.ts` comment), Command (two sentences on the API Keys page, four comments), `architecture/` (overview, portals, auth-and-roles, production-env-checklist) and the core-rules workspace line (both copies). The database comments in the applied migrations still say `api.ezzy.ph` and stay that way (migrations are never edited). Command's text change needs a new staging build before its Promote (P3).

## DEFERRED
- Cache clearing from database changes, CORS and Booker's move: the later plan. Its natural first step is the two share pages, which use only public data. Those pages run in the browser and can't hold a key, so Booker would have to call the API from its own server.
- Redis: only if per-caller counters or quotas are ever needed.
- Pre-existing in Command, noted by the preview and not fixed here: every Settings tab is titled "Notification Settings" (`command/lib/navigation.ts`, preview F3).

## Execution order
One stage at a time, with a report after each.
1. **B1:** write the migration and test. 👤 applies it locally and creates the local `public_api_secret`; 🤖 runs the test.
2. **B5:** the Command tab, then M1.1–M1.4. It comes before the API because the API can't be tested without a key (G27).
3. `.gitignore` line from I2 **first**, then **B2 and B4 together**: the app, checked against the local database with a key from stage 2, then M1.5–M1.6.
4. **B3:** write the guide and examples, then run `check.php` against the local API with that key.
5. **I2:** docs.
5b. **B6** (added 2026-12-22, F19): the in-memory key check. 👤 applies `20261222000001` locally; 🤖 runs the SQL test and the live checks. Before staging.
6. **Manual local run (L6),** with `/sim-manual-test`, in a visible browser the user watches and signs in to. Everything built in stages 1–5, end to end, as a person would use it. ⛔ All L6 checks ✅ (or ⏸ with a reason the user accepts) before staging starts. A failure goes back to the stage that built it, then L6 runs again.
7. **Staging release.**
8. **Production release**, always last.

### M1 — Local checks (🤖, local only)
**M1.5–M1.6 ✅ 2026-12-21**, part of a 35/35 run (script in the session scratchpad, not kept): a key made in Command's tab read all four endpoints (totals 14/46 equal to SQL; photo URL loads); after revoking it in Command the API refused it after 60 s (polled every 3 s); a second API instance with a wrong `API_DB_SECRET` gave the valid key `503`, logging "database secret missing or wrong". The key was deleted afterwards.
**M1.1–M1.4 ✅ 2026-12-21**, 26/26, script in the session scratchpad (not kept). Root: tab shown; create disabled until named; name trimmed; key 64 hex, shown once, no close button, outside click ignored; Copy puts exactly the key on the clipboard, says "Copied" only then, and is announced; listed with prefix and Active; gone from the page after closing; revoke keeps it listed as Revoked, by root; second revoke `404`. Admin Jun: no tab; `POST` and `PATCH` `403` with `no-store`; REST list `[]`; signed out `403`. Key: only the `201` create answer (of 17 captured) carried it, `no-store`; database holds its SHA-256 and prefix only; absent from Command's server log. All five tabs 44px; on a 390px phone the active tab is scrolled into view and the page doesn't scroll sideways. Screens checked by eye in light and dark, desktop and phone, against the preview. The test key was deleted afterwards (0 keys before and after).
| # | After stage | Check |
|---|---|---|
| M1.1 | 2 | Signed in as root: the tab shows; create a key; it appears once, Copy works, and it's in the list with its first 8 characters |
| M1.2 | 2 | Signed in as an admin who isn't root: no tab; a direct `POST` or `PATCH` to the route gets `403`; the list query returns no rows |
| M1.3 | 2 | The key appears in no log, no response after the first, and no database column |
| M1.4 | 2 | Light and dark, desktop and 390px: matches the preview, tabs 44px, the new tab reachable |
| M1.5 | 3 | The key reads all four endpoints; after revoking it in Command, the API refuses it within 60 seconds |
| M1.6 | 3 | With a wrong `API_DB_SECRET`, a valid key gets `503`, not `401`, and the log says why |

**Manual local checks — stage 6 (L6)**  ✅ 12/12 (run 2026-12-21 with `/sim-manual-test`: visible Chromium on WSLg over CDP; Command dev server on 3000 from `command` `feature/public_api` at `3600710`; API `next start` on 3004 plus a wrong-secret copy on 3005; root signed in by the user, Clara signed in by the agent with the seed password at the user's request. Screenshots in the session scratchpad, not kept)
Why, beside M1: M1 was a headless script written by the agent that built the code. L6 is the whole flow driven in a **visible** browser the user watches, each step backed by a screenshot and, where data changes, read-only SQL or a server log (`.claude/skills/sim-manual-test/SKILL.md`).
**Setup:** local only. Local Supabase running, with this plan's migration and the local `public_api_secret`. Command on `http://localhost:3000` (dev server). The API with `next start` on 3004 (`npm run build` first) and, for L6.9 only, a second copy on 3005 started with a wrong `API_DB_SECRET`. **The user signs in to Command themselves**, as root, and for L6.2 as an admin who isn't root (one must exist locally; if not, L6.2 is ⏸). API calls are made with `curl` from the terminal, the key passed through an environment variable and never printed; the browser only opens API URLs for L6.6. Test keys are labelled `L6 …`. **Never:** print, screenshot or log a full key outside the one-time dialog; stop a server the agent didn't start; change a vendor's status (activation is guarded by the KYC trigger).

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L6.1 | B5 | As root: Settings → API Keys → Create, label "L6 Test Key" | Dialog shows a 64-character key once with Copy; after closing it the list shows "L6 Test Key", its first 8 characters, Active, created by you | ✅ 2026-12-21 — create disabled until named; key 64 hex, shown once (masked in the screenshot); outside click ignored; Copy → "Copied"; list: "L6 Test Key", `92445989…`, Active, "Created 21 Dec 2026 by Root Admin"; the full key nowhere on the page after closing |
| L6.2 | B5 | Sign in as an admin who isn't root → Settings | No API Keys tab; the other four tabs work | ✅ 2026-12-21 — as `clara@bookdeck.com`: no API Keys tab, the four other tabs open; direct `POST` and `PATCH` to `/api/api-keys` → `403` both; `api_keys` read with her session → `[]`; SQL: no key created |
| L6.3 | B1, B5 | Read-only SQL on `api_keys` for "L6 Test Key" | One row: 64-hex hash and 8-character prefix that match the key; the key itself appears in no column | ✅ 2026-12-21 — SQL: `key_hash` and `key_prefix` match the key, scope `read`, no column holds the key |
| L6.4 | B2 | `curl` `/v1/stats` with the key | `200`; vendor and offering totals equal read-only SQL counts (bookable vendors, active offerings) | ✅ 2026-12-21 — `200`; 14 vendors and 46 offerings, equal to SQL; 14 divisions |
| L6.5 | B2 | `curl` `/v1/vendors?bookable=true&limit=25`, then one listed vendor's `/offerings`, then one `/v1/offerings/{id}`; open its photo URL in the browser | `200` each; `meta.total` equals SQL; no phone, email or address in any answer; the photo shows | ✅ 2026-12-21 — list `meta.total` 14 = SQL; vendor offerings and one offering `200`; no phone, email or address field in any of the four answers; photo URL `200 image/jpeg` and shown in the browser |
| L6.6 | B2, B4 | In the browser: `http://localhost:3004/v1/stats` (no key) | JSON `401` with the "Send your key in the X-API-Key header" message; no data; no `Access-Control-Allow-Origin` header | ✅ 2026-12-21 — JSON `401` with the X-API-Key message, `Cache-Control: no-store`, no `Access-Control-Allow-Origin` |
| L6.7 | B2 | `curl` with the key: `?limit=10`, `?page=01`, a repeated parameter, an upper-case ID, `/v1/nothing`, and a non-active vendor's ID (picked by read-only SQL) | `400` for the first four; JSON `404` for the last two | ✅ 2026-12-21 — `limit=10`, `page=01`, repeated `limit`, upper-case ID → `400` (`no-store`); `/v1/nothing` → JSON `404` (`no-store`); a non-active vendor → `404`, CDN `max-age=60`. (A first try used an all-digit ID, which upper-casing doesn't change: a test mistake, redone with a lettered ID) |
| L6.8 | B3 | `check.php plain` and `check.php wp` in Docker with a fresh key "L6 Guide check" (made in Command) | 17/17 and 18/18 PASS; the key in no output | ✅ 2026-12-21 — with "L6 Guide check" made in Command: `check.php plain` 17/17, `check.php wp` 17/17; key in neither output (see F17 on the count) |
| L6.9 | B4 | `curl` `/v1/stats` with a valid key against the copy on 3005 | `503`, not `401`; its log says "database secret missing or wrong" | ✅ 2026-12-21 — `503` `unavailable`; the 3005 log has "database secret missing or wrong" |
| L6.10 | B4, B5 | In Command, revoke "L6 Test Key" (confirm the dialog); poll `/v1/stats` with it every few seconds | List shows Revoked with your name; the API answers `401` within about 60 seconds | ✅ 2026-12-21 — confirm dialog names the key and says it can't be undone; list shows Revoked "by Root Admin" and a toast; API refused the key (`401`) **39 s** after revoking; the other key still `200` |
| L6.11 | B4 | Search the Command, API and Docker output for both test keys and their hashes | Neither key nor hash appears anywhere; the API log shows the key's ID and label for allowed calls | ✅ 2026-12-21 — neither key nor hash in the Command, API (both), PHP or browser logs; API log has 56 `api_call` lines with `party`, `party_id`, method and path only |
| L6.12 | B5 | Command at 390px wide, light and dark: Settings tabs and the API Keys list | Tabs scroll sideways; nothing overflows; text readable in both themes | ✅ 2026-12-21 — 390px: tabs scroll sideways with API Keys reachable, page overflow 0px in light and dark; list readable in both |

**Test data left (local):** two keys in `api_keys`, both revoked by root on 2026-12-21: "L6 Test Key" (`92445989…`) and "L6 Guide check" (`661a6269…`). Keys can't be deleted, by design; a `db reset` clears them. Nothing else was created or changed. All four processes the run started (3000, 3004, 3005, 9222) were stopped; the scratch files holding the keys, the seed password and Clara's session token were deleted.
**Environment notes from this run:** Command's folder was on `feature/public_api`, which didn't yet have the stage 2 commits; the user finished release `version-0.36.3` (tag + back-merge into `develop`, `3600710`) and `feature/public_api` was fast-forwarded to it (git-assist, 2026-12-21). Command's dev server then still served the old Settings code: see F16.
**After the run (as planned):** revoke "L6 Guide check" too (keys can't be deleted, so both stay in the local list as Revoked, which is expected). Stop only the servers the run started. Record each result here with the date and evidence.

## Release
Order in each environment: database and its secret, then API and Command (Command makes the key the checks need), then the checks, then the guide is handed over. Nothing live depends on the new parts until a caller uses them, so stopping between steps is safe.

### Staging (production untouched throughout)
| # | Who | Step | Check | Status |
|---|---|---|---|---|
| S1 | 👤 | In `backbone/`: `npx supabase migration list --remote`, then `npx supabase db push --remote --dry-run`, then `npx supabase db push --remote` (CLI 3.2: `--remote` is the linked project, staging; F22) | ⛔ Only `20261220000001` and `20261222000001` pending | ✅ 2026-12-22 — pushed by the user. 🤖 checked read-only (`db query --remote --read-only`, `migration list --remote`): staging's list equals local, both applied; the six functions exist, all security definer with `search_path=public` except the trigger function; EXECUTE: `api_active_keys` and `api_key_lookup` anon + service_role, the two catalogue functions anon + authenticated + service_role, `is_public_api_caller` nobody; `api_keys` RLS on; table grants authenticated `SELECT`, service_role `SELECT, INSERT` plus `UPDATE` on `revoked_at, revoked_by` only, anon none; trigger `api_keys_guard_update` present; 0 key rows. The CLI's login role was refused `api_active_keys` (the grant working) |
| S1b | 👤 | In the staging SQL editor: `select vault.create_secret('<openssl rand -hex 32>', 'public_api_secret', 'staging');` | ⛔ One row with that name | ✅ 2026-12-22 — 🤖 read-only: one `public_api_secret`, description `staging`, created 2026-12-22 (value not readable by the check's role, as it should be) |
| S2 | 👤 | Create the Vercel project with a custom `staging` environment, as Vendor's project has (`architecture/overview.md`). Set the B2 variables **for staging only**. Add `staging-ezzyapi.ezzy.ph` and its DNS record. Turn off Vercel Authentication for that domain (G5) | ⛔ Values point to staging; `curl` with no key gets our JSON `401`, not a Vercel login page. Vercel's automatic first Production build is expected to **fail** on the missing variables; leave it || ✅ 2026-12-22 — project `ezzyapi`, staging environment tracking branches starting `release/`, domain **`staging-ezzyapi.ezzy.ph`** (F25, TLS valid to 2027-03-22), Vercel Authentication off. After F26 was fixed, 🤖 checked the domain: no key, malformed key, made-up key, and unknown path with a made-up key all → our JSON `401` (`no-store`, no CORS header); 10 parallel made-up keys → 10× `401`; **30 made-up keys → 0 `api_active_keys` calls** on staging (`extensions.pg_stat_statements`, 99 before and after: B6 holds on staging) |
| S3 | 👤 | Deploy `api` to staging, then deploy Command to staging | ⛔ Command's version visible in its footer. Record both deployments and commits here for P1 | ✅ 2026-12-22 — `api` from `a796181` (branch `release/version-0.1.2`, package 0.1.3) on `staging-ezzyapi.ezzy.ph`; Command from `fca6143` (`release/version-1.1.0`); sign-in page badge shows `v1.1.0` |
| S3b | 👤 | In staging Command, as root, create two keys: "Guide check (staging)" and "Test key". Keep them in your password manager | ⛔ Both listed as Active | ✅ 2026-12-22 — both created by root in a visible browser; listed Active with 8-character prefixes only (`1f865302`, `2dc74ea8`); the key dialog showed each key once (captured to a mode-600 scratch file, blacked out in screenshots, since deleted) |
| S4 | 👤 + 🤖 | All endpoints: `200`, `400`, `404`; no contact details; totals match read-only SQL; second request shows `x-vercel-cache: HIT`. **Then, while that answer is cached: no key → `401`, wrong key → `401`.** The deployment's own `*.vercel.app` address with no key → refused, by our `401` or Vercel's login. `get_public_stats`, `get_public_vendors` and `api_key_lookup` called on Supabase with only the public key → `null`. "Test key" works, then gets `401` within 60 seconds of being revoked in Command, with no redeploy. A staging admin who isn't root sees no tab. The key appears in no log. 👤 supplies the test keys through the shell, never in a file or chat | ⛔ All green | ✅ 2026-12-22 — all four endpoints `200`; seven bad queries `400` `no-store`; unknown ids `404`, unknown path JSON `404` `no-store`; no contact fields; totals = read-only SQL (25 active, 8 bookable, 40 offerings, every division); repeat → `HIT`, then no key / made-up / malformed key → `401` while cached; first build's `*.vercel.app` no key → our `401`; direct Supabase calls with the publishable key: `get_public_stats`, `get_public_vendors`, `api_key_lookup`, `api_active_keys` → `null`, `is_public_api_caller` and `api_keys` refused; Test key `200`, revoked in Command, first `401` ~47 s after `revoked_at`, then 12/12 `401`, Guide check still `200`; non-root admin: no API Keys tab; Vercel logs searched by the user for both prefixes: no results |
| S5 | 👤 + 🤖 | Clear one tag with `vercel cache invalidate --tag stats` and watch `x-vercel-cache` | Result recorded; a failure doesn't block this release | ⏸ 2026-12-22 — skipped by the user. The user ran `invalidate --tag stats`, but the entry had already expired (last request over 6 minutes earlier), so the result couldn't be read; a rerun needs a staging key: warm `stats` and `vendors` to `HIT`, invalidate, check at once. Doesn't block the release (the step's own rule); unblock: rerun any time, or when cache-clearing on changes (D13) is planned |
| S6 | 👤 | Add the firewall rule (I1), log mode then deny | ⛔ Over the limit is refused; normal use isn't | ✅ 2026-12-23 — see I1: log mode 30 logged of 130; 429 mode 100 passed, 30 refused from #101; normal again after the window |
| S7 | 👤 + 🤖 | `check.php plain` and `check.php wp` in Docker against `staging-ezzyapi.ezzy.ph` with the "Guide check (staging)" key, then with a wrong address and a wrong key | ⛔ Good answers; last good copy used on failure; key absent from all output | ✅ 2026-12-22 — Docker `php:8.3-cli` against staging with the Guide check key: plain 17/17, wp 17/17 (the wrong-database-secret case needs a second API copy and was covered locally, 18/18); wrong address `http://127.0.0.1:9`; key in no output (grep: 0 lines) |

⛔ **Staging fully green before anything touches production.**

**Staging gate — decided by the user 2026-12-23:** "Staging is green, with S5 parked, F27 to watch." S1–S4, S6, S7 ✅; S5 ⏸ (skipped; its own rule says it doesn't block); F27 ⬜ watched after production starts. Production (stage 8) may start. S7 runs in Docker, as in B3.

### Production (last stage)
| # | Who | Step | Check | Status |
|---|---|---|---|---|
| P1 | 👤 + 🤖 | `migration list` on both projects. Compare Command's production commit with the staging one from S3 | ⛔ Production = staging minus `20261220000001` and `20261222000001`. ⛔ The Command difference is **only this plan's changes**; anything else needs the user's OK first, because Promote would release it too (G33) | ✅ 2026-12-27 — migrations: production = staging minus this plan's two (the user's list). Command comparison **skipped by the user 2026-12-27**: the staging build was promoted before production's previous commit was read; what else that Promote released beyond `3748b43` and the version bump was not compared (G33). Staging `release/version-1.1.0` differs from `origin/master` 0.36.3 only by those |
| P2 | 👤 | In `backbone/`: `npx supabase db push --remote=<prod ref> --dry-run`, then the same without `--dry-run` (CLI 3.2, F22) | ⛔ Only `20261220000001` and `20261222000001` listed; then `api_keys` and the six functions exist | ✅ 2026-12-26 — pushed by the user (dry run first). Checked by the user in production's SQL editor with the agent's read-only query (tried on staging first): both migrations recorded; `api_keys` row security on, 0 rows; `api_keys_guard_update` trigger present; all six functions, security definer except the trigger's; anon may run `api_active_keys` but not `is_public_api_caller`, can't read `api_keys`; `authenticated` can't insert; `api_active_keys()` is `NULL` with no secret yet. Next: production's Vault secret |
| P2b | 👤 | Create the production `public_api_secret`, with a **new** value | ⛔ One row with that name | ✅ 2026-12-26 — new value made by the user with `printf '%s' "$(openssl rand -hex 32)" | clip.exe` (clipboard length checked: 64), saved in the password manager, set with `vault.update_secret`; the user's SQL-editor test: 1 row, length 64, lowercase hex, matches the saved value. Same value set as Production `API_DB_SECRET` in Vercel (not deployed yet). See F29 |
| P3 | 👤 | Set the **production** variables, **Promote** the tested staging deployment, then add `api.ezzy.ph`, its DNS record and the firewall rule. Then **Promote** the tested staging Command | ⛔ Promote rebuilds with production variables | ✅ 2026-12-27 — production variables set (new `API_DB_SECRET`, production URL, `sb_publishable_` key); api promoted; domain `ezzyapi.ezzy.ph` (D24; TLS to 2027-03-27); made-up keys `401`, not `503`. Command rebuilt on staging with `3748b43` (D24 text) and promoted by the user: production's API Keys tab reads "ezzyapi.ezzy.ph" and loads production's empty key list. Firewall rule covers production (no environment condition) |
| P3b | 👤 | In production Command, as root, create "Ezzy website (WordPress)" when its developer is ready | ⛔ Listed as Active | ⏸ PARKED 2026-12-27 by the user as a follow-up — waits for the website's developer to be ready. Unblock: the developer is ready to build; then create the key in production Command as root (listed Active) |
| P4 | 👤 + 🤖 | Repeat S4, read-only, using a temporary production key that is then revoked | ⛔ Totals match **production**, not staging | ✅ 2026-12-27 — agent, in a visible browser signed in by the user as root, plus curl and Docker against `ezzyapi.ezzy.ph`: key "Production check (temporary)" (prefix `65f434a0`) created; four endpoints `200`; bad queries `400` `no-store`; unknown id `404`, unknown path JSON `404` `no-store`; no contact fields; repeat → `HIT`, then no key / made-up key `401` while cached; no key, 10 made-up and a malformed key `401`; totals differ from staging (26 bookable vendors, 119 offerings, 40 active), so it reads production; production publishable key alone: `get_public_stats`, `get_public_vendors`, `api_key_lookup`, `api_active_keys` → `null`, `is_public_api_caller` and `api_keys` refused; `check.php` plain 17/17, wp 17/17, key in no output; key revoked in Command, `401` within ~11 s, then 10/10. Totals = production SQL, run by the user 2026-12-27 (40 active, 26 bookable, 119 offerings). Production log search **skipped by the user 2026-12-27**, accepted on evidence: the code logs only the key's label (source check and L6), the same build passed the search on staging (S4), and production runs that build promoted. Non-root tab check not repeated (passed on staging) |
| P5 | 👤 | Send the website's developer the guide and the production key, through a password manager or one-time link | ⛔ Handed over. Building and releasing their side is theirs and doesn't hold this plan open | ⏸ PARKED 2026-12-27 by the user as a follow-up, with P3b — waits for the website's developer. Unblock: P3b done; send the key and `api/docs/php-guide.md` through a password manager or one-time link |

**Undo:** revoke the affected keys in Command, then roll back the Vercel deployments. The table and functions can stay, as nothing else uses them. To shut the API at once without a deploy, revoke every key in Command.

## REVIEW (2026-12-11)
Gaps found by re-reading the plan against the code and Vercel's docs. All are folded into the items named.
- **G1 Valid requests could bypass the cache.** Free `limit` and `offset` values allowed about a million different addresses, each reaching the database. Now three page sizes and 200 pages (B2). Random valid UUIDs can still do this; the firewall limit is the brake (I1).
- **G2 An answer could have been frozen at build time.** Routes are now explicitly dynamic (B2).
- **G3 A long outage would have been invisible,** because the plugin hides it by design. Added the admin notice (B3); since D23, the guide tells callers to alert an admin.
- **G4 Workspace lists were missed:** `auto-git` and `commit-drafting` name each project (I2).
- **G5 Vercel's login wall would have blocked WordPress on staging.** This happened to the affiliate app (`architecture/affiliate-staging-guide.md` §2). Added to S2.
- **G6 Production variables were being set during the staging stage,** against the release rules. Moved to P3.
- **G7 P2 pointed at a runbook whose nearby steps reset a database.** Replaced with the exact push command.
- **G8 The plan didn't say how PHP would run.** Docker (B3), now for the guide's examples.
- **G9 `stale-if-error` can't easily be tested.** Superseded by G30: it was removed. The plugin's last good copy is the safeguard that is tested.
- **G10 Only WordPress was covered for outages.** Other callers get a plain `503` and must handle it; say so in the API README.
- **G11 A public vendor directory is new exposure.** Some vendors may trade under a personal name. The user should confirm the vendor terms allow a public listing **before P3**. ⏸ **PARKED 2026-12-26 by the user as a follow-up:** "this is exclusive for now". Keys go only to known parties (the Ezzy website first), so production may go ahead without it. Unblock: before a key goes to an outside company, or before the website shows the vendor list to the public, confirm the vendor terms allow it.
- **G12 `.gitignore` had to come before the new folder.** Order fixed in stage 2.
- **G13 Still unproven:** the SQL has not been run. Stage 1 covers it.

Added with the access keys (2026-12-11):
- **G14 Old deployments would keep accepting removed keys,** because each keeps the variables it was built with. Closed by the host check (B4).
- **G15 A rollback brings removed keys back.** Warning added to B4.
- **G16 Keys alone wouldn't have controlled access,** because the new functions could be called on Supabase with Booker's public key. Closed by D6.
- **G17 If the key check didn't run on cached answers, anyone could read them.** Vercel documents that it does (F11). S4 must prove it; **if it fails, stop the release.**
- **G18 Changing the database secret has a short gap** where the API and the database disagree. Cached answers and the plugin's last good copy cover WordPress; other parties may see `503` until the redeploy finishes.


Added with Command key management (2026-12-17):
- **G19 The release order had to change:** the staging checks need a key, and keys now come from Command. Command now deploys before the checks (S3, S3b) and before WordPress (P3b).
- **G20 G14 and G15 are superseded:** every deployment checks the same table, so old deployments and rollbacks can't revive a key.
- **G21 Every request runs the key check,** so there is a small cost per request even when the answer is cached. Accepted at current volume (B4).
- **G22 Command's write route is the only way to create or revoke a key,** so it carries the root check, not the page. M1.2 tests it directly.
- **G23 Callers need to know how `/v1` changes and what `401` and `503` mean.** Added to the API README (I2).
- **G24 A `db reset` locally wipes the Vault secret and every local key.** Noted in RESUME HERE; re-create both after a reset.

Third review, of the 2026-12-17 revision (2026-12-20):
- **G25 The update guard blocked deleting users.** `on delete set null` is an update, so the guard refused it, and Command's user delete (`command/app/api/users/route.ts:231`) would have failed for anyone who made or revoked a key. Reproduced on session-only local tables; the narrower guard passed and still refused un-revoking. Test cases added (B1).
- **G26 A wrong database secret looked like a bad key.** Both gave `NULL`, so every caller would have got `401`. The lookup now has three distinct answers (B1, B4, M1.6).
- **G27 The API was tested before a key could exist.** Command's tab moved ahead of it (Execution order).
- **G28 The migration number was older than the newest migration.** Renumbered to `20261220000001`.
- **G29 S4 still expected `404` on `*.vercel.app`** after the host check was dropped. Corrected.
- **G30 The 24-hour outage promise was false.** The key check needs Supabase, so cached answers stop about a minute into an outage. `stale-if-error` removed and F6 corrected; the plugin's last good copy covers WordPress.
- **G31 Made-up keys could push valid ones out of memory.** Only valid keys are remembered (B4).
- **G32 Timeouts didn't fit:** the plugin gave up at 3 seconds while the API could take 10. Now 2 seconds per database call and 5 in the plugin.
- **G33 Promoting Command could release unrelated work.** Parity check added (S3, P1).
- **G34 Replacing a key had no steps** after the Command revision. Added (B4, I2).
- **G35 "Only the service reads the database secret" was wrong;** the key check needs it too. One shared file now reads it (B2).
- **G36 Stale wording:** function counts, "read-only functions" and decision dates corrected.

Plugin replaced by a guide (2026-12-20, D23):
- **G37 Without our plugin, the safeguards were the site's job.** The last good copy, the 60-second back-off, escaping, the `401` and 24-hour alerts and keeping the key out of the database are now rules in the guide, each shown in the examples (B3).
- **G38 Untested sample code would teach mistakes.** The examples are real files, run against the local API and staging (B3, S7), not snippets pasted into prose.
- **G39 The plan can't promise what the website shows.** P5 now ends at handing over the guide and key; the site's own build and release are its developer's.

## Verification
- **Machine:** SQL test (B1); `tsc --noEmit`, lint, build and unit tests (B2, B4, and in `command/` for B5); `check.php` on the guide's examples in Docker (B3).
- **Needs local runtime:** M1 (Command tab, roles, revocation timing).
- **Needs staging:** CDN caching, the key check on cached answers, tag clearing, the firewall and the guide's examples against the hosted API (S7). `next dev` can't show any of these.

## Docs
**Docs:** `api/README.md`, `api/AGENTS.md`, `api/CLAUDE.md`, `api/docs/php-guide.md`, `api/docs/examples/` (three files), `command/README.md`, `architecture/overview.md`, `architecture/portals.md`, `architecture/auth-and-roles.md`, `architecture/schema.md`, `architecture/production-env-checklist.md`, `.claude/skills/core-rules/SKILL.md`, `.claude/skills/auto-git/` and `.claude/skills/commit-drafting/` (with their `.codex/` copies), root `.gitignore`. Checked at close 2026-12-27: no doc still calls the API unreleased; the production address reads `ezzyapi.ezzy.ph` everywhere except the comments inside the applied migrations, which stay as written.
