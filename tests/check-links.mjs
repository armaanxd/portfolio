// Fetches every external href/src in the published pages; fails on any status >= 400. BASE=<url> checks a live deploy's pages instead of local files.
import { readFileSync, readdirSync } from 'node:fs';
const BASE = process.env.BASE;
const pages = readdirSync('.').filter(f => f.endsWith('.html'));
const html = await Promise.all(pages.map(async p => BASE ? (await fetch(new URL(p, BASE))).text() : readFileSync(p, 'utf8')));
const urls = new Set(html.flatMap(h => [...h.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g)].map(m => m[1].replaceAll('&amp;', '&')))
  .filter(u => !u.startsWith('https://fonts.g')));
if (BASE) pages.forEach(p => urls.add(new URL(p, BASE).href)), urls.add(new URL('assets/Armaan_Singh_Resume.pdf', BASE).href);
let bad = 0;
for (const u of urls) {
  let s;
  try { s = (await fetch(u, { method: 'HEAD', redirect: 'follow' })).status;
        if (s >= 400) s = (await fetch(u, { redirect: 'follow' })).status; } catch (e) { s = String(e.cause?.code || e); }
  const ok = typeof s === 'number' && s < 400; if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'BAD'} ${s} ${u}`);
}
if (bad) { console.error(`check-links: ${bad} broken`); process.exit(1); }
console.log(`check-links: ok (${urls.size} urls)`);
