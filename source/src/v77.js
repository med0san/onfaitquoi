/* =================================================================
   v77 : séances des potes à copier, supersets dans la séance sur mesure,
   défi d'équipe (tonnes + km), parrainage, course (records, allure),
   mode salle blindée. (machines : base.html, joker : streakWeeks, trophées : plus.js)
   ================================================================= */

/* ---------- 1. 📋 copier la séance d'un pote ---------- */
// rempli par registerCustom quand une sauvegarde d'un pote arrive
function potesCS() { return window.__potesCS || (window.__potesCS = {}); }
function potesList() {
  const out = [];
  for (const [o, list] of Object.entries(potesCS())) {
    if (o === state.me || !member(o) || !inRoster(o)) continue;
    (list || []).forEach(c => { if (c && SESSIONS[c.id]) out.push({ o, c }); });
  }
  return out.slice(0, 12);
}
function potesCSHTML() {
  const L = potesList(); if (!L.length) return "";
  return `<p class="lbl" style="margin-top:14px">Les séances des potes</p><div class="cs-mine">${L.map(({ o, c }) => `<div class="row between"><span><b>${esc(String(c.name || "Séance").slice(0, 30))}</b><small class="muted"> · ${homeEx(c.ex) ? "🏠 maison · " : ""}${esc(member(o).name)} · ${(c.ex || []).filter(id => EX[id]).length} exos</small></span><button type="button" class="swap" data-act="cscopy" data-o="${esc(o)}" data-id="${esc(c.id)}" aria-label="Copier ${esc(c.name)} de ${esc(member(o).name)}">📋 Copier</button></div>`).join("")}</div>`;
}
function csCopy(o, id) {
  const c = ((potesCS()[o]) || []).find(x => x && x.id === id); if (!c) { toast("Séance introuvable"); return; }
  const ex = (c.ex || []).filter(x => EX[x]).slice(0, CS_MAX); if (!ex.length) return;
  const p = {}; ex.forEach(x => { const q = csClean((c.p || {})[x], EX[x]); if (q) p[x] = q; });
  const ss = (Array.isArray(c.ss) ? c.ss : []).filter(i => Number.isInteger(i) && i >= 0 && i < ex.length - 1);
  const nid = "c_" + uid().slice(0, 10).toLowerCase().replace(/[^a-z0-9]/g, "x"), name = String(c.name || "Séance").slice(0, 22) + " (" + member(o).name.slice(0, 6) + ")";
  state.customSess = (state.customSess || []).concat({ id: nid, name, ex, p, ss });
  registerCustom(state.customSess, state.me); save(true); schedulePush(500);
  toast(`📋 « ${name} » ajoutée à tes séances`); hardRender();
}

/* ---------- 2. 🔗 supersets dans la séance sur mesure ---------- */
function csSSOf(c) { return (Array.isArray(c.ss) ? c.ss : []).filter(i => Number.isInteger(i) && i >= 0 && i < (c.ex || []).length - 1); }

/* ---------- 3. 🤝 parrainage ---------- */
function refCard(m) {
  if (!m || m.id !== state.me) return "";
  const r = m.ref && member(m.ref), kids = state.members.filter(x => x.ref === m.id && inRoster(x.id));
  const others = teamMembers().filter(x => x.id !== m.id);
  if (!others.length) return "";
  return `<div class="card" id="ref-card"><h3>🤝 Parrainage</h3>
    <p class="small muted" style="margin-top:4px">${r ? `Tu es venu grâce à <b style="color:var(--ink)">${esc(r.name)}</b>.` : "Qui t'a fait venir dans le groupe ? Vous gagnez un trophée tous les deux."}${kids.length ? ` Tu as fait venir <b style="color:var(--ink)">${kids.map(k => esc(k.name)).join(", ")}</b> 🤝` : ""}</p>
    <button type="button" class="btn ${r ? "ghost" : "primary"} sm" style="margin-top:10px" data-act="refpick">${r ? "Changer" : "Choisir mon parrain"}</button></div>`;
}
async function refPick() {
  const me = member(state.me); if (!me) return;
  const v = await ask("Qui t'a fait venir ?", teamMembers().filter(x => x.id !== me.id).map(x => ({ label: x.name, value: x.id, cls: x.id === me.ref ? "primary" : "ghost" })).concat([{ label: "Personne, j'étais là avant", value: "__none" }, { label: "Annuler", value: null }]));
  state.refAsked = 1; save(true);
  if (!v) return;
  if (v === "__none") { if (me.ref) profTouch({ ref: "" }); hardRender(); return; }
  if (v === me.ref) return;
  profTouch({ ref: v });
  if (!me.invisible) publish({ k: "evt", n: `🤝 ${me.name} est venu grâce à ${member(v).name}` }).then(() => relayPush()).catch(() => {});
  try { checkTrophies(state.me); } catch (e) {}
  hardRender();
}
// nouveau dans le groupe (pas encore de séance) : petite carte dans Équipe, jusqu'à ce qu'il réponde ou la ferme
function refNudge() {
  const me = isMe() && member(state.me);
  if (!me || me.ref || state.refAsked || teamMembers().length < 2 || state.logs.some(l => l.entries && l.entries[me.id])) return "";
  return `<div class="card" id="ref-nudge"><div class="row between"><h3>🤝 Qui t'a fait venir ?</h3><button type="button" class="swap" data-act="refno" aria-label="Fermer">✕</button></div>
    <p class="small muted" style="margin-top:4px">Dis-le et vous gagnez un trophée tous les deux.</p><button type="button" class="btn primary sm" style="margin-top:10px" data-act="refpick">Choisir</button></div>`;
}
/* ---------- 4. 🏃 course : records 5 / 10 km, allure ---------- */
function runRecord(rs, km) {
  let best = null;
  rs.forEach(r => { if (r.walk || r.km < km || !(r.s > 0)) return; const p = r.be && r.be[km] ? r.be[km] / km : r.s / r.km; if (!best || p < best.p) best = { p, r }; });
  return best;
}
function runStatsCard(m) {
  const all = allRuns(m.id), rs = all.filter(r => !r.walk);
  if (!all.length) return "";
  const mon = monday(new Date()), wk = all.filter(r => r.d >= dKey(mon)).reduce((a, r) => a + r.km, 0);
  const longest = rs.reduce((a, r) => Math.max(a, r.km), 0), r5 = runRecord(rs, 5), r10 = runRecord(rs, 10);
  const timed = rs.filter(r => r.s > 0).slice(-12), pts = timed.map(r => r.s / r.km / 60);
  const pm = p => `${Math.floor(p)}:${pad(Math.round((p % 1) * 60) % 60)}`;
  const rec = (b, km) => b ? `<b>${fmtDur(b.p * km)}</b><small class="muted">${pm(b.p / 60)} /km · ${esc(shortDate(b.r.d))}</small>` : `<b>—</b><small class="muted">fais ${km} km d'un coup</small>`;
  let chart = "";
  if (pts.length >= 2) {
    const W = 300, H = 90, lo = Math.min(...pts), hi = Math.max(...pts), span = Math.max(.5, hi - lo), X = i => 10 + i * (W - 20) / (pts.length - 1), Y = p => 12 + (p - lo) / span * (H - 26);
    const line = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(" "), li = pts.length - 1;
    chart = `<svg class="run-pace" viewBox="0 0 ${W} ${H}" role="img" aria-label="Allure des ${pts.length} dernières courses, de ${pm(pts[0])} à ${pm(pts[li])} par km">
      <text x="10" y="9" class="rp-t">plus rapide ↑</text><polyline points="${line}" fill="none" stroke="var(--lime)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p).toFixed(1)}" r="${i === li ? 4 : 2.5}" fill="${i === li ? "var(--lime)" : "var(--bg, #0b0b0b)"}" stroke="var(--lime)" stroke-width="1.5"/>`).join("")}
      <text x="${X(li).toFixed(1)}" y="${Math.min(H - 2, Y(pts[li]) + 16).toFixed(1)}" text-anchor="end" class="rp-v">${pm(pts[li])} /km</text></svg>`;
  }
  const walks = all.filter(r => r.walk).length;
  return `<h2>Course et tapis</h2><div class="card" id="run-stats">
    <div class="grid2"><div class="tile"><div class="v">${fmt(wk)}<small>km</small></div><div class="k">cette semaine</div></div><div class="tile"><div class="v">${fmt(longest)}<small>km</small></div><div class="k">plus longue course</div></div></div>
    <div class="run-rec"><div><span class="xs muted">⚡ Record 5 km</span>${rec(r5, 5)}</div><div><span class="xs muted">⚡ Record 10 km</span>${rec(r10, 10)}</div></div>
    ${chart ? `<p class="lbl" style="margin-top:12px">Ton allure (min par km)</p>${chart}` : ""}
    <p class="xs dim" style="margin-top:6px">Compte « Cardio » (tapis, course dehors), tes courses notées et ta montre. Record = ta meilleure allure sur une sortie d'au moins 5 ou 10 km. Au-dessus de 10 min/km, c'est de la marche${walks ? ` (${walks} sortie${walks > 1 ? "s" : ""})` : ""} : elle compte pour 🚶 Marcheur, pas pour les trophées de course.</p></div>`;
}

/* ---------- 5. 🥵 mode salle blindée ---------- */
let crowdT = 0;
function crowdNow() {
  if (!gData.crowd && isMe() && Date.now() - crowdT > 60000) { crowdT = Date.now(); gApi("crowd").then(j => { if (j) { gData.crowd = j; gAt.crowd = Date.now(); if (tab === "seance") softRender(); } }).catch(() => {}); }
  const n = gData.crowd && gData.crowd.now; return n && n.lv === 2 && Date.now() - n.at < 90 * 60000 ? n : null;
}
const csMachine = e => e && ["mach", "cable", "assist"].includes(e.k);
function crowdAlt(d, i, used) {
  const cur = EX[slotEx(d, i)]; if (!csMachine(cur)) return null;
  return (GROUPS[cur.g] || []).find(x => !used.includes(x) && EX[x] && !EX[x].street && !hurtBad(x) && ["db", "bar", "ez", "bw"].includes(EX[x].k)) || null;
}
function crowdTodo(d) {
  const s = d && SESSIONS[d.sessionId]; if (!s) return [];
  const used = s.items.map((_, j) => slotEx(d, j)), out = [];
  s.items.forEach((_, i) => { const hasData = Object.values(d.sets || {}).some(x => x && x[i] && x[i].some(st => st && (st.done || st.kg || st.reps))); if (hasData) return; const a = crowdAlt(d, i, used); if (a) { out.push([i, a]); used.push(a); } });
  return out;
}
function crowdBanner(d) {
  if (!d || d.date !== todayKey() || !isMe()) return "";
  if (d.crowdSw && d.crowdSw.length) return `<div class="card crowd-b"><p class="small">🥵 Version salle blindée : <b>${d.crowdSw.length} machine${d.crowdSw.length > 1 ? "s" : ""}</b> remplacée${d.crowdSw.length > 1 ? "s" : ""} par des haltères ou la barre.</p><button type="button" class="linkbtn" data-act="crowdundo">Remettre les machines</button></div>`;
  const n = crowdNow(); if (!n) return "";
  const todo = crowdTodo(d); if (!todo.length) return "";
  return `<div class="card warn crowd-b"><h3>🥵 La salle est blindée</h3><p class="small muted" style="margin-top:4px">Signalé par ${esc((member(n.by) || {}).name || "un pote")} ${(t => /^\d/.test(t) ? "il y a " + t : t)(relTime(n.at))}. ${todo.length} machine${todo.length > 1 ? "s" : ""} de ta séance ${todo.length > 1 ? "ont" : "a"} une version haltères ou barre.</p>
    <button type="button" class="btn primary sm" style="margin-top:10px" data-act="crowdgo">Passer en version sans machines</button></div>`;
}
function crowdGo() {
  const d = state.draft, todo = crowdTodo(d); if (!todo.length) { toast("Rien à remplacer"); return; }
  d.crowdSw = []; todo.forEach(([i, a]) => { d.crowdSw.push([i, d.swaps[i] || null]); d.swaps[i] = a; for (const mid of Object.keys(d.sets || {})) if (d.sets[mid]) delete d.sets[mid][i]; });
  save(); render(true); toast(`🥵 ${todo.length} machine${todo.length > 1 ? "s" : ""} remplacée${todo.length > 1 ? "s" : ""}`);
}
function crowdUndo() {
  const d = state.draft; if (!d || !d.crowdSw) return;
  d.crowdSw.forEach(([i, old]) => { if (old) d.swaps[i] = old; else delete d.swaps[i]; for (const mid of Object.keys(d.sets || {})) if (d.sets[mid] && !(d.sets[mid][i] || []).some(st => st && st.done)) delete d.sets[mid][i]; });
  d.crowdSw = null; save(); render(true); toast("Machines remises");
}

/* ---------- 6. 🤝 défi d'équipe : tonnes + km ---------- */
function teamKm() {
  const mon = dKey(monday(new Date())), pm = dKey(addDays(monday(new Date()), -7));
  let a = 0, b = 0;
  teamMembers().forEach(m => allRuns(m.id).concat(((m.cardio || [])).filter(c => c && c.t !== "tapis" && c.t !== "course" && +c.km > 0).map(c => ({ d: c.d, km: +c.km }))).forEach(r => { if (r.d >= mon) a += r.km; else if (r.d >= pm) b += r.km; }));
  return { a, b, goal: Math.max(20, Math.round(b * 1.05 / 5) * 5) };
}
function teamChallengeCard() {
  const ch = teamChallenge(), km = teamKm(), pc = Math.min(100, Math.round(ch.tThis / ch.goal * 100)), pk = Math.min(100, Math.round(km.a / km.goal * 100));
  const done = pc >= 100 && pk >= 100;
  return `<div class="card vio" id="team-ch"><div class="row between"><h3>🤝 Défi d'équipe de la semaine</h3><span class="tag vio">${done ? "✅ réussi" : Math.round((pc + pk) / 2) + " %"}</span></div>
    <p class="small muted" style="margin-top:4px">Ensemble d'ici dimanche : <b style="color:var(--ink)">${fmt(ch.goal / 1000)} t</b> soulevées et <b style="color:var(--ink)">${fmt(km.goal)} km</b> de cardio (+5 % sur la semaine dernière).</p>
    <div class="row between" style="margin-top:10px"><span class="xs">🏋️ ${fmt(ch.tThis / 1000)} / ${fmt(ch.goal / 1000)} t</span><span class="xs muted">${pc} %</span></div>
    <div class="bar" style="margin-top:4px;height:10px"><i style="width:${pc}%;background:linear-gradient(90deg,var(--violet),var(--lime))"></i></div>
    <div class="row between" style="margin-top:8px"><span class="xs">🏃 ${fmt(Math.round(km.a * 10) / 10)} / ${fmt(km.goal)} km</span><span class="xs muted">${pk} %</span></div>
    <div class="bar" style="margin-top:4px;height:10px"><i style="width:${pk}%;background:linear-gradient(90deg,var(--violet),#8fd3ff)"></i></div>
    <p class="xs muted" style="margin-top:8px">${ch.prs} record${ch.prs > 1 ? "s" : ""} · ${ch.att}/${ch.attGoal} présences · résultat sur Discord dimanche soir</p></div>`;
}

/* ---------- actions ---------- */
function v77Act(act, b) {
  switch (act) {
    case "cscopy": csCopy(b.dataset.o, b.dataset.id); return true;
    case "refpick": refPick(); return true;
    case "refno": state.refAsked = 1; save(true); hardRender(); return true;
    case "crowdgo": crowdGo(); return true;
    case "crowdundo": crowdUndo(); return true;
  }
  return false;
}
