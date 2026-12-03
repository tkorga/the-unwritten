// Frequently asked questions.
export function init() {
const faqs = [
  ["Can I do an unpaid internship off campus?", "Unpaid does not mean unauthorized. Most schools treat an off-campus internship related to your field as requiring CPT, paid or not. Ask your DSO before you agree to start."],
  ["When can I start CPT?", "Many schools require one full academic year in status first. Some graduate programs with required internships allow CPT from the first semester. Your school sets the process and timeline."],
  ["Does CPT use up my OPT?", "Part-time CPT does not affect OPT. Twelve months or more of full-time CPT makes you ineligible for OPT at that degree level."],
  ["Can I start working while my OPT application is pending?", "No. You can begin only after the EAD is approved and the start date on it has arrived."],
  ["Should I mention my visa on my résumé?", "No. Leave it off the résumé and answer the sponsorship question on the application honestly. Many students mention CPT or OPT eligibility in the cover letter or interview."],
  ["How do I find employers that sponsor?", "Search the USCIS H-1B Employer Data Hub for past sponsors, check whether an employer is cap-exempt, and ask alumni from your country where they work."]
];
document.getElementById('faqList').innerHTML = faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
}
