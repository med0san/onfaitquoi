/* =================================================================
   v81 : une séance maison copiée ne remplace plus une séance de salle sans prévenir
   (vu chez IPPO : la « Maison · Haut du corps » de Med, copiée avec « Je la fais »)
   ================================================================= */
// tout au poids du corps / sans machine ?
const homeEx = ex => { const L = (ex || []).filter(x => EX[x]); return L.length > 0 && L.every(x => EX[x].street || EX[x].k === "time"); };
// la séance de salle à faire : celle prévue aujourd'hui, sinon celle de mon programme faite il y a le plus longtemps
function gymSess(m) {
  const p = sessionFor(todayKey(), m.id); if (p && SESSIONS[p] && !homeEx(SESSIONS[p].items.map(i => i[0]))) return p;
  const last = {}; state.logs.forEach(l => { if (l.entries && l.entries[m.id]) last[l.sessionId] = l.date; });
  return [...new Set(rotFor(m))].filter(s => SESSIONS[s]).map((s, i) => [s, last[s] || "", i]).sort((a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2])[0][0];
}
// avant de copier : true = on copie, false = on s'arrête là
async function homeAsk(m, ex) {
  if (isStreet(meM()) || !homeEx(ex)) return true;
  const g = gymSess(meM()), v = await ask(`🏠 C'est une séance maison, sans machine. Tu es à la salle ?`, [{ label: `🏋️ Oui, je fais ${SESSIONS[g].name}`, value: "gym", cls: "primary" }, { label: `🏠 Non, je fais celle de ${m ? m.name : "mon pote"}`, value: "home" }, { label: "Annuler", value: null }]);
  if (v === "gym" && await confirmDrop()) { newDraft(g); state.extra = todayKey(); save(true); go("seance"); window.scrollTo(0, 0); toast(`🏋️ ${SESSIONS[g].name}, c'est parti`); }
  return v === "home";
}
// une seule fois : les séances maison déjà copiées par erreur par quelqu'un qui s'entraîne en salle
function homeFix() {
  const m = isMe() && meM(); if (!m || state.homeFix) return false; state.homeFix = 1;
  if (isStreet(m)) { save(true); return false; }
  const bad = (state.customSess || []).filter(c => c && /^Séance de /.test(c.name || "") && !c.p && homeEx(c.ex)).map(c => c.id), d = state.draft;
  if (!bad.length) { save(true); return false; }
  const cur = d && bad.includes(d.sessionId);
  if (cur && draftHasData()) { save(true); return false; }   // déjà commencée : on n'y touche pas
  state.customSess = state.customSess.filter(c => !bad.includes(c.id)); bad.forEach(id => { delete SESSIONS[id]; });
  if (!state.customSess.length) state.ownPlan = 0;
  if (cur) { state.draft = null; if (d.date === todayKey()) { newDraft(gymSess(m)); state.extra = todayKey(); } }
  save(true); schedulePush(800); return cur;
}
setTimeout(() => { try { if (homeFix()) { hardRender(); toast(`🏋️ ${SESSIONS[state.draft.sessionId].name} : ta séance de salle est de retour`); } } catch (e) {} }, 700);

/* ---------- séances sur mesure reconnues dès l'ouverture ----------
   Avant, l'appel était dans features.js : il échouait en silence (CS_MAX n'existe qu'à partir de v75.js). */
registerCustom(state.customSess, state.me);
// séance du jour introuvable (supprimée, copiée d'un autre téléphone…) : on repart sur le programme au lieu de planter
if (state.draft && !SESSIONS[state.draft.sessionId]) { state.draft = null; state.extra = null; }
