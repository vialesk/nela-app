// Arranque, navegación por pestañas y service worker.
import { actualizarPlan, cargarDatos, estado } from './estado.js';
import { mantenerEncendida, pintar } from './entreno-activo.js';
import { avisar, boton, conTransicion, h } from './ui.js';
import { icono } from './iconos.js';
import { vistaHoy } from './vistas/hoy.js';
import { vistaAhora, vistaComidas, vistaOpcion } from './vistas/comidas.js';
import { vistaAlacena, vistaRevisar } from './vistas/alacena.js';
import { vistaCompras } from './vistas/compras.js';
import { vistaCorregirEntreno } from './vistas/corregir-entreno.js';
import { vistaProgreso } from './vistas/progreso.js';
import { vistaGym, vistaSesion } from './vistas/gym.js';
import { vistaEntreno, vistaTerminar } from './vistas/entreno.js';
import { vistaEjercicio, vistaHistorial } from './vistas/historial.js';
import { vistaEditarRutina } from './vistas/editar-rutina.js';
import { vistaAjustes } from './vistas/ajustes.js';

// `texto`: cómo se llama la pantalla en el enlace «volver» de un detalle.
// `desde`: pestañas desde las que se abre un detalle; «volver» regresa a esa pantalla.
const RUTAS = {
  hoy: { vista: vistaHoy, pestana: 'hoy', texto: 'Hoy' },
  ajustes: { vista: vistaAjustes, pestana: 'hoy' },
  progreso: { vista: vistaProgreso, pestana: 'hoy' },
  comidas: { vista: vistaComidas, pestana: 'comidas', texto: 'Comidas' },
  ahora: { vista: vistaAhora, pestana: 'comidas', texto: '¿Qué puedo comer ahora?' },
  opcion: { vista: vistaOpcion, desde: ['hoy', 'comidas'] },
  alacena: { vista: vistaAlacena, pestana: 'alacena' },
  revisar: { vista: vistaRevisar, pestana: 'alacena' },
  compras: { vista: vistaCompras, pestana: 'alacena' },
  gym: { vista: vistaGym, pestana: 'gym' },
  sesion: { vista: vistaSesion, pestana: 'gym', texto: 'Sesión' },
  editar: { vista: vistaEditarRutina, pestana: 'gym' },
  entreno: { vista: vistaEntreno, pestana: 'gym', texto: 'Entreno en curso' },
  terminar: { vista: vistaTerminar, pestana: 'gym' },
  historial: { vista: vistaHistorial, pestana: 'gym', texto: 'Entreno' },
  ejercicio: { vista: vistaEjercicio, pestana: 'gym', desde: ['gym'] },
  corregir: { vista: vistaCorregirEntreno, pestana: 'gym' },
};

const contenedor = document.getElementById('vista');
const barra = document.getElementById('barra');
const [barraIzq, barraTitulo, barraDer] = barra.children;
let observador = null;

// Pestañas: ícono y nombre. La activa muestra el nombre; las demás lo guardan para lectores de pantalla.
const pestanas = document.getElementById('pestanas');
for (const a of pestanas.querySelectorAll('a[data-icono]')) {
  a.replaceChildren(icono(a.dataset.icono), h('span', { class: 'nombre-pestana' }, a.textContent.trim()));
}

/** Con texto grande el nombre de la pestaña activa puede no caber: entonces se muestran solo íconos. */
function ajustarPestanas() {
  pestanas.classList.remove('solo-iconos');
  const activa = pestanas.querySelector('a[aria-current]');
  const nombre = activa?.querySelector('.nombre-pestana');
  if (!nombre) return;
  // Se calcula con el estilo y no con el ancho actual, que puede estar a mitad de la animación.
  const px = (v) => parseFloat(v) || 0;
  const estilo = getComputedStyle(pestanas);
  const ea = getComputedStyle(activa);
  const ico = activa.querySelector('.ico').getBoundingClientRect().width;
  const inactiva = 48; // ancho fijo de una pestaña inactiva en css/app.css
  const otras = pestanas.children.length - 1;
  const espacio = pestanas.clientWidth - px(estilo.paddingLeft) - px(estilo.paddingRight) - px(estilo.columnGap) * otras - inactiva * otras;
  const necesita = ico + nombre.scrollWidth + px(ea.paddingLeft) + px(ea.paddingRight) + 0.45 * px(getComputedStyle(document.documentElement).fontSize); // el hueco .45rem entre ícono y nombre
  pestanas.classList.toggle('solo-iconos', necesita > espacio + 0.5);
}
new ResizeObserver(() => ajustarPestanas()).observe(pestanas);

/**
 * Barra superior al estilo iOS: «volver» y las acciones del título pasan a la barra;
 * cuando el título grande se esconde bajo ella, aparece el título compacto sobre vidrio.
 */
function montarBarra() {
  barraIzq.replaceChildren(...contenedor.querySelectorAll(':scope > .volver'));
  const cabecera = contenedor.querySelector(':scope > .titulo');
  barraDer.replaceChildren(...(cabecera ? [...cabecera.children].filter((e) => e.tagName !== 'H1') : []));
  const h1 = contenedor.querySelector('h1');
  barraTitulo.textContent = h1?.textContent ?? '';
  document.body.classList.toggle('sin-barra', Boolean(contenedor.querySelector('.cabecera')));
  observador?.disconnect();
  document.body.classList.remove('compacta');
  if (!h1 || !('IntersectionObserver' in window)) return;
  observador = new IntersectionObserver(([e]) => {
    document.body.classList.toggle('compacta', !e.isIntersecting && e.boundingClientRect.top < e.rootBounds.top + 1);
  }, { rootMargin: `-${barra.offsetHeight}px 0px 0px 0px` });
  observador.observe(h1);
}

// Profundidad de cada pantalla, para animar «push» al entrar a un detalle y «pop» al volver.
const RAICES = new Set(['hoy', 'comidas', 'alacena', 'compras', 'gym']);
const DETALLES = new Set(['opcion', 'ejercicio', 'editar', 'corregir', 'terminar']);
const profundidad = (r) => (RAICES.has(r.nombre) ? 0 : DETALLES.has(r.nombre) || (r.nombre === 'historial' && r.parametro) ? 2 : 1);
function direccion(desde, hacia) {
  if (!desde) return null;
  if ((desde.pestana ?? 'x') !== (hacia.pestana ?? desde.pestana)) return 'fundido';
  const [a, b] = [profundidad(desde), profundidad(hacia)];
  return b > a ? 'push' : b < a ? 'pop' : 'fundido';
}
const posiciones = new Map(); // ruta -> scroll, para volver al mismo lugar desde un detalle
let rutaActual = null;
let anterior = null; // pantalla desde la que se abrió un detalle

function leerRuta() {
  const [, nombre, codificado] = location.hash.split('/');
  let parametro = codificado;
  try { parametro = codificado && decodeURIComponent(codificado); } catch { /* enlace mal escrito: se usa tal cual */ }
  return Object.hasOwn(RUTAS, nombre ?? '') ? { nombre, parametro, ...RUTAS[nombre] } : { nombre: 'hoy', ...RUTAS.hoy };
}

function dibujar({ enfocarTitulo = false } = {}) {
  if (!estado.plan) return;
  const ruta = leerRuta();
  const pestana = ruta.pestana ?? anterior?.pestana ?? 'comidas';
  const foco = contenedor.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
  const y = scrollY;
  contenedor.replaceChildren(...ruta.vista({ parametro: ruta.parametro, anterior, redibujar: dibujar, ir }).flat(Infinity).filter(Boolean));
  for (const a of document.querySelectorAll('#pestanas a')) {
    if (a.hash === `#/${pestana}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  scrollTo(0, enfocarTitulo ? 0 : y);
  const destino = enfocarTitulo ? contenedor.querySelector('h1') : foco && contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`);
  destino?.focus({ preventScroll: true });
  montarBarra();
  ajustarPestanas();
  pintar();
  mantenerEncendida(ruta.nombre === 'entreno');
}

/** Navega desde código y empieza arriba. */
function ir(ruta) {
  posiciones.delete(ruta);
  location.hash = ruta;
}

function navegar() {
  const ruta = leerRuta();
  const tipo = direccion(rutaActual, ruta);
  if (ruta.desde && rutaActual?.nombre !== ruta.nombre) anterior = rutaActual?.texto && ruta.desde.includes(rutaActual.pestana) ? rutaActual : null;
  rutaActual = { ...ruta, ruta: location.hash || '#/hoy' };
  const actual = rutaActual;
  const mostrar = () => {
    dibujar({ enfocarTitulo: true });
    const y = posiciones.get(actual.ruta);
    if (y != null) scrollTo(0, y);
    else contenedor.querySelector('[data-pendiente]')?.scrollIntoView(); // retoma el entreno donde iba
  };
  if (tipo) conTransicion(mostrar, tipo);
  else mostrar();
}

history.scrollRestoration = 'manual';
addEventListener('hashchange', navegar);
document.addEventListener('click', (e) => {
  const enlace = e.target.closest('a[href^="#/"]');
  if (!enlace || !rutaActual) return;
  posiciones.set(rutaActual.ruta, scrollY);
  // Solo «volver» y «retomar» conservan la posición; las demás entradas empiezan arriba.
  if (!enlace.matches('.volver, [data-conservar]')) posiciones.delete(enlace.hash);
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
    // La app instalada abre sin ruta: si hay un entreno a medias, vuelve directo a él.
    if (!location.hash && estado.activo) history.replaceState(null, '', '#/entreno');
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
