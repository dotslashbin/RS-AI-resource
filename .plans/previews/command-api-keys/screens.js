/*
 * command-api-keys — Command → Settings → "API Keys" tab (plan .plans/2026-12-11-public-api-app.md,
 * proposed B5). Read-only keys for api.ezzy.ph: create, show once, revoke.
 *
 * The shell copies the real Command layout: the sidebar tabs from `command/lib/navigation.ts:10-27`
 * (Settings sits in the sidebar footer), and the Settings tab strip from
 * `command/components/settings/SettingsPage/SettingsPage.tsx:13-28` with a fifth tab added.
 * The modals copy `components/ui/DeleteConfirmModal` and `ModalOverlay`.
 *
 * Fixtures are INVENTED. The key on the "created" screen is made up for the mock, not a real key.
 */
"use strict";

(function () {
  const { esc, each, icon, button } = window.PV;

  const NAV = ["Overview", "Transactions", "Vendors", "Users", "Flags", "Payouts", "Closures", "Affiliates"];
  const TABS = ["Notification Types", "Divisions", "Platform Fee", "Password", "API Keys"];

  const KEYS = [
    { name: "Ezzy website (WordPress)", prefix: "a41f09c2", by: "Ops Admin", at: "Dec 18, 2026", st: "active" },
    { name: "Partner demo — Sample Travel Co.", prefix: "7be03d91", by: "Ops Admin", at: "Dec 20, 2026", st: "active" },
    { name: "Old test key", prefix: "c5d2e870", by: "Ops Admin", at: "Dec 2, 2026", st: "revoked", rev: "Revoked Dec 19, 2026 by Ops Admin" },
  ];

  const NEW_KEY = "9e4c1b7a0f3d58e2c6a19b04d7f2e53a81c06b9d2e7f41a3c5b80d96e1f27a4c";

  const shell = (body) => `
    <div class="rs-page csh">
      <nav class="rs-sidebar csh-nav">
        <p class="csh-brand">Ezzy <span>Command</span></p>
        ${each(NAV, (n) => `<p class="csh-navitem">${esc(n)}</p>`)}
        <p class="csh-navitem is-on csh-foot">Settings</p>
      </nav>
      <div class="csh-main">
        <div class="rs-topbar csh-topbar">
          <span class="csh-title">Settings</span>
          <span class="rs-pill csh-pill">ops@example.com</span>
        </div>
        <div class="csh-body">
          <div class="ak-tabs" role="tablist">
            ${each(TABS, (t) => `<span class="ak-tab${t === "API Keys" ? " is-on" : ""}" role="tab"
              aria-selected="${t === "API Keys"}">${esc(t)}</span>`)}
          </div>
          ${body}
        </div>
      </div>
    </div>`;

  const intro = (withButton) => `
    <div class="ak-intro">
      <div>
        <h2 class="ak-h2">API Keys</h2>
        <p class="ak-text">Keys let another company's server read public data from api.ezzy.ph:
          totals, the vendor list and offerings. Every key is <b>read only</b>. A key works only in
          the environment it was made in.</p>
      </div>
      ${withButton ? `<button type="button" class="pvb btn-primary ak-new" data-goto="create">${icon("plus", 15)}<span>Create key</span></button>` : ""}
    </div>`;

  const row = (k) => `
    <div class="ak-row" data-st="${k.st}">
      <div class="ak-who">
        <p class="ak-name">${esc(k.name)}</p>
        <p class="ak-meta"><code class="ak-prefix">${esc(k.prefix)}…</code>
          <span>Created ${esc(k.at)} by ${esc(k.by)}</span></p>
        ${k.rev ? `<p class="ak-meta">${esc(k.rev)}</p>` : ""}
      </div>
      <span class="ak-scope">Read only</span>
      <span class="ak-badge" data-st="${k.st}">${k.st === "active" ? "Active" : "Revoked"}</span>
      ${k.st === "active"
        ? `<button type="button" class="pvb ak-revoke" data-goto="revoke">Revoke</button>`
        : `<span class="ak-revoke-gap" aria-hidden="true"></span>`}
    </div>`;

  const list = (keys) => `
    <div class="ak-page">
      ${intro(true)}
      <div class="rs-card ak-card">
        ${keys.length
          ? each(keys, row)
          : `<div class="ak-empty">
               <p class="ak-empty-title">No API keys yet</p>
               <p class="ak-text">Nobody can read api.ezzy.ph until you create a key. Make one for each
                 company or site you want to allow, so you can cut one off without affecting the others.</p>
               <button type="button" class="pvb btn-primary ak-new" data-goto="create">${icon("plus", 15)}<span>Create the first key</span></button>
             </div>`}
      </div>
      <p class="ak-foot">Revoked keys stop working within a minute. They stay in this list as a record.</p>
    </div>`;

  const modal = (body) => `<div class="ak-overlay"><div class="rs-card ak-modal" role="dialog" aria-modal="true">${body}</div></div>`;

  window.PREVIEW_SCREENS = [
    {
      id: "list",
      label: "1 · Key list (two active, one revoked)",
      render: () => shell(list(KEYS)),
    },
    {
      id: "empty",
      label: "2 · No keys yet",
      render: () => shell(list([])),
    },
    {
      id: "create",
      label: "3 · Create a key: name it",
      render: () => shell(list(KEYS)) + modal(`
        <p class="ak-m-title">Create an API key</p>
        <p class="ak-text">Name it after who will use it, so you can tell keys apart later.</p>
        <label class="ak-label" for="ak-name">Who is this key for?</label>
        <input id="ak-name" class="rs-input ak-input" value="Partner — Bright Events PH" placeholder="e.g. Ezzy website (WordPress)">
        <p class="ak-scope-note">${icon("ok", 14)}<span>Read only. It can read public totals, vendors and offerings, and can't change anything.</span></p>
        <div class="ak-actions">
          ${button("Cancel", { goto: "list" })}
          <button type="button" class="pvb btn-primary" data-goto="created">Create key</button>
        </div>`),
    },
    {
      id: "created",
      label: "4 · Key shown once",
      render: () => shell(list(KEYS)) + modal(`
        <p class="ak-m-title">Copy this key now</p>
        <p class="ak-warn">${icon("alert", 15)}<span><b>It won't be shown again.</b> Ezzy keeps only a
          fingerprint of it. If it's lost, revoke it and create a new one.</span></p>
        <p class="ak-label">Key for “Partner — Bright Events PH”</p>
        <div class="ak-keybox">
          <code class="ak-key">${esc(NEW_KEY)}</code>
          <button type="button" class="pvb ak-copy" aria-label="Copy key">Copy</button>
        </div>
        <ul class="ak-how">
          <li>Send it through a password manager or a one-time link, not by email or chat.</li>
          <li>They send it from their server in the <code>X-API-Key</code> header, never from a web page or app.</li>
        </ul>
        <div class="ak-actions">
          <button type="button" class="pvb btn-primary" data-goto="list">I've copied it</button>
        </div>`),
    },
    {
      id: "revoke",
      label: "5 · Revoke: confirm",
      render: () => shell(list(KEYS)) + modal(`
        <div class="ak-trash">${icon("trash", 22)}</div>
        <p class="ak-m-title ak-center">Revoke this key?</p>
        <p class="ak-text ak-center">“Partner demo — Sample Travel Co.” will stop working within a minute,
          and their pages that use Ezzy data may go blank. This can't be undone; you'd create a new key instead.</p>
        <div class="ak-actions">
          ${button("Cancel", { goto: "list" })}
          <button type="button" class="pvb ak-danger" data-goto="list">Revoke key</button>
        </div>`),
    },
  ];
})();
