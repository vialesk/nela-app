// Piezas que comparten Hoy, Comidas y el detalle de una opción.
import { comidaDe, estado, quitarComida, registrarComida } from '../estado.js';
import { fechaISO } from '../logic/fechas.js';
import { superaCarneRoja } from '../logic/carne-roja.js';
import { avisar, boton, detalleEstado, etiquetaOpcion, h } from '../ui.js';
import { icono } from '../iconos.js';

export const NOMBRE_DIA = {
  lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado', domingo: 'Domingo',
};

export const nota = (texto, emoji = '💡') => h('p', { class: 'nota' }, icono(emoji), h('span', {}, texto));

export function notaCarneRoja(opcion) {
  if (!superaCarneRoja(estado.plan, estado.comidas, new Date(), opcion)) return null;
  const { max_semana: max } = estado.plan.regla.get('carne_roja');
  return nota(`Esta semana ya lleva ${max} comidas con carne roja. Si puede, elija otra opción.`, '🥩');
}

export function botonComi(opcion, redibujar, clase = '') {
  const registrada = comidaDe(fechaISO(new Date()), opcion.tiempo);
  const foco = `comi-${opcion.id}`;
  if (registrada?.opcionId === opcion.id) return botonDeshacer(registrada, redibujar, foco);
  return boton('Comí esta', async () => {
    const desconto = await registrarComida(opcion);
    redibujar();
    avisar(desconto ? 'Comida registrada. Se descontó de la alacena.' : 'Comida registrada.');
  }, { clase, foco, 'aria-label': `Comí esta: ${opcion.nombre}` });
}

export const botonDeshacer = (comida, redibujar, foco) => boton('Deshacer', async () => {
  await quitarComida(comida.fecha, comida.tiempo);
  redibujar();
  avisar('Registro deshecho.');
}, { foco, 'aria-label': `Deshacer registro: ${comida.nombre}` });

/** Fila de una opción con su estado; el nombre abre el detalle. */
export const filaOpcion = (evaluada, { numero, accion } = {}) => h('li', {},
  h('a', { href: `#/opcion/${evaluada.opcion.id}`, class: 'cuerpo' },
    h('span', { class: 'nombre' }, numero ? `${numero}. ` : '', evaluada.opcion.nombre),
    etiquetaOpcion(evaluada.estado)),
  detalleEstado(evaluada), accion);
