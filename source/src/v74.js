/* =================================================================
   v74 : Santé Connect directement dans l'appli Android (1 touche)
   + nouvelle appli Android installée en une touche
   ================================================================= */

const hcNative = () => !!(NATIVE && typeof NATIVE.healthStatus === "function");
function hcStatus() { try { return hcNative() ? NATIVE.healthStatus() : "none"; } catch (e) { return "none"; } }
function hcInfo() { try { return hcNative() ? JSON.parse(NATIVE.healthInfo()) : null; } catch (e) { return null; } }
const nativeVer = () => { try { return NATIVE && typeof NATIVE.nativeVersion === "function" ? NATIVE.nativeVersion() : 0; } catch (e) { return 0; } };
let hcBusy = false;

/* ---------- la nouvelle appli Android ---------- */
const APK_URL = () => (state.apkUrl && /^https:\/\/med0san\.github\.io\//.test(state.apkUrl) ? state.apkUrl : APP_SITE + "OnFaitQuoi.apk");
function apkGo() {
  if (NATIVE && typeof NATIVE.installApk === "function") {
    const r = NATIVE.installApk(APK_URL());
    if (r === "perm") toast("Autorise « Installer des applis » pour On fait quoi, puis reviens et touche encore Installer");
    else if (r === "start") toast("📲 Téléchargement de la nouvelle appli…");
    else if (r === "busy") toast("Déjà en cours…");
    return;
  }
  const a = document.createElement("a"); a.href = APK_URL(); a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
  toast("📲 Le téléchargement s'ouvre : installe par-dessus, rien n'est perdu");
}
window.__apkInstall = r => { if (r !== "ok") toast("Installation impossible : réessaie (" + String(r).replace(/^err:/, "").slice(0, 40) + ")"); else toast("Touche « Mettre à jour » pour finir"); };
function apkBanner() {
  if (!NATIVE || !apkPending || runBusy() || apkPending <= nativeVer() || (state.apkSkip || 0) >= apkPending) return false;
  upBanner(`<span>📲 <b>Nouvelle appli Android</b><small>Le GPS suit tes courses écran éteint. Installe par-dessus : rien n'est perdu</small></span><button type="button" data-act="upapk">Installer</button><button type="button" class="x" data-act="upclose" aria-label="Plus tard">✕</button>`);
  return true;
}

/* ---------- ❤️ Santé Connect en 1 touche ---------- */
async function hcGo() {
  const st = hcStatus();
  if (st === "none") { apkGo(); return; }
  if (st === "unsupported") { toast("Santé Connect direct : il faut Android 14. Utilise HC Webhook 👇"); state.hlTab = "android"; healthGuide("android"); return; }
  if (!state.healthTok) {
    const t = randHex(16);
    try { await apiAuth(`health/${grpKey()}/${encodeURIComponent(state.me)}`, { settoken: t }); state.healthTok = t; save(true); }
    catch (e) { toast("Pas de connexion, réessaie"); return; }
  }
  const sh = document.getElementById("hc-share"); if (sh) { state.stepsShare = !!sh.checked; save(true); }
  state.hcAsked = 1; save(true); closeSheet(null);
  hcBusy = true; toast("Autorise tout dans Santé Connect 👇");
  try { NATIVE.healthConnect(HEALTH_URL()); } catch (e) { hcBusy = false; toast("Impossible d'ouvrir Santé Connect"); }
}
function hcSync() { if (!hcNative()) return; hcBusy = true; toast("🔄 Synchro…"); try { NATIVE.healthSync(); } catch (e) { hcBusy = false; } }
window.__healthPerm = st => {
  if (st === "ok") toast("✅ Santé Connect branché, envoi de tes données…");
  else if (st === "need") { hcBusy = false; toast("Il faut autoriser les données : touche encore « Connecter » ou ouvre les réglages Santé Connect"); }
  else if (st === "unsupported") { hcBusy = false; toast("Il faut Android 14 pour le mode 1 touche"); }
  const el = document.getElementById("hl-card"); if (el) el.outerHTML = healthCard();
};
window.__healthSynced = r => {
  r = r || {};
  if (r.ok) { if (hcBusy) toast(`✅ Santé à jour (${r.days || 0} jour${r.days > 1 ? "s" : ""} reçus)`); healthFetch(true); }
  else if (hcBusy) toast(r.error === "perm" ? "Autorise les données dans Santé Connect" : r.error === "nourl" ? "Touche « Connecter » d'abord" : "Envoi raté, réessaie plus tard");
  hcBusy = false;
};
window.__hlPrivacy = () => openSheet(`<p class="eyebrow">Santé Connect</p><h3 id="sheet-h" style="margin-top:6px">🔒 Ce que l'appli lit et pourquoi</h3>
  <ul class="small" style="margin:10px 0 0 18px;line-height:1.6">
    <li><b>Pas, calories actives</b> : ta carte Santé, ton objectif de pas et (si tu le coches) le total de la semaine visible par le groupe.</li>
    <li><b>Poids</b> : il arrive tout seul dans Suivi (graphique de poids).</li>
    <li><b>Sommeil, cardio au repos</b> : ta récup du jour.</li>
    <li><b>Exercices et distance</b> (course, vélo, Strava…) : la liste « Activités reçues ».</li></ul>
  <p class="small muted" style="margin-top:10px">Seuls les totaux par jour (7 derniers jours) partent sur le serveur du groupe, avec ton lien perso. Rien n'est vendu ni partagé ailleurs. Pour tout arrêter : Moi › Connexions › Santé › Débrancher, ou retire les autorisations dans Santé Connect.</p>
  <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
// petit bloc en haut de la carte et du guide
function hcBlock(where) {
  const st = hcStatus(), inf = hcInfo();
  if (st === "none") {
    if (NATIVE) return `<div class="hc-box"><b>⚡ Le plus simple : mets à jour l'appli Android</b><small>Avec la nouvelle appli, tes pas, ton poids, ton sommeil et tes courses Strava arrivent tout seuls. Une seule installation, par-dessus (rien n'est perdu).</small><button type="button" class="btn primary sm" data-act="upapk">📲 Installer la nouvelle appli</button></div>`;
    if (/Android/i.test(navigator.userAgent)) return `<div class="hc-box"><b>⚡ Le plus simple : l'appli Android</b><small>Installe l'appli On fait quoi (pas besoin du Play Store) : ensuite, une touche suffit pour recevoir tes pas, ton poids et tes courses.</small><button type="button" class="btn primary sm" data-act="upapk">📲 Installer l'appli</button></div>`;
    return "";
  }
  if (st === "unsupported") return where === "guide" ? `<p class="xs muted" style="margin-top:10px">Ton Android est trop ancien pour le mode 1 touche (il faut Android 14) : utilise HC Webhook ci-dessous.</p>` : "";
  if (inf && inf.url && st === "ok") return `<div class="hc-box ok"><b>⚡ Santé Connect branché</b><small>${inf.last ? "Dernier envoi " + esc(relTime(inf.last)) + ". " : ""}${inf.bg ? "Envoi automatique toutes les heures." : "Envoi à chaque ouverture de l'appli."}</small><div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn ghost sm" data-act="hcsync">🔄 Synchroniser</button><button type="button" class="btn ghost sm" data-act="hcset">⚙️ Autorisations</button></div></div>`;
  return `<div class="hc-box"><b>⚡ Santé Connect en 1 touche</b><small>Pas, poids, sommeil, cardio, courses (Strava, Google Fit, Samsung Health, montre…) : tout arrive seul, sans autre appli.</small>
    <label class="row small" style="gap:8px;margin-top:8px"><input type="checkbox" id="hc-share"${state.stepsShare !== false ? " checked" : ""}> Montrer mes pas de la semaine au groupe</label>
    <button type="button" class="btn primary sm" style="margin-top:8px" data-act="hcgo">⚡ Connecter Santé Connect</button></div>`;
}
// proposé une fois, à l'ouverture, aux Android qui ont la nouvelle appli
function hcPropose(n) {
  if (!isMe() || state.hcAsked || hcStatus() !== "need") return;
  if (!health || health.err || runBusy() || document.querySelector("#sheet.on") || document.hidden) { if ((n || 0) < 12) setTimeout(() => hcPropose((n || 0) + 1), 5000); if (!health) healthFetch(true); return; }
  const inf = hcInfo(); if (inf && inf.url) return;
  state.hcAsked = 1; save(true);
  openSheet(`<p class="eyebrow">Nouveau</p><h3 id="sheet-h" style="margin-top:6px">❤️ Tes pas arrivent tout seuls</h3>
    <p class="small muted" style="margin-top:8px">L'appli lit Santé Connect : pas, poids, sommeil, cardio et tes courses (Strava, Google Fit, Samsung Health, montre). Ça se fait en une touche, plus besoin d'autre appli.</p>
    ${hcBlock("sheet")}<div class="acts"><button type="button" class="btn ghost" data-close>Plus tard</button></div>`);
}
setTimeout(() => { try { if (NATIVE && (state.apkPend || 0) > nativeVer()) { apkPending = Math.max(apkPending, state.apkPend); apkBanner(); } } catch (e) {} }, 4000);
setTimeout(() => { try { if (hcNative()) { if (!health) healthFetch(true); setTimeout(hcPropose, 2500); } } catch (e) {} }, 6000);

function v74Act(act, b) {
  switch (act) {
    case "hcgo": hcGo(); return true;
    case "hcsync": hcSync(); return true;
    case "hcset": try { NATIVE.healthSettings(); } catch (e) {} return true;
    case "upapk": apkGo(); return true;
    case "upclose": state.apkSkip = apkPending; save(true); upClose(); return true;
  }
  return false;
}
