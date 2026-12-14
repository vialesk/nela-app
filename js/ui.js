// Piezas de interfaz compartidas. Todo el texto entra como nodo de texto, nunca como HTML.
import { icono } from './iconos.js';

/** h('button', { class: 'x', onclick: f }, 'Texto', nodo, null) */
export function h(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...hijos.flat(Infinity).filter((x) => x != null && x !== false));
  return el;
}

/** Botón que no acepta doble toque mientras trabaja y avisa si algo falla. `foco` lo identifica entre redibujos. */
export function boton(texto, accion, { clase = '', foco, ...props } = {}) {
  const b = h('button', {
    type: 'button', class: `boton ${clase}`, 'data-foco': foco, ...props,
    onclick: async () => {
      if (b.getAttribute('aria-disabled') === 'true') return;
      b.setAttribute('aria-disabled', 'true');
      try {
        await accion();
      } catch (e) {
        console.error(e);
        avisar('No se pudo completar. Intente de nuevo.');
      } finally {
        b.removeAttribute('aria-disabled');
      }
    },
  }, texto);
  return b;
}

export const titulo = (texto, ...extra) => h('header', { class: 'titulo' }, h('h1', { tabindex: '-1' }, texto), extra);

export const volver = (ruta, texto) => h('a', { class: 'volver', href: ruta }, icono('atras'), texto);

let temporizador;
export function avisar(texto, accion) {
  const zona = document.getElementById('avisos');
  clearTimeout(temporizador);
  const cerrar = () => zona.replaceChildren();
  zona.replaceChildren(h('div', { class: 'toast' }, h('span', {}, texto),
    accion && boton(accion.texto, async () => { cerrar(); await accion.hacer(); })));
  if (!accion?.fijo) temporizador = setTimeout(cerrar, 4000);
}

const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Cambia la pantalla con View Transitions si el navegador las tiene y la persona no pidió menos movimiento.
 * Sin soporte, el cambio ocurre igual, sin animación. `tipo`: push, pop o fundido.
 */
export function conTransicion(cambiar, tipo = 'fundido') {
  if (typeof document.startViewTransition !== 'function' || sinMovimiento.matches || document.visibilityState !== 'visible') {
    cambiar();
    return;
  }
  const raiz = document.documentElement;
  raiz.classList.remove('vt-push', 'vt-pop', 'vt-fundido');
  raiz.classList.add(`vt-${tipo}`);
  const transicion = document.startViewTransition(cambiar);
  vigente = transicion;
  transicion.updateCallbackDone.catch((e) => console.error(e));
  transicion.ready.catch(() => {}); // se salta si empieza otra; el cambio igual ocurre
  transicion.finished.catch(() => {}).finally(() => {
    if (vigente === transicion) raiz.classList.remove('vt-push', 'vt-pop', 'vt-fundido');
  });
}
let vigente = null;

/** Devuelve el foco al control que abrió la hoja; si la pantalla se redibujó, al que lo reemplazó. */
function devolverFoco({ origen, foco, nombre }) {
  if (document.activeElement && document.activeElement !== document.body) return;
  const destino = origen?.isConnected ? origen
    : (foco && document.querySelector(`[data-foco="${CSS.escape(foco)}"]`))
      || (nombre && [...document.querySelectorAll('[aria-label]')].find((e) => e.getAttribute('aria-label') === nombre));
  destino?.focus?.({ preventScroll: true });
}

/**
 * Abre un <dialog> como hoja que sube desde abajo. Escape o deslizar hacia abajo la cierran con `alCancelar`.
 * El foco entra a la hoja (showModal) y vuelve al control que la abrió. Devuelve cerrar(valor).
 */
function abrirHoja(d, alCancelar) {
  const activo = document.activeElement;
  const origen = { origen: activo, foco: activo?.dataset?.foco, nombre: activo?.getAttribute?.('aria-label') };
  d.classList.add('sheet');
  d.prepend(h('div', { class: 'manija', 'aria-hidden': 'true' }));
  let cerrando = false;
  const cerrar = (valor) => {
    if (cerrando) return;
    cerrando = true;
    if (sinMovimiento.matches) { d.close(valor); return; }
    d.classList.remove('arrastrando');
    d.style.transform = '';
    d.classList.add('cerrando');
    setTimeout(() => d.close(valor), 220);
  };
  d.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(alCancelar); });
  d.addEventListener('close', () => {
    d.remove();
    // El foco vuelve después de que quien abrió la hoja termine de redibujar.
    setTimeout(() => devolverFoco(origen), 0);
    setTimeout(() => devolverFoco(origen), 300);
  }, { once: true });

  // Deslizar hacia abajo para cerrar, desde cualquier parte que no sea un control.
  let inicio = null;
  d.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, textarea, a, select, label')) return;
    inicio = { y: e.clientY, t: e.timeStamp, dy: 0 };
    d.setPointerCapture(e.pointerId);
    d.classList.add('arrastrando');
  });
  d.addEventListener('pointermove', (e) => {
    if (!inicio) return;
    inicio.dy = Math.max(0, e.clientY - inicio.y);
    d.style.transform = `translateY(${inicio.dy}px)`;
  });
  const soltar = (e) => {
    if (!inicio) return;
    const { dy, t } = inicio;
    inicio = null;
    d.classList.remove('arrastrando');
    if (dy > 90 || dy / Math.max(1, e.timeStamp - t) > 0.6) cerrar(alCancelar);
    else d.style.transform = '';
  };
  d.addEventListener('pointerup', soltar);
  d.addEventListener('pointercancel', soltar);

  document.body.append(d);
  d.showModal();
  return cerrar;
}

/** Hoja propia de confirmación. Resuelve true o false. El foco empieza en Cancelar. */
export function confirmar({ titulo: t, texto, si, peligro = false }) {
  return new Promise((resolver) => {
    const d = h('dialog', { 'aria-labelledby': 'modal-titulo', onclose: () => resolver(d.returnValue === 'si') },
      h('h2', { id: 'modal-titulo' }, t), h('p', {}, texto),
      h('div', { class: 'acciones' },
        h('button', { type: 'button', class: `boton ${peligro ? 'peligro' : 'principal'}`, onclick: () => cerrar('si') }, si),
        h('button', { type: 'button', class: 'boton', autofocus: true, onclick: () => cerrar('no') }, 'Cancelar')));
    const cerrar = abrirHoja(d, 'no');
  });
}

/** Modal para escribir un texto corto. Resuelve el texto, o null si se cancela. `validar` devuelve un error o null. */
export function pedirTexto({ titulo: t, texto, si, validar = () => null }) {
  return new Promise((resolver) => {
    let resultado = null;
    const campo = h('input', { type: 'text', 'aria-label': 'Nombre', autocomplete: 'off', maxlength: 80 });
    const error = h('p', { class: 'error', role: 'alert' });
    const enviar = (e) => {
      e.preventDefault();
      const valor = campo.value.replace(/\s+/g, ' ').trim();
      error.textContent = valor ? validar(valor) ?? '' : 'Escriba un nombre.';
      if (error.textContent) return;
      resultado = valor;
      cerrar();
    };
    const d = h('dialog', { 'aria-labelledby': 'modal-titulo', onclose: () => resolver(resultado) },
      h('form', { onsubmit: enviar }, h('h2', { id: 'modal-titulo' }, t), h('p', { class: 'suave' }, texto), campo, error,
        h('div', { class: 'acciones' },
          h('button', { type: 'submit', class: 'boton principal' }, si),
          h('button', { type: 'button', class: 'boton', onclick: () => cerrar() }, 'Cancelar'))));
    const cerrar = abrirHoja(d, undefined);
    campo.focus();
  });
}

const ESTADOS_OPCION = { lista: ['✅', 'Lista'], falta_uno: ['⚠️', 'Falta 1'], faltan_varios: ['❌', 'Faltan varios'] };
export const ESTADOS_INGREDIENTE = { hay: ['✅', 'Hay'], poco: ['🟡', 'Poco'], no_hay: ['❌', 'No hay'], sin_revisar: ['❔', 'Sin revisar'] };

const etiqueta = ([emoji, texto], estado) => h('span', { class: `etiqueta e-${estado}` }, icono(emoji), texto);
export const etiquetaOpcion = (estado) => etiqueta(ESTADOS_OPCION[estado], estado);
export const etiquetaIngrediente = (estado) => etiqueta(ESTADOS_INGREDIENTE[estado], estado);

const nombres = (lista) => lista.map((i) => i.nombre.toLowerCase()).join(', ');

/** Líneas que explican el estado: qué falta, qué falta revisar, qué queda poco y qué hay que preparar. */
export function detalleEstado({ faltantes, pocos, preparar }) {
  const lineas = [
    ['Falta', faltantes.filter((f) => f.estado === 'no_hay')],
    ['Sin revisar', faltantes.filter((f) => f.estado === 'sin_revisar')],
    ['Queda poco', pocos],
    ['Hay que preparar', preparar],
  ];
  return lineas.filter(([, l]) => l.length).map(([t, l]) => h('p', { class: 'suave' }, `${t}: ${nombres(l)}`));
}
