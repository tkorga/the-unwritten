// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { metaLine, deadlineSummary, monogram, detailPath, verifiedPicks, eligibilityOf, closingPicks, ORG_SHORT } from '../assets/js/lib/present.js';
import { parseDay } from '../assets/js/lib/deadlines.js';

const today = parseDay('2026-12-06');
const L = (extra = {}) => ({ id: 'x', title: 'X', organization: 'Org', type: 'research', status: 'recurring', eligibility: { status: 'confirmed' }, lastVerified: '2026-12-04', deadline: { date: null, confirmed: false }, ...extra });

test('meta line', () => {
  assert.equal(metaLine({ type: 'research', location: 'Cambridge, MA', degreeLevel: ['undergraduate', 'graduate'], duration: '10 weeks' }), 'Research program · Cambridge, MA · Undergraduate and Graduate · 10 weeks');
  assert.equal(metaLine({ type: 'internship' }), 'Internship');
});

test('deadline summary covers every case', () => {
  const d = date => L({ deadline: { date, confirmed: true } });
  assert.deepEqual(deadlineSummary(d('2026-12-06'), today), { text: 'Closes today · Dec 6, 2026', tone: 'urgent' });
  assert.deepEqual(deadlineSummary(d('2026-12-07'), today), { text: 'Closes tomorrow · Dec 7, 2026', tone: 'urgent' });
  assert.equal(deadlineSummary(d('2026-12-13'), today).tone, 'urgent');
  assert.deepEqual(deadlineSummary(d('2026-12-20'), today), { text: 'Closes in 14 days · Dec 20, 2026', tone: 'soon' });
  assert.deepEqual(deadlineSummary(d('2027-02-01'), today), { text: 'Deadline Feb 1, 2027', tone: 'neutral' });
  assert.equal(deadlineSummary(d('2026-12-01'), today).text, 'Deadline passed · Dec 1, 2026');
  assert.equal(deadlineSummary(L({ status: 'open' }), today).text, 'Open now · deadline not stated');
  assert.equal(deadlineSummary(L({ status: 'closed' }), today).text, 'Closed for this cycle');
  assert.equal(deadlineSummary(L({ deadline: { date: null, confirmed: false, lastListed: 'Feb 15' } }), today).text, 'Last listed Feb 15 · past cycle');
  assert.equal(deadlineSummary(L(), today).text, 'Recurring · this year’s date not confirmed');
  assert.equal(deadlineSummary(L({ status: 'archived', deadline: { date: '2027-01-01', confirmed: true } }), today).tone, 'muted');
});

test('organization marks use known abbreviations, then acronyms, then initials', () => {
  assert.equal(monogram('Massachusetts Institute of Technology'), 'MIT');
  assert.equal(monogram('The University of Texas MD Anderson Cancer Center'), 'MDA');
  assert.equal(monogram('Wake Forest Institute for Regenerative Medicine (WFIRM)'), 'WFIRM');
  assert.equal(monogram('Gerstner Sloan Kettering (GSK) Graduate School of Biomedical Sciences'), 'GSK');
  assert.equal(monogram('PIMCO'), 'PIMCO');
  assert.equal(monogram('TikTok'), 'T');
  assert.equal(monogram('Purdue University'), 'PU');
  assert.equal(monogram(''), '·');
  for (const v of Object.values(ORG_SHORT)) assert.ok(v.length <= 5, v);
});

test('closing soon: confirmed eligible, verified, upcoming confirmed deadline only', () => {
  const items = [
    L({ id: 'b', title: 'B', deadline: { date: '2026-12-20', confirmed: true } }),
    L({ id: 'a', title: 'A', deadline: { date: '2026-12-10', confirmed: true } }),
    L({ id: 'open', status: 'open' }),
    L({ id: 'past', deadline: { date: '2026-12-01', confirmed: true } }),
    L({ id: 'prev', eligibility: { status: 'previously-eligible' }, deadline: { date: '2026-12-12', confirmed: true } }),
    L({ id: 'unverified', lastVerified: null, deadline: { date: '2026-12-12', confirmed: true } }),
    L({ id: 'lastlisted', deadline: { date: null, confirmed: false, lastListed: 'Dec 15' } }),
  ];
  assert.deepEqual(closingPicks(items, today).map(o => o.id), ['a', 'b']);
});

test('detail path and eligibility fallback', () => {
  assert.equal(detailPath('mit-msrp'), 'opportunities/mit-msrp/');
  assert.equal(eligibilityOf({}).label, 'Eligibility unverified');
});

test('verified picks: confirmed, still open, soonest first', () => {
  const items = [
    L({ id: 'later', title: 'Later', deadline: { date: '2027-02-01', confirmed: true } }),
    L({ id: 'soon', title: 'Soon', deadline: { date: '2026-12-20', confirmed: true } }),
    L({ id: 'passed', deadline: { date: '2026-12-01', confirmed: true } }),
    L({ id: 'open', title: 'Open', status: 'open' }),
    L({ id: 'prev', eligibility: { status: 'previously-eligible' }, status: 'open' }),
    L({ id: 'unchecked', status: 'open', lastVerified: null }),
    L({ id: 'recurring' }),
    L({ id: 'archived', status: 'archived', deadline: { date: '2027-01-01', confirmed: true } }),
  ];
  assert.deepEqual(verifiedPicks(items, today).map(o => o.id), ['soon', 'later', 'open']);
  assert.equal(verifiedPicks(items, today, 1).length, 1);
});

test('the real data gives the home page a full selection', () => {
  const items = JSON.parse(readFileSync(new URL('../data/opportunities.json', import.meta.url))).items;
  assert.equal(verifiedPicks(items, today).length, 6);
});

test('logos only with a permitted source; initials otherwise', async () => {
  const { logoFile } = await import('../assets/js/lib/present.js');
  const { existsSync } = await import('node:fs');
  assert.equal(logoFile({}), null);
  assert.equal(logoFile({ logo: { file: 'mit.svg' } }), null, 'no source, no logo');
  assert.equal(logoFile({ logo: { file: 'mit.svg', sourceUrl: 'https://example.edu/brand', checked: '2026-12-06' } }), 'mit.svg');
  assert.equal(logoFile({ logo: { file: '../x.svg', sourceUrl: 'https://e.org', checked: '2026-12-06' } }), null);
  const items = JSON.parse(readFileSync(new URL('../data/opportunities.json', import.meta.url))).items;
  for (const o of items.filter(x => x.logo)) {
    assert.ok(logoFile(o), `${o.id}: logo needs file, https sourceUrl and checked date`);
    assert.ok(existsSync(new URL(`../assets/logos/${o.logo.file}`, import.meta.url)), `${o.id}: logo file missing`);
  }
});
