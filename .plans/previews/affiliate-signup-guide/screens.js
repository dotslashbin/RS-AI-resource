/*
 * affiliate-signup-guide — the screens. THIS FILE IS THE WORK; everything else is scaffolding.
 *
 * Two additions to the affiliate app (plan 3, `.plans/2026-11-27-affiliate-app.md`), drawn for
 * approval BEFORE /plan-authoring writes the implementation plan:
 *   1. Sign up, on the existing sign-in page (`affiliate/components/auth/LoginPage/`), with a
 *      required agreement to the referral terms.
 *   2. A Getting Started guide shown on sign-in, copied from vendor's GuideModal
 *      (`vendor/components/dashboard/GuideModal/`), whose first job is to get a fresh
 *      affiliate to create their own referral code.
 *
 * Nothing new in look: the sign-in page reuses LoginPage.module.css's own values (always dark),
 * and the dashboard reuses the approved `affiliate-dashboard` preview's shell and preview.css
 * (copied verbatim into this folder's preview.css, new rules appended below a marker).
 *
 * Fixtures are INVENTED. The new affiliate is "Marco Reyes", signed up today, no vendors yet.
 */
"use strict";

(function () {
  const { esc, each, card, button } = window.PV;

  /* lucide-react glyphs (layout-dashboard, store, receipt, wallet, copy, settings, link, compass,
     bell, moon, check-circle, mail, eye, info, sparkles). */
  const GLYPH = {
    overview: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    vendors:  '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20"/>',
    lines:    '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    withdraw: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    copy:     '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    link:     '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    compass:  '<path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/>',
    bell:     '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    moon:     '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    tick:     '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
    mail:     '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    eye:      '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    info:     '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    x:        '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    left:     '<path d="m15 18-6-6 6-6"/>',
    spark:    '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    bulb:     '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  };
  const glyph = (name, size = 15) =>
    `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH[name]}</svg>`;

  /* ── fixtures ──────────────────────────────────────────────────────────────────────────── */
  const ME = { name: "Marco Reyes", email: "marco@example.com", rate: 1 };
  const VENDOR_ORIGIN = "https://vendor.ezzy.ph";
  /* The referral terms. ezzy.ph's Terms of Use has NO affiliate section (checked 2026-11-30);
     the referral terms are sections 3–9 of the Deals & Rewards Policy. See README F1. */
  const REFERRAL_TERMS = "https://ezzy.ph/deals-rewards-policy/";
  const TERMS = "https://ezzy.ph/terms-use/";
  const PRIVACY = "https://ezzy.ph/privacy-policy/";
  const LEGAL = [["Terms", TERMS], ["Privacy", PRIVACY], ["Acceptable Use", "https://ezzy.ph/acceptable-use-policy/"],
    ["Cookies", "https://ezzy.ph/cookie-policy/"], ["Refunds", "https://ezzy.ph/refund-cancellation-policy/"],
    ["Deletion", "https://ezzy.ph/account-data-deletion/"], ["Payments", "https://ezzy.ph/payment-policy/"],
    ["About", "https://ezzy.ph/about/"]]; // affiliate/lib/legal.ts ALL_LEGAL_LINKS, unchanged

  /* ════════════════════════════════ 1. Sign-in page (always dark) ════════════════════════════════ */

  /* The left panel's three features. Only the third changes: "Invite only … no sign-up" becomes
     the sign-up promise. The badge changes from "Invite Only" to "Free to join". */
  const FEATURES = [
    ["Your referrals", "See the vendors who joined Ezzy through your link"],
    ["Your commission", "Follow what those referrals have earned you"],
    ["Free to join", "Sign up, pick your own referral code and start sharing"],
  ];

  const legalLinks = () => `
    <nav aria-label="Legal" class="lg-legal">
      ${LEGAL.map(([t, h], i) => `${i ? '<span aria-hidden="true" class="lg-sep">·</span>' : ""}<a href="${h}" target="_blank" rel="noopener noreferrer">${t}</a>`).join("")}
    </nav>`;

  const loginShell = (form) => `
    <div class="lg-page">
      <div class="lg-shell">
        <div class="lg-left">
          <div class="lg-blob1"></div><div class="lg-blob2"></div>
          <div class="lg-brandrow">
            <div class="lg-logobox"><span class="lg-mark">E</span></div>
            <div><p class="lg-brandname">Ezzy Affiliate</p><p class="lg-brandsub">Affiliate Portal</p></div>
          </div>
          <div class="lg-badge"><span class="lg-badgedot"></span>Free to join</div>
          <h1 class="lg-h1">Your referrals.<br><span class="lg-grad">Your earnings.</span></h1>
          <p class="lg-lead">Ezzy Affiliate is where Ezzy affiliates follow the vendors they referred and the commission those referrals earn.</p>
          ${each(FEATURES, ([t, d]) => `
            <div class="lg-feature">
              <div class="lg-featicon">${glyph("tick", 11)}</div>
              <div><p class="lg-feattitle">${esc(t)}</p><p class="lg-featdesc">${esc(d)}</p></div>
            </div>`)}
        </div>
        <div class="lg-divider"></div>
        <div class="lg-right"><div class="lg-inner">
          <button type="button" class="lg-mobiletoggle" aria-label="About Ezzy Affiliate">${glyph("info", 16)}</button>
          ${form}
          ${legalLinks()}
        </div></div>
      </div>
    </div>`;

  const formHead = (title, sub, gold) => `
    <div class="lg-formhead">
      <div class="${gold ? "lg-iconbox-gold" : "lg-iconbox"}">${gold ? glyph(gold, 22) : '<span class="lg-mark lg-mark-lg">E</span>'}</div>
      <p class="lg-formtitle">${esc(title)}</p>
      <p class="lg-formsub">${esc(sub)}</p>
    </div>`;

  const field = (id, label, type, ph, val = "", extra = "") => `
    <div>
      <label for="${id}" class="lg-label">${esc(label)}</label>
      ${type === "password"
        ? `<div class="lg-pwwrap"><input id="${id}" type="password" placeholder="${esc(ph)}" value="${esc(val)}" class="lg-input lg-pwinput"${extra}><button type="button" class="lg-eye" aria-label="Show password">${glyph("eye", 15)}</button></div>`
        : `<input id="${id}" type="${type}" placeholder="${esc(ph)}" value="${esc(val)}" class="lg-input"${extra}>`}
    </div>`;

  /* Sign in: unchanged except for the "New to Ezzy Affiliate?" row under the button. */
  const signin = () => loginShell(`
    <form novalidate>
      ${formHead("Affiliate sign in", "affiliate.ezzy.ph")}
      <div class="lg-fields">
        ${field("login-email", "Email", "email", "you@example.com")}
        <div>
          <div class="lg-labelrow"><label for="login-password" class="lg-label lg-label-inline">Password</label><button type="button" class="lg-forgot">Forgot?</button></div>
          <div class="lg-pwwrap"><input id="login-password" type="password" placeholder="••••••••" class="lg-input lg-pwinput"><button type="button" class="lg-eye" aria-label="Show password">${glyph("eye", 15)}</button></div>
        </div>
      </div>
      <button type="button" class="lg-primary" data-goto="guide-first">Sign In</button>
      <p class="lg-switch">New to Ezzy Affiliate? <button type="button" class="lg-switchlink" data-goto="signup">Create an account</button></p>
    </form>`);

  /* Sign up: name, email, password ×2, and ONE required agreement. The button stays disabled,
     with its reason written under it, until the box is ticked (ux-design: a disabled control
     says why). `mount` makes the box work. */
  const signupForm = ({ agreed = false, error = "" } = {}) => loginShell(`
    <form novalidate id="lg-signup">
      <button type="button" class="lg-back" data-goto="signin">${glyph("left", 15)} Back to Sign In</button>
      ${formHead("Become an affiliate", "Free to join. You pick your referral code after you sign in.")}
      <div class="lg-fields">
        ${field("su-name", "Full name", "text", "Juan Dela Cruz", agreed ? ME.name : "")}
        ${field("su-email", "Email", "email", "you@example.com", agreed ? ME.email : "")}
        ${field("su-password", "Password", "password", "Min. 8 characters", agreed ? "••••••••••" : "")}
        ${field("su-confirm", "Confirm password", "password", "Re-enter your password", agreed ? "••••••••••" : "")}
      </div>
      <label class="lg-agree${error ? " is-error" : ""}" for="su-agree">
        <input type="checkbox" id="su-agree"${agreed ? " checked" : ""} aria-describedby="su-agree-why">
        <span class="lg-box" aria-hidden="true">${glyph("tick", 12)}</span>
        <span class="lg-agreetext">I have read and agree to Ezzy's referral terms (the Deals &amp; Rewards Policy), Terms of Use and Privacy Policy.</span>
      </label>
      <nav class="lg-agreelinks" aria-label="Read the policies">
        <a href="${REFERRAL_TERMS}" target="_blank" rel="noopener noreferrer">Referral terms</a><span aria-hidden="true" class="lg-sep">·</span>
        <a href="${TERMS}" target="_blank" rel="noopener noreferrer">Terms</a><span aria-hidden="true" class="lg-sep">·</span>
        <a href="${PRIVACY}" target="_blank" rel="noopener noreferrer">Privacy</a>
      </nav>
      ${error ? `<p role="alert" class="lg-error">${esc(error)}</p>` : ""}
      <button type="button" class="lg-primary" data-goto="signup-sent" data-submit${agreed ? "" : " disabled"}>Create account</button>
      <p class="lg-why" id="su-agree-why"${agreed ? " hidden" : ""}>Tick the box above to create your account.</p>
    </form>`);

  const mountSignup = (root) => {
    const box = root.querySelector("#su-agree");
    if (!box) return;
    const btn = root.querySelector("[data-submit]");
    const why = root.querySelector("#su-agree-why");
    box.addEventListener("change", () => { btn.disabled = !box.checked; why.hidden = box.checked; });
  };

  const signupSent = () => loginShell(`
    <div class="lg-center">
      <div class="lg-senticon">${glyph("mail", 28)}</div>
      <p class="lg-senttitle">Confirm your email</p>
      <p class="lg-sentdesc">We sent a link to <b>${esc(ME.email)}</b>. Open it to finish creating your account, then sign in. Check your spam folder if it doesn't arrive within a few minutes.</p>
      <button type="button" class="lg-secondary" data-goto="signin">Back to Sign In</button>
    </div>`);

  /* ════════════════════════════════ 2. Dashboard shell (approved design) ════════════════════════════════ */

  const NAV = [
    { id: "overview", label: "Overview" },
    { id: "vendors",  label: "Vendors" },
    { id: "lines",    label: "Commission" },
    { id: "withdraw", label: "Withdraw" },
  ];
  const navBtn = (n, active, cls) => `
    <button type="button" class="${cls}${n.id === active ? " is-on" : ""}"${n.id === active ? ' aria-current="page"' : ""}>
      ${glyph(n.id)}<span>${esc(n.label)}</span>
    </button>`;

  /* Same as affiliate-dashboard's shell, plus the real app's header icons (theme, bell — see
     affiliate/components/layout/AppHeader) and ONE new control: the compass that reopens the
     guide, vendor's TopBar recipe (`vendor/components/layout/TopBar/TopBar.tsx:160`). */
  const shell = (active, title, sub, body, overlay = "") => `
    <div class="rs-page af${overlay ? " af-dimmed" : ""}">
      <aside class="rs-sidebar af-side">
        <div class="af-brand"><span class="af-logo" aria-hidden="true">E</span><span><b>Ezzy Affiliate</b></span></div>
        <nav class="af-nav" aria-label="Main">
          ${each(NAV, (n) => navBtn(n, active, "af-navitem"))}
          <p class="af-navlabel">Account</p>
          ${navBtn({ id: "settings", label: "Settings" }, active, "af-navitem")}
        </nav>
        <div class="af-user">
          <span class="af-avatar" aria-hidden="true">${esc(ME.name.slice(0, 1))}</span>
          <span class="af-user-text"><b>${esc(ME.name)}</b><span>${esc(ME.email)}</span></span>
        </div>
      </aside>
      <div class="af-main">
        <header class="rs-topbar af-top">
          <span class="af-top-brand"><span class="af-logo" aria-hidden="true">E</span><b>Ezzy Affiliate</b></span>
          <span class="rs-pill af-rate">Your rate · ${ME.rate}% of Ezzy's fee after tax</span>
          <button type="button" class="af-icon af-icon-new" data-goto="guide-tour" aria-label="Open the Getting Started guide">${glyph("compass", 17)}</button>
          <button type="button" class="af-icon" aria-label="Switch to dark theme">${glyph("moon", 17)}</button>
          <button type="button" class="af-icon" aria-label="Notifications">${glyph("bell", 17)}</button>
          <button type="button" class="af-gear" aria-label="Settings">${glyph("settings", 18)}</button>
        </header>
        <nav class="rs-tabbar af-tabs" aria-label="Main">${each(NAV, (n) => navBtn(n, active, "af-tab"))}</nav>
        <main class="af-body">
          <div class="af-head"><h1 class="af-title">${esc(title)}</h1>${sub ? `<p class="af-sub">${esc(sub)}</p>` : ""}</div>
          ${body}
        </main>
      </div>
    </div>${overlay}`;

  const kpi = (k, v, d, accent) => `
    <div class="pvc rs-card af-kpi" data-accent="${accent}">
      <p class="af-kpi-k">${esc(k)}</p><p class="af-kpi-v">${esc(v)}</p><p class="af-kpi-d">${esc(d)}</p>
    </div>`;

  /* The one new card on Overview: shown while the affiliate has no code of their own. Gold left
     rule = the sign-in page's accent, so it reads as "the next step", not as a warning. */
  const nudgeCard = () => `
    <div class="pvc rs-card af-nudge" role="region" aria-labelledby="nudge-t">
      <div class="af-nudge-icon">${glyph("link", 18)}</div>
      <div class="af-nudge-text">
        <p class="af-card-title" id="nudge-t">Create your referral code to start earning</p>
        <p class="af-fine">Vendors who sign up with your code are credited to you. It takes a minute, and you can change it later.</p>
      </div>
      <div class="af-code-actions">${button("Create my code", { goto: "guide-first", primary: true })}</div>
    </div>`;

  /* A fresh account: every figure is zero and every list is empty — the dashboard's existing
     empty states, unchanged. */
  const overviewBody = (withNudge) => `
    ${withNudge ? nudgeCard() : ""}
    <div class="af-kpis">
      ${kpi("Available to withdraw", "₱0.00", "Minimum ₱5.00", "payout")}
      ${kpi("Earned · not yet available", "₱0.00", "Nothing waiting", "vendors")}
      ${kpi("Upcoming · estimate", "≈ ₱0.00", "No paid bookings yet", "upcoming")}
      ${kpi("Held", "₱0.00", "Nothing held", "held")}
    </div>
    <div class="af-grid">
      <div class="af-col">
        ${card(`<div class="af-card-head"><p class="af-card-title">Recent commission</p></div>
          <p class="af-fine">No commission yet. Lines appear here when bookings at your vendors complete.</p>`, "rs-card")}
      </div>
      <div class="af-col af-col-side">
        ${card(`<div class="af-card-head"><p class="af-card-title">Your vendors</p></div>
          <p class="af-fine">No vendors yet. Share your code and they appear here when they sign up.</p>`, "rs-card")}
      </div>
    </div>`;

  /* ════════════════════════════════ 3. The guide (vendor's GuideModal, in affiliate tokens) ════════════════════════════════ */

  /* Code rules: the real ones (affiliate_normalise_code + the 4–32 format check), no blocked words
     (plan 1 D4 / discovery P7). TAKEN is invented. */
  const TAKEN = ["NINA2026", "JUAN2026", "PADELPRO", "MARCO"];
  const normalise = (raw) => String(raw).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const check = (raw) => {
    const n = normalise(raw);
    if (!n) return { n, format: null, free: null, msg: "", ok: false };
    const format = n.length >= 4 && n.length <= 32;
    const free = !TAKEN.includes(n);
    let msg = "";
    if (!format) msg = n.length < 4 ? "Use at least 4 letters or numbers." : "Use 32 letters or numbers at most.";
    else if (!free) msg = "Another affiliate already uses this code. Try adding a number or your initials.";
    return { n, format, free, msg, ok: !msg };
  };
  const RULES = [{ key: "format", label: "4 to 32 letters or numbers" }, { key: "free", label: "Not used by another affiliate" }];
  const mark = (v) => (v === null ? "" : v ? "1" : "0");

  /* Tab 1 for an affiliate WITHOUT a code: the form, inline, so the first thing they do is the one
     thing that matters. Same field, checks and copy as Settings → Change your code. */
  const codeFormPanel = (raw) => {
    const c = check(raw);
    return `
      <div class="gd-hero">
        <span class="gd-step">Step 1 · Start here</span>
        <p class="gd-hero-t">Create your referral code</p>
        <p class="gd-hero-d">This is how Ezzy knows a vendor came from you. Vendors type it when they register, or open your link, and every completed booking they take earns you ${ME.rate}% of Ezzy's fee after tax.</p>
      </div>
      <div class="af-codeform" id="gd-codeform">
        <label for="gd-code" class="af-dr-lbl">Your code</label>
        <input id="gd-code" class="rs-input af-codein${c.msg ? " is-invalid" : ""}" value="${esc(raw)}" maxlength="40"
          autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="MARCOREFERS"
          aria-describedby="gd-code-msg gd-code-rules"${c.msg ? ' aria-invalid="true"' : ""}>
        <p class="af-norm" aria-live="polite">Saved as <b data-norm>${esc(c.n || "—")}</b></p>
        <p class="af-codemsg" id="gd-code-msg" role="alert">${esc(c.msg)}</p>
        <ul class="af-rules" id="gd-code-rules">
          ${each(RULES, (r) => `<li data-rule="${r.key}" data-ok="${mark(c[r.key])}">${esc(r.label)}</li>`)}
        </ul>
        <p class="af-fine gd-later">Pick something easy to say and type. After this you can change it once every 30 days, and old codes keep crediting you.</p>
        <div class="af-code-actions">
          <button type="button" class="pvb btn-primary" data-goto="guide-created" data-save${c.ok ? "" : " disabled"}${c.ok ? "" : ' title="Enter a code that passes the checks first"'}>Create my code</button>
        </div>
      </div>`;
  };

  /* Tab 1 once a code exists: the code, its link, the copy buttons — the Settings code card. */
  const codeDonePanel = (code, justMade) => `
    ${justMade ? `<div class="af-saved" role="status">${PV.icon("ok", 16)}<p><b>Your code is ${esc(code)}.</b> You're ready to share it.</p></div>` : ""}
    <div class="gd-item" data-c="blue">
      <div class="gd-ico">${glyph("link", 13)}</div>
      <div class="gd-body">
        <p class="gd-t">Your referral code</p>
        <p class="af-code-v">${esc(code)}</p>
        <p class="af-link">${glyph("link", 13)}<span>${esc(`${VENDOR_ORIGIN}/?ref=${code}`)}</span></p>
        <div class="af-code-actions">
          <button type="button" class="pvb af-copy">${glyph("copy", 14)}<span>Copy code</span></button>
          <button type="button" class="pvb af-copy">${glyph("link", 14)}<span>Copy link</span></button>
        </div>
        <p class="gd-d">Share the link with businesses that would take bookings on Ezzy. You can change the code in Settings, once every 30 days.</p>
      </div>
    </div>`;

  /* The other tabs: documentation, in vendor's item style (icon tile, left rule, title, body,
     optional glossary). Every claim matches the approved dashboard; keep it that way. */
  const ITEMS = [
    { key: "overview", tab: "Overview", c: "blue", g: "overview", t: "Your Overview",
      d: "Your landing page. The four cards show your money by stage, and the balance card shows how close you are to the minimum withdrawal.",
      a: [["Available to withdraw", "Yours to withdraw now."], ["Earned · not yet available", "Completed bookings inside their 7-day wait."],
          ["Upcoming · estimate", "Paid bookings that have not happened yet. Not earned until they complete."], ["Held", "A flagged booking, frozen until Ezzy resolves it."]] },
    { key: "vendors", tab: "Vendors", c: "green", g: "vendors", t: "Vendors you referred",
      d: "Every vendor who signed up with your code: their status, when they signed up and were activated, and what they have earned you. Commission starts with a vendor's first completed booking after Ezzy activates them. Contact details are never shown." },
    { key: "lines", tab: "Commission", c: "amber", g: "lines", t: "Commission lines",
      d: `One line per completed booking at your vendors. Each share is ${ME.rate}% of Ezzy's fee after tax. Filter by booking date or status; the legend explains every status.` },
    { key: "withdraw", tab: "Withdraw", c: "violet", g: "withdraw", t: "Withdrawing",
      d: "When your available balance reaches the minimum, withdraw it all in one request. Ezzy sends it to the payout details on file within 5 business days: Requested, then Processing, then Completed. You can cancel until Ezzy starts processing." },
    { key: "settings", tab: "Settings", c: "slate", g: "settings", t: "Settings",
      d: "Change your referral code (once every 30 days) and see every code you have had. Old codes keep crediting you, and no one else can take them." },
  ];

  const itemPanel = (it) => `
    <div class="gd-item" data-c="${it.c}">
      <div class="gd-ico">${glyph(it.g, 13)}</div>
      <div class="gd-body">
        <p class="gd-t">${esc(it.t)}</p>
        <p class="gd-d">${esc(it.d)}</p>
        ${it.a ? `<ul class="gd-gloss">${each(it.a, ([l, m]) => `<li><span class="gd-chip">${esc(l)}</span>${esc(m)}</li>`)}</ul>` : ""}
      </div>
    </div>`;

  /* The dialog. `state`: "first" (no code), "created" (just made one), "tour" (has a code,
     opened from the compass). `tab` = the tab shown. Tabs switch in place via `mount`. */
  const guide = ({ state, tab = "code", raw = "" }) => {
    const noCode = state === "first";
    const tabs = [{ key: "code", tab: "Your code" }, ...ITEMS];
    const panel = (key) => key === "code"
      ? (noCode ? codeFormPanel(raw) : codeDonePanel("MARCOREFERS", state === "created"))
      : itemPanel(ITEMS.find((i) => i.key === key));
    return `
      <div class="gd-overlay"></div>
      <div class="gd-dialog rs-card" role="dialog" aria-modal="true" aria-labelledby="gd-title">
        <div class="gd-head">
          <div class="gd-brand">
            <div class="gd-badge">${glyph("compass", 16)}</div>
            <div><p class="gd-title" id="gd-title">${noCode ? "Welcome to Ezzy Affiliate" : "Getting Started"}</p>
              <p class="gd-sub">${noCode ? "One step before you start: create your referral code" : "Your quick guide to the Affiliate Portal"}</p></div>
          </div>
          <button type="button" class="gd-close" data-goto="${noCode ? "overview-nocode" : "overview-done"}" aria-label="Close the Getting Started guide">${glyph("x", 14)}</button>
        </div>
        <div class="gd-tabs" role="tablist" aria-label="Guide sections">
          ${each(tabs, (t) => `<button type="button" role="tab" class="gd-tab${t.key === tab ? " is-on" : ""}${t.key === "code" && noCode ? " is-first" : ""}" data-tab="${t.key}" aria-selected="${t.key === tab}">${t.key === "code" && noCode ? '<span class="gd-dot" aria-hidden="true"></span>' : ""}${esc(t.tab)}</button>`)}
        </div>
        ${each(tabs, (t) => `<div class="gd-panel" role="tabpanel" data-panel="${t.key}"${t.key === tab ? "" : " hidden"}>${panel(t.key)}</div>`)}
        <div class="gd-foot">
          ${noCode
            ? `<p class="gd-skip">You can also do this later from the Overview.</p>`
            : `<div class="gd-tip"><div class="gd-tip-ico">${glyph("bulb", 13)}</div><div><p class="gd-tip-t">Tip</p>
                <p class="gd-d">Share your link where business owners already are: a chat with a clinic, gym or studio you know, or your socials. A vendor only counts if they sign up with your code.</p></div></div>`}
        </div>
      </div>`;
  };

  /* Switch tabs in place (vendor's Radix Tabs behaviour): every panel is rendered, only one is
     shown, so the controller's data-goto wiring survives. The live code check runs on the form.
     Listeners stay inside `root`. */
  const mountGuide = (root) => {
    const tabs = root.querySelector(".gd-tabs");
    if (!tabs) return;
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tab]");
      if (!b) return;
      root.querySelectorAll(".gd-tab").forEach((t) => { const on = t === b; t.classList.toggle("is-on", on); t.setAttribute("aria-selected", String(on)); });
      root.querySelectorAll(".gd-panel").forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    });
    const form = root.querySelector("#gd-codeform");
    if (!form) return;
    const input = form.querySelector("#gd-code");
    input.addEventListener("input", () => {
      const c = check(input.value);
      form.querySelector("[data-norm]").textContent = c.n || "—";
      form.querySelector("#gd-code-msg").textContent = c.msg;
      input.classList.toggle("is-invalid", Boolean(c.msg));
      RULES.forEach((r) => { form.querySelector(`[data-rule="${r.key}"]`).dataset.ok = mark(c[r.key]); });
      form.querySelector("[data-save]").disabled = !c.ok;
    });
  };

  const OV_SUB = `Hello, ${ME.name.split(" ")[0]}. Here is what your referrals have earned.`;
  const withGuide = (opts) => () => shell("overview", "Overview", OV_SUB, overviewBody(opts.state === "first"), guide(opts));

  window.PREVIEW_SCREENS = [
    { id: "signin",          label: "1 · Sign in · new “Create an account” link", render: signin },
    { id: "signup",          label: "2 · Sign up · terms not yet agreed",           render: () => signupForm(), mount: mountSignup },
    { id: "signup-agreed",   label: "3 · Sign up · filled in, terms agreed",       render: () => signupForm({ agreed: true }), mount: mountSignup },
    { id: "signup-sent",     label: "4 · Sign up · confirm your email",             render: signupSent },
    { id: "guide-first",     label: "5 · First sign-in · guide opens on “Create your code”", render: withGuide({ state: "first" }), mount: mountGuide },
    { id: "guide-typing",    label: "6 · First sign-in · code typed, checks pass", render: withGuide({ state: "first", raw: "marco-refers" }), mount: mountGuide },
    { id: "guide-taken",     label: "7 · First sign-in · code already taken",      render: withGuide({ state: "first", raw: "marco" }), mount: mountGuide },
    { id: "guide-created",   label: "8 · Code created · copy and share",           render: withGuide({ state: "created" }), mount: mountGuide },
    { id: "guide-tour",      label: "9 · Guide reopened from the compass · Withdraw tab", render: withGuide({ state: "tour", tab: "withdraw" }), mount: mountGuide },
    { id: "overview-nocode", label: "10 · Guide closed without a code · Overview nudge", render: () => shell("overview", "Overview", OV_SUB, overviewBody(true)) },
    { id: "overview-done",   label: "11 · Overview once a code exists (no nudge)",    render: () => shell("overview", "Overview", OV_SUB, overviewBody(false)) },
  ];
})();
