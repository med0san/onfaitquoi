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
const M = await phone('med', 'med', '2580'), I = await phone('ilyes', 'ilyes', '1357'), R = await phone('riri', 'riri', '4826');
const sx = p => p.evaluate(async () => { syncing = false; await syncNow(); });
const shot = (p, n) => p.screenshot({ path: out + '/v42-' + n + '.png' });
// données : quelques séances pour Med
await M.evaluate(() => { const tk = todayKey(); for (let k = 1; k <= 10; k++) state.logs.push({ id: 'x' + k, date: dKey(addDays(fromKey(tk), -k * 3)), name: 'Push A', sessionId: 'pushA', ts: Date.now() - k * 3 * 864e5, by: 'med', entries: { med: { dc_barre: [{ kg: 50 + (10 - k) * 2.5, reps: 8, done: true }], squat_barre: [{ kg: 70 + (10 - k) * 5, reps: 6, done: true }] } }, prs: { med: k % 3 ? [] : ['dc_barre'] } }); save(); });
// navigation
for (const t of ['seance', 'equipe', 'chat', 'suivi', 'moi']) { await M.click(`[data-tab="${t}"]`); await M.waitForTimeout(350); log('onglet', t, await M.evaluate(() => [tab, document.querySelector('.view h1')?.textContent || document.querySelector('.view h3')?.textContent])); await shot(M, t); }
await M.click('[data-tab="suivi"]');
for (const sub of ['jours', 'labo', 'repas', 'poids']) { await M.evaluate(s => document.querySelector(`[data-act="suivi"][data-v="${s}"]`).click(), sub); await M.waitForTimeout(350); log('suivi', sub, await M.evaluate(() => suiviSub)); await shot(M, 'suivi-' + sub); }
log('anciens liens', await M.evaluate(() => { go('profils'); const a = tab; go('labo'); return [a, tab, suiviSub]; }));
// Équipe
await M.click('[data-tab="equipe"]'); await M.waitForTimeout(300);
log('équipe', await M.evaluate(() => [document.querySelectorAll('.ts-m').length, !!document.querySelector('.xp-rows'), !!document.querySelector('.hof'), !!document.querySelector('[data-act="plset"]'), !!document.querySelector('[data-act="carneed"]')]));
await M.evaluate(() => document.querySelector('.hof summary').click()); await M.waitForTimeout(200);
log('records de la salle', await M.evaluate(() => [...document.querySelectorAll('.hof-r')].map(r => r.innerText.replace(/\s+/g, ' ')).slice(0, 3)));
// 1RM
await M.click('[data-tab="seance"]'); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="orm"]').click()); await M.waitForTimeout(300);
log('max', await M.evaluate(() => [document.querySelector('.orm-big b')?.textContent, document.querySelectorAll('.orm-tab div').length]));
await M.fill('#orm-kg', '80'); await M.fill('#orm-r', '6'); await M.waitForTimeout(100); log('80x6', await M.evaluate(() => document.querySelector('#orm-out').textContent));
await shot(M, 'orm'); await M.evaluate(() => closeSheet(null));
// échauffement guidé
await M.evaluate(() => wuOpen()); await M.evaluate(() => document.querySelector('#wu-ov [data-act="wugo"]').click()); await M.waitForTimeout(2200);
log('échauffement', await M.evaluate(() => [wu.i, wu.left, document.querySelector('.wu-name').textContent]));
await M.evaluate(() => document.querySelector('#wu-ov [data-act="wuskip"]').click()); log('passer', await M.evaluate(() => wu.i)); await shot(M, 'warmup');
await M.evaluate(() => document.querySelector('#wu-ov [data-act="wux"]').click());
// repos par exercice
log('repos', await M.evaluate(() => { const b = document.querySelector('[data-act="rest"]'); if (!b) return 'pas de séance aujourd\'hui'; b.click(); document.querySelector('[data-act="restset"][data-v="150"]').click(); return [state.restEx, restFor(b.dataset.id, 90)]; }));
// séance perso
await M.evaluate(() => { closeSheet(null); document.querySelector('[data-act="csnew"]').click(); }); await M.waitForTimeout(300);
await M.fill('#cs-name', 'Bras du vendredi'); await M.fill('#cs-q', 'curl'); await M.waitForTimeout(100);
await M.evaluate(() => [...document.querySelectorAll('.cs-it:not([hidden]) input')].slice(0, 3).forEach(x => x.checked = true));
await M.evaluate(() => document.querySelector('[data-act="cssave"]').click()); await M.waitForTimeout(400);
log('séance perso', await M.evaluate(() => [state.customSess.length, state.customSess[0].ex, !!SESSIONS[state.customSess[0].id]]));
await M.evaluate(() => document.querySelector('[data-act="csgo"]').click()); await M.waitForTimeout(600);
log('lancée', await M.evaluate(() => [state.draft.sessionId.startsWith('c_'), document.querySelector('.hero h1, h1')?.textContent]));
await shot(M, 'custom');
// cardio
await M.evaluate(() => document.querySelector('[data-act="cardio"]').click()); await M.waitForTimeout(200);
await M.evaluate(() => document.querySelector('[data-act="cdtype"][data-v="velo"]').click()); await M.fill('#cd-min', '25'); await M.fill('#cd-km', '8,5');
await M.evaluate(() => document.querySelector('[data-act="cdsave"]').click()); await M.waitForTimeout(500);
log('cardio', await M.evaluate(() => [member('med').cardio, levelOf('med')]));
// programme qui s'adapte
log('rattrapage', await M.evaluate(() => { const ms = missedSession(); return ms; }));
// rappels
await M.click('[data-tab="moi"]'); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="reminders"]').click()); await M.waitForTimeout(200);
await M.evaluate(() => document.querySelector('[data-act="remidea"]').click()); await M.fill('#rem-h', '08:15');
await M.evaluate(() => document.querySelector('[data-act="remadd"]').click()); await M.waitForTimeout(300);
log('rappels', await M.evaluate(() => [state.rem, remPlan().length]));
await M.evaluate(() => closeSheet(null));
// story
await M.evaluate(() => document.querySelector('[data-act="story"]').click()); await M.waitForTimeout(1200);
log('story', await M.evaluate(() => (storyMake.url || '').length > 10000));
await shot(M, 'story'); await M.evaluate(() => closeSheet(null));
// courbes sur la carte de profil
await M.evaluate(() => profOpen('med')); await M.waitForTimeout(300);
log('courbe', await M.evaluate(() => [!!document.querySelector('.prog-svg polyline'), document.querySelector('.prog-leg')?.innerText.replace(/\s+/g, ' ')]));
await shot(M, 'profcard'); await M.evaluate(() => closeSheet(null));
// photos de progression
await M.evaluate(() => { suiviSub = 'poids'; go('suivi'); }); await M.waitForTimeout(500);
await M.setInputFiles('#pp-file', '/tmp/face.jpg'); await M.waitForTimeout(800); await M.setInputFiles('#pp-file', '/tmp/wall.jpg'); await M.waitForTimeout(800);
log('photos', await M.evaluate(() => [progCache && progCache.length, document.querySelectorAll('.pp-cmp img').length]));
await shot(M, 'poids');
// playlist
await M.evaluate(async () => { await pushMine(); }); await M.click('[data-tab="equipe"]'); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('[data-act="plset"]').click()); await M.waitForTimeout(200);
await M.fill('#at-in', 'https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP'); await M.evaluate(() => document.querySelector('[data-act="atok"]').click()); await M.waitForTimeout(800);
log('playlist', await M.evaluate(() => grpInfo && grpInfo.playlist));
// covoiturage (2 téléphones)
await M.evaluate(() => document.querySelector('[data-act="carneed"]').click()); await M.waitForTimeout(200); await M.evaluate(() => document.querySelector('[data-act="atok"]').click()); await M.waitForTimeout(900);
await sx(I); await I.click('[data-tab="equipe"]'); await I.waitForTimeout(400);
log('Ilyes voit la demande', await I.evaluate(() => carsToday().map(x => x.mid + ' ' + x.h)));
await I.evaluate(() => document.querySelector('[data-act="cartake"]').click()); await I.waitForTimeout(900); await sx(M);
log('Med : conducteur', await M.evaluate(() => (state.cars.med || {}).by));
await shot(I, 'equipe-ilyes');
// sondage heure (3 votes)
await M.evaluate(() => heurePoll()); await M.waitForTimeout(1200);
const pid = await M.evaluate(() => chatList('team').slice(-1)[0].id);
log('sondage', await M.evaluate(() => chatList('team').slice(-1)[0].poll));
for (const [p, o] of [[M, 1], [I, 1], [R, 2]]) { await p.evaluate(async ([pid, o]) => { await chatFetch(); await chatSend('', { vote: { p: pid, o: [o] } }); }, [pid, o]); await p.waitForTimeout(500); }
log('errors', errs, 'docW', await M.evaluate(() => document.documentElement.scrollWidth));
await b.close();
