/* =================================================================
   COMPTE, SYNCHRO, NOTIFICATIONS, IA
   - Chaque téléphone garde toutes les données (localStorage).
   - ntfy.sh : canal d'équipe en direct (séances, records, absences).
   - jsonblob.com : une sauvegarde en ligne par personne, créée toute seule.
   Rien à configurer : le canal et la clé sont intégrés à l'appli.
   ================================================================= */
const NTFY = "https://ntfy.sh/";
const TOPIC = "ofq-vlp-da7d09101eaae049";
const VAPID = "BIeJUE_M9dhy1ArePw_gJk6pcEESboquagkREpMXuqr4Pa0Dr-6c-Z7o5A9ZuowPkOw5TkMDY6bnMq66F6Y_mS4";
const NATIVE = typeof window.OFQ === "object" && window.OFQ;
// adresses : la page est sur GitHub Pages, le serveur (tchat, sauvegardes, notifs) à part.
// Pour changer de serveur, il suffit de changer OFQ_API.
const APP_SITE = "https://med0san.github.io/onfaitquoi/";
const OFQ_API = "https://onfaitquoi.mohamedetsonordinateur.workers.dev/api/";
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const STANDALONE = window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);

function ensureState() {
  state.device = state.device || uid();
  state.sync = Object.assign({ dir: {}, since: null, last: 0, pushAt: 0, blobOk: null, err: "", seen: [] }, state.sync || {});
  state.offs = state.offs || [];
  state.deleted = state.deleted || [];
  state.feed = state.feed || [];
  state.subs = state.subs || {};
  state.notif = Object.assign({ on: false, hour: "17:30", asked: false }, state.notif || {});
  state.members.forEach(m => { if (m.whey == null) m.whey = m.id === "med"; if (!m.upd) m.upd = 1; if (!m.place) m.place = "salle"; });
  if (!state.group) state.group = { code: "VILLEPINTE", name: "Fitness Park Villepinte" };
  if (state.group.code === "VILLEPINTE") { if (!state.group.leader) state.group.leader = "med"; if (!Array.isArray(state.group.roster)) state.group.roster = ["med", "ilyes", "riri"]; }
  if (state.me === "all") state.me = null;
  state.joinReq = state.joinReq || {};
  state.logs.forEach(l => { if (!l.by) l.by = "?"; });
}
const owner = () => state.me && state.me !== "all" ? state.me : "dev-" + state.device;
const touch = m => { if (m) m.upd = Date.now(); };

/* ---------- ntfy ---------- */
const duoSeen = new Set();
async function publish(o) {
  o.from = owner(); o.at = Date.now(); if (typeof o.n === "string" && !o.q && /\p{L}/u.test(o.n)) publish.lastN = o.n;
  if (o.k === "prof" && o.m) o.m = Object.assign({}, o.m, { weights: (o.m.weights || []).slice(-45), meas: (o.m.meas || []).slice(-8) });
  const body = JSON.stringify(o);
  if (body.length > 3900) return false;
  try {
    const r = await fetch(NTFY, { method: "POST", body: JSON.stringify({ topic: curTopic(), message: body }) });
    return r.ok;
  } catch (e) { return false; }
}
function parseLines(txt) {
  const out = [];
  for (const line of String(txt).split("\n")) {
    if (!line.trim()) continue;
    try { const m = JSON.parse(line); if (m.event === "message") { const d = JSON.parse(m.message); d._id = m.id; d._t = m.time; out.push(d); } } catch (e) {}
  }
  return out;
}
let live = null;
function startLive() {
  if (live || typeof EventSource === "undefined") return;
  try {
    live = new EventSource(`${NTFY}${curTopic()}/sse`);
    live.onmessage = ev => { try { const m = JSON.parse(ev.data); if (m.event !== "message") return; const d = JSON.parse(m.message); d._id = m.id; d._t = m.time; state.sync.since = m.id; ingest([d], true); } catch (e) {} };
    live.onerror = () => { try { live.close(); } catch (e) {} live = null; setTimeout(startLive, 30000); };
  } catch (e) { live = null; }
}

/* ---------- fusion ---------- */
function mergeLogs(logs) {
  const ids = new Set(state.logs.map(l => l.id)), del = new Set(state.deleted);
  let n = 0;
  for (const l of logs || []) { if (!l || !l.id || ids.has(l.id) || del.has(l.id)) continue; fixGainage(l); state.logs.push(l); ids.add(l.id); n++; }
  if (n) state.logs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  return n;
}
function mergeRuns(runs) {
  state.runs = state.runs || [];
  const ids = new Set(state.runs.map(r => r.id)), del = new Set(state.deleted || []); let n = 0;
  (runs || []).forEach(r => { if (r && r.id && r.mid && !ids.has(r.id) && !del.has(r.id)) { state.runs.push(r); ids.add(r.id); n++; } });
  return n;
}
function mergeMember(m, from) {
  if (!m || !m.id || typeof m.id !== "string") return;
  if (from !== undefined && from !== m.id) return;            // chacun ne publie que son propre profil
  if (!inRoster(m.id) && m.id !== state.me) return;           // pas (encore) dans le groupe
  const t = member(m.id);
  if (!t) { state.members.push(m); return; }
  if (pinSet(t) && !m.pin) return;                            // profil sans code alors que le vrai en a un
  // le serveur ne donne plus le code chiffré des autres : un code « set » sans hash compte comme le même
  const newer = pinWins(m.pin, t.pin), same = !m.pin || !t.pin || ((!m.pin.hash || !t.pin.hash || m.pin.hash === t.pin.hash) && (m.pin.v || 0) === (t.pin.v || 0) && !!m.pin.reset === !!t.pin.reset);
  if (!newer && !same) return;                                // code plus ancien ou concurrent : ignoré
  if (newer && !(m.id === state.me && t.pin && t.pin.hash && !m.pin.hash && (m.pin.v || 0) === (t.pin.v || 0))) t.pin = m.pin;
  if ((m.upd || 0) > (t.upd || 0)) { const keep = t.pin; Object.assign(t, m); t.pin = keep; }
  if (m.id === state.me) checkAuth();
}
function mergeOffs(offs) {
  const key = o => o.mid + "|" + o.date, have = new Set(state.offs.map(key));
  (offs || []).forEach(o => { if (o && !have.has(key(o))) { state.offs.push(o); have.add(key(o)); } });
}
function mergeDeleted(ids) {
  const s = new Set(state.deleted); (ids || []).forEach(i => s.add(i));
  state.deleted = [...s].slice(-500);
  const del = new Set(state.deleted); state.logs = state.logs.filter(l => !del.has(l.id));
}
function mergeMeals(meals) {
  const ids = new Set(state.meals.map(x => x.id)), del = new Set(state.deleted || []);
  (meals || []).forEach(x => { if (x && x.id && !ids.has(x.id) && !del.has(x.id)) state.meals.push(x); });
}
function feedAdd(item) {
  if (state.feed.some(f => f.id === item.id)) return false;
  state.feed.unshift(item); state.feed = state.feed.slice(0, 40); return true;
}
function ingest(msgs, isLive) {
  let changed = false, fresh = [];
  for (const d of msgs) {
    if (d.k === "typing") { typingGot(d); continue; }
    if (d.k === "seen") { seenGot(d); continue; }
    if (d.k === "pin") { pinGot(d); continue; }
    if (d.k === "gym") { gymGot(d); continue; }
    if (d.k === "defi") { defiFetch(true); continue; }
    if (d.k === "car") { carGot(d); continue; }
    if (d.k === "live") { liveGot(d); continue; }
    if (d.k === "cheer") { if (isLive) cheerGot(d); continue; }
    if (d.k === "nudge") { if (isLive) nudgeGot(d); continue; }
    if (d.k === "sortie") { sortiesFetch(true); continue; }
    if (d.k === "duo" || d.k === "dset") { const did = d._id || d.at + d.from + d.k + (d.s || ""); if (Date.now() - (d.at || 0) > 300000 || duoSeen.has(did)) continue; duoSeen.add(did); d.k === "duo" ? duoGot(d) : duoSetGot(d); continue; }
    if (d.k === "prof") { if (inRoster(d.from)) setTimeout(() => syncNow(), 800); continue; }
    if (state.sync.seen.includes(d._id)) continue;
    if (isPending() && d.k !== "roster" && d.k !== "rej") continue;   // relu une fois accepté
    state.sync.seen.push(d._id);
    const mine = d.from === owner(), ok = inRoster(d.from) && !isPending();
    if (d.k === "roster") { if (applyRoster(d)) changed = true; }
    else if (d.k === "rej") { if (d.from === grpLeader() && d.id === state.me && isPending()) { state.group.refused = true; changed = true; if (isLive || !state.group.refusedSeen) { state.group.refusedSeen = true; setTimeout(() => toast(`${leaderName()} a refusé ta demande`), 300); } } }
    else if (d.k === "join") { if (isLeader() && d.m && d.m.id === d.from && !inRoster(d.from)) { state.joinReq[d.from] = { m: d.m, at: (d._t || 0) * 1000 || Date.now() }; changed = true; } }
    else if (d.k === "pinreset") { const t = member(d.id); if (t && d.from === grpLeader() && d.from !== d.id && (d.v || 0) > ((t.pin && t.pin.v) || 0)) { t.pin = { v: d.v, reset: true, at: d.at || Date.now() }; changed = true; if (d.id === state.me) checkAuth(); } }
    else if (!ok) { /* message d'une personne hors du groupe : ignoré */ }
    else if (d.k === "log") { if (logOk(d.log, d.from) && mergeLogs([d.log])) { changed = true; if (isLive && d.pr && !mine) setTimeout(() => prBlast(d), 400); } }
    else if (d.k === "del") { const ids = (d.ids || []).filter(id => delOk(id, d.from)); if (ids.length) { mergeDeleted(ids); state.runs = (state.runs || []).filter(r => !ids.includes(r.id)); changed = true; } }
    else if (d.k === "prof") { mergeMember(d.m, d.from); changed = true; }
    else if (d.k === "off") { if (d.o && d.o.mid === d.from) { mergeOffs([d.o]); changed = true; } }
    else if (d.k === "run") { if (d.run && d.run.mid === d.from && mergeRuns([d.run])) changed = true; }
    else if (d.k === "dir") { Object.entries(d.dir || {}).forEach(([k, v]) => { if (k !== owner() && v && inRoster(k) && (k === d.from || !state.sync.dir[k])) state.sync.dir[k] = v; }); }
    else if (d.k === "sub") { if (d.mid && d.sub && d.mid === d.from) state.subs[d.mid] = d.sub; }
    else if (d.k === "chat") { if (d.m && d.m.mid === d.from && !d.m.edit && !d.m.react && !d.m.vote) typingStop(d.from); if (d.m && d.m.mid === d.from && chatMerge([d.m])) { changed = true; chatRefresh(); const ping = mentionsMe(sanitize(d.m)); if (isLive && !mine && d.n && (tab !== "chat" || chatInbox || convOf() !== "team" || document.hidden || ping)) chatToast((ping ? "📣 " : "") + d.n, ping); } }
    else if (d.k === "dm") { if (d.to === state.me && !mine) { dmFetch(); if (isLive && d.n && (tab !== "chat" || chatInbox || convOf() !== d.from || document.hidden)) chatToast("🔒 " + d.n, true); } }
    else if (d.k === "swap") { /* remplacement d'exercice d'un pote : plus appliqué chez les autres */ }
    const forMe = !d.to || d.to === state.me || (d.to === "__leader" && isLeader());
    if (d.n && d.k !== "chat" && d.k !== "dm" && !mine && !d.ios && forMe && (ok || (d.k === "join" && isLeader()))) {
      if (feedAdd({ id: d._id, at: (d._t || 0) * 1000 || Date.now(), from: d.from, text: d.n, vio: !!d.pr })) fresh.push(d);
    }
  }
  state.sync.seen = state.sync.seen.slice(-300);
  if (changed || fresh.length) { save(); softRender(); }
  if (isLive && fresh.length) {
    const d = fresh[fresh.length - 1];
    toast(d.n, !!d.pr); vib(d.pr ? [60, 40, 60] : 40);
    if (document.hidden) notifyNow("On fait quoi ?", d.n, d._id);
  }
}

/* ---------- sauvegarde en ligne (sur le site Netlify de l'appli) ----------
   Une sauvegarde par personne : /api/backup/<groupe>/<id>. L'écriture demande
   une clé tirée du code à 4 chiffres : personne d'autre ne peut écraser la tienne. */
const BACKUP = OFQ_API + "backup/";
const grpKey = () => curGroup().code.replace(/[^A-Za-z0-9_-]/g, "");
function myPayload() {
  const me = owner(), since = dKey(addDays(new Date(), -90)), g = curGroup();
  const mine = l => l.by === me || (l.entries && Object.keys(l.entries).length === 1 && l.entries[me]);
  return {
    v: 4, owner: me, at: Date.now(), group: g.code,
    members: state.members.filter(m => m.id === state.me),
    // mes séances + l'historique d'équipe d'avant les codes (pour remplir un nouveau téléphone)
    logs: state.logs.filter(l => mine(l) || ((l.ts || 0) < TEAM_CUTOFF && l.entries && Object.keys(l.entries).every(inRoster))),
    offs: state.offs.filter(o => o.mid === state.me), deleted: state.deleted.slice(-300),
    meals: state.meals.filter(x => x.mid === state.me && x.day >= since).map(x => { const { photo, ...r } = x; return r; }),
    runs: (state.runs || []).filter(r => r.mid === state.me),
    sub: state.me && state.subs[state.me] || null,
    gym: state.gym && state.gym[state.me] || null,
    rem: state.rem || [], tz: new Date().getTimezoneOffset(), cs: state.customSess || [],
    pg: state.pg && state.pg.on && member(state.me) ? { on: true, g: macros(member(state.me)).p } : null,
    roster: isLeader() && Array.isArray(g.roster) ? { ids: g.roster, v: g.rv || 1, name: g.name, ni: !!g.noInvis } : null,
    dnd: state.notifConf ? { until: +state.notifConf.dndUntil || 0, quiet: state.notifConf.quiet || null, tz: new Date().getTimezoneOffset(), only: !!state.notifConf.only, off: !!state.notifConf.off, muteTeam: !!state.notifConf.muteTeam } : null
  };
}
async function backupAll() {
  // connecté : on envoie sa clé pour avoir tout le groupe ; sinon le serveur ne donne que les prénoms
  const auth = state.me && state.me !== "all" && state.wkey;
  const r = await fetch(BACKUP + grpKey() + "?t=" + Date.now() + (auth ? "&me=" + encodeURIComponent(state.me) : ""), { headers: Object.assign({ Accept: "application/json" }, auth ? { "x-ofq-key": state.wkey } : {}) });
  if (!r.ok) throw new Error("backup " + r.status);
  return (await r.json()).items || {};
}
function absorb(p, who) {
  if (!p || typeof p !== "object") return;
  const o = p.owner;
  if (!o || (who && o !== who)) return;
  if (p.roster && o === grpLeader()) applyRoster(Object.assign({ from: o, leader: o, ids: p.roster.ids, v: p.roster.v, name: p.roster.name }, "ni" in p.roster ? { ni: p.roster.ni } : {}));
  if (!inRoster(o) && o !== state.me) return;   // sauvegarde d'une personne du groupe seulement
  mergeLogs((p.logs || []).filter(l => logOk(l, o)));
  mergeDeleted((p.deleted || []).filter(id => delOk(id, o)));
  mergeOffs((p.offs || []).filter(x => x && x.mid === o)); mergeMeals((p.meals || []).filter(x => x && x.mid === o)); mergeRuns((p.runs || []).filter(x => x && x.mid === o));
  (p.members || []).forEach(m => mergeMember(m, o));
  if (p.sub && o) state.subs[o] = p.sub;
  if (Array.isArray(p.cs) && o) registerCustom(p.cs, o);
  if (p.gym && o && o !== state.me && +p.gym.at > 0) { state.gym = state.gym || {}; const c = state.gym[o]; if (!c || p.gym.at > c.at || (p.gym.out || 0) > (c.out || 0)) state.gym[o] = { at: +p.gym.at, out: +p.gym.out || 0 }; }
}
let pushT = null, syncing = false;
function schedulePush(ms = 2500) { clearTimeout(pushT); pushT = setTimeout(pushMine, ms); }
async function pushMine() {
  if (!state.me || !member(state.me)) return;
  if (!state.wkey) { state.sync.blobOk = false; state.sync.err = "nokey"; save(true); if (pinSet(member(state.me)) && !pinFlow) pinUnlock(); return; }
  const body = JSON.stringify(myPayload());
  try {
    const h = { "Content-Type": "application/json", Accept: "application/json", "x-ofq-key": state.wkey };
    if (state.wkeyOld) h["x-ofq-old"] = state.wkeyOld;
    const r = await fetch(BACKUP + grpKey() + "/" + encodeURIComponent(state.me), { method: "PUT", headers: h, body });
    if (r.status === 403) throw new Error("locked");
    if (!r.ok) throw new Error("put " + r.status);
    state.wkeyOld = null;
    if (!state.sync.pushAt) setTimeout(() => syncNow(), 300);   // premier envoi : la clé vient d'être connue du serveur, on peut enfin lire l'équipe
    state.sync.blobOk = true; state.sync.pushAt = Date.now(); state.sync.err = "";
  } catch (e) { state.sync.blobOk = false; state.sync.err = String(e.message || e); }
  save(true);
}
async function syncNow(manual) {
  if (syncing || !state.me) return;
  syncing = true;
  let ok = false;
  try {
    const since = state.sync.since || "12h";
    const r = await fetch(`${NTFY}${curTopic()}/json?poll=1&since=${encodeURIComponent(since)}`);
    if (r.ok) {
      const msgs = parseLines(await r.text());
      if (msgs.length) state.sync.since = msgs[msgs.length - 1]._id;
      ingest(msgs, false); ok = true;
    }
  } catch (e) {}
  if (!isPending()) { try { const all = await backupAll(); for (const [k, p] of Object.entries(all)) absorb(p, k); ok = true; } catch (e) {} }
  chatFetch(); writeSwMeta(); ensurePushSub(false);
  if (isPending() && !curGroup().refused && Date.now() - (curGroup().joinAt || 0) > 30 * 60000) sendJoin();
  if (isLeader() && (!curGroup().rv || Date.now() - (state.sync.rosterAt || 0) > 6 * 36e5)) { state.sync.rosterAt = Date.now(); publishRoster(); }
  // si la sauvegarde en ligne ne marche pas : on repasse mes séances récentes par le canal (au plus 1 fois par heure)
  if (state.sync.blobOk === false && Date.now() - (state.sync.relayAt || 0) > 36e5) {
    state.sync.relayAt = Date.now();
    const recent = state.logs.filter(l => l.by === owner() && l.date >= dKey(addDays(new Date(), -3)));
    for (const l of recent.slice(-4)) await publish({ k: "log", log: l });
  }
  if (state.me && state.me !== "all" && Date.now() - (state.sync.profAt || 0) > 6 * 36e5) { state.sync.profAt = Date.now(); announceMe(); }
  if (state.me && state.me !== "all" && typeof trophiesOf === "function") { state.trophSeen = state.trophSeen || {}; if (!state.trophSeen[state.me]) state.trophSeen[state.me] = trophiesOf(state.me).filter(x => x.ok).map(x => x.id); }
  if (typeof migrateMed === "function") migrateMed();
  state.sync.last = Date.now(); if (ok) state.sync.err = state.sync.err || "";
  syncing = false;
  save(true); softRender();
  schedulePush(800);
  setupNative();
  if (manual) toast(ok ? "Synchro faite" : "Pas de réseau : réessaie plus tard");
}
function syncLabel() {
  if (!state.sync.last) return "Pas encore synchronisé";
  const m = Math.round((Date.now() - state.sync.last) / 60000);
  return `Synchronisé ${m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : `il y a ${Math.round(m / 60)} h`}`;
}

function softRender() {
  const a = document.activeElement;
  if (a && a.matches && a.matches("input, textarea, select")) return;
  if ($("#sheet").classList.contains("on")) return;
  animate = false; render(true);
}
/* événements de l'appli */
const isInvisible = mid => { const m = member(mid); return !!(m && m.invisible && !curGroup().noInvis); };
function announceLog(log, prs) {
  const m = member(Object.keys(log.entries)[0]); if (!m) return;
  /* mode invisible : la séance est sauvegardée et partagée en silence (pas de message, pas de notif) */
  if (m.invisible) { publish({ k: "log", log }); return; }
  const np = prs.length;
  const n = `${m.name} a fini ${log.name}${np ? ` : ${np} record${np > 1 ? "s" : ""} battu${np > 1 ? "s" : ""} (${prs.slice(0, 2).map(x => EX[x].n).join(", ")})` : ""}`;
  publish({ k: "log", log, n: n.slice(0, 180), pr: np > 0 }).then(() => relayPush());
}
function announceStart() {
  const tk = todayKey();
  if (!state.me || state.me === "all" || state.started === tk || isInvisible(state.me)) return;
  state.started = tk;
  const s = state.draft && SESSIONS[state.draft.sessionId];
  publish({ k: "evt", n: `${member(state.me).name} est à la salle (${s ? s.name : "séance"})` }).then(() => relayPush());
}
function setOff(mid, on) {
  const tk = todayKey();
  state.offs = state.offs.filter(o => !(o.mid === mid && o.date === tk));
  if (on) { const o = { mid, date: tk }; state.offs.push(o); publish({ k: "off", o, n: `${member(mid).name} ne vient pas aujourd'hui` }).then(() => relayPush()); }
  else publish({ k: "off", o: { mid, date: tk, back: 1 } });
  save(true); schedulePush();
}
const isOff = (mid, k) => state.offs.some(o => o.mid === mid && o.date === k && !o.back);

/* ---------- notifications ---------- */
function notifState() {
  if (NATIVE) { try { return NATIVE.hasPermission() ? "granted" : "default"; } catch (e) { return "default"; } }
  if (!("Notification" in window)) return IS_IOS && !STANDALONE ? "install" : "unsupported";
  return Notification.permission;
}
async function swReg() { try { return navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); } catch (e) { return null; } }
async function notifyNow(title, body, tag) {
  if (NATIVE) { try { NATIVE.notify(title, body); } catch (e) {} return; }
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const reg = await swReg();
  try { if (reg) reg.showNotification(title, { body, tag: tag || "ofq", icon: "icon-192.png", badge: "icon-192.png" }); else new Notification(title, { body }); } catch (e) {}
}
const b64u = s => { const p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function enableNotif() {
  state.notif.asked = true;
  if (NATIVE) {
    try { NATIVE.requestPermission(); } catch (e) {}
    save(true);
    setTimeout(() => window.__notifChanged(), 1200);
    return;
  }
  if (!("Notification" in window)) { toast(IS_IOS ? "Installe d'abord l'appli sur l'écran d'accueil" : "Ce navigateur ne gère pas les notifications"); return; }
  const p = await Notification.requestPermission();
  if (p !== "granted") { toast("Notifications refusées : change ça dans les réglages du téléphone"); render(true); return; }
  state.notif.on = true;
  await ensurePushSub(true);
  await writeSwMeta();
  save(true); render(true); notifyNow("C'est bon !", "Tu recevras les séances et les records de l'équipe.");
}
async function writeSwMeta() {
  try {
    const names = {}; state.members.forEach(m => { names[m.id] = m.name; });
    const c = await caches.open("ofq-meta");
    await c.put("meta.json", new Response(JSON.stringify({ me: state.me, owner: owner(), topic: curTopic(), group: grpKey(), gname: curGroup().name, names }), { headers: { "Content-Type": "application/json" } }));
  } catch (e) {}
}
/* Abonnement aux notifications poussées par notre serveur (iPhone, Android Chrome).
   Si l'ancien abonnement utilisait une autre clé, on le refait tout seul. */
const PUSH_API = OFQ_API + "push/";
let pushSubBusy = false;
async function ensurePushSub(force) {
  if (NATIVE || pushSubBusy || !state.me || !("Notification" in window) || Notification.permission !== "granted") return;
  pushSubBusy = true;
  try {
    const reg = await swReg(); if (!reg || !reg.pushManager) return;
    const r = await fetch(PUSH_API + "key", { headers: { Accept: "application/json" } }); if (!r.ok) return;
    const pub = (await r.json()).pub; if (!pub) return;
    let sub = await reg.pushManager.getSubscription();
    const mine = state.subs[state.me];
    if (!force && sub && mine && mine.k === pub && mine.endpoint === sub.endpoint && mine.p256dh && Date.now() - (state.subAt || 0) < 24 * 3600e3) return;
    if (sub) {
      const cur = sub.options && sub.options.applicationServerKey ? btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "";
      if (cur !== pub) { try { await sub.unsubscribe(); } catch (e) {} sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(pub) });
    const sj = sub.toJSON(), sk = sj.keys || {};
    state.subs[state.me] = { endpoint: sj.endpoint, k: pub, p256dh: sk.p256dh || "", auth: sk.auth || "" }; state.subAt = Date.now();
    state.notif.on = true; save(true); schedulePush(300);
  } catch (e) { state.sync.err = "push: " + (e.message || e); }
  finally { pushSubBusy = false; }
}
window.__notifChanged = () => { if (notifState() === "granted") { state.notif.on = true; save(true); setupNative(); notifyNow("C'est bon !", "Tu recevras les rappels et les séances de l'équipe."); } softRender(); };
function reminderPlan(all) {
  const out = [], [hh, mm] = (state.notif.hour || "17:30").split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const d = addDays(new Date(), i), sid = sessionFor(dKey(d));
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm || 0).getTime();
    if (at < Date.now() + 60000) continue;
    if (sid && i === 0 && state.me && logsOn(dKey(d)).some(l => l.entries && l.entries[state.me])) continue;
    if (sid) out.push({ id: 100 + i, at, title: `Ce soir : ${SESSIONS[sid].name}`, body: `${SESSIONS[sid].focus}. Ouvre l'appli, ta séance est prête.`, day: dKey(d) });
    else out.push({ id: 100 + i, at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8, 30).getTime(), title: "Lundi : repos et pesée", body: "Pèse-toi ce matin à jeun et note-le dans Profils.", day: dKey(d) });
  }
  return out.filter(r => r.at > Date.now() + 60000 && (all || !(state.me && isOff(state.me, r.day))));
}
function setupNative() {
  if (!NATIVE) return;
  try {
    const plan = state.notif.on ? reminderPlan() : [];
    for (let i = 0; i < 8; i++) NATIVE.cancel(100 + i);
    plan.forEach(r => NATIVE.schedule(r.id, r.at, r.title, r.body));
    for (let i = 300; i < 360; i++) NATIVE.cancel(i); remPlan().forEach(r => NATIVE.schedule(r.id, r.at, r.title, r.body));
    const subs = Object.entries(state.subs).filter(([mid]) => mid !== state.me).map(([mid, s]) => ({ mid, endpoint: s.endpoint }));
    const ios = reminderPlan(true).map(r => ({ at: r.at, n: r.title + " · " + r.body, d: r.day }));
    NATIVE.setFeed(curTopic(), owner(), state.me || "", JSON.stringify(subs), JSON.stringify(ios), state.notif.on ? 1 : 0);
    if (typeof NATIVE.setPushKey === "function") NATIVE.setPushKey(grpKey(), state.me || "", state.wkey || "");
    if (typeof NATIVE.setConf === "function" && state.notifConf) { const c = state.notifConf; NATIVE.setConf(JSON.stringify({ dndUntil: +c.dndUntil || 0, quiet: c.quiet || null, only: !!c.only, off: !!c.off, muteTeam: !!c.muteTeam })); }
  } catch (e) {}
}
// réveille les téléphones des potes (notifications) via notre serveur
function relayPush() {
  if (!state.me || !state.wkey || isPending() || !publish.lastN) return;
  fetch(PUSH_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "x-ofq-key": state.wkey, "Content-Type": "application/json" }, body: JSON.stringify({ n: String(publish.lastN || "").slice(0, 160) }) }).catch(() => {});
  publish.lastN = "";
}
function timerNotif(sec, name) { if (NATIVE && state.notif.on) try { NATIVE.schedule(1, Date.now() + sec * 1000, "Repos terminé", timer.next ? timer.next : `${name} : série suivante !`); } catch (e) {} }
function timerNotifCancel() { if (NATIVE) try { NATIVE.cancel(1); } catch (e) {} }

/* ---------- IA ---------- */
const AI_URL = "https://text.pollinations.ai/openai";
async function askAI(prompt, image) {
  const sys = "Tu es un coach nutrition du sport, francophone, précis et concret. Tu tutoies. Tu réponds UNIQUEMENT avec un objet JSON valide, sans texte autour.";
  if (hasAI() && typeof gemini === "function") {
    try { return { text: await gemini(sys + "\n\n" + prompt, image), photo: !!image }; }
    catch (e) { if (e && (e.status === 400 || e.status === 403)) toast("Clé Gemini refusée : vérifie-la dans Profils"); }
  }
  if (aiSample) {
    try {
      const opts = { modelTier: "default" };
      if (image) { try { const lim = await aiSample.limits(); if (lim && lim.images) opts.images = [image]; } catch (e) {} }
      const r = await aiSample(sys + "\n\n" + prompt, opts);
      return { text: r.text, photo: !!opts.images };
    } catch (e) { if (e && e.code === "not_granted") aiSample = null; }
  }
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 45000);
  try {
    const r = await fetch(AI_URL, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "openai", response_format: { type: "json_object" }, messages: [{ role: "system", content: sys }, { role: "user", content: prompt }] }) });
    if (!r.ok) throw new Error("IA " + r.status);
    const j = await r.json();
    return { text: j.choices[0].message.content, photo: false };
  } finally { clearTimeout(to); }
}
const aiJSON = t => JSON.parse(String(t).match(/\{[\s\S]*\}/)[0]);
function personCtx(m) {
  const t = macros(m), tot = dayTotals(m.id, todayKey());
  return `Personne : ${m.name}, ${m.height} cm, ${fmt(curWeight(m))} kg, ${m.age} ans, objectif ${m.goal === "pdm" ? "PRISE DE MASSE (surplus calorique)" : "SÈCHE (déficit calorique)"}${m.marathon ? ", prépare un marathon" : ""}.
Cible PAR JOUR : ${t.kcal} kcal, ${t.p} g protéines, ${t.c} g glucides, ${t.f} g lipides.
Déjà mangé aujourd'hui : ${Math.round(tot.kcal)} kcal, ${Math.round(tot.p)} g protéines. Reste pour la journée : ${Math.max(0, Math.round(t.kcal - tot.kcal))} kcal, ${Math.max(0, Math.round(t.p - tot.p))} g protéines.
${m.whey ? "Il a de la whey (protéine en poudre)." : "Il n'a PAS de whey ni de protéine en poudre : n'en propose jamais."}
Budget étudiant, ingrédients de supermarché simples.`;
}
