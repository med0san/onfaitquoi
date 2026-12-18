import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const bus = []; let nid = 0; const errs = [];
const log = (...a) => console.log(...a);
async function phone(name, mid, pin) {
  const ctx = await b.newContext({ viewport: { width: W, height: 820 }, deviceScaleFactor: 2 });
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
const M = await phone('med', 'med', '2580'), I = await phone('ilyes', 'ilyes', '1357'), R = await phone('riri', 'riri', '4826');
const openC = async (p, c) => { await p.click('[data-tab="chat"]'); await p.waitForTimeout(250); await p.evaluate(c => document.querySelector(`.ib-row[data-id="${c}"]`).click(), c); await p.waitForTimeout(300); };
const send = async (p, c, t) => { await openC(p, c); await p.fill('#chat-in', t); await p.keyboard.press('Enter'); await p.waitForTimeout(900); };
await send(I, 'team', 'Qui vient ce soir ?');
await send(R, 'med', 'Tu peux me ramener ma ceinture ?');
await send(I, 'med', 'Je suis chaud 18h');
await M.evaluate(async () => { await chatFetch(); await dmFetch(); });
await M.click('[data-tab="chat"]'); await M.waitForTimeout(500);
log('liste', await M.evaluate(() => [!!document.querySelector('#chat-in'), [...document.querySelectorAll('.ib-row')].map(r => r.innerText.replace(/\s+/g, ' ').trim())]));
await M.screenshot({ path: '/home/claude/audit/inbox.png' });
await M.fill('#ib-q', 'rir'); await M.waitForTimeout(150);
log('recherche rir', await M.evaluate(() => [...document.querySelectorAll('.ib-row b')].map(b => b.textContent)));
await M.fill('#ib-q', ''); await M.waitForTimeout(150);
await M.evaluate(() => document.querySelector('.ib-row[data-id="riri"]').click()); await M.waitForTimeout(500);
log('conv riri', await M.evaluate(() => [document.querySelector('.ch-title').textContent, [...document.querySelectorAll('.msg-b p')].map(p => p.textContent), !!document.querySelector('#chat-in')]));
await M.screenshot({ path: '/home/claude/audit/inbox-conv.png' });
await M.evaluate(() => document.querySelector('[data-act="inbox"]').click()); await M.waitForTimeout(300);
log('retour', await M.evaluate(() => [!!document.querySelector('#chat-inbox'), document.querySelector('.ib-row[data-id="riri"] .ib-badge')?.textContent || 'pas de badge', document.querySelector('.ib-row[data-id="ilyes"] .ib-badge')?.textContent]));
// en direct : Ilyes écrit pendant que Med est sur la liste
await send(I, 'team', 'Go go go');
await M.evaluate(async () => { syncing = false; await syncNow(); await chatFetch(); }); await M.waitForTimeout(600);
log('maj direct', await M.evaluate(() => document.querySelector('.ib-row').innerText.replace(/\s+/g, ' ')));
// notif -> ouvre direct la conversation
await M.evaluate(() => { go('seance'); openTab('chat:ilyes'); }); await M.waitForTimeout(400);
log('openTab', await M.evaluate(() => document.querySelector('.ch-title')?.textContent));
await M.click('[data-tab="seance"]'); await M.click('[data-tab="chat"]'); await M.waitForTimeout(300);
log('onglet = liste', await M.evaluate(() => !!document.querySelector('#chat-inbox')));
await M.setViewportSize({ width: 320, height: 700 }); await M.waitForTimeout(300); await M.screenshot({ path: '/home/claude/audit/inbox320.png' });
log('docW320', await M.evaluate(() => document.documentElement.scrollWidth), 'errors', errs);
await b.close();
