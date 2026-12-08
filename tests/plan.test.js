import test from 'node:test';
import assert from 'node:assert/strict';
import { erroresDelPlan, extraDeFuerza, sinNombrePropio, usosPorIngrediente } from '../js/logic/plan.js';
import { plan, planCrudo } from './ayuda.js';

test('plan.json es íntegro', () => assert.deepEqual(erroresDelPlan(planCrudo()), []));

test('detecta planes rotos', () => {
  assert.ok(erroresDelPlan(null).length);
  assert.ok(erroresDelPlan({}).length);
  const p = planCrudo();
  p.semana.lunes.cena[0] = 'no_existe';
  assert.deepEqual(erroresDelPlan(p), ['lunes/cena: opción inválida no_existe']);
});

test('usos por semana cuenta opciones distintas', () => {
  const usos = usosPorIngrediente(plan);
  assert.equal(usos.get('huevo'), 6); // 5 desayunos + omelette; la clara no suma aparte
  assert.equal(usos.get('papa'), 1);
  assert.equal(usos.has('clara'), false);
});

test('extra de fuerza solo en la cena de los días indicados', () => {
  const cena = plan.opcion.get('cen_pollo');
  assert.match(extraDeFuerza(plan, 'lunes', cena), /⅓ tz cocido de arroz/);
  assert.equal(extraDeFuerza(plan, 'miercoles', cena), null);
  assert.equal(extraDeFuerza(plan, 'lunes', plan.opcion.get('alm_res')), null);
  assert.equal(extraDeFuerza(plan, 'lunes', plan.opcion.get('cen_omelette')), plan.regla.get('dia_fuerza').texto);
});

test('no se muestran nombres propios', () => {
  assert.equal(sinNombrePropio('No está validado para Fulana.'), 'No está validado.');
  assert.equal(sinNombrePropio('Agua para el gimnasio.'), 'Agua para el gimnasio.');
  assert.match(sinNombrePropio(plan.aviso), /validado por una nutricionista\.$/);
});
