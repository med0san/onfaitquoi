/* =================================================================
   TCHAT : groupe + messages privés, réponses, @mentions, sondages,
   GIF, photos et vidéos. Messages gardés 45 jours sur notre serveur,
   direct par le canal du groupe, notifications instantanées.
   Pour écrire il faut ta clé (code à 4 chiffres) : personne ne parle à ta place.
   ================================================================= */
const CHAT_API = OFQ_API + "chat/";
const GIF_API = OFQ_API + "gif";
const CHAT_QUICK = ["💪", "🔥", "📊 Qui est chaud ce soir ?", "J'arrive à la salle", "Je suis à la salle", "Je serai en retard"];
const EVERY = ["everyone", "tous", "tout", "all", "equipe", "team"];
let chatInbox = true;   // le tchat s'ouvre sur la liste des conversations (comme Discord)
let chatDraft = "", chatBusy = false, chatFetching = false, dmFetching = false, chatReply = null, chatEdit = null;
const localMedia = new Map();      // aperçus locaux (jamais sauvegardés : ils meurent au redémarrage)

/* ---------- données ---------- */
const convOf = () => state.chatConv && state.chatConv !== "team" && member(state.chatConv) ? state.chatConv : "team";
function rawList(conv) { return conv === "team" ? (state.chat || []) : ((state.dms || {})[conv] || []); }
function chatList(conv = "team") {
  const all = rawList(conv), gone = new Set(all.filter(x => x.del).map(x => x.del)), eds = {};
  all.filter(x => x && x.edit && x.t).sort((a, b) => a.ts - b.ts).forEach(x => { eds[x.edit.id + "|" + x.mid] = x.t; });
  return all.filter(x => x && x.mid && !x.vote && !x.react && !x.edit && !x.del && !gone.has(x.id) && (conv !== "team" || inRoster(x.mid))).sort((a, b) => a.ts - b.ts)
    .map(x => { const e = eds[x.id + "|" + x.mid]; return e != null && e !== x.t ? Object.assign({}, x, { t: e, edited: true }) : x; });
}
function pollVotes(pid) {
  const by = {};
  (state.chat || []).filter(x => x.vote && x.vote.p === pid).sort((a, b) => a.ts - b.ts).forEach(x => { by[x.mid] = x.vote.o; });
  return by;
}
function unreadOf(conv) {
  const seen = conv === "team" ? (state.chatSeen || 0) : ((state.dmSeen || {})[conv] || 0);
  return chatList(conv).filter(x => x.ts > seen && x.mid !== state.me).length;
}
function chatUnread() { if (!state.me) return 0; return unreadOf("team") + Object.keys(state.dms || {}).reduce((a, k) => a + unreadOf(k), 0); }
function mentionsMe(m) { return !!(m && m.mn && (m.mn.includes(state.me) || m.mn.includes("all")) && m.mid !== state.me); }
function sanitize(m) {
  if (!m || !m.id || !m.mid || typeof m.t !== "string") return null;
  const x = { id: String(m.id), mid: String(m.mid), t: m.t.slice(0, 1000), ts: +m.ts || Date.now(), ok: !!m.ok };
  const md = m.media;
  if (md && /^[a-z0-9]{10,40}$/.test(md.id || "") && (md.kind === "image" || md.kind === "video" || md.kind === "audio")) x.media = { id: md.id, kind: md.kind, w: +md.w || 0, h: +md.h || 0, dur: +md.dur || 0, poster: /^[a-z0-9]{10,40}$/.test(md.poster || "") ? md.poster : "", gif: md.gif ? 1 : 0 };
  if (x.media && x.media.kind === "audio") x.media.wave = typeof md.wave === "string" && /^[0-9]{1,48}$/.test(md.wave) ? md.wave : Array.isArray(md.wave) ? md.wave.slice(0, 48).map(n => Math.max(0, Math.min(9, Math.round(+n || 0)))).join("") : "";
  if (m.gif && /^https:\/\/media[0-9]*\.giphy\.com\//.test(m.gif.url || "")) x.gif = { url: m.gif.url, mp4: /^https:\/\/media[0-9]*\.giphy\.com\//.test(m.gif.mp4 || "") ? m.gif.mp4 : "", w: +m.gif.w || 0, h: +m.gif.h || 0 };
  if (m.re && m.re.id) x.re = { id: String(m.re.id), mid: String(m.re.mid || ""), t: String(m.re.t || "").slice(0, 120) };
  if (Array.isArray(m.mn)) x.mn = m.mn.map(String).slice(0, 30);
  if (m.poll && m.poll.q && Array.isArray(m.poll.o)) { x.poll = { q: String(m.poll.q).slice(0, 200), o: m.poll.o.map(String).slice(0, 8), multi: !!m.poll.multi }; if (m.poll.kind === "heure") x.poll.kind = "heure"; }
  if (m.vote && m.vote.p) x.vote = { p: String(m.vote.p), o: (m.vote.o || []).map(Number).filter(n => n >= 0 && n < 8) };
  if (m.del) x.del = String(m.del);
  if (m.edit && m.edit.id) x.edit = { id: String(m.edit.id) };
  if (m.react && m.react.id && typeof m.react.e === "string") x.react = { id: String(m.react.id), e: m.react.e.slice(0, 40), on: m.react.on !== false };
  if (m.sticker && /^[a-z0-9]{10,40}$/.test(m.sticker.id || "")) x.sticker = { id: m.sticker.id, name: String(m.sticker.name || "").slice(0, 24), gif: m.sticker.gif ? 1 : 0 };
  if (m.to) x.to = String(m.to);
  return x;
}
function mergeInto(arr, list) {
  let added = 0;
  for (const m of list || []) {
    const x = sanitize(m); if (!x) continue;
    const ex = arr.find(y => y.id === x.id);
    if (ex) { if (x.ok && !ex.ok) { Object.assign(ex, x); delete ex.sending; delete ex.fail; } continue; }
    arr.push(x); added++;
  }
  arr.sort((a, b) => a.ts - b.ts);
  return added;
}
function chatMerge(list) {
  state.chat = state.chat || [];
  const n = mergeInto(state.chat, list);
  if (n) state.chat = state.chat.slice(-500);
  return n;
}
function dmMerge(list) {
  state.dms = state.dms || {}; let n = 0;
  for (const m of list || []) {
    const other = m.mid === state.me ? m.to : m.mid; if (!other || !member(other)) continue;
    const arr = state.dms[other] = state.dms[other] || [];
    n += mergeInto(arr, [m]);
    if (arr.length > 300) state.dms[other] = arr.slice(-300);
  }
  return n;
}
// nettoyage des anciennes versions (aperçus locaux sauvegardés par erreur)
(function cleanOld() { try { (state.chat || []).forEach(x => { delete x.local; delete x.localPoster; delete x.file; if (x.sending) { x.sending = false; x.fail = !x.ok; } }); } catch (e) {} })();

/* ---------- réseau ---------- */
async function chatFetch() {
  if (chatFetching || !state.me || isPending()) return 0;
  chatFetching = true;
  try {
    const since = Math.max(0, ...(state.chat || []).filter(x => x.ok).map(x => x.ts)) || 0;
    if (!state.wkey || !state.me || state.me === "all") return 0;
    const r = await fetch(`${CHAT_API}${grpKey()}?since=${since}&me=${encodeURIComponent(state.me)}&t=${Date.now()}`, { headers: { Accept: "application/json", "x-ofq-key": state.wkey } });
    if (!r.ok) return 0;
    const j = await r.json();
    const n = chatMerge((j.msgs || []).map(m => Object.assign({}, m, { ok: true })));
    const sc = seenAbsorb("team", j.seen) | pinAbsorb(j);
    if (n || sc) { save(true); chatRefresh(); updateChatBadge(); }
    dmFetch();
    return n;
  } catch (e) { return 0; } finally { chatFetching = false; }
}
async function dmFetch() {
  if (dmFetching || !state.me || !state.wkey || isPending()) return 0;
  dmFetching = true;
  try {
    const since = Math.max(0, ...Object.values(state.dms || {}).flat().filter(x => x.ok).map(x => x.ts)) || 0;
    const r = await fetch(`${CHAT_API}${grpKey()}/${encodeURIComponent(state.me)}?dms=1&since=${since}&t=${Date.now()}`, { headers: { Accept: "application/json", "x-ofq-key": state.wkey } });
    if (!r.ok) return 0;
    const j = await r.json(), n = dmMerge((j.msgs || []).map(m => Object.assign({}, m, { ok: true })));
    const sc = seenAbsorb("dm", j.seen);
    if (n || sc) { save(true); chatRefresh(); updateChatBadge(); }
    return n;
  } catch (e) { return 0; } finally { dmFetching = false; }
}
function parseMentions(text) {
  const out = new Set(), norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "").toLowerCase();
  (text.match(/@[\p{L}\p{N}_-]+/gu) || []).forEach(tok => {
    const w = norm(tok.slice(1));
    if (EVERY.includes(w)) { out.add("all"); return; }
    const m = teamMembers().find(x => norm(x.name) === w) || teamMembers().find(x => norm(x.name).startsWith(w) && w.length >= 3);
    if (m) out.add(m.id);
  });
  return [...out];
}
async function postChat(payload) {
  const url = `${CHAT_API}${grpKey()}/${encodeURIComponent(state.me)}`;
  const opt = () => ({ method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify(payload) });
  let r = await fetch(url, opt());
  if (r.status === 401) { await pushMine(); r = await fetch(url, opt()); }
  if (r.status === 403) throw new Error("locked");
  if (!r.ok) throw new Error("send " + r.status);
  return (await r.json()).msg;
}
function canWrite() {
  const me = member(state.me); if (!me) return false;
  if (isPending()) { toast("Tu pourras écrire dès que le leader t'aura accepté"); return false; }
  if (!state.wkey) { pinUnlock(); toast("Entre ton code une fois pour écrire dans le tchat"); return false; }
  return true;
}
/* extra : { media, gif, poll, vote, re } — la conversation (groupe ou privé) est celle ouverte */
async function chatSend(text, extra = {}, tmpIn) {
  if (chatEdit && !extra.edit && !tmpIn) { editSend(text); return; }
  if (chatEdit && !extra.edit && !tmpIn) { editSend(text); return; }
  text = String(text || "").trim().slice(0, 1000);
  const me = member(state.me), conv = tmpIn ? (tmpIn.to || "team") : convOf();
  const silent = !!(extra.vote || extra.react || extra.edit);
  if ((!text && !extra.media && !extra.gif && !extra.poll && !extra.vote && !extra.react && !extra.sticker) || !me || (chatBusy && !tmpIn && !silent)) return;
  if (!canWrite()) return;
  const dm = conv !== "team";
  const id = tmpIn ? tmpIn.id : uid() + uid().slice(0, 4);
  const re = extra.re !== undefined ? extra.re : (chatReply ? { id: chatReply.id, mid: chatReply.mid, t: (chatReply.t || (chatReply.media ? (chatReply.media.kind === "video" ? "🎬 Vidéo" : chatReply.media.kind === "audio" ? "🎤 Message vocal" : "📷 Photo") : chatReply.gif ? "GIF" : chatReply.poll ? "📊 " + chatReply.poll.q : "")).slice(0, 120) } : null);
  const mn = dm ? [] : parseMentions(text);
  const payload = { id, t: text };
  if (extra.media) payload.media = extra.media;
  if (extra.gif) payload.gif = extra.gif;
  if (extra.poll) payload.poll = extra.poll;
  if (extra.vote) payload.vote = extra.vote;
  if (extra.react) payload.react = extra.react;
  if (extra.edit) payload.edit = extra.edit;
  if (extra.sticker) payload.sticker = extra.sticker;
  if (re) payload.re = re;
  if (mn.length) payload.mn = mn;
  if (dm) payload.to = conv;
  const arr = dm ? ((state.dms = state.dms || {})[conv] = (state.dms[conv] || [])) : (state.chat = state.chat || []);
  const tmp = tmpIn || Object.assign({ id, mid: me.id, t: text, ts: Date.now(), ok: false, sending: true }, sanitize(Object.assign({ mid: me.id, ts: Date.now() }, payload)) || {}, { ok: false, sending: true });
  if (!tmpIn && !silent) { arr.push(tmp); chatDraft = ""; chatReply = null; const inp = $("#chat-in"); if (inp) { inp.value = ""; chatGrow(inp); } sendBtnMode(); chatRefresh(true, true); }
  if (!silent) chatBusy = true;
  try {
    const msg = await postChat(payload);
    if (silent) { if (dm) dmMerge([Object.assign({}, msg, { ok: true })]); else { chatMerge([Object.assign({}, msg, { ok: true })]); publish({ k: "chat", m: msg }); } save(true); chatRefresh(); return; }
    Object.assign(tmp, sanitize(Object.assign({}, msg, { ok: true }))); delete tmp.sending; delete tmp.fail; tmp.ok = true;
    const what = text ? (text.length > 90 ? text.slice(0, 88) + "…" : text) : msg.media ? (msg.media.gif ? "GIF" : msg.media.kind === "video" ? "🎬 Vidéo" : msg.media.kind === "audio" ? "🎤 Message vocal" : "📷 Photo") : msg.gif ? "GIF" : msg.poll ? "📊 Sondage : " + msg.poll.q : msg.sticker ? "🖼️ Autocollant :" + msg.sticker.name + ":" : "";
    if (dm) publish({ k: "dm", to: conv, id: msg.id, n: `${me.name} t'a écrit en privé`, tt: "🔒 Message privé", tab: "chat:" + me.id, nid: 4901 + (me.id.charCodeAt(0) % 90) });
    else publish({ k: "chat", m: msg, n: `${me.name} : ${what}`, tt: `💬 ${curGroup().name}`, tm: msg.mn && msg.mn.includes("all") ? `📣 ${me.name} @tout le monde` : `📣 ${me.name} t'a mentionné`, tab: "chat" });
    if (dm) (state.dmSeen = state.dmSeen || {})[conv] = Math.max((state.dmSeen || {})[conv] || 0, tmp.ts);
    else state.chatSeen = Math.max(state.chatSeen || 0, tmp.ts);
  } catch (e) {
    if (silent) { toast("Pas envoyé : vérifie ta connexion"); return; }
    tmp.sending = false; tmp.fail = true;
    toast(String(e.message) === "locked" ? "Message refusé : reconnecte-toi avec ton code" : "Pas envoyé : vérifie ta connexion et touche le message pour réessayer");
  } finally { if (!silent) chatBusy = false; save(true); chatRefresh(true); }
}
async function chatDelete(id) {
  const conv = convOf(), arr = rawList(conv), m = arr.find(x => x.id === id);
  if (!m || m.mid !== state.me) return;
  if (!m.ok) { const i = arr.indexOf(m); if (i >= 0) arr.splice(i, 1); save(true); chatRefresh(); return; }
  if (!canWrite()) return;
  try {
    const body = { del: id }; if (conv !== "team") body.to = conv;
    const tomb = await postChat(body);
    if (conv === "team") { chatMerge([Object.assign({}, tomb, { ok: true })]); publish({ k: "chat", m: tomb }); }
    else dmMerge([Object.assign({}, tomb, { ok: true })]);
    save(true); chatRefresh(); toast("Message supprimé");
  } catch (e) { toast("Pas supprimé : vérifie ta connexion"); }
}
function chatRetry(id) {
  const arr = rawList(convOf()), m = arr.find(x => x.id === id && x.fail); if (!m) return;
  const f = localMedia.get(id); arr.splice(arr.indexOf(m), 1);
  if (f && f.file) { chatMedia(f.file, m.t); return; }
  if (f && f.blob && m.media && m.media.kind === "audio") { chatAudio(f.blob, f.type, m.media.dur, m.media.wave, convOf()); return; }
  chatSend(m.t, { gif: m.gif, poll: m.poll, re: m.re || null });
}

/* ---------- affichage ---------- */
const chatTime = ts => new Date(ts).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
function chatDay(ts) {
  const k = dKey(new Date(ts)), t = todayKey();
  if (k === t) return "Aujourd'hui"; if (k === dKey(addDays(new Date(), -1))) return "Hier";
  return new Date(ts).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}
function richText(s) {
  return esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" data-act="noop">$1</a>')
    .replace(/:([a-z0-9_]{2,24}):/g, (all, n) => { const e = customEmoji(n); return e ? `<img class="cemo" src="${esc(mediaUrl(e.media))}" alt=":${n}:" title=":${n}:">` : all; })
    .replace(/(^|[\s(])@([\p{L}\p{N}_-]+)/gu, (all, pre, w) => { const ids = parseMentions("@" + w); return ids.length ? `${pre}<b class="mention${ids.includes(state.me) || ids.includes("all") ? " me" : ""}">@${w}</b>` : all; });
}
function pollHtml(m) {
  const votes = pollVotes(m.id), voters = Object.keys(votes), mine = votes[state.me] || [];
  const counts = m.poll.o.map((_, i) => voters.filter(v => (votes[v] || []).includes(i)).length), max = Math.max(1, ...counts);
  return `<div class="poll"><p class="poll-q">📊 ${esc(m.poll.q)}</p>${m.poll.multi ? `<p class="xs muted">Plusieurs choix possibles</p>` : ""}
    ${m.poll.o.map((o, i) => { const on = mine.includes(i), who = voters.filter(v => (votes[v] || []).includes(i)).map(v => (member(v) || {}).name).filter(Boolean);
      return `<button type="button" class="poll-o${on ? " on" : ""}" data-act="pollvote" data-id="${esc(m.id)}" data-v="${i}"><span class="poll-bar" style="width:${Math.round(counts[i] / max * 100)}%"></span><span class="poll-t">${on ? "✓ " : ""}${esc(o)}</span><b>${counts[i]}</b>${who.length ? `<small>${esc(who.slice(0, 6).join(", "))}${who.length > 6 ? "…" : ""}</small>` : ""}</button>`; }).join("")}
    <p class="xs muted" style="margin-top:6px">${voters.length} vote${voters.length > 1 ? "s" : ""} · touche pour voter${mine.length ? " (ou changer)" : ""}</p></div>`;
}
function chatMsgsHtml(conv) {
  const list = chatList(conv);
  if (!list.length) return conv === "team"
    ? `<div class="chat-empty"><div class="chat-empty-ic">💬</div><p><b>Pas encore de message.</b></p><p class="small muted">Dis aux autres quand tu vas à la salle, motive l'équipe, partage un record…</p></div>`
    : `<div class="chat-empty"><div class="chat-empty-ic">🔒</div><p><b>Conversation privée avec ${esc((member(conv) || {}).name || "")}</b></p><p class="small muted">Seuls vous deux pouvez lire ces messages.</p></div>`;
  let h = "", day = "", prev = null;
  const seenAt = seenPositions(conv);
  list.forEach(m => {
    const d = chatDay(m.ts);
    if (d !== day) { h += `<div class="chat-day"><span>${esc(d)}</span></div>`; day = d; prev = null; }
    const mine = m.mid === state.me, who = member(m.mid) || { name: "?", id: m.mid, color: "#888" };
    const grouped = prev && prev.mid === m.mid && m.ts - prev.ts < 5 * 60000 && !m.re;
    const onlyEmoji = !m.media && !m.gif && !m.poll && !m.re && /^(\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|\s){1,8}$/u.test(m.t) && !/\d/.test(m.t);
    const md = m.media ? mediaHtml(m) : m.gif ? gifHtml(m.gif) : m.sticker ? `<img class="msg-stk" src="${esc(mediaUrl(m.sticker.id))}" alt=":${esc(m.sticker.name)}:" loading="lazy">` : "";
    const bigEmo = !md && !m.poll && !m.re && isEmojiOnly(m.t);
    const quote = m.re ? `<button type="button" class="msg-re" data-act="chatjump" data-id="${esc(m.re.id)}"><b>${esc((member(m.re.mid) || {}).name || "Message")}</b><span>${esc(m.re.t || "…")}</span></button>` : "";
    h += `<div class="msg${mine ? " me" : ""}${grouped ? " grp" : ""}${onlyEmoji || bigEmo ? " emo" : ""}${md ? " has-media" : ""}${m.sticker ? " stk" : ""}${m.poll ? " has-poll" : ""}${mentionsMe(m) ? " ping" : ""}" id="m-${esc(m.id)}">
      ${mine ? "" : `<span class="msg-av"${grouped ? "" : ` data-act="prof" data-id="${esc(who.id)}" role="button" aria-label="Profil de ${esc(who.name)}"`}>${grouped ? "" : avatar(who)}</span>`}
      <div class="msg-b" data-act="${m.fail ? "chatretry" : "msgmenu"}" data-id="${esc(m.id)}" role="button" tabindex="0">${!mine && !grouped ? `<b class="msg-n" style="color:${esc(who.color || "var(--lime)")}">${esc(who.name)}</b>` : ""}${quote}${md}${m.poll ? pollHtml(m) : ""}${m.t ? `<p>${richText(m.t)}</p>${linkPrev(m.t)}` : ""}${reactsHtml(m)}<small>${m.sending ? (m.prog ? `envoi ${Math.round(m.prog * 100)} %` : "envoi…") : m.fail ? "⚠ pas envoyé · toucher pour réessayer" : (m.edited ? "modifié · " : "") + chatTime(m.ts)}</small></div></div>`;
    const sv = seenAt[m.id];
    if (sv && sv.length) h += `<div class="seen-row${mine ? " me" : ""}" data-act="seenwho" data-id="${esc(m.id)}" role="button" aria-label="Vu par ${esc(sv.map(x => x.name).join(", "))}">${sv.length > 1 || conv === "team" ? "" : "<span>Vu</span>"}${sv.slice(0, 8).map(x => `<i class="seen-av" style="background:${esc(x.color || "#888")}${photoUrl(x) ? `;background-image:url('${esc(photoUrl(x))}');background-size:cover;color:transparent` : ""}" title="${esc(x.name)}">${esc((x.name || "?").charAt(0).toUpperCase())}</i>`).join("")}${sv.length > 8 ? `<span>+${sv.length - 8}</span>` : ""}</div>`;
    prev = m;
  });
  return h;
}
/* ---------- « Vu par » : qui a lu quoi ---------- */
function seenMap(conv) {
  // jusqu'où chaque personne a lu (envoyer un message compte aussi comme avoir lu)
  const sb = state.seenBy || {}, out = {}, list = chatList(conv);
  const people = conv === "team" ? teamMembers().filter(x => x.id !== state.me) : [member(conv)].filter(Boolean);
  people.forEach(p => {
    let t = conv === "team" ? +((sb.team || {})[p.id] || 0) : +((sb.dm || {})[p.id] || 0);
    list.forEach(x => { if (x.mid === p.id && x.ts > t) t = x.ts; });
    if (t) out[p.id] = t;
  });
  return out;
}
function seenPositions(conv) {
  const list = chatList(conv).filter(x => x.ok), at = {}, sm = seenMap(conv);
  for (const [mid, t] of Object.entries(sm)) {
    let tgt = null; for (const x of list) if (x.ts <= t) tgt = x;
    if (!tgt || tgt.mid === mid) continue;
    (at[tgt.id] = at[tgt.id] || []).push(member(mid));
  }
  return at;
}
function seenBy(conv, m) { const sm = seenMap(conv); return Object.entries(sm).filter(([mid, t]) => t >= m.ts && mid !== m.mid).map(([mid]) => member(mid)).filter(Boolean); }
function seenAbsorb(kind, obj) {
  if (!obj || typeof obj !== "object") return false;
  state.seenBy = state.seenBy || {}; const cur = state.seenBy[kind] = state.seenBy[kind] || {}; let ch = false;
  for (const [k, v] of Object.entries(obj)) if (+v > (+cur[k] || 0)) { cur[k] = +v; ch = true; }
  return ch;
}
let seenT = null;
function seenReport(conv, ts) {
  if (!ts || !state.me || !state.wkey || document.hidden || tab !== "chat") return;
  const sent = state.seenSent = state.seenSent || {};
  if (ts <= (sent[conv] || 0)) return;
  sent[conv] = ts;
  clearTimeout(seenT);
  seenT = setTimeout(() => {
    postChat({ seen: { c: conv, ts } }).catch(() => { sent[conv] = 0; });
    if (conv === "team") publish({ k: "seen", ts });
  }, 900);
}
function seenGot(d) {
  if (!d.from || d.from === owner() || !inRoster(d.from) || !(+d.ts > 0)) return;
  if (seenAbsorb("team", { [d.from]: Math.min(+d.ts, Date.now() + 60000) }) && tab === "chat" && convOf() === "team") chatRefresh();
}
function seenSheet(id) {
  const conv = convOf(), m = rawList(conv).find(x => x.id === id); if (!m) return "";
  const yes = seenBy(conv, m), ids = new Set(yes.map(x => x.id).concat(m.mid));
  const no = (conv === "team" ? teamMembers() : [member(conv)]).filter(x => x && !ids.has(x.id) && x.id !== state.me);
  return `<p class="eyebrow">Message de ${esc((member(m.mid) || {}).name || "?")} · ${esc(chatTime(m.ts))}</p><h3 id="sheet-h" style="margin-top:6px">👁️ Vu par ${yes.length}</h3>
    <div class="seen-list">${yes.map(x => `<div class="seen-li" data-act="prof" data-id="${esc(x.id)}" role="button">${avatar(x)}<b>${esc(x.name)}</b><span class="xs muted">✓ vu</span></div>`).join("") || `<p class="small muted">Personne pour l'instant.</p>`}</div>
    ${no.length ? `<p class="lbl" style="margin-top:12px">Pas encore vu</p><div class="seen-list">${no.map(x => `<div class="seen-li off">${avatar(x)}<b>${esc(x.name)}</b></div>`).join("")}</div>` : ""}
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
/* ---------- liste des conversations (accueil du tchat) ---------- */
function relTime(ts) {
  const d = Date.now() - ts;
  if (d < 60e3) return "à l'instant";
  if (d < 3600e3) return Math.floor(d / 60e3) + " min";
  if (d < 864e5) return Math.floor(d / 3600e3) + " h";
  if (d < 7 * 864e5) return Math.floor(d / 864e5) + " j";
  return new Date(ts).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
function msgPreview(m) {
  if (!m) return "";
  if (m.t) return m.t.replace(/\s+/g, " ");
  if (m.media) return m.media.gif ? "GIF" : m.media.kind === "video" ? "🎬 Vidéo" : m.media.kind === "audio" ? "🎤 Message vocal" + (m.media.dur ? " (" + audDur(m.media.dur) + ")" : "") : "📷 Photo";
  if (m.gif) return "GIF"; if (m.sticker) return "🖼️ Autocollant"; if (m.poll) return "📊 " + m.poll.q;
  return "…";
}
function inboxConvs() {
  const g = curGroup();
  return ["team", ...teamMembers().filter(m => m.id !== state.me).map(m => m.id)].map(c => {
    const list = chatList(c), last = list[list.length - 1] || null, m = c === "team" ? null : member(c);
    const ping = c === "team" && (state.chat || []).some(x => mentionsMe(x) && x.ts > (state.chatSeen || 0));
    const now = Date.now(), typing = Object.entries(typers).filter(([mid, x]) => x.until > now && (c === "team" ? !x.to : x.to === state.me && mid === c)).map(([mid]) => (member(mid) || {}).name).filter(Boolean);
    return { c, m, name: c === "team" ? g.name : m.name, last, ts: last ? last.ts : 0, unread: unreadOf(c), ping, typing };
  }).sort((a, b) => (b.ts - a.ts) || (a.c === "team" ? -1 : b.c === "team" ? 1 : a.name.localeCompare(b.name)));
}
function inboxRows(q) {
  const nq = faqNorm(q || "").trim();
  const rows = inboxConvs().filter(x => !nq || faqNorm(x.name).includes(nq) || (x.c === "team" && "equipe groupe team".includes(nq)));
  if (!rows.length) return `<p class="small muted" style="padding:16px 4px">Personne ne s'appelle « ${esc(q)} » dans le groupe.</p>`;
  return rows.map(x => {
    const av = x.c === "team" ? `<span class="ib-team">${esc((x.name || "?").charAt(0).toUpperCase())}<i>👥</i></span>` : avatar(x.m);
    const who = x.last ? (x.last.mid === state.me ? "Toi : " : x.c === "team" ? ((member(x.last.mid) || {}).name || "?") + " : " : "") : "";
    const prev = x.typing.length ? `<span class="ib-typing">${esc(x.typing.join(", "))} ${x.typing.length > 1 ? "écrivent" : "écrit"}…</span>`
      : x.last ? esc(who + msgPreview(x.last)) : `<span class="ib-none">${x.c === "team" ? "Dis bonjour à l'équipe 👋" : "Démarrer une discussion privée"}</span>`;
    const badge = x.ping ? `<i class="ib-badge">@</i>` : x.unread ? `<i class="ib-badge">${x.unread > 99 ? "99+" : x.unread}</i>` : "";
    return `<button type="button" class="ib-row${x.unread ? " unread" : ""}" data-act="conv" data-id="${esc(x.c)}" aria-label="${esc(x.name)}${x.unread ? ", " + x.unread + " non lus" : ""}">
      <span class="ib-av">${av}</span>
      <span class="ib-mid"><b>${x.c === "team" ? "" : "🔒 "}${esc(x.name)}${x.m && availOf(x.m) ? ` <span class="ib-av-s" title="${esc(AVAIL[availOf(x.m)][1])}">${AVAIL[availOf(x.m)][0]}</span>` : ""}</b><span class="ib-prev">${prev}</span></span>
      <span class="ib-side">${x.ts ? `<time>${esc(relTime(x.ts))}</time>` : ""}${badge}</span></button>`;
  }).join("");
}
function inboxView(head) {
  return head + chatNotifCard() + roomRow() + `<label class="ib-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="ib-q" placeholder="Rechercher un pote" autocomplete="off" aria-label="Rechercher une conversation"></label>
    <div class="ib-list" id="chat-inbox">${inboxRows("")}</div>`;
}
document.addEventListener("input", e => { if (e.target && e.target.id === "ib-q") { const l = $("#chat-inbox"); if (l) l.innerHTML = inboxRows(e.target.value); } });
function markSeen(conv) {
  const last = Math.max(0, ...chatList(conv).map(x => x.ts));
  seenReport(conv, Math.max(0, ...chatList(conv).filter(x => x.ok).map(x => x.ts)));
  if (conv === "team") state.chatSeen = Math.max(state.chatSeen || 0, last);
  else (state.dmSeen = state.dmSeen || {})[conv] = Math.max((state.dmSeen || {})[conv] || 0, last);
}
function viewChat() {
  if (!state.me) return onboarding();
  const g = curGroup(), conv = convOf(), inbox = chatInbox || isPending();
  if (!inbox) markSeen(conv); save(true);
  setTimeout(() => { fitDock(); sendBtnMode(); updateChatBadge(); if (!inbox) chatScrollEnd(false); chatFetch(); emojiFetch(); suggFetch(); try { if (NATIVE && NATIVE.clearNotifs) NATIVE.clearNotifs(); } catch (e) {} }, 30);
  const title = inbox ? `<div><p class="eyebrow" style="margin-top:12px">Tchat · ${esc(g.name)}</p><h1 style="margin-top:6px">Messages</h1></div>`
    : `<button type="button" class="ch-back" data-act="inbox" aria-label="Retour aux conversations"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><div class="ch-who">${conv === "team" ? `<span class="ib-team sm">${esc((g.name || "?").charAt(0).toUpperCase())}</span>` : `<span data-act="prof" data-id="${esc(conv)}" role="button" aria-label="Voir son profil">${avatar(member(conv))}</span>`}<div><h1 class="ch-title">${conv === "team" ? esc(g.name) : esc(member(conv).name)}</h1><p class="xs muted">${conv === "team" ? `👥 ${teamMembers().length} membres` : "🔒 Privé · seuls vous deux"}</p></div></div>`;
  let h = `<div class="chat-head${inbox ? "" : " in-conv"}">${title}<button type="button" class="chat-bell${dndActive() ? " on" : ""}" data-act="notifset" aria-label="Réglages des notifications">${dndActive() ? "🌙" : nconf().only ? "📣" : "🔔"}</button>${inbox ? `<button type="button" class="chat-bell" data-act="sugg" aria-label="Boîte à idées">💡${suggNew() ? `<i class="sg-dot">${suggNew()}</i>` : ""}</button>` : `<button type="button" class="chat-bell call-b" data-act="callstart" data-v="audio" aria-label="Appel vocal">📞</button><button type="button" class="chat-bell call-b" data-act="callstart" data-v="video" aria-label="Appel vidéo">🎥</button>`}</div>${dndActive() ? `<p class="xs" style="color:var(--violet,#a78bfa);margin-top:4px">🌙 Ne pas déranger ${esc(dndLabel())}</p>` : ""}`;
  if (isPending()) return h + `<div class="card"><p class="small muted">Tu pourras lire et écrire dès que ${esc(leaderName())} t'aura accepté dans le groupe.</p></div>`;
  if (inbox) return inboxView(h);
  h += pinBar() + `<div class="chat-list" id="chat-list" aria-live="polite">${chatMsgsHtml(conv)}</div>
    <div class="chat-dock">
      <div class="mention-box" id="mention-box" hidden></div>
      <div class="typing" id="typing" aria-live="polite">${typingHtml()}</div>
      ${chatEdit ? `<div class="reply-bar edit"><div><b>✏️ Modifier ton message</b><span>${esc(chatEdit.t.slice(0, 80))}</span></div><button type="button" data-act="editx" aria-label="Annuler la modification">✕</button></div>` : ""}
      ${chatReply && !chatEdit ? `<div class="reply-bar"><div><b>↩️ Réponse à ${esc((member(chatReply.mid) || {}).name || "")}</b><span>${esc((chatReply.t || (chatReply.media ? "📷 média" : chatReply.poll ? "📊 " + chatReply.poll.q : "GIF")).slice(0, 80))}</span></div><button type="button" data-act="replyx" aria-label="Annuler la réponse">✕</button></div>` : ""}
      ${conv === "team" && !chatReply && !chatEdit ? `<div class="chat-quick">${CHAT_QUICK.map(q => `<button type="button" data-act="chatq" data-v="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : ""}
      <div class="chat-bar"><button type="button" class="chat-att" data-act="chatattach" aria-label="Photo, vidéo, GIF ou sondage"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" class="chat-att" data-act="emopick" aria-label="Émojis et autocollants"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2"/><path d="M9 9.8h.01M15 9.8h.01" stroke-width="2.8"/></svg></button><textarea id="chat-in" rows="1" maxlength="1000" placeholder="${conv === "team" ? "Message" : `Message à ${esc(member(conv).name)}`}" aria-label="Message" enterkeyhint="send">${esc(chatDraft)}</textarea>
      <button type="button" class="chat-send" data-act="chatsend" aria-label="Envoyer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></div>
    </div>`;
  return h;
}
function chatScrollEnd(smooth) { if (tab !== "chat") return; window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? "smooth" : "auto" }); }
function chatRefresh(force, scroll) {
  const ib = $("#chat-inbox");
  if (ib && tab === "chat") { const q = ($("#ib-q") || {}).value || ""; ib.innerHTML = inboxRows(q); updateChatBadge(); return; }
  const el = $("#chat-list"); if (!el || tab !== "chat") { updateChatBadge(); return; }
  const atEnd = scroll || force || (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160);
  const conv = convOf();
  el.innerHTML = chatMsgsHtml(conv); fitDock();
  if (!document.hidden) markSeen(conv);
  updateChatBadge();
  if (atEnd) chatScrollEnd(true);
}
function chatGrow(t) { t.style.height = "auto"; t.style.height = Math.min(120, t.scrollHeight) + "px"; fitDock(); }
function updateChatBadge() {
  const b = document.querySelector('.tabs [data-tab="chat"]'); if (!b) return;
  const n = chatUnread(), ping = (state.chat || []).some(x => mentionsMe(x) && x.ts > (state.chatSeen || 0));
  let s = b.querySelector(".badge");
  if (!n) { if (s) s.remove(); return; }
  if (!s) { s = document.createElement("span"); s.className = "badge"; b.appendChild(s); }
  s.textContent = ping ? "@" : n > 9 ? "9+" : n;
}
function msgMenu(id) {
  const conv = convOf(), m = rawList(conv).find(x => x.id === id); if (!m) return "";
  const who = member(m.mid) || { name: "?" };
  return `<p class="eyebrow">${esc(who.name)} · ${esc(chatTime(m.ts))}</p>${m.ok ? reactBar(id) : ""}${m.t ? `<p class="small" style="margin-top:6px;max-height:4.4em;overflow:hidden">${esc(m.t)}</p>` : ""}
    <div class="att-opts">${m.ok ? `<button type="button" class="att-opt" data-act="seenwho" data-id="${esc(id)}"><span>👁️</span><b>Vu par ${seenBy(conv, m).length}${conv === "team" ? " / " + teamMembers().filter(x => x.id !== m.mid && x.id !== state.me).length : ""}</b></button>` : ""}<button type="button" class="att-opt" data-act="msgreply" data-id="${esc(id)}"><span>↩️</span><b>Répondre</b></button>
    ${m.mid === state.me && m.ok && m.t && !m.poll ? `<button type="button" class="att-opt" data-act="msgedit" data-id="${esc(id)}"><span>✏️</span><b>Modifier</b></button>` : ""}
    ${conv === "team" && m.ok ? (state.pinMsg && state.pinMsg.id === id ? `<button type="button" class="att-opt" data-act="msgunpin" data-id="${esc(id)}"><span>📌</span><b>Désépingler</b></button>` : `<button type="button" class="att-opt" data-act="msgpin" data-id="${esc(id)}"><span>📌</span><b>Épingler en haut du tchat</b></button>`) : ""}
    ${conv === "team" && m.ok && m.t && !m.poll ? `<button type="button" class="att-opt" data-act="msglegend" data-id="${esc(id)}"><span>⭐</span><b>Légende (mur du groupe)</b></button>` : ""}
    ${m.t ? `<button type="button" class="att-opt" data-act="msgcopy" data-id="${esc(id)}"><span>📋</span><b>Copier le texte</b></button>` : ""}
    ${conv === "team" && m.mid !== state.me && member(m.mid) ? `<button type="button" class="att-opt" data-act="conv" data-id="${esc(m.mid)}"><span>🔒</span><b>Écrire en privé à ${esc(who.name)}</b></button>` : ""}
    ${conv === "team" && m.mid !== state.me && member(m.mid) ? `<button type="button" class="att-opt" data-act="msgping" data-id="${esc(m.mid)}"><span>📣</span><b>Mentionner ${esc(who.name)}</b></button>` : ""}
    ${m.mid === state.me ? `<button type="button" class="att-opt danger" data-act="msgdel" data-id="${esc(id)}"><span>🗑️</span><b>Supprimer pour tout le monde</b></button>` : ""}</div>`;
}
/* ---------- @mentions : suggestions pendant la frappe ---------- */
function mentionToken(t) { const v = t.value.slice(0, t.selectionStart || t.value.length), m = /(^|\s)@([\p{L}\p{N}_-]*)$/u.exec(v); return m ? m[2] : null; }
function mentionSuggest(t) {
  const box = $("#mention-box"); if (!box) return;
  const tok = convOf() === "team" ? mentionToken(t) : null;
  if (tok === null) { box.hidden = true; return; }
  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(), q = norm(tok);
  const opts = [{ id: "all", name: "everyone", label: "Tout le monde" }].concat(teamMembers().filter(m => m.id !== state.me).map(m => ({ id: m.id, name: m.name.replace(/\s+/g, ""), label: m.name, m })))
    .filter(o => !q || norm(o.name).startsWith(q) || norm(o.label).startsWith(q)).slice(0, 6);
  if (!opts.length) { box.hidden = true; return; }
  box.innerHTML = opts.map(o => `<button type="button" data-act="mentionpick" data-v="${esc(o.name)}">${o.m ? avatar(o.m) : `<span class="av" style="background:var(--lime)">@</span>`}<b>@${esc(o.name)}</b><small>${esc(o.label)}</small></button>`).join("");
  box.hidden = false;
}
function mentionPick(name) {
  const t = $("#chat-in"); if (!t) return;
  const pos = t.selectionStart || t.value.length, before = t.value.slice(0, pos).replace(/@([\p{L}\p{N}_-]*)$/u, "@" + name + " ");
  t.value = before + t.value.slice(pos); chatDraft = t.value; t.focus(); t.setSelectionRange(before.length, before.length); chatGrow(t);
  const box = $("#mention-box"); if (box) box.hidden = true;
}
document.addEventListener("input", e => { if (e.target && e.target.id === "chat-in") { chatDraft = e.target.value; chatGrow(e.target); sendBtnMode(); if (!emoSuggest(e.target)) mentionSuggest(e.target); } });
document.addEventListener("keydown", e => { if (e.target && e.target.id === "chat-in" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); chatSend(e.target.value); } });
setInterval(() => { if (tab === "chat" && !document.hidden) chatFetch(); }, 20000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && tab === "chat") { chatFetch(); chatRefresh(); } });

/* ---------- sondages ---------- */
function pollSheet() {
  return `<p class="eyebrow">Tchat</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">📊 Nouveau sondage</h3>
    <label class="lbl" for="poll-q" style="margin-top:12px">Question</label><input class="input" id="poll-q" maxlength="200" placeholder="Ex. Séance à quelle heure demain ?">
    <p class="lbl" style="margin-top:12px">Réponses</p><div id="poll-os" style="display:grid;gap:6px">${[1, 2, 3].map(i => `<input class="input poll-in" maxlength="80" placeholder="Réponse ${i}${i > 2 ? " (facultatif)" : ""}">`).join("")}</div>
    <button type="button" class="btn ghost sm" style="margin-top:8px" data-act="polladd">＋ Ajouter une réponse</button>
    <label class="row small" style="min-height:44px;margin-top:6px"><input type="checkbox" id="poll-multi"> Plusieurs choix possibles</label>
    <div class="acts"><button type="button" class="btn primary" data-act="pollgo">Envoyer le sondage</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`;
}
function pollCreate() {
  const q = (($("#poll-q") || {}).value || "").trim(), o = [...document.querySelectorAll(".poll-in")].map(x => x.value.trim()).filter(Boolean);
  if (!q) { toast("Écris la question"); return; } if (o.length < 2) { toast("Il faut au moins 2 réponses"); return; }
  const multi = !!($("#poll-multi") || {}).checked;
  closeSheet(null); if (convOf() !== "team") state.chatConv = "team"; chatInbox = false;
  chatSend("", { poll: { q, o: o.slice(0, 8), multi }, re: null });
}
function pollVote(pid, i) {
  const m = (state.chat || []).find(x => x.id === pid && x.poll); if (!m || !m.ok) return;
  const cur = pollVotes(pid)[state.me] || [];
  let o = m.poll.multi ? (cur.includes(i) ? cur.filter(x => x !== i) : cur.concat(i)) : (cur.includes(i) && cur.length === 1 ? [] : [i]);
  // affichage tout de suite, confirmé par le serveur
  state.chat.push({ id: "v" + uid(), mid: state.me, t: "", ts: Date.now(), vote: { p: pid, o }, ok: false });
  chatRefresh(); vib(15);
  chatSend("", { vote: { p: pid, o }, re: null });
}

/* ---------- GIF ---------- */
let gifTimer = null;
function gifHtml(g) {
  const ratio = g.w && g.h ? `aspect-ratio:${g.w}/${g.h};` : "";
  return g.mp4 ? `<div class="msg-gif" style="${ratio}"><video src="${esc(g.mp4)}" autoplay loop muted playsinline></video><span>GIF</span></div>`
    : `<div class="msg-gif" style="${ratio}"><img src="${esc(g.url)}" alt="GIF" loading="lazy"><span>GIF</span></div>`;
}
function gifSheet() {
  return `<p class="eyebrow">Tchat</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">GIF</h3>
    <input class="input" id="gif-q" placeholder="Cherche un GIF… (muscu, bravo, lol)" style="margin-top:10px" autocomplete="off">
    <div class="gif-grid" id="gif-grid"><p class="small muted">Chargement…</p></div>
    <label for="chat-gifin" class="btn ghost block" style="margin-top:10px">🖼️ Envoyer un GIF de ma galerie</label>`;
}
async function gifSearch(q) {
  const grid = $("#gif-grid"); if (!grid) return;
  try {
    const r = await fetch(`${GIF_API}?q=${encodeURIComponent(q || "")}`), j = await r.json();
    if (j.nokey) {
      grid.innerHTML = isLeader() ? `<div class="card" style="grid-column:1/-1"><p class="small"><b>Active la recherche de GIF (une fois pour tout le groupe)</b></p><p class="xs muted" style="margin-top:4px">Crée une clé gratuite sur developers.giphy.com (Create an App › API), puis colle-la ici. Elle reste sur notre serveur.</p><div class="row" style="margin-top:8px"><input class="input" id="gif-key" placeholder="Clé Giphy" autocomplete="off" style="flex:1"><button type="button" class="btn primary sm" data-act="gifkey">OK</button></div></div>`
        : `<p class="small muted" style="grid-column:1/-1">La recherche de GIF n'est pas encore activée : ${esc(leaderName())} doit l'activer. En attendant, envoie un GIF de ta galerie.</p>`;
      return;
    }
    const gifs = j.gifs || [];
    grid.innerHTML = gifs.length ? gifs.map((g, i) => `<button type="button" class="gif-it" data-act="gifpick" data-v="${i}" style="aspect-ratio:${g.w || 1}/${g.h || 1}"><img src="${esc(g.prev)}" alt="${esc(g.title)}" loading="lazy"></button>`).join("") : `<p class="small muted" style="grid-column:1/-1">Aucun GIF pour « ${esc(q)} ».</p>`;
    window.__gifs = gifs;
  } catch (e) { grid.innerHTML = `<p class="small muted" style="grid-column:1/-1">Pas de connexion.</p>`; }
}
document.addEventListener("input", e => { if (e.target && e.target.id === "gif-q") { clearTimeout(gifTimer); gifTimer = setTimeout(() => gifSearch(e.target.value.trim()), 400); } });
async function gifKeySave() {
  const k = (($("#gif-key") || {}).value || "").trim(); if (!k) return;
  try {
    const r = await fetch(`${GIF_API}/key/${grpKey()}/${encodeURIComponent(state.me)}`, { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify({ key: k }) });
    if (r.ok) { toast("Recherche de GIF activée pour tout le groupe ✓"); gifSearch(""); } else toast((await r.json().catch(() => ({}))).error === "invalid" ? "Clé refusée par Giphy" : "Impossible d'enregistrer la clé");
  } catch (e) { toast("Pas de connexion"); }
}

/* ---------- notifications du tchat ---------- */
function chatNotifCard() {
  const ns = notifState();
  if (NATIVE) {
    const nv = typeof NATIVE.nativeVersion === "function" ? NATIVE.nativeVersion() : 0;
    if (ns !== "granted" || !state.notif.on) return `<div class="card chat-nc"><div><b>🔔 Sois prévenu quand un pote écrit</b><p class="xs muted">Active les notifications de l'appli.</p></div><button type="button" class="btn primary sm" data-act="notif">Activer</button></div>`;
    if (nv && nv < 16) return `<div class="card chat-nc"><div><b>⚡ Nouvelle appli Android</b><p class="xs muted">Notifs regroupées comme Discord, Ne pas déranger, appareil photo. À installer une fois.</p></div><button type="button" class="btn primary sm" data-act="getapk">Installer</button></div>`;
    if (typeof NATIVE.batteryOk === "function" && !NATIVE.batteryOk() && !state.battSkip) return `<div class="card chat-nc"><div><b>🔋 Même téléphone en veille</b><p class="xs muted">Autorise l'appli à rester connectée (réglage batterie) pour recevoir les messages à l'instant.</p></div><button type="button" class="btn primary sm" data-act="battery">Autoriser</button></div>`;
    return "";
  }
  if (ns === "install") return `<div class="card chat-nc"><div><b>🔔 Notifications sur iPhone</b><p class="xs muted">Ajoute d'abord l'appli à l'écran d'accueil (Partager › « Sur l'écran d'accueil »), puis ouvre-la depuis l'icône.</p></div></div>`;
  if (ns === "unsupported" || ns === "denied") return ns === "denied" ? `<div class="card chat-nc"><div><b>🔕 Notifications bloquées</b><p class="xs muted">Autorise-les dans les réglages du téléphone pour être prévenu des messages.</p></div></div>` : "";
  if (ns !== "granted" || !state.notif.on || !(state.subs[state.me] && state.subs[state.me].k)) return `<div class="card chat-nc"><div><b>🔔 Sois prévenu quand un pote écrit</b><p class="xs muted">Même quand l'appli est fermée.</p></div><button type="button" class="btn primary sm" data-act="notif">Activer</button></div>`;
  return "";
}
function openTab(t) {
  if (!state.me || !t) return;
  const [tb, id] = String(t).split(":");
  if (tb === "chat") { state.chatConv = id && member(id) ? id : "team"; chatReply = null; chatInbox = false; }
  go(tb === "chat" ? "chat" : tb);
}
window.__openTab = t => t === "run" ? (G ? runShow("run") : runOpen()) : openTab(t);
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.goTab) openTab(e.data.goTab); });
setTimeout(() => { try { const t = new URLSearchParams(location.search).get("tab"); if (t && state.me) openTab(t); } catch (e) {} }, 400);

/* ---------- photos et vidéos ---------- */
const MEDIA_API = OFQ_API + "media/";
const MEDIA_PART = 3000000, MEDIA_MAX = 200 * 1024 * 1024;
const mediaUrl = id => `${MEDIA_API}${grpKey()}/${id}`;
function mediaId() { return Date.now().toString(36).padStart(8, "0") + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }
const audDur = d => `${Math.floor((+d || 0) / 60)}:${String(Math.round((+d || 0) % 60)).padStart(2, "0")}`;
/* ---------- messages vocaux : lecture ---------- */
let audEl = null, audId = null, audRaf = 0;
function audStop() { if (audEl) { audEl.pause(); } const b = audId && document.querySelector(`.msg-aud[data-id="${audId}"]`); if (b) { b.classList.remove("playing"); b.style.setProperty("--p", "0%"); } audId = null; cancelAnimationFrame(audRaf); }
function audToggle(b) {
  const id = b.dataset.id;
  if (audId === id && audEl && !audEl.paused) { audEl.pause(); b.classList.remove("playing"); return; }
  if (audId !== id) { audStop(); audEl = new Audio(b.dataset.src); audEl.preload = "auto"; audId = id; audEl.onended = () => audStop(); audEl.onerror = () => { toast("Vocal illisible sur ce téléphone"); audStop(); }; }
  audEl.play().then(() => {
    const step = () => { const el = document.querySelector(`.msg-aud[data-id="${audId}"]`); if (!el || !audEl) return; el.classList.add("playing"); const d = audEl.duration && isFinite(audEl.duration) ? audEl.duration : 0; el.style.setProperty("--p", d ? (audEl.currentTime / d * 100).toFixed(1) + "%" : "0%"); const t = el.querySelector(".aud-t"); if (t) t.textContent = audDur(audEl.currentTime); if (!audEl.paused) audRaf = requestAnimationFrame(step); };
    step();
  }).catch(() => toast("Touche encore pour écouter"));
}
/* ---------- messages vocaux : enregistrement ---------- */
let rec = null;
function recMime() { const c = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"]; try { return c.find(x => window.MediaRecorder && MediaRecorder.isTypeSupported(x)) || ""; } catch (e) { return ""; } }
async function recStart() {
  if (rec || !canWrite()) return;
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast("Ton téléphone ne permet pas d'enregistrer ici"); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) {
    const nv = (() => { try { return NATIVE && typeof NATIVE.nativeVersion === "function" ? +NATIVE.nativeVersion() : 0; } catch (x) { return 0; } })();
    if (NATIVE && nv < 18) { openSheet(`<h3 id="sheet-h">🎤 Installe la nouvelle appli</h3><p class="small muted" style="margin-top:8px">Ton appli Android est trop ancienne pour utiliser le micro. Installe la version 18 une fois (elle remplace l'ancienne, tes données restent).</p><div class="acts"><a class="btn primary" href="${esc(APP_SITE)}OnFaitQuoi.apk">Télécharger l'appli</a><button type="button" class="btn ghost" data-close>Plus tard</button></div>`); return; }
    toast("Autorise le micro pour envoyer un vocal (Réglages du téléphone)"); return;
  }
  const mime = recMime(), mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined), chunks = [];
  rec = { mr, stream, chunks, t0: Date.now(), levels: [], cancel: false, conv: convOf() };
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an); const buf = new Uint8Array(an.fftSize); rec.ac = ac;
    rec.iv = setInterval(() => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); rec.levels.push(Math.min(9, Math.round(m / 128 * 18))); recUi(); }, 100);
  } catch (e) { rec.iv = setInterval(recUi, 250); }
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.onstop = () => recDone();
  mr.start(500); vib(15); recUi(true);
  rec.max = setTimeout(() => recStop(false), 180000);
}
function recUi(first) {
  const bar = $(".chat-bar"); if (!bar || !rec) return;
  let r = $("#rec-bar");
  if (!r) { r = document.createElement("div"); r.id = "rec-bar"; r.className = "rec-bar"; r.innerHTML = `<button type="button" class="rec-x" data-act="recx" aria-label="Annuler le vocal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"/></svg></button><span class="rec-dot"></span><b id="rec-t">0:00</b><span class="rec-w" id="rec-w"></span><button type="button" class="chat-send" data-act="recsend" aria-label="Envoyer le vocal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button>`; bar.after(r); bar.hidden = true; fitDock(); }
  const t = $("#rec-t"); if (t) t.textContent = audDur((Date.now() - rec.t0) / 1000);
  const w = $("#rec-w"); if (w) w.innerHTML = rec.levels.slice(-36).map(n => `<i style="height:${15 + n * 9}%"></i>`).join("");
}
function recStop(cancel) {
  if (!rec) return; rec.cancel = cancel; clearInterval(rec.iv); clearTimeout(rec.max);
  try { if (rec.mr.state !== "inactive") rec.mr.stop(); else recDone(); } catch (e) { recDone(); }
}
async function recDone() {
  const r = rec; if (!r) return; rec = null;
  r.stream.getTracks().forEach(t => t.stop()); try { r.ac && r.ac.close(); } catch (e) {}
  const rb = $("#rec-bar"); if (rb) rb.remove(); const bar = $(".chat-bar"); if (bar) bar.hidden = false; fitDock();
  const dur = (Date.now() - r.t0) / 1000;
  if (r.cancel) { toast("Vocal supprimé"); return; }
  if (dur < 0.8) { toast("Maintiens un peu plus longtemps : vocal trop court"); return; }
  const type = (r.mr.mimeType || r.chunks[0] && r.chunks[0].type || "audio/webm").split(";")[0];
  const blob = new Blob(r.chunks, { type });
  // forme d'onde résumée en 32 barres
  const L = r.levels.length ? r.levels : [3], wave = Array.from({ length: 32 }, (_, i) => { const a = Math.floor(i * L.length / 32), b = Math.max(a + 1, Math.floor((i + 1) * L.length / 32)); return Math.max(...L.slice(a, b)); }).join("");
  await chatAudio(blob, type, Math.round(dur), wave, r.conv);
}
async function chatAudio(blob, type, dur, wave, conv) {
  const me = member(state.me); if (!me) return;
  const arr = conv === "team" ? (state.chat = state.chat || []) : ((state.dms = state.dms || {})[conv] = (state.dms[conv] || []));
  const tmp = { id: uid() + uid().slice(0, 4), mid: me.id, t: "", ts: Date.now(), ok: false, sending: true, prog: .01 };
  if (conv !== "team") tmp.to = conv;
  if (chatReply) tmp.re = { id: chatReply.id, mid: chatReply.mid, t: (chatReply.t || "média").slice(0, 120) };
  const loc = { url: URL.createObjectURL(blob) }; localMedia.set(tmp.id, loc);
  const media = { kind: "audio", dur, wave };
  tmp.media = Object.assign({ id: "local0000000" }, media); arr.push(tmp); chatReply = null; chatRefresh(true, true);
  try {
    media.id = await uploadMedia(blob, type, p => { tmp.prog = Math.max(.02, p * .97); chatRefresh(); });
    tmp.media = Object.assign({}, media);
    await chatSend("", { media, re: tmp.re || null }, tmp);
  } catch (e) {
    tmp.sending = false; tmp.fail = true; tmp.prog = 0; loc.blob = blob; loc.type = type;
    toast("Vocal pas envoyé : vérifie ta connexion"); chatRefresh(true);
  }
}
function sendBtnMode() {
  if (rec) return;
  const b = $(".chat-bar .chat-send"), i = $("#chat-in"); if (!b || !i) return;
  const mic = !i.value.trim() && !chatEdit && !!window.MediaRecorder;
  if (b.classList.contains("mic") === mic) return;
  b.classList.toggle("mic", mic); b.setAttribute("aria-label", mic ? "Enregistrer un message vocal" : "Envoyer");
  b.innerHTML = mic ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
}
/* ---------- message épinglé ---------- */
function pinBar() {
  const p = state.pinMsg; if (!p || convOf() !== "team") return "";
  const m = chatList("team").find(x => x.id === p.id); if (!m) return "";
  return `<button type="button" class="pin-bar" data-act="pinjump" data-id="${esc(m.id)}"><span class="pin-ic">📌</span><span class="pin-tx"><b>Épinglé par ${esc((member(p.by) || {}).name || "?")}</b><span>${esc(((member(m.mid) || {}).name || "?") + " : " + msgPreview(m))}</span></span></button>`;
}
function pinAbsorb(j) { if (!j || !("pin" in j)) return false; const a = JSON.stringify(state.pinMsg || null), b = JSON.stringify(j.pin || null); if (a === b) return false; state.pinMsg = j.pin || null; return true; }
async function msgPinSet(id, on) {
  closeSheet(null);
  try {
    const url = `${CHAT_API}${grpKey()}/${encodeURIComponent(state.me)}`;
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify({ pin: { id, on } }) });
    if (!r.ok) throw new Error();
    const j = await r.json(); state.pinMsg = j.pin || null; save(true);
    publish({ k: "pin", pin: state.pinMsg });
    toast(on ? "📌 Message épinglé" : "Message désépinglé"); animate = false; render(true);
  } catch (e) { toast("Pas réussi : vérifie ta connexion"); }
}
function pinGot(d) { if (!d.from || !inRoster(d.from)) return; state.pinMsg = d.pin && d.pin.id ? d.pin : null; save(true); if (tab === "chat" && !chatInbox && convOf() === "team") { const pb = $(".pin-bar"), h = pinBar(); if (pb) { if (h) pb.outerHTML = h; else pb.remove(); } else if (h) { const l = $("#chat-list"); if (l) l.insertAdjacentHTML("beforebegin", h); } } }
function mediaHtml(m) {
  const md = m.media, loc = localMedia.get(m.id) || {}, src = loc.url || mediaUrl(md.id), ratio = md.w && md.h ? `aspect-ratio:${md.w}/${md.h};` : "";
  if (md.kind === "audio") {
    const w = (md.wave || "").padEnd(32, "2").slice(0, 32).split("").map(n => +n);
    return transWrap(m, src, `<div class="msg-aud" data-act="audplay" data-id="${esc(m.id)}" data-src="${esc(src)}" role="button" aria-label="Écouter le message vocal (${audDur(md.dur)})"><span class="aud-btn"><svg class="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="i-pause" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></span><span class="aud-w">${w.map(n => `<i style="height:${18 + n * 9}%"></i>`).join("")}</span><span class="aud-t">${audDur(md.dur)}</span></div>`);
  }
  if (md.kind === "image") return `<span class="msg-img" data-act="chatimg" data-src="${esc(src)}" role="button" style="${ratio}" aria-label="Agrandir la photo"><img src="${esc(src)}" alt="Photo" loading="lazy" decoding="async">${md.gif ? "<i>GIF</i>" : ""}</span>`;
  const poster = loc.poster || (md.poster ? mediaUrl(md.poster) : "");
  return `<div class="msg-vid" style="${ratio}" data-act="noop"><video src="${esc(src)}"${poster ? ` poster="${esc(poster)}"` : ""} controls playsinline preload="${poster ? "none" : "metadata"}"></video>${md.dur ? `<span class="vdur">${Math.floor(md.dur / 60)}:${String(Math.round(md.dur % 60)).padStart(2, "0")}</span>` : ""}</div>`;
}
async function uploadMedia(blob, type, onProg) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error("upload: pas de fichier");
  const id = mediaId(), size = blob.size, total = Math.max(1, Math.ceil(size / MEDIA_PART));
  for (let p = 0; p < total; p++) {
    const part = blob.slice(p * MEDIA_PART, Math.min(size, (p + 1) * MEDIA_PART));
    let ok = false;
    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        const r = await fetch(`${MEDIA_API}${grpKey()}/${encodeURIComponent(state.me)}?id=${id}&part=${p}&total=${total}&size=${size}&type=${encodeURIComponent(type)}`, { method: "POST", headers: { "x-ofq-key": state.wkey, "Content-Type": "application/octet-stream" }, body: part });
        if (r.status === 403) throw Object.assign(new Error("locked"), { fatal: true });
        ok = r.ok;
      } catch (e) { if (e.fatal) throw e; }
      if (!ok) await new Promise(res => setTimeout(res, 1200 * (attempt + 1)));
    }
    if (!ok) throw new Error("upload");
    if (onProg) onProg((p + 1) / total);
  }
  return id;
}
function loadImg(url) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
async function shrinkImage(file, max = 1600, q = .82) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url), s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s), c = document.createElement("canvas");
    c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0, w, h);
    const blob = await new Promise(res => c.toBlob(res, "image/jpeg", q));
    return { blob: blob || file, w, h };
  } finally { URL.revokeObjectURL(url); }
}
function videoInfo(file) {
  return new Promise(res => {
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    let done = false; const end = r => { if (done) return; done = true; res(r); };
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    v.onloadedmetadata = () => { try { v.currentTime = Math.min(.3, (v.duration || 1) / 3); } catch (e) { end({ w: v.videoWidth, h: v.videoHeight, dur: v.duration || 0, url }); } };
    v.onseeked = async () => {
      const w = v.videoWidth, h = v.videoHeight; let poster = null;
      try { const s = Math.min(1, 640 / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); poster = await new Promise(r => c.toBlob(r, "image/jpeg", .75)); } catch (e) {}
      end({ w, h, dur: v.duration || 0, poster, url });
    };
    v.onerror = () => end({ w: 0, h: 0, dur: 0, url });
    setTimeout(() => end({ w: v.videoWidth || 0, h: v.videoHeight || 0, dur: v.duration || 0, url }), 6000);
  });
}
async function chatMedia(file, caption) {
  const me = member(state.me); if (!file || !me) return;
  if (!canWrite()) return;
  const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name || "");
  const isVid = !isGif && (/^video\//.test(file.type) || /\.(mp4|mov|m4v|webm|3gp)$/i.test(file.name || ""));
  if (!isVid && !isGif && !/^image\//.test(file.type)) { toast("Ce fichier n'est ni une photo ni une vidéo"); return; }
  if (isVid && file.size > MEDIA_MAX) { toast(`Vidéo trop lourde (${Math.round(file.size / 1048576)} Mo, max 200) : coupe-la ou filme en 1080p`); return; }
  if (isGif && file.size > 12 * 1048576) { toast("GIF trop lourd (max 12 Mo)"); return; }
  caption = (caption != null ? caption : (($("#chat-in") || {}).value || chatDraft)).trim().slice(0, 1000);
  const conv = convOf(), arr = conv === "team" ? (state.chat = state.chat || []) : ((state.dms = state.dms || {})[conv] = (state.dms[conv] || []));
  const tmp = { id: uid() + uid().slice(0, 4), mid: me.id, t: caption, ts: Date.now(), ok: false, sending: true, prog: .01 };
  if (conv !== "team") tmp.to = conv;
  if (chatReply) tmp.re = { id: chatReply.id, mid: chatReply.mid, t: (chatReply.t || "média").slice(0, 120) };
  const loc = { file }; localMedia.set(tmp.id, loc);
  const show = () => { arr.push(tmp); chatDraft = ""; chatReply = null; const inp = $("#chat-in"); if (inp) { inp.value = ""; chatGrow(inp); } sendBtnMode(); chatRefresh(true, true); };
  try {
    let blob, type, media;
    if (isVid) {
      const info = await videoInfo(file);
      blob = file; type = file.type || "video/mp4"; loc.url = info.url; if (info.poster) loc.poster = URL.createObjectURL(info.poster);
      media = { kind: "video", w: info.w, h: info.h, dur: Math.round(info.dur || 0) };
      tmp.media = Object.assign({ id: "local0000000" }, media); show();
      if (info.poster) { try { media.poster = await uploadMedia(info.poster, "image/jpeg"); } catch (e) {} }
    } else if (isGif) {
      const img = await loadImg(URL.createObjectURL(file)).catch(() => ({ naturalWidth: 0, naturalHeight: 0 }));
      blob = file; type = "image/gif"; loc.url = URL.createObjectURL(file);
      media = { kind: "image", w: img.naturalWidth, h: img.naturalHeight, gif: 1 };
      tmp.media = Object.assign({ id: "local0000000" }, media); show();
    } else {
      const r = await shrinkImage(file);
      blob = r.blob; type = "image/jpeg"; loc.url = URL.createObjectURL(blob);
      media = { kind: "image", w: r.w, h: r.h };
      tmp.media = Object.assign({ id: "local0000000" }, media); show();
    }
    media.id = await uploadMedia(blob, type, p => { tmp.prog = Math.max(.02, p * .97); chatRefresh(); });
    tmp.media = Object.assign({}, media);
    await chatSend(caption, { media, re: tmp.re || null }, tmp);
    delete loc.file;
  } catch (e) {
    tmp.sending = false; tmp.fail = true; tmp.prog = 0; if (!arr.includes(tmp)) arr.push(tmp);
    toast(String(e.message) === "locked" ? "Envoi refusé : reconnecte-toi avec ton code" : "Photo/vidéo pas envoyée : vérifie ta connexion et touche-la pour réessayer");
    chatRefresh(true);
  }
}
/* les champs « fichier » vivent hors de l'écran (un rafraîchissement ne les efface pas pendant que l'appareil photo est ouvert) */
(function mediaInputs() {
  if (document.getElementById("chat-cam")) return;
  const d = document.createElement("div"); d.hidden = true; d.setAttribute("aria-hidden", "true");
  d.innerHTML = '<input type="file" id="chat-cam" accept="image/*" capture="environment"><input type="file" id="chat-film" accept="video/*" capture="environment"><input type="file" id="chat-gal" accept="image/*,video/*"><input type="file" id="chat-gifin" accept="image/gif">';
  document.body.appendChild(d);
})();
function attachSheet() {
  const team = convOf() === "team";
  return `<p class="eyebrow">Tchat</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">Envoyer…</h3>
    <div class="att-opts att-grid"><label for="chat-cam" class="att-opt"><span>📸</span><b>Photo</b></label><label for="chat-film" class="att-opt"><span>🎥</span><b>Filmer</b></label><label for="chat-gal" class="att-opt"><span>🖼️</span><b>Galerie</b></label>
    <button type="button" class="att-opt" data-act="gifopen"><span>🎞️</span><b>GIF</b></button>${team ? `<button type="button" class="att-opt" data-act="heure"><span>⏰</span><b>Heure de la salle</b></button>` : ""}${team ? `<button type="button" class="att-opt" data-act="pollopen"><span>📊</span><b>Sondage</b></button><button type="button" class="att-opt" data-act="pingall"><span>📣</span><b>@everyone</b></button>` : ""}</div>
    <p class="xs dim" style="margin-top:8px">Ce que tu as écrit dans la zone de texte part avec, en légende.</p>`;
}
document.addEventListener("change", e => {
  const t = e.target; if (!t || !["chat-cam", "chat-film", "chat-gal", "chat-gifin"].includes(t.id)) return;
  const f = t.files && t.files[0]; t.value = ""; if ($("#sheet").classList.contains("on")) closeSheet(null);
  if (f) { if (tab !== "chat") go("chat"); chatMedia(f); }
});
function imgViewer(src) { return `<div class="imgv"><img src="${esc(src)}" alt="Photo"></div><div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`; }

/* ---------- actions (appelées par handleAct) ---------- */
function chatAct(act, b) {
  if (chatAct2(act, b) || suggAct(act, b) || themeAct(act, b) || faqAct(act, b) || demoAct(act, b) || callAct(act, b) || v49Act(act, b) || v52Act(act, b) || v60Act(act, b) || v63Act(act, b) || v65Act(act, b) || v66Act(act, b) || v67Act(act, b) || v68Act(act, b) || v74Act(act, b) || v77Act(act, b) || v78Act(act, b) || v80Act(act, b) || v82Act(act, b) || runAct(act, b) || toolsAct(act, b) || featAct(act, b) || navAct(act, b)) return true;
  const id = b.dataset.id;
  if (act === "msgpin") { msgPinSet(id, true); return true; }
  if (act === "msgunpin") { msgPinSet(id, false); return true; }
  if (act === "pinjump") { const el = document.querySelector(`.msg-b[data-id="${id}"]`); if (el) { const mm = el.closest(".msg") || el; mm.scrollIntoView({ behavior: "smooth", block: "center" }); mm.classList.add("flash"); setTimeout(() => mm.classList.remove("flash"), 1600); } return true; }
  if (act === "audplay") { audToggle(b); return true; }
  if (act === "recx") { recStop(true); return true; }
  if (act === "recsend") { recStop(false); return true; }
  if (act === "inbox") { chatInbox = true; chatReply = null; chatEdit = null; animate = false; render(true); window.scrollTo(0, 0); return true; }
  if (act === "conv") { closeSheet(null); chatInbox = false; state.chatConv = id; chatReply = null; chatDraft = ""; save(true); if (tab !== "chat") go("chat"); else { animate = false; render(true); chatScrollEnd(false); } if (id !== "team") dmFetch(); return true; }
  if (act === "seenwho") { const h = seenSheet(id); if (h) openSheet(h); return true; }
  if (act === "msgmenu") { const h = msgMenu(id); if (h) openSheet(h); return true; }
  if (act === "msgmenu" && Date.now() - swipeAt < 500) return true;
  if (act === "msgreply") { closeSheet(null); chatReply = rawList(convOf()).find(x => x.id === id) || null; animate = false; render(true); chatScrollEnd(false); setTimeout(() => { const i = $("#chat-in"); if (i) i.focus(); }, 100); return true; }
  if (act === "msgedit") { closeSheet(null); const m = chatList(convOf()).find(x => x.id === id); if (!m) return true; chatEdit = { id, t: m.t }; chatReply = null; chatDraft = m.t; animate = false; render(true); setTimeout(() => { const i = $("#chat-in"); if (i) { i.value = m.t; chatGrow(i); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 80); return true; }
  if (act === "editx") { chatEdit = null; chatDraft = ""; animate = false; render(true); return true; }
  if (act === "replyx") { chatReply = null; animate = false; render(true); return true; }
  if (act === "msgcopy") { closeSheet(null); const m = rawList(convOf()).find(x => x.id === id); if (m) navigator.clipboard.writeText(m.t).then(() => toast("Copié"), () => toast("Copie impossible")); return true; }
  if (act === "msgdel") { closeSheet(null); ask("Supprimer ce message pour tout le monde ?", [{ label: "Supprimer", value: true, cls: "danger" }, { label: "Annuler", value: false }]).then(ok => { if (ok) chatDelete(id); }); return true; }
  if (act === "msgping") { closeSheet(null); const m = member(id); if (!m) return true; state.chatConv = "team"; chatInbox = false; chatDraft = (chatDraft ? chatDraft.trimEnd() + " " : "") + "@" + m.name.replace(/\s+/g, "") + " "; animate = false; render(true); setTimeout(() => { const i = $("#chat-in"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 100); return true; }
  if (act === "pingall") { closeSheet(null); chatDraft = "@everyone " + chatDraft; animate = false; render(true); setTimeout(() => { const i = $("#chat-in"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 100); return true; }
  if (act === "mentionpick") { mentionPick(b.dataset.v); return true; }
  if (act === "chatjump") { const el = document.getElementById("m-" + id); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1400); } return true; }
  if (act === "pollopen") { setTimeout(() => openSheet(pollSheet()), 260); return true; }
  if (act === "polladd") { const box = $("#poll-os"); if (box && box.children.length < 8) { box.insertAdjacentHTML("beforeend", `<input class="input poll-in" maxlength="80" placeholder="Réponse ${box.children.length + 1} (facultatif)">`); box.lastElementChild.focus(); } return true; }
  if (act === "pollgo") { pollCreate(); return true; }
  if (act === "pollvote") { pollVote(id, +b.dataset.v); return true; }
  if (act === "gifopen") { setTimeout(() => { openSheet(gifSheet()); gifSearch(""); }, 260); return true; }
  if (act === "gifpick") { const g = (window.__gifs || [])[+b.dataset.v]; closeSheet(null); if (g) chatSend((($("#chat-in") || {}).value || chatDraft).trim(), { gif: { url: g.url, mp4: g.mp4, w: g.w, h: g.h } }); return true; }
  if (act === "gifkey") { gifKeySave(); return true; }
  return false;
}
// les actions qui restent dans la feuille ouverte
["polladd", "pollgo", "gifkey", "mentionpick"].forEach(a => KEEP_SHEET.add(a));


/* ---------- réactions ---------- */
const REACT_BASE = ["👍", "❤️", "😂", "🔥", "💪", "😮", "😢", "🙏"];
function reactsOf(id) {
  const st = {}; // e -> Set(mid)
  [...(state.chat || []), ...Object.values(state.dms || {}).flat()].filter(x => x.react && x.react.id === id).sort((a, b) => a.ts - b.ts).forEach(x => {
    const s = st[x.react.e] = st[x.react.e] || new Set();
    if (x.react.on) s.add(x.mid); else s.delete(x.mid);
  });
  return Object.entries(st).filter(([, s]) => s.size).map(([e, s]) => ({ e, who: [...s] }));
}
function emoHtml(e) { if (/^:[a-z0-9_]{2,24}:$/.test(e)) { const c = customEmoji(e.slice(1, -1)); return c ? `<img class="cemo" src="${esc(mediaUrl(c.media))}" alt="${esc(e)}">` : esc(e); } return esc(e); }
function reactsHtml(m) {
  if (!m.ok) return "";
  const rs = reactsOf(m.id); if (!rs.length) return "";
  return `<div class="reacts">${rs.map(r => `<button type="button" class="rx${r.who.includes(state.me) ? " on" : ""}" data-act="react" data-id="${esc(m.id)}" data-v="${esc(r.e)}" title="${esc(r.who.map(w => (member(w) || {}).name).join(", "))}">${emoHtml(r.e)}<b>${r.who.length}</b></button>`).join("")}</div>`;
}
function reactBar(id) {
  const custom = (emojiLib().emojis || []).slice(-6).map(e => ":" + e.name + ":");
  return `<div class="rbar">${REACT_BASE.concat(custom).map(e => `<button type="button" data-act="react" data-id="${esc(id)}" data-v="${esc(e)}">${emoHtml(e)}</button>`).join("")}<button type="button" data-act="reactmore" data-id="${esc(id)}" aria-label="Plus d'émojis">＋</button></div>`;
}
function toggleReact(id, e) {
  closeSheet(null);
  const conv = convOf(), mine = reactsOf(id).find(r => r.e === e && r.who.includes(state.me));
  const tmp = { id: "r" + uid(), mid: state.me, t: "", ts: Date.now(), react: { id, e, on: !mine }, ok: false };
  if (conv === "team") (state.chat = state.chat || []).push(tmp); else ((state.dms = state.dms || {})[conv] = state.dms[conv] || []).push(tmp);
  chatRefresh(); vib(12);
  chatSend("", { react: { id, e, on: !mine }, re: null });
}

/* ---------- émojis et autocollants du groupe ---------- */
const EMOJI_API = OFQ_API + "emoji/";
const UNI = ["😀","😂","🤣","😅","😎","😍","🥲","😭","😡","🤯","🥶","🤡","💀","👀","🙄","😴","🤝","👏","🙌","👊","💪","🦾","🔥","💯","✅","❌","⚡","🏆","🥇","🎯","🍗","🥩","🍚","🥦","🥤","☕","💊","🏋️","🏃","🚴","🧘","😤","🫡","🤌","🫠","❤️","💔","🎉"];
let emoTab = "emoji", emoReactTarget = null, emoManage = false;
function emojiLib() { return state.emojiLib || { emojis: [], stickers: [] }; }
function customEmoji(n) { return (emojiLib().emojis || []).find(e => e.name === n); }
function isEmojiOnly(t) {
  if (!t) return false;
  const rest = t.replace(/:([a-z0-9_]{2,24}):/g, (a, n) => customEmoji(n) ? "" : a);
  return rest !== t && /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\u200d|\ufe0f|\s)*$/u.test(rest) && t.length < 120;
}
async function emojiFetch() {
  try { const r = await fetch(EMOJI_API + grpKey() + "?t=" + Date.now()); if (r.ok) { const j = await r.json(); const ch = JSON.stringify(j) !== JSON.stringify(state.emojiLib); state.emojiLib = j; if (ch) { save(true); chatRefresh(); } } } catch (e) {}
}
function emoSheet() {
  const lib = emojiLib(), react = !!emoReactTarget;
  const mineOrLeader = x => x.by === state.me || isLeader();
  let h = `<p class="eyebrow">${react ? "Réagir" : "Tchat"}</p><div class="emo-tabs">${react ? "" : `<button type="button" data-act="emotab" data-v="emoji" aria-pressed="${emoTab === "emoji"}">😀 Émojis</button><button type="button" data-act="emotab" data-v="sticker" aria-pressed="${emoTab === "sticker"}">🖼️ Autocollants</button>`}</div>`;
  if (emoTab === "sticker" && !react) {
    h += `<div class="stk-grid">${lib.stickers.map(s => `<button type="button" class="stk-it" data-act="${emoManage && mineOrLeader(s) ? "emodel" : "stksend"}" data-v="${esc(s.name)}" data-k="sticker"><img src="${esc(mediaUrl(s.media))}" alt=":${esc(s.name)}:" loading="lazy">${emoManage && mineOrLeader(s) ? "<i>✕</i>" : ""}<small>${esc(s.name)}</small></button>`).join("")}
      <label for="emo-file" class="stk-it add" data-kind="sticker" onclick="emoNewKind='sticker'"><span>＋</span><small>Créer</small></label></div>`;
  } else {
    h += `<p class="lbl" style="margin-top:10px">Émojis du groupe (${lib.emojis.length}/50)</p><div class="emo-grid">${lib.emojis.map(e => `<button type="button" data-act="${emoManage && mineOrLeader(e) ? "emodel" : "emoins"}" data-v=":${esc(e.name)}:" data-k="emoji" title=":${esc(e.name)}:"><img src="${esc(mediaUrl(e.media))}" alt=":${esc(e.name)}:" loading="lazy">${emoManage && mineOrLeader(e) ? "<i>✕</i>" : ""}</button>`).join("")}${react ? "" : `<label for="emo-file" class="emo-add" onclick="emoNewKind='emoji'">＋</label>`}</div>
      <p class="lbl" style="margin-top:10px">Classiques</p><div class="emo-grid uni">${UNI.map(e => `<button type="button" data-act="emoins" data-v="${e}">${e}</button>`).join("")}</div>`;
  }
  if (!react && (lib.emojis.length || lib.stickers.length)) h += `<button type="button" class="btn ghost sm" style="margin-top:10px" data-act="emomanage">${emoManage ? "Terminé" : "Gérer (supprimer)"}</button>`;
  return h;
}
let emoNewKind = "emoji";
(function emoInput() { if (document.getElementById("emo-file")) return; const i = document.createElement("input"); i.type = "file"; i.id = "emo-file"; i.accept = "image/*"; i.hidden = true; document.body.appendChild(i); })();
document.addEventListener("change", e => {
  if (!e.target || e.target.id !== "emo-file") return;
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  const url = URL.createObjectURL(f), kind = emoNewKind;
  window.__emoFile = f;
  openSheet(`<p class="eyebrow">${kind === "sticker" ? "Nouvel autocollant" : "Nouvel émoji"}</p><div style="display:grid;place-items:center;margin-top:10px"><img src="${url}" alt="" class="${kind === "sticker" ? "emo-prev stk" : "emo-prev"}"></div>
    <label class="lbl" for="emo-name" style="margin-top:12px">Nom (lettres, chiffres, _)</label><input class="input" id="emo-name" maxlength="24" placeholder="${kind === "sticker" ? "ex. riri_vener" : "ex. pompe"}" autocapitalize="off" autocomplete="off">
    <p class="xs dim" style="margin-top:6px">${kind === "sticker" ? "S'envoie en grand dans le tchat." : "S'utilise dans un message avec :nom: et dans les réactions."} L'image est recadrée en carré.</p>
    <div class="acts"><button type="button" class="btn primary" data-act="emocreate" data-k="${kind}">Créer</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
});
async function squareImage(file, size) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url), s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas");
    c.width = c.height = size;
    c.getContext("2d").drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return await new Promise(res => c.toBlob(res, "image/png"));
  } finally { URL.revokeObjectURL(url); }
}
async function emoCreate(kind) {
  const name = (($("#emo-name") || {}).value || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  const f = window.__emoFile;
  if (!f) return; if (!/^[a-z0-9_]{2,24}$/.test(name)) { toast("Nom : 2 à 24 lettres, chiffres ou _"); return; }
  if ((kind === "sticker" ? emojiLib().stickers : emojiLib().emojis).some(x => x.name === name)) { toast("Ce nom existe déjà"); return; }
  if (!canWrite()) return;
  const b = $('[data-act="emocreate"]'); if (b) { b.disabled = true; b.innerHTML = '<span class="spin"></span>Envoi…'; }
  try {
    const isGif = f.type === "image/gif" && f.size < 3 * 1048576;
    const blob = isGif ? f : await squareImage(f, kind === "sticker" ? 320 : 128);
    const media = await uploadMedia(blob, isGif ? "image/gif" : "image/png");
    const r = await fetch(EMOJI_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify({ add: { name, kind, media, gif: isGif } }) });
    const j = await r.json();
    if (!r.ok) { toast(j.error === "full" ? "Plus de place (50 émojis, 30 autocollants)" : j.error === "exists" ? "Ce nom existe déjà" : "Pas créé"); if (b) { b.disabled = false; b.textContent = "Créer"; } return; }
    state.emojiLib = j; save(true); closeSheet(null); toast(kind === "sticker" ? `Autocollant :${name}: créé ✓` : `Émoji :${name}: créé ✓ — écris :${name}:`);
    emoTab = kind; setTimeout(() => { openSheet(emoSheet()); }, 300); chatRefresh();
  } catch (e) { toast("Pas de connexion"); if (b) { b.disabled = false; b.textContent = "Créer"; } }
}
async function emoDelete(name, kind) {
  const ok = await ask(`Supprimer ${kind === "sticker" ? "l'autocollant" : "l'émoji"} :${name}: pour tout le groupe ?`, [{ label: "Supprimer", value: true, cls: "danger" }, { label: "Annuler", value: false }]); if (!ok) return;
  try { const r = await fetch(EMOJI_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify({ del: { name, kind } }) }); if (r.ok) { state.emojiLib = await r.json(); save(true); toast("Supprimé"); chatRefresh(); } else toast("Pas autorisé"); } catch (e) { toast("Pas de connexion"); }
}
function emoInsert(v) {
  if (emoReactTarget) { const id = emoReactTarget; emoReactTarget = null; toggleReact(id, v); return; }
  const t = $("#chat-in"); const add = v + " ";
  if (t) { const p = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, p) + add + t.value.slice(p); chatDraft = t.value; chatGrow(t); } else chatDraft += add;
  vib(8);
}

/* ---------- notifications : regroupées + Ne pas déranger ---------- */
function nconf() { return state.notifConf || {}; }
function dndActive() { const c = nconf(); if (c.off) return true; if (+c.dndUntil > Date.now()) return true; if (Array.isArray(c.quiet)) { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), [a, b] = c.quiet; if (a !== b && (a < b ? m >= a && m < b : m >= a || m < b)) return true; } return false; }
function dndLabel() { const c = nconf(); if (c.off) return "(toujours)"; if (+c.dndUntil > Date.now()) return "jusqu'à " + new Date(c.dndUntil).toLocaleString("fr-FR", { weekday: "short", hour: "2-digit", minute: "2-digit" }); if (Array.isArray(c.quiet)) return `(heures calmes ${fmtHM(c.quiet[0])}–${fmtHM(c.quiet[1])})`; return ""; }
const fmtHM = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
function applyNotifConf() {
  const c = nconf();
  try { if (NATIVE && typeof NATIVE.setConf === "function") NATIVE.setConf(JSON.stringify({ dndUntil: +c.dndUntil || 0, quiet: c.quiet || null, only: !!c.only, off: !!c.off, muteTeam: !!c.muteTeam })); } catch (e) {}
  save(true); schedulePush(400);
}
function notifSheet() {
  const c = nconf(), q = Array.isArray(c.quiet) ? c.quiet : null, until = +c.dndUntil > Date.now();
  return `<p class="eyebrow">Notifications du tchat</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">${dndActive() ? "🌙 Ne pas déranger" : "🔔 Notifications"}</h3>
    <p class="small muted" style="margin-top:6px">Comme Discord : une seule notif par conversation, qui se met à jour sans resonner.</p>
    <p class="lbl" style="margin-top:14px">Ne pas déranger</p>
    <div class="dnd-row">${[[60, "1 h"], [180, "3 h"], [480, "8 h"], ["morning", "Jusqu'à demain 8 h"]].map(([v, l]) => `<button type="button" data-act="dnd" data-v="${v}">${l}</button>`).join("")}</div>
    ${until || c.off ? `<button type="button" class="btn ghost block" style="margin-top:8px" data-act="dnd" data-v="0">Réactiver les notifications</button>` : ""}
    <p class="lbl" style="margin-top:14px">Je veux être prévenu de…</p>
    <div class="wz-grp"><label><input type="radio" name="nmode" value="all" data-in="nmode"${!c.only && !c.off ? " checked" : ""}><span><b>Tous les messages</b><small>regroupés en une notif</small></span></label>
      <label><input type="radio" name="nmode" value="only" data-in="nmode"${c.only && !c.off ? " checked" : ""}><span><b>Mentions et messages privés</b><small>@toi, @everyone, privés</small></span></label>
      <label><input type="radio" name="nmode" value="off" data-in="nmode"${c.off ? " checked" : ""}><span><b>Rien</b><small>tu regardes le tchat quand tu veux</small></span></label></div>
    <label class="row small" style="min-height:48px;margin-top:10px"><input type="checkbox" data-in="nquiet"${q ? " checked" : ""}> Heures calmes chaque nuit</label>
    <div class="row" style="gap:8px"><input class="input" type="time" data-in="nq0" value="${fmtHM(q ? q[0] : 23 * 60)}" style="flex:1"><span class="muted">→</span><input class="input" type="time" data-in="nq1" value="${fmtHM(q ? q[1] : 8 * 60)}" style="flex:1"></div>
    ${NATIVE ? "" : `<p class="lbl" style="margin-top:14px">Ce téléphone</p><p class="small" id="push-st">${pushStatusTxt()}</p><button type="button" class="btn ghost block" style="margin-top:8px" data-act="pushtest">📲 M'envoyer une notif test</button>`}
    <div class="acts"><button type="button" class="btn primary" data-close>OK</button></div>`;
}
function pushStatusTxt() {
  const ns = notifState(), s = state.subs && state.subs[state.me];
  if (ns === "install") return "⚠️ Sur iPhone, ajoute d'abord l'appli à l'écran d'accueil (Partager › « Sur l'écran d'accueil ») et ouvre-la depuis l'icône.";
  if (ns === "denied") return "🔕 Notifications bloquées : Réglages › Notifications › On fait quoi ? › Autoriser.";
  if (ns !== "granted") return "🔕 Pas encore activées sur ce téléphone.";
  if (!s || !s.k) return "⏳ Autorisées, mais ce téléphone n'est pas encore inscrit. Touche « M'envoyer une notif test » pour l'inscrire.";
  return "✅ Ce téléphone reçoit les messages, même appli fermée.";
}
async function pushTest() {
  const el = $("#push-st"), b = $('[data-act="pushtest"]');
  if (notifState() !== "granted") { try { await enableNotif(); } catch (e) {} }
  if (notifState() !== "granted") { if (el) el.textContent = pushStatusTxt(); return; }
  if (b) { b.disabled = true; b.textContent = "Envoi…"; }
  try {
    await ensurePushSub(true); await pushMine();
    await new Promise(r => setTimeout(r, 1500));
    const r = await fetch(PUSH_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify({ test: true }) });
    const j = await r.json().catch(() => ({})), st = j.diag && j.diag[state.me];
    if (el) el.textContent = st === 201 || st === 200 ? "✅ Envoyée ! Elle arrive dans quelques secondes (ferme l'appli pour la voir)." : st ? "⚠️ Problème : " + st + ". Réessaie, ou supprime l'appli de l'écran d'accueil et ajoute-la de nouveau." : r.status === 403 ? "⚠️ Ton code n'est pas reconnu : reconnecte-toi." : "⚠️ Pas de réponse du serveur, réessaie.";
  } catch (e) { if (el) el.textContent = "⚠️ Pas de connexion."; }
  if (b) { b.disabled = false; b.textContent = "📲 M'envoyer une notif test"; }
}
function setDnd(v) {
  const c = state.notifConf = Object.assign({}, nconf());
  if (v === "0") { c.dndUntil = 0; c.off = false; }
  else if (v === "morning") { const d = new Date(); d.setDate(d.getDate() + (d.getHours() >= 8 ? 1 : 0)); d.setHours(8, 0, 0, 0); c.dndUntil = d.getTime(); }
  else c.dndUntil = Date.now() + (+v) * 60000;
  applyNotifConf(); closeSheet(null); render(true); toast(v === "0" ? "Notifications réactivées" : "🌙 Ne pas déranger " + dndLabel());
}
document.addEventListener("change", e => {
  const t = e.target; if (!t || !t.dataset || !["nmode", "nquiet", "nq0", "nq1"].includes(t.dataset.in)) return;
  const c = state.notifConf = Object.assign({}, nconf()), hm = v => { const [h, m] = String(v || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
  if (t.dataset.in === "nmode") { c.only = t.value === "only"; c.off = t.value === "off"; }
  const qOn = ($('[data-in="nquiet"]') || {}).checked;
  c.quiet = qOn ? [hm(($('[data-in="nq0"]') || {}).value), hm(($('[data-in="nq1"]') || {}).value)] : null;
  applyNotifConf(); toast("Réglages enregistrés");
});
// petites alertes dans l'appli : regroupées elles aussi
let toastBurst = { at: 0, n: 0 };
function chatToast(text, strong) {
  if (dndActive() && !strong) return;
  const now = Date.now();
  if (now - toastBurst.at < 5000) { toastBurst.n++; toast(`${text}${toastBurst.n ? ` (+${toastBurst.n})` : ""}`); }
  else { toastBurst = { at: now, n: 0 }; toast(text); vib(strong ? [40, 40, 40] : 25); }
}
function emoSuggest(t) {
  const box = $("#mention-box"); if (!box) return false;
  const v = t.value.slice(0, t.selectionStart || t.value.length), m = /(^|\s):([a-z0-9_]{2,})$/.exec(v);
  if (!m) return false;
  const list = (emojiLib().emojis || []).filter(e => e.name.startsWith(m[2])).slice(0, 6);
  if (!list.length) return false;
  box.innerHTML = list.map(e => `<button type="button" data-act="emopick2" data-v="${esc(e.name)}"><img class="cemo" src="${esc(mediaUrl(e.media))}" alt=""><b>:${esc(e.name)}:</b><small></small></button>`).join("");
  box.hidden = false; return true;
}
function emoPick2(name) {
  const t = $("#chat-in"); if (!t) return;
  const p = t.selectionStart || t.value.length, before = t.value.slice(0, p).replace(/:([a-z0-9_]*)$/, ":" + name + ": ");
  t.value = before + t.value.slice(p); chatDraft = t.value; t.focus(); t.setSelectionRange(before.length, before.length); chatGrow(t);
  const box = $("#mention-box"); if (box) box.hidden = true;
}
function chatAct2(act, b) {
  const id = b.dataset.id, v = b.dataset.v;
  if (act === "react") { toggleReact(id, v); return true; }
  if (act === "reactmore") { emoReactTarget = id; emoTab = "emoji"; closeSheet(null); setTimeout(() => openSheet(emoSheet()), 260); return true; }
  if (act === "emopick") { emoReactTarget = null; openSheet(emoSheet()); emojiFetch(); return true; }
  if (act === "emotab") { emoTab = v; const box = $("#sheet-box"); openSheet(emoSheet()); return true; }
  if (act === "emoins") { if (emoReactTarget) { emoInsert(v); return true; } emoInsert(v); return true; }
  if (act === "emopick2") { emoPick2(v); return true; }
  if (act === "stksend") { const s = emojiLib().stickers.find(x => x.name === v); closeSheet(null); if (s) chatSend("", { sticker: { id: s.media, name: s.name, gif: s.gif } }); return true; }
  if (act === "emocreate") { emoCreate(b.dataset.k); return true; }
  if (act === "emomanage") { emoManage = !emoManage; openSheet(emoSheet()); return true; }
  if (act === "emodel") { emoDelete(v.replace(/:/g, ""), b.dataset.k); return true; }
  if (act === "notifset") { openSheet(notifSheet()); return true; }
  if (act === "dnd") { setDnd(v); return true; }
  if (act === "pushtest") { pushTest(); return true; }
  return false;
}
["emotab", "emoins", "emomanage", "emocreate", "emodel", "pushtest"].forEach(a => KEEP_SHEET.add(a));


/* ---------- la zone d'écriture ne cache plus les derniers messages ---------- */
const dockRO = window.ResizeObserver ? new ResizeObserver(() => fitDock()) : null; let dockEl = null;
function fitDock() {
  const d = $(".chat-dock"), l = $("#chat-list"); if (!d || !l) return;
  if (dockRO && d !== dockEl) { dockRO.disconnect(); dockRO.observe(d); dockEl = d; }
  const mb = $("#mention-box"), h = d.offsetHeight - (mb && !mb.hidden ? mb.offsetHeight + 8 : 0);
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60;
  const app = document.getElementById("app"), apb = app ? parseFloat(getComputedStyle(app).paddingBottom) || 0 : 0;
  const pb = Math.max(0, Math.round(h + 64 + 10 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sb")) || 0) - apb)) + "px";
  document.documentElement.style.setProperty("--dockh", Math.round(h) + "px");
  if (l.style.paddingBottom !== pb) { l.style.paddingBottom = pb; if (atEnd) chatScrollEnd(false); }
}

/* ---------- glisser un message vers la gauche pour répondre (comme Discord) ---------- */
let sw = null, swipeAt = 0;
document.addEventListener("touchstart", e => {
  const b = e.target.closest && e.target.closest('.msg-b[data-act="msgmenu"]');
  if (!b || tab !== "chat" || e.touches.length > 1 || e.target.closest("video,button,a,.poll")) { sw = null; return; }
  const t = e.touches[0]; sw = { b, id: b.dataset.id, x: t.clientX, y: t.clientY, dx: 0, lock: null };
}, { passive: true });
document.addEventListener("touchmove", e => {
  if (!sw) return;
  const t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
  if (sw.lock === null) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    sw.lock = dx < 0 && Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
    if (sw.lock === "x") { sw.row = sw.b.closest(".msg"); sw.ic = document.createElement("span"); sw.ic.className = "swipe-ic"; sw.ic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7 5 12l5 5"/><path d="M5 12h9a5 5 0 0 1 5 5v1"/></svg>'; sw.row.appendChild(sw.ic); sw.b.style.transition = "none"; }
    else { sw = null; return; }
  }
  if (e.cancelable) e.preventDefault();
  sw.dx = Math.max(-96, Math.min(0, dx));
  sw.b.style.transform = `translateX(${sw.dx}px)`;
  const p = Math.min(1, -sw.dx / 64); sw.ic.style.opacity = p; sw.ic.style.transform = `translateY(-50%) scale(${0.5 + 0.5 * p})`;
  if (!sw.buzz && -sw.dx >= 64) { sw.buzz = 1; vib(12); sw.ic.classList.add("go"); } else if (sw.buzz && -sw.dx < 64) { sw.buzz = 0; sw.ic.classList.remove("go"); }
}, { passive: false });
function swipeEnd() {
  if (!sw) return; const s = sw; sw = null;
  if (s.lock !== "x") return;
  swipeAt = Date.now();
  s.b.style.transition = "transform .2s cubic-bezier(.2,.8,.2,1)"; s.b.style.transform = "";
  if (s.ic) { s.ic.style.opacity = 0; setTimeout(() => s.ic.remove(), 220); }
  if (-s.dx >= 64) setTimeout(() => {
    chatReply = rawList(convOf()).find(x => x.id === s.id) || null; animate = false; render(true);
    setTimeout(() => { const i = $("#chat-in"); if (i) i.focus(); fitDock(); }, 60);
  }, 180);
}
document.addEventListener("touchend", swipeEnd); document.addEventListener("touchcancel", swipeEnd);

/* ---------- boîte à idées ---------- */
const SUGG_API = OFQ_API + "sugg/";
const SUGG_S = { new: ["🆕", "Nouvelle"], plan: ["🛠️", "Prévue"], done: ["✅", "Faite"], no: ["🚫", "Pas retenue"] };
let suggBusy = false;
function suggBox() { return state.suggBox || { items: [] }; }
function suggNew() { const seen = state.suggSeen || 0; return suggBox().items.filter(x => x.ts > seen && x.mid !== state.me).length; }
async function suggFetch() {
  try { const r = await fetch(SUGG_API + grpKey() + "?t=" + Date.now()); if (r.ok) { const j = await r.json(); if (JSON.stringify(j) !== JSON.stringify(state.suggBox)) { state.suggBox = j; save(true); if ($("#sugg-list")) $("#sugg-list").innerHTML = suggListHtml(); } } } catch (e) {}
}
async function suggPost(body) {
  if (!canWrite()) return null;
  try {
    const r = await fetch(SUGG_API + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey }, body: JSON.stringify(body) });
    if (!r.ok) { toast(r.status === 403 ? "Pas autorisé" : "Pas envoyé"); return null; }
    state.suggBox = await r.json(); save(true); const l = $("#sugg-list"); if (l) l.innerHTML = suggListHtml(); return state.suggBox;
  } catch (e) { toast("Pas de connexion"); return null; }
}
function suggListHtml() {
  const items = suggBox().items.slice(), rank = { plan: 0, new: 1, done: 2, no: 3 };
  items.sort((a, b) => rank[a.s] - rank[b.s] || b.votes.length - a.votes.length || b.ts - a.ts);
  if (!items.length) return `<p class="small muted" style="margin-top:12px">Aucune idée pour l'instant. Lance-toi !</p>`;
  const L = isLeader();
  return items.map(x => {
    const who = member(x.mid) || { name: "?" }, mine = x.votes.includes(state.me), [ic, lab] = SUGG_S[x.s] || SUGG_S.new;
    return `<div class="sg${x.s === "done" || x.s === "no" ? " old" : ""}"><button type="button" class="sg-v${mine ? " on" : ""}" data-act="suggvote" data-id="${esc(x.id)}" aria-label="Je soutiens"><span>▲</span><b>${x.votes.length}</b></button>
      <div class="sg-t"><p>${esc(x.t)}</p><small>${esc(who.name)} · ${esc(chatTime(x.ts))} · <span class="sg-s s-${x.s}">${ic} ${lab}</span></small>${x.note ? `<small class="sg-note">↳ ${esc(x.note)}</small>` : ""}
      ${L || x.mid === state.me ? `<div class="sg-acts">${L ? Object.entries(SUGG_S).filter(([k]) => k !== x.s).map(([k, [i, l]]) => `<button type="button" data-act="suggstat" data-id="${esc(x.id)}" data-v="${k}">${i} ${l}</button>`).join("") : ""}<button type="button" data-act="suggdel" data-id="${esc(x.id)}">🗑️</button></div>` : ""}</div></div>`;
  }).join("");
}
function suggSheet() {
  state.suggSeen = Date.now(); save(true);
  return `<p class="eyebrow">Boîte à idées</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">💡 Tes idées pour l'appli</h3>
    <p class="small muted" style="margin-top:6px">Propose une idée ou soutiens celles des autres (▲). ${esc(leaderName())} les classe, et les plus soutenues passent en premier dans les mises à jour.</p>
    <textarea class="input" id="sugg-in" rows="2" maxlength="500" placeholder="Ex. un mode sombre violet, un minuteur de gainage…" style="margin-top:10px;resize:none"></textarea>
    <button type="button" class="btn primary block" style="margin-top:8px" data-act="suggadd">Proposer</button>
    <div id="sugg-list" class="sg-list">${suggListHtml()}</div>`;
}
async function suggAdd() {
  const i = $("#sugg-in"), t = ((i && i.value) || "").trim();
  if (t.length < 3 || suggBusy) { if (t.length < 3) toast("Écris ton idée"); return; }
  suggBusy = true; const b = $('[data-act="suggadd"]'); if (b) b.disabled = true;
  const ok = await suggPost({ add: { t } }); suggBusy = false; if (b) b.disabled = false;
  if (ok) { if (i) i.value = ""; toast("Idée envoyée 💡"); chatSend("💡 Nouvelle idée : " + t.slice(0, 300)); }
}
function suggAct(act, b) {
  const id = b.dataset.id;
  if (act === "sugg") { openSheet(suggSheet()); suggFetch(); const d = $(".sg-dot"); if (d) d.remove(); return true; }
  if (act === "suggadd") { suggAdd(); return true; }
  if (act === "suggvote") { vib(8); suggPost({ vote: id }); return true; }
  if (act === "suggstat") { suggPost({ status: { id, s: b.dataset.v } }); return true; }
  if (act === "suggdel") { suggPost({ del: id }); return true; }
  return false;
}
["suggadd", "suggvote", "suggstat", "suggdel"].forEach(a => KEEP_SHEET.add(a));


/* ---------- thèmes : couleur et fond au choix ---------- */
const ACCENTS = { lime: ["Citron", "#c6f19d", "#10200d"], bleu: ["Bleu", "#8fd3ff", "#06202e"], violet: ["Violet", "#c4b5fd", "#1b1238"], rose: ["Rose", "#ff9ecb", "#33091d"], orange: ["Orange", "#ffb86b", "#2e1500"], rouge: ["Rouge", "#ff8a80", "#320805"], or: ["Or", "#ffd666", "#2b2000"], menthe: ["Menthe", "#7ef0c8", "#032619"] };
const BGS = { noir: ["Noir", "#0a0b09", "#13150f", "#1b1e17", "#252920"], nuit: ["Nuit", "#080b12", "#10141d", "#171c27", "#212736"], amoled: ["AMOLED", "#000000", "#0b0b0b", "#141414", "#1f1f1f"], prune: ["Prune", "#0e0912", "#17101c", "#201726", "#2b2032"] };
function applyTheme() {
  const t = state.theme || {}, a = ACCENTS[t.acc] || ACCENTS.lime, g = BGS[t.bg] || BGS.noir, r = document.documentElement.style;
  const rgb = a[1].match(/\w\w/g).map(x => parseInt(x, 16)).join(",");
  r.setProperty("--lime", a[1]); r.setProperty("--lime-ink", a[2]); r.setProperty("--acc-rgb", rgb);
  r.setProperty("--bg", g[1]); r.setProperty("--surface", g[2]); r.setProperty("--surface-2", g[3]); r.setProperty("--surface-3", g[4]);
  const mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.setAttribute("content", g[1]);
  r.setProperty("--bg-rgb", g[1].match(/\w\w/g).map(x => parseInt(x, 16)).join(","));
  r.setProperty("--surf-rgb", g[2].match(/\w\w/g).map(x => parseInt(x, 16)).join(","));
  r.setProperty("--surf2-rgb", g[3].match(/\w\w/g).map(x => parseInt(x, 16)).join(","));
  wallApply();
}

/* ---------- fond d'écran perso (photo de la galerie, gardée seulement sur ce téléphone) ---------- */
let wallUrl = null, wallLoaded = false;
function wallDb() {
  return new Promise((ok, ko) => { try { const q = indexedDB.open("ofq-wall", 1); q.onupgradeneeded = () => q.result.createObjectStore("w"); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); } catch (e) { ko(e); } });
}
async function wallGet() { const db = await wallDb(); return new Promise(ok => { const r = db.transaction("w").objectStore("w").get("img"); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); }
async function wallPut(blob) { const db = await wallDb(); return new Promise((ok, ko) => { const tx = db.transaction("w", "readwrite"); blob ? tx.objectStore("w").put(blob, "img") : tx.objectStore("w").delete("img"); tx.oncomplete = () => ok(); tx.onerror = () => ko(tx.error); }); }
function wallEls() {
  let w = document.getElementById("wall");
  if (!w) { w = document.createElement("div"); w.id = "wall"; const d = document.createElement("div"); d.id = "wall-dim"; document.body.prepend(d); document.body.prepend(w); }
  return w;
}
function wallApply() {
  const t = state.theme || {}, on = !!(t.wall && wallUrl);
  if (!document.body) return;
  document.documentElement.classList.toggle("has-wall", on);
  const w = wallEls();
  w.style.backgroundImage = on ? `url("${wallUrl}")` : "";
  w.style.filter = on && +t.wblur ? `blur(${+t.wblur}px)` : "";
  document.documentElement.style.setProperty("--wdim", String((t.wdim == null ? 55 : +t.wdim) / 100));
  if (t.wall && !wallLoaded) {
    wallLoaded = true;
    wallGet().then(b => { if (b) { wallUrl = URL.createObjectURL(b); wallApply(); } else { state.theme.wall = false; save(true); } }).catch(() => {});
  }
}
function wallShrink(file) {
  return new Promise((ok, ko) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const M = 1400, k = Math.min(1, M / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(b => b ? ok(b) : ko(new Error("image")), "image/jpeg", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(u); ko(new Error("image")); };
    img.src = u;
  });
}
async function wallPick(file) {
  if (!file || !/^image\//.test(file.type || "image/")) return;
  try {
    const b = await wallShrink(file);
    await wallPut(b);
    if (wallUrl) URL.revokeObjectURL(wallUrl);
    wallUrl = URL.createObjectURL(b); wallLoaded = true;
    state.theme = Object.assign({ wdim: 55, wblur: 0 }, state.theme, { wall: true }); save(true); applyTheme(); vib(10);
    toast("Fond d'écran posé ✨"); softRender();
  } catch (e) { toast("Impossible de lire cette photo"); }
}
document.addEventListener("change", e => { if (e.target && e.target.id === "wall-file") { wallPick(e.target.files && e.target.files[0]); e.target.value = ""; } });
document.addEventListener("input", e => {
  const x = e.target; if (!x || !x.classList || !x.classList.contains("wall-rng")) return;
  state.theme = Object.assign({}, state.theme, { [x.dataset.k]: +x.value }); wallApply(); clearTimeout(wallApply.t); wallApply.t = setTimeout(() => save(true), 400);
});
function themeCard() {
  const t = state.theme || {};
  return `<h2>Thème</h2><div class="card"><p class="small muted">Change la couleur de l'appli et le fond. Seulement sur ton téléphone.</p>
    <p class="lbl" style="margin-top:12px">Couleur</p><div class="th-row">${Object.entries(ACCENTS).map(([k, [n, c]]) => `<button type="button" class="th-sw" data-act="theme" data-k="acc" data-v="${k}" aria-pressed="${(t.acc || "lime") === k}"><i style="background:${c}"></i>${n}</button>`).join("")}</div>
    <p class="lbl" style="margin-top:12px">Fond</p><div class="th-row">${Object.entries(BGS).map(([k, [n, b, s1]]) => `<button type="button" class="th-sw" data-act="theme" data-k="bg" data-v="${k}" aria-pressed="${(t.bg || "noir") === k}" style="background:${s1}"><i style="background:${b};border:1px solid rgba(255,255,255,.2)"></i>${n}</button>`).join("")}</div>
    <p class="lbl" style="margin-top:14px">Mon fond d'écran</p>
    <div class="wall-box">
      <div class="wall-prev"${t.wall && wallUrl ? ` style="background-image:url('${wallUrl}')"` : ""}>${t.wall && wallUrl ? "" : "<span>Aucune photo</span>"}</div>
      <div class="wall-btns">
        <label class="btn ghost wall-pick">📷 ${t.wall ? "Changer la photo" : "Choisir une photo"}<input type="file" id="wall-file" accept="image/*" hidden></label>
        ${t.wall ? `<button type="button" class="btn small ghost" data-act="wallrm">Retirer</button>` : ""}
      </div>
    </div>
    ${t.wall ? `<label class="wall-l">Assombrir <input type="range" class="wall-rng" data-k="wdim" min="15" max="85" step="5" value="${t.wdim == null ? 55 : t.wdim}"></label>
    <label class="wall-l">Flou <input type="range" class="wall-rng" data-k="wblur" min="0" max="20" step="1" value="${+t.wblur || 0}"></label>` : ""}
    <p class="small muted" style="margin-top:8px">La photo reste sur ton téléphone, les autres ne la voient pas.</p></div>`;
}
function themeAct(act, b) {
  if (act === "wallrm") { state.theme = Object.assign({}, state.theme, { wall: false }); wallPut(null).catch(() => {}); if (wallUrl) URL.revokeObjectURL(wallUrl); wallUrl = null; save(true); applyTheme(); softRender(); return true; }
  if (act !== "theme") return false;
  state.theme = Object.assign({}, state.theme, { [b.dataset.k]: b.dataset.v }); save(true); applyTheme(); vib(8);
  document.querySelectorAll(`.th-sw[data-k="${b.dataset.k}"]`).forEach(x => x.setAttribute("aria-pressed", x === b));
  return true;
}
try { applyTheme(); } catch (e) { setTimeout(() => { try { applyTheme(); } catch (e2) {} }, 0); }


/* ---------- modifier un message ---------- */
function editSend(text) {
  const e = chatEdit; if (!e) return false;
  const t = String(text || "").trim(); chatEdit = null; chatDraft = "";
  if (!t || t === e.t) { animate = false; render(true); return true; }
  const conv = convOf(), tmp = { id: "e" + uid(), mid: state.me, t, ts: Date.now(), edit: { id: e.id }, ok: false };
  if (conv === "team") (state.chat = state.chat || []).push(tmp); else ((state.dms = state.dms || {})[conv] = state.dms[conv] || []).push(tmp);
  animate = false; render(true);
  chatSend(t, { edit: { id: e.id } });
  return true;
}

/* ---------- « Riri est en train d'écrire… » ---------- */
const typers = {}; let typingSentAt = 0;
function typingHtml() {
  const conv = convOf(), now = Date.now();
  const who = Object.entries(typers).filter(([mid, x]) => x.until > now && (conv === "team" ? !x.to : x.to === state.me && mid === conv)).map(([mid]) => (member(mid) || {}).name).filter(Boolean);
  if (!who.length) return "";
  const txt = who.length === 1 ? `<b>${esc(who[0])}</b> est en train d'écrire` : who.length === 2 ? `<b>${esc(who[0])}</b> et <b>${esc(who[1])}</b> écrivent` : `<b>${who.length} personnes</b> écrivent`;
  return `<span class="dots"><i></i><i></i><i></i></span>${txt}…`;
}
function typingRefresh() { if ($("#chat-inbox")) chatRefresh(); const el = $("#typing"); if (el) { const h = typingHtml(); if (el.innerHTML !== h) el.innerHTML = h; } }
function typingGot(d) {
  if (!d.from || d.from === owner() || !inRoster(d.from) || Date.now() - (d.at || 0) > 12000) return;
  if (d.to && d.to !== state.me) return;
  if (d.stop) delete typers[d.from]; else typers[d.from] = { until: Date.now() + 7000, to: d.to || null };
  typingRefresh();
}
function typingStop(mid) { if (typers[mid]) { delete typers[mid]; typingRefresh(); } }
document.addEventListener("input", e => {
  if (!e.target || e.target.id !== "chat-in" || !e.target.value.trim() || chatEdit) return;
  if (Date.now() - typingSentAt < 4500 || !navigator.onLine) return;
  typingSentAt = Date.now(); const conv = convOf();
  publish(conv === "team" ? { k: "typing" } : { k: "typing", to: conv });
});
setInterval(() => { if (tab === "chat") typingRefresh(); }, 1500);


/* ---------- boutons « tout en haut » / « tout en bas » du tchat ---------- */
function jumpBtns() {
  let el = document.getElementById("chat-jump");
  if (tab !== "chat") { if (el) el.hidden = true; return; }
  if (!el) {
    el = document.createElement("div"); el.id = "chat-jump"; el.className = "chat-jump";
    el.innerHTML = `<button type="button" data-j="up" aria-label="Remonter tout en haut"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 11l6-6 6 6M6 19l6-6 6 6"/></svg></button><button type="button" data-j="down" aria-label="Descendre tout en bas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5l6 6 6-6M6 13l6 6 6-6"/></svg></button>`;
    el.addEventListener("click", e => { const b = e.target.closest("[data-j]"); if (!b) return; vib(8); window.scrollTo({ top: b.dataset.j === "up" ? 0 : document.documentElement.scrollHeight, behavior: "smooth" }); });
    document.body.appendChild(el);
  }
  // n'apparaît que pendant qu'on fait défiler : ↑ quand on remonte, ↓ quand on redescend, puis disparaît
  const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight, idle = Date.now() - jumpS.at > 1800;
  const up = !idle && jumpS.dir < 0 && jumpS.run > 120 && y > 400, down = !idle && jumpS.dir > 0 && jumpS.run > 120 && max - y > 500;
  const show = !!$("#chat-list") && (up || down);
  el.hidden = !show;
  if (show) { el.querySelector('[data-j="up"]').hidden = !up; el.querySelector('[data-j="down"]').hidden = !down; }
}
const jumpS = { y: 0, dir: 0, run: 0, at: 0 };
window.addEventListener("scroll", () => {
  const y = window.scrollY, dy = y - jumpS.y; jumpS.y = y;
  if (Math.abs(dy) < 2) return;
  const d = dy < 0 ? -1 : 1;
  if (d !== jumpS.dir) { jumpS.dir = d; jumpS.run = 0; }
  jumpS.run += Math.abs(dy); jumpS.at = Date.now();
  requestAnimationFrame(jumpBtns);
}, { passive: true });
setInterval(jumpBtns, 600);
