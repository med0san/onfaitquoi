# On fait quoi ? : guide pour modifier l'appli

Ce dossier contient tout le code source. Avec lui, toi (ou une IA comme Claude, ChatGPT…) pouvez reprendre l'appli n'importe quand.

## Comment c'est rangé

| Où | Quoi |
|---|---|
| `index.html` (racine) | L'appli **construite** (un seul fichier). C'est ce que GitHub Pages sert sur https://med0san.github.io/onfaitquoi/. Ne pas le modifier à la main. |
| `source/src/base.html` | Le squelette : HTML, CSS et le cœur de l'appli (séance, écrans). |
| `source/src/*.js` | Les fonctions, par fichier. Les plus récents : `v63.js` (stories, chef), `v65.js`/`v66.js` (salle de jeux), `v67.js` (BeFit, récupération, rangs, vidéo du mois), `v68.js` (connexions). |
| `source/src/extra.js` | Contient le `CHANGELOG` (les nouveautés affichées dans l'appli et sur Discord). |
| `source/build.py` | Colle tout en un seul `index.html` à la racine. |
| `source/postupd.py` | Poste la dernière nouveauté dans le salon Discord #update-log. |
| `server/` | Le serveur Cloudflare (sauvegardes, tchat, défis, stories, bot Discord). Il se met à jour **tout seul** quand on pousse sur GitHub. |
| `source/android/` | Le projet de l'APK Android (une simple coquille qui ouvre le site). |
| `source/tests/` | Les tests automatiques (Playwright). Ils ont été écrits pour l'ancien poste de travail : les chemins sont à adapter. |
| `sw.js`, `version.json` | Cache hors ligne et numéro de version (mis à jour par `build.py`). |

## Faire une mise à jour de l'appli

1. Modifier les fichiers dans `source/src/`.
2. Dans `source/build.py`, monter `BUILD` de 1 (ex. 63 → 64). Ne toucher `APK` que si on publie une nouvelle APK.
3. Ajouter une entrée en haut du `CHANGELOG` dans `source/src/extra.js` :
   ```js
   { v: 64, d: "20 déc.", t: "Titre", items: ["Ce qui change"] },
   ```
4. Construire : `cd source && python3 build.py`
5. Vérifier qu'il n'y a pas d'erreur de JavaScript (optionnel mais conseillé) : ouvrir `index.html` dans Chrome et regarder la console.
6. Envoyer sur GitHub : `git add -A && git commit -m "v64" && git push`
7. 1 à 2 minutes plus tard, tout le monde a la mise à jour **automatiquement** (pas besoin de retélécharger quoi que ce soit).
8. Annoncer sur Discord : `OFQ_ADMIN=<ton jeton admin> python3 source/postupd.py`

Pour une IA : donne-lui ce fichier, le dossier `source/` et `server/`, et demande-lui de suivre ces étapes.

## Le serveur et le bot

- Hébergé sur Cloudflare (gratuit), compte « mohamedetsonordinateur ». Adresse : https://onfaitquoi.mohamedetsonordinateur.workers.dev/
- Chaque `git push` qui touche `server/` redéploie le serveur tout seul.
- Les secrets sont rangés dans Cloudflare (Workers › onfaitquoi › Paramètres › Variables et secrets), jamais dans le code : `DISCORD_TOKEN`, `TURN_KEY_ID`, `TURN_KEY_TOKEN`, `GIPHY_KEY`, clés VAPID des notifications.
- Après avoir ajouté une commande Discord dans `server/src/index.js`, il faut l'enregistrer : ouvrir
  `https://onfaitquoi.mohamedetsonordinateur.workers.dev/api/discord?step=commands&tok=<jeton admin>`

## Les connexions (santé, agenda…)

- **Santé** : chaque membre crée dans l'appli (Moi › Connexions › Santé) un lien perso du type
  `https://onfaitquoi.mohamedetsonordinateur.workers.dev/api/health/VILLEPINTE/<membre>?t=<clé>`.
  - iPhone : un raccourci de l'appli Raccourcis envoie en POST un JSON `{ "steps": 8432, "weight": 77.6, "sleep": 7.5, "rhr": 58, "kcal": 450 }`.
  - Android : l'appli HC Webhook (Health Connect) envoie son format à elle (listes `steps`, `weight`, `sleep`…) : le serveur comprend les deux.
- **Agenda** : lien iCal perso `…/api/ics/VILLEPINTE/<membre>.ics?t=<clé>` (créé dans l'appli).
- **Météo** : Open-Meteo, gratuit et sans clé.
- Google Fit est arrêté par Google ; Health Connect ne marche que dans une appli installée, d'où HC Webhook. Strava demande un abonnement développeur payant : pas branché.

## Les tests

- `source/tests/fuzz.mjs` clique sur tous les boutons de tous les écrans et liste les erreurs : à lancer après chaque gros changement.
- `source/tests/audit.mjs` vérifie que rien ne déborde de l'écran sur 3 tailles de téléphone.
- Les tests tournent avec Playwright et un serveur local (`wrangler dev`) ; les chemins sont ceux de l'ancien poste de travail, à adapter.

## Les choses de chef (sans code)

Dans l'appli : **Moi › 👑 Panneau du chef** (visible seulement par le chef du groupe) :
remettre un score de défi à zéro, régler les séances d'avant l'appli, lancer un BeFit surprise, poster une annonce avec le bot, voir qui a relié son Discord.

## Ce qu'il ne faut jamais faire

- Changer `APK = 21` ou modifier `source/android/` sans raison : ça obligerait tout le monde à réinstaller l'APK.
- Mettre un jeton, un mot de passe ou le fichier `release.jks` dans ce dépôt (il est public).
- Supprimer `server/` ou renommer le Worker Cloudflare : toutes les données du groupe sont dedans.

## L'APK (seulement si un jour c'est vraiment nécessaire)

Le fichier de signature `release.jks` et son mot de passe ne sont **pas** dans le dépôt : garde-les en privé.
Pour reconstruire : placer `release.jks` dans `source/android/`, puis
`OFQ_KS_PASS=<mot de passe> gradle assembleRelease` (Android SDK nécessaire).
Sans ce fichier, un nouvel APK ne pourrait pas remplacer l'ancien sur les téléphones.

## v89 (2 janv.) : plus simple à la salle
- `src/v89.js` : `exFold()` = carte repliée `.exd` quand toutes les séries sont cochées (`exOpen` = rouvertes, en mémoire seulement). Attention aux tests : un exercice fini n'est plus `.ex[data-i]` mais `.exd[data-i]`.
- `nextUp(i)` = prochaine série à faire ; `#timer-next` dans le minuteur ; pas de repos s'il ne reste rien. `phKg()` = charge en gris qui suit la dernière série.
- `seaLeave/seaBack` dans `go()` : position gardée quand on quitte puis retrouve Séance.
- `sessRecap()` après la séance. `goalWeightCard()` remplace le calcul « X kg par semaine » (négatif quand la date était passée) ; rythme `GOAL_RATE` = 0,5 kg/semaine ; rien sous IMC 18,5.
- Rapports de bug : `bugReport()` → `POST /api/bug/<grp>/<mid>` → kv `bugs/<grp>` (40 max, 30 jours), panneau du chef, et `/api/discord?step=bugs` (admin).
- Test : `v89.mjs`.

## v88 (1er janv.) : « Mal ou faible ? » dans chaque exercice
- `src/v88.js` : `state.ease[exId] = { t: faible|mal|max, max, until, m }` et `state.easeLog` (`mid|date|exId|type`), **locaux au téléphone**, jamais envoyés. `draft.stop[exId]` = exercice arrêté ou sauté (rangé par exercice, pas par numéro).
- `easeTgt(tgt(…), m, i, ov)` enveloppe les 3 appels de `tgt` liés à la séance (carte, anneau, case cochée) : séries, effort, reps au poids du corps. Les séries déjà faites ne sont jamais cachées.
- `suggestion()` : séances marquées ignorées (montée, plateau) ; `easeBack()` = reprise par paliers (80 %, 90 %, charge d'avant) ; séance de reprise marquée `retour`.
- Arrondi : `fitLoad` / `incLoad` / `loadStep` gardent la vraie charge notée (52,5 → 55 et plus 60). Double saut limité à 20 %.
- Test : `v88.mjs`.

## v87 (28 déc.)
- `fixGainage` (`src/v87.js`) : corrige les séances Abdos des 27 et 28 déc. où le gainage était rangé en relevés de jambes. Appliqué au lancement, à la réception et à l'enregistrement.
- Serveur : `progdiag&mid=&day=` lit le détail d'une séance (lecture seule).

## v86 (28 déc.) : après minuit
- `src/v86.js` : `lateDay()` (séance prévue hier, pas notée, de minuit à midi), `lateCard()`, `draft.late` = séance d'un jour passé qu'on note (pas de chrono, pas d'annonce « est à la salle »). `quickSheet(day)` demande le jour.
- Exercices absents de la salle : `EX[id].nogym` (roue, relevés de jambes, crunch poulie). Plus dans les séances ni proposés, gardés pour l'historique et les séances sur mesure qui les ont déjà.
- **Changer le nombre ou l'ordre des exercices d'une séance** : les séances déjà ouvertes rangent les séries par numéro. `draft.base` garde la liste d'origine et `draftFit()` (au lancement et dans `finish`) remet les séries sur le bon exercice. Sans ça, « Terminer la séance » plantait en silence (v83 → v85).
- Un bouton qui plante affiche maintenant un message (`bugToast`).
- Test : `v86.mjs` (vrais appuis, avant et après minuit).

## v85 (28 déc.) : course GPS retirée
- La v84 (course GPS, segments, direct, appli Android v23) a été retirée à la demande de Med. Le code complet reste dans l'historique Git (commit c01e362).
- Appli Android v24 = v22 + protection quand Android tue l'affichage (`onRenderProcessGone`), sans permission de localisation. Le bandeau d'installation ne s'affiche que chez ceux qui ont la v23 (`apkBanner`).
- Au lancement (`v82.js`) : arrêt d'un enregistrement resté actif, effacement des restes sur le téléphone. Serveur : les tables `run_*` sont supprimées seulement si elles sont vides.

## v83 (27 déc.)
- Abdos : crunch à la poulie remplacé par `abs_techno` (machine totale abdominale Technogym), plus de relevés de jambes ni de roue abdominale.

## v82 (24 déc.)
- `src/v82.js` : `skipped()` (séances ratées sur 7 jours), `mixBuild(sids, full)`, séance `SESSIONS.mix` recréée au lancement depuis `state.mix` par `mixRegister()`. Le log porte `cov: [sids]` : ces séances ne sont plus proposées au rattrapage.
- Un plan `{ soft: 1, s }` en 4e élément d'un item limite seulement le nombre de séries (reps, charge et conseils restent ceux du programme).
- `pushMine` : après le tout premier envoi, une synchro repart (avant, le serveur ne connaissait pas encore la clé et ne renvoyait que les prénoms).
- Les appels du chargement (`registerCustom`, `mixRegister`, garde-fou séance introuvable) sont à la fin de `v82.js`.

## v81 (22 déc.)
- **Piège** : un appel exécuté au chargement dans un fichier ne peut pas utiliser une `const` déclarée dans un fichier suivant (erreur avalée par un `try`). C'est ce qui cassait `registerCustom` au lancement depuis v75. Tout ce qui tourne au chargement et dépend des autres fichiers va à la fin du dernier fichier (`v81.js`).
- Toujours tester une **réouverture** (`page.reload()`) avec une séance sur mesure en cours (`tests/v81.mjs`).
- `homeEx`, `gymSess`, `homeAsk` : séance maison copiée depuis « Je la fais ». `homeFix` : nettoyage fait une fois.
- Serveur : `step=progdiag&mid=` (réglages de séance d'un membre, lecture seule).

## v80 (21 déc.)
- `src/v80.js` : `overtakes()` (records dépassés entre membres), `wallCard`/`rx` (réactions), `goalPlan` (objectif daté : `g.by`), `tourCard`, `shopBuild` (liste de courses), mode blessure (`state.hurt`, **local, jamais dans `myPayload`** ; `HURT` = zones et exercices déconseillés ; `hurtApply` appelé par `newDraft`), `mateOffers`, `bestHour` (courbe type + signalements), `exNoteSheet` + `m.exPics`, `coachWeek`.
- Si on ajoute un exercice : vérifier qu'il tombe dans les bonnes zones de `HURT` (par groupe ou par id).
- Écran Séance : la séance d'abord ; outils repliés (`state.toolsOpen`) ; cartes secondaires dans `under()`.
- `publish({ q: 1, to, ... })` : message pour une seule personne, jamais relayé au groupe ni à Discord.
- Serveur : `/api/rx`, `/api/tour` (tournoi de 4 semaines, `tourStep` fige chaque tour le lundi à 9 h, annonce Discord entre 9 h et 21 h par `tourCron`), `push { beat }` et `push { mate }` (notifs à une personne), aperçus admin `step=tourpreview` et `step=toursim&day=AAAA-MM-JJ`.
- Réparé : `grpApi` existait en double dans le serveur (la playlist répondait 400). La 1re s'appelle maintenant `grpInfoApi`. Avant de livrer : `grep -oE "^  (async )?[a-zA-Z_0-9]+\(" server/src/index.js | sed 's/async //' | sort | uniq -d` doit seulement afficher `fetch(`.

## v77 (20 déc.)
- Machines ajoutées dans `EX` (base.html) + gestes repris dans `ANIM` (tuto.js) + groupes `shrug`/`add` dans `GMUS` (lab.js).
- Joker : `streakWeeks` (base.html) saute 1 semaine ratée par mois (jamais 2 de suite), liste dans `streakJk[who]`.
- `allRuns(mid)` (v76.js) : runs + Cardio tapis/course + montre ; `walk` si > 10 min/km à partir du 20 déc. (avant : `slow`, compté quand même).
- `v77.js` : copie des séances des potes (`potesCS()` rempli par `registerCustom`), `c.ss` = supersets, parrainage (`m.ref`), `runStatsCard`, salle blindée (`crowdBanner`, `d.crowdSw`), `teamChallengeCard` (tonnes + km).
- Serveur : `teamWeek()` (ligne défi d'équipe du dimanche, aperçu `step=teamweek`), bilan du mois avec km et plus gros progrès. `TON_DB`/`TON_SKIP` à mettre à jour si on ajoute des exercices haltères / poids du corps.

## Séance sur mesure (v75, 19 déc.)
- `src/v75.js` + `features.js` (`customSheet`, `customCard`, `registerCustom`) : chaque séance perso garde `{ id, name, ex: [ids], p: { id: { s, r, kg } } }` dans `state.customSess`.
- Le plan d'un exercice est le 4e élément de l'item (`[id, slot, undefined, plan]`) ; `tgt(m, slot, e, planOv(d, i))` et `planSug()` l'appliquent dans la séance.
- `state.ownPlan` (date de début) : `schedSession` passe par `ownPlanSid()` et fait tourner les séances sur mesure sur les jours d'entraînement (seulement pour soi).

## Appli Android v22 : Santé Connect natif (19 déc.)
- `Health.java` lit Santé Connect directement (API du système, Android 14+) : pas et calories par jour (agrégats dédoublonnés), poids, sommeil, cardio au repos, exercices + distance. Envoi au serveur en format `{ daily: [...], exercise: [...] }` sur le lien santé perso (`/api/health/GRP/mid?t=…`).
- Envoi : à chaque ouverture de l'appli (au plus toutes les 15 min), et toutes les heures par `HealthJob` si Android donne la lecture en arrière-plan (Android 15+).
- Pont JS : `OFQ.healthStatus()` (unsupported / need / ok), `healthInfo()`, `healthConnect(url)`, `healthSync()`, `healthSettings()`, `healthStop()`. Côté page : `src/v74.js` (bouton « Connecter Santé Connect », proposition unique, écran confidentialité `__hlPrivacy`).
- `ApkInstall.java` : `OFQ.installApk(url)` télécharge et installe la nouvelle APK par PackageInstaller (une touche ; sans confirmation quand l'appli s'est installée elle-même, Android 12+).
- Pour publier une nouvelle APK : monter versionCode dans `android/app/build.gradle` et `APK` dans `build.py`, construire (`OFQ_KS_PASS=… gradle assembleRelease`), copier l'APK en `OnFaitQuoi.apk` à la racine. Le bandeau « Nouvelle appli Android » s'affiche tout seul.
