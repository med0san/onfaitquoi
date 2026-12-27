/* =================================================================
   🏃 Course GPS (v84) : le moteur de calcul
   IMPORTANT : même calcul que android/…/RunCalc.java (le service Android s'en sert écran éteint).
   Toute modification se fait des deux côtés ; tests/runcalc.mjs vérifie qu'ils sont identiques.
   ================================================================= */
const RQ = .2;   // accélération « normale » d'un coureur (filtre)
const RK = 6371008.8 * Math.PI / 180;
class RunCalc {
  constructor() {
    this.dist = 0; this.moving = 0; this.gain = 0; this.t0 = -1; this.tEnd = 0; this.pausedS = 0; this.paused = false; this.pauseAt = 0;
    this.track = []; this.splits = [];
    this.tf = -1; this.init = false; this.bad = 0; this.splitM = 0; this.alt = NaN; this.ref = NaN; this.altSrc = 0; this.altT = 0; this.rD = 0; this.rS = 0;
  }
  line(s) {
    if (!s || s.length < 3) return;
    const c = s.split(",");
    if (c[0] === "P") { this.pause(+c[1]); return; }
    if (c[0] === "R") { this.resume(+c[1]); return; }
    if (c.length < 7) return;
    const n = v => v === "" ? NaN : +v;
    this.point(+c[0], n(c[1]), n(c[2]), n(c[3]), n(c[4]), n(c[5]), n(c[6]));
  }
  pause(t) { if (this.paused) return; this.paused = true; this.pauseAt = t; }
  resume(t) { if (!this.paused) return; this.paused = false; if (this.t0 >= 0) this.pausedS += Math.max(0, (t - Math.max(this.pauseAt, this.t0)) / 1000); this.init = false; }
  point(t, la, lo, acc, al, spd, baro) {
    if (this.paused || isNaN(t) || isNaN(la) || isNaN(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return;
    if (isNaN(acc) || acc <= 0) acc = 15;
    if (acc > 35 || t <= this.tf) return;
    if (this.t0 < 0) { this.t0 = t; this.lat0 = la; this.lon0 = lo; this.cos0 = Math.cos(la * Math.PI / 180); }
    const zx = (lo - this.lon0) * this.cos0 * RK, zy = (la - this.lat0) * RK; let r = Math.max(acc, 3); r = r * r;
    if (!this.init) { this.begin(t, zx, zy, r); this.altitude(t, al, baro); this.push(t); return; }
    const dt = (t - this.tf) / 1000;
    if (dt > 10) { this.gap(t, zx, zy, r); this.altitude(t, al, baro); return; }
    const px = this.x + this.vx * dt, py = this.y + this.vy * dt, q = RQ, d2 = dt * dt;
    const a00 = this.p00 + dt * (2 * this.p01 + dt * this.p11) + q * d2 * d2 / 4, a01 = this.p01 + dt * this.p11 + q * d2 * dt / 2, a11 = this.p11 + q * d2;
    const s = a00 + r, ix = zx - px, iy = zy - py;
    if (Math.sqrt(ix * ix + iy * iy) > Math.max(30, 4 * Math.sqrt(s))) { if (++this.bad >= 5) this.gap(t, zx, zy, r); return; }
    this.bad = 0;
    const k0 = a00 / s, k1 = a01 / s;
    this.x = px + k0 * ix; this.y = py + k0 * iy; this.vx += k1 * ix; this.vy += k1 * iy;
    this.p00 = (1 - k0) * a00; this.p01 = (1 - k0) * a01; this.p11 = a11 - k1 * a01; this.tf = t; this.tEnd = t;
    this.altitude(t, al, baro);
    if (isNaN(spd) || spd < 0) this.sOk = false; else this.sd += spd * dt;
    this.step(t, spd);
  }
  begin(t, zx, zy, r) { this.x = zx; this.y = zy; this.vx = 0; this.vy = 0; this.p00 = r; this.p01 = 0; this.p11 = 9; this.tf = t; this.tEnd = t; this.init = true; this.bad = 0; this.ax = zx; this.ay = zy; this.at = t; this.sd = 0; this.sOk = true; }
  gap(t, zx, zy, r) {
    const d = this.len(zx - this.ax, zy - this.ay, zy), s = (t - this.at) / 1000, ok = d >= 8 && s > 0 && d / s < 7, a0 = this.at;
    this.begin(t, zx, zy, r);
    if (ok) this.commit(t, d, (t - a0) / 1000);
  }
  len(dx, dy, yy) { const c = Math.cos((this.lat0 + yy / RK) * Math.PI / 180) / this.cos0; return Math.sqrt(dx * dx * c * c + dy * dy); }
  step(t, spd) {
    let d = this.len(this.x - this.ax, this.y - this.ay, this.y); const s = (t - this.at) / 1000;
    if (!isNaN(spd) && spd >= 0 && spd < .35 && d < 25) return;
    if (d < (s <= 8 ? 5 : 8)) return;
    // la vitesse du GPS (effet Doppler) est plus juste que la différence entre deux positions : on s'appuie surtout dessus
    // (à condition que les deux soient d'accord sur les ~100 derniers mètres : certains téléphones donnent une vitesse fausse)
    if (this.sOk && s <= 8) { this.rD = this.rD * .95 + d; this.rS = this.rS * .95 + this.sd; if (this.rS > this.rD * .85 && this.rS < this.rD * 1.12) d = .2 * d + .8 * this.sd; }
    this.ax = this.x; this.ay = this.y; this.at = t; this.sd = 0; this.sOk = true;
    this.commit(t, d, s);
  }
  commit(t, d, s) {
    const m = d / s < .6 ? Math.min(s, d / 1.2) : s, d0 = this.dist, m0 = this.moving;
    this.dist += d; this.moving += m;
    for (let k = this.splits.length + 1; this.dist >= k * 1000; k++) { const mm = m0 + m * (k * 1000 - d0) / d; this.splits.push(mm - this.splitM); this.splitM = mm; }
    this.push(t);
  }
  push(t) { this.track.push([this.lat0 + this.y / RK, this.lon0 + this.x / (this.cos0 * RK), (t - this.t0) / 1000, this.moving, this.dist, isNaN(this.alt) ? 0 : this.alt]); }
  altitude(t, al, baro) {
    const src = !isNaN(baro) ? 2 : !isNaN(al) ? 1 : 0; if (!src || (this.altSrc === 2 && src === 1)) return;
    const v = src === 2 ? baro : al;
    if (src !== this.altSrc || isNaN(this.alt)) { this.altSrc = src; this.alt = v; this.ref = v; this.altT = t; return; }
    const tau = src === 2 ? 6 : 60, dt = Math.max(0, (t - this.altT) / 1000); this.altT = t;
    this.alt += (v - this.alt) * (1 - Math.exp(-dt / tau));
    const h = src === 2 ? 2 : 10;
    if (this.alt >= this.ref + h) { this.gain += this.alt - this.ref; this.ref = this.alt; } else if (this.alt <= this.ref - h) this.ref = this.alt;
  }
  pace(now) {
    const T = this.track, n = T.length; if (n < 2 || this.paused) return 0;
    const b = T[n - 1]; if ((now - this.t0) / 1000 - b[2] > 9) return 0;
    let i = n - 1; while (i > 0 && b[2] - T[i][2] < 30) i--;
    const d = b[4] - T[i][4], s = b[3] - T[i][3];
    return d < 10 || s <= 0 ? 0 : s / d * 1000;
  }
  elapsed(now) { return this.t0 < 0 ? 0 : Math.max(0, ((this.paused ? this.pauseAt : now) - this.t0) / 1000 - this.pausedS); }
}
/* @@UI */
/* ---------- petits outils ---------- */
const kmTxt = m => (Math.floor(m / 10) / 100).toFixed(2).replace(".", ",");
const rclk = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${m}:${pad(x)}`; };
const pTxt = s => s > 0 && s < 5999 ? `${Math.floor(Math.round(s) / 60)}:${pad(Math.round(s) % 60)}` : "–:––";
const distM = (a, b) => { const c = Math.cos((a[0] + b[0]) / 2 * Math.PI / 180), x = (b[1] - a[1]) * c * RK, y = (b[0] - a[0]) * RK; return Math.sqrt(x * x + y * y); };
// tracé compact (format « encoded polyline », 5 décimales)
function polyEnc(pts) {
  let o = "", pa = 0, po = 0; const e = v => { v = v < 0 ? ~(v << 1) : v << 1; let s = ""; while (v >= 32) { s += String.fromCharCode((32 | v & 31) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  pts.forEach(p => { const a = Math.round(p[0] * 1e5), b = Math.round(p[1] * 1e5); o += e(a - pa) + e(b - po); pa = a; po = b; }); return o;
}
function polyDec(s) {
  const out = []; let i = 0, a = 0, b = 0; const n = () => { let r = 0, sh = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << sh; sh += 5; } while (c >= 32 && i < s.length); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { a += n(); b += n(); out.push([a / 1e5, b / 1e5]); } return out;
}
// simplifie un tracé (Douglas-Peucker, écart max en mètres)
function thin(pts, tol) {
  if (pts.length < 3) return pts.slice(); const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [i, j] = st.pop(), A = pts[i], B = pts[j], c = Math.cos(A[0] * Math.PI / 180), bx = (B[1] - A[1]) * c * RK, by = (B[0] - A[0]) * RK, L = bx * bx + by * by; let w = 0, k = -1;
    for (let q = i + 1; q < j; q++) { const x = (pts[q][1] - A[1]) * c * RK, y = (pts[q][0] - A[0]) * RK, t = L ? Math.max(0, Math.min(1, (x * bx + y * by) / L)) : 0, d = Math.hypot(x - t * bx, y - t * by); if (d > w) { w = d; k = q; } }
    if (w > tol) { keep[k] = 1; st.push([i, k], [k, j]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// ce que les potes voient : rien à moins de 250 m du départ et de l'arrivée (souvent chez soi)
const RUN_HIDE = 250;
function maskTrack(T) {
  if (!T.length) return []; const A = T[0], B = T[T.length - 1], out = []; let cur = [];
  T.forEach(p => { if (distM(p, A) > RUN_HIDE && distM(p, B) > RUN_HIDE) cur.push(p); else { if (cur.length > 5) out.push(cur); cur = []; } }); if (cur.length > 5) out.push(cur); return out;
}
// meilleur temps sur une distance, n'importe où dans la course (temps réel, arrêts compris)
function bestEffort(T, m) {
  let best = 0, i = 0;
  for (let j = 1; j < T.length; j++) { while (i + 1 < j && T[j][4] - T[i + 1][4] >= m) i++; const d = T[j][4] - T[i][4]; if (d >= m) { const s = (T[j][2] - T[i][2]) * m / d; if (!best || s < best) best = s; } }
  return best ? Math.round(best) : 0;
}
// km courus et km marchés : allure sur ~40 m autour de chaque point, course au-dessus de 7,2 km/h
const RLAB = () => Object.assign({}, RUNT, { walk: "Marche", mix: "Course et marche" });
function runWalk(T) {
  let run = 0, i0 = 0, i1 = 0;
  for (let i = 1; i < T.length; i++) {
    while (i1 < T.length - 1 && T[i1][4] < T[i][4] + 20) i1++; while (i0 < i - 1 && T[i0 + 1][4] <= T[i][4] - 20) i0++;
    const s = T[i1][3] - T[i0][3]; if (s > 0 && (T[i1][4] - T[i0][4]) / s >= 2) run += T[i][4] - T[i - 1][4];
  }
  return Math.round(run / 10) / 100;
}
const runKind = (km, rk) => km < .3 ? "foot" : rk < km * .15 ? "walk" : rk < km * .85 ? "mix" : km >= 12 ? "long" : "foot";
// passage sur un segment : proche du départ, puis de l'arrivée, en suivant le même chemin
function segMatch(T, pts, km) {
  if (pts.length < 2 || T.length < 2) return 0;
  const S = pts[0], E = pts[pts.length - 1], L = km * 1000; let cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + distM(pts[i - 1], pts[i])); const tot = cum[cum.length - 1] || 1;
  const at = f => { const d = f * tot; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
  // passages au plus près d'un point : [temps, distance] interpolés
  const near = Q => { const out = []; let b = null, c = Math.cos(Q[0] * Math.PI / 180);
    for (let i = 1; i < T.length; i++) { const A = T[i - 1], B = T[i], ax = (A[1] - Q[1]) * c * RK, ay = (A[0] - Q[0]) * RK, dx = (B[1] - A[1]) * c * RK, dy = (B[0] - A[0]) * RK, q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d <= 35) { if (!b || d < b.d) b = { d, t: A[2] + (B[2] - A[2]) * t, m: A[4] + (B[4] - A[4]) * t }; } else if (b) { out.push(b); b = null; } }
    if (b) out.push(b); return out; };
  const st = near(S), en = near(E); let best = 0;
  for (const a of st) for (const z of en) {
    const d = z.m - a.m; if (d < L * .9 - 30 || d > L * 1.1 + 30) continue;
    let ok = true; for (let k = 1; k < 10 && ok; k++) { const P = at(k / 10), m0 = a.m + d * k / 10; ok = T.some(p => Math.abs(p[4] - m0) < 60 + L * .03 && distM(p, P) < 45); }
    if (ok && (!best || z.t - a.t < best)) best = z.t - a.t;
  }
  return best;
}
/* ---------- les courses gardées sur ce téléphone (tracé complet) ---------- */
function runDb() { return new Promise((ok, ko) => { try { const q = indexedDB.open("ofq-runs", 1); q.onupgradeneeded = () => { q.result.createObjectStore("r", { keyPath: "id" }); q.result.createObjectStore("cur"); }; q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); } catch (e) { ko(e); } }); }
async function runTx(st, mode, f) { const db = await runDb(); return new Promise((ok, ko) => { const tx = db.transaction(st, mode), r = f(tx.objectStore(st)); tx.oncomplete = () => { db.close(); ok(r && r.result); }; tx.onerror = () => { db.close(); ko(tx.error); }; }); }
const runPut = o => runTx("r", "readwrite", s => s.put(o)), runGet = id => runTx("r", "readonly", s => s.get(id)), runAll = () => runTx("r", "readonly", s => s.getAll()), runDrop = id => runTx("r", "readwrite", s => s.delete(id));
const curPut = o => runTx("cur", "readwrite", s => o ? s.put(o, "c") : s.delete("c")), curGet = () => runTx("cur", "readonly", s => s.get("c"));

/* ---------- l'enregistrement en cours ---------- */
const runMode = () => NATIVE ? (nativeVer() >= 23 && typeof NATIVE.runStart === "function" ? "native" : "old") : navigator.geolocation ? "web" : "none";
let G = null;            // { src, id, calc, off, start, watch, buf, savedAt }
let runView = "";        // "" fermé · "ready" · "run" · "end"
let runFix = null, runWatch = null, runTick = null, runLock = false, runMapO = null, runFollow = true, runCount = 0, runShown = 0;
const runCfg = () => Object.assign({ goal: 0, voice: true, live: false, share: false }, state.runCfg || {});
const runSetCfg = o => { state.runCfg = Object.assign(runCfg(), o); save(true); };
const natStatus = () => { try { return JSON.parse(NATIVE.runStatus()); } catch (e) { return {}; } };
function runConfJson(id) { const c = runCfg(); return JSON.stringify({ id, goal: c.goal, voice: c.voice, live: c.live && !isInvisible(state.me) ? LOC_API() : "", key: c.live && !isInvisible(state.me) ? state.wkey || "" : "" }); }
function runPull() {
  if (!G || G.src !== "native") return;
  for (let i = 0; i < 60; i++) { let s = ""; try { s = NATIVE.runRead(G.off); } catch (e) {} if (!s) break; G.off += s.length; s.split("\n").forEach(l => { if (l) G.calc.line(l); }); }
}
function webLine(l) { if (!G) return; G.buf.push(l); G.calc.line(l); }
function webSave() { if (G && G.src === "web") curPut({ id: G.id, start: G.start, lines: G.buf.join("\n") }).catch(() => {}); }
function webWatch(on) {
  if (!on) { if (runWatch !== null) { try { navigator.geolocation.clearWatch(runWatch); } catch (e) {} runWatch = null; } return; }
  if (runWatch !== null || !navigator.geolocation) return;
  runWatch = navigator.geolocation.watchPosition(p => {
    const c = p.coords; runFix = { t: Date.now(), lat: c.latitude, lon: c.longitude, acc: c.accuracy };
    if (G && G.src === "web" && !G.calc.paused && runView !== "end") { const f = (v, d) => v == null || isNaN(v) ? "" : v.toFixed(d); webLine([Date.now(), c.latitude.toFixed(7), c.longitude.toFixed(7), f(c.accuracy, 1), f(c.altitude, 1), f(c.speed, 2), ""].join(",")); webTalk(); if (Date.now() - G.savedAt > 15000) { G.savedAt = Date.now(); webSave(); } webLive(); }
    if (runView === "ready") runReadyTick();
  }, e => { if (e.code === 1) { runFix = { err: "perm" }; if (runView) runReadyTick(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 });
}
// sur iPhone et dans le navigateur, c'est la page qui parle (écran allumé)
function webSay(t) { if (!runCfg().voice || !("speechSynthesis" in window)) return; try { const u = new SpeechSynthesisUtterance(t); u.lang = "fr-FR"; speechSynthesis.speak(u); } catch (e) {} }
const spoken = s => { const t = Math.round(s), m = Math.floor(t / 60), x = t % 60; if (m >= 60) return `${Math.floor(m / 60)} ${m >= 120 ? "heures" : "heure"} ${m % 60 || ""}`; return (m ? `${m} minute${m > 1 ? "s" : ""} ` : "") + (x || !m ? x + (m ? "" : " secondes") : ""); };
function webTalk() {
  const c = G.calc, n = c.splits.length, g = runCfg().goal * 1000;
  if (n > (G.said || 0)) { G.said = n; webSay(`${n} kilomètre${n > 1 ? "s" : ""}. Dernier kilomètre, ${spoken(c.splits[n - 1])}. Temps, ${spoken(c.moving)}.`); vib([200, 100, 200]); }
  if (g && !G.half && c.dist >= g / 2) { G.half = 1; webSay("Mi-parcours. Si tu fais un aller-retour, c'est le moment de faire demi-tour."); }
  if (g && !G.full && c.dist >= g) { G.full = 1; webSay("Objectif atteint, bravo !"); }
}
function webLive() { if (!runCfg().live || isInvisible(state.me) || !runFix || Date.now() - (G.liveAt || 0) < 20000) return; G.liveAt = Date.now(); apiAuth(`loc/${grpKey()}/${encodeURIComponent(state.me)}`, { lat: runFix.lat, lon: runFix.lon, acc: runFix.acc, until: Date.now() + 15 * 6e4, run: { km: G.calc.dist / 1000, s: G.calc.moving, p: G.calc.paused } }).catch(() => {}); }
function liveStop() { if (locSharing()) { locSend(true); return; } apiAuth(`loc/${grpKey()}/${encodeURIComponent(state.me)}`, { stop: 1 }).then(() => locFetch()).catch(() => {}); }

/* ---------- la carte ---------- */
async function mapLib() {
  if (window.L) return true;
  if (!document.querySelector('link[href*="leaflet"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.appendChild(l); }
  try { await loadScript("https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"); } catch (e) {} return !!window.L;
}
async function runMap(el, center, zoom) {
  if (!(await mapLib()) || !el.isConnected) return null; el.innerHTML = "";
  runMaps.filter(m => !m.getContainer().isConnected).forEach(mapKill);
  const m = L.map(el, { zoomControl: false, attributionControl: true, preferCanvas: true }).setView(center ? center.slice(0, 2) : [48.955, 2.545], zoom || 15); m.attributionControl.setPrefix("");
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, className: "run-tiles", attribution: "© OpenStreetMap" }).addTo(m); runMaps.push(m); return m;
}
// on retire les tracés avant le moteur de dessin (sinon Leaflet redessine dans le vide), et on libère les cartes des fenêtres fermées
let runMaps = [];
function mapKill(m) { runMaps = runMaps.filter(x => x !== m); try { m.stop(); m.eachLayer(l => { if (!(l instanceof L.Renderer)) m.removeLayer(l); }); m.off(); m.remove(); } catch (e) {} }
// dessin sans carte (hors ligne, listes, image à partager)
function traceSvg(lines, w, h, cls) {
  const all = lines.flat(); if (all.length < 2) return ""; const c = Math.cos(all[0][0] * Math.PI / 180); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; all.forEach(p => { const x = p[1] * c, y = -p[0]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const k = Math.min((w - 10) / ((x1 - x0) || 1e-9), (h - 10) / ((y1 - y0) || 1e-9)), ox = (w - (x1 - x0) * k) / 2, oy = (h - (y1 - y0) * k) / 2;
  return `<svg class="${cls || "run-mini"}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${lines.map(l => `<polyline points="${l.map(p => `${((p[1] * c - x0) * k + ox).toFixed(1)},${((-p[0] - y0) * k + oy).toFixed(1)}`).join(" ")}" fill="none" stroke="var(--lime)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</svg>`;
}
const PCOL = ["#a78bfa", "#8fb8ff", "#8fd3ff", "#a8e6b8", "#c6f19d"];   // lent → rapide
function paceLines(T) {   // morceaux coloriés selon l'allure
  if (T.length < 3) return []; const v = []; let i0 = 0;
  for (let i = 0; i < T.length; i++) { while (i - i0 > 1 && T[i][4] - T[i0][4] > 120) i0++; const s = T[i][2] - T[i0][2]; v.push(s > 0 ? (T[i][4] - T[i0][4]) / s : 0); } v[0] = v[1];
  const mo = T[T.length - 1][4] / (T[T.length - 1][3] || 1), q = [.88, .96, 1.04, 1.12].map(f => f * mo), b = v.map(x => q.filter(y => x > y).length), out = []; let cur = { c: b[0], p: [T[0]] };
  for (let i = 1; i < T.length; i++) { cur.p.push(T[i]); if (b[i] !== cur.c && cur.p.length > 6) { out.push(cur); cur = { c: b[i], p: [T[i]] }; } } if (cur.p.length > 1) out.push(cur); return out;
}

/* ---------- écran de course ---------- */
function runOv() { let o = document.getElementById("run-ov"); if (!o) { o = document.createElement("div"); o.id = "run-ov"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Course GPS"); o.addEventListener("click", runClick); document.body.appendChild(o); } return o; }
function runOpen() {
  if (!isMe()) { toast("Choisis d'abord ton prénom"); return; }
  if (G) { runShow("run"); return; }
  const m = runMode();
  if (m === "none") { toast("Ce téléphone ne donne pas sa position"); return; }
  if (m === "old") {
    openSheet(`<p class="eyebrow">Course GPS</p><h3 id="sheet-h" style="margin-top:6px">📲 Une installation, une seule fois</h3><p class="small muted" style="margin-top:8px">Pour suivre ta course <b style="color:var(--ink)">écran éteint, téléphone en poche</b>, il faut la nouvelle appli Android. Elle s'installe par-dessus : tu ne perds rien.</p>
      <div class="acts"><button type="button" class="btn primary" data-act="upapk">Installer</button><button type="button" class="btn ghost" data-act="run" data-id="${esc(state.me)}">Noter une course à la main</button><button type="button" class="btn ghost" data-close>Plus tard</button></div>`); return;
  }
  runShow("ready");
}
function runShow(v) {
  runView = v; const o = runOv(); o.classList.add("on"); document.body.classList.add("run-open"); runLock = false; runFollow = true; if (runMapO) { mapKill(runMapO.m); runMapO = null; }
  if (v === "ready") { if (NATIVE) { const s = natStatus(); if (s.perm === "ok") NATIVE.runProbe(true); } else webWatch(true); }
  runDraw(); runTickOn(); runPill();
}
function runHide() {
  if (runView === "ready") { if (NATIVE) { try { NATIVE.runProbe(false); } catch (e) {} } else if (!G) webWatch(false); }
  if (runMapO) { mapKill(runMapO.m); runMapO = null; }
  runView = ""; runCount = 0; const o = document.getElementById("run-ov"); if (o) { o.classList.remove("on"); o.innerHTML = ""; } document.body.classList.remove("run-open"); if (!G) keepAwake(false); hardRender(); runPill();
}
function runTickOn() { if (!runTick) runTick = setInterval(runTickF, 1000); }
function runTickF() {
  if (!G && !runView) { clearInterval(runTick); runTick = null; return; }
  if (G && !document.hidden && runView !== "end") runPull();
  if (runView === "ready") runReadyTick(); else if (runView === "run") runLiveTick();
  runPill();
}
const RGOALS = [[0, "Libre"], [3, "3 km"], [5, "5 km"], [10, "10 km"], [21.1, "Semi"]];
function runDraw() {
  const o = runOv(), c = runCfg(), web = runMode() === "web";
  if (runView === "ready") {
    o.innerHTML = `<div class="ro-map" id="ro-map"></div><button type="button" class="ro-x" data-r="close" aria-label="Fermer">✕</button><div class="ro-gps" id="ro-gps"></div>
      <div class="ro-panel"><p class="lbl">Objectif</p><div class="ro-chips" role="group" aria-label="Objectif">${RGOALS.map(([k, l]) => `<button type="button" data-r="goal" data-v="${k}" aria-pressed="${c.goal === k}">${l}</button>`).join("")}</div>
        <button type="button" class="ro-sw" data-r="voice" aria-pressed="${c.voice}"><span><b>🗣️ La voix à chaque km</b><small>Ton temps, ton allure, et le demi-tour à mi-parcours</small></span><i></i></button>
        <button type="button" class="ro-sw" data-r="live" aria-pressed="${c.live}"><span><b>📍 En direct pour les potes</b><small>${isInvisible(state.me) ? "Impossible en mode invisible" : "Ils te voient sur la carte pendant la course, jamais après"}</small></span><i></i></button>
        ${web ? `<p class="xs ro-warn">${/iPhone|iPad/.test(navigator.userAgent) ? "Sur iPhone" : "Dans le navigateur"}, garde l'écran allumé et l'appli ouverte pendant la course : sinon le suivi se coupe.</p>` : ""}
        <button type="button" class="ro-go" data-r="start" id="ro-go">Démarrer</button></div><div class="ro-count" id="ro-count" hidden></div>`;
    runReadyTick(); runMapReady(); return;
  }
  if (runView === "run") {
    o.innerHTML = `<div class="ro-map" id="ro-map"></div><button type="button" class="ro-x" data-r="min" aria-label="Réduire">⌄</button><div class="ro-gps" id="ro-gps"></div><button type="button" class="ro-rec" data-r="recenter" id="ro-rec" hidden>◎ Recentrer</button>
      <div class="ro-panel ro-live"><div class="ro-big"><b id="ro-km">0,00</b><span>km</span></div><div class="ro-goal" id="ro-goal" hidden><i></i></div>
        <div class="ro-3"><div><b id="ro-t">0:00</b><small>temps</small></div><div><b id="ro-p">–:––</b><small>allure /km</small></div><div><b id="ro-a">–:––</b><small>moyenne /km</small></div></div>
        <div class="ro-btns" id="ro-btns"></div></div><div class="ro-lock" id="ro-lock" hidden><b>🔒 Écran verrouillé</b><button type="button" class="ro-hold" data-hold="unlock"><i></i><span>Maintiens pour déverrouiller</span></button></div>`;
    runShown = 0; runBtns(); runLiveTick(); runMapLive(); return;
  }
}
function runBtns() {
  const b = $("#ro-btns"); if (!b || !G) return; const p = G.calc.paused; b.dataset.p = p ? 1 : 0;
  b.innerHTML = p ? `<button type="button" class="ro-hold end" data-hold="end"><i></i><span>Maintiens pour terminer</span></button><button type="button" class="ro-go" data-r="resume">Reprendre</button>` : `<button type="button" class="ro-round" data-r="lock" aria-label="Verrouiller l'écran">🔒</button><button type="button" class="ro-go pause" data-r="pause">Pause</button>`;
}
function runGpsState() {
  if (NATIVE) { const s = natStatus(); if (s.fix) runFix = s.fix; if (s.perm !== "ok") return { k: "perm", s }; if (!s.gps) return { k: "off" }; }
  if (runFix && runFix.err) return { k: "perm" };
  if (!runFix || Date.now() - runFix.t > 12000 || runFix.acc > 500) return { k: "wait" };
  return { k: runFix.acc <= 12 ? "ok" : runFix.acc <= 35 ? "mid" : "bad", acc: runFix.acc };
}
function runReadyTick() {
  const g = runGpsState(), e = $("#ro-gps"); if (!e) return;
  const T = { perm: `<button type="button" data-r="perm">📍 Autoriser la position</button>`, off: `<button type="button" data-r="gpson">📍 Allume la localisation</button>`, wait: "<i class='w'></i>Recherche du GPS…", bad: "<i class='w'></i>GPS faible, mets-toi dehors", mid: "<i class='m'></i>GPS moyen", ok: "<i class='o'></i>GPS prêt" }[g.k];
  if (e.innerHTML !== T) e.innerHTML = T;
  if (runFix && runFix.lat && runMapO && runMapO.me) { runMapO.me.setLatLng([runFix.lat, runFix.lon]); if (!runMapO.c) { runMapO.c = 1; runMapO.m.setView([runFix.lat, runFix.lon], 16); } }
}
async function runMapReady() { const el = $("#ro-map"); if (!el) return; const f = runFix && runFix.lat ? [runFix.lat, runFix.lon] : null, m = await runMap(el, f, f ? 16 : 12); if (!m) return; if (runView !== "ready") { mapKill(m); return; } runMapO = { m, c: f ? 1 : 0, me: L.marker(f || [0, 0], { icon: L.divIcon({ className: "ro-me", iconSize: [22, 22] }) }).addTo(m) }; runReadyTick(); }
async function runMapLive() {
  const el = $("#ro-map"); if (!el || !G) return; const T = G.calc.track, p = T.length ? T[T.length - 1].slice(0, 2) : runFix && runFix.lat ? [runFix.lat, runFix.lon] : null, m = await runMap(el, p, 16);
  if (!m) { runMapO = null; return; } if (runView !== "run" || !G) { mapKill(m); return; }
  runMapO = { m, n: 0, line: L.polyline([], { color: "#c6f19d", weight: 6, opacity: .95 }).addTo(m), me: L.marker(p || [0, 0], { icon: L.divIcon({ className: "ro-me", iconSize: [22, 22] }) }).addTo(m) };
  m.on("dragstart", () => { runFollow = false; const r = $("#ro-rec"); if (r) r.hidden = false; }); runLiveTick();
}
function runLiveTick() {
  if (!G || !$("#ro-km")) return; const c = G.calc, now = Date.now(), T = c.track, last = T.length ? T[T.length - 1] : null, cfg = runCfg();
  let mv = c.moving; if (last && !c.paused) mv += Math.min(5, Math.max(0, (now - c.t0) / 1000 - last[2])); runShown = Math.max(runShown, mv); if (runShown - mv > 6) runShown = mv;
  const set = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
  set("#ro-km", kmTxt(c.dist)); set("#ro-t", rclk(c.t0 < 0 ? 0 : runShown)); set("#ro-p", pTxt(c.pace(now))); set("#ro-a", c.dist > 50 ? pTxt(c.moving / c.dist * 1000) : "–:––");
  const gl = $("#ro-goal"); if (gl) { gl.hidden = !cfg.goal; if (cfg.goal) gl.firstChild.style.width = Math.min(100, c.dist / cfg.goal / 10) + "%"; }
  const b = $("#ro-btns"); if (b && b.dataset.p !== (c.paused ? "1" : "0")) runBtns();
  const g = runGpsState(), e = $("#ro-gps"); if (e) { const stop = last && !c.paused && (now - c.t0) / 1000 - last[2] > 10 && g.k === "ok"; const t = c.paused ? "⏸ En pause" : g.k === "off" ? "⚠️ GPS coupé" : g.k === "wait" ? "<i class='w'></i>Recherche du GPS…" : g.k === "bad" ? "<i class='w'></i>GPS faible" : stop ? "À l'arrêt, le temps attend" : cfg.live ? "📍 En direct" : ""; if (e.innerHTML !== t) e.innerHTML = t; e.hidden = !t; }
  if (runMapO && last) { const R = runMapO; if (T.length > R.n) { for (let i = R.n; i < T.length; i++) R.line.addLatLng([T[i][0], T[i][1]]); R.n = T.length; R.me.setLatLng([last[0], last[1]]); if (runFollow) R.m.panTo([last[0], last[1]], { animate: true }); } }
  else if (!runMapO && last && !window.L) { const el = $("#ro-map"); if (el && (!el.dataset.n || T.length - el.dataset.n > 8)) { el.dataset.n = T.length; el.innerHTML = traceSvg([T], 360, 300, "run-off"); } }
}
/* ---------- boutons de l'écran ---------- */
async function runClick(ev) {
  const b = ev.target.closest("[data-r]"); if (!b || runLock) return; ev.stopPropagation(); const r = b.dataset.r;
  if (r === "close") { if (runCount) { runCount = 0; $("#ro-count").hidden = true; return; } runHide(); }
  else if (r === "min") runHide();
  else if (r === "goal") { runSetCfg({ goal: +b.dataset.v }); runOv().querySelectorAll('[data-r="goal"]').forEach(x => x.setAttribute("aria-pressed", x === b)); }
  else if (r === "voice" || r === "live") { if (r === "live" && isInvisible(state.me)) { toast("Tu es en mode invisible : désactive-le d'abord"); return; } const v = !runCfg()[r]; runSetCfg({ [r]: v }); b.setAttribute("aria-pressed", v); }
  else if (r === "perm") { if (NATIVE) NATIVE.runPerm(); else toast("Autorise la position pour ce site dans les réglages du téléphone"); }
  else if (r === "gpson") NATIVE.runGps();
  else if (r === "start") runStart();
  else if (r === "pause") runPause(true);
  else if (r === "resume") runPause(false);
  else if (r === "recenter") { runFollow = true; b.hidden = true; const T = G && G.calc.track; if (runMapO && T && T.length) runMapO.m.setView(T[T.length - 1].slice(0, 2), 16); }
  else if (r === "lock") { runLock = true; $("#ro-lock").hidden = false; }
  else if (r === "save") runSave(); else if (r === "trash") runTrash();
  else if (r === "type") { G.type = b.dataset.v; runOv().querySelectorAll('[data-r="type"]').forEach(x => x.setAttribute("aria-pressed", x === b)); }
  else if (r === "share") { const v = !runCfg().share; runSetCfg({ share: v }); b.setAttribute("aria-pressed", v); }
}
window.__runPerm = v => { if (v === "ok") { try { NATIVE.runProbe(true); } catch (e) {} } else if (v === "approx") { toast("Choisis « Position précise », sinon la distance sera fausse"); } else if (v === "never") { toast("Active la position dans les réglages de l'appli"); try { NATIVE.appSettings(); } catch (e) {} } if (runView === "ready") runReadyTick(); };
let holdT = null;
document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest("[data-hold]"); if (!b) return; b.classList.add("h"); clearTimeout(holdT); holdT = setTimeout(() => { b.classList.remove("h"); vib(60); if (b.dataset.hold === "end") runEnd(); else { runLock = false; $("#ro-lock").hidden = true; } }, 900); });
["pointerup", "pointercancel", "pointerleave"].forEach(t => document.addEventListener(t, () => { clearTimeout(holdT); document.querySelectorAll("[data-hold].h").forEach(b => b.classList.remove("h")); }));
document.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest("[data-hold]")) e.preventDefault(); });
async function runStart() {
  if (runCount || G) return; const g = runGpsState();
  if (g.k === "perm") { if (NATIVE) NATIVE.runPerm(); else toast("Autorise la position pour ce site"); return; }
  if (g.k === "off") { NATIVE.runGps(); return; }
  if (g.k !== "ok" && g.k !== "mid") { const v = await ask("Le GPS ne te trouve pas encore. Les premiers mètres risquent de manquer.", [{ label: "Attendre un peu", value: false, cls: "primary" }, { label: "Partir quand même", value: true }]); if (!v || G || runView !== "ready") return; }
  if (NATIVE && typeof NATIVE.batteryOk === "function" && !NATIVE.batteryOk() && !state.runBatt) { state.runBatt = 1; save(true); const v = await ask("Pour que ton téléphone ne coupe pas la course écran éteint, autorise l'appli à rester active (batterie).", [{ label: "Autoriser", value: true, cls: "primary" }, { label: "Plus tard", value: false }]); if (v) { NATIVE.askBattery(); return; } }
  if (NATIVE && natStatus().eco) { const v = await ask("Ton téléphone est en économie de batterie : il peut couper le GPS quand l'écran s'éteint. Désactive-la avant de partir.", [{ label: "Je la désactive", value: false, cls: "primary" }, { label: "Partir quand même", value: true }]); if (!v) return; }
  const e = $("#ro-count"); if (!e || G || runView !== "ready") return; runCount = 3; e.hidden = false; keepAwake(true);
  const go = () => { if (!runCount || runView !== "ready") return; e.textContent = runCount; vib(40); setTimeout(() => { if (!runCount || runView !== "ready") return; if (--runCount) go(); else { e.hidden = true; runBegin(); } }, 1000); }; go();
}
function runBegin() {
  const id = uid(), now = Date.now();
  if (NATIVE) {
    const r = NATIVE.runStart(runConfJson(id)); try { NATIVE.runProbe(false); } catch (e) {}
    if (r !== "ok") { toast(r === "gps" ? "Allume la localisation" : r === "perm" || r === "approx" ? "Autorise la position précise" : "Impossible de démarrer (" + r + ")"); return; }
    G = { src: "native", id, calc: new RunCalc(), off: 0, start: now };
  } else { G = { src: "web", id, calc: new RunCalc(), start: now, buf: [], savedAt: now }; webWatch(true); webSay("C'est parti"); }
  if (runCfg().live && !isInvisible(state.me)) publish({ k: "evt", n: `🏃 ${meM().name} part courir : suis-le en direct sur la carte (Équipe)` }).then(() => relayPush()).catch(() => {});
  vib([80, 60, 200]); runShow("run");
}
function runPause(on) { if (!G) return; if (G.src === "native") { NATIVE.runPause(on); runPull(); } else { webLine((on ? "P," : "R,") + Date.now()); webSave(); webSay(on ? "Pause" : "C'est reparti"); } vib(40); runBtns(); runLiveTick(); runPill(); }

/* ---------- fin de course ---------- */
function runEnd() {
  if (!G) return; runPull();
  if (!G.calc.paused) { if (G.src === "native") { NATIVE.runPause(true); runPull(); } else webLine("P," + Date.now()); }
  if (G.src === "native") { NATIVE.runStop(); runPull(); } else { webWatch(false); webSave(); }
  if (runCfg().live) liveStop();
  runEndView();
}
function runEndView() {
  if (!G) return; runView = "end"; if (runMapO) { mapKill(runMapO.m); runMapO = null; }
  const c = G.calc, cfg = runCfg(), o = runOv(), km = c.dist / 1000, fast = km > .3 && c.dist / Math.max(1, c.moving) > 6.5, short = c.dist < 100; o.classList.add("on"); document.body.classList.add("run-open"); const rk = runWalk(c.track); G.type = G.type || runKind(km, rk);
  const m = maskTrack(c.track).length;
  o.innerHTML = `<div class="ro-map" id="ro-map">${traceSvg([c.track], 360, 300, "run-off")}</div>
    <div class="ro-panel ro-end"><h2>${short ? "Trop court pour compter" : fast ? "C'était du vélo ? 🚴" : km >= 10 ? "Énorme 🔥" : "Bien joué 👏"}</h2>
      <div class="ro-3"><div><b>${kmTxt(c.dist)}</b><small>km</small></div><div><b>${rclk(c.moving)}</b><small>temps</small></div><div><b>${c.dist > 50 ? pTxt(c.moving / km) : "–:––"}</b><small>allure /km</small></div></div>
      ${short ? `<p class="small muted">Moins de 100 m enregistrés.</p>` : fast ? `<p class="small muted">Plus de 23 km/h de moyenne : je ne peux pas compter ça comme une course à pied. Tu peux la garder en vélo.</p>` : `<div class="ro-chips" role="group" aria-label="Type">${["foot", "frac", "long", "mix", "walk"].map(k => `<button type="button" data-r="type" data-v="${k}" aria-pressed="${G.type === k}">${RLAB()[k]}</button>`).join("")}</div>
      ${rk > .1 && km - rk > .1 ? `<p class="small muted" style="margin:0">Couru <b style="color:var(--ink)">${fmt(rk, 1)} km</b>, marché <b style="color:var(--ink)">${fmt(km - rk, 1)} km</b></p>` : ""}
      ${isInvisible(state.me) || !m ? "" : `<button type="button" class="ro-sw" data-r="share" aria-pressed="${cfg.share}"><span><b>🗺️ Montrer le tracé aux potes</b><small>Les 250 m autour du départ et de l'arrivée sont cachés</small></span><i></i></button>`}`}
      ${short ? "" : `<button type="button" class="ro-go" data-r="save">${fast ? "Garder en vélo" : "Enregistrer"}</button>`}<button type="button" class="btn ghost block" data-r="trash">Supprimer</button></div>`;
  runMap($("#ro-map"), c.track.length ? c.track[0].slice(0, 2) : null).then(M => { if (!M) return; if (runView !== "end") { mapKill(M); return; } runMapO = { m: M }; if (c.track.length > 1) drawTrack(M, c.track, [30, 30]); }); runPill();
}
function drawTrack(M, T, padd) { const g = L.featureGroup(paceLines(T).map(s => L.polyline(s.p.map(p => [p[0], p[1]]), { color: PCOL[s.c], weight: 5, opacity: .95, lineJoin: "round" }))).addTo(M); const dot = (p, c) => L.circleMarker([p[0], p[1]], { radius: 7, color: "#0a0b09", weight: 3, fillColor: c, fillOpacity: 1 }).addTo(M); dot(T[0], "#fff"); dot(T[T.length - 1], "#c6f19d"); if (g.getLayers().length) M.fitBounds(g.getBounds(), { padding: padd || [24, 24], animate: false }); }
async function runTrash() { if (!(await ask("Supprimer cette course ? Elle sera perdue.", [{ label: "Supprimer", value: true, cls: "danger" }, { label: "Annuler", value: false, cls: "ghost" }]))) return; runForget(); toast("Course supprimée"); runHide(); }
function runForget() { if (G && G.src === "native") try { NATIVE.runStop(); NATIVE.runClear(); } catch (e) {} else curPut(null).catch(() => {}); G = null; webWatch(false); }
async function runSave() {
  if (!G || G.saving) return; G.saving = true; const c = G.calc, m = meM(), km = Math.floor(c.dist / 10) / 100, s = Math.round(c.moving), d = dKey(new Date(c.t0 > 0 ? c.t0 : G.start)), fast = km > .3 && c.dist / Math.max(1, c.moving) > 6.5;
  const T = c.track.map(p => [+p[0].toFixed(6), +p[1].toFixed(6), Math.round(p[2] * 10) / 10, Math.round(p[3] * 10) / 10, Math.round(p[4] * 10) / 10, Math.round(p[5] * 10) / 10]);
  if (fast) { m.cardio = (m.cardio || []).concat({ d, t: "velo", min: Math.max(1, Math.round(s / 60)), km: Math.round(km * 10) / 10 }).slice(-200); touch(m); save(true); schedulePush(500); runForget(); toast("🚴 Vélo noté"); runHide(); return; }
  const be = {}; [1, 5, 10].forEach(k => { const b = bestEffort(T, k * 1000); if (b) be[k] = b; });
  const r = { id: G.id, mid: state.me, d, km, s, type: G.type || "foot", gps: 1, el: Math.round(c.elapsed(c.tEnd)), up: Math.round(c.gain), be, rk: Math.min(km, runWalk(T)), ts: c.t0 }, share = runCfg().share && !isInvisible(state.me), old = allRuns(state.me).filter(x => !x.walk);
  try { await runPut({ id: r.id, mid: r.mid, ts: c.t0, T, sp: c.splits.map(x => Math.round(x)) }); }
  catch (e) { G.saving = false; const v = await ask("Le tracé ne peut pas être gardé sur ce téléphone (plus de place ?). Enregistrer juste la distance et le temps ?", [{ label: "Oui", value: true, cls: "primary" }, { label: "Attendre", value: false }]); if (!v) return; }
  state.runs = (state.runs || []).filter(x => x.id !== r.id).concat(r); save(true); schedulePush(500);
  const rec = [5, 10].filter(k => { const o = runRecord(old, k); return be[k] && o && be[k] < o.p * k - 1; });
  runForget(); runHide(); confetti(["#c6f19d", "#8fd3ff", "#ffffff"]);
  const n = `${m.name} a ${r.type === "walk" ? "marché" : r.type === "mix" ? "couru et marché" : "couru"} ${fmt(km, 2)} km (${pTxt(s / km)} /km)${rec.length ? ` : record sur ${rec[rec.length - 1]} km 🏅` : ""}`;
  if (isInvisible(state.me)) publish({ k: "run", run: r }); else publish({ k: "run", run: r, n }).then(() => relayPush()).catch(() => {});
  if (share) { const ok = await runShareTrack(r.id, true); if (!ok) toast("Tracé pas envoyé : tu pourras le partager plus tard depuis la course"); }
  toast(rec.length ? `🏅 Record sur ${rec[rec.length - 1]} km !` : r.type === "walk" ? "🚶 Marche enregistrée" : "🏃 Course enregistrée"); try { checkTrophies(state.me); } catch (e) {}
  runDetail(r.id); runsFetch(true).then(() => segScan([r.id]));
}
async function runShareTrack(id, on) {
  try {
    if (!on) await apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}`, { untrack: id });
    else { const o = await runGet(id); if (!o) return false; const p = maskTrack(o.T).map(l => polyEnc(thin(l, 4))).filter(x => x.length >= 4); if (!p.length) { toast("Course trop près de ton départ : rien à montrer"); return false; } await apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}`, { track: { id, p: p.slice(0, 40), sp: o.sp } }); }
    const s = new Set(RG.shared); on ? s.add(id) : s.delete(id); RG.shared = [...s]; return true;
  } catch (e) { return false; }
}

/* ---------- pastille pendant la course ---------- */
function runPill() {
  let p = document.getElementById("run-pill"); const on = G && !runView; if (!on) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement("button"); p.id = "run-pill"; p.type = "button"; p.onclick = () => runShow("run"); document.body.appendChild(p); }
  const t = `${G.calc.paused ? "⏸" : "🏃"} ${kmTxt(G.calc.dist)} km · ${rclk(G.calc.moving)}`; if (p.textContent !== t) p.textContent = t;
}
/* ---------- reprise après une coupure ---------- */
async function runRecover() {
  if (G || !isMe()) return; const m = runMode();
  if (m === "native") {
    const s = natStatus(); if (!s.on && !s.bytes) return;
    G = { src: "native", id: s.id || uid(), calc: new RunCalc(), off: 0, start: s.start || Date.now() }; runPull();
    if (s.on) { if (!s.alive) { const r = NATIVE.runStart(""); if (r === "ok") toast("🏃 Ta course continue"); else toast("Ta course est en attente : vérifie la localisation"); } runShow("run"); }
    else if (G.calc.dist >= 100) runEndView(); else { runForget(); }
    return;
  }
  if (m !== "web") return; let c = null; try { c = await curGet(); } catch (e) {} if (!c || !c.lines || G) return;
  const calc = new RunCalc(), buf = c.lines.split("\n"); buf.forEach(l => calc.line(l)); if (calc.dist < 100) { curPut(null).catch(() => {}); return; }
  if (!calc.paused) { const l = "P," + calc.tEnd; buf.push(l); calc.line(l); }
  G = { src: "web", id: c.id, calc, start: c.start, buf, savedAt: 0, said: calc.splits.length };
  if (Date.now() - calc.tEnd < 3 * 36e5) { webWatch(true); toast("Ta course est en pause : reprends ou termine"); runShow("run"); } else runEndView();
}
document.addEventListener("visibilitychange", () => { if (!G) return; if (document.hidden) webSave(); else { runPull(); if (runView === "run") { if (!NATIVE) keepAwake(true); runLiveTick(); } } });

/* ---------- segments et tracés du groupe ---------- */
let RG = { segs: [], shared: [], at: 0 };
async function runsFetch(force) { if (!isMe() || (!force && Date.now() - RG.at < 120000)) return; RG.at = Date.now(); try { const j = await apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}`); RG.segs = j.segs || []; RG.shared = j.shared || []; } catch (e) { RG.at = 0; } }
// cherche les passages sur les segments : la nouvelle course, ou toutes les anciennes pour un nouveau segment
async function segScan(ids, quiet) {
  if (!isMe() || isInvisible(state.me) || !RG.segs.length) return; const done = state.segDone || {}, eff = []; let L = []; try { L = (await runAll()) || []; } catch (e) { return; }
  L = L.filter(o => o.mid === state.me && (state.runs || []).some(r => r.id === o.id));
  for (const g of RG.segs) { const S = polyDec(g.p), fresh = !done[g.id]; for (const o of L) { if (!fresh && !(ids || []).includes(o.id)) continue; const s = segMatch(o.T, S, g.km); if (s) eff.push({ seg: g.id, run: o.id, s: Math.round(s * 10) / 10, d: dKey(new Date(o.ts)) }); } }
  if (eff.length) { try { const j = await apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}`, { eff, quiet: !!quiet }); RG.segs = j.segs || RG.segs; if (j.firsts && j.firsts.length) { toast(`🥇 1re place sur « ${j.firsts[0].n} » !`); confetti(["#ffcf5c", "#ffffff"]); } } catch (e) { return; } }
  state.segDone = Object.fromEntries(RG.segs.map(g => [g.id, 1])); save(true); const x = document.getElementById("rd-segs"); if (x) x.outerHTML = segOfRun(x.dataset.id);
}
const segRank = (g, mid) => g.top.findIndex(t => t.mid === mid) + 1, MEDAL = ["🥇", "🥈", "🥉"];
function segOfRun(id) {
  const L = RG.segs.map(g => ({ g, t: g.top.find(t => t.run === id) })).filter(x => x.t); return `<div id="rd-segs" data-id="${esc(id)}">${L.length ? `<p class="lbl" style="margin-top:16px">Segments</p>${L.map(({ g, t }) => { const k = segRank(g, t.mid); return `<button type="button" class="seg-r" data-act="segopen" data-id="${esc(g.id)}"><span>${MEDAL[k - 1] || k + "e"}</span><b>${esc(g.n)}</b><small>${rclk(t.s)}</small></button>`; }).join("")}` : ""}</div>`;
}
async function segsSheet() {
  openSheet(`<p class="eyebrow">Course</p><h3 id="sheet-h" style="margin-top:6px">🏁 Segments du groupe</h3><div id="seg-l"><p class="small muted">Chargement…</p></div><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  await runsFetch(true); segScan([], true); const e = $("#seg-l"); if (!e) return;
  e.innerHTML = RG.segs.length ? RG.segs.map(g => { const a = g.top[0], me = g.top.find(t => t.mid === state.me); return `<button type="button" class="seg-r" data-act="segopen" data-id="${esc(g.id)}"><span>🏁</span><b>${esc(g.n)}<i>${fmt(g.km, 2)} km${a ? ` · 🥇 ${esc((member(a.mid) || { name: "?" }).name)} ${rclk(a.s)}` : ""}</i></b><small>${me ? `toi ${rclk(me.s)}` : ""}</small></button>`; }).join("") : `<p class="small muted" style="margin-top:8px">Un segment, c'est un bout de parcours chronométré, comme une ligne droite du canal. Chaque fois que l'un de vous y passe, son temps est classé.</p><p class="small muted" style="margin-top:8px">Pour en créer un : ouvre une de tes courses GPS, puis « Créer un segment ».</p>`;
}
async function segOpen(id) {
  const g = RG.segs.find(x => x.id === id); if (!g) return; const mine = g.by === state.me || isLeader();
  openSheet(`<p class="eyebrow">Segment · ${fmt(g.km, 2)} km</p><h3 id="sheet-h" style="margin-top:6px">🏁 ${esc(g.n)}</h3><div class="run-map" id="seg-map">${traceSvg([polyDec(g.p)], 360, 220, "run-off")}</div>
    ${g.top.length ? g.top.map((t, i) => `<div class="line sg-l"><span>${MEDAL[i] || i + 1 + "e"} ${esc((member(t.mid) || { name: "?" }).name)}<small>${esc(shortDate(t.d))}</small></span><span style="text-align:right"><b>${rclk(t.s)}</b><small>${pTxt(t.s / g.km)} /km</small></span></div>`).join("") : `<p class="small muted" style="margin-top:10px">Personne n'a encore de temps ici. Passe dessus en course GPS, c'est automatique.</p>`}
    <div class="acts">${mine ? `<button type="button" class="btn danger" data-act="segdel" data-id="${esc(id)}">Supprimer le segment</button>` : ""}<button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  const el = $("#seg-map"), P = polyDec(g.p), M = await runMap(el, P[0], 14); if (M) { const l = L.polyline(P, { color: "#c6f19d", weight: 5 }).addTo(M); M.fitBounds(l.getBounds(), { padding: [20, 20], animate: false }); }
}
let segN = null;   // segment en cours de création { id, T, a, b, M, l }
async function segNew(id) {
  const o = await runGet(id).catch(() => null); if (!o) { toast("Le tracé n'est pas sur ce téléphone"); return; } const T = o.T, tot = T[T.length - 1][4];
  // jamais à moins de 250 m du départ ou de l'arrivée de la course : tout le groupe verra le segment
  const ok = T.filter(p => distM(p, T[0]) > RUN_HIDE && distM(p, T[T.length - 1]) > RUN_HIDE); if (ok.length < 2 || ok[ok.length - 1][4] - ok[0][4] < 250) { toast("Course trop courte pour en faire un segment"); return; }
  const lo = ok[0][4], hi = ok[ok.length - 1][4]; segN = { id, T, a: lo, b: Math.min(hi, lo + Math.max(1000, (hi - lo) / 2)), lo, hi };
  openSheet(`<p class="eyebrow">Nouveau segment</p><h3 id="sheet-h" style="margin-top:6px">🏁 Choisis le bout de parcours</h3><div class="run-map" id="seg-map"></div><p class="small" id="seg-km" style="margin-top:10px"></p>
    <label class="lbl" for="seg-a" style="margin-top:8px">Début</label><input type="range" class="run-rg" id="seg-a" min="${Math.ceil(lo)}" max="${Math.floor(hi)}" step="10" value="${Math.round(segN.a)}"><label class="lbl" for="seg-b" style="margin-top:8px">Fin</label><input type="range" class="run-rg" id="seg-b" min="${Math.ceil(lo)}" max="${Math.floor(hi)}" step="10" value="${Math.round(segN.b)}">
    <label class="lbl" for="seg-n" style="margin-top:12px">Nom</label><input class="input" id="seg-n" maxlength="40" placeholder="Ligne droite du canal"><p class="xs muted" style="margin-top:8px">Tout le groupe verra ce bout de parcours et son classement. Les 250 m autour de ton départ et de ton arrivée ne peuvent pas être choisis.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="segsave">Créer le segment</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
  segRange(); const M = await runMap($("#seg-map"), T[0].slice(0, 2), 14); if (!M || !segN) return; const base = L.polyline(T.map(p => [p[0], p[1]]), { color: "#646d5f", weight: 4 }).addTo(M); M.fitBounds(base.getBounds(), { padding: [20, 20], animate: false }); segN.l = L.polyline([], { color: "#c6f19d", weight: 6 }).addTo(M); segRange();
}
function segRange() { if (!segN) return; const a = $("#seg-a"), b = $("#seg-b"); if (!a || !b) return; segN.a = Math.min(+a.value, +b.value); segN.b = Math.max(+a.value, +b.value); segN.P = segN.T.filter(p => p[4] >= segN.a && p[4] <= segN.b); const e = $("#seg-km"), k = segN.P.length > 1 ? segN.P[segN.P.length - 1][4] - segN.P[0][4] : 0; if (e) e.innerHTML = `<b>${fmt(k / 1000, 2)} km</b>, du km ${fmt(segN.a / 1000, 1)} au km ${fmt(segN.b / 1000, 1)}`; if (segN.l) segN.l.setLatLngs(segN.P.map(p => [p[0], p[1]])); }
document.addEventListener("input", e => { if (e.target.id === "seg-a" || e.target.id === "seg-b") segRange(); });
async function segSave(b) {
  if (!segN || b.disabled) return; const n = $("#seg-n").value.trim(), P = segN.P || [], km = P.length > 1 ? (P[P.length - 1][4] - P[0][4]) / 1000 : 0; if (n.length < 2) { toast("Donne-lui un nom"); return; } if (km < .2) { toast("200 m minimum"); return; }
  b.disabled = true; try { const j = await apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}`, { seg: { n, km, p: polyEnc(thin(P, 4)) } }); RG.segs = j.segs || RG.segs; await segScan([segN.id], true); segN = null; toast("🏁 Segment créé"); if (!isInvisible(state.me)) publish({ k: "evt", n: `🏁 ${meM().name} a créé le segment « ${n} » (${fmt(km, 1)} km)` }).then(() => relayPush()).catch(() => {}); segOpen(j.id); } catch (e) { b.disabled = false; toast(e.message === "full" ? "Déjà 60 segments : supprimes-en un" : "Pas de connexion, réessaie"); }
}

/* ---------- fiche d'une course ---------- */
async function runDetail(id) {
  const r = (state.runs || []).find(x => x.id === id); if (!r) { toast("Course introuvable"); return; } const me = r.mid === state.me, who = member(r.mid) || { name: "?" };
  let o = null, lines = null, sp = null; if (me) { try { o = await runGet(id); } catch (e) {} } if (o) { lines = [o.T]; sp = o.sp; }
  const S = [["Allure", pTxt(r.s / r.km) + " /km"], ["Vitesse", fmt(r.km / (r.s / 3600)) + " km/h"], ["Dénivelé", `${r.up || 0} m`], ["Temps total", rclk(Math.max(r.el || 0, r.s))]].concat(r.rk > .1 && r.km - r.rk > .1 ? [["Couru", fmt(r.rk, 1) + " km"], ["Marché", fmt(r.km - r.rk, 1) + " km"]] : []);
  openSheet(`<p class="eyebrow">${esc(me ? "Ta course" : who.name)} · ${esc(shortDate(r.d))}</p><h3 id="sheet-h" style="margin-top:6px">${esc(RLAB()[r.type] || "Course")}</h3>
    <div class="run-map" id="rd-map">${lines ? traceSvg(lines, 360, 240, "run-off") : `<p class="small muted" style="padding:16px">${me ? "Le tracé n'est pas sur ce téléphone." : "Chargement…"}</p>`}</div>${o ? `<div class="run-leg"><span>lent</span>${PCOL.map(c => `<i style="background:${c}"></i>`).join("")}<span>rapide</span></div>` : ""}
    <div class="grid2" style="margin-top:12px"><div class="tile"><div class="v">${fmt(r.km, 2)}<small>km</small></div><div class="k">distance</div></div><div class="tile"><div class="v">${rclk(r.s)}</div><div class="k">temps</div></div></div>
    <div class="run-4">${S.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("")}</div><div id="rd-more">${runMore(r, o, sp)}</div>${segOfRun(id)}
    <div class="acts">${me && o ? `<div class="run-acts"><button type="button" data-act="runimg" data-id="${esc(id)}"><span>📸</span>Image</button><button type="button" data-act="rungpx" data-id="${esc(id)}"><span>📤</span>Vers Strava</button><button type="button" data-act="segnew" data-id="${esc(id)}"><span>🏁</span>Créer un segment</button></div>${isInvisible(state.me) ? "" : `<button type="button" class="ro-sw" id="rd-sh" data-act="runshare" data-id="${esc(id)}" aria-pressed="${RG.shared.includes(id)}"><span><b>🗺️ Montrer le tracé aux potes</b><small>Les 250 m autour du départ et de l'arrivée sont cachés</small></span><i></i></button>`}` : ""}
    ${me ? `<button type="button" class="btn ghost" data-act="rundel" data-id="${esc(id)}">Supprimer la course</button>` : ""}<button type="button" class="btn ghost" data-close>Fermer</button></div>`);
  const el = $("#rd-map");
  if (!me) { try { const j = await apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}?id=${encodeURIComponent(id)}`); lines = j.p.map(polyDec); sp = j.sp; const x = $("#rd-more"); if (x && x.isConnected) x.innerHTML = runMore(r, null, sp); } catch (e) { if (el && el.isConnected) el.innerHTML = `<p class="small muted" style="padding:16px">${e.message === "not found" ? `${esc(who.name)} n'a pas partagé son tracé.` : "Pas de connexion."}</p>`; return; } if (el && el.isConnected) el.innerHTML = traceSvg(lines, 360, 240, "run-off"); }
  if (!lines || !el || !el.isConnected) return; const M = await runMap(el, lines[0][0].slice(0, 2), 14); if (!M) return;
  if (o) drawTrack(M, o.T); else { const g = L.featureGroup(lines.map(l => L.polyline(l, { color: "#c6f19d", weight: 5 }))).addTo(M); M.fitBounds(g.getBounds(), { padding: [24, 24], animate: false }); }
  runsFetch().then(() => { const x = document.getElementById("rd-segs"); if (x && x.dataset.id === id) x.outerHTML = segOfRun(id); const h = document.getElementById("rd-sh"); if (h && h.dataset.id === id) h.setAttribute("aria-pressed", RG.shared.includes(id)); });
}
function runMore(r, o, sp) {
  let h = ""; const be = r.be || {}; if (Object.keys(be).length > 0) h += `<p class="lbl" style="margin-top:16px">Meilleurs temps dans cette course</p><div class="run-be">${Object.entries(be).map(([k, s]) => `<span>${k} km <b>${rclk(s)}</b></span>`).join("")}</div>`;
  if (sp && sp.length) { const rest = o ? r.km - sp.length : 0, L = sp.slice(), mn = Math.min(...L), mx = Math.max(...L); h += `<p class="lbl" style="margin-top:16px">Par kilomètre</p><div class="run-sp">${L.map((s, i) => `<div><span>${i + 1}</span><i><em style="width:${(100 - 60 * (s - mn) / Math.max(40, mx - mn)).toFixed(0)}%${s === mn && L.length > 1 ? ";background:var(--lime)" : ""}"></em></i><b>${pTxt(s)}</b></div>`).join("")}${rest > .1 && o ? (() => { const s = r.s - L.reduce((a, x) => a + x, 0); return `<div><span>+${fmt(rest, 1)}</span><i></i><b>${pTxt(s / rest)}</b></div>`; })() : ""}</div>`; }
  if (o && (r.up || 0) >= 5) { const T = o.T, W = 320, H = 70, a = T.map(p => p[5]), lo = Math.min(...a), hi = Math.max(...a), sp2 = Math.max(10, hi - lo), D = T[T.length - 1][4] || 1, st = Math.max(1, Math.floor(T.length / 160)), P = T.filter((_, i) => i % st === 0).map(p => `${(p[4] / D * W).toFixed(1)},${(H - 4 - (p[5] - lo) / sp2 * (H - 12)).toFixed(1)}`); h += `<p class="lbl" style="margin-top:16px">Altitude (${Math.round(lo)} à ${Math.round(hi)} m)</p><svg class="run-alt" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,${H} ${P.join(" ")} ${W},${H}" fill="rgba(var(--acc-rgb),.18)"/><polyline points="${P.join(" ")}" fill="none" stroke="var(--lime)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; }
  return h;
}
async function runGpx(id) {
  const o = await runGet(id).catch(() => null), r = (state.runs || []).find(x => x.id === id); if (!o || !r) { toast("Le tracé n'est pas sur ce téléphone"); return; }
  const x = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="On fait quoi ?" xmlns="http://www.topografix.com/GPX/1/1"><metadata><time>${new Date(o.ts).toISOString()}</time></metadata><trk><name>Course du ${esc(shortDate(r.d))}</name><type>running</type><trkseg>\n${o.T.map(p => `<trkpt lat="${p[0]}" lon="${p[1]}"><ele>${p[5]}</ele><time>${new Date(o.ts + p[2] * 1000).toISOString()}</time></trkpt>`).join("\n")}\n</trkseg></trk></gpx>\n`, name = `course-${r.d}-${Math.round(r.km * 10) / 10}km.gpx`;
  if (NATIVE && typeof NATIVE.shareFile === "function" && NATIVE.shareFile(name, "application/gpx+xml", x)) { toast("Choisis Strava, ou importe le fichier sur strava.com"); return; }
  const f = new File([x], name, { type: "application/gpx+xml" }); try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast("Fichier téléchargé : importe-le sur strava.com");
}
async function runImage(id) {
  const o = await runGet(id).catch(() => null), r = (state.runs || []).find(x => x.id === id); if (!o || !r) return; const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"), F = '"Bricolage Grotesque", system-ui, sans-serif';
  x.fillStyle = "#0a0b09"; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W / 2, 500, 50, W / 2, 500, 700); g.addColorStop(0, "rgba(198,241,157,.16)"); g.addColorStop(1, "rgba(198,241,157,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const T = o.T, co = Math.cos(T[0][0] * Math.PI / 180), X = T.map(p => p[1] * co), Y = T.map(p => -p[0]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.min(860 / ((x1 - x0) || 1e-9), 640 / ((y1 - y0) || 1e-9)), ox = (W - (x1 - x0) * k) / 2, oy = 150 + (640 - (y1 - y0) * k) / 2; x.lineWidth = 14; x.lineCap = x.lineJoin = "round";
  paceLines(T).forEach(s => { x.strokeStyle = PCOL[s.c]; x.beginPath(); s.p.forEach((p, i) => { const a = (p[1] * co - x0) * k + ox, b = (-p[0] - y0) * k + oy; i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); });
  x.textAlign = "center"; x.fillStyle = "#f4f7f1"; x.font = `800 190px ${F}`; x.fillText(`${fmt(r.km, 2)} km`, W / 2, 1010);
  [[rclk(r.s), "temps"], [pTxt(r.s / r.km), "par km"], [`${r.up || 0} m`, "dénivelé"]].forEach(([v, l], i) => { const cx = W / 2 + (i - 1) * 330; x.fillStyle = "#c6f19d"; x.font = `750 76px ${F}`; x.fillText(v, cx, 1130); x.fillStyle = "#9aa494"; x.font = "600 34px system-ui, sans-serif"; x.fillText(l, cx, 1180); });
  x.fillStyle = "#9aa494"; x.font = "600 34px system-ui, sans-serif"; x.fillText(`${meM().name} · ${shortDate(r.d)} · On fait quoi ?`, W / 2, 1280);
  const url = c.toDataURL("image/jpeg", .92); if (NATIVE && typeof NATIVE.shareImage === "function") { try { NATIVE.shareImage(url); return; } catch (e) {} }
  try { const f = new File([await (await fetch(url)).blob()], "ma-course.jpg", { type: "image/jpeg" }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  openSheet(`<h3 id="sheet-h">📸 Ta course</h3><img src="${url}" alt="Image de ta course" style="width:100%;border-radius:16px;margin-top:10px"><div class="acts"><a class="btn primary" href="${url}" download="ma-course.jpg">Enregistrer</a><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}

/* ---------- cartes dans l'appli ---------- */
function runGoCard() {
  if (!isMe() || runMode() === "none") return ""; const rs = runsOf(state.me).filter(r => r.gps), last = rs[rs.length - 1], live = Object.entries(locItems).filter(([id, v]) => id !== state.me && v.run && member(id) && Date.now() - v.at < 5 * 6e4);
  return `<div class="card run-c"><div class="row between"><div><h3>🏃 Courir</h3><p class="small muted" style="margin-top:4px">${last ? `Dernière : ${fmt(last.km, 2)} km en ${rclk(last.s)}` : NATIVE ? "Le GPS te suit écran éteint, téléphone en poche." : "Distance, allure et tracé de ta course."}</p></div><button type="button" class="btn primary sm" data-act="rungo">${G ? "Voir" : "Courir"}</button></div>
    ${live.map(([id, v]) => `<button type="button" class="seg-r" data-act="mapopen"><span>📍</span><b>${esc(member(id).name)} court en ce moment</b><small>${fmt(v.run.km, 1)} km</small></button>`).join("")}
    <div class="run-lk">${last ? `<button type="button" class="linkbtn" data-act="runopen" data-id="${esc(last.id)}">Ma dernière course</button>` : ""}<button type="button" class="linkbtn" data-act="runlist">Toutes les courses</button><button type="button" class="linkbtn" data-act="segs">Segments</button></div></div>`;
}
async function runList() {
  const L = (state.runs || []).filter(r => r.gps && member(r.mid) && !(state.deleted || []).includes(r.id) && (r.mid === state.me || !isInvisible(r.mid))).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 60);
  let tr = {}; try { ((await runAll()) || []).forEach(o => { tr[o.id] = o.T; }); } catch (e) {}
  openSheet(`<p class="eyebrow">Course GPS</p><h3 id="sheet-h" style="margin-top:6px">🏃 Toutes les courses</h3>${L.length ? L.map(r => `<button type="button" class="run-li" data-act="runopen" data-id="${esc(r.id)}">${tr[r.id] ? traceSvg([thin(tr[r.id], 15)], 56, 56) : avatar(member(r.mid))}<span><b>${fmt(r.km, 2)} km</b><small>${esc(r.mid === state.me ? "Toi" : member(r.mid).name)} · ${esc(shortDate(r.d))}</small></span><span class="rl-r"><b>${rclk(r.s)}</b><small>${pTxt(r.s / r.km)} /km</small></span></button>`).join("") : `<p class="small muted" style="margin-top:10px">Aucune course GPS pour l'instant. La première apparaîtra ici avec sa carte.</p>`}
    <div class="acts"><button type="button" class="btn primary" data-act="rungo">Courir</button><button type="button" class="btn ghost" data-act="run" data-id="${esc(state.me)}">Noter une course à la main</button><button type="button" class="btn ghost" data-close>Fermer</button></div>`); runsFetch();
}
function runAct(act, b) {
  const id = b.dataset.id;
  switch (act) {
    case "rungo": closeSheet(null); runOpen(); return true;
    case "runopen": runDetail(id); return true;
    case "runlist": runList(); return true;
    case "segs": segsSheet(); return true;
    case "segopen": segOpen(id); return true;
    case "segnew": segNew(id); return true;
    case "segsave": segSave(b); return true;
    case "segdel": ask("Supprimer ce segment et son classement pour tout le groupe ?", [{ label: "Supprimer", value: true, cls: "danger" }, { label: "Annuler", value: false }]).then(async v => { if (!v) return; try { const j = await apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}`, { segdel: id }); RG.segs = j.segs || []; toast("Segment supprimé"); segsSheet(); } catch (e) { toast("Impossible de le supprimer"); } }); return true;
    case "runshare": { const v = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", v); runShareTrack(id, v).then(ok => { if (!ok) b.setAttribute("aria-pressed", !v); toast(ok ? (v ? "Tracé partagé avec le groupe" : "Tracé retiré") : "Pas envoyé, réessaie"); }); return true; }
    case "rungpx": runGpx(id); return true;
    case "runimg": runImage(id); return true;
  }
  return false;
}
// une course supprimée disparaît aussi du téléphone et des classements
function runGone(id) { runDrop(id).catch(() => {}); if (isMe()) apiAuth(`runs/${grpKey()}/${encodeURIComponent(state.me)}`, { rundel: id }).then(() => runsFetch(true)).catch(() => {}); }
setInterval(() => { if (!document.hidden && isMe() && ($("#ofq-map") || (tab === "seance" && Object.values(locItems).some(v => v.run)))) locFetch(); }, 25000);
