// v75 : séance sur mesure (machines + séries × reps + charge, planning perso)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const fs = await import('fs'); const out = '/home/claude/audit/v75'; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [], res = [];
const ok = (name, cond, extra) => res.push(`${cond ? '✅' : '❌'} ${name}${extra != null ? ' · ' + JSON.stringify(extra) : ''}`);
async function phone(W) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 }, deviceScaleFactor: 1 });
  await ctx.route(/ntfy\.sh/, r => r.abort());
  await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); const x = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); });
  await ctx.route(/jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com|github\.io/, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(`@${W}: ${e.message} ${(e.stack || '').split('\n')[1]}`));
  p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(700);
  await p.evaluate(async () => { const m = member('med'); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', 'med'); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs('med'); window.secretCheck = () => {}; save(true); navigator.vibrate = () => true; });
  await p.waitForTimeout(1200); await p.evaluate(() => { closeSheet(null); go('seance'); render(true); });
  return p;
}
const sheetOverflow = p => p.evaluate(() => { const box = document.querySelector('#sheet-box'), W = box.getBoundingClientRect().right + 1, bad = [];
  box.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right > W && !el.closest('.cs-list,.chr-pre')) bad.push((el.className || el.tagName) + ':' + Math.round(r.right - W)); }); return bad.slice(0, 6); });

const p = await phone(390);
// 1. accès par « Faire une autre séance »
await p.evaluate(() => { const el = [...document.querySelectorAll('[data-act="pick"]')].find(x => x.offsetParent); el && el.click(); });
await p.waitForTimeout(300);
const hasNew = await p.evaluate(() => [...document.querySelectorAll('#sheet [data-ans]')].some(x => /sur mesure/.test(x.textContent)));
ok('option « Créer ma séance sur mesure » dans le choix de séance', hasNew);
await p.evaluate(() => [...document.querySelectorAll('#sheet [data-ans]')].find(x => /sur mesure/.test(x.textContent)).click());
await p.waitForTimeout(400);
ok('la fenêtre sur mesure s\'ouvre', await p.evaluate(() => !!document.querySelector('#sheet.on #cs-sel')));
// 2. filtre machines
await p.click('[data-cs="zone"][data-z="mach"]'); await p.waitForTimeout(100);
const machOnly = await p.evaluate(() => [...document.querySelectorAll('.cs-it')].filter(x => !x.hidden).every(x => x.dataset.k === '1') && [...document.querySelectorAll('.cs-it')].filter(x => !x.hidden).length);
ok('filtre Machines', machOnly > 5, machOnly);
await p.click('[data-cs="zone"][data-z="jambes"]'); await p.fill('#cs-q', 'presse'); await p.waitForTimeout(100);
const vis = await p.evaluate(() => [...document.querySelectorAll('.cs-it')].filter(x => !x.hidden).map(x => x.textContent.trim()));
ok('recherche + zone Jambes', vis.length >= 1 && vis.every(t => /presse/i.test(t)), vis);
await p.click('[data-cs="zone"][data-z="all"]'); await p.fill('#cs-q', ''); await p.waitForTimeout(100);
// 3. cocher : presse, chest press, gainage, leg ext
for (const id of ['chest_press', 'presse', 'gainage', 'leg_ext']) await p.evaluate(id => { const cb = [...document.querySelectorAll('.cs-it input')].find(x => x.value === id); cb.scrollIntoView(); cb.click(); }, id);
await p.waitForTimeout(150);
let rows = await p.evaluate(() => [...document.querySelectorAll('#cs-sel .cs-row')].map(r => r.dataset.id));
ok('les exercices cochés s\'ajoutent dans l\'ordre', rows.join() === 'chest_press,presse,gainage,leg_ext', rows);
ok('pas de case kg pour le gainage', await p.evaluate(() => !document.querySelector('.cs-row[data-id="gainage"] [data-p="kg"]')));
// décocher leg_ext via ✕ ; monter presse
await p.evaluate(() => document.querySelector('.cs-row[data-id="leg_ext"] [data-cs="rm"]').click());
await p.evaluate(() => document.querySelector('.cs-row[data-id="presse"] [data-cs="up"]').click());
rows = await p.evaluate(() => [...document.querySelectorAll('#cs-sel .cs-row')].map(r => r.dataset.id + '#' + r.querySelector('.cs-num').textContent));
ok('✕ retire, ↑ monte, numéros à jour', rows.join() === 'presse#1,chest_press#2,gainage#3', rows);
ok('case décochée après ✕', await p.evaluate(() => !document.querySelector('.cs-it input[value="leg_ext"]').checked));
// 4. saisies : erreur puis bon
const setP = (id, k, v) => p.fill(`.cs-row[data-id="${id}"] [data-p="${k}"]`, v);
await p.fill('#cs-name', 'Jambes du sam'); await setP('presse', 's', '0');
await p.evaluate(() => document.querySelector('[data-act="cssave"]').click()); await p.waitForTimeout(200);
ok('séries à 0 refusées, la fenêtre reste ouverte', await p.evaluate(() => !!document.querySelector('#sheet.on #cs-sel') && /séries/.test(document.querySelector('#toast').textContent)), await p.evaluate(() => document.querySelector('#toast').textContent));
await setP('presse', 's', '4'); await setP('presse', 'r', '12'); await setP('presse', 'kg', '120');
await setP('chest_press', 's', '3'); await setP('chest_press', 'r', '8 à 10'); await setP('chest_press', 'kg', '');
await setP('gainage', 's', '3'); await setP('gainage', 'r', '45');
const ov = await sheetOverflow(p); ok('rien ne déborde dans la fenêtre (390)', !ov.length, ov);
await p.screenshot({ path: out + '/builder390.png' });
await p.evaluate(() => document.querySelector('[data-act="cssave"]').click()); await p.waitForTimeout(400);
const cs = await p.evaluate(() => state.customSess[state.customSess.length - 1]);
ok('séance enregistrée avec le plan', cs && cs.name === 'Jambes du sam' && cs.ex.join() === 'presse,chest_press,gainage' && cs.p.presse.s === 4 && cs.p.presse.r === '12' && cs.p.presse.kg === 120 && cs.p.chest_press.r === '8-10' && !cs.p.chest_press.kg && cs.p.gainage.r === '45', cs);
// 5. lancer
await p.evaluate(() => { go('seance'); render(true); }); await p.waitForTimeout(300);
await p.evaluate(id => { const el = [...document.querySelectorAll('[data-act="csgo"]')].find(x => x.dataset.id === id); el.click(); }, cs.id); await p.waitForTimeout(500);
await p.evaluate(() => { const a = [...document.querySelectorAll('#sheet [data-ans]')]; if (document.querySelector('#sheet.on') && a.length) a[0].click(); }); await p.waitForTimeout(500);
const sess = await p.evaluate(() => ({ sid: state.draft && state.draft.sessionId, cards: [...document.querySelectorAll('article.ex')].map(a => ({ n: a.querySelector('h3').textContent.trim(), t: a.querySelector('.target') && a.querySelector('.target').textContent, sets: a.querySelectorAll('.set').length, hint: a.querySelector('.hint') && a.querySelector('.hint').textContent.slice(0, 60), ph: (a.querySelector('[data-in="kg"]') || {}).placeholder })) }));
ok('la séance lancée est la bonne', sess.sid === cs.id, sess.sid);
const c0 = sess.cards[0] || {}, c1 = sess.cards[1] || {}, c2 = sess.cards[2] || {};
ok('presse : 4 × 12 à 120 kg', c0.t === '4 × 12' && c0.sets === 4 && /Ton plan.*120/.test(c0.hint) && c0.ph === '120', c0);
ok('chest press : 3 × 8-10 + conseil de charge', c1.t === '3 × 8-10' && c1.sets === 3 && /Ton plan/.test(c1.hint), c1);
ok('gainage : 3 × 45 s avec chrono', c2.t === '3 × 45 s' && c2.sets === 3, c2);
await p.screenshot({ path: out + '/seance390.png', fullPage: false });
// valider toutes les séries de la presse → anneau
for (let k = 0; k < 4; k++) { await p.evaluate(k => { const x = document.querySelector(`[data-act="done"][data-m="med"][data-i="0"][data-s="${k}"]`); if (x) x.click(); else console.log('manque', k, document.querySelectorAll('[data-act="done"]').length); }, k); await p.waitForTimeout(250); await p.evaluate(() => { try { stopTimer(); } catch (e) {} document.querySelectorAll('.chr-x').forEach(x => x.offsetParent && x.click()); }); }
await p.waitForTimeout(300); ok('4 séries notées', await p.evaluate(() => state.draft.sets.med[0].filter(x => x.done).length === 4));
const ring = await p.evaluate(() => getComputedStyle(document.querySelector('#ring .fg')).strokeDashoffset);
ok('anneau de progression avance (4/10 séries)', Math.abs(parseFloat(ring) - 263.9 * 0.6) < 2, ring);
// 6. machine remplacée : pas de charge imposée
await p.evaluate(() => { state.draft.swaps[0] = 'hack_squat' in EX ? 'hack_squat' : 'squat_barre'; exOpen.add(exKey(0)); render(true); }); await p.waitForTimeout(200);
const sw = await p.evaluate(() => { const a = document.querySelector('article.ex[data-i="0"]'); return { t: a.querySelector('.target').textContent, h: a.querySelector('.hint').textContent.slice(0, 50) }; });
ok('après « Machine prise ? » : séries × reps gardées, charge plus imposée', sw.t === '4 × 12' && !/120/.test(sw.h), sw);
await p.evaluate(() => { state.draft.swaps = {}; render(true); });
// 7. planning perso
await p.evaluate(() => { state.draft = null; state.extra = null; save(true); go('seance'); render(true); }); await p.waitForTimeout(300);
const before = await p.evaluate(() => planned());
await p.evaluate(() => { const el = [...document.querySelectorAll('[data-act="csplan"]')].find(x => x.offsetParent); el && el.click(); }); await p.waitForTimeout(400);
const pl = await p.evaluate(() => { const m = member('med'), days = (m.days && m.days.length ? m.days : defDays(m)); const res = []; for (let i = 0; i < 14; i++) { const k = dKey(addDays(new Date(), i)); res.push([k, sessionFor(k, 'med'), sessionFor(k, 'ilyes')]); } return { own: state.ownPlan, res, past: sessionFor(dKey(addDays(new Date(), -3)), 'med') }; });
const trainDays = pl.res.filter(r => r[1]);
ok('planning : mes jours d\'entraînement = mes séances sur mesure', pl.own && trainDays.length > 0 && trainDays.every(r => /^c_/.test(r[1])), { before, sample: pl.res.slice(0, 7) });
ok('planning des autres membres inchangé', pl.res.every(r => !r[2] || !/^c_/.test(r[2])));
ok('le passé reste sur le programme', !pl.past || !/^c_/.test(pl.past), pl.past);
await p.evaluate(() => { go('jours'); render(true); }); await p.waitForTimeout(300);
await p.evaluate(() => { go('seance'); render(true); }); await p.waitForTimeout(300);
await p.evaluate(() => { const el = [...document.querySelectorAll('[data-act="csplan"]')].find(x => x.offsetParent); el && el.click(); }); await p.waitForTimeout(300);
ok('retour au programme', await p.evaluate(b => !state.ownPlan && planned() === b, before));
// 8. modifier puis supprimer
await p.evaluate(id => { [...document.querySelectorAll('[data-act="csedit"]')].find(x => x.dataset.id === id).click(); }, cs.id); await p.waitForTimeout(300);
const ed = await p.evaluate(() => [...document.querySelectorAll('#cs-sel .cs-row')].map(r => [r.dataset.id, r.querySelector('[data-p="s"]').value, r.querySelector('[data-p="r"]').value, (r.querySelector('[data-p="kg"]') || {}).value]));
ok('modifier : le plan est pré-rempli', JSON.stringify(ed) === JSON.stringify([['presse', '4', '12', '120'], ['chest_press', '3', '8-10', ''], ['gainage', '3', '45', undefined]]), ed);
await p.evaluate(() => closeSheet(null));
// 9. ancienne séance perso (sans plan) toujours OK
await p.evaluate(() => { state.customSess.push({ id: 'c_oldone1', name: 'Vieille', ex: ['dc_barre', 'curl_ez'] }); registerCustom(state.customSess, state.me); newDraft('c_oldone1'); render(true); });
const old = await p.evaluate(() => [...document.querySelectorAll('article.ex .target')].map(x => x.textContent));
ok('ancienne séance perso sans plan : cibles du programme', old.length === 2 && !/undefined/.test(old.join()), old);
// 10. données d'un autre téléphone pourries → ignorées
await p.evaluate(() => registerCustom([{ id: 'c_evil01', name: 'x', ex: ['dc_barre'], p: { dc_barre: { s: 99, r: '<b>', kg: -4 } } }], 'ilyes'));
ok('plan invalide d\'un autre ignoré', await p.evaluate(() => SESSIONS.c_evil01.items[0].length === 2));
// 11. tailles d'écran
for (const W of [340, 430]) {
  const q = await phone(W);
  await q.evaluate(() => { state.customSess = [{ id: 'c_test0001', name: 'Test', ex: ['presse', 'gainage', 'tirage_vert'], p: { presse: { s: 4, r: '12', kg: 120 } } }]; registerCustom(state.customSess, state.me); openSheet(customSheet('c_test0001')); });
  await q.waitForTimeout(300); const o = await sheetOverflow(q); ok(`rien ne déborde (${W})`, !o.length, o);
  await q.screenshot({ path: `${out}/builder${W}.png` });
  await q.evaluate(() => { closeSheet(null); go('seance'); render(true); }); await q.waitForTimeout(200);
  const o2 = await q.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('.cs-plan, .cs-mine *')].filter(e => e.getBoundingClientRect().right > W + 1).length; });
  ok(`carte sur mesure sans débordement (${W})`, !o2, o2);
}
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
