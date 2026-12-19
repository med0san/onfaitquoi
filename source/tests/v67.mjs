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
await M.evaluate(() => { const y = Date.now() - 20 * 36e5; state.logs.push({ id: uid(), grp: uid(), by: 'med', date: dKey(new Date(y)), ts: y, sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg: 80, reps: 8 }, { kg: 85, reps: 6 }, { kg: 85, reps: 5 }], squat_barre: [{ kg: 100, reps: 5 }], tractions_bw: [{ kg: 0, reps: 9 }] } }, prs: {} }); meM().weights = [{ d: todayKey(), kg: 78 }]; state.recovOpen = true; go('seance'); render(true); }); await M.waitForTimeout(300);
log('recov', await M.evaluate(() => { const r = recoveryOf('med'); return [r.chest, r.quads, r.back, r.biceps, !!document.querySelector('.recov')]; }));
await M.evaluate(() => { confirmDrop = async () => true; }); await M.click('[data-act="freshgo"]'); await M.waitForTimeout(500);
log('fresh', await M.evaluate(() => [state.draft && state.draft.sessionId, (SESSIONS.c_fresh || {}).ex]));
await M.evaluate(() => { go('moi'); render(true); }); await M.waitForTimeout(300);
log('ranks', await M.evaluate(() => (document.querySelector('.ranks') || {}).innerText));
await M.click('[data-act="ranksall"]'); await M.waitForTimeout(300); await M.evaluate(() => closeSheet(null));
// BeFit
await M.evaluate(() => { befit = { day: todayKey(), at: Date.now() - 30000 }; stories = []; go('equipe'); render(true); }); await M.waitForTimeout(1200);
await M.screenshot({ path: out + '/v67_befit.png' });
log('befit', await M.evaluate(() => (document.querySelector('.befit') || {}).innerText));
// vidéo
await M.evaluate(() => { go('moi'); render(true); }); await M.waitForTimeout(300);
log('vidcard', await M.evaluate(() => !!document.querySelector('[data-act="vidmake"]')));
await M.click('[data-act="vidmake"]'); await M.waitForTimeout(5200);
await M.screenshot({ path: out + '/v67_vid.png' });
await M.waitForTimeout(6500);
log('vid', await M.evaluate(() => vidOut && [vidOut.type, vidOut.blob.size]));
await M.click('[data-act="vidstory"]'); await M.waitForTimeout(2500);
log('story vid', await M.evaluate(() => stories && stories.map(x => [x.kind, x.cap])));
log('errors', errs); await b.close();
