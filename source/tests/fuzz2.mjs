import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const { handle } = await import('/tmp/cfh.mjs');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const errs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, permissions: [] });
await ctx.route(/ntfy\.sh/, r => r.abort());
await ctx.route(/(onfaitquoi-app\.netlify\.app|workers\.dev)\/api\//, async r => { const q = r.request(); const res = await handle(q.url(), q.method(), q.headers(), q.postDataBuffer()); return r.fulfill({ status: res.status, headers: Object.assign({ 'access-control-allow-origin': '*' }, res.headers), body: res.body }); });
await ctx.route(/jsonblob|pollinations|ytimg|fonts|netlify\.app\/(version|\?)|generativelanguage|giphy|open-meteo|youtube|spotify|discord\.com/, r => r.abort());
const p = await ctx.newPage();
let cur = '';
p.on('pageerror', e => errs.push(`[${cur}] ${e.message} ${(e.stack || '').split('\n')[1]}`));
p.on('dialog', d => d.dismiss().catch(() => {}));
await p.goto('file:///home/claude/ofq2/index.html'); await p.waitForTimeout(700);
await p.evaluate(async () => { const m = member('riri'); m.pin = await makePin('1111', 1); state.wkey = await wkeyFrom('1111', 'riri'); state.seenBuild = 99; state.toolsOpen = true; state.dlSnooze = 9e15; loginAs('riri'); profTouch({ place: 'street' }); window.secretCheck = () => {}; pushMine();
  const ex = k => ({ dc_barre: [{ kg: 80 + k, reps: 8 }], squat_barre: [{ kg: 100 + k, reps: 5 }], tractions_bw: [{ kg: 0, reps: 9 }] });
  for (let d = 0; d < 0; d++) { const ts = Date.now() - d * 864e5; state.logs.push({ id: uid(), grp: uid(), by: 'med', date: dKey(new Date(ts)), ts, sessionId: 'pushA', name: 'Push', entries: { med: ex(20 - d) }, prs: d % 6 === 0 ? { med: ['dc_barre'] } : {} }); }
  save(true); window.open = () => null; navigator.vibrate = () => true; });
await p.waitForTimeout(1500); await p.evaluate(() => closeSheet(null));
const NEVER = /dlink|kick|del|logout|reset|leave|quit|drop|clear|remove|wipe|grpcopy|gkeysave|signout|rm$|off$|stop|cancel|finish|save|done|validate|import|export|dl$|download|hl(on|off)|icsopen|hrgo|vidmake|sstory|share|camera|photo|file|pick|attach|install|apk|call|rtc|voice|mic|record|tts|speak|notif|perm|geo|loc|map/;
const views = ['seance', 'equipe', 'chat', 'jours', 'labo', 'repas', 'poids', 'moi'];
let clicks = 0;
for (const v of views) {
  await p.evaluate(v => { closeSheet(null); go(v); render(true); document.querySelectorAll('details').forEach(d => d.open = true); }, v); await p.waitForTimeout(400);
  const acts = await p.evaluate(nv => [...new Set([...document.querySelectorAll('#app [data-act], main [data-act], .view [data-act]')].filter(x => x.offsetParent && !(new RegExp(nv)).test(x.dataset.act)).map(x => x.dataset.act))], NEVER.source);
  for (const a of acts) {
    cur = `${v}:${a}`;
    try {
      await p.evaluate(([v, a]) => { const el = [...document.querySelectorAll(`[data-act="${a}"]`)].find(x => x.offsetParent); if (el) el.click(); }, [v, a]);
      clicks++; await p.waitForTimeout(160);
      // un clic dans la feuille ouverte (premier bouton non dangereux) pour aller un cran plus loin
      await p.evaluate(nv => { const sh = document.querySelector('#sheet.on'); if (!sh) return; const bs = [...sh.querySelectorAll('[data-act]')].filter(x => x.offsetParent && !(new RegExp(nv)).test(x.dataset.act)); if (bs[0]) bs[0].click(); }, NEVER.source);
      await p.waitForTimeout(120);
      await p.evaluate(v => { try { arcClose && arcClose(); } catch (e) {} try { storyClose && storyClose(); } catch (e) {} document.querySelectorAll('.chr-x,[data-act="wux"]').forEach(x => { if (x.offsetParent) x.click(); }); closeSheet(null); if (typeof stopTimer === 'function') stopTimer(); go(v); render(true); document.querySelectorAll('details').forEach(d => d.open = true); }, v);
      await p.waitForTimeout(60);
    } catch (e) { errs.push(`[${cur}] playwright: ${e.message.split('\n')[0]}`); }
  }
  console.log(v, acts.length, 'actions');
}
console.log('clics', clicks); console.log('ERREURS', errs.length ? errs.join('\n') : 'aucune'); await b.close();
