import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const out = '/home/claude/audit/full'; (await import('fs')).mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [];
async function phone(W, name) {
  const ctx = await b.newContext({ viewport: { width: W, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route(/ntfy\.sh/, r => r.abort());
  await ctx.route(/(onfaitquoi-app\.netlify\.app|workers\.dev)\/api\//, async r => { const q = r.request(); const res = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: res.status, headers: Object.assign({ 'access-control-allow-origin': '*' }, res.headers), body: res.body }); });
  await ctx.route(/jsonblob|pollinations|ytimg|fonts|netlify\.app\/(version|\?)|generativelanguage|giphy|open-meteo/, r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(`${name}@${W}: ${e.message} ${(e.stack || '').split('\n')[1]}`));
  await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(700);
  return p;
}
const VIEWS = ['seance', 'equipe', 'chat', 'jours', 'labo', 'repas', 'poids', 'moi'];
const overflow = p => p.evaluate(() => { const W = innerWidth, bad = []; const scrollers = el => { for (let x = el; x; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll|hidden)/.test(s.overflowX) && x !== document.body && x !== document.documentElement) return true; } return false; };
  document.querySelectorAll('#app *, main *, body > div *').forEach(el => { const r = el.getBoundingClientRect(); if (!r.width || r.right <= W + 1 || scrollers(el.parentElement)) return; const st = getComputedStyle(el); if (st.position === 'fixed' || st.visibility === 'hidden' || st.display === 'none') return; bad.push(`${el.tagName.toLowerCase()}.${(el.className && el.className.baseVal === undefined ? el.className : '').toString().split(' ').slice(0, 2).join('.')} r=${Math.round(r.right)} "${(el.textContent || '').trim().slice(0, 40)}"`); });
  return [...new Set(bad)].slice(0, 8); });
const scenarios = {
  med: async p => { await p.evaluate(async () => { const m = member('med'); m.pin = await makePin('2580', 1); state.wkey = await wkeyFrom('2580', 'med'); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs('med'); window.secretCheck = () => {}; pushMine();
    const ex = k => ({ dc_barre: [{ kg: 80 + k, reps: 8 }, { kg: 82.5 + k, reps: 6 }], squat_barre: [{ kg: 100 + k, reps: 5 }], tractions_bw: [{ kg: 0, reps: 9 }], elev_lat_halt: [{ kg: 10, reps: 15 }] });
    for (let d = 30; d >= 1; d -= 2) { const ts = Date.now() - d * 864e5; state.logs.push({ id: uid(), grp: uid(), by: 'med', date: dKey(new Date(ts)), ts, sessionId: 'pushA', name: 'Push', entries: { med: ex(30 - d) }, prs: d % 6 === 0 ? { med: ['dc_barre'] } : {} }); }
    meM().weights = [{ d: todayKey(), kg: 78 }]; save(true); }); await p.waitForTimeout(1200); await p.evaluate(() => closeSheet(null)); },
  nouveau: async p => { await p.evaluate(async () => { state.seenBuild = 99; state.dlSnooze = 9e15; window.secretCheck = () => {}; }); },
  street: async p => { await p.evaluate(async () => { const m = member('riri'); m.pin = await makePin('1111', 1); state.wkey = await wkeyFrom('1111', 'riri'); state.seenBuild = 99; state.dlSnooze = 9e15; loginAs('riri'); window.secretCheck = () => {}; pushMine(); profTouch({ place: 'street' }); }); await p.waitForTimeout(1200); await p.evaluate(() => closeSheet(null)); }
};
const report = [];
for (const [sc, setup] of Object.entries(scenarios)) for (const W of [340, 390, 430]) {
  const p = await phone(W, sc); await setup(p);
  for (const v of VIEWS) {
    try { await p.evaluate(v => { closeSheet && closeSheet(null); go(v); render(true); }, v); } catch (e) { errs.push(`${sc}@${W} go ${v}: ${e.message}`); continue; }
    await p.waitForTimeout(450);
    const o = await overflow(p); if (o.length) report.push(`${sc}@${W} ${v}: ${o.join(' | ')}`);
    if (W === 390 && sc !== 'nouveau') await p.screenshot({ path: `${out}/${sc}_${v}.jpg`, type: 'jpeg', quality: 70, fullPage: true });
    if (sc === 'nouveau') break;
  }
  await p.context().close();
}
console.log(report.join('\n') || 'aucun débordement'); console.log('ERREURS', errs); await b.close();
