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
const M = await phone('med', 'med', '2580'), I = await phone('ilyes', 'ilyes', '1357');
const sx = p => p.evaluate(async () => { syncing = false; await syncNow(); });
const shot = (p, n) => p.screenshot({ path: out + '/v43-' + n + '.png' });
await M.evaluate(() => { for (let k = 1; k <= 14; k++) state.logs.push({ id: 'x' + k, date: dKey(addDays(fromKey(todayKey()), -k * 4)), name: 'Push A', sessionId: 'pushA', ts: new Date(addDays(fromKey(todayKey()), -k * 4)).setHours(k === 3 ? 6 : 18), by: 'med', entries: { med: { dc_barre: [{ kg: 80, reps: 8, done: true }], squat_barre: [{ kg: 100, reps: 6, done: true }], rowing_barre: [{ kg: 70, reps: 8, done: true }] } }, prs: { med: [] } }); save(); });
// séance : superséries, salle blindée, décharge
await M.evaluate(() => go('seance')); await M.waitForTimeout(500);
log('secret débloqué ?', await M.evaluate(() => [state.secSeen, document.querySelector('#sheet.on #sheet-h')?.textContent]));
await M.evaluate(() => closeSheet(null));
await M.evaluate(() => document.querySelector('[data-act="ssx"][data-i="0"]').click()); await M.waitForTimeout(300);
log('supersérie', await M.evaluate(() => [state.ss, ssFirst(0), ssSecond(1), document.querySelector('.ss-tag')?.textContent]));
log('pas de repos après le 1er', await M.evaluate(() => ssSkipRest(0)), await M.evaluate(() => ssSkipRest(1)));
log('avant blindée', await M.evaluate(() => SESSIONS[state.draft.sessionId].items.map((_, i) => EX[slotEx(state.draft, i)].k).join(',')));
await M.evaluate(() => document.querySelector('[data-act="crowd"]').click()); await M.waitForTimeout(300);
log('après blindée', await M.evaluate(() => SESSIONS[state.draft.sessionId].items.map((_, i) => EX[slotEx(state.draft, i)].k).join(',')));
log('conseil décharge', await M.evaluate(() => deloadAdvice()));
await M.evaluate(() => { state.deloadSkip = null; moreAct('deloadon', { dataset: {} }); }); await M.waitForTimeout(300);
log('décharge active', await M.evaluate(() => [deloadOn(), document.querySelectorAll('.ss-tag').length, !!document.querySelector('.deload')]));
await shot(M, 'seance');
// maison
await M.evaluate(() => document.querySelector('[data-act="home"]').click()); await M.waitForTimeout(200);
await M.evaluate(() => document.querySelector('[data-act="homego"][data-v="home_up"]').click()); await M.waitForTimeout(400);
await M.evaluate(() => { const b = [...document.querySelectorAll('#sheet-box button')].find(x => /Abandonner|Oui|Continuer|Remplacer/.test(x.textContent)); if (b) b.click(); }); await M.waitForTimeout(500);
log('séance maison', await M.evaluate(() => [state.draft.sessionId, document.querySelector('.hero h1, h1')?.textContent]));
// coach IA (Gemini simulé)
await M.evaluate(() => { state.logs.push({ id: 'today1', date: todayKey(), name: 'Push A', sessionId: 'pushA', ts: Date.now(), by: 'med', entries: { med: { dc_barre: [{ kg: 82.5, reps: 8, done: true }] } }, prs: { med: ['dc_barre'] } }); state.gkey = 'x'; window.gemini = async p => { window.__p = p; return "Belle séance, ton développé monte bien.\nLa prochaine fois, passe à 85 kg.\nSurveille ta récupération."; }; save(); go('seance'); }); await M.waitForTimeout(400);
await M.evaluate(() => document.querySelector('[data-act="aicoach"]').click()); await M.waitForTimeout(600);
log('coach', await M.evaluate(() => [document.querySelector('.coach-txt')?.innerText.replace(/\s+/g, ' '), (window.__p || '').includes('82.5kg×8')]));
await shot(M, 'coach');
// équipe : rival, saison, sorties, galerie
await M.evaluate(async () => { state.chat = (state.chat || []).concat([{ id: 'g1', mid: 'ilyes', t: '', ts: Date.now() - 864e5 * 40, ok: true, media: { id: 'abcdefghij12', kind: 'image', w: 100, h: 100 } }, { id: 'g2', mid: 'med', t: '', ts: Date.now(), ok: true, media: { id: 'abcdefghij13', kind: 'image', w: 100, h: 100 } }]); await pushMine(); go('equipe'); }); await M.waitForTimeout(500);
log('équipe', await M.evaluate(() => [!!document.querySelector('.rival'), document.querySelector('.rv')?.innerText.replace(/\s+/g, ' '), [...document.querySelectorAll('h3')].map(h => h.textContent).filter(t => /Saison|Sorties|Galerie/.test(t))]));
await M.evaluate(() => document.querySelector('[data-act="gallery"]').click()); await M.waitForTimeout(300);
log('galerie', await M.evaluate(() => [...document.querySelectorAll('#sheet-box .lbl')].map(x => x.textContent).concat(document.querySelectorAll('#sheet-box .gal-th').length)));
await M.evaluate(() => closeSheet(null));
await M.evaluate(() => document.querySelector('[data-act="sortienew"]').click()); await M.waitForTimeout(200);
await M.evaluate(() => document.querySelector('[data-act="sortieidea"]').click()); await M.fill('#so-p', 'Urban Soccer');
await M.evaluate(() => document.querySelector('[data-act="sortiego"]').click()); await M.waitForTimeout(900);
log('sortie', await M.evaluate(() => sorties && sorties.items.map(x => [x.t, x.place, x.rsvp])));
await sx(I); await I.evaluate(() => { sortiesAt = 0; go('equipe'); }); await I.waitForTimeout(900);
await I.evaluate(() => document.querySelector('[data-act="sortiersvp"][data-v="yes"]').click()); await I.waitForTimeout(800);
await M.evaluate(() => { sortiesAt = 0; sortiesFetch(true); }); await M.waitForTimeout(700);
log('Ilyes vient', await M.evaluate(() => sorties.items[0].rsvp));
await M.evaluate(() => { go('equipe'); }); await M.waitForTimeout(300);
await M.evaluate(() => document.querySelector('.rival').scrollIntoView()); await shot(M, 'equipe');
// badges : secrets + saisons
log('badges', await M.evaluate(() => badgesOf(member('med')).map(b => b.ic + ' ' + b.n)));
log('errors', errs, 'docW', await M.evaluate(() => document.documentElement.scrollWidth));
await b.close();
