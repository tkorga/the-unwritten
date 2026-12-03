// Glossary of visa and work-authorization terms.
export function init() {
const terms = [
  ["DSO", "Designated School Official. The person at your international office who manages your SEVIS record and authorizes CPT."],
  ["I-20", "Your Certificate of Eligibility. CPT approvals and OPT recommendations are printed on it."],
  ["SEVIS", "The government database that tracks your F-1 status, address and employment."],
  ["CPT", "Curricular Practical Training: off-campus work that is part of your degree, approved by your DSO."],
  ["OPT", "Optional Practical Training: up to 12 months of work in your field, approved by USCIS."],
  ["STEM OPT", "A 24-month OPT extension for graduates of STEM-designated degree programs."],
  ["EAD", "Employment Authorization Document: the card that proves your OPT is approved. Don’t start work without it."],
  ["I-765", "The USCIS form you file to apply for OPT and STEM OPT."],
  ["I-983", "The training plan you and your employer sign for STEM OPT."],
  ["E-Verify", "A federal system employers use to confirm work eligibility. Required for STEM OPT employers."],
  ["Cap-gap", "A rule that can keep your OPT valid while your employer’s H-1B petition is pending."],
  ["SSN", "Social Security number. You need it for payroll; apply once you have a job offer."]
];
document.getElementById('gloss').innerHTML = terms.map(([t, d]) => `<div class="term"><dt>${t}</dt><dd>${d}</dd></div>`).join('');
}
