import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const out = '/home/claude/audit';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await ctx.route(/ntfy|jsonblob|pollinations|ytimg|fonts|netlify|generativelanguage/, r => r.abort());
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(800);
await p.evaluate(async () => {
  const m = member('med'); m.pin = await makePin('2580', 1); state.wkey = 'k'.repeat(30);
  // historique réaliste
  const S = (kg, r, n = 3) => Array.from({ length: n }, () => ({ kg, reps: r }));
  const days = 30; for (let i = days; i >= 1; i--) { const k = dKey(addDays(new Date(), -i)), sid = sessionFor(k, 'med'); if (!sid) continue;
    const entries = { med: {} }; SESSIONS[sid].items.forEach(([e]) => { const ex = EX[e]; entries.med[e] = ex.k === 'bw' ? S(0, 10) : ex.k === 'time' ? [{ sec: 45 }] : S(Math.round((ex.start ? ex.start.seche || 20 : 20) + (days - i) * .3), 10); });
    state.logs.push({ id: 'h' + i, by: 'med', date: k, ts: fromKey(k).getTime() + 18 * 36e5, sessionId: sid, name: SESSIONS[sid].name, entries, prs: {} }); }
  loginAs('med');
});
await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
await p.evaluate(() => { const k = [...Array(7)].map((_, i) => dKey(addDays(new Date(), i))).find(k => sessionFor(k, 'med')); state.draft = null; newDraft(sessionFor(k, 'med')); save(true); go('seance'); });
await p.waitForTimeout(500);
await p.screenshot({ path: out + '/s1.png', fullPage: true });
for (const t of ['jours', 'repas', 'labo', 'profils']) { await p.click(`[data-tab="${t}"]`); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${t}.png`, fullPage: true }); }
console.log('errors', errs); await b.close();
