/* =================================================================
   OUTILS DE SALLE : chrono / minuteur, calcul des disques,
   « Qui est à la salle ? » + QR Fitness Park, défi de la semaine.
   ================================================================= */
const FP_PKG = "digifit.android.virtuagym.pro.fitnessparksuperclub";
const FP_IOS = "https://apps.apple.com/fr/app/id1514794906";
const DEFI_API = OFQ_API + "defi/";

/* ---------- ⏱ Chrono et minuteur (plein écran) ---------- */
let chr = null, chrIv = 0, chrLock = null;
const fmtS = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function chrNow() { return chr ? chr.acc + (chr.running ? (Date.now() - chr.start) / 1000 : 0) : 0; }
function chronoOpen(o = {}) {
  chronoClose(true);
  chr = { mode: o.mode || "up", target: o.target || 0, acc: 0, start: 0, running: false, set: o.set || null, fired: false, pre: 0, name: o.name || "" };
  let el = document.getElementById("chrono-ov");
  if (!el) { el = document.createElement("div"); el.id = "chrono-ov"; el.className = "chrono-ov"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Chrono"); document.body.appendChild(el); }
  el.classList.add("on"); chronoDraw(true);
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume && audio.resume(); } catch (e) {}
}
document.addEventListener("click", e => { const ov = e.target.closest && e.target.closest("#chrono-ov"); if (!ov) return; const b = e.target.closest("[data-act]"); if (b) { e.preventDefault(); chronoAct(b.dataset.act, b); } });
function chronoClose(silent) {
  clearInterval(chrIv); chrIv = 0; chr = null;
  try { chrLock && chrLock.release(); } catch (e) {} chrLock = null;
  const el = document.getElementById("chrono-ov"); if (el) el.classList.remove("on");
}
function chronoDraw(full) {
  const el = document.getElementById("chrono-ov"); if (!el || !chr) return;
  const t = chrNow(), down = chr.mode === "down", left = chr.target - t, show = down ? Math.max(0, left) : t;
  const p = chr.target ? Math.min(1, t / chr.target) : 0, done = chr.target && t >= chr.target;
  if (full) {
    const presets = [20, 30, 45, 60, 90, 120, 180];
    el.innerHTML = `<div class="chr-top"><button type="button" class="chr-x" data-act="chrx" aria-label="Fermer le chrono">✕</button>
      <div class="seg sm chr-mode" role="group" aria-label="Mode"><button type="button" data-act="chrmode" data-v="up" aria-pressed="${!down}">Chrono</button><button type="button" data-act="chrmode" data-v="down" aria-pressed="${down}">Minuteur</button></div><span style="width:44px"></span></div>
      <p class="chr-name">${esc(chr.name || (down ? "Minuteur" : chr.set ? "Gainage" : "Chrono"))}</p>
      <div class="chr-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" class="bg"/><circle cx="60" cy="60" r="54" class="fg" id="chr-fg" stroke-dasharray="339.3" stroke-dashoffset="339.3"/></svg>
        <div class="chr-in"><b id="chr-t">0:00</b><span id="chr-sub"></span></div></div>
      <div class="chr-pre" role="group" aria-label="Durée">${presets.map(s => `<button type="button" data-act="chrset" data-v="${s}" aria-pressed="${chr.target === s}">${s < 60 ? s + " s" : fmtS(s)}</button>`).join("")}</div>
      <div class="chr-adj"><button type="button" data-act="chradj" data-v="-15">−15 s</button><span>${chr.target ? (down ? "Durée " : "Objectif ") + fmtS(chr.target) : "Sans objectif"}</span><button type="button" data-act="chradj" data-v="15">+15 s</button></div>
      <div class="chr-acts"><button type="button" class="btn ghost" data-act="chrreset">↺ Zéro</button><button type="button" class="btn primary chr-go" data-act="chrgo" id="chr-go">Démarrer</button></div>
      ${chr.set ? `<button type="button" class="btn block chr-save" data-act="chrsave" id="chr-save" hidden>✓ Noter la série</button>` : ""}`;
  }
  const tt = document.getElementById("chr-t"); if (tt) tt.textContent = chr.pre > 0 ? String(chr.pre) : fmtS(show);
  const sub = document.getElementById("chr-sub");
  if (sub) sub.textContent = chr.pre > 0 ? "Prêt…" : done ? (down ? "Terminé !" : "Objectif atteint 💪") : chr.running ? (down ? "restant" : chr.target ? `objectif ${fmtS(chr.target)}` : "") : t > 0 ? "en pause" : "";
  const fg = document.getElementById("chr-fg"); if (fg) { fg.style.strokeDashoffset = String(339.3 * (1 - (down ? Math.min(1, t / (chr.target || 1)) : p))); fg.classList.toggle("done", !!done); }
  const go = document.getElementById("chr-go"); if (go) go.textContent = chr.running || chr.pre > 0 ? "Pause" : t > 0 ? "Reprendre" : "Démarrer";
  const sv = document.getElementById("chr-save"); if (sv) { sv.hidden = !(t >= 1 && !chr.running && chr.pre <= 0); sv.textContent = `✓ Noter ${Math.round(t)} s`; }
  document.getElementById("chrono-ov").classList.toggle("end", !!done && chr.running);
}
function chronoTick() {
  if (!chr) return;
  if (chr.pre > 0) return;
  const t = chrNow();
  if (chr.target) {
    const left = chr.target - t;
    if (left <= 3.05 && left > 0 && Math.ceil(left) !== chr.lastBeep) { chr.lastBeep = Math.ceil(left); tone(660, .12); }
    if (left <= 0 && !chr.fired) {
      chr.fired = true; beep(); vib([200, 100, 200]); speak(chr.mode === "down" ? "Temps écoulé" : "Objectif atteint");
      if (chr.mode === "down") { chr.acc = chr.target; chr.running = false; clearInterval(chrIv); chrIv = 0; }
    }
  }
  chronoDraw();
}
function tone(f, d) { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; o.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(.0001, audio.currentTime); g.gain.exponentialRampToValueAtTime(.25, audio.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + d); o.start(); o.stop(audio.currentTime + d + .05); } catch (e) {} }
function chronoGo() {
  if (!chr) return;
  if (chr.running || chr.pre > 0) {   // pause
    if (chr.pre > 0) { chr.pre = 0; clearInterval(chr.preIv); }
    else { chr.acc = chrNow(); chr.running = false; }
    clearInterval(chrIv); chrIv = 0; chronoDraw(); return;
  }
  if (chr.mode === "down" && chr.target && chrNow() >= chr.target) { chr.acc = 0; chr.fired = false; }
  try { navigator.wakeLock && navigator.wakeLock.request("screen").then(l => { chrLock = l; }).catch(() => {}); } catch (e) {}
  const begin = () => { chr.start = Date.now(); chr.running = true; tone(990, .25); vib(40); clearInterval(chrIv); chrIv = setInterval(chronoTick, 100); chronoDraw(); };
  if (chrNow() === 0 && chr.mode === "up") {   // décompte 3-2-1 pour se mettre en position
    chr.pre = 3; tone(520, .12); chronoDraw();
    chr.preIv = setInterval(() => { if (!chr) return; chr.pre--; if (chr.pre > 0) { tone(520, .12); chronoDraw(); } else { clearInterval(chr.preIv); begin(); } }, 1000);
  } else begin();
}
function chronoSave() {
  if (!chr || !chr.set) return;
  const s = chr.set, secs = Math.round(chrNow());
  const inp = document.querySelector(`input[data-in="reps"][data-m="${CSS.escape(s.m)}"][data-i="${s.i}"][data-s="${s.s}"]`);
  if (inp) { inp.value = String(secs); inp.dispatchEvent(new Event("input", { bubbles: true })); }
  else { const sets = getSets(s.m, +s.i, +s.s + 1); sets[+s.s].reps = String(secs); save(); }
  chronoClose();
  const chk = document.querySelector(`.check[data-m="${CSS.escape(s.m)}"][data-i="${s.i}"][data-s="${s.s}"]`);
  if (chk && chk.getAttribute("aria-pressed") !== "true") chk.click();
  toast(`Gainage : ${secs} s noté 💪`);
}
function chronoAct(act, b) {
  if (act === "chrono") { const set = b.dataset.m ? { m: b.dataset.m, i: b.dataset.i, s: b.dataset.s } : null; chronoOpen({ mode: "up", target: +b.dataset.t || 0, set, name: b.dataset.n || "" }); return true; }
  if (act === "chrx") { chronoClose(); return true; }
  if (act === "chrgo") { chronoGo(); return true; }
  if (act === "chrreset") { if (!chr) return true; clearInterval(chrIv); clearInterval(chr.preIv); chrIv = 0; Object.assign(chr, { acc: 0, running: false, fired: false, pre: 0, lastBeep: 0 }); chronoDraw(); return true; }
  if (act === "chrmode") { if (!chr) return true; const was = chr.mode; chr.mode = b.dataset.v; if (chr.mode === "down" && !chr.target) chr.target = 60; if (was !== chr.mode) { clearInterval(chrIv); chrIv = 0; Object.assign(chr, { acc: 0, running: false, fired: false, pre: 0 }); } chronoDraw(true); return true; }
  if (act === "chrset") { if (!chr) return true; chr.target = +b.dataset.v; chr.fired = chrNow() >= chr.target && chr.mode === "up"; chronoDraw(true); return true; }
  if (act === "chradj") { if (!chr) return true; chr.target = Math.max(chr.mode === "down" ? 5 : 0, Math.min(3600, (chr.target || 0) + +b.dataset.v)); chr.fired = chr.target ? chrNow() >= chr.target : false; chronoDraw(true); return true; }
  if (act === "chrsave") { chronoSave(); return true; }
  return false;
}

/* ---------- 🏋️ Calcul des disques ---------- */
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const fmtP = p => String(p).replace(".", ",");
const PLATE_COL = { 25: "#e5484d", 20: "#3e63dd", 15: "#ffc53d", 10: "#46a758", 5: "#f4f4f5", 2.5: "#8b8d98", 1.25: "#c2c4cc" };
function plateSplit(total, bar) {
  let side = (total - bar) / 2; if (side < 0) return null;
  const out = []; for (const p of PLATES) { while (side >= p - 1e-9) { out.push(p); side = Math.round((side - p) * 100) / 100; } }
  return { out, rest: side * 2 };
}
function platesHtml(kg, bar) {
  const r = plateSplit(kg, bar);
  if (!kg || kg <= 0) return `<p class="small muted" style="margin-top:12px">Tape la charge totale (barre comprise).</p>`;
  if (!r) return `<p class="small" style="margin-top:12px">La barre seule fait déjà ${fmt(bar)} kg.</p>`;
  const h = p => 38 + p * 2.6;
  return `<div class="pl-bar" aria-hidden="true"><span class="pl-end"></span>${r.out.slice().reverse().map(p => `<i style="height:${h(p)}px;background:${PLATE_COL[p]}"></i>`).join("")}<span class="pl-shaft"></span>${r.out.map(p => `<i style="height:${h(p)}px;background:${PLATE_COL[p]}"></i>`).join("")}<span class="pl-end"></span></div>
    <p class="pl-res"><b>De chaque côté :</b> ${r.out.length ? r.out.map(fmtP).join(" + ") + " kg" : "rien, barre seule"}</p>
    ${r.rest > 0.01 ? `<p class="xs muted">Il manque ${fmtP(r.rest)} kg pour tomber juste : ${fmtP(kg - r.rest)} kg possible.</p>` : `<p class="xs muted">${fmtP(bar)} kg de barre + ${fmtP((kg - bar) / 2)} kg par côté = ${fmtP(kg)} kg</p>`}`;
}
let plBar = 20;
function platesSheet(kg) {
  return `<p class="eyebrow">Outil</p><h3 id="sheet-h" style="margin-top:6px">🏋️ Quels disques mettre ?</h3>
    <div class="row" style="gap:10px;margin-top:12px"><div class="field" style="flex:1"><input id="pl-kg" inputmode="decimal" placeholder="Ex. 100" value="${kg ? fmt(kg) : ""}" aria-label="Charge totale en kg"><span>kg</span></div></div>
    <p class="lbl" style="margin-top:12px">Barre</p><div class="seg sm" role="group" aria-label="Poids de la barre">${[[20, "Olympique 20"], [15, "15"], [10, "EZ 10"], [7, "Courte 7"]].map(([v, l]) => `<button type="button" data-act="plbar" data-v="${v}" aria-pressed="${plBar === v}">${l}</button>`).join("")}</div>
    <div id="pl-out">${platesHtml(kg, plBar)}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
function platesUpd() { const i = document.getElementById("pl-kg"), o = document.getElementById("pl-out"); if (i && o) o.innerHTML = platesHtml(num(i.value) || 0, plBar); }
document.addEventListener("input", e => { if (e.target && e.target.id === "pl-kg") platesUpd(); });

/* ---------- 📍 Qui est à la salle ? ---------- */
const GYM_TTL = 3 * 36e5;
function gymHere() {
  const now = Date.now(), out = [];
  for (const m of teamMembers()) {
    const g = (state.gym || {})[m.id];
    if (g && g.at > now - GYM_TTL && !(g.out > g.at)) { out.push({ m, at: g.at }); continue; }
    if (m.id !== state.me && state.feed && state.feed.some(f => f.from === m.id && f.at > now - GYM_TTL && /à la salle/.test(f.text)) && !(g && g.out > now - GYM_TTL)) {
      const f = state.feed.filter(f => f.from === m.id && /à la salle/.test(f.text)).sort((a, b) => b.at - a.at)[0];
      out.push({ m, at: f.at });
    }
  }
  return out.filter(x => !isInvisible(x.m.id) || x.m.id === state.me).sort((a, b) => a.at - b.at);
}
function iAmHere() { const g = (state.gym || {})[state.me]; return !!(g && g.at > Date.now() - GYM_TTL && !(g.out > g.at)); }
function gymSet(on) {
  const me = member(state.me); if (!me) return;
  state.gym = state.gym || {};
  const g = on ? { at: Date.now() } : Object.assign({}, state.gym[state.me] || {}, { out: Date.now() });
  state.gym[state.me] = g; save(true); schedulePush(1500);
  if (!isInvisible(state.me)) publish(on ? { k: "gym", g, n: `📍 ${me.name} est à la salle` } : { k: "gym", g }).then(() => { if (on) relayPush(); });
}
function gymGot(d) {
  if (!d.from || !inRoster(d.from) || !d.g || !(+d.g.at > 0)) return;
  state.gym = state.gym || {}; const cur = state.gym[d.from];
  if (!cur || +d.g.at > cur.at || (+d.g.out || 0) > (cur.out || 0)) { state.gym[d.from] = { at: +d.g.at, out: +d.g.out || 0 }; save(true); if (tab === "seance" || tab === "equipe") softRender(); }
}
function gymCard() {
  if (!state.me || state.me === "all" || isPending()) return "";
  const here = gymHere(), me = iAmHere();
  const list = here.length ? `<div class="gym-who">${here.map(x => `<span class="gym-p" data-act="prof" data-id="${esc(x.m.id)}" role="button">${avatar(x.m)}<b>${esc(x.m.id === state.me ? "Toi" : x.m.name)}</b><small>${esc(chatTime(x.at))}</small></span>`).join("")}</div>` : `<p class="small muted" style="margin-top:4px">Personne pour l'instant.</p>`;
  return `<div class="card gym-card"><div class="row between"><h3>📍 À la salle</h3>${here.length ? `<span class="tag main">${here.length}</span>` : ""}</div>${list}
    <div class="gym-acts">${me ? `<button type="button" class="btn ghost sm" data-act="gymout">Je pars 👋</button>` : `<button type="button" class="btn primary sm" data-act="gymin">Je suis à la salle</button>`}<button type="button" class="btn ghost sm fp-btn" data-act="fpqr">🎫 Mon QR</button></div>
    ${availRow()}
    <div class="tool-row"><button type="button" data-act="chrono" data-t="0">⏱️ Chrono</button><button type="button" data-act="plates">🏋️ Disques</button>${duoOn() ? "" : `<button type="button" data-act="duo">🤝 Duo</button>`}</div></div>`;
}
function fpOpen() {
  // le QR change à chaque ouverture : on ouvre directement l'appli Fitness Park
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), android = /Android/.test(navigator.userAgent);
  const play = `https://play.google.com/store/apps/details?id=${FP_PKG}`;
  let hasOpen = false; try { hasOpen = !!(NATIVE && typeof NATIVE.openApp === "function"); } catch (e) {}
  if (hasOpen) { try { if (NATIVE.openApp(FP_PKG)) return; } catch (e) {} location.href = play; return; }
  if (ios) { location.href = FP_IOS; return; }
  if (android && NATIVE) {   // ancienne appli Android : elle ne sait pas ouvrir une autre appli
    openSheet(`<h3 id="sheet-h">🎫 Mettre à jour l'appli</h3><p class="small muted" style="margin-top:8px">Ton appli Android est trop ancienne pour ouvrir Fitness Park directement. Installe la nouvelle version une fois (tes données restent).</p>
      <div class="acts"><a class="btn primary" href="${esc(APP_SITE)}OnFaitQuoi.apk">Télécharger la nouvelle appli</a><a class="btn ghost" href="${play}">Ouvrir Fitness Park via le Play Store</a><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
    return;
  }
  if (android) { location.href = `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${FP_PKG};S.browser_fallback_url=${encodeURIComponent(play)};end`; return; }
  toast("Ouvre l'appli Fitness Park sur ton téléphone");
}

/* ---------- 🏆 Défi de la semaine ---------- */
let defi = null, defiAt = 0;
async function defiFetch(force) {
  if (!state.me || isPending() || (!force && Date.now() - defiAt < 60000)) return;
  defiAt = Date.now();
  try { const r = await fetch(DEFI_API + grpKey() + "?t=" + Date.now()); if (!r.ok) return; const j = await r.json(); const ch = JSON.stringify(j) !== JSON.stringify(defi); defi = j; if (ch && (tab !== "chat")) softRender(); } catch (e) {}
}
async function defiPost(body) {
  try {
    const r = await fetch(DEFI_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify(body) });
    if (r.status === 409) { toast("Déjà 3 défis cette semaine (ou ce n'est pas ton défi)"); return false; }
    if (r.status === 403) { toast("Seul celui qui a lancé le défi (ou le chef) peut le changer"); return false; }
    if (r.status === 400) { const j = await r.json().catch(() => ({})); toast(j.error === "cap" ? `${DEFI_MAX} max d'un coup` : j.error === "self" ? "Tu ne peux pas valider ton propre ajout 😉" : "Pas accepté"); return false; }
    if (!r.ok) throw new Error();
    defi = await r.json(); publish({ k: "defi" }); softRender(); return true;
  } catch (e) { toast("Pas réussi : vérifie ta connexion"); return false; }
}
// plusieurs défis par semaine (3 max) : chacun fait celui qu'il veut
let defiCur = null, defiNew = false;
const defiList = () => defi ? (Array.isArray(defi.defis) ? defi.defis : defi.defi ? [defi.defi] : []) : [];
const defiById = id => defiList().find(x => x.id === id) || (defi && defi.defi) || null;
function defiCard() {
  if (!state.me || state.me === "all" || isPending()) return "";
  if (!defi) { defiFetch(); return ""; }
  const L = defiList();
  if (!L.length) return defiOne(null);
  return L.map(defiOne).join("") + (L.length < 3 ? `<button type="button" class="btn ghost sm defi-more" data-act="defimore">＋ Proposer un autre défi (${L.length}/3)</button>` : "");
}
function defiOne(d) {
  if (!d) {
    const p = defi.prev && defi.prev.prog ? Object.entries(defi.prev.prog).sort((a, b) => b[1] - a[1])[0] : null;
    return `<div class="card defi"><div class="row between"><h3>🏆 Défi de la semaine</h3></div>
      ${p && member(p[0]) ? `<p class="xs muted" style="margin-top:4px">La semaine dernière (${esc(defi.prev.t)}) : 🥇 ${esc(member(p[0]).name)} avec ${fmtInt(p[1])} ${esc(defi.prev.unit)}</p>` : ""}
      <p class="small muted" style="margin-top:6px">Pas encore de défi cette semaine. Lance-en un pour toute l'équipe !</p>
      <button type="button" class="btn primary sm" style="margin-top:10px" data-act="defiset">Lancer un défi</button></div>`;
  }
  const rows = teamMembers().map(m => ({ m, n: (d.prog || {})[m.id] || 0 })).sort((a, b) => b.n - a.n);
  const mine = (d.prog || {})[state.me] || 0, unit = d.unit || "";
  if (d.team) {
    // défi « ensemble » : une seule barre pour tout le groupe, chacun voit sa part
    const tot = rows.reduce((a, x) => a + x.n, 0), pct = Math.min(100, tot / d.goal * 100);
    const steps2 = d.goal >= 1000 ? [50, 100, 250] : d.goal >= 200 ? [10, 25, 50] : [1, 5, 10];
    return `<div class="card defi"><div class="row between"><h3>🤝 ${esc(d.t)}</h3><button type="button" class="swap" data-act="defimenu" data-id="${esc(d.id || "")}" aria-label="Options du défi">⋯</button></div>
      <p class="xs muted" style="margin-top:2px">Défi d'équipe : ${fmtInt(d.goal)} ${esc(unit)} à tous ensemble avant dimanche soir${defiAutoEx(d) ? " · tes séries de séance comptent toutes seules : n'ajoute ici que ce que tu fais en dehors" : ""}</p>
      <div class="defi-team"><div class="row between"><b>${fmtInt(tot)} / ${fmtInt(d.goal)}</b><span class="small">${tot >= d.goal ? "🎉 Réussi !" : Math.round(pct) + " %"}</span></div><div class="defi-bar big">${rows.filter(x => x.n).map(x => `<i style="width:${(x.n / Math.max(d.goal, tot) * 100).toFixed(2)}%;background:${esc(x.m.color || "var(--lime)")}" title="${esc(x.m.name)} ${x.n}"></i>`).join("")}</div>
      <div class="defi-parts">${rows.filter(x => x.n).map(x => `<span><i style="background:${esc(x.m.color || "var(--lime)")}"></i>${esc(x.m.id === state.me ? "Toi" : x.m.name)} ${fmtInt(x.n)}</span>`).join("") || `<span class="xs muted">Personne n'a encore commencé</span>`}</div></div>
      <div class="defi-add"><span class="small">J'ajoute :</span>${steps2.map(s => `<button type="button" class="chip-btn" data-act="defiadd" data-id="${esc(d.id || "")}" data-v="${s}">+${s}</button>`).join("")}<button type="button" class="chip-btn" data-act="defiother" data-id="${esc(d.id || "")}">Autre…</button><button type="button" class="chip-btn" data-act="deficorr" data-id="${esc(d.id || "")}">✎ Corriger</button></div>${defiExtra(d)}</div>`;
  }
  const steps = d.goal >= 1000 ? [50, 100, 250] : d.goal >= 200 ? [10, 25, 50] : [1, 5, 10];
  return `<div class="card defi"><div class="row between"><h3>🏆 ${esc(d.t)}</h3><button type="button" class="swap" data-act="defimenu" data-id="${esc(d.id || "")}" aria-label="Options du défi">⋯</button></div>
    <p class="xs muted" style="margin-top:2px">Objectif : ${fmtInt(d.goal)} ${esc(unit)} chacun avant dimanche soir · lancé par ${esc((member(d.by) || {}).name || "?")}</p>
    <div class="defi-rows">${rows.map((x, i) => `<div class="defi-r${x.m.id === state.me ? " me" : ""}"><span class="defi-rk">${x.n >= d.goal ? "✅" : i === 0 && x.n ? "🥇" : i === 1 && x.n ? "🥈" : i === 2 && x.n ? "🥉" : ""}</span><span data-act="prof" data-id="${esc(x.m.id)}" role="button">${avatar(x.m)}</span><div class="defi-mid"><div class="row between"><b>${esc(x.m.name)}</b><small>${fmtInt(x.n)} / ${fmtInt(d.goal)}</small></div><div class="defi-bar"><i style="width:${Math.min(100, x.n / d.goal * 100).toFixed(1)}%;background:${esc(x.m.color || "var(--lime)")}"></i></div></div></div>`).join("")}</div>
    <div class="defi-add"><span class="small">J'ajoute :</span>${steps.map(s => `<button type="button" class="chip-btn" data-act="defiadd" data-id="${esc(d.id || "")}" data-v="${s}">+${s}</button>`).join("")}<button type="button" class="chip-btn" data-act="defiother" data-id="${esc(d.id || "")}">Autre…</button><button type="button" class="chip-btn" data-act="deficorr" data-id="${esc(d.id || "")}">✎ Corriger</button></div>${defiExtra(d)}
    ${mine ? `<p class="xs muted" style="margin-top:6px">Toi : ${fmtInt(mine)} ${esc(unit)}${mine >= d.goal ? " — défi réussi 🎉" : ` — encore ${fmtInt(d.goal - mine)}`}</p>` : ""}</div>`;
}
// le segment « chacun / ensemble » de la fiche du défi
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("#df-mode [data-dm]"); if (!b) return; const seg = b.parentElement; seg.dataset.v = b.dataset.dm; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); });
// quels exercices comptent tout seuls pour le défi (d'après l'unité)
function defiAutoEx(d) {
  return null; // désactivé (v62) : chacun ajoute ses scores à la main
  const u = String((d && (d.unit + " " + d.t)) || "").toLowerCase();
  const fam = /traction/.test(u) ? /traction|chin/ : /pompe/.test(u) ? /pompe/ : /squat/.test(u) ? /squat/ : /dip/.test(u) ? /dip/ : /gainage|seconde/.test(u) ? /gainage|planche|plank/ : /s[ée]ance/.test(u) ? "sess" : null;
  return fam;
}
function defiFromLogs(made) { defiList().forEach(d => defiFromLogs1(d, made)); }
function defiFromLogs1(d, made) {
  if (!d || !made || !made.length) return;
  const fam = defiAutoEx(d); if (!fam) return;
  let n = 0;
  if (fam === "sess") n = made.some(l => l.entries && l.entries[state.me]) ? 1 : 0;
  else for (const l of made) for (const [id, ss] of Object.entries((l.entries || {})[state.me] || {})) { const E = EX[id]; if (!E || !(fam.test(id) || fam.test(E.n.toLowerCase()))) continue; for (const s of ss) n += Math.round(num(s.reps) || 0); }
  if (n > 0) { state.defiAuto = Object.assign({}, state.defiAuto || {}, { [d.id || "d0"]: Date.now() }); save(true); }
  if (n > 0) defiPost({ add: n, id: d.id || undefined }).then(ok => ok && toast(`🏆 +${fmtInt(n)} ${d.unit || ""} ajoutés au défi tout seuls`));
}
function defiSheet(d) {
  const ex = [["Pompes", 300, "pompes"], ["Tractions", 100, "tractions"], ["Gainage", 600, "secondes"], ["Squats", 500, "squats"], ["Séances", 4, "séances"], ["Pas", 70000, "pas"]];
  return `<p class="eyebrow">Défi de la semaine</p><h3 id="sheet-h" style="margin-top:6px">🏆 ${d ? "Modifier le défi" : "Lancer un défi"}</h3>
    <div class="defi-ideas">${ex.map(([t, g, u]) => `<button type="button" class="chip-btn" data-act="defiidea" data-t="${esc(t)}" data-g="${g}" data-u="${esc(u)}">${esc(t)} · ${fmtInt(g)}</button>`).join("")}</div>
    <label class="lbl" for="df-t" style="margin-top:12px">Le défi</label><input class="input" id="df-t" maxlength="60" placeholder="Ex. 300 pompes" value="${esc(d ? d.t : "")}">
    <div class="grid2" style="margin-top:10px"><div><label class="lbl" for="df-g">Objectif (chacun)</label><input class="input" id="df-g" inputmode="numeric" placeholder="300" value="${d ? d.goal : ""}"></div><div><label class="lbl" for="df-u">Unité</label><input class="input" id="df-u" maxlength="20" placeholder="pompes" value="${esc(d ? d.unit : "")}"></div></div>
    <div class="seg" id="df-mode" style="margin-top:12px" data-v="${d && d.team ? "team" : "solo"}"><button type="button" aria-pressed="${!(d && d.team)}" data-dm="solo">Chacun son score</button><button type="button" aria-pressed="${!!(d && d.team)}" data-dm="team">🤝 Tous ensemble</button></div>
    <p class="xs muted" style="margin-top:8px">« Tous ensemble » : on additionne ce que chacun fait, une seule barre pour le groupe. Chacun ajoute ce qu'il fait avec le bouton +. Ça repart à zéro lundi.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="defigo">${d ? "Enregistrer" : "Lancer le défi"}</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
async function defiAdd(n, id) {
  if (n > 0 && !defiCheckN(n)) return;
  const d = defiById(id), auto = d && defiAutoEx(d), last = (state.defiAuto || {})[d && d.id];
  if (auto && last && Date.now() - last < 6 * 36e5) {
    const ok = await ask(`Tes ${esc(d.unit || "")} de ta séance sont déjà comptées toutes seules. Tu en as fait ${n} de plus, en dehors de la séance ?`, [{ label: `Oui, j'ajoute ${n}`, value: true, cls: "primary" }, { label: "Non, annuler", value: false }]);
    if (!ok) return;
  }
  vib(10); const ok = await defiPost({ add: n, id: id || undefined }); if (ok) toast(n > DEFI_VALID ? `⏳ +${n} envoyé : un pote doit valider` : `+${n} ajouté 💪`); }
function defiOther(id) {
  defiCur = id || null;
  openSheet(`<h3 id="sheet-h">Combien tu ajoutes ?</h3><div class="field" style="margin-top:12px"><input id="df-n" inputmode="numeric" placeholder="Ex. 35"><span>${esc((defiById(id) || {}).unit || "")}</span></div><p class="xs muted" style="margin-top:6px">Mets un nombre négatif (ex. -10) pour corriger une erreur.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="defiaddn">Ajouter</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
  setTimeout(() => { const i = document.getElementById("df-n"); i && i.focus(); }, 60);
}

/* ---------- actions ---------- */
function toolsAct(act, b) {
  if (chronoAct(act, b) || photoAct(act) || profAct(act, b) || socialAct(act, b)) return true;
  if (act === "plates") { openSheet(platesSheet(+b.dataset.kg || 0)); setTimeout(() => { const i = document.getElementById("pl-kg"); if (i && !i.value) i.focus(); }, 60); return true; }
  if (act === "plbar") { plBar = +b.dataset.v; document.querySelectorAll('[data-act="plbar"]').forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.v === plBar))); platesUpd(); return true; }
  if (act === "gymin") { gymArrive(); return true; }
  if (act === "gymout") { gymLeave(); return true; }
  if (act === "fpqr") { if (!iAmHere()) gymSet(true); fpOpen(); return true; }
  if (act === "defiset") { defiCur = null; defiNew = false; openSheet(defiSheet(null)); return true; }
  if (act === "defimore") { defiCur = null; defiNew = true; openSheet(defiSheet(null)); return true; }
  if (act === "defiidea") { const t = document.getElementById("df-t"), g = document.getElementById("df-g"), u = document.getElementById("df-u"); if (t) t.value = `${b.dataset.g} ${b.dataset.u}`.replace(/^(\d+)/, m => fmtInt(+m)); if (g) g.value = b.dataset.g; if (u) u.value = b.dataset.u; return true; }
  if (act === "defigo") {
    const t = (document.getElementById("df-t") || {}).value || "", g = num((document.getElementById("df-g") || {}).value), u = (document.getElementById("df-u") || {}).value || "";
    if (t.trim().length < 2) { toast("Écris le défi"); return true; } if (!(g > 0)) { toast("Mets un objectif"); return true; }
    const mode = (document.getElementById("df-mode") || {}).dataset; defiPost({ set: { t: t.trim(), goal: g, unit: u.trim(), team: !!(mode && mode.v === "team"), id: defiNew ? undefined : defiCur || undefined, add: defiNew || undefined } }).then(ok => { if (ok) { closeSheet(null); toast("🏆 Défi lancé !"); hardRender(); } }); return true;
  }
  if (act === "defiadd") { defiAdd(+b.dataset.v, b.dataset.id); return true; }
  if (act === "deficorr") {
    const d = defiById(b.dataset.id); if (!d) return true;
    const cur = (d.prog || {})[state.me] || 0;
    askText(`Ton vrai total pour « ${d.t} » (aujourd'hui : ${cur})`, "ex. 32", String(cur)).then(v => {
      if (v === null || v === undefined || String(v).trim() === "") return;
      const n = Math.round(num(v)); if (!(n >= 0) || n > 100000) { toast("Écris un nombre"); return; }
      if (n === cur) return;
      defiPost({ add: n - cur, id: d.id || undefined }).then(ok => ok && toast(`✓ Ton score est maintenant ${n}`));
    });
    return true;
  }
  if (act === "defiother") { defiOther(b.dataset.id); return true; }
  if (act === "defiaddn") { const n = Math.round(num((document.getElementById("df-n") || {}).value) || 0); if (!n) { toast("Tape un nombre"); return true; } closeSheet(null); defiAdd(n, defiCur); return true; }
  if (act === "defimenu") {
    defiCur = b.dataset.id || null;
    const d = defiById(defiCur), can = d && (d.by === state.me || isLeader());
    openSheet(`<h3 id="sheet-h">🏆 ${esc(d ? d.t : "Défi")}</h3><div class="att-opts" style="margin-top:10px">${can ? `<button type="button" class="att-opt" data-act="defiedit"><span>✏️</span><b>Modifier le défi</b></button><button type="button" class="att-opt danger" data-act="defidel"><span>🗑️</span><b>Arrêter le défi</b></button>` : `<p class="small muted">Seul ${esc((member(d && d.by) || {}).name || "celui qui l'a lancé")} ou le chef peut le modifier.</p>`}</div><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
    return true;
  }
  if (act === "defiedit") { defiNew = false; openSheet(defiSheet(defiById(defiCur))); return true; }
  if (act === "defidel") { closeSheet(null); defiPost({ del: true, id: defiCur || undefined }).then(ok => ok && toast("Défi arrêté")); return true; }
  return false;
}

/* ---------- 📷 Photo de profil ---------- */
let phCrop = null;
document.addEventListener("change", e => { if (e.target && e.target.id === "ph-file") { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) phOpen(f); } });
function phOpen(file, kind) {
  const url = URL.createObjectURL(file), img = new Image(), ban = kind === "banner";
  img.onload = () => {
    phCrop = { url, img, w: img.naturalWidth, h: img.naturalHeight, z: 1, x: 0, y: 0, ban };
    openSheet(`<h3 id="sheet-h">${ban ? "🖼️ Ta bannière" : "📷 Ta photo de profil"}</h3><p class="small muted" style="margin-top:4px">Fais glisser pour cadrer${ban ? "" : " ton visage"}, zoome avec le curseur ou avec deux doigts.</p>
      <div class="ph-crop${ban ? " ban" : ""}" id="ph-crop"><img id="ph-img" src="${url}" alt=""></div>
      <label class="ph-zoom">🔍 <input type="range" id="ph-z" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></label>
      <div class="acts"><button type="button" class="btn primary" data-act="phsave">Utiliser cette photo</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
    setTimeout(phBind, 30);
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast("Impossible de lire cette photo"); };
  img.src = url;
}
function phBox() { const b = document.getElementById("ph-crop"); return b ? { w: b.clientWidth, h: b.clientHeight } : { w: 280, h: 280 }; }
function phDraw() {
  const c = phCrop, el = document.getElementById("ph-img"); if (!c || !el) return;
  const B = phBox(), base = Math.max(B.w / c.w, B.h / c.h), sc = base * c.z, W = c.w * sc, H = c.h * sc;
  c.x = Math.max(-(W - B.w) / 2, Math.min((W - B.w) / 2, c.x)); c.y = Math.max(-(H - B.h) / 2, Math.min((H - B.h) / 2, c.y));
  el.style.width = W + "px"; el.style.height = H + "px"; el.style.transform = `translate(calc(-50% + ${c.x}px), calc(-50% + ${c.y}px))`;
}
function phBind() {
  const box = document.getElementById("ph-crop"), z = document.getElementById("ph-z"); if (!box) return;
  phDraw();
  let pts = new Map(), last = null, pinch = null;
  box.addEventListener("pointerdown", e => { box.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = { x: e.clientX, y: e.clientY }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: phCrop.z }; } });
  box.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId) || !phCrop) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; phCrop.z = Math.max(1, Math.min(4, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); if (z) z.value = phCrop.z; }
    else if (last) { phCrop.x += e.clientX - last.x; phCrop.y += e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; }
    phDraw();
  });
  const up = e => { pts.delete(e.pointerId); pinch = null; last = pts.size ? [...pts.values()][0] : null; };
  box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
  if (z) z.addEventListener("input", () => { phCrop.z = +z.value; phDraw(); });
}
async function phSave() {
  const c = phCrop; if (!c) return;
  const B = phBox(), base = Math.max(B.w / c.w, B.h / c.h), sc = base * c.z, W = c.w * sc, H = c.h * sc;
  // zone visible du cadre, ramenée en pixels de la photo d'origine
  const sx = ((W - B.w) / 2 - c.x) / sc, sy = ((H - B.h) / 2 - c.y) / sc, sw = B.w / sc, sh = B.h / sc;
  const cv = document.createElement("canvas"); cv.width = c.ban ? 1000 : 320; cv.height = c.ban ? Math.round(1000 * B.h / B.w) : 320;
  cv.getContext("2d").drawImage(c.img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  const blob = await new Promise(ok => cv.toBlob(ok, "image/jpeg", 0.85));
  const btn = document.querySelector('[data-act="phsave"]'); if (btn) { btn.disabled = true; btn.textContent = "Envoi…"; }
  try {
    const id = await uploadMedia(blob, "image/jpeg", () => {});
    if (c.ban) { URL.revokeObjectURL(c.url); phCrop = null; profTouch({ bannerImg: id, banPos: "", banZoom: 0 }); openSheet(profEditSheet()); toast("🖼️ Bannière mise à jour"); return; }
    const me = member(state.me); me.photo = id; me.upd = Date.now();
    URL.revokeObjectURL(c.url); phCrop = null; save(); schedulePush(500); publish({ k: "prof" });
    closeSheet(null); toast("📷 Photo de profil mise à jour"); softRender();
  } catch (e) { if (btn) { btn.disabled = false; btn.textContent = "Utiliser cette photo"; } toast("Pas envoyée : vérifie ta connexion"); }
}
function photoAct(act) {
  if (act === "phsave") { phSave(); return true; }
  if (act === "phrm") { const me = member(state.me); if (me) { me.photo = ""; me.upd = Date.now(); save(); schedulePush(500); publish({ k: "prof" }); toast("Photo retirée"); softRender(); } return true; }
  return false;
}
