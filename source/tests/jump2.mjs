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
await M.evaluate(() => { chatInbox = false; state.chatConv = 'team'; go('chat'); }); await M.waitForTimeout(400);
const mode = () => M.evaluate(() => document.querySelector('.chat-bar .chat-send').classList.contains('mic'));
log('vide → micro', await mode());
await M.fill('#chat-in', 'salut'); log('texte → envoyer', !(await mode()));
await M.keyboard.press('Enter'); await M.waitForTimeout(800); log('après envoi → micro', await mode());
for (let k = 0; k < 40; k++) { await M.fill('#chat-in', 'message ' + k); await M.keyboard.press('Enter'); await M.waitForTimeout(60); }
await M.waitForTimeout(1500);
const vis = () => M.evaluate(() => { const e = document.getElementById('chat-jump'); return !e || e.hidden ? 'caché' : [...e.querySelectorAll('button')].filter(b => !b.hidden).map(b => b.dataset.j).join(','); });
await M.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await M.waitForTimeout(2500);
log('en bas, immobile', await vis());
await M.mouse.move(200, 400); for (let k = 0; k < 6; k++) { await M.mouse.wheel(0, -150); await M.waitForTimeout(60); } await M.waitForTimeout(200);
log('je remonte', await vis());
await M.waitForTimeout(2600); log('j\'arrête 2 s', await vis());
for (let k = 0; k < 6; k++) { await M.mouse.wheel(0, 150); await M.waitForTimeout(60); } await M.waitForTimeout(200);
log('je redescends', await vis());
await M.mouse.wheel(0, -30); await M.waitForTimeout(200); log('petit mouvement', await vis());
log('errors', errs);
await b.close();
