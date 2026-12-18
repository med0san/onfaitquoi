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
const M = await phone('riri', 'riri', '2468');
await M.evaluate(() => { window.secretCheck = () => {}; });
await M.evaluate(async () => { await defiPost({ set: { t: '100 tractions', goal: 100, unit: 'tractions' } }); });
const sid = await M.evaluate(() => Object.keys(SESSIONS).find(k => SESSIONS[k].items.some(it => /traction/.test(it[0] || it.ex || it))));
log('sid', sid);
await M.evaluate(sid => { newDraft(sid); state.extra = todayKey(); save(true); go('seance'); }, sid); await M.waitForTimeout(400);
const slot = await M.evaluate(() => { const d = state.draft, s = SESSIONS[d.sessionId]; return s.items.findIndex((_, i) => /traction/.test(slotEx(d, i))); });
log('slot', slot, await M.evaluate(s => slotEx(state.draft, s), slot));
const ex = await M.$$(`.ex >> nth=${slot}`);
const rows = await M.$$(`.ex:nth-of-type(1)`);
// remplir toutes les séries de l'exo tractions
const n = await M.evaluate(s => document.querySelectorAll('.ex')[s].querySelectorAll('.set').length, slot);
for (let k = 0; k < n; k++) {
  await M.evaluate(([s, k]) => { const set = document.querySelectorAll('.ex')[s].querySelectorAll('.set')[k]; const r = set.querySelector('[data-in="reps"]'); r.value = '4'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }, [slot, k]);
  await M.evaluate(([s, k]) => document.querySelectorAll('.ex')[s].querySelectorAll('.set')[k].querySelector('.check').click(), [slot, k]); await M.waitForTimeout(200);
  await M.evaluate(() => stopTimer());
}
log('draft sets', await M.evaluate(s => JSON.stringify(state.draft.sets), slot));
await M.evaluate(() => document.querySelector('[data-act="finish"]').click()); await M.waitForTimeout(500);
await M.click('#sheet.on button.primary'); await M.waitForTimeout(2500);
await M.evaluate(() => closeSheet(null));
log('log', await M.evaluate(() => JSON.stringify(state.logs.slice(-1)[0].entries)));
log('défi', await M.evaluate(async () => { await defiFetch(true); return JSON.stringify(defi.defi.prog); }));
await M.evaluate(() => go('equipe')); await M.waitForTimeout(300);
await M.click('[data-act="defiadd"] >> nth=0'); await M.waitForTimeout(300);
log('avertit', await M.evaluate(() => (document.querySelector('#sheet.on') || {}).innerText));
await M.click('#sheet.on button:not(.primary) >> nth=0'); await M.waitForTimeout(300);
await M.click('[data-act="deficorr"]'); await M.waitForTimeout(300); await M.fill('#at-in', '10'); await M.click('[data-act="atok"]'); await M.waitForTimeout(800);
log('corrigé', await M.evaluate(() => JSON.stringify(defi.defi.prog)));
log('errors', errs); await b.close();
