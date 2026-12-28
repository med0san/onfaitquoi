/* =================================================================
   v82 : plusieurs séances ratées → une seule séance « tout-en-un »
   state.mix = { d, sids, full, items } : la séance fabriquée, retrouvée à la réouverture
   ================================================================= */
const MIX_MAX = 180;   // au-delà de 3 h, on ne propose pas « vraiment tout »
// séances prévues et pas faites sur les 7 derniers jours (dans l'ordre), sauf vacances et séances déjà rattrapées
function skipped() {
  const m = isMe() && meM(); if (!m) return [];
  const mine = state.logs.filter(l => l.entries && l.entries[m.id]); if (!mine.length) return [];   // nouveau : rien à rattraper
  const first = mine.reduce((a, l) => l.date < a ? l.date : a, "9"), tk = todayKey(), out = [];
  for (let i = 7; i >= 1; i--) {
    const k = dKey(addDays(new Date(), -i)); if (k < state.start || k < first || onVac(m, k)) continue;
    const sid = sessionFor(k, m.id); if (!sid || !SESSIONS[sid] || out.some(x => x.sid === sid)) continue;
    if (mine.some(l => l.date === k) || mine.some(l => l.date > k && l.date <= tk && (l.sessionId === sid || (l.cov || []).includes(sid)))) continue;
    out.push({ sid, k });
  }
  return out;
}
// ce qu'on met dans le tout-en-un : les ratées + celle d'aujourd'hui
function mixSids() { const L = skipped().map(x => x.sid), t = planned(); return t && SESSIONS[t] && t !== "mix" && !L.includes(t) ? L.concat(t) : L; }
function mixBuild(sids, full) {
  const m = meM(), S = sids.map(sid => SESSIONS[sid].items.filter(it => !it[2] || it[2] === m.goal).map(it => ({ sid, it, id: resolveEx(it[0], m.id), main: it[1] === "main" })).filter(x => EX[x.id]));
  const out = [], ids = new Set(), g = {}, want = Math.min(10, Math.max(sids.length + 4, 7));
  const take = x => { ids.add(x.id); g[EX[x.id].g] = 1; out.push(x); };
  if (full) { S.flat().forEach(x => { if (!ids.has(x.id)) take(x); }); }
  else {
    // 1) le premier gros mouvement de chaque séance, 2) à tour de rôle, un geste différent à chaque fois
    S.forEach(L => { const x = L.find(x => x.main && !ids.has(x.id)) || L.find(x => !ids.has(x.id)); if (x) take(x); });
    const S2 = S.filter(L => !L.length || L[0].sid !== "absA").concat(S.filter(L => L.length && L[0].sid === "absA"));   // les abdos se servent en dernier
    for (let r = 0; r < 12 && out.length < want; r++) for (const L of S2) { if (out.length >= want) break; const x = L.find(x => !ids.has(x.id) && !g[EX[x.id].g]); if (x) take(x); }
    for (let r = 0; r < 12 && out.length < want; r++) for (const L of S2) { if (out.length >= want) break; const x = L.find(x => !ids.has(x.id)); if (x) take(x); }
  }
  // gros mouvements d'abord, en alternant les séances (haut, dos, jambes…), abdos à la fin
  const rank = {}, key = x => { const c = x.main ? 0 : EX[x.id].g === "abs" || EX[x.id].k === "time" ? 2 : 1, k = c + x.sid; rank[k] = (rank[k] || 0) + 1; return [c, rank[k], sids.indexOf(x.sid)]; };
  const L = out.map(x => [key(x), x]).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1] || a[0][2] - b[0][2]).map(x => x[1]), seen = new Set();
  const items = L.map(x => { const lead = x.main && (full || !seen.has(x.sid)); if (x.main) seen.add(x.sid); const own = x.it[3] ? Object.assign({}, x.it[3]) : null;
    if (!full) { const n = lead ? 3 : 2; return [x.it[0], lead ? "main" : "acc", undefined, own ? Object.assign(own, { s: Math.min(own.s, n) }) : { soft: 1, s: n }]; }
    return own ? [x.it[0], x.it[1], undefined, own] : [x.it[0], x.it[1]]; });
  return { sids, full: full ? 1 : 0, items, from: L.map(x => x.sid) };
}
function mixMins(x) { const m = meM(); return Math.round((x.items.reduce((a, it) => { const e = EX[resolveEx(it[0], m.id)], t = tgt(m, it[1], e, it[3]); return a + t.sets * (45 + t.rest) + 60; }, 0) / 60 + 8) / 5) * 5; }
const mixTime = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? " " + pad(n % 60) : ""}`;
const mixNames = sids => { const L = sids.map(s => SESSIONS[s].name); return L.length > 1 ? L.slice(0, -1).join(", ") + " et " + L[L.length - 1] : L[0] || ""; };
function mixRegister() {
  const x = state.mix; delete SESSIONS.mix;
  if (!x || !Array.isArray(x.items) || !Array.isArray(x.sids)) return;
  if (x.d !== todayKey() && !(state.draft && state.draft.sessionId === "mix")) { state.mix = null; return; }
  const items = x.items.filter(it => it && EX[it[0]]).map(it => it[3] ? [it[0], it[1], undefined, it[3]] : [it[0], it[1]]); if (!items.length) return;
  SESSIONS.mix = { name: "Tout-en-un", short: "＋", focus: x.sids.filter(s => SESSIONS[s]).map(s => SESSIONS[s].name).join(" + "), items, mix: 1, mins: x.mins };
}
function mixCard() {
  if (!isMe() || doneToday() || state.adaptSkip === todayKey() || draftHasData() || (state.draft && state.draft.date !== todayKey())) return "";
  if (state.draft && state.draft.sessionId === "mix") return "";
  const L = skipped(); if (L.length < 2) return "";
  return `<div class="card adapt mix-c"><p><b>🔁 ${L.length} séances ratées</b></p><p class="small muted" style="margin-top:2px">${esc(mixNames(L.map(x => x.sid)))}. On rattrape tout en une seule fois ?</p>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary sm" data-act="mix">Oui, tout en une</button><button type="button" class="btn ghost sm" data-act="adaptno">Non merci</button></div></div>`;
}
function mixSheet() {
  const sids = mixSids(), L = skipped(), a = mixBuild(sids, 0), b = mixBuild(sids, 1), ta = mixMins(a), tb = mixMins(b), m = meM(), td = planned(), more = b.items.length > a.items.length;
  const last = state.logs.filter(l => l.entries && l.entries[m.id]).reduce((x, l) => l.date > x ? l.date : x, ""), gap = last ? Math.round((fromKey(todayKey()) - fromKey(last)) / 864e5) : 0;
  const list = x => x.sids.map(s => { const e = x.items.map((it, i) => x.from[i] === s ? EX[resolveEx(it[0], m.id)].n : null).filter(Boolean); return e.length ? `<div class="mx-l"><b>${esc(SESSIONS[s].name)}${s === td ? ` <small>aujourd'hui</small>` : ""}</b><span>${e.map(esc).join(", ")}</span></div>` : ""; }).join("");
  const opt = (x, t, v, title, txt) => `<div class="mx"><div class="row between"><b>${title}</b><span class="tag">≈ ${mixTime(t)}</span></div><p class="xs muted" style="margin-top:2px">${txt}</p>${list(x)}<button type="button" class="btn ${v ? "ghost" : "primary"} block sm" style="margin-top:12px" data-act="mixgo" data-v="${v}">${v ? "Faire vraiment tout" : "Faire l'essentiel"}</button></div>`;
  return `<p class="eyebrow">Rattrapage</p><h3 id="sheet-h" style="margin-top:6px">🔁 Tout en une séance</h3>
    ${opt(a, ta, 0, `L'essentiel · ${a.items.length} exos`, "Les gros mouvements de chaque séance, avec moins de séries. C'est celle que je te conseille.")}
    ${more && tb <= MIX_MAX ? opt(b, tb, 1, `Vraiment tout · ${b.items.length} exos`, "Tous les exercices, sans les doublons. C'est long : si tu fatigues, arrête-toi après les gros mouvements.") : more ? `<p class="xs muted" style="margin-top:12px">Tout faire d'un coup prendrait environ ${mixTime(tb)} : trop long pour bien travailler. L'essentiel suffit.</p>` : ""}
    ${gap >= 8 ? `<p class="hurt-w">Ta dernière séance date d'il y a ${gap} jours : reprends un peu plus léger que d'habitude, sinon les courbatures seront violentes.</p>` : ""}
    <p class="lbl" style="margin-top:16px">Ou une seule</p><div class="chr-pre" style="justify-content:flex-start">${L.map(x => `<button type="button" data-act="adapt" data-v="${esc(x.sid)}">${esc(SESSIONS[x.sid].name)}</button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
async function mixGo(full) {
  const sids = mixSids(); if (!sids.length || !(await confirmDrop())) return;
  const x = mixBuild(sids, full); state.mix = { d: todayKey(), sids, full: x.full, items: x.items, mins: mixMins(x) };
  state.draft = null; mixRegister(); newDraft("mix"); state.extra = todayKey(); save(true); closeSheet(null); go("seance"); hardRender(); window.scrollTo(0, 0);
  toast(`🔁 C'est parti : ${sids.length} séances en une`);
}
function v82Act(act, b) {
  switch (act) {
    case "mix": openSheet(mixSheet()); return true;
    case "mixgo": mixGo(b.dataset.v === "1"); return true;
  }
  return false;
}

/* ---------- séances sur mesure reconnues dès l'ouverture ----------
   Avant, l'appel était dans features.js : il échouait en silence (CS_MAX n'existe qu'à partir de v75.js). */
registerCustom(state.customSess, state.me);
mixRegister();
try { draftFit(); } catch (e) { console.error(e); }
try { if (state.logs.filter(fixGainage).length) { save(true); schedulePush(1500); } } catch (e) { console.error(e); }
// séance du jour introuvable (supprimée, copiée d'un autre téléphone…) : on repart sur le programme au lieu de planter
if (state.draft && !SESSIONS[state.draft.sessionId]) { state.draft = null; state.extra = null; }
// la course GPS (v84) a été retirée : on arrête un enregistrement resté actif et on efface ses restes sur ce téléphone
setTimeout(() => {
  try { if (NATIVE && typeof NATIVE.runStop === "function") { const s = JSON.parse(NATIVE.runStatus() || "{}"); if (s.on || s.alive) NATIVE.runStop(); if (s.on || s.alive || s.bytes) NATIVE.runClear(); } } catch (e) {}
  if (state.gpsOff) return;
  try { indexedDB.deleteDatabase("ofq-runs"); } catch (e) {}
  ["runCfg", "runBatt", "segDone"].forEach(k => delete state[k]); state.gpsOff = 1; save(true);
}, 1500);
