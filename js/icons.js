/* Single-line outline icons for menus, the header, and map controls.
   fill none, round caps, stroke currentColor so light and dark themes share one set. */
const CIVI_ICONS = {
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6z"/><path d="M9 3v15M15 6v15"/>',
  directory: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h8"/>',
  lounge: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  academy: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.2 2.4 3 6 3s6-1.8 6-3v-5"/><path d="M22 10v6"/>',
  empower: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  share: '<circle cx="6" cy="12" r="2.2"/><circle cx="17" cy="7" r="2.2"/><circle cx="17" cy="17" r="2.2"/><path d="m8 11.2 7-3.2M8 12.8l7 3.2"/>',
  saved: '<path d="m12 3.2 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.5l5-.7z"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.4 9.2a2.6 2.6 0 0 1 4.5 1.8c0 1.6-2.4 1.8-2.4 3.2"/><path d="M12 17.2h.01"/>',
  more: '<circle cx="6" cy="12" r="1.15"/><circle cx="12" cy="12" r="1.15"/><circle cx="18" cy="12" r="1.15"/>',
  news: '<path d="M4 5.5h12.5A1.5 1.5 0 0 1 18 7v11.5H6A2 2 0 0 1 4 16.5z"/><path d="M4 16.5A2 2 0 0 0 2 14.5V8.5h2"/><path d="M7.5 9h7M7.5 12.5h7M7.5 16h4"/>',
  sun: '<circle cx="12" cy="12" r="3.4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8 5.6 18.4"/>',
  moon: '<path d="M16.2 14.8A6.6 6.6 0 0 1 9 4.2 6.8 6.8 0 1 0 16.2 14.8z"/>',
  auto: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v16.4"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.2"/>',
  chart: '<path d="M4 19.5h16"/><path d="M7.5 16.5v-5M12 16.5V7M16.5 16.5v-3.5"/>',
  gear: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  tag: '<path d="M12.6 20.2 4 11.6V4h7.6l8.6 8.6a1.5 1.5 0 0 1 0 2.1l-5.5 5.5a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8.2" cy="8.2" r="1.1"/>',
  flag: '<path d="M5 21V4"/><path d="M5 5h11.2l-2.3 3.3 2.3 3.2H5"/>',
  pin: '<path d="M12 21s6.2-5.4 6.2-10a6.2 6.2 0 1 0-12.4 0C5.8 15.6 12 21 12 21z"/><circle cx="12" cy="11" r="1.7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  locate: '<circle cx="12" cy="12" r="2.6"/><circle cx="12" cy="12" r="6.6"/><path d="M12 2.6V5.2M12 18.8v2.6M2.6 12H5.2M18.8 12h2.6"/>',
  close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  layers: '<path d="m12 3 8 4.2-8 4.2L4 7.2 12 3z"/><path d="m4 12 8 4.2 8-4.2"/><path d="m4 16.2 8 4.2 8-4.2"/>',
  route: '<path d="M6 18V7.5A2.5 2.5 0 0 1 8.5 5h7A2.5 2.5 0 0 1 18 7.5V18"/><path d="M4 18h16"/><circle cx="8" cy="18" r="1.2"/><circle cx="16" cy="18" r="1.2"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>'
};

function civiIcon(name) {
  const body = CIVI_ICONS[name] || CIVI_ICONS.help;
  return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
window.civiIcon = civiIcon;

function paintIco(root) {
  (root || document).querySelectorAll("[data-ico]").forEach(el => {
    if (el.dataset.icoDone) return;
    el.dataset.icoDone = "1";
    el.insertAdjacentHTML("afterbegin", civiIcon(el.dataset.ico));
  });
}
paintIco();
