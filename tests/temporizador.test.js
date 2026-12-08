import test from 'node:test';
import assert from 'node:assert/strict';
import { ajustarDescanso, finDeEntreno, formatoTiempo, iniciarDescanso, restante } from '../js/logic/temporizador.js';

const T = 1_000_000;

test('el descanso sigue correcto después de 60 s con la pantalla bloqueada', () => {
  const d = iniciarDescanso(T, 150);
  assert.equal(restante(d, T), 150);
  assert.equal(restante(d, T + 60_000), 90);
  assert.equal(restante(d, T + 149_500), 1);
  assert.equal(restante(d, T + 150_000), 0);
  assert.equal(restante(d, T + 999_000), 0);
});

test('−15 y +15 segundos', () => {
  const d = iniciarDescanso(T, 60);
  assert.equal(restante(ajustarDescanso(d, 15, T), T), 75);
  assert.equal(restante(ajustarDescanso(d, -15, T), T), 45);
  assert.equal(restante(ajustarDescanso(d, -15, T + 50_000), T + 50_000), 0);
  // Ya terminado: +15 cuenta desde ahora y vuelve a avisar.
  const otra = ajustarDescanso({ ...d, avisado: true }, 15, T + 100_000);
  assert.equal(restante(otra, T + 100_000), 15);
  assert.equal(otra.avisado, false);
});

test('formato de tiempo', () => {
  assert.deepEqual([0, 9, 90, 3600, 3725.9].map(formatoTiempo), ['0:00', '0:09', '1:30', '1:00:00', '1:02:05']);
});

test('si olvidó terminar, la duración llega al último ✓', () => {
  const e = { ejercicios: [{ filas: [{ hecha: true, hora: T }, { hecha: false, hora: null }] }] };
  assert.equal(finDeEntreno(e, T + 29 * 60_000), T + 29 * 60_000);
  assert.equal(finDeEntreno(e, T + 31 * 60_000), T);
  assert.equal(finDeEntreno({ ejercicios: [] }, T), T);
});
