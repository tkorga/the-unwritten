// Run with: npm test   (or: node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseISODate, toISODate, addMonths, computeOptPlan } from '../assets/js/lib/opt-dates.js';

const d = s => (s ? parseISODate(s) : null);
const iso = t => toISODate(t);
const plan = o => computeOptPlan({
  programEnd: d(o.end), requestedStart: d(o.start), dsoRecommendation: d(o.dso),
  eadStart: d(o.eadStart), eadEnd: d(o.eadEnd), stem: !!o.stem, stemDsoRecommendation: d(o.stemDso),
});
const errs = r => r.issues.filter(i => i.level === 'error').map(i => i.field);

test('parseISODate accepts real dates and rejects impossible ones', () => {
  assert.equal(iso(d('2027-05-15')), '2027-05-15');
  assert.equal(d('2027-02-29'), null);
  assert.equal(iso(d('2028-02-29')), '2028-02-29');
  assert.equal(d('2027-13-01'), null);
  assert.equal(d('2027-04-31'), null);
  assert.equal(d(''), null);
  assert.equal(d('05/15/2027'), null);
});

test('addMonths clamps to the end of shorter months', () => {
  assert.equal(iso(addMonths(d('2027-01-31'), 1)), '2027-02-28');
  assert.equal(iso(addMonths(d('2028-01-31'), 1)), '2028-02-29');
  assert.equal(iso(addMonths(d('2028-02-29'), 12)), '2029-02-28');
});

test('typical May graduation, estimates only', () => {
  const r = plan({ end: '2027-05-15', stem: true });
  assert.equal(iso(r.filingOpens), '2027-02-14');
  assert.equal(iso(r.filingCloses), '2027-07-14');
  assert.equal(r.filingClosesBy, 'program-end');
  assert.equal(iso(r.optStart), '2027-05-16');
  assert.equal(iso(r.optEnds), '2028-05-15');
  assert.equal(r.basis, 'estimated');
  assert.equal(iso(r.unemployment90), '2027-08-13');
  assert.equal(iso(r.graceEnds), '2028-07-14');
  assert.equal(iso(r.stemFilingOpens), '2028-02-15');
  assert.equal(iso(r.stemFilingCloses), '2028-05-15');
  assert.equal(iso(r.stemEnds), '2030-05-15');
  assert.equal(iso(r.autoExtensionEnds), '2028-11-11');
  assert.deepEqual(errs(r), []);
});

test('the 30-day DSO limit can set the filing deadline', () => {
  const r = plan({ end: '2027-05-15', dso: '2027-04-01' });
  assert.equal(iso(r.filingOpens), '2027-04-01');       // can't file before the recommendation
  assert.equal(iso(r.filingCloses), '2027-05-01');      // 30 days after it, earlier than 60 days after end
  assert.equal(r.filingClosesBy, 'dso');
});

test('the 60-day program-end limit wins when the DSO date is late', () => {
  const r = plan({ end: '2027-05-15', dso: '2027-07-01' });
  assert.equal(iso(r.filingCloses), '2027-07-14');
  assert.equal(r.filingClosesBy, 'program-end');
});

test('a DSO date after the last day to file is an error', () => {
  assert.deepEqual(errs(plan({ end: '2027-05-15', dso: '2027-07-20' })), ['dso']);
});

test('actual EAD dates replace the estimates', () => {
  const r = plan({ end: '2027-05-15', eadStart: '2027-06-10', eadEnd: '2028-06-09', stem: true });
  assert.equal(r.basis, 'actual');
  assert.equal(iso(r.optStart), '2027-06-10');
  assert.equal(iso(r.optEnds), '2028-06-09');
  assert.equal(iso(r.unemployment90), '2027-09-07');
  assert.equal(iso(r.stemFilingOpens), '2028-03-11');
  assert.equal(iso(r.stemStart), '2028-06-10');
  assert.equal(iso(r.stemEnds), '2030-06-09');
});

test('bad EAD dates are rejected and estimates are used', () => {
  assert.deepEqual(errs(plan({ end: '2027-05-15', eadStart: '2027-06-10', eadEnd: '2027-06-01' })), ['ead']);
  assert.equal(plan({ end: '2027-05-15', eadStart: '2027-06-10', eadEnd: '2027-06-01' }).basis, 'estimated');
  assert.equal(plan({ end: '2027-05-15', eadStart: '2027-06-10', eadEnd: '2029-06-09' }).basis, 'estimated');
  const half = plan({ end: '2027-05-15', eadStart: '2027-06-10' });
  assert.equal(half.basis, 'estimated');
  assert.ok(half.issues.some(i => i.field === 'ead' && i.level === 'warn'));
});

test('STEM DSO recommendation can shorten the STEM filing window', () => {
  const r = plan({ end: '2027-05-15', stem: true, stemDso: '2028-03-01' });
  assert.equal(iso(r.stemFilingOpens), '2028-03-01');
  assert.equal(iso(r.stemFilingCloses), '2028-04-30');
  assert.equal(r.stemFilingClosesBy, 'dso');
  assert.deepEqual(errs(plan({ end: '2027-05-15', stem: true, stemDso: '2028-06-01' })), ['stemDso']);
});

test('program ending on Feb 29 of a leap year', () => {
  const r = plan({ end: '2028-02-29', stem: true });
  assert.equal(iso(r.filingOpens), '2027-12-01');
  assert.equal(iso(r.filingCloses), '2028-04-29');
  assert.equal(iso(r.optStart), '2028-03-01');
  assert.equal(iso(r.optEnds), '2029-02-28');
  assert.equal(iso(r.stemEnds), '2031-02-28');
});

test('year boundary: program ends Dec 31', () => {
  const r = plan({ end: '2026-12-31' });
  assert.equal(iso(r.filingOpens), '2026-10-02');
  assert.equal(iso(r.filingCloses), '2027-03-01');
  assert.equal(iso(r.optStart), '2027-01-01');
  assert.equal(iso(r.optEnds), '2027-12-31');
  assert.equal(r.stemEnds, undefined);
});

test('requested start date: both boundaries kept, outside falls back with a warning', () => {
  assert.equal(iso(plan({ end: '2027-05-15', start: '2027-05-16' }).optStart), '2027-05-16');
  assert.equal(iso(plan({ end: '2027-05-15', start: '2027-07-14' }).optStart), '2027-07-14');
  for (const s of ['2027-05-15', '2027-07-15', '2026-01-01']) {
    const r = plan({ end: '2027-05-15', start: s });
    assert.equal(r.startOutOfRange, true, s);
    assert.equal(iso(r.optStart), '2027-05-16', s);
    assert.ok(r.issues.some(i => i.field === 'start'));
  }
});

test('no program end date returns null', () => {
  assert.equal(computeOptPlan({ programEnd: null }), null);
});
