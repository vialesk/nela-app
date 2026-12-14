import test from 'node:test';
import assert from 'node:assert/strict';
import { listaDeCompras, necesidades, tiemposDelHorizonte } from '../js/logic/compras.js';
import { conPorciones, descontar, devolver, estadoPorPorciones } from '../js/logic/consumo.js';
import { HORAS_POR_DEFECTO } from '../js/logic/fechas.js';
import { indexarPlan } from '../js/logic/plan.js';
import { plan, planCrudo } from './ayuda.js';

const lunes = (h, m = 0) => new Date(2026, 11, 14, h, m);
const tiempos = (ahora, dias, comidas = []) => tiemposDelHorizonte(plan, comidas, ahora, HORAS_POR_DEFECTO, dias);
const porciones = (t) => Object.fromEntries([...necesidades(plan, t)].map(([id, v]) => [id, Math.round(v.porciones * 100) / 100]));

test('el horizonte empieza en el siguiente tiempo sin registrar', () => {
  assert.equal(tiempos(lunes(8), 7).length, 35);
  const t = tiempos(lunes(13), 7, [{ fecha: '2026-12-14', tiempo: 'almuerzo' }]);
  assert.deepEqual(t.slice(0, 2).map((x) => x.tiempo), ['merienda2', 'cena']);
  assert.equal(t.length, 32);
  assert.equal(t.at(-1).fecha, '2026-12-20');
  assert.equal(tiempos(lunes(21), 15).length, 71);
});

test('7 días desde el lunes temprano, calculado a mano', () => {
  const p = porciones(tiempos(lunes(8), 7));
  // 7 desayunos con 2 huevos + 2 claras
  assert.equal(p.huevo, 28);
  // almuerzos 7 × 2.25 + cenas 7 × 1.5 + 4 días de fuerza + gallo pinto (2+1+1+2+1 = 7) × 0.5
  assert.equal(p.arroz, 33.75);
  // 7 almuerzos + 7 cenas + 7 × 0.17
  assert.equal(p.frijoles, 15.19);
  assert.equal(p.fruta, 7);
  assert.equal(p.res, 1);
  assert.equal(p.carne_molida, 1);
  assert.equal(p.gallo_pinto, 0);
  assert.equal(p.clara, undefined);
  assert.equal(p.pavo, undefined);
});

test('empezar después del desayuno quita sus porciones', () => {
  const p = porciones(tiempos(lunes(13), 7, [{ fecha: '2026-12-14', tiempo: 'desayuno' }]));
  assert.equal(p.huevo, 24);
  assert.equal(p.fruta, 6);
  assert.equal(p.res, 1); // a las 13:00 el almuerzo del lunes todavía cuenta
  assert.equal(porciones(tiempos(lunes(15), 7)).res, undefined); // a las 15:00 ya pasó
});

const fila = (estado, porciones) => ({ id: 'x', estado, actualizado: '2026-12-14T00:00:00.000Z', ...(porciones == null ? {} : { porciones }) });
const alacenaDe = (o) => new Map(Object.entries(o).map(([id, f]) => [id, { ...f, id }]));
const lista = (alacena, dias = 7) => listaDeCompras(plan, alacenaDe(alacena), tiempos(lunes(8), dias));
const renglon = (r, id) => r.renglones.find((x) => x.id === id);

test('sin unidades: según el estado', () => {
  const r = lista({ huevo: fila('no_hay'), fruta: fila('poco'), arroz: fila('hay') });
  assert.deepEqual([renglon(r, 'huevo').motivo, renglon(r, 'huevo').unidades], ['comprar', 1]);
  assert.deepEqual([renglon(r, 'fruta').motivo, renglon(r, 'fruta').unidades], ['comprar', 7]);
  assert.deepEqual([renglon(r, 'arroz').motivo, renglon(r, 'arroz').paraReceta], ['revisar', 3.5]);
  assert.deepEqual([renglon(r, 'pollo').motivo, renglon(r, 'pollo').estado], ['comprar', 'sin_revisar']);
});

test('con unidades: compra solo lo que falta y cuenta lo que alcanza', () => {
  // 28 huevos: con 20 faltan 8 → 1 cartón; con 30 alcanza
  assert.equal(renglon(lista({ huevo: fila('hay', 20) }), 'huevo').unidades, 1);
  const r = lista({ huevo: fila('hay', 30) });
  assert.equal(renglon(r, 'huevo'), undefined);
  assert.equal(r.alcanzan, 1);
  // 7 desayunos + 7 cenas = 14 porciones de ¼; con 6 en casa faltan 8 → 2 aguacates
  assert.equal(renglon(lista({ aguacate: fila('hay', 6) }), 'aguacate').unidades, 2);
});

test('15 días y recordatorios sin cantidad', () => {
  const r = lista({}, 15);
  assert.equal(renglon(r, 'fruta').unidades, 15);
  assert.equal(renglon(r, 'huevo').unidades, 2); // 60 huevos
  assert.deepEqual([renglon(r, 'vegetales').motivo, renglon(r, 'vegetales').unidades], ['recordar', null]);
  assert.equal(renglon(r, 'gallo_pinto'), undefined);
});

test('sin receta, el gallo pinto vuelve a ser recordatorio', () => {
  const crudo = planCrudo();
  delete crudo.ingredientes.find((i) => i.id === 'gallo_pinto').receta;
  const sinReceta = indexarPlan(crudo);
  const r = listaDeCompras(sinReceta, new Map(), tiemposDelHorizonte(sinReceta, [], lunes(8), HORAS_POR_DEFECTO, 7));
  assert.deepEqual([renglon(r, 'gallo_pinto').motivo, renglon(r, 'gallo_pinto').necesarias], ['recordar', 7]);
  assert.equal(renglon(r, 'arroz').necesarias, 30.25);
});

test('umbral de Poco y No hay', () => {
  const huevo = plan.ingrediente.get('huevo');
  assert.deepEqual([30, 7.5, 7.4, 0.0000001, 0].map((p) => estadoPorPorciones(p, huevo)), ['hay', 'hay', 'poco', 'no_hay', 'no_hay']);
  assert.equal(conPorciones(fila('hay', 1), -3, huevo, lunes(8)).porciones, 0);
});

test('consumo: resta con claras y receta, nunca baja de 0, y deshacer devuelve exacto', () => {
  const alacena = alacenaDe({ huevo: fila('hay', 10), arroz: fila('hay', 0.4), frijoles: fila('hay', 24), aguacate: fila('hay') });
  const { filas, descontado } = descontar(plan, alacena, plan.opcion.get('des_pinto'), lunes(8));
  assert.deepEqual(descontado, { huevo: 4, arroz: 0.4, frijoles: 0.34 });
  const despues = new Map(filas.map((f) => [f.id, f]));
  assert.deepEqual([despues.get('huevo').porciones, despues.get('huevo').estado], [6, 'poco']);
  assert.deepEqual([despues.get('arroz').porciones, despues.get('arroz').estado], [0, 'no_hay']);
  const vuelta = new Map(devolver(plan, despues, descontado, lunes(9)).map((f) => [f.id, f]));
  assert.deepEqual(['huevo', 'arroz', 'frijoles'].map((id) => [vuelta.get(id).porciones, vuelta.get(id).estado]),
    [[10, 'hay'], [0.4, 'poco'], [24, 'hay']]);
  // Si dejó de contar unidades, no se toca.
  assert.deepEqual(devolver(plan, alacenaDe({ huevo: fila('hay') }), { huevo: 4 }, lunes(9)), []);
});
