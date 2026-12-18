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
await M.evaluate(() => { arcOpen(); }); await M.waitForTimeout(200);
await M.screenshot({ path: out + '/v66_menu.png' });
await M.evaluate(() => gPlay('flappy')); await M.waitForTimeout(200);
for (let k = 0; k < 6; k++) { await M.click('#fl'); await M.waitForTimeout(260); }
await M.screenshot({ path: out + '/v66_flappy.png' });
await M.waitForTimeout(3500);
log('flappy', (await M.evaluate(() => document.getElementById('arc-b').innerText)).slice(0, 60).replace(/\n/g, ' | '));
log('semaine', await M.evaluate(() => [weekGame(), state.gWeek]));
await M.evaluate(() => gPlay('brick')); await M.waitForTimeout(200); await M.click('#br'); await M.waitForTimeout(1500);
await M.screenshot({ path: out + '/v66_brick.png' });
await M.evaluate(() => { arcClose(); go('equipe'); render(true); }); await M.waitForTimeout(400);
log('carte semaine', await M.evaluate(() => (document.querySelector('.wgame') || {}).innerText));
// séance faite puis story
await M.evaluate(() => { state.logs.push({ id: uid(), grp: uid(), by: 'med', date: todayKey(), ts: Date.now(), sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg: 80, reps: 8 }, { kg: 85, reps: 6 }], dips: [{ kg: 0, reps: 12 }] } }, prs: { med: ['dc_barre'] } }); go('seance'); render(true); }); await M.waitForTimeout(300);
log('carte story', await M.evaluate(() => !!document.querySelector('[data-act="sstory"]')));
await M.click('[data-act="sstory"]'); await M.waitForTimeout(1200);
await M.screenshot({ path: out + '/v66_sstory.png' });
await M.click('[data-act="stsend"]'); await M.waitForTimeout(1500);
log('story postée', await M.evaluate(() => [stories && stories.length, state.sessStory, state.storyN, trophiesOf('med').filter(t => t.ok).map(t => t.id).slice(-4)]));
log('errors', errs); await b.close();
