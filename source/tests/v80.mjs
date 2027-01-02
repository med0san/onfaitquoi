// v80 : record battu, réactions, objectif daté, tournoi, courses, blessure, pote, heure idéale, fiche machine, bilan du coach + playlist réparée
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const fs = await import('fs'); const out = '/home/claude/audit/v80'; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [], res = []; const ok = (n, c, x) => res.push(`${c ? '✅' : '❌'} ${n}${x != null && !c ? ' · ' + JSON.stringify(x) : ''}`);
const push = [], ntfy = [];
async function phone(who, W = 390, at) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 }, timezoneId: 'Europe/Paris' });
  if (at) await ctx.addInitScript(t => { const off = t - Date.now(), D = Date; class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; }, new Date(at).getTime());
  await ctx.route(/ntfy\.sh/, r => { if (r.request().method() === 'POST') { try { ntfy.push(JSON.parse(JSON.parse(r.request().postData()).message)); } catch (e) {} return r.fulfill({ status: 200, body: '{}' }); } return r.abort(); });
  await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); if (/\/api\/push\//.test(q.url()) && q.method() === 'POST') { try { push.push(JSON.parse(q.postData())); } catch (e) {} } const x = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); });
  await ctx.route(/jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com|github\.io/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${who}@${W}: ${e.message} ${(e.stack || '').split('\n')[1]}`)); p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(600);
  await p.evaluate(async who => { const m = member(who); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', who); state.seenBuild = 99; state.dlSnooze = 9e15; state.refAsked = 1; loginAs(who); window.secretCheck = () => {}; navigator.vibrate = () => true;
    window.LOG = (mid, ago, ex, prs, extra) => { const d = addDays(new Date(), -ago); d.setHours(18, 0, 0, 0); return Object.assign({ id: 'T' + Math.random().toString(36).slice(2, 9), by: mid, date: dKey(d), ts: ago ? d.getTime() : Date.now(), sessionId: 'pushA', name: 'Push A', entries: { [mid]: ex }, prs: prs ? { [mid]: prs } : {} }, extra); };
    save(true); }, who);
  await p.waitForTimeout(1100); await p.evaluate(() => { closeSheet(null); render(true); });
  return p;
}
const over = (p, sel) => p.evaluate(sel => { const W = innerWidth + 1, bad = []; document.querySelectorAll(sel + ' *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.height && r.right > W && !el.closest('.cs-list,.chr-pre,.hscroll,.team-strip,.st-row,.seg,.xo,.heat-scroll')) bad.push((typeof el.className === 'string' ? el.className : el.tagName) + ':' + Math.round(r.right - W)); }); return bad.slice(0, 5); }, sel);
const shot = async (p, sel, f, again) => { const el = await p.$(sel); if (el) { try { await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(150); await el.screenshot({ path: `${out}/${f}.png` }); } catch (e) { if (again) throw e; await p.waitForTimeout(400); return shot(p, sel, f, 1); } } else res.push('❌ capture absente ' + sel); };
const click = (p, sel) => p.evaluate(sel => { const e = [...document.querySelectorAll(sel)].find(x => x.offsetParent); if (!e) throw new Error('absent ' + sel); e.click(); }, sel);
// un mercredi à 14 h : jour d'entraînement
const WED = '2026-12-23T14:00:00+01:00';
const p = await phone('med', 390, WED), q = await phone('riri', 390, WED);

// ---------- 0. playlist (cassée avant v80) ----------
const pl = await p.evaluate(async () => { const r = await fetch(OFQ_API + 'grp/' + grpKey() + '/med', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ofq-key': state.wkey }, body: JSON.stringify({ playlist: 'https://open.spotify.com/playlist/abc' }) }); const g = await fetch(OFQ_API + 'grp/' + grpKey()); return [r.status, g.status, (await g.json()).playlist]; });
ok('playlist du groupe : enregistrée et relue', pl[0] === 200 && pl[1] === 200 && /spotify/.test(pl[2]), pl);

// ---------- 1. record battu ----------
const ot = await p.evaluate(() => {
  state.logs = [LOG('med', 10, { dc_barre: [{ kg: 80, reps: 8 }], tractions: [{ kg: 30, reps: 8 }], gainage: [{ kg: 0, reps: 60 }], squat_barre: [{ kg: 100, reps: 5 }] }), LOG('riri', 8, { dc_barre: [{ kg: 70, reps: 8 }] }), LOG('riri', 3, { dc_barre: [{ kg: 85, reps: 8 }], tractions: [{ kg: 20, reps: 8 }], gainage: [{ kg: 0, reps: 75 }] }, ['dc_barre']), LOG('ilyes', 2, { squat_barre: [{ kg: 110, reps: 5 }] }), LOG('med', 1, { squat_barre: [{ kg: 120, reps: 5 }] })];
  save(true); const L = beatenMe(); return L.map(o => [o.ex, o.by, takeBack(o), EX[o.ex].k, o.v]); });
const by = Object.fromEntries(ot.map(x => [x[0], x]));
ok('3 records battus par Riri, le squat repris par Med n\'y est plus', ot.length === 3 && by.dc_barre && by.tractions && by.gainage && !by.squat_barre, ot);
ok('charge à faire : 87,5 × 8 au développé couché', by.dc_barre && by.dc_barre[2] === '87,5 kg × 8', by.dc_barre);
ok('machine assistée : moins d\'aide', by.tractions && by.tractions[2] === "15 kg d'aide × 8", by.tractions);
ok('gainage : 76 s', by.gainage && by.gainage[2] === '76 s');
await p.evaluate(() => { state.draft = null; newDraft('pushA'); state.extra = todayKey(); go('seance'); render(true); }); await p.waitForTimeout(200);
ok('carte sur l\'écran Séance + indice sur l\'exercice', await p.evaluate(() => /Riri a battu ton record/.test((document.querySelector('.beat') || {}).innerText || '') && /87,5 kg × 8/.test((document.querySelector('article.ex .beat-h') || {}).innerText || '')));
await shot(p, '.beat', 'beat');
await click(p, '[data-act="beatok"]'); await p.waitForTimeout(150);
ok('✕ : passe au record suivant', await p.evaluate(() => beatenMe().length === 2));
// Med repasse devant → Riri prévenu, sans message à tout le groupe
push.length = 0; ntfy.length = 0;
await p.evaluate(async () => { const s = getSets('med', 0, 3); s[0] = { kg: '90', reps: '8', done: true }; finish(); });
await p.waitForTimeout(300); await p.evaluate(() => [...document.querySelectorAll('#sheet [data-ans]')][0].click()); await p.waitForTimeout(1200);
const bt = push.find(x => x.beat), ev = ntfy.find(x => x.to === 'riri' && /battu ton record/.test(x.n || '')), rel = push.filter(x => typeof x.n === 'string').map(x => x.n);
ok('Riri reçoit « Med a battu ton record »', bt && bt.beat[0].to === 'riri' && /Développé couché barre, 90 kg × 8/.test(bt.beat[0].t) && !!ev, { bt, ev });
ok('le groupe reçoit la fin de séance, pas le message perso', rel.length >= 1 && rel.every(n => !/ton record/.test(n)) && rel.some(n => /Med a fini/.test(n)), rel);
ok('Ilyes (pas dépassé aujourd\'hui) n\'est pas dérangé', bt && bt.beat.every(x => x.to === 'riri'), bt);

// ---------- 2. réactions ----------
const lid = await q.evaluate(async () => { const l = LOG('riri', 0, { dc_barre: [{ kg: 60, reps: 10 }] }, ['dc_barre'], { dur: { riri: 62 } }); state.logs = [l]; save(true); await pushMine(); return l.id; });
await p.evaluate(async lid => { state.logs.push(LOG('riri', 0, { dc_barre: [{ kg: 60, reps: 10 }] }, ['dc_barre'], { id: lid, dur: { riri: 62 } })); await pushMine(); go('equipe'); render(true); }, lid); await p.waitForTimeout(600);
ok('mur des séances dans Équipe', await p.evaluate(() => /Les dernières séances/.test((document.querySelector('#g-rx') || {}).innerText || '') && !!document.querySelector('#g-rx [data-act="rx"]')));
await p.evaluate(lid => document.querySelector(`.rx-bar[data-log="${lid}"] [data-v="🔥"]`).click(), lid); await p.waitForTimeout(700);
ok('réaction affichée tout de suite', await p.evaluate(lid => { const e = document.querySelector(`.rx-bar[data-log="${lid}"] [data-v="🔥"]`); return e.classList.contains('on') && /1/.test(e.innerText); }, lid));
const rr = await q.evaluate(async () => { gAt.rx = 0; const j = await gApi('rx'); gData.rx = j; state.draft = null; state.extra = null; go('seance'); render(true); await new Promise(r => setTimeout(r, 300)); return { j, t: (document.querySelector('.rx.on') || {}).innerText }; });
ok('Riri voit « 🔥 Med » après sa séance', rr.j && Object.values(rr.j.items)[0].med === '🔥' && /🔥 Med/.test(rr.t || ''), rr);
await p.evaluate(lid => document.querySelector(`.rx-bar[data-log="${lid}"] [data-v="💪"]`).click(), lid); await p.waitForTimeout(600);
ok('changer de réaction remplace (une par personne)', await q.evaluate(async lid => (await gApi('rx')).items[lid].med === '💪', lid));
await p.evaluate(lid => document.querySelector(`.rx-bar[data-log="${lid}"] [data-v="💪"]`).click(), lid); await p.waitForTimeout(600);
ok('retoucher l\'enlève', await q.evaluate(async lid => !(await gApi('rx')).items[lid], lid));
ok('réagir à une séance inventée : refusé', await p.evaluate(async () => (await gApi('rx', { log: 'nimporte', to: 'riri', e: '🔥' })) === null));
await p.evaluate(lid => document.querySelector(`.rx-bar[data-log="${lid}"] [data-v="👏"]`).click(), lid); await p.waitForTimeout(500);
await shot(p, '#g-rx', 'wall');
ok('mode invisible respecté', await p.evaluate(() => { member('riri').invisible = true; const n = wallLogs().filter(x => x.mid === 'riri').length + beatenMe().filter(o => o.by === 'riri').length; member('riri').invisible = false; return n === 0; }));

// ---------- 3. objectif daté ----------
await p.evaluate(() => { state.logs = [LOG('med', 40, { dc_barre: [{ kg: 80, reps: 5 }] }), LOG('med', 20, { dc_barre: [{ kg: 85, reps: 5 }] }), LOG('med', 4, { dc_barre: [{ kg: 87.5, reps: 5 }] })]; save(true); goalSheet(); });
await p.fill('#gl-kg', '140'); await p.fill('#gl-by', '2027-01-20'); await click(p, '[data-act="goalsave"]'); await p.waitForTimeout(200);
ok('objectif irréaliste : prévenu avec une date plus sage, rien d\'enregistré', await p.evaluate(() => /Très rapide/.test($('#gl-warn').innerText) && !(member('med').goals || []).length), await p.evaluate(() => $('#gl-warn').innerText));
await p.fill('#gl-kg', '110'); await p.fill('#gl-by', '2027-03-31'); await click(p, '[data-act="goalsave"]'); await p.waitForTimeout(400);
const g1 = await p.evaluate(() => { const g = member('med').goals[0]; g.at = Date.now() - 41 * 864e5; const p1 = goalPlan(member('med'), g); return { by: g.by, p: { b0: p1.b0, cur: p1.cur, lead: p1.lead, left: p1.left }, html: goalPlanHTML(member('med'), g).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') }; });
ok('courbe + avance/retard + quoi viser cette semaine', g1.by === '2027-03-31' && g1.p.left === 98 && /En avance|Dans les temps|En retard/.test(g1.html) && /Cette semaine, vise/.test(g1.html), g1);
ok('l\'avance est cohérente avec la courbe', (() => { const t = 110 * (1 + 1 / 30), sl = (t - g1.p.b0) / (98 + 41); return Math.abs(g1.p.lead - Math.round((g1.p.cur - (g1.p.b0 + sl * 41)) / sl)) <= 1; })(), g1.p);
await p.evaluate(() => { go('moi'); render(true); document.querySelectorAll('details').forEach(d => d.open = true); }); await p.waitForTimeout(200); await shot(p, '.goal', 'goal');
await p.evaluate(() => { state.draft = null; newDraft('pushA'); state.extra = todayKey(); go('seance'); render(true); });
ok('rappel de l\'objectif sur l\'exercice', await p.evaluate(() => /Objectif 110 kg/.test((document.querySelector('.goal-h') || {}).innerText || '')));
ok('anciens objectifs sans date : inchangés', await p.evaluate(() => { const m = member('med'), old = m.goals; m.goals = [{ id: 'x', type: 'lift', ex: 'dc_barre', kg: 100, reps: 1, at: Date.now() }, { id: 'y', type: 'sessions', n: 150, y: 2027 }]; const h = goalsHTML(m, true); m.goals = old; return !/class="gp"/.test(h) && /150 séances/.test(h); }));

// ---------- 6. mode blessure ----------
await p.evaluate(() => { state.draft = null; newDraft('pushA'); state.extra = todayKey(); render(true); });
const t0 = await p.evaluate(() => SESSIONS.pushA.items.map((_, i) => slotEx(state.draft, i)));
ok('outils repliés, 4 visibles', await p.evaluate(() => document.querySelectorAll('.tool-grid button').length === 4)); await click(p, '[data-act="toolsmore"]'); await p.waitForTimeout(100); ok('tous les outils dépliés et retenus', await p.evaluate(() => document.querySelectorAll('.tool-grid button').length > 12 && state.toolsOpen));
await click(p, '[data-act="hurt"]'); await p.waitForTimeout(150);
await click(p, '[data-act="hurtgo"]'); ok('sans zone choisie : rien ne se passe', await p.evaluate(() => !state.hurt && !!document.querySelector('#sheet.on .hz')));
await click(p, '[data-act="hurtz"][data-v="coude"]'); await p.screenshot({ path: out + '/hurt_sheet.png' }); await click(p, '[data-act="hurtgo"]'); await p.waitForTimeout(300);
const hu = await p.evaluate(() => { const d = state.draft; return { now: SESSIONS.pushA.items.map((_, i) => slotActive(d, i) ? slotEx(d, i) : null), bad: SESSIONS.pushA.items.some((it, i) => slotActive(d, i) && (!it[2] || it[2] === member('med').goal) && hurtBad(slotEx(d, i))), ban: (document.querySelector('.hurt') || {}).innerText, cards: document.querySelectorAll('article.ex').length }; });
ok('coude : plus aucun exercice qui force dessus', !hu.bad && hu.cards >= 2 && /coude/i.test(hu.ban), hu);
await shot(p, '.hurt', 'hurt');
const all = await p.evaluate(() => { const r = {}; for (const z of Object.keys(HURT)) { state.hurt = { z: [z], until: dKey(addDays(new Date(), 7)) }; r[z] = ['pushA', 'pullA', 'legsA', 'pushB', 'pullB', 'absA', 'upA', 'lowA'].map(s => { newDraft(s); const d = state.draft, its = SESSIONS[s].items; const act = its.map((_, i) => i).filter(i => slotActive(d, i)); const ex = act.map(i => slotEx(d, i)); return { s, n: ex.length, tot: its.length, bad: ex.filter(x => hurtBad(x)).length, dup: ex.length - new Set(ex).size, street: !SESSIONS[s].street && ex.some(x => EX[x].street) }; }); } return r; });
const fl = Object.entries(all).flatMap(([z, L]) => L.map(x => [z, x.s, x.bad, x.dup, x.street, x.n + '/' + x.tot]));
ok('7 zones × 8 séances : jamais d\'exercice déconseillé, de doublon ni d\'exo street en salle', fl.every(x => !x[2] && !x[3] && !x[4]), fl.filter(x => x[2] || x[3] || x[4]));
console.log('BLESSURE', Object.entries(all).map(([z, L]) => z + ' ' + L.map(x => x.s + ':' + x.n + '/' + x.tot).join(' ')).join('\n         '));
ok('« Machine prise ? » ne propose pas un exo qui fait mal', await p.evaluate(() => { state.hurt = { z: ['dos'], until: dKey(addDays(new Date(), 7)) }; return (GROUPS.row || []).filter(x => !hurtBad(x)).length >= 1 && hurtBad('rowing_barre') && !hurtBad('rowing_machine'); }));
ok('la blessure ne part jamais au serveur ni au groupe', await p.evaluate(() => { const s = JSON.stringify(myPayload()); return !/"hurt"|"dos"|coude/.test(s); }) && !JSON.stringify(ntfy).match(/hurt|blessure/i));
const un = await p.evaluate(() => { state.hurt = { z: ['epaule'], until: dKey(addDays(new Date(), 7)) }; newDraft('pushA'); getSets('med', 6, 3)[0] = { kg: '20', reps: '12', done: true }; hurtDone(); return { now: SESSIONS.pushA.items.map((_, i) => slotEx(state.draft, i)), kept: getSets('med', 6, 3)[0].kg, off: state.draft.hurtOff, h: state.hurt }; });
ok('« C\'est guéri » remet la séance d\'origine sans perdre les séries', JSON.stringify(un.now) === JSON.stringify(t0) && un.kept === '20' && !un.off && !un.h, un);
await p.evaluate(() => closeSheet(null));
ok('fin de la période : on demande des nouvelles', await p.evaluate(() => { state.hurt = { z: ['genou'], until: dKey(addDays(new Date(), -1)) }; newDraft('legsA'); render(true); const t = (document.querySelector('.hurt') || {}).innerText || ''; const r = /Comment va ton genou/.test(t) && !state.draft.hurtSw; state.hurt = null; return r; }));

// ---------- 7 + 8. pote d'entraînement, meilleure heure ----------
await p.evaluate(() => { const D = [1, 2, 3, 4, 5, 6, 0]; state.logs = []; state.draft = null; state.extra = null; member('riri').plan = { [todayKey()]: '18:30', [dKey(addDays(new Date(), 1))]: '17:00' }; member('riri').upd = Date.now() + 1e7; go('seance'); render(true); });
ok('« Riri fait la même séance à 18h30 »', await p.evaluate(() => { const t = (document.querySelector('.mate-c') || {}).innerText || ''; return /Riri/.test(t) && /comme toi/.test(t) && /18h30/.test(t); }), await p.evaluate(() => (document.querySelector('.mate-c') || {}).innerText));
await shot(p, '.mate-c', 'mate'); push.length = 0; ntfy.length = 0;
await click(p, '[data-act="matego"]'); await p.waitForTimeout(500);
ok('« J\'y vais aussi » : planning rempli, Riri prévenu (lui seul)', await p.evaluate(() => member('med').plan[todayKey()] === '18:30') && push.some(x => x.mate && x.mate.to === 'riri') && ntfy.some(x => x.to === 'riri' && /vient avec toi/.test(x.n)) && !push.some(x => x.n), { push, ntfy });
await p.evaluate(() => { go('equipe'); render(true); }); await p.waitForTimeout(600);
ok('planning : « y sera aussi »', await p.evaluate(() => /y sera aussi/.test((document.querySelector('.plan-card') || {}).innerText || '')));
await shot(p, '.plan-card', 'plan');
const bh = await p.evaluate(() => { const c = (document.querySelector('#g-crowd') || {}).innerText || ''; const k = dKey(addDays(new Date(), 1)); return { c, today: bestHour(todayKey()), tom: bestHour(k) }; });
ok('meilleure heure affichée, jamais dans le passé', /vas-y vers/.test(bh.c) && bh.today.h > 14 && bh.tom.h >= 7 && bh.tom.h <= 21, bh);
await shot(p, '#g-crowd', 'crowd');
ok('les signalements corrigent l\'estimation', await p.evaluate(() => { const dow = fromKey(dKey(addDays(new Date(), 1))).getDay(), h = bestHour(dKey(addDays(new Date(), 1))).h, g = gData.crowd.grid; g[dow + '-' + h] = [16, 8]; const h2 = bestHour(dKey(addDays(new Date(), 1))).h; delete g[dow + '-' + h]; return h2 !== h; }));
ok('tient compte de mon heure habituelle', await p.evaluate(() => { const old = state.logs; state.logs = [7, 9, 14].map(a => { const l = LOG('med', a, { dc_barre: [{ kg: 60, reps: 8 }] }); const d = new Date(l.ts); d.setHours(21, 0); l.ts = d.getTime(); return l; }); const b = bestHour(dKey(addDays(new Date(), 1))); state.logs = old; return b.u === 20 && b.h >= 18; }));
await click(p, '[data-act="crowdday"][data-v="1"]'); await click(p, '[data-act="planat"]'); await p.waitForTimeout(200);
ok('« Je prévois » remplit demain', await p.evaluate(() => /^\d\d:00$/.test(member('med').plan[dKey(addDays(new Date(), 1))] || '')));

// ---------- 5. courses ----------
await p.evaluate(() => { const m = member('med'); m.weights = [{ d: todayKey(), kg: 78 }]; state.meals = [1, 2, 3].map(i => ({ id: 'm' + i, mid: 'med', day: dKey(addDays(new Date(), -i)), title: 'Saumon riz', recipe: '150 g saumon\n200 g riz', kcal: 600, p: 40, c: 60, f: 15 })); go('repas'); render(true); });
await click(p, '[data-act="shop"]'); await p.waitForTimeout(200);
const dbgShop = await p.evaluate(() => [3, 7, 14].map(d => shopBuild(member('med'), d, []).items.map(i => i.n + ' ' + i.q).join(', ')));
console.log('COURSES', dbgShop.join('\n   '));
const sh = await p.evaluate(() => ({ s: state.shop, t: shopText(), all: [3, 7, 14].flatMap(d => ['med', 'riri'].flatMap(id => [0, 1].map(w => { const m = Object.assign({}, member(id), { whey: !!w }); const r = shopBuild(m, d, []); return [d, id, w, Math.round(r.p / r.tp * 100), Math.round(r.k / r.tk * 100), r.items.length]; }))) }));
ok('la liste couvre 90 à 125 % des protéines et 80 à 115 % des calories (12 cas)', sh.all.every(x => x[3] >= 90 && x[3] <= 125 && x[4] >= 80 && x[4] <= 115), sh.all);
ok('saumon proposé car mangé souvent', sh.s.items.some(i => i.n === 'Saumon' && i.fav), sh.s.items.map(i => i.n));
await p.screenshot({ path: out + '/shop.png' });
await click(p, '[data-act="shopok"][data-i="0"]'); const nm = sh.s.items[1].n; await p.evaluate(() => document.querySelector('[data-act="shopno"][data-i="1"]').click()); await p.waitForTimeout(150);
await p.fill('#shop-in', 'Café <b>'); await click(p, '[data-act="shopadd"]'); await p.waitForTimeout(100);
const s2 = await p.evaluate(nm => ({ ok: state.shop.items[0].ok, gone: !state.shop.items.some(i => i.n === nm), no: state.shopNo, own: state.shop.items.some(i => i.own && i.n === 'Café <b>'), inj: !!document.querySelector('.sh-m b b'), txt: shopText() }), nm);
ok('cocher, retirer pour de bon, ajouter', s2.ok === 1 && s2.gone && s2.no[0] === nm && s2.own && !s2.inj && /Café/.test(s2.txt), s2);
await click(p, '[data-act="shopdays"][data-v="3"]'); ok('changer de durée garde mes ajouts et le coché', await p.evaluate(nm => state.shop.days === 3 && state.shop.items.some(i => i.own) && !state.shop.items.some(i => i.n === nm), nm));
ok('courses sans débordement', !(await over(p, '#sheet-box')).length, await over(p, '#sheet-box')); await p.evaluate(() => closeSheet(null));

// ---------- 9. fiche machine ----------
const pr = await p.evaluate(() => [exNoteParse('siège 4, dossier 2, prise large'), exNoteParse('siège 4 · cran 7 · prise large'), exNoteParse('hauteur 3'), exNoteParse('')]);
ok('anciens réglages relus', pr[0]['siège'] === '4' && pr[0].dossier === '2' && pr[0].rest === 'prise large' && pr[1].cran === '7' && pr[2].rest === 'hauteur 3' && pr[3].rest === '', pr);
await p.evaluate(() => { newDraft('pushA'); state.extra = todayKey(); go('seance'); render(true); openSheet(exNoteSheet('pec_deck')); });
await p.fill('#xf-siege', '4'); await p.fill('#xf-cran', '7'); await p.fill('#exnote-in', 'bras tendus');
const [fc] = await Promise.all([p.waitForEvent('filechooser'), click(p, '[data-act="expic"]')]); await fc.setFiles('/tmp/photo.jpg'); await p.waitForTimeout(2500);
const xp = await p.evaluate(async () => { const m = member('med'), id = m.exPics && m.exPics.pec_deck; const r = id ? await fetch(mediaUrl(id)) : null; return { n: m.exNotes.pec_deck, id, st: r && r.status, img: !!document.querySelector('.xp img'), btn: (document.querySelector('[data-act="exnote"][data-id="pec_deck"]') || {}).innerText }; });
ok('photo envoyée, réglages gardés', xp.n === 'siège 4 · cran 7 · bras tendus' && xp.id && xp.st === 200 && xp.img && /📷 siège 4/.test(xp.btn || ''), xp);
await p.waitForTimeout(300); await p.screenshot({ path: out + '/machine.png' });
await p.evaluate(async () => { closeSheet(null); await pushMine(); }); await q.evaluate(async () => { await syncNow(); }); await q.waitForTimeout(900);
ok('Riri voit la photo de Med', await q.evaluate(() => { openSheet(exNoteSheet('pec_deck')); const r = !!document.querySelector('.xo img') && /siège 4/.test($('#sheet-box').innerText); closeSheet(null); return r; }));
await p.evaluate(() => { openSheet(exNoteSheet('pec_deck')); }); await click(p, '[data-act="expicdel"]'); ok('retirer la photo garde le texte', await p.evaluate(() => !member('med').exPics.pec_deck && /siège 4/.test(member('med').exNotes.pec_deck))); await p.evaluate(() => closeSheet(null));

// ---------- 10. bilan du coach ----------
const s = await phone('ilyes', 390, '2026-12-27T19:00:00+01:00');   // dimanche 19 h
await s.evaluate(() => { const E = (a, k, extra) => LOG('ilyes', a, Object.assign({ dc_barre: [{ kg: 80 + k, reps: 8 }, { kg: 80 + k, reps: 8 }], elev_lat_halt: [{ kg: 10, reps: 12 }] }, extra), k > 0 && a < 7 ? ['dc_barre'] : null); state.logs = [E(16, 0), E(13, 0), E(9, 0, { squat_barre: [{ kg: 90, reps: 6 }] }), E(5, 2.5), E(3, 5), E(1, 5)]; state.meals = [1, 2, 3, 4].map(i => ({ id: 'n' + i, mid: 'ilyes', day: dKey(addDays(new Date(), -i)), title: 'x', kcal: 1800, p: 80, c: 100, f: 50 })); state.draft = null; save(true); go('seance'); render(true); }); await s.waitForTimeout(200);
const cw = await s.evaluate(() => { const c = coachWeek(coachWeekRef()); return { ref: coachWeekRef(), n: c.n, nb: c.nb, plan: c.plan, up: c.up.map(u => u.id), stuck: c.stuck, prot: c.prot, todo: c.todo.map(t => t[1]), card: !!document.querySelector('.cw-l') }; });
ok('dimanche 19 h : bilan de la semaine en cours', cw.ref === '2026-12-21' && cw.n === 3 && cw.nb === 2 && cw.card, cw);
ok('progrès, stagnation et protéines repérés', cw.up.includes('dc_barre') && cw.stuck.includes('elev_lat_halt') && cw.prot === 80 && cw.todo.length === 3, cw);
await shot(s, '.cw-l', 'coach'); await click(s, '[data-act="cwok"]'); ok('« Vu » le range', await s.evaluate(() => !document.querySelector('.cw-l')));
await s.evaluate(() => openSheet(coachWeekSheet())); ok('relisible depuis Moi', await s.evaluate(() => /Le bilan du coach/.test($('#sheet-box').innerText))); await s.evaluate(() => closeSheet(null));
ok('mercredi : pas de bilan sur Séance', await p.evaluate(() => coachWeekRef() === null && coachWeekCard() === ''));
ok('profil vide : pas d\'erreur', await s.evaluate(() => { const L = state.logs; state.logs = []; const a = coachWeekCard(), h = coachWeekSheet(); state.logs = L; return a === '' && !/undefined|NaN/.test(h); }));

// ---------- 4. tournoi (API locale) ----------
await q.evaluate(async () => { state.logs = [LOG('riri', 0, { dc_barre: [{ kg: 60, reps: 10 }] }, null, { date: '2026-12-21', ts: 1 })]; await pushMine(); });
await p.evaluate(async () => { state.logs = [LOG('med', 0, { dc_barre: [{ kg: 60, reps: 10 }] }, ['dc_barre'], { date: '2026-12-21', ts: 1 })]; await pushMine(); });
const tr = await p.evaluate(async () => { const j = await gApi('tour'); gData.tour = j; gAt.tour = Date.now(); go('equipe'); render(true); return j; });
ok('tournoi : le serveur répond', tr && (tr.wait || tr.none || tr.rounds), tr);
await p.evaluate(() => { const T = [{ from: '2026-12-21', to: '2026-12-28', done: 0, name: 'Quarts de finale', m: [{ a: 'ilyes', b: null }, { a: 'med', b: 'riri' }] }]; gData.tour = { n: 0, name: 'Tournoi de Noël', start: '2026-12-21', next: '2027-01-18', size: 4, seeds: ['ilyes', 'med', 'riri'], rounds: T, live: { med: { pts: 320, n: 3, pr: 1, km: 0 }, riri: { pts: 425, n: 4, pr: 0, km: 5 } }, hist: [] }; gAt.tour = Date.now(); render(true); }); await p.waitForTimeout(200);
ok('mon match en grand, avec l\'écart', await p.evaluate(() => /Il te manque 106 points/.test((document.querySelector('.tour') || {}).innerText || '')), await p.evaluate(() => (document.querySelector('.tour') || {}).innerText)); await shot(p, '#g-tour', 'tour');
await p.evaluate(() => { const T = gData.tour; Object.assign(T.rounds[0], { done: 1 }); T.rounds[0].m = [{ a: 'ilyes', b: null, sa: 200, sb: 0, w: 'ilyes' }, { a: 'med', b: 'riri', sa: 520, sb: 425, w: 'med' }]; T.rounds.push({ from: '2026-12-28', to: '2027-01-04', done: 1, name: 'Finale', m: [{ a: 'ilyes', b: 'med', sa: 300, sb: 540, w: 'med' }] }); T.champ = 'med'; T.hist = [{ n: 0, champ: 'med' }]; render(true); }); await p.waitForTimeout(150); await shot(p, '#g-tour', 'tour_fin');
ok('fin : champion affiché', await p.evaluate(() => /Tu as gagné/.test(document.querySelector('.tour').innerText)));

// ---------- écran Séance ----------
const ord = await p.evaluate(async () => { state.hurt = null; state.draft = null; state.extra = null; state.logs = []; newDraft('pushA'); state.extra = todayKey(); go('seance'); render(true); const y = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : null; }; const r = { hero: y('.hero'), tools: y('.tools-card'), ex: y('article.ex'), under: y('.under'), rec: y('.under .card') }; document.querySelector('[data-act="startex"]').click(); await new Promise(z => setTimeout(z, 1200)); r.top = document.querySelector('article.ex').getBoundingClientRect().top; getSets('med', 0, 3).forEach(s => { s.kg = '50'; s.reps = '8'; s.done = true; }); render(true); r.busy = document.querySelector('.go-ex').textContent; r.hid = !document.querySelector('.under'); window.scrollTo(0, 0); document.querySelector('[data-act="startex"]').click(); await new Promise(z => setTimeout(z, 1200)); r.top2 = document.querySelector('article.ex[data-i="1"]').getBoundingClientRect().top; state.draft = null; return r; });
ok('la séance est visible sans défiler, outils puis exercices, le reste dessous', ord.hero < 560 && ord.hero < ord.tools && ord.tools < ord.ex && ord.ex < ord.under, ord);
ok('« Commencer » saute au 1er exercice, « Reprendre » au suivant', Math.abs(ord.top - 70) < 6 && /Reprendre/.test(ord.busy) && Math.abs(ord.top2 - 70) < 6, ord);
ok('pendant la séance : cartes secondaires cachées', ord.hid);
ok('jour de repos et séance finie : pas d\'erreur, outils là', await p.evaluate(() => { const r = []; state.logs = [LOG('med', 0, { dc_barre: [{ kg: 60, reps: 8 }] })]; state.draft = null; state.extra = null; render(true); r.push(/Séance pliée/.test($('#app').innerText) && !!document.querySelector('.tools-card')); state.logs = []; const o = window.sessionFor; return r.every(Boolean); }));
// ---------- photo choisie pendant un redessin ----------
for (const [vw, sel, chk] of [['equipe', '#st-file', () => !!document.querySelector('#sheet.on #st-cap')], ['repas', '.photo-drop input[type=file]', () => !!(mealDraft && mealDraft.photo)]]) {
  await p.evaluate(vw => { closeSheet(null); go(vw); render(true); }, vw); await p.waitForTimeout(500);
  const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.evaluate(s => document.querySelector(s).click(), sel)]);
  await p.evaluate(() => render(true)); await fc2.setFiles('/tmp/photo.jpg'); await p.waitForTimeout(1200);
  ok(`photo gardée même si l'écran se redessine (${vw})`, await p.evaluate(chk)); await p.evaluate(() => { closeSheet(null); mealDraft = null; });
}
// ---------- débordements ----------
for (const W of [340, 390]) { const z = p; await p.setViewportSize({ width: W, height: 800 }); if (W === 340) await z.evaluate(() => { state.logs = [LOG('med', 10, { dc_barre: [{ kg: 80, reps: 8 }] }), LOG('riri', 3, { dc_barre: [{ kg: 85, reps: 8 }] }, ['dc_barre'], { dur: { riri: 62 } })]; member('riri').plan = { [todayKey()]: '18:30' }; state.hurt = { z: ['coude', 'poignet'], until: dKey(addDays(new Date(), 7)) }; newDraft('pushA'); state.extra = todayKey(); gData.tour = { name: 'Tournoi de Noël', next: '2027-01-18', seeds: ['med', 'riri'], rounds: [{ from: '2026-12-21', to: '2026-12-28', done: 0, name: 'Quarts de finale', m: [{ a: 'med', b: 'riri' }] }], live: { med: { pts: 320, n: 3, pr: 1, km: 12.5 }, riri: { pts: 425, n: 4, pr: 0, km: 5 } }, hist: [] }; gAt.tour = Date.now(); });
  for (const v of ['seance', 'equipe', 'repas', 'moi']) { await z.evaluate(v => { go(v); render(true); document.querySelectorAll('details').forEach(d => d.open = true); }, v); await z.waitForTimeout(450); const o = await over(z, '#app'); ok(`${v} ${W} px sans débordement`, !o.length, o); if (W === 340 && v === 'seance') await z.screenshot({ path: out + '/seance340.png', fullPage: true }); }
  for (const [n, f] of [['hurt', () => hurtSheet()], ['machine', () => exNoteSheet('dc_barre')], ['courses', () => shopSheet()], ['coach', () => coachWeekSheet()]]) { await z.evaluate(f => openSheet(eval('(' + f + ')')()), f.toString()); await z.waitForTimeout(80); const o = await over(z, '#sheet-box'); ok(`fenêtre ${n} ${W} px`, !o.length, o); await z.evaluate(() => closeSheet(null)); } }
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
