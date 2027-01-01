/* =================================================================
   PLUS : séance express, historique d'exercice, mensurations,
   courses (marathon), trophées, eau, écran allumé.
   ================================================================= */

/* ---------- séance express (≈ 40 min) ---------- */
/* garde les gros mouvements + les 2 premiers compléments, saute les bonus, repos −30 % sur les compléments */
function slotActive(d, i) {
  if (d && d.hurtOff && d.hurtOff[i]) return false;   // mode blessure
  if (easeStop(d, i) && !easeUsed(d, state.me, i)) return false;   // v88 : exercice sauté
  if (!d || !d.express) return true;
  const items = SESSIONS[d.sessionId].items, it = items[i];
  if (it[2]) return false;
  if (it[1] === "main") return true;
  let n = 0; for (let j = 0; j < i; j++) if (items[j][1] !== "main" && !items[j][2]) n++;
  return n < 2;
}
function expressRest(rest, slot) { return state.draft && state.draft.express && slot !== "main" ? Math.max(45, Math.round(rest * .7 / 15) * 15) : rest; }

/* ---------- historique d'un exercice ---------- */
function exHistSheet(exId) {
  const e = EX[exId], who = state.members.filter(m => history(m.id, exId, 1).length);
  let h = `<p class="eyebrow">Historique · ${esc(e.m)}</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">${esc(e.n)}</h3>`;
  if (!who.length) return h + `<p class="small muted" style="margin-top:12px">Pas encore fait. Après ta première séance, tu verras ici ta courbe de force et toutes tes séries.</p><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
  who.forEach(m => {
    const hs = history(m.id, exId, 30).reverse(), vals = hs.map(x => x.best), best = Math.max(...vals);
    const first = vals[0], last = vals[vals.length - 1], gain = first ? (last - first) / first * 100 : 0;
    const W = 300, H = 90, P = 8, lo = Math.min(...vals) * .97, hi = best * 1.02 || 1;
    const X = i => P + (vals.length < 2 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (vals.length - 1)), Y = v => H - P - (v - lo) / (hi - lo || 1) * (H - 2 * P);
    const pts = vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
    h += `<div class="card" style="margin-top:14px"><div class="row between"><span class="row">${avatar(m)}<b>${esc(m.name)}</b></span><span class="tag ${gain > 0 ? "main" : ""}">${gain >= 0 ? "+" : ""}${fmt(gain)} %</span></div>
      <svg viewBox="0 0 ${W} ${H}" class="hist-svg" role="img" aria-label="Courbe du max estimé de ${esc(m.name)}"><polyline points="${P},${H - P} ${pts} ${X(vals.length - 1).toFixed(1)},${H - P}" fill="rgba(198,241,157,.12)" stroke="none"/><polyline points="${pts}" fill="none" stroke="${esc(m.color)}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${vals.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${v === best ? 4.5 : 2.5}" fill="${v === best ? "#a78bfa" : esc(m.color)}"/>`).join("")}</svg>
      <p class="xs muted">Max estimé : <b style="color:var(--ink)">${fmt(last)} kg</b> · meilleur ${fmt(best)} kg · ${hs.length} séance${hs.length > 1 ? "s" : ""}</p>
      <div style="margin-top:8px">${hs.slice(-6).reverse().map(x => `<div class="line"><span>${esc(shortDate(x.date))}</span><span class="small">${x.sets.map(s => setTxt(s, e)).join(" · ")}${easeMark(m.id, x.date, exId) ? " 🩹" : ""}${x.rir != null ? ` <span class="muted">· RIR ${x.rir >= 3 ? "3+" : x.rir}</span>` : ""}</span></div>`).join("")}</div></div>`;
  });
  return h + `<p class="xs dim" style="margin-top:8px">Max estimé = la charge que tu pourrais soulever une fois (formule d'Epley). Point violet : ton meilleur.</p><div class="acts"><button type="button" class="btn ghost" data-act="tuto" data-id="${exId}">Voir la vidéo</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}

/* ---------- mensurations ---------- */
const MEAS = [["taille", "Tour de taille", "au nombril, ventre relâché"], ["hanches", "Hanches / fessiers", "au plus large des fesses"], ["cuisse", "Cuisse", "15 cm au-dessus du genou"], ["bras", "Bras", "biceps contracté"], ["poitrine", "Poitrine", "sous les aisselles"]];
function measCard(m) {
  const ms = m.meas || [], last = ms[ms.length - 1], first = ms[0];
  const lower = m.goal === "seche";
  let h = `<div class="card" style="background:rgba(0,0,0,.2)"><div class="row between"><b>Mensurations</b>${last ? `<span class="xs muted">${esc(shortDate(last.d))}</span>` : ""}</div>`;
  if (!last) h += `<p class="small muted" style="margin-top:8px">La balance ne dit pas tout : en sèche, le tour de taille${lower ? ", des hanches et des cuisses" : ""} montre si c'est bien du gras qui part. Mesure-toi un lundi matin sur deux, au même endroit.</p>`;
  else h += `<div class="meas">${MEAS.filter(([k]) => last[k]).map(([k, lab]) => { const f = first && first !== last ? first[k] : null, dv = f ? last[k] - f : null, good = dv != null && (k === "bras" || k === "poitrine" ? (m.goal === "pdm" ? dv > 0 : dv >= 0) : (m.goal === "pdm" ? true : dv < 0)); return `<div class="tile"><div class="v">${fmt(last[k])}<small>cm</small></div><div class="k">${esc(lab)}${dv != null && Math.abs(dv) >= .1 ? ` <b style="color:${good ? "var(--lime)" : "var(--amber)"}">${dv > 0 ? "+" : ""}${fmt(dv)}</b>` : ""}</div></div>`; }).join("")}</div>
      ${first && first !== last ? `<p class="xs dim" style="margin-top:8px">Écart depuis le ${esc(shortDate(first.d))}${m.marathon && last.cuisse && first.cuisse && last.cuisse < first.cuisse ? " · les cuisses fondent : l'opération bas du corps avance." : ""}</p>` : ""}`;
  return h + `<button type="button" class="btn ghost sm" style="margin-top:10px" data-act="meas" data-id="${esc(m.id)}">${last ? "Nouvelle mesure" : "Ajouter mes mesures"}</button></div>`;
}
function measSheet(mid) {
  const m = member(mid), last = (m.meas || []).slice(-1)[0] || {};
  return `<p class="eyebrow">${esc(m.name)}</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">Mensurations du jour</h3>
    <p class="small muted" style="margin-top:6px">Mètre ruban souple, le matin à jeun, sans serrer. Laisse vide ce que tu ne mesures pas.</p>
    ${MEAS.map(([k, lab, how]) => `<div style="margin-top:12px"><label class="lbl" for="ms-${k}">${esc(lab)} <span class="muted">(${esc(how)})</span></label><input class="input" id="ms-${k}" inputmode="decimal" placeholder="${last[k] ? fmt(last[k]) : "cm"}"></div>`).join("")}
    <div class="acts"><button type="button" class="btn primary" data-act="meassave" data-id="${esc(mid)}">Enregistrer</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
function saveMeas(mid) {
  const m = member(mid), o = { d: todayKey() }; let n = 0;
  MEAS.forEach(([k]) => { const v = num((document.getElementById("ms-" + k) || {}).value); if (v && v > 10 && v < 250) { o[k] = v; n++; } });
  if (!n) { toast("Entre au moins une mesure"); return false; }
  m.meas = (m.meas || []).filter(x => x.d !== o.d).concat(o).slice(-40);
  touch(m); profDirty(m); save(true); return true;
}

/* ---------- courses (marathon) ---------- */
const RUNT = { foot: "Footing", frac: "Fractionné", long: "Sortie longue", tapis: "Tapis" };
const parseDur = s => { s = String(s || "").trim().replace(",", "."); if (!s) return null; if (/^\d+(\.\d+)?$/.test(s)) return +s * 60; const p = s.split(/[:h'm]/).filter(Boolean).map(Number); if (p.some(isNaN)) return null; return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : null; };
const fmtDur = s => { s = Math.round(s); const h = Math.floor(s / 3600), mi = Math.floor(s % 3600 / 60), se = s % 60; return h ? `${h} h ${pad(mi)}` : `${mi}:${pad(se)}`; };
const pace = (km, s) => { const p = s / km; return `${Math.floor(p / 60)}:${pad(Math.round(p % 60) % 60)} /km`; };
const runsOf = mid => (state.runs || []).filter(r => r.mid === mid && !(state.deleted || []).includes(r.id)).sort((a, b) => a.d < b.d ? -1 : 1);
function marathonPred(mid) {
  /* Riegel (1981) : T2 = T1 × (D2 / D1)^1,06, à partir de la meilleure course de 5 km ou plus des 8 dernières semaines */
  const from = dKey(addDays(new Date(), -56)), rs = runsOf(mid).filter(r => r.d >= from && r.km >= 5 && r.type !== "frac");
  if (!rs.length) return null;
  let best = null; rs.forEach(r => { const t = r.s * Math.pow(42.195 / r.km, 1.06); if (!best || t < best.t) best = { t, r }; });
  return best;
}
function runCard(m) {
  if (!m.marathon && !runsOf(m.id).length) return "";
  const rs = runsOf(m.id), mon = monday(new Date());
  const weeks = [...Array(8)].map((_, i) => { const a = addDays(mon, -7 * (7 - i)), b = addDays(a, 6); return { a, km: rs.filter(r => r.d >= dKey(a) && r.d <= dKey(b)).reduce((x, r) => x + r.km, 0) }; });
  const mx = Math.max(10, ...weeks.map(w => w.km)), pr = marathonPred(m.id), longest = rs.reduce((a, r) => Math.max(a, r.km), 0);
  const goalLong = Math.min(4 + weekNo(), 18);
  let h = `<h2>Course${m.marathon ? " · objectif marathon" : ""}</h2><div class="card">
    <div class="grid2"><div class="tile"><div class="v">${fmt(weeks[7].km)}<small>km</small></div><div class="k">cette semaine</div></div><div class="tile"><div class="v">${fmt(longest)}<small>km</small></div><div class="k">plus longue sortie</div></div></div>
    <div class="runbars" aria-label="Kilomètres par semaine, 8 dernières semaines">${weeks.map((w, i) => `<div><i style="height:${Math.max(3, w.km / mx * 100)}%;background:${i === 7 ? "var(--lime)" : "rgba(198,241,157,.4)"}"></i><span>${w.km ? fmt(w.km) : ""}</span></div>`).join("")}</div>
    <p class="xs dim" style="margin-top:4px">Kilomètres par semaine, sur 8 semaines. Augmente de 10 % maximum d'une semaine à l'autre pour éviter les blessures.</p>`;
  if (pr) h += `<div class="pred"><span class="xs muted">Temps marathon prédit</span><b>${fmtDur(pr.t)}</b><span class="xs muted">d'après ${fmt(pr.r.km)} km en ${fmtDur(pr.r.s)} le ${esc(shortDate(pr.r.d))} (formule de Riegel). Ça suppose d'avoir fait l'entraînement long : avant 30 km de sortie longue, c'est optimiste.</span></div>`;
  else if (m.marathon) h += `<p class="small muted" style="margin-top:10px">Note une course de 5 km ou plus : l'appli prédit ton temps au marathon.</p>`;
  if (m.marathon) h += `<p class="small" style="margin-top:10px">Sortie longue de la semaine : <b>${goalLong} km</b>${longest >= goalLong ? " ✓" : ""}.</p>`;
  if (rs.length) h += `<div style="margin-top:10px">${rs.slice(-4).reverse().map(r => `<div class="line"><span>${esc(shortDate(r.d))} · ${esc(RUNT[r.type] || "Course")}</span><span class="small">${fmt(r.km)} km · ${fmtDur(r.s)} · ${pace(r.km, r.s)} <button type="button" class="linkbtn" data-act="rundel" data-id="${esc(r.id)}" aria-label="Supprimer cette course">✕</button></span></div>`).join("")}</div>`;
  return h + `<button type="button" class="btn primary block" style="margin-top:12px" data-act="run" data-id="${esc(m.id)}">Noter une course</button></div>`;
}
function runSheet(mid) {
  return `<p class="eyebrow">${esc(member(mid).name)}</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">Noter une course</h3>
    <div class="seg" role="group" aria-label="Type" style="margin-top:12px" id="run-type">${Object.entries(RUNT).map(([k, l], i) => `<button type="button" data-rt="${k}" aria-pressed="${i === 0}">${l}</button>`).join("")}</div>
    <div class="grid2" style="margin-top:12px"><div><label class="lbl" for="run-km">Distance (km)</label><input class="input" id="run-km" inputmode="decimal" placeholder="8,5"></div><div><label class="lbl" for="run-t">Durée (min ou h:mm:ss)</label><input class="input" id="run-t" inputmode="text" placeholder="52:30"></div></div>
    <div style="margin-top:12px"><label class="lbl" for="run-d">Date</label><input class="input" id="run-d" type="date" value="${todayKey()}" max="${todayKey()}"></div>
    <p class="xs dim" style="margin-top:8px" id="run-pace">L'allure se calcule toute seule.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="runsave" data-id="${esc(mid)}">Enregistrer</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-rt]"); if (!b) return; e.stopPropagation(); b.parentNode.querySelectorAll("[data-rt]").forEach(x => x.setAttribute("aria-pressed", x === b)); }, true);
document.addEventListener("input", e => {
  if (e.target.id !== "run-km" && e.target.id !== "run-t") return;
  const km = num($("#run-km").value), s = parseDur($("#run-t").value), el = $("#run-pace");
  if (el) el.textContent = km && s ? `Allure : ${pace(km, s)} · ${fmt(km / (s / 3600))} km/h` : "L'allure se calcule toute seule.";
});
function saveRun(mid) {
  const km = num($("#run-km").value), s = parseDur($("#run-t").value), d = $("#run-d").value || todayKey(), tb = document.querySelector("#run-type [aria-pressed=true]");
  if (!km || km <= 0 || km > 100) { toast("Distance invalide"); return null; }
  if (!s || s < 60 || s > 8 * 3600) { toast("Durée invalide (ex. 52:30 ou 45)"); return null; }
  if (s / km < 150) { toast("Moins de 2:30 par km ? Vérifie la durée"); return null; }
  const r = { id: uid(), mid, d: d > todayKey() ? todayKey() : d, km, s, type: tb ? tb.dataset.rt : "foot" };
  state.runs = (state.runs || []).concat(r);
  save(true); schedulePush();
  const m = member(mid);
  if (m.invisible) publish({ k: "run", run: r });
  else publish({ k: "run", run: r, n: `${m.name} a couru ${fmt(km)} km (${pace(km, s)})` }).then(() => relayPush());
  return r;
}

/* ---------- trophées ---------- */
// séances faites avant l'appli (passages Fitness Park) : comptent dans les totaux, pas dans l'historique
const PRE_YEAR = 2026;
function preOf(mid) { const m = member(mid); return Math.max(0, Math.round(+(m && m.pre) || 0)); }
function trophyStats(mid) {
  const ls = state.logs.filter(l => l.entries && l.entries[mid]), days = new Set(ls.map(l => l.date));
  const prs = ls.reduce((a, l) => a + ((l.prs && l.prs[mid]) || []).length, 0), rs = allRuns(mid), run = rs.filter(r => !r.walk), m = member(mid);
  const byWeek = {}; ls.forEach(l => { const k = dKey(monday(fromKey(l.date))); (byWeek[k] = byWeek[k] || new Set()).add(l.date); });
  const mealDays = new Set((state.meals || []).filter(x => x.mid === mid).map(x => x.day)).size;
  return { mid, n: days.size + preOf(mid), prs, t: tonnage(ls, mid), streak: streakWeeks(mid), fullWeek: Object.values(byWeek).some(s => s.size >= 6), mealDays, runs: run.length, longRun: run.reduce((a, r) => Math.max(a, r.km), 0), longWalk: rs.filter(r => r.walk || r.slow).reduce((a, r) => Math.max(a, r.km), 0), ref: !!(m && m.ref && member(m.ref)), recruits: state.members.filter(x => x.ref === mid).length, weighs: (m.weights || []).length, meas: (m.meas || []).length, early: ls.some(l => new Date(l.ts).getHours() < 9) };
}
const TROPHIES = [
  ["first", "🏁", "Première séance", "Faire sa première séance", s => s.n >= 1],
  ["s10", "🔟", "Habitué", "10 séances", s => s.n >= 10],
  ["s25", "💪", "Régulier", "25 séances", s => s.n >= 25],
  ["s50", "🏋️", "Machine", "50 séances", s => s.n >= 50],
  ["s100", "👑", "Légende du Park", "100 séances", s => s.n >= 100],
  ["pr1", "⚡", "Premier record", "Battre un record", s => s.prs >= 1],
  ["pr10", "🔥", "En feu", "10 records", s => s.prs >= 10],
  ["pr50", "🌋", "Inarrêtable", "50 records", s => s.prs >= 50],
  ["w2", "📆", "Lancé", "2 semaines d'affilée", s => s.streak >= 2],
  ["w4", "🗓️", "Un mois sans lâcher", "4 semaines d'affilée", s => s.streak >= 4],
  ["w12", "🧱", "Discipline", "12 semaines d'affilée", s => s.streak >= 12],
  ["full", "🎯", "Semaine parfaite", "6 séances dans la même semaine", s => s.fullWeek],
  ["t10", "🏗️", "10 tonnes", "Soulever 10 t au total", s => s.t >= 10000],
  ["t100", "🚛", "100 tonnes", "Soulever 100 t au total", s => s.t >= 100000],
  ["meal7", "🥗", "Assiette suivie", "Noter ses repas 7 jours", s => s.mealDays >= 7],
  ["weigh10", "⚖️", "Rigoureux", "10 pesées", s => s.weighs >= 10],
  ["meas", "📏", "Mètre ruban", "Prendre ses mensurations", s => s.meas >= 1],
  ["run1", "👟", "Premier footing", "Noter une course", s => s.runs >= 1],
  ["run10k", "🏃", "10 bornes", "Courir 10 km d'un coup", s => s.longRun >= 10],
  ["semi", "🥈", "Semi-marathon", "Courir 21,1 km", s => s.longRun >= 21.0975],
  ["marathon", "🥇", "Marathonien", "Courir 42,2 km", s => s.longRun >= 42.195],
  ["early", "🌅", "Lève-tôt", "Une séance avant 9 h", s => s.early],
  ["walk10k", "🚶", "Marcheur", "10 km de marche d'un coup", s => s.longWalk >= 10],
  ["recruit", "🤝", "Recruteur", "Faire venir un pote dans le groupe", s => s.recruits >= 1],
  ["filleul", "🆕", "Parrainé", "Dire qui t'a fait venir", s => s.ref]
];
function trophiesOf(mid) { const s = trophyStats(mid); return TROPHIES.map(([id, ic, n, d, f]) => ({ id, ic, n, d, ok: !!f(s) })); }
function trophyCard(mid) {
  const t = trophiesOf(mid), got = t.filter(x => x.ok).length;
  return `<h2>Trophées</h2><div class="card"><div class="row between"><span class="small muted">${got} sur ${t.length} débloqués</span><span class="tag ${got ? "vio" : ""}">${Math.round(got / t.length * 100)} %</span></div>
    <div class="bar" style="margin-top:8px"><i style="width:${got / t.length * 100}%;background:linear-gradient(90deg,var(--violet),var(--lime))"></i></div>
    <div class="troph">${t.map(x => `<div class="tr${x.ok ? " ok" : ""}" title="${esc(x.d)}"><span class="ic">${x.ok ? x.ic : "🔒"}</span><b>${esc(x.n)}</b><small>${esc(x.d)}</small></div>`).join("")}</div></div>`;
}
/* à appeler après une action qui peut débloquer : annonce les nouveaux */
function checkTrophies(mid) {
  if (!mid || mid === "all" || !member(mid)) return;
  state.trophSeen = state.trophSeen || {};
  const seen = new Set(state.trophSeen[mid] || []), now = trophiesOf(mid).filter(x => x.ok);
  if (!state.trophSeen[mid]) { state.trophSeen[mid] = now.map(x => x.id); save(true); return; }  // première fois : pas de rafale
  const fresh = now.filter(x => !seen.has(x.id));
  if (!fresh.length) return;
  state.trophSeen[mid] = now.map(x => x.id); save(true);
  setTimeout(() => {
    confetti(["#ffcf5c", "#a78bfa", "#c6f19d", "#ffffff"]); vib([40, 30, 40, 30, 160]);
    if ($("#sheet").classList.contains("on")) { toast(`${fresh[0].ic} Trophée débloqué : ${fresh[0].n}${fresh.length > 1 ? ` (+${fresh.length - 1})` : ""}`, true); return; }
    openSheet(`<div class="tr-pop"><div class="big">${fresh[0].ic}</div><p class="eyebrow" style="margin-top:8px">Trophée débloqué${fresh.length > 1 ? ` · +${fresh.length - 1} autre${fresh.length > 2 ? "s" : ""}` : ""}</p><h3 id="sheet-h" style="font-size:26px;margin-top:4px">${esc(fresh[0].n)}</h3><p class="muted" style="margin-top:6px">${esc(fresh[0].d)}</p>${fresh.slice(1).map(x => `<p class="small" style="margin-top:8px">${x.ic} ${esc(x.n)}</p>`).join("")}</div><div class="acts"><button type="button" class="btn primary" data-close>Trop bien</button></div>`);
    speak(`Trophée débloqué : ${fresh[0].n}`);
  }, 1300);
}

/* ---------- eau ---------- */
function waterGoal(m) { return Math.round((curWeight(m) * 35 + (sessionFor(todayKey()) ? 500 : 0)) / 250) * 250; }
function waterCard(m) {
  const tk = todayKey(), ml = ((state.water || {})[m.id] || {})[tk] || 0, g = waterGoal(m), n = Math.ceil(g / 250);
  return `<div class="card"><div class="row between"><h3>Eau</h3><span class="small"><b>${fmt(ml / 1000, 2)}</b> / ${fmt(g / 1000, 2)} L</span></div>
    <div class="glasses" aria-label="${Math.floor(ml / 250)} verres sur ${n}">${[...Array(n)].map((_, i) => `<i class="${i < Math.floor(ml / 250) ? "on" : ""}"></i>`).join("")}</div>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn ghost sm" data-act="water" data-id="${esc(m.id)}" data-v="250">+ 1 verre</button><button type="button" class="btn ghost sm" data-act="water" data-id="${esc(m.id)}" data-v="500">+ 50 cl</button>${ml ? `<button type="button" class="btn ghost sm" data-act="water" data-id="${esc(m.id)}" data-v="-250" aria-label="Enlever un verre">−</button>` : ""}</div>
    <p class="xs dim" style="margin-top:8px">35 ml par kilo${sessionFor(tk) ? ", + 50 cl les jours de séance" : ""}. En sèche, l'eau aide aussi à tenir la faim.</p></div>`;
}
function addWater(mid, v) {
  state.water = state.water || {}; const w = state.water[mid] = state.water[mid] || {}, tk = todayKey();
  const before = w[tk] || 0; w[tk] = Math.max(0, before + v);
  Object.keys(w).forEach(k => { if (k < dKey(addDays(new Date(), -30))) delete w[k]; });
  save(true);
  const g = waterGoal(member(mid));
  if (before < g && w[tk] >= g) { confetti(["#8fd3ff", "#ffffff"]); toast("Objectif d'eau atteint 💧"); }
}

/* ---------- écran allumé pendant la séance (iPhone / navigateur) ---------- */
let wakeLock = null;
async function keepAwake(on) {
  if (NATIVE || !("wakeLock" in navigator)) return;
  try {
    if (on && !wakeLock) { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); }
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && state.draft && draftHasData() && state.draft.date === todayKey()) keepAwake(true); });

/* ---------- rattrapage : séances faites mais pas notées ---------- */
/* Les charges sont estimées en interpolant entre la séance d'avant et celle d'après sur le même exercice
   (ou reprises de la dernière connue). Un record est compté si l'estimation dépasse le meilleur d'avant. */
function missedDays(mid) {
  const out = [], tk = todayKey();
  for (let d = fromKey(state.start); dKey(d) < tk; d = addDays(d, 1)) { const k = dKey(d); if (dayStatus(k, mid) === "miss") out.push(k); }
  return out;
}
function realSets(mid, id) {
  return state.logs.filter(l => l.entries && l.entries[mid] && l.entries[mid][id] && l.entries[mid][id].length)
    .map(l => ({ ts: l.ts || fromKey(l.date).getTime() + 18 * 36e5, date: l.date, sets: l.entries[mid][id] })).sort((a, b) => a.ts - b.ts);
}
function pickEx(mid, sid, i) {
  /* l'exercice qu'il fait vraiment à cette place (s'il remplace souvent la machine) */
  const def = resolveEx(SESSIONS[sid].items[i][0], mid), opts = [def].concat((GROUPS[EX[def].g] || []).filter(x => x !== def));
  for (let j = state.logs.length - 1; j >= 0; j--) { const l = state.logs[j]; if (l.sessionId === sid && l.entries && l.entries[mid]) { const hit = opts.find(x => l.entries[mid][x]); if (hit) return hit; } }
  return def;
}
function estimateSets(m, id, slot, ts) {
  const e = EX[id], t = target(m.goal, slot, e), top = topReps(t.reps) || 10, low = parseInt(String(t.reps), 10) || top;
  const hs = realSets(m.id, id), prev = [...hs].reverse().find(h => h.ts < ts), next = hs.find(h => h.ts > ts);
  const topOf = h => { const b = bestSet(h.sets, e); return { kg: b.kg || 0, reps: b.reps || low }; };
  let kg, reps;
  if (prev && next) {
    const a = topOf(prev), b = topOf(next), f = (ts - prev.ts) / (next.ts - prev.ts);
    if (e.k === "time" || e.k === "bw") { kg = a.kg; reps = Math.round(a.reps + (b.reps - a.reps) * f); }
    else if (Math.abs(b.kg - a.kg) < 1e-6) { kg = a.kg; reps = Math.round(a.reps + (b.reps - a.reps) * f); }
    else { kg = roundLoad(a.kg + (b.kg - a.kg) * f, e.k); reps = kg === a.kg ? Math.min(top, a.reps + (f > .5 ? 1 : 0)) : kg === b.kg ? b.reps : Math.round((low + top) / 2); }
  } else if (prev) { const a = topOf(prev); kg = a.kg; reps = a.reps; }
  else if (next) { const b = topOf(next); kg = b.kg; reps = b.reps; }
  else { kg = e.k === "bw" || e.k === "time" ? 0 : startLoad(m, id); reps = e.k === "time" ? (parseInt(String(t.reps), 10) || 30) : low; }
  reps = Math.max(1, reps || low);
  return [...Array(t.sets)].map((_, s) => ({ kg: kg || 0, reps: s === t.sets - 1 && reps > low && e.k !== "time" ? reps - 1 : reps }));
}
function backfill(mid, days) {
  const m = member(mid); if (!m || !days.length) return { n: 0, prs: 0 };
  let nPr = 0; const made = [];
  days.slice().sort().forEach(k => {
    const sid = sessionFor(k, mid); if (!sid || dayStatus(k, mid) !== "miss") return;
    const ts = fromKey(k).getTime() + 18 * 36e5, ex = {}, prs = [];
    items(sid, m.goal).forEach(it => {
      const id = pickEx(mid, sid, it.i); if (ex[id]) return;
      const sets = estimateSets(m, id, it.slot, ts); ex[id] = sets;
      const prev = prevBest(mid, id, ts), e = EX[id];
      if (prev && e.k !== "time" && e1rm(bestSet(sets, e), e) > e1rm(prev, e) + 0.01) prs.push(id);
    });
    const l = { id: uid(), by: owner(), date: k, ts, sessionId: sid, name: SESSIONS[sid].name, entries: { [mid]: ex }, prs: prs.length ? { [mid]: prs } : {}, est: 1 };
    state.logs.push(l); state.logs.sort((a, b) => a.ts - b.ts); made.push(l); nPr += prs.length;
  });
  save(true);
  made.forEach(l => publish({ k: "log", log: l }));
  schedulePush(800);
  return { n: made.length, prs: nPr };
}
const bfAsk = mid => missedDays(mid).filter(k => !((state.bfNo || {})[mid] || []).includes(k));
function bfSkip(mid, days) { state.bfNo = state.bfNo || {}; state.bfNo[mid] = [...new Set((state.bfNo[mid] || []).concat(days))].slice(-120); }
function backfillSheet(mid, pre) {
  const days = pre ? missedDays(mid) : bfAsk(mid), m = member(mid);
  if (!days.length) return `<h3 id="sheet-h">Rien à rattraper</h3><p class="muted" style="margin-top:8px">Toutes tes séances prévues sont notées.</p><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
  return `<p class="eyebrow">${esc(m.name)} · rattrapage</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">Séances faites mais pas notées</h3>
    <p class="small muted" style="margin-top:6px">Coche les jours où tu es venu. L'appli estime tes charges entre ta séance d'avant et celle d'après sur chaque exercice. Ces séances sont marquées « estimée ».</p>
    <div class="bf-list">${days.map(k => `<label class="bf"><input type="checkbox" value="${k}"${!pre || pre.includes(k) ? " checked" : ""}><span><b>${esc(longDate(k))}</b><small>${esc(SESSIONS[sessionFor(k, mid)].name)}</small></span></label>`).join("")}</div>
    <div class="acts"><button type="button" class="btn primary" data-act="bfgo" data-id="${esc(mid)}">Rattraper</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
/* rattrapage demandé par Med (11 déc.) : tout sauf le dimanche 6 et le mardi 8 décembre */
function migrateMed() {
  state.mig = state.mig || {};
  if (state.mig.bfMed || state.me !== "med") return;
  state.mig.bfMed = 1;
  const skip = ["2026-12-06", "2026-12-08"];
  bfSkip("med", skip);
  const days = missedDays("med").filter(k => !skip.includes(k));
  const r = backfill("med", days);
  save(true);
  if (r.n) { softRender(); setTimeout(() => { toast(`${r.n} séance${r.n > 1 ? "s" : ""} rattrapée${r.n > 1 ? "s" : ""}${r.prs ? ` · ${r.prs} record${r.prs > 1 ? "s" : ""}` : ""}`, r.prs > 0); confetti(["#a78bfa", "#c6f19d", "#ffffff"]); }, 600); }
}
