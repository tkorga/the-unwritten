// Pure date math for the OPT calculator. No DOM access, so it can be tested in Node.
// All dates are UTC midnight timestamps (milliseconds), which avoids daylight-saving shifts.
//
// Rules, reviewed Dec 3, 2026 (see RULE_SOURCES):
// - USCIS: file Form I-765 for post-completion OPT up to 90 days before the program end date and
//   no later than 60 days after it, and within 30 days after the DSO enters the OPT recommendation.
// - USCIS: up to 12 months of OPT. OPT can't start before the EAD is approved and received.
// - USCIS: STEM OPT extension: file up to 90 days before the OPT EAD expires, within 60 days of the
//   DSO's STEM OPT recommendation; 24 months; 150 days of total unemployment (90 on initial OPT).
//   A timely STEM application extends work authorization by up to 180 days while it is pending.
// - DHS Study in the States: no STEM OPT application during the 60-day grace period after OPT.
// - Federal regulations (8 CFR 214.2(f)), not stated on the USCIS pages: the requested start date
//   falls within the 60 days after the program end date; a 60-day grace period follows OPT.
//   The UI flags these two as "confirm with your DSO".

export const DAY = 86400000;
export const RULES_REVIEWED = '2026-12-03';
export const RULE_SOURCES = [
  { name: 'USCIS: Optional Practical Training (OPT) for F-1 Students', url: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students', updated: '2024-11-25' },
  { name: 'USCIS: OPT Extension for STEM Students (STEM OPT)', url: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-extension-for-stem-students-stem-opt', updated: '2026-01-30' },
  { name: 'DHS Study in the States: STEM OPT Extension Overview', url: 'https://studyinthestates.dhs.gov/17-month-opt-stem-extension', updated: '2025-04-28' },
  { name: 'Code of Federal Regulations: 8 CFR 214.2(f), F-1 students', url: 'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2', updated: null },
];

// "YYYY-MM-DD" -> UTC timestamp, or null when the input is empty or not a real calendar date.
export function parseISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) return null;
  return t;
}

export const toISODate = t => new Date(t).toISOString().slice(0, 10);
export const addDays = (t, n) => t + n * DAY;
export const daysBetween = (a, b) => Math.round((a - b) / DAY);

// Adds calendar months. When the target month is shorter (Jan 31 + 1 month), it clamps to the
// last day of that month (Feb 28 or 29) instead of rolling into the next month.
export function addMonths(t, n) {
  const d = new Date(t);
  const day = d.getUTCDate();
  let r = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, day);
  if (new Date(r).getUTCDate() !== day) r = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0);
  return r;
}

const minDate = (...ts) => Math.min(...ts.filter(t => t !== null && t !== undefined));
const maxDate = (...ts) => Math.max(...ts.filter(t => t !== null && t !== undefined));

/**
 * Works out OPT and STEM OPT dates.
 * Inputs are UTC timestamps or null. Only programEnd is required.
 * Returns null without a program end date. Otherwise every date, which limit set each deadline,
 * whether OPT dates are estimated or come from the student's EAD, and a list of problems.
 */
export function computeOptPlan({ programEnd, requestedStart = null, dsoRecommendation = null, eadStart = null, eadEnd = null, stem = false, stemDsoRecommendation = null }) {
  if (programEnd === null || programEnd === undefined) return null;
  const issues = [];

  // Filing window for post-completion OPT
  const filingOpens = maxDate(addDays(programEnd, -90), dsoRecommendation);
  const byProgramEnd = addDays(programEnd, 60);
  const byDso = dsoRecommendation !== null ? addDays(dsoRecommendation, 30) : null;
  const filingCloses = minDate(byProgramEnd, byDso);
  const filingClosesBy = byDso !== null && byDso < byProgramEnd ? 'dso' : 'program-end';
  if (dsoRecommendation !== null && dsoRecommendation > byProgramEnd) issues.push({ field: 'dso', level: 'error', text: 'The DSO recommendation date is after the last day to file, 60 days after your program end date.' });
  else if (filingOpens > filingCloses) issues.push({ field: 'dso', level: 'error', text: 'With these dates there is no day on which you could file. Check the dates with your DSO.' });

  // Start date: requested, or the earliest allowed
  const earliestStart = addDays(programEnd, 1);
  const latestStart = byProgramEnd;
  let start = requestedStart;
  let startOutOfRange = false;
  if (start === null) start = earliestStart;
  else if (start < earliestStart || start > latestStart) { startOutOfRange = true; start = earliestStart; issues.push({ field: 'start', level: 'warn', text: 'The requested start date is outside the 60 days after your program end date. Showing the earliest start instead.' }); }

  // Actual EAD dates replace the estimate when both are valid
  let basis = 'estimated';
  let optStart = start;
  let optEnds = addDays(addMonths(start, 12), -1);
  const eadGiven = eadStart !== null || eadEnd !== null;
  if (eadGiven) {
    if (eadStart === null || eadEnd === null) issues.push({ field: 'ead', level: 'warn', text: 'Enter both dates from your EAD card to use them. Showing estimates for now.' });
    else if (eadEnd <= eadStart) issues.push({ field: 'ead', level: 'error', text: 'The EAD end date must be after its start date. Showing estimates for now.' });
    else if (daysBetween(eadEnd, eadStart) > 366) issues.push({ field: 'ead', level: 'error', text: 'Post-completion OPT lasts up to 12 months, but these EAD dates are longer. Check the card. Showing estimates for now.' });
    else {
      basis = 'actual'; optStart = eadStart; optEnds = eadEnd;
      if (eadStart <= programEnd) issues.push({ field: 'ead', level: 'warn', text: 'The EAD starts on or before your program end date, which looks like pre-completion OPT. This calculator covers post-completion OPT.' });
    }
  }

  const result = {
    programEnd, filingOpens, filingCloses, filingClosesBy, earliestStart, latestStart,
    requestedStart: start, startOutOfRange, basis, optStart, optEnds,
    unemployment90: addDays(optStart, 89),
    graceEnds: addDays(optEnds, 60),
    stem: false, issues,
  };

  if (stem) {
    const stemByDso = stemDsoRecommendation !== null ? addDays(stemDsoRecommendation, 60) : null;
    const stemFilingOpens = maxDate(addDays(optEnds, -90), stemDsoRecommendation);
    const stemFilingCloses = minDate(optEnds, stemByDso);
    if (stemDsoRecommendation !== null && stemDsoRecommendation > optEnds) issues.push({ field: 'stemDso', level: 'error', text: 'The STEM OPT recommendation date is after your OPT ends. STEM OPT can’t be filed during the grace period.' });
    else if (stemFilingOpens > stemFilingCloses) issues.push({ field: 'stemDso', level: 'error', text: 'With these dates there is no day on which you could file for STEM OPT. Check with your DSO.' });
    const stemStart = addDays(optEnds, 1);
    const stemEnds = addDays(addMonths(stemStart, 24), -1);
    Object.assign(result, {
      stem: true, stemFilingOpens, stemFilingCloses,
      stemFilingClosesBy: stemByDso !== null && stemByDso < optEnds ? 'dso' : 'opt-end',
      stemStart, stemEnds,
      autoExtensionEnds: addDays(optEnds, 180),
      stemGraceEnds: addDays(stemEnds, 60),
    });
  }
  return result;
}
