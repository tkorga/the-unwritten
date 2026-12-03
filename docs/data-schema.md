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
| `location`, `workMode`, `compensation`, `duration` | As stated by the program, or `null`. `workMode` is `on-site`, `hybrid` or `remote`. |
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

`id`, `name`, `industry`, `careersUrl`, `careerFields`, `sponsorship` (`{ summary, source, via, year, verified, note }`), `internationalHiring` (`null` until verified), `linkCheck`, `lastVerified`, `source`.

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
