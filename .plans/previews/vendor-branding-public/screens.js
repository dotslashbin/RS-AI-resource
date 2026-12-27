/*
 * vendor-branding-public — the signed-out vendor page (`/?vendor=<id>`) with a logo and banner.
 * Markup follows booker's PublicVendorPage.tsx; only the banner and the logo tile are new.
 * Fixtures are INVENTED.
 */
"use strict";

const SERVICES = [
  ["Court A · Hourly", "₱850 / hr"], ["Court B · Hourly", "₱850 / hr"], ["Day pass", "₱4,000 / day"],
  ["Beginner clinic", "₱1,200 / hr"], ["Private coaching", "₱1,800 / hr"], ["Racket rental", "₱150 / hr"],
];
const card = ([name, price]) => `
  <button type="button" class="vb-card">
    <span class="vb-cover">${PV.icon("image", 34)}<span class="vb-chip">Court</span></span>
    <span class="vb-body"><strong>${name}</strong><span>Sample Studio · Makati City</span><b>${price}</b></span>
  </button>`;

const page = ({ banner = "", logo = false, services = SERVICES } = {}) => `
  <div class="db-page vb-screen">
    <header class="db-topbar vb-bar"><span class="vb-brand"><i aria-hidden="true">E</i>Ezzy Bookdeck</span>
      <button type="button" class="vb-login">Log in</button></header>
    <main class="vb-main"><div class="vb-page">
      ${banner ? `<img class="vb-banner" data-ratio="${banner}" src="./sample-banner-${banner}.svg" alt="">` : ""}
      <div class="vb-head">
        ${logo ? `<img class="vb-logo" src="./sample-logo.svg" alt="">` : `<span class="vb-logo vb-initials">SS</span>`}
        <div class="vb-text"><h1>Sample Studio</h1><p>Court · Makati City · Metro Manila</p></div>
      </div>
      <section><h2>${services.length} services</h2>
        ${services.length ? `<p class="vb-invite">Choose a service to see its details. You'll need a free account to book.</p>
        <div class="vb-grid">${PV.each(services, card)}</div>` : `<p class="vb-empty">This vendor has nothing bookable right now.</p>`}
      </section>
    </div></main>
  </div>`;

window.PREVIEW_SCREENS = [
  { id: "both", label: "Logo + banner (3:1, recommended)", render: () => page({ banner: "3x1", logo: true }) },
  { id: "both-4x1", label: "Logo + banner (4:1, slimmer option)", render: () => page({ banner: "4x1", logo: true }) },
  { id: "logo-only", label: "Logo only", render: () => page({ logo: true }) },
  { id: "banner-only", label: "Banner only", render: () => page({ banner: "3x1" }) },
  { id: "neither", label: "Neither, or both failed to load (today's page)", render: () => page() },
  { id: "no-services", label: "Logo + banner, no services", render: () => page({ banner: "3x1", logo: true, services: [] }) },
];
