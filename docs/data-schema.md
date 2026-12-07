# Data format

The site reads two files. Edit them by hand; there is no build step. Run `npm test` after any change: the tests check every rule below.

- `data/opportunities.json`: internships, research programs, fellowships and full-time openings.
- `data/employers.json`: employer career pages. These are **not** job openings and never go in the opportunities file.

Both files look like `{ "schemaVersion": 1, "updated": "YYYY-MM-DD", "items": [ ... ] }`. Dates are always `YYYY-MM-DD`. Unknown values are `null`, never guessed.

## Opportunity fields

| Field | Meaning |
|---|---|
| `id` | Unique, lowercase, hyphenated. Never reuse or change an existing id (saved opportunities depend on it). |
| `title`, `organization` | As the program names itself. |
| `description` | Short original summary written from the program's own page. Do not paste the program's text. `null` until written. |
| `type` | `internship`, `research`, `fellowship` or `fulltime`. |
| `typeReviewed` | `true` once a person has checked the type. |
| `industry` | Free text, or `null`. |
| `majors` | List of fields or majors the program names. |
| `sourceCategories` | Which F-1 Internships list it came from: `stem`, `cs`, `health`, `business`, `grad`. |
| `degreeLevel` | List: `undergraduate`, `graduate`. |
| `location`, `workMode`, `duration` | As stated by the program, or `null`. `workMode` is `on-site`, `hybrid` or `remote`. |
| `compensation` | Funding text as copied from the original directory. **Not verified and never displayed.** Kept for the funding verification workstream (`docs/data-verification-plan.md`). |
| `funding` | Optional. `{ "text": "$6,500 stipend for 10 weeks", "verified": true, "sourceUrl": "https://…", "checked": "YYYY-MM-DD" }`, filled only after checking the official program page. The site shows `text` only when `verified` is `true`; otherwise it shows "Funding not verified". |
| `deadline` | `{ date, confirmed, lastListed, note }`. `date` is set **only** when `confirmed` is `true` for the current cycle. `lastListed` keeps a past-cycle month and day such as `"Feb 15"`. |
| `applicationUrl` | Official page, `https`, without tracking parameters. |
| `status` | `open` (verified open now; needs `lastVerified`), `recurring` (runs every year, current cycle not checked), `closed` (closed this cycle), `unverified`, or `archived` (page gone or past-cycle posting; needs `statusNote`). Archived listings stay in the file. |
| `statusNote` | One sentence explaining the status. |
| `eligibility` | `{ status, evidence, sourceUrl, checked }`. See below. |
| `sponsorship` | `null`, or a short sourced note. Never claim a role sponsors without evidence. |
| `linkCheck` | Result of the last automated link check: `{ checked, httpStatus, result }`. |
| `lastVerified` | Date a person last checked the listing against its official page, or `null`. |
| `source` | Where the listing came from: `{ name, url, collected, pages }`. Keep it when editing. |
| `addedOn` | Date the listing was added here. |

## Eligibility statuses

| Status | Use when | Required |
|---|---|---|
| `confirmed` | The program's **current** official page says international students (the relevant category, such as F-1 undergraduates) can apply. | `sourceUrl` of that page and `checked` date. Quote or paraphrase the sentence in `evidence`. |
| `previously-eligible` | International students could apply in a past cycle, or a trusted list said so, but the current cycle is not confirmed. | `evidence` saying where that came from. |
| `unverified` | Not enough information. | |
| `not-eligible` | The official page restricts applicants by citizenship, permanent residency or another rule that excludes them. | `sourceUrl` and `checked`. |

Program eligibility is not the same as a student's own work authorization. A program can accept F-1 students while a particular student still needs CPT or OPT to work.

## Employer fields

`id`, `name`, `industry`, `careersUrl`, `careerFields`, `sponsorship`, `internationalHiring` (`null` until verified), `linkCheck`, `lastVerified`, `source`.

`industry` is one of the standard categories in `INDUSTRIES` (`assets/js/lib/listings.js`): Software and internet,
Hardware and semiconductors, IT services, Consulting and professional services, Finance, Healthcare, Retail and
e-commerce, Telecommunications, Automotive and transportation, Higher education. `industryOriginal` keeps the
company's own description. A test fails if an employer uses any other value.

`sponsorship` holds official counts from the USCIS H-1B Employer Data Hub:

| Field | Meaning |
|---|---|
| `verified` | `true` when counts were matched from USCIS files. |
| `matchedNames` | The exact USCIS filing names that were added up (set in `data/h1b-name-map.json`). |
| `years` | One entry per fiscal year: `initialApproval`, `initialDenial`, `continuingApproval`, `continuingDenial`, and `partial` when the file covers only part of the year. |
| `latestCompleteYear` | The newest year that is not partial. The site shows this year first. |
| `capExempt` | `true` for universities, which can file H-1B petitions outside the lottery. |
| `note` | Name changes or other caveats, such as a company that was renamed. |
| `source`, `sourceUrl`, `checked` | Where the numbers come from and when they were processed. |

## Refreshing the H-1B numbers

1. In a browser (USCIS blocks automated downloads), download the yearly files from the USCIS H-1B Employer Data Hub. Older years are on the hub's files page as `h1b_datahubexport-YYYY.csv`; newer years come from the hub's Crosstab view, "Download to Excel", CSV.
2. Put the CSV files in one folder.
3. Run `node scripts/build-h1b.mjs <folder> --partial=<year of any incomplete file> --checked=<today>`.
4. Read the warnings: a filing name that isn't found may mean the company was renamed. Add new names to `data/h1b-name-map.json` and run the script again.
5. Run `npm test`.

A year is partial when its totals are far below the year before (for example, FY2023's download had about a quarter of FY2022's approvals).

## Adding a listing

1. Find the program's official page. Use that URL, not an aggregator's.
2. Fill in what the page states. Leave the rest `null`.
3. Set `eligibility.status` from the table above. Community suggestions start as `unverified`.
4. Set `addedOn` to today.
5. Run `npm test`.

## Checking links

```bash
node scripts/check-links.mjs          # report only
```

It requests every `applicationUrl` and `careersUrl` and prints anything that is broken, blocked or redirected. Update the data by hand after reviewing the report.

## Scholarships (`data/scholarships.json`, schema 2)

Written only by the pipeline in `scholarships/` (see `scholarships/README.md`); the rules are enforced by `scholarships/pipeline/model.py`. Unknown facts are `null`.

| Section | Fields |
|---|---|
| identity | `id` = `slug` (stable URL), `title`, `organization`, `category` (`named-scholarship`, `university-aid`, `government`, `foundation`, `funded-degree`, `exchange`, `research`, `fellowship`), `summary` (our own words), `tags` |
| `destination` | `countries` (ISO 3166 alpha-2), `label` (e.g. "Online") |
| `eligibility` | `international` (true/false/null), `nationalities` {`include`, `exclude` (ISO codes), `regions`}, `levels` (`high-school`, `undergraduate`, `masters`, `phd`, `postdoc`, `exchange`, `short-program`), `fields`, `academic`, `language`, `financialNeed`, `summary`, `exclusions` |
| `funding` | `classes` (`fully-funded`, `full-tuition`, `partial-tuition`, `need-based`, `merit`, `stipend`, `travel`, `research`, or `unverified`), `amount`, `currency`, `amountText`, `covers` {`tuition`, `stipend`, `accommodation`, `travel`, `insurance`: true/false/null}, `summary` |
| `application` | `status` (`open`, `opening-soon`, `recurring`, `closed`, `archived`, `unknown`), `recurring`, `opens`, `deadline`, `timezone`, `deadlineType` (`fixed`, `rolling`, `varies`, `none`, `unknown`), `deadlineNote`, `cycle`, `duration`, `requirements`, `method`, `fee` |
| `links` | `official`, `apply` |
| `sources` | `discovery` [{`source`, `url`, `seen`}], `telegram` [{`post`, `date`}] |
| `verification` | `fields` {`officialUrl`, `eligibility`, `nationalities`, `levels`, `funding`, `deadline`, `status`: {`status` (`verified`, `previously-verified`, `pending`, `conflict`), `checked`, `evidence` {`url`, `quote`}}}, `lastVerified` |
| housekeeping | `created`, `modified`, `review.notes` (internal), `checks` {`checked`, `link`, `fingerprint`, `changedSince`} |
