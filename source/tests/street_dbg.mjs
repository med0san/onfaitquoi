import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const out = '/home/claude/v9shots', W = +(process.argv[2] || 390);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const bus = []; let nid = 0; const errs = [];
async function phone(name) {
  const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2 });
  await ctx.route(/ntfy\.sh/, r => {
    const u = r.request().url();
    if (r.request().method() === 'POST') { const j = JSON.parse(r.request().postData()); bus.push({ id: 'n' + (++nid), time: Math.floor(Date.now() / 1000), event: 'message', topic: j.topic, message: j.message }); return r.fulfill({ status: 200, body: '{}' }); }
    if (/\/sse/.test(u)) return r.abort();
    const topic = u.split('ntfy.sh/')[1].split('/')[0];
    return r.fulfill({ status: 200, body: bus.filter(x => x.topic === topic).map(x => JSON.stringify(x)).join('\n') });
  });
  await ctx.route(/jsonblob|pollinations|ytimg|netlify/, r => r.abort());
  await ctx.route(/generativelanguage/, r => {
    if (r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ models: [{ name: 'models/gemini-3.7-flash', supportedGenerationMethods: ['generateContent'] }] }) });
    const body = JSON.parse(r.request().postData()), hasImg = body.contents[0].parts.some(p => p.inline_data);
    const t = /ok":true/.test(body.contents[0].parts[0].text) ? '{"ok":true}' : JSON.stringify({ titre: 'Pâtes bolognaise', kcal: 720, proteines: 34, glucides: 95, lipides: 20, verdict: hasImg ? 'Photo vue : grosse assiette.' : 'texte', conseils: ['Moins de pâtes'] });
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }) });
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error' && !/net::|ERR_|Failed to load/.test(m.text())) errs.push(name + ' console ' + m.text()); });
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(500);
  return p;
}
const A = await phone('abderx');
await A.screenshot({ path: out + '/01-accueil.png' });
await A.click('[data-act="wizard"][data-mode="me"]'); await A.waitForTimeout(400);
await A.fill('#wz-name', 'Abderx'); await A.fill('#wz-h', '178'); await A.fill('#wz-w', '72'); await A.fill('#wz-a', '19');
await A.fill('#wz-push', '22'); await A.fill('#wz-pull', '6');
await A.fill('#wz-pin', '4826'); await A.fill('#wz-pin2', '4826');
await A.fill('#wz-gname', 'Street Sevran');
await A.screenshot({ path: out + '/02-wizard.png' });
await A.locator('#wz').screenshot({ path: out + '/02b-wizard-full.png' });
await A.click('[data-act="wzgo"]'); await A.waitForTimeout(1500);
const code = await A.evaluate(() => curGroup().code);
console.log('A group', await A.evaluate(() => JSON.stringify(curGroup())), 'topic', await A.evaluate(() => curTopic()), 'me', await A.evaluate(() => JSON.stringify(member(state.me))));
await A.screenshot({ path: out + '/03-code.png' });
await A.evaluate(() => closeSheet(null));
console.log('A schedule', await A.evaluate(() => [...Array(7)].map((_, i) => { const k = dKey(addDays(new Date(), i)); return k.slice(5) + ':' + sessionFor(k); }).join(' ')));
console.log('A fbA exos', await A.evaluate(() => SESSIONS.fbA.items.map(it => resolveEx(it[0], state.me)).join(', ')));
console.log('A fbB exos', await A.evaluate(() => SESSIONS.fbB.items.map(it => resolveEx(it[0], state.me)).join(', ')));
// séance d'un jour d'entraînement
await A.evaluate(() => { const d = [...Array(7)].map((_, i) => dKey(addDays(new Date(), i))).find(k => sessionFor(k)); newDraft(sessionFor(d)); state.draft.date = todayKey(); save(true); render(true); });
await A.waitForTimeout(500);
await A.screenshot({ path: out + '/04-seance.png' });
await A.locator('.ex').first().screenshot({ path: out + '/04b-ex.png' });
await A.locator('.ex').first().locator('[data-act="done"]').first().click(); await A.waitForTimeout(250); await A.click('#timer-stop');
await A.click('[data-act="finish"]'); await A.waitForTimeout(300); await A.click('[data-ans="0"]'); await A.waitForTimeout(2000); await A.evaluate(() => closeSheet(null));
// Jours
await A.click('[data-tab="jours"]'); await A.waitForTimeout(500);
await A.locator('h2', { hasText: 'La semaine type' }).scrollIntoViewIfNeeded(); await A.screenshot({ path: out + '/05-semaine.png' });
// Repas photo + Gemini
await A.click('[data-tab="profils"]'); await A.waitForTimeout(400);
await A.locator('#gkey').scrollIntoViewIfNeeded(); await A.fill('#gkey', 'AIzaSyTESTKEY1234567890abcdef'); await A.click('[data-act="gkeysave"]'); await A.waitForTimeout(1200);
console.log('gkey', await A.evaluate(() => [state.gkey, state.gmodel]));
await A.locator('h2', { hasText: /^Groupe$/ }).scrollIntoViewIfNeeded(); await A.screenshot({ path: out + '/06-profils.png' });
await A.click('[data-tab="repas"]'); await A.waitForTimeout(400);
fs.writeFileSync('/tmp/plat.jpg', fs.readFileSync('/tmp/plate.jpg'));
await A.setInputFiles('[data-in="photo"]', '/tmp/plat.jpg'); await A.waitForTimeout(2500);
console.log('meal draft', await A.evaluate(() => mealDraft && JSON.stringify({ t: mealDraft.title, k: mealDraft.kcal, p: mealDraft.p, v: mealDraft.aiVerdict })));
await A.locator('#calc-out').scrollIntoViewIfNeeded(); await A.screenshot({ path: out + '/07-photo-ia.png' });
// téléphone 2 rejoint
const X = await phone('xayen');
await X.click('[data-act="wizard"][data-mode="me"]'); await X.waitForTimeout(300);
await X.fill('#wz-name', 'Xayen'); await X.fill('#wz-h', '182'); await X.fill('#wz-w', '80');
await X.click('[data-wz="place"][data-v="street"]');
await X.uncheck('#wz-eq-dips'); await X.uncheck('#wz-eq-bar'); await X.check('#wz-eq-band');
await X.fill('#wz-push', '4'); await X.fill('#wz-pull', '0');
await X.fill('#wz-pin', '7391'); await X.fill('#wz-pin2', '7391');
await X.click('input[name="wz-g"][value="join"]'); await X.fill('#wz-gcode', code.toLowerCase());
await X.click('[data-act="wzgo"]'); await X.waitForTimeout(2500);
console.log('X pending', await X.evaluate(() => isPending()));
await A.evaluate(async () => { syncing = false; await syncNow(); }); await A.waitForTimeout(300);
await A.evaluate(() => { const fb = document.createElement('button'); fb.dataset.act = 'jacc'; fb.dataset.id = Object.keys(state.joinReq)[0]; handleAct(fb); }); await A.waitForTimeout(400);
console.log("DBG", await X.evaluate(async () => { syncing = false; try { await syncNow(); return "ok"; } catch (e) { return e.stack; } })); await X.waitForTimeout(1500);
console.log('X group', await X.evaluate(() => curGroup().code), 'members', await X.evaluate(() => state.members.map(m => m.name).join(',')));
console.log('X fbA exos', await X.evaluate(() => SESSIONS.fbA.items.map(it => resolveEx(it[0], state.me)).join(', ')));
await A.evaluate(() => syncNow()); await A.waitForTimeout(1500);
console.log('A voit', await A.evaluate(() => state.members.map(m => m.name).join(',')), 'X voit logs', await X.evaluate(() => state.logs.length));
// téléphone 3 : groupe Villepinte non pollué
const M = await phone('med');
console.log('Med group members', await M.evaluate(() => state.members.map(m => m.name).join(',')), await M.evaluate(() => curTopic()));
for (const [P, n] of [[A, 'A'], [X, 'X']]) for (const t of ['seance', 'jours', 'repas', 'labo', 'profils']) {
  await P.evaluate(() => closeSheet(null)); await P.click(`[data-tab="${t}"]`); await P.waitForTimeout(200);
  await P.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  const ov = await P.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.heat-scroll'); }).slice(0, 3).map(e => e.tagName + '.' + e.className); });
  if (ov.length) console.log('OVERFLOW', n, t, ov);
}
console.log('errors', errs);
await b.close();
