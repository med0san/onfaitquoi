import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 320, height: 640 } });
await ctx.route(/ntfy|jsonblob|pollinations/, r => r.abort());
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + process.argv[2]); await p.click('[data-act="setme"][data-id="riri"]'); await p.waitForTimeout(500);
for (const t of ['seance', 'jours', 'repas', 'profils']) {
  await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  const r = await p.evaluate(() => { const W = innerWidth; const bad = []; document.querySelectorAll('#app *').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 1 && r.width && !e.closest('.heat-scroll')) bad.push(e.tagName + '.' + e.className + ' ' + Math.round(r.right)); }); return { sw: document.documentElement.scrollWidth - W, bad: bad.slice(0, 5) }; });
  console.log(t, JSON.stringify(r));
}
await p.click('[data-tab="seance"]'); await p.click('.ex-thumb'); await p.waitForTimeout(500);
console.log('sheet', await p.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('#sheet *')].filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.className).slice(0, 4); }), errs);
await p.screenshot({ path: '/home/claude/v3shots/320-tuto.png' });
await b.close();
