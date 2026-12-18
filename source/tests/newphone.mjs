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
await M.evaluate(() => { state.logs.push({ id: 'seclog', grp: uid(), by: 'med', date: '2026-12-15', ts: Date.now() - 864e5, sessionId: 'pushA', name: 'Push A', entries: { med: { dc_barre: [{ kg: 70, reps: 8 }] } }, prs: {} }); save(true); });
await M.evaluate(() => pushMine()); await M.waitForTimeout(800);
const raw = await M.evaluate(async () => { const r = await fetch(OFQ_API + 'backup/VILLEPINTE'); const j = await r.json(); return JSON.stringify(j.items.med).slice(0, 400) + ' | full:' + j.full; });
log('public backup', raw);
log('public chat', await M.evaluate(async () => (await fetch(OFQ_API + 'chat/VILLEPINTE?since=0')).status));
log('authed chat', await M.evaluate(async () => (await fetch(OFQ_API + 'chat/VILLEPINTE?since=0&me=med', { headers: { 'x-ofq-key': state.wkey } })).status));
log('authed backup', await M.evaluate(async () => { const j = await backupAll(); return [j.med.logs.length, !!j.med.members[0].pin.hash]; }));
// nouveau téléphone
const ctx = await b.newContext({ viewport: { width: 390, height: 820 } });
await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); const res = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: res.status, headers: Object.assign({ 'access-control-allow-origin': '*' }, res.headers), body: res.body }); });
await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|github\.io/, r => r.abort());
const N = await ctx.newPage(); N.on('pageerror', e => errs.push('N: ' + e.message));
await N.goto('file:///home/claude/ofq2/index.html'); await N.waitForTimeout(1500);
await N.evaluate(() => peek(true)); await N.waitForTimeout(1500); await N.evaluate(() => render(true)); await N.waitForTimeout(500); await N.screenshot({ path: '/home/claude/audit/login_new.png' });
log('nouveau tel voit', await N.evaluate(() => { const m = member('med'); return [!!m, m && JSON.stringify(m.pin), m && (m.weights || []).length, state.logs.length]; }));
log('mauvais code', await N.evaluate(async () => pinOk(member('med'), '1111')));
log('bon code', await N.evaluate(async () => pinOk(member('med'), '2580')));
// connexion par l'écran
await N.evaluate(() => { pinFlow = { mode: 'login', mid: 'med', buf: '', then: 'login' }; openSheet(pinSheet()); }); await N.waitForTimeout(300);
for (const d of '2580') { await N.click(`[data-act="pin"][data-v="${d}"]`).catch(e => log('nopad', e.message.slice(0, 80))); await N.waitForTimeout(120); }
await N.waitForTimeout(2500);
log('connecté', await N.evaluate(() => [state.me, !!state.wkey, state.logs.filter(l => l.entries.med).length]));
for (const v of ['seance', 'equipe', 'chat', 'jours', 'labo', 'repas', 'poids', 'moi']) { await N.evaluate(v => go(v), v); await N.waitForTimeout(400); }
log('tabs ok');
// devinette : 11 mauvais codes
const res = [];
for (let k = 0; k < 11; k++) res.push(await N.evaluate(async (k) => { const wk = await wkeyFrom(String(1000 + k), 'med'); const r = await fetch(OFQ_API + 'login/VILLEPINTE/med', { method: 'POST', headers: { 'x-ofq-key': wk }, body: '{}' }); return r.status; }, k));
log('essais', res.join(','));
log('bon code après blocage', await N.evaluate(async () => { const wk = await wkeyFrom('2580', 'med'); const r = await fetch(OFQ_API + 'login/VILLEPINTE/med', { method: 'POST', headers: { 'x-ofq-key': wk }, body: '{}' }); return r.status; }));
log('errors', errs);
await b.close();
