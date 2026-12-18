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
// quelques séances pour avoir des badges
await M.evaluate(() => { const tk = todayKey(); for (let k = 1; k <= 12; k++) state.logs.push({ id: 'x' + k, date: dKey(addDays(fromKey(tk), -k * 2)), name: 'Push A', ts: Date.now() - k * 2 * 864e5, by: 'med', entries: { med: { dc: [{ kg: 60, reps: 8 }] } }, prs: { med: k % 3 ? [] : ['dc'] } }); save(); gymSet(true); });
await M.evaluate(() => go('profils')); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="prof"][data-id="med"]').click()); await M.waitForTimeout(400);
log('ma carte', await M.evaluate(() => document.querySelector('#sheet-box').innerText.replace(/\s+/g, ' ').slice(0, 260)));
await M.evaluate(() => document.querySelector('#sheet-box [data-act="profedit"]').click()); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="profban"][data-v="#f472b6"]').click()); await M.waitForTimeout(300);
await M.fill('#pf-note', 'En prise de masse 💪'); await M.fill('#pf-pron', 'Le GOAT du DC'); await M.fill('#pf-bio', 'Objectif 100 kg au développé couché avant l\'été.');
await M.setInputFiles('#ban-file', '/tmp/ban.gif'); await M.waitForTimeout(1500);
await M.fill('#pf-note', 'En prise de masse 💪'); await M.fill('#pf-pron', 'Le GOAT du DC'); await M.fill('#pf-bio', 'Objectif 100 kg au développé couché avant l\'été.');
await M.evaluate(() => document.querySelector('[data-act="profsave"]').click()); await M.waitForTimeout(500);
log('carte après', await M.evaluate(() => [member('med').note, member('med').bio, member('med').bannerImg, !!document.querySelector('.pc-ban')?.style.backgroundImage]));
await M.screenshot({ path: out + '/prof-me.png' });
await M.evaluate(() => document.querySelector('.pc-badges').click()); await M.waitForTimeout(300);
log('badges', await M.evaluate(() => [...document.querySelectorAll('.pc-bi:not(.off) b')].map(b => b.textContent)));
await M.screenshot({ path: out + '/prof-badges.png' });
await M.evaluate(() => closeSheet(null));
await M.evaluate(async () => { await pushMine(); });
// Ilyes ouvre la carte de Med depuis le tchat
await I.evaluate(async () => { syncing = false; await syncNow(); });
await M.evaluate(() => { chatInbox = false; state.chatConv = 'team'; go('chat'); }); await M.fill('#chat-in', 'Yo'); await M.keyboard.press('Enter'); await M.waitForTimeout(800);
await I.evaluate(async () => { chatInbox = false; state.chatConv = 'team'; go('chat'); await chatFetch(); }); await I.waitForTimeout(600);
await I.evaluate(() => document.querySelector('.msg-av[data-act="prof"]').click()); await I.waitForTimeout(400);
log('Ilyes voit', await I.evaluate(() => document.querySelector('#sheet-box').innerText.replace(/\s+/g, ' ').slice(0, 300)));
await I.screenshot({ path: out + '/prof-other.png' });
await I.evaluate(() => document.querySelector('[data-act="profdm"]').click()); await I.waitForTimeout(400);
log('→ privé', await I.evaluate(() => [tab, convOf(), chatInbox]));
log('errors', errs, 'docW', await I.evaluate(() => document.documentElement.scrollWidth));
await b.close();
