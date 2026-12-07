// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deadlineOf, checkLabel, matches, sortScholarships, metaOf, toView } from '../assets/js/lib/scholarships.js';
import { readFilters, writeFilters, SCHOLARSHIP_FILTER_DEFAULTS as D } from '../assets/js/lib/routes.js';

const data = JSON.parse(readFileSync(new URL('../data/scholarships.json', import.meta.url)));
const today = Date.UTC(2026, 11, 6);
const ALL = { ...D };

test('schema 2: every record has the fields the page needs and a source', () => {
  assert.equal(data.schema, 2);
  const ids = new Set();
  for (const r of data.items) {
    assert.ok(!ids.has(r.id), `duplicate id ${r.id}`); ids.add(r.id);
    assert.equal(r.slug, r.id, `${r.id}: slug`);
    assert.ok(r.title && r.organization, r.id);
    assert.ok(r.sources.telegram.length || r.sources.discovery.length, `${r.id}: source`);
    if (r.links.official) assert.match(r.links.official, /^https?:\/\//, `${r.id}: url`);
  }
});

test('unchecked records show no funding claims, amounts or deadline dates', () => {
  for (const r of data.items.filter(x => !x.verification.lastVerified)) {
    const v = toView(r);
    assert.equal(v.coverage.kind, null, r.id); assert.equal(v.coverage.amounts, null, r.id);
    assert.equal(v.coverage.text, 'Funding not verified', r.id);
    assert.equal(r.application.deadline, null, r.id);
    assert.deepEqual(r.funding.classes, ['unverified'], r.id);
  }
});

test('fully funded only when tuition and living costs are confirmed', () => {
  for (const r of data.items.filter(x => x.funding.classes.includes('fully-funded'))) {
    assert.equal(r.verification.fields.funding.status, 'verified', r.id);
    assert.ok(r.funding.covers.tuition && (r.funding.covers.accommodation || r.funding.covers.stipend), r.id);
  }
});

test('open listings have a verified status and no passed deadline', () => {
  for (const r of data.items.filter(x => x.application.status === 'open')) {
    assert.equal(r.verification.fields.status.status, 'verified', r.id);
    if (r.application.deadline) assert.ok(r.application.deadline >= data.updated, `${r.id}: open with a passed deadline`);
  }
});

test('toView keeps the Telegram source and maps countries and groups', () => {
  const km = toView(data.items.find(r => r.id === 'king-morgridge'));
  assert.equal(km.studyCountry, 'United States'); assert.equal(km.where, 'us');
  assert.ok(km.openTo.groups.includes('africa')); assert.equal(km.coverage.kind, 'full');
  assert.ok(km.telegram.length);
  assert.ok(data.items.map(toView).some(v => v.openTo.groups.includes('women')));
});

test('deadline labels: a date only when checked, otherwise a pointer to the official page', () => {
  const v = { verification: { status: 'verified', checked: '2026-12-06' } };
  assert.equal(deadlineOf({ ...v, deadline: { date: '2026-12-14' } }, today).text, 'Due Dec 14, 2026 (in 8 days)');
  assert.equal(deadlineOf({ ...v, deadline: { date: '2026-12-07' } }, today).tone, 'urgent');
  assert.match(deadlineOf({ ...v, deadline: { date: '2026-12-01' } }, today).text, /^Closed Dec 1, 2026/);
  assert.equal(deadlineOf({ ...v, deadline: { date: null, note: 'Due December 1 each year' } }, today).text, 'Due December 1 each year');
  assert.equal(deadlineOf({ ...v, status: 'recurring', deadline: { date: null, note: 'Dec 1' } }, today).text, 'Next cycle not announced · last cycle: Dec 1');
  assert.equal(deadlineOf({ verification: { status: 'posted' }, deadline: { date: '2027-01-01', note: 'x' } }, today).text, 'Deadline: see the official page');
});

test('check labels say where the information came from', () => {
  assert.equal(checkLabel({ verification: { status: 'verified', checked: '2026-12-06' } }).text, 'Checked on the official page Dec 6, 2026');
  assert.equal(checkLabel({ verification: { status: 'posted' }, telegram: [{ post: 34, date: '2023-03-28' }] }).text, 'Shared on Telegram Mar 2023 · not yet checked');
});

test('filters and sorting', () => {
  const items = data.items.map(toView);
  const us = items.filter(s => matches(s, { ...ALL, where: 'us' }));
  assert.ok(us.length && us.every(s => s.where === 'us'));
  const africa = items.filter(s => matches(s, { ...ALL, who: 'africa' }));
  assert.ok(africa.length && africa.every(s => s.openTo.groups.includes('africa')));
  const checked = items.filter(s => matches(s, { ...ALL, check: 'verified' }));
  assert.ok(checked.every(s => s.verification.status === 'verified'));
  assert.ok(items.filter(s => matches(s, { ...ALL, q: 'mastercard' })).every(s => /mastercard/i.test(s.name)));
  const best = sortScholarships(items, 'relevance', today);
  assert.equal(best[0].verification.status, 'verified');
  assert.ok(metaOf(best[0]).length > 0);
});

test('scholarship filters round-trip through the address', () => {
  assert.equal(writeFilters(D, D), '');
  const f = { ...D, level: 'masters', who: 'africa', q: 'oxford' };
  assert.deepEqual(readFilters(writeFilters(f, D), D), f);
});
