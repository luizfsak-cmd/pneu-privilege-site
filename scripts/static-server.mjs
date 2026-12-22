// Serveur statique minimal pour tester `out/` (sans dépendance). Usage: node scripts/static-server.mjs [port] [basePath] [dossier]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const port = Number(process.argv[2] ?? 4173);
const base = process.argv[3] ?? '';
const root = path.resolve(process.argv[4] ?? 'out');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (base) { if (!p.startsWith(base)) { res.writeHead(404); return res.end('404'); } p = p.slice(base.length) || '/'; }
  let file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = path.join(file, 'index.html');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    try { const nf = await readFile(path.join(root, '404.html')); res.writeHead(404, { 'Content-Type': types['.html'] }); res.end(nf); } catch { res.writeHead(404); res.end('404'); }
  }
}).listen(port, () => console.log(`http://localhost:${port}${base}/`));
