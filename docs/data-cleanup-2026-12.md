# Data cleanup report, December 2026

Date: December 3, 2026. Scope: every listing collected from F-1 Internships (211 rows), after the audit in `audit-2026-12.md`.

## Result

| | Count |
|---|---|
| Rows collected | 211 |
| Opportunities after cleanup | 119 |
| Current (shown by default) | 105 |
| Archived (kept, hidden by default) | 14 |
| Employer career pages (separate file) | 48 |

Opportunity types (provisional, from titles and source categories): research 50, internship 51, fellowship 18. No listing is a verified full-time opening.

## What was verified

- **Links:** every URL was requested on Dec 3, 2026 with a normal browser request. Results across opportunities and employers: ok 73, redirected 46, blocked 28, broken 14, error 5, redirected-to-login 1.
- **Not verified:** current-cycle eligibility, deadlines, pay and sponsorship for any listing. No listing is marked *Confirmed eligible* or *Open now*. Every opportunity is *Previously eligible* (listed as open to F-1 students by F-1 Internships) until someone checks the program's current page and records the evidence and date.

## Merged duplicates

- Stanford Cardiovascular Institute Undergraduate Summer Research Program (Stanford Medicine Cardiovascular Institute): 2 entries → 1
- CPRIT CURE Summer Undergraduate Program (The University of Texas MD Anderson Cancer Center): 3 entries → 1
- Research in Industrial Projects for Students (RIPS) (University of California, Los Angeles): 2 entries → 1
- Summer Research Program (Texas A&M University College of Medicine): 2 entries → 1
- Summer STAR (Student Training And Research) Program (Augusta University): 2 entries → 1
- Summer Undergraduate Research Fellowship (SURF) (California Institute of Technology): 2 entries → 1
- VUSE Summer Research Program for Engineering Undergraduates (Vanderbilt University): 2 entries → 1

Duplicate URLs dropped while merging:

- CPRIT CURE Summer Undergraduate Program: dropped duplicate URL https://www.mdanderson.org/education-training/research-training/early-career-pathway-programs/summer-research-programs/programs/cprit-cure.html (HTTP 200)
- CPRIT CURE Summer Undergraduate Program: dropped duplicate URL https://www.mdanderson.org/education-training/research-training/early-career-pathway-programs/summer-research-programs/summer-undergraduate-research-program.html (HTTP 200)
- Research in Industrial Projects for Students (RIPS): dropped duplicate URL http://www.ipam.ucla.edu/programs/student-research-programs/research-in-industrial-projects-for-students-rips-2023-los-angeles/ (HTTP 200)
- Summer STAR (Student Training And Research) Program: dropped duplicate URL https://www.augusta.edu/gradschool/star/index.php (HTTP 200)

## Archived (kept in the data, hidden by default)

Archived means the page is gone or the listing names a past cycle. Nothing was deleted; the site can show these with the *Archived* filter.

- **Allen Institute Summer Internship Program** (Allen Institute): Link returned an error on 2026-12-03 (HTTP 404).
- **Amazon Business Unit Finance Summer Internship** (Amazon): Link returned an error on 2026-12-03 (HTTP 404).
- **Data Science for Social Good Fellowship** (Carnegie Mellon University): Link returned an error on 2026-12-03 (HTTP no response).
- **DuPont GOLD (Growth Opportunities Leading in Diversity) Program** (DuPont): Link returned an error on 2026-12-03 (HTTP 404).
- **Molecular Imaging Summer Program (MISP)** (Memorial Sloan Kettering Cancer Center): Link returned an error on 2026-12-03 (HTTP 404).
- **NIH-NIDDK/KUH Yale Summer Undergraduate Medical Research (SUMR)** (Yale School of Medicine): Link returned an error on 2026-12-03 (HTTP 404).
- **Quantitative Developer Internship** (Akuna Capital): Link returned an error on 2026-12-03 (HTTP 404).
- **Radiological Sciences Laboratory Internship Projects** (Stanford Medicine): Link returned an error on 2026-12-03 (HTTP 404).
- **Research in Industrial Projects for Students (RIPS)** (University of California, Los Angeles): Posting for a past cycle (2023).
- **Soft Materials for Applications in Sustainability and Healthcare Engineering (SMASH Engineering) REU** (University of Notre Dame): Posting for a past cycle (2023).
- **Summer Neuroscience Internship Program (SNIP)** (University of Florida): Link returned an error on 2026-12-03 (HTTP 404).
- **Summer Slatt Research** (University of Notre Dame): Link returned an error on 2026-12-03 (HTTP 404).
- **Summer Undergraduate Research Program** (University of Pittsburgh): Link returned an error on 2026-12-03 (HTTP 404).
- **Undergraduate Chemical & Mechanical Engineering Intern/Co-Op** (Henkel): Link returned an error on 2026-12-03 (HTTP 404).

## Links updated to their current address

Followed redirects to the final page, except where the redirect led to a login page.

- Access Assurance Intern (Data Protection - Access Assurance): https://careers.tiktok.com/campus/project/ams → https://lifeattiktok.com/earlycareers/ams
- Amazon Web Services Inc.: https://www.amazon.jobs/content/en/teams/amazon-web-services → https://atoz.amazon/en-us/jobs/teams/amazon-web-services
- American Heart Association - Undergraduate Student Fellowship (AHA-USF) Program: https://med.psu.edu/aha-usf → https://med.psu.edu/education/certificate-and-undergraduate/aha-usf
- Business internships: https://careers.google.com/students/business-internships/ → https://www.google.com/about/careers/applications/students/business-internships/
- Chemical Biology Summer Program (ChBSP): https://www.mskcc.org/education-training/high-school-college/chemical-biology-summer-program-chbsp → https://www.mskcc.org/education-training/summer-scientific-undergraduate-programs/chemical-biology-summer-program-chbsp
- CPRIT CURE Summer Undergraduate Program: https://www.mdanderson.org/education-training/degrees-programs/summer-research-programs/cprit-cure.html → https://www.mdanderson.org/education-training/research-training/early-career-pathway-programs/summer-research-programs/programs/cprit-cure.html
- CVS Pharmacy Inc.: https://jobs.cvshealth.com/corporate/ → https://jobs.cvshealth.com/us/en/home
- Cyber Security Intern (Security Tools Operations): https://careers.tiktok.com/campus/project/ams → https://lifeattiktok.com/earlycareers/ams
- Data Analytics for Science Immersion Experience (DASIE): https://www.cmu.edu/mcs/undergrad/programs/dasie/index.html → https://www.cmu.edu/mcs/academics/undergrad/dasie
- Deloitte Consulting LLP: https://apply.deloitte.com/careers/SearchJobs?3_5_3=477%2C478%2C480?icid=top_ → https://apply.deloitte.com/en_US/careers/SearchJobs?3_5_3=477%2C478%2C480%3Ficid%3Dtop_
- Elevance Health Inc.: https://careers.elevancehealth.com/en/ → https://careers.elevancehealth.com/
- Engineering Summer Program (ESP): https://www.mskcc.org/education-training/high-school-college/engineering-summer-program → https://www.mskcc.org/education-training/summer-scientific-undergraduate-programs/engineering-imaging-summer-program
- Engineering Summer Research Experiences (E-SURE) for Undergraduates: https://www3.nd.edu/~skumar5/resources/Summer-Reu-Page/SummerEngineeringREU.html → https://academicweb.nd.edu/~skumar5/resources/Summer-Reu-Page/SummerEngineeringREU.html
- Explore Microsoft: https://careers.microsoft.com/students/us/en/usexploremicrosoftprogram → https://careers.microsoft.com/v2/global/en/exploremicrosoft
- Finance Analyst (Treasury) Intern: https://www.chick-fil-a.com/en/careers → https://www.chick-fil-a.com/careers
- Fiserv Solutions LLC: https://www.careers.fiserv.com/ → https://careers.fiserv.com/us/en
- Global Talent Attraction Program: https://luddy.indiana.edu/research/student-research/fellowship.html → https://luddy.iu.edu/
- ITS Summer College Internship Program: https://your.yale.edu/work-yale/careers/internships/its-summer-college-internship-program → https://your.yale.edu/working-at-yale/careers/internships/it-summer-college-internship-program
- Leland Stanford Jr University (Stanford University): https://careersearch.stanford.edu/ → https://careersearch.stanford.edu/hcmUI/CandidateExperience/en/sites/stanford/
- LGS-SOAR Program: https://gs.emory.edu/diversity/programming/lgs-soar/index.html → https://gs.emory.edu/belonging/programming/lgs-soar/index.html
- LTIMindtree Limited: https://www.ltimindtree.com/us-careers/ → https://www.ltm.com/us-careers
- Mechanistic Biology Summer Program (MBSP): https://www.mskcc.org/education-training/high-school-college/mechanistic-biology-summer-program → https://www.mskcc.org/education-training/summer-scientific-undergraduate-programs/mechanistic-biology-summer-program
- Pathways Academy: https://www.apple.com/careers/us/students.html → https://www.apple.com/careers/us/work-at-apple/students.html
- PhD Internship Program: https://careers.tiktok.com/campus/project/ams → https://lifeattiktok.com/earlycareers/ams
- Program for Research in Markets & Organizations: https://www.hbs.edu/doctoral/primo/Pages/program-details.aspx → https://www.hbs.edu/doctoral/research-opportunities/primo
- RISE at Rutgers: https://grad.rutgers.edu/diversity-and-outreach/undergraduate-resources-and-summer-program/rise-rutgers → https://aresty.rutgers.edu/programs-funding/the-research-intensive-summer-experience
- Rosetta Commons Research Experience for Undergraduates: https://www.rosettacommons.org/about/intern → https://rosettacommons.org/education/reu/
- Salesforce Inc.: https://careers.salesforce.com/en/ → https://www.salesforce.com/company/careers/
- Scripps Research Translational Institute (SRTI): https://www.scripps.edu/science-and-medicine/translational-institute/education-and-training/student-research-internship/index.html → https://www.scripps.edu/science/translational-institute/education-training/student-research-internship-program/
- Software Development Engineer Internship: https://amazon.jobs/content/en/career-programs/student-programs/internships-for-students → https://atoz.amazon/en-us/jobs/career-programs/university/internships
- Software Engineering Internship: https://www.apple.com/careers/us/students.html → https://www.apple.com/careers/us/work-at-apple/students.html
- Strong Children’s Research Center Summer Program: https://www.urmc.rochester.edu/pediatrics/research/summer-training-program.aspx → https://www.urmc.rochester.edu/pediatrics/research/summer-training-program
- Summer MBA Internship Program: https://careers.tiktok.com/campus/project/ams → https://lifeattiktok.com/earlycareers/ams
- Summer Scholars Program: https://www.urmc.rochester.edu/education/graduate/summer-scholars.aspx → https://www.urmc.rochester.edu/education/graduate/summer-scholars
- Summer Undergraduate Research Fellowship (SURF): https://engineering.stanford.edu/students-academics/equity-and-inclusion-initiatives/prospective-graduate-programs/summer → https://engineering.stanford.edu/SURF
- Summer Undergraduate Research Fellowship (SURF): https://www.utsouthwestern.edu/education/graduate-school/research-opportunities/surf/ → https://gsbs.utsouthwestern.edu/research-opportunities/
- Summer Undergraduate Research Fellowships (SURF): https://www.physiology.org/ugsrf?SSO=Y → https://www.physiology.org/surf?SSO=Y
- Summer Undergraduate Research Internship Program (SURIP): https://med.psu.edu/surip → https://med.psu.edu/education/certificate-and-undergraduate/summer-undergrad-internship-surip
- Summer Undergraduate Research Program (SURP): https://www.sloankettering.edu/gerstner/summer-undergraduate-research/apply → https://www.mskcc.org/apply
- Summer Undergraduate Research Training (SMART) Program: https://www.bcm.edu/education/graduate-school-of-biomedical-sciences/programs/diversity/smart-program → https://www.bcm.edu/education/graduate-school-of-biomedical-sciences/degree-programs-and-certificates/smart-program
- Summer Undergraduate/Masters Internship Program: https://careers.tiktok.com/campus/project/ams → https://lifeattiktok.com/earlycareers/ams
- The Bank Internship Program (BIP): https://www.worldbank.org/en/about/careers/programs-and-internships/internship → https://www.worldbank.org/ext/en/careers/talent-programs/wbg-pioneers
- TikTok Inc.: https://careers.tiktok.com/ → https://lifeattiktok.com/
- VUSE - Summer Research Program for Engineering Undergraduate Students: https://www.vanderbilt.edu/immersion/vusrp/ → https://www.vanderbilt.edu/undergraduate-research/vusrp/
- Walmart Inc.: https://careers.walmart.com//corporate → https://careers.walmart.com/us/en/home/careers-areas/corporate
- Washington University in Sr. Louis: https://jobs.wustl.edu/ → https://jobs.washu.edu/

## Tracking parameters removed

- Amazon.com, Inc: https://www.amazon.jobs/en/search?offset=0&result_limit=10&sort=relevant&category_type=Fulfillment-center&distanceType=Mi&radius=24km&latitude=…
- Bloomberg L.P.: https://careers.bloomberg.com/job/search?_ga=2.264547852.2006882724.1720567973-1045439381.1720567973&_gl=1*yxo7qf*_gcl_au*OTY2NDg0NDUxLjE3MjA1Nj…
- Mayo Clinic: https://jobs.mayoclinic.org/?utm_source=google.com&utm_medium=paid_search&utm_campaign=Enterprise_2023&utm_content=search_engine&utm_term=372494255…
- Amazon.com, Inc.: the saved link was a filtered search (fulfillment jobs in California). Replaced with https://www.amazon.jobs/.

## Spelling and formatting fixes

- Fisterv Solutions LLC → Fiserv Solutions LLC
- Linkedin Corporation → LinkedIn Corporation
- Software Engineering Intership → Software Engineering Internship
- Varity of disciplines → Variety of disciplines
- Texas A & M College of Medicine → Texas A&M College of Medicine
- Purdue Univerisity → Purdue University
- Tiktok Inc. → TikTok Inc.
- Massachusets Institute of Technology → Massachusetts Institute of Technology
- Chick Fil-A → Chick-fil-A
- Chick-fil A → Chick-fil-A
- Rand → RAND Corporation
- University of Massachusets Amherst → University of Massachusetts Amherst
- University of California at Davis → University of California, Davis
- University of California Berkeley → University of California, Berkeley
- University of Conecticut → University of Connecticut

## Left unresolved (needs a person)

**Sites that block automated checks (HTTP 403).** The pages may be fine; open each one in a browser:

- Emory Research Experience for Undergraduates: https://www.mathcs.emory.edu/site/scicomp/REURET/
- Fermilab Computational Science Internship: https://internships.fnal.gov/fermilab-computational-science-internship/
- Fermilab Environmental Management Internship (FEMI): https://internships.fnal.gov/fermilab-environmental-management-internship/
- Givens Associates: https://www.anl.gov/education/givens-associates
- Graduate Research Program at ORNL (GRO): https://education.ornl.gov/GRO/
- Italian Student Program: https://internships.fnal.gov/italian-student-programs/
- LBNF/DUNE in South Dakota FSCF Internship: https://internships.fnal.gov/fermilab-lbnf-dune-far-site-internship/
- Lee Teng Undergraduate Fellowship in Accelerator Science and Engineering: https://www.anl.gov/aai/lee-teng-undergraduate-fellowship
- NSF Mathematical Sciences Graduate Internship: https://internships.fnal.gov/NSF-Mathematical-Sciences-Graduate-internship/
- Pathways to Computing Internship Program (PCIP): https://education.ornl.gov/pcip/#:~:text=The%20Pathways%20to%20Computing%20Internship,%2C%20computational%20science%2C%20and%20mathematics
- Quantum Computing Internship for Physics Undergraduates Program (QCIPU): https://internships.fnal.gov/quantum-computing-internship-for-physics-undergraduates-program/
- Summer Internship Program: https://www.hopkinsmedicine.org/som/pathway/sip.html
- Summer Internships in Science and Technology (SIST): https://internships.fnal.gov/summer-internships-in-science-and-technology-sist/
- Summer Research Internship: https://academics.business.columbia.edu/research-opportunities/summer-research-internship
- Summer Undergraduate Research Fellowship (SURF): https://medicine.umich.edu/dept/molecular-integrative-physiology/education/undergraduate-opportunities/summer-undergraduate-research-fellowship-surf
- Summer Undergraduate Research Program for Underrepresented Scholars (SURP4US): https://icahn.mssm.edu/education/non-degree/surp4us
- Twitter Internship Program: https://internshipprogram.splashthat.com/
- W.J. Cody Associates: https://www.anl.gov/education/wj-cody-associates
- Adobe Inc.: https://www.adobe.com/careers.html
- Applied Materials Inc.: https://www.appliedmaterials.com/us/en/careers.html
- Bloomberg L.P.: https://careers.bloomberg.com/job/search
- Cognizant Technology Solutions U.S. Corp: https://careers.cognizant.com/global-en/
- Fidelity Investments: https://jobs.fidelity.com/
- Ford Motor Company: https://corporate.ford.com/careers.html
- Intel Corporation: https://jobs.intel.com/en
- PWC Advisory Services LLC: https://www.pwc.com/us/en/careers.html
- Tata Consultancy SVCS Ltd: https://www.tcs.com/careers/united-states
- Tesla Inc.: https://www.tesla.com/careers

**Errors that may be temporary or bot blocking (HTTP 400/406/5xx).** Kept as current, flagged for a manual check:

- CODE2040 Fellows Program: HTTP 503
- Meta University: HTTP 400
- JPMorgan Chase Co.: HTTP 500
- Meta Platforms, Inc.: HTTP 400
- Uber Technologies Inc.: HTTP 406

**Redirect to a login page (link kept as it was):**

- Stanford ChEM-H Undergraduate Scholars Program: https://chemh.stanford.edu/training-education/undergraduate-programs/undergraduate-scholars-program → https://chemh.stanford.edu/user/login?destination=/undergraduate-scholars-program

**Other open questions:**

- Listing types (internship, research, fellowship) were assigned by rule from titles and source categories and are marked `typeReviewed: false`.
- Several TikTok and Apple listings share one general careers page. They describe past roles; check whether each role still exists.
- Deadlines are month and day from past cycles. They are shown as *last listed (past cycle)* and never as this year's dates.
- Descriptions are empty on purpose. They should be short original summaries written from each program's own page, not copied text.

## Attribution

Listings were first collected by Kutemwa Masafwa on F-1 Internships (https://kutemwamasafwa16.wixsite.com/lb1607628579276). Each record keeps a `source` field pointing to the page it came from. Employer sponsorship history refers to the USCIS H-1B Employer Data Hub, as cited by F-1 Internships; counts and years have not been checked here.
