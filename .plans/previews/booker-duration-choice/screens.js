/*
 * booker-duration-choice — the screens. THIS FILE IS THE WORK; everything else is scaffolding.
 *
 * One entry per screen: `id` goes in the URL, `label` shows in the picker and the README,
 * `render()` returns an HTML string. Build it from `PV` (generic helpers, base.js) and
 * `PVA` (booker chrome, chrome.js).
 *
 * Fixtures are INVENTED — never real vendor or customer rows. Keep them internally
 * consistent: two halves of one fixture disagreeing reads as a design error, not a preview bug.
 */
"use strict";

function example(id, label, title, unit, maximum, start, limit) {
  const units = unit + "s";
  return {
    id, label,
    render() {
      const options = Array.from({length: Math.min(30, maximum)}, (_, i) =>
        `<option value="${i+1}">${i+1} ${i ? units : unit}</option>`).join("");
      return PVA.topbar() + `<main class="duration"><p>Booking · Schedule</p>
        <h1>${title}</h1><section class="db-card">
        <p>Start · ${start}</p><h2><label for="length">How many ${units}?</label></h2>
        <p id="range">Choose 1–${maximum} ${units}. ${limit}</p>
        <select id="length" class="db-input" aria-describedby="range">${options}<option value="other">Enter another duration…</option></select>
        <div id="custom" hidden><label for="number">Number of ${units}</label>
        <input id="number" class="db-input" type="text" inputmode="numeric" pattern="[0-9]+" autocomplete="off" aria-describedby="range feedback"></div>
        <p id="feedback" role="status"></p><output id="summary"></output></section></main>`;
    },
    mount(root) {
      const select = root.querySelector("#length"), input = root.querySelector("#number");
      const custom = root.querySelector("#custom"), message = root.querySelector("#feedback");
      const summary = root.querySelector("#summary");
      function update(touched = false) {
        const raw = custom.hidden ? select.value : input.value;
        const n = Number(raw);
        let error = "";
        if (!raw && touched) error = `Enter a number of ${units}.`;
        else if (raw && (!/^[0-9]+$/.test(raw) || n < 1)) error = `Enter a whole number of ${units}, starting at 1.`;
        else if (n > maximum) error = `Choose ${maximum} ${units} or fewer. ${limit}`;
        input.setAttribute("aria-invalid", String(Boolean(error)));
        message.textContent = error || (n === maximum ? `Maximum reached · ${maximum} ${units}.` : "");
        summary.textContent = error || !raw ? "" : unit === "hour"
          ? `Booking · 08:00–${String(8+n).padStart(2,"0")}:00`
          : "Booking · June 1 through " + new Intl.DateTimeFormat("en", {month:"long", day:"numeric", timeZone:"UTC"}).format(Date.UTC(2027,5,n));
      }
      select.onchange = () => {
        custom.hidden = select.value !== "other";
        update();
        if (!custom.hidden) input.focus();
      };
      input.onbeforeinput = event => {
        if (event.data && /[^0-9]/.test(event.data)) {
          event.preventDefault();
          message.textContent = `Use digits only for ${units}.`;
        }
      };
      input.oninput = () => update(true);
      input.onblur = () => update(true);
      update();
    }
  };
}
window.PREVIEW_SCREENS = [
  example("car", "Car · 7 available days", "Daily car rental", "day", 7, "June 1", "The car is available through June 7."),
  example("long", "Car · 45 available days", "Long-stay car rental", "day", 45, "June 1", "The car is available through July 15."),
  example("hours", "Court · 12-hour limit", "Hourly court rental", "hour", 12, "June 1 at 08:00", "This court allows up to 12 hours per booking.")
];
