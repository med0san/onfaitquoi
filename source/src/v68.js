/* =================================================================
   v68 : les connexions
   ❤️ Santé (Apple Santé par Raccourcis, Health Connect par HC Webhook)
   📅 agenda Google / Apple / Outlook (abonnement iCal)
   💓 ceinture ou montre cardio en Bluetooth (Android, Chrome)
   📥 import Hevy / Strong · 📤 export CSV · 📲 partage vers Insta, Snap, WhatsApp
   🌦️ météo (Open-Meteo) · 🤖 compteur de reps avec les capteurs
   ================================================================= */

const randHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
async function apiAuth(path, body, method) {
  const r = await fetch(OFQ_API + path, { method: method || (body ? "POST" : "GET"), headers: Object.assign({ "x-ofq-key": state.wkey || "" }, body ? { "Content-Type": "application/json" } : {}), body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "err"); return j;
}
async function copyTxt(t, what) { try { await navigator.clipboard.writeText(t); toast(`📋 ${what || "Lien"} copié`); } catch (e) { try { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast(`📋 ${what || "Lien"} copié`); } catch (e2) { toast("Copie impossible : fais un appui long sur le lien"); } } }

/* ---------- ❤️ Santé ---------- */
let health = null, healthAt = 0;
const HEALTH_URL = () => `${OFQ_API}health/${grpKey()}/${encodeURIComponent(state.me)}?t=${state.healthTok || ""}`;
async function healthFetch(force) {
  if (!isMe() || (!force && Date.now() - healthAt < 45000)) return;
  healthAt = Date.now();
  try { health = await apiAuth(`health/${grpKey()}/${encodeURIComponent(state.me)}`); healthSyncWeight(); healthShareSteps(); }
  catch (e) { if (!health) health = { linked: false, days: {}, err: true }; }
  const el = document.getElementById("hl-card"); if (el) el.outerHTML = healthCard();
}
function healthDays(n) { const out = []; for (let i = n - 1; i >= 0; i--) { const d = dKey(addDays(new Date(), -i)); out.push([d, (health && health.days && health.days[d]) || {}]); } return out; }
function healthLast(f) { const ds = Object.keys((health && health.days) || {}).sort().reverse(); for (const d of ds) if (health.days[d][f] != null) return [d, health.days[d][f]]; return null; }
// le poids pesé par la balance connectée arrive tout seul dans Suivi
function healthSyncWeight() {
  const w = healthLast("weight"), m = meM(); if (!w || !m) return;
  const [d, kg] = w, last = (m.weights || []).slice(-1)[0];
  if (last && last.d >= d) return;
  m.weights = (m.weights || []).filter(x => x.d !== d).concat({ d, kg }).sort((a, b) => a.d < b.d ? -1 : 1);
  touch(m); profDirty(m); save(true); toast(`⚖️ Poids reçu de Santé : ${fmt(kg)} kg`);
}
function healthShareSteps() {
  if (!state.stepsShare) return;
  const wk = wkMon(), n = healthDays(7).filter(([d]) => d >= wk).reduce((a, [, v]) => a + (v.steps || 0), 0), cur = (meM() || {}).stepsWk;
  if (!cur || cur.wk !== wk || cur.n !== n) profTouch({ stepsWk: { wk, n } });
}
function healthCard() {
  if (!isMe()) return "";
  if (!health) { healthFetch(); return `<div class="card" id="hl-card"><h3>❤️ Santé</h3><p class="small muted" style="margin-top:4px">Chargement…</p></div>`; }
  if (!health.linked) return `<div class="card" id="hl-card"><h3>❤️ Santé et montre</h3>
    <p class="small muted" style="margin-top:4px">Reçois automatiquement tes pas, ton poids, ton sommeil et ton cardio depuis <b>Apple Santé</b> (iPhone, Apple Watch) ou <b>Health Connect</b> (Android : Samsung Health, Google Fit, Fitbit, Garmin…).</p>
    ${hcBlock("card")}<button type="button" class="btn ${hcStatus() === "need" || NATIVE ? "ghost" : "primary"} sm" style="margin-top:10px" data-act="hlon">${hcStatus() === "need" ? "Autre méthode (HC Webhook, iPhone)" : "Brancher ma santé"}</button></div>`;
  const days = healthDays(7), today = days[6][1], max = Math.max(1000, ...days.map(([, v]) => v.steps || 0)), w = healthLast("weight"), sl = healthLast("sleep"), rh = healthLast("rhr");
  const src = { iphone: "Apple Santé", android: "Health Connect", "android-app": "Santé Connect", app: "à la main" }[health.src] || "";
  return `<div class="card" id="hl-card"><div class="row between"><h3>❤️ Santé</h3><button type="button" class="chip-btn" data-act="hlguide">Réglages</button></div>
    <p class="xs muted" style="margin-top:2px">${health.at ? `Reçu ${esc(relTime(health.at))}${src ? " · " + src : ""}` : "Rien reçu pour l'instant : lance ton raccourci ou ton appli une fois"}</p>${hcNative() && hcStatus() !== "unsupported" ? hcBlock("card") : ""}
    ${(() => { const goal = state.stepGoal || 8000, p = Math.min(1, (today.steps || 0) / goal), streak = (() => { let n = 0; for (let i = days.length - 1; i >= 0; i--) { if ((days[i][1].steps || 0) >= goal) n++; else if (i < days.length - 1) break; } return n; })();
      return `<div class="hl-goal"><i style="width:${(p * 100).toFixed(0)}%"></i></div><div class="hl-gl"><span>${p >= 1 ? "🎉 Objectif atteint" : `encore ${fmtInt(goal - (today.steps || 0))} pas`}</span>${streak > 1 ? `<span>🔥 ${streak} j de suite</span>` : ""}<button type="button" data-act="hlgoal">🎯 ${fmtInt(goal)}</button></div>`; })()}
    <div class="hl-g"><div><b>${fmtInt(today.steps || 0)}</b><span>pas aujourd'hui</span></div><div><b>${sl ? fmt(sl[1]) + " h" : "—"}</b><span>sommeil</span></div><div><b>${rh ? rh[1] : "—"}</b><span>cardio repos</span></div><div><b>${w ? fmt(w[1]) : "—"}</b><span>kg</span></div></div>
    <div class="hl-bars">${days.map(([d, v]) => `<div><i style="height:${Math.round((v.steps || 0) / max * 100)}%"></i><small>${DAYS_FR[fromKey(d).getDay()].slice(0, 1)}</small></div>`).join("")}</div>
    ${(() => { const ex = Object.entries(health.days || {}).flatMap(([d, o]) => (o.ex || []).map(e => Object.assign({ d }, e))).sort((a, b) => (a.s < b.s ? 1 : -1)).slice(0, 3);
      const T = t => ({ running: "🏃 Course", walking: "🚶 Marche", biking: "🚴 Vélo", cycling: "🚴 Vélo", swimming: "🏊 Natation", hiking: "🥾 Rando", strength_training: "🏋️ Muscu", weightlifting: "🏋️ Muscu", football: "⚽ Foot", soccer: "⚽ Foot", basketball: "🏀 Basket", yoga: "🧘 Yoga" })[String(t || "").toLowerCase().replace(/^exercise_type_/, "")] || "🏅 " + String(t || "Activité").replace(/_/g, " ").toLowerCase();
      return ex.length ? `<p class="lbl" style="margin-top:12px">Activités reçues (Strava, Fit, montre…)</p>${ex.map(e => `<div class="row between small" style="padding:3px 0"><span>${esc(T(e.t))}</span><span class="muted">${e.km ? fmt(e.km) + " km · " : ""}${e.min} min · ${esc(DAYS_FR[fromKey(e.d).getDay()])}</span></div>`).join("")}` : ""; })()}
    <label class="row small" style="gap:8px;margin-top:10px"><input type="checkbox" data-act="hlshare"${state.stepsShare ? " checked" : ""}> Montrer mes pas de la semaine au groupe</label></div>`;
}
async function healthOn() {
  const t = randHex(16);
  try { await apiAuth(`health/${grpKey()}/${encodeURIComponent(state.me)}`, { settoken: t }); state.healthTok = t; save(true); health = null; healthGuide(); healthFetch(true); }
  catch (e) { toast("Pas de connexion, réessaie"); }
}
function healthGuide(tabSel) {
  const tab = tabSel || state.hlTab || "iphone", url = state.healthTok ? HEALTH_URL() : "";
  openSheet(`<p class="eyebrow">Connexion santé</p><h3 id="sheet-h" style="margin-top:6px">❤️ Brancher ta santé</h3>
    <div class="seg" style="margin-top:10px"><button type="button" data-act="hltab" data-v="iphone" aria-pressed="${tab === "iphone"}">🍎 iPhone</button><button type="button" data-act="hltab" data-v="android" aria-pressed="${tab === "android"}">🤖 Android</button></div>
    ${url ? `<p class="lbl" style="margin-top:12px">Ton lien perso (garde-le pour toi)</p><div class="hl-url">${esc(url)}</div><button type="button" class="btn ghost sm" style="margin-top:6px" data-act="hlcopy">📋 Copier le lien</button>`
      : `<p class="small muted" style="margin-top:12px">Pour revoir ton lien, il faut en créer un nouveau (l'ancien s'arrête).</p><button type="button" class="btn ghost sm" style="margin-top:6px" data-act="hlon">🔄 Créer un nouveau lien</button>`}
    ${tab === "iphone" ? `<ol class="hl-steps">
      <li>Ouvre l'appli <b>Raccourcis</b> › <b>＋</b> pour un nouveau raccourci, appelle-le « On fait quoi santé ».</li>
      <li>Ajoute <b>Rechercher des échantillons de santé</b> : type <b>Nombre de pas</b>, date de début <b>aujourd'hui</b>. Puis <b>Calculer des statistiques</b> › <b>Somme</b>.</li>
      <li>Ajoute encore <b>Rechercher des échantillons de santé</b> : type <b>Poids</b>, trié du plus récent, limite <b>1</b> (et si tu veux : <b>Fréquence cardiaque au repos</b>, <b>Sommeil</b>).</li>
      <li>Ajoute <b>Obtenir le contenu de l'URL</b> : colle ton lien, méthode <b>POST</b>, corps <b>JSON</b> avec les champs <b>steps</b> (la somme des pas), <b>weight</b> (le poids), et si tu les as <b>rhr</b>, <b>sleep</b> (heures), <b>kcal</b>.</li>
      <li>Lance-le une fois : l'appli doit afficher « ✅ données reçues ».</li>
      <li>Onglet <b>Automatisation</b> › <b>Heure de la journée</b> (ex. 21 h, tous les jours) › <b>Exécuter immédiatement</b> › ton raccourci. C'est fait, tout arrive seul chaque soir.</li></ol>`
    : `${hcBlock("guide")}<p class="lbl" style="margin-top:12px">${hcStatus() === "need" || hcStatus() === "ok" ? "Sinon, avec HC Webhook" : "Avec l'appli HC Webhook"}</p><ol class="hl-steps">
      <li><b>Google Fit</b> : sur l'accueil de Fit, touche <b>« Synchroniser Fit avec Santé Connect » › Commencer</b>. <b>Samsung Health</b> : Paramètres › Santé Connect. <b>Strava</b> : Vous › ⚙️ › Gérer les applis et appareils › Health Connect (tes courses arriveront aussi).</li>
      <li>Installe <b>HC Webhook</b> (« Health Connect Webhook »). Sur le Play Store elle peut être payante ; elle est gratuite via l'appli <b>Obtainium</b> (ajoute github.com/mcnaveen/health-connect-webhook).</li>
      <li>Autorise : <b>Pas, Poids, Sommeil, Fréquence cardiaque au repos, Calories actives, Exercice</b>.</li>
      <li>Ajoute un webhook : colle ton lien perso.</li>
      <li>Choisis une synchro automatique (toutes les heures, par exemple), puis <b>Synchroniser maintenant</b> pour tester.</li></ol>
      <p class="xs muted">L'appli Google Fit est en train d'être arrêtée par Google : Health Connect est la méthode qui marche maintenant.</p>`}
    <p class="lbl" style="margin-top:14px">Ou à la main</p>
    <div class="row" style="gap:6px"><input class="input" id="hl-st" inputmode="numeric" placeholder="Pas du jour"><input class="input" id="hl-sl" inputmode="decimal" placeholder="Sommeil (h)"></div>
    <div class="acts"><button type="button" class="btn primary" data-act="hlmanual">Enregistrer</button>${state.healthTok || (health && health.linked) ? `<button type="button" class="btn ghost" data-act="hloff">Débrancher</button>` : ""}<button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}
async function healthManual() {
  const st = num((document.getElementById("hl-st") || {}).value), sl = num((document.getElementById("hl-sl") || {}).value);
  if (!st && !sl) { toast("Tape tes pas ou ton sommeil"); return; }
  try { await apiAuth(`health/${grpKey()}/${encodeURIComponent(state.me)}`, { steps: st || undefined, sleep: sl || undefined }); toast("✅ Enregistré"); closeSheet(null); healthFetch(true); } catch (e) { toast("Pas de connexion"); }
}
async function healthOff() {
  if (!(await ask("Débrancher la santé ? Ton lien perso ne marchera plus.", [{ label: "Débrancher", value: true, cls: "danger" }, { label: "Annuler", value: false }]))) { healthGuide(); return; }
  try { await apiAuth(`health/${grpKey()}/${encodeURIComponent(state.me)}`, { settoken: "" }); state.healthTok = ""; save(true); health = null; try { if (hcNative()) NATIVE.healthStop(); } catch (e2) {} closeSheet(null); toast("Santé débranchée"); softRender(); } catch (e) { toast("Pas de connexion"); }
}
function stepsTeamCard() {
  if (!isMe()) return "";
  const wk = wkMon(), rows = teamMembers().map(m => ({ m, s: m.id === state.me && state.stepsShare && health ? { wk, n: healthDays(7).filter(([d]) => d >= wk).reduce((a, [, v]) => a + (v.steps || 0), 0) } : m.stepsWk })).filter(r => r.s && r.s.wk === wk && r.s.n > 0).sort((a, b) => b.s.n - a.s.n);
  if (rows.length < 2) return "";
  return `<div class="card"><h3>👟 Les pas de la semaine</h3><p class="xs muted" style="margin-top:2px">Pour ceux qui ont branché leur santé et choisi de les montrer</p>
    ${rows.slice(0, 6).map((r, i) => `<div class="row between small" style="padding:4px 0"><span>${["🥇", "🥈", "🥉"][i] || "▫️"} ${esc(r.m.id === state.me ? "Toi" : r.m.name)}</span><b>${fmtInt(r.s.n)}</b></div>`).join("")}</div>`;
}
setTimeout(() => { if (isMe() && (state.healthTok || state.stepsShare)) healthFetch(true); }, 7000);
// en revenant dans l'appli (après HC Webhook ou le raccourci), on recharge la santé
document.addEventListener("visibilitychange", () => { if (!document.hidden && isMe() && (state.healthTok || (health && health.linked))) setTimeout(() => healthFetch(), 800); });

/* ---------- 📅 Agenda ---------- */
async function icsMake() {
  try { const j = await apiAuth(`icstok/${grpKey()}/${encodeURIComponent(state.me)}`, {}); state.icsTok = j.t; save(true); icsSheet(); } catch (e) { toast("Pas de connexion, réessaie"); }
}
function icsUrl(potes) { return `${OFQ_API}ics/${grpKey()}/${encodeURIComponent(state.me)}.ics?t=${state.icsTok}${potes ? "&potes=1" : ""}`; }
function icsSheet() {
  if (!state.icsTok) { icsMake(); return; }
  const potes = !!state.icsPotes, https = icsUrl(potes), webcal = https.replace(/^https?:/, "webcal:");
  openSheet(`<p class="eyebrow">Agenda</p><h3 id="sheet-h" style="margin-top:6px">📅 Dans ton agenda</h3>
    <p class="small muted" style="margin-top:6px">Tes séances, les créneaux « Qui va à la salle ? », la fin des défis et les anniversaires du groupe arrivent dans ton agenda, et se mettent à jour tout seuls.</p>
    <label class="row small" style="gap:8px;margin-top:10px"><input type="checkbox" data-act="icspotes"${potes ? " checked" : ""}> Ajouter aussi les séances des potes</label>
    <div class="acts" style="flex-direction:column"><a class="btn primary" style="text-align:center;text-decoration:none" href="${esc(webcal)}">🍎 Agenda iPhone / Mac</a>
      <a class="btn ghost" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}">📆 Google Agenda</a>
      <a class="btn ghost" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(https)}&name=${encodeURIComponent("On fait quoi ?")}">📧 Outlook</a>
      <button type="button" class="btn ghost" data-act="icscopy">📋 Copier le lien</button><button type="button" class="btn ghost" data-close>Fermer</button></div>
    <p class="xs muted">Sur Android, Google Agenda ajoute l'abonnement depuis l'ordinateur (calendar.google.com) : colle le lien dans « Autres agendas › À partir de l'URL ».</p>`);
}
// une séance prévue : ajouter juste cet événement
function icsOne(title, date, hm, min) {
  const [h, m] = (hm || "18:00").split(":"), st = `${date.replace(/-/g, "")}T${h.padStart(2, "0")}${m}00`, en = `${date.replace(/-/g, "")}T${String(Math.min(23, +h + Math.floor((+m + (min || 90)) / 60))).padStart(2, "0")}${String((+m + (min || 90)) % 60).padStart(2, "0")}00`;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//On fait quoi//FR", "BEGIN:VEVENT", `UID:${uid()}@onfaitquoi`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`, `DTSTART;TZID=Europe/Paris:${st}`, `DTEND;TZID=Europe/Paris:${en}`, `SUMMARY:${title}`, "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:Séance dans 30 min 💪", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "seance.ics"; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
}

/* ---------- 💓 Cardio Bluetooth ---------- */
let hr = null;
const HR_OK = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
function hrMax() { const m = meM() || {}, age = +m.age || 30; return 220 - age; }
function hrZone(b) { const p = b / hrMax(); return p < .6 ? 1 : p < .7 ? 2 : p < .8 ? 3 : p < .9 ? 4 : 5; }
const HR_COL = ["", "#60a5fa", "#4ade80", "#facc15", "#fb923c", "#ef4444"];
async function hrConnect() {
  if (!HR_OK()) { toast("Le Bluetooth marche avec Chrome sur Android (pas sur iPhone)"); return; }
  try {
    const dev = await navigator.bluetooth.requestDevice({ filters: [{ services: ["heart_rate"] }] });
    const srv = await dev.gatt.connect(), svc = await srv.getPrimaryService("heart_rate"), ch = await svc.getCharacteristic("heart_rate_measurement");
    hr = { dev, ch, bpm: 0, name: dev.name || "Cardio" };
    ch.addEventListener("characteristicvaluechanged", e => { const v = e.target.value, f = v.getUint8(0), b = f & 1 ? v.getUint16(1, true) : v.getUint8(1); hrTick(b); });
    dev.addEventListener("gattserverdisconnected", () => { toast("💓 Cardio déconnecté"); hr = null; hrPill(); });
    await ch.startNotifications(); toast(`💓 ${hr.name} connecté`); hrPill();
  } catch (e) { if (e && e.name !== "NotFoundError") toast("Connexion impossible : la ceinture est allumée et proche ?"); }
}
function hrTick(b) {
  if (!hr || !(b > 25 && b < 240)) return;
  hr.bpm = b; const d = todayKey(), L = state.hrDay && state.hrDay.d === d ? state.hrDay : { d, max: 0, sum: 0, n: 0, z: [0, 0, 0, 0, 0, 0] };
  const now = Date.now(), dt = hr.last ? Math.min(5, (now - hr.last) / 1000) : 1; hr.last = now;
  L.max = Math.max(L.max, b); L.sum += b; L.n++; L.z[hrZone(b)] += dt; state.hrDay = L;
  if (L.n % 30 === 0) save(true);
  hrPill();
  if (L.n % 20 === 0 && typeof publish === "function") try { publish({ k: "hr", bpm: b }); } catch (e) {}
}
function hrPill() {
  let el = document.getElementById("hr-pill");
  if (!hr) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("button"); el.id = "hr-pill"; el.type = "button"; el.dataset.act = "hrsheet"; document.body.appendChild(el); }
  const z = hr.bpm ? hrZone(hr.bpm) : 0; el.style.borderColor = HR_COL[z] || "#555";
  el.innerHTML = `<span class="hr-heart">❤️</span><b>${hr.bpm || "--"}</b><small>${z ? "Z" + z : "bpm"}</small>`;
}
// pendant le repos : le cardio dit quand tu as récupéré (sous 65 % de ton max)
function hrLab() { if (!hr || !hr.bpm) return ""; const ok = hr.bpm <= Math.round(hrMax() * .65); if (ok && !hr.okSaid && timer && timer.end - Date.now() > 8000) { hr.okSaid = true; vib([20, 30, 20]); } if (!ok) hr.okSaid = false; return ` · ❤️ ${hr.bpm}${ok ? " récupéré ✅" : ""}`; }
function hrCard() {
  const L = state.hrDay; if (!isMe() || !L || L.d !== todayKey() || L.n < 20) return "";
  const tot = L.z.reduce((a, b) => a + b, 0) || 1, N = ["", "Échauffement", "Facile", "Aérobie", "Seuil", "Max"];
  return `<div class="card"><h3>💓 Ton cardio aujourd'hui</h3><p class="small" style="margin-top:4px">Moyenne <b>${Math.round(L.sum / L.n)}</b> bpm · max <b>${L.max}</b> bpm</p>
    <div class="hr-zones">${[1, 2, 3, 4, 5].map(z => `<i style="flex:${Math.max(.02, L.z[z] / tot)};background:${HR_COL[z]}" title="${N[z]}"></i>`).join("")}</div>
    <div class="row between xs muted" style="margin-top:4px">${[1, 2, 3, 4, 5].map(z => `<span>Z${z} ${Math.round(L.z[z] / 60)}′</span>`).join("")}</div></div>`;
}
function hrSheet() {
  openSheet(`<h3 id="sheet-h">💓 ${esc(hr ? hr.name : "Cardio")}</h3><p class="hr-big" style="color:${HR_COL[hr && hr.bpm ? hrZone(hr.bpm) : 0] || "#fff"}">${hr ? hr.bpm : "--"}<small> bpm</small></p>
    <p class="small muted" style="text-align:center">Zone ${hr && hr.bpm ? hrZone(hr.bpm) : "-"} · max estimé ${hrMax()} bpm${(meM() || {}).age ? "" : " (mets ton âge dans ton profil pour être précis)"}</p>
    <div class="acts"><button type="button" class="btn ghost" data-act="hroff">Déconnecter</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}

/* ---------- 📥 Import Hevy / Strong · 📤 export ---------- */
function csvParse(txt) {
  const first = txt.split(/\r?\n/)[0] || "", sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(f); f = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
}
const normEx = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const EX_MAP = [
  [/incline.*(bench|press).*dumbbell|dumbbell.*incline/, "dci_halt"], [/incline.*smith/, "dci_smith"], [/incline.*(machine|chest press)/, "dci_machine"],
  [/bench press.*dumbbell|dumbbell bench/, "dc_halt"], [/bench press.*smith|smith.*bench/, "dc_smith"], [/bench press/, "dc_barre"], [/chest press/, "chest_press"],
  [/pec deck|butterfly|chest fly.*machine/, "pec_deck"], [/cable (fly|crossover)|crossover/, "ecarte_poulie"],
  [/triceps dip|^dips?\b|chest dip|dip assist/, "dips"], [/bench dip/, "dips_banc"],
  [/chin up|chinup/, "chin_up"], [/negative pull/, "tractions_neg"], [/assisted pull|pull up.*assist|band.*pull up/, "tractions"], [/pull up|pullup/, "tractions_bw"],
  [/lat pulldown.*close|close grip.*pulldown|v bar pulldown/, "tirage_serre"], [/lat pulldown.*machine/, "tirage_machine"], [/pulldown/, "tirage_vert"],
  [/bent over row|barbell row|pendlay/, "rowing_barre"], [/dumbbell row|one arm row|single arm row/, "rowing_halt"], [/seated (cable )?row|cable row/, "rowing_poulie"], [/chest supported row|\bt bar\b|row.*machine|machine row/, "rowing_machine"], [/inverted row/, "rowing_aus"],
  [/overhead press|military press|standing press|\bohp\b/, "dev_mil_barre"], [/shoulder press.*dumbbell|dumbbell shoulder|seated dumbbell press|arnold/, "dev_mil_halt"], [/shoulder press/, "dev_machine"],
  [/lateral raise.*cable|cable lateral/, "elev_lat_poulie"], [/lateral raise.*machine/, "elev_lat_mach"], [/lateral raise/, "elev_lat_halt"],
  [/face pull/, "face_pull"], [/reverse (fly|pec deck)|rear delt.*machine/, "oiseau_machine"], [/rear delt|bent over.*fly/, "oiseau_halt"],
  [/hack squat/, "hack_squat"], [/smith.*squat|squat.*smith/, "squat_smith"], [/goblet/, "goblet"], [/front squat|back squat|squat.*barbell|^squat$/, "squat_barre"], [/bodyweight squat|air squat/, "squat_pdc"], [/jump squat/, "squat_saute"], [/pistol/, "pistol_assist"],
  [/single leg press/, "presse_unilat"], [/leg press/, "presse"], [/romanian deadlift.*dumbbell|\brdl\b.*dumbbell/, "sdt_roumain_h"], [/romanian|\brdl\b|stiff leg/, "sdt_roumain"], [/single leg deadlift/, "sdt_1j"],
  [/back extension|hyperextension/, "hyperext"], [/hip thrust.*machine|glute drive/, "hip_machine"], [/hip thrust.*smith/, "hip_smith"], [/hip thrust/, "hip_thrust"], [/glute bridge.*single|single leg.*bridge/, "pont_1j"], [/glute bridge/, "pont_fessier"],
  [/bulgarian/, "fentes_bulg"], [/walking lunge|lunge/, "fentes_march"], [/lying leg curl|leg curl.*lying/, "leg_curl_all"], [/seated leg curl|leg curl/, "leg_curl_assis"], [/leg extension/, "leg_ext"], [/nordic/, "nordic"],
  [/hip abduct|abductor/, "abducteurs"], [/glute kickback|cable kickback/, "kickback"], [/seated calf/, "mollets_assis"], [/calf press/, "mollets_presse"], [/calf/, "mollets_debout"],
  [/incline.*curl/, "curl_incline"], [/ez bar curl|ez.*curl|preacher/, "curl_ez"], [/cable curl|curl.*cable/, "curl_poulie"], [/hammer curl.*rope|rope hammer/, "curl_marteau_p"], [/hammer/, "curl_marteau"], [/bicep curl|biceps curl|dumbbell curl|barbell curl|curl/, "curl_halt"],
  [/overhead.*(triceps|extension)|triceps.*overhead/, "ext_nuque"], [/skull ?crusher|lying triceps/, "barre_front"], [/pushdown|triceps extension|tricep extension/, "ext_tri_poulie"],
  [/cable crunch|crunch.*cable/, "crunch_poulie"], [/hanging (knee|leg) raise/, "releves_barre"], [/captain|knee raise|leg raise/, "releves_jambes"], [/ab wheel|rollout/, "ab_wheel"], [/side plank/, "gainage_lat"], [/plank/, "gainage"], [/hollow/, "hollow"], [/mountain climber/, "mountain"], [/burpee/, "burpees"],
  [/diamond push/, "pompes_diam"], [/decline push/, "pompes_declin"], [/incline push/, "pompes_incl"], [/archer/, "pompes_archer"], [/pike push/, "pike"], [/handstand push/, "hspu_mur"], [/push ?up/, "pompes"]
];
function exMatch(name) {
  const n = normEx(name); if (!n) return null;
  for (const [re, id] of EX_MAP) if (re.test(n) && EX[id]) return id;
  // noms français (export Hevy ou Strong en français)
  let best = null, bs = 0; const toks = new Set(n.split(" ").filter(t => t.length > 2));
  for (const [id, e] of Object.entries(EX)) { const en = normEx(e.n), et = en.split(" ").filter(t => t.length > 2); if (en === n) return id; const inter = et.filter(t => toks.has(t)).length, sc = inter / Math.max(et.length, toks.size); if (sc > bs) { bs = sc; best = id; } }
  return bs >= .6 ? best : null;
}
function parseWhen(s) {
  if (!s) return null; let t = Date.parse(s.replace(" ", "T")); if (t) return t; t = Date.parse(s); if (t) return t;
  const m = s.match(/(\d{1,2}) ([A-Za-zéû]+)\.? (\d{4}),? (\d{1,2}):(\d{2})/); if (m) { const M = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], F = ["janv", "fevr", "mars", "avr", "mai", "juin", "juil", "aout", "sept", "oct", "nov", "dec"], k = normEx(m[2]).slice(0, 4); let mi = M.findIndex(x => k.startsWith(x)); if (mi < 0) mi = F.findIndex(x => k.startsWith(x.slice(0, 3))); if (mi >= 0) return new Date(+m[3], mi, +m[1], +m[4], +m[5]).getTime(); }
  const d = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (d) return new Date(+d[3], +d[2] - 1, +d[1], 12).getTime();
  return null;
}
async function importFile(f) {
  const txt = await f.text(), rows = csvParse(txt); if (!rows.length) { toast("Fichier vide ou pas reconnu"); return; }
  const h = Object.keys(rows[0]), hevy = h.includes("exercise_title"), strong = h.includes("exercise name"), fitbod = !hevy && !strong && h.includes("exercise") && h.some(x => x.startsWith("weight"));
  if (fitbod) for (const r of rows) { r["exercise name"] = r.exercise; r["workout name"] = "Séance Fitbod"; r.weight = r[h.find(x => x.startsWith("weight"))]; if (String(r.iswarmup).toLowerCase() === "true") r.reps = ""; r.seconds = r["duration(s)"] || ""; }
  const strongLike = strong || fitbod;
  if (!hevy && !strongLike) { toast("Fichier pas reconnu : exporte depuis Hevy, Strong ou Fitbod (CSV)"); return; }
  const lbs = hevy ? !h.includes("weight_kg") && h.includes("weight_lbs") : /lb/i.test(h.find(x => x.startsWith("weight")) || "");
  const W = {}, unknown = {};
  for (const r of rows) {
    const name = hevy ? r.exercise_title : r["exercise name"], id = exMatch(name); if (!id) { unknown[name] = (unknown[name] || 0) + 1; continue; }
    const when = parseWhen(hevy ? r.start_time : r.date); if (!when) continue;
    const wname = (hevy ? r.title : r["workout name"]) || "Séance importée", key = dKey(new Date(when)) + "|" + wname;
    if (hevy && /warm/i.test(r.set_type || "")) continue;
    let kg = num(hevy ? (r.weight_kg || r.weight_lbs) : (r["weight"] || r["weight (kg)"] || r["weight (lbs)"])) || 0; if (lbs) kg = Math.round(kg * 0.4536 * 4) / 4;
    const reps = Math.round(num(r.reps) || 0), secs = num(hevy ? r.duration_seconds : r.seconds) || 0;
    if (!reps && !kg && !secs) continue;
    const w = W[key] = W[key] || { date: dKey(new Date(when)), ts: when, name: wname, e: {} };
    (w.e[id] = w.e[id] || []).push(EX[id].k === "bw" ? { kg: kg || 0, reps: reps || Math.round(secs) } : { kg, reps: reps || 1 });
  }
  const list = Object.values(W), have = new Set(state.logs.filter(l => l.entries && l.entries[state.me]).map(l => l.date));
  const fresh = list.filter(w => !have.has(w.date));
  if (!fresh.length) { toast(list.length ? "Ces séances sont déjà dans l'appli" : "Aucune séance reconnue"); return; }
  const unk = Object.entries(unknown).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
  const ok = await ask(`Importer ${fresh.length} séance${fresh.length > 1 ? "s" : ""} depuis ${hevy ? "Hevy" : fitbod ? "Fitbod" : "Strong"} ?${unk.length ? `\n\nPas reconnus (ignorés) : ${unk.join(", ")}${Object.keys(unknown).length > 6 ? "…" : ""}` : ""}${list.length > fresh.length ? `\n\n${list.length - fresh.length} jour${list.length - fresh.length > 1 ? "s" : ""} déjà dans l'appli (gardés tels quels).` : ""}`, [{ label: "Importer", value: true }, { label: "Annuler", value: false }]);
  if (!ok) return;
  for (const w of fresh) state.logs.push({ id: uid(), grp: uid(), by: state.me, date: w.date, ts: w.ts, sessionId: null, name: w.name, entries: { [state.me]: w.e }, prs: {}, imp: hevy ? "hevy" : fitbod ? "fitbod" : "strong" });
  state.logs.sort((a, b) => (a.ts || 0) - (b.ts || 0)); save(true); try { pushMine(); } catch (e) {}
  toast(`📥 ${fresh.length} séance${fresh.length > 1 ? "s" : ""} importée${fresh.length > 1 ? "s" : ""} 💪`); hardRender();
}
document.addEventListener("change", e => { if (e.target && e.target.id === "imp-file") { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) importFile(f).catch(() => toast("Import raté : fichier abîmé ?")); } });
function exportCsv() {
  const rows = [["date", "seance", "exercice", "serie", "kg", "reps"]];
  for (const l of state.logs.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0))) { const e = l.entries && l.entries[state.me]; if (!e) continue; const sn = l.name || (SESSIONS[l.sessionId] || {}).name || "Séance";
    for (const [id, ss] of Object.entries(e)) (ss || []).forEach((s, i) => rows.push([l.date, sn, (EX[id] || {}).n || id, i + 1, s.kg || 0, s.reps || 0])); }
  if (rows.length < 2) { toast("Pas encore de séance à exporter"); return; }
  const csv = "\ufeff" + rows.map(r => r.map(v => /[";,\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(";")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `mes-seances-${todayKey()}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
  toast(`📤 ${rows.length - 1} séries exportées (Excel, Google Sheets)`);
}

/* ---------- 📲 Partager vers Insta, Snap, WhatsApp ---------- */
async function shareFile(blob, name, text) {
  try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text }); return true; } } catch (e) { if (e && e.name === "AbortError") return true; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500); toast("Enregistré : partage-le depuis ta galerie"); return false;
}

/* ---------- 🌦️ Météo (Open-Meteo, sans clé) ---------- */
let meteo = null, meteoAt = 0;
const WMO = c => c === 0 ? ["☀️", "Grand soleil"] : c <= 2 ? ["🌤️", "Peu nuageux"] : c === 3 ? ["☁️", "Couvert"] : c <= 48 ? ["🌫️", "Brouillard"] : c <= 57 ? ["🌦️", "Bruine"] : c <= 67 ? ["🌧️", "Pluie"] : c <= 77 ? ["🌨️", "Neige"] : c <= 82 ? ["🌧️", "Averses"] : c <= 86 ? ["🌨️", "Averses de neige"] : ["⛈️", "Orage"];
async function meteoFetch() {
  if (Date.now() - meteoAt < 30 * 6e4) return; meteoAt = Date.now();
  const p = state.autoGym || state.meteoPos || { lat: 48.962, lon: 2.533 };
  try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(3)}&longitude=${p.lon.toFixed(3)}&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&forecast_days=2&timezone=Europe%2FParis`); if (!r.ok) throw new Error("meteo"); meteo = await r.json(); } catch (e) { meteo = meteo || { err: true }; } const el = document.getElementById("meteo-card"); if (el) el.outerHTML = meteoCard();
}
function meteoCard() {
  if (!isMe() || !(isStreet(meM()) || state.meteoOn)) return "";
  if (!meteo) { meteoFetch(); return `<div class="card" id="meteo-card"><h3>🌦️ Météo</h3><p class="small muted" style="margin-top:4px">Chargement…</p></div>`; }
  if (meteo.err) return `<div class="card" id="meteo-card"><h3>🌦️ Météo</h3><p class="small muted" style="margin-top:4px">Météo indisponible pour l'instant.</p></div>`;
  const c = meteo.current || {}, [ic, txt] = WMO(c.weather_code || 0), H = meteo.hourly || {}, now = Date.now();
  const next = (H.time || []).map((t, i) => ({ t: Date.parse(t), h: t.slice(11, 16), temp: H.temperature_2m[i], p: H.precipitation_probability[i], c: H.weather_code[i] })).filter(x => x.t > now - 36e5).slice(0, 12).filter((_, i) => i % 2 === 0);
  const rainSoon = next.slice(0, 3).some(x => x.p >= 50), best = next.filter(x => x.p < 30 && +x.h.slice(0, 2) >= 8 && +x.h.slice(0, 2) <= 21)[0];
  return `<div class="card" id="meteo-card"><div class="row between"><h3>${ic} Météo · ${Math.round(c.temperature_2m)}°</h3><small class="muted">${esc(txt)} · vent ${Math.round(c.wind_speed_10m || 0)} km/h</small></div>
    <div class="met-row">${next.map(x => `<div><small>${x.h}</small><span>${WMO(x.c)[0]}</span><b>${Math.round(x.temp)}°</b><small class="${x.p >= 50 ? "rain" : ""}">${x.p}%</small></div>`).join("")}</div>
    <p class="small" style="margin-top:8px">${rainSoon ? `🌧️ Pluie dans les prochaines heures : ${isStreet(meM()) ? "séance maison ou sous un abri" : "prends un k-way"}.` : best ? `👍 Bon créneau dehors vers <b>${best.h}</b>.` : "Pas de souci pour sortir."}</p></div>`;
}

/* ---------- 🤖 Compteur de reps avec les capteurs ---------- */
let rc = null;
async function repStart(kind) {
  let denied = false;
  try { if (typeof DeviceMotionEvent !== "undefined" && DeviceMotionEvent.requestPermission && /iP(hone|ad|od)/.test(navigator.userAgent)) { const p = await DeviceMotionEvent.requestPermission(); denied = p !== "granted"; } } catch (e) {}
  if (denied) { toast("Autorise « Mouvements et orientation » pour compter"); return; }
  if (rc) repStop();
  rc = { kind, n: 0, hi: false, base: null, last: 0, f: 0 };
  const TH = { squats: [1.3, .6], abdos: [1.1, .5], tractions: [1.2, .5] }[kind] || [1.2, .5];
  if (kind === "pompes") { rc.tap = true; try { rc.wl = await navigator.wakeLock.request("screen"); } catch (e) {} repSheet(); return; }
  rc.h = e => { const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return; const m = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2); rc.f = rc.f ? rc.f * .5 + m * .5 : m; rc.base = rc.base == null ? rc.f : rc.base * .995 + rc.f * .005; const d = rc.f - rc.base, now = Date.now();
    if (!rc.hi && d > TH[0] && now - rc.last > 500) { rc.hi = true; } else if (rc.hi && d < -TH[1]) { rc.hi = false; rc.n++; rc.last = now; vib(15); try { sfx("ok"); } catch (er) {} const el = document.getElementById("rc-n"); if (el) el.textContent = rc.n; } };
  window.addEventListener("devicemotion", rc.h);
  rc.got = false; const h0 = rc.h; rc.h = e => { rc.got = true; h0(e); }; window.removeEventListener("devicemotion", h0); window.addEventListener("devicemotion", rc.h);
  setTimeout(() => { if (rc && !rc.got && !rc.done) toast("Ton téléphone ne donne pas ses mouvements à l'appli 😕 : compte avec +1"); }, 3000);
  try { rc.wl = await navigator.wakeLock.request("screen"); } catch (e) {}
  repSheet();
}
function repTap() { if (!rc || !rc.tap || rc.done) return; const now = Date.now(); if (now - rc.last < 450) return; rc.last = now; rc.n++; vib(20); try { sfx("ok"); } catch (e) {} const el = document.getElementById("rc-n"); if (el) el.textContent = rc.n; }
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("#rc-tap")) { e.preventDefault(); repTap(); } });
function repStop() { if (!rc) return; if (rc.h) window.removeEventListener("devicemotion", rc.h); try { rc.wl && rc.wl.release(); } catch (e) {} }
function repSheet() {
  const on = !!rc && !rc.done, n = rc ? rc.n : 0, d = defiList ? defiList()[0] : null;
  openSheet(`<p class="eyebrow">Compteur auto · expérimental</p><h3 id="sheet-h" style="margin-top:6px">🤖 Compte tes reps</h3>
    ${on && rc.tap ? `<div class="rc-tap" id="rc-tap"><p class="rc-n" id="rc-n">${n}</p><p class="small">Pose le téléphone par terre sous ton visage et touche l'écran avec ton nez (ou ton menton) à chaque pompe 👃</p></div>
      <div class="row" style="gap:8px;justify-content:center;margin-top:8px"><button type="button" class="chip-btn" data-act="rcadj" data-v="-1">−1</button></div>
      <div class="acts"><button type="button" class="btn primary" data-act="rcstop">Terminer</button></div>`
    : on ? `<p class="rc-n" id="rc-n">${n}</p><p class="small muted" style="text-align:center">${{ pompes: "", squats: "Téléphone dans ta poche ou tenu contre ta poitrine", abdos: "Téléphone tenu contre ta poitrine", tractions: "Téléphone dans ta poche" }[rc.kind]}. Un bip à chaque rep.</p>
      <div class="row" style="gap:8px;justify-content:center;margin-top:8px"><button type="button" class="chip-btn" data-act="rcadj" data-v="-1">−1</button><button type="button" class="chip-btn" data-act="rcadj" data-v="1">+1</button></div>
      <div class="acts"><button type="button" class="btn primary" data-act="rcstop">Terminer</button></div>`
    : rc && rc.done ? `<p class="rc-n">${n}</p><p class="small muted" style="text-align:center">${esc(rc.kind)}</p>
      <div class="acts">${d && n ? `<button type="button" class="btn primary" data-act="rcdefi">🏆 +${n} au défi « ${esc(d.t)} »</button>` : ""}<button type="button" class="btn ghost" data-act="rcgo" data-v="${esc(rc.kind)}">Recommencer</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`
    : `<p class="small muted" style="margin-top:6px">Le téléphone sent tes mouvements et compte tout seul. Choisis l'exercice :</p>
      <div class="att-opts" style="margin-top:10px">${[["pompes", "💪 Pompes"], ["squats", "🦵 Squats"], ["abdos", "🔥 Abdos"], ["tractions", "🧗 Tractions"]].map(([k, l]) => `<button type="button" class="att-opt" data-act="rcgo" data-v="${k}"><b>${l}</b></button>`).join("")}</div>
      <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`}`);
}

/* ---------- 🔌 Connexions (dans Moi) ---------- */
function connCard() {
  if (!isMe()) return "";
  return `<div class="card conn"><h3>🔌 Connexions</h3><p class="xs muted" style="margin-top:2px">Branche tes applis et tes appareils</p>
    <div class="conn-g">
      <button type="button" data-act="hlguide"><span>❤️</span><b>Santé</b><small>${health && health.linked ? "branchée ✓" : "Apple, Android"}</small></button>
      <button type="button" data-act="icsopen"><span>📅</span><b>Agenda</b><small>${state.icsTok ? "branché ✓" : "Google, Apple"}</small></button>
      <button type="button" data-act="hrgo"><span>💓</span><b>Cardio</b><small>${hr ? "connecté ✓" : HR_OK() ? "Bluetooth" : "Android seulement"}</small></button>
      <label><span>📥</span><b>Importer</b><small>Hevy, Strong, Fitbod</small><input type="file" id="imp-file" accept=".csv,text/csv" hidden></label>
      <button type="button" data-act="expcsv"><span>📤</span><b>Exporter</b><small>Excel, Sheets</small></button>
      <button type="button" data-act="meteotog"><span>🌦️</span><b>Météo</b><small>${isStreet(meM()) || state.meteoOn ? "affichée ✓" : "dans Séance"}</small></button>
    </div></div>`;
}

function v68Act(act, b) {
  switch (act) {
    case "hlon": healthOn(); return true;
    case "hlguide": healthGuide(); return true;
    case "hlgoal": askText("Ton objectif de pas par jour ?", "Ex. 8000", String(state.stepGoal || 8000)).then(t => { const v = Math.round(num(t) || 0); if (v >= 1000 && v <= 50000) { state.stepGoal = v; save(true); softRender(); } else if (t) toast("Entre 1 000 et 50 000"); }); return true;
    case "hltab": state.hlTab = b.dataset.v; save(true); healthGuide(b.dataset.v); return true;
    case "hlcopy": copyTxt(HEALTH_URL(), "Lien santé"); return true;
    case "hlmanual": healthManual(); return true;
    case "hloff": healthOff(); return true;
    case "hlshare": state.stepsShare = !!b.checked; save(true); if (state.stepsShare) healthShareSteps(); else profTouch({ stepsWk: null }); toast(state.stepsShare ? "👟 Tes pas seront visibles par le groupe" : "Tes pas restent privés"); return true;
    case "icsopen": icsSheet(); return true;
    case "planics": { const d = b.dataset.v, h = ((meM() || {}).plan || {})[d]; if (h) icsOne("💪 Séance à la salle", d, h, 90); return true; }
    case "icspotes": state.icsPotes = !!b.checked; save(true); icsSheet(); return true;
    case "icscopy": copyTxt(icsUrl(!!state.icsPotes), "Lien d'agenda"); return true;
    case "hrgo": hrConnect(); return true;
    case "hrsheet": hrSheet(); return true;
    case "hroff": try { hr && hr.dev.gatt.disconnect(); } catch (e) {} hr = null; hrPill(); closeSheet(null); return true;
    case "expcsv": exportCsv(); return true;
    case "meteotog": state.meteoOn = !state.meteoOn; save(true); toast(state.meteoOn ? "🌦️ La météo s'affiche dans Séance" : "Météo masquée"); softRender(); return true;
    case "repcount": repSheet(); return true;
    case "rcgo": rc = null; repStart(b.dataset.v); return true;
    case "rcadj": if (rc) { rc.n = Math.max(0, rc.n + +b.dataset.v); const el = document.getElementById("rc-n"); if (el) el.textContent = rc.n; } return true;
    case "rcstop": repStop(); if (rc) rc.done = true; repSheet(); return true;
    case "sharest": if (stDraft && stDraft.f) shareFile(stDraft.f, "ma-seance.jpg", "Ma séance du jour 💪 #OnFaitQuoi"); return true;
    case "sharevid": if (vidOut) shareFile(vidOut.blob, `mon-mois.${vidOut.ext}`, "Mon mois à la salle 💪 #OnFaitQuoi"); return true;
    case "rcdefi": { const d = defiList()[0]; if (d && rc) { closeSheet(null); defiAdd(rc.n, d.id); } return true; }
  }
  return false;
}
