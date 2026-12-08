import { comidaDe, estado, fuerzaDeHoy } from '../estado.js';
import { diaDe, fechaCorta, fechaISO } from '../logic/fechas.js';
import { evaluarTiempo } from '../logic/disponibilidad.js';
import { extraDeFuerza } from '../logic/plan.js';
import { tocaRespaldar } from '../logic/respaldo.js';
import { boton, detalleEstado, etiquetaOpcion, h, titulo } from '../ui.js';
import { tarjetaEnCurso } from './gym.js';
import { botonComi, botonDeshacer, filaOpcion, NOMBRE_DIA, nota, notaCarneRoja } from './comun.js';

const abiertos = new Set();
let ocultarInstalar = false;

const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function tarjetaInstalar(redibujar) {
  if (!esIOS || instalada() || ocultarInstalar) return null;
  return h('section', { class: 'tarjeta destacada' },
    h('h2', {}, 'Instale la app en su iPhone'),
    h('ol', {},
      h('li', {}, 'En Safari, toque Compartir (en algunos iPhone está dentro del menú ···).'),
      h('li', {}, 'Elija «Agregar a pantalla de inicio».'),
      h('li', {}, 'Abra la app desde el ícono nuevo.')),
    h('p', { class: 'suave' }, 'Hágalo antes de anotar datos: lo que guarde en Safari puede no pasar a la app instalada.'),
    boton('Ahora no', () => { ocultarInstalar = true; redibujar(); }));
}

function tarjetaTiempo(tiempo, dia, fecha, redibujar) {
  const { plan, alacena } = estado;
  const { opciones, recomendada } = evaluarTiempo(plan, alacena, dia, tiempo.id);
  const comida = comidaDe(fecha, tiempo.id);
  // La comida registrada puede ser de otro día o ya no existir en el plan.
  const opcion = comida ? plan.opcion.get(comida.opcionId) : recomendada.opcion;
  const extra = opcion && extraDeFuerza(plan, fuerzaDeHoy(new Date()), opcion);
  const preEntreno = tiempo.id === 'merienda2' && plan.regla.get('pre_entreno')?.texto;

  const principal = comida
    ? [h('p', { class: 'nombre' }, h('span', { 'aria-hidden': 'true' }, '✔️ '), `Registrada: ${comida.nombre}`),
      opcion && h('p', {}, opcion.texto)]
    : [h('a', { class: 'cuerpo', href: `#/opcion/${opcion.id}` },
      h('span', { class: 'nombre' }, opcion.nombre), etiquetaOpcion(recomendada.estado)),
    h('p', {}, opcion.texto), detalleEstado(recomendada)];

  return h('section', { class: `tarjeta ${comida ? 'hecha' : ''}`, 'data-tiempo': tiempo.id },
    h('h2', {}, tiempo.nombre), principal,
    opcion && notaCarneRoja(opcion),
    extra && nota(extra, '🏋️'),
    preEntreno && nota(preEntreno, '⏱️'),
    comida ? botonDeshacer(comida, redibujar, `comi-${comida.opcionId}`) : botonComi(opcion, redibujar, 'principal'),
    h('details', {
      open: abiertos.has(tiempo.id),
      ontoggle: (e) => (e.target.open ? abiertos.add(tiempo.id) : abiertos.delete(tiempo.id)),
    },
    h('summary', {}, `Ver las ${opciones.length} opciones`),
    h('ul', { class: 'lista' }, opciones.map((o, i) => filaOpcion(o, {
      numero: i + 1,
      accion: [notaCarneRoja(o.opcion), botonComi(o.opcion, redibujar)],
    })))));
}

function tarjetaGym(dia, fecha) {
  const { plan, entrenos, activo } = estado;
  if (activo) return tarjetaEnCurso();
  const hechos = entrenos.filter((e) => e.fecha === fecha);
  const delDia = plan.rutina.sesiones[plan.rutina.semana[dia]];
  const [icono, texto] = hechos.length ? ['✔️', `Hoy entrenó: ${hechos.map((e) => e.nombre).join(', ')}`]
    : delDia ? ['🏋️', `Gym: ${delDia.nombre}`] : ['🌿', 'Hoy no hay gym. Día de descanso.'];
  return h('a', { class: 'tarjeta enlace', href: '#/gym' }, h('span', { 'aria-hidden': 'true' }, icono), h('span', {}, texto));
}

export function vistaHoy({ redibujar }) {
  const { plan, alacena, ajustes } = estado;
  const ahora = new Date();
  const dia = diaDe(ahora);
  return [
    titulo('Hoy', h('a', { class: 'icono', href: '#/ajustes', 'aria-label': 'Ajustes' }, '⚙️')),
    h('p', { class: 'fecha' }, `${NOMBRE_DIA[dia]} ${fechaCorta(ahora)}`),
    tarjetaInstalar(redibujar),
    tarjetaGym(dia, fechaISO(ahora)),
    alacena.size === 0 && h('a', { class: 'tarjeta enlace destacada', href: '#/revisar' },
      h('span', { 'aria-hidden': 'true' }, '🧺'), h('span', {}, 'Empiece por revisar su alacena para saber qué puede preparar.')),
    tocaRespaldar(ajustes, ahora) && h('a', { class: 'tarjeta enlace', href: '#/ajustes' },
      h('span', { 'aria-hidden': 'true' }, '💾'), h('span', {}, 'Es buen momento para hacer un respaldo de sus datos.')),
    plan.tiempos.map((t) => tarjetaTiempo(t, dia, fechaISO(ahora), redibujar)),
  ];
}
