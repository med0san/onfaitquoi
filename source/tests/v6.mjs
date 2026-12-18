import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const W = +(process.argv[2] || 390), out = '/home/claude/v6shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2 });
const posts = [];
await ctx.route(/ntfy\.sh/, r => { if (r.request().method() === 'POST') { posts.push(JSON.parse(JSON.parse(r.request().postData()).message)); return r.fulfill({ status: 200, body: '{}' }); } return r.abort(); });
await ctx.route(/jsonblob|pollinations|ytimg/, r => r.abort());
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
p.on('console', m => { if (m.type() === 'error' && !/net::|ERR_|Failed to load/.test(m.text())) errs.push('console ' + m.text()); });
await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(400); await p.evaluate(async () => { const m = member('med'); m.pin = await makePin('2580', 1); state.wkey = 'k'.repeat(30); loginAs('med'); }); await p.waitForTimeout(1800);
await p.click('[data-act="hidenotif"]').catch(() => {});
// historique
await p.evaluate(() => {
  const ex = { pushA: { dc_barre: [40, 8] }, pullA: { rowing_barre: [40, 8] }, legsA: { squat_barre: [50, 8] }, pushB: { dci_smith: [35, 8] }, pullB: { tirage_vert: [45, 10] }, legsB: { hip_thrust: [60, 10] } };
  for (let d = 27; d >= 1; d--) { const dt = addDays(new Date(), -d), k = dKey(dt), sid = sessionFor(k); if (!sid) continue;
    const en = {}; for (const [id, [kg, r]] of Object.entries(ex[sid])) { const v = roundLoad(kg * (1 + (27 - d) * .01), EX[id].k); en[id] = [{ kg: v, reps: r }, { kg: v, reps: r }]; }
    state.logs.push({ id: uid(), by: 'med', date: k, ts: dt.getTime() + 18 * 36e5, sessionId: sid, name: SESSIONS[sid].name, entries: { med: en }, prs: {} }); }
  state.logs.sort((a, b) => a.ts - b.ts); save(true); render(true);
});
const full = await p.$$eval('.ex', x => x.length);
await p.click('[data-act="express"]'); await p.waitForTimeout(300);
const exp = await p.$$eval('.ex', x => x.length);
console.log('exercices complet/express', full, exp, 'ring', await p.textContent('#ring-t'));
await p.locator('.express').screenshot({ path: out + '/express.png' });
await p.click('[data-act="express"]'); await p.waitForTimeout(300);
// historique exo
await p.locator('.ex-name').first().click(); await p.waitForTimeout(400);
await p.screenshot({ path: out + '/hist.png' });
console.log('hist', await p.evaluate(() => document.querySelector('#sheet-box h3').textContent + ' / svg=' + !!document.querySelector('.hist-svg')));
await p.click('[data-close]'); await p.waitForTimeout(200);
// course
await p.locator('[data-act="run"]').first().click(); await p.waitForTimeout(300);
await p.click('[data-rt="long"]'); await p.fill('#run-km', '12,5'); await p.fill('#run-t', '1:10:00');
console.log('pace', await p.textContent('#run-pace'));
await p.click('[data-act="runsave"]'); await p.waitForTimeout(2200);
console.log('runs', await p.evaluate(() => JSON.stringify(state.runs)), 'post', JSON.stringify(posts.filter(x => x.k === 'run').map(x => x.n)));
console.log('troph popup', await p.evaluate(() => document.getElementById('sheet').classList.contains('on') && document.querySelector('#sheet-box').textContent.replace(/\s+/g, ' ').slice(0, 80)));
await p.screenshot({ path: out + '/troph-pop.png' });
await p.evaluate(() => closeSheet(null));
// séance: une série + fin
await p.locator('.ex').first().locator('[data-act="done"]').first().click(); await p.waitForTimeout(250); await p.click('#timer-stop');
await p.click('[data-act="finish"]'); await p.waitForTimeout(300); await p.click('[data-ans="0"]'); await p.waitForTimeout(2200);
console.log('after finish popup', await p.evaluate(() => document.getElementById('sheet').classList.contains('on') && document.querySelector('#sheet-box').textContent.replace(/\s+/g, ' ').slice(0, 80)));
await p.evaluate(() => closeSheet(null));
// repas eau
await p.click('[data-tab="repas"]'); await p.waitForTimeout(400);
for (let i = 0; i < 3; i++) { await p.locator('[data-act="water"][data-v="500"]').click(); await p.waitForTimeout(120); }
await p.locator('.card', { hasText: 'Eau' }).first().screenshot({ path: out + '/eau.png' });
console.log('eau', await p.evaluate(() => JSON.stringify(state.water)));
// profils mensurations
await p.click('[data-tab="profils"]'); await p.waitForTimeout(400);
await p.locator('[data-act="meas"]').first().click(); await p.waitForTimeout(300);
await p.fill('#ms-taille', '84'); await p.fill('#ms-cuisse', '58,5'); await p.fill('#ms-hanches', '98');
await p.click('[data-act="meassave"]'); await p.waitForTimeout(400);
await p.evaluate(() => { const m = member('med'); m.meas.unshift({ d: dKey(addDays(new Date(), -21)), taille: 87, cuisse: 60, hanches: 100 }); save(true); closeSheet(null); render(true); });
await p.waitForTimeout(300);
await p.locator('.card', { hasText: 'Mensurations' }).first().screenshot({ path: out + '/meas.png' });
// labo
await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
await p.click('[data-tab="labo"]'); await p.waitForTimeout(800);
await p.locator('h2', { hasText: 'Course' }).scrollIntoViewIfNeeded();
await p.screenshot({ path: out + '/labo-run.png' });
await p.locator('h2', { hasText: 'Trophées' }).scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, 300));
await p.screenshot({ path: out + '/labo-troph.png' });
for (const t of ['seance', 'jours', 'repas', 'labo', 'profils']) {
  await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(250);
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  const ov = await p.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.heat-scroll'); }).slice(0, 4).map(e => e.tagName + '.' + e.className); });
  if (ov.length) console.log('OVERFLOW', t, ov);
}
console.log('errors', errs);
await b.close();
