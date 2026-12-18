import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const W of [360, 412]) {
const ctx = await b.newContext({ viewport: { width: W, height: 800 }, deviceScaleFactor: 2 });
await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|netlify|generativelanguage/, r => r.abort());
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(600);
await p.evaluate(async () => {
  ['Salim', 'Saad', 'IPPO', 'Abdelkarim'].forEach((n, i) => { state.members.push(Object.assign({}, member('ilyes'), { id: 'x' + i, name: n, color: ['#f9a8d4', '#5eead4', '#c6f19d', '#fdba74'][i], pin: null, upd: 1 })); curGroup().roster.push('x' + i); });
  const m = member('med'); m.pin = await makePin('2580', 1); state.wkey = 'k'.repeat(30); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs('med');
});
await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
for (const t of ['jours', 'labo']) {
  await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(400);
  await p.click('.seg [data-id="x3"]').catch(() => p.evaluate(() => { const bt = document.querySelector('.seg [data-id="x3"]'); bt && bt.click(); })); await p.waitForTimeout(500);
  const r = await p.evaluate(() => ({ docW: document.documentElement.scrollWidth, win: innerWidth, scrollX, segScroll: document.querySelector('.seg').scrollLeft, selVisible: (() => { const s = document.querySelector('.seg'), on = s.querySelector('[aria-pressed="true"]'), a = s.getBoundingClientRect(), o = on.getBoundingClientRect(); return o.left >= a.left - 1 && o.right <= a.right + 1; })() }));
  console.log(W, t, JSON.stringify(r));
  await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: `/home/claude/audit/seg-${t}-${W}.png` });
}
console.log('errors', errs); await ctx.close(); }
await b.close();
