# Construit l'appli : colle src/base.html + les fichiers JS en un seul index.html à la racine du dépôt.
# Utilisation : python3 build.py   (depuis le dossier source/)
import json, os, re
BUILD = 89          # version de la page : monte de 1 à chaque mise à jour
APK = 24            # versionCode de l'APK publié (OnFaitQuoi.apk) : monte quand le code Android change
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
FILES = ['vid.js','vid_street.js','tuto.js','sync.js','lab.js','plus.js','street.js','team.js','extra.js','chat.js','tools.js','profile.js','social.js','features.js','more.js','nav.js','update.js','faq.js','demo.js','calls.js','v49.js','v52.js','v60.js','v63.js','v65.js','v66.js','v67.js','v68.js','v74.js','v75.js','v76.js','v77.js','v78.js','v80.js','v81.js','v86.js','v87.js','v88.js','v89.js','v82.js']
s = open(os.path.join(HERE, 'src/base.html'), encoding='utf-8').read()
parts = [open(os.path.join(HERE, 'src', f), encoding='utf-8').read() for f in FILES]
s = s.replace('//@@INJECT\n', '\n'.join(parts) + '\n').replace('@@BUILD@@', str(BUILD))
s = s.replace('"use strict";', '"use strict";\nconst BUILD = %d;' % BUILD, 1)
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(s)
json.dump({"build": BUILD, "force": BUILD, "apk": APK, "apkFile": "OnFaitQuoi.apk", "site": "https://med0san.github.io/onfaitquoi/", "api": "https://onfaitquoi.mohamedetsonordinateur.workers.dev/api/"}, open(os.path.join(ROOT, 'version.json'), 'w'))
# le cache hors ligne suit la version
sw = os.path.join(ROOT, 'sw.js'); t = open(sw, encoding='utf-8').read()
open(sw, 'w', encoding='utf-8').write(re.sub(r'ofq-v\d+', 'ofq-v%d' % BUILD, t))
print(len(s), 'octets · version', BUILD)
