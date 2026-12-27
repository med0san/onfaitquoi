/* =================================================================
   ÉQUIPE : codes à 4 chiffres, leader du groupe, demandes d'entrée,
   séances communes (mêmes exercices, mêmes remplacements de machine).
   ================================================================= */
// Séances d'avant cette date : on garde l'historique tel quel (même noté par un pote)
const TEAM_CUTOFF = Date.parse("2026-12-11T17:00:00+01:00");
const VLP_ROSTER = ["med", "ilyes", "riri"];

/* ---------- séances communes en salle : mêmes exercices pour tout le monde ---------- */
["pushA", "pullA", "legsA", "pushB", "pullB", "legsB"].forEach(k => { if (SESSIONS[k]) SESSIONS[k].items = SESSIONS[k].items.map(it => [it[0], it[1]]); });

/* ---------- groupe ---------- */
function grpLeader() { const g = curGroup(); return g.leader || (g.code === VLP.code ? "med" : null); }
function isLeader(id) { const l = grpLeader(); return !!l && l === (id || state.me); }
function roster() { const g = curGroup(); if (Array.isArray(g.roster)) return g.roster; return g.code === VLP.code ? VLP_ROSTER : null; }
function inRoster(id) { const r = roster(); return !r || r.includes(id); }
function isPending() { return !!curGroup().pending; }
function teamMembers() { return state.members.filter(m => inRoster(m.id) || m.id === state.me); }
function leaderName() { const m = member(grpLeader()); return m ? m.name : "le leader"; }

function publishRoster() {
  const g = curGroup(); if (!isLeader()) return;
  g.roster = roster() ? roster().slice() : teamMembers().map(m => m.id);
  if (!g.roster.includes(state.me)) g.roster.unshift(state.me);
  g.leader = state.me; g.rv = (g.rv || 0) + 1; save(true);
  publish({ k: "roster", leader: state.me, ids: g.roster, name: g.name, v: g.rv, ni: !!g.noInvis });
}
function applyRoster(d) {
  const g = curGroup();
  if (!Array.isArray(d.ids) || !d.leader || d.from !== d.leader || !d.ids.includes(d.leader)) return false;
  const known = grpLeader();
  if (known && known !== d.leader) return false;            // seul le leader connu décide
  if ((d.v || 0) <= (g.rv || 0) && g.leader) return false;   // version plus ancienne
  g.leader = d.leader; g.roster = d.ids.slice(0, 60); g.rv = d.v || 1;
  if (d.name && typeof d.name === "string") g.name = d.name.slice(0, 40);
  if ("ni" in d) g.noInvis = !!d.ni;
  const wasPending = g.pending;
  if (state.me && g.roster.includes(state.me)) {
    if (wasPending) { g.pending = false; setTimeout(() => { announceMe(); schedulePush(300); toast(`${leaderName()} t'a accepté dans « ${g.name} » 🎉`); confetti(["#c6f19d", "#a78bfa", "#ffffff"]); state.sync.since = null; syncNow(); }, 300); }
  } else if (state.me && !wasPending && !g.roster.includes(state.me)) {
    g.pending = true; setTimeout(() => toast(`Tu ne fais plus partie de « ${g.name} »`), 300);
  }
  state.members = state.members.filter(m => g.roster.includes(m.id) || m.id === state.me);
  return true;
}

/* ---------- qui a le droit de modifier quoi ---------- */
const fromOk = (d, mid) => !!mid && d.from === mid && inRoster(mid);
function logOk(l, from) {
  if (!l || !l.id || !l.entries) return false;
  const ks = Object.keys(l.entries);
  if (!ks.every(inRoster)) return false;
  if ((l.ts || 0) < TEAM_CUTOFF) return true;                // ancien historique : gardé
  return ks.length === 1 && ks[0] === from && (!l.by || l.by === from || l.by === "?");
}
function delOk(id, from) {
  const l = state.logs.find(x => x.id === id);
  if (l) return l.by === from || (l.entries && Object.keys(l.entries).length === 1 && l.entries[from]);
  const r = (state.runs || []).find(x => x.id === id);
  if (r) return r.mid === from;
  return false;
}

/* ---------- codes à 4 chiffres ---------- */
async function pinHash(pin, salt) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("ofq-pin:" + salt), iterations: 150000 }, k, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
async function wkeyFrom(pin, mid) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("ofq-write:" + mid), iterations: 150000 }, k, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits))).replace(/[+/=]/g, c => ({ "+": "-", "/": "_", "=": "" })[c]);
}
function pinUnlock() { const m = member(state.me); if (!m || !pinSet(m)) return; pinFlow = { mode: "login", mid: m.id, buf: "", then: "unlock" }; openSheet(pinSheet()); }
async function makePin(pin, v) { const salt = uid() + uid(); return { v, at: Date.now(), salt, hash: await pinHash(pin, salt) }; }
const pinSet = m => !!(m && m.pin && (m.pin.hash || m.pin.set) && !m.pin.reset);
// le code se vérifie sur le serveur (il n'est plus visible par tout le monde) ; sur son propre téléphone, on garde la vérif locale
let pinWait = 0;
async function pinOk(m, pin) {
  if (!pinSet(m)) return false;
  if (m.pin.hash && m.pin.salt) return await pinHash(pin, m.pin.salt) === m.pin.hash;
  try {
    const wk = await wkeyFrom(pin, m.id);
    const r = await fetch(OFQ_API + "login/" + grpKey() + "/" + encodeURIComponent(m.id), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": wk }, body: "{}" });
    const j = await r.json().catch(() => ({}));
    if (r.status === 429 || j.error === "wait") { pinWait = Date.now(); return false; }
    if (j.ok) return true;
    if (j.nokh && j.pin && j.pin.hash && j.pin.salt) return await pinHash(pin, j.pin.salt) === j.pin.hash;
    return false;
  } catch (e) { toast("Pas de connexion : il faut internet pour vérifier ton code"); return false; }
}
function pinWins(a, b) {
  if (!a) return false; if (!b) return true;
  if ((a.v || 0) !== (b.v || 0)) return (a.v || 0) > (b.v || 0);
  return (a.at || 0) < (b.at || 0);
}
// le code de mon profil a changé ailleurs : on redemande
function checkAuth() {
  const m = member(state.me); if (!m) return;
  if (m.pin && m.pin.reset) { if (!pinFlow) setTimeout(() => pinNeed(), 400); return; }
  if (pinSet(m) && state.auth && state.auth !== m.pin.hash) {
    state.me = null; state.auth = null; state.wkey = null; save(true);
    setTimeout(() => { toast("Ton code a changé : reconnecte-toi"); go("seance"); }, 200);
  }
}

/* ---------- pavé numérique ---------- */
let pinFlow = null; // { mode: login|create|confirm|old, mid, buf, first, then }
function pinSheet() {
  const f = pinFlow, m = member(f.mid);
  const title = f.then === "unlock" ? "Active ta sauvegarde" : f.mode === "login" ? `Salut ${esc(m.name)} 👋` : f.mode === "old" ? "Ton code actuel" : f.mode === "confirm" ? "Encore une fois" : "Choisis ton code";
  const sub = f.then === "unlock" ? "Entre ton code une fois : ta sauvegarde en ligne passe sur le nouveau serveur" : f.mode === "login" ? "Entre ton code à 4 chiffres" : f.mode === "old" ? "Pour changer de code, entre d'abord l'actuel" : f.mode === "confirm" ? "Retape le même code pour confirmer" : "4 chiffres. Personne d'autre ne pourra toucher à ton profil ni à tes séances.";
  return `<div class="pin" id="pin"><div class="pin-av">${avatar(m, true)}</div><h3 id="sheet-h" style="font-size:24px;margin-top:10px;text-align:center">${title}</h3>
    <p class="small muted" style="text-align:center;margin-top:4px">${sub}</p>
    <div class="pin-dots${f.err ? " err" : ""}" aria-live="polite">${[0, 1, 2, 3].map(i => `<span class="${i < f.buf.length ? "on" : ""}"></span>`).join("")}</div>
    <p class="xs" style="text-align:center;min-height:18px;color:var(--rose,#fda4af)">${f.err ? esc(f.err) : ""}</p>
    <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-act="pin" data-v="${n}">${n}</button>`).join("")}<button type="button" data-close aria-label="Annuler" class="pin-x">Annuler</button><button type="button" data-act="pin" data-v="0">0</button><button type="button" data-act="pin" data-v="del" aria-label="Effacer">⌫</button></div>
    ${f.mode === "login" ? `<p class="xs dim" style="text-align:center;margin-top:10px">Code oublié ? ${isLeader(f.mid) ? "Écris à Claude pour le réinitialiser" : "Demande à " + esc(leaderName()) + " de le réinitialiser"}.</p>` : ""}</div>`;
}
function pinOpen(mode, mid, then) { pinFlow = { mode, mid, buf: "", then }; openSheet(pinSheet()); }
function pinRedraw() { const el = $("#pin"); if (el) el.outerHTML = pinSheet(); }
function pinNeed() {
  const m = member(state.me); if (!m || pinSet(m)) return;
  pinOpen("create", m.id, "self");
}
let pinBusy = false;
async function pinKey(v) {
  const f = pinFlow; if (!f || pinBusy) return;
  f.err = "";
  if (v === "del") { f.buf = f.buf.slice(0, -1); pinRedraw(); return; }
  if (f.buf.length >= 4) return;
  f.buf += v; vib(10); pinRedraw();
  if (f.buf.length < 4) return;
  pinBusy = true;
  try {
    const m = member(f.mid);
    if (f.mode === "login" || f.mode === "old") {
      if (await pinOk(m, f.buf)) {
        const wk = await wkeyFrom(f.buf, m.id);
        if (f.mode === "old") { state.wkeyOld = state.wkeyOld || wk; pinFlow = { mode: "create", mid: m.id, buf: "", then: "change" }; pinRedraw(); return; }
        state.wkey = wk;
        if (f.then === "unlock") { pinFlow = null; save(true); closeSheet(null); toast("Sauvegarde en ligne activée ✓"); schedulePush(200); return; }
        loginAs(m.id); return;
      }
      f.tries = (f.tries || 0) + 1; f.buf = ""; f.err = Date.now() - pinWait < 5000 ? "Trop d'essais : ce profil est bloqué 15 min" : f.tries >= 5 ? "Trop d'essais : attends 30 s" : "Mauvais code"; vib([40, 40, 40]); pinRedraw();
      if (f.tries >= 5) { pinBusy = true; setTimeout(() => { pinBusy = false; f.tries = 0; f.err = ""; pinRedraw(); }, 30000); return; }
    } else if (f.mode === "create") {
      if (/^(\d)\1{3}$/.test(f.buf) || ["1234", "4321", "0123", "9876"].includes(f.buf)) { f.buf = ""; f.err = "Trop facile à deviner, choisis-en un autre"; pinRedraw(); return; }
      f.first = f.buf; f.buf = ""; f.mode = "confirm"; pinRedraw();
    } else if (f.mode === "confirm") {
      if (f.buf !== f.first) { f.buf = ""; f.mode = "create"; f.err = "Les deux codes ne sont pas pareils"; pinRedraw(); return; }
      const p = await makePin(f.buf, ((m.pin && m.pin.v) || 0) + 1);
      m.pin = p; touch(m); state.auth = p.hash; state.wkey = await wkeyFrom(f.buf, m.id);
      if (f.then === "login") loginAs(m.id, true);
      else { save(true); publish({ k: "prof", m }); schedulePush(500); closeSheet(null); render(true); toast(f.then === "change" ? "Code changé ✓" : "Code enregistré : ton profil est protégé 🔒"); }
      pinFlow = null;
    }
  } finally { pinBusy = false; }
}
function loginAs(mid, fresh) {
  const m = member(mid); if (!m) return;
  state.me = mid; state.present = [mid]; mealWho = mid; state.auth = m.pin && m.pin.hash || null;
  pinFlow = null; save(true); closeSheet(null);
  animate = true; render(); confetti(["#c6f19d", "#a78bfa", "#ffffff"]);
  if (fresh) { publish({ k: "prof", m }); schedulePush(500); }
  writeSwMeta(); toast(`Connecté : ${m.name}`); syncNow(); startLive(); setupNative();
}

/* Avant de se connecter sur un nouveau téléphone : on lit le canal du groupe
   pour connaître les profils, leurs codes et la liste des membres. */
let peekAt = 0, peeking = null;
function peek(force) {
  if (peeking) return peeking;
  if (!force && Date.now() - peekAt < 60000) return Promise.resolve();
  peekAt = Date.now();
  peeking = (async () => {
    try {
      const r = await fetch(`${NTFY}${curTopic()}/json?poll=1&since=12h`);
      if (r.ok) ingest(parseLines(await r.text()), false);
    } catch (e) {}
    try { const all = await backupAll(); for (const [k, p] of Object.entries(all)) absorb(p, k); } catch (e) {}
    peeking = null; save(true);
    if (!state.me) softRender();
  })();
  return peeking;
}
async function tapLogin(mid) {
  let m = member(mid); if (!m) return;
  if (!pinSet(m)) { toast("Vérification du profil…"); await peek(true); m = member(mid); }
  if (pinSet(m)) pinOpen("login", mid);
  else pinOpen("create", mid, "login");
}

/* ---------- demandes d'entrée dans le groupe ---------- */
function sendJoin() {
  const m = member(state.me); if (!m || !isPending()) return;
  state.group.joinAt = Date.now(); save(true);
  publish({ k: "join", m, n: `${m.name} demande à rejoindre le groupe`, to: "__leader" });
}
function pendingCard() {
  if (!isPending()) return "";
  const g = curGroup(), l = grpLeader();
  return `<div class="card glow"><p class="eyebrow">Groupe « ${esc(g.name)} »</p><h3 style="margin-top:6px">⏳ En attente de ${esc(l ? leaderName() : "validation")}</h3>
    <p class="small muted" style="margin-top:6px">${l ? esc(leaderName()) : "Le leader du groupe"} doit accepter ta demande. En attendant, tu peux déjà faire tes séances : elles seront partagées dès que tu seras accepté.</p>
    <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-act="joinagain">Renvoyer la demande</button><button type="button" class="btn ghost sm" data-act="joinquit">Changer de groupe</button></div></div>`;
}
function requestsCard() {
  if (!isLeader()) return "";
  const reqs = Object.values(state.joinReq || {}).filter(r => r && r.m && !inRoster(r.m.id));
  const g = curGroup(), team = teamMembers();
  let h = `<h2>Ton groupe · tu es le leader 👑</h2><div class="card">`;
  if (reqs.length) h += reqs.map(r => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row">${avatar(r.m)}<div><b>${esc(r.m.name)}</b><p class="xs muted">${esc(GOALS[r.m.goal] ? (GOALS[r.m.goal] || { label: "" }).label : "")} · ${isStreet(r.m) ? "sans salle" : "en salle"} · demandé ${new Date(r.at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</p></div></div>
      <div class="row" style="gap:6px"><button type="button" class="btn primary sm" data-act="jacc" data-id="${esc(r.m.id)}">Accepter</button><button type="button" class="btn ghost sm" data-act="jrej" data-id="${esc(r.m.id)}" aria-label="Refuser ${esc(r.m.name)}">✕</button></div></div>`).join("");
  else h += `<p class="small muted">Pas de demande en attente. Partage le code <b class="mono" style="color:var(--lime)">${esc(g.code)}</b> : tu valides chaque nouvelle personne ici.</p>`;
  h += `<div class="toggle" style="margin:10px 0 12px;padding:12px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)"><div><b>👻 Mode invisible autorisé</b><p class="xs muted">${g.noInvis ? "Désactivé : tout le monde est visible à la salle." : "Chacun peut se cacher quand il est à la salle."}</p></div>
    <button type="button" class="btn ${g.noInvis ? "ghost" : "primary"} sm" data-act="noinvis" data-v="${g.noInvis ? 0 : 1}">${g.noInvis ? "Autoriser" : "Désactiver"}</button></div>`;
  h += `<details class="acc" style="background:rgba(0,0,0,.2)"><summary><b>Membres (${team.length})</b></summary><div class="body">${team.map(m => `<div class="row between" style="padding:6px 0;flex-wrap:wrap;gap:6px"><span class="row">${avatar(m)}<b>${esc(m.name)}</b>${m.id === state.me ? ' <span class="tag">leader</span>' : ""}</span>${m.id === state.me ? "" : `<span class="row" style="gap:6px"><button type="button" class="swap" data-act="pinreset" data-id="${esc(m.id)}">Code oublié</button><button type="button" class="swap" data-act="kick" data-id="${esc(m.id)}">Retirer</button></span>`}</div>`).join("")}</div></details></div>`;
  return h;
}
function noLeaderCard() {
  if (grpLeader() || isPending() || !state.me) return "";
  return `<div class="card"><p class="small muted">Ce groupe n'a pas encore de leader : n'importe qui peut entrer avec le code.</p><button type="button" class="btn ghost sm" style="margin-top:10px" data-act="becomeleader">Devenir le leader (je valide les entrées)</button></div>`;
}

function teamBar() {
  const others = teamMembers().filter(m => m.id !== state.me);
  if (!others.length) return "";
  return `<div class="chips" aria-label="L'équipe aujourd'hui">${others.map(m => { const st = memberToday(m.id); return `<span class="chip ro">${avatar(m)}${esc(m.name)} ${st ? `<span class="st ${st.c}">${st.t}</span>` : `<small>${esc((GOALS[m.goal] || { label: "" }).label)}</small>`}</span>`; }).join("")}</div>`;
}

// actions qui modifient un profil : seulement le sien
const MEMBER_ACTS = new Set(["addweight", "meas", "meassave", "run", "runsave", "water", "mday", "delmember", "usekcal", "bfgo"]);
const KEEP_SHEET = new Set(["runshare", "segsave", "rungpx", "runimg", "cmppick", "msglegend", "gametap", "gameans", "gamenext", "gamequiz", "gamereflex", "quicksave", "vacgo", "scanlook", "techgo", "goalsave", "advdone", "advundo", "locgo", "scanadd", "pin", "plbar", "defiidea", "defigo", "chrmode", "phsave", "cdtype", "remidea", "remday", "cssave", "cdsave", "remadd", "atok", "atno", "sortieidea", "sortiego", "dfpgo", "stsend", "bansave", "chefzero", "chefpre", "chefsay", "chefbefit", "strnext", "vidstory", "hltab", "hlcopy", "hlmanual", "hloff", "icspotes", "icscopy", "rcadj", "rcstop", "sharest", "sharevid"]);
