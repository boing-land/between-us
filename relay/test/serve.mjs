// One local address for the end-to-end test: the scratch copy of the app, and ./sync.php answered by the relay in Miniflare.
//   node test/serve.mjs [port] [www folder]      then open http://127.0.0.1:<port>/between-us/try/
// The www folder defaults to the scratch copy; give the site's built www folder to test the built copy as it is.
// Local only: listens on 127.0.0.1, nothing goes online.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { relay, ROOT } from './mf.mjs';

const PORT = Number(process.argv[2] || 8791);
const WWW = path.resolve(process.argv[3] || path.join(ROOT, 'scratch', 'www'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain' };
const mf = relay();
await mf.ready;
let calls = 0;
const counts = {};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  try {
    if (url.pathname.endsWith('/sync.php')) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const r = await mf.dispatchFetch(url.href, { method: req.method, headers: { 'Content-Type': req.headers['content-type'] || '' },
        body: req.method === 'POST' ? Buffer.concat(chunks) : undefined });
      calls++; const key = `${url.searchParams.get('action')} ${r.status}`; counts[key] = (counts[key] || 0) + 1;
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    if (url.pathname === '/__counts') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ calls, counts })); return; }
    let file = path.normalize(path.join(WWW, decodeURIComponent(url.pathname)));
    if (!file.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
server.listen(PORT, '127.0.0.1', () => console.log(`ready http://127.0.0.1:${PORT}/between-us/try/`));
const close = async () => { server.close(); await mf.dispose(); process.exit(0); };
process.on('SIGINT', close); process.on('SIGTERM', close);
