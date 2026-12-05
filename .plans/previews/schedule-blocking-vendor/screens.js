/*
 * schedule-blocking-vendor — the screens. THIS FILE IS THE WORK; everything else is scaffolding.
 *
 * Prototype of the vendor side of schedule blocking. Decisions it implements are the user's
 * answers to the grilling rounds (see README.md → "Decisions this prototype implements"):
 * per-schedule scope · overlapping bookings refuse the save until cleared · whole dates AND
 * partial-day windows · one required booker-visible comment · future blocks editable,
 * started/ended blocks read-only · removal restores availability after a confirmation.
 *
 * ⚠️ FIXTURES ARE INVENTED. "Loop Mobility Rentals" and "Scooter Day Rental" are the seeded
 * rental vendor and offering (backbone/supabase/seed.sql), but the schedule, the block, the
 * comment and the bookings below are made up for this prototype. The seed has NO car rental
 * vendor and NO schedule for Loop Mobility, so nothing here is evidence that the seed has one.
 * The same fixture object appears in schedule-blocking-booker/screens.js; the two must agree.
 *
 * ⚠️ SIMULATED: nothing saves. Every button that would write a block is a `data-goto` to
 * another screen. The backend work the real feature needs is listed in README.md.
 *
 * ⚠️ No inline `style=""` anywhere: the CSP blocks it. Dynamic values are `data-` attributes.
 */
"use strict";

/* ── Fixtures (keep identical to schedule-blocking-booker/screens.js) ─────────────────────── */
const FIXTURE = {
  vendor: "Loop Mobility Rentals",
  offering: "Scooter Day Rental",
  schedule: "Scooter Day Rental — Daily",
  timeSchedule: "Van with Driver — Eight Hours",
  block: {
    title: "Fleet servicing week",
    from: "14 Dec",
    to: "20 Dec",
    days: 7,
    reopens: "Monday 21 December",
    comment:
      "Fleet servicing and safety inspections. We are closed 14–20 December and reopen Monday 21 December. Please book from 21 December.",
  },
  pastBlock: {
    title: "Typhoon closure",
    from: "1 Dec",
    to: "3 Dec",
    days: 3,
    comment: "Closed for the typhoon warning. Thank you for your patience.",
  },
  overlaps: [
    { ref: "BK-0412", dates: "17–18 Dec", booker: "Sample booker A", status: "Confirmed" },
    { ref: "BK-0415", dates: "19 Dec", booker: "Sample booker B", status: "Paid" },
  ],
};
const COMMENT_MAX = 280;
const COMMENT_DRAFT = FIXTURE.block.comment;

/* ── Helpers (screen-local: markup only, no state) ─────────────────────────────────────────── */
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* December 2026: 1 Dec is a Tuesday, so two leading blanks in a Sunday-first grid. */
function monthCells() {
  const cells = [null, null, ...Array.from({ length: 31 }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return cells;
}

/* A day cell. Blocked days carry a text label as well as the stripe, so colour is not the only cue. */
function dayCell(d, { blocked = null, booked = false, selected = false, past = false } = {}) {
  const cls = ["sb-cell"];
  if (blocked) cls.push("is-blocked");
  if (booked) cls.push("is-booked");
  if (selected) cls.push("is-selected");
  if (past) cls.push("is-past");
  const name = blocked ? `Blocked: ${blocked}` : booked ? "Has a booking" : "Open";
  return `<button type="button" class="${cls.join(" ")}" aria-label="${d} December — ${PV.esc(name)}"${
    selected ? ' aria-pressed="true"' : ""
  }>
      <span class="sb-num">${d}</span>
      ${blocked ? '<span class="sb-tag">Blocked</span>' : ""}
      ${booked && !blocked ? '<span class="sb-dot" aria-hidden="true"></span>' : ""}
    </button>`;
}

function monthGrid({ blockedDays = [], blockedLabel = "", bookedDays = [], selectedDay = null, todayDay = 4 } = {}) {
  return `<div class="sb-grid" role="group" aria-label="December 2026">
    ${DOW.map((d) => `<p class="sb-dow">${d}</p>`).join("")}
    ${monthCells()
      .map((d) =>
        d === null
          ? '<div class="sb-cell is-pad" aria-hidden="true"></div>'
          : dayCell(d, {
              blocked: blockedDays.includes(d) ? blockedLabel : null,
              booked: bookedDays.includes(d),
              selected: d === selectedDay,
              past: d < todayDay,
            })
      )
      .join("")}
  </div>`;
}

const legend = () => `
  <div class="sb-legend">
    <span class="sb-key"><span class="sb-swatch is-blocked" aria-hidden="true"></span>Blocked</span>
    <span class="sb-key"><span class="sb-dot" aria-hidden="true"></span>Has a booking</span>
    <span class="sb-key"><span class="sb-swatch" aria-hidden="true"></span>Open</span>
  </div>`;

const blockCard = (b, { state = "upcoming", active = false } = {}) => `
  <article class="sb-block${active ? " is-active" : ""}" data-state="${state}">
    <div class="sb-block-head">
      <p class="sb-block-title">${PV.esc(b.title)}</p>
      <span class="sb-state">${state === "upcoming" ? "Upcoming" : state === "started" ? "In progress" : "Ended"}</span>
    </div>
    <p class="sb-block-dates">${PV.esc(b.from)} – ${PV.esc(b.to)} · ${b.days} days · ${PV.esc(FIXTURE.schedule)}</p>
    <p class="sb-block-comment">“${PV.esc(b.comment)}”</p>
    <p class="sb-block-meta">Bookers see this comment on the blocked dates.</p>
    <div class="sb-actions">
      ${state === "upcoming"
        ? `${PV.button("Edit", { goto: "block-form" })}${PV.button("Remove", { goto: "block-remove" })}`
        : '<span class="sb-readonly">Read only: this block has ' + (state === "started" ? "started" : "ended") + "</span>"}
    </div>
  </article>`;

const scheduleBar = () => `
  <div class="sb-toolbar">
    <div>
      <p class="sb-eyebrow">${PV.esc(FIXTURE.vendor)}</p>
      <p class="sb-h1">Schedule</p>
    </div>
    <div class="sb-toolbar-r">
      <span class="sp-pill sb-chip">${PV.esc(FIXTURE.schedule)}</span>
      ${PV.button("Add a block", { goto: "block-form", primary: true })}
    </div>
  </div>`;

const modal = (inner, wide = false) => `
  <div class="vmodal-scrim">
    <div class="vmodal sb-modal${wide ? " is-wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="sb-dlg-title">${inner}</div>
  </div>`;

const scheduleChips = (chosen = FIXTURE.schedule) => `
  <div class="sb-chips" role="group" aria-label="Schedules to block">
    ${[FIXTURE.schedule, FIXTURE.timeSchedule]
      .map((name) => {
        const on = name === chosen;
        return `<button type="button" class="sb-chip-btn${on ? " is-on" : ""}" aria-pressed="${on}">${on ? "✓ " : ""}${PV.esc(name)}</button>`;
      })
      .join("")}
  </div>`;

const dateField = (id, label, value, { error = "" } = {}) => `
  <div class="pvfield">
    <label class="pvfield-lbl" for="${id}">${label} <span class="pvfield-req">*</span></label>
    <input id="${id}" type="text" class="pvfield-input sb-date${error ? " is-invalid" : ""}" value="${PV.esc(value)}"${
      error ? ' aria-invalid="true"' : ""
    }>
  </div>`;

const commentField = (value, { error = "" } = {}) => `
  <div class="pvfield">
    <label class="pvfield-lbl" for="sb-comment">Comment for bookers <span class="pvfield-req">*</span></label>
    <textarea id="sb-comment" class="pvfield-input sb-text${error ? " is-invalid" : ""}" rows="4" maxlength="${COMMENT_MAX}"${
      error ? ' aria-invalid="true" aria-describedby="sb-comment-err"' : ""
    }>${PV.esc(value)}</textarea>
    ${error
      ? `<p class="pvfield-err" id="sb-comment-err">${PV.icon("alert", 12)}<span>${PV.esc(error)}</span></p>`
      : `<p class="pvfield-hint">Shown to bookers on each blocked date. Required. ${value.length}/${COMMENT_MAX}</p>`}
  </div>`;

const formBody = ({ from = "14 Dec 2026", to = "20 Dec 2026", comment = COMMENT_DRAFT, commentError = "", alert = "", saveDisabled = false, timeBased = false } = {}) => `
  <header class="sb-dlg-head">
    <p class="sb-dlg-title" id="sb-dlg-title">Add a block</p>
    <p class="sb-dlg-sub">Closes the chosen schedule for these dates. Existing bookings must be cleared first.</p>
  </header>
  <div class="sb-dlg-body">
    <p class="pvfield-lbl">Schedule to block <span class="pvfield-req">*</span></p>
    ${scheduleChips(timeBased ? FIXTURE.timeSchedule : FIXTURE.schedule)}
    <div class="sb-two">
      ${dateField("sb-from", "First date", from)}
      ${dateField("sb-to", "Last date", to)}
    </div>
    ${timeBased
      ? `<div class="sb-window">
          <p class="pvfield-lbl">Daily window <span class="sb-opt">(optional)</span></p>
          <div class="sb-two">
            <input class="pvfield-input sb-date" value="13:00" aria-label="Window start" type="text">
            <input class="pvfield-input sb-date" value="17:00" aria-label="Window end" type="text">
          </div>
          <p class="pvfield-hint">Applies to every date in the range. Slots 13:00–17:00 are blocked on each date.</p>
        </div>`
      : `<p class="sb-note">This schedule is booked by the day, so the block covers whole dates.</p>`}
    ${alert}
    ${commentField(comment, { error: commentError })}
  </div>
  <footer class="sb-dlg-foot">
    ${PV.button("Cancel", { goto: "calendar" })}
    ${PV.button("Review block", { goto: "block-review", primary: true, disabled: saveDisabled })}
  </footer>`;

/* ── Screens ───────────────────────────────────────────────────────────────────────────────── */
window.PREVIEW_SCREENS = [
  {
    id: "calendar",
    label: "1 · Schedule page with a blocked week (populated)",
    render: () => PVA.shell(`
      <div class="sb-page">
        ${scheduleBar()}
        <div class="sb-split">
          <section class="sp-card sb-card">
            <div class="sb-month"><span>December 2026</span><span class="sb-month-nav">‹ ›</span></div>
            ${monthGrid({ blockedDays: [14, 15, 16, 17, 18, 19, 20], blockedLabel: FIXTURE.block.title, bookedDays: [9, 11] })}
            ${legend()}
          </section>
          <aside class="sp-card sb-card">
            <p class="sb-h2">Blocks</p>
            ${blockCard({ ...FIXTURE.block }, { active: true })}
          </aside>
        </div>
      </div>`, { active: "Schedule" }),
  },
  {
    id: "empty",
    label: "2 · No blocks yet (empty state)",
    render: () => PVA.shell(`
      <div class="sb-page">
        ${scheduleBar()}
        <section class="sp-card sb-card sb-empty">
          <p class="sb-h2">No blocks on ${PV.esc(FIXTURE.schedule)}</p>
          <p class="sb-muted">Bookers see this schedule as open on every date it runs. Add a block to close dates, with a comment bookers will read.</p>
          ${PV.button("Add a block", { goto: "block-form", primary: true })}
        </section>
      </div>`, { active: "Schedule" }),
  },
  {
    id: "block-form",
    label: "3 · Add a block: whole dates, required comment (filled)",
    render: () => PVA.shell(`<div class="sb-page">${scheduleBar()}</div>`, { active: "Schedule", inert: true }) +
      modal(formBody({})),
  },
  {
    id: "block-form-partial",
    label: "4 · Add a block on a time-based schedule: optional daily window",
    render: () => PVA.shell(`<div class="sb-page">${scheduleBar()}</div>`, { active: "Schedule", inert: true }) +
      modal(formBody({ timeBased: true, from: "14 Dec 2026", to: "14 Dec 2026" })),
  },
  {
    id: "block-form-empty-comment",
    label: "5 · Required comment left empty (validation)",
    render: () => PVA.shell(`<div class="sb-page">${scheduleBar()}</div>`, { active: "Schedule", inert: true }) +
      modal(formBody({
        comment: "",
        commentError: "Add a comment. Bookers see it on each blocked date.",
        saveDisabled: true,
      })),
  },
  {
    id: "block-form-overlap",
    label: "6 · Block overlaps two bookings: save refused until cleared",
    render: () => PVA.shell(`<div class="sb-page">${scheduleBar()}</div>`, { active: "Schedule", inert: true }) +
      modal(formBody({
        alert: `<div class="sb-alert" role="alert">
            ${PV.icon("alert", 16)}
            <div>
              <p class="sb-alert-title">2 bookings fall in 14–20 Dec. Clear them to save this block.</p>
              <ul class="sb-list">
                ${FIXTURE.overlaps.map((o) => `<li><span class="sb-mono">${o.ref}</span> · ${o.dates} · ${PV.esc(o.booker)} · ${o.status}
                  ${PV.button("View", { goto: "bookings-overlap" })}</li>`).join("")}
              </ul>
            </div>
          </div>`,
        saveDisabled: true,
      })),
  },
  {
    id: "bookings-overlap",
    label: "7 · Overlap resolution: the bookings the vendor must cancel",
    render: () => PVA.shell(`
      <div class="sb-page">
        <section class="sp-card sb-card">
          <p class="sb-h2">Bookings in 14–20 Dec</p>
          <p class="sb-muted">Cancel these through the normal flow. Refunds follow your cancellation policy. Then return to the block to save it.</p>
          <ul class="sb-rows">
            ${FIXTURE.overlaps.map((o) => `<li class="sb-row"><span class="sb-mono">${o.ref}</span><span>${o.dates}</span><span>${PV.esc(o.booker)}</span><span class="sb-status">${o.status}</span>${PV.button("Cancel booking", { goto: "block-form-overlap" })}</li>`).join("")}
          </ul>
          ${PV.button("Back to the block", { goto: "block-form-overlap" })}
        </section>
      </div>`, { active: "Bookings" }),
  },
  {
    id: "block-review",
    label: "8 · Review before saving (what bookers will read)",
    render: () => PVA.shell(`<div class="sb-page">${scheduleBar()}</div>`, { active: "Schedule", inert: true }) +
      modal(`
        <header class="sb-dlg-head">
          <p class="sb-dlg-title" id="sb-dlg-title">Review block</p>
          <p class="sb-dlg-sub">Check the dates and the comment. Bookers cannot book these dates once it saves.</p>
        </header>
        <dl class="sb-dl sb-dlg-body">
          <dt>Schedule</dt><dd>${PV.esc(FIXTURE.schedule)}</dd>
          <dt>Dates</dt><dd>Mon 14 Dec – Sun 20 Dec 2026 · 7 days</dd>
          <dt>Bookers see</dt><dd><div class="sb-quote">“${PV.esc(COMMENT_DRAFT)}”</div></dd>
          <dt>Overlaps</dt><dd>None. Existing bookings are clear.</dd>
        </dl>
        <footer class="sb-dlg-foot">
          ${PV.button("Back", { goto: "block-form" })}
          ${PV.button("Save block", { goto: "block-saved", primary: true })}
        </footer>`),
  },
  {
    id: "block-saved",
    label: "9 · After saving: the week shows as blocked on the schedule",
    render: () => PVA.shell(`
      <div class="sb-page">
        <p class="sb-toast" role="status">Block saved. Bookers can’t book 14–20 Dec on ${PV.esc(FIXTURE.schedule)}.</p>
        ${scheduleBar()}
        <div class="sb-split">
          <section class="sp-card sb-card">
            <div class="sb-month"><span>December 2026</span><span class="sb-month-nav">‹ ›</span></div>
            ${monthGrid({ blockedDays: [14, 15, 16, 17, 18, 19, 20], blockedLabel: FIXTURE.block.title, bookedDays: [9, 11] })}
            ${legend()}
          </section>
          <aside class="sp-card sb-card">
            <p class="sb-h2">Blocks</p>
            ${blockCard({ ...FIXTURE.block }, { active: true })}
          </aside>
        </div>
      </div>`, { active: "Schedule" }),
  },
  {
    id: "block-remove",
    label: "10 · Remove a block: confirmation restores availability",
    render: () => PVA.shell(`
      <div class="sb-page">
        ${scheduleBar()}
        <div class="sb-split">
          <section class="sp-card sb-card">${monthGrid({ blockedDays: [14, 15, 16, 17, 18, 19, 20], blockedLabel: FIXTURE.block.title, bookedDays: [9, 11] })}${legend()}</section>
          <aside class="sp-card sb-card">${blockCard({ ...FIXTURE.block }, { active: true })}</aside>
        </div>
      </div>`, { active: "Schedule", inert: true }) +
      modal(`
        <header class="sb-dlg-head">
          <p class="sb-dlg-title" id="sb-dlg-title">Remove “${PV.esc(FIXTURE.block.title)}”?</p>
          <p class="sb-dlg-sub">14–20 Dec becomes open to book straight away. Your comment is removed with the block.</p>
        </header>
        <footer class="sb-dlg-foot">
          ${PV.button("Keep block", { goto: "block-saved" })}
          ${PV.button("Remove block", { goto: "calendar", primary: true })}
        </footer>`),
  },
  {
    id: "block-history",
    label: "11 · A block that has ended: read-only history",
    render: () => PVA.shell(`
      <div class="sb-page">
        ${scheduleBar()}
        <section class="sp-card sb-card sb-split-one">
          <p class="sb-h2">Past blocks</p>
          ${blockCard({ ...FIXTURE.pastBlock }, { state: "ended" })}
        </section>
      </div>`, { active: "Schedule" }),
  },
];
