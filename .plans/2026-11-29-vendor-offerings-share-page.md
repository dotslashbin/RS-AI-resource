# Vendor offerings share page (Booker + Vendor)

**Date:** 2026-11-29
**App / scope:** `booker/`, `vendor/`, `backbone/` (one additive RPC). ⚠️ **Cross-app** (approval gate). No `command/`, `affiliate/` or mobile change.
**Status:** IN PROGRESS — stages 1–4 done 2026-11-29; stage 5 (M1) 17/17 ✅, signed off 2026-11-29; stage 6 under way: S1 ✅ migration, S2 ✅ apps deployed (2026-11-29), M2 1/13 (M2.10 ✅); approved by the user 2026-11-29 (D1–D10 resolved; plan approval also covers the B1 migration gate and the cross-app scope). Branches: `feature/share_offering_list` in backbone, booker and vendor (verified 2026-11-29) — release: staging 🔄 (S0–S2 ✅; M2 1/13) · production ⬜
**TAOCP:** none applicable. UI, RPC and routing work only. The one ordering choice (offerings by `code, id`, matching the signed-in catalogue) is a single SQL `order by`.

> One-line framing: a vendor shares one link, `/?vendor=<uuid>`, that opens a public Booker page listing their offerings. Tapping an offering reuses the existing shared-offering flow (`?offering=`), so sign-up, log-in and the return to booking are already built and tested.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend (plan-local):** B# = Blocker, I# = Important, D# = Decision, F# = Finding, R# = read-only pre-check, M# = manual test gate (M1 local, M2 staging; checks inside are M1.n / M2.n), S# / P# = staging / production release step. Cross-plan refs are qualified, e.g. "share plan B2" = `.plans/2026-11-19-offering-share-links.md`, "affiliate plan" = `.plans/2026-11-14-affiliate-data-layer.md`.

> **Out of scope:** vendor slugs or vanity URLs, schedules, slots or availability for signed-out visitors, an "unbookable" marker on the public page, per-page link previews (the share plan's D12 still applies), a share button on the Offerings page, mobile apps, a "back to vendor" button on `PublicOfferingPage` (browser Back covers it), and releasing anything affiliate-facing.

---

## ▶ RESUME HERE (updated 2026-11-29, end of stage 5 — M1 run)
- **Done so far:** stages 1–4 ✅ (helpers; migration applied locally and tested 7/7 + 6/6; Booker page; Vendor card). Stage 5: M1 17/17 ✅ (2026-11-29; M1.4 rerun live), signed off by the user 2026-11-29.
- **Branches:** backbone, booker and vendor on `feature/share_offering_list`. Committed: stage 1 (backbone `9da1b31`, vendor `ef09725`, booker `f2eb016`, root `1c7544f` + `65d27d8`); stage 3 booker `53abbd6`; stage 4 vendor `60ffd33`. Root: `1c7544f`, `65d27d8`, `6adbefa`. Uncommitted: the S1, S2 and M2.10 updates (root).
- **Live where:** local: applied, code on the feature branches. Staging: `20261129000001` applied, Booker and Vendor deployed (2026-11-29). Production: untouched (lacks the 9 affiliate migrations + this one).
- **Next:** M2 (👤 you, on a phone and a desktop): rows M2.1–M2.9 and M2.11–M2.13. M2.10 ✅. When every row passes, write "staging is green"; then stage 7 (production) starts with P1.
- **Gates:** M1, the local manual test, must pass before anything is pushed to staging. M2, the staging manual test, must pass, and you must say "staging is green", before any production step.
- **Watch out for:**
  - Vendor `develop` already contains 0.63.0 (affiliate plan V1, the referral lookup). Any new vendor build ships it, which D10 accepts. Record in the affiliate plan that its P4 is done by this plan's P3.
  - R1 must happen straight after P2 (the notification row only exists after the push).
  - Production `db push` carries the 9 affiliate migrations with B1 (D1). See F8 and R1.
  - Booker must deploy before Vendor (the vendor card links to a page booker must already serve).
  - `NEXT_PUBLIC_BOOKER_URL` must name the same environment's booker (share plan F11).
  - Never merge `backbone` into `master`.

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

### I2 — Docs  ⬜ TODO (at close)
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
- **F10** The skill `/grill-me` is a redirect stub (`.claude/skills/grill-me/SKILL.md`) that says to call `grilling`, which ran. `taocp-engineering` found no algorithmic core.

## Read-only pre-checks
### R1 — Silence the code-change notification in production, straight after P2  ⬜ TODO 👤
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

### M2 — Staging manual test, before production  🔄 1/13 (M2.10 ✅ 2026-11-29) — the other 12 are yours 👤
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
| M2.1 | Staging vendor Overview on the phone | Card visible; **Share opens the phone's share sheet**; sending the link to yourself (Messenger/Viber) works |
| M2.2 | The link host | It is **staging** booker, not production or localhost |
| M2.3 | Vendor switch (if any account has two vendors) | Link follows the vendor |
| M2.4 | Open the shared link on the phone, signed out, dark and light (phone theme setting) | Page as in M1.5; no horizontal scrolling; photos load; tap targets comfortable |
| M2.5 | Desktop, signed out | Same content; grid lays out cleanly at full width |
| M2.6 | Phone: offering → "Sign up to book" → register with the fresh email | Lands on that offering's booking page |
| M2.7 | Phone or desktop: offering → "Log in" with the existing booker | Lands on that offering's booking page |
| M2.8 | Signed in, open the vendor link | `VendorPage` → offering → booking page. Don't pay; stop at the payment step |
| M2.9 | Unknown uuid; vendor with no active offerings | Unavailable page; empty line |
| M2.10 | 🤖 Read-only SQL | As anon, the RPC's keys match the B1 whitelist; offerings count equals the test vendor's active count; anon still refused on the four tables | ✅ 2026-11-29 (🤖, read-only, by equivalent checks): `has_table_privilege('anon', …, 'SELECT')` is false for offerings, vendors, offering_attachments and schedules; `md5(prosrc)` of `get_public_vendor_offerings` on staging = local (`07b355d3…`), so the whitelist is the one the local test passed 7/7. Calling it as anon wasn't possible: `--read-only` refuses `SET ROLE`, and the read-only login role has no EXECUTE (the grant working). The live key check is M2.4 in the browser. Staging vendor `8ad55bfa…` has 8 active offerings, a usable M2 subject |
| M2.11 | Regression | An existing `?offering=` link and normal Explore booking still work; vendor dashboard widgets unchanged |
| M2.12 | Vendor referral signup (because of D10) | Sign up a test vendor with a current affiliate code → credited (the affiliate plan's S4 already proved this on 0.63.0; re-check once on this build) |
| M2.13 | Clean-up | Test accounts and vendors listed for you to remove; offerings restored |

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
| S3 | 👤 + 🤖 | **Staging manual test M2** | ⛔ every M2 row passes; you write "staging is green" |

⛔ **Staging fully green before anything touches production.**

### Production (last stage)
| # | Who | Step | Check |
|---|---|---|---|
| P1 | 👤 | Confirm M2 is green. Parity: `backbone/scripts/migration-status.sh prod` and `migration list --remote`. Write down the booker and vendor deployments live in production now (F18) | ⛔ M2 green; production missing exactly the 9 affiliate migrations + `20261129000001`, and nothing else |
| P2 | 👤 | Outside a busy hour (F9): `npx supabase db push --remote=<prod-ref> --dry-run` → `db push --remote=<prod-ref>`, then R1 immediately | ⛔ status script shows in sync; "Affiliate Code Changed" off |
| P3 | 👤 | Vercel **Promote** the exact tested staging deployments: booker first, then vendor | — |
| P4 | 👤 + 🤖 | Production checks: vendor card link points at **production** booker (share plan F11); signed-out open on a phone; one **log-in** return with an existing test booker (no new accounts in production, F14); affiliate stays dark (`platform_fee_settings.affiliate_tax_percent` is null, no `user_portals` row for `affiliate`) | ⛔ all green |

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
<!-- filled in at close (I2) -->
