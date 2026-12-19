import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const W = +(process.argv[2] || 390), out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const bus = []; let nid = 0; const errs = [];
const log = (...a) => console.log(...a);
async function phone(name, mid, pin) {
  const ctx = await b.newContext({ viewport: { width: 380, height: 760 }, deviceScaleFactor: 2, permissions: ['microphone'] });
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
  await ctx.route(/open-meteo/, r => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify({ current: { temperature_2m: 12.6, weather_code: 2, wind_speed_10m: 9 }, hourly: { time: Array.from({ length: 48 }, (_, i) => { const d = new Date(Date.now() + i * 36e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + ':00'; }), temperature_2m: Array.from({ length: 48 }, (_, i) => 10 + (i % 6)), precipitation_probability: Array.from({ length: 48 }, (_, i) => i > 6 ? 60 : 5), weather_code: Array.from({ length: 48 }, (_, i) => i > 6 ? 61 : (i % 3 ? 1 : 0)) } }) }));
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(800);
  await p.evaluate(async ([mid, pin]) => { const m = member(mid); m.pin = await makePin(pin, 1); state.wkey = await wkeyFrom(pin, mid); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs(mid); }, [mid, pin]);
  await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
  await p.evaluate(() => pushMine()); await p.waitForTimeout(300);
  return p;
}
const sync = p => p.evaluate(async () => { syncing = false; await syncNow(); await dmFetch(); });
const O = '/home/claude/promo';
const I = await phone('ilyes', 'ilyes', '1357');
const R = await phone('riri', 'riri', '4321');
const M = await phone('med', 'med', '2580');
for (const p of [M, I, R]) await p.evaluate(() => { window.secretCheck = () => {}; confirmDrop = async () => true; });
// des séances réalistes sur 3 semaines pour tout le monde
await M.evaluate(() => {
  const P = { med: [80, 100, 9], ilyes: [70, 90, 7], riri: [90, 110, 12] }, ex = (b, s, t, k) => ({ dc_barre: [{ kg: b + k, reps: 8 }, { kg: b + k, reps: 7 }, { kg: b + k + 2.5, reps: 5 }], squat_barre: [{ kg: s + k, reps: 6 }, { kg: s + k, reps: 6 }], tractions_bw: [{ kg: 0, reps: t }, { kg: 0, reps: t - 2 }], elev_lat_halt: [{ kg: 10, reps: 15 }, { kg: 10, reps: 12 }] });
  for (let d = 20; d >= 1; d--) for (const [mid, [b, s, t]] of Object.entries(P)) { if ((d + mid.length) % 3 === 0) continue; const ts = Date.now() - d * 864e5; state.logs.push({ id: uid(), grp: uid(), by: mid, date: dKey(new Date(ts)), ts, sessionId: 'pushA', name: ['Pecs · épaules', 'Jambes', 'Dos · biceps'][d % 3], entries: { [mid]: ex(b, s, t, Math.round((20 - d) / 4) * 2.5) }, prs: d % 5 === 0 ? { [mid]: ['dc_barre'] } : {} }); }
  const ts = Date.now() - 6 * 36e5; state.logs.push({ id: uid(), grp: uid(), by: 'med', date: todayKey(), ts, sessionId: 'pushA', name: 'Pecs · épaules', entries: { med: { dc_barre: [{ kg: 92.5, reps: 6 }, { kg: 92.5, reps: 5 }], dev_militaire: [{ kg: 50, reps: 8 }], elev_lat_halt: [{ kg: 12, reps: 12 }] } }, prs: { med: ['dc_barre'] } });
  state.logs.sort((a, b) => a.ts - b.ts); meM().weights = [{ d: todayKey(), kg: 78 }]; state.gBest = { flappy: 23, g2048: 2840, snake: 31 }; save(true); pushMine();
});
await M.waitForTimeout(500);
for (const p of [I, R]) { await sync(p); }
await I.evaluate(() => { state.gWeek = { wk: wkMon(), id: weekGame(), v: 17 }; profTouch({ gw: state.gWeek, gb: { flappy: 17 } }); pushMine(); });
await R.evaluate(() => { state.gWeek = { wk: wkMon(), id: weekGame(), v: 21 }; profTouch({ gw: state.gWeek, gb: { flappy: 21 } }); pushMine(); });
// stories : ilyes et riri postent une photo
const shot = async (p, color, txt) => p.evaluate(async ([c, t]) => { const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1280; const x = cv.getContext('2d'); const g = x.createLinearGradient(0, 0, 720, 1280); g.addColorStop(0, c); g.addColorStop(1, '#111'); x.fillStyle = g; x.fillRect(0, 0, 720, 1280); x.font = '220px serif'; x.textAlign = 'center'; x.fillText(t, 360, 620); x.fillStyle = '#fff'; x.font = 'bold 54px system-ui'; x.fillText('Séance jambes 🔥', 360, 820); const bl = await new Promise(o => cv.toBlob(o, 'image/jpeg', .9)); const id = await uploadMedia(bl, 'image/jpeg'); await storyPost({ add: { media: id, kind: 'image', cap: 'Les jambes ne mentent pas 🦵🔥' } }); }, [color, txt]);
await shot(I, '#3b82f6', '🏋️'); await shot(R, '#f97316', '🦵');
// défi
console.log('DEFI', await M.evaluate(async () => { const ok = await defiPost({ set: { t: '100 tractions', goal: 100, unit: 'tractions' } }); return [ok, defiList().length, JSON.stringify(defi).slice(0, 200)]; })); await M.evaluate(async () => { await defiAdd(40, defiList()[0].id); });
console.log('I', await I.evaluate(async () => { defi = null; await defiFetch(); return [JSON.stringify(defi).slice(0, 150), defiList().length, state.me, grpKey()]; })); await I.evaluate(async () => { for (let k = 0; k < 10 && !defiList().length; k++) { defi = null; await new Promise(r => setTimeout(r, 300)); await defiFetch(); } await defiAdd(35, defiList()[0].id); });
await R.evaluate(async () => { for (let k = 0; k < 10 && !defiList().length; k++) { defi = null; await new Promise(r => setTimeout(r, 300)); await defiFetch(); } await defiAdd(80, defiList()[0].id); });
await sync(M);
M.on('console', m => console.log('page:', m.text()));
const snap = async (name, fn, wait = 600) => { await M.evaluate(fn); await M.waitForTimeout(wait); await M.screenshot({ path: `${O}/${name}.jpg`, type: 'jpeg', quality: 92 }); console.log('ok', name); };
await snap('s1_seance', () => { go('seance'); render(true); window.scrollTo(0, 0); });
await M.evaluate(async () => { await storyFetch(true); defi = null; await defiFetch(); });
await snap('s2_equipe', () => { befit = { day: todayKey(), at: Date.now() - 40000 }; go('equipe'); render(true); window.scrollTo(0, 0); }, 1200);
await M.evaluate(() => { befit = null; });
await snap('s3_story', () => { render(true); storyOpen('riri'); }, 1500);
await M.evaluate(() => storyClose());
await snap('s4_defi', async () => { defi = null; await defiFetch(); go('equipe'); render(true); const el = [...document.querySelectorAll('.card')].find(c => /100 tractions/.test(c.textContent) && c.querySelector('[data-act="dfwith"]')); console.log(!!el); if (el) el.scrollIntoView({ block: 'center' }); }, 800);
await snap('s5_arcade', () => { arcOpen(); }, 500);
await M.evaluate(() => gPlay('g2048')); for (const d of ['L','U','R','U','L','U','R','D','L','U','R','U','L','U','L','U','R','U']) await M.evaluate(d => { const b = document.querySelector(`[data-g="mv"][data-d="${d}"]`); b && b.click(); }, d);
await snap('s6_2048', () => {}, 300);
await snap('s8_wgame', () => { arcClose(); go('equipe'); render(true); const el = document.querySelector('.wgame'); if (el) el.scrollIntoView({ block: 'center' }); }, 700);
await M.evaluate(() => { arcOpen(); gPlay('flappy'); }); await M.waitForTimeout(200);
for (let k = 0; k < 3; k++) { await M.evaluate(() => document.getElementById('fl').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await M.waitForTimeout(380); }
await M.screenshot({ path: `${O}/s7_flappy.jpg`, type: 'jpeg', quality: 92 });
await M.evaluate(() => arcClose());
await snap('s9_recov', () => { go('seance'); render(true); const el = document.querySelector('.recov'); if (el) el.scrollIntoView({ block: 'center' }); }, 700);
await snap('s10_ranks', () => { go('moi'); render(true); const el = document.querySelector('.ranks'); if (el) el.scrollIntoView({ block: 'center' }); }, 700);

// connexions
await M.evaluate(async () => { closeSheet(null); await healthOn(); closeSheet(null); const u = HEALTH_URL();
  for (let i = 6; i >= 0; i--) { const d = dKey(addDays(new Date(), -i)); await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: d, steps: [6400, 9100, 7300, 11200, 8800, 12400, 9650][6 - i], sleep: [7.2, 6.5, 8, 7.4, 6.9, 7.8, 7.5][6 - i], rhr: 56, weight: i === 0 ? 77.8 : undefined }) }); }
  state.stepsShare = true; await healthFetch(true); });
await snap('s11_health', () => { go('moi'); render(true); document.querySelectorAll('details').forEach(d => d.open = true); const el = document.querySelector('.conn'); if (el) el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -10); }, 900);
await M.evaluate(async () => { await icsMake(); }); await M.waitForTimeout(600);
await M.screenshot({ path: `${O}/s12_agenda.jpg`, type: 'jpeg', quality: 92 });
await M.evaluate(() => { closeSheet(null); state.meteoOn = true; hr = { bpm: 0, name: 'Polar H10', dev: { gatt: { disconnect() {} } } }; for (let i = 0; i < 60; i++) hrTick(112 + (i % 40)); hrTick(147); go('seance'); render(true); }); await M.waitForTimeout(1200);
await snap('s13_meteo', () => { const el = document.getElementById('meteo-card'); if (el) el.scrollIntoView({ block: 'center' }); window.scrollBy(0, -120); }, 600);
await M.evaluate(async () => { rc = null; await repStart('pompes'); rc.n = 17; repSheet(); }); await M.waitForTimeout(400);
await M.screenshot({ path: `${O}/s14_reps.jpg`, type: 'jpeg', quality: 92 });
await M.evaluate(() => { repStop(); rc = null; closeSheet(null); hr = null; hrPill(); });

// vidéo du mois : on garde le fichier fait par l'appli
await M.evaluate(() => { go('moi'); render(true); vidMake(); }); await M.waitForTimeout(11800);
const b64 = await M.evaluate(async () => { const r = new FileReader(); return await new Promise(o => { r.onload = () => o(r.result.split(',')[1]); r.readAsDataURL(vidOut.blob); }); });
const fs = await import('fs'); fs.writeFileSync(`${O}/month.mp4`, Buffer.from(b64, 'base64'));
console.log('errors', errs); await b.close();
