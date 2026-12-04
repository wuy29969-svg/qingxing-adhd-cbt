import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = new URL('../website/', import.meta.url);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const allowed = new Set(['index.html','style.css','app.js','motion.js','start-training.js','backup.js','pwa.js','sw.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/mark.svg','vendor/motion-14.14.0.js']);
export function createServer() {
  return http.createServer(async (req,res) => {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405, {Allow:'GET, HEAD'}); res.end(); return; }
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!allowed.has(file)) { res.writeHead(404); res.end(); return; }
    try {
      const body = await readFile(new URL(file,root));
      res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-cache','X-Clear-Step-Asset':'19','X-Content-Type-Options':'nosniff',...(file==='sw.js'?{'Service-Worker-Allowed':'/'}:{})});
      res.end(req.method==='HEAD'?undefined:body);
    } catch { res.writeHead(404); res.end(); }
  });
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 4173);
  createServer().listen(port, process.env.HOST || '127.0.0.1', () => console.log('清行: http://127.0.0.1:'+port));
}
