# Data verification plan

A separate workstream from design work: nothing here blocks a visual change, and no visual change may
display data this plan has not verified. Each pass ends with a dated report in `docs/` and data changes in
their own commits, like `docs/eligibility-verification-2026-12.md`.

## Rules for every pass

1. A value is shown as verified only when it was read on the **official source** (the program's or employer's
   own page, or the government dataset), with the source link and the date checked stored next to it.
2. When the source is unreachable, unclear or contradicts itself, the value stays **unverified** and is labeled
   that way on the site. Nothing is inferred from similar programs, past years or third-party sites.
3. Sites that block automated access are checked by a person in a browser. Their protections are never bypassed.
4. Original values are kept (for example `compensation`, `industryOriginal`), so every change can be traced.

## Baseline (data as of December 6, 2026)

| Data | Now | Shown on the site as |
|---|---|---|
| International eligibility | 119 listings: 43 confirmed, 69 previously eligible, 4 unverified, 3 not eligible. 18 current listings not yet verified in a browser. | Four labels with evidence, source link and date checked. |
| Deadlines | 42 confirmed dates (all upcoming), 43 month-and-day values from past cycles. | Confirmed dates; past-cycle dates labeled as past. |
| Funding | 68 listings have funding text copied from the original directory, none checked on official pages. | "Funding not verified" everywhere. |
| Links | 51 ok, 35 redirected, 18 blocked automatic checks, 12 broken, 2 errors, 1 redirected to a login page. | Detail pages state the last link check. |
| Employer sponsorship | 47 of 48 employers matched to USCIS H-1B Employer Data Hub counts, FY2021 to FY2023 (FY2023 partial; FY2022 latest complete). | Counts with fiscal year, source and processing date; "Careers page, not a job opening". |
| Employer industries | Standardized to 10 categories on December 6, 2026; original descriptions kept in `industryOriginal`. | Industry filter and card label. |

## 1. International eligibility

- **Source of truth:** the program's own eligibility or FAQ page for the current or upcoming cycle.
- **Record:** `eligibility.status`, `evidence` (the program's words, paraphrased closely), `sourceUrl`, `checked`.
- **Pass:** the 18 unverified current listings first (list in `docs/eligibility-verification-2026-12.md`),
  then every confirmed listing once per cycle; programs change citizenship rules between years.
- **Never:** turn "previously eligible" into "confirmed" without the program's own current words.
- **Done when:** every current listing has been checked in the current cycle, or is labeled unverified.

## 2. Application deadlines

- **Source of truth:** the official program page stating the date for the named cycle.
- **Record:** `deadline.date`, `confirmed: true`, `note` (which cycle, date checked).
- **Pass:** every confirmed date within 60 days of its deadline is re-checked; recurring programs get a new date
  only when the official page states it. Past-cycle values stay labeled as past.
- **Automation to add:** a test that fails when a confirmed deadline's `lastVerified` is older than 90 days.
- **Done when:** no confirmed deadline is older than one check per cycle.

## 3. Funding

- **Source of truth:** the official program page for the current or most recent cycle.
- **Record:** `funding: { text, verified: true, sourceUrl, checked }` (see `docs/data-schema.md`). `text` states
  what the page says (amount and what it covers: stipend, housing, travel), in plain words.
- **Pass:** the 68 listings with directory text first, then the rest opportunistically.
- **If the page does not state funding:** leave `funding` empty; the site keeps "Funding not verified".
- **If the page contradicts the directory text:** record the official value and note the difference in the report.
- **Done when:** every current listing either has verified funding or shows "Funding not verified".

## 4. Employer sponsorship statistics

Two different things, and the site must never blur them:

- **Historical employer sponsorship:** the company as a whole had H-1B petitions approved in past fiscal years
  (USCIS counts). It says nothing about whether a particular role sponsors. This is the only kind the site has.
- **Verified sponsorship for a specific opening:** the job posting itself states that it sponsors visas, read on
  the official posting with a date checked. The site has no such data. If it is ever added, it gets its own field,
  label and date, separate from the USCIS counts.

Steps:

- Download FY2024 and FY2025 exports from the USCIS H-1B Employer Data Hub in a browser and run
  `node scripts/build-h1b.mjs <folder> --partial=<year> --checked=YYYY-MM-DD`.
- Review `data/h1b-name-map.json` for renamed or merged employers; record unmatched employers (Intellect today)
  with a note instead of guessing a match.
- Re-check each careers page link.
- **Done when:** counts include the latest complete fiscal year USCIS has published, and every card states the year.

## 5. Organization logos

- A logo is added only when the organization permits that use: an official brand or press page whose terms allow
  it, or written permission. The file is stored in `assets/logos/`, and the source and terms link go in the
  listing's `logo` field (`{ "file", "sourceUrl", "checked" }`).
- No logo is scraped from search results or logo aggregators, redrawn or invented.
- Without a permitted logo, the site shows the organization's initials.

## Order

1. Eligibility: the 18 unverified current listings.
2. Funding for the 68 listings with directory text.
3. Deadlines for the coming cycle, and the staleness test.
4. Employer sponsorship refresh when the FY2024/FY2025 exports are downloaded.
5. Logos, as permissions are confirmed.
