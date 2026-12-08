// Piezas de interfaz compartidas. Todo el texto entra como nodo de texto, nunca como HTML.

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

export const volver = (ruta, texto) => h('a', { class: 'volver', href: ruta }, `‹ ${texto}`);

let temporizador;
export function avisar(texto, accion) {
  const zona = document.getElementById('avisos');
  clearTimeout(temporizador);
  const cerrar = () => zona.replaceChildren();
  zona.replaceChildren(h('div', { class: 'toast' }, h('span', {}, texto),
    accion && boton(accion.texto, async () => { cerrar(); await accion.hacer(); })));
  if (!accion?.fijo) temporizador = setTimeout(cerrar, 4000);
}

/** Modal propio de confirmación. Resuelve true o false. */
export function confirmar({ titulo: t, texto, si, peligro = false }) {
  return new Promise((resolver) => {
    const d = h('dialog', { 'aria-labelledby': 'modal-titulo', onclose: () => { resolver(d.returnValue === 'si'); d.remove(); } },
      h('h2', { id: 'modal-titulo' }, t), h('p', {}, texto),
      h('div', { class: 'fila' },
        h('button', { type: 'button', class: 'boton', onclick: () => d.close('no') }, 'Cancelar'),
        h('button', { type: 'button', class: `boton ${peligro ? 'peligro' : 'principal'}`, onclick: () => d.close('si') }, si)));
    document.body.append(d);
    d.showModal();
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
      d.close();
    };
    const d = h('dialog', { 'aria-labelledby': 'modal-titulo', onclose: () => { resolver(resultado); d.remove(); } },
      h('form', { onsubmit: enviar }, h('h2', { id: 'modal-titulo' }, t), h('p', { class: 'suave' }, texto), campo, error,
        h('div', { class: 'fila' },
          h('button', { type: 'button', class: 'boton', onclick: () => d.close() }, 'Cancelar'),
          h('button', { type: 'submit', class: 'boton principal' }, si))));
    document.body.append(d);
    d.showModal();
    campo.focus();
  });
}

const ESTADOS_OPCION = { lista: ['✅', 'Lista'], falta_uno: ['⚠️', 'Falta 1'], faltan_varios: ['❌', 'Faltan varios'] };
export const ESTADOS_INGREDIENTE = { hay: ['✅', 'Hay'], poco: ['🟡', 'Poco'], no_hay: ['❌', 'No hay'], sin_revisar: ['❔', 'Sin revisar'] };

const etiqueta = ([icono, texto], estado) => h('span', { class: `etiqueta e-${estado}` }, h('span', { 'aria-hidden': 'true' }, icono), ` ${texto}`);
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
