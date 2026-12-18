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

const views = [['seance', () => go('seance')], ['equipe', () => go('equipe')], ['chat', () => { go('chat'); chatInbox = true; render(true); }], ['jours', () => go('jours')], ['labo', () => go('labo')], ['repas', () => go('repas')], ['poids', () => go('poids')], ['moi', () => go('moi')]];
for (const [n, f] of views) { await M.evaluate(`(${f.toString()})()`); await M.evaluate(() => { closeSheet(null); window.scrollTo(0, 0); }); await M.waitForTimeout(600); await M.screenshot({ path: out + '/ui_' + n + '.png', fullPage: true }); }
await M.evaluate(() => { state.chatConv = 'team'; chatInbox = false; go('chat'); render(true); }); await M.waitForTimeout(600); await M.screenshot({ path: out + '/ui_conv.png' });
await M.evaluate(() => openSheet(profCard('med'))); await M.waitForTimeout(500); await M.screenshot({ path: out + '/ui_prof.png', fullPage: true });
log('errors', errs);
await b.close();
