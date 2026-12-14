import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/logic/progreso.js';
import { plan } from './ayuda.js';

const peso = (fecha, kg) => ({ fecha, kg });

test('fechas válidas, sin futuras', () => {
  assert.ok(P.fechaValida('2026-12-14', '2026-12-14'));
  assert.ok(!P.fechaValida('2026-12-15', '2026-12-14'));
  assert.ok(!P.fechaValida('2026-02-30', '2026-12-14'));
  assert.ok(!P.fechaValida('14/12/2026', '2026-12-14'));
  assert.ok(P.enRango(68.4, P.LIMITES.kg) && !P.enRango(15, P.LIMITES.kg) && !P.enRango(Number.NaN, P.LIMITES.cm));
});

test('semanas de lunes a domingo, con cruce de año y pocos datos', () => {
  const pesos = [peso('2026-12-28', 70), peso('2026-12-30', 69), peso('2027-01-03', 68.5), peso('2027-01-04', 68)];
  const s = P.semanasDePeso(pesos, '2027-01-06', 3);
  assert.deepEqual(s.map((x) => [x.inicio, x.fin]), [['2026-12-21', '2026-12-27'], ['2026-12-28', '2027-01-03'], ['2027-01-04', '2027-01-10']]);
  assert.deepEqual(s.map((x) => [x.promedio, x.pocos]), [[null, true], [69.17, false], [68, true]]);
  assert.deepEqual(P.semanasDePeso([peso('2026-12-14', 1), peso('2026-12-15', 2)], '2026-12-20', 1)[0].pocos, true);
});

test('cambio contra la semana anterior', () => {
  const s = P.semanasDePeso([peso('2026-12-08', 70), peso('2026-12-14', 69.7)], '2026-12-16', 3);
  assert.equal(P.cambioSemanal(s).kg, -0.3);
  // Si la semana actual no tiene datos, compara la última con datos contra la anterior a ella.
  assert.equal(P.cambioSemanal(P.semanasDePeso([peso('2026-12-01', 71), peso('2026-12-08', 70)], '2026-12-16', 4)).kg, -1);
  assert.equal(P.cambioSemanal(P.semanasDePeso([peso('2026-12-01', 71), peso('2026-12-14', 70)], '2026-12-16', 4)), null);
  assert.equal(P.cambioSemanal(P.semanasDePeso([], '2026-12-16')), null);
});

test('lee el ritmo esperado del plan', () => {
  assert.deepEqual(P.leerRitmo(plan.seguimiento.ritmo_esperado), { desde: -0.2, hasta: -0.4 });
  assert.deepEqual(P.leerRitmo('-0,25 a -0,5 kg/semana'), { desde: -0.25, hasta: -0.5 });
  assert.equal(P.leerRitmo('bajar poco a poco'), null);
});

test('geometría del gráfico', () => {
  assert.equal(P.geometria(P.semanasDePeso([], '2026-12-16'), null).vacio, true);
  const pesos = ['2026-11-23', '2026-11-25', '2026-11-27', '2026-12-14'].map((f, i) => peso(f, 70 - i * 0.2));
  const semanas = P.semanasDePeso(pesos, '2026-12-16');
  const g = P.geometria(semanas, { desde: -0.2, hasta: -0.4 });
  assert.equal(g.puntos.length, 4);
  assert.deepEqual(g.promedios.map((p) => p.pocos), [false, true]);
  assert.ok(g.puntos.every((p) => p.x >= g.margen.izquierda && p.x <= g.ancho - g.margen.derecha && p.y >= g.margen.arriba && p.y <= g.alto - g.margen.abajo));
  assert.equal(g.banda.length, 4);
  assert.ok(g.banda[1].y > g.banda[0].y); // baja con el tiempo (y crece hacia abajo)
  assert.ok(g.marcasY.length >= 2 && g.marcasY.length <= 5);
  // Un solo valor no deja la escala en cero.
  const uno = P.geometria(P.semanasDePeso([peso('2026-12-14', 65)], '2026-12-16'), null);
  assert.ok(Number.isFinite(uno.puntos[0].y) && !uno.banda);
  // Valores extremos.
  const extremo = P.geometria(P.semanasDePeso([peso('2026-12-14', 20), peso('2026-12-15', 300)], '2026-12-16'), null);
  assert.ok(extremo.puntos.every((p) => p.y >= 0 && p.y <= extremo.alto));
});

test('medidas con cambio contra la anterior del mismo dato', () => {
  const m = P.medidasConCambio([
    { fecha: '2026-11-30', cintura: 80, cadera: 100 },
    { fecha: '2026-12-07', cintura: 79.5 },
    { fecha: '2026-12-14', cintura: 79, cadera: 99.2 },
  ]);
  assert.deepEqual(m.map((x) => x.cambio), [{ cintura: -0.5, cadera: -0.8 }, { cintura: -0.5 }, {}]);
});

test('aviso de medidas a los 14 días y posponer', () => {
  const ajustes = { primerUso: '2026-12-01T15:00:00.000Z' };
  assert.equal(P.tocaMedir([], ajustes, '2026-12-14'), false);
  assert.equal(P.tocaMedir([], ajustes, '2026-12-15'), true);
  assert.equal(P.tocaMedir([{ fecha: '2026-12-10' }], ajustes, '2026-12-23'), false);
  assert.equal(P.tocaMedir([{ fecha: '2026-12-10' }], ajustes, '2026-12-24'), true);
  assert.equal(P.tocaMedir([{ fecha: '2026-12-10' }], { ...ajustes, medidasDespues: '2026-12-27' }, '2026-12-26'), false);
  assert.equal(P.tocaMedir([{ fecha: '2026-12-10' }], { ...ajustes, medidasDespues: '2026-12-27' }, '2026-12-27'), true);
});

test('resumen semanal, armado a mano', () => {
  const comidas = [
    { fecha: '2026-12-13', tiempo: 'cena', carne_roja: true }, // domingo anterior: no cuenta
    { fecha: '2026-12-14', tiempo: 'almuerzo', carne_roja: true },
    { fecha: '2026-12-14', tiempo: 'cena', carne_roja: false },
    { fecha: '2026-12-16', tiempo: 'desayuno', carne_roja: false },
  ];
  const entrenos = [{ fecha: '2026-12-14', sesion: 'lower_a' }, { fecha: '2026-12-15', sesion: 'cardio' }, { fecha: '2026-12-16', sesion: 'upper_a' }, { fecha: '2026-12-12', sesion: 'upper_b' }];
  const pesos = [peso('2026-12-14', 70), peso('2026-12-16', 69)];
  const r = P.resumenSemanal(plan, { comidas, entrenos, pesos }, '2026-12-17');
  assert.deepEqual([r.comidas, r.fuerza, r.cardio, r.carneRoja], [
    { hechas: 3, total: 35 }, { hechos: 2, total: 4 }, { hechos: 1, total: 1 }, { hechas: 1, max: 2 }]);
  assert.deepEqual([r.peso.promedio, r.peso.pocos], [69.5, true]);
  assert.equal(P.resumenSemanal(plan, { comidas: [], entrenos: [], pesos: [] }, '2026-12-17').peso, null);
});
