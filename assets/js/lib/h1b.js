// Helpers for the H-1B counts on employer records (pure, tested in Node).

// The latest complete fiscal year's counts, or null. Partial years are never "latest".
export function latestYear(sp) {
  if (!sp?.verified || !Array.isArray(sp.years)) return null;
  return sp.years.find(y => y.fiscalYear === sp.latestCompleteYear && !y.partial) || null;
}

// Years for the small trend chart, oldest first.
export function trendYears(sp) {
  return sp?.verified && Array.isArray(sp.years) ? [...sp.years].sort((a, b) => a.fiscalYear - b.fiscalYear) : [];
}

// Share of new (initial) petitions approved in a year, rounded, or null when there were none.
export function approvalRate(y) {
  const n = y.initialApproval + y.initialDenial;
  return n ? Math.round(y.initialApproval / n * 100) : null;
}

// A short label such as "97% of new petitions approved".
export function approvalsLabel(y) {
  const r = approvalRate(y);
  return r === null ? 'No new petitions decided' : `${r}% of new petitions approved`;
}

// Sort keys: "name", "new" (most new approvals in the latest complete year), "total" (new + continuing).
export function sortEmployers(list, by = 'name') {
  const latest = e => latestYear(e.sponsorship);
  const key = {
    new: e => latest(e)?.initialApproval ?? -1,
    total: e => { const y = latest(e); return y ? y.initialApproval + y.continuingApproval : -1; },
  }[by];
  const byName = (a, b) => a.name.localeCompare(b.name);
  return [...list].sort(key ? (a, b) => key(b) - key(a) || byName(a, b) : byName);
}
