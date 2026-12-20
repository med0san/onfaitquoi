// v78 : séance abdos à la place de Jambes B (idée de Riri)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [], res = []; const ok = (n, c, x) => res.push(`${c ? '✅' : '❌'} ${n}${x != null && !c ? ' · ' + JSON.stringify(x) : ''}`);
async function phone(who, W = 390) {
  const ctx = await b.newContext({ viewport: { width: W, height: 800 } });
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
ok('dimanche = Jambes B par défaut', await p.evaluate(k => sessionFor(k, 'riri') === 'legsB', sun));
// on force aujourd'hui = Jambes B (séance du jour)
await p.evaluate(() => { state.draft = null; newDraft('legsB'); state.extra = null; go('seance'); render(true); });
const offer = await p.evaluate(() => (document.querySelector('.abs-o') || {}).innerText || '');
ok('écran Jambes B : proposition « séance abdos »', /séance abdos/.test(offer), offer);
await p.evaluate(() => document.querySelector('[data-act="absset"]').click()); await p.waitForTimeout(300);
const r1 = await p.evaluate(k => ({ abs: member('riri').absDay, plan: sessionFor(k, 'riri'), others: sessionFor(k, 'med'), rot: rotFor(member('riri')).join() }), sun);
ok('réglage enregistré, dimanche = Abdos pour Riri', r1.abs === true && r1.plan === 'absA', r1);
ok('les autres gardent Jambes B', r1.others === 'legsB', r1);
ok('rotation (jours perso) : Abdos à la place de Jambes B', r1.rot === 'pushA,pullA,legsA,pushB,pullB,absA', r1.rot);
// séance Abdos : rendu
await p.evaluate(() => { state.draft = null; newDraft('absA'); render(true); });
const ex = await p.evaluate(() => [...document.querySelectorAll('article.ex h3')].map(x => x.textContent.trim()));
ok('séance Abdos : 6 exercices', ex.length === 6 && /Crunch machine/.test(ex[0]), ex);
ok('bouton « Revenir à Jambes B »', await p.evaluate(() => /Revenir à Jambes B/.test(document.querySelector('.abs-o').innerText)));
// jours perso (4 jours) : la rotation passe aussi par Abdos
const custom = await p.evaluate(() => { const m = member('riri'); m.days = [2, 4, 6, 0]; const out = []; for (let i = 0; i < 21; i++) out.push(sessionFor(dKey(addDays(new Date(), i)), 'riri')); delete m.days; return out.filter(Boolean); });
ok('4 jours par semaine : Abdos apparaît, jamais Jambes B', custom.includes('absA') && !custom.includes('legsB'), custom);
// case dans Moi › Modifier
await p.evaluate(() => { go('moi'); render(true); document.querySelectorAll('details').forEach(d => d.open = true); });
const cb = await p.$('input[data-k="absDay"]'); ok('case dans Moi › Modifier', !!cb);
if (cb) { await cb.scrollIntoViewIfNeeded(); await cb.click(); await p.waitForTimeout(300); }
ok('décocher → retour à Jambes B', await p.evaluate(k => !member('riri').absDay && sessionFor(k, 'riri') === 'legsB', sun));
// séance du jour remplacée si rien n'est noté
await p.evaluate(() => { state.draft = null; newDraft('legsB'); const m = member('riri'); m.absDay = true; window.planned = () => 'absA'; absReplan(); });
ok('séance du jour vide : remplacée tout de suite', await p.evaluate(() => state.draft.sessionId === 'absA'));
// le pote voit le réglage (profil synchronisé)
ok('Abdos visible dans « Faire une autre séance »', await p.evaluate(() => !!SESSIONS.absA));
console.log(res.join('\n')); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
