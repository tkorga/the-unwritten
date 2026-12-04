// OPT date calculator UI. The date math and rule sources live in lib/opt-dates.js.
import { DAY, RULES_REVIEWED, RULE_SOURCES, parseISODate, toISODate, addDays, daysBetween, computeOptPlan } from './lib/opt-dates.js';

const KEY = 'ue-opt-v2';
const fmt = t => new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const fmtShort = iso => { const t = parseISODate(iso); return t === null ? '' : new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }); };
const esc = v => String(v ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function init() {
  const $ = id => document.getElementById(id);
  const inputs = { end: $('opt-end'), dso: $('opt-dso'), start: $('opt-start'), eadStart: $('opt-ead-start'), eadEnd: $('opt-ead-end'), stemDso: $('opt-stem-dso') };
  const stemIn = $('opt-stem'), stemDsoWrap = $('opt-stem-dso-wrap');
  const statusEl = $('opt-status'), issuesEl = $('opt-issues'), datesEl = $('opt-dates'), trackEl = $('opt-track'), exampleEl = $('opt-example');
  const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const plural = n => n === 1 ? '1 day' : `${n} days`;

  $('opt-reviewed').textContent = fmtShort(RULES_REVIEWED);
  $('opt-sources').innerHTML = RULE_SOURCES.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>${s.updated ? ` (page updated ${esc(fmtShort(s.updated))})` : ''}</li>`).join('');

  // example: the next May 15 at least 30 days away
  const setExample = () => {
    let ex = Date.UTC(now.getFullYear(), 4, 15); if (ex < addDays(today, 30)) ex = Date.UTC(now.getFullYear() + 1, 4, 15);
    inputs.end.value = toISODate(ex);
  };
  setExample();
  let touched = false;

  const tag = (kind) => ({ est: '<span class="tag est">Estimate</span>', act: '<span class="tag act">From your EAD</span>', dl: '<span class="tag dl">Deadline</span>', chk: '<span class="tag chk">Confirm with DSO</span>' }[kind] || '');
  const row = (what, when, why, kinds = [], cls = '') => `<li class="${cls}"><span class="what">${what}${kinds.map(tag).join('')}</span><span class="when">${when}</span><span class="why">${why}</span></li>`;

  function render() {
    const v = Object.fromEntries(Object.entries(inputs).map(([k, el]) => [k, parseISODate(el.value)]));
    // a typed but impossible date (browsers usually prevent these) is flagged on the field
    Object.entries(inputs).forEach(([k, el]) => el.setAttribute('aria-invalid', String(!!el.value && v[k] === null)));
    const stem = stemIn.checked;
    stemDsoWrap.hidden = !stem;
    const r = computeOptPlan({ programEnd: v.end, requestedStart: v.start, dsoRecommendation: v.dso, eadStart: v.eadStart, eadEnd: v.eadEnd, stem, stemDsoRecommendation: stem ? v.stemDso : null });
    exampleEl.hidden = touched;
    if (!r) {
      statusEl.className = 'calc-status warn'; statusEl.textContent = 'Enter your program end date to see your dates.';
      issuesEl.innerHTML = datesEl.innerHTML = trackEl.innerHTML = ''; save(); return;
    }
    Object.entries({ dso: 'dso', start: 'start', ead: 'eadEnd', stemDso: 'stemDso' }).forEach(([field, input]) => {
      if (r.issues.some(i => i.field === field && i.level === 'error')) inputs[input].setAttribute('aria-invalid', 'true');
    });
    issuesEl.innerHTML = r.issues.map(i => `<li class="${i.level}">${esc(i.text)}</li>`).join('');

    if (today < r.filingOpens) { statusEl.className = 'calc-status'; statusEl.textContent = `Your OPT filing window opens in ${plural(daysBetween(r.filingOpens, today))}, on ${fmt(r.filingOpens)}.`; }
    else if (today <= r.filingCloses) { statusEl.className = 'calc-status'; statusEl.textContent = `Your OPT filing window is open. You have ${plural(daysBetween(r.filingCloses, today))} left to file, until ${fmt(r.filingCloses)}.`; }
    else if (r.basis === 'actual') { statusEl.className = 'calc-status'; statusEl.textContent = `Your OPT runs from ${fmt(r.optStart)} to ${fmt(r.optEnds)}, from your EAD card.`; }
    else { statusEl.className = 'calc-status warn'; statusEl.textContent = 'The OPT filing window for this program end date has closed. Talk to your DSO about your options.'; }

    const optKind = r.basis === 'actual' ? 'act' : 'est';
    let n = 0; const num = () => `${++n}. `;
    let html = '';
    html += row(`${num()}Filing window opens`, fmt(r.filingOpens), v.dso !== null && r.filingOpens === v.dso ? 'Your DSO’s recommendation date. You can’t file before the recommendation is in SEVIS.' : 'The earliest you can file Form I-765, 90 days before your program end date. Your DSO must recommend OPT first.', ['dl']);
    html += row(`${num()}Program end date`, fmt(r.programEnd), 'From your I-20.');
    html += row(`${num()}Last day to file`, fmt(r.filingCloses), r.filingClosesBy === 'dso' ? 'USCIS must receive your application within 30 days after your DSO’s recommendation. That comes before the 60-day limit after your program end date.' : `USCIS must receive your application within 60 days after your program end date${v.dso === null ? ', and within 30 days after your DSO’s recommendation. Add that date above to check both.' : '.'}`, ['dl'], 'key');
    if (r.basis !== 'actual') html += row(`${num()}Requested start date`, fmt(r.requestedStart), r.startOutOfRange ? 'Your requested date was outside the allowed range, so this shows the earliest start.' : `Choose a date between ${fmt(r.earliestStart)} and ${fmt(r.latestStart)}. You can’t work until your EAD is approved and this date has arrived.`, ['est', 'chk'], r.startOutOfRange ? 'err' : '');
    html += row(`${num()}OPT starts`, fmt(r.optStart), r.basis === 'actual' ? 'The “valid from” date on your EAD card.' : 'Estimated. USCIS sets the real date on your EAD card.', [optKind]);
    html += row(`${num()}OPT ends`, fmt(r.optEnds), r.basis === 'actual' ? 'The expiration date on your EAD card.' : 'Up to 12 months after the start date. Estimated until you have your EAD.', [optKind], 'key');
    html += row(`${num()}90-day unemployment limit`, fmt(r.unemployment90), 'You may be unemployed for up to 90 days in total during OPT. With no job from your OPT start, this is the day you would reach the limit.', [optKind]);
    if (r.stem) {
      html += row(`${num()}STEM OPT filing window`, `${fmt(r.stemFilingOpens)} to ${fmt(r.stemFilingCloses)}`, r.stemFilingClosesBy === 'dso' ? 'File within 60 days after your DSO’s STEM OPT recommendation, and before your OPT ends.' : 'Up to 90 days before your OPT ends, and within 60 days after your DSO’s STEM OPT recommendation. Your employer must use E-Verify, and you both sign a Form I-983 training plan.', ['dl', optKind], 'key');
      html += row(`${num()}If your STEM application is pending`, fmt(r.autoExtensionEnds), 'If you file on time and your OPT ends while USCIS is deciding, your work authorization is automatically extended for up to 180 days, until USCIS decides.', [optKind]);
      html += row(`${num()}STEM OPT ends`, fmt(r.stemEnds), '24 months after OPT ends. Your total unemployment allowance becomes 150 days across OPT and STEM OPT.', ['est']);
      html += row(`${num()}Grace period ends`, fmt(r.stemGraceEnds), '60 days after STEM OPT ends, to leave the U.S., change status or start a new program.', ['est', 'chk']);
    } else {
      html += row(`${num()}Grace period ends`, fmt(r.graceEnds), '60 days after OPT ends, to leave the U.S., change status or start a new program.', [optKind, 'chk']);
    }
    datesEl.innerHTML = html;

    const t0 = r.filingOpens, t1 = r.stem ? r.stemEnds : r.optEnds, span = Math.max(t1 - t0, DAY);
    const seg = (cls, a, b) => `<span class="${cls}" style="left:${((a - t0) / span * 100).toFixed(2)}%; width:${(Math.max(b - a, DAY) / span * 100).toFixed(2)}%"></span>`;
    trackEl.innerHTML = seg('t-file', r.filingOpens, r.filingCloses) + (r.basis !== 'actual' ? seg('t-start', r.earliestStart, r.latestStart) : '') + seg('t-opt', r.optStart, r.optEnds) + (r.stem ? seg('t-stem', r.stemStart, r.stemEnds) : '') + (today >= t0 && today <= t1 ? seg('t-today', today, today) : '');
    save();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(Object.entries(inputs).map(([k, el]) => [k, el.value])), stem: stemIn.checked, touched })); } catch (e) {}
  }
  try {
    const sv = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (sv && sv.touched) { Object.entries(inputs).forEach(([k, el]) => { if (typeof sv[k] === 'string') el.value = sv[k]; }); stemIn.checked = sv.stem !== false; touched = true; }
    localStorage.removeItem('ue-opt'); // the earlier version's key
  } catch (e) {}

  [...Object.values(inputs), stemIn].forEach(el => { el.addEventListener('input', () => { touched = true; render(); }); el.addEventListener('change', () => { touched = true; render(); }); });
  $('opt-reset').addEventListener('click', () => {
    Object.values(inputs).forEach(el => { el.value = ''; }); stemIn.checked = true; touched = false; setExample();
    try { localStorage.removeItem(KEY); } catch (e) {}
    render(); inputs.end.focus();
  });
  $('optForm').addEventListener('submit', e => e.preventDefault());
  render();
}
