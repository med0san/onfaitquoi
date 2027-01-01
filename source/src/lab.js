/* =================================================================
   LABO : moteur scientifique (volume, progression, autorégulation,
   dépense réelle, niveaux de force, duel à poids égal, rapport).
   ================================================================= */

if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
  };
}
/* ---------- muscles ---------- */
const MUS = {
  pecs: "Pectoraux", dos: "Dos", epaules: "Épaules", arr_ep: "Arrière d'épaules", biceps: "Biceps", triceps: "Triceps",
  quadris: "Quadriceps", ischios: "Ischios", fessiers: "Fessiers", mollets: "Mollets", abdos: "Abdos", lombaires: "Lombaires"
};
/* part d'une série comptée pour chaque muscle : 1 = moteur principal, 0,5 = synergiste */
const GMUS = {
  press_h: { pecs: 1, triceps: .5, epaules: .5 }, press_i: { pecs: 1, epaules: .5, triceps: .5 }, fly: { pecs: 1 },
  dips: { triceps: 1, pecs: .5, epaules: .5 }, vpull: { dos: 1, biceps: .5, arr_ep: .5 }, row: { dos: 1, biceps: .5, arr_ep: .5 },
  ohp: { epaules: 1, triceps: .5 }, lat: { epaules: 1 }, rear: { arr_ep: 1, dos: .5 },
  squat: { quadris: 1, fessiers: .5 }, squat2: { quadris: 1, fessiers: .5 }, hinge: { ischios: 1, fessiers: 1, lombaires: .5 },
  hip: { fessiers: 1, ischios: .5 }, lunge: { quadris: 1, fessiers: 1 }, curl_j: { ischios: 1 }, ext_j: { quadris: 1 },
  abd: { fessiers: 1 }, calf: { mollets: 1 }, biceps: { biceps: 1 }, hammer: { biceps: 1 }, triceps: { triceps: 1 }, abs: { abdos: 1 },
  shrug: { dos: .5 }, add: {}
};
/* séries par semaine : mv = maintien, lo–hi = zone de croissance (Schoenfeld 2017, Baz-Valle 2022, Bickel 2011) */
const LAND = {
  pecs: [6, 10, 20], dos: [6, 10, 22], epaules: [6, 10, 22], arr_ep: [4, 8, 18], biceps: [4, 8, 18], triceps: [4, 8, 16],
  quadris: [6, 10, 20], ischios: [4, 8, 16], fessiers: [4, 8, 18], mollets: [6, 8, 16], abdos: [0, 6, 16], lombaires: [0, 3, 10]
};
const exMus = id => (EX[id] && GMUS[EX[id].g]) || {};
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

/* séries faites cette semaine (lundi → dimanche) et séries prévues par le programme */
function weekVolume(mid, ref) {
  const mon = monday(ref || new Date()), from = dKey(mon), to = dKey(addDays(mon, 6));
  const done = {}, last = {};
  Object.keys(MUS).forEach(k => { done[k] = 0; });
  for (const l of state.logs) {
    const e = l.entries && l.entries[mid]; if (!e) continue;
    for (const [id, sets] of Object.entries(e)) {
      const mu = exMus(id);
      for (const [k, f] of Object.entries(mu)) {
        if (l.date >= from && l.date <= to) done[k] += f * sets.length;
        if (f >= 1 && (!last[k] || l.ts > last[k])) last[k] = l.ts || fromKey(l.date).getTime();
      }
    }
  }
  return { done, last };
}
function plannedVolume(m) {
  const out = {}; Object.keys(MUS).forEach(k => { out[k] = 0; });
  const rot = rotFor(m), n = (m.days || defDays(m)).length, per = n / rot.length;
  rot.forEach(sid => items(sid, m.goal).forEach(it => {
    const id = resolveEx(it.ex, m.id), e = EX[id], t = target(m.goal, it.slot, e);
    for (const [k, f] of Object.entries(exMus(id))) out[k] += f * t.sets * per;
  }));
  return out;
}

/* ---------- autorégulation : forme du jour ---------- */
const READY_Q = [
  ["s", "Sommeil", ["< 6 h", "6-7 h", "7 h +"]],
  ["c", "Courbatures", ["Fortes", "Un peu", "Aucune"]],
  ["e", "Énergie", ["À plat", "Moyenne", "En feu"]]
];
function readiness(mid) {
  const d = state.draft, r = d && d.ready && d.ready[mid];
  if (!r || READY_Q.some(([k]) => r[k] == null)) return null;
  const score = Math.round((r.s * 1.2 + r.c + r.e) / 6.4 * 100);
  return { score, mode: score <= 35 ? "light" : score >= 80 ? "push" : "normal" };
}
function isDeload() {
  if (state.deload === false) return false;
  return weekNo() % 6 === 0;
}
/* la cible du jour : programme + semaine de décharge + forme du jour */
function tgt(m, slot, e, ov) {
  const t = Object.assign({}, target(m.goal, slot, e)), r = readiness(m.id);
  t.load = 1; t.notes = [];
  if (isDeload()) { t.sets = Math.max(2, t.sets - 1); t.load = .9; t.notes.push("semaine de décharge"); }
  else if (r && r.mode === "light") { if (slot !== "main") t.sets = Math.max(2, t.sets - 1); t.load = .95; t.notes.push("mode allégé"); }
  t.rir = slot === "main" ? (r && r.mode === "light" ? 3 : 2) : (r && r.mode === "push" ? 0 : 1);
  t.rest = expressRest(t.rest, slot);
  if (isDeload()) t.rir = 4;
  if (ov && ov.soft) t.sets = Math.min(t.sets, ov.s);
  else if (ov) { t.sets = ov.s; t.reps = e.k === "time" ? ov.r + " s" : ov.r; t.load = 1; t.notes = []; }
  return t;
}
const rirTxt = n => n >= 4 ? "très facile, garde 4 reps sous le pied" : n === 0 ? "jusqu'à l'échec propre" : `garde ${n} rep${n > 1 ? "s" : ""} sous le pied`;

/* ---------- progression : double progression + RIR + reset si plateau ---------- */
function history(mid, exId, n) {
  const out = [];
  for (let i = state.logs.length - 1; i >= 0 && out.length < n; i--) {
    const l = state.logs[i], s = l.entries && l.entries[mid] && l.entries[mid][exId];
    if (s && s.length) out.push({ date: l.date, sets: s, rir: l.rir && l.rir[mid] ? l.rir[mid][exId] : null, best: e1rm(bestSet(s, EX[exId]), EX[exId]) });
  }
  return out;
}
function plates(kg, bar) {
  let side = (kg - (bar || 20)) / 2; if (side <= 0) return "";
  const out = [];
  for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) while (side >= p - 1e-6) { out.push(p); side -= p; }
  return out.length ? out.map(p => fmt(p, 2)).join(" + ") : "";
}
function warmup(kg, e) {
  if (!kg || e.k === "assist" || e.k === "bw" || e.k === "time") return [];
  const out = [], min = e.k === "bar" ? 20 : e.k === "db" ? 2 : 5;
  [[.4, 8], [.6, 5], [.8, 3]].forEach(([p, r]) => { const v = Math.max(min, roundLoad(kg * p, e.k)); if (v < kg && !out.some(x => x[0] === v)) out.push([v, r]); });
  return out;
}
function suggestion(m, exId, t) {
  const e = EX[exId], start = startLoad(m, exId), all = history(m.id, exId, 14), back = t.ease ? null : easeBack(m, exId);
  let hist = all.filter(h => !easeMark(m.id, h.date, exId)).slice(0, 4); if (!hist.length) hist = all.slice(0, 4);   // v88 : les séances faible / blessé ne comptent pas
  const last = hist[0], shown = all[0];
  const top = topReps(t.reps), low = parseInt(String(t.reps), 10) || top;
  const f = t.load || 1, adj = (v, r) => v == null ? null : fitLoad(e.k === "assist" ? v / f : v * f, e, r);
  const tail = (kg) => {
    const bits = [];
    if (t.rir != null && e.k !== "time") bits.push(`Effort : ${rirTxt(t.rir)}.`);
    if (t.notes && t.notes.length) bits.push(`<span style="color:var(--amber)">${cap(t.notes.join(", "))} : charge −${Math.round((1 - f) * 100)} %.</span>`);
    if (e.k === "bar" && kg && !/smith/i.test(e.n)) { const p = plates(kg); if (p) bits.push(`Par côté : <b>${p}</b>.`); }
    return bits.length ? " " + bits.join(" ") : "";
  };
  if (!last) {
    if (t.ease) return easeTxt(m, exId, t, start, "");
    if (e.k === "assist") return { html: `Départ estimé : <strong>${adj(start)} kg d'aide</strong>. Trop facile ? Baisse l'aide.${tail()}`, kg: adj(start), ghost: null };
    if (e.k === "bw") return { html: `Au poids du corps : note tes reps.${tail()}`, kg: null, ghost: null };
    if (e.k === "time") return { html: "Note combien de secondes tu tiens.", kg: null, ghost: null };
    return { html: `Départ estimé d'après ton gabarit : <strong>${fmt(adj(start))} kg</strong>. Série test : trop facile, ajoute ; trop dur, enlève.${tail(adj(start))}`, kg: adj(start), ghost: null };
  }
  const ls = last.sets, ref = e.k === "assist" ? Math.min(...ls.map(s => s.kg || 0)) : Math.max(0, ...ls.map(s => s.kg || 0));
  const allTop = top && ls.length >= Math.min(t.sets, 3) && ls.every(s => s.reps >= top);
  const failed = low && ls.some(s => s.reps < low - 1);
  const stall = hist.length >= 3 && hist[0].best <= hist[2].best + 0.01 && hist[1].best <= hist[2].best + 0.01;
  const inc = incLoad(e, ref), dbl = last.rir != null && last.rir >= 3 && Math.abs(inc) * 2 <= ref * .2;   // jamais plus de 20 % d'un coup
  const fant = `<span class="ghost-tag">Fantôme</span> ${shortDate(shown.date)} : ${shown.sets.map(s => setTxt(s, e)).join(", ")}${shown.rir != null ? ` · RIR ${shown.rir >= 3 ? "3+" : shown.rir}` : ""}${easeMark(m.id, shown.date, exId) ? " 🩹" : ""}. `;
  if (t.ease) return easeTxt(m, exId, t, ref || null, fant);
  let kg = ref || null, kind = "same";
  if (e.k === "time" || e.k === "bw") kind = allTop ? "up" : "rep";
  else if (stall && !allTop) { kind = "reset"; kg = e.k === "assist" ? ref * 1.15 + 5 : ref * .9; }
  else if (allTop) { kind = "up"; kg = Math.max(0, ref + inc * (dbl ? 2 : 1)); }
  else if (failed && last.rir === 0) kind = "fail";
  if (back) {
    if (back.kg == null) return { html: `${fant}Reprends doucement : arrête avant l'échec.${tail()}`, kg: null, ghost: shown.sets, back };
    kg = adj(back.kg, ref);
    return { html: `${fant}${back.soft ? `Tu étais faible : reprends à <strong>${fmt(kg, 2)} kg</strong>` : back.kg < back.ref ? `Reprise en douceur : <strong>${fmt(kg, 2)} kg</strong>, puis tu remontes vers ${fmt(back.ref, 2)}` : `Retour à ta charge d'avant : <strong>${fmt(kg, 2)} kg</strong>, seulement si tu n'as plus mal`}.${tail(kg)}`, kg, ghost: shown.sets, back };
  }
  kg = e.k === "time" || e.k === "bw" ? null : adj(kg, ref);
  let adv;
  if (e.k === "time") adv = allTop ? "Ajoute 15 s" : "Tiens 5 s de plus que la dernière fois";
  else if (e.k === "bw") { const hv = allTop && harderVariant(m.id, exId); adv = hv ? `<strong>Niveau suivant : ${esc(EX[hv].n)}</strong> (touche « Changer d'exercice »)` : allTop ? (e.street ? "Ralentis la descente (3 s) ou ajoute un sac à dos lesté" : "<strong>Ajoute un lest</strong> (disque ou haltère)") : "Vise +1 rep par série"; }
  else if (kind === "reset") adv = `<span style="color:var(--amber)">Plateau depuis 3 séances</span> : on recule à <strong>${fmt(kg, 2)} kg</strong> et on remonte (c'est la méthode du reset)`;
  else if (kind === "up") adv = e.k === "assist" ? `Baisse l'aide à <strong>${fmt(kg, 2)} kg</strong>` : `Monte à <strong>${fmt(kg, 2)} kg</strong>${dbl ? " (double saut : c'était trop facile)" : ""}`;
  else if (kind === "fail") adv = `Reste à <strong>${fmt(kg, 2)} kg</strong> : dernière fois c'était à l'échec, vise les mêmes reps proprement`;
  else adv = `Reste à <strong>${fmt(kg, 2)} kg</strong>, vise +1 rep`;
  const ghost = ls.map(s => s);
  return { html: `${fant}${adv}.${tail(kg)}`, kg, ghost };
}

/* ---------- énergie : dépense réelle (tendance du poids + calories notées) ---------- */
function weightTrend(m, days) {
  const from = dKey(addDays(new Date(), -(days || 28))), pts = (m.weights || []).filter(w => w.d >= from);
  if (pts.length < 3) return null;
  const t0 = fromKey(pts[0].d).getTime(), xs = pts.map(p => (fromKey(p.d).getTime() - t0) / 864e5), ys = pts.map(p => p.kg);
  const span = xs[xs.length - 1]; if (span < 10) return null;
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) * (x - mx); });
  const slope = sxx ? sxy / sxx : 0;
  return { slope, perWeek: slope * 7, now: my + slope * (span - mx), span, n, from: pts[0].d };
}
function realTDEE(m) {
  const tr = weightTrend(m, 28); if (!tr) return { ok: false, why: "Il faut au moins 3 pesées sur 10 jours ou plus (le mieux : tous les matins, à jeun, après les toilettes)." };
  const days = []; for (let d = fromKey(tr.from); dKey(d) <= todayKey(); d = addDays(d, 1)) { const k = dKey(d); if (k === todayKey()) continue; const t = dayTotals(m.id, k).kcal; if (t >= 800) days.push(t); }
  if (days.length < 7) return { ok: false, why: `Il faut au moins 7 journées de repas complètes sur la période (tu en as ${days.length}). Note tout ce que tu manges, même les grignotages.` };
  const intake = days.reduce((a, b) => a + b) / days.length;
  const tdee = clamp(Math.round((intake - tr.slope * 7700) / 10) * 10, 1300, 5000);
  return { ok: true, tdee, intake: Math.round(intake), trend: tr, days: days.length };
}
function forecast(m) {
  const tr = weightTrend(m, 28); if (!tr || !m.goalWeight) return null;
  const left = m.goalWeight - tr.now;
  if (Math.abs(left) < .2) return { done: true };
  if (Math.sign(left) !== Math.sign(tr.slope) || Math.abs(tr.slope) < 0.005) return { stuck: true, tr };
  return { date: addDays(new Date(), Math.round(left / tr.slope)), tr };
}

/* ---------- force : niveaux et duel à poids égal ---------- */
/* repères approximatifs (e1RM / poids de corps), hommes : débutant, novice, intermédiaire, avancé, élite */
const STD = {
  dc_barre: [.5, .75, 1, 1.5, 2], squat_barre: [.75, 1.25, 1.5, 2, 2.5], sdt_roumain: [.75, 1.1, 1.5, 2, 2.4],
  dev_mil_barre: [.35, .55, .75, .95, 1.15], rowing_barre: [.5, .75, 1, 1.3, 1.6], hip_thrust: [.75, 1.25, 1.75, 2.5, 3.2],
  dci_smith: [.45, .65, .9, 1.25, 1.6], curl_ez: [.2, .4, .6, .85, 1.1]
};
const LVL = ["Débutant", "Novice", "Intermédiaire", "Avancé", "Élite"];
function bestE1(mid, id) { const b = prevBest(mid, id, null); return b ? e1rm(b, EX[id]) : null; }
function level(m, id) {
  const v = bestE1(m.id, id); if (!v) return null;
  const r = v / curWeight(m), s = STD[id]; let i = -1; while (i + 1 < s.length && r >= s[i + 1]) i++;
  const lo = i < 0 ? 0 : s[i], hi = s[Math.min(s.length - 1, i + 1)];
  return { v, r, i, name: i < 0 ? "En route" : LVL[i], next: i + 1 < s.length ? LVL[i + 1] : null, nextKg: i + 1 < s.length ? s[i + 1] * curWeight(m) : null, pct: i + 1 >= s.length ? 1 : clamp((r - lo) / (hi - lo), 0, 1) };
}
function dots(bw) {
  const w = clamp(bw, 40, 210);
  return 500 / (-307.75076 + 24.0900756 * w - 0.1918759221 * w * w + 0.0007391293 * w ** 3 - 0.000001093 * w ** 4);
}

/* ---------- défi d'équipe de la semaine ---------- */
function teamChallenge() {
  const mon = monday(new Date()), pm = addDays(mon, -7);
  const inR = (l, a, b) => l.date >= dKey(a) && l.date <= dKey(addDays(a, 6));
  const thisW = state.logs.filter(l => inR(l, mon)), lastW = state.logs.filter(l => inR(l, pm));
  const tThis = tonnage(thisW, "all"), tLast = tonnage(lastW, "all");
  const goal = Math.max(8000, Math.round(tLast * 1.05 / 500) * 500);
  const prs = thisW.reduce((a, l) => a + Object.values(l.prs || {}).reduce((x, y) => x + y.length, 0), 0);
  const att = new Set(thisW.flatMap(l => Object.keys(l.entries || {}).map(mid => mid + l.date))).size;
  return { tThis, goal, prs, att, attGoal: state.members.length * 6 };
}

/* ---------- carte des muscles (SVG) ---------- */
function muscleFill(k, done, last) {
  const [mv, lo, hi] = LAND[k], v = done[k] || 0;
  if (!v) return { c: "rgba(255,255,255,.07)", t: "pas encore" };
  if (v > hi) return { c: "#ffcf5c", t: "beaucoup" };
  if (v >= lo) return { c: "#c6f19d", t: "zone de croissance" };
  if (v >= mv) return { c: "rgba(198,241,157,.55)", t: "maintien" };
  return { c: "rgba(198,241,157,.25)", t: "début" };
}
/* silhouette anatomique : demi-contours symétriques, lissés (Catmull-Rom → Bézier) */
function smoothPath(pts, closed = true) {
  const P = closed ? pts : pts, n = P.length, g = i => P[(i + n) % n];
  let d = `M${P[0][0]} ${P[0][1]}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), k = 1 / 6;
    d += ` C${(p1[0] + (p2[0] - p0[0]) * k).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) * k).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * k).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) * k).toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d + (closed ? "Z" : "");
}
const mir = pts => pts.map(([x, y]) => [120 - x, y]);
const BODY_R = [[60, 28.5], [64.5, 28], [66, 34], [72, 37], [80, 39], [87, 42.5], [91.5, 50], [92.5, 60], [93.5, 72], [95, 84], [97, 97], [98, 110], [99, 118], [100.5, 126], [98, 132], [94.5, 131], [93, 124], [91, 113], [88, 99], [85.5, 86], [83, 74], [81, 63], [79, 72], [77, 88], [77.5, 100], [80, 112], [81, 126], [80, 146], [77.5, 166], [76.5, 178], [78, 194], [76, 212], [74, 220], [77, 227], [70, 229], [66, 225], [65.5, 214], [64.5, 196], [64, 180], [63.5, 160], [62, 140], [60, 130]];
function bodyOutline() { const r = BODY_R, l = mir(r).reverse(); return smoothPath(r.concat(l.slice(1, -1))); }
const MZ = {
  delt: [[77, 38.5], [85, 41], [90.5, 48], [91.5, 57], [88, 61], [84, 56], [80.5, 47]],
  pec: [[61.5, 43], [69, 40], [77, 41], [81.5, 48], [80.5, 58], [74, 64.5], [65, 65], [61.5, 60]],
  bic: [[83, 61], [88.5, 60], [91.5, 68], [92, 78], [89.5, 85], [86, 84], [84, 74]],
  fore: [[86, 88], [91.5, 87], [95, 97], [96.5, 108], [93, 112], [90, 104], [87.5, 96]],
  obl: [[67, 70], [74.5, 70], [77, 82], [76.5, 96], [71, 104], [67.5, 100]],
  quad: [[63.5, 124], [70, 114], [77.5, 117], [79.5, 130], [79, 148], [75.5, 168], [70.5, 175], [66, 170], [64, 152]],
  tib: [[66, 186], [72.5, 183], [76.5, 192], [75, 206], [70.5, 214], [67, 206], [65.5, 196]],
  trap: [[60, 27], [65, 30], [72, 36.5], [79.5, 39.5], [70, 43], [64, 52], [60, 66]],
  rdelt: [[78.5, 40], [86, 42], [91, 49], [91.5, 57], [87, 58], [82, 50]],
  lat: [[63, 54], [70, 45], [79.5, 47], [81, 58], [79, 72], [75, 88], [68, 98], [62.5, 98]],
  tri: [[83.5, 58], [90, 57], [92.5, 66], [93, 77], [90, 85], [86.5, 82], [84.5, 71]],
  glute: [[60.5, 111], [67, 108], [75.5, 109], [80.5, 117], [80, 128], [73, 135], [64, 133.5], [60.5, 126]],
  ham: [[62.5, 138], [70, 136], [78, 140], [78.5, 152], [76, 166], [71, 176], [66.5, 172], [63.5, 156]],
  calf: [[64.5, 180], [70, 177], [76, 183], [78.5, 195], [75, 207], [70, 212], [66.5, 205], [64.5, 194]]
};
const both = k => smoothPath(MZ[k]) + " " + smoothPath(mir(MZ[k]));
function bodyMap(mid) {
  const { done, last } = weekVolume(mid);
  const F = k => muscleFill(k, done, last).c;
  const out = bodyOutline();
  const sil = dx => `<g transform="translate(${dx} 0)" pointer-events="none"><ellipse cx="60" cy="15.5" rx="9.6" ry="12" fill="url(#bm-skin)" stroke="rgba(255,255,255,.16)" stroke-width=".7"/><path d="${out}" fill="url(#bm-skin)" stroke="rgba(255,255,255,.16)" stroke-width=".7"/></g>`;
  const R = (k, d) => `<path class="mz" data-act="muscle" data-k="${k}" role="button" aria-label="${esc(MUS[k])}" fill="${F(k)}" stroke="rgba(0,0,0,.45)" stroke-width=".6" d="${d}"/>`;
  const line = (d, o = .22) => `<path d="${d}" fill="none" stroke="rgba(0,0,0,${o})" stroke-width=".7" stroke-linecap="round" pointer-events="none"/>`;
  const abs = [68, 78.5, 89].map(y => `<rect x="54.3" y="${y}" width="5.1" height="9.2" rx="2.4"/><rect x="60.6" y="${y}" width="5.1" height="9.2" rx="2.4"/>`).join("") + `<path d="M54.5 100 L59.4 100 L59.4 114 Q56 110 54.5 103 Z M65.5 100 L60.6 100 L60.6 114 Q64 110 65.5 103 Z"/>`;
  const front = `${sil(0)}
    <path d="${both("fore")}" fill="rgba(255,255,255,.06)" pointer-events="none"/>
    ${R("epaules", both("delt"))}
    ${R("pecs", both("pec"))}
    ${R("biceps", both("bic"))}
    <g class="mz" data-act="muscle" data-k="abdos" role="button" aria-label="${esc(MUS.abdos)}" fill="${F("abdos")}" stroke="rgba(0,0,0,.45)" stroke-width=".6">${abs}<path d="${both("obl")}"/></g>
    ${R("quadris", both("quad"))}
    ${R("mollets", both("tib"))}
    ${line("M63 126 Q70 142 70.5 172")}${line("M57 126 Q50 142 49.5 172")}${line("M60 41 L60 64", .3)}`;
  const back = `${sil(130)}<g transform="translate(130 0)">
    ${R("dos", both("trap") + " " + both("lat"))}
    ${R("arr_ep", both("rdelt"))}
    ${R("triceps", both("tri"))}
    <path d="${both("fore")}" fill="rgba(255,255,255,.06)" pointer-events="none"/>
    ${R("lombaires", smoothPath([[54, 96], [60, 98], [66, 96], [67.5, 108], [60, 111], [52.5, 108]]))}
    ${R("fessiers", both("glute"))}
    ${R("ischios", both("ham"))}
    ${R("mollets", both("calf"))}
    ${line("M60 28 L60 110", .3)}${line("M60 112 L60 133", .35)}</g>`;
  return `<svg viewBox="0 0 250 244" class="bodymap" role="img" aria-label="Carte des muscles travaillés cette semaine">
    <defs><linearGradient id="bm-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.13)"/><stop offset="1" stop-color="rgba(255,255,255,.05)"/></linearGradient></defs>${front}${back}
    <text x="60" y="242" text-anchor="middle" class="bm-l">Devant</text><text x="190" y="242" text-anchor="middle" class="bm-l">Derrière</text></svg>`;
}
function muscleSheet(k, mid) {
  const m = member(mid), { done, last } = weekVolume(mid), plan = plannedVolume(m), [mv, lo, hi] = LAND[k], f = muscleFill(k, done, last);
  const h = last[k] ? Math.round((Date.now() - last[k]) / 36e5) : null;
  const exs = Object.keys(EX).filter(id => (exMus(id)[k] || 0) >= 1);
  return `<p class="eyebrow">Carte des muscles · ${esc(m.name)}</p><h3 id="sheet-h" style="font-size:24px;margin-top:4px">${esc(MUS[k])}</h3>
    <div class="grid2" style="margin-top:12px"><div class="tile"><div class="v">${fmt(done[k] || 0)}</div><div class="k">séries cette semaine</div></div><div class="tile"><div class="v">${fmt(plan[k])}</div><div class="k">prévues par le programme</div></div></div>
    <p class="small" style="margin-top:12px">Zone visée : <b>${lo} à ${hi} séries</b> par semaine pour grossir, au moins <b>${mv}</b> pour garder le muscle en sèche. Statut : <b style="color:${f.c}">${f.t}</b>.</p>
    <p class="small muted" style="margin-top:6px">${h == null ? "Pas encore travaillé en principal." : h < 48 ? `Travaillé il y a ${h} h : il est encore en récupération (48 à 72 h pour un gros groupe).` : `Dernier entraînement il y a ${Math.round(h / 24)} jours : il est récupéré.`}</p>
    <p class="lbl" style="margin-top:14px">Les exercices qui le ciblent</p><div class="tuto-alts">${exs.map(x => `<button type="button" class="tuto-alt" data-act="tuto" data-id="${x}">${exThumb(x)}<span>${esc(EX[x].n)}</span></button>`).join("")}</div>
    <p class="xs dim" style="margin-top:10px">Un exercice compte 1 série pour le muscle principal et 0,5 pour les muscles qui aident.</p>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}

/* ---------- vue LABO ---------- */
let labWho = null;
function viewLabo() {
  const mid = labWho || (state.me && state.me !== "all" ? state.me : state.members[0].id);
  labWho = mid;
  const m = member(mid) || state.members[0];
  let h = `<p class="eyebrow" style="margin-top:12px">Les maths derrière tes séances</p><h1 style="margin-top:6px">Labo</h1>
    <div class="seg" role="group" aria-label="Qui afficher" style="margin-top:12px">${teamMembers().map(x => `<button type="button" data-act="labwho" data-id="${esc(x.id)}" aria-pressed="${x.id === m.id}"><span class="dot" style="background:${esc(x.color)}"></span>${esc(x.name)}</button>`).join("")}</div>`;

  // défi d'équipe
  h += `<div style="margin-top:16px"></div>` + teamChallengeCard();

  h += trophyCard(m.id) + refCard(m) + runStatsCard(m);
  // carte des muscles
  const { done } = weekVolume(m.id), plan = plannedVolume(m);
  h += `<h2>Carte des muscles</h2><div class="card"><p class="small muted">Séries de la semaine pour ${esc(m.name)}. Touche un muscle pour le détail.</p>${bodyMap(m.id)}
    <div class="legend" style="margin-top:6px"><span><i style="background:rgba(198,241,157,.25)"></i>Début</span><span><i style="background:rgba(198,241,157,.55)"></i>Maintien</span><span><i style="background:#c6f19d"></i>Croissance</span><span><i style="background:#ffcf5c"></i>Beaucoup</span></div>
    <div style="margin-top:12px">${Object.keys(MUS).map(k => { const [mv, lo, hi] = LAND[k], v = done[k] || 0, max = hi * 1.15; return `<div class="vol" role="button" data-act="muscle" data-k="${k}"><span>${esc(MUS[k])}</span><div class="vbar"><i class="zone" style="left:${lo / max * 100}%;width:${(hi - lo) / max * 100}%"></i><i class="fill" style="width:${clamp(v / max, 0, 1) * 100}%;background:${muscleFill(k, done, {}).c}"></i><i class="plan" style="left:${clamp(plan[k] / max, 0, 1) * 100}%"></i></div><b>${fmt(v)}</b></div>`; }).join("")}</div>
    <p class="xs dim" style="margin-top:8px">Bande claire : 10 à 20 séries par muscle et par semaine, la zone où la croissance est la meilleure. Trait blanc : ce que ton programme prévoit.</p></div>`;

  // niveaux de force
  const lv = Object.keys(STD).map(id => [id, level(m, id)]).filter(x => x[1]);
  h += `<h2>Niveau de force</h2><div class="card">${lv.length ? lv.map(([id, l]) => `<div class="lvl"><div class="row between"><span>${esc(EX[id].n)}</span><span class="tag ${l.i >= 2 ? "vio" : "main"}">${l.name}</span></div>
      <div class="bar" style="margin-top:6px"><i style="width:${l.pct * 100}%;background:var(--lime)"></i></div>
      <p class="xs muted" style="margin-top:4px">Max estimé ${fmt(l.v)} kg (${fmt(l.r, 2)} × ton poids)${l.next ? ` · ${l.next} à ${fmt(l.nextKg)} kg` : ""}</p></div>`).join("")
    : `<p class="small muted">Fais tes premières séances : ton niveau sur les gros mouvements s'affichera ici, comparé à des repères par rapport au poids de corps.</p>`}
    <p class="xs dim" style="margin-top:8px">Max estimé avec la formule d'Epley (charge × (1 + reps / 30)). Repères approximatifs pour les hommes.</p></div>`;

  // duel à poids égal
  const lifts = Object.keys(EX).filter(id => !["assist", "bw", "time"].includes(EX[id].k));
  const rows = [];
  lifts.forEach(id => {
    const sc = teamMembers().map(x => { const v = bestE1(x.id, id); return v ? { x, v, s: v * dots(curWeight(x)) } : null; }).filter(Boolean);
    if (sc.length >= 2) rows.push({ id, sc: sc.sort((a, b) => b.s - a.s) });
  });
  h += `<h2>Duel à poids égal</h2><div class="card"><p class="small muted">Vous n'avez pas tous le même poids : comparer les charges brutes n'est pas juste. Le score DOTS (celui de la force athlétique) ramène tout le monde au même poids.</p>
    ${rows.length ? rows.slice(0, 8).map(r => `<div style="margin-top:12px"><b class="small">${esc(EX[r.id].n)}</b>${r.sc.map((s, i) => `<div class="duel"><span class="pos">${i + 1}</span>${avatar(s.x)}<span>${esc(s.x.name)}</span><span class="xs muted">${fmt(s.v)} kg</span><b>${fmt(s.s, 0)}</b></div>`).join("")}</div>`).join("")
      : `<p class="small" style="margin-top:10px">Le duel commence dès que deux d'entre vous ont fait le même exercice.</p>`}</div>`;

  // dépense réelle
  const td = realTDEE(m), fc = forecast(m), est = Math.round(maintenance({ ...m, weight: curWeight(m) }) / 10) * 10;
  h += `<h2>Ta dépense réelle</h2><div class="card">`;
  if (td.ok) {
    const sug = Math.min(Math.round((m.goal === "pdm" ? td.tdee + 400 : td.tdee - deficitFor(m)) / 10) * 10, kcalCap(m) ? kcalCap(m) - 50 : 1e9);
    h += `<div class="grid2"><div class="tile"><div class="v">${fmtInt(td.tdee)}<small>kcal</small></div><div class="k">dépense mesurée</div></div><div class="tile"><div class="v">${fmtInt(est)}<small>kcal</small></div><div class="k">estimée par la formule</div></div></div>
      <p class="small" style="margin-top:12px">Sur ${td.days} jours, tu as mangé ${fmtInt(td.intake)} kcal en moyenne et ton poids a bougé de <b>${td.trend.perWeek >= 0 ? "+" : ""}${fmt(td.trend.perWeek, 2)} kg par semaine</b>. 1 kg de gras ≈ 7 700 kcal, donc ton corps dépense environ ${fmtInt(td.tdee)} kcal par jour.</p>
      <p class="small" style="margin-top:8px">Cible conseillée : <b style="color:var(--lime)">${fmtInt(sug)} kcal</b>${m.kcalOverride ? ` (actuelle : ${fmtInt(m.kcalOverride)})` : ""}.</p>
      <div class="grid2" style="margin-top:10px"><button type="button" class="btn primary sm" data-act="usekcal" data-id="${esc(m.id)}" data-v="${sug}">Utiliser cette cible</button>${m.kcalOverride ? `<button type="button" class="btn ghost sm" data-act="usekcal" data-id="${esc(m.id)}" data-v="0">Revenir au calcul</button>` : ""}</div>`;
  } else h += `<p class="small">La formule donne <b>${fmtInt(est)} kcal</b>, mais chaque corps est différent (±10 à 15 %). L'appli peut mesurer ta vraie dépense en croisant tes pesées et tes repas notés.</p><p class="small muted" style="margin-top:8px">${esc(td.why)}</p>`;
  if (fc) h += `<p class="small" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">${fc.done ? `Objectif de ${fmt(m.goalWeight)} kg atteint, bravo.` : fc.stuck ? `Ta tendance est de ${fc.tr.perWeek >= 0 ? "+" : ""}${fmt(fc.tr.perWeek, 2)} kg par semaine : à ce rythme tu n'atteins pas ${fmt(m.goalWeight)} kg. ${m.goal === "pdm" ? "Mange 200 kcal de plus par jour." : "Vérifie que tout est noté, puis baisse de 150 kcal."}` : `À ton rythme actuel (${fmt(fc.tr.perWeek, 2)} kg par semaine), tu atteins <b>${fmt(m.goalWeight)} kg</b> vers le <b style="color:var(--lime)">${fc.date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</b>.`}</p>`;
  h += `</div>`;

  // réglages scientifiques
  const r = isDeload();
  h += `<h2>Comment l'appli te fait progresser</h2><div class="card">
    <div class="sci"><b>Double progression</b><p>Tu restes à la même charge tant que tu n'as pas fait le haut de la fourchette de reps sur toutes les séries. Ensuite la charge monte. Si c'était très facile (3 reps ou plus sous le pied), le saut est doublé.</p></div>
    <div class="sci"><b>Reps sous le pied (RIR)</b><p>Après chaque exercice, dis combien de reps il te restait. S'arrêter à 1 ou 2 reps de l'échec donne presque autant de muscle que l'échec, avec beaucoup moins de fatigue.</p></div>
    <div class="sci"><b>Forme du jour</b><p>Mal dormi, courbatures, pas d'énergie : l'appli enlève une série sur les compléments et baisse les charges de 5 %. Le manque de sommeil fait baisser la force et la récupération.</p></div>
    <div class="sci"><b>Reset si plateau</b><p>3 séances sans progrès sur un exercice : on recule de 10 % et on remonte. Ça casse le plateau mieux que de forcer.</p></div>
    <div class="toggle" style="margin-top:6px"><div><b>Semaine de décharge toutes les 6 semaines</b><p class="xs muted">Une série de moins et −10 % sur les charges pour laisser la fatigue partir.${r ? " <b style=\"color:var(--amber)\">C'est cette semaine.</b>" : ` Prochaine : semaine ${Math.ceil(weekNo() / 6) * 6}.`}</p></div>
      <button type="button" class="btn ${state.deload === false ? "primary" : "ghost"} sm" data-act="deload">${state.deload === false ? "Activer" : "Couper"}</button></div>
    <div class="toggle"><div><b>Coach vocal</b><p class="xs muted">Annonce la fin du repos à voix haute.</p></div><button type="button" class="btn ${state.voice ? "ghost" : "primary"} sm" data-act="voice">${state.voice ? "Couper" : "Activer"}</button></div></div>`;

  h += `<h2>Rapport de la semaine</h2><div class="card glow"><p class="small muted">Une image avec vos séances, vos records et vos tonnes, prête à envoyer dans le groupe.</p><button type="button" class="btn primary block" style="margin-top:12px" data-act="report">Créer le rapport</button></div>`;

  h += `<details class="acc"><summary><b>Les études derrière l'appli</b></summary><div class="body"><ul class="clean refs">
    <li>Volume : Schoenfeld, Ogborn & Krieger, <i>J Sports Sci</i> 2017 ; Baz-Valle et al., <i>J Hum Kinet</i> 2022.</li>
    <li>Garder le muscle avec moins de volume : Bickel, Cross & Bamman, <i>Med Sci Sports Exerc</i> 2011.</li>
    <li>Proximité de l'échec : Refalo et al., <i>Sports Med</i> 2023. Échelle RIR : Zourdos et al., <i>J Strength Cond Res</i> 2016.</li>
    <li>Rythme de perte (0,7 % du poids par semaine) : Garthe et al., <i>Int J Sport Nutr Exerc Metab</i> 2011.</li>
    <li>Protéines : Morton et al., <i>Br J Sports Med</i> 2018 ; Helms, Aragon & Fitschen, <i>JISSN</i> 2014 ; répartition : Schoenfeld & Aragon, <i>JISSN</i> 2018.</li>
    <li>Prise de masse : Iraki et al., <i>Sports</i> 2019.</li>
    <li>Dépense de repos : Mifflin, St Jeor et al., <i>Am J Clin Nutr</i> 1990.</li>
    <li>Sommeil et performance : Fullagar et al., <i>Sports Med</i> 2015.</li>
    <li>Endurance 80/20 : Seiler, <i>Int J Sports Physiol Perform</i> 2010.</li>
    <li>Perte de gras localisée impossible : Vispute et al., <i>J Strength Cond Res</i> 2011 ; Ramírez-Campillo et al., <i>J Strength Cond Res</i> 2013.</li></ul>
    <p class="xs dim" style="margin-top:8px">Les zones et les repères de l'appli sont des moyennes : ton corps, ta balance et tes performances ont le dernier mot.</p></div></details>`;
  return h;
}
function deficitFor(m) {
  /* viser ~0,7 % du poids par semaine (Garthe 2011) : bw × 0,007 × 7700 / 7 */
  return clamp(Math.round(curWeight(m) * 0.007 * 1100 / 10) * 10, 300, 750);
}

/* ---------- forme du jour (carte dans la séance) ---------- */
function readyCard(mid) {
  const d = state.draft; if (!d || d.date !== todayKey()) return "";
  const r = (d.ready && d.ready[mid]) || {}, rd = readiness(mid), m = member(mid);
  if (rd && d.readyFold) return `<button type="button" class="ready-mini" data-act="readyopen"><span class="rdot ${rd.mode}"></span>Forme du jour : <b>${rd.score}/100</b> · ${rd.mode === "light" ? "séance allégée" : rd.mode === "push" ? "feu vert pour les records" : "séance normale"}</button>`;
  return `<div class="card ready"><div class="row between"><h3>Forme du jour${state.members.length > 1 ? ` · ${esc(m.name)}` : ""}</h3>${rd ? `<span class="tag ${rd.mode === "light" ? "" : "main"}">${rd.score}/100</span>` : ""}</div>
    ${READY_Q.map(([k, lab, opts]) => `<div class="rq"><span class="small muted">${lab}</span><div class="seg sm">${opts.map((o, i) => `<button type="button" data-act="ready" data-m="${esc(mid)}" data-k="${k}" data-v="${i}" aria-pressed="${r[k] === i}">${o}</button>`).join("")}</div></div>`).join("")}
    ${rd ? `<p class="small" style="margin-top:10px">${rd.mode === "light" ? "Récupération difficile : une série de moins sur les compléments, charges −5 %, et garde 3 reps sous le pied sur les gros mouvements." : rd.mode === "push" ? "Tout est au vert : c'est un bon jour pour battre ton fantôme." : "Séance normale, comme prévu."}</p><button type="button" class="btn ghost sm" style="margin-top:10px" data-act="readyfold">OK, c'est parti</button>` : `<p class="xs dim" style="margin-top:8px">3 touches : l'appli adapte la séance à ta récupération.</p>`}</div>`;
}

/* ---------- rapport de la semaine (image) ---------- */
function weekReport() {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), mon = monday(new Date()), sun = addDays(mon, 6);
  const logs = state.logs.filter(l => l.date >= dKey(mon) && l.date <= dKey(sun));
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#14180f"); g.addColorStop(1, "#0a0b09");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rg = x.createRadialGradient(W * .85, 120, 10, W * .85, 120, 520); rg.addColorStop(0, "rgba(167,139,250,.35)"); rg.addColorStop(1, "rgba(167,139,250,0)"); x.fillStyle = rg; x.fillRect(0, 0, W, H);
  const T = (t, px, py, size, color, weight, align) => { x.font = `${weight || 700} ${size}px system-ui, -apple-system, Roboto, sans-serif`; x.fillStyle = color || "#f4f7f1"; x.textAlign = align || "left"; x.fillText(t, px, py); };
  T("ON FAIT QUOI ? · FITNESS PARK VILLEPINTE", 72, 110, 26, "#c6f19d", 800);
  T(`Semaine du ${mon.getDate()} au ${sun.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`, 72, 175, 52, "#f4f7f1", 800);
  const ch = teamChallenge(), prs = logs.reduce((a, l) => a + Object.values(l.prs || {}).reduce((p, q) => p + q.length, 0), 0);
  const box = (bx, v, k, col) => { x.fillStyle = "rgba(255,255,255,.06)"; x.beginPath(); x.roundRect(bx, 215, 292, 170, 28); x.fill(); T(v, bx + 30, 315, 72, col, 800); T(k, bx + 30, 357, 26, "#9aa494", 600); };
  box(72, String(new Set(logs.map(l => l.date)).size), "jours à la salle", "#f4f7f1");
  box(394, fmt(tonnage(logs, "all") / 1000) + " t", "soulevées", "#c6f19d");
  box(716, String(prs), "records", "#c4b5fd");
  let y = 450; const step = Math.min(256, Math.floor(690 / Math.max(1, state.members.length)));
  state.members.forEach(m => {
    const ml = logs.filter(l => l.entries && l.entries[m.id]), mp = ml.reduce((a, l) => a + ((l.prs && l.prs[m.id]) || []).length, 0);
    const ws = (m.weights || []).filter(w => w.d >= dKey(addDays(mon, -7)));
    const dw = ws.length >= 2 ? ws[ws.length - 1].kg - ws[0].kg : null;
    x.fillStyle = "rgba(255,255,255,.05)"; x.beginPath(); x.roundRect(72, y, W - 144, step - 24, 30); x.fill();
    x.fillStyle = m.color; x.beginPath(); x.arc(140, y + 70, 36, 0, Math.PI * 2); x.fill();
    T(m.name.charAt(0).toUpperCase(), 140, y + 84, 40, "#10200d", 800, "center");
    T(m.name, 200, y + 66, 44, "#f4f7f1", 800); T((GOALS[m.goal] || { label: "" }).label, 200, y + 104, 26, "#9aa494", 600);
    T(`${ml.length} séance${ml.length > 1 ? "s" : ""}`, W - 110, y + 66, 34, "#f4f7f1", 700, "right");
    T(`${mp} record${mp > 1 ? "s" : ""}`, W - 110, y + 104, 28, mp ? "#c4b5fd" : "#646d5f", 700, "right");
    const best = []; ml.forEach(l => ((l.prs && l.prs[m.id]) || []).forEach(id => { const s = l.entries[m.id][id]; if (s) best.push(`${EX[id].n} ${setTxt(bestSet(s, EX[id]), EX[id])}`); }));
    T(best.length ? "★ " + best.slice(0, 2).join("  ·  ").slice(0, 70) : "Pas de record cette semaine", 110, y + 150, 26, best.length ? "#c6f19d" : "#646d5f", 600);
    T(dw == null ? "Poids : pèse-toi lundi" : `Poids : ${dw > 0 ? "+" : ""}${fmt(dw)} kg sur 7 jours`, 110, y + 186, 26, "#9aa494", 600);
    y += step;
  });
  T("Défi d'équipe", 72, H - 120, 28, "#9aa494", 700);
  x.fillStyle = "rgba(255,255,255,.08)"; x.beginPath(); x.roundRect(72, H - 96, W - 144, 26, 13); x.fill();
  const gg = x.createLinearGradient(72, 0, W - 72, 0); gg.addColorStop(0, "#a78bfa"); gg.addColorStop(1, "#c6f19d");
  x.fillStyle = gg; x.beginPath(); x.roundRect(72, H - 96, Math.max(26, (W - 144) * clamp(ch.tThis / ch.goal, 0, 1)), 26, 13); x.fill();
  T(`${fmt(ch.tThis / 1000)} / ${fmt(ch.goal / 1000)} t`, W - 72, H - 120, 28, "#f4f7f1", 700, "right");
  return c;
}
async function shareReport() {
  toast("Création du rapport…");
  await new Promise(r => setTimeout(r, 40));
  let c;
  try { c = weekReport(); } catch (e) { toast("Impossible de créer l'image sur ce téléphone"); return; }
  const url = c.toDataURL("image/jpeg", .92);
  if (NATIVE && typeof NATIVE.shareImage === "function") { try { NATIVE.shareImage(url); return; } catch (e) {} }
  try {
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .92)), file = new File([blob], "rapport-on-fait-quoi.jpg", { type: "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Rapport de la semaine" }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  openSheet(`<h3 id="sheet-h">Rapport de la semaine</h3><img src="${url}" alt="Rapport de la semaine" style="width:100%;border-radius:16px;margin-top:12px"><p class="xs dim" style="margin-top:8px">Appui long sur l'image pour l'enregistrer.</p><div class="acts"><a class="btn primary" style="text-decoration:none;display:flex;align-items:center;justify-content:center" href="${url}" download="rapport-on-fait-quoi.jpg">Télécharger</a><button type="button" class="btn ghost" data-close>Fermer</button></div>`);
}

/* ---------- coach vocal ---------- */
const canSpeak = () => (NATIVE && typeof NATIVE.speak === "function") || "speechSynthesis" in window;
function speak(t) {
  if (!state.voice) return;
  if (NATIVE && typeof NATIVE.speak === "function") { try { NATIVE.speak(t); return; } catch (e) {} }
  if (!("speechSynthesis" in window)) return;
  try { const u = new SpeechSynthesisUtterance(t); u.lang = "fr-FR"; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}
