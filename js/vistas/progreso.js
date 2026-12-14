import { borrarRegistro, estado, guardarRegistro } from '../estado.js';
import { fechaCorta, fechaISO } from '../logic/fechas.js';
import { leerNumero } from '../logic/objetivo.js';
import { cambioSemanal, desdeISO, enRango, fechaValida, LIMITES, leerRitmo, medidasConCambio, MINIMO_SEMANA, semanasDePeso } from '../logic/progreso.js';
import { avisar, boton, confirmar, h, titulo, volver } from '../ui.js';
import { graficoPeso, leyenda } from './grafico.js';

const VISIBLES = 8;
const fecha = (iso) => fechaCorta(desdeISO(iso));
const numero = (n) => String(Math.round(n * 10) / 10);
/** −0.3 con signo menos tipográfico; sin juicios. */
export const conSigno = (n, unidad) => (n === 0 ? `0 ${unidad}` : `${n > 0 ? '+' : '−'}${numero(Math.abs(n))} ${unidad}`);

const ESQUEMAS = {
  pesos: { campos: [['kg', 'Peso en ayunas (kg)', LIMITES.kg]], nombre: 'peso', obligatorios: 1 },
  medidas: { campos: [['cintura', 'Cintura (cm)', LIMITES.cm], ['cadera', 'Cadera (cm)', LIMITES.cm]], nombre: 'medida', obligatorios: 0 },
};
const formularios = {}; // por almacén: { fecha, valores, editando } mientras se escribe
const verTodos = new Set();

const hoyISO = () => fechaISO(new Date());
const nuevo = () => ({ fecha: hoyISO(), valores: {}, editando: null });

const describir = (almacen, r) => (almacen === 'pesos' ? `${numero(r.kg)} kg`
  : [r.cintura != null && `cintura ${numero(r.cintura)} cm`, r.cadera != null && `cadera ${numero(r.cadera)} cm`].filter(Boolean).join(' · '));

/** Formulario de peso o de medidas. Un registro por fecha: si ya hay otro, pide confirmar. */
export function formulario(almacen, redibujar, { boton: textoBoton = 'Guardar' } = {}) {
  const esquema = ESQUEMAS[almacen];
  const f = (formularios[almacen] ??= nuevo());
  const error = h('p', { class: 'error', role: 'alert' });
  const campo = ([clave, texto]) => {
    const el = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-foco': `${almacen}-${clave}`,
      oninput: () => { f.valores[clave] = el.value; } });
    el.value = f.valores[clave] ?? '';
    return h('label', {}, h('small', {}, texto), el);
  };
  const dia = h('input', { type: 'date', max: hoyISO(), required: true, onchange: () => { f.fecha = dia.value; } });
  dia.value = f.fecha;

  const guardar = async () => {
    const valores = {};
    for (const [clave, texto, rango] of esquema.campos) {
      const v = leerNumero(f.valores[clave] ?? '');
      if (v == null) { valores[clave] = null; continue; }
      if (!enRango(v, rango)) { error.textContent = `${texto}: anote un número entre ${rango[0]} y ${rango[1]}.`; return; }
      valores[clave] = v;
    }
    const llenos = Object.values(valores).filter((v) => v != null).length;
    if (!llenos || llenos < esquema.obligatorios) { error.textContent = almacen === 'pesos' ? 'Anote su peso.' : 'Anote cintura, cadera o las dos.'; return; }
    if (!fechaValida(f.fecha, hoyISO())) { error.textContent = 'Elija una fecha de hoy o anterior.'; return; }
    const existente = estado[almacen].find((r) => r.fecha === f.fecha);
    if (existente && existente.fecha !== f.editando) {
      const si = await confirmar({ titulo: `¿Reemplazar ${esquema.nombre === 'peso' ? 'el peso' : 'la medida'}?`,
        texto: `Ya hay un registro del ${fecha(f.fecha)}: ${describir(almacen, existente)}.`, si: 'Reemplazar' });
      if (!si) return;
    }
    await guardarRegistro(almacen, { fecha: f.fecha, ...valores }, f.editando);
    formularios[almacen] = nuevo();
    redibujar();
    avisar(f.editando ? 'Registro corregido.' : `${esquema.nombre === 'peso' ? 'Peso guardado' : 'Medida guardada'}.`);
  };

  return h('form', { class: 'registro', onsubmit: (e) => { e.preventDefault(); } },
    h('div', { class: 'campos' }, esquema.campos.map(campo), h('label', {}, h('small', {}, 'Fecha'), dia)),
    error,
    h('div', { class: 'fila' },
      boton(f.editando ? 'Guardar corrección' : textoBoton, guardar, { clase: 'principal', foco: `${almacen}-guardar` }),
      f.editando && boton('Cancelar', () => { formularios[almacen] = nuevo(); redibujar(); })));
}

function historial(almacen, filas, redibujar) {
  const todos = verTodos.has(almacen);
  const corregir = (r) => () => {
    formularios[almacen] = { fecha: r.fecha, editando: r.fecha,
      valores: Object.fromEntries(ESQUEMAS[almacen].campos.map(([c]) => [c, r[c] == null ? '' : numero(r[c])])) };
    redibujar();
    const campo = document.querySelector(`[data-foco="${almacen}-${ESQUEMAS[almacen].campos[0][0]}"]`);
    campo?.scrollIntoView({ block: 'center' });
    campo?.focus({ preventScroll: true });
  };
  const borrar = (r) => async () => {
    const si = await confirmar({ titulo: '¿Borrar este registro?', texto: `${fecha(r.fecha)}: ${describir(almacen, r)}.`, si: 'Borrar', peligro: true });
    if (!si) return;
    await borrarRegistro(almacen, r.fecha);
    redibujar();
    avisar('Registro borrado.');
  };
  return [
    h('ul', { class: 'lista' }, (todos ? filas : filas.slice(0, VISIBLES)).map((r) => h('li', {},
      h('div', { class: 'ingrediente registro-fila' }, h('span', {}, h('span', { class: 'nombre' }, fecha(r.fecha)), h('small', {}, describir(almacen, r)),
        r.cambio && Object.keys(r.cambio).length > 0 && h('small', {}, `Cambio: ${Object.entries(r.cambio).map(([c, v]) => `${c} ${conSigno(v, 'cm')}`).join(' · ')}`)),
      h('div', { class: 'fila' },
        boton('Corregir', corregir(r), { foco: `${almacen}-${r.fecha}-corregir`, 'aria-label': `Corregir ${ESQUEMAS[almacen].nombre} del ${fecha(r.fecha)}` }),
        boton('Borrar', borrar(r), { clase: 'peligro', foco: `${almacen}-${r.fecha}-borrar`, 'aria-label': `Borrar ${ESQUEMAS[almacen].nombre} del ${fecha(r.fecha)}` })))))),
    filas.length > VISIBLES && boton(todos ? 'Ver menos' : `Ver los ${filas.length} registros`, () => {
      if (todos) verTodos.delete(almacen); else verTodos.add(almacen);
      redibujar();
    }),
  ];
}

/** «69.5 kg (3 registros)» o con «pocos datos». */
export const textoSemana = (s) => `${numero(s.promedio)} kg · ${s.puntos.length} ${s.puntos.length === 1 ? 'registro' : 'registros'}${s.pocos ? ' (pocos datos)' : ''}`;

function seccionPeso(redibujar) {
  const { pesos, plan } = estado;
  const semanas = semanasDePeso(pesos, hoyISO());
  const ritmo = leerRitmo(plan.seguimiento?.ritmo_esperado);
  const cambio = cambioSemanal(semanas);
  const actual = semanas.at(-1);
  const descripcion = [
    actual.promedio != null ? `Promedio de esta semana: ${textoSemana(actual)}.` : 'Esta semana todavía no tiene registros.',
    cambio && `${conSigno(cambio.kg, 'kg')} respecto a la semana anterior.`,
    ritmo && `Ritmo esperado: ${plan.seguimiento.ritmo_esperado}.`,
  ].filter(Boolean).join(' ');
  const grafico = graficoPeso(semanas, ritmo, descripcion);
  return h('section', { class: 'tarjeta' }, h('h2', {}, 'Peso en ayunas'),
    plan.seguimiento?.peso && h('p', { class: 'suave' }, plan.seguimiento.peso),
    formulario('pesos', redibujar),
    pesos.length === 0
      ? h('p', {}, `Anote su primer peso para ver la tendencia. Con ${MINIMO_SEMANA} o más registros por semana el promedio es más confiable.`)
      : [
        h('p', { class: 'grande' }, actual.promedio != null ? `Esta semana: ${textoSemana(actual)}` : 'Esta semana todavía no tiene registros.'),
        cambio && h('p', {}, `${conSigno(cambio.kg, 'kg')} respecto a la semana anterior${cambio.semana.pocos || cambio.anterior.pocos ? ' (pocos datos)' : ''}.`),
        plan.seguimiento?.ritmo_esperado && h('p', { class: 'suave' }, `Ritmo esperado del plan: ${plan.seguimiento.ritmo_esperado}. Es una referencia.`),
        grafico, grafico && leyenda(Boolean(ritmo)),
        h('details', {}, h('summary', {}, 'Ver datos por semana'),
          h('table', { class: 'datos-semana' },
            h('thead', {}, h('tr', {}, ['Semana', 'Promedio', 'Registros'].map((t) => h('th', { scope: 'col' }, t)))),
            h('tbody', {}, semanas.toReversed().map((s) => h('tr', {},
              h('th', { scope: 'row' }, fecha(s.inicio)),
              h('td', {}, s.promedio == null ? '—' : `${numero(s.promedio)} kg${s.pocos ? ' *' : ''}`),
              h('td', {}, String(s.puntos.length)))))),
          h('small', {}, `* Pocos datos: menos de ${MINIMO_SEMANA} registros en la semana.`)),
        h('h3', {}, 'Registros'),
        historial('pesos', pesos.toReversed(), redibujar),
      ]);
}

function seccionMedidas(redibujar, destacar) {
  const { medidas, plan } = estado;
  return h('section', { class: 'tarjeta', id: 'medidas', 'data-pendiente': destacar || null }, h('h2', {}, 'Medidas'),
    plan.seguimiento?.medidas && h('p', { class: 'suave' }, plan.seguimiento.medidas),
    formulario('medidas', redibujar),
    medidas.length === 0
      ? h('p', {}, 'Anote cintura y cadera para ver cómo cambian. Use siempre la misma cinta y el mismo momento del día.')
      : [h('h3', {}, 'Registros'), historial('medidas', medidasConCambio(medidas), redibujar)]);
}

export const vistaProgreso = ({ parametro, redibujar }) => [
  volver('#/hoy', 'Hoy'), titulo('Progreso'),
  seccionPeso(redibujar), seccionMedidas(redibujar, parametro === 'medidas'),
];
