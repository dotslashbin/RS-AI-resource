/*
 * schedule-blocking-booker — the screens. THIS FILE IS THE WORK; everything else is scaffolding.
 *
 * Prototype of the booker side of schedule blocking: the same block the vendor sets in
 * schedule-blocking-vendor, seen from the date step of the booking wizard (Step 3 of 6,
 * booker/components/booking/steps/Step3Schedule/). Decisions implemented are listed in
 * README.md → "Decisions this prototype implements".
 *
 * ⚠️ FIXTURES ARE INVENTED. "Loop Mobility Rentals" and "Scooter Day Rental" are the seeded
 * rental vendor and offering (backbone/supabase/seed.sql), but the schedule, the block and its
 * comment are made up for this prototype. The seed has no car rental vendor and no schedule
 * for Loop Mobility. The FIXTURE below must match schedule-blocking-vendor/screens.js exactly.
 *
 * ⚠️ SIMULATED: nothing is read from or written to the database. Dates are a fixed December 2026
 * calendar with 4 December as "today" (the date this prototype was written).
 *
 * ⚠️ No inline `style=""` anywhere: the CSP blocks it.
 */
"use strict";

/* ── Fixtures (keep identical to schedule-blocking-vendor/screens.js) ─────────────────────── */
const FIXTURE = {
  vendor: "Loop Mobility Rentals",
  offering: "Scooter Day Rental",
  price: "₱900",
  unit: "day",
  block: {
    title: "Fleet servicing week",
    from: "14 Dec",
    to: "20 Dec",
    reopens: "Monday 21 December",
    comment:
      "Fleet servicing and safety inspections. We are closed 14–20 December and reopen Monday 21 December. Please book from 21 December.",
  },
};

/* ── Helpers (markup only) ─────────────────────────────────────────────────────────────────── */
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const BLOCKED = [14, 15, 16, 17, 18, 19, 20];
const TODAY = 4;

function monthCells() {
  const cells = [null, null, ...Array.from({ length: 31 }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return cells;
}

/* One date cell. Unavailable days carry the word, not only the stripe (ux-design §5). */
function dateCell(d, { selected = false, state = "available" } = {}) {
  const past = d < TODAY;
  const unavailable = state === "unavailable" || BLOCKED.includes(d);
  const cls = ["bd-cell"];
  if (past) cls.push("is-past");
  if (unavailable && !past) cls.push("is-unavailable");
  if (selected) cls.push("is-selected");
  const label = past
    ? `${d} December — past`
    : unavailable
      ? `${d} December — Unavailable: ${FIXTURE.block.title}`
      : `${d} December — Available`;
  return `<button type="button" class="${cls.join(" ")}" aria-label="${PV.esc(label)}"${
    unavailable || past ? ' aria-disabled="true"' : ""
  }${selected ? ' aria-pressed="true"' : ' aria-pressed="false"'}>
      <span class="bd-num">${d}</span>
      ${unavailable && !past ? '<span class="bd-tag" aria-hidden="true">×</span>' : ""}
      ${!unavailable && !past ? '<span class="bd-dot" aria-hidden="true"></span>' : ""}
    </button>`;
}

function dateGrid({ selected = null } = {}) {
  return `<div class="bd-grid" role="group" aria-label="Dates in December 2026">
    ${DOW.map((d) => `<p class="bd-dow">${d}</p>`).join("")}
    ${monthCells()
      .map((d) => (d === null ? '<div class="bd-cell is-pad" aria-hidden="true"></div>' : dateCell(d, { selected: d === selected })))
      .join("")}
  </div>`;
}

const dateLegend = () => `
  <div class="bd-legend">
    <span class="bd-key"><span class="bd-dot" aria-hidden="true"></span>Available</span>
    <span class="bd-key"><span class="bd-swatch" aria-hidden="true"></span>Unavailable (×)</span>
    <span class="bd-key bd-muted">Past</span>
  </div>`;

const wizardHeader = (step = 3) => `
  <header class="bd-steps">
    <p class="bd-step-count">Step ${step} of 6</p>
    <p class="bd-h2">Pick a date</p>
  </header>`;

const offeringBanner = () => `
  <section class="bd-notice" role="note" aria-labelledby="bd-notice-title">
    <p class="bd-notice-title" id="bd-notice-title">Closed 14–20 December</p>
    <p class="bd-notice-body">“${PV.esc(FIXTURE.block.comment)}”</p>
    <p class="bd-notice-meta">From ${PV.esc(FIXTURE.vendor)} · ${PV.esc(FIXTURE.block.title)}</p>
  </section>`;

const unavailableNote = (day) => `
  <section class="bd-note" role="status" aria-live="polite">
    <p class="bd-note-title">${day} December is unavailable</p>
    <p class="bd-note-body">“${PV.esc(FIXTURE.block.comment)}”</p>
    <p class="bd-note-meta">${PV.esc(FIXTURE.vendor)} · ${PV.esc(FIXTURE.block.title)}</p>
  </section>`;

const footerRow = ({ nextDisabled = false, reason = "", back = "offering" } = {}) => `
  <footer class="bd-footer">
    ${reason ? `<p class="bd-footer-reason">${PV.esc(reason)}</p>` : ""}
    <div class="bd-footer-actions">
      ${PV.button("Back", { goto: back })}
      ${PV.button("Next", { goto: "date-selected", primary: true, disabled: nextDisabled, reason })}
    </div>
  </footer>`;

const page = (inner) => `
  <div class="bd-page">
    ${PVA.topbar({ search: false })}
    ${inner}
  </div>`;

/* ── Screens ───────────────────────────────────────────────────────────────────────────────── */
window.PREVIEW_SCREENS = [
  {
    id: "offering",
    label: "1 · Offering page with the current block shown at the top (populated)",
    render: () => page(`
      <main class="bd-main">
        ${offeringBanner()}
        <section class="bd-card">
          <p class="bd-eyebrow">${PV.esc(FIXTURE.vendor)}</p>
          <p class="bd-h1">${PV.esc(FIXTURE.offering)}</p>
          <p class="bd-muted">Booked by the ${FIXTURE.unit}. Full tank out, full tank back.</p>
          <p class="bd-price">${FIXTURE.price} <span class="bd-muted">per ${FIXTURE.unit}</span></p>
          ${PV.button("Choose a date", { goto: "date-step", primary: true })}
        </section>
      </main>`),
  },
  {
    id: "date-step",
    label: "2 · Date step: blocked week labelled, tapped day explains why (populated)",
    render: () => page(`
      <main class="bd-main">
        <section class="bd-card">
          ${wizardHeader(3)}
          ${dateGrid()}
          ${dateLegend()}
          ${unavailableNote(16)}
          ${footerRow({ nextDisabled: true, reason: "Choose an available date to continue." })}
        </section>
      </main>`),
  },
  {
    id: "date-selected",
    label: "3 · Available date selected: the note is not shown (populated)",
    render: () => page(`
      <main class="bd-main">
        <section class="bd-card">
          ${wizardHeader(3)}
          ${dateGrid({ selected: 21 })}
          ${dateLegend()}
          <p class="bd-summary">Booked by the day, starting <strong>Monday, 21 December</strong>.</p>
          ${footerRow({})}
        </section>
      </main>`),
  },
  {
    id: "span-conflict",
    label: "4 · Two-day booking that runs into the block (validation)",
    render: () => page(`
      <main class="bd-main">
        <section class="bd-card">
          ${wizardHeader(3)}
          ${dateGrid({ selected: 19 })}
          ${dateLegend()}
          <div class="bd-alert" role="alert">
            <p class="bd-alert-title">This booking runs into unavailable dates</p>
            <p class="bd-alert-body">Your 2 days from Saturday, 19 December include 19–20 December, which are unavailable. Choose a start date on or after 21 December, or book 1 day.</p>
          </div>
          ${footerRow({ nextDisabled: true, reason: "Change the start date or the number of days." })}
        </section>
      </main>`),
  },
  {
    id: "date-loading",
    label: "5 · Availability loading (loading state)",
    render: () => page(`
      <main class="bd-main">
        <section class="bd-card" aria-busy="true">
          ${wizardHeader(3)}
          <p class="bd-loading" role="status">Checking availability for December…</p>
          <div class="bd-skeleton" aria-hidden="true"></div>
        </section>
      </main>`),
  },
  {
    id: "date-error",
    label: "6 · Availability failed to load (error state with retry)",
    render: () => page(`
      <main class="bd-main">
        <section class="bd-card">
          ${wizardHeader(3)}
          <div class="bd-alert" role="alert">
            <p class="bd-alert-title">We couldn’t check availability for December</p>
            <p class="bd-alert-body">Nothing has been booked. Try again, or pick another day once the calendar loads.</p>
          </div>
          ${PV.button("Try again", { goto: "date-step", primary: true })}
        </section>
      </main>`),
  },
];
