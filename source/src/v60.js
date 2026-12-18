/* =================================================================
   v60 : affluence, machines en panne, réglages des potes, photo du jour,
   bilan du mois, alerte plateau, courbe de force, avant/après,
   badges d'équipe, anniversaires, légendes du tchat, MVP de la semaine.
   ================================================================= */
const gApi = (what, body) => fetch(OFQ_API + what + "/" + grpKey() + "/" + encodeURIComponent(state.me), body ? { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify(body) } : { headers: { "x-ofq-key": state.wkey || "" } }).then(r => r.ok ? r.json() : null).catch(() => null);
const gData = {}, gAt = {};
function gLoad(what, force) {
  if (!isMe() || (!force && Date.now() - (gAt[what] || 0) < 60000)) return;
  gAt[what] = Date.now();
  gApi(what).then(j => { if (j) { gData[what] = j; const c = document.getElementById("g-" + what); if (c && V60CARDS[what]) c.outerHTML = V60CARDS[what](); } });
}
async function gPost(what, body) { const j = await gApi(what, body); if (j) { gData[what] = j; gAt[what] = Date.now(); const c = document.getElementById("g-" + what); if (c && V60CARDS[what]) c.outerHTML = V60CARDS[what](); } return j; }

/* ---------- 1. AFFLUENCE DE LA SALLE ---------- */
const CROWD = [["😌", "Vide"], ["🙂", "Normal"], ["🥵", "Blindée"]];
function crowdCard() {
  if (!isMe()) return ""; gLoad("crowd");
  const d = gData.crowd, now = d && d.now, today = new Date().getDay(), h0 = new Date().getHours();
  const slot = h => { const g = d && d.grid && d.grid[today + "-" + h]; return g ? g[0] / g[1] : null; };
  const hours = Array.from({ length: 16 }, (_, i) => i + 7), calm = hours.filter(h => h >= h0 && slot(h) !== null && slot(h) < .7).sort((a, b) => slot(a) - slot(b)).slice(0, 2);
  return `<div class="card v-card" id="g-crowd"><h3>🏟️ La salle en ce moment</h3>
    <p class="small" style="margin-top:4px">${now ? `${CROWD[now.lv][0]} <b>${CROWD[now.lv][1]}</b> · signalé par ${esc((member(now.by) || {}).name || "un pote")} ${relTime(now.at)}` : "Personne n'a dit comment c'est. Tu y es ? Dis-le :"}</p>
    <div class="crowd-btns">${CROWD.map(([ic, n], i) => `<button type="button" data-act="crowdset" data-v="${i}">${ic} ${n}</button>`).join("")}</div>
    ${d && d.grid ? `<div class="crowd-day" aria-label="Affluence habituelle aujourd'hui">${hours.map(h => { const v = slot(h); return `<span class="${v === null ? "nd" : v < .7 ? "lo" : v < 1.4 ? "md" : "hi"}${h === h0 ? " now" : ""}" title="${h} h"><i></i><small>${h % 3 === 1 ? h : ""}</small></span>`; }).join("")}</div>
    <p class="xs muted" style="margin-top:4px">${calm.length ? `Le ${DAYS_FR[today]}, c'est souvent calme vers ${calm.map(h => h + " h").join(" et ")}.` : "L'appli apprend les créneaux calmes à chaque signalement."}</p>` : ""}</div>`;
}

/* ---------- 2. MACHINES EN PANNE ---------- */
function brokenCard() {
  if (!isMe()) return ""; gLoad("broken");
  const L = ((gData.broken || {}).items || []).filter(x => !x.fixed);
  return `<div class="card v-card" id="g-broken"><div class="row between"><h3>🔧 Machines en panne</h3><button type="button" class="btn ghost sm" data-act="brokenadd">＋ Signaler</button></div>
    ${L.length ? L.map(x => `<div class="cp-row"><span>⚠️</span><div style="flex:1;min-width:0"><b>${esc(x.t)}</b><p class="xs muted">${esc((member(x.by) || {}).name || "?")} · ${relTime(x.at)}</p></div><button type="button" class="btn ghost sm" data-act="brokenfix" data-id="${esc(x.id)}">Réparée ✓</button></div>`).join("") : `<p class="xs muted" style="margin-top:4px">Rien de signalé : tout marche 👌</p>`}</div>`;
}

/* ---------- 3. RÉGLAGES DES POTES (même exercice) ---------- */
function exNotesOthers(exId) {
  const L = teamMembers().filter(m => m.id !== state.me && m.exNotes && m.exNotes[exId]);
  return L.length ? `<p class="lbl" style="margin-top:14px">Les réglages des potes</p>${L.map(m => `<p class="small" style="margin-top:4px">${avatar(m)} <b>${esc(m.name)}</b> : ${esc(m.exNotes[exId])}</p>`).join("")}` : "";
}

/* ---------- 4. PHOTO DU JOUR ---------- */
function dailyCard() {
  if (!isMe()) return ""; gLoad("daily");
  const d = gData.daily, day = (d && d.day) || todayKey(), it = (d && d.items) || {}, today = it[day] || {}, mine = today[state.me];
  const past = Object.keys(it).filter(x => x !== day).sort().reverse().slice(0, 6);
  return `<div class="card v-card" id="g-daily"><div class="row between"><h3>📸 Photo du jour</h3>${mine ? `<span class="xs muted">postée ✓</span>` : `<button type="button" class="btn primary sm" data-act="dailyadd">Ma photo</button>`}</div>
    <p class="xs muted" style="margin-top:2px">Une photo par jour et par personne, prise à la salle. Le mur du groupe.</p>
    <div class="daily-grid">${teamMembers().map(m => { const x = today[m.id]; return `<div class="daily-t${x ? "" : " empty"}"${x ? ` data-act="dailyview" data-v="${esc(x.img)}" role="button"` : ""}>${x ? `<img src="${esc(mediaUrl(x.img))}" alt="Photo de ${esc(m.name)}" loading="lazy">` : `<span>${esc(m.name.charAt(0))}</span>`}<small>${esc(m.id === state.me ? "Toi" : m.name)}</small></div>`; }).join("")}</div>
    ${past.length ? `<details class="rec-more"><summary class="small">Les jours d'avant</summary>${past.map(dd => `<p class="lbl" style="margin-top:8px">${fromKey(dd).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}</p><div class="daily-grid">${Object.entries(it[dd]).map(([mid, x]) => `<div class="daily-t" data-act="dailyview" data-v="${esc(x.img)}" role="button"><img src="${esc(mediaUrl(x.img))}" alt="" loading="lazy"><small>${esc((member(mid) || {}).name || "?")}</small></div>`).join("")}</div>`).join("")}</details>` : ""}</div>`;
}
async function dailyAdd() {
  const f = await pickFile("image/*", "environment"); if (!f) return;
  toast("Envoi de ta photo…");
  try {
    const img = await shrinkImg(f, 1280), id = await uploadMedia(img, "image/jpeg", () => {});
    await gPost("daily", { img: id });
    if (!isInvisible(state.me)) publish({ k: "prof", n: `📸 ${(meM() || {}).name} a posté sa photo du jour` });
    toast("📸 Photo du jour postée"); vib(40);
  } catch (e) { toast("L'envoi a raté, réessaie"); }
}

/* ---------- 5. BILAN DU MOIS ---------- */
function monthStats(mid, ym) {
  const L = state.logs.filter(l => l.date.startsWith(ym) && l.entries && l.entries[mid]);
  let t = 0; const best = {};
  for (const l of L) for (const [id, ss] of Object.entries(l.entries[mid])) { const E = EX[id]; if (!E || !Array.isArray(ss)) continue; for (const s of ss) { t += (num(s.kg) || 0) * (num(s.reps) || 0); if (num(s.kg) > 0 && E.k !== "bw" && E.k !== "assist" && E.k !== "time") { const v = e1rm({ kg: num(s.kg), reps: num(s.reps) }, E); if (!best[id] || v > best[id]) best[id] = v; } } }
  return { n: new Set(L.map(l => l.date)).size, t: t / 1000, prs: L.reduce((a, l) => a + (((l.prs || {})[mid] || []).length), 0), best };
}
function monthCard() {
  if (!isMe() || calWho !== state.me && calWho !== "all") return "";
  const d = new Date(), cur = d.getDate() <= 7 ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : new Date(d.getFullYear(), d.getMonth(), 1);
  const ym = dKey(cur).slice(0, 7), pv = dKey(new Date(cur.getFullYear(), cur.getMonth() - 1, 1)).slice(0, 7);
  const a = monthStats(state.me, ym), b = monthStats(state.me, pv); if (!a.n && !b.n) return "";
  const diff = (x, y, f = v => v) => { const dd = x - y; return dd > 0 ? `<span class="up">▲ ${f(dd)}</span>` : dd < 0 ? `<span class="dn">▼ ${f(-dd)}</span>` : `<span class="xs muted">=</span>`; };
  const prog = Object.keys(a.best).filter(id => b.best[id]).map(id => [id, (a.best[id] - b.best[id]) / b.best[id]]).sort((x, y) => y[1] - x[1]);
  const up = prog.filter(x => x[1] > .005).slice(0, 4), flat = prog.filter(x => x[1] <= .005).slice(0, 3);
  return `<div class="card v-card month-card"><h3>📊 Bilan ${d.getDate() <= 7 ? "de " + MONTHS_FR[cur.getMonth()] : "du mois en cours"}</h3>
    <div class="m-stats"><div><b>${a.n}</b><small>séances</small>${diff(a.n, b.n)}</div><div><b>${fmt(a.t, 1)}</b><small>tonnes</small>${diff(a.t, b.t, v => fmt(v, 1))}</div><div><b>${a.prs}</b><small>records</small>${diff(a.prs, b.prs)}</div></div>
    ${up.length ? `<p class="lbl" style="margin-top:12px">📈 Ce qui monte (max estimé vs ${MONTHS_FR[+pv.slice(5) - 1]})</p>${up.map(([id, p]) => `<p class="small row between" style="margin-top:4px"><span>${esc(EX[id].n)}</span><b class="up">+${Math.round(p * 100)} %</b></p>`).join("")}` : ""}
    ${flat.length ? `<p class="lbl" style="margin-top:10px">😐 Ce qui stagne</p>${flat.map(([id]) => `<p class="small" style="margin-top:4px">${esc(EX[id].n)}</p>`).join("")}` : ""}</div>`;
}

/* ---------- 6. ALERTE PLATEAU (3 séances sans progrès) ---------- */
function plateauOf(exId) {
  const E = EX[exId]; if (!E || E.k === "time") return null;
  const L = state.logs.filter(l => l.entries && l.entries[state.me] && Array.isArray(l.entries[state.me][exId]) && l.entries[state.me][exId].length).slice(-4);
  if (L.length < 3) return null;
  const sc = L.map(l => { const b = bestSet(l.entries[state.me][exId], E); return b ? (E.k === "bw" ? num(b.reps) : e1rm({ kg: num(b.kg), reps: num(b.reps) }, E)) : 0; });
  const last3 = sc.slice(-3), mx = Math.max(...last3), first = sc.length === 4 ? sc[0] : last3[0];
  if (mx > first * 1.01 || !mx) return null;
  return { n: 3 };
}
function plateauHint(exId) {
  const p = plateauOf(exId); if (!p) return "";
  return ` <span class="plat-hint" data-act="platinfo" data-id="${esc(exId)}" role="button">⚠️ Plateau depuis 3 séances · que faire ?</span>`;
}
function platSheet(exId) {
  const E = EX[exId];
  openSheet(`<p class="eyebrow">${esc(E.n)}</p><h3 id="sheet-h" style="margin-top:6px">⚠️ Tu stagnes depuis 3 séances</h3>
    <p class="small" style="margin-top:10px">C'est normal, ça arrive à tout le monde. Essaie <b>une seule</b> de ces idées pendant 2 semaines :</p>
    <ul class="small" style="margin:8px 0 0 18px"><li><b>1 rep de plus</b> à la même charge, avant d'ajouter du poids.</li><li><b>Recule de 10 %</b> et remonte doucement (souvent tu dépasses l'ancien record).</li><li><b>Change la fourchette</b> : si tu fais 6-8 reps, passe à 10-12 pendant 3 séances.</li><li><b>Dors et mange assez</b> : 7 h de sommeil et assez de protéines, sinon rien ne monte.</li><li><b>Change de variante</b> (haltères au lieu de barre, incliné…) avec le bouton « Changer d'exercice ».</li></ul>
    <div class="acts"><button type="button" class="btn ghost" data-close>OK</button></div>`);
}

/* ---------- 7. COURBE DE FORCE ---------- */
function forceCard() {
  if (!isMe()) return "";
  const who = calWho === "all" ? state.me : calWho, cnt = {};
  for (const l of state.logs) { const e = l.entries && l.entries[who]; if (e) for (const id of Object.keys(e)) if (EX[id] && !["bw", "assist", "time"].includes(EX[id].k)) cnt[id] = (cnt[id] || 0) + 1; }
  const top = Object.entries(cnt).filter(x => x[1] >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); if (!top.length) return "";
  const COL = ["#c8ff00", "#38bdf8", "#f472b6"], series = top.map(id => {
    const wk = {};
    for (const l of state.logs) { const ss = l.entries && l.entries[who] && l.entries[who][id]; if (!Array.isArray(ss)) continue; const b = bestSet(ss, EX[id]); if (!b) continue; const w = dKey(monday(fromKey(l.date))), v = e1rm({ kg: num(b.kg), reps: num(b.reps) }, EX[id]); if (!wk[w] || v > wk[w]) wk[w] = v; }
    return { id, pts: Object.entries(wk).sort() };
  });
  const allW = [...new Set(series.flatMap(s => s.pts.map(p => p[0])))].sort(); if (allW.length < 2) return "";
  const W = 320, H = 150, P = 26, vals = series.flatMap(s => s.pts.map(p => p[1])), lo = Math.min(...vals) * .95, hi = Math.max(...vals) * 1.03;
  const x = w => P + (allW.indexOf(w) / (allW.length - 1)) * (W - P - 8), y = v => H - 18 - ((v - lo) / (hi - lo || 1)) * (H - 30);
  const lines = series.map((s, i) => `<polyline fill="none" stroke="${COL[i]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${s.pts.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ")}"/>${s.pts.map(p => `<circle cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="2.6" fill="${COL[i]}"/>`).join("")}`).join("");
  const grid = [lo, (lo + hi) / 2, hi].map(v => `<line x1="${P}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.08)"/><text x="${P - 4}" y="${y(v) + 3}" text-anchor="end" class="fc-t">${Math.round(v)}</text>`).join("");
  return `<div class="card v-card"><h3>📈 Courbe de force</h3><p class="xs muted" style="margin-top:2px">Ton max estimé (kg) semaine par semaine${who !== state.me ? ` · ${esc((member(who) || {}).name)}` : ""}</p>
    <svg viewBox="0 0 ${W} ${H}" class="fc" role="img" aria-label="Courbe de force">${grid}${lines}<text x="${P}" y="${H - 4}" class="fc-t">${esc(shortDate(allW[0]))}</text><text x="${W - 4}" y="${H - 4}" text-anchor="end" class="fc-t">${esc(shortDate(allW[allW.length - 1]))}</text></svg>
    <div class="mu-leg">${series.map((s, i) => { const a = s.pts[0][1], z = s.pts[s.pts.length - 1][1]; return `<span><i style="background:${COL[i]}"></i>${esc(EX[s.id].n)} ${Math.round(z)} kg${z > a ? ` (+${Math.round(z - a)})` : ""}</span>`; }).join("")}</div></div>`;
}

/* ---------- 8. AVANT / APRÈS (photos privées) ---------- */
let cmpSel = [];
async function cmpOpen() {
  const l = progCache || await progList().catch(() => []); progCache = l;
  if (l.length < 2) { toast("Ajoute au moins 2 photos de progression"); return; }
  if (cmpSel.length !== 2) cmpSel = [l[0].id, l[l.length - 1].id];
  const u = p => progUrls[p.id] || (progUrls[p.id] = URL.createObjectURL(p.blob)), A = l.find(p => p.id === cmpSel[0]) || l[0], Z = l.find(p => p.id === cmpSel[1]) || l[l.length - 1];
  const wAt = d => { const ws = ((meM() || {}).weights || []).filter(w => (w.d || w.date) <= d).sort((a, b) => ((a.d || a.date) < (b.d || b.date) ? -1 : 1)); return ws.length ? ws[ws.length - 1].kg : null; };
  const lab = p => `${shortDate(p.d)}${wAt(p.d) ? ` · ${fmt(wAt(p.d), 1)} kg` : ""}`;
  openSheet(`<p class="eyebrow">🔒 Privé, sur ce téléphone</p><h3 id="sheet-h" style="margin-top:6px">Avant / après</h3>
    <div class="ba" id="ba"><img src="${u(Z)}" alt="Après"><div class="ba-top" id="ba-top" style="width:50%"><img src="${u(A)}" alt="Avant"></div><i class="ba-bar" id="ba-bar" style="left:50%"></i><span class="ba-l">${esc(lab(A))}</span><span class="ba-r">${esc(lab(Z))}</span></div>
    <input type="range" min="0" max="100" value="50" id="ba-rng" aria-label="Glisser pour comparer" style="width:100%;margin-top:10px">
    <p class="lbl" style="margin-top:10px">Choisis les 2 photos</p><div class="pp-strip">${l.map(p => `<button type="button" class="pp-th${cmpSel.includes(p.id) ? " sel" : ""}" data-act="cmppick" data-id="${esc(p.id)}"><img src="${u(p)}" alt=""><small>${esc(shortDate(p.d))}</small></button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  const r = $("#ba-rng"); if (r) r.addEventListener("input", () => { const v = r.value + "%"; $("#ba-top").style.width = v; $("#ba-bar").style.left = v; });
  const top = $("#ba-top img"), box = $("#ba"); if (top && box) top.style.width = box.clientWidth + "px";
}
function cmpPick(id) { cmpSel = cmpSel.includes(id) ? cmpSel.filter(x => x !== id) : cmpSel.concat(id).slice(-2); if (cmpSel.length === 2) { const l = progCache || []; cmpSel.sort((a, b) => (l.find(p => p.id === a) || {}).d < (l.find(p => p.id === b) || {}).d ? -1 : 1); cmpOpen(); } else { document.querySelectorAll(".pp-th").forEach(b => b.classList.toggle("sel", cmpSel.includes(b.dataset.id))); } }

/* ---------- 9. BADGES D'ÉQUIPE ---------- */
function teamBadges() {
  const ms = teamMembers(), L = state.logs, tot = new Set(L.map(l => l.date + Object.keys(l.entries || {}).join())).size + ms.reduce((a, m) => a + preOf(m.id), 0);
  const wkT = {}, dayN = {}, wkWho = {};
  for (const l of L) { const w = dKey(monday(fromKey(l.date))); for (const [mid, ex] of Object.entries(l.entries || {})) { (dayN[l.date] = dayN[l.date] || new Set()).add(mid); (wkWho[w] = wkWho[w] || new Set()).add(mid); for (const ss of Object.values(ex || {})) if (Array.isArray(ss)) for (const s of ss) wkT[w] = (wkT[w] || 0) + (num(s.kg) || 0) * (num(s.reps) || 0); } }
  const maxWkT = Math.max(0, ...Object.values(wkT)) / 1000, maxDay = Math.max(0, ...Object.values(dayN).map(s => s.size)), allWeek = Object.values(wkWho).some(s => ms.length > 1 && ms.every(m => s.has(m.id))), fl = groupFlame().n;
  const prs = L.reduce((a, l) => a + Object.values(l.prs || {}).reduce((x, y) => x + y.length, 0), 0);
  return [["💯", "100 séances", "à tous", tot, 100], ["🏟️", "250 séances", "à tous", tot, 250], ["🚀", "500 séances", "à tous", tot, 500], ["🏋️", "10 tonnes", "en une semaine", maxWkT, 10], ["👥", "Jour de rush", "4 potes le même jour", maxDay, 4], ["🤝", "Tous présents", "tout le monde la même semaine", allWeek ? 1 : 0, 1], ["🔥", "Flamme de 4", "4 semaines d'affilée", fl, 4], ["🌋", "Flamme de 12", "12 semaines d'affilée", fl, 12], ["👑", "50 records", "battus à tous", prs, 50]];
}
function teamBadgesCard() {
  if (!isMe()) return "";
  const B = teamBadges(), got = B.filter(b => b[3] >= b[4]).length;
  return `<div class="card v-card"><div class="row between"><h3>🎖️ Badges d'équipe</h3><span class="xs muted">${got}/${B.length}</span></div><p class="xs muted" style="margin-top:2px">Ils se débloquent ensemble.</p>
    <div class="tb-grid">${B.map(([ic, n, d, v, goal]) => { const ok = v >= goal; return `<div class="tb${ok ? " ok" : ""}"><span>${ic}</span><b>${esc(n)}</b><small>${esc(d)}</small>${ok ? "" : `<div class="goal-bar"><i style="width:${Math.min(100, Math.round(v / goal * 100))}%"></i></div><small>${typeof v === "number" ? fmt(Math.min(v, goal), v % 1 ? 1 : 0) : v}/${goal}</small>`}</div>`; }).join("")}</div></div>`;
}

/* ---------- 10. ANNIVERSAIRES ---------- */
function bdayToday() { const t = todayKey().slice(5); return teamMembers().filter(m => m.bday === t); }
function bdayCard() {
  const L = bdayToday(); if (!L.length) return "";
  const me = L.some(m => m.id === state.me);
  if (me && state.bdaySeen !== todayKey()) { state.bdaySeen = todayKey(); save(true); setTimeout(() => confetti(["#f472b6", "#facc15", "#c8ff00", "#38bdf8"]), 600); }
  return `<div class="card bday-card"><span>🎂</span><div><h3>${me ? "Joyeux anniversaire !" : `C'est l'anniversaire de ${L.map(m => esc(m.name)).join(" et ")} !`}</h3><p class="small muted">${me ? "Toute l'équipe te souhaite une grosse année de gains 💪 Ta séance cadeau : ce que tu veux, et pas de jambes 😄" : "Souhaite-lui dans le tchat 🎉"}</p></div>${me ? "" : `<button type="button" class="btn primary sm" data-act="bdaywish" data-id="${esc(L[0].id)}">🎉</button>`}</div>`;
}
function bdayMoiCard() {
  const m = meM(); if (!m) return "";
  return `<div class="card v-card"><div class="row between"><div><h3>🎂 Mon anniversaire</h3><p class="xs muted" style="margin-top:2px">${m.bday ? `Le ${+m.bday.slice(3)} ${MONTHS_FR[+m.bday.slice(0, 2) - 1]} : le groupe et le bot te le souhaiteront.` : "Pour que le groupe te le souhaite (juste le jour et le mois)."}</p></div><button type="button" class="btn ghost sm" data-act="bdayset">${m.bday ? "Changer" : "Ajouter"}</button></div></div>`;
}
async function bdaySet() {
  const m = meM(); if (!m) return;
  const v = await askText("Ton anniversaire (jour/mois, ex. 14/07)", "14/07", m.bday ? `${m.bday.slice(3)}/${m.bday.slice(0, 2)}` : "");
  if (v === null || v === undefined) return;
  if (!String(v).trim()) { profTouch({ bday: null }); hardRender(); return; }
  const mt = String(v).trim().match(/^(\d{1,2})\s*[\/.\- ]\s*(\d{1,2})$/);
  if (!mt || +mt[1] < 1 || +mt[1] > 31 || +mt[2] < 1 || +mt[2] > 12) { toast("Écris comme ça : 14/07"); return; }
  profTouch({ bday: `${mt[2].padStart(2, "0")}-${mt[1].padStart(2, "0")}` }); toast("🎂 C'est noté"); hardRender();
}

/* ---------- 11. MUR DES LÉGENDES (les meilleures phrases du tchat) ---------- */
function legendCard() {
  if (!isMe()) return ""; gLoad("legend");
  const L = ((gData.legend || {}).items || []).slice().reverse();
  return `<div class="card v-card" id="g-legend"><h3>📜 Mur des légendes</h3><p class="xs muted" style="margin-top:2px">Appuie longtemps sur un message du tchat › ⭐ Légende pour l'ajouter.</p>
    ${L.length ? L.slice(0, 4).map(x => `<blockquote class="leg">« ${esc(x.t)} »<small>— ${esc(x.who || "?")}</small></blockquote>`).join("") + (L.length > 4 ? `<details class="rec-more"><summary class="small">Les ${L.length} légendes</summary>${L.slice(4).map(x => `<blockquote class="leg">« ${esc(x.t)} »<small>— ${esc(x.who || "?")}</small></blockquote>`).join("")}</details>` : "") : `<p class="small muted" style="margin-top:8px">Pas encore de légende.</p>`}</div>`;
}
async function legendAdd(id) {
  const m = rawList(convOf()).find(x => x.id === id); if (!m || !m.t) return;
  const j = await gPost("legend", { t: m.t, who: (member(m.mid) || {}).name || "?", mt: m.ts || 0 });
  closeSheet(null); toast(j ? "⭐ Ajouté au mur des légendes" : "Pas envoyé, réessaie");
  if (j && !isInvisible(state.me)) publish({ k: "prof", n: `📜 Nouvelle légende : « ${m.t.slice(0, 80)} »` });
}

/* ---------- 12. MVP DE LA SEMAINE (vote du dimanche) ---------- */
function mvpWinner(wk) { const v = {}; teamMembers().forEach(m => { const x = (m.mvp || {})[wk]; if (x && x !== m.id) v[x] = (v[x] || 0) + 1; }); const top = Object.entries(v).sort((a, b) => b[1] - a[1]); return top.length && (top.length < 2 || top[0][1] > top[1][1]) ? top[0][0] : null; }
function mvpCount(mid) { const cur = wkMon(), wks = new Set(); teamMembers().forEach(m => Object.keys(m.mvp || {}).forEach(w => w < cur && wks.add(w))); return [...wks].filter(w => mvpWinner(w) === mid).length; }
function mvpCard() {
  if (!isMe()) return "";
  const dow = new Date().getDay(), wk = dow === 1 ? dKey(addDays(fromKey(wkMon()), -7)) : wkMon(), open = dow === 0 || dow === 1;
  const lastW = mvpWinner(dKey(addDays(fromKey(wkMon()), -7)));
  if (!open) return lastW ? `<div class="card v-card"><h3>🏅 MVP de la semaine dernière : ${esc((member(lastW) || {}).name || "?")}</h3><p class="xs muted" style="margin-top:2px">Le vote rouvre dimanche.</p></div>` : "";
  const mine = ((meM() || {}).mvp || {})[wk], votes = teamMembers().filter(m => (m.mvp || {})[wk]).length;
  return `<div class="card v-card"><h3>🏅 Vote : le MVP de la semaine</h3><p class="xs muted" style="margin-top:2px">Qui a tout donné cette semaine ? (pas toi 😄) · vote ouvert dimanche et lundi · ${votes} vote${votes > 1 ? "s" : ""}</p>
    <div class="chips" style="margin-top:8px">${teamMembers().filter(m => m.id !== state.me).map(m => `<button type="button" class="chip${mine === m.id ? " on" : ""}" data-act="mvpvote" data-id="${esc(m.id)}" data-v="${wk}">${esc(m.name)}</button>`).join("")}</div></div>`;
}
function mvpVote(id, wk) {
  const m = meM(); if (!m || id === state.me) return;
  const v = Object.assign({}, m.mvp || {}); v[wk] = id; Object.keys(v).sort().slice(0, -20).forEach(k => delete v[k]);
  profTouch({ mvp: v }); toast(`🏅 Vote pour ${(member(id) || {}).name}`); hardRender();
}

/* ---------- cartes rechargées quand le serveur répond ---------- */
const V60CARDS = { crowd: crowdCard, broken: brokenCard, daily: dailyCard, legend: legendCard };

/* ---------- actions ---------- */
function v60Act(act, b) {
  switch (act) {
    case "crowdset": gPost("crowd", { lv: +b.dataset.v }).then(j => j && toast("Merci, le groupe est prévenu 👍")); vib(20); return true;
    case "brokenadd": askText("Quelle machine ? (ex. poulie haute n°2, câble cassé)", "Machine et problème", "").then(v => { if (v && String(v).trim().length >= 2) gPost("broken", { add: String(v).trim() }).then(j => j && toast("🔧 Signalé au groupe")); }); return true;
    case "brokenfix": gPost("broken", { fix: b.dataset.id }).then(j => j && toast("✓ Merci !")); return true;
    case "dailyadd": dailyAdd(); return true;
    case "dailyview": openSheet(imgViewer(mediaUrl(b.dataset.v))); return true;
    case "platinfo": platSheet(b.dataset.id); return true;
    case "cmpopen": cmpOpen(); return true;
    case "cmppick": cmpPick(b.dataset.id); return true;
    case "bdayset": bdaySet(); return true;
    case "bdaywish": teamSay(`🎂 Joyeux anniversaire ${(member(b.dataset.id) || {}).name} ! 🎉💪`); toast("🎉 Message envoyé dans le tchat"); return true;
    case "msglegend": legendAdd(b.dataset.id); return true;
    case "mvpvote": mvpVote(b.dataset.id, b.dataset.v); return true;
  }
  return false;
}
