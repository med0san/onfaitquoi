/* =================================================================
   v86 : la séance d'hier, après minuit
   À minuit l'appli change de jour : la séance du soir n'était plus proposée nulle part (28 déc., 2 h 53).
   ================================================================= */
const yesterday = () => dKey(addDays(new Date(), -1));
const didOn = k => state.logs.some(l => l.date === k && l.entries && l.entries[state.me]);
// la séance prévue hier et pas notée, proposée de minuit à midi
function lateDay() {
  if (!isMe() || new Date().getHours() >= 12) return null;
  const k = yesterday(), m = meM(), sid = m && sessionFor(k, m.id);
  if (!sid || !SESSIONS[sid] || k < state.start || state.lateNo === k || didOn(k) || onVac(m, k) || isOff(m.id, k)) return null;
  if (!state.logs.some(l => l.entries && l.entries[m.id])) return null;   // tout nouveau : rien à rattraper
  return { k, sid };
}
function lateCard() {
  const L = lateDay(); if (!L || (state.draft && state.draft.date !== todayKey()) || draftHasData()) return "";
  const s = SESSIONS[L.sid], d = DAYS[fromKey(L.k).getDay()].toLowerCase(), night = new Date().getHours() < 5;
  return `<div class="card adapt late-c"><p><b>${night ? "🌙" : "☀️"} Ta séance de ${d} : ${esc(s.name)}</b></p><p class="small muted" style="margin-top:2px">${night ? `Il est passé minuit, mais elle comptera bien pour ${d}.` : `Tu l'as faite hier ? Elle comptera pour ${d}.`}</p>
    <button type="button" class="btn primary block" style="margin-top:12px" data-act="latequick" data-k="${L.k}">✅ Je l'ai faite</button>
    <div class="grid2" style="margin-top:8px"><button type="button" class="btn ghost sm" data-act="lateset" data-k="${L.k}">Noter mes séries</button><button type="button" class="btn ghost sm" data-act="lateno" data-k="${L.k}">Pas faite</button></div></div>`;
}
// séance d'un jour passé qu'on est en train de noter : pas de chrono, pas de « est à la salle »
const draftLate = () => !!(state.draft && state.draft.late && state.draft.date < todayKey() && state.draft.date >= dKey(addDays(new Date(), -7)));
function lateHead() {
  return `<div class="card adapt"><p><b>📝 Tu notes ta séance de ${esc(DAYS[fromKey(state.draft.date).getDay()].toLowerCase())}</b></p><p class="small muted" style="margin-top:2px">Remplis tes séries, puis touche « Terminer la séance » en bas.</p><button type="button" class="btn ghost sm" style="margin-top:10px" data-act="dropdraft">Annuler</button></div>`;
}
async function lateSet(k) {
  const sid = sessionFor(k, state.me); if (!sid || !SESSIONS[sid] || didOn(k)) { toast("Cette séance est déjà notée"); return; }
  if (!(await confirmDrop())) return;
  newDraft(sid, k); state.draft.late = 1; save(true); closeSheet(null); go("seance"); hardRender(); window.scrollTo(0, 0);
}
function v86Act(act, b) {
  switch (act) {
    case "latequick": quickSheet(b.dataset.k); return true;
    case "lateset": lateSet(b.dataset.k); return true;
    case "lateno": state.lateNo = b.dataset.k; save(true); softRender(); return true;
  }
  return false;
}

/* ---------- séance ouverte avant un changement du programme ----------
   Les séries sont rangées par numéro d'exercice. Quand Abdos est passée de 6 à 4 exercices (v83), les séances déjà
   ouvertes gardaient les numéros 5 et 6 : « Terminer la séance » plantait en silence. On garde maintenant la liste
   d'origine (draft.base) et on remet chaque série sur le bon exercice. */
const V83_AT = 1798387647000;
function draftBase(d) {
  if (Array.isArray(d.base)) return d.base;
  const cur = SESSIONS[d.sessionId].items.map(i => i[0]), old = { pushA: [6, "crunch_poulie"], pullA: [6, "releves_jambes"], pushB: [7, "ab_wheel"], pullB: [7, "crunch_poulie"], legsB: [7, "releves_jambes"] }[d.sessionId];
  if (old) return cur.map((x, i) => i === old[0] ? old[1] : x);
  if (d.sessionId === "absA") {
    const six = ["crunch_machine", "crunch_poulie", "releves_jambes", "ab_wheel", "gainage", "lombaires_mach"], far = Object.values(d.sets || {}).some(o => Object.keys(o).some(i => +i > 3)), farData = Object.values(d.sets || {}).some(o => Object.entries(o).some(([i, a]) => +i > 3 && setsUsed(a)));
    if (far && (farData || (d.startAt && d.startAt < V83_AT))) return six;
  }
  return cur;
}
const setsUsed = a => Array.isArray(a) && a.some(s => s && (s.done || s.reps || s.kg));
function draftFit() {
  const d = state.draft; if (!d || !SESSIONS[d.sessionId]) return;
  const cur = SESSIONS[d.sessionId].items.map(i => i[0]), base = draftBase(d), sets = {}, swaps = {}, rir = {}, more = d.more || {};
  const slot = i => { const j = cur.indexOf(base[i]); return j >= 0 ? j : i < cur.length && !base.includes(cur[i]) ? i : -1; };
  if (base.length === cur.length && base.every((x, i) => x === cur[i])) {
    // même programme : on retire juste les numéros qui n'existent plus
    Object.values(d.sets || {}).forEach(o => Object.keys(o).forEach(i => { if (+i >= cur.length) delete o[i]; })); d.base = cur; return;
  }
  for (const [mid, o] of Object.entries(d.sets || {})) for (const [i, a] of Object.entries(o)) {
    if (!setsUsed(a) || !base[i]) continue; const j = slot(+i), ex = (d.swaps || {})[i] || base[i];
    if (j >= 0 && !(sets[mid] || {})[j]) { (sets[mid] = sets[mid] || {})[j] = a; if (ex !== cur[j]) swaps[j] = ex; const r = d.rir && d.rir[mid] && d.rir[mid][i]; if (r != null) (rir[mid] = rir[mid] || {})[j] = r; }
    else ((more[mid] = more[mid] || {})[ex] = (more[mid][ex] || []).concat(a));
  }
  Object.entries(d.swaps || {}).forEach(([i, x]) => { const j = cur.indexOf(base[i]); if (j >= 0 && !swaps[j]) swaps[j] = x; });
  d.sets = sets; d.swaps = swaps; d.rir = rir; d.more = more; d.base = cur;
}
/* un bouton qui plante ne doit jamais rester muet */
let bugAt = 0;
function bugToast(e) { const m = String(e && (e.message || e) || ""); if (!m || /ResizeObserver|Script error|Load failed|Failed to fetch|NetworkError|aborted/i.test(m) || Date.now() - bugAt < 4000) return; bugAt = Date.now(); console.error(e); toast(canWrite() ? "😬 Petit bug. C'est noté, réessaie" : `😬 Bug : fais une capture pour ${leaderName()} (v${BUILD} · ${m.slice(0, 90)})`); }
