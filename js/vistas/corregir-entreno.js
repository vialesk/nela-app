import { borrarEntreno, estado, guardarEntreno } from '../estado.js';
import { ordenarEntreno, problemaEntreno } from '../logic/entreno.js';
import { leerNumero } from '../logic/objetivo.js';
import { avisar, boton, confirmar, h, titulo, volver } from '../ui.js';
import { fechaTexto } from './gym-comun.js';
import { icono } from '../iconos.js';

const COLUMNAS = {
  reps: [['kg', 'kg'], ['reps', 'Reps', true], ['rir', 'RIR', true]],
  tiempo: [['seg', 'Segundos', true]],
  cardio: [['min', 'Minutos'], ['km', 'km']],
};

let borrador = null; // copia del entreno que se corrige

/** Modal propio; tras borrar vuelve al historial. */
export async function pedirBorrar(entreno, ir) {
  const si = await confirmar({
    titulo: '¿Borrar este entreno?', peligro: true, si: 'Borrar',
    texto: `${entreno.nombre} del ${fechaTexto(entreno.fecha)}. «Anterior», los récords y la siguiente sesión se calculan de nuevo sin él. No se puede deshacer.`,
  });
  if (!si) return;
  await borrarEntreno(entreno.inicio);
  borrador = null;
  ir('#/historial');
  avisar('Entreno borrado.');
}

function entrada(fila, [campo, texto, entero]) {
  const el = h('input', {
    type: 'text', inputmode: entero ? 'numeric' : 'decimal', autocomplete: 'off', 'aria-label': `${texto}, serie ${fila.serie}`,
    onfocus: () => el.select(),
    oninput: () => {
      const v = leerNumero(el.value, { entero });
      fila[campo] = v; // NaN queda marcado y no deja guardar
      if (Number.isNaN(v)) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    },
  });
  el.value = fila[campo] ?? '';
  return el;
}

export function vistaCorregirEntreno({ parametro, redibujar, ir }) {
  const original = estado.entrenos.find((e) => e.inicio === parametro);
  if (!original) return [volver('#/historial', 'Historial'), titulo('Entreno no encontrado')];
  if (borrador?.inicio !== original.inicio) borrador = structuredClone(original);
  const b = borrador;
  const error = h('p', { class: 'error', role: 'alert' });
  const detalle = `#/historial/${original.inicio}`;

  return [
    volver(detalle, 'Entreno'), titulo('Corregir entreno'), h('p', { class: 'fecha' }, `${b.nombre} · ${fechaTexto(b.fecha)}`),
    b.ejercicios.map((e, i) => h('section', { class: 'tarjeta ejercicio' }, h('h2', {}, e.nombre),
      e.filas.length === 0 ? h('p', { class: 'suave' }, 'Sin series: al guardar se quita del entreno.') : h('table', {},
        h('thead', {}, h('tr', {}, ['Serie', ...COLUMNAS[e.tipo].map((c) => c[1]), 'Quitar'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, e.filas.map((f, n) => h('tr', {}, h('th', { scope: 'row' }, String(n + 1)),
          COLUMNAS[e.tipo].map((c) => h('td', {}, entrada(f, c))),
          h('td', {}, boton(icono('cerrar'), () => { e.filas.splice(n, 1); redibujar(); }, {
            clase: 'marca', foco: `${i}-${n}-quitar`, 'aria-label': `Quitar serie ${n + 1} de ${e.nombre}`,
          })))))),
      (() => {
        const nota = h('textarea', { rows: 2, placeholder: 'Nota', maxlength: 500, 'aria-label': `Nota de ${e.nombre}`, oninput: () => { e.nota = nota.value; } });
        nota.value = e.nota;
        return nota;
      })(),
      e.filas.length > 0 && boton('Quitar ejercicio', () => { e.filas = []; redibujar(); }, { clase: 'peligro', foco: `${i}-quitar` }))),
    error,
    boton('Guardar cambios', async () => {
      const limpio = ordenarEntreno(b);
      if (!limpio.ejercicios.length) {
        error.textContent = 'Quedó sin series. Si quiere quitarlo del historial, use «Borrar entreno».';
        return;
      }
      const problema = problemaEntreno(limpio);
      error.textContent = problema ?? '';
      if (problema) return;
      await guardarEntreno(limpio);
      borrador = null;
      ir(detalle);
      avisar('Entreno corregido.');
    }, { clase: 'principal' }),
    boton('Cancelar', () => { borrador = null; ir(detalle); }),
    boton('Borrar entreno', () => pedirBorrar(original, ir), { clase: 'peligro' }),
  ];
}
