import { estado } from '../estado.js';
import { diaDe } from '../logic/fechas.js';
import { DIAS } from '../logic/plan.js';
import { h, titulo } from '../ui.js';
import { NOMBRE_DIA, nota } from './comun.js';

const descanso = (s) => (s ? ` · descanso ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');

/** Solo lectura: el registro de entrenos llega en la Fase 2. */
export function vistaGym() {
  const { rutina } = estado.plan;
  const hoy = rutina.semana[diaDe(new Date())];
  return [
    titulo('Gym'),
    h('p', {}, hoy ? `Hoy: ${rutina.sesiones[hoy].nombre}` : 'Hoy no hay sesión. Día de descanso.'),
    rutina.nota_orden && nota(rutina.nota_orden),
    rutina.calentamiento && nota(`Calentamiento: ${rutina.calentamiento}`, '🔥'),
    Object.entries(rutina.sesiones).map(([id, s]) => h('details', { class: `tarjeta dia ${id === hoy ? 'destacada' : ''}`, open: id === hoy },
      h('summary', {}, h('div', {}, h('h2', {}, s.nombre),
        h('small', {}, DIAS.filter((d) => rutina.semana[d] === id).map((d) => NOMBRE_DIA[d]).join(', '), id === hoy && ' · Hoy'))),
      h('ol', { class: 'lista' }, s.ejercicios.map((e) => h('li', {},
        h('span', { class: 'nombre' }, e.nombre), h('small', {}, `${e.series} × ${e.reps}${descanso(e.descanso_s)}`)))))),
    rutina.progresion && h('section', { class: 'tarjeta' }, h('h2', {}, 'Cómo progresar'),
      h('p', {}, rutina.progresion.regla),
      h('p', { class: 'suave' }, `RIR: ${rutina.progresion.rir_objetivo}`),
      h('p', { class: 'suave' }, `Descarga: ${rutina.progresion.descarga}`)),
  ];
}
