/* =================================================================
   CARTE DE PROFIL façon Discord : bannière, photo + statut, petite
   bulle, badges (trophées), « À propos de moi », activité en direct,
   stats, et bouton pour écrire en privé ou modifier son profil.
   ================================================================= */
const BANNERS = ["#5865f2", "#c6f19d", "#f472b6", "#fb923c", "#38bdf8", "#a78bfa", "#f43f5e", "#14b8a6", "#facc15", "#1f2937"];
const mediaOk = id => typeof id === "string" && /^[a-z0-9]{10,40}$/.test(id);
const bannerUrl = m => m && mediaOk(m.bannerImg) ? `${MEDIA_API}${grpKey()}/${m.bannerImg}` : "";
function roleBadges(m) {
  const b = [];
  if (isLeader(m.id)) b.push({ ic: "👑", n: "Chef du groupe", d: "Il a créé le groupe et accepte les nouveaux." });
  const st = streakWeeks(m.id); if (st >= 2) b.push({ ic: "🔥", n: `${st} semaines d'affilée`, d: `Au moins une séance chaque semaine.${(streakJk[m.id] || []).length ? ` 🃏 ${streakJk[m.id].length} joker${streakJk[m.id].length > 1 ? "s" : ""} utilisé${streakJk[m.id].length > 1 ? "s" : ""} (1 semaine ratée par mois ne casse pas la série).` : ""}` });
  const d = defi && defi.defi; if (d && ((d.prog || {})[m.id] || 0) >= d.goal) b.push({ ic: "🏆", n: "Défi de la semaine réussi", d: d.t });
  seasonChamps().filter(c => c.mid === m.id).forEach(c => b.push({ ic: "👑", n: `Champion de ${c.n}`, d: "Le plus de séances du mois" }));
  if (mvpCount(m.id)) b.push({ ic: "🏅", n: `MVP ×${mvpCount(m.id)}`, d: "Élu MVP de la semaine par le groupe" });
  if (advDone(m).length >= 20) b.push({ ic: "🏅", n: "Lutin d'acier", d: "20 cases du calendrier de l'avent" });
  secretsOf(m.id).filter(x => x.got).forEach(x => b.push({ ic: x.ic, n: x.n, d: x.d + " (succès secret)", secret: 1 }));
  return b;
}
function badgesOf(m) {
  return [...roleBadges(m), ...trophiesOf(m.id).filter(x => x.ok).reverse().map(x => ({ ic: x.ic, n: x.n, d: x.d }))];
}
function activityOf(m) {
  const tk = todayKey(), st = memberToday(m.id);
  const live = state.feed.filter(f => f.from === m.id && f.at > Date.now() - 4 * 36e5 && /à la salle/.test(f.text)).sort((a, b) => b.at - a.at)[0];
  const g = gymHere().find(x => x.m.id === m.id);
  const done = logsOn(tk).find(l => l.entries && l.entries[m.id]);
  if (st && st.c === "off") return { live: false, ic: "😴", t: "Ne vient pas aujourd'hui", s: "" };
  if (done) return { live: false, ic: "✅", t: `A fini ${done.name || "sa séance"} aujourd'hui`, s: ((done.prs || {})[m.id] || []).length ? `${done.prs[m.id].length} record(s) battu(s) 🔥` : "" };
  if (live || g) return { live: true, ic: "🏋️", t: live && /\(([^)]+)\)/.test(live.text) ? `En séance : ${live.text.match(/\(([^)]+)\)/)[1]}` : "À la salle", s: `depuis ${chatTime((g && g.at) || live.at)}` };
  const last = state.logs.filter(l => l.entries && l.entries[m.id]).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (last) { const d = Math.round((fromKey(tk) - fromKey(last.date)) / 864e5); return { live: false, ic: "🗓️", t: `Dernière séance : ${last.name || "séance"}`, s: d === 1 ? "hier" : d === 0 ? "aujourd'hui" : `il y a ${d} jours` }; }
  return null;
}
function profStats(m) {
  const s = trophyStats(m.id), wk = dKey(monday(new Date()));
  const week = new Set(state.logs.filter(l => l.entries && l.entries[m.id] && l.date >= wk).map(l => l.date)).size;
  return [["Séances", s.n], ["Semaine", week], ["Records", s.prs], ["Série", `${s.streak} sem.`]];
}
function profCard(mid) {
  const m = member(mid); if (!m) return "";
  const me = mid === state.me, st = memberToday(mid), act = activityOf(m), bad = badgesOf(m);
  const ban = bannerUrl(m), banCol = m.banner || m.color || "#5865f2";
  const dot = st && st.c === "gym" ? "gym" : st && st.c === "off" ? "off" : st && st.c === "ok" ? "ok" : isInvisible(mid) ? "inv" : "";
  const goal = GOALS[m.goal] ? (GOALS[m.goal] || { label: "" }).label : "";
  return `<div class="pc">
    <div class="pc-ban" style="background:${esc(banCol)}${ban ? `;background-image:url('${esc(ban)}')` : ""}${banStyle(m)}"></div>
    <div class="pc-head"><div class="pc-av">${avatar(m, true)}${dot ? `<i class="pc-dot ${dot}" title="${esc(st ? st.t : "invisible")}"></i>` : ""}</div>
      ${m.note ? `<div class="pc-note">${esc(m.note)}</div>` : me ? `<button type="button" class="pc-note add" data-act="profedit">＋ Ta petite bulle ?</button>` : ""}</div>
    <h3 id="sheet-h" class="pc-name">${esc(m.name)}</h3>
    <p class="pc-sub">${esc(m.id)}${m.pron ? ` · ${esc(m.pron)}` : ""}${goal ? ` · ${esc(goal)}` : ""}</p>
    ${availOf(m) ? `<p class="pc-avail">${AVAIL[availOf(m)][0]} ${AVAIL[availOf(m)][1] === "Dispo ce soir" ? "Dispo pour la salle ce soir" : AVAIL[availOf(m)][1]}</p>` : ""}
    ${bad.length ? `<button type="button" class="pc-badges" data-act="profbadges" data-id="${esc(mid)}" aria-label="Voir ses ${bad.length} badges">${bad.slice(0, 7).map(b => `<span title="${esc(b.n)}">${b.ic}</span>`).join("")}${bad.length > 7 ? `<em>+${bad.length - 7}</em>` : ""}</button>` : ""}
    ${m.bio ? `<div class="pc-box"><p class="pc-lbl">À propos de moi</p><p class="pc-bio">${esc(m.bio)}</p></div>` : ""}
    ${act ? `<div class="pc-box">${act.live ? `<p class="pc-lbl">En direct <span class="pc-live">EN DIRECT</span></p>` : `<p class="pc-lbl">Activité</p>`}<div class="pc-act"><span class="pc-act-ic">${act.ic}</span><div><b>${esc(act.t)}</b>${act.s ? `<small>${esc(act.s)}</small>` : ""}</div></div></div>` : ""}
    ${(() => { const lv = levelOf(mid); return `<div class="pc-box"><div class="row between"><p class="pc-lbl">${lv.ic} Niveau ${lv.n} · ${esc(lv.name)}</p><small class="muted">${fmtInt(lv.xp)} XP</small></div><div class="me-xp" style="margin-top:8px"><i style="width:${(lv.p * 100).toFixed(0)}%"></i></div></div>`; })()}
    ${progChart(mid)}
    ${Array.isArray(m.goals) && m.goals.length ? `<div class="pc-box"><p class="pc-lbl">🎯 Objectifs 2027</p>${goalsHTML(m, false)}</div>` : ""}
    <div class="pc-box"><div class="pc-stats">${profStats(m).map(([k, v]) => `<div><b>${esc(String(v))}</b><small>${esc(k)}</small></div>`).join("")}</div>
      <button type="button" class="pc-link" data-act="profstats" data-id="${esc(mid)}">Afficher toutes les statistiques ›</button></div>
    <div class="acts">${me ? `<button type="button" class="btn primary" data-act="profedit">✏️ Modifier le profil</button>` : `<button type="button" class="btn primary" data-act="profdm" data-id="${esc(mid)}">💬 Envoyer un message</button><div class="row" style="gap:8px"><button type="button" class="btn ghost" style="flex:1" data-act="callstart" data-v="audio" data-id="${esc(mid)}">📞 Appeler</button><button type="button" class="btn ghost" style="flex:1" data-act="callstart" data-v="video" data-id="${esc(mid)}">🎥 Vidéo</button></div><button type="button" class="btn ghost" data-act="duoask" data-id="${esc(mid)}">🤝 S'entraîner ensemble</button>`}<button type="button" class="btn ghost" data-close>Fermer</button></div></div>`;
}
function profOpen(mid) { if (!member(mid)) return; openSheet(profCard(mid)); }
function badgesSheet(mid) {
  const m = member(mid), b = badgesOf(m), all = trophiesOf(mid);
  return `<p class="eyebrow">Badges de ${esc(m.name)}</p><h3 id="sheet-h" style="margin-top:6px">${b.length} badge${b.length > 1 ? "s" : ""}</h3>
    <div class="pc-blist">${b.map(x => `<div class="pc-bi${x.secret ? " secret" : ""}"><span>${x.ic}</span><div><b>${esc(x.n)}</b><small>${esc(x.d)}</small></div></div>`).join("")}</div>
    ${all.some(x => !x.ok) ? `<p class="lbl" style="margin-top:14px">À débloquer</p><div class="pc-blist">${all.filter(x => !x.ok).map(x => `<div class="pc-bi off"><span>🔒</span><div><b>${esc(x.n)}</b><small>${esc(x.d)}</small></div></div>`).join("")}</div>` : ""}
    ${(() => { const n = secretsOf(mid).filter(x => !x.got).length; return n ? `<p class="lbl" style="margin-top:14px">Succès secrets</p><div class="pc-blist"><div class="pc-bi off"><span>🤫</span><div><b>${n} succès secret${n > 1 ? "s" : ""} à découvrir</b><small>On ne dit pas lesquels…</small></div></div></div>` : ""; })()}
    <div class="acts"><button type="button" class="btn ghost" data-act="prof" data-id="${esc(mid)}">‹ Retour au profil</button></div>`;
}
function profEditSheet() {
  const m = member(state.me), ban = bannerUrl(m);
  return `<p class="eyebrow">Mon profil</p><h3 id="sheet-h" style="margin-top:6px">✏️ Modifier le profil</h3>
    <p class="lbl" style="margin-top:12px">Photo</p>
    <div class="row" style="gap:12px">${avatar(m, true)}<label class="btn ghost sm" style="cursor:pointer">📷 ${photoUrl(m) ? "Changer" : "Ajouter"}<input type="file" id="ph-file" accept="image/*" hidden></label>${photoUrl(m) ? `<button type="button" class="btn ghost sm" data-act="phrm">Retirer</button>` : ""}</div>
    <p class="lbl" style="margin-top:14px">Bannière</p>
    <div class="pc-ban sm" style="background:${esc(m.banner || m.color)}${ban ? `;background-image:url('${esc(ban)}')` : ""}${banStyle(m)}"></div>
    <div class="pc-cols">${BANNERS.map(c => `<button type="button" data-act="profban" data-v="${c}" style="background:${c}" aria-label="Couleur ${c}" aria-pressed="${!ban && (m.banner || "") === c}"></button>`).join("")}</div>
    <div class="row" style="gap:8px;margin-top:8px"><label class="btn ghost sm" style="cursor:pointer">🖼️ Image ou GIF<input type="file" id="ban-file" accept="image/*" hidden></label>${ban ? `<button type="button" class="btn ghost sm" data-act="bancrop">↕️ Cadrer</button><button type="button" class="btn ghost sm" data-act="profbanrm">Retirer l'image</button>` : ""}</div>
    <label class="lbl" for="pf-note" style="margin-top:14px">Petite bulle (ce que tu fais, ton humeur…)</label>
    <input class="input" id="pf-note" maxlength="60" placeholder="Ex. En prise de masse 💪" value="${esc(m.note || "")}">
    <label class="lbl" for="pf-pron" style="margin-top:12px">Pseudo ou titre</label>
    <input class="input" id="pf-pron" maxlength="24" placeholder="Ex. Le GOAT du développé" value="${esc(m.pron || "")}">
    <label class="lbl" for="pf-bio" style="margin-top:12px">À propos de moi</label>
    <textarea class="input" id="pf-bio" maxlength="190" rows="3" placeholder="Ex. Objectif 100 kg au développé couché avant l'été.">${esc(m.bio || "")}</textarea>
    <div class="acts"><button type="button" class="btn primary" data-act="profsave">Enregistrer</button><button type="button" class="btn ghost" data-act="prof" data-id="${esc(state.me)}">Voir mon profil</button></div>`;
}
function profTouch(fields) { const m = member(state.me); if (!m) return; Object.assign(m, fields, { upd: Date.now() }); save(); schedulePush(500); publish({ k: "prof" }); }
async function bannerPick(file) {
  if (!file) return;
  try {
    let blob = file, type = file.type || "image/jpeg";
    if (type !== "image/gif") { phOpen(file, "banner"); return; }
    if (false) {   // les GIF restent animés ; le reste est réduit
      blob = await new Promise((ok, ko) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { const k = Math.min(1, 1000 / img.naturalWidth), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? ok(b) : ko(), "image/jpeg", .85); }; img.onerror = ko; img.src = u; });
      type = "image/jpeg";
    } else if (file.size > 8e6) { toast("GIF trop lourd (8 Mo max)"); return; }
    toast("Envoi de la bannière…");
    const id = await uploadMedia(blob, type, () => {});
    profTouch({ bannerImg: id, banPos: "", banZoom: 0 }); openSheet(profEditSheet()); toast("🖼️ Bannière mise à jour · ↕️ Cadrer pour choisir ce qu'on voit");
  } catch (e) { toast("Pas envoyée : vérifie ta connexion"); }
}
document.addEventListener("change", e => { if (e.target && e.target.id === "ban-file") { const f = e.target.files && e.target.files[0]; e.target.value = ""; bannerPick(f); } });
function profAct(act, b) {
  const id = b.dataset.id;
  if (act === "prof") { profOpen(id); return true; }
  if (act === "profbadges") { openSheet(badgesSheet(id)); return true; }
  if (act === "profstats") { closeSheet(null); labWho = id; go("labo"); return true; }
  if (act === "profdm") { closeSheet(null); chatInbox = false; state.chatConv = id; chatReply = null; chatDraft = ""; save(true); go("chat"); dmFetch(); return true; }
  if (act === "profedit") { openSheet(profEditSheet()); return true; }
  if (act === "profban") { profTouch({ banner: b.dataset.v, bannerImg: "" }); openSheet(profEditSheet()); return true; }
  if (act === "profbanrm") { profTouch({ bannerImg: "", banPos: "", banZoom: 0 }); openSheet(profEditSheet()); return true; }
  if (act === "profsave") {
    const v = k => ((document.getElementById(k) || {}).value || "").trim();
    profTouch({ note: v("pf-note").slice(0, 60), pron: v("pf-pron").slice(0, 24), bio: v("pf-bio").slice(0, 190) });
    toast("Profil enregistré ✨"); profOpen(state.me); softRender(); return true;
  }
  return false;
}
