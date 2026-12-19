/* =================================================================
   v65 : la salle de jeux (12 jeux pour le repos + records du groupe),
   roue du jour, étirements guidés, bilan de la semaine,
   conseil du jour, « tu as soulevé l'équivalent de… »
   ================================================================= */

/* ---------- 🕹️ Salle de jeux ---------- */
const GAMES = [
  { id: "g2048", ic: "🧱", n: "2048", d: "Fais glisser, assemble les chiffres", hi: true },
  { id: "snake", ic: "🐍", n: "Snake", d: "Mange les protéines, évite ta queue", hi: true },
  { id: "memo", ic: "🃏", n: "Memory", d: "Retrouve les paires", hi: false, u: "coups" },
  { id: "aim", ic: "🎯", n: "Cible", d: "Touche un max de cibles en 20 s", hi: true },
  { id: "plates", ic: "⚖️", n: "Calcul des disques", d: "Combien pèse la barre ? 30 s", hi: true },
  { id: "stop", ic: "⏱️", n: "Stop à 5 s", d: "Arrête le chrono pile à 5,00 s", hi: false, u: "ms d'écart" },
  { id: "simon", ic: "🎨", n: "Simon", d: "Répète la suite de couleurs", hi: true },
  { id: "pfc", ic: "✊", n: "Pierre-feuille-ciseaux", d: "Ta meilleure série de victoires", hi: true },
  { id: "ana", ic: "🔤", n: "Exo mélangé", d: "Retrouve l'exercice caché", hi: true },
  { id: "who", ic: "🕵️", n: "Qui a fait ce record ?", d: "Le quiz sur les records du groupe", hi: true },
  { id: "pm", ic: "🔢", n: "Plus ou moins", d: "Trouve le nombre en un minimum d'essais", hi: false, u: "essais" },
  { id: "tf", ic: "✅", n: "Vrai ou faux muscu", d: "10 affirmations, 5 s chacune", hi: true },
  { id: "reflex", ic: "⚡", n: "Réflexe", d: "Touche dès que c'est vert", hi: false, u: "ms" },
  { id: "quiz", ic: "🧠", n: "Quiz muscu", d: "3 questions", hi: true }
];
const gDef = id => GAMES.find(g => g.id === id);
function gBest(id, m) {
  const b = m && m.id !== state.me ? (m.gb || {})[id] : (state.gBest || {})[id];
  if (id === "reflex" && !(m && m.id !== state.me)) return state.reflexBest || b;
  if (id === "quiz" && !(m && m.id !== state.me)) return state.quizBest || b;
  return b;
}
function gScore(id, v) {
  const g = gDef(id), cur = (state.gBest || {})[id], better = cur == null || (g.hi ? v > cur : v < cur);
  if (!better || v == null) return false;
  state.gBest = Object.assign({}, state.gBest, { [id]: v }); save(true);
  profTouch({ gb: Object.assign({}, (meM() || {}).gb, { [id]: v }) });
  return true;
}
let arc = null;
function arcLayer() { let el = document.getElementById("arc"); if (!el) { el = document.createElement("div"); el.id = "arc"; document.body.appendChild(el); } return el; }
function arcClose() { if (arc && arc.stop) arc.stop(); arc = null; const el = document.getElementById("arc"); if (el) { el.className = ""; el.innerHTML = ""; } }
function arcOpen() {
  if (arc && arc.stop) arc.stop(); arc = { id: "menu" };
  const el = arcLayer(); el.className = "on";
  el.innerHTML = `<div class="arc-head"><b>🕹️ Salle de jeux</b><button type="button" class="arc-x" data-g="mute" aria-label="Son">${state.gMute ? "🔇" : "🔊"}</button><button type="button" class="arc-x" data-g="close" aria-label="Fermer">✕</button></div>
    <div class="arc-body"><p class="small muted" style="margin:0 0 10px">Pour passer le temps de repos. Tes records sont visibles par le groupe 🏆</p>${(() => { const w = gDef(weekGame()); return `<button type="button" class="arc-week" data-g="play" data-id="${w.id}">🏆 Jeu de la semaine : <b>${w.ic} ${esc(w.n)}</b><small>le meilleur score gagne, annoncé dimanche</small></button>`; })()}
    <div class="arc-grid">${GAMES.map(g => { const b = gBest(g.id); return `<button type="button" class="arc-tile" data-g="play" data-id="${g.id}"><span>${g.ic}</span><b>${esc(g.n)}</b><small>${b != null ? "Record : " + esc(gFmt(g.id, b)) : esc(g.d)}</small></button>`; }).join("")}</div>
    <button type="button" class="btn ghost" style="width:100%;margin-top:12px" data-g="board">🏆 Les records du groupe</button></div>`;
}
function gFmt(id, v) { const g = gDef(id); return v == null ? "—" : g.u ? `${v} ${g.u}` : String(v); }
function arcFrame(id, inner, sub) {
  const g = gDef(id), el = arcLayer(); el.className = "on";
  el.innerHTML = `<div class="arc-head"><button type="button" class="arc-x" data-g="menu" aria-label="Retour">‹</button><b>${g.ic} ${esc(g.n)}</b><span class="arc-sc" id="arc-sc">${sub || ""}</span><button type="button" class="arc-x" data-g="close" aria-label="Fermer">✕</button></div><div class="arc-body" id="arc-b">${inner}</div>`;
}
function arcEnd(id, score, line) {
  const rec = gScore(id, score), b = gBest(id);
  try { gWeekScore(id, score); sfx(rec ? "win" : "end"); } catch (e) {}
  if (arc && arc.stop) arc.stop();
  arc = { id, over: true };
  const body = document.getElementById("arc-b") || arcLayer();
  body.innerHTML = `<div class="arc-end"><div class="arc-big">${rec ? "🏆" : "🎮"}</div><h3>${esc(line || gFmt(id, score))}</h3><p class="small muted">${rec ? "Nouveau record !" : "Ton record : " + esc(gFmt(id, b))}</p>
    <div class="row" style="gap:8px;justify-content:center;margin-top:14px;flex-wrap:wrap"><button type="button" class="btn primary" data-g="play" data-id="${id}">Rejouer</button><button type="button" class="btn ghost" data-g="menu">Autres jeux</button></div>
    <button type="button" class="btn ghost sm" style="margin-top:10px" data-g="share" data-id="${id}" data-v="${esc(line || gFmt(id, score))}">⚔️ Défier le groupe dans le tchat</button></div>`;
  vib(rec ? [20, 40, 20] : 15);
}
function arcBoard() {
  const el = arcLayer(), ms = teamMembers();
  el.innerHTML = `<div class="arc-head"><button type="button" class="arc-x" data-g="menu" aria-label="Retour">‹</button><b>🏆 Records du groupe</b><span></span><button type="button" class="arc-x" data-g="close" aria-label="Fermer">✕</button></div>
    <div class="arc-body">${GAMES.map(g => { const rows = ms.map(m => ({ m, v: gBest(g.id, m) })).filter(r => r.v != null).sort((a, b) => g.hi ? b.v - a.v : a.v - b.v).slice(0, 3);
      return `<div class="arc-bd"><b>${g.ic} ${esc(g.n)}</b>${rows.length ? rows.map((r, i) => `<div class="row between small"><span>${["🥇", "🥈", "🥉"][i]} ${esc(r.m.id === state.me ? "Toi" : r.m.name)}</span><span>${esc(gFmt(g.id, r.v))}</span></div>`).join("") : `<small class="muted">Personne n'a encore joué</small>`}</div>`; }).join("")}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("#arc [data-g]"); if (!b) return;
  e.stopPropagation(); const a = b.dataset.g;
  if (a === "close") arcClose();
  else if (a === "menu") arcOpen();
  else if (a === "board") arcBoard();
  else if (a === "play") gPlay(b.dataset.id);
  else if (a === "share") { const g = gDef(b.dataset.id); teamSay(`🕹️ ${g.ic} ${g.n} : ${b.dataset.v}. Qui me bat ? 😏 (Séance › 🕹️ Jeux)`); b.disabled = true; b.textContent = "✅ Envoyé dans le tchat"; }
  else if (arc && arc.on) arc.on(a, b);
}, true);
document.addEventListener("keydown", e => { if (arc && arc.key) arc.key(e); else if (arc && e.key === "Escape") arcClose(); });
function gPlay(id) {
  if (arc && arc.stop) arc.stop();
  if (id === "reflex" || id === "quiz") { arcClose(); id === "reflex" ? reflexStart() : quizStart(); return; }
  Object.assign({ g2048, snake, memo, aim, plates: gPlates, stop: gStop, simon, pfc, ana, who: gWho, pm, tf }, GAME_EXTRA)[id]();
}
// glisser du doigt
function swipeOn(el, fn) {
  let s = null;
  el.addEventListener("touchstart", e => { const t = e.touches[0]; s = { x: t.clientX, y: t.clientY }; }, { passive: true });
  el.addEventListener("touchmove", e => { if (s) e.preventDefault(); }, { passive: false });
  el.addEventListener("touchend", e => { if (!s) return; const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y; s = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : (dy > 0 ? "D" : "U")); });
}
const KEYDIR = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D" };

/* 🧱 2048 */
function g2048() {
  let B = Array(16).fill(0), sc = 0;
  const add = () => { const f = B.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (f.length) B[f[Math.floor(Math.random() * f.length)]] = Math.random() < .9 ? 2 : 4; };
  add(); add();
  arcFrame("g2048", `<div class="g48" id="g48"></div><div class="g-pad"><button data-g="mv" data-d="U">↑</button><div><button data-g="mv" data-d="L">←</button><button data-g="mv" data-d="D">↓</button><button data-g="mv" data-d="R">→</button></div></div>`, "0");
  const draw = () => { const el = document.getElementById("g48"); if (el) el.innerHTML = B.map(v => `<i class="v${Math.min(v, 4096)}">${v || ""}</i>`).join(""); const s = document.getElementById("arc-sc"); if (s) s.textContent = sc; };
  const line = (r) => { const a = r.filter(Boolean); for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; sc += a[i]; a.splice(i + 1, 1); } while (a.length < 4) a.push(0); return a; };
  const move = d => {
    const old = B.join();
    for (let k = 0; k < 4; k++) {
      const idx = [0, 1, 2, 3].map(j => d === "L" ? k * 4 + j : d === "R" ? k * 4 + 3 - j : d === "U" ? j * 4 + k : (3 - j) * 4 + k);
      const r = line(idx.map(i => B[i])); idx.forEach((i, j) => B[i] = r[j]);
    }
    if (B.join() === old) return;
    add(); draw(); vib(5);
    const can = B.includes(0) || B.some((v, i) => (i % 4 < 3 && v === B[i + 1]) || (i < 12 && v === B[i + 4]));
    if (!can) arcEnd("g2048", sc, `${sc} points · plus haute tuile ${Math.max(...B)}`);
  };
  arc = { id: "g2048", on: (a, b) => a === "mv" && move(b.dataset.d), key: e => { if (KEYDIR[e.key]) { e.preventDefault(); move(KEYDIR[e.key]); } } };
  draw(); swipeOn(document.getElementById("g48"), move);
}

/* 🐍 Snake */
function snake() {
  const N = 16;
  arcFrame("snake", `<canvas id="snk" width="320" height="320" class="snk"></canvas><div class="g-pad"><button data-g="mv" data-d="U">↑</button><div><button data-g="mv" data-d="L">←</button><button data-g="mv" data-d="D">↓</button><button data-g="mv" data-d="R">→</button></div></div>`, "0");
  const cv = document.getElementById("snk"), cx = cv.getContext("2d"), S = 320 / N;
  let s = [[8, 8], [7, 8], [6, 8]], dir = [1, 0], nd = [1, 0], food = null, sc = 0, alive = true, tm = 0;
  const place = () => { do { food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; } while (s.some(p => p[0] === food[0] && p[1] === food[1])); };
  place();
  const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const turn = d => { const v = D[d]; if (v[0] !== -dir[0] || v[1] !== -dir[1]) nd = v; };
  const draw = () => {
    cx.fillStyle = "#101214"; cx.fillRect(0, 0, 320, 320);
    cx.font = `${S - 2}px serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("🍗", food[0] * S + S / 2, food[1] * S + S / 2 + 1);
    s.forEach((p, i) => { cx.fillStyle = i ? "#8fd16a" : "#c6f19d"; cx.beginPath(); cx.roundRect ? cx.roundRect(p[0] * S + 1, p[1] * S + 1, S - 2, S - 2, 4) : cx.rect(p[0] * S + 1, p[1] * S + 1, S - 2, S - 2); cx.fill(); });
  };
  const step = () => {
    if (!alive) return;
    dir = nd; const h = [s[0][0] + dir[0], s[0][1] + dir[1]];
    if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || s.some(p => p[0] === h[0] && p[1] === h[1])) { alive = false; arcEnd("snake", sc, `${sc} protéine${sc > 1 ? "s" : ""} mangée${sc > 1 ? "s" : ""}`); return; }
    s.unshift(h);
    if (h[0] === food[0] && h[1] === food[1]) { sc++; vib(8); place(); const e = document.getElementById("arc-sc"); if (e) e.textContent = sc; } else s.pop();
    draw(); tm = setTimeout(step, Math.max(70, 150 - sc * 3));
  };
  let started = false; const go0 = () => { if (started) return; started = true; clearTimeout(tm); tm = setTimeout(step, 150); };
  const turn2 = d => { turn(d); go0(); };
  arc = { id: "snake", on: (a, b) => a === "mv" && turn2(b.dataset.d), key: e => { if (KEYDIR[e.key]) { e.preventDefault(); turn2(KEYDIR[e.key]); } }, stop: () => { alive = false; clearTimeout(tm); } };
  swipeOn(cv, turn2); draw(); cx.fillStyle = "rgba(0,0,0,.55)"; cx.fillRect(0, 30, 320, 50); cx.fillStyle = "#fff"; cx.font = "bold 17px system-ui"; cx.fillText("Glisse ou touche une flèche", 160, 55); tm = setTimeout(go0, 3000);
}

/* 🃏 Memory */
function memo() {
  const E = ["💪", "🏋️", "🍗", "🥚", "🔥", "🏆", "🥤", "🦵"], cards = E.concat(E).sort(() => Math.random() - .5);
  let open = [], done = new Set(), moves = 0, lock = false;
  arcFrame("memo", `<div class="memo" id="memo">${cards.map((c, i) => `<button type="button" data-g="flip" data-i="${i}"><span>${c}</span></button>`).join("")}</div>`, "0 coup");
  const flip = i => {
    if (lock || done.has(i) || open.includes(i)) return;
    const el = document.querySelectorAll("#memo button")[i]; el.classList.add("up"); open.push(i);
    if (open.length < 2) return;
    moves++; const s = document.getElementById("arc-sc"); if (s) s.textContent = `${moves} coup${moves > 1 ? "s" : ""}`;
    const [a, b] = open;
    if (cards[a] === cards[b]) { done.add(a); done.add(b); open = []; vib(10); if (done.size === 16) setTimeout(() => arcEnd("memo", moves, `Fini en ${moves} coups`), 400); }
    else { lock = true; setTimeout(() => { document.querySelectorAll("#memo button").forEach((x, k) => { if (k === a || k === b) x.classList.remove("up"); }); open = []; lock = false; }, 700); }
  };
  arc = { id: "memo", on: (a, b) => a === "flip" && flip(+b.dataset.i) };
}

/* 🎯 Cible */
function aim() {
  let sc = 0, end = 0, tm = 0;
  arcFrame("aim", `<div class="aim" id="aim"><button type="button" class="aim-t" data-g="hit" id="aim-t">🎯</button><p class="aim-c" id="aim-c">20</p></div>`, "0");
  const mv = () => { const t = document.getElementById("aim-t"), z = document.getElementById("aim"); if (!t || !z) return; t.style.left = (5 + Math.random() * 75) + "%"; t.style.top = (5 + Math.random() * 75) + "%"; t.style.transform = `scale(${Math.max(.55, 1 - sc * .02)})`; };
  const tick = () => { const left = Math.ceil((end - Date.now()) / 1000), c = document.getElementById("aim-c"); if (c) c.textContent = Math.max(0, left); if (Date.now() >= end) { arcEnd("aim", sc, `${sc} cibles touchées`); return; } tm = setTimeout(tick, 200); };
  arc = { id: "aim", on: a => { if (a !== "hit") return; if (!end) { end = Date.now() + 20000; tick(); } sc++; vib(6); const s = document.getElementById("arc-sc"); if (s) s.textContent = sc; mv(); }, stop: () => clearTimeout(tm) };
  mv();
}

/* 🏋️ Calcul des disques */
function gPlates() {
  let sc = 0, end = 0, tm = 0, ans = 0;
  const P = [25, 20, 15, 10, 5, 2.5, 1.25];
  const q = () => {
    const side = []; let n = 1 + Math.floor(Math.random() * 4); while (n--) side.push(P[Math.floor(Math.random() * (P.length - 1))]); side.sort((a, b) => b - a);
    ans = 20 + 2 * side.reduce((a, b) => a + b, 0);
    const opts = [ans, ans + 5 * (1 + Math.floor(Math.random() * 3)), Math.max(20, ans - 5 * (1 + Math.floor(Math.random() * 3))), ans + 10 * (Math.random() < .5 ? -1 : 1)].filter((v, i, a) => v >= 20 && a.indexOf(v) === i).slice(0, 3).sort(() => Math.random() - .5);
    const b = document.getElementById("arc-b"); if (!b) return;
    b.innerHTML = `<p class="small muted" style="text-align:center">Barre de 20 kg, de chaque côté :</p>
      <div class="bar-pic"><div class="bp-side">${side.slice().reverse().map(p => `<i style="height:${30 + p * 2.6}px">${String(p).replace(".", ",")}</i>`).join("")}</div><div class="bp-bar"></div><div class="bp-side">${side.map(p => `<i style="height:${30 + p * 2.6}px">${String(p).replace(".", ",")}</i>`).join("")}</div></div>
      <p class="aim-c" id="pl-c" style="position:static">${end ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : 30}</p>
      <div class="att-opts">${opts.map(o => `<button type="button" class="att-opt" data-g="pick" data-v="${o}"><b style="white-space:nowrap;flex:1;text-align:center">${String(o).replace(".", ",")} kg</b></button>`).join("")}</div>`;
  };
  const tick = () => { const c = document.getElementById("pl-c"); if (c) c.textContent = Math.max(0, Math.ceil((end - Date.now()) / 1000)); if (Date.now() >= end) { arcEnd("plates", sc, `${sc} bonne${sc > 1 ? "s" : ""} réponse${sc > 1 ? "s" : ""}`); return; } tm = setTimeout(tick, 250); };
  arcFrame("plates", "", "0");
  arc = { id: "plates", on: (a, b) => { if (a !== "pick") return; if (!end) { end = Date.now() + 30000; tick(); } if (+b.dataset.v === ans) { sc++; vib(8); } else { vib([30, 30, 30]); end -= 3000; toast("Raté : −3 s"); } const s = document.getElementById("arc-sc"); if (s) s.textContent = sc; q(); }, stop: () => clearTimeout(tm) };
  q();
}

/* ⏱️ Stop à 5 s */
function gStop() {
  let t0 = 0, raf = 0;
  arcFrame("stop", `<p class="small muted" style="text-align:center">Lance, puis arrête pile à 5,00 s. Le chrono disparaît à 2 s 👀</p><p class="stop-n" id="stop-n">0,00</p><button type="button" class="btn primary stop-b" data-g="st" id="stop-b">Lancer</button>`);
  const run = () => { const t = (performance.now() - t0) / 1000, n = document.getElementById("stop-n"); if (n) n.textContent = t < 2 ? t.toFixed(2).replace(".", ",") : "?,??"; raf = requestAnimationFrame(run); };
  arc = { id: "stop", on: a => { if (a !== "st") return; const b = document.getElementById("stop-b");
    if (!t0) { t0 = performance.now(); raf = requestAnimationFrame(run); if (b) b.textContent = "STOP"; return; }
    cancelAnimationFrame(raf); const t = (performance.now() - t0) / 1000, gap = Math.round(Math.abs(t - 5) * 1000);
    const n = document.getElementById("stop-n"); if (n) n.textContent = t.toFixed(2).replace(".", ",");
    setTimeout(() => arcEnd("stop", gap, `${t.toFixed(2).replace(".", ",")} s · ${gap} ms d'écart${gap < 50 ? " 🤯" : ""}`), 700); }, stop: () => cancelAnimationFrame(raf) };
}

/* 🎨 Simon */
function simon() {
  const C = ["#ef4444", "#22c55e", "#3b82f6", "#facc15"], seq = []; let i = 0, lock = true, tm = 0;
  arcFrame("simon", `<div class="simon" id="simon">${C.map((c, k) => `<button type="button" data-g="sp" data-k="${k}" style="background:${c}"></button>`).join("")}</div><p class="small muted" id="sm-m" style="text-align:center;margin-top:10px">Regarde bien…</p>`, "0");
  const lit = k => { const b = document.querySelectorAll("#simon button")[k]; if (!b) return; b.classList.add("lit"); setTimeout(() => b.classList.remove("lit"), 320); };
  const play = () => { lock = true; i = 0; const m = document.getElementById("sm-m"); if (m) m.textContent = "Regarde bien…"; seq.forEach((k, j) => { tm = setTimeout(() => lit(k), 600 + j * 520); }); tm = setTimeout(() => { lock = false; if (m) m.textContent = "À toi !"; }, 600 + seq.length * 520); };
  const next = () => { seq.push(Math.floor(Math.random() * 4)); const s = document.getElementById("arc-sc"); if (s) s.textContent = seq.length - 1; play(); };
  arc = { id: "simon", on: (a, b) => { if (a !== "sp" || lock) return; const k = +b.dataset.k; lit(k); vib(6);
    if (k !== seq[i]) { lock = true; arcEnd("simon", seq.length - 1, `Suite de ${seq.length - 1}`); return; }
    if (++i === seq.length) { lock = true; tm = setTimeout(next, 600); } }, stop: () => clearTimeout(tm) };
  next();
}

/* ✊ Pierre-feuille-ciseaux */
function pfc() {
  let streak = 0; const H = ["✊", "✋", "✌️"], N = ["Pierre", "Feuille", "Ciseaux"];
  arcFrame("pfc", `<p class="pfc-r" id="pfc-r">Choisis !</p><div class="pfc">${H.map((h, k) => `<button type="button" data-g="pk" data-k="${k}"><span>${h}</span><small>${N[k]}</small></button>`).join("")}</div><p class="small muted" style="text-align:center;margin-top:10px">Une défaite et la série s'arrête</p>`, "Série 0");
  arc = { id: "pfc", on: (a, b) => { if (a !== "pk") return; const me = +b.dataset.k, bot = Math.floor(Math.random() * 3), r = (me - bot + 3) % 3, el = document.getElementById("pfc-r");
    if (r === 0) { if (el) el.textContent = `${H[me]} contre ${H[bot]} : égalité, rejoue`; return; }
    if (r === 1) { streak++; vib(10); if (el) el.textContent = `${H[me]} contre ${H[bot]} : gagné ! 🔥`; const s = document.getElementById("arc-sc"); if (s) s.textContent = "Série " + streak; return; }
    if (el) el.textContent = `${H[me]} contre ${H[bot]} : perdu`; setTimeout(() => arcEnd("pfc", streak, `Série de ${streak} victoire${streak > 1 ? "s" : ""}`), 600); } };
}

/* 🔤 Exo mélangé */
function ana() {
  const names = [...new Set(Object.values(EX).map(e => e.n).filter(n => n && n.length <= 18 && !/[()]/.test(n)))];
  let sc = 0, life = 3, ans = "";
  const q = () => {
    ans = names[Math.floor(Math.random() * names.length)];
    const mix = ans.toUpperCase().split("").filter(c => c !== " ").sort(() => Math.random() - .5).join(" ");
    const opts = [ans].concat(names.filter(n => n !== ans).sort(() => Math.random() - .5).slice(0, 3)).sort(() => Math.random() - .5);
    const b = document.getElementById("arc-b"); if (!b) return;
    b.innerHTML = `<p class="ana-w">${esc(mix)}</p><p class="small muted" style="text-align:center">${"❤️".repeat(life)}</p><div class="att-opts">${opts.map(o => `<button type="button" class="att-opt" data-g="pick" data-v="${esc(o)}"><b>${esc(o)}</b></button>`).join("")}</div>`;
  };
  arcFrame("ana", "", "0");
  arc = { id: "ana", on: (a, b) => { if (a !== "pick") return; if (b.dataset.v === ans) { sc++; vib(8); } else { life--; vib([30, 30, 30]); toast(`C'était : ${ans}`); } const s = document.getElementById("arc-sc"); if (s) s.textContent = sc; if (life <= 0) arcEnd("ana", sc, `${sc} exercice${sc > 1 ? "s" : ""} trouvé${sc > 1 ? "s" : ""}`); else q(); } };
  q();
}

/* 🕵️ Qui a fait ce record ? */
function gWho() {
  const recs = [];
  for (const l of state.logs) for (const [mid, ids] of Object.entries(l.prs || {})) { const m = member(mid); if (!m) continue; for (const id of ids) { const sets = ((l.entries || {})[mid] || {})[id] || [], top = sets.reduce((a, s) => (+s.kg || 0) > (+a.kg || 0) ? s : a, {}); if (EX[id] && top.kg) recs.push({ mid, id, kg: top.kg, reps: top.reps, date: l.date }); } }
  const ms = teamMembers();
  if (recs.length < 3 || ms.length < 2) { arcFrame("who", `<p class="small muted" style="text-align:center;margin-top:30px">Pas encore assez de records dans le groupe. Revenez après quelques séances 💪</p>`); arc = { id: "who" }; return; }
  const pool = recs.sort(() => Math.random() - .5).slice(0, 5); let i = 0, sc = 0;
  const q = () => {
    if (i >= pool.length) { arcEnd("who", sc, `${sc}/${pool.length} bonnes réponses`); return; }
    const r = pool[i], opts = [r.mid].concat(ms.map(m => m.id).filter(x => x !== r.mid).sort(() => Math.random() - .5).slice(0, 3)).sort(() => Math.random() - .5);
    const b = document.getElementById("arc-b"); if (!b) return;
    b.innerHTML = `<p class="eyebrow" style="text-align:center">Question ${i + 1}/${pool.length}</p><h3 style="text-align:center;margin:8px 0 14px">${esc(EX[r.id].n)} : ${String(r.kg).replace(".", ",")} kg${r.reps ? ` × ${r.reps}` : ""}</h3><p class="small muted" style="text-align:center">Record pris le ${esc(fromKey(r.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }))}</p>
      <div class="att-opts" style="margin-top:12px">${opts.map(o => `<button type="button" class="att-opt" data-g="pick" data-v="${esc(o)}"><span>${avatar(member(o))}</span><b>${esc(o === state.me ? "Moi" : member(o).name)}</b></button>`).join("")}</div>`;
  };
  arcFrame("who", "", "0");
  arc = { id: "who", on: (a, b) => { if (a !== "pick") return; const r = pool[i]; if (b.dataset.v === r.mid) { sc++; vib(8); } else { vib([30, 30, 30]); toast(`C'était ${r.mid === state.me ? "toi 😅" : member(r.mid).name}`); } i++; const s = document.getElementById("arc-sc"); if (s) s.textContent = sc; q(); } };
  q();
}

/* 🔢 Plus ou moins */
function pm() {
  const x = 1 + Math.floor(Math.random() * 100); let n = 0;
  arcFrame("pm", `<p class="small muted" style="text-align:center">J'ai choisi un nombre entre 1 et 100.</p><p class="pfc-r" id="pm-r">À toi !</p><input class="input" id="pm-in" inputmode="numeric" placeholder="Ton nombre" style="text-align:center;font-size:22px"><button type="button" class="btn primary" style="width:100%;margin-top:10px" data-g="try">Essayer</button>`, "0 essai");
  const go = () => { const i = document.getElementById("pm-in"), v = Math.round(+((i || {}).value || 0)); if (!v) return; n++; const s = document.getElementById("arc-sc"); if (s) s.textContent = `${n} essai${n > 1 ? "s" : ""}`; const r = document.getElementById("pm-r");
    if (v === x) { arcEnd("pm", n, `Trouvé en ${n} essai${n > 1 ? "s" : ""} : c'était ${x}`); return; }
    if (r) r.textContent = v < x ? `${v} : c'est PLUS ⬆️` : `${v} : c'est MOINS ⬇️`; i.value = ""; i.focus(); vib(6); };
  arc = { id: "pm", on: a => a === "try" && go(), key: e => { if (e.key === "Enter") go(); } };
  setTimeout(() => { const i = document.getElementById("pm-in"); if (i) i.focus(); }, 100);
}

/* ✅ Vrai ou faux muscu */
const TF = [
  ["Les muscles grandissent surtout pendant le repos.", true], ["Il faut s'entraîner tous les jours pour progresser.", false], ["Les protéines aident à reconstruire les muscles.", true],
  ["Les abdos font perdre le gras du ventre.", false], ["Bien dormir aide à prendre du muscle.", true], ["Soulever lourd rend forcément énorme.", false],
  ["Un échauffement réduit le risque de blessure.", true], ["La douleur le lendemain prouve que la séance était bonne.", false], ["On peut progresser au poids du corps.", true],
  ["Boire de l'eau aide à la performance.", true], ["Les étirements avant une séance lourde remplacent l'échauffement.", false], ["Les jambes sont le plus gros groupe musculaire.", true],
  ["Plus de séries, c'est toujours mieux.", false], ["Le squat travaille aussi les fessiers.", true], ["Les tractions travaillent surtout les pectoraux.", false],
  ["Ajouter un peu de poids ou de reps chaque semaine fait progresser.", true], ["Les femmes ne peuvent pas prendre de muscle.", false], ["Le gainage renforce le dos aussi.", true],
  ["Manger après minuit fait grossir plus.", false], ["Le développé couché travaille les triceps.", true], ["Il faut toujours aller jusqu'à l'échec.", false],
  ["Les mollets peuvent s'entraîner plusieurs fois par semaine.", true], ["La créatine est un produit dopant interdit.", false], ["Respirer pendant l'effort, c'est important.", true]
];
function tf() {
  const pool = TF.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 10); let i = 0, sc = 0, tm = 0, t0 = 0;
  const q = () => {
    clearTimeout(tm);
    if (i >= 10) { arcEnd("tf", sc, `${sc}/10 bonnes réponses`); return; }
    const b = document.getElementById("arc-b"); if (!b) return; t0 = Date.now();
    b.innerHTML = `<p class="eyebrow" style="text-align:center">${i + 1}/10</p><div class="tf-bar"><i id="tf-t"></i></div><h3 class="tf-q">${esc(TF[pool[i]][0])}</h3><div class="tf-b"><button type="button" class="btn" data-g="ans" data-v="1">✅ Vrai</button><button type="button" class="btn" data-g="ans" data-v="0">❌ Faux</button></div>`;
    requestAnimationFrame(() => { const t = document.getElementById("tf-t"); if (t) { t.style.transition = "width 5s linear"; t.style.width = "0%"; } });
    tm = setTimeout(() => { toast("Trop tard ⏱️"); i++; q(); }, 5000);
  };
  arcFrame("tf", "", "0");
  arc = { id: "tf", on: (a, b) => { if (a !== "ans") return; const ok = (b.dataset.v === "1") === TF[pool[i]][1]; if (ok) { sc++; vib(8); } else { vib([30, 30, 30]); toast(TF[pool[i]][1] ? "C'était vrai" : "C'était faux"); } i++; const s = document.getElementById("arc-sc"); if (s) s.textContent = sc; q(); }, stop: () => clearTimeout(tm) };
  q();
}

/* ---------- 🎡 Roue du jour : un mini-défi par jour ---------- */
const WHEEL = ["20 pompes", "30 squats", "1 min de gainage", "15 dips", "10 burpees", "40 fentes", "50 jumping jacks", "5 tractions", "2 min de corde à sauter", "30 crunchs", "20 pompes diamant", "45 s de chaise contre le mur"];
function wheelCard() {
  if (!isMe()) return "";
  const w = state.wheel && state.wheel.d === todayKey() ? state.wheel : null;
  return `<div class="card wheel"><div class="row between"><h3>🎡 Roue du jour</h3>${w && w.ok ? `<span class="tag">✅ fait</span>` : ""}</div>
    ${w ? `<p class="wheel-r">${esc(WHEEL[w.i])}</p>${w.ok ? `<p class="small muted" style="text-align:center">Reviens demain pour un nouveau tirage</p>` : `<button type="button" class="btn primary sm" style="width:100%" data-act="wheelok">C'est fait ✅</button>`}`
      : `<p class="small muted" style="margin-top:4px">Un mini-défi tiré au sort chaque jour, à faire n'importe où.</p><button type="button" class="btn primary sm" style="margin-top:10px" data-act="wheelspin">Tourner la roue</button>`}</div>`;
}
function wheelSpin() {
  const i = Math.floor(Math.random() * WHEEL.length);
  state.wheel = { d: todayKey(), i, ok: false }; save(true); hardRender();
  openSheet(`<div style="text-align:center"><div class="wheel-spin" id="wsp">🎡</div><p class="wheel-r" id="wsr">…</p></div><div class="acts"><button type="button" class="btn ghost" data-close>OK</button></div>`);
  let k = 0; const t = setInterval(() => { const r = document.getElementById("wsr"); if (r) r.textContent = WHEEL[(i + k++) % WHEEL.length]; if (k > 14) { clearInterval(t); if (r) r.textContent = WHEEL[i]; vib([20, 40, 20]); } }, 90 + k * 8);
}
function wheelOk() { if (!state.wheel) return; state.wheel.ok = true; state.wheelN = (state.wheelN || 0) + 1; save(true); profTouch({ wheelN: state.wheelN }); vib([20, 40, 20]); toast("🎡 Défi du jour validé !"); teamSay(`🎡 Défi de la roue fait : ${WHEEL[state.wheel.i]} ✅`); softRender(); }

/* ---------- 🧘 Étirements guidés (après la séance) ---------- */
const STRETCH = [["Quadriceps", "Debout, attrape ton pied derrière toi, genoux serrés. Change de jambe à la moitié."], ["Ischios", "Jambe tendue sur un banc, penche-toi doucement en avant, dos droit."], ["Pectoraux", "Avant-bras contre un mur, tourne doucement le buste de l'autre côté. Change à la moitié."],
  ["Dos", "Mains jointes devant toi, arrondis le dos et pousse loin vers l'avant."], ["Épaules", "Bras tendu en travers de la poitrine, tire avec l'autre bras. Change à la moitié."], ["Triceps", "Main dans le dos par-dessus l'épaule, pousse le coude avec l'autre main. Change à la moitié."],
  ["Fessiers", "Assis, croise une jambe sur l'autre et ramène le genou vers toi. Change à la moitié."], ["Mollets", "Mains au mur, une jambe tendue derrière, talon au sol. Change à la moitié."]];
let strT = 0;
function stretchOpen(i = 0) {
  clearInterval(strT);
  if (i >= STRETCH.length) { closeSheet(null); toast("🧘 Étirements finis, bien joué !"); state.stretchN = (state.stretchN || 0) + 1; save(true); profTouch({ stretchN: state.stretchN }); return; }
  const [n, d] = STRETCH[i]; let left = 30;
  openSheet(`<p class="eyebrow">Étirements · ${i + 1}/${STRETCH.length}</p><h3 id="sheet-h" style="margin-top:6px">🧘 ${esc(n)}</h3><p class="small muted" style="margin-top:6px">${esc(d)}</p>
    <p class="stop-n" id="str-n">30</p><p class="xs muted" style="text-align:center">Respire calmement, sans forcer jusqu'à la douleur</p>
    <div class="acts"><button type="button" class="btn primary" data-act="strnext" data-v="${i + 1}">${i + 1 < STRETCH.length ? "Suivant" : "Terminer"}</button><button type="button" class="btn ghost" data-act="strstop">Arrêter</button></div>`);
  strT = setInterval(() => { left--; const el = document.getElementById("str-n"); if (!el) { clearInterval(strT); return; } el.textContent = left; if (left === 15 && /Change/.test(d)) { vib(30); toast("↔️ Change de côté"); } if (left <= 0) { vib([20, 40, 20]); stretchOpen(i + 1); } }, 1000);
}

/* ---------- 📊 Bilan de la semaine ---------- */
function weekRecap() {
  if (!isMe()) return "";
  const d = new Date(), ws = weekStartOf(d), cur = dKey(ws), prev = dKey(addDays(ws, -7)), mine = l => l.entries && l.entries[state.me];
  const st = (a, b) => { const ls = state.logs.filter(l => mine(l) && l.date >= a && l.date < b); let vol = 0, sets = 0; ls.forEach(l => Object.values(l.entries[state.me]).forEach(ss => (ss || []).forEach(s => { sets++; vol += (+s.kg || 0) * (+s.reps || 0); }))); return { n: new Set(ls.map(l => l.date)).size, vol: Math.round(vol), sets, pr: ls.reduce((x, l) => x + (((l.prs || {})[state.me] || []).length), 0) }; };
  const a = st(cur, "9999"), b = st(prev, cur);
  if (!a.n && !b.n) return "";
  const arrow = (x, y) => x > y ? `<small class="up">▲ ${fmtInt(x - y)}</small>` : x < y ? `<small class="down">▼ ${fmtInt(y - x)}</small>` : `<small class="muted">=</small>`;
  return `<div class="card wrec"><h3>📊 Ma semaine</h3><p class="xs muted">comparé à la semaine dernière</p>
    <div class="wrec-g"><div><b>${a.n}</b><span>séance${a.n > 1 ? "s" : ""}</span>${arrow(a.n, b.n)}</div><div><b>${a.sets}</b><span>séries</span>${arrow(a.sets, b.sets)}</div><div><b>${fmtInt(a.vol)}</b><span>kg soulevés</span>${arrow(a.vol, b.vol)}</div><div><b>${a.pr}</b><span>records</span>${arrow(a.pr, b.pr)}</div></div>${wrecHealth(cur)}</div>`;
}

function wrecHealth(cur) {
  if (typeof health === "undefined" || !health || !health.days) return "";
  const ds = Object.entries(health.days).filter(([d]) => d >= cur), st = ds.reduce((a, [, v]) => a + (v.steps || 0), 0), sl = ds.map(([, v]) => v.sleep).filter(Boolean);
  if (!st && !sl.length) return "";
  return `<p class="small" style="margin-top:10px;text-align:center">${st ? `👟 <b>${fmtInt(st)}</b> pas` : ""}${st && sl.length ? " · " : ""}${sl.length ? `😴 <b>${fmt(sl.reduce((a, b) => a + b, 0) / sl.length)} h</b> de sommeil en moyenne` : ""}</p>`;
}
/* ---------- 🐘 Tu as soulevé l'équivalent de… ---------- */
function liftedCard() {
  if (!isMe()) return "";
  let kg = 0; state.logs.forEach(l => { const e = l.entries && l.entries[state.me]; if (e) Object.values(e).forEach(ss => (ss || []).forEach(s => { kg += (+s.kg || 0) * (+s.reps || 0); })); });
  if (kg < 500) return "";
  const T = [[180000, "🐋", "baleine bleue", "baleines bleues"], [6000, "🐘", "éléphant", "éléphants"], [1200, "🚗", "voiture", "voitures"], [500, "🐻", "ours", "ours"], [80, "🧍", "humain", "humains"]];
  const t = T.find(x => kg >= x[0]) || T[T.length - 1], n = kg / t[0];
  return `<div class="card lifted"><h3>${t[1]} Depuis le début</h3><p class="small" style="margin-top:4px">Tu as soulevé <b>${fmtInt(Math.round(kg))} kg</b> au total, soit l'équivalent de <b>${n >= 10 ? fmtInt(Math.round(n)) : n.toFixed(1).replace(".", ",")} ${n >= 2 ? t[3] : t[2]}</b> !</p></div>`;
}

/* ---------- 💡 Conseil du jour ---------- */
const TIPS = ["Note tes charges à chaque séance : c'est comme ça qu'on voit qu'on progresse.", "Ajoute une rep ou 2,5 kg quand toutes tes séries passent facilement.", "Dors 7 à 9 h : c'est la nuit que le muscle se construit.", "Bois un grand verre d'eau avant la séance.",
  "Contrôle la descente : 2 à 3 secondes, c'est là que le muscle travaille le plus.", "Un bon échauffement : 2 séries légères de ton premier exercice.", "Mange des protéines à chaque repas (œufs, poulet, poisson, lentilles…).", "Garde le dos droit au soulevé de terre, la barre près des jambes.",
  "Pousse avec les talons au squat, les genoux suivent la direction des pieds.", "Serre les omoplates au développé couché pour protéger les épaules.", "Les jambes, on ne les saute pas 😉", "2 minutes de repos sur les gros exercices, 1 minute sur les petits.",
  "Filme ta technique de temps en temps pour la vérifier.", "La régularité bat l'intensité : 3 séances par semaine pendant un an, c'est énorme.", "Une mauvaise séance vaut mieux qu'une séance ratée.", "Respire : souffle en poussant, inspire en descendant.",
  "Étire-toi après la séance, pas avant les charges lourdes.", "Varie tes prises aux tractions : larges, serrées, supination.", "Mets ton téléphone en mode avion entre les séries… sauf pour l'appli 😄", "Un pote qui t'attend à la salle, c'est la meilleure motivation."];
function tipCard() {
  if (!isMe() || state.tipOff === todayKey()) return "";
  const i = Math.floor(Date.now() / 864e5) % TIPS.length;
  return `<div class="card tip"><div class="row between"><h3>💡 Conseil du jour</h3><button type="button" class="swap" data-act="tipoff" aria-label="Masquer pour aujourd'hui">✕</button></div><p class="small" style="margin-top:4px">${esc(TIPS[i])}</p></div>`;
}

/* ---------- 🎲 Séance surprise ---------- */
function surpriseGo() {
  const street = isStreet(meM()), ids = Object.keys(street ? SEX : EX).filter(id => EX[id] && EX[id].m && (street ? (SEX[id].min || 0) <= 12 : !SEX[id]) && !/cardio/i.test(EX[id].m));
  const by = {}; ids.forEach(id => { const g = EX[id].m.split(" / ")[0]; (by[g] = by[g] || []).push(id); });
  const groups = Object.keys(by).sort(() => Math.random() - .5).slice(0, 5), ex = groups.map(g => by[g][Math.floor(Math.random() * by[g].length)]);
  if (ex.length < 3) { toast("Pas assez d'exercices"); return; }
  confirmDrop().then(ok => { if (!ok) return;
    const c = { id: "c_surprise", name: "Séance surprise 🎲", ex };
    state.customSess = (state.customSess || []).filter(x => x.id !== c.id).concat(c);
    registerCustom([c], state.me); newDraft(c.id); save(true); schedulePush(800); go("seance"); window.scrollTo(0, 0);
    toast(`🎲 ${ex.length} exercices tirés au sort : ${groups.join(", ")}`); });
}
/* ---------- actions ---------- */
function v65Act(act, b) {
  switch (act) {
    case "arcade": arcOpen(); return true;
    case "wheelspin": wheelSpin(); return true;
    case "wheelok": wheelOk(); return true;
    case "stretch": stretchOpen(0); return true;
    case "strnext": stretchOpen(+b.dataset.v); return true;
    case "strstop": clearInterval(strT); closeSheet(null); return true;
    case "surprise": surpriseGo(); return true;
    case "tipoff": state.tipOff = todayKey(); save(true); softRender(); return true;
  }
  return false;
}
