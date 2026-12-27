/* ---------- Mise à jour automatique ----------
   Android : l'appli télécharge seule la nouvelle page depuis Netlify (Updater.java)
   et nous prévient ici. iPhone / site : on compare avec version.json du site. */
const UPD_SITE = /netlify\.app$|github\.io$/.test(location.hostname);
let updLast = 0, updAuto = false, updPending = 0, apkPending = 0, natLast = 0;
function upBanner(html) {
  let el = $("#upbar");
  if (!el) { el = document.createElement("div"); el.id = "upbar"; el.className = "upbar"; el.setAttribute("role", "status"); document.body.appendChild(el); el.addEventListener("click", e => { const bt = e.target.closest("[data-act]"); if (bt) handleAct(bt); }); }
  el.innerHTML = html; requestAnimationFrame(() => el.classList.add("on"));
}
function upClose() { const el = $("#upbar"); if (el) el.classList.remove("on"); }
// mise à jour sans rien demander : dès que l'appli est « au calme » (pas d'appel, pas de saisie, pas de fenêtre ouverte)
let upSilentT = null;
const runBusy = () => { try { return !!(G || runView); } catch (e) { return false; } };   // jamais de rechargement pendant une course
function upSilent() {
  clearTimeout(upSilentT);
  const busy = (typeof call !== "undefined" && call) || (typeof incoming !== "undefined" && incoming) || document.querySelector("#sheet.on") || (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) || (typeof recState !== "undefined" && recState) || document.getElementById("wrapped") || document.body.classList.contains("demo-on");
  if (runBusy() || (busy && !document.hidden)) { upSilentT = setTimeout(upSilent, 15000); return; }
  applyUpdate();
}
// une seule bannière, qui peut proposer les deux : la nouvelle page et la nouvelle appli Android
function upRender() {
  // plus jamais de bannière « nouvelle APK » : tout se met à jour par la page, l'APK installée suffit
  apkBanner();
  if (updPending > BUILD) upSilent();
}
window.__ofqUpdate = b => {
  if (b > BUILD) { updPending = b; upRender(); }
  else if (b === 0) { if (!updAuto) toast(`Appli à jour · version ${BUILD}`); }
  else if (b === -1) { if (!updAuto) toast("Pas de connexion : réessaie plus tard"); }
  updAuto = false;
};
window.__ofqApk = (code, url) => {
  if (!/^https:\/\/([\w.-]+\.netlify\.app|med0san\.github\.io)\//.test(url)) return;
  state.apkUrl = url; apkPending = code; if (state.apkPend !== code) { state.apkPend = code; save(true); } upRender();
};
// Android : on demande à l'appli de vérifier souvent (toutes les 3 min au plus), sans message si rien de neuf
function nativeCheck() {
  if (!NATIVE || typeof NATIVE.checkUpdate !== "function" || Date.now() - natLast < 3 * 60000) return;
  natLast = Date.now(); updAuto = true;
  try { NATIVE.checkUpdate(); } catch (e) { updAuto = false; }
}
// la mise à jour s'installe toute seule quand on quitte l'appli (rien ne se perd)
document.addEventListener("visibilitychange", () => {
  if (document.hidden && updPending > BUILD && !runBusy()) { try { save(true); } catch (e) {} setTimeout(() => { if (document.hidden && !runBusy()) location.reload(); }, 300); }
  else if (!document.hidden) { nativeCheck(); }
});
setInterval(() => { if (!document.hidden) { nativeCheck(); webCheck(false); } }, 5 * 60000);
async function webCheck(force) {
  if (!UPD_SITE || (!force && Date.now() - updLast < 3 * 60000)) return;
  updLast = Date.now();
  try {
    const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
    const v = await r.json();
    if (v.build > BUILD && v.force && BUILD < v.force && !runBusy()) { toast("Mise à jour obligatoire…"); setTimeout(() => applyUpdate(), 1800); return; }
    window.__ofqUpdate(v.build > BUILD ? v.build : force ? 0 : -2);
  } catch (e) { if (force) window.__ofqUpdate(-1); }
}
function checkUpdates(force) {
  if (NATIVE && typeof NATIVE.checkUpdate === "function") { if (force) NATIVE.checkUpdate(); return; }
  if (UPD_SITE) webCheck(force);
  else if (force) toast(`Version ${BUILD} : la version en ligne est toujours la dernière`);
}
async function applyUpdate() {
  if (runBusy()) { clearTimeout(upSilentT); upSilentT = setTimeout(upSilent, 30000); return; }
  save(true);
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } catch (e) {}
  location.reload();
}
function versionLine() {
  const nb = NATIVE && typeof NATIVE.nativeVersion === "function" ? NATIVE.nativeVersion() : 0;
  return `Version ${BUILD}${nb ? ` · appli Android ${nb}` : ""}${NATIVE && NATIVE.checkUpdate || UPD_SITE ? " · mises à jour automatiques" : ""}`;
}
function initUpdate() {
  // Android : une version plus récente a déjà été téléchargée (au lancement précédent)
  try { if (NATIVE && typeof NATIVE.webBuild === "function") { const w = NATIVE.webBuild(); if (w > BUILD) window.__ofqUpdate(w); } } catch (e) {}
  webCheck(false); setTimeout(nativeCheck, 4000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) webCheck(false); });
  try { if (state.updDone && state.updDone < BUILD) toast(`✨ Mise à jour faite : version ${BUILD}`); state.updDone = BUILD; } catch (e) {}
}
