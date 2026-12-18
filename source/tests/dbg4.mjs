import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.route(/ntfy|jsonblob|pollinations/, r => r.abort());
const p = await ctx.newPage();
await p.goto('file:///home/claude/ofq2/index.html'); await p.click('[data-act="setme"][data-id="med"]');
console.log(await p.evaluate(() => { const t = performance.now(); const c = weekReport(); const t1 = performance.now(); c.toDataURL('image/jpeg', .92); return [t1 - t, performance.now() - t1]; }));
await b.close();
