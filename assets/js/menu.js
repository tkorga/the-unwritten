// Menu button and grouped navigation panel.
export function init() {

  const btn = document.getElementById('menuBtn'), panel = document.getElementById('menuPanel');
  const set = open => { btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open; };
  btn.addEventListener('click', () => { const open = panel.hidden; set(open); if (open) panel.querySelector('a').focus(); });
  panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
  document.addEventListener('click', e => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) set(false); });
}
