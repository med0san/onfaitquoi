/* =================================================================
   TUTOS ANIMÉS : un bonhomme en SVG par exercice
   Vue de profil (le bonhomme regarde à droite) ou de face.
   Angles en degrés : 0 = vers le haut, 90 = vers la droite, 180 = vers le bas.
   A = position étirée (départ), B = fin de l'effort.
   ================================================================= */
const TU = { torso: 52, neck: 7, head: 9, ua: 30, fa: 28, th: 40, sh: 40, foot: 13 };
const tdir = a => { const r = a * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; };
const tadd = (p, a, l) => { const d = tdir(a); return [p[0] + d[0] * l, p[1] + d[1] * l]; };
const tang = (p, q) => Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180 / Math.PI;
const tv = (p, v) => [p[0] + v[0], p[1] + v[1]];
function tik(root, tgt, l1, l2, bend) {
  let d = Math.hypot(tgt[0] - root[0], tgt[1] - root[1]);
  d = clamp(d, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.2);
  const a = tang(root, tgt);
  const c = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * 180 / Math.PI;
  const j = tadd(root, a + bend * c, l1);
  return [j, tadd(j, tang(j, tgt), l2)];
}

/* ---------- pose de profil ---------- */
function sidePose(k) {
  const hip = k.hip;
  const sh = k.shp ? tadd(hip, tang(hip, k.shp), TU.torso) : tadd(hip, k.t || 0, TU.torso);
  const ta = tang(hip, sh);
  const neck = tadd(sh, ta + (k.nk || 0), TU.neck), head = tadd(neck, ta + (k.nk || 0), TU.head);
  const arm = (hand, hr, hh, ua, fa, fs, bend) => {
    let h = hand;
    if (!h && hr) h = tv(sh, hr);
    if (!h && hh) h = tv(hh[0] === "head" ? head : hip, hh[1]);
    if (h) return tik(sh, h, TU.ua, TU.fa, bend == null ? 1 : bend);
    const e = tadd(sh, ua == null ? 180 : ua, TU.ua * (fs || 1));
    return [e, tadd(e, fa == null ? 180 : fa, TU.fa * (fs || 1))];
  };
  const leg = (foot, th, shn, bend) => {
    if (foot) return tik(hip, foot, TU.th, TU.sh, bend == null ? -1 : bend);
    const kn = tadd(hip, th == null ? 180 : th, TU.th);
    return [kn, tadd(kn, shn == null ? 180 : shn, TU.sh)];
  };
  const [el, hand] = arm(k.hand, k.hr, k.hh, k.ua, k.fa, k.fs, k.ab);
  const a2 = (k.hand2 || k.hr2 || k.ua2 != null) ? arm(k.hand2, k.hr2, null, k.ua2, k.fa2, k.fs2, k.ab2) : null;
  const [kn, ank] = leg(k.foot, k.th, k.shn, k.lb);
  const l2 = (k.foot2 || k.th2 != null) ? leg(k.foot2, k.th2, k.shn2, k.lb2) : null;
  const toe = k.toe || tadd(ank, k.ft == null ? 90 : k.ft, TU.foot);
  const toe2 = l2 ? (k.toe2 || tadd(l2[1], k.ft2 == null ? 90 : k.ft2, TU.foot)) : null;
  return { hip, sh, neck, head, el, hand, kn, ank, toe, a2, l2, toe2 };
}

/* ---------- pose de face ---------- */
const tdirL = a => { const r = a * Math.PI / 180; return [-Math.sin(r), -Math.cos(r)]; };
function frontPose(k) {
  const cx = k.cx || 120, hy = k.hy, tl = TU.torso * (k.tl || 1);
  const shY = hy - tl + 4, top = hy - tl;
  const P = { cx, hy, tl, shY, top, head: k.tl && k.tl < 1 ? [cx, shY + 6] : [cx, top - 7 - TU.head] };
  const side = (s, ua, fa, fs) => {
    const d = s > 0 ? tdir : tdirL, f = fs || 1;
    const sh = [cx + s * 16, shY], e = [sh[0] + d(ua)[0] * TU.ua * f, sh[1] + d(ua)[1] * TU.ua * f];
    return { sh, el: e, hand: [e[0] + d(fa)[0] * TU.fa * f, e[1] + d(fa)[1] * TU.fa * f] };
  };
  P.R = side(1, k.ua, k.fa, k.fs);
  P.L = side(-1, k.lua == null ? k.ua : k.lua, k.lfa == null ? k.fa : k.lfa, k.lfs == null ? k.fs : k.lfs);
  const legs = s => {
    const hp = [cx + s * 9, hy];
    if (k.seated) { const kn = [hp[0] + s * (k.kx || 0), hy + 8], an = [kn[0] + s * (k.ax || 0), kn[1] + 40]; return { hp, kn, an, toe: [an[0] + s * 8, an[1] + 2] }; }
    const d = s > 0 ? tdir : tdirL, th = k.th == null ? 178 : k.th, shn = k.shn == null ? 180 : k.shn;
    const kn = [hp[0] + d(th)[0] * TU.th, hp[1] + d(th)[1] * TU.th], an = [kn[0] + d(shn)[0] * TU.sh, kn[1] + d(shn)[1] * TU.sh];
    return { hp, kn, an, toe: [an[0] + s * 9, an[1] + 2] };
  };
  P.LR = legs(1); P.LL = legs(-1);
  return P;
}

/* ---------- interpolation ---------- */
function tlerp(a, b, t) {
  if (typeof a === "number" && typeof b === "number") return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => tlerp(x, b[i], t));
  if (a && b && typeof a === "object") { const o = {}; for (const k of Object.keys(a)) o[k] = k in b ? tlerp(a[k], b[k], t) : a[k]; return o; }
  return a;
}

/* ---------- dessin ---------- */
const TC = { body: "#e7eaee", far: "#7d8590", prop: "#5d6672", prop2: "#9aa3ad", hi: "#c6f19d", cable: "#8fd3ff" };
const seg = (p, q, w, c, extra = "") => `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const circ = (p, r, fill, extra = "") => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, rx = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;

function drawProp(p, P, front) {
  const at = (w, i) => {
    if (Array.isArray(w)) return w;
    if (front) return w === "hand" ? (i ? P.L.hand : P.R.hand) : w === "el" ? (i ? P.L.el : P.R.el) : w === "knee" ? (i ? P.LL.kn : P.LR.kn) : [P.cx, P.hy];
    return { hand: P.hand, hand2: P.a2 ? P.a2[1] : P.hand, el: P.el, sh: P.sh, hip: P.hip, knee: P.kn, ankle: P.ank, toe: P.toe, head: P.head, ankle2: P.l2 ? P.l2[1] : P.ank }[w];
  };
  const pt = (w, i) => tv(at(w, i), p.off || [0, 0]);
  switch (p.type) {
    case "bench": return rect(p.x1, p.y, p.x2 - p.x1, 7, TC.prop, 3) + seg([p.x1 + 8, p.y + 7], [p.x1 + 8, 180], 4, TC.prop) + seg([p.x2 - 8, p.y + 7], [p.x2 - 8, 180], 4, TC.prop);
    case "seat": return rect(p.x - p.w / 2, p.y, p.w, 7, TC.prop, 3) + seg([p.x, p.y + 7], [p.x, 180], 4, TC.prop);
    case "pad": return seg(p.p1, p.p2, 9, TC.prop);
    case "post": return seg(p.p1, p.p2, 4, TC.prop);
    case "rails": return seg([p.x - 3, -20], [p.x - 3, 180], 2, TC.prop) + seg([p.x + 3, -20], [p.x + 3, 180], 2, TC.prop);
    case "step": return rect(p.x1, p.y, p.x2 - p.x1, 180 - p.y, TC.prop, 2);
    case "pullbar": return seg([p.at[0] - 40, p.at[1]], [p.at[0] + 30, p.at[1]], 3, TC.prop2) + seg([p.at[0] + 30, p.at[1]], [p.at[0] + 30, 180], 4, TC.prop);
    case "bar": { const c = pt(p.at || "hand"); return circ(c, p.r || 14, "none", `stroke="${TC.prop2}" stroke-width="4"`) + circ(c, 3.5, TC.prop2); }
    case "db": { const n = front ? 2 : 1; let s = ""; for (let i = 0; i < n; i++) { const c = pt(p.at || "hand", i); s += rect(c[0] - 6, c[1] - 6, 12, 12, TC.prop2, 3); } return s; }
    case "kb": { const c = pt(p.at || "hand"); return rect(c[0] - 7, c[1] - 7, 14, 14, TC.prop2, 4); }
    case "cable": { const n = front && p.both ? 2 : 1; let s = ""; for (let i = 0; i < n; i++) { const f = front && i ? [2 * P.cx - p.from[0], p.from[1]] : p.from, c = pt(p.at || "hand", i); s += seg(f, c, 1.6, TC.cable) + circ(f, 4.5, TC.prop2) + (p.grip !== false ? rect(c[0] - 4, c[1] - 4, 8, 8, TC.cable, 2) : ""); if (p.tower !== false) s += seg([f[0], -20], [f[0], 180], 5, TC.prop, 'opacity=".55"'); } return s; }
    case "handle": { const c = pt(p.at || "hand"); return seg(p.pivot, c, 5, TC.prop) + circ(p.pivot, 5, TC.prop2) + rect(c[0] - 4, c[1] - 7, 8, 14, TC.prop2, 3); }
    case "roll": { const n = front ? 2 : 1; let s = ""; for (let i = 0; i < n; i++) s += circ(pt(p.at, i), p.r || 6, TC.prop2); return s; }
    case "plat": { const c = pt(p.at || "toe"); return seg(tadd(c, p.a, 22), tadd(c, p.a + 180, 22), 6, TC.prop2); }
    case "wheel": { const c = pt("hand"); return circ([c[0], 172], 8, "none", `stroke="${TC.prop2}" stroke-width="4"`) + circ([c[0], 172], 2, TC.prop2); }
    case "backpad": { const d = tdir(tang(P.hip, P.sh) - 90), o = 8; return seg(tv(P.hip, [-d[0] * o, -d[1] * o]), tv(P.sh, [-d[0] * o, -d[1] * o]), 9, TC.prop); }
    case "mat": return rect(p.x1, 177, p.x2 - p.x1, 4, TC.prop, 2);
  }
  return "";
}

function drawSide(P, hi, inten) {
  const H = new Set(hi || []), GO = `opacity="${(0.1 + 0.32 * (inten == null ? 1 : inten)).toFixed(2)}"`;
  const glow = (p, q, w) => seg(p, q, w + 9, TC.hi, GO);
  let s = "";
  // membres du fond
  const farArm = P.a2 || [tv(P.el, [4, -3]), tv(P.hand, [4, -3])], farSh = P.a2 ? P.sh : tv(P.sh, [4, -3]);
  const farLeg = P.l2 || [tv(P.kn, [-4, -2]), tv(P.ank, [-4, -2])], farHip = P.l2 ? P.hip : tv(P.hip, [-4, -2]), farToe = P.l2 ? P.toe2 : tv(P.toe, [-4, -2]);
  s += seg(farHip, farLeg[0], 9, TC.far) + seg(farLeg[0], farLeg[1], 7.5, TC.far) + seg(farLeg[1], farToe, 5, TC.far);
  s += seg(farSh, farArm[0], 7, TC.far) + seg(farArm[0], farArm[1], 6, TC.far);
  // lueur des muscles visés
  const up = tv(P.hip, [(P.sh[0] - P.hip[0]) * .55, (P.sh[1] - P.hip[1]) * .55]);
  if (H.has("chest") || H.has("back")) s += glow(up, P.sh, 12);
  if (H.has("abs")) s += glow(P.hip, up, 12);
  if (H.has("shoulder")) s += circ(P.sh, 12, TC.hi, GO);
  if (H.has("glute")) s += circ(P.hip, 12, TC.hi, GO);
  if (H.has("quad") || H.has("ham")) s += glow(P.hip, P.kn, 10);
  if (H.has("calf")) s += glow(P.kn, P.ank, 8);
  if (H.has("arm")) s += glow(P.sh, P.el, 7) + glow(P.el, P.hand, 6);
  const c = n => H.has(n) ? TC.hi : TC.body;
  s += seg(P.hip, P.kn, 10, H.has("quad") || H.has("ham") ? TC.hi : TC.body) + seg(P.kn, P.ank, 8, c("calf")) + seg(P.ank, P.toe, 5, TC.body);
  s += seg(P.hip, up, 13, c("abs")) + seg(up, P.sh, 14, H.has("chest") || H.has("back") ? TC.hi : TC.body);
  if (H.has("glute")) s += circ(P.hip, 6.5, TC.hi);
  s += seg(P.sh, P.neck, 6, TC.body) + circ(P.head, TU.head, TC.body);
  s += seg(P.sh, P.el, 7.5, c("arm")) + seg(P.el, P.hand, 6.5, c("arm"));
  if (H.has("shoulder")) s += circ(P.sh, 6, TC.hi);
  return s;
}
function drawFront(P, hi, inten) {
  const H = new Set(hi || []), GO = `opacity="${(0.1 + 0.32 * (inten == null ? 1 : inten)).toFixed(2)}"`;
  let s = "";
  const tb = [[P.cx - 17, P.shY - 2], [P.cx + 17, P.shY - 2], [P.cx + 10, P.hy + 2], [P.cx - 10, P.hy + 2]];
  for (const [L, sd] of [[P.LL, -1], [P.LR, 1]]) s += seg(L.hp, L.kn, 10, TC.body) + seg(L.kn, L.an, 8, TC.body) + seg(L.an, L.toe, 5, TC.body);
  if (H.has("glute")) for (const L of [P.LL, P.LR]) s += seg(L.hp, L.kn, 18, TC.hi, GO) + seg(L.hp, L.kn, 10, TC.hi);
  s += `<polygon points="${tb.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")}" fill="${TC.body}" stroke="${TC.body}" stroke-width="6" stroke-linejoin="round"/>`;
  if (H.has("chest")) for (const sd of [-1, 1]) s += `<ellipse cx="${P.cx + sd * 8}" cy="${P.shY + 8 * (P.tl / TU.torso)}" rx="8" ry="${6 * Math.max(.5, P.tl / TU.torso)}" fill="${TC.hi}"/>`;
  if (H.has("back")) s += `<polygon points="${tb.slice(0, 2).concat([[P.cx + 12, P.shY + 16], [P.cx - 12, P.shY + 16]]).map(p => p.join(",")).join(" ")}" fill="${TC.hi}"/>`;
  s += seg([P.cx, P.top], [P.cx, P.top - 4], 6, TC.body) + circ(P.head, TU.head, TC.body);
  for (const A of [P.L, P.R]) {
    if (H.has("shoulder")) s += circ(A.sh, 13, TC.hi, GO);
    s += seg(A.sh, A.el, 7.5, H.has("arm") ? TC.hi : TC.body) + seg(A.el, A.hand, 6.5, H.has("arm") ? TC.hi : TC.body);
    if (H.has("shoulder")) s += circ(A.sh, 6.5, TC.hi);
  }
  return s;
}

/* ---------- les animations, exercice par exercice ---------- */
const ST = { hip: [108, 97], t: 2, foot: [112, 176] };                 // debout
const st = o => Object.assign({}, ST, o);
const BENCH = { type: "bench", x1: 50, x2: 152, y: 123 };
const LYING = { hip: [140, 116], t: -90, foot: [176, 176] };
const INCL = { hip: [140, 130], t: -60, foot: [180, 176] };
const INCL_SC = [{ type: "pad", p1: [150, 136], p2: [86, 99] }, { type: "seat", x: 146, y: 138, w: 24 }];
const SEAT = { hip: [98, 132], t: -5, foot: [148, 176] };
const SEAT_SC = [{ type: "seat", x: 100, y: 138, w: 34 }, { type: "pad", p1: [84, 136], p2: [80, 74] }];
const HIP_A = { hip: [110, 158], shp: [72, 124], foot: [150, 176], hh: ["hip", [6, -9]] };
const HIP_B = { hip: [118, 124], shp: [66, 122], hh: ["hip", [6, -9]] };
const curlA = { ua: 178, fa: 176 }, curlB = { ua: 174, fa: 22 };

const ANIM = {
  dc_barre:      { sc: [BENCH], A: { ...LYING, hand: [104, 104] }, B: { hand: [96, 62] }, at: [{ type: "bar" }], hi: ["chest"] },
  dc_halt:       { sc: [BENCH], A: { ...LYING, hand: [94, 102] }, B: { hand: [94, 62] }, at: [{ type: "db" }], hi: ["chest"] },
  dc_smith:      { sc: [{ type: "rails", x: 100 }, BENCH], A: { ...LYING, hand: [100, 104] }, B: { hand: [100, 62] }, at: [{ type: "bar" }], hi: ["chest"] },
  chest_press:   { sc: SEAT_SC, A: { ...SEAT, hand: [116, 86] }, B: { hand: [148, 84] }, at: [{ type: "handle", pivot: [176, 26] }], hi: ["chest"] },
  dci_halt:      { sc: INCL_SC, A: { ...INCL, hand: [104, 98] }, B: { hand: [100, 48] }, at: [{ type: "db" }], hi: ["chest"] },
  dci_smith:     { sc: [{ type: "rails", x: 102 }, ...INCL_SC], A: { ...INCL, hand: [104, 98] }, B: { hand: [102, 50] }, at: [{ type: "bar" }], hi: ["chest"] },
  dci_machine:   { sc: SEAT_SC, A: { ...SEAT, t: -14, hand: [110, 76] }, B: { hand: [138, 40] }, at: [{ type: "handle", pivot: [186, 104] }], hi: ["chest"] },
  pec_deck:      { front: 1, sc: [{ type: "seat", x: 120, y: 144, w: 40 }], A: { hy: 138, seated: 1, kx: 4, ax: 2, ua: 92, fa: 100 }, B: { ua: 250, fa: 275, fs: .42 }, at: [{ type: "roll", at: "el", r: 6 }], hi: ["chest"] },
  ecarte_poulie: { front: 1, A: { hy: 99, ua: 112, fa: 118 }, B: { ua: 205, fa: 238, fs: .62 }, at: [{ type: "cable", from: [222, 34], both: 1 }], hi: ["chest"] },
  dips:          { sc: [{ type: "post", p1: [114, 82], p2: [114, 180] }, { type: "pad", p1: [104, 80], p2: [126, 80] }], A: { hip: [100, 100], t: 6, hand: [114, 78], th: 166, shn: 222 }, B: { hip: [103, 72], t: 4, th: 170, shn: 218 }, hi: ["arm", "chest"] },
  tractions:     { sc: [{ type: "pullbar", at: [118, -8] }], A: { hip: [108, 106], t: -3, hand: [118, -6], th: 172, shn: 228 }, B: { hip: [110, 74], t: -2 }, at: [{ type: "roll", at: "knee", off: [2, 6], r: 7 }], hi: ["back"] },
  tirage_vert:   { sc: [...SEAT_SC.slice(0, 1), { type: "pad", p1: [120, 116], p2: [136, 116] }], A: { ...SEAT, t: -6, hand: [126, 30] }, B: { t: -16, hand: [112, 72] }, at: [{ type: "cable", from: [126, -14], tower: false }], hi: ["back"] },
  tirage_serre:  { sc: [...SEAT_SC.slice(0, 1), { type: "pad", p1: [120, 116], p2: [136, 116] }], A: { ...SEAT, t: -6, hand: [122, 30] }, B: { t: -14, hand: [108, 84] }, at: [{ type: "cable", from: [122, -14], tower: false }], hi: ["back"] },
  tirage_machine:{ sc: [...SEAT_SC.slice(0, 1), { type: "pad", p1: [120, 116], p2: [136, 116] }], A: { ...SEAT, t: -6, hand: [126, 30] }, B: { t: -10, hand: [112, 76] }, at: [{ type: "handle", pivot: [176, 0] }], hi: ["back"] },
  rowing_barre:  { A: { hip: [94, 100], t: 62, foot: [114, 176], ua: 180, fa: 180 }, B: { hand: [118, 104] }, hi: ["back"], at: [{ type: "bar" }], fixA: 1 },
  rowing_halt:   { sc: [{ type: "bench", x1: 70, x2: 176, y: 142 }], A: { hip: [90, 102], t: 86, foot: [64, 176], th2: 182, shn2: 268, ft2: 270, hand2: [158, 142], ua: 180, fa: 180 }, B: { hand: [104, 106] }, at: [{ type: "db" }], hi: ["back"], fixA: 1 },
  rowing_poulie: { sc: [{ type: "seat", x: 82, y: 152, w: 38 }, { type: "post", p1: [166, 132], p2: [166, 170] }], A: { hip: [84, 148], t: 22, foot: [160, 150], hand: [158, 112] }, B: { t: -4, hand: [110, 118] }, at: [{ type: "cable", from: [200, 126], tower: false }], hi: ["back"] },
  rowing_machine:{ sc: [{ type: "seat", x: 92, y: 140, w: 30 }, { type: "pad", p1: [126, 84], p2: [126, 108] }], A: { hip: [94, 136], t: 24, foot: [140, 176], hand: [160, 98] }, B: { hand: [114, 100] }, at: [{ type: "handle", pivot: [174, 156] }], hi: ["back"] },
  dev_mil_halt:  { sc: SEAT_SC, A: { ...SEAT, t: -3, hand: [110, 58] }, B: { hand: [102, 24] }, at: [{ type: "db" }], hi: ["shoulder"] },
  dev_mil_barre: { A: st({ hand: [120, 50] }), B: { hand: [112, -12] }, at: [{ type: "bar" }], hi: ["shoulder"] },
  dev_machine:   { sc: SEAT_SC, A: { ...SEAT, t: -3, hand: [106, 62] }, B: { hand: [104, 26] }, at: [{ type: "handle", pivot: [60, -10] }], hi: ["shoulder"] },
  elev_lat_halt: { front: 1, A: { hy: 99, ua: 172, fa: 176 }, B: { ua: 92, fa: 100 }, at: [{ type: "db" }], hi: ["shoulder"] },
  elev_lat_poulie:{ front: 1, A: { hy: 99, ua: 196, fa: 200, lua: 200, lfa: 340 }, B: { ua: 92, fa: 98, lua: 200, lfa: 340 }, at: [{ type: "cable", from: [70, 172] }], hi: ["shoulder"] },
  elev_lat_mach: { front: 1, sc: [{ type: "seat", x: 120, y: 144, w: 40 }], A: { hy: 138, seated: 1, kx: 6, ax: 2, ua: 170, fa: 168 }, B: { ua: 94, fa: 100 }, at: [{ type: "roll", at: "el", r: 6 }], hi: ["shoulder"] },
  face_pull:     { A: st({ hand: [164, 48], ab: -1 }), B: { hand: [120, 34] }, at: [{ type: "cable", from: [206, 44] }], hi: ["shoulder", "back"] },
  oiseau_machine:{ front: 1, sc: [{ type: "seat", x: 120, y: 144, w: 40 }], A: { hy: 138, seated: 1, kx: 4, ax: 2, ua: 250, fa: 275, fs: .42 }, B: { ua: 92, fa: 96, fs: 1 }, hi: ["shoulder", "back"] },
  oiseau_halt:   { front: 1, A: { hy: 118, tl: .55, th: 170, shn: 186, ua: 178, fa: 182 }, B: { ua: 98, fa: 104 }, at: [{ type: "db" }], hi: ["shoulder", "back"] },
  squat_barre:   { A: { hip: [80, 128], t: 44, foot: [112, 176], hr: [6, 8] }, B: { hip: [106, 98], t: 6 }, at: [{ type: "bar", at: "sh", off: [-8, 3], r: 12 }], hi: ["quad", "glute"] },
  hack_squat:    { sc: [{ type: "plat", at: [146, 172], a: 72 }], A: { hip: [106, 134], t: -26, foot: [140, 168] }, B: { hip: [92, 106] }, at: [{ type: "backpad" }], hi: ["quad"] },
  squat_smith:   { sc: [{ type: "rails", x: 104 }], A: { hip: [82, 128], t: 34, foot: [120, 176], hr: [6, 8] }, B: { hip: [104, 98], t: 4 }, at: [{ type: "bar", at: "sh", off: [-2, -3] }], hi: ["quad", "glute"] },
  presse:        { sc: [{ type: "pad", p1: [84, 146], p2: [42, 116] }], A: { hip: [78, 140], t: -62, foot: [120, 112], hr: [20, 22] }, B: { foot: [140, 94] }, at: [{ type: "plat", at: "toe", a: 135 }], hi: ["quad", "glute"] },
  presse_unilat: { sc: [{ type: "pad", p1: [84, 146], p2: [42, 116] }], A: { hip: [78, 140], t: -62, foot: [120, 112], th2: 62, shn2: 176, hr: [20, 22] }, B: { foot: [140, 94] }, at: [{ type: "plat", at: "toe", a: 135 }], hi: ["quad", "glute"] },
  sdt_roumain:   { A: { hip: [86, 100], t: 74, foot: [110, 176], ua: 180, fa: 180 }, B: { hip: [106, 97], t: 4, ua: 176, fa: 178 }, at: [{ type: "bar" }], hi: ["ham", "glute"] },
  sdt_roumain_h: { A: { hip: [86, 100], t: 74, foot: [110, 176], ua: 180, fa: 180 }, B: { hip: [106, 97], t: 4, ua: 176, fa: 178 }, at: [{ type: "db" }], hi: ["ham", "glute"] },
  hyperext:      { sc: [{ type: "post", p1: [162, 176], p2: [110, 128] }, { type: "roll", at: [112, 126], r: 8 }, { type: "plat", at: [164, 172], a: 40 }], A: { hip: [104, 118], t: -168, foot: [158, 170], hr: [8, 6] }, B: { t: -46 }, hi: ["glute", "ham"] },
  hip_thrust:    { sc: [{ type: "bench", x1: 26, x2: 74, y: 128 }], A: HIP_A, B: HIP_B, at: [{ type: "bar", at: "hip", off: [0, -12] }], hi: ["glute"] },
  hip_machine:   { sc: [{ type: "bench", x1: 26, x2: 74, y: 128 }], A: HIP_A, B: HIP_B, at: [{ type: "roll", at: "hip", off: [0, -10], r: 8 }], hi: ["glute"] },
  hip_smith:     { sc: [{ type: "rails", x: 118 }, { type: "bench", x1: 26, x2: 74, y: 128 }], A: HIP_A, B: HIP_B, at: [{ type: "bar", at: "hip", off: [0, -12] }], hi: ["glute"] },
  fentes_bulg:   { sc: [{ type: "bench", x1: 18, x2: 62, y: 134 }], A: { hip: [88, 132], t: 16, foot: [132, 176], foot2: [56, 128], toe2: [44, 134], ua: 180, fa: 180, ua2: 182, fa2: 182 }, B: { hip: [98, 100], t: 8 }, at: [{ type: "db" }], hi: ["quad", "glute"] },
  fentes_march:  { A: { hip: [104, 134], t: 6, foot: [146, 176], foot2: [64, 168], toe2: [76, 176], ua: 180, fa: 180, ua2: 182, fa2: 182 }, B: { hip: [106, 102], t: 3 }, at: [{ type: "db" }], hi: ["quad", "glute"] },
  leg_curl_all:  { sc: [{ type: "bench", x1: 40, x2: 152, y: 124 }], A: { hip: [114, 116], t: -90, th: 92, shn: 92, ft: 180, hand: [56, 132] }, B: { shn: 14 }, at: [{ type: "roll", at: "ankle", off: [0, -8], r: 6 }], hi: ["ham"] },
  leg_curl_assis:{ sc: SEAT_SC, A: { ...SEAT, foot: null, th: 92, shn: 104, hand: [126, 122] }, B: { shn: 206 }, at: [{ type: "roll", at: "ankle", off: [4, 6], r: 6 }, { type: "roll", at: [130, 120], r: 7 }], hi: ["ham"] },
  leg_ext:       { sc: SEAT_SC, A: { ...SEAT, foot: null, th: 92, shn: 172, hand: [112, 136] }, B: { shn: 98 }, at: [{ type: "roll", at: "ankle", off: [6, 2], r: 6 }], hi: ["quad"] },
  goblet:        { A: { hip: [82, 130], t: 28, foot: [112, 176], hr: [16, 12] }, B: { hip: [106, 98], t: 4, hr: [14, 14] }, at: [{ type: "kb" }], hi: ["quad"] },
  abducteurs:    { front: 1, sc: [{ type: "seat", x: 120, y: 144, w: 40 }], A: { hy: 138, seated: 1, kx: 1, ax: 1, ua: 160, fa: 150, fs: .8 }, B: { kx: 22, ax: 4 }, at: [{ type: "roll", at: "knee", off: [0, 0], r: 6 }], hi: ["glute"] },
  kickback:      { sc: [{ type: "post", p1: [156, 40], p2: [156, 180] }], A: { hip: [104, 98], t: 22, th: 176, shn: 184, foot2: [114, 176], hand: [154, 70] }, B: { th: 232, shn: 220 }, at: [{ type: "cable", from: [156, 172], at: "ankle", tower: false }], hi: ["glute"] },
  mollets_debout:{ sc: [{ type: "step", x1: 112, x2: 150, y: 166 }, { type: "post", p1: [140, 20], p2: [140, 166] }], A: { hip: [104, 92], t: 2, foot: [106, 170], toe: [120, 166], hand: [124, 36] }, B: { hip: [106, 80], foot: [110, 157], toe: [122, 166], hand: [126, 24] }, at: [{ type: "roll", at: "sh", off: [0, -6], r: 6 }], hi: ["calf"] },
  mollets_assis: { sc: [{ type: "seat", x: 92, y: 134, w: 34 }, { type: "step", x1: 136, x2: 166, y: 166 }], A: { hip: [92, 130], t: 0, foot: [134, 172], toe: [148, 166], hand: [130, 124] }, B: { foot: [137, 158] }, at: [{ type: "roll", at: "knee", off: [0, -8], r: 7 }], hi: ["calf"] },
  mollets_presse:{ sc: [{ type: "pad", p1: [84, 146], p2: [42, 116] }], A: { hip: [78, 140], t: -62, foot: [140, 94], ft: 8, hr: [20, 22] }, B: { ft: 60 }, at: [{ type: "plat", at: "toe", off: [3, 0], a: 135 }], hi: ["calf"] },
  curl_incline:  { sc: [{ type: "pad", p1: [146, 138], p2: [92, 92] }, { type: "seat", x: 144, y: 140, w: 26 }], A: { hip: [138, 132], t: -46, foot: [178, 176], ua: 184, fa: 184 }, B: { ua: 184, fa: 34 }, at: [{ type: "db" }], hi: ["arm"] },
  curl_ez:       { A: st(curlA), B: curlB, at: [{ type: "bar", r: 10 }], hi: ["arm"] },
  curl_poulie:   { A: st({ ua: 178, fa: 166 }), B: curlB, at: [{ type: "cable", from: [150, 172] }], hi: ["arm"] },
  curl_halt:     { A: st(curlA), B: curlB, at: [{ type: "db" }], hi: ["arm"] },
  curl_marteau:  { A: st(curlA), B: { ua: 172, fa: 30 }, at: [{ type: "db" }], hi: ["arm"] },
  curl_marteau_p:{ A: st({ ua: 178, fa: 166 }), B: { ua: 172, fa: 30 }, at: [{ type: "cable", from: [150, 172] }], hi: ["arm"] },
  ext_tri_poulie:{ A: st({ t: 10, ua: 174, fa: 62 }), B: { fa: 176 }, at: [{ type: "cable", from: [142, -14] }], hi: ["arm"] },
  barre_front:   { sc: [BENCH], A: { ...LYING, ua: -18, fa: -128 }, B: { ua: -14, fa: -14 }, at: [{ type: "bar", r: 10 }], hi: ["arm"] },
  ext_nuque:     { A: { hip: [100, 98], t: 22, foot: [138, 176], foot2: [78, 176], ua: 30, fa: 210 }, B: { fa: 34 }, at: [{ type: "cable", from: [30, 118] }], hi: ["arm"] },
  crunch_poulie: { sc: [{ type: "mat", x1: 40, x2: 150 }], A: { hip: [104, 136], t: 10, th: 182, shn: 270, ft: 200, hh: ["head", [6, 4]] }, B: { t: 70 }, at: [{ type: "cable", from: [118, -14], tower: false }], hi: ["abs"] },
  releves_jambes:{ sc: [{ type: "pad", p1: [94, 82], p2: [94, 2] }, { type: "pad", p1: [100, 48], p2: [136, 48] }, { type: "post", p1: [94, 82], p2: [94, 180] }], A: { hip: [104, 76], t: 0, ua: 180, fa: 90, fs: .95, th: 180, shn: 182 }, B: { th: 92, shn: 176 }, hi: ["abs"] },
  ab_wheel:      { sc: [{ type: "mat", x1: 30, x2: 214 }], A: { hip: [86, 137], t: 58, th: 180, shn: 270, ft: 200, hand: [138, 170] }, B: { hip: [100, 140], t: 84, th: 200, hand: [200, 170] }, at: [{ type: "wheel" }], hi: ["abs"] },
  gainage:       { sc: [{ type: "mat", x1: 20, x2: 200 }], A: { hip: [104, 150], t: 82, foot: [26, 172], hand: [184, 174] }, B: { hip: [104, 152] }, hi: ["abs"], hold: 1 }
};

/* consignes par famille de mouvement */
const GUIDE = {
  press_h: { s: ["Allonge-toi, les yeux sous la barre ou les poignées.", "Descends en 2 secondes jusqu'au bas des pecs.", "Pousse fort en soufflant, sans décoller les fesses."], err: "Rebondir sur la poitrine ou écarter les coudes à 90°." },
  press_i: { s: ["Banc à 30°, omoplates serrées.", "Descends sous les clavicules en 2 secondes.", "Pousse vers le haut, légèrement vers ton visage."], err: "Banc trop incliné : ce sont les épaules qui travaillent." },
  fly: { s: ["Bras presque tendus, coudes un peu fléchis.", "Ramène les mains devant toi comme pour faire un câlin.", "Serre 1 seconde, reviens lentement en sentant l'étirement."], err: "Plier les bras pour pousser : ça devient un développé." },
  dips: { s: ["Mains sur les poignées, bras tendus.", "Descends jusqu'à ce que les coudes fassent 90°.", "Remonte en poussant dans les paumes."], err: "Descendre trop bas : les épaules souffrent." },
  vpull: { s: ["Prise un peu plus large que les épaules.", "Tire les coudes vers le bas et vers tes poches.", "Remonte lentement jusqu'à bras tendus."], err: "Tirer avec les bras et balancer le buste." },
  row: { s: ["Dos plat, poitrine haute.", "Tire la charge vers le nombril, coudes près du corps.", "Serre les omoplates 1 seconde, puis relâche lentement."], err: "Arrondir le dos ou donner un coup de reins." },
  ohp: { s: ["Charge à hauteur des oreilles, abdos serrés.", "Pousse au-dessus de la tête sans cambrer.", "Redescends en contrôlant jusqu'aux oreilles."], err: "Cambrer le bas du dos pour finir la rep." },
  lat: { s: ["Debout, léger penché en avant, coudes un peu fléchis.", "Monte les bras sur les côtés jusqu'aux épaules.", "Redescends en 2 secondes, sans élan."], err: "Monter les épaules vers les oreilles ou prendre trop lourd." },
  rear: { s: ["Bras devant toi, coudes légèrement fléchis.", "Écarte les bras vers l'arrière en serrant le haut du dos.", "Reviens lentement."], err: "Utiliser le dos et l'élan : prends léger." },
  squat: { s: ["Pieds largeur d'épaules, pointes un peu ouvertes.", "Descends en poussant les fesses en arrière, genoux dans l'axe.", "Remonte en poussant dans tout le pied."], err: "Genoux qui rentrent ou talons qui décollent." },
  squat2: { s: ["Bas du dos bien collé au dossier.", "Descends jusqu'à ce que les genoux approchent de la poitrine.", "Pousse avec les talons sans verrouiller les genoux."], err: "Décoller les fesses du siège en bas." },
  hinge: { s: ["Genoux légèrement fléchis, dos plat.", "Pousse les fesses loin derrière, charge collée aux jambes.", "Remonte en serrant les fessiers."], err: "Arrondir le dos : arrête la descente avant." },
  hip: { s: ["Haut du dos sur le banc, pieds à plat.", "Pousse les hanches vers le plafond.", "Serre les fessiers 1 seconde en haut, menton rentré."], err: "Cambrer les lombaires au lieu de serrer les fessiers." },
  lunge: { s: ["Grand pas, buste droit ou légèrement penché.", "Descends jusqu'à ce que le genou arrière frôle le sol.", "Remonte en poussant dans le talon avant."], err: "Genou avant qui part vers l'intérieur." },
  curl_j: { s: ["Genoux alignés avec l'axe de la machine.", "Ramène les talons vers les fesses.", "Reviens en 2 à 3 secondes."], err: "Décoller les hanches pour tricher." },
  ext_j: { s: ["Dos collé, genoux au bord du siège.", "Tends les jambes complètement.", "Tiens 1 seconde, redescends lentement."], err: "Donner un coup de pied et laisser retomber." },
  abd: { s: ["Assis, buste légèrement penché en avant.", "Écarte les jambes en poussant avec l'extérieur des cuisses.", "Reviens lentement sans laisser claquer les poids."], err: "Aller trop vite : c'est le contrôle qui fait travailler." },
  calf: { s: ["Avant du pied sur le bord, talons dans le vide.", "Monte le plus haut possible sur la pointe.", "Pause 1 seconde en bas, talons bien descendus."], err: "Faire des demi-reps rapides en rebondissant." },
  biceps: { s: ["Coudes collés au corps, ils ne bougent pas.", "Monte la charge en tournant la paume vers le haut.", "Redescends en 2 secondes jusqu'à bras tendus."], err: "Balancer le buste ou avancer les coudes." },
  hammer: { s: ["Prise neutre, pouces vers le haut.", "Monte sans bouger les coudes.", "Redescends lentement."], err: "Utiliser l'élan des épaules." },
  triceps: { s: ["Coudes fixes, près de la tête ou du corps.", "Tends complètement les bras.", "Reviens lentement en gardant les coudes en place."], err: "Écarter les coudes ou bouger les épaules." },
  abs: { s: ["Rentre le nombril, bas du dos contrôlé.", "Enroule le buste ou le bassin en soufflant.", "Reviens sans tout relâcher."], err: "Tirer avec les bras ou la nuque." }
};

const TUTO_DEF = { fs: 1, lfs: 1, kx: 0, ax: 0, fs2: 1 };
const tutoCache = {};
// v77 : les nouvelles machines reprennent le geste le plus proche
Object.assign(ANIM, { adducteurs: ANIM.abducteurs, glute_machine: ANIM.kickback, curl_machine: ANIM.curl_incline, tri_machine: ANIM.ext_tri_poulie, dips_machine: ANIM.dips, rowing_t: ANIM.rowing_barre, lombaires_mach: ANIM.hyperext, crunch_machine: ANIM.crunch_poulie, abs_techno: ANIM.crunch_poulie });
function tutoNorm(id) {
  if (tutoCache[id]) return tutoCache[id];
  const a = ANIM[id]; if (!a) return null;
  const A = Object.assign({}, a.A), B = Object.assign({}, a.A, a.B);
  if (!a.front) {
    const pa = sidePose(A);
    if (B.hand && !A.hand) { A.hand = pa.hand; delete A.hr; delete A.hh; }
    if (B.foot && !A.foot) A.foot = pa.ank;
  }
  for (const k of Object.keys(B)) if (!(k in A)) A[k] = k in TUTO_DEF ? TUTO_DEF[k] : B[k];
  for (const k of Object.keys(A)) if (!(k in B)) B[k] = A[k];
  const ys = [];
  for (const k of [A, B]) {
    const P = a.front ? frontPose(k) : sidePose(k);
    if (a.front) ys.push(P.head[1] - 12, P.R.hand[1] - 10, P.L.hand[1] - 10);
    else { ys.push(P.head[1] - 12, P.hand[1] - 18, P.sh[1] - 18); if (P.a2) ys.push(P.a2[1][1] - 10); }
  }
  (a.sc || []).concat(a.at || []).forEach(p => { if (p.from) ys.push(p.from[1] - 8); if (p.pivot) ys.push(p.pivot[1] - 8); if (Array.isArray(p.at)) ys.push(p.at[1] - 8); if (p.p1) ys.push(Math.min(p.p1[1], p.p2[1]) - 8); });
  const top = Math.round(clamp(Math.min(...ys), -26, 70));
  return (tutoCache[id] = Object.assign({}, a, { A, B, top }));
}
let tutoRaf = 0;
/* point suivi pour la trajectoire : la charge (barre, haltère, poignée) ou l'articulation qui bouge */
function trackPt(a, P) {
  const at = (a.at || []).find(p => typeof p.at === "string" || !p.at), w = at ? (at.at || "hand") : "hand";
  if (a.front) return w === "knee" ? P.LR.kn : P.R.hand;
  if (a.id && /^(leg_curl|leg_ext)/.test(a.id)) return P.ank;
  if (a.id === "kickback") return P.ank;
  return tv(({ hand: P.hand, sh: P.sh, hip: P.hip, knee: P.kn, ankle: P.ank, toe: P.toe, el: P.el }[w] || P.hand), (at && at.off) || [0, 0]);
}
const trailCache = {};
function tutoTrail(id) {
  if (trailCache[id]) return trailCache[id];
  const a = tutoNorm(id), pts = [];
  for (let i = 0; i <= 24; i++) { const k = tlerp(a.A, a.B, i / 24); pts.push(trackPt(Object.assign({ id }, a), a.front ? frontPose(k) : sidePose(k))); }
  return (trailCache[id] = pts);
}
function jointAng(a, b, c) {
  const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
  const d = Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1), -1, 1));
  return d * 180 / Math.PI;
}
function arcAt(b, a, c, r, lab) {
  const ua = Math.atan2(a[1] - b[1], a[0] - b[0]), uc = Math.atan2(c[1] - b[1], c[0] - b[0]);
  let d = uc - ua; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const p1 = [b[0] + r * Math.cos(ua), b[1] + r * Math.sin(ua)], p2 = [b[0] + r * Math.cos(ua + d), b[1] + r * Math.sin(ua + d)];
  const mid = ua + d / 2, tp = [b[0] + (r + 13) * Math.cos(mid), b[1] + (r + 13) * Math.sin(mid) + 3.5];
  return `<path d="M${p1[0].toFixed(1)},${p1[1].toFixed(1)} A${r},${r} 0 0 ${d > 0 ? 1 : 0} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}" fill="none" stroke="#ffcf5c" stroke-width="1.8"/>
    <text x="${tp[0].toFixed(1)}" y="${tp[1].toFixed(1)}" text-anchor="middle" class="ang-t">${Math.round(lab)}°</text>`;
}
function anglesFor(id, P) {
  const mu = exMus(id), legs = ["quadris", "ischios", "fessiers", "mollets"].some(k => mu[k] >= 1);
  const out = [];
  if (legs) {
    out.push(["genou", jointAng(P.hip, P.kn, P.ank), P.kn, P.hip, P.ank]);
    out.push(["hanche", jointAng(P.sh, P.hip, P.kn), P.hip, P.sh, P.kn]);
  } else if (!mu.abdos) {
    out.push(["coude", jointAng(P.sh, P.el, P.hand), P.el, P.sh, P.hand]);
    out.push(["épaule", jointAng(P.hip, P.sh, P.el), P.sh, P.hip, P.el]);
  } else out.push(["hanche", jointAng(P.sh, P.hip, P.kn), P.hip, P.sh, P.kn]);
  return out;
}
function tutoSVG(id, t, big, o) {
  const a = tutoNorm(id); if (!a) return "";
  o = o || {};
  const k = tlerp(a.A, a.B, t);
  const P = a.front ? frontPose(k) : sidePose(k);
  let s = `<svg viewBox="0 ${a.top} 240 ${188 - a.top}" class="tuto-svg${big ? " big" : ""}" role="img" aria-label="Animation : ${esc(EX[id].n)}">`;
  if (big) s += `<defs><radialGradient id="tg-sh"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="${(a.front ? P.cx : (P.hip[0] + P.ank[0]) / 2).toFixed(1)}" cy="182" rx="62" ry="7" fill="url(#tg-sh)"/>`;
  s += `<line x1="0" y1="181" x2="240" y2="181" stroke="rgba(255,255,255,.12)" stroke-width="2"/>`;
  if (o.trail) {
    const tr = tutoTrail(id);
    s += `<polyline points="${tr.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="#8fd3ff" stroke-width="1.6" stroke-dasharray="3 4" opacity=".75"/>`;
  }
  (a.sc || []).forEach(p => s += drawProp(p, P, a.front));
  s += a.front ? drawFront(P, a.hi, o.inten) : drawSide(P, a.hi, o.inten);
  (a.at || []).forEach(p => s += drawProp(p, P, a.front));
  if (o.trail) { const q = trackPt(Object.assign({ id }, a), P); s += circ(q, 4, "#8fd3ff", 'stroke="#0b0d10" stroke-width="1.5"'); }
  if (o.angles && !a.front) anglesFor(id, P).forEach(([, v, b, x, y]) => { s += arcAt(b, x, y, 12, v); });
  return s + `</svg>`;
}
const easeIO = x => .5 - Math.cos(Math.PI * x) / 2;
function tutoPhase(ms, hold) {
  const c = (ms % 3400) / 3400;           // 1,1 s effort, 0,4 s pause, 1,6 s retour, 0,3 s repos
  if (hold) return { t: .5 + .5 * Math.sin(ms / 600), lab: "Tiens la position" };
  if (c < .32) return { t: easeIO(c / .32), lab: "Effort" };
  if (c < .44) return { t: 1, lab: "Serre" };
  if (c < .91) return { t: 1 - easeIO((c - .44) / .47), lab: "Retour lent" };
  return { t: 0, lab: "Respire" };
}
const TP = { id: null, play: true, speed: 1, c: 0, last: 0, trail: true, angles: true, sound: false, lab: "", inten: .5, drag: false };
let tpAudio = null;
function tpBeep(f) {
  if (!TP.sound) return;
  try { tpAudio = tpAudio || new (window.AudioContext || window.webkitAudioContext)(); const o = tpAudio.createOscillator(), g = tpAudio.createGain(); o.frequency.value = f; o.connect(g); g.connect(tpAudio.destination); const t = tpAudio.currentTime; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .12); o.start(t); o.stop(t + .14); } catch (e) {}
}
function startTuto(id) {
  cancelAnimationFrame(tutoRaf);
  const reduce = matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  Object.assign(TP, { id, c: 0, last: performance.now(), play: !reduce, drag: false, lab: "" });
  const box = document.getElementById("tuto-anim"); if (!box) return;
  const hold = ANIM[id] && ANIM[id].hold, mu = exMus(id);
  const f = now => {
    if (!document.body.contains(box)) return;
    const dt = Math.min(100, now - TP.last); TP.last = now;
    let t, lab;
    if (TP.play && !TP.drag) { TP.c += dt * TP.speed; const ph = tutoPhase(TP.c, hold); t = ph.t; lab = ph.lab; }
    else { t = +(document.getElementById("tp-scrub") || { value: 0 }).value / 1000; lab = "Pause"; }
    const want = lab === "Effort" || lab === "Serre" || lab === "Tiens la position" ? 1 : lab === "Retour lent" ? .7 : lab === "Pause" ? .4 + .6 * t : .35;
    TP.inten += (want - TP.inten) * Math.min(1, dt / 160);
    box.innerHTML = tutoSVG(id, t, true, { trail: TP.trail, angles: TP.angles, inten: TP.inten });
    if (lab !== TP.lab) {
      const el = document.getElementById("tuto-phase"); if (el) { el.textContent = lab; el.dataset.p = lab; }
      if (lab === "Effort") tpBeep(988); else if (lab === "Retour lent") tpBeep(587);
      TP.lab = lab;
    }
    const sc = document.getElementById("tp-scrub"); if (sc && TP.play && !TP.drag) sc.value = Math.round(t * 1000);
    if (!document.hidden) tutoRaf = requestAnimationFrame(f); else setTimeout(() => { TP.last = performance.now(); tutoRaf = requestAnimationFrame(f); }, 500);
  };
  tutoRaf = requestAnimationFrame(f);
}
function tpCtl(k, b) {
  if (k === "play") TP.play = !TP.play;
  else if (k === "speed") TP.speed = TP.speed === 1 ? .5 : TP.speed === .5 ? .25 : 1;
  else if (k === "trail" || k === "angles" || k === "sound") TP[k] = !TP[k];
  if (k === "sound" && TP.sound) tpBeep(880);
  const box = document.getElementById("tp-ctl"); if (!box) return;
  box.querySelector('[data-tp="play"]').innerHTML = TP.play ? "❚❚" : "▶";
  box.querySelector('[data-tp="play"]').setAttribute("aria-label", TP.play ? "Pause" : "Lecture");
  box.querySelector('[data-tp="speed"]').textContent = TP.speed === 1 ? "1×" : TP.speed === .5 ? "½×" : "¼×";
  ["trail", "angles", "sound"].forEach(x => { const t = document.querySelector(`[data-tp="${x}"]`); t && t.setAttribute("aria-pressed", TP[x]); });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-tp]"); if (b) { e.stopPropagation(); tpCtl(b.dataset.tp, b); } }, true);
document.addEventListener("input", e => { if (e.target.id === "tp-scrub") { TP.play = false; tpCtl("noop"); } });
document.addEventListener("pointerdown", e => { if (e.target.id === "tp-scrub") { TP.drag = true; TP.play = false; tpCtl("noop"); } });
document.addEventListener("pointerup", () => { TP.drag = false; });
/* ---------- vraies vidéos ---------- */
const NO_EMBED = /claude|claudeusercontent/.test(location.hostname) || location.protocol === "file:" && !window.__testEmbed;
const ytThumb = (v, q) => `https://i.ytimg.com/vi/${v}/${q || "mqdefault"}.jpg`;
const ytWatch = v => `https://www.youtube.com/watch?v=${v}`;
function exThumb(id) {
  const v = VID[id] && VID[id][0];
  return `<span class="thumb">${tutoSVG(id, 1)}${v && !NO_EMBED ? `<img src="${ytThumb(v[0])}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}</span>`;
}
function vidBlock(id, n) {
  const list = VID[id] || [], v = list[n || 0]; if (!v) return "";
  const other = list.length > 1 ? `<button type="button" class="linkbtn" data-vid="alt" data-id="${id}" data-n="${((n || 0) + 1) % list.length}">Autre vidéo</button>` : "";
  const meta = `<div class="vid-meta"><span>Vidéo de <b>${esc(v[1])}</b>${v[2] ? ` <span class="tag main">Filmé à Fitness Park</span>` : ""}</span><span class="vid-links">${other}<a class="linkbtn" href="${ytWatch(v[0])}" target="_blank" rel="noopener">Ouvrir dans YouTube</a></span></div>`;
  if (NO_EMBED) return `<a class="vid-out" href="${ytWatch(v[0])}" target="_blank" rel="noopener"><span class="vid-play">▶</span><span><b>Voir la vidéo</b><small>Une vraie personne sur la vraie machine · s'ouvre dans YouTube</small></span></a>${meta}`;
  return `<div class="vid" id="vid-box"><button type="button" class="vid-poster" data-vid="play" data-v="${v[0]}" aria-label="Lire la vidéo : ${esc(EX[id].n)}"><img src="${ytThumb(v[0], "hqdefault")}" alt="" onerror="this.remove()"><span class="vid-play">▶</span></button></div>${meta}`;
}
function vidPlay(vid) {
  const box = document.getElementById("vid-box"); if (!box) return;
  const origin = /^https?:/.test(location.protocol) ? `&origin=${encodeURIComponent(location.origin)}` : "";
  box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&playsinline=1&rel=0&modestbranding=1${origin}" title="Vidéo du mouvement" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-vid]"); if (!b) return;
  e.stopPropagation(); e.preventDefault();
  if (b.dataset.vid === "play") vidPlay(b.dataset.v);
  else if (b.dataset.vid === "alt") {
    const wrap = document.getElementById("vid-wrap"); if (!wrap) return;
    wrap.innerHTML = vidBlock(b.dataset.id, +b.dataset.n);
    const p = wrap.querySelector("[data-vid=play]"); if (p) vidPlay(p.dataset.v);
  }
}, true);
function stopVideo() { const box = document.getElementById("vid-box"); if (box && box.querySelector("iframe")) box.innerHTML = ""; cancelAnimationFrame(tutoRaf); }

function tutoSheet(id) {
  const e = EX[id], g = GUIDE[id] || GUIDE[e.g] || { s: [], err: "" }, mu = exMus(id), side = !(ANIM[id] && ANIM[id].front);
  // remplaçants : sans matériel si l'exercice n'en demande pas, sinon on garde ceux qu'on peut faire
  const alts = (GROUPS[e.g] || []).filter(x => x !== id && (e.req || !EX[x].req)).slice(0, 6);
  return `<p class="eyebrow">Tuto · ${esc(e.m)}</p><h3 id="sheet-h" style="font-size:22px;margin-top:4px">${esc(e.n)}</h3>
    <div id="vid-wrap">${vidBlock(id, 0)}</div>
    <p class="ex-tip" style="margin-top:12px"><b style="color:var(--lime)">Le point clé :</b> ${esc(e.tip)}</p>
    <ol class="steps">${g.s.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    ${g.err ? `<p class="small" style="margin-top:10px;color:var(--amber)">À éviter : ${esc(g.err)}</p>` : ""}
    <div class="act-list" style="margin-top:14px">${Object.entries(mu).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="act-row"><span>${esc(MUS[k])}</span><div class="act-bar"><i id="tpa-${k}" style="width:${Math.round(v * 100)}%;background:${v >= 1 ? "var(--lime)" : "rgba(198,241,157,.5)"}"></i><b></b></div><em>${v >= 1 ? "principal" : "aide"}</em></div>`).join("")}</div>
    <details class="acc" id="tuto-sch" data-id="${id}"><summary><b>Schéma animé</b> <span class="muted small">· angles, trajectoire, tempo</span></summary><div class="body">
      <div class="tuto-stage"><div id="tuto-anim">${tutoSVG(id, 0, true, { trail: TP.trail, angles: TP.angles, inten: .4 })}</div><span class="tuto-phase" id="tuto-phase">Effort</span></div>
      <div class="tp-ctl" id="tp-ctl"><button type="button" class="tp-b" data-tp="play" aria-label="Pause">❚❚</button>
        <input type="range" id="tp-scrub" min="0" max="1000" value="0" aria-label="Position dans le mouvement">
        <button type="button" class="tp-b" data-tp="speed" aria-label="Vitesse">${TP.speed === 1 ? "1×" : TP.speed === .5 ? "½×" : "¼×"}</button></div>
      <div class="tp-tog"><button type="button" data-tp="trail" aria-pressed="${TP.trail}">Trajectoire</button>${side ? `<button type="button" data-tp="angles" aria-pressed="${TP.angles}">Angles</button>` : ""}<button type="button" data-tp="sound" aria-pressed="${TP.sound}">Bip tempo</button></div>
      <p class="xs dim" style="margin-top:6px">Tempo conseillé : 1 s pour l'effort, 2 s pour revenir. En vert : les muscles qui travaillent.</p></div></details>
    ${alts.length ? `<p class="lbl" style="margin-top:14px">${e.street || e.k === "bw" || e.k === "time" ? "À la place, tu peux faire" : "Si la machine est prise"}</p><div class="tuto-alts">${alts.map(x => `<button type="button" class="tuto-alt" data-act="tuto" data-id="${x}">${exThumb(x)}<span>${esc(EX[x].n)}</span></button>`).join("")}</div>` : ""}
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
function openTuto(id) {
  if (!EX[id]) return;
  openSheet(tutoSheet(id));
  const d = document.getElementById("tuto-sch");
  if (d) d.addEventListener("toggle", () => { if (d.open) { startTuto(id); tpCtl("noop"); } else cancelAnimationFrame(tutoRaf); });
}
