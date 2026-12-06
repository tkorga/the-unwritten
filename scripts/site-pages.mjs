// The pages the generator builds. "out" is the file written in the repo; GitHub Pages serves
// it at the matching address under /the-unwritten/ (index.html files give clean URLs).
const brand = 'The Unwritten Careers';
export const PAGES = [
  { out: 'index.html', src: 'home', page: 'home', title: brand, ogTitle: `${brand} | Opportunities for international students`, legacy: true,
    description: 'Internships, research programs, fellowships and employers for international students in the U.S., with free tools for CPT, OPT and sponsorship research.' },
  { out: 'opportunities/index.html', src: 'opportunities', page: 'explore', title: `Explore opportunities · ${brand}`,
    description: 'Search internships, research programs and fellowships listed as open to international students, with eligibility labels, deadlines and sources.' },
  { out: 'employers/index.html', src: 'employers', page: 'employers', title: `Employers · ${brand}`,
    description: 'Employers with a history of sponsoring H-1B workers, with official USCIS approval counts. These are careers pages, not job openings.' },
  { out: 'tools/index.html', src: 'tools', page: 'tools', title: `Career tools · ${brand}`,
    description: 'A CPT checklist, an OPT date calculator, an internship application timeline and a guide to researching sponsorship.' },
  { out: 'tools/cpt/index.html', src: 'tools-cpt', page: 'tools', title: `CPT checklist · ${brand}`,
    description: 'Got an internship offer? A step-by-step checklist for Curricular Practical Training (CPT) before your first day.' },
  { out: 'tools/opt/index.html', src: 'tools-opt', page: 'tools', title: `OPT date calculator · ${brand}`,
    description: 'Estimate your OPT filing window, start date and unemployment-day limits from your program end date. Not legal advice.' },
  { out: 'tools/timeline/index.html', src: 'tools-timeline', page: 'tools', title: `Application timeline · ${brand}`,
    description: 'When summer internships and research programs open and close, month by month.' },
  { out: 'tools/sponsorship/index.html', src: 'tools-sponsorship', page: 'tools', title: `Sponsorship research · ${brand}`,
    description: 'How to check whether a company has sponsored H-1B workers before, using official USCIS data.' },
  { out: 'resources/index.html', src: 'resources', page: 'resources', title: `Resources · ${brand}`,
    description: 'Guides for international students: how work authorization works, job boards, application tips, a glossary and answers to common questions.' },
  { out: 'saved/index.html', src: 'saved', page: 'saved', title: `Saved and applications · ${brand}`,
    description: 'Your saved opportunities and application tracker. Stored only in this browser.' },
  { out: 'about/index.html', src: 'about', page: 'about', title: `About · ${brand}`,
    description: 'Why The Unwritten exists, its founder, and how to suggest a program that welcomes international students.' },
  { out: '404.html', src: '404', page: 'notfound', title: `Page not found · ${brand}`, noindex: true, absolute: true,
    description: 'This page does not exist on The Unwritten Careers.' },
];
