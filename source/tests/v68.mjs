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
  await ctx.route(/open-meteo/, r => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify({ current: { temperature_2m: 11.4, weather_code: 3, wind_speed_10m: 14 }, hourly: { time: Array.from({ length: 48 }, (_, i) => new Date(Date.now() + i * 36e5).toISOString().slice(0, 13) + ':00'), temperature_2m: Array.from({ length: 48 }, (_, i) => 8 + i % 7), precipitation_probability: Array.from({ length: 48 }, (_, i) => i < 3 ? 10 : 70), weather_code: Array.from({ length: 48 }, (_, i) => i < 3 ? 2 : 61) } }) }));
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
const I = await phone('ilyes', 'ilyes', '1357');
for (const p of [M, I]) await p.evaluate(() => { window.secretCheck = () => {}; });
for (const p of [M, I]) await p.evaluate(() => { window.secretCheck = () => {}; window.ask = async () => true; });
await M.evaluate(() => { go('moi'); render(true); }); await M.waitForTimeout(800);
log('conn', await M.evaluate(() => !!document.querySelector('.conn') && !!document.getElementById('hl-card')));
await M.click('[data-act="hlon"]'); await M.waitForTimeout(800);
log('guide', await M.evaluate(() => [!!state.healthTok, (document.querySelector('.hl-url') || {}).textContent]));
// envoi « Raccourci iPhone » puis « HC Webhook »
const H = await M.evaluate(() => HEALTH_URL());
log('iphone', await M.evaluate(async u => (await (await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ steps: '8 432', weight: '77,6', rhr: 58, sleep: 7.5 }) })).json()), H));
log('android', await M.evaluate(async u => (await (await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ timestamp: new Date().toISOString(), steps: [{ count: 5000, start_time: new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10) + 'T00:00:00Z', end_time: new Date(Date.now() - 864e5).toISOString().slice(0, 10) + 'T00:00:00Z' }], weight: [{ kilograms: 77.9, time: new Date(Date.now() - 864e5).toISOString() }], resting_heart_rate: [{ bpm: 60, time: new Date().toISOString() }], exercise: [{ type: 'running', start_time: new Date(Date.now() - 3e6).toISOString(), end_time: new Date().toISOString(), duration_seconds: 1800, distance_meters: 5200 }] }) })).json()), H));
log('mauvais jeton', await M.evaluate(async u => (await fetch(u.replace(/t=[a-f0-9]+/, 't=nope0000000000000000'), { method: 'POST', body: '{"steps":1}' })).status, H));
await M.evaluate(async () => { closeSheet(null); await healthFetch(true); go('moi'); render(true); }); await M.waitForTimeout(600);
log('carte santé', await M.evaluate(() => [(document.getElementById('hl-card') || {}).innerText.slice(0, 160).replace(/\n/g, ' | '), meM().weights.slice(-1)[0]]));
await M.screenshot({ path: out + '/v68_health.png' });
// import Hevy + Strong
const hevy = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n"Push","10 Nov 2026, 18:30","10 Nov 2026, 19:40","","Bench Press (Barbell)","","",0,warmup,40,10,,,\n"Push","10 Nov 2026, 18:30","10 Nov 2026, 19:40","","Bench Press (Barbell)","","",1,normal,80,8,,,\n"Push","10 Nov 2026, 18:30","10 Nov 2026, 19:40","","Lateral Raise (Dumbbell)","","",0,normal,10,15,,,\n"Push","10 Nov 2026, 18:30","10 Nov 2026, 19:40","","Zercher Carry","","",0,normal,60,1,,,\n"Pull","12 Nov 2026, 18:30","12 Nov 2026, 19:40","","Pull Up","","",0,normal,,10,,,\n"Pull","12 Nov 2026, 18:30","12 Nov 2026, 19:40","","Lat Pulldown (Cable)","","",0,normal,55,10,,,\n';
const strong = 'Date;Workout Name;Duration;Exercise Name;Set Order;Weight;Reps;Distance;Seconds;Notes;Workout Notes;RPE\n2026-11-05 18:00:00;Jambes;1h;Squat (Barbell);1;100;5;0;0;;;\n2026-11-05 18:00:00;Jambes;1h;Leg Press;1;180;10;0;0;;;\n2026-11-05 18:00:00;Jambes;1h;Développé couché barre;1;70;8;0;0;;;\n';
const n0 = await M.evaluate(() => state.logs.filter(l => l.entries && l.entries.med).length);
await M.setInputFiles('#imp-file', { name: 'hevy.csv', mimeType: 'text/csv', buffer: Buffer.from(hevy) }); await M.waitForTimeout(800);
await M.evaluate(() => { go('moi'); render(true); }); await M.waitForTimeout(300);
await M.setInputFiles('#imp-file', { name: 'strong.csv', mimeType: 'text/csv', buffer: Buffer.from(strong) }); await M.waitForTimeout(800);
log('import', await M.evaluate(n0 => { const L = state.logs.filter(l => l.imp); return [state.logs.filter(l => l.entries && l.entries.med).length - n0, L.map(l => [l.date, l.name, Object.keys(l.entries.med)])]; }, n0));
// agenda
await M.evaluate(async () => { pushMine(); await new Promise(r => setTimeout(r, 1500)); await icsMake(); }); await M.waitForTimeout(500);
const ics = await M.evaluate(async () => { closeSheet(null); state.icsPotes = true; const r = await fetch(icsUrl(true)); return [r.status, r.headers.get('content-type'), (await r.text()).slice(0, 900)]; });
log('ics', ics[0], ics[1], (ics[2].match(/BEGIN:VEVENT/g) || []).length, ics[2].split('\r\n').filter(l => l.startsWith('SUMMARY')).slice(0, 4));
log('ics faux', await M.evaluate(async () => (await fetch(icsUrl().replace(/t=[a-f0-9]+/, 't=000000000000000000000'))).status));
// export
const [dl] = await Promise.all([M.waitForEvent('download'), M.evaluate(() => exportCsv())]);
const fs = await import('fs'); const pth = await dl.path(); log('export', dl.suggestedFilename(), fs.readFileSync(pth, 'utf8').split('\n').slice(0, 3));
// météo, cardio, compteur
await M.evaluate(() => { state.meteoOn = true; hr = { bpm: 0, name: 'Polar H10', dev: { gatt: { disconnect() {} } } }; for (let i = 0; i < 40; i++) hrTick(120 + i); go('seance'); render(true); }); await M.waitForTimeout(800);
log('séance', await M.evaluate(() => [(document.getElementById('meteo-card') || {}).innerText.slice(0, 120).replace(/\n/g, ' '), !!document.getElementById('hr-pill'), (document.querySelector('.hr-zones') || {}).childElementCount]));
await M.screenshot({ path: out + '/v68_seance.png' });
await M.evaluate(async () => { await repStart('squats'); for (let k = 0; k < 6; k++) { for (const z of [9.8, 9.8, 11.5, 12.5, 12, 9.8, 8, 7.8, 9.8, 9.8]) { window.dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: { x: 0, y: 0, z } })); await new Promise(r => setTimeout(r, 60)); } } });
log('compteur', await M.evaluate(() => rc && rc.n));
log('errors', errs); await b.close();
