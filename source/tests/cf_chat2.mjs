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
await M.click('[data-tab="chat"]'); await M.evaluate(() => { chatInbox = false; render(true); }); await M.waitForTimeout(300);
// 1) mention
await M.click('#chat-in'); await M.keyboard.type('Ça dit quoi @Il');
log('suggestions', await M.evaluate(() => [...document.querySelectorAll('#mention-box b')].map(x => x.textContent).join(',')));
await M.click('#mention-box [data-act="mentionpick"]'); await M.keyboard.type('on y va à 18h ?'); await M.keyboard.press('Enter'); await M.waitForTimeout(800);
log('Med envoie', await M.evaluate(() => JSON.stringify(chatList().map(x => [x.t, x.mn]))));
await sync(I); await I.waitForTimeout(300);
log('Ilyes badge', await I.evaluate(() => (document.querySelector('.tabs [data-tab="chat"] .badge') || {}).textContent), 'toast', await I.evaluate(() => $('#toast').textContent));
await I.click('[data-tab="chat"]'); await I.evaluate(() => { chatInbox = false; render(true); }); await I.waitForTimeout(400);
log('ping surligné', await I.evaluate(() => !!document.querySelector('.msg.ping .mention.me')));
// 2) réponse
await I.click('.msg-b[data-act="msgmenu"]'); await I.waitForTimeout(300);
log('menu', await I.evaluate(() => [...document.querySelectorAll('#sheet .att-opt b')].map(x => x.textContent).join(' | ')));
await I.click('[data-act="msgreply"]'); await I.waitForTimeout(300);
await I.fill('#chat-in', 'Grave, je suis chaud'); await I.click('[data-act="chatsend"]'); await I.waitForTimeout(800);
await sync(M); await M.waitForTimeout(300);
log('Med voit réponse', await M.evaluate(() => { const r = chatList().find(x => x.re); return r && [r.t, r.re.t]; }), 'citation affichée', await M.evaluate(() => !!document.querySelector('.msg-re')));
// 3) sondage
await M.click('[data-act="chatattach"]'); await M.waitForTimeout(300);
log('options +', await M.evaluate(() => [...document.querySelectorAll('#sheet .att-opt b')].map(x => x.textContent).join(' | ')));
await M.screenshot({ path: out + '/c2-plus.png' });
await M.click('[data-act="pollopen"]'); await M.waitForTimeout(600);
await M.fill('#poll-q', 'Séance demain ?'); const ins = await M.$$('.poll-in'); await ins[0].fill('18h'); await ins[1].fill('19h30'); await ins[2].fill('Je viens pas');
await M.click('[data-act="pollgo"]'); await M.waitForTimeout(900);
await sync(I); await I.waitForTimeout(300);
await I.click('.poll-o[data-v="1"]'); await I.waitForTimeout(900);
await R.click('[data-tab="chat"]'); await R.evaluate(() => { chatInbox = false; render(true); }); await sync(R); await R.waitForTimeout(300); await R.click('.poll-o[data-v="1"]'); await R.waitForTimeout(700); await R.click('.poll-o[data-v="0"]'); await R.waitForTimeout(900);
await sync(M); await M.waitForTimeout(400);
log('votes vus par Med', await M.evaluate(() => { const p = chatList().find(x => x.poll); return JSON.stringify(pollVotes(p.id)); }), await M.evaluate(() => [...document.querySelectorAll('.poll-o b')].map(x => x.textContent).join('/')));
await M.evaluate(() => document.querySelector('.poll').scrollIntoView({ block: 'center' })); await M.screenshot({ path: out + '/c2-poll.png' });
// 4) message privé
await I.evaluate(() => { chatInbox = true; render(true); document.querySelector('.ib-row[data-id="med"]').click(); }); await I.waitForTimeout(300);
await I.fill('#chat-in', 'Code secret du casier : 4821'); await I.click('[data-act="chatsend"]'); await I.waitForTimeout(800);
await sync(M); await M.waitForTimeout(400);
log('Med reçoit privé', await M.evaluate(() => JSON.stringify((state.dms.ilyes || []).map(x => x.t))), 'pastille', await M.evaluate(() => (document.querySelector('[data-act="conv"][data-id="ilyes"] .cdot') || {}).textContent));
await sync(R);
log('Riri voit le privé ?', await R.evaluate(() => JSON.stringify(state.dms || {}).includes('4821') || JSON.stringify(state.chat).includes('4821')), 'dans le canal ntfy ?', bus.some(x => x.message.includes('4821')));
await M.evaluate(() => { chatInbox = true; render(true); document.querySelector('.ib-row[data-id="ilyes"]').click(); }); await M.waitForTimeout(300); await M.screenshot({ path: out + '/c2-dm.png' });
await M.evaluate(() => { chatInbox = true; render(true); document.querySelector('.ib-row[data-id="team"]').click(); }); await M.waitForTimeout(300);
// 5) suppression
const firstId = await M.evaluate(() => chatList().find(x => x.mid === 'med').id);
await M.click(`#m-${firstId} .msg-b`); await M.waitForTimeout(300); await M.click('[data-act="msgdel"]'); await M.waitForTimeout(300); await M.click('[data-ans="0"]').catch(async () => { await M.evaluate(() => document.querySelector('#sheet [data-ans]') && document.querySelector('#sheet [data-ans]').click()); }); await M.waitForTimeout(900);
await sync(I); await I.evaluate(() => { chatInbox = true; render(true); document.querySelector('.ib-row[data-id="team"]').click(); }); await I.waitForTimeout(300);
log('après suppression, Ilyes voit', await I.evaluate(() => chatList().map(x => x.t || (x.poll ? 'SONDAGE' : '')).join(' | ')));
// 6) GIF : sans clé + GIF de la galerie
await M.click('[data-act="chatattach"]'); await M.waitForTimeout(300); await M.click('[data-act="gifopen"]'); await M.waitForTimeout(900);
log('GIF sans clé (leader)', await M.evaluate(() => !!document.querySelector('#gif-key')));
await M.evaluate(() => closeSheet(null));
await M.setInputFiles('#chat-gifin', '/tmp/media/anim.gif'); await M.waitForTimeout(1500);
log('GIF galerie', await M.evaluate(() => { const g = chatList().find(x => x.media && x.media.gif); return g && [g.ok, g.media.w, g.media.h]; }));
// 7) vidéo + redémarrage : pas de lien local cassé
await M.setInputFiles('#chat-gal', '/tmp/media/video.mp4'); await M.waitForTimeout(5000);
await M.reload(); await M.waitForTimeout(2500); await M.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await M.waitForTimeout(800);
log('vidéo après redémarrage', await M.evaluate(() => { const v = document.querySelector('.msg-vid video'); return v && [v.getAttribute('src').startsWith('blob:'), v.getAttribute('src').slice(0, 50)]; }), 'sauvé sans local', await M.evaluate(() => !localStorage.getItem('onfaitquoi-v2').includes('blob:')));
// 8) v26 : réactions, émojis, autocollants, Ne pas déranger
await I.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await I.waitForTimeout(400);
const tgt = await I.evaluate(() => chatList().filter(x => x.ok && x.t).slice(-1)[0].id);
await I.click(`#m-${tgt} .msg-b > p`); await I.waitForTimeout(300);
log('barre de réactions', await I.evaluate(() => document.querySelectorAll('.rbar button').length));
await I.waitForTimeout(400); await I.screenshot({ path: out + '/dbg.png' }); log('tgt', tgt, await I.evaluate(id => { const m = chatList().find(x => x.id === id); return [m.mid, m.t, !!document.querySelector('#m-' + id), document.querySelector('#sheet') && document.querySelector('#sheet').className]; }, tgt)); log('rbar état', await I.evaluate(() => { const b = document.querySelector('.rbar button[data-v="🔥"]'); const r = b.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), b.checkVisibility && b.checkVisibility()]; })); await I.evaluate(() => document.querySelector('.rbar button[data-v="🔥"]').click()); await I.waitForTimeout(900);
await sync(M); await sync(R); await M.waitForTimeout(300);
log('Med voit réaction', await M.evaluate(id => JSON.stringify(reactsOf(id)), tgt));
await R.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await R.waitForTimeout(300);
await R.click(`#m-${tgt} .rx`); await R.waitForTimeout(900); await sync(I);
log('Ilyes voit 2×🔥', await I.evaluate(id => JSON.stringify(reactsOf(id)), tgt));
await I.click(`#m-${tgt} .rx`); await I.waitForTimeout(900); await sync(M);
log('Ilyes retire → Med voit', await M.evaluate(id => JSON.stringify(reactsOf(id)), tgt), 'messages visibles', await M.evaluate(() => chatList().length));
// émoji perso
await M.evaluate(() => { closeSheet(null); (chatInbox = false, go('chat')); }); await M.waitForTimeout(300);
await M.click('[data-act="emopick"]'); await M.waitForTimeout(500);
await M.evaluate(() => { emoNewKind = 'emoji'; }); await M.setInputFiles('#emo-file', '/tmp/media/photo.jpg'); await M.waitForTimeout(500);
await M.fill('#emo-name', 'Pompe Max'); await M.click('[data-act="emocreate"]'); await M.waitForTimeout(2500);
log('émojis du groupe', await M.evaluate(() => JSON.stringify(emojiLib().emojis.map(e => e.name))));
await M.evaluate(() => closeSheet(null)); await M.waitForTimeout(300);
await M.fill('#chat-in', 'go :pompe'); await M.dispatchEvent('#chat-in', 'input'); await M.waitForTimeout(200);
log('suggestion :pompe', await M.evaluate(() => !document.querySelector('#mention-box').hidden && document.querySelector('#mention-box').textContent));
await M.click('[data-act="emopick2"]'); await M.click('[data-act="chatsend"]'); await M.waitForTimeout(900);
await M.fill('#chat-in', ':pompe_max:'); await M.click('[data-act="chatsend"]'); await M.waitForTimeout(900);
await sync(I); await I.evaluate(() => emojiFetch()); await I.waitForTimeout(600);
log('Ilyes voit l\'émoji', await I.evaluate(() => [document.querySelectorAll('.msg .cemo').length, document.querySelectorAll('.msg.emo .cemo').length]));
// autocollant
await I.click('[data-act="emopick"]'); await I.waitForTimeout(400); await I.click('[data-act="emotab"][data-v="sticker"]'); await I.waitForTimeout(200);
await I.evaluate(() => { emoNewKind = 'sticker'; }); await I.setInputFiles('#emo-file', '/tmp/media/photo.jpg'); await I.waitForTimeout(500);
await I.fill('#emo-name', 'riri_vener'); await I.click('[data-act="emocreate"]'); await I.waitForTimeout(2500);
log('feuille autocollants', await I.evaluate(() => document.querySelectorAll('.stk-it:not(.add)').length));
await I.click('.stk-it:not(.add)'); await I.waitForTimeout(1200); await sync(M);
log('Med voit autocollant', await M.evaluate(() => document.querySelectorAll('.msg.stk .msg-stk').length));
await M.screenshot({ path: out + '/c2-emoji.png' });
// réaction avec émoji perso
const t2 = await M.evaluate(() => chatList().filter(x => x.ok && x.t).slice(-1)[0].id);
await M.click(`#m-${t2} .msg-b`); await M.waitForTimeout(300);
log('émoji perso dans la barre', await M.evaluate(() => !!document.querySelector('.rbar button[data-v=":pompe_max:"]')));
await M.evaluate(() => document.querySelector('.rbar button[data-v=":pompe_max:"]').click()); await M.waitForTimeout(800);
// Ne pas déranger
await M.click('[data-act="notifset"]'); await M.waitForTimeout(300); await M.screenshot({ path: out + '/c2-dnd.png' });
await M.click('[data-act="dnd"][data-v="480"]'); await M.waitForTimeout(1500);
log('DND', await M.evaluate(() => [dndActive(), dndLabel(), document.querySelector('.chat-bell').textContent]));
const bk = await handle('https://onfaitquoi-app.netlify.app/api/backup/' + await M.evaluate(() => grpKey()) + '/med', 'GET', {}, null);
log('DND sauvé côté serveur', (() => { try { return JSON.stringify(JSON.parse(Buffer.from(bk.body).toString()).dnd); } catch (e) { return String(bk.body).slice(0, 200); } })());
await M.screenshot({ path: out + '/c2-react.png' });
const ov = await I.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.chat-quick,.conv'); }).slice(0, 3).map(e => e.tagName + '.' + e.className); });
log('overflow', ov, 'docW', await I.evaluate(() => document.documentElement.scrollWidth));
await I.screenshot({ path: out + '/c2-ilyes.png' });
log('errors', errs); await b.close();
