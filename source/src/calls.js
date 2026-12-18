/* =================================================================
   APPELS VOCAUX ET VIDÉO (WebRTC)
   Le son et l'image passent en direct d'un téléphone à l'autre.
   Le serveur ne sert qu'à se trouver (« ça sonne », « je décroche »)
   et à faire sonner le téléphone par une notif si l'appli est fermée.
   Appel de groupe : chacun est relié à chacun (jusqu'à 6 personnes).
   ================================================================= */
let RTC_WS = OFQ_API.replace(/^http/, "ws") + "rtc/ws/";
let rtcWs = null, rtcReady = false, rtcBack = 1000, rtcPingT = null, rtcTry = null, rtcIceCfg = null, rtcIceAt = 0;
let call = null, incoming = null;
const callRid = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(0, 16);

/* ---------- liaison avec le serveur ---------- */
function rtcConnect() {
  if (!state.me || state.me === "all" || !state.wkey || (typeof isPending === "function" && isPending())) return;
  if (rtcWs && rtcWs.readyState < 2) return;
  clearTimeout(rtcTry); rtcReady = false;
  try { rtcWs = new WebSocket(RTC_WS + grpKey() + "/" + encodeURIComponent(state.me)); } catch (e) { return; }
  const ws = rtcWs;
  ws.onopen = () => { ws.send(JSON.stringify({ t: "auth", k: state.wkey })); };
  ws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.t === "authok") { rtcReady = true; rtcBack = 1000; clearInterval(rtcPingT); rtcPingT = setInterval(() => rtcSend({ t: "ping" }), 25000); if (call && call.out) ringTick(); rtcSend({ t: "room" }); if (call && call.room) { rtcSend({ t: "roomjoin" }); } return; }
    if (m.t === "authko") { rtcBack = 60000; return; }
    rtcMsg(m);
  };
  ws.onclose = () => {
    if (rtcWs === ws) { rtcWs = null; rtcReady = false; }
    clearInterval(rtcPingT);
    if (document.hidden && !call) return;
    rtcTry = setTimeout(rtcConnect, rtcBack); rtcBack = Math.min(rtcBack * 2, 30000);
  };
}
function rtcSend(m) { if (rtcWs && rtcReady && rtcWs.readyState === 1) { rtcWs.send(JSON.stringify(m)); return true; } return false; }
async function rtcWaitReady(ms = 5000) { rtcConnect(); const t0 = Date.now(); while (!rtcReady && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 120)); return rtcReady; }
async function rtcIce() {
  if (rtcIceCfg && Date.now() - rtcIceAt < 6 * 36e5) return rtcIceCfg;
  try { const r = await fetch(OFQ_API + "rtc/ice"); if (r.ok) { const j = await r.json(); if (j.iceServers) { rtcIceCfg = j.iceServers; rtcIceAt = Date.now(); return rtcIceCfg; } } } catch (e) {}
  return [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) rtcConnect(); });
setTimeout(rtcConnect, 2500);
setInterval(() => { if (!document.hidden) rtcConnect(); }, 20000);

/* ---------- son de sonnerie (fait maison, pas de fichier) ---------- */
let ringCtx = null, ringT = null;
function ringPlay(kind) {
  ringStop();
  try { ringCtx = ringCtx || new (window.AudioContext || window.webkitAudioContext)(); ringCtx.resume && ringCtx.resume(); } catch (e) { ringCtx = null; }
  const beep = () => {
    if (kind === "in" && navigator.vibrate) try { navigator.vibrate([400, 200, 400]); } catch (e) {}
    if (!ringCtx) return;
    const t = ringCtx.currentTime, notes = kind === "in" ? [[660, 0], [880, .18], [660, .36], [880, .54]] : [[425, 0]];
    for (const [f, d] of notes) {
      const o = ringCtx.createOscillator(), g = ringCtx.createGain(), len = kind === "in" ? .16 : 1;
      o.frequency.value = f; o.type = "sine"; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(kind === "in" ? .25 : .12, t + d + .02); g.gain.linearRampToValueAtTime(0, t + d + len);
      o.connect(g); g.connect(ringCtx.destination); o.start(t + d); o.stop(t + d + len + .05);
    }
  };
  beep(); ringT = setInterval(beep, kind === "in" ? 2200 : 3000);
}
function ringStop() { clearInterval(ringT); ringT = null; try { navigator.vibrate && navigator.vibrate(0); } catch (e) {} }

/* ---------- qui appeler ---------- */
function callTargets(conv) {
  if (conv && conv !== "team") return member(conv) ? [conv] : [];
  return state.members.filter(m => m.id !== state.me && inRoster(m.id)).map(m => m.id).slice(0, 5);
}
const callName = id => (member(id) || {}).name || "Un pote";

/* ---------- caméra / micro ---------- */
async function callMedia(video) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("nomedia");
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: video ? { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } } : false
  });
}
function mediaErr(e) {
  const n = e && (e.name || e.message) || "";
  if (/NotAllowed|Permission|Security/i.test(n)) toast("Autorise le micro" + (call && call.video ? " et la caméra" : "") + " pour appeler (réglages du téléphone)");
  else if (/NotFound|nomedia/i.test(n)) toast("Pas de micro ou de caméra trouvé sur ce téléphone");
  else toast("Impossible d'ouvrir le micro : " + n);
}
let callLock = null;
async function callWake(on) { try { if (on && navigator.callLock && !callLock) callLock = await navigator.callLock.request("screen"); else if (!on && callLock) { await callLock.release(); callLock = null; } } catch (e) {} }

/* ---------- lancer un appel ---------- */
async function callStart(video, conv) {
  if (call || incoming) { toast("Un appel est déjà en cours"); return; }
  const targets = callTargets(conv || convOf());
  if (!targets.length) { toast("Personne à appeler ici"); return; }
  if (!window.RTCPeerConnection) { toast("Ce téléphone ne gère pas les appels"); return; }
  call = { id: callRid(), video: !!video, group: targets.length > 1 || conv === "team", invited: targets, joined: new Set(), declined: new Set(), peers: {}, out: true, t0: Date.now(), conv: conv || convOf(), muted: false, camOff: false, facing: "user" };
  callUI();
  try { call.local = await callMedia(video); } catch (e) {
    // caméra refusée ou indisponible : on appelle quand même en vocal
    if (video) { try { call.local = await callMedia(false); call.video = false; toast("Caméra indisponible : appel en vocal"); } catch (e2) { mediaErr(e2); callEnd(true); return; } }
    else { mediaErr(e); callEnd(true); return; }
  }
  callUI();
  if (!(await rtcWaitReady())) { toast("Pas de connexion au serveur, réessaie"); callEnd(true); return; }
  ringPlay("out"); callWake(true);
  ringTick();
  call.ringT = setInterval(ringTick, 3000);
}
function ringTick() {
  if (!call || !call.out) return;
  const wait = call.invited.filter(x => !call.joined.has(x) && !call.declined.has(x) && !call.peers[x]);
  if (!wait.length || Date.now() - call.t0 > 45000) {
    clearInterval(call.ringT); call.ringT = null; ringStop();
    if (Date.now() - call.t0 > 45000 && wait.length) rtcSend({ t: "missed", to: wait, id: call.id });
    if (!Object.keys(call.peers).length) { toast(call.group ? "Personne n'a répondu" : `${callName(call.invited[0])} n'a pas répondu`); callEnd(true); }
    else callUI();
    return;
  }
  rtcSend({ t: "ring", to: wait, id: call.id, video: call.video, group: call.group, members: [state.me].concat(call.invited) });
}

/* ---------- messages reçus ---------- */
function rtcMsg(m) {
  if (m.t === "room" && !m.from) { roomGot(m); return; }
  const from = m.from; if (!from || !member(from)) return;
  if (m.t === "ring") {
    if (call && call.id === m.id) return;
    if (call || (incoming && incoming.id !== m.id)) { rtcSend({ t: "busy", to: [from], id: m.id }); return; }
    if (incoming) { incoming.last = Date.now(); return; }
    incoming = { id: m.id, from, video: !!m.video, group: !!m.group, members: (m.members || []).filter(x => typeof x === "string").slice(0, 6), last: Date.now() };
    ringPlay("in"); callUI();
    incoming.watch = setInterval(() => { if (incoming && Date.now() - incoming.last > 9000) { const f = incoming.from; callDismiss(); toast(`📞 Appel manqué de ${callName(f)}`); } }, 1500);
    try { if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification(`${m.video ? "🎥" : "📞"} ${callName(from)} t'appelle`, { tag: "call" }); } catch (e) {}
    return;
  }
  if (m.t === "cancel") { if (incoming && incoming.id === m.id) { const f = incoming.from; callDismiss(); toast(`📞 Appel manqué de ${callName(f)}`); } return; }
  if (!call || m.id !== call.id) return;
  if (m.t === "join") {
    call.joined.add(from);
    if (call.room) {
      // salon vocal : celui qui a le plus petit identifiant lance la liaison (évite les doublons)
      if (call.peers[from]) return;
      if (state.me < from) peerOpen(from, true);
      else if (!call.replied.has(from)) { call.replied.add(from); rtcSend({ t: "join", to: [from], id: "room" }); }
      callUI(); return;
    }
    if (!call.peers[from]) peerOpen(from, true); stopRingIfDone(); callUI(); return;
  }
  if (m.t === "decline" || m.t === "busy") {
    call.declined.add(from);
    toast(m.t === "busy" ? `${callName(from)} est déjà en appel` : `${callName(from)} a refusé`);
    if (!call.group || call.invited.every(x => call.declined.has(x))) { if (!Object.keys(call.peers).length) callEnd(false); }
    stopRingIfDone(); return;
  }
  if (m.t === "offer") { peerAnswer(from, m.sdp); return; }
  if (m.t === "answer") { const p = call.peers[from]; if (p) p.pc.setRemoteDescription(m.sdp).then(() => peerFlush(p)).catch(() => {}); return; }
  if (m.t === "ice") { const p = call.peers[from]; if (!p) return; if (p.pc.remoteDescription) p.pc.addIceCandidate(m.c).catch(() => {}); else p.q.push(m.c); return; }
  if (m.t === "leave") {
    peerClose(from); call.replied && call.replied.delete(from);
    if (call.room) { callUI(); return; }
    toast(`${callName(from)} a raccroché`); if (!Object.keys(call.peers).length && !call.ringT) callEnd(false); else callUI(); return;
  }
}
function stopRingIfDone() {
  if (!call) return;
  const wait = call.invited.filter(x => !call.joined.has(x) && !call.declined.has(x) && !call.peers[x]);
  if (Object.keys(call.peers).length || !wait.length) ringStop();
  if (!wait.length && call.ringT) { clearInterval(call.ringT); call.ringT = null; }
}

/* ---------- liaison directe avec un pote ---------- */
async function peerNew(mid) {
  const pc = new RTCPeerConnection({ iceServers: await rtcIce() });
  const p = { pc, q: [], stream: null, mid };
  call.peers[mid] = p;
  if (call.local) call.local.getTracks().forEach(t => pc.addTrack(t, call.local));
  pc.onicecandidate = e => { if (e.candidate) rtcSend({ t: "ice", to: [mid], id: call && call.id, c: e.candidate }); };
  pc.ontrack = e => { p.stream = e.streams[0] || new MediaStream([e.track]); if (!call.t1) call.t1 = Date.now(); callUI(); };
  pc.onconnectionstatechange = () => {
    const s = pc.connectionState; p.st = s; callUI();
    if (s === "failed") {
      clearTimeout(p.failT);
      p.failT = setTimeout(() => { if (call && call.peers[mid] && pc.connectionState === "failed") { toast(`Connexion impossible avec ${callName(mid)} (réseau trop fermé, essaie en Wi-Fi)`); peerClose(mid); if (!Object.keys(call.peers).length) callEnd(false); } }, 8000);
      if (p.offerer) pc.createOffer({ iceRestart: true }).then(o => pc.setLocalDescription(o)).then(() => rtcSend({ t: "offer", to: [mid], id: call.id, sdp: pc.localDescription })).catch(() => {});
    }
  };
  return p;
}
function peerFlush(p) { const q = p.q; p.q = []; q.forEach(c => p.pc.addIceCandidate(c).catch(() => {})); }
async function peerOpen(mid, offerer) {
  const p = await peerNew(mid); p.offerer = offerer;
  if (!offerer) return p;
  const o = await p.pc.createOffer(); await p.pc.setLocalDescription(o);
  rtcSend({ t: "offer", to: [mid], id: call.id, sdp: p.pc.localDescription });
  return p;
}
async function peerAnswer(mid, sdp) {
  if (!call) return;
  const p = call.peers[mid] || await peerNew(mid);
  try {
    await p.pc.setRemoteDescription(sdp); peerFlush(p);
    const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a);
    rtcSend({ t: "answer", to: [mid], id: call.id, sdp: p.pc.localDescription });
  } catch (e) {}
  callUI();
}
function peerClose(mid) { const p = call && call.peers[mid]; if (!p) return; try { p.pc.close(); } catch (e) {} delete call.peers[mid]; const el = document.getElementById("cv-" + mid); if (el) el.remove(); }

/* ---------- décrocher / refuser / raccrocher ---------- */
async function callAccept() {
  if (!incoming) return;
  const inc = incoming; clearInterval(inc.watch); incoming = null; ringStop();
  call = { id: inc.id, video: inc.video, group: inc.group, invited: inc.members.filter(x => x !== state.me), joined: new Set(), declined: new Set(), peers: {}, out: false, t0: Date.now(), from: inc.from, muted: false, camOff: false, facing: "user" };
  callUI();
  try { call.local = await callMedia(inc.video); } catch (e) {
    if (inc.video) { try { call.local = await callMedia(false); call.video = false; toast("Caméra indisponible : appel en vocal"); } catch (e2) { mediaErr(e2); rtcSend({ t: "decline", to: [inc.from], id: inc.id }); callEnd(true); return; } }
    else { mediaErr(e); rtcSend({ t: "decline", to: [inc.from], id: inc.id }); callEnd(true); return; }
  }
  callWake(true);
  rtcSend({ t: "join", to: call.invited, id: call.id });
  callUI();
}
function callDecline() {
  if (!incoming) return;
  rtcSend({ t: "decline", to: [incoming.from], id: incoming.id });
  callDismiss();
}
function callDismiss() { if (incoming) clearInterval(incoming.watch); incoming = null; ringStop(); callUI(); }
function callHang() {
  if (!call) return;
  const peers = Object.keys(call.peers);
  if (peers.length) rtcSend({ t: "leave", to: peers, id: call.id });
  if (call.room) rtcSend({ t: "roomleave" });
  if (call.out) {
    const wait = call.invited.filter(x => !call.peers[x] && !call.declined.has(x));
    if (wait.length) { rtcSend({ t: "cancel", to: wait, id: call.id }); if (!peers.length) rtcSend({ t: "missed", to: wait, id: call.id }); }
  }
  callEnd(false);
}
function callEnd(quiet) {
  if (!call) { callUI(); return; }
  const dur = call.t1 ? Math.round((Date.now() - call.t1) / 1000) : 0;
  clearInterval(call.ringT); clearInterval(call.clock); ringStop();
  Object.keys(call.peers).forEach(peerClose);
  if (call.local) call.local.getTracks().forEach(t => t.stop());
  call = null; callWake(false);
  if (!quiet && dur) toast(`Appel terminé · ${callDur(dur)}`);
  callUI();
}
const callDur = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function callMute() { if (!call || !call.local) return; call.muted = !call.muted; call.local.getAudioTracks().forEach(t => t.enabled = !call.muted); callUI(); }
function callCam() { if (!call || !call.local) return; call.camOff = !call.camOff; call.local.getVideoTracks().forEach(t => t.enabled = !call.camOff); callUI(); }
async function callFlip() {
  if (!call || !call.local || !call.video) return;
  call.facing = call.facing === "user" ? "environment" : "user";
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: call.facing, width: { ideal: 640 }, height: { ideal: 480 } } });
    const nt = s.getVideoTracks()[0], old = call.local.getVideoTracks()[0];
    for (const p of Object.values(call.peers)) { const snd = p.pc.getSenders().find(x => x.track && x.track.kind === "video"); if (snd) await snd.replaceTrack(nt); }
    if (old) { call.local.removeTrack(old); old.stop(); }
    call.local.addTrack(nt); nt.enabled = !call.camOff;
    const me = document.getElementById("cv-me"); if (me) { const v = me.querySelector("video"); if (v) v.srcObject = call.local; }
    callUI();
  } catch (e) { toast("Impossible de changer de caméra"); }
}

/* ---------- écran d'appel ---------- */
function callUI() {
  let o = document.getElementById("call");
  if (!call && !incoming) { if (o) o.remove(); document.body.classList.remove("in-call"); callPill(); return; }
  if (!o) {
    o = document.createElement("div"); o.id = "call"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "Appel");
    o.innerHTML = `<button type="button" class="cl-min" data-call="min" aria-label="Réduire l'appel">⌄ Réduire</button><div class="cl-grid"></div><div class="cl-top"><b class="cl-title"></b><span class="cl-sub"></span></div><div class="cl-me" id="cv-me"><video autoplay playsinline muted></video></div><div class="cl-btns"></div>`;
    document.body.appendChild(o);
    o.addEventListener("click", e => {
      const b = e.target.closest("[data-call]"); if (!b) return;
      const a = b.dataset.call;
      if (a === "accept") callAccept(); else if (a === "decline") callDecline(); else if (a === "hang") callHang();
      else if (a === "min") { if (call) { call.min = true; callUI(); } }
      else if (a === "mute") callMute(); else if (a === "cam") callCam(); else if (a === "flip") callFlip();
    });
  }
  document.body.classList.toggle("in-call", !(call && call.min));
  const top = o.querySelector(".cl-title"), sub = o.querySelector(".cl-sub"), grid = o.querySelector(".cl-grid"), btns = o.querySelector(".cl-btns"), me = o.querySelector(".cl-me");
  if (incoming && !call) {
    const m = member(incoming.from);
    o.className = "cl-in";
    top.textContent = `${callName(incoming.from)}`;
    sub.textContent = `${incoming.video ? "🎥 Appel vidéo" : "📞 Appel vocal"}${incoming.group ? " de groupe" : ""}…`;
    grid.innerHTML = `<div class="cl-ring">${m ? avatar(m, true) : ""}</div>`;
    me.style.display = "none";
    btns.innerHTML = `<button type="button" class="cl-b red" data-call="decline" aria-label="Refuser">${CALL_IC.hang}<small>Refuser</small></button><button type="button" class="cl-b green" data-call="accept" aria-label="Répondre">${incoming.video ? CALL_IC.cam : CALL_IC.phone}<small>Répondre</small></button>`;
    return;
  }
  o.className = call.video ? "cl-video" : "cl-audio";
  const peers = Object.values(call.peers), live = peers.filter(p => p.stream);
  top.textContent = call.room ? "🔊 Salon vocal" : call.group ? (curGroup().name || "Groupe") : callName(call.out ? call.invited[0] : call.from);
  o.style.display = call.min ? "none" : ""; callPill();
  const clock = () => { const s = o.querySelector(".cl-sub"); if (!s || !call) return; if (call.room) { s.textContent = peers.length ? `${peers.length + 1} dans le salon` : "Tu es seul pour l'instant · les potes peuvent te rejoindre"; return; } s.textContent = call.t1 ? callDur(Math.round((Date.now() - call.t1) / 1000)) + (call.group ? ` · ${live.length + 1} personnes` : "") : call.out && !peers.length ? "Ça sonne…" : "Connexion…"; };
  clock(); clearInterval(call.clock); call.clock = setInterval(clock, 1000);
  // tuiles des potes : créées une seule fois, pour ne pas couper l'image
  grid.dataset.n = Math.max(1, peers.length);
  if (!peers.length && call.room) { if (!grid.querySelector(".cl-wait")) grid.innerHTML = `<div class="cl-wait">${member(state.me) ? avatar(member(state.me), true) : ""}</div>`; }
  else if (!peers.length) { if (!grid.querySelector(".cl-wait")) grid.innerHTML = `<div class="cl-wait">${call.invited.slice(0, 5).map(id => member(id) ? avatar(member(id), true) : "").join("")}</div>`; }
  else { const w = grid.querySelector(".cl-wait"); if (w) w.remove(); }
  for (const p of peers) {
    let t = document.getElementById("cv-" + p.mid);
    if (!t) { t = document.createElement("div"); t.className = "cl-tile"; t.id = "cv-" + p.mid; t.innerHTML = `<video autoplay playsinline></video><div class="cl-av">${member(p.mid) ? avatar(member(p.mid), true) : ""}</div><span class="cl-nm">${esc(callName(p.mid))}</span>`; grid.appendChild(t); }
    const v = t.querySelector("video");
    if (p.stream && v.srcObject !== p.stream) { v.srcObject = p.stream; v.play && v.play().catch(() => {}); }
    const hasVid = !!(p.stream && p.stream.getVideoTracks().some(x => x.readyState === "live" && !x.muted));
    t.classList.toggle("novid", !call.video || !hasVid);
    t.classList.toggle("weak", p.st === "disconnected" || p.st === "failed");
    if (p.stream && !t.dataset.w) { t.dataset.w = 1; p.stream.getVideoTracks().forEach(tr => { tr.onmute = tr.onunmute = () => callUI(); }); }
  }
  me.style.display = call.video ? "" : "none";
  const mv = me.querySelector("video"); if (call.local && mv.srcObject !== call.local) mv.srcObject = call.local;
  me.classList.toggle("off", !!call.camOff); me.classList.toggle("mirror", call.facing === "user");
  btns.innerHTML = `<button type="button" class="cl-b${call.muted ? " on" : ""}" data-call="mute" aria-label="${call.muted ? "Remettre le micro" : "Couper le micro"}">${call.muted ? CALL_IC.micOff : CALL_IC.mic}<small>${call.muted ? "Muet" : "Micro"}</small></button>
    ${call.video ? `<button type="button" class="cl-b${call.camOff ? " on" : ""}" data-call="cam" aria-label="Caméra">${CALL_IC.cam}<small>${call.camOff ? "Caméra off" : "Caméra"}</small></button><button type="button" class="cl-b" data-call="flip" aria-label="Changer de caméra">${CALL_IC.flip}<small>Retourner</small></button>` : ""}
    <button type="button" class="cl-b red" data-call="hang" aria-label="Raccrocher">${CALL_IC.hang}<small>Raccrocher</small></button>`;
}
const CALL_IC = {
  phone: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z"/></svg>',
  hang: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85a1 1 0 01-1.41-.02L.29 13.08a1 1 0 010-1.41C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67a1 1 0 010 1.41l-2.48 2.48a1 1 0 01-1.41.02 11.3 11.3 0 00-2.66-1.85 1 1 0 01-.56-.9v-3.1A15 15 0 0012 9z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
  micOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 9v2a3 3 0 005.1 2.1M15 9.3V6a3 3 0 00-5.9-.7M5.5 11a6.5 6.5 0 0010.6 5M18.5 11c0 .7-.1 1.3-.3 1.9M12 17.5V21M3 3l18 18"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/></svg>',
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5"/></svg>'
};

/* ---------- pastille quand l'appel est réduit ---------- */
function callPill() {
  let p = document.getElementById("callpill");
  if (!call || !call.min) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement("button"); p.type = "button"; p.id = "callpill"; p.addEventListener("click", () => { if (call) { call.min = false; callUI(); } }); document.body.appendChild(p); }
  const n = Object.keys(call.peers).length;
  p.innerHTML = `<i></i>${call.room ? "🔊 Salon vocal" : call.video ? "🎥 Appel" : "📞 Appel"}${n ? ` · ${n + 1}` : ""}${call.muted ? " · 🔇" : ""}<b>Ouvrir</b>`;
}

/* ---------- salon vocal permanent (comme Discord) ---------- */
let roomOn = [];
function roomGot(m) {
  const before = roomOn.join(","); roomOn = (m.on || []).filter(x => member(x));
  if (m.join && m.who === state.me && call && call.room && !call.hello) { call.hello = true; const others = roomOn.filter(x => x !== state.me); if (others.length) rtcSend({ t: "join", to: others, id: "room" }); }
  if (m.join && m.who && m.who !== state.me && !(call && call.room) && member(m.who)) toast(`🔊 ${callName(m.who)} est dans le salon vocal`);
  if (before !== roomOn.join(",") && typeof softRender === "function") { const r = document.getElementById("room-row"); if (r) r.outerHTML = roomRow(); else if (tab === "equipe") softRender(); }
}
async function roomJoin() {
  if (call) { if (call.room) { call.min = false; callUI(); } else toast("Raccroche d'abord ton appel"); return; }
  if (!window.RTCPeerConnection) { toast("Ce téléphone ne gère pas les appels"); return; }
  call = { id: "room", room: true, video: false, group: true, invited: [], joined: new Set(), declined: new Set(), replied: new Set(), peers: {}, out: false, t0: Date.now(), t1: Date.now(), muted: false, camOff: false, facing: "user" };
  callUI();
  try { call.local = await callMedia(false); } catch (e) { mediaErr(e); callEnd(true); return; }
  if (!(await rtcWaitReady())) { toast("Pas de connexion au serveur, réessaie"); callEnd(true); return; }
  rtcSend({ t: "roomjoin" });   // le serveur renvoie la liste du salon, puis on dit bonjour à ceux qui y sont
  callWake(true); callUI();
}
function roomRow() {
  if (!state.me || state.me === "all" || (typeof isPending === "function" && isPending())) return "";
  const inside = !!(call && call.room), list = roomOn.filter(x => member(x));
  return `<div class="room-row${list.length ? " live" : ""}" id="room-row"><span class="rr-ic">🔊</span><span class="rr-mid"><b>Salon vocal</b><small>${list.length ? list.map(x => esc(callName(x))).join(", ") + (list.length > 1 ? " discutent" : " est là") : "Personne pour l'instant · entre, les potes te rejoindront"}</small></span>
    ${list.length ? `<span class="rr-avs">${list.slice(0, 4).map(x => avatar(member(x))).join("")}</span>` : ""}
    <button type="button" class="btn ${inside ? "ghost" : "primary"} sm" data-act="${inside ? "roomopen" : "roomjoin"}">${inside ? "Ouvrir" : "Rejoindre"}</button></div>`;
}

/* ---------- boutons de l'appli ---------- */
function callAct(act, b) {
  if (act === "roomjoin") { roomJoin(); return true; }
  if (act === "roomopen") { if (call) { call.min = false; callUI(); } return true; }
  if (act === "callstart") { if (b.dataset.id) closeSheet(null); callStart(b.dataset.v === "video", b.dataset.id || convOf()); return true; }
  return false;
}
window.addEventListener("pagehide", () => { if (call) callHang(); });
