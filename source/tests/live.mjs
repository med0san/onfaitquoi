import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--proxy-server=' + (process.env.HTTPS_PROXY || process.env.https_proxy || '')], });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors: true });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('https://onfaitquoi-app.netlify.app/', { timeout: 60000 }); await p.waitForTimeout(4000);
await p.waitForTimeout(500); console.log('BUILD', await p.evaluate(() => BUILD), 'sw', await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())), 'bandeau', await p.evaluate(() => !!document.querySelector('#upbar.on')));
await p.evaluate(() => webCheck(true)); await p.waitForTimeout(1500);
console.log('toast', await p.evaluate(() => $('#toast').textContent), 'errors', errs);
await b.close();
