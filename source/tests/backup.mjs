import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import crypto from 'crypto';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const bus = []; let nid = 0; const errs = []; const store = {}; const sha = s => crypto.createHash('sha256').update('ofq:' + s).digest('hex');
const log = (...a) => console.log(...a);
async function phone(name) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/ntfy\.sh/, r => {
    const u = r.request().url();
    if (r.request().method() === 'POST') { const j = JSON.parse(r.request().postData()); bus.push({ id: 'n' + String(++nid).padStart(5, '0'), time: Math.floor(Date.now() / 1000), event: 'message', topic: j.topic, message: j.message }); return r.fulfill({ status: 200, body: '{}' }); }
    if (/\/sse/.test(u)) return r.abort();
    const topic = u.split('ntfy.sh/')[1].split('/')[0], since = new URL(u).searchParams.get('since');
    const after = since && since.startsWith('n') ? since : null;
    return r.fulfill({ status: 200, body: bus.filter(x => x.topic === topic && (!after || x.id > after)).map(x => JSON.stringify(x)).join('\n') });
  });
  await ctx.route(/onfaitquoi-app\.netlify\.app\/api\/backup/, async r => {
    const u = new URL(r.request().url()), [, , , g, mid] = u.pathname.split('/'), H = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
    if (r.request().method() === 'GET') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ items: Object.fromEntries(Object.entries(store).filter(([k]) => k.startsWith(g + '/')).map(([k, v]) => [k.split('/')[1], JSON.parse(v.body)])) }) });
    const key = r.request().headers()['x-ofq-key'] || '', old = r.request().headers()['x-ofq-old'] || '', k = g + '/' + mid, st = store[k];
    if (st && st.kh !== sha(key) && (!old || sha(old) !== st.kh)) return r.fulfill({ status: 403, headers: H, body: '{"error":"locked"}' });
    store[k] = { body: r.request().postData(), kh: sha(key) }; return r.fulfill({ status: 200, headers: H, body: '{"ok":true}' });
  });
  await ctx.route(/jsonblob|pollinations|ytimg|fonts|netlify\.app\/(version|\?)/, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(1500);
  return p;
}
async function typePin(p, code) { for (const c of code) { await p.click(`#pin [data-act="pin"][data-v="${c}"]`); await p.waitForTimeout(50); } await p.waitForTimeout(900); }
// Med : téléphone ancien avec tout l'historique (dont séances d'Ilyes notées avant), code créé en v12 (sans clé d'écriture)
const M = await phone('med');
await M.evaluate(async () => {
  state.me = 'med';
  const S = n => ({ dc_barre: [{ kg: n, reps: 8 }] });
  for (let i = 1; i <= 12; i++) { const k = '2026-11-' + String(i + 10).padStart(2, '0'); state.logs.push({ id: 'old' + i, by: i % 3 ? 'med' : 'ilyes', date: k, ts: fromKey(k).getTime() + 18 * 36e5, sessionId: 'pushA', name: 'Push A', entries: i % 3 ? { med: S(40 + i) } : { ilyes: S(30 + i) }, prs: {} }); }
  const m = member('med'); m.pin = await makePin('2580', 1); state.auth = m.pin.hash; save(true); location.reload();
});
await M.waitForTimeout(3500);
log('Med : demande de code pour activer la sauvegarde', await M.evaluate(() => pinFlow && pinFlow.then));
await typePin(M, '2580'); await M.waitForTimeout(800);
log('Med sauvegarde ok', await M.evaluate(() => state.sync.blobOk), Object.keys(store));
// nouvel iPhone d'Ilyes
const I = await phone('ilyes-iphone');
await I.click('[data-act="login"][data-id="ilyes"]'); await I.waitForTimeout(1200);
log('Ilyes : mode', await I.evaluate(() => pinFlow && pinFlow.mode));
await typePin(I, '1357'); await typePin(I, '1357'); await I.waitForTimeout(2500);
log('Ilyes voit séances', await I.evaluate(() => state.logs.length), 'dont à lui', await I.evaluate(() => state.logs.filter(l => l.entries.ilyes).length));
log('store', Object.keys(store));
// quelqu'un essaie d'écraser la sauvegarde de Med sans sa clé
const forged = await I.evaluate(async () => (await fetch(BACKUP + 'VILLEPINTE/med', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-ofq-key': 'x'.repeat(40) }, body: JSON.stringify({ owner: 'med', logs: [] }) })).status);
log('écriture forcée sur Med ->', forged);
// Med change son code : rotation de clé
await M.evaluate(() => { closeSheet(null); pinOpen('old', 'med'); });
await typePin(M, '2580'); await typePin(M, '3691'); await typePin(M, '3691');
await M.evaluate(() => pushMine()); await M.waitForTimeout(600);
log('après changement de code, sauvegarde ok', await M.evaluate(() => [state.sync.blobOk, state.sync.err]));
log('errors', errs);
await b.close();
