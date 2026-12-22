// node tools/serve.mjs [端口] : 局域网试玩
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { join, normalize, extname } from 'node:path';
const root = new URL('..', import.meta.url).pathname, type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf' };
createServer(async (q, s) => { try { let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'; if (!type[extname(p)] || p.includes('..')) throw 0; s.writeHead(200, { 'content-type': type[extname(p)], 'cache-control': 'no-cache' }).end(await readFile(join(root, p))); } catch { s.writeHead(404).end('404'); } }).listen(+process.argv[2] || 8270, '0.0.0.0');
