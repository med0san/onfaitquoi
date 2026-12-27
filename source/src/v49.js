/* =================================================================
   v49 : fin d'année (Wrapped, calendrier de l'avent, résolutions, pronos),
   séance (coach vocal, direct, copier une séance, carte des muscles),
   équipe (planning, vocaux transcrits, records en direct),
   nutrition / IA (scanner, protéines, programme 8 semaines, technique),
   carte des potes (chacun choisit de partager sa position).
   ================================================================= */

/* ---------- outils communs ---------- */
const meM = () => member(state.me);
const isMe = () => !!(state.me && state.me !== "all" && !(typeof isPending === "function" && isPending()));
const myLogsY = y => state.logs.filter(l => l.date.startsWith(y + "-") && l.entries && l.entries[state.me]);
const wkMon = (d = new Date()) => dKey(monday(d));
const DAYS_FR = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
async function aiJ(prompt, blob) {
  const t = String(await gemini(prompt, blob));
  try { return JSON.parse(t); } catch (e) {}
  const m = t.match(/\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch (e) {}
  throw new Error("Réponse de l'IA illisible");
}
function aiErr(e) {
  const s = String(e && e.message || e);
  if (/no key/.test(s)) return "Il faut une clé Gemini (Moi › IA photo), ou que le chef partage la sienne";
  if (/429|quota|trop de demandes/i.test(s)) return "L'IA est surchargée, réessaie dans une minute";
  return "L'IA n'a pas répondu : " + s.slice(0, 80);
}
function pickFile(accept, capture) {
  return new Promise(ok => {
    const i = document.createElement("input"); i.type = "file"; i.accept = accept; if (capture) i.setAttribute("capture", capture);
    i.onchange = () => ok(i.files && i.files[0] || null); i.click();
  });
}
async function shrinkImg(file, max = 1280) {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", .85));
  } catch (e) { return file; }
}

/* =================================================================
   1. PASSIONE WRAPPED 2026
   ================================================================= */
function wrapStats(y) {
  const me = state.me, L = myLogsY(y), e = Object.create(null);
  let vol = 0, sets = 0, reps = 0, prs = 0, mins = 0, best = null;
  const dates = new Set(), dow = [0, 0, 0, 0, 0, 0, 0], months = Array(12).fill(0);
  for (const l of L) {
    dates.add(l.date);
    const ex = l.entries[me] || {};
    for (const [id, ss] of Object.entries(ex)) {
      const E = EX[id]; if (!E) continue;
      e[id] = (e[id] || 0) + ss.length; sets += ss.length;
      for (const s of ss) {
        reps += s.reps || 0; vol += (s.kg || 0) * (s.reps || 0);
        if (s.kg > 0 && E.k !== "assist" && E.k !== "bw" && E.k !== "time") { const v = e1rm(s, E); if (!best || v > best.v) best = { id, s, v }; }
      }
    }
    prs += ((l.prs || {})[me] || []).length;
    mins += +((l.dur || {})[me] || 0);
  }
  for (const d of dates) { const D = fromKey(d); dow[D.getDay()]++; months[D.getMonth()]++; }
  const top = Object.entries(e).sort((a, b) => b[1] - a[1]);
  // semaines d'affilée avec au moins une séance
  const wks = [...new Set([...dates].map(d => dKey(monday(fromKey(d)))))].sort();
  let streak = 0, cur = 0, prev = null;
  for (const w of wks) { cur = prev && dKey(addDays(fromKey(prev), 7)) === w ? cur + 1 : 1; streak = Math.max(streak, cur); prev = w; }
  // le pote avec qui tu as le plus souvent fait ta séance le même jour
  const duo = {};
  for (const l of state.logs) if (l.date.startsWith(y + "-") && dates.has(l.date)) for (const mid of Object.keys(l.entries || {})) if (mid !== me && member(mid)) (duo[mid] = duo[mid] || new Set()).add(l.date);
  const duoTop = Object.entries(duo).map(([k, s]) => [k, s.size]).sort((a, b) => b[1] - a[1])[0] || null;
  // classement du groupe au nombre de séances
  const rank = teamMembers().map(m => [m.id, new Set(state.logs.filter(l => l.date.startsWith(y + "-") && l.entries && l.entries[m.id]).map(l => l.date)).size + (+y === PRE_YEAR ? preOf(m.id) : 0)]).sort((a, b) => b[1] - a[1]);
  const pos = rank.findIndex(x => x[0] === me) + 1;
  return { y, n: dates.size + (+y === PRE_YEAR ? preOf(me) : 0), vol, sets, reps, prs, mins, best, top, streak, duo: duoTop, rank, pos,
    dow: dow.indexOf(Math.max(...dow)), month: months.indexOf(Math.max(...months)), monthN: Math.max(...months) };
}
function wrapSlides(s) {
  const m = meM(), name = m ? m.name : "toi", c = [];
  const big = (v, u) => `<div class="wr-big">${v}${u ? `<small>${u}</small>` : ""}</div>`;
  c.push({ bg: "#c8ff00", fg: "#0b0d09", h: `<p class="wr-k">Passione Wrapped</p>${big(s.y)}<p class="wr-t">${esc(name)}, voici ton année à la salle.</p><p class="wr-s">Touche l'écran pour avancer ›</p>` });
  if (!s.n) { c.push({ bg: "#1d2414", h: `<p class="wr-t">Pas encore de séance notée en ${s.y}.</p><p class="wr-s">Rendez-vous l'an prochain 💪</p>` }); return c; }
  c.push({ bg: "#7c3aed", h: `<p class="wr-k">Cette année tu es venu</p>${big(s.n, " fois")}<p class="wr-t">${s.sets ? `${fmtInt(s.sets)} séries, ${fmtInt(s.reps)} répétitions.` : ""}</p>${s.mins ? `<p class="wr-s">${fmtInt(s.mins / 60)} heures passées à t'entraîner.</p>` : ""}` });
  if (s.vol > 0) {
    const t = s.vol / 1000, cmp = t >= 30 ? [`${fmt(t / 5, 0)} éléphants`, "🐘"] : t >= 2 ? [`${fmt(t / 1.2, 0)} voitures`, "🚗"] : [`${fmt(s.vol / 80, 0)} personnes`, "🧍"];
    c.push({ bg: "#0ea5e9", h: `<p class="wr-k">Au total tu as soulevé</p>${big(fmt(t, 1), " tonnes")}<p class="wr-t">Comme soulever ${cmp[0]} ${cmp[1]}</p>` });
  }
  if (s.top.length) c.push({ bg: "#f97316", h: `<p class="wr-k">Ton exercice n°1</p><p class="wr-mid">${esc(EX[s.top[0][0]].n)}</p><p class="wr-t">${s.top[0][1]} séries cette année</p>${s.top.slice(1, 4).map((x, i) => `<p class="wr-s">${i + 2}. ${esc(EX[x[0]].n)} · ${x[1]} séries</p>`).join("")}` });
  if (s.best) c.push({ bg: "#e11d48", h: `<p class="wr-k">Ta plus grosse perf</p><p class="wr-mid">${esc(EX[s.best.id].n)}</p>${big(fmt(s.best.s.kg, 1), " kg")}<p class="wr-t">× ${s.best.s.reps} reps${s.prs ? ` · ${s.prs} record${s.prs > 1 ? "s" : ""} battu${s.prs > 1 ? "s" : ""} dans l'année` : ""}</p>` });
  c.push({ bg: "#14b8a6", h: `<p class="wr-k">Ta régularité</p>${big(s.streak, s.streak > 1 ? " semaines" : " semaine")}<p class="wr-t">d'affilée sans lâcher, au mieux.</p><p class="wr-s">Ton jour préféré : le ${DAYS_FR[s.dow]}. Ton meilleur mois : ${MONTHS_FR[s.month]} (${s.monthN} séances).</p>` });
  if (s.duo) { const d = member(s.duo[0]); c.push({ bg: "#a855f7", h: `<p class="wr-k">Ton duo de l'année</p><div class="wr-av">${avatar(d, true)}</div><p class="wr-mid">${esc(d.name)}</p><p class="wr-t">${s.duo[1]} jours où vous étiez tous les deux à la salle.</p>` }); }
  if (s.rank.length > 1) c.push({ bg: "#eab308", fg: "#111", h: `<p class="wr-k">Dans le groupe</p>${big(s.pos === 1 ? "🥇" : s.pos === 2 ? "🥈" : s.pos === 3 ? "🥉" : s.pos + "e")}<p class="wr-t">${s.pos === 1 ? "Le plus assidu de tout le groupe !" : `${s.pos}e sur ${s.rank.length} au nombre de séances.`}</p>${s.rank.slice(0, 5).map((x, i) => `<p class="wr-s">${i + 1}. ${esc((member(x[0]) || {}).name || "?")} · ${x[1]}</p>`).join("")}` });
  c.push({ bg: "#0b0d09", final: true, h: `<p class="wr-k">${s.y} en résumé</p><div class="wr-sum"><div><b>${s.n}</b><small>séances</small></div><div><b>${fmt(s.vol / 1000, 1)}</b><small>tonnes</small></div><div><b>${s.prs}</b><small>records</small></div><div><b>${s.streak}</b><small>sem. d'affilée</small></div></div>
    <button type="button" class="btn primary" data-wr="share" style="margin-top:22px">📤 Partager en story</button><button type="button" class="btn ghost" data-wr="close" style="margin-top:8px">Fermer</button>` });
  return c;
}
let wrapS = null;
function wrapOpen(y = 2026) {
  if (!isMe()) return;
  const s = wrapStats(y); wrapS = { s, slides: wrapSlides(s), i: 0 };
  let o = document.getElementById("wrapped");
  if (!o) {
    o = document.createElement("div"); o.id = "wrapped"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Ton année");
    o.addEventListener("click", e => {
      const b = e.target.closest("[data-wr]");
      if (b) { if (b.dataset.wr === "close") wrapClose(); else if (b.dataset.wr === "share") wrapShare(); return; }
      if (!wrapS) return;
      const back = e.clientX < innerWidth * .3;
      wrapS.i = Math.max(0, Math.min(wrapS.slides.length - 1, wrapS.i + (back ? -1 : 1))); wrapDraw();
    });
    document.body.appendChild(o);
  }
  wrapDraw();
}
function wrapDraw() {
  const o = document.getElementById("wrapped"); if (!o || !wrapS) return;
  const sl = wrapS.slides[wrapS.i];
  o.style.background = sl.bg; o.style.color = sl.fg || "#fff";
  o.innerHTML = `<div class="wr-bars">${wrapS.slides.map((_, i) => `<i class="${i < wrapS.i ? "done" : i === wrapS.i ? "on" : ""}"></i>`).join("")}</div><button type="button" class="wr-x" data-wr="close" aria-label="Fermer">✕</button><div class="wr-body">${sl.h}</div>`;
  clearTimeout(wrapS.t); if (!sl.final) wrapS.t = setTimeout(() => { if (wrapS && wrapS.i < wrapS.slides.length - 1) { wrapS.i++; wrapDraw(); } }, 6500);
}
function wrapClose() { if (wrapS) clearTimeout(wrapS.t); wrapS = null; const o = document.getElementById("wrapped"); if (o) o.remove(); }
async function wrapShare() {
  if (!wrapS) return;
  const s = wrapS.s, m = meM(), c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 1080, 1920);
  g.addColorStop(0, "#1a2b05"); g.addColorStop(.5, "#0b0d09"); g.addColorStop(1, "#2e1065"); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  x.textAlign = "center"; x.fillStyle = "#c8ff00"; x.font = "800 64px system-ui, sans-serif"; x.fillText("PASSIONE WRAPPED", 540, 220);
  x.fillStyle = "#fff"; x.font = "900 260px system-ui, sans-serif"; x.fillText(String(s.y), 540, 480);
  x.font = "700 64px system-ui, sans-serif"; x.fillText(m ? m.name : "", 540, 600);
  const rows = [[s.n, "séances"], [fmt(s.vol / 1000, 1) + " t", "soulevées"], [s.prs, "records"], [s.streak, "semaines d'affilée"]];
  rows.forEach((r, i) => { const yy = 820 + i * 220; x.fillStyle = "#c8ff00"; x.font = "900 130px system-ui, sans-serif"; x.fillText(String(r[0]), 540, yy); x.fillStyle = "rgba(255,255,255,.8)"; x.font = "600 48px system-ui, sans-serif"; x.fillText(r[1], 540, yy + 62); });
  if (s.top.length) { x.fillStyle = "#fff"; x.font = "600 46px system-ui, sans-serif"; x.fillText("Exo n°1 : " + EX[s.top[0][0]].n, 540, 1760); }
  x.fillStyle = "rgba(255,255,255,.55)"; x.font = "500 36px system-ui, sans-serif"; x.fillText("On fait quoi ? · " + (curGroup().name || ""), 540, 1860);
  const url = c.toDataURL("image/jpeg", .9);
  try { if (NATIVE && typeof NATIVE.shareImage === "function") { NATIVE.shareImage(url); return; } } catch (e) {}
  try { const b = await (await fetch(url)).blob(), f = new File([b], `wrapped-${s.y}.jpg`, { type: "image/jpeg" }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: `Mon année ${s.y}` }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = url; a.download = `wrapped-${s.y}.jpg`; a.click(); toast("Image enregistrée : partage-la depuis ta galerie");
}
function wrapCard() {
  const now = new Date();
  if (!isMe() || !(now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 15))) return "";
  const y = now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1;
  return `<button type="button" class="wrap-card" data-act="wrapopen" data-v="${y}"><span>🎁</span><span class="wc-t"><b>Ton Wrapped ${y}</b><small>Ton année à la salle en quelques écrans</small></span><i>›</i></button>`;
}

/* =================================================================
   2. CALENDRIER DE L'AVENT (1er → 24 décembre)
   ================================================================= */
const ADVENT = ["50 pompes dans la journée", "3 min de gainage au total", "100 squats dans la journée", "10 000 pas", "30 burpees", "Une séance complète", "5 min d'étirements avant de dormir", "40 fentes (20 par jambe)",
  "2 L d'eau dans la journée", "60 pompes", "Une séance avec un pote", "4 min de chaise contre le mur au total", "100 abdos (crunchs)", "Pas d'ascenseur de la journée", "50 dips (banc ou chaise)", "Une séance + 15 min de cardio",
  "150 squats", "30 min de marche rapide", "Une photo de ta séance dans le tchat", "80 pompes", "5 min de gainage au total", "Un record battu (n'importe quel exo)", "200 sauts à la corde (ou jumping jacks)", "La séance de Noël : 100 pompes, 100 squats, 100 abdos"];
function advDay() { const n = new Date(); return n.getMonth() === 11 ? Math.min(24, n.getDate()) : 0; }
function advDone(m) { return m && Array.isArray(m.adv) ? m.adv.filter(x => x >= 1 && x <= 24) : []; }
function adventCard() {
  const d = advDay(); if (!isMe() || !d || new Date().getDate() > 26) return "";
  const me = meM(), done = new Set(advDone(me)), today = teamMembers().filter(m => advDone(m).includes(d));
  return `<div class="card adv-card"><div class="row between"><div><h3>🎄 Calendrier de l'avent</h3><p class="small" style="margin-top:4px">Case ${d} : <b>${esc(ADVENT[d - 1])}</b></p></div></div>
    <div class="adv-grid">${Array.from({ length: 24 }, (_, i) => i + 1).map(n => `<button type="button" class="adv-c${done.has(n) ? " ok" : ""}${n === d ? " today" : ""}${n > d ? " lock" : ""}" data-act="advopen" data-v="${n}" ${n > d ? "disabled" : ""} aria-label="Case ${n}${done.has(n) ? ", faite" : ""}">${done.has(n) ? "✓" : n > d ? "🔒" : n}</button>`).join("")}</div>
    <p class="small muted" style="margin-top:8px">${done.size}/24 cases pour toi${done.size >= 20 ? " · 🏅 badge Lutin d'acier débloqué" : ` · 20 cases = badge 🏅 Lutin d'acier`}</p>
    ${today.length ? `<p class="small" style="margin-top:4px">Case du jour faite par : ${today.map(m => esc(m.id === state.me ? "toi" : m.name)).join(", ")}</p>` : ""}</div>`;
}
function advSheet(n) {
  const done = advDone(meM()).includes(n);
  openSheet(`<p class="eyebrow">🎄 Case ${n}</p><h3 id="sheet-h" style="margin-top:6px">${esc(ADVENT[n - 1])}</h3>
    <p class="small muted" style="margin-top:8px">${n < advDay() ? "Pas grave si c'est en retard : tu peux rattraper une case." : "À faire aujourd'hui, où tu veux."}</p>
    <div class="acts">${done ? `<button type="button" class="btn ghost" data-act="advundo" data-v="${n}">Annuler la case</button>` : `<button type="button" class="btn primary" data-act="advdone" data-v="${n}">✓ C'est fait !</button>`}<button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}
function advSet(n, on) {
  const me = meM(); if (!me) return;
  const s = new Set(advDone(me)); if (on) s.add(n); else s.delete(n);
  profTouch({ adv: [...s].sort((a, b) => a - b) });
  closeSheet(null);
  if (on) {
    confetti(["#ef4444", "#22c55e", "#ffffff", "#facc15"]); vib([40, 30, 80]);
    if (s.size === 20) toast("🏅 Badge Lutin d'acier débloqué !", true); else toast(`🎄 Case ${n} validée`);
    if (!isInvisible(state.me)) publish({ k: "prof", n: `🎄 ${me.name} a validé la case ${n} du calendrier de l'avent` });
  }
  hardRender();
}

/* =================================================================
   3. RÉSOLUTIONS 2027
   ================================================================= */
function goalProgress(m, g) {
  if (g.type === "lift") {
    const E = EX[g.ex]; if (!E) return null;
    const target = g.kg * (1 + (g.reps || 1) / 30), b0 = bestOf(m.id, g.ex), b = b0 ? { kg: b0.kg, reps: b0.r } : null, cur = b ? e1rm(b, E) : 0;
    // date estimée : progression des 8 dernières semaines
    const since = dKey(addDays(new Date(), -56)), pts = [];
    for (const l of state.logs) if (l.date >= since && l.entries && l.entries[m.id] && l.entries[m.id][g.ex]) { const s = bestSet(l.entries[m.id][g.ex], E); pts.push([fromKey(l.date).getTime(), e1rm(s, E)]); }
    let eta = null;
    if (pts.length >= 3 && cur < target) {
      const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
      const sl = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / (pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0) || 1);
      if (sl > 0) { const t = mx + (target - my) / sl; if (t > Date.now() && t < Date.now() + 2 * 365 * 864e5) eta = new Date(t); }
    }
    return { pct: target ? Math.min(1, cur / target) : 0, label: `${esc(E.n)} : ${fmt(g.kg, 1)} kg${g.reps > 1 ? ` × ${g.reps}` : ""}`, now: cur ? `Aujourd'hui : ${fmt(b.kg, 1)} kg × ${b.reps}` : "Pas encore fait", eta, done: cur >= target };
  }
  if (g.type === "weight") {
    const w = curWeight(m), start = g.from || w;
    const pct = start === g.kg ? 1 : Math.max(0, Math.min(1, (start - w) / (start - g.kg)));
    return { pct, label: `Peser ${fmt(g.kg, 1)} kg`, now: `Aujourd'hui : ${fmt(w, 1)} kg`, done: (start > g.kg ? w <= g.kg : w >= g.kg) };
  }
  if (g.type === "sessions") {
    const n = new Set(state.logs.filter(l => l.date.startsWith((g.y || 2027) + "-") && l.entries && l.entries[m.id]).map(l => l.date)).size;
    return { pct: Math.min(1, n / g.n), label: `${g.n} séances en ${g.y || 2027}`, now: `${n} faites`, done: n >= g.n };
  }
  return { pct: 0, label: esc(g.t || "Objectif"), now: "", done: !!g.ok };
}
function goalsHTML(m, mine) {
  const gs = Array.isArray(m.goals) ? m.goals.slice(0, 6) : [];
  if (!gs.length) return mine ? `<p class="small muted">Fixe-toi 1 à 3 objectifs. Avec une date, l'appli te dit chaque semaine quoi viser et si tu es en avance ou en retard. Le groupe les voit.</p>` : "";
  return gs.map(g => { const p = goalProgress(m, g); if (!p) return ""; return `<div class="goal${p.done ? " ok" : ""}"><div class="row between"><b>${p.done ? "✅ " : ""}${p.label}</b>${mine ? `<button type="button" class="sh-x" data-act="goaldel" data-id="${esc(g.id)}" aria-label="Supprimer l'objectif">✕</button>` : ""}</div>
    <div class="goal-bar"><i style="width:${Math.round(p.pct * 100)}%"></i></div><p class="xs muted">${p.now}${p.eta && !p.done ? ` · à ce rythme : ${p.eta.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : ""}</p>${g.type === "lift" && g.by && !p.done ? goalPlanHTML(m, g) : ""}</div>`; }).join("");
}
function goalsCard() {
  const m = meM(); if (!m) return "";
  return `<div class="card v-card"><h3>🎯 Mes objectifs</h3>${goalsHTML(m, true)}<button type="button" class="btn ghost sm" style="margin-top:10px" data-act="goaladd">＋ Ajouter un objectif</button></div>`;
}
function goalSheet() {
  const lifts = Object.entries(EX).filter(([, e]) => !e.street && !["time", "assist", "bw"].includes(e.k)).sort((a, b) => a[1].n.localeCompare(b[1].n));
  openSheet(`<p class="eyebrow">Objectif</p><h3 id="sheet-h" style="margin-top:6px">🎯 Nouvel objectif</h3>
    <div class="seg" style="margin-top:12px" id="gl-type"><button type="button" aria-pressed="true" data-gt="lift">Charge</button><button type="button" aria-pressed="false" data-gt="weight">Poids</button><button type="button" aria-pressed="false" data-gt="sessions">Séances</button></div>
    <div id="gl-lift" style="margin-top:10px"><select class="input" id="gl-ex">${lifts.map(([id, e]) => `<option value="${id}"${id === "dc_barre" ? " selected" : ""}>${esc(e.n)}</option>`).join("")}</select>
      <div class="row" style="gap:8px;margin-top:8px"><input class="input" id="gl-kg" inputmode="decimal" placeholder="kg (ex. 100)" style="flex:1"><input class="input" id="gl-reps" inputmode="numeric" placeholder="reps (1)" style="width:110px"></div>
      <label class="lbl" for="gl-by" style="margin-top:12px">Pour quand ? (facultatif)</label><input class="input" type="date" id="gl-by" min="${dKey(addDays(new Date(), 7))}" max="${dKey(addDays(new Date(), 730))}"><p class="xs muted" id="gl-warn" style="margin-top:6px"></p></div>
    <div id="gl-weight" style="margin-top:10px;display:none"><input class="input" id="gl-w" inputmode="decimal" placeholder="Poids visé en kg (ex. 75)"></div>
    <div id="gl-sess" style="margin-top:10px;display:none"><input class="input" id="gl-n" inputmode="numeric" placeholder="Nombre de séances en 2027 (ex. 150)"></div>
    <div class="acts"><button type="button" class="btn primary" data-act="goalsave">Ajouter</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
  const seg = $("#gl-type");
  if (seg) seg.addEventListener("click", e => { const b = e.target.closest("[data-gt]"); if (!b) return; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); seg.dataset.v = b.dataset.gt;
    $("#gl-lift").style.display = b.dataset.gt === "lift" ? "" : "none"; $("#gl-weight").style.display = b.dataset.gt === "weight" ? "" : "none"; $("#gl-sess").style.display = b.dataset.gt === "sessions" ? "" : "none"; });
}
function goalSave() {
  const m = meM(); if (!m) return;
  const t = ($("#gl-type") || {}).dataset ? $("#gl-type").dataset.v || "lift" : "lift";
  let g = null;
  if (t === "lift") { const ex = $("#gl-ex").value, kg = num($("#gl-kg").value), reps = Math.round(num($("#gl-reps").value) || 1); if (!EX[ex] || !kg || kg <= 0 || kg > 600) { toast("Entre la charge visée en kg"); return; } g = { type: "lift", ex, kg, reps: Math.min(30, Math.max(1, reps)) };
    const by = ($("#gl-by") || {}).value; if (by) { if (by < dKey(addDays(new Date(), 6))) { toast("Choisis une date dans au moins une semaine"); return; } g.by = by; const pc = goalPace(m, g), w = $("#gl-warn");
      if (pc && pc.pw > 2.5 && w && w.dataset.ok !== by + kg) { w.dataset.ok = by + kg; const d = addDays(new Date(), Math.ceil(Math.log(pc.t / pc.c) / Math.log(1.015) * 7)); w.innerHTML = `<b class="amb">Très rapide</b> : il faudrait +${fmt(pc.pw, 1)} % par semaine. Vise plutôt le <b>${d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</b>. Tu peux quand même toucher Ajouter encore une fois.`; return; } } }
  if (t === "weight") { const kg = num($("#gl-w").value); if (!kg || kg < 30 || kg > 250) { toast("Entre ton poids visé"); return; } g = { type: "weight", kg, from: curWeight(m) }; }
  if (t === "sessions") { const n = Math.round(num($("#gl-n").value) || 0); if (n < 5 || n > 366) { toast("Entre un nombre de séances (ex. 150)"); return; } g = { type: "sessions", n, y: 2027 }; }
  g.id = uid().slice(-8); g.at = Date.now();
  profTouch({ goals: (m.goals || []).concat(g).slice(-6) });
  closeSheet(null); toast("🎯 Objectif ajouté"); hardRender();
  if (!isInvisible(state.me)) publish({ k: "prof", n: `🎯 ${m.name} s'est fixé un objectif : ${goalProgress(m, g).label.replace(/<[^>]+>/g, "")}${g.by ? ` avant le ${fromKey(g.by).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : ""}` });
}

/* =================================================================
   4. PRONOSTICS DE LA SEMAINE (des points, jamais d'argent)
   ================================================================= */
function sessCount(mid, wk) { const end = dKey(addDays(fromKey(wk), 7)); return new Set(state.logs.filter(l => l.date >= wk && l.date < end && l.entries && l.entries[mid]).map(l => l.date)).size; }
function pronoWinners(wk) { const c = teamMembers().map(m => [m.id, sessCount(m.id, wk)]), mx = Math.max(0, ...c.map(x => x[1])); return mx ? c.filter(x => x[1] === mx).map(x => x[0]) : []; }
function pronoLocked() { const d = new Date().getDay(); return d === 0 || d >= 3; }   // on vote lundi et mardi
function pronoPoints() {
  const cur = wkMon(), pts = {};
  for (const m of teamMembers()) for (const [wk, pick] of Object.entries(m.prono || {})) { if (wk >= cur || !/^\d{4}-\d\d-\d\d$/.test(wk)) continue; if (pronoWinners(wk).includes(pick)) pts[m.id] = (pts[m.id] || 0) + 3; }
  return pts;
}
function pronoCard() {
  if (!isMe()) return "";
  const wk = wkMon(), ms = teamMembers(), mine = ((meM() || {}).prono || {})[wk], lock = pronoLocked();
  const votes = ms.filter(m => (m.prono || {})[wk]), last = dKey(addDays(fromKey(wk), -7)), lw = pronoWinners(last), pts = pronoPoints();
  const board = Object.entries(pts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `<div class="card v-card"><h3>🔮 Pronostics</h3><p class="small" style="margin-top:6px"><b>Qui fera le plus de séances cette semaine ?</b> Bon prono = 3 points. On vote lundi et mardi.</p>
    ${lock ? `<p class="small muted" style="margin-top:6px">Votes fermés.${votes.length ? " Les pronos : " + votes.map(m => `${esc(m.id === state.me ? "toi" : m.name)} → ${esc((member(m.prono[wk]) || {}).name || "?")}`).join(" · ") : ""}</p>`
      : `<div class="chips" style="margin-top:8px">${ms.map(m => `<button type="button" class="chip${mine === m.id ? " on" : ""}" data-act="pronopick" data-id="${esc(m.id)}">${esc(m.id === state.me ? "Moi" : m.name)}</button>`).join("")}</div><p class="xs muted" style="margin-top:6px">${votes.length} vote${votes.length > 1 ? "s" : ""} · les choix sont révélés mercredi</p>`}
    <p class="xs muted" style="margin-top:8px">En ce moment : ${ms.map(m => `${esc(m.name)} ${sessCount(m.id, wk)}`).join(" · ")}</p>
    ${lw.length ? `<p class="xs" style="margin-top:4px">Semaine dernière : ${lw.map(id => esc((member(id) || {}).name || "?")).join(" et ")} 🏆</p>` : ""}
    ${board.length ? `<p class="xs" style="margin-top:4px">Meilleurs pronostiqueurs : ${board.map(([id, p], i) => `${["🥇", "🥈", "🥉", "4.", "5."][i]} ${esc((member(id) || {}).name || "?")} ${p} pts`).join(" · ")}</p>` : ""}</div>`;
}
function pronoPick(id) {
  if (pronoLocked()) { toast("Les votes sont fermés jusqu'à lundi"); return; }
  const m = meM(), wk = wkMon(); if (!m) return;
  const p = Object.assign({}, m.prono || {}); p[wk] = id;
  Object.keys(p).sort().slice(0, -26).forEach(k => delete p[k]);
  profTouch({ prono: p }); toast(`🔮 Prono : ${(member(id) || {}).name}`); hardRender();
}

/* =================================================================
   5. COACH VOCAL (les annonces sont dans startTimer / tick / finish)
   ================================================================= */
function spokenDur(sec) { const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m} minute${m > 1 ? "s" : ""}${s ? " " + s : ""}` : `${s} secondes`; }
function voiceToggle() {
  state.voice = !state.voice; save(true);
  if (state.voice) { if (typeof canSpeak === "function" && !canSpeak()) toast("Ce téléphone ne sait pas parler (pas de voix installée)"); else speak("Coach vocal activé. Je t'annonce tes séries et tes repos."); toast("🗣️ Coach vocal activé : garde ton téléphone dans la poche"); }
  else toast("Coach vocal coupé");
  hardRender();
}
function voiceSet(exId, i, n, kg, reps, rest) {
  if (!state.voice) return;
  const e = EX[exId]; if (!e) return;
  const last = i >= n;
  speak(`${last ? "Dernière série validée" : `Série ${i} validée`}${reps ? `, ${reps} reps${kg ? ` à ${fmt(kg, 1).replace(",", " virgule ")} kilos` : ""}` : ""}. ${rest ? `Repos ${spokenDur(rest)}.` : ""}${last ? " Exercice suivant quand tu es prêt." : ""}`);
}

/* =================================================================
   6. SÉANCE EN DIRECT + ENCOURAGEMENTS
   ================================================================= */
const liveMap = {};
function liveSet(exId, slot, setIdx, total, kg, reps) {
  if (!isMe() || isInvisible(state.me) || !state.draft || state.draft.date !== todayKey()) return;
  const d = state.draft, s = SESSIONS[d.sessionId]; if (!s || !EX[exId]) return;
  publish({ k: "live", s: s.name, ex: EX[exId].n, i: setIdx, nt: total, kg: kg || 0, reps: reps || 0, x: slot + 1, nx: s.items.length });
}
function liveEnd() { if (isMe() && !isInvisible(state.me)) publish({ k: "live", end: 1 }); }
function liveGot(d) {
  if (!d.from || d.from === state.me || !inRoster(d.from) || Date.now() - (d.at || 0) > 25 * 60000) return;
  if (d.end) delete liveMap[d.from]; else liveMap[d.from] = d;
  const c = $("#live-card"); if (c) c.outerHTML = liveCard(); else if (tab === "equipe") softRender();
}
function cheerGot(d) {
  if (d.to !== state.me || !inRoster(d.from) || Date.now() - (d.at || 0) > 120000) return;
  const n = (member(d.from) || {}).name || "Un pote";
  toast(`💪 ${n} t'encourage !`, true); vib([60, 40, 60]); speak(`${n} t'encourage. Lâche rien !`);
}
function liveCard() {
  const now = Date.now(), L = Object.values(liveMap).filter(d => now - d.at < 25 * 60000 && member(d.from));
  if (!L.length) return `<div id="live-card"></div>`;
  return `<div class="card live-card" id="live-card"><h3><span class="live-dot"></span> En direct à la salle</h3>${L.map(d => `<div class="live-row"><span>${avatar(member(d.from))}</span><div><b>${esc(member(d.from).name)}</b> · ${esc(d.ex)}<p class="xs muted">${esc(d.s)} · exo ${d.x}/${d.nx} · série ${d.i}/${d.nt || d.n}${d.reps ? ` · ${d.kg ? fmt(d.kg, 1) + " kg × " : ""}${d.reps}` : ""} · ${relTime(d.at)}</p></div><button type="button" class="btn ghost sm" data-act="cheer" data-id="${esc(d.from)}" aria-label="Encourager ${esc(member(d.from).name)}">💪</button></div>`).join("")}</div>`;
}
setInterval(() => { const c = $("#live-card"); if (c && tab === "equipe") c.outerHTML = liveCard(); }, 60000);

/* =================================================================
   7. COPIER LA SÉANCE D'UN POTE
   ================================================================= */
function copyCard() {
  if (!isMe()) return "";
  const since = dKey(addDays(new Date(), -14));
  const L = state.logs.filter(l => l.date >= since && l.entries && !l.entries[state.me] && Object.keys(l.entries).some(id => member(id) && inRoster(id))).slice(-6).reverse();
  if (!L.length) return "";
  return `<div class="card v-card"><h3>📋 Les séances des potes</h3>${L.map(l => { const mid = Object.keys(l.entries)[0], m = member(mid), ex = Object.keys(l.entries[mid] || {}).filter(x => EX[x]);
    return `<div class="cp-row"><span>${avatar(m)}</span><div style="min-width:0;flex:1"><b>${esc(m.name)}</b> · ${homeEx(ex) && !/maison/i.test(l.name || "") ? "🏠 " : ""}${esc(l.name || (SESSIONS[l.sessionId] || {}).name || "Séance")}<p class="xs muted cp-ex">${ex.slice(0, 5).map(x => esc(EX[x].n)).join(", ")}${ex.length > 5 ? "…" : ""}</p></div><button type="button" class="btn ghost sm" data-act="copysess" data-id="${esc(l.id)}">Je la fais</button></div>`; }).join("")}</div>`;
}
async function copySess(id) {
  const l = state.logs.find(x => x.id === id); if (!l) return;
  const mid = Object.keys(l.entries)[0], m = member(mid), ex = Object.keys(l.entries[mid] || {}).filter(x => EX[x]).slice(0, 12);
  if (!ex.length) return;
  if (!(await homeAsk(m, ex))) return;
  if (!(await confirmDrop())) return;
  const c = { id: "c_" + Math.random().toString(36).slice(2, 10), name: `Séance de ${m ? m.name : "un pote"}`.slice(0, 30), ex };
  state.customSess = (state.customSess || []).filter(x => !x.name.startsWith("Séance de ") || x.ex.join() !== ex.join()).concat(c).slice(-20);
  registerCustom([c], state.me);
  newDraft(c.id); state.extra = todayKey(); save(true); schedulePush(800);
  go("seance"); window.scrollTo(0, 0); toast(`📋 Tu fais la séance de ${m ? m.name : "ton pote"}`);
}

/* =================================================================
   8. CARTE DES MUSCLES
   ================================================================= */
const MUSC = [["chest", "Pecs", /pecs/i], ["shoulders", "Épaules", /épaules/i], ["biceps", "Biceps", /biceps/i], ["triceps", "Triceps", /triceps/i], ["forearms", "Avant-bras", /avant-bras/i], ["abs", "Abdos", /abdos/i],
  ["quads", "Quadriceps", /quadri/i], ["calves", "Mollets", /mollets/i], ["back", "Dos", /dos/i], ["lower", "Lombaires", /lombaires/i], ["glutes", "Fessiers", /fessiers/i], ["hams", "Ischios", /ischios/i]];
function muscleSets(mid, since) {
  const out = {};
  for (const l of state.logs) {
    if (l.date < since || !l.entries || !l.entries[mid]) continue;
    for (const [id, ss] of Object.entries(l.entries[mid])) { const E = EX[id]; if (!E || !E.m) continue; for (const [k, , re] of MUSC) if (re.test(E.m)) out[k] = (out[k] || 0) + ss.length; }
  }
  return out;
}
function muscleMap() {
  if (!isMe()) return "";
  const since = wkMon(), s = muscleSets(state.me, since);
  const col = k => { const n = s[k] || 0; return n >= 12 ? "#c8ff00" : n >= 6 ? "#86c232" : n >= 1 ? "#3f6212" : "#2a2f25"; };
  const P = (k, d) => `<path d="${d}" fill="${col(k)}" data-m="${k}"><title>${MUSC.find(x => x[0] === k)[1]} : ${s[k] || 0} séries</title></path>`;
  const skin = "#3a4034";
  const front = `<g><circle cx="60" cy="18" r="12" fill="${skin}"/><rect x="54" y="29" width="12" height="7" fill="${skin}"/>
    ${P("shoulders", "M33 40 q-10 2 -12 14 l9 2 q3 -9 10 -10z M87 40 q10 2 12 14 l-9 2 q-3 -9 -10 -10z")}
    ${P("chest", "M41 38 h18 v20 q-10 3 -19 -2 q-2 -10 1 -18z M61 38 h18 q3 8 1 18 q-9 5 -19 2z")}
    ${P("biceps", "M21 57 l9 2 l-2 22 l-9 -2z M99 57 l-9 2 l2 22 l9 -2z")}
    ${P("forearms", "M19 82 l9 2 l-3 26 l-8 -1z M101 82 l-9 2 l3 26 l8 -1z")}
    ${P("abs", "M45 60 h30 l-2 34 h-26z")}
    ${P("quads", "M45 97 h14 l-2 46 h-12z M61 97 h14 l0 46 h-12z")}
    ${P("calves", "M46 147 h10 l-1 34 h-8z M64 147 h10 l-1 34 h-8z")}</g>`;
  const back = `<g transform="translate(130 0)"><circle cx="60" cy="18" r="12" fill="${skin}"/><rect x="54" y="29" width="12" height="7" fill="${skin}"/>
    ${P("shoulders", "M33 40 q-10 2 -12 14 l9 2 q3 -9 10 -10z M87 40 q10 2 12 14 l-9 2 q-3 -9 -10 -10z")}
    ${P("back", "M41 37 h38 q4 14 -3 34 h-32 q-7 -20 -3 -34z")}
    ${P("triceps", "M21 57 l9 2 l-2 22 l-9 -2z M99 57 l-9 2 l2 22 l9 -2z")}
    ${P("forearms", "M19 82 l9 2 l-3 26 l-8 -1z M101 82 l-9 2 l3 26 l8 -1z")}
    ${P("lower", "M46 73 h28 l-1 16 h-26z")}
    ${P("glutes", "M45 91 h30 q2 12 -2 18 h-26 q-4 -6 -2 -18z")}
    ${P("hams", "M46 111 h13 l-2 34 h-10z M61 111 h13 l-1 34 h-10z")}
    ${P("calves", "M46 147 h10 l-1 34 h-8z M64 147 h10 l-1 34 h-8z")}</g>`;
  const miss = MUSC.filter(([k]) => !s[k] && k !== "forearms" && k !== "lower").map(x => x[1]);
  return `<div class="card v-card"><h3>🫀 Muscles de la semaine</h3><svg class="musc" viewBox="0 0 250 190" role="img" aria-label="Carte des muscles travaillés cette semaine">${front}${back}<text x="60" y="189" text-anchor="middle" class="mu-l">Face</text><text x="190" y="189" text-anchor="middle" class="mu-l">Dos</text></svg>
    <div class="mu-leg"><span><i style="background:#2a2f25"></i>0</span><span><i style="background:#3f6212"></i>1–5 séries</span><span><i style="background:#86c232"></i>6–11</span><span><i style="background:#c8ff00"></i>12+</span></div>
    <p class="small" style="margin-top:8px">${miss.length ? `Pas encore touché cette semaine : <b>${miss.join(", ")}</b>` : "Tout le corps a été travaillé cette semaine 👏"}</p></div>`;
}

/* =================================================================
   9. PLANNING DES SÉANCES
   ================================================================= */
function planCard() {
  if (!isMe()) return "";
  const today = todayKey(), days = Array.from({ length: 7 }, (_, i) => dKey(addDays(new Date(), i))), ms = teamMembers();
  const who = d => ms.filter(m => m.plan && m.plan[d]).sort((a, b) => a.plan[d].localeCompare(b.plan[d]));
  const lines = days.filter(d => who(d).length).map(d => `<p class="small" style="margin-top:6px"><b>${d === today ? "Aujourd'hui" : DAYS_FR[fromKey(d).getDay()].replace(/^./, c => c.toUpperCase())}</b> : ${who(d).map(m => `${esc(m.id === state.me ? "toi" : m.name)} ${esc(m.plan[d].replace(":", "h"))}`).join(", ")}</p>`).join("");
  return `<div class="card v-card plan-card"><h3>📅 Qui va à la salle ?</h3><p class="xs muted" style="margin-top:2px">Touche un jour pour dire quand tu y vas.</p>${mateOffers().slice(0, 3).map(mateHTML).join("")}
    <div class="plan-strip">${days.map(d => { const w = who(d), mine = ((meM() || {}).plan || {})[d], D = fromKey(d);
      return `<button type="button" class="pl-day${d === today ? " today" : ""}${mine ? " me" : ""}" data-act="planday" data-v="${d}" aria-label="${DAYS_FR[D.getDay()]} ${D.getDate()}${w.length ? ", " + w.length + " prévu" : ""}"><b>${d === today ? "Auj" : DAYS_FR[D.getDay()].slice(0, 3)}</b><small>${D.getDate()}</small><span class="pl-avs">${w.length ? w.slice(0, 3).map(m => `<i style="background:${esc(m.color || "#888")}">${esc(m.name.charAt(0).toUpperCase())}</i>`).join("") : "＋"}</span></button>`; }).join("")}</div>
    ${lines || `<p class="small muted" style="margin-top:8px">Personne n'a encore prévu de séance cette semaine.</p>`}
    ${(() => { const mp = (meM() || {}).plan || {}, nd = days.find(d => mp[d]); return nd ? `<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" class="chip-btn" data-act="planics" data-v="${nd}">📅 ${nd === today ? "Aujourd'hui" : DAYS_FR[fromKey(nd).getDay()]} ${esc(mp[nd])} dans mon agenda</button><small class="muted" style="align-self:center">rappel 45 min avant 🔔</small></div>` : ""; })()}</div>`;
}
async function planDay(d) {
  const m = meM(); if (!m) return;
  const cur = (m.plan || {})[d], v = await askText(`${cur ? "Changer" : "À quelle heure"} le ${DAYS_FR[fromKey(d).getDay()]} ${fromKey(d).getDate()} ? (vide = j'y vais plus)`, "18:30", cur || "18:30");
  if (v === null || v === undefined) return;
  const p = {}; const since = todayKey();
  Object.entries(m.plan || {}).forEach(([k, x]) => { if (k >= since) p[k] = x; });
  const t = String(v).trim().replace(/h$/i, ":00").replace(/h/i, ":");
  if (!t) delete p[d];
  else { const mt = t.match(/^(\d{1,2})(?::(\d{2}))?$/); if (!mt || +mt[1] > 23 || +(mt[2] || 0) > 59) { toast("Écris une heure comme 18:30"); return; } p[d] = `${mt[1].padStart(2, "0")}:${mt[2] || "00"}`; }
  profTouch({ plan: p }); hardRender();
  if (p[d] && !isInvisible(state.me)) publish({ k: "prof", n: `📅 ${m.name} prévoit la salle ${d === todayKey() ? "aujourd'hui" : DAYS_FR[fromKey(d).getDay()]} à ${p[d].replace(":", "h")}` });
}

/* =================================================================
   10. VOCAUX TRANSCRITS
   ================================================================= */
function transWrap(m, src, html) {
  const t = (state.trans || {})[m.id];
  if (t) return html + `<p class="aud-tr">${esc(t)}</p>`;
  return html + `<button type="button" class="aud-trb" data-act="transcribe" data-id="${esc(m.id)}" data-src="${esc(src)}">Aa Transcrire</button>`;
}
async function transcribe(b) {
  const id = b.dataset.id, src = b.dataset.src; if (!id || !src) return;
  if (!hasAI()) { toast("Il faut une clé Gemini (Moi › IA photo), ou que le chef la partage"); return; }
  b.disabled = true; b.innerHTML = `<span class="spin"></span>Transcription…`;
  try {
    const blob = await (await fetch(src)).blob();
    if (blob.size > 4.2e6) throw new Error("vocal trop long");
    const typ = (blob.type || "audio/webm").split(";")[0], a = new Blob([blob], { type: /mp4|m4a/.test(typ) ? "audio/mp4" : typ });
    const j = await aiJ(`Transcris mot pour mot ce message vocal en français (argot et verlan compris). Si on n'entend rien, mets "(inaudible)". Réponds en JSON exact : {"texte": "..."}`, a);
    const t = String(j.texte || j.text || "").trim().slice(0, 1500) || "(inaudible)";
    state.trans = state.trans || {}; state.trans[id] = t;
    const ks = Object.keys(state.trans); if (ks.length > 200) ks.slice(0, ks.length - 200).forEach(k => delete state.trans[k]);
    save(true);
    b.outerHTML = `<p class="aud-tr">${esc(t)}</p>`;
  } catch (e) { b.disabled = false; b.textContent = "Aa Transcrire"; toast(aiErr(e)); }
}

/* =================================================================
   11. RECORDS EN DIRECT
   ================================================================= */
function prBlast(d) {
  const l = d.log; if (!l || !l.prs) return;
  const mid = Object.keys(l.prs).find(x => (l.prs[x] || []).length); if (!mid || mid === state.me) return;
  const m = member(mid); if (!m) return;
  const id = l.prs[mid][0], E = EX[id], ss = ((l.entries || {})[mid] || {})[id] || [], b = E && ss.length ? bestSet(ss, E) : null;
  let o = document.getElementById("prblast"); if (o) o.remove();
  o = document.createElement("div"); o.id = "prblast"; o.setAttribute("role", "status");
  o.innerHTML = `<div class="pb-in"><div class="pb-av">${avatar(m, true)}</div><p class="pb-k">🏆 Nouveau record !</p><p class="pb-n">${esc(m.name)}</p><p class="pb-e">${esc(E ? E.n : "")}${b ? ` · ${b.kg ? fmt(b.kg, 1) + " kg × " : ""}${b.reps}` : ""}</p>${l.prs[mid].length > 1 ? `<p class="pb-s">+ ${l.prs[mid].length - 1} autre${l.prs[mid].length > 2 ? "s" : ""}</p>` : ""}<button type="button" class="btn primary sm" data-act="cheer" data-id="${esc(mid)}">💪 Bravo !</button></div>`;
  o.addEventListener("click", e => { if (!e.target.closest("[data-act]")) o.remove(); });
  document.body.appendChild(o);
  confetti(["#a78bfa", "#c8ff00", "#ffffff", "#facc15"]); vib([80, 50, 80, 50, 160]);
  speak(`Nouveau record pour ${m.name} !`);
  setTimeout(() => { if (o.isConnected) o.classList.add("out"); setTimeout(() => o.remove(), 500); }, 6000);
}

/* =================================================================
   12. SCANNER UN PRODUIT (code-barres → Open Food Facts)
   ================================================================= */
let scan = null;
async function scanOpen() {
  openSheet(`<p class="eyebrow">Repas</p><h3 id="sheet-h" style="margin-top:6px">📷 Scanner un produit</h3>
    <div class="scan-box"><video id="scan-v" playsinline muted></video><i class="scan-line"></i><p class="xs" id="scan-msg">Vise le code-barres…</p></div>
    <div class="row" style="gap:8px;margin-top:10px"><input class="input" id="scan-code" inputmode="numeric" placeholder="Ou tape le code (13 chiffres)" style="flex:1"><button type="button" class="btn ghost" data-act="scanlook">OK</button></div>
    <div id="scan-res"></div><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  scanStop(); scan = { on: true };
  const v = $("#scan-v"), msg = $("#scan-msg");
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
    if (!scan || !scan.on) { st.getTracks().forEach(t => t.stop()); return; }
    scan.st = st; v.srcObject = st; await v.play().catch(() => {});
  } catch (e) { if (msg) msg.textContent = "Caméra indisponible : tape le code à la main."; return; }
  let det = null;
  if ("BarcodeDetector" in window) { try { det = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] }); } catch (e) { det = null; } }
  if (!det) {
    if (msg) msg.textContent = "Chargement du lecteur…";
    try { await loadScript("https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"); } catch (e) {}
    if (window.ZXing) { const r = new ZXing.BrowserMultiFormatReader(); scan.zx = r; if (msg) msg.textContent = "Vise le code-barres…"; r.decodeFromStream(scan.st, v, (res) => { if (res && scan && scan.on) scanFound(res.getText()); }).catch(() => {}); return; }
    if (msg) msg.textContent = "Lecteur indisponible : tape le code à la main."; return;
  }
  const loop = async () => {
    if (!scan || !scan.on) return;
    try { const r = await det.detect(v); if (r && r[0] && r[0].rawValue) { scanFound(r[0].rawValue); return; } } catch (e) {}
    scan.t = setTimeout(loop, 250);
  };
  loop();
}
function loadScript(src) { return new Promise((ok, ko) => { if (document.querySelector(`script[src="${src}"]`)) { ok(); return; } const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
function scanStop() { if (!scan) return; scan.on = false; clearTimeout(scan.t); try { scan.zx && scan.zx.reset(); } catch (e) {} if (scan.st) scan.st.getTracks().forEach(t => t.stop()); scan = null; }
function scanFound(code) { vib(60); const i = $("#scan-code"); if (i) i.value = code; scanStop(); scanLook(code); }
async function scanLook(code) {
  code = String(code || ($("#scan-code") || {}).value || "").replace(/\D/g, "");
  const box = $("#scan-res"); if (!box) return;
  if (code.length < 8) { toast("Code trop court"); return; }
  box.innerHTML = `<p class="small" style="margin-top:10px"><span class="spin"></span> Recherche du produit…</p>`;
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_fr,brands,nutriments,serving_quantity,quantity`);
    const j = await r.json();
    if (!j || j.status !== 1 || !j.product) { box.innerHTML = `<p class="small" style="margin-top:10px">Produit inconnu dans Open Food Facts. Utilise l'ajout rapide.</p>`; return; }
    const p = j.product, n = p.nutriments || {}, kcal = +n["energy-kcal_100g"] || (+n.energy_100g ? n.energy_100g / 4.184 : 0);
    if (!kcal) { box.innerHTML = `<p class="small" style="margin-top:10px">Pas de valeurs nutritionnelles pour « ${esc(p.product_name_fr || p.product_name || code)} ».</p>`; return; }
    scanProd = { name: String(p.product_name_fr || p.product_name || "Produit").slice(0, 50), brand: String(p.brands || "").split(",")[0].slice(0, 30), kcal, p: +n.proteins_100g || 0, c: +n.carbohydrates_100g || 0, f: +n.fat_100g || 0, serv: +p.serving_quantity || 0 };
    const g0 = scanProd.serv > 0 && scanProd.serv < 1000 ? Math.round(scanProd.serv) : 100;
    box.innerHTML = `<div class="scan-prod"><b>${esc(scanProd.name)}</b>${scanProd.brand ? `<small> · ${esc(scanProd.brand)}</small>` : ""}<p class="xs muted">Pour 100 g : ${Math.round(kcal)} kcal · ${fmt(scanProd.p, 1)} g prot · ${fmt(scanProd.c, 1)} g gluc · ${fmt(scanProd.f, 1)} g lip</p>
      <div class="row" style="gap:8px;margin-top:8px;align-items:center"><input class="input" id="scan-g" inputmode="decimal" value="${g0}" style="width:110px" aria-label="Quantité en grammes"><span class="small">grammes${scanProd.serv ? ` (1 portion = ${Math.round(scanProd.serv)} g)` : ""}</span></div>
      <button type="button" class="btn primary" style="margin-top:10px;width:100%" data-act="scanadd">Ajouter à mes repas</button></div>`;
  } catch (e) { box.innerHTML = `<p class="small" style="margin-top:10px">Pas de connexion à Open Food Facts, réessaie.</p>`; }
}
let scanProd = null;
setInterval(() => { if (scan && !document.getElementById("scan-v")) scanStop(); }, 800);
function scanAdd() {
  const m = meM(); if (!m || !scanProd) return;
  const g = num(($("#scan-g") || {}).value); if (!g || g <= 0 || g > 3000) { toast("Entre la quantité en grammes"); return; }
  const k = g / 100, P = scanProd;
  const meal = { id: uid(), mid: m.id, day: todayKey(), ts: Date.now(), title: `${P.name} (${Math.round(g)} g)`, recipe: "", kcal: Math.round(P.kcal * k), p: Math.round(P.p * k), c: Math.round(P.c * k), f: Math.round(P.f * k), photo: null, src: "scan" };
  meal.verdict = verdictFor(m, meal);
  state.meals.push(meal); save(true); schedulePush(); closeSheet(null); hardRender();
  toast(`✓ ${meal.kcal} kcal · ${meal.p} g de protéines ajoutés`);
}

/* =================================================================
   13. OBJECTIF PROTÉINES DU JOUR (+ rappel 20 h 30)
   ================================================================= */
function protCard() {
  const m = meM(); if (!m) return "";
  const goal = macros(m).p, got = Math.round(dayTotals(m.id, todayKey()).p), left = Math.max(0, goal - got), on = !!(state.pg && state.pg.on);
  return `<div class="card prot-card"><p class="small">🥚 ${left ? `Il te manque <b>${left} g</b> de protéines : ${protIdea(left)}.` : "<b>Objectif protéines atteint</b> 💪"}</p>
    <div class="prot-btns"><button type="button" class="btn primary sm" data-act="scanopen">📷 Scanner</button><button type="button" class="btn ghost sm${on ? " on" : ""}" data-act="pgtoggle">${on ? "🔔 Rappel 20 h 30 ✓" : "🔔 Rappel 20 h 30"}</button></div></div>`;
}
function protIdea(g) { return g > 60 ? "un vrai repas protéiné (200 g de poulet = 50 g) + un skyr" : g > 30 ? "un shaker (25 g) ou une boîte de thon (30 g)" : g > 12 ? "un skyr (15 g) ou 2 œufs (12 g)" : "un verre de lait ou une poignée d'amandes"; }
function pgToggle() {
  const m = meM(); if (!m) return;
  state.pg = { on: !(state.pg && state.pg.on), g: macros(m).p }; save(true); schedulePush(400);
  toast(state.pg.on ? "🥚 Rappel à 20 h 30 activé (seulement si tu es loin de l'objectif)" : "Rappel protéines coupé"); hardRender();
}

/* =================================================================
   14. PROGRAMME IA SUR 8 SEMAINES
   ================================================================= */
function myRoutineEx() {
  const m = meM(), ids = new Set(), since = dKey(addDays(new Date(), -42));
  for (const l of state.logs) if (l.date >= since && l.entries && l.entries[state.me]) Object.keys(l.entries[state.me]).forEach(x => EX[x] && ids.add(x));
  return [...ids].slice(0, 14);
}
function progWeek() { const p = state.prog8; if (!p) return 0; return Math.min(8, Math.max(1, Math.floor((Date.now() - p.start) / (7 * 864e5)) + 1)); }
function progFor(exId) {
  const p = state.prog8, w = progWeek(); if (!p || !w || Date.now() - p.start > 8 * 7 * 864e5) return null;
  const wk = (p.weeks || [])[w - 1]; if (!wk || !wk.ex) return null;
  const x = wk.ex[exId]; return x ? { w, kg: +x.kg || 0, reps: String(x.reps || ""), sets: +x.sets || 0, note: wk.note || "" } : null;
}
function progCard() {
  if (!isMe()) return "";
  const p = state.prog8, w = progWeek(), live = p && Date.now() - p.start < 8 * 7 * 864e5;
  if (!live) return `<div class="card v-card" id="prog-card"><h3>🧠 Programme IA 8 semaines</h3><p class="small" style="margin-top:6px">L'IA regarde tes charges des 6 dernières semaines et te prépare 8 semaines de progression, exercice par exercice (avec une semaine plus légère pour récupérer).</p><button type="button" class="btn primary sm" style="margin-top:10px" data-act="progmake">✨ Créer mon programme</button></div>`;
  const wk = p.weeks[w - 1] || {};
  return `<div class="card v-card" id="prog-card"><h3>🧠 Programme IA · semaine ${w}/8</h3><div class="prog-wks" style="margin-top:10px">${p.weeks.map((x, i) => `<span class="${i + 1 < w ? "done" : i + 1 === w ? "on" : ""}${x.deload ? " dl" : ""}" title="${esc(x.note || "")}">${i + 1}</span>`).join("")}</div>
    <p class="small" style="margin-top:8px"><b>${esc(wk.note || "")}</b></p>
    <div class="prog-list">${Object.entries(wk.ex || {}).filter(([id]) => EX[id]).map(([id, x]) => `<div class="row between"><span class="small">${esc(EX[id].n)}</span><b class="small">${x.sets || 3} × ${esc(String(x.reps || ""))}${+x.kg ? ` · ${fmt(+x.kg, 1)} kg` : ""}</b></div>`).join("")}</div>
    <p class="xs muted" style="margin-top:6px">Les objectifs du jour s'affichent aussi sous chaque exercice pendant ta séance.</p>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn ghost sm" data-act="progmake">Refaire</button><button type="button" class="btn ghost sm" data-act="progstop">Arrêter</button></div></div>`;
}
async function progMake(b) {
  const m = meM(); if (!m) return;
  if (!hasAI()) { toast("Il faut une clé Gemini (Moi › IA photo), ou que le chef la partage"); return; }
  const ex = myRoutineEx(); if (ex.length < 3) { toast("Fais au moins quelques séances avant : l'IA a besoin de tes charges"); return; }
  const lines = ex.map(id => { const b0 = bestOf(state.me, id), E = EX[id]; return `- ${id} (${E.n}, ${E.k === "bw" ? "poids du corps" : E.k === "time" ? "en secondes" : "charge en kg"}) : meilleure série ${b0 ? `${b0.kg} kg × ${b0.r}` : "inconnue"}`; }).join("\n");
  b.disabled = true; b.innerHTML = `<span class="spin"></span>L'IA prépare tes 8 semaines…`;
  try {
    const j = await aiJ(`${personCtx(m)}
Tu es coach de musculation. Crée un programme de progression sur 8 semaines pour ces exercices, à partir de ses meilleures séries actuelles :
${lines}
Règles : progression douce et réaliste (surcharge progressive), semaine 4 et semaine 8 un peu plus légères (décharge), reps en fourchette (ex. "8-10"), charges arrondies à 1,25 kg près, poids du corps : kg = 0 et on augmente les reps.
Réponds en JSON exact : {"weeks":[{"note":"phrase courte sur la semaine","deload":false,"ex":{"<id exercice>":{"sets":3,"reps":"8-10","kg":60}}}]} avec exactement 8 semaines et les mêmes identifiants d'exercice.`);
    const W = Array.isArray(j.weeks) ? j.weeks.slice(0, 8) : [];
    if (W.length < 8) throw new Error("programme incomplet");
    state.prog8 = { start: fromKey(wkMon()).getTime(), at: Date.now(), weeks: W.map(w => ({ note: String(w.note || "").slice(0, 120), deload: !!w.deload, ex: Object.fromEntries(Object.entries(w.ex || {}).filter(([id]) => EX[id]).map(([id, x]) => [id, { sets: Math.max(1, Math.min(8, +x.sets || 3)), reps: String(x.reps || "8-10").slice(0, 8), kg: Math.max(0, Math.min(500, +x.kg || 0)) }])) })) };
    save(true); toast("🧠 Ton programme 8 semaines est prêt"); hardRender();
  } catch (e) { b.disabled = false; b.textContent = "✨ Créer mon programme"; toast(aiErr(e)); }
}
function progHint(exId) { const x = progFor(exId); return x ? ` <span class="prog-hint">🧠 S${x.w} : ${x.sets} × ${esc(x.reps)}${x.kg ? ` · ${fmt(x.kg, 1)} kg` : ""}</span>` : ""; }

/* =================================================================
   15. JUGE MA TECHNIQUE (photo → IA)
   ================================================================= */
function techSheet(exId) {
  const d = state.draft, cur = d && SESSIONS[d.sessionId] ? SESSIONS[d.sessionId].items.map((_, i) => slotEx(d, i)) : [];
  const list = [...new Set(cur.concat(["squat", "sdt", "dc_barre", "dev_mil"]).filter(x => EX[x]))];
  openSheet(`<p class="eyebrow">IA · technique</p><h3 id="sheet-h" style="margin-top:6px">📸 Juge ma technique</h3>
    <p class="small muted" style="margin-top:6px">Prends une photo de côté au moment le plus dur du mouvement (bas du squat, barre sur la poitrine…). L'IA te dit ce qui va et ce qu'il faut corriger.</p>
    <select class="input" id="tech-ex" style="margin-top:10px">${(exId && EX[exId] && !list.includes(exId) ? [exId] : []).concat(list).map(id => `<option value="${id}"${id === exId ? " selected" : ""}>${esc(EX[id].n)}</option>`).join("")}<option value="">Autre exercice…</option></select>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary" style="flex:1" data-act="techgo" data-v="cam">📷 Prendre la photo</button><button type="button" class="btn ghost" style="flex:1" data-act="techgo" data-v="">🖼️ Galerie</button></div>
    <div id="tech-res"></div><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}
async function techGo(b) {
  if (!hasAI()) { toast("Il faut une clé Gemini (Moi › IA photo), ou que le chef la partage"); return; }
  const exId = ($("#tech-ex") || {}).value || "", f = await pickFile("image/*", b.dataset.v === "cam" ? "environment" : ""); if (!f) return;
  const box = $("#tech-res"); if (!box) return;
  const img = await shrinkImg(f), url = URL.createObjectURL(img);
  box.innerHTML = `<div class="tech-ph"><img src="${url}" alt="Ta photo"></div><p class="small" style="margin-top:8px"><span class="spin"></span> L'IA analyse ta posture…</p>`;
  try {
    const E = EX[exId];
    const j = await aiJ(`Tu es coach de musculation. Analyse la posture sur cette photo${E ? ` pour l'exercice « ${E.n} » (consigne : ${E.tip || ""})` : " (devine l'exercice)"}.
Sois concret, bienveillant, tutoiement, phrases courtes. Si la photo ne permet pas de juger (angle, flou, pas d'exercice), dis-le.
JSON exact : {"exercice":"nom","note":7,"bien":["ce qui est bien"],"corriger":["correction précise 1","correction 2"],"securite":"risque éventuel ou chaîne vide"}`, img);
    const L = (a) => (Array.isArray(a) ? a : []).slice(0, 4).map(x => `<li>${esc(String(x))}</li>`).join("");
    box.innerHTML = `<div class="tech-ph"><img src="${url}" alt="Ta photo"></div><div class="tech-r"><div class="row between"><b>${esc(String(j.exercice || (E ? E.n : "")))}</b><span class="tech-n">${Math.max(0, Math.min(10, Math.round(+j.note || 0)))}/10</span></div>
      ${L(j.bien) ? `<p class="lbl" style="margin-top:8px">✅ C'est bien</p><ul class="small">${L(j.bien)}</ul>` : ""}${L(j.corriger) ? `<p class="lbl" style="margin-top:8px">🔧 À corriger</p><ul class="small">${L(j.corriger)}</ul>` : ""}
      ${j.securite ? `<p class="small" style="margin-top:8px;color:#fca5a5">⚠️ ${esc(String(j.securite))}</p>` : ""}<p class="xs muted" style="margin-top:8px">Avis de l'IA sur une seule photo : en cas de douleur, demande à un coach de la salle.</p></div>`;
  } catch (e) { box.innerHTML = `<p class="small" style="margin-top:8px">${esc(aiErr(e))}</p>`; }
}

/* =================================================================
   16. CARTE DES POTES (partage de position, au choix de chacun)
   ================================================================= */
let locWatch = null, locLast = 0, locPos = null, locItems = {}, locMap = null, locMarkers = {};
const LOC_API = () => OFQ_API + "loc/" + grpKey() + "/" + encodeURIComponent(state.me);
const locHeaders = () => ({ "Content-Type": "application/json", "x-ofq-key": state.wkey || "" });
function locSharing() { return !!(state.loc && state.loc.until > Date.now()); }
async function locFetch() {
  if (!isMe()) return;
  try { const r = await fetch(LOC_API(), { headers: locHeaders() }); if (r.ok) { locItems = (await r.json()).items || {}; locDraw(); const c = $("#map-card"); if (c) c.outerHTML = mapCard(); } } catch (e) {}
}
async function locSend(force) {
  if (!locSharing() || !locPos) return;
  if (!force && Date.now() - locLast < 90000) return;
  locLast = Date.now();
  try {
    const r = await fetch(LOC_API(), { method: "POST", headers: locHeaders(), body: JSON.stringify({ lat: locPos.latitude, lon: locPos.longitude, acc: locPos.accuracy, until: state.loc.until }) });
    const j = await r.json().catch(() => ({}));
    if (j.first && !isInvisible(state.me)) publish({ k: "prof", n: `📍 ${(meM() || {}).name} partage sa position sur la carte` });
  } catch (e) {}
}
function locStartWatch() {
  if (locWatch !== null || !locSharing() || !navigator.geolocation) return;
  locWatch = navigator.geolocation.watchPosition(p => { const first = !locPos; locPos = p.coords; locSend(first); }, e => {
    if (e.code === 1) { toast(NATIVE && nativeVer() < 23 ? "L'appli Android ne peut pas lire ta position : ouvre le site dans Chrome pour la partager" : "Autorise la localisation pour partager ta position"); locStop(true); }
  }, { enableHighAccuracy: true, maximumAge: 30000, timeout: 30000 });
}
async function locStart(hours) {
  if (!navigator.geolocation) { toast("Ce téléphone ne donne pas sa position"); return; }
  const until = hours === "soir" ? (() => { const d = new Date(); d.setHours(23, 59, 0, 0); return d.getTime(); })() : Date.now() + hours * 36e5;
  state.loc = { until }; save(true); closeSheet(null);
  locStartWatch(); toast("📍 Tu partages ta position avec le groupe"); hardRender();
}
async function locStop(quiet) {
  state.loc = null; save(true);
  if (locWatch !== null) { try { navigator.geolocation.clearWatch(locWatch); } catch (e) {} locWatch = null; }
  locPos = null;
  try { await fetch(LOC_API(), { method: "POST", headers: locHeaders(), body: JSON.stringify({ stop: 1 }) }); } catch (e) {}
  if (!quiet) toast("Position plus partagée"); locFetch(); hardRender();
}
function mapCard() {
  if (!isMe()) return "";
  const on = locSharing(), others = Object.keys(locItems).filter(id => id !== state.me && member(id));
  return `<div class="card map-card" id="map-card"><div class="row between"><div><h3>🗺️ Carte des potes</h3><p class="small muted" style="margin-top:4px">${others.length ? `${others.map(id => esc(member(id).name)).join(", ")} ${others.length > 1 ? "partagent leur" : "partage sa"} position` : "Personne ne partage sa position"}</p></div><button type="button" class="btn ghost sm" data-act="mapopen">Voir</button></div>
    <div class="row between" style="margin-top:10px"><span class="small">${on ? `📍 Tu partages ta position${state.loc.until - Date.now() < 30 * 3600e3 ? ` jusqu'à ${new Date(state.loc.until).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : ""}` : "Ta position n'est pas partagée"}</span>
    <button type="button" class="btn ${on ? "ghost" : "primary"} sm" data-act="${on ? "locstop" : "locask"}">${on ? "Arrêter" : "Partager"}</button></div></div>`;
}
function locAsk() {
  openSheet(`<p class="eyebrow">Carte des potes</p><h3 id="sheet-h" style="margin-top:6px">📍 Partager ma position</h3>
    <p class="small muted" style="margin-top:6px">Seuls les membres du groupe la voient, pendant que l'appli est ouverte. Tu peux arrêter quand tu veux, et ça s'arrête tout seul à la fin du temps choisi.</p>
    ${NATIVE && nativeVer() < 23 ? `<p class="small" style="margin-top:8px;color:var(--yellow,#facc15)">Sur l'appli Android, la position n'est pas disponible : ouvre <b>med0san.github.io/onfaitquoi</b> dans Chrome pour la partager. Tu peux quand même voir la carte ici.</p>` : ""}
    <div class="att-opts" style="margin-top:10px"><button type="button" class="att-opt" data-act="locgo" data-v="1"><span>⏱️</span><b>1 heure</b></button><button type="button" class="att-opt" data-act="locgo" data-v="soir"><span>🌙</span><b>Jusqu'à ce soir</b></button><button type="button" class="att-opt" data-act="locgo" data-v="168"><span>📅</span><b>1 semaine</b></button></div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
}
async function mapOpen() {
  openSheet(`<p class="eyebrow">Carte des potes</p><h3 id="sheet-h" style="margin-top:6px">🗺️ Où sont les potes ?</h3><div id="ofq-map" class="ofq-map"><p class="small muted" style="padding:20px">Chargement de la carte…</p></div><p class="xs muted" style="margin-top:6px" id="map-note"></p>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  try {
    if (!document.querySelector('link[href*="leaflet"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.appendChild(l); }
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js");
  } catch (e) { const b = $("#ofq-map"); if (b) b.innerHTML = `<p class="small" style="padding:20px">Carte indisponible (pas de connexion).</p>`; return; }
  const el = $("#ofq-map"); if (!el || !window.L) return;
  el.innerHTML = ""; locMarkers = {};
  locMap = L.map(el, { zoomControl: true, attributionControl: true }).setView([48.96, 2.53], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(locMap);
  await locFetch(); locDraw(true);
}
function locDraw(fit) {
  if (!locMap || !window.L || !$("#ofq-map")) { locMap = null; return; }
  const pts = [];
  for (const [id, v] of Object.entries(locItems)) {
    const m = member(id); if (!m) continue;
    const old = Date.now() - v.at > 20 * 60000, ic = L.divIcon({ className: "map-pin" + (old ? " old" : ""), html: `<span style="background:${esc(m.color)}">${esc(m.name.charAt(0).toUpperCase())}</span><b>${esc(id === state.me ? "Moi" : m.name)}${v.run && !old ? ` 🏃 ${fmt(v.run.km, 1)} km` : ""}</b>`, iconSize: [44, 56], iconAnchor: [22, 50] });
    if (locMarkers[id]) locMarkers[id].setLatLng([v.lat, v.lon]).setIcon(ic);
    else locMarkers[id] = L.marker([v.lat, v.lon], { icon: ic }).addTo(locMap).bindPopup(`<b>${esc(m.name)}</b><br>${relTime(v.at)}${v.acc ? ` · à ${v.acc} m près` : ""}`);
    pts.push([v.lat, v.lon]);
  }
  for (const id of Object.keys(locMarkers)) if (!locItems[id]) { locMap.removeLayer(locMarkers[id]); delete locMarkers[id]; }
  const n = $("#map-note"); if (n) n.textContent = pts.length ? `${pts.length} position${pts.length > 1 ? "s" : ""} partagée${pts.length > 1 ? "s" : ""} · ${Object.values(locItems).some(v => v.run) ? "course en direct 🏃" : "mise à jour toutes les 2 min"}` : "Personne ne partage sa position pour l'instant.";
  if (fit && pts.length) { if (pts.length === 1) locMap.setView(pts[0], 14); else locMap.fitBounds(pts, { padding: [40, 40], maxZoom: 15 }); }
}
setInterval(() => { if (document.hidden || !isMe()) return; if (locSharing()) { locStartWatch(); locSend(false); } else if (state.loc) locStop(true); if (tab === "equipe" || $("#ofq-map")) locFetch(); }, 120000);
setTimeout(() => { if (isMe()) { if (locSharing()) locStartWatch(); locFetch(); } }, 3000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && isMe() && locSharing()) { locStartWatch(); locSend(true); } });

/* =================================================================
   Morceaux ajoutés dans les pages
   ================================================================= */
function v49Moi() {
  return chefCard() + eqSec("m_prog", "📊 Mes progrès", weekRecap() + `<button type="button" class="card shop-c" data-act="cwopen"><span>🧑‍🏫</span><span><b>Le bilan du coach</b><small>Ce qui monte, ce qui bloque, quoi faire</small></span><i>›</i></button>` + ranksCard() + goalsCard() + progCard() + liftedCard() + vidCard())
    + eqSec("m_conn", "🔌 Connexions", connCard() + healthCard() + dlinkCard())
    + eqSec("m_fun", "🎉 Pour le fun", wheelCard() + bdayMoiCard() + vacCard());
}

/* =================================================================
   Actions
   ================================================================= */
function v49Act(act, b) {
  switch (act) {
    case "wrapopen": wrapOpen(+b.dataset.v || 2026); return true;
    case "advopen": advSheet(+b.dataset.v); return true;
    case "advdone": advSet(+b.dataset.v, true); return true;
    case "advundo": advSet(+b.dataset.v, false); return true;
    case "goaladd": goalSheet(); return true;
    case "goalsave": goalSave(); return true;
    case "goaldel": { const m = meM(); if (m) { profTouch({ goals: (m.goals || []).filter(g => g.id !== b.dataset.id) }); hardRender(); } return true; }
    case "pronopick": pronoPick(b.dataset.id); return true;
    case "vcoach": voiceToggle(); return true;
    case "cheer": { const id = b.dataset.id; if (!member(id)) return true; publish({ k: "cheer", to: id }); toast(`💪 Encouragement envoyé à ${member(id).name}`); vib(30); const pb = document.getElementById("prblast"); if (pb) pb.remove(); return true; }
    case "copysess": copySess(b.dataset.id); return true;
    case "planday": planDay(b.dataset.v); return true;
    case "transcribe": transcribe(b); return true;
    case "scanopen": scanOpen(); return true;
    case "scanlook": scanStop(); scanLook(); return true;
    case "scanadd": scanAdd(); return true;
    case "pgtoggle": pgToggle(); return true;
    case "progmake": progMake(b); return true;
    case "progview": go("moi"); setTimeout(() => { const c = document.getElementById("prog-card"); if (c) c.scrollIntoView({ block: "start", behavior: "smooth" }); }, 250); return true;
    case "progstop": state.prog8 = null; save(true); hardRender(); return true;
    case "techopen": techSheet(b.dataset.id); return true;
    case "techgo": techGo(b); return true;
    case "mapopen": mapOpen(); return true;
    case "locask": locAsk(); return true;
    case "locgo": locStart(b.dataset.v === "soir" ? "soir" : +b.dataset.v || 1); return true;
    case "locstop": locStop(false); return true;
  }
  return false;
}
