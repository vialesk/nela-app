import test from 'node:test';
import assert from 'node:assert/strict';
import { diaDe, fechaCorta, fechaISO, HORAS_POR_DEFECTO, horasValidas, semanaDe, tiempoActual } from '../js/logic/fechas.js';
import { contarCarneRoja, superaCarneRoja } from '../js/logic/carne-roja.js';
import { plan } from './ayuda.js';

const a = (h, m) => new Date(2026, 11, 7, h, m);

test('fechas locales, también cerca de medianoche', () => {
  assert.equal(fechaISO(a(23, 59)), '2026-12-07');
  assert.equal(fechaCorta(a(0, 0)), '07/12/2026');
  assert.equal(diaDe(a(12, 0)), 'lunes');
  assert.equal(diaDe(new Date(2026, 11, 13)), 'domingo');
});

test('la semana va de lunes a domingo y cruza el año', () => {
  assert.deepEqual(semanaDe(new Date(2026, 11, 13)), { inicio: '2026-12-07', fin: '2026-12-13' });
  assert.deepEqual(semanaDe(new Date(2027, 0, 1)), { inicio: '2026-12-28', fin: '2027-01-03' });
});

test('tiempo actual según las horas', () => {
  const t = (h, m, horas) => tiempoActual(a(h, m), plan.tiempos, horas);
  assert.equal(t(0, 0), 'desayuno');
  assert.equal(t(9, 29), 'desayuno');
  assert.equal(t(9, 30), 'merienda1');
  assert.equal(t(14, 0), 'almuerzo');
  assert.equal(t(17, 0), 'merienda2');
  assert.equal(t(17, 30), 'cena');
  assert.equal(t(9, 30, { ...HORAS_POR_DEFECTO, desayuno: '10:00' }), 'desayuno');
});

test('las horas deben estar completas y en orden', () => {
  assert.ok(horasValidas(HORAS_POR_DEFECTO, plan.tiempos));
  assert.ok(!horasValidas({ ...HORAS_POR_DEFECTO, desayuno: '12:00' }, plan.tiempos));
  assert.ok(!horasValidas({ ...HORAS_POR_DEFECTO, cena: '20:00', almuerzo: '' }, plan.tiempos));
  assert.ok(!horasValidas(undefined, plan.tiempos));
});

test('carne roja: cuenta la semana y avisa al llegar al máximo', () => {
  const c = (fecha, tiempo = 'almuerzo') => ({ fecha, tiempo, carne_roja: true });
  const viernes = new Date(2026, 11, 11);
  const res = plan.opcion.get('alm_res');
  const dos = [c('2026-12-06'), c('2026-12-07'), c('2026-12-10'), { ...c('2026-12-09'), carne_roja: false }];
  assert.equal(contarCarneRoja(dos, viernes), 2);
  assert.ok(superaCarneRoja(plan, dos, viernes, res));
  assert.ok(!superaCarneRoja(plan, dos, viernes, plan.opcion.get('alm_pollo')));
  // La comida que ya ocupa ese mismo tiempo no se cuenta contra sí misma.
  assert.ok(!superaCarneRoja(plan, dos, new Date(2026, 11, 10), res));
  assert.ok(!superaCarneRoja(plan, dos, new Date(2026, 11, 14), res));
});
