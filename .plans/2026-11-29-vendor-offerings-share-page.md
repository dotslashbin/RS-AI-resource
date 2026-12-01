# Vendor offerings share page (Booker + Vendor)

**Date:** 2026-11-29
**App / scope:** `booker/`, `vendor/`, `backbone/` (one additive RPC). ⚠️ **Cross-app** (approval gate). No `command/`, `affiliate/` or mobile change.
**Status:** COMPLETE (2026-12-01) — built, tested locally (M1 17/17), on staging (M2 11/13 + re-check 9/9) and in production (P4 ✅). Parked with reasons: M2.3 (D11). Reported only, left open: F17, F21, F25–F27 — release: staging ✅ · production ✅ (2026-12-01)
**TAOCP:** none applicable. UI, RPC and routing work only. The one ordering choice (offerings by `code, id`, matching the signed-in catalogue) is a single SQL `order by`.

> One-line framing: a vendor shares one link, `/?vendor=<uuid>`, that opens a public Booker page listing their offerings. Tapping an offering reuses the existing shared-offering flow (`?offering=`), so sign-up, log-in and the return to booking are already built and tested.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend (plan-local):** B# = Blocker, I# = Important, D# = Decision, F# = Finding, R# = read-only pre-check, M# = manual test gate (M1 local, M2 staging; checks inside are M1.n / M2.n), S# / P# = staging / production release step. Cross-plan refs are qualified, e.g. "share plan B2" = `.plans/2026-11-19-offering-share-links.md`, "affiliate plan" = `.plans/2026-11-14-affiliate-data-layer.md`.

> **Out of scope:** vendor slugs or vanity URLs, schedules, slots or availability for signed-out visitors, an "unbookable" marker on the public page, per-page link previews (the share plan's D12 still applies), a share button on the Offerings page, mobile apps, a "back to vendor" button on `PublicOfferingPage` (browser Back covers it), and releasing anything affiliate-facing.

---

## ▶ RESUME HERE (closed 2026-12-01)
- **Shipped:** production 2026-12-01: 11 migrations (the 9 affiliate ones, `20261129000001`, `20261130000001`; 102/102), Booker 0.34.0 (public vendor page), Vendor 0.64.0 ("Share your offerings" card + D10's referral lookup). R1 done ("Affiliate Code Changed" off in production).
- **Commits:** backbone `9da1b31`; booker `f2eb016`, `53abbd6` (release `2f22203`); vendor `ef09725`, `60ffd33` (release `7836e47`); root `1c7544f`, `65d27d8`, `6adbefa`, `7525832`, plus the uncommitted close-out (plan, index, architecture docs).
- **Parked:** M2.3 (vendor-switch check on staging: no account with two KYC-approved vendors; passed locally, D11).
- **Handed off / decided (2026-12-01, the user):** re-enabling "Affiliate Code Changed" belongs to the affiliate launch plan, not this one (the reminder is in `.plans/2026-11-14-affiliate-data-layer.md`'s dated note). Staging test data (M2.13, F31) is **kept** on purpose; no clean-up planned. Also left to the user: the affiliate data-layer plan's P-row markers.
- **Reported, not fixed:** F17 (booker lint baseline 18), F21 (vendor date test fails on the 30th of 30-day months), F25 (local shared cookies), F26 (dev service worker serves stale JS), F27 (vendor top bar squeezes the title at 390px).

---

## BLOCKERS

### B1 — Public list RPC `get_public_vendor_offerings`  ✅ DONE (local) 2026-11-29  (approval gate: schema — approved 2026-11-29)
<!-- ✅ (2026-11-29, stage 2) Applied locally by the user (schema_migrations has 20261129000001; function present). `public_vendor_offerings_rpc_test.sql` 7/7 PASS; `public_offering_rpc_test.sql` 6/6 PASS after the affiliate set (closes share plan F15); nothing persisted (SQL check). Staging and production: S1 / P2. -->
<!-- 🔄 (2026-11-29, stage 1) Written, NOT applied anywhere: `backbone/supabase/migrations/20261129000001_public_vendor_offerings_rpc.sql` (the SQL drafted below, plus a header comment) and `backbone/supabase/tests/public_vendor_offerings_rpc_test.sql` (7 cases: the 8 listed below, with "non-active" and "inactive vendor" merged into one pending_activation case, because vendors.status is guarded by a trigger; the empty case switches the seed vendor's offerings off inside the rolled-back transaction). Not run: neither file has touched a database. Not ✅ until you apply it locally and the test passes (stage 2). -->
**File:** new `backbone/supabase/migrations/20261129000001_public_vendor_offerings_rpc.sql`. Its version sorts after `20261127000001`, the newest migration on staging (F6).
**Gap:** signed-out visitors (`anon`) have no table grants (`20260620000001_api_role_grants.sql`). `get_public_offering` (`20261117000001_public_offering_rpc.sql`) returns one offering by id, and a visitor has no way to get the ids. No public function lists a vendor's offerings (`get_popular_offerings` and `get_unbookable_offerings` are `authenticated` only: `20261016000001:190`, `20261004000002:87`).
**Exact change (draft):**
```sql
-- Plan: .plans/2026-11-29-vendor-offerings-share-page.md (B1; D3, D4, D7)
-- Public fields of an active vendor and its active offerings, for the shared vendor link.
-- Same rule and same whitelist as get_public_offering (20261117000001), plus the
-- offering id (needed to open it) and one cover photo per offering.
create function public.get_public_vendor_offerings(p_vendor_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'vendor', jsonb_build_object(
      'name', v.name, 'city', v.city, 'province', v.province,
      'division', case when d.id is null then null
                       else jsonb_build_object('slug', d.slug, 'name', d.name) end),
    'offerings', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id',               o.id,
               'name',             o.name,
               'category',         o.category,
               'price',            o.price,
               'duration_minutes', o.duration_minutes,
               'duration_unit',    o.duration_unit,
               'cover', (select jsonb_build_object('storage_path', a.storage_path, 'title', a.title)
                         from   public.offering_attachments a
                         where  a.offering_id = o.id and a.kind = 'photo'
                           and  a.is_active and a.storage_path is not null
                         order  by a.sort_order, a.id
                         limit  1))
             order by o.code, o.id)
      from public.offerings o
      where o.vendor_id = v.id and o.is_active
    ), '[]'::jsonb)
  )
  from      public.vendors  v
  join      public.statuses s on s.id = v.status_id and s.name = 'active'
  left join public.divisions d on d.id = v.division_id
  where     v.id = p_vendor_id;
$$;

comment on function public.get_public_vendor_offerings(uuid) is
  'Public fields of an active vendor and its active offerings, for shared vendor links. NULL when the vendor is unknown or not active, alike (D7). security definer: anon has no table access; the whitelist in the body is the whole exposure.';

revoke all on function public.get_public_vendor_offerings(uuid) from public, anon, authenticated;
grant execute on function public.get_public_vendor_offerings(uuid) to anon, authenticated, service_role;
```
- **Excluded by construction:** `vendor_id`, `code`, `description`, `tagline`, `phone`, `email`, `address`, `operating_hours`, `fulfilment_pattern`, `requirements`, schedules, staff, documents, and every inactive offering or photo.
- **Why not RLS policies for `anon`:** this keeps the share plan's D2. The whitelist stays in one function, and no table is exposed more widely.

**Blast radius:**
- *Data:* read-only function. No rows written.
- *Lock / performance:* creating a function takes no table lock. Each call is one vendor lookup by primary key, its offerings via the `vendor_id` index, and one `limit 1` photo lookup per offering. Vendors hold tens of offerings, not thousands.
- *Downstream:* no existing caller. Booker gets one hand-written row type.
- *Reversibility:* `drop function public.get_public_vendor_offerings(uuid);`. Nothing depends on it.
- *Coupling:* independent of the affiliate set. It is `security definer`, so `20261118000006`'s vendor policy doesn't apply to it.

**Test:** new `backbone/supabase/tests/public_vendor_offerings_rpc_test.sql`, modelled on `public_offering_rpc_test.sql`. Rolled back, local only. Cases:
- grants and definer properties;
- anon is refused on the four tables;
- exact key whitelist at each level;
- inactive offerings and non-photo or inactive attachments are excluded;
- one cover only, chosen by `sort_order`;
- NULL for an unknown id, a non-active vendor and an inactive vendor;
- an active vendor with no active offerings returns `offerings: []`;
- `authenticated` can call it.

### B2 — Booker: public vendor page before the sign-in gate  ✅ DONE (local) 2026-11-29 — machine (stage 3) + M1.5–M1.10, M1.12–M1.16 ✅
<!-- 🔄 (2026-11-29, stage 3) Built: `PublicVendorOfferings` type (`lib/types.ts`); `getPublicVendorOfferings` (`services/offerings.service.ts`); `components/explore/PublicVendorPage/` (render-only `.tsx`; `usePublicVendorPage.ts` with keyed-result loading as in usePublicOfferingPage; `.module.css` holds one rule, `.invite`; the frame comes from PublicOfferingPage.module.css and the header, grid and empty line from VendorPage.module.css, F20 precedent; the bar has "Log in", which keeps `?vendor=` so login opens the vendor page); `OfferingResultCard` props narrowed with `Pick<>` (offering 5 fields, vendor 4, photo `url`); `useAppShell.ts`: one `search` snapshot feeds both parsers, `authView` is keyed to its URL (F11), `openPublicOffering` pushes `?offering=`; `AppShell.tsx`: offering branch, then vendor branch, then LoginPage.
  Deviation from the plan text (F22): after `pushState` the hook dispatches a custom `booker:locationchange` event that `subscribeToHistory` also listens to, not a synthetic `popstate`, because Next's App Router has its own `popstate` handler.
  Verified (machine): `tsc` exit 0; `npm run lint` 18 problems = baseline (F17 of the share plan), none new; `npm test` 368/368; Playwright full suite 224/224, exit 0 (216 before + 6 in new `public-vendor.spec.ts` + 2 in `photo-aspect.spec.ts`). Not yet verified: the live flows (M1). -->
<!-- 🔄 (2026-11-29, stage 1) Parser done: `booker/lib/sharedVendor.ts` (`parseSharedVendorId`, `SHARED_VENDOR_UNAVAILABLE`; uuid regex copied, `sharedOffering.ts` untouched) + `sharedVendor.test.ts` (6 cases incl. both parameters present). Verified (machine): booker `npm test` 368/368, exit 0; `npx tsc --noEmit` exit 0; eslint on both new files exit 0. The rest of B2 is stage 3. -->
**Files:**
- New `booker/lib/sharedVendor.ts` and `sharedVendor.test.ts`.
  - `parseSharedVendorId(search)` copies `lib/sharedOffering.ts`'s uuid check and returns null when the value is absent or malformed.
  - `SHARED_VENDOR_UNAVAILABLE = "This page is no longer available"` (D7).
  - The uuid regex is copied, not extracted: there are two callers in one app, and extracting would refactor working code. Exporting `UUID_RE` from `sharedOffering.ts` is also acceptable if it stays a one-line change.
- `booker/lib/types.ts`: `PublicVendorPage` type: vendor name, city, province, divisionSlug, divisionName, and offerings `{ id, name, category, price, durationMinutes, durationUnit, cover?: { url, title } }`.
- `booker/services/offerings.service.ts`: `getPublicVendorOfferings(vendorId)` beside `getPublicOffering` (`:236`). It uses the same `{ data | null, error }` contract and resolves photo paths with `publicUrl`.
- New component `booker/components/explore/PublicVendorPage/`:
  - `PublicVendorPage.tsx` renders only, with props `vendorId`, `onOpenOffering(id)` and `onLeave`.
  - `usePublicVendorPage.ts` owns the fetch, retry and the `ready | unavailable | error` status, deriving loading from a keyed result as `usePublicOfferingPage.ts` does.
  - `PublicVendorPage.module.css` holds only what `VendorPage.module.css` lacks. The header, meta and grid styles are imported from `VendorPage.module.css`; precedent is share plan F20.
  - Layout: the `VendorPage` header (initials, name, division · city · province), then "N services" and a grid of `OfferingResultCard`s.
  - The empty state reuses `VendorPage`'s existing line, "This vendor has nothing bookable right now." (`VendorPage.tsx`, empty branch).
  - The unavailable state reuses `PublicOfferingPage`'s message card, with D7's wording and a "Go to Ezzy Booker" button.
  - The error state is a "try again" card, as on `PublicOfferingPage`.
  - The address and contact block is not shown signed out.
- `booker/components/explore/OfferingResultCard/OfferingResultCard.tsx:10-13`: narrow the prop types to the fields the card reads: offering `name, price, durationMinutes, durationUnit, category`; vendor `name, city, divisionSlug, divisionName`, using `Pick<>`. This is a type-only change that lets the public data feed the existing card without fake fields. Existing callers still type-check (they pass the full types).
- `booker/components/layout/AppShell/useAppShell.ts`:
  - Read `sharedVendorId` beside `sharedOfferingId` (`:87`) through the same `useSyncExternalStore` snapshot.
  - Add `openPublicOffering(id)`. It calls `history.pushState({}, "", "/?offering=" + id)` and then dispatches a `popstate` event, because `subscribeToHistory` (`:36`) only hears `popstate`, which `pushState` does not fire. Browser Back then returns to `/?vendor=` natively.
- `booker/components/layout/AppShell/AppShell.tsx:179-190`, signed-out branch order:
  1. `sharedOfferingId` → `PublicOfferingPage`. The offering takes precedence, so a tap from the vendor page shows the existing offering page.
  2. else `sharedVendorId` and no `authView` → `PublicVendorPage`.
  3. else `LoginPage`.
- **`authView` is tied to the URL it was set on (F11).** Store it as `{ view, search }` and treat it as null whenever `search` differs from the current `location.search` snapshot. Back from the sign-up form to `/?vendor=` then shows the vendor page again, not a sign-up form under a vendor URL. It's derived during render, with no effect and no new lint problem. The existing `?offering=` behaviour is unchanged, because sign-up and log-in never change the URL.
**Signed-out journey (D5):** vendor page → tap an offering → `/?offering=<id>`, the existing `PublicOfferingPage` → "Sign up to book" or "Log in", both of which keep `?offering=` (share plan B2) → after auth, the existing `openSharedOffering` (`useAppShell.ts:679`) opens the offering's booking page. The vendor is preserved because the catalogue offering carries its `vendorId`.
**Component split:** `PublicVendorPage.tsx` renders only (no hooks or state); `usePublicVendorPage.ts` holds state, effects and handlers; styles live in `.module.css`. The `.tsx` has no inline `style`, apart from what `OfferingResultCard` already does.

### B3 — Booker: signed-in open of `/?vendor=`  ✅ DONE (local) 2026-11-29 — machine (stage 3) + M1.11, M1.12 ✅
<!-- 🔄 (2026-11-29) `openSharedVendor` in `useAppShell.ts` as specified (strip first; RPC and catalogue in parallel; error → toast; null → toast with SHARED_VENDOR_UNAVAILABLE; else select the vendor, go to "vendor", covers from the RPC ids); called from `afterLogin` after the `?offering=` check. Machine checks as B2. -->
**File:** `booker/components/layout/AppShell/useAppShell.ts`. In `afterLogin` (`:322-325`), add `else if (sharedVendorId) void openSharedVendor(id)` after the offering check, reading the id from `window.location.search` for the same closure reason the existing comment gives.
**`openSharedVendor(id)`:**
1. `replaceState` to `/` first, so the link is consumed once (share plan F6).
2. Run `getPublicVendorOfferings(id)` and `loadCatalogue()` in parallel (share plan F22).
3. On error: show "We couldn't open the shared page. Please try again." as a toast.
4. On null: show a toast with `SHARED_VENDOR_UNAVAILABLE` (D6, the same as share plan F18).
5. Otherwise: `setSelection({ offeringId: null, vendorId: id })` and `goPage("vendor")`. Fetch covers with `getCoverPhotos(<ids from the RPC result>)`, not from `catalogueRef`, which avoids share plan F21.
6. The existing `VendorPage` → `goOffering` → booking flow is unchanged.
**Edge:** if the vendor is active but missing from the signed-in catalogue (RLS disagreement), AppShell's existing fallback renders Explore. That's acceptable and matches the offering path.
**Access gate:** a signed-in non-booker is signed out by the existing gate (share plan F7) and then sees the public vendor page. Add this to verification.

### B4 — Vendor: "Share your offerings" card on Overview  ✅ DONE (local) 2026-11-29 — machine (stage 4) + M1.1–M1.4 ✅
<!-- 🔄 (2026-11-29, stage 4) Built: `components/dashboard/ShareOfferingsCard/` (render-only `.tsx`, which returns null when the hook gives no URL; `useShareOfferingsCard.ts` builds the URL with `bookerVendorUrl` (null for an empty vendorId) and shares via `shareLink` with the offering card's toasts; Tailwind only, `sp-card` + `btn-primary`, both buttons min 44px, stacked full-width below `sm`); rendered first in `DashboardPage.tsx`; gallery mode `shareofferings`; new `visual-tests/share-offerings.spec.ts` (light/dark × 1280/390: link, View target, 44px, no overflow; Share → clipboard → "Link copied").
  Verified (machine): `tsc` exit 0; `npm run lint` exit 0 (0/0); `npm test` 615/616 (F21 only); Playwright 224/225 with the new spec 5/5. The 1 failure is an artefact of the port (F23): pilot B3 counts any host other than `localhost:3100` as offsite, and all 14 requests it flagged were to the local server on :3110; none went to Supabase. The `dashboard` pilot baselines still pass, because that fixture passes an empty vendorId, so the card renders nothing. -->
<!-- 🔄 (2026-11-29, stage 1) Helpers done: `vendorShareUrl` in `vendor/lib/shareLink.ts` (vendor-only; the header now says so) and `bookerVendorUrl` in `vendor/lib/bookerLink.ts`, with 4 + 3 new test cases. Verified (machine): `npx tsc --noEmit` exit 0; `npm run lint` exit 0 (0/0 kept); `npm test` 615/616. The 1 failure is F21, pre-existing and date-dependent; it is in a file this plan doesn't touch. The card is stage 4. -->
**Files:**
- `vendor/lib/shareLink.ts:14`: add `vendorShareUrl(origin, vendorId)` → `${origin}/?vendor=<id>`, beside `offeringShareUrl`, plus cases in `vendor/lib/shareLink.test.ts`.
- `vendor/lib/bookerLink.ts`: add `bookerVendorUrl(vendorId)`, which returns null when `NEXT_PUBLIC_BOOKER_URL` is unset or invalid (same shape as `bookerOfferingUrl`), plus cases in `bookerLink.test.ts`.
- New `vendor/components/dashboard/ShareOfferingsCard/`:
  - `ShareOfferingsCard.tsx` renders only: title "Share your offerings", a short caption ("Anyone with this link can see your services on Ezzy Booker"), the URL shown truncated and selectable, a **View** link (`target="_blank" rel="noopener noreferrer"`) and a **Share** button.
  - On phones the Share button uses the share sheet; elsewhere it copies the link and shows a "Link copied" toast through the existing `shareLink(url, title, navigator)`.
  - The buttons are at least 44px tall.
  - `useShareOfferingsCard.ts` builds the URL from `vendorId`, holds the share handler and toasts on copied or failed, as `useOfferingsPage.ts:295-310` does.
  - Styling uses Tailwind utilities and the existing `db-card` pattern. A `.module.css` is added only if styling becomes non-trivial.
- `vendor/components/dashboard/DashboardPage/DashboardPage.tsx:43-46`: render `<ShareOfferingsCard vendorId={vendorId} />` above `DateRangeFilter`, only when `bookerVendorUrl(vendorId)` is non-null and `vendorId` is non-empty (the shell passes `selectedVendorId ?? ""`, `AppShell.tsx:179`). Overview is the first tab in the phone tab bar (`TabBar.tsx:16`), so the card is reachable in one tap on mobile.
**Why the link is always valid:** the dashboard opens only for an active, KYC-approved vendor (share plan F24a). If a vendor later goes inactive, the link shows D7's page.

---

## IMPORTANT

### I1 — Visual and theme coverage  ✅ DONE 2026-11-29 — booker `publicvendor` mode + `public-vendor.spec.ts` (6) + 2 photo-aspect cases; vendor `shareofferings` mode + `share-offerings.spec.ts` (5); all pass (see B2, B4)
- `booker/app/ui-gallery/page.tsx`: add a `publicvendor` mode next to `publicoffering` (`:781`) with ready, empty, unavailable and error fixtures.
- New `booker/visual-tests/public-vendor.spec.ts` covering:
  - ready, empty, unavailable, and error → retry recovers;
  - a phone-width layout with no horizontal overflow;
  - dark and light themes (booker defaults to dark).
- `booker/visual-tests/photo-aspect.spec.ts`: add a public-vendor case for the card covers (`booker/AGENTS.md` → Styling requires one per new photo surface).
- Vendor: one spec, or a case in an existing one, showing the card renders when the variable is set and is absent when unset, in light and dark (vendor defaults to the system theme).
- Read `.claude/skills/ux-design/SKILL.md` before stage 3. Read `.claude/skills/component-separation/SKILL.md` before creating each component.

### I2 — Docs  ✅ DONE 2026-12-01 — written; verified by re-reading each edit (docs only, nothing to run)
- `architecture/auth-and-roles.md`: the second anon RPC and its whitelist.
- `architecture/schema.md`: a migration history row.
- `architecture/portals.md`: Booker's public vendor page and Vendor's share card, plus the parity row.
- `booker/AGENTS.md` → Routing: the second URL parameter, `?vendor=`, its precedence after `?offering=`, and the `pushState` + `popstate` note.
- `vendor/AGENTS.md`: the share card.

---

## DECISIONS
All resolved 2026-11-29 by the user ("Accept all recommendations").
- **D1 Production push strategy → push all pending migrations together, the 9 affiliate migrations plus B1, with R1 done first.** Rejected: an earlier B1 version (staging already holds the affiliate set, so staging would need `--include-all` and production a folder without the affiliate files), and waiting for affiliates. Basis: F6–F9.
- **D2 Link → `/?vendor=<uuid>`.** No vendor slug exists, and adding one needs a migration, uniqueness and Command editing. Matches `?offering=` and `?division=`.
- **D3 Naming → the public page reuses the vendor page's look, headed by the vendor's name, with no "Vendor Offerings" title; the vendor action is "Share your offerings".**
- **D4 Which offerings → every active offering of an active vendor, with no unbookable marker.** This matches the signed-in `VendorPage` and `get_public_offering`. Fields: the share plan's D3 whitelist minus the description, plus the offering id and the first photo only (share plan F25 lesson). Vendor fields: name, city, province and division.
- **D5 Signed-out tap → the existing public offering page (`?offering=`)**, with "Sign up to book" or "Log in". Browser Back returns to the vendor page, and auth lands on the offering's booking page.
- **D6 Signed in → the existing `VendorPage`**, or a toast when the vendor is unavailable.
- **D7 Unknown or inactive vendor → one neutral "This page is no longer available" page with a link home. An active vendor with no active offerings → the header plus the empty line.** The vendor header is fine to show because active vendors are browsable by every booker.
- **D8 Vendor placement → a compact card at the top of Overview with View and Share/Copy, hidden when `NEXT_PUBLIC_BOOKER_URL` is unset.** Overview only.
- **D10 → (a) ship it** (resolved 2026-11-29, the user). The vendor release carries vendor 0.63.0's referral lookup (F13).** Vendor `develop` (`e41f828`) contains 0.63.0, whose only change is `lib/referralLookup.ts` calling `resolve_referral_code()` (affiliate plan V1). Production vendor hasn't had it (affiliate plan P4 is parked). Options:
  - **(a) Ship it with this release (recommended).** The DB push (P2) comes first and creates `resolve_referral_code`, so the affiliate plan's ⛔ state ("new vendor, no M2") can't happen. Old referral codes start crediting the right affiliate, which also makes F8's email text true once P3 is done. It's backend attribution for the referral feature that's already live, not an affiliate-facing screen. Effect on the affiliate plan: its P4 (vendor Promote) is done by this plan; record that there.
  - (b) Build the vendor release from a branch with V1 reverted. More work, and it only defers the same change.
- **D11 Staging gate → "staging is green" with M2.1 and M2.3 parked** (the user, 2026-11-29). M2.1 (the native share sheet on a real phone) was covered by the copy path on staging and locally. M2.3 (vendor switch) can't run on staging (no account with two KYC-approved vendors) and passed locally (M1.3). Production may proceed.
- **D9 No separate design preview** (an implementation choice, made under D3): the page is the existing `VendorPage` header and `OfferingResultCard` grid with its private block removed, so the stage 3 screenshots in both themes stand in for a preview. If you want a static preview first (`.claude/skills/design-preview/SKILL.md`), say so before stage 3.

## FINDINGS
- **F1 [code]** Booker has no URL routing. The "booking route" is the in-app offering page (`AppShell.tsx:273`), and the vendor page is in-app `VendorPage` (`AppShell.tsx:291`, `useAppShell.ts:699`). Only `?offering=` is read today (`booker/AGENTS.md:64`).
- **F2 [code]** The signed-out return path already exists and is tested: `PublicOfferingPage` → `showSignUp` / `showLogIn` keep `?offering=` → `afterLogin` → `openSharedOffering` (`useAppShell.ts:322-325, 679-695`). Registration signs the user in on the same tab with `email_confirm: true` and records legal acceptance during sign-up (`useLoginPage.ts:148`; share plan F8). There is no other onboarding step between auth and the app.
- **F3 [code]** Visibility rule for bookers is an active offering of an active vendor (catalogue `.eq("is_active", true)` + `vendors!inner` under RLS, `offerings.service.ts:64-80`, ordered `code, id`). Unbookable (no future schedule) is a separate, invoker-rights RPC, and Explore marks those offerings; `VendorPage` doesn't. Resolved by D4.
- **F4 [code]** `OfferingResultCard` reads only 5 offering and 4 vendor fields (`OfferingResultCard.tsx:28-100`), so narrowing its prop types (B2) is enough to reuse it.
- **F5 [code]** `subscribeToHistory` listens to `popstate` only (`useAppShell.ts:36-39`). `pushState` doesn't fire it, so B2 dispatches one itself.
- **F6 [run, read-only, 2026-11-29]** Migration state:
  - Staging (`migration list --remote`): every local file through `20261127000001` is applied.
  - Production (`backbone/scripts/migration-status.sh prod`): missing exactly `20261118000001`–`06`, `20261121000001`, `20261123000001` and `20261127000001`.
  - `backbone` is on `develop` at `c680dda`, with the affiliate branch merged.
- **F7 [code] The affiliate migrations are dark in production on their own.**
  - The commission trigger `bookings_sync_affiliate_commission` is `security definer` and returns early while `affiliate_tax_percent` is null (`20261118000004:600-606`). Withdrawals need the minimum, which is unset.
  - The `affiliate` portal row exists but can't be granted from production Command (affiliate plan F5), and no affiliate app is deployed.
  - `20261118000006` limits reading other vendors to users with the booker portal. The affiliate plan's R3 audit found no real reader that loses access, and staging has run it since 2026-11-24.
  - `20261123000001` swaps a check constraint on an empty table.
  - The affiliate plan's safe-pause table marks "migrations applied, old vendor build" as ✅.
  - Not verified: which Command build production runs. Assumed to be the pre-affiliate one.
- **F8 [code] One user-visible side effect in production.** `affiliate_referral_code_record` (`20261118000002:170-210`) notifies an affiliate when their code changes. The type `affiliate_referral_code_changed` is enabled by default (`notification_type_settings.is_enabled default true`, `20260525000001:24`), and the affiliate portal's email switch is inserted as on (`20261118000001:31`). The text says the old code "still credits you", which is false in production until vendor 0.63 (affiliate plan V1, `resolve_referral_code`) is promoted. Mitigated by R1.
- **F9 [code]** Push timing: `20261118000004` creates a trigger on `bookings`, which briefly queues booking writes. Push outside a busy hour. Never set the affiliate tax rate in production: the first save stamps `affiliate_commission_live_from`, and it can't be undone (`20261118000001:63-84`).
- **Gap review, 2026-11-29** (plan-authoring flow steps 2–4, reading the code at each cited line):
- **F11 Fixed in the plan: the sign-up form stuck across browser Back.** [code] `authView` is plain state (`useAppShell.ts:90`) and both public branches require `!authView` (`AppShell.tsx:181`). Sequence: vendor page → offering (pushed `?offering=`) → "Sign up to book" → Back. The URL returns to `/?vendor=`, but the form would stay up. B2 now ties `authView` to its URL.
- **F12 Accepted, not fixed: after login, Back can land on a stale `/?vendor=` URL.** `openSharedOffering` replaces only the current history entry (`useAppShell.ts:680`), so the earlier `/?vendor=` entry remains. Back from the booking page changes the URL but not the screen; a refresh then opens that vendor page. Harmless, and history entries can't be deleted. Recorded in M1.9 so it's seen, not discovered.
- **F13 The vendor release ships vendor 0.63.0 (affiliate plan V1).** [run] `git diff --stat version-0.62.1 version-0.63.0`: only `lib/referralLookup.ts` (+ test, version bump). `develop` = `e41f828`, which merges 0.63.0. Booker `develop` holds only released work up to v0.33.2 (`git merge-base --is-ancestor v0.33.2 develop`). → D10.
- **F14 Fixed in the plan: the production check must not create accounts.** P4 originally said "one sign-up/log-in return". The sign-up return is tested on staging (M2); production uses **log-in** with an existing test booker account only.
- **F15 Staging needs test data made through the apps** (the user's preference, affiliate plan L1). The data M2 needs is listed in M2's prerequisites.
- **F16 Type detail for B2.** `CatalogueVendor.divisionSlug` is `string | null` and `divisionName` is `string` (`booker/lib/types.ts:194-195`). Map the RPC's `division: null` to `divisionSlug: null`, `divisionName: ""`, as `getPublicOffering` does (`offerings.service.ts:250-251`).
- **F17 Members of more than one vendor.** The card takes `selectedVendorId` (`vendor/components/layout/AppShell/AppShell.tsx:179`). Switching vendor must change the link (M1.3, M2.3).
- **F18 Production app versions are not recorded anywhere I can read.** P1 now writes down the booker and vendor deployments currently live in production, so P3's change is known and can be rolled back.
- **F19 Checked, not a gap: enumeration.** The RPC returns nothing a signed-in booker can't already see, the offering ids it returns are already public through offering links, and vendor uuids can't be guessed.
- **F20 Checked, not a gap:** `getCoverPhotos(offeringIds)` exists (`booker/services/offeringPhotos.service.ts:64`) for B3. Booker's service worker never caches RPC calls or navigations stale (share plan F24b).
- **F21 Pre-existing, reported only: vendor `lib/dashboardRange.test.ts` fails on the last day of a 30-day month.** [run 2026-11-29, 2026-11-30 05:37 in Manila] `✖ recognises each preset's own range` — `last30 did not round-trip`, actual `'month'`. On Nov 30, "last 30 days" (Nov 1–30) is the same range as "This month", so the range is recognised as `month`. The test imports only `dashboardRange.ts` and `utils.ts`, not anything this plan changed. It should pass again on Dec 1. Fixing it is out of scope; the status is left to you.
- **F22 Build-time choice (stage 3): custom event, not a synthetic `popstate`.** [code] Next 16's App Router listens to `popstate` itself, so firing a fake one could make the router act. `subscribeToHistory` (`useAppShell.ts`) now also listens to `booker:locationchange`, which only `openPublicOffering` dispatches. Real Back/Forward still arrive as native `popstate`, which both Next and the store hear.
- **F23 Test environment, 2026-11-29: :3100 was held by an unrelated process** (`pixel-agents`, started from another project). I didn't stop it. Vendor's Playwright ran through a temporary wrapper config in the session scratchpad (`vendor-pw.config.ts`: same config, port 3110, absolute `testDir` and `stylePath`); nothing in `vendor/` changed. Pilot B3 hardcodes `localhost:3100`, so it fails under the wrapper only. Re-run the vendor suite on :3100 once the port is free, to see B3 pass there.
- **F24 Local `.env.local` points vendor at `http://localhost:3001` for Booker** (the card showed that origin in the gallery). Booker's dev port is 3200. M1 starts vendor with `NEXT_PUBLIC_BOOKER_URL=http://localhost:3200` on the command line, as the share plan did; the file was not edited.
- **F25 Local only, not a bug: on `localhost`, opening Booker signs a vendor-only user out of Vendor.** [run, M1.2/M1.15] All local apps share `localhost` cookies, so Booker's access gate (share plan F7) clears the same Supabase session Vendor uses. In production, Vendor and Booker are on different hosts with separate cookies, so it can't happen there. Worth knowing when testing locally: use separate browser profiles per app.
- **F26 Local tooling, corrected 2026-11-29: Vendor's service worker serves dev JS cache-first.** [code `vendor/public/sw.js:44-62`, run M1.4] It caches every `/_next/static/` request cache-first, on the assumption that the names are fingerprinted. That holds in production builds, where file names carry a content hash, so a deploy loads new files. It doesn't hold in `next dev` (`chunks/app/page.js` keeps its name), so a browser profile that visited before keeps old JS across rebuilds and env changes. My first guess, the webpack cache, was wrong: the fresh build already had the empty value. Local workaround: unregister the service worker or use a fresh browser profile. Not a production bug, and not caused by this plan.
- **F27 Pre-existing, cosmetic, reported only: at 390px the Vendor top bar squeezes the page title** when the "1 pending" pill shows (`m1_2a-phone-final.png`: "Dashboard" is cut to "I"). Not caused by this plan.
- **F28 Staging run, 2026-11-29: sign-in blocked, then allowed.** The first attempt to sign in to staging as the seed users was refused by Claude Code's permission check. At your request I added `Bash(node .claude/skills/sim-manual-test/scripts/cdp-step.cjs:*)` to `.claude/settings.local.json` (gitignored), and the run continued. Also: dante's vendor (Summit) has no KYC on staging, so jose (Citywide, KYC-approved) was used for the Vendor rows. Screenshots now live in `.sim-manual-test/shots-m2/` (ignored via `.git/info/exclude`); the session scratchpad that held the M1 and first M2 screenshots was cleared.
- **F29 ⚠️ An untested affiliate migration now sits in the folder P2 pushes from (checked 2026-12-01, read-only).** `backbone/supabase/migrations/20261130000001_affiliate_self_signup.sql` is untracked on `feature/share_offering_list` (plan `.plans/2026-11-30-affiliate-signup-and-guides.md`). It is **not on staging** (`migration-status.sh staging` lists it as missing), and its §5 replaces a trigger function body. `db push` applies every pending file in the folder, so a plain `db push --remote=<prod-ref>` would send **11** migrations to production, one of them never tested on staging. Before P2, take that file out of the folder (or push from a checkout without it), confirm that the dry run lists **exactly 10**, push, then put the file back. Its version is newer than `20261129000001`, so it can follow in its own plan later with no `--include-all`. The tested app builds are unaffected: Booker `release/version-0.34.0` and Vendor `release/version-0.64.0` were deployed to staging before it existed.
- **D12 Production go-ahead** (the user, 2026-12-01): "All the staging tests are good, we are good to push things into production." Production proceeds under D11's parking of M2.1 and M2.3, with F29's exclusion.
- **F30 P2 on hold (the user, 2026-12-01):** `20261130000001_affiliate_self_signup.sql` goes to staging first, under the affiliate sign-up plan, and gets tested there. Open: does production then take 10 migrations (F29's exclusion) or all 11? Taking 11 means production also gets the self-sign-up change, so it must be shown safe while affiliates stay unreleased (its §5 replaces a trigger function body). That's for the affiliate plan to settle. This plan's builds don't depend on it.
- **F31 Staging re-check before production, 2026-12-01: 9/9 ✅** (🤖, `/sim-manual-test` in instructions mode, staging approved by the user for this run; screenshots in `.sim-manual-test/shots-m3/`). Staging at 102/102 migrations (incl. `20261130000001`), Booker v0.34.0, Vendor v0.64.0.
  T.1 Vendor card as jose: link and clipboard = staging Booker `?vendor=…0001`, 44px buttons at 390px, View opens the public page (17 services).
  T.2 Signed-out page for two vendors: 17 and 8 services = active rows in SQL; dark and light, 1280 and 390; nothing private; no overflow.
  T.3 Tap → `?offering=`; Back → vendor page; Back from the sign-up form → vendor page.
  T.4 Sign-up `m3-test-1@example.com` → the same offering's booking page; SQL: 3 `booker_signup` legal acceptances, so the widened constraint from `20261130000001` §2 accepts booker sign-ups.
  T.5 liza: log in from the public offering → same offering; refresh → Home.
  T.6 Signed in: vendor link → VendorPage → offering.
  T.7 Unknown id → unavailable; empty vendor → "nothing bookable"; malformed → login page.
  T.8 Existing `?offering=` link signed out; Explore → slot → wizard step 1 (stopped; 0 bookings in the hour).
  T.9 SQL: anon has no SELECT on the four tables; EXECUTE on the function; function source unchanged (`07b355d3…`).
  Test data left: booker `m3-test-1@example.com` (plus M2.13's list).
- **F32 `20261130000001_affiliate_self_signup` reviewed for production, 2026-12-01: safe while affiliates are unreleased.** [code, read in full] It's now committed on this branch (`2f02dda`) and applied and tested on staging, so P2 pushes **11** migrations, superseding F29's exclusion. §1 and §2 replace three CHECK constraints with strict supersets: the revalidation can't fail, and it scans `affiliate_referral_codes`, `affiliate_referral_code_changes` and `legal_acceptances` under a brief lock (all small). §3 adds an unused notification type. §4 `affiliate_signup_create()` is service-role only, called only by the unreleased affiliate app's route. §5 `affiliate_referral_code_record()` behaves exactly as before unless a code has source 'signup', which can't exist in production until the affiliate app ships. Order: it needs `20261118000002`, which runs earlier in the same push.
- **F10** The skill `/grill-me` is a redirect stub (`.claude/skills/grill-me/SKILL.md`) that says to call `grilling`, which ran. `taocp-engineering` found no algorithmic core.

## Read-only pre-checks
### R1 — Silence the code-change notification in production, straight after P2  ✅ DONE 2026-12-01 👤 — switched off by the user; verified read-only (`is_enabled` false)
**Where (verified 2026-12-01 [code]):** production Command → **Settings → Notifications** tab → "Notification Settings" list → **Affiliate Code Changed** → switch off. The list reads every row of `notification_type_settings` (`services/notifications-admin.service.ts`, `select *`), so the pre-affiliate Command builds (e.g. v0.34.0) show the row the migration added. No affiliate release of Command is needed. Optional extra: the same page's "Email Delivery" list shows a raw `affiliate` row, the affiliate portal's email master switch. Switching it off stops every affiliate email, so it must be switched back on when affiliates launch.
In production Command → notification settings, switch off **"Affiliate Code Changed"** (`affiliate_referral_code_changed`). The row only exists after the push, so the order is:
- either push and switch it off immediately, before anyone edits an affiliate code;
- or agree not to edit affiliate codes in production Command until vendor 0.63 ships.
The type must be off, or code edits paused, before P2 completes. Re-enable it when the affiliate release (affiliate plan P1–P5) happens.

---

## MANUAL TESTS

### M1 — Local manual test, before anything goes to staging  ✅ DONE 2026-11-29 — 17/17 (M1.4 rerun the same day); signed off by the user 2026-11-29. The staging gate is open
**When:** after stages 3–4 pass their machine checks. ⛔ **Nothing is pushed to staging until every M1 check passes, or you accept a failure in writing here with a date.**
**How:**
- 🤖 I drive a visible browser on the WSLg desktop with `/sim-manual-test` (plan mode, this plan, stage M1). I screenshot each step and back the results with read-only SQL.
- 👤 You spot-check whatever you like. Your sign-off is what closes M1.
- Setup: local stack, booker dev on :3200, vendor dev on :3100 with `NEXT_PUBLIC_BOOKER_URL=http://localhost:3200`. Stop your own :3000 server first if Playwright needs the port.
- Test data:
  - Seed vendor `dante`, whose active offerings include one with photos.
  - One of its offerings switched inactive through the Vendor UI, then switched back afterwards. Recheck the DB.
  - The seed booker account for log-in.
  - A throwaway email for sign-up.
  - An unknown uuid.
  - A non-active seed vendor if one exists. Otherwise the B1 SQL test covers the inactive-vendor case.

| # | Check | Pass when |
|---|---|---|
| M1.1 | Vendor Overview, desktop | "Share your offerings" card sits above the date filter; the link shows the vendor's id on the booker origin |
| M1.2 | Vendor Overview, phone width (390px) | Card visible without scrolling past other widgets; buttons ≥44px; no horizontal overflow; Share copies the link and shows "Link copied"; View opens a new tab |
| M1.3 | Switch vendor (a member of two vendors) | The link changes to the other vendor's id |
| M1.4 | Restart vendor without `NEXT_PUBLIC_BOOKER_URL` | No card; Overview otherwise unchanged |
| M1.5 | Open the link signed out, desktop and phone, dark and light | Header (initials, name, division · city · province), "N services", cards with covers. No address, phone or hours. Count matches the active offerings in the DB. The inactive offering is absent |
| M1.6 | Refresh on the public vendor page | Same page |
| M1.7 | Tap an offering | URL becomes `/?offering=<id>`; the existing public offering page shows; browser Back returns to the vendor page |
| M1.8 | Offering → "Sign up to book" → Back | Vendor page again, not the sign-up form (F11) |
| M1.9 | Offering → "Sign up to book" → register with the throwaway email | Lands on that offering's booking page; the vendor is right. Then press Back once and note the result (F12, expected: URL changes, screen doesn't) |
| M1.10 | Same with "Log in" and the seed booker | Lands on that offering's booking page; a refresh lands on Home |
| M1.11 | Open the vendor link already signed in | `VendorPage` for that vendor → tap an offering → booking page; the URL is stripped |
| M1.12 | Unknown uuid, signed out / signed in | "This page is no longer available" with "Go to Ezzy Booker" → login page / a toast on Home |
| M1.13 | Malformed id (`/?vendor=abc`) | Plain login page; no RPC call in the network log |
| M1.14 | Vendor with no active offerings (switch all off, then restore) | Header plus "This vendor has nothing bookable right now." |
| M1.15 | A vendor-only account opens the link | Signed out by the access gate, then sees the public vendor page |
| M1.16 | Regression | An existing `?offering=` link still works signed out and signed in; Explore → vendor → offering → booking still works; dashboard widgets unchanged |
| M1.17 | Clean-up | Offerings restored to their starting state (SQL check); throwaway account noted for deletion |

**Record:** pass/fail per row with date and screenshot paths, written into this item.

**M1 results — 2026-11-29.** Run by 🤖 with `/sim-manual-test`: a visible Chromium on WSLg over CDP (:9222), Booker dev :3200, Vendor dev :3110 (F23) with `NEXT_PUBLIC_BOOKER_URL=http://localhost:3200` on the command line, local Supabase. Signed in with local seed accounts, at your choice. Screenshots in `/tmp/claude-1000/-home-joshua-RS/c9c60f40-e638-4340-92c7-33735fcacaee/scratchpad/shots/`.

| # | Result | Evidence |
|---|---|---|
| M1.1 | ✅ | dante → Overview: card above the period filter; link `http://localhost:3200/?vendor=…0003` (`m1_1-desktop.png`). An existing "Complete your account" modal had to be closed first (pre-existing, seed has no payout details) |
| M1.2 | ✅ | 390px: card at y=157 (first block), View and Share both 44px high, no horizontal overflow (`m1_2a-phone-final.png`); no `navigator.share` on Linux, so Share copied the link; toast "Link copied…", clipboard = the link (`m1_2b-copied.png`); View opened a new tab on the public page, 11 services (`m1_2c-view-tab.png`) |
| M1.3 | ✅ | maria (3 vendors): picker → Citywide `…0001`; picker again → Harbor `…0002` (`m1_3b-citywide.png`, `m1_3c-harbor.png`) |
| M1.4 | ✅ | Rerun 2026-11-29 at your request. Moved `vendor/.next` into the scratchpad (no `trash` command here), restarted Vendor on :3110 with `NEXT_PUBLIC_BOOKER_URL=` (empty; the fresh build inlines `parseBookerOrigin("")`). The first attempts still showed the card because the test browser's **service worker** served the old JS chunk (F26, corrected). After unregistering it and clearing its `offline-v2` cache: no card; Period, Operations, Earnings and Pending Approvals unchanged (`m1_4d-unset.png`) |
| M1.5 | ✅ | Signed out: "10 services", 10 cards = 10 active in SQL; PL90M (switched off by SQL for the run, see note) absent; no directions/call/back controls; RPC 200 ×6; dark and light, 1280 and 390, no overflow (`m1_5a`…`m1_5d`) |
| M1.6 | ✅ | Reloads during M1.5 kept the page each time |
| M1.7 | ✅ | Tap Court Rental → `/?offering=2c00…`, public offering page with "Sign up to book"; Back → `/?vendor=…0003`, vendor page (`m1_7a`, `m1_7b`) |
| M1.8 | ✅ | Offering → Sign up → form; Back → `/?vendor=`, vendor page shown, form gone (F11 fix) (`m1_8a`, `m1_8b`) |
| M1.9 | ✅ | Registered `m1-test-1@example.com` → landed on Court Rental's booking page (open times, address) at `/` (`m1_9b-after-register.png`); SQL: booker portal, 3 legal acceptances. One Back → URL `/?vendor=…`, screen unchanged (F12, as expected) |
| M1.10 | ✅ | Signed out → vendor page → Court Rental → "Already have an account? Log in" → liza → Court Rental booking page at `/`; refresh → Home (`m1_10a`, `m1_10b`) |
| M1.11 | ✅ | liza opens `/?vendor=…0003` → signed-in VendorPage (Get directions shown), URL stripped to `/`; tap → Court Rental with open times (`m1_11a`, `m1_11b`) |
| M1.12 | ✅ | Signed in, unknown uuid → toast "This page is no longer available." on Home (`m1_12a`); signed out: unknown uuid and the pending "L3 Test Vendor" → unavailable page (`m1_12b-…`); "Go to Ezzy booker" → login (`m1_12c`) |
| M1.13 | ✅ | `/?vendor=abc` → login page; 0 RPC requests (`m1_13-malformed.png`) |
| M1.14 | ✅ | Loop Mobility's 2 offerings switched off by SQL → header, "0 services", "This vendor has nothing bookable right now." (`m1_14-empty.png`); restored, SQL 2 active |
| M1.15 | ✅ | jose (vendor only) signed in on Vendor; opening the link on Booker: the access gate cleared the shared session (sb- cookies 1 → 0) and the public vendor page showed (`m1_15-vendor-only.png`). The same thing happened incidentally to dante in M1.2 (F25) |
| M1.16 | ✅ | `?offering=` link signed out → public page; signed in → offering page; Explore → Court Rental → "All 9 services" → Citywide → Court Rental → "Book this slot" → wizard step 1 (`m1_16d-booking.png`). Stopped there; SQL: 0 bookings created in the last hour |
| M1.17 | ✅ | PL90M restored (Summit 11 active), Loop 2 active; servers :3110 (pid 84541), :3200 (80318) and browser :9222 (80744) stopped, ports free; :3100 (`pixel-agents`, not mine) left running; dev logs have no 5xx |

**Deviations from the written setup:** the inactive-offering and empty-vendor states were made with a reversible SQL `update offerings set is_active` (snapshot taken; offerings' only trigger is `updated_at`), not through the Vendor UI. The empty case used Loop Mobility (2 offerings), not dante (11). Vendor ran on :3110, not :3100 (F23).
**Cache:** the original `vendor/.next` (639 MB) is at `/tmp/claude-1000/-home-joshua-RS/c9c60f40-e638-4340-92c7-33735fcacaee/scratchpad/vendor-next-backup`; a fresh `vendor/.next` (113 MB, rebuilt by the M1.4 rerun) is in its place. Both are regenerable; delete the backup when you like.
**Test data left:** auth user `m1-test-1@example.com` (id `fbbb02a3-2ea1-4eb2-9051-415ca2600ab1`, booker portal, 3 legal acceptances). Delete it when convenient; I didn't. `updated_at` moved on the 3 offerings that were toggled and restored (PL90M, SCOOT, VAN8). Nothing else changed.

### M2 — Staging manual test, before production  ✅ DONE 2026-11-29 — 11/13 ✅; M2.1 (real phone share sheet) and M2.3 (vendor switch) ⏸ PARKED by the user's dated decision (D11). "Staging is green": the user, 2026-11-29
**When:** after S1–S2. ⛔ **No production step (P1–P4) starts until every M2 check passes and you write "staging is green", or you make a dated decision here to go ahead with a named check parked.**
**How:**
- 👤 You run it: staging can't be driven by `/sim-manual-test`, which is local only.
- Use a real phone (Android and/or iPhone) plus a desktop browser.
- 🤖 I run the read-only SQL checks (`npx supabase db query --remote --read-only`) and compare the counts.
- **Prerequisites (made through the apps, F15):**
  - A staging test vendor that is active and KYC-approved, with ≥2 active offerings, one with photos, plus one offering switched inactive.
  - A second test vendor with no active offerings, or switch all off temporarily.
  - An existing staging booker account.
  - A fresh email for the sign-up row. Staging sends every email to `cto@ezzy.ph`, and sign-up is auto-confirmed.

| # | Check | Pass when |
|---|---|---|
| M2.1 | Staging vendor Overview on the phone | Card visible; **Share opens the phone's share sheet**; sending the link to yourself (Messenger/Viber) works | 🔄 2026-11-29 (🤖, signed in as jose, after the permission rule): Vendor v0.64.0, 390px emulated: card is the first block (y=157), View and Share 44px, no overflow; Share copied the link + toast (`m2_1a`, `m2_1b`). ⏸ **Real phone share sheet still yours**: headless Chromium has no `navigator.share` ⏸ PARKED 2026-11-29 (D11): native share sheet unchecked on a real device; the copy path passed on staging and locally. Unblock: open Share on a phone against production at P4, or any time Unblock met 2026-12-01: the user checked the share sheet on a phone in production (P4.9) |
| M2.2 | The link host | It is **staging** booker, not production or localhost | ✅ 2026-11-29: link and clipboard = `https://staging-booker.ezzy.ph/?vendor=10000000-…-0001` (staging Booker, not production or localhost) |
| M2.3 | Vendor switch (if any account has two vendors) | Link follows the vendor | ⏸ 2026-11-29: not runnable on staging. maria belongs to 3 vendors, but only Citywide is KYC-approved, so her picker offers one; no seed account has two usable vendors. Covered locally (M1.3). Unblock: a staging account with two active, KYC-approved vendors ⏸ PARKED 2026-11-29 (D11): staging has no account with two usable vendors; passed locally (M1.3) |
| M2.4 | Open the shared link on the phone, signed out, dark and light (phone theme setting) | Page as in M1.5; no horizontal scrolling; photos load; tap targets comfortable | ✅ 2026-11-29 (🤖, signed out, visible Chromium): Booker v0.34.0, vendor `8ad55bfa…`: "8 services", 8 cards = 8 active in the staging DB, 7 photos loaded; no address, phone or hours; dark and light at 390px, no overflow; RPC 200 ×4 (`m2_4-phone-*.png`). Real-phone look still yours (M2.1) |
| M2.5 | Desktop, signed out | Same content; grid lays out cleanly at full width | ✅ 2026-11-29 (🤖): same at 1280px, dark and light (`m2_4-desktop-*.png`). Also checked: tap → `?offering=` public page; Back → vendor page; Back from the sign-up form → vendor page, form gone (F11 fix on staging) (`m2_7a`, `m2_8a`) |
| M2.6 | Phone: offering → "Sign up to book" → register with the fresh email | Lands on that offering's booking page | ✅ 2026-11-29: signed out, Citywide link (390px) → Bowling Shoe Rental → Sign up → `m2-test-1@example.com` → landed on that offering's booking page, same offering (`m2_6-after-signup.png`) |
| M2.7 | Phone or desktop: offering → "Log in" with the existing booker | Lands on that offering's booking page | ✅ 2026-11-29: signed out → Citywide link → offering → "Already have an account? Log in" → liza → same offering's booking page (`m2_7b-after-login.png`) |
| M2.8 | Signed in, open the vendor link | `VendorPage` → offering → booking page. Don't pay; stop at the payment step | ✅ 2026-11-29: signed in (the new account) → Citywide link → signed-in VendorPage, URL stripped → the offering's booking page (`m2_8a`, `m2_8b`); no booking made |
| M2.9 | Unknown uuid; vendor with no active offerings | Unavailable page; empty line | ✅ 2026-11-29 (🤖): unknown uuid → "This page is no longer available"; active vendor with 0 offerings (`2590a687…`) → header + "This vendor has nothing bookable right now." (`m2_9-*.png`) |
| M2.10 | 🤖 Read-only SQL | As anon, the RPC's keys match the B1 whitelist; offerings count equals the test vendor's active count; anon still refused on the four tables | ✅ 2026-11-29 (🤖, read-only, by equivalent checks): `has_table_privilege('anon', …, 'SELECT')` is false for offerings, vendors, offering_attachments and schedules; `md5(prosrc)` of `get_public_vendor_offerings` on staging = local (`07b355d3…`), so the whitelist is the one the local test passed 7/7. Calling it as anon wasn't possible: `--read-only` refuses `SET ROLE`, and the read-only login role has no EXECUTE (the grant working). The live key check is M2.4 in the browser. Staging vendor `8ad55bfa…` has 8 active offerings, a usable M2 subject |
| M2.11 | Regression | An existing `?offering=` link and normal Explore booking still work; vendor dashboard widgets unchanged | 🔄 2026-11-29: signed-out half ✅ (an existing `?offering=` link opens the public page). Signed-in half (Explore booking) not run: needs a sign-in ✅ 2026-11-29: signed-in half done as liza: Explore → offering → slot → Book this slot → wizard step 1 "Pick a Schedule" (`m2_11c.png`); stopped there. SQL: 0 bookings created on staging in the 2 hours covering the run |
| M2.12 | Vendor referral signup (because of D10) | Sign up a test vendor with a current affiliate code → credited (the affiliate plan's S4 already proved this on 0.63.0; re-check once on this build) | ✅ 2026-11-29: `staging-vendor.ezzy.ph/?ref=TSTREF2&division=ezzy-well` → registration (hidden referral field = TSTREF2) → "M2 Test Vendor One", `m2-test-vendor-1@example.com` → created; SQL: vendor `fde0fca7…` pending_activation, `vendor_referrals.referral_code` TSTREF2, holder's current code TSTREF2 (credited) |
| M2.13 | Clean-up | Test accounts and vendors listed for you to remove; offerings restored ✅ 2026-11-29: test data left on staging, for you to remove: booker `m2-test-1@example.com`; vendor user `m2-test-vendor-1@example.com` + vendor "M2 Test Vendor One" (`fde0fca7…`, pending) + its `vendor_referrals` row under TSTREF2. No offering was toggled; no booking made |

---

## Execution order
1. **Stage 1, safe now (after plan approval):** write B1's file (not applied) and its SQL test. Add the `vendorShareUrl` / `bookerVendorUrl` helpers and the booker `sharedVendor.ts` parser with node tests. Checks: `npm test`, `npx tsc --noEmit` in both apps.
2. **Stage 2, after the B1 gate:** 👤 apply B1 locally (`npx supabase migration up`, local). 🤖 run `public_vendor_offerings_rpc_test.sql` and re-run `public_offering_rpc_test.sql` (it now runs after the affiliate set, which closes share plan F15).
3. **Stage 3 (booker):** B2, B3 and I1's booker part. Checks: `tsc`, `npm run lint` (no new problems against the baseline in share plan F17), `npm test`, full Playwright suite, and a live local walk-through (Verification).
4. **Stage 4 (vendor):** B4 and I1's vendor part. Checks: `tsc`, lint 0/0, `npm test`, Playwright, and a live local check with booker on :3200.
5. **Stage 5: local manual test M1** (🤝). ⛔ Must pass before stage 6.
6. **Stage 6: staging release** S1–S2, then **staging manual test M2** (👤). ⛔ Stop for "staging is green".
7. **Stage 7: production release**, always last: P1–P4 with R1. Then I2 docs and close.

## Release (§12)
**Order in each environment:** DB first (B1, additive), then **booker**, then **vendor**. There's no Edge Function and no new env var: `NEXT_PUBLIC_BOOKER_URL` is already set in both environments (share plan S2/P3).

| State | Safe? | Why |
|---|---|---|
| B1 applied, old apps | ✅ | Unused function. |
| New booker, B1 missing | ⚠️ | `?vendor=` links show the error card; nothing else changes. Nobody has a link yet, because vendor isn't deployed. |
| New vendor, old booker | ⛔ | Shared links open the plain login page. Always deploy booker first. Recover by rolling back the vendor deploy. |

### Staging (production untouched throughout)
| # | Who | Step | Check |
|---|---|---|---|
| S1 | 👤 | `npx supabase migration list --remote` → `npx supabase db push --remote --dry-run` → `db push --remote` | ✅ 2026-11-29: applied by the user. Verified read-only: `backbone/scripts/migration-status.sh staging` → in sync, 101/101; the function exists, `security definer`, `search_path=public`; EXECUTE for anon, authenticated and service_role, not PUBLIC (`has_function_privilege`) |
| S2 | 👤 | Deploy booker to staging, then vendor | ✅ 2026-11-29: the user reports both deployed to staging (Booker, then Vendor). Not machine-verified here; M2.1–M2.5 confirm it |
| S0 | 👤 | Confirm M1 passed (recorded in M1) | ✅ 2026-11-29: M1 17/17, signed off by the user |
| S3 | 👤 + 🤖 | **Staging manual test M2** | ✅ 2026-11-29: M2 11/13 ✅ + M2.1, M2.3 parked (D11); the user wrote "staging is green" |

⛔ **Staging fully green before anything touches production.**

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Confirm M2 is green. Parity: `backbone/scripts/migration-status.sh prod` and `migration list --remote`. Write down the booker and vendor deployments live in production now (F18) | 🔄 2026-11-29: migration parity ✅ (🤖, read-only): `migration-status.sh prod` → missing exactly the 9 affiliate migrations + `20261129000001`, no drift; staging in sync 101/101. Still yours: note the Booker and Vendor deployments currently live on production (F18) |
| P2 | 👤 | Outside a busy hour (F9). `npx supabase db push --remote=<prod-ref> --dry-run` → **exactly 11 pending** (the 9 affiliate migrations + `20261129000001` + `20261130000001`; F32) → `db push --remote=<prod-ref>`. Then R1 immediately | ✅ 2026-12-01: pushed by the user. Verified read-only: `migration-status.sh prod` → in sync, 102/102. Production state read the same day: affiliate tax rate NULL, 0 users with the affiliate portal, 1 affiliates row (the September referral feature), "Affiliate Code Changed" enabled (R1 pending) |
| P3 | 👤 | Vercel **Promote** the exact tested staging deployments: Booker `release/version-0.34.0` first, then Vendor `release/version-0.64.0`. Not a newer staging build: the affiliate work may redeploy staging | ✅ 2026-12-01: promoted by the user (Booker, then Vendor). Booker confirmed live by P4 (the public vendor page works in production). Vendor's build can't be read signed out (no version badge in production); P4.7 confirms it |
| P4 | 👤 + 🤖 | Production checks: vendor card link points at **production** booker (share plan F11); signed-out open on a phone; one **log-in** return with an existing test booker (no new accounts in production, F14); affiliate stays dark (`platform_fee_settings.affiliate_tax_percent` is null, no `user_portals` row for `affiliate`) | ✅ 2026-12-01. 🤖 part ✅ 6/6 (read-only + signed out; production approved by the user for this run; no sign-ins, no writes; screenshots `.sim-manual-test/shots-p4/`): P4.1 SQL: 102/102 in sync; "Affiliate Code Changed" off (R1 ✅); tax rate and live_from NULL; 0 affiliate-portal users; 0 commission lines; anon no SELECT on the 4 tables, EXECUTE on the function; source = staging (`07b355d3…`). P4.2 two vendors, 18 and 12 services = active rows, dark and light, 1280 and 390, nothing private, no overflow, RPC 200 ×13. P4.3 tap → `?offering=` public page → Back; sign-up form shown (not submitted) → Back → vendor page. P4.4 unknown → unavailable; empty vendor → "nothing bookable"; malformed → login. P4.5 existing `?offering=` link OK. 👤 part ✅ 2026-12-01 (user-reported: "Production deployed and tested. Everything checks out"): P4.7 Vendor card link = `https://booker.ezzy.ph`, which also confirms Vendor 0.64.0 is live; P4.8 one log-in return with an existing booker; P4.9 phone share sheet |

## Verification
**Machine (local):**
- SQL test cases (B1) pass.
- Node tests for the parser and URL helpers pass.
- `tsc` is clean in both apps.
- Lint has no new problems.
- Full Playwright suites pass, including the new specs (I1).

**Live, local (booker :3200, vendor :3100 with `NEXT_PUBLIC_BOOKER_URL=http://localhost:3200`). Acceptance criteria:**
1. **Find, view and copy.** A vendor finds the card on Overview on desktop and at phone width. View opens the page; Share copies the link and shows "Link copied" (the share sheet needs a phone, so that part is checked on staging).
2. **Signed-out open.** The link opens with no session and shows only that vendor's active offerings.
   - Check the RPC response keys against the whitelist.
   - Check that inactive offerings are absent.
   - Check that no address, phone or hours appear.
   - Check that a refresh keeps the page.
3. **Signed in.** Opening the link goes to `VendorPage` → offering → booking page. The parameter is stripped, so a refresh lands on Home.
4. **Signed-out sign-up and log-in.** Tap an offering → public offering page → "Sign up to book" → register → that offering's booking page. Repeat with "Log in" and an existing account. Browser Back from the offering returns to the vendor page.
5. **Edge cases.**
   - An unknown uuid shows the unavailable page, and "Go to Ezzy Booker" shows login.
   - A malformed id shows login, with no RPC call.
   - An inactive vendor shows unavailable.
   - An active vendor with no active offerings shows the empty line.
   - Signed in with an unknown vendor shows a toast.
   - A vendor-only account is signed out by the gate and then sees the public page.
6. **Phone and themes.** No horizontal overflow at phone width; both themes on both apps.
7. **Nothing else broke.** The existing `?offering=` flow, Explore → `VendorPage` → booking, and the vendor dashboard widgets are unchanged (existing Playwright suites).

**Needs staging or a phone:** the native share sheet, real-device layout, and the production link origin (P4).

## Docs
**Docs:** `architecture/auth-and-roles.md` (anon grant line, new "Public shared-vendor read" section, the signed-out row, Security Notes anon bullet); `architecture/schema.md` (migration row `20261129000001`); `architecture/portals.md` (Booker "Shared vendor page", Vendor "Share your offerings", parity row); `booker/AGENTS.md` (Routing: `?vendor=`, `booker:locationchange`, `authView` tied to the URL, shared stylesheets and specs); `vendor/AGENTS.md` (Routing: shared vendor links); `.plans/2026-11-14-affiliate-data-layer.md` (dated note: production now has its migrations and V1)
