// Browser checks (Playwright + a Chromium at SCROLLCRAFT_CHROME) against a running server at BASE (default localhost:4500).
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://localhost:4500/';
const b = await chromium.launch({ executablePath: process.env.SCROLLCRAFT_CHROME });
const fails = [];
const t = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { fails.push(name); console.log('FAIL', name, '-', e.message.split('\n')[0]); } };

// 1. No horizontal overflow at phone and desktop widths, on both pages, with every card open.
for (const page of ['', 'deepfake.html']) for (const w of [360, 390, 1280]) await t(`no sideways scroll on /${page} at ${w}px`, async () => {
  const p = await b.newPage({ viewport: { width: w, height: 800 } });
  await p.goto(BASE + page);
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.removeAttribute('name'); d.open = true; }));
  await p.waitForTimeout(400);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(over <= 0, `overflows by ${over}px`); await p.close();
});

// 2. The deepfake card is open on load and shows all 8 chart rows; opening another card closes it.
await t('cards: first open, exclusive accordion', async () => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(BASE);
  assert.equal(await p.locator('.gen:visible').count(), 8);
  await p.locator('details.card[name="work"] summary').nth(2).click(); await p.waitForTimeout(400);
  const open = await p.evaluate(() => [...document.querySelectorAll('details[name="work"]')].map(d => d.open));
  assert.deepEqual(open, [false, false, true, false, false]); await p.close();
});

// 3. Keyboard: a card summary is focusable and Enter toggles it.
await t('keyboard toggles a card', async () => {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(BASE);
  await p.focus('details[name="exp"] summary'); await p.keyboard.press('Enter');
  assert.ok(await p.evaluate(() => document.querySelector('details[name="exp"]').open)); await p.close();
});

await b.close();
if (fails.length) { console.error(`check-layout: ${fails.length} failing`); process.exit(1); }
console.log('check-layout: ok');
