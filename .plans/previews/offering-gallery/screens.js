/*
 * offering-gallery — the screens. THIS FILE IS THE WORK; everything else is scaffolding.
 *
 * One entry per screen: `id` goes in the URL, `label` shows in the picker and the README,
 * `render()` returns an HTML string. Build it from `PV` (generic helpers, base.js) and
 * `PVA` (booker chrome, chrome.js).
 *
 * Fixtures are INVENTED — never real vendor or customer rows. The photos are PLACEHOLDER
 * SVGs in ./photos/, each labelled with its number and its shape, so a reviewer can see
 * how each shape is framed. Nothing here is a real offering.
 */
"use strict";

const OFFERING = "Court B — Hourly";
const VENDOR = "Sample Studio · Makati City";

const PHOTOS = [
  { src: "./photos/p1.svg", alt: "Placeholder 1 of 5, landscape" },
  { src: "./photos/p2.svg", alt: "Placeholder 2 of 5, portrait" },
  { src: "./photos/p3.svg", alt: "Placeholder 3 of 5, square" },
  { src: "./photos/p4.svg", alt: "Placeholder 4 of 5, wide" },
  { src: "./photos/p5.svg", alt: "Placeholder 5 of 5, portrait" },
];

/* ── The offering page's photo row (the part that changes) ───────────────────────── */

function tile(photo, index) {
  return `<button type="button" class="og-tile" data-index="${index}"
      aria-label="Open photo ${index + 1} of ${PHOTOS.length}"><img src="${photo.src}" alt=""></button>`;
}

function gallery(photos) {
  if (photos.length === 0) {
    return `<div class="og-placeholder">No photos yet</div>`;
  }
  if (photos.length === 1) {
    // Same banner as today: the photo whole, over a blurred copy of itself. Now a button.
    return `<div class="og-gallery">
      <button type="button" class="og-tile og-banner" data-index="0" aria-label="Open photo 1 of 1">
        <img class="og-backdrop" src="${photos[0].src}" alt="">
        <img src="${photos[0].src}" alt="">
      </button></div>`;
  }
  // Three tiles on the page, as today. The rest sit behind "View all", not behind an overlay
  // on the third tile, so no photo is ever hidden by a control on top of it.
  return `<div class="og-gallery">${photos.slice(0, 3).map(tile).join("")}</div>
    <button type="button" class="og-viewall">View all ${photos.length} photos</button>`;
}

function page(photos) {
  return `<main class="og-page">
    <button type="button" class="og-back">← Back to results</button>
    ${gallery(photos)}
    <div class="og-body">
      <div class="og-chips"><span class="og-chip">Court</span><span class="og-chip">Hourly</span></div>
      <h1 class="og-title">${OFFERING}</h1>
      <p class="og-meta">${VENDOR}</p>
      <p class="og-lede">Invented copy, for layout only.</p>
    </div>
  </main>`;
}

/* ── The viewer: opened from a tile or "View all" ────────────────────────────────── */

function viewer(photos, index) {
  const many = photos.length > 1;
  const p = photos[index];
  return `<div class="og-viewer" role="dialog" aria-modal="true" aria-label="Photos of ${OFFERING}"
      tabindex="-1" data-index="${index}">
    <button type="button" class="og-close" data-close aria-label="Close photos">×</button>
    <figure class="og-stage"><img class="og-photo" src="${p.src}" alt="${p.alt}"></figure>
    ${many ? `
      <button type="button" class="og-nav og-prev" data-step="-1" aria-label="Previous photo"
        ${index === 0 ? "disabled" : ""}>‹</button>
      <button type="button" class="og-nav og-next" data-step="1" aria-label="Next photo"
        ${index === photos.length - 1 ? "disabled" : ""}>›</button>
      <p class="og-count" aria-live="polite">${index + 1} of ${photos.length}</p>` : ""}
  </div>`;
}

/* Wiring. Listeners live on the tiles and on the viewer element itself, so they are dropped
   with the markup when the next screen replaces #root.innerHTML. Nothing is left on #root. */
function wire(root, photos) {
  root.querySelectorAll(".og-tile").forEach(t =>
    t.addEventListener("click", () => openViewer(root, photos, Number(t.dataset.index), t)));
  root.querySelector(".og-viewall")?.addEventListener("click", e =>
    openViewer(root, photos, 0, e.currentTarget));

  const v = root.querySelector(".og-viewer");
  if (v) bindViewer(root, v, photos, null);
}

function openViewer(root, photos, index, opener) {
  root.querySelector(".og-viewer")?.remove();
  root.insertAdjacentHTML("beforeend", viewer(photos, index));
  bindViewer(root, root.querySelector(".og-viewer"), photos, opener);
}

function bindViewer(root, v, photos, opener) {
  let i = Number(v.dataset.index);
  const img = v.querySelector(".og-photo");
  const count = v.querySelector(".og-count");
  const prev = v.querySelector(".og-prev");
  const next = v.querySelector(".og-next");

  function show(n) {
    i = Math.max(0, Math.min(photos.length - 1, n));   // clamp: no wrap-around
    img.src = photos[i].src;
    img.alt = photos[i].alt;
    if (count) count.textContent = `${i + 1} of ${photos.length}`;
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === photos.length - 1;
  }

  /* Keys are read from the DOCUMENT, not the viewer. Focus sits on a button, and at the ends
     that button becomes disabled, which drops focus to <body>; a listener on the viewer would
     then miss Escape and the viewer would stay open. The listener removes itself once the
     viewer is gone, so a screen change cannot leave it behind. */
  function onKey(e) {
    if (!v.isConnected) { document.removeEventListener("keydown", onKey); return; }
    if (e.key === "ArrowLeft") { e.preventDefault(); show(i - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(i + 1); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  }

  function close() {
    document.removeEventListener("keydown", onKey);
    v.remove();
    opener?.focus();                                     // return focus to what opened it
  }

  v.addEventListener("click", e => {
    const step = e.target.closest("[data-step]");
    if (step) { if (!step.disabled) show(i + Number(step.dataset.step)); return; }
    if (e.target.closest("[data-close]") || e.target === v || e.target.classList.contains("og-stage")) close();
  });
  document.addEventListener("keydown", onKey);

  v.focus();   // arrow keys and Escape work at once, without a Tab
}

const shell = (html) => PVA.topbar() + html;

window.PREVIEW_SCREENS = [
  {
    id: "five",
    label: "Five photos · the page (default)",
    render: () => shell(page(PHOTOS)),
    mount: (root) => wire(root, PHOTOS),
  },
  {
    id: "open-first",
    label: "Viewer · photo 1 of 5 (previous disabled)",
    render: () => shell(page(PHOTOS) + viewer(PHOTOS, 0)),
    mount: (root) => wire(root, PHOTOS),
  },
  {
    id: "open-portrait",
    label: "Viewer · photo 2 of 5 (portrait, shown whole)",
    render: () => shell(page(PHOTOS) + viewer(PHOTOS, 1)),
    mount: (root) => wire(root, PHOTOS),
  },
  {
    id: "open-last",
    label: "Viewer · photo 5 of 5 (next disabled)",
    render: () => shell(page(PHOTOS) + viewer(PHOTOS, 4)),
    mount: (root) => wire(root, PHOTOS),
  },
  {
    id: "one",
    label: "One photo · the page (tap opens the viewer)",
    render: () => shell(page([PHOTOS[0]])),
    mount: (root) => wire(root, [PHOTOS[0]]),
  },
  {
    id: "open-one",
    label: "Viewer · one photo (no arrows, no counter)",
    render: () => shell(page([PHOTOS[0]]) + viewer([PHOTOS[0]], 0)),
    mount: (root) => wire(root, [PHOTOS[0]]),
  },
  {
    id: "zero",
    label: "No photos · the page (no gallery control)",
    render: () => shell(page([])),
    mount: (root) => wire(root, []),
  },
];
