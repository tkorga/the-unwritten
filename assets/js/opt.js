// OPT date calculator UI. The date math lives in lib/opt-dates.js.
import { DAY, parseISODate, toISODate, addDays, daysBetween, computeOptDates } from './lib/opt-dates.js';

export function init() {
  const endIn = document.getElementById('opt-end'), startIn = document.getElementById('opt-start'), stemIn = document.getElementById('opt-stem');
  const statusEl = document.getElementById('opt-status'), datesEl = document.getElementById('opt-dates'), trackEl = document.getElementById('opt-track'), exampleEl = document.getElementById('opt-example');
  const fmt = t => new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const plural = n => n === 1 ? '1 day' : n + ' days';
  // example: the next May 15 at least 30 days away
  let ex = Date.UTC(now.getFullYear(), 4, 15); if (ex < addDays(today, 30)) ex = Date.UTC(now.getFullYear() + 1, 4, 15);
  endIn.value = toISODate(ex);
  let touched = false;
  const row = (what, when, why, cls = '') => `<li class="${cls}"><span class="what">${what}</span><span class="when">${when}</span><span class="why">${why}</span></li>`;

  function render() {
    const stem = stemIn.checked;
    const r = computeOptDates({ programEnd: parseISODate(endIn.value), requestedStart: parseISODate(startIn.value), stem });
    if (!r) { statusEl.className = 'calc-status warn'; statusEl.textContent = 'Enter your program end date to see your dates.'; datesEl.innerHTML = ''; trackEl.innerHTML = ''; return; }
    const startErr = r.startOutOfRange ? `Your start date must be between ${fmt(r.earliestStart)} and ${fmt(r.latestStart)}. Showing dates for ${fmt(r.earliestStart)} instead.` : '';

    if (today < r.filingOpens) { statusEl.className = 'calc-status'; statusEl.textContent = `Your OPT filing window opens in ${plural(daysBetween(r.filingOpens, today))}, on ${fmt(r.filingOpens)}.`; }
    else if (today <= r.filingCloses) { statusEl.className = 'calc-status'; statusEl.textContent = `Your OPT filing window is open now. You have ${plural(daysBetween(r.filingCloses, today))} left to file, until ${fmt(r.filingCloses)}.`; }
    else { statusEl.className = 'calc-status warn'; statusEl.textContent = 'The OPT filing window for this program end date has closed. Talk to your DSO about your options.'; }

    let html = '';
    html += row('1. Filing window opens', fmt(r.filingOpens), 'The earliest you can file Form I-765, 90 days before your program end date.', 'key');
    html += row('2. Program end date', fmt(r.programEnd), 'From your I-20. Your 60-day grace period starts the next day.');
    html += row('3. Last day to file', fmt(r.filingCloses), 'USCIS must receive your application within 60 days after your program end date.', 'key');
    html += row('4. OPT start date', fmt(r.start), startErr || 'You choose a start date within the 60 days after your program end date. You cannot work until your EAD card is approved and this date has arrived.', startErr ? 'err' : '');
    html += row('5. OPT ends', fmt(r.optEnds), 'Up to 12 months of OPT from your start date.');
    html += row('6. 90-day unemployment limit', fmt(r.unemployment90), 'You may be unemployed for up to 90 days in total during OPT. With no job from your start date, you would reach the limit on this date.');
    if (stem) {
      html += row('7. STEM OPT filing window', `${fmt(r.stemFilingOpens)} to ${fmt(r.stemFilingCloses)}`, 'File for the 24-month STEM OPT extension in the 90 days before your OPT ends. Your employer must use E-Verify, and you both sign a Form I-983 training plan.', 'key');
      html += row('8. STEM OPT ends', fmt(r.stemEnds), '24 more months. Your total unemployment allowance becomes 150 days across OPT and STEM OPT.');
    }
    datesEl.innerHTML = html;

    const t0 = r.filingOpens, t1 = stem ? r.stemEnds : r.optEnds, span = t1 - t0;
    const seg = (cls, a, b) => `<span class="${cls}" style="left:${((a - t0) / span * 100).toFixed(2)}%; width:${(Math.max(b - a, DAY) / span * 100).toFixed(2)}%"></span>`;
    trackEl.innerHTML = seg('t-file', r.filingOpens, r.filingCloses) + seg('t-start', r.earliestStart, r.latestStart) + seg('t-opt', r.start, r.optEnds) + (stem ? seg('t-stem', r.stemStart, r.stemEnds) : '') + (today >= t0 && today <= t1 ? seg('t-today', today, today) : '');
    exampleEl.hidden = touched;
    try { localStorage.setItem('ue-opt', JSON.stringify({ end: endIn.value, start: startIn.value, stem, touched })); } catch (e) {}
  }

  try { const sv = JSON.parse(localStorage.getItem('ue-opt') || 'null'); if (sv && sv.touched) { endIn.value = sv.end || endIn.value; startIn.value = sv.start || ''; stemIn.checked = sv.stem !== false; touched = true; } } catch (e) {}
  [endIn, startIn, stemIn].forEach(el => el.addEventListener('input', () => { touched = true; render(); }));
  stemIn.addEventListener('change', () => { touched = true; render(); });
  document.getElementById('optForm').addEventListener('submit', e => e.preventDefault());
  render();
}
