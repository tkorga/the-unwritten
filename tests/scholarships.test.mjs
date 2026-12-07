// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deadlineOf, checkLabel, matches, sortScholarships, metaOf, LEVELS, KINDS, COVER } from '../assets/js/lib/scholarships.js';
import { readFilters, writeFilters, SCHOLARSHIP_FILTER_DEFAULTS as D } from '../assets/js/lib/routes.js';

const data = JSON.parse(readFileSync(new URL('../data/scholarships.json', import.meta.url)));
const today = Date.UTC(2026, 11, 6);
const ALL = { ...D };

test('every scholarship has the fields the page needs and a Telegram source', () => {
  const ids = new Set();
  for (const s of data.items) {
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`); ids.add(s.id);
    assert.ok(s.name && s.provider, s.id);
    assert.ok(KINDS[s.kind], `${s.id}: kind`);
    assert.ok(['us', 'other'].includes(s.where), `${s.id}: where`);
    assert.ok(s.levels.every(l => LEVELS[l]), `${s.id}: levels`);
    assert.ok(COVER[s.coverage.kind], `${s.id}: coverage kind`);
    assert.ok(s.telegram.length && s.telegram.every(t => Number.isInteger(t.post) && /^\d{4}-\d{2}-\d{2}$/.test(t.date)), `${s.id}: telegram`);
    if (s.officialUrl) assert.match(s.officialUrl, /^https:\/\//, `${s.id}: url`);
  }
});

test('unchecked scholarships never show amounts, dates or eligibility text', () => {
  for (const s of data.items.filter(x => x.verification.status !== 'verified')) {
    assert.equal(s.coverage.amounts, null, s.id);
    assert.equal(s.deadline.date, null, s.id);
    assert.doesNotMatch(s.coverage.text || '', /[$£€]\s?\d/, `${s.id}: amount in coverage text`);
    assert.match(s.coverage.text, /\(as shared\)$/, s.id);
  }
});

test('checked scholarships carry the check date and an official page', () => {
  for (const s of data.items.filter(x => x.verification.status === 'verified')) {
    assert.match(s.verification.checked, /^\d{4}-\d{2}-\d{2}$/, s.id);
    assert.ok(s.officialUrl, s.id);
  }
});

test('deadline labels: a date only when checked, otherwise a pointer to the official page', () => {
  const v = { verification: { status: 'verified', checked: '2026-12-06' } };
  assert.equal(deadlineOf({ ...v, deadline: { date: '2026-12-14' } }, today).text, 'Due Dec 14, 2026 (in 8 days)');
  assert.equal(deadlineOf({ ...v, deadline: { date: '2026-12-07' } }, today).tone, 'urgent');
  assert.match(deadlineOf({ ...v, deadline: { date: '2026-12-01' } }, today).text, /^Closed Dec 1, 2026/);
  assert.equal(deadlineOf({ ...v, deadline: { date: null, note: 'Due December 1 each year' } }, today).text, 'Due December 1 each year');
  assert.equal(deadlineOf({ verification: { status: 'posted' }, deadline: { date: '2027-01-01', note: 'x' } }, today).text, 'Deadline: see the official page');
});

test('check labels say where the information came from', () => {
  assert.equal(checkLabel({ verification: { status: 'verified', checked: '2026-12-06' } }).text, 'Checked on the official page Dec 6, 2026');
  assert.equal(checkLabel({ verification: { status: 'posted' }, telegram: [{ post: 34, date: '2023-03-28' }] }).text, 'Shared on Telegram Mar 2023 · not yet checked');
});

test('filters and sorting', () => {
  const items = data.items;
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
