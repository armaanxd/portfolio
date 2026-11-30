// Asserts data/deepfake.json (and the server-rendered bars in index.html, once present) match the repo CSVs.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const R = process.env.DF_RESULTS || `${process.env.HOME}/Projects/deepfake-detector/results`;
const csv = f => Object.fromEntries(readFileSync(`${R}/${f}`, 'utf8').trim().split('\n').slice(1)
  .map(l => l.split(',')).map(c => [c[0], c]));
const r3 = x => Math.round(Number(x) * 1000) / 1000;
const A = csv('metrics_A.csv'), B = csv('metrics_B_match.csv'), S = csv('shortcut_metadata.csv');
assert.ok(existsSync('data/deepfake.json'), 'data/deepfake.json missing');
const d = JSON.parse(readFileSync('data/deepfake.json', 'utf8'));
assert.deepEqual(d.generators.map(g => g.id), ['sd14','sd15','wukong','midjourney','glide','vqdm','adm','biggan']);
for (const g of d.generators) {
  assert.equal(g.a, r3(A[g.id][2]), `${g.id}.a`);
  assert.equal(g.b, r3(B[g.id][2]), `${g.id}.b`);
  assert.equal(g.seen, ['sd14','sd15','wukong'].includes(g.id), `${g.id}.seen`);
}
const by = Object.fromEntries(d.generators.map(g => [g.id, g]));
assert.equal(by.biggan.a, 0.376); assert.equal(by.midjourney.b, 0.907);
assert.equal(d.shortcut.raw, 1); assert.equal(d.shortcut.matched, 0.52);
if (existsSync('index.html') && readFileSync('index.html', 'utf8').includes('<!-- bars:start -->')) {
  const html = readFileSync('index.html', 'utf8').split('<!-- bars:start -->')[1].split('<!-- bars:end -->')[0];
  const vals = [...html.matchAll(/data-auc="([\d.]+)"/g)].map(m => Number(m[1]));
  assert.deepEqual(vals, d.generators.flatMap(g => [g.a, g.b]), 'bars in index.html drift from data');
  const tags = Object.fromEntries([...html.matchAll(/<li class="gen[^"]*"[^>]*>\s*<span class="gen__name">([^<]+)[\s\S]*?<\/li>/g)].map(m => [m[1], (m[0].match(/data-tag="([^"]+)"/) || [])[1]]));
  assert.equal(tags.BigGAN, 'below chance'); assert.equal(tags.ADM, 'coin flip'); assert.equal(tags.Midjourney, undefined);
  const labels = [...html.matchAll(/<b>([\d.]+)<\/b>/g)].map(m => m[1]);
  const raw2 = (x) => (Math.round(Number(x) * 100) / 100).toFixed(2); // label = raw CSV value at 2dp, not the 3dp value re-rounded
  assert.deepEqual(labels, d.generators.flatMap(g => [raw2(A[g.id][2]), raw2(B[g.id][2])]), 'bar labels mis-rounded');
}
if (existsSync('deepfake.html') && readFileSync('deepfake.html', 'utf8').includes('<!-- table:start -->')) {
  const t = readFileSync('deepfake.html', 'utf8').split('<!-- table:start -->')[1].split('<!-- table:end -->')[0];
  const vals = [...t.matchAll(/<td class="num">([\d.]+)<\/td>/g)].map(m => Number(m[1]));
  assert.deepEqual(vals, d.generators.flatMap(g => [g.a, g.b]), 'table in deepfake.html drifts from data');
}
console.log('check-data: ok');
