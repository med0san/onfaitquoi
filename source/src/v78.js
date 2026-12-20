/* =================================================================
   v78 : idée de Riri — une séance abdos à la place de Jambes B
   v79 : c'est le programme de tout le monde ; m.absDay === false = garder Jambes B
   ================================================================= */
SESSIONS.absA = { name: "Abdos", short: "AB", focus: "Abdos, gainage, lombaires", items: [["crunch_machine", "main"], ["crunch_poulie", "acc"], ["releves_jambes", "acc"], ["ab_wheel", "acc"], ["gainage", "acc"], ["lombaires_mach", "acc"]] };
function absSwap(sid, mid) {
  if (sid !== "legsB") return sid;
  const m = member(mid || (state.me && state.me !== "all" ? state.me : ""));
  if (m && isStreet(m)) return sid;
  return m && m.absDay === false ? sid : "absA";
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
  if (d.sessionId === "legsB" && m.absDay === false) return `<div class="card abs-o"><p class="small">🔁 Tu as gardé <b>Jambes B</b>. Le programme du groupe fait une <b>séance abdos</b> à la place.</p><button type="button" class="linkbtn" data-act="absset" data-v="1">Passer à la séance Abdos</button></div>`;
  if (d.sessionId === "absA" && m.absDay !== false) return `<div class="card abs-o"><p class="small">🔁 Nouveau : <b>séance Abdos</b> à la place de Jambes B (une seule séance jambes par semaine).</p><button type="button" class="linkbtn" data-act="absset" data-v="0">Garder Jambes B pour moi</button></div>`;
  return "";
}
function v78Act(act, b) {
  if (act !== "absset") return false;
  const m = member(state.me); if (!m) return true;
  m.absDay = b.dataset.v === "1"; touch(m); profDirty(m); save(true); absReplan(); render(true);
  toast(m.absDay ? "🔁 Séance Abdos à la place de Jambes B" : "🔁 Tu gardes Jambes B (Moi › Modifier pour changer)");
  return true;
}
// au lancement : la séance du jour (vide) suit le nouveau programme
setTimeout(() => { try { absReplan(); if (tab === "seance") render(true); } catch (e) {} }, 1500);
