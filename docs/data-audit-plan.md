# Data audit plan

A separate workstream from the site restructure. Nothing here blocks a design phase. Each audit ends with a
dated report in `docs/` and data changes in their own commits, like the eligibility verification of December 2026
(`docs/eligibility-verification-2026-12.md`).

Rule for every audit: a value is shown as verified only when it was read on the official source, with the source
link and the date checked stored next to it. When a source is unreachable or unclear, the value is labeled
unverified; it is never inferred.

## 1. Funding (68 listings have unverified text)

- Source of truth: the program's official page for the current or most recent cycle.
- For each listing with `compensation` text: open the official page, record the stated amount and what it covers
  (stipend, housing, travel) in `funding.text`, with `sourceUrl`, `checked` and `verified: true`.
- If the page does not state funding: leave `funding` empty; the site keeps showing "Funding not verified".
- If the page contradicts the directory text: record the official value and note the change in the report.
- Listings without any funding text (51): check opportunistically during the same pass.
- `compensation` stays unchanged as the historical record.

## 2. Application deadlines (42 confirmed, the rest unconfirmed or past cycle)

- Re-check every confirmed deadline against the official page, especially those within 60 days.
- For recurring programs, record the new cycle's date only when the official page states it.
- Past-cycle dates stay labeled "Last listed deadline … (past cycle)".
- Add a test that flags confirmed deadlines whose `lastVerified` is older than 90 days.

## 3. International eligibility (43 confirmed, 69 previously eligible, 4 unverified, 3 not eligible)

- Finish the 18 programs that need a manual browser check (listed in `docs/eligibility-verification-2026-12.md`).
- Re-check confirmed programs each cycle; programs change their citizenship rules between years.
- Keep the four labels. "Previously eligible" never becomes "Confirmed" without the program's own words.

## 4. Employer sponsorship (48 employers, USCIS FY2021–FY2023)

- Refresh with FY2024 and FY2025 USCIS H-1B Employer Data Hub exports (downloaded in a browser), using
  `scripts/build-h1b.mjs`, and review `data/h1b-name-map.json` for renamed or merged employers.
- Re-check each careers page link.
- Keep the distinction the site already makes, and make it explicit everywhere employer data appears:
  - **Historical employer sponsorship**: the company as a whole had H-1B petitions approved in past fiscal years
    (USCIS counts). This says nothing about a particular role.
  - **Verified sponsorship for a specific opening**: the job posting itself says it sponsors visas, read on the
    official posting with a date checked. The site has no such data today and must not imply it.
- Employer cards keep the "Careers page, not a job opening" label; any future job-level data gets its own field and label.

## Order

1. Funding (largest visible gap after the restructure).
2. Deadlines within the next cycle.
3. The 18 manual eligibility checks.
4. Employer data refresh when new USCIS exports are available.
