/* =================================================================
   v17 : journal des mises à jour, réglages machine, chrono de séance,
   repas fréquents, bilan de la semaine.
   ================================================================= */

/* ---------- journal des mises à jour ---------- */
const CHANGELOG = [
  { v: 89, d: "2 janv.", t: "Plus simple à la salle", items: ["✅ Un exercice fini se replie en une ligne et l'écran passe tout seul au suivant. « Modifier » pour le rouvrir", "⏱️ Pendant le repos, tu vois la série suivante et sa charge. Après la dernière série, plus de minuteur pour rien", "🏋️ Si tu changes la charge, les séries suivantes la reprennent", "↩️ Tu vas dans le tchat et tu reviens : ta séance est au même endroit", "📋 Bilan à la fin : séries, tonnes, ce qui a monté, prochaine séance", "🛟 « Machine prise ? » te prévient avant d'effacer des séries déjà notées", "🎯 Objectif de poids : date dépassée corrigée, avec une nouvelle date à un rythme sain", "🐞 Si un bouton plante, un rapport part tout seul (erreur, version, écran, rien d'autre)"] },
  { v: 88, d: "1er janv.", t: "Mal ou faible ?", items: ["🩹 Nouveau bouton dans chaque exercice : « Je suis faible », « J'ai un peu mal » ou ta charge max. La charge et les séries baissent tout de suite", "🛑 « J'arrête cet exercice » : tu le sautes, et les séries déjà faites sont gardées", "📈 Après une douleur, l'appli remonte par paliers, et une séance faible ne compte plus comme un plateau", "🏋️ Machines : plus de saut trop gros. Après 52,5 kg, l'appli propose 55 et plus 60", "🔒 Ça reste sur ton téléphone, le groupe ne le voit pas", "🎬 « La vidéo de ton mois » reste disponible la première semaine du mois d'après : celle de décembre est là"] },
  { v: 87, d: "28 déc.", t: "Records corrigés", items: ["🐛 Abdos d'hier : tes secondes de gainage étaient comptées en relevés de jambes. Elles sont remises au bon endroit, et les faux records sont retirés"] },
  { v: 86, d: "28 déc.", t: "Valider sa séance : corrigé", items: ["🐛 « Terminer la séance » ne répondait plus si ta séance Abdos était ouverte avant la mise à jour d'hier. Tes séries sont gardées et remises sur le bon exercice", "🌙 Passé minuit, ta séance du soir disparaissait et tu ne pouvais plus la valider. Elle est maintenant proposée en haut de Séance, et elle compte pour le bon jour", "☀️ Oublié de la noter hier soir ? C'est proposé jusqu'à midi", "📝 Tu peux aussi noter tes vraies séries d'un jour passé (Suivi › touche le jour), jusqu'à 7 jours en arrière", "🏋️ Roue abdominale, relevés de jambes et crunch à la poulie retirés de toutes les séances (pas à Fitness Park), remplacés par les machines à abdos"] },
  { v: 85, d: "28 déc.", t: "Course GPS retirée", items: ["↩️ La course GPS, les segments et le suivi en direct sont retirés. Pour courir, garde Strava : tes courses arrivent toujours dans l'appli par Santé Connect (Android)", "🐛 Un succès secret ne remplace plus la fenêtre que tu as ouverte"] },
  { v: 83, d: "27 déc.", t: "Abdos adaptés à Fitness Park", items: ["🏋️ Crunch à la poulie haute remplacé par la machine totale abdominale Technogym", "🚫 Relevés de jambes et roue abdominale retirés des Abdos (pas dans la salle)"] },
  { v: 82, d: "24 déc.", t: "Tout rattraper en une séance", items: ["🔁 Tu as raté plusieurs séances ? L'appli te propose de tout faire en une seule", "⚡ L'essentiel : les gros mouvements de chaque séance, avec moins de séries", "🏋️ Ou vraiment tout, sans les doublons, avec le temps que ça prend", "📅 Proposé aussi les jours de repos, et pour les séances ratées de la semaine d'avant", "✅ Une fois faite, les séances rattrapées ne te sont plus proposées", "🐛 Nouveau membre : les séances des potes s'affichent tout de suite à la première connexion"] },
  { v: 81, d: "22 déc.", t: "Séance maison par erreur", items: ["🏋️ « Je la fais » prévient quand la séance du pote est une séance maison, et te propose ta séance de salle", "🔧 Ceux qui avaient copié une séance maison par erreur retrouvent leur séance de salle", "🔧 Réparé : les séances sur mesure disparaissaient quand on rouvrait l'appli (et l'écran pouvait rester vide)", "🧑‍🏫 Le bilan de la semaine tient sur une ligne : ta séance reste en haut", "🖼️ Boutons plus lisibles avec une photo en fond d'écran"] },
  { v: 80, d: "21 déc.", t: "La grosse mise à jour", items: ["🚀 Écran Séance refait : ta séance d'abord, bouton « Commencer », outils rangés, tout le reste en dessous", "🏆 Tournoi : élimination directe, un tour par semaine, le Tournoi de Noël est lancé (Équipe › Défis)", "🥊 Un pote bat ton record ? Tu es prévenu, avec la charge à faire pour le reprendre", "💪🔥👏 Réagis aux séances des potes (Équipe)", "🩹 « J'ai mal » : dis où, l'appli remplace les exercices qui forcent dessus. Privé, reste sur ton téléphone", "🎯 Objectif de force avec une date : ta courbe, ton avance ou ton retard, et quoi viser cette semaine", "📷 Fiche machine : siège, dossier, cran et photo de ton réglage", "🕐 La meilleure heure pour aller à la salle · 🤝 « Riri fait la même séance à 18h30, moi aussi »", "🛒 Liste de courses calculée pour ta cible (Repas) · 🧑‍🏫 Bilan du coach du dimanche soir au mardi", "🔧 Réparé : photos parfois perdues (story, repas, BeFit, profil), playlist du groupe, double classement du dimanche sur Discord"] },
  { v: 79, d: "20 déc.", t: "Nouveau programme", items: ["🔁 Pour tout le monde : une séance Abdos à la place de Jambes B, donc une seule séance jambes par semaine (idée de Riri)", "🧱 Abdos : crunch machine, crunch poulie, relevés de jambes, roulette, gainage, lombaires", "👉 Tu préfères garder Jambes B ? Moi › Modifier › décoche « Une seule séance jambes »"] },
  { v: 78, d: "20 déc.", t: "Idée de Riri", items: ["🔁 Option : une séance abdos à la place de Jambes B (une seule séance jambes par semaine)", "👉 Moi › Modifier › « Une seule séance jambes », ou directement sur l'écran du jour Jambes B", "💡 Merci Riri pour l'idée !"] },
  { v: 77, d: "20 déc.", t: "10 nouveautés", items: ["📋 Copie la séance sur mesure d'un pote en 1 touche (Séance › Séances sur mesure)", "🔗 Supersérie directement dans ta séance sur mesure : « Enchaîner avec le suivant »", "🏋️ 10 machines en plus : adducteurs, fessiers, curl et triceps machine, dips assis, rowing T-bar, pull-over poulie, lombaires, crunch machine, haussements d'épaules", "🃏 Joker : une semaine ratée par mois ne casse plus ta série", "🤝 Défi d'équipe : tonnes ET km de cardio ensemble, aussi dans Équipe, résultat sur Discord le dimanche", "🤝 Parrainage : dis qui t'a fait venir, trophée Recruteur pour lui", "🏃 Course et tapis : records 5 km / 10 km et courbe d'allure (Labo)", "🚶 Au-dessus de 10 min/km c'est de la marche : nouveau trophée Marcheur", "🥵 Salle blindée : ta séance passe en version haltères / barre en 1 touche", "📊 Bilan du mois sur Discord : km de cardio et plus gros progrès en plus"] },
  { v: 76, d: "20 déc.", t: "Trophées de course", items: ["🏃 Les courses notées dans « Cardio » (tapis, course dehors) comptent maintenant pour 10 bornes, Semi-marathon et Marathonien", "⌚ Pareil pour les courses reçues de ta montre / Santé Connect", "🏅 Le trophée s'affiche à l'ouverture de l'appli si tu l'as déjà gagné"] },
  { v: 75, d: "19 déc.", t: "Séance sur mesure", items: ["🛠️ Tu ne veux pas suivre le programme ? Crée ta séance : coche tes machines, mets tes séries × reps (et ta charge si tu veux)", "🔎 Filtres Machines, Pecs, Dos, Épaules, Bras, Jambes, Abdos + recherche", "↕️ Change l'ordre, retire un exercice, modifie quand tu veux", "📅 Option : ton planning suit tes séances sur mesure au lieu du programme", "👉 Séance › « Faire une autre séance » › Créer ma séance sur mesure (ou en bas de l'écran Séance)"] },
  { v: 74, d: "19 déc.", t: "Nouvelle appli Android : tes pas tout seuls", items: ["📲 Nouvelle appli Android (v22) : installe-la par-dessus avec le bandeau, rien n'est perdu", "⚡ Santé Connect en 1 touche : pas, poids, sommeil, cardio et tes courses (Strava, Google Fit, Samsung Health, montre) arrivent tout seuls, sans autre appli à installer", "🔄 Envoi à chaque ouverture de l'appli, et toutes les heures si ton téléphone l'autorise", "📲 Les prochaines versions de l'appli Android s'installent en une touche, sans passer par Chrome"] },
  { v: 73, d: "19 déc.", t: "Santé plus réactive", items: ["❤️ La carte Santé se met à jour dès que tu reviens dans l'appli après une synchro (HC Webhook ou raccourci iPhone)"] },
  { v: 72, d: "19 déc.", t: "Stories réparées", items: ["🐛 Les photos des stories, du BeFit et des preuves de défi ne s'envoyaient pas (on voyait un écran noir) : c'est réparé, repostez vos stories", "🏃 Tes courses Strava, Google Fit ou de ta montre apparaissent dans la carte Santé (via Santé Connect, sans abonnement Strava)", "Guide Android plus clair pour Google Fit, Samsung Health et Strava"] },
  { v: 71, d: "19 déc.", t: "Rappels de séance", items: ["⏰ Quand tu prévois ta séance dans « Qui va à la salle ? », tu reçois un rappel 45 min avant, et tes potes sont prévenus que tu y vas", "📅 Bouton pour mettre ta séance prévue dans ton agenda, avec une alerte 30 min avant"] },
  { v: 70, d: "19 déc.", t: "Objectif de pas", items: ["🎯 Objectif de pas par jour dans la carte Santé, avec ta série de jours réussis 🔥", "Sur Discord : /connexions explique comment brancher santé, agenda et montre", "💓 Le badge du cardio ne cache plus les fenêtres", "📋 Copier un lien marche sur tous les téléphones"] },
  { v: 69, d: "19 déc.", t: "Corrections et petits plus", items: ["🐛 Le bouton 🎲 Surprise remarche (il ne faisait plus rien depuis 2 versions)", "💓 Pendant le repos, avec une ceinture cardio : l'appli te dit quand tu as récupéré ✅", "📊 Ma semaine affiche aussi tes pas et ton sommeil si ta santé est branchée", "📥 Import depuis Fitbod en plus de Hevy et Strong", "Météo et santé : message clair si le réseau ne répond pas"] },
  { v: 68, d: "19 déc.", t: "Les connexions 🔌", items: ["❤️ Santé : tes pas, ton poids, ton sommeil et ton cardio arrivent tout seuls depuis Apple Santé (iPhone, Apple Watch, avec l'appli Raccourcis) ou Health Connect (Android : Samsung Health, Google Fit, Fitbit, Garmin…). Ton poids se met à jour seul dans Suivi", "👟 Les pas de la semaine du groupe (pour ceux qui veulent les montrer) + /pas sur Discord", "📅 Ton agenda Google, iPhone ou Outlook : tes séances, qui va à la salle, la fin des défis et les anniversaires, mis à jour tout seuls", "💓 Ceinture ou montre cardio en Bluetooth (Android) : tes battements en direct pendant la séance et tes zones", "📥 Importe ton historique Hevy ou Strong, 📤 exporte tes séances pour Excel ou Google Sheets", "📲 Partage ta story de séance et ta vidéo du mois direct sur Insta, Snap ou WhatsApp", "🌦️ La météo pour le street et le footing (Séance) + /meteo sur Discord", "🤖 Compteur de reps : touche l'écran avec le nez pour les pompes, ou laisse les capteurs compter tes squats", "👑 Le chef peut lancer un BeFit surprise", "🧹 Équipe et Moi rangés en sections qu'on peut replier, récupération plus compacte, heures du bot justes même en été, stories visibles seulement par le groupe"] },
  { v: 67, d: "18 déc.", t: "Les idées des meilleures applis", items: ["📸 BeFit : chaque jour à une heure surprise, tout le monde reçoit une notif et a 5 minutes pour poster sa photo, sans filtre (comme BeReal)", "🔋 Récupération muscle par muscle en % (comme Fitbod) + bouton ⚡ Séance sur mes muscles frais", "🏅 Rangs de force de Fer à 👑 Légende sur le développé couché, le squat, le soulevé de terre, les tractions et les pompes, avec le classement du groupe", "🎬 La vidéo animée de ton mois, faite dans ton téléphone : à poster en story ou à télécharger"] },
  { v: 66, d: "18 déc.", t: "Tournoi de jeux et story de séance", items: ["🏋️ Flappy Haltère et 🧱 Casse-briques : 2 nouveaux jeux (16 en tout)", "🏆 Jeu de la semaine : un jeu imposé chaque semaine, classement dans Équipe, le bot annonce le champion dimanche soir", "📸 Ta séance en story : une belle image de ta séance du jour, faite toute seule, à partager au groupe", "🔊 Petits sons dans les jeux (bouton 🔇 pour couper)", "🏅 5 nouveaux trophées : Gamer, Accro à la roue, Souple, Star, Champion de la semaine"] },
  { v: 65, d: "18 déc.", t: "La salle de jeux 🕹️", items: ["🕹️ 12 nouveaux jeux pour le repos : 2048, Snake, Memory, Cible, Calcul des disques, Stop à 5 s, Simon, Pierre-feuille-ciseaux, Exo mélangé, Qui a fait ce record ?, Plus ou moins, Vrai ou faux (Séance › 🕹️ Jeux ou le 🎮 du minuteur)", "🏆 Records des jeux visibles par tout le groupe, et un bouton pour défier les potes dans le tchat", "🎲 Séance surprise : 5 exercices tirés au sort", "🧘 Étirements guidés avec minuteur après la séance", "🎡 Roue du jour : un mini-défi par jour (Moi)", "📊 Ma semaine comparée à la semaine dernière (Moi)", "🐘 Combien tu as soulevé au total, en éléphants (Moi)", "💡 Un conseil par jour dans Séance", "Sur Discord : /jeux, /1rm, /pfc, /boule, /blague, /auhasard"] },
  { v: 64, d: "18 déc.", t: "Panneau du chef", items: ["👑 Le chef a son panneau dans Moi : remettre un score de défi à zéro, régler les séances d'avant l'appli, poster une annonce Discord, voir qui a relié son compte", "Le code de l'appli est sauvegardé avec un guide pour la faire évoluer"] },
  { v: 63, d: "18 déc.", t: "Stories, anti-triche et débutants", items: ["📸 Stories : poste une photo ou une vidéo pour 24 h (en haut de Équipe), les potes réagissent 💪🔥", "🛡️ Défis : 100 max d'un coup, au-delà de 50 un pote doit valider ✅, historique de qui a ajouté quoi, et ajout avec une vidéo en preuve 🎥", "🖼️ Bannière : nouveau bouton ↕️ Cadrer (marche aussi avec les GIF)", "🐣 Programme débutant : 4 semaines guidées, en salle ou sans salle (Séance)", "🏋️ Salle contre 🌳 Sans salle : le camp qui fait le plus de séances par personne", "🏁 Les saisons durent maintenant un mois du calendrier, 👑 au champion du mois", "😴 Alerte repos si tu as travaillé les mêmes muscles hier", "📍 Arrivée automatique : enregistre ta salle une fois, l'appli voit toute seule quand tu y es (idée d'IPPO)", "Sur Discord : /duel @pote, /seance-du-jour, /defi-ajoute, le classement du dimanche soir et un message de bienvenue à chaque nouveau"] },
  { v: 62, d: "17 déc.", t: "Défis à la main", items: ["Les défis ne se remplissent plus tout seuls avec tes séances : chacun ajoute ses tractions, pompes… avec le bouton +"] },
  { v: 61, d: "17 déc.", t: "Relie ton Discord", items: ["Une fenêtre te propose de relier ton compte Discord si ce n'est pas fait (rôles automatiques, /fait, /ajoute…)", "Sur Discord : /android et /iphone donnent le lien de l'appli avec le tuto d'installation"] },
  { v: 60, d: "16 déc.", t: "16 nouveautés", items: ["🏟️ Affluence : dis en 1 tap si la salle est vide ou blindée, l'appli apprend les créneaux calmes (Équipe)", "🔧 Machines en panne : signale-les, le groupe le voit avant d'y aller", "📝 Réglages des potes : dans ＋ Réglage machine, tu vois aussi ceux des autres", "📸 Photo du jour : le mur du groupe façon BeReal", "📊 Bilan du mois, 📈 courbe de force et ⚠️ alerte plateau (Suivi et Séance)", "↔️ Avant / après : compare 2 photos avec un curseur (privé)", "🎖️ Badges d'équipe à débloquer ensemble", "🎂 Anniversaires (à remplir dans Moi)", "📜 Mur des légendes : appui long sur un message › ⭐ Légende", "🏅 Vote du MVP de la semaine (dimanche et lundi)", "Discord : rôles par niveau, rôle 🏋️ À la salle, récap du mois le 1er, et « Qui va à la salle ce soir ? » à 17 h"] },
  { v: 59, d: "16 déc.", t: "Séances d'avant l'appli : partout dans 2026", items: ["Elles comptent aussi dans Suivi › Jours (total de l'année), le Wrapped 2026, /compare et /classement année sur Discord"] },
  { v: 58, d: "16 déc.", t: "Les séances d'avant l'appli comptent", items: ["Vos passages à la salle d'avant l'appli (d'après Fitness Park) sont ajoutés à vos totaux : séances, niveau, trophées, stats du groupe et /profil sur Discord", "Vos séances notées dans l'appli ne changent pas"] },
  { v: 57, d: "16 déc.", t: "Fini les notifs « 3 »", items: ["Corrigé : quand quelqu'un validait une série en direct, une notif « 3 » partait sur les téléphones et sur Discord"] },
  { v: 56, d: "16 déc.", t: "Défi : fini le double comptage", items: ["Les tractions (même assistées), pompes, squats… notées en séance comptent déjà toutes seules : si tu ajoutes à la main juste après, l'appli te demande si c'est en plus", "Nouveau bouton ✎ Corriger pour remettre ton vrai total"] },
  { v: 55, d: "16 déc.", t: "Connexion avec Discord", items: ["🎮 Moi › Discord › Connecter : relie ton compte Discord, le bot te donne le rôle « On fait quoi » tout seul"] },
  { v: 54, d: "16 déc.", t: "Mises à jour invisibles", items: ["Plus de bannière « mettre à jour » : l'appli se met à jour toute seule dès que tu ne fais rien", "Barre d'onglets bien répartie sur toute la largeur", "Les nouveautés sont postées dans le salon Discord #update-log"] },
  { v: 52, d: "16 déc.", t: "Tout le monde note ses séances", items: ["✅ « J'ai fait ma séance » : une séance en 1 tap, sans noter les séries", "👋 En partant de la salle, l'appli propose d'enregistrer ta séance", "📍 « J'y suis » prévient aussi dans le tchat", "Première séance guidée pour les nouveaux, avec le doigt des tutos", "😴 Relance un pote qui n'est pas venu depuis 7 jours (Équipe)", "🏆 Jusqu'à 3 défis par semaine : chacun fait celui qu'il veut", "🔥 Flamme du groupe : elle grandit tant qu'au moins 3 personnes vont à la salle chaque semaine", "🔗 Aperçu des liens TikTok, YouTube et autres dans le tchat", "🏖️ Mode vacances (Moi) : ta série est en pause", "🎮 Mini-jeux pendant le repos (bouton dans le minuteur)", "👑 Records de la salle : tout le monde est prévenu quand un record tombe", "📊 « Qui est chaud ce soir ? » devient un sondage en 1 tap", "Course/marathon, sorties et covoiturage sont cachés (ils peuvent revenir)"] },
  { v: 51, d: "16 déc.", t: "Interface rangée + sécurité", items: ["Équipe rangée en 3 parties : Maintenant, Défis, Le groupe", "Barre d'outils de Séance en grille régulière (+ 🧠 Programme)", "Planning de la semaine en une ligne de 7 jours", "🤝 Défi « tous ensemble » : on additionne les scores de tout le monde, une seule barre", "Les tractions, pompes, squats, dips et gainage notés en séance comptent tout seuls pour le défi", "Bannière : tu peux maintenant la cadrer et zoomer", "Sécurité : ton code et le tchat de l'équipe ne sont plus lisibles depuis l'extérieur, et un code deviné trop de fois bloque le profil 15 min", "Petites corrections : protéines en double dans Repas, un « } » qui traînait dans Compte, l'en-tête des conversations"] },
  { v: 49, d: "15 déc.", t: "17 nouveautés", items: ["🎁 Ton Wrapped 2026 (Équipe ou Moi) : ton année en écrans, à partager en story", "🎄 Calendrier de l'avent : un défi par jour jusqu'au 24, badge Lutin d'acier à 20 cases", "🎯 Résolutions 2027 dans Moi, avec la date estimée pour y arriver", "🔮 Pronostics : qui fera le plus de séances (des points, pas d'argent)", "🗣️ Coach vocal dans Séance : il annonce tes séries et tes repos", "🔴 Séance en direct : les potes voient où tu en es et t'envoient des 💪", "📋 Fais la séance d'un pote en un tap (Équipe)", "🫀 Carte des muscles de la semaine (Suivi › Jours)", "🔊 Salon vocal permanent (Tchat et Équipe)", "📅 Qui va à la salle ? Le planning de la semaine", "Aa Transcrire les vocaux avec l'IA", "🏆 Records en direct avec animation", "📷 Scanner les produits (Suivi › Repas)", "🥚 Jauge de protéines + rappel à 20 h 30", "🧠 Programme IA sur 8 semaines (Moi)", "📸 Juge ma technique (Séance)", "🗺️ Carte des potes : partage ta position si tu veux, et coupe quand tu veux"] },
  { v: 48, d: "15 déc.", t: "Fini les APK à télécharger", items: ["Plus aucune nouvelle APK à installer : toutes les nouveautés arrivent toutes seules dans l'appli que tu as déjà", "Si ta caméra n'est pas dispo, l'appel vidéo passe en vocal au lieu d'échouer"] },
  { v: 47, d: "15 déc.", t: "Appels vocaux et vidéo", items: ["📞 et 🎥 en haut de chaque conversation : appel à deux en privé, ou appel de groupe dans le tchat de l'équipe (jusqu'à 6)", "Aussi depuis la carte de profil d'un pote : 📞 Appeler / 🎥 Vidéo", "Si l'appli est fermée, ton téléphone reçoit une notif « Med t'appelle » : touche-la pour décrocher", "Pendant l'appel : couper le micro, couper ou retourner la caméra"] },
  { v: 46, d: "15 déc.", t: "Tutos animés, street et synchro plus sûre", items: ["Nouveau bouton 🏙️ Street dans Séance : 8 séances au poids du corps (full body, haut, bas, HIIT) pour aller au parc ensemble", "Sur Discord, /code donne le code du groupe", "Tutos animés : dans ❓ Aide, touche ▶ Me montrer, un doigt te montre où appuyer dans l'appli", "Deux téléphones sur le même profil : les séances, repas et pesées se fusionnent au lieu de s'écraser", "Nouveau profil : le groupe de la salle est choisi par défaut, et un rappel évite de créer un 2e profil par erreur"] },
  { v: 44, d: "15 déc.", t: "IA pour tout le groupe + fiches corrigées", items: ["Le chef peut partager sa clé Gemini : toute l'équipe a l'IA (photo des plats, coach), sans voir la clé", "Fiches d'exercices corrigées : rowing à la serviette, tirage élastique, goblet squat, kickback, gainage… ont maintenant leurs vraies consignes", "Les remplaçants proposés respectent le matériel (plus de tractions proposées pour un exercice maison)"] },
  { v: 43, d: "15 déc.", t: "Encore plus", items: [
    "🤖 Avis du coach IA à la fin de ta séance : ce qui était bien, où monter la charge, quoi surveiller.",
    "🔗 Superséries : relie deux exercices, pas de repos entre les deux.",
    "🧘 Semaine de décharge proposée quand tu stagnes, 🏟️ « Salle blindée » remplace les machines par des haltères, 🏠 séances maison sans matériel.",
    "🏁 Saisons de 4 semaines avec un champion 👑, ⚔️ rival de la semaine, 🤫 10 succès secrets à découvrir.",
    "📅 Sorties du groupe (match, resto…) avec qui vient et rappel la veille, 🖼️ galerie des photos et vidéos du tchat."] },
  { v: 42, d: "15 déc.", t: "Nouvelle appli, mieux rangée", items: [
    "🧭 5 onglets : Séance · Équipe · Tchat · Suivi (Jours, Labo, Repas, Poids) · Moi.",
    "👥 Équipe : qui est à la salle, dispo, covoiturage 🚗, défi, récap, niveaux ⭐, classement, fil, 🏅 records de la salle, 🎧 playlist du groupe.",
    "⭐ Niveaux et XP : chaque séance, record et cardio fait monter ton niveau, de Débutant à GOAT 🐐.",
    "📈 Max estimé (1RM) avec les charges à 50-95 %, ▶ échauffement guidé, ⏱️ repos réglable par exercice, 🧩 séances perso, 🏃 cardio.",
    "🔁 Séance ratée ? L'appli propose de la rattraper le lendemain.",
    "📉 Courbes de progression sur la carte de profil.",
    "📸 Photos de progression (privées) dans Suivi › Poids, ⏰ rappels perso (créatine, eau…), 📸 story de la semaine à partager.",
    "⏰ Sondage « À quelle heure ? » dans le tchat (＋) : le bot Discord annonce l'heure gagnante. Rappel du défi le vendredi.",
    "📱 Android : nouvelle appli (20) avec un widget pour l'écran d'accueil."] },
  { v: 41, d: "15 déc.", t: "Règle du groupe", items: [
    "👻 Le chef peut désactiver le mode invisible pour tout le groupe (Profils › Ton groupe). Tout le monde est prévenu dans le tchat.",
    "🔄 Les mises à jour importantes s'installent maintenant tout de suite, sans attendre."] },
  { v: 40, d: "14 déc.", t: "Bouton QR corrigé", items: [
    "🎫 « Mon QR » ouvre bien l'appli Fitness Park (au lieu d'une page « Élément introuvable »).",
    "📲 Android : nouvelle appli (19) à installer une fois, elle retrouve Fitness Park même si son nom change."] },
  { v: 39, d: "14 déc.", t: "Ensemble", items: [
    "🟢 Dispo ce soir ? Choisis 🟢 Dispo, 🟡 Peut-être ou 🔴 Pas ce soir dans la carte À la salle : ça s'affiche dans le tchat, sur ta carte de profil et dans /salle sur Discord.",
    "🤝 Séance en duo : invite un pote (carte À la salle › Duo, ou depuis sa carte de profil). Vous voyez les séries de l'autre en direct.",
    "📊 Récap du dimanche soir : classement de la semaine et résultat du défi, sur Discord et dans l'appli.",
    "💬 Les réactions posées sur Discord sous les infos du bot s'affichent dans le fil de l'appli."] },
  { v: 38, d: "14 déc.", t: "Profils façon Discord", items: [
    "🪪 Touche la photo de quelqu'un (tchat, À la salle, défi, Vu par…) : sa carte de profil s'ouvre, comme sur Discord.",
    "🏅 Bannière, petite bulle, pseudo, « À propos de moi », badges (tes trophées + 👑 chef, 🔥 série, 🏆 défi), activité EN DIRECT quand il est à la salle, stats.",
    "✏️ Personnalise la tienne : Profils › « Voir ma carte de profil » › Modifier (bannière en couleur, en image ou en GIF)."] },
  { v: 37, d: "14 déc.", t: "Photos de profil", items: [
    "📷 Mets ta photo de profil : Profils › ton profil › « Ajouter une photo ». Fais glisser et zoome pour bien te cadrer. Merci IPPO pour l'idée !",
    "👀 Elle s'affiche partout : tchat, liste des conversations, Vu par, À la salle, défi, classement."] },
  { v: 36, d: "14 déc.", t: "Corrections tchat", items: [
    "⬆️ Les boutons pour remonter ou descendre n'apparaissent plus que quand tu fais défiler (↑ en remontant, ↓ en redescendant), puis disparaissent.",
    "🎤 Le micro revient bien après avoir envoyé un message. Sur Android, installe la nouvelle appli pour pouvoir enregistrer."] },
  { v: 35, d: "14 déc.", t: "Outils de salle", items: [
    "📍 Qui est à la salle ? Touche « Je suis à la salle » dans Séance : tout le monde voit qui y est, avec l'heure.",
    "🎫 Bouton « Mon QR » : ouvre directement l'appli Fitness Park pour passer l'entrée.",
    "⏱️ Chrono pour le gainage (décompte 3-2-1, bip à l'objectif, le temps s'inscrit dans la série) et minuteur libre.",
    "🏋️ Calcul des disques : tape 100 kg, l'appli dit quoi mettre de chaque côté.",
    "🏆 Défi de la semaine : 300 pompes, 100 tractions… chacun ajoute ses reps, classement en direct.",
    "🎤 Messages vocaux dans le tchat, 📌 messages épinglés, 🎬 vidéos jusqu'à 200 Mo.",
    "📲 Android : nouvelle appli à installer (micro pour les vocaux, ouverture directe de Fitness Park)."] },
  { v: 34, d: "14 déc.", t: "Nouveau tchat", items: [
    "💬 Le tchat s'ouvre sur la liste de tes conversations, comme Discord : le groupe et chaque pote, avec le dernier message, l'heure et les non-lus.",
    "🔎 Recherche un pote en haut de la liste, touche une conversation pour l'ouvrir, et la flèche ‹ pour revenir.",
    "✍️ « Riri écrit… » s'affiche directement dans la liste."] },
  { v: 33, d: "14 déc.", t: "Vu par + Aide", items: [
    "👁️ Vu par : sous les messages, les petites pastilles montrent jusqu'où chaque pote a lu. Touche-les (ou un message › 👁️ Vu par) pour voir qui a vu et qui n'a pas encore vu.",
    "🔒 En privé, « Vu » s'affiche sous ton message quand ton pote l'a lu.",
    "❓ Aide : bouton ❓ en haut de l'appli. Tape un mot (« fond d'écran », « notif », « sondage »…) et l'appli te montre comment faire, avec un bouton pour y aller."] },
  { v: 32, d: "14 déc.", t: "Fonds d'écran et notifs", items: [
    "🖼️ Mets ta propre photo en fond d'écran : Profil › Thème › Mon fond d'écran (assombrir et flou réglables). Merci Med, IPPO et Ilyes pour l'idée !",
    "🔔 Les notifs iPhone contiennent maintenant directement le message : plus fiables, même quand le réseau est lent.",
    "🔁 Si tu ne reçois rien : 🔔 › « M'envoyer une notif test »."] },
  { v: 31, d: "14 déc.", t: "Nouveau serveur", items: [
    "⚡ Le tchat, les photos et les sauvegardes passent sur un nouveau serveur gratuit, sans limite de mises à jour.",
    "🔔 Si tu ne reçois plus les notifs, ouvre 🔔 et touche « M'envoyer une notif test » (ou réactive-les une fois).",
    "🔑 Si l'appli te redemande ton code à 4 chiffres, entre-le une fois : c'est normal."] },
  { v: 30, d: "13 déc.", t: "Nouvelle adresse", items: [
    "🏠 L'appli déménage sur med0san.github.io/onfaitquoi : gratuite pour de bon, sans limite de mises à jour.",
    "📱 iPhone : supprime l'ancienne icône et ajoute la nouvelle adresse à l'écran d'accueil (tes données reviennent avec ton code).",
    "📲 Android : nouvelle appli à installer une fois, ensuite elle se met à jour depuis la nouvelle adresse."] },
  { v: 29, d: "13 déc.", t: "Notifs iPhone réparées", items: [
    "📱 iPhone : chaque nouveau message sonne de nouveau (avant, après la première notif, les suivantes arrivaient en silence dans le centre de notifications).",
    "📲 Bouton 🔔 du tchat › « M'envoyer une notif test » : vérifie en 2 secondes que ton téléphone reçoit bien les messages, et le réinscrit si besoin.",
    "🔄 Les téléphones qui n'étaient plus inscrits aux notifs se réinscrivent tout seuls."] },
  { v: 28, d: "13 déc.", t: "Mises à jour toutes seules + remonter en haut", items: [
    "🔄 L'appli vérifie les nouveautés à chaque ouverture (et toutes les 5 min), plus toutes les 20 min seulement.",
    "⚡ Une nouvelle version s'installe toute seule dès que tu quittes l'appli : plus besoin de toucher « Mettre à jour ».",
    "📲 Quand il y a une nouvelle appli Android, la bannière « Télécharger » apparaît aussi directement.",
    "⏫ Tchat : boutons pour remonter tout en haut (membres, idées, 🔔) et redescendre tout en bas d'un seul geste."] },
  { v: 26, d: "13 déc.", t: "Tchat comme Discord", items: [
    "🔕 Comme Discord : une seule notif par conversation qui se remplit (« 💬 Fitness Park · 5 messages ») et se met à jour sans resonner. Elle disparaît quand tu ouvres l'appli.",
    "🌙 Ne pas déranger : bouton 🔔 en haut du tchat › 1 h, 3 h, 8 h, jusqu'à demain, heures calmes la nuit, ou « mentions et privés seulement ».",
    "😀 Réactions : touche un message et choisis un émoji (ou le tien). Touche une réaction pour l'ajouter ou l'enlever.",
    "🎨 Émojis du groupe : bouton 😀 › ＋ pour créer un émoji à partir d'une photo (50 max). Utilise-le avec :nom: (suggestions dès que tu tapes « : »).",
    "🖼️ Autocollants : bouton 😀 › Autocollants › Créer (30 max), puis touche-le pour l'envoyer en grand.",
    "↩️ Glisse un message vers la gauche pour y répondre, comme sur Discord.",
    "✏️ Modifier : touche ton message › Modifier. Il affiche « modifié » chez tout le monde.",
    "⌨️ « Riri est en train d'écrire… » s'affiche au-dessus de la zone d'écriture.",
    "💡 Boîte à idées : bouton 💡 en haut du tchat. Propose une idée et soutiens celles des autres (▲). Med les classe : Prévue, Faite…",
    "🎨 Thèmes : Profils › Thème. 8 couleurs (citron, bleu, violet, rose…) et 4 fonds (noir, nuit, AMOLED, prune).",
    "🧍 Labo : la carte des muscles est maintenant une vraie silhouette, avec les vrais muscles (abdos, dorsaux, quadris…).",
    "🐛 Corrigé : la case @ qui restait bloquée, la barre vide au-dessus des boutons, les derniers messages cachés derrière la zone d'écriture, et le bouton + tout blanc.",
    "📲 Android : nouvelle appli à installer une fois pour regrouper les notifs. Les réglages (Ne pas déranger…) passent ensuite sans réinstaller."] },
  { v: 25, d: "13 déc.", t: "Tchat complet", items: [
    "📣 Mentions : tape @ pour choisir un pote, ou @everyone pour tout le monde. La personne reçoit une notif spéciale et le message est surligné chez elle.",
    "↩️ Répondre : touche un message › Répondre. La réponse affiche le message d'origine (touche-le pour y remonter).",
    "🔒 Messages privés : en haut du tchat, choisis un pote. Seuls vous deux pouvez lire ; la notif ne montre pas le contenu.",
    "📊 Sondages : bouton ＋ › Sondage, un ou plusieurs choix, on voit qui a voté quoi.",
    "🎞️ GIF : bouton ＋ › GIF (recherche à activer une fois par Med) ou GIF de ta galerie, qui reste animé.",
    "🗑️ Supprimer ses propres messages pour tout le monde.",
    "🔧 Corrigé : une vidéo envoyée s'affichait cassée chez l'expéditeur après avoir rouvert l'appli.",
    "📲 Android : dernière appli à installer pour longtemps : les prochaines nouveautés arrivent toutes seules (notifs, onglet ouvert au toucher, etc.)."] },
  { v: 24, d: "13 déc.", t: "Appareil photo dans le tchat", items: [
    "📸 Le bouton appareil photo du tchat propose : prendre une photo, filmer une vidéo, ou choisir dans la galerie.",
    "📲 Android : nouvelle appli (bandeau en haut) pour ouvrir l'appareil photo directement depuis l'appli. Les photos prises sont aussi gardées dans ta galerie (dossier « On fait quoi »)."] },
  { v: 23, d: "13 déc.", t: "Notifs instantanées + photos et vidéos", items: [
    "⚡ Android : la nouvelle appli reste connectée au groupe, chaque message arrive à la seconde (plus d'attente). Une petite notification discrète « Tchat en direct » le signale.",
    "🔋 Pour que ça marche même téléphone en veille, le tchat te propose d'autoriser l'appli dans le réglage batterie.",
    "📷 Envoie des photos dans le tchat (compressées automatiquement), touche une photo pour l'agrandir.",
    "🎬 Envoie des vidéos (jusqu'à 80 Mo), lisibles directement dans le tchat.",
    "🔔 iPhone : notification instantanée à chaque message (déjà depuis la v22)."] },
  { v: 22, d: "13 déc.", t: "Notifications du tchat 🔔", items: [
    "🔔 iPhone : notification dès qu'un pote écrit, même appli fermée (envoyée par notre serveur). Ouvre l'appli une fois pour que l'abonnement se refasse tout seul.",
    "📲 Android : nouvelle appli à installer une fois (bandeau en haut) : les messages arrivent en ~2 min au lieu de 15.",
    "👉 Toucher la notification ouvre directement le tchat.",
    "🔕 Si les notifications ne sont pas activées, le tchat te propose de les activer."] },
  { v: 21, d: "13 déc.", t: "Passione", items: ["🏷️ L'appli s'appelle maintenant « On fait quoi ? · Passione » (aperçu des liens, onglet du navigateur)."] },
  { v: 20, d: "13 déc.", t: "Tchat de l'équipe 💬", items: [
    "💬 Nouvel onglet Tchat : discute avec tout ton groupe, en direct.",
    "⚡ Messages rapides en un toucher : « J'arrive à la salle », « Qui est chaud ce soir ? », 💪, 🔥…",
    "🔔 Notification quand un pote écrit (avec le petit chiffre rouge sur l'onglet).",
    "🔒 Personne ne peut écrire à ta place : chaque message est vérifié avec ton code.",
    "🗂️ Les messages restent 45 jours, et un nouveau téléphone retrouve tout l'historique."] },
  { v: 19, d: "13 déc.", t: "Classement et pesée", items: [
    "🏆 Classement de la semaine dans Jours (vue Équipe) : régularité d'abord, puis records, puis tonnage. Remis à zéro chaque lundi.",
    "⚖️ Pesée rapide : si tu ne t'es pas pesé depuis 7 jours, une petite carte te le propose en haut de Séance (bouton « Plus tard » pour la cacher).",
    "⚡ Ajout rapide dans Repas : tape juste les kcal et les protéines quand tu les connais déjà.",
    "🤝 « Duel à poids égal » (Labo) compare maintenant tout le groupe, pas seulement Med, Ilyes et Riri."] },
  { v: 18, d: "13 déc.", t: "Correctif", items: ["🔧 Avec beaucoup de membres, la barre des prénoms (Jours, Labo) décalait toute la page : elle défile maintenant toute seule, sans bouger l'écran."] },
  { v: 17, d: "13 déc.", t: "Pendant ta séance", items: [
    "📜 Ce journal des mises à jour : il s'ouvre tout seul après chaque nouvelle version (et dans Profils › Compte).",
    "📝 Réglages machine : note la hauteur du siège, le cran de la poulie… sous chaque exercice. L'appli te les remontre à chaque séance.",
    "⏱️ Chrono de séance : le temps passé depuis ta première série s'affiche en haut, et la durée est gardée dans l'historique.",
    "🍽️ Repas fréquents : tes plats habituels en un seul toucher dans Repas, avec ce qu'il te restera après.",
    "📊 Bilan de la semaine dans Jours : séances, tonnage, records, calories moyennes et poids, comparés à la semaine d'avant.",
    "🔧 Corrigé : l'écran Séance plantait quand deux jours de repos se suivaient (profils sans salle)."] },
  { v: 16, d: "13 déc.", t: "Remplacement perso", items: ["« Machine prise ? » ne change plus l'exercice chez les potes, seulement chez toi."] },
  { v: 15, d: "11 déc.", t: "Clés Gemini « AQ. »", items: ["Les nouvelles clés Google (AQ.…) sont acceptées.", "L'appli choisit toute seule un modèle Gemini disponible pour ta clé."] },
  { v: 14, d: "11 déc.", t: "Plafond de calories", items: ["Med : 1 700 kcal max, cible 1 650.", "Chacun peut se fixer un plafond dans Profils › Modifier."] },
  { v: 13, d: "11 déc.", t: "Sauvegarde réparée", items: ["Nouvelle sauvegarde en ligne sur notre propre serveur (l'ancien service était mort).", "Un nouveau téléphone récupère tout l'historique de l'équipe."] },
  { v: 12, d: "11 déc.", t: "Codes et groupes", items: ["Code à 4 chiffres pour chaque profil.", "Med est le leader de Fitness Park : il accepte les nouveaux.", "Chacun ne note que ses propres séances.", "Mêmes exercices pour Med, Ilyes et Riri."] },
  { v: 11, d: "11 déc.", t: "Mises à jour automatiques", items: ["Plus besoin de retélécharger l'APK : l'appli se met à jour toute seule."] },
  { v: 9, d: "11 déc.", t: "Version sans salle", items: ["Création de profil, programmes street / maison selon ton matériel.", "Groupes séparés avec code.", "Analyse des repas en photo avec Gemini."] },
];
function changelogSheet(onlyNew) {
  const from = onlyNew ? (state.seenBuild || 0) : 0;
  const list = CHANGELOG.filter(c => c.v > from);
  return `<p class="eyebrow">Nouveautés</p><h3 id="sheet-h" style="font-size:26px;margin-top:4px">${onlyNew ? "Mise à jour installée ✨" : "Journal des mises à jour"}</h3>
    <div class="clog">${(list.length ? list : CHANGELOG).map((c, i) => `<section class="${i === 0 ? "first" : ""}"><p class="clog-h"><b>Version ${c.v}</b> · ${esc(c.t)}<span>${esc(c.d)}</span></p><ul>${c.items.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("")}</div>
    <div class="acts"><button type="button" class="btn primary" data-close>C'est parti</button>${onlyNew ? `<button type="button" class="btn ghost" data-act="clogall">Tout l'historique</button>` : ""}</div>`;
}
function maybeChangelog() {
  if (!state.me) { if (!state.seenBuild) { state.seenBuild = BUILD; save(true); } return; }
  if ((state.seenBuild || 0) >= BUILD) return;
  if (!state.seenBuild) { state.seenBuild = BUILD; save(true); return; }           // première installation : pas de pop-up
  if ((state.draft && draftHasData()) || $("#sheet").classList.contains("on")) { setTimeout(maybeChangelog, 60000); return; }  // pas pendant une séance
  openSheet(changelogSheet(true)); state.seenBuild = BUILD; save(true);
}

/* ---------- réglages machine (par exercice, par personne) ---------- */
function exNote(m, exId) { return m && m.exNotes && m.exNotes[exId] || ""; }
function exNoteHtml(exId) {
  const m = member(state.me); if (!m) return "";
  const n = exNote(m, exId);
  const pic = exPic(m, exId);
  return n || pic ? `<button type="button" class="exnote" data-act="exnote" data-id="${exId}" aria-label="Voir ou modifier le réglage">${pic ? "📷" : "📝"} ${esc(n || "Mon réglage")}</button>`
    : `<button type="button" class="exnote add" data-act="exnote" data-id="${exId}">＋ Réglage machine</button>`;
}
// exNoteSheet : v80.js (fiche machine avec photo)
function saveExNote(exId, v) {
  const m = member(state.me); if (!m) return;
  m.exNotes = Object.assign({}, m.exNotes);
  v = String(v || "").trim().slice(0, 90);
  if (v) m.exNotes[exId] = v; else delete m.exNotes[exId];
  touch(m); profDirty(m); save(true);
}

/* ---------- chrono de séance ---------- */
function chronoMin(d = state.draft) { return d && d.startAt ? Math.max(0, Math.round((Date.now() - d.startAt) / 60000)) : 0; }
const fmtMin = n => n >= 60 ? `${Math.floor(n / 60)} h ${String(n % 60).padStart(2, "0")}` : `${n} min`;
setInterval(() => { const el = document.getElementById("chrono"); if (el && state.draft && state.draft.startAt) el.textContent = fmtMin(chronoMin()); }, 20000);

/* ---------- repas fréquents ---------- */
function frequentMeals(mid) {
  const since = dKey(addDays(new Date(), -45)), today = mealsOf(mid, todayKey()).map(x => (x.title || "").toLowerCase());
  const by = new Map();
  state.meals.filter(x => x.mid === mid && x.day >= since && x.kcal > 0 && x.title && x.src !== "shake").forEach(x => {
    const k = x.title.trim().toLowerCase(), o = by.get(k) || { n: 0, last: x };
    o.n++; if ((x.ts || 0) >= (o.last.ts || 0)) o.last = x; by.set(k, o);
  });
  return [...by.entries()].filter(([k]) => !today.includes(k)).sort((a, b) => b[1].n - a[1].n || (b[1].last.ts || 0) - (a[1].last.ts || 0)).slice(0, 6).map(([, o]) => o.last);
}
function frequentCard(m) {
  const list = frequentMeals(m.id); if (!list.length) return "";
  const t = macros(m), tot = dayTotals(m.id, todayKey());
  return `<div class="freq"><p class="lbl">Tes repas habituels · un toucher pour l'ajouter</p><div class="freq-row">${list.map(x => {
    const left = t.kcal - tot.kcal - x.kcal;
    return `<button type="button" class="freq-chip" data-act="mealagain" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><small>${fmtInt(x.kcal)} kcal · ${Math.round(x.p)} g prot.</small><small class="${left < 0 ? "bad" : ""}">${left < 0 ? `dépasse de ${fmtInt(-left)}` : `il restera ${fmtInt(left)}`}</small></button>`;
  }).join("")}</div></div>`;
}
function mealAgain(id) {
  const x = state.meals.find(y => y.id === id); if (!x || x.mid !== state.me) return;
  const m = member(x.mid), meal = { id: uid(), mid: x.mid, day: todayKey(), ts: Date.now(), title: x.title, recipe: x.recipe || "", kcal: x.kcal, p: x.p, c: x.c, f: x.f, photo: null, src: "fréquent" };
  meal.verdict = verdictFor(m, meal);
  state.meals.push(meal); save(true); schedulePush(); animate = false; render(true);
  const t = macros(m), tot = dayTotals(m.id, todayKey()), left = t.kcal - tot.kcal;
  toast(`${x.title} ajouté · ${left >= 0 ? `il reste ${fmtInt(left)} kcal` : `${fmtInt(-left)} kcal au-dessus`}`);
}

/* ---------- bilan de la semaine ---------- */
function weekStats(mid, start, days) {
  const keys = [...Array(days)].map((_, i) => dKey(addDays(start, i)));
  const logs = state.logs.filter(l => keys.includes(l.date) && l.entries && l.entries[mid]);
  const prs = logs.reduce((a, l) => a + ((l.prs || {})[mid] || []).length, 0);
  const mealDays = keys.map(k => dayTotals(mid, k)).filter(t => t.kcal > 0);
  const m = member(mid), ws = (m && m.weights || []).filter(w => keys.includes(w.d));
  const dur = logs.filter(l => l.dur && l.dur[mid]).map(l => l.dur[mid]);
  return {
    n: new Set(logs.map(l => l.date)).size, t: tonnage(logs, mid), prs,
    kcal: mealDays.length ? mealDays.reduce((a, t) => a + t.kcal, 0) / mealDays.length : null, kd: mealDays.length,
    w: ws.length ? ws.reduce((a, w) => a + w.kg, 0) / ws.length : null,
    dur: dur.length ? Math.round(dur.reduce((a, x) => a + x, 0) / dur.length) : null
  };
}
function weekCard(who) {
  const mid = who === "all" ? state.me : who, m = member(mid); if (!m) return "";
  const mon = monday(new Date()), today = new Date(); today.setHours(0, 0, 0, 0);
  const n = Math.round((today - mon) / 864e5) + 1;
  const cur = weekStats(mid, mon, n), prev = weekStats(mid, addDays(mon, -7), n);
  const delta = (a, b, unit, dec = 0, good = 1) => {
    if (a == null || b == null) return "";
    const d = a - b; if (Math.abs(d) < (dec ? .05 : .5)) return `<small class="dl">=</small>`;
    const ok = d * good > 0; return `<small class="dl ${ok ? "up" : "down"}">${d > 0 ? "+" : "−"}${dec ? fmt(Math.abs(d), dec) : fmtInt(Math.abs(d))}${unit}</small>`;
  };
  const cap = kcalCap(m), t = macros(m);
  const tiles = [
    [`${cur.n}`, "séances", delta(cur.n, prev.n, "", 0, 1)],
    [`${fmt(cur.t / 1000, 1)}<small>t</small>`, "soulevées", delta(cur.t / 1000, prev.t / 1000, " t", 1, 1)],
    [`${cur.prs}`, "records", delta(cur.prs, prev.prs, "", 0, 1)],
    [cur.kcal != null ? `${fmtInt(cur.kcal)}` : "–", `kcal / jour${cur.kd ? ` (${cur.kd} j)` : ""}`, cur.kcal != null && (cap || m.goal !== "pdm") ? `<small class="dl ${cur.kcal <= (cap || t.kcal) + 30 ? "up" : "down"}">${cur.kcal <= (cap || t.kcal) + 30 ? "dans la cible" : "au-dessus"}</small>` : delta(cur.kcal, prev.kcal, "", 0, m.goal === "pdm" ? 1 : -1)],
    [cur.w != null ? `${fmt(cur.w, 1)}<small>kg</small>` : "–", "poids moyen", delta(cur.w, prev.w, " kg", 1, m.goal === "pdm" ? 1 : -1)],
    [cur.dur != null ? fmtMin(cur.dur) : "–", "par séance", ""]
  ];
  return `<h2>${mid === state.me ? "Ta semaine" : `La semaine de ${esc(m.name)}`}</h2><div class="card"><p class="xs muted">Du lundi à aujourd'hui, comparé aux ${n} mêmes jours de la semaine dernière.</p>
    <div class="wk-grid">${tiles.map(([v, k, d]) => `<div class="tile"><div class="v">${v}</div><div class="k">${k}</div>${d}</div>`).join("")}</div></div>`;
}

/* garde le prénom choisi visible dans les barres qui défilent */
function segFocus() { document.querySelectorAll(".seg").forEach(sg => { if (sg.scrollWidth <= sg.clientWidth + 2) return; const on = sg.querySelector('[aria-pressed="true"]'); if (on) sg.scrollLeft = on.offsetLeft - (sg.clientWidth - on.offsetWidth) / 2; }); }

/* ---------- v19 : classement de la semaine ---------- */
function leaderboard() {
  const mon = monday(new Date()), keys = [...Array(7)].map((_, i) => dKey(addDays(mon, i)));
  const rows = teamMembers().map(m => {
    const logs = state.logs.filter(l => keys.includes(l.date) && l.entries && l.entries[m.id]);
    return { m, n: new Set(logs.map(l => l.date)).size, t: tonnage(logs, m.id), pr: logs.reduce((a, l) => a + ((l.prs || {})[m.id] || []).length, 0) };
  }).filter(r => r.n > 0 || r.m.id === state.me).sort((a, b) => b.n - a.n || b.pr - a.pr || b.t - a.t);
  if (rows.length < 2) return "";
  const med = ["🥇", "🥈", "🥉"];
  return `<div class="card v-card"><h3>🏅 Classement de la semaine</h3><p class="xs muted" style="margin-top:2px">D'abord la régularité (séances), puis les records, puis le tonnage. Remis à zéro chaque lundi.</p>
    <div class="lb">${rows.map((r, i) => `<div class="lb-row${r.m.id === state.me ? " me" : ""}"><span class="pos">${med[i] || i + 1}</span>${avatar(r.m)}<span class="lb-n"><b>${esc(r.m.name)}</b><small>${fmt(r.t / 1000, 1)} t</small></span><span class="lb-v"><b>${r.n}</b><small>séance${r.n > 1 ? "s" : ""}</small></span><span class="lb-v"><b>${r.pr}</b><small>record${r.pr > 1 ? "s" : ""}</small></span></div>`).join("")}</div></div>`;
}

/* ---------- v19 : pesée rapide ---------- */
function weighCard() {
  const m = member(state.me); if (!m || state.weighSkip === todayKey()) return "";
  const last = (m.weights || []).map(w => w.d).sort().pop();
  if (last && last >= dKey(addDays(new Date(), -6))) return "";
  return `<div class="card weigh"><div class="row between"><b>⚖️ Pesée de la semaine</b><button type="button" class="swap" data-act="weighlater">Plus tard</button></div>
    <p class="xs muted" style="margin-top:4px">${last ? `Dernière pesée : ${esc(shortDate(last))}.` : "Aucune pesée notée pour l'instant."} Le matin, à jeun : c'est ce qui rend ta courbe et tes calories justes.</p>
    <div class="row" style="margin-top:10px"><input class="input" inputmode="decimal" id="w-${esc(m.id)}" placeholder="${fmt(curWeight(m))}" aria-label="Ton poids en kg" style="flex:1"><button type="button" class="btn primary sm" data-act="addweight" data-id="${esc(m.id)}">Noter</button></div></div>`;
}

/* ---------- v19 : ajout rapide de calories ---------- */
function quickMealRow() {
  return `<div class="quick"><p class="lbl">Ajout rapide (tu connais déjà les chiffres)</p><div class="row" style="gap:6px"><input class="input" id="qk-kcal" inputmode="numeric" placeholder="kcal" aria-label="Calories" style="flex:1;min-width:0"><input class="input" id="qk-p" inputmode="numeric" placeholder="prot. g" aria-label="Protéines en grammes" style="flex:1;min-width:0"><button type="button" class="btn ghost sm" data-act="quickmeal">Ajouter</button></div></div>`;
}
function quickMeal() {
  const m = member(state.me); if (!m) return;
  const kcal = Math.round(num(($("#qk-kcal") || {}).value) || 0), p = Math.round(num(($("#qk-p") || {}).value) || 0);
  if (!kcal || kcal < 10 || kcal > 4000) { toast("Entre les calories (ex. 450)"); return; }
  const meal = { id: uid(), mid: m.id, day: todayKey(), ts: Date.now(), title: "Ajout rapide", recipe: "", kcal, p, c: Math.max(0, Math.round((kcal - p * 4) * .55 / 4)), f: Math.max(0, Math.round((kcal - p * 4) * .45 / 9)), photo: null, src: "rapide" };
  meal.verdict = verdictFor(m, meal);
  state.meals.push(meal); save(true); schedulePush(); render(true);
  const left = macros(m).kcal - dayTotals(m.id, todayKey()).kcal;
  toast(`${kcal} kcal ajoutées · ${left >= 0 ? `il reste ${fmtInt(left)}` : `${fmtInt(-left)} au-dessus`}`);
}
