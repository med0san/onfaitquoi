# On fait quoi ? : guide pour modifier l'appli

Ce dossier contient tout le code source. Avec lui, toi (ou une IA comme Claude, ChatGPT…) pouvez reprendre l'appli n'importe quand.

## Comment c'est rangé

| Où | Quoi |
|---|---|
| `index.html` (racine) | L'appli **construite** (un seul fichier). C'est ce que GitHub Pages sert sur https://med0san.github.io/onfaitquoi/. Ne pas le modifier à la main. |
| `source/src/base.html` | Le squelette : HTML, CSS et le cœur de l'appli (séance, écrans). |
| `source/src/*.js` | Les fonctions, par fichier. Les plus récents : `v49.js`, `v52.js`, `v60.js`, `v63.js`. |
| `source/src/extra.js` | Contient le `CHANGELOG` (les nouveautés affichées dans l'appli et sur Discord). |
| `source/build.py` | Colle tout en un seul `index.html` à la racine. |
| `source/postupd.py` | Poste la dernière nouveauté dans le salon Discord #update-log. |
| `server/` | Le serveur Cloudflare (sauvegardes, tchat, défis, stories, bot Discord). Il se met à jour **tout seul** quand on pousse sur GitHub. |
| `source/android/` | Le projet de l'APK Android (une simple coquille qui ouvre le site). |
| `source/tests/` | Les tests automatiques (Playwright). Ils ont été écrits pour l'ancien poste de travail : les chemins sont à adapter. |
| `sw.js`, `version.json` | Cache hors ligne et numéro de version (mis à jour par `build.py`). |

## Faire une mise à jour de l'appli

1. Modifier les fichiers dans `source/src/`.
2. Dans `source/build.py`, monter `BUILD` de 1 (ex. 63 → 64). **Ne jamais toucher `APK = 21`**.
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

## Les choses de chef (sans code)

Dans l'appli : **Moi › 👑 Panneau du chef** (visible seulement par le chef du groupe) :
remettre un score de défi à zéro, régler les séances d'avant l'appli, poster une annonce avec le bot, voir qui a relié son Discord.

## Ce qu'il ne faut jamais faire

- Changer `APK = 21` ou modifier `source/android/` sans raison : ça obligerait tout le monde à réinstaller l'APK.
- Mettre un jeton, un mot de passe ou le fichier `release.jks` dans ce dépôt (il est public).
- Supprimer `server/` ou renommer le Worker Cloudflare : toutes les données du groupe sont dedans.

## L'APK (seulement si un jour c'est vraiment nécessaire)

Le fichier de signature `release.jks` et son mot de passe ne sont **pas** dans le dépôt : garde-les en privé.
Pour reconstruire : placer `release.jks` dans `source/android/`, puis
`OFQ_KS_PASS=<mot de passe> gradle assembleRelease` (Android SDK nécessaire).
Sans ce fichier, un nouvel APK ne pourrait pas remplacer l'ancien sur les téléphones.
