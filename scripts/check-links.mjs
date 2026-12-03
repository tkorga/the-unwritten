// Checks every listing link and prints a report. It does not change the data files.
// Usage: node scripts/check-links.mjs        (Node 18+, no dependencies)
import { readFileSync } from 'node:fs';

const read = p => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url))).items;
const targets = [
  ...read('data/opportunities.json').map(o => ({ id: o.id, name: o.title, url: o.applicationUrl })),
  ...read('data/employers.json').map(e => ({ id: e.id, name: e.name, url: e.careersUrl })),
];
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function check(t) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(t.url, { redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': UA } });
    const moved = res.url.replace(/\/$/, '').split('#')[0] !== t.url.replace(/\/$/, '').split('#')[0];
    return { ...t, status: res.status, final: res.url, moved };
  } catch (err) {
    return { ...t, status: 0, error: err.name === 'AbortError' ? 'timeout' : err.message };
  } finally {
    clearTimeout(timer);
  }
}

const results = [];
const queue = [...targets];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) results.push(await check(queue.shift()));
}));

const groups = {
  broken: results.filter(r => r.status === 404 || r.status === 410 || r.status === 0),
  blocked: results.filter(r => r.status === 403),
  error: results.filter(r => r.status >= 400 && ![403, 404, 410].includes(r.status)),
  redirected: results.filter(r => r.status === 200 && r.moved),
};
console.log(`Checked ${results.length} links on ${new Date().toISOString().slice(0, 10)}`);
console.log(`ok ${results.filter(r => r.status === 200 && !r.moved).length} · redirected ${groups.redirected.length} · blocked ${groups.blocked.length} · errors ${groups.error.length} · broken ${groups.broken.length}`);
for (const [name, list] of Object.entries(groups)) {
  if (!list.length) continue;
  console.log(`\n${name.toUpperCase()}`);
  for (const r of list) console.log(`- [${r.status || r.error}] ${r.name} (${r.id})\n    ${r.url}${r.moved ? `\n    → ${r.final}` : ''}`);
}

// Open keep-alive connections would otherwise keep Node running.
process.exit(0);
