/* =================================================================
   v76 : les courses notées dans « 🏃 Cardio » (tapis, course dehors)
   et celles reçues de la montre / Santé Connect comptent pour les trophées
   ================================================================= */
function cardioRuns(mid) {
  const m = member(mid), out = [];
  ((m && m.cardio) || []).forEach(c => { if (c && (c.t === "tapis" || c.t === "course") && +c.km > 0 && +c.km < 200) out.push({ d: c.d, km: +c.km }); });
  if (mid === state.me && typeof health !== "undefined" && health && health.days)
    Object.entries(health.days).forEach(([d, o]) => ((o && o.ex) || []).forEach(e => { if (e && /run|course|jog|treadmill/i.test(String(e.t || "")) && +e.km > 0 && +e.km < 200) out.push({ d, km: +e.km }); }));
  return out;
}
// au lancement : annonce un trophée gagné hors séance (cardio, montre…)
setTimeout(() => { try { if (state.me && state.me !== "all" && member(state.me)) checkTrophies(state.me); } catch (e) {} }, 5000);
