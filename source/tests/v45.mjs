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
await M.evaluate(() => { state.gkey = 'AIzaTESTKEY_abcdefghijklmnop'; save(true); go('moi'); }); await M.waitForTimeout(600);
log('leader', await M.evaluate(() => [isLeader(), !!document.querySelector('[data-act="gkeygrp"]')]));
const gk = await M.$('[data-act="gkeygrp"]'); if (gk) { await gk.scrollIntoViewIfNeeded(); await gk.click(); await M.waitForTimeout(3000); }
log('after share', await M.evaluate(() => [grpAI.on, (document.querySelector('.toast') || {}).innerText]));
const I = await phone('ilyes', 'ilyes', '1357');
log('ilyes', await I.evaluate(async () => { await grpAIFetch(true); let e; try { await gemini('x'); } catch (x) { e = x.message; } return [isLeader(), grpAI.on, hasAI(), e]; }));
await I.evaluate(() => openTuto ? openTuto('rowing_serviette') : null).catch(() => {});
await I.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'tuto'; b.dataset.id = 'rowing_serviette'; document.body.appendChild(b); b.click(); }); await M.waitForTimeout(600);
log('tuto', await I.evaluate(() => { const s = document.querySelector('.sheet'); return s ? s.innerText.replace(/\s+/g, ' ').slice(0, 900) : 'no sheet'; }));
await I.screenshot({ path: out + '/v44_tuto.png' });
await I.evaluate(() => { closeSheet(null); go('seance'); }); await I.waitForTimeout(500);
await I.click('[data-act="streetopen"]'); await I.waitForTimeout(400);
log('street sheet', await I.evaluate(() => document.querySelectorAll('[data-act="streetgo"]').length));
await I.click('[data-act="streetgo"][data-v="fbA"]'); await I.waitForTimeout(800);
const okb = await I.$('.sheet button.primary, .sheet .btn.primary'); if (okb) { await okb.click(); await I.waitForTimeout(800); }
log('draft', await I.evaluate(() => [state.draft && state.draft.sessionId, document.querySelectorAll('.check').length]));
await I.screenshot({ path: out + '/v45_street.png' });
log('errors', errs);
await b.close();
