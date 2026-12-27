// Serveur de « On fait quoi ? » sur Cloudflare Workers (offre gratuite).
// Tout est rangé dans une base SQLite (Durable Object) : sauvegardes, tchat, médias, émojis, idées, notifications.
// Mêmes adresses et même fonctionnement que l'ancien serveur Netlify : l'appli n'a qu'à changer d'adresse.
import { DurableObject } from "cloudflare:workers";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PUT, OPTIONS",
  "access-control-allow-headers": "content-type, x-ofq-key, x-ofq-old, range",
  "access-control-expose-headers": "content-range, content-length, accept-ranges",
  "access-control-max-age": "86400",
};
const ID = /^[A-Za-z0-9_-]{1,40}$/, MSG = /^[A-Za-z0-9]{4,32}$/, MED = /^[a-z0-9]{10,40}$/, NAME = /^[a-z0-9_]{2,24}$/;
const KEEP = 45 * 864e5;
const PART = 3_000_000, SUB = 1_500_000, MAXPARTS = 70;   // jusqu'à ~200 Mo
const TYPES = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|quicktime|webm|3gpp|x-m4v)|audio\/(webm|ogg|mp4|mpeg|aac|x-m4a|wav))$/;
const OLD_API = "https://onfaitquoi-app.netlify.app/api/";
const GEM = "https://generativelanguage.googleapis.com/v1beta/";
function mergeBackup(old, neu) {
  if (!old || typeof old !== "object" || old.owner !== neu.owner) return neu;
  const del = new Set([...(old.deleted || []), ...(neu.deleted || [])]);
  const out = Object.assign({}, neu); out.deleted = [...del].slice(-500);
  const byId = (a, b, key) => { const m = new Map(); for (const x of a || []) if (x && key(x)) m.set(key(x), x); for (const x of b || []) if (x && key(x)) m.set(key(x), x); return [...m.values()].filter(x => !(x.id && del.has(x.id))); };
  out.logs = byId(old.logs, neu.logs, x => x.id);
  out.runs = byId(old.runs, neu.runs, x => x.id);
  const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  out.meals = byId(old.meals, neu.meals, x => x.id).filter(x => !x.day || x.day >= since);
  // séances d'avant l'appli (réglées par le serveur) : jamais perdues par un téléphone pas encore à jour
  if (Array.isArray(neu.members) && neu.members[0] && Array.isArray(old.members) && old.members[0] && old.members[0].pre != null && neu.members[0].pre == null)
    neu.members[0] = Object.assign({}, neu.members[0], { pre: old.members[0].pre });
  // poids : on garde toutes les pesées des deux téléphones
  if (Array.isArray(neu.members) && neu.members[0] && Array.isArray(old.members) && old.members[0]) {
    const a = old.members[0].weights, b = neu.members[0].weights;
    if (Array.isArray(a) && Array.isArray(b)) {
      const m = new Map(); for (const w of [...a, ...b]) if (w && (w.d || w.date)) m.set(w.d || w.date, w);
      neu.members[0] = Object.assign({}, neu.members[0], { weights: [...m.values()].sort((x, y) => ((x.d || x.date) < (y.d || y.date) ? -1 : 1)) });
    }
  }
  return out;
}
const SITE = "https://med0san.github.io/onfaitquoi/";
const DLEVELS = [["🌱", "Débutant"], ["💪", "Régulier"], ["🔥", "Motivé"], ["🦾", "Costaud"], ["⚙️", "Machine"], ["🐺", "Bête"], ["🗿", "Titan"], ["👑", "Légende"], ["🐐", "GOAT"]];
const DEX = { dc_barre: "Développé couché", squat_barre: "Squat", sdt: "Soulevé de terre", tractions: "Tractions", dev_mil: "Développé militaire", rowing_barre: "Rowing barre", presse: "Presse à cuisses", curl_barre: "Curl barre", leg_ext: "Leg extension", leg_curl: "Leg curl", tirage: "Tirage vertical", dc_halt: "Développé haltères", dips: "Dips" };
const DQUIZ = [["Combien de protéines dans 100 g de poulet cuit ?", ["~10 g", "~30 g", "~60 g"], 1], ["Le plus gros muscle du corps ?", ["Les pecs", "Les fessiers", "Les biceps"], 1], ["Pour progresser il faut surtout…", ["Changer d'exo tout le temps", "Ajouter poids ou reps petit à petit", "S'entraîner tous les jours"], 1], ["Les tractions travaillent surtout…", ["Le dos", "Les pecs", "Les mollets"], 0], ["Repos entre 2 séries lourdes ?", ["20 s", "2 à 3 min", "10 min"], 1], ["« RIR 2 » veut dire…", ["2 reps en réserve", "2 séries de plus", "2 min de repos"], 0], ["Combien de calories dans 1 g de gras ?", ["4", "9", "1"], 1], ["Le soulevé de terre travaille surtout…", ["La chaîne arrière", "Les pecs", "Les biceps"], 0], ["Séries par muscle et par semaine pour progresser ?", ["1 à 2", "10 à 20", "50"], 1], ["La créatine sert à…", ["Gagner un peu de force", "Perdre du gras", "Mieux dormir"], 0], ["Combien d'heures de sommeil pour bien récupérer ?", ["4 à 5 h", "7 à 9 h", "12 h"], 1], ["Les dips travaillent surtout…", ["Triceps et pecs", "Dos", "Mollets"], 0], ["Un œuf, c'est combien de protéines ?", ["~6 g", "~20 g", "~1 g"], 0], ["Pour sécher, le plus important ?", ["Abdos tous les jours", "Manger un peu moins que ce qu'on dépense", "Arrêter le pain"], 1], ["Le face pull travaille…", ["L'arrière des épaules", "Les quadriceps", "Les abdos"], 0]];
const DSEANCES = { salle: [["Push (pecs, épaules, triceps)", ["Développé couché 4×6-8", "Développé incliné haltères 3×8-10", "Développé militaire 3×8", "Élévations latérales 3×12-15", "Dips 3×max", "Extension triceps poulie 3×12"]], ["Pull (dos, biceps)", ["Tractions 4×max", "Rowing barre 4×8", "Tirage vertical 3×10", "Face pull 3×15", "Curl barre 3×10", "Curl marteau 3×12"]], ["Jambes", ["Squat 4×6-8", "Presse à cuisses 3×10", "Soulevé de terre roumain 3×8", "Leg curl 3×12", "Fentes marchées 3×10/jambe", "Mollets debout 4×15"]], ["Full body", ["Squat 3×8", "Développé couché 3×8", "Rowing haltère 3×10", "Développé militaire 3×10", "Gainage 3×45 s"]]],
  street: [["Street full body", ["Tractions 5×max", "Dips 5×max", "Pompes 4×20", "Squats sautés 4×15", "Relevés de jambes 4×12"]], ["Street haut du corps", ["Tractions 6×5", "Pompes diamant 4×12", "Dips 4×10", "Australian rows 4×12", "Gainage 3×1 min"]]],
  maison: [["Maison sans matériel", ["Pompes 4×15", "Squats 4×20", "Fentes 3×12/jambe", "Pompes déclinées 3×10", "Gainage 3×45 s", "Burpees 3×10"]], ["HIIT 20 min", ["40 s burpees / 20 s repos", "40 s squats sautés / 20 s repos", "40 s mountain climbers / 20 s repos", "40 s pompes / 20 s repos", "Recommence 5 fois"]]] };
const DMOTIV = ["💪 La séance que tu ne veux pas faire, c'est celle qui compte le plus.", "🔥 Personne ne s'est jamais regretté d'être allé à la salle.", "🏋️ Pas besoin d'être motivé, juste d'y aller.", "⏰ Dans un an, tu seras content d'avoir commencé aujourd'hui.", "🦍 Le canapé ne t'a jamais rendu plus fort.", "🧠 La discipline bat la motivation tous les jours.", "📈 1 rep de plus que la dernière fois. C'est tout.", "🥶 Il fait froid ? La salle est chauffée.", "👑 Les records ne se battent pas tout seuls.", "😤 Fais-le pour la photo de l'été."];

const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store", ...extra } });
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
async function sha(s) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ofq:" + s))); }
const b64u = buf => { let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const clean = (s, n) => String(s || "").replace(/\s+$/, "").slice(0, n);
const rid = () => Math.random().toString(36).slice(2, 12);
const tsOfId = id => parseInt(id.slice(0, 8), 36) || 0;

export default {
  // dimanche soir : récap de la semaine sur Discord et dans l'appli
  async scheduled(ev, env, ctx) {
    const db = env.DB.get(env.DB.idFromName("ofq"));
    ctx.waitUntil((ev.cron === "0 19 * * 0" ? db.recapRun() : db.cronRun(ev.cron)).catch(() => null));
  },
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/") && u.pathname !== "/discord") return json({ ok: true, app: "On fait quoi ?", site: SITE });
    const stub = env.DB.get(env.DB.idFromName("ofq"));
    try { return await stub.fetch(req); }
    catch (e) { return json({ error: "server", msg: String(e && e.message || e) }, 500); }
  },
};

export class DB extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS backups (grp TEXT, mid TEXT, body TEXT, kh TEXT, at INTEGER, PRIMARY KEY (grp, mid));
      CREATE TABLE IF NOT EXISTS msgs (grp TEXT, pair TEXT, ts INTEGER, id TEXT, body TEXT, PRIMARY KEY (grp, pair, ts, id));
      CREATE INDEX IF NOT EXISTS msgs_id ON msgs (grp, pair, id);
      CREATE TABLE IF NOT EXISTS media_meta (grp TEXT, id TEXT, mid TEXT, type TEXT, size INTEGER, parts INTEGER, ts INTEGER, done INTEGER, PRIMARY KEY (grp, id));
      CREATE TABLE IF NOT EXISTS media (grp TEXT, id TEXT, c INTEGER, data BLOB, PRIMARY KEY (grp, id, c));
      CREATE TABLE IF NOT EXISTS run_tracks (grp TEXT, id TEXT, mid TEXT, body TEXT, at INTEGER, PRIMARY KEY (grp, id));
      CREATE TABLE IF NOT EXISTS run_segs (grp TEXT, id TEXT, mid TEXT, body TEXT, at INTEGER, PRIMARY KEY (grp, id));
      CREATE TABLE IF NOT EXISTS run_eff (grp TEXT, seg TEXT, run TEXT, mid TEXT, s REAL, d TEXT, PRIMARY KEY (grp, seg, run));
    `);
    this.vap = null;
  }
  // --- petits outils ---
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  kget(k) { const r = this.one("SELECT v FROM kv WHERE k = ?", k); return r ? r.v : null; }
  kjson(k) { const v = this.kget(k); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  kdel(k) { this.sql.exec("DELETE FROM kv WHERE k = ?", k); }
  kset(k, v) { this.sql.exec("INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)", k, typeof v === "string" ? v : JSON.stringify(v)); }
  backup(grp, mid) { const r = this.one("SELECT body FROM backups WHERE grp = ? AND mid = ?", grp, mid); try { return r ? JSON.parse(r.body) : null; } catch (e) { return null; } }
  async authed(grp, mid, req) {
    const key = req.headers.get("x-ofq-key") || "";
    if (key.length < 20) return "key";
    const r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r || !r.kh) return "nobackup";
    // anti-devinette : après 10 mauvais codes en 15 min, ce profil est bloqué 15 min
    const fk = `af/${grp}/${mid}`, f = this.kjson(fk), now = Date.now();
    if (f && f.n >= 10 && now - f.t < 15 * 60000) return "wait";
    if (r.kh === await sha(key)) { if (f) this.kset(fk, ""); return ""; }
    const n = f && now - f.t < 15 * 60000 ? f.n + 1 : 1;
    this.kset(fk, { n, t: n === 1 ? now : f.t });
    return "locked";
  }
  // ce qu'on montre à quelqu'un qui n'est pas connecté : juste de quoi choisir son prénom
  lightBody(b) {
    if (!b || typeof b !== "object") return b;
    const ms = (Array.isArray(b.members) ? b.members : []).slice(0, 3).map(m => m && typeof m === "object" ? {
      id: m.id, name: m.name, color: m.color, photo: m.photo, av: m.av, place: m.place, upd: m.upd,
      pin: m.pin && typeof m.pin === "object" ? { v: m.pin.v, at: m.pin.at, set: !!m.pin.hash && !m.pin.reset, reset: m.pin.reset } : m.pin
    } : m);
    return { v: b.v, owner: b.owner, at: b.at, group: b.group, members: ms, roster: b.roster || null, light: 1 };
  }
  noPin(b, keep) {
    if (!b || !Array.isArray(b.members)) return b;
    return Object.assign({}, b, { members: b.members.map(m => m && m.id !== keep && m.pin && typeof m.pin === "object" ? Object.assign({}, m, { pin: { v: m.pin.v, at: m.pin.at, set: !!m.pin.hash && !m.pin.reset, reset: m.pin.reset } }) : m) });
  }
  async need(grp, mid, req) { const a = await this.authed(grp, mid, req); return a ? json({ error: a }, a === "locked" ? 403 : 401) : null; }
  placeOf(grp, mid) { const p = this.backup(grp, mid), m = p && (p.members || []).find(x => x && x.id === mid); return m && m.place === "street" ? (m.equip && Object.values(m.equip).some(Boolean) ? "street" : "maison") : "salle"; }
  isLeader(grp, mid) { const p = this.backup(grp, mid); return !!(p && p.roster); }

  async fetch(req) {
    const u = new URL(req.url), p = u.pathname.replace(/\/+$/, "").split("/").slice(2).map(decodeURIComponent);
    const [what, a, b, c] = p;
    if (u.pathname === "/discord") return this.discordInteraction(req);
    try {
      if (what === "discord") return await this.discordAdmin(req, u);
      if (what === "backup") return await this.backupApi(req, a, b, u);
      if (what === "login") return await this.loginApi(req, a, b);
      if (what === "chat") return await this.chatApi(req, u, a, b);
      if (what === "media") return await this.mediaApi(req, u, a, b);
      if (what === "push") return await this.pushApi(req, a, b);
      if (what === "gif") return await this.gifApi(req, u, a, b, c);
      if (what === "emoji") return await this.emojiApi(req, a, b);
      if (what === "sugg") return await this.suggApi(req, a, b);
      if (what === "defi") return await this.defiApi(req, a, b);
      if (what === "story") return await this.storyApi(req, a, b);
      if (what === "chef") return await this.chefApi(req, a, b);
      if (what === "health") return await this.healthApi(req, a, b, u);
      if (what === "ics") return await this.icsApi(req, a, b, u);
      if (what === "icstok") return await this.icsTok(req, a, b);
      if (what === "grp") return await this.grpInfoApi(req, a, b);
      if (what === "sortie") return await this.sortieApi(req, a, b);
      if (what === "ai") return await this.aiApi(req, a, b, c);
      if (what === "rtc") return await this.rtcApi(req, u, a, b, c);
      if (what === "loc") return await this.locApi(req, a, b);
      if (what === "runs") return await this.runsApi(req, a, b, u);
      if (what === "og") return await this.ogApi(u);
      if (what === "dlink") return await this.dlinkApi(req, a, b);
      if (["crowd", "broken", "daily", "legend", "rx", "tour"].includes(what)) return await this.grpApi(req, what, a, b);
      if (what === "recap" && req.method === "GET") return json(a === this.dGroup() ? (this.kjson("recap/" + a) || {}) : {});
      if (what === "feedrx" && req.method === "GET") return json(a === this.dGroup() ? await this.feedReacts() : { items: [] }, 200, { "cache-control": "public, max-age=60" });
      if (what === "import") return await this.importApi(req, u);
      return json({ error: "not found" }, 404);
    } catch (e) { return json({ error: "server", msg: String(e && e.message || e) }, 500); }
  }

  // ---------- sauvegardes ----------
  // vérifier un code sur le serveur (le code n'est plus lisible par tout le monde)
  async loginApi(req, grp, mid) {
    if (!grp || !mid || !ID.test(grp) || !ID.test(mid) || req.method !== "POST") return json({ error: "bad" }, 400);
    const r = this.one("SELECT kh, body FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r) return json({ error: "nobackup" }, 404);
    if (!r.kh) {
      // ancien profil sans clé enregistrée : on donne son code chiffré à vérifier sur le téléphone, 5 fois / 15 min max
      const fk = `lh/${grp}/${mid}`, f = this.kjson(fk), now = Date.now(), n = f && now - f.t < 15 * 60000 ? f.n + 1 : 1;
      if (n > 5) return json({ error: "wait" }, 429);
      this.kset(fk, { n, t: n === 1 ? now : f.t });
      let pin = null; try { const m = (JSON.parse(r.body).members || []).find(x => x && x.id === mid); pin = m && m.pin || null; } catch (e) {}
      return json({ ok: false, nokh: true, pin });
    }
    const a = await this.authed(grp, mid, req);
    if (a === "wait") return json({ error: "wait" }, 429);
    return a ? json({ ok: false, error: a }, 403) : json({ ok: true });
  }
  async backupApi(req, grp, mid, u) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    if (req.method === "GET") {
      // connecté (x-ofq-key + ?me=) : tout le groupe, sans les codes des autres ; sinon : juste les prénoms
      const me = u.searchParams.get("me") || (mid || "");
      const ok = me && ID.test(me) && !(await this.authed(grp, me, req));
      if (mid) { const e = this.backup(grp, mid); if (!e) return json({ error: "not found" }, 404); return json(ok && me === mid ? e : ok ? this.noPin(e, me) : this.lightBody(e)); }
      const items = {};
      for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ? LIMIT 80", grp)) { try { const b = JSON.parse(r.body); items[r.mid] = ok ? this.noPin(b, me) : this.lightBody(b); } catch (e) {} }
      return json({ items, at: Date.now(), full: !!ok });
    }
    if (req.method === "PUT") {
      if (!mid) return json({ error: "mid" }, 400);
      const key = req.headers.get("x-ofq-key") || "";
      if (key.length < 20) return json({ error: "key" }, 401);
      const body = await req.text();
      if (new TextEncoder().encode(body).length > 1_900_000) return json({ error: "too big" }, 413);
      let data; try { data = JSON.parse(body); } catch (e) { return json({ error: "json" }, 400); }
      if (!data || data.owner !== mid) return json({ error: "owner" }, 400);
      const kh = await sha(key), cur = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
      if (cur && cur.kh && cur.kh !== kh) {
        const old = req.headers.get("x-ofq-old") || "";
        if (!old || (await sha(old)) !== cur.kh) return json({ error: "locked" }, 403);
      }
      // deux téléphones sur le même profil : on fusionne au lieu d'écraser (rien ne se perd)
      let out = body;
      const prev = this.one("SELECT body FROM backups WHERE grp = ? AND mid = ?", grp, mid);
      if (!prev && grp === this.dGroup() && !this.kget("welcome/" + grp + "/" + mid)) {
        this.kset("welcome/" + grp + "/" + mid, "1");
        const me0 = (data.members || []).find(x => x && x.id === mid), nm0 = (me0 && me0.name || mid).slice(0, 30), pl0 = me0 && me0.place === "street" ? "sans salle 🌳" : "en salle 🏋️";
        this.ctx.waitUntil(this.discordFeed(grp, `👋 Bienvenue à **${nm0}** sur l'appli (${pl0}) ! Allez, on l'accueille 💪`).catch(() => null));
      }
      if (prev) { try { out = JSON.stringify(mergeBackup(JSON.parse(prev.body), data)); } catch (e) { out = body; } }
      if (new TextEncoder().encode(out).length > 1_900_000) out = body;
      this.sql.exec("INSERT OR REPLACE INTO backups (grp, mid, body, kh, at) VALUES (?, ?, ?, ?, ?)", grp, mid, out, kh, Date.now());
      return json({ ok: true, at: Date.now() });
    }
    return json({ error: "method" }, 405);
  }

  // ---------- tchat ----------
  async chatApi(req, u, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    const since = +(u.searchParams.get("since") || 0) || 0;
    if (req.method === "GET") {
      if (mid && u.searchParams.get("dms")) {
        const bad = await this.need(grp, mid, req); if (bad) return bad;
        const msgs = this.all("SELECT pair, body FROM msgs WHERE grp = ? AND pair != '' AND ts > ? ORDER BY ts DESC", grp, since)
          .filter(r => r.pair.split("__").includes(mid)).slice(0, 300).reverse().map(r => JSON.parse(r.body));
        const sm = this.kjson("seen/" + grp) || {}, seen = {};
        for (const [x, v] of Object.entries(sm)) if (x !== mid && v && v.d && v.d[mid]) seen[x] = v.d[mid];
        return json({ msgs, seen, at: Date.now() });
      }
      // le tchat de l'équipe n'est lisible que par les membres connectés
      const me = mid || u.searchParams.get("me") || "";
      if (!me || !ID.test(me)) return json({ error: "key" }, 401);
      { const bad = await this.need(grp, me, req); if (bad) return bad; }
      const rows = this.all("SELECT body FROM msgs WHERE grp = ? AND pair = '' AND ts > ? ORDER BY ts DESC LIMIT 200", grp, since).reverse();
      const sm = this.kjson("seen/" + grp) || {}, seen = {};
      for (const [x, v] of Object.entries(sm)) if (v && v.t) seen[x] = v.t;
      return json({ msgs: rows.map(r => JSON.parse(r.body)), seen, pin: this.kjson("pin/" + grp), at: Date.now() });
    }
    if (req.method !== "POST") return json({ error: "method" }, 405);
    if (!mid) return json({ error: "mid" }, 400);
    const bad = await this.need(grp, mid, req); if (bad) return bad;
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    body = body || {};
    const to = typeof body.to === "string" && ID.test(body.to) && body.to !== mid ? body.to : null;
    const pair = to ? [mid, to].sort().join("__") : "";

    // message épinglé en haut du tchat de l'équipe
    if (body.pin) {
      const id = String(body.pin.id || "");
      if (body.pin.on === false) { this.kset("pin/" + grp, "null"); return json({ ok: true, pin: null }); }
      if (!MSG.test(id) || !this.one("SELECT 1 AS x FROM msgs WHERE grp = ? AND pair = '' AND id = ?", grp, id)) return json({ error: "id" }, 400);
      const pin = { id, by: mid, ts: Date.now() }; this.kset("pin/" + grp, pin);
      return json({ ok: true, pin });
    }
    // « vu » : jusqu'où j'ai lu une conversation (équipe ou privé)
    if (body.seen) {
      const c = String(body.seen.c || ""), ts = Math.min(Date.now() + 60000, +body.seen.ts || 0);
      if (!(ts > 0) || (c !== "team" && !ID.test(c))) return json({ error: "bad" }, 400);
      const kk = "seen/" + grp, sm = this.kjson(kk) || {}, me = sm[mid] = sm[mid] || {};
      if (c === "team") me.t = Math.max(me.t || 0, ts); else { me.d = me.d || {}; me.d[c] = Math.max(me.d[c] || 0, ts); }
      this.kset(kk, sm);
      return json({ ok: true });
    }

    if (body.del) {
      if (!MSG.test(String(body.del))) return json({ error: "id" }, 400);
      const r = this.one("SELECT ts, body FROM msgs WHERE grp = ? AND pair = ? AND id = ?", grp, pair, String(body.del));
      if (!r) return json({ ok: true, gone: true });
      if (JSON.parse(r.body).mid !== mid) return json({ error: "not yours" }, 403);
      this.sql.exec("DELETE FROM msgs WHERE grp = ? AND pair = ? AND id = ?", grp, pair, String(body.del));
      const tomb = { id: rid(), mid, t: "", ts: Date.now(), del: String(body.del) };
      if (to) tomb.to = to;
      this.sql.exec("INSERT INTO msgs (grp, pair, ts, id, body) VALUES (?, ?, ?, ?, ?)", grp, pair, tomb.ts, tomb.id, JSON.stringify(tomb));
      return json({ ok: true, msg: tomb });
    }

    const t = clean(body.t, 1000);
    const msg = { id: MSG.test(String(body.id || "")) ? String(body.id) : rid(), mid, t, ts: Date.now() };
    if (to) msg.to = to;
    const md = body.media;
    if (md && MED.test(md.id || "") && (md.kind === "image" || md.kind === "video" || md.kind === "audio")) {
      msg.media = { id: md.id, kind: md.kind, w: Math.min(10000, +md.w || 0), h: Math.min(10000, +md.h || 0) };
      if (md.kind === "audio") { msg.media.dur = Math.min(600, +md.dur || 0); if (Array.isArray(md.wave)) msg.media.wave = md.wave.slice(0, 48).map(n => Math.max(0, Math.min(9, Math.round(+n || 0)))).join(""); else if (typeof md.wave === "string" && /^[0-9]{1,48}$/.test(md.wave)) msg.media.wave = md.wave; }
      if (md.kind === "video") { msg.media.dur = Math.min(3600, +md.dur || 0); if (MED.test(md.poster || "")) msg.media.poster = md.poster; }
      if (md.gif) msg.media.gif = 1;
    }
    const g = body.gif;
    if (g && typeof g.url === "string" && /^https:\/\/media[0-9]*\.giphy\.com\/[\w\-/.]+$/.test(g.url)) {
      msg.gif = { url: g.url, w: Math.min(2000, +g.w || 0), h: Math.min(2000, +g.h || 0) };
      if (typeof g.mp4 === "string" && /^https:\/\/media[0-9]*\.giphy\.com\/[\w\-/.]+\.mp4$/.test(g.mp4)) msg.gif.mp4 = g.mp4;
    }
    if (body.re && MSG.test(String(body.re.id || ""))) msg.re = { id: String(body.re.id), mid: ID.test(body.re.mid || "") ? body.re.mid : "", t: clean(body.re.t, 120) };
    if (Array.isArray(body.mn)) msg.mn = body.mn.filter(x => x === "all" || ID.test(String(x))).slice(0, 30);
    const pl = body.poll;
    if (pl && !to) {
      const q = clean(pl.q, 200).trim(), o = (Array.isArray(pl.o) ? pl.o : []).map(x => clean(x, 80).trim()).filter(Boolean).slice(0, 8);
      if (q && o.length >= 2) { msg.poll = { q, o, multi: !!pl.multi }; if (pl.kind === "heure") msg.poll.kind = "heure"; }
    }
    const rx = body.react;
    if (rx && MSG.test(String(rx.id || "")) && typeof rx.e === "string" && rx.e.length <= 40 && (/^:[a-z0-9_]{2,24}:$/.test(rx.e) || /\p{Extended_Pictographic}/u.test(rx.e))) msg.react = { id: String(rx.id), e: rx.e, on: rx.on !== false };
    const sk = body.sticker;
    if (sk && MED.test(sk.id || "") && NAME.test(sk.name || "")) msg.sticker = { id: sk.id, name: sk.name, gif: sk.gif ? 1 : 0 };
    const ed = body.edit;
    if (ed && MSG.test(String(ed.id || "")) && t.trim()) msg.edit = { id: String(ed.id) };
    const v = body.vote;
    if (v && MSG.test(String(v.p || "")) && Array.isArray(v.o)) msg.vote = { p: String(v.p), o: v.o.map(n => +n).filter(n => Number.isInteger(n) && n >= 0 && n < 8).slice(0, 8) };
    if (!t.trim() && !msg.media && !msg.gif && !msg.poll && !msg.vote && !msg.react && !msg.sticker) return json({ error: "empty" }, 400);

    this.sql.exec("INSERT OR REPLACE INTO msgs (grp, pair, ts, id, body) VALUES (?, ?, ?, ?, ?)", grp, pair, msg.ts, msg.id, JSON.stringify(msg));
    if (msg.vote && !to) this.ctx.waitUntil(this.heureCheck(grp, msg.vote.p).catch(() => null));
    if (!msg.vote && !msg.react && !msg.edit) this.ctx.waitUntil(this.pushGroup(grp, mid, to ? [to] : null, { mn: msg.mn || [], msg }).catch(() => null));
    if (Math.random() < 0.05) this.sql.exec("DELETE FROM msgs WHERE ts < ?", Date.now() - KEEP);
    return json({ ok: true, msg });
  }

  // ---------- photos et vidéos ----------
  async mediaApi(req, u, grp, x) {
    if (!grp || !ID.test(grp) || !x || !ID.test(x)) return json({ error: "bad id" }, 400);
    if (req.method === "GET") {
      const id = x;
      if (!MED.test(id)) return json({ error: "bad id" }, 400);
      const meta = this.one("SELECT type, size FROM media_meta WHERE grp = ? AND id = ? AND done = 1", grp, id);
      if (!meta) return json({ error: "not found" }, 404);
      const size = meta.size, rng = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
      let start = 0, end = size - 1, partial = false;
      if (rng) { partial = true; if (rng[1] !== "") start = +rng[1]; if (rng[2] !== "") end = Math.min(size - 1, +rng[2]); if (rng[1] === "" && rng[2] !== "") { start = Math.max(0, size - +rng[2]); end = size - 1; } }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { ...CORS, "content-range": `bytes */${size}` } });
      end = Math.min(end, (Math.floor(start / PART) + 1) * PART - 1);   // au plus jusqu'à la fin du morceau de 3 Mo
      const c0 = Math.floor(start / SUB), c1 = Math.floor(end / SUB);
      const rows = this.all("SELECT c, data FROM media WHERE grp = ? AND id = ? AND c >= ? AND c <= ? ORDER BY c", grp, id, c0, c1);
      if (rows.length !== c1 - c0 + 1) return json({ error: "part missing" }, 404);
      const buf = new Uint8Array((c1 - c0 + 1) * SUB); let n = 0;
      for (const r of rows) { const d = new Uint8Array(r.data); buf.set(d, n); n += d.length; }
      const body = buf.subarray(start - c0 * SUB, Math.min(n, end - c0 * SUB + 1));
      if (!partial && size > body.length) partial = true;
      const h = { ...CORS, "content-type": meta.type, "accept-ranges": "bytes", "content-length": String(body.length), "cache-control": "public, max-age=31536000, immutable" };
      if (partial) h["content-range"] = `bytes ${start}-${start + body.length - 1}/${size}`;
      return new Response(body, { status: partial ? 206 : 200, headers: h });
    }
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const mid = x, id = u.searchParams.get("id") || "", type = u.searchParams.get("type") || "";
    const part = +u.searchParams.get("part"), total = +u.searchParams.get("total"), size = +u.searchParams.get("size");
    if (!MED.test(id) || !TYPES.test(type) || !Number.isInteger(part) || !Number.isInteger(total) || total < 1 || total > MAXPARTS || part < 0 || part >= total || !(size > 0) || size > total * PART) return json({ error: "params" }, 400);
    const k = req.headers.get("x-ofq-key") || "", r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r || !r.kh || k.length < 20 || r.kh !== await sha(k)) return json({ error: "locked" }, 403);
    const meta = this.one("SELECT mid, done FROM media_meta WHERE grp = ? AND id = ?", grp, id);
    if (meta && meta.done) return json({ error: "exists" }, 409);
    if (part > 0 && (!meta || meta.mid !== mid)) return json({ error: "order" }, 409);
    if (part === 0 && meta && meta.mid !== mid) return json({ error: "exists" }, 409);
    const buf = new Uint8Array(await req.arrayBuffer());
    if (!buf.length || buf.length > PART || (part < total - 1 && buf.length !== PART)) return json({ error: "size" }, 413);
    if (part === total - 1 && part * PART + buf.length !== size) return json({ error: "size mismatch" }, 400);
    this.storeMedia(grp, id, part, buf);
    this.sql.exec("INSERT OR REPLACE INTO media_meta (grp, id, mid, type, size, parts, ts, done) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", grp, id, mid, type, size, total, Date.now(), part === total - 1 ? 1 : 0);
    if (part === total - 1) {
      if (Math.random() < 0.05) this.cleanMedia();
      return json({ ok: true, done: true, id });
    }
    return json({ ok: true, part });
  }
  storeMedia(grp, id, part, buf) {
    for (let o = 0, s = 0; o < buf.length; o += SUB, s++) this.sql.exec("INSERT OR REPLACE INTO media (grp, id, c, data) VALUES (?, ?, ?, ?)", grp, id, part * 2 + s, buf.slice(o, o + SUB));
  }
  cleanMedia() {
    const lim = Date.now() - KEEP;
    // les médias utilisés comme émojis ou autocollants restent
    const keep = new Set();
    for (const r of this.all("SELECT v FROM kv WHERE k LIKE 'emojis/%'")) { try { const l = JSON.parse(r.v); [...l.emojis, ...l.stickers].forEach(e => keep.add(e.media)); } catch (e) {} }
    for (const r of this.all("SELECT body FROM backups")) { try { (JSON.parse(r.body).members || []).forEach(m => { if (!m) return; if (m.photo) keep.add(m.photo); if (m.exPics && typeof m.exPics === "object") Object.values(m.exPics).forEach(x => typeof x === "string" && keep.add(x)); }); } catch (e) {} }   // photos de profil et de réglages machine
    for (const r of this.all("SELECT grp, id FROM media_meta")) {
      const t = tsOfId(r.id);
      if (t && t < lim && !keep.has(r.id)) { this.sql.exec("DELETE FROM media WHERE grp = ? AND id = ?", r.grp, r.id); this.sql.exec("DELETE FROM media_meta WHERE grp = ? AND id = ?", r.grp, r.id); }
    }
  }

  // ---------- notifications (Web Push) ----------
  async vapid() {
    if (this.vap) return this.vap;
    let v = this.kjson("vapid");
    if (!v) {
      const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
      v = { pub: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey) };
      if (!this.kget("vapid")) this.kset("vapid", v); else v = this.kjson("vapid");
    }
    const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    this.vap = { pub: v.pub, key };
    return this.vap;
  }
  async jwt(aud) {
    const { key } = await this.vapid();
    const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
    const head = enc({ typ: "JWT", alg: "ES256" });
    const body = enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE });
    const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(head + "." + body));
    return head + "." + body + "." + b64u(sig);
  }
  async sendPush(endpoint, sub, payload) {
    const u = new URL(endpoint);
    if (u.protocol !== "https:") return 0;
    const { pub } = await this.vapid();
    const h = { TTL: "86400", Urgency: "high", Authorization: `vapid t=${await this.jwt(u.origin)}, k=${pub}` };
    let body = null;
    if (payload && sub && sub.p256dh && sub.auth) {
      try { body = await encrypt(sub.p256dh, sub.auth, new TextEncoder().encode(JSON.stringify(payload))); h["Content-Encoding"] = "aes128gcm"; h["Content-Type"] = "application/octet-stream"; }
      catch (e) { body = null; }
    }
    if (!body) h["Content-Length"] = "0";
    const r = await fetch(endpoint, { method: "POST", headers: h, body });
    return r.status;
  }
  nameOf(grp, mid) {
    for (const r of this.all("SELECT body FROM backups WHERE grp = ?", grp)) {
      try { const p = JSON.parse(r.body); const m = (p.members || []).find(x => x && x.id === mid && x.name); if (m) return String(m.name).slice(0, 40); } catch (e) {}
    }
    return "Un pote";
  }
  note(grp, msg) {
    const nm = this.nameOf(grp, msg.mid);
    const what = msg.t || (msg.media ? (msg.media.gif ? "GIF" : msg.media.kind === "video" ? "🎬 Vidéo" : msg.media.kind === "audio" ? "🎤 Message vocal" : "📷 Photo") : msg.gif ? "GIF" : msg.sticker ? "Autocollant" : msg.poll ? "📊 Sondage : " + msg.poll.q : "…");
    return { nm, title: msg.to ? `🔒 ${nm}` : `💬 ${nm}`, body: what.slice(0, 180) };
  }
  async pushGroup(grp, exceptMid, only, opts = {}) {
    const { pub } = await this.vapid();
    const mn = opts.mn || [], now = Date.now(), targets = [], diag = {};
    for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) {
      const mid = r.mid;
      if (mid === exceptMid || (only && !only.includes(mid))) continue;
      let p; try { p = JSON.parse(r.body); } catch (e) { continue; }
      const s = p && p.sub;
      if (!s || !s.endpoint) { diag[mid] = "pas abonné"; continue; }
      if (s.k !== pub) { diag[mid] = "ancienne clé"; continue; }
      const important = !!only || mn.includes(mid) || mn.includes("all");
      if (quiet(p.dnd, important)) { diag[mid] = "ne pas déranger"; continue; }
      targets.push({ ep: s.endpoint, sub: s, important, mid, ping: mn.includes(mid) || mn.includes("all") });
    }
    const res = await Promise.all(targets.slice(0, 40).map(async t => {
      const k = "last/" + hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t.ep))).slice(0, 24);
      if (!t.important && now - (+this.kget(k) || 0) < 15000) { diag[t.mid] = "regroupé"; return -1; }
      this.kset(k, String(now));
      let pl = null;
      if (opts.call) pl = { web_push: 8030, notification: { title: `${opts.call.video ? "🎥" : "📞"} ${opts.call.nm} t'appelle`, body: opts.call.grp ? "Appel de groupe · touche pour répondre" : "Touche pour répondre", navigate: SITE + "#call", tag: "call", require_interaction: true }, ofq: { call: 1 } };
      else if (opts.test && opts.text) pl = { web_push: 8030, notification: { title: "On fait quoi ?", body: opts.text, navigate: SITE, tag: "rappel" }, ofq: { test: 1 } };
      else if (opts.test) pl = { web_push: 8030, notification: { title: "🔔 Test réussi", body: "Les notifications marchent sur ce téléphone 👍", navigate: SITE, tag: "test" }, ofq: { test: 1 } };
      else if (opts.msg) {
        const n = opts.note || this.note(grp, opts.msg), title = t.ping ? `📣 ${n.nm} t'a mentionné` : n.title;
        pl = { web_push: 8030, notification: { title, body: n.body, navigate: SITE + "#chat", tag: "chat" }, ofq: { chat: 1, m: { id: opts.msg.id, mid: opts.msg.mid, ts: opts.msg.ts, to: opts.msg.to || null, mn: opts.msg.mn || [], title, n: n.body } } };
      } else pl = { web_push: 8030, notification: { title: "On fait quoi ?", body: opts.text || "Du nouveau dans l'équipe 💪", navigate: SITE, tag: "ofq" }, ofq: {} };
      const st = await this.sendPush(t.ep, t.sub, pl).catch(e => "err " + (e.message || e));
      diag[t.mid] = st;
      if (st === 404 || st === 410) {   // abonnement mort : on l'oublie pour que le téléphone en refasse un
        const p = this.backup(grp, t.mid);
        if (p && p.sub && p.sub.endpoint === t.ep) { p.sub = null; this.sql.exec("UPDATE backups SET body = ? WHERE grp = ? AND mid = ?", JSON.stringify(p), grp, t.mid); }
      }
      return st;
    }));
    if (!opts.test) this.kset("diag/" + grp, { at: now, r: diag });
    return { diag, sent: res.filter(s => s >= 200 && s < 300).length, grouped: res.filter(s => s === -1).length, total: targets.length };
  }
  async pushApi(req, grp, mid) {
    if (grp === "key" && req.method === "GET") return json({ pub: (await this.vapid()).pub });
    if (grp === "diag" && req.method === "GET" && mid && ID.test(mid)) return json(this.kjson("diag/" + mid) || {});
    if (req.method !== "POST" || !grp || !mid || !ID.test(grp) || !ID.test(mid)) return json({ error: "bad" }, 400);
    const key = req.headers.get("x-ofq-key") || "", r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r || !r.kh || key.length < 20 || r.kh !== await sha(key)) return json({ error: "locked" }, 403);
    let body = {}; try { body = await req.json(); } catch (e) {}
    if (body && body.test) return json(Object.assign({ ok: true }, await this.pushGroup(grp, null, [mid], { test: true })));
    // 👋 relance d'un pote : une notif à lui seul, une fois par jour maximum
    if (body && typeof body.nudge === "string" && ID.test(body.nudge) && body.nudge !== mid) {
      const nk = `nudge/${grp}/${mid}/${body.nudge}`;
      if (Date.now() - (+this.kget(nk) || 0) < 20 * 36e5) return json({ ok: true, skipped: true });
      this.kset(nk, String(Date.now()));
      return json(Object.assign({ ok: true }, await this.pushGroup(grp, mid, [body.nudge], { text: `👋 ${this.nameOf(grp, mid)} te relance : on y retourne cette semaine ? 💪`, test: true })));
    }
    // 🥊 record d'un pote battu : une notif à lui seul (au plus une par paire toutes les 6 h)
    if (body && Array.isArray(body.beat)) {
      const nm = this.nameOf(grp, mid), by = {}; let sent = 0;
      for (const x of body.beat.slice(0, 12)) if (x && typeof x.to === "string" && ID.test(x.to) && x.to !== mid && typeof x.t === "string" && x.t.trim()) (by[x.to] = by[x.to] || []).push(x.t.replace(/[\r\n]+/g, " ").trim().slice(0, 70));
      for (const [to, L] of Object.entries(by)) {
        const bk = `beat/${grp}/${mid}/${to}`; if (Date.now() - (+this.kget(bk) || 0) < 6 * 36e5) continue; this.kset(bk, String(Date.now()));
        await this.pushGroup(grp, mid, [to], { text: `🥊 ${nm} a battu ton record : ${L[0]}${L.length > 1 ? ` (+ ${L.length - 1} autre${L.length > 2 ? "s" : ""})` : ""}. Tu le reprends quand ?`, test: true }); sent++;
      }
      return json({ ok: true, sent });
    }
    // 🤝 « je viens avec toi »
    if (body && body.mate && typeof body.mate.to === "string" && ID.test(body.mate.to) && body.mate.to !== mid && /^\d{4}-\d{2}-\d{2}$/.test(body.mate.d || "") && /^\d{2}:\d{2}$/.test(body.mate.t || "")) {
      const { to, d, t } = body.mate, mk = `mate/${grp}/${mid}/${to}/${d}`; if (this.kget(mk)) return json({ ok: true, skipped: true }); this.kset(mk, "1");
      const day = new Date(parisTs(Date.now())).toISOString().slice(0, 10), when = d === day ? "aujourd'hui" : d === dayAdd(day, 1) ? "demain" : "le " + d.slice(8) + "/" + d.slice(5, 7);
      return json(Object.assign({ ok: true }, await this.pushGroup(grp, mid, [to], { text: `🤝 ${this.nameOf(grp, mid)} vient avec toi à la salle ${when} à ${t.replace(":", "h")} 💪`, test: true })));
    }
    if (body && typeof body.n === "string" && /à la salle/.test(body.n)) this.ctx.waitUntil(this.roleSync(true).catch(() => null));
    // un texte sans lettres (ex. « 3 ») n'est pas une vraie nouvelle : ni Discord ni notif
    if (body && typeof body.n === "string" && !/\p{L}/u.test(body.n)) return json({ ok: true, skipped: "empty" });
    if (body && typeof body.n === "string" && body.n.trim()) this.ctx.waitUntil(this.discordFeed(grp, body.n.slice(0, 200)).catch(() => null));
    const k = `rl/${grp}/${mid}`;
    if (Date.now() - (+this.kget(k) || 0) < 20000) return json({ ok: true, skipped: true });
    this.kset(k, String(Date.now()));
    return json(Object.assign({ ok: true }, await this.pushGroup(grp, mid, null, { text: typeof body.n === "string" ? body.n.slice(0, 160) : "" })));
  }

  // ---------- GIF (Giphy) ----------
  async gifApi(req, u, sub, grp, mid) {
    if (req.method === "GET") {
      const key = this.env.GIPHY_KEY || this.kget("gifkey");
      if (!key) {   // pas encore de clé ici : on passe par l'ancien serveur tant qu'il répond
        try { const r = await fetch(OLD_API + "gif" + u.search); if (r.ok) return json(await r.json(), 200, { "cache-control": "public, max-age=600" }); } catch (e) {}
        return json({ nokey: true });
      }
      try { return json({ gifs: await giphy(key, (u.searchParams.get("q") || "").slice(0, 60)) }, 200, { "cache-control": "public, max-age=600" }); }
      catch (e) { return json({ error: "giphy", status: e.status || 0 }, 502); }
    }
    if (req.method !== "POST" || sub !== "key") return json({ error: "method" }, 405);
    if (!grp || !mid || !ID.test(grp) || !ID.test(mid)) return json({ error: "bad" }, 400);
    const k = req.headers.get("x-ofq-key") || "", r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r || !r.kh || k.length < 20 || r.kh !== await sha(k)) return json({ error: "locked" }, 403);
    if (!this.isLeader(grp, mid)) return json({ error: "leader only" }, 403);
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    const key = String(body && body.key || "").trim();
    if (!/^[A-Za-z0-9]{20,64}$/.test(key)) return json({ error: "format" }, 400);
    try { await giphy(key, "bravo"); } catch (e) { return json({ error: "invalid", status: e.status || 0 }, 400); }
    this.kset("gifkey", key);
    return json({ ok: true });
  }

  // ---------- émojis et autocollants ----------
  async emojiApi(req, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    const kk = "emojis/" + grp, lib = this.kjson(kk) || { emojis: [], stickers: [] };
    if (req.method === "GET") return json(lib);
    if (req.method !== "POST" || !mid) return json({ error: "method" }, 405);
    const k = req.headers.get("x-ofq-key") || "", r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r || !r.kh || k.length < 20 || r.kh !== await sha(k)) return json({ error: "locked" }, 403);
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    if (body && body.add) {
      const a = body.add, kind = a.kind === "sticker" ? "sticker" : "emoji", list = kind === "sticker" ? lib.stickers : lib.emojis;
      if (!NAME.test(a.name || "") || !MED.test(a.media || "")) return json({ error: "bad" }, 400);
      if (list.some(x => x.name === a.name)) return json({ error: "exists" }, 409);
      if (list.length >= (kind === "sticker" ? 30 : 50)) return json({ error: "full" }, 409);
      list.push({ name: a.name, media: a.media, gif: a.gif ? 1 : 0, by: mid, ts: Date.now() });
    } else if (body && body.del) {
      const kind = body.del.kind === "sticker" ? "stickers" : "emojis";
      const it = lib[kind].find(x => x.name === body.del.name); if (!it) return json(lib);
      if (it.by !== mid && !this.isLeader(grp, mid)) return json({ error: "not yours" }, 403);
      lib[kind] = lib[kind].filter(x => x !== it);
    } else return json({ error: "bad" }, 400);
    this.kset(kk, lib);
    return json(lib);
  }

  // ---------- boîte à idées ----------
  async suggApi(req, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    const kk = "sugg/" + grp, box = this.kjson(kk) || { items: [] };
    if (req.method === "GET") return json(box);
    if (req.method !== "POST" || !mid) return json({ error: "method" }, 405);
    const k = req.headers.get("x-ofq-key") || "", r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r || !r.kh || k.length < 20 || r.kh !== await sha(k)) return json({ error: "locked" }, 403);
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    if (body && body.add) {
      const t = String(body.add.t || "").trim().slice(0, 500);
      if (t.length < 3) return json({ error: "short" }, 400);
      if (box.items.length >= 300) box.items = box.items.filter(x => x.s !== "done" && x.s !== "no").slice(-250);
      box.items.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), mid, t, ts: Date.now(), votes: [mid], s: "new" });
    } else if (body && body.vote) {
      const it = box.items.find(x => x.id === body.vote); if (!it) return json({ error: "gone" }, 404);
      it.votes = it.votes.includes(mid) ? it.votes.filter(v => v !== mid) : it.votes.concat(mid);
    } else if (body && body.status) {
      const it = box.items.find(x => x.id === body.status.id); if (!it) return json({ error: "gone" }, 404);
      if (!["new", "plan", "done", "no"].includes(body.status.s)) return json({ error: "bad" }, 400);
      if (!this.isLeader(grp, mid)) return json({ error: "leader only" }, 403);
      it.s = body.status.s; if (body.status.note != null) it.note = String(body.status.note).slice(0, 300);
    } else if (body && body.del) {
      const it = box.items.find(x => x.id === body.del); if (!it) return json(box);
      if (it.mid !== mid && !this.isLeader(grp, mid)) return json({ error: "not yours" }, 403);
      box.items = box.items.filter(x => x !== it);
    } else return json({ error: "bad" }, 400);
    this.kset(kk, box);
    return json(box);
  }

  // ---------- infos du groupe (playlist) ----------
  async grpInfoApi(req, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    const kk = "grp/" + grp, info = this.kjson(kk) || {};
    if (req.method === "GET") return json(info);
    if (req.method !== "POST" || !mid) return json({ error: "method" }, 405);
    const bad = await this.need(grp, mid, req); if (bad) return bad;
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    if (body && typeof body.playlist === "string") {
      const u = body.playlist.trim().slice(0, 300);
      if (u && !/^https:\/\/[\w.-]+\/[^\s<>"]*$/.test(u)) return json({ error: "url" }, 400);
      info.playlist = u; info.by = mid; info.at = Date.now();
      if (u) this.ctx.waitUntil(this.discordFeed(grp, `🎧 ${this.nameOf(grp, mid)} a mis la playlist du groupe : ${u}`).catch(() => null));
    }
    this.kset(kk, info);
    return json(info);
  }
  // ---------- appels vocaux / vidéo : le serveur ne fait que passer les messages (WebRTC en direct entre téléphones) ----------
  async rtcIce() {
    const ice = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
    const id = this.env.TURN_KEY_ID, tok = this.env.TURN_KEY_TOKEN;
    if (!id || !tok) return { iceServers: ice, turn: false };
    const c = this.kjson("turncache");
    if (c && c.exp > Date.now()) return { iceServers: c.ice, turn: true };
    try {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 86400 }) });
      const j = await r.json();
      if (!r.ok || !j.iceServers) return { iceServers: ice, turn: false };
      const out = j.iceServers.map(x => Object.assign({}, x, { urls: [].concat(x.urls).filter(u => !/:53\b/.test(u)) }));
      this.kset("turncache", { exp: Date.now() + 12 * 36e5, ice: out });
      return { iceServers: out, turn: true };
    } catch (e) { return { iceServers: ice, turn: false }; }
  }
  rtcOk(ws) { try { const a = ws.deserializeAttachment(); return !!(a && a.ok); } catch (e) { return false; } }
  rtcSockets(grp, mid) { return this.ctx.getWebSockets(grp + "|" + mid).filter(w => this.rtcOk(w)); }
  rtcOnline(grp) {
    const on = new Set();
    for (const ws of this.ctx.getWebSockets()) { if (!this.rtcOk(ws)) continue; const t = (this.ctx.getTags(ws) || [])[0] || ""; const [g, m] = t.split("|"); if (g === grp && m) on.add(m); }
    return [...on];
  }
  async rtcApi(req, u, sub, grp, mid) {
    if (sub === "ice" && req.method === "GET") return json(await this.rtcIce());
    if (sub === "ws") {
      if (!grp || !mid || !ID.test(grp) || !ID.test(mid)) return json({ error: "bad id" }, 400);
      if (req.headers.get("Upgrade") !== "websocket") return json({ error: "ws" }, 426);
      // la clé n'est pas dans l'adresse : le téléphone l'envoie dans le 1er message ({t:"auth"})
      const all = this.ctx.getWebSockets(grp + "|" + mid);
      for (let i = 0; i < all.length - 3; i++) { try { all[i].close(4000, "trop"); } catch (e) {} }
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1], [grp + "|" + mid]);
      pair[1].serializeAttachment({ ok: false, at: Date.now() });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    return json({ error: "bad" }, 400);
  }
  async webSocketMessage(ws, raw) {
    const tag = (this.ctx.getTags(ws) || [])[0] || "", [grp, mid] = tag.split("|");
    if (!grp || !mid || typeof raw !== "string" || raw.length > 60000) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== "string") return;
    if (!this.rtcOk(ws)) {
      if (m.t !== "auth") { try { ws.close(4001, "auth"); } catch (e) {} return; }
      const h = new Headers(); h.set("x-ofq-key", String(m.k || ""));
      const bad = await this.authed(grp, mid, { headers: h });
      if (bad) { try { ws.send(JSON.stringify({ t: "authko", e: bad })); ws.close(4003, "locked"); } catch (e) {} return; }
      ws.serializeAttachment({ ok: true, at: Date.now() });
      ws.send(JSON.stringify({ t: "authok", on: this.rtcOnline(grp) }));
      return;
    }
    if (m.t === "ping") { ws.send('{"t":"pong"}'); return; }
    if (m.t === "roomjoin" || m.t === "roomleave") { this.roomSet(grp, mid, m.t === "roomjoin"); return; }
    if (m.t === "room") { ws.send(JSON.stringify({ t: "room", on: this.roomGet(grp) })); return; }
    if (m.t === "who") { ws.send(JSON.stringify({ t: "who", on: this.rtcOnline(grp) })); return; }
    const tos = [].concat(m.to || []).filter(x => typeof x === "string" && ID.test(x) && x !== mid).slice(0, 12);
    const out = JSON.stringify(Object.assign({}, m, { from: mid, to: undefined }));
    const off = [];
    for (const to of tos) {
      const socks = this.rtcSockets(grp, to);
      if (!socks.length) off.push(to);
      for (const s of socks) { try { s.send(out); } catch (e) {} }
    }
    // personne en ligne pour cet appel : on fait sonner son téléphone (une seule notif par appel)
    if (m.t === "ring" && off.length && typeof m.id === "string" && /^[a-z0-9]{4,30}$/.test(m.id)) {
      const k = "ringpush/" + m.id, done = this.kjson(k) || [];
      const fresh = off.filter(x => !done.includes(x));
      if (fresh.length) {
        this.kset(k, done.concat(fresh));
        const nm = this.nameOf(grp, mid);
        this.ctx.waitUntil(this.pushGroup(grp, mid, fresh, { call: { nm, video: !!m.video, grp: !!m.group } }).catch(() => null));
      }
    }
    if (m.t === "missed" && tos.length) {
      const nm = this.nameOf(grp, mid);
      this.ctx.waitUntil(this.pushGroup(grp, mid, tos.filter(x => !this.rtcSockets(grp, x).length), { text: `📞 Appel manqué de ${nm}` }).catch(() => null));
    }
  }
  roomGet(grp) { const on = this.rtcOnline(grp); return (this.kjson("room/" + grp) || []).filter(x => on.includes(x)); }
  roomSet(grp, mid, inside) {
    let r = this.roomGet(grp).filter(x => x !== mid);
    if (inside) r.push(mid);
    r = r.slice(0, 6); this.kset("room/" + grp, r);
    const out = JSON.stringify({ t: "room", on: r, who: mid, join: !!inside });
    for (const w of this.ctx.getWebSockets()) { if (!this.rtcOk(w)) continue; const t = (this.ctx.getTags(w) || [])[0] || ""; if (t.startsWith(grp + "|")) try { w.send(out); } catch (e) {} }
  }
  async webSocketClose(ws, code) {
    try { const t = (this.ctx.getTags(ws) || [])[0] || "", [g, m] = t.split("|"); if (g && m && (this.kjson("room/" + g) || []).includes(m) && this.rtcSockets(g, m).filter(w => w !== ws).length === 0) this.roomSet(g, m, false); } catch (e) {}
    try { ws.close(code === 1005 ? 1000 : code, "bye"); } catch (e) {} }
  async webSocketError(ws) { try { ws.close(1011, "err"); } catch (e) {} }

  // ---------- connexion avec Discord : le bot donne le rôle « On fait quoi » tout seul ----------
  async dlinkApi(req, grp, mid) {
    if (req.method === "POST" && grp === "finish") {
      const b = await req.json().catch(() => ({})), code = String(b.code || ""), tok = String(b.token || "");
      if (!/^[a-z0-9]{16,40}$/.test(code) || tok.length < 10 || tok.length > 200) return json({ error: "bad" }, 400);
      const c = this.kjson("dlc/" + code); this.kset("dlc/" + code, "");
      if (!c || c.exp < Date.now()) return json({ error: "expired" }, 410);
      const r = await fetch("https://discord.com/api/v10/users/@me", { headers: { Authorization: "Bearer " + tok } });
      if (!r.ok) return json({ error: "discord" }, 401);
      const du = await r.json(), name = String(du.global_name || du.username || "").slice(0, 40);
      this.kset(`dlink/${c.grp}/${c.mid}`, { id: du.id, name, at: Date.now() });
      let role = false, why = "";
      try {
        const ch = await this.dChannel(), gid = (await this.dApi(`/channels/${ch}`)).guild_id;
        const rl = (await this.dApi(`/guilds/${gid}/roles`)).find(x => x.name === "On fait quoi");
        if (rl) { await this.dApi(`/guilds/${gid}/members/${du.id}/roles/${rl.id}`, "PUT"); role = true; }
      } catch (e) { why = e.status === 404 ? "notmember" : "perm"; }
      return json({ ok: true, name, role, why, mid: c.mid, member: this.nameOf(c.grp, c.mid) });
    }
    if (!grp || !mid || !ID.test(grp) || !ID.test(mid)) return json({ error: "bad id" }, 400);
    if (req.method === "GET") { const l = this.kjson(`dlink/${grp}/${mid}`); return json({ name: l ? l.name : null }); }
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const bad = await this.need(grp, mid, req); if (bad) return bad;
    const code = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(36).padStart(2, "0")).join("").slice(0, 24);
    this.kset("dlc/" + code, { grp, mid, exp: Date.now() + 15 * 60000 });
    return json({ code, app: this.env.DISCORD_APP_ID });
  }

  // ---------- aperçu des liens du tchat (TikTok, YouTube, Instagram, sites) ----------
  async ogApi(u) {
    const url = String(u.searchParams.get("u") || "");
    let x; try { x = new URL(url); } catch (e) { return json({ error: "url" }, 400); }
    if (!/^https?:$/.test(x.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(x.hostname) || x.hostname.endsWith(".local") || url.length > 600) return json({ error: "url" }, 400);
    const ck = "og2/" + await sha(url), c = this.kjson(ck);
    if (c && Date.now() - c.at < 7 * 864e5) return json(c);
    const clean = v => String(v || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim().slice(0, 200);
    let out = { at: Date.now(), url, site: x.hostname.replace(/^www\./, "") };
    try {
      const h = x.hostname;
      const oe = /(^|\.)tiktok\.com$/.test(h) ? "https://www.tiktok.com/oembed?url=" : /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? "https://www.youtube.com/oembed?format=json&url=" : null;
      if (oe) {
        const r = await fetch(oe + encodeURIComponent(url), { headers: { "User-Agent": "Mozilla/5.0 (compatible; OnFaitQuoiBot/1.0)" }, redirect: "follow" });
        if (r.ok) { const j = await r.json(); out = Object.assign(out, { title: clean(j.title), img: String(j.thumbnail_url || "").slice(0, 600), author: clean(j.author_name), site: /tiktok/.test(h) ? "TikTok" : "YouTube" }); }
      }
      if (!out.title) {
        const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; OnFaitQuoiBot/1.0; +facebookexternalhit/1.1)", Accept: "text/html" }, redirect: "follow", cf: { cacheTtl: 3600 } });
        const ct = r.headers.get("content-type") || "";
        if (r.ok && /html/.test(ct)) {
          const html = (await r.text()).slice(0, 200000);
          const meta = n => { const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']*)["']`, "i")) || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${n}["']`, "i")); return m ? m[1] : ""; };
          const t = meta("og:title") || meta("twitter:title") || ((html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "");
          out = Object.assign(out, { title: clean(t), desc: clean(meta("og:description") || meta("description")).slice(0, 160), img: String(meta("og:image") || meta("twitter:image") || "").slice(0, 600), site: clean(meta("og:site_name")) || out.site });
          if (out.img && out.img.startsWith("/")) out.img = new URL(out.img, r.url || url).href;
        }
      }
    } catch (e) {}
    out.img = String(out.img || "").replace(/&amp;/g, "&");
    if (out.img && !/^https:\/\//.test(out.img)) out.img = "";
    this.kset(ck, out);
    return json(out);
  }

  // ---------- carte des potes : chacun choisit de partager sa position (et peut couper quand il veut) ----------
  async locApi(req, grp, mid) {
    if (!grp || !mid || !ID.test(grp) || !ID.test(mid)) return json({ error: "bad id" }, 400);
    const bad = await this.need(grp, mid, req); if (bad) return bad;   // lire comme écrire : seulement les membres
    const k = "loc/" + grp, all = this.kjson(k) || {}, now = Date.now();
    for (const [id, v] of Object.entries(all)) if (!v || v.until < now || now - v.at > 24 * 36e5) delete all[id];
    if (req.method === "GET") return json({ items: all });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    let b; try { b = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    if (b && b.stop) { delete all[mid]; this.kset(k, all); return json({ ok: true }); }
    const lat = +b.lat, lon = +b.lon;
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return json({ error: "pos" }, 400);
    const until = Math.min(now + 7 * 864e5, Math.max(now + 60000, +b.until || now + 36e5));
    const first = !all[mid];
    all[mid] = { lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5, acc: Math.min(5000, Math.round(+b.acc || 0)), at: now, until };
    // en pleine course (l'appli Android envoie la position toutes les 20 s, seulement si la personne a activé « En direct »)
    if (b.run && +b.run.km >= 0 && +b.run.km < 300) all[mid].run = { km: Math.round(+b.run.km * 100) / 100, s: Math.max(0, Math.min(864e2, Math.round(+b.run.s || 0))), p: b.run.p ? 1 : 0 };
    this.kset(k, all);
    return json({ ok: true, first });
  }

  // ---------- 🏃 courses GPS : tracés partagés (départ et arrivée déjà retirés par l'appli), segments et classements ----------
  segList(grp) {
    const eff = {};
    for (const r of this.all("SELECT seg, mid, run, MIN(s) AS s, d FROM run_eff WHERE grp = ? GROUP BY seg, mid ORDER BY s", grp)) (eff[r.seg] = eff[r.seg] || []).push({ mid: r.mid, s: r.s, d: r.d, run: r.run });
    return this.all("SELECT id, mid, body FROM run_segs WHERE grp = ? ORDER BY at DESC", grp).map(r => Object.assign({ id: r.id, by: r.mid }, JSON.parse(r.body), { top: eff[r.id] || [] }));
  }
  async runsApi(req, grp, mid, u) {
    if (!grp || !mid || !ID.test(grp) || !ID.test(mid)) return json({ error: "bad id" }, 400);
    const bad = await this.need(grp, mid, req); if (bad) return bad;   // réservé aux membres connectés
    if (req.method === "GET") {
      const id = u.searchParams.get("id");
      if (id) { const r = this.one("SELECT mid, body FROM run_tracks WHERE grp = ? AND id = ?", grp, id); return r ? json(Object.assign({ mid: r.mid }, JSON.parse(r.body))) : json({ error: "not found" }, 404); }
      return json({ segs: this.segList(grp), shared: this.all("SELECT id FROM run_tracks WHERE grp = ? ORDER BY at DESC LIMIT 400", grp).map(r => r.id) });
    }
    if (req.method !== "POST") return json({ error: "method" }, 405);
    let b; try { b = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    const poly = v => typeof v === "string" && v.length >= 4 && v.length <= 40000 && /^[\x3f-\x7e]+$/.test(v), day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
    if (b && b.track) {
      const t = b.track, id = String(t.id || "");
      if (!ID.test(id) || !Array.isArray(t.p) || !t.p.length || t.p.length > 40 || !t.p.every(poly)) return json({ error: "bad" }, 400);
      const cur = this.one("SELECT mid FROM run_tracks WHERE grp = ? AND id = ?", grp, id); if (cur && cur.mid !== mid) return json({ error: "not yours" }, 403);
      const body = JSON.stringify({ p: t.p, sp: (Array.isArray(t.sp) ? t.sp : []).slice(0, 200).map(x => Math.round(+x || 0)) });
      if (body.length > 90000) return json({ error: "too big" }, 413);
      this.sql.exec("INSERT OR REPLACE INTO run_tracks (grp, id, mid, body, at) VALUES (?, ?, ?, ?, ?)", grp, id, mid, body, Date.now());
      return json({ ok: true });
    }
    if (b && b.untrack) { this.sql.exec("DELETE FROM run_tracks WHERE grp = ? AND id = ? AND mid = ?", grp, String(b.untrack), mid); return json({ ok: true }); }
    if (b && b.rundel) { this.sql.exec("DELETE FROM run_tracks WHERE grp = ? AND id = ? AND mid = ?", grp, String(b.rundel), mid); this.sql.exec("DELETE FROM run_eff WHERE grp = ? AND run = ? AND mid = ?", grp, String(b.rundel), mid); return json({ ok: true }); }
    if (b && b.seg) {
      const n = String(b.seg.n || "").trim().slice(0, 40), km = +b.seg.km;
      if (n.length < 2 || !(km >= .2 && km <= 50) || !poly(b.seg.p)) return json({ error: "bad" }, 400);
      if (this.one("SELECT COUNT(*) AS n FROM run_segs WHERE grp = ?", grp).n >= 60) return json({ error: "full" }, 409);
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      this.sql.exec("INSERT INTO run_segs (grp, id, mid, body, at) VALUES (?, ?, ?, ?, ?)", grp, id, mid, JSON.stringify({ n, km: Math.round(km * 1000) / 1000, p: b.seg.p }), Date.now());
      return json({ ok: true, id, segs: this.segList(grp) });
    }
    if (b && b.segdel) {
      const id = String(b.segdel), s = this.one("SELECT mid FROM run_segs WHERE grp = ? AND id = ?", grp, id); if (!s) return json({ ok: true, segs: this.segList(grp) });
      if (s.mid !== mid && !this.isLeader(grp, mid)) return json({ error: "not yours" }, 403);
      this.sql.exec("DELETE FROM run_segs WHERE grp = ? AND id = ?", grp, id); this.sql.exec("DELETE FROM run_eff WHERE grp = ? AND seg = ?", grp, id);
      return json({ ok: true, segs: this.segList(grp) });
    }
    if (b && Array.isArray(b.eff)) {
      const firsts = [];
      for (const e of b.eff.slice(0, 200)) {
        const g = e && this.one("SELECT body FROM run_segs WHERE grp = ? AND id = ?", grp, String(e.seg || "")); if (!g || !ID.test(String(e.run || "")) || !day(e.d)) continue;
        const G = JSON.parse(g.body), s = Math.round(+e.s * 10) / 10; if (!(s / G.km >= 130 && s < 6 * 3600)) continue;   // plus vite que 2:10/km : pas à pied
        const top = this.one("SELECT mid, s FROM run_eff WHERE grp = ? AND seg = ? ORDER BY s LIMIT 1", grp, String(e.seg));
        this.sql.exec("INSERT OR REPLACE INTO run_eff (grp, seg, run, mid, s, d) VALUES (?, ?, ?, ?, ?, ?)", grp, String(e.seg), String(e.run), mid, s, e.d);
        if (top && top.mid !== mid && s < top.s) firsts.push({ n: G.n, s, old: top.mid });
      }
      // une seule annonce, seulement quand quelqu'un prend la 1re place à un autre
      if (firsts.length && !b.quiet) { const f = firsts[0], t = `${Math.floor(f.s / 60)}:${String(Math.floor(f.s % 60)).padStart(2, "0")}`; this.ctx.waitUntil(this.discordFeed(grp, `🏁 **${this.nameOf(grp, mid)}** prend la 1re place sur « ${f.n} » en ${t}, devant ${this.nameOf(grp, f.old)} !`).catch(() => null)); }
      return json({ ok: true, firsts, segs: this.segList(grp) });
    }
    return json({ error: "bad" }, 400);
  }

  // ---------- IA Gemini du groupe : la clé reste sur le serveur, l'appli passe par ici ----------
  async gemModels(key) {
    const r = await fetch(GEM + "models?pageSize=200", { headers: { "x-goog-api-key": key } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || "gemini " + r.status), { status: r.status });
    const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
    const names = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent")).map(m => String(m.name || "").replace(/^models\//, ""));
    const good = n => /flash/.test(n) && !/(image|tts|audio|live|embed|thinking|robotics|computer)/.test(n);
    const score = n => (n === "gemini-flash-latest" ? 1000 : 0) + ver(n) * 10 - (/lite/.test(n) ? 5 : 0) - (/preview|exp/.test(n) ? 2 : 0);
    return names.filter(good).sort((x, y) => score(y) - score(x)).slice(0, 5);
  }
  async gemRun(grp, body) {
    const key = this.kget("gemkey/" + grp); if (!key) throw Object.assign(new Error("no key"), { status: 404 });
    const parts = [{ text: String(body.prompt || "").slice(0, 20000) }];
    if (body.image && typeof body.image.data === "string" && body.image.data.length < 6_000_000) parts.push({ inline_data: { mime_type: /^(image\/(jpeg|png|webp)|audio\/(webm|ogg|mp4|mpeg|mp3|aac|wav|x-m4a))$/.test(body.image.mime) ? body.image.mime : "image/jpeg", data: body.image.data } });
    const gc = body.text ? { temperature: .4 } : { responseMimeType: "application/json", temperature: .3 };
    let models = []; const cached = this.kget("gemmodel/" + grp); if (cached) models.push(cached);
    let discovered = false, last = null;
    for (let i = 0; i < 6; i++) {
      if (!models.length) { if (discovered) break; discovered = true; models = (await this.gemModels(key)).filter(m => m !== cached); if (!models.length) break; }
      const model = models.shift();
      const r = await fetch(`${GEM}models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ parts }], generationConfig: gc }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = (j.error && j.error.message) || "";
        if (r.status === 404 || (r.status === 429 && /limit: ?0/.test(msg)) || (r.status === 403 && /model|permission/i.test(msg)) || (r.status === 400 && /model/i.test(msg) && !/API key/i.test(msg))) { last = Object.assign(new Error(msg), { status: r.status }); continue; }
        throw Object.assign(new Error(msg || "gemini " + r.status), { status: r.status });
      }
      const txt = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(x => x.text || "").join("");
      if (!txt) throw new Error("réponse vide");
      if (cached !== model) this.kset("gemmodel/" + grp, model);
      return txt;
    }
    throw last || new Error("Gemini indisponible");
  }
  async aiApi(req, sub, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    if (sub === "status" && req.method === "GET") { const k = this.kget("gemkey/" + grp); return json({ on: !!k, by: this.kget("gemkeyby/" + grp) || null }); }
    if (req.method !== "POST" || !mid) return json({ error: "method" }, 405);
    const bad = await this.need(grp, mid, req); if (bad) return bad;
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    if (sub === "key") {
      if (!this.isLeader(grp, mid)) return json({ error: "leader only" }, 403);
      if (body && body.del) { this.kset("gemkey/" + grp, ""); return json({ on: false }); }
      const key = String(body && body.key || "").trim();
      if (!/^[A-Za-z0-9_.\-]{20,200}$/.test(key)) return json({ error: "format" }, 400);
      try { if (!(await this.gemModels(key)).length) return json({ error: "nomodel" }, 400); } catch (e) { return json({ error: "invalid", status: e.status || 0 }, 400); }
      this.kset("gemkey/" + grp, key); this.kset("gemkeyby/" + grp, mid); this.kset("gemmodel/" + grp, "");
      return json({ on: true, by: mid });
    }
    if (sub === "run") {
      const k = `airl/${grp}/${mid}`, now = Date.now(), rl = (this.kjson(k) || []).filter(t => now - t < 36e5);
      if (rl.length >= 60) return json({ error: "trop de demandes, réessaie dans un moment" }, 429);
      rl.push(now); this.kset(k, rl);
      try { return json({ text: await this.gemRun(grp, body || {}) }); }
      catch (e) { return json({ error: String(e.message || e).slice(0, 200), status: e.status || 0 }, e.status === 404 ? 404 : 502); }
    }
    return json({ error: "bad" }, 400);
  }

  // ---------- sorties du groupe ----------
  async sortieApi(req, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    const kk = "sortie/" + grp, box = this.kjson(kk) || { items: [] };
    box.items = box.items.filter(x => x.at > Date.now() - 2 * 864e5);
    if (req.method === "GET") return json(box);
    if (req.method !== "POST" || !mid) return json({ error: "method" }, 405);
    const bad = await this.need(grp, mid, req); if (bad) return bad;
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    if (body && body.add) {
      const t = String(body.add.t || "").trim().slice(0, 60), at = +body.add.at, place = String(body.add.place || "").trim().slice(0, 60);
      if (t.length < 2 || !(at > Date.now() - 36e5) || at > Date.now() + 120 * 864e5) return json({ error: "bad" }, 400);
      if (box.items.length >= 30) return json({ error: "full" }, 409);
      const it = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t, at, place, by: mid, rsvp: { [mid]: "yes" } };
      box.items.push(it);
      const when = new Date(at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
      this.ctx.waitUntil(this.discordFeed(grp, `📅 ${this.nameOf(grp, mid)} propose : **${t}** ${when}${place ? ` · 📍 ${place}` : ""}. Répondez dans l'appli (Équipe › Sorties) !`).catch(() => null));
      this.ctx.waitUntil(this.pushGroup(grp, mid, null, { text: `📅 ${this.nameOf(grp, mid)} propose : ${t} (${when})` }).catch(() => null));
    } else if (body && body.rsvp) {
      const it = box.items.find(x => x.id === body.rsvp.id); if (!it) return json({ error: "gone" }, 404);
      if (!["yes", "no", "maybe"].includes(body.rsvp.v)) return json({ error: "bad" }, 400);
      it.rsvp = it.rsvp || {}; it.rsvp[mid] = body.rsvp.v;
    } else if (body && body.del) {
      const it = box.items.find(x => x.id === body.del); if (!it) return json(box);
      if (it.by !== mid && !this.isLeader(grp, mid)) return json({ error: "not yours" }, 403);
      box.items = box.items.filter(x => x !== it);
    } else return json({ error: "bad" }, 400);
    this.kset(kk, box);
    return json(box);
  }
  // sondage « À quelle heure ? » : le bot annonce l'heure qui gagne
  async heureCheck(grp, pid) {
    const r = this.one("SELECT body FROM msgs WHERE grp = ? AND pair = '' AND id = ?", grp, pid); if (!r) return;
    const poll = JSON.parse(r.body); if (!poll.poll || poll.poll.kind !== "heure" || Date.now() - poll.ts > 12 * 36e5) return;
    const last = {};
    for (const x of this.all("SELECT body FROM msgs WHERE grp = ? AND pair = '' AND ts >= ? ORDER BY ts", grp, poll.ts)) { const m = JSON.parse(x.body); if (m.vote && m.vote.p === pid) last[m.mid] = m.vote.o; }
    const cnt = poll.poll.o.map(() => 0); Object.values(last).forEach(o => (o || []).forEach(i => { if (cnt[i] != null) cnt[i]++; }));
    const total = Object.keys(last).length, best = cnt.reduce((bi, c, i) => c > cnt[bi] ? i : bi, 0);
    if (total < 3 || !cnt[best] || /pas ce soir/i.test(poll.poll.o[best])) return;
    const k = "heure/" + pid, prev = this.kget(k);
    if (prev === String(best)) return;
    this.kset(k, String(best));
    await this.discordFeed(grp, `⏰ Ce soir, c'est **${poll.poll.o[best]}** à la salle (${cnt[best]} vote${cnt[best] > 1 ? "s" : ""} sur ${total}) 💪`);
  }
  // rappels perso (toutes les 15 min) et rappel du défi le vendredi
  async cronRun(cron) {
    const grp = this.dGroup(), now = Date.now();
    if (cron === "*/15 * * * *") try { await this.v60Cron(); } catch (e) {}
    if (cron === "*/15 * * * *") try { await this.befitCron(); } catch (e) {}
    if (cron === "*/15 * * * *") try { await this.planCron(); } catch (e) {}
    // annonce auto : la flamme du groupe est validée pour la semaine
    if (cron === "*/15 * * * *" && this.env.DISCORD_TOKEN) try {
      const fk = "flamepost/" + grp + "/" + weekKey();
      if (!this.kget(fk)) { const { people, logs } = this.dTeam(), f = this.dFlame(people, logs); if (f.cur.length >= f.need) { this.kset(fk, "1"); await this.discordFeed(grp, `🔥 La flamme du groupe est validée cette semaine (${f.n} semaine${f.n > 1 ? "s" : ""} d'affilée) grâce à ${f.cur.map(id => people[id].name).join(", ")} !`); } }
    } catch (e) {}
    if (cron === "0 18 * * 5") {
      const d = this.kjson("defi/" + grp); if (!d || d.wk !== weekKey()) return;
      for (const r of this.all("SELECT mid FROM backups WHERE grp = ?", grp)) {
        const left = d.goal - ((d.prog || {})[r.mid] || 0); if (left <= 0) continue;
        await this.pushGroup(grp, null, [r.mid], { text: `🏆 Défi « ${d.t} » : il te reste ${left} ${d.unit} avant dimanche soir !`, test: true }).catch(() => null);
      }
      return;
    }
    const sb = this.kjson("sortie/" + grp);
    if (sb && sb.items) for (const it of sb.items) {
      const dt = it.at - now; if (dt <= 24 * 36e5 - 15 * 60000 || dt > 24 * 36e5 || this.kget("sortiesent/" + it.id)) continue;
      this.kset("sortiesent/" + it.id, "1");
      const yes = Object.keys(it.rsvp || {}).filter(k => it.rsvp[k] !== "no"), h = new Date(it.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
      if (yes.length) await this.pushGroup(grp, null, yes, { text: `📅 Demain à ${h} : ${it.t}${it.place ? ` (${it.place})` : ""}`, test: true }).catch(() => null);
      await this.discordFeed(grp, `📅 Rappel : demain à ${h}, **${it.t}**${it.place ? ` · 📍 ${it.place}` : ""}`).catch(() => null);
    }
    for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) {
      let p; try { p = JSON.parse(r.body); } catch (e) { continue; }
      const local = new Date(now - (+p.tz || 0) * 60000), hm = local.getUTCHours() * 60 + local.getUTCMinutes(), dow = local.getUTCDay(), day = local.toISOString().slice(0, 10);
      // rappel protéines du soir (20 h 30) si on est loin de son objectif
      if (p.pg && p.pg.on && +p.pg.g > 0 && hm >= 20 * 60 + 30 && hm - (20 * 60 + 30) < 15) {
        const k = `pgsent/${grp}/${r.mid}`;
        if (this.kget(k) !== day) {
          this.kset(k, day);
          const got = (p.meals || []).filter(x => x && x.mid === r.mid && x.day === day).reduce((a, x) => a + (+x.p || 0), 0), g = Math.round(+p.pg.g);
          if (got < g * .8) await this.pushGroup(grp, null, [r.mid], { text: `🥚 Protéines : ${Math.round(got)} g sur ${g} g aujourd'hui. Il t'en manque ${Math.round(g - got)} g (skyr, œufs, thon, shaker…)`, test: true }).catch(() => null);
        }
      }
      if (!Array.isArray(p.rem) || !p.rem.length) continue;
      for (const x of p.rem.slice(0, 8)) {
        const [h, m] = String(x.h || "").split(":").map(Number); if (!(h >= 0)) continue;
        const t = h * 60 + (m || 0); if (!Array.isArray(x.days) || !x.days.includes(dow) || hm < t || hm - t >= 15) continue;
        const k = `remsent/${grp}/${r.mid}/${x.id}`; if (this.kget(k) === day) continue;
        this.kset(k, day);
        await this.pushGroup(grp, null, [r.mid], { text: `⏰ ${String(x.t).slice(0, 40)}`, test: true }).catch(() => null);
      }
    }
  }

  // ---------- bot Discord ----------
  // Infos en direct dans le salon #on-fait-quoi + commandes /salle, /defi, /semaine, /disques, /profil, /appli.
  dGroup() { return this.env.OFQ_GROUP || "VILLEPINTE"; }
  async dApi(path, method = "GET", body) {
    const tok = this.env.DISCORD_TOKEN; if (!tok) throw new Error("no token");
    const r = await fetch("https://discord.com/api/v10" + path, { method, headers: { Authorization: "Bot " + tok, "Content-Type": "application/json", "User-Agent": "DiscordBot (https://med0san.github.io/onfaitquoi, 1)" }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
    if (!r.ok) throw Object.assign(new Error("discord " + r.status + " " + t.slice(0, 200)), { status: r.status });
    return j;
  }
  async dChannel() {
    let ch = this.kget("discord/channel");
    if (ch) return ch;
    const name = this.env.DISCORD_CHANNEL || "on-fait-quoi";
    for (const g of await this.dApi("/users/@me/guilds")) {
      const c = (await this.dApi(`/guilds/${g.id}/channels`)).find(x => x.type === 0 && x.name === name);
      if (c) { this.kset("discord/channel", c.id); return c.id; }
    }
    throw new Error("salon introuvable");
  }
  async discordFeed(grp, text) {
    if (!this.env.DISCORD_TOKEN || grp !== this.dGroup()) return;
    const k = "discord/last/" + text.slice(0, 80);
    if (Date.now() - (+this.kget(k) || 0) < 10 * 60000) return;   // pas deux fois la même info en 10 min
    this.kset(k, String(Date.now()));
    const ch = await this.dChannel();
    await this.dApi(`/channels/${ch}/messages`, "POST", { content: text, allowed_mentions: { parse: [] } });
  }
  async discordAdmin(req, u) {
    const tok = u.searchParams.get("tok") || "";
    if (!tok || hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok))) !== IMPORT_HASH) return json({ error: "no" }, 403);
    const step = u.searchParams.get("step");
    if (step === "recap") return json(await this.recapRun(true));
    if (step === "status") return json({ token: !!this.env.DISCORD_TOKEN, app: this.env.DISCORD_APP_ID || null, pk: !!this.env.DISCORD_PUBLIC_KEY, channel: this.kget("discord/channel") });
    if (step === "commands") {
      const app = this.env.DISCORD_APP_ID;
      const cmds = [
        { name: "salle", description: "Qui est à la salle en ce moment ?" },
        { name: "defi", description: "Le défi de la semaine et le classement" },
        { name: "semaine", description: "Les séances de la semaine de chacun" },
        { name: "profil", description: "Les stats d'un membre", options: [{ type: 3, name: "membre", description: "Son prénom", required: true }] },
        { name: "disques", description: "Quels disques mettre de chaque côté de la barre", options: [{ type: 10, name: "charge", description: "Charge totale en kg (barre comprise)", required: true }, { type: 10, name: "barre", description: "Poids de la barre (20 par défaut)", required: false, choices: [{ name: "Olympique 20 kg", value: 20 }, { name: "15 kg", value: 15 }, { name: "EZ 10 kg", value: 10 }, { name: "Courte 7 kg", value: 7 }] }] },
        { name: "appli", description: "Le lien de l'appli On fait quoi ?" },
        { name: "code", description: "Le code pour rejoindre le groupe dans l'appli" },
        { name: "commandes", description: "Toutes les commandes du bot, par catégorie" },
        { name: "android", description: "Installer l'appli sur Android (lien + tuto)" },
        { name: "iphone", description: "Installer l'appli sur iPhone (lien + tuto)" },
        { name: "records", description: "Les records de la salle" },
        { name: "classement", description: "Le top du groupe", options: [{ type: 3, name: "periode", description: "Semaine, mois ou année", choices: [{ name: "Semaine", value: "semaine" }, { name: "Mois", value: "mois" }, { name: "Année", value: "annee" }] }] },
        { name: "compare", description: "Toi contre un pote", options: [{ type: 6, name: "membre", description: "Le pote", required: true }] },
        { name: "flamme", description: "La flamme du groupe cette semaine" },
        { name: "stats", description: "Le groupe en chiffres" },
        { name: "qui", description: "Qui est à la salle et qui a prévu d'y aller aujourd'hui" },
        { name: "jyvais", description: "Dire quand tu vas à la salle", options: [{ type: 3, name: "heure", description: "ex. 18h30", required: true }, { type: 3, name: "jour", description: "Aujourd'hui ou demain", choices: [{ name: "Aujourd'hui", value: "auj" }, { name: "Demain", value: "demain" }] }] },
        { name: "chaud", description: "Sondage : qui est chaud ce soir ?" },
        { name: "relance", description: "Envoyer un 👋 sur le téléphone d'un pote", options: [{ type: 6, name: "membre", description: "Le pote", required: true }] },
        { name: "quiz", description: "Une question muscu, le plus rapide gagne" },
        { name: "roast", description: "Une petite vanne gentille sur les stats d'un pote", options: [{ type: 6, name: "membre", description: "Le pote", required: true }] },
        { name: "pari", description: "Parier sur qui fera le plus de séances cette semaine", options: [{ type: 6, name: "membre", description: "Ton favori", required: true }] },
        { name: "seance", description: "Une séance au hasard", options: [{ type: 3, name: "type", description: "Salle, street ou maison", choices: [{ name: "Salle", value: "salle" }, { name: "Street", value: "street" }, { name: "Maison", value: "maison" }] }] },
        { name: "motivation", description: "Une phrase pour se bouger" },
        { name: "pileouface", description: "Pile ou face" },
        { name: "fait", description: "Valider ta séance en 1 tap (compte relié)", options: [{ type: 4, name: "duree", description: "Durée en minutes" }] },
        { name: "ajoute", description: "Ajouter des points au défi de la semaine (compte relié)", options: [{ type: 4, name: "nombre", description: "Combien (100 max, validé par un pote au-delà de 50)", required: true }] },
        { name: "connexions", description: "Brancher l'appli à Apple Santé, Health Connect, ton agenda…" },
        { name: "pas", description: "Le classement des pas de la semaine (santé branchée)" },
        { name: "meteo", description: "La météo à Villepinte pour le street ou le footing" },
        { name: "pfc", description: "Pierre-feuille-ciseaux contre le bot", options: [{ type: 3, name: "coup", description: "Ton coup", required: false, choices: [{ name: "Pierre ✊", value: "pierre" }, { name: "Feuille ✋", value: "feuille" }, { name: "Ciseaux ✌️", value: "ciseaux" }] }] },
        { name: "boule", description: "La boule magique muscu répond à ta question", options: [{ type: 3, name: "question", description: "Ta question", required: false }] },
        { name: "1rm", description: "Calcule ton max estimé", options: [{ type: 10, name: "poids", description: "Poids soulevé (kg)", required: true }, { type: 4, name: "reps", description: "Nombre de reps", required: true }] },
        { name: "blague", description: "Une blague de salle" },
        { name: "auhasard", description: "Tire quelqu'un du groupe au sort", options: [{ type: 3, name: "pour", description: "Pour quoi ? (ex. payer les shakers)", required: false }] },
        { name: "jeux", description: "Les champions de la salle de jeux de l'appli" },
        { name: "defi-ajoute", description: "Ajouter tes reps au défi (100 max, validé par un pote au-delà de 50)", options: [{ type: 4, name: "nombre", description: "Combien", required: true }] },
        { name: "duel", description: "Duel 1 contre 1 : le plus de séances en 7 jours (sans pote : tes duels)", options: [{ type: 6, name: "membre", description: "Le pote à défier", required: false }] },
        { name: "seance-du-jour", description: "Une séance prête pour aujourd'hui", options: [{ type: 3, name: "lieu", description: "Où", required: false, choices: [{ name: "Salle", value: "salle" }, { name: "Maison", value: "maison" }, { name: "Street", value: "street" }] }] },
        { name: "max", description: "Ton max théorique et le tableau des charges", options: [{ type: 3, name: "exercice", description: "ex. DC", required: true }, { type: 10, name: "charge", description: "kg", required: true }, { type: 4, name: "reps", description: "répétitions", required: true }] },
      ];
      return json(await this.dApi(`/applications/${app}/commands`, "PUT", cmds));
    }
    if (step === "hello") { this.kset("discord/channel", ""); const ch = await this.dChannel(); await this.dApi(`/channels/${ch}/messages`, "POST", { content: "👋 Salut l'équipe ! Je poste ici les infos de l'appli en direct (qui est à la salle, séances finies, records, défis). Tapez **/** pour voir mes commandes : /salle, /defi, /semaine, /profil, /disques, /appli." }); return json({ ok: true, ch }); }
    if (step === "setch") { const id = u.searchParams.get("id") || ""; if (!/^\d{15,25}$/.test(id)) return json({ error: "id" }, 400); this.kset("discord/channel", id); const c = await this.dApi(`/channels/${id}`); return json({ ok: true, name: c.name, guild: c.guild_id }); }
    if (step === "role") {
      const ch = await this.dChannel(), c = await this.dApi(`/channels/${ch}`), gid = c.guild_id, name = u.searchParams.get("name") || "On fait quoi";
      const users = (u.searchParams.get("users") || "").split(",").filter(x => /^\d{15,25}$/.test(x));
      let role = (await this.dApi(`/guilds/${gid}/roles`)).find(r => r.name === name);
      if (!role) role = await this.dApi(`/guilds/${gid}/roles`, "POST", { name, color: 0xC7F29A, hoist: true, mentionable: true });
      const res = {};
      for (const id of users) { try { await this.dApi(`/guilds/${gid}/members/${id}/roles/${role.id}`, "PUT"); res[id] = "ok"; } catch (e) { res[id] = String(e.message).slice(0, 120); } }
      return json({ role: role.id, res });
    }
    if (step === "pinpost") {
      const t = (await req.text()).slice(0, 1900); if (!t) return json({ error: "t" }, 400);
      const ch = await this.dChannel(), m = await this.dApi(`/channels/${ch}/messages`, "POST", { content: t, allowed_mentions: { parse: [] } });
      let pin = "ok"; try { await this.dApi(`/channels/${ch}/messages/pins/${m.id}`, "PUT"); } catch (e) { try { await this.dApi(`/channels/${ch}/pins/${m.id}`, "PUT"); } catch (e2) { pin = String(e2.message).slice(0, 160); } }
      return json({ ok: true, id: m.id, pin });
    }
    // salon « update-log » : créé une fois, puis chaque nouvelle version y est postée
    if (step === "mkupd") {
      const ch = await this.dChannel(), info = await this.dApi(`/channels/${ch}`), g = info.guild_id;
      const all = await this.dApi(`/guilds/${g}/channels`);
      let up = (all || []).find(c => c && c.type === 0 && /^update-?log$/.test(c.name));
      if (!up) up = await this.dApi(`/guilds/${g}/channels`, "POST", { name: "update-log", type: 0, parent_id: info.parent_id || undefined, topic: "Les nouveautés de l'appli On fait quoi ?, à chaque mise à jour" });
      this.kset("discord/upd", up.id);
      return json({ ok: true, id: up.id });
    }
    // séances faites avant l'appli : total de passages Fitness Park − séances déjà notées dans l'appli
    if (step === "roles") { await this.roleSync(true); return json({ ok: true, cache: this.kjson("rolecache") }); }
    if (step === "links") { const grp = this.dGroup(), out = {}; for (const r of this.all("SELECT k, v FROM kv WHERE k LIKE ?", `dlink/${grp}/%`)) { try { const j = JSON.parse(r.v); out[this.nameOf(grp, r.k.split("/")[2])] = { discord: j.name, at: new Date(j.at).toISOString() }; } catch (e) {} } return json(out); }
    if (step === "pre") { const { people } = this.dTeam(); return json(Object.fromEntries(Object.values(people).map(p => [p.name, p.pre]))); }
    if (step === "setpre") {
      const grp = this.dGroup(), mid = u.searchParams.get("mid") || "", tot = Math.round(+u.searchParams.get("total") || 0);
      if (!ID.test(mid) || !(tot >= 0)) return json({ error: "bad" }, 400);
      const { logs } = this.dTeam(), n = new Set(logs.filter(l => l.entries[mid]).map(l => l.date)).size, pre = Math.max(0, tot - n);
      const ok = this.bkEdit(grp, mid, b => { const m = (b.members || []).find(x => x && x.id === mid); if (m) { m.pre = pre; m.upd = Date.now(); } });
      return json({ ok, mid, app: n, total: tot, pre });
    }
    if (step === "upd" && req.method === "POST") {
      const ch = this.kget("discord/upd"); if (!ch) return json({ error: "mkupd first" }, 400);
      const b = await req.json().catch(() => ({})), t = String(b.t || "").slice(0, 1990); if (!t) return json({ error: "t" }, 400);
      const m = await this.dApi(`/channels/${ch}/messages`, "POST", { content: t, allowed_mentions: { parse: [] } });
      return json({ ok: true, id: m && m.id });
    }
    if (step === "defizero") { const grp = this.dGroup(), m = u.searchParams.get("mid") || "", id = u.searchParams.get("id") || "d0"; const d = this.kjson("defi/" + grp), xs = this.kjson("defis/" + grp); const x = [d].concat((xs && xs.list) || []).find(y => y && (y.id || "d0") === id); if (!x || !x.prog || !(m in x.prog)) return json({ error: "none" }, 404); x.prog[m] = 0; this.kset("defi/" + grp, d || "null"); if (xs) this.kset("defis/" + grp, xs); return json({ ok: true, prog: x.prog }); }
    if (step === "monthpreview") { const d = u.searchParams.get("d"); return json(this.monthRecap(d ? new Date(d + "T09:00:00Z") : new Date())); }
    if (step === "tourpreview") { const st0 = this.tourState(this.dGroup()), st = this.kjson("tour/" + this.dGroup()); return json(st ? Object.assign({ st: st0 }, tourText(st, this.dTeam().people)) : st0); }
    if (step === "toursim" && u.searchParams.get("day")) { const { people, logs } = this.dTeam(); let st = null; const end = u.searchParams.get("day"); for (let d = TOUR0; d <= end; d = dayAdd(d, 1)) st = tourStep(st ? JSON.parse(JSON.stringify(st)) : null, people, logs, d, 600); return json(st && !st.wait ? Object.assign({ st }, tourText(st, people)) : { st }); }
    if (step === "teamweek") { const { people, logs } = this.dTeam(), r = teamWeek(Object.values(people), logs, u.searchParams.get("wk") || weekKey()); return json(r); }
    if (step === "rundiag") { const grp = this.dGroup(), m = u.searchParams.get("mid") || "med", b = this.backup(grp, m) || {}, me = (b.members || [])[0] || {};
      return json({ at: b.at || null, runs: (b.runs || []).map(r => [r.d, r.km, r.type, r.s]), cardio: (me.cardio || []).slice(-15).map(c => [c.d, c.t, c.min, c.km]) }); }
    // réglages de séance d'un membre (lecture seule) : salle / sans salle, jours, séances sur mesure, dernières séances
    if (step === "progdiag") { const grp = this.dGroup(), m = u.searchParams.get("mid") || "med", b = this.backup(grp, m) || {}, me = (b.members || []).find(x => x && x.id === m) || {};
      return json({ at: b.at || null, keys: Object.keys(b), name: me.name, goal: me.goal, place: me.place || null, equip: me.equip || null, days: me.days || null, absDay: me.absDay, upd: me.upd, cs: (b.cs || b.customSess || []).map(c => [c.id, c.name, c.ex, c.p || null]), logs: (b.logs || []).slice(-6).map(l => [l.date, l.sessionId, l.name, Object.keys((l.entries || {})[m] || {})]) }); }
    if (step === "healthdiag") { const grp = this.dGroup(), m = u.searchParams.get("mid") || "med", H = this.kjson(`health/${grp}/${m}`); return json({ token: !!this.kget(`healthtok/${grp}/${m}`), at: H && H.at, src: H && H.src, days: H ? Object.entries(H.days).slice(-5).map(([d, o]) => [d, Object.keys(o).join(",")]) : [], log: this.kjson(`healthlog/${grp}/${m}`) || [] }); }
    if (step === "mediadiag") return json(this.all("SELECT grp, id, mid, type, size, parts, ts, done FROM media_meta ORDER BY ts DESC LIMIT 12"));
    if (step === "storydiag") { const grp = this.dGroup(), L = this.kjson("story/" + grp) || []; return json(L.map(x => { const m = this.one("SELECT type, size, done FROM media_meta WHERE grp = ? AND id = ?", grp, x.media), c = this.one("SELECT COUNT(*) AS n FROM media WHERE grp = ? AND id = ?", grp, x.media); return { id: x.id, mid: x.mid, kind: x.kind, media: x.media, at: x.at, meta: m, chunks: c && c.n }; })); }
    if (step === "members") { const ch = await this.dChannel(), gid = (await this.dApi(`/channels/${ch}`)).guild_id; const ms = await this.dApi(`/guilds/${gid}/members?limit=1000`); return json(ms.filter(m => !m.user.bot).map(m => ({ id: m.user.id, n: m.nick || m.user.global_name || m.user.username, sent: !!this.kget("dmsent/" + m.user.id) }))); }
    if (step === "dm" && req.method === "POST") { const b = await req.json(); if (!/^\d{15,25}$/.test(b.id || "") || !b.t) return json({ error: "args" }, 400); if (this.kget("dmsent/" + b.id)) return json({ skip: true }); const c = await this.dApi("/users/@me/channels", "POST", { recipient_id: b.id }); try { await this.dApi(`/channels/${c.id}/messages`, "POST", { content: String(b.t).slice(0, 1900), allowed_mentions: { parse: [] } }); } catch (e) { return json({ error: String(e.message).slice(0, 120) }); } this.kset("dmsent/" + b.id, String(Date.now())); return json({ ok: true }); }
    if (step === "say") { const t = (u.searchParams.get("t") || "").slice(0, 1500); if (!t) return json({ error: "t" }, 400); const ch = await this.dChannel(); await this.dApi(`/channels/${ch}/messages`, "POST", { content: t, allowed_mentions: { parse: [] } }); return json({ ok: true }); }
    return json({ error: "step" }, 400);
  }
  async discordInteraction(req) {
    const pk = this.env.DISCORD_PUBLIC_KEY, sig = req.headers.get("x-signature-ed25519") || "", ts = req.headers.get("x-signature-timestamp") || "", body = await req.text();
    if (!pk || !sig || !ts) return new Response("bad", { status: 401 });
    try {
      const key = await crypto.subtle.importKey("raw", unhex(pk), { name: "Ed25519" }, false, ["verify"]);
      if (!(await crypto.subtle.verify({ name: "Ed25519" }, key, unhex(sig), new TextEncoder().encode(ts + body)))) return new Response("bad signature", { status: 401 });
    } catch (e) { return new Response("bad signature", { status: 401 }); }
    const it = JSON.parse(body);
    if (it.type === 1) return Response.json({ type: 1 });
    if (it.type === 3) { try { return Response.json(await this.dComponent(it)); } catch (e) { return Response.json({ type: 4, data: { content: "Oups : " + String(e.message || e).slice(0, 100), flags: 64 } }); } }
    if (it.type !== 2) return Response.json({ type: 4, data: { content: "?", flags: 64 } });
    const opt = n => ((it.data.options || []).find(o => o.name === n) || {}).value;
    let data;
    try { data = (await this.dAnswer2(it)) || this.dAnswer(it.data.name, opt); } catch (e) { data = { content: "Oups, je n'ai pas réussi : " + String(e.message || e).slice(0, 100), flags: 64 }; }
    return Response.json({ type: 4, data: Object.assign({ allowed_mentions: { parse: [] } }, data) });
  }
  // =================================================================
  // Commandes Discord v2 : stats, orga, fun, liées à l'appli (+ boutons)
  // =================================================================
  dLinks() {
    // comptes Discord reliés (Moi › Discord) + ceux connus depuis le début
    const map = { "962758844734402650": "med", "1503791004585820180": "ilyes", "1159511746730545234": "riri", "995400093752643664": "umxj965h60g6kz", "1507712102935167126": "umxm37ba3c702k", "1237417931537907724": "umxm3ih51qsaje" };
    const grp = this.dGroup();
    for (const r of this.all("SELECT k, v FROM kv WHERE k LIKE ?", `dlink/${grp}/%`)) { try { const j = JSON.parse(r.v); if (j && j.id) map[j.id] = r.k.split("/")[2]; } catch (e) {} }
    return map;
  }
  dToday() { return new Date(parisTs(Date.now())).toISOString().slice(0, 10); }
  bkEdit(grp, mid, fn) {
    const r = this.one("SELECT body, kh FROM backups WHERE grp = ? AND mid = ?", grp, mid); if (!r) return false;
    let b; try { b = JSON.parse(r.body); } catch (e) { return false; }
    fn(b); b.at = Date.now();
    this.sql.exec("UPDATE backups SET body = ?, at = ? WHERE grp = ? AND mid = ?", JSON.stringify(b), Date.now(), grp, mid);
    return true;
  }
  dBest(logs, people) {
    const best = {};
    for (const l of logs) for (const [mid, ex] of Object.entries(l.entries || {})) {
      if (!people[mid]) continue;
      for (const [id, sets] of Object.entries(ex || {})) for (const s of (Array.isArray(sets) ? sets : [])) {
        const kg = +s.kg || 0, r = +s.reps || 0; if (!(kg > 0) || !r || /tractions|assist/.test(id) && kg < 40) continue;
        const sc = kg * (1 + r / 30); if (!best[id] || sc > best[id].sc) best[id] = { mid, kg, r, sc, n: 0 };
      }
    }
    for (const l of logs) for (const ex of Object.values(l.entries || {})) for (const id of Object.keys(ex || {})) if (best[id]) best[id].n++;
    return best;
  }
  dFlame(people, logs) {
    const ids = Object.keys(people), need = Math.max(1, Math.min(3, ids.length));
    const who = wk => { const end = new Date(Date.parse(wk + "T12:00:00Z") + 7 * 864e5).toISOString().slice(0, 10); return ids.filter(id => logs.some(l => l.date >= wk && l.date < end && l.entries[id])); };
    let wk = weekKey(), n = 0; const cur = who(wk);
    if (cur.length >= need) n = 1;
    for (let g = 0; g < 104; g++) { wk = new Date(Date.parse(wk + "T12:00:00Z") - 7 * 864e5).toISOString().slice(0, 10); if (who(wk).length >= need) n++; else break; }
    return { n, cur, need };
  }
  dExName(id) { return DEX[id] || id.replace(/_/g, " ").replace(/^./, c => c.toUpperCase()); }
  async dAnswer2(it) {
    const C = 0xC7F29A, cmd = it.data.name, opt = n => ((it.data.options || []).find(o => o.name === n) || {}).value;
    const uid = (it.member && it.member.user || it.user || {}).id, grp = this.dGroup(), links = this.dLinks(), me = links[uid] || null;
    const { people, logs } = this.dTeam(), list = Object.values(people), wk = weekKey(), today = this.dToday();
    const nm = id => (people[id] || {}).name || "?";
    const who = o => { const v = opt(o); return links[v] || null; };
    const needMe = () => ({ content: "Relie d'abord ton compte : dans l'appli, Moi › 🎮 Discord › Connecter.", flags: 64 });
    const sess = (id, from, to) => new Set(logs.filter(l => l.entries[id] && l.date >= from && (!to || l.date < to)).map(l => l.date)).size;
    const tonnes = (id, from) => logs.filter(l => l.entries[id] && l.date >= from).reduce((a, l) => a + Object.values(l.entries[id] || {}).reduce((b, ss) => b + (Array.isArray(ss) ? ss.reduce((c, s) => c + (+s.kg || 0) * (+s.reps || 0), 0) : 0), 0), 0) / 1000;
    const prs = (id, from) => logs.filter(l => l.date >= from).reduce((a, l) => a + (((l.prs || {})[id] || []).length), 0);
    const medal = i => ["🥇", "🥈", "🥉"][i] || "▫️";

    if (cmd === "connexions") return { embeds: [{ color: 0x60A5FA, title: "🔌 Brancher l'appli à tes autres applis", description: [
      "Dans l'appli : **Moi › 🔌 Connexions**", "",
      "❤️ **Santé** : pas, poids, sommeil, cardio", "• iPhone / Apple Watch : avec l'appli **Raccourcis** (guide pas à pas dans l'appli)", "• Android (Samsung Health, Google Fit, Fitbit, Garmin) : avec **HC Webhook** et Health Connect", "",
      "📅 **Agenda** Google, iPhone ou Outlook : tes séances, qui va à la salle, les défis, les anniversaires",
      "💓 **Ceinture cardio Bluetooth** (Android, Chrome)", "📥 **Import** Hevy, Strong, Fitbod · 📤 **export** Excel / Google Sheets",
      "🌦️ **Météo** pour le street (aussi `/meteo` ici)"].join("\n") }] };
    if (cmd === "pas") {
      const { people } = this.dTeam(), wk = weekKey(), L = Object.values(people).filter(p => p.steps && p.steps.wk === wk && p.steps.n > 0).sort((a, b) => b.steps.n - a.steps.n);
      return { embeds: [{ color: 0x4ADE80, title: "👟 Les pas de la semaine", description: (L.length ? L.slice(0, 10).map((p, i) => `${["🥇", "🥈", "🥉"][i] || "▫️"} **${p.name}** : ${p.steps.n.toLocaleString("fr-FR")} pas`).join("\n") : "Personne n'a encore partagé ses pas.") + "\n\n_Branche ta santé dans l'appli : Moi › 🔌 Connexions › ❤️ Santé, puis coche « Montrer mes pas »._" }] };
    }
    if (cmd === "meteo") {
      const W = c => c === 0 ? "☀️ grand soleil" : c <= 2 ? "🌤️ peu nuageux" : c === 3 ? "☁️ couvert" : c <= 48 ? "🌫️ brouillard" : c <= 57 ? "🌦️ bruine" : c <= 67 ? "🌧️ pluie" : c <= 77 ? "🌨️ neige" : c <= 82 ? "🌧️ averses" : c <= 86 ? "🌨️ averses de neige" : "⛈️ orage";
      try {
        const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=48.962&longitude=2.533&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&forecast_days=2&timezone=Europe%2FParis"), j = await r.json(), c = j.current, H = j.hourly, now = parisTs(Date.now());
        const next = H.time.map((t, i) => ({ t: Date.parse(t + ":00Z"), h: t.slice(11, 13) + " h", temp: Math.round(H.temperature_2m[i]), p: H.precipitation_probability[i], c: H.weather_code[i] })).filter(x => x.t > now - 36e5).slice(0, 12).filter((_, i) => i % 2 === 0);
        const best = next.find(x => x.p < 30 && +x.h.slice(0, 2) >= 8 && +x.h.slice(0, 2) <= 21);
        return { embeds: [{ color: 0x60A5FA, title: `🌦️ Météo à Villepinte : ${Math.round(c.temperature_2m)}°, ${W(c.weather_code)}`, description: next.map(x => `**${x.h}** ${W(x.c).split(" ")[0]} ${x.temp}° · 💧${x.p}%`).join("\n") + `\n\n${best ? `👍 Bon créneau pour le street ou le footing : **${best.h}**` : "🏠 Plutôt une séance à l'intérieur aujourd'hui"}\n_Vent ${Math.round(c.wind_speed_10m)} km/h · données Open-Meteo_` }] };
      } catch (e) { return { content: "Météo indisponible pour l'instant.", flags: 64 }; }
    }
    if (cmd === "pfc") {
      const H = { pierre: "✊", feuille: "✋", ciseaux: "✌️" }, ks = Object.keys(H), mine = opt("coup") || ks[Math.floor(Math.random() * 3)], bot = ks[Math.floor(Math.random() * 3)], r = (ks.indexOf(mine) - ks.indexOf(bot) + 3) % 3;
      return { content: `${H[mine]} contre ${H[bot]} : ${r === 0 ? "égalité 🤝" : r === 1 ? "tu gagnes 🔥" : "le bot gagne 🤖"}` };
    }
    if (cmd === "boule") {
      const R = ["Oui, et rajoute 2,5 kg 💪", "Non. Va dormir 😴", "Demande à Riri", "Seulement après 50 pompes", "Les astres disent : jour des jambes 🦵", "Clairement oui", "Mmh… repose la question après ta séance", "Non, mais fais-le quand même", "C'est écrit : nouveau record aujourd'hui 🏆", "Bois de l'eau d'abord 💧", "Oui si tu ne sautes pas l'échauffement", "Aucune chance 😂"];
      const q = (opt("question") || "").slice(0, 200);
      return { content: `🎱 ${q ? `*${q}*\n` : ""}**${R[Math.floor(Math.random() * R.length)]}**` };
    }
    if (cmd === "1rm") {
      const kg = +opt("poids") || 0, reps = Math.round(+opt("reps") || 0);
      if (!(kg > 0) || !(reps > 0) || reps > 20) return { content: "Donne un poids et un nombre de reps (1 à 20).", flags: 64 };
      const m = reps === 1 ? kg : kg * (1 + reps / 30), f = x => (Math.round(x * 2) / 2).toString().replace(".", ",");
      return { embeds: [{ color: 0xFF8A3D, title: `📈 Ton max estimé : ${f(m)} kg`, description: `Avec ${f(kg)} kg × ${reps}\n\n• 5 reps : ~${f(m * .87)} kg\n• 8 reps : ~${f(m * .8)} kg\n• 10 reps : ~${f(m * .75)} kg\n• 12 reps : ~${f(m * .7)} kg\n\n_Estimation (formule d'Epley), sans garantie : échauffe-toi et prends un pareur._` }] };
    }
    if (cmd === "blague") {
      const B = ["Pourquoi le squelette ne va jamais à la salle ? Il n'a pas de tripes… ni de muscles 💀", "Mon coach m'a dit de faire des pompes. J'ai appelé les pompiers.", "J'ai fait une séance de jambes hier. Aujourd'hui je descends les escaliers comme un pingouin 🐧", "Le jour des jambes, c'est comme les épinards : personne n'aime, mais ça rend fort.", "Qu'est-ce qu'un haltère dit à l'autre ? « On se soulève ce soir ? »", "Je ne transpire pas, je pleure des muscles.", "Mon programme du lundi : prendre de la masse… au petit-déj 🥐", "Pourquoi les culturistes sont nuls aux cartes ? Ils gardent toujours les poids lourds.", "Mon shaker et moi, c'est une histoire de secousses.", "J'ai voulu faire du cardio, mais mon canapé a fait un meilleur argument."];
      return { content: "😂 " + B[Math.floor(Math.random() * B.length)] };
    }
    if (cmd === "auhasard") {
      const { people } = this.dTeam(), L = Object.values(people); if (!L.length) return { content: "Personne dans le groupe.", flags: 64 };
      const p = L[Math.floor(Math.random() * L.length)], why = (opt("pour") || "").slice(0, 100);
      return { content: `🎲 ${why ? `Pour **${why}** : ` : "Tiré au sort : "}**${p.name}** !` };
    }
    if (cmd === "jeux") {
      const { people } = this.dTeam(), G = [["g2048", "🧱 2048", 1], ["snake", "🐍 Snake", 1], ["aim", "🎯 Cible", 1], ["plates", "⚖️ Disques", 1], ["simon", "🎨 Simon", 1], ["pfc", "✊ Pierre-feuille-ciseaux", 1], ["ana", "🔤 Exo mélangé", 1], ["tf", "✅ Vrai ou faux", 1], ["who", "🕵️ Qui a fait ce record ?", 1], ["memo", "🃏 Memory (coups)", 0], ["stop", "⏱️ Stop à 5 s (ms)", 0], ["pm", "🔢 Plus ou moins (essais)", 0]];
      const lines = G.map(([id, n, hi]) => { const r = Object.values(people).filter(p => p.gb && p.gb[id] != null).sort((a, b) => hi ? b.gb[id] - a.gb[id] : a.gb[id] - b.gb[id])[0]; return r ? `${n} : **${r.name}** (${r.gb[id]})` : null; }).filter(Boolean);
      const wg = weekGameLine(people, weekKey()), wl = `🏆 **Jeu de la semaine : ${wg.n}**\n` + (wg.r.length ? wg.r.slice(0, 3).map((p, i) => `${["🥇", "🥈", "🥉"][i]} ${p.name} : ${p.gw.v}`).join("\n") : "Personne n'a encore joué cette semaine") + "\n\n";
      return { embeds: [{ color: 0xC7F29A, title: "🕹️ Les champions de la salle de jeux", description: wl + (lines.length ? lines.join("\n") : "Personne n'a encore joué.") + "\n\n_Les jeux sont dans l'appli : Séance › 🕹️ Jeux, ou le 🎮 pendant le repos._" }] };
    }
    if (cmd === "android") return { embeds: [{ color: 0x3DDC84, title: "🤖 Installer l'appli sur Android", url: SITE + "OnFaitQuoi.apk", description: `**1.** Télécharge l'appli : [OnFaitQuoi.apk](${SITE}OnFaitQuoi.apk)\n**2.** Ouvre le fichier téléchargé (notification ou dossier Téléchargements).\n**3.** Si Android demande, autorise « Installer des applis inconnues » pour ton navigateur, puis reviens et touche **Installer**.\n**4.** Ouvre l'appli, touche **Je suis nouveau**, puis entre le code du groupe (\`/code\`).\n\nUne seule installation : ensuite les nouveautés arrivent toutes seules.\nTu préfères sans installer ? Ouvre ${SITE} dans Chrome › ⋮ › **Ajouter à l'écran d'accueil**.` }] };
    if (cmd === "iphone") return { embeds: [{ color: 0x0A84FF, title: "🍎 Installer l'appli sur iPhone", url: SITE, description: `**1.** Ouvre ce lien **dans Safari** (pas Chrome) : ${SITE}\n**2.** Touche le bouton **Partager** (le carré avec la flèche, en bas).\n**3.** Descends et touche **Sur l'écran d'accueil**, puis **Ajouter**.\n**4.** Ouvre l'appli depuis l'icône sur ton écran d'accueil, touche **Je suis nouveau**, puis entre le code du groupe (\`/code\`).\n**5.** Accepte les notifications pour savoir quand les potes sont à la salle.\n\nPas besoin de l'App Store, et les mises à jour sont automatiques.` }] };
    if (cmd === "commandes") return { embeds: [{ color: C, title: "🤖 Toutes les commandes", fields: [
      { name: "📊 Stats", value: "`/records` records de la salle\n`/classement` top semaine, mois ou année\n`/compare @pote` toi contre un pote\n`/flamme` flamme du groupe\n`/semaine` séances de la semaine\n`/profil` stats d'un membre\n`/stats` les chiffres du groupe" },
      { name: "📅 Orga", value: "`/salle` qui est à la salle\n`/qui` à la salle + prévu aujourd'hui\n`/jyvais 18h30` dire quand tu y vas\n`/chaud` sondage « qui est chaud ce soir ? »\n`/relance @pote` un 👋 sur son téléphone" },
      { name: "🎮 Fun", value: "`/quiz` question muscu, le plus rapide gagne\n`/roast @pote` une petite vanne\n`/pari @pote` qui fera le plus de séances\n`/seance` une séance au hasard\n`/motivation` une phrase pour se bouger\n`/pileouface`" },
      { name: "📲 Avec l'appli", value: "`/fait` valider ta séance en 1 tap\n`/ajoute 20` ajouter au défi (100 max)\n`/defi` le défi de la semaine\n`/duel @pote` duel de séances sur 7 jours\n`/seance-du-jour` une séance prête\n`/1rm` ton max estimé · `/jeux` champions des jeux · `/meteo` la météo · `/pas` les pas\n`/connexions` brancher santé, agenda, montre\n`/pfc` `/boule` `/blague` `/auhasard` pour rigoler\n`/max dc 80 5` ton max et les pourcentages\n`/disques 100` les disques à mettre\n`/android` · `/iphone` installer l'appli (avec tuto)\n`/appli` le lien · `/code` le code du groupe" }],
      footer: { text: "/fait, /ajoute, /jyvais et /relance demandent d'avoir relié ton compte (Moi › Discord dans l'appli)" } }] };

    if (cmd === "records") {
      const b = Object.entries(this.dBest(logs, people)).sort((a, c) => c[1].n - a[1].n).slice(0, 15);
      return { embeds: [{ color: 0xF5C542, title: "👑 Records de la salle", description: b.length ? b.map(([id, x]) => `**${this.dExName(id)}** · ${nm(x.mid)} · ${String(x.kg).replace(".", ",")} kg × ${x.r}`).join("\n") : "Pas encore de record." }] };
    }
    if (cmd === "classement") {
      const per = opt("periode") || "semaine", from = per === "mois" ? today.slice(0, 7) + "-01" : per === "annee" ? today.slice(0, 4) + "-01-01" : wk;
      const rows = list.map(p => ({ p, n: sess(p.id, from) + (per === "annee" ? p.pre || 0 : 0), t: tonnes(p.id, from), r: prs(p.id, from) })).sort((a, c) => c.n - a.n || c.t - a.t);
      return { embeds: [{ color: C, title: `🏅 Classement ${per === "annee" ? "de l'année" : per === "mois" ? "du mois" : "de la semaine"}`, description: rows.map((x, i) => `${x.n ? medal(i) : "▫️"} **${x.p.name}** · ${x.n} séance${x.n > 1 ? "s" : ""} · ${x.t.toFixed(1).replace(".", ",")} t${x.r ? ` · ${x.r} record${x.r > 1 ? "s" : ""}` : ""}`).join("\n") }] };
    }
    if (cmd === "compare") {
      const a = me, b = who("membre"); if (!a) return needMe(); if (!b) return { content: "Ce pote n'a pas relié son compte Discord dans l'appli.", flags: 64 };
      const m0 = today.slice(0, 7) + "-01", y0 = today.slice(0, 4) + "-01-01";
      const lines = [["Séances cette semaine", sess(a, wk), sess(b, wk)], ["Séances ce mois", sess(a, m0), sess(b, m0)], ["Séances cette année", sess(a, y0) + (people[a] || {}).pre, sess(b, y0) + (people[b] || {}).pre], ["Tonnes cette année", +tonnes(a, y0).toFixed(1), +tonnes(b, y0).toFixed(1)], ["Records cette année", prs(a, y0), prs(b, y0)]];
      let sa = 0, sb = 0; const desc = lines.map(([l, x, y]) => { if (x > y) sa++; else if (y > x) sb++; return `${x > y ? "🟢" : x < y ? "🔴" : "⚪"} **${l}** : ${String(x).replace(".", ",")} — ${String(y).replace(".", ",")}`; }).join("\n");
      return { embeds: [{ color: C, title: `⚔️ ${nm(a)} vs ${nm(b)}`, description: desc + `\n\n**${sa > sb ? nm(a) : sb > sa ? nm(b) : "Égalité"}** ${sa === sb ? "" : `gagne ${Math.max(sa, sb)} à ${Math.min(sa, sb)}`}` }] };
    }
    if (cmd === "flamme") {
      const f = this.dFlame(people, logs), missing = list.filter(p => !f.cur.includes(p.id)).map(p => p.name);
      return { embeds: [{ color: 0xF97316, title: `${f.n ? "🔥" : "🪵"} Flamme du groupe : ${f.n} semaine${f.n > 1 ? "s" : ""}`, description: `Cette semaine : **${f.cur.length}/${f.need}** personnes à la salle${f.cur.length >= f.need ? " ✅ validée" : ""}\n${f.cur.length ? "Déjà venus : " + f.cur.map(nm).join(", ") : ""}${f.cur.length < f.need && missing.length ? `\nOn attend : ${missing.join(", ")}` : ""}` }] };
    }
    if (cmd === "stats") {
      const all = new Set(logs.map(l => l.date + Object.keys(l.entries).join())).size + list.reduce((a, p) => a + (p.pre || 0), 0), t = list.reduce((a, p) => a + tonnes(p.id, "2000-01-01"), 0), r = list.reduce((a, p) => a + prs(p.id, "2000-01-01"), 0);
      return { embeds: [{ color: C, title: "📊 Le groupe en chiffres", fields: [{ name: "Séances notées", value: String(all), inline: true }, { name: "Tonnes soulevées", value: t.toFixed(1).replace(".", ","), inline: true }, { name: "Records battus", value: String(r), inline: true }, { name: "Membres", value: String(list.length), inline: true }] }] };
    }
    if (cmd === "qui") {
      const now = Date.now(), here = list.filter(p => p.gym && p.gym.at > now - 3 * 36e5 && !(p.gym.out > p.gym.at)).map(p => p.name);
      const plan = []; for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) { try { const m = (JSON.parse(r.body).members || []).find(x => x && x.id === r.mid); if (m && m.plan && m.plan[today]) plan.push(`${m.name} ${m.plan[today].replace(":", "h")}`); } catch (e) {} }
      return { embeds: [{ color: C, title: "📍 Qui est là ?", fields: [{ name: "À la salle maintenant", value: here.join(", ") || "personne" }, { name: "Prévu aujourd'hui", value: plan.join(", ") || "personne (`/jyvais 18h30` pour le dire)" }] }] };
    }
    if (cmd === "jyvais") {
      if (!me) return needMe();
      const m = String(opt("heure") || "").trim().toLowerCase().replace("h", ":").match(/^(\d{1,2})(?::(\d{0,2}))?$/); if (!m || +m[1] > 23) return { content: "Écris une heure, par exemple 18h30.", flags: 64 };
      const hh = `${m[1].padStart(2, "0")}:${(m[2] || "00").padEnd(2, "0")}`, day = opt("jour") === "demain" ? new Date(parisTs(Date.now()) + 864e5).toISOString().slice(0, 10) : today;
      this.bkEdit(grp, me, b => { const mm = (b.members || []).find(x => x && x.id === me); if (mm) { mm.plan = Object.assign({}, mm.plan || {}, { [day]: hh }); mm.upd = Date.now(); } });
      return { content: `📅 **${nm(me)}** va à la salle ${day === today ? "aujourd'hui" : "demain"} à **${hh.replace(":", "h")}**. Qui vient ? 💪` };
    }
    if (cmd === "chaud") this.kset("chaudday/" + grp, today);
    if (cmd === "chaud") return { embeds: [{ color: C, title: "🔥 Qui est chaud ce soir ?", description: "Personne n'a répondu pour l'instant." }], components: [{ type: 1, components: [{ type: 2, style: 3, label: "Oui 💪", custom_id: "chaud:yes" }, { type: 2, style: 4, label: "Non", custom_id: "chaud:no" }, { type: 2, style: 2, label: "Plus tard ⏰", custom_id: "chaud:later" }] }] };
    if (cmd === "relance") {
      if (!me) return needMe(); const t = who("membre"); if (!t) return { content: "Ce pote n'a pas relié son compte Discord dans l'appli.", flags: 64 };
      const nk = `nudge/${grp}/${me}/${t}`; if (Date.now() - (+this.kget(nk) || 0) < 20 * 36e5) return { content: "Tu l'as déjà relancé aujourd'hui 😄", flags: 64 };
      this.kset(nk, String(Date.now())); await this.pushGroup(grp, me, [t], { text: `👋 ${nm(me)} te relance : on y retourne cette semaine ? 💪`, test: true }).catch(() => null);
      return { content: `👋 **${nm(me)}** relance <@${opt("membre")}> : on y retourne cette semaine ? 💪`, allowed_mentions: { users: [String(opt("membre"))] } };
    }
    if (cmd === "quiz") {
      const i = Math.floor(Math.random() * DQUIZ.length), [q, o] = DQUIZ[i];
      return { embeds: [{ color: 0x8B5CF6, title: "🧠 Quiz muscu", description: `**${q}**\n\nLe premier qui trouve gagne 1 point.` }], components: [{ type: 1, components: o.map((x, k) => ({ type: 2, style: 1, label: x.slice(0, 78), custom_id: `quiz:${i}:${k}` })) }] };
    }
    if (cmd === "roast") {
      const t = who("membre"), name = t ? nm(t) : "Ce mystérieux inconnu";
      if (!t) return { content: `${name} n'a même pas relié son compte… c'est déjà un roast 💀` };
      const w = sess(t, wk), y = sess(t, today.slice(0, 4) + "-01-01"), last = logs.filter(l => l.entries[t]).map(l => l.date).sort().pop();
      const days = last ? Math.round((Date.parse(today) - Date.parse(last)) / 864e5) : 999;
      const R = days > 14 ? [`${name}, ta dernière séance date d'il y a ${days} jours. La salle a mis ta photo sur le mur des disparus 🕯️`, `${name}, à ce rythme ta carte Fitness Park va servir de marque-page 📖`]
        : w === 0 ? [`${name} : 0 séance cette semaine. Même le banc de muscu s'ennuie de toi 🪑`, `${name} s'entraîne en mode avion cette semaine ✈️`]
        : w >= 4 ? [`${name}, ${w} séances cette semaine… t'as un lit à la salle ou quoi ? 🛏️`, `${name} est à la salle plus souvent que le personnel 🧹`]
        : [`${name}, ${y} séances cette année. Pas mal… pour un débutant 😏`, `${name} fait ${w} séance${w > 1 ? "s" : ""} et pense déjà à son shooting photo 📸`];
      return { content: R[Math.floor(Math.random() * R.length)] + " *(c'est pour rire 😄)*" };
    }
    if (cmd === "pari") {
      if (!uid) return { content: "?", flags: 64 };
      const t = who("membre"); if (!t) return { content: "Ce pote n'a pas relié son compte Discord dans l'appli.", flags: 64 };
      const k = "dpari/" + grp + "/" + wk, p = this.kjson(k) || {}; p[uid] = t; this.kset(k, p);
      const tally = {}; Object.values(p).forEach(x => tally[x] = (tally[x] || 0) + 1);
      return { content: `🔮 <@${uid}> parie que **${nm(t)}** fera le plus de séances cette semaine.\nLes paris : ${Object.entries(tally).map(([id, n]) => `${nm(id)} ×${n}`).join(" · ")}` };
    }
    if (cmd === "seance") {
      const ty = opt("type") || ["salle", "street", "maison"][Math.floor(Math.random() * 3)], L = DSEANCES[ty] || DSEANCES.salle, s = L[Math.floor(Math.random() * L.length)];
      return { embeds: [{ color: C, title: `🎲 ${s[0]}`, description: s[1].map((x, i) => `**${i + 1}.** ${x}`).join("\n") + "\n\nÉchauffe-toi 5 min avant. Bonne séance 💪" }] };
    }
    if (cmd === "motivation") return { content: DMOTIV[Math.floor(Math.random() * DMOTIV.length)] };
    if (cmd === "pileouface") return { content: Math.random() < .5 ? "🪙 **Pile !**" : "🪙 **Face !**" };
    if (cmd === "fait") {
      if (!me) return needMe();
      if (logs.some(l => l.entries[me] && l.date === today)) return { content: "Ta séance d'aujourd'hui est déjà enregistrée ✅", flags: 64 };
      const du = Math.max(10, Math.min(240, +opt("duree") || 60));
      this.bkEdit(grp, me, b => { b.logs = (b.logs || []).concat({ id: "dc" + Date.now().toString(36), grp: "dc" + Date.now().toString(36), by: me, date: today, ts: Date.now(), sessionId: "quick", name: "Séance", entries: { [me]: {} }, prs: {}, quick: 1, dur: { [me]: du } }); });
      return { content: `✅ **${nm(me)}** a fait sa séance (${du} min) ! La flamme du groupe le remercie 🔥` };
    }
    if (cmd === "ajoute" || cmd === "defi-ajoute") {
      if (!me) return needMe();
      const n = Math.round(+opt("nombre") || 0), d = this.kjson("defi/" + grp); if (!d || d.wk !== wk) return { content: "Pas de défi cette semaine.", flags: 64 };
      if (!n) return { content: "Donne un nombre.", flags: 64 };
      const r = this.defiAddCore(grp, me, d, n);
      if (r.error === "cap") return { content: `Maximum ${DEFI_CAP} d'un coup. Si tu en as fait plus, ajoute en plusieurs fois (au-delà de ${DEFI_CHECK}, un pote doit valider).`, flags: 64 };
      if (r.error) return { content: "Donne un nombre.", flags: 64 };
      this.kset("defi/" + grp, d);
      if (r.st === "pend") return { content: `⏳ **${nm(me)}** veut ajouter ${n} ${d.unit} au défi « ${d.t} » : un pote doit valider dans l'appli (Équipe › Défi).` };
      const tot = Object.values(d.prog).reduce((a, b) => a + b, 0);
      return { content: `🏆 **${nm(me)}** ${n > 0 ? "+" : ""}${n} ${d.unit} au défi « ${d.t} » · ${d.team ? `total du groupe ${tot}/${d.goal}` : `son total : ${d.prog[me]}/${d.goal}`}` };
    }
    if (cmd === "seance-du-jour") {
      const pl = me ? this.placeOf(grp, me) : (opt("lieu") || "salle"), lieu = opt("lieu") || pl;
      const L = SEANCES[lieu] || SEANCES.salle, i = (Math.floor(Date.now() / 864e5) + (me ? me.length : 0)) % L.length, x = L[i];
      return { embeds: [{ color: 0xFF8A3D, title: `🏋️ Séance du jour · ${x.t}`, description: x.ex.map(e => `• ${e}`).join("\n") + `\n\n_${lieu === "salle" ? "En salle" : lieu === "maison" ? "À la maison" : "Street workout"} · repos 60 à 90 s entre les séries. Note-la dans l'appli 💪_` }] };
    }
    if (cmd === "duel") {
      if (!me) return needMe();
      const ds = (this.kjson("duels/" + grp) || []).filter(x => Date.now() < x.end + 864e5 * 2);
      const b = who("membre");
      if (!b) {
        const mine = ds.filter(x => x.a === me || x.b === me);
        if (!mine.length) return { content: "Aucun duel en cours. Lance-en un : `/duel @pote`", flags: 64 };
        return { embeds: [{ color: 0xE03C3C, title: "⚔️ Tes duels", description: mine.map(x => { const sa = sess(x.a, x.from), sb = sess(x.b, x.from); return `**${nm(x.a)}** ${sa} – ${sb} **${nm(x.b)}** · ${Date.now() > x.end ? "terminé" : "fin " + new Date(x.end).toLocaleDateString("fr-FR", { weekday: "long", timeZone: "Europe/Paris" })}`; }).join("\n") }] };
      }
      if (b === me) return { content: "Tu ne peux pas te défier toi-même 😅", flags: 64 };
      if (ds.some(x => Date.now() < x.end && ((x.a === me && x.b === b) || (x.a === b && x.b === me)))) return { content: "Vous avez déjà un duel en cours. `/duel` pour voir le score.", flags: 64 };
      const nd = { id: Date.now().toString(36), a: me, b, from: today, end: Date.now() + 7 * 864e5 };
      this.kset("duels/" + grp, ds.concat([nd]).slice(-20));
      this.ctx.waitUntil(this.pushGroup(grp, null, [b], { text: `⚔️ ${nm(me)} te lance un duel : le plus de séances en 7 jours !` }).catch(() => null));
      return { content: `⚔️ **${nm(me)}** défie **${nm(b)}** : le plus de séances en 7 jours ! Score avec \`/duel\`. Fin ${new Date(nd.end).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" })}.` };
    }
    if (cmd === "max") {
      const kg = +opt("charge") || 0, r = Math.round(+opt("reps") || 1), ex = String(opt("exercice") || "").slice(0, 40);
      if (!(kg > 0) || r < 1 || r > 30) return { content: "Exemple : `/max exercice:dc charge:80 reps:5`", flags: 64 };
      const one = kg * (1 + r / 30), f = x => (Math.round(x * 2) / 2).toString().replace(".", ",");
      return { embeds: [{ color: C, title: `📈 ${ex || "Ton max"} : ~${f(one)} kg`, description: `D'après ${f(kg)} kg × ${r}.\n\n` + [[95, 2], [90, 3], [85, 5], [80, 6], [75, 8], [70, 10], [60, 15]].map(([p, n]) => `**${p} %** · ${f(one * p / 100)} kg · ~${n} reps`).join("\n") }] };
    }
    return null;
  }
  async dComponent(it) {
    const id = String(it.data && it.data.custom_id || ""), uid = (it.member && it.member.user || it.user || {}).id, name = ((it.member && it.member.nick) || (it.member && it.member.user && (it.member.user.global_name || it.member.user.username)) || "Quelqu'un"), mid = it.message && it.message.id;
    if (id.startsWith("chaud:")) {
      const k = "chaud/" + mid, v = this.kjson(k) || {}; v[uid] = { v: id.split(":")[1], n: name }; this.kset(k, v);
      const g = t => Object.values(v).filter(x => x.v === t).map(x => x.n);
      const emb = Object.assign({}, (it.message.embeds || [])[0] || {}, { description: [["yes", "💪 Chauds"], ["later", "⏰ Plus tard"], ["no", "❌ Pas ce soir"]].map(([t, l]) => g(t).length ? `**${l}** (${g(t).length}) : ${g(t).join(", ")}` : "").filter(Boolean).join("\n") || "Personne n'a répondu." });
      return { type: 7, data: { embeds: [emb], components: it.message.components } };
    }
    if (id.startsWith("quiz:")) {
      const [, qi, k] = id.split(":"), Q = DQUIZ[+qi]; if (!Q) return { type: 4, data: { content: "?", flags: 64 } };
      const wk = "quizw/" + mid, won = this.kjson(wk);
      if (won) return { type: 4, data: { content: `Trop tard, ${won} a déjà trouvé 😄`, flags: 64 } };
      const tk = "quizt/" + mid, tried = this.kjson(tk) || [];
      if (tried.includes(uid)) return { type: 4, data: { content: "Une seule réponse par personne 😉", flags: 64 } };
      if (+k !== Q[2]) { tried.push(uid); this.kset(tk, tried); return { type: 4, data: { content: "❌ Raté !", flags: 64 } }; }
      this.kset(wk, name);
      const sk = "quizscore/" + this.dGroup(), sc = this.kjson(sk) || {}; sc[uid] = { n: (sc[uid] ? sc[uid].n : 0) + 1, name }; this.kset(sk, sc);
      const top = Object.values(sc).sort((a, b) => b.n - a.n).slice(0, 3).map((x, i) => `${["🥇", "🥈", "🥉"][i]} ${x.name} ${x.n}`).join(" · ");
      const emb = Object.assign({}, (it.message.embeds || [])[0] || {}, { description: `**${Q[0]}**\n\n✅ **${name}** a trouvé : ${Q[1][Q[2]]}\n\nScores : ${top}` });
      return { type: 7, data: { embeds: [emb], components: [] } };
    }
    return { type: 4, data: { content: "?", flags: 64 } };
  }
  // =================================================================
  // v60 : affluence, machines en panne, photo du jour, légendes du tchat
  // =================================================================
  async grpApi(req, what, grp, mid) {
    if (!grp || !ID.test(grp) || !mid || !ID.test(mid)) return json({ error: "bad id" }, 400);
    const bad = await this.need(grp, mid, req); if (bad) return bad;   // lecture et écriture : membres connectés
    const now = Date.now(), body = req.method === "POST" ? await req.json().catch(() => ({})) : null;
    if (what === "crowd") {
      const k = "crowd/" + grp; let L = (this.kjson(k) || []).filter(x => now - x.at < 120 * 864e5);
      if (body && [0, 1, 2].includes(body.lv)) { L = L.filter(x => !(x.mid === mid && now - x.at < 30 * 60000)); L.push({ mid, lv: body.lv, at: now }); L = L.slice(-600); this.kset(k, L); }
      const grid = {};
      for (const x of L) { const d = new Date(parisTs(x.at)), key = d.getUTCDay() + "-" + d.getUTCHours(); const g = grid[key] || (grid[key] = [0, 0]); g[0] += x.lv; g[1]++; }
      const recent = L.filter(x => now - x.at < 90 * 60000);
      return json({ now: recent.length ? { lv: Math.round(recent.reduce((a, x) => a + x.lv, 0) / recent.length), n: recent.length, at: recent[recent.length - 1].at, by: recent[recent.length - 1].mid } : null, grid });
    }
    if (what === "broken") {
      const k = "broken/" + grp; let L = (this.kjson(k) || []).filter(x => !x.fixed || now - x.fixed < 2 * 864e5).filter(x => now - x.at < 30 * 864e5);
      if (body && typeof body.add === "string" && body.add.trim().length >= 2) { const t = body.add.trim().slice(0, 80); L.push({ id: now.toString(36), t, by: mid, at: now }); this.ctx.waitUntil(this.discordFeed(grp, `🔧 ${this.nameOf(grp, mid)} signale une machine en panne : ${t}`).catch(() => null)); }
      if (body && body.fix) { const x = L.find(y => y.id === body.fix); if (x && !x.fixed) { x.fixed = now; x.fixBy = mid; } }
      this.kset(k, L.slice(-40));
      return json({ items: L });
    }
    if (what === "daily") {
      const day = new Date(parisTs(now)).toISOString().slice(0, 10), k = "daily/" + grp;
      let D = this.kjson(k) || {};
      for (const d of Object.keys(D)) if (now - Date.parse(d) > 14 * 864e5) delete D[d];
      if (body && typeof body.img === "string" && /^[a-z0-9_-]{6,80}$/i.test(body.img)) { D[day] = Object.assign({}, D[day] || {}, { [mid]: { img: body.img, t: String(body.t || "").slice(0, 80), at: now } }); this.kset(k, D); }
      return json({ day, items: D });
    }
    if (what === "rx") {   // 💪 réactions sur les séances : une par personne et par séance
      const k = "rx/" + grp, R = this.kjson(k) || {};
      if (body && typeof body.log === "string" && /^[\w-]{3,60}$/.test(body.log) && typeof body.to === "string" && ID.test(body.to) && body.to !== mid) {
        const own = this.backup(grp, body.to), l = own && (own.logs || []).find(x => x && x.id === body.log && x.entries && x.entries[body.to]);
        if (!l) return json({ error: "gone" }, 404);
        const it = R[body.log] = R[body.log] || { to: body.to, at: now, r: {} }, first = !it.r[mid] && !(it.n || []).includes(mid);
        if (RX.includes(body.e) && it.r[mid] !== body.e) it.r[mid] = body.e; else delete it.r[mid];
        if (first && it.r[mid]) { it.n = (it.n || []).concat(mid); this.ctx.waitUntil(this.pushGroup(grp, mid, [body.to], { text: `${it.r[mid]} ${this.nameOf(grp, mid)} a réagi à ta séance « ${String(l.name || "séance").slice(0, 40)} »`, test: true }).catch(() => null)); }
        if (!Object.keys(it.r).length && !(it.n || []).length) delete R[body.log];
        for (const id of Object.keys(R)) if (now - R[id].at > 45 * 864e5) delete R[id];
        this.kset(k, R);
      }
      const items = {}; for (const [id, x] of Object.entries(R)) if (Object.keys(x.r).length) items[id] = x.r;
      return json({ items });
    }
    if (what === "tour") return json(this.tourState(grp));
    if (what === "legend") {
      const k = "legend/" + grp; let L = this.kjson(k) || [];
      if (body && typeof body.t === "string" && body.t.trim()) { if (!L.some(x => x.mt && x.mt === body.mt)) L.push({ id: now.toString(36), t: body.t.trim().slice(0, 300), who: String(body.who || "").slice(0, 30), mt: +body.mt || 0, by: mid, at: now }); L = L.slice(-120); this.kset(k, L); }
      if (body && body.del) { L = L.filter(x => !(x.id === body.del && (x.by === mid || this.isLeader(grp, mid)))); this.kset(k, L); }
      return json({ items: L });
    }
    return json({ error: "bad" }, 400);
  }
  // ---------- rôles Discord : niveau + « à la salle » ----------
  dLevel(xp) { let n = 1; while (Math.round(400 * Math.pow(n, 1.7)) <= xp && n < 60) n++; return Math.min(DLEVELS.length - 1, n - 1); }
  async roleSync(force) {
    if (!this.env.DISCORD_TOKEN) return;
    const k = "rolesync/at"; if (!force && Date.now() - (+this.kget(k) || 0) < 4 * 60000) return; this.kset(k, String(Date.now()));
    const ch = await this.dChannel(), gid = (await this.dApi(`/channels/${ch}`)).guild_id;
    let roles = await this.dApi(`/guilds/${gid}/roles`);
    const want = DLEVELS.map(([ic, n]) => `${ic} ${n}`).concat(["🏋️ À la salle"]);
    for (const nm of want) if (!roles.find(r => r.name === nm)) roles.push(await this.dApi(`/guilds/${gid}/roles`, "POST", { name: nm, hoist: nm === "🏋️ À la salle", mentionable: false, color: nm === "🏋️ À la salle" ? 0x23A55A : 0 }));
    const byName = Object.fromEntries(roles.map(r => [r.name, r.id])), lvIds = DLEVELS.map(([ic, n]) => byName[`${ic} ${n}`]), gymId = byName["🏋️ À la salle"];
    const { people, logs } = this.dTeam(), links = this.dLinks(), now = Date.now(), cache = this.kjson("rolecache") || {};
    for (const [did, mid] of Object.entries(links)) {
      const p = people[mid]; if (!p) continue;
      const ls = logs.filter(l => l.entries[mid]), days = new Set(ls.map(l => l.date)).size, prs = ls.reduce((a, l) => a + (((l.prs || {})[mid] || []).length), 0);
      const lv = this.dLevel((days + (p.pre || 0)) * 100 + prs * 40), here = !!(p.gym && p.gym.at > now - 3 * 36e5 && !(p.gym.out > p.gym.at));
      const key = lv + "|" + here; if (cache[did] === key && !force) continue;
      try {
        const has = new Set(((await this.dApi(`/guilds/${gid}/members/${did}`)) || {}).roles || []);
        for (let i = 0; i < lvIds.length; i++) { const id = lvIds[i]; if (!id) continue; if (i === lv && !has.has(id)) await this.dApi(`/guilds/${gid}/members/${did}/roles/${id}`, "PUT").catch(() => null); if (i !== lv && has.has(id)) await this.dApi(`/guilds/${gid}/members/${did}/roles/${id}`, "DELETE").catch(() => null); }
        if (gymId && here !== has.has(gymId)) await this.dApi(`/guilds/${gid}/members/${did}/roles/${gymId}`, here ? "PUT" : "DELETE").catch(() => null);
        cache[did] = key;
      } catch (e) {}
    }
    this.kset("rolecache", cache);
  }
  // ---------- annonces auto : anniversaires, rappel de 17 h, récap du mois ----------
  async v60Cron() {
    if (!this.env.DISCORD_TOKEN) return;
    const grp = this.dGroup(), p = new Date(parisTs(Date.now())), day = p.toISOString().slice(0, 10), hm = p.getUTCHours() * 60 + p.getUTCMinutes();
    try { await this.roleSync(false); } catch (e) {}
    // 🎂 anniversaires à 9 h
    if (hm >= 540 && hm < 555 && this.kget("bdaypost/" + grp) !== day) {
      this.kset("bdaypost/" + grp, day);
      for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) { try { const m = (JSON.parse(r.body).members || []).find(x => x && x.id === r.mid); if (m && m.bday === day.slice(5)) { await this.discordFeed(grp, `🎂 Joyeux anniversaire **${m.name}** ! Toute l'équipe te souhaite une grosse année de gains 💪🎉`); await this.pushGroup(grp, null, null, { text: `🎂 C'est l'anniversaire de ${m.name} aujourd'hui ! Souhaite-lui dans le tchat 🎉` }).catch(() => null); } } catch (e) {} }
    }
    // 🔥 17 h : « qui va à la salle ce soir ? » s'il n'y a pas déjà eu de sondage aujourd'hui
    if (hm >= 1020 && hm < 1035 && this.kget("chaudday/" + grp) !== day) {
      this.kset("chaudday/" + grp, day);
      const ch = await this.dChannel();
      await this.dApi(`/channels/${ch}/messages`, "POST", { embeds: [{ color: 0xC7F29A, title: "🔥 Qui va à la salle ce soir ?", description: "Personne n'a répondu pour l'instant." }], components: [{ type: 1, components: [{ type: 2, style: 3, label: "Oui 💪", custom_id: "chaud:yes" }, { type: 2, style: 4, label: "Non", custom_id: "chaud:no" }, { type: 2, style: 2, label: "Plus tard ⏰", custom_id: "chaud:later" }] }] }).catch(() => null);
    }
    // 🏆 tournoi : tirage, résultats du lundi, vainqueur
    try { await this.tourCron(day, hm); } catch (e) {}
    // 📅 dimanche 20 h : classement de la semaine
    if (p.getUTCDay() === 0 && hm >= 1200 && hm < 1215 && this.kget("sunpost/" + grp) !== day) {
      this.kset("sunpost/" + grp, day);
      const { people, logs } = this.dTeam(), wk0 = weekKey(), list = Object.values(people);
      const rows = list.map(x => { const ls = logs.filter(l => l.entries[x.id] && l.date >= wk0); return { x, n: new Set(ls.map(l => l.date)).size, pr: ls.reduce((a, l) => a + (((l.prs || {})[x.id] || []).length), 0) }; }).filter(r => r.n).sort((a, b) => b.n - a.n || b.pr - a.pr);
      const d0 = this.kjson("defi/" + grp), dl = d0 && d0.wk === wk0 ? `\n\n🏆 Défi « ${d0.t} » : ` + Object.entries(d0.prog || {}).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([m, v]) => `${v >= d0.goal ? "✅ " : ""}${(people[m] || {}).name || m} ${v}`).join(" · ") + ` (objectif ${d0.goal} ${d0.unit})` : "";
      const sp = Object.values(people).filter(p => p.steps && p.steps.wk === wk0 && p.steps.n > 0).sort((a, b) => b.steps.n - a.steps.n), stl = sp.length ? `\n👟 Le plus de pas : **${sp[0].name}** (${sp[0].steps.n.toLocaleString("fr-FR")})` : "";
      const wg = weekGameLine(people, wk0), gl = (wg.r.length ? `\n\n🕹️ Jeu de la semaine (${wg.n}) : 👑 **${wg.r[0].name}** avec ${wg.r[0].gw.v}${wg.r[1] ? ` · ${wg.r[1].name} ${wg.r[1].gw.v}` : ""}` : "") + stl;
      const { tl, tA, kA } = teamWeek(list, logs, wk0);
      const ch = await this.dChannel();
      if (rows.length || dl || gl || tA || kA) await this.dApi(`/channels/${ch}/messages`, "POST", { embeds: [{ color: 0xC7F29A, title: "📅 Le classement de la semaine", description: (rows.length ? rows.map((r, i) => `${["🥇", "🥈", "🥉"][i] || "▫️"} **${r.x.name}** : ${r.n} séance${r.n > 1 ? "s" : ""}${r.pr ? ` · ${r.pr} record${r.pr > 1 ? "s" : ""}` : ""}`).join("\n") : "Personne cette semaine… on se rattrape lundi !") + tl + dl + gl + "\n\nNouvelle semaine demain, bon courage à tous 💪" }] }).catch(() => null);
    }
    // ⚔️ fin des duels
    { const ds = this.kjson("duels/" + grp) || []; let ch = false;
      for (const x of ds) if (!x.done && Date.now() > x.end) { x.done = true; ch = true; const { people, logs } = this.dTeam(), s = id => new Set(logs.filter(l => l.entries[id] && l.date >= x.from).map(l => l.date)).size, a = s(x.a), b = s(x.b), na = (people[x.a] || {}).name || x.a, nb = (people[x.b] || {}).name || x.b;
        await this.discordFeed(grp, a === b ? `⚔️ Duel terminé : égalité entre **${na}** et **${nb}** (${a} – ${b}) 🤝` : `⚔️ Duel terminé : **${a > b ? na : nb}** gagne contre ${a > b ? nb : na} (${Math.max(a, b)} – ${Math.min(a, b)}) 🏆`).catch(() => null); }
      if (ch) this.kset("duels/" + grp, ds); }
    // 📊 1er du mois à 10 h : récap du mois dernier
    if (p.getUTCDate() === 1 && hm >= 600 && hm < 615 && this.kget("monthpost/" + grp) !== day) {
      this.kset("monthpost/" + grp, day);
      const mr = this.monthRecap(p);
      const ch = await this.dChannel();
      await this.dApi(`/channels/${ch}/messages`, "POST", { embeds: [{ color: 0x8B5CF6, title: mr.title, description: mr.description }] }).catch(() => null);
      await this.pushGroup(grp, null, null, { text: `📊 Ton bilan du mois est prêt dans l'appli (Suivi › Jours)` }).catch(() => null);
    }
  }
  monthRecap(p) {
    const prev = new Date(Date.UTC(p.getUTCFullYear(), p.getUTCMonth() - 1, 1)).toISOString().slice(0, 7), { people, logs } = this.dTeam(), list = Object.values(people);
    const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    const rows = list.map(x => { const ls = logs.filter(l => l.entries[x.id] && l.date.startsWith(prev)); return { x, n: new Set(ls.map(l => l.date)).size, pr: ls.reduce((a, l) => a + (((l.prs || {})[x.id] || []).length), 0), t: tonLogs(ls, x.id) / 1000 }; }).sort((a, b) => b.n - a.n || b.t - a.t);
    const tot = rows.reduce((a, r) => a + r.n, 0), tt = rows.reduce((a, r) => a + r.t, 0), pr = rows.reduce((a, r) => a + r.pr, 0);
    const nextM = p.toISOString().slice(0, 7) + "-01", prevM = prev + "-01", pp = new Date(Date.UTC(p.getUTCFullYear(), p.getUTCMonth() - 2, 1)).toISOString().slice(0, 7);
    const kmT = list.reduce((a, x) => a + kmOf(x, prevM, nextM), 0), kmTop = list.map(x => ({ x, k: kmOf(x, prevM, nextM) })).sort((a, b) => b.k - a.k)[0];
    const prog = rows.map(r => ({ r, d: r.n - new Set(logs.filter(l => l.entries[r.x.id] && l.date.startsWith(pp)).map(l => l.date)).size })).filter(o => o.d > 0).sort((a, b) => b.d - a.d)[0];
    const extra = (kmT > 0 ? `\n🏃 **${Math.round(kmT)} km** de cardio${kmTop && kmTop.k > 0 ? ` (le plus : **${kmTop.x.name}**, ${Math.round(kmTop.k)} km)` : ""}` : "") + (prog ? `\n📈 Plus gros progrès : **${prog.r.x.name}** (+${prog.d} séance${prog.d > 1 ? "s" : ""} par rapport à ${MOIS[+pp.slice(5) - 1]})` : "");
    return { title: `📊 Le mois de ${MOIS[+prev.slice(5) - 1]}`, description: `**${tot}** séances · **${tt.toFixed(1).replace(".", ",")} t** soulevées · **${pr}** records${extra}\n\n` + rows.map((r, i) => `${["🥇", "🥈", "🥉"][i] && r.n ? ["🥇", "🥈", "🥉"][i] : "▫️"} **${r.x.name}** : ${r.n} séance${r.n > 1 ? "s" : ""}${r.pr ? ` · ${r.pr} record${r.pr > 1 ? "s" : ""}` : ""}`).join("\n") + (rows[0] && rows[0].n ? `\n\n👑 MVP du mois : **${rows[0].x.name}**` : "") };
  }
  tourState(grp) {
    const P = new Date(parisTs(Date.now())), day = P.toISOString().slice(0, 10), hm = P.getUTCHours() * 60 + P.getUTCMinutes(), { people, logs } = this.dTeam(grp);
    const k = "tour/" + grp, raw = this.kget(k), st = tourStep(raw ? JSON.parse(raw) : null, people, logs, day, hm); if (!st) return { none: 1 };
    const out = JSON.stringify(st); if (out !== raw && !st.wait) this.kset(k, out);
    if (st.wait) return { wait: 1, start: st.start, hist: st.hist };
    const r = st.rounds[st.rounds.length - 1], live = {};
    if (!r.done) for (const m of r.m) for (const id of [m.a, m.b]) if (id && people[id]) live[id] = tourPts(people[id], logs, r.from, r.to);
    return { n: st.n, name: tourName(st.n), start: st.start, next: dayAdd(st.start, 28), size: st.size, seeds: st.seeds, rounds: st.rounds.map(x => ({ from: x.from, to: x.to, done: x.done || 0, name: tourRound(x.m.length), m: x.m })), champ: st.champ, live, hist: st.hist };
  }
  async tourCron(day, hm) {
    if (hm < 540 || hm >= 1260) return;   // jamais la nuit
    const grp = this.dGroup(); this.tourState(grp); const st = this.kjson("tour/" + grp); if (!st || st.wait) return;
    const id = `${st.n}-${st.champ ? "fin" : st.rounds.length}`, k = "tourpost/" + grp; if (this.kget(k) === id) return; this.kset(k, id);
    const t = tourText(st, this.dTeam(grp).people), ch = await this.dChannel();
    await this.dApi(`/channels/${ch}/messages`, "POST", { embeds: [{ color: 0xF5C542, title: t.title, description: t.description }] });
  }
  async feedReacts() {
    const c = this.kjson("discord/rxcache");
    if (c && Date.now() - c.at < 60000) return c;
    if (!this.env.DISCORD_TOKEN) return { items: [] };
    let bot = this.kget("discord/botid");
    if (!bot) { bot = (await this.dApi("/users/@me")).id; this.kset("discord/botid", bot); }
    const ch = await this.dChannel(), msgs = await this.dApi(`/channels/${ch}/messages?limit=50`);
    const items = msgs.filter(m => m.author && m.author.id === bot && m.content && m.reactions && m.reactions.length)
      .map(m => ({ t: m.content, ts: Date.parse(m.timestamp), r: m.reactions.map(x => ({ e: x.emoji.id ? ":" + x.emoji.name + ":" : x.emoji.name, n: x.count })) }));
    const out = { at: Date.now(), items };
    this.kset("discord/rxcache", out);
    return out;
  }
  async recapRun(force) {
    const grp = this.dGroup(), wk = weekKey(), { people, logs } = this.dTeam(), list = Object.values(people);
    const prev = this.kjson("recap/" + grp);
    if (prev && prev.wk === wk && !force) return prev;
    const rows = list.map(p => { const ls = logs.filter(l => l.date >= wk && l.entries[p.id]); let t = 0; for (const l of ls) for (const sets of Object.values(l.entries[p.id] || {})) if (Array.isArray(sets)) for (const x of sets) t += (+x.kg || 0) * (+x.reps || 0); return { id: p.id, name: p.name, n: new Set(ls.map(l => l.date)).size, pr: ls.reduce((a, l) => a + (((l.prs || {})[p.id] || []).length), 0), t: Math.round(t) }; })
      .sort((a, b) => b.n - a.n || b.pr - a.pr || b.t - a.t);
    const d = this.kjson("defi/" + grp), defi = d && d.wk === wk ? { t: d.t, goal: d.goal, unit: d.unit, done: list.filter(p => ((d.prog || {})[p.id] || 0) >= d.goal).map(p => p.name), top: Object.entries(d.prog || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ name: (people[id] || {}).name || id, n })) } : null;
    const tot = rows.reduce((a, r) => a + r.n, 0), recap = { wk, at: Date.now(), rows, defi, tot };
    this.kset("recap/" + grp, recap);
    // Discord : le classement complet part déjà le dimanche à 20 h (v60Cron), pas besoin d'un 2e message
    return recap;
  }
  dTeam(g) {
    const grp = g || this.dGroup(), people = {}, logs = [];
    for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) {
      let p; try { p = JSON.parse(r.body); } catch (e) { continue; }
      const me = (p.members || []).find(m => m && m.id === r.mid);
      people[r.mid] = { id: r.mid, name: me && me.name || r.mid, color: me && me.color, gym: p.gym || null, avail: me && me.avail || null, pre: +(me && me.pre) || 0, gb: me && me.gb || null, gw: me && me.gw || null, steps: me && me.stepsWk || null, cardio: me && Array.isArray(me.cardio) ? me.cardio.slice(-120) : [], runs: Array.isArray(p.runs) ? p.runs.slice(-120) : [] };
      for (const l of p.logs || []) if (l && l.date && l.entries) logs.push(l);
    }
    const seen = new Set(), uniq = logs.filter(l => { const k = (l.id || "") + l.date + Object.keys(l.entries).sort().join(); if (seen.has(k)) return false; seen.add(k); return true; });
    return { people, logs: uniq };
  }
  dAnswer(cmd, opt) {
    const C = 0xC7F29A, now = Date.now(), { people, logs } = this.dTeam(), list = Object.values(people);
    const wk = weekKey(), inWeek = l => l.date >= wk;
    if (cmd === "code") return { embeds: [{ color: C, title: "🔑 Code du groupe", description: `**${this.dGroup()}**\n\nNouveau ? Dans l'appli : « Je suis nouveau » › « Rejoindre un groupe avec son code ». Med valide ta demande.\n[Ouvrir l'appli](${SITE}) · [APK Android](${SITE}OnFaitQuoi.apk)` }] };
    if (cmd === "appli") return { embeds: [{ color: C, title: "📲 On fait quoi ? · Passione", description: `[Ouvrir l'appli](${SITE})\n\niPhone : ouvre le lien dans Safari › Partager › Sur l'écran d'accueil.\nAndroid : [installer l'appli](${SITE}OnFaitQuoi.apk).`, url: SITE }] };
    if (cmd === "salle") {
      const here = list.filter(p => p.gym && p.gym.at > now - 3 * 36e5 && !(p.gym.out > p.gym.at)).sort((a, b) => a.gym.at - b.gym.at);
      const t = ts => new Date(ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
      const today = new Date(parisTs(now)).toISOString().slice(0, 10), av = v => list.filter(p => p.avail && p.avail.day === today && p.avail.v === v).map(p => p.name);
      const fields = [["yes", "🟢 Dispo ce soir"], ["maybe", "🟡 Peut-être"], ["no", "🔴 Pas ce soir"]].map(([v, n]) => ({ name: n, value: av(v).join(", ") || "—", inline: true })).filter(f => f.value !== "—");
      return { embeds: [{ color: C, title: "📍 À la salle en ce moment", description: here.length ? here.map(p => `• **${p.name}** depuis ${t(p.gym.at)}`).join("\n") : "Personne pour l'instant. Qui est chaud ? 💪", fields }] };
    }
    if (cmd === "defi") {
      const d = this.kjson("defi/" + this.dGroup());
      if (!d || d.wk !== wk) return { embeds: [{ color: C, title: "🏆 Défi de la semaine", description: "Pas encore de défi cette semaine. Lancez-en un dans l'appli (onglet Séance) !" }] };
      const rows = list.map(p => ({ p, n: (d.prog || {})[p.id] || 0 })).sort((a, b) => b.n - a.n);
      const bar = n => { const f = Math.round(Math.min(1, n / d.goal) * 10); return "▰".repeat(f) + "▱".repeat(10 - f); };
      return { embeds: [{ color: C, title: `🏆 ${d.t}`, description: `Objectif : **${d.goal} ${d.unit}** chacun avant dimanche\n\n` + rows.map((x, i) => `${x.n >= d.goal ? "✅" : ["🥇", "🥈", "🥉"][i] && x.n ? ["🥇", "🥈", "🥉"][i] : "▫️"} **${x.p.name}** ${bar(x.n)} ${x.n}/${d.goal}`).join("\n") }] };
    }
    if (cmd === "semaine") {
      const rows = list.map(p => { const ls = logs.filter(l => inWeek(l) && l.entries[p.id]); return { p, n: new Set(ls.map(l => l.date)).size, pr: ls.reduce((a, l) => a + (((l.prs || {})[p.id] || []).length), 0) }; }).sort((a, b) => b.n - a.n || b.pr - a.pr);
      return { embeds: [{ color: C, title: "📅 La semaine de l'équipe", description: rows.map((x, i) => `${["🥇", "🥈", "🥉"][i] && x.n ? ["🥇", "🥈", "🥉"][i] : "▫️"} **${x.p.name}** : ${x.n} séance${x.n > 1 ? "s" : ""}${x.pr ? ` · ${x.pr} record${x.pr > 1 ? "s" : ""} 🔥` : ""}`).join("\n") || "Personne n'a encore de séance.", footer: { text: "Depuis lundi" } }] };
    }
    if (cmd === "profil") {
      const q = norm(String(opt("membre") || "")), p = list.find(x => norm(x.name) === q) || list.find(x => norm(x.name).startsWith(q));
      if (!p) return { content: `Je ne connais personne qui s'appelle « ${opt("membre")} » dans le groupe. Membres : ${list.map(x => x.name).join(", ")}.`, flags: 64 };
      const mine = logs.filter(l => l.entries[p.id]), month = new Date(parisTs(now)).toISOString().slice(0, 7);
      const last = mine.slice().sort((a, b) => b.date.localeCompare(a.date))[0], prs = mine.reduce((a, l) => a + (((l.prs || {})[p.id] || []).length), 0);
      return { embeds: [{ color: p.color ? parseInt(String(p.color).replace("#", ""), 16) || C : C, title: `💪 ${p.name}`, fields: [
        { name: "Cette semaine", value: `${new Set(mine.filter(inWeek).map(l => l.date)).size} séance(s)`, inline: true },
        { name: "Ce mois-ci", value: `${new Set(mine.filter(l => l.date.startsWith(month)).map(l => l.date)).size} séance(s)`, inline: true },
        { name: "Records battus", value: String(prs), inline: true },
        { name: "Depuis le début", value: `${new Set(mine.map(l => l.date)).size + (p.pre || 0)} séances (avec celles d'avant l'appli)`, inline: false },
        { name: "Dernière séance", value: last ? `${last.name || "Séance"} · ${last.date.split("-").reverse().slice(0, 2).join("/")}` : "aucune", inline: false }] }] };
    }
    if (cmd === "disques") {
      const kg = +opt("charge") || 0, bar = +opt("barre") || 20, P = [25, 20, 15, 10, 5, 2.5, 1.25];
      let side = (kg - bar) / 2; if (side < 0) return { content: `La barre seule fait déjà ${bar} kg.`, flags: 64 };
      const out = []; for (const x of P) while (side >= x - 1e-9) { out.push(x); side = Math.round((side - x) * 100) / 100; }
      const f = n => String(n).replace(".", ",");
      return { embeds: [{ color: C, title: `🏋️ ${f(kg)} kg sur une barre de ${f(bar)} kg`, description: `De chaque côté : **${out.length ? out.map(f).join(" + ") + " kg" : "rien, barre seule"}**${side > 0.001 ? `\nIl manque ${f(side * 2)} kg pour tomber juste.` : ""}` }] };
    }
    return { content: "Commande inconnue", flags: 64 };
  }

  // ---------- ❤️ Santé : Apple Santé (Raccourcis), Health Connect (HC Webhook), saisie libre ----------
  async healthApi(req, grp, mid, url) {
    if (!grp || !ID.test(grp) || !mid || !ID.test(mid)) return json({ error: "bad id" }, 400);
    const kk = `health/${grp}/${mid}`, tk = `healthtok/${grp}/${mid}`;
    const k = req.headers.get("x-ofq-key") || "", r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    const keyOk = !!(r && r.kh && k.length >= 20 && r.kh === await sha(k));
    const t = url.searchParams.get("t") || req.headers.get("x-ofq-health") || "", tokOk = t.length >= 16 && this.kget(tk) === await sha("hl:" + t);
    if (req.method === "GET") { if (!keyOk) return json({ error: "locked" }, 403); return json(Object.assign({ linked: !!this.kget(tk) }, this.kjson(kk) || { days: {} })); }
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const raw = await req.text(), hlog = (reason, extra) => { try { const L = (this.kjson(`healthlog/${grp}/${mid}`) || []).slice(-14); L.push(Object.assign({ at: Date.now(), reason, bytes: raw.length, ct: (req.headers.get("content-type") || "").slice(0, 40), ua: (req.headers.get("user-agent") || "").slice(0, 60), tok: tokOk, key: keyOk }, extra || {})); this.kset(`healthlog/${grp}/${mid}`, L); } catch (e) {} };
    let b; try { b = JSON.parse(raw || "{}"); } catch (e) { hlog("json invalide", { head: raw.slice(0, 80).replace(/[0-9]/g, "#") }); return json({ error: "json" }, 400); }
    if (b && b.settoken !== undefined) {
      if (!keyOk) return json({ error: "locked" }, 403);
      if (!b.settoken) { this.kdel(tk); return json({ ok: true, linked: false }); }
      if (String(b.settoken).length < 16) return json({ error: "bad" }, 400);
      this.kset(tk, await sha("hl:" + b.settoken)); return json({ ok: true, linked: true });
    }
    if (!tokOk && !keyOk) { hlog(t ? "mauvaise clé" : "pas de clé", { keys: Object.keys(b || {}).slice(0, 12) }); return json({ error: "locked" }, 403); }
    const H = this.kjson(kk) || { days: {} }, day = ts => new Date(parisTs(ts)).toISOString().slice(0, 10);
    const num = v => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : null; };
    const put = (d, f, v, mode) => { if (v == null || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return; const o = H.days[d] = H.days[d] || {}; o[f] = mode === "add" ? Math.round(((o[f] || 0) + v) * 10) / 10 : mode === "max" ? Math.max(o[f] || 0, v) : v; };
    const tsOf = x => Date.parse(x) || Date.now();
    let n = 0;
    // format « appli Android » : totaux par jour lus directement dans Santé Connect (déjà dédoublonnés)
    if (Array.isArray(b.daily)) {
      for (const x of b.daily.slice(-14)) { const d = String((x && x.date) || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
        const st = num(x.steps), w = num(x.weight), sl = num(x.sleep), rh = num(x.rhr), kc = num(x.kcal);
        if (st != null && st >= 0 && st < 200000) { put(d, "steps", Math.round(st)); n++; }
        if (w != null && w > 20 && w < 400) { put(d, "weight", Math.round(w * 10) / 10); n++; }
        if (sl != null && sl > 0 && sl < 24) { put(d, "sleep", Math.round(sl * 10) / 10); n++; }
        if (rh != null && rh > 25 && rh < 200) { put(d, "rhr", Math.round(rh)); n++; }
        if (kc != null && kc >= 0 && kc < 20000) { put(d, "kcal", Math.round(kc)); n++; } }
      for (const x of (Array.isArray(b.exercise) ? b.exercise : []).slice(-30)) { if (!x || !x.start_time) continue; const d = day(tsOf(x.start_time)), o = H.days[d] = H.days[d] || {}; o.ex = (o.ex || []).filter(e => e.s !== x.start_time).concat([{ s: x.start_time, t: String(x.type || "").slice(0, 40), min: Math.round((num(x.duration_seconds) || 0) / 60), km: x.distance_meters ? Math.round(num(x.distance_meters) / 100) / 10 : undefined }]).slice(-6); n++; }
    } else
    // format « Health Connect » (HC Webhook) : des listes d'échantillons
    if (Array.isArray(b.steps) || Array.isArray(b.weight) || Array.isArray(b.sleep) || Array.isArray(b.heart_rate) || Array.isArray(b.resting_heart_rate) || Array.isArray(b.active_calories) || Array.isArray(b.exercise)) {
      const stepDay = {}; for (const x of b.steps || []) { const d = day(tsOf(x.end_time || x.start_time) - 1000); stepDay[d] = (stepDay[d] || 0) + (num(x.count) || 0); }
      for (const [d, v] of Object.entries(stepDay)) { put(d, "steps", Math.round(v), "max"); n++; }
      for (const x of b.weight || []) { const v = num(x.kilograms); if (v > 20 && v < 400) { put(day(tsOf(x.time)), "weight", Math.round(v * 10) / 10); n++; } }
      for (const x of b.sleep || []) { const v = num(x.duration_seconds); if (v > 0) { put(day(tsOf(x.session_end_time || x.end_time)), "sleep", Math.round(v / 360) / 10, "max"); n++; } }
      for (const x of b.resting_heart_rate || []) { const v = num(x.bpm); if (v > 25 && v < 200) { put(day(tsOf(x.time)), "rhr", Math.round(v)); n++; } }
      const kc = {}; for (const x of b.active_calories || []) { const d = day(tsOf(x.end_time || x.start_time) - 1000); kc[d] = (kc[d] || 0) + (num(x.calories) || 0); }
      for (const [d, v] of Object.entries(kc)) { put(d, "kcal", Math.round(v), "max"); n++; }
      for (const x of (b.exercise || []).slice(-30)) { const d = day(tsOf(x.start_time)), o = H.days[d] = H.days[d] || {}; o.ex = (o.ex || []).filter(e => e.s !== x.start_time).concat([{ s: x.start_time, t: String(x.type || "").slice(0, 40), min: Math.round((num(x.duration_seconds) || 0) / 60), km: x.distance_meters ? Math.round(num(x.distance_meters) / 100) / 10 : undefined }]).slice(-6); n++; }
      if (Array.isArray(b.heart_rate) && b.heart_rate.length) { const hs = b.heart_rate.map(x => num(x.bpm)).filter(v => v > 25 && v < 230); if (hs.length) { const d = day(tsOf(b.heart_rate[b.heart_rate.length - 1].time)); put(d, "hrmax", Math.max(...hs), "max"); n++; } }
    } else {
      // format simple (Raccourci iPhone ou saisie) : { steps, weight, sleep, rhr, kcal, date }
      const d = /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") ? b.date : day(Date.now());
      const st = num(b.steps), w = num(b.weight), sl = num(b.sleep), rh = num(b.rhr), kc = num(b.kcal);
      if (st != null && st >= 0 && st < 200000) { put(d, "steps", Math.round(st)); n++; }
      if (w != null && w > 20 && w < 400) { put(d, "weight", Math.round(w * 10) / 10); n++; }
      if (sl != null && sl > 0 && sl < 24 * 60) { put(d, "sleep", Math.round((sl > 24 ? sl / 60 : sl) * 10) / 10); n++; }
      if (rh != null && rh > 25 && rh < 200) { put(d, "rhr", Math.round(rh)); n++; }
      if (kc != null && kc >= 0 && kc < 20000) { put(d, "kcal", Math.round(kc)); n++; }
    }
    const keep = Object.keys(H.days).sort().slice(-90); H.days = Object.fromEntries(keep.map(d => [d, H.days[d]])); H.at = Date.now(); H.src = tokOk ? (Array.isArray(b.daily) ? "android-app" : Array.isArray(b.steps) || Array.isArray(b.weight) ? "android" : "iphone") : "app";
    this.kset(kk, H); hlog("ok", { saved: n, keys: Object.keys(b || {}).slice(0, 12), arr: Object.fromEntries(Object.entries(b || {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])) });
    return json({ ok: true, saved: n, message: n ? `✅ ${n} donnée${n > 1 ? "s" : ""} reçue${n > 1 ? "s" : ""} par On fait quoi ?` : "Rien de reconnu dans l'envoi" });
  }
  // ---------- 📅 Agenda : abonnement iCal (Google, Apple, Outlook) ----------
  async icsApi(req, grp, mid, url) {
    if (!grp || !ID.test(grp) || !mid || !/^[A-Za-z0-9_-]+(\.ics)?$/.test(mid)) return new Response("bad", { status: 400 });
    mid = mid.replace(/\.ics$/, "");
    const t = url.searchParams.get("t") || "";
    if (t.length < 16 || this.kget(`icstok/${grp}/${mid}`) !== await sha("ics:" + t)) return new Response("Lien d'agenda invalide : recrée-le dans l'appli (Moi › Connexions).", { status: 403 });
    const esc = v => String(v || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
    const dt = ts => new Date(ts).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const dd = d => d.replace(/-/g, ""), next = d => new Date(Date.parse(d + "T12:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
    const ev = [], stamp = dt(Date.now());
    const add = (uid, a) => ev.push(["BEGIN:VEVENT", `UID:${uid}@onfaitquoi`, `DTSTAMP:${stamp}`].concat(a).concat(["END:VEVENT"]).join("\r\n"));
    // mes séances des 60 derniers jours + séances des potes
    const people = {}, logs = [];
    for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) { try { const j = JSON.parse(r.body), m = (j.members || []).find(x => x && x.id === r.mid); if (m) people[r.mid] = m; for (const l of j.logs || []) if (l && l.entries && l.entries[r.mid] && l.date) logs.push([r.mid, l]); } catch (e) {} }
    const since = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10), seen = new Set();
    for (const [m, l] of logs) { if (l.date < since || seen.has(m + l.date)) continue; seen.add(m + l.date);
      const nm = (people[m] || {}).name || m, mine = m === mid, n = Object.keys(l.entries[m] || {}).length;
      if (!mine && !url.searchParams.get("potes")) continue;
      add(`s-${m}-${l.date}`, [`DTSTART;VALUE=DATE:${dd(l.date)}`, `DTEND;VALUE=DATE:${next(l.date)}`, `SUMMARY:${esc((mine ? "💪 " : "🏋️ " + nm + " : ") + (l.name || "Séance") + (n ? ` (${n} exos)` : ""))}`, "TRANSP:TRANSPARENT"]); }
    // anniversaires du groupe
    for (const [m, p] of Object.entries(people)) { if (!p.bday || !/^\d{2}-\d{2}$/.test(p.bday)) continue; const y = new Date().getUTCFullYear(), d = `${y}${p.bday.replace("-", "")}`;
      add(`b-${m}`, [`DTSTART;VALUE=DATE:${d}`, `RRULE:FREQ=YEARLY`, `SUMMARY:${esc("🎂 Anniversaire de " + p.name)}`, "TRANSP:TRANSPARENT"]); }
    // défi en cours : date de fin
    const df = this.kjson("defi/" + grp); if (df && df.wk) { const end = new Date(Date.parse(df.wk + "T12:00:00Z") + 6 * 864e5).toISOString().slice(0, 10); add(`d-${df.wk}`, [`DTSTART;VALUE=DATE:${dd(end)}`, `DTEND;VALUE=DATE:${next(end)}`, `SUMMARY:${esc("🏆 Fin du défi : " + df.t)}`, "TRANSP:TRANSPARENT"]); }
    // créneaux annoncés « j'y vais » (sorties prévues)
    // « Qui va à la salle ? » : les créneaux prévus par chacun (heure de Paris)
    const today0 = new Date(parisTs(Date.now())).toISOString().slice(0, 10);
    for (const [m, p] of Object.entries(people)) for (const [d, h] of Object.entries(p.plan || {})) { if (d < today0 || !/^\d{1,2}:\d{2}$/.test(String(h))) continue; const [hh, mm] = String(h).split(":"), st = `${dd(d)}T${hh.padStart(2, "0")}${mm}00`, en = `${dd(d)}T${String(Math.min(23, +hh + 1)).padStart(2, "0")}${mm}00`;
      add(`p-${m}-${d}`, [`DTSTART;TZID=Europe/Paris:${st}`, `DTEND;TZID=Europe/Paris:${en}`, `SUMMARY:${esc((m === mid ? "📍 Salle" : "📍 " + p.name + " va à la salle"))}`]); }
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//On fait quoi//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:On fait quoi ? 💪", "X-WR-TIMEZONE:Europe/Paris", "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"].concat(ev).concat(["END:VCALENDAR"]).join("\r\n");
    return new Response(body, { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "max-age=1800", "access-control-allow-origin": "*" } });
  }
  async icsTok(req, grp, mid) {
    const au = await this.authed(grp, mid, req); if (au) return json({ error: au }, 403);
    const t = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, "0")).join("");
    this.kset(`icstok/${grp}/${mid}`, await sha("ics:" + t)); return json({ t });
  }
  // ---------- 👑 panneau du chef (dans l'appli, sans jeton admin) ----------
  async chefApi(req, grp, mid) {
    if (!grp || !ID.test(grp) || !mid || !ID.test(mid) || req.method !== "POST") return json({ error: "bad" }, 400);
    const au = await this.authed(grp, mid, req); if (au) return json({ error: au }, 403);
    if (!this.isLeader(grp, mid)) return json({ error: "chef" }, 403);
    let b; try { b = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    const people = {}, logs = [];
    for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) { try { const j = JSON.parse(r.body), m = (j.members || []).find(x => x && x.id === r.mid); if (m) people[r.mid] = { name: m.name, pre: m.pre || 0 }; for (const l of j.logs || []) if (l && l.entries && l.entries[r.mid]) logs.push([r.mid, l.date]); } catch (e) {} }
    const appN = id => new Set(logs.filter(x => x[0] === id).map(x => x[1])).size;
    if (b.do === "status") {
      const links = {}, old = new Set(grp === this.dGroup() ? Object.values(this.dLinks()) : []); for (const r of this.all("SELECT k, v FROM kv WHERE k LIKE ?", `dlink/${grp}/%`)) { try { links[r.k.split("/")[2]] = JSON.parse(r.v).name; } catch (e) {} }
      return json({ people: Object.fromEntries(Object.entries(people).map(([id, p]) => [id, { name: p.name, pre: p.pre, app: appN(id), discord: links[id] || (old.has(id) ? "relié (ancien lien)" : null) }])), discord: grp === this.dGroup() });
    }
    if (b.do === "setpre") {
      const who = String(b.mid || ""), tot = Math.round(+b.total); if (!people[who] || !(tot >= 0) || tot > 5000) return json({ error: "bad" }, 400);
      const pre = Math.max(0, tot - appN(who));
      this.bkEdit(grp, who, x => { const m = (x.members || []).find(y => y && y.id === who); if (m) { m.pre = pre; m.upd = Date.now(); } });
      return json({ ok: true, pre, app: appN(who) });
    }
    if (b.do === "defizero") {
      const who = String(b.mid || ""), id = String(b.id || "d0"), d = this.kjson("defi/" + grp), xs = this.kjson("defis/" + grp);
      const x = [d].concat((xs && xs.list) || []).find(y => y && (y.id || "d0") === id); if (!x || !x.prog || !(who in x.prog)) return json({ error: "none" }, 404);
      const was = x.prog[who]; x.prog[who] = 0; x.hist = (x.hist || []).concat([{ mid: who, n: -was, at: Date.now(), ok: "remis à zéro par le chef" }]).slice(-200);
      if (d) this.kset("defi/" + grp, d); if (xs) this.kset("defis/" + grp, xs);
      return json({ ok: true, was });
    }
    if (b.do === "befit") {
      const day = new Date(parisTs(Date.now())).toISOString().slice(0, 10), plan = this.kjson("befitplan/" + grp) || {};
      const cur = this.kjson("befit/" + grp); if (cur && Date.now() - cur.at < 30 * 6e4) return json({ error: "deja" }, 409);
      this.kset("befitplan/" + grp, Object.assign(plan, { day, done: true })); this.kset("befit/" + grp, { day, at: Date.now() });
      await this.pushGroup(grp, null, null, { text: "📸 BeFit lancé par le chef ! 5 minutes pour montrer ce que tu fais" }).catch(() => null);
      if (grp === this.dGroup()) await this.discordFeed(grp, "📸 **BeFit surprise lancé par le chef !** 5 minutes pour poster votre photo dans l'appli 😄").catch(() => null);
      return json({ ok: true });
    }
    if (b.do === "say") {
      if (grp !== this.dGroup()) return json({ error: "discord" }, 400);
      const t = String(b.t || "").trim().slice(0, 1800); if (!t) return json({ error: "t" }, 400);
      const ch = await this.dChannel(); await this.dApi(`/channels/${ch}/messages`, "POST", { content: (b.everyone ? "@everyone " : "") + t, allowed_mentions: { parse: b.everyone ? ["everyone"] : [] } });
      return json({ ok: true });
    }
    return json({ error: "do" }, 400);
  }
  // ---------- ⏰ créneaux « Qui va à la salle ? » : rappel 45 min avant + prévenir les potes ----------
  async planCron() {
    const P = new Date(parisTs(Date.now())), day = P.toISOString().slice(0, 10), hm = P.getUTCHours() * 60 + P.getUTCMinutes();
    for (const g of this.all("SELECT DISTINCT grp FROM backups")) {
      const grp = g.grp, people = {};
      for (const r of this.all("SELECT mid, body FROM backups WHERE grp = ?", grp)) { try { const j = JSON.parse(r.body), m = (j.members || []).find(x => x && x.id === r.mid); if (m && m.plan && m.plan[day]) people[r.mid] = m; } catch (e) {} }
      for (const [mid, m] of Object.entries(people)) {
        const t = String(m.plan[day]); if (!/^\d{1,2}:\d{2}$/.test(t)) continue;
        const [h, mn] = t.split(":").map(Number), at = h * 60 + mn, k = `planping/${grp}/${mid}/${day}`;
        if (hm < at - 50 || hm > at - 20 || this.kget(k)) continue;
        this.kset(k, "1");
        await this.pushGroup(grp, null, [mid], { text: `⏰ Ta séance est prévue à ${t} : prépare ton sac 💪` }).catch(() => null);
        const others = Object.keys(people).filter(x => x !== mid && people[x].plan[day] === t);
        await this.pushGroup(grp, mid, null, { text: others.length ? `📍 ${m.name} et ${others.map(x => people[x].name).join(", ")} seront à la salle à ${t} : tu viens ?` : `📍 ${m.name} sera à la salle à ${t} : tu viens ?` }).catch(() => null);
        others.forEach(x => this.kset(`planping/${grp}/${x}/${day}`, "1"));
      }
    }
  }
  // ---------- 📸 BeFit : une heure surprise par jour, 5 min pour poster sa photo ----------
  async befitCron() {
    const grp = this.dGroup(), p = new Date(parisTs(Date.now())), day = p.toISOString().slice(0, 10), hm = p.getUTCHours() * 60 + p.getUTCMinutes();
    let plan = this.kjson("befitplan/" + grp);
    if (!plan || plan.day !== day) { plan = { day, hm: 11 * 60 + 15 * Math.floor(Math.random() * 40), done: false }; this.kset("befitplan/" + grp, plan); }
    if (plan.done || hm < plan.hm || hm > plan.hm + 40) return;
    plan.done = true; this.kset("befitplan/" + grp, plan); this.kset("befit/" + grp, { day, at: Date.now() });
    await this.pushGroup(grp, null, null, { text: "📸 C'est l'heure du BeFit ! 5 minutes pour montrer ce que tu fais, sans filtre" }).catch(() => null);
    await this.discordFeed(grp, "📸 **C'est l'heure du BeFit !** Vous avez 5 minutes pour poster votre photo dans l'appli (Équipe, en haut). Pas de pose, pas de filtre 😄").catch(() => null);
  }
  // ---------- 📸 stories : photos et vidéos qui restent 24 h ----------
  async storyApi(req, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    const kk = "story/" + grp, now = Date.now();
    let list = (this.kjson(kk) || []).filter(x => now - x.at < 864e5);
    const bf = this.kjson("befit/" + grp), pd = new Date(parisTs(now)).toISOString().slice(0, 10), bfo = bf && bf.day === pd ? bf : null;
    const k = req.headers.get("x-ofq-key") || "", r = mid ? this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid) : null;
    const ok = !!(r && r.kh && k.length >= 20 && r.kh === await sha(k));
    if (req.method === "GET") return json(ok ? { list, befit: bfo } : { list: [], befit: bfo, locked: true });
    if (req.method !== "POST" || !mid) return json({ error: "method" }, 405);
    if (!ok) return json({ error: "locked" }, 403);
    let b; try { b = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    if (b.add) {
      const a = b.add; if (!MED.test(a.media || "") || !/^(image|video)$/.test(a.kind || "")) return json({ error: "bad" }, 400);
      if (list.filter(x => x.mid === mid).length >= 10) return json({ error: "full" }, 409);
      list.push({ id: now.toString(36) + Math.random().toString(36).slice(2, 6), mid, media: a.media, kind: a.kind, cap: String(a.cap || "").slice(0, 120), w: +a.w || 0, h: +a.h || 0, at: now, views: [], rx: {}, befit: a.befit && bfo ? (now - bfo.at < 6 * 6e4 ? "ontime" : "late") : undefined });
      this.ctx.waitUntil(this.pushGroup(grp, mid, null, { text: `📸 ${this.nameOf(grp, mid)} a posté une story` }).catch(() => null));
    } else if (b.view) { const x = list.find(y => y.id === b.view); if (x && x.mid !== mid && !x.views.includes(mid)) x.views.push(mid); }
    else if (b.rx) { const x = list.find(y => y.id === b.rx.id); if (x && x.mid !== mid) { x.rx[mid] = String(b.rx.e || "💪").slice(0, 8); this.ctx.waitUntil(this.pushGroup(grp, null, [x.mid], { text: `${this.nameOf(grp, mid)} a réagi ${x.rx[mid]} à ta story` }).catch(() => null)); } }
    else if (b.del) { const x = list.find(y => y.id === b.del); if (!x || (x.mid !== mid && !this.isLeader(grp, mid))) return json({ error: "not yours" }, 403); list = list.filter(y => y !== x); }
    else return json({ error: "bad" }, 400);
    this.kset(kk, list);
    return json({ list, befit: bfo });
  }
  // ---------- défi : ajouts plafonnés, gros ajouts validés par le groupe, historique ----------
  defiAddCore(grp, mid, x, add, proof) {
    const n = Math.round(+add || 0); if (!n) return { error: "bad" };
    if (n > DEFI_CAP) return { error: "cap" };
    if (n < -10000) return { error: "bad" };
    x.prog = x.prog || {}; x.hist = x.hist || []; x.pend = x.pend || [];
    const pf = typeof proof === "string" && MED.test(proof) ? proof : undefined;
    if (n > DEFI_CHECK) {
      const pid = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      x.pend.push({ pid, mid, n, at: Date.now(), proof: pf, yes: [], no: [] }); x.pend = x.pend.slice(-30);
      this.ctx.waitUntil(this.discordFeed(grp, `⏳ ${this.nameOf(grp, mid)} veut ajouter **${n} ${x.unit}** au défi « ${x.t} »${pf ? " (avec vidéo 🎥)" : ""}. Un pote doit valider dans l'appli (Équipe › Défi).`).catch(() => null));
      this.ctx.waitUntil(this.pushGroup(grp, mid, null, { text: `⏳ ${this.nameOf(grp, mid)} ajoute ${n} ${x.unit} au défi : à toi de valider ✅ ou refuser ❌` }).catch(() => null));
      return { st: "pend", n };
    }
    this.defiApply(grp, x, mid, n, pf);
    return { st: "ok", n };
  }
  defiApply(grp, x, mid, n, proof) {
    const before = x.prog[mid] || 0;
    x.prog[mid] = Math.max(0, before + n);
    x.hist = (x.hist || []).concat([{ mid, n, at: Date.now(), proof }]).slice(-200);
    if (x.team) { const tot = Object.values(x.prog).reduce((a, b) => a + b, 0); if (tot >= x.goal && tot - n < x.goal) this.ctx.waitUntil(this.discordFeed(grp, `🎉 Défi d'équipe réussi : « ${x.t} » (${tot} ${x.unit}) ! Bravo à tous`).catch(() => null)); }
    else if (before < x.goal && x.prog[mid] >= x.goal) this.ctx.waitUntil(this.discordFeed(grp, `✅ ${this.nameOf(grp, mid)} a réussi le défi « ${x.t} » !`).catch(() => null));
  }
  defiVote(grp, mid, x, pid, ok) {
    const q = (x.pend || []).find(y => y.pid === pid); if (!q) return { error: "none" };
    if (q.mid === mid) return { error: "self" };
    q.yes = q.yes.filter(v => v !== mid); q.no = q.no.filter(v => v !== mid); (ok ? q.yes : q.no).push(mid);
    const chef = this.isLeader(grp, mid);
    if (q.yes.length >= 1 && !(q.no.length >= 1 && !ok)) { x.pend = x.pend.filter(y => y !== q); this.defiApply(grp, x, q.mid, q.n, q.proof); x.hist[x.hist.length - 1].ok = this.nameOf(grp, mid); }
    else if (q.no.length >= 2 || (!ok && chef)) { x.pend = x.pend.filter(y => y !== q); x.hist = (x.hist || []).concat([{ mid: q.mid, n: q.n, at: Date.now(), refused: true }]).slice(-200); this.ctx.waitUntil(this.discordFeed(grp, `❌ Ajout de ${q.n} ${x.unit} de ${this.nameOf(grp, q.mid)} refusé par le groupe.`).catch(() => null)); }
    return { ok: true };
  }
  // ---------- défi de la semaine ----------
  async defiApi(req, grp, mid) {
    if (!grp || !ID.test(grp) || (mid && !ID.test(mid))) return json({ error: "bad id" }, 400);
    // jusqu'à 3 défis par semaine : le 1er reste dans defi/ (bot Discord, rappels), les autres dans defis/
    const wk = weekKey(), kk = "defi/" + grp, kx = "defis/" + grp;
    let d = this.kjson(kk), xs = this.kjson(kx);
    if (d && d.wk !== wk) { this.kset("defiprev/" + grp, d); d = null; this.kset(kk, "null"); }
    if (!xs || xs.wk !== wk) xs = { wk, list: [] };
    if (d && !d.id) d.id = "d0";
    const list = () => (d ? [d] : []).concat(xs.list);
    const out = () => json({ wk, defi: d, defis: list(), prev: this.kjson("defiprev/" + grp) });
    if (req.method === "GET") return out();
    if (req.method !== "POST" || !mid) return json({ error: "method" }, 405);
    const k = req.headers.get("x-ofq-key") || "", r = this.one("SELECT kh FROM backups WHERE grp = ? AND mid = ?", grp, mid);
    if (!r || !r.kh || k.length < 20 || r.kh !== await sha(k)) return json({ error: "locked" }, 403);
    let body; try { body = await req.json(); } catch (e) { return json({ error: "json" }, 400); }
    const find = id => list().find(x => x.id === (id || (d && d.id)));
    if (body && body.set) {
      const t = String(body.set.t || "").trim().slice(0, 60), goal = Math.round(+body.set.goal || 0), unit = String(body.set.unit || "").trim().slice(0, 20), team = !!body.set.team;
      if (t.length < 2 || !(goal > 0 && goal <= 100000)) return json({ error: "bad" }, 400);
      const cur = body.set.id ? find(body.set.id) : (!body.set.add ? d : null);
      if (cur) {
        if (cur.by !== mid && !this.isLeader(grp, mid)) return json({ error: "exists" }, 409);
        Object.assign(cur, { t, goal, unit, team, at: Date.now() });
      } else {
        if (list().length >= 3) return json({ error: "full" }, 409);
        const nd = { id: "d" + Date.now().toString(36), prog: {}, wk, t, goal, unit, team, by: mid, at: Date.now() };
        if (!d) d = nd; else xs.list.push(nd);
        this.ctx.waitUntil(this.discordFeed(grp, `🏆 Nouveau défi de la semaine lancé par ${this.nameOf(grp, mid)} : **${t}** (${goal} ${unit} ${team ? "à tous ensemble" : "chacun"} avant dimanche)`).catch(() => null));
      }
    } else if (body && body.add != null) {
      const x = find(body.id); if (!x) return json({ error: "none" }, 404);
      const r = this.defiAddCore(grp, mid, x, body.add, body.proof);
      if (r.error) { this.kset(kk, d || "null"); this.kset(kx, xs); return json({ error: r.error }, 400); }
    } else if (body && body.vote) {
      const x = find(body.id); if (!x) return json({ error: "none" }, 404);
      const r = this.defiVote(grp, mid, x, body.vote.pid, !!body.vote.ok);
      if (r.error) return json({ error: r.error }, 400);
    } else if (body && body.del) {
      const x = find(body.id); if (!x) return out();
      if (x.by !== mid && !this.isLeader(grp, mid)) return json({ error: "not yours" }, 403);
      if (d && x.id === d.id) { d = xs.list.shift() || null; } else xs.list = xs.list.filter(y => y.id !== x.id);
    } else return json({ error: "bad" }, 400);
    this.kset(kk, d || "null"); this.kset(kx, xs);
    return out();
  }


  // ---------- déménagement depuis l'ancien serveur (une seule fois, protégé par un jeton) ----------
  async importApi(req, u) {
    const tok = u.searchParams.get("tok") || "";
    if (!tok || hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tok))) !== IMPORT_HASH || this.kget("imported")) return json({ error: "no" }, 403);
    const grp = u.searchParams.get("g") || "";
    if (!ID.test(grp)) return json({ error: "g" }, 400);
    const step = u.searchParams.get("step") || "";
    if (step === "data") {
      const get = async p => { const r = await fetch(OLD_API + p); if (!r.ok) throw new Error(p + " " + r.status); return r.json(); };
      const bk = await get(`backup/${grp}?t=${Date.now()}`), ch = await get(`chat/${grp}?since=0`), em = await get(`emoji/${grp}`), sg = await get(`sugg/${grp}`);
      let nb = 0, nm = 0;
      for (const [mid, p] of Object.entries(bk.items || {})) {
        if (!ID.test(mid) || this.one("SELECT 1 AS x FROM backups WHERE grp = ? AND mid = ?", grp, mid)) continue;
        if (p) p.sub = null;   // les téléphones se réabonnent avec la nouvelle clé
        this.sql.exec("INSERT INTO backups (grp, mid, body, kh, at) VALUES (?, ?, ?, NULL, ?)", grp, mid, JSON.stringify(p), Date.now()); nb++;
      }
      for (const m of ch.msgs || []) { if (m && m.id && m.ts) { this.sql.exec("INSERT OR IGNORE INTO msgs (grp, pair, ts, id, body) VALUES (?, '', ?, ?, ?)", grp, m.ts, m.id, JSON.stringify(m)); nm++; } }
      if (!this.kget("emojis/" + grp)) this.kset("emojis/" + grp, { emojis: em.emojis || [], stickers: em.stickers || [] });
      if (!this.kget("sugg/" + grp)) this.kset("sugg/" + grp, { items: sg.items || [] });
      // liste des médias à rapatrier
      const ids = new Set();
      for (const m of ch.msgs || []) { if (m.media) { ids.add(m.media.id); if (m.media.poster) ids.add(m.media.poster); } if (m.sticker) ids.add(m.sticker.id); }
      for (const e of [...(em.emojis || []), ...(em.stickers || [])]) ids.add(e.media);
      return json({ ok: true, backups: nb, msgs: nm, media: [...ids].filter(i => MED.test(i || "")) });
    }
    if (step === "media") {   // un seul morceau de 3 Mo par appel
      const id = u.searchParams.get("id") || "", part = +u.searchParams.get("part") || 0;
      if (!MED.test(id)) return json({ error: "id" }, 400);
      if (this.one("SELECT 1 AS x FROM media_meta WHERE grp = ? AND id = ? AND done = 1", grp, id)) return json({ ok: true, done: true, skip: true });
      const r = await fetch(`${OLD_API}media/${grp}/${id}`, { headers: { range: `bytes=${part * PART}-${part * PART + PART - 1}` } });
      if (r.status === 404) return json({ ok: true, missing: true });
      if (!r.ok) return json({ error: "fetch " + r.status }, 502);
      const cr = /\/(\d+)$/.exec(r.headers.get("content-range") || ""), buf = new Uint8Array(await r.arrayBuffer());
      const size = cr ? +cr[1] : buf.length, total = Math.ceil(size / PART), type = (r.headers.get("content-type") || "").split(";")[0];
      if (!TYPES.test(type)) return json({ error: "type " + type }, 400);
      this.storeMedia(grp, id, part, buf);
      const done = part === total - 1;
      this.sql.exec("INSERT OR REPLACE INTO media_meta (grp, id, mid, type, size, parts, ts, done) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", grp, id, "import", type, size, total, Date.now(), done ? 1 : 0);
      return json({ ok: true, done, next: done ? null : part + 1, size });
    }
    if (step === "finish") { this.kset("imported", String(Date.now())); return json({ ok: true }); }
    if (step === "stats") return json({ backups: this.one("SELECT COUNT(*) AS n FROM backups").n, msgs: this.one("SELECT COUNT(*) AS n FROM msgs").n, media: this.one("SELECT COUNT(*) AS n FROM media_meta WHERE done = 1").n });
    return json({ error: "step" }, 400);
  }
}

const SEANCES = {
  salle: [{ t: "Pecs · épaules · triceps", ex: ["Développé couché 4 × 8", "Développé incliné haltères 3 × 10", "Développé militaire 3 × 8", "Élévations latérales 3 × 15", "Dips 3 × max", "Extension triceps poulie 3 × 12"] },
    { t: "Dos · biceps", ex: ["Tractions 4 × max", "Rowing barre 4 × 8", "Tirage vertical 3 × 10", "Rowing haltère 3 × 10", "Curl barre 3 × 10", "Curl marteau 3 × 12"] },
    { t: "Jambes", ex: ["Squat 4 × 8", "Presse 3 × 12", "Soulevé de terre jambes tendues 3 × 10", "Fentes marchées 3 × 12", "Leg curl 3 × 12", "Mollets 4 × 15"] },
    { t: "Full body", ex: ["Squat 3 × 8", "Développé couché 3 × 8", "Rowing barre 3 × 10", "Développé militaire 3 × 10", "Curl haltères 2 × 12", "Gainage 3 × 45 s"] }],
  maison: [{ t: "Full body maison", ex: ["Pompes 4 × max", "Squats 4 × 20", "Fentes 3 × 12 par jambe", "Pompes diamant 3 × 10", "Pont fessier 3 × 20", "Gainage 3 × 45 s"] },
    { t: "Haut du corps maison", ex: ["Pompes 5 × max", "Pompes pieds surélevés 3 × 10", "Dips sur chaise 4 × 12", "Pompes pike (épaules) 3 × 8", "Superman 3 × 15", "Gainage latéral 3 × 30 s"] },
    { t: "Jambes et abdos maison", ex: ["Squats sautés 4 × 15", "Fentes bulgares (chaise) 3 × 10", "Chaise contre le mur 3 × 45 s", "Mollets 4 × 25", "Crunchs 3 × 20", "Relevés de jambes 3 × 15"] }],
  street: [{ t: "Tirage street", ex: ["Tractions 5 × max", "Rowing australien 4 × 12", "Chin-ups 3 × max", "Suspension 3 × 30 s", "Relevés de genoux à la barre 3 × 12"] },
    { t: "Poussée street", ex: ["Dips 5 × max", "Pompes 4 × max", "Pompes pike 3 × 10", "Pompes déclinées 3 × 12", "Gainage 3 × 60 s"] },
    { t: "Full street", ex: ["Tractions 4 × max", "Dips 4 × max", "Squats 4 × 20", "Pompes 3 × max", "Relevés de jambes à la barre 3 × 10"] }]
};
const WEEK_GAMES = [["snake", "🐍 Snake"], ["flappy", "🏋️ Flappy Haltère"], ["g2048", "🔢 2048"], ["aim", "🎯 Cible"], ["brick", "🧱 Casse-briques"], ["plates", "⚖️ Calcul des disques"], ["simon", "🎨 Simon"], ["ana", "🔤 Exo mélangé"], ["tf", "✅ Vrai ou faux"], ["pfc", "✊ Pierre-feuille-ciseaux"]];
function weekGame(wk) { return WEEK_GAMES[Math.floor(Date.parse(wk + "T00:00:00Z") / (7 * 864e5)) % WEEK_GAMES.length]; }
function weekGameLine(people, wk) { const [id, n] = weekGame(wk), r = Object.values(people).filter(p => p.gw && p.gw.wk === wk && p.gw.id === id).sort((a, b) => b.gw.v - a.gw.v); return { n, r }; }
// heure de Paris (été comme hiver) : renvoie un horodatage dont les champs UTC donnent l'heure de Paris
function parisTs(ts) { try { const s = new Date(ts).toLocaleString("sv-SE", { timeZone: "Europe/Paris" }), v = Date.parse(s.replace(" ", "T") + "Z"); if (v > 0 && Math.abs(v - ts) < 3 * 36e5) return v; } catch (e) {} return ts + 36e5; }
const DEFI_CAP = 100, DEFI_CHECK = 50;
const IMPORT_HASH = "dc33510a7b5839a40875ca407ed293cf060324155bad74340ae8598fb20a4d5c";

const unhex = h => Uint8Array.from((h.match(/../g) || []).map(x => parseInt(x, 16)));
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

// v77 : tonnes comme dans l'appli (haltères ×2, poids du corps / chrono / assisté ignorés) et km de cardio
const TON_DB = new Set(["dc_halt","dci_halt","rowing_halt","dev_mil_halt","elev_lat_halt","oiseau_halt","sdt_roumain_h","fentes_bulg","fentes_march","goblet","curl_incline","curl_halt","curl_marteau","shrug_halt"]), TON_SKIP = new Set(["dips","tractions","hyperext","releves_jambes","ab_wheel","gainage"]);
function tonLogs(logs, mid) { let t = 0; for (const l of logs) for (const [m, ex] of Object.entries(l.entries || {})) { if (mid && m !== mid) continue; for (const [id, ss] of Object.entries(ex || {})) { if (TON_SKIP.has(id) || !Array.isArray(ss)) continue; for (const x of ss) t += (+(x && x.kg) || 0) * (+(x && x.reps) || 0) * (TON_DB.has(id) ? 2 : 1); } } return t; }
function kmOf(p, from, to) { let k = 0; for (const c of (p && p.cardio) || []) if (c && c.d >= from && c.d < to && +c.km > 0 && +c.km < 200) k += +c.km; for (const r of (p && p.runs) || []) if (r && r.d >= from && r.d < to && +r.km > 0 && +r.km < 200) k += +r.km; return k; }
const RX = ["💪", "🔥", "👏", "😱"];
/* ---------- 🏆 tournoi : toutes les 4 semaines, élimination directe, un tour = une semaine (lundi → dimanche) ---------- */
const TOUR0 = "2026-12-21", TOUR_ORD = { 2: [0, 1], 4: [0, 3, 1, 2], 8: [0, 7, 3, 4, 1, 6, 2, 5] };
function tourPts(p, logs, from, to) {
  const ls = logs.filter(l => l.entries && l.entries[p.id] && l.date >= from && l.date < to), n = Math.min(6, new Set(ls.map(l => l.date)).size);
  const pr = Math.min(10, ls.reduce((a, l) => a + (((l.prs || {})[p.id] || []).length), 0)), km = Math.round(kmOf(p, from, to) * 10) / 10;
  return { pts: n * 100 + pr * 20 + Math.min(100, Math.round(km * 5)), n, pr, km, t: Math.round(tonLogs(ls, p.id)) };
}
// paires d'un tour : les vainqueurs du tour d'avant, dans l'ordre du tableau (null = exempté)
function tourPairs(ids) { const m = []; for (let i = 0; i < ids.length; i += 2) m.push({ a: ids[i], b: ids[i + 1] === undefined ? null : ids[i + 1] }); return m; }
function tourWin(m, sa, sb, seeds) {
  if (!m.a || !m.b) return m.a || m.b;
  if (sa.pts !== sb.pts) return sa.pts > sb.pts ? m.a : m.b;
  if (sa.t !== sb.t) return sa.t > sb.t ? m.a : m.b;
  return seeds.indexOf(m.a) <= seeds.indexOf(m.b) ? m.a : m.b;
}
// fait avancer le tournoi jusqu'à aujourd'hui (day = jour de Paris, hm = minutes depuis minuit) ; les tours finis sont figés
function tourStep(st, people, logs, day, hm) {
  const diff = Math.floor((Date.parse(day) - Date.parse(TOUR0)) / 864e5); if (diff < 0) return st || null;
  const n = Math.floor(diff / 28), start = dayAdd(TOUR0, n * 28), hist = (st && st.hist) || [];
  if (!st || st.n !== n) {
    const from = dayAdd(start, -28), act = Object.values(people).map(p => { const ls = logs.filter(l => l.entries && l.entries[p.id] && l.date >= from && l.date <= day); return { id: p.id, d: new Set(ls.map(l => l.date)).size, t: tonLogs(ls, p.id) }; }).filter(x => x.d > 0).sort((a, b) => b.d - a.d || b.t - a.t || (a.id < b.id ? -1 : 1)).slice(0, 8);
    if (act.length < 2) return { n, start, wait: 1, hist };
    const seeds = act.map(x => x.id), size = seeds.length <= 2 ? 2 : seeds.length <= 4 ? 4 : 8;
    st = { n, start, seeds, size, rounds: [{ from: start, to: dayAdd(start, 7), m: tourPairs(TOUR_ORD[size].map(i => seeds[i] || null)) }], champ: null, hist };
  }
  if (st.wait) return st;
  for (let g = 0; g < 4 && !st.champ; g++) {
    const r = st.rounds[st.rounds.length - 1];
    if (day < r.to || (day === r.to && hm < 540)) break;   // on laisse jusqu'au lundi 9 h pour noter la séance du dimanche
    for (const m of r.m) { const sa = m.a && people[m.a] ? tourPts(people[m.a], logs, r.from, r.to) : { pts: 0, t: 0 }, sb = m.b && people[m.b] ? tourPts(people[m.b], logs, r.from, r.to) : { pts: 0, t: 0 }; m.sa = sa.pts; m.sb = sb.pts; m.w = tourWin(m, sa, sb, st.seeds); }
    r.done = 1; const w = r.m.map(m => m.w);
    if (w.length === 1) { st.champ = w[0]; st.hist = hist.concat({ n: st.n, champ: w[0], at: r.to }).slice(-24); }
    else st.rounds.push({ from: r.to, to: dayAdd(r.to, 7), m: tourPairs(w) });
  }
  return st;
}
const tourName = n => n === 0 ? "Tournoi de Noël" : `Tournoi n°${n + 1}`, tourRound = k => k === 1 ? "Finale" : k === 2 ? "Demi-finales" : k === 4 ? "Quarts de finale" : "Tour";
function tourText(st, people) {
  const nm = id => id ? (people[id] || {}).name || id : "", i = st.rounds.length - 1, r = st.rounds[i], pv = st.rounds[i - 1], frd = k => k.slice(8) + "/" + k.slice(5, 7);
  const res = x => x.m.filter(m => m.a && m.b).map(m => `✅ **${nm(m.w)}** bat ${nm(m.w === m.a ? m.b : m.a)} (${Math.max(m.sa, m.sb)} – ${Math.min(m.sa, m.sb)})`).join("\n");
  if (st.champ) return { title: `👑 ${nm(st.champ)} gagne le ${tourName(st.n)} !`, description: res(r) + "\n\nBravo ! Prochain tirage le " + frd(dayAdd(st.start, 28)) + "." };
  const next = r.m.map(m => m.a && m.b ? `⚔️ **${nm(m.a)}** contre **${nm(m.b)}**` : `⏭️ ${nm(m.a || m.b)} est exempté (meilleur mois)`).join("\n");
  return { title: `🏆 ${tourName(st.n)} · ${tourRound(r.m.length)}`, description: (pv ? "**Résultats**\n" + res(pv) + "\n\n**À suivre**\n" : "") + next + `\n\nJusqu'au ${frd(dayAdd(r.to, -1))} : **100 pts** par séance, **20** par record, **5** par km de cardio (100 max).` };
}
function teamWeek(list, logs, wk0) {
  const pw0 = dayAdd(wk0, -7), nx0 = dayAdd(wk0, 7), inW = (l, a, b) => l.date >= a && l.date < b;
  const tA = tonLogs(logs.filter(l => inW(l, wk0, nx0))), tB = tonLogs(logs.filter(l => inW(l, pw0, wk0))), tG = Math.max(8000, Math.round(tB * 1.05 / 500) * 500);
  const kA = list.reduce((a, x) => a + kmOf(x, wk0, nx0), 0), kB = list.reduce((a, x) => a + kmOf(x, pw0, wk0), 0), kG = Math.max(20, Math.round(kB * 1.05 / 5) * 5);
  const f1 = v => (Math.round(v * 10) / 10).toString().replace(".", ","), okT = tA >= tG, okK = kA >= kG;
  const tl = `\n\n🤝 Défi d'équipe : 🏋️ ${f1(tA / 1000)} / ${f1(tG / 1000)} t ${okT ? "✅" : "❌"} · 🏃 ${f1(kA)} / ${kG} km ${okK ? "✅" : "❌"}${okT && okK ? "\n**Défi réussi, bravo l'équipe !** 🎉" : ""}`;
  return { tl, tA, tG, kA, kG };
}
function dayAdd(k, n) { return new Date(Date.parse(k + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10); }
function weekKey() {   // lundi de la semaine en cours, heure de Paris
  const d = new Date(parisTs(Date.now())), day = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - day * 864e5).toISOString().slice(0, 10);
}

function quiet(d, important) {
  if (!d) return false;
  const now = Date.now();
  if (d.off) return true;
  if (+d.until > now) return true;
  if (Array.isArray(d.quiet) && d.quiet.length === 2) {
    const local = new Date(now - (+d.tz || 0) * 60000), m = local.getUTCHours() * 60 + local.getUTCMinutes(), [a, b] = d.quiet.map(Number);
    if (a !== b && (a < b ? (m >= a && m < b) : (m >= a || m < b))) return true;
  }
  if ((d.only || d.muteTeam) && !important) return true;
  return false;
}

async function giphy(key, q) {
  const u = q ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&limit=24&rating=pg-13&lang=fr`
    : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(key)}&limit=24&rating=pg-13`;
  const r = await fetch(u);
  if (!r.ok) throw Object.assign(new Error("giphy " + r.status), { status: r.status });
  const j = await r.json();
  return (j.data || []).map(g => {
    const f = (g.images || {}).fixed_height || {}, s = (g.images || {}).fixed_height_small || f;
    return { url: f.url, mp4: f.mp4, w: +f.width || 0, h: +f.height || 0, prev: s.url || f.url, title: g.title || "" };
  }).filter(x => x.url && /^https:\/\/media[0-9]*\.giphy\.com\//.test(x.url));
}

// Chiffrement du contenu des notifications (RFC 8291, aes128gcm) : le texte arrive directement dans la notif.
const unb64u = s => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
async function encrypt(p256dh, auth, data) {
  const ua = unb64u(p256dh), au = unb64u(auth);
  if (ua.length !== 65 || au.length < 16) throw new Error("keys");
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const as = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const te = new TextEncoder();
  const ikm = await hkdf(au, shared, cat(te.encode("WebPush: info\0"), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(data, new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, as, ct);
}

