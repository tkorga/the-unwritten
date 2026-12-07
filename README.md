# The Unwritten Careers

A free career-discovery site for international students in the U.S.: internships, research programs and employers, plus the work-authorization tools that go with them (CPT checklist, OPT date calculator, sponsorship research).

Live: https://tkorga.github.io/the-unwritten/

## How it is built

Plain HTML, CSS and JavaScript modules. No framework and no runtime dependencies. Each page is a real HTML file,
generated from shared templates by a small Node script, committed to the repo and served by GitHub Pages as is.

```
src/layout.html          the page shell (head, header, footer slots)
src/partials/            shared header, footer and the passport illustration
src/pages/               the content of each page
scripts/site-pages.mjs   the list of pages: address, title, description
scripts/build-site.mjs   the generator (npm run build)

index.html, opportunities/, scholarships/, employers/, tools/, resources/, saved/, about/, 404.html
                         generated pages, including one detail page per opportunity and per scholarship
                         (do not edit by hand)
assets/css/              base.css (tokens, layout, header, footer), components.css, pages.css
assets/js/main.js        entry point; starts the features present on the current page
assets/js/*.js           one module per feature (menu, cpt, opt, opportunities, ...)
assets/js/lib/           pure logic with no DOM access (dates, filters, addresses, listings)
data/opportunities.json  internships, research programs, fellowships
data/employers.json      employer career pages (not job openings)
data/scholarships.json   scholarships (schema 2), written only by the scholarship pipeline
scholarships/            the scholarship pipeline (Python): sources, adapters, review queue, verification files
data/h1b-name-map.json   which USCIS filing names count for each employer
scripts/                 maintenance tools (generator, link checker, H-1B numbers)
tests/                   Node tests
docs/                    audit reports, data notes and plans
```

Pages link to each other with relative paths, so the same files work at `/the-unwritten/` on GitHub Pages
and at `/` on a local server. Old single-page links such as `/#faq` or `/#cpt` are redirected to their new pages
by the home page (`assets/js/lib/routes.js`).

## Editing pages

Edit the files in `src/`, then rebuild:

```bash
npm run build
```

`npm test` fails if a generated page is out of date, if a link or anchor is broken, or if a stylesheet has
unbalanced braces.

## Run it locally

The page loads its data with `fetch`, so open it through a local server rather than as a file:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tests

```bash
npm test                 # site tests (Node 18 or newer, nothing to install)
npm run test:pipeline    # scholarship pipeline tests (Python 3.11, standard library only)
```

GitHub Actions runs both on every pull request (`.github/workflows/tests.yml`).

## Scholarships

`scholarships/README.md` explains the collection and verification pipeline: which sources are used and how
(`docs/scholarship-sources.md`), how candidates are matched, verified on official pages and published, and the
daily scheduled job that opens a pull request for review. Nothing reaches the site without a merge.

## Data and attribution

The data format, eligibility labels and the steps for adding a listing are in `docs/data-schema.md`. Check all links with `node scripts/check-links.mjs`.


Many listings were first collected by Kutemwa Masafwa on F-1 Internships. Deadlines from past cycles are labeled as such; confirm eligibility and dates on each program's own page.

Not legal advice. Confirm every decision with your school's Designated School Official (DSO) and the official sources linked on the site.
