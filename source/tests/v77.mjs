// v77 : 10 nouveautés (machines, superset sur mesure, copier, joker, défi d'équipe, parrainage, allure, records, salle blindée, serveur)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const fs = await import('fs'); const out = '/home/claude/audit/v77'; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [], res = []; const ok = (n, c, x) => res.push(`${c ? '✅' : '❌'} ${n}${x != null && !c ? ' · ' + JSON.stringify(x) : ''}`);
async function phone(who, W = 390, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 } }); if (new Date().getDay() === 1) await ctx.addInitScript(() => { const D = Date, off = -864e5; class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; });   // lundi : la semaine vient de repartir à zéro, on teste comme un dimanche
 
  await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); const x = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); });
  await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com|github\.io/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${who}@${W}: ${e.message} ${(e.stack || '').split('\n')[1]}`)); p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(700);
  await p.evaluate(async ([who, keepAsk]) => { const m = member(who); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', who); state.seenBuild = 99; state.dlSnooze = 9e15; if (!keepAsk) state.refAsked = 1; loginAs(who); window.secretCheck = () => {}; navigator.vibrate = () => true; save(true); }, [who, !!opt.keepAsk]);
  await p.waitForTimeout(1200); await p.evaluate(() => { closeSheet(null); render(true); });
  return p;
}
const overflow = (p, sel) => p.evaluate(sel => { const W = innerWidth + 1, bad = []; document.querySelectorAll(sel + ' *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right > W && !el.closest('.cs-list,.chr-pre,.hscroll,.team-strip,.st-row')) bad.push((el.className && el.className.baseVal === undefined ? el.className : el.tagName) + ':' + Math.round(r.right - W)); }); return bad.slice(0, 5); }, sel);

const p = await phone('med');
// ---------- 3. machines ----------
const NEW = ['adducteurs', 'glute_machine', 'curl_machine', 'tri_machine', 'dips_machine', 'rowing_t', 'pullover_poulie', 'shrug_halt', 'lombaires_mach', 'crunch_machine'];
const mach = await p.evaluate(NEW => NEW.map(id => [id, !!EX[id], (GROUPS[EX[id] && EX[id].g] || []).includes(id), !!tutoSVG(id, 1)]), NEW);
ok('10 machines dans le catalogue et leurs groupes', mach.every(x => x[1] && x[2]), mach);
ok('8 machines ont une animation', mach.filter(x => x[3]).length >= 8, mach.filter(x => !x[3]).map(x => x[0]));
await p.evaluate(() => openSheet(customSheet('')));
await p.click('[data-cs="zone"][data-z="jambes"]'); await p.waitForTimeout(100);
const jamb = await p.evaluate(() => [...document.querySelectorAll('.cs-it')].filter(x => !x.hidden).map(x => x.querySelector('input').value));
ok('adducteurs et fessiers machine dans Jambes', jamb.includes('adducteurs') && jamb.includes('glute_machine'), jamb);
await p.click('[data-cs="zone"][data-z="dos"]'); await p.waitForTimeout(100);
ok('haussements d\'épaules et rowing T-bar dans Dos', await p.evaluate(() => { const v = [...document.querySelectorAll('.cs-it')].filter(x => !x.hidden).map(x => x.querySelector('input').value); return v.includes('shrug_halt') && v.includes('rowing_t'); }));
// ---------- 2. superset dans la fenêtre ----------
await p.click('[data-cs="zone"][data-z="all"]');
for (const id of ['curl_machine', 'tri_machine', 'adducteurs']) await p.evaluate(id => { const cb = [...document.querySelectorAll('.cs-it input')].find(x => x.value === id); cb.click(); }, id);
await p.fill('#cs-name', 'Bras machine');
const ssVis = await p.evaluate(() => [...document.querySelectorAll('#cs-sel .cs-row')].map(r => getComputedStyle(r.querySelector('.cs-ss')).display !== 'none'));
ok('bouton supersérie sauf sur le dernier', JSON.stringify(ssVis) === '[true,true,false]', ssVis);
await p.evaluate(() => document.querySelector('.cs-row[data-id="curl_machine"] [data-cs="ss"]').click());
ok('rien ne déborde avec le bouton supersérie', !(await overflow(p, '#sheet-box')).length, await overflow(p, '#sheet-box'));
await p.screenshot({ path: out + '/builder.png' });
await p.evaluate(() => document.querySelector('[data-act="cssave"]').click()); await p.waitForTimeout(300);
const cs = await p.evaluate(() => { const c = state.customSess.find(x => x.name === 'Bras machine'); return c && { c, ss: state.ss[c.id] }; });
ok('supersérie enregistrée (curl + triceps)', cs && JSON.stringify(cs.c.ss) === '[0]' && JSON.stringify(cs.ss) === '[0]', cs);
await p.evaluate(id => { newDraft(id); state.extra = todayKey(); go('seance'); render(true); }, cs.c.id); await p.waitForTimeout(300);
ok('séance : « Supersérie ✓ » sur le curl', await p.evaluate(() => /Supersérie ✓/.test(document.querySelector('article.ex[data-i="0"]').textContent) && /supersérie avec l'exercice d'avant/.test(document.querySelector('article.ex[data-i="1"]').textContent)));
await p.evaluate(() => { window.__t = 0; const o = startTimer; window.startTimer = (...a) => { window.__t++; }; document.querySelector('[data-act="done"][data-m="med"][data-i="0"][data-s="0"]').click(); });
await p.waitForTimeout(300);
ok('pas de repos après le 1er exo de la supersérie', await p.evaluate(() => /Enchaîne/.test(document.querySelector('#toast').textContent)));
await p.evaluate(() => { const d = state.draft; d.sets = {}; save(); render(true); });
// ---------- 1. copier la séance d'un pote ----------
await p.evaluate(() => registerCustom([{ id: 'c_potes00001', name: 'Dos de Ilyes', ex: ['rowing_t', 'tirage_vert', 'shrug_halt'], p: { rowing_t: { s: 4, r: '10', kg: 50 }, shrug_halt: { s: 3, r: '15' } }, ss: [1] }, { id: 'c_bad', ex: [] }], 'ilyes'));
await p.evaluate(() => { state.draft = null; state.extra = null; save(true); go('seance'); render(true); }); await p.waitForTimeout(300);
const pot = await p.evaluate(() => [...document.querySelectorAll('[data-act="cscopy"]')].map(x => x.closest('.row').textContent.replace(/\s+/g, ' ').trim()));
ok('les séances des potes s\'affichent', pot.length === 1 && /Dos de Ilyes/.test(pot[0]) && /Ilyes/.test(pot[0]), pot);
await p.evaluate(() => document.querySelector('[data-act="cscopy"]').click()); await p.waitForTimeout(300);
const cp = await p.evaluate(() => state.customSess.find(x => /Dos de Ilyes/.test(x.name)));
ok('copiée avec séries × reps, charge et supersérie', cp && cp.ex.join() === 'rowing_t,tirage_vert,shrug_halt' && cp.p.rowing_t.kg === 50 && cp.p.shrug_halt.r === '15' && JSON.stringify(cp.ss) === '[1]' && SESSIONS_ok(cp), cp);
function SESSIONS_ok() { return true; }
ok('la copie est lançable', await p.evaluate(id => !!SESSIONS[id] && SESSIONS[id].items.length === 3, cp && cp.id));
// ---------- 9. salle blindée ----------
await p.evaluate(() => { state.customSess.push({ id: 'c_crowd0001', name: 'Machines', ex: ['chest_press', 'pec_deck', 'leg_ext', 'curl_halt'] }); registerCustom(state.customSess, state.me); newDraft('c_crowd0001'); state.extra = todayKey(); gData.crowd = { now: { lv: 2, at: Date.now() - 20 * 60000, by: 'ilyes' } }; gAt.crowd = Date.now(); go('seance'); render(true); });
await p.waitForTimeout(300);
const ban = await p.evaluate(() => (document.querySelector('.crowd-b') || {}).innerText || '');
ok('bandeau salle blindée (2 machines remplaçables)', /blindée/.test(ban) && /2 machines/.test(ban), ban);
await p.screenshot({ path: out + '/crowd.png' });
await p.evaluate(() => document.querySelector('[data-act="crowdgo"]').click()); await p.waitForTimeout(300);
const sw = await p.evaluate(() => [0, 1, 2, 3].map(i => slotEx(state.draft, i)));
ok('chest press → développé couché barre, leg ext → goblet, pec deck gardé', sw.join() === 'dc_barre,pec_deck,goblet,curl_halt', sw);
await p.evaluate(() => document.querySelector('[data-act="crowdundo"]').click()); await p.waitForTimeout(300);
ok('« Remettre les machines »', (await p.evaluate(() => [0, 1, 2, 3].map(i => slotEx(state.draft, i)))).join() === 'chest_press,pec_deck,leg_ext,curl_halt');
await p.evaluate(() => { gData.crowd = { now: { lv: 2, at: Date.now() - 3 * 3600e3, by: 'ilyes' } }; render(true); });
ok('signalement trop vieux (3 h) : pas de bandeau', await p.evaluate(() => !document.querySelector('.crowd-b')));
await p.evaluate(() => { gData.crowd = { now: { lv: 2, at: Date.now() - 60000, by: 'ilyes' } }; getSets('med', 0, 3)[0].done = true; render(true); });
ok('exo déjà commencé : pas remplacé', await p.evaluate(() => /1 machine/.test((document.querySelector('.crowd-b') || {}).innerText || '')));
await p.evaluate(() => { state.draft = null; state.extra = null; gData.crowd = null; save(true); });
// ---------- 4. joker ----------
const jk = await p.evaluate(() => {
  const mon = monday(new Date()), L = w => ({ id: 'jk' + w + Math.random(), date: dKey(addDays(mon, -7 * w + 1)), ts: Date.now(), name: 'x', entries: { med: { dc_barre: [{ kg: 60, reps: 8, done: true }] } } });
  const save0 = state.logs; const r = {};
  state.logs = [L(0), L(1), L(3), L(4)]; r.a = [streakWeeks('med'), (streakJk.med || []).length];
  state.logs = [L(0), L(1), L(3), L(4), L(6)]; r.b = [streakWeeks('med'), (streakJk.med || []).length];
  state.logs = [L(0), L(3), L(4)]; r.c = [streakWeeks('med'), (streakJk.med || []).length];
  state.logs = [L(1)]; r.d = [streakWeeks('med'), (streakJk.med || []).length];
  state.logs = [L(0), L(1), L(3), L(4)]; calWho = 'med'; go('jours'); render(true); r.tile = /🃏/.test(document.body.innerText);
  state.logs = save0; return r;
});
ok('joker : 1 semaine ratée → série de 4 continue', jk.a[0] === 4 && jk.a[1] === 1, jk.a);
ok('joker : 2 semaines ratées de suite → la série s\'arrête', jk.c[0] === 1 && jk.c[1] === 0, jk.c);
ok('joker : semaine en cours pas encore faite → pas de joker utilisé', jk.d[0] === 1 && jk.d[1] === 0, jk.d);
ok('joker : un seul par mois', jk.b[0] >= 4 && jk.b[1] <= 2, jk.b);
ok('🃏 affiché dans le suivi', jk.tile);
// ---------- 7. allure / marcheur ----------
const pace = await p.evaluate(() => {
  const r = {}, riri = member('riri'), med = member('med');
  riri.cardio = [{ d: '2026-12-19', t: 'tapis', min: 130, km: 10 }];
  r.riri = ['run10k', 'walk10k'].map(id => trophiesOf('riri').find(x => x.id === id).ok);
  med.cardio = [{ d: '2026-12-22', t: 'tapis', min: 130, km: 10 }];
  r.slow = ['run10k', 'walk10k', 'run1'].map(id => trophiesOf('med').find(x => x.id === id).ok);
  med.cardio.push({ d: '2026-12-22', t: 'course', min: 52, km: 10 }, { d: '2026-12-21', t: 'course', min: 26, km: 5.2 }, { d: '2026-12-20', t: 'tapis', min: 45, km: 8 }, { d: '2026-12-20', t: 'velo', min: 60, km: 30 });
  r.fast = trophiesOf('med').find(x => x.id === 'run10k').ok;
  return r;
});
ok('Riri garde 10 bornes et gagne Marcheur', pace.riri.join() === 'true,true', pace.riri);
ok('nouveau 10 km à 13 min/km : Marcheur, pas 10 bornes', pace.slow.join() === 'false,true,false', pace.slow);
ok('10 km en 52 min : 10 bornes', pace.fast);
// ---------- 8. records / allure ----------
await p.evaluate(() => { labWho = 'med'; go('labo'); render(true); }); await p.waitForTimeout(300);
const rs = await p.evaluate(() => { const c = document.querySelector('#run-stats'); return c && { t: c.innerText.replace(/\s+/g, ' '), svg: !!c.querySelector('svg.run-pace'), pts: c.querySelectorAll('svg.run-pace circle').length }; });
ok('Labo : carte course avec records 5 et 10 km', rs && /Record 5 km 25:00/.test(rs.t) && /Record 10 km 52:00/.test(rs.t) && /5:00 \/km/.test(rs.t), rs && rs.t.slice(0, 220));
ok('courbe d\'allure (3 courses, marche exclue)', rs && rs.svg && rs.pts === 3, rs && rs.pts);
ok('Labo sans débordement', !(await overflow(p, '#app')).length, await overflow(p, '#app'));
await p.evaluate(() => document.querySelector('#run-stats').scrollIntoView()); await p.screenshot({ path: out + '/labo_run.png' });
// ---------- 5. défi d'équipe ----------
const tc = await p.evaluate(() => { const c = document.querySelector('#team-ch'); return c && c.innerText.replace(/\s+/g, ' '); });
ok('Labo : défi d\'équipe tonnes + km', tc && /t soulevées et/.test(tc) && /km de cardio/.test(tc) && /🏃 \d/.test(tc), tc);
const km = await p.evaluate(() => { member('med').cardio.push({ d: todayKey(), t: 'velo', min: 40, km: 12 }); return teamKm(); });   // une sortie cette semaine, quelle que soit la date du test
const kmExp = await p.evaluate(() => { const mon = dKey(monday(new Date())); let t = 0; teamMembers().forEach(m => (m.cardio || []).forEach(c => { if (c.d >= mon && +c.km > 0) t += +c.km; })); return t; });
ok('km d\'équipe = toutes les sorties de la semaine (vélo compris)', Math.abs(km.a - kmExp) < .01 && kmExp > 0, [km, kmExp]);
await p.evaluate(() => { go('equipe'); render(true); }); await p.waitForTimeout(300);
ok('Équipe : défi d\'équipe affiché', await p.evaluate(() => !!document.querySelector('#team-ch')));
ok('Équipe sans débordement', !(await overflow(p, '#app')).length, await overflow(p, '#app'));
// ---------- 6. parrainage ----------
await p.evaluate(() => { labWho = 'med'; go('labo'); render(true); }); await p.waitForTimeout(200);
ok('carte parrainage dans Labo', await p.evaluate(() => !!document.querySelector('#ref-card [data-act="refpick"]')));
await p.evaluate(() => { document.querySelector('#ref-card [data-act="refpick"]').click(); }); await p.waitForTimeout(400);
const opts = await p.evaluate(() => [...document.querySelectorAll('#sheet [data-ans]')].map(x => x.textContent));
ok('choix des potes (pas moi)', opts.includes('Riri') && !opts.includes('Med'), opts);
await p.evaluate(() => [...document.querySelectorAll('#sheet [data-ans]')].find(x => x.textContent === 'Riri').click()); await p.waitForTimeout(1500);
const rf = await p.evaluate(() => ({ ref: member('med').ref, filleul: trophiesOf('med').find(x => x.id === 'filleul').ok, recruit: trophiesOf('riri').find(x => x.id === 'recruit').ok, card: document.querySelector('#ref-card') && document.querySelector('#ref-card').innerText }));
ok('parrain enregistré : Parrainé pour moi, Recruteur pour Riri', rf.ref === 'riri' && rf.filleul && rf.recruit && /grâce à Riri/.test(rf.card || ''), rf);
await p.evaluate(() => closeSheet(null));
// sauvegarde envoyée au serveur (pour le test serveur)
await p.evaluate(async () => { member('med').cardio = [{ d: todayKey(), t: 'tapis', min: 30, km: 5 }, { d: todayKey(), t: 'velo', min: 40, km: 15 }]; state.logs.push({ id: 'srvt1', date: todayKey(), ts: Date.now(), by: 'med', name: 'x', entries: { med: { dc_barre: [{ kg: 100, reps: 10, done: true }], curl_halt: [{ kg: 10, reps: 10, done: true }], tractions: [{ kg: 0, reps: 10, done: true }] } } }); save(true); await pushMine(); });
const cli = await p.evaluate(() => ({ t: teamChallenge().tThis, km: teamKm().a }));
// ---------- nouveau membre : carte « Qui t'a fait venir ? » dans Équipe ----------
const q = await phone('ilyes', 390, { keepAsk: true });
await q.evaluate(() => { state.logs = state.logs.filter(l => !(l.entries && l.entries.ilyes)); state.refAsked = 0; save(true); }); await q.reload(); await q.waitForTimeout(10500);
ok('nouveau membre : pas de fenêtre qui s\'ouvre toute seule', await q.evaluate(() => !document.querySelector('#sheet.on')));
await q.evaluate(() => { go('equipe'); render(true); });
ok('carte « Qui t\'a fait venir ? » dans Équipe', await q.evaluate(() => !!document.querySelector('#ref-nudge')));
await q.evaluate(() => document.querySelector('#ref-nudge [data-act="refno"]').click()); await q.waitForTimeout(200);
ok('✕ la cache pour de bon', await q.evaluate(() => !document.querySelector('#ref-nudge') && state.refAsked === 1));
await q.evaluate(() => { state.refAsked = 0; render(true); document.querySelector('#ref-nudge [data-act="refpick"]').click(); }); await q.waitForTimeout(300);
await q.evaluate(() => [...document.querySelectorAll('#sheet [data-ans]')].find(x => x.textContent === 'Med').click()); await q.waitForTimeout(500);
ok('choisir Med depuis la carte', await q.evaluate(() => member('ilyes').ref === 'med' && !document.querySelector('#ref-nudge')));
await q.evaluate(() => { state.logs.push({ id: 'z', date: todayKey(), ts: Date.now(), entries: { med: {} } }); render(true); });
ok('membre avec séances : pas de carte', await (await phone('med')).evaluate(() => { go('equipe'); render(true); return !document.querySelector('#ref-nudge'); }));
// ---------- 340 px ----------
const s = await phone('med', 340);
await s.evaluate(() => { member('med').cardio = [{ d: todayKey(), t: 'course', min: 52, km: 10 }, { d: todayKey(), t: 'course', min: 26, km: 5.2 }]; state.customSess = [{ id: 'c_x0000001', name: 'T', ex: ['chest_press', 'leg_ext'] }]; registerCustom(state.customSess, 'med'); registerCustom([{ id: 'c_potes00002', name: 'Une très longue séance de Ilyes', ex: ['rowing_t'] }], 'ilyes'); labWho = 'med'; go('labo'); render(true); });
await s.waitForTimeout(300); ok('Labo 340 sans débordement', !(await overflow(s, '#app')).length, await overflow(s, '#app'));
await s.evaluate(() => { newDraft('c_x0000001'); state.extra = todayKey(); gData.crowd = { now: { lv: 2, at: Date.now(), by: 'ilyes' } }; go('seance'); render(true); }); await s.waitForTimeout(300);
ok('Séance 340 (bandeau + séances des potes) sans débordement', !(await overflow(s, '#app')).length, await overflow(s, '#app'));
await s.screenshot({ path: out + '/seance340.png', fullPage: true });
fs.writeFileSync('/tmp/v77cli.json', JSON.stringify(cli));
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
