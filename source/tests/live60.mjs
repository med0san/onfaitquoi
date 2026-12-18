import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 390, height: 820 } })).newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
await p.goto('https://med0san.github.io/onfaitquoi/'); await p.waitForTimeout(4000);
console.log(await p.evaluate(async () => [BUILD, (await (await fetch(OFQ_API + 'push/key')).json()).pub.slice(0, 10), (await fetch(OFQ_API + 'chat/VILLEPINTE?since=0')).status, !!(navigator.serviceWorker && await navigator.serviceWorker.getRegistration())]), errs);
console.log(errs); await b.close();
