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
for (const p of [M, I]) await p.evaluate(() => { window.secretCheck = () => {}; });
// défi : création, petit ajout, gros ajout (en attente), validation par l'autre, plafond
await M.evaluate(async () => { await defiPost({ set: { t: '100 tractions', goal: 100, unit: 'tractions' } }); });
await M.evaluate(async () => { await defiAdd(10, defiList()[0].id); }); await M.waitForTimeout(300);
await M.evaluate(async () => { await defiAdd(80, defiList()[0].id); }); await M.waitForTimeout(300);
await M.evaluate(async () => { await defiAdd(500, defiList()[0].id); }); await M.waitForTimeout(300);
log('après ajouts', await M.evaluate(() => { const d = defiList()[0]; return [d.prog.med, (d.pend || []).length, (d.hist || []).length]; }));
await I.evaluate(async () => { defi = null; await defiFetch(); go('equipe'); }); await I.waitForTimeout(800); await I.evaluate(() => render(true)); await I.waitForTimeout(400);
log('vote btn', await I.evaluate(() => !!document.querySelector('[data-act="dfvote"]')));
await I.click('[data-act="dfvote"][data-ok="1"]'); await I.waitForTimeout(800);
log('après vote', await I.evaluate(() => { const d = defiList()[0]; return [d.prog.med, (d.pend || []).length, d.hist.slice(-1)[0].ok]; }));
await I.screenshot({ path: out + '/v63_defi.png', fullPage: false });
// story
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
await M.evaluate(() => { go('equipe'); }); await M.waitForTimeout(600); await M.evaluate(() => render(true)); await M.waitForTimeout(800);
log('story row', await M.evaluate(() => !!document.getElementById('st-file')));
await M.setInputFiles('#st-file', { name: 'a.png', mimeType: 'image/png', buffer: png }); await M.waitForTimeout(600);
await M.fill('#st-cap', 'Séance jambes 🔥'); await M.click('[data-act="stsend"]'); await M.waitForTimeout(1500);
await M.waitForFunction(() => (stories || []).length, null, { timeout: 15000 }).catch(() => {}); log('stories', await M.evaluate(() => stories.length));
await I.evaluate(async () => { await storyFetch(true); render(true); }); await I.waitForTimeout(500);
log('I voit', await I.evaluate(() => !!document.querySelector('.st-it.new')));
await I.click('.st-it.new'); await I.waitForTimeout(700);
await I.screenshot({ path: out + '/v63_story.png' });
await I.click('[data-stv="rx"][data-e="🔥"]'); await I.waitForTimeout(400);
await I.click('[data-stv="close"]'); await I.waitForTimeout(400);
await M.evaluate(async () => { await storyFetch(true); }); 
log('vues/rx', await M.evaluate(() => [stories[0].views, stories[0].rx]));
// bannière cadrée
await M.evaluate(() => { profTouch({ bannerImg: 'abcdefghij12' }); openSheet(profEditSheet()); }); await M.waitForTimeout(300);
await M.click('[data-act="bancrop"]'); await M.waitForTimeout(300);
await M.evaluate(() => { banCrop.y = 20; banCrop.z = 1.5; banDraw(); }); await M.click('[data-act="bansave"]'); await M.waitForTimeout(300);
log('ban', await M.evaluate(() => [meM().banPos, meM().banZoom, banStyle(meM())]));
// débutant + repos + camps
await I.evaluate(() => { closeSheet(null); state.logs = state.logs.filter(l => !l.entries.ilyes); go('seance'); render(true); }); await I.waitForTimeout(400);
log('beg', await I.evaluate(() => !!document.querySelector('[data-act="begstart"]')));
await I.click('[data-act="begstart"]'); await I.waitForTimeout(300);
await I.click('[data-act="beggo"]'); await I.waitForTimeout(800);
log('draft', await I.evaluate(() => state.draft && state.draft.sessionId));
await I.evaluate(() => { state.logs.push({ id: uid(), grp: uid(), by: 'ilyes', date: dKey(addDays(new Date(), -1)), ts: Date.now() - 864e5, sessionId: 'pushA', entries: { ilyes: { dc_barre: [{ kg: 50, reps: 8 }] } } }); go('seance'); render(true); }); await I.waitForTimeout(400);
log('repos', await I.evaluate(() => (document.querySelector('.rest-al') || {}).innerText));
await I.evaluate(() => { profTouch({ place: 'street' }); pushMine(); }); await I.waitForTimeout(500); await sync(M);
await M.evaluate(() => { closeSheet(null); go('equipe'); render(true); }); await M.waitForTimeout(500);
log('camp', await M.evaluate(() => (document.querySelector('.camp') || {}).innerText));
log('errors', errs); await b.close();
