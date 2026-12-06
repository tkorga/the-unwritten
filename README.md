# The Unwritten Careers

A free career-discovery site for international students in the U.S.: internships, research programs and employers, plus the work-authorization tools that go with them (CPT checklist, OPT date calculator, sponsorship research).

Live: https://tkorga.github.io/the-unwritten/

## How it is built

Plain HTML, CSS and JavaScript modules. No framework, no build step, no runtime dependencies. GitHub Pages serves the repository as is.

```
index.html              page markup
assets/css/site.css     all styles (design tokens at the top)
assets/js/main.js       entry point; starts each feature
assets/js/*.js          one module per feature (menu, cpt, opt, opportunities, ...)
assets/js/lib/          pure logic with no DOM access (OPT date math)
data/opportunities.json internships, research programs, fellowships
data/employers.json     employer career pages (not job openings)
data/h1b-name-map.json  which USCIS filing names count for each employer
scripts/                maintenance tools (link checker, H-1B numbers)
tests/                  Node tests for the pure logic
docs/                   audit reports and data notes
```

## Run it locally

The page loads its data with `fetch`, so open it through a local server rather than as a file:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tests

```bash
npm test
```

Requires Node 18 or newer. There is nothing to install.

## Data and attribution

The data format, eligibility labels and the steps for adding a listing are in `docs/data-schema.md`. Check all links with `node scripts/check-links.mjs`.


Many listings were first collected by Kutemwa Masafwa on F-1 Internships. Deadlines from past cycles are labeled as such; confirm eligibility and dates on each program's own page.

Not legal advice. Confirm every decision with your school's Designated School Official (DSO) and the official sources linked on the site.
