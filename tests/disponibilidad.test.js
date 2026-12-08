import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluarOpcion, evaluarTiempo, opcionesListas } from '../js/logic/disponibilidad.js';
import { DIAS } from '../js/logic/plan.js';
import { plan, todoHay } from './ayuda.js';

const evaluar = (id, alacena) => evaluarOpcion(plan, alacena, plan.opcion.get(id));
const ids = (lista) => lista.map((x) => x.id);

test('con todo en casa se recomienda siempre la opción 1', () => {
  for (const dia of DIAS) for (const t of plan.tiempos) {
    assert.equal(evaluarTiempo(plan, todoHay(), dia, t.id).recomendada.opcion.id, plan.semana[dia][t.id][0]);
  }
});

test('huevo = No hay: el desayuno de cualquier día pasa al sándwich de pavo', () => {
  for (const dia of DIAS) {
    assert.equal(evaluarTiempo(plan, todoHay({ huevo: 'no_hay' }), dia, 'desayuno').recomendada.opcion.id, 'des_sandwich');
  }
});

test('si ninguna está lista se recomienda la opción 1 con lo que falta', () => {
  const r = evaluarTiempo(plan, todoHay({ huevo: 'no_hay', pavo: 'no_hay' }), 'lunes', 'desayuno').recomendada;
  assert.equal(r.opcion.id, 'des_pinto');
  assert.deepEqual(ids(r.faltantes), ['huevo']);
});

test('huevo y clara cuentan como un solo faltante', () => {
  assert.equal(evaluar('des_pan', todoHay({ huevo: 'no_hay' })).estado, 'falta_uno');
});

test('dos faltantes distintos son «faltan varios»', () => {
  assert.equal(evaluar('des_pan', todoHay({ huevo: 'no_hay', aguacate: 'no_hay' })).estado, 'faltan_varios');
});

test('Poco cuenta como disponible y se avisa una vez', () => {
  const r = evaluar('des_pan', todoHay({ huevo: 'poco' }));
  assert.equal(r.estado, 'lista');
  assert.deepEqual(ids(r.pocos), ['huevo']);
});

test('sin revisar cuenta como faltante y se distingue de No hay', () => {
  const r = evaluar('m1_leche', todoHay({ leche: null }));
  assert.equal(r.estado, 'falta_uno');
  assert.equal(r.faltantes[0].estado, 'sin_revisar');
});

test('los ingredientes que no bloquean no impiden preparar', () => {
  const sin = todoHay({ vegetales: 'no_hay', spray: 'no_hay', oliva: null, mermelada: 'no_hay' });
  for (const id of ['alm_res', 'alm_pasta', 'm2_queso']) assert.equal(evaluar(id, sin).estado, 'lista');
});

test('gallo pinto se puede preparar con arroz y frijoles', () => {
  for (const estado of ['no_hay', null]) {
    const r = evaluar('cen_pinto', todoHay({ gallo_pinto: estado, arroz: 'poco' }));
    assert.equal(r.estado, 'lista');
    assert.deepEqual(ids(r.preparar), ['gallo_pinto']);
    assert.deepEqual(ids(r.pocos), ['gallo_pinto']);
  }
});

test('gallo pinto ya hecho no necesita arroz ni frijoles', () => {
  const r = evaluar('cen_pinto', todoHay({ arroz: 'no_hay', frijoles: 'no_hay' }));
  assert.equal(r.estado, 'lista');
  assert.deepEqual(r.preparar, []);
});

test('sin gallo pinto ni frijoles es un solo faltante y dice qué falta', () => {
  const r = evaluar('cen_pinto', todoHay({ gallo_pinto: 'no_hay', frijoles: 'no_hay' }));
  assert.equal(r.estado, 'falta_uno');
  assert.deepEqual(r.faltantes[0].faltaParaPreparar, ['Frijoles']);
});

test('¿qué puedo comer ahora?: primero las de hoy, luego otras del mismo tiempo, solo listas', () => {
  const r = opcionesListas(plan, todoHay({ papa: 'no_hay', pescado: 'no_hay' }), 'lunes', 'almuerzo');
  assert.deepEqual(r.deHoy.map((o) => o.opcion.id), ['alm_res', 'alm_pasta']);
  assert.deepEqual(r.otras.map((o) => o.opcion.id), ['alm_molida', 'alm_pollo']);
  assert.deepEqual(opcionesListas(plan, new Map(), 'lunes', 'cena'), { deHoy: [], otras: [] });
});
