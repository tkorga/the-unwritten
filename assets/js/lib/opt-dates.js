// Pure date math for the OPT calculator. No DOM access, so it can be tested in Node.
// All dates are UTC midnight timestamps (milliseconds), which avoids daylight-saving shifts.
//
// Rules (USCIS, "Optional Practical Training (OPT) for F-1 Students"):
// - File Form I-765 up to 90 days before the program end date and no later than 60 days after it.
// - The requested start date must fall within the 60 days after the program end date.
// - Post-completion OPT lasts up to 12 months; up to 90 days of unemployment are allowed.
// - The 24-month STEM OPT extension can be filed in the 90 days before the OPT EAD expires;
//   total unemployment across OPT and STEM OPT is up to 150 days.

export const DAY = 86400000;

// "YYYY-MM-DD" -> UTC timestamp, or null when the input is empty or not a real calendar date.
export function parseISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) return null;
  return t;
}

export function toISODate(t) {
  return new Date(t).toISOString().slice(0, 10);
}

export function addDays(t, n) {
  return t + n * DAY;
}

// Adds calendar months. When the target month is shorter (Jan 31 + 1 month), it clamps to the
// last day of that month (Feb 28 or 29) instead of rolling into the next month.
export function addMonths(t, n) {
  const d = new Date(t);
  const day = d.getUTCDate();
  let r = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, day);
  if (new Date(r).getUTCDate() !== day) r = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0);
  return r;
}

export function daysBetween(a, b) {
  return Math.round((a - b) / DAY);
}

// Estimated OPT dates from a program end date.
// `start` is optional; when it is missing or outside the allowed window, the earliest start is used
// and `startOutOfRange` is true.
export function computeOptDates({ programEnd, requestedStart = null, stem = false }) {
  if (programEnd === null || programEnd === undefined) return null;
  const filingOpens = addDays(programEnd, -90);
  const filingCloses = addDays(programEnd, 60);
  const earliestStart = addDays(programEnd, 1);
  const latestStart = filingCloses;
  let start = requestedStart;
  let startOutOfRange = false;
  if (start === null || start === undefined) start = earliestStart;
  else if (start < earliestStart || start > latestStart) { startOutOfRange = true; start = earliestStart; }
  const optEnds = addDays(addMonths(start, 12), -1);
  const unemployment90 = addDays(start, 89);
  const result = { filingOpens, programEnd, filingCloses, earliestStart, latestStart, start, startOutOfRange, optEnds, unemployment90 };
  if (stem) {
    const stemStart = addDays(optEnds, 1);
    result.stemFilingOpens = addDays(optEnds, -90);
    result.stemFilingCloses = optEnds;
    result.stemStart = stemStart;
    result.stemEnds = addDays(addMonths(stemStart, 24), -1);
  }
  return result;
}
