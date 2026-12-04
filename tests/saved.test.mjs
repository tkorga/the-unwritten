// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, emptyState, save, remove, toggle, update, isSaved, joinSaved, sortRows, countByStatus, createStore, STORAGE_KEY, NOTES_MAX } from '../assets/js/lib/saved.js';

const T1 = new Date('2026-12-03T10:00:00Z'), T2 = new Date('2026-12-04T10:00:00Z');

test('save, toggle and remove', () => {
  let s = emptyState();
  s = save(s, 'a', T1);
  assert.ok(isSaved(s, 'a'));
  assert.equal(s.items.a.status, 'interested');
  assert.equal(save(s, 'a', T2), s, 'saving twice changes nothing');
  s = toggle(s, 'a');
  assert.equal(isSaved(s, 'a'), false);
  s = toggle(s, 'b', T1);
  assert.ok(isSaved(s, 'b'));
  assert.equal(remove(s, 'missing'), s);
});

test('update accepts valid values and ignores invalid ones', () => {
  let s = save(emptyState(), 'a', T1);
  s = update(s, 'a', { status: 'applied', deadline: '2027-01-15', notes: 'Sent résumé' }, T2);
  assert.deepEqual([s.items.a.status, s.items.a.deadline, s.items.a.notes], ['applied', '2027-01-15', 'Sent résumé']);
  assert.equal(s.items.a.updatedAt, T2.toISOString());
  s = update(s, 'a', { status: 'hired', deadline: '15/01/2027' });
  assert.deepEqual([s.items.a.status, s.items.a.deadline], ['applied', '2027-01-15']);
  s = update(s, 'a', { deadline: '' });
  assert.equal(s.items.a.deadline, '');
  s = update(s, 'a', { notes: 'x'.repeat(NOTES_MAX + 50) });
  assert.equal(s.items.a.notes.length, NOTES_MAX);
  assert.equal(update(s, 'missing', { status: 'applied' }), s);
});

test('normalize repairs bad stored data', () => {
  const s = normalize({ items: { a: { status: 'nope', deadline: 'soon', notes: 5 }, b: null, '': { status: 'applied' } } });
  assert.deepEqual(Object.keys(s.items), ['a']);
  assert.deepEqual([s.items.a.status, s.items.a.deadline, s.items.a.notes], ['interested', '', '']);
  assert.deepEqual(normalize(null), emptyState());
  assert.deepEqual(normalize('garbage'), emptyState());
});

test('joinSaved marks listings that are no longer in the data', () => {
  const s = save(save(emptyState(), 'a', T1), 'gone', T1);
  const rows = joinSaved(s, [{ id: 'a', title: 'A' }]);
  assert.equal(rows.find(r => r.id === 'a').listing.title, 'A');
  assert.equal(rows.find(r => r.id === 'gone').listing, null);
});

test('sortRows puts the soonest personal deadline first and undated last', () => {
  let s = emptyState();
  s = save(s, 'late', T1); s = update(s, 'late', { deadline: '2027-03-01' });
  s = save(s, 'none', T2);
  s = save(s, 'soon', T1); s = update(s, 'soon', { deadline: '2027-01-10' });
  assert.deepEqual(sortRows(joinSaved(s, [])).map(r => r.id), ['soon', 'late', 'none']);
  assert.equal(sortRows(joinSaved(s, []), 'saved')[0].id, 'none');
});

test('countByStatus', () => {
  let s = save(save(emptyState(), 'a', T1), 'b', T1);
  s = update(s, 'b', { status: 'offer' });
  const c = countByStatus(s);
  assert.equal(c.interested, 1); assert.equal(c.offer, 1); assert.equal(c.applied, 0);
});

test('store persists to storage and survives a reload', () => {
  const mem = new Map();
  const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const a = createStore(storage);
  let calls = 0; a.subscribe(() => calls++);
  a.toggle('x'); a.update('x', { status: 'preparing' });
  assert.equal(calls, 2);
  const b = createStore(storage);
  assert.equal(b.get().items.x.status, 'preparing');
  assert.ok(JSON.parse(mem.get(STORAGE_KEY)).items.x);
});

test('store keeps working in memory when storage throws', () => {
  const storage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  const s = createStore(storage);
  s.toggle('x');
  assert.ok(isSaved(s.get(), 'x'));
  assert.equal(s.available(), false);
});
