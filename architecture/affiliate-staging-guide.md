# Affiliate app on staging: how to use it

**Written:** 2026-11-29 · **Plan:** [`.plans/2026-11-27-affiliate-app.md`](../.plans/2026-11-27-affiliate-app.md)
(stage 5, S1–S7) · **App:** <https://staging-affiliate.ezzy.ph> · **Database:** staging Supabase
`fbxbwnfeimzhgxpshdpa` · **Production:** live at <https://affiliate.ezzy.ph> since 2026-12-09 (this guide covers staging only).

How to get into the staging affiliate app, which accounts to use, how to make test data the real way,
and what to check when something looks wrong.

---

## 1. No seed data, on purpose

Staging is **not** seeded for the affiliate feature, and does not need to be:

- **Plan 1 decided against seed data** (`2026-11-14-affiliate-data-layer.md`, L1, 2026-11-22): affiliate
  data comes from the apps, so it goes through the same database rules real data will.
- **Staging already has realistic data** from plan 2's staging run (2026-11-27): an affiliate with six
  referred vendors, commission lines, three withdrawals in different end states and payout details (§3).
- **A seed script would bypass the rules being tested.** Commission lines are written by a trigger when a
  booking completes, and withdrawals by plan 1's functions. Rows inserted by hand would prove nothing.

What staging needs instead is **accounts you can sign in with** (§4).

## 2. One-time setup before the first sign-in

Do these in order. Each one is a step in the plan's Release table.

| # | Where | What | Why |
|---|---|---|---|
| 1 | Vercel → affiliate project → **Settings → Deployment Protection** | Make it match staging-command / vendor / booker: no **Vercel Authentication** on `staging-affiliate.ezzy.ph` | Today the site redirects everyone to a Vercel login (`vercel.com/sso-api`). Affiliates and set-password links can't get past it (plan F39) |
| 2 | Vercel (S2–S3) | Six env vars, all **Config**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_DOMAIN`, `NEXT_PUBLIC_APP_URL=https://staging-affiliate.ezzy.ph`, `NEXT_PUBLIC_VENDOR_URL=https://staging-vendor.ezzy.ph`. Plus two **secrets**, server-only: `SUPABASE_SERVICE_ROLE_KEY` (sign-up routes, plan 3b) and `AFFILIATE_PAYOUT_ENCRYPTION_KEY` with the **same value as staging Command's `AFFILIATE_PAYOUT_ENCRYPTION_KEY`** (`.plans/2026-12-08-affiliate-payout-own-key.md`; never the vendor key `PAYOUT_ENCRYPTION_KEY`) | `NEXT_PUBLIC_*` values are baked in at build time: after changing one, redeploy with the build cache off |
| 3 | Staging Supabase → **Auth → URL Configuration** (S4) | Add exactly `https://staging-affiliate.ezzy.ph` (no trailing slash) to the redirect allow-list | Without it, a set-password link can't send people back to the app |
| 4 | Vercel → **command** project, staging env (S5) | `PORTAL_URL_AFFILIATE=https://staging-affiliate.ezzy.ph`, then redeploy staging Command from commit `9ed912e` | Until this is set, Command's invitations say "PORTAL_URL_AFFILIATE is not set". Record the new Command deployment in plan 2's P4 |
| 5 | Staging Supabase + Command (S6) | The accounts in §4 | — |

## 3. What is on staging today

Read-only check, 2026-11-29. Settings: **tax 12 %** (commission live since 2026-11-27 16:43 UTC, which
can't be undone), **minimum withdrawal ₱5**, default rate **1 %**, Ezzy fee 11 %.

| Affiliate | Email | Affiliate portal | What it has | Good for |
|---|---|---|---|---|
| **REF one** · `TSTREF2` | `ref@ezzy.oh` ⚠️ undeliverable | **No** (vendor only) | 6 referred vendors (incl. Summit, White Cup), 2 lines (₱50 withdrawn, ₱20 available), withdrawals W-1001 completed · W-1002 rejected · W-1003 transfer failed, payout details BDO ••••6655 | Every real-data screen: Overview, Vendors, Commission, Withdraw history, raising and cancelling a withdrawal |
| S4 Staff Affiliate · `S4STAFF02` | `s4-staff-1@example.com` ⚠️ | Yes | Staff (paid through payroll), 1 line paid by payroll (W-1004) | The staff view (no Withdraw button) |
| S4 Import New · `S4IMP01` | `s4-import-1@example.com` ⚠️ | Yes | Rate override 1.5 %, nothing else | An empty affiliate |
| Marites Bautista · `S4IMP02` | `demo.booker1@example.invalid` ⚠️ | Yes | Nothing | — |

⚠️ **None of these addresses can receive email**, and every way into the app starts with a set-password
email. That is why §4 exists.

**One earned line is on its way.** Booking `30000000-…0003` at Summit Athletics Club (credited to
TSTREF2) is `returned`. The hourly auto-confirm job should complete it around **2026-12-01 01:00 UTC**,
which writes an earned line of about **₱0.90** (₱102 fee × 0.88 × 1 %), available 7 days later.

## 4. Accounts to sign in with (decision D7)

Two accounts, both at email addresses **you** can read:

1. **A new affiliate**, for the invite flow, the code change, the staff flag and the "access removed" check.
   - Staging Command → **Affiliates → Import**, with a one-row CSV:
     `name,email,code,rate` / `Your Name,you+aff1@yourdomain,YOURCODE01,`
   - Confirm the import, then press **Send invitation** on that row. Import shows whether the email went
     (Add User doesn't: plan 2 F46).
2. **REF one, re-addressed**, for the screens with real data.
   - Staging Supabase dashboard → **Authentication → Users** → `ref@ezzy.oh` → change the email to an
     address you can read.
   - Staging Command → **Users** → REF one → **Edit User** → add the **Affiliate** portal → save.
   - Command → **Affiliates → Import** → a CSV row with that address and `TSTREF2` → it reads "Already
     imported" → **Send invitation**.

Plus addresses work (`you+aff1@…`, `you+ref@…`) if your mail provider supports them.

## 5. Getting in

1. Open the **set-password email**. On staging, Supabase Auth emails go to the **real address**.
2. The link opens `staging-affiliate.ezzy.ph` on a set-password form. Choose a password.
3. You land on **Overview**. Next time, sign in at <https://staging-affiliate.ezzy.ph> with the email and
   password. **Forgot?** on the sign-in page mails a new link.

**Who gets in:** an account needs all three of an **active** profile, the **Affiliate portal** and an
**affiliate record** (`affiliate/lib/affiliateGate.ts`). Anyone else sees "This account doesn't have
access…" and is signed out. This is the same rule the database uses.

## 6. Making more test data, the real way

Everything below goes through the apps, so it is tested as it would run in production.

| You want | Do this |
|---|---|
| Money to withdraw | Command → the affiliate → **Add adjustment** (e.g. ₱20, with a reason). Available at once |
| Payout details | Command → the affiliate → **Add payout details** (made-up numbers on staging). The affiliate only ever sees them masked |
| A withdrawal | Affiliate app → **Withdraw** (balance ≥ ₱5 and payout details set). Admins get `affiliate_withdrawal_requested`. Cancel is possible until Command starts it |
| To process it | Command → **Affiliates → Withdrawals** → open it → **Start processing** → **Mark as completed** with a reference, or **Reject** |
| A referred vendor | Register a vendor through `https://staging-vendor.ezzy.ph/?ref=<CODE>`, or Command → affiliate → **Credit a vendor** (only vendors under 30 days old with no referrer) |
| A real earned line | A paid booking at a referred vendor reaches `completed` (booker confirms, or the 3-day auto-confirm). Only its **first** completion earns |
| A held line | The booker raises **Something's wrong** on a completed booking: its earned line is held |
| A new affiliate, the self-service way | Once `.plans/2026-11-30-affiliate-signup-and-guides.md` is on staging: affiliate app → **Create an account**, tick the agreement. The confirm link arrives at **`cto@ezzy.ph`** (it is a notification, see below), not the address you typed. Open it, then create the code in the guide. Use a `+tag` address so each test account is distinct |

## 7. Where emails go on staging

| Email | Goes to |
|---|---|
| Set-password links, Forgot password (Supabase Auth) | The **real** address on the account |
| Notifications (withdrawal received / completed / rejected, code changed, admins' request alert, **the sign-up confirm link** `affiliate_signup_confirm`) | The override inbox **`cto@ezzy.ph`**. The log (`notification_emails`) still shows who it was meant for |

## 8. When something looks wrong

| You see | Likely cause |
|---|---|
| A Vercel login page | Deployment Protection is still on (§2 step 1) |
| "This account doesn't have access…" | The account lacks the Affiliate portal, is not active, or has no affiliate record (§5) |
| Command's invitation says "PORTAL_URL_AFFILIATE is not set" | §2 step 4 not done, or Command not redeployed since |
| The set-password link opens Command or an error page | The allow-list entry is missing or not exact (§2 step 3) |
| Old name or old values after changing an env var | `NEXT_PUBLIC_*` was baked into the old build: redeploy with the build cache off |
| The code card has Copy code but **no link, Copy link or Share link** | `NEXT_PUBLIC_VENDOR_URL` wasn't set when the build ran (the card hides the link rather than show a wrong one). Set it and rebuild with the build cache off (plan 3b F36, 2026-12-06) |
| Signed out of another app while testing on **localhost** | Shared `localhost` cookies (plan F31). Doesn't happen on the hosted staging sites |
| Booking dates one day early | The browser isn't on Manila time (plan 2 F47, booker) |

## 9. Don'ts

- **Don't seed or insert affiliate rows by hand** (§1). If a check really needs a row the apps can't make,
  that is a decision for the plan, made first.
- **Don't delete affiliates or their history.** Codes stay reserved, logs are append-only, and an account
  with commission can't be deleted (by design). Suspend instead.
- **Don't use undeliverable addresses** for accounts you need to sign in with.
- **Don't change the tax rate expecting to switch commission off.** Once set it can't be cleared.
- **Don't give the affiliate project an `AFFILIATE_PAYOUT_ENCRYPTION_KEY` that differs from Command's** (`.plans/2026-12-08-affiliate-payout-own-key.md`).
  Saves still succeed, but Command can't decrypt them. Compare by hash, never by printing the value. And don't give it
  `PAYOUT_ENCRYPTION_KEY` at all: that is the vendor key.
- **Don't put either secret in a `NEXT_PUBLIC_` variable.**
