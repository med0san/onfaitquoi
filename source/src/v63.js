/* =================================================================
   v63 : anti-triche des défis, stories, bannière cadrée, programme
   débutant, salle contre sans salle, alerte repos, arrivée auto
   ================================================================= */

/* ---------- 🛡️ Défis : plafond, validation par le groupe, historique, preuve ---------- */
const DEFI_MAX = 100, DEFI_VALID = 50;
function defiExtra(d) {
  if (!d) return "";
  const pend = (d.pend || []).filter(q => member(q.mid)), hist = d.hist || [];
  const row = q => { const m = member(q.mid), mine = q.mid === state.me, voted = (q.yes || []).includes(state.me) || (q.no || []).includes(state.me);
    return `<div class="dfp-r"><span>${avatar(m)}</span><div style="flex:1;min-width:0"><b>${esc(mine ? "Toi" : m.name)}</b> veut ajouter <b>${fmtInt(q.n)}</b>${q.proof ? ` · <button type="button" class="pc-link" data-act="dfproof" data-v="${esc(q.proof)}">🎥 voir la preuve</button>` : ""}<small class="muted" style="display:block">${esc(relTime(q.at))}${(q.no || []).length ? ` · ${q.no.length} ❌` : ""}</small></div>
      ${mine ? `<small class="muted">en attente</small>` : voted ? `<small class="muted">vote envoyé</small>` : `<button type="button" class="chip-btn" data-act="dfvote" data-id="${esc(d.id || "")}" data-v="${esc(q.pid)}" data-ok="1">✅</button><button type="button" class="chip-btn" data-act="dfvote" data-id="${esc(d.id || "")}" data-v="${esc(q.pid)}" data-ok="0">❌</button>`}</div>`; };
  return `${pend.length ? `<div class="dfp"><p class="lbl">⏳ À valider (plus de ${DEFI_VALID} d'un coup)</p>${pend.map(row).join("")}</div>` : ""}
    <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" class="chip-btn" data-act="dfwith" data-id="${esc(d.id || "")}">🎥 Ajouter avec une preuve</button>${hist.length ? `<button type="button" class="chip-btn" data-act="dfhist" data-id="${esc(d.id || "")}">📜 Historique (${hist.length})</button>` : ""}</div>
    <p class="xs muted" style="margin-top:6px">${DEFI_MAX} max d'un coup · au-delà de ${DEFI_VALID}, un pote doit valider ✅</p>`;
}
function defiCheckN(n) {
  if (n > DEFI_MAX) { toast(`${DEFI_MAX} max d'un coup : ajoute en plusieurs fois`); return false; }
  return true;
}
function defiHistSheet(d) {
  const h = (d.hist || []).slice().reverse();
  return `<p class="eyebrow">${esc(d.t)}</p><h3 id="sheet-h" style="margin-top:6px">📜 Qui a ajouté quoi</h3>
    <div class="dfh">${h.map(x => { const m = member(x.mid); return `<div class="dfh-r${x.refused ? " off" : ""}"><span>${m ? avatar(m) : ""}</span><div style="flex:1;min-width:0"><b>${esc(m ? m.name : x.mid)}</b> ${x.refused ? "❌ refusé" : (x.n > 0 ? "+" : "") + fmtInt(x.n)}${x.ok ? ` <small class="muted">· validé par ${esc(x.ok)}</small>` : ""}<small class="muted" style="display:block">${esc(relTime(x.at))}</small></div>${x.proof ? `<button type="button" class="chip-btn" data-act="dfproof" data-v="${esc(x.proof)}">🎥</button>` : ""}</div>`; }).join("") || `<p class="small muted">Rien pour l'instant.</p>`}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
function defiProofSheet(id) {
  return `<p class="eyebrow">Ajouter avec une preuve</p><h3 id="sheet-h" style="margin-top:6px">🎥 Montre que tu l'as fait</h3>
    <p class="small muted" style="margin-top:6px">Une vidéo (ou une photo) que le groupe pourra voir. Avec une preuve, les potes valident plus vite.</p>
    <label class="lbl" for="dfp-n" style="margin-top:12px">Combien ?</label><input class="input" id="dfp-n" inputmode="numeric" placeholder="Ex. 30">
    <label class="btn ghost" style="margin-top:10px;cursor:pointer;display:block;text-align:center">📹 Choisir la vidéo ou la photo<input type="file" id="dfp-file" accept="video/*,image/*" capture="environment" hidden></label>
    <p class="xs muted" id="dfp-st" style="margin-top:6px">Aucun fichier choisi</p>
    <div class="acts"><button type="button" class="btn primary" data-act="dfpgo" data-id="${esc(id || "")}">Envoyer</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
let dfpFile = null;
document.addEventListener("change", e => { if (e.target && e.target.id === "dfp-file") { dfpFile = e.target.files && e.target.files[0] || null; const s = document.getElementById("dfp-st"); if (s) s.textContent = dfpFile ? `✅ ${dfpFile.type.startsWith("video") ? "Vidéo" : "Photo"} prête (${(dfpFile.size / 1e6).toFixed(1)} Mo)` : "Aucun fichier choisi"; } });
async function defiProofGo(id) {
  const n = Math.round(num((document.getElementById("dfp-n") || {}).value) || 0);
  if (!n || n < 0) { toast("Tape un nombre"); return; }
  if (!defiCheckN(n)) return;
  if (!dfpFile) { toast("Choisis une vidéo ou une photo"); return; }
  if (dfpFile.size > 60e6) { toast("Vidéo trop lourde (60 Mo max) : filme plus court"); return; }
  const btn = document.querySelector('[data-act="dfpgo"]'); if (btn) { btn.disabled = true; btn.textContent = "Envoi…"; }
  try {
    let blob = dfpFile, type = dfpFile.type || "video/mp4";
    if (type.startsWith("image") && type !== "image/gif") { blob = (await shrinkImage(dfpFile, 1280)).blob; type = "image/jpeg"; }
    const mid = await uploadMedia(blob, type, p => { if (btn) btn.textContent = `Envoi… ${Math.round(p * 100)} %`; });
    proofKind[mid] = type.startsWith("video") ? "video" : "image"; state.proofKind = Object.assign({}, state.proofKind, { [mid]: proofKind[mid] }); save(true);
    closeSheet(null); dfpFile = null;
    const ok = await defiPost({ add: n, id: id || undefined, proof: mid });
    if (ok) toast(n > DEFI_VALID ? `⏳ +${n} envoyé : un pote doit valider` : `+${n} ajouté avec preuve 🎥`);
  } catch (e) { toast("Pas envoyé : vérifie ta connexion"); if (btn) { btn.disabled = false; btn.textContent = "Envoyer"; } }
}
const proofKind = {};
function proofOpen(id) {
  const k = proofKind[id] || (state.proofKind || {})[id];
  const src = mediaUrl(id);
  openSheet(`<p class="eyebrow">Preuve</p><h3 id="sheet-h" style="margin-top:6px">🎥 La preuve</h3>
    <div style="margin-top:10px;border-radius:14px;overflow:hidden;background:#000">${k === "image" ? `<img src="${esc(src)}" alt="Preuve" style="width:100%;display:block">` : `<video src="${esc(src)}" controls playsinline autoplay style="width:100%;display:block;max-height:60vh" onerror="this.outerHTML='<img src=&quot;${esc(src)}&quot; alt=&quot;Preuve&quot; style=&quot;width:100%;display:block&quot;>'"></video>`}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}

/* ---------- 📸 Stories : photos et vidéos qui restent 24 h ---------- */
let stories = null, storyAt = 0;
const STORY_API = () => OFQ_API + "story/" + grpKey();
async function storyFetch(force) {
  if (!isMe() || (!force && Date.now() - storyAt < 60000)) return;
  storyAt = Date.now();
  try { const r = await fetch(STORY_API() + "/" + encodeURIComponent(state.me), { headers: { "x-ofq-key": state.wkey || "" } }); if (r.ok) { const j = await r.json(); stories = j.list || []; if (j.befit !== undefined) befit = j.befit; const el = document.getElementById("st-row"); if (el) el.outerHTML = storyRow(); } } catch (e) {}
}
async function storyPost(body) {
  const r = await fetch(STORY_API() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify(body) });
  if (r.status === 409) throw Object.assign(new Error("full"), { full: true });
  if (!r.ok) throw new Error("story");
  const j = await r.json(); stories = j.list || []; if (j.befit !== undefined) befit = j.befit; return stories;
}
const storySeen = id => !!(state.storySeen || {})[id];
function storyByMember() {
  const by = {};
  for (const x of stories || []) if (member(x.mid)) (by[x.mid] = by[x.mid] || []).push(x);
  return by;
}
function storyRow() {
  if (!isMe()) return "";
  if (!stories) { storyFetch(true); return `<div class="st-row" id="st-row"></div>`; }
  const by = storyByMember(), ids = Object.keys(by).sort((a, b) => (a === state.me ? -1 : b === state.me ? 1 : 0) || (by[b].some(x => !storySeen(x.id)) - by[a].some(x => !storySeen(x.id))) || by[b].slice(-1)[0].at - by[a].slice(-1)[0].at);
  const me = meM();
  return `<div class="st-row" id="st-row">
    ${by[state.me] ? "" : `<label class="st-it add" aria-label="Ajouter une story"><span class="st-av">${avatar(me, true)}<i>＋</i></span><b>Ta story</b><input type="file" id="st-file" accept="image/*,video/*" hidden></label>`}
    ${ids.map(id => { const m = member(id), unseen = by[id].some(x => !storySeen(x.id)); return `<button type="button" class="st-it${unseen ? " new" : ""}" data-act="stopen" data-id="${esc(id)}"><span class="st-av">${avatar(m, true)}</span><b>${esc(id === state.me ? "Toi" : m.name)}</b></button>`; }).join("")}
    ${by[state.me] ? `<label class="st-it add" aria-label="Ajouter une story"><span class="st-av plus">＋</span><b>Ajouter</b><input type="file" id="st-file" accept="image/*,video/*" hidden></label>` : ""}
  </div>`;
}
document.addEventListener("change", e => { if (e.target && e.target.id === "st-file") { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) storyCompose(f); } });
let stDraft = null;
function storyCompose(f) {
  if (f.size > 60e6) { toast("Vidéo trop lourde (60 Mo max)"); return; }
  const video = (f.type || "").startsWith("video"), url = URL.createObjectURL(f);
  stDraft = { f, video, url };
  openSheet(`<p class="eyebrow">Nouvelle story</p><h3 id="sheet-h" style="margin-top:6px">📸 Ta story (24 h)</h3>
    <div class="st-prev">${video ? `<video src="${url}" playsinline autoplay muted loop></video>` : `<img src="${url}" alt="">`}</div>
    <input class="input" id="st-cap" maxlength="120" placeholder="Une légende ? (facultatif)" style="margin-top:10px">
    <div class="acts"><button type="button" class="btn primary" data-act="stsend">Publier pour le groupe</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
}
async function storySend() {
  const d = stDraft; if (!d) return;
  const btn = document.querySelector('[data-act="stsend"]'), cap = ((document.getElementById("st-cap") || {}).value || "").trim();
  if (btn) { btn.disabled = true; btn.textContent = "Envoi…"; }
  try {
    let blob = d.f, type = d.f.type || (d.video ? "video/mp4" : "image/jpeg"), w = 0, h = 0;
    if (!d.video && type !== "image/gif") { const r = await shrinkImage(d.f, 1440, .84); blob = r.blob; w = r.w; h = r.h; type = blob.type || "image/jpeg"; }
    if (!d.video && !w) { try { const i = await loadImg(d.url); w = i.naturalWidth; h = i.naturalHeight; } catch (e) {} }
    const id = await uploadMedia(blob, type, p => { if (btn) btn.textContent = `Envoi… ${Math.round(p * 100)} %`; });
    await storyPost({ add: { media: id, kind: d.video ? "video" : "image", cap, w, h } });
    closeSheet(null); URL.revokeObjectURL(d.url); stDraft = null; toast("📸 Story publiée pour 24 h");
    state.storyN = (state.storyN || 0) + 1; if (d.sess) state.sessStory = todayKey(); save(true); profTouch({ storyN: state.storyN }); try { checkTrophies(state.me); } catch (e) {} softRender();
  } catch (e) { toast(e.full ? "10 stories max en même temps" : "Pas envoyée : vérifie ta connexion"); if (btn) { btn.disabled = false; btn.textContent = "Publier pour le groupe"; } }
}
// lecteur plein écran
let stv = null;
function storyOpen(mid) {
  const by = storyByMember(), order = Object.keys(by).sort((a, b) => (a === mid ? -1 : b === mid ? 1 : 0));
  if (!by[mid]) return;
  const list = order.flatMap(id => by[id]);
  let i = list.findIndex(x => x.mid === mid && !storySeen(x.id)); if (i < 0) i = list.findIndex(x => x.mid === mid);
  stv = { list, i, t0: 0, raf: 0, paused: false };
  let el = document.getElementById("stv"); if (!el) { el = document.createElement("div"); el.id = "stv"; document.body.appendChild(el); }
  el.className = "on"; storyShow();
}
function storyClose() { if (!stv) return; cancelAnimationFrame(stv.raf); stv = null; const el = document.getElementById("stv"); if (el) { el.className = ""; el.innerHTML = ""; } const r = document.getElementById("st-row"); if (r) r.outerHTML = storyRow(); }
function storyShow() {
  const el = document.getElementById("stv"); if (!stv || !el) return;
  const x = stv.list[stv.i]; if (!x) { storyClose(); return; }
  const m = member(x.mid), mine = x.mid === state.me, peers = stv.list.filter(y => y.mid === x.mid), k = peers.indexOf(x), src = mediaUrl(x.media);
  state.storySeen = Object.assign({}, state.storySeen || {}, { [x.id]: 1 }); save(true);
  if (!mine && !(x.views || []).includes(state.me)) storyPost({ view: x.id }).catch(() => {});
  const rx = Object.entries(x.rx || {});
  el.innerHTML = `<div class="stv-bars">${peers.map((_, j) => `<i><b style="width:${j < k ? 100 : 0}%"></b></i>`).join("")}</div>
    <div class="stv-head"><span>${avatar(m)}</span><b>${esc(mine ? "Toi" : m.name)}</b><small>${esc(relTime(x.at))}${x.befit === "ontime" ? " · ⏱️ BeFit à l'heure" : x.befit === "late" ? " · BeFit en retard" : ""}</small><button type="button" class="stv-x" data-stv="close" aria-label="Fermer">✕</button></div>
    <div class="stv-media">${x.kind === "video" ? `<video id="stv-vid" src="${esc(src)}" playsinline autoplay onerror="this.outerHTML='<p class=&quot;stv-miss&quot;>Vidéo indisponible 😕</p>'"></video>` : `<img src="${esc(src)}" alt="" onerror="this.outerHTML='<p class=&quot;stv-miss&quot;>Photo indisponible 😕<br><small>elle n\'a pas fini d\'être envoyée</small></p>'">`}</div>
    <button type="button" class="stv-tap l" data-stv="prev" aria-label="Précédente"></button><button type="button" class="stv-tap r" data-stv="next" aria-label="Suivante"></button>
    ${x.cap ? `<p class="stv-cap">${esc(x.cap)}</p>` : ""}
    <div class="stv-foot">${mine ? `<span class="stv-views">👁️ ${(x.views || []).length ? (x.views || []).map(v => esc((member(v) || {}).name || "?")).join(", ") : "Pas encore vue"}${rx.length ? ` · ${rx.map(([v, e]) => e).join(" ")}` : ""}</span><button type="button" class="stv-del" data-stv="del">🗑️</button>`
      : ["💪", "🔥", "😂", "😮"].map(e => `<button type="button" class="stv-rx${(x.rx || {})[state.me] === e ? " on" : ""}" data-stv="rx" data-e="${e}">${e}</button>`).join("")}</div>`;
  cancelAnimationFrame(stv.raf);
  const bar = el.querySelectorAll(".stv-bars b")[k], vid = document.getElementById("stv-vid");
  let dur = 5000, start = performance.now(), held = 0, pauseAt = 0;
  if (vid) vid.addEventListener("loadedmetadata", () => { dur = Math.min(60, vid.duration || 15) * 1000; }, { once: true });
  const tick = now => {
    if (!stv) return;
    if (stv.paused) { if (!pauseAt) pauseAt = now; stv.raf = requestAnimationFrame(tick); return; }
    if (pauseAt) { held += now - pauseAt; pauseAt = 0; }
    const t = vid && vid.duration ? vid.currentTime * 1000 : now - start - held, p = Math.min(1, t / dur);
    if (bar) bar.style.width = (p * 100).toFixed(1) + "%";
    if (p >= 1 || (vid && vid.ended)) { storyStep(1); return; }
    stv.raf = requestAnimationFrame(tick);
  };
  stv.raf = requestAnimationFrame(tick);
}
function storyStep(d) { if (!stv) return; stv.i += d; if (stv.i < 0) stv.i = 0; if (stv.i >= stv.list.length) { storyClose(); return; } storyShow(); }
document.addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest("#stv [data-stv]"); if (!b || !stv) return;
  e.stopPropagation(); const a = b.dataset.stv, x = stv.list[stv.i];
  if (a === "close") storyClose();
  else if (a === "next") storyStep(1);
  else if (a === "prev") storyStep(-1);
  else if (a === "rx") { vib(10); x.rx = Object.assign({}, x.rx, { [state.me]: b.dataset.e }); b.parentElement.querySelectorAll(".stv-rx").forEach(y => y.classList.toggle("on", y === b)); storyPost({ rx: { id: x.id, e: b.dataset.e } }).catch(() => {}); toast(`${b.dataset.e} envoyé`); }
  else if (a === "del") { stv.paused = true; const ok = await ask("Supprimer cette story ?", [{ label: "Supprimer", value: true, cls: "danger" }, { label: "Annuler", value: false }]); if (!stv) return; stv.paused = false; if (!ok) return; try { await storyPost({ del: x.id }); stv.list.splice(stv.i, 1); toast("Story supprimée"); if (!stv.list.length || stv.i >= stv.list.length || stv.list[stv.i].mid !== state.me) storyClose(); else storyShow(); } catch (er) { toast("Pas supprimée"); } }
}, true);
document.addEventListener("pointerdown", e => { if (stv && e.target.closest && e.target.closest("#stv .stv-media, #stv .stv-tap")) stv.paused = true; });
document.addEventListener("pointerup", () => { if (stv) stv.paused = false; });
document.addEventListener("keydown", e => { if (!stv) return; if (e.key === "Escape") storyClose(); else if (e.key === "ArrowRight") storyStep(1); else if (e.key === "ArrowLeft") storyStep(-1); });
setInterval(() => { if (!document.hidden && isMe() && (tab === "equipe" || tab === "chat")) storyFetch(); }, 90000);

/* ---------- 🖼️ Bannière : cadrage (marche aussi avec les GIF) ---------- */
function banStyle(m) {
  if (!m || !bannerUrl(m)) return "";
  const p = m.banPos || "50% 50%", z = +m.banZoom || 0;
  return `;background-position:${esc(p)}${z > 1 ? `;background-size:${Math.round(z * 100)}% auto` : ""}`;
}
let banCrop = null;
function banCropSheet() {
  const m = member(state.me), url = bannerUrl(m); if (!url) return;
  const [px, py] = String(m.banPos || "50% 50%").split(" ").map(v => parseFloat(v));
  banCrop = { x: isNaN(px) ? 50 : px, y: isNaN(py) ? 50 : py, z: +m.banZoom || 1 };
  openSheet(`<h3 id="sheet-h">↕️ Cadrer ta bannière</h3><p class="small muted" style="margin-top:4px">Fais glisser l'image pour choisir ce qu'on voit, zoome avec le curseur.</p>
    <div class="ban-crop" id="ban-crop" style="background-image:url('${esc(url)}')"></div>
    <label class="ph-zoom">🔍 <input type="range" id="ban-z" min="1" max="3" step="0.01" value="${banCrop.z}" aria-label="Zoom"></label>
    <div class="acts"><button type="button" class="btn primary" data-act="bansave">Enregistrer</button><button type="button" class="btn ghost" data-act="profedit">Annuler</button></div>`);
  setTimeout(banBind, 30);
}
function banDraw() { const el = document.getElementById("ban-crop"); if (!el || !banCrop) return; el.style.backgroundPosition = `${banCrop.x.toFixed(1)}% ${banCrop.y.toFixed(1)}%`; el.style.backgroundSize = banCrop.z > 1 ? `${Math.round(banCrop.z * 100)}% auto` : "cover"; }
function banBind() {
  const el = document.getElementById("ban-crop"), z = document.getElementById("ban-z"); if (!el) return;
  banDraw(); let last = null;
  el.addEventListener("pointerdown", e => { el.setPointerCapture(e.pointerId); last = { x: e.clientX, y: e.clientY }; });
  el.addEventListener("pointermove", e => { if (!last || !banCrop) return; const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
    banCrop.x = Math.max(0, Math.min(100, banCrop.x - dx / el.clientWidth * 100 / Math.max(.4, banCrop.z - .6))); banCrop.y = Math.max(0, Math.min(100, banCrop.y - dy / el.clientHeight * 40 / banCrop.z)); banDraw(); });
  const up = () => { last = null; }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  if (z) z.addEventListener("input", () => { banCrop.z = +z.value; banDraw(); });
}
function banSave() { if (!banCrop) return; profTouch({ banPos: `${banCrop.x.toFixed(1)}% ${banCrop.y.toFixed(1)}%`, banZoom: +banCrop.z.toFixed(2) }); banCrop = null; openSheet(profEditSheet()); toast("🖼️ Bannière cadrée"); }

/* ---------- 🐣 Programme débutant (4 semaines, 3 séances par semaine) ---------- */
const BEG = {
  salle: { A: ["presse", "chest_press", "tirage_vert", "dev_machine", "leg_curl_assis", "gainage"], B: ["goblet", "dc_halt", "rowing_poulie", "elev_lat_halt", "curl_halt", "ext_tri_poulie"] },
  street: { A: ["squat_pdc", "pompes_incl", "rowing_table", "pont_fessier", "gainage"], B: ["fentes_pdc", "pompes", "tractions_neg", "pike", "releves_sol", "gainage_lat"] }
};
const BEG_WEEKS = ["2 séries de 12 · léger, apprends les gestes", "3 séries de 12 · même charge, mieux contrôlé", "3 séries de 10 · un peu plus lourd", "4 séries de 10 · tu tiens le rythme 💪"];
function begDone() { const s = state.beg; if (!s) return 0; return new Set(state.logs.filter(l => l.date >= s.from && l.entries && l.entries[state.me]).map(l => l.date)).size; }
function begCard() {
  if (!isMe() || state.begOff) return "";
  const total = new Set(state.logs.filter(l => l.entries && l.entries[state.me]).map(l => l.date)).size;
  if (!state.beg && total >= 10) return "";
  if (!state.beg) return `<div class="card beg"><div class="row between"><h3>🐣 Programme débutant</h3><button type="button" class="swap" data-act="begoff" aria-label="Masquer">✕</button></div>
    <p class="small muted" style="margin-top:4px">4 semaines, 3 séances par semaine, ${isStreet(meM()) ? "sans salle (maison ou street)" : "en salle"}. On te dit quoi faire à chaque fois.</p>
    <button type="button" class="btn primary sm" style="margin-top:10px" data-act="begstart">Commencer le programme</button></div>`;
  const n = begDone();
  if (n >= 12) return `<div class="card beg"><div class="row between"><h3>🎓 Programme débutant fini !</h3><button type="button" class="swap" data-act="begoff" aria-label="Masquer">✕</button></div><p class="small muted" style="margin-top:4px">12 séances en 4 semaines, bravo. Passe au programme sur 8 semaines dans Moi pour continuer.</p></div>`;
  const w = Math.min(3, Math.floor(n / 3)), which = n % 2 ? "B" : "A", ex = (BEG[isStreet(meM()) ? "street" : "salle"][which]).filter(id => EX[id]);
  return `<div class="card beg"><div class="row between"><h3>🐣 Débutant · semaine ${w + 1}/4</h3><span class="tag">${n}/12</span></div>
    <div class="beg-bar"><i style="width:${(n / 12 * 100).toFixed(0)}%"></i></div>
    <p class="small" style="margin-top:8px"><b>Séance ${which}</b> · ${esc(BEG_WEEKS[w])}</p>
    <p class="xs muted" style="margin-top:4px">${ex.map(id => esc(EX[id].n)).join(" · ")}</p>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary sm" data-act="beggo">Faire la séance ${which}</button><button type="button" class="btn ghost sm" data-act="begoff">Arrêter</button></div></div>`;
}
async function begGo() {
  const n = begDone(), which = n % 2 ? "B" : "A", ex = BEG[isStreet(meM()) ? "street" : "salle"][which].filter(id => EX[id]);
  if (!ex.length) return;
  if (!(await confirmDrop())) return;
  const c = { id: "c_beg" + which.toLowerCase(), name: `Débutant · séance ${which}`, ex };
  state.customSess = (state.customSess || []).filter(x => x.id !== c.id).concat(c);
  registerCustom([c], state.me); newDraft(c.id); save(true); schedulePush(800);
  go("seance"); window.scrollTo(0, 0); toast(`🐣 Séance ${which} : ${BEG_WEEKS[Math.min(3, Math.floor(n / 3))]}`);
}

/* ---------- 🏋️ vs 🌳 : salle contre sans salle ---------- */
function campCard() {
  if (!isMe()) return "";
  const wk = dKey(weekStartOf(new Date())), ms = teamMembers();
  const camp = st => { const l = ms.filter(m => isStreet(m) === st); return { l, n: l.reduce((a, m) => a + sessCount(m.id, wk), 0) }; };
  const a = camp(false), b = camp(true);
  if (!a.l.length || !b.l.length) return "";
  const av = c => c.n / c.l.length, pa = av(a), pb = av(b), tot = pa + pb || 1;
  return `<div class="card camp"><h3>🏋️ Salle contre 🌳 Sans salle</h3><p class="xs muted" style="margin-top:2px">Séances de la semaine, en moyenne par personne (c'est équitable même si un camp est plus grand)</p>
    <div class="camp-bar"><i style="width:${(pa / tot * 100).toFixed(1)}%"></i><b style="width:${(pb / tot * 100).toFixed(1)}%"></b></div>
    <div class="row between small" style="margin-top:6px"><span>🏋️ ${pa.toFixed(1).replace(".", ",")} · ${a.l.length} pers.</span><span>${pa === pb ? "Égalité 🤝" : (pa > pb ? "La salle mène" : "Les sans salle mènent")}</span><span>${pb.toFixed(1).replace(".", ",")} · ${b.l.length} pers. 🌳</span></div>
    <p class="xs muted" style="margin-top:6px">Ton camp : ${isStreet(meM()) ? "🌳 Sans salle" : "🏋️ Salle"}</p></div>`;
}
function weekStartOf(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

/* ---------- 😴 Alerte repos : le même muscle deux jours de suite ---------- */
function restCard() {
  if (!isMe()) return "";
  const y = dKey(addDays(new Date(), -1)), t = todayKey(), mus = d => { const s = new Set(); state.logs.filter(l => l.date === d && l.entries && l.entries[state.me]).forEach(l => Object.keys(l.entries[state.me]).forEach(id => { const E = EX[id]; if (E && E.m && !/abdo|gainage|cardio/i.test(E.m)) s.add(E.m.split(" / ")[0]); })); return s; };
  const yest = mus(y); if (!yest.size || mus(t).size) return "";
  return `<div class="card rest-al"><h3>😴 Laisse récupérer</h3><p class="small muted" style="margin-top:4px">Hier tu as travaillé : <b>${[...yest].map(esc).join(", ")}</b>. Un muscle grandit pendant le repos : attends 48 h avant de les refaire, prends autre chose aujourd'hui.</p></div>`;
}

/* ---------- 📍 Arrivée automatique à la salle (idée d'IPPO) ---------- */
function autoGymCard() {
  if (!isMe() || NATIVE) return "";
  const a = state.autoGym;
  return `<div class="card"><div class="row between"><div><h3>📍 Arrivée automatique</h3><p class="small muted" style="margin-top:4px">${a ? "Quand tu ouvres l'appli à ta salle, l'équipe voit tout de suite que tu y es." : "Enregistre ta salle une fois (en y étant) : ensuite, l'appli voit toute seule que tu es arrivé."}</p></div></div>
    <div class="row" style="gap:8px;margin-top:10px">${a ? `<button type="button" class="btn ghost sm" data-act="autogymset">📍 Je suis à ma salle : la mettre à jour</button><button type="button" class="btn ghost sm" data-act="autogymoff">Couper</button>` : `<button type="button" class="btn primary sm" data-act="autogymset">📍 Je suis à ma salle : l'enregistrer</button>`}</div></div>`;
}
function geoOnce() { return new Promise((ok, ko) => { if (!navigator.geolocation) { ko(new Error("geo")); return; } navigator.geolocation.getCurrentPosition(p => ok(p.coords), ko, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }); }); }
function geoDist(a, b) { const R = 6371e3, r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon), s = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); }
async function autoGymSet() {
  try { const c = await geoOnce(); state.autoGym = { lat: c.latitude, lon: c.longitude }; save(true); toast("📍 Ta salle est enregistrée"); hardRender(); }
  catch (e) { toast("Autorise la localisation pour enregistrer ta salle"); }
}
async function autoGymCheck() {
  const a = state.autoGym; if (!isMe() || !a || NATIVE || document.hidden) return;
  if (typeof gymHere === "function" && gymHere().some(x => x.m.id === state.me)) return;
  if (state.autoGymDay === todayKey() + (new Date().getHours() < 14 ? "am" : "pm")) return;
  try { const c = await geoOnce(); if (geoDist(a, { lat: c.latitude, lon: c.longitude }) < 200) { state.autoGymDay = todayKey() + (new Date().getHours() < 14 ? "am" : "pm"); save(true); gymArrive(); } } catch (e) {}
}
setTimeout(autoGymCheck, 5000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(autoGymCheck, 1500); });


/* ---------- 👑 Panneau du chef : ce que seul le chef peut faire, sans code ---------- */
async function chefPost(body) {
  const r = await fetch(OFQ_API + "chef/" + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "err");
  return j;
}
function chefCard() {
  if (!isMe() || !isLeader()) return "";
  return `<div class="card chef"><div class="row between"><h3>👑 Panneau du chef</h3></div><p class="small muted" style="margin-top:4px">Défis, séances d'avant l'appli, annonces Discord, comptes reliés.</p>
    <button type="button" class="btn ghost sm" style="margin-top:10px" data-act="chefopen">Ouvrir</button></div>`;
}
let chefData = null;
async function chefOpen() {
  openSheet(`<h3 id="sheet-h">👑 Panneau du chef</h3><p class="small muted" style="margin-top:8px">Chargement…</p>`);
  try { chefData = await chefPost({ do: "status" }); if (defi === null) await defiFetch(); chefRender(); }
  catch (e) { openSheet(`<h3 id="sheet-h">👑 Panneau du chef</h3><p class="small muted" style="margin-top:8px">${e.message === "chef" ? "Réservé au chef du groupe." : "Pas de connexion, réessaie."}</p><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`); }
}
function chefRender() {
  const P = chefData.people || {}, ids = Object.keys(P).sort((a, b) => P[a].name.localeCompare(P[b].name)), ds = defiList();
  const sel = (id, extra) => `<select class="input" id="${id}">${ids.map(m => `<option value="${esc(m)}">${esc(P[m].name)}</option>`).join("")}${extra || ""}</select>`;
  openSheet(`<p class="eyebrow">Réservé au chef</p><h3 id="sheet-h" style="margin-top:6px">👑 Panneau du chef</h3>
    <p class="lbl" style="margin-top:14px">🏆 Remettre un score de défi à zéro</p>
    ${ds.length ? `<select class="input" id="ch-defi">${ds.map(d => `<option value="${esc(d.id || "d0")}">${esc(d.t)}</option>`).join("")}</select>${sel("ch-dm")}<button type="button" class="btn ghost sm" style="margin-top:6px" data-act="chefzero">Remettre à zéro</button>` : `<p class="xs muted">Aucun défi en cours.</p>`}
    <p class="lbl" style="margin-top:16px">📅 Séances d'avant l'appli</p>
    <p class="xs muted">Mets le total de passages (ex. sur l'appli Fitness Park). Les séances notées dans l'appli sont déduites toutes seules.</p>
    ${sel("ch-pm")}<input class="input" id="ch-pt" inputmode="numeric" placeholder="Total de passages (ex. 70)" style="margin-top:6px"><button type="button" class="btn ghost sm" style="margin-top:6px" data-act="chefpre">Enregistrer</button>
    <p class="lbl" style="margin-top:16px">📸 BeFit surprise</p><p class="xs muted">Tout le monde reçoit une notif et a 5 minutes pour poster sa photo.</p><button type="button" class="btn ghost sm" style="margin-top:6px" data-act="chefbefit">Lancer un BeFit maintenant</button>
    ${chefData.discord ? `<p class="lbl" style="margin-top:16px">📣 Annonce Discord (salon du groupe)</p>
    <textarea class="input" id="ch-say" rows="3" maxlength="1800" placeholder="Ton message, posté par le bot"></textarea>
    <label class="row small" style="gap:8px;margin-top:6px"><input type="checkbox" id="ch-every"> Notifier tout le serveur (@everyone)</label>
    <button type="button" class="btn ghost sm" style="margin-top:6px" data-act="chefsay">Poster</button>` : ""}
    <p class="lbl" style="margin-top:16px">👥 Le groupe</p>
    <div class="chef-l">${ids.map(m => { const p = P[m]; return `<div class="row between small" style="padding:6px 0;border-bottom:1px solid var(--line)"><span><b>${esc(p.name)}</b><small class="muted" style="display:block">${p.app} séance${p.app > 1 ? "s" : ""} dans l'appli${p.pre ? ` + ${p.pre} d'avant` : ""}</small></span><span>${p.discord ? "🎮 " + esc(p.discord) : `<small class="muted">Discord pas relié</small>`}</span></div>`; }).join("")}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}
async function chefDo(act) {
  const v = id => (document.getElementById(id) || {}).value || "";
  try {
    if (act === "chefzero") {
      const m = v("ch-dm"), nm = (chefData.people[m] || {}).name;
      if (!(await ask(`Remettre le score de ${nm} à zéro ?`, [{ label: "Oui, à zéro", value: true, cls: "danger" }, { label: "Annuler", value: false }]))) { chefRender(); return; }
      const r = await chefPost({ do: "defizero", id: v("ch-defi"), mid: m }); defi = null; await defiFetch(); toast(`${nm} remis à zéro (avait ${r.was})`); chefRender(); softRender();
    } else if (act === "chefpre") {
      const m = v("ch-pm"), t = Math.round(num(v("ch-pt"))); if (!(t >= 0) || !v("ch-pt")) { toast("Tape un nombre de passages"); return; }
      const r = await chefPost({ do: "setpre", mid: m, total: t }); chefData = await chefPost({ do: "status" }); toast(`✅ ${chefData.people[m].name} : ${r.app} dans l'appli + ${r.pre} d'avant`); chefRender();
    } else if (act === "chefbefit") {
      if (!(await ask("Lancer un BeFit maintenant pour tout le groupe ?", [{ label: "Lancer 📸", value: true }, { label: "Annuler", value: false }]))) { chefRender(); return; }
      await chefPost({ do: "befit" }); await storyFetch(true); toast("📸 BeFit lancé : 5 minutes !"); closeSheet(null); go("equipe");
    } else if (act === "chefsay") {
      const t = v("ch-say").trim(), every = (document.getElementById("ch-every") || {}).checked; if (!t) { toast("Écris le message"); return; }
      if (!(await ask(every ? "Poster ce message et notifier tout le serveur ?" : "Poster ce message sur Discord ?", [{ label: "Poster", value: true }, { label: "Annuler", value: false }]))) { chefRender(); return; }
      await chefPost({ do: "say", t, everyone: !!every }); toast("📣 Message posté sur Discord"); chefRender();
    }
  } catch (e) { toast(e.message === "none" ? "Pas de score à remettre pour lui" : e.message === "deja" ? "Un BeFit vient déjà d'être lancé" : "Pas fait : vérifie ta connexion"); }
}

/* ---------- actions ---------- */
function v63Act(act, b) {
  switch (act) {
    case "dfvote": defiPost({ vote: { pid: b.dataset.v, ok: b.dataset.ok === "1" }, id: b.dataset.id || undefined }).then(ok => ok && toast(b.dataset.ok === "1" ? "✅ Validé" : "❌ Refusé")); return true;
    case "dfhist": { const d = defiById(b.dataset.id); if (d) openSheet(defiHistSheet(d)); return true; }
    case "dfwith": dfpFile = null; openSheet(defiProofSheet(b.dataset.id)); return true;
    case "dfpgo": defiProofGo(b.dataset.id); return true;
    case "dfproof": proofOpen(b.dataset.v); return true;
    case "stopen": storyOpen(b.dataset.id); return true;
    case "stsend": storySend(); return true;
    case "bancrop": banCropSheet(); return true;
    case "bansave": banSave(); return true;
    case "begstart": state.beg = { from: todayKey() }; save(true); toast("🐣 C'est parti pour 4 semaines !"); softRender(); return true;
    case "beggo": begGo(); return true;
    case "begoff": state.begOff = true; state.beg = null; save(true); softRender(); return true;
    case "autogymset": autoGymSet(); return true;
    case "chefopen": chefOpen(); return true;
    case "chefzero": case "chefpre": case "chefsay": case "chefbefit": chefDo(act); return true;
    case "autogymoff": state.autoGym = null; save(true); toast("Arrivée automatique coupée"); hardRender(); return true;
  }
  return false;
}
