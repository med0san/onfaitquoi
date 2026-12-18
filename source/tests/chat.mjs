import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import crypto from 'crypto';
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const bus = []; let nid = 0; const errs = []; const store = {}, chat = {}; const sha = s => crypto.createHash('sha256').update('ofq:' + s).digest('hex');
async function phone(name, mid, pin) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 }, deviceScaleFactor: 2 });
  await ctx.route(/ntfy\.sh/, r => {
    const u = r.request().url();
    if (r.request().method() === 'POST') { const j = JSON.parse(r.request().postData()); bus.push({ id: 'n' + String(++nid).padStart(5, '0'), time: Math.floor(Date.now() / 1000), event: 'message', topic: j.topic, message: j.message }); return r.fulfill({ status: 200, body: '{}' }); }
    if (/\/sse/.test(u)) return r.abort();
    const topic = u.split('ntfy.sh/')[1].split('/')[0], since = new URL(u).searchParams.get('since'), after = since && since.startsWith('n') ? since : null;
    return r.fulfill({ status: 200, body: bus.filter(x => x.topic === topic && (!after || x.id > after)).map(x => JSON.stringify(x)).join('\n') });
  });
  const H = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
  await ctx.route(/onfaitquoi-app\.netlify\.app\/api\/backup/, async r => {
    const u = new URL(r.request().url()), [, , , g, m] = u.pathname.split('/');
    if (r.request().method() === 'GET') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ items: Object.fromEntries(Object.entries(store).filter(([k]) => k.startsWith(g + '/')).map(([k, v]) => [k.split('/')[1], JSON.parse(v.body)])) }) });
    const key = r.request().headers()['x-ofq-key'] || '', k = g + '/' + m, st = store[k];
    if (st && st.kh !== sha(key)) return r.fulfill({ status: 403, headers: H, body: '{}' });
    store[k] = { body: r.request().postData(), kh: sha(key) }; return r.fulfill({ status: 200, headers: H, body: '{"ok":true}' });
  });
  await ctx.route(/onfaitquoi-app\.netlify\.app\/api\/push/, r => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: r.request().method() === 'GET' ? '{"pub":"BAAA"}' : '{"ok":true}' }));
  await ctx.route(/onfaitquoi-app\.netlify\.app\/api\/chat/, async r => {
    const u = new URL(r.request().url()), [, , , g, m] = u.pathname.split('/');
    if (r.request().method() === 'GET') { const since = +(u.searchParams.get('since') || 0); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ msgs: (chat[g] || []).filter(x => x.ts > since) }) }); }
    const key = r.request().headers()['x-ofq-key'] || '', st = store[g + '/' + m];
    if (!st) return r.fulfill({ status: 401, headers: H, body: '{"error":"nobackup"}' });
    if (st.kh !== sha(key)) return r.fulfill({ status: 403, headers: H, body: '{"error":"locked"}' });
    const body = JSON.parse(r.request().postData()), msg = { id: body.id, mid: m, t: body.t, ts: Date.now() };
    (chat[g] = chat[g] || []).push(msg); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, msg }) });
  });
  await ctx.route(/jsonblob|pollinations|ytimg|fonts|netlify\.app\/(version|\?)|generativelanguage/, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(800);
  await p.evaluate(async ([mid, pin]) => { const m = member(mid); m.pin = await makePin(pin, 1); state.wkey = await wkeyFrom(pin, mid); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs(mid); }, [mid, pin]);
  await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
  return p;
}
const sync = p => p.evaluate(async () => { syncing = false; await syncNow(); });
const M = await phone('med', 'med', '2580'), I = await phone('ilyes', 'ilyes', '1357');
await M.evaluate(() => pushMine()); await I.evaluate(() => pushMine()); await M.waitForTimeout(300);
await M.click('[data-tab="chat"]'); await M.waitForTimeout(400);
await M.screenshot({ path: out + '/chat-vide.png' });
await M.fill('#chat-in', 'Salut l\'équipe, qui vient ce soir ?'); await M.press('#chat-in', 'Enter'); await M.waitForTimeout(600);
await M.click('[data-act="chatq"][data-v="💪"]'); await M.waitForTimeout(600);
console.log('Med voit', await M.evaluate(() => chatList().map(x => `${x.mid}:${x.t}:${x.ok}`).join(' | ')));
await sync(I); await I.waitForTimeout(400);
console.log('Ilyes badge', await I.evaluate(() => (document.querySelector('.tabs [data-tab="chat"] .badge') || {}).textContent), 'feed pollué ?', await I.evaluate(() => (state.feed || []).some(f => /qui vient/.test(f.text))));
await I.click('[data-tab="chat"]'); await I.waitForTimeout(600);
console.log('Ilyes voit', await I.evaluate(() => chatList().length), 'badge après', await I.evaluate(() => !!document.querySelector('.tabs [data-tab="chat"] .badge')));
await I.fill('#chat-in', 'Moi 18h30 💯\nJe ramène la ceinture'); await I.click('[data-act="chatsend"]'); await I.waitForTimeout(600);
await sync(M); await M.waitForTimeout(500);
console.log('Med reçoit réponse', await M.evaluate(() => chatList().map(x => x.mid + ':' + x.t.slice(0, 12)).join(' | ')));
const forged = await I.evaluate(async () => (await fetch(CHAT_API + 'VILLEPINTE/med', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ofq-key': state.wkey }, body: JSON.stringify({ id: 'x', t: 'Je suis Med (faux)' }) })).status);
console.log('Ilyes écrit au nom de Med ->', forged);
await I.screenshot({ path: out + '/chat-ilyes.png' }); await M.screenshot({ path: out + '/chat-med.png' });
const ov = await M.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('#app *, .chat-dock *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.chat-quick'); }).slice(0, 3).map(e => e.tagName + '.' + e.className); });
console.log('overflow', ov, 'docW', await M.evaluate(() => document.documentElement.scrollWidth));
// nouveau téléphone de Med : retrouve l'historique
const N = await phone('med2', 'med', '2580'); await sync(N); await N.click('[data-tab="chat"]'); await N.waitForTimeout(800);
console.log('nouveau tel', await N.evaluate(() => chatList().length));
console.log('errors', errs); await b.close();
