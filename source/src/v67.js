/* =================================================================
   v67 : idées piquées aux meilleures applis
   🔋 récupération muscle par muscle (Fitbod, JEFIT) + séance sur les muscles frais
   🏅 rangs de force Bronze → Légende (Gym Rank)
   📸 BeFit : à une heure surprise, 5 min pour poster sa photo (BeReal)
   🎬 vidéo animée de ton mois, à poster en story ou télécharger (Strava, Wrapped)
   ================================================================= */

/* ---------- 🔋 Récupération ---------- */
const BIG_MUS = new Set(["quads", "back", "chest", "hams", "glutes", "lower"]);
function recoveryOf(mid) {
  const now = Date.now(), fat = {};
  for (const l of state.logs) {
    if (!l.entries || !l.entries[mid]) continue;
    const h = (now - (l.ts || fromKey(l.date).getTime() + 18 * 36e5)) / 36e5; if (h < 0 || h > 120) continue;
    for (const [id, ss] of Object.entries(l.entries[mid])) {
      const E = EX[id]; if (!E || !E.m) continue;
      const parts = E.m.split(" / ");
      for (const [k, , re] of MUSC) parts.forEach((p, i) => { if (!re.test(p)) return; const life = BIG_MUS.has(k) ? 96 : 60, left = Math.max(0, 1 - h / life); fat[k] = (fat[k] || 0) + (ss || []).length * (i ? 7 : 13) * left; });
    }
  }
  const out = {}; for (const [k] of MUSC) out[k] = Math.max(0, Math.round(100 - Math.min(100, fat[k] || 0))); return out;
}
function recoveryCard() {
  if (!isMe()) return "";
  const r = recoveryOf(state.me), list = MUSC.map(([k, n]) => ({ k, n, v: r[k] }));
  if (list.every(x => x.v === 100) && !state.logs.some(l => l.entries && l.entries[state.me])) return "";
  const col = v => v >= 85 ? "#4ade80" : v >= 55 ? "#facc15" : "#f87171";
  const fresh = list.filter(x => x.v >= 85).length;
  const tired = list.slice().sort((a, b) => a.v - b.v).filter(x => x.v < 85).slice(0, 3);
  return `<details class="card recov"${state.recovOpen ? " open" : ""}><summary><div class="row between"><h3>🔋 Récupération</h3><span class="tag">${fresh}/${list.length} frais</span></div>
    <div class="recov-sum">${tired.length ? tired.map(x => `<span style="border-color:${col(x.v)}">${esc(x.n)} ${x.v} %</span>`).join("") : `<span style="border-color:#4ade80">Tout est reposé 💪</span>`}<small class="muted">détail ⌄</small></div></summary>
    <p class="xs muted" style="margin-top:8px">Calculé avec tes séances des 5 derniers jours : vert = prêt, rouge = laisse reposer</p>
    <div class="recov-g">${list.sort((a, b) => a.v - b.v).map(x => `<div><span>${esc(x.n)}</span><i><b style="width:${x.v}%;background:${col(x.v)}"></b></i><small>${x.v} %</small></div>`).join("")}</div>
    <button type="button" class="btn primary sm" style="margin-top:10px;width:100%" data-act="freshgo">⚡ Séance sur mes muscles frais</button></details>`;
}
function freshGo() {
  const r = recoveryOf(state.me), street = isStreet(meM()), wk = muscleSets(state.me, wkMon());
  const okM = id => { const E = EX[id]; if (!E || !E.m || /cardio/i.test(E.m)) return false; const p = E.m.split(" / ")[0]; const m = MUSC.find(([, , re]) => re.test(p)); return m && r[m[0]] >= 80 ? m[0] : false; };
  const pool = Object.keys(street ? SEX : EX).filter(id => EX[id] && (street ? (SEX[id].min || 0) <= 12 : !SEX[id]));
  const by = {}; pool.forEach(id => { const k = okM(id); if (k) (by[k] = by[k] || []).push(id); });
  const groups = Object.keys(by).sort((a, b) => (wk[a] || 0) - (wk[b] || 0) || Math.random() - .5).slice(0, 5);
  if (groups.length < 2) { toast("Presque tout est encore fatigué : repos ou cardio léger aujourd'hui 😴"); return; }
  const ex = groups.map(k => by[k][Math.floor(Math.random() * by[k].length)]);
  confirmDrop().then(ok => { if (!ok) return;
    const c = { id: "c_fresh", name: "Muscles frais ⚡", ex };
    state.customSess = (state.customSess || []).filter(x => x.id !== c.id).concat(c);
    registerCustom([c], state.me); newDraft(c.id); save(true); schedulePush(800); go("seance"); window.scrollTo(0, 0);
    toast(`⚡ ${groups.map(k => MUSC.find(m => m[0] === k)[1]).join(", ")} : tout est reposé`); });
}

document.addEventListener("toggle", e => { if (e.target && e.target.classList && e.target.classList.contains("recov") && !!state.recovOpen !== e.target.open) { state.recovOpen = e.target.open; save(true); } }, true);
/* ---------- 🏅 Rangs de force ---------- */
const TIERS = [["🪨", "Fer"], ["🥉", "Bronze"], ["🥈", "Argent"], ["🥇", "Or"], ["💠", "Platine"], ["💎", "Diamant"], ["👑", "Légende"]];
const RANK_LIFTS = [
  { id: "dc_barre", n: "Développé couché", ratio: true, t: [.5, .75, 1, 1.25, 1.5, 1.75] },
  { id: "squat_barre", n: "Squat", ratio: true, t: [.6, .9, 1.2, 1.5, 1.9, 2.3] },
  { id: "sdt_roumain", n: "Soulevé de terre roumain", ratio: true, t: [.6, .9, 1.2, 1.5, 1.8, 2.2] },
  { id: "tractions_bw", n: "Tractions", ratio: false, t: [1, 4, 8, 12, 16, 22], u: "reps" },
  { id: "pompes", n: "Pompes", ratio: false, t: [10, 20, 30, 40, 55, 70], u: "reps" }
];
function liftBest(mid, id) {
  const E = EX[id]; if (!E) return null; let b = null;
  for (const l of state.logs) { const ss = l.entries && l.entries[mid] && l.entries[mid][id]; if (!ss) continue; for (const s of ss) { const v = E.k === "bw" ? (+s.reps || 0) : e1rm(s, E); if (v > 0 && (!b || v > b)) b = v; } }
  return b;
}
function rankOf(mid, L) {
  const b = liftBest(mid, L.id); if (!b) return null;
  const bw = +curWeight(member(mid) || {}) || 75, v = L.ratio ? b / bw : b;
  let t = 0; L.t.forEach((x, i) => { if (v >= x) t = i + 1; });
  const next = L.t[t], need = next == null ? null : L.ratio ? Math.ceil((next * bw - b) * 2) / 2 : Math.ceil(next - b);
  return { t, b, v, need, bw };
}
function ranksCard() {
  if (!isMe()) return "";
  const rows = RANK_LIFTS.map(L => ({ L, r: rankOf(state.me, L) })).filter(x => x.r);
  if (!rows.length) return "";
  return `<div class="card ranks"><div class="row between"><h3>🏅 Mes rangs de force</h3><button type="button" class="chip-btn" data-act="ranksall">Le groupe</button></div>
    <p class="xs muted" style="margin-top:2px">Ton max estimé${rows.some(x => x.L.ratio) ? ", rapporté à ton poids de corps (" + String(rows[0].r.bw).replace(".", ",") + " kg)" : ""}</p>
    ${rows.map(({ L, r }) => `<div class="rank-r"><span class="rank-ic">${TIERS[r.t][0]}</span><div style="flex:1;min-width:0"><b>${esc(L.n)}</b> · ${TIERS[r.t][1]}<small class="muted" style="display:block">${L.ratio ? `${Math.round(r.b)} kg estimés` : `${Math.round(r.b)} reps`}${r.need != null ? ` · encore ${L.ratio ? String(r.need).replace(".", ",") + " kg" : r.need + " reps"} pour ${TIERS[r.t + 1][0]} ${TIERS[r.t + 1][1]}` : " · rang maximum 🔥"}</small></div></div>`).join("")}</div>`;
}
function ranksAll() {
  const ms = teamMembers();
  openSheet(`<p class="eyebrow">Rangs de force</p><h3 id="sheet-h" style="margin-top:6px">🏅 Le groupe</h3>
    ${RANK_LIFTS.map(L => { const rows = ms.map(m => ({ m, r: rankOf(m.id, L) })).filter(x => x.r).sort((a, b) => b.r.v - a.r.v);
      return rows.length ? `<p class="lbl" style="margin-top:14px">${esc(L.n)}</p>${rows.map(x => `<div class="row between small" style="padding:4px 0"><span>${TIERS[x.r.t][0]} ${esc(x.m.id === state.me ? "Toi" : x.m.name)}</span><span class="muted">${TIERS[x.r.t][1]}</span></div>`).join("")}` : ""; }).join("") || `<p class="small muted" style="margin-top:8px">Pas encore de données.</p>`}
    <p class="xs muted" style="margin-top:12px">Fer → Bronze → Argent → Or → Platine → Diamant → Légende</p>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}

/* ---------- 📸 BeFit : l'heure surprise ---------- */
let befit = null;
const BEFIT_MIN = 5;
function befitLive() { return befit && befit.at && Date.now() - befit.at < BEFIT_MIN * 6e4 && befit.day === todayKey(); }
function befitCard() {
  if (!isMe() || !befit || befit.day !== todayKey()) return "";
  const mine = (stories || []).some(x => x.mid === state.me && x.befit);
  if (mine) return "";
  if (befitLive()) { const left = Math.max(0, BEFIT_MIN * 60 - Math.floor((Date.now() - befit.at) / 1000));
    return `<div class="card befit on"><h3>📸 C'est l'heure du BeFit !</h3><p class="befit-t" id="befit-t" data-end="${befit.at + BEFIT_MIN * 6e4}">${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</p>
      <p class="small" style="text-align:center">Montre au groupe ce que tu fais là, maintenant. Pas de pose, pas de filtre 😄</p>
      <label class="btn primary" style="display:flex;align-items:center;justify-content:center;margin-top:10px;cursor:pointer">📸 Prendre ma photo<input type="file" id="bf-file" accept="image/*" capture="user" hidden></label></div>`; }
  return `<div class="card befit"><div class="row between"><div><h3>📸 BeFit du jour</h3><p class="small muted" style="margin-top:4px">L'heure surprise était à ${new Date(befit.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}. Tu peux encore poster, mais en retard 😅</p></div></div>
    <label class="btn ghost sm" style="display:inline-block;margin-top:10px;cursor:pointer">📸 Poster en retard<input type="file" id="bf-file" accept="image/*" capture="user" hidden></label></div>`;
}
setInterval(() => { const t = document.getElementById("befit-t"); if (!t) return; const left = Math.max(0, Math.floor((+t.dataset.end - Date.now()) / 1000)); t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (!left) softRender(); }, 1000);
document.addEventListener("change", async e => {
  if (!e.target || e.target.id !== "bf-file") return;
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  toast("📸 Envoi du BeFit…");
  try { const sr = await shrinkImage(f, 1440, .84), id = await uploadMedia(sr.blob, sr.blob.type || "image/jpeg"); await storyPost({ add: { media: id, kind: "image", cap: befitLive() ? "📸 BeFit" : "📸 BeFit (en retard)", befit: 1 } });
    state.storyN = (state.storyN || 0) + 1; save(true); profTouch({ storyN: state.storyN }); toast(befitLive() ? "📸 BeFit posté à l'heure ⏱️" : "📸 BeFit posté (en retard)"); softRender(); }
  catch (er) { toast("Pas envoyé : vérifie ta connexion"); }
});

/* ---------- 🎬 Vidéo de ton mois (faite dans le téléphone) ---------- */
function vidStats(mid, ym) {
  const ls = state.logs.filter(l => l.entries && l.entries[mid] && l.date.startsWith(ym));
  let kg = 0, sets = 0; const exN = {};
  ls.forEach(l => Object.entries(l.entries[mid]).forEach(([id, ss]) => { (ss || []).forEach(s => { sets++; kg += (+s.kg || 0) * (+s.reps || 0); }); exN[id] = (exN[id] || 0) + (ss || []).length; }));
  const prs = ls.reduce((a, l) => a + (((l.prs || {})[mid]) || []).length, 0);
  const top = Object.entries(exN).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => [(EX[id] || {}).n || id, n]);
  return { n: new Set(ls.map(l => l.date)).size, kg: Math.round(kg), sets, prs, top };
}
// v88 : la première semaine du mois (ou sans séance ce mois-ci), c'est la vidéo du mois d'avant
function vidYm() {
  const d = new Date(), cur = todayKey().slice(0, 7), pv = dKey(new Date(d.getFullYear(), d.getMonth() - 1, 1)).slice(0, 7);
  return (d.getDate() <= 7 || !vidStats(state.me, cur).n) && vidStats(state.me, pv).n ? pv : cur;
}
function vidCard() {
  if (!isMe()) return "";
  const ym = vidYm(), s = vidStats(state.me, ym); if (!s.n) return "";
  return `<div class="card vidc"><div class="row between"><div><h3>🎬 La vidéo de ton mois${ym === todayKey().slice(0, 7) ? "" : ` (${MOIS_N[+ym.slice(5) - 1]})`}</h3><p class="small muted" style="margin-top:4px">Une vidéo animée de 10 s avec tes chiffres du mois, faite dans ton téléphone. À poster en story ou à télécharger.</p></div></div>
    <button type="button" class="btn primary sm" style="margin-top:10px" data-act="vidmake">Créer ma vidéo</button></div>`;
}
function easeOut(t) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3); }
function vidDraw(x, t, s, m, mois) {
  const W = 720, H = 1280;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b0b0c"); g.addColorStop(1, "#1a2b12"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // particules
  for (let i = 0; i < 26; i++) { const px = (i * 137 + t * 40 * (1 + i % 3)) % W, py = H - ((i * 211 + t * 90 * (1 + i % 4)) % H); x.fillStyle = `rgba(198,241,157,${.08 + (i % 5) * .03})`; x.beginPath(); x.arc(px, py, 3 + i % 4, 0, 7); x.fill(); }
  x.textAlign = "center"; x.fillStyle = "#c6f19d"; x.font = "700 30px system-ui, sans-serif"; x.fillText("ON FAIT QUOI ?", W / 2, 90);
  const scene = (a, b) => t >= a && t < b, k = (a, d = .6) => easeOut((t - a) / d);
  const big = (txt, y, sz, col, a) => { const e = k(a); x.save(); x.globalAlpha = e; x.translate(W / 2, y + (1 - e) * 60); x.scale(.7 + .3 * e, .7 + .3 * e); x.fillStyle = col || "#fff"; x.font = `800 ${sz}px system-ui, sans-serif`; x.fillText(txt, 0, 0); x.restore(); };
  if (scene(0, 2)) { big(`${m.name}`, 520, 84, "#fff", .1); big(`Mon mois de ${mois}`, 620, 52, "#c6f19d", .5); big("💪", 800, 140, "#fff", .9); }
  else if (scene(2, 4)) { const n = Math.round(s.n * easeOut((t - 2.2) / 1.2)); big("J'ai fait", 470, 54, "#d4d4d4", 2); big(String(n), 650, 220, "#c6f19d", 2.1); big(`séance${s.n > 1 ? "s" : ""}`, 760, 60, "#fff", 2.3); }
  else if (scene(4, 6)) { const n = Math.round(s.kg * easeOut((t - 4.2) / 1.3)); big("J'ai soulevé", 470, 54, "#d4d4d4", 4); big(n >= 1000 ? (n / 1000).toFixed(1).replace(".", ",") + " t" : n + " kg", 640, 150, "#c6f19d", 4.1); const el = s.kg / 6000; big(el >= 1 ? `🐘 ${el.toFixed(1).replace(".", ",")} éléphant${el >= 2 ? "s" : ""}` : `🚗 ${(s.kg / 1200).toFixed(1).replace(".", ",")} voiture${s.kg >= 2400 ? "s" : ""}`, 780, 54, "#fff", 4.5); }
  else if (scene(6, 8)) { big("Mes exercices", 400, 56, "#d4d4d4", 6); s.top.forEach(([n, c], i) => big(`${["🥇", "🥈", "🥉"][i]} ${n.length > 20 ? n.slice(0, 19) + "…" : n}`, 540 + i * 110, 46, "#fff", 6.2 + i * .25)); if (!s.top.length) big("—", 600, 60, "#fff", 6.2); }
  else if (scene(8, 10)) { big(s.prs ? `🔥 ${s.prs} record${s.prs > 1 ? "s" : ""}` : `✅ ${s.sets} séries`, 560, 92, "#c6f19d", 8); big("Qui me suit le mois prochain ?", 700, 40, "#fff", 8.4); big("On fait quoi ? 💪", 1120, 44, "#c6f19d", 8.8); }
  // barre de progression
  x.fillStyle = "rgba(255,255,255,.15)"; x.fillRect(60, H - 60, W - 120, 6); x.fillStyle = "#c6f19d"; x.fillRect(60, H - 60, (W - 120) * Math.min(1, t / 10), 6);
}
function vidMime() { const c = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]; try { return c.find(v => window.MediaRecorder && MediaRecorder.isTypeSupported(v)) || ""; } catch (e) { return ""; } }
let vidOut = null;
async function vidMake() {
  const mime = vidMime(), c = document.createElement("canvas"); c.width = 720; c.height = 1280;
  if (!mime || !c.captureStream) { toast("Ton téléphone ne sait pas créer de vidéo ici 😕"); return; }
  const m = meM(), ym = vidYm(), s = vidStats(state.me, ym), mois = MOIS_N[+ym.slice(5) - 1];
  openSheet(`<p class="eyebrow">Ta vidéo</p><h3 id="sheet-h" style="margin-top:6px">🎬 Fabrication…</h3><div class="vid-prev" id="vid-prev"></div><p class="xs muted" style="text-align:center;margin-top:6px">10 secondes, ne quitte pas l'écran</p>`);
  const prev = document.getElementById("vid-prev"); c.style.width = "100%"; c.style.borderRadius = "14px"; if (prev) prev.appendChild(c);
  const x = c.getContext("2d"), st = c.captureStream(30), rec = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: 3e6 }), chunks = [];
  rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
  const done = new Promise(ok => rec.onstop = ok);
  rec.start(250); const t0 = performance.now();
  await new Promise(ok => { const f = () => { const t = (performance.now() - t0) / 1000; vidDraw(x, t, s, m, mois); if (t < 10.2) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
  rec.stop(); await done;
  const type = mime.split(";")[0], blob = new Blob(chunks, { type }), url = URL.createObjectURL(blob);
  vidOut = { blob, type, url, ext: type === "video/mp4" ? "mp4" : "webm" };
  openSheet(`<p class="eyebrow">Ta vidéo</p><h3 id="sheet-h" style="margin-top:6px">🎬 Ta vidéo du mois est prête</h3>
    <div class="vid-prev"><video src="${url}" controls playsinline autoplay loop muted style="width:100%;border-radius:14px"></video></div>
    <div class="acts"><button type="button" class="btn primary" data-act="vidstory">📸 La poster en story</button><button type="button" class="btn ghost" data-act="sharevid">📲 Insta, Snap, WhatsApp…</button><a class="btn ghost" href="${url}" download="ma-video-${ym}.${vidOut.ext}" style="text-align:center">⬇️ Télécharger</a><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}
async function vidStory() {
  if (!vidOut) return; const btn = document.querySelector('[data-act="vidstory"]'); if (btn) { btn.disabled = true; btn.textContent = "Envoi…"; }
  try { const id = await uploadMedia(vidOut.blob, vidOut.type, p => { if (btn) btn.textContent = `Envoi… ${Math.round(p * 100)} %`; }); await storyPost({ add: { media: id, kind: "video", cap: "🎬 Mon mois" } });
    state.storyN = (state.storyN || 0) + 1; save(true); profTouch({ storyN: state.storyN }); closeSheet(null); toast("🎬 Vidéo postée en story"); softRender(); }
  catch (e) { toast("Pas envoyée : vérifie ta connexion"); if (btn) { btn.disabled = false; btn.textContent = "📸 La poster en story"; } }
}

function v67Act(act, b) {
  switch (act) {
    case "freshgo": freshGo(); return true;
    case "ranksall": ranksAll(); return true;
    case "vidmake": vidMake(); return true;
    case "vidstory": vidStory(); return true;
  }
  return false;
}
