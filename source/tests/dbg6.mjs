import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.route(/ntfy|jsonblob|pollinations/, r => r.abort());
const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('file:///home/claude/ofq2/index.html'); await p.click('[data-act="setme"][data-id="med"]');
await p.evaluate(() => openTuto('squat_barre')); await p.waitForTimeout(300); await p.click('#tuto-sch summary'); await p.waitForTimeout(800);
console.log(await p.evaluate(() => { const d = document.getElementById('tuto-sch'), s = document.getElementById('tp-scrub'); const r = s.getBoundingClientRect(); return [d.open, r.width, r.height, getComputedStyle(s).visibility, s.disabled]; }));
await b.close();
