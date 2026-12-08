// Arranque, navegación por pestañas y service worker.
import { actualizarPlan, cargarDatos, estado } from './estado.js';
import { avisar, boton, h } from './ui.js';
import { vistaHoy } from './vistas/hoy.js';
import { vistaAhora, vistaComidas, vistaOpcion } from './vistas/comidas.js';
import { vistaAlacena, vistaRevisar } from './vistas/alacena.js';
import { vistaGym } from './vistas/gym.js';
import { vistaAjustes } from './vistas/ajustes.js';

// `texto`: cómo se llama la pantalla en el enlace «volver» del detalle de una opción.
const RUTAS = {
  hoy: { vista: vistaHoy, pestana: 'hoy', texto: 'Hoy' },
  ajustes: { vista: vistaAjustes, pestana: 'hoy' },
  comidas: { vista: vistaComidas, pestana: 'comidas', texto: 'Comidas' },
  ahora: { vista: vistaAhora, pestana: 'comidas', texto: '¿Qué puedo comer ahora?' },
  opcion: { vista: vistaOpcion },
  alacena: { vista: vistaAlacena, pestana: 'alacena' },
  revisar: { vista: vistaRevisar, pestana: 'alacena' },
  gym: { vista: vistaGym, pestana: 'gym' },
};

const contenedor = document.getElementById('vista');
const posiciones = new Map(); // ruta -> scroll, para volver al mismo lugar desde un detalle
let rutaActual = null;
let anterior = null; // pantalla desde la que se abrió el detalle de una opción

function leerRuta() {
  const [, nombre, parametro] = location.hash.split('/');
  return Object.hasOwn(RUTAS, nombre ?? '') ? { nombre, parametro, ...RUTAS[nombre] } : { nombre: 'hoy', ...RUTAS.hoy };
}

function dibujar({ enfocarTitulo = false } = {}) {
  if (!estado.plan) return;
  const ruta = leerRuta();
  const pestana = ruta.pestana ?? anterior?.pestana ?? 'comidas';
  const foco = contenedor.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
  const y = scrollY;
  contenedor.replaceChildren(...ruta.vista({ parametro: ruta.parametro, anterior, redibujar: dibujar }).flat(Infinity).filter(Boolean));
  for (const a of document.querySelectorAll('#pestanas a')) {
    if (a.hash === `#/${pestana}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  scrollTo(0, enfocarTitulo ? 0 : y);
  const destino = enfocarTitulo ? contenedor.querySelector('h1') : foco && contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`);
  destino?.focus({ preventScroll: true });
}

function navegar() {
  const ruta = leerRuta();
  if (ruta.nombre === 'opcion' && rutaActual?.texto) anterior = rutaActual;
  rutaActual = { ...ruta, ruta: location.hash || '#/hoy' };
  dibujar({ enfocarTitulo: true });
  scrollTo(0, posiciones.get(rutaActual.ruta) ?? 0);
}

history.scrollRestoration = 'manual';
addEventListener('hashchange', navegar);
document.addEventListener('click', (e) => {
  const enlace = e.target.closest('a[href^="#/"]');
  if (!enlace || !rutaActual) return;
  posiciones.set(rutaActual.ruta, scrollY);
  // Solo «volver» conserva la posición; las demás entradas empiezan arriba.
  if (!enlace.classList.contains('volver')) posiciones.delete(enlace.hash);
  if (enlace.hash === location.hash) scrollTo(0, 0);
});

async function refrescarPlan() {
  const resultado = await actualizarPlan();
  if (resultado !== 'igual') dibujar();
  if (resultado === 'version_nueva') avisar('Su plan se actualizó. Sus datos siguen igual.');
}

async function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  let recargar = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recargar) location.reload(); });
  const registro = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const ofrecer = (sw) => avisar('Hay una versión nueva de la app.', {
    texto: 'Actualizar', fijo: true, hacer: () => { recargar = true; sw.postMessage('actualizar'); },
  });
  const vigilar = (sw) => sw?.addEventListener('statechange', () => {
    if (sw.state === 'installed' && navigator.serviceWorker.controller) ofrecer(sw);
  });
  if (registro.waiting && navigator.serviceWorker.controller) ofrecer(registro.waiting);
  vigilar(registro.installing);
  registro.addEventListener('updatefound', () => vigilar(registro.installing));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registro.update().catch(() => {});
  });
}

async function iniciar() {
  registrarServiceWorker().catch((e) => console.warn('Sin service worker:', e));
  try {
    await cargarDatos();
    const primeraVez = !estado.plan;
    if (!primeraVez) navegar(); // abre de inmediato con el último plan guardado
    await refrescarPlan();
    if (primeraVez) navegar();
  } catch (e) {
    console.error(e);
    contenedor.replaceChildren(h('h1', {}, 'No se pudo abrir la app'),
      h('p', {}, 'Revise su conexión e intente de nuevo. Sus datos no se han borrado.'),
      boton('Reintentar', () => location.reload(), { clase: 'principal' }));
    return;
  }
  navigator.storage?.persist?.().catch(() => {});
  // Al volver a la app puede ser otro día u otro tiempo de comida.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (leerRuta().nombre !== 'ajustes') dibujar(); // en Ajustes puede haber horas sin guardar
    refrescarPlan().catch((e) => console.warn(e));
  });
}

iniciar();
