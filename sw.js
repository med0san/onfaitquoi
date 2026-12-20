const OFQ_API = "https://onfaitquoi.mohamedetsonordinateur.workers.dev/api/";
const C = "ofq-v79";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== "ofq-meta").map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) {
    // réseau d'abord (pour recevoir les mises à jour), cache si pas de réseau
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));
  } else if (/fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); return res; })));
  }
});

/* Notifications poussées (iPhone) : le push réveille l'appli, qui va lire
   le canal de l'équipe et affiche la dernière nouvelle qui la concerne. */
async function meta() {
  try { const c = await caches.open("ofq-meta"), r = await c.match("meta.json"); return r ? await r.json() : {}; } catch (e) { return {}; }
}
async function shown(ids) {
  const c = await caches.open("ofq-meta");
  if (ids) { await c.put("shown.json", new Response(JSON.stringify(ids.slice(-60)))); return ids; }
  try { const r = await c.match("shown.json"); return r ? await r.json() : []; } catch (e) { return []; }
}
self.addEventListener("push", e => {
  let pl = null; try { pl = e.data ? e.data.json() : null; } catch (err) { pl = null; }
  e.waitUntil(handlePush(pl).catch(async () => {
    // filet de sécurité : sur iPhone, un push sans notification affichée finit par couper les notifs
    const n = (pl && pl.notification) || {};
    await self.registration.showNotification(n.title || "On fait quoi ?", { body: n.body || "Du nouveau dans l'équipe", tag: n.tag || "ofq", renotify: true, icon: "icon-192.png", badge: "icon-192.png", data: { tab: n.tag === "chat" ? "chat" : "" } });
  }));
});
async function handlePush(pl) {
    if (pl && pl.ofq && pl.ofq.test) { const n = pl.notification || {}; return self.registration.showNotification(n.title || "🔔 Test réussi", { body: n.body || "", tag: "test", icon: "icon-192.png", badge: "icon-192.png" }); }
    const m = await meta(), done = await shown();
    const items = [];
    // 0) le message est déjà dans la notif (contenu chiffré envoyé par le serveur)
    if (pl && pl.ofq && pl.ofq.m) { const x = pl.ofq.m; items.push({ id: "c" + x.id, at: x.ts, chat: true, title: x.title, n: x.n }); }
    // 1) messages du tchat (directement depuis notre serveur, toujours à jour)
    if (m.group) {
      try {
        const r = await fetch(`${OFQ_API}chat/${m.group}?since=${Date.now() - 6 * 3600e3}`, { cache: "no-store", signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined });
        const j = await r.json();
        for (const x of j.msgs || []) {
          if (x.mid === m.me || x.vote || x.del || x.react || x.edit || items.some(i => i.id === "c" + x.id)) continue;
          const nm = (m.names || {})[x.mid] || "Un pote", ping = Array.isArray(x.mn) && (x.mn.includes(m.me) || x.mn.includes("all"));
          items.push({ id: "c" + x.id, at: x.ts, chat: true, title: ping ? `📣 ${nm} t'a mentionné` : `💬 ${nm}`, n: x.t || (x.media ? (x.media.gif ? "GIF" : x.media.kind === "video" ? "🎬 Vidéo" : "📷 Photo") : x.gif ? "GIF" : x.poll ? "📊 Sondage : " + x.poll.q : "…") });
        }
      } catch (err) {}
    }
    // 2) le reste (séances, records, présences) depuis le canal de l'équipe
    if (m.topic) {
      try {
        const r = await fetch(`https://ntfy.sh/${m.topic}/json?poll=1&since=6h`, { signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined });
        for (const line of (await r.text()).split("\n")) {
          try { const x = JSON.parse(line); if (x.event !== "message") continue; const d = JSON.parse(x.message); if (d.k === "chat") continue; if (d.n && d.from !== m.owner && (!d.to || String(d.to).split(",").includes(m.me))) items.push({ id: x.id, at: x.time * 1000, n: d.n, pr: d.pr, d: d.d, tt: d.tt, tab: d.tab }); } catch (err) {}
        }
      } catch (err) {}
    }
    items.sort((a, b) => a.at - b.at);
    const fresh = items.filter(i => !done.includes(i.id) && !(i.d && done.includes("r" + i.d)));
    const pick = fresh.length ? fresh[fresh.length - 1] : items[items.length - 1];
    await shown(done.concat(fresh.map(i => i.id), fresh.filter(i => i.d).map(i => "r" + i.d)));
    // comme Discord : une seule notification pour le tchat, qui liste les derniers messages
    const chatFresh = fresh.filter(i => i.chat), pinged = chatFresh.some(i => /^📣/.test(i.title));
    const tag = pick && pick.chat ? "chat" : (pick ? pick.id : "ofq");
    const prev = self.registration.getNotifications ? await self.registration.getNotifications({ tag }).catch(() => []) : [];
    let title, body;
    if (pick && pick.chat) {
      const lines = (chatFresh.length ? chatFresh : [pick]).slice(-5).map(i => `${i.title.replace(/^(💬|📣) /, "").replace(/ t'a mentionné$/, "")} : ${i.n}`.slice(0, 120));
      const total = (prev[0] && prev[0].data && prev[0].data.count || 0) + (chatFresh.length || (prev.length ? 0 : 1));
      title = (pinged ? "📣 Mention" : "💬 " + (m.gname || "Tchat")) + (total > 1 ? ` · ${total} messages` : "");
      body = lines.join("\n");
      await self.registration.showNotification(title, { body, tag, renotify: true, icon: "icon-192.png", badge: "icon-192.png", data: { tab: "chat", count: total } });
    } else {
      title = !pick ? "On fait quoi ?" : pick.tt ? pick.tt : pick.pr ? "Nouveau record 🔥" : "On fait quoi ?";
      body = pick ? pick.n.slice(0, 180) + (fresh.length > 1 ? ` (+${fresh.length - 1})` : "") : "Du nouveau dans l'équipe";
      await self.registration.showNotification(title, { body, tag, icon: "icon-192.png", badge: "icon-192.png", data: { tab: (pick && pick.tab) || "" } });
    }
}
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const t = (e.notification.data || {}).tab || "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { for (const c of cs) if ("focus" in c) { if (t) c.postMessage({ goTab: t }); return c.focus(); } return self.clients.openWindow(t ? "./?tab=" + t : "./"); }));
});
