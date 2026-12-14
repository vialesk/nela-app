import { estado, guardarRutina, restaurarRutina, sesion } from '../estado.js';
import { mover, repetido } from '../logic/entreno.js';
import { leerNumero, objetivoValido } from '../logic/objetivo.js';
import { avisar, boton, confirmar, h, pedirTexto, titulo, volver } from '../ui.js';
import { nota } from './comun.js';
import { icono } from '../iconos.js';

let borrador = null; // cambios sin guardar: { id, original, ejercicios } con los valores como texto

const aTexto = (e) => ({ nombre: e.nombre, series: String(e.series), reps: e.reps, descanso_s: String(e.descanso_s) });

function borradorDe(s) {
  const original = JSON.stringify(s.ejercicios);
  if (borrador?.id !== s.id || borrador.original !== original) borrador = { id: s.id, original, ejercicios: s.ejercicios.map(aTexto) };
  return borrador;
}

/** Devuelve { ejercicios } o { error }. */
function validar(filas) {
  const ejercicios = [];
  for (const f of filas) {
    const series = leerNumero(f.series, { entero: true });
    const descanso = leerNumero(f.descanso_s, { entero: true });
    if (!(series >= 1 && series <= 10)) return { error: `${f.nombre}: anote de 1 a 10 series.` };
    if (!objetivoValido(f.reps)) return { error: `${f.nombre}: escriba el objetivo como «8–10», «30–45 s» o «35–45 min».` };
    if (!(descanso >= 0 && descanso <= 600) || descanso === null) return { error: `${f.nombre}: el descanso va de 0 a 600 segundos.` };
    ejercicios.push({ nombre: f.nombre, series, reps: f.reps.trim(), descanso_s: descanso });
  }
  return { ejercicios };
}

export function vistaEditarRutina({ parametro, redibujar, ir }) {
  if (!Object.hasOwn(estado.plan.rutina.sesiones, parametro ?? '')) return [volver('#/gym', 'Gym'), titulo('Sesión no encontrada')];
  const s = sesion(parametro);
  const b = borradorDe(s);
  const error = h('p', { class: 'error', role: 'alert' });
  const cambiar = (ejercicios) => { b.ejercicios = ejercicios; redibujar(); };
  const salir = (mensaje) => { borrador = null; ir(`#/sesion/${s.id}`); avisar(mensaje); };

  const campo = (e, clave, texto, modo) => {
    const el = h('input', { type: 'text', inputmode: modo, autocomplete: 'off', oninput: () => { e[clave] = el.value; } });
    el.value = e[clave];
    return h('label', {}, h('small', {}, texto), el);
  };

  return [
    volver(`#/sesion/${s.id}`, 'Sesión'), titulo('Editar rutina'), h('p', { class: 'fecha' }, s.nombre),
    estado.activo?.sesion === s.id && nota('Los cambios se aplican desde el próximo entreno; el que está en curso sigue igual.'),
    s.planCambio && nota('El plan trae cambios para esta sesión. Con «Restaurar rutina original» usa la nueva; con «Guardar cambios» conserva la suya.', '🔄'),
    b.ejercicios.map((e, i) => h('section', { class: 'tarjeta' }, h('h2', {}, e.nombre),
      h('div', { class: 'campos' }, campo(e, 'series', 'Series', 'numeric'), campo(e, 'reps', 'Objetivo', 'text'), campo(e, 'descanso_s', 'Descanso (s)', 'numeric')),
      h('div', { class: 'fila' },
        i > 0 && boton(icono('subir'), () => cambiar(mover(b.ejercicios, i, -1)), { foco: `${e.nombre}-subir`, 'aria-label': `Subir ${e.nombre}` }),
        i < b.ejercicios.length - 1 && boton(icono('bajar'), () => cambiar(mover(b.ejercicios, i, 1)), { foco: `${e.nombre}-bajar`, 'aria-label': `Bajar ${e.nombre}` }),
        b.ejercicios.length > 1 && boton('Quitar', () => cambiar(b.ejercicios.toSpliced(i, 1)), { clase: 'peligro', 'aria-label': `Quitar ${e.nombre}` })))),
    boton('+ Agregar ejercicio', async () => {
      const nombre = await pedirTexto({
        titulo: 'Agregar ejercicio', si: 'Agregar', texto: 'Use siempre el mismo nombre: así se une con su historial.',
        validar: (n) => (repetido(b.ejercicios, n) ? 'Ese ejercicio ya está en la sesión.' : null),
      });
      if (nombre) cambiar([...b.ejercicios, { nombre, series: '3', reps: '10–12', descanso_s: '90' }]);
    }, { foco: 'agregar' }),
    error,
    boton('Guardar cambios', async () => {
      const r = validar(b.ejercicios);
      error.textContent = r.error ?? '';
      if (r.error) return;
      await guardarRutina(s.id, r.ejercicios);
      salir('Rutina guardada.');
    }, { clase: 'principal' }),
    boton('Cancelar', () => { borrador = null; ir(`#/sesion/${s.id}`); }),
    s.editada && boton('Restaurar rutina original', async () => {
      const si = await confirmar({ titulo: '¿Restaurar la rutina original?', texto: 'Esta sesión vuelve a ser la del plan. Su historial no se borra.', si: 'Restaurar' });
      if (!si) return;
      await restaurarRutina(s.id);
      salir('Rutina original restaurada.');
    }),
  ];
}
