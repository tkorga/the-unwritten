// Keeps the first view short: Home, Opportunities, Employers and About show in the normal scroll.
// Every section marked .on-demand stays hidden until a link to it is followed (top bar, phone menu,
// footer or an in-page button). It opens in place with a Close button; one is open at a time.
// Back/forward and direct links such as #faq work too.
export function init() {
  const panels = [...document.querySelectorAll('section.on-demand[id]')];
  if (!panels.length) return;
  const ids = new Set(panels.map(p => p.id));
  let returnY = null;

  panels.forEach(p => {
    const name = (p.querySelector('.eyebrow')?.textContent || p.querySelector('h2')?.textContent || 'section').trim();
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn small od-close'; btn.dataset.odClose = '';
    btn.innerHTML = `Close <span class="visually-hidden">${name.replace(/[<>&]/g, '')}</span><span aria-hidden="true">✕</span>`;
    (p.querySelector('.wrap') || p).prepend(btn);
  });

  const hideAll = () => panels.forEach(p => p.classList.remove('is-open'));
  const toPanel = p => p.scrollIntoView({ block: 'start', behavior: 'instant' });

  function open(id, { push = true } = {}) {
    const panel = document.getElementById(id);
    if (!panel || !ids.has(id)) return;
    if (returnY === null) returnY = window.scrollY;
    panels.forEach(p => p.classList.toggle('is-open', p === panel));
    if (push && location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    toPanel(panel);
    panel.focus({ preventScroll: true });
  }

  function close() {
    hideAll();
    if (ids.has(location.hash.slice(1))) history.pushState(null, '', location.pathname + location.search);
    const y = returnY ?? 0; returnY = null;
    window.scrollTo({ top: y, behavior: 'instant' });
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-od-close]')) { close(); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (ids.has(id)) { e.preventDefault(); open(id); }
    else if (id && document.getElementById(id) && panels.some(p => p.classList.contains('is-open'))) { hideAll(); returnY = null; }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panels.some(p => p.classList.contains('is-open') && p.contains(document.activeElement))) close();
  });
  const sync = () => {
    const id = location.hash.slice(1);
    if (ids.has(id)) open(id, { push: false });
    else { hideAll(); returnY = null; }
  };
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);

  // Direct link: the listings load after this runs and push the page down, so keep the panel
  // in view until they settle or the visitor scrolls.
  const first = location.hash.slice(1);
  if (ids.has(first)) {
    open(first, { push: false });
    const panel = document.getElementById(first);
    const keep = new ResizeObserver(() => toPanel(panel));
    const stop = () => { keep.disconnect(); ['wheel', 'touchstart', 'keydown'].forEach(t => removeEventListener(t, stop)); };
    keep.observe(document.body);
    ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, stop, { passive: true }));
    setTimeout(stop, 4000);
  }
}
