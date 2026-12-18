import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const bus = []; let nid = 0; const errs = [];
const log = (...a) => console.log(...a);
async function phone(name, mid, pin) {
  const ctx = await b.newContext({ viewport: { width: W, height: 820 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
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
for (const [p, txt] of [[M, 'Qui vient ce soir ?'], [I, 'Moi 18h'], [R, 'Chaud aussi'], [M, 'Ok go']]) {
  await p.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await p.waitForTimeout(300);
  await p.fill('#chat-in', txt); await p.click('[data-act="chatsend"]'); await p.waitForTimeout(700); await sync(M); await sync(I); await sync(R);
}
await M.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await M.waitForTimeout(500);
// bug : case @ vide / bloquée
log('case @ cachée au départ', await M.evaluate(() => getComputedStyle(document.querySelector('#mention-box')).display));
await M.fill('#chat-in', '@ri'); await M.dispatchEvent('#chat-in', 'input'); await M.waitForTimeout(200);
log('case @ ouverte', await M.evaluate(() => getComputedStyle(document.querySelector('#mention-box')).display));
await M.click('[data-act="mentionpick"]'); await M.waitForTimeout(200);
log('après choix', await M.evaluate(() => [document.querySelector('#chat-in').value, getComputedStyle(document.querySelector('#mention-box')).display]));
await M.fill('#chat-in', '');
// dernier message visible au-dessus de la zone d'écriture
const vis = () => M.evaluate(() => { const l = [...document.querySelectorAll('.msg')].pop().getBoundingClientRect(), d = document.querySelector('.chat-dock'); const dt = d.getBoundingClientRect().top + (d.querySelector('#mention-box').hidden ? 0 : 0); return [Math.round(l.bottom), Math.round(dt), l.bottom <= dt + 2]; });
log('dernier msg visible', await vis());
// glisser pour répondre
const tid = await M.evaluate(() => chatList().filter(x => x.mid === 'riri').pop().id);
await M.evaluate(async id => {
  const el = document.querySelector(`#m-${id} .msg-b`), r = el.getBoundingClientRect(), y = r.top + r.height / 2;
  const T = x => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
  const fire = (type, x) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [T(x)], changedTouches: [T(x)] }));
  fire('touchstart', r.left + 150); for (let i = 1; i <= 8; i++) { fire('touchmove', r.left + 150 - i * 11); await new Promise(z => setTimeout(z, 16)); }
  window.__mid = document.querySelector('.swipe-ic') && document.querySelector('.swipe-ic').classList.contains('go');
  fire('touchend', r.left + 62);
}, tid);
await M.waitForTimeout(600);
log('glisser → réponse', await M.evaluate(() => [window.__mid, chatReply && chatReply.t, !!document.querySelector('.reply-bar'), !!document.querySelector('.sheet.open,.sheet[open]')]));
log('dernier msg visible avec barre réponse', await vis());
await M.screenshot({ path: out + '/v26-reply.png' });
await M.fill('#chat-in', 'Grave'); await M.click('[data-act="chatsend"]'); await M.waitForTimeout(800);
log('réponse envoyée', await M.evaluate(() => { const m = chatList().pop(); return [m.t, m.re && m.re.t]; }));
// réaction
const t2 = await M.evaluate(() => chatList().filter(x => x.mid === 'ilyes').pop().id);
await M.click(`#m-${t2} .msg-b`); await M.waitForTimeout(500);
log('rbar', await M.evaluate(() => { const b = document.querySelector('.rbar button'); const r = b.getBoundingClientRect(); return [r.width, r.height, r.top, getComputedStyle(b).visibility, getComputedStyle(b.closest('.rbar')).display, document.querySelector('#sheet') ? getComputedStyle(document.querySelector('#sheet')).visibility : '-']; }));
await M.screenshot({ path: out + '/v26-menu.png' });
// modifier
const myId = await M.evaluate(() => chatList().filter(x => x.mid === 'med' && x.t === 'Ok go').pop().id);
await M.evaluate(() => closeSheet(null)); await M.waitForTimeout(300);
await M.click(`#m-${myId} .msg-b > p`); await M.waitForTimeout(400); await M.click('[data-act="msgedit"]'); await M.waitForTimeout(300);
log('composer prérempli', await M.evaluate(() => [document.querySelector('#chat-in').value, !!document.querySelector('.reply-bar.edit')]));
await M.fill('#chat-in', 'Ok go à 18h30'); await M.click('[data-act="chatsend"]'); await M.waitForTimeout(900);
await sync(I); await I.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await I.waitForTimeout(300);
log('Ilyes voit modifié', await I.evaluate(id => { const m = chatList().find(x => x.id === id); return [m.t, m.edited, document.querySelector('#m-' + id + ' small').textContent, chatList().length]; }, myId));
// en train d'écrire
await R.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await R.waitForTimeout(300);
await R.type('#chat-in', 'att'); await R.waitForTimeout(500); await sync(M); await M.waitForTimeout(300);
log('Med voit écrire', await M.evaluate(() => document.querySelector('#typing').textContent));
await M.screenshot({ path: out + '/v26-typing.png' });
await R.fill('#chat-in', 'attends moi'); await R.click('[data-act="chatsend"]'); await R.waitForTimeout(800); await sync(M); await M.waitForTimeout(300);
log('indicateur effacé', JSON.stringify(await M.evaluate(() => document.querySelector('#typing').textContent)));
// idées
await R.click('[data-act="sugg"]'); await R.waitForTimeout(400);
await R.fill('#sugg-in', 'Ajouter des thèmes de couleur'); await R.click('[data-act="suggadd"]'); await R.waitForTimeout(1200);
await M.click('[data-act="sugg"]'); await M.waitForTimeout(800);
log('Med voit idée', await M.evaluate(() => [...document.querySelectorAll('.sg-t p')].map(x => x.textContent)));
await M.click('[data-act="suggvote"]'); await M.waitForTimeout(700); await M.click('[data-act="suggstat"][data-v="plan"]'); await M.waitForTimeout(700);
log('après vote + statut', await M.evaluate(() => JSON.stringify(suggBox().items.map(x => [x.votes.length, x.s]))));
await M.screenshot({ path: out + '/v26-sugg.png' });
log('Ilyes ne peut pas changer le statut', await I.evaluate(async () => { const id = (await (await fetch(SUGG_API + grpKey())).json()).items[0].id; const r = await fetch(SUGG_API + grpKey() + '/ilyes', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ofq-key': state.wkey }, body: JSON.stringify({ status: { id, s: 'done' } }) }); return r.status; }));
await M.evaluate(() => closeSheet(null));
// thème
await M.evaluate(() => go('profils')); await M.waitForTimeout(500);
await M.click('[data-act="theme"][data-v="violet"]'); await M.click('[data-act="theme"][data-v="nuit"]'); await M.waitForTimeout(300);
log('thème', await M.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--lime'), getComputedStyle(document.body).backgroundColor]));
await M.evaluate(() => document.querySelector('.th-row').scrollIntoView({ block: 'center' })); await M.screenshot({ path: out + '/v26-theme.png' });
await M.evaluate(() => (chatInbox = false, go('chat'))); await M.waitForTimeout(500); await M.screenshot({ path: out + '/v26-chat-violet.png' });
// labo
await I.evaluate(() => go('labo')); await I.waitForTimeout(600);
await I.evaluate(() => document.querySelector('.bodymap').scrollIntoView({ block: 'center' })); await I.waitForTimeout(200);
await I.screenshot({ path: out + '/v26-labo.png' });
await I.evaluate(() => document.querySelector('.bodymap [data-k="pecs"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await I.waitForTimeout(400);
log('muscle cliquable', await I.evaluate(() => document.querySelector('#sheet-h') && document.querySelector('#sheet-h').textContent));
log('errors', errs); await b.close();
