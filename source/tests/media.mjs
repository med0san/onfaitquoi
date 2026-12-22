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
for (const p of [M, I]) await p.evaluate(() => { window.secretCheck = () => {}; window.ask = async () => true; });
const fs = await import('fs'); const jpg = fs.readFileSync('/tmp/photo.jpg'), png = fs.readFileSync('/tmp/photo.png');
const imgOk = async (p, sel) => p.evaluate(async sel => { const im = document.querySelector(sel); if (!im) return 'pas d\'image'; if (!im.complete) await new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 3000); }); return [im.naturalWidth, im.naturalHeight]; }, sel);
// 1) story photo (JPEG puis PNG)
await M.evaluate(() => { go('equipe'); render(true); }); await M.waitForTimeout(800);
await M.setInputFiles('#st-file', { name: 'photo.jpg', mimeType: 'image/jpeg', buffer: jpg }); await M.waitForTimeout(500);
await M.fill('#st-cap', 'Miaouu'); await M.click('[data-act="stsend"]'); await M.waitForTimeout(2000);
await I.evaluate(async () => { for (let k = 0; k < 20; k++) { await storyFetch(true); if ((stories || []).length) break; await new Promise(r => setTimeout(r, 500)); } go('equipe'); render(true); }); await I.waitForTimeout(500);
await I.click('.st-it.new'); await I.waitForTimeout(1200);
log('story vue par Ilyes', await imgOk(I, '#stv .stv-media img'));
await I.screenshot({ path: out + '/media_story.png' });
await I.evaluate(() => storyClose());
await M.evaluate(() => { go('equipe'); render(true); }); await M.waitForTimeout(400);
await M.setInputFiles('#st-file', { name: 'photo.png', mimeType: 'image/png', buffer: png }); await M.waitForTimeout(500);
await M.click('[data-act="stsend"]'); await M.waitForTimeout(2000);
log('stories', await M.evaluate(async () => { await storyFetch(true); return Promise.all(stories.map(async x => [x.kind, x.w, x.h, (await fetch(mediaUrl(x.media))).status])); }));
// 2) BeFit
await M.evaluate(async () => { await storyFetch(true); befit = { day: todayKey(), at: Date.now() - 10000 }; stories = stories.filter(x => !x.befit); go('equipe'); render(true); }); await M.waitForTimeout(500);
await M.setInputFiles('#bf-file', { name: 'befit.jpg', mimeType: 'image/jpeg', buffer: jpg }); await M.waitForTimeout(2500);
log('befit', await M.evaluate(async () => { await storyFetch(true); const b = stories.filter(x => /BeFit/.test(x.cap)); return Promise.all(b.map(async x => [x.cap, (await fetch(mediaUrl(x.media))).status])); }));
// 3) preuve de défi
await M.evaluate(async () => { await defiPost({ set: { t: '100 pompes', goal: 100, unit: 'pompes' } }); openSheet(defiProofSheet(defiList()[0].id)); }); await M.waitForTimeout(400);
await M.fill('#dfp-n', '20'); await M.setInputFiles('#dfp-file', { name: 'preuve.jpg', mimeType: 'image/jpeg', buffer: jpg }); await M.waitForTimeout(300);
await M.click('[data-act="dfpgo"]'); await M.waitForTimeout(2500);
log('preuve', await M.evaluate(async () => { const h = (defiList()[0].hist || []).slice(-1)[0]; return h ? [h.n, h.proof, (await fetch(mediaUrl(h.proof))).status] : 'rien'; }));
// 4) story de séance + vidéo du mois
await M.evaluate(() => { state.logs.push({ id: uid(), grp: uid(), by: 'med', date: todayKey(), ts: Date.now(), sessionId: null, name: 'Push', entries: { med: { dc_barre: [{ kg: 80, reps: 8 }] } }, prs: {} }); go('seance'); render(true); }); await M.waitForTimeout(400);
await M.click('[data-act="sstory"]'); await M.waitForTimeout(1500); await M.click('[data-act="stsend"]'); await M.waitForTimeout(2500);
log('story séance', await M.evaluate(async () => { await storyFetch(true); const x = stories.find(s => s.mid === 'med' && s.kind === 'image' && !/BeFit|Miaouu/.test(s.cap)); return x ? (await fetch(mediaUrl(x.media))).status : 'absente'; }));
log('errors', errs); await b.close();
