# Scholarship database audit, December 2026

Audit of `data/scholarships.json` before the expansion, and what the move to schema 2 changed. Date: 2026-12-06.

## Before

- 91 listings, all from posts in The Unwritten Telegram channel (87 from 2023 posts, 4 from 2026).
- 25 checked on official pages on 2026-12-06; 66 not yet checked (62 of them are university financial aid pages from the 2023 lists).
- 78 of 91 in the United States; 13 elsewhere (UK 3, South Africa 2, Kenya 2, Canada, France, Qatar, Ethiopia, online, UWC schools).
- One verified/unverified flag per listing; no per-field verification, no application status, no detail pages, bookmarks or calendar export.
- 7 listings had a deadline date; 2 had already passed (W&L Johnson, Dec 1, 2026; Mastercard at UCT, Oct 31, 2026).
- No official link: Stetson University (its site blocks automated checks; needs a manual check).
- Same organization twice: Richmond, Rochester and Wesleyan each have a named scholarship and a general aid page. These are different things and both stay.
- Seven listings were already removed on 2026-12-06 because the official pages contradicted the posts (see `docs/scholarships-2026-12.md`).

## Changes in schema 2

- Every listing is kept, with its Telegram post. Nothing was deleted in this step.
- Verification is per field (official link, eligibility, nationalities, levels, funding, deadline, status) with a date and evidence link.
- Application status: unknown 74, recurring 11, open 6.
  - The 66 unchecked listings are *status unknown*: a 2023 post is not evidence that a scholarship is open now.
  - Passed deadlines are *recurring, next cycle unannounced* and their dates are marked *previously verified*, never shown as current.
- Funding classes: unverified 69, fully-funded 11, merit 9, need-based 6, full-tuition 4, partial-tuition 3, stipend 1.
  - Re-classified by hand from the official text. *Fully funded* now requires tuition and living costs; Clark's Presidential Scholarship became *full tuition* because Clark states international recipients still pay about $12,000–15,000 a year.
  - Unchecked listings show *Funding not verified*; what the post claimed is kept in internal review notes only.
- Countries are ISO codes; Africa-only scholarships carry the `africa` region; women's colleges carry a `womens-college` tag.

## Remaining verification work

- 66 unchecked Telegram listings (mostly university aid pages): check international aid policy on each page.
- Stetson University: manual check in a browser.
- Review queue after the first collection run: 515 candidates (eacea-erasmus-mundus 197, scholars4dev 150, opportunity-desk 101, telegram 67).
