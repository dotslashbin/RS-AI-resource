# affiliate-signup-guide — visual preview

**Date:** 2026-11-30 · **Plan:** [`2026-11-30-affiliate-signup-and-guides.md`](../../2026-11-30-affiliate-signup-and-guides.md), joining plan 3's release ([`2026-11-27-affiliate-app.md`](../../2026-11-27-affiliate-app.md)) · **Status:** **approved by the user 2026-11-30** ("OK, I'm good with that"); built and checked locally 2026-11-30 — this folder is the design record, not the implementation.

Open [index.html](index.html) directly in a browser (no server). The **PREVIEW** bar picks a
screen and a theme, e.g. `index.html?screen=guide-first&theme=dark`. Narrow the window below
860px for the tab-bar layout and below 640px for the phone layout.

> ⚠️ **Read this first: the terms the box asks people to agree to pay a different rate from
> the app.** The referral terms on ezzy.ph say affiliates earn **1% of the completed transaction
> value** (₱10,000 booking → ₱100). The app, plan 1 and discovery Q34/Q35 pay **1% of Ezzy's fee
> after tax** (the same booking → about ₱9.68). Signing up through this screen would have people
> agree to the first figure and then be paid the second. See **F2**. This has to be settled
> before sign-up ships. It is not a design question.

## What it shows

Two additions to the affiliate app. Everything else is the approved design, unchanged.

| # | Screen | What to look at |
|---|---|---|
| 1 | Sign in · new link | The existing sign-in page with **one new row** under Sign In: "New to Ezzy Affiliate? **Create an account**". On the left, the badge "Invite Only" becomes **"Free to join"**, and the third point "Invite only … There is no sign-up" becomes "Free to join · Sign up, pick your own referral code and start sharing". Nothing else moves. |
| 2 | Sign up · not yet agreed | Same page, same panel. Full name, email, password, confirm. **One required box**: "I have read and agree to Ezzy's referral terms (the Deals & Rewards Policy), Terms of Use and Privacy Policy", with the three documents as links under it. **Create account stays disabled until the box is ticked**, and the reason is written under it. The box works in the preview. |
| 3 | Sign up · agreed | Filled in and ticked: the button is live. |
| 4 | Confirm your email | The existing "Check your inbox" view, worded for a new account. |
| 5 | First sign-in · guide opens | The **Getting Started** guide, copied from vendor's guide (same dialog, tab strip, item cards and footer). For an affiliate with **no code yet** it is titled "Welcome to Ezzy Affiliate", opens on the **Your code** tab (gold "start here" dot), and puts the **Create your referral code** form right there: a "Step 1 · Start here" panel saying why the code matters, then the same field and checks as Settings → Change your code. Typing works. |
| 6 | Code typed, checks pass | `marco-refers` → saved as **MARCOREFERS**; both checks ticked; **Create my code** is live. |
| 7 | Code already taken | `marco` → "Another affiliate already uses this code…"; the button stays disabled. (No blocked words: plan 1 D4.) |
| 8 | Code created | The guide switches to "Getting Started": a green "Your code is MARCOREFERS" line, the code, its share link and the **Copy code / Copy link** buttons. The other tabs (Overview, Vendors, Commission, Withdraw, Settings) explain each page. A tip on sharing sits in the footer. |
| 9 | Guide reopened | The **compass** button in the top bar (new; vendor's placement, next to the theme and bell buttons) reopens the guide at any time. Shown on the Withdraw tab. |
| 10 | Closed without a code | If they close the guide without making a code, the Overview carries one new card at the top: **"Create your referral code to start earning"** with a **Create my code** button that reopens the guide on step 1. Everything else is the dashboard's existing empty states. |
| 11 | Code exists | The same Overview with the card gone. |

**Not drawn:** errors from the sign-up itself (email already registered, weak password, passwords
differ); these reuse the page's existing red error line. The Settings and Vendors pages for an
affiliate with no code (see F4). Anything in Command.

## Design fit

- **Sign-in page:** every value is copied from `affiliate/components/auth/LoginPage/LoginPage.module.css`
  and `LegalLinks.module.css` (always dark, gold accent, blue tiles). The only new pieces are the
  "Create an account" row (the gold link style of "Forgot?"), the agreement box (a real checkbox
  styled like the inputs) and the reason line under the disabled button.
- **Dashboard:** everything above the "NEW IN THIS PREVIEW" marker in `preview.css` are the approved `affiliate-dashboard` preview's
  file, copied verbatim; the shell, cards, KPIs, code form, rule ticks and success line are the
  same markup. The header icons follow the real `AppHeader` (theme, bell); the **compass is the
  one new button**.
- **Guide:** a copy of `vendor/components/dashboard/GuideModal/` (560px dialog, 85vh, gradient
  header with the 34px compass tile, sideways-scrolling tab strip with a fade, one item card per
  tab with a 3px coloured left rule, tip in the footer), with vendor's `--sp-*` values moved to
  affiliate's `--rs-*` tokens. The "Step 1" panel and the Overview card use the sign-in page's
  gold, so "your next step" reads the same in both places.
- Every tappable control is ≥44px (ux-design §5), asserted by the runner. Both themes render
  from the same markup.
- **Additional packages required: probably one.** Vendor's guide is built on `@radix-ui/react-dialog`
  and `@radix-ui/react-tabs`. The affiliate app has **no Radix** (`affiliate/AGENTS.md`: "No Radix or
  shadcn components yet"), and adding any package is an approval gate. The alternative is a native
  `<dialog>` with hand-written tabs. A decision for the plan.

## Limits

Static fixtures only: nothing is saved, no Supabase, no app imports, no network. The
`shoot.mjs` run asserts zero non-`file://` requests and fails if one is attempted.

- Fonts are a fallback. The real app loads Inter through `next/font`.
- The "E" tile stands in for the real `BrandLogo` mark.
- The dialog's backdrop blur (vendor uses `backdrop-blur-[6px]`) is not drawn; only the dim is.
- Focus trapping, Escape to close and live announcements are not simulated. They come from the
  dialog primitive the plan picks.
- Fixtures are invented ("Marco Reyes", the taken codes).

## Findings

**F1 — Where the affiliate terms are (verified 2026-11-30, must resolve in the build).**
ezzy.ph's **Terms of Use has no affiliate or referral section** (31 sections; §4 "Vendor and Partner
Accounts" is about vendors). The referral terms are in the **Deals & Rewards Policy**,
`https://ezzy.ph/deals-rewards-policy/` (effective 23 August 2026): §3 Referral Rewards, §4 1%
Referral Reward, §5 When Referral Rewards Are Earned, §6 Attribution, §7 Duration, §8 Payouts,
§9 Refunds and Cancellations, §15 Suspension, §21 Account Closure. No affiliate pages exist at
`/affiliate-terms/` or `/affiliate-program/` (both 404). The preview links to the Deals & Rewards
Policy, the Terms of Use and the Privacy Policy. The Deals & Rewards Policy is not in any app's
`lib/legal.ts` yet.

**F2 — ⚠️ The published terms and the app pay different amounts (must resolve before sign-up ships).**
Deals & Rewards Policy §4: "1% of the applicable completed transaction value", worked example
₱10,000 → ₱100. The Refer & Earn page (`https://ezzy.ph/refer-earn/`): "1% commission on eligible
transactions". The app and plan 1: 1% of **Ezzy's fee after tax** (discovery Q34, Q35), so about
**ten times less**. Making people tick a box agreeing to the first and then paying the second is a
trust and legal risk. Someone has to decide which is right: Legal updates the policy, or the rate
changes. Not a design question.

**F3 — ezzy.ph already has its own affiliate sign-up (must resolve).** The Refer & Earn page has a
form ("Generate My Referral Link") that takes name, email, mobile and **payout details** and promises
to "automatically create your unique EZZY referral link". That is a second way in, outside this app,
and it collects payout details the app keeps out of the affiliate's hands (discovery Q46). The plan
needs to say which one is the real way to sign up, and what happens to the website form.

**F4 — "No code yet" has nowhere to live in the database (must resolve; schema gate).**
`affiliates.referral_code` is `NOT NULL` (`backbone/supabase/migrations/20260917000001_affiliates_and_vendor_referrals.sql:58`).
A fresh sign-up has to either get a hidden starter code that the guide asks them to replace (and the
first pick must not use up the 30-day change limit, `20261118000002_affiliate_referral_codes.sql:303`),
or the column becomes nullable, which is a schema change touching plan 1's functions and Command.
The preview draws what the person sees either way: no code shown until they pick one.

**F5 — Recording the agreement needs a migration (schema gate).** Booker and vendor record consent in
`legal_acceptances`, whose `document_key` is limited to `terms, privacy, acceptable, refunds, cookies`
(`20260819000001_legal_acceptances.sql:49`). A `rewards` (or `referral`) key is not allowed yet, and
`affiliate/lib/legal.ts` deliberately has no consent machinery because affiliates could not sign up.

**F6 — Sign-up reverses decisions the app is built on (approval gates).** Discovery Q10 ("Command-invited
only for v1"), the sign-in copy (`LoginPage.tsx:33, 76, 130`), `affiliate/AGENTS.md` ("no
`SUPABASE_SERVICE_ROLE_KEY`, and no server routes") and Q21's abuse controls all assume no sign-up.
The gate (`lib/affiliateGate.ts`) needs an active profile, a `user_portals` row and an `affiliates`
row, so creating an account means writing all three: vendor does that in a server route with the
service role key. Security approval gate.

**F7 — Pre-existing: the live sign-in inputs are 42px tall (real build, minor).** `LoginPage.module.css`
`.input` (12px padding, 14px text) renders 42px, under the 44px floor; the runner caught it here.
The preview draws them at 44px. A one-line fix if the plan wants it.

**F8 — When the guide opens (decision).** Vendor's guide opens automatically once per browser
(`useGuideModal.ts`, a localStorage flag). The preview assumes a different rule for affiliates:
**open on every sign-in while there is no code**, then once more after the code exists, then only from
the compass. The Overview card (screen 10) keeps the nudge visible in between.

## Regenerating

```bash
node .plans/previews/_shared/shoot.mjs affiliate-signup-guide          # nine checks, no screenshots
node .plans/previews/_shared/shoot.mjs affiliate-signup-guide --shoot  # + contact sheets
```

Last run 2026-11-30: 11 screens × 2 viewports × 2 themes = 44 cells, 9 checks, 0 failures.
Still needs a real build: focus movement in the dialog, real fonts, the actual auth emails.
