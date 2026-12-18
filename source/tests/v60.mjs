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
for (const p of [M, I]) await p.evaluate(() => { window.secretCheck = () => {}; });
await M.evaluate(() => {
  const mk = (date, kg) => ({ id: uid(), grp: uid(), by: 'med', date, ts: fromKey(date).getTime() + 6e7, sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg, reps: 5 }], squat_barre: [{ kg: kg + 20, reps: 5 }] } }, prs: {} });
  ['2026-10-06', '2026-10-20', '2026-11-03', '2026-11-17', '2026-11-24', '2026-12-01', '2026-12-08', '2026-12-15'].forEach((d, i) => state.logs.push(mk(d, i < 5 ? 60 + i * 2.5 : 70)));
  state.logs.sort((a, b) => a.ts - b.ts); save(true); pushMine();
});
await I.evaluate(() => { profTouch({ exNotes: { dc_barre: 'banc cran 3' } }); pushMine(); });
await M.waitForTimeout(700); for (const p of [M, I]) await sync(p);
await M.evaluate(() => { go('equipe'); }); await M.waitForTimeout(1500); await M.evaluate(() => render(true)); await M.waitForTimeout(500);
log('cartes', await M.evaluate(() => ['#g-crowd', '#g-broken', '#g-daily', '#g-legend', '.tb-grid'].map(s => s + ':' + !!document.querySelector(s)).join(' ')));
await M.click('[data-act="crowdset"][data-v="2"]'); await M.waitForTimeout(600);
log('affluence', await M.evaluate(() => document.querySelector('#g-crowd').innerText.replace(/\s+/g, ' ').slice(0, 120)));
await M.click('[data-act="brokenadd"]'); await M.waitForTimeout(300); await M.fill('#at-in', 'Poulie haute n°2'); await M.click('[data-act="atok"]'); await M.waitForTimeout(700);
log('panne', await M.evaluate(() => document.querySelector('#g-broken').innerText.replace(/\s+/g, ' ').slice(0, 120)));
await I.evaluate(async () => { gAt.broken = 0; gLoad('broken', true); await new Promise(r => setTimeout(r, 600)); });
log('panne vue par ilyes', await I.evaluate(() => JSON.stringify(((gData.broken || {}).items || []).map(x => x.t))));
// photo du jour : on simule le choix de fichier
await M.evaluate(() => { window.pickFile = async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 400; c.getContext('2d').fillStyle = '#c8ff00'; c.getContext('2d').fillRect(0, 0, 300, 400); return await new Promise(r => c.toBlob(r, 'image/jpeg')); }; });
await M.click('[data-act="dailyadd"]'); await M.waitForTimeout(2500);
log('photo du jour', await M.evaluate(() => [!!document.querySelector('#g-daily img'), JSON.stringify(Object.keys((gData.daily || {}).items || {}))]));
// légende
await M.evaluate(() => { state.chatConv = 'team'; chatInbox = false; go('chat'); }); await M.waitForTimeout(300);
await M.evaluate(() => chatSend('Le banc c ma maison')); await M.waitForTimeout(800);
const mid = await M.evaluate(() => state.chat.slice(-1)[0].id);
await M.evaluate(id => openSheet(msgMenu(id)), mid); await M.waitForTimeout(300);
await M.click('[data-act="msglegend"]'); await M.waitForTimeout(700);
log('légende', await M.evaluate(() => JSON.stringify(((gData.legend || {}).items || []).map(x => x.t + ' — ' + x.who))));
// anniversaire + MVP
await M.evaluate(() => { go('moi'); }); await M.waitForTimeout(300); await M.click('[data-act="bdayset"]'); await M.waitForTimeout(300);
await M.fill('#at-in', new Date().getDate() + '/' + (new Date().getMonth() + 1)); await M.click('[data-act="atok"]'); await M.waitForTimeout(400);
await M.evaluate(() => go('equipe')); await M.waitForTimeout(400);
log('anniv', await M.evaluate(() => (document.querySelector('.bday-card') || {}).innerText));
await I.evaluate(() => mvpVote('med', wkMon())); await I.evaluate(() => pushMine()); await I.waitForTimeout(500); await sync(M);
log('mvp', await M.evaluate(() => [mvpWinner(wkMon()), !!document.querySelector('.tb-grid')]));
// Jours : bilan, courbe, plateau
await M.evaluate(() => { calWho = state.me; go('jours'); }); await M.waitForTimeout(400);
log('jours', await M.evaluate(() => [!!document.querySelector('.month-card'), !!document.querySelector('.fc'), (document.querySelector('.fc') || { parentElement: {} }).parentElement.innerText?.replace(/\s+/g, ' ').slice(-90)]));
log('plateau', await M.evaluate(() => [JSON.stringify(plateauOf('dc_barre')), plateauHint('dc_barre').slice(0, 60)]));
await M.screenshot({ path: out + '/v60_jours.png', fullPage: true });
// réglages des potes
log('réglages', await M.evaluate(() => exNotesOthers('dc_barre').replace(/<[^>]+>/g, '')));
// avant / après
await M.evaluate(async () => { const mkb = col => new Promise(r => { const c = document.createElement('canvas'); c.width = 300; c.height = 400; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 300, 400); c.toBlob(r, 'image/jpeg'); }); progCache = [{ id: 'p1', d: '2026-10-01', blob: await mkb('#333') }, { id: 'p2', d: '2026-12-10', blob: await mkb('#c8ff00') }]; await cmpOpen(); });
await M.waitForTimeout(500);
log('avant/après', await M.evaluate(() => [!!document.querySelector('#ba'), document.querySelectorAll('.pp-th').length]));
await M.screenshot({ path: out + '/v60_ba.png' });
await M.evaluate(() => { closeSheet(null); go('equipe'); }); await M.waitForTimeout(500);
await M.screenshot({ path: out + '/v60_eq.png', fullPage: true });
log('errors', errs); await b.close();
