# Scholarship pipeline

Finds scholarships, matches them against what is already published, queues them for verification and publishes only verified records to `data/scholarships.json`, which the website reads. Python 3.11, standard library only.

```
discover ──> candidates/<source>.json ──> queue ──> review/queue.json
                                                       │  an agent or editor reads the official page
                                                       ▼
                                   verifications/<id>.json ──> publish ──> data/scholarships.json ──> npm run build
                                                                                 ▲
                                                 expire (daily) · check-links (weekly) · report
```

## Commands (from the repository root)

```
python3 -m scholarships.pipeline discover [--source ID] [--due] [--dry-run]
python3 -m scholarships.pipeline queue [--dry-run]
python3 -m scholarships.pipeline publish [--dry-run]
python3 -m scholarships.pipeline expire [--dry-run]
python3 -m scholarships.pipeline check-links [--limit N] [--dry-run]
python3 -m scholarships.pipeline duplicates | validate | report
python3 -m scholarships.pipeline export --what queue|published --out file.csv
python3 -m unittest discover -s scholarships/tests -t .
```

`--today YYYY-MM-DD` (before the command) runs as if on another date.

## Files

| Path | What | Written by |
|---|---|---|
| `sources.json` | Source registry: access method, schedule, request spacing, terms | Editors |
| `candidates/<source>.json` | Facts found by each adapter (title, links, dates, hints). Never published | `discover` |
| `state.json` | Last run, counts and last error per source; last Telegram post seen | `discover` |
| `review/queue.json` | Candidates not yet published, with possible duplicates | `queue` |
| `review/rejected.json` | Rejected candidates (never queued again) with the reason | `publish` |
| `verifications/<id>.json` | One verification of one scholarship (see below) | Agents, editors |
| `reports/latest.md` | Totals by status and source | `report` |
| `.cache/` | HTTP cache (ETag / Last-Modified). Not committed | `Fetcher` |

## Verification files

The only way facts reach the site. One file per check; a newer file for the same id updates the record.

```json
{
  "id": "swedish-institute-scholarships-for-global-professionals",
  "key": "scholars4dev:31201",
  "checked": "2026-12-07",
  "decision": "publish",            // or "reject" (with notes) or "review" (left for a person)
  "record": { ...any schema-2 sections, only facts read on the official page... },
  "fields": {
    "eligibility": {"status": "verified", "evidence": {"url": "https://si.se/...", "quote": "short quote"}},
    "deadline":    {"status": "verified", "evidence": {"url": "...", "quote": "..."}},
    "funding":     {"status": "conflict", "evidence": {"url": "...", "quote": "..."}}
  },
  "notes": "Two pages disagree on the stipend; left unverified."
}
```

`publish` validates every record (see `pipeline/model.py`). A record that breaks a rule is reported and not published; the published file is replaced atomically or not at all.

## Rules the validator enforces

- Funding classes, amounts and "fully funded" need verified funding. Fully funded means the official page confirms tuition **and** living costs (housing and meals, or a stipend). Full tuition alone is never fully funded.
- A deadline date needs a verified deadline; "open" needs a verified status.
- Countries and nationalities are ISO 3166 codes; unknown facts are null.
- Automatic jobs never overwrite a verified field. `expire` only moves a passed deadline to *recurring* (or *closed* for one-off awards) and marks the deadline *previously verified*.

## Schedule (GitHub Actions)

`.github/workflows/scholarships.yml` runs daily at 04:30 UTC. Each source's `schedule` in `sources.json` decides whether it is due. Link and page-change checks run on Mondays (150 records per run, oldest first). The job opens or updates the pull request `bot/scholarship-updates`; nothing goes live until it is merged. It can also be run by hand (Actions → Scholarship updates → Run workflow) with a source id or as a dry run.

**One-time setup on GitHub:** Settings → Actions → General → Workflow permissions → allow "Read and write permissions" and tick "Allow GitHub Actions to create and approve pull requests".

## Adding a source

1. Read its terms and robots.txt; record the decision in `sources.json` and `docs/scholarship-sources.md`.
2. If automated access is allowed, add `pipeline/adapters/<name>.py` with `discover(fetcher, source, since, today)` returning candidates, plus a fixture and a test.
3. Otherwise set `access` to `manual`, `link-only` or `excluded`.

## Moving to a database later

Each record is self-contained JSON with a stable `id`. A table with the same columns (lists and nested objects as JSON columns) and the verification files as an append-only table is enough; `store.py` is the only module that touches files.
