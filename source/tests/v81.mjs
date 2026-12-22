// v81 : séance maison copiée par erreur (cas réel d'IPPO, mardi 22 déc., jour sans séance prévue)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs'); const fs = await import('fs'); const out = '/home/claude/audit/v81'; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [], res = []; const ok = (n, c, x) => res.push(`${c ? '✅' : '❌'} ${n}${x != null && !c ? ' · ' + JSON.stringify(x) : ''}`);
const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, timezoneId: 'Europe/Paris' });
await ctx.addInitScript(t => { const off = t - Date.now(), D = Date; class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; }, +new Date('2026-12-22T19:25:00+01:00'));
await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); const x = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); });
await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com|github\.io/, r => r.abort());
const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 5).join(' < ')));
await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(900);
await p.evaluate(async () => { const m = member('riri'); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', 'riri'); state.seenBuild = 99; state.dlSnooze = 9e15; state.refAsked = 1; loginAs('riri'); window.secretCheck = () => {}; save(true); });
await p.waitForTimeout(1000);
const prep = (extra = '') => p.evaluate(extra => { const m = member('riri'); m.goal = 'pdm'; m.place = 'salle'; m.days = [1, 3, 4, 6, 0];
  const L = (mid, date, sid, name, ex) => ({ id: 'L' + date + mid, by: mid, date, ts: +fromKey(date), sessionId: sid, name, entries: { [mid]: Object.fromEntries(ex.map(x => [x, [{ kg: 20, reps: 10 }]])) }, prs: {} });
  state.logs = [L('riri', '2026-12-10', 'legsA', 'Jambes A', ['leg_ext']), L('riri', '2026-12-11', 'pushB', 'Push B', ['pec_deck']), L('med', '2026-12-15', 'home_up', 'Maison · Haut du corps', ['pompes', 'dips_banc', 'pompes_diam']), L('riri', '2026-12-17', 'pullB', 'Pull B', ['curl_ez']), L('riri', '2026-12-20', 'pullA', 'Pull A', ['tractions'])];
  state.customSess = [{ id: 'c_1xcxi0z2', name: 'Séance de Med', ex: ['pompes', 'dips_banc', 'pompes_diam'] }]; registerCustom(state.customSess, 'riri'); newDraft('c_1xcxi0z2'); state.extra = todayKey(); state.homeFix = 0; if (extra) eval(extra); save(true); }, extra);
await prep(); await p.reload(); await p.waitForTimeout(1800);
const a = await p.evaluate(() => { closeSheet(null); return { sid: state.draft && state.draft.sessionId, cs: state.customSess.length, street: [...document.querySelectorAll('article.ex')].length, any: SESSIONS[state.draft.sessionId].items.some((_, i) => EX[slotEx(state.draft, i)].street), h: document.querySelector('.hero h1').textContent }; });
ok('cas d\'IPPO : à l\'ouverture, sa séance de salle revient (Push A, jamais faite récemment)', a.sid === 'pushA' && !a.cs && a.street >= 5 && !a.any, a);
await p.screenshot({ path: out + '/ippo.png' });
await prep("getSets('riri', 0, 4)[0] = { kg: '0', reps: '12', done: true };"); await p.reload(); await p.waitForTimeout(1800);
ok('déjà commencée : on n\'efface rien', await p.evaluate(() => state.draft.sessionId === 'c_1xcxi0z2' && state.customSess.length === 1));
await prep("member('riri').place = 'street';"); await p.reload(); await p.waitForTimeout(1800);
ok('membre sans salle : rien ne change', await p.evaluate(() => state.draft.sessionId === 'c_1xcxi0z2'));
await prep("state.customSess = [{ id: 'c_mine00001', name: 'Pompes maison', ex: ['pompes'], p: { pompes: { s: 4, r: '15' } } }]; registerCustom(state.customSess, 'riri'); newDraft('c_mine00001'); state.extra = todayKey();"); await p.reload(); await p.waitForTimeout(1800);
ok('séance maison créée exprès : gardée', await p.evaluate(() => state.draft.sessionId === 'c_mine00001' && state.customSess.length === 1));
// réouverture avec une séance sur mesure (cassée de v75 à v80)
await prep("state.homeFix = 1; state.customSess = [{ id: 'c_resto0001', name: 'Mes machines', ex: ['chest_press', 'presse'], p: { chest_press: { s: 4, r: '10', kg: 40 } }, ss: [0] }]; registerCustom(state.customSess, 'riri'); newDraft('c_resto0001'); state.extra = todayKey();"); const nErr = errs.length; await p.reload(); await p.waitForTimeout(1500);
ok('réouvrir l\'appli avec une séance sur mesure : affichée tout de suite, plan et supersérie gardés', errs.length === nErr && await p.evaluate(() => state.draft.sessionId === 'c_resto0001' && /Mes machines/.test(document.querySelector('.hero h1').textContent) && document.querySelector('article.ex .target').textContent === '4 × 10' && state.ss.c_resto0001[0] === 0), errs.slice(nErr));
await prep("state.homeFix = 1; state.customSess = [{ id: 'c_plan00001', name: 'Mon plan', ex: ['chest_press'] }]; registerCustom(state.customSess, 'riri'); state.ownPlan = todayKey(); state.draft = null; state.extra = null; member('riri').days = [1, 2, 3, 4, 6];"); await p.reload(); await p.waitForTimeout(1200);
ok('« mon planning suit mes séances » tient après réouverture', await p.evaluate(() => planned() === 'c_plan00001' && /Mon plan/.test(document.querySelector('.hero h1').textContent)));
await prep("state.homeFix = 1; state.ownPlan = 0; state.customSess = []; state.draft.sessionId = 'c_disparue1';"); const nE2 = errs.length; await p.reload(); await p.waitForTimeout(1200);
ok('séance introuvable : pas de plantage', errs.length === nE2 && await p.evaluate(() => !!document.querySelector('.hero')), errs.slice(nE2));
// « Je la fais » sur une séance maison
await prep("state.homeFix = 1; state.customSess = []; state.draft = null; state.extra = null;");
const go1 = async lab => { await p.evaluate(() => { closeSheet(null); copySess('L2026-12-15med'); }); await p.waitForTimeout(300); const t = await p.evaluate(() => document.querySelector('#sheet-box').innerText); if (lab) { await p.evaluate(l => [...document.querySelectorAll('#sheet [data-ans]')].find(x => x.textContent.includes(l)).click(), lab); await p.waitForTimeout(400); } return t; };
const t1 = await go1(); await p.screenshot({ path: out + '/ask.png' }); ok('« Je la fais » prévient', /séance maison/.test(t1) && /Push A/.test(t1), t1);
await go1('Oui'); ok('« Oui » → séance de salle', await p.evaluate(() => state.draft.sessionId === 'pushA' && !state.customSess.length));
await go1('Non'); ok('« Non » → la séance maison', await p.evaluate(() => SESSIONS[state.draft.sessionId].name === 'Séance de Med'));
await p.evaluate(() => { render(true); }); ok('pompes : pas de « Réglage machine » ; séance courte : pas d\'express', await p.evaluate(() => !document.querySelector('article.ex .exnote') && !document.querySelector('.express')));
await p.evaluate(() => { closeSheet(null); copySess('L2026-12-17riri'); }); await p.waitForTimeout(300); ok('séance de salle : aucune question', await p.evaluate(() => !document.querySelector('#sheet.on')));
ok('jour prévu : la séance du jour est proposée', await p.evaluate(() => { const m = member('riri'); m.days = [1, 2, 3, 4, 6]; const r = gymSess(m) === sessionFor(todayKey(), 'riri'); return r; }));
ok('séance finie avec une autre ouverte : « Ta séance en story » est là', await p.evaluate(() => { const L = state.logs; state.logs = L.concat({ id: 'fin1', by: 'riri', date: todayKey(), ts: Date.now(), sessionId: 'pushA', name: 'Push A', entries: { riri: { dc_barre: [{ kg: 40, reps: 8 }] } }, prs: {} }); state.draft = null; newDraft('pullA'); state.sessStory = null; go('seance'); render(true); const r = !!document.querySelector('[data-act="sstory"]'); state.logs = L; return r; }));
// fond d'écran + bilan sur une ligne
await p.evaluate(() => { document.documentElement.classList.add('has-wall'); document.body.style.background = 'repeating-linear-gradient(45deg,#fff 0 40px,#f33 40px 80px,#39f 80px 120px)'; state.cwSeen = null; state.notif.hide = true; state.weighSkip = todayKey(); member('riri').days = [1, 3, 4, 6, 0]; state.draft = null; newDraft('pushA'); state.extra = todayKey(); go('seance'); render(true); }); await p.waitForTimeout(300);
const y = await p.evaluate(() => ({ cw: Math.round(document.querySelector('.cw-l').getBoundingClientRect().height), hero: Math.round(document.querySelector('.hero').getBoundingClientRect().top + scrollY) }));
ok('bilan sur une ligne, séance en haut', y.cw < 80 && y.hero < 320, y); await p.screenshot({ path: out + '/wall.png', fullPage: false }); await p.evaluate(() => window.scrollTo(0, 420)); await p.waitForTimeout(200); await p.screenshot({ path: out + '/wall2.png' });
await p.evaluate(() => document.querySelector('[data-act="cwopen"]').click()); ok('le bilan s\'ouvre en entier', await p.evaluate(() => /À faire cette semaine/i.test(document.querySelector('#sheet-box').innerText)));
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
