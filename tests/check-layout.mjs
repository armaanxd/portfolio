// Browser checks (Playwright + Brave/Chrome at SCROLLCRAFT_CHROME) against a running server at BASE (default localhost:4500).
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://localhost:4500/';
const b = await chromium.launch({ executablePath: process.env.SCROLLCRAFT_CHROME });
const fails = [];
const t = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { fails.push(name); console.log('FAIL', name, '-', e.message.split('\n')[0]); } };
const scrollPeak = async (p, frac) => {
  await p.evaluate(f => { const a = document.getElementById('breaks'); const top = a.getBoundingClientRect().top + scrollY;
    scrollTo(0, top + (a.offsetHeight - innerHeight) * f); }, frac);
  await p.waitForTimeout(1500);
};

// 1. Peak CTAs must be on-screen at short phone heights once the end card is in.
for (const [w, h] of [[390, 664], [375, 667], [360, 640]]) await t(`peak CTAs visible at ${w}x${h}`, async () => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(BASE); await p.waitForTimeout(500); await scrollPeak(p, 0.95);
  const r = await p.evaluate(() => { const s = document.querySelector('#breaks .df__stage').getBoundingClientRect();
    const l = document.querySelector('#breaks .df__links').getBoundingClientRect(); const ti = document.querySelector('.df__title').getBoundingClientRect();
    return { lb: l.bottom, sb: s.bottom, tt: ti.top, ft: document.querySelector('.folio').getBoundingClientRect().bottom }; });
  assert.ok(r.lb <= r.sb, `links bottom ${r.lb} > stage bottom ${r.sb}`);
  assert.ok(r.tt >= r.ft, `title top ${r.tt} under folio bar ${r.ft}`);
  await p.close();
});

// 3. Tabbing onto the peak's links reveals them.
await t('focused peak link is visible', async () => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(BASE); await p.waitForTimeout(500);
  await p.focus('#breaks .df__links a'); await p.waitForTimeout(800);
  const op = await p.evaluate(() => getComputedStyle(document.querySelector('#breaks .df__end')).opacity);
  assert.equal(op, '1'); await p.close();
});

// 5. Without JS, the hero, QuestFit notes and contact are readable.
await t('readable with JS disabled', async () => {
  const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  const p = await c.newPage(); await p.goto(BASE);
  const ops = await p.evaluate(() => ['.title__copy', '.qf__notes li:last-child', '.breath__line', '.close__title', '.close__text', '.gen']
    .map(s => [s, getComputedStyle(document.querySelector(s)).opacity]));
  for (const [s, o] of ops) assert.equal(o, '1', `${s} opacity ${o}`);
  await c.close();
});

// 6. Landing on #breaks (folio link, write-up back link) shows the chart, not empty axes.
await t('landing on #breaks shows the rows', async () => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(BASE + 'index.html#breaks'); await p.waitForTimeout(1500);
  const n = await p.evaluate(() => document.querySelectorAll('#breaks .gen.is-in').length);
  assert.equal(n, 8, `${n} of 8 rows shown`); await p.close();
});

await b.close();
if (fails.length) { console.error(`check-layout: ${fails.length} failing`); process.exit(1); }
console.log('check-layout: ok');
