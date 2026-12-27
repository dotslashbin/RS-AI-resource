# Vendor branding: one logo and one banner on the public vendor page

**Date:** 2026-12-27
**App / scope:** `vendor/` (settings, route), `booker/` (public vendor page), `command/` (account closure), `backbone/` (one migration). ⚠️ Cross-app, approved 2026-12-27. No `affiliate/`, `api/` or mobile change.
**Status:** IN PROGRESS — stages 1 to 6 done, staging accepted; stage 7 (production) next — release: staging ✅ · production ⬜
**TAOCP:** none applicable — UI, SQL and route work; the crop geometry is plain arithmetic covered by boundary tests

> A vendor uploads and crops one logo and one banner in Settings; the logged-out `/?vendor=<id>` page shows them, and works as today without them.

> **Status legend:** ⬜ TODO · 🔄 IN PROGRESS · ✅ DONE · ⏸ PARKED · ✖ ABORTED.
> **Numbering legend (plan-local):** B# = build item, D# = decision, F# = finding, S# / P# = staging / production release step.

## ▶ RESUME HERE (updated 2026-12-27, end of stage 5)
- **Done so far:** B1 to B5 and the full local test (L5, 12 of 12). Committed in all five repos 2026-12-27.
- **Live where:** local ✅ · staging ✅ · production ⬜
- **Next:** stage 7, all 👤: P0 (ezzy.ph wording, still missing), then P1 to P3. Promote Vendor 1.2.1, Booker 1.2.0 and Command 1.3.0.
- **Watch out for:** the database must reach each environment before Command does. ezzy.ph's deletion page must mention the logo and banner before production (F8, step P0). Keep `sharp` patched (F5).
- **Working method:** use the grilling skill for each real decision that comes up; no push or deployment is approved by this plan's approval.

## ⚠️ Your two warnings
- **Code change: yes.** `vendor`, `booker`, a small change in `command`, and one migration in `backbone`. The user approved the plan, the cross-app work, the migration and the two new packages on 2026-12-27.
- **Affiliates: no clash found.** They read vendors only through `affiliate_my_vendors()`. This adds a separate table and leaves `vendors` and its rules alone. If your affiliate session adds a migration, its number must not collide with this one.
- **The real overlap is the public API.** `api/services/publicCatalogue.service.ts` passes on everything `get_public_vendor_offerings` returns. Adding images there would leak storage paths into `/v1`, so branding gets its own function and `api` does not change.

## Preview
- **Settings, working cropper:** http://localhost:4173/vendor-branding-settings/index.html?screen=empty
- **Public page:** http://localhost:4173/vendor-branding-public/index.html
- The PREVIEW bar switches screen and theme. Uploading and saving are simulated.
- **Restart:** `python3 -m http.server 4173 --bind 127.0.0.1 --directory /home/joshua/RS/.plans/previews`
- **Status:** running on port 4173. Checks passed on all 56 screen, size and theme combinations. Drag, zoom, arrow keys and file errors were tested; pinch was not.
- **Remote access:** these links work on this computer only. Tailscale is already set up here, so restarting with `--bind 100.85.188.104` would let your own Tailscale devices open `http://100.85.188.104:4173/…`. That also shows them every other preview in the folder. I have not done this; tell me if you want it.

## Decisions
**Settled by you, 2026-12-27**
- D1: the banner is 3:1, and one crop serves desktop and phone.
- D2: branding shows on the logged-out public page only. It disappears once a customer logs in.
- D3: `vendor` gains `react-easy-crop` and `sharp`.
- D4: closing an account in Command deletes the vendor's branding files.

**Recommended in the plan, approved with it 2026-12-27**
- D5: a new `vendor_branding` table, instead of the `logo_path` column that `architecture/schema.md:334` suggests. Vendors can edit their own `vendors` row directly, which would bypass the server's image check.
- D6: the original photo is not kept. To re-crop later, the vendor picks the file again.
- D7: logos are saved on white, so a dark transparent logo stays readable in dark mode.
- D8: only an active vendor's admin can change branding, the same rule as payout details.

## Where it lives
- **Public page:** `/?vendor=<id>`, shown by `booker/components/explore/PublicVendorPage/`. No login needed.
- **Settings:** a new Branding row under Business & payouts in `vendor/components/settings/SettingsPage/`, opening a focused view like Payout details does.
- **Patterns reused:** `vendor/app/api/payout-method/route.ts` (server-only writes), `assertVendorAdmin` (ownership check), and the `offering-photos` bucket's path layout.

## Image rules
- **Logo:** 1:1, saved at 512 × 512, shown at 72px. Smallest accepted source is 256 × 256.
- **Banner:** 3:1, saved at 1800 × 600, twice its largest display size of 900 × 300. On a 390px phone it shows at 350 × 117. Smallest accepted source is 1200 × 400.
- **Files:** JPG, PNG or WebP up to 10 MB. Zoom stops before the crop falls below the smallest size.
- **Cropping on the page:** none beyond slightly rounded corners, because the shape is the same at every width.
- **Cost of the banner:** on a 1280 × 800 desktop, services start at 548px instead of 214px. On a phone, 384px instead of 233px.
- **Missing images:** no logo, or one that fails to load, shows today's initials. No banner, or a failed one, takes no space. Services load and book as they do now.

## Build steps
### B1 — Migration  ✅ DONE (2026-12-27) — applied locally by the user; `vendor_branding_test.sql` 7/7 on the local database
 `backbone/supabase/migrations/20261227000001_vendor_branding.sql`, plus a test beside `public_vendor_offerings_rpc_test.sql`. I write it; you apply it.

```sql
create table public.vendor_branding (
  vendor_id   uuid primary key references public.vendors(id) on delete cascade,
  logo_path   text check (logo_path   like vendor_id::text || '/logo-%'),
  banner_path text check (banner_path like vendor_id::text || '/banner-%'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger set_updated_at before update on public.vendor_branding
  for each row execute function public.set_updated_at();
alter table public.vendor_branding enable row level security;
create policy "vendor admins read own branding" on public.vendor_branding
  for select to authenticated
  using (public.is_active() and public.has_vendor_role(vendor_id, 'vendor-admin'));
revoke all on public.vendor_branding from anon, authenticated;
grant select on public.vendor_branding to authenticated;
grant select, insert, update, delete on public.vendor_branding to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vendor-branding', 'vendor-branding', true, 2097152, array['image/webp'])
on conflict (id) do nothing;
-- No storage.objects policy on purpose: only the server route may write.

create function public.get_public_vendor_branding(p_vendor_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('logo_path', b.logo_path, 'banner_path', b.banner_path)
  from public.vendor_branding b
  join public.vendors  v on v.id = b.vendor_id
  join public.statuses s on s.id = v.status_id and s.name = 'active'
  where b.vendor_id = p_vendor_id;
$$;
revoke all on function public.get_public_vendor_branding(uuid) from public, anon, authenticated;
grant execute on function public.get_public_vendor_branding(uuid) to anon, authenticated, service_role;
```

- **Effect on existing data:** none. No existing row is read or rewritten. Adding the link to `vendors` locks that table for a moment.
- **Undo:** drop the function and table, then empty and remove the bucket through the Storage API.

### B2 — Server route  ✅ DONE (2026-12-27) — 15 unit tests; live as a seeded vendor admin: save, replace (old file deleted), remove; another vendor 403, disguised SVG and wrong size 422, logged out 401, bad kind 400
 `vendor/app/api/vendor-branding/route.ts`, plus `vendor/lib/branding/` for image checks and crop limits.
- `PUT` saves one image and `DELETE` removes one. Both check the login and `assertVendorAdmin` before anything else.
- The browser sends only the finished crop. The server caps its size, opens it with `sharp`, checks the real format and shape, and saves a fresh WebP with no hidden photo data.
- **Replace:** upload under a new name, update the row, then delete the old file. If the row update fails, the new file is removed and the old image stays.

### B3 — Settings screen  ✅ DONE (2026-12-27) — 9 browser tests, light and dark, desktop and phone; live upload, crop, save, replace, reopen and remove, each checked in the database and storage
 `vendor/components/settings/BrandingCard/` and `BrandingCropDialog/`, plus `vendor/services/branding.service.ts`.
- Each component has a `.tsx` that only renders, a `use….ts` hook and a `.module.css`.
- Nothing goes live until Save. Cancel restores what was saved, and Remove also waits for Save.
- If one image saves and the other fails, the message names the failed one and keeps its crop.
- Leaving with unsaved changes asks first.

### B4 — Public page  ✅ DONE (2026-12-27) — 6 new browser tests (both images, one only, missing file, failed call, call that never answers, unavailable vendor); viewed logged out on the local database at desktop and phone width
 `PublicVendorPage.tsx`, its hook and CSS, `booker/services/offerings.service.ts` and `booker/lib/types.ts`.
- Branding loads alongside the services. If it fails, or takes over 3 seconds, the page still opens without it.

### B5 — Account closure  ✅ DONE (2026-12-27) — 6 unit tests; the real clean-up code run twice against local storage and database. A whole closure is still to be run in stage 5
 `command/lib/accountDeletion/execute.server.ts`, beside `purgeKycDocuments`: delete the vendor's branding files, then the row. It must be safe to run twice.
- It runs **first**, so a failure stops the closure before ID documents or contact details are touched.
- The page-by-page file sweep moved out of `purgeKycDocuments` into `storage.server.ts`, shared by both, so it can be tested. Its behaviour for ID documents is unchanged.

## Order of work
- **Stage 1 ✅ (2026-12-27):** B1. You apply it locally, then I run the database test.
- **Stage 2 ✅ (2026-12-27):** B2 and B3.
- **Stage 3 ✅ (2026-12-27):** B4.
- **Stage 4 ✅ (2026-12-27):** B5.
- **Stage 5 ✅ (2026-12-27):** the full local test below.
- **Stage 6 ✅ (2026-12-27):** staging, accepted by the user. **Stage 7 ⬜:** production, always last.
- I stop and report after each stage.

## Done when
- A vendor admin can upload, crop, preview, save, replace and remove each image, by mouse, touch and keyboard.
- The saved image matches the crop on desktop and phone, in light and dark.
- A logged-out visitor sees the branding. Logo only, banner only, neither and failed images all look right, and services still open.
- Staff who are not admins, other vendors and logged-out callers are refused by the server.
- Wrong type, too large, too small, damaged and renamed fake files each get a clear message.
- After a replacement or removal, the old file is gone from storage.
- The public API's responses are unchanged.

## Testing and release
1. **Automated:** type-check, lint, build and tests in all three apps. New tests cover crop limits, image checks, route permissions, database access and the public page's image states.
2. **Local `/sim-manual-test`, before any staging push:** upload, replace, remove, crop, zoom, reposition, save, cancel, bad files, logged-out viewing, desktop and phone. I report results and fix failures first. You sign in.

**Manual local checks — stage 5 (L5)**  ✅ 12/12 (2026-12-27, headless Chromium with screenshots, each result checked in the database)
Vendor on 3001, Booker on 3200, Command on 3000, all on the local database. Signed in with seeded accounts, as the user allowed 2026-12-27. The closure runs only on a throwaway vendor, "VB5 Test Closure Studio", with its own login. Seeded vendors are never closed.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| L5.1 | B3 | Upload logo and banner, zoom and move the crop, Save | Both saved; the stored image matches the crop on screen | ✅ 2026-12-27 — files and row checked; the stored banner differs from the on-screen crop by 1.4 of 255 (the uncropped photo by 39.8) |
| L5.2 | B4 | Open the vendor's link logged out, desktop light and phone dark | Both images show, services open | ✅ 2026-12-27 — both images at both sizes; the service opens |
| L5.3 | B2, B3 | Replace the logo | New logo on the public page, old file gone | ✅ 2026-12-27 — new logo shown, old address answers 400 |
| L5.4 | B3 | Change something, then Cancel | Saved images back, nothing sent | ✅ 2026-12-27 — nothing sent |
| L5.5 | B3 | GIF, over 10 MB, damaged, too small | A clear message for each, nothing sent | ✅ 2026-12-27 — four messages read, nothing sent |
| L5.6 | B3, B4 | Remove the banner only | Public page shows the logo only | ✅ 2026-12-27 — logo only on the public page |
| L5.7 | B3 | Whole flow at phone width with touch, including pinch | Works, nothing scrolls sideways | ✅ 2026-12-27 — pinch to 1.60, saved, both images public. Sideways scroll on the phone page is measured by `branding.spec.ts` |
| L5.8 | B3 | Whole flow with the keyboard only | Works, focus is never lost | ✅ 2026-12-27 — ❗ first run lost focus after cropping and saving (F10); fixed, then 3 of 3 |
| L5.9 | B1, B2 | Staff member who is not an admin; admin of another vendor; logged out | Refused each time | ✅ 2026-12-27 — non-admin member 403, other vendor's admin 403, logged out 401, nothing written. A non-admin member cannot sign in to the Vendor app at all |
| L5.10 | B1 | `get_public_vendor_offerings`, which the public API passes on | No branding fields in it | ✅ 2026-12-27 — no logo, banner or branding in the answer |
| L5.11 | B5, F8 | Vendor asks to close; the list names the logo and banner | Request recorded | ✅ 2026-12-27 — list shows it, request pending |
| L5.12 | B5 | Command executes the closure | Branding files and row, and ID documents, gone; other vendors untouched; public link says no longer available | ✅ 2026-12-27 — 0 branding rows and files, 0 ID rows and files, login gone, vendor suspended; 26 other vendors, 21 ID files and 62 users unchanged; public link no longer available |

Test data left on local: the closed vendor "VB5 Test Closure Studio" (suspended, no login, no files), its service and its completed closure request. No emails were sent: local has no email dispatch set up, so the closure email's new wording was not seen delivered.

Left on staging, as the user asked: a test logo and banner on Citywide Sports Center (`…0001`). From S3.10: the closed vendor "VB6 Test Closure Studio" (`e68775bd-cd10-4d4d-a8c5-b639f80111b5`, suspended, no login or files) and its completed closure request.

3. **Staging, pushed by you:**
   - In `backbone/`: `npx supabase migration list --remote`, then `npx supabase db push --remote --dry-run`, then the same without `--dry-run`. Only `20261227000001` should be pending.
   - Then deploy Vendor, Booker and Command. **The database must go first:** without the bucket, the new Command code could stop an account closure.
   - The old apps keep working with the new database.
**Staging checks — stage 6 (S3)**  ✅ 10/10 (added 2026-12-27; run by the agent in headless Chromium on the staging sites, at the user's request)
Signed in as the seeded admin of Citywide Sports Center (`…0001`), which had no branding before. Summit Athletics Club, used locally, cannot be used: its business is not verified on staging. The uploaded photos stay in place. Never touch another vendor's data. The one closure (S3.10) was approved separately.

| # | Item | Steps | Expected | Status |
|---|---|---|---|---|
| S3.1 | B3 | Settings → Branding: upload logo and banner, zoom and move, Save | Saved; stored banner is 1800 × 600 and matches the crop on screen | ✅ 2026-12-27 — ❗ first run answered 500 (F13); after the fix, both saved: WebP 1800 × 600, 2.0 of 255 from the on-screen crop |
| S3.2 | B4 | Vendor's link logged out, desktop light and phone dark | Both images show, nothing scrolls sideways, services listed | ✅ 2026-12-27 — both images at 1280 light and 390 dark, 18 services, no sideways scroll |
| S3.3 | B2, B3 | Replace the logo | New logo on the public page, old file gone | ✅ 2026-12-27 — new logo shown, old address answers 400 |
| S3.4 | B3 | Change something, then Cancel | Saved images back, nothing sent | ✅ 2026-12-27 — saved logo back, nothing sent |
| S3.5 | B3 | GIF, over 10 MB, damaged, too small | A clear message for each, nothing sent | ✅ 2026-12-27 — four messages read, nothing sent |
| S3.6 | B3, B4 | Remove both, check the page, then upload both again | Page as before branding, then both images back | ✅ 2026-12-27 — no images and services still listed, both addresses 400; then both images back |
| S3.7 | B3 | Phone width with touch, including pinch | Works, nothing scrolls sideways | ✅ 2026-12-27 — simulated pinch to 1.60, saved, both images public, no sideways scroll |
| S3.8 | B2 | Save and remove while logged out, and for another vendor | Refused, nothing changed | ✅ 2026-12-27 — Summit Athletics Club, not the signed-in admin's: 403 for both images; logged out 401; images unchanged. A first try used Harbor Sports Complex, which the same person also administers, so it was rightly allowed; it had no branding and lost nothing |
| S3.9 | F3 | Pinch zoom on a real phone | Works | ✅ 2026-12-27 — reported in order by the user |
| S3.10 | B5 | Close a throwaway account and read the closure email | Branding gone, email names logo and banner | ✅ 2026-12-27 — run with the user's OK on a throwaway vendor. Branding files (400), ID document, contact details and login gone; vendor suspended; public link unavailable; the other 38 vendors, 91 ID documents and 40 memberships identical. Command reports the email as sent. The user has read it |

4. **Your acceptance on staging.** Nothing touches production until you are satisfied.
5. **Production, promoted by you:**
   - Compare `migration list --remote` with `--remote=<prod ref>`. Production should be missing only this migration.
   - Run `db push --remote=<prod ref> --dry-run`, then the real push.
   - Confirm the table, its row security, the bucket and the function exist, then Promote the exact staging builds you tested.
   - No production feature test is required.

Approving this plan does not approve any push or deployment.

Release steps, all by the user: **S1** ✅ migration to staging (2026-12-27, pushed by the user; `migration list --remote` shows `20261227000001`) · **S2** ✅ deploy the three apps to staging, in the order Booker, Command, Vendor (2026-12-27: Booker `release/version-1.2.0` and Command `release/version-1.3.0` pushed, then Vendor `release/version-1.2.0`; the user reports Vendor is up. Not checked in Vercel by the agent) · **S3** ✅ acceptance on staging (user, 2026-12-27; Booker 1.2.0, Command 1.3.0, Vendor 1.2.1, which differs from the tested build in its version number only). ⛔ Staging fully accepted before **P0** ⬜ ezzy.ph wording updated (F8; checked 2026-12-27 after staging was accepted: neither page mentions the logo or banner yet) · **P1** ⬜ migration comparison · **P2** ⬜ migration to production · **P3** ⬜ Promote the tested builds.

## Risks and limits
- Images are public. Anyone with a file's address can open it, and a copy may stay cached for a while after removal.
- There is no review of what vendors upload. Command staff would need a separate feature to take an image down.
- Closing an account does not delete offering photos today. I noticed this while reading the code and left it out of scope.
- Not included: mobile apps, kiosk, the logged-in vendor page, link previews and the public API.

## Findings
- **F1 ⬜ (existing, out of scope):** account closure does not delete offering photos (`command/lib/accountDeletion/execute.server.ts` sweeps only `vendor-kyc`).
- **F2 ⬜ (preview; both carried into B3 2026-12-27, seen in screenshots):** a white logo needs an outline on the white card, and the save error must sit beside Save. Carry both into B3.
- **F3 ⬜ (preview):** pinch zoom was not tested in the preview. Now tested in B3 with simulated touch (6 of 6 repeats). A real phone is still to be tried in stage 5 or on staging.

- **F4 ⬜:** "leaving asks first" covers Back to settings, the sidebar and closing or reloading the tab. The browser's own Back button and the sign-out button still leave without asking.
- **F5 ⬜ (fixed in B2 2026-12-27):** `sharp` 0.34.5, the version Next bundles, has known high-severity decoder flaws. The route uses 0.35.6 and allows only the JPEG, PNG and WebP decoders.
- **F6 ⬜ (existing, out of scope):** `next` 16.2.4 in `vendor` has published advisories, several of them high severity, most fixed in 16.2.5 and all by a version above 16.4.4. Its own bundled `sharp` is affected too. The other apps were not checked.
- **F7 ⬜ (tests only):** the first pinch run failed because the dev server reloaded the page while compiling the route. Warm the route first.
- **F8 ⬜ (user decided 2026-12-27: say it):** closing an account now says the logo and banner are deleted: the list and card in Vendor's Settings, the Vendor guide, the closure email and Command's reinstate warning. Still to do: 👤 add the same line to https://ezzy.ph/account-data-deletion/ and the privacy policy's "Deleted Information" before production (read 2026-12-27: neither mentions it), and the Vendor mobile guide (`ezzy-vendor-mobile/src/components/dashboard/GuideModal/guideItems.ts:141`), another app, so not touched.
- **F9 ⬜ (existing, tests only):** 151 of Booker's saved reference pictures are out of date. They were last saved 2026-12-15, and the version badge in the corner has changed since (1.1.0 on 2026-12-22). Every one differs only inside that badge (measured 2026-12-27). Until they are saved again, a real visual change would be hard to spot. The other 94 browser tests pass. The user approved re-saving them 2026-12-27; done the same day, as its own commit.
- **F10 ⬜ (fixed in B3 2026-12-27):** after cropping, saving, removing or cancelling, keyboard focus fell back to the top of the page. It now returns to that image's upload button, or stays on the save bar. New test in `branding.spec.ts`.
- **F11 ⬜ (fixed in B3 2026-12-27):** a photo chosen while the previous crop window was still closing had its own window closed with it. Each photo now gets its own window, and a window closes only itself. New test in `branding.spec.ts`; the tests affected were repeated 4 times and pass.
- **F12 ⬜ (not a bug, no code change; 2026-12-27):** the "stuck" crop button was a mistake in the stress script. On a processor slowed 8 times, preparing the photo can take over 4 seconds; the script gave up, then waited for a button that had rightly gone. Measured again: 144 tries, 23 slow, all 23 applied the banner, 0 stuck.
- **F13 ⬜ (staging blocker; fixed 2026-12-27 in Vendor `612cb2b`, confirmed on staging the same day):** every call to `/api/vendor-branding` on staging answers 500. `sharp` loads `libvips-cpp.so` at run time, so Next's file tracing leaves it out of the deployed function. Builds and local runs pass because the whole `node_modules` is there. Reproduced by loading `sharp` from only the traced files (same missing file), fixed with `outputFileTracingIncludes` in `vendor/next.config.ts`, and the same test then loads it and encodes an image.

## Docs
Filled in when the plan closes. Changed so far: `architecture/schema.md`, `architecture/portals.md`, `vendor/AGENTS.md`, `booker/AGENTS.md`.
