pkill -f "wrangler dev" ; pkill -f workerd; sleep 1
cd /home/claude/gh/onfaitquoi/server && rm -rf .wrangler/state
(npx wrangler dev --port 8787 --ip 127.0.0.1 > /tmp/wd.log 2>&1 &)
for i in $(seq 1 30); do curl -s -o /dev/null localhost:8787/ && break; sleep 1; done
