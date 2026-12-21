/* =================================================================
   AIDE / FAQ : on tape un mot (« fond », « notif », « code »…)
   et l'appli montre le tuto de la fonctionnalité, pas à pas.
   ================================================================= */
const FAQ = [
  { q: "Mettre une photo en fond d'écran", k: "fond ecran wallpaper photo image arriere plan perso personnaliser theme", go: "moi",
    a: ["Va dans l'onglet <b>Moi</b>, descends jusqu'à <b>Thème</b>.", "Sous « Mon fond d'écran », touche <b>📷 Choisir une photo</b> et prends-en une dans ta galerie.", "Règle <b>Assombrir</b> (pour bien lire le texte) et <b>Flou</b> avec les curseurs.", "Pour l'enlever : <b>Retirer</b>. La photo reste sur ton téléphone, les autres ne la voient pas."] },
  { q: "Mettre une photo de profil", k: "photo profil avatar image tete visage pp", go: "moi",
    a: ["Onglet <b>Moi</b>, ouvre ton profil (le premier).", "Touche <b>📷 Ajouter une photo</b> et choisis-en une.", "Fais glisser pour centrer ton visage, zoome avec le curseur (ou avec deux doigts), puis <b>Utiliser cette photo</b>.", "Elle s'affiche partout chez tout le groupe. <b>Retirer</b> remet ta lettre."] },
  { q: "Ma carte de profil (bannière, bio, badges)", k: "profil carte banniere bio a propos badge badges trophee bulle statut pseudo discord", go: "moi",
    a: ["Onglet <b>Moi</b> › <b>🪪 Voir ma carte de profil</b> › <b>✏️ Modifier le profil</b>.", "Choisis une <b>bannière</b> (couleur, image ou GIF), une <b>petite bulle</b>, un pseudo et ton <b>À propos de moi</b>.", "Les <b>badges</b> sont tes trophées débloqués (+ 👑 chef, 🔥 série, 🏆 défi réussi). Touche-les pour tous les voir.", "Touche la photo de n'importe qui pour voir sa carte."] },
  { q: "Changer la couleur de l'appli", k: "theme couleur fond noir nuit amoled prune violet bleu rose citron menthe", go: "moi",
    a: ["Onglet <b>Moi</b> › <b>Thème</b>.", "Choisis une <b>Couleur</b> (8 au choix) et un <b>Fond</b> (Noir, Nuit, AMOLED, Prune).", "Ça change tout de suite, seulement sur ton téléphone."] },
  { q: "Je ne reçois pas les notifications", k: "notif notification sonne pas recois rien iphone android alerte push bug", go: "chat",
    a: ["Ouvre le <b>Tchat</b> et touche <b>🔔</b> en haut.", "Touche <b>« M'envoyer une notif test »</b> : tu dois la recevoir en quelques secondes.", "Rien ? Vérifie que tu n'es pas en <b>🌙 Ne pas déranger</b> (même écran).", "iPhone : l'appli doit être ouverte depuis l'icône de l'écran d'accueil (pas Safari), et autorisée dans Réglages › Notifications › On fait quoi ?.", "Android : autorise l'appli dans le réglage batterie quand le tchat te le propose."] },
  { q: "Installer l'appli sur iPhone", k: "installer iphone ios safari ecran accueil icone ajouter telecharger adresse",
    a: ["Ouvre <b>med0san.github.io/onfaitquoi</b> dans <b>Safari</b>.", "Touche le bouton <b>Partager</b> (carré avec une flèche) › <b>Sur l'écran d'accueil</b>.", "Ouvre l'appli depuis la nouvelle icône et entre ton code à 4 chiffres : tes données reviennent.", "Supprime l'ancienne icône si tu en avais une."] },
  { q: "Installer l'appli sur Android", k: "installer android apk telecharger samsung appli",
    a: ["Ouvre <b>med0san.github.io/onfaitquoi/OnFaitQuoi.apk</b> dans Chrome.", "Accepte l'installation (autorise les sources inconnues si le téléphone le demande).", "Ensuite, elle se met à jour toute seule."] },
  { q: "Mettre l'appli à jour", k: "mise a jour maj update version nouvelle derniere", go: "moi",
    a: ["L'appli vérifie toute seule toutes les quelques minutes.", "Pour forcer : ferme complètement l'appli puis rouvre-la. Si un bandeau apparaît, touche-le.", "Le numéro de version est affiché dans <b>Moi</b>."] },
  { q: "Voir qui a lu mon message (Vu par)", k: "vu lu lecture lire qui a vu accuse reception seen", go: "chat",
    a: ["Sous les messages, les petites pastilles montrent <b>jusqu'où chaque pote a lu</b>.", "Touche les pastilles, ou touche un message › <b>👁️ Vu par</b>, pour voir qui l'a vu et qui ne l'a pas encore vu.", "En privé, « Vu » s'affiche sous ton message quand ton pote l'a lu."] },
  { q: "Répondre à un message", k: "repondre reponse citer glisser swipe reply", go: "chat",
    a: ["<b>Glisse le message vers la gauche</b>, ou touche-le › <b>Répondre</b>.", "Écris ta réponse : elle affiche le message d'origine (touche-le pour y remonter)."] },
  { q: "Modifier ou supprimer mon message", k: "modifier editer corriger supprimer effacer message faute", go: "chat",
    a: ["Touche ton message.", "<b>✏️ Modifier</b> : il affiche « modifié » chez tout le monde.", "<b>🗑️ Supprimer pour tout le monde</b> : il disparaît chez tous."] },
  { q: "Mentionner quelqu'un (@)", k: "mention mentionner arobase @ everyone tout le monde ping tag", go: "chat",
    a: ["Dans le tchat, tape <b>@</b> puis le début du prénom et choisis dans la liste.", "<b>@everyone</b> prévient tout le groupe.", "La personne reçoit une notif spéciale, même en « mentions seulement »."] },
  { q: "Envoyer un message privé", k: "prive mp dm secret seul deux conversation privee", go: "chat",
    a: ["En haut du tchat, touche le <b>prénom</b> de ton pote (à côté de 👥 Équipe).", "Seuls vous deux pouvez lire. La notif ne montre pas le contenu aux autres."] },
  { q: "Envoyer une photo, une vidéo ou un GIF", k: "photo video gif image camera filmer galerie envoyer media", go: "chat",
    a: ["Dans le tchat, touche <b>＋</b>.", "Choisis <b>Photo</b>, <b>Filmer</b>, <b>Galerie</b> ou <b>GIF</b>.", "Les vidéos vont jusqu'à 200 Mo. Touche une photo pour l'agrandir."] },
  { q: "Faire un sondage", k: "sondage vote voter question choix poll", go: "chat",
    a: ["Dans le tchat, touche <b>＋</b> › <b>Sondage</b>.", "Écris la question et au moins 2 choix (un ou plusieurs choix possibles).", "On voit qui a voté quoi."] },
  { q: "Réagir avec un émoji", k: "reaction reagir emoji like pouce feu", go: "chat",
    a: ["Touche un message et choisis un émoji dans la barre.", "Touche une réaction déjà posée pour l'ajouter ou l'enlever."] },
  { q: "Créer un émoji ou un autocollant du groupe", k: "emoji perso creer autocollant sticker custom :nom:", go: "chat",
    a: ["Dans le tchat, touche <b>😀</b> › <b>＋</b>.", "Choisis une photo et donne un nom (ex. <b>pompe_max</b>).", "Utilise-le en tapant <b>:pompe_max:</b> ; les suggestions apparaissent dès que tu tapes « : ».", "Autocollants : <b>😀</b> › Autocollants › Créer, puis touche-le pour l'envoyer en grand."] },
  { q: "Ne pas déranger / couper les notifs", k: "ne pas deranger dnd silence couper muet nuit heures calmes mentions seulement", go: "chat",
    a: ["Dans le tchat, touche <b>🔔</b> en haut.", "Choisis 1 h, 3 h, 8 h, jusqu'à demain, ou des <b>heures calmes</b> la nuit.", "« Mentions et privés seulement » : tu n'es prévenu que si on t'écrit directement."] },
  { q: "Proposer une idée pour l'appli", k: "idee suggestion proposer boite a idees ameliorer demander fonction", go: "chat",
    a: ["Dans le tchat, touche <b>💡</b> en haut.", "Écris ton idée. Les autres peuvent la soutenir avec ▲.", "Med indique si elle est prévue ou faite."] },
  { q: "Remonter tout en haut du tchat", k: "remonter haut bas defiler scroll fleche", go: "chat",
    a: ["Dans le tchat, utilise les boutons <b>↑</b> et <b>↓</b> sur le côté pour aller tout en haut ou tout en bas."] },
  { q: "Envoyer un message vocal", k: "vocal audio micro enregistrer voix message vocal", go: "chat",
    a: ["Dans une conversation, quand la zone d'écriture est vide, le bouton à droite devient un <b>🎤 micro</b>.", "Touche-le pour enregistrer (autorise le micro la première fois).", "Touche <b>➤</b> pour l'envoyer, ou la <b>poubelle</b> pour l'annuler. 3 minutes max.", "Pour écouter, touche ▶ sur le vocal."] },
  { q: "Épingler un message", k: "epingler epingle pin important haut garder", go: "chat",
    a: ["Dans le tchat du groupe, touche le message › <b>📌 Épingler en haut du tchat</b>.", "Il reste en haut pour tout le monde. Touche-le pour y aller.", "Pour l'enlever : touche le message › <b>Désépingler</b>."] },
  { q: "Dire que je suis à la salle", k: "salle arrive present check in qui est la ici gym localisation", go: "seance",
    a: ["Onglet <b>Séance</b> : touche <b>📍 J'y suis</b>. Ou onglet <b>Équipe</b>, carte « Qui est à la salle » › <b>Je suis à la salle</b>.", "Tes potes voient que tu y es (et à quelle heure). Ça s'efface tout seul après 3 h, ou avec <b>Je pars</b>.", "En mode invisible, personne ne le voit."] },
  { q: "Dire si je suis dispo ce soir", k: "dispo disponible ce soir statut peut etre pas ce soir vert rouge", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte « Qui est à la salle » › <b>Ce soir :</b> 🟢 Dispo, 🟡 Peut-être ou 🔴 Pas ce soir.", "Ça s'affiche à côté de ton prénom dans le tchat, sur ta carte de profil et dans <b>/salle</b> sur Discord. « Dispo » prévient aussi l'équipe.", "Ça s'efface tout seul le lendemain. Touche-le à nouveau pour le retirer."] },
  { q: "S'entraîner en duo", k: "duo deux ensemble partenaire binome pote seance commune direct", go: "seance",
    a: ["Onglet <b>Séance</b> › <b>🤝 Duo</b>, ou la carte de profil d'un pote › <b>S'entraîner ensemble</b>.", "Il accepte, puis vous voyez les séries de l'autre en direct (carte « En duo » en haut de Séance).", "<b>Arrêter</b> pour finir le duo. Il s'arrête tout seul après 4 h."] },
  { q: "Le récap de la semaine", k: "recap resume bilan dimanche semaine classement gagnant", go: "equipe",
    a: ["Chaque dimanche à 20 h, le récap (classement, records, défi) est posté sur Discord et s'affiche dans l'onglet <b>Équipe</b> jusqu'à lundi soir."] },
  { q: "Où sont les onglets ? (nouvelle organisation)", k: "onglet menu jours labo repas profils ou est trouver range categories", 
    a: ["<b>Séance</b> : ta séance du jour et les outils (chrono, disques, max, duo).", "<b>Équipe</b> : qui est à la salle, défi, récap, niveaux, classement, records, playlist, membres.", "<b>Tchat</b> : les conversations.", "<b>Suivi</b> : petits onglets en haut : Jours (calendrier), Labo (stats, muscles), Repas, Poids.", "<b>Moi</b> : ta carte de profil, ton compte, thème, notifs, aide, rappels."] },
  { q: "Mon niveau et mes XP", k: "niveau xp level experience goat points", go: "moi",
    a: ["Chaque séance donne <b>100 XP</b>, chaque record <b>40</b>, chaque cardio <b>40</b>, chaque semaine d'affilée <b>30</b>, un défi réussi <b>150</b>.", "Ton niveau est en haut de <b>Moi</b> et sur ta carte de profil. Le classement est dans <b>Équipe</b>.", "Les rangs : Débutant, Régulier, Motivé, Costaud, Machine, Bête, Titan, Légende, GOAT 🐐."] },
  { q: "Mon max (1RM)", k: "max 1rm une repetition maximum pourcentage charge calcul", go: "seance",
    a: ["Séance › bouton <b>📈 Max</b>.", "Choisis un exercice : l'appli estime ton max d'après tes meilleures séries et donne les charges de 50 à 95 %.", "Tu peux aussi taper une série (ex. 80 kg × 6)."] },
  { q: "Régler le temps de repos", k: "repos pause temps entre series minuteur regler", go: "seance",
    a: ["Sous chaque exercice, touche <b>⏱️ Repos</b> et choisis la durée (45 s à 4 min).", "C'est gardé pour cet exercice. « Durée conseillée » remet le temps par défaut."] },
  { q: "J'ai mal : adapter ma séance (mode blessure)", k: "blessure mal douleur epaule genou dos coude poignet hanche cheville blesse adapter", go: "seance",
    a: ["<b>Séance</b> › <b>Tous les outils</b> › <b>🩹 J'ai mal</b>. Touche l'endroit et choisis combien de temps.", "Les exercices qui forcent dessus sont remplacés ou retirés. « C'est guéri » remet tout comme avant.", "Personne ne le voit : ça reste sur ton téléphone. Douleur vive, gonflement ou perte de force : va voir un médecin."] },
  { q: "Le tournoi", k: "tournoi elimination quart demi finale adversaire points champion tableau", go: "equipe",
    a: ["<b>Équipe</b> › <b>🏆 Défis et jeux</b>. Un nouveau tournoi toutes les 4 semaines, un tour par semaine (lundi à dimanche).", "<b>100 points</b> par séance (6 max), <b>20</b> par record, <b>5</b> par km de cardio (100 max). Le meilleur passe.", "Tu as jusqu'au <b>lundi 9 h</b> pour noter ta séance du dimanche."] },
  { q: "Objectif de force avec une date", k: "objectif date charge kg developpe couche courbe avance retard resolution", go: "moi",
    a: ["<b>Moi</b> › <b>📊 Mes progrès</b> › <b>🎯 Mes objectifs</b> › <b>＋ Ajouter un objectif</b>.", "Choisis l'exercice, la charge et <b>Pour quand ?</b>.", "La courbe te dit si tu es en avance ou en retard, et l'exercice t'affiche quoi viser cette semaine."] },
  { q: "Photo du réglage d'une machine", k: "reglage machine photo siege dossier cran fiche hauteur", go: "seance",
    a: ["Sous l'exercice, touche <b>＋ Réglage machine</b>.", "Remplis <b>Siège</b>, <b>Dossier</b>, <b>Cran</b>, et prends une <b>📷 Photo du réglage</b>.", "Il s'affiche à chaque séance. Tes potes voient aussi tes réglages."] },
  { q: "Ma liste de courses", k: "courses liste supermarche acheter repas proteines", go: "repas",
    a: ["<b>Repas</b> › <b>🛒 Ma liste de courses</b>. Choisis 3, 7 ou 14 jours.", "Les quantités suivent ta cible de calories et de protéines, avec ce que tu manges déjà souvent (⭐).", "<b>✕</b> si tu n'aimes pas ou si tu es allergique : il ne revient plus. <b>Envoyer la liste</b> pour la partager."] },
  { q: "Quand aller à la salle ?", k: "heure ideale affluence calme monde creneau quand salle meilleure", go: "equipe",
    a: ["<b>Équipe</b> › <b>🏟️ La salle en ce moment</b> › <b>🕐 Ta meilleure heure</b>.", "Plus vous signalez 😌 🙂 🥵, plus c'est juste.", "<b>📅 Je prévois…</b> met l'heure dans ton planning."] },
  { q: "Une seule séance jambes (séance abdos)", k: "abdos jambes une seule seance remplacer jambes b abdo programme", go: "moi",
    a: ["Depuis le 20 déc., le programme fait <b>une séance Abdos à la place de Jambes B</b> (crunch machine, poulie, relevés de jambes, roulette, gainage, lombaires).", "Tu préfères garder Jambes B ? <b>Moi</b> › ton profil › <b>Modifier</b> › décoche « Une seule séance jambes ». Ça ne change que pour toi."] },
  { q: "Copier la séance d'un pote", k: "copier seance pote ami sur mesure partager", go: "seance",
    a: ["En bas de <b>Séance</b> › <b>🛠️ Séances sur mesure</b> › « Les séances des potes ».", "Touche <b>📋 Copier</b> : elle arrive dans tes séances avec ses séries × reps. Modifie-la avec ✏️."] },
  { q: "Joker de série", k: "joker serie semaine ratee affilee streak casse", go: "suivi",
    a: ["Ta série compte les semaines d'affilée avec au moins une séance.", "<b>🃏 1 semaine ratée par mois</b> ne la casse pas (jamais 2 semaines de suite). Les vacances ne la cassent pas non plus.", "Un 🃏 à côté de « d'affilée » veut dire qu'un joker t'a sauvé."] },
  { q: "Salle blindée", k: "salle blindee monde machines prises affluence haltères", go: "seance",
    a: ["Quand un pote signale la salle <b>🥵 Blindée</b>, ta séance propose <b>Passer en version sans machines</b>.", "Chaque machine est remplacée par sa version haltères ou barre. « Remettre les machines » annule."] },
  { q: "Parrainage", k: "parrain parrainage qui m'a fait venir recruteur filleul", go: "labo",
    a: ["<b>Labo</b> › <b>🤝 Parrainage</b> › choisis qui t'a fait venir.", "Toi tu gagnes 🆕 Parrainé, lui 🤝 Recruteur."] },
  { q: "Créer ma séance sur mesure", k: "seance perso personnalisee sur mesure creer favori mes exercices machines series reps programme suivre pas", go: "seance",
    a: ["<b>Séance</b> › « Faire une autre séance » › <b>🛠️ Créer ma séance sur mesure</b> (ou en bas de Séance › <b>🛠️ Séances sur mesure</b> › <b>＋ Créer</b>).", "Coche tes machines (filtre <b>🏋️ Machines</b>, Pecs, Dos…), puis pour chacune mets tes <b>séries × reps</b> et ta charge si tu veux (15 exercices max). ↑ pour changer l'ordre.", "Touche <b>Faire</b> pour la lancer. Pour ne plus suivre le programme : <b>📅 Suivre mes séances au lieu du programme</b>, elles tournent sur tes jours d'entraînement."] },
  { q: "Noter du cardio", k: "cardio tapis velo rameur course elliptique corde courir", go: "seance",
    a: ["En bas de <b>Séance</b> › <b>🏃 Cardio</b> › <b>＋ Noter</b> : choisis la machine, la durée et la distance.", "Ça donne 40 XP et l'équipe est prévenue."] },
  { q: "Échauffement guidé", k: "echauffement echauffer guide debut mobilite", go: "seance",
    a: ["Dans la carte <b>Échauffement</b> de ta séance › <b>▶ Échauffement guidé</b>.", "8 mouvements avec un chrono chacun et une voix qui annonce la suite. <b>Passer ›</b> pour sauter un mouvement."] },
  { q: "Photos de progression", k: "photo avant apres progression physique corps miroir", go: "poids",
    a: ["<b>Suivi › Poids</b> › <b>📸 Ajouter une photo</b>.", "La première et la dernière s'affichent côte à côte. Elles restent <b>seulement sur ton téléphone</b>."] },
  { q: "Mes rappels (créatine…)", k: "rappel alarme creatine proteine dormir notification heure", go: "moi",
    a: ["<b>Moi</b> › <b>⏰ Rappels</b> : choisis un rappel (ou écris le tien), l'heure et les jours.", "Tu reçois une notif à l'heure prévue (à 15 min près sur iPhone)."] },
  { hide: 1, q: "Covoiturage pour la salle", k: "voiture covoiturage passer prendre chercher conduire", go: "equipe",
    a: ["<b>Équipe</b> › <b>🚗 Covoiturage</b> › <b>Qui passe me prendre ?</b> et indique l'heure.", "L'équipe est prévenue. Celui qui conduit touche <b>Je passe le prendre</b>."] },
  { q: "Choisir l'heure de la salle", k: "heure sondage ce soir quelle heure on y va", go: "chat",
    a: ["Dans le tchat du groupe, touche <b>＋</b> › <b>⏰ Heure de la salle</b>.", "Chacun vote : dès 3 votes, le bot Discord annonce l'heure gagnante."] },
  { q: "Ma story de la semaine", k: "story instagram snap partager image semaine", go: "moi",
    a: ["<b>Moi</b> › <b>📸 Ma story de la semaine</b> : une image avec tes séances, records et ton niveau.", "Touche <b>Partager</b> (Insta, Snap…) ou <b>Enregistrer</b>."] },
  { q: "Le widget Android", k: "widget ecran accueil android raccourci", 
    a: ["Installe la nouvelle appli Android (version 20).", "Appui long sur l'écran d'accueil › <b>Widgets</b> › <b>On fait quoi ?</b> : il montre ta séance du jour et qui est à la salle."] },
  { q: "L'avis du coach IA", k: "coach ia avis conseil gemini fin seance analyse", go: "seance",
    a: ["Une fois ta séance finie, une carte <b>🤖 Avis du coach</b> apparaît en haut de Séance.", "Touche <b>Demander l'avis du coach</b> : il compare avec ta séance d'avant et te dit quoi changer.", "Il faut la clé Gemini du groupe (Moi › Réglages)."] },
  { q: "Faire une supersérie", k: "superserie super serie enchainer deux exercices sans repos", go: "seance",
    a: ["Sous un exercice, touche <b>🔗 Supersérie</b> : il est relié au suivant.", "Après une série du premier, pas de repos : l'appli te dit d'enchaîner. Le repos démarre après le second."] },
  { q: "Semaine de décharge", k: "decharge deload leger repos stagne plateau fatigue", go: "seance",
    a: ["Quand tu t'entraînes depuis 6 semaines sans pause et que tes charges stagnent, l'appli propose une semaine plus légère.", "Pendant cette semaine : ~60 % des charges et une série de moins (c'est écrit sous chaque exercice)."] },
  { q: "La salle est blindée", k: "salle blindee monde machine prise occupee remplacer haltere", go: "seance",
    a: ["Barre d'outils de Séance › <b>🏟️ Salle blindée</b> : les exercices aux machines sont remplacés par des versions aux haltères ou à la barre."] },
  { q: "S'entraîner à la maison", k: "maison domicile sans materiel ferme vacances home", go: "seance",
    a: ["Barre d'outils de Séance › <b>🏠 Maison</b> : Full body, Haut, Bas ou Cardio HIIT, sans matériel."] },
  { q: "Noter ma séance en 1 tap", k: "seance rapide 1 tap fait sans noter valider vite express", go: "seance",
    a: ["Onglet <b>Séance</b>, en haut : <b>J'ai fait ma séance</b>.", "Choisis ce que tu as fait et combien de temps : c'est enregistré, ça compte pour la flamme, le défi et les stats."] },
  { q: "Relancer un pote", k: "relancer motiver pote inactif notif rappel", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte <b>😴 Ça fait longtemps…</b> : touche <b>👋 Relancer</b>.", "Il reçoit une notif gentille (une fois par jour maximum)."] },
  { q: "La flamme du groupe", k: "flamme groupe semaine 3 personnes serie", go: "equipe",
    a: ["En haut de l'onglet <b>Équipe</b> : la flamme grandit chaque semaine où au moins 3 personnes vont à la salle.", "Ceux en mode vacances ne comptent pas."] },
  { q: "Le mode vacances", k: "vacances pause serie partir voyage", go: "moi",
    a: ["Onglet <b>Moi</b>, carte <b>🏖️ Mode vacances</b> › <b>Partir</b>, puis choisis quand tu rentres.", "Ta série de semaines et la flamme du groupe sont gardées."] },
  { q: "Jouer pendant le repos", k: "jeu mini jeu quiz reflexe repos minuteur", go: "seance",
    a: ["Pendant le repos, touche <b>🎮</b> dans la barre du minuteur : quiz muscu ou réflexe."] },
  { q: "Plusieurs défis", k: "defi plusieurs choisir proposer autre", go: "equipe",
    a: ["Onglet <b>Équipe</b>, sous le défi : <b>＋ Proposer un autre défi</b> (3 par semaine maximum).", "Chacun ajoute ses points au défi qu'il veut."] },
  { q: "Le salon vocal", k: "salon vocal discord vocal permanent parler groupe rejoindre", go: "chat",
    a: ["Dans le <b>Tchat</b> (ou l'onglet Équipe), la ligne <b>🔊 Salon vocal</b> montre qui y est.", "Touche <b>Rejoindre</b> : tu parles avec tous ceux qui sont dedans, sans appeler personne.", "<b>⌄ Réduire</b> pour continuer à utiliser l'appli, la pastille verte en haut pour revenir."] },
  { q: "Mon Wrapped de l'année", k: "wrapped annee bilan spotify recap 2026 story partager", go: "equipe",
    a: ["Onglet <b>Équipe</b> (ou Moi), touche <b>🎁 Ton Wrapped</b>.", "Touche l'écran pour avancer, à gauche pour revenir. À la fin : <b>📤 Partager en story</b>."] },
  { q: "Le calendrier de l'avent", k: "avent noel calendrier case defi decembre lutin", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte <b>Calendrier de l'avent</b> : une case par jour jusqu'au 24.", "Touche la case du jour, fais le défi, puis <b>✓ C'est fait !</b>. 20 cases = badge 🏅 Lutin d'acier."] },
  { q: "Mes résolutions 2027 (objectifs)", k: "objectif resolution 2027 but charge poids seances progression date", go: "moi",
    a: ["Onglet <b>Moi</b>, carte <b>🎯 Résolutions 2027</b> › <b>＋ Ajouter un objectif</b>.", "Choisis une charge à atteindre, un poids ou un nombre de séances. L'appli calcule quand tu y arriveras à ce rythme."] },
  { q: "Les pronostics de la semaine", k: "prono pronostic pari points qui fera le plus", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte <b>🔮 Pronostics</b> : choisis qui fera le plus de séances (lundi et mardi).", "Bon prono = 3 points. C'est juste pour rire, jamais d'argent."] },
  { q: "Le coach vocal", k: "coach vocal voix parle annonce repos serie mains libres", go: "seance",
    a: ["Onglet <b>Séance</b>, barre d'outils › <b>🗣️ Coach vocal</b>.", "Il annonce chaque série validée, le temps de repos, les 10 dernières secondes et la fin de séance."] },
  { q: "Voir les potes en direct à la salle", k: "direct live seance en cours encourager muscle", go: "equipe",
    a: ["Quand un pote valide une série, il apparaît dans <b>🔴 En direct à la salle</b> (onglet Équipe).", "Touche <b>💪</b> pour l'encourager : son téléphone vibre."] },
  { q: "Faire la séance d'un pote", k: "copier seance pote meme programme refaire", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte <b>📋 Les séances des potes</b> › <b>Je la fais</b>.", "La séance s'ouvre dans l'onglet Séance avec ses exercices."] },
  { q: "La carte des muscles", k: "muscles corps carte oublie travaille semaine", go: "jours",
    a: ["<b>Suivi › Jours</b>, en bas : <b>🫀 Muscles de la semaine</b>. Plus c'est vert, plus tu as fait de séries.", "La liste en dessous te dit ce que tu as oublié."] },
  { q: "Dire quand je vais à la salle", k: "planning prevoir heure semaine qui va a la salle", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte <b>📅 Qui va à la salle ?</b> : touche <b>＋</b> sur un jour et écris l'heure.", "Laisse vide pour annuler."] },
  { q: "Lire un vocal sans l'écouter", k: "transcrire vocal texte lire ia", go: "chat",
    a: ["Sous un message vocal, touche <b>Aa Transcrire</b> : l'IA l'écrit en texte."] },
  { q: "Scanner un produit", k: "scanner code barre produit calories proteines open food facts", go: "repas",
    a: ["<b>Suivi › Repas</b>, carte <b>🥚 Protéines du jour</b> › <b>📷 Scanner un produit</b>.", "Vise le code-barres (ou tape-le), indique les grammes, puis <b>Ajouter à mes repas</b>."] },
  { q: "Mes protéines du jour", k: "proteines jauge rappel soir objectif", go: "repas",
    a: ["<b>Suivi › Repas</b> : la carte <b>🥚 Protéines du jour</b> montre où tu en es.", "Active le <b>rappel à 20 h 30</b> : tu reçois une notif seulement si tu es loin de ton objectif."] },
  { q: "Programme IA sur 8 semaines", k: "programme ia 8 semaines progression charges plan", go: "moi",
    a: ["Onglet <b>Moi</b>, carte <b>🧠 Programme IA</b> › <b>✨ Créer mon programme</b>.", "Les charges visées s'affichent ensuite sous chaque exercice pendant ta séance."] },
  { q: "Faire juger ma technique", k: "technique posture photo ia correction squat", go: "seance",
    a: ["Onglet <b>Séance</b>, barre d'outils › <b>📸 Technique</b>.", "Choisis l'exercice, prends une photo de côté : l'IA dit ce qui va et ce qu'il faut corriger."] },
  { q: "Partager ma position", k: "carte position localisation gps ou sont potes partager", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte <b>🗺️ Carte des potes</b> › <b>Partager</b> (1 h, ce soir ou 1 semaine).", "Seul le groupe la voit. <b>Arrêter</b> la coupe tout de suite. <b>Voir</b> ouvre la carte."] },
  { q: "Appeler un pote (vocal ou vidéo)", k: "appel appeler call vocal video visio facetime telephone camera groupe sonner", go: "chat",
    a: ["Ouvre une conversation dans le <b>Tchat</b> (privée ou l'équipe).", "En haut, touche <b>📞</b> pour un appel vocal ou <b>🎥</b> pour la vidéo. Dans le tchat de l'équipe, ça appelle tout le groupe.", "Si ton pote a l'appli fermée, il reçoit une notif « t'appelle » : il la touche et décroche.", "Pendant l'appel : micro, caméra, retourner la caméra et raccrocher en bas."] },
  { q: "Faire une séance street (parc)", k: "street parc dehors barre traction calisthenics street workout", go: "seance",
    a: ["Barre d'outils de Séance › <b>🏙️ Street</b> : choisis Full body, Haut, Bas ou Cardio HIIT au poids du corps. Elle compte dans les stats et le défi comme une séance en salle."] },
  { q: "Les saisons", k: "saison classement mois champion 4 semaines", go: "equipe",
    a: ["Tous les 4 semaines, une saison : celui qui fait le plus de séances (puis de records) est champion et gagne le badge 👑.", "Le classement est dans <b>Équipe</b>."] },
  { q: "Mon rival de la semaine", k: "rival duel adversaire semaine contre", go: "equipe",
    a: ["Chaque semaine, l'appli t'associe à quelqu'un de ton niveau (Équipe › ⚔️ Rival).", "Celui qui fait le plus de séances gagne. Les paires changent toutes les deux semaines."] },
  { q: "Les succès secrets", k: "succes secret cache badge mystere decouvrir", go: "moi",
    a: ["10 badges cachés se débloquent tout seuls quand tu fais quelque chose de spécial.", "On ne dit pas lesquels 🤫 Ils s'affichent sur ta carte de profil une fois débloqués."] },
  { hide: 1, q: "Proposer une sortie", k: "sortie evenement agenda match resto soiree five foot", go: "equipe",
    a: ["<b>Équipe</b> › <b>📅 Sorties</b> › <b>＋ Proposer</b> : quoi, quand, où.", "Chacun répond ✅ / 🤔 / ❌. Rappel la veille, et le bot l'annonce sur Discord."] },
  { q: "La galerie du groupe", k: "galerie photos videos album souvenirs", go: "equipe",
    a: ["<b>Équipe</b> › <b>🖼️ Galerie du groupe</b> : toutes les photos et vidéos du tchat, rangées par mois."] },
  { q: "Mon QR code Fitness Park", k: "qr code fitness park entree badge scanner carte acces porte", go: "seance",
    a: ["Onglet <b>Séance</b> › <b>🎫 Mon QR</b>.", "Ça ouvre directement l'appli Fitness Park (sur iPhone : touche « Ouvrir » sur la page qui s'affiche), puis son bouton QR jaune en bas.", "Le QR Fitness Park change à chaque ouverture : on ne peut pas le garder dans notre appli, une copie serait refusée à l'entrée."] },
  { q: "Chrono pour le gainage", k: "chrono chronometre minuteur timer gainage planche secondes compte a rebours temps", go: "seance",
    a: ["Pour un exercice en secondes (gainage), touche <b>⏱️ Chrono</b> sur la série : décompte 3-2-1, puis ça bipe à l'objectif.", "Touche <b>Pause</b> quand tu lâches, puis <b>✓ Noter</b> : le temps s'inscrit dans la série.", "Chrono ou minuteur libre : carte <b>📍 À la salle</b> › <b>⏱️ Chrono</b>.", "Le repos entre les séries démarre tout seul quand tu coches une série."] },
  { q: "Quels disques mettre sur la barre", k: "disques poids barre calcul charger plaque kg cote", go: "seance",
    a: ["Onglet <b>Séance</b> › <b>🏋️ Disques</b>, ou le lien <b>🏋️ Disques</b> sous un exercice à la barre.", "Tape la charge totale : l'appli dit quoi mettre de chaque côté.", "Choisis la barre : olympique 20 kg, 15 kg, EZ 10 kg ou courte 7 kg."] },
  { q: "Le défi de la semaine", k: "defi challenge semaine pompes tractions objectif competition", go: "equipe",
    a: ["Onglet <b>Équipe</b>, carte <b>🏆 Défi de la semaine</b> : touche <b>Lancer un défi</b>, choisis-en un (ex. 300 pompes).", "Chacun ajoute ce qu'il fait avec <b>+10</b>, <b>+25</b>… ou <b>Autre</b> (un nombre négatif corrige une erreur).", "Classement en direct, tout repart à zéro lundi."] },
  { q: "Envoyer une longue vidéo", k: "video lourde longue taille limite mo", go: "chat",
    a: ["Les vidéos vont jusqu'à <b>200 Mo</b> : ＋ › Galerie ou Filmer.", "Plus lourd ? Filme en 1080p plutôt qu'en 4K, ou coupe la vidéo."] },
  { q: "Mon code à 4 chiffres", k: "code pin mot de passe oublie changer verrou cadenas 4 chiffres", go: "moi",
    a: ["Le code protège ton profil : personne ne peut écrire à ta place.", "Pour le changer : <b>Moi</b> › Compte › <b>Changer mon code</b>.", "Oublié ? Demande à Med."] },
  { q: "Noter ma séance", k: "seance noter series poids reps exercice muscu entrainement", go: "seance",
    a: ["Onglet <b>Séance</b> : ta séance du jour est prête.", "Pour chaque exercice, entre le poids et les répétitions de chaque série.", "Le chrono démarre à ta première série. Tes records s'affichent tout seuls."] },
  { q: "Machine prise : changer d'exercice", k: "machine prise occupee remplacer changer exercice alternative", go: "seance",
    a: ["Dans <b>Séance</b>, sous l'exercice, touche <b>« Machine prise ? »</b>.", "Choisis un remplacement : il ne change que chez toi."] },
  { q: "Noter le réglage d'une machine", k: "reglage machine siege hauteur poulie cran note", go: "seance",
    a: ["Dans <b>Séance</b>, sous l'exercice, ajoute une note de réglage (hauteur du siège, cran…).", "L'appli te la remontre à chaque séance."] },
  { q: "Noter un repas et les calories", k: "repas manger calories kcal proteines nourriture plat photo gemini ia", go: "repas",
    a: ["Onglet <b>Repas</b> : ajoute ce que tu as mangé.", "<b>Ajout rapide</b> : tape juste les kcal et les protéines.", "Tes plats habituels sont dans <b>Repas fréquents</b>, en un toucher.", "Avec une clé Gemini (Profils), prends ton plat en photo et l'IA calcule tout."] },
  { q: "Me peser", k: "poids pesee peser balance kilos imc", go: "poids",
    a: ["Si tu ne t'es pas pesé depuis 7 jours, une carte te le propose en haut de <b>Séance</b>.", "Sinon, va dans <b>Suivi › Poids</b> pour ajouter ton poids."] },
  { q: "Voir le classement et le bilan de la semaine", k: "classement bilan semaine score podium tonnage regularite records", go: "equipe",
    a: ["Onglet <b>Équipe</b> : classement de la semaine (régularité, puis records, puis tonnage).", "Le bilan compare ta semaine à la précédente. Remis à zéro chaque lundi."] },
  { q: "La carte des muscles (Labo)", k: "labo muscles corps carte anatomie silhouette duel", go: "labo",
    a: ["Onglet <b>Labo</b> : touche un muscle de la silhouette pour voir les exercices qui le travaillent.", "« Duel à poids égal » compare tout le groupe."] },
  { q: "Voir les nouveautés de l'appli", k: "nouveautes journal changelog quoi de neuf mises a jour", go: "moi",
    a: ["Le journal s'ouvre tout seul après chaque nouvelle version.", "Tu peux le revoir dans <b>Moi</b> › Compte."] },
];
const faqNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/<[^>]+>/g, " ").replace(/[^a-z0-9@: ]+/g, " ");
function faqFind(q) {
  const words = faqNorm(q).split(/\s+/).filter(w => w.length > 1 && !["le", "la", "les", "un", "une", "de", "des", "du", "je", "comment", "on", "ma", "mon", "mes", "ajouter", "faire", "est", "ce", "que", "quoi", "en", "et", "pour", "il", "sur"].includes(w));
  if (!words.length) return FAQ.map((f, i) => ({ f, i, s: 0 })).filter(x => !x.f.hide);
  return FAQ.map((f, i) => {
    const title = faqNorm(f.q), keys = faqNorm(f.k), body = faqNorm(f.a.join(" "));
    let s = 0;
    for (const w of words) {
      const st = w.length > 4 ? w.slice(0, w.length - 1) : w;   // « fonds » trouve « fond »
      if (title.includes(st)) s += 5; if (keys.includes(st)) s += 4; if (body.includes(st)) s += 1;
    }
    return { f, i, s };
  }).filter(x => x.s > 0 && !x.f.hide).sort((a, b) => b.s - a.s);
}
function faqItems(q) {
  const res = faqFind(q);
  if (!res.length) return `<p class="small muted" style="margin-top:10px">Rien trouvé pour « ${esc(q)} ». Essaie un autre mot, ou propose l'idée avec 💡 dans le tchat.</p>`;
  return res.map((x, n) => `<details class="faq-it"${q && n === 0 ? " open" : ""}><summary>${esc(x.f.q)}</summary><ol>${x.f.a.map(l => `<li>${l}</li>`).join("")}</ol><div class="faq-btns"><button type="button" class="btn primary faq-go" data-act="faqdemo" data-i="${x.i}">▶ Me montrer</button>${x.f.go ? `<button type="button" class="btn ghost faq-go" data-act="faqgo" data-v="${esc(x.f.go)}">Y aller →</button>` : ""}</div></details>`).join("");
}
function faqSheet(q = "") {
  return `<p class="eyebrow">Aide</p><h3 id="sheet-h" style="margin-top:6px">❓ Comment on fait ?</h3>
    <input type="search" id="faq-q" class="faq-q" placeholder="Ex. fond d'écran, notif, code, sondage…" value="${esc(q)}" autocomplete="off" enterkeyhint="search" aria-label="Rechercher dans l'aide">
    <div class="faq-list" id="faq-list">${faqItems(q)}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Fermer</button></div>`;
}
function faqCard() {
  return `<h2>Aide</h2><div class="card"><p class="small muted">Tape un mot et l'appli te montre comment faire.</p>
    <button type="button" class="faq-open" data-act="faq"><span>🔎</span>Ex. « fond d'écran », « notif », « code »…</button></div>`;
}
function faqOpen(q) {
  openSheet(faqSheet(q || ""));
  setTimeout(() => { const i = document.getElementById("faq-q"); if (i) i.focus({ preventScroll: true }); }, 60);
}
function faqAct(act, b) {
  if (act === "faq") { faqOpen(""); return true; }
  if (act === "faqgo") { closeSheet(null); go(b.dataset.v); return true; }
  return false;
}
document.addEventListener("input", e => {
  if (!e.target || e.target.id !== "faq-q") return;
  const l = document.getElementById("faq-list"); if (l) l.innerHTML = faqItems(e.target.value);
});
