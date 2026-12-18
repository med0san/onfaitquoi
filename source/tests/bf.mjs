import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const posts = [];
await ctx.route(/ntfy\.sh/, r => { if (r.request().method() === 'POST') { posts.push(JSON.parse(JSON.parse(r.request().postData()).message)); return r.fulfill({ status: 200, body: '{}' }); } return r.abort(); });
await ctx.route(/jsonblob|pollinations|ytimg/, r => r.abort());
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + (e.stack || '').split('\n')[1]));
await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(300);
await p.evaluate(() => {
  state.me = 'med'; state.present = ['med']; member('med').pin = { v: 1, at: 1, salt: 'x', hash: 'h' }; state.auth = 'h'; state.wkey = 'k'.repeat(30); state.start = '2026-11-17'; state.mig = {}; state.logs = [];
  const mk = (k, en, prs) => { const sid = sessionFor(k); state.logs.push({ id: uid(), by: 'med', date: k, ts: fromKey(k).getTime() + 18 * 36e5, sessionId: sid, name: SESSIONS[sid].name, entries: { med: en }, prs: prs ? { med: prs } : {} }); };
  const S = (kg, r, n = 3) => [...Array(n)].map(() => ({ kg, reps: r }));
  // séances réellement notées
  mk('2026-11-18', { dci_smith: S(30, 8), dev_mil_halt: S(14, 8), elev_lat_halt: S(8, 12) });   // mer TA? (selon le planning)
  mk('2026-12-01', Object.fromEntries(items(sessionFor('2026-12-01'), 'seche').map(it => [it.ex, S(EX[it.ex].k === 'db' ? 16 : 40, 8)])));
  mk('2026-12-02', Object.fromEntries(items(sessionFor('2026-12-02'), 'seche').map(it => [it.ex, S(EX[it.ex].k === 'db' ? 18 : 45, 8)])), [items(sessionFor('2026-12-02'), 'seche')[0].ex]);
  mk('2026-12-04', Object.fromEntries(items(sessionFor('2026-12-04'), 'seche').map(it => [it.ex, S(EX[it.ex].k === 'db' ? 18 : 42.5, 8)])));
  state.logs.sort((a, b) => a.ts - b.ts); save(true);
});
console.log('sessions', await p.evaluate(() => ['2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05','2026-12-06','2026-12-08','2026-12-09','2026-12-10'].map(k => k.slice(8) + ':' + sessionFor(k)).join(' ')));
console.log('misses before', await p.evaluate(() => missedDays('med').join(',')));
await p.reload(); await p.waitForTimeout(3500);
console.log('misses after', await p.evaluate(() => missedDays('med').join(',')));
console.log('est logs', await p.evaluate(() => state.logs.filter(l => l.est).map(l => l.date.slice(5) + ' ' + l.sessionId + (Object.keys(l.prs).length ? ' PR:' + l.prs.med.join('/') : '')).join(' | ')));
console.log('exemple 3 déc', await p.evaluate(() => { const l = state.logs.find(l => l.date === '2026-12-03'); return l && JSON.stringify(l.entries.med).slice(0, 300); }));
console.log('exemple 9 déc', await p.evaluate(() => { const l = state.logs.find(l => l.date === '2026-12-09'); return l && JSON.stringify(l.entries.med).slice(0, 300); }));
console.log('published silent', posts.filter(x => x.k === 'log').length, posts.filter(x => x.k === 'log' && x.n).length, 'flag', await p.evaluate(() => JSON.stringify(state.mig)));
await p.screenshot({ path: '/home/claude/v6shots/bf-toast.png' });
await p.click('[data-tab="jours"]'); await p.waitForTimeout(800);
await p.click('[data-act="calwho"][data-id="med"]'); await p.waitForTimeout(800);
await p.screenshot({ path: '/home/claude/v6shots/bf-jours.png', fullPage: true });
// second reload: no double
await p.reload(); await p.waitForTimeout(3000);
console.log('logs count stable', await p.evaluate(() => state.logs.length));
// manual flow for 6 dec
await p.click('[data-tab="jours"]'); await p.waitForTimeout(500);
const btn = p.locator('[data-act="bf"]'); console.log('bf button (doit être 0)', await btn.count()); await p.evaluate(() => openSheet(dayDetail('2026-12-06'))); await p.waitForTimeout(300); const bb = p.locator('#sheet-box [data-act="bf"]'); console.log('bouton dans le jour', await bb.count());
await bb.click(); await p.waitForTimeout(300);
await p.screenshot({ path: '/home/claude/v6shots/bf-sheet.png' });
console.log('errors', errs);
await b.close();
