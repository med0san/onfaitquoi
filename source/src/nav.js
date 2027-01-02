/* =================================================================
   NAVIGATION EN 5 ONGLETS
   Séance · Équipe · Tchat · Suivi (Jours, Labo, Repas, Poids) · Moi
   ================================================================= */
const SUIVI = [["jours", "📅 Jours"], ["labo", "🧪 Labo"], ["repas", "🍽️ Repas"], ["poids", "⚖️ Poids"]];
let suiviSub = "jours";
function goTab(t) {
  if (SUIVI.some(([k]) => k === t)) { suiviSub = t; return "suivi"; }
  if (t === "profils") return "moi";
  return ["seance", "equipe", "chat", "suivi", "moi"].includes(t) ? t : "seance";
}
const onView = v => (tab === "suivi" ? suiviSub : tab) === v;

/* ---------- 🏋️ Séance : outils rapides ---------- */
function seanceTools() {
  if (!state.me || state.me === "all" || isPending()) return "";
  const me = iAmHere(), T = (act, ic, lab, on, extra = "") => `<button type="button" data-act="${act}" class="${on ? "on" : ""}" ${extra}><span class="ti">${ic}</span><small>${lab}</small></button>`;
  const tiles = [
    T(me ? "gymout" : "gymin", "📍", me ? "À la salle ✓" : "J'y suis", me),
    T("fpqr", "🎫", "Mon QR"), T("chrono", "⏱️", "Chrono", false, 'data-t="0"'), T("plates", "🏋️", "Disques"),
    duoOn() ? "" : T("duo", "🤝", "Duo"), T("orm", "📈", "Mon max"),
    state.draft && state.draft.date === todayKey() && !doneToday() ? T("crowd", "🏟️", "Salle pleine") : "",
    T("vcoach", "🗣️", state.voice ? "Coach ✓" : "Coach vocal", state.voice), T("techopen", "📸", "Technique"), T("arcade", "🕹️", "Jeux"), T("repcount", "🤖", "Compteur"), HR_OK() ? T(hr ? "hrsheet" : "hrgo", "💓", hr ? "Cardio ✓" : "Cardio", !!hr) : "", T("surprise", "🎲", "Surprise"), T("stretch", "🧘", "Étirements"), T("hurt", "🩹", hurtOn() ? "Blessure ✓" : "J'ai mal", !!hurtOn()),
    T("streetopen", "🏙️", "Street"), T("home", "🏠", "Maison"), T("progview", "🧠", "Programme")
  ].filter(Boolean);
  const open = !!state.toolsOpen || (typeof demo !== "undefined" && !!demo), n = tiles.length;
  return `<div class="card tools-card"><div class="tool-grid">${tiles.slice(0, open ? n : 4).join("")}</div>${n > 4 ? `<button type="button" class="tool-more" data-act="toolsmore" aria-expanded="${open}">${open ? "Moins d'outils" : `Tous les outils (${n})`}</button>` : ""}</div>`;
}

/* ---------- 👥 Équipe ---------- */
function viewEquipe() {
  const g = curGroup(), all = state.logs, prs = all.reduce((a, l) => a + Object.values(l.prs || {}).reduce((x, y) => x + y.length, 0), 0);
  let h = `<p class="eyebrow" style="margin-top:12px">Groupe · ${esc(g.name)}</p><h1 style="margin-top:6px">Équipe</h1>
    <div class="bigstats"><div class="tile"><div class="v" data-count="${new Set(all.map(l => l.date + Object.keys(l.entries || {}).join())).size + teamMembers().reduce((a, m) => a + preOf(m.id), 0)}">0</div><div class="k">séances</div></div>
    <div class="tile"><div class="v" data-count="${prs}">0</div><div class="k">records</div></div>
    <div class="tile"><div class="v"><span data-count="${tonnage(all, "all") / 1000}" data-dec="1">0</span><small>t</small></div><div class="k">soulevées</div></div></div>`;
  h += teamStrip() + refNudge() + befitCard() + storyRow() + bdayCard() + flameCard() + wrapCard();
  // 1. ce qui se passe maintenant
  h += eqSec("now", "📍 Maintenant", liveCard() + roomRow() + gymCard() + crowdCard() + planCard() + brokenCard() + mapCard() + autoGymCard());   // covoiturage caché (jamais utilisé)
  // 2. défis et jeux
  h += eqSec("defis", "🏆 Défis et jeux", tourCard() + teamChallengeCard() + adventCard() + defiCard() + campCard() + weekGameCard() + stepsTeamCard() + rivalCard() + pronoCard() + mvpCard());
  h += eqSec("classe", "📊 Classements", seasonCard() + xpBoard() + leaderboard() + teamBadgesCard());
  // 3. la vie du groupe
  h += eqSec("groupe", "👥 Le groupe", recapCard() + wallCard() + feedHTML(8) + nudgeCard() + dailyCard() + copyCard() + recordsCard() + legendCard() + galleryCard() + playlistCard());
  const others = teamMembers().filter(m => m.id !== state.me);
  if (others.length) h += `<details class="acc"><summary><b>Les membres en détail</b><span class="small muted">objectifs, poids, records</span></summary><div class="body">${others.map(m => memberAcc(m, 1)).join("")}</div></details>`;
  return h;
}
// sections repliables d'Équipe (on se souvient de celles fermées), cachées quand elles sont vides
function eqSec(id, title, html) {
  if (!html || !html.replace(/<[^>]*>|\s|&nbsp;/g, "")) return "";
  const n = (html.match(/class="card[ "]/g) || []).length, closed = (state.eqFold || {})[id];
  return `<details class="eq-d" data-sec="${id}"${closed ? "" : " open"}><summary><h2 class="eq-sec">${title}</h2>${n > 1 ? `<small>${n}</small>` : ""}</summary>${html}</details>`;
}
document.addEventListener("toggle", e => { const d = e.target; if (!d || !d.classList || !d.classList.contains("eq-d")) return; const v = !d.open; if (!!(state.eqFold || {})[d.dataset.sec] === v) return; state.eqFold = Object.assign({}, state.eqFold, { [d.dataset.sec]: v }); save(true); }, true);
function teamStrip() {
  const list = teamMembers();
  const add = isMe() ? `<label class="ts-m ts-add" aria-label="Ajouter une story"><span class="ts-av"><span class="ts-plus">＋</span></span><b>Ta story</b><small>&nbsp;</small><input type="file" id="st-file" accept="image/*,video/*" hidden></label>` : "";
  return `<div class="team-strip">${add}${list.map(m => { const st = memberToday(m.id), a = availOf(m); const dot = st && st.c === "gym" ? "gym" : st && st.c === "off" ? "off" : st && st.c === "ok" ? "ok" : "";
    return `<button type="button" class="ts-m" data-act="prof" data-id="${esc(m.id)}" aria-label="Profil de ${esc(m.name)}"><span class="ts-av">${avatar(m, true)}${dot ? `<i class="pc-dot ${dot}"></i>` : ""}</span><b>${esc(m.id === state.me ? "Toi" : m.name)}</b><small>${a ? AVAIL[a][0] : st ? esc(st.t) : "&nbsp;"}</small></button>`; }).join("")}</div>`;
}

/* ---------- 🏆 Records de la salle ---------- */
function hallOfFame() {
  const best = {};
  for (const l of state.logs) for (const [mid, ex] of Object.entries(l.entries || {})) {
    if (!inRoster(mid) && !member(mid)) continue;
    for (const [id, sets] of Object.entries(ex || {})) {
      const e = EX[id]; if (!e || !Array.isArray(sets)) continue;
      for (const s of sets) {
        if (!s) continue;
        const v = e.k === "time" ? num(s.reps) : num(s.kg), r = num(s.reps) || 0;
        if (!(v > 0)) continue;
        const score = e.k === "time" ? v : v * (1 + r / 30);   // max estimé (Epley) pour comparer
        if (!best[id] || score > best[id].score) best[id] = { mid, v, r, score, date: l.date };
      }
    }
  }
  const rows = Object.entries(best).filter(([id]) => EX[id] && EX[id].k !== "bw").sort((a, b) => (EX[a[0]].n).localeCompare(EX[b[0]].n));
  if (!rows.length) return "";
  return `<details class="acc hof"><summary><b>🏅 Records de la salle</b><span class="small muted">${rows.length} exercices</span></summary><div class="body">${rows.map(([id, x]) => { const m = member(x.mid) || { name: "?", color: "#888" }, e = EX[id];
    return `<div class="hof-r"><span class="hof-ex">${esc(e.n)}</span><span class="hof-who" data-act="prof" data-id="${esc(x.mid)}" role="button">${avatar(m)}<b>${esc(m.name)}</b></span><span class="hof-v">${e.k === "time" ? `${fmtInt(x.v)} s` : `${fmt(x.v)} kg × ${fmtInt(x.r)}`}</span></div>`; }).join("")}
    <p class="xs dim" style="margin-top:8px">Le meilleur de chaque exercice dans le groupe (comparé au max estimé : poids et répétitions).</p></div></details>`;
}

/* ---------- 📊 Suivi ---------- */
function viewSuivi() {
  const seg = `<div class="seg suivi-seg" role="tablist" aria-label="Suivi">${SUIVI.map(([k, l]) => `<button type="button" role="tab" data-act="suivi" data-v="${k}" aria-pressed="${suiviSub === k}" aria-selected="${suiviSub === k}">${l}</button>`).join("")}</div>`;
  const v = { jours: viewJours, labo: viewLabo, repas: viewRepas, poids: viewPoids }[suiviSub] || viewJours;
  return seg + v();
}
function viewPoids() {
  const m = member(state.me);
  if (!m) return `<div class="card" style="margin-top:14px"><p class="small muted">Choisis ton profil pour suivre ton poids.</p></div>`;
  const w = curWeight(m);
  return `<p class="eyebrow" style="margin-top:12px">Suivi perso · visible du groupe</p><h1 style="margin-top:6px">Poids</h1>
    <div class="card"><div class="row between"><div><div class="big-w">${fmt(w)}<small> kg</small></div><p class="xs muted">${m.goalWeight ? `Objectif ${fmt(m.goalWeight)} kg` : "Ajoute un objectif dans Moi › Modifier"}</p></div></div>
      ${sparkline(m)}
      <div class="row" style="margin-top:12px"><input class="input" inputmode="decimal" placeholder="${fmt(w)}" aria-label="Poids du jour en kg" id="w-${esc(m.id)}" style="flex:1"><button type="button" class="btn primary sm" data-act="addweight" data-id="${esc(m.id)}">Enregistrer</button></div></div>
    ${goalsFor(m)}${measCard(m)}${photosCard()}`;
}

/* ---------- 👤 Moi ---------- */
function meCardTop(m) {
  const ban = bannerUrl(m), lv = levelOf(m.id);
  return `<div class="me-top" data-act="prof" data-id="${esc(m.id)}" role="button" aria-label="Voir ma carte de profil">
    <div class="me-ban" style="background:${esc(m.banner || m.color)}${ban ? `;background-image:url('${esc(ban)}')` : ""}${banStyle(m)}"></div>
    <div class="me-row">${avatar(m, true)}<div class="me-txt"><b>${esc(m.name)}</b><small>${esc(m.note || (GOALS[m.goal] ? (GOALS[m.goal] || { label: "" }).label : ""))}</small></div><span class="me-lv">${lv.ic} Niv. ${lv.n}</span></div>
    <div class="me-xp"><i style="width:${(lv.p * 100).toFixed(0)}%"></i></div><p class="xs muted" style="margin-top:4px">${esc(lv.name)} · ${fmtInt(lv.xp)} XP · encore ${fmtInt(lv.next - lv.xp)} XP</p></div>
    <div class="tool-row me-acts"><button type="button" data-act="profedit">✏️ Modifier</button><button type="button" data-act="story">📸 Ma story</button><button type="button" data-act="reminders">⏰ Rappels</button></div>`;
}
function navAct(act, b) {
  if (act === "suivi") { suiviSub = b.dataset.v; animate = false; render(); window.scrollTo(0, 0); return true; }
  return false;
}
