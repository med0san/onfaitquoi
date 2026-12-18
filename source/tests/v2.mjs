import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.argv[2], out = process.argv[3];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errors = [], R = {};
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on('pageerror', e => errors.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error' && !/fonts/.test(m.text())) errors.push('console: ' + m.text()); });
await p.goto(url); await p.waitForTimeout(700);
await p.screenshot({ path: out + '/01-onboarding.png' });
await p.click('[data-act="setme"][data-id="med"]'); await p.waitForTimeout(800);
// seed a previous Push B a week ago with lower weight to trigger a PR today
await p.evaluate(() => {
  const d = new Date(); d.setDate(d.getDate() - 7); const k = dKey(d);
  const d2 = new Date(); d2.setDate(d2.getDate() - 3); const k2 = dKey(d2);
  state.start = dKey(new Date(Date.now() - 20*864e5));
  state.logs = [
    { id: 'a1', date: k, ts: d.getTime(), sessionId: 'pushB', name: 'Push B', entries: { med: { dci_smith: [{kg:35,reps:8},{kg:35,reps:8},{kg:35,reps:8}] }, riri: { dci_smith: [{kg:30,reps:8}] } }, prs: {} },
    { id: 'a2', date: k2, ts: d2.getTime(), sessionId: 'pullB', name: 'Pull B', entries: { med: { tirage_vert: [{kg:45,reps:10}] } }, prs: { med: ['tirage_vert'] } }
  ];
  state.draft = null; save(true);
});
await p.reload(); await p.waitForTimeout(800);
R.h1 = await p.$eval('h1', e => e.textContent);
R.hint0 = await p.$eval('[data-i="0"] .hint', e => e.innerText);
R.ph0 = await p.$eval('[data-in="kg"][data-m="med"][data-i="0"][data-s="0"]', e => e.placeholder);
R.hint1 = await p.$eval('[data-i="1"] .hint', e => e.innerText);
await p.screenshot({ path: out + '/02-seance.png' });
// Riri present → bonus exercises
await p.click('[data-act="present"][data-id="riri"]'); await p.waitForTimeout(300);
R.bonus = await p.$$eval('.tag.bonus', a => a.map(x => x.textContent));
R.ririMainSets = await p.$$eval('[data-act="done"][data-m="riri"][data-i="0"]', a => a.length);
R.ririHint = await p.$$eval('[data-i="0"] .person .hint', a => a.map(x=>x.innerText)).catch(()=>null); R.x = await p.$eval('[data-i="0"] .person .hint', e => e.innerText).catch(()=>null);
// do med sets on ex 0 at 37.5 (placeholder) -> PR
for (const s of [0,1,2]) await p.click(`[data-act="done"][data-m="med"][data-i="0"][data-s="${s}"]`);
R.ring = await p.$eval('#ring-n', e => e.textContent) + '/' + await p.$eval('#ring-t', e => e.textContent);
await p.screenshot({ path: out + '/03-sets.png' });
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300);
await p.screenshot({ path: out + '/04-finisher.png' });
await p.click('[data-act="finish"]'); await p.waitForTimeout(300);
await p.click('#sheet [data-ans="0"]'); await p.waitForTimeout(700);
R.toast = await p.$eval('#toast', e => e.textContent);
await p.screenshot({ path: out + '/05-done.png' });
// Jours
await p.click('[data-tab="jours"]'); await p.waitForTimeout(1200);
await p.screenshot({ path: out + '/06-jours.png' });
R.prCells = await p.$$eval('.cell.pr', a => a.length);
R.missCells = await p.$$eval('.cell.miss', a => a.length);
await p.click('.mc.today'); await p.waitForTimeout(400);
await p.screenshot({ path: out + '/07-daysheet.png' });
await p.click('#sheet [data-close]'); await p.waitForTimeout(200);
await p.evaluate(() => window.scrollTo(0, 1100)); await p.waitForTimeout(300);
await p.screenshot({ path: out + '/08-jours-bas.png' });
// Repas
await p.click('[data-tab="repas"]'); await p.waitForTimeout(900);
await p.fill('#meal-title', 'Poulet riz brocolis');
await p.fill('#meal-recipe', '150 g poulet\n200 g riz cuit\n100 g brocoli\n1 c.à.s huile d\'olive\n2 oeufs\nbidule mystère');
await p.click('[data-act="calc"]'); await p.waitForTimeout(300);
R.kcal = await p.$eval('#mm-kcal', e => e.value);
await p.screenshot({ path: out + '/09-repas-calc.png', fullPage: true });
await p.click('[data-act="savemeal"]'); await p.waitForTimeout(800);
R.mealCount = await p.$$eval('.meal', a => a.length);
await p.screenshot({ path: out + '/10-repas.png' });
await p.click('[data-act="mealwho"][data-id="riri"]'); await p.waitForTimeout(800);
await p.screenshot({ path: out + '/11-riri.png' });
await p.click('[data-act="shake"]'); await p.waitForTimeout(500);
// Profils
await p.click('[data-tab="profils"]'); await p.waitForTimeout(1100);
await p.fill('#w-med', '75,2'); await p.click('[data-act="addweight"][data-id="med"]'); await p.waitForTimeout(400);
await p.screenshot({ path: out + '/12-profils.png', fullPage: true });
R.code = (await p.$eval('#exp', e => e.value)).length;
// overflow at 320
const q = await b.newPage({ viewport: { width: 320, height: 640 } });
q.on('pageerror', e => errors.push('320 ' + e.message));
await q.goto(url); await q.click('[data-act="setme"][data-id="all"]');
R.of = {};
for (const t of ['seance','jours','repas','profils']) { await q.click(`[data-tab="${t}"]`); await q.waitForTimeout(500);
  R.of[t] = await q.evaluate(() => { const W = innerWidth, bad = []; document.querySelectorAll('.app *').forEach(e => { if (e.closest('.heat-scroll')) return; const r = e.getBoundingClientRect(); if (r.width && r.right > W + 1) bad.push((e.className||e.tagName) + ':' + Math.round(r.right)); }); return [document.documentElement.scrollWidth - W, bad.slice(0,4)]; }); }
await q.click('[data-tab="seance"]'); await q.waitForTimeout(500); await q.screenshot({ path: out + '/13-320.png' });
const d = await b.newPage({ viewport: { width: 1440, height: 900 } });
await d.goto(url); await d.click('[data-act="setme"][data-id="all"]'); await d.waitForTimeout(900); await d.screenshot({ path: out + '/14-desk.png' });
console.log(JSON.stringify({ ...R, errors }, null, 1));
await b.close();
