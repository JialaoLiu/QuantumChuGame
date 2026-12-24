// node tools/serve.mjs [端口]：本机试玩
import { createServer } from 'node:http'; import { createReadStream, statSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), port = +process.argv[2] || 8824;
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.md': 'text/plain; charset=utf-8' };
createServer((q, s) => {
  try {
    if (q.method !== 'GET' && q.method !== 'HEAD') throw 0;
    let p = decodeURIComponent(new URL(q.url, 'http://localhost').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p), t = type[path.extname(f)], st = f.startsWith(root) && t && statSync(f); if (!st || !st.isFile()) throw 0;
    s.writeHead(200, { 'content-type': t, 'content-length': st.size, 'cache-control': 'no-cache' }); if (q.method === 'HEAD') return s.end(); createReadStream(f).on('error', () => s.destroy()).pipe(s);
  } catch { s.writeHead(404).end('404'); }
}).listen(port, 'localhost', () => console.log(`http://localhost:${port}/`));
