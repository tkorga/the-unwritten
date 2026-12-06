// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDay, localToday, closingSoon, daysLeft, daysLeftLabel, buildICS, icsEscape, icsFold, deadlineEvent, icsFileName } from '../assets/js/lib/deadlines.js';

const day = s => parseDay(s);
const L = (id, date, extra = {}) => ({ id, title: id, organization: 'Org', applicationUrl: 'https://example.org/apply', status: 'recurring', eligibility: { status: 'confirmed' }, deadline: { date, confirmed: !!date }, ...extra });

test('closingSoon keeps confirmed deadlines within the window, soonest first', () => {
  const today = day('2026-12-05');
  const items = [
    L('later', '2027-01-03'), L('soon', '2026-12-07'), L('today', '2026-12-05'),
    L('past', '2026-12-04'), L('far', '2027-02-01'), L('none', null),
    L('archived', '2026-12-10', { status: 'archived' }), L('closed', '2026-12-10', { status: 'closed' }),
    L('restricted', '2026-12-10', { eligibility: { status: 'not-eligible' } }),
    { ...L('pastcycle', null), deadline: { date: null, confirmed: false, lastListed: 'Dec 8' } },
  ];
  const r = closingSoon(items, today, 30);
  assert.deepEqual(r.map(x => x.listing.id), ['today', 'soon', 'later']);
  assert.deepEqual(r.map(x => x.daysLeft), [0, 2, 29]);
});

test('the window boundary is inclusive', () => {
  const today = day('2026-12-05');
  assert.equal(closingSoon([L('edge', '2027-01-04')], today, 30).length, 1);
  assert.equal(closingSoon([L('over', '2027-01-05')], today, 30).length, 0);
});

test('labels', () => {
  assert.equal(daysLeftLabel(0), 'Closes today');
  assert.equal(daysLeftLabel(1), 'Closes tomorrow');
  assert.equal(daysLeftLabel(12), 'Closes in 12 days');
  assert.equal(daysLeftLabel(-1), 'Deadline passed');
  assert.equal(daysLeft(day('2027-01-01'), day('2026-12-31')), 1);
});

test('localToday uses the viewer’s calendar date', () => {
  assert.equal(new Date(localToday(new Date(2026, 11, 5, 23, 30))).toISOString().slice(0, 10), '2026-12-05');
});

test('buildICS makes a valid all-day event with reminders', () => {
  const ics = buildICS({ uid: 'x-2027-01-30', title: 'Deadline: MIT, Biology; SURF', description: 'Line one\nLine two', url: 'https://example.org/a', date: '2027-01-30', now: new Date('2026-12-05T12:00:00Z') });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.match(ics, /DTSTART;VALUE=DATE:20270130\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270131\r\n/);
  assert.match(ics, /DTSTAMP:20261205T120000Z/);
  assert.match(ics, /SUMMARY:Deadline: MIT\\, Biology\\; SURF/);
  assert.match(ics, /DESCRIPTION:Line one\\nLine two/);
  assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 2);
  assert.match(ics, /TRIGGER:-P7D/); assert.match(ics, /TRIGGER:-P1D/);
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, `line too long: ${line}`);
});

test('buildICS handles month and year ends, and rejects bad dates', () => {
  assert.match(buildICS({ uid: 'a', title: 't', date: '2026-12-31' }), /DTEND;VALUE=DATE:20270101/);
  assert.match(buildICS({ uid: 'a', title: 't', date: '2028-02-28' }), /DTEND;VALUE=DATE:20280229/);
  assert.equal(buildICS({ uid: 'a', title: 't', date: '2027-02-30' }), null);
  assert.equal(buildICS({ uid: 'a', title: 't', date: 'soon' }), null);
});

test('escaping and folding', () => {
  assert.equal(icsEscape('a\\b;c,d\ne'), 'a\\\\b\\;c\\,d\\ne');
  const folded = icsFold('DESCRIPTION:' + 'é'.repeat(60));
  assert.ok(folded.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75));
  assert.equal(folded.replace(/\r\n /g, ''), 'DESCRIPTION:' + 'é'.repeat(60));
});

test('deadlineEvent only for confirmed deadlines', () => {
  assert.equal(deadlineEvent(L('none', null)), null);
  const e = deadlineEvent(L('MIT Summer', '2027-01-30'), 'Dec 4, 2026');
  assert.equal(e.date, '2027-01-30');
  assert.match(e.description, /checked Dec 4, 2026/);
  assert.equal(icsFileName({ title: 'MIT Summer Research Program (MSRP)!' }), 'deadline-mit-summer-research-program-msrp.ics');
});

test('every confirmed deadline in the data produces a calendar file', () => {
  const items = JSON.parse(readFileSync(new URL('../data/opportunities.json', import.meta.url))).items;
  const confirmed = items.filter(o => o.deadline?.confirmed);
  assert.ok(confirmed.length > 0);
  for (const o of confirmed) assert.ok(buildICS(deadlineEvent(o)), o.id);
});
