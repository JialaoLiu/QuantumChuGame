import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
createServer((req, res) => {
  const thumb = req.url.split('?')[0].match(/^\/thumbs\/(market|classroom|beach|zoo|bistro|wedding)\.webp$/);
  if (thumb) {
    try {
      const body = readFileSync(new URL('thumbs/' + thumb[1] + '.webp', import.meta.url));
      res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400', 'Content-Length': body.length });
      return res.end(body);
    } catch {}
  }
  if (req.url !== '/' && req.url !== '/index.html') {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(readFileSync(new URL('index.html', import.meta.url)));
}).listen(8817, '0.0.0.0');
