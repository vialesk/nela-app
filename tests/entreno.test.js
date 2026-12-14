import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/logic/entreno.js';
import { dosLowerSeguidos, editarSesion, fuerzaHoy, ordenSesiones, sesionVigente, siguienteSesion } from '../js/logic/rutina.js';
import { plan } from './ayuda.js';

const lowerA = sesionVigente(plan, new Map(), 'lower_a');
const dia = (n, h = 12) => new Date(Date.UTC(2026, 11, n, h));
const hacer = (n, kg, { sesion = lowerA, entrenos = [], reps = 10, rir = 1 } = {}) => {
  const a = E.crearEntreno(sesion, entrenos, dia(n), `2026-12-${String(n).padStart(2, '0')}`);
  for (const e of a.ejercicios) for (const f of e.filas) {
    Object.assign(f, e.tipo === 'reps' ? { kg, reps, rir } : e.tipo === 'tiempo' ? { seg: 40 } : { min: 40, km: null }, { hecha: true, hora: dia(n).getTime() + 60_000 });
  }
  return a;
};

test('el primer entreno sale vacío con las series del plan', () => {
  const a = E.crearEntreno(lowerA, [], dia(7), '2026-12-07');
  assert.deepEqual(a.ejercicios.map((e) => e.filas.length), [4, 3, 3, 3, 3, 3]);
  assert.deepEqual(a.ejercicios[0].filas[0], { serie: 1, hecha: false, hora: null, kg: null, reps: null, rir: null });
  assert.deepEqual(a.ejercicios[5].filas[0], { serie: 1, hecha: false, hora: null, seg: null });
});

test('la próxima vez prellena kg y reps de la misma serie, pero no el RIR', () => {
  const previo = hacer(7, 40);
  previo.ejercicios[0].filas[1].hecha = false;
  previo.ejercicios[0].filas[2].kg = 45;
  const cerrado = E.cerrarEntreno(previo, dia(7, 13));
  const [hip] = E.crearEntreno(lowerA, [cerrado], dia(14), '2026-12-14').ejercicios;
  assert.deepEqual(hip.filas.map((f) => f.kg), [40, null, 45, 40]);
  assert.ok(hip.filas.every((f) => f.rir === null && !f.hecha));
  assert.equal(E.filaAnterior(cerrado.ejercicios[0], 3).rir, 1);
});

test('cerrar guarda solo series con ✓ y quita ejercicios vacíos', () => {
  const a = hacer(7, 40);
  a.ejercicios[5].filas.forEach((f) => { f.hecha = false; });
  const c = E.cerrarEntreno(a, dia(7, 13));
  assert.equal(c.ejercicios.length, 5);
  assert.equal('descanso' in c, false);
});

test('resumen: series, volumen sin duplicar y récords desde la segunda vez', () => {
  const uno = E.cerrarEntreno(hacer(7, 40), new Date(dia(7).getTime() + 3_600_000 / 4));
  const r1 = E.resumir(uno, [uno]);
  assert.deepEqual([r1.segundos, r1.series, r1.volumen, r1.records.length], [900, 19, 16 * 400, 0]);
  const dos = E.cerrarEntreno(hacer(14, 42.5), dia(14, 13));
  assert.deepEqual(E.resumir(dos, [uno, dos]).records[0], { nombre: 'Hip thrust con barra', tipo: 'peso', valor: 42.5 });
  const masReps = E.cerrarEntreno(hacer(14, 40, { reps: 12 }), dia(14, 13));
  assert.equal(E.resumir(masReps, [uno, masReps]).records[0].tipo, 'rm');
  assert.deepEqual(E.resumir(E.cerrarEntreno(hacer(14, 40), dia(14, 13)), [uno]).records, []);
});

test('las asistidas no suman volumen ni récord', () => {
  const sesion = { id: 'upper_b', nombre: 'X', ejercicios: [{ nombre: 'Dominadas asistidas', series: 2, reps: '8', descanso_s: 60 }] };
  const a = E.cerrarEntreno(hacer(7, 20, { sesion }), dia(7, 13));
  const b = E.cerrarEntreno(hacer(8, 30, { sesion }), dia(8, 13));
  assert.deepEqual([E.resumir(b, [a, b]).volumen, E.resumir(b, [a, b]).records], [0, []]);
  assert.equal(E.mejores(b.ejercicios), null);
});

test('mejor serie y Epley', () => {
  assert.equal(E.epley({ kg: 60, reps: 1 }), 60);
  assert.equal(E.epley({ kg: 60, reps: 10 }), 80);
  const m = E.mejores([{ nombre: 'x', tipo: 'reps', filas: [{ kg: 50, reps: 5 }, { kg: 50, reps: 8 }, { kg: 45, reps: 15 }] }]);
  assert.deepEqual([m.serie, m.rm], [{ kg: 50, reps: 8 }, 67.5]);
});

test('reemplazar conserva las series hechas', () => {
  const a = E.crearEntreno(lowerA, [], dia(7), '2026-12-07');
  assert.deepEqual(E.reemplazarEjercicio(a.ejercicios, 0, 'Puente', []).map((e) => e.nombre).slice(0, 2), ['Puente', a.ejercicios[1].nombre]);
  a.ejercicios[0].filas[0].hecha = true;
  const [viejo, nuevo] = E.reemplazarEjercicio(a.ejercicios, 0, 'Puente', []);
  assert.deepEqual([viejo.filas.length, nuevo.nombre, nuevo.filas.length, nuevo.series], [1, 'Puente', 3, 3]);
});

test('corregir un entreno: valida y renumera', () => {
  const a = E.cerrarEntreno(hacer(7, 40), dia(7, 13));
  assert.equal(E.problemaEntreno(a), null);
  const b = structuredClone(a);
  b.ejercicios[0].filas[1].reps = null;
  assert.match(E.problemaEntreno(b), /Hip thrust con barra, serie 2: falta anotar las reps/);
  b.ejercicios[0].filas[1].reps = Number.NaN; // lo que deja un texto inválido
  assert.match(E.problemaEntreno(b), /revise el número de reps/);
  b.ejercicios[0].filas[1].reps = 8.5;
  assert.match(E.problemaEntreno(b), /revise el número de reps/);
  b.ejercicios[0].filas[1].reps = 8;
  b.ejercicios[0].filas[1].rir = 11;
  assert.match(E.problemaEntreno(b), /de rir/);
  b.ejercicios[0].filas.splice(1, 1);
  b.ejercicios[1].filas = [];
  const c = E.ordenarEntreno(b);
  assert.deepEqual(c.ejercicios[0].filas.map((f) => f.serie), [1, 2, 3]);
  assert.equal(c.ejercicios.length, a.ejercicios.length - 1);
  assert.equal(E.problemaValor('kg', null), null);
});

test('mover dentro de los límites', () => {
  assert.deepEqual(E.mover([1, 2, 3], 0, 1), [2, 1, 3]);
  assert.deepEqual(E.mover([1, 2, 3], 2, -1), [1, 3, 2]);
  assert.deepEqual(E.mover([1, 2, 3], 0, -1), [1, 2, 3]);
});

test('siguiente sesión según la última hecha', () => {
  assert.deepEqual(ordenSesiones(plan), ['lower_a', 'upper_a', 'cardio', 'lower_b', 'upper_b']);
  const tras = (s) => siguienteSesion(plan, [{ sesion: s }], 'domingo');
  assert.equal(tras('lower_a'), 'upper_a');
  assert.equal(tras('upper_b'), 'lower_a');
  assert.equal(siguienteSesion(plan, [], 'jueves'), 'lower_b');
  assert.equal(siguienteSesion(plan, [], 'sabado'), 'lower_a');
  assert.ok(dosLowerSeguidos(plan, [{ sesion: 'lower_a' }], 'lower_b'));
  assert.ok(!dosLowerSeguidos(plan, [{ sesion: 'lower_a' }, { sesion: 'cardio' }], 'lower_b'));
  assert.ok(!dosLowerSeguidos(plan, [], 'lower_b'));
});

test('la rutina editada gana al plan y avisa si el plan cambia', () => {
  const fila = editarSesion(plan, 'cardio', [{ nombre: 'Remo', series: 1, reps: '20 min', descanso_s: 0 }]);
  const v = sesionVigente(plan, new Map([['cardio', fila]]), 'cardio');
  assert.deepEqual([v.ejercicios[0].nombre, v.editada, v.planCambio], ['Remo', true, false]);
  assert.equal(sesionVigente(plan, new Map([['cardio', { ...fila, base: '[]' }]]), 'cardio').planCambio, true);
});

test('fuerza hoy: registrada, en curso, por calendario; el cardio no cuenta', () => {
  const e = (sesion, fecha = '2026-12-07') => ({ sesion, fecha });
  const f = (entrenos, activo, d) => fuerzaHoy(plan, entrenos, activo, '2026-12-07', d);
  assert.equal(f([e('upper_a')], null, 'domingo'), 'si');
  assert.equal(f([], e('lower_b'), 'miercoles'), 'si');
  assert.equal(f([e('cardio')], null, 'miercoles'), null);
  assert.equal(f([e('cardio')], null, 'lunes'), 'quizas');
  assert.equal(f([e('lower_a', '2026-12-06')], null, 'lunes'), 'quizas');
  assert.equal(f([], null, 'sabado'), null);
});
