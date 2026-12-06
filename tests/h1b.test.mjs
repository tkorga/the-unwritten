// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { latestYear, trendYears, approvalRate, approvalsLabel, sortEmployers } from '../assets/js/lib/h1b.js';

const read = p => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url)));
const emps = read('data/employers.json').items;
const map = read('data/h1b-name-map.json').employers;

test('every employer has a name map entry, and matched names come from it', () => {
  for (const e of emps) {
    assert.ok(map[e.id], `no map entry for ${e.id}`);
    for (const n of e.sponsorship?.matchedNames || []) assert.ok(map[e.id].names.includes(n), `${e.id}: ${n} not in map`);
  }
});

test('verified counts are sourced, non-negative, and never use a partial year as latest', () => {
  for (const e of emps) {
    const sp = e.sponsorship;
    if (!sp?.verified) { assert.equal(latestYear(sp), null); continue; }
    assert.ok(sp.sourceUrl?.startsWith('https://www.uscis.gov/'), `${e.id}: source`);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(sp.checked), `${e.id}: checked date`);
    assert.ok(sp.matchedNames.length > 0, `${e.id}: matched names`);
    for (const y of sp.years) for (const k of ['initialApproval', 'initialDenial', 'continuingApproval', 'continuingDenial']) assert.ok(Number.isInteger(y[k]) && y[k] >= 0, `${e.id} FY${y.fiscalYear} ${k}`);
    const latest = latestYear(sp);
    assert.ok(latest && !latest.partial, `${e.id}: latest year must be complete`);
  }
});

test('unmatched employers say why', () => {
  for (const e of emps.filter(x => !x.sponsorship?.verified)) assert.ok(e.sponsorship?.note, e.id);
});

test('approval rate and labels', () => {
  assert.equal(approvalRate({ initialApproval: 97, initialDenial: 3 }), 97);
  assert.equal(approvalRate({ initialApproval: 0, initialDenial: 0 }), null);
  assert.equal(approvalsLabel({ initialApproval: 0, initialDenial: 0 }), 'No new petitions decided');
});

test('sorting by new approvals puts unmatched employers last', () => {
  const sp = (n, p = false) => ({ verified: true, latestCompleteYear: 2022, years: [{ fiscalYear: 2022, initialApproval: n, initialDenial: 0, continuingApproval: 1, continuingDenial: 0, partial: p }] });
  const list = [{ name: 'B', sponsorship: sp(5) }, { name: 'A', sponsorship: { verified: false } }, { name: 'C', sponsorship: sp(50) }];
  assert.deepEqual(sortEmployers(list, 'new').map(e => e.name), ['C', 'B', 'A']);
  assert.deepEqual(sortEmployers(list, 'name').map(e => e.name), ['A', 'B', 'C']);
  assert.deepEqual(trendYears({ verified: true, years: [{ fiscalYear: 2023 }, { fiscalYear: 2021 }] }).map(y => y.fiscalYear), [2021, 2023]);
});
