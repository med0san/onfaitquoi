/* =================================================================
   v66 : Flappy Haltère, Casse-briques, sons des jeux, jeu de la
   semaine (tournoi), ma séance en story, nouveaux trophées
   ================================================================= */

/* ---------- 🔊 Sons des jeux (petits bips, coupables) ---------- */
let sfxCtx = null;
function sfx(kind) {
  if (state.gMute) return;
  try {
    sfxCtx = sfxCtx || new (window.AudioContext || window.webkitAudioContext)();
    const T = { tap: [[660, .04]], ok: [[880, .06], [1320, .08]], bad: [[220, .12]], win: [[523, .08], [659, .08], [784, .08], [1046, .16]], end: [[392, .1], [294, .18]], jump: [[520, .05]], hit: [[300, .05]] }[kind] || [[600, .05]];
    let t = sfxCtx.currentTime;
    for (const [f, d] of T) { const o = sfxCtx.createOscillator(), g = sfxCtx.createGain(); o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(sfxCtx.destination); o.start(t); o.stop(t + d + .01); t += d; }
  } catch (e) {}
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("#arc [data-g]"); if (b && !/close|menu|mute/.test(b.dataset.g)) sfx("tap"); if (b && b.dataset.g === "mute") { e.stopPropagation(); state.gMute = !state.gMute; save(true); b.textContent = state.gMute ? "🔇" : "🔊"; if (!state.gMute) sfx("ok"); } }, true);

/* ---------- 🏋️ Flappy Haltère ---------- */
function flappy() {
  arcFrame("flappy", `<canvas id="fl" width="320" height="440" class="snk" style="touch-action:manipulation"></canvas><p class="xs muted" style="text-align:center;margin-top:8px">Touche l'écran pour monter l'haltère, passe entre les barres</p>`, "0");
  const cv = document.getElementById("fl"), cx = cv.getContext("2d");
  let y = 200, vy = 0, pipes = [], sc = 0, alive = true, started = false, raf = 0, last = 0;
  const GAP = 130, W = 52;
  const flap = () => { if (!alive) return; if (!started) { started = true; last = performance.now(); raf = requestAnimationFrame(loop); } vy = -5.6; sfx("jump"); };
  const draw = () => {
    const g = cx.createLinearGradient(0, 0, 0, 440); g.addColorStop(0, "#14202b"); g.addColorStop(1, "#0d1116"); cx.fillStyle = g; cx.fillRect(0, 0, 320, 440);
    for (const p of pipes) { cx.fillStyle = "#6b7280"; cx.fillRect(p.x, 0, W, p.y); cx.fillRect(p.x, p.y + GAP, W, 440 - p.y - GAP); cx.fillStyle = "#9ca3af"; cx.fillRect(p.x - 4, p.y - 14, W + 8, 14); cx.fillRect(p.x - 4, p.y + GAP, W + 8, 14); }
    cx.save(); cx.translate(80, y); cx.rotate(Math.max(-.5, Math.min(.8, vy / 10)));
    cx.fillStyle = "#c6f19d"; cx.fillRect(-18, -3, 36, 6); cx.fillStyle = "#e5e7eb"; cx.fillRect(-22, -11, 8, 22); cx.fillRect(14, -11, 8, 22); cx.restore();
    cx.fillStyle = "#fff"; cx.font = "bold 34px system-ui"; cx.textAlign = "center"; cx.fillText(sc, 160, 56);
    if (!started) { cx.font = "bold 18px system-ui"; cx.fillText("Touche pour commencer", 160, 300); }
  };
  const loop = now => {
    if (!alive) return;
    const k = Math.min(2, (now - last) / 16.7); last = now;
    vy += .32 * k; y += vy * k;
    if (!pipes.length || pipes[pipes.length - 1].x < 140) pipes.push({ x: 330, y: 60 + Math.random() * (440 - GAP - 120), ok: false });
    for (const p of pipes) { p.x -= (2.4 + sc * .04) * k; if (!p.ok && p.x + W < 62) { p.ok = true; sc++; sfx("ok"); const e = document.getElementById("arc-sc"); if (e) e.textContent = sc; } }
    pipes = pipes.filter(p => p.x > -70);
    const hit = y < 10 || y > 430 || pipes.some(p => 98 > p.x && 62 < p.x + W && (y - 11 < p.y || y + 11 > p.y + GAP));
    draw();
    if (hit) { alive = false; sfx("end"); setTimeout(() => arcEnd("flappy", sc, `${sc} barre${sc > 1 ? "s" : ""} passée${sc > 1 ? "s" : ""}`), 400); return; }
    raf = requestAnimationFrame(loop);
  };
  cv.addEventListener("pointerdown", e => { e.preventDefault(); flap(); });
  arc = { id: "flappy", key: e => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); flap(); } }, stop: () => { alive = false; cancelAnimationFrame(raf); } };
  draw();
}

/* ---------- 🧱 Casse-briques ---------- */
function brick() {
  arcFrame("brick", `<canvas id="br" width="320" height="440" class="snk" style="touch-action:none"></canvas><p class="xs muted" style="text-align:center;margin-top:8px">Glisse le doigt pour bouger la barre · 3 vies</p>`, "0");
  const cv = document.getElementById("br"), cx = cv.getContext("2d"), C = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6"];
  let px = 130, bx = 160, by = 380, vx = 2.6, vy = -3.4, sc = 0, lives = 3, alive = true, raf = 0, stuck = true, last = 0, lvl = 1;
  let bricks = [];
  const fill = () => { bricks = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) bricks.push({ x: 8 + c * 44, y: 50 + r * 20, c: C[r], on: true }); };
  fill();
  const draw = () => {
    cx.fillStyle = "#101214"; cx.fillRect(0, 0, 320, 440);
    for (const b of bricks) if (b.on) { cx.fillStyle = b.c; cx.fillRect(b.x, b.y, 40, 16); }
    cx.fillStyle = "#c6f19d"; cx.fillRect(px, 410, 60, 10);
    cx.beginPath(); cx.arc(bx, by, 6, 0, 7); cx.fillStyle = "#fff"; cx.fill();
    cx.fillStyle = "#9ca3af"; cx.font = "13px system-ui"; cx.textAlign = "left"; cx.fillText("❤️".repeat(lives), 8, 28); cx.textAlign = "right"; cx.fillText("Niveau " + lvl, 312, 28);
    if (stuck) { cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.font = "bold 16px system-ui"; cx.fillText("Touche pour lancer", 160, 300); }
  };
  const loop = now => {
    if (!alive) return;
    const k = Math.min(2, (now - last) / 16.7); last = now;
    if (stuck) { bx = px + 30; by = 402; }
    else {
      bx += vx * k; by += vy * k;
      if (bx < 6 || bx > 314) { vx = -vx; bx = Math.max(6, Math.min(314, bx)); }
      if (by < 6) { vy = Math.abs(vy); }
      if (by > 404 && by < 416 && bx > px - 4 && bx < px + 64 && vy > 0) { vy = -Math.abs(vy); vx = ((bx - px - 30) / 30) * 4; sfx("hit"); }
      for (const b of bricks) if (b.on && bx > b.x - 5 && bx < b.x + 45 && by > b.y - 5 && by < b.y + 21) { b.on = false; vy = -vy; sc++; sfx("ok"); const e = document.getElementById("arc-sc"); if (e) e.textContent = sc; break; }
      if (!bricks.some(b => b.on)) { lvl++; fill(); stuck = true; vy = -3.4 - lvl * .4; sfx("win"); }
      if (by > 450) { lives--; sfx("bad"); vib(40); if (lives <= 0) { alive = false; draw(); setTimeout(() => arcEnd("brick", sc, `${sc} brique${sc > 1 ? "s" : ""} cassée${sc > 1 ? "s" : ""}`), 300); return; } stuck = true; vy = -3.4 - (lvl - 1) * .4; }
    }
    draw(); raf = requestAnimationFrame(loop);
  };
  const moveTo = e => { const r = cv.getBoundingClientRect(); px = Math.max(0, Math.min(260, (e.clientX - r.left) / r.width * 320 - 30)); };
  cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); moveTo(e); if (stuck) { stuck = false; vx = (Math.random() < .5 ? -1 : 1) * 2.4; } });
  cv.addEventListener("pointermove", e => { if (e.buttons || e.pointerType === "touch") moveTo(e); });
  arc = { id: "brick", key: e => { if (e.key === "ArrowLeft") px = Math.max(0, px - 24); else if (e.key === "ArrowRight") px = Math.min(260, px + 24); else if (e.key === " " && stuck) stuck = false; }, stop: () => { alive = false; cancelAnimationFrame(raf); } };
  last = performance.now(); raf = requestAnimationFrame(loop);
}
GAMES.unshift({ id: "flappy", ic: "🏋️", n: "Flappy Haltère", d: "Passe entre les barres", hi: true }, { id: "brick", ic: "🧱", n: "Casse-briques", d: "Casse tout, 3 vies", hi: true });
GAMES.find(g => g.id === "g2048").ic = "🔢";
const GAME_EXTRA = { flappy, brick };

/* ---------- 🏆 Jeu de la semaine (le même calcul que le bot Discord) ---------- */
const WEEK_GAMES = ["snake", "flappy", "g2048", "aim", "brick", "plates", "simon", "ana", "tf", "pfc"];
function weekGame(wk) { wk = wk || wkMon(); return WEEK_GAMES[Math.floor(Date.parse(wk + "T00:00:00Z") / (7 * 864e5)) % WEEK_GAMES.length]; }
function gWeekScore(id, v) {
  const wk = wkMon(); if (id !== weekGame(wk) || v == null) return;
  const cur = state.gWeek && state.gWeek.wk === wk ? state.gWeek.v : null;
  if (cur != null && v <= cur) return;
  state.gWeek = { wk, id, v }; save(true); profTouch({ gw: state.gWeek });
  toast(`🏆 Jeu de la semaine : ton meilleur score passe à ${v}`);
}
function weekBoard() {
  const wk = wkMon(), id = weekGame(wk);
  return teamMembers().map(m => ({ m, w: m.id === state.me ? state.gWeek : m.gw })).filter(r => r.w && r.w.wk === wk && r.w.id === id).sort((a, b) => b.w.v - a.w.v);
}
function weekGameCard() {
  if (!isMe()) return "";
  const id = weekGame(), g = gDef(id), rows = weekBoard().slice(0, 5);
  return `<div class="card wgame"><div class="row between"><h3>🏆 Jeu de la semaine</h3><span class="tag">${g.ic} ${esc(g.n)}</span></div>
    <p class="xs muted" style="margin-top:2px">Le meilleur score de la semaine gagne · le bot annonce le champion dimanche soir</p>
    ${rows.length ? `<div style="margin-top:8px">${rows.map((r, i) => `<div class="row between small" style="padding:3px 0"><span>${["🥇", "🥈", "🥉"][i] || "▫️"} ${esc(r.m.id === state.me ? "Toi" : r.m.name)}</span><b>${r.w.v}</b></div>`).join("")}</div>` : `<p class="small muted" style="margin-top:8px">Personne n'a encore joué cette semaine : prends la tête !</p>`}
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary sm" data-act="wgplay">Jouer</button><button type="button" class="btn ghost sm" data-act="arcade">Tous les jeux</button></div></div>`;
}

/* ---------- 📸 Ma séance en story (image faite automatiquement) ---------- */
function sessStoryCard() {
  if (!isMe() || !doneToday() || state.sessStory === todayKey()) return "";
  return `<div class="card sstory"><div class="row between"><div><h3>📸 Ta séance en story</h3><p class="small muted" style="margin-top:4px">On fait une belle image de ta séance du jour, tu la partages au groupe pour 24 h.</p></div></div>
    <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn primary sm" data-act="sstory">Créer l'image</button><button type="button" class="btn ghost sm" data-act="sstoryno">Non merci</button></div></div>`;
}
async function sessStoryImg() {
  const ls = logsOn(todayKey()).filter(l => l.entries && l.entries[state.me]), m = meM();
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0b0b0c"); g.addColorStop(.6, "#16210f"); g.addColorStop(1, "#2a3d1a"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#c6f19d"; x.font = "700 46px system-ui, sans-serif"; x.fillText("ON FAIT QUOI ?", 80, 150);
  x.fillStyle = "#fff"; x.font = "800 96px system-ui, sans-serif";
  const nm = (ls[0] && ls[0].name) || "Séance"; x.fillText(nm.length > 18 ? nm.slice(0, 17) + "…" : nm, 80, 290);
  x.fillStyle = "#a3a3a3"; x.font = "500 44px system-ui, sans-serif"; x.fillText(`${m.name} · ${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}`, 80, 360);
  let vol = 0, sets = 0, prs = 0, yy = 500, dur = 0; const rows = [];
  ls.forEach(l => { prs += ((l.prs || {})[state.me] || []).length; dur += ((l.dur || {})[state.me] || 0); Object.entries(l.entries[state.me]).forEach(([id, ss]) => { const best = (ss || []).reduce((a, s) => (+s.kg || 0) >= (+a.kg || 0) ? s : a, {}); (ss || []).forEach(s => { sets++; vol += (+s.kg || 0) * (+s.reps || 0); }); rows.push({ n: (EX[id] || {}).n || id, best, n2: (ss || []).length, pr: ((l.prs || {})[state.me] || []).includes(id) }); }); });
  const stat = (v, l, i) => { const sx = 80 + i * 320; x.fillStyle = "rgba(255,255,255,.07)"; x.beginPath(); x.roundRect ? x.roundRect(sx, 420, 290, 170, 28) : x.rect(sx, 420, 290, 170); x.fill(); x.fillStyle = "#c6f19d"; x.font = "800 72px system-ui, sans-serif"; x.fillText(v, sx + 30, 510); x.fillStyle = "#d4d4d4"; x.font = "500 34px system-ui, sans-serif"; x.fillText(l, sx + 30, 565); };
  stat(String(sets), "séries", 0); stat(vol >= 1000 ? (vol / 1000).toFixed(1).replace(".", ",") + " t" : Math.round(vol) + " kg", "soulevés", 1); stat(prs ? "🔥 " + prs : (dur ? dur + " min" : "✅"), prs ? `record${prs > 1 ? "s" : ""}` : (dur ? "de séance" : "fait"), 2);
  yy = 690;
  for (const r of rows.slice(0, 9)) {
    x.fillStyle = "#fff"; x.font = "600 48px system-ui, sans-serif"; const t = r.n.length > 24 ? r.n.slice(0, 23) + "…" : r.n; x.fillText((r.pr ? "🏆 " : "") + t, 80, yy);
    x.fillStyle = "#a3a3a3"; x.font = "500 38px system-ui, sans-serif"; x.fillText(`${r.n2} série${r.n2 > 1 ? "s" : ""}${r.best.kg ? ` · max ${String(r.best.kg).replace(".", ",")} kg × ${r.best.reps || "?"}` : r.best.reps ? ` · ${r.best.reps} reps` : ""}`, 80, yy + 54);
    yy += 130;
  }
  if (rows.length > 9) { x.fillStyle = "#a3a3a3"; x.font = "500 38px system-ui, sans-serif"; x.fillText(`+ ${rows.length - 9} autre${rows.length - 9 > 1 ? "s" : ""}`, 80, yy); }
  x.fillStyle = "#c6f19d"; x.font = "700 52px system-ui, sans-serif"; x.textAlign = "center"; x.fillText("💪 Qui vient demain ?", W / 2, H - 120);
  return await new Promise(ok => c.toBlob(ok, "image/jpeg", .86));
}
async function sessStoryGo() {
  try {
    const blob = await sessStoryImg(); if (!blob) throw new Error("img");
    stDraft = null;
    const url = URL.createObjectURL(blob);
    openSheet(`<p class="eyebrow">Ta séance</p><h3 id="sheet-h" style="margin-top:6px">📸 Ta story est prête</h3>
      <div class="st-prev"><img src="${url}" alt="Résumé de la séance"></div>
      <input class="input" id="st-cap" maxlength="120" placeholder="Une légende ? (facultatif)" style="margin-top:10px">
      <div class="acts"><button type="button" class="btn primary" data-act="stsend">Publier pour le groupe</button><button type="button" class="btn ghost" data-act="sharest">📲 Insta, Snap, WhatsApp…</button><button type="button" class="btn ghost" data-close>Annuler</button></div>`);
    stDraft = { f: new File([blob], "seance.jpg", { type: "image/jpeg" }), video: false, url, sess: true };
  } catch (e) { toast("Image pas créée"); }
}

/* ---------- 🏅 Nouveaux trophées ---------- */
TROPHIES.push(
  ["gamer", "🕹️", "Gamer", "Un record dans 5 jeux de la salle de jeux", s => Object.keys(((s.mid === state.me ? { gb: state.gBest } : member(s.mid)) || {}).gb || {}).length >= 5],
  ["wheel7", "🎡", "Accro à la roue", "7 défis de la roue du jour", s => ((s.mid === state.me ? state.wheelN : (member(s.mid) || {}).wheelN) || 0) >= 7],
  ["stretch10", "🧘", "Souple", "10 étirements guidés jusqu'au bout", s => ((s.mid === state.me ? state.stretchN : (member(s.mid) || {}).stretchN) || 0) >= 10],
  ["story1", "📸", "Star", "Poster sa première story", s => ((s.mid === state.me ? state.storyN : (member(s.mid) || {}).storyN) || 0) >= 1],
  ["wgame", "👑", "Champion de la semaine", "Finir 1er au jeu de la semaine", s => ((s.mid === state.me ? state.wgWins : (member(s.mid) || {}).wgWins) || 0) >= 1]
);
// une semaine terminée où j'étais premier : je le note (une fois)
function wgCheckWin() {
  if (!isMe()) return;
  const w = state.gWeek; if (!w || w.wk === wkMon() || state.wgDone === w.wk) return;
  const best = teamMembers().filter(m => m.id !== state.me && m.gw && m.gw.wk === w.wk && m.gw.id === w.id).every(m => m.gw.v < w.v);
  state.wgDone = w.wk; if (best) { state.wgWins = (state.wgWins || 0) + 1; profTouch({ wgWins: state.wgWins }); toast("👑 Tu as gagné le jeu de la semaine dernière !"); }
  save(true);
}
setTimeout(wgCheckWin, 8000);

function v66Act(act, b) {
  switch (act) {
    case "wgplay": arcOpen(); gPlay(weekGame()); return true;
    case "sstory": sessStoryGo(); return true;
    case "sstoryno": state.sessStory = todayKey(); save(true); softRender(); return true;
  }
  return false;
}
