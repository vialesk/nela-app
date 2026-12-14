import { estado, sesion } from '../estado.js';
import { empezarEntreno } from '../entreno-activo.js';
import { diaDe, fechaISO } from '../logic/fechas.js';
import { DIAS } from '../logic/plan.js';
import { ultimaVez } from '../logic/entreno.js';
import { interpretarObjetivo } from '../logic/objetivo.js';
import { sugerirPeso } from '../logic/progresion.js';
import { dosLowerSeguidos, ordenSesiones, siguienteSesion } from '../logic/rutina.js';
import { boton, h, titulo, volver } from '../ui.js';
import { NOMBRE_DIA, nota } from './comun.js';
import { fechaTexto, rutaEjercicio, textoObjetivo } from './gym-comun.js';
import { listaEntrenos } from './historial.js';
import { icono } from '../iconos.js';

const RECIENTES = 5;

export const tarjetaEnCurso = () => h('section', { class: 'tarjeta destacada' },
  h('h2', {}, 'Entreno en curso'),
  h('p', {}, estado.activo.nombre, ' · ', h('span', { 'data-cronometro': true })),
  h('a', { class: 'boton principal', href: '#/entreno', 'data-conservar': true }, 'Retomar'));

const botonEmpezar = (id, ir) => boton('Empezar', async () => { await empezarEntreno(id); ir('#/entreno'); }, { clase: 'principal' });

function tarjetaSiguiente(ir) {
  const { plan, entrenos } = estado;
  const ahora = new Date();
  const dia = diaDe(ahora);
  const calendario = plan.rutina.semana[dia];
  const id = siguienteSesion(plan, entrenos, dia);
  const hechos = entrenos.filter((e) => e.fecha === fechaISO(ahora));
  const esHoy = id === calendario && !hechos.length;
  return h('section', { class: 'tarjeta destacada' },
    h('h2', {}, `${esHoy ? 'Hoy' : 'Siguiente'}: ${sesion(id).nombre}`),
    hechos.length > 0 && h('p', { class: 'con-icono' }, icono('ok', 'verde'), `Hoy ya entrenó: ${hechos.map((e) => e.nombre).join(', ')}`),
    !esHoy && h('p', { class: 'suave' }, calendario
      ? `En el calendario, hoy es ${plan.rutina.sesiones[calendario].nombre}.` : 'En el calendario, hoy es día de descanso.'),
    h('a', { class: 'boton', href: `#/sesion/${id}` }, 'Ver ejercicios'), botonEmpezar(id, ir));
}

export function vistaGym({ ir }) {
  const { plan: { rutina }, entrenos, activo } = estado;
  return [
    titulo('Gym'),
    activo ? tarjetaEnCurso() : tarjetaSiguiente(ir),
    rutina.nota_orden && nota(rutina.nota_orden),
    h('section', { class: 'tarjeta' }, h('h2', {}, 'Sesiones'),
      h('ul', { class: 'lista' }, ordenSesiones(estado.plan).map((id) => {
        const ultima = entrenos.findLast((e) => e.sesion === id);
        const dias = DIAS.filter((d) => rutina.semana[d] === id).map((d) => NOMBRE_DIA[d]).join(', ');
        return h('li', {}, h('a', { class: 'cuerpo', href: `#/sesion/${id}` },
          h('span', {}, h('span', { class: 'nombre' }, sesion(id).nombre),
            h('small', {}, [dias, ultima && `última: ${fechaTexto(ultima.fecha)}`, sesion(id).editada && 'editada'].filter(Boolean).join(' · '))),
          icono('adelante', 'chevron')));
      }))),
    h('section', { class: 'tarjeta' }, h('h2', {}, 'Historial'),
      entrenos.length ? listaEntrenos(entrenos.slice(-RECIENTES)) : h('p', { class: 'suave' }, 'Todavía no hay entrenos. Toque «Empezar» en la sesión de arriba para registrar el primero.'),
      entrenos.length > RECIENTES && h('a', { class: 'boton', href: '#/historial' }, `Ver los ${entrenos.length} entrenos`)),
    rutina.progresion && h('section', { class: 'tarjeta' }, h('h2', {}, 'Cómo progresar'),
      h('p', {}, rutina.progresion.regla),
      h('p', { class: 'suave' }, `RIR: ${rutina.progresion.rir_objetivo}`),
      h('p', { class: 'suave' }, `Descarga: ${rutina.progresion.descarga}`)),
  ];
}

export function vistaSesion({ parametro, ir }) {
  const { plan, entrenos, activo } = estado;
  if (!Object.hasOwn(plan.rutina.sesiones, parametro ?? '')) return [volver('#/gym', 'Gym'), titulo('Sesión no encontrada')];
  const s = sesion(parametro);
  return [
    volver('#/gym', 'Gym'), titulo(s.nombre),
    activo ? tarjetaEnCurso() : [
      dosLowerSeguidos(plan, entrenos, s.id) && nota(`Su última sesión también fue Lower. ${plan.rutina.nota_orden ?? ''}`, '⚠️'),
      botonEmpezar(s.id, ir)],
    s.planCambio && nota('El plan trae cambios para esta sesión. Aquí sigue la versión que usted editó; puede revisarla en «Editar rutina».', '🔄'),
    plan.rutina.calentamiento && nota(`Calentamiento: ${plan.rutina.calentamiento}`, '🔥'),
    h('section', { class: 'tarjeta' }, h('h2', {}, 'Ejercicios'),
      h('ol', { class: 'lista' }, s.ejercicios.map((e) => {
        const consejo = sugerirPeso(e, ultimaVez(entrenos, e.nombre, interpretarObjetivo(e.reps).tipo)?.filas);
        return h('li', {}, h('a', { class: 'cuerpo', href: rutaEjercicio(e.nombre) },
          h('span', {}, h('span', { class: 'nombre' }, e.nombre), h('small', {}, textoObjetivo(e)), consejo && h('small', { class: 'con-icono' }, icono('tendencia'), consejo)),
          icono('adelante', 'chevron')));
      }))),
    h('a', { class: 'boton', href: `#/editar/${s.id}` }, 'Editar rutina'),
  ];
}
