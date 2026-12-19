import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const O = '/home/claude/promo';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
const css = `*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:radial-gradient(120% 80% at 50% 0%,#24361a 0%,#0b0b0c 60%);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;overflow:hidden;position:relative}
.cap{position:absolute;top:110px;left:70px;right:70px;text-align:center}.cap .k{color:#c6f19d;font-weight:800;font-size:34px;letter-spacing:4px}.cap h1{font-size:60px;line-height:1.12;font-weight:850;margin-top:18px}
.ph{position:absolute;left:50%;top:420px;transform:translateX(-50%);width:760px;height:1440px;border-radius:64px;background:#000;border:14px solid #1e2420;box-shadow:0 30px 90px rgba(0,0,0,.6),0 0 0 2px #39453a;overflow:hidden}
.ph img{width:100%;height:100%;object-fit:cover;object-position:top}
.big{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:80px}`;
const S = [
  ['s00_intro', null, `<div class="big"><div style="font-size:200px">💪</div><div style="color:#c6f19d;font-weight:800;font-size:44px;letter-spacing:6px;margin-top:30px">L'APPLI DU GROUPE</div><h1 style="font-size:130px;font-weight:900;margin-top:20px">On fait<br>quoi ?</h1><p style="font-size:46px;color:#d4d4d4;margin-top:40px">La muscu entre potes,<br>en salle, à la maison ou en street</p></div>`],
  ['s01', 's1_seance', 'TES SÉANCES', 'Note tout en 2 touches,<br>records et story auto 🔥'],
  ['s02', 's2_equipe', 'BEFIT 📸', 'Une heure surprise par jour :<br>5 min pour poster ta photo'],
  ['s03', 's3_story', 'STORIES', 'Tes potes à la salle,<br>pendant 24 h 💪'],
  ['s04', 's9_recov', 'RÉCUPÉRATION 🔋', 'Quels muscles sont prêts ?<br>L\'appli te le dit'],
  ['s05', 's10_ranks', 'RANGS DE FORCE 🏅', 'De Fer à 👑 Légende,<br>qui est le plus fort ?'],
  ['s05b', 's11_health', 'SANTÉ ❤️', 'Apple Santé, Samsung, Garmin<br>arrivent tout seuls'],
  ['s05c', 's12_agenda', 'AGENDA 📅', 'Tes séances dans Google<br>ou ton agenda iPhone'],
  ['s05d', 's13_meteo', 'CARDIO 💓 + MÉTÉO 🌦️', 'Ta ceinture cardio en direct,<br>la météo pour le street'],
  ['s05e', 's14_reps', 'COMPTEUR 🤖', 'Touche l\'écran avec le nez,<br>l\'appli compte tes pompes'],
  ['s06', 's5_arcade', 'SALLE DE JEUX 🕹️', '16 jeux pour<br>le temps de repos'],
  ['s07', 's7_flappy', 'FLAPPY HALTÈRE 🏋️', 'Et 15 autres jeux<br>pour le repos'],
  ['s08', 's8_wgame', 'JEU DE LA SEMAINE 🏆', 'Le champion est annoncé<br>sur Discord le dimanche'],
  ['s09_vidbg', null, 'TA VIDÉO DU MOIS 🎬', 'Faite par l\'appli,<br>direct en story'],
  ['s10_outro', null, `<div class="big"><div style="font-size:150px">🏋️</div><h1 style="font-size:110px;font-weight:900;margin-top:20px">On fait quoi ?</h1><p style="font-size:50px;margin-top:40px;line-height:1.35">Gratuit · sans pub<br>fait par nous 😎</p><div style="margin-top:60px;padding:34px 50px;border-radius:40px;background:rgba(198,241,157,.12);border:2px solid #c6f19d"><p style="font-size:46px;font-weight:800;color:#c6f19d">Sur le Discord :</p><p style="font-size:54px;font-weight:800;margin-top:14px">/android · /iphone</p></div><p style="font-size:36px;color:#a3a3a3;margin-top:50px">med0san.github.io/onfaitquoi</p></div>`]
];
for (const [name, img, a, c] of S) {
  let body;
  if (c === undefined) body = a;
  else body = `<div class="cap"><div class="k">${a}</div><h1>${c}</h1></div><div class="ph">${img ? `<img src="file://${O}/${img}.jpg">` : ''}</div>`;
  const fs = await import('fs'); fs.writeFileSync(`${O}/tmp.html`, `<html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`); await p.goto(`file://${O}/tmp.html`, { waitUntil: 'load' });
  await p.waitForTimeout(150);
  await p.screenshot({ path: `${O}/f_${name}.png` });
  console.log(name);
}
await b.close();
