/*
 * vendor-settings-grouped — the screens. THIS FILE IS THE WORK; everything else is scaffolding.
 *
 * One entry per screen: `id` goes in the URL, `label` shows in the picker and the README,
 * `render()` returns an HTML string. Build it from `PV` (generic helpers, base.js) and
 * `PVA` (vendor chrome, chrome.js).
 *
 * Fixtures are INVENTED — never real vendor or customer rows. Keep them internally
 * consistent: two halves of one fixture disagreeing reads as a design error, not a preview bug.
 */
"use strict";

const iconTile = (kind, label) => `<span class="set-icon" data-kind="${kind}" aria-hidden="true">${label}</span>`;
const settingRow = ({ kind, icon, title, description, status, action, goto, quiet = false }) => `
  <div class="set-row${quiet ? " is-quiet" : ""}">${iconTile(kind, icon)}<div class="set-row-copy"><p class="set-row-title">${title}</p><p class="set-row-description">${description}</p>${status ? `<span class="set-status" data-status="${status.kind}">${status.label}</span>` : ""}</div><button type="button" class="set-row-action${quiet ? " is-quiet" : ""}"${goto ? ` data-goto="${goto}"` : ""}>${action}</button></div>`;

const settingsOverview = () => PVA.shell(`
  <main class="set-page" aria-labelledby="settings-title"><div class="set-header"><div><p class="set-eyebrow">Account</p><h1 id="settings-title" class="set-title">Settings</h1><p class="set-subtitle">Manage how your studio gets paid and how your account works.</p></div><span class="set-complete"><span aria-hidden="true">✓</span> 1 item needs attention</span></div>
  <section class="set-group set-group-primary" aria-labelledby="business-heading"><div class="set-group-heading"><div><h2 id="business-heading">Business &amp; payouts</h2><p>Keep your business information and payout destination up to date.</p></div><span class="set-group-count">1 action</span></div><div class="set-list">${settingRow({ kind: "wallet", icon: "₱", title: "Payout details", description: "Choose where your completed bookings are paid.", status: { kind: "attention", label: "Not set up" }, action: "Add details", goto: "payout" })}${settingRow({ kind: "profile", icon: "⌂", title: "Business profile", description: "Update your studio name, contact details, and public information.", action: "Open", quiet: true })}</div></section>
  <section class="set-group" aria-labelledby="preferences-heading"><div class="set-group-heading"><div><h2 id="preferences-heading">Preferences</h2><p>Adjust the way the vendor dashboard looks to you.</p></div></div><div class="set-list">${settingRow({ kind: "sun", icon: "☼", title: "Appearance", description: "Use the light or dark theme.", action: 'Dark mode <span class="set-switch" aria-label="Off"><i></i></span>' })}</div></section>
  <section class="set-group" aria-labelledby="security-heading"><div class="set-group-heading"><div><h2 id="security-heading">Security</h2><p>Protect access to your vendor account.</p></div></div><div class="set-list">${settingRow({ kind: "lock", icon: "•", title: "Password", description: "Change the password you use to sign in.", action: "Change" })}</div></section>
  <section class="set-danger" aria-labelledby="danger-heading"><div><h2 id="danger-heading">Close account</h2><p>Permanent action. Your account and studio data may no longer be available.</p></div><button type="button" class="set-danger-action">Close account</button></section></main>`, { active: "Settings" });

const payoutDetails = () => PVA.shell(`
  <main class="set-page set-payout-page" aria-labelledby="payout-title"><button type="button" class="set-back" data-goto="settings">← <span>Back to settings</span></button><div class="set-header set-payout-header"><div><p class="set-eyebrow">Business &amp; payouts</p><h1 id="payout-title" class="set-title">Payout details</h1><p class="set-subtitle">Tell us where to send your completed booking payouts.</p></div><span class="set-safe"><span aria-hidden="true">▣</span> Encrypted and private</span></div>
  <section class="set-form-card" aria-labelledby="method-heading"><div class="set-card-heading"><h2 id="method-heading">Choose a payout method</h2><p>You can update this anytime. It will only be used for vendor payouts.</p></div><div class="set-methods" role="group" aria-label="Payout method"><button type="button" class="set-method is-selected"><span class="set-method-mark">₱</span><span><b>Bank account</b><small>Direct deposit to your bank</small></span><span class="set-radio" aria-hidden="true"></span></button><button type="button" class="set-method"><span class="set-method-mark">G</span><span><b>GCash</b><small>Receive payouts in GCash</small></span><span class="set-radio" aria-hidden="true"></span></button><button type="button" class="set-method"><span class="set-method-mark">M</span><span><b>Maya</b><small>Receive payouts in Maya</small></span><span class="set-radio" aria-hidden="true"></span></button></div><div class="set-form-fields"><label><span>Account holder name</span><input class="sp-input" value="Jamie Santos" aria-label="Account holder name"></label><label><span>Bank name</span><input class="sp-input" value="BDO Unibank" aria-label="Bank name"></label><label class="set-field-wide"><span>Account number</span><input class="sp-input" value="•••• •••• 4821" aria-label="Account number"></label></div><div class="set-form-note"><span aria-hidden="true">i</span><p>Use an account that belongs to your registered business or account holder.</p></div><div class="set-form-actions"><button type="button" class="set-secondary" data-goto="settings">Cancel</button><button type="button" class="set-primary">Save payout details</button></div></section></main>`, { active: "Settings" });

window.PREVIEW_SCREENS = [
  { id: "settings", label: "Grouped settings overview", render: settingsOverview },
  { id: "payout", label: "Payout details focus", render: payoutDetails },
];
