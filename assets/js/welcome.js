// Rotating multilingual welcome in the hero.
export function init() {
const greetings = [
  ["Welcome", "English"], ["እንኳን ደህና መጡ", "Amharic"], ["Karibu", "Swahili"], ["Bienvenue", "French"],
  ["欢迎", "Chinese"], ["स्वागत है", "Hindi"], ["أهلاً وسهلاً", "Arabic"], ["Bienvenido", "Spanish"],
  ["Akwaaba", "Twi"], ["환영합니다", "Korean"], ["Bem-vindo", "Portuguese"], ["Selamat datang", "Malay"]
];
const gw = document.getElementById('greetWord'), gl = document.getElementById('greetLang');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let gi = 0;
setInterval(() => {
  gi = (gi + 1) % greetings.length;
  if (reduce) { gw.textContent = greetings[gi][0]; gl.textContent = greetings[gi][1]; return; }
  gw.style.opacity = 0;
  setTimeout(() => { gw.textContent = greetings[gi][0]; gl.textContent = greetings[gi][1]; gw.style.opacity = 1; }, 300);
}, 2600);
}
