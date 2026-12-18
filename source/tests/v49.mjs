import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const bus = []; let nid = 0; const errs = [];
const log = (...a) => console.log(...a);
async function phone(name, mid, pin) {
  const ctx = await b.newContext({ viewport: { width: W, height: 820 }, deviceScaleFactor: 2, permissions: ['microphone', 'camera', 'geolocation'], geolocation: { latitude: 48.9612, longitude: 2.5321 } });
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
  await ctx.route(/openfoodfacts/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ status: 1, product: { product_name_fr: 'Skyr nature', brands: 'Siggi', serving_quantity: 150, nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, carbohydrates_100g: 4, fat_100g: 0.2 } } }) }));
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
const W2 = p => p.evaluate(() => { RTC_WS = 'ws://127.0.0.1:8787/api/rtc/ws/'; try { rtcWs && rtcWs.close(); } catch (e) {} rtcWs = null; rtcConnect(); });
const M = await phone('med', 'med', '2580');
const I = await phone('ilyes', 'ilyes', '1357');
const R = await phone('riri', 'riri', '2468');
for (const p of [M, I, R]) { await W2(p); await p.evaluate(() => { window.secretCheck = () => {}; }); }
// fausses séances 2026 pour Med (et une pour Ilyes)
await M.evaluate(() => {
  const mk = (date, kg, prs) => ({ id: uid(), grp: uid(), by: 'med', date, ts: fromKey(date).getTime() + 18 * 36e5, sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg, reps: 8 }, { kg, reps: 7 }], squat_barre: [{ kg: kg + 20, reps: 6 }], rowing_barre: [{ kg: kg, reps: 10 }], tractions: [{ kg: 0, reps: 10 }] } }, prs: prs ? { med: ['dc_barre'] } : {}, dur: { med: 55 } });
  ['2026-02-03', '2026-03-10', '2026-05-05', '2026-09-15', '2026-10-20', '2026-11-03', '2026-11-17', '2026-12-01', '2026-12-08', '2026-12-14'].forEach((d, i) => state.logs.push(mk(d, 50 + i * 2.5, i % 3 === 0)));
  state.logs.sort((a, b) => a.ts - b.ts); save(true); pushMine();
});
await I.evaluate(() => { state.logs.push({ id: 'ilylog1', grp: uid(), by: 'ilyes', date: '2026-12-14', ts: Date.now() - 864e5, sessionId: 'pullA', name: 'Pull A', entries: { ilyes: { sdt: [{ kg: 100, reps: 5 }], tirage: [{ kg: 60, reps: 10 }], curl_barre: [{ kg: 30, reps: 10 }] } }, prs: {} }); save(true); pushMine(); });
await M.waitForTimeout(800); for (const p of [M, I, R]) await sync(p);
// 1) Équipe
await M.evaluate(() => { closeSheet(null); go('equipe'); }); await M.waitForTimeout(500); log('sheet?', await M.evaluate(() => (document.querySelector('#sheet.on') || {}).innerText));
log('équipe', await M.evaluate(() => ['.wrap-card', '.adv-card', '#map-card', '.plan-card', '#room-row', '.cp-row'].map(s => s + ':' + !!document.querySelector(s)).join(' ') + ' prono:' + document.body.innerText.includes('Pronostics')));
await M.screenshot({ path: out + '/v49_equipe.png', fullPage: true });
// 2) Wrapped
await M.click('.wrap-card'); await M.waitForTimeout(400);
const slides = await M.evaluate(() => wrapS.slides.length); 
for (let k = 0; k < slides - 1; k++) { await M.mouse.click(300, 400); await M.waitForTimeout(150); }
log('wrapped', slides, await M.evaluate(() => document.querySelector('#wrapped .wr-body').innerText.replace(/\s+/g, ' ').slice(0, 120)));
await M.screenshot({ path: out + '/v49_wrapped.png' });
await M.evaluate(() => wrapShare()); await M.waitForTimeout(500);
await M.evaluate(() => wrapClose());
// 3) Avent
await M.evaluate(() => go('equipe')); await M.waitForTimeout(300);
await M.click('.adv-c.today'); await M.waitForTimeout(300); await M.click('[data-act="advdone"]'); await M.waitForTimeout(400);
log('avent', await M.evaluate(() => member('med').adv));
// 4) Objectif
await M.evaluate(() => go('moi')); await M.waitForTimeout(300);
await M.click('[data-act="goaladd"]'); await M.waitForTimeout(300); await M.fill('#gl-kg', '100'); await M.click('[data-act="goalsave"]'); await M.waitForTimeout(400);
log('goal', await M.evaluate(() => document.querySelector('.goal') && document.querySelector('.goal').innerText.replace(/\s+/g, ' ')));
// 5) Prono + 6) planning
await M.evaluate(() => go('equipe')); await M.waitForTimeout(300);
if (await M.$('[data-act="pronopick"][data-id="ilyes"]')) { await M.click('[data-act="pronopick"][data-id="ilyes"]'); await M.waitForTimeout(300); }
await M.click('.pl-day.today'); await M.waitForTimeout(300); await M.fill('#at-in', '19h'); await M.click('[data-act="atok"]'); await M.waitForTimeout(400);
log('prono/plan', await M.evaluate(() => [JSON.stringify(member('med').prono), JSON.stringify(member('med').plan)]));
await M.evaluate(() => pushMine()); await M.waitForTimeout(500); await sync(I); await I.evaluate(() => go('equipe')); await I.waitForTimeout(300);
log('ilyes voit', await I.evaluate(() => [document.querySelector('.plan-card').innerText.replace(/\s+/g, ' ').slice(-60), (member('med').goals || []).length, (member('med').adv || []).length]));
// 7) Séance en direct : Med valide une série
await M.evaluate(() => { newDraft('pushA'); state.extra = todayKey(); state.voice = true; save(true); go('seance'); }); await M.waitForTimeout(500);
await M.fill('.set [data-in="kg"] >> nth=0', '60').catch(() => {}); await M.fill('.set [data-in="reps"] >> nth=0', '8').catch(() => {});
await M.click('[data-act="done"][data-m="med"] >> nth=0'); await M.waitForTimeout(600);
await sync(I); await I.evaluate(() => go('equipe')); await I.waitForTimeout(400);
log('direct', await I.evaluate(() => (document.querySelector('.live-card') || {}).innerText));
await I.evaluate(() => cheerGot({ k: 'cheer', to: 'ilyes', from: 'med', at: Date.now() }));
// 8) Records en direct
await I.evaluate(() => { const l = state.logs.find(x => x.entries.med && x.prs && x.prs.med); prBlast({ log: l }); }); await I.waitForTimeout(700);
await I.screenshot({ path: out + '/v49_pr.png' });
log('prblast', await I.evaluate(() => !!document.getElementById('prblast')));
await I.evaluate(() => { const o = document.getElementById('prblast'); o && o.remove(); });
// 9) Copier la séance de Med
await I.click('[data-act="copysess"] >> nth=0'); await I.waitForTimeout(800);
const okb = await I.$('.sheet button.primary'); if (okb) { await okb.click(); await I.waitForTimeout(600); }
log('copie', await I.evaluate(() => [state.draft && SESSIONS[state.draft.sessionId].name, tab]));
// 10) Carte des muscles
await M.evaluate(() => go('jours')); await M.waitForTimeout(400);
log('muscles', await M.evaluate(() => { const s = document.querySelector('.musc'); return s ? s.parentElement.innerText.replace(/\s+/g, ' ').slice(-90) : 'absent'; }));
await M.screenshot({ path: out + '/v49_musc.png', fullPage: true });
// 11) Repas : protéines + scanner
await M.evaluate(() => go('repas')); await M.waitForTimeout(400);
await M.click('[data-act="pgtoggle"]'); await M.waitForTimeout(200);
await M.click('[data-act="scanopen"]'); await M.waitForTimeout(800);
await M.fill('#scan-code', '3017620422003'); await M.click('[data-act="scanlook"]'); await M.waitForTimeout(800);
log('scan', await M.evaluate(() => (document.querySelector('.scan-prod') || {}).innerText));
await M.screenshot({ path: out + '/v49_scan.png' });
await M.click('[data-act="scanadd"]'); await M.waitForTimeout(400);
log('repas+pg', await M.evaluate(() => [state.meals.slice(-1)[0].title, state.meals.slice(-1)[0].p, JSON.stringify(myPayload().pg), (document.querySelector('.prot-card h3') || {}).textContent]));
// 12) IA simulée : programme, technique, transcription
await M.evaluate(() => {
  window.gemini = async (prompt) => {
    if (/8 semaines/.test(prompt)) return JSON.stringify({ weeks: Array.from({ length: 8 }, (_, i) => ({ note: 'Semaine ' + (i + 1), deload: i === 3 || i === 7, ex: { dc_barre: { sets: 3, reps: '8-10', kg: 60 + i * 1.25 }, squat_barre: { sets: 4, reps: '6-8', kg: 80 + i * 2.5 } } })) });
    if (/Transcris/.test(prompt)) return '{"texte":"Wesh on va à la salle ce soir ?"}';
    return '{"exercice":"Squat","note":7,"bien":["Dos droit"],"corriger":["Descends plus bas"],"securite":""}';
  };
  state.gkey = 'x'.repeat(30);
});
await M.evaluate(() => go('moi')); await M.waitForTimeout(300);
log('routine', await M.evaluate(() => [myRoutineEx().join(','), hasAI(), !!document.querySelector('[data-act="progmake"]')]));
await M.click('[data-act="progmake"]'); await M.waitForTimeout(600);
log('toast', await M.evaluate(() => (document.querySelector('.toast') || {}).innerText));
log('programme', await M.evaluate(() => [progWeek(), (document.querySelector('.prog-list') || {}).innerText]));
await M.evaluate(() => { go('seance'); }); await M.waitForTimeout(300);
log('hint prog', await M.evaluate(() => (document.querySelector('.prog-hint') || {}).textContent));
log('trans', await M.evaluate(async () => { const b = document.createElement('button'); b.dataset.id = 'msgx'; b.dataset.src = URL.createObjectURL(new Blob([new Uint8Array(500)], { type: 'audio/webm' })); document.body.appendChild(b); await transcribe(b); return state.trans.msgx; }));
log('tech', await M.evaluate(async () => JSON.stringify(await aiJ('technique', new Blob(['x'], { type: 'image/jpeg' })))));
// 13) Carte des potes
await R.evaluate(() => locStart(1)); await R.waitForTimeout(2500);
await M.evaluate(() => locFetch()); await M.waitForTimeout(600); await M.evaluate(() => go('equipe')); await M.waitForTimeout(300);
log('carte', await M.evaluate(() => [JSON.stringify(Object.keys(locItems)), (document.querySelector('#map-card') || {}).innerText.replace(/\s+/g, ' ')]));
await R.evaluate(() => locStop(true)); await R.waitForTimeout(500); await M.evaluate(() => locFetch()); await M.waitForTimeout(500);
log('carte après arrêt', await M.evaluate(() => Object.keys(locItems)));
// 14) Salon vocal
await M.evaluate(() => { go('chat'); chatInbox = true; render(true); }); await M.waitForTimeout(300);
await M.click('[data-act="roomjoin"]'); await M.waitForTimeout(1500);
await I.evaluate(() => { go('chat'); chatInbox = true; render(true); }); await I.waitForTimeout(300);
log('salon vu par ilyes', await I.evaluate(() => document.getElementById('room-row').innerText.replace(/\s+/g, ' ')));
await I.click('[data-act="roomjoin"]'); await M.waitForTimeout(4000);
const st = p => p.evaluate(() => call ? Object.values(call.peers).map(x => [x.mid, x.pc.connectionState, !!x.stream]) : null);
log('salon med', await st(M), 'ilyes', await st(I));
await R.evaluate(() => { go('chat'); chatInbox = true; render(true); }); await R.click('[data-act="roomjoin"]'); await M.waitForTimeout(4000);
log('salon à 3', await st(M), await st(I), await st(R));
await M.click('[data-call="min"]'); await M.waitForTimeout(300);
log('pastille', await M.evaluate(() => (document.getElementById('callpill') || {}).innerText));
await M.screenshot({ path: out + '/v49_room.png' });
await M.click('#callpill'); await M.waitForTimeout(300); await M.click('[data-call="hang"]'); await M.waitForTimeout(1500);
log('après départ med', await st(I), await R.evaluate(() => roomOn));
log('errors', errs);
await b.close();
