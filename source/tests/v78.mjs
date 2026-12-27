// v78 : séance abdos à la place de Jambes B (idée de Riri)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [], res = []; const ok = (n, c, x) => res.push(`${c ? '✅' : '❌'} ${n}${x != null && !c ? ' · ' + JSON.stringify(x) : ''}`);
async function phone(who, W = 390) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 } }); if (new Date().getDay() === 1) await ctx.addInitScript(() => { const D = Date, off = -864e5; class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; });   // lundi : la semaine vient de repartir à zéro, on teste comme un dimanche
 
  await ctx.route(/workers\.dev\/api\//, async r => { const q = r.request(); const x = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: x.status, headers: x.headers, body: x.body }); });
  await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com|github\.io/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${who}: ${e.message}`)); p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(700);
  await p.evaluate(async who => { const m = member(who); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', who); state.seenBuild = 99; state.dlSnooze = 9e15; state.refAsked = 1; loginAs(who); window.secretCheck = () => {}; save(true); }, who);
  await p.waitForTimeout(1200); await p.evaluate(() => { closeSheet(null); render(true); });
  return p;
}
const p = await phone('riri');
// un dimanche = Jambes B dans le programme de base
const sun = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); return dKey(d); });
ok('dimanche = Abdos pour tout le monde par défaut', await p.evaluate(k => sessionFor(k, 'riri') === 'absA' && sessionFor(k, 'med') === 'absA' && sessionFor(k, 'ilyes') === 'absA', sun));
ok('vue « tout le groupe » : Abdos', await p.evaluate(k => { const me = state.me; state.me = 'all'; const r = sessionFor(k); state.me = me; return r === 'absA'; }, sun));
ok('rotation par défaut sans Jambes B', await p.evaluate(() => rotFor(member('riri')).join() === 'pushA,pullA,legsA,pushB,pullB,absA'));
// séance du jour créée avant la mise à jour (Jambes B, vide) → remplacée au lancement
await p.evaluate(() => { state.draft = null; newDraft('legsB'); state.extra = null; save(true); });
await p.evaluate(() => { window.__pl = planned; window.planned = () => 'absA'; absReplan(); window.planned = window.__pl; });
ok('séance du jour vide : passe en Abdos', await p.evaluate(() => state.draft.sessionId === 'absA'));
await p.evaluate(() => { go('seance'); render(true); });
ok('bandeau « Garder Jambes B pour moi »', await p.evaluate(() => /Garder Jambes B/.test((document.querySelector('.abs-o') || {}).innerText || '')));
const ex = await p.evaluate(() => [...document.querySelectorAll('article.ex h3')].map(x => x.textContent.trim()));
ok('séance Abdos : 4 exercices (Fitness Park)', ex.length === 4 && /Crunch machine/.test(ex[0]), ex);
await p.evaluate(() => document.querySelector('[data-act="absset"]').click()); await p.waitForTimeout(300);
ok('« Garder Jambes B » : seulement pour moi', await p.evaluate(k => member('riri').absDay === false && sessionFor(k, 'riri') === 'legsB' && sessionFor(k, 'med') === 'absA', sun));
// séance déjà commencée : on ne touche pas
await p.evaluate(() => { member('riri').absDay = true; state.draft = null; newDraft('legsB'); getSets('riri', 0, 3)[0].done = true; window.planned = () => 'absA'; absReplan(); window.planned = window.__pl; });
ok('séance déjà commencée : pas remplacée', await p.evaluate(() => state.draft.sessionId === 'legsB'));
// jours perso
const custom = await p.evaluate(() => { const m = member('riri'); m.days = [2, 4, 6, 0]; const out = []; for (let i = 0; i < 21; i++) out.push(sessionFor(dKey(addDays(new Date(), i)), 'riri')); delete m.days; return out.filter(Boolean); });
ok('4 jours par semaine : Abdos, jamais Jambes B', custom.includes('absA') && !custom.includes('legsB'), custom);
// case dans Moi
await p.evaluate(() => { state.draft = null; go('moi'); render(true); document.querySelectorAll('details').forEach(d => d.open = true); });
const cb = await p.$('input[data-k="absDay"]'); ok('case cochée par défaut dans Moi › Modifier', !!cb && await cb.isChecked());
if (cb) { await cb.scrollIntoViewIfNeeded(); await cb.click(); await p.waitForTimeout(300); }
ok('décocher → je garde Jambes B', await p.evaluate(k => member('riri').absDay === false && sessionFor(k, 'riri') === 'legsB', sun));
// sans salle : pas concerné
ok('membre sans salle : programme street inchangé', await p.evaluate(k => { const m = member('ilyes'); m.place = 'street'; const r = sessionFor(k, 'ilyes'); m.place = 'salle'; return r !== 'absA'; }, sun));
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
