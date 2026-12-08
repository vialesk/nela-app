import { estado, horas } from '../estado.js';
import { diaDe, tiempoActual } from '../logic/fechas.js';
import { evaluarOpcion, evaluarTiempo, opcionesListas } from '../logic/disponibilidad.js';
import { DIAS } from '../logic/plan.js';
import { detalleEstado, etiquetaIngrediente, etiquetaOpcion, h, titulo, volver } from '../ui.js';
import { botonComi, filaOpcion, NOMBRE_DIA, notaCarneRoja } from './comun.js';

const abiertos = new Map(); // día -> abierto; sin entrada, solo hoy está abierto

export function vistaComidas() {
  const { plan, alacena } = estado;
  const hoy = diaDe(new Date());
  return [
    titulo('Comidas'),
    h('a', { class: 'boton principal', href: '#/ahora' }, '¿Qué puedo comer ahora?'),
    DIAS.map((dia) => h('details', { class: `tarjeta dia ${dia === hoy ? 'destacada' : ''}`, open: abiertos.get(dia) ?? dia === hoy },
      h('summary', { onclick: (e) => abiertos.set(dia, !e.currentTarget.parentElement.open) },
        h('h2', {}, NOMBRE_DIA[dia], dia === hoy && ' · Hoy')),
      plan.tiempos.map((t) => [
        h('h3', {}, t.nombre),
        h('ul', { class: 'lista' }, evaluarTiempo(plan, alacena, dia, t.id).opciones
          .map((o, i) => filaOpcion(o, { numero: i + 1 }))),
      ]))),
  ];
}

export function vistaAhora({ parametro, redibujar }) {
  const { plan, alacena } = estado;
  const ahora = new Date();
  const actual = tiempoActual(ahora, plan.tiempos, horas());
  const elegido = plan.tiempos.some((t) => t.id === parametro) ? parametro : actual;
  const { deHoy, otras } = opcionesListas(plan, alacena, diaDe(ahora), elegido);
  const grupo = (nombre, lista) => lista.length > 0 && h('section', { class: 'tarjeta' }, h('h2', {}, nombre),
    h('ul', { class: 'lista' }, lista.map((o) => filaOpcion(o, {
      accion: [h('p', {}, o.opcion.texto), notaCarneRoja(o.opcion), botonComi(o.opcion, redibujar)],
    }))));
  return [
    volver('#/comidas', 'Comidas'),
    titulo('¿Qué puedo comer ahora?'),
    h('nav', { class: 'chips', 'aria-label': 'Tiempo de comida' }, plan.tiempos.map((t) => h('a', {
      href: `#/ahora/${t.id}`, 'aria-current': t.id === elegido ? 'true' : null,
    }, t.nombre, t.id === actual && ' · ahora'))),
    grupo('Opciones de hoy', deHoy),
    grupo('Otras opciones del plan', otras),
    !deHoy.length && !otras.length && h('section', { class: 'tarjeta' },
      h('p', {}, 'Con lo que está marcado en la alacena no hay opciones listas para este tiempo.'),
      h('a', { class: 'boton', href: '#/revisar' }, 'Revisar alacena')),
  ];
}

export function vistaOpcion({ parametro, redibujar, anterior }) {
  const { plan, alacena } = estado;
  const opcion = plan.opcion.get(parametro);
  const atras = volver(anterior?.ruta ?? '#/comidas', anterior?.texto ?? 'Comidas');
  if (!opcion) return [atras, titulo('Opción no encontrada'), h('p', {}, 'Esta opción ya no está en el plan.')];
  const r = evaluarOpcion(plan, alacena, opcion);
  const { kcal, proteina, carbos, grasa } = opcion.macros;
  return [
    atras,
    titulo(opcion.nombre),
    h('p', { class: 'suave' }, plan.tiempos.find((t) => t.id === opcion.tiempo).nombre),
    h('section', { class: 'tarjeta' },
      etiquetaOpcion(r.estado), h('p', { class: 'grande' }, opcion.texto), detalleEstado(r), notaCarneRoja(opcion),
      botonComi(opcion, redibujar, 'principal')),
    h('section', { class: 'tarjeta' }, h('h2', {}, 'Ingredientes'),
      h('ul', { class: 'lista' }, r.ingredientes.map((i) => h('li', { class: 'ingrediente' },
        h('span', {}, h('span', { class: 'nombre' }, i.ingrediente.nombre),
          h('small', {}, `${i.cant.toLocaleString('es-CR')} × ${i.ingrediente.porcion}`),
          !i.ingrediente.bloquea && h('small', {}, 'Puede prepararla sin esto'),
          i.preparar && h('small', {}, 'Hay que prepararlo'),
          !i.disponible && i.faltaParaPreparar.length > 0
            && h('small', {}, `Para prepararlo le falta tener o revisar: ${i.faltaParaPreparar.join(', ').toLowerCase()}`)),
        etiquetaIngrediente(i.estado))))),
    h('section', { class: 'tarjeta' }, h('h2', {}, 'Aporte aproximado'),
      h('p', { class: 'grande' }, `${kcal} kcal · ${proteina} g de proteína`),
      h('small', {}, `${carbos} g de carbohidratos · ${grasa} g de grasa`)),
  ];
}
