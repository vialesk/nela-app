import test from 'node:test';
import assert from 'node:assert/strict';
import { claveEjercicio, esAsistida, interpretarObjetivo, leerNumero, objetivoValido } from '../js/logic/objetivo.js';
import { incremento, sugerirPeso } from '../js/logic/progresion.js';
import { plan } from './ayuda.js';

test('interpreta los formatos de reps', () => {
  const casos = {
    '8–10': ['reps', 8, 10], '8-10': ['reps', 8, 10], 15: ['reps', 15, 15], '10 por pierna': ['reps', 10, 10],
    '12 series raras': ['reps', 12, 12], '30–45 s': ['tiempo', 30, 45], '20–30 s por lado': ['tiempo', 20, 30],
    '35–45 min': ['cardio', 35, 45], 'máx. con RIR 2': ['reps', null, null],
  };
  for (const [texto, [tipo, min, max]] of Object.entries(casos)) assert.deepEqual(interpretarObjetivo(texto), { tipo, min, max }, texto);
});

test('todos los objetivos del plan son válidos', () => {
  for (const s of Object.values(plan.rutina.sesiones)) for (const e of s.ejercicios) assert.ok(objetivoValido(e.reps), e.reps);
  for (const malo of ['', 'muchas', '0', '10–8']) assert.ok(!objetivoValido(malo), malo);
});

test('nombres y números', () => {
  assert.equal(claveEjercicio('  Jalón  al PECHO '), 'jalon al pecho');
  assert.ok(esAsistida('Dominada asistida') && esAsistida('Dominadas asistidas en máquina'));
  assert.ok(!esAsistida('Jalón al pecho o dominadas asistidas'));
  assert.equal(leerNumero('12,5'), 12.5);
  assert.equal(leerNumero(' '), null);
  for (const malo of ['-5', 'abc', '1.2.3', '1e3']) assert.ok(Number.isNaN(leerNumero(malo)), malo);
  assert.ok(Number.isNaN(leerNumero('8.5', { entero: true })));
});

test('incremento según el equipo', () => {
  assert.equal(incremento('Hip thrust con barra'), '+2.5 kg');
  assert.equal(incremento('Remo con mancuerna a una mano'), '+1–2 kg');
  for (const n of ['Peso muerto rumano (barra o mancuernas)', 'Sentadilla (barra, goblet o hack)', 'Face pull en polea']) assert.equal(incremento(n), null, n);
});

const hip = { nombre: 'Hip thrust con barra', series: 3, reps: '8–10' };
const filas = (reps, rir, kg = 40) => reps.map((r, i) => ({ serie: i + 1, kg, reps: r, rir: rir[i] }));

test('en el tope con RIR ≥ 1 sugiere subir', () => {
  assert.equal(sugerirPeso(hip, filas([10, 10, 11], [2, 1, 1])), 'Suba peso: +2.5 kg');
  assert.equal(sugerirPeso({ ...hip, nombre: 'Prensa' }, filas([10, 10, 10], [2, 1, 1])), 'Suba peso: + el mínimo disponible');
});

test('en el tope con RIR vacío sugiere con condición', () => {
  const texto = 'Si le sobraron 1–2 reps, suba +2.5 kg';
  assert.equal(sugerirPeso(hip, filas([10, 10, 10], [null, null, null])), texto);
  assert.equal(sugerirPeso(hip, filas([10, 10, 10], [2, null, 1])), texto);
});

test('con algún RIR 0 se repite el peso', () => {
  assert.equal(sugerirPeso(hip, filas([10, 10, 10], [2, 1, 0])), 'Repita el peso');
  assert.equal(sugerirPeso(hip, filas([10, 10, 10], [null, null, 0])), 'Repita el peso');
});

test('sin llegar al tope, o con series de menos, busca más reps', () => {
  const texto = 'Repita el peso y busque más reps';
  assert.equal(sugerirPeso(hip, filas([10, 10, 9], [2, 2, 2])), texto);
  assert.equal(sugerirPeso(hip, filas([10, 10], [2, 2])), texto);
});

test('una serie extra no cambia la sugerencia', () => {
  assert.equal(sugerirPeso(hip, filas([10, 10, 10, 5], [2, 2, 1, 0])), 'Suba peso: +2.5 kg');
});

test('sin sugerencia: sin historial, por tiempo, al máximo, sin kg y asistidas', () => {
  const bien = filas([10, 10, 10], [2, 2, 2]);
  assert.equal(sugerirPeso(hip, null), null);
  assert.equal(sugerirPeso({ ...hip, reps: '30–45 s' }, bien), null);
  assert.equal(sugerirPeso({ ...hip, reps: 'máx. con RIR 2' }, bien), null);
  assert.equal(sugerirPeso(hip, filas([10, 10, 10], [2, 2, 2], null)), null);
  assert.equal(sugerirPeso({ ...hip, nombre: 'Dominadas asistidas' }, bien), null);
});
