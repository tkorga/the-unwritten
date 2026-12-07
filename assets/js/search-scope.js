// Home search: switch between careers and scholarships. Without JavaScript the form searches opportunities.
export function init() {
  const scope = document.getElementById('searchScope'), form = document.getElementById('heroSearch');
  if (!scope || !form) return;
  const input = form.querySelector('input[name="q"]'), label = form.querySelector('label[for="hq"]');
  const apply = r => {
    form.action = r.dataset.action;
    input.placeholder = r.dataset.placeholder;
    if (label) label.textContent = r.value === 'scholarships' ? 'Search scholarships' : 'Search opportunities';
  };
  scope.addEventListener('change', e => { if (e.target.name === 'scope') { apply(e.target); input.focus(); } });
  apply(scope.querySelector('input:checked'));
}
