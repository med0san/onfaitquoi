/* =================================================================
   v80 : record battu, réactions, objectif daté, tournoi, liste de
   courses, mode blessure, pote d'entraînement, heure idéale,
   fiche machine avec photo, bilan du coach.
   ================================================================= */
const plur = (n, s, p) => `${n} ${n > 1 ? (p || s + "s") : s}`;
const seenOf = mid => inRoster(mid) && !isInvisible(mid);
const dayWord = k => k === todayKey() ? "aujourd'hui" : k === dKey(addDays(new Date(), 1)) ? "demain" : DAYS_FR[fromKey(k).getDay()];
const h2 = t => String(t).replace(/^0(\d)/, "$1").replace(":", "h").replace(/h00$/, "h");

const perfTxt = (s, e) => { const kg = num(s.kg) || 0, r = num(s.reps) || 0; return e.k === "time" ? `${r} s` : e.k === "assist" ? `${fmt(kg)} kg d'aide × ${r}` : e.k === "bw" ? `${r} reps${kg ? ` + ${fmt(kg)} kg` : ""}` : `${fmt(kg)} kg × ${r}`; };

/* ---------- 1. 🥊 « X a battu ton record » ---------- */
// tous les dépassements : by a fait mieux que of sur ex (calculé avec les séances déjà synchronisées)
let ovCache = { k: "", v: [] };
function overtakes() {
  const L = state.logs, k = L.length + "|" + (L.length ? L[L.length - 1].id + (L[L.length - 1].ts || 0) : "") + "|" + (state.deleted || []).length;
  if (ovCache.k === k) return ovCache.v;
  const best = {}, out = [];
  for (const l of L) for (const [mid, exs] of Object.entries(l.entries || {})) for (const [ex, sets] of Object.entries(exs || {})) {
    const e = EX[ex]; if (!e || !Array.isArray(sets) || !sets.length) continue;
    const s = bestSet(sets, e), v = e1rm(s, e), B = best[ex] = best[ex] || {}, old = B[mid];
    if (old && v <= old.v + .01) continue;
    if (!l.est) for (const [o, x] of Object.entries(B)) if (o !== mid && v > x.v + .01 && (!old || old.v <= x.v + .01)) out.push({ by: mid, of: o, ex, s, v, ts: l.ts || fromKey(l.date).getTime(), date: l.date, log: l.id });
    B[mid] = { v, s };
  }
  // encore vrai aujourd'hui ? (celui qui a été dépassé n'a pas repris la tête depuis)
  const last = {}; out.forEach(x => { last[x.by + "|" + x.of + "|" + x.ex] = x; });
  const v = Object.values(last).filter(x => best[x.ex][x.by].v > best[x.ex][x.of].v + .01).map(x => Object.assign(x, { mine: best[x.ex][x.of].s, v: best[x.ex][x.by].v, s: best[x.ex][x.by].s }));
  ovCache = { k, v }; return v;
}
// la perf à faire pour repasser devant
function takeBack(o) {
  const e = EX[o.ex], r = Math.max(1, Math.round(num(o.mine.reps) || 8));
  if (e.k === "time") return `${Math.floor(o.v) + 1} s`;
  if (e.k === "bw") return `${Math.floor(o.v) + 1} reps`;
  if (e.k === "assist") { const kg = Math.max(0, Math.floor((r * .5 - o.v - .02) / 5) * 5); return `${fmt(kg)} kg d'aide × ${r}`; }
  const rr = Math.min(r, 15), st = e.k === "db" ? (o.v / (1 + rr / 30) < 10 ? 1 : 2) : e.k === "mach" ? 5 : 2.5;
  let kg = Math.ceil((o.v + .02) / (1 + rr / 30) / st) * st;
  return `${fmt(kg)} kg × ${rr}`;
}
function beatenMe() {
  if (!isMe()) return [];
  const from = Date.now() - 14 * 864e5, seen = state.beatSeen || {}, by = {};
  overtakes().forEach(o => { if (o.of !== state.me || o.ts < from || !seenOf(o.by)) return; const p = by[o.ex]; if (!p || o.v > p.v) by[o.ex] = o; });   // un seul par exercice : celui qui est devant
  return Object.values(by).filter(o => seen[o.ex] !== o.by + o.ts).sort((a, b) => b.ts - a.ts);
}
function beatCard() {
  const L = beatenMe(); if (!L.length) return "";
  const o = L[0], m = member(o.by), e = EX[o.ex];
  return `<div class="card beat"><div class="beat-t">${avatar(m, true)}<div><b>${esc(m.name)} a battu ton record</b><small>${esc(e.n)} · ${esc(relDay2(o.date))}</small></div><button type="button" class="swap" data-act="beatok" data-id="${esc(o.ex)}" aria-label="Masquer">✕</button></div>
    <div class="beat-v"><div><small>${esc(m.name)}</small><b>${esc(perfTxt(o.s, e))}</b></div><i>›</i><div><small>Toi</small><b>${esc(perfTxt(o.mine, e))}</b></div></div>
    <p class="small">Pour reprendre la tête : <b class="lime">${esc(takeBack(o))}</b></p>${L.length > 1 ? `<details class="rec-more"><summary class="small">${plur(L.length - 1, "autre record", "autres records")} à reprendre</summary>${L.slice(1, 8).map(x => `<div class="line"><span>${esc(EX[x.ex].n)} · ${esc(member(x.by).name)}</span><span>${esc(takeBack(x))}</span></div>`).join("")}</details>` : ""}</div>`;
}
function relDay2(d) { return d === todayKey() ? "aujourd'hui" : relDay(d); }
function beatHint(exId) {
  if (!isMe()) return "";
  const o = overtakes().filter(x => x.of === state.me && x.ex === exId && seenOf(x.by)).sort((a, b) => a.v - b.v)[0];   // le plus proche devant
  return o ? `<br><span class="beat-h">🥊 ${esc(member(o.by).name)} est à ${esc(perfTxt(o.s, EX[exId]))} : fais <b>${esc(takeBack(o))}</b> pour passer devant</span>` : "";
}
// à la fin d'une séance : on prévient ceux qu'on vient de dépasser
function beatNotify(made) {
  if (!isMe() || isInvisible(state.me)) return;
  const ids = new Set(made.map(l => l.id)), L = overtakes().filter(o => o.by === state.me && ids.has(o.log) && inRoster(o.of) && member(o.of)); if (!L.length) return;
  const nm = meM().name, by = {};
  L.forEach(o => (by[o.of] = by[o.of] || []).push(o));
  Object.entries(by).forEach(([to, x]) => publish({ k: "evt", q: 1, to, n: `🥊 ${nm} a battu ton record : ${EX[x[0].ex].n}, ${perfTxt(x[0].s, EX[x[0].ex])}${x.length > 1 ? ` (+ ${x.length - 1})` : ""}` }).catch(() => {}));
  pushTo({ beat: L.slice(0, 12).map(o => ({ to: o.of, t: `${EX[o.ex].n}, ${perfTxt(o.s, EX[o.ex])}` })) });
  const nms = Object.keys(by).map(x => member(x).name);
  setTimeout(() => toast(`🥊 Tu passes devant ${nms.slice(0, 2).join(" et ")}${nms.length > 2 ? ` et ${nms.length - 2} autre${nms.length > 3 ? "s" : ""}` : ""} !`, true), 3600);
}
const pushTo = body => { if (!state.wkey || !isMe()) return Promise.resolve(); return fetch(PUSH_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "x-ofq-key": state.wkey, "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {}); };

/* ---------- 2. 💪🔥👏 réactions sur les séances ---------- */
const RX = ["💪", "🔥", "👏", "😱"];
const rxOf = id => ((gData.rx || {}).items || {})[id] || {};
function rxBar(l, mid) {
  const r = rxOf(l.id), mine = r[state.me], own = mid === state.me, n = {}; Object.entries(r).forEach(([m, e]) => { if (member(m)) (n[e] = n[e] || []).push(m === state.me ? "Toi" : member(m).name); });
  if (own) { const t = Object.entries(n).map(([e, L]) => `<span class="rx on">${e} ${esc(L.join(", "))}</span>`).join(""); return t ? `<div class="rx-bar">${t}</div>` : ""; }
  return `<div class="rx-bar" data-log="${esc(l.id)}">${RX.map(e => `<button type="button" class="rx${mine === e ? " on" : ""}" data-act="rx" data-id="${esc(l.id)}" data-to="${esc(mid)}" data-v="${e}" aria-pressed="${mine === e}" aria-label="${e}${n[e] ? " : " + esc(n[e].join(", ")) : ""}">${e}${n[e] ? `<b>${n[e].length}</b>` : ""}</button>`).join("")}${Object.keys(n).length ? `<small>${esc([...new Set(Object.values(n).flat())].slice(0, 3).join(", "))}</small>` : ""}</div>`;
}
function wallLogs() {
  const from = dKey(addDays(new Date(), -7)), out = [];
  for (let i = state.logs.length - 1; i >= 0 && out.length < 12; i--) { const l = state.logs[i]; if (l.date < from) break; if (l.est || !l.entries) continue; const mid = Object.keys(l.entries)[0]; if (!mid || !member(mid) || !(mid === state.me || seenOf(mid))) continue; out.push({ l, mid }); }
  return out;
}
function wallCard() {
  if (!isMe()) return ""; gLoad("rx");
  const L = wallLogs();
  if (!L.length) return `<div id="g-rx"></div>`;
  const row = ({ l, mid }) => { const m = member(mid), pr = ((l.prs || {})[mid] || []), t = tonnage([l], mid), du = (l.dur || {})[mid];
    return `<div class="wl"><button type="button" class="wl-h" data-act="day" data-k="${esc(l.date)}">${avatar(m)}<span><b>${esc(mid === state.me ? "Toi" : m.name)}</b> · ${esc(l.name || "Séance")}<small>${esc(relDay2(l.date))}${du ? ` · ${fmtMin(du)}` : ""}${t ? ` · ${fmt(t / 1000, 1)} t` : ""}${pr.length ? ` · <em>${plur(pr.length, "record")} 🔥</em>` : ""}</small></span></button>${rxBar(l, mid)}</div>`; };
  return `<div class="card v-card" id="g-rx"><h3>💥 Les dernières séances</h3>${L.slice(0, 4).map(row).join("")}${L.length > 4 ? `<details class="rec-more"><summary class="small">Voir ${plur(L.length - 4, "autre")}</summary>${L.slice(4).map(row).join("")}</details>` : ""}</div>`;
}
V60CARDS.rx = wallCard;
async function rxSend(b) {
  const id = b.dataset.id, e = b.dataset.v, d = gData.rx = gData.rx || { items: {} }; d.items = d.items || {};
  const r = d.items[id] = Object.assign({}, d.items[id]), was = r[state.me];
  if (was === e) delete r[state.me]; else r[state.me] = e;
  vib(12); const bar = b.closest(".rx-bar"), l = state.logs.find(x => x.id === id); if (bar && l) bar.outerHTML = rxBar(l, b.dataset.to);
  const j = await gApi("rx", { log: id, to: b.dataset.to, e });
  if (j) { gData.rx = j; gAt.rx = Date.now(); }
  else { if (was) r[state.me] = was; else delete r[state.me]; const nb = document.querySelector(`.rx-bar[data-log="${CSS.escape(id)}"]`); if (nb && l) nb.outerHTML = rxBar(l, b.dataset.to); toast("Pas envoyé : vérifie ta connexion"); }
}
// après ma séance : qui a réagi
function rxMine() {
  if (!isMe()) return ""; gLoad("rx");
  return logsOn(todayKey()).filter(l => l.entries && l.entries[state.me]).map(l => rxBar(l, state.me)).join("");
}

/* ---------- 3. 🎯 objectif de force avec une date ---------- */
function goalPlan(m, g) {
  const E = EX[g.ex]; if (!E || !g.by) return null;
  const target = g.kg * (1 + (g.reps || 1) / 30), at = dKey(new Date(g.at || Date.now())), pts = [];
  let b0 = 0;
  for (const l of state.logs) { const s = l.entries && l.entries[m.id] && l.entries[m.id][g.ex]; if (!Array.isArray(s) || !s.length) continue; const v = e1rm(bestSet(s, E), E); if (l.date <= at) b0 = Math.max(b0, v); else pts.push([l.date, v]); }
  if (!b0) { if (!pts.length) return { none: 1, target }; b0 = pts[0][1]; }
  const cur = Math.max(b0, ...pts.map(p => p[1])), T0 = fromKey(at).getTime(), T1 = fromKey(g.by).getTime(), now = Math.min(Date.now(), T1), days = Math.max(1, Math.round((T1 - T0) / 864e5));
  const at_ = t => b0 + (target - b0) * clamp((t - T0) / (T1 - T0 || 1), 0, 1), slope = (target - b0) / days;
  const lead = slope > 0 ? Math.round((cur - at_(now)) / slope) : 0, left = Math.round((T1 - fromKey(todayKey()).getTime()) / 864e5);
  return { target, b0, cur, T0, T1, lead, left, pts, next: at_(Math.min(T1, Date.now() + 7 * 864e5)), at: at_ };
}
function goalKg(v, reps, E) { const st = E.k === "db" ? (v < 10 ? 1 : 2) : E.k === "mach" ? 5 : 2.5; return Math.ceil(v / (1 + reps / 30) / st - .001) * st; }
function goalPlanHTML(m, g) {
  const p = goalPlan(m, g), E = EX[g.ex]; if (!p) return "";
  const end = fromKey(g.by).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
  if (p.none) return `<p class="xs" style="margin-top:6px">📅 Pour le ${end}. Fais ${esc(E.n)} une première fois : la courbe démarre là.</p>`;
  if (p.cur >= p.target - .01) return "";
  if (p.left < 0) return `<p class="xs" style="margin-top:6px"><b class="amb">Date passée</b> (${end}) : il te manquait ${fmt(p.target - p.cur, 1)} kg de max estimé. Supprime-le et remets une date, rien n'est perdu.</p>`;
  const W = 300, H = 96, lo = Math.min(p.b0, ...p.pts.map(x => x[1])) * .985, hi = p.target * 1.01, X = t => 6 + (t - p.T0) / (p.T1 - p.T0 || 1) * (W - 12), Y = v => H - 16 - (v - lo) / (hi - lo || 1) * (H - 30);
  const run = []; let mx = p.b0; run.push([p.T0, p.b0]); p.pts.forEach(([d, v]) => { mx = Math.max(mx, v); run.push([Math.min(p.T1, fromKey(d).getTime()), mx]); });
  const nw = Math.min(Date.now(), p.T1), st = p.lead >= 3 ? ["ok", `En avance de ${plur(p.lead, "jour")}`] : p.lead <= -4 ? ["late", `En retard de ${plur(-p.lead, "jour")}`] : ["ok", "Dans les temps"];
  const r = g.reps > 1 ? g.reps : 5;
  return `<div class="gp"><div class="row between"><span class="gp-s ${st[0]}">${st[1]}</span><span class="xs muted">${p.left ? `encore ${plur(p.left, "jour")}` : "c'est aujourd'hui"}</span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${st[1]} pour ${fmt(g.kg, 1)} kg le ${end}"><line x1="${X(p.T0)}" y1="${Y(p.b0).toFixed(1)}" x2="${X(p.T1)}" y2="${Y(p.target).toFixed(1)}" class="gp-l"/><line x1="${X(nw).toFixed(1)}" x2="${X(nw).toFixed(1)}" y1="8" y2="${H - 14}" class="gp-n"/><polyline points="${run.concat([[nw, mx]]).map(([t, v]) => `${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" class="gp-r"/><circle cx="${X(nw).toFixed(1)}" cy="${Y(mx).toFixed(1)}" r="4" class="gp-c"/><circle cx="${X(p.T1)}" cy="${Y(p.target).toFixed(1)}" r="4" class="gp-t"/>
      <text x="6" y="${H - 2}">${new Date(p.T0).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</text><text x="${W - 6}" y="${H - 2}" text-anchor="end">${esc(new Date(p.T1).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }))}</text></svg>
    <p class="xs">Cette semaine, vise <b class="lime">${fmt(goalKg(Math.max(p.next, p.cur * 1.001), r, E), 1)} kg × ${r}</b></p></div>`;
}
function goalHint(exId) {
  const m = meM(); if (!m) return "";
  const g = (m.goals || []).find(x => x.type === "lift" && x.ex === exId && x.by); if (!g) return "";
  const p = goalPlan(m, g); if (!p || p.none || p.left < 0 || p.cur >= p.target - .01) return "";
  const r = g.reps > 1 ? g.reps : 5;
  return `<br><span class="goal-h">🎯 Objectif ${fmt(g.kg, 1)} kg : cette semaine, vise <b>${fmt(goalKg(Math.max(p.next, p.cur * 1.001), r, EX[exId]), 1)} kg × ${r}</b></span>`;
}
// trop rapide ? on le dit avant d'enregistrer
function goalPace(m, g) {
  const E = EX[g.ex], b = prevBest(m.id, g.ex), c = b ? e1rm(b, E) : 0, t = g.kg * (1 + (g.reps || 1) / 30), w = Math.max(.5, (fromKey(g.by) - fromKey(todayKey())) / (7 * 864e5));
  return c ? { pw: (Math.pow(t / c, 1 / w) - 1) * 100, c, t, w } : null;
}

/* ---------- 4. 🏆 tournoi ---------- */
function tourCard() {
  if (!isMe()) return ""; gLoad("tour");
  const d = gData.tour; if (!d || d.none || d.wait || !d.rounds) return `<div id="g-tour"></div>`;
  const i = d.rounds.length - 1, r = d.rounds[i], nm = id => id === state.me ? "Toi" : (member(id) || {}).name || "?", end = fromKey(r.to), left = Math.max(0, Math.ceil((end - Date.now()) / 864e5));
  const my = r.m.find(m => m.a === state.me || m.b === state.me), lv = id => (d.live || {})[id] || { pts: 0, n: 0, pr: 0, km: 0 }, pts = (m, k) => r.done ? m[k === "a" ? "sa" : "sb"] : lv(m[k]).pts;
  const bye = m => !m.a || !m.b, side = (m, k) => { const id = m[k], x = lv(id); return `<div class="rv-p" data-act="prof" data-id="${esc(id)}" role="button">${avatar(member(id) || { name: "?", color: "#888" }, true)}<b>${esc(nm(id))}</b><strong class="tr-p">${pts(m, k)}</strong><span>${plur(x.n, "séance")}${x.pr ? ` · ${x.pr} 🔥` : ""}${x.km ? ` · ${fmt(x.km)} km` : ""}</span></div>`; };
  const row = m => bye(m) ? `<div class="tr-r"><span>${esc(nm(m.a || m.b))}</span><small class="muted">exempté de ce tour</small></div>` : `<div class="tr-r"><span class="${m.w ? (m.w === m.a ? "w" : "l") : pts(m, "a") > pts(m, "b") ? "w" : ""}">${esc(nm(m.a))}</span><b>${pts(m, "a")} – ${pts(m, "b")}</b><span class="r ${m.w ? (m.w === m.b ? "w" : "l") : pts(m, "b") > pts(m, "a") ? "w" : ""}">${esc(nm(m.b))}</span></div>`;
  let h = `<div class="card v-card tour" id="g-tour"><div class="row between"><h3>🏆 ${esc(d.name)}</h3><span class="tag">${d.champ ? "terminé" : esc(r.name)}</span></div>`;
  if (d.champ) { const c = member(d.champ) || { name: "?", color: "#888" }; h += `<div class="tr-c">${avatar(c, true)}<b>👑 ${esc(d.champ === state.me ? "Tu as gagné le tournoi !" : c.name + " gagne le tournoi")}</b><small class="muted">Prochain tirage le ${fromKey(d.next).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</small></div>`; }
  else if (my && !bye(my)) { const me = my.a === state.me ? "a" : "b", df = pts(my, me) - pts(my, me === "a" ? "b" : "a"); h += `<div class="rv">${side(my, "a")}<div class="rv-vs">VS</div>${side(my, "b")}</div><p class="small" style="text-align:center;margin-top:8px">${df > 0 ? `Tu mènes de ${df} points 💪` : df < 0 ? `Il te manque <b>${-df + 1} points</b> pour passer devant` : "Égalité : tout se joue à la prochaine séance"} · ${left <= 1 ? "dernier jour" : `encore ${left} jours`}</p>`; }
  else if (my) h += `<p class="small" style="margin-top:8px">😎 Tu es <b>exempté</b> de ce tour (meilleur mois). Tu joues au prochain, à partir du ${end.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}.</p>`;
  else h += `<p class="small muted" style="margin-top:6px">${d.seeds.includes(state.me) ? "Tu es éliminé, revanche au prochain tirage." : "Tu n'es pas dans ce tableau : fais une séance d'ici le prochain tirage et tu y es."}</p>`;
  const rest = r.m.filter(m => m !== my || d.champ);
  if (rest.length) h += `<div class="tr-l">${rest.map(row).join("")}</div>`;
  if (i > 0) h += `<details class="rec-more"><summary class="small">Les tours d'avant</summary>${d.rounds.slice(0, i).reverse().map(x => `<p class="lbl" style="margin-top:8px">${esc(x.name)}</p><div class="tr-l">${x.m.map(m => bye(m) ? "" : `<div class="tr-r"><span class="${m.w === m.a ? "w" : "l"}">${esc(nm(m.a))}</span><b>${m.sa} – ${m.sb}</b><span class="r ${m.w === m.b ? "w" : "l"}">${esc(nm(m.b))}</span></div>`).join("")}</div>`).join("")}</details>`;
  const past = (d.hist || []).filter(x => !(d.champ && x.n === d.n)).slice(-3).reverse();
  return h + `<p class="xs muted" style="margin-top:10px">100 pts par séance (6 max) · 20 par record · 5 par km de cardio (100 max).${past.length ? ` Anciens champions : ${past.map(x => "👑 " + esc(nm(x.champ))).join(", ")}.` : ""}</p></div>`;
}
V60CARDS.tour = tourCard;

/* ---------- 5. 🛒 liste de courses ---------- */
// [nom, rayon, clé FOODS, prot/100, gluc/100, lip/100, kcal/100, type, conditionnement g, texte de l'unité, poids de base]
const SHOP = [
  ["Blanc de poulet", "Viande et poisson", "poulet", 23, 0, 1.5, 110, "p", 500, "g", 5], ["Dinde", "Viande et poisson", "dinde", 24, 0, 1.5, 110, "p", 400, "g", 1], ["Steak haché 5 %", "Viande et poisson", "steak hache", 21, 0, 5, 129, "p", 500, "g", 2], ["Thon en boîte", "Viande et poisson", "thon", 26, 0, 1, 116, "p", 140, "boîte", 2], ["Saumon", "Viande et poisson", "saumon", 20, 0, 13, 200, "p", 250, "g", 0], ["Poisson blanc", "Viande et poisson", "cabillaud", 18, 0, .7, 82, "p", 400, "g", 1], ["Crevettes", "Viande et poisson", "crevette", 20, 0, .5, 90, "p", 300, "g", 0],
  ["Œufs", "Frais", "oeuf", 12.6, .7, 10, 145, "p", 330, "boîte de 6", 2], ["Skyr", "Frais", "skyr", 11, 4, .2, 63, "p", 450, "pot de 450 g", 2.5], ["Fromage blanc 0 %", "Frais", "fromage blanc", 7.5, 4, .2, 47, "p", 1000, "pot de 1 kg", 1], ["Lait demi-écrémé", "Frais", "lait", 3.3, 4.8, 1.6, 46, "x", 1000, "L", 0],
  ["Lentilles (sèches)", "Épicerie", "lentille", 24, 50, 1.5, 340, "p", 500, "g", .8], ["Riz (sec)", "Épicerie", "riz", 7, 78, .8, 355, "c", 1000, "g", 4], ["Pâtes (sèches)", "Épicerie", "pates", 12.5, 72, 1.5, 355, "c", 500, "g", 3], ["Flocons d'avoine", "Épicerie", "avoine", 13, 59, 7, 370, "c", 500, "g", 2.5], ["Semoule (sèche)", "Épicerie", "semoule", 12, 72, 1.5, 355, "c", 500, "g", 0], ["Pain complet", "Épicerie", "pain", 10, 41, 3, 247, "c", 500, "paquet de 500 g", 1.5], ["Pommes de terre", "Fruits et légumes", "pomme de terre", 2, 17, .1, 80, "c", 1000, "g", 1.5],
  ["Brocoli", "Fruits et légumes", "brocoli", 2.8, 4, .4, 34, "v", 500, "g", 2], ["Haricots verts", "Fruits et légumes", "haricot vert", 1.8, 4, .1, 31, "v", 500, "g", 2], ["Courgettes", "Fruits et légumes", "courgette", 1.2, 2, .3, 17, "v", 500, "g", 1.5], ["Tomates", "Fruits et légumes", "tomate", .9, 3, .2, 18, "v", 500, "g", 1.5], ["Carottes", "Fruits et légumes", "carotte", .9, 7, .2, 41, "v", 500, "g", 1], ["Salade", "Fruits et légumes", "salade", 1.4, 1.5, .2, 15, "v", 200, "sachet", 1],
  ["Bananes", "Fruits et légumes", "banane", 1.1, 21, .3, 89, "f", 120, "", 3], ["Pommes", "Fruits et légumes", "pomme", .3, 12, .2, 52, "f", 150, "", 2], ["Oranges", "Fruits et légumes", "orange", .9, 9, .1, 47, "f", 150, "", 1],
  ["Huile d'olive", "Épicerie", "huile", 0, 0, 100, 900, "g", 500, "ml", 3], ["Amandes ou noix", "Épicerie", "amande", 21, 7, 52, 600, "g", 200, "g", 2], ["Beurre de cacahuète", "Épicerie", "beurre de cacahuete", 25, 12, 49, 590, "g", 350, "pot", 0], ["Avocats", "Fruits et légumes", "avocat", 2, 2, 15, 160, "g", 150, "", .5]
];
function shopBuild(m, days, no) {
  const t = macros(m), fav = {}, since = dKey(addDays(new Date(), -28));
  state.meals.filter(x => x.mid === m.id && x.day >= since).forEach(x => { const seen = new Set(); String(x.recipe || x.title || "").split(/\n|,|\+| et | avec /).forEach(p => { const f = findFood(p); if (f) seen.add(f); }); seen.forEach(f => { fav[f[0][0]] = (fav[f[0][0]] || 0) + 1; }); });
  const pool = SHOP.filter(x => !(no || []).includes(x[0])).map(x => { const f = findFood(x[2]), n = f ? fav[f[0][0]] || 0 : 0; return { x, n, w: (x[10] + Math.min(5, n * 1.2)) * (m.goal === "seche" && x[7] === "p" ? 1 / (1 + x[5] / 9) : 1) }; }).filter(o => o.w > 0);
  const pick = (ty, max) => { const L = pool.filter(o => o.x[7] === ty).sort((a, b) => b.w - a.w).slice(0, max), s = L.reduce((a, o) => a + o.w, 0); return L.map(o => [o, o.w / s]); };
  const few = days <= 3, whey = m.whey ? 25 : 0, sum = (L, k) => L.reduce((a, i) => a + i[k], 0);
  const make = (fp, fc, fg) => {
    const items = [], add = (o, g) => { const x = o.x, pk = x[8], u = x[9], w = u === "g" || u === "ml"; if (g < (w ? (x[7] === "p" ? pk * .35 : 60) : pk * .3)) return; const st = few ? 50 : 100, q = w ? Math.max(100, Math.round(g / st) * st) : Math.max(1, Math.round(g / pk)), gr = w ? q : q * pk;
      items.push({ n: x[0], r: x[1], ty: x[7], q: u === "g" && q >= 1000 ? `${fmt(q / 1000, 2)} kg` : w ? `${q} ${u}` : u === "L" ? `${q} L` : u ? `${q} ${q > 1 ? u.replace(/^(\S+)/, z => z + "s") : u}` : `${q}`, fav: o.n > 1, p: gr * x[3] / 100, k: gr * x[6] / 100, c: gr * x[4] / 100 }); };
    pick("p", few ? 4 : 7).forEach(([o, k]) => add(o, t.p * days * fp * k / o.x[3] * 100));
    pick("c", clamp(Math.round(t.c * days * fc / 260), 1, few ? 3 : 5)).forEach(([o, k]) => add(o, t.c * days * fc * k / o.x[4] * 100));
    pick("v", few ? 3 : 5).forEach(([o, k]) => add(o, 400 * days * k)); pick("f", few ? 2 : 3).forEach(([o, k]) => add(o, (m.goal === "seche" ? 220 : 300) * days * k));
    pick("g", few ? 2 : 3).forEach(([o, k]) => add(o, t.f * days * fg * k / o.x[5] * 100));
    if (whey) items.push({ n: "Whey", r: "Épicerie", q: `${days} doses (${days * 30} g)`, p: whey * days, k: 115 * days, c: 2 * days });
    return items;
  };
  // les féculents et légumes apportent aussi des protéines : on corrige en quelques passes, on garde la meilleure liste
  let fp = .65, fc = .7, fg = .5, best = null;
  for (let i = 0; i < 14; i++) {
    const L = make(fp, fc, fg), dp = sum(L, "p") / (t.p * days), dk = sum(L, "k") / (t.kcal * days), sc = Math.abs(dp - 1.03) + Math.abs(dk - .98);
    if (!best || sc < best.sc - .002) best = { L, sc };
    fp = clamp(fp + (1.03 - dp) * .7, .1, 1.2); fc = clamp(fc + (.98 - dk) * 1.3, .1, 1.3); if (dk > 1.02 && fc < .5) { fg = Math.max(.15, fg - .08); fc = Math.max(fc, .3); }
  }
  const items = best.L.map(({ ty, ...i }) => i);
  return { at: Date.now(), days, items, p: Math.round(sum(items, "p") / days), k: Math.round(sum(items, "k") / days / 10) * 10, tp: t.p, tk: t.kcal };
}
function shopRefresh(days) { const m = meM(), old = state.shop || {}, own = (old.items || []).filter(i => i.own), ok = new Set((old.items || []).filter(i => i.ok).map(i => i.n)); state.shop = shopBuild(m, days || old.days || 7, state.shopNo); state.shop.items = state.shop.items.map(i => ok.has(i.n) ? Object.assign(i, { ok: 1 }) : i).concat(own); save(true); }
function shopSheet() {
  if (!state.shop || !state.shop.items) shopRefresh(7);
  const s = state.shop, rs = ["Fruits et légumes", "Viande et poisson", "Frais", "Épicerie", "Ajouté par toi"], left = s.items.filter(i => !i.ok).length;
  return `<p class="eyebrow">Repas</p><h3 id="sheet-h" style="margin-top:6px">🛒 Ma liste de courses</h3>
    <div class="seg" style="margin-top:10px" role="group" aria-label="Pour combien de jours">${[3, 7, 14].map(d => `<button type="button" data-act="shopdays" data-v="${d}" aria-pressed="${s.days === d}">${d} jours</button>`).join("")}</div>
    <p class="xs muted" style="margin-top:8px">Calculée pour ta cible (${fmtInt(s.tk)} kcal, ${s.tp} g de protéines par jour) : la liste en couvre environ <b style="color:var(--ink)">${fmtInt(s.k)} kcal et ${s.p} g</b>. ⭐ = tu en manges déjà souvent.${s.days > 3 ? " Congèle la viande et le poisson que tu ne manges pas sous 2 jours." : ""}</p>
    ${rs.map(r => { const L = s.items.map((i, j) => [i, j]).filter(([i]) => i.r === r); return L.length ? `<p class="lbl" style="margin-top:14px">${r}</p>${L.map(([i, j]) => `<div class="sh${i.ok ? " ok" : ""}"><button type="button" class="sh-m" data-act="shopok" data-i="${j}" aria-pressed="${!!i.ok}"><i>${i.ok ? "✓" : ""}</i><span>${esc(i.n)}${i.fav ? " ⭐" : ""}</span><b>${esc(i.q || "")}</b></button><button type="button" class="sh-x" data-act="shopno" data-i="${j}" aria-label="Je n'en veux pas : ${esc(i.n)}">✕</button></div>`).join("")}` : ""; }).join("")}
    <div class="row" style="gap:8px;margin-top:14px"><input class="input" id="shop-in" maxlength="40" placeholder="Ajouter (ex. café)" style="flex:1" autocomplete="off"><button type="button" class="btn ghost sm" data-act="shopadd">＋</button></div>
    <p class="xs dim" style="margin-top:8px">✕ = tu n'aimes pas ou tu es allergique : il ne revient plus et l'appli compense avec autre chose.${(state.shopNo || []).length ? ` <button type="button" class="linkbtn" data-act="shopback">Remettre les ${state.shopNo.length} retirés</button>` : ""}</p>
    <div class="acts"><button type="button" class="btn primary" data-act="shopshare">Envoyer la liste${left < s.items.length ? ` (${left})` : ""}</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
function shopText() { const s = state.shop, L = s.items.filter(i => !i.ok); return `🛒 Courses (${s.days} jours)\n` + [...new Set(L.map(i => i.r))].map(r => `\n${r}\n` + L.filter(i => i.r === r).map(i => `- ${i.n}${i.q ? " : " + i.q : ""}`).join("\n")).join("\n"); }
async function shopShare() { const t = shopText(); try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e && e.name === "AbortError") return; } copyTxt(t, "Liste de courses"); }
function shopCard() {
  if (!isMe()) return "";
  const s = state.shop, n = s && s.items ? s.items.filter(i => !i.ok).length : 0, live = s && s.items && Date.now() - s.at < s.days * 864e5 && s.items.some(i => i.ok) && n;
  return `<button type="button" class="card shop-c" data-act="shop"><span>🛒</span><span><b>${live ? `Courses en cours : ${plur(n, "article restant", "articles restants")}` : "Ma liste de courses"}</b><small>${live ? "Touche pour continuer" : "Les quantités pour ta cible, avec ce que tu manges déjà"}</small></span><i>›</i></button>`;
}
function shopRedraw() { const b = $("#sheet-box"), y = b.scrollTop; b.innerHTML = shopSheet(); b.scrollTop = y; }

/* ---------- 6. 🩹 mode blessure (reste sur ce téléphone, jamais envoyé) ---------- */
const HURT = {
  epaule: ["Épaule", "ton épaule", g => /^(press_h|press_i|fly|dips|vpull|ohp|lat|shrug|bw_push|bw_vpush|bw_dips|bw_pull|bw_lat)$/.test(g), id => /ab_wheel|burpees|mountain|squat_barre|releves_barre/.test(id)],
  coude: ["Coude", "ton coude", g => /^(press_h|press_i|dips|vpull|ohp|biceps|hammer|triceps|bw_push|bw_vpush|bw_dips|bw_pull|bw_biceps|bw_triceps)$/.test(g), id => /burpees|mountain|releves_barre/.test(id)],
  poignet: ["Poignet", "ton poignet", g => /^(biceps|hammer|bw_push|bw_vpush|bw_dips|bw_pull|bw_biceps)$/.test(g), id => { const e = EX[id]; return /burpees|mountain|ab_wheel|barre_front|releves_barre/.test(id) || /^(press_h|press_i|ohp|row|dips|hinge|lunge|shrug)$/.test(e.g) && ["bar", "db", "ez", "assist"].includes(e.k); }],
  dos: ["Bas du dos", "ton dos", g => /^(hinge|squat|squat2|lunge|bw_hinge|bw_jump|bw_uni)$/.test(g), id => /rowing_barre|rowing_t$|rowing_halt|oiseau_halt|dev_mil_barre|dev_mil_halt|hip_thrust|hip_smith|ab_wheel|crunch|releves|burpees|goblet|shrug|curl_ez|rowing_poulie|hollow/.test(id)],
  genou: ["Genou", "ton genou", g => /^(squat|squat2|lunge|ext_j|bw_squat|bw_jump|bw_lunge|bw_uni)$/.test(g), id => /burpees|mountain|nordic/.test(id)],
  hanche: ["Hanche", "ta hanche", g => /^(squat|squat2|lunge|hinge|hip|abd|add|bw_squat|bw_jump|bw_lunge|bw_uni|bw_hinge)$/.test(g), id => /burpees|mountain|releves|goblet/.test(id)],
  cheville: ["Cheville", "ta cheville", g => /^(lunge|calf|squat|bw_jump|bw_lunge|bw_uni|bw_calf|bw_squat)$/.test(g), id => /burpees|mountain|goblet/.test(id)]
};
const hurtOn = () => { const h = state.hurt; return h && Array.isArray(h.z) && h.z.length && h.until >= todayKey() ? h : null; };
const hurtBad = (id, h) => { h = h || hurtOn(); const e = EX[id]; return !!(h && e && h.z.some(z => HURT[z] && (HURT[z][2](e.g) || HURT[z][3](id)))); };
const hurtNames = h => h.z.map(z => HURT[z][0].toLowerCase()).join(", ");
// remplaçant sans douleur : même geste d'abord, sinon même muscle principal
function hurtAlt(id, used, m) {
  const e = EX[id], main = Object.entries(exMus(id)).filter(x => x[1] >= 1).map(x => x[0]), ok = x => x !== id && !used.includes(x) && EX[x] && !EX[x].nogym && !hurtBad(x) && (isStreet(m) ? hasReq(m, EX[x]) && (EX[x].street || EX[x].k === "time") : !EX[x].street);
  const same = (GROUPS[e.g] || []).filter(ok); if (same.length) return same.sort((a, b) => (EX[b].k === "mach") - (EX[a].k === "mach"))[0];
  const L = Object.keys(EX).filter(ok).map(x => [x, main.filter(k => exMus(x)[k] >= 1).length]).filter(x => x[1]);
  return L.length ? L.sort((a, b) => b[1] - a[1] || (EX[b[0]].k === "mach") - (EX[a[0]].k === "mach"))[0][0] : null;
}
const slotHasData = (d, i) => Object.values(d.sets || {}).some(x => x && x[i] && x[i].some(s => s && (s.done || s.kg || s.reps)));
function hurtUndo(d) { if (!d) return; (d.hurtSw || []).forEach(([i, old]) => { if (slotHasData(d, i)) return; if (old) d.swaps[i] = old; else delete d.swaps[i]; for (const mid of Object.keys(d.sets || {})) if (d.sets[mid]) delete d.sets[mid][i]; }); delete d.hurtSw; delete d.hurtOff; }
function hurtApply(d) {
  if (!d || !SESSIONS[d.sessionId]) return; hurtUndo(d);
  if (!hurtOn() || !isMe()) return;
  const m = meM(), its = SESSIONS[d.sessionId].items, used = its.map((_, i) => slotEx(d, i)); d.hurtSw = []; d.hurtOff = {};
  its.forEach((it, i) => { const cur = slotEx(d, i); if (!hurtBad(cur) || slotHasData(d, i) || (it[2] && m.goal !== it[2])) return;
    const a = hurtAlt(cur, used, m); if (a) { d.hurtSw.push([i, d.swaps[i] || null, cur]); d.swaps[i] = a; used[i] = a; for (const mid of Object.keys(d.sets || {})) if (d.sets[mid]) delete d.sets[mid][i]; } else d.hurtOff[i] = cur; });
}
// un geste d'isolation mis à la place d'un gros mouvement se fait en complément (plus léger, plus de reps)
function hurtSlot(d, i, slot) { const x = d && d.hurtSw && d.hurtSw.find(y => y[0] === i); return x && EX[x[2]] && EX[slotEx(d, i)] && EX[x[2]].g !== EX[slotEx(d, i)].g ? "acc" : slot; }
function hurtBanner(d) {
  if (!isMe() || !state.hurt || !Array.isArray(state.hurt.z) || !state.hurt.z.length) return "";
  const h = state.hurt, one = HURT[h.z[0]] ? HURT[h.z[0]][1] : "ta douleur";
  if (!hurtOn()) return `<div class="card warn hurt"><h3>🩹 Comment va ${esc(one)} ?</h3><p class="small muted" style="margin-top:4px">Le mode blessure s'est arrêté. Si ça ne va pas mieux, va voir un médecin ou un kiné avant de reprendre.</p><div class="grid2" style="margin-top:10px"><button type="button" class="btn primary sm" data-act="hurtok">C'est guéri</button><button type="button" class="btn ghost sm" data-act="hurtmore">Encore 7 jours</button></div></div>`;
  const sw = (d && d.hurtSw) || [], off = Object.values((d && d.hurtOff) || {}), vis = d && SESSIONS[d.sessionId] ? SESSIONS[d.sessionId].items.filter((it, i) => (!it[2] || meM().goal === it[2]) && slotActive(d, i)).length : 0;
  const alt = d && vis < 3 ? hurtSess(d.sessionId) : null;
  return `<div class="card warn hurt"><div class="row between"><h3>🩹 Mode blessure</h3><button type="button" class="swap" data-act="hurt">Modifier</button></div>
    <p class="small muted" style="margin-top:2px">${esc(hurtNames(h).replace(/^./, c => c.toUpperCase()))}, jusqu'au ${fromKey(h.until).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
    ${sw.length || off.length ? `<div class="hurt-l">${sw.map(([i, , a]) => `<p><s>${esc(EX[a].n)}</s> ${esc(EX[slotEx(d, i)].n)}</p>`).join("")}${off.map(a => `<p><s>${esc(EX[a].n)}</s> <em>retiré</em></p>`).join("")}</div>` : `<p class="small" style="margin-top:6px">Rien à changer dans cette séance 👌</p>`}
    ${alt ? `<button type="button" class="btn primary sm" style="margin-top:10px" data-act="hurtsess" data-v="${esc(alt)}">Il reste peu d'exercices : fais plutôt ${esc(SESSIONS[alt].name)}</button>` : ""}
    <p class="xs muted" style="margin-top:8px">Ça fait mal pendant un exercice ? Arrête-le.</p></div>`;
}
// la séance de mon programme la moins touchée
function hurtSess(cur) {
  const m = meM(), sc = [...new Set(rotFor(m))].filter(s => s !== cur && SESSIONS[s]).map(s => { const L = SESSIONS[s].items.filter(it => !it[2] || it[2] === m.goal); return [s, L.filter(it => !hurtBad(resolveEx(it[0], m.id))).length / L.length]; }).sort((a, b) => b[1] - a[1]);
  return sc[0] && sc[0][1] >= .6 ? sc[0][0] : null;
}
function hurtSheet(pre) {
  const on = !!hurtOn(), h = { z: [...new Set(((hurtOn() || (pre ? null : state.hurt) || {}).z || []).concat(pre || []))] };
  return `<p class="eyebrow">Mode blessure</p><h3 id="sheet-h" style="margin-top:6px">🩹 Où as-tu mal ?</h3>
    <p class="small muted" style="margin-top:4px">L'appli retire ou remplace les exercices qui forcent dessus. Ça reste sur ton téléphone, le groupe ne le voit pas.</p>
    <div class="hz" role="group" aria-label="Zones">${Object.entries(HURT).map(([k, x]) => `<button type="button" class="chip-btn${h.z.includes(k) ? " on" : ""}" data-act="hurtz" data-v="${k}" aria-pressed="${h.z.includes(k)}">${x[0]}</button>`).join("")}</div>
    <p class="lbl" style="margin-top:14px">Pendant combien de temps ?</p><div class="seg" id="hurt-d" role="group">${[[0, "1 jour"], [3, "3 jours"], [7, "1 sem."], [14, "2 sem."]].map(([n, l]) => `<button type="button" data-act="hurtd" data-v="${n}" aria-pressed="${n === 7}">${l}</button>`).join("")}</div>
    <div class="hurt-w"><b>Va voir un médecin</b> si c'est une douleur vive ou apparue d'un coup, si ça gonfle, si tu perds de la force ou de la sensibilité, si tu n'arrives plus à bouger ou à t'appuyer dessus, ou si ça ne s'améliore pas en une à deux semaines. L'appli adapte la séance, elle ne soigne pas.</div>
    <div class="acts"><button type="button" class="btn primary" data-act="hurtgo">${on ? "Mettre à jour" : "Activer"}</button>${on ? `<button type="button" class="btn ghost" data-act="hurtok">C'est guéri</button>` : `<button type="button" class="btn ghost" data-close>Annuler</button>`}</div>`;
}
function hurtDone() {
  state.hurt = null; hurtUndo(state.draft); save(true); closeSheet(null); hardRender();
  openSheet(`<h3 id="sheet-h">💪 Content que ça aille mieux</h3><p class="small" style="margin-top:8px">Reprends doucement : la première fois, environ la <b>moitié de tes charges habituelles</b>, sans aller à l'échec. Si tout va bien le lendemain, remonte petit à petit sur 2 à 3 séances. Si la douleur revient, stop et avis d'un médecin ou d'un kiné.</p><div class="acts"><button type="button" class="btn primary" data-close>OK</button></div>`);
}

/* ---------- 7. 🤝 pote d'entraînement ---------- */
const minOf = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
function mateOffers() {
  if (!isMe()) return [];
  const me = meM(), out = [], nowM = new Date().getHours() * 60 + new Date().getMinutes(), no = state.mateNo || {};
  for (let i = 0; i < 3; i++) {
    const d = dKey(addDays(new Date(), i)), mt = minOf((me.plan || {})[d]), sid = sessionFor(d, me.id); if (isOff(me.id, d) || (i === 0 && doneToday())) continue;
    teamMembers().forEach(m => { const t = (m.plan || {})[d], tm = minOf(t); if (m.id === me.id || tm === null || !seenOf(m.id) || isOff(m.id, d) || (i === 0 && tm < nowM + 15) || logsOn(d).some(l => l.entries && l.entries[m.id])) return;
      const same = !!sid && sessionFor(d, m.id) === sid, diff = mt === null ? null : Math.abs(mt - tm), k = d + m.id + t;
      if (diff !== null && diff <= 30) { out.push({ d, m, t, same, sid, set: 1, i }); return; }
      if (no[k] || (diff !== null && diff > 150) || (!same && i > 0)) return;
      out.push({ d, m, t, same, sid, k, i, move: mt !== null }); });
  }
  return out.sort((a, b) => a.i - b.i || (b.same ? 1 : 0) - (a.same ? 1 : 0) || minOf(a.t) - minOf(b.t));
}
function mateHTML(o) {
  const s = SESSIONS[o.sid], what = o.same && s ? `<b>${esc(s.name)}</b> comme toi` : "";
  if (o.set) return `<div class="mate ok">${avatar(o.m)}<span><b>${esc(o.m.name)}</b> y sera aussi ${dayWord(o.d)} à ${esc(h2(o.t))}${o.same && s ? `, même séance (${esc(s.name)})` : ""}</span>${o.i === 0 && !duoOn() ? `<button type="button" class="swap" data-act="duoask" data-id="${esc(o.m.id)}">Duo</button>` : ""}</div>`;
  return `<div class="mate">${avatar(o.m)}<span><b>${esc(o.m.name)}</b> ${what ? `fait ${what}` : "va à la salle"} ${dayWord(o.d)} à <b>${esc(h2(o.t))}</b></span><button type="button" class="btn primary sm" data-act="matego" data-d="${o.d}" data-t="${esc(o.t)}" data-id="${esc(o.m.id)}">Moi aussi</button><button type="button" class="sh-x" data-act="mateno" data-id="${esc(o.k)}" aria-label="Pas cette fois">✕</button></div>`;
}
function mateCard() { const o = mateOffers().filter(x => !x.set)[0]; return o ? `<div class="card mate-c">${mateHTML(o)}</div>` : ""; }
function planSet(d, t) {
  const m = meM(), p = {}, since = todayKey(); if (!m) return;
  Object.entries(m.plan || {}).forEach(([k, x]) => { if (k >= since) p[k] = x; }); p[d] = t; profTouch({ plan: p });
}

/* ---------- 8. 🕐 meilleure heure ---------- */
// courbe type d'une grande salle (0 vide, 2 blindée) : point de départ, corrigé par les signalements du groupe
const CROWD_WD = { 6: .3, 7: .5, 8: .6, 9: .6, 10: .7, 11: .8, 12: 1.2, 13: 1, 14: .6, 15: .7, 16: 1.1, 17: 1.6, 18: 1.9, 19: 1.8, 20: 1.3, 21: .8, 22: .4 }, CROWD_WE = { 6: .1, 7: .2, 8: .4, 9: .8, 10: 1.3, 11: 1.5, 12: 1.2, 13: .9, 14: 1, 15: 1.2, 16: 1.3, 17: 1.1, 18: .8, 19: .6, 20: .4, 21: .3, 22: .2 };
function crowdAt(dow, h) { const g = (((gData.crowd || {}).grid) || {})[dow + "-" + h], b = (dow === 0 || dow === 6 ? CROWD_WE : CROWD_WD)[h] ?? 1; return { v: g ? (b * 2 + g[0]) / (2 + g[1]) : b, n: g ? g[1] : 0 }; }
function myHour(dow) {
  const we = dow === 0 || dow === 6, from = Date.now() - 60 * 864e5, L = state.logs.filter(l => l.entries && l.entries[state.me] && l.ts > from && !l.est && ((x => x === 0 || x === 6)(new Date(l.ts).getDay())) === we).map(l => new Date(l.ts - ((l.dur || {})[state.me] || 60) * 60000).getHours()).filter(h => h >= 6 && h <= 22).sort((a, b) => a - b);
  return L.length >= 3 ? L[Math.floor(L.length / 2)] : null;
}
function bestHour(k) {
  const dow = fromKey(k).getDay(), u = myHour(dow), h0 = k === todayKey() ? new Date().getHours() + 1 : 7, c = [];
  for (let h = Math.max(7, h0); h <= 21; h++) { if (u !== null && Math.abs(h - u) > 4) continue; const x = crowdAt(dow, h); c.push({ h, v: x.v, s: x.v + (u === null ? (h < 9 || h > 20 ? .35 : 0) : Math.abs(h - u) * .16) }); }
  return c.length ? Object.assign(c.sort((a, b) => a.s - b.s)[0], { u }) : null;
}
let crowdDay = 0;
function crowdBest() {
  if (!gData.crowd) return "";
  const tk = todayKey(); let i = crowdDay, k = dKey(addDays(new Date(), i)), b = bestHour(k);
  if (!b && !i) { i = 1; k = dKey(addDays(new Date(), 1)); b = bestHour(k); }
  const dow = fromKey(k).getDay(), hs = Array.from({ length: 16 }, (_, x) => x + 7), h0 = new Date().getHours(), any = hs.some(h => crowdAt(dow, h).n), mine = ((meM() || {}).plan || {})[k];
  const w = b ? (b.v < .75 ? "c'est calme" : b.v < 1.3 ? "ça va, sans plus" : "c'est chargé, mais c'est le moins pire") : "";
  return `<div class="row between" style="margin-top:14px"><b class="small">🕐 Ta meilleure heure</b><div class="cd-s">${["Aujourd'hui", "Demain"].map((l, x) => `<button type="button" data-act="crowdday" data-v="${x}" aria-pressed="${x === i}">${l}</button>`).join("")}</div></div>
    <div class="crowd-day" aria-hidden="true">${hs.map(h => { const x = crowdAt(dow, h); return `<span class="${x.v < .75 ? "lo" : x.v < 1.4 ? "md" : "hi"}${x.n ? "" : " est"}${k === tk && h < h0 ? " past" : ""}${b && h === b.h ? " best" : ""}"><i style="height:${Math.round(6 + x.v * 13)}px"></i><small>${h % 3 === 1 ? h : ""}</small></span>`; }).join("")}</div>
    ${b ? `<p class="small" style="margin-top:6px">${i ? "Demain" : "Aujourd'hui"}, vas-y vers <b class="lime">${b.h} h</b> : ${w}.</p>` : ""}
    ${b && !(mine && minOf(mine) === b.h * 60) ? `<button type="button" class="btn ghost sm" style="margin-top:8px" data-act="planat" data-d="${k}" data-v="${pad(b.h)}:00">📅 Je prévois ${b.h} h${mine ? ` (au lieu de ${h2(mine)})` : ""}</button>` : ""}
    <p class="xs muted" style="margin-top:6px">${any ? "Barres pleines : vos signalements. Barres pâles : estimation" : "Estimation pour une grande salle, en attendant vos signalements"}${b && b.u !== null ? `, autour de ton heure habituelle (${b.u} h)` : ""}.</p>`;
}

/* ---------- 9. 📷 fiche machine ---------- */
const exPic = (m, id) => m && m.exPics && typeof m.exPics[id] === "string" ? m.exPics[id] : "";
const EXF = [["siège", "Siège"], ["dossier", "Dossier"], ["cran", "Cran"]];
function exNoteParse(t) { const o = { rest: [] }; String(t || "").split(/\s*[·,]\s*/).forEach(p => { const m = /^(si[eè]ge|dossier|cran)\s+(\S{1,6})$/i.exec(p.trim()); if (m) { const k = /^si/i.test(m[1]) ? "siège" : m[1].toLowerCase(); if (!o[k]) { o[k] = m[2]; return; } } if (p.trim()) o.rest.push(p.trim()); }); return Object.assign(o, { rest: o.rest.join(", ") }); }
function exNoteSheet(exId) {
  const m = member(state.me), e = EX[exId], n = exNoteParse(exNote(m, exId)), pic = exPic(m, exId), oth = teamMembers().filter(x => x.id !== state.me && exPic(x, exId));
  return `<p class="eyebrow">Fiche machine</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">${esc(e.n)}</h3>
    ${pic ? `<button type="button" class="xp" data-act="dailyview" data-v="${esc(pic)}" aria-label="Agrandir ma photo"><img src="${esc(mediaUrl(pic))}" alt="Mon réglage sur ${esc(e.n)}"></button>` : ""}
    <div class="xf">${EXF.map(([k, l]) => `<label><small>${l}</small><input class="input" id="xf-${k === "siège" ? "siege" : k}" maxlength="6" autocomplete="off" value="${esc(n[k] || "")}" placeholder="—"></label>`).join("")}</div>
    <input class="input" id="exnote-in" maxlength="50" value="${esc(n.rest)}" placeholder="Autre (ex. prise large, poulie en haut)" style="margin-top:8px" autocomplete="off">
    <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn ghost sm" style="flex:1" data-act="expic" data-id="${exId}">📷 ${pic ? "Changer la photo" : "Photo du réglage"}</button>${pic ? `<button type="button" class="btn ghost sm" data-act="expicdel" data-id="${exId}">Retirer</button>` : ""}</div>
    ${oth.length ? `<p class="lbl" style="margin-top:14px">Les photos des potes</p><div class="xo">${oth.map(x => `<button type="button" data-act="dailyview" data-v="${esc(exPic(x, exId))}"><img src="${esc(mediaUrl(exPic(x, exId)))}" alt="Réglage de ${esc(x.name)}" loading="lazy"><small>${esc(x.name)}</small></button>`).join("")}</div>` : ""}
    ${exNotesOthers(exId)}
    <p class="xs dim" style="margin-top:10px">Tes potes voient tes réglages et ta photo. Évite de prendre des gens dessus.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="exnotesave" data-id="${exId}">Enregistrer</button>${exNote(m, exId) ? `<button type="button" class="btn ghost" data-act="exnotedel" data-id="${exId}">Effacer</button>` : `<button type="button" class="btn ghost" data-close>Annuler</button>`}</div>`;
}
function exNoteRead() {
  const v = id => (($("#" + id) || {}).value || "").replace(/[·,\s]+/g, " ").trim();
  return EXF.map(([k]) => { const x = v("xf-" + (k === "siège" ? "siege" : k)); return x ? `${k} ${x.replace(/\s/g, "")}` : ""; }).concat((($("#exnote-in") || {}).value || "").trim()).filter(Boolean).join(" · ");
}
async function exPicAdd(exId) {
  const f = await pickFile("image/*", "environment"); if (!f) return;
  const txt = exNoteRead(); toast("Envoi de la photo…");
  try {
    const id = await uploadMedia(await shrinkImg(f, 1100), "image/jpeg", () => {}), m = meM();
    m.exPics = Object.assign({}, m.exPics, { [exId]: id }); saveExNote(exId, txt); profTouch({ exPics: m.exPics });
    toast("📷 Photo enregistrée"); if ($("#sheet").classList.contains("on")) openSheet(exNoteSheet(exId)); render(true);
  } catch (e) { toast("Photo pas envoyée : vérifie ta connexion"); }
}

/* ---------- 10. 🧑‍🏫 bilan du coach ---------- */
// le dimanche dès 18 h : la semaine en cours ; le lundi et le mardi : celle qui vient de finir
function coachWeekRef() { const d = new Date(), w = d.getDay(); return w === 0 && d.getHours() >= 18 ? dKey(monday(d)) : w === 1 || w === 2 ? dKey(addDays(monday(d), -7)) : null; }
function coachWeek(wk) {
  const m = meM(), end = dKey(addDays(fromKey(wk), 7)), prev = dKey(addDays(fromKey(wk), -7)), mine = (a, b) => state.logs.filter(l => l.entries && l.entries[m.id] && l.date >= a && l.date < b), A = mine(wk, end), B = mine(prev, wk);
  const n = new Set(A.map(l => l.date)).size, nb = new Set(B.map(l => l.date)).size, t = tonnage(A, m.id), tb = tonnage(B, m.id);
  let plan = 0; for (let i = 0; i < 7; i++) { const k = dKey(addDays(fromKey(wk), i)); if (sessionFor(k, m.id) && !isOff(m.id, k) && !onVac(m, k)) plan++; }
  const up = [], down = [], stuck = []; const ids = [...new Set(A.flatMap(l => Object.keys(l.entries[m.id])))].filter(id => EX[id]);
  ids.forEach(id => { const E = EX[id], now = bestSet(A.flatMap(l => l.entries[m.id][id] || []), E), old = prevBest(m.id, id, fromKey(wk).getTime()); if (!now) return; const v = e1rm(now, E), o = old ? e1rm(old, E) : null; if (o !== null && v > o + .01) up.push({ id, s: now, o: old, g: o > 0 ? (v / o - 1) * 100 : 0 }); else if (plateauOf(id)) stuck.push(id); });
  up.sort((a, b) => b.g - a.g);
  const { done } = weekVolume(m.id, fromKey(wk)), pv = plannedVolume(m), low = Object.keys(MUS).filter(k => LAND[k][1] >= 6 && pv[k] >= LAND[k][0] && done[k] < Math.min(LAND[k][0], pv[k] * .6)).sort((a, b) => done[a] / LAND[a][0] - done[b] / LAND[b][0]);
  const days = [...Array(7)].map((_, i) => dKey(addDays(fromKey(wk), i))), tot = days.map(k => dayTotals(m.id, k)).filter(x => x.kcal > 0), tp = macros(m).p, prot = tot.length >= 3 ? Math.round(tot.reduce((a, x) => a + x.p, 0) / tot.length) : null;
  const sl = typeof health !== "undefined" && health && health.days ? days.map(k => (health.days[k] || {}).sleep).filter(Boolean) : [], sleep = sl.length >= 3 ? sl.reduce((a, b) => a + b, 0) / sl.length : null;
  const todo = [];
  if (n === 0) todo.push(["🏋️", "Une seule séance cette semaine", "Même en version express de 40 min : c'est elle qui relance tout."]);
  else if (plan && n < plan * .6) todo.push(["📅", `Vise ${Math.min(plan, n + 1)} séances`, `${n} sur ${plan} prévues. Si ${plan} c'est trop, enlève un jour dans Moi › Modifier : mieux vaut un rythme que tu tiens.`]);
  if (stuck.length) todo.push(["🧱", `Débloque ${EX[stuck[0]].n}`, "Pas de progrès sur les 3 dernières séances. Recule la charge de 10 %, puis remonte de semaine en semaine."]);
  if (low.length && n >= 2) todo.push(["🎯", `${MUS[low[0]]}${low[1] ? " et " + MUS[low[1]].toLowerCase() : ""} : pas assez de séries`, `${fmt(done[low[0]], 0)} séries cette semaine, il en faut environ ${LAND[low[0]][1]} pour progresser.`]);
  if (prot !== null && prot < tp * .8) todo.push(["🥚", `Mange plus de protéines`, `${prot} g par jour en moyenne pour une cible de ${tp} g. Ajoute ${protIdea(tp - prot)}.`]);
  if (sleep !== null && sleep < 6.5) todo.push(["😴", "Dors plus", `${fmt(sleep, 1)} h par nuit en moyenne. Vise au moins 7 h : la force et la récupération en dépendent.`]);
  if (!todo.length) todo.push(["🚀", "Continue pareil", up.length ? "Tout est au vert. Garde le même rythme et ajoute une rep ou un peu de charge quand ça passe bien." : "Bonne régularité. Cherche une rep de plus sur ton premier exercice."]);
  return { wk, n, nb, plan, t, tb, up, stuck, low, prot, tp, sleep, todo: todo.slice(0, 3), prs: A.reduce((a, l) => a + (((l.prs || {})[m.id]) || []).length, 0) };
}
function coachBody(c) {
  const d = c.tb ? Math.round((c.t / c.tb - 1) * 100) : null, ai = (state.coachW || {})[c.wk];
  return `<div class="cw-g"><div><b>${c.n}${c.plan ? `<small>/${c.plan}</small>` : ""}</b><span>séances</span></div><div><b>${fmt(c.t / 1000, 1)}<small>t</small></b><span>${d === null ? "soulevées" : `${d >= 0 ? "+" : ""}${d} %`}</span></div><div><b>${c.prs}</b><span>record${c.prs > 1 ? "s" : ""}</span></div></div>
    ${c.up.length ? `<p class="lbl" style="margin-top:14px">Ce qui monte</p>${c.up.slice(0, 3).map(u => `<div class="line"><span>${esc(EX[u.id].n)}</span><span class="lime">${esc(perfTxt(u.o, EX[u.id]))} › <b>${esc(perfTxt(u.s, EX[u.id]))}</b></span></div>`).join("")}` : ""}
    <p class="lbl" style="margin-top:14px">À faire cette semaine</p>${c.todo.map(([i, a, b]) => `<div class="cw-t"><span>${i}</span><div><b>${esc(a)}</b><p>${esc(b)}</p></div></div>`).join("")}
    ${ai ? `<div class="coach-txt cw-ai">${ai.split("\n").filter(Boolean).map(p => `<p>${esc(p)}</p>`).join("")}</div>` : hasAI() && c.n ? `<button type="button" class="btn ghost sm" style="margin-top:12px" data-act="cwai" data-v="${c.wk}">🤖 L'avis du coach IA</button>` : ""}`;
}
const cwTitle = wk => { const a = fromKey(wk), b = addDays(a, 6), f = (d, o) => d.toLocaleDateString("fr-FR", o); return `${f(a, a.getMonth() === b.getMonth() ? { day: "numeric" } : { day: "numeric", month: "short" })} au ${f(b, { day: "numeric", month: "long" })}`; };
function coachWeekCard() {   // sur l'écran Séance, du dimanche soir au mardi
  if (!isMe()) return ""; const wk = coachWeekRef(); if (!wk || state.cwSeen === wk) return "";
  const c = coachWeek(wk); if (!c.n && !c.nb) return "";
  return `<div class="card cw-l"><button type="button" data-act="cwopen"><span>🧑‍🏫</span><span><b>Ton bilan de la semaine</b><small>${esc(c.todo[0][1])}</small></span><i>›</i></button><button type="button" class="sh-x" data-act="cwok" data-v="${wk}" aria-label="Ranger le bilan">✕</button></div>`;
}
function coachWeekSheet() { const wk = coachWeekRef() || dKey(monday(new Date())); return `<p class="eyebrow">Semaine du ${cwTitle(wk)}</p><h3 id="sheet-h" style="margin-top:6px">🧑‍🏫 Le bilan du coach</h3>${coachBody(coachWeek(wk))}<div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`; }
async function coachWeekAI(b) {
  const wk = b.dataset.v, c = coachWeek(wk), m = meM(); b.disabled = true; b.textContent = "Le coach réfléchit…";
  const pr = `Tu es un coach de musculation francophone, direct et bienveillant. Tu tutoies ${m.name} (objectif : ${(GOALS[m.goal] || { label: "" }).label}). Bilan de sa semaine : ${c.n} séances sur ${c.plan} prévues (${c.nb} la semaine d'avant), ${fmt(c.t / 1000, 1)} tonnes (${fmt(c.tb / 1000, 1)} avant), ${c.prs} records.\nProgrès : ${c.up.slice(0, 4).map(u => `${EX[u.id].n} ${perfTxt(u.o, EX[u.id])} -> ${perfTxt(u.s, EX[u.id])}`).join(" ; ") || "aucun"}.\nStagne : ${c.stuck.slice(0, 3).map(x => EX[x].n).join(", ") || "rien"}.\nMuscles pas assez travaillés : ${c.low.map(k => MUS[k]).join(", ") || "aucun"}.${c.prot !== null ? `\nProtéines : ${c.prot} g par jour pour ${c.tp} visés.` : ""}${c.sleep !== null ? `\nSommeil : ${fmt(c.sleep, 1)} h.` : ""}\nRéponds en 4 phrases courtes maximum, sans titre ni liste, sans markdown : le point fort, ce qui bloque et pourquoi, puis une seule chose précise à changer cette semaine. N'invente aucun chiffre.`;
  try { const t = String(await gemini(pr)).replace(/[*#_`]/g, "").trim().slice(0, 900); if (!t) throw new Error("vide"); state.coachW = { [wk]: t }; save(true); if ($("#sheet").classList.contains("on")) openSheet(coachWeekSheet()); hardRender(); }
  catch (e) { toast(aiErr(e) || "Le coach ne répond pas"); b.disabled = false; b.textContent = "🤖 L'avis du coach IA"; }
}

/* ---------- actions ---------- */
["hurtz", "hurtd", "hurtgo", "shop", "shopdays", "shopok", "shopno", "shopadd", "shopback", "shopshare", "expic", "expicdel", "cwai"].forEach(a => KEEP_SHEET.add(a));
function v80Act(act, b) {
  const v = b.dataset.v, id = b.dataset.id;
  switch (act) {
    case "beatok": { const o = beatenMe().find(x => x.ex === id); if (o) { state.beatSeen = Object.assign({}, state.beatSeen, { [id]: o.by + o.ts }); save(true); hardRender(); } return true; }
    case "rx": rxSend(b); return true;
    case "shop": openSheet(shopSheet()); return true;
    case "shopdays": shopRefresh(+v); shopRedraw(); return true;
    case "shopok": { const i = state.shop.items[+b.dataset.i]; if (i) { i.ok = i.ok ? 0 : 1; save(true); shopRedraw(); vib(8); } return true; }
    case "shopno": { const i = state.shop.items[+b.dataset.i]; if (!i) return true; if (i.own) { state.shop.items = state.shop.items.filter(x => x !== i); save(true); } else { state.shopNo = [...new Set([...(state.shopNo || []), i.n])]; shopRefresh(); toast(`${i.n} ne reviendra plus`); } shopRedraw(); return true; }
    case "shopback": state.shopNo = []; shopRefresh(); shopRedraw(); return true;
    case "shopadd": { const i = $("#shop-in"), t = (i && i.value || "").trim(); if (!t) { if (i) i.focus(); return true; } state.shop.items.push({ n: t.slice(0, 40), r: "Ajouté par toi", q: "", own: 1 }); save(true); shopRedraw(); return true; }
    case "shopshare": shopShare(); return true;
    case "startex": { const c = [...document.querySelectorAll("article.ex")], el = c.find(x => x.querySelector(".set:not(.done)")) || c[0]; if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return true; }
    case "toolsmore": state.toolsOpen = !state.toolsOpen; save(true); hardRender(); return true;
    case "hurt": openSheet(hurtSheet()); return true;
    case "hurtz": { const on = b.classList.toggle("on"); b.setAttribute("aria-pressed", on); return true; }
    case "hurtd": document.querySelectorAll("#hurt-d button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); return true;
    case "hurtgo": { const z = [...document.querySelectorAll('.hz [aria-pressed="true"]')].map(x => x.dataset.v), nd = +((document.querySelector('#hurt-d [aria-pressed="true"]') || {}).dataset || {}).v, n = Number.isFinite(nd) ? nd : 7; if (!z.length) { toast("Touche l'endroit où tu as mal"); return true; }
      state.hurt = { z, until: dKey(addDays(new Date(), n)), at: Date.now() }; if (state.draft && state.draft.date === todayKey()) { hurtApply(state.draft); SESSIONS[state.draft.sessionId].items.forEach((_, i) => { if ((easeOf(slotEx(state.draft, i)) || {}).auto) easeTrim(state.draft, i); }); } save(true); closeSheet(null); toast("🩹 Séance adaptée"); hardRender(); return true; }
    case "hurtok": hurtDone(); return true;
    case "hurtmore": state.hurt.until = dKey(addDays(new Date(), 7)); if (state.draft && state.draft.date === todayKey()) hurtApply(state.draft); save(true); hardRender(); return true;
    case "hurtsess": (async () => { if (!SESSIONS[v] || !(await confirmDrop())) return; newDraft(v); state.extra = todayKey(); save(true); go("seance"); window.scrollTo(0, 0); })(); return true;
    case "matego": planSet(b.dataset.d, b.dataset.t); pushTo({ mate: { to: id, d: b.dataset.d, t: b.dataset.t.padStart(5, "0") } }); publish({ k: "evt", q: 1, to: id, n: `🤝 ${meM().name} vient avec toi à la salle ${dayWord(b.dataset.d)} à ${h2(b.dataset.t)}` }); toast(`🤝 C'est noté, ${member(id).name} est prévenu`); vib(30); hardRender(); return true;
    case "mateno": state.mateNo = Object.assign(Object.fromEntries(Object.entries(state.mateNo || {}).filter(([k]) => k >= todayKey())), { [id]: 1 }); save(true); hardRender(); return true;
    case "crowdday": { crowdDay = +v; const c = document.getElementById("g-crowd"); if (c) c.outerHTML = crowdCard(); return true; }
    case "planat": planSet(b.dataset.d, v); if (!isInvisible(state.me)) publish({ k: "prof", n: `📅 ${meM().name} prévoit la salle ${dayWord(b.dataset.d)} à ${h2(v)}` }); toast(`📅 Prévu ${dayWord(b.dataset.d)} à ${h2(v)}`); hardRender(); return true;
    case "expic": exPicAdd(id); return true;
    case "expicdel": { const m = meM(), p = Object.assign({}, m.exPics); delete p[id]; profTouch({ exPics: p }); openSheet(exNoteSheet(id)); render(true); return true; }
    case "cwok": state.cwSeen = v; save(true); hardRender(); return true;
    case "cwopen": openSheet(coachWeekSheet()); return true;
    case "cwai": coachWeekAI(b); return true;
  }
  return false;
}
// au lancement : la séance du jour déjà ouverte suit le mode blessure
setTimeout(() => { try { if (hurtOn() && state.draft && state.draft.date === todayKey() && !state.draft.hurtSw) { hurtApply(state.draft); if (tab === "seance") render(true); } } catch (e) {} }, 1600);

/* ---------- 🔧 photos jamais perdues ----------
   Si l'écran se redessine pendant que le sélecteur (ou l'appareil photo) est ouvert, le champ d'origine n'est plus dans la page
   et son événement n'arrivait nulle part. On le remet dans la page juste le temps de le traiter. */
document.addEventListener("click", e => {
  const i = e.target; if (!i || !i.matches || !i.matches('input[type="file"]') || i._kept) return;
  i._kept = 1;
  i.addEventListener("change", () => {
    if (i.isConnected || !i.files || !i.files.length) return;
    const box = document.createElement("div"); box.hidden = true; box.appendChild(i); ($("#app") || document.body).appendChild(box);   // #app : les champs des écrans y sont écoutés
    i.dispatchEvent(new Event("change", { bubbles: true })); setTimeout(() => box.remove(), 4000);
  });
}, true);
