import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const out = '/home/claude/v12shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const bus = []; let nid = 0; const errs = [];
const log = (...a) => console.log(...a);
async function phone(name, init) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.route(/ntfy\.sh/, r => {
    const u = r.request().url();
    if (r.request().method() === 'POST') { const j = JSON.parse(r.request().postData()); bus.push({ id: 'n' + String(++nid).padStart(5, '0'), time: Math.floor(Date.now() / 1000), event: 'message', topic: j.topic, message: j.message }); return r.fulfill({ status: 200, body: '{}' }); }
    if (/\/sse/.test(u)) return r.abort();
    const topic = u.split('ntfy.sh/')[1].split('/')[0], since = new URL(u).searchParams.get('since');
    const after = since && since.startsWith('n') ? since : null;
    return r.fulfill({ status: 200, body: bus.filter(x => x.topic === topic && (!after || x.id > after)).map(x => JSON.stringify(x)).join('\n') });
  });
  await ctx.route(/jsonblob|pollinations|ytimg|fonts|netlify/, r => r.abort());
  if (init) await ctx.addInitScript(s => { if (!localStorage.getItem('onfaitquoi-v2')) localStorage.setItem('onfaitquoi-v2', s); }, init);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error' && !/net::|ERR_|Failed to load/.test(m.text())) errs.push(name + ' console ' + m.text()); });
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(2200);
  return p;
}
const loggedAs = id => JSON.stringify({ v: 2, start: '2026-12-01', me: id, present: [id], members: null, draft: null, logs: [], meals: [], seenInstall: true, notif: { on: false, hour: '17:30', asked: true, hide: true } });
// state with default members: build from page defaults
async function typePin(p, code) { for (const c of code) { await p.click(`#pin [data-act="pin"][data-v="${c}"]`); await p.waitForTimeout(60); } await p.waitForTimeout(900); }
const sync = p => p.evaluate(async () => { syncing = false; await syncNow(); });

// 1) Med (déjà connecté avant la mise à jour) -> doit créer son code
const M = await phone('med', null);
await M.evaluate(() => { state.me = 'med'; state.present = ['med']; save(true); location.reload(); }); await M.waitForTimeout(2600);
log('Med: feuille code ouverte', await M.evaluate(() => !!document.querySelector('#pin')));
await M.screenshot({ path: out + '/01-creer-code.png' });
await typePin(M, '1111'); log('code trop facile ->', await M.evaluate(() => pinFlow && pinFlow.err));
await typePin(M, '2580'); await typePin(M, '2580');
log('Med pin set', await M.evaluate(() => pinSet(member('med')) && state.auth === member('med').pin.hash));
await sync(M);
log('Med leader', await M.evaluate(() => isLeader()), 'roster msg', bus.some(x => JSON.parse(x.message).k === 'roster'));
// 2) Ilyes
const I = await phone('ilyes');
await I.evaluate(() => { state.me = 'ilyes'; state.present = ['ilyes']; save(true); location.reload(); }); await I.waitForTimeout(2600);
await typePin(I, '1357'); await typePin(I, '1357'); await sync(I);
// 3) nouveau téléphone : connexion de Med avec son code
const N = await phone('nouveau');
await N.waitForTimeout(1500);
await N.screenshot({ path: out + '/02-connexion.png' });
await N.click('[data-act="login"][data-id="med"]'); await N.waitForTimeout(1500);
log('N: pavé login', await N.evaluate(() => pinFlow && pinFlow.mode));
await typePin(N, '0000'); log('mauvais code ->', await N.evaluate(() => pinFlow && pinFlow.err), 'me', await N.evaluate(() => state.me));
await N.screenshot({ path: out + '/03-mauvais-code.png' });
await typePin(N, '2580'); log('bon code -> me', await N.evaluate(() => state.me));
// 4) Karim demande à rejoindre Fitness Park
const K = await phone('karim');
await K.click('[data-act="wizard"][data-mode="me"]'); await K.waitForTimeout(300);
await K.click('[data-wz="place"][data-v="salle"]');
await K.fill('#wz-name', 'Karim'); await K.fill('#wz-h', '180'); await K.fill('#wz-w', '78');
await K.fill('#wz-pin', '4826'); await K.fill('#wz-pin2', '4826');
log('K grp radio', await K.evaluate(() => document.querySelector('[name="wz-g"]:checked').value));
await K.locator('#wz').screenshot({ path: out + '/04-wizard.png' });
await K.click('[data-act="wzgo"]'); await K.waitForTimeout(1800);
log('K pending', await K.evaluate(() => isPending()), 'membres vus', await K.evaluate(() => teamMembers().map(m => m.name).join(',')));
await K.screenshot({ path: out + '/05-attente.png' });
await sync(M); await M.evaluate(() => { closeSheet(null); go('profils'); }); await M.waitForTimeout(500);
log('Med demandes', await M.evaluate(() => Object.keys(state.joinReq).length));
await M.locator('h2', { hasText: 'leader' }).scrollIntoViewIfNeeded(); await M.screenshot({ path: out + '/06-demandes.png' });
await M.click('[data-act="jacc"]'); await M.waitForTimeout(500);
await sync(K); await K.waitForTimeout(600);
log('K accepté', !(await K.evaluate(() => isPending())), 'K voit', await K.evaluate(() => teamMembers().map(m => m.name).join(',')));
await sync(I); log('Ilyes voit', await I.evaluate(() => teamMembers().map(m => m.name).join(',')));
// 5) tentative de triche : Ilyes publie une séance et un profil au nom de Med
await I.evaluate(() => { publish({ k: 'log', log: { id: 'fake1', by: 'ilyes', date: todayKey(), ts: Date.now(), sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg: 1, reps: 1 }] } }, prs: {} } }); publish({ k: 'prof', m: Object.assign({}, member('med'), { name: 'Med le nul', upd: Date.now() + 1e6 }) }); });
await I.evaluate(() => { const l = { id: 'fake2', by: 'med', date: todayKey(), ts: Date.now(), sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg: 999, reps: 1 }] } }, prs: {} }; publish({ k: 'log', log: l }); });
await M.waitForTimeout(300); await sync(M);
log('triche ignorée', await M.evaluate(() => !state.logs.some(l => /fake/.test(l.id)) && member('med').name === 'Med'));
// 6) séances identiques + machine prise partagée
log('Push A Med = Riri', await M.evaluate(() => JSON.stringify(items('pushA', 'seche').map(x => x.ex)) === JSON.stringify(items('pushA', 'pdm').map(x => x.ex))), await M.evaluate(() => items('pushA', 'seche').length));
await M.evaluate(() => { newDraft('pushA'); save(true); go('seance'); });
await I.evaluate(() => { closeSheet(null); newDraft('pushA'); save(true); go('seance'); });
await M.waitForTimeout(400); await M.click('[data-act="swap"][data-i="0"]'); await M.waitForTimeout(400);
const medEx = await M.evaluate(() => slotEx(state.draft, 0));
await sync(I); await I.waitForTimeout(400);
log('swap partagé', medEx, '->', await I.evaluate(() => slotEx(state.draft, 0)));
await I.screenshot({ path: out + '/07-seance-ilyes.png' });
// 7) Med ne peut pas modifier Ilyes
await M.evaluate(() => go('profils')); await M.waitForTimeout(300);
log('Modifier visible pour', await M.evaluate(() => [...document.querySelectorAll('details.acc summary b')].filter(x => x.textContent === 'Modifier').length), 'poids inputs', await M.evaluate(() => [...document.querySelectorAll('[data-act="addweight"]')].map(x => x.dataset.id).join(',')));
// 8) Med réinitialise le code de Ilyes
await M.evaluate(async () => { const fb = document.createElement('button'); fb.dataset.act = 'pinreset'; fb.dataset.id = 'ilyes'; window.ask = async () => true; });
await M.evaluate(() => { const m = member('ilyes'); const v = ((m.pin && m.pin.v) || 0) + 1; m.pin = { v, reset: true, at: Date.now() }; save(true); publish({ k: 'pinreset', id: 'ilyes', v }); });
await sync(I); await I.waitForTimeout(800);
log('Ilyes doit recréer son code', await I.evaluate(() => pinFlow && pinFlow.mode));
// 9) le nouveau téléphone (Med) est déconnecté si Med change son code
await M.evaluate(async () => { const m = member('med'); const p = await makePin('3691', m.pin.v + 1); m.pin = p; state.auth = p.hash; touch(m); save(true); publish({ k: 'prof', m }); });
await sync(N); await N.waitForTimeout(600);
log('N déconnecté après changement de code', await N.evaluate(() => state.me));
console.log('errors', errs);
await b.close();
