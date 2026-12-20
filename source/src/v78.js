/* =================================================================
   v78 : idée de Riri — une séance abdos à la place de Jambes B
   (option perso : m.absDay, synchronisée avec le profil)
   ================================================================= */
SESSIONS.absA = { name: "Abdos", short: "AB", focus: "Abdos, gainage, lombaires", items: [["crunch_machine", "main"], ["crunch_poulie", "acc"], ["releves_jambes", "acc"], ["ab_wheel", "acc"], ["gainage", "acc"], ["lombaires_mach", "acc"]] };
function absSwap(sid, mid) {
  if (sid !== "legsB") return sid;
  const m = member(mid || (state.me && state.me !== "all" ? state.me : ""));
  return m && m.absDay && !isStreet(m) ? "absA" : sid;
}
// la séance du jour suit tout de suite le réglage (si rien n'est encore noté)
function absReplan() {
  const d = state.draft, p = planned();
  if (d && d.date === todayKey() && !state.extra && !draftHasData() && p && SESSIONS[p] && d.sessionId !== p && (d.sessionId === "legsB" || d.sessionId === "absA")) { newDraft(p); save(true); }
}
document.addEventListener("change", e => { const t = e.target; if (t && t.dataset && t.dataset.in === "mf" && t.dataset.k === "absDay") setTimeout(() => { absReplan(); render(true); toast(t.checked ? "🔁 Jambes B remplacée par une séance abdos" : "🔁 Retour à 2 séances jambes"); }, 0); });
function absOffer(d) {
  const m = isMe() && member(state.me);
  if (!m || isStreet(m) || !d || d.date !== todayKey() || draftHasData() || state.extra) return "";
  if (d.sessionId === "legsB" && !m.absDay) return `<div class="card abs-o"><p class="small">🔁 Tu préfères <b>une seule séance jambes</b> par semaine ? Fais une <b>séance abdos</b> à la place de Jambes B.</p><button type="button" class="linkbtn" data-act="absset" data-v="1">Remplacer Jambes B par Abdos, chaque semaine</button></div>`;
  if (d.sessionId === "absA" && m.absDay) return `<div class="card abs-o"><p class="small">🔁 Séance abdos à la place de Jambes B (ton réglage).</p><button type="button" class="linkbtn" data-act="absset" data-v="0">Revenir à Jambes B</button></div>`;
  return "";
}
function v78Act(act, b) {
  if (act !== "absset") return false;
  const m = member(state.me); if (!m) return true;
  m.absDay = b.dataset.v === "1"; touch(m); profDirty(m); save(true); absReplan(); render(true);
  toast(m.absDay ? "🔁 Jambes B remplacée par une séance abdos (Moi › Modifier pour changer)" : "🔁 Retour à 2 séances jambes");
  return true;
}
