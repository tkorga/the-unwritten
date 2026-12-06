// Site navigation: the phone menu panel and the theme toggle.

export function init() {
  initPhoneMenu();
  initTheme();
}

function initPhoneMenu() {
  const btn = document.getElementById('menuBtn'), panel = document.getElementById('menuPanel');
  if (!btn || !panel) return;
  const set = open => { btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open; };
  btn.addEventListener('click', () => { const open = panel.hidden; set(open); if (open) panel.querySelector('a').focus(); });
  panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
  document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) set(false); });
}

function initTheme() {
  const btn = document.getElementById('themeBtn');
  if (!btn) return;
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const current = () => root.getAttribute('data-theme') || (media.matches ? 'dark' : 'light');
  const label = () => btn.setAttribute('aria-label', current() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  btn.addEventListener('click', () => {
    const next = current() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('ue-theme', next); } catch (e) {}
    label();
    document.dispatchEvent(new CustomEvent('ue:theme'));
  });
  media.addEventListener('change', label);
  label();
}
