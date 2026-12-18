/* =================================================================
   TUTOS ANIMÉS : « ▶ Me montrer » rejoue le tuto en vrai dans l'appli.
   Un doigt virtuel va sur le bon onglet / bouton, l'entoure, « appuie »,
   et une bulle explique l'étape. Rien n'est envoyé ni modifié :
   on n'appuie que sur ce qui ouvre une page ou une fenêtre.
   ================================================================= */
const DEMO_TABS = { "seance": "seance", "séance": "seance", "equipe": "equipe", "équipe": "equipe", "tchat": "chat", "chat": "chat", "suivi": "suivi", "moi": "moi", "profils": "moi", "profil": "moi", "jours": "suivi", "labo": "suivi", "repas": "suivi", "poids": "suivi" };
// boutons qu'on peut vraiment toucher pendant la démo (ils ouvrent juste quelque chose)
const DEMO_SAFE = new Set(["prof", "profedit", "reminders", "csnew", "wuguide", "conv", "chatattach", "emopick", "notifset", "sugg", "faq", "chrono", "plates", "orm", "home", "streetopen", "duo", "rest", "gallery", "tuto", "pollopen", "gifopen", "heure", "sortienew", "inbox"]);
// symboles des tutos → bouton exact
const DEMO_SYM = { "＋": '[data-act="chatattach"]', "+": '[data-act="chatattach"]', "😀": '[data-act="emopick"]', "🔔": '[data-act="notifset"]', "💡": '[data-act="sugg"]', "🎤 micro": '.chat-send', "➤": '.chat-send', "🤖 Avis du coach": '[data-act="aicoach"]', "🏆 Défi de la semaine": '.defi-card, [data-act="defigo"], [data-act="defiopen"]', "🖼️ Galerie du groupe": '[data-act="gallery"]', "Thème": '[data-act="wpick"], #theme, .theme-card', "📍 À la salle": '[data-act="gymin"], [data-act="gymout"]', "📍 J'y suis": '[data-act="gymin"], [data-act="gymout"]' };
const DEMO_SUBS = { "jours": "jours", "labo": "labo", "repas": "repas", "poids": "poids", "suivi poids": "poids" };
// jamais entourer un bouton qui retire, supprime ou déconnecte
const DEMO_NEVER = /kick|del|logout|reset|leave|quit|drop|clear|remove|grpcopy|gkeysave|gymout|addweight|carneed|ssx|crowd/;
let demo = null;
const demoNorm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
const demoSleep = ms => new Promise(r => setTimeout(r, demo && demo.fast ? ms / 4 : ms));
const demoVisible = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== "hidden" && !el.closest("#demo"); };

function demoUI() {
  let d = document.getElementById("demo");
  if (d) return d;
  d = document.createElement("div"); d.id = "demo";
  d.innerHTML = `<div class="dm-dim"></div><svg class="dm-ring" viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse cx="50" cy="50" rx="47" ry="44" pathLength="100"/></svg>
    <div class="dm-hand" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M19 6c2 0 3.5 1.6 3.5 3.6V22l1-.2V18c0-1.9 1.5-3.4 3.3-3.4s3.3 1.5 3.3 3.4v4.4l1-.1v-2.5c0-1.8 1.5-3.2 3.2-3.2s3.2 1.4 3.2 3.2v3.6l.8-.1c1.7 0 3.2 1.4 3.2 3.2V34c0 6-4.8 10-10.8 10h-4.3c-3.3 0-6.3-1.6-8.2-4.4L8.3 29.7c-1-1.6-.6-3.7.9-4.7 1.4-.9 3.3-.6 4.3.7l2 2.5V9.6C15.5 7.6 17 6 19 6z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg></div>
    <div class="dm-tap"></div>
    <div class="dm-cap" role="status" aria-live="polite"><div class="dm-top"><span class="dm-step"></span><button type="button" class="dm-x" data-demo="stop">Arrêter</button></div><p class="dm-txt"></p>
      <div class="dm-bar"><i></i></div><div class="dm-btns"><button type="button" data-demo="replay">↺ Revoir</button><button type="button" data-demo="next">Suivant ›</button></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", e => {
    const b = e.target.closest("[data-demo]"); if (!b || !demo) return;
    const a = b.dataset.demo;
    if (a === "stop") demoStop(true);
    else if (a === "next") { demo.skip = true; }
    else if (a === "replay") { const f = demo.f; demoStop(false); setTimeout(() => demoRun(f), 200); }
  });
  return d;
}
function demoHandTo(x, y) { const h = document.querySelector("#demo .dm-hand"); if (h) { h.style.transform = `translate(${x - 14}px, ${y - 4}px)`; h.classList.add("on"); } }
function demoRing(r) {
  const g = document.querySelector("#demo .dm-ring"); if (!g) return;
  if (!r) { g.classList.remove("on"); return; }
  const pad = 10; Object.assign(g.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
  g.classList.remove("on"); void g.getBoundingClientRect(); g.classList.add("on");
}
function demoTap(x, y) {
  const t = document.querySelector("#demo .dm-tap"), h = document.querySelector("#demo .dm-hand"); if (!t) return;
  t.style.left = x + "px"; t.style.top = y + "px"; t.classList.remove("on"); void t.offsetWidth; t.classList.add("on");
  if (h) { h.classList.add("press"); setTimeout(() => h.classList.remove("press"), 220); }
}
function demoCap(txt, i, n) {
  const c = document.querySelector("#demo .dm-cap"); if (!c) return;
  c.querySelector(".dm-step").textContent = `Tuto · étape ${i + 1}/${n}`;
  c.querySelector(".dm-txt").innerHTML = txt;
  c.querySelector(".dm-bar i").style.width = Math.round((i + 1) / n * 100) + "%";
  c.querySelector('[data-demo="next"]').textContent = i + 1 < n ? "Suivant ›" : "Terminer ✓";
  c.classList.add("on");
}
// trouve l'élément qui correspond au mot en gras du tuto (« 🏠 Maison », « Thème »…)
function demoFind(label) {
  const raw = String(label || "").trim();
  if (DEMO_SYM[raw]) { const el = [...document.querySelectorAll(DEMO_SYM[raw])].find(demoVisible); if (el) return el; }
  const want = demoNorm(label); if (!want || want.length < 2 || /^\d/.test(want) || /^[\/+]/.test(raw)) return null;
  const tab = DEMO_TABS[want] || (raw.includes("›") ? DEMO_TABS[want.split(" ")[0]] : null);
  if (tab) { const t = document.querySelector(`.tabs [data-tab="${tab}"]`); if (t) return t; }
  const sheetOn = document.querySelector("#sheet.on");
  const roots = sheetOn ? [sheetOn] : [document];
  const sel = "button, summary, a, label, [data-act], h2, h3, .lbl, .seg button, .pill, input[placeholder]";
  for (const root of roots) {
    let best = null, bestScore = 0;
    for (const el of root.querySelectorAll(sel)) {
      if (!demoVisible(el) && !(el.closest("main, #app") && el.getClientRects().length)) continue;
      if (el.dataset && el.dataset.act && DEMO_NEVER.test(el.dataset.act)) continue;
      const t = demoNorm(el.tagName === "INPUT" ? el.placeholder : (el.getAttribute("aria-label") || "") + " " + el.textContent);
      if (!t) continue;
      let s = 0;
      if (t === want) s = 100; else if (t.startsWith(want)) s = 80; else if (t.includes(want)) s = 60 - Math.min(40, (t.length - want.length) / 4);
      else if (want.length > 6 && want.includes(t) && t.length > 5) s = 30;
      if (s && /^(BUTTON|SUMMARY|A)$/.test(el.tagName)) s += 5;
      if (s > bestScore) { bestScore = s; best = el; }
    }
    if (best) return best;
  }
  return null;
}
function demoSafe(el) {
  if (!el) return false;
  if (el.matches(".tabs [data-tab]") || el.tagName === "SUMMARY") return true;
  if (el.matches(".seg button, [data-sub], [data-seg]")) return true;
  const a = el.dataset && el.dataset.act; return !!(a && DEMO_SAFE.has(a));
}
// attend que l'élément ne bouge plus (fin du défilement)
async function demoStable(el) {
  let last = -1e9;
  for (let k = 0; k < 25; k++) { await new Promise(r => setTimeout(r, 70)); const t = el.getBoundingClientRect().top; if (Math.abs(t - last) < 1) return; last = t; }
}
async function demoWait(ms) { const t0 = Date.now(); while (demo && !demo.skip && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 80)); }
async function demoRun(f) {
  if (!f) return;
  demo = { f, skip: false, stop: false };
  document.body.classList.add("demo-on");
  closeSheet(null);
  if (f.go) { go(f.go); }
  if (f.go === "chat" && !/onglet|tchat/i.test(f.a[0].replace(/<[^>]+>/g, "").slice(0, 0))) {
    await demoSleep(350);
    const team = document.querySelector('[data-act="conv"][data-id="team"]');
    if (team && f.k && !/notif|ne pas deranger|idee|sugg/.test(f.k)) { try { team.click(); } catch (e) {} }
  }
  const ui = demoUI(); ui.classList.add("on");
  demoHandTo(innerWidth / 2, innerHeight * .62);
  await demoSleep(500);
  const steps = f.a;
  for (let i = 0; i < steps.length; i++) {
    if (!demo || demo.stop) return;
    demo.skip = false;
    demoCap(steps[i], i, steps.length);
    // tuto guidé : des sélecteurs précis à montrer (sinon on cherche les mots en gras)
    const sels = f.sel && f.sel[i] ? [].concat(f.sel[i]) : null;
    const labels = sels || [...steps[i].matchAll(/<b>(.*?)<\/b>/g)].map(m => m[1].replace(/<[^>]+>/g, ""));
    for (let j = 0; j < labels.length; j++) {
      if (!demo || demo.stop || demo.skip) break;
      const el = sels ? [...document.querySelectorAll(labels[j])].find(demoVisible) || null : demoFind(labels[j]);
      if (!el) { demoRing(null); continue; }
      const r0 = el.getBoundingClientRect();
      if (!el.closest(".tabs") && (r0.top < 70 || r0.bottom > innerHeight - 230)) el.scrollIntoView({ block: "center", behavior: "smooth" });
      await demoStable(el);
      if (!demo || demo.stop) return;
      let r = el.getBoundingClientRect(); const x = r.left + Math.min(r.width / 2, 60), y = r.top + r.height / 2;
      { const c = document.querySelector("#demo .dm-cap"); if (c) c.classList.toggle("dm-up", y > innerHeight - 260 && !el.closest(".tabs")); }
      demoHandTo(x, y); await demoSleep(650);
      await demoStable(el); r = el.getBoundingClientRect();
      demoRing(r); await demoSleep(900);
      const last = j === labels.length - 1 && i === steps.length - 1;
      if (!sels && demoSafe(el) && !last) {
        demoTap(x, y); await demoSleep(250);
        try { const sub = DEMO_SUBS[demoNorm(labels[j])]; if (sub) go(sub); else if (el.tagName === "SUMMARY") el.parentElement.open = true; else el.click(); } catch (e) {}
        demoRing(null); demoHandTo(innerWidth - 60, innerHeight * .45); await demoSleep(700);
      } else if (j < labels.length - 1) await demoSleep(400);
    }
    await demoWait(steps[i].length * 28 + 1800);
  }
  if (!demo) return;
  demoCap("✅ <b>À toi de jouer !</b> Touche « ↺ Revoir » pour relancer le tuto.", steps.length - 1, steps.length);
  const nx = document.querySelector('#demo [data-demo="next"]'); if (nx) nx.textContent = "Fermer";
  demo.skip = false; demo.done = true;
  await demoWait(60000);
  if (demo && demo.f === f) demoStop(false);
}
function demoStop(reopen) {
  const f = demo && demo.f; if (demo) demo.stop = true; demo = null;
  document.body.classList.remove("demo-on");
  const d = document.getElementById("demo"); if (d) { d.classList.remove("on"); d.querySelector(".dm-hand").classList.remove("on"); d.querySelector(".dm-cap").classList.remove("on"); demoRing(null); }
  if (reopen && f) { /* rien : on reste là où le tuto nous a menés */ }
}
function demoAct(act, b) {
  if (act !== "faqdemo") return false;
  const f = FAQ[+b.dataset.i]; if (f) demoRun(f);
  return true;
}
