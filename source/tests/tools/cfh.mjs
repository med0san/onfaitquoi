export async function handle(url, method, headers, body) {
  const u = url.replace(/^https:\/\/[^/]+\/api\//, "http://127.0.0.1:8787/api/");
  const h = {}; for (const [k, v] of Object.entries(headers || {})) if (!/^(host|origin|referer|user-agent|sec-|accept-encoding)/i.test(k)) h[k] = v;
  const r = await fetch(u, { method, headers: h, body: ['GET','HEAD'].includes(method) ? undefined : body });
  const hd = {}; r.headers.forEach((v, k) => { if (!/content-encoding|transfer-encoding|content-length/.test(k)) hd[k] = v; });
  return { status: r.status, headers: hd, body: Buffer.from(await r.arrayBuffer()) };
}
