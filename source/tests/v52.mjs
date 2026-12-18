import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const bus = []; let nid = 0; const errs = [];
const log = (...a) => console.log(...a);
async function phone(name, mid, pin) {
  const ctx = await b.newContext({ viewport: { width: W, height: 820 }, deviceScaleFactor: 2, permissions: ['microphone'] });
  await ctx.route(/ntfy\.sh/, r => {
    const u = r.request().url();
    if (r.request().method() === 'POST') { const j = JSON.parse(r.request().postData()); bus.push({ id: 'n' + String(++nid).padStart(5, '0'), time: Math.floor(Date.now() / 1000), event: 'message', topic: j.topic, message: j.message }); return r.fulfill({ status: 200, body: '{}' }); }
    if (/\/sse/.test(u)) return r.abort();
    const topic = u.split('ntfy.sh/')[1].split('/')[0], since = new URL(u).searchParams.get('since'), after = since && since.startsWith('n') ? since : null;
    return r.fulfill({ status: 200, body: bus.filter(x => x.topic === topic && (!after || x.id > after)).map(x => JSON.stringify(x)).join('\n') });
  });
  await ctx.route(/(onfaitquoi-app\.netlify\.app|workers\.dev)\/api\//, async r => {
    const q = r.request(); const res = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer());
    return r.fulfill({ status: res.status, headers: Object.assign({ 'access-control-allow-origin': '*' }, res.headers), body: res.body });
  });
  await ctx.route(/jsonblob|pollinations|ytimg|fonts|netlify\.app\/(version|\?)|generativelanguage|giphy/, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(800);
  await p.evaluate(async ([mid, pin]) => { const m = member(mid); m.pin = await makePin(pin, 1); state.wkey = await wkeyFrom(pin, mid); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs(mid); }, [mid, pin]);
  await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
  await p.evaluate(() => pushMine()); await p.waitForTimeout(300);
  return p;
}
const sync = p => p.evaluate(async () => { syncing = false; await syncNow(); await dmFetch(); });
const M = await phone('med', 'med', '2580');
const I = await phone('ilyes', 'ilyes', '1357');
const R = await phone('riri', 'riri', '2468');
for (const p of [M, I, R]) await p.evaluate(() => { window.secretCheck = () => {}; });
await M.evaluate(() => { state.logs.push({ id: 'old1', grp: uid(), by: 'med', date: '2026-12-08', ts: fromKey('2026-12-08').getTime() + 6e7, sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg: 80, reps: 5 }] } }, prs: {} }); save(true); pushMine(); });
await I.evaluate(() => { state.logs.push({ id: 'old2', grp: uid(), by: 'ilyes', date: '2026-12-09', ts: fromKey('2026-12-09').getTime() + 6e7, sessionId: 'pullA', name: 'Pull A', entries: { ilyes: { tirage: [{ kg: 50, reps: 10 }] } }, prs: {} }); save(true); pushMine(); });
await M.waitForTimeout(600); for (const p of [M, I, R]) await sync(p);
// 1) séance en 1 tap
await M.evaluate(() => { state.draft = null; go('seance'); }); await M.waitForTimeout(400);
log('quick visible', await M.evaluate(() => !!document.querySelector('.quick-card')));
await M.click('.quick-card'); await M.waitForTimeout(300); await M.click('[data-qd="45"]'); await M.click('[data-act="quicksave"]'); await M.waitForTimeout(500);
log('quick', await M.evaluate(() => { const l = state.logs.slice(-1)[0]; return [l.quick, l.name, JSON.stringify(l.dur), doneToday()]; }));
// 2) J'y suis -> tchat ; départ avec séries cochées
await I.evaluate(() => { go('seance'); }); await I.waitForTimeout(300);
await I.click('[data-act="gymin"]'); await I.waitForTimeout(900);
log('msg auto', await I.evaluate(() => (state.chat || []).slice(-1).map(m => m.t)));
await I.evaluate(() => { newDraft('pushA'); state.extra = todayKey(); save(true); render(true); }); await I.waitForTimeout(300);
await I.fill('.set [data-in="kg"] >> nth=0', '85'); await I.fill('.set [data-in="reps"] >> nth=0', '5'); await I.click('[data-act="done"] >> nth=0'); await I.waitForTimeout(400);
await I.evaluate(() => stopTimer());
await I.evaluate(() => go('seance')); await I.waitForTimeout(300);
await I.click('[data-act="gymout"]'); await I.waitForTimeout(500);
log('question départ', await I.evaluate(() => (document.querySelector('#sheet.on') || {}).innerText));
await I.click('#sheet.on button.primary'); await I.waitForTimeout(700);
const conf = await I.$('#sheet.on button.primary'); if (conf) { await conf.click(); await I.waitForTimeout(2800); }
log('fini en partant', await I.evaluate(() => [doneToday(), !state.draft, (document.querySelector('.toast') || {}).innerText]));
// 3) première séance guidée (Riri n'a rien)
await R.evaluate(() => { go('seance'); }); await R.waitForTimeout(400);
log('guide visible', await R.evaluate(() => !!document.querySelector('.guide-card')));
await R.click('[data-act="guidego"]'); await R.waitForTimeout(3500);
log('guide étape', await R.evaluate(() => [document.querySelector('#demo .dm-step').textContent, !!document.querySelector('#demo .dm-ring.on')]));
await R.screenshot({ path: out + '/v52_guide.png' });
await R.evaluate(() => demoStop(false));
// 4) relance
await sync(M); await M.evaluate(() => go('equipe')); await M.waitForTimeout(400);
log('relance', await M.evaluate(() => (document.querySelector('[data-act="nudge"]') || {}).dataset));
log('feuille ouverte', await M.evaluate(() => (document.querySelector('#sheet.on') || {}).innerText)); await M.evaluate(() => closeSheet(null)); await M.waitForTimeout(300);
await M.click('[data-act="nudge"][data-id="riri"]'); await M.waitForTimeout(800);
log('relancé', await M.evaluate(() => JSON.stringify(state.nudged)));
// 5) flamme + 2 défis
log('flamme', await M.evaluate(() => [JSON.stringify(groupFlame()), document.querySelector('.flame-card h3').textContent]));
await M.evaluate(async () => { await defiPost({ set: { t: '300 pompes', goal: 300, unit: 'pompes' } }); defiNew = true; await defiPost({ set: { t: '100 tractions', goal: 100, unit: 'tractions', team: true, add: true } }); });
await I.evaluate(async () => { await defiFetch(true); const L = defiList(); await defiAdd(12, L[1].id); });
await M.evaluate(async () => { await defiFetch(true); go('equipe'); }); await M.waitForTimeout(400);
log('défis', await M.evaluate(() => defiList().map(d => d.t + ':' + JSON.stringify(d.prog)).join(' | ') + ' cards=' + document.querySelectorAll('.card.defi').length));
// 6) aperçu de lien
await M.evaluate(() => { ogCache['https://youtu.be/xyz'] = { title: 'Ma vidéo muscu', site: 'YouTube', img: '', author: 'Coach' }; state.chatConv = 'team'; chatInbox = false; go('chat'); }); await M.waitForTimeout(300);
await M.evaluate(() => chatSend('regarde https://youtu.be/xyz')); await M.waitForTimeout(800);
log('aperçu', await M.evaluate(() => (document.querySelector('.og') || {}).outerHTML?.slice(0, 160)));
// 7) sondage rapide
await M.click('[data-act="chatq"][data-v*="chaud"]'); await M.waitForTimeout(800);
log('sondage', await M.evaluate(() => JSON.stringify((state.chat || []).filter(m => m.poll).slice(-1)[0]?.poll)));
await M.screenshot({ path: out + '/v52_chat.png' });
// 8) vacances
await R.evaluate(() => { closeSheet(null); go('moi'); }); await R.waitForTimeout(300); await R.click('[data-act="vacask"]'); await R.waitForTimeout(300); await R.click('[data-act="vacgo"][data-v="14"]'); await R.waitForTimeout(400);
log('vacances', await R.evaluate(() => [onVac(member('riri')), JSON.stringify(member('riri').vac)]));
// 9) mini-jeux
await M.evaluate(() => { go('seance'); startTimer(90, 'Med'); }); await M.waitForTimeout(300);
await M.click('#timer [data-act="gameopen"]'); await M.waitForTimeout(300);
await M.click('[data-act="gamequiz"]'); await M.waitForTimeout(200);
for (let k = 0; k < 3; k++) { await M.click('[data-act="gameans"] >> nth=0'); await M.waitForTimeout(150); await M.click('[data-act="gamenext"]'); await M.waitForTimeout(150); }
log('quiz', await M.evaluate(() => document.querySelector('#sheet-h').textContent));
await M.click('[data-act="gamereflex"]').catch(async () => { await M.evaluate(() => gameOpen()); await M.click('[data-act="gamereflex"]'); });
await M.waitForTimeout(4500); await M.click('#rx'); await M.waitForTimeout(200);
log('réflexe', await M.evaluate(() => $('#rx').textContent));
await M.screenshot({ path: out + '/v52_game.png' });
await M.evaluate(() => { closeSheet(null); stopTimer(); });
// 10) records de la salle
log('records', await M.evaluate(() => { go('equipe'); const c = [...document.querySelectorAll('.v-card h3')].find(h => /Records de la salle/.test(h.textContent)); return c ? c.parentElement.parentElement.innerText.replace(/\s+/g, ' ').slice(0, 160) : 'absent'; }));
await sync(I); log('record pris', await I.evaluate(() => { const before = salleBest(); return JSON.stringify(before.dc_barre); }));
await M.screenshot({ path: out + '/v52_equipe.png', fullPage: true });
log('errors', errs);
await b.close();
