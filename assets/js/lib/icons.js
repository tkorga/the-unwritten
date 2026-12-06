// Small inline SVG icons. Used instead of text symbols (↗ ⌕ ▾), which some fonts and devices
// render as empty boxes. Decorative: always aria-hidden; the link or button carries the words.
const PATHS = {
  external: '<path d="M8 6h10v10M18 6 7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  search: '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  chevronDown: '<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  chevronUp: '<path d="m6 15 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  bookmark: '<path d="M6 3.5h12v17l-6-4.4-6 4.4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  telegram: '<path d="M21 4 3 11l6 2.2M21 4l-3 16-6.5-5M21 4 9 13.2v5.3l2.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
};

export const ICON_NAMES = Object.keys(PATHS);

export function icon(name, size = 16) {
  const p = PATHS[name];
  if (!p) throw new Error(`Unknown icon: ${name}`);
  return `<svg class="icon icon-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${p}</svg>`;
}
