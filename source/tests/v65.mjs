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
  await p.evaluate(async ([mid, pin]) => { const m = member(mid); m.pin = await makePin(pin, 1); state.wkey = await wkeyFrom(pin, mid); state.seenBuild = 99; state.toolsOpen = true; state.dlSnooze = 9e15; loginAs(mid); }, [mid, pin]);
  await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
  await p.evaluate(() => pushMine()); await p.waitForTimeout(300);
  return p;
}
const sync = p => p.evaluate(async () => { syncing = false; await syncNow(); await dmFetch(); });
const M = await phone('med', 'med', '2580');
const I = await phone('ilyes', 'ilyes', '1357');
for (const p of [M, I]) await p.evaluate(() => { window.secretCheck = () => {}; });
for (const p of [M, I]) await p.evaluate(() => { window.secretCheck = () => {}; });
await M.evaluate(() => { go('seance'); render(true); }); await M.waitForTimeout(300);
log('tuiles', await M.evaluate(() => [!!document.querySelector('[data-act="arcade"]'), !!document.querySelector('[data-act="stretch"]'), !!document.querySelector('.tip')]));
await M.click('.tool-grid [data-act="arcade"]'); await M.waitForTimeout(300);
await M.screenshot({ path: out + '/v65_menu.png' });
for (const id of ['g2048','snake','memo','aim','plates','stop','simon','pfc','ana','who','pm','tf']) {
  await M.evaluate(i => gPlay(i), id); await M.waitForTimeout(250);
  if (id === 'g2048') { for (const d of ['L','U','R','D','L','U']) await M.evaluate(d => document.querySelector(`[data-g="mv"][data-d="${d}"]`).click(), d); await M.screenshot({ path: out + '/v65_2048.png' }); }
  if (id === 'snake') { await M.waitForTimeout(900); await M.screenshot({ path: out + '/v65_snake.png' }); }
  if (id === 'memo') { await M.click('[data-g="flip"][data-i="0"]'); await M.click('[data-g="flip"][data-i="1"]'); }
  if (id === 'aim') { for (let k = 0; k < 5; k++) await M.click('#aim-t'); }
  if (id === 'plates') { await M.screenshot({ path: out + '/v65_plates.png' }); await M.click('[data-g="pick"] >> nth=0'); }
  if (id === 'stop') { await M.click('#stop-b'); await M.waitForTimeout(400); await M.click('#stop-b'); await M.waitForTimeout(900); }
  if (id === 'simon') { await M.waitForTimeout(1300); await M.click('[data-g="sp"] >> nth=0'); }
  if (id === 'pfc') { for (let k = 0; k < 6; k++) { await M.evaluate(() => { const b = document.querySelector('[data-g="pk"]'); if (b) b.click(); }); await M.waitForTimeout(80); } await M.waitForTimeout(700); }
  if (id === 'ana') { await M.screenshot({ path: out + '/v65_ana.png' }); await M.click('[data-g="pick"] >> nth=0'); }
  if (id === 'pm') { await M.fill('#pm-in', '50'); await M.click('[data-g="try"]'); }
  if (id === 'tf') { await M.click('[data-g="ans"] >> nth=0'); await M.screenshot({ path: out + '/v65_tf.png' }); }
  log(id, (await M.evaluate(() => (document.getElementById('arc-b') || document.getElementById('arc')).innerText)).slice(0, 80).replace(/\n/g, ' | '));
}
await M.evaluate(() => { gScore('aim', 12); arcBoard(); }); await M.waitForTimeout(200);
await M.screenshot({ path: out + '/v65_board.png' });
await M.evaluate(() => arcClose());
await M.evaluate(() => { go('moi'); render(true); }); await M.waitForTimeout(300);
await M.click('[data-act="wheelspin"]'); await M.waitForTimeout(1800); await M.evaluate(() => closeSheet(null)); await M.waitForTimeout(200);
await M.click('[data-act="wheelok"]'); await M.waitForTimeout(300);
log('moi', await M.evaluate(() => [!!document.querySelector('.wrec'), !!document.querySelector('.lifted'), state.wheel]));
await M.evaluate(() => { go('seance'); render(true); }); await M.click('.tool-grid [data-act="stretch"]'); await M.waitForTimeout(1200);
log('stretch', await M.evaluate(() => document.getElementById('str-n').textContent)); await M.click('[data-act="strnext"]'); await M.waitForTimeout(200); await M.click('[data-act="strstop"]');
await sync(M); await sync(I);
log('gb chez ilyes', await I.evaluate(() => member('med').gb));
await M.evaluate(() => { confirmDrop = async () => true; surpriseGo(); }); await M.waitForTimeout(500); log('surprise', await M.evaluate(() => [state.draft.sessionId, SESSIONS.c_surprise.ex]));
await M.evaluate(() => { arcOpen(); gPlay('pfc'); }); for (let k = 0; k < 8; k++) { await M.evaluate(() => { const b = document.querySelectorAll('[data-g="pk"]')[1]; if (b) b.click(); }); await M.waitForTimeout(80); } await M.waitForTimeout(800); if (await M.$('[data-g="share"]')) { await M.click('[data-g="share"]'); log('share ok'); }
log('errors', errs); await b.close();
