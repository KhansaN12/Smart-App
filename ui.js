/* Shared presentation primitives. Icons are decorative companions to readable labels. */
const GLYCO_ICONS = {
  user: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  login: '<path d="M14 17l5-5-5-5M19 12H3M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/>',
  logout: '<path d="M10 17l5-5-5-5M15 12H3M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6"/>',
  filter:
    '<path d="M4 7h16M7 12h10M10 17h4"/><circle cx="8" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="2" fill="currentColor" stroke="none"/>',
  activity: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  drop: '<path d="M12 3c-2 4-7 8-7 13a7 7 0 0 0 14 0c0-5-5-9-7-13Z"/>',
  glucose: '<path d="M10 2h4v4h-4zM8 6h8l3 4v10H5V10z"/><path d="M9 14h6m-3-3v6"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 1 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/><path d="M5 12h4l2-4 2 7 2-3h4"/>',
  lipid: '<circle cx="12" cy="12" r="8"/><path d="M12 4v8l5 5M4 12h8"/>',
  chart: '<path d="M3 3v18h18M7 15l4-4 4 3 5-7"/><circle cx="20" cy="7" r="1"/>',
  lab: '<path d="M9 3h6M10 3v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M7 15h10"/>',
  kidney:
    '<path d="M9.5 4C4 3 2 9 3 14c.7 4 4.3 5.4 6 3 1.6-2.2.2-4.6 2-6M14.5 4C20 3 22 9 21 14c-.7 4-4.3 5.4-6 3-1.6-2.2-.2-4.6-2-6M10 13v6m4-6v6"/>',
  scale:
    '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a4 4 0 0 1 8 0h-8Zm4 0 2-2"/>',
  shield:
    '<path d="M12 3 4 6v5c0 5 3.4 8.9 8 10 4.6-1.1 8-5 8-10V6l-8-3Z"/><path d="m8 12 3 3 5-6"/>',
  history:
    '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 10h6M9 14h6M9 18h4"/>',
  plan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 11l2 2 4-4M9 17h6"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  pill: '<path d="M8 20a5 5 0 0 1-7-7l10-10a5 5 0 1 1 7 7L8 20ZM7 7l10 10" transform="translate(2 0)"/>',
  cross: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3" cy="6" r="1"/><circle cx="3" cy="12" r="1"/><circle cx="3" cy="18" r="1"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  progress: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  active: '<circle cx="12" cy="12" r="9"/><path d="M6 12h3l2-4 3 8 2-4h2"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M10 8v8m4-8v8"/>',
  stop: '<circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5m0 4h.01"/>',
  cancel: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
  unknown:
    '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3h.01"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  folder: '<path d="M3 5h7l2 2h9v13H3z"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
};

function glycoIcon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  s.setAttribute('class', 'ui-icon');
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.75');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.innerHTML = GLYCO_ICONS[name] || GLYCO_ICONS.circle;
  return s;
}

function hydrateIcons() {
  for (const host of document.querySelectorAll('[data-icon]'))
    if (!host.querySelector('.ui-icon')) host.prepend(glycoIcon(host.dataset.icon));
}

function iconHeading(tag, label, icon, cls = '') {
  const heading = document.createElement(tag);
  heading.className = 'icon-heading ' + cls;
  heading.append(glycoIcon(icon), document.createTextNode(label));
  return heading;
}

hydrateIcons();
