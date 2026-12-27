/* =================================================================
   ENCORE PLUS : coach IA, superséries, semaine de décharge, salle
   blindée, saisons, succès secrets, rival de la semaine, sorties,
   galerie du groupe, séances maison.
   ================================================================= */

/* ---------- 🤖 Coach IA de fin de séance ---------- */
function todayLog() { return logsOn(todayKey()).find(l => l.entries && l.entries[state.me]); }
function aiCoachCard() {
  const l = todayLog(); if (!l || state.me === "all") return "";
  const c = (state.coach || {})[l.id];
  return `<div class="card coach"><div class="row between"><h3>🤖 Avis du coach</h3>${c ? `<button type="button" class="swap" data-act="aicoach">↻</button>` : ""}</div>
    ${c ? `<div class="coach-txt">${c.split("\n").filter(Boolean).map(p => `<p>${esc(p)}</p>`).join("")}</div>` : `<p class="small muted" style="margin-top:4px">L'IA regarde ta séance du jour et te dit quoi changer la prochaine fois.</p><button type="button" class="btn primary sm" style="margin-top:10px" data-act="aicoach">Demander l'avis du coach</button>`}</div>`;
}
async function coachAsk() {
  const l = todayLog(); if (!l) return;
  if (!hasAI()) { toast("Ajoute une clé Gemini dans Moi › Réglages (ou demande au chef de la partager)"); return; }
  const me = member(state.me), lines = [];
  for (const [id, sets] of Object.entries(l.entries[state.me] || {})) {
    const e = EX[id]; if (!e || !Array.isArray(sets)) continue;
    const now = sets.filter(s => s && (s.reps || s.kg)).map(s => e.k === "time" ? `${s.reps}s` : `${s.kg || 0}kg×${s.reps || 0}`).join(", ");
    const prev = history(state.me, id, 2).find(h => h.date !== l.date);
    lines.push(`- ${e.n} : ${now}${prev ? ` (la fois d'avant, ${prev.date} : ${prev.sets.map(s => e.k === "time" ? `${s.reps}s` : `${s.kg || 0}kg×${s.reps || 0}`).join(", ")})` : ""}`);
  }
  const goal = GOALS[me.goal] ? (GOALS[me.goal] || { label: "" }).label : "";
  const prompt = `Tu es un coach de musculation francophone, direct et bienveillant. Tu tutoies. Voici la séance « ${l.name || "séance"} » de ${me.name} (objectif : ${goal}, ${curWeight(me)} kg).\n${lines.join("\n")}\nRecords battus aujourd'hui : ${(((l.prs || {})[state.me]) || []).length}.\nRéponds en 4 phrases courtes maximum, sans titre ni liste à puces, sans markdown : 1) ce qui est bien, 2) l'exercice où monter la charge la prochaine fois et de combien, 3) un point à surveiller (technique, récupération ou volume).`;
  const btn = document.querySelector('[data-act="aicoach"]'); if (btn) { btn.disabled = true; btn.textContent = "Le coach réfléchit…"; }
  try {
    const t = String(await gemini(prompt)).replace(/[*#_`]/g, "").trim().slice(0, 900);
    state.coach = state.coach || {}; state.coach[l.id] = t; const ks = Object.keys(state.coach); if (ks.length > 20) delete state.coach[ks[0]];
    save(true); hardRender();
  } catch (e) { toast("Le coach ne répond pas : vérifie la clé Gemini"); if (btn) { btn.disabled = false; btn.textContent = "Demander l'avis du coach"; } }
}

/* ---------- 🔗 Superséries ---------- */
function ssList() { const d = state.draft; return d ? ((state.ss || {})[d.sessionId] || []) : []; }
function ssFirst(i) { return ssList().includes(i); }
function ssSecond(i) { return ssList().includes(i - 1); }
function ssLink(i, n) {
  const d = state.draft; if (!d) return "";
  if (ssSecond(i)) return `<span class="ss-tag">🔗 en supersérie avec l'exercice d'avant</span>`;
  if (i >= n - 1) return "";
  return `<button type="button" class="linkbtn" data-act="ssx" data-i="${i}">${ssFirst(i) ? "🔗 Supersérie ✓" : "🔗 Supersérie"}</button>`;
}
function ssSkipRest(i) {
  if (!ssFirst(i)) return false;
  const d = state.draft, nx = slotEx(d, i + 1);
  toast(`🔗 Enchaîne : ${EX[nx] ? EX[nx].n : "exercice suivant"}`); vib([30, 40, 30]);
  return true;
}

/* ---------- 🧘 Semaine de décharge ---------- */
function deloadOn() { const d = state.deload, tk = todayKey(); return !!(d && tk >= d.from && tk <= d.to); }
function deloadAdvice() {
  if (state.me === "all" || deloadOn()) return null;
  const wk = dKey(monday(new Date())); if (state.deloadSkip === wk) return null;
  const mine = state.logs.filter(l => l.entries && l.entries[state.me]); if (mine.length < 12) return null;
  const since = state.deload ? state.deload.to : mine[0].date, weeks = Math.floor((fromKey(todayKey()) - fromKey(since)) / (7 * 864e5));
  if (weeks < 6) return null;
  // stagnation : le max estimé des exercices principaux n'a pas progressé sur les 3 dernières semaines
  const cut = dKey(addDays(new Date(), -21)), best = (ls, id) => { let b = 0; ls.forEach(l => (l.entries[state.me][id] || []).forEach(s => { const kg = num(s && s.kg), r = num(s && s.reps); if (kg > 0 && r > 0 && r <= 20) b = Math.max(b, kg * (1 + r / 30)); })); return b; };
  const cnt = {}; mine.forEach(l => Object.keys(l.entries[state.me]).forEach(id => { if (EX[id] && EX[id].k !== "time" && EX[id].k !== "bw") cnt[id] = (cnt[id] || 0) + 1; }));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
  const stuck = top.filter(id => { const before = best(mine.filter(l => l.date < cut), id), after = best(mine.filter(l => l.date >= cut), id); return before && after && after <= before * 1.01; }).length;
  return stuck >= 2 || weeks >= 8 ? { weeks, stuck } : null;
}
function deloadCard() {
  if (deloadOn()) return `<div class="card deload"><h3>🧘 Semaine de décharge</h3><p class="small" style="margin-top:4px">Cette semaine : vise <b>~60 % de tes charges</b> et <b>une série de moins</b> par exercice. Tu récupères, et tu repars plus fort lundi.</p><button type="button" class="swap" style="margin-top:8px" data-act="deloadoff">Arrêter la décharge</button></div>`;
  const a = deloadAdvice(); if (!a) return "";
  return `<div class="card deload"><h3>🧘 Une semaine plus légère ?</h3><p class="small" style="margin-top:4px">${a.weeks} semaines sans pause${a.stuck >= 2 ? " et tes charges stagnent" : ""}. Une semaine de décharge (charges à ~60 %) aide les muscles et les articulations à récupérer : souvent, ça repart mieux après.</p>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary sm" data-act="deloadon">Cette semaine</button><button type="button" class="btn ghost sm" data-act="deloadskip">Plus tard</button></div></div>`;
}

/* ---------- 🏟️ Salle blindée ---------- */
function crowdSwap() {
  const d = state.draft; if (!d || !SESSIONS[d.sessionId]) return;
  const items = SESSIONS[d.sessionId].items, used = items.map((_, j) => slotEx(d, j)); let n = 0;
  items.forEach((_, i) => {
    const cur = slotEx(d, i), e = EX[cur]; if (!e || !["mach", "cable", "assist"].includes(e.k)) return;
    const alt = (GROUPS[e.g] || []).find(x => x !== cur && !used.includes(x) && EX[x] && !EX[x].street && !hurtBad(x) && ["db", "bar", "ez", "bw", "time"].includes(EX[x].k));
    if (!alt) return;
    d.swaps[i] = alt; used[i] = alt; for (const mid of Object.keys(d.sets || {})) delete d.sets[mid][i]; n++;
  });
  save(); hardRender();
  toast(n ? `🏟️ ${n} exercice${n > 1 ? "s" : ""} remplacé${n > 1 ? "s" : ""} par des haltères ou la barre` : "Rien à changer : pas de machine à remplacer");
}

/* ---------- 🏁 Saisons de 4 semaines ---------- */
const SEASON0 = "2026-12-14";
// saisons = mois du calendrier (classement remis à zéro le 1er, 👑 au champion du mois)
const MOIS_N = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function seasonOf(k) { const y = +k.slice(0, 4), mo = +k.slice(5, 7), last = new Date(y, mo, 0).getDate(); return { n: MOIS_N[mo - 1] + (y !== new Date().getFullYear() ? " " + y : ""), key: k.slice(0, 7), from: k.slice(0, 7) + "-01", to: k.slice(0, 7) + "-" + String(last).padStart(2, "0") }; }
function seasonRank(s) {
  return teamMembers().map(m => { const ls = state.logs.filter(l => l.date >= s.from && l.date <= s.to && l.entries && l.entries[m.id]); return { m, n: new Set(ls.map(l => l.date)).size, pr: ls.reduce((a, l) => a + (((l.prs || {})[m.id] || []).length), 0) }; })
    .sort((a, b) => b.n - a.n || b.pr - a.pr);
}
function seasonChamps() {
  const cur = todayKey().slice(0, 7), first = state.logs.reduce((a, l) => l.date && l.date < a ? l.date : a, cur + "-01").slice(0, 7), out = [];
  for (let d = new Date(+first.slice(0, 4), +first.slice(5, 7) - 1, 1); dKey(d).slice(0, 7) < cur; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) { const s = seasonOf(dKey(d)), r = seasonRank(s); if (r[0] && r[0].n) out.push({ n: s.n, mid: r[0].m.id }); }
  return out;
}
function seasonCard() {
  const s = seasonOf(todayKey()), r = seasonRank(s), left = Math.round((fromKey(s.to) - fromKey(todayKey())) / 864e5) + 1, med = ["🥇", "🥈", "🥉"];
  const champs = seasonChamps().slice(-3).reverse();
  return `<div class="card"><div class="row between"><h3>🏁 Saison de ${esc(s.n)}</h3><span class="tag main">J-${left}</span></div>
    <p class="xs muted" style="margin-top:2px">${esc(shortDate(s.from))} → ${esc(shortDate(s.to))} · le plus de séances du mois gagne (puis les records) · 👑 badge de champion du mois</p>
    <div class="recap-rows">${r.map((x, i) => `<div class="recap-r" data-act="prof" data-id="${esc(x.m.id)}" role="button"><span class="recap-rk">${med[i] && x.n ? med[i] : "·"}</span>${avatar(x.m)}<b>${esc(x.m.name)}</b><span>${x.n} séance${x.n > 1 ? "s" : ""}${x.pr ? ` · ${x.pr} 🔥` : ""}</span></div>`).join("")}</div>
    ${champs.length ? `<p class="xs muted" style="margin-top:8px">Champions : ${champs.map(c => `${esc(c.n)} ${esc((member(c.mid) || {}).name || "?")}`).join(" · ")}</p>` : ""}</div>`;
}

/* ---------- 🤫 Succès secrets ---------- */
const SECRETS = [
  { id: "dawn", ic: "🌄", n: "Avant l'aube", d: "Une séance finie avant 6 h 30", ok: (ls) => ls.some(l => l.ts && (new Date(l.ts).getHours() * 60 + new Date(l.ts).getMinutes()) < 390) },
  { id: "night", ic: "🦉", n: "Oiseau de nuit", d: "Une séance finie après 22 h", ok: (ls) => ls.some(l => l.ts && new Date(l.ts).getHours() >= 22) },
  { id: "seven", ic: "📆", n: "7 sur 7", d: "Une séance 7 jours d'affilée", ok: (ls) => { const ds = [...new Set(ls.map(l => l.date))].sort(); let run = 1; for (let i = 1; i < ds.length; i++) { run = (fromKey(ds[i]) - fromKey(ds[i - 1])) / 864e5 === 1 ? run + 1 : 1; if (run >= 7) return true; } return false; } },
  { id: "hundred", ic: "💯", n: "Centurion", d: "100 séances", ok: (ls) => new Set(ls.map(l => l.date)).size >= 100 },
  { id: "triple", ic: "🎯", n: "Triplé", d: "3 records dans la même séance", ok: (ls, mid) => ls.some(l => (((l.prs || {})[mid]) || []).length >= 3) },
  { id: "xmas", ic: "🎄", n: "Pas de vacances", d: "Une séance un 25 décembre ou un 1er janvier", ok: (ls) => ls.some(l => /-12-25$|-01-01$/.test(l.date)) },
  { id: "weekend", ic: "🏖️", n: "Week-end warrior", d: "Une séance le samedi ET le dimanche", ok: (ls) => { const ds = new Set(ls.map(l => l.date)); return [...ds].some(k => fromKey(k).getDay() === 6 && ds.has(dKey(addDays(fromKey(k), 1)))); } },
  { id: "ton", ic: "⚡", n: "Tonnerre", d: "10 tonnes soulevées en une séance", ok: (ls, mid) => ls.some(l => tonnage([l], mid) >= 10000) },
  { id: "cardio", ic: "🚴", n: "Cardio addict", d: "10 séances de cardio", ok: (ls, mid, m) => ((m && m.cardio) || []).length >= 10 },
  { id: "comeback", ic: "🔙", n: "Le retour", d: "Revenir après 3 semaines sans séance", ok: (ls) => { const ds = [...new Set(ls.map(l => l.date))].sort(); for (let i = 1; i < ds.length; i++) if ((fromKey(ds[i]) - fromKey(ds[i - 1])) / 864e5 >= 21) return true; return false; } },
];
function secretsOf(mid) { const ls = state.logs.filter(l => l.entries && l.entries[mid]), m = member(mid); return SECRETS.map(s => ({ ...s, got: (() => { try { return !!s.ok(ls, mid, m); } catch (e) { return false; } })() })); }
function secretCheck() {
  if (!state.me || state.me === "all") return;
  const got = secretsOf(state.me).filter(s => s.got).map(s => s.id), seen = state.secSeen;
  if (!Array.isArray(seen)) { state.secSeen = got; save(true); return; }   // pas d'avalanche la première fois
  const fresh = got.filter(id => !seen.includes(id));
  if (!fresh.length) return;
  state.secSeen = got; save(true);
  const s = SECRETS.find(x => x.id === fresh[0]);
  // jamais par-dessus une fenêtre ouverte (elle serait remplacée) ni pendant une course : on attend que ce soit libre
  const show = () => { if ($("#sheet").classList.contains("on") || runBusy()) { setTimeout(show, 2500); return; } vib([40, 60, 40]); openSheet(`<div style="text-align:center"><div style="font-size:64px">${s.ic}</div><p class="eyebrow" style="margin-top:6px">Succès secret débloqué</p><h3 id="sheet-h" style="margin-top:6px">${esc(s.n)}</h3><p class="small muted" style="margin-top:6px">${esc(s.d)}</p></div><div class="acts"><button type="button" class="btn primary" data-close>Trop bien 🔥</button></div>`); publish({ k: "evt", n: `🤫 ${member(state.me).name} a débloqué un succès secret : ${s.ic} ${s.n}` }); };
  setTimeout(show, 600);
}

/* ---------- ⚔️ Rival de la semaine ---------- */
function rivalOf(mid) {
  const list = teamMembers().map(m => ({ id: m.id, xp: xpOf(m.id) })).sort((a, b) => b.xp - a.xp || a.id.localeCompare(b.id));
  if (list.length < 2) return null;
  const i = list.findIndex(x => x.id === mid); if (i < 0) return null;
  const wk = Math.floor(fromKey(dKey(monday(new Date()))) / (7 * 864e5)), shift = wk % 2;   // les paires changent une semaine sur deux
  const order = shift ? [list[0], ...list.slice(1).reverse()] : list;
  const j = order.findIndex(x => x.id === mid), pair = j % 2 === 0 ? j + 1 : j - 1;
  return order[pair] ? order[pair].id : order[j - 1] ? order[j - 1].id : null;
}
function rivalCard() {
  if (!state.me || state.me === "all") return "";
  const rid = rivalOf(state.me), r = rid && member(rid); if (!r) return "";
  const wk = dKey(monday(new Date())), sc = mid => { const ls = state.logs.filter(l => l.date >= wk && l.entries && l.entries[mid]); return { n: new Set(ls.map(l => l.date)).size, pr: ls.reduce((a, l) => a + (((l.prs || {})[mid]) || []).length, 0) }; };
  const a = sc(state.me), b = sc(rid), lead = a.n - b.n || a.pr - b.pr;
  return `<div class="card rival"><h3>⚔️ Ton rival de la semaine</h3>
    <div class="rv"><div class="rv-p">${avatar(member(state.me), true)}<b>Toi</b><span>${a.n} séance${a.n > 1 ? "s" : ""}${a.pr ? ` · ${a.pr} 🔥` : ""}</span></div><div class="rv-vs">VS</div><div class="rv-p" data-act="prof" data-id="${esc(rid)}" role="button">${avatar(r, true)}<b>${esc(r.name)}</b><span>${b.n} séance${b.n > 1 ? "s" : ""}${b.pr ? ` · ${b.pr} 🔥` : ""}</span></div></div>
    <p class="small" style="margin-top:10px;text-align:center">${lead > 0 ? "Tu mènes 💪 garde le rythme" : lead < 0 ? `${esc(r.name)} mène : à toi de jouer 🔥` : "Égalité : la prochaine séance fait la différence"}</p></div>`;
}

/* ---------- 📅 Sorties du groupe ---------- */
let sorties = null, sortiesAt = 0;
async function sortiesFetch(force) {
  if (!force && Date.now() - sortiesAt < 90000) return; sortiesAt = Date.now();
  try { const r = await fetch(OFQ_API + "sortie/" + grpKey()); if (r.ok) { const j = await r.json(); const ch = JSON.stringify(j) !== JSON.stringify(sorties); sorties = j; if (ch && tab === "equipe") softRender(); } } catch (e) {}
}
async function sortiePost(body) {
  try { const r = await fetch(OFQ_API + "sortie/" + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify(body) });
    if (r.status === 403) { toast("Seul celui qui l'a proposée (ou le chef) peut la supprimer"); return false; } if (!r.ok) throw new Error(); sorties = await r.json(); publish({ k: "sortie" }); return true; }
  catch (e) { toast("Pas réussi : vérifie ta connexion"); return false; }
}
function sortieWhen(at) { const d = new Date(at), tk = todayKey(), k = dKey(d), h = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); return `${k === tk ? "Aujourd'hui" : k === dKey(addDays(new Date(), 1)) ? "Demain" : d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} à ${h}`; }
function sortiesCard() {
  sortiesFetch();
  const list = ((sorties && sorties.items) || []).filter(x => x.at > Date.now() - 3 * 36e5).sort((a, b) => a.at - b.at);
  return `<div class="card"><div class="row between"><h3>📅 Sorties</h3><button type="button" class="swap" data-act="sortienew">＋ Proposer</button></div>
    ${list.length ? list.map(x => { const r = x.rsvp || {}, yes = Object.keys(r).filter(k => r[k] === "yes"), mine = r[state.me];
      return `<div class="sortie"><div class="row between"><b>${esc(x.t)}</b>${x.by === state.me || isLeader() ? `<button type="button" class="swap" data-act="sortiedel" data-id="${esc(x.id)}" aria-label="Supprimer">✕</button>` : ""}</div>
        <p class="xs muted">${esc(sortieWhen(x.at))}${x.place ? ` · 📍 ${esc(x.place)}` : ""} · par ${esc((member(x.by) || {}).name || "?")}</p>
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${[["yes", "✅ J'y vais"], ["maybe", "🤔 Peut-être"], ["no", "❌ Non"]].map(([v, l]) => `<button type="button" class="chip-btn${mine === v ? " on" : ""}" data-act="sortiersvp" data-id="${esc(x.id)}" data-v="${v}">${l}</button>`).join("")}</div>
        ${yes.length ? `<p class="xs" style="margin-top:6px">✅ ${yes.map(k => esc(k === state.me ? "Toi" : (member(k) || {}).name || "?")).join(", ")}</p>` : ""}</div>`; }).join("")
      : `<p class="small muted" style="margin-top:4px">Match, resto, footing… propose une sortie à l'équipe. Un rappel part la veille.</p>`}</div>`;
}
function sortieSheet() {
  const d = new Date(Date.now() + 864e5); d.setHours(20, 0, 0, 0);
  const loc = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return `<p class="eyebrow">Sortie</p><h3 id="sheet-h" style="margin-top:6px">📅 Proposer une sortie</h3>
    <div class="defi-ideas">${["⚽ Match au five", "🍔 Resto", "🏃 Footing", "🎮 Soirée jeux", "🏊 Piscine"].map(x => `<button type="button" class="chip-btn" data-act="sortieidea" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    <input class="input" id="so-t" maxlength="60" placeholder="Ex. ⚽ Match au five" style="margin-top:10px">
    <label class="lbl" for="so-at" style="margin-top:10px">Quand ?</label><input class="input" type="datetime-local" id="so-at" value="${loc}">
    <label class="lbl" for="so-p" style="margin-top:10px">Où ? (facultatif)</label><input class="input" id="so-p" maxlength="60" placeholder="Ex. Urban Soccer Villepinte">
    <div class="acts"><button type="button" class="btn primary" data-act="sortiego">Proposer</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}

/* ---------- 🖼️ Galerie du groupe ---------- */
function galleryItems() { return (state.chat || []).filter(m => m.ok && m.media && (m.media.kind === "image" || m.media.kind === "video") && !m.media.gif).sort((a, b) => b.ts - a.ts); }
function galleryCard() {
  const it = galleryItems(); if (!it.length) return "";
  const th = m => mediaUrl(m.media.kind === "video" ? (m.media.poster || m.media.id) : m.media.id);
  return `<div class="card"><div class="row between"><h3>🖼️ Galerie du groupe</h3><button type="button" class="swap" data-act="gallery">Tout voir (${it.length})</button></div>
    <div class="gal-strip">${it.slice(0, 8).map(m => `<button type="button" class="gal-th" data-act="${m.media.kind === "video" ? "galvid" : "chatimg"}" data-src="${esc(mediaUrl(m.media.id))}"><img src="${esc(th(m))}" alt="" loading="lazy">${m.media.kind === "video" ? "<i>▶</i>" : ""}</button>`).join("")}</div></div>`;
}
function gallerySheet() {
  const it = galleryItems(), by = {};
  it.forEach(m => { const k = new Date(m.ts).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }); (by[k] = by[k] || []).push(m); });
  const th = m => mediaUrl(m.media.kind === "video" ? (m.media.poster || m.media.id) : m.media.id);
  return `<p class="eyebrow">Tchat de l'équipe</p><h3 id="sheet-h" style="margin-top:6px">🖼️ Galerie (${it.length})</h3>
    ${Object.entries(by).map(([k, l]) => `<p class="lbl" style="margin-top:14px;text-transform:capitalize">${esc(k)}</p><div class="gal-grid">${l.map(m => `<button type="button" class="gal-th" data-act="${m.media.kind === "video" ? "galvid" : "chatimg"}" data-src="${esc(mediaUrl(m.media.id))}" aria-label="${m.media.kind === "video" ? "Vidéo" : "Photo"} de ${esc((member(m.mid) || {}).name || "?")}"><img src="${esc(th(m))}" alt="" loading="lazy">${m.media.kind === "video" ? "<i>▶</i>" : ""}</button>`).join("")}</div>`).join("")}
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}

/* ---------- 🏠 Séances maison (sans matériel) ---------- */
const HOME = {
  home_full: { name: "Maison · Full body", focus: "Sans matériel, 35 min", ex: ["pompes", "rowing_table", "squat_pdc", "bulg_pdc", "pont_fessier", "pike", "gainage"] },
  home_up: { name: "Maison · Haut du corps", focus: "Pecs, dos, épaules, bras", ex: ["pompes", "rowing_serviette", "pike", "dips_banc", "pompes_diam", "hollow"] },
  home_low: { name: "Maison · Bas du corps", focus: "Jambes et fessiers", ex: ["bulg_pdc", "squat_saute", "pont_1j", "sdt_1j", "fentes_pdc", "mollets_marche", "gainage_lat"] },
  home_hiit: { name: "Maison · Cardio HIIT", focus: "20 min qui brûlent", ex: ["burpees", "squat_saute", "mountain", "pompes", "fentes_pdc", "hollow"] },
};
function registerHome() { Object.entries(HOME).forEach(([id, h]) => { const ex = h.ex.filter(x => EX[x]); if (!ex.length) return; SESSIONS[id] = { name: h.name, short: "🏠", focus: h.focus, items: ex.map((x, i) => [x, i < 2 ? "main" : "acc"]), home: 1 }; }); }
try { registerHome(); } catch (e) {}
function homeSheet() {
  return `<p class="eyebrow">Salle fermée ?</p><h3 id="sheet-h" style="margin-top:6px">🏠 Séance à la maison</h3><p class="small muted" style="margin-top:4px">Sans matériel : juste une chaise et un peu de place.</p>
    <div class="att-opts" style="margin-top:10px">${Object.entries(HOME).map(([id, h]) => `<button type="button" class="att-opt" data-act="homego" data-v="${id}"><span>🏠</span><b>${esc(h.name.replace("Maison · ", ""))}</b><small class="muted" style="margin-left:auto">${esc(h.focus)}</small></button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}

/* ---------- séances street (parc, barres) pour tout le groupe ---------- */
const STREET_LIST = ["fbA", "fbB", "fbC", "upA", "upB", "lowA", "lowB", "hiit"];
function streetSheet() {
  const list = STREET_LIST.filter(id => SESSIONS[id]);
  return `<p class="eyebrow">Au parc ou dehors</p><h3 id="sheet-h" style="margin-top:6px">🏙️ Séance street</h3><p class="small muted" style="margin-top:4px">Poids du corps : barre de traction, barres parallèles, un banc. Ta séance compte comme les autres (stats, défi, XP).</p>
    <div class="att-opts" style="margin-top:10px">${list.map(id => `<button type="button" class="att-opt" data-act="streetgo" data-v="${id}"><span>🏙️</span><b>${esc(SESSIONS[id].name)}</b><small class="muted" style="margin-left:auto">${esc(SESSIONS[id].focus || "")}</small></button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}

/* ---------- actions ---------- */
function moreAct(act, b) {
  const id = b.dataset.id, v = b.dataset.v;
  switch (act) {
    case "aicoach": coachAsk(); return true;
    case "ssx": { const d = state.draft; if (!d) return true; const i = +b.dataset.i; state.ss = state.ss || {}; const l = (state.ss[d.sessionId] || []).filter(x => x !== i && x !== i - 1 && x !== i + 1); if (!ssFirst(i)) l.push(i); state.ss[d.sessionId] = l; save(true); hardRender(); toast(ssFirst(i) ? "🔗 Supersérie : pas de repos entre les deux" : "Supersérie retirée"); return true; }
    case "deloadon": { const mon = monday(new Date()); state.deload = { from: dKey(mon), to: dKey(addDays(mon, 6)) }; save(true); hardRender(); toast("🧘 Semaine de décharge activée"); return true; }
    case "deloadoff": state.deload = { from: state.deload.from, to: dKey(addDays(new Date(), -1)) }; save(true); hardRender(); return true;
    case "deloadskip": state.deloadSkip = dKey(monday(new Date())); save(true); hardRender(); return true;
    case "crowd": crowdSwap(); return true;
    case "gallery": openSheet(gallerySheet()); return true;
    case "galvid": window.open(b.dataset.src, "_blank"); return true;
    case "home": openSheet(homeSheet()); return true;
    case "streetopen": openSheet(streetSheet()); return true;
    case "streetgo": (async () => { if (!SESSIONS[v]) return; if (!(await confirmDrop())) return; newDraft(v); state.extra = todayKey(); save(true); hardRender(); window.scrollTo(0, 0); toast("🏙️ Séance street lancée"); })(); return true;
    case "homego": (async () => { if (!SESSIONS[v]) return; if (!(await confirmDrop())) return; newDraft(v); state.extra = todayKey(); save(true); hardRender(); window.scrollTo(0, 0); toast("🏠 Séance maison lancée"); })(); return true;
    case "sortienew": openSheet(sortieSheet()); return true;
    case "sortieidea": { const t = $("#so-t"); if (t) t.value = v; return true; }
    case "sortiego": { const t = ($("#so-t").value || "").trim(), at = new Date($("#so-at").value).getTime(), place = ($("#so-p").value || "").trim();
      if (t.length < 2) { toast("Écris ce que vous faites"); return true; } if (!(at > Date.now())) { toast("Choisis une date à venir"); return true; }
      sortiePost({ add: { t, at, place } }).then(ok => { if (ok) { closeSheet(null); toast("📅 Sortie proposée à l'équipe"); hardRender(); } }); return true; }
    case "sortiersvp": sortiePost({ rsvp: { id, v } }).then(ok => ok && hardRender()); return true;
    case "sortiedel": sortiePost({ del: id }).then(ok => ok && hardRender()); return true;
  }
  return false;
}
