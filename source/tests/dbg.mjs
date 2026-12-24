import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.route(/ntfy/, r => r.fulfill({status:200, body:''}));
await ctx.route(/jsonblob|pollinations|ytimg|fonts|netlify/, r => r.abort());
const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(1500);
await p.evaluate(() => { state.me = 'med'; save(true); location.reload(); });
for (const t of [800, 1600, 2400, 3200, 4000, 6000]) { await p.waitForTimeout(800); console.log(t, await p.evaluate(() => [document.activeElement && document.activeElement.outerHTML.slice(0,80), $('#sheet').className, ($('#sheet-box').textContent || '').slice(0, 60)])); }
await b.close();
