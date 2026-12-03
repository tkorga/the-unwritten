// Run with: npm test   (or: node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseISODate, toISODate, addMonths, computeOptDates } from '../assets/js/lib/opt-dates.js';

const d = s => parseISODate(s);
const iso = t => toISODate(t);

test('parseISODate accepts real dates and rejects impossible ones', () => {
  assert.equal(iso(d('2027-05-15')), '2027-05-15');
  assert.equal(d('2027-02-29'), null);      // 2027 is not a leap year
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
  assert.equal(iso(addMonths(d('2027-05-16'), 12)), '2028-05-16');
});

test('typical May graduation', () => {
  const r = computeOptDates({ programEnd: d('2027-05-15'), stem: true });
  assert.equal(iso(r.filingOpens), '2027-02-14');    // 90 days before
  assert.equal(iso(r.filingCloses), '2027-07-14');   // 60 days after
  assert.equal(iso(r.start), '2027-05-16');           // earliest start
  assert.equal(iso(r.optEnds), '2028-05-15');         // 12 months, minus one day
  assert.equal(iso(r.unemployment90), '2027-08-13');  // day 90 counting the start date
  assert.equal(iso(r.stemFilingOpens), '2028-02-15');
  assert.equal(iso(r.stemFilingCloses), '2028-05-15');
  assert.equal(iso(r.stemEnds), '2030-05-15');
});

test('program ending on Feb 29 of a leap year', () => {
  const r = computeOptDates({ programEnd: d('2028-02-29'), stem: true });
  assert.equal(iso(r.filingOpens), '2027-12-01');
  assert.equal(iso(r.filingCloses), '2028-04-29');
  assert.equal(iso(r.start), '2028-03-01');
  assert.equal(iso(r.optEnds), '2029-02-28');
  assert.equal(iso(r.stemEnds), '2031-02-28');
});

test('year boundary: program ends Dec 31', () => {
  const r = computeOptDates({ programEnd: d('2026-12-31') });
  assert.equal(iso(r.filingOpens), '2026-10-02');
  assert.equal(iso(r.filingCloses), '2027-03-01');
  assert.equal(iso(r.start), '2027-01-01');
  assert.equal(iso(r.optEnds), '2027-12-31');
  assert.equal(r.stemEnds, undefined);
});

test('requested start date inside the window is kept, including both boundaries', () => {
  const end = d('2027-05-15');
  assert.equal(iso(computeOptDates({ programEnd: end, requestedStart: d('2027-05-16') }).start), '2027-05-16');
  assert.equal(iso(computeOptDates({ programEnd: end, requestedStart: d('2027-07-14') }).start), '2027-07-14');
  const r = computeOptDates({ programEnd: end, requestedStart: d('2027-06-01') });
  assert.equal(r.startOutOfRange, false);
  assert.equal(iso(r.optEnds), '2028-05-31');
});

test('requested start date outside the window falls back and is flagged', () => {
  const end = d('2027-05-15');
  for (const s of ['2027-05-15', '2027-07-15', '2026-01-01']) {
    const r = computeOptDates({ programEnd: end, requestedStart: d(s) });
    assert.equal(r.startOutOfRange, true, s);
    assert.equal(iso(r.start), '2027-05-16', s);
  }
});

test('no program end date returns null', () => {
  assert.equal(computeOptDates({ programEnd: null }), null);
});
