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
  const q = planCrudo();
  q.ingredientes.find((i) => i.id === 'gallo_pinto').receta = { arroz: 0, maiz: 1 };
  assert.deepEqual(erroresDelPlan(q), ['gallo_pinto: no existe el ingrediente maiz', 'gallo_pinto: receta con cantidades inválidas']);
});

test('usos por semana cuenta opciones distintas', () => {
  const usos = usosPorIngrediente(plan);
  assert.equal(usos.get('huevo'), 6); // 5 desayunos + omelette; la clara no suma aparte
  assert.equal(usos.get('papa'), 1);
  assert.equal(usos.has('clara'), false);
});

test('extra de fuerza solo en la cena, según el entreno de hoy', () => {
  const cena = plan.opcion.get('cen_pollo');
  assert.equal(extraDeFuerza(plan, 'si', cena), 'Por su entreno de fuerza de hoy: agregue ⅓ tz cocido de arroz.');
  assert.equal(extraDeFuerza(plan, 'quizas', cena), 'Si entrena hoy: agregue ⅓ tz cocido de arroz.');
  assert.equal(extraDeFuerza(plan, null, cena), null);
  assert.equal(extraDeFuerza(plan, 'si', plan.opcion.get('alm_res')), null);
  assert.equal(extraDeFuerza(plan, 'quizas', plan.opcion.get('cen_omelette')),
    'Si entrena hoy: si la cena no lleva arroz, +1 tortilla o ¼ tz de gallo pinto.');
});

test('no se muestran nombres propios', () => {
  assert.equal(sinNombrePropio('No está validado para Fulana.'), 'No está validado.');
  assert.equal(sinNombrePropio('Agua para el gimnasio.'), 'Agua para el gimnasio.');
  assert.match(sinNombrePropio(plan.aviso), /validado por una nutricionista\.$/);
});
