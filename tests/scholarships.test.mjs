// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { statusInfo, verificationOf, fundingLabel, isFullyFunded, eligibleFor, matches, sortScholarships, closingSoon, featured, counts,
  currentDeadline, asListing, regionOf, detailPath, SCHOLARSHIP_FILTERS } from '../assets/js/lib/scholarships.js';
import { readFilters, writeFilters, SCHOLARSHIP_FILTER_DEFAULTS as D } from '../assets/js/lib/routes.js';

const data = JSON.parse(readFileSync(new URL('../data/scholarships.json', import.meta.url)));
const day = iso => Date.parse(`${iso}T00:00:00Z`);
const TODAY = day('2026-12-06');
const F = (status, checked = '2026-12-06') => ({ status, checked, evidence: null });
function rec(over = {}) {
  const fields = Object.fromEntries(['officialUrl', 'eligibility', 'nationalities', 'levels', 'funding', 'deadline', 'status'].map(k => [k, F('pending', null)]));
  return { id: 'x', title: 'X Award', organization: 'X Uni', category: 'named-scholarship', destination: { countries: ['DE'] },
    eligibility: { international: null, nationalities: { include: null, exclude: null, regions: null }, levels: ['masters'] },
    funding: { classes: ['unverified'], covers: {} }, application: { status: 'unknown', deadline: null }, links: { official: 'https://x' },
    verification: { fields, lastVerified: null }, sources: { telegram: [], discovery: [] }, created: '2026-12-06', ...over };
}
const verified = (r, ...f) => { for (const k of f) r.verification.fields[k] = F('verified'); r.verification.lastVerified = '2026-12-06'; return r; };

test('schema 2 data: ids, slugs and a source on every record', () => {
  assert.equal(data.schema, 2);
  const ids = new Set();
  for (const r of data.items) {
    assert.ok(!ids.has(r.id), r.id); ids.add(r.id);
    assert.equal(r.slug, r.id);
    assert.ok(r.sources.telegram.length || r.sources.discovery.length, `${r.id}: source`);
  }
});

test('every scholarship has a detail page and is in the sitemap', () => {
  const sitemap = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
  for (const r of data.items) {
    assert.ok(existsSync(new URL(`../${detailPath(r.id)}index.html`, import.meta.url)), `${r.id}: detail page`);
    assert.ok(sitemap.includes(`/${detailPath(r.id)}<`), `${r.id}: sitemap`);
  }
});

test('Telegram listings are all kept with their original post', () => {
  assert.ok(data.items.filter(r => r.sources.telegram.length).length >= 91);
});

test('a passed deadline never reads as current', () => {
  const r = verified(rec({ application: { status: 'open', recurring: true, deadline: '2026-12-01' } }), 'deadline', 'status');
  const s = statusInfo(r, TODAY);
  assert.equal(s.key, 'recurring'); assert.equal(s.days, null);
  assert.equal(closingSoon([r], TODAY).length, 0);
  const oneOff = verified(rec({ application: { status: 'open', recurring: false, deadline: '2026-12-01' } }), 'deadline', 'status');
  assert.equal(statusInfo(oneOff, TODAY).key, 'closed');
});

test('deadline dates need a verified deadline; previously verified dates are history only', () => {
  const r = rec({ application: { status: 'open', deadline: '2027-01-15' } });
  assert.equal(currentDeadline(r), null);
  verified(r, 'deadline', 'status');
  assert.equal(currentDeadline(r), '2027-01-15');
  assert.equal(statusInfo(r, TODAY).when, 'Deadline Jan 15, 2027 · 40 days left');
  r.verification.fields.deadline.status = 'previously-verified';
  assert.equal(currentDeadline(r), null);
});

test('verification label: conflict beats verified, pending when nothing is checked', () => {
  assert.equal(verificationOf(rec()).key, 'pending');
  const r = verified(rec(), 'eligibility');
  assert.equal(verificationOf(r).label, 'Verified on official source · Dec 6, 2026');
  r.verification.fields.deadline = F('conflict');
  assert.equal(verificationOf(r).label, 'Conflicting information');
});

test('funding label only from verified funding; fully funded only when classified so', () => {
  const r = rec({ funding: { classes: ['fully-funded'], covers: { tuition: true, stipend: true } } });
  assert.equal(fundingLabel(r), 'Funding not verified'); assert.equal(isFullyFunded(r), false);
  verified(r, 'funding');
  assert.equal(fundingLabel(r), 'Fully funded'); assert.equal(isFullyFunded(r), true);
  assert.equal(fundingLabel(verified(rec({ funding: { classes: ['full-tuition', 'merit'] } }), 'funding')), 'Full tuition');
});

test('citizenship: verified answers only, regional limits and exclusions respected', () => {
  const africa = verified(rec({ eligibility: { international: true, nationalities: { regions: ['africa'] }, levels: ['masters'] } }), 'eligibility', 'nationalities');
  assert.equal(eligibleFor(africa, 'ET'), true);
  assert.equal(eligibleFor(africa, 'IN'), false);
  const excl = verified(rec({ eligibility: { international: true, nationalities: { exclude: ['NG'] }, levels: ['phd'] } }), 'eligibility');
  assert.equal(eligibleFor(excl, 'NG'), false); assert.equal(eligibleFor(excl, 'ET'), true);
  assert.equal(eligibleFor(rec({ eligibility: { international: true, nationalities: {}, levels: [] } }), 'ET'), null, 'unverified -> unknown');
  assert.equal(eligibleFor(rec({ eligibility: { international: false, nationalities: {}, levels: [] } }), 'ET'), false);
  assert.equal(regionOf('ET'), 'africa'); assert.equal(regionOf('GB'), 'europe');
});

test('combined filters, citizen filter keeps unknowns, sorting puts open verified first', () => {
  const items = data.items;
  const f = { ...SCHOLARSHIP_FILTERS, level: 'masters', region: 'europe' };
  const hits = items.filter(r => matches(r, f, TODAY));
  assert.ok(hits.length > 0);
  assert.ok(hits.every(r => r.eligibility.levels.includes('masters') && r.destination.countries.some(c => regionOf(c) === 'europe')));
  const et = items.filter(r => matches(r, { ...SCHOLARSHIP_FILTERS, citizen: 'ET' }, TODAY));
  assert.ok(et.every(r => eligibleFor(r, 'ET') !== false));
  const ff = items.filter(r => matches(r, { ...SCHOLARSHIP_FILTERS, funding: 'fully-funded' }, TODAY));
  assert.ok(ff.length && ff.every(isFullyFunded));
  const due = items.filter(r => matches(r, { ...SCHOLARSHIP_FILTERS, due: '30' }, TODAY));
  assert.ok(due.every(r => { const s = statusInfo(r, TODAY); return s.days !== null && s.days <= 30 && s.days >= 0; }));
  const best = sortScholarships(items, 'best', TODAY);
  assert.ok(['open', 'opening-soon'].includes(statusInfo(best[0], TODAY).key));
  const byDeadline = sortScholarships(items, 'deadline', TODAY).map(r => statusInfo(r, TODAY).days).filter(d => d !== null);
  assert.deepEqual(byDeadline, [...byDeadline].sort((a, b) => a - b));
});

test('featured and closing soon: verified, open, never past, no repeats', () => {
  const soon = closingSoon(data.items, TODAY, 4);
  const f = featured(data.items, TODAY, 6, new Set(soon.map(r => r.id)));
  for (const r of [...soon, ...f]) {
    assert.ok(['open', 'opening-soon'].includes(statusInfo(r, TODAY).key), r.id);
    assert.ok(['verified', 'previously-verified'].includes(r.verification.fields.eligibility.status), r.id);
  }
  assert.ok(!f.some(r => soon.includes(r)));
  for (const r of soon) assert.ok(statusInfo(r, TODAY).days >= 0);
});

test('counts are derived from the data', () => {
  const c = counts(data.items, TODAY);
  const active = data.items.filter(r => r.application?.status !== 'archived');
  assert.equal(c.total, active.length);
  assert.equal(c.verified, active.filter(r => verificationOf(r).key !== 'pending').length);
  assert.ok(c.countries.length >= 10);
  const page = readFileSync(new URL('../scholarships/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes(`<b>${c.total}</b> scholarships`));
});

test('saved and calendar shape for scholarships', () => {
  const r = verified(rec({ application: { status: 'open', deadline: '2027-01-15' } }), 'deadline', 'status', 'eligibility');
  r.eligibility.international = true;
  const l = asListing(r);
  assert.equal(l.id, 's:x'); assert.deepEqual(l.deadline, { confirmed: true, date: '2027-01-15' });
  assert.equal(l.eligibility.status, 'confirmed'); assert.equal(l.detailPath, 'scholarships/x/');
  assert.deepEqual(asListing(rec()).deadline, { confirmed: false });
});

test('scholarship filters round-trip through the address', () => {
  assert.equal(writeFilters(D, D), '');
  const f = { ...D, level: 'masters', citizen: 'ET', funding: 'fully-funded', q: 'oxford' };
  assert.deepEqual(readFilters(writeFilters(f, D), D), f);
  assert.deepEqual(Object.keys(D).sort(), Object.keys(SCHOLARSHIP_FILTERS).sort());
});

test('a verified deadline shows even when open status is not confirmed, without claiming open', () => {
  const r = rec({ application: { status: 'unknown', deadline: '2026-12-10' } });
  r.verification.fields.deadline = F('verified');
  const s = statusInfo(r, TODAY);
  assert.equal(s.key, 'unknown');
  assert.equal(s.when, 'Deadline Dec 10, 2026 · 4 days left · confirm it is open');
  assert.equal(closingSoon([r], TODAY).length, 0, 'not listed as closing soon: not confirmed open');
  assert.equal(statusInfo(r, Date.parse('2026-12-20T00:00:00Z')).when, 'Deadline Dec 10, 2026 has passed');
});

test('archived scholarships are hidden unless the Archived status is chosen, and not counted', () => {
  const live = rec({ id: 'live' }), gone = rec({ id: 'gone', application: { status: 'archived', deadline: null } });
  assert.equal(matches(gone, SCHOLARSHIP_FILTERS, TODAY), false);
  assert.equal(matches(gone, { ...SCHOLARSHIP_FILTERS, q: 'x award' }, TODAY), false, 'search does not bring it back');
  assert.equal(matches(gone, { ...SCHOLARSHIP_FILTERS, status: 'archived' }, TODAY), true);
  assert.equal(matches(live, { ...SCHOLARSHIP_FILTERS, status: 'archived' }, TODAY), false);
  assert.equal(counts([live, gone], TODAY).total, 1);
});
