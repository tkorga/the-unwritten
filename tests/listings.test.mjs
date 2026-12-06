// Run with: npm test
// Checks the data files against the rules in docs/data-schema.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STATUS, ELIGIBILITY, TYPE_SINGULAR, isActive, safeUrl, esc, nextOccurrence, relevance } from '../assets/js/lib/listings.js';
import { countListings } from '../assets/js/stats.js';

const read = p => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url)));
const opps = read('data/opportunities.json');
const emps = read('data/employers.json');
const TRACKING = /[?&](utm_[a-z]+|gclid|fbclid|gh_src|_ga|_gl|origurl|icid)=/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

test('both files use schema version 1 and have items', () => {
  assert.equal(opps.schemaVersion, 1); assert.equal(emps.schemaVersion, 1);
  assert.ok(opps.items.length > 0); assert.ok(emps.items.length > 0);
});

test('ids are unique across both files', () => {
  const ids = [...opps.items, ...emps.items].map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every opportunity has the required fields and valid values', () => {
  for (const o of opps.items) {
    const where = `${o.id}`;
    assert.ok(o.title?.trim() && o.organization?.trim(), `${where}: title and organization`);
    assert.ok(TYPE_SINGULAR[o.type], `${where}: type ${o.type}`);
    assert.ok(STATUS[o.status], `${where}: status ${o.status}`);
    assert.ok(ELIGIBILITY[o.eligibility?.status], `${where}: eligibility ${o.eligibility?.status}`);
    assert.ok(Array.isArray(o.degreeLevel) && o.degreeLevel.length, `${where}: degreeLevel`);
    assert.ok(safeUrl(o.applicationUrl).startsWith('https://'), `${where}: https URL`);
    assert.ok(!TRACKING.test(o.applicationUrl), `${where}: tracking parameters`);
    assert.ok(o.source?.name, `${where}: source`);
    assert.ok(o.addedOn && ISO.test(o.addedOn), `${where}: addedOn`);
  }
});

test('nothing claims more than the evidence supports', () => {
  for (const o of opps.items) {
    if (o.eligibility.status === 'confirmed' || o.eligibility.status === 'not-eligible') {
      assert.ok(o.eligibility.sourceUrl && ISO.test(o.eligibility.checked || ''), `${o.id}: ${o.eligibility.status} needs a source URL and a check date`);
    }
    if (o.deadline?.confirmed) assert.ok(ISO.test(o.deadline.date || ''), `${o.id}: confirmed deadline needs a date`);
    else assert.equal(o.deadline?.date ?? null, null, `${o.id}: unconfirmed deadline must not carry a date`);
    if (o.status === 'open') assert.ok(ISO.test(o.lastVerified || ''), `${o.id}: "open" needs a verification date`);
    if (o.status === 'archived') assert.ok(o.statusNote, `${o.id}: archived needs a reason`);
  }
});

test('every employer is a careers page with a sourced sponsorship note', () => {
  for (const e of emps.items) {
    assert.ok(e.name?.trim(), e.id);
    assert.ok(safeUrl(e.careersUrl).startsWith('https://'), `${e.id}: https URL`);
    assert.ok(!TRACKING.test(e.careersUrl), `${e.id}: tracking parameters`);
    if (e.sponsorship) assert.ok(e.sponsorship.source, `${e.id}: sponsorship needs a source`);
  }
});

test('no duplicate opportunities (same organization and title)', () => {
  const keys = opps.items.map(o => `${o.organization.toLowerCase()}|${o.title.toLowerCase()}`);
  assert.equal(new Set(keys).size, keys.length);
});

test('counts leave out archived listings', () => {
  const c = countListings(opps.items, emps.items);
  assert.equal(c.current, opps.items.filter(isActive).length);
  assert.equal(c.current + c.archived, opps.items.length);
  assert.equal(c.employers, emps.items.length);
  assert.ok(c.research + c.internship + c.fellowship <= c.current);
});

test('nextOccurrence orders past-cycle deadlines by month', () => {
  const today = Date.UTC(2026, 11, 3);
  assert.equal(new Date(nextOccurrence('Jan 15', today)).toISOString().slice(0, 10), '2027-01-15');
  assert.equal(new Date(nextOccurrence('Dec 31', today)).toISOString().slice(0, 10), '2026-12-31');
  assert.equal(new Date(nextOccurrence('Dec 3', today)).toISOString().slice(0, 10), '2026-12-03');
  assert.equal(nextOccurrence('Varying', today), null);
  assert.equal(nextOccurrence(null, today), null);
});

test('relevance ranks title matches above other fields', () => {
  const a = { title: 'Neuroscience Program', organization: 'X', majors: [] };
  const b = { title: 'Summer Program', organization: 'Y', majors: ['Neuroscience'] };
  assert.ok(relevance(a, 'neuro') > relevance(b, 'neuro'));
  assert.equal(relevance(b, 'chemistry'), 0);
});

test('safeUrl and esc block unsafe values', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(esc('<b>"x"&</b>'), '&lt;b&gt;&quot;x&quot;&amp;&lt;/b&gt;');
});

test('every employer uses a standard industry category', async () => {
  const { INDUSTRIES } = await import('../assets/js/lib/listings.js');
  const { readFileSync } = await import('node:fs');
  const emps = JSON.parse(readFileSync(new URL('../data/employers.json', import.meta.url))).items;
  for (const e of emps) {
    assert.ok(INDUSTRIES.includes(e.industry), `${e.id}: ${e.industry}`);
    assert.ok(e.industryOriginal, `${e.id}: original description kept`);
  }
});
