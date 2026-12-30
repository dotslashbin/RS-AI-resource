# Authentication and Access Control

## Model Summary

Access in this platform has three independent layers, all enforced at the database level:

1. **Active status** — Is this user account active? (`profiles.status_id = 1`)
2. **Portal membership** — Does this user have access to this portal? (row in `user_portals`)
3. **Role** — What can this user do within that portal? (`user_roles` or `vendor_members`)

A user can be active and have portal access but no elevated role — that is the default state for bookers and vendor members. Elevated roles (`admin`, `root`, `vendor-admin`) must be explicitly granted.

---

## Authentication

**Supabase Auth is the only authentication mechanism.** Custom auth must never be implemented.

On signup, Supabase Auth creates a row in `auth.users`. A database trigger (`handle_new_user`) immediately creates a matching row in `public.profiles`:

```sql
-- Fires on INSERT to auth.users
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

The `profiles` row copies `id`, `full_name` (from `raw_user_meta_data`), and `email`. It sets `status_id = 3` (pending_activation) by default — newly registered users cannot access any live data until a Command admin activates them.

A second trigger (`handle_user_email_update`) keeps `profiles.email` in sync if the user changes their email address in Supabase Auth.

### Password recovery

Password recovery is implemented end-to-end in all three portals. The flow:

1. From the login screen the user requests a reset; the portal calls `resetPassword(email, redirectTo)` (in `auth.service.ts`), passing the app origin as `redirectTo` so the recovery link returns to the app.
2. **The main browser client is PKCE, not implicit — despite what `lib/supabase/client.ts` appears to say.** It passes `flowType: "implicit"`, and `@supabase/ssr`'s `createBrowserClient` **discards it**: the option is set *after* the caller's `auth` options are spread (`createBrowserClient.js` — `...options?.auth` then `flowType: "pkce"`). This file used to claim the opposite, and that false claim cost several production failures in August 2026. The **reset request** itself no longer goes through that client: all three portals request it through a separate implicit-flow `lib/supabase/recoveryRequestClient.ts` (see "Two link shapes" below — the distinction is load-bearing).
3. Recovery is detected via a module-load `PASSWORD_RECOVERY` listener exposed as `isRecoveryDetected()`. `useAppShell` waits for `recoverySessionReady()` and then sets `recoveryMode`; `AppShell` renders `LoginPage` in a `"reset"` view (set-new-password form) — **keyed**, so switching views remounts it.
4. **The portal access gate is skipped during recovery.** The normal mount check (`verify*Access` → `signOut()` for users lacking that portal) would otherwise destroy the recovery session before the password is updated. During recovery the gate early-returns so the recovery session survives until `updatePassword(newPassword)` succeeds; portal access is still enforced at the next login.
5. The user leaves the reset view by setting a password, or via **"Back to Sign In"** (`handleCancelReset`), which clears the latch below, signs out and reloads to a clean origin.

Recovery (auth) emails are separate from notification emails — they are sent by Supabase Auth (GoTrue), delivered via Resend SMTP when hosted and via Supabase's local mailer (Mailpit) in local dev. They do **not** go through the `send-notification-email` Edge Function.

> ⚠️ **Auth SMTP is per-project dashboard configuration and is in no migration, no
> `config.toml`, and no repo file** — `[auth.email.smtp]` is commented out and
> `config push` must never be run. A hosted project without it falls back to Supabase's
> built-in mailer, which delivers **only to project team members** and returns
> *"Error sending recovery email"* for anyone else. **Production has it configured
> (Resend, `no-reply@ezzy.ph`); staging did not**, which is why every auth email failed
> there on 2026-08-18 while production was fine. Configure it per project at
> Authentication → Emails → SMTP Settings. Note there is **no** non-prod override for auth
> email — `NOTIFICATION_EMAIL_OVERRIDE_TO` covers only the notification Edge Function — so
> once staging SMTP is on, staging password resets reach real inboxes. Use test addresses.

#### Two link shapes, and why only one of them used to work

**There are two kinds of recovery link, decided by whichever client *requested* it.**

| Requested by | Link shape | Consumed how |
|---|---|---|
| The **browser** (Forgot Password) — **vendor**, since 2026-09-25; **booker and command**, since 2026-12-17 (staging and production 2026-12-18) | `#access_token=…&type=recovery` | Requested through a separate implicit-flow client (`recoveryRequestClient.ts` in each app: `vendor/lib/supabase/`, `booker/lib/supabase/`, `command/lib/supabase/`), so it gets the same shape as the server's links and is consumed the same way. Opens in any browser. |
| The **browser** (Forgot Password) — **booker, command**, before 2026-12-17 | `?code=…`, **no fragment** | Requested through the PKCE client, so the `code-verifier` lived only in the requesting browser. Opening the link elsewhere failed. Historical; no longer produced. |
| The **server** (Command creating a user) | `#access_token=…&type=recovery` | The admin client is plain `@supabase/supabase-js`, sends no `code_challenge`, so GoTrue emails an *implicit* link. |

`resetPasswordForEmail` only attaches a `code_challenge` when the requesting client is
PKCE (`auth-js` — `if (this.flowType === 'pkce')`). So when Command began mailing
set-password links from the server (2026-08-17), the browser received an **implicit**
link — and auth-js refused it outright:

```
GoTrueClient._getSessionFromURL
  case 'implicit':
    if (this.flowType === 'pkce') throw AuthPKCEGrantCodeExchangeError
```

No session was created, yet the set-password form still rendered (it was gated on a bare
string match for `type=recovery` in the fragment), so submitting produced
**`Auth session missing!`**.

**The fix, in all three portals** (`lib/supabase/client.ts` — byte-identical until 2026-09-25; vendor has since diverged, see below):
`readHashTokens()` pulls the pair out of the fragment and `client.auth.setSession()`
establishes the session auth-js declined to — `setSession` is flow-agnostic, so this works
under PKCE. A `?code=` link puts nothing in the fragment, so the path is **inert for PKCE
Forgot Password**. `recoverySessionReady()` exposes when that has settled; a rejected token
routes into the existing `authHashError` path (see below) rather than a second one.

**And one more, subtler failure it exposed** (`useAppShell` + `AppShell`): `LoginPage`
seeds its view from `initialView` via `useState` — **first mount only** — and both shell
branches render it at the same position, so React *updates* rather than remounts. Making
`recoveryMode` asynchronous meant the component mounted as `"login"` before the session
arrived, and the later `initialView="reset"` was silently ignored. Fixed by gating the
render on `recoveryResolving` until the fragment is consumed, **plus a `key` on every
`LoginPage` branch** so a view switch always remounts. The `key` also removes a
pre-existing race in the *PKCE* path, which had the same latent bug and only worked
because the code exchange usually beat the component mount.

#### A `?code=` link only works in the browser that requested it

The PKCE code-verifier lives in the requesting browser (the `<storageKey>-code-verifier`
cookie). auth-js treats `?code=` as a callback only when that verifier is present
(`GoTrueClient._isPKCECallback`). Opened in another browser, a phone's mail app, or after
site data was cleared, the URL is **silently ignored**: no session, no event, no error, just
a plain login screen. Supabase's docs state the same limit for the PKCE link.

- **Vendor (fixed 2026-09-25):**
  - Forgot Password now requests the reset through an implicit-flow client, so the link
    works in any browser.
  - Any `?code=` that still arrives (old emails, expired links) is classified at load by
    `vendor/lib/authCodeCallback.ts`, *before* auth-js runs. We can't check afterwards,
    because `useAppShell`'s URL sync rewrites the query on mount.
  - A missing verifier routes to the `pkce_verifier_missing` copy, and a rejected
    exchange to the generic copy; both go through the existing `authHashError` path.
  - Plan: `.plans/2026-09-25-vendor-password-recovery-cross-browser-fix.md`.
- **Booker and Command web still have this limit.** Tracked as F22 in `.plans/2026-08-25-vendor-launch-followups.md`.
  Until it is done, their `lib/supabase/client.ts` is **no longer byte-identical** to
  Vendor's. Vendor adds the `codeCallback` guard and a parameterised `failRecovery`.
- **Why an implicit link is acceptable here:** any reset link that works across browsers
  can be used by anyone who holds it; that is inherent, and already true of every Command
  onboarding link. The tokens are in the fragment, which is never sent to a server, and
  `client.ts` drops them with `replaceState` right after `setSession`.
- **The alternative** is a `token_hash` email template plus a server `/auth/confirm`
  route. The template is project-wide, so that change would touch every client, including
  mobile (follow-ups F24).

> **Do not "simplify" any of this.** Every clause above is load-bearing and each one
> corresponds to a production failure: `.plans/2026-08-17-command-new-user-password-onboarding.md`
> B3 (the mismatch), B4 (dead form), B5 (the view latch), B6 (the vendor/booker review).

#### Two non-obvious things about the URL fragment

Both were production bugs on 2026-08-10. Both are easy to reintroduce by "simplifying" `lib/supabase/client.ts`, so the reasoning is recorded here.

**The fragment does not survive a refresh, and only when the token is *valid*.** `auth-js` clears it (`GoTrueClient.js` — `window.location.hash = ''`) on the line *after* `_getUser(access_token)` succeeds. An invalid token throws before that and leaves the fragment in place. So a good recovery link creates a session and erases the only evidence of *why* the session exists; on reload `isRecoveryDetected()` was false, `PASSWORD_RECOVERY` did not re-fire (it fires while processing a recovery URL, never when restoring a session from storage), and the app auto-logged the user straight in with **no password ever set**. That matters because Command creates every user without one (`command/app/api/users/route.ts`), making recovery their only onboarding path — and since 2026-08-17 Command *starts* that recovery itself on creation, so this is the path every new user actually walks (see "How a Command-created user gets a password" below).

> **Fix:** the flag is mirrored into `sessionStorage` under `rs.recovery`, so recovery mode survives a reload. `clearRecovery()` discharges it on a successful `updatePassword()` and on "Back to Sign In". `sessionStorage`, not `localStorage`, so an abandoned recovery dies with the tab instead of wedging a later visit. Storage access is `try`/`catch`-wrapped — privacy modes degrade to the old behaviour rather than throwing.
>
> Rejected alternative: reading `amr` from the JWT. GoTrue files recovery and magic-link under the same OTP method, and `amr` describes how the session *began* — it does not change once the password is set, so it would trap the user on the reset form forever.

**A rejected link carries `error=…` and NOT `type=recovery`.** Verified against live GoTrue:

```
#error=access_denied&error_code=otp_expired
&error_description=Email+link+is+invalid+or+has+expired
```

Nothing matched that shape, so every expired, reused or malformed link dropped the user on an ordinary login page with no banner, no toast and no console line — an invisible dead end.

> **Fix:** `lib/authHashError.ts` (present in all three portals) parses the fragment with `URLSearchParams` — `error_description` encodes spaces as `+`, which naive splitting mangles — maps `otp_expired` to actionable copy, and falls back to the provider's `error_description` verbatim so an unmapped code is still shown rather than swallowed. `client.ts` reads it at module load (same reason as the latch: `detectSessionInUrl` clears the hash before React mounts), rewrites the URL via `history.replaceState`, and exposes `getAuthUrlError()`, which seeds `loginError` in each `useLoginPage.ts`. Unit-tested in `vendor/lib/authHashError.test.ts`, including a regression that a **success** fragment is not misread as an error.

### Changing a password while signed in

Since 2026-08-10 every portal also exposes a self-service password change, so a user who skipped the recovery step is not dependent on another email:

| Portal | Where | Component |
|---|---|---|
| `command` | Settings → **Password** tab | `components/settings/SecuritySettingsPage/` |
| `vendor` | Settings → Password card | `components/settings/SecurityCard/` |
| `booker` | Settings → Password card | `components/settings/SecurityCard/` |

All three share the same hook logic (8-character minimum, mirroring the recovery form; mismatch warned only once the confirm field has content) and call the existing `updatePassword()` in `auth.service.ts`. In `command` that minimum is no longer a literal — it lives in `command/lib/password.ts` as `MIN_PASSWORD_LENGTH`, shared by the recovery form, this settings form and the root set-password route (2026-08-17). `vendor` also caps passwords at **72 bytes**, Supabase's bcrypt limit, on signup, recovery and Settings (`isPasswordTooLong` in `vendor/lib/registration.ts`, 2026-11-15); booker and command do not yet, so an over-limit password there gets Supabase's raw error.

Two deliberate choices:

- **No sign-out on success.** The recovery form signs out because there the session exists solely to set a password; here the user is mid-task and Supabase keeps the session valid across `updateUser({ password })`.
- **No current-password re-authentication.** Standard practice, skipped on purpose: every Command-created account has *no* password, so the prompt would lock out exactly the people the feature exists for. The session remains the auth boundary, consistent with the recovery form. Revisit if step-up auth is ever introduced.

### How a Command-created user gets a password

Command creates accounts with **no password** (`auth.admin.createUser` is called without one). Until 2026-08-17 it also sent nothing — the GoTrue admin *create* endpoint has no mail path — so the account existed and nobody was ever told. There are now three ways a password gets set, in the order you should reach for them. See `.plans/2026-08-17-command-new-user-password-onboarding.md`.

| # | Path | Who triggers it | When to use |
|---|---|---|---|
| 1 | **Automatic on creation** — the create route calls `resetPasswordForEmail` after the grant writes | anyone who can add a user | the default; nothing to do |
| 2 | **Send set-password link** — button in the user detail modal | root only | the mail was lost or expired, or the account predates 2026-08-17 |
| 3 | **Set password** — root types one directly (`auth.admin.updateUserById`) | root only | **the normal path for a new Command admin** (see below); also break-glass when the person cannot receive mail |

**Provisioning a Command admin: use path 3, not path 1.** Creating an `admin`/`root` user
or granting the `command` portal is already root-only (`command/app/api/users/route.ts`),
so whoever creates the account can set its password on the spot. That path touches no
email, no GoTrue link, no redirect and no URL fragment — it cannot fail the way a mailed
link can. Path 1 exists for **vendor and booker** users, who are not in the room and need
a self-service link. Two things that are **not** acceptable substitutes: a fixed default
password (identical on every account, and discoverable from the repo), and emailing the
password (permanent and plaintext, where a link would have expired).

Three things about this that are easy to get wrong:

- **It sends a `recovery` link, not an `invite` link.** All three portals latch recovery on the literal string `type=recovery` (`lib/supabase/client.ts`, byte-identical across command/vendor/booker), so reusing recovery means the receiving portal needs **no new code**. `inviteUserByEmail` emits `type=invite` and would require changing all three. This is why the receiving apps were untouched by that work.
- **The link must be aimed at the user's own portal**, resolved by `command/lib/portalOrigins.server.ts` from `PORTAL_URL_COMMAND` / `PORTAL_URL_VENDOR` / `PORTAL_URL_BOOKER` (server-only, per-environment), priority `command` > `vendor` > `booker`. Sending a vendor to Command would let them set a password and then be told they have no access.
  📌 **The values for every environment — production, staging and local — live in `command/README.md` → "Environment variables" → "The four `PORTAL_URL_*` variables".** That table is the reference to check when setting these up; this document deliberately does not duplicate it.
- **An unset or blank variable means "do not send", and that is deliberate.** A blank value and a *malformed* value are reported differently on purpose — the first is an expected opt-out, the second is a deployment fault.

  Production kept `PORTAL_URL_BOOKER` blank for exactly this reason until 2026-09-07: `booker.ezzy.ph` pointed at the *staging* Supabase project, so a production-minted recovery token could not validate there. **It is now set** — booker was repointed at production first, confirmed by CSP, and only then was the variable filled in. ⚠️ **That order is the rule, not an anecdote.** Setting it first mints set-password links aimed at a booker on the wrong database, and those tokens fail for the users least able to diagnose it — every Command-created account. If booker is ever repointed again, blank this variable *before* the move.

Path 3 sends no email by design; the operator passes the password on out of band. There is no "must change password" flag in GoTrue, so it is a genuine break-glass rather than a routine onboarding step.

---

## User Lifecycle

There are two onboarding paths depending on the portal:

### Vendor self-registration path (sign up first, KYC after)

Revised 2026-09-30 (`.plans/2026-09-30-vendor-signup-before-kyc.md`). Signing up
creates the account; verification (KYC) is submitted afterwards by the signed-in
vendor. Until 2026-09-30 **no account existed until the whole KYC packet was
submitted** (D-7 = D in `vendor-kyc.md`) — that decision was reversed, so an
abandoned signup now leaves a real account and a pending vendor behind (accepted,
plan D2). Full subsystem: `vendor-kyc.md`.

**1. Signup — `POST /api/auth/register`** (service role, rollback on any failure;
a few KB of JSON, no files):

1. Create a confirmed Supabase Auth user (bypasses email verification)
2. Set the user's profile to `status_id = active`
3. Grant `vendor` portal access (`user_portals` row)
4. Create the vendor with `status_id = pending_activation` (`accreditation_no` null)
5. Link the user as `vendor-admin` in `vendor_members`
6. Record the referral, if any, then the policy consent (`legal_acceptances`) **last**
7. Notify the vendor (`vendor_registration_received` — "your account is ready, next
   verify your business") and Command (`new_user_registration`)

The client then signs in with the same credentials and routes the new vendor
through the **same access verdict as any login** — which lands it on the KYC form.

**2. First KYC submission — `POST /api/kyc/submit`** (signed in):

- The browser uploads each file **directly** to `vendor-kyc/{vendorId}/…` with the
  vendor's own session — allowed by the bucket's "kyc vendor admin upload own"
  policy now that the vendor row exists. No staging prefix and no signed-URL hop;
  no request body ever carries a file, so Vercel's 4.5 MB body cap does not apply.
- The route verifies the caller from the cookie session (portal grant, active
  profile, vendor-admin of **this** vendor — `assertVendorAdmin` with
  `requireActiveVendor: false`, since the vendor may be pending, active or
  suspended), refuses with 409 if a header already exists (also on a PK race),
  checks every named object exists and totals the **real** sizes, then — service
  role, rollback on failure — inserts the `vendor_kyc` header (`submitted`), the
  `vendor_kyc_documents` rows and, for a company, `vendors.accreditation_no`, and
  notifies Command (`vendor_pending_approval`).
- **Why a route, not RLS:** `authenticated` has no INSERT on `vendor_kyc`, and may add
  document rows only while the header is `rejected`. Widening that would let a
  vendor edit a packet under review (plan D5/I1).

**Result — who gets the dashboard.** The vendor portal (web and mobile) opens only
for a vendor that is **active AND whose KYC is `approved`** (plan D1). Everyone
else lands on the KYC surface, which shows the form (no packet), "under review"
(submitted), the resubmit editor (rejected) or "approved — awaiting activation";
a suspended vendor sees a suspended notice above the form/editor when those apply.
Activation itself is still a manual Command action, but since 2026-09-30 it
**requires** an approved packet — enforced by the trigger
`enforce_vendor_activation_requires_kyc` (`20260930000001`), and by Command's UI
before it. A vendor stays invisible to bookers until activated.

```
Signup (2 steps: business details → account + consent)
    ▼
POST /api/auth/register  →  user (active) · vendor (pending_activation) · membership
    ▼   auto sign-in, same verdict as login
KYC form (type → documents → ID + selfie → review)
    ▼
POST /api/kyc/submit  →  vendor_kyc (submitted) · vendor_kyc_documents · files
    ▼
Command: approve packet  →  activate (trigger requires approved)
    ▼
Vendor dashboard (active AND approved)
```

### Booker self-registration path

The booker portal has a registration form that calls the server-side Route Handler `POST /api/register`. This handler uses the service-role client (inlined in the route rather than via a shared `lib/supabase/admin.ts`) to:

1. Create a confirmed Supabase Auth user (bypasses email verification)
2. Immediately set the user's profile to `status_id = active` and store their phone number
3. Grant `booker` portal access (`user_portals` row)
4. Assign the `member` role (`user_roles` row)
5. Roll back on any failure — if a step fails, the just-created auth user is removed via `admin.deleteUser` so no partial account is left behind
6. Notify Command — fires a `new_user_registration` notification to command admins (best-effort; failure never blocks the registration response)

**Result:** The user is immediately active and can log in to the Booker Portal. No Command admin intervention is required.

```
Booker registration form
    │
    ▼
POST /api/register (service role — bypasses RLS)
    │
    ├─ auth.users row created (confirmed)
    ├─ profiles row: status = active, phone stored
    ├─ user_portals row: booker portal
    └─ user_roles row: member
    │
    ▼
User can log in immediately
```

### Manual (Command-admin) path

For Command portal users and any account that does not self-register through one of the portal registration forms:

```
User created by Command admin (via /api/users Route Handler)
    │
    ▼
profiles row: status = active (Command admin sets this explicitly)
    │
    ▼
Command admin grants portal access (user_portals row)
    │   (vendor / booker — the command portal is root-only)
    ▼
User can now log in
    │
    ▼ (optional — for elevated access)
Command admin assigns role (user_roles row)  — member only
    OR
Root assigns admin / root, or grants the command portal
    OR
Vendor admin grants vendor membership (vendor_members row)
```

### App-level access verification

Each portal has a service function that re-checks access from the client side on session restore:

- `booker.service.ts` → `verifyBookerAccess()`: checks `status = active` + `user_portals` (booker) + `user_roles` (member). Returns `{ allowed, reason }` where reason can be `"no_access"`, `"suspended"`, or `"pending"`.
  ⚠️ **`member` exactly — `admin` and `root` do not count.** An admin with the booker portal but no `member` row gets "You do not have access" (seen on production 2026-11-29, `.plans/2026-11-28-booker-overlap-booking-message.md` F10). Command models one role per user, so it cannot grant both; the fix is a second `user_roles` row (`member`) beside `admin`, after which Command's Users page may list the account as "member".
- `command.service.ts` → `verifyCommandAccess()`: checks active + command portal + admin or root role. Also returns `isRoot`, which drives **UI gating only** — Command hides the `admin`/`root` role options, the `command` portal toggle, and the edit/suspend/delete actions on privileged rows from non-root callers. That is an affordance, not a boundary: the Users page writes to Supabase directly from the browser, so RLS and the `/api/users` route are what actually enforce the rules.

These are in addition to RLS — they drive the login gate UI (showing appropriate error states). They do not replace RLS.

---

## Portals

Portals are rows in the `portals` table (seeded, not user-editable):

| ID | Name | Portal |
|----|------|--------|
| 1 | `vendor` | Ezzy Vendor (`./vendor`) |
| 2 | `booker` | Ezzy Booker (`./booker`) |
| 3 | `command` | Ezzy Command (`./command`) |
| 4 | `affiliate` | Ezzy Affiliate (`./affiliate`) — row added by `20261118000001`; granted from Command's Users page (plan 2); the app is built (plan 3) and on its way to staging |

Access to a portal is determined by the presence of a `user_portals` row for `(user_id, portal_id)`. A user can have access to multiple portals — their `profiles` row is shared across all of them.

The portals table is the gate. Having an active Supabase Auth session does not grant access to any data — the user must also have a portal row and an active status.

---

## Roles

Roles are rows in the `roles` table (seeded, not user-editable):

| ID | Name | Scope | Where assigned |
|----|------|-------|----------------|
| 1 | `root` | Platform-wide | `user_roles` |
| 2 | `admin` | Platform-wide | `user_roles` |
| 3 | `member` | Platform-wide | `user_roles` |
| 4 | `vendor-admin` | Per-vendor | `vendor_members` |

**Platform-wide roles** (`user_roles`): Apply across the entire system. `root` is a superuser that can delete bookings and perform other destructive operations. `admin` can manage users and vendors. `member` is the standard role — all bookers and basic vendor staff hold this role.

**`admin` and `root` are not interchangeable for user management.** Since
`20260807000001_command_access_grant_root_only.sql`, granting or revoking
**Command access is root-only**. Concretely, a non-root `admin` cannot:

- assign the `admin` or `root` role to anyone, including themselves;
- grant or revoke the `command` portal on any user;
- edit, suspend, or delete a user who already holds `admin` or `root`.

An `admin` keeps full CRUD over `member`-level users and over anyone's `vendor`
and `booker` portals, and still reads every user (see the read/write split
below). Existing non-root admins keep their own Command access — the restriction
governs who may *grant* access, never who currently holds it.

Two consequences worth knowing:

- **Containing a compromised admin now requires root.** The restriction is
  symmetric, so one admin can no longer suspend or de-role another. This is
  deliberate — it also stops an attacker holding one admin account from locking
  out the others — but it makes a reachable root part of incident response.
- **There is no cap on the number of roots.** More than one `root` is supported
  and is the recommended break-glass; only an existing root can create another.

**The root account cannot be removed through the app.** Three guards cover it,
none of which is a dedicated "protect root" check: `DELETE /api/users` rejects
self-delete, it rejects a non-root caller deleting a privileged target, and RLS
blocks an admin from suspending or de-roling a root. A last-root count check was
considered and rejected as unreachable — if "never zero roots" is ever needed as
a hard invariant, it belongs in a DB trigger or partial index on `user_roles`,
which would also cover the service-role and dashboard paths a route check cannot
see.

**Vendor-scoped roles** (`vendor_members`): `vendor-admin` grants administrative access to a specific vendor's data. A user can be `vendor-admin` of multiple vendors (one `vendor_members` row per vendor). The `vendor_members.role_id` is constrained to `member` (3) or `vendor-admin` (4) — platform roles belong in `user_roles`.

---

## Affiliates — a capability, not a role (2026-09-18)

An **affiliate** is a user who holds a referral code, so that vendors who sign up
through their link are credited to them. It is deliberately **not** a row in `roles`.

**The whole definition is a row in `public.affiliates`** (`user_id` PK → `profiles`,
plus `referral_code`). There is no `affiliate` role, nothing is added to `profiles`,
and giving someone a code changes neither their role nor their portals. See
`schema.md` for the table and `.plans/2026-09-17-affiliate-referral-codes-interim.md`
(D11) for the decision.

**Why not a role.** `user_roles` is modelled one-role-per-user, and portal access is
checked *through* the role — `verifyBookerAccess` requires `member`. Making affiliate
a role would force an existing booker to **surrender the role their access depends
on** in order to hold a referral code. As a capability, a booker can be an affiliate
and keep every bit of their booker access, and promoting any existing user later is a
single INSERT.

**How affiliates are kept out of the portals — with no affiliate-specific check.** A
person who exists only to be an affiliate is simply a user with **no `user_portals`
rows**, so every portal gate refuses them by the ordinary rule in this document
(portal membership first). Nothing in any portal mentions affiliates.

- ⚠️ **Accepted residual risk.** Such a user can still use *Forgot Password* on any
  portal, set a password and obtain a valid Supabase session; each portal then signs
  them out at the gate. With the raw JWT, RLS lets an active user with no portals read
  only public catalogue data — the lookup tables, `divisions`, and active offerings,
  schedules and staff. Judged acceptable; the stronger alternative (a GoTrue ban) was
  declined as affiliate-specific machinery. ✅ **Narrowed 2026-11-18 (`20261118000006`):**
  active **vendors** — whose rows carry phone and email — now need the `booker` portal, so
  affiliates see no vendor contact details (affiliate Q12).
- **Suspending the user is the off switch.** A referral is credited only when the
  affiliate's profile is `active` (`vendor/lib/referralLookup.ts`), so suspension stops
  new attributions while leaving past ones intact.
- **Who manages them:** admin and root alike — holding a code grants no access, so it
  is not privilege-adjacent. Writes go through Command's service-role
  `/api/users` (create-with-code) and `/api/affiliates` (read / assign / change /
  remove); `authenticated` has **no write grant** on either affiliate table, so a code
  can never be minted from a browser session.
- **Deleting an affiliate's account does not delete their referrals.**
  `vendor_referrals.affiliate_user_id` is `on delete set null`, not `restrict`: a
  RESTRICT made **account closure** fail at its last, un-undoable step (the auth-user
  delete in `command/lib/accountDeletion/execute.server.ts`). The referral survives with
  its `referral_code` snapshot; only the link to the person drops. Command's delete
  route still refuses to delete an affiliate who has referrals — that check, not the
  FK, is now the guard against careless deletion.

---

### The affiliate portal and its data layer (2026-11-18)

Plan of record: `.plans/2026-11-14-affiliate-data-layer.md` (migrations `20261118000001`–`06`,
`20261121000001`; local, staging, and production since 2026-12-09), with `20261123000001` (plan 2, payout
format `v2`) and `20261127000001` (plan 3, `affiliate_my_terms()`). Discovery decisions:
`.plans/2026-11-02-affiliate-dashboard-discovery.md`. The app: `.plans/2026-11-27-affiliate-app.md`.

- **Signing in:** the `affiliate` portal row (4) exists. An affiliate needs an active profile,
  that portal **and** an `affiliates` row — the same three things every affiliate function checks
  (`affiliate_assert_affiliate_caller`); still no role. Command grants the portal (Users page, plan 2,
  which only offers it to someone with a referral code). The app's gate checks all three, and a
  database refusal (`42501`) mid-session re-runs the gate and signs a refused user out.
- **What an affiliate reads (RLS, own rows only, active + `affiliate` portal):** their
  `affiliates` row, code history, payout destination (masked `display`; the ciphertext is
  unreadable without the server key, as for vendors), commission lines and withdrawals.
  Vendors only through `affiliate_my_vendors()`: name, status, signup and activation dates,
  never contact details. **Nothing an affiliate can read carries booker data.**
- **Writes are definer functions only.** Affiliate callers: `check_my_referral_code`,
  `change_my_referral_code` (once per 30 days), `affiliate_request_withdrawal`,
  `affiliate_cancel_withdrawal`; reads `affiliate_balance`, `affiliate_my_vendors`,
  `affiliate_my_upcoming`, `affiliate_my_terms` (rate, tax rate, worked example — the affiliate
  cannot read `platform_fee_settings` itself). Command callers (admin/root, active): terms, code changes, payout
  details, the withdrawal lifecycle, payroll, manual adjustments, referrer changes. An affiliate's **own** payout
  details are written through the affiliate app's server route (see "Affiliate payout self-entry" below), never
  by a browser role.
- **No one acts on their own affiliate account in Command** (Q8). One helper,
  `affiliate_assert_command_actor()`, refuses it in every Command function, and a trigger on
  `booking_transaction_corrections` refuses a fee correction by the transaction's own referrer.
- **The vendor app's lookup** calls `resolve_referral_code()`, executable by `service_role`
  only, so old codes keep crediting their holder.

### Affiliate self-registration path (2026-11-30)

Plan of record: `.plans/2026-11-30-affiliate-signup-and-guides.md` (backbone `20261130000001`; local ✅,
staging and production with plans 1–3). It **reverses discovery Q10** ("Command-invited only"): anyone may
now become an affiliate from the affiliate app's sign-in page. Command's import and invite still work.

The affiliate app's `POST /api/auth/register` (service role, read only in `affiliate/lib/supabase/admin.ts`):

1. Refuses without `acceptedLegal: true`, server-side, whatever the form did.
2. Creates an **unconfirmed** auth user (`email_confirm: false`, unlike booker and vendor, D3). An email
   that already has an account is refused with "ask the Ezzy team to add affiliate access" (sign-up only
   creates new accounts; Command's import grants the capability to existing ones).
3. Sets the profile `active`, grants the `affiliate` portal, and calls **`affiliate_signup_create(uuid)`**
   (service role only), which inserts the `affiliates` row with a random **starter code** `NEW` + 12 hex,
   recorded as source **`signup`**. The app reads "no code yet" from that registry row and never shows the
   starter; the first pick goes through `change_my_referral_code` (source `affiliate`), which does not
   count against the 30-day limit, and replacing a starter sends no "code changed" notification.
4. Writes three `legal_acceptances` rows **last** (source `affiliate_signup`; `rewards` = the Deals &
   Rewards Policy, `terms`, `privacy`).
5. Rolls back by deleting the auth user (cascades profile, portal grant, affiliates row).
6. Sends the confirmation: `admin.generateLink({ type: "magiclink" })` → a one-time link
   `/?confirm=<hashed_token>` in an **`affiliate_signup_confirm` notification** (generic email template;
   on staging it goes to the `NOTIFICATION_EMAIL_OVERRIDE_TO` inbox, not the person). The bell never lists
   that type. `POST /api/auth/resend-confirmation` re-sends for an unconfirmed affiliate, at most once per
   5 minutes, and answers the same whatever the address.

Until confirmed, password sign-in is refused (`email_not_confirmed`) and the app offers "Send it again".
⚠️ The confirmation path was measured on **local** only; staging and production have
`disable_signup: true` (booker pre-release F6), and the plan's parked probe B1 checks `generateLink` there
before staging.

- ⚠️ **Self-referral is now easier** (plan I6): anyone can sign up as an affiliate and register a vendor
  with their own code. The money control that remains is Command's review of every withdrawal (Q21).
  "Payout details that only Command enters" (Q46) no longer holds since 2026-12-07 (next section, D12).

### Affiliate payout self-entry (2026-12-07)

Plan of record: `.plans/2026-12-06-affiliate-payout-self-entry.md` (backbone `20261206000001`; local ✅, staging ✅ 2026-12-07; production: migrations pushed and the affiliate app live 2026-12-09, Command's side of the key rollout still pending). It **reverses discovery Q17, Q26 and Q32** for the affiliate's own row: an affiliate saves or
removes a bank account, GCash or Maya wallet in the affiliate app's Settings, as vendors do. Maya was added
later (`.plans/2026-12-12-affiliate-maya-payout-method.md`; backbone `20261212000001` lets `set_my_affiliate_payout_method`
accept `maya`, and the stored row is the same masked shape). Affiliate payouts are made by hand, so Maya affiliates are
not in the PESONet file. Command's own entry
(`set_affiliate_payout_method()`) is unchanged and still serves support cases.

- **The write path:** the browser sends the details to the affiliate app's `PUT` / `DELETE /api/payout-method`.
  The route refuses any `Origin` other than `NEXT_PUBLIC_APP_URL` (403) and a request with no session (401). It
  takes the user from `getUser()`, never from the body, validates and masks the details, encrypts them in Command's
  `v2` format (AAD = the user id), and calls `set_my_affiliate_payout_method` / `remove_my_affiliate_payout_method`
  with the admin client. Those functions are **`service_role` only** and re-check the affiliate gate for that id.
  No browser role can write the table, and the browser never sees the key or the blob.
- **Affiliate details have their own key** (since 2026-12-08, `.plans/2026-12-08-affiliate-payout-own-key.md`, replacing the self-entry plan's
  shared key, D17): `AFFILIATE_PAYOUT_ENCRYPTION_KEY`, held by the affiliate app and Command only, the same value in
  both per environment. Command uses it only in `app/api/affiliate-payout` (`encryptAffiliateDetails` /
  `decryptAffiliateDetails`); vendor details stay on `PAYOUT_ENCRYPTION_KEY` (vendor + Command). So a breach of the
  affiliate deployment can't decrypt vendor details. The key is read only in `affiliate/lib/payout/crypto.server.ts`;
  `affiliate/lib/payoutKeyScope.test.ts` guards that and fails if any affiliate file names the vendor key.
- **Controls that remain (D12):** Command reviews every withdrawal (Q21), and Command's payout card shows who entered the details
  ("Entered by <the affiliate> … Identity confirmed by: the affiliate's own signed-in session (affiliate app)"),
  from `affiliate_payout_method_log`. No hold period and no password re-entry (vendor has neither); a change is
  refused while a withdrawal is open or being paid. **No notification and no email** on a change, as for vendors
  (D12 revised 2026-12-07; `20261207000001` removed the notice `20261206000001` had added).

## RLS Helper Functions

All RLS policies use these `SECURITY DEFINER` functions defined in `20260504000002_schema.sql`. They are `SECURITY DEFINER` to avoid recursion (RLS on `profiles` would otherwise trigger when checking `profiles` inside a policy).

### `public.is_active() → boolean`
Returns `true` if the calling user's profile has the `active` status.  
Used in nearly every RLS policy as the first gate.

```sql
create function public.is_active()
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    join public.statuses s on s.id = p.status_id
    where p.id = auth.uid() and s.name = 'active'
  )
$$;
```

### `public.is_portal_member(portal_name text) → boolean`
Returns `true` if the calling user has a row in `user_portals` for the named portal (regardless of active status — `is_active()` should be called separately if needed).

```sql
create function public.is_portal_member(portal_name text)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.user_portals up
    join public.portals p on p.id = up.portal_id
    where up.user_id = auth.uid() and p.name = portal_name
  )
$$;
```

### `public.has_role(role_name text) → boolean`
Returns `true` if the calling user has a platform-wide role assignment in `user_roles` for the named role.

```sql
create function public.has_role(role_name text)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid() and r.name = role_name
  )
$$;
```

### `public.is_privileged_user(p_user_id uuid) → boolean`
Returns `true` if the **given** user (not the caller) holds `admin` or `root` in `user_roles`. Added by `20260807000001_command_access_grant_root_only.sql`. Every other helper answers "what may the caller do?"; this one answers "how protected is the target?", which is what makes admin-manages-admin expressible in a policy.

```sql
create or replace function public.is_privileged_user(p_user_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_user_id and r.name in ('admin', 'root')
  )
$$;
```

`SECURITY DEFINER` is required, not stylistic: the `user_roles` policies call it while reading `user_roles`, and it would otherwise recurse.

### `public.is_vendor_member(p_vendor_id uuid) → boolean`
Returns `true` if the calling user has any membership row in `vendor_members` for the given vendor.

### `public.has_vendor_role(p_vendor_id uuid, p_role_name text) → boolean`
Returns `true` if the calling user has a specific role at a specific vendor.

```sql
create function public.has_vendor_role(p_vendor_id uuid, p_role_name text)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.vendor_members am
    join public.roles r on r.id = am.role_id
    where am.user_id = auth.uid()
      and am.vendor_id = has_vendor_role.p_vendor_id
      and r.name = has_vendor_role.p_role_name
  )
$$;
```

---

## Table Grants (privilege layer beneath RLS)

RLS is the *row* filter, but it only runs **after** PostgREST passes the table-level privilege check. The `public`-schema defaults grant the API roles no DML, so every table needs explicit `GRANT`s (see `20260620000001_api_role_grants.sql`):

- **`anon`** — no table privileges (no policy targets anon; unauthenticated requests read nothing). The only things `anon` can do are **execute `get_public_offering(uuid)` and `get_public_vendor_offerings(uuid)`** (see "Public shared-offering read" below), each of which returns a fixed whitelist, never a table. Since `20261220000001`, `anon` can also execute `get_public_stats()`, `get_public_vendors(…)` and `api_key_lookup(text)`, but these return `NULL` unless the request carries the API's database secret (see "API keys for outside servers" below).
- **`authenticated`** — only the operations each table's RLS policies permit (never `TRUNCATE`); RLS then narrows to the allowed rows.
- **`service_role`** — full DML (trusted server-side role; bypasses RLS).

A table with RLS but no grant returns `permission denied` for logged-in users — so **every new table migration must add its grants**.

## RLS Policy Patterns

### Booker data access pattern
```sql
-- Bookers can only read their own data
using (booker_id = auth.uid() and public.is_active())
```

### Vendor admin data access pattern
```sql
-- Vendor admins can read all data for their vendor
using (public.is_active() and public.has_vendor_role(vendor_id, 'vendor-admin'))
```

### Command admin pattern
```sql
-- Command admins (admin or root) can read all data platform-wide
using (
  public.is_portal_member('command')
  and (public.has_role('admin') or public.has_role('root'))
)
```

### The booker write pattern: a `SECURITY DEFINER` RPC, never an UPDATE policy

A booker holds **SELECT and INSERT on `bookings` and no UPDATE policy at all**, and that is
deliberate — `20260801000002` states it outright: an UPDATE policy would expose `price_paid`,
`is_paid` and `payment_reference`, and a column-level grant is role-wide. So every booker-initiated
change of state is an RPC.

⚠️ **The INSERT is guarded by a trigger, not by RLS** (`20261111000001`). The INSERT policy checks only
`booker_id = auth.uid() and is_active()`, and the grant is table-wide, so before that migration a booker
could insert a booking already `is_paid`, `confirmed`, `booked_via = 'kiosk'`. `bookings_settle_on_insert`
now derives `is_paid` from the derived price and forces `payment_reference`, `status` and `booked_via` for
any caller with a JWT subject. `price_paid` was already derived by `check_booking_consistency()`.

| RPC | What it is for | Guard that is NOT in the trigger |
|---|---|---|
| `booker_cancel_booking(uuid)` | Cancel one's own booking | unpaid **or free** (paid means `is_paid and price_paid > 0` since `20261111000001`); 24 h before the booked time once `confirmed` |
| `raise_booking_dispute(uuid, text, text)` | Flag a booking, or ask for a refund | `kind` decides which; the role is derived server-side |
| `resolve_booking_dispute(uuid, text, text)` | **Command only** — close a flag | sets `app.status_change_note` so the transition trigger accepts the write |

⚠️ **The conditions live in the RPC, not the trigger, and that split matters.**
`validate_booking_status_transition()` is **actor-aware but not intent-aware** — it cannot tell a
booker-initiated write from a vendor's or Command's. Putting "unpaid only" or the 24-hour rule
there would impose them on vendor and Command cancellations too. The trigger therefore answers only
*"may this actor make this move?"*; the RPC answers *"should they, right now?"*.

⚠️ **`auth.uid()` survives inside `SECURITY DEFINER`**, so the trigger still sees the booker. An
RPC does not let a booker bypass the transition rules — it only gives them a write path at all.

⚠️ **Widening the trigger opens no second door**, because the booker still has no UPDATE grant. That
is why `20261003000001` could safely add `v_booker` to two arms.

### Privilege-tiered write pattern (`profiles`, `user_portals`, `user_roles`)
These three tables gate writes on the **target's** privilege as well as the
caller's. `profiles`, `user_portals` and `user_roles` are the only tables using
this shape:

```sql
-- Writes: root unrestricted; admin only on non-privileged targets
using (
  public.is_portal_member('command')
  and (
    public.has_role('root')
    or (public.has_role('admin') and not public.is_privileged_user(user_id))
  )
)
```

The `user_roles` insert/update `with check` adds a second, independent clause —
`role_id not in (select id from public.roles where name in ('admin','root'))` —
which is the actual escalation guard. It is evaluated on the literal row being
written and does not depend on whether `is_privileged_user()` can see that row
within the same statement. **Do not remove it as redundant.** The `user_portals`
policies likewise add `portal_id <> (select id from public.portals where name = 'command')`.

> ⚠️ **Reads and writes must be split.** `user_portals` and `user_roles`
> originally used a single `FOR ALL` policy, whose `USING` clause governs
> `SELECT` too. Narrowing it in place would have broken the Command Users page:
> portal chips disappear and `command/services/users.service.ts` falls back to
> `role: "member"`, displaying root and every admin as **Member**. Each table
> therefore has a broad `FOR SELECT` policy plus separate restricted
> `INSERT`/`UPDATE`/`DELETE` policies. Any future attempt to restrict writes on
> a `FOR ALL` table must split it the same way first.

### Where RLS is not enough: service-role routes
`command/app/api/users/route.ts` creates and deletes users with the
**service-role client, which bypasses every policy above**. The tiering is
therefore duplicated in the route: `verifyCaller()` reports whether the caller is
root, `POST` rejects a privileged role or the `command` portal from a non-root
caller, and `DELETE` rejects privileged targets. Without this, an admin could
create a `root` account on an email they control and password-reset into it.
**Any new service-role write path over these tables must re-implement the same
checks** — RLS will not do it for you.

### Public lookup table pattern
```sql
-- Lookup tables (statuses, portals, roles) are readable by all authenticated users
using (true)
```

### Schedule blocks: SELECT policies only, writes through RPCs (2026-12)
`schedule_blocks` (`20261204000001`) follows the write-pattern above. `authenticated` gets SELECT
only, and no insert, update or delete policy exists. Vendor admins read their own vendor's rows
and command admins read all rows. Writes go through `save_schedule_block()` and
`remove_schedule_block()`, both `SECURITY DEFINER`, restricted to vendor admins of the vendor
they name, and the only write path (plan D12). Bookers have no table policy at all: a booker's
own insert cannot see the table through RLS, so the booking guard reads it through
`schedule_block_for_booking()` (`SECURITY DEFINER`, returns only the comment).
`get_schedule_blocks()` returns comment, dates and window for active schedules only, to any
active signed-in user. `anon` has no grant on the table or any of these functions.

### Booker browsing pattern (vendors, schedules)
```sql
-- Active bookers can read active records from any vendor
-- (no vendor membership required — this is public catalogue data)
using (public.is_active() and <record>.is_active = true)
```
⚠️ **`vendors` also requires the booker portal** since `20261118000006` (policy "active bookers
can read active vendors": `is_active() and is_portal_member('booker')` and an active status),
because vendor rows carry contact details. The other catalogue tables still use the pattern above.

### Public shared-offering read (`get_public_offering`, 2026-11-19)
The **only** data a signed-out visitor can read: one offering, opened from a shared link
(booker `/?offering=<uuid>`; plan `.plans/2026-11-19-offering-share-links.md`). Migration
`20261117000001_public_offering_rpc.sql`.

- **A `SECURITY DEFINER` function, not anon RLS policies** (plan D2). Opening `offerings`,
  `vendors` or `offering_attachments` to `anon` would expose every column (vendor phone,
  email, address) to the anon key. The function exposes one id at a time and a fixed set of
  fields; the tables stay `anon`-closed.
- **Returns** offering `name`, `category`, `description`, `price`, `duration_minutes`,
  `duration_unit`; division `slug`/`name`; vendor `name`, `city`, `province`; active
  `kind = 'photo'` attachments with a `storage_path` (bucket `offering-photos`, public).
  **Never** the offering id, code, fulfilment pattern, requirements or agreements, vendor
  tagline, phone, email, address or hours, schedules, staff or slot counts. ⚠️ Add a field only
  by changing the plan's D3 first: this list *is* the anonymous exposure.
- **`NULL` for every unavailable case alike** — unknown id, inactive offering, vendor not
  `active` — so the answer never reveals whether an offering existed.
- **Grants:** `revoke all … from public, anon, authenticated`, then `grant execute … to anon,
  authenticated, service_role`. This project's default privileges grant EXECUTE on every new
  function to all three API roles, so a revoke from `public` alone is not enough.
- Booker also calls it when signed in, to decide "no longer available" with the same rule.
- Regression test: `backbone/supabase/tests/public_offering_rpc_test.sql` (local only).

### Public shared-vendor read (`get_public_vendor_offerings`, 2026-11-29)
The second anon-callable function: a vendor's public page, opened from a shared vendor link
(booker `/?vendor=<uuid>`; plan `.plans/2026-11-29-vendor-offerings-share-page.md`). Migration
`20261129000001_public_vendor_offerings_rpc.sql`. Same shape and rules as the one above:
`SECURITY DEFINER`, `stable`, `search_path = public`, the same revoke-then-grant to `anon`,
`authenticated` and `service_role`.

- **Rule:** the vendor's status is `active`; its offerings are the **active** ones, ordered
  `code, id` as the signed-in catalogue is. `NULL` for an unknown or non-active vendor alike. An
  active vendor with no active offerings returns `offerings: []`.
- **Returns** vendor `name`, `city`, `province`, division `slug`/`name`; per offering its `id`
  (needed to open it), `name`, `category`, `price`, `duration_minutes`, `duration_unit`, and
  **one** cover photo (first active photo with a file, by `sort_order`). **Never** vendor id,
  offering code or description, tagline, phone, email, address, hours, schedules, staff,
  requirements or documents. The offering ids add nothing new: they are already public through
  offering links.
- Booker also calls it when signed in, to decide "no longer available" with the same rule.
- Regression test: `backbone/supabase/tests/public_vendor_offerings_rpc_test.sql` (local only).

---

### API keys for outside servers (`api/`, 2026-12-20)

`.plans/2026-12-11-public-api-app.md`. The read-only API at `ezzyapi.ezzy.ph` lets other **servers**
(the WordPress site first) read active vendors and offerings. It is the one approved exception to
"no custom authentication" (D17): these keys identify a server, not a person. People still sign in
only through Supabase Auth, and nobody signs in to `api/`.

- **Keys** are 64 random hex characters, made and revoked by a **Command admin or root** (D23, 2026-12-28, superseding D18)
  in Command (Settings → API Keys, `command/app/api/api-keys/route.ts`, service role; `verifyCommandCaller()` admits only the `admin`/`root` roles).
  The full key is shown once. `api_keys` stores only its SHA-256 hash and first 8 characters.
- **Key types** (`20261229000001`, `.plans/2026-12-29-role-based-api-keys.md`). **Public** keys read the four public endpoints; any admin or root may make or revoke them. **Vendor** keys are bound to one vendor and read that vendor's own offerings and bookings; any admin or root may make one, only for an active vendor, and the key stops working while its vendor is not active. **Admin** keys read vendor readiness; only root may make or revoke them. The check constraint `api_keys_vendor_binding` makes a vendor key name a vendor and no other key does. Existing keys are all `public`.
- **`api_keys` access:** select policy "command admin or root reads api keys" (`is_active()`,
  `is_portal_member('command')`, `has_role('admin') or has_role('root')`; the original root-only policy from `20261220000001` is replaced by migration `20261228000001`, live on local, staging and production since 2026-12-28, per `.plans/2026-12-28-command-api-keys-for-admins.md` B1). `authenticated` has `SELECT` only.
  `service_role` has `SELECT, INSERT` and `UPDATE (revoked_at, revoked_by)` only, after a
  `revoke all`. Nobody can delete a key; the trigger `api_keys_guard_update` stops a revoked key
  from being restored or re-attributed (it still lets `on delete set null` clear a user's name).
- **The database secret:** `is_public_api_caller()` (internal, executable by nobody) compares the
  request's `x-public-api-secret` header with the Vault secret `public_api_secret`. It fails closed:
  no secret, or one shorter than 32 characters, means false. The Vault secret is created by hand in
  each environment, never in a migration; a `db reset` removes it.
- **The key check:** `api_active_keys()` returns `NULL` without the database secret, otherwise every
  active key as `{"hash","id","label","scope","key_type","vendor_id","vendor_active"}` (`[]` when none). A vendor key whose vendor is not active is left out of the API's list, so it is refused like a revoked key. Each API instance loads it at most
  once a minute and checks keys in memory, so made-up keys never reach the database
  (`.plans/2026-12-11-public-api-app.md` F19). The API turns `NULL` into `503` (its configuration
  is wrong), never `401`. The older `api_key_lookup(hash)` (`{"found":…}` per key) is no longer
  called by the API and stays only until production runs the new code.
- **Where the check runs:** `api/proxy.ts`, before Vercel's CDN cache, so cached answers need a valid
  key too. A revoked key stops working, and a new key starts working, within about a minute.
- **What it exposes:** the same public fields as the share pages, plus totals and a paged list of
  active vendors (name, tagline, city, province, division, active-offering count). No phone, email,
  address or non-active vendor. Admin keys also read each vendor's readiness: status, KYC status,
  offerings, payout method, availability, `is_bookable` and the blockers. Vendor keys read only their
  own vendor's offerings and bookings, with no customer details. No key can write; writing would need
  its own plan (D19).

---

## What Each Portal Can See

| Table | Booker | Vendor Admin | Command Admin |
|-------|---------|---------------|---------------|
| `profiles` | Own row | Own row | All rows |
| `vendors` | Active only | Own vendor | All |
| `offerings` | Active only | Own vendor | All |
| `schedules` | Active only | Own vendor (all statuses) | All |
| `schedule_blocks` | None (reads via `get_schedule_blocks()`: comment, dates, window, active schedules) | Own vendor (incl. removed history) | All (read) |
| `staff` | Active only | Own vendor | All |
| `bookings` | Own bookings | Own vendor bookings | All |
| `booking_documents` | Own | Own vendor's | All |
| `vendor_kyc` | — | Own (read + resubmit) | All (read + review) |
| `vendor_kyc_documents` | — | Own (add/remove while `rejected`) | All (read) |
| `kyc_document_types` | All (guidance) | All (guidance) | All (+ manage) |

**Signed out (`anon`):** no table at all. Two functions: `get_public_offering(uuid)` returns the
public fields of one active offering of an active vendor, and `get_public_vendor_offerings(uuid)`
returns an active vendor's public header and its active offerings (see "Public shared-offering
read" and "Public shared-vendor read"). Four more, `get_public_stats()`, `get_public_vendors(…)`
`api_key_lookup(text)` and `api_active_keys()`, are executable by `anon` but answer `NULL` to anyone without the
`api/` app's database secret.

---

## Adding a New Portal or Role

If a new portal or role is ever needed:

1. Add a row to `portals` or `roles` via a new migration (these are seed tables — never mutate them directly)
2. Write RLS policies for any tables the new portal needs to access
3. Update the helper functions or add new ones if the access pattern doesn't fit existing helpers
4. Create a new Next.js app in the workspace root following the same conventions as the existing portals

---

## Security Notes

- `SUPABASE_SERVICE_ROLE_KEY` bypasses all RLS. It must never appear in client-side code, `.env.local` committed to version control, or any `NEXT_PUBLIC_` variable.
- The service-role client (`lib/supabase/admin.ts` in the vendor portal) is used exclusively in server-side Route Handlers (e.g., the registration endpoint). It must never be imported in client components.
- The `anon` key (used when no user is logged in) should only be able to read truly public data. Since 2026-11-29 that is exactly two open functions, `get_public_offering(uuid)` (shared offering links) and `get_public_vendor_offerings(uuid)` (shared vendor links); every table still requires an authenticated session. Since 2026-12-20 (`20261220000001`) three more are executable by `anon` but **closed by a secret**: `get_public_stats()`, `get_public_vendors(…)` and `api_key_lookup(text)` return `NULL` unless the request's `x-public-api-secret` header matches the Vault secret `public_api_secret`, which only the `api/` app holds. Any new anon-callable function is a security change under the approval gates.
- Session handling is **client-side for all auth gating**: these are implicit-flow SPAs, so the Supabase browser client persists and refreshes the session in the browser, and the `useAppShell` hooks drive every access decision on the client. Do not implement custom session management.
- ⚠️ **Corrected 2026-08-25 — there IS middleware, and it does refresh cookies.** This bullet previously said the apps have "no `middleware.ts`" and that `@supabase/ssr` server clients are "not [used] for middleware-based cookie refresh". Both halves were wrong. **Next 16 renamed middleware to `proxy.ts`**, and all three portals ship an identical one (`vendor/proxy.ts`, `booker/proxy.ts`, `command/proxy.ts`): it builds a `createServerClient`, calls `await supabase.auth.getUser()` to refresh the session cookie, and returns `NextResponse.next({ request })` on a catch-all matcher (`/((?!_next/static|_next/image|favicon.ico).*)`). A build prints it as `ƒ Proxy (Middleware)`. It performs **no redirect and no rewrite**, and never touches the query string — so it is a cookie-refresh layer, not a routing or gating layer, and the client-side gating above is still the whole story for access control. Grepping for `middleware.ts` will find nothing; grep for `proxy.ts`.
- `prevent_status_self_update()` is a DB trigger that blocks any non-admin from changing their own `status_id` via a direct update, even if they have an authenticated session.

---

## Future Considerations

- **Self-service registration:** Implemented for bookers (immediate activation) and vendor operators (vendor pending activation). Command portal users still require manual creation — **by root**, since the change above.
- **Production bootstrap:** `seed.sql` is local-only and must never run in production, and `db push` does not run seeds — so a hosted environment gets a working schema with no way to log in to Command. Use **`backbone/supabase/bootstrap/production-root.sql`**: create the auth user in the Dashboard with your chosen email and password (step 1), then run that file to set the profile active and grant the `command` portal + `root` role (step 2). It is idempotent, contains no credentials, and grants the command portal only. Because only root can mint privileged users, losing that account means no account can grant Command access again through the app — provision a reachable standby root (repeat both steps with a second email) or document a service-role break-glass. See also `.plans/2026-08-07-command-root-only-command-access.md` §5.
- **SSO / OAuth:** Supabase Auth supports OAuth providers (Google, Facebook). If added, the `handle_new_user` trigger still fires and the portal-granting flow remains unchanged.
- **Vendor-level roles beyond admin:** If vendors need staff-level portal access (view their own schedule, check in bookers), a new role `vendor-staff` can be added to `roles` and `vendor_members`, with targeted RLS policies.
- **Role expiry:** `user_portals.granted_at` and `vendor_members.granted_at` record when access was granted but there is no expiry mechanism. Adding a `revoked_at` column and incorporating it into RLS policies would support time-limited access.
