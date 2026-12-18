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
const sx = p => p.evaluate(async () => { syncing = false; await syncNow(); });
await M.evaluate(() => go('seance')); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="avail"][data-v="yes"]').click()); await M.waitForTimeout(800);
await M.evaluate(async () => { await pushMine(); }); await sx(I); await I.evaluate(() => go('seance')); await I.waitForTimeout(400);
log('Ilyes voit dispo', await I.evaluate(() => [...document.querySelectorAll('.av-p')].map(x => x.textContent)));
await I.evaluate(() => { chatInbox = true; go('chat'); }); await I.waitForTimeout(300);
log('dans la liste', await I.evaluate(() => document.querySelector('.ib-row[data-id="med"] b').textContent));
// duo
await M.evaluate(() => go('seance')); await M.evaluate(() => document.querySelector('[data-act="duo"]').click()); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="duoask"][data-id="ilyes"]').click()); await M.waitForTimeout(1200);
await sx(I); await I.waitForTimeout(600);
log('Ilyes reçoit invitation', await I.evaluate(() => document.querySelector('#sheet.on #sheet-h')?.textContent));
await I.evaluate(() => document.querySelector('[data-act="duoyes"]').click()); await I.waitForTimeout(1200);
await sx(M); await M.waitForTimeout(500);
log('duo des deux côtés', await M.evaluate(() => state.duo && state.duo.with), await I.evaluate(() => state.duo && state.duo.with));
// Med valide une série
await M.evaluate(() => go('seance')); await M.waitForTimeout(300);
const ok = await M.evaluate(() => { const c = document.querySelector('.check[data-m="med"]'); if (!c) return false; const r = c.closest('.set'); const k = r.querySelector('[data-in="kg"]'); if (k) { k.value = '62,5'; k.dispatchEvent(new Event('input', { bubbles: true })); } const rr = r.querySelector('[data-in="reps"]'); rr.value = '8'; rr.dispatchEvent(new Event('input', { bubbles: true })); c.click(); return true; });
if (!ok) await M.evaluate(() => duoSet('med', Object.keys(EX)[0], 1, { done: true, kg: '62,5', reps: '8' })); log('série cochée', ok); await M.waitForTimeout(1200);
await sx(I); await I.evaluate(() => go('seance')); await I.waitForTimeout(500);
log('Ilyes voit la série en direct', await I.evaluate(() => document.querySelector('.duo')?.innerText.replace(/\s+/g, ' ')));
await I.screenshot({ path: out + '/duo.png' });
await I.evaluate(() => document.querySelector('[data-act="duostop"]').click()); await I.waitForTimeout(1000); await sx(M);
log('duo arrêté', await M.evaluate(() => state.duo), await I.evaluate(() => state.duo));
// récap
log('récap', await M.evaluate(async (t) => { const r = await fetch(`http://127.0.0.1:8787/api/discord?tok=${t}&step=recap`); return (await r.json()).tot; }, process.env.TOK));
await M.evaluate(() => { recapAt = 0; go('jours'); }); await M.waitForTimeout(900); await M.evaluate(() => softRender()); await M.waitForTimeout(200);
log('carte récap', await M.evaluate(() => document.querySelector('.recap')?.innerText.replace(/\s+/g, ' ').slice(0, 120)));
await M.screenshot({ path: out + '/recap.png' });
log('profil dispo', await I.evaluate(() => { profOpen('med'); return document.querySelector('.pc-avail')?.textContent; }));
log('errors', errs);
await b.close();
