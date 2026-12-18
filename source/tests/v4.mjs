import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.argv[2], out = process.argv[3], W = +(process.argv[4] || 390);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errors = [];
const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2 }); await ctx.route(/netlify\.app/, r => r.abort());
await ctx.route(/ntfy|jsonblob|pollinations/, r => r.request().method() === 'POST' ? r.fulfill({ status: 200, body: '{}' }) : r.abort());
const p = await ctx.newPage();
p.on('pageerror', e => errors.push('pageerror: ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load|ERR_/.test(m.text())) errors.push('console: ' + m.text()); });
await p.goto(url); await p.waitForTimeout(500);
await p.waitForTimeout(400); await p.evaluate(async () => { const m = member('med'); m.pin = await makePin('2580', 1); state.wkey = 'k'.repeat(30); loginAs('med'); }); await p.waitForTimeout(800);
// historique simulé sur 4 semaines
await p.evaluate(() => {
  const ex = { pushA: { dc_barre: [40, 8], dev_mil_halt: [14, 8], dci_halt: [16, 10] }, pullA: { rowing_barre: [40, 8], tractions: [30, 8] }, legsA: { squat_barre: [50, 8], leg_ext: [40, 12] }, pushB: { dci_smith: [35, 8] }, pullB: { tirage_vert: [45, 10] }, legsB: { sdt_roumain: [50, 8], hip_thrust: [60, 10] } };
  const mul = { med: 1, ilyes: .85, riri: .7 };
  for (let d = 27; d >= 1; d--) {
    const dt = addDays(new Date(), -d), k = dKey(dt), sid = sessionFor(k); if (!sid) continue;
    for (const mid of ['med', 'ilyes', 'riri']) {
      if (mid === 'ilyes' && d % 5 === 0) continue;
      const entries = {}; for (const [id, [kg, r]] of Object.entries(ex[sid] || {})) { const k2 = roundLoad(kg * mul[mid] * (1 + (27 - d) * 0.006), EX[id].k); entries[id] = [{ kg: k2, reps: r }, { kg: k2, reps: r }, { kg: k2, reps: r - 1 }]; }
      state.logs.push({ id: uid(), by: mid, date: k, ts: dt.getTime() + 18 * 36e5, sessionId: sid, name: SESSIONS[sid].name, entries: { [mid]: entries }, prs: d % 7 === 0 ? { [mid]: [Object.keys(entries)[0]] } : {}, rir: { [mid]: { [Object.keys(entries)[0]]: 2 } } });
    }
    const med = member('med'); med.weights.push({ d: k, kg: 76 - (27 - d) * 0.075 + (d % 3) * .15 });
    state.meals.push({ id: uid(), mid: 'med', day: k, ts: dt.getTime(), title: 'journée', kcal: 2250 + (d % 4) * 60, p: 160, c: 220, f: 70 });
  }
  state.logs.sort((a, b) => a.ts - b.ts); save(true); render(true);
});
await p.waitForTimeout(400);
await p.screenshot({ path: out + '/01-seance.png' });
// forme du jour
for (const [k, v] of [['s', 0], ['c', 0], ['e', 1]]) await p.click(`[data-act="ready"][data-k="${k}"][data-v="${v}"]`);
await p.waitForTimeout(300);
await p.locator('.ready').screenshot({ path: out + '/02-ready.png' });
await p.click('[data-act="readyfold"]'); await p.waitForTimeout(300);
const first = p.locator('.ex').first();
await first.screenshot({ path: out + '/03-ex.png' });
const n = await first.locator('[data-act="done"]').count();
for (let i = 0; i < n; i++) { await p.locator('.ex').first().locator('[data-act="done"]').nth(i).click(); await p.waitForTimeout(250); await p.click('#timer-stop'); }
await p.waitForTimeout(300);
await p.locator('.ex').first().locator('[data-act="rir"][data-v="3"]').click(); await p.waitForTimeout(300);
await p.locator('.ex').first().screenshot({ path: out + '/04-ex-done.png' });
await p.click('[data-act="finish"]'); await p.waitForTimeout(300); await p.click('[data-ans="0"]'); await p.waitForTimeout(1800); await p.evaluate(() => closeSheet(null)); await p.waitForTimeout(200);
console.log('lastlog rir/ready', await p.evaluate(() => { const l = state.logs[state.logs.length - 1]; return [l.rir, l.ready, l.name]; }));
// tuto
await p.click('[data-tab="jours"]'); await p.waitForTimeout(300);
await p.evaluate(() => openTuto('squat_barre')); await p.waitForTimeout(300);
console.log('sheetA', await p.evaluate(() => { const s = document.querySelector('#tuto-sch summary'); s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [Math.round(r.top), Math.round(r.height), e && (e.id || e.className || e.tagName)]; }));
await p.evaluate(() => { const o = closeSheet; window.closeSheet = function (v) { console.log('CLOSE ' + new Error().stack.split('\n').slice(1, 5).join(' | ')); return o(v); }; }); p.on('console', m => { if (m.text().startsWith('CLOSE')) console.log(m.text()); });
await p.evaluate(() => { for (const t of ['pointerdown', 'pointerup', 'click']) document.addEventListener(t, e => console.log('CLOSE ' + t + ' ' + Math.round(e.clientX) + ',' + Math.round(e.clientY) + ' ' + (e.target.id || e.target.className || e.target.tagName)), true); });
await p.click('#tuto-sch summary'); console.log('sheetB', await p.evaluate(() => document.getElementById('sheet').className)); await p.waitForTimeout(1300);
console.log('rects', await p.evaluate(async () => { const o = []; for (let i = 0; i < 4; i++) { const r = document.getElementById('tuto-sch').getBoundingClientRect(); o.push([Math.round(r.top), Math.round(r.height), document.getElementById('sheet-box').scrollTop]); await new Promise(r => requestAnimationFrame(r)); } return o; })); await p.screenshot({ path: out + '/05-tuto.png' });
await p.evaluate(() => { const s = document.getElementById('tp-scrub'); s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); s.value = 800; s.dispatchEvent(new Event('input', { bubbles: true })); }); await p.locator('#tuto-sch').scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
await p.screenshot({ path: out + '/05b-tuto-scrub.png' });
await p.click('[data-tp="speed"]'); await p.click('[data-tp="play"]'); await p.waitForTimeout(400);
await p.evaluate(() => closeSheet(null));
// labo
await p.click('[data-tab="labo"]'); await p.waitForTimeout(1200);
await p.screenshot({ path: out + '/06-labo.png', fullPage: true });
await p.locator('.bodymap .mz[data-k="pecs"] ellipse').first().click(); await p.waitForTimeout(400);
await p.screenshot({ path: out + '/07-muscle.png' });
await p.evaluate(() => closeSheet(null)); await p.waitForTimeout(2500);
const uk = p.locator('[data-act="usekcal"]').first(); if (await uk.count()) { await uk.click(); await p.waitForTimeout(300); }
console.log('override', await p.evaluate(() => [member('med').kcalOverride, macros(member('med'))]));
await p.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); }); await p.click('[data-act="report"]'); await p.waitForTimeout(3000);
const img = await p.evaluate(() => { const i = document.querySelector('#sheet-box img'); return i ? i.src.length : 0; });
console.log('report img bytes', img, await p.evaluate(() => document.querySelector('#sheet-box').textContent.slice(0, 150)));
if (img) await p.screenshot({ path: out + '/08-report.png' });
await p.evaluate(() => closeSheet(null));
await p.click('[data-tab="repas"]'); await p.waitForTimeout(500);
await p.screenshot({ path: out + '/09-repas.png' });
for (const t of ['seance', 'jours', 'repas', 'labo', 'profils']) {
  await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(250);
  const ov = await p.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.heat-scroll'); }).slice(0, 4).map(e => e.tagName + '.' + e.className); });
  if (ov.length) console.log('overflow', t, ov);
}
console.log('errors', errors);
await b.close();
