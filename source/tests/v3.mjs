import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.argv[2], out = process.argv[3];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errors = [], posts = [], blobs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on('pageerror', e => errors.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error' && !/fonts|net::|Failed to load/.test(m.text())) errors.push('console: ' + m.text()); });
const today = new Date(); const pad = n => String(n).padStart(2, '0'); const tk = `${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}`;
const now = Math.floor(Date.now() / 1000);
const msg = (id, o, t) => JSON.stringify({ id, time: t || now - 600, event: 'message', topic: 'x', message: JSON.stringify(o) });
await ctx.route(/ntfy\.sh/, async r => {
  const u = r.request().url();
  if (r.request().method() === 'POST') { posts.push(JSON.parse(JSON.parse(r.request().postData()).message)); return r.fulfill({ status: 200, body: '{}' }); }
  if (/\/sse/.test(u)) return r.abort();
  return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: [
    msg('m1', { k: 'off', o: { mid: 'ilyes', date: tk }, n: "Ilyes ne vient pas aujourd'hui", from: 'ilyes' }),
    msg('m2', { k: 'log', log: { id: 'L9', by: 'riri', date: tk, ts: Date.now() - 3600e3, sessionId: 'pushA', name: 'Push A', entries: { riri: { dc_barre: [{ kg: 35, reps: 8 }] } }, prs: { riri: ['dc_barre'] } }, n: 'Riri a fini Push A : 1 record battu (Développé couché barre)', pr: true, from: 'riri' }),
    msg('m3', { k: 'dir', dir: { riri: 'BLOBRIRI' }, from: 'riri' })].join('\n') });
});
await ctx.route(/netlify\.app/, r => r.abort());
await ctx.route(/jsonblob\.com/, async r => {
  const m = r.request().method(), u = r.request().url(); blobs.push(m + ' ' + u.split('/').pop());
  const H = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'X-jsonblob-id,Location', 'content-type': 'application/json' };
  if (m === 'POST') return r.fulfill({ status: 201, headers: { ...H, 'X-jsonblob-id': 'BLOBMED' }, body: '{}' });
  if (m === 'PUT') return r.fulfill({ status: 200, headers: H, body: '{}' });
  if (/BLOBRIRI/.test(u)) return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ owner: 'riri', members: [{ id: 'riri', name: 'Riri', goal: 'pdm', color: '#ffe27a', height: 176, weight: 54, age: 20, curl: 8, hammer: 10, upd: Date.now(), weights: [{ d: tk, kg: 54.6 }] }], logs: [{ id: 'L8', by: 'riri', date: '2026-11-17', ts: Date.now() - 3 * 864e5, sessionId: 'legsB', name: 'Jambes B', entries: { riri: { hip_thrust: [{ kg: 50, reps: 10 }] } }, prs: {} }] }) });
  return r.fulfill({ status: 404, headers: H, body: '{}' });
});
await ctx.route(/pollinations/, async r => {
  const body = JSON.parse(r.request().postData()); const isMeal = /UN SEUL repas/.test(body.messages[1].content);
  const c = isMeal ? { titre: 'Poulet riz', kcal: 760, proteines: 52, glucides: 82, lipides: 20, verdict: 'Bon repas de sèche, il te reste de la place pour le dîner.', conseils: ['Garde la même portion de poulet.', 'Remplace l’huile par du citron.'] }
    : { titre: 'Omelette thon-riz', ingredients: [{ nom: 'œufs', quantite: '3' }, { nom: 'thon', quantite: '100 g' }, { nom: 'riz cuit', quantite: '150 g' }], kcal: 620, proteines: 55, glucides: 45, lipides: 22, etapes: ['Bats les œufs', 'Ajoute le thon', 'Sers avec le riz'], pourquoi: 'Beaucoup de protéines sans whey.' };
  r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify({ choices: [{ message: { content: JSON.stringify(c) } }] }) });
});
await p.goto(url); await p.waitForTimeout(600);
await p.screenshot({ path: out + '/01-login.png' });
await p.waitForTimeout(400); await p.evaluate(async () => { const m = member('med'); m.pin = await makePin('2580', 1); state.wkey = 'k'.repeat(30); loginAs('med'); }); await p.waitForTimeout(2500);
await p.screenshot({ path: out + '/02-seance.png', fullPage: false });
const chipTxt = await p.$$eval('.chip', cs => cs.map(c => c.textContent.replace(/\s+/g, ' ').trim()));
console.log('chips', chipTxt);
console.log('feed', await p.$$eval('.feed-item', f => f.map(x => x.textContent.trim())));
console.log('logs', await p.evaluate(() => state.logs.map(l => l.id)), 'dir', await p.evaluate(() => state.sync));
await p.click('.ex-thumb'); await p.waitForTimeout(900);
await p.screenshot({ path: out + '/03-tuto.png' });
await p.waitForTimeout(700); await p.screenshot({ path: out + '/03b-tuto.png' });
await p.click('[data-close]'); await p.waitForTimeout(300);
await p.click('.ex .check'); await p.waitForTimeout(300);
await p.click('#timer-stop');
await p.click('[data-act="finish"]'); await p.waitForTimeout(300); await p.click('[data-ans="0"]'); await p.waitForTimeout(3500); await p.evaluate(() => closeSheet(null)); await p.waitForTimeout(200);
console.log('posts', posts.map(x => x.k + ':' + (x.n || '')));
console.log('blobs', blobs);
console.log('mylogs', await p.evaluate(() => state.logs.filter(l => l.by === 'med').map(l => Object.keys(l.entries))));
await p.click('[data-tab="repas"]'); await p.waitForTimeout(500);
await p.fill('#meal-title', 'Poulet riz'); await p.fill('#meal-recipe', '150 g poulet\n200 g riz cuit\n1 c.à.s huile');
await p.click('[data-act="ai"]'); await p.waitForTimeout(1200);
await p.screenshot({ path: out + '/04-repas-ia.png', fullPage: true });
await p.fill('#coach-have', 'oeufs, thon, riz'); await p.click('[data-act="coach"][data-k="repas"]'); await p.waitForTimeout(1200);
await p.locator('.coach-out').scrollIntoViewIfNeeded(); await p.screenshot({ path: out + '/05-coach.png' });
await p.click('[data-act="coachadd"]'); await p.waitForTimeout(500);
console.log('meals', await p.evaluate(() => state.meals.map(m => m.title + ' ' + Math.round(m.kcal))));
await p.click('[data-tab="jours"]'); await p.waitForTimeout(800);
await p.screenshot({ path: out + '/06-jours.png', fullPage: true });
await p.click('[data-tab="profils"]'); await p.waitForTimeout(800);
await p.screenshot({ path: out + '/07-profils.png', fullPage: true });
const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
console.log('overflow', ov, 'errors', errors);
await b.close();
