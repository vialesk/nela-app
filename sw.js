// Cambie VERSION en cada release: así los teléfonos descargan los archivos nuevos.
const VERSION = '2.0.0';

// github.io comparte almacenamiento entre proyectos: el prefijo evita tocar cachés ajenas.
const PREFIJO = 'mi-plan-';
const CACHE_APP = `${PREFIJO}app-${VERSION}`;
const CACHE_PLAN = `${PREFIJO}datos`;
const PLAN = 'data/plan.json';
const ESPERA_RED_MS = 4000;

const ARCHIVOS = [
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/app.js',
  'js/db.js',
  'js/entreno-activo.js',
  'js/estado.js',
  'js/iconos.js',
  'js/respaldo.js',
  'js/ui.js',
  'js/logic/carne-roja.js',
  'js/logic/compras.js',
  'js/logic/consumo.js',
  'js/logic/disponibilidad.js',
  'js/logic/entreno.js',
  'js/logic/fechas.js',
  'js/logic/objetivo.js',
  'js/logic/plan.js',
  'js/logic/progreso.js',
  'js/logic/progresion.js',
  'js/logic/respaldo.js',
  'js/logic/rutina.js',
  'js/logic/temporizador.js',
  'js/vistas/ajustes.js',
  'js/vistas/alacena.js',
  'js/vistas/comidas.js',
  'js/vistas/compras.js',
  'js/vistas/comun.js',
  'js/vistas/corregir-entreno.js',
  'js/vistas/editar-rutina.js',
  'js/vistas/entreno.js',
  'js/vistas/gym-comun.js',
  'js/vistas/grafico.js',
  'js/vistas/gym.js',
  'js/vistas/historial.js',
  'js/vistas/hoy.js',
  'js/vistas/progreso.js',
  'js/vistas/unidades.js',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];

const url = (ruta) => new URL(ruta, self.registration.scope).href;
const sinCacheHttp = (ruta) => new Request(url(ruta), { cache: 'reload' });

self.addEventListener('install', (e) => e.waitUntil((async () => {
  await (await caches.open(CACHE_APP)).addAll(ARCHIVOS.map(sinCacheHttp));
  await (await caches.open(CACHE_PLAN)).add(sinCacheHttp(PLAN));
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const nombre of await caches.keys()) {
    if (nombre.startsWith(PREFIJO) && nombre !== CACHE_APP && nombre !== CACHE_PLAN) await caches.delete(nombre);
  }
  await self.clients.claim();
})()));

// La versión nueva espera a que la usuaria toque «Actualizar».
self.addEventListener('message', (e) => { if (e.data === 'actualizar') self.skipWaiting(); });

/** Red primero; si tarda o no hay señal, la copia guardada. */
async function planRedPrimero(request) {
  const cache = await caches.open(CACHE_PLAN);
  const guardado = await cache.match(url(PLAN));
  const red = fetch(request).then(async (r) => {
    if (r.ok && r.headers.get('content-type')?.includes('json')) await cache.put(url(PLAN), r.clone());
    return r;
  });
  if (!guardado) return red;
  const limite = new Promise((r) => { setTimeout(r, ESPERA_RED_MS, guardado); });
  return Promise.race([red.then((r) => (r.ok ? r : guardado), () => guardado), limite]);
}

async function appCachePrimero(request) {
  const cache = await caches.open(CACHE_APP);
  const clave = request.mode === 'navigate' ? url('index.html') : request;
  return (await cache.match(clave, { ignoreSearch: true })) ?? fetch(request);
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(e.request.url.split('?')[0] === url(PLAN) ? planRedPrimero(e.request) : appCachePrimero(e.request));
});
