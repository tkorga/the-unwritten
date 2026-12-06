// The CPT checklist and OPT calculator stay out of the normal scroll. They open only from the
// Career tools menu (top bar or phone menu), or from a direct link to #cpt or #opt.
const TOOLS = ['cpt', 'opt'];

export function init() {
  const panels = TOOLS.map(id => document.getElementById(id)).filter(Boolean);
  if (!panels.length) return;
  let returnY = null;

  function open(id, { push = true } = {}) {
    const panel = document.getElementById(id);
    if (!panel) return;
    if (returnY === null) returnY = window.scrollY;
    panels.forEach(p => { p.hidden = p !== panel; });
    if (push && location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    panel.scrollIntoView({ block: 'start', behavior: 'instant' });
    panel.focus({ preventScroll: true });
  }

  function close() {
    panels.forEach(p => { p.hidden = true; });
    if (TOOLS.includes(location.hash.slice(1))) history.pushState(null, '', location.pathname + location.search);
    const y = returnY ?? 0; returnY = null;
    window.scrollTo({ top: y, behavior: 'instant' });
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('.mainnav a, #menuPanel a');
    const id = a?.getAttribute('href')?.slice(1);
    if (a && TOOLS.includes(id)) { e.preventDefault(); open(id); return; }
    if (e.target.closest('[data-tool-close]')) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && panels.some(p => !p.hidden && p.contains(document.activeElement))) close();
  });
  // back and forward buttons, and direct links
  const sync = () => {
    const id = location.hash.slice(1);
    if (TOOLS.includes(id)) open(id, { push: false });
    else if (panels.some(p => !p.hidden)) { panels.forEach(p => { p.hidden = true; }); returnY = null; }
  };
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
  // Direct link: the listings load after this runs and push the page down, so keep the tool
  // in place until they settle or the visitor scrolls on their own.
  if (TOOLS.includes(location.hash.slice(1))) {
    const id = location.hash.slice(1);
    open(id, { push: false });
    const panel = document.getElementById(id);
    const keep = new ResizeObserver(() => panel.scrollIntoView({ block: 'start', behavior: 'instant' }));
    const stop = () => { keep.disconnect(); ['wheel', 'touchstart', 'keydown'].forEach(t => removeEventListener(t, stop)); };
    keep.observe(document.body);
    ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, stop, { passive: true }));
    setTimeout(stop, 4000);
  }
}
