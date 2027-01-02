/* =================================================================
   v89 : plus simple à la salle
   exercices finis repliés, série suivante dans le repos, retour au bon endroit, bilan de séance,
   objectif de poids sans rythme dangereux, rapport de bug automatique
   ================================================================= */

/* ---------- exercice fini : une ligne au lieu d'une grande carte ---------- */
const exOpen = new Set();
const exKey = i => { const d = state.draft; return d ? `${d.sessionId}|${d.date}|${i}` : ""; };
const setNum = s => ({ kg: num(s.kg) || 0, reps: num(s.reps) || 0 });
function rirHtml(mid, i, rv, short) {
  return `<div class="rir"><span class="small">${short ? "Il en restait ?" : rv == null ? "Il t'en restait combien ?" : "Reps sous le pied :"}</span><div class="seg sm">${[[0, "0"], [1, "1"], [2, "2"], [3, "3 +"]].map(([v, l]) => `<button type="button" data-act="rir" data-m="${esc(mid)}" data-i="${i}" data-v="${v}" aria-pressed="${rv === v}">${l}</button>`).join("")}</div></div>`;
}
// « 3 séries · 42×8 » si tout est pareil, sinon le détail
function setsTxt(a, e) { const L = a.map(s => setTxt(setNum(s), e)); return L.length > 1 && L.every(x => x === L[0]) ? `${L.length} séries · ${L[0]}` : L.join(" · "); }
// renvoie la ligne si l'exercice n° i est fini (et pas rouvert), sinon ""
function exFold(d, i, who, slot) {
  if (who.length !== 1 || who[0].id !== state.me || exOpen.has(exKey(i))) return "";
  const m = who[0], exId = slotEx(d, i), e = EX[exId], ov = planOv(d, i), t = easeTgt(tgt(m, slot, e, ov), m, i, ov), a = ((d.sets || {})[m.id] || {})[i] || [];
  const S = a.slice(0, t.sets); if (!t.sets || S.length < t.sets || !S.every(s => s && s.done)) return "";
  const rv = d.rir && d.rir[m.id] && d.rir[m.id][i];
  return `<article class="card exd" data-i="${i}"><div class="exd-t"><span class="exd-ok" aria-hidden="true">${ICON.check}</span><div><b>${esc(e.n)}</b><small>${esc(setsTxt(a.filter(s => s && s.done), e))}${rv != null ? ` · il en restait ${rv === 3 ? "3 ou +" : rv}` : ""}</small></div><button type="button" class="swap" data-act="exopen" data-i="${i}" aria-label="Modifier ${esc(e.n)}">Modifier</button></div>${e.k !== "time" && rv == null ? rirHtml(m.id, i, rv, 1) : ""}</article>`;
}
const exFoldBtn = i => exOpen.has(exKey(i)) ? `<button type="button" class="swap" data-act="exclose" data-i="${i}">Replier ✓</button>` : "";

/* ---------- la prochaine série ---------- */
let lastSetI = -1;
// charge affichée en gris : celle de ta dernière série si tu l'as changée, sinon le conseil
function phKg(a, k, sg, t) {
  let kg = sg && sg.kg != null ? sg.kg : null;
  for (let j = k - 1; j >= 0; j--) if (a[j] && a[j].done) { const v = num(a[j].kg); if (v > 0 && (!t.ease || kg == null || v < kg)) kg = v; break; }
  return kg;
}
function nextUp(from) {
  const d = state.draft, m = meM(); if (!d || !m || !SESSIONS[d.sessionId]) return null;
  const it = SESSIONS[d.sessionId].items, n = it.length, st = Math.max(0, from | 0);
  for (let q = 0; q < n; q++) {
    const i = (st + q) % n, only = it[i][2]; if ((only && m.goal !== only) || !slotActive(d, i) || easeStop(d, i)) continue;
    const slot = hurtSlot(d, i, it[i][1]), e = EX[slotEx(d, i)], ov = planOv(d, i), t = easeTgt(tgt(m, slot, e, ov), m, i, ov), a = ((d.sets || {})[m.id] || {})[i] || [];
    for (let k = 0; k < t.sets; k++) if (!(a[k] && a[k].done)) {
      const sg = isLift(e) ? planSug(suggestion(m, slotEx(d, i), t), t, ov, e) : null, kg = isLift(e) ? num((a[k] || {}).kg) || phKg(a, k, sg, t) : null;
      return { i, k, kg, n: t.sets, name: e.n, same: i === st, txt: `${kg ? fmt(kg, 2) + " kg × " : ""}${t.reps}${e.k !== "time" && !kg ? " reps" : ""}` };
    }
  }
  return null;
}
function nextTxt() {
  if (lastSetI < 0 || !isMe() || !state.draft || draftLate() || !draftHasData()) return "";
  const x = nextUp(ssNextI(lastSetI)); if (!x) return "";
  return x.i === lastSetI ? `Série ${x.k + 1}/${x.n} · ${x.txt}` : x.name + (x.kg ? ` · ${fmt(x.kg, 2)} kg` : "");
}
// supersérie : on repart sur l'autre exercice de la paire
function ssNextI(i) { try { if (ssFirst(i) && !easeStop(state.draft, i + 1)) return i + 1; if (i > 0 && ssFirst(i - 1)) return i - 1; } catch (e) {} return i; }
function timerNext() { let t = ""; try { t = nextTxt(); } catch (e) { console.error(e); } const el = document.getElementById("timer-next"); if (el) { el.textContent = t ? "Ensuite : " + t : ""; el.hidden = !t; } return t; }
// juste après la dernière série d'un exercice : l'écran remonte sur la ligne repliée, le suivant est dessous
function exNext(i) {
  const el = document.querySelector(`.exd[data-i="${i}"]`); if (!el || draftLate()) return;
  const nx = nextUp(ssNextI(i)); if (!nx) { const f = document.querySelector('[data-act="finish"]'); if (f) f.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
  const up = nx && nx.i < i && document.querySelector(`.ex[data-i="${nx.i}"]`), to = up || el;
  window.scrollTo({ top: Math.max(0, to.getBoundingClientRect().top + scrollY - 14), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

/* ---------- on revient là où on en était ---------- */
let seaSpot = null;
function seaLeave(t) { if (tab === "seance" && t !== "seance") seaSpot = state.draft && draftHasData() && scrollY > 200 ? { k: exKey(0), y: scrollY } : null; }
function seaBack(was) { if (was !== "seance" && tab === "seance" && seaSpot && state.draft && seaSpot.k === exKey(0)) { window.scrollTo(0, seaSpot.y); return true; } return false; }

/* ---------- bilan juste après la séance ---------- */
function sessRecap() {
  if (!isMe()) return "";
  const me = state.me, tk = todayKey(), L = state.logs.filter(l => l && l.date === tk && l.entries && l.entries[me]); if (!L.length) return "";
  const all = L.flatMap(l => Object.entries(l.entries[me])).filter(([id, s]) => EX[id] && Array.isArray(s)), sets = all.reduce((n, [, s]) => n + s.length, 0);
  let nx = null, nd = 1; for (; nd <= 7; nd++) { const s = sessionFor(dKey(addDays(new Date(), nd))); if (s && SESSIONS[s]) { nx = SESSIONS[s].name; break; } }
  const next = nx ? `<p class="small" style="margin-top:12px">👉 Prochaine séance : <b>${esc(nx)}</b>, ${nd === 1 ? "demain" : DAYS[addDays(new Date(), nd).getDay()].toLowerCase()}.</p>` : "";
  if (!sets) return next ? `<div class="card">${next.replace("margin-top:12px", "margin:0")}</div>` : "";
  const ton = tonnage(L, me) / 1000, dur = L.reduce((n, l) => n + ((l.dur || {})[me] || 0), 0), reps = all.reduce((n, [id, s]) => n + (EX[id].k === "time" ? 0 : s.reduce((x, y) => x + (y.reps || 0), 0)), 0);
  const up = [], eased = all.some(([id]) => easeMark(me, tk, id)); let same = 0;
  for (const [id, s] of all) {
    const e = EX[id], old = state.logs.filter(l => l && l.date < tk && l.entries && l.entries[me] && Array.isArray(l.entries[me][id]) && l.entries[me][id].length).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    if (!old || e.k === "time") continue;
    const a = bestSet(old.entries[me][id], e), b = bestSet(s, e), A = e1rm(a, e), B = e1rm(b, e);
    if (B > A + .01) up.push([e.n, setTxt(a, e), setTxt(b, e), A > 0 ? B / A : 1]); else if (B > A - .01) same++;
  }
  up.sort((a, b) => b[3] - a[3]);
  const st = [[sets, sets > 1 ? "séries" : "série"], ton >= .05 ? [fmt(ton, 1) + " t", "soulevées"] : [fmtInt(reps), "reps"]].concat(dur ? [[fmtMin(dur), "de séance"]] : []);
  return `<div class="card"><h3>📋 Ta séance</h3><div class="rec3">${st.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join("")}</div>
    ${up.length ? `<p class="lbl2">📈 Mieux que la dernière fois</p>${up.slice(0, 4).map(x => `<div class="line"><span>${esc(x[0])}</span><span>${esc(x[1])} → <b>${esc(x[2])}</b></span></div>`).join("")}${up.length > 4 ? `<p class="xs muted" style="margin-top:6px">et ${up.length - 4} autre${up.length > 5 ? "s" : ""}</p>` : ""}`
      : eased ? `<p class="small muted" style="margin-top:12px">Séance allégée : tu as bien fait d'écouter ton corps.</p>` : same ? `<p class="small muted" style="margin-top:12px">Tu as tenu tes charges sur ${same} exercice${same > 1 ? "s" : ""}.</p>` : ""}${next}</div>`;
}

/* ---------- objectif de poids ----------
   1er janv. 2027 dépassé : l'appli affichait « perdre −28 kg par semaine, c'est faisable ». */
const GOAL_RATE = .5;   // kg par semaine, rythme qui garde le muscle
function goalWeightCard(m) {
  const w = curWeight(m), toLose = w - m.goalWeight, mine = isMe() && m.id === state.me, dt = k => fromKey(k).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: fromKey(k).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
  const left = m.goalDate ? Math.round((fromKey(m.goalDate) - fromKey(todayKey())) / 864e5) : null, eta = dKey(addDays(new Date(), Math.ceil(Math.max(0, toLose) / GOAL_RATE * 7)));
  const low = m.height > 120 && m.goalWeight / Math.pow(m.height / 100, 2) < 18.5, done = clamp((m.weight - w) / Math.max(0.1, m.weight - m.goalWeight), 0, 1);
  const btns = (b, n) => mine ? `<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:12px">${b ? `<button type="button" class="btn primary sm" data-act="goaldate" data-v="${eta}">Viser le ${dt(eta)}</button>` : ""}${n ? `<button type="button" class="btn ghost sm" data-act="goaldate" data-v="">Sans date</button>` : ""}</div>` : "";
  const P = t => `<p class="small muted" style="margin-top:10px">${t}</p>`, B = t => `<b style="color:var(--ink)">${t}</b>`;
  let x = "";
  if (toLose > 0 && low) x = P("Ce poids est bas pour ta taille. Parles-en à un médecin avant de le viser.");
  else if (toLose > 0 && left != null && left <= 0) x = P(`La date est passée, et ce n'est pas grave. À un rythme sain (${fmt(GOAL_RATE)} kg par semaine), tu y serais vers le ${B(dt(eta))}.`) + btns(1, 1);
  else if (toLose > 0 && left != null) {
    const need = toLose / (left / 7);
    x = need > .8 ? P(`À cette date, il faudrait perdre plus de 0,8 kg par semaine : trop rapide, tu perdrais aussi du muscle. À un rythme sain (${fmt(GOAL_RATE)} kg par semaine), c'est plutôt vers le ${B(dt(eta))}.`) + btns(1, 1)
      : P(`Il reste ${B(plur(Math.max(1, Math.round(left / 7)), "semaine", "semaines"))}, soit ${B(`${fmt(need)} kg par semaine`)}. C'est faisable en restant dans ta cible de calories.`);
  } else if (toLose > 0) x = P(`À un rythme sain (${fmt(GOAL_RATE)} kg par semaine), tu y serais vers le ${B(dt(eta))}.`);
  return `<div class="card" style="background:rgba(0,0,0,.2)"><div class="row between"><b>${fmt(m.goalWeight)} kg${left != null && left > 0 ? " avant le " + dt(m.goalDate) : ""}</b><span class="tag main">${toLose > 0 ? `−${fmt(toLose)} kg` : "atteint"}</span></div>
    <div class="bar" style="margin-top:10px"><i style="width:${done * 100}%;background:var(--lime)"></i></div>${x}</div>`;
}

/* ---------- rapport de bug automatique ----------
   Message d'erreur, version, écran et bouton. Ni messages, ni poids, ni photos. Visible par le chef dans son panneau. */
const bugSent = new Set();
const bugSkip = m => !m || /ResizeObserver|Script error|Load failed|Failed to fetch|NetworkError|aborted|AbortError|play\(\)|NotAllowedError/i.test(m);
function bugReport(e, act) {
  try {
    const m = String(e && (e.message || e) || "").slice(0, 180); if (bugSkip(m) || bugSent.has(m) || bugSent.size >= 6 || !canWrite()) return; bugSent.add(m);
    const st = String(e && e.stack || "").split("\n").slice(1, 4).map(s => s.trim().replace(/(https?|file):\/\/\S*\//g, "").slice(0, 90)).join(" < ");
    const ua = (navigator.userAgent.match(/Android [\d.]+|iPhone OS [\d_]+|Windows|Mac OS X/) || ["?"])[0] + (NATIVE ? " appli" : " navigateur");
    fetch(`${OFQ_API}bug/${grpKey()}/${encodeURIComponent(state.me)}`, { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify({ m, st, v: BUILD, tab: String(tab || ""), act: String(act || "").slice(0, 30), ua }) }).catch(() => {});
  } catch (x) {}
}
window.addEventListener("error", e => { if (e && e.error) bugReport(e.error, "écran"); });
window.addEventListener("unhandledrejection", e => { if (e && e.reason && e.reason.stack) bugReport(e.reason, "fond"); });
function chefBugs(L) {
  L = L || []; if (!L.length) return `<p class="lbl" style="margin-top:16px">🐞 Bugs remontés</p><p class="xs muted">Aucun. Quand un bouton plante chez quelqu'un, ça s'affiche ici tout seul.</p>`;
  return `<p class="lbl" style="margin-top:16px">🐞 Bugs remontés (${L.length})</p><div class="chef-l">${L.slice(0, 12).map(b => `<div class="small" style="padding:8px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere"><b>${esc(b.m)}</b><small class="muted" style="display:block">${b.n} fois · v${esc(b.v)} · ${esc(b.tab)}${b.act ? " › " + esc(b.act) : ""} · ${esc((b.mids || []).map(x => (member(x) || {}).name || "?").join(", "))} · ${esc(relTime(b.at))}</small></div>`).join("")}</div><button type="button" class="btn ghost sm" style="margin-top:8px" data-act="bugclear">Vider la liste</button>`;
}

function v89Act(act, b) {
  const i = +b.dataset.i;
  switch (act) {
    case "exopen": exOpen.add(exKey(i)); hardRender(); return true;
    case "exclose": exOpen.delete(exKey(i)); hardRender(); return true;
    case "goaldate": profTouch({ goalDate: /^\d{4}-\d\d-\d\d$/.test(b.dataset.v) ? b.dataset.v : null }); toast(b.dataset.v ? "🎯 Nouvelle date enregistrée" : "🎯 Objectif sans date"); hardRender(); return true;
    case "bugclear": chefPost({ do: "bugclear" }).then(() => { chefData.bugs = []; chefRender(); toast("Liste vidée"); }).catch(() => toast("Pas fait : vérifie ta connexion")); return true;
  }
  return false;
}
KEEP_SHEET.add("bugclear");
