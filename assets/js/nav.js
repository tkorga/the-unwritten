// Site navigation: desktop dropdowns, the phone menu panel, the theme toggle,
// and links that jump to the opportunities list with a type filter (data-otype).
import { requestFilter } from './filter-bus.js';

export function init() {
  initDropdowns();
  initPhoneMenu();
  initTheme();
  initFilterLinks();
}

function initDropdowns() {
  const buttons = [...document.querySelectorAll('.mainnav .has-sub > button')];
  const close = (except) => buttons.forEach(b => { if (b !== except) { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.getAttribute('aria-controls')).hidden = true; } });
  buttons.forEach(btn => {
    const sub = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      close(btn);
      btn.setAttribute('aria-expanded', String(open));
      sub.hidden = !open;
    });
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); btn.setAttribute('aria-expanded', 'true'); sub.hidden = false; sub.querySelector('a').focus(); }
    });
    sub.addEventListener('keydown', e => {
      const links = [...sub.querySelectorAll('a')], i = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); links[(i + 1) % links.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
    });
    sub.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.mainnav .has-sub')) close(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = buttons.find(b => b.getAttribute('aria-expanded') === 'true');
    if (open) { close(); open.focus(); }
  });
  // close a dropdown when focus leaves it
  document.querySelectorAll('.mainnav .has-sub').forEach(li => li.addEventListener('focusout', e => { if (!li.contains(e.relatedTarget)) close(); }));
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

function initFilterLinks() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-otype]');
    if (a) requestFilter({ type: a.dataset.otype });
  });
}
