# Portals

Current state, feature inventory, gaps, and roadmap for each of the three portals, followed by the **native mobile clients**. For the tech stack and DB they share, see `overview.md` and `schema.md`.

---

## Ezzy Booker — Booker Portal (`./booker`)

**Audience:** Vendor bookers  
**Portal name in DB:** `booker`  
**Default user role:** `member`

### Purpose

Allow bookers to browse vendor offerings, book a slot at a vendor of their choice, upload required documents, and track the status of their bookings.

### Current Features

> **Rewritten 2026-09-27** after `.plans/2026-09-18-booker-home-search-redesign.md` shipped
> S0–S13. The portal that section describes — a Dashboard tab, a Booking tab that opened a
> 6-step wizard, a Transactions tab, and a Leaflet map — no longer exists. What follows is the
> portal as built.

#### Booking Wizard (fully wired to Supabase + PayMongo)
A **4-step** flow. ⚠️ It is no longer a tab, and it has no "what do you want / from whom"
steps: the booker picks the offering **and** the vendor by navigating to a vendor's offering
page in Explore, and the wizard opens at Schedule already knowing both (plan D1).
A **free (₱0) offering has 3 steps** — no Pay, no PayMongo; the database settles the booking at
insert (2026-11-11, `booking-flow.md` → "Free offerings").

| Step | UI | Data source |
|------|----|------------|
| 1 — Schedule | Calendar with time slots or date span; availability-based preset/custom duration. Daily cap 30 calendar days; other units 12 blocks. On production since 2026-12-09. | `schedules`, slot occupancy and overlap-aware `get_date_booking_availability`; see `booking-flow.md` |
| 2 — Documents | Per-requirement file upload with progress bar | `offering.requirements` JSONB field (fetched from DB via `offerings` table) |
| 3 — Review | Summary review screen | Review only — no DB writes |
| 4 — Pay | Booking summary + Pay button | Writes booking to `bookings` → creates PayMongo Checkout Session → redirects to PayMongo hosted payment page |

The removed Steps 1–2 are **gone, not hidden**: their components, the vendors-by-offering
service and the Leaflet map were deleted and `leaflet` / `react-leaflet` uninstalled
(plan S6, S6-a). Full trace in `booking-flow.md`.

#### Home — a storefront, not a dashboard (2026-09-27)
`components/home/HomePage/`. Home answers "what can I book?", and carries **no** dashboard
widgets — those moved to Activity. Sections, top to bottom:

- **Hero**: "What do you need today?" and a **real search field** — not a button, and there is no
  separate CTA. Its submit control is a **magnifier** (2026-10-02); the field carries no second,
  decorative magnifier, so the one search mark on screen is the one that acts. Under it, the
  **location chip** (`LocationChip`) — "Set your location" or the chosen city.
  **On a phone (≤640px, 2026-10-23)** the hero is compact: a 19px heading (27px on desktop) with
  balanced wrapping, **no sub-line** (hidden by CSS, still rendered on desktop), a 48px field, and
  the chip drawn as a **32px pill inside an unchanged 44px tap box** — smaller to the eye, not to
  the finger. Plan `.plans/2026-10-23-booker-mobile-spacing-colours.md`.
- **In-progress strip** — the one personal thing on Home, and only while a booking is actually
  running. Hidden otherwise.
- **Browse by division** — all 14 divisions (13 seeded + EzzyShots, 2026-11-17) as **icons with the name beneath** (D22-c,
  2026-09-28, the banded card it replaced is gone; circle-free since 2026-10-19 — no tinted disc).
  ⚠️ **Since 2026-10-27 the icons are a 3D set** (matte object icons, blue `#034afc` in light and
  a lighter blue `#93b4ff` in dark; plan `.plans/2026-10-25-booker-home-divisions-layout.md` I11), used in this strip only; the shop cards and
  Explore keep the PNG marks. ⚠️ **The name is black in light and the page ink in dark**
  (`--db-division-label`, 2026-10-27, same plan I7/D8; `--db-strong` in both themes from
  2026-10-23), never a per-division colour: the logo-derived label colours failed AA in dark for
  seven divisions. On a phone it is **one sideways row, five and a half tiles per page**, the
  half tile at the edge hinting there is more (2026-10-27, same plan I3; two rows of five from
  2026-10-24; tiles ≥ 44px). **On the web** it is **left-aligned** rows of at most seven 72px
  tiles in a centred block (2026-10-27, same plan I7; centred rows from 2026-10-24) — 7 + 7 for
  the 14 divisions (7 + 6 before EzzyShots) (plan `.plans/2026-10-24-booker-banner-carousel.md` I9). It is the section that *always* has content,
  which is what keeps Home from ever being a blank page. Renders whatever `lib/divisions.ts`
  holds; nothing hardcodes 12 or 13.
  ⚠️ **The label is the short one — "Care", not "EzzyCare"** (2026-10-02). `divisions.name` in the
  database is unchanged and Command still edits that; booker prints `divisionLabel()`, a curated
  label per slug with the brand prefix stripped from the stored name only for a division Command
  adds later. Search still matches the canonical name, so "ezzy", "ezzycare" and "care" all find
  it. See `schema.md` → `divisions`.
- **Promotions** — added 2026-10-24 (`PromoCarousel`, plan `.plans/2026-10-24-booker-banner-carousel.md`).
  Clickable banner images **directly under the search hero, above "Browse by division"** (moved
  up 2026-10-27, plan `.plans/2026-10-25-booker-home-divisions-layout.md` I1; under the divisions before), each opening an external `https://`
  destination in a new tab. **Configured in `booker/lib/promoSlides.json`, not the database**:
  there is no table, API or Command screen, and changing a banner is an app deploy (how-to in
  `booker/AGENTS.md` → "Promotions carousel"). **Two images per banner** (2026-10-27, same plan I10): a 3:1 box above 640px for the desktop
  file, a 1672:941 box at 640px and below for the phone file, never cropped, and a phone downloads
  only its own file; swipe,
  ‹ › or arrow keys; no autoplay; no hard limit on the number of slides; **an empty list renders
  nothing**, so Home loses no space when there are no promotions.
- **Near you** — shipped 2026-10-15, barangay rung added 2026-10-17 (`NearYouShelf`). ⚠️ **It sits
  BELOW "Browse by division", and that order was reversed on 2026-10-17 at the user's request** —
  the original rationale had the location-dependent shelf first; the shipped order puts the section
  that *always* has content first, so Home never opens with a shelf that may be empty. The comment
  in `HomePage.tsx` keeps the superseded reasoning. Hidden entirely when no location is set, which
  is why a `mode=home` visual fixture does **not** cover it — `mode=homenear` was added for that.
- **Popular this month** — **shipped 2026-09-27** (plan I37). It needs a booking count per
  offering, which RLS will not give a booker — they can only read their own rows — so it is served
  by `get_popular_offerings`, a read-only `SECURITY DEFINER` function (`20260927000001`, applied to
  local, staging and production on 2026-09-27). It owns its own fetch and hides itself when the
  month has nothing, so it cannot delay or break the shelves around it.
- **Available today** — the soonest remaining opening for up to 3 offerings in the booker's
  city. ⚠️ **Capped at 12 candidate offerings** (`lib/openingsToday.ts`): a "what is open today"
  shelf over a whole catalogue is one schedules fetch per offering, and a test fails if the cap
  is removed. Hidden entirely when nothing is open.
- **Vendors in your city** — hidden when empty, so a new booker sees fewer shelves rather than
  empty boxes.
- ⚠️ **Book again moved (2026-10-24)** — it now sits **beside "Browse by division"**: 2/3 + 1/3
  side by side from 1024px, stacked directly under the divisions below that (phone included). With
  no history it shows a **placeholder** ("Nothing to book again yet") once bookings have loaded;
  while loading or after a failed fetch it renders nothing and the divisions take the full width.
  Plan `.plans/2026-10-24-booker-banner-carousel.md` I11/I13.
- **Guide panel** for a booker with nothing booked yet.

⚠️ **Proximity is MEMBERSHIP, never a distance** (updated 2026-10-17, plans
`.plans/2026-10-14-booker-near-me-discovery.md` S2 and `.plans/2026-10-16-booker-barangay-near.md`).
"Near you" is a **five-tier** ranking built from PSGC codes — same **barangay** → same city → same
province → same PSGC region → elsewhere — and every tier above the first is **labelled on screen**
with the place it names. Membership is decided by **code equality**, never by name and never by
geometry.
⚠️ **The barangay rung is gated on a count of ≥ 2** (`BARANGAY_GROUP_MIN`): a heading over a single
card is a vendor pin by arithmetic (near-me **F27**), so a one-vendor barangay collapses into the
city heading. Do not "fix" that silence by lowering the threshold. On staging this fires for real —
measured 2026-10-17: **22 active vendors across 15 barangays, 5 of them clearing the threshold.**
⚠️ **Barangay is the agreed ceiling** — it is now also the *floor of what ships*. See "How far
'near' is allowed to go" below before planning anything finer.

`vendors` still has no `lat`/`lng`, there is no PostGIS or `earthdistance`, and **no kilometre
figure is produced or rendered anywhere**. A distance derived from city-level data would be a
false statement about where a business is.

### How far "near" is allowed to go — the standing direction (decided 2026-10-16)

⚠️ **Updated 2026-10-17: most of this direction is now BUILT, not pending.** It was written as a
forward direction on 2026-10-16 (source: `.plans/2026-10-14-booker-near-me-discovery.md` **D11**)
and was executed by `.plans/2026-10-16-booker-barangay-near.md`, which shipped the barangay rung,
the optional barangay in the picker, and device-derived city **suggestions**. The constraints below
are therefore **live invariants to preserve**, not options still open — each is marked.

1. **"Near" resolves no finer than BARANGAY.** No street-level precision. A barangay is the smallest
   administrative unit this platform stores, and it is where "near" stops.
2. **A vendor's address is never sent to a geocoding provider.** No `lat`/`lng` on `vendors`, no
   provider contract, no per-request cost — and therefore **no licensing question about storing
   third-party geocoding results**, which is the gate that would otherwise decide the whole approach
   (some providers forbid permanent storage outright; Mapbox sells a separate *Permanent Geocoding*
   product precisely for it).
3. ✅ **BUILT (2026-10-17) — the booker's own position comes from the browser Geolocation API**
   (free, no key, no quota), in `booker/hooks/useDeviceCity.ts`. Gate **G2** was given and
   `Permissions-Policy` now sends `geolocation=(self)` (`booker/next.config.ts:256`); a denial
   there is **silent**, so `visual-tests/csp.spec.ts` asserts the header.
   ⚠️ **INVARIANT: a device-derived place is offered as a suggestion the booker confirms, never
   applied silently** — nearest-centroid is a guess, and it guesses wrong in real cases (a fix in
   downtown Cebu City resolves to **Mandaue**, pinned as a test). ⚠️ **The request is only ever made
   from a click**, never on mount. ⚠️ **The coordinates never leave the device and are not stored** —
   matching happens in the browser against the shipped centroids, so there is no reverse-geocoding
   call and `connect-src` is unchanged. ⚠️ **Device resolution stops at CITY** (D3); inventing a
   barangay from a fix is exactly the silent precision this section forbids.
4. **Vendors are matched by `barangay_code`**, the same discipline as `city_code` — never by name.

**The hierarchy, because it is easy to state backwards.** PSGC containment is

```
region  ⊃  province  ⊃  city/municipality  ⊃  barangay
```

so a narrowest-first "near" ladder is **barangay → city → province → region → elsewhere**. Region is
*broader* than city, not a step between city and barangay. Adding barangay therefore **adds a rung
above the shipped ladder**; it does not reorder it.

**What this direction does not permit, whatever precision is reached:**
- **no per-vendor map pins** — several vendors share one barangay point, so a marker stays a *place
  with a count* (that plan's **B5**), and a count-of-1 barangay marker is a vendor pin by arithmetic
  (**F27**);
- **no kilometre figure rendered** — a barangay centroid is still the middle of an area, ±0.5–2 km,
  and a city centroid is 5–15 km from anything real (~31 km for Davao City). The distance is an
  **ordering key only**, and `lib/geoCentroids.ts` says so at the top.

⚠️ **The reference-data question is CLOSED — and this section said the opposite until 2026-10-17.**
It read "nothing at barangay level is possible without barangay reference data, which this repo does
not have… blocked on sourcing a licensed, PSGC-keyed barangay centroid dataset." That was an
**inference from two documents, not a measurement** (an earlier reading put coverage at ~28%). When
actually measured (`.plans/scripts/barangay-centroid-probe.py`, 2026-10-17): **41,972 of booker's
42,046 barangay codes join — 99.8%**, 96.2% with exact or correspondence-matched geometry, only 0.2%
flagged unverified. Both the dataset-free rung and the coordinate-backed ordering shipped the same
day. **The lesson is the one the plan records: measure the join, do not infer it from prose.**

**What the data actually is**, since the licence travels with it:

| | |
|---|---|
| Dataset | OCHA **HDX** — *Philippines: Subnational Administrative Boundaries* (COD-AB), admin level 4 |
| Original sources | **NAMRIA** and the **PSA** |
| Licence | **CC BY 3.0 IGO** — attribution is a condition, and it is stored **inside each asset** (`attribution` key) so it cannot be separated from the data |
| Centroids | computed by the `psgc` PyPI package (MIT — covers the *code*; the *data* stays CC BY 3.0 IGO) |
| Join key | PSGC **9-digit `correspondence_code`**, not the 10-digit form |
| Delivery | ⚠️ **NOT a live API.** A static dataset compiled at build time into `booker/public/` JSON — 1,633 per-city shards, 41,894 barangays. Nothing is queried at runtime; there is no provider, key or per-request cost |
| One exception | a single *city* coordinate (South Upi) is from **GeoNames, CC BY 4.0** |

⚠️ **Membership is never geometric.** "Is this vendor in my barangay?" is **PSGC code equality** — a
yes/no, never a gradient — because codes are assigned **alphabetically, not spatially**. Coordinates
are used only to *order* within a tier. ⚠️ **And ordering by barangay centroid applies only when the
booker has narrowed to a barangay**: with a city alone, the city is the finest honest statement about
where they are, so same-city vendors keep their prior order rather than being ranked "closest to the
middle of your municipality".

⚠️ **Match on `city_code`, never the city name.** 114 of the 1,634 PSGC municipality names are
duplicated across provinces, so a name-keyed filter returns several unrelated places at once —
the defect that plan's B1 fixed.

#### Activity — where the dashboard went (2026-09-27)
`components/activity/ActivityPage/`. Two segments, **Updates** and **Bookings**, and the old
Bookings tab is the second one — which is why the tab bar still has four entries, not five.

- **Stat strip**: Needs you · Upcoming · In progress · Paid this month, each banded top and
  bottom in its status colour. Derived from the booking array already in memory — **no second
  query**.
- **Needs you** (acknowledge / flag), **Up next**, the **resume-draft card**, and the booking
  list (5 rows under Updates, unlimited under Bookings), plus the booking detail modal.
- **Live status updates** — a Realtime `postgres_changes` subscription (`bookings` `UPDATE`,
  filtered to the booker's own `booker_id`) patches the status in place when a vendor
  confirms/rejects/cancels, no refresh needed.

These widgets were **re-homed, not rewritten**: they arrived from the old Dashboard with their
hooks and tests unchanged.

#### Explore (reshaped 2026-10-02)
`components/explore/`. Search across offerings and vendors, filtered by city and division, with
a vendor page and an offering page. **The offering page is where a booking starts** — its Book
button opens the wizard at Schedule (plan D1).

- **Offering photos are square everywhere except one case** (2026-11-04/05, plan
  `.plans/2026-11-04-booker-portrait-photo-square-cover.md`). Cards on Home and Explore are square crops.
  The offering page shows up to three photos as equal squares, centred, and **"View all N photos"**
  (two or more) opens a full-screen viewer: arrows, Escape, a "N of M" counter, no wrap-around
  (2026-12-22, plan `.plans/2026-12-22-offering-gallery.md`). The viewer is the same on the shared-link page.
  A vendor's **only** photo is a **full-width 21:9 banner on web**: the whole photo over a blurred copy
  of itself, so a poster is never cropped, with a "View photo" caption under it. Vendors may upload up to
  five (`MAX_PHOTOS` in vendor). On phones the offering page shows the first photo only, as a square crop,
  and "View all" opens the rest.
  ⚠️ Every square cover positions its `<img>` **absolutely**: in flow, a portrait upload's height
  overrides `aspect-ratio` and stretches the card (it shipped that way on "Available today").
- **"Call <number>" on the offering page** (booker 0.35.1, 2026-12-06, plan
  `.plans/2026-12-06-vendor-kyc-circle-and-booker-call.md` I2): a `tel:` link in the "Where" card between
  "Get directions" and "All N services", labelled with the number as the vendor stored it, so it can be
  dialled by hand on a desktop. A phone opens its dialler pre-filled (no browser auto-dials). Hidden when
  `vendors.phone` is `''`. The href is built in `useOfferingPage` with the same whitespace strip as
  `VendorPage` and `useBookingDetailModal`; keep the three identical. Not on the signed-out public
  offering page (it withholds the phone by design), and not yet in `ezzy-booker-mobile`'s offering screen.

- **With nothing typed, Explore shows the whole catalogue**, not a shortcut panel. The matcher
  always returned everything for an empty query; until 2026-10-02 the page simply rendered a
  different branch. Clearing the search or the filters returns to that state.
- ⚠️ **The board reveals 24 cards at a time**, with "Show more (N remaining)". This is a guard,
  not pagination polish: `fetchAllPages` pulls up to 10,000 offerings and `getCoverPhotos` chunks
  ids **50 at a time, sequentially**, so an unbounded board could fire ~200 serial requests on
  open. The cap has **no local test** — the one Explore fixture ships an empty catalogue because
  `csp.spec.ts` asserts it makes no network call — and is checked on staging as L4 in
  `.plans/2026-09-29-booker-live-verification.md`.
- **Recent searches and Popular categories** sit above the board in that state, and collapse to
  one scrolling row of pills below 640px.
- **The filter bar pins** to the top of the shell's scroll container while the catalogue scrolls
  under it. ⚠️ Its `top`/`margin` offsets mirror `AppShell`'s `p-5` on that container; change one
  and the other breaks silently.
- **Each division pill carries its mark**, painted through a CSS mask (never an `<img>` — five of
  the fourteen marks are near-black line art and vanish otherwise) and coloured by
  `currentColor`, so it follows the pill's own selected/unselected colour. Below 640px the
  fourteen pills are one horizontally scrolling row, and selecting one keeps it on screen —
  a division tapped on Home arrives pre-selected, and "Shots" is the fourteenth, after "Law".

#### Payments Page (renamed from Transactions, 2026-09-26)
`components/payments/`. Period presets (Manila-anchored), state and vendor filters, sort, month
groups, a receipt sheet, pagination at 10 rows, **CSV export** (RFC 4180, BOM, so Excel opens
Philippine text correctly) and a print view.

⚠️ Two rules worth knowing before reading a number on this screen:
- **Totals describe the FILTERED set and count only money actually received.** The old
  Transactions page summed unpaid and cancelled bookings into "Total Spent".
- **The CSV column is `booked_on`, not a payment date.** `bookings` records *that* a booking
  was paid, never *when* — so the export does not invent one.

#### Settings Page
- Display name, email, and phone (read-only) — name/email from the Supabase Auth session, phone from `profiles.phone` (via `useSettingsPage`)
- Appearance / dark-mode toggle. **The toggle needs a hydration guard** — `resolvedTheme` is `undefined` during SSR, and `ThemeProvider` sets `defaultTheme="dark"` (`app/layout.tsx`), so rendering the client value immediately can mismatch the server's “off” state. `useSettingsPage` owns theme state; the December 2026 local lint cleanup uses `useHydrated` from `hooks/useBrowserStorage.ts` (`useSyncExternalStore`, false server snapshot / true client snapshot) instead of setting mounted state in an effect. Local checks passed; cleanup staging deployment/verification pending.
- **Password card** (2026-08-10, `components/settings/SecurityCard/`) — change your own password; see `auth-and-roles.md` → "Changing a password while signed in"
- Logout

#### Searching (2026-10-02)
Two entry points into one transition, built in
`.plans/2026-10-01-booker-search-transition-and-topbar.md`.

- **Home's hero carries a real search field.** It used to be a button that only navigated, so
  there was nothing to search *with*. Its submit control, and the top bar's, is a **magnifier**
  (2026-10-02) — both lost the decorative leading magnifier that did nothing.
- **The top bar carries one too**, hidden on Home and Explore — each already owns a field, which
  was the redundancy this removed — and in the booking wizard, where a search invites abandoning a
  flow that holds a slot. Below `md` it collapses to an icon that opens Explore.
- **Submitting shows a transition, then lands on Explore with the results.** Division marks travel
  right to left with the matched division lit; `SEARCH_TRANSITION_MS` (1600ms) is a **minimum**,
  not a duration — the shell waits for whichever finishes last, the timer or the catalogue. The
  progress bar is indeterminate for that reason. Reduced motion skips the pause entirely.
- ⚠️ **The same query can return different results depending on where it was typed**, and that is
  intended (plan F14). Searching *into* Explore from outside resolves the query to a division and
  filters by it; typing in Explore's own field does not. So "court" from Home shows the Court
  division's catalogue, while "court" typed in Explore also surfaces a Stay vendor's "Court-side
  Cabana". (Those are the on-screen labels since 2026-10-02; the stored names are still
  `EzzyCourt` and `EzzyStay`, and both spellings still match.)
- Explore's result cards carry the division's mark and name in its own colours, and a card with no
  cover photo shows the Ezzy mark beside the division's mark rather than a bare tint. The filter
  pills carry the same marks since 2026-10-02.

⚠️ **Six stylesheets moved onto the derived division palette** in the same work — five Explore
surfaces (result cards, vendor cards, the vendor and offering placeholders, the selected filter
chip) plus **`DivisionBadge`, which is shared** and appears on Activity and Payments too, so the
change reached well past Explore. Before that they used the older `--div-*-bg`/`-fg` badge pair, so `ezzy-court`
rendered **green** on an Explore card and **blue** on a Home tile. 67 hand-written
`[data-division]` blocks across six stylesheets were replaced by the single map in
`app/globals.css`. See `booker/AGENTS.md` → "Division colours and icons" for the rules that now
apply.

#### Navigation (rebuilt 2026-09-27)
- Tab bar under the top bar: **Home · Explore · Activity · Payments** — *it is not a bottom bar*.
  Booking is not a tab; a booking starts from an offering, so the wizard keeps Explore lit
  (`TAB_FOR_PAGE` in `lib/constants.ts`).
- **The sidebar collapses at every width**, not only on a phone: the TopBar hamburger toggles it
  on desktop too, and the choice is remembered in `localStorage`. Below `lg` it is still a
  drawer over a scrim. There is no icon-only rail — it is open or gone.
- Holds the main tabs, Settings, About & Legal and the account menu with Sign out.
- Light/dark theme toggle. ⚠️ The icon is gated on a mount flag (`hooks/useMounted.ts`);
  `resolvedTheme` is `undefined` during SSR, so rendering it directly is a hydration mismatch.

⚠️ **Routing is still a `PageId` state union in a single-page shell** (`app/page.tsx`), not
`app/` routes. There are no shareable URLs and the browser Back button does not move between
tabs; that was a deliberate scope limit, parked in the plan as P3.

#### Legal & policy links (2026-08-19)
Policy text is **not** in this repo — the apps link out to the canonical pages on
`ezzy.ph` (Terms of Use, Privacy Policy, Acceptable Use, Cookie Policy, Refund &
Cancellation, About). One copy for Legal to edit, no redeploy, no drift between
portals. URLs live in `lib/legal.ts` per app (copied, not shared). Two surfaces:
a link row at the foot of the login screen, and an "About & Legal" popover at the
bottom of the sidebar, above the account block — which is also the mobile drawer,
so the tab bar is untouched. See `.plans/2026-08-19-legal-links-and-consent.md`.

Signup additionally **gates on agreeing** to the Terms, Privacy Policy and
Acceptable Use Policy: a required checkbox in the register view, re-checked by
`app/api/register/route.ts`, which creates no account without it and records one
row per document in `legal_acceptances`. Booking checkout (Step 6) carries a
Refund & Cancellation Policy **notice**, deliberately not a second checkbox.

#### Progressive Web App (2026-07, live)
Installable to a home screen on Android and iOS. `app/manifest.ts` declares name/icons/`display: "standalone"`; the same hand-rolled service worker pattern as vendor (`public/sw.js`, no dependency) serves a self-contained `offline.html` fallback on failed navigations and cache-first for same-origin static assets (⚠️ in practice **every** same-origin GET, including RSC payloads and `/api` GETs. Vendor's copy was narrowed to `/_next/static/` on 2026-09-14 and booker's was not; see the TODO in `.plans/2026-07-18-booker-vendor-pwa-readiness.md` Notes), with cross-origin requests (Supabase, Realtime, PayMongo) explicitly never intercepted or cached. A dismissible "Install App" banner (`components/layout/InstallPrompt`) offers a real one-tap install on Android/Chromium, instructions-only on iOS Safari, or a "reopen in Safari" message on other iOS browsers. **Known gap specific to booker:** the Step 6 PayMongo redirect leaves the app's origin — in standalone mode, the return trip from PayMongo's hosted checkout page is not guaranteed to land back inside the installed app window (may open in a browser tab instead); the booking record and webhook `is_paid` flag remain authoritative regardless, so this is a cosmetic risk, not a data-integrity one, but it has not yet been live-tested on real devices. See `.plans/2026-07-18-booker-vendor-pwa-readiness.md`.

#### Payment, cancellation and refunds (2026-10-03/05)

- **Cancel a booking** — unpaid only, free while `pending`, up to 24 h before once `confirmed`
  (`booker_cancel_booking`). ⚠️ The conditions live in the RPC, not the trigger, because the
  trigger cannot tell a booker-initiated write from any other.
- **Request a refund** — paid bookings, **before delivery only** (`pending`/`confirmed`).
  ⚠️ After delivery a booker's only route is a complaint, and Command decides. Mutually
  exclusive with Cancel; a booking never offers both.
- **"Pay now"** on an unpaid `pending` booking — an abandoned or failed checkout can be paid
  from Activity. ⚠️ Before this the wizard was the **only** caller of `create-session`, so such
  a booking could not be paid at all — and cancelling did not help, because
  `bookings_no_duplicate` keeps a cancelled row's slot key and the same booker cannot rebook it.
- **The payment return no longer claims success on a redirect.** It reads `is_paid`; a booking
  that has not settled says *"We're confirming your payment"*.
- ⚠️ **An unpaid booking still holds its slot indefinitely** — there is no expiry. Parked as B1
  in `.plans/2026-10-04-booker-payment-lifecycle.md`, handed to the kiosk checkout plan.

#### Explore (2026-10-04)

- Offerings with **no bookable date** carry a "No dates yet" chip (`get_unbookable_offerings`).
  Marked, not hidden: 25 of 35 in local seed data are unbookable, mostly because a vendor has
  published no schedule yet, and hiding them would erase most of the catalogue.
  ⚠️ **Date-range offerings (day / week / month) count as bookable while `end_date` is null or
  today or later, whatever their `start_date`** (migration `20261216000001`, ISS-09). Before that
  migration a one-time schedule needed `start_date >= today`, so a range that had started was
  chipped while its Dates step offered it. Time-granular one-time schedules keep the old rule.

#### Shared offering links (2026-11-19)
Plan `.plans/2026-11-19-offering-share-links.md`; design preview `.plans/previews/offering-share/`.
- **Share** on the offering page (beside "Back to results") builds `<booker origin>/?offering=<uuid>`
  and opens the system share sheet, or copies the link with a toast where there is none.
- **A signed-out visitor opening the link sees a public offering page instead of the login page**
  (`components/explore/PublicOfferingPage/`): photos, name, category, duration, division, description,
  vendor name and city/province, price, and **"Sign up to book"** / **"Log in"**. No slots, address,
  hours, staff, requirements, agreements or booking control. Data comes from the anon-callable
  `get_public_offering` (see `auth-and-roles.md`). Unavailable links show one neutral "no longer
  available" page; a failed call shows "try again".
- Sign-up and log-in keep `?offering=`, so the visitor lands on that offering, signed in, with booking
  intact. The parameter is then stripped, so a refresh goes to Home. A signed-in booker opening a dead
  link gets a toast.
- ⚠️ Booker still has **no general URL routing**: `?offering=` is the only parameter it reads (plan D10).
- Limits: a pasted link previews as the generic Booker app in chat apps (no per-offering metadata,
  plan D12). The sign-up/log-in screens have no "back to the offering" link (plan F19).

#### Shared vendor page (2026-11-29)
Plan `.plans/2026-11-29-vendor-offerings-share-page.md`. Live in production 2026-12-01 (booker 0.34.0).
- `/?vendor=<uuid>` opens a **public vendor page** for a signed-out visitor
  (`components/explore/PublicVendorPage/`): the vendor page's header (name, division, city,
  province) and a grid of its active offerings as the usual result cards. No address, phone, hours or
  tagline. Data from the anon-callable `get_public_vendor_offerings` (see `auth-and-roles.md`).
  The vendor's logo and banner come from a second call, `get_public_vendor_branding`; if it
  fails or is slow the page opens without them (plan `2026-12-27-vendor-branding.md`).
- Tapping a service **pushes** `?offering=<uuid>` and shows the public offering page above, so
  sign-up and log-in return to that service's booking page; browser Back returns to the vendor page.
- Signed in, the link opens the normal vendor page; an unknown or inactive vendor gives a toast.
  Unknown or inactive vendor signed out → one "This page is no longer available" page; a vendor with
  no active offerings → its header and "This vendor has nothing bookable right now."
- ⚠️ Booker now reads **two** URL parameters, `?offering=` (wins when both are present) and `?vendor=`.

#### Closed dates (2026-12, schedule blocking)
Plan `.plans/2026-12-04-schedule-blocking.md`. A vendor closure appears as **Unavailable** (striped, ×) on the offering calendar, with the vendor's comment shown when the day is tapped. An offering-page notice covers closures starting within 30 days. A closed day is refused at placement, and a booker who had the calendar open gets the comment in a toast and goes back to step 1. Part-day closures remove only the times inside the window. The booker reads closures only through `get_schedule_blocks()`. Full rules: `architecture/booking-flow.md` → "Closed dates".

### What Is Live vs. Mock

| Feature | Status |
|---------|--------|
| Booking wizard (Steps 1–4: Schedule → Documents → Review → Pay) | ✅ Supabase-wired |
| Booking written to DB on confirm | ✅ Supabase-wired (Step 4, Pay) |
| Home storefront: divisions grid, Available today, Book again, vendors in your city | ✅ Supabase-wired (2026-09-27) |
| Home "Popular this month" | ✅ Supabase-wired (2026-09-27) — `get_popular_offerings`, a `SECURITY DEFINER` counts-only RPC, because RLS cannot give a booker a cross-booker count. ⚠️ This row said "Not built — blocked on the D26-gate" until 2026-10-16; the gate was approved and the shelf shipped on 2026-09-27. Since `20261016000001` it narrows by **`city_code`**, not the city name (331 of 1,634 municipalities share a name, so the name-keyed version pooled them) |
| Activity tab (stat strip, Needs you, Up next, resume draft, booking list) | ✅ Supabase-wired (2026-09-27); the strip is derived in memory, no second query |
| Explore: search, city + division filters, vendor page, offering page | ✅ Supabase-wired |
| Location picker (`Where`) — city, optional barangay, "Use my location" | ✅ Ships (2026-10-15, barangay + device added 2026-10-17). Static PSGC reference data in `booker/public/`, **no query and no table** — the full 1,634-municipality tree, plus 1,634 per-city barangay shards fetched **one city at a time** (never the whole 1.7 MB tree). ⚠️ **"All of \<city\>" is always available** — narrowing to a barangay is optional and reversible. ⚠️ **No vendor counts on barangay rows** (near-me F27), unlike city rows: at barangay granularity a count is usually 1, which points at one business's neighbourhood. The chip reads `Barangay · City` |
| Proximity / "within N km" filtering | ❌ Not possible, and **deliberately never will be** — no coordinates on `vendors`, no PostGIS, and no vendor address is ever sent to a geocoding provider. ⚠️ **Membership-based proximity DOES ship** (2026-10-15, extended 2026-10-17): a **five**-tier barangay/city/province/region ranking with labelled groups, plus an optional barangay in the picker and a device-derived **city suggestion** the booker confirms. ⚠️ **No distance is shown anywhere** — centroid distance orders within a tier and is never rendered. See "How far 'near' is allowed to go" above |
| PayMongo payment integration | ✅ Live — Checkout Sessions; webhook sets `is_paid` on confirmation |
| Booking history (now on Activity) | ✅ Supabase-wired (fetched on login); status updates **live** via Realtime (no refresh needed) when a vendor confirms/rejects/cancels |
| Needs you widget (was "Offering Status") | ✅ Live — bookings with acknowledgement / flag actions |
| Booking acknowledgement ("Yes, all done" / "I've returned it") + flag | ✅ Live (2026-08) — via the `acknowledge_booking()` and `raise_booking_dispute()` RPCs, the booker's only write paths to `bookings.status`. See `booking-flow.md` |
| In-app notifications | ✅ Live — bell icon, panel (main + archive views), Realtime delivery + arrival toast, optimistic read/archive/delete |
| Installable PWA (manifest, icons, offline fallback, install banner) | ✅ Live — machine-verified (Chrome installability check, offline fallback, install-flow logic); real Android/iOS device install, and specifically the PayMongo checkout round-trip in standalone mode, still need physical-hardware verification |
| Document uploads | ✅ Live (2026-10-03) — private `booking-documents` bucket plus a `booking_documents` row each |
| Payments page (period presets, filters, month groups, receipt, pagination) | ✅ Supabase-wired (derived from bookings), 2026-09-26 |
| Payments CSV export + print view | ✅ Live — RFC 4180 with a BOM; the print view renders the whole filtered set, because the screen list is paginated |
| User profile editing | ❌ Not implemented |
| Booking cancellation | ✅ Live (2026-10-03) — unpaid bookings, via `booker_cancel_booking()` |
| Booking reschedule | ❌ Not implemented |

### Known Gaps

- ~~**A date-granular offering cannot be booked at all.**~~ ✅ **Fixed 2026-10-03/04.** The
  wizard gained the mode (one date plus a quantity), the Offering page gained a working
  "Check dates". The December 2026 duration picker replaces the old “N left” summary
  with an overlap-aware continuous maximum and custom whole-unit input; it is on
  production since 2026-12-09.
  ⚠️ **It shipped behind a dead gate for a day**: `hasDateSchedule` was declared and never
  set, so "Check dates" was disabled for **every** such offering and nobody could reach the
  mode. `OfferingPage` fetches on mount and had **no fixture**, so nothing caught it. Since
  2026-11-05 the gallery's `offeringphotos` mode renders it, with every Supabase read answered by
  `visual-tests/photo-aspect.spec.ts` (layout) and `visual-tests/offering-viewer.spec.ts` (viewer keys,
  focus, end states, broken photo) through `page.route`. Those cover the **photos only**; slots and
  the date mode are still untested there.
- ~~**Document uploads not persisted.**~~ ✅ **Fixed 2026-10-03.** Files now go to the private
  `booking-documents` bucket with a `booking_documents` row each, sent once the booking row
  exists. ⚠️ The gap was worse than this line said: the step reported *"N of M required
  uploaded"* while discarding the `File` on selection, so it was affirmatively wrong rather than
  merely incomplete. ✅ **And the vendor can now read them** (C1, 2026-10-04): a "Customer documents" section on
  the vendor's booking detail. The loop is closed end to end.
- ~~**Vendor map has no vendor markers.**~~ **Resolved 2026-09-22 by removal** — the map is gone
  (plan D4, S6-a; `leaflet` and `react-leaflet` uninstalled). Directions are a Maps link and
  location is a city filter. ⚠️ **Both halves of that sentence are now out of date (2026-10-17).**
  A map is back — **MapLibre on OpenFreeMap**, with **city** markers carrying vendor counts, never
  vendor pins — and location is a city **plus an optional barangay**. The underlying fact still
  holds: `vendors` has no `lat`/`lng`. ⚠️ But it no longer blocks proximity — proximity ships as
  **PSGC membership** (five tiers) ordered by administrative **centroid**, needing no vendor
  coordinates. What `lat`/`lng` would buy is **per-vendor** distance, which is deliberately not
  wanted: see "How far 'near' is allowed to go" above, and plan
  `.plans/2026-10-14-booker-near-me-discovery.md` **P2**, which stays parked behind both a migration
  and a licensing review.
- **PWA install/payment behaviour on real devices not yet confirmed.** The manifest, service worker, and install-banner logic are machine-verified (Chrome's own installability check reports zero errors), but an actual home-screen install-and-launch on real Android/iOS hardware, and specifically **the PayMongo checkout round-trip from an installed standalone app**, still need physical-device testing before this is considered fully done.

- **Found 2026-09-18/20 while planning the redesign** (details in
  `.plans/2026-09-18-booker-home-search-redesign.md`). ⚠️ The first four are **fixed**; the last
  is the one still open:
  - ~~Step 3's "spaces left" ignores other bookers~~ — **fixed**: occupancy is counted by a
    `SECURITY DEFINER` RPC, because a booker can only read their own `bookings` rows (plan F1).
    Still wants a staging check against real concurrent bookings.
  - ~~The auto-confirm countdown ignores the service-date gate~~ — **fixed**: the countdown now
    follows the DB rule, which never auto-confirms before the booked date (plan F2).
  - ~~Transactions' "Total Spent" counts unpaid and cancelled bookings~~ — **fixed** in the
    Payments rewrite; totals count money received, over the filtered set (plan F14).
  - ~~`getBookings()` is unpaged~~ — **fixed**: paged via `fetchAllPages` (plan F17).
  - ⚠️ **Still open — `/api/payment/create-session` does not check `is_paid` or status**, so two
    checkouts for one booking could both be paid (plan F3). Nothing in the UI retries payment
    today, which keeps it latent; "retry payment" is parked as P2 *because* of this.

- **Left deliberately after the redesign** (plan I42, I43, and the S7 measurement):
  - **Touch targets below 44px (AAA) across the shell**, though nothing is under the 24px AA
    minimum any more. ⚠️ **Two claims here were corrected on 2026-10-02:** the "hero search
    button is 288×25" figure is gone twice over — the 25px collapse was a *bug*
    (`flex: 1`'s `flex-basis: 0%` governing the vertical axis once the row became a column),
    fixed in I43 tier 1, and the control itself is now a search **field** with a 36px submit
    button rather than a button. What remains: the TopBar icon buttons at 34×34 and the filter
    chips at ~32. Measured, not estimated (`booker/visual-tests/a11y-audit.mjs` re-runs it).
    Tier 2 — raising everything to 32px+ — is deferred to the mobile work.

### In flight
`.plans/2026-09-18-booker-home-search-redesign.md` — **S0–S13 shipped**, including the Popular
shelf (I37, 2026-09-27); its build scope is complete and only the deferred polish items above
remain.

`.plans/2026-10-02-booker-ui-fixes-and-explore-proposal.md` — **COMPLETE (build scope)
2026-10-02.** The account-popup fix, the search icon, the division labels, Explore's
all-offerings default and reveal cap, the Activity row layout, the offering-code chip, and Home's
shelf heading extracted to `.db-shelf-head` / `.db-shelf-pipe` in `globals.css` and adopted by
Activity and Payments.

`.plans/2026-10-02-booker-explore-option-a.md` — **COMPLETE (build scope) 2026-10-02.** The
pinned filter bar, marks on the division pills, and the phone layout for the pills and the
shortcut row.

`.plans/2026-09-25-booker-mobile-redesign.md` (DRAFT) carries the same design to
`ezzy-booker-mobile`. It depends on this work for the division colours and the resized assets,
and its Popular shelf waits on the same gate.

### Roadmap (Approximate Priority)

1. ~~Add lat/lng to `vendors` table; show vendor markers on Step 2 map~~ **Superseded 2026-09-21** by the redesign plan's D4: the map is removed; directions become a Maps link and location a city filter. Proximity is parked there (P11, which supersedes P1)
2. ~~**Approve `get_popular_offerings`** (plan D26-gate)~~ **Done 2026-09-27** — approved,
   applied to all three environments, and the "Popular this month" shelf shipped on web (I37).
   The mobile shelf still waits on `.plans/2026-09-25-booker-mobile-redesign.md`
3. ~~Implement real document uploads (Supabase Storage + `booking_documents`)~~ **Done 2026-10-03**
4. ~~Add booking cancellation flow (booker sets status to `cancelled` while still `pending`)~~ **Done 2026-10-03** (`booker_cancel_booking()`)
5. Wallet: `wallet_accounts` + `wallet_transactions` tables; deduct price on booking confirm
6. Display contact info (from `schedules.contact_name`) on booking confirmation and detail screens
7. ~~Push/in-app notifications when booking status changes~~ **Done** — full notifications system live
8. Real-device PWA verification — Android/iOS install-and-launch, and specifically the PayMongo checkout round-trip from an installed standalone app
9. **Divisions need a Command-managed icon** — see `schema.md` → "Division icons"; today the
   14 marks are files in `booker/public/division-icons/`, which no admin can change

---

## Ezzy Vendor — Vendor Portal (`./vendor`)

**Audience:** Vendor administrators  
**Portal name in DB:** `vendor`  
**Default user role:** `vendor-admin` (in `vendor_members`)

### Purpose

Allow vendor administrators to define their service catalogue, set up schedule availability, manage their staff roster, and handle incoming bookings from bookers.

### Current Features

#### Registration Flow (sign up first, then KYC)
Vendor operators sign up in a **2-step** flow on the login screen: business details (including a required **division** pick — see `schema.md`'s `divisions` table) → account setup + policy consent → **Create account**. That creates the account and a `pending_activation` vendor (`POST /api/auth/register`), signs the vendor in, and shows a one-time **welcome step** ("You're signed up! / Welcome to Ezzy": **Do it later** or **Start verification →**, 2026-10-01), then the **KYC form** — applicant type (company/individual) → documents → identity (Valid ID + Selfie with ID via camera) → review — submitted signed in through `POST /api/kyc/submit`. Since 2026-10-19 the documents step holds **fixed required upload slots** instead of free-text document names (`.plans/2026-10-19-vendor-kyc-document-labels.md`). As settled on 2026-10-21: a **company** attaches a DTI/SEC Document and a Mayors permit (stored as `dti-sec-document`, `mayors-permit`; the first was "DTI Document" / `dti-document` until 2026-11-15, and older rows keep that label) and gives **no accreditation number** — that field is gone from KYC, and the submit route no longer writes `vendors.accreditation_no`, so Command's vendor form is the only place it is set. An **individual uploads nothing — the documents step is skipped for them**, so their wizard is three steps and their packet is the two identity photos alone. No slot asks for an ID; the identity step already photographs one. The resubmit editor is still free-text, so historical documents keep their own labels. The dashboard opens only when the vendor is **active AND its KYC is approved**; until then every login and reload shows the KYC surface (form / under review / resubmit / awaiting activation). Revised 2026-09-30 (`.plans/2026-09-30-vendor-signup-before-kyc.md`) — before that, no account existed until a single 6-step form including KYC was submitted. Full detail: `vendor-kyc.md`.

**Division deep link (campaign URLs).** `https://<vendor-host>/?division=<slug>` opens the registration flow with that division already selected on step 1. The parameter takes the **division slug** (`ezzy-drive`, `ezzy-care`, `ezzy-well`, … — see `schema.md`'s `divisions` table), never an id or a display name, and matching is forgiving: `ezzy-well`, `ezzywell`, `EzzyWell` and `ezzy_well` all resolve, because the hyphen is the first thing to go missing in a hand-written campaign link. An unknown or absent slug does nothing at all — the plain login screen, indistinguishable from passing no parameter. The slug resolves to a numeric `division_id` once; that id is what the form holds and what the server validates, so the slug is a **lookup key only** and is never stored. ⚠️ The parameter does **not** survive in the address bar — the shell rewrites the query string on load, so it is captured at module load before React renders (`lib/divisionDeepLink.ts`, and see conventions.md "The shell owns the query string"). It is also **one-shot**: it applies to the first registration surface of a page load and not to later remounts. Only the plain sign-in surface honours it — a password-recovery or vendor-picker session carrying the parameter is left alone.

**Referral deep link (affiliate links, 2026-09-18).** `https://<vendor-host>/?ref=<CODE>` opens the registration flow and carries an affiliate's referral code through to submission, so the new vendor is credited to that affiliate. It combines with the division link (`?division=ezzy-drive&ref=NINA2026`) — which is exactly what the `ezzy.ph` WordPress partner-routing plugin emits (`.plans/2026-09-17-wordpress-partner-routing-referral-code.md`). Four properties matter:
- **Invisible.** No field appears on any step (plan D4). The code sits in form state, in the saved draft, and in a hidden `data-testid="referral-code"` input that exists only so tests and support can see it.
- **Forgiving and never refused.** The code is normalised (`nina-2026` → `NINA2026`), and a code that is malformed, unknown or belongs to a suspended affiliate is **ignored in silence**. Since 2026-11-21 the lookup is the database's `resolve_referral_code()`, so an affiliate's **old** codes keep crediting them and the code is snapshotted as used (affiliate plan V1; verified on staging 2026-11-24) — the vendor registers normally and nothing is credited (plan D2). A referral is a credit owed to someone else, so it must never block a signup. The register route logs a warning when a supplied code did not resolve; that log line and the affiliate's panel in Command are the only places a wrong link ever shows up (the panel counts activated vendors only, and says when signups are still waiting — see Command's Users page below).
- **Captured at module load**, like `?division=` (`lib/referralDeepLink.ts`), one-shot, and honoured only on the plain sign-in surface. The URL's code beats one restored from a saved draft; a draft's code is used when the URL has none, so a vendor who resumes tomorrow without the link is still credited.
- **Decided on the server.** `vendor/lib/referralLookup.ts` resolves the code at submit time and `POST /api/auth/register` writes the `vendor_referrals` row inside the same rollback-safe request that creates the vendor. `prepare` deliberately does nothing with it.

#### Overview / Dashboard (fully wired, 2026-08)
One **Period** control at the top drives two labelled groups — **Operations** and
**Earnings** — above the pending-approvals and booking-trends panels.

**Period control** (`components/ui/DateRangeFilter`) — presets Today / Last 7 days /
This month / Last 30 days / This year, plus two date inputs. Defaults to *This month*.
The range lives in the **shell**, not the page, so it survives navigating away and
back. The dashboard passes **no `onClear`**: a range is mandatory here, because every
figure below is a period figure and an all-time count under a period heading is
meaningless. Bookings passes one, because a list with no date filter is its normal state.

> ⚠️ **One control, two clocks.** Operations counts bookings by the day they are
> booked **for** (`bookings.booked_date`); Earnings counts transactions by the day
> money was **received** (`booking_transactions.created_at`). The same dates
> therefore select different rows in each group. Each group states its own clock in
> its caption — "Bookings serviced …" and "Payments received …" — and that wording
> is what makes a single shared control honest. Remove the captions and the two
> groups silently claim to measure the same thing.

**Operations** — three cards. Only one of them follows the Period, deliberately:

- **Pending Approvals** — a *live queue*: everything awaiting a decision, whenever it
  was requested. Ignores the Period, because hiding a request that falls outside the
  selected dates would hide work the vendor still has to do. Drills into Bookings on
  the "Needs you" filter, carrying **no** date range — the count and the destination
  must agree
- **Today's Schedule** — schedules occurring on the current **Asia/Manila** day, so a
  vendor travelling abroad still sees their own business day. Today by definition, so
  also Period-independent; drills into the Calendar with no range
- **Completed** — completed bookings whose service date falls in the Period. The one
  Operations card the control drives, and so the one that carries the range into
  Bookings ("Done" filter + the same dates already applied)

**Earnings** — four cards from `getFinancialsForRange()` (`FinancialSummary`), all
drilling into Transactions with the same range:

- **Gross Income** / **Platform Fee** / **Net Income** / **Payout Released**, related
  by two identities that hold exactly: `gross = platformFee + net` and
  `net = payout + onHold` (`lib/financials.ts`, unit-tested). Read across, they are a
  decomposition rather than four unrelated numbers — which is why Platform Fee sits
  between Gross and Net
- Each shows a **% change vs the previous period** — the previous *calendar month* for
  a whole-month range, otherwise the equal-length block before it. No percentage is
  invented from a zero baseline: `percentChange()` returns null and the card says
  "no prior data"
- **Basis is stated, not assumed.** These figures exclude reversed payouts, and Payout
  counts released + releasable only — a **narrower** basis than the Transactions
  page's own headline. That is why this card says "Gross Income · All payments, incl.
  held" while Transactions says "Collected": the same word on two different numbers
  reads as a bug, two different words do not
- Shows `—` rather than `₱ 0` while loading or on error, so a vendor who earned money
  is never shown a confident zero

**Getting Started guide** — no longer a panel on this page. It is a dialog opened from
the **TopBar**, available on every page (`components/dashboard/GuideModal/`), and
auto-opens once per browser. See "Getting Started guide" below.

> Until 2026-07 this row carried **hardcoded literals**: a fixed `₱ 4,550` "Monthly
> Revenue", a `Apr 2026` caption and a `Apr 23` "Today's Schedule" pinned to a date in
> the past — identical for every vendor on every day. 2026-07 made them real and
> date-scoped; 2026-08 replaced the fixed "this month" scoping with the shared Period
> control and split the row into the two labelled groups above. The narrow
> `getPayoutForRange()` this section used to describe is **gone** — it issued one
> unbounded select and silently understated payouts past PostgREST's `max_rows`
> (measured: 19.7% low on a vendor with 1,253 transactions in range). Its replacement
> `getFinancialsForRange()` pages through `lib/pagedFetch.ts` and reports
> incompleteness rather than hiding it.

#### Offerings Page (fully wired)
- List of the vendor's offerings, grouped or filterable by category
- **Add offering wizard (2026-10-13, plan `2026-10-12-vendor-offering-creation-wizard.md`).** **Add Offering**, and the account-completion modal's *Create offering*, open a five-step wizard: The basics → Price and length → How it works → Check and save → Photos and documents. It has the same fields and rules as the edit form, which it shares (`components/offerings/OfferingFormFields/`): name, code, category, price **per block** (one `duration_minutes` length, labelled e.g. "per 4 hours"; plan `2026-11-21-vendor-offering-price-label.md`), duration as a **quantity + unit** (minute/hour/day/week/month), description, fulfilment pattern, requirements. The unit decides how the offering is scheduled and booked, and a `month` is stated as 30 days at the point of entry. Next stays disabled with the reason in words. A short code already used is flagged under the field as it is typed, and a server `23505` returns the wizard to step 1. A blank price is shown on the review as *Free (₱0)*. **"Save offering" on step 4 is the only write and a point of no return:** step 5 adds the photo and documents against the saved row and has no Back, so details change later through Edit. Closing with unsaved input asks first. The "add a schedule?" prompt appears when the wizard closes after a save. Below 640px the wizard is a full-screen sheet
- Attachments (photo + documents) on an existing offering: the edit form's Attachments section. *Superseded 2026-10-13:* the add form's 2026-09-15 "attachments while adding" flow (it saved the offering on the first upload, plan `2026-09-14-vendor-offering-photo-limit-and-kiosk-offering-cards.md` I6) was removed with the add mode itself (wizard plan F3, 2026-10-14); the edit form is edit-only
- Edit offering
- Toggle offering active/inactive (`is_active`)
- Offering category badges (free-text category; colour from a fixed map + neutral fallback)
- Delete offering, behind an inline confirm on the card. Blocked by the database when schedules reference it (FK `23503`), surfaced as "This offering is used in one or more schedules and cannot be deleted" rather than a raw error. **The refusal renders inside that card's confirmation, under the question** (2026-09-15) — it used to render after the whole grid, which put it below the fold on a full page. It does not auto-dismiss; Cancel clears it. ⚠️ A **booking** reference raises the same `23503`, so the wording says "schedules" either way
- **Live booking count per offering (2026-08)** — a filled badge beside the code and category chips, hidden entirely when zero. Counts **live** bookings only: `cancelled` and `refunded` are excluded, using the same predicate as the schedule page's availability, so the two surfaces cannot disagree. Grouped by `offering_id`, never `offeringCode` — the code is vendor-editable, so grouping on it would move history when a vendor renames one. Derived in-memory from the shell's bookings; no extra query
- **Assigned staff per offering (2026-08)** — a `STAFF` block on the card listing who can deliver it: up to three name chips plus "+N more", **active first**. Non-active staff render muted with their status in text ("Jon Salas · On leave"), never by colour alone, because only *active* staff can be put on a schedule. Renders **nothing** when nobody is assigned — so a slow or failed staff load degrades to silence rather than a false "nobody is assigned". Assignment itself happens from the Staff page (specialties), not here. Derived in-memory from the shell's staff via `lib/offeringStaff.ts`; **no extra query**
  - ⚠️ Matched on **`offering_id`**, via a `specIds` array carried alongside the existing `specs` (codes) on `Staff`. Code-matching is what `ScheduleFormModal` does and looks like the obvious reuse, but it breaks here: `specs` is captured at shell-fetch time while `handleSave` updates the offerings array locally without refetching staff, so **renaming a code from the Edit button inches away would make every chip vanish** until reload. An id cannot change on rename
- **Performance modal (2026-08)** — a "Performance" action on each card opens a small lifetime summary for that offering: **Gross income · Net income · Paid bookings · Avg per booking**, all on one basis (every paid, non-reversed transaction), with a caption carrying the completed count, the amount still on hold and any reversed exclusions. All time; no date control — Transactions already offers an offering filter with a range for period analysis
  - Reads `getOfferingFinancials()` (`services/transactions.service.ts`), which reaches the offering through `bookings!inner(offering_id)`. The **`!inner` is load-bearing**: without it PostgREST filters the embedded object but still returns the parent row, and every offering would show the vendor's entire ledger. Verified against a real database — the same query without it returned 35 rows/₱35,660 for an offering that has 1 row/₱810
  - Sums are delegated to `summariseFinancials()`, the same unit-tested reducer the dashboard uses — no second copy of the money rules. The "still on hold" figure in the caption is labelled **net**, because `onHold` is after-fee while the headline tile beside it is gross
  - Five render states, not three: loading, error, **empty** (no payments yet), **reversed-only** (every payment reversed — the offering *has* sold, so "No payments yet" would be false), and ready. The average is only ever computed under `ready`, which is exactly `countedRows > 0`
- **Post-save schedule prompt (2026-08)** — after an offering saves, a small dialog states *"Offering saved"* and offers the schedule as an optional next step. Shown on create **and** edit; never on a failed save, which is a property of the existing control flow rather than a guard (every failure path in `handleSave` returns before the prompt is set). Dismissing it (`Not now`, Escape, or the overlay) leaves the app in exactly the pre-feature state
  - **Three actions, not two.** An offering may have many schedules — `schedules.offering_id` has no unique constraint and the schema names no "current" one — so the button is **Set up schedule** (none), **Update schedule** (exactly one), or **View schedules (N)** (several). The label and the destination come from one call to `lib/offeringSchedules.ts`, so a button cannot promise an edit form and deliver a list. With several, the Schedule page is filtered and **no modal opens**: there is no non-arbitrary schedule to pick, and the button says so
  - "Has a schedule" means has an **active** one — the count comes from the shell's array, which is `is_active = true`. Deliberately different from `countSchedulesForOffering()`, which counts every row because it answers the duration-flip question instead. Both are right for their own caller
  - Costs **no query**: the shell already holds every active schedule, the same way the booking counts and staff chips above are derived

#### Sharing an offering (2026-11-19)
Each **active** offering card has a **Share** button (icon-only on phones, like Performance). It
builds a link to **Booker's** public offering page — `NEXT_PUBLIC_BOOKER_URL` + `/?offering=<uuid>` —
never to vendor, and shares or copies it. Hidden for an inactive offering (its link would only say
"no longer available") and when `NEXT_PUBLIC_BOOKER_URL` is unset. Plan
`.plans/2026-11-19-offering-share-links.md` B4.

#### Share your offerings (2026-11-29)
A card at the top of **Overview** (the first tab on phones) shows the vendor's public Booker page link,
`NEXT_PUBLIC_BOOKER_URL` + `/?vendor=<vendor id>`, with **View** (opens it in a new tab) and **Share**
(share sheet, or copy with a toast). It follows the selected vendor and renders nothing when
`NEXT_PUBLIC_BOOKER_URL` is unset. `components/dashboard/ShareOfferingsCard/`. Plan
`.plans/2026-11-29-vendor-offerings-share-page.md` B4; live in production 2026-12-01 (vendor 0.64.0).

#### Schedules Page (fully wired)
- Calendar/list view of active schedules, **week starting Sunday** (2026-08)
- **Day markers (2026-08)** — a dot per distinct offering category on that day, plus a guaranteed dot when the day has bookings, capped at three. Each cell is a real `<button>` with an `aria-label` naming its contents ("23 — 2 schedules, 1 booking"), because a 4px dot cannot carry meaning by colour alone. Which days are marked comes from `lib/occurrence.ts`, **not** an inline filter — see the note below
- Add schedule form: title, offering picker, staff picker, and then **one of two shapes chosen by the offering's duration unit** — an hourly offering gets a date, an availability window, recurrence and days-of-week, with a **live preview of the slots that window produces** (and any unused remainder); a day/week/month offering gets a date range and no time controls at all. Switching offering mid-form clears the abandoned mode's fields rather than merely hiding them
- Changing an offering's duration **unit** is blocked while schedules reference it — the flip would leave them deriving zero slots. Narrowing a schedule's window instead *warns* with a count of bookings that fall outside it: those stay valid and must still be honoured
- Recurrence options: none / weekly / biweekly / monthly
- Filter by offering or staff
- Edit and delete schedules
- **Per-slot availability in the day panel (2026-08)** — each derived slot lists as `09:00–10:00 · 2 of 5 left`, or `Full`. Date-granular schedules show a single "This date" row. Occupancy is counted by **overlap**, matching `check_booking_placement()`: a multi-unit booking consumes every slot it covers, and a multi-day booking every date in its span
- **Arriving from an offering save (2026-08)** — the page accepts a `PageIntent.schedule` handoff (see *Shell navigation* below) and opens on the right thing: the form preselected to that offering in create mode, or in edit mode loaded with its one existing schedule. When the offering has several, the page filters to it and opens nothing
  - The handoff is applied **inside** the `getOfferings` callback, not before it. Two things depend on that ordering: the offering cannot be preselected until the array containing it exists, and `useScheduleForm`'s seeding effect re-runs whenever `offerings` changes identity — opening the modal first would let the array land mid-edit and reset fields the vendor had typed into. ⚠️ Reordering this to "open, then fetch" reintroduces both
  - The page filter is seeded **only when the offering has a category**. The offering pills render only while a category is selected, so filtering by an uncategorised offering would leave an active filter with no visible control to clear it
  - Every lookup degrades rather than throws: an offering missing from the fetch drops the whole handoff, and a `scheduleId` that no longer resolves falls through to create mode — coherent, because the offering genuinely has no active schedule left to edit

> **The occurrence rule lives in four places** — `check_booking_placement()`
> (`20260803000005`, the authority), `booker/services/schedules.service.ts`,
> `vendor/lib/occurrence.ts`, and the test that asserts the last two agree across a
> full year. Four copies is forced: `AGENTS.md` forbids cross-app imports and the
> first is plpgsql. `vendor/lib/occurrence.test.ts` is the drift alarm — if it fails,
> reconcile all four rather than patching whichever side is red.

- **Blocks — closing dates (2026-12, schedule blocking).** A section under the calendar on wide screens (after the schedule list on phones). **Add a block**: pick one or more time-based or date-based schedules, a first and last date, a whole-day or daily-window closure, and a required comment of 1–280 characters that bookers read. **Review** before **Save**. A saved block shows as striped "Blocked" (or "Part day") on the calendar and as a card: Upcoming, In progress (read-only) or Ended (read-only). Edit and Remove apply to the whole group and only before the block starts.
  - **Overlaps:** a save over live bookings is refused and lists them. An unpaid booking can be cancelled from the list (the booker is emailed "Booking Rejected" with the comment). A paid booking shows "Paid: Command refunds it first" and has no Cancel; Command refunds it first.
  - Kiosk: a closed day shows "No times". Booker side: `architecture/booking-flow.md` → "Closed dates".

#### Calendar Page (fully wired)
- Monthly calendar view showing schedule dots and booking indicators
- Click a day to see schedules and bookings for that day in a side panel
- Reads the shell's real `bookings` and `schedules` (`AppShell` → `<CalendarPage bookings schedules />`); day markers come from `getDayMarkers()`, which derives dot colours from the data rather than a fixed category vocabulary
- Reached from the sidebar only — absent from `MAIN_TAB_PAGES`, like Transactions and Vendor Profile

#### Staff Page (fully wired)
- List of the vendor's staff, with a stat bar counting Active / On Leave / (Inactive, only when non-zero) / Total Clients
- Add/edit staff form: name, phone, email, experience, specialties (offering codes). **No licence-number field** — an earlier revision of this document listed one; it has never existed in `StaffFormModal`
- Validation: name required. `canSave` gate on the form — disabled until it is met
- Status pill on each card **cycles** active → on-leave → inactive on tap, optimistically, reverting with a toast on failure
- **Status filter (2026-08)** — `All · Active · On Leave · Inactive` via the shared `FilterTabs`, defaulting to **All**, composing with the search box rather than replacing it. All four tabs render at every count, including Inactive at zero: the stat bar hides its Inactive *stat* at zero, which is right for a stat and wrong for a control. No badge counts are passed — `FilterTabs` renders badges in red, which in this app means *work outstanding*, and a red number beside "Active" would read as an alert
  - A card leaving the list when its status is toggled is **correct**, not a bug: it no longer matches the filter, and the stat bar above updates in the same moment as the feedback
  - `FilterTabs` gained an optional `label` here, rendering `role="group"` + `aria-label` (the pattern `DateRangeFilter` already used). Without it the tabs are an unnamed run of buttons whose labels collide with the status pill on every card — "Active" matched three controls
- **Three zero states, never one (2026-08)** — "could not load your staff" / "no staff yet" (offers Add Staff) / "no staff match this filter" (offers Clear filters). A single "no staff found" would state a **falsehood** whenever the fetch failed, which is why `getStaff()` now returns `{ data, error }` instead of swallowing the error and returning `[]`, and the shell carries a `staffError` alongside the array — the same reasoning as `bookingsStatus`. A failed *refresh* after a successful save is treated differently: it keeps the list on screen and raises a toast, because blanking a roster over a refresh failure is worse than showing slightly stale rows

#### Bookings Page (fully wired)
- Incoming booking list with **six lifecycle filter tabs**, not one tab per status. `BOOKING_FILTERS` (`lib/utils.ts`) groups the nine statuses by what the vendor has to *do*: **All**, **Needs you** (`pending`, `returned`), **Active** (`confirmed`, `fulfilled`, `in_progress`), **Done** (`completed`), **Issues** (`disputed`), **Closed** (`cancelled`, `refunded`). Badge counts on "Needs you" and "Issues"
- **Full vendor-side fulfilment (2026-08)** — hand over / mark as done / got it back / undo / flag, with `fulfilActionFor()` in `components/bookings/BookingActions/useBookingActions.ts` (moved from `useBookingRow.ts` 2026-09-12) picking the action from `(status, fulfilmentPattern)` and every label and hint coming from the single `lib/bookingActionCopy.ts` table, so the wording that tells someone *when money moves* cannot drift between clients. (The booker keeps its own table with its own keys and audience — `booker/lib/bookingActionCopy.ts`; `ezzy-vendor-mobile` mirrors the vendor one.) Flagging goes through `raise_booking_dispute()`. See `booking-flow.md`
- **Live updates** — a Realtime `postgres_changes` subscription (`bookings` `INSERT`+`UPDATE`, filtered to the selected vendor) brings in new bookings and status/payment changes (e.g. a booker cancellation, the PayMongo webhook's `is_paid`) without a refresh; the subscription re-scopes when switching between multiple vendors.
- Approve and reject actions write to the `bookings` table; DB triggers log status changes to `booking_status_log`
- Optimistic UI: state updates immediately on approve/reject; reverts on error with a toast notification (reconciles idempotently with the live Realtime echo of the same change)
- Pending count badge on the filter tab. **Badges count the unfiltered list** — no date range, short code or search ever shrinks them, so they cannot understate outstanding work
- Booker name/email/phone come from the `get_booker_contacts` RPC, not a `profiles` join (profiles RLS does not let a vendor-admin read booker profiles). *Corrected 2026-09-12 — this line previously said "profiles join"*
- **Service-date range, sort, search and short-code filter (2026-08 / 2026-09-12)** — all client-side over the fully-paged `bookings` array the shell already holds, so they cover the vendor's whole history with no extra query. Pipeline: status tab → service date → short code → search → sort.
  - **Sort** defaults to **Date — latest first** (by `bookedDate + startTime`, the day the session is booked FOR); soonest-first, customer A–Z and offering A–Z remain in the select
  - **Search** (`lib/bookingSearch.ts`, unit-tested) matches a substring of customer name/email/phone and offering name/code. Two stricter rules exist because the loose versions return noise: the **booking reference matches by PREFIX, ≥4 characters** (an id is hex, so a substring match would hit most bookings), and **digits-only phone matching applies only to a phone-shaped query** with ≥4 digits, including `0917…` ↔ `+63 917…` via `samePhone()` shared with kiosk close-out
  - **Short code** filters on the offering's `code` (unique per vendor). The selected code stays in the options even if no booking carries it any more, so the select never renders blank
  - A filter that matches nothing shows *No matching bookings* with **Clear filters** (search, code, dates — never the status tab); an empty status group keeps *No bookings found.*
- **Booking details modal (2026-09-12)** — clicking a row (or Enter on the customer's name, which is a real `<button>`) opens `BookingDetailsModal` on the **live** row, so an optimistic approve or a Realtime update changes it in place. Clicks on a row's own controls, inside a portalled InfoTip, or with a text selection do not open it.
  - Shows status, source (**App** / **Kiosk**, from `bookings.booked_via`), the **booking reference** (the booking UUID — the same label and value as the kiosk receipt and confirmation email) with Copy, service, when, quantity, booked-on, notes, rejection reason, customer contact, and payment: amount, paid, and — from `booking_transactions` on open — platform fee, payout and the same `payoutExclusionReason()` wording Transactions uses
  - **Agreements**: the document acknowledgements (`booking_acknowledgements`) and the customer's signature from the private `booking-signatures` bucket via a short-lived signed URL, one image per distinct signature. Read-only; both reads were already permitted by RLS/storage policy. The signature sits on a mid-slate ground because the kiosk strokes in its own theme colour
  - **Actions are the row's actions, not a copy**: `useBookingActions` is shared by the row and the modal (`BookingActionButtons` / `BookingActionPrompt`), so permissions, confirmations and service calls cannot drift between the two
  - Split as a container (`BookingDetails` + `useBookingDetails`, which fetches) and a pure modal, so `/ui-gallery?mode=bookingdetails` renders it populated for the visual suite

#### Transactions Page (fully wired, 2026-07)
Payment history and payout accounting for the vendor's own bookings, read from `booking_transactions` joined to `bookings`/`offerings` (booker contact via the `get_booker_contacts` RPC, since `profiles` RLS blocks a direct join for vendor-admins).

- Table: payment date (with the service date beneath), booker (name + email), offering, amount paid, platform fee (amount + the % that applied), payout, current booking status
- **Reached from the sidebar only** — deliberately *not* in the tab strip. That strip already overflows a 390px viewport at five tabs, so a sixth would sit off-screen behind a horizontal scroll with no affordance. Like Vendor Profile, the page is absent from `MAIN_TAB_PAGES` in `AppShell`, so it renders full-width with no strip
- Summary cards — **Collected / Platform Fee / Total Payout** — computed over the *currently filtered* set, so applying a date range doubles as the date-range payout summary. All three are on the **same basis** (payable rows only), so `Collected = Platform Fee + Payout` always holds, and each caption states the basis it covers ("27 of 33 transactions") **and the period it covers** ("01 Jul 2026 – 31 Jul 2026", or "all time"). Naming the dates is not decoration: without it the cards read as fixed all-time figures and the date range looks like it only filters the table
- **Payout period control (2026-07)** — an always-visible card *above* the summary cards holding presets (This month / Last month / Last 30 days / This year / All time) plus paid-from and paid-until inputs. It sits above the totals so the period and the figure it produces are visible together, and it is deliberately **not** in the collapsible Filters panel — it is the page's primary control, not a refinement. The panel keeps offering only; the date inputs must not be duplicated back into it
- **The date range is applied server-side**, in the `booking_transactions` query, using Asia/Manila day bounds (`>= from 00:00+08`, `< day-after-to 00:00+08`). Search and offering stay client-side *within* the fetched range — so search matches within the selected period, not the whole ledger. This split is deliberate: filtering the range client-side would mean narrowing it could never recover rows past the fetch ceiling, making the truncation banner's own advice impossible to follow
- Range changes are debounced and guarded by a request sequence number, so a slower earlier request can't land last and leave the table showing a period the user has moved off. While a new period loads, the totals dim and their caption keeps describing the **loaded** range, never the pending one
- Search across booker name/email/phone and offering; filter by offering and by the payout period; paginated at 10/page, newest first (no column sorting — deliberately out of scope)
- **An empty period is not an empty ledger** — "No transactions yet" is driven by the vendor's *unfiltered* transaction count, so a period matching nothing falls through to "No matching transactions" with the period control and a Clear filters button still on screen. Keying that state off the filtered rows instead would strand the user on a card with no controls to widen the range
- **Pending, cancelled and refunded transactions stay listed** (the payment really happened) but are excluded from the payout/fee totals, with the payout struck through and the card noting "Excludes N pending/cancelled/refunded". `pending` is excluded because the booker pays at booking time: counting it would credit a vendor for work they have not yet accepted. The single rule lives in `isPayable()` (`lib/utils.ts`), exhaustive over `BookingStatus` so a new status forces an explicit decision; `payoutExclusionReason()` beside it supplies the per-row tooltip, since a struck-through *pending* payout means "not yet" while cancelled/refunded means "not ever"
- **Partial data is never presented as complete** — the service pages `booking_transactions` explicitly against an exact count (PostgREST caps responses at `max_rows` and signals it with HTTP 206, which `supabase-js` does not surface as an error), and orders by `created_at, id` so ties can't shuffle rows across page boundaries. Past a 10,000-row ceiling the page shows a banner naming both counts instead of a total covering only what was fetched. A failed `get_booker_contacts` RPC likewise raises a banner rather than silently blanking the booker column
- **Print / Save PDF** — browser-native `window.print()`, no PDF dependency. Renders the data a *second* time, unpaginated, so a printed or PDF-exported report contains **every row matching the active filter** rather than just the on-screen page. The printed header carries the vendor name, the active filter description, the transaction count, a generated timestamp, and the totals
- **Warnings print too.** The truncated-fetch and failed-booker-lookup notices are rendered into the printed report as well as on screen, as bordered text rather than colour (browsers drop backgrounds). The PDF is the artifact most likely to be filed or reconciled against a bank statement, so it is the worst place to drop a warning that the totals are understated
- Dates are filtered and displayed as **Asia/Manila** calendar dates (`toPhDate`), with both range bounds inclusive of the whole local day — a raw UTC comparison would file a 07:00 PH payment under the previous day
- Fee percentages are **not** recomputed at read time; each row shows the rate snapshotted when it was paid (see `schema.md` → `booking_transactions`)

#### Getting Started guide (2026-08)
A dialog opened from the **TopBar**, so it is reachable from every page rather than
only the dashboard. Auto-opens **once per browser**, keyed on the same `localStorage`
flag the old inline panel used — a vendor who already dismissed the panel is not
onboarded a second time because the guide changed shape.

- **Nine tabs** (was seven; **Closing** added 2026-08-23, **Kiosk** added 2026-09-12):
  Dashboard · Bookings · Offerings · Staff · Schedule · Transactions · Completing · Kiosk ·
  Closing. Order follows the app's own navigation, with Kiosk after the pages because
  Kiosk Mode is the sidebar's last entry. Approving/rejecting is covered **inside
  Bookings**, not as its own tab, because that is where the vendor does it
- **Kiosk** (2026-09-12) documents activation and eligibility, what customers see (including
  the idle reset and its pause while a document is open), finishing a booking, staff exit,
  offering photos (cover only), written and uploaded documents, and signatures (found under
  Agreements in the booking details modal). Its item in `guideItems.ts` carries a comment
  citing the code behind each claim, and deliberately makes **no** claim that editing a
  document changes its version — it does not
- Built on **Radix Dialog + Tabs** — both packages were already dependencies, and Radix
  supplies the focus trap, Escape handling, scroll lock and arrow-key tab navigation that
  the app's old hand-rolled `ModalOverlay` lacked. This was the first modal to move; the
  rest followed on 2026-08-15, `ModalOverlay` was deleted, and **every** vendor dialog is
  now Radix — see `architecture/conventions.md` → Component Conventions for the shape they
  all share
- The tab strip **scrolls sideways** rather than wrapping, and carries a right-edge fade
  mask. From seven tabs on it overflows the 560px dialog at every width, and a hard-clipped
  final tab reads as a rendering fault rather than as "there is more this way". Note
  that a `toHaveCount(7)` assertion cannot see clipping — this was caught by looking at
  the screenshot
- The **Completing** tab's glossary is derived from `lib/bookingActionCopy.ts`, filtered
  to `stage === "fulfilment"` — never retyped. That table is the single source for the
  copy telling a vendor *when they get paid*, shared with the action buttons and their
  "i" popovers. The approval actions live in the same table and must stay filtered out
  of this tab

> **This is documentation, and it is tested as such.** The version replaced in 2026-08
> had drifted badly: it described three booking statuses when there are nine in six
> filter groups, promised "track completion rates over time" (a feature that does not
> exist), and had no Dashboard or Transactions section at all. `visual-tests/pilot.spec.ts`
> now asserts specific *claims*, not just structure — the Dashboard panel's two-clocks
> explanation, the Transactions panel naming the payment-date clock, and Staff carrying
> its statuses — and since 2026-09-12 the Bookings panel's reference-prefix search rule
> and the Kiosk panel's device-lock, cover-photo, Open document, Agreements, Needs you and
> ₱0 claims. A stale guide otherwise fails silently in every way a test can see.
> **Change the guide in the same commit as the UI it describes.**
>
> `ezzy-vendor-mobile` keeps its **own** copy (`src/components/dashboard/GuideModal/guideItems.ts`)
> and has diverged from this one since the rewrite. Separate repos, different feature
> surface (no Offerings or Staff screens) — but the two now tell vendors different
> things about the same product.

> The vendor portal has **no** Wallet page. An earlier revision of this document described one (Balance/Transactions tabs, a `TXNS` constant); no such page, component, or constant exists in the codebase, and this Transactions page is the real home for what that entry described.

#### Packages Page (mock)
- List of offering packages with price, included items, and colour coding
- Driven by `PACKAGES` constant
- Add/Edit/Delete buttons are non-functional

#### Vendor Profile Page (fully wired)
- Display and edit: vendor name, address (Province/City/Barangay pickers, Address Line 1, ZIP Code), phone, email, operating hours, year established, accreditation/license number
- Save changes writes to `vendors` table

#### Settings Page
- On staging 2026-12-04 and production 2026-12-09 (`.plans/2026-12-03-vendor-settings-grouped.md`).
- Grouped overview: Business & payouts (payout details, branding and existing business profile), Preferences (keyboard-operable theme switch), Security, and a separate account closure entry.
- Branding: one logo (1:1) and one banner (3:1), cropped in the browser and saved through `app/api/vendor-branding`. Shown only on the logged-out vendor page. Command's account closure deletes them.
- Payout, password and closure open focused detail views. Onboarding's payout action opens payout directly; Back restores focus to the overview action. Refresh returns to the overview. Payout replacement fields remain blank and saved destinations remain masked.
- SettingsPage uses its companion controller hook and CSS module with existing `sp-*` theme tokens. Existing SecurityCard and AccountDeletionCard own password and closure behaviour.

#### Layout
- Sidebar with vendor name (fetched from DB for logged-in user's vendor)
- Light/dark theme toggle
- Multi-vendor support: if a user is `vendor-admin` at multiple vendors, they can switch between them

#### Legal & policy links (2026-08-19)
Policy text is **not** in this repo — the apps link out to the canonical pages on
`ezzy.ph` (Terms of Use, Privacy Policy, Acceptable Use, Cookie Policy, Refund &
Cancellation, About). One copy for Legal to edit, no redeploy, no drift between
portals. URLs live in `lib/legal.ts` per app (copied, not shared). Two surfaces:
a link row at the foot of the login screen, and an "About & Legal" popover at the
bottom of the sidebar, above the account block — which is also the mobile drawer,
so the tab bar is untouched. See `.plans/2026-08-19-legal-links-and-consent.md`.

Registration **gates on agreeing** at step 6 ("Review & submit") — the vendor set
adds the Refund & Cancellation Policy, since vendors are the party those
obligations bind. Re-checked by `app/api/auth/register/route.ts` before the
account is created. Consent is held in `useLoginPage` state and deliberately
**never written to the KYC draft**: a registration resumed days later must not
restore a pre-ticked box.

#### Shell navigation and the page-intent handoff
**There is no router.** `app/page.tsx` is five lines; `useAppShell` holds a `page: PageId`
and `AppShell` renders one page from a `switch`. Every navigation therefore **unmounts the
old page and mounts the new one**, and several features depend on that.

- `goPage(p, intent?)` navigates and stamps an optional **`PageIntent`** with the page it
  is meant for. `intentFor(p)` returns it only to that page, so a stale arrival cannot
  leak onto a surface it was not addressed to
- The intent is **consumed once, at mount** — destination hooks seed their own state from
  it with a lazy `useState` initialiser (`useBookings`, `useTransactionsPage`) and then own
  it. It is deliberately not a shared filter store: two pages reading one mutable range
  would mean clearing a filter on Bookings silently changed Transactions
- Three carriers today: `range` and `status` (dashboard drill-downs into Bookings and
  Transactions) and `schedule` (the Offerings → Schedule handoff described above)
- ⚠️ **`range` and `status` round-trip through the URL; `schedule` deliberately does not.**
  `serialiseAppParams` writes only `page`/`from`/`to`/`status` and `parseAppParams` accepts
  only those, so a schedule handoff can be neither bookmarked nor forged — a query
  parameter that re-opens a modal would re-open it on every load of a saved link
- The URL is a **mirror of shell state**, written with `replaceState` from an effect, not a
  source of truth. Adding page keep-alive or component caching to the `switch` would
  silently break every mount-seeded arrival above

#### Progressive Web App (2026-07, live)
Installable to a home screen on Android and iOS. `app/manifest.ts` (Next's native metadata route) declares name/icons/`display: "standalone"`; a hand-rolled service worker (`public/sw.js`, no dependency) serves a self-contained `offline.html` fallback on failed navigations and cache-first for fingerprinted build output (`/_next/static/`) **only**. Cross-origin requests (Supabase, Realtime) are never intercepted or cached, and neither are same-origin Next RSC payloads (`?_rsc=`) or `/api` GETs, so bookings, KYC and account-deletion data are never shown stale. Before 2026-09-14 (`offline-v1`) the handler cached every same-origin GET: a cached RSC payload stopped client navigations from committing, and `/api/account-deletion` eligibility was served stale. `offline-v2` limits caching to `/_next/static/` and evicts the old cache (`.plans/2026-09-14-vendor-kiosk-next-customer-reset.md` I3). A dismissible "Install App" banner (`components/layout/InstallPrompt`) surfaces the option in-app: a real one-tap install on Android/Chromium via `beforeinstallprompt`; instructions-only on iOS Safari (`beforeinstallprompt` has no iOS equivalent — Apple has never implemented it) or a "reopen in Safari" message on other iOS browsers. Dismissal persists via `localStorage`; the banner hides automatically once installed. Booker has the identical setup (see its own Current Features above). **Command gained the same setup on 2026-08-18** (`.plans/2026-08-18-command-vendor-nav-branding-responsive.md` B5) — it was previously excluded as a desktop admin tool. See also `.plans/2026-07-18-booker-vendor-pwa-readiness.md`.

#### Kiosk Mode (`/kiosk`) — added 2026-08-29

A customer-facing surface inside the vendor app, for a tablet at the front desk: a
walk-in picks an offering, a time, gives their details, accepts any documents (signing
where required) and pays, without staff involvement. Started from the sidebar's **Kiosk
Mode** item.

**It is a separate route, not a page of the shell, and that is structural.** `AppShell`
renders Sidebar/TopBar/TabBar around every `PageId`, so a kiosk expressed as a page would
keep the admin surface *mounted* behind it, one state bug from visible. `app/kiosk/` is a
sibling route that imports no admin component at all. The sidebar entry is a **link**, not
a `PageId` — `PAGE_IDS` is deliberately untouched.

**Kiosk Mode persists.** A flag in `localStorage` survives reloads, and `AppShell`
redirects `/` → `/kiosk` while it is set, reading it synchronously so no admin chrome
paints first. Without that, `manifest.ts`'s `start_url: "/"` means a tablet reboot or a
PWA relaunch opens the **vendor dashboard** on a device pointed at a customer. Only a
password-confirmed exit clears the flag; a session ending does not.

> ⚠️ **The kiosk hides the portal; it does not lock the device.** A web page cannot stop
> someone typing a URL, and the PayMongo step sends the browser to another origin anyway.
> **Vendors must enable iPadOS Guided Access, Android screen pinning, or Chrome's
> `--kiosk`** — the launcher and the exit dialog both say so, and no wording anywhere
> should imply the app is a boundary.

Related limits worth knowing: a customer who abandons at PayMongo leaves the tablet on a
third-party page that no app-level timer can reclaim (the device kiosk browser's own
idle-return setting is the answer); and a kiosk customer cannot raise a dispute until
they claim the account created for them, since `disputed` requires `v_booker`.

**Documents, idle behaviour and the vendor's view (2026-09-12).**
- **Uploaded documents can be opened** from the agreements step — before, an uploaded PDF or
  image showed only its title beside "I have read and agree". The link is a plain
  `<a target="_blank" rel="noopener noreferrer">` to a signed URL minted **before** the tap
  (Safari's pop-up blocker swallows `window.open` after an await) and re-signed every 240s
  while the step is open; a failed refresh keeps the last good link. Accepting is not gated
  on opening. Written-text documents still show inline. Verified by the user on tablets,
  local and staging
- **The 90s idle reset pauses while the page is hidden** — a document open in another tab or
  in-app browser, or the screen off — and resets immediately on return after more than 10
  minutes away (`lib/kioskIdle.ts`, unit-tested). The payment confirmation still never resets
- **The vendor sees what was agreed**: kiosk bookings arrive `pending`, badged **Kiosk**, and
  the booking details modal lists the acknowledged documents and shows the signature (see
  Bookings Page above)
- **Fixed-height frame (2026-09-15).** `/kiosk` is exactly one viewport tall
  (`KioskShell.module.css` `.root { height: 100dvh }`): brand bar, step header, action bar and
  Staff exit stay on screen and **only the step content scrolls**. The action bar sits in normal
  flow below the content (never over it) and names the chosen offering beside the total. The
  signature step fills the frame instead of scrolling. ⚠️ Do not turn `.root` back into
  `min-height`. The whole document then scrolls and Continue ends up below the offering list
- Photos: **up to five per offering, optional** (since 2026-12-22; one from 2026-09-15 until then;
  `MAX_PHOTOS` in `offeringAttachments.service.ts`, plan `.plans/2026-12-22-offering-gallery.md`). Booker
  shows all of them in its viewer. The editor hides **Add photo** once
  the limit is reached, and shows reorder arrows and the COVER tag only when an offering holds 2+
  photos (offerings uploaded under the old limit keep theirs). The kiosk shows **only the first
  (cover)**, **whole** (`object-fit: contain`, centred, over a blurred copy of the same image;
  2026-09-15). A tile with no photo, or whose photo fails to load, shows the offering's **short
  code** as a blue monogram, sized to the tile and stepped down for 5–6 characters. The editor
  thumbnail also uses `contain`. This was a recorded follow-up in `.plans/2026-08-25-vendor-launch-followups.md` (F14). Plan:
  `.plans/2026-09-14-vendor-offering-photo-limit-and-kiosk-offering-cards.md`
- **The offering step groups by availability (2026-09-12).** "Available today" first (emerald,
  with the next start time and how many times are left), then "Later this week" ("Available
  tomorrow" / "Available on Wednesday", or "Fully booked today"), then "Not available this week"
  as non-tappable rows. "Available" means a free place at a time that has not started. It is
  counted once per customer from one 7-day bookings read (`lib/kioskAvailability.ts`, built on
  the same slot helpers as the time step); if that read fails or is incomplete the plain grid is
  shown instead. The day chips moved to the time step, which opens on the offering's first free
  day and dims days with nothing bookable
- **Times that have already started are never offered or accepted (2026-09-12).** The time step
  filters them against a Manila instant refreshed every minute, and the kiosk booking route
  refuses them (409). The database does not enforce this for other clients yet (launch
  follow-up F16)
- **Free (₱0) offerings skip payment (2026-09-12).** The kiosk booking route creates the
  booking already settled (`is_paid = true` on INSERT, so no ₱0 ledger row), sends the
  customer's confirmation itself because the payment webhook never runs, and returns
  `free: true`; the kiosk then shows **Confirm booking** instead of **Pay** and a receipt
  reading **Free**. The booking reads "Free / No payment needed" in the vendor's booking
  details. **Booker books ₱0 offerings the same way since 2026-11-11** (plan
  `2026-11-11-booker-free-offerings.md`): the database settles them at insert
  (`20261111000001`), no Pay step, no PayMongo. See `booking-flow.md` → "Free offerings"

#### Customer documents on a booking (2026-10-04)

The vendor side of booker's document upload. A "Customer documents" section on the booking
detail lists what the customer attached, with a **View** link per file.

⚠️ **No migration was needed, and that is the surprise**: the table policy ("vendor admins can
read their booking documents", since 2026-05) and the bucket policy (shipped with the bucket in
`20261002000001`) both already existed and had **never been used**.
⚠️ **Links are signed when the modal opens and re-signed every 240 s**, and the control is a
plain `<a>`. Signing on click puts `window.open` outside the user gesture, where a pop-up
blocker swallows it — and `window.open(…, "noopener")` **returns null**, so the
open-a-blank-tab-then-redirect workaround leaves an empty page. `useStepAgreements` had already
solved this; see its header.
⚠️ A row whose file cannot be signed shows **"Couldn't open"**, never a dead link. Seeded
`booking_documents` rows have no object behind them, so they land there legitimately.

### What Is Live vs. Mock

| Feature | Status |
|---------|--------|
| Self-registration + vendor creation | ✅ Supabase-wired — 2-step signup creates account + pending vendor, then auto sign-in (2026-09-30) |
| KYC onboarding (type → docs → ID/selfie) | ✅ Supabase-wired — submitted signed in after signup (`KycSubmitForm` → `/api/kyc/submit`); private `vendor-kyc` bucket; camera capture; fixed required document slots per applicant type (2026-10-19) |
| KYC status surface + revise & resubmit | ✅ Supabase-wired — selective-edit resubmit with Storage cleanup; still free-text document names, unlike the first submission (2026-10-19) |
| Offerings CRUD | ✅ Supabase-wired |
| Offering → Schedule handoff (post-save prompt) | ✅ Live — client-side only, no query; verified in dev 2026-08-15 |
| Schedules CRUD | ✅ Supabase-wired |
| Schedule blocks (closures) | ✅ Supabase-wired (2026-12): add, edit, remove; overlap list; kiosk shows closed days |
| Staff CRUD | ✅ Supabase-wired |
| Vendor profile | ✅ Supabase-wired |
| Incoming bookings list | ✅ Supabase-wired; new bookings + status/payment changes appear **live** via Realtime (no refresh) |
| In-app notifications | ✅ Live — bell icon, panel (main + archive views), Realtime delivery + arrival toast, optimistic read/archive/delete |
| Installable PWA (manifest, icons, offline fallback, install banner) | ✅ Live — machine-verified (Chrome installability check, offline fallback, install-flow logic); real Android/iOS device install and iOS KYC-camera-from-installed-PWA still need physical-hardware verification |
| Transactions (payment history, payout totals, filters, print/PDF) | ✅ Supabase-wired — reads `booking_transactions`; browser-verified. Mobile print-to-PDF on real devices still unverified |
| **Account completion** (onboarding modal + header indicator) | ✅ Live 2026-08-15 — one authoritative rule in `lib/accountCompletion.ts`, derived from real data (offering count + payout row), never a stored flag. Modal auto-opens once per browser session per vendor while incomplete; the header indicator reopens it. Browser-verified across all six completion states |
| **Payout details** (Settings → bank / GCash / Maya) | ✅ Live 2026-08-15 — app-encrypted at rest, masked-only reads, audited changes. **On staging** since 2026-08-16 and **on production** (checked 2026-12-10: production Command reveals a vendor's details, `GET /api/vendor-payout` 200, own-key plan P4.1). `backbone/.env` carries both project refs, and the CLI is linked to staging |
| Calendar (schedules + bookings overlay) | ✅ Supabase-wired — reads the shell's bookings and schedules |
| Offering performance (per-offering income modal) | ✅ Supabase-wired — `getOfferingFinancials()` over `booking_transactions` |
| Assigned staff shown per offering | ✅ Derived in-memory from the shell's staff — no extra query |
| Staff status filtering (All / Active / On Leave / Inactive) | ✅ Live |
| Getting Started guide (9 tabs, TopBar dialog) | ✅ Live — content asserted in `visual-tests/pilot.spec.ts` |
| Booking search, short-code filter, latest-first sort | ✅ Live (2026-09-12) — client-side over the shell's paged bookings; rules unit-tested in `lib/bookingSearch.test.ts` |
| Booking details modal (contact, reference, payment/payout, agreements + signature, actions) | ✅ Live (2026-09-12) — `bookingdetails` visual baseline |
| Kiosk Mode (self-service booking, attachments, signatures, close-out) | ✅ Live (2026-08-29) — uploaded documents openable and idle pause while reading added 2026-09-12. See `booking-flow.md` → Kiosk Mode |
| Booking status management | ✅ Supabase-wired — approve/reject **and the full vendor side of fulfilment** (hand over, mark as done, got it back, undo, flag) across all nine statuses |
| Booking document viewing (booker uploads, `booking_documents`) | ❌ Not implemented — booker uploads are still in-memory only. *Kiosk agreements and signatures ARE viewable, in the booking details modal* |
| Packages | ❌ Mock data |

### Known Gaps

- ~~**No schedule capacity tracking.**~~ ~~**Duration is asked for twice and enforced neither time.**~~ **Both resolved 2026-08-04** (`.plans/2026-08-03-offering-duration-and-booking-units.md`). Duration is now a structured quantity + unit on the offering, a schedule is an availability *window*, and the bookable slots are derived by dividing one by the other — enforced in the database, previewed live in the vendor form, and shown to the booker with spaces remaining per slot. Capacity was renamed `capacity_per_slot` (default 1) and now means only "how many bookings may share this slot". See `schema.md` → `offerings` / `schedules` / `bookings`.
- ~~**Offering deletion is not implemented.**~~ **Implemented** — the card has a Delete action behind an inline confirm. It is still *restricted* at the database level: schedules RESTRICT on delete, so an offering in use cannot be removed until its schedules are, and the FK violation is surfaced as a plain-language message rather than an error code. Deactivating (`is_active = false`) remains the non-destructive option.
- **Packages page has no backing table.** If packages (bundles of offerings with a combined price) become a real feature, they need a DB schema.
- **Mobile print-to-PDF is unverified on real devices.** The Transactions page's print output is machine-verified in headless Chromium (correct dual-render, all filtered rows present, nav hidden, content paginates instead of clipping, valid PDFs at desktop and 390px widths), but an actual "Print → Save as PDF" from Android Chrome and iOS Safari has not been exercised on physical hardware — mobile print sheets vary by OS and browser version. Same class of gap as the PWA items below.
- **No payout disbursement.** The Transactions page computes and displays what each vendor is owed, but nothing moves money to them; there is no withdrawal or payout run.
- ~~**Payout destinations are collected but nobody can read them yet.**~~ **Closed 2026-08-16** — Command can now read them (`/api/vendor-payout`), so a manual transfer is possible end to end. What remains: there is still **no payout rail** (nothing moves money automatically), `ezzy-vendor-mobile` has no completion surface (C1), and a changed payout destination raises **no notification** (C3) — the change log and the view log are the compensating controls in its place.
- ⚠️ **The encryption key now exists in two apps.** `PAYOUT_ENCRYPTION_KEY` must be byte-identical in `vendor` and `command`, or Command decrypts garbage. Two copies is two places to leak it from; that is the accepted cost of there being no shared-secret path between apps.
- **Paid-then-cancelled money is unreconciled.** A booking paid via PayMongo and then cancelled by the vendor is excluded from payout totals (the vendor didn't deliver), but no refund mechanism exists either, so that amount currently belongs to neither party in the ledger. Fully traceable (a `booking_transactions` row plus a `cancelled` status and a `booking_status_log` entry naming who cancelled), but it needs resolving when refunds or payouts are built — see `.plans/2026-07-25-vendor-transactions-platform-fee.md`.
- **No photo/logo upload.** Vendor profile has no image support yet.
- ~~**KYC approval is advisory.**~~ **Closed 2026-09-30** — activation requires an approved packet (trigger `20260930000001` + Command UI), and the vendor portal opens only for an active **and** approved vendor.
- ~~**No signal to the vendor on KYC review.**~~ **Closed 2026-10-01** — database triggers send `kyc_approved` / `kyc_rejected` / `kyc_submitted` and the activate/reinstate/suspend notices (`20261001000001`, `20260930000002`). Command's earlier browser insert had been refused by RLS every time, so no review email was ever sent before this; see `vendor-kyc.md` *Vendor notifications*.
- **Signups that never submit KYC are not cleaned up**, and signup does not verify the email address (`email_confirm: true`) — both accepted for now (plan 2026-09-30 D2 / DEFERRED).
- **PWA install/camera behaviour on real devices not yet confirmed.** The manifest, service worker, and install-banner logic are machine-verified (Chrome's own installability check reports zero errors; offline fallback and install-flow logic tested via Playwright), but an actual home-screen install-and-launch on real Android/iOS hardware, and KYC camera capture (`getUserMedia`) from an *installed* iOS PWA specifically (historically quirky), still need physical-device testing.

### Roadmap (Approximate Priority)

1. ~~Schedule capacity view: show booking count vs. max_capacity per occurrence~~ **Done (2026-08-04)** — both sides now show spaces remaining per slot (⚠️ **the booker's count is wrong** — it only sees the booker's own bookings under RLS; see booker Known Gaps, 2026-09-21): the booker in Step 3's grid, the vendor in the schedule day panel (`09:00–10:00 · 2 of 5 left`). Capacity is `capacity_per_slot`, counted by overlap so a multi-unit or multi-day booking consumes every slot it covers
2. ~~Booking status: add `completed` transition~~ **Done (2026-08)** — the whole dual-acknowledgement model shipped, not just `completed`. See `booking-flow.md`
3. Booking documents: allow vendor admin to view uploaded documents
4. Vendor logo/photo upload (Supabase Storage)
5. Wire calendar page to real schedules + bookings from DB
6. ~~Notifications when a new booking arrives~~ **Done** — full notifications system live
7. Real-device PWA verification (Android/iOS install, iOS KYC camera in installed PWA) — fold in real-device print-to-PDF from the Transactions page while testing, since it needs the same hardware
8. ~~Wallet / transactions view~~ **Done (2026-07)** — Transactions page live (payment history, fee/payout split, filters, print/PDF)
9. Live-refresh the Transactions page: the shell's existing `bookings` Realtime subscription already fires on the `is_paid` flip, so re-fetching transactions in that same handler is the cheap fix — deliberately deferred, since the page is for reviewing history

---

## Ezzy Command (`./command`)

**Audience:** Ezzy internal operations team  
**Portal name in DB:** `command`  
**User roles:** `admin` or `root` (in `user_roles`)

### Purpose

Platform-wide oversight: activate user accounts, approve vendors, manage portal access, and monitor platform activity.

### Current Features

#### Branding, PWA and navigation (2026-08-18)
Command adopted vendor's approved Ezzy identity and its PWA setup on the same day; see
`.plans/2026-08-18-command-vendor-nav-branding-responsive.md`.

#### Legal & policy links (2026-08-19)
Policy text is **not** in this repo — the apps link out to the canonical pages on
`ezzy.ph` (Terms of Use, Privacy Policy, Acceptable Use, Cookie Policy, Refund &
Cancellation, About). One copy for Legal to edit, no redeploy, no drift between
portals. URLs live in `lib/legal.ts` per app (copied, not shared). Two surfaces:
a link row at the foot of the login screen, and an "About & Legal" popover at the
bottom of the sidebar, above the account block — which is also the mobile drawer,
so the tab bar is untouched. See `.plans/2026-08-19-legal-links-and-consent.md`.

**No consent gate here, by design:** Command has no self-registration — its users
are provisioned by admins — so there is no flow for a checkbox to attach to. Links
only.

- **Brand assets are copies of vendor's, not originals.** `app/favicon.ico` (previously
  still the Next.js scaffold default), `app/icon.svg`, `app/apple-icon.png`,
  `public/icons/*` and `components/ui/BrandLogo` are byte-identical to vendor's. The
  single source of truth stays `vendor/brand/*.svg` + `vendor/scripts/generate-brand-assets.mjs`;
  the generator is deliberately **not** duplicated here (it needs `playwright` + `sharp`
  to regenerate assets that change approximately never). ⚠️ Editing `BrandLogo.tsx`
  locally silently forks the brand — see `command/README.md`.
- **Installable PWA** — `app/manifest.ts`, `public/sw.js`, `public/offline.html`,
  `components/layout/InstallPrompt`, registered from `useAppShell`. Same worker as
  vendor and booker: network-first on navigations (so stale admin HTML is never
  served), cross-origin requests to Supabase never intercepted. ⚠️ **A registered
  service worker outlives the code that registered it** — reverting these files does
  not unregister it from browsers that already have it.
  ⛔ **Until 2026-09-19 Command's worker cached every same-origin GET, not just static
  assets** — its comment said otherwise. That included `/api/vendor-payout`, which returns
  **decrypted bank details (full account number)**: they stayed in Cache Storage past
  sign-out, and re-views were served without reaching the server, so they were **never
  written to `vendor_payout_view_log`**. It also froze `/api/affiliates`,
  `/api/account-deletion` and `/api/notification-health` at first-seen values. Fixed in
  `offline-v2` with vendor's exact rule — cache-first for `/_next/static/` only — and the
  cache-name bump makes `activate` delete `offline-v1` from every admin's device.
  **Any new same-origin GET route is safe by default now; do not widen that guard.** See
  `.plans/2026-09-17-affiliate-referral-codes-interim.md` K15.
- **Persistent Home control** in `AppHeader`, with a chevron trail (`[home] › Section`)
  that renders only when away from Overview. Vendor has the identical control in its
  `TopBar`, where the gap was sharper: four sidebar-only pages render no tab strip at
  all, so the hamburger was the only route home.
- **Browser Back now steps back through visited pages** in both Command and vendor,
  instead of exiting the app. This closes the loss recorded at
  `.plans/2026-08-12-vendor-dashboard-range-and-drilldown.md:715`. One history entry
  per page navigation; **filter/date changes still use `replaceState` and add none**,
  which is the constraint that plan's D1 exists to protect. Command's entries are
  URL-less (`pushState({ page })`), so unlike vendor it still cannot deep-link and a
  mid-stack reload returns to Overview.
  ⚠️ Machine-checked only — the back-button behaviour has **not** been exercised in a
  signed-in session, because neither app has a harness that can reach one.

#### Overview / Dashboard
- KPI widgets: active vendor count (live from `vendors`), total bookings, platform revenue, held wallet funds (latter three are seeded)
- Booking trend and vendor trend charts (seeded)
- **Fulfilment Oversight card (2026-08, live)** — `FulfilmentOversightCard`, backed by `oversight.service.ts`. Surfaces stale `in_progress` bookings (out longer than `STALE_AFTER_DAYS = 14`), the auto-completed count, and the open-flag count, and links through to the Flag Queue. This card exists because **`in_progress` is the one status with no timer**: `auto_acknowledge_bookings()` deliberately never advances it, since an asset that never came back must never auto-complete and pay the vendor. Correct — but it means a rental whose booker vanishes sits frozen forever and nothing else would tell anyone.

#### Flag Queue (2026-08, fully wired)
`components/flags/FlagQueue`, backed by `disputes.service.ts`. Lists open `booking_disputes` oldest-first (served by the partial `booking_disputes_open_idx`), showing who raised each flag, their reason, the booking, and the current `booking_transactions.payout_status`. Resolving calls `resolve_booking_dispute()`, which closes the flag and moves the booking to `completed` / `refunded` / `cancelled` in one transaction. **Command is the only party that can resolve a flag** — there is no counterparty response and no self-service withdrawal, so a flag raised in error is resolved back to `completed` by the same action.

#### Payouts Page (2026-08, redesigned 2026-09-10, fully wired)
`components/payouts/`, backed by `payouts.service.ts`. Reads `booking_transactions` with vendor, offering, service date, amount, fee and payout. **Marking payouts paid** — one payout, one vendor's worth, or a hand-picked selection — opens the **Mark Paid review** and, on confirmation, calls `release_payouts_with_statements()` (2026-09-13, see below). Until then it called `release_booking_payouts(uuid[])`, which silently skipped ids no longer releasable; that RPC is retired for API callers once the new Command is live in production (plan `2026-09-13-command-mark-paid-invoice-and-pesonet-template-REVISIT.md`, Phase D).

**Five buckets, and they are disjoint.** `held` / `releasable` / `released` / `reversed` plus the derived `owed_back`. Two things changed in the 2026-09 pass and both were correctness fixes, not cosmetics:

- **`reversed` used to appear on no tab at all** — it was a real `payout_status` that Command could not see. It now has its own bucket.
- **"Paid" used to double-count.** Owed-back rows are `released`, so they showed on both. Harmless while the tabs displayed no money; a silent double count of pesos the moment they did. `released` now excludes them, so each payout sits in exactly one bucket and the five totals can be added together.

**"Owed back" is where a post-release refund surfaces** — `released` is never downgraded, because money that has left really has left, so reversing it after the fact has to be visible rather than papered over.

**Bucket counts and totals come from `command_payout_bucket_totals()`** (`20260910000001`), a read-only Command-only definer RPC returning count + payout sum per bucket in one round trip. It exists because the page fetches one bucket at a time and PostgREST cannot aggregate. **Its `CASE` is the single definition of bucket membership** — `payouts.service.ts` applies the same rule to the row lists, and if one moves without the other, a card and the list beneath it will disagree about money. The RPC's counts stay exact past the 10,000-row fetch ceiling, so the cards are never understated by truncation even when the list below them is; the truncation banner says exactly that.

**Ready to pay is grouped by vendor; the other four are a sortable table.** A payout run is one bank transfer per vendor, not one per booking, so the release surface shows a vendor's total with a single `Mark N paid`. The audit buckets deliberately carry no checkboxes and no row actions — nothing is paid from them, and a disabled action column would imply otherwise. Every column is sortable in both layouts: `SortableColumnHeader` on the table, `PayoutGroupColumns` above the grouped rows (which have no `<thead>` to hang headers on).

**Recording a payout goes through the Mark Paid review** (2026-09-13, `MarkPaidModal`). The row's "Mark paid", a vendor group's "Mark N paid" and the selection bar all open the same modal; nothing is recorded until the admin confirms inside it. It replaced an inline "Record as paid?" prompt that overflowed its column, and gave the selection bar — which had no confirmation at all — the same gate. There is still no un-release RPC, so the review is the last word.

- **One payout statement per vendor**, exactly as that vendor will be emailed: offering, service date, customer paid, Ezzy fee, withholding tax, payout, and totals — each vendor's section with its reference (`EZP-…`), masked destination, and who will be notified. A run over 500 payouts is refused.
- **Command computes and formats nothing in it.** Every row, figure and total is a display string from `preview_payout_statements()` (see `schema.md` → `payout_statements`). The vendor's email prints the same strings from the same stored statement, so the modal and the email cannot disagree.
- **What is confirmed is what was reviewed.** Confirming sends the reviewed payouts with each statement's fingerprint; the database locks the rows, rebuilds, and refuses — writing nothing — if any figure changed (a correction, a payout put on hold) or any payout is no longer ready. The modal then offers **Review again**. Two admins confirming the same payouts get one statement and one refusal.
- **One blocked vendor blocks the run** (no destination, destination disabled, a newer payout-details format, no vendor-admin with an email). Its section says why, with **Leave this vendor out**, which rebuilds the review without it — never a silent skip. Payouts that stopped being ready are listed, by name, as left out.
- **Duplicates.** Each review carries a request id, so a retried confirmation returns the original result instead of recording twice; a payout can be on only one statement (unique in the database).
- **Notification switches still apply.** If the `payout_statement` type or vendor-portal email is switched off, the modal says so before confirming; the statement is still recorded.

**Payout statement emails** (2026-09-13). Confirming inserts one `payout_statement` notification per vendor-admin of each vendor, carrying that vendor's stored statement; the normal notification → Edge Function chain emails it through the bespoke `payoutStatement.ts` template (branded, reference + totals above the rows). Vendors see it in the bell as "Payout initiated · EZP-…". The name is **payout statement**, not invoice: Ezzy is not billing the vendor, and "invoice" is a BIR-regulated term.

**PESONet payout file** (2026-09-13). The review's footer states the order of work — **download the PESONet file → submit it in PayMongo → Mark paid** — and **Download PESONet file** fills PayMongo's own template (`command/lib/payout/pesonet_template.xlsx`, checked in unchanged) server-side via `POST /api/payout-template`:

- One row per vendor statement: PayMongo's exact bank name (`lib/payout/pesonetBanks.ts`), account name and number, **Amount = the statement's own net total**, **Remarks = its reference**. Same figure as the modal and the email.
- **GCash vendors** (since 2026-09-14) go in as bank `G-Xchange, Inc. (GCash)` with the **GCash mobile number as the account number**, written `09XXXXXXXXX` (stored `+639…` by the vendor app). ⚠️ PayMongo's own docs disagree on whether GCash receives PESONet (listed under "Pesonet Provider" on *List of available banks & e-wallets*; "PESONet Receiver: N" on *List of Banks*), so the first PayMongo test upload must include a GCash row. **Maya wallet vendors are still refused** (`PESONET_WALLETS_ENABLED`).
- The route rebuilds the review with the caller's own session and refuses (409) unless it still matches the reviewed fingerprints. Only those vendors' destinations are decrypted, and **every vendor in the file is recorded in `vendor_payout_view_log` before the file is returned** — the deliberate, bounded exception to `/api/vendor-payout`'s one-vendor-per-request rule.
- **All or nothing.** A vendor that can't be put in correctly — a Maya wallet, a bank not on PayMongo's PESONet list, a GCash number that isn't a valid PH mobile number, missing details, a ₱0 amount — stops the whole file, named, rather than producing a file quietly missing a vendor. Maya vendors are flagged in the review up front, with Leave this vendor out.
- ⚠️ exceljs 4.4.0 duplicates the template's bank dropdown on write; `pesonetWorkbook.server.ts` restores the single validation and refuses a template it doesn't recognise. `next.config.ts` lists the template under `outputFileTracingIncludes` or the deployed route would not contain it.
- InstaPay is out of scope (₱50,000 per-transaction cap; different bank list).

**Search and filters are client-side, within the fetched bucket** — vendor, paid-from / paid-until (Asia/Manila day bounds; a raw UTC compare files a 07:00 PH payment under the previous day), and min/max payout, with removable chips. The stated limit: past the fetch ceiling, narrowing cannot recover rows that were never fetched — which is survivable only because the bucket totals are exact regardless.

**Print / Save PDF** — browser-native `window.print()`, no PDF dependency. `PayoutPrintView` is a **second render of the full filtered set**, and has to be: `window.print()` serialises the DOM as it stands and does not re-render, so printing the on-screen tree would drop every collapsed vendor group from a document that gets reconciled against a bank statement. The sheet carries the bucket, a description of every active filter, the sort, "N of M rows", an Asia/Manila timestamp, per-vendor subtotals on Ready to pay, and a grand total. **Warnings print too** — truncation and load failure, as bordered text rather than colour, because browsers drop backgrounds and a filed PDF is the worst place to lose "these totals are short".

> ⚠️ `payout_status = 'reversed'` means the **vendor** will not be paid. It says nothing about whether the *booker* was refunded — there is no refund mechanism in this system. Never label it "Refunded" in any UI.

**Withholding tax, and what "to transfer" means** (2026-09-11). Ezzy withholds tax from what it sends a vendor: `withholding_rate_percent` of `withholding_base_percent` of the vendor payout, 1% of 50% by default. It is **computed and stored by the database at payment** (`20260911000001`), never by Command, and snapshotted like the commission — so editing the rule in Settings changes future payments only.

That splits the money into two figures the page never conflates:

- **Vendor payout** — what the ledger says the vendor is owed, before withholding. The bucket cards and the list header show this.
- **To transfer** — `net_payout_amount`, the payout minus withholding. **Every figure labelled "transfer" is this one**: the selection bar, each vendor group's header, and the printed per-vendor subtotal. Before this change all three showed the full payout, i.e. the wrong amount to type into a bank.

A vendor group therefore reads "₱3,152.16 to transfer" above "2 payouts · ₱3,168.00 less ₱15.84 withholding", so the rows beneath visibly add up. Reversed payouts show "—" for withholding and net: nothing is ever transferred, so nothing is withheld.

**The printed ledger is landscape** since it gained Withholding tax and Net payout columns — nine columns overflowed A4 portrait into the margin.

**Payout details modal** (2026-09-11). Clicking any row opens it. It renders the **same field list the printed sheet renders as columns** (`lib/payout/details.ts`), so the modal and the filed report cannot disagree. Clicks on the row's own checkbox and its "Mark paid" control do not open it; the booking name is a real button, so the row is reachable from the keyboard, and focus returns to it on close. Below the figures it shows **where the vendor is paid, masked** — and only masked, until someone presses "Show full details", which decrypts server-side and records the access. **Opening a payout costs no audit row**; that is what keeps `vendor_payout_view_log` meaningful.

**Corrections** (2026-09-11). Staff can fix a payout whose saved commission or withholding rule was wrong, from that modal.

- **Rates only.** Amounts are never typed: the database recomputes them with the same functions it used at payment.
- **Review, then save.** The review shows figures returned by `preview_booking_transaction_correction()`, so what is approved is exactly what is written. Editing a field discards the review.
- **A reason of at least 10 characters is required**, and every correction is written to `booking_transaction_corrections` in the same transaction as the change — a corrected figure without a log entry is impossible.
- **Any bucket, paid ones included.** The log records the payout's status at the time, and the form warns that correcting a paid payout changes the record, not the money that was sent.
- ⚠️ **Commission corrections are visible to vendors.** They change `platform_fee_percent` / `platform_fee_amount` / `payout_amount`, which the vendor web and mobile apps display — with no notification and no explanation. Withholding is not shown to vendors at all. Telling them is an open follow-up.

#### Admin override
`admin_override_booking_status()` lets Command move a booking a third party otherwise could not, and **requires a reason**, which lands in `booking_status_log.notes`. Dispute resolution is exempt — it carries its own `resolution_notes`.

#### Users Page (fully wired)
- List of all profiles across all portals, fetched from `profiles` + `user_portals` + `user_roles`
- **Refresh button** in the toolbar re-fetches the list in place (no page reload) — pairs with the live `new_user_registration`/`vendor_pending_approval` notifications, since the table itself is not Realtime-subscribed.
- Create user: `POST /api/users` server route (uses `auth.admin.createUser` via service role key; `handle_new_user` trigger creates the profile row, then portals and role are inserted). The route is **caller-gated** — verifies the requester is an active command admin/root server-side before any service-role action.
  **Created accounts have no password and no email is sent** — `createUser` is called without one, and nothing notifies the new user. Their only way in is "Forgot Password" on whichever portal they were granted. The UI says so explicitly since 2026-08-10: a note in the create modal, and a success toast repeating it. The action was relabelled **"Add User" / "Create User"** at the same time — it previously read "Invite User", promising an email the product never sent.
  Sending that email is *not* implemented and is blocked on a real gap: the route grants any portal, but Command holds no configuration describing the vendor or booker origins, so it cannot address a set-password link to the portal a new user actually belongs to.
- Edit user: updates `profiles`, reconciles `user_portals` and `user_roles` client-side (RLS permits command admins)
- Delete user: `DELETE /api/users?id=<uuid>` server route (uses `auth.admin.deleteUser`; cascades to profile, portals, roles). Same caller-gate; also blocks self-deletion.
- Toggle status: flips `profiles.status_id` between active and suspended
- **Affiliates (2026-09-18).** Any user can hold a referral code — it is a capability, not a role, so their role and portals are untouched (see `auth-and-roles.md`). Managed entirely from this page:
  - **Create with a code:** Add User has an optional *Referral code* field. `POST /api/users` validates it (format + uniqueness) **before** creating the account, and deletes the account again if the `affiliates` insert then fails — the one place that route rolls back.
  - **Assign / change / remove** for an existing user: the detail view's footer button (*Make affiliate* / *Affiliate*) opens `AffiliateModal`, backed by `/api/affiliates` (GET / POST / PATCH / DELETE, admin or root). Changing a code warns first that links already shared under the old one stop being credited. ⚠️ **That warning is out of date** since `20261118000002`: old codes stay reserved to their holder and keep crediting them; affiliate plan 2 removes it. Removing is refused while the affiliate has referred vendors.
  - **The list** has an *Affiliate* column (the code) and an *Affiliates only* toggle — a toggle rather than a role option, because it is not a role.
  - **The detail view** shows an Affiliate badge and an Affiliate section: code, a copyable share link, and **"Referred vendors (activated)"** — the count and list of referred vendors Ezzy has **activated** (plan D15, 2026-09-19). A vendor still pending review is not counted or listed; when none are activated but some signed up, the empty state says how many are waiting instead of implying the link is broken. This is a display rule only (`lib/affiliateReferrals.ts`): the referral is recorded at signup, `GET /api/affiliates` returns every referral with its vendor's status, and the Remove guard and the CSV (`vendors_referred` / `vendors_now_active`) still see all of them. The share link is built server-side from `PORTAL_URL_VENDOR` (which stays server-only) and returned by `GET /api/affiliates`.
  - **Export all affiliates (CSV):** one row per affiliate with vendors referred, vendors now active and last signup — including affiliates with zero. The per-vendor detail export stays a SQL query (see `schema.md`, `vendor_referrals`).
  - ⚠️ The users query embeds `affiliates!affiliates_user_id_fkey(...)` with the FK **named**. `affiliates` has two FKs to `profiles` (`user_id`, `created_by`), and the bare embed makes PostgREST refuse the whole list with PGRST201.

#### Vendors Page (fully wired)
- List of all vendors, fetched from `vendors` + `statuses` + `divisions`, shown as a card grid with the assigned division displayed as a badge
- **Refresh button** in the toolbar re-fetches the list in place (no page reload) — same rationale as the Users page.
- Add vendor: inserts to `vendors` with `name`, `accreditation_no`, `region`, `branches`, `phone`, `email`, `division_id` (division is required on both add and edit). A new vendor always starts **pending** — it has no KYC packet, so it cannot be active (2026-09-30)
- Edit vendor: updates the same fields, including reassigning the division at any time
- Toggle status: Activate / Suspend / Reinstate on the card (governed by the `prevent_vendor_status_self_update` trigger — only command admins may change status). **Activate and Reinstate require an approved KYC packet** — disabled with the reason written on the card, and refused by the `enforce_vendor_activation_requires_kyc` trigger regardless (2026-09-30); the edit form's "Active" option is locked the same way
- Delete vendor: only available to `root` role; deletes the `vendors` row (cascades to offerings, staff, schedules)
- Vendor-list state is held in `useAppShell` and passed to both VendorsPage and OverviewPage so both see live counts
- **KYC review:** the vendor detail modal (`VendorViewModal`) has a KYC panel showing the applicant type, status, and uploaded documents (View via signed URL), with a packet-level Approve / Reject + notes action that writes to the `vendor_kyc` header; the vendor's email comes from a database trigger on that write (`20261001000001`), not from Command. Approval does not activate anyone — the admin still uses the activate control, which approval unlocks. **Rejecting the packet of an active vendor prompts to suspend it** (2026-09-30; see `vendor-kyc.md`)

#### Notifications Panel (fully wired)
- Bell icon in the app header with an unread count badge (hidden when 0)
- Slide-in panel with main view (unread + read) and archive view
- Per-notification actions: mark read/unread, archive, delete (with confirm)
- Bulk actions: mark all as read, archive all read
- Realtime: new notifications prepend instantly via Supabase Realtime subscription filtered to `portal = 'command'`; fan-out model (each command user gets their own row, preserving per-user read/archive state)
- Optimistic updates on all mutations; snapshot restore + toast on failure

#### Settings Page (fully wired)
Accessible via the Sidebar's Settings button; **four tabs, plus a fifth for root** (`SettingsPage` owns tab state, each tab is its own component under `components/settings/<Name>/` with a `.tsx` + hook + `.module.css`). *(This line previously said "two tabs" while listing three — corrected 2026-08-10.)*

- **Notification Types tab** — table of all 7 notification types with label, description, target portal, and an on/off toggle. Toggle updates `notification_type_settings.is_enabled` — disabling a type suppresses all future notifications of that type platform-wide (does not delete existing rows).
- **Divisions tab** (2026-07) — full CRUD over the `divisions` lookup table: add a division (name → slug auto-derived, kebab-case), inline-rename, and toggle active/disabled. This is the first true add/edit/disable lookup-table admin UI in command (Notification Types only ever toggles pre-seeded rows). Disabling a division hides it from new vendor selection without touching existing vendor associations; hard delete isn't exposed in the UI (the DB FK is `ON DELETE RESTRICT` while any vendor references it).
- **Platform Fee tab** (2026-07; withholding added 2026-09-11) — two rules, both applied to every booking payment and both snapshotted at payment time.
  - **Commission** — `platform_fee_settings.fee_percent`, the global cut (0–100, 2 dp; no per-vendor rate). A live money-split preview ("On a ₱1,000 booking the platform keeps ₱120 and the vendor receives ₱880") makes an abstract percentage read as money, so a transposed entry is obvious before saving. Save is gated on a genuine change — `12` vs `12.00` does not enable it.
  - **Withholding tax** — `withholding_rate_percent` **of** `withholding_base_percent` of the *vendor payout* (default 1% of 50%). Both halves save together: half a rule snapshotted onto payments is a rule nobody chose. The preview continues the same ₱1,000 example ("vendor payout ₱880.00 · withheld ₱4.40 · transferred ₱875.60"), and **saving is gated on a confirmation naming the old rule and the new one** — the rate is invisible on every future payment until a payout is read back, so a typo is expensive and late to surface.
  - One "last changed" line serves both, because they share one settings row.
  - The tab states that **changes affect future payments only**. Since 2026-09-11 it also says what is now true: a saved payout changes afterwards **only** if staff correct it from Payouts, and every correction is logged (see `schema.md` → `booking_transaction_corrections`).

- **Password tab** (2026-08-10, `components/settings/SecuritySettingsPage/`) — change your own password. Not an admin tool: it acts on the signed-in user only, never on another account. See `auth-and-roles.md` → "Changing a password while signed in".
- **API Keys tab** (2026-12-20; admins and root from 2026-12-28, D23 superseding D18, `components/settings/ApiKeysSettingsPage/`, `.plans/2026-12-11-public-api-app.md` B5) — make and revoke the keys outside servers use to read the `api/` app. Creating asks for a label and a key type (Public; Vendor, with a picker of active vendors; Admin, offered to root only), and shows the full key **once**, with a copy button; the list shows label, the key's first 8 characters, who made it and when, and who revoked it. Revoking asks for confirmation and can't be undone; an Admin key can be revoked by root only (the server refuses it for anyone else too); the key stops working within about a minute. Writes go through `app/api/api-keys/route.ts` (service role, checked for admin or root). The tab is shown to every command user who reaches Settings, and RLS lets admin or root read `api_keys` (after the 2026-12-28 migration). Tabs scroll sideways on a phone.

The first four tabs are reachable by anyone who reaches the command portal at all (API Keys is admin or root, above) — access control is enforced at the command login gate (`admin`/`root` only) and by RLS on the underlying tables, not by a separate per-page role check.

#### Transactions Page (mock)
- Full transaction table with search, filter panel, sorting, and pagination
- Sourced from `ALL_TXNS` constant (`genTxns()`) — no `wallet_transactions` table exists yet

#### Flag queue — refund requests and outcome filtering (2026-10-03/05)

- The queue distinguishes a **refund request** from a complaint (`booking_disputes.kind`).
- **Outcomes are filtered to what the transition trigger will accept** for that booking's
  status (`lib/flagOutcomes.ts`, which mirrors it). A status with none shows an explanation
  instead of buttons.
- ⚠️ **"Confirm resolution" is disabled until an outcome is chosen.** It used to be enabled with
  an invisible `completed` default, so a panel rendering **zero** outcome buttons still
  resolved the flag as completed — releasing a vendor payout nobody had chosen, on a booking
  whose customer had asked for a refund. It reached a real booking before it was caught.
- The queue was split into `FlagQueue` (container) + `FlagQueueView` (pure) so a fixture can
  mount it; `visual-tests/flags.spec.ts` carries 6 **behavioural** tests. Before that this
  screen had **no coverage of any kind**, which is how the above shipped.

### What Is Live vs. Mock

| Feature | Status |
|---------|--------|
| User list | ✅ Supabase-wired |
| Create / edit / delete users | ✅ Supabase-wired (create/delete via server route; edit client-side) |
| Activate / deactivate users | ✅ Supabase-wired |
| Grant / revoke portal access | ✅ Supabase-wired |
| Vendor list | ✅ Supabase-wired |
| Add / edit / delete vendors | ✅ Supabase-wired |
| Vendor approval / suspension | ✅ Supabase-wired |
| Vendor KYC review (approve/reject packet + notes) | ✅ Supabase-wired — in `VendorViewModal`; activation requires an approved packet (UI + DB trigger, 2026-09-30); reject of an active vendor prompts to suspend |
| In-app notifications | ✅ Live — bell icon, panel (main + archive views), Realtime delivery + arrival toast, optimistic read/archive/delete |
| Notification Type Settings | ✅ Live — platform-wide enable/disable per notification type |
| API Keys (admin or root) | ✅ Live locally 2026-12-20 (admin access per D23, live on local, staging and production 2026-12-28) (staging/production per `.plans/2026-12-11-public-api-app.md`) — make and revoke keys for the `api/` app |
| Flag Queue (resolve booking disputes) | ✅ Supabase-wired — `disputes.service.ts` + `resolve_booking_dispute()` |
| Payouts (release vendor payouts) | ✅ Supabase-wired — `payouts.service.ts`; redesigned 2026-09-10 (five disjoint buckets, search + filters, vendor-grouped release, filter-aware print/PDF). Bucket counts and totals come from `command_payout_bucket_totals()` |
| **Mark Paid review + payout statements** | ✅ Live locally 2026-09-13 (staging/production per the plan's rollout) — `MarkPaidModal` over `preview_payout_statements()` / `release_payouts_with_statements()`: one statement per vendor, fingerprint-verified confirmation, one blocked vendor blocks the run, each vendor-admin emailed the stored statement |
| **PESONet payout file** | ✅ Live locally 2026-09-13 — `POST /api/payout-template` fills PayMongo's template server-side from the reviewed statements; every vendor in the file is audited before it is returned. PayMongo acceptance is confirmed on the first staging upload |
| **Vendor payout destinations** (view + per-field copy) | ✅ Live 2026-08-16 — a payout badge on each vendor card opens `VendorPayoutModal`, which decrypts server-side via `/api/vendor-payout`, shows values **masked until revealed**, and copies each field to the clipboard for a manual bank transfer. **Every decrypt is recorded in `vendor_payout_view_log`, and a read that cannot be audited is refused.** Command's **first Radix dialog** — the app's own `ModalOverlay` has no focus trap, Escape handling or scroll lock, which is not acceptable for a dialog showing bank details |
| **Vendor account-completion badge** | ✅ Live 2026-08-16 — reads the `vendor_account_completion` view, the single definition shared with the vendor portal. `null` renders as **Unknown**, never as Incomplete |
| Fulfilment oversight (stale `in_progress`, open flags) | ✅ Supabase-wired — `oversight.service.ts` on the Overview |
| Platform Fee setting | ✅ Live — global commission %, snapshotted onto each payment; browser-verified end-to-end |
| **Withholding tax setting** | ✅ Live 2026-09-11 — rate % of base % (default 1% of 50%), saved as a pair, gated on a confirmation naming both rules. Computed and stored by the database at payment, never by Command |
| **Payout details modal** | ✅ Live 2026-09-11 — row click opens the printed sheet's own field list plus the masked destination; "Show full details" is the only path that decrypts, and it is audited |
| **Payout corrections** | ✅ Live 2026-09-11 — Command-only, rates only, server-computed review, reason required, logged to `booking_transaction_corrections`. ⚠️ Commission corrections change figures vendors can see, with no notice |
| KPI widgets | ⚠️ Vendor count live; bookings/revenue seeded |
| Transactions | ❌ Mock data (`ALL_TXNS` constant). **No longer blocked** — `booking_transactions` now exists and holds exactly the platform-wide data this page needs; wiring it up is a small, self-contained follow-up since the table/filter/pagination UI is already built |

### Known Gaps

- **No vendor member management.** Command can approve vendors but cannot assign `vendor-admin` roles through the portal. Must be done via Supabase dashboard or SQL.
- **Booking oversight is targeted, not general.** As of 2026-08 Command *does* see the bookings that need it — stale `in_progress` on the Overview, open flags in the Flag Queue, and every paid booking on the Payouts page. What is still missing is a **general platform-wide bookings browser**: there is no screen to list or filter all bookings across vendors by status, date, or vendor.
- **No payout rail.** The Payouts page marks a payout `released`, recording a transfer made somewhere else. Nothing actually moves money, and no refund mechanism exists — PayMongo's refund API is never called.
- **Transactions page still on mock data** — but no longer *blocked*: `booking_transactions` (2026-07) supplies the real platform-wide rows, and the existing `TransactionsPage`/`useTransactions`/`TransactionTable` UI only needs a service swap. Note the mock's columns don't map 1:1 (it has a `method`/payment-method column, which `booking_transactions` doesn't carry).
- **KPI accuracy.** Booking count and revenue widgets are still seeded; only vendor count is live.
- **No password set on user creation.** New users are created with `email_confirm: true` and no password — they must use "Forgot Password" to set their own password before logging in.

### Roadmap (Approximate Priority)

1. Wire KPI widgets to live DB counts (total bookings, users, revenue)
2. Vendor member management UI: assign `vendor-admin` role to a user for a specific vendor
3. Platform-wide bookings view: list and filter all bookings across vendors (the Flag Queue, Payouts page and Overview oversight card cover the *exception* cases as of 2026-08 — this is the general browser that is still absent)
4. Transactions page: wire the existing mock UI to `booking_transactions` for a platform-wide view (no longer blocked — the table exists as of 2026-07; note the mock's payment-method column has no equivalent). Overlaps the Payouts page, which already reads the same table — decide whether both pages should exist before building
5. Audit log: track who approved what and when
6. Vendor payout **disbursement**: the Payouts page (2026-08) marks payouts released and gates them on mutual completion, but nothing moves money — no rail, and no refund mechanism. Should also resolve the unreconciled paid-then-cancelled money noted under the vendor portal's Known Gaps

---

## Ezzy Vendor Mobile (`./ezzy-vendor-mobile`)

**Audience:** the same vendor administrators who use the vendor portal
**Portal name in DB:** `vendor` — the same `user_portals` row. There is no mobile-specific grant, role or access check
**Status:** Ph0–Ph6 code complete; first successful device run 2026-07-28 (Android only). **Full vendor-side booking fulfilment shipped 2026-08-02** — see the Fulfilment row below

### Purpose

A companion, not a port. It exists for the jobs that are **urgent and happen away from a desk** — a booking arrives and needs approving, a vendor wants today's numbers between appointments. Everything that is deliberate, bulk, or document-heavy stays on the web portal.

Feature parity with the vendor portal is an explicit **non-goal**. Adding a feature here because the web has it is the wrong instinct; the question is whether the job is urgent and mobile-shaped.

### Screen Inventory

| Route | Purpose |
|---|---|
| `sign-in` | Email/password. **No sign-up** — registration and KYC stay on the web, linked out to |
| `forgot-password` / `reset-password` | Recovery by deep link. `reset-password` sits outside both auth guards deliberately: the recovery link *creates* a session, so a "signed out" guard would eject the user mid-exchange, while a "signed in" guard would block the expired-link error path |
| `select-vendor` | Shown only when the user administers more than one vendor. The choice is remembered across launches |
| `blocked` | Verification required (no packet, or rejected — finish/resubmit on the web portal), verification in review, verified-awaiting-activation, suspended, or no vendor access. Real copy and a way forward for each — a blank "no access" screen is a store rejection. Since 2026-09-30 the app opens only for an **active AND KYC-approved** vendor (mirrors the web gate; device check parked until the web release) |
| `(app)/dashboard` | Today's stats, including the monthly payout net of the platform fee, plus a **"Getting started" guide card** below them (`components/dashboard/GuideCard/`) — hideable, and the choice persists across launches |
| `(app)/bookings` + `bookings/[id]` | The core screen. List, six lifecycle filters with badges, detail, **approve/reject and the full fulfilment actions** (hand over / mark as done / got it back / undo / flag). The detail also names the **offering** (name + code) and the booking's **own span** — a time range or a multi-day date range, via `fmtBookingSpan()` / `bookingDayCount()` in `lib/format.ts` — plus an **"i" affordance** on the action bar explaining what each action does to the vendor's money |
| `(app)/transactions` | Payment history with a summary and search. **No print** — that is a desktop job |
| `(app)/notifications` | In-app notifications, Realtime delivery, unread badge |
| `(app)/settings` | Theme override, vendor switch, push toggle, sign out, account-deletion link out to the web, **app version** |

### Non-Obvious Behaviours

**Approve is a deferred commit, not an optimistic write.** The DB trigger `validate_booking_status_transition` permits `pending → confirmed` but **not** `confirmed → pending`. So an "Undo" that had already written the change could never take it back. Instead the approval is held for a 4-second undo window and only then sent; it is also flushed if the app backgrounds or unmounts first, so a vendor who approves and immediately locks their phone still gets the write. Do not "simplify" this into an optimistic update.

**The fulfilment payable rule is keyed on `payout_status`, never on booking status.** This is the mobile mirror of the web rule, and it is the defect the whole dual-acknowledgement feature exists to remove: the app previously counted a `confirmed` booking as money owed, i.e. work the vendor had not yet delivered. `lib/format.ts` now keys `isPayable` on `held | releasable | released | reversed` from the ledger row. A test asserts that **no booking-status string** can read as payable, so the old keying cannot quietly return.

**The auto-confirm countdown respects the service-date gate, not just the 3-day window.** `20260801000009` will not promote a `fulfilled` booking before its `booked_date` (Asia/Manila) — that gate is what stops a vendor marking work done weeks early and letting the unattended timer release the payout. A flat "auto-confirms in 3 days" would therefore promise something the database refuses, so `lib/autoConfirm.ts` computes `max(changedAt + 3d, serviceDayStart)`. `returned` is exempt: reaching it required the *booker* to say the item came back. `in_progress` gets no countdown at all — no timer exists for it.

**`expo-notifications` is loaded lazily, never imported at the top of a module.** On Expo Go for Android the package throws *while being evaluated*, which takes down every module that imports it — including the root layout, producing a crash with no logs. `lib/pushModule.ts` wraps it in a guarded `require()` and every consumer goes through that accessor. A plain `import * as Notifications from "expo-notifications"` anywhere in this app is a bug, even if it is guarded at the call site.

**`ScreenShell` pins only the action row — the screen title scrolls away with the content (2026-08-06).** Before this, the shell pinned the title too; stacked with each screen's own toolbar, filter strip or summary cards, that left Transactions with a list viewport barely taller than one row. The title and subtitle are now handed down through `ScreenTitleContext` and rendered by `<ScreenTitle />` **inside each screen's own scroll container** — a `FlashList` header on the list screens, a `ScrollView` child on Dashboard and Settings. The consequence is the trap: **a screen that forgets to render `<ScreenTitle />` silently has no title** — no error, no warning, because the context tolerates a `null` value by design (throwing would take the screen down in a release build, which has no error boundary). It nearly happened to `bookings/[id]`, which passes no header action and so pins nothing at all. See `conventions.md` → "Component conventions — RN variant".

**The action-info sheet quotes `bookingActionCopy.ts` verbatim, and there is one sheet per action *bar*, not per action.** The "i" opens a single sheet listing every action currently offered, with each body pulled straight from the copy table that also labels the buttons and drives the vendor web portal. That is deliberate: the wording being explained is the wording that tells someone *when they get paid*, and a hand-written explanation would drift from the button it explains. Same class of drift-guard as the payable rule above.

**Realtime diagnostics never log the payload row.** `lib/realtimeLog.ts` is the only place either realtime hook logs from, and it takes an event type and a row id — never the row. Booking and notification payloads carry booker PII, and a console line in a release build is not a safe place for it. `SUBSCRIBED`/`CLOSED` are `__DEV__`-only noise; `CHANNEL_ERROR` and `TIMED_OUT` warn in **every** build, because a vendor reporting "it went quiet" is worth a production log line. Before this, only the two failure statuses were logged at all, which made a socket that never joined and a joined channel receiving nothing look identical — both printed nothing.

### What Is Live vs. Mock

| Area | State |
|---|---|
| Auth, session persistence, password recovery | ✅ Supabase-wired. Session in the OS keystore via a chunking adapter |
| Vendor gate, multi-vendor picker, blocked states | ✅ Supabase-wired |
| Dashboard stats | ✅ Supabase-wired — all four computed correctly, unlike the web dashboard (see Known Gaps) |
| Bookings list, detail, approve/reject | ✅ Supabase-wired, with Realtime |
| **Booking fulfilment** (hand over, mark as done, got it back, undo, flag) | ✅ Supabase-wired 2026-08-02. Writes `bookings.status` and lets the actor-aware trigger judge legality; flagging goes through `raise_booking_dispute()`. Payable is driven by `booking_transactions.payout_status`, **never** by booking status |
| Transactions | ✅ Supabase-wired — summary, search, filters. No print |
| Notifications | ✅ Supabase-wired, with Realtime and an unread badge |
| Push notifications | ⚠️ Client and schema complete; **no FCM/APNs credentials**, never delivered end to end |
| Offerings, schedules, staff, vendor profile editing | ❌ Not built, and not planned — web portal only |

### Known Gaps

- **iOS has never been built or run.** Not a bug backlog item — the project holds no Apple Developer Program membership, so no iOS device build is possible. Every "done" marker in the mobile plan is Android-only.
- **Push is unproven.** Needs an FCM v1 service-account key on EAS, the Edge Function deployed, and a Vault secret set.
- **Not submitted to either store.** Blocked on a public privacy policy and a Play Console account-type decision. **Brand assets no longer block** — the real icon and splash landed 2026-07-30 (`.plans/2026-07-30-vendor-mobile-brand-assets.md`); only the store *listing* assets (screenshots, descriptions) remain outstanding. See `ezzy-vendor-mobile/STORE-SUBMISSION.md`.
- **Password reset deep links** need the mobile redirect URLs added to `backbone/supabase/config.toml` — a cross-app change, not yet made.
- **The app version now comes from `package.json`** (2026-08-02). `app.config.js` sets `expo.version` from it, and `expo.version` was **removed from `app.json`** so nothing can drift — by then the two had reached 0.7.0 and 1.0.0 respectively. Those are the *pre-fix* figures, not the current version, which is **0.4.1** and moves with every `npm version <x>` — that command now updates the OS-reported version, the store version and the Settings display together.
- ~~**Only two of the five legal booking status transitions are reachable from any UI.**~~ **Resolved 2026-08-02 — and the premise is obsolete.** This described `validate_booking_status_transition` as of `20260516000004`, a five-transition machine. `20260801000002` replaced it with the nine-status dual-acknowledgement model, and **both** the vendor web portal and this app now implement the full vendor side. The "No action needed" copy it complained about is gone: the detail screen offers the correct action per state and, where there is none, names the state properly instead of claiming nothing is needed. The plan it cited (`.plans/2026-07-31-vendor-mobile-booking-status-actions.md`) was **✖ ABORTED** — written a day before the feature landed, it proposed `confirmed → completed`, a transition the trigger now rejects. Shipped instead via `.plans/2026-08-02-vendor-mobile-fulfilment-sync.md`. ⚠️ **The note's closing point is itself now wrong, corrected 2026-10-03.** It said `refunded` is written by nothing in any app. It is written by **Command's Flag Queue**: `resolve_booking_dispute(p_outcome)` accepts `completed` / `refunded` / `cancelled` and sets the booking status (`20260801000005`). What remains true, and is the real point, is that **no money moves** — PayMongo's refund API is called nowhere in any app, so `refunded` is a bookkeeping state plus a transfer someone makes by hand.
- **Device verification is the standing bottleneck, and it is per-plan — not one backlog.** The old blanket note here ("bugs found on the first real-device run are outstanding") was wrong by 2026-08-03: filter density, the keyboard/version fixes and the action-UI-and-guide work were all completed *and* confirmed on an Android device. What is genuinely unverified today, each traceable to its own plan:

  | Unverified work | Plan | State |
  |---|---|---|
  | Hidden action bar | `.plans/2026-08-02-vendor-mobile-hidden-action-bar.md` | IN PROGRESS — none of it seen on a device |

  Stage 1 of `.plans/2026-08-05-vendor-mobile-scroll-header-and-fee.md` (the `ScreenShell` scroll/header split) was confirmed on a device on 2026-09-24. Its stages 2–5 are **not built at all**: the show-guide header icon (B2), the `platform_fee_settings` scalar accessor and its approval gate (B3a), the fee-rate summary card (B3b), and the `StaleBanner` scroll check (I2).
- **The notification swipe fix is unverified on device.** `.plans/2026-07-30-vendor-mobile-ui-fixes.md` B1 corrected an inversion where the Archive panel prompted a delete and the Delete panel archived with no confirmation at all. Code complete, never run on hardware — and the swap compiles either way, so no machine check can confirm it.

### Roadmap (Approximate Priority)

1. Clear the device-verification backlog in the Known Gaps table above — plans listed there are coded but unseen on hardware, and nothing below can be trusted until they are
2. Finish `.plans/2026-08-05-vendor-mobile-scroll-header-and-fee.md` stages 2–5: show-guide header icon, the `platform_fee_settings` accessor (**schema approval gate**), the fee-rate summary card, the `StaleBanner` check
3. FCM credentials + deploy the push Edge Function → prove push end to end
4. Mobile redirect URLs in `config.toml` → unblock password reset
5. Store *listing* assets, privacy policy, Play account → unblock submission (the binary's icon and splash are done)
6. iOS, if and when an Apple Developer membership is bought

---

## Ezzy Booker Mobile (`./ezzy-booker-mobile`)

A mock-data prototype is in progress (`.plans/2026-09-21-booker-mobile-app.md`): no auth or real Supabase calls yet. Styling follows `ezzy-vendor-mobile` (`StyleSheet` + `Name.styles.ts`); look and behaviour follow the web booker redesign. Session storage (AsyncStorage vs SecureStore with vendor's chunking adapter) is still open for the real-data plan. The earlier buildout plan was deleted 2026-09-21.

⚠️ **The web redesign has moved ahead of it** (2026-09-27). The phone app's copy of the new Home
and Activity is `.plans/2026-09-25-booker-mobile-redesign.md` (DRAFT), and
`.plans/2026-09-22-booker-mobile-real-data.md` now names screens that redesign moves — read the
ordering warning at the top of it before starting either. Two divergences are recorded rather
than accidental: the web display typeface is **not** used on mobile, and React Native has no CSS
modules, so the Expo apps keep the render/hook split but override the `.module.css` rule.

---

## Ezzy Affiliate (`./affiliate`)

The affiliate dashboard (plan 3, `.plans/2026-11-27-affiliate-app.md`; its full inventory is that plan's
I4). Added by `.plans/2026-11-30-affiliate-signup-and-guides.md` (local ✅ 2026-11-30, staging ✅ 2026-12-06,
production 2026-12-09 with plans 1–3):

- **Sign-up** on the sign-in page ("Create an account"): name, email, password, one required agreement to
  the referral terms (Deals & Rewards Policy), Terms of Use and Privacy Policy; then a confirm-your-email
  link. Existing Ezzy accounts are told to ask Command for affiliate access. Details in
  `auth-and-roles.md` → "Affiliate self-registration path".
- **"No code yet":** a self sign-up holds a hidden starter code; Overview and Vendors show "Create your
  referral code to start earning", Settings shows "Create your code".
- **Getting Started guide** (the header's compass): opens on "Create your referral code" while there is no
  code, otherwise once per user; tabs for Your code, Overview, Vendors, Commission, Withdraw, Settings.
  Copied from vendor's guide, on a native `<dialog>`.
- **Settings and payout self-entry** (`.plans/2026-12-06-affiliate-payout-self-entry.md`, staging ✅ 2026-12-07,
  live on production since 2026-12-09, its production checks still to run): Settings opens on an overview grouped like vendor's (Referral code → Manage code;
  Payout details → Add / Manage details). The payout view saves or removes the affiliate's own **bank account,
  GCash or Maya wallet** (Maya since 2026-12-14, `.plans/2026-12-12-affiliate-maya-payout-method.md`; affiliates are not in the PESONet file), shown masked only; removal asks first; a save is refused while a withdrawal is open or being
  paid. No notification or email on a change, as for vendors. Withdraw's "Where you're paid" card links there ("Add payout details" /
  "Change in Settings") instead of "contact Ezzy support". Server side in `auth-and-roles.md` → "Affiliate payout
  self-entry". Since `.plans/2026-12-08-affiliate-payout-own-key.md` the details are encrypted with their own key,
  `AFFILIATE_PAYOUT_ENCRYPTION_KEY` (affiliate + Command), not the vendor key.

---

## Ezzy API (`./api`)

A read-only JSON API at `ezzyapi.ezzy.ph` for outside **servers**, the WordPress site first
(`.plans/2026-12-11-public-api-app.md`; live on staging 2026-12-22 and production 2026-12-27). Not a portal:
no pages, no sign-in, no browser callers. Reference: `api/README.md`; callers' guide with tested PHP
and WordPress examples: `api/docs/php-guide.md`.

- **Four public `GET` endpoints:** `/v1/stats` (bookable vendors and active offerings, overall and per
  division), `/v1/vendors` (paged list of active vendors), `/v1/vendors/{id}/offerings`,
  `/v1/offerings/{id}`. The last two return the same public fields as booker's share pages.
- **Admin and Vendor endpoints** (plan 2026-12-29, B3): `/v1/admin/vendors` and `/v1/admin/vendors/{id}` (vendor readiness, Admin keys); `/v1/vendor/offerings` and `/v1/vendor/bookings` (the key's own vendor, Vendor keys). These answers are private and never shared-cached. Details: `api/README.md`.
- **Keys** from Command's API Keys tab (admin or root, D23; Admin keys root only), checked in `proxy.ts` before Vercel's CDN cache. Each key has a type that decides which endpoints it may call.
  Answers are cached 5 minutes at the CDN; callers must cache too (the guide requires it).
- **Read only.** Writing is a later plan (D19). Moving booker's share pages onto the API, and clearing
  the cache when a vendor changes, are also later plans (D3, D13).

---

## Cross-Portal Feature Parity Notes

Some features need to be built in multiple portals to be complete end-to-end:

| Feature | Booker | Vendor | Command |
|---------|---------|---------|---------|
| Booking creation | ✅ Done | — | — |
| Booking status update | ✅ Acknowledge + flag (via RPC) | ✅ Approve/reject + full fulfilment + flag | ✅ Resolve flags, release payouts, reasoned override |
| Document upload | ⚠️ In-memory | ❌ (view only) | — |
| Transactions / payouts | ✅ Live as **Payments** (renamed 2026-09-26) — booker's own spend, from bookings; filters, CSV, print, pagination. The overstated total is **fixed**: totals count money received over the filtered set | ✅ Live — payout ledger + fee split + print/PDF, from `booking_transactions` | ⚠️ Fee % setting and the **Payouts** page live; the separate platform-wide *Transactions* page is still mock (unblocked) |
| Platform fee configuration | — | Read-only (shown per transaction) | ✅ Live — sets the global rate |
| Schedule closures (blocks) | ✅ Calendar, offering notice, placement refusal, toast (2026-12) | ✅ Schedule Maker → Blocks (2026-12). Mobile vendor client not yet | — (reads all blocks in the database; no screen) |
| Shared offering links | ✅ Share + public page for signed-out visitors (2026-11-19); public vendor page `?vendor=` (2026-11-29) | ✅ Share on the offering card, links to Booker (2026-11-19); "Share your offerings" card on Overview (2026-11-29) | — |
| Notifications | ✅ Live | ✅ Live | ✅ Live + Type Settings admin |
| Map / coordinates | ❌ Removed 2026-09-22 (Leaflet uninstalled). No `lat`/`lng` on `vendors`. ⚠️ Web gained **city-level** proximity 2026-10-15 (tiered ranking, no distances); mobile has not — parity item | — | — |
| Installable PWA | ✅ Live (real-device verification pending, incl. PayMongo round-trip) | ✅ Live (real-device verification pending) | ✅ Live since 2026-08-18 (real-device install pending) |
| Native mobile client | ⚠️ Mock-data prototype (`ezzy-booker-mobile`); the redesign's phone half is a separate DRAFT plan | ✅ Ph0–Ph6 live on Android (`ezzy-vendor-mobile`) | — Not planned (desktop admin tool) |

**The mobile client is not a fourth column of this table.** It targets a subset of the vendor portal's jobs on purpose, so a ❌ against it usually means "deliberately out of scope", not "still to build".

Where the two vendor clients *do* overlap, they must agree on the numbers — computed from the database on the same PH-timezone day bounds, and on the same payable rule (`payout_status`, never re-derived from the booking's status). If a change makes one of them disagree with the other, that is a bug in whichever one moved.

⚠️ **They have drifted apart in shape, though not yet in arithmetic.** `getPayoutForRange()`, which this paragraph used to name as the shared approach, **no longer exists in either client**: the web dashboard replaced it with the paged `getFinancialsForRange()` + `lib/financials.ts` and now renders a Period control over two labelled groups (see "Overview / Dashboard" above), while `ezzy-vendor-mobile` keeps its own `services/transactionTotals.ts`. Two implementations of one set of money rules is a standing drift risk; the guard is that both read `payout_status` and both exclude reversed payouts. See `.plans/2026-08-14-mobile-vendor-dashboard-range-and-drilldown.md` for bringing the mobile dashboard onto the same period/drill-down model.
