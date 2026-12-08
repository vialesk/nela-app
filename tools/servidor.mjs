// Servidor estático para probar en la computadora. Uso: npm run servir
// Sirve en /nela-app/, igual que GitHub Pages, para detectar rutas absolutas.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = normalize(fileURLToPath(new URL('..', import.meta.url)));
const BASE = '/nela-app/';
const PUERTO = Number(process.env.PORT ?? 8080);
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png',
};

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (!pathname.startsWith(BASE)) return res.writeHead(302, { location: BASE }).end();
  try {
    const ruta = normalize(join(RAIZ, decodeURIComponent(pathname.slice(BASE.length)) || 'index.html'));
    if (!ruta.startsWith(RAIZ) || ruta.includes(`${sep}.`)) throw new Error('fuera del proyecto');
    const cuerpo = await readFile(ruta);
    res.writeHead(200, { 'content-type': TIPOS[extname(ruta)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(cuerpo);
  } catch {
    res.writeHead(404).end('No encontrado');
  }
}).listen(PUERTO, '127.0.0.1', () => console.log(`http://localhost:${PUERTO}${BASE}`));
