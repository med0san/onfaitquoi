/* =================================================================
   v76 : les courses notées dans « 🏃 Cardio » (tapis, course dehors)
   et celles reçues de la montre / Santé Connect comptent pour les trophées
   ================================================================= */
/* v77 : toutes les sorties d'un membre, avec la durée quand on l'a.
   walk : marche (allure > 10 min/km) à partir du 20 déc. ; avant, on garde ce qui a été donné (slow = lent mais compté). */
const RUN_PACE_MAX = 600, RUN_PACE_FROM = "2026-12-20";
function allRuns(mid) {
  const m = member(mid), out = [];
  const add = (d, km, s, type, src, x) => { km = +km; s = +s || 0; if (!(km > 0 && km < 200)) return; const slowP = s > 0 && s / km > RUN_PACE_MAX; out.push({ d, km, s, type, src, walk: type === "walk" || (slowP && d >= RUN_PACE_FROM && !(x && x.rk >= km * .5)), slow: slowP && d < RUN_PACE_FROM, be: x && x.be || null, gps: x && x.gps || 0 }); };
  runsOf(mid).forEach(r => add(r.d, r.km, r.s, r.type || "foot", "run", r));
  ((m && m.cardio) || []).forEach(c => { if (c && (c.t === "tapis" || c.t === "course")) add(c.d, c.km, (+c.min || 0) * 60, c.t === "tapis" ? "tapis" : "foot", "cardio"); });
  // course enregistrée ici ET par la montre ou Strava : on ne la compte qu'une fois
  const same = (d, km) => out.some(r => r.d === d && r.gps && Math.abs(r.km - km) <= Math.max(.3, r.km * .1));
  if (mid === state.me && typeof health !== "undefined" && health && health.days)
    Object.entries(health.days).forEach(([d, o]) => ((o && o.ex) || []).forEach(e => { const t = String((e && e.t) || ""); if (same(d, +(e && e.km) || 0)) return; if (/run|course|jog|treadmill/i.test(t)) add(d, e.km, (+e.min || 0) * 60, "foot", "montre"); else if (/walk|hik|marche|rando/i.test(t)) add(d, e.km, (+e.min || 0) * 60, "walk", "montre"); }));
  return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
}
const cardioRuns = mid => allRuns(mid).filter(r => r.src !== "run");
// au lancement : annonce un trophée gagné hors séance (cardio, montre…)
setTimeout(() => { try { if (state.me && state.me !== "all" && member(state.me)) checkTrophies(state.me); } catch (e) {} }, 5000);
