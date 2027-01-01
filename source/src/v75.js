/* =================================================================
   v75 : séance sur mesure
   tu choisis tes machines, tu mets tes séries × reps (et ta charge si tu veux)
   + option « mon planning suit mes séances » à la place du programme
   ================================================================= */

const CS_MAX = 15;
const CS_ZONES = [["all", "Tout"], ["mach", "🏋️ Machines"], ["pecs", "Pecs"], ["dos", "Dos"], ["epaules", "Épaules"], ["bras", "Bras"], ["jambes", "Jambes"], ["abdos", "Abdos"]];
const CS_KIND = { mach: "machine", assist: "machine", cable: "poulie", bar: "barre", ez: "barre EZ", db: "haltères", bw: "poids du corps", time: "chrono" };
function csZone(e) {
  const m = faqNorm(e.m || "");
  if (/pec/.test(m) && !/tricep/.test(m)) return "pecs";
  if (/dos|lombaire|trapeze/.test(m) && !/fess/.test(m)) return "dos";
  if (/adducteur/.test(m)) return "jambes";
  if (/epaule/.test(m)) return "epaules";
  if (/bicep|tricep|avant-bras/.test(m)) return "bras";
  if (/abdo/.test(m)) return "abdos";
  if (/quadri|fess|ischio|mollet/.test(m)) return "jambes";
  return "autre";
}
const csIsMach = e => ["mach", "assist", "cable"].includes(e.k);

/* plan d'un exercice : { s: séries, r: "10" ou "8-12", kg } (nettoyé car il peut venir d'un autre téléphone) */
function csClean(p, e) {
  if (!p || typeof p !== "object") return null;
  const s = Math.round(+p.s), r = String(p.r || "").replace(/\s+/g, "").replace(/à/g, "-");
  if (!(s >= 1 && s <= 10) || !/^\d{1,3}(-\d{1,3})?$/.test(r)) return null;
  const kg = +p.kg, out = { s, r };
  if (e && !["bw", "time"].includes(e.k) && kg > 0 && kg <= 500) out.kg = Math.round(kg * 4) / 4;
  return out;
}
/* plan à appliquer au créneau i de la séance en cours (pas de charge si la machine a été remplacée) */
function planOv(d, i) {
  const s = d && SESSIONS[d.sessionId], it = s && s.items[i];
  if (!it || !it[3]) return null;
  return d.swaps && d.swaps[i] && d.swaps[i] !== it[0] && !it[3].soft ? { s: it[3].s, r: it[3].r } : it[3];
}
function planSug(sg, t, ov, e) {
  if (!ov || ov.soft || t.ease) return sg;
  if (sg.back && sg.kg && ov.kg && sg.kg < ov.kg) return sg;   // v88 : reprise après une douleur, avant le plan
  const unit = e.k === "assist" ? " kg d'aide" : " kg";
  if (ov.kg && !["bw", "time"].includes(e.k)) return Object.assign({}, sg, { html: `🎯 Ton plan : <strong>${t.sets} × ${esc(t.reps)} à ${fmt(ov.kg)}${unit}</strong>.`, kg: ov.kg });
  return Object.assign({}, sg, { html: `🎯 Ton plan : <strong>${t.sets} × ${esc(t.reps)}</strong>. ${sg.html}` });
}

/* ---------- mon planning = mes séances sur mesure ---------- */
function ownPlanSid(k, m) {
  if (!state.ownPlan || !m || m.id !== state.me || k < state.ownPlan) return undefined;
  const list = (state.customSess || []).filter(c => c && SESSIONS[c.id]);
  if (!list.length) return undefined;
  const d = fromKey(k), dow = d.getDay();
  const days = (m.days && m.days.length ? m.days : defDays(m)).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const pos = days.indexOf(dow); if (pos < 0) return null;
  const wk = Math.round((monday(d) - EPOCH) / (7 * 864e5));
  return list[(wk * days.length + pos) % list.length].id;
}
function csPlanToggle(on) {
  const before = planned();
  state.ownPlan = on ? todayKey() : 0;
  const after = planned();
  if (state.draft && state.draft.date === todayKey() && !state.extra && !draftHasData() && state.draft.sessionId === before && after && SESSIONS[after]) newDraft(after);
  save(true); schedulePush(500);
  toast(on ? "📅 Ton planning suit tes séances sur mesure" : "📅 Retour au programme");
  hardRender();
}

/* ---------- la fenêtre de création ---------- */
function csDefault(id) {
  const e = EX[id], m = member(state.me), t = target(m ? m.goal : "seche", "acc", e);
  return { s: t.sets, r: String(t.reps).replace(/\s*s$/, "").replace(/\s+/g, "") };
}
function csRowHTML(id, p, n, ss) {
  const e = EX[id]; if (!e) return "";
  p = p || csDefault(id);
  const noKg = ["bw", "time"].includes(e.k);
  return `<div class="cs-row" data-id="${esc(id)}"><div class="cs-rh"><span class="cs-num">${n}</span><span class="cs-rn"><b>${esc(e.n)}</b><small>${esc(e.m || "")}</small></span>
      <button type="button" class="swap" data-cs="up" aria-label="Monter ${esc(e.n)}">↑</button><button type="button" class="swap" data-cs="rm" aria-label="Retirer ${esc(e.n)}">✕</button></div>
    <div class="cs-rf"><label class="cs-f"><small>Séries</small><input inputmode="numeric" maxlength="2" data-p="s" value="${esc(p.s)}" aria-label="${esc(e.n)} : séries"></label><span class="cs-x">×</span>
      <label class="cs-f"><small>${e.k === "time" ? "Secondes" : "Reps"}</small><input inputmode="text" maxlength="7" data-p="r" value="${esc(p.r)}" aria-label="${esc(e.n)} : ${e.k === "time" ? "secondes" : "répétitions"}"></label>
      ${noKg ? "<span></span>" : `<label class="cs-f"><small>${e.k === "assist" ? "Aide kg" : "Kg"} <i>(option)</i></small><input inputmode="decimal" maxlength="6" data-p="kg" value="${p.kg ? esc(fmt(p.kg)) : ""}" placeholder="—" aria-label="${esc(e.n)} : charge (facultatif)"></label>`}</div><button type="button" class="cs-ss" data-cs="ss" aria-pressed="${!!ss}">🔗 Enchaîner avec le suivant (supersérie)</button></div>`;
}
function csRenum() {
  const rows = [...document.querySelectorAll("#cs-sel .cs-row")];
  rows.forEach((r, i) => { const n = r.querySelector(".cs-num"); if (n) n.textContent = i + 1; });
  const em = $("#cs-empty"); if (em) em.hidden = rows.length > 0;
  const c = $("#cs-count"); if (c) c.textContent = rows.length ? `${rows.length} / ${CS_MAX}` : "";
}
let csZoneSel = "all";
function csFilter() {
  const q = faqNorm(($("#cs-q") || {}).value || "");
  document.querySelectorAll(".cs-it").forEach(x => {
    const okZ = csZoneSel === "all" || (csZoneSel === "mach" ? x.dataset.k === "1" : x.dataset.z === csZoneSel);
    x.hidden = !okZ || (q && !x.dataset.n.includes(q));
  });
}
document.addEventListener("input", e => { if (e.target && e.target.id === "cs-q") csFilter(); });
document.addEventListener("change", e => {
  const cb = e.target; if (!cb || !cb.closest || !cb.closest(".cs-it") || cb.type !== "checkbox") return;
  const sel = $("#cs-sel"); if (!sel) return;
  const row = [...sel.querySelectorAll(".cs-row")].find(r => r.dataset.id === cb.value);
  if (cb.checked) {
    if (row) return;
    if (sel.querySelectorAll(".cs-row").length >= CS_MAX) { cb.checked = false; toast(`${CS_MAX} exercices max`); return; }
    sel.insertAdjacentHTML("beforeend", csRowHTML(cb.value, null, 0)); vib(8);
  } else if (row) row.remove();
  csRenum();
});
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-cs]"); if (!b) return;
  if (b.dataset.cs === "zone") { csZoneSel = b.dataset.z || "all"; document.querySelectorAll('[data-cs="zone"]').forEach(x => x.setAttribute("aria-pressed", String(x === b))); csFilter(); return; }
  const row = b.closest(".cs-row"); if (!row) return;
  if (b.dataset.cs === "up") { const p = row.previousElementSibling; if (p && p.classList.contains("cs-row")) row.parentNode.insertBefore(row, p); }
  else if (b.dataset.cs === "ss") { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); return; }
  else if (b.dataset.cs === "rm") { const cb = [...document.querySelectorAll(".cs-it input")].find(x => x.value === row.dataset.id); if (cb) cb.checked = false; row.remove(); }
  csRenum();
});
/* lit la fenêtre : renvoie { ex, p } ou un message d'erreur */
function csRead() {
  const rows = [...document.querySelectorAll("#cs-sel .cs-row")].slice(0, CS_MAX), ex = [], p = {}, ssIds = new Set();
  for (const r of rows) {
    const id = r.dataset.id, e = EX[id]; if (!e || ex.includes(id)) continue;
    const val = k => { const i = r.querySelector(`[data-p="${k}"]`); return i ? i.value.trim() : ""; };
    const kgTxt = val("kg"), kg = kgTxt ? num(kgTxt) : 0;
    const c = csClean({ s: val("s"), r: val("r"), kg }, e);
    if (!c) return { err: `${e.n} : mets les séries (1 à 10) et les ${e.k === "time" ? "secondes" : "reps"} (ex. 10 ou 8-12)` };
    if (kgTxt && !c.kg) return { err: `${e.n} : charge pas comprise (ex. 40 ou 22,5)` };
    ex.push(id); p[id] = c;
    const sb = r.querySelector('[data-cs="ss"]'); if (sb && sb.getAttribute("aria-pressed") === "true") ssIds.add(ex.length - 1);
  }
  return { ex, p, ss: [...ssIds].filter(i => i < ex.length - 1) };
}
