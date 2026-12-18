import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.route(/ntfy|jsonblob|pollinations/, r => r.abort());
const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('file:///home/claude/ofq2/index.html'); await p.click('[data-act="setme"][data-id="med"]');
await p.click('[data-tab="labo"]'); await p.waitForTimeout(500);
await p.evaluate(() => { const o = handleAct; window.__acts = []; document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) __acts.push(b.dataset.act); }, true); });
const st = () => p.evaluate(() => [document.querySelector('#sheet').className, document.querySelector('#sheet-box').textContent.slice(0, 30), __acts.join(',')]);
await p.locator('.bodymap .mz[data-k="pecs"] ellipse').first().click(); await p.waitForTimeout(300);
await p.evaluate(() => closeSheet(null)); await p.waitForTimeout(300);
await p.click('[data-act="report"]'); 
for (let i = 0; i < 6; i++) { await p.waitForTimeout(500); console.log(i, await st()); }
await b.close();
