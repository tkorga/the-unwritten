// Saved opportunities and application tracker: pure functions over a plain state object,
// plus a small browser store. Everything stays in this browser's localStorage.
//
// State shape: { version: 1, items: { [opportunityId]: { savedAt, status, deadline, notes, updatedAt } } }

export const STORAGE_KEY = 'ue-saved-v1';
export const TRACKER_STATUSES = {
  interested: 'Interested',
  preparing: 'Preparing',
  applied: 'Applied',
  interviewing: 'Interviewing',
  offer: 'Offer received',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};
export const NOTES_MAX = 1000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export const emptyState = () => ({ version: 1, items: {} });

// Accepts anything read from storage and returns a valid state, dropping what doesn't fit.
export function normalize(raw) {
  const state = emptyState();
  const items = raw && typeof raw === 'object' && raw.items && typeof raw.items === 'object' ? raw.items : {};
  for (const [id, e] of Object.entries(items)) {
    if (typeof id !== 'string' || !id || !e || typeof e !== 'object') continue;
    state.items[id] = {
      savedAt: typeof e.savedAt === 'string' ? e.savedAt : new Date(0).toISOString(),
      status: TRACKER_STATUSES[e.status] ? e.status : 'interested',
      deadline: typeof e.deadline === 'string' && ISO.test(e.deadline) ? e.deadline : '',
      notes: typeof e.notes === 'string' ? e.notes.slice(0, NOTES_MAX) : '',
      updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : (typeof e.savedAt === 'string' ? e.savedAt : new Date(0).toISOString()),
    };
  }
  return state;
}

export const isSaved = (state, id) => Object.prototype.hasOwnProperty.call(state.items, id);

export function save(state, id, now = new Date()) {
  if (isSaved(state, id)) return state;
  const t = now.toISOString();
  return { ...state, items: { ...state.items, [id]: { savedAt: t, status: 'interested', deadline: '', notes: '', updatedAt: t } } };
}

export function remove(state, id) {
  if (!isSaved(state, id)) return state;
  const items = { ...state.items };
  delete items[id];
  return { ...state, items };
}

export const toggle = (state, id, now) => (isSaved(state, id) ? remove(state, id) : save(state, id, now));

// Updates status, deadline or notes. Invalid values are ignored rather than stored.
export function update(state, id, patch, now = new Date()) {
  if (!isSaved(state, id)) return state;
  const cur = state.items[id];
  const next = { ...cur };
  if ('status' in patch && TRACKER_STATUSES[patch.status]) next.status = patch.status;
  if ('deadline' in patch && (patch.deadline === '' || ISO.test(patch.deadline))) next.deadline = patch.deadline;
  if ('notes' in patch && typeof patch.notes === 'string') next.notes = patch.notes.slice(0, NOTES_MAX);
  next.updatedAt = now.toISOString();
  return { ...state, items: { ...state.items, [id]: next } };
}

// Joins saved entries with the listings. A listing that is no longer in the data comes back with `listing: null`.
export function joinSaved(state, listings) {
  const byId = new Map(listings.map(l => [l.id, l]));
  return Object.entries(state.items).map(([id, entry]) => ({ id, entry, listing: byId.get(id) || null }));
}

// Sorts tracker rows: by the student's own deadline (soonest first, none last), or by when they were saved.
export function sortRows(rows, by = 'deadline') {
  const copy = [...rows];
  if (by === 'saved') return copy.sort((a, b) => b.entry.savedAt.localeCompare(a.entry.savedAt));
  return copy.sort((a, b) => (a.entry.deadline || '9999').localeCompare(b.entry.deadline || '9999') || b.entry.savedAt.localeCompare(a.entry.savedAt));
}

export function countByStatus(state) {
  const c = Object.fromEntries(Object.keys(TRACKER_STATUSES).map(k => [k, 0]));
  for (const e of Object.values(state.items)) c[e.status]++;
  return c;
}

// Browser store: one shared state for the whole page, with change listeners.
export function createStore(storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  let state = emptyState();
  let available = true;
  try { state = normalize(JSON.parse(storage?.getItem(STORAGE_KEY) || 'null')); } catch (e) { available = false; }
  const listeners = new Set();
  const commit = next => {
    state = next;
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(state)); available = true; } catch (e) { available = false; }
    listeners.forEach(fn => fn(state));
  };
  return {
    get: () => state,
    available: () => available && !!storage,
    toggle: id => commit(toggle(state, id)),
    remove: id => commit(remove(state, id)),
    update: (id, patch) => commit(update(state, id, patch)),
    clear: () => commit(emptyState()),
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

export const store = createStore();
