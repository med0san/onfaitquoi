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
await M.evaluate(async () => { await defiPost({ set: { t: '100 tractions', goal: 100, unit: 'tractions' } }); }); await I.evaluate(async () => { defi = null; await defiFetch(); await defiAdd(40, defiList()[0].id); });
await M.evaluate(() => { go('moi'); render(true); }); await M.waitForTimeout(400);
log('carte chef', await M.evaluate(() => !!document.querySelector('[data-act="chefopen"]')), 'ilyes', await I.evaluate(() => { go('moi'); render(true); return !!document.querySelector('[data-act="chefopen"]'); }));
await M.click('[data-act="chefopen"]'); await M.waitForTimeout(1200);
await M.screenshot({ path: out + '/chef.png', fullPage: false });
await M.selectOption('#ch-dm', 'ilyes'); await M.evaluate(() => { window._ask = ask; ask = async () => true; });
await M.click('[data-act="chefzero"]'); await M.waitForTimeout(800);
log('zero', await M.evaluate(() => defiList()[0].prog.ilyes));
await M.selectOption('#ch-pm', 'ilyes'); await M.fill('#ch-pt', '53'); await M.click('[data-act="chefpre"]'); await M.waitForTimeout(800);
log('pre', await M.evaluate(() => chefData.people.ilyes));
log('errors', errs); await b.close();
