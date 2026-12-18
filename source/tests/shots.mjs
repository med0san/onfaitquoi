import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.argv[2], out = process.argv[3];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.goto(url); await p.waitForTimeout(600);
await p.screenshot({ path: out + '/s1-seance.png' });
for (const t of ['programme','equipe']) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/s-${t}.png` }); }
const d = await b.newPage({ viewport: { width: 1440, height: 900 } });
await d.goto(url); await d.waitForTimeout(600); await d.screenshot({ path: out + '/s-desk.png' });
await b.close();
