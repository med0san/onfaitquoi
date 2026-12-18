/* =================================================================
   ENSEMBLE : dispo ce soir, séance en duo, récap du dimanche,
   réactions Discord sur le fil de l'équipe.
   ================================================================= */

/* ---------- 🟢 Dispo ce soir ---------- */
const AVAIL = { yes: ["🟢", "Dispo ce soir"], maybe: ["🟡", "Peut-être"], no: ["🔴", "Pas ce soir"] };
function availOf(m) { const a = m && m.avail; return a && a.day === todayKey() && AVAIL[a.v] ? a.v : null; }
function availSet(v) {
  const me = member(state.me); if (!me) return;
  const cur = availOf(me); v = cur === v ? null : v;
  me.avail = v ? { v, day: todayKey(), at: Date.now() } : null; me.upd = Date.now(); save(); schedulePush(500);
  if (v === "yes" && !isInvisible(state.me)) publish({ k: "prof", n: `🟢 ${me.name} est dispo pour la salle ce soir` }).then(() => relayPush());
  else publish({ k: "prof" });
  toast(v ? `${AVAIL[v][0]} ${AVAIL[v][1]}` : "Statut retiré"); softRender();
}
function availRow() {
  const me = member(state.me), mine = availOf(me);
  const others = teamMembers().filter(m => m.id !== state.me && availOf(m));
  return `<div class="av-row"><span class="small">Ce soir :</span>${Object.entries(AVAIL).map(([k, [ic, n]]) => `<button type="button" class="chip-btn${mine === k ? " on" : ""}" data-act="avail" data-v="${k}" aria-pressed="${mine === k}">${ic} ${k === "yes" ? "Dispo" : n}</button>`).join("")}</div>
    ${others.length ? `<div class="av-list">${others.map(m => `<span class="av-p" data-act="prof" data-id="${esc(m.id)}" role="button">${AVAIL[availOf(m)][0]} ${esc(m.name)}</span>`).join("")}</div>` : ""}`;
}

/* ---------- 🤝 Séance en duo ---------- */
const DUO_TTL = 4 * 36e5;
function duoOn() { const d = state.duo; return d && d.with && member(d.with) && Date.now() - d.at < DUO_TTL ? d : null; }
let duoLive = [];
function duoInvite(mid) {
  const m = member(mid); if (!m) return;
  publish({ k: "duo", to: mid, a: "ask" }); toast(`🤝 Invitation envoyée à ${m.name}`);
}
function duoGot(d) {
  if (!d.from || !inRoster(d.from) || d.to !== state.me) return;
  const m = member(d.from); if (!m) return;
  if (d.a === "ask") {
    vib([60, 40, 60]);
    openSheet(`<div style="text-align:center">${avatar(m, true)}<h3 id="sheet-h" style="margin-top:10px">🤝 ${esc(m.name)} veut s'entraîner avec toi</h3><p class="small muted" style="margin-top:6px">Vous verrez les séries de l'autre en direct pendant la séance.</p></div>
      <div class="acts"><button type="button" class="btn primary" data-act="duoyes" data-id="${esc(m.id)}">C'est parti 💪</button><button type="button" class="btn ghost" data-act="duono" data-id="${esc(m.id)}">Pas cette fois</button></div>`);
  } else if (d.a === "ok") { state.duo = { with: d.from, at: Date.now() }; duoLive = []; save(true); toast(`🤝 ${m.name} est en duo avec toi !`); softRender(); }
  else if (d.a === "no") toast(`${m.name} ne peut pas cette fois`);
  else if (d.a === "stop") { if (state.duo && state.duo.with === d.from) { state.duo = null; save(true); toast(`${m.name} a arrêté le duo`); softRender(); } }
}
function duoSet(mid, exId, si, st) {
  const d = duoOn(); if (!d || mid !== state.me || !st || !st.done) return;
  publish({ k: "dset", to: d.with, ex: exId, s: si, kg: num(st.kg) || 0, reps: String(st.reps || "") });
}
function duoSetGot(d) {
  const du = duoOn(); if (!du || d.from !== du.with || d.to !== state.me || !EX[d.ex]) return;
  duoLive.unshift({ ex: d.ex, s: +d.s || 0, kg: +d.kg || 0, reps: String(d.reps || "").slice(0, 8), at: d.at || Date.now() }); duoLive = duoLive.slice(0, 12);
  const m = member(d.from), e = EX[d.ex];
  toast(`🤝 ${m.name} · ${e.n} série ${(+d.s || 0) + 1} : ${e.k === "time" ? d.reps + " s" : (d.kg ? fmt(d.kg) + " kg × " : "") + d.reps}`);
  if (tab === "seance") softRender();
}
function duoCard() {
  const d = duoOn(); if (!d) return "";
  const m = member(d.with), e = id => EX[id] || { n: id, k: "" };
  return `<div class="card duo"><div class="row between"><h3>🤝 En duo avec ${esc(m.name)}</h3><button type="button" class="swap" data-act="duostop">Arrêter</button></div>
    ${duoLive.length ? `<div class="duo-list">${duoLive.slice(0, 6).map(x => `<div class="duo-it"><span>${esc(e(x.ex).n)} · série ${x.s + 1}</span><b>${e(x.ex).k === "time" ? esc(x.reps) + " s" : (x.kg ? fmt(x.kg) + " kg × " : "") + esc(x.reps)}</b><small>${esc(chatTime(x.at))}</small></div>`).join("")}</div>`
      : `<p class="small muted" style="margin-top:6px">Ses séries s'afficheront ici en direct, et les tiennes chez lui.</p>`}</div>`;
}
function duoPick() {
  const others = teamMembers().filter(m => m.id !== state.me);
  openSheet(`<h3 id="sheet-h">🤝 S'entraîner avec qui ?</h3><p class="small muted" style="margin-top:4px">Il reçoit une invitation. Ensuite, vous voyez vos séries en direct.</p>
    <div class="att-opts" style="margin-top:10px">${others.map(m => `<button type="button" class="att-opt" data-act="duoask" data-id="${esc(m.id)}"><span>${avatar(m)}</span><b>${esc(m.name)}</b>${gymHere().some(x => x.m.id === m.id) ? `<small style="margin-left:auto" class="muted">📍 à la salle</small>` : availOf(m) ? `<small style="margin-left:auto">${AVAIL[availOf(m)][0]}</small>` : ""}</button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
}

/* ---------- 📊 Récap du dimanche ---------- */
let recap = null, recapAt = 0;
async function recapFetch() {
  if (!state.me || Date.now() - recapAt < 10 * 60000) return; recapAt = Date.now();
  try { const r = await fetch(OFQ_API + "recap/" + grpKey()); if (r.ok) { const j = await r.json(); const ch = JSON.stringify(j) !== JSON.stringify(recap); recap = j; if (ch && (tab !== "chat")) softRender(); } } catch (e) {}
}
function recapCard() {
  recapFetch();
  const r = recap; if (!r || !r.at || Date.now() - r.at > 40 * 36e5 || !r.rows) return "";
  const med = ["🥇", "🥈", "🥉"];
  return `<div class="card recap"><div class="row between"><h3>📊 Récap de la semaine</h3><span class="tag main">${r.tot} séance${r.tot > 1 ? "s" : ""}</span></div>
    <div class="recap-rows">${r.rows.map((x, i) => { const m = member(x.id) || { name: x.name, color: "#888" }; return `<div class="recap-r"><span class="recap-rk">${med[i] && x.n ? med[i] : "·"}</span>${avatar(m)}<b>${esc(m.name)}</b><span>${x.n} séance${x.n > 1 ? "s" : ""}${x.pr ? ` · ${x.pr} 🔥` : ""}</span></div>`; }).join("")}</div>
    ${r.defi ? `<p class="small" style="margin-top:10px">🏆 <b>${esc(r.defi.t)}</b> : ${r.defi.done.length ? `réussi par ${esc(r.defi.done.join(", "))} 🎉` : "personne n'a atteint l'objectif"}</p>` : ""}
    <p class="xs muted" style="margin-top:6px">Nouvelle semaine : tout repart à zéro 💪</p></div>`;
}

/* ---------- 💬 Réactions Discord sur le fil ---------- */
let discRx = {}, discRxAt = 0;
async function discRxFetch() {
  if (Date.now() - discRxAt < 120000) return; discRxAt = Date.now();
  try { const r = await fetch(OFQ_API + "feedrx/" + grpKey()); if (!r.ok) return; const j = await r.json(); const map = {}; (j.items || []).forEach(x => { map[x.t] = x.r; }); const ch = JSON.stringify(map) !== JSON.stringify(discRx); discRx = map; if (ch && (tab !== "chat")) softRender(); } catch (e) {}
}
function discRxHtml(text) {
  const r = discRx[text]; if (!r || !r.length) return "";
  return `<span class="f-rx" title="Réactions sur Discord">${r.slice(0, 4).map(x => `${/^:/.test(x.e) ? "⭐" : esc(x.e)}${x.n > 1 ? " " + x.n : ""}`).join(" ")}</span>`;
}

function socialAct(act, b) {
  if (act === "avail") { availSet(b.dataset.v); return true; }
  if (act === "duo") { duoPick(); return true; }
  if (act === "duoask") { closeSheet(null); duoInvite(b.dataset.id); return true; }
  if (act === "duoyes") { closeSheet(null); state.duo = { with: b.dataset.id, at: Date.now() }; duoLive = []; save(true); publish({ k: "duo", to: b.dataset.id, a: "ok" }); toast("🤝 Duo lancé !"); go("seance"); return true; }
  if (act === "duono") { closeSheet(null); publish({ k: "duo", to: b.dataset.id, a: "no" }); return true; }
  if (act === "duostop") { const d = state.duo; state.duo = null; save(true); if (d) publish({ k: "duo", to: d.with, a: "stop" }); softRender(); return true; }
  return false;
}
