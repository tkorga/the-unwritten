# Scholarship sources

Evaluated on 2026-12-06. The machine-readable registry is `scholarships/sources.json`; this page records why each source is used the way it is.

**Principle.** Aggregators help us *find* scholarships. Every fact shown on the site (eligibility, coverage, deadline, status) comes from the awarding organization's own page, in our own words, with the date we checked it. We never copy a source's descriptions.

| Source | Access | How we use it | Why |
|---|---|---|---|
| The Unwritten Telegram channel | Adapter (public preview t.me/s/joinunwritten), daily | Discovery; original post linked on each listing | Our own channel |
| Erasmus Mundus catalogue (EACEA) | Adapter, weekly, 8 s between requests | Discovery and basic facts: programme name, consortium, programme website, project page (198 programmes) | EU content under CC BY 4.0 (Commission Decision 2011/833/EU); robots.txt allows the catalogue. Attribution: "Source: European Education and Culture Executive Agency". Scholarship availability for the current intake is checked on each programme's own site. |
| Scholars4Dev | Adapter: public WordPress REST API, daily, incremental | Discovery only: title, date, post link, official link | Copyright page: "You may not republish, distribute, or commercially exploit any original content of our website without permission." We store no text, only links and dates, and verify on official pages. |
| Opportunity Desk | Adapter: public WordPress REST API (Scholarships category 6), daily, incremental | Discovery only | No terms page; disclaimer and footer copyright only. robots.txt defines content signals but sets none. Same treatment as Scholars4Dev. |
| ScholarshipPortal (now Mastersportal) | Manual | Browser discovery only | Automated requests get a Cloudflare challenge. We do not bypass it. |
| IEFA | Manual | Browser discovery only | Terms: copying only "for your own personal, non-commercial use… Any other use… is strictly prohibited". |
| DAAD scholarship database | Manual | Browser discovery; link to DAAD entries | All contents under copyright; no API or export (per-entry print/PDF only). |
| Campus France CampusBourses | **Excluded** | Not used | Terms: "Any substantial reuse or extraction of this data… is punishable by law" and no deep links without written permission. Excluded by decision on 2026-12-06 until written permission exists. French scholarships are still listed from universities' and governments' own pages. |
| EduCanada | Manual, monthly | Discovery and facts, credited | "Materials may be reproduced for non-commercial use… provide the URL." No API; short list, curated by hand. Brand and government symbols excluded. Distinguish direct applications from institutional nominations. |
| Study in Japan (JASSO) | Link only | Discovery; facts from university pages | Site policy reserves all rights; linking is free when clearly marked. |
| Study Australia | Manual | Discovery | Licence reported as CC BY 4.0 but **not confirmed** (austrade.gov.au timed out). Confirm in a browser before using facts from it. |
| Study in Europe (education.ec.europa.eu) | Link only | Guide to national funding databases | CC BY 4.0, but it is a guide, not a list of scholarships. |
| Commonwealth Scholarship Commission (UK) | Manual, monthly | Official awarding body | All rights reserved (not under the Open Government Licence): facts summarised in our own words with a link. |

## Tier 3: official awarding bodies

Government and foundation programmes (Swedish Institute, Swiss Government Excellence, Stipendium Hungaricum, Türkiye Scholarships, Global Korea, MEXT, Chinese Government Scholarship, Aga Khan Foundation, World Bank JJ/WBGSP, Islamic Development Bank, African Union, Mastercard Foundation partners, EURAXESS) are not aggregators: each is one or a few scholarships published by the awarding body itself. They enter as listings through verification (an agent or editor reads the official page and writes a verification file), not through an adapter. Their pages are re-checked by the weekly link and page-change job.

## Known limits

- The aggregator candidate files (`scholarships/candidates/*.json`) are kept in this public repository so runs can be incremental. They hold titles, dates and links only, never text. If an aggregator objects, those files can move to a private store without changing the pipeline.
- Discovery hints (level, country, deadline) are pattern matches on source text and are often wrong. They help order the review queue and are never published.
- Adapters depend on page structure (EACEA catalogue cards, Telegram preview). The tests in `scholarships/tests` fail loudly when a fixture no longer parses, and a failing source keeps its earlier candidates.
