// Resource directory (job boards, tools, official sources).
import { icon } from './lib/icons.js';
export function init() {
const cats = { all: "All", tech: "Tech internships", finance: "Finance & business", research: "Research", boards: "Job boards & tools", sponsor: "Sponsorship research", official: "Official guidance", apply: "Applying to U.S. colleges" };
const items = [
  { c: "tech", name: "Software engineering & STEP internships", org: "Google", note: "STEP is for first- and second-year undergraduates; SWE internships for later years.", url: "https://careers.google.com", kw: "software engineering students" },
  { c: "tech", name: "Explore & software engineering internships", org: "Microsoft", note: "Explore is a rotational program for early undergraduates.", url: "https://careers.microsoft.com", kw: "software program manager" },
  { c: "tech", name: "Software development engineer internships", org: "Amazon", note: "Also posts data, product and operations internships.", url: "https://www.amazon.jobs", kw: "sde data product" },
  { c: "tech", name: "Software engineering internships", org: "Meta", note: "Engineering, data science and research internships.", url: "https://www.metacareers.com", kw: "software data science research" },
  { c: "tech", name: "Engineering & machine learning internships", org: "Apple", note: "Hardware, software and AI/ML internship listings.", url: "https://jobs.apple.com", kw: "hardware software ai ml machine learning" },
  { c: "finance", name: "Software & analytics internships", org: "Bloomberg", note: "Engineering and analytics roles in financial technology.", url: "https://www.bloomberg.com/careers", kw: "finance data engineering" },
  { c: "finance", name: "Trading, research & software internships", org: "Jane Street", note: "Quantitative trading and software roles; no finance background required.", url: "https://www.janestreet.com/join-jane-street/", kw: "quant trading software" },
  { c: "finance", name: "Quantitative & developer internships", org: "Akuna Capital", note: "Options trading firm hiring developers and quants.", url: "https://akunacapital.com/careers", kw: "quant developer trading" },
  { c: "research", name: "Research in your own department", org: "Your college", note: "Paid lab positions at your school count as on-campus work. Ask professors directly and early.", url: "", kw: "lab assistant on campus stem" },
  { c: "research", name: "Pathways to Science", org: "Institute for Broadening Participation", note: "Large database of research programs with a filter for programs open to non-U.S. citizens.", url: "https://www.pathwaystoscience.org", kw: "summer research reu stem health" },
  { c: "boards", name: "Handshake", org: "Career platform", note: "Most U.S. colleges use it. Filter postings by work authorization.", url: "https://joinhandshake.com", kw: "jobs internships career fair" },
  { c: "boards", name: "Simplify internship lists", org: "SimplifyJobs on GitHub", note: "Crowd-updated tech internship lists that flag roles that don’t sponsor.", url: "https://github.com/SimplifyJobs", kw: "tech software github list" },
  { c: "boards", name: "Interstride", org: "Career platform for international students", note: "Job search, visa insights and employer sponsorship history; many schools provide free access.", url: "https://www.interstride.com", kw: "international visa jobs" },
  { c: "boards", name: "GoinGlobal", org: "Career guides & H-1B employer lists", note: "Country guides and lists of employers that filed H-1B petitions; often free through your career center.", url: "https://www.goinglobal.com", kw: "h1b employer lists guides" },
  { c: "boards", name: "LinkedIn Jobs", org: "LinkedIn", note: "Search “visa sponsorship” or “OPT” in the keywords and message alumni from your country.", url: "https://www.linkedin.com/jobs", kw: "networking alumni jobs" },
  { c: "sponsor", name: "H-1B Employer Data Hub", org: "USCIS", note: "Official data on which employers filed H-1B petitions, by year, state and city.", url: "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub", kw: "h1b sponsor data official" },
  { c: "sponsor", name: "H1BGrader", org: "H-1B data site", note: "Look up a company’s H-1B filing history and the salaries it reported for each job title.", url: "https://h1bgrader.com", kw: "h1b sponsor salary employer grade" },
  { c: "sponsor", name: "MyVisaJobs", org: "Visa data site", note: "Sponsorship history and salary data built from public filings.", url: "https://www.myvisajobs.com", kw: "h1b green card salary sponsor" },
  { c: "sponsor", name: "Cap-exempt employers", org: "Universities & research institutes", note: "Universities and affiliated research organizations can sponsor H-1B outside the lottery.", url: "", kw: "university research lottery cap exempt" },
  { c: "official", name: "Study in the States", org: "U.S. Department of Homeland Security", note: "Official guidance on F-1 status, CPT, OPT and STEM OPT.", url: "https://studyinthestates.dhs.gov", kw: "official sevp f1 rules" },
  { c: "official", name: "OPT for F-1 students", org: "USCIS", note: "Eligibility, filing windows and Form I-765 instructions.", url: "https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students", kw: "official opt i-765 ead" },
  { c: "official", name: "Your international student office", org: "Your DSO", note: "The only person who can authorize CPT and recommend OPT. Visit before you accept an offer.", url: "", kw: "dso cpt opt advice" },
  { c: "apply", name: "EducationUSA Scholars Program (ESP)", org: "EducationUSA · U.S. Embassy Addis Ababa", note: "Free coaching for high-achieving Ethiopian students applying to U.S. colleges: test prep, essays and counseling. Not a scholarship. The 2026 group has closed; watch for the next call.", url: "https://sites.google.com/amspaceseth.net/educationusaesp2026/home", kw: "ethiopia ethiopian college application coaching sat essays counseling undergraduate" },
  { c: "apply", name: "New Seasons Youth Program", org: "New Seasons Youth Program", note: "Recruiting program that connects financially disadvantaged high school graduates from Africa and the Caribbean with U.S. colleges. Covers travel, visa and application fees and a small stipend, not tuition. Church affiliation required; no current dates are posted.", url: "https://newseasonsyouthprogram.com/student-application/", kw: "africa caribbean college recruiting high school graduates church undergraduate" }
];
const chipsEl = document.getElementById('chips'), gridEl = document.getElementById('grid'), qEl = document.getElementById('q'), countEl = document.getElementById('count');
let cat = 'all';
try { const v = localStorage.getItem('poe-cat'); if (v && cats[v]) cat = v; } catch (e) {}
Object.entries(cats).forEach(([k, label]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.textContent = label; b.dataset.k = k;
  b.addEventListener('click', () => { cat = k; try { localStorage.setItem('poe-cat', k); } catch (e) {} render(); });
  chipsEl.appendChild(b);
});
const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function render() {
  [...chipsEl.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === cat)));
  const q = qEl.value.trim().toLowerCase();
  const list = items.filter(it => (cat === 'all' || it.c === cat) && (!q || (it.name + ' ' + it.org + ' ' + it.note + ' ' + it.kw).toLowerCase().includes(q)));
  gridEl.innerHTML = list.length ? list.map(it => `
    <article class="card">
      <div class="card-top"><div><h3>${esc(it.name)}</h3><p class="org">${esc(it.org)}</p></div><span class="tag ${it.c}">${esc(cats[it.c].split(' ')[0])}</span></div>
      <p>${esc(it.note)}</p>
      ${it.url ? `<a class="go" href="${it.url}" target="_blank" rel="noopener">Visit ${esc(new URL(it.url).hostname.replace('www.', ''))} ${icon('external', 14)}<span class="visually-hidden"> (opens a new tab)</span></a>` : `<span class="go" style="color:var(--ink-soft); font-size:0.88rem;">Ask in person</span>`}
    </article>`).join('') : `<p class="empty">Nothing matches “${esc(qEl.value)}”. Try a broader word, such as “data” or “research”.</p>`;
  countEl.textContent = `Showing ${list.length} of ${items.length}. Eligibility changes every year, so confirm F-1 eligibility on each posting before you apply.`;
}
qEl.addEventListener('input', render);
render();
}
