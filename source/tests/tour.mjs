// logique du tournoi (serveur) testée seule, jour par jour
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../server/src/index.js'), 'utf8');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const code = cut('const TON_DB', 'const RX =') + cut('const RX =', 'function weekKey()');
const T = new Function(code + '; return { tourStep, tourText, dayAdd, TOUR0 };')();
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(`${c ? '✅' : '❌'} ${n}${!c && x !== undefined ? ' · ' + JSON.stringify(x) : ''}`); };
const day = n => T.dayAdd('2026-12-21', n);
let sid = 0; const log = (id, d, kg = 50, pr = 0) => ({ id: 'l' + ++sid, date: d, entries: { [id]: { dc_barre: [{ kg, reps: 10 }] } }, prs: pr ? { [id]: Array(pr).fill('dc_barre') } : {} });
const run = (people, logs, end, hm = 600) => { let st = null; for (let d = 0; d <= end; d++) st = T.tourStep(st ? JSON.parse(JSON.stringify(st)) : null, people, logs.filter(l => l.date <= day(d)), day(d), hm); return st; };
const P = n => Object.fromEntries('abcdefgh'.slice(0, n).split('').map(x => [x, { id: x, name: x.toUpperCase(), cardio: [], runs: [] }]));
for (let n = 2; n <= 8; n++) {
  const pe = P(n), ids = Object.keys(pe), logs = []; ids.forEach((x, i) => { for (let k = 0; k < n - i; k++) logs.push(log(x, day(-3 - k))); for (let w = 0; w < 3; w++) for (let k = 0; k <= i % 6; k++) logs.push(log(x, day(w * 7 + k), 50 + i)); });
  const st = run(pe, logs, 27), R = st.rounds, first = R[0].m.flatMap(m => [m.a, m.b]).filter(Boolean);
  ok(`${n} joueurs : tous dans le tableau une seule fois, un champion`, first.length === n && new Set(first).size === n && st.champ && R.length === Math.ceil(Math.log2(n)), { first, champ: st.champ, r: R.length });
  ok(`${n} joueurs : jamais un match vide, exemptés = meilleurs`, R[0].m.every(m => m.a || m.b) && R[0].m.filter(m => !m.a || !m.b).every(m => st.seeds.indexOf(m.a || m.b) < st.size - n), R[0].m);
  const tx = T.tourText(st, pe); ok(`${n} joueurs : texte propre`, !/undefined|NaN|null/.test(tx.title + tx.description), tx);
}
{ const pe = P(2), L = [log('a', day(-2)), log('b', day(-3)), log('b', day(-4)), log('a', day(1), 80), log('b', day(1), 60)]; const s = run(pe, L, 7); ok('égalité de points : le plus de tonnes passe', s.champ === 'a', s.rounds); }
{ const pe = P(2), L = [log('a', day(-2)), log('b', day(-3)), log('b', day(-4)), log('a', day(1)), log('b', day(1))]; ok('égalité parfaite : le mieux classé passe', run(pe, L, 7).champ === 'b'); }
{ const pe = P(2), L = [log('a', day(-2)), log('b', day(-3)), log('b', day(1)), log('b', day(2))]; let st = run(pe, L, 6); const early = T.tourStep(JSON.parse(JSON.stringify(st)), pe, L, day(7), 300); ok('lundi 5 h : le tour n\'est pas encore fermé', !early.champ); const L2 = L.concat(log('a', day(4)), log('a', day(5)), log('a', day(6))); const fin = T.tourStep(early, pe, L2, day(7), 545); ok('séances notées le lundi matin : comptées', fin.champ === 'a', fin.rounds);
  const late = T.tourStep(JSON.parse(JSON.stringify(fin)), pe, L2.concat(log('b', day(3)), log('b', day(4)), log('b', day(5)), log('b', day(6))), day(9), 600); ok('séance ajoutée après coup : le résultat ne change plus', late.champ === 'a'); }
{ const pe = P(4), L = []; for (const x of 'abcd') { L.push(log(x, day(-1))); } pe.a.cardio = [{ d: day(1), t: 'course', km: 30 }]; L.push(log('b', day(1), 50, 3)); L.push(log('c', day(1))); const st = run(pe, L, 7), m = st.rounds[0].m.find(m => [m.a, m.b].includes('a')); ok('cardio plafonné à 100 points', (m.a === 'a' ? m.sa : m.sb) === 100, m); const mb = st.rounds[0].m.find(m => [m.a, m.b].includes('b')); ok('100 + 3 records = 160', (mb.a === 'b' ? mb.sa : mb.sb) === 160, mb); }
{ const pe = P(2), L = [log('a', day(-1)), log('b', day(-1)), log('a', day(1)), log('b', day(29)), log('a', day(27)), log('b', day(26))]; const st = run(pe, L, 30); ok('4 semaines après : nouveau tirage, ancien champion gardé', st.n === 1 && st.start === day(28) && !st.champ && st.hist[0].champ === 'a', st); }
{ const pe = P(1), st = run(pe, [log('a', day(-1))], 3); ok('un seul joueur : on attend', st.wait === 1); }
{ const pe = P(3), L = 'abc'.split('').map(x => log(x, day(-1))); const st = run(pe, L, 8); delete pe.b; const s2 = T.tourStep(JSON.parse(JSON.stringify(st)), pe, L, day(21), 600); ok('un membre quitte le groupe : pas de plantage', !!s2.champ, s2); }
const day0 = T.tourStep(null, P(2), [], '2026-12-20', 600); ok('avant le 21 déc. : rien', day0 === null);
console.log('ERREURS', bad || 'aucune');
