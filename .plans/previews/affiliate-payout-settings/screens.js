/*
 * affiliate-payout-settings — the screens. THIS FILE IS THE WORK; everything else is scaffolding.
 *
 * Proposed for the affiliate app, drawn for approval BEFORE any code (the user, 2026-12-06):
 *   1. Settings regrouped like vendor's Settings overview
 *      (`vendor/components/settings/SettingsPage/SettingsPage.tsx`): titled groups of rows, each row
 *      opening a detail view with "Back to settings".
 *   2. A new "Payout details" view where the affiliate says where they are paid: a bank account or
 *      GCash. Copied from vendor's PayoutDetailsCard (`vendor/components/settings/PayoutDetailsCard/`):
 *      the method radiogroup, the per-method fields, the masked saved view, Change / Remove.
 *   3. Withdraw's "Where you're paid" card points at it instead of "contact Ezzy support".
 *
 * ⚠️ This REVERSES discovery Q17 / Q26 / Q32 (Command staff enter payout details) — see README.
 *
 * Shell: the approved affiliate-dashboard shell (from affiliate-signup-guide), plus the hamburger
 * shipped in plan 3b I9. Fixtures are INVENTED: "Rina Santos", code RINA2026.
 */
"use strict";

(function () {
  const { esc, each, card, button } = window.PV;

  /* lucide-react glyphs. */
  const GLYPH = {
    overview: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    vendors:  '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20"/>',
    lines:    '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    withdraw: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    link:     '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    copy:     '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    share:    '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    card:     '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    bank:     '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    wallet:   '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    pencil:   '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    trash:    '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    back:     '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    down:     '<path d="m6 9 6 6 6-6"/>',
    lock:     '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    info:     '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    tick:     '<path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/>',
    alert:    '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    menu:     '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    compass:  '<path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/>',
    bell:     '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
    moon:     '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  };
  const glyph = (name, size = 15) =>
    `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH[name]}</svg>`;

  /* ── fixtures (invented) ───────────────────────────────────────────────────────────────── */
  const ME = { name: "Rina Santos", email: "rina@example.com", rate: 1, code: "RINA2026" };
  const LINK = "https://vendor.ezzy.ph/?ref=RINA2026";
  const SAVED = {
    gcash: { heading: "GCash", label: "Rina Santos", masked: "•••• ••• 4567" },
    bank:  { heading: "Bank account", label: "BDO Unibank", masked: "••••••••7890" },
  };
  // A slice of vendor's PH_BANKS (vendor/lib/payout/banks.ts), the real list is searched.
  const BANKS = ["BDO Unibank", "Bank of the Philippine Islands (BPI)", "Metrobank", "Land Bank of the Philippines", "Security Bank"];

  /* ── shell (approved design + the I9 hamburger) ────────────────────────────────────────── */
  const NAV = [
    { id: "overview", label: "Overview" },
    { id: "vendors",  label: "Vendors" },
    { id: "lines",    label: "Commission" },
    { id: "withdraw", label: "Withdraw" },
  ];
  const navBtn = (n, active, cls, goto = "") => `
    <button type="button" class="${cls}${n.id === active ? " is-on" : ""}"${n.id === active ? ' aria-current="page"' : ""}${goto ? ` data-goto="${goto}"` : ""}>
      ${glyph(n.id)}<span>${esc(n.label)}</span>
    </button>`;
  const NAV_GOTO = { withdraw: "withdraw-none", settings: "settings" };

  const shell = (active, title, sub, body) => `
    <div class="rs-page af">
      <aside class="rs-sidebar af-side" id="app-sidebar">
        <div class="af-brand"><span class="af-logo" aria-hidden="true">E</span><span><b>Ezzy Affiliate</b></span></div>
        <nav class="af-nav" aria-label="Main">
          ${each(NAV, (n) => navBtn(n, active, "af-navitem", NAV_GOTO[n.id] || ""))}
          <p class="af-navlabel">Account</p>
          ${navBtn({ id: "settings", label: "Settings" }, active, "af-navitem", "settings")}
        </nav>
        <div class="af-user">
          <span class="af-avatar" aria-hidden="true">${esc(ME.name.slice(0, 1))}</span>
          <span class="af-user-text"><b>${esc(ME.name)}</b><span>${esc(ME.email)}</span></span>
        </div>
      </aside>
      <div class="af-main">
        <header class="rs-topbar af-top">
          <button type="button" class="af-menu" aria-label="Hide the menu" aria-expanded="true" aria-controls="app-sidebar">${glyph("menu", 20)}</button>
          <span class="af-top-brand"><span class="af-logo" aria-hidden="true">E</span><b>Ezzy Affiliate</b></span>
          <span class="rs-pill af-rate">Your rate · ${ME.rate}% of Ezzy's fee after tax</span>
          <button type="button" class="af-icon" aria-label="Open the Getting Started guide">${glyph("compass", 17)}</button>
          <button type="button" class="af-icon" aria-label="Switch to dark theme">${glyph("moon", 17)}</button>
          <button type="button" class="af-icon" aria-label="Notifications">${glyph("bell", 17)}</button>
          <button type="button" class="af-gear${active === "settings" ? " is-on" : ""}" aria-label="Settings" data-goto="settings">${glyph("settings", 18)}</button>
        </header>
        <nav class="rs-tabbar af-tabs" aria-label="Main">${each(NAV, (n) => navBtn(n, active, "af-tab", NAV_GOTO[n.id] || ""))}</nav>
        <main class="af-body">
          ${title ? `<div class="af-head"><h1 class="af-title">${esc(title)}</h1>${sub ? `<p class="af-sub">${esc(sub)}</p>` : ""}</div>` : ""}
          ${body}
        </main>
      </div>
    </div>`;

  /* ════════════════════════ 1. Settings overview — vendor's grouped rows ════════════════════════ */

  const row = (icon, title, hint, action, goto, { tone = "" } = {}) => `
    <div class="st-row">${glyph(icon, 20)}
      <div class="st-row-text"><strong>${esc(title)}</strong><p${tone ? ` data-tone="${tone}"` : ""}>${hint}</p></div>
      <button type="button" class="st-action" data-goto="${goto}">${esc(action)}</button>
    </div>`;

  const settingsOverview = (payoutSet) => shell("settings", "Settings", "Manage your referral code and where you're paid.", `
    <div class="st-page">
      <section class="st-group" aria-labelledby="g-ref"><h2 id="g-ref">Referral</h2>
        ${card(row("link", "Referral code", `<b>${ME.code}</b> · you can change it once every 30 days.`, "Manage code", "code"), "rs-card st-card")}
      </section>
      <section class="st-group" aria-labelledby="g-pay"><h2 id="g-pay">Payouts</h2>
        ${card(payoutSet
          ? row("card", "Payout details", `GCash · <b>${SAVED.gcash.masked}</b>`, "Manage details", "payout-saved")
          : row("card", "Payout details", "Not set up. You need this before you can withdraw.", "Add details", "payout-bank", { tone: "todo" }),
        "rs-card st-card")}
      </section>
    </div>`);

  /* ════════════════════════ 2. Referral code detail — today's Settings content, moved ════════════════════════ */

  const backBtn = () => `<button type="button" class="st-action st-back" data-goto="settings">${glyph("back", 16)} Back to settings</button>`;

  const codeDetail = () => shell("settings", "", "", `
    <div class="st-detail st-detail-wide">
      ${backBtn()}
      <h1 class="st-h1" tabindex="-1">Referral code</h1>
      ${card(`
        <p class="af-fine">Your referral code</p>
        <p class="af-hist-code">${ME.code}</p>
        <p class="af-link">${glyph("link", 13)}<span>${esc(LINK)}</span></p>
        <div class="af-code-actions">
          <button type="button" class="pvb">${glyph("copy", 14)} Copy code</button>
          <button type="button" class="pvb">${glyph("copy", 14)} Copy link</button>
          <button type="button" class="pvb">${glyph("share", 14)} Share link</button>
        </div>`, "rs-card")}
      ${card(`
        <p class="af-card-title">Change your code</p>
        <p class="af-fine">Pick something easy to say and type. You can change it once every 30 days.</p>
        <div class="af-codeform"><label class="pd-label" for="cc-new">New code</label>
          <input id="cc-new" class="pd-input af-codein" placeholder="e.g. RINAREFERS"></div>
        <div class="af-code-actions af-actions-top">${button("Save new code", { primary: true, disabled: true })}</div>`, "rs-card")}
      ${card(`
        <p class="af-card-title">Your codes</p>
        <p class="af-fine">Every code you have had still credits you. Nobody else can ever use them.</p>
        <ul class="af-hist"><li><span class="af-hist-code">${ME.code}</span><span class="af-hist-meta">Changed by you · 4 Nov 2026</span><span class="rs-pill af-badge" data-code="current">Current</span></li>
          <li><span class="af-hist-code">RINAS</span><span class="af-hist-meta">Set by Ezzy · 18 Oct 2026</span><span class="rs-pill af-badge" data-code="old">Still credits you</span></li></ul>`, "rs-card")}
    </div>`);

  /* ════════════════════════ 3. Payout details — vendor's PayoutDetailsCard ════════════════════════ */

  const methods = (on) => `
    <div role="radiogroup" aria-label="Payout method" class="pd-methods">
      ${each([["bank", "Bank account", "payout-bank"], ["gcash", "GCash", "payout-gcash"]], ([id, label, goto]) => `
        <label class="pd-method" data-on="${on === id ? 1 : 0}" data-goto="${goto}">
          <input type="radio" name="payout-method"${on === id ? " checked" : ""}><span>${label}</span>
        </label>`)}
    </div>`;

  const input = (id, label, { value = "", placeholder = "", err = "", num = false, type = "text", mode = "" } = {}) => `
    <div>
      <label class="pd-label" for="${id}">${esc(label)}</label>
      <input id="${id}" class="pd-input" type="${type}"${mode ? ` inputmode="${mode}"` : ""} autocomplete="off" value="${esc(value)}"
        placeholder="${esc(placeholder)}"${num ? ' data-num="1"' : ""}${err ? ` aria-invalid="true" aria-describedby="${id}-err"` : ""}>
      ${err ? `<p class="pd-err" id="${id}-err">${esc(err)}</p>` : ""}
    </div>`;

  const bankSelect = ({ value = "", err = "", open = false } = {}) => `
    <div>
      <label class="pd-label" for="pd-bank">Bank</label>
      <button type="button" id="pd-bank" class="pd-input pd-select" aria-haspopup="listbox" aria-expanded="${open}"${err ? ' aria-invalid="true" aria-describedby="pd-bank-err"' : ""}>
        <span${value ? "" : ' data-empty="1"'}>${esc(value || "Select bank")}</span>${glyph("down", 16)}
      </button>
      ${open ? `<ul class="pd-list" role="listbox" aria-label="Banks">${each(BANKS, (b) => `<li role="option"${b === value ? ' data-on="1" aria-selected="true"' : ""}>${esc(b)}</li>`)}</ul>` : ""}
      ${err ? `<p class="pd-err" id="pd-bank-err">${esc(err)}</p>` : ""}
    </div>`;

  const bankFields = (v = {}, e = {}) => `
    <div class="pd-fields">
      ${bankSelect({ value: v.bank, err: e.bank, open: v.open })}
      ${input("pd-name", "Account name", { value: v.name, placeholder: "Name registered to the account", err: e.name })}
      ${input("pd-number", "Account number", { value: v.number, placeholder: "Your account number", err: e.number, num: true, mode: "numeric" })}
    </div>`;

  const gcashFields = (v = {}) => `
    <div class="pd-fields">
      ${input("pd-name", "GCash account name", { value: v.name, placeholder: "Name registered to the wallet" })}
      ${input("pd-mobile", "GCash mobile number", { value: v.mobile, placeholder: "09XXXXXXXXX", num: true, type: "tel", mode: "tel" })}
    </div>`;

  /* The one thing affiliate adds to vendor's card: say who checks it, so a wrong account is caught
     before money moves (Command still reviews every withdrawal, Q21). */
  const reviewNote = () => `
    <p class="pd-note">${glyph("info", 14)}<span>Ezzy checks these details before your first payout, and every withdrawal is reviewed before it is sent.
      The account name should match <b>your</b> name.</span></p>`;

  const payoutCard = (inner) => `
    <div class="pvc rs-card pd-card">
      <p class="pd-head">Payout details</p>
      <div class="pd-body">${inner}</div>
    </div>`;

  const form = (method, { values = {}, errors = {}, changing = false, saveError = "", saving = false } = {}) => payoutCard(`
    <p class="pd-fine">Choose where you'd like to receive your payouts.</p>
    ${methods(method)}
    ${changing ? `<p class="pd-fine">For your security, saved details are never shown again. Please re-enter them in full.</p>` : ""}
    ${method === "bank" ? bankFields(values, errors) : gcashFields(values)}
    ${reviewNote()}
    ${saveError ? `<p class="pd-alert" role="alert">${esc(saveError)}</p>` : ""}
    <div class="pd-buttons">
      ${changing ? `<button type="button" class="pvb pd-cancel" data-goto="payout-saved"${saving ? " disabled" : ""}>Cancel</button>` : ""}
      <button type="button" class="pvb btn-primary" data-goto="payout-saved"${saving ? " disabled" : ""}>${saving ? "Saving…" : "Save payout details"}</button>
    </div>`);

  const payoutPage = (inner, banner = "") => shell("settings", "", "", `
    <div class="st-detail">
      ${backBtn()}
      <h1 class="st-h1" tabindex="-1">Payout details</h1>
      ${banner}
      ${inner}
    </div>`);

  const savedView = (kind = "gcash") => {
    const s = SAVED[kind];
    return payoutCard(`
      <div class="pd-saved">
        <span class="pd-saved-icon">${glyph(kind === "bank" ? "bank" : "wallet", 16)}</span>
        <span class="pd-saved-text"><strong>${esc(s.heading)}</strong>${esc(s.label)}<b>${esc(s.masked)}</b></span>
      </div>
      <p class="pd-fine">The full number is never shown again, here or anywhere in the app. We email you whenever these details change.</p>
      <div class="pd-buttons">
        <button type="button" class="pvb pd-change" data-goto="payout-change">${glyph("pencil", 14)} Change payout details</button>
        <button type="button" class="pvb pd-remove" aria-label="Remove payout details">${glyph("trash", 14)}</button>
      </div>`);
  };

  /* ════════════════════════ 4. Withdraw — the destination card now links here ════════════════════════ */

  const withdrawNone = () => shell("withdraw", "Withdraw", "Move your available commission to your own account.", `
    <div class="af-grid af-grid-top"><div class="af-col">
      ${card(`
        <p class="af-card-title">Where you're paid</p>
        <p class="af-dest"><b>Not set yet</b></p>
        <p class="af-fine">Add a bank account or GCash in Settings. You need it before you can withdraw.</p>
        <div class="af-code-actions af-actions-top">${button("Add payout details", { goto: "payout-bank", primary: true })}</div>`, "rs-card")}
      ${card(`
        <p class="af-card-title">Available to withdraw</p>
        <p class="af-kpi-v">₱12.48</p>
        <div class="af-code-actions af-actions-top">${button("Withdraw", { disabled: true })}<span class="af-reason">Add your payout details first.</span></div>`, "rs-card")}
    </div></div>`);

  window.PREVIEW_SCREENS = [
    { id: "settings",       label: "1 · Settings, grouped like vendor (payout not set up)", render: () => settingsOverview(false) },
    { id: "settings-set",   label: "2 · Settings, payout details on file",                 render: () => settingsOverview(true) },
    { id: "code",           label: "3 · Referral code (today's Settings content, one level down)", render: codeDetail },
    { id: "payout-bank",    label: "4 · Payout details · Bank account (empty)",             render: () => payoutPage(form("bank")) },
    { id: "payout-bank-list", label: "5 · Bank account · choosing the bank",                render: () => payoutPage(form("bank", { values: { bank: "BDO Unibank", open: true } })) },
    { id: "payout-gcash",   label: "6 · Payout details · GCash (filled in)",                render: () => payoutPage(form("gcash", { values: { name: "Rina Santos", mobile: "09171234567" } })) },
    { id: "payout-errors",  label: "7 · Bank account · what's wrong, per field",            render: () => payoutPage(form("bank", {
        values: { name: "R", number: "12-34" },
        errors: { bank: "Choose your bank from the list.", name: "Enter the name registered to the account.", number: "Account numbers are digits only, 10 to 16 of them." },
      })) },
    { id: "payout-saved",   label: "8 · Saved: masked, with Change and Remove",             render: () => payoutPage(savedView("gcash"),
        `<p class="pd-ok" role="status">${glyph("tick", 16)}<span><b>Payout details saved.</b> You can now withdraw.</span></p>`) },
    { id: "payout-change",  label: "9 · Changing: re-enter in full (Cancel keeps the old)", render: () => payoutPage(form("bank", { changing: true })) },
    { id: "withdraw-none",  label: "10 · Withdraw: not set → link to Payout details",        render: withdrawNone },
  ];
})();
