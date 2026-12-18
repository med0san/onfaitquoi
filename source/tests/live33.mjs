import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 390, height: 820 } })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('https://med0san.github.io/onfaitquoi/'); await p.waitForTimeout(4000);
console.log(await p.evaluate(async () => [BUILD, (await (await fetch(OFQ_API + 'push/key')).json()).pub.slice(0, 10), (await (await fetch(OFQ_API + 'chat/VILLEPINTE?since=' + (Date.now() - 3600e3))).json()).msgs.length, !!(navigator.serviceWorker && await navigator.serviceWorker.getRegistration())]), errs);
await b.close();
