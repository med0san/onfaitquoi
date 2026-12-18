import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const w of [320, 360]) for (const t of ['seance','programme','historique','equipe']) {
  const p = await b.newPage({ viewport: { width: w, height: 640 } });
  await p.goto('file://' + process.argv[2]);
  await p.click(`[data-tab="${t}"]`);
  const r = await p.evaluate(() => { const W = innerWidth; const bad = []; document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 1 && r.width) bad.push(e.tagName + '.' + e.className + ' ' + Math.round(r.right)); }); return { sw: document.documentElement.scrollWidth - W, bad: bad.slice(0, 5) }; });
  console.log(w, t, JSON.stringify(r));
  await p.close();
}
await b.close();
