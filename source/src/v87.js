/* =================================================================
   v87 : séances Abdos du 27 déc. — gainage rangé par erreur dans « relevés de jambes »
   La v83 a remplacé l'exercice n° 3 (relevés de jambes) par le gainage en pleine séance ; la v86 a cru que les secondes
   notées après étaient des relevés. Même correction sur tous les téléphones (une séance déjà reçue n'est jamais remplacée).
   ================================================================= */
function fixGainage(l) {
  if (!l || l.sessionId !== "absA" || !(l.date === "2026-12-27" || l.date === "2026-12-28")) return false; let ch = false;
  for (const [mid, e] of Object.entries(l.entries || {})) {
    const r = e && e.releves_jambes; if (!Array.isArray(r) || !r.length || !r.every(s => s && !(num(s.kg) > 0) && num(s.reps) >= 30)) continue;   // 30 et plus sans charge : ce sont des secondes
    const g = Array.isArray(e.gainage) ? e.gainage : [];
    // la 1re série avait été notée avant la mise à jour, puis ressaisie : on ne la compte pas deux fois
    e.gainage = g.length === 1 && num(g[0].reps) === num(r[0].reps) ? r : g.concat(r); delete e.releves_jambes;
    if (l.prs && Array.isArray(l.prs[mid])) l.prs[mid] = l.prs[mid].filter(x => x !== "releves_jambes"); ch = true;
  }
  return ch;
}
