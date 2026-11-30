// Static checks on the published set: privacy, motion budget, name-once, local refs, video hygiene.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import assert from 'node:assert/strict';
const walk = d => existsSync(d) ? readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]) : [];
const root = readdirSync('.').filter(f => /\.(html|css|js)$/.test(f));
const published = [...root, ...walk('data'), ...walk('assets')];
const text = f => readFileSync(f, 'utf8');
const textual = published.filter(f => /\.(html|css|js|json|svg|txt)$/.test(f));
const PHONE = /8287\s?532\s?386/;
for (const f of [...textual, ...walk('tools')]) assert.ok(!PHONE.test(text(f)), `phone number found in ${f}`);
for (const f of published.filter(f => /\.(css|js|html|svg)$/.test(f))) assert.ok(!/\binfinite\b/.test(text(f)), `infinite animation in ${f}`);
// visible "Armaan" exactly once in index.html body
const body = text('index.html').split(/<body[^>]*>/)[1]
  .replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
assert.equal((body.match(/Armaan/g) || []).length, 1, 'visible "Armaan" must appear exactly once in index.html');
for (const f of published.filter(f => f.endsWith('.html'))) {
  const h = text(f);
  for (const [, ref] of h.matchAll(/(?:src|href|poster|data-src|data-sc-src(?:-mobile)?)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#|data:)/.test(ref)) continue;
    const p = join(dirname(f), ref.split(/[?#]/)[0]);
    assert.ok(existsSync(p), `${f}: missing local file ${ref}`);
  }
  for (const [v] of h.matchAll(/<video[^>]*>/g)) {
    assert.match(v, /\bmuted\b/, `${f}: video not muted`); assert.match(v, /\bplaysinline\b/, `${f}: video lacks playsinline`);
    const poster = v.match(/poster="([^"]+)"/); assert.ok(poster, `${f}: video without poster`);
  }
}
// copy accuracy: the 2.6 GB was the app's whole process, not GPU memory; ADM (0.467) is within noise of chance
assert.ok(!/GB of GPU memory/.test(text('index.html')), 'index.html: "2.6 GB of GPU memory" is inaccurate');
assert.ok(!/worse than guessing/.test(text('site.css')), 'site.css: "worse than guessing" overclaims for ADM');
console.log(`check-site: ok (${published.length} published files)`);
