// Deadline helpers: which confirmed deadlines are coming up, and calendar files (.ics) for them.
// Pure functions, tested in Node. Only confirmed deadlines are used; past-cycle dates never are.

const DAY = 86400000;

// "YYYY-MM-DD" -> UTC midnight timestamp, or null.
export function parseDay(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  return back.getUTCFullYear() === y && back.getUTCMonth() === m - 1 && back.getUTCDate() === d ? t : null;
}

// Today in the viewer's own calendar, as a UTC midnight timestamp.
export function localToday(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

// The confirmed deadline of a listing, or null.
export function confirmedDeadline(o) {
  return o?.deadline?.confirmed ? parseDay(o.deadline.date) : null;
}

export function daysLeft(deadline, today) {
  return Math.round((deadline - today) / DAY);
}

// "Closes today", "Closes tomorrow", "Closes in 5 days", "Deadline passed".
export function daysLeftLabel(n) {
  if (n < 0) return 'Deadline passed';
  if (n === 0) return 'Closes today';
  if (n === 1) return 'Closes tomorrow';
  return `Closes in ${n} days`;
}

// Current listings whose confirmed deadline falls within `withinDays` from today (today included), soonest first.
export function closingSoon(items, today, withinDays = 30) {
  return items
    .filter(o => o.status !== 'archived' && o.status !== 'closed' && o.eligibility?.status !== 'not-eligible')
    .map(o => ({ o, d: confirmedDeadline(o) }))
    .filter(x => x.d !== null && x.d >= today && daysLeft(x.d, today) <= withinDays)
    .sort((a, b) => a.d - b.d || a.o.title.localeCompare(b.o.title))
    .map(x => ({ listing: x.o, deadline: x.d, daysLeft: daysLeft(x.d, today) }));
}

// ---- iCalendar (RFC 5545) ----

// Escapes text values: backslash, semicolon, comma and newlines.
export function icsEscape(text) {
  return String(text ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

// Folds a content line to at most 75 octets per line, continuing with a leading space.
export function icsFold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = [];
  let cur = '', curLen = 0, limit = 75;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    if (curLen + len > limit) { out.push(cur); cur = ''; curLen = 0; limit = 74; }
    cur += ch; curLen += len;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const ymd = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const stamp = now => now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/**
 * Builds an all-day calendar event on `date` (YYYY-MM-DD) with reminders `reminderDays` before (default a week and a day).
 * Returns the .ics file text, or null for an invalid date.
 */
export function buildICS({ uid, title, description = '', url = '', date, reminderDays = [7, 1], now = new Date() }) {
  const day = parseDay(date);
  if (day === null) return null;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Unwritten Careers//Deadline reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${icsEscape(uid)}@the-unwritten-careers`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART;VALUE=DATE:${ymd(day)}`,
    `DTEND;VALUE=DATE:${ymd(day + DAY)}`,
    `SUMMARY:${icsEscape(title)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    ...(url ? [`URL:${url}`] : []),
    'TRANSP:TRANSPARENT',
    ...reminderDays.flatMap(n => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(`${n === 1 ? 'Tomorrow' : `In ${n} days`}: ${title}`)}`, `TRIGGER:-P${n}D`, 'END:VALARM']),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

// Calendar event details for a listing's confirmed deadline.
export function deadlineEvent(o, checkedLabel = '') {
  const date = o?.deadline?.confirmed ? o.deadline.date : null;
  if (!date) return null;
  return {
    uid: `${o.id}-${date}`,
    title: `Deadline: ${o.title} (${o.organization})`,
    description: `Application deadline stated on the official page${checkedLabel ? `, checked ${checkedLabel}` : ''}. Confirm the date and time zone before you apply: ${o.applicationUrl}\n\nSaved from The Unwritten Careers.`,
    url: o.applicationUrl,
    date,
  };
}

// A short, safe file name such as "deadline-mit-summer-research-program.ics".
export function icsFileName(o) {
  return `deadline-${String(o.title || 'program').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'program'}.ics`;
}
