// Tiny static server. Serves public/ under /twang/ as on GitHub Pages. node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../public/', import.meta.url)), port = Number(process.argv[2]) || 4171;
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!p.startsWith('/twang/')) { r.writeHead(302, { location: '/twang/' }).end(); return; }
  p = normalize(join(root, p.slice(7) || 'index.html'));
  try {
    if (!p.startsWith(root.endsWith(sep) ? root : root + sep)) throw 0;
    const b = await readFile(p);
    r.writeHead(200, { 'content-type': type[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b);
  } catch { r.writeHead(404).end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/twang/`));
