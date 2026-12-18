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
const M = await phone('med', 'med', '2580'), I = await phone('ilyes', 'ilyes', '1357');
await M.evaluate(() => go('profils')); await M.waitForTimeout(400);
await M.setInputFiles('#ph-file', '/tmp/face.jpg'); await M.waitForTimeout(800);
log('recadrage ouvert', await M.evaluate(() => !!document.querySelector('#ph-crop img')));
const box = await M.locator('#ph-crop').boundingBox();
await M.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await M.mouse.down(); await M.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 - 30, { steps: 5 }); await M.mouse.up();
await M.evaluate(() => { const z = document.getElementById('ph-z'); z.value = 1.8; z.dispatchEvent(new Event('input')); });
await M.screenshot({ path: out + '/photo-crop.png' });
await M.evaluate(() => document.querySelector('[data-act="phsave"]').click()); await M.waitForTimeout(1500);
log('photo enregistrée', await M.evaluate(() => [member('med').photo, document.querySelectorAll('.av.ph img').length]));
await M.evaluate(async () => { await pushMine(); }); await M.waitForTimeout(300);
await I.evaluate(async () => { syncing = false; await syncNow(); }); await I.waitForTimeout(500);
log('Ilyes voit la photo', await I.evaluate(() => !!member('med').photo));
await I.evaluate(() => { chatInbox = true; go('chat'); }); await I.waitForTimeout(600);
log('dans la liste du tchat', await I.evaluate(() => { const im = document.querySelector('.ib-row[data-id="med"] .av img'); return im ? [im.complete, im.naturalWidth] : 'non'; }));
await I.screenshot({ path: out + '/photo-inbox.png' });
await M.evaluate(() => go('profils')); await M.waitForTimeout(300); await M.screenshot({ path: out + '/photo-profil.png' });
await M.evaluate(() => document.querySelector('[data-act="phrm"]').click()); await M.waitForTimeout(300);
log('retirée', await M.evaluate(() => [member('med').photo, document.querySelectorAll('.av.ph').length]));
log('errors', errs);
await b.close();
