// Security-print pattern drawn behind the passport card.
export function init() {
const cv = document.getElementById('guilloche');
function drawGuilloche() {
  const r = cv.getBoundingClientRect(); if (!r.width) return;
  const dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  const col = css.getPropertyValue('--visa').trim() || '#0B7A78';
  const col2 = css.getPropertyValue('--seal').trim() || '#B0841E';
  const cx = r.width * 0.82, cy = r.height * 0.2;
  [[col, 120, 47, 60, 0.22], [col2, 90, 31, 44, 0.18], [col, 160, 61, 90, 0.12]].forEach(([color, R, rr, d, a]) => {
    c.strokeStyle = color; c.globalAlpha = a; c.lineWidth = 0.8; c.beginPath();
    for (let t = 0; t <= Math.PI * 2 * rr; t += 0.02) {
      const x = cx + (R - rr) * Math.cos(t) + d * Math.cos(((R - rr) / rr) * t);
      const y = cy + (R - rr) * Math.sin(t) - d * Math.sin(((R - rr) / rr) * t);
      t === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
  });
  c.globalAlpha = 0.10; c.strokeStyle = col; c.lineWidth = 0.6;
  for (let k = 0; k < 14; k++) {
    c.beginPath();
    for (let x = 0; x <= r.width; x += 4) {
      const y = r.height * 0.62 + k * 7 + Math.sin(x / 26 + k * 0.6) * 9;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
  }
}
drawGuilloche();
window.addEventListener('resize', drawGuilloche);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', drawGuilloche);
new MutationObserver(drawGuilloche).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
if (document.fonts) document.fonts.ready.then(drawGuilloche);
}
