// v76 : courses du « Cardio » et de la montre → trophées 10 bornes / semi / marathon
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [], res = []; const ok = (n, c, x) => res.push(`${c ? '✅' : '❌'} ${n}${x != null ? ' · ' + JSON.stringify(x) : ''}`);
async function phone(who, pre) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
  await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); const x = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); });
  await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com|github\.io/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(700);
  await p.evaluate(async ([who, pre]) => { const m = member(who); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', who); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs(who); window.secretCheck = () => {}; navigator.vibrate = () => true; if (pre) { state.trophSeen = { [who]: trophiesOf(who).filter(x => x.ok).map(x => x.id) }; member(who).cardio = [{ d: '2026-12-19', t: 'tapis', min: 130, km: 10 }]; } save(true); }, [who, pre]);
  return p;
}
// 1. Riri : tapis 10 km déjà noté (comme en vrai) → trophée annoncé à l'ouverture
const p = await phone('riri', true);
await p.evaluate(() => { closeSheet(null); render(true); });
await p.reload(); await p.waitForTimeout(6500);
const pop = await p.evaluate(() => ({ sheet: document.querySelector('#sheet.on') ? document.querySelector('#sheet-box').innerText.slice(0, 300) : '', toast: document.querySelector('#toast').textContent, seen: (state.trophSeen.riri || []).includes('run10k') }));
ok('Riri : « 10 bornes » annoncé à l\'ouverture', pop.seen && /10 bornes/.test(pop.sheet + pop.toast), pop);
ok('visible dans ses trophées', await p.evaluate(() => trophiesOf('riri').find(x => x.id === 'run10k').ok));
// 2. Med voit le trophée de Riri sur son téléphone
const q = await phone('med'); await q.waitForTimeout(800);
ok('Med voit le trophée de Riri', await q.evaluate(() => { member('riri').cardio = [{ d: '2026-12-19', t: 'tapis', min: 130, km: 10 }]; return trophiesOf('riri').find(x => x.id === 'run10k').ok; }));
// 3. noter via le bouton Cardio : vélo 30 km → rien ; course dehors 21,1 km → semi
await q.evaluate(() => { closeSheet(null); state.trophSeen = { med: trophiesOf('med').filter(x => x.ok).map(x => x.id) }; member('med').cardio = []; save(true); go('seance'); render(true); });
const note = async (t, mn, km) => { await q.evaluate(() => openSheet(cardioSheet())); await q.waitForTimeout(200); await q.click(`[data-act="cdtype"][data-v="${t}"]`); await q.fill('#cd-min', mn); await q.fill('#cd-km', km); await q.click('[data-act="cdsave"]'); await q.waitForTimeout(1500); return q.evaluate(() => ({ sheet: document.querySelector('#sheet.on') ? document.querySelector('#sheet-box').innerText.slice(0, 60) : '', seen: state.trophSeen.med })); };
let r = await note('velo', '60', '30');
ok('vélo 30 km : pas de trophée de course', !r.seen.includes('run10k') && !r.seen.includes('run1'), r.seen.filter(x => /run|semi/.test(x)));
await q.evaluate(() => closeSheet(null));
r = await note('course', '120', '21,1');
ok('course dehors 21,1 km : 10 bornes + semi', r.seen.includes('run10k') && r.seen.includes('semi') && r.seen.includes('run1') && /troph/i.test(r.sheet), r);
ok('marathon pas donné', !r.seen.includes('marathon'));
// 4. course reçue de la montre (Santé Connect)
await q.evaluate(() => { closeSheet(null); member('med').cardio = []; health = { linked: true, days: { [todayKey()]: { ex: [{ t: 'running', km: 42.3, min: 240, s: '08:00' }] } } }; });
ok('montre : marathon de 42,3 km compté', await q.evaluate(() => trophiesOf('med').find(x => x.id === 'marathon').ok));
ok('montre d\'un autre ne compte pas pour moi', await q.evaluate(() => !trophiesOf('ilyes').find(x => x.id === 'marathon').ok));
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
