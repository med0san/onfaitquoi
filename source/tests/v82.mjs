// v82 : plusieurs séances ratées → tout en une
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs'); const fs = await import('fs'); const out = '/home/claude/audit/v82'; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [], res = []; const ok = (n, c, x) => res.push(`${c ? '✅' : '❌'} ${n}${x != null && !c ? ' · ' + JSON.stringify(x) : ''}`);
async function phone(who, at, W = 390) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 }, timezoneId: 'Europe/Paris' });
  await ctx.addInitScript(t => { const off = t - Date.now(), D = Date; class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; }, +new Date(at));
  await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); const x = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); });
  await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com|github\.io/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${who}: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' < ')}`)); await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(800);
  await p.evaluate(async who => { const m = member(who); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', who); state.seenBuild = 99; state.dlSnooze = 9e15; state.refAsked = 1; state.homeFix = 1; state.notif.hide = true; state.weighSkip = todayKey(); state.start = '2026-11-01'; loginAs(who); window.secretCheck = () => {}; m.weights = [{ d: todayKey(), kg: 78 }]; save(true); }, who);
  await p.waitForTimeout(1000);
  await p.evaluate(() => { closeSheet(null); window.L = (date, sid, ex) => ({ id: 'L' + date, by: state.me, date, ts: +fromKey(date) + 18 * 36e5, sessionId: sid, name: sid, entries: { [state.me]: Object.fromEntries((ex || ['curl_ez']).map(x => [x, [{ kg: 20, reps: 10 }]])) }, prs: {} }); });
  return p;
}
const click = (p, s) => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.offsetParent); if (!e) throw new Error('absent ' + s); e.click(); }, s);
// jeudi 24 déc. : dernière séance le vendredi 18, puis rien
const p = await phone('med', '2026-12-24T14:00:00+01:00');
const set = logs => p.evaluate(logs => { window.L = window.L || ((date, sid, ex) => ({ id: 'L' + date, by: state.me, date, ts: +fromKey(date) + 18 * 36e5, sessionId: sid, name: sid, entries: { [state.me]: Object.fromEntries((ex || ['curl_ez']).map(x => [x, [{ kg: 20, reps: 10 }]])) }, prs: {} })); state.logs = eval(logs); state.adaptSkip = null; state.draft = null; state.extra = null; state.mix = null; delete SESSIONS.mix; const m = meM(); delete m.days; m.vac = null; state.offs = []; save(true); go('seance'); render(true); }, logs);
await set("[L('2026-12-18', 'pushB')]");
const s0 = await p.evaluate(() => ({ sk: skipped(), plan: planned(), wk: [...Array(8)].map((_, i) => { const k = dKey(addDays(new Date(), i - 7)); return k.slice(8) + ':' + sessionFor(k, 'med'); }), card: (document.querySelector('.mix-c') || {}).innerText, old: [...document.querySelectorAll('.adapt')].length }));
ok('séances ratées trouvées, même celles de la semaine d\'avant', s0.sk.length >= 3 && s0.sk.every(x => x.k > '2026-12-16'), s0);
ok('une seule carte de rattrapage', s0.old === 1 && /séances ratées/.test(s0.card), s0);
await p.screenshot({ path: out + '/card.png' });
await click(p, '[data-act="mix"]'); await p.waitForTimeout(200); await p.screenshot({ path: out + '/sheet.png' });
const t = await p.evaluate(() => document.querySelector('#sheet-box').innerText); console.log(t.replace(/\n+/g, ' | '));
ok('trop de séances : « vraiment tout » pas proposé, avec le temps', /trop long/.test(t) && !/Faire vraiment tout/.test(t), t);
await click(p, '[data-act="mixgo"][data-v="0"]'); await p.waitForTimeout(400);
const g = await p.evaluate(() => { const d = state.draft, its = SESSIONS.mix.items; return { sid: d.sessionId, h: document.querySelector('.hero').innerText.replace(/\s+/g, ' '), n: document.querySelectorAll('article.ex').length, ids: its.map((_, i) => slotEx(d, i)), sets: [...document.querySelectorAll('article.ex .target')].map(x => x.textContent), cov: state.mix.sids, from: mixBuild(state.mix.sids, 0).from, card: !!document.querySelector('.adapt') }; });
ok('tout-en-un lancé : 7 à 10 exos, sans doublon, 2-3 séries', g.sid === 'mix' && g.n >= 7 && g.n <= 10 && new Set(g.ids).size === g.ids.length && g.sets.every(x => /^[23] ×/.test(x)), g);
ok('chaque séance ratée est représentée', g.cov.every(s => g.from.includes(s)), g); ok('la carte disparaît une fois lancé', !g.card);
await p.screenshot({ path: out + '/seance.png' });
await p.evaluate(() => save(true)); await p.reload(); await p.waitForTimeout(1500);
ok('réouverture : la séance est toujours là', await p.evaluate(() => state.draft && state.draft.sessionId === 'mix' && /Tout-en-un/.test(document.querySelector('.hero h1').textContent) && document.querySelectorAll('article.ex').length >= 7));
await p.evaluate(() => { SESSIONS.mix.items.forEach((_, i) => getSets('med', i, 3).forEach(s => { s.kg = '40'; s.reps = '8'; s.done = true; })); render(true); finish(); }); await p.waitForTimeout(300);
await p.evaluate(() => [...document.querySelectorAll('#sheet [data-ans]')][0].click()); await p.waitForTimeout(900);
const f = await p.evaluate(() => { const l = state.logs[state.logs.length - 1]; closeSheet(null); render(true); return { name: l.name, cov: l.cov, n: Object.keys(l.entries.med).length, sk: skipped().map(x => x.sid), card: !!document.querySelector('.adapt') }; });
ok('enregistrée, et plus rien à rattraper', /^Tout-en-un · /.test(f.name) && f.cov.length >= 3 && !f.sk.length && !f.card, f);
ok('Suivi, Équipe, Labo, jour : pas d\'erreur avec cette séance', await p.evaluate(() => { for (const v of ['jours', 'equipe', 'labo', 'moi', 'seance']) { go(v); render(true); } return true; }));
await p.evaluate(async () => { await pushMine(); });
const q = await phone('riri', '2026-12-25T10:00:00+01:00'); await q.evaluate(async () => { await syncNow(); }); await q.waitForTimeout(2500);
ok('un pote voit la séance tout-en-un', await q.evaluate(() => { go('equipe'); render(true); return state.logs.some(l => l.cov && /Tout-en-un/.test(l.name)) && /Tout-en-un/.test(document.querySelector('#app').innerText); }));
// lendemain : le programme reprend, mix nettoyé
ok('le lendemain, la séance fabriquée est oubliée', await p.evaluate(() => { state.mix.d = '2026-12-20'; state.draft = null; mixRegister(); return !SESSIONS.mix && !state.mix; }));
// exactement 2 : les deux options
await set("[L('2026-12-17', 'x'), L('2026-12-18', 'x'), L('2026-12-19', 'x'), L('2026-12-20', 'x')]"); const two = await p.evaluate(() => { const n = skipped().length, a = mixBuild(mixSids(), 0), bb = mixBuild(mixSids(), 1); return { n, sids: mixSids(), ta: mixMins(a), tb: mixMins(bb), na: a.items.length, nb: bb.items.length }; }); console.log('2 ratées', JSON.stringify(two));
await click(p, '[data-act="mix"]'); await p.waitForTimeout(150); await p.screenshot({ path: out + '/sheet2.png' });
ok('temps réalistes', two.ta >= 45 && two.ta <= 100 && two.tb > two.ta, two);
// vraiment tout : 1 ratée + aujourd'hui
await p.evaluate(() => closeSheet(null)); await set("[L('2026-12-17', 'x'), L('2026-12-18', 'x'), L('2026-12-19', 'x'), L('2026-12-20', 'x'), L('2026-12-22', sessionFor('2026-12-22', 'med'))]");
const one = await p.evaluate(() => ({ n: skipped().length, card: (document.querySelector('.adapt') || {}).innerText, tb: mixMins(mixBuild(mixSids(), 1)) })); ok('une seule ratée : « Les deux en une » en plus', one.n === 1 && /Les deux en une/.test(one.card) && /Oui, rattraper/.test(one.card), one);
await p.evaluate(() => { closeSheet(null); openSheet(mixSheet()); }); await p.waitForTimeout(300); await p.screenshot({ path: out + '/sheet1.png' });
const fu = await p.evaluate(() => { const e = document.querySelector('[data-act="mixgo"][data-v="1"]'); if (!e) return null; const exp = new Set(mixSids().flatMap(s => SESSIONS[s].items.filter(i => !i[2] || i[2] === meM().goal).map(i => i[0]))).size; e.click(); return exp; }); await p.waitForTimeout(400);
ok('« Vraiment tout » : tous les exercices', fu && await p.evaluate(n => document.querySelectorAll('article.ex').length === n, fu), [fu, one.tb]);
// blessure
ok('avec une blessure : aucun exercice déconseillé', await p.evaluate(() => { state.hurt = { z: ['genou'], until: '2026-12-30' }; state.mix = { d: todayKey(), sids: mixSids(), full: 0, items: mixBuild(mixSids(), 0).items, mins: 60 }; mixRegister(); newDraft('mix'); const d = state.draft, r = SESSIONS.mix.items.every((_, i) => !slotActive(d, i) || !hurtBad(slotEx(d, i))); state.hurt = null; return r; }));
// cas sans proposition
const none = async (n, f) => { await set("[L('2026-12-18', 'pushB')]"); ok(n, await p.evaluate(f => { eval(f); render(true); return !document.querySelector('.mix-c'); }, f)); };
await none('vacances : rien', "meM().vac = { from: '2026-12-15', to: '2026-12-30' }"); await none('nouveau membre sans séance : rien', 'state.logs = []'); await none('« Non merci » : rien jusqu\'à demain', 'state.adaptSkip = todayKey()'); await none('séance commencée : rien', "getSets('med', 0, 3)[0] = { kg: '40', reps: '8', done: true }");
// jour de repos
await set("[L('2026-12-18', 'pushB')]"); ok('jour de repos : proposé aussi', await p.evaluate(() => { meM().days = [2, 3, 5, 6]; state.draft = null; render(true); return planned() === null && !!document.querySelector('.mix-c') && mixSids().length >= 2; })); await p.screenshot({ path: out + '/repos.png' });
// tous les profils
const allp = await p.evaluate(() => { const r = []; const m = meM(); for (const pl of ['salle', 'street']) for (const g of ['seche', 'pdm']) { m.place = pl; m.goal = g; delete m.days; m.equip = {}; m.lvl = { push: 10, pull: 2 }; const rot = rotFor(m); for (let n = 2; n <= Math.min(6, new Set(rot).size); n++) for (const f of [0, 1]) { const x = mixBuild([...new Set(rot)].slice(0, n), f); r.push([pl, g, n, f, x.items.length, mixMins(x), new Set(x.items.map(i => resolveEx(i[0], m.id))).size === x.items.length, x.sids.every(s => x.from.includes(s))]); } } m.place = 'salle'; m.goal = 'seche'; return r; });
ok('salle et sans salle, sèche et masse, 2 à 6 séances : jamais de doublon, durée tenable', allp.every(x => x[4] && x[6] && (x[3] || (x[5] <= 110 && x[7]))), allp.filter(x => !(x[4] && x[6] && (x[3] || (x[5] <= 110 && x[7]))))); console.log(allp.filter(x => x[0] === 'salle').map(x => `${x[1]} ${x[2]}séances ${x[3] ? 'tout' : 'ess.'}: ${x[4]} exos ${x[5]} min`).join(' · '));
await p.setViewportSize({ width: 340, height: 800 }); await set("[L('2026-12-18', 'pushB')]"); await p.evaluate(() => openSheet(mixSheet())); await p.waitForTimeout(100); ok('340 px sans débordement', await p.evaluate(() => { const B = document.querySelector('#sheet-box').getBoundingClientRect().right + 1; return ![...document.querySelectorAll('#sheet-box *')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.right > B; }); }));
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
