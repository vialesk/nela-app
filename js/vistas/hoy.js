import { comidaDe, estado, fuerzaDeHoy, horas, posponerMedidas } from '../estado.js';
import { diaDe, fechaCorta, fechaISO, tiempoActual } from '../logic/fechas.js';
import { evaluarTiempo } from '../logic/disponibilidad.js';
import { extraDeFuerza } from '../logic/plan.js';
import { tocaRespaldar } from '../logic/respaldo.js';
import { resumenSemanal, tocaMedir } from '../logic/progreso.js';
import { boton, detalleEstado, etiquetaOpcion, h, titulo } from '../ui.js';
import { tarjetaEnCurso } from './gym.js';
import { formulario, textoSemana } from './progreso.js';
import { botonComi, botonDeshacer, filaOpcion, NOMBRE_DIA, nota, notaCarneRoja } from './comun.js';
import { icono } from '../iconos.js';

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
    ? [h('p', { class: 'nombre con-icono' }, icono('ok', 'verde'), `Registrada: ${comida.nombre}`),
      opcion && h('p', {}, opcion.texto)]
    : [h('a', { class: 'cuerpo', href: `#/opcion/${opcion.id}` },
      h('span', { class: 'nombre' }, opcion.nombre), etiquetaOpcion(recomendada.estado)),
    h('p', {}, opcion.texto), detalleEstado(recomendada)];

  // El tiempo de comida de ahora, si falta registrarlo, va resaltado.
  const esAhora = !comida && fecha === fechaISO(new Date()) && tiempo.id === tiempoActual(new Date(), plan.tiempos, horas());
  return h('section', { class: `tarjeta ${comida ? 'hecha' : ''} ${esAhora ? 'ahora' : ''}`, 'data-tiempo': tiempo.id },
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
  const [emoji, texto] = hechos.length ? ['✔️', `Hoy entrenó: ${hechos.map((e) => e.nombre).join(', ')}`]
    : delDia ? ['🏋️', `Gym: ${delDia.nombre}`] : ['🌿', 'Hoy no hay gym. Día de descanso.'];
  return h('a', { class: 'tarjeta enlace', href: '#/gym' }, icono(emoji, hechos.length ? 'verde' : ''), h('span', {}, texto));
}

function tarjetaPeso(fecha, redibujar) {
  const hoy = estado.pesos.find((p) => p.fecha === fecha);
  return h('section', { class: 'tarjeta', 'aria-labelledby': 'peso-hoy' },
    h('h2', { id: 'peso-hoy' }, 'Peso en ayunas'),
    hoy && h('p', { class: 'con-icono' }, icono('ok', 'verde'), `Hoy anotó ${hoy.kg} kg.`),
    formulario('pesos', redibujar),
    h('a', { class: 'boton', href: '#/progreso' }, 'Ver progreso'));
}

function tarjetaMedidas(fecha, redibujar) {
  const { medidas, ajustes } = estado;
  if (!tocaMedir(medidas, ajustes, fecha)) return null;
  return h('section', { class: 'tarjeta destacada', 'aria-labelledby': 'medidas-hoy' },
    h('h2', { id: 'medidas-hoy' }, 'Ya puede anotar cintura y cadera'),
    h('p', {}, medidas.length ? 'Pasaron 14 días desde su última medición.' : 'Anote sus primeras medidas para ver cómo cambian.'),
    h('div', { class: 'fila' },
      h('a', { class: 'boton principal', href: '#/progreso/medidas' }, 'Anotar medidas'),
      boton('Más tarde', async () => { await posponerMedidas(fecha); redibujar(); }, { foco: 'medidas-despues' })));
}

const de = (hechos, total) => (total ? `${hechos} de ${total}` : String(hechos));

function tarjetaResumen(fecha) {
  const r = resumenSemanal(estado.plan, estado, fecha);
  const fila = (emoji, texto, valor) => h('li', {}, icono(emoji), h('span', {}, texto), h('strong', {}, valor));
  return h('section', { class: 'tarjeta', 'aria-labelledby': 'resumen-semana' },
    h('h2', { id: 'resumen-semana' }, 'Esta semana'),
    h('p', { class: 'suave' }, `Del lunes ${fechaCorta(new Date(`${r.inicio}T12:00`))} al domingo ${fechaCorta(new Date(`${r.fin}T12:00`))}`),
    h('ul', { class: 'resumen' },
      fila('🍽️', 'Comidas registradas', de(r.comidas.hechas, r.comidas.total)),
      fila('🏋️', 'Entrenos de fuerza', de(r.fuerza.hechos, r.fuerza.total)),
      fila('🚶', 'Cardio', de(r.cardio.hechos, r.cardio.total)),
      fila('🥩', 'Carne roja', r.carneRoja.max == null ? String(r.carneRoja.hechas) : `${r.carneRoja.hechas} de ${r.carneRoja.max} como máximo`),
      r.peso && fila('⚖️', 'Peso promedio', textoSemana(r.peso))));
}

export function vistaHoy({ redibujar }) {
  const { plan, alacena, ajustes } = estado;
  const ahora = new Date();
  const dia = diaDe(ahora);
  return [
    titulo('Hoy', h('a', { class: 'icono', href: '#/ajustes', 'aria-label': 'Ajustes' }, icono('ajustes'))),
    h('p', { class: 'fecha' }, `${NOMBRE_DIA[dia]} ${fechaCorta(ahora)}`),
    tarjetaInstalar(redibujar),
    tarjetaGym(dia, fechaISO(ahora)),
    alacena.size === 0 && h('a', { class: 'tarjeta enlace destacada', href: '#/revisar' },
      icono('alacena'), h('span', {}, 'Empiece por revisar su alacena para saber qué puede preparar.')),
    tocaRespaldar(ajustes, ahora) && h('a', { class: 'tarjeta enlace', href: '#/ajustes' },
      icono('respaldo'), h('span', {}, 'Es buen momento para hacer un respaldo de sus datos.')),
    tarjetaMedidas(fechaISO(ahora), redibujar),
    tarjetaPeso(fechaISO(ahora), redibujar),
    plan.tiempos.map((t) => tarjetaTiempo(t, dia, fechaISO(ahora), redibujar)),
    tarjetaResumen(fechaISO(ahora)),
  ];
}
