# Poste la dernière entrée du CHANGELOG (src/extra.js) dans le salon Discord #update-log.
# Utilisation : OFQ_ADMIN=<ton jeton admin> python3 postupd.py
import json, os, subprocess, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
js = 'const s=require("fs").readFileSync(process.argv[1],"utf8");const i=s.indexOf("const CHANGELOG = [");const j=s.indexOf("\\n];",i);const c=eval(s.slice(i+18,j+3))[0];console.log(JSON.stringify(`## 🆕 Version ${c.v} · ${c.d}\\n**${c.t}**\\n`+c.items.map(x=>"• "+x).join("\\n")))'
msg = json.loads(subprocess.run(['node', '-e', js, os.path.join(HERE, 'src/extra.js')], capture_output=True, text=True).stdout)
tok = os.environ['OFQ_ADMIN']
req = urllib.request.Request('https://onfaitquoi.mohamedetsonordinateur.workers.dev/api/discord?step=upd&tok=' + tok, data=json.dumps({'t': msg[:1990]}).encode(), headers={'content-type': 'application/json', 'user-agent': 'curl/8'}, method='POST')
print(urllib.request.urlopen(req).read().decode())
