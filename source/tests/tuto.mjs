import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.argv[2], out = process.argv[3];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(400);
const ids = await p.evaluate(() => Object.keys(EX));
for (let page = 0; page * 9 < ids.length; page++) {
  await p.evaluate(([list]) => {
    document.body.innerHTML = '<div id="g" style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#0b0d10;padding:6px">' + list.map(id => `<div style="background:#14171c;color:#ccc;font:11px sans-serif;padding:2px"><div>${id}</div><div style="display:flex">${[0, .5, 1].map(t => `<div style="width:33%">${tutoSVG(id, t)}</div>`).join('')}</div></div>`).join('') + '</div>';
  }, [ids.slice(page * 9, page * 9 + 9)]);
  await p.locator('#g').screenshot({ path: `${out}/grid${page}.png` });
}
console.log(ids.length, 'missing:', await p.evaluate(() => Object.keys(EX).filter(id => !ANIM[id])), errs);
await b.close();
