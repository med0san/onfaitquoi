/* =================================================================
   v52 : faire noter les séances (1 tap, en partant, 1re séance guidée,
   relance), flamme du groupe, aperçu des liens, « J'y suis » dans le
   tchat, mode vacances, mini-jeux au repos, records de la salle,
   sondage rapide.
   ================================================================= */

/* =================================================================
   1. SÉANCE EN 1 TAP (sans noter les séries)
   ================================================================= */
function quickCard() {
  if (!isMe() || doneToday()) return "";
  const d = state.draft, started = d && d.date === todayKey() && Object.values(d.sets || {}).some(x => Object.values(x || {}).some(a => Array.isArray(a) && a.some(s => s && s.done)));
  if (started || draftLate() || lateDay()) return "";
  return `<button type="button" class="quick-card" data-act="quickopen"><span>✅</span><span><b>J'ai fait ma séance</b><small>Sans noter les séries : ça compte pour la flamme, le défi et les stats</small></span><i>›</i></button>`;
}
function quickSheet(day) {
  // après minuit, la séance d'hier : on demande pour quel jour (hier par défaut jusqu'à 5 h)
  const yk = yesterday(), ask2 = day === yk || !didOn(yk), onY = day ? day === yk : ask2 && new Date().getHours() < 5, ys = sessionFor(yk, state.me), ts = planned(), first = onY ? ys : ts, opts = [];
  [first, onY ? ts : ask2 ? ys : null].forEach(id => { if (id && SESSIONS[id] && !opts.some(o => o[0] === id)) opts.push([id, SESSIONS[id].name]); });
  ["pushA", "pullA", "legsA"].forEach(id => { if (SESSIONS[id] && !opts.some(o => o[0] === id)) opts.push([id, SESSIONS[id].name]); });
  opts.push(["__cardio", "Cardio"], ["__autre", "Autre"]);
  openSheet(`<p class="eyebrow">Séance express</p><h3 id="sheet-h" style="margin-top:6px">✅ Tu as fait quoi ?</h3>
    ${ask2 ? `<div class="chips" id="qk-day" style="margin-top:12px"><button type="button" class="chip${onY ? " on" : ""}" data-qw="${yk}" data-sid="${esc(ys || "")}">Hier (${DAYS[fromKey(yk).getDay()].toLowerCase()})</button><button type="button" class="chip${onY ? "" : " on"}" data-qw="${todayKey()}" data-sid="${esc(ts || "")}">Aujourd'hui</button></div>` : ""}
    <div class="chips" id="qk-type" style="margin-top:12px">${opts.map(([id, n], i) => `<button type="button" class="chip${i === 0 ? " on" : ""}" data-qk="${esc(id)}">${esc(n)}</button>`).join("")}</div>
    <p class="lbl" style="margin-top:14px">Combien de temps ?</p>
    <div class="chips" id="qk-dur">${[30, 45, 60, 90].map((m, i) => `<button type="button" class="chip${i === 2 ? " on" : ""}" data-qd="${m}">${m} min</button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn primary" data-act="quicksave">Enregistrer ma séance</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-qk],[data-qd],[data-qw]"); if (!b) return;
  b.parentElement.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b));
  if (b.dataset.qw && b.dataset.sid) document.querySelectorAll("#qk-type .chip").forEach(x => x.classList.toggle("on", x.dataset.qk === b.dataset.sid));
});
function quickSave() {
  const me = meM(); if (!me) return;
  const t = ($("#qk-type .chip.on") || {}).dataset || {}, du = +(($("#qk-dur .chip.on") || {}).dataset || {}).qd || 60;
  const sid = t.qk && SESSIONS[t.qk] ? t.qk : null, name = sid ? SESSIONS[sid].name : t.qk === "__cardio" ? "Cardio" : "Séance";
  const day = (($("#qk-day .chip.on") || {}).dataset || {}).qw || todayKey(), past = day !== todayKey();
  const l = { id: uid(), grp: uid(), by: owner(), date: day, ts: past ? fromKey(day).getTime() + 18 * 36e5 : Date.now(), sessionId: sid || "quick", name, entries: { [me.id]: {} }, prs: {}, quick: 1, dur: { [me.id]: du } };
  state.logs.push(l); state.logs.sort((a, b) => a.ts - b.ts);
  if (state.draft && state.draft.date === day) state.draft = null;
  announceLog(l, []);
  try { defiFromLogs([l]); } catch (e) {}
  schedulePush(1200); save(true); closeSheet(null);
  confetti(["#c6f19d", "#ffffff", "#8fd3ff"]); vib(80); toast(`✅ ${name} enregistrée${past ? ` pour ${DAYS[fromKey(day).getDay()].toLowerCase()}` : ""} (${du} min)`);
  checkTrophies(me.id); hardRender();
}

/* =================================================================
   2. EN PARTANT DE LA SALLE : on propose d'enregistrer
   ================================================================= */
function draftDoneCount() {
  const d = state.draft; if (!d || d.date !== todayKey()) return 0;
  let n = 0; for (const per of Object.values(d.sets || {})) for (const arr of Object.values(per || {})) if (Array.isArray(arr)) n += arr.filter(s => s && s.done).length;
  return n;
}
async function gymLeave() {
  gymSet(false);
  const n = draftDoneCount();
  if (n) {
    const ok = await ask(`Tu pars de la salle 👋 On enregistre ta séance ? (${n} série${n > 1 ? "s" : ""} cochée${n > 1 ? "s" : ""})`, [{ label: "Enregistrer", value: true, cls: "primary" }, { label: "Pas maintenant", value: false }]);
    if (ok) { finish(); return; }
  } else if (!doneToday()) {
    const ok = await ask("Tu pars de la salle 👋 Tu as fait ta séance ?", [{ label: "Oui, je la note en 1 tap", value: true, cls: "primary" }, { label: "Non", value: false }]);
    if (ok) { quickSheet(); return; }
  }
  toast("À la prochaine 👋"); softRender();
}
// « J'y suis » : on prévient aussi dans le tchat (vous l'écriviez à la main)
function gymArrive() {
  gymSet(true);
  if (!isInvisible(state.me)) teamSay("📍 Je suis à la salle 💪");
  toast("📍 L'équipe voit que tu es à la salle"); softRender();
}
async function teamSay(text, extra) {
  const prev = state.chatConv; state.chatConv = "team";
  try { await chatSend(text, Object.assign({ re: null }, extra || {})); } catch (e) {}
  state.chatConv = prev;
}

/* =================================================================
   3. PREMIÈRE SÉANCE GUIDÉE (le doigt des tutos sur la vraie séance)
   ================================================================= */
const GUIDE_FIRST = {
  q: "Ta première séance", go: "seance",
  a: ["Chaque carte, c'est <b>un exercice</b>. Touche l'image pour voir la vidéo et les consignes.",
    "La machine est prise ? Ce bouton te donne <b>un exercice qui fait travailler les mêmes muscles</b>.",
    "Une ligne = une série. Tape le <b>poids</b> que tu as mis…",
    "…puis le <b>nombre de répétitions</b> que tu as fait.",
    "Touche <b>✓</b> : la série est validée et le minuteur de repos démarre tout seul.",
    "À la fin, touche <b>Terminer la séance</b> : tes potes la voient et ta flamme grandit 🔥",
    "Pas le temps de tout noter ? <b>J'ai fait ma séance</b> l'enregistre en 1 tap."],
  sel: [[".ex .ex-thumb"], [".ex [data-act=\"swap\"]"], [".set [data-in=\"kg\"]"], [".set [data-in=\"reps\"]"], [".set .check"], ["[data-act=\"finish\"]"], [".quick-card"]]
};
function guideCard() {
  if (!isMe() || state.guideSeen || myLogsY(new Date().getFullYear()).length || state.logs.some(l => l.entries && l.entries[state.me])) return "";
  return `<div class="card guide-card"><h3>👋 Ta première séance ?</h3><p class="small muted" style="margin-top:4px">Je te montre en 30 secondes comment noter ta séance.</p>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary sm" data-act="guidego">▶ Me montrer</button><button type="button" class="btn ghost sm" data-act="guideno">Plus tard</button></div></div>`;
}

/* =================================================================
   4. RELANCE DES POTES (👋 une notif gentille, 1 fois par jour)
   ================================================================= */
function lastSess(mid) { let t = ""; for (const l of state.logs) if (l.entries && l.entries[mid] && l.date > t) t = l.date; return t; }
function onVac(m, day) { day = day || todayKey(); const v = m && m.vac; return !!(v && v.to && v.to >= day && (!v.from || v.from <= day)); }
function nudgeCard() {
  if (!isMe()) return "";
  const lim = dKey(addDays(new Date(), -7));
  const L = teamMembers().filter(m => m.id !== state.me && !onVac(m)).map(m => ({ m, last: lastSess(m.id) })).filter(x => !x.last || x.last < lim);
  if (!L.length) return "";
  const sent = state.nudged || {};
  return `<div class="card v-card"><h3>😴 Ça fait longtemps…</h3><p class="xs muted" style="margin-top:2px">Pas de séance notée depuis 7 jours. Un petit 👋 pour les motiver ?</p>
    ${L.map(({ m, last }) => `<div class="cp-row"><span>${avatar(m)}</span><div style="flex:1;min-width:0"><b>${esc(m.name)}</b><p class="xs muted">${last ? `dernière séance ${relDay(last)}` : "jamais de séance notée"}</p></div>
      ${sent[m.id] === todayKey() ? `<span class="xs muted">Relancé ✓</span>` : `<button type="button" class="btn ghost sm" data-act="nudge" data-id="${esc(m.id)}">👋 Relancer</button>`}</div>`).join("")}</div>`;
}
function relDay(d) { const n = Math.round((fromKey(todayKey()) - fromKey(d)) / 864e5); return n <= 1 ? "hier" : n < 30 ? `il y a ${n} jours` : "il y a plus d'un mois"; }
async function nudge(id) {
  const m = member(id); if (!m) return;
  try {
    const r = await fetch(PUSH_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify({ nudge: id }) });
    if (!r.ok) throw new Error();
  } catch (e) { toast("Pas envoyé, réessaie"); return; }
  state.nudged = Object.assign({}, state.nudged || {}, { [id]: todayKey() }); save(true);
  publish({ k: "nudge", to: id });
  toast(`👋 ${m.name} a reçu ta relance`); hardRender();
}
function nudgeGot(d) {
  if (d.to !== state.me || !inRoster(d.from) || Date.now() - (d.at || 0) > 6 * 36e5) return;
  const n = (member(d.from) || {}).name || "Un pote";
  toast(`👋 ${n} te relance : on y retourne ? 💪`, true);
}

/* =================================================================
   5. FLAMME DU GROUPE (au moins 3 personnes à la salle chaque semaine)
   ================================================================= */
function flameNeed(wk) { const act = teamMembers().filter(m => !onVac(m, dKey(addDays(fromKey(wk), 3)))); return Math.max(1, Math.min(3, act.length)); }
function flameWho(wk) { const end = dKey(addDays(fromKey(wk), 7)); return teamMembers().filter(m => state.logs.some(l => l.date >= wk && l.date < end && l.entries && l.entries[m.id])); }
function groupFlame() {
  let w = wkMon(), n = 0, guard = 0;
  const cur = flameWho(w).length >= flameNeed(w);
  if (cur) n = 1;
  w = dKey(addDays(fromKey(w), -7));
  while (guard++ < 104 && flameWho(w).length >= flameNeed(w)) { n++; w = dKey(addDays(fromKey(w), -7)); }
  return { n, cur };
}
function flameCard() {
  if (!isMe()) return "";
  const f = groupFlame(), wk = wkMon(), who = flameWho(wk), need = flameNeed(wk);
  return `<div class="card flame-card${f.cur ? " lit" : ""}"><div class="fl-ic">${f.n ? "🔥" : "🪵"}</div><div style="flex:1;min-width:0"><h3>${f.n ? `Flamme du groupe : ${f.n} semaine${f.n > 1 ? "s" : ""}` : "Allumez la flamme du groupe"}</h3>
    <p class="small muted" style="margin-top:2px">${f.cur ? "Cette semaine est validée 💪" : `Cette semaine : ${who.length}/${need} personnes à la salle. ${need - who.length > 0 ? `Encore ${need - who.length} pour garder la flamme !` : ""}`}</p>
    <div class="fl-avs">${who.map(m => avatar(m)).join("")}${Array.from({ length: Math.max(0, need - who.length) }, () => `<span class="fl-empty"></span>`).join("")}</div></div></div>`;
}

/* =================================================================
   6. APERÇU DES LIENS DANS LE TCHAT
   ================================================================= */
const ogCache = {};
function linkPrev(text) {
  const m = String(text || "").match(/https?:\/\/[^\s<]+/); if (!m) return "";
  const u = m[0].replace(/[),.!?]+$/, ""), c = ogCache[u];
  if (c === undefined) { ogCache[u] = null; ogLoad(u); }
  return `<a class="og${c ? " on" : ""}" data-og="${esc(u)}" href="${esc(u)}" target="_blank" rel="noopener noreferrer" data-act="noop">${c ? ogInner(c) : ""}</a>`;
}
function ogInner(c) {
  if (!c || !c.title) return "";
  return `${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ""}<span><small>${esc(c.site || "")}</small><b>${esc(c.title)}</b>${c.author ? `<small>${esc(c.author)}</small>` : c.desc ? `<small>${esc(c.desc)}</small>` : ""}</span>`;
}
async function ogLoad(u) {
  try {
    const r = await fetch(OFQ_API + "og?u=" + encodeURIComponent(u)); const j = await r.json();
    ogCache[u] = j && j.title ? j : false;
  } catch (e) { ogCache[u] = false; }
  document.querySelectorAll(".og[data-og]").forEach(a => { if (a.dataset.og === u) { a.innerHTML = ogInner(ogCache[u]); a.classList.toggle("on", !!ogCache[u]); } });
}

/* =================================================================
   7. MODE VACANCES (la flamme et la série sont gardées)
   ================================================================= */
function vacCard() {
  const m = meM(); if (!m) return "";
  const on = onVac(m);
  return `<div class="card v-card"><div class="row between"><div><h3>🏖️ Mode vacances</h3><p class="xs muted" style="margin-top:2px">${on ? `En vacances jusqu'au ${fromKey(m.vac.to).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} : ta série et la flamme du groupe t'attendent.` : "Tu pars ? Ta série de semaines et la flamme du groupe ne bougent pas pendant ce temps."}</p></div>
    <button type="button" class="btn ${on ? "ghost" : "primary"} sm" data-act="${on ? "vacstop" : "vacask"}">${on ? "Je suis rentré" : "Partir"}</button></div></div>`;
}
function vacAsk() {
  openSheet(`<p class="eyebrow">Mode vacances</p><h3 id="sheet-h" style="margin-top:6px">🏖️ Tu rentres quand ?</h3>
    <div class="att-opts" style="margin-top:10px">${[[7, "1 semaine"], [14, "2 semaines"], [21, "3 semaines"], [30, "1 mois"]].map(([d, l]) => `<button type="button" class="att-opt" data-act="vacgo" data-v="${d}"><span>📅</span><b>${l}</b><small class="muted" style="margin-left:auto">${addDays(new Date(), d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</small></button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
}
function vacSet(days) {
  const m = meM(); if (!m) return;
  const vac = days ? { from: todayKey(), to: dKey(addDays(new Date(), days)) } : null;
  const hist = (m.vacs || []).concat(m.vac && !days ? [{ from: m.vac.from, to: todayKey() }] : []).slice(-8);
  profTouch({ vac, vacs: hist });
  closeSheet(null); hardRender();
  if (days) { toast("🏖️ Bonnes vacances ! Ta série est en pause"); if (!isInvisible(state.me)) publish({ k: "prof", n: `🏖️ ${m.name} part en vacances : sa série est en pause` }); }
  else toast("Bon retour 💪");
}
// une semaine passée entièrement en vacances ne casse pas la série
function vacWeek(mid, wkStart) {
  const m = member(mid); if (!m) return false;
  const a = wkStart, b = dKey(addDays(fromKey(wkStart), 6));
  return [].concat(m.vac ? [m.vac] : [], m.vacs || []).some(v => v && v.from && v.to && v.from <= b && v.to >= a && (v.to >= b || v.from <= a) && dayDiff(v.from, v.to) >= 3);
}
function dayDiff(a, b) { return Math.round((fromKey(b) - fromKey(a)) / 864e5); }

/* =================================================================
   8. MINI-JEUX PENDANT LE REPOS
   ================================================================= */
const QUIZ = [
  ["Combien de protéines dans 100 g de blanc de poulet cuit ?", ["~10 g", "~30 g", "~60 g"], 1],
  ["Le muscle le plus gros du corps ?", ["Les pecs", "Les fessiers", "Les biceps"], 1],
  ["Pour prendre du muscle, il faut surtout…", ["Changer d'exercices tout le temps", "Augmenter petit à petit poids ou reps", "S'entraîner tous les jours"], 1],
  ["Les tractions travaillent surtout…", ["Le dos", "Les pecs", "Les jambes"], 0],
  ["Combien de temps de repos entre 2 séries lourdes ?", ["20 s", "2 à 3 min", "10 min"], 1],
  ["Un œuf, c'est combien de protéines ?", ["~6 g", "~20 g", "~1 g"], 0],
  ["Le squat travaille surtout…", ["Quadriceps et fessiers", "Biceps", "Mollets seulement"], 0],
  ["Combien d'heures de sommeil pour bien récupérer ?", ["4 à 5 h", "7 à 9 h", "12 h"], 1],
  ["« RIR 2 » veut dire…", ["Il te reste 2 reps en réserve", "2 séries de plus", "2 min de repos"], 0],
  ["Le développé couché travaille surtout…", ["Les pecs", "Le dos", "Les ischios"], 0],
  ["Pour sécher, le plus important c'est…", ["Les abdos tous les jours", "Manger un peu moins que ce qu'on dépense", "Ne plus manger de pain"], 1],
  ["Le soulevé de terre travaille surtout…", ["La chaîne arrière (dos, fessiers, ischios)", "Les pecs", "Les épaules seulement"], 0],
  ["Combien de séries par muscle et par semaine pour progresser ?", ["1 à 2", "10 à 20", "50"], 1],
  ["La créatine, ça sert à…", ["Gagner un peu de force et de volume", "Perdre du gras", "Dormir mieux"], 0],
  ["Les dips travaillent surtout…", ["Triceps et pecs", "Les mollets", "Le dos"], 0],
  ["Avant une séance lourde, on fait…", ["Rien", "Un échauffement progressif", "Des étirements longs"], 1],
  ["1 L d'eau, c'est combien de calories ?", ["0", "100", "400"], 0],
  ["Le gainage travaille surtout…", ["Les abdos et la sangle du tronc", "Les biceps", "Les mollets"], 0],
  ["Pour les biceps, quel mouvement ?", ["Curl", "Extension à la poulie", "Leg press"], 0],
  ["Combien de calories dans 1 g de gras ?", ["4", "9", "1"], 1]
];
let game = null;
function gameOpen() { arcOpen(); }
function gameOpenOld() {
  openSheet(`<p class="eyebrow">Pendant le repos</p><h3 id="sheet-h" style="margin-top:6px">🎮 Un petit jeu ?</h3>
    <div class="att-opts" style="margin-top:10px"><button type="button" class="att-opt" data-act="gamequiz"><span>🧠</span><b>Quiz muscu</b><small class="muted" style="margin-left:auto">3 questions</small></button>
    <button type="button" class="att-opt" data-act="gamereflex"><span>⚡</span><b>Réflexe</b><small class="muted" style="margin-left:auto">record : ${state.reflexBest ? state.reflexBest + " ms" : "—"}</small></button></div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}
function quizStart() {
  const pool = QUIZ.map((q, i) => i).sort(() => Math.random() - .5).slice(0, 3);
  game = { kind: "quiz", pool, i: 0, ok: 0 };
  quizDraw();
}
function quizDraw(res) {
  const g = game; if (!g || g.kind !== "quiz") return;
  if (g.i >= g.pool.length) {
    state.quizBest = Math.max(state.quizBest || 0, g.ok); save(true);
    openSheet(`<h3 id="sheet-h">🧠 ${g.ok}/3</h3><p class="small muted" style="margin-top:6px">${g.ok === 3 ? "Parfait, t'es un vrai coach 💪" : g.ok === 2 ? "Pas mal du tout !" : "On révise pendant le prochain repos 😄"}</p>
      <div class="acts"><button type="button" class="btn primary" data-act="gamequiz">Rejouer</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
    return;
  }
  const [q, opts, ans] = QUIZ[g.pool[g.i]];
  openSheet(`<p class="eyebrow">Question ${g.i + 1}/3</p><h3 id="sheet-h" style="margin-top:6px">${esc(q)}</h3>
    <div class="att-opts" style="margin-top:10px">${opts.map((o, k) => `<button type="button" class="att-opt${res ? (k === ans ? " good" : k === res.pick ? " bad" : "") : ""}" data-act="gameans" data-v="${k}" ${res ? "disabled" : ""}><b>${esc(o)}</b></button>`).join("")}</div>
    ${res ? `<div class="acts"><button type="button" class="btn primary" data-act="gamenext">${g.i + 1 < 3 ? "Suivante" : "Résultat"}</button></div>` : ""}`);
}
function quizAns(k) { const g = game; if (!g) return; const ok = k === QUIZ[g.pool[g.i]][2]; if (ok) { g.ok++; vib(20); } else vib([40, 40, 40]); quizDraw({ pick: k }); }
function reflexStart() {
  game = { kind: "reflex", state: "wait" };
  openSheet(`<p class="eyebrow">Réflexe</p><h3 id="sheet-h" style="margin-top:6px">⚡ Touche dès que c'est vert</h3>
    <button type="button" class="reflex" id="rx" data-act="gametap">Attends…</button><p class="small muted" id="rx-msg" style="margin-top:8px;text-align:center">Record : ${state.reflexBest ? state.reflexBest + " ms" : "—"}</p>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  game.t = setTimeout(() => { if (!game || game.kind !== "reflex") return; game.state = "go"; game.at = performance.now(); const b = $("#rx"); if (b) { b.classList.add("go"); b.textContent = "MAINTENANT !"; } }, 1200 + Math.random() * 2800);
}
function reflexTap() {
  const g = game; if (!g || g.kind !== "reflex") return;
  const b = $("#rx"), msg = $("#rx-msg");
  if (g.state === "wait") { clearTimeout(g.t); g.state = "done"; if (b) { b.textContent = "Trop tôt 😅 Touche pour rejouer"; b.classList.add("early"); } return; }
  if (g.state === "done") { reflexStart(); return; }
  const ms = Math.round(performance.now() - g.at); g.state = "done";
  const best = !state.reflexBest || ms < state.reflexBest; if (best) { state.reflexBest = ms; save(true); }
  if (b) { b.classList.remove("go"); b.classList.add("res"); b.textContent = `${ms} ms · touche pour rejouer`; }
  if (msg) msg.textContent = best ? "🏆 Nouveau record !" : `Record : ${state.reflexBest} ms`;
}

/* =================================================================
   9. RECORDS DE LA SALLE (+ notif quand quelqu'un en prend un)
   ================================================================= */
function salleBest(skipId) {
  const best = {};
  for (const l of state.logs) {
    if (l.id === skipId) continue;
    for (const [mid, ex] of Object.entries(l.entries || {})) {
      if (!member(mid)) continue;
      for (const [id, sets] of Object.entries(ex || {})) {
        const e = EX[id]; if (!e || !Array.isArray(sets) || e.k === "bw" || e.k === "assist") continue;
        for (const s of sets) { if (!s) continue; const v = e.k === "time" ? num(s.reps) : num(s.kg), r = num(s.reps) || 0; if (!(v > 0)) continue; const sc = e.k === "time" ? v : v * (1 + r / 30); if (!best[id] || sc > best[id].sc) best[id] = { mid, v, r, sc, date: l.date }; }
      }
    }
  }
  return best;
}
function recordsCard() {
  if (!isMe()) return "";
  const best = salleBest(), pop = {};
  for (const l of state.logs) for (const ex of Object.values(l.entries || {})) for (const id of Object.keys(ex || {})) pop[id] = (pop[id] || 0) + 1;
  const rows = Object.entries(best).sort((a, b) => (pop[b[0]] || 0) - (pop[a[0]] || 0));
  if (!rows.length) return "";
  const line = ([id, x]) => { const m = member(x.mid), e = EX[id]; return `<div class="rec-r"><span class="rec-ex">${esc(e.n)}</span><span class="rec-who" data-act="prof" data-id="${esc(x.mid)}" role="button">${avatar(m)}<b>${esc(x.mid === state.me ? "Toi" : m.name)}</b></span><span class="rec-v">${e.k === "time" ? `${fmtInt(x.v)} s` : `${fmt(x.v, 1)} kg${x.r ? ` × ${x.r}` : ""}`}</span></div>`; };
  const mine = rows.filter(r => r[1].mid === state.me).length;
  return `<div class="card v-card"><div class="row between"><h3>👑 Records de la salle</h3><span class="xs muted">${mine ? `${mine} à toi` : ""}</span></div><p class="xs muted" style="margin-top:2px">Le meilleur du groupe sur chaque exercice. Bats-en un : tout le monde est prévenu.</p>
    <div class="rec-list">${rows.slice(0, 6).map(line).join("")}</div>
    ${rows.length > 6 ? `<details class="rec-more"><summary class="small">Voir les ${rows.length} exercices</summary><div class="rec-list">${rows.slice(6).map(line).join("")}</div></details>` : ""}</div>`;
}
// à la fin d'une séance : un record de la salle tombe ? on prévient tout le monde
function salleCheck(made) {
  if (!made || !made.length || isInvisible(state.me)) return;
  const me = meM(); if (!me) return;
  const got = [];
  for (const l of made) {
    const before = salleBest(l.id);
    for (const [id, sets] of Object.entries((l.entries || {})[state.me] || {})) {
      const e = EX[id], prev = before[id]; if (!e || !prev || prev.mid === state.me || e.k === "bw" || e.k === "assist") continue;
      const b = bestSet(sets, e); if (!b) continue;
      const v = e.k === "time" ? num(b.reps) : num(b.kg), sc = e.k === "time" ? v : v * (1 + (num(b.reps) || 0) / 30);
      if (sc > prev.sc + .01) got.push({ id, v, r: num(b.reps) || 0, from: prev.mid });
    }
  }
  if (!got.length) return;
  const g = got[0], e = EX[g.id], from = (member(g.from) || {}).name || "?";
  const n = `👑 ${me.name} prend le record de la salle au ${e.n} (${e.k === "time" ? g.v + " s" : fmt(g.v, 1) + " kg × " + g.r}) à ${from}${got.length > 1 ? ` (+${got.length - 1} autre${got.length > 2 ? "s" : ""})` : ""}`;
  setTimeout(() => { publish({ k: "evt", n: n.slice(0, 180) }).then(() => relayPush()); toast(n, true); }, 2500);
}

/* =================================================================
   10. SONDAGE RAPIDE (« Qui est chaud ce soir ? » en un tap)
   ================================================================= */
// le bouton 🎮 est dans la barre du minuteur, hors de la page
{ const t = document.getElementById("timer"); if (t) t.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b) handleAct(b); }); }
function quickPoll() { chatSend("", { poll: { q: "Qui est chaud ce soir ? 💪", o: ["✅ Oui", "❌ Non", "⏰ Plus tard"], multi: false }, re: null }); }

/* =================================================================
   Actions
   ================================================================= */
function v52Act(act, b) {
  switch (act) {
    case "quickopen": quickSheet(); return true;
    case "quicksave": quickSave(); return true;
    case "guidego": state.guideSeen = true; save(true); demoRun(GUIDE_FIRST); return true;
    case "guideno": state.guideSeen = true; save(true); hardRender(); return true;
    case "nudge": nudge(b.dataset.id); return true;
    case "vacask": vacAsk(); return true;
    case "vacgo": vacSet(+b.dataset.v || 7); return true;
    case "vacstop": vacSet(0); return true;
    case "gameopen": gameOpen(); return true;
    case "gamequiz": quizStart(); return true;
    case "gameans": quizAns(+b.dataset.v); return true;
    case "gamenext": game.i++; quizDraw(); return true;
    case "gamereflex": reflexStart(); return true;
    case "gametap": reflexTap(); return true;
    case "quickpoll": quickPoll(); return true;
    case "dlink": dlinkStart(); return true;
    case "dlater": state.dlSnooze = Date.now() + 864e5; save(true); closeSheet(null); return true;
  }
  return false;
}

/* =================================================================
   11. CONNEXION AVEC DISCORD (le bot donne le rôle « On fait quoi »)
   ================================================================= */
const DL_REDIRECT = "https://med0san.github.io/onfaitquoi/";
let dlName;
let dlChecked = false;
async function dlinkFetch() {
  if (!isMe() || dlName !== undefined) return;
  dlName = null;
  try { const j = await (await fetch(OFQ_API + "dlink/" + grpKey() + "/" + encodeURIComponent(state.me))).json(); dlName = j.name || null; dlChecked = true; if (dlName) { const c = $("#dl-card"); if (c) c.outerHTML = dlinkCard(); } } catch (e) {}
}
// fenêtre pour ceux qui n'ont pas encore relié leur Discord (revient tous les jours avec « Plus tard »)
async function dlinkNag() {
  if (!isMe() || Date.now() < (state.dlSnooze || 0)) return;
  await dlinkFetch();
  if (!dlChecked || dlName) return;
  if (document.querySelector("#sheet.on") || document.getElementById("call") || document.getElementById("wrapped") || document.body.classList.contains("demo-on")) { setTimeout(dlinkNag, 20000); return; }
  openSheet(`<div style="text-align:center"><div style="font-size:46px">🎮</div><h3 id="sheet-h" style="margin-top:6px">Relie ton compte Discord</h3>
    <p class="small muted" style="margin-top:8px">En 2 touches : le bot te donne le rôle « On fait quoi », ton rôle de niveau, le rôle 🏋️ À la salle quand tu y es, et tu peux utiliser /fait, /ajoute ou /relance sur le serveur.</p></div>
    <div class="acts"><button type="button" class="btn primary" data-act="dlink">Connecter mon Discord</button><button type="button" class="btn ghost" data-act="dlater">Plus tard</button></div>`);
}
setTimeout(dlinkNag, 6000);
function dlinkCard() {
  if (!isMe()) return "";
  dlinkFetch();
  return `<div class="card v-card" id="dl-card"><div class="row between"><div><h3>🎮 Discord</h3><p class="xs muted" style="margin-top:2px">${dlName ? `Connecté : <b>${esc(dlName)}</b> · rôle « On fait quoi » sur le serveur` : "Connecte ton compte : le bot te donne le rôle « On fait quoi » tout seul."}</p></div>
    <button type="button" class="btn ${dlName ? "ghost" : "primary"} sm" data-act="dlink">${dlName ? "Refaire" : "Connecter"}</button></div></div>`;
}
async function dlinkStart() {
  try {
    const r = await fetch(OFQ_API + "dlink/" + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "x-ofq-key": state.wkey || "" } });
    const j = await r.json(); if (!j.code || !j.app) throw new Error();
    location.href = `https://discord.com/oauth2/authorize?client_id=${j.app}&response_type=token&scope=identify&redirect_uri=${encodeURIComponent(DL_REDIRECT)}&state=${j.code}`;
  } catch (e) { toast("Pas de connexion, réessaie"); }
}
// retour de Discord (peut arriver dans le navigateur, même sans être connecté à l'appli)
(async () => {
  const h = new URLSearchParams((location.hash || "").slice(1));
  if (!h.get("state") || !(h.get("access_token") || h.get("error"))) return;
  location.hash = "";   // (la fonction history() de l'appli cache window.history)
  const box = document.createElement("div"); box.className = "dl-done"; box.innerHTML = `<div><p class="small">Connexion à Discord…</p></div>`; document.body.appendChild(box);
  let msg;
  if (h.get("error")) msg = "Connexion annulée.";
  else try {
    const r = await fetch(OFQ_API + "dlink/finish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: h.get("access_token"), code: h.get("state") }) });
    const j = await r.json();
    msg = !j.ok ? (j.error === "expired" ? "Le lien a expiré : recommence depuis l'appli (Moi › Discord)." : "Ça n'a pas marché, recommence depuis l'appli.")
      : j.role ? `✅ ${esc(j.name)} est relié à ${esc(j.member)}. Le rôle « On fait quoi » t'a été donné sur le serveur.`
      : j.why === "notmember" ? `✅ ${esc(j.name)} est relié à ${esc(j.member)}, mais tu n'es pas encore sur le serveur Discord : rejoins-le, puis refais la connexion pour avoir le rôle.`
      : `✅ ${esc(j.name)} est relié à ${esc(j.member)}. Le rôle sera ajouté par Med.`;
    dlName = j.ok ? j.name : dlName;
  } catch (e) { msg = "Pas de connexion, réessaie."; }
  box.innerHTML = `<div><h3>🎮 Discord</h3><p class="small" style="margin-top:8px">${msg}</p><p class="xs muted" style="margin-top:8px">Tu peux revenir dans l'appli.</p><button type="button" class="btn primary sm" style="margin-top:12px">OK</button></div>`;
  box.querySelector("button").onclick = () => { box.remove(); if (typeof hardRender === "function") hardRender(); };
})();
