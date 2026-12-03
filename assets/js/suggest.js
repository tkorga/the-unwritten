// Suggestion form; submissions go to Formspree.
export function init() {
const form = document.getElementById('suggestForm'), statusEl = document.getElementById('sf-status'), sendBtn = document.getElementById('sf-send');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const program = document.getElementById('sf-program');
  if (!program.value.trim()) { statusEl.className = 'form-status err'; statusEl.textContent = 'Add the program or company name.'; program.focus(); return; }
  const emailIn = document.getElementById('sf-email');
  if (emailIn.value && !emailIn.checkValidity()) { statusEl.className = 'form-status err'; statusEl.textContent = 'Check your email address, or leave it empty.'; emailIn.focus(); return; }
  sendBtn.disabled = true; statusEl.className = 'form-status'; statusEl.textContent = 'Sending…';
  try {
    const res = await fetch('https://formspree.io/f/xzerlbyv', { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) });
    if (!res.ok) throw new Error('bad status');
    form.reset(); statusEl.className = 'form-status ok'; statusEl.textContent = 'Thank you! Your suggestion was sent.';
  } catch (err) {
    statusEl.className = 'form-status err'; statusEl.textContent = 'It didn’t send. Check your connection and try again.';
  } finally { sendBtn.disabled = false; }
});
}
