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
const send = async (p, t) => { await p.click('[data-tab="chat"]'); await p.evaluate(() => { chatInbox = false; render(true); }); await p.waitForTimeout(200); await p.fill('#chat-in', t); await p.keyboard.press('Enter'); await p.waitForTimeout(900); };
await send(M, 'Qui vient ce soir ?');
// Ilyes ouvre le tchat (il lit), Riri non
await I.evaluate(() => go('seance')); await R.evaluate(() => go('seance'));
await I.evaluate(async () => { await chatFetch(); chatInbox = false; go('chat'); }); await I.waitForTimeout(2500);
await M.evaluate(async () => { await chatFetch(); }); await M.waitForTimeout(600);
log('Med voit pastilles', await M.evaluate(() => [...document.querySelectorAll('.seen-row')].map(r => [r.dataset.id === chatList()[chatList().length-1].id, [...r.querySelectorAll('.seen-av')].map(a => a.textContent).join('')])));
const mid = await M.evaluate(() => chatList()[chatList().length - 1].id);
await M.evaluate(id => document.querySelector(`.msg-b[data-id="${id}"] > p`).click(), mid); await M.waitForTimeout(400);
log('menu', await M.evaluate(() => [...document.querySelectorAll('#sheet-box .att-opt b')][0].textContent));
await M.evaluate(() => document.querySelector('#sheet-box [data-act="seenwho"]').click()); await M.waitForTimeout(300);
log('feuille vu par', await M.evaluate(() => [document.querySelector('#sheet-h').textContent, [...document.querySelectorAll('.seen-li')].map(x => x.textContent.trim().replace(/\s+/g, ' '))]));
await M.screenshot({ path: '/home/claude/audit/seen-sheet.png' });
await M.evaluate(() => closeSheet(null));
// Riri lit aussi, via ntfy en direct
await R.evaluate(async () => { await chatFetch(); chatInbox = false; go('chat'); }); await R.waitForTimeout(2500);
await M.evaluate(async () => { syncing = false; await syncNow(); }); await M.waitForTimeout(500);
log('après Riri (direct)', await M.evaluate(() => [...document.querySelectorAll('.seen-row .seen-av')].map(a => a.textContent).join('')));
await M.screenshot({ path: '/home/claude/audit/seen-chat.png' });
// Ilyes répond : les pastilles de Med passent sous le message d'Ilyes ? (Ilyes a écrit → pas de pastille d'Ilyes sous son propre message)
await send(I, 'Moi 18h');
await M.evaluate(async () => { await chatFetch(); }); await M.waitForTimeout(500);
log('après réponse Ilyes', await M.evaluate(() => [...document.querySelectorAll('.seen-row')].map(r => [r.dataset.id.slice(0,4), [...r.querySelectorAll('.seen-av')].map(a => a.textContent).join('')])));
// privé
await M.evaluate(() => { state.chatConv = 'ilyes'; render(true); }); await M.waitForTimeout(300);
await send(M, 'Ramène la ceinture');
await I.evaluate(async () => { await dmFetch(); state.chatConv = 'med'; chatInbox = false; go('chat'); }); await I.waitForTimeout(2500);
await M.evaluate(async () => { await dmFetch(); chatRefresh(true); }); await M.waitForTimeout(500);
log('privé Vu', await M.evaluate(() => [...document.querySelectorAll('.seen-row')].map(r => r.textContent.trim())));
// FAQ
await M.evaluate(() => document.querySelector('.help-btn').click()); await M.waitForTimeout(300);
for (const q of ["comment ajouter un fond d'écran", 'notif', 'code oublié', 'sondage', 'qui a vu mon message', 'zzzz']) {
  await M.fill('#faq-q', q); await M.waitForTimeout(150);
  log('faq', JSON.stringify(q), '→', await M.evaluate(() => [...document.querySelectorAll('.faq-it summary')].slice(0, 2).map(x => x.textContent).join(' | ') || document.querySelector('#faq-list').textContent.slice(0, 40)));
}
await M.fill('#faq-q', "fond d'écran"); await M.waitForTimeout(150); await M.screenshot({ path: '/home/claude/audit/faq.png' });
await M.evaluate(() => document.querySelector('.faq-it[open] [data-act="faqgo"]').click()); await M.waitForTimeout(400);
log('Y aller →', await M.evaluate(() => [tab, !!document.querySelector('.wall-box')]));
log('docW', await M.evaluate(() => document.documentElement.scrollWidth), 'errors', errs);
await b.close();
