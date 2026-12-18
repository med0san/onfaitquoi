import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import crypto from 'crypto';
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const bus = []; let nid = 0; const errs = []; const store = {}, chat = {}, media = {}; const sha = s => crypto.createHash('sha256').update('ofq:' + s).digest('hex');
let ranges = [];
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
    const key = r.request().headers()['x-ofq-key'] || '', k = g + '/' + m; store[k] = { body: r.request().postData(), kh: sha(key) }; return r.fulfill({ status: 200, headers: H, body: '{"ok":true}' });
  });
  await ctx.route(/onfaitquoi-app\.netlify\.app\/api\/push/, r => r.fulfill({ status: 200, headers: H, body: r.request().method() === 'GET' ? '{"pub":"BAAA"}' : '{"ok":true}' }));
  await ctx.route(/onfaitquoi-app\.netlify\.app\/api\/chat/, async r => {
    const u = new URL(r.request().url()), [, , , g, m] = u.pathname.split('/');
    if (r.request().method() === 'GET') { const since = +(u.searchParams.get('since') || 0); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ msgs: (chat[g] || []).filter(x => x.ts > since) }) }); }
    const body = JSON.parse(r.request().postData()), msg = { id: body.id, mid: m, t: body.t, ts: Date.now() }; if (body.media) msg.media = body.media;
    (chat[g] = chat[g] || []).push(msg); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, msg }) });
  });
  await ctx.route(/onfaitquoi-app\.netlify\.app\/api\/media/, async r => {
    const u = new URL(r.request().url()), [, , , g, x] = u.pathname.split('/');
    if (r.request().method() === 'POST') {
      const id = u.searchParams.get('id'), part = +u.searchParams.get('part'), total = +u.searchParams.get('total'), body = r.request().postDataBuffer();
      const e = media[id] = media[id] || { parts: [], type: u.searchParams.get('type'), size: +u.searchParams.get('size') }; e.parts[part] = body;
      if (body.length > 3000000 || (part < total - 1 && body.length !== 3000000)) return r.fulfill({ status: 413, headers: H, body: '{}' });
      return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, done: part === total - 1 }) });
    }
    const e = media[x]; if (!e) return r.fulfill({ status: 404, body: '' });
    const all = Buffer.concat(e.parts), rg = /bytes=(\d*)-(\d*)/.exec(r.request().headers()['range'] || '');
    ranges.push(r.request().headers()['range'] || 'none');
    if (!rg) return r.fulfill({ status: 200, headers: { 'content-type': e.type, 'accept-ranges': 'bytes', 'access-control-allow-origin': '*' }, body: all });
    const s = +rg[1] || 0, en = Math.min(all.length - 1, rg[2] ? +rg[2] : s + 3000000 - 1);
    return r.fulfill({ status: 206, headers: { 'content-type': e.type, 'accept-ranges': 'bytes', 'content-range': `bytes ${s}-${en}/${all.length}`, 'access-control-allow-origin': '*' }, body: all.subarray(s, en + 1) });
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
await M.evaluate(() => pushMine()); await M.click('[data-tab="chat"]'); await M.waitForTimeout(300);
await M.fill('#chat-in', 'Regarde ma barre 😤'); await M.click('[data-act="chatattach"]'); await M.waitForTimeout(400); console.log('options', await M.evaluate(() => [...document.querySelectorAll('.att-opt b')].map(x => x.textContent).join(' | '))); await M.screenshot({ path: out + '/attach.png' });
await M.setInputFiles('#chat-cam', '/tmp/media/photo.jpg'); await M.waitForTimeout(2500);
await M.setInputFiles('#chat-gal', '/tmp/media/video.mp4'); await M.waitForTimeout(6000);
console.log('Med messages', await M.evaluate(() => JSON.stringify(chatList().map(x => [x.t, x.media && x.media.kind, x.media && x.media.w, x.media && x.media.h, x.media && x.media.dur, !!(x.media && x.media.poster), x.ok]))));
console.log('médias stockés', Object.entries(media).map(([k, v]) => `${v.type} ${v.parts.length} morceau(x) ${Buffer.concat(v.parts).length} o`).join(' | '));
console.log('notif ntfy', bus.map(x => JSON.parse(x.message)).filter(d => d.k === 'chat').map(d => d.n).join(' | '));
await sync(I); await I.click('[data-tab="chat"]'); await I.waitForTimeout(2500);
const st = await I.evaluate(() => ({ img: [...document.querySelectorAll('.msg-img img')].map(i => [i.complete, i.naturalWidth]), vid: [...document.querySelectorAll('.msg-vid video')].map(v => [v.getAttribute('src').slice(-30), !!v.getAttribute('poster')]) }));
console.log('Ilyes voit', JSON.stringify(st));
await I.evaluate(() => { const v = document.querySelector('.msg-vid video'); v.muted = true; v.play().catch(() => {}); }); await I.waitForTimeout(2500);
console.log('vidéo joue', await I.evaluate(() => { const v = document.querySelector('.msg-vid video'); return [v.readyState, +v.currentTime.toFixed(1), v.error && v.error.code]; }), 'ranges', ranges.slice(-4).join(','));
await I.screenshot({ path: out + '/media-ilyes.png' });
await I.click('.msg-img'); await I.waitForTimeout(500); console.log('visionneuse', await I.evaluate(() => !!document.querySelector('.imgv img')));
await I.screenshot({ path: out + '/media-viewer.png' });
console.log('docW', await M.evaluate(() => document.documentElement.scrollWidth), 'errors', errs); await b.close();
