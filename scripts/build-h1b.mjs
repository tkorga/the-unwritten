// Adds official H-1B approval counts to data/employers.json from USCIS H-1B Employer Data Hub files.
//
// Usage:
//   node scripts/build-h1b.mjs <folder with CSV files> [--partial=2023] [--checked=YYYY-MM-DD]
//
// The folder holds USCIS exports named like h1b_datahubexport-2022.csv (columns: Fiscal Year, Employer,
// Initial Approval, Initial Denial, Continuing Approval, Continuing Denial, ...). Download them in a browser:
// USCIS blocks automated downloads. Which filing names count for each employer is set by hand in
// data/h1b-name-map.json. Years given with --partial are shown but never used as the "latest" year.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const folder = args.find(a => !a.startsWith('--'));
if (!folder) { console.error('Usage: node scripts/build-h1b.mjs <folder> [--partial=2023] [--checked=YYYY-MM-DD]'); process.exit(1); }
const opt = name => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const partial = new Set((opt('partial') || '').split(',').filter(Boolean).map(Number));
const checked = opt('checked') || new Date().toISOString().slice(0, 10);
const HUB = 'https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub';

// Minimal CSV parser: quoted fields, doubled quotes, commas inside quotes.
function parseCSV(text) {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.length > 1);
}

const map = JSON.parse(readFileSync(new URL('../data/h1b-name-map.json', import.meta.url))).employers;
const empPath = new URL('../data/employers.json', import.meta.url);
const emps = JSON.parse(readFileSync(empPath));

// totals[name][year] = { initialApproval, initialDenial, continuingApproval, continuingDenial }
const totals = new Map();
const years = [];
for (const file of readdirSync(folder).filter(f => /\.csv$/i.test(f)).sort()) {
  const [header, ...rows] = parseCSV(readFileSync(join(folder, file), 'utf8').replace(/^﻿/, ''));
  const col = n => header.indexOf(n);
  const idx = { fy: col('Fiscal Year'), name: col('Employer'), ia: col('Initial Approval'), id: col('Initial Denial'), ca: col('Continuing Approval'), cd: col('Continuing Denial') };
  if (Object.values(idx).some(i => i < 0)) { console.error(`${file}: unexpected columns ${header.join(', ')}`); process.exit(1); }
  for (const r of rows) {
    const fy = Number(r[idx.fy]); if (!fy) continue;
    if (!years.includes(fy)) years.push(fy);
    const name = r[idx.name].trim(); if (!name) continue;
    if (!totals.has(name)) totals.set(name, {});
    const t = totals.get(name)[fy] ||= { initialApproval: 0, initialDenial: 0, continuingApproval: 0, continuingDenial: 0 };
    t.initialApproval += Number(r[idx.ia]) || 0; t.initialDenial += Number(r[idx.id]) || 0;
    t.continuingApproval += Number(r[idx.ca]) || 0; t.continuingDenial += Number(r[idx.cd]) || 0;
  }
}
years.sort((a, b) => a - b);
const complete = years.filter(y => !partial.has(y));
const latest = complete.at(-1) ?? null;

let matched = 0;
for (const e of emps.items) {
  const m = map[e.id];
  if (!m) { console.error(`No entry in h1b-name-map.json for ${e.id}`); process.exit(1); }
  const found = m.names.filter(n => totals.has(n));
  const missing = m.names.filter(n => !totals.has(n));
  if (missing.length) console.warn(`${e.name}: names not in these files: ${missing.join('; ')}`);
  const perYear = years.map(fy => {
    const sum = { fiscalYear: fy, initialApproval: 0, initialDenial: 0, continuingApproval: 0, continuingDenial: 0, partial: partial.has(fy) };
    for (const n of found) { const t = totals.get(n)[fy]; if (t) for (const k of ['initialApproval', 'initialDenial', 'continuingApproval', 'continuingDenial']) sum[k] += t[k]; }
    return sum;
  });
  if (found.length) {
    matched++;
    e.sponsorship = {
      summary: 'Has sponsored H-1B workers', source: 'USCIS H-1B Employer Data Hub', sourceUrl: HUB, via: null,
      verified: true, checked, matchedNames: found, latestCompleteYear: latest, years: perYear,
      capExempt: !!m.capExempt, note: m.note || null,
    };
  } else {
    e.sponsorship = { ...(e.sponsorship || {}), verified: false, checked, matchedNames: [], years: [], latestCompleteYear: null, capExempt: !!m.capExempt, note: m.note || 'No matching filing name found in the USCIS files.' };
  }
}
emps.updated = checked;
writeFileSync(empPath, JSON.stringify(emps, null, 1) + '\n');
console.log(`Fiscal years: ${years.join(', ')}${partial.size ? ` (partial: ${[...partial].join(', ')})` : ''}. Latest complete: ${latest}. Matched ${matched} of ${emps.items.length} employers.`);
