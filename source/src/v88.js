/* =================================================================
   v88 : 🩹 « Mal ou faible ? » dans chaque exercice
   1er janv. : développé épaules avec une épaule qui fait mal, l'appli proposait 60 kg après 52,5.
   Tout reste sur ce téléphone (state.ease, state.easeLog) : rien n'est envoyé au groupe ni au serveur.
   ================================================================= */
const EASE = {
  faible: { ic: "😮‍💨", n: "Faible aujourd'hui", f: .85, rir: 3, days: 0 },
  mal: { ic: "🩹", n: "J'ai un peu mal", f: .6, rir: 4, days: 6 },
  max: { ic: "✋", n: "Charge max", f: 1, rir: 3, days: 6 }
};
const isLift = e => !!e && e.k !== "bw" && e.k !== "time";
function easeOf(exId) {
  if (!isMe() || !EX[exId] || draftLate()) return null;
  const x = state.ease && state.ease[exId]; if (x && x.m === state.me && x.until >= todayKey() && EASE[x.t]) return x;
  return hurtOn() && hurtBad(exId) ? { t: "mal", auto: 1, until: state.hurt.until } : null;   // exercice déjà commencé quand le mode blessure a été mis
}
const easeStop = (d, i) => !!(d && d.stop && d.stop[slotEx(d, i)]);
// séries réellement faites : on n'y touche jamais
const easeUsed = (d, mid, i) => { const a = ((d && d.sets && d.sets[mid]) || {})[i] || []; let n = 0; a.forEach((s, k) => { if (s && (s.done || num(s.reps))) n = k + 1; }); return n; };
const scaleReps = (r, f) => String(r).replace(/\d+/g, x => Math.max(1, Math.round(+x * f)));
// objectif du jour (tgt) adapté à l'exercice n° i ; x : essai d'un choix, pour l'aperçu de la fenêtre
function easeTgt(t, m, i, ov, x) {
  const d = state.draft; if (!d || !m || m.id !== state.me) return t;
  const exId = slotEx(d, i), e = EX[exId], done = easeUsed(d, m.id, i);
  if (x === undefined) { if (easeStop(d, i)) { t.sets = done; return t; } x = easeOf(exId); }
  if (!x || !e) return t;
  const E = EASE[x.t]; t.ease = x; t.evKg = ov && !ov.soft && ov.kg || null;
  t.sets = Math.max(done, x.t === "mal" ? Math.min(t.sets, 2) : x.t === "faible" ? Math.min(t.sets, Math.max(2, t.sets - 1)) : t.sets);
  t.rir = Math.max(t.rir || 0, E.rir);
  if (!isLift(e)) t.reps = scaleReps(t.reps, E.f);
  return t;
}

/* ---------- arrondi des charges ----------
   Les machines montent de 5 en 5, sauf celles qui ont un petit disque en plus : si tu as déjà noté 52,5,
   l'appli garde 52,5 et monte à 55 (avant, elle arrondissait à 55 puis 60). */
function loadStep(e, ref) { return e.k === "db" ? ((ref || 0) < 10 ? 1 : 2) : (e.k === "mach" || e.k === "assist") && !(ref && Math.abs(ref / 5 - Math.round(ref / 5)) > .01) ? 5 : 2.5; }
function fitLoad(v, e, ref) {
  if (v == null) return null; if (!ref) return roundLoad(v, e.k);
  if (Math.abs(v - ref) < .01) return ref;
  const st = loadStep(e, ref), lo = roundLoad(0, e.k);
  let r = Math.max(Math.min(lo, ref), Math.round(v / st) * st);
  if (v < ref && r >= ref) r = Math.max(Math.min(lo, ref), ref - st); else if (v > ref && r <= ref) r = ref + st;
  return Math.round(r * 100) / 100;
}
const incLoad = (e, ref) => (e.k === "mach" || e.k === "assist") && !e.low && loadStep(e, ref) === 2.5 ? (e.k === "assist" ? -2.5 : 2.5) : increment(e, ref);

/* ---------- mémoire : séances faites en étant faible ou blessé ----------
   Elles ne comptent ni pour monter, ni comme un plateau. Après une douleur, on remonte par paliers. */
function easeMark(mid, date, exId) {
  if (mid !== state.me) return null;
  const k = `${mid}|${date}|${exId}|`, x = (state.easeLog || []).find(s => s.startsWith(k)); return x ? x.slice(k.length) : null;
}
function easeSave(d, mine) {
  if (!isMe() || !d || !mine) return;
  const out = [];
  for (const exId of Object.keys(mine)) {
    const x = easeOf(exId), b = x || (d.stop && d.stop[exId]) ? null : easeBack(meM(), exId);
    const t = d.stop && d.stop[exId] ? "stop" : x ? x.t : b && b.kg && easeLast(mine[exId], EX[exId]) < b.ref * .97 && EX[exId].k !== "assist" ? "retour" : null;
    if (t) out.push(`${state.me}|${d.date}|${exId}|${t}`);
  }
  const pre = Object.keys(mine).map(x => `${state.me}|${d.date}|${x}|`), old = (state.easeLog || []).filter(s => !pre.some(p => s.startsWith(p)));
  if (out.length || old.length !== (state.easeLog || []).length) state.easeLog = out.concat(old).slice(0, 300);
}
const easeLast = (sets, e) => { const L = sets.filter(s => s.kg > 0); return L.length ? L[L.length - 1].kg : 0; };
// la reprise après une séance où ça faisait mal : 80 %, puis un palier à la fois
function easeBack(m, exId) {
  const e = EX[exId], all = history(m.id, exId, 14), l = all[0], mk = l && easeMark(m.id, l.date, exId); if (!mk) return null;
  const n = all.find(h => !easeMark(m.id, h.date, exId)); if (!n) return null;
  if (!isLift(e)) return { mk, kg: null, last: l };
  const as = e.k === "assist", pick = h => as ? Math.min(...h.sets.map(s => s.kg || 0)) : Math.max(0, ...h.sets.map(s => s.kg || 0)), ref = pick(n); if (!ref) return null;
  if (mk === "faible" || as) return { mk, kg: ref, ref, last: l, soft: mk === "faible" };
  const was = easeLast(l.sets, e), p80 = fitLoad(ref * .8, e, ref), top = l.sets.length > 1 && l.sets.every(s => s.reps >= 8);
  const kg = mk === "stop" ? Math.min(was || p80, p80) : mk === "retour" ? (top ? Math.max(was + incLoad(e, ref), fitLoad(ref * .9, e, ref)) : was) : Math.max(was, p80);
  return { mk, kg: Math.min(ref, kg), ref, last: l };
}

/* ---------- ce qui s'affiche sous l'exercice ---------- */
function easeTxt(m, exId, t, base, head) {
  const e = EX[exId], x = t.ease, E = EASE[x.t], as = e.k === "assist", safe = x.t === "faible" ? "Garde 3 reps sous le pied." : "Va lentement. Si la douleur monte, arrête l'exercice.";
  if (!isLift(e)) return { html: `${head}<span class="ease-s">${E.ic} Vise <strong>${esc(t.reps)}</strong>${e.k === "bw" ? " reps, sans lest" : ""}. ${safe}</span>`, kg: null, ghost: null };
  const ref = t.evKg || base; let kg;
  if (x.t === "max" && x.max) kg = as ? Math.max(x.max, ref || 0) : ref ? Math.min(x.max, ref) : x.max;
  else { const f = Math.min(t.load || 1, E.f); kg = ref ? fitLoad(as ? ref / f : ref * f, e, ref) : null; }
  return { html: `${head}<span class="ease-s">${E.ic} <strong>${kg != null ? fmt(kg, 2) : "?"} kg${as ? " d'aide" : ""}</strong>${ref && Math.abs(ref - kg) > .01 ? ` au lieu de ${fmt(ref, 2)}` : ""}. ${safe}</span>`, kg, ghost: null };
}
function easeBtn(i, exId) {
  if (!isMe() || draftLate()) return "";
  const x = easeOf(exId), E = x && EASE[x.t];
  return `<button type="button" class="swap ease-b${x ? " on" : ""}" data-act="ease" data-i="${i}" aria-label="Mal ou faible sur ${esc(EX[exId].n)}">${x ? `${E.ic} ${x.auto ? "Blessure" : x.t === "max" ? `Max ${fmt(x.max, 2)} kg` : x.t === "mal" ? "Un peu mal" : "Faible"} ✓` : "🩹 Mal ou faible ?"}</button>`;
}
function easeStopRow(d, i) {
  const n = easeUsed(d, state.me, i);
  return `<div class="card ease-off"><span><b>🛑 ${esc(EX[slotEx(d, i)].n)}</b><small>${n ? `Arrêté : ${plur(n, "série gardée", "séries gardées")}` : "Sauté aujourd'hui"}</small></span><button type="button" class="swap" data-act="easeback" data-i="${i}">Remettre</button></div>`;
}

/* ---------- la fenêtre ---------- */
function easeSheet(i) {
  const d = state.draft, m = meM(), exId = slotEx(d, i), e = EX[exId], cur = easeOf(exId), own = cur && !cur.auto, n = easeUsed(d, m.id, i), slot = hurtSlot(d, i, SESSIONS[d.sessionId].items[i][1]), ov = planOv(d, i);
  const see = t => { const g = easeTgt(tgt(m, slot, e, ov), m, i, ov, { t }), s = suggestion(m, exId, g); return `${s.kg != null ? `${fmt(s.kg, 2)} kg · ` : ""}${g.sets} × ${esc(g.reps)}`; };
  const opt = (act, v, ic, b, s, on) => `<button type="button" class="ease-o${on ? " on" : ""}" data-act="${act}" data-i="${i}" data-v="${v}" aria-pressed="${!!on}"><span>${ic}</span><span><b>${b}</b><small>${s}</small></span></button>`;
  const z = Object.keys(HURT).filter(k => hurtBad(exId, { z: [k] }));
  return `<p class="eyebrow">${esc(e.n)}</p><h3 id="sheet-h" style="margin-top:6px">🩹 Mal ou faible ?</h3>
    <p class="small muted" style="margin-top:4px">Touche ton cas, l'exercice s'adapte tout de suite. Ça reste sur ton téléphone.</p>
    <div class="ease-l">${opt("easeset", "faible", "😮‍💨", "Je suis faible aujourd'hui", see("faible"), own && cur.t === "faible")}
      ${opt("easeset", "mal", "🩹", "J'ai un peu mal", `${see("mal")}, pendant 7 jours`, cur && cur.t === "mal")}
      ${opt("easestop", "1", "🛑", "J'arrête cet exercice", n ? `${plur(n, "série faite gardée", "séries faites gardées")}` : "Sauté pour aujourd'hui")}</div>
    ${isLift(e) ? `<label class="lbl" for="ease-max" style="margin-top:14px">✋ ${e.k === "assist" ? "Pas moins d'aide que" : "Ma charge max"} (7 jours)</label><div class="ease-m"><div class="field"><input id="ease-max" inputmode="decimal" placeholder="50" value="${own && cur.t === "max" ? fmt(cur.max, 2) : ""}"><span>kg</span></div><button type="button" class="btn primary" data-act="easemax" data-i="${i}">OK</button></div>` : ""}
    ${z.length ? `<p class="small muted" style="margin-top:16px;font-weight:600">J'ai mal ici, adapter toute la séance :</p><div class="hz" style="margin-top:8px">${z.map(k => `<button type="button" class="chip-btn" data-act="easezone" data-v="${k}">${HURT[k][0]}</button>`).join("")}</div>` : ""}
    <div class="hurt-w"><b>Douleur vive, qui monte ou qui lance ?</b> Arrête l'exercice. Va voir un médecin si tu perds de la force, si ça gonfle ou si ça dure plus d'une à deux semaines.</div>
    <div class="acts">${own ? `<button type="button" class="btn primary" data-act="easeok" data-i="${i}">C'est passé, charges normales</button>` : ""}<button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
// séries pas encore faites : on efface la charge déjà tapée et les séries en trop
function easeTrim(d, i) {
  const m = meM(), a = m && d.sets && d.sets[m.id] && d.sets[m.id][i]; if (!a) return;
  const n = easeUsed(d, m.id, i), t = easeTgt(tgt(m, hurtSlot(d, i, SESSIONS[d.sessionId].items[i][1]), EX[slotEx(d, i)], planOv(d, i)), m, i, planOv(d, i));
  a.length = Math.min(a.length, Math.max(n, t.sets)); a.forEach((s, k) => { if (k >= n) s.kg = ""; });
}
function easeSet(i, x) {
  const d = state.draft, exId = slotEx(d, i), tk = todayKey(), all = {};
  Object.entries(state.ease || {}).forEach(([k, v]) => { if (v && v.until >= tk) all[k] = v; });
  if (x) all[exId] = Object.assign({ m: state.me, until: dKey(addDays(new Date(), EASE[x.t].days)), at: Date.now() }, x); else delete all[exId];
  state.ease = all; if (d.stop) delete d.stop[exId]; easeTrim(d, i); save(true); closeSheet(null); hardRender();
}
function v88Act(act, b) {
  if (!/^ease/.test(act)) return false;
  const d = state.draft, i = +b.dataset.i, v = b.dataset.v; if (!d || !SESSIONS[d.sessionId]) { closeSheet(null); return true; }
  switch (act) {
    case "ease": openSheet(easeSheet(i)); return true;
    case "easeset": if (!EASE[v]) return true; easeSet(i, { t: v }); toast(`${EASE[v].ic} ${isLift(EX[slotEx(d, i)]) ? "Charge baissée" : "Exercice allégé"}`); return true;
    case "easemax": { const k = num((document.getElementById("ease-max") || {}).value); if (!(k > 0 && k <= 500)) { toast("Écris ta charge max en kg"); return true; } easeSet(i, { t: "max", max: k }); toast(`✋ ${fmt(k, 2)} kg max`); return true; }
    case "easeok": easeSet(i, null); toast("💪 Charges normales"); return true;
    case "easestop": (d.stop = d.stop || {})[slotEx(d, i)] = 1; easeTrim(d, i); save(true); closeSheet(null); toast("🛑 On passe à la suite"); stopTimer(); hardRender(); return true;
    case "easeback": if (d.stop) delete d.stop[slotEx(d, i)]; save(true); hardRender(); return true;
    case "easezone": openSheet(hurtSheet(v)); return true;
  }
  return false;
}
["ease", "easemax", "easezone"].forEach(a => KEEP_SHEET.add(a));
