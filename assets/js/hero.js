// Hero search: sends the query to the opportunities list and scrolls to it.
import { requestFilter } from './filter-bus.js';

export function init() {
  const form = document.getElementById('heroSearch'), input = document.getElementById('hq');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    requestFilter({ q: input.value.trim(), type: 'all' });
    const target = document.getElementById('opportunities');
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#opportunities');
    setTimeout(() => document.getElementById('oq')?.focus({ preventScroll: true }), 400);
  });
}
