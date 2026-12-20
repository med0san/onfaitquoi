/* =================================================================
   SANS SALLE + PROFILS + GROUPES + GEMINI
   - Chaque profil choisit : en salle ou sans salle (street / maison), son matériel,
     ses jours d'entraînement et son niveau.
   - Les variantes au poids du corps sont choisies selon le matériel et le niveau
     (ex. pompes inclinées → pompes → déclinées → archer).
   - Un groupe = un canal de synchro privé, rejoint avec un code.
   ================================================================= */

/* ---------- exercices sans salle ---------- */
/* req : matériel nécessaire (bar = barre de traction, dips = barres parallèles, band = élastique, db = haltères)
   min / stat : niveau minimum (max de pompes « push » ou de tractions « pull ») pour proposer la variante */
const SEX = {
  pompes_incl:   { n: "Pompes inclinées (mains surélevées)", m: "Pecs", g: "bw_push", k: "bw", stat: "push", min: 0, reps: "8-15", tip: "Mains sur un banc ou une table, corps bien droit comme une planche." },
  pompes:        { n: "Pompes", m: "Pecs", g: "bw_push", k: "bw", stat: "push", min: 6, reps: "8-15", tip: "Mains un peu plus larges que les épaules, coudes à 45°, poitrine qui frôle le sol." },
  pompes_declin: { n: "Pompes déclinées (pieds surélevés)", m: "Haut des pecs", g: "bw_push", k: "bw", stat: "push", min: 18, reps: "8-15", tip: "Pieds sur un banc : ça charge plus le haut des pecs et les épaules." },
  pompes_diam:   { n: "Pompes diamant", m: "Triceps / pecs", g: "bw_push", k: "bw", stat: "push", min: 18, reps: "8-12", tip: "Mains jointes sous la poitrine, coudes le long du corps." },
  pompes_archer: { n: "Pompes archer", m: "Pecs", g: "bw_push", k: "bw", stat: "push", min: 30, reps: "5-8", tip: "Un bras fait le travail, l'autre reste tendu sur le côté. Reps par côté." },
  pike:          { n: "Pompes piquées (pike push-up)", m: "Épaules", g: "bw_vpush", k: "bw", stat: "push", min: 0, reps: "6-12", tip: "Fesses en l'air, la tête descend entre les mains : c'est un développé épaules au poids du corps." },
  hspu_mur:      { n: "Pompes en équilibre contre le mur", m: "Épaules", g: "bw_vpush", k: "bw", stat: "push", min: 35, reps: "3-8", tip: "Pieds au mur, descends la tête doucement vers le sol. Avancé : vas-y progressivement." },
  dips_banc:     { n: "Dips sur un banc ou une chaise", m: "Triceps", g: "bw_dips", k: "bw", min: 0, reps: "8-15", tip: "Mains sur le bord, coudes vers l'arrière, descends jusqu'à 90°." },
  dips_barres:   { n: "Dips aux barres parallèles", m: "Triceps / pecs", g: "bw_dips", k: "bw", req: "dips", stat: "push", min: 12, reps: "6-12", tip: "Épaules basses, descends jusqu'à 90° aux coudes, remonte sans balancer." },
  tractions_neg: { n: "Tractions négatives", m: "Dos", g: "bw_pull", k: "bw", req: "bar", stat: "pull", min: 0, reps: "3-6", tip: "Saute menton au-dessus de la barre, puis descends le plus lentement possible (5 s)." },
  tractions_elas:{ n: "Tractions avec élastique", m: "Dos", g: "bw_pull", k: "bw", req: "bar+band", stat: "pull", min: 0, reps: "6-10", tip: "Élastique accroché à la barre sous le genou ou le pied : il t'aide en bas." },
  tractions_bw:  { n: "Tractions", m: "Dos", g: "bw_pull", k: "bw", req: "bar", stat: "pull", min: 3, reps: "4-10", tip: "Mains un peu plus larges que les épaules, tire les coudes vers les poches, menton au-dessus de la barre." },
  chin_up:       { n: "Tractions supination", m: "Dos / biceps", g: "bw_pull", k: "bw", req: "bar", stat: "pull", min: 3, reps: "4-10", tip: "Paumes vers toi : plus de biceps, souvent un peu plus facile." },
  tirage_elas:   { n: "Tirage élastique (accroché en haut)", m: "Dos", g: "bw_pull", k: "bw", req: "band", min: 0, reps: "12-15", tip: "Élastique en haut d'une porte, tire les coudes vers le bas jusqu'aux côtes." },
  rowing_serviette:{ n: "Rowing à la serviette (porte)", m: "Dos", g: "bw_pull", k: "bw", min: 0, reps: "10-15", tip: "Serviette autour d'une poignée de porte bien fermée, pieds proches de la porte, tire la poitrine vers la porte." },
  rowing_aus:    { n: "Rowing australien (barre basse)", m: "Dos", g: "bw_row", k: "bw", req: "bar", min: 0, reps: "8-15", tip: "Sous une barre à hauteur de taille, corps droit, tire la poitrine à la barre." },
  rowing_table:  { n: "Rowing sous une table", m: "Dos", g: "bw_row", k: "bw", min: 0, reps: "8-15", tip: "Allongé sous une table solide, tiens le bord et tire la poitrine vers elle." },
  rowing_elas:   { n: "Rowing élastique", m: "Dos", g: "bw_row", k: "bw", req: "band", min: 0, reps: "12-15", tip: "Élastique sous les pieds ou à une porte, coudes près du corps." },
  rowing_halt_m: { n: "Rowing haltère un bras", m: "Dos", g: "bw_row", k: "db", req: "db", r: .22, reps: "10-12", tip: "Une main sur une chaise, dos plat, coude vers la hanche." },
  squat_pdc:     { n: "Squat au poids du corps", m: "Quadris / fessiers", g: "bw_squat", k: "bw", min: 0, reps: "15-25", tip: "Pieds largeur d'épaules, descends cuisses parallèles, talons au sol." },
  goblet_maison: { n: "Goblet squat haltère", m: "Quadris / fessiers", g: "bw_squat", k: "db", req: "db", r: .2, reps: "10-15", tip: "Haltère contre la poitrine, descends entre les talons." },
  squat_saute:   { n: "Squat sauté", m: "Quadris / cardio", g: "bw_jump", k: "bw", min: 0, reps: "10-15", tip: "Descends en squat puis saute ; atterris en douceur, genoux souples." },
  bulg_pdc:      { n: "Fentes bulgares (pied sur une chaise)", m: "Quadris / fessiers", g: "bw_lunge", k: "bw", min: 0, reps: "8-12", tip: "Pied arrière sur un banc, descends le genou arrière vers le sol. Reps par jambe." },
  fentes_pdc:    { n: "Fentes alternées", m: "Quadris / fessiers", g: "bw_lunge", k: "bw", min: 0, reps: "10-15", tip: "Grand pas en avant, genou arrière qui frôle le sol. Reps par jambe." },
  pistol_assist: { n: "Pistol squat assisté", m: "Quadris / fessiers", g: "bw_uni", k: "bw", min: 0, reps: "5-8", tip: "Tiens un poteau ou une barre, descends sur une jambe, l'autre tendue devant. Reps par jambe." },
  pont_fessier:  { n: "Pont fessier", m: "Fessiers", g: "bw_hinge", k: "bw", min: 0, reps: "15-20", tip: "Allongé, pieds à plat, pousse les hanches vers le haut et serre les fessiers 2 secondes." },
  pont_1j:       { n: "Pont fessier une jambe", m: "Fessiers", g: "bw_hinge", k: "bw", min: 0, reps: "10-15", tip: "Une jambe tendue en l'air, pousse avec le talon au sol. Reps par jambe." },
  sdt_1j:        { n: "Soulevé de terre une jambe", m: "Ischios / fessiers", g: "bw_hinge", k: "bw", min: 0, reps: "8-12", tip: "Penche le buste en tendant la jambe arrière, dos plat, hanches de face. Reps par jambe." },
  nordic:        { n: "Nordic curl (pieds bloqués)", m: "Ischios", g: "bw_ham", k: "bw", min: 0, reps: "3-6", tip: "À genoux, pieds coincés sous un banc ou tenus, descends le buste le plus lentement possible." },
  leg_curl_serv: { n: "Leg curl à la serviette", m: "Ischios", g: "bw_ham", k: "bw", min: 0, reps: "8-12", tip: "Allongé, talons sur une serviette (sol lisse), hanches en l'air, ramène les talons vers les fesses." },
  mollets_marche:{ n: "Mollets sur une marche", m: "Mollets", g: "bw_calf", k: "bw", min: 0, reps: "15-20", tip: "Avant du pied sur une marche, talons dans le vide, monte haut et pause en bas. Une jambe si trop facile." },
  gainage_lat:   { n: "Gainage latéral", m: "Abdos (côtés)", g: "bw_core", k: "time", min: 0, reps: "30-45 s", tip: "Sur l'avant-bras, corps aligné, hanches hautes. Temps par côté." },
  hollow:        { n: "Hollow body (corps creux)", m: "Abdos", g: "bw_core", k: "time", min: 0, reps: "20-40 s", tip: "Bas du dos collé au sol, bras et jambes tendus juste au-dessus du sol." },
  releves_barre: { n: "Relevés de genoux à la barre", m: "Abdos", g: "bw_core", k: "bw", req: "bar", min: 0, reps: "8-15", tip: "Suspendu, monte les genoux en enroulant le bassin, sans balancer." },
  releves_sol:   { n: "Relevés de jambes au sol", m: "Abdos", g: "bw_core", k: "bw", min: 0, reps: "10-15", tip: "Mains sous les fesses, bas du dos collé, jambes qui montent et descendent lentement." },
  mountain:      { n: "Mountain climbers", m: "Abdos / cardio", g: "bw_cardio", k: "time", min: 0, reps: "30-40 s", tip: "En position de pompe, ramène les genoux vite vers la poitrine, hanches basses." },
  burpees:       { n: "Burpees", m: "Corps entier / cardio", g: "bw_cardio", k: "bw", min: 0, reps: "10-15", tip: "Squat, pieds en arrière, pompe, pieds en avant, saut. Rythme régulier plutôt que rapide puis mort." },
  curl_elas:     { n: "Curl biceps élastique", m: "Biceps", g: "bw_biceps", k: "bw", req: "band", min: 0, reps: "12-15", tip: "Élastique sous les pieds, coudes fixes, serre en haut." },
  ext_tri_elas:  { n: "Extension triceps élastique", m: "Triceps", g: "bw_triceps", k: "bw", req: "band", min: 0, reps: "12-15", tip: "Élastique accroché en haut, coudes collés au corps, tends complètement." },
  elev_lat_elas: { n: "Élévations latérales élastique", m: "Épaules", g: "bw_lat", k: "bw", req: "band", min: 0, reps: "12-20", tip: "Élastique sous les pieds, monte les bras sur les côtés jusqu'aux épaules." }
};
for (const [id, e] of Object.entries(SEX)) { e.street = 1; EX[id] = e; (GROUPS[e.g] = GROUPS[e.g] || []).push(id); }
/* groupes de remplacement : biceps / triceps / épaules à la maison peuvent aussi prendre des haltères */
GROUPS.bw_biceps.push("curl_halt", "curl_marteau"); GROUPS.bw_triceps.push("dips_banc"); GROUPS.bw_lat.push("elev_lat_halt");
Object.assign(GMUS, {
  bw_push: { pecs: 1, triceps: .5, epaules: .5 }, bw_vpush: { epaules: 1, triceps: .5 }, bw_dips: { triceps: 1, pecs: .5, epaules: .5 },
  bw_pull: { dos: 1, biceps: .5, arr_ep: .5 }, bw_row: { dos: 1, biceps: .5, arr_ep: .5 }, bw_squat: { quadris: 1, fessiers: .5 },
  bw_jump: { quadris: 1, fessiers: .5 }, bw_lunge: { quadris: 1, fessiers: 1 }, bw_uni: { quadris: 1, fessiers: 1 }, bw_hinge: { fessiers: 1, ischios: .5 },
  bw_ham: { ischios: 1 }, bw_calf: { mollets: 1 }, bw_core: { abdos: 1 }, bw_cardio: { quadris: .5, abdos: .5 }, bw_biceps: { biceps: 1 },
  bw_triceps: { triceps: 1 }, bw_lat: { epaules: 1 }
});
Object.assign(GUIDE, {
  bw_push: { s: ["Mains un peu plus larges que les épaules, corps gainé comme une planche.", "Descends la poitrine près du sol en 2 secondes, coudes à 45°.", "Pousse fort en gardant les fesses alignées."], err: "Laisser tomber les hanches ou écarter les coudes à 90°." },
  bw_vpush: { s: ["Fesses hautes, mains largeur d'épaules.", "Descends le haut de la tête entre les mains.", "Pousse pour remonter, comme un développé épaules."], err: "Faire une pompe classique : garde les hanches en l'air." },
  bw_dips: { s: ["Bras tendus, épaules basses.", "Descends jusqu'à 90° aux coudes.", "Remonte en poussant dans les paumes."], err: "Descendre trop bas ou hausser les épaules." },
  bw_pull: { s: ["Suspendu bras tendus, épaules engagées.", "Tire les coudes vers les poches, poitrine vers la barre.", "Redescends en contrôlant jusqu'aux bras tendus."], err: "Faire des demi-reps ou balancer les jambes." },
  bw_row: { s: ["Corps droit et gainé.", "Tire la poitrine vers la barre ou la table.", "Redescends lentement."], err: "Casser au niveau des hanches." },
  bw_squat: { s: ["Pieds largeur d'épaules.", "Descends en poussant les fesses en arrière, genoux dans l'axe.", "Remonte en poussant dans tout le pied."], err: "Talons qui décollent ou genoux qui rentrent." },
  bw_jump: { s: ["Descends en squat.", "Saute en poussant fort.", "Atterris en douceur, genoux souples, et enchaîne."], err: "Atterrir jambes tendues." },
  bw_lunge: { s: ["Grand pas, buste droit.", "Descends le genou arrière vers le sol.", "Remonte en poussant dans le talon avant."], err: "Genou avant qui part vers l'intérieur." },
  bw_uni: { s: ["Tiens un support pour l'équilibre.", "Descends sur une jambe, l'autre tendue devant.", "Remonte en poussant dans le talon."], err: "Laisser le genou rentrer." },
  bw_hinge: { s: ["Pieds à plat, bassin en position neutre.", "Pousse les hanches vers le haut ou vers l'arrière selon l'exercice.", "Serre les fessiers à la fin."], err: "Cambrer les lombaires au lieu de serrer les fessiers." },
  bw_ham: { s: ["Pieds bien bloqués ou talons sur la serviette.", "Contrôle la descente le plus lentement possible.", "Aide-toi des mains en bas si besoin."], err: "Se laisser tomber : c'est la descente qui compte." },
  bw_calf: { s: ["Avant du pied sur la marche.", "Monte le plus haut possible.", "Pause 1 seconde en bas, talons bien descendus."], err: "Rebondir vite en demi-amplitude." },
  bw_core: { s: ["Bas du dos contrôlé, nombril rentré.", "Tiens ou enroule sans à-coups.", "Respire normalement."], err: "Creuser le bas du dos." },
  bw_cardio: { s: ["Garde un rythme que tu peux tenir.", "Gaine le ventre pendant tout l'effort.", "Respire : expire sur l'effort."], err: "Partir à fond puis s'écrouler." },
  bw_biceps: GUIDE.biceps, bw_triceps: GUIDE.triceps, bw_lat: GUIDE.lat
});

/* ---------- séances sans salle ---------- */
Object.assign(SESSIONS, {
  fbA: { street: 1, name: "Full body A", short: "FA", focus: "Pompes, tractions, jambes", items: [["pompes","main"],["tractions_bw","main"],["bulg_pdc","main"],["rowing_aus","acc"],["pike","acc"],["pont_1j","acc"],["hollow","acc"]] },
  fbB: { street: 1, name: "Full body B", short: "FB", focus: "Dips, dos, squats", items: [["dips_barres","main"],["rowing_aus","main"],["squat_pdc","main"],["tractions_bw","acc"],["fentes_pdc","acc"],["curl_elas","acc","pdm"],["releves_barre","acc"],["burpees","acc","seche"]] },
  fbC: { street: 1, name: "Full body C", short: "FC", focus: "Épaules, ischios, gainage", items: [["pike","main"],["tractions_bw","main"],["sdt_1j","main"],["pompes","acc"],["nordic","acc"],["mollets_marche","acc"],["gainage_lat","acc"],["mountain","acc","seche"]] },
  upA: { street: 1, name: "Haut A", short: "HA", focus: "Pecs, dos, épaules", items: [["pompes","main"],["tractions_bw","main"],["pike","acc"],["rowing_aus","acc"],["dips_barres","acc"],["curl_elas","acc"],["releves_barre","acc"]] },
  lowA: { street: 1, name: "Bas A", short: "BA", focus: "Quadris, fessiers", items: [["bulg_pdc","main"],["pont_1j","main"],["squat_saute","acc","seche"],["fentes_pdc","acc"],["nordic","acc"],["mollets_marche","acc"],["hollow","acc"]] },
  upB: { street: 1, name: "Haut B", short: "HB", focus: "Dips, tractions, bras", items: [["dips_barres","main"],["tractions_bw","main"],["pike","acc"],["rowing_aus","acc"],["elev_lat_elas","acc"],["ext_tri_elas","acc"],["curl_elas","acc","pdm"],["gainage_lat","acc"]] },
  lowB: { street: 1, name: "Bas B", short: "BB", focus: "Une jambe, ischios, mollets", items: [["pistol_assist","main"],["sdt_1j","main"],["squat_pdc","acc"],["pont_fessier","acc"],["leg_curl_serv","acc"],["mollets_marche","acc"],["releves_sol","acc"]] },
  hiit: { street: 1, name: "Cardio HIIT", short: "HI", focus: "Brûler un max, 30 min", items: [["burpees","main"],["squat_saute","main"],["mountain","acc"],["pompes","acc"],["fentes_pdc","acc"],["gainage_lat","acc"]] }
});
const GYM_ROT = ["pushA", "pullA", "legsA", "pushB", "pullB", "legsB"];
const isStreet = m => !!(m && m.place === "street");
function defDays(m) { return isStreet(m) ? [2, 4, 6] : [2, 3, 4, 5, 6, 0]; }
function rotFor(m) {
  if (!isStreet(m)) return m && m.absDay === false ? GYM_ROT : GYM_ROT.map(x => x === "legsB" ? "absA" : x);
  const n = (m.days || defDays(m)).length;
  return n <= 3 ? ["fbA", "fbB", "fbC"] : n === 4 ? ["upA", "lowA", "upB", "lowB"] : ["upA", "lowA", "hiit", "upB", "lowB", "hiit"];
}
const EPOCH = new Date(2024, 0, 1); // un lundi
function schedSession(k, mid) {
  const m = member(mid || (state.me && state.me !== "all" ? state.me : "")) || null;
  const own = ownPlanSid(k, m); if (own !== undefined) return own;
  const d = fromKey(k), dow = d.getDay();
  if (!m || (!isStreet(m) && !m.days)) return WEEK[dow];
  const days = (m.days && m.days.length ? m.days : defDays(m)).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  if (!isStreet(m) && days.join() === "2,3,4,5,6,0") return WEEK[dow];
  const pos = days.indexOf(dow); if (pos < 0) return null;
  const rot = rotFor(m), wk = Math.round((monday(d) - EPOCH) / (7 * 864e5));
  return rot[(wk * days.length + pos) % rot.length];
}

/* ---------- choix de la variante selon le matériel et le niveau ---------- */
const EQUIP = [["bar", "Barre de traction", "parc ou barre de porte"], ["dips", "Barres parallèles", "dips au parc"], ["band", "Élastiques", ""], ["db", "Haltères", ""]];
function hasReq(m, e) {
  const eq = (m && m.equip) || {};
  if (!e.street) return e.k === "db" ? !!eq.db : false;  // exercice de salle : seulement s'il a des haltères
  return !e.req || e.req.split("+").every(r => eq[r]);
}
const SUBST = { bw_biceps: "rowing_serviette", bw_triceps: "dips_banc", bw_lat: "pike", bw_row: "rowing_table", bw_pull: "rowing_serviette", bw_dips: "dips_banc", bw_core: "releves_sol" };
function resolveEx(def, mid) {
  const m = member(mid || state.me), e = EX[def];
  if (!m || !isStreet(m) || !e || !e.street) return def;
  const cands = (GROUPS[e.g] || []).filter(id => EX[id] && hasReq(m, EX[id]));
  if (!cands.length) return SUBST[e.g] || def;
  if (!e.stat) return cands.includes(def) ? def : cands[0];
  const score = ((m.lvl || {})[e.stat]) || 0, ok = cands.filter(id => EX[id].stat === e.stat || !EX[id].stat);
  const fit = ok.filter(id => (EX[id].min || 0) <= score);
  if (!fit.length) return ok[0] || def;
  const best = Math.max(...fit.map(id => EX[id].min || 0));
  if (def && fit.includes(def) && (EX[def].min || 0) === best) return def;
  return fit.find(id => (EX[id].min || 0) === best);
}
/* variante plus dure dans le même groupe (pour la progression au poids du corps) */
function harderVariant(mid, id) {
  const m = member(mid), e = EX[id]; if (!m || !e || !e.street || !e.stat) return null;
  const c = (GROUPS[e.g] || []).filter(x => EX[x].stat === e.stat && hasReq(m, EX[x]) && (EX[x].min || 0) > (e.min || 0));
  if (!c.length) return null;
  const nx = Math.min(...c.map(x => EX[x].min)); return c.find(x => EX[x].min === nx);
}

/* ---------- groupes ---------- */
const VLP = { code: "VILLEPINTE", name: "Fitness Park Villepinte" };
const curGroup = () => state.group || VLP;
const curTopic = () => curGroup().code === VLP.code ? TOPIC : "ofq-g-" + curGroup().code.toLowerCase();
function newCode() { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = ""; const r = crypto.getRandomValues(new Uint8Array(6)); r.forEach(x => s += a[x % a.length]); return s; }
function switchGroup(code, name) {
  code = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) return false;
  const me = member(state.me), mine = l => l.by === owner() || (me && l.entries && Object.keys(l.entries).length === 1 && l.entries[me.id]);
  state.group = { code, name: name || (code === VLP.code ? VLP.name : `Groupe ${code}`) };
  state.members = me ? [me] : [];
  state.present = me ? [me.id] : [];
  state.logs = state.logs.filter(mine);
  state.meals = state.meals.filter(x => me && x.mid === me.id);
  state.runs = (state.runs || []).filter(r => me && r.mid === me.id);
  state.offs = (state.offs || []).filter(o => me && o.mid === me.id);
  state.feed = []; state.subs = {}; state.draft = null;
  state.sync = Object.assign({}, state.sync, { dir: {}, since: null, seen: [] });
  if (live) { try { live.close(); } catch (e) {} live = null; }
  save(true);
  return true;
}
function announceMe() { const m = member(state.me); if (m) publish({ k: "prof", m }); }

/* ---------- création de profil ---------- */
const DOW = [[1, "L"], [2, "M"], [3, "M"], [4, "J"], [5, "V"], [6, "S"], [0, "D"]];
function wizardSheet(mode) {
  const g = curGroup(), add = mode === "add";
  return `<div class="wz" id="wz" data-place="street" data-grp="${add ? "stay" : "vlp"}">
    <p class="eyebrow">${add ? "Ajouter quelqu'un" : "Nouveau profil"}</p><h3 id="sheet-h" style="font-size:24px;margin-top:4px">${add ? "Profil d'un pote" : "Crée ton profil"}</h3>
    ${add ? "" : `<p class="small" style="margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(255,210,63,.12);border:1px solid rgba(255,210,63,.35)">⚠️ <b>Tu as déjà un profil</b> (nouveau téléphone) ? Ne crée pas de deuxième profil : reviens en arrière et touche ton prénom, puis ton code. Toute ta progression revient.</p>`}
    <div style="margin-top:14px"><label class="lbl" for="wz-name">Prénom</label><input class="input" id="wz-name" maxlength="20" autocomplete="given-name" placeholder="Ton prénom"></div>
    <p class="lbl" style="margin-top:16px">Tu t'entraînes où ?</p>
    <div class="wz-big"><button type="button" data-wz="place" data-v="salle"><span>🏋️</span><b>En salle</b><small>Machines, barres, haltères</small></button><button type="button" data-wz="place" data-v="street" class="on"><span>🌳</span><b>Sans salle</b><small>Street workout ou maison</small></button></div>
    <div class="only-street"><p class="lbl" style="margin-top:14px">Ton matériel (laisse vide si rien du tout)</p>
      <div class="wz-chk">${EQUIP.map(([k, l, s]) => `<label><input type="checkbox" id="wz-eq-${k}"${k === "bar" || k === "dips" ? " checked" : ""}><span><b>${l}</b>${s ? `<small>${s}</small>` : ""}</span></label>`).join("")}</div></div>
    <p class="lbl" style="margin-top:14px">Objectif</p>
    <div class="seg" id="wz-goal"><button type="button" data-wz="goal" data-v="seche" aria-pressed="true">Sèche / perdre du gras</button><button type="button" data-wz="goal" data-v="pdm" aria-pressed="false">Prise de masse</button></div>
    <div class="grid3" style="margin-top:12px"><div><label class="lbl" for="wz-h">Taille (cm)</label><input class="input" id="wz-h" inputmode="numeric" placeholder="175"></div><div><label class="lbl" for="wz-w">Poids (kg)</label><input class="input" id="wz-w" inputmode="decimal" placeholder="70"></div><div><label class="lbl" for="wz-a">Âge</label><input class="input" id="wz-a" inputmode="numeric" placeholder="20"></div></div>
    <div class="only-street"><p class="lbl" style="margin-top:14px">Ton niveau aujourd'hui (d'affilée, propres)</p>
      <div class="grid2"><div><label class="lbl" for="wz-push">Pompes max</label><input class="input" id="wz-push" inputmode="numeric" placeholder="15"></div><div><label class="lbl" for="wz-pull">Tractions max</label><input class="input" id="wz-pull" inputmode="numeric" placeholder="0"></div></div>
      <p class="xs dim" style="margin-top:6px">L'appli choisit la bonne variante (pompes inclinées, normales, déclinées, archer…) et te fait monter de niveau.</p></div>
    <div class="only-salle"><p class="lbl" style="margin-top:14px">Ta force (pour les charges de départ)</p>
      <div class="grid2"><div><label class="lbl" for="wz-curl">Curl haltère (kg)</label><input class="input" id="wz-curl" inputmode="decimal" placeholder="10"></div><div><label class="lbl" for="wz-ham">Curl marteau (kg)</label><input class="input" id="wz-ham" inputmode="decimal" placeholder="12"></div></div></div>
    <p class="lbl" style="margin-top:14px">Tes jours d'entraînement</p>
    <div class="wz-days">${DOW.map(([d, l]) => `<button type="button" data-wz="day" data-v="${d}" aria-pressed="${[2, 4, 6].includes(d)}" aria-label="${DAYS[d]}">${l}</button>`).join("")}</div>
    <p class="xs dim" style="margin-top:6px" id="wz-days-txt">3 jours : full body à chaque séance (idéal pour progresser vite).</p>
    <div class="wz-chk" style="margin-top:12px"><label><input type="checkbox" id="wz-whey"><span><b>J'ai de la whey</b></span></label><label><input type="checkbox" id="wz-run"><span><b>Je cours / je prépare une course</b></span></label></div>
    <p class="lbl" style="margin-top:16px">Ton code secret (4 chiffres)</p>
    <div class="grid2"><input class="input" id="wz-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" placeholder="••••" aria-label="Code à 4 chiffres"><input class="input" id="wz-pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" placeholder="Encore" aria-label="Confirme le code"></div>
    <p class="xs dim" style="margin-top:6px">Demandé à chaque connexion : personne d'autre ne pourra toucher à ton profil ni à tes séances.</p>
    <p class="lbl" style="margin-top:16px">Ton groupe</p>
    <div class="wz-grp">
      <label><input type="radio" name="wz-g" value="vlp" data-wz="grp" checked><span><b>🏋️ ${esc(VLP.name)}</b><small>Le groupe de la salle · Med valide ta demande</small></span></label>
      <label><input type="radio" name="wz-g" value="new" data-wz="grp"><span><b>Créer mon groupe</b><small>Tu en es le leader : tu acceptes les gens qui demandent à entrer</small></span></label>
      <div class="only-new"><input class="input" id="wz-gname" maxlength="30" placeholder="Nom du groupe (ex. Street Sevran)"></div>
      <label><input type="radio" name="wz-g" value="join" data-wz="grp"><span><b>Rejoindre un groupe avec son code</b><small>Le leader du groupe valide ta demande</small></span></label>
      <div class="only-join"><input class="input" id="wz-gcode" maxlength="12" placeholder="Code à 6 caractères" style="text-transform:uppercase"></div>
    </div>
    <div class="acts"><button type="button" class="btn primary" data-act="wzgo" data-mode="${add ? "add" : "me"}">${add ? "Ajouter" : "Créer mon profil"}</button><button type="button" class="btn ghost" data-close>Annuler</button></div></div>`;
}
function wzDaysTxt() {
  const n = document.querySelectorAll('#wz [data-wz="day"][aria-pressed="true"]').length, street = $("#wz").dataset.place === "street", el = $("#wz-days-txt");
  if (!el) return;
  el.textContent = !n ? "Choisis au moins 2 jours." : street ? (n <= 3 ? `${n} jour${n > 1 ? "s" : ""} : full body à chaque séance (idéal pour progresser vite).` : n === 4 ? "4 jours : haut / bas du corps en alternance." : `${n} jours : haut / bas + séances de cardio HIIT.`) : (n >= 6 ? "6 jours : Push / Pull / Jambes, deux fois." : `${n} jours : Push / Pull / Jambes qui tournent d'une semaine à l'autre.`);
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-wz]"); if (!b || !b.closest("#wz")) return;
  const wz = $("#wz"), t = b.dataset.wz;
  if (t === "place") {
    e.stopPropagation(); wz.dataset.place = b.dataset.v;
    wz.querySelectorAll('[data-wz="place"]').forEach(x => x.classList.toggle("on", x === b));
    const days = b.dataset.v === "street" ? [2, 4, 6] : [2, 3, 4, 5, 6, 0];
    wz.querySelectorAll('[data-wz="day"]').forEach(x => x.setAttribute("aria-pressed", days.includes(+x.dataset.v)));
    const gv = "vlp", gr = wz.querySelector(`[name="wz-g"][value="${gv}"]`); if (gr) { gr.checked = true; wz.dataset.grp = gv; }
    wzDaysTxt();
  } else if (t === "goal") { e.stopPropagation(); wz.querySelectorAll('[data-wz="goal"]').forEach(x => x.setAttribute("aria-pressed", x === b)); }
  else if (t === "day") { e.stopPropagation(); b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); wzDaysTxt(); }
}, true);
document.addEventListener("change", e => { if (e.target.matches && e.target.matches('#wz [data-wz="grp"]')) $("#wz").dataset.grp = e.target.value; });
async function wizardSubmit(mode) {
  const wz = $("#wz"), v = id => ($("#" + id) || {}).value || "", n = id => num(v(id));
  const name = v("wz-name").trim();
  if (!name) { toast("Écris ton prénom"); $("#wz-name").focus(); return false; }
  const h = n("wz-h"), w = n("wz-w"), age = n("wz-a");
  if (!h || h < 120 || h > 230) { toast("Taille en cm, ex. 175"); return false; }
  if (!w || w < 30 || w > 250) { toast("Poids en kg, ex. 70"); return false; }
  const days = [...wz.querySelectorAll('[data-wz="day"][aria-pressed="true"]')].map(x => +x.dataset.v);
  if (days.length < 2) { toast("Choisis au moins 2 jours"); return false; }
  const place = wz.dataset.place, goalB = wz.querySelector('[data-wz="goal"][aria-pressed="true"]');
  const pin = v("wz-pin"), pin2 = v("wz-pin2");
  if (!/^\d{4}$/.test(pin)) { toast("Choisis un code de 4 chiffres"); $("#wz-pin").focus(); return false; }
  if (/^(\d)\1{3}$/.test(pin) || ["1234", "4321", "0123", "9876"].includes(pin)) { toast("Code trop facile, choisis-en un autre"); return false; }
  if (pin !== pin2) { toast("Les deux codes ne sont pas pareils"); $("#wz-pin2").focus(); return false; }
  if (state.members.some(m => m.name.toLowerCase() === name.toLowerCase())) { toast(`Il y a déjà un ${name} : ajoute l'initiale de ton nom`); return false; }
  const grp = (wz.querySelector('[name="wz-g"]:checked') || {}).value || "new";
  let code = null;
  if (grp === "join") { code = v("wz-gcode").trim().toUpperCase().replace(/[^A-Z0-9]/g, ""); if (code.length < 4) { toast("Entre le code du groupe"); return false; } }
  const pinObj = await makePin(pin, 1);
  if (grp === "new") { switchGroup(newCode(), v("wz-gname").trim() || `Groupe de ${name}`); state.members = []; }
  else {
    const c = grp === "vlp" ? VLP.code : code;
    if (c !== curGroup().code) switchGroup(c, c === VLP.code ? VLP.name : `Groupe ${c}`);
    if (c === VLP.code) Object.assign(state.group, { leader: "med", roster: Array.isArray(state.group.roster) ? state.group.roster : ["med", "ilyes", "riri"] });
    state.group.pending = true; state.group.refused = false;
  }
  const used = state.members.map(m => m.color), palette = COLORS.concat(["#a78bfa", "#fda4af", "#93c5fd", "#fcd34d"]);
  const m = {
    id: "u" + uid(), name: name.slice(0, 20), goal: goalB ? goalB.dataset.v : "seche", color: palette.find(c => !used.includes(c)) || palette[state.members.length % palette.length],
    height: Math.round(h), weight: w, age: age && age > 10 && age < 90 ? Math.round(age) : 20, place, days,
    equip: place === "street" ? Object.fromEntries(EQUIP.map(([k]) => [k, !!($("#wz-eq-" + k) || {}).checked])) : {},
    lvl: place === "street" ? { push: Math.max(0, Math.round(n("wz-push") || 0)), pull: Math.max(0, Math.round(n("wz-pull") || 0)) } : {},
    curl: place === "salle" ? (n("wz-curl") || Math.round(w * .12)) : Math.round(w * .12), hammer: place === "salle" ? (n("wz-ham") || Math.round(w * .15)) : Math.round(w * .15),
    whey: !!$("#wz-whey").checked, marathon: !!$("#wz-run").checked, goalWeight: null, goalDate: null, weights: [], upd: Date.now(), pin: pinObj
  };
  state.members.push(m);
  if (state.draft && !draftHasData()) state.draft = null;
  state.me = m.id; state.present = [m.id]; mealWho = m.id; state.notif.hide = false; state.auth = pinObj.hash; state.wkey = await wkeyFrom(pin, m.id);
  if (grp === "new") Object.assign(state.group, { leader: m.id, roster: [m.id], rv: 0, pending: false });
  save(true);
  publish({ k: "prof", m }); schedulePush(600);
  if (grp === "new") publishRoster(); else sendJoin();
  writeSwMeta(); startLive(); syncNow(); setupNative();
  return { m, grp };
}

/* ---------- Gemini : analyse photo (clé gratuite de l'utilisateur) ---------- */
const GEM_API = "https://generativelanguage.googleapis.com/v1beta/";
const blobB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(b); });
const gemErr = (j, status) => { const er = new Error((j && j.error && j.error.message) || "Gemini " + status); er.status = status; return er; };
/* Les modèles changent souvent et une nouvelle clé n'a pas accès à tous :
   on demande à Google la liste de ceux que TA clé peut utiliser, et on prend le meilleur « flash ». */
async function geminiModels(key) {
  const r = await fetch(GEM_API + "models?pageSize=200", { headers: { "x-goog-api-key": key } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw gemErr(j, r.status);
  const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
  const names = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent")).map(m => String(m.name || "").replace(/^models\//, ""));
  const good = n => /flash/.test(n) && !/(image|tts|audio|live|embed|thinking|robotics|computer)/.test(n);
  const score = n => (n === "gemini-flash-latest" ? 1000 : 0) + ver(n) * 10 - (/lite/.test(n) ? 5 : 0) - (/preview|exp/.test(n) ? 2 : 0);
  return names.filter(good).sort((a, b) => score(b) - score(a)).slice(0, 5);
}
/* Clé Gemini du groupe : le chef la partage, elle reste sur le serveur (jamais envoyée aux téléphones).
   Ceux qui n'ont pas leur propre clé passent par le serveur. */
let grpAI = { on: false, by: null, at: 0 };
async function grpAIFetch(force) {
  if (!force && Date.now() - grpAI.at < 300000) return; grpAI.at = Date.now();
  try { const r = await fetch(OFQ_API + "ai/status/" + grpKey()); if (r.ok) { const j = await r.json(); const ch = !!j.on !== grpAI.on; grpAI.on = !!j.on; grpAI.by = j.by || null; if (ch && typeof softRender === "function") softRender(); } } catch (e) {}
}
const hasAI = () => !!(state.gkey || grpAI.on);
async function geminiGroup(prompt, image) {
  const body = { prompt };
  if (image) body.image = { mime: image.type || "image/jpeg", data: await blobB64(image) };
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch(OFQ_API + "ai/run/" + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 404) { grpAI.on = false; throw new Error("no key"); }
    if (!r.ok || !j.text) { const er = new Error(j.error || "Gemini " + r.status); er.status = j.status || r.status; throw er; }
    return j.text;
  } finally { clearTimeout(to); }
}
async function grpAIShare(del) {
  try {
    const r = await fetch(OFQ_API + "ai/key/" + grpKey() + "/" + encodeURIComponent(state.me), { method: "POST", headers: { "Content-Type": "application/json", "x-ofq-key": state.wkey || "" }, body: JSON.stringify(del ? { del: 1 } : { key: state.gkey }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { toast(j.error === "leader only" ? "Seul le chef du groupe peut partager sa clé" : j.error === "invalid" ? "Google refuse cette clé" : "Échec, réessaie"); return; }
    grpAI.on = !!j.on; grpAI.by = j.by || null;
    if (!del) toast("✓ Toute l'équipe utilise ta clé");
    else toast("Clé retirée pour le groupe");
    hardRender();
  } catch (e) { toast("Pas de connexion"); }
}
async function gemini(prompt, image, key) {
  key = key || state.gkey;
  if (!key) { if (grpAI.on) return geminiGroup(prompt, image); throw new Error("no key"); }
  const parts = [{ text: prompt }];
  if (image) parts.push({ inline_data: { mime_type: image.type || "image/jpeg", data: await blobB64(image) } });
  let models = state.gmodel ? [state.gmodel] : [], discovered = false, last = null;
  for (let i = 0; i < 8; i++) {
    if (!models.length) {
      if (discovered) break;
      discovered = true; models = await geminiModels(key);
      if (state.gmodel) models = models.filter(x => x !== state.gmodel);
      if (!models.length) throw new Error("Aucun modèle Gemini disponible pour cette clé");
    }
    const model = models.shift();
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 45000);
    try {
      const r = await fetch(`${GEM_API}models/${model}:generateContent`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json", temperature: .3 } }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const msg = (j.error && j.error.message) || "";
        // modèle absent, pas autorisé pour cette clé, ou quota à 0 sur ce modèle : on essaie le suivant
        if (r.status === 404 || (r.status === 429 && /limit: ?0/.test(msg)) || (r.status === 403 && /model|permission/i.test(msg)) || (r.status === 400 && /model/i.test(msg) && !/API key/i.test(msg))) { last = gemErr(j, r.status); if (state.gmodel === model) state.gmodel = null; continue; }
        throw gemErr(j, r.status);
      }
      const txt = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || "").join("");
      if (!txt) throw new Error("réponse vide");
      if (state.gmodel !== model) { state.gmodel = model; save(true); }
      return txt;
    } finally { clearTimeout(to); }
  }
  throw last || new Error("Gemini indisponible");
}
function geminiCard() {
  const on = !!state.gkey; grpAIFetch();
  const lead = typeof isLeader === "function" && isLeader();
  const byM = grpAI.by && typeof member === "function" ? member(grpAI.by) : null, byName = byM ? byM.name : "le chef";
  const grpBox = grpAI.on
    ? `<div class="row between" style="margin-top:10px;padding:10px;border-radius:12px;background:rgba(200,255,0,.08)"><span class="small">👥 <b>Clé du groupe active</b><br><span class="xs dim">partagée par ${esc(byName)} · tout le monde a l'IA, même sans clé</span></span>${lead ? `<button type="button" class="btn ghost sm" data-act="gkeyungrp">Arrêter</button>` : ""}</div>`
    : lead && on ? `<button type="button" class="btn primary sm" style="margin-top:10px;width:100%" data-act="gkeygrp">👥 Partager ma clé avec tout le groupe</button><p class="xs dim" style="margin-top:6px">La clé reste cachée sur le serveur : les autres peuvent utiliser l'IA mais ne la voient jamais.</p>` : "";
  return `<h2>IA photo (Gemini)</h2><div class="card">${grpBox}
    <p class="small muted">Avec une clé Gemini gratuite, tu prends ton plat en photo et l'IA donne directement les calories et les macros. La clé reste sur ce téléphone.</p>
    ${on ? `<div class="row between" style="margin-top:12px"><span class="small"><b style="color:var(--lime)">✓ Clé enregistrée</b> · ${esc(state.gkey.slice(0, 6))}…${state.gmodel ? `<br><span class="xs dim">modèle : ${esc(state.gmodel)}</span>` : ""}</span><button type="button" class="btn ghost sm" data-act="gkeydel">Retirer</button></div>
      <button type="button" class="btn ghost sm" style="margin-top:10px" data-act="gkeytest">Tester la clé</button>`
    : `<ol class="steps" style="font-size:14px"><li>Ouvre <a class="linkbtn" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> avec ton compte Google.</li><li>Touche « Create API key » (gratuit), puis copie la clé.</li><li>Colle-la ici.</li></ol>
      <div class="row" style="margin-top:10px"><input class="input" id="gkey" placeholder="AQ.… ou AIza…" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1"><button type="button" class="btn primary sm" data-act="gkeysave">Enregistrer</button></div>`}
    <p class="xs dim" style="margin-top:8px">Sans clé, l'IA marche quand même mais lit seulement le texte (nom du plat + recette).</p></div>`;
}
const canSeePhoto = () => !!(aiSample || hasAI());

/* Consignes propres à certains exercices (quand celles du groupe ne collent pas) */
Object.assign(GUIDE, {
  rowing_serviette: { s: ["Passe une serviette autour d'une poignée de porte bien fermée, une extrémité dans chaque main.", "Pieds proches de la porte, penche-toi en arrière bras tendus, corps gainé.", "Tire la poitrine vers la porte en serrant les omoplates, puis redescends lentement."], err: "Tirer avec les bras seulement ou casser le gainage au niveau des hanches." },
  tirage_elas: { s: ["Accroche l'élastique en hauteur (porte, barre), à genoux ou debout.", "Bras tendus vers le haut, épaules basses.", "Tire les coudes vers les côtes, puis remonte lentement."], err: "Hausser les épaules ou tirer avec le dos cambré." },
  tractions_neg: { s: ["Monte menton au-dessus de la barre en sautant ou avec une chaise.", "Descends le plus lentement possible (3 à 5 s) jusqu'aux bras tendus.", "Repose les pieds et recommence."], err: "Se laisser tomber au lieu de freiner la descente." },
  rowing_halt_m: { s: ["Une main et un genou sur une chaise ou un banc, dos plat.", "Haltère bras tendu sous l'épaule.", "Tire le coude vers la hanche, puis redescends en contrôlant."], err: "Tourner le buste pour tricher ou arrondir le dos." },
  sdt_1j: { s: ["Debout sur une jambe, genou légèrement fléchi.", "Penche le buste en avant, l'autre jambe part en arrière, dos plat.", "Remonte en poussant le bassin vers l'avant."], err: "Arrondir le dos ou ouvrir la hanche sur le côté." },
  goblet: { s: ["Tiens l'haltère contre la poitrine, pieds largeur d'épaules.", "Descends en poussant les fesses en arrière, coudes entre les genoux.", "Remonte en poussant dans les talons, buste droit."], err: "Laisser le dos s'arrondir ou les genoux rentrer." },
  hyperext: { s: ["Hanches calées sur le coussin, pieds bloqués.", "Descends le buste en gardant le dos plat.", "Remonte en serrant les fessiers jusqu'à l'alignement, pas plus haut."], err: "Monter trop haut en cambrant le bas du dos." },
  kickback: { s: ["Cheville attachée à la poulie basse, mains sur le support.", "Jambe légèrement fléchie, buste un peu penché en avant.", "Pousse la jambe vers l'arrière en serrant le fessier, puis reviens lentement."], err: "Cambrer le bas du dos pour aller plus haut." },
  hip_machine: { s: ["Dos calé contre le dossier, la ceinture sur les hanches.", "Pieds à plat, largeur de bassin.", "Pousse le bassin vers le haut en serrant les fessiers, pause, redescends."], err: "Pousser avec le bas du dos au lieu des fessiers." },
  elev_lat_mach: { s: ["Assis, coudes contre les coussins.", "Monte les coudes sur les côtés jusqu'à hauteur d'épaules.", "Redescends lentement."], err: "Hausser les épaules ou donner des à-coups." },
  tirage_serre: { s: ["Poignée triangle, buste légèrement penché en arrière.", "Tire la poignée vers le haut de la poitrine, coudes près du corps.", "Remonte bras tendus en contrôlant."], err: "Tirer avec les bras en arrondissant le dos." },
  face_pull: { s: ["Corde à hauteur des yeux, bras tendus devant toi.", "Tire la corde vers ton front en écartant les mains.", "Coudes hauts, pause, puis reviens lentement."], err: "Tirer trop lourd en se penchant en arrière." },
  releves_jambes: { s: ["Avant-bras sur les appuis, dos collé au dossier.", "Monte les genoux vers la poitrine en enroulant le bassin.", "Redescends lentement sans te balancer."], err: "Se balancer ou monter juste les jambes sans enrouler." },
  ab_wheel: { s: ["À genoux, mains sur la roue sous les épaules.", "Roule vers l'avant en gardant le dos légèrement rond.", "Reviens en contractant les abdos."], err: "Laisser le bas du dos se creuser en fin de mouvement." },
  gainage: { s: ["Avant-bras au sol, coudes sous les épaules.", "Corps aligné de la tête aux talons, fessiers serrés.", "Respire calmement et tiens la position."], err: "Fesses trop hautes ou bassin qui s'affaisse." },
  gainage_lat: { s: ["Sur le côté, coude sous l'épaule.", "Monte le bassin : corps aligné.", "Tiens, puis change de côté."], err: "Laisser tomber la hanche." },
  hollow: { s: ["Allongé sur le dos, bas du dos plaqué au sol.", "Décolle les épaules et les jambes tendues.", "Tiens la position en respirant."], err: "Bas du dos qui se décolle du sol." },
  releves_barre: { s: ["Suspendu à la barre, bras tendus.", "Monte les genoux vers la poitrine en enroulant le bassin.", "Redescends lentement sans balancer."], err: "Se balancer pour remonter." },
  releves_sol: { s: ["Allongé, mains sous les fesses, bas du dos au sol.", "Monte les jambes tendues à la verticale.", "Redescends lentement sans toucher le sol."], err: "Bas du dos qui se creuse." },
});
setTimeout(() => { try { if (typeof grpKey === "function" && grpKey()) grpAIFetch(true); } catch (e) {} }, 1500);
