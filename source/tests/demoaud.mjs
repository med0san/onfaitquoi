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
const res = await M.evaluate(async () => {
  const out = [];
  for (let k = 0; k < FAQ.length; k++) {
    const f = FAQ[k]; closeSheet(null); if (f.go) go(f.go); await new Promise(r => setTimeout(r, 250)); if (f.go === 'chat' && !/notif|ne pas deranger|idee|sugg/.test(f.k)) { const t = document.querySelector('[data-act="conv"][data-id="team"]'); t && t.click(); await new Promise(r => setTimeout(r, 300)); }
    const row = [k + ' ' + f.q];
    f.a.forEach((st, i) => {
      const labels = [...st.matchAll(/<b>(.*?)<\/b>/g)].map(m => m[1].replace(/<[^>]+>/g, ''));
      labels.forEach((lb, j) => {
        const el = demoFind(lb);
        const last = j === labels.length - 1 && i === f.a.length - 1;
        row.push((el ? (demoSafe(el) ? '✔' : '·') : '✗') + lb + (el ? '[' + (el.dataset.act || el.dataset.tab || el.tagName) + ']' : ''));
        if (el && demoSafe(el) && !last) { try { if (el.tagName === 'SUMMARY') el.parentElement.open = true; else el.click(); } catch (e) {} }
      });
    });
    await new Promise(r => setTimeout(r, 300));
    out.push(row.join(' | '));
  }
  closeSheet(null);
  return out;
});
console.log(res.join('\n'));
log('errors', errs);
await b.close();
