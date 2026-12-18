import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const bus = []; let nid = 0; const errs = [];
const log = (...a) => console.log(...a);
async function phone(name, mid, pin) {
  const ctx = await b.newContext({ viewport: { width: W, height: 820 }, deviceScaleFactor: 2, permissions: ['microphone', 'camera'] });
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
const W2 = p => p.evaluate(() => { RTC_WS = 'ws://127.0.0.1:8787/api/rtc/ws/'; try { rtcWs && rtcWs.close(); } catch (e) {} rtcWs = null; rtcConnect(); });
const M = await phone('med', 'med', '2580');
const I = await phone('ilyes', 'ilyes', '1357');
const R = await phone('riri', 'riri', '2468');
for (const p of [M, I, R]) await W2(p);
await M.waitForTimeout(1500);
log('ready', await M.evaluate(() => rtcReady), await I.evaluate(() => rtcReady));
// 1) appel vidéo privé Med -> Ilyes
await M.evaluate(() => { state.chatConv = 'ilyes'; chatInbox = false; go('chat'); }); await M.waitForTimeout(500);
await M.click('[data-act="callstart"][data-v="video"]');
await I.waitForSelector('#call.cl-in', { timeout: 8000 });
log('ilyes sonne', await I.evaluate(() => document.querySelector('#call .cl-title').textContent + ' / ' + document.querySelector('#call .cl-sub').textContent));
await I.screenshot({ path: out + '/call_in.png' });
await I.click('[data-call="accept"]');
await M.waitForTimeout(5000);
const st = p => p.evaluate(() => call ? { peers: Object.values(call.peers).map(x => [x.mid, x.pc.connectionState, !!x.stream, x.stream ? x.stream.getTracks().map(t => t.kind).join('+') : '']), sub: document.querySelector('#call .cl-sub').textContent } : null);
log('med', await st(M)); log('ilyes', await st(I));
await M.screenshot({ path: out + '/call_med.png' });
await I.click('[data-call="hang"]'); await M.waitForTimeout(1500);
log('après raccroché', await M.evaluate(() => !!call), await I.evaluate(() => !!call));
// 2) appel de groupe vocal Med -> tous
await M.evaluate(() => { state.chatConv = 'team'; go('chat'); }); await M.waitForTimeout(500);
await M.click('[data-act="callstart"][data-v="audio"]');
await I.waitForSelector('#call.cl-in', { timeout: 8000 }); await R.waitForSelector('#call.cl-in', { timeout: 8000 });
await I.click('[data-call="accept"]'); await M.waitForTimeout(2000); await R.click('[data-call="accept"]');
await M.waitForTimeout(6000);
log('groupe med', await st(M)); log('groupe ilyes', await st(I)); log('groupe riri', await st(R));
await R.screenshot({ path: out + '/call_grp.png' });
await M.click('[data-call="hang"]'); await M.waitForTimeout(1500);
log('groupe après med part', await st(I));
// 3) refus
await I.evaluate(() => callEnd(true)); await R.evaluate(() => callEnd(true));
await M.evaluate(() => { state.chatConv = 'riri'; go('chat'); }); await M.waitForTimeout(400);
await M.click('[data-act="callstart"][data-v="audio"]');
await R.waitForSelector('#call.cl-in', { timeout: 8000 }); await R.click('[data-call="decline"]'); await M.waitForTimeout(1200);
log('refus', await M.evaluate(() => [!!call, (document.querySelector('.toast') || {}).innerText]));
log('errors', errs);
await b.close();
