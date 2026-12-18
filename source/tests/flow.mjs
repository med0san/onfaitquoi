import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.argv[2];
const out = process.argv[3];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto(url);
await page.screenshot({ path: out + '/m-seance-top.png' });
await page.screenshot({ path: out + '/m-seance-full.png', fullPage: true });
// Fill Med's first set on exercise 1 and tick it
await page.fill('[data-in="kg"][data-m="med"][data-idx="0"][data-s="0"]', '60');
await page.fill('[data-in="reps"][data-m="med"][data-idx="0"][data-s="0"]', '8');
await page.click('[data-act="done"][data-m="med"][data-idx="0"][data-s="0"]');
await page.waitForTimeout(400);
const timerOn = await page.$eval('#timer', el => el.classList.contains('on'));
// tick Med's sets 2,3 with placeholder autofill (kg empty -> no placeholder kg on first time; type values)
for (const s of [1,2]) { await page.fill(`[data-in="kg"][data-m="med"][data-idx="0"][data-s="${s}"]`, '60'); await page.click(`[data-act="done"][data-m="med"][data-idx="0"][data-s="${s}"]`); }
// Riri: 4 sets on main
const ririSets = await page.$$eval('[data-act="done"][data-m="riri"][data-idx="0"]', a => a.length);
const medSets = await page.$$eval('[data-act="done"][data-m="med"][data-idx="0"]', a => a.length);
// swap exercise 2
const before = await page.$eval('[data-idx="1"] h3', e => e.textContent);
await page.click('[data-act="swap"][data-idx="1"]');
const after = await page.$eval('[data-idx="1"] h3', e => e.textContent);
await page.screenshot({ path: out + '/m-after-swap.png' });
// finish
await page.click('[data-act="finish"]');
await page.waitForTimeout(300);
await page.screenshot({ path: out + '/m-dialog.png' });
await page.click('#dlg-acts button[data-i="0"]');
await page.waitForTimeout(400);
const title2 = await page.$eval('h1', e => e.textContent);
// reload: persistence + suggestion
await page.reload();
const hint = await page.$eval('[data-idx="0"] .person .hint', e => e.textContent).catch(()=>null);
// go to next sessions until back to Haut A? Instead check programme + history
await page.click('[data-tab="historique"]');
await page.screenshot({ path: out + '/m-histo.png', fullPage: true });
await page.click('[data-tab="programme"]');
await page.screenshot({ path: out + '/m-programme.png', fullPage: true });
await page.click('[data-act="choose"][data-id="hautA"]');
const hintA = await page.$eval('[data-idx="0"] .person .hint', e => e.innerText);
const ph = await page.$eval('[data-in="kg"][data-m="med"][data-idx="0"][data-s="0"]', e => e.placeholder);
await page.click('[data-tab="equipe"]');
await page.screenshot({ path: out + '/m-equipe.png', fullPage: true });
const code = await page.$eval('#exp', e => e.value);
// desktop
const d = await browser.newPage({ viewport: { width: 1440, height: 900 } });
d.on('pageerror', e => errors.push('desk pageerror: ' + e.message));
await d.goto(url);
await d.screenshot({ path: out + '/d-1440.png' });
// 320 overflow check
const s = await browser.newPage({ viewport: { width: 320, height: 640 } });
await s.goto(url);
const overflow = await s.evaluate(() => document.documentElement.scrollWidth - innerWidth);
console.log(JSON.stringify({ timerOn, ririSets, medSets, before, after, title2, hint, hintA, ph, codeLen: code.length, overflow320: overflow, errors }, null, 1));
await browser.close();
