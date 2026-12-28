/* =================================================================
   NOUVEAUTÉS : niveaux/XP, max estimé, échauffement guidé, repos par
   exercice, séances perso, cardio, programme qui s'adapte, courbes,
   eau, photos de progression, rappels perso, covoiturage, playlist,
   sondage d'heure, story de la semaine, widget Android.
   ================================================================= */

/* ---------- ⭐ Niveaux et XP ---------- */
const LEVELS = [["🌱", "Débutant"], ["💪", "Régulier"], ["🔥", "Motivé"], ["🦾", "Costaud"], ["⚙️", "Machine"], ["🐺", "Bête"], ["🗿", "Titan"], ["👑", "Légende"], ["🐐", "GOAT"]];
const xpNeed = n => Math.round(400 * Math.pow(n, 1.7));   // XP total pour atteindre le niveau n+1
function xpOf(mid) {
  const ls = state.logs.filter(l => l.entries && l.entries[mid]);
  const days = new Set(ls.map(l => l.date)).size, prs = ls.reduce((a, l) => a + (((l.prs || {})[mid] || []).length), 0);
  const m = member(mid), cardio = ((m && m.cardio) || []).length, st = streakWeeks(mid);
  return (days + preOf(mid)) * 100 + prs * 40 + cardio * 40 + st * 30 + (((defi && defi.defi && defi.defi.prog) || {})[mid] >= ((defi && defi.defi && defi.defi.goal) || Infinity) ? 150 : 0);
}
function levelOf(mid) {
  const xp = xpOf(mid); let n = 1; while (xpNeed(n) <= xp && n < 60) n++;
  const lo = n === 1 ? 0 : xpNeed(n - 1), hi = xpNeed(n), L = LEVELS[Math.min(LEVELS.length - 1, n - 1)];
  return { n, xp, next: hi, p: Math.max(0, Math.min(1, (xp - lo) / (hi - lo))), ic: L[0], name: L[1] };
}
function xpBoard() {
  const rows = teamMembers().map(m => ({ m, l: levelOf(m.id) })).sort((a, b) => b.l.xp - a.l.xp);
  if (!rows.length) return "";
  return `<div class="card"><h3>⭐ Niveaux</h3><p class="xs muted" style="margin-top:2px">Séance +100 XP · record +40 · cardio +40</p>
    <div class="xp-rows">${rows.map(x => `<div class="xp-r" data-act="prof" data-id="${esc(x.m.id)}" role="button">${avatar(x.m)}<div class="xp-mid"><div class="row between"><b>${esc(x.m.name)}</b><small>${x.l.ic} Niv. ${x.l.n} · ${esc(x.l.name)}</small></div><div class="defi-bar"><i style="width:${(x.l.p * 100).toFixed(0)}%;background:${esc(x.m.color || "var(--lime)")}"></i></div></div></div>`).join("")}</div></div>`;
}

/* ---------- 📈 Max estimé (1RM) ---------- */
const epley = (kg, r) => r <= 1 ? kg : kg * (1 + r / 30);
function bestOf(mid, exId) {
  let best = null;
  for (const l of state.logs) { const sets = l.entries && l.entries[mid] && l.entries[mid][exId]; if (!Array.isArray(sets)) continue;
    for (const s of sets) { const kg = num(s && s.kg), r = num(s && s.reps); if (!(kg > 0) || !(r > 0) || r > 20) continue; const e = epley(kg, r); if (!best || e > best.e) best = { kg, r, e, d: l.date }; } }
  return best;
}
function ormSheet(exId) {
  const mid = state.me, done = {};
  for (const l of state.logs) { const e = l.entries && l.entries[mid]; if (e) for (const id of Object.keys(e)) if (EX[id] && EX[id].k !== "time" && EX[id].k !== "bw") done[id] = 1; }
  const ids = Object.keys(done).sort((a, b) => EX[a].n.localeCompare(EX[b].n));
  exId = exId && done[exId] ? exId : ids[0];
  const b = exId ? bestOf(mid, exId) : null, r25 = x => Math.round(x / 2.5) * 2.5;
  return `<p class="eyebrow">Outil</p><h3 id="sheet-h" style="margin-top:6px">📈 Mon max estimé</h3>
    ${ids.length ? `<select class="input" id="orm-ex" style="margin-top:12px" aria-label="Exercice">${ids.map(id => `<option value="${esc(id)}"${id === exId ? " selected" : ""}>${esc(EX[id].n)}</option>`).join("")}</select>` : `<p class="small muted" style="margin-top:10px">Note quelques séances avec des charges : ton max apparaîtra ici.</p>`}
    ${b ? `<div class="orm-big"><b>${fmt(r25(b.e))}<small> kg</small></b><span>max estimé sur 1 répétition</span><small class="muted">d'après ${fmt(b.kg)} kg × ${b.r} le ${esc(shortDate(b.d))}</small></div>
      <div class="orm-tab">${[95, 90, 85, 80, 75, 70, 60, 50].map(p => `<div><b>${p} %</b><span>${fmt(r25(b.e * p / 100))} kg</span><small>${p >= 90 ? "1-3 reps" : p >= 80 ? "4-6 reps" : p >= 70 ? "8-10 reps" : "échauffement"}</small></div>`).join("")}</div>` : ""}
    <p class="lbl" style="margin-top:14px">Ou calcule à partir d'une série</p>
    <div class="row" style="gap:8px"><div class="field" style="flex:1"><input id="orm-kg" inputmode="decimal" placeholder="80"><span>kg</span></div><div class="field" style="flex:1"><input id="orm-r" inputmode="numeric" placeholder="6"><span>reps</span></div></div>
    <p class="small" id="orm-out" style="margin-top:8px"></p>
    <p class="xs dim" style="margin-top:8px">Formule d'Epley : c'est une estimation, ne tente pas ton max sans pareur.</p>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
document.addEventListener("change", e => { if (e.target && e.target.id === "orm-ex") openSheet(ormSheet(e.target.value)); });
document.addEventListener("input", e => { if (e.target && (e.target.id === "orm-kg" || e.target.id === "orm-r")) { const kg = num($("#orm-kg").value), r = num($("#orm-r").value), o = $("#orm-out"); if (o) o.innerHTML = kg > 0 && r > 0 && r <= 20 ? `Max estimé : <b>${fmt(Math.round(epley(kg, r) / 2.5) * 2.5)} kg</b>` : ""; } });

/* ---------- 🔥 Échauffement guidé ---------- */
const WARMUP = [["Vélo ou rameur, tranquille", 180], ["Rotations des épaules (avant/arrière)", 40], ["Moulinets des bras", 30], ["Rotations du bassin", 30], ["Squats au poids du corps", 40], ["Fentes alternées", 40], ["Pompes lentes", 30], ["Gainage", 30]];
let wu = null;
function wuOpen() {
  wu = { i: 0, left: WARMUP[0][1], run: false, iv: 0 };
  let el = document.getElementById("wu-ov");
  if (!el) { el = document.createElement("div"); el.id = "wu-ov"; el.className = "chrono-ov"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Échauffement guidé"); document.body.appendChild(el); el.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b) { e.preventDefault(); wuAct(b.dataset.act); } }); }
  el.classList.add("on"); wuDraw();
}
function wuDraw() {
  const el = document.getElementById("wu-ov"); if (!el || !wu) return;
  const [name, dur] = WARMUP[wu.i], tot = WARMUP.reduce((a, x) => a + x[1], 0), done = WARMUP.slice(0, wu.i).reduce((a, x) => a + x[1], 0) + (dur - wu.left);
  el.innerHTML = `<div class="chr-top"><button type="button" class="chr-x" data-act="wux" aria-label="Fermer">✕</button><b>Échauffement · ${wu.i + 1}/${WARMUP.length}</b><span style="width:44px"></span></div>
    <div class="wu-bar"><i style="width:${(done / tot * 100).toFixed(1)}%"></i></div>
    <p class="wu-name">${esc(name)}</p>
    <div class="chr-in" style="position:static;margin-top:20px"><b>${fmtS(wu.left)}</b><span>${wu.run ? "c'est parti" : "en pause"}</span></div>
    <p class="small muted" style="margin-top:14px">Ensuite : ${wu.i + 1 < WARMUP.length ? esc(WARMUP[wu.i + 1][0]) : "ta séance 💪"}</p>
    <div class="chr-acts"><button type="button" class="btn ghost" data-act="wuskip">Passer ›</button><button type="button" class="btn primary chr-go" data-act="wugo">${wu.run ? "Pause" : wu.left < dur ? "Reprendre" : "Démarrer"}</button></div>`;
}
function wuTick() {
  if (!wu || !wu.run) return;
  wu.left--; if (wu.left <= 3 && wu.left > 0) tone(660, .1);
  if (wu.left <= 0) { tone(990, .3); vib(80); wu.i++; if (wu.i >= WARMUP.length) { wuAct("wux"); toast("Échauffement fini : à toi de jouer 💪"); speak("Échauffement terminé"); return; } wu.left = WARMUP[wu.i][1]; speak(WARMUP[wu.i][0]); }
  wuDraw();
}
function wuAct(a) {
  if (!wu) return;
  if (a === "wux") { clearInterval(wu.iv); wu = null; const el = document.getElementById("wu-ov"); if (el) el.classList.remove("on"); return; }
  if (a === "wugo") { wu.run = !wu.run; clearInterval(wu.iv); if (wu.run) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume && audio.resume(); } catch (e) {} if (wu.left === WARMUP[wu.i][1]) speak(WARMUP[wu.i][0]); wu.iv = setInterval(wuTick, 1000); } wuDraw(); return; }
  if (a === "wuskip") { wu.i++; if (wu.i >= WARMUP.length) { wuAct("wux"); return; } wu.left = WARMUP[wu.i][1]; if (wu.run) speak(WARMUP[wu.i][0]); wuDraw(); }
}

/* ---------- ⏱️ Repos réglable par exercice ---------- */
function restFor(exId, def) { const r = (state.restEx || {})[exId]; return r > 0 ? r : def; }
function restSheet(exId, def) {
  const cur = restFor(exId, def);
  return `<h3 id="sheet-h">⏱️ Repos · ${esc((EX[exId] || {}).n || "")}</h3><p class="small muted" style="margin-top:4px">Le chrono de repos démarre avec cette durée après chaque série de cet exercice.</p>
    <div class="chr-pre" style="justify-content:flex-start">${[45, 60, 75, 90, 120, 150, 180, 240].map(s => `<button type="button" data-act="restset" data-id="${esc(exId)}" data-v="${s}" aria-pressed="${cur === s}">${fmtS(s)}</button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-act="restset" data-id="${esc(exId)}" data-v="0">Durée conseillée (${fmtS(def)})</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}

/* ---------- 🧩 Séances perso ---------- */
function registerCustom(list, owner) {
  if (owner && owner !== state.me && Array.isArray(list)) potesCS()[owner] = list.filter(c => c && /^c_[a-z0-9]{4,20}$/.test(c.id) && Array.isArray(c.ex)).slice(0, 20);
  (list || []).forEach(c => { if (!c || !/^c_[a-z0-9]{4,20}$/.test(c.id) || !Array.isArray(c.ex)) return; const ex = c.ex.filter(id => EX[id]).slice(0, CS_MAX); if (!ex.length) return;
    const pl = c.p && typeof c.p === "object" ? c.p : {}, plan = id => csClean(pl[id], EX[id]), hasPlan = ex.some(id => plan(id));
    SESSIONS[c.id] = { name: String(c.name || "Ma séance").slice(0, 30), short: "★", focus: `${hasPlan ? "Sur mesure" : "Séance perso"}${owner && member(owner) && owner !== state.me ? " de " + member(owner).name : ""} · ${ex.length} exercices`, items: ex.map((id, i) => { const it = [id, i === 0 ? "main" : "acc"], q = plan(id); if (q) it.push(undefined, q); return it; }), custom: 1 };
    if (owner === state.me && Array.isArray(c.ss)) { state.ss = state.ss || {}; state.ss[c.id] = csSSOf({ ex, ss: c.ss }); } });
}
function customSheet(editId) {
  const c = (state.customSess || []).find(x => x.id === editId) || { name: "", ex: [] }, pl = c.p || {};
  const ex = c.ex.filter(id => EX[id]), sel = new Set(ex);
  csZoneSel = "all";
  return `<p class="eyebrow">Séance sur mesure</p><h3 id="sheet-h" style="margin-top:6px">🛠️ ${editId ? "Modifier ma séance" : "Ma séance sur mesure"}</h3>
    <p class="small muted" style="margin-top:4px">Tu ne veux pas suivre le programme ? Choisis tes machines et mets tes séries × reps.</p>
    <input class="input" id="cs-name" maxlength="30" placeholder="Nom (ex. Bras du vendredi)" value="${esc(c.name)}" style="margin-top:12px">
    <div class="row between" style="margin-top:14px"><b class="small">Ta séance</b><small class="muted" id="cs-count">${ex.length ? `${ex.length} / ${CS_MAX}` : ""}</small></div>
    <div id="cs-sel" class="cs-sel">${ex.map((id, i) => csRowHTML(id, csClean(pl[id], EX[id]), i + 1, csSSOf(c).includes(c.ex.indexOf(id)))).join("")}</div>
    <p class="xs muted" id="cs-empty"${ex.length ? " hidden" : ""} style="margin-top:6px">Coche tes machines en dessous 👇 Elles s'ajoutent ici, dans l'ordre.</p>
    <b class="small" style="display:block;margin-top:14px">Ajouter des exercices</b>
    <input type="search" class="input" id="cs-q" placeholder="Chercher une machine, un exercice…" style="margin-top:8px" autocomplete="off">
    <div class="chr-pre cs-zones" style="justify-content:flex-start">${CS_ZONES.map(([z, l], i) => `<button type="button" data-cs="zone" data-z="${z}" aria-pressed="${i === 0}">${l}</button>`).join("")}</div>
    <div class="cs-list" id="cs-list">${Object.entries(EX).filter(([id, e]) => !e.street && (!e.nogym || ex.includes(id))).sort((a, b) => a[1].n.localeCompare(b[1].n)).map(([id, e]) => `<label class="cs-it" data-n="${esc(faqNorm(e.n + " " + (e.m || "")))}" data-z="${csZone(e)}" data-k="${csIsMach(e) ? 1 : 0}"><input type="checkbox" value="${esc(id)}"${sel.has(id) ? " checked" : ""}><span>${esc(e.n)}</span>${CS_KIND[e.k] ? `<small class="cs-k">${CS_KIND[e.k]}</small>` : ""}</label>`).join("")}</div>
    <p class="xs muted" style="margin-top:6px">${CS_MAX} exercices max. Le premier est fait en lourd (échauffement proposé). La charge est facultative : vide, l'appli te conseille d'après tes séances.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="cssave" data-id="${esc(editId || "")}">Enregistrer</button>${editId ? `<button type="button" class="btn ghost" data-act="csdel" data-id="${esc(editId)}">Supprimer</button>` : ""}<button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
function customCard() {
  if (!state.me || state.me === "all") return "";
  const list = state.customSess || [], own = !!state.ownPlan && list.some(c => SESSIONS[c.id]);
  const info = c => { const pl = c.p || {}, n = c.ex.filter(id => pl[id]).length; return `${c.ex.length} exercices${n ? " · tes séries × reps" : ""}`; };
  return `<div class="card"><div class="row between"><h3>🛠️ Séances sur mesure</h3><button type="button" class="swap" data-act="csnew">＋ Créer</button></div>
    ${list.length ? `<div class="cs-mine">${list.map(c => `<div class="row between"><span><b>${esc(c.name)}</b><small class="muted"> · ${info(c)}</small></span><span class="row" style="gap:6px"><button type="button" class="btn primary sm" data-act="csgo" data-id="${esc(c.id)}">Faire</button><button type="button" class="swap" data-act="csedit" data-id="${esc(c.id)}" aria-label="Modifier ${esc(c.name)}">✏️</button></span></div>`).join("")}</div>
      <button type="button" class="cs-plan${own ? " on" : ""}" data-act="csplan" data-v="${own ? 0 : 1}" aria-pressed="${own}"><span>📅</span><span><b>${own ? "Ton planning suit tes séances" : "Suivre mes séances au lieu du programme"}</b><small>${own ? "Elles tournent sur tes jours d'entraînement. Touche pour revenir au programme." : "Elles tourneront sur tes jours d'entraînement, à partir d'aujourd'hui."}</small></span></button>` : `<p class="small muted" style="margin-top:6px">Tu ne veux pas suivre le programme ? Mets tes machines, tes séries et tes reps.</p>`}${potesCSHTML()}</div>`;
}

/* ---------- 🏃 Cardio ---------- */
const CARDIO = [["tapis", "🏃 Tapis"], ["velo", "🚴 Vélo"], ["rameur", "🚣 Rameur"], ["elliptique", "〰️ Elliptique"], ["corde", "🪢 Corde"], ["course", "👟 Course dehors"]];
function cardioSheet() {
  return `<h3 id="sheet-h">🏃 Noter du cardio</h3><div class="chr-pre" style="justify-content:flex-start">${CARDIO.map(([k, l], i) => `<button type="button" data-act="cdtype" data-v="${k}" aria-pressed="${i === 0}">${l}</button>`).join("")}</div>
    <div class="row" style="gap:8px;margin-top:12px"><div class="field" style="flex:1"><input id="cd-min" inputmode="numeric" placeholder="20"><span>min</span></div><div class="field" style="flex:1"><input id="cd-km" inputmode="decimal" placeholder="3,5"><span>km</span></div></div>
    <p class="xs muted" style="margin-top:6px">La distance est facultative.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="cdsave">Enregistrer</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
function cardioCard() {
  const m = member(state.me); if (!m || state.me === "all") return "";
  const tk = todayKey(), wk = dKey(monday(new Date())), list = (m.cardio || []), today = list.filter(c => c.d === tk), week = list.filter(c => c.d >= wk);
  const min = week.reduce((a, c) => a + (+c.min || 0), 0);
  return `<div class="card"><div class="row between"><h3>🏃 Cardio</h3><button type="button" class="swap" data-act="cardio">＋ Noter</button></div>
    <p class="small muted" style="margin-top:4px">${week.length ? `Cette semaine : ${min} min en ${week.length} fois` : "Tapis, vélo, rameur… note-le ici (+40 XP)."}</p>
    ${today.map(c => `<div class="line"><span>${esc((CARDIO.find(x => x[0] === c.t) || ["", c.t])[1])}</span><span>${c.min} min${c.km ? ` · ${fmt(c.km)} km` : ""}</span></div>`).join("")}</div>`;
}
let cdType = "tapis";

/* ---------- 🔁 Programme qui s'adapte ---------- */
function missedSession() {
  const m = member(state.me); if (!m || state.me === "all") return null;
  const tk = todayKey(), today = fromKey(tk), mon = monday(today);
  for (let d = new Date(today.getTime() - 864e5); d >= mon; d = new Date(d.getTime() - 864e5)) {
    const k = dKey(d), sid = sessionFor(k);
    if (!sid) continue;
    if (logsOn(k).some(l => l.entries && l.entries[state.me]) || isOff(state.me, k)) return null;   // le dernier jour prévu est fait : rien à rattraper
    const doneSince = state.logs.some(l => l.date > k && l.date <= tk && l.entries && l.entries[state.me] && (l.sessionId === sid || (l.cov || []).includes(sid)));
    return doneSince ? null : { sid, k };
  }
  return null;
}
function adaptCard() {
  const d = state.draft, ms = missedSession(), tk = todayKey();
  if (!ms || !d || d.date !== tk || draftHasData() || d.sessionId === ms.sid || state.adaptSkip === tk || !SESSIONS[ms.sid] || d.sessionId === "mix" || lateDay() || skipped().length > 1) return "";
  const today = planned();
  return `<div class="card adapt"><p class="small"><b>🔁 Tu as raté ${esc(SESSIONS[ms.sid].name)} ${esc(longDate(ms.k).split(" ")[0])}.</b> On la fait aujourd'hui${today && SESSIONS[today] ? ` à la place de ${esc(SESSIONS[today].name)}` : ""} ? Le reste de la semaine suit.</p>
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn primary sm" data-act="adapt" data-v="${esc(ms.sid)}">Oui, rattraper</button>${today && today !== ms.sid && skipped().length ? `<button type="button" class="btn ghost sm" data-act="mix">Les deux en une</button>` : ""}<button type="button" class="btn ghost sm" data-act="adaptno">Non, garder</button></div></div>`;
}

/* ---------- 📉 Courbes de progression ---------- */
function progChart(mid) {
  const counts = {};
  for (const l of state.logs) { const e = l.entries && l.entries[mid]; if (e) for (const id of Object.keys(e)) if (EX[id] && EX[id].k !== "time" && EX[id].k !== "bw") counts[id] = (counts[id] || 0) + 1; }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]).filter(id => counts[id] >= 2);
  if (!top.length) return "";
  const cols = ["var(--lime)", "#7dd3fc", "#f9a8d4"];
  const series = top.map(id => { const pts = []; state.logs.filter(l => l.entries && l.entries[mid] && Array.isArray(l.entries[mid][id])).sort((a, b) => a.date.localeCompare(b.date)).forEach(l => { let b = 0; l.entries[mid][id].forEach(s => { const kg = num(s && s.kg), r = num(s && s.reps); if (kg > 0 && r > 0 && r <= 20) b = Math.max(b, epley(kg, r)); }); if (b) pts.push([fromKey(l.date).getTime(), b]); }); return { id, pts: pts.slice(-20) }; }).filter(s => s.pts.length >= 2);
  if (!series.length) return "";
  const xs = series.flatMap(s => s.pts.map(p => p[0])), x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1;
  const W = 300, H = 110;
  return `<div class="pc-box"><p class="pc-lbl">Progression (max estimé)</p><svg viewBox="0 0 ${W} ${H}" class="prog-svg" role="img" aria-label="Courbes de progression">${series.map((s, i) => { const ys = s.pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const pt = p => `${((p[0] - x0) / (x1 - x0 || 1) * (W - 10) + 5).toFixed(1)},${(H - 8 - (p[1] - y0) / (y1 - y0 || 1) * (H - 24)).toFixed(1)}`;
      return `<polyline points="${s.pts.map(pt).join(" ")}" fill="none" stroke="${cols[i]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`; }).join("")}</svg>
    <div class="prog-leg">${series.map((s, i) => { const a = s.pts[0][1], z = s.pts[s.pts.length - 1][1], dv = z - a; return `<span><i style="background:${cols[i]}"></i>${esc(EX[s.id].n)} <b>${fmt(Math.round(z / 2.5) * 2.5)} kg</b> <small style="color:${dv >= 0 ? "var(--lime)" : "#f87171"}">${dv >= 0 ? "+" : ""}${fmt(Math.round(dv * 10) / 10)}</small></span>`; }).join("")}</div></div>`;
}

/* ---------- 📸 Photos de progression (privées, gardées sur le téléphone) ---------- */
function phDb() { return new Promise((ok, ko) => { try { const q = indexedDB.open("ofq-prog", 1); q.onupgradeneeded = () => q.result.createObjectStore("p", { keyPath: "id" }); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); } catch (e) { ko(e); } }); }
async function progList() { const db = await phDb(); return new Promise(ok => { const r = db.transaction("p").objectStore("p").getAll(); r.onsuccess = () => ok((r.result || []).sort((a, b) => a.d.localeCompare(b.d))); r.onerror = () => ok([]); }); }
async function progPut(o) { const db = await phDb(); return new Promise((ok, ko) => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").put(o); tx.oncomplete = ok; tx.onerror = () => ko(tx.error); }); }
async function progDel(id) { const db = await phDb(); return new Promise(ok => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").delete(id); tx.oncomplete = ok; tx.onerror = ok; }); }
let progCache = null, progUrls = {};
function photosCard() {
  if (!progCache) { progList().then(l => { progCache = l; if (onView("poids")) softRender(); }).catch(() => { progCache = []; }); return `<div class="card"><h3>📸 Photos de progression</h3><p class="small muted">Chargement…</p></div>`; }
  const u = p => progUrls[p.id] || (progUrls[p.id] = URL.createObjectURL(p.blob));
  const l = progCache, a = l[0], z = l[l.length - 1];
  return `<div class="card"><div class="row between"><h3>📸 Photos de progression</h3><span class="tag">🔒 privé</span></div>
    <p class="xs muted" style="margin-top:4px">Restent seulement sur ce téléphone : personne d'autre ne les voit.</p>
    ${l.length >= 2 ? `<div class="pp-cmp"><figure><img src="${u(a)}" alt="Avant"><figcaption>${esc(shortDate(a.d))}</figcaption></figure><figure><img src="${u(z)}" alt="Maintenant"><figcaption>${esc(shortDate(z.d))}</figcaption></figure></div>` : ""}
    ${l.length ? `<div class="pp-strip">${l.map(p => `<button type="button" class="pp-th" data-act="ppview" data-id="${esc(p.id)}" aria-label="Photo du ${esc(shortDate(p.d))}"><img src="${u(p)}" alt=""></button>`).join("")}</div>` : ""}
    ${l.length >= 2 ? `<button type="button" class="btn ghost sm" style="margin-top:10px;margin-right:6px" data-act="cmpopen">↔️ Comparer avant / après</button>` : ""}<label class="btn ghost sm" style="margin-top:10px;cursor:pointer">📷 Ajouter une photo<input type="file" id="pp-file" accept="image/*" hidden></label></div>`;
}
document.addEventListener("change", async e => {
  if (!e.target || e.target.id !== "pp-file") return; const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  try { const b = await wallShrink(f); await progPut({ id: uid(), d: todayKey(), blob: b }); progCache = null; toast("📸 Photo ajoutée (privée)"); softRender(); } catch (x) { toast("Impossible d'ajouter la photo"); }
});

/* ---------- ⏰ Rappels perso ---------- */
const DAYS7 = [[1, "L"], [2, "M"], [3, "M"], [4, "J"], [5, "V"], [6, "S"], [0, "D"]];
function remSheet() {
  const list = state.rem || [];
  return `<p class="eyebrow">Rappels perso</p><h3 id="sheet-h" style="margin-top:6px">⏰ Mes rappels</h3>
    ${list.length ? `<div class="rem-list">${list.map(r => `<div class="row between"><span><b>${esc(r.t)}</b><small class="muted"> · ${esc(r.h)} · ${r.days.length === 7 ? "tous les jours" : DAYS7.filter(([d]) => r.days.includes(d)).map(x => x[1]).join(" ")}</small></span><button type="button" class="swap" data-act="remdel" data-id="${esc(r.id)}">Retirer</button></div>`).join("")}</div>` : `<p class="small muted" style="margin-top:6px">Aucun rappel pour l'instant.</p>`}
    <p class="lbl" style="margin-top:14px">Nouveau rappel</p>
    <div class="defi-ideas">${["💊 Créatine", "🥛 Protéines", "💧 Boire de l'eau", "😴 Aller dormir", "⚖️ Me peser"].map(x => `<button type="button" class="chip-btn" data-act="remidea" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    <input class="input" id="rem-t" maxlength="40" placeholder="Ex. 💊 Créatine" style="margin-top:8px">
    <div class="row" style="gap:8px;margin-top:8px"><input class="input" type="time" id="rem-h" value="08:00" style="flex:1"></div>
    <div class="wz-days" style="margin-top:8px">${DAYS7.map(([d, l]) => `<button type="button" data-act="remday" data-v="${d}" aria-pressed="true">${l}</button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn primary" data-act="remadd">Ajouter</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
function remPlan() {   // les 7 prochains jours, pour l'appli Android
  const out = [];
  (state.rem || []).forEach((r, ri) => { const [hh, mm] = r.h.split(":").map(Number);
    for (let i = 0; i < 7; i++) { const d = addDays(new Date(), i); if (!r.days.includes(d.getDay())) continue; const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm || 0).getTime(); if (at > Date.now() + 30000) out.push({ id: 300 + ri * 7 + i, at, title: "⏰ " + r.t, body: "Ton rappel 💪" }); } });
  return out.slice(0, 60);
}
function remApply() {
  try { if (NATIVE && typeof NATIVE.schedule === "function") { for (let i = 300; i < 360; i++) NATIVE.cancel(i); remPlan().forEach(r => NATIVE.schedule(r.id, r.at, r.title, r.body)); } } catch (e) {}
  schedulePush(500);
}

/* ---------- 🚗 Qui passe me prendre ? ---------- */
function carsToday() { const tk = todayKey(), c = state.cars || {}; return Object.entries(c).filter(([, v]) => v && v.day === tk).map(([mid, v]) => ({ mid, ...v })); }
function carGot(d) {
  if (!d.from || !inRoster(d.from)) return;
  state.cars = state.cars || {};
  if (d.a === "need") state.cars[d.from] = { day: d.day, h: d.h || "", at: d.at, by: "" };
  else if (d.a === "cancel") delete state.cars[d.from];
  else if (d.a === "take" && state.cars[d.to]) { state.cars[d.to].by = d.from; if (d.to === state.me && Date.now() - (d.at || 0) < 600000) toast(`🚗 ${(member(d.from) || {}).name} passe te prendre !`); }
  save(true); if (tab === "equipe") softRender();
}
function carCard() {
  if (!state.me || state.me === "all") return "";
  const list = carsToday(), mine = list.find(x => x.mid === state.me);
  return `<div class="card"><div class="row between"><h3>🚗 Covoiturage</h3>${mine ? `<button type="button" class="swap" data-act="carcancel">Annuler</button>` : `<button type="button" class="swap" data-act="carneed">Qui passe me prendre ?</button>`}</div>
    ${list.length ? list.map(x => { const m = member(x.mid) || { name: "?" }, d = x.by && member(x.by); return `<div class="line"><span>${x.mid === state.me ? "Toi" : esc(m.name)}${x.h ? ` · vers ${esc(x.h)}` : ""}</span><span>${d ? `🚗 ${esc(x.by === state.me ? "Toi" : d.name)}` : x.mid !== state.me ? `<button type="button" class="btn primary sm" data-act="cartake" data-id="${esc(x.mid)}">Je passe le prendre</button>` : `<span class="muted small">en attente…</span>`}</span></div>`; }).join("") : `<p class="small muted" style="margin-top:4px">Personne ne cherche de voiture aujourd'hui.</p>`}</div>`;
}

/* ---------- 🎧 Playlist du groupe ---------- */
let grpInfo = null, grpInfoAt = 0;
async function grpFetch() { if (Date.now() - grpInfoAt < 120000) return; grpInfoAt = Date.now(); try { const r = await fetch(OFQ_API + "grp/" + grpKey()); if (r.ok) { const j = await r.json(); const ch = JSON.stringify(j) !== JSON.stringify(grpInfo); grpInfo = j; if (ch && tab === "equipe") softRender(); } } catch (e) {} }
function playlistCard() {
  grpFetch();
  const u = grpInfo && grpInfo.playlist;
  return `<div class="card"><div class="row between"><h3>🎧 Playlist du groupe</h3><button type="button" class="swap" data-act="plset">${u ? "Changer" : "Ajouter"}</button></div>
    ${u ? `<a class="btn primary sm" style="margin-top:8px" href="${esc(u)}" target="_blank" rel="noopener">▶ Ouvrir la playlist</a><p class="xs muted" style="margin-top:6px">Ajoutée par ${esc((member(grpInfo.by) || {}).name || "?")}. Chacun peut y mettre ses sons si elle est collaborative.</p>` : `<p class="small muted" style="margin-top:4px">Colle le lien d'une playlist Spotify, Deezer ou YouTube pour la salle.</p>`}</div>`;
}

/* ---------- ⏰ Sondage « On y va à quelle heure ? » ---------- */
function heurePoll() {
  const o = ["17 h", "18 h", "19 h", "20 h", "Pas ce soir"];
  chatInbox = false; state.chatConv = "team"; go("chat");
  chatSend("", { poll: { q: "⏰ On y va à quelle heure ce soir ?", o, multi: false, kind: "heure" } });
}

/* ---------- 📸 Story de la semaine ---------- */
async function storyMake() {
  const m = member(state.me); if (!m) return;
  const wk = dKey(monday(new Date())), ls = state.logs.filter(l => l.date >= wk && l.entries && l.entries[m.id]);
  const days = new Set(ls.map(l => l.date)).size, prs = ls.reduce((a, l) => a + (((l.prs || {})[m.id] || []).length), 0), t = tonnage(ls, m.id), lv = levelOf(m.id);
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, "#0b0c0a"); g.addColorStop(1, "#1d2a12"); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = m.banner || m.color || "#c6f19d"; x.globalAlpha = .9; x.fillRect(0, 0, 1080, 420); x.globalAlpha = 1;
  const pu = photoUrl(m);
  const drawAv = () => new Promise(ok => { if (!pu) return ok(null); const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = pu; });
  const im = await drawAv();
  x.save(); x.beginPath(); x.arc(540, 420, 170, 0, Math.PI * 2); x.closePath(); x.fillStyle = m.color || "#c6f19d"; x.fill(); x.clip();
  if (im) { const s = Math.max(340 / im.width, 340 / im.height); x.drawImage(im, 540 - im.width * s / 2, 420 - im.height * s / 2, im.width * s, im.height * s); }
  else { x.fillStyle = "#111"; x.font = "bold 160px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText((m.name || "?")[0].toUpperCase(), 540, 430); }
  x.restore(); x.lineWidth = 14; x.strokeStyle = "#0b0c0a"; x.beginPath(); x.arc(540, 420, 172, 0, Math.PI * 2); x.stroke();
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#fff"; x.font = "800 96px system-ui, sans-serif"; x.fillText(m.name, 540, 730);
  x.fillStyle = "#c6f19d"; x.font = "600 44px system-ui, sans-serif"; x.fillText(`${lv.ic} Niveau ${lv.n} · ${lv.name}`, 540, 800);
  x.fillStyle = "rgba(255,255,255,.6)"; x.font = "500 40px system-ui, sans-serif"; x.fillText("Ma semaine à la salle", 540, 900);
  const tiles = [[String(days), days > 1 ? "séances" : "séance"], [String(prs), prs > 1 ? "records" : "record"], [(t / 1000).toFixed(1).replace(".", ","), "tonnes"], [String(streakWeeks(m.id)), "sem. d'affilée"]];
  tiles.forEach(([v, k], i) => { const cx = 290 + (i % 2) * 500, cy = 1060 + Math.floor(i / 2) * 320;
    x.fillStyle = "rgba(255,255,255,.07)"; x.beginPath(); x.roundRect ? x.roundRect(cx - 220, cy - 120, 440, 270, 40) : x.rect(cx - 220, cy - 120, 440, 270); x.fill();
    x.fillStyle = "#fff"; x.font = "800 120px system-ui, sans-serif"; x.fillText(v, cx, cy + 40); x.fillStyle = "rgba(255,255,255,.65)"; x.font = "600 40px system-ui, sans-serif"; x.fillText(k, cx, cy + 105); });
  x.fillStyle = "rgba(255,255,255,.5)"; x.font = "600 38px system-ui, sans-serif"; x.fillText(`On fait quoi ? · ${curGroup().name}`, 540, 1800);
  const url = c.toDataURL("image/jpeg", .9);
  openSheet(`<h3 id="sheet-h">📸 Ta story de la semaine</h3><img src="${url}" alt="Story de la semaine" style="width:100%;border-radius:16px;margin-top:10px">
    <div class="acts"><button type="button" class="btn primary" data-act="storyshare">Partager</button><a class="btn ghost" href="${url}" download="ma-semaine.jpg">Enregistrer</a><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  storyMake.url = url;
}
async function storyShare() {
  const url = storyMake.url; if (!url) return;
  try { if (NATIVE && typeof NATIVE.shareImage === "function") { NATIVE.shareImage(url); return; } } catch (e) {}
  try { const b = await (await fetch(url)).blob(), f = new File([b], "ma-semaine.jpg", { type: "image/jpeg" }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "Ma semaine" }); return; } } catch (e) {}
  toast("Touche « Enregistrer », puis partage-la depuis ta galerie");
}

/* ---------- 📱 Widget Android ---------- */
function widgetPush() {
  try {
    if (!NATIVE || typeof NATIVE.setWidget !== "function") return;
    const sid = planned(), here = gymHere().map(x => x.m.id === state.me ? "Toi" : x.m.name);
    NATIVE.setWidget(JSON.stringify({ t: sid && SESSIONS[sid] ? SESSIONS[sid].name : "Repos", s: sid && SESSIONS[sid] ? SESSIONS[sid].focus : "Récupère bien 😴", h: here.length ? "📍 " + here.join(", ") : "Personne à la salle", d: doneToday() ? "✅ Séance faite" : "" }));
  } catch (e) {}
}
setInterval(widgetPush, 60000); setTimeout(widgetPush, 3000);

/* petite fenêtre pour taper un texte (remplace prompt()) */
function askText(title, ph, val) {
  return new Promise(ok => {
    askText.cb = ok;
    openSheet(`<h3 id="sheet-h">${esc(title)}</h3><input class="input" id="at-in" style="margin-top:12px" placeholder="${esc(ph)}" value="${esc(val || "")}" autocomplete="off">
      <div class="acts"><button type="button" class="btn primary" data-act="atok">OK</button><button type="button" class="btn ghost" data-act="atno">Annuler</button></div>`);
    setTimeout(() => { const i = $("#at-in"); if (i) { i.focus(); i.select(); } }, 60);
  });
}

/* ---------- actions ---------- */
function hardRender() { const a = document.activeElement; if (a && a.blur && a.matches && a.matches("input, textarea, select")) a.blur(); animate = false; render(true); }
function featAct(act, b) {
  if (moreAct(act, b)) return true;
  const id = b.dataset.id, v = b.dataset.v;
  switch (act) {
    case "orm": openSheet(ormSheet(id)); return true;
    case "wuguide": wuOpen(); return true;
    case "rest": openSheet(restSheet(id, +b.dataset.def || 90)); return true;
    case "restset": state.restEx = state.restEx || {}; if (+v) state.restEx[id] = +v; else delete state.restEx[id]; save(true); closeSheet(null); toast(+v ? `Repos réglé à ${fmtS(+v)}` : "Repos conseillé remis"); hardRender(); return true;
    case "csnew": openSheet(customSheet("")); return true;
    case "csedit": openSheet(customSheet(id)); return true;
    case "cssave": { const name = ($("#cs-name").value || "").trim() || "Ma séance", r = csRead();
      if (r.err) { toast(r.err); return true; }
      if (!r.ex.length) { toast("Ajoute au moins un exercice"); return true; }
      state.customSess = state.customSess || []; const cid = id || "c_" + uid().slice(0, 10).toLowerCase().replace(/[^a-z0-9]/g, "x");
      const old = state.customSess.find(x => x.id === cid), cs = { id: cid, name, ex: r.ex, p: r.p, ss: r.ss };
      state.ss = state.ss || {}; state.ss[cid] = r.ss;
      state.customSess = old ? state.customSess.map(x => x.id === cid ? cs : x) : state.customSess.concat(cs);
      registerCustom(state.customSess, state.me); save(true); schedulePush(500); closeSheet(null); toast("🛠️ Séance enregistrée"); hardRender(); return true; }
    case "csdel": state.customSess = (state.customSess || []).filter(x => x.id !== id); if (!state.customSess.length) state.ownPlan = 0; save(true); schedulePush(500); closeSheet(null); hardRender(); return true;
    case "csplan": csPlanToggle(v === "1"); return true;
    case "csgo": (async () => { if (!SESSIONS[id]) return; if (!(await confirmDrop())) return; newDraft(id); state.extra = todayKey(); save(true); go("seance"); })(); return true;
    case "cardio": cdType = "tapis"; openSheet(cardioSheet()); return true;
    case "cdtype": cdType = v; document.querySelectorAll('[data-act="cdtype"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === v))); return true;
    case "cdsave": { const mn = Math.round(num($("#cd-min").value) || 0), km = num($("#cd-km").value) || 0; if (!(mn > 0 && mn < 600)) { toast("Entre la durée en minutes"); return true; }
      const m = member(state.me); m.cardio = (m.cardio || []).concat({ d: todayKey(), t: cdType, min: mn, km: km > 0 && km < 200 ? km : 0 }).slice(-200); touch(m); save(true); schedulePush(500);
      try { checkTrophies(state.me); } catch (e) {}
      publish({ k: "evt", n: `🏃 ${m.name} a fait ${mn} min de ${(CARDIO.find(x => x[0] === cdType) || ["", cdType])[1].replace(/^\S+ /, "").toLowerCase()}${km ? ` (${fmt(km)} km)` : ""}` }).then(() => relayPush());
      closeSheet(null); toast("🏃 Cardio noté (+40 XP)"); hardRender(); return true; }
    case "adapt": (async () => { if (!(await confirmDrop())) return; newDraft(v); state.extra = todayKey(); save(true); toast("🔁 Séance rattrapée aujourd'hui"); render(true); })(); return true;
    case "adaptno": state.adaptSkip = todayKey(); save(true); softRender(); return true;
    case "ppview": { const p = (progCache || []).find(x => x.id === id); if (!p) return true; openSheet(`<h3 id="sheet-h">📸 ${esc(longDate(p.d))}</h3><img src="${progUrls[p.id]}" alt="" style="width:100%;border-radius:16px;margin-top:10px"><div class="acts"><button type="button" class="btn ghost" data-act="ppdel" data-id="${esc(p.id)}">Supprimer</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`); return true; }
    case "ppdel": progDel(id).then(() => { progCache = null; closeSheet(null); hardRender(); }); return true;
    case "reminders": openSheet(remSheet()); return true;
    case "remidea": { const t = $("#rem-t"); if (t) t.value = v; return true; }
    case "remday": b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); return true;
    case "remadd": { const t = ($("#rem-t").value || "").trim(), h = $("#rem-h").value || "08:00", days = [...document.querySelectorAll('[data-act="remday"][aria-pressed="true"]')].map(x => +x.dataset.v);
      if (!t) { toast("Écris le rappel"); return true; } if (!days.length) { toast("Choisis au moins un jour"); return true; }
      state.rem = (state.rem || []).concat({ id: uid().slice(0, 8), t: t.slice(0, 40), h, days }).slice(0, 8); save(true); remApply(); openSheet(remSheet()); toast("⏰ Rappel ajouté"); return true; }
    case "remdel": state.rem = (state.rem || []).filter(r => r.id !== id); save(true); remApply(); openSheet(remSheet()); return true;
    case "atok": { const v2 = ($("#at-in") || {}).value || ""; closeSheet(null); const cb = askText.cb; askText.cb = null; cb && cb(v2); return true; }
    case "atno": { closeSheet(null); const cb = askText.cb; askText.cb = null; cb && cb(null); return true; }
    case "carneed": askText("🚗 Vers quelle heure tu y vas ?", "Ex. 18h", "18h").then(h => { if (h === null) return; state.cars = state.cars || {}; state.cars[state.me] = { day: todayKey(), h: String(h).slice(0, 10), at: Date.now(), by: "" }; save(true);
      publish({ k: "car", a: "need", day: todayKey(), h: String(h).slice(0, 10), n: `🚗 ${member(state.me).name} cherche quelqu'un pour aller à la salle${h ? " vers " + h : ""}` }).then(() => relayPush()); hardRender(); }); return true;
    case "carcancel": delete (state.cars || {})[state.me]; save(true); publish({ k: "car", a: "cancel" }); softRender(); return true;
    case "cartake": state.cars[id].by = state.me; save(true); publish({ k: "car", a: "take", to: id, n: `🚗 ${member(state.me).name} passe prendre ${(member(id) || {}).name}` }).then(() => relayPush()); toast("👍 C'est noté"); softRender(); return true;
    case "plset": askText("🎧 Lien de la playlist", "https://open.spotify.com/playlist/…", (grpInfo && grpInfo.playlist) || "").then(u => { if (u === null) return;
      if (u && !/^https:\/\/(open\.spotify\.com|spotify\.link|(www\.)?deezer\.com|deezer\.page\.link|link\.deezer\.com|(music\.|www\.)?youtube\.com|youtu\.be|music\.apple\.com|soundcloud\.com|on\.soundcloud\.com)\//.test(u.trim())) { toast("Lien non reconnu (Spotify, Deezer, YouTube, Apple Music, SoundCloud)"); return; }
      fetch(OFQ_API + "grp/" + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify({ playlist: u.trim() }) }).then(r => r.json()).then(j => { grpInfo = j; toast("🎧 Playlist enregistrée"); hardRender(); }).catch(() => toast("Pas réussi : vérifie ta connexion")); }); return true;
    case "heure": closeSheet(null); heurePoll(); return true;
    case "story": storyMake(); return true;
    case "storyshare": storyShare(); return true;
  }
  return false;
}
// registerCustom au lancement : à la fin de v81.js (il a besoin de constantes déclarées dans les fichiers suivants)
