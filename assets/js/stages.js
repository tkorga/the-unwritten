// Five-stage work authorization guide (on campus to H-1B).
export function init() {
const stages = [
  { name: "On campus", when: "From day one", title: "On-campus jobs",
    sum: "Work for your school, such as library, dining, IT help desk or a professor’s lab, without any application to the government.",
    points: ["Up to 20 hours a week while classes are in session.", "Full-time during official school breaks and summer vacation.", "You can apply for a Social Security number once you have a job offer and a letter from your school.", "Paid research assistant roles in your department usually count as on-campus work."],
    who: "Authorized by: your F-1 status" },
  { name: "CPT", when: "During your degree", title: "Curricular Practical Training",
    sum: "Off-campus internships and co-ops that are part of your degree program, approved by your DSO.",
    points: ["Usually available after one full academic year of study; some graduate programs allow it sooner.", "Must be tied to your curriculum, often through a course or credit.", "Approved for a specific employer and dates, printed on your updated I-20.", "Part-time or full-time. Twelve months or more of full-time CPT removes your OPT eligibility; part-time CPT does not."],
    who: "Authorized by: your DSO" },
  { name: "OPT", when: "Usually after graduation", title: "Optional Practical Training",
    sum: "Up to 12 months of work in your field of study, most often used right after you finish your degree.",
    points: ["File Form I-765 with USCIS as early as 90 days before your program end date and no later than 60 days after.", "You need the EAD card in hand before your first day of work.", "The job must relate to your major. It does not have to be the same employer each time.", "You may have up to 90 days of unemployment in total during OPT."],
    who: "Authorized by: USCIS (after DSO recommendation)" },
  { name: "STEM OPT", when: "After OPT", title: "STEM OPT extension",
    sum: "Twenty-four more months of work for graduates of degrees on the STEM Designated Degree Program List.",
    points: ["Your employer must use E-Verify.", "You and your employer complete a Form I-983 training plan.", "Apply before your current OPT ends.", "The total unemployment allowance grows to 150 days across OPT and STEM OPT."],
    who: "Authorized by: USCIS" },
  { name: "H-1B", when: "Longer term", title: "H-1B specialty occupation",
    sum: "A work visa your employer sponsors for a role that needs at least a bachelor’s degree in a specific field.",
    points: ["Most employers enter an annual lottery, with registration each March.", "Universities and some affiliated nonprofit and research organizations are cap-exempt and can file at any time of year.", "If your employer files on time, the cap-gap rule can keep your OPT valid while the H-1B petition is pending.", "Search which companies have sponsored before with the USCIS H-1B Employer Data Hub."],
    who: "Sponsored by: your employer" }
];
const stepsEl = document.getElementById('steps'), detailEl = document.getElementById('detail');
function showStage(i) {
  [...stepsEl.children].forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
  const s = stages[i];
  detailEl.innerHTML = `<div><p class="eyebrow">Stage ${i + 1} of 5</p><h3 style="margin-top:8px;">${s.title}</h3><p class="sum">${s.sum}</p><span class="who">${s.who}</span></div><ul>${s.points.map(p => `<li>${p}</li>`).join('')}</ul>`;
  try { localStorage.setItem('poe-stage', i); } catch (e) {}
}
stages.forEach((s, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'step'; b.setAttribute('role', 'tab'); b.id = 'stage-' + i;
  b.innerHTML = `<span class="n">STAGE ${String(i + 1).padStart(2, '0')}</span><strong>${s.name}</strong><span class="when">${s.when}</span>`;
  b.addEventListener('click', () => showStage(i));
  b.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const n = (i + (e.key === 'ArrowRight' ? 1 : stages.length - 1)) % stages.length;
      showStage(n); stepsEl.children[n].focus();
    }
  });
  stepsEl.appendChild(b);
});
let start = 1; try { const v = parseInt(localStorage.getItem('poe-stage'), 10); if (v >= 0 && v < stages.length) start = v; } catch (e) {}
showStage(start);
}
