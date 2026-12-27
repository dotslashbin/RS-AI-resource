/*
 * vendor-branding-settings — Settings → Branding: upload, crop, preview, save, remove.
 *
 * WORKING here: choosing a file, checking it, drag / pinch / zoom / arrow-key cropping, the
 * live page preview, remove, cancel. SIMULATED: the upload and the save (a timer).
 * A chosen file is read in the browser only and never leaves it. Fixtures are INVENTED.
 *
 * Crop position is set through `element.style.setProperty`, which the CSP allows; there is no
 * inline `style=""` attribute anywhere.
 */
"use strict";

const SPEC = {
  logo:   { label: "Logo", ratio: 1, shape: "Square (1:1)", best: "512 × 512 px or larger", min: [256, 256], sample: { src: "./sample-logo.svg", w: 1200, h: 900 } },
  banner: { label: "Banner", ratio: 3, shape: "Wide (3:1)", best: "1800 × 600 px or larger", min: [1200, 400], sample: { src: "./sample-banner.svg", w: 2400, h: 1350 } },
};
const MAX_MB = 10;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const sample = (kind, crop = {}) => ({ ...SPEC[kind].sample, z: 1, cx: .5, cy: .5, ...crop });
const SAVED = () => ({ logo: sample("logo", { z: 1.15 }), banner: sample("banner", { cy: .62 }) });

/* ── Crop geometry: percentages of the frame, so one crop draws identically at any size ── */
function box(img, ratio) {
  const r = img.w / img.h;
  const w = (r > ratio ? r / ratio : 1) * 100 * img.z, h = (r > ratio ? 1 : ratio / r) * 100 * img.z;
  const keep = (c, size) => Math.min(1 - 50 / size, Math.max(50 / size, c));
  img.cx = keep(img.cx, w); img.cy = keep(img.cy, h);
  return { w, h, left: 50 - img.cx * w, top: 50 - img.cy * h };
}
function place(root, pics) {
  root.querySelectorAll("img[data-crop]").forEach((el) => {
    const img = pics[el.dataset.crop]; if (!img) return;
    const b = box(img, SPEC[el.dataset.crop].ratio);
    [["width", b.w], ["height", b.h], ["left", b.left], ["top", b.top]].forEach(([k, v]) => el.style.setProperty(k, `${v}%`));
  });
}
const pic = (kind, img) => `<img data-crop="${kind}" src="${PV.esc(img.src)}" alt="" draggable="false">`;

/* ── Pieces ── */
const mini = (device, d) => `
  <figure class="br-mini" data-device="${device}">
    <div class="br-mini-screen" aria-label="${device} preview of your public page" role="img">
      <div class="br-mini-bar"><i></i><b>Log in</b></div>
      <div class="br-mini-page">
        ${d.banner ? `<div class="br-mini-banner">${pic("banner", d.banner)}</div>` : ""}
        <div class="br-mini-head"><span class="br-mini-logo">${d.logo ? pic("logo", d.logo) : "SS"}</span><span><b>Sample Studio</b><small>Court · Makati City</small></span></div>
        <div class="br-mini-grid">${PV.each(device === "Desktop" ? [1, 2, 3] : [1], () => "<i><em></em></i>")}</div>
      </div>
    </div>
    <figcaption>${device}</figcaption>
  </figure>`;

const imageCard = (kind, s) => {
  const spec = SPEC[kind], img = s.draft[kind], changed = s.draft[kind] !== s.saved[kind];
  const err = s.error[kind];
  return `
  <section class="sp-card br-card" aria-labelledby="br-${kind}">
    <div class="br-frame" data-kind="${kind}">${img ? pic(kind, img) : `<span>${PV.icon("image", 26)}<small>No ${kind} yet</small></span>`}</div>
    <div class="br-copy">
      <h2 id="br-${kind}">${spec.label}${changed ? ' <span class="br-tag">Not saved yet</span>' : ""}</h2>
      <dl><dt>Shape</dt><dd>${spec.shape}</dd><dt>Best size</dt><dd>${spec.best}</dd><dt>File</dt><dd>JPG, PNG or WebP, up to ${MAX_MB} MB</dd></dl>
      ${err ? `<p class="br-error" role="alert">${PV.icon("alert", 15)}<span>${PV.esc(err)}</span></p>` : ""}
      <div class="br-actions">
        <button type="button" class="pvb" data-do="pick" data-kind="${kind}">${img ? "Replace" : `Upload ${kind}`}</button>
        ${img && changed ? `<button type="button" class="pvb" data-do="adjust" data-kind="${kind}">Adjust</button>` : ""}
        ${img ? `<button type="button" class="pvb" data-do="remove" data-kind="${kind}">Remove</button>` : ""}
        <button type="button" class="br-link" data-do="sample" data-kind="${kind}">Use a sample (preview only)</button>
      </div>
      <input type="file" hidden accept="${TYPES.join(",")}" data-file="${kind}">
    </div>
  </section>`;
};

const cropDialog = (s) => {
  const { kind, img } = s.crop, spec = SPEC[kind];
  return PVA.modal(`
    <div class="br-crop">
      <h2>Position your ${kind}</h2>
      <p>Drag to move it. Pinch or use the slider to zoom. Only the bright area is saved.</p>
      <div class="br-stage" data-kind="${kind}" tabindex="0" role="application" aria-label="Move the ${kind} with the arrow keys">
        <div class="br-window">${pic(kind, img)}<span class="br-mask"></span></div>
      </div>
      <div class="br-zoom"><button type="button" class="pvb" data-do="out" aria-label="Zoom out">−</button>
        <input type="range" min="1" max="4" step="0.01" value="${img.z}" aria-label="Zoom">
        <button type="button" class="pvb" data-do="in" aria-label="Zoom in">+</button></div>
      <p class="br-note">${kind === "banner" ? "Phones and computers show this same crop. Nothing more is cut off." : "The corners are rounded a little on your page. Clear areas become white."}</p>
      <div class="br-actions br-end"><button type="button" class="pvb" data-do="crop-cancel">Cancel</button>
        <button type="button" class="pvb btn-primary" data-do="crop-use">Use this ${kind}</button></div>
    </div>`);
};

const dirty = (s) => s.draft.logo !== s.saved.logo || s.draft.banner !== s.saved.banner;
const body = (s) => `
  ${imageCard("logo", s)}${imageCard("banner", s)}
  <section class="br-previews" aria-labelledby="br-prev"><h2 id="br-prev">How customers will see it</h2>
    <p>${dirty(s) ? "Includes changes you have not saved." : "This is what your public page shows now."}</p>
    <div class="br-minis">${mini("Desktop", s.draft)}${mini("Mobile", s.draft)}</div></section>
  ${s.progress != null ? `<div class="sp-card br-save" role="status"><span>Uploading… ${s.progress}%</span><progress max="100" value="${s.progress}"></progress></div>`
    : dirty(s) ? `<div class="sp-card br-save">${s.saveError ? `<p class="br-error" role="alert">${PV.icon("alert", 15)}<span>${s.saveError}</span></p>` : "<span>You have unsaved changes</span>"}<div class="br-actions"><button type="button" class="pvb" data-do="cancel">Cancel</button><button type="button" class="pvb btn-primary" data-do="save">${s.saveError ? "Try again" : "Save changes"}</button></div></div>`
    : s.message ? `<div class="sp-card br-save"><p class="br-ok" role="status">${PV.icon("ok", 16)} ${s.message}</p></div>` : ""}
  ${s.crop ? cropDialog(s) : ""}`;

const shell = () => PVA.shell(`<div class="br-page">
  <button type="button" class="pvb br-back" data-goto="overview">← Back to settings</button>
  <header><h1>Branding</h1><p>Your logo and banner appear on your public page. Anyone with your link can see them, without logging in.</p></header>
  <div id="br-body"></div></div>`, { active: "Settings" });

/* ── Behaviour ── */
function start(initial) {
  return (root) => {
    const el = root.querySelector("#br-body");
    const s = { saved: { logo: null, banner: null }, error: {}, crop: null, progress: null, message: "", saveError: "", ...initial() };
    s.draft = { ...s.saved, ...(s.draft || {}) };
    const pics = () => (s.crop ? { ...s.draft, [s.crop.kind]: s.crop.img } : s.draft);
    const draw = () => {
      el.innerHTML = body(s);
      place(el, s.draft);
      if (s.crop) { wireCrop(); place(el.querySelector(".br-crop"), pics()); }
    };
    const openCrop = (kind, img) => { s.error[kind] = ""; s.message = ""; s.crop = { kind, img: { ...img } }; draw(); };

    function read(kind, file) {
      const fail = (m) => { s.error[kind] = m; draw(); };
      if (!TYPES.includes(file.type)) return fail("That file type isn't supported. Choose a JPG, PNG or WebP image.");
      if (file.size > MAX_MB * 1048576) return fail(`That file is ${(file.size / 1048576).toFixed(1)} MB. Choose one under ${MAX_MB} MB.`);
      const reader = new FileReader();
      reader.onload = () => {
        const probe = new Image();
        probe.onerror = () => fail("We couldn't open that image. It may be damaged. Try another file.");
        probe.onload = () => {
          const [mw, mh] = SPEC[kind].min;
          if (probe.naturalWidth < mw || probe.naturalHeight < mh)
            return fail(`That image is ${probe.naturalWidth} × ${probe.naturalHeight} px, so it would look blurry. Choose one at least ${mw} × ${mh} px.`);
          openCrop(kind, { src: reader.result, w: probe.naturalWidth, h: probe.naturalHeight, z: 1, cx: .5, cy: .5 });
        };
        probe.src = reader.result;
      };
      reader.readAsDataURL(file);
    }

    function wireCrop() {
      const stage = el.querySelector(".br-stage"), win = stage.querySelector(".br-window"), range = el.querySelector(".br-zoom input");
      const img = s.crop.img, ratio = SPEC[s.crop.kind].ratio, held = new Map();
      const paint = () => { place(stage, { [s.crop.kind]: img }); range.value = img.z; };
      const zoom = (z) => { img.z = Math.min(4, Math.max(1, z)); paint(); };
      const move = (dx, dy) => { const b = box(img, ratio), r = win.getBoundingClientRect(); img.cx -= dx / r.width * 100 / b.w; img.cy -= dy / r.height * 100 / b.h; paint(); };
      const spread = () => { const [a, b] = [...held.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      stage.addEventListener("pointerdown", (e) => { stage.setPointerCapture(e.pointerId); held.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
      stage.addEventListener("pointermove", (e) => {
        const was = held.get(e.pointerId); if (!was) return;
        const before = held.size === 2 ? spread() : 0;
        held.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (before) zoom(img.z * spread() / before); else if (held.size === 1) move(e.clientX - was.x, e.clientY - was.y);
      });
      ["pointerup", "pointercancel"].forEach((t) => stage.addEventListener(t, (e) => held.delete(e.pointerId)));
      stage.addEventListener("wheel", (e) => { e.preventDefault(); zoom(img.z * (e.deltaY < 0 ? 1.06 : .94)); }, { passive: false });
      stage.addEventListener("keydown", (e) => {
        const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
        if (d) { e.preventDefault(); move(...d); }
      });
      range.addEventListener("input", () => zoom(Number(range.value)));
      s.zoomBy = (n) => zoom(img.z + n);
    }

    function save() {
      s.message = ""; s.saveError = ""; s.progress = 0; draw();
      const timer = setInterval(() => {
        if (!el.isConnected) return clearInterval(timer);
        s.progress += 20;
        if (s.progress > 100) { clearInterval(timer); s.progress = null; s.saved = { ...s.draft }; s.message = "Saved. Your public page is up to date. (Simulated)"; }
        draw();
      }, 250);
    }

    const act = {
      pick: (k) => el.querySelector(`[data-file="${k}"]`).click(),
      sample: (k) => openCrop(k, sample(k)),
      adjust: (k) => openCrop(k, s.draft[k]),
      remove: (k) => { s.draft[k] = null; s.error[k] = ""; s.message = ""; draw(); },
      "crop-cancel": () => { s.crop = null; draw(); },
      "crop-use": () => { s.draft[s.crop.kind] = s.crop.img; s.crop = null; draw(); },
      in: () => s.zoomBy(.2), out: () => s.zoomBy(-.2),
      cancel: () => { s.draft = { ...s.saved }; s.error = {}; s.saveError = ""; draw(); },
      save,
    };
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) act[b.dataset.do](b.dataset.kind); });
    el.addEventListener("change", (e) => { const k = e.target.dataset.file; if (k && e.target.files[0]) read(k, e.target.files[0]); });
    draw();
  };
}

const row = (icon, title, text, action, goto) => `<div class="br-row">${PV.icon(icon, 20)}<div><strong>${title}</strong><p>${text}</p></div><button type="button" class="pvb"${goto ? ` data-goto="${goto}"` : ""}>${action}</button></div>`;
const overview = () => PVA.shell(`<div class="br-page"><header><h1>Settings</h1><p>Manage your payouts, preferences and account.</p></header>
  <section><h2>Business &amp; payouts</h2><div class="sp-card">
    ${row("check", "Payout details", "Where your business gets paid.", "Manage details")}
    ${row("home", "Business profile", "Your public business information.", "Open")}
    ${row("image", "Branding", "The logo and banner on your public page.", "Open", "empty")}</div></section>
  <section><h2>Preferences</h2><div class="sp-card">${row("ok", "Appearance", "Dark mode", "Off")}</div></section>
  <section><h2>Security</h2><div class="sp-card">${row("user", "Password", "Manage your sign-in password.", "Change password")}</div></section></div>`, { active: "Settings" });

const screen = (id, label, initial) => ({ id, label, render: shell, mount: start(initial) });
window.PREVIEW_SCREENS = [
  { id: "overview", label: "Settings, with the new Branding row", render: overview },
  screen("empty", "Branding: nothing uploaded (try it here)", () => ({})),
  screen("saved", "Branding: logo and banner saved", () => ({ saved: SAVED() })),
  screen("crop-banner", "Crop a banner", () => ({ crop: { kind: "banner", img: sample("banner", { z: 1.2 }) } })),
  screen("crop-logo", "Crop a logo", () => ({ crop: { kind: "logo", img: sample("logo") } })),
  screen("unsaved", "New banner, not saved yet", () => { const saved = { ...SAVED(), banner: null }; return { saved, draft: { banner: sample("banner", { cy: .62 }) } }; }),
  screen("uploading", "Uploading (frozen)", () => ({ draft: SAVED(), progress: 60 })),
  screen("errors", "Error messages", () => ({ saved: { logo: null, banner: null }, draft: { banner: sample("banner") },
    error: { logo: "That image is 120 × 90 px, so it would look blurry. Choose one at least 256 × 256 px." },
    saveError: "Your banner wasn't saved. Check your connection and try again. Your crop is still here." })),
];
