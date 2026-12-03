// Interactive CPT checklist; progress is saved in this browser.
export function init() {

  const phases = [
    { title: 'Before you accept', items: [
      ['eligible', 'I have finished one full academic year in F-1 status', 'Some graduate programs that require an internship allow CPT from the first semester. Ask if yours does.'],
      ['asked', 'I asked my international office how CPT works at my school', 'Ask which forms they need and how long approval usually takes.'],
      ['employer', 'I told the employer I will use CPT and set a start date that allows time for approval', 'Employers who hire interns usually know CPT. A clear start date avoids last-minute stress.'] ] },
    { title: 'Gather your documents', items: [
      ['letter', 'An offer letter with the job title, duties, work address or remote location, start and end dates, and hours per week', 'Your DSO copies these details onto your I-20, so they must be exact.'],
      ['course', 'I enrolled in the internship course or credit my school uses for CPT', 'CPT must be part of your curriculum. Many schools use a 0- or 1-credit internship course.'],
      ['advisor', 'My faculty advisor or department approved the internship, if my school requires it', ''] ] },
    { title: 'Get authorized', items: [
      ['submitted', 'I submitted my CPT request to my DSO with all documents', ''],
      ['i20', 'I received my updated I-20 showing the employer, the dates, and part-time or full-time CPT', 'The CPT authorization is on page 2 of the I-20.'],
      ['match', 'I checked that the I-20 matches my offer letter exactly', 'Employer name, location and dates. Ask your DSO to fix any mistake before you start.'] ] },
    { title: 'Before your first day', items: [
      ['ssn', 'I applied for a Social Security number, if I don’t have one', 'Bring your passport, I-94 and the I-20 showing CPT to a Social Security office.'],
      ['i9', 'I completed Form I-9 with my employer', 'Your passport, I-94 and CPT I-20 together prove you can work.'],
      ['date', 'My first day is on or after the CPT start date on my I-20', 'Working even one day before the start date is unauthorized employment.'] ] },
    { title: 'During the internship', items: [
      ['changes', 'I tell my DSO before any change to employer, dates, hours or location', 'Extensions and changes need a new or updated authorization.'],
      ['hours', 'I stay within my approved hours', 'Part-time CPT is 20 hours a week or less. Full-time is more than 20.'],
      ['copies', 'I keep copies of my I-20, offer letter and pay stubs', 'You will need them for OPT, H-1B and green card applications later.'],
      ['report', 'I completed the course requirements after the internship', 'Often a short report or a supervisor evaluation.'] ] }
  ];
  const total = phases.reduce((n, p) => n + p.items.length, 0);
  let done = {};
  try { done = JSON.parse(localStorage.getItem('ue-cpt') || '{}') || {}; } catch (e) { done = {}; }
  const listEl = document.getElementById('cpt-list'), countEl = document.getElementById('cpt-count'), fillEl = document.getElementById('cpt-fill');
  listEl.innerHTML = phases.map((p, i) => `
    <div class="phase" data-phase="${i}">
      <div class="phase-head"><span class="n">STEP ${i + 1} OF ${phases.length}</span><h3>${p.title}</h3><span class="done-stamp" hidden>DONE</span></div>
      <ul class="items">${p.items.map(([id, t, d]) => `
        <li class="item"><label for="cpt-${id}"><input type="checkbox" id="cpt-${id}" data-id="${id}"><span><span class="t">${t}</span>${d ? `<span class="d">${d}</span>` : ''}</span></label></li>`).join('')}
      </ul>
    </div>`).join('');
  const boxes = [...listEl.querySelectorAll('input[type="checkbox"]')];
  function update() {
    const n = boxes.filter(b => b.checked).length;
    countEl.textContent = n === total ? `All ${total} done` : `${n} of ${total} done`;
    fillEl.style.width = (n / total * 100) + '%';
    listEl.querySelectorAll('.phase').forEach(ph => { const bs = [...ph.querySelectorAll('input')]; ph.querySelector('.done-stamp').hidden = !bs.every(b => b.checked); });
  }
  boxes.forEach(b => {
    b.checked = !!done[b.dataset.id];
    b.addEventListener('change', () => { done[b.dataset.id] = b.checked; try { localStorage.setItem('ue-cpt', JSON.stringify(done)); } catch (e) {} update(); });
  });
  document.getElementById('cpt-reset').addEventListener('click', () => { done = {}; boxes.forEach(b => { b.checked = false; }); try { localStorage.removeItem('ue-cpt'); } catch (e) {} update(); });
  update();
}
