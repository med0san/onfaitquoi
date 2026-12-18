import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage(); await p.goto('file://' + process.argv[2]);
await p.click('[data-tab="equipe"]');
const r1 = await p.evaluate(() => window.__back()); const h = await p.$eval('h1', e => e.textContent);
const r2 = await p.evaluate(() => window.__back());
console.log(r1, h, r2); await b.close();
