# Scholarship quality and verification report, December 2026

Date: 2026-12-06. Numbers come from `data/scholarships.json`, `scholarships/verifications/` and `scholarships/review/queue.json`.

## Totals

| | Before | After |
|---|---|---|
| Published scholarships | 91 | 119 |
| With verified facts | 25 | 53 |
| Open or opening soon (verified) | 6 | 22 |
| Fully funded (verified coverage) | 11 | 25 |
| Destination countries | 8 | 23 |
| Status unknown | 74 | 80 (66 unchecked Telegram listings, plus verified listings whose open status the official page does not state) |

## Collection (first run)

| Source | Candidates found | Notes |
|---|---|---|
| Telegram channel | 86 | Scholarship-like posts; posts already behind a listing are skipped |
| Erasmus Mundus catalogue | 198 | Every programme in the catalogue (CC BY 4.0) |
| Scholars4Dev | 158 | Posts since Jan 1, 2026, list articles skipped |
| Opportunity Desk | 109 | Scholarships category, posts since Jun 1, 2026 |
| **Total** | **551** | |

## Verification batch 1

40 candidates (30 with upcoming deadlines from Scholars4Dev and Opportunity Desk, 10 Erasmus Mundus programmes) were each read on the official page by one agent; the risky claims of 27 of them (fully funded, open now, deadline, international eligibility) were re-checked by a second, independent agent. Unconfirmed claims were downgraded before publishing.

- Published: 28
- Rejected: 4 (3 duplicates of existing Mastercard Foundation listings, merged as extra sources; 1 restricted to Nigerian citizens)
- Left for a person: 8 (official site blocks automated reading: La Trobe, Oxford Pershing Square, Weidenfeld-Hoffmann; second check disagreed on eligibility: EPFL, ISTA, RE:ANIMA; programme paused: WAVES; scholarship availability unclear: TPTI)
- Claims downgraded by the second check include: University of Sydney (not fully funded), LSE PhD Studentships (open status and deadline not confirmed), Aalto (deadline not confirmed), Euroculture and AMASE (deadline not confirmed).

## Cost and pace

Batch 1 used 67 agent runs and about 2.8 million tokens for 40 candidates (about 70,000 per candidate including the second check). Reaching about 300 listings needs roughly 6 more batches of this size.

## Remaining work

- Review queue: 494 candidates (8 need a person, 3 possible duplicates).
- 66 Telegram listings still unverified (mostly 2023 university aid pages) and Stetson University (site blocks automated checks).
- Fields of study, language requirements and application fees are recorded when the official page states them, but too few records have them yet to offer them as filters.

## Verification batch 2 (focused)

30 candidates chosen for impact: 18 from the queue (open now, fully funded or for African applicants) and 12 government and foundation programmes added from the awarding bodies' own pages (new `editorial` source). 48 agent runs, about 2.3 million tokens.

- Published: 21 (19 directly; Commonwealth Shared and the Beit Trust after editor review. The second check objected that they are not open to every nationality; both are published as restricted to their verified country lists, and Commonwealth Shared shows its exclusion of applicants who have spent a year studying or working in a high-income country.)
- Left for a person: 9. Official site blocks automated reading: Swedish Institute (both programmes), UCD, UCL Bartlett Promise, Imperial Women in STEM. Unclear on the official page: Wells Mountain Initiative, Chinese Government Scholarship, Aga Khan Foundation, Islamic Development Bank (benefits "may include", eligibility "depends on the program").
- After batch 2: 140 published, 74 with verified facts, 34 open or opening soon, 33 fully funded (verified).
