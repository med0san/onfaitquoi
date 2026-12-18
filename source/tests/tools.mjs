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
// 1) à la salle
await M.evaluate(() => go('seance')); await M.waitForTimeout(300);
log('carte salle', await M.evaluate(() => !!document.querySelector('.gym-card') && document.querySelector('.gym-card').innerText.replace(/\s+/g, ' ').slice(0, 90)));
await M.evaluate(() => document.querySelector('[data-act="gymin"]').click()); await M.waitForTimeout(800);
await sx(I); await I.evaluate(() => go('equipe')); await I.waitForTimeout(400);
log('Ilyes voit Med à la salle', await I.evaluate(() => [...document.querySelectorAll('.gym-p b')].map(b => b.textContent)));
await M.screenshot({ path: out + '/tools-seance.png', fullPage: false });
// 2) défi
await M.evaluate(() => go('equipe')); await M.waitForTimeout(300); await M.evaluate(() => document.querySelector('[data-act="defiset"]').click()); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="defiidea"][data-t="Pompes"]').click());
await M.evaluate(() => document.querySelector('[data-act="defigo"]').click()); await M.waitForTimeout(800);
log('défi lancé', await M.evaluate(() => document.querySelector('.defi h3')?.textContent));
await I.evaluate(() => { defiFetch(true); go('equipe'); }); await I.waitForTimeout(700);
await I.evaluate(() => document.querySelector('[data-act="defiadd"][data-v="25"]').click()); await I.waitForTimeout(700);
await I.evaluate(() => document.querySelector('[data-act="defiadd"][data-v="10"]').click()); await I.waitForTimeout(700);
await sx(M); await M.evaluate(() => { defiFetch(true); go('equipe'); }); await M.waitForTimeout(800);
log('Med voit le défi', await M.evaluate(() => [...document.querySelectorAll('.defi-r')].map(r => r.innerText.replace(/\s+/g, ' '))));
await M.evaluate(() => document.querySelector('.defi').scrollIntoView()); await M.screenshot({ path: out + '/tools-defi.png' });
// 3) disques
await M.evaluate(() => document.querySelector('[data-act="plates"]').click()); await M.waitForTimeout(300);
await M.fill('#pl-kg', '100'); await M.waitForTimeout(150);
log('100 kg', await M.evaluate(() => document.querySelector('.pl-res').textContent));
await M.fill('#pl-kg', '62,5'); await M.waitForTimeout(150);
log('62,5 kg', await M.evaluate(() => document.querySelector('.pl-res').textContent));
await M.evaluate(() => document.querySelector('[data-act="plbar"][data-v="10"]').click()); await M.waitForTimeout(150);
log('62,5 kg barre EZ', await M.evaluate(() => document.querySelector('.pl-res').textContent));
await M.fill('#pl-kg', '101'); await M.waitForTimeout(150); log('101 kg', await M.evaluate(() => document.querySelector('#pl-out').innerText.replace(/\s+/g, ' ')));
await M.fill('#pl-kg', '100'); await M.evaluate(() => document.querySelector('[data-act="plbar"][data-v="20"]').click()); await M.waitForTimeout(150); await M.screenshot({ path: out + '/tools-plates.png' });
await M.evaluate(() => closeSheet(null));
// 4) chrono
await M.evaluate(() => document.querySelector('.tool-row [data-act="chrono"]').click()); await M.waitForTimeout(200);
await M.evaluate(() => document.querySelector('[data-act="chrset"][data-v="20"]').click());
await M.evaluate(() => document.querySelector('#chr-go').click()); await M.waitForTimeout(1200);
log('décompte', await M.evaluate(() => [document.querySelector('#chr-t').textContent, document.querySelector('#chr-sub').textContent]));
await M.waitForTimeout(3500);
log('en cours', await M.evaluate(() => [document.querySelector('#chr-t').textContent, document.querySelector('#chr-sub').textContent]));
await M.screenshot({ path: out + '/tools-chrono.png' });
await M.evaluate(() => document.querySelector('#chr-go').click()); await M.waitForTimeout(300);
log('pause', await M.evaluate(() => [document.querySelector('#chr-t').textContent, document.querySelector('#chr-go').textContent]));
await M.evaluate(() => document.querySelector('[data-act="chrmode"][data-v="down"]').click());
await M.evaluate(() => { chr.target = 3; chronoDraw(true); document.querySelector('#chr-go').click(); }); await M.waitForTimeout(3600);
log('minuteur 3 s fini', await M.evaluate(() => [document.querySelector('#chr-t').textContent, document.querySelector('#chr-sub').textContent]));
// chrono lié à une série de gainage
log('chrono → série', await M.evaluate(() => {
  const d = document.createElement('div'); d.innerHTML = '<input data-in="reps" data-m="med" data-i="0" data-s="0"><button class="check" data-act="noop" data-m="med" data-i="0" data-s="0" aria-pressed="false"></button>'; document.body.appendChild(d);
  chronoOpen({ mode: 'up', target: 30, set: { m: 'med', i: '0', s: '0' } }); chr.acc = 42.4; chronoDraw(); const t = document.querySelector('#chr-save'); const vis = !t.hidden; chronoSave(); const v = d.querySelector('input').value; d.remove(); return [vis, v, !!chr];
}));
await M.evaluate(() => chronoClose());
// 5) épingler
await I.evaluate(() => { chatInbox = false; state.chatConv = 'team'; go('chat'); }); await I.waitForTimeout(300);
await I.fill('#chat-in', 'Séance ce soir 18h30, soyez là !'); await I.keyboard.press('Enter'); await I.waitForTimeout(900);
const pid = await I.evaluate(() => chatList().slice(-1)[0].id);
await I.evaluate(id => document.querySelector(`.msg-b[data-id="${id}"] > p`).click(), pid); await I.waitForTimeout(300);
await I.evaluate(() => document.querySelector('#sheet-box [data-act="msgpin"]').click()); await I.waitForTimeout(800);
await M.evaluate(() => { chatInbox = false; state.chatConv = 'team'; go('chat'); }); await sx(M); await M.evaluate(() => chatFetch()); await M.waitForTimeout(600);
log('Med voit épinglé', await M.evaluate(() => document.querySelector('.pin-bar')?.innerText.replace(/\s+/g, ' ')));
// 6) vocal
log('bouton micro', await M.evaluate(() => document.querySelector('.chat-bar .chat-send').classList.contains('mic')));
await M.evaluate(() => document.querySelector('.chat-bar .chat-send').click()); await M.waitForTimeout(2500);
log('enregistre', await M.evaluate(() => [!!document.querySelector('#rec-bar'), document.querySelector('#rec-t')?.textContent, document.querySelectorAll('#rec-w i').length]));
await M.screenshot({ path: out + '/tools-rec.png' });
await M.evaluate(() => document.querySelector('[data-act="recsend"]').click()); await M.waitForTimeout(2500);
const am = await M.evaluate(() => { const m = chatList().slice(-1)[0]; return [m.ok, m.media && m.media.kind, m.media && m.media.dur, m.media && m.media.wave]; });
log('vocal envoyé', am);
await I.evaluate(() => chatFetch()); await I.waitForTimeout(700);
log('Ilyes voit le vocal', await I.evaluate(() => [!!document.querySelector('.msg-aud'), document.querySelector('.msg-aud .aud-t')?.textContent]));
await I.evaluate(() => document.querySelector('.msg-aud').click()); await I.waitForTimeout(1200);
log('lecture', await I.evaluate(() => [document.querySelector('.msg-aud').classList.contains('playing') || (audEl && audEl.currentTime > 0), audEl && audEl.currentTime.toFixed(1), audEl && audEl.error && audEl.error.code]));
await I.screenshot({ path: out + '/tools-voice.png' });
// annulation
await M.evaluate(() => document.querySelector('.chat-bar .chat-send').click()); await M.waitForTimeout(1200);
await M.evaluate(() => document.querySelector('[data-act="recx"]').click()); await M.waitForTimeout(600);
log('annulé', await M.evaluate(() => [!document.querySelector('#rec-bar'), !document.querySelector('.chat-bar').hidden, chatList().filter(m => m.media && m.media.kind === 'audio').length]));
// liste : aperçu vocal
await M.evaluate(() => { chatInbox = true; render(true); }); await M.waitForTimeout(200);
log('liste', await M.evaluate(() => document.querySelector('.ib-row[data-id="team"] .ib-prev').textContent));
// Jours : défi en haut
await M.evaluate(() => go('jours')); await M.waitForTimeout(300); log('défi dans Jours', await M.evaluate(() => !!document.querySelector('.defi')));
log('docW', await M.evaluate(() => document.documentElement.scrollWidth), 'errors', errs);
await b.close();
