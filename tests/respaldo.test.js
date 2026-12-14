import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRespaldo, leerRespaldo, tocaRespaldar } from '../js/logic/respaldo.js';

const ahora = new Date('2026-12-07T18:00:00Z');
const entreno = () => ({
  inicio: ahora.toISOString(), fecha: '2026-12-07', sesion: 'lower_a', nombre: 'Lower A',
  ejercicios: [{ nombre: 'Hip thrust', series: 1, reps: '8–10', descanso_s: 60, tipo: 'reps', nota: '',
    filas: [{ serie: 1, kg: 42.5, reps: 10, rir: null, hecha: true, hora: 1 }] }],
});
const datos = () => ({
  alacena: [{ id: 'huevo', estado: 'poco', actualizado: ahora.toISOString(), porciones: 4 }, { id: 'pan', estado: 'hay', actualizado: ahora.toISOString() }],
  comidas: [{ fecha: '2026-12-07', tiempo: 'cena', opcionId: 'cen_pollo', nombre: 'X', carne_roja: false,
    macros: { kcal: 1, proteina: 1, carbos: 1, grasa: 1 }, hora: ahora.toISOString(), descontado: { huevo: 4 } }],
  ajustes: { primerUso: ahora.toISOString(), ultimoRespaldo: ahora.toISOString(), horas: { desayuno: '09:00' } },
  entrenos: [{ ...entreno(), fin: ahora.toISOString() }],
  rutinas: [{ id: 'cardio', base: '[]', ejercicios: [{ nombre: 'Remo', series: 1, reps: '20 min', descanso_s: 0 }] }],
  activo: { ...entreno(), descanso: { fin: 5, avisado: false } },
  pesos: [{ fecha: '2026-12-14', kg: 68.4, hora: ahora.toISOString() }],
  medidas: [{ fecha: '2026-12-14', cintura: 80, cadera: null, hora: ahora.toISOString() }],
});

test('ida y vuelta conserva los datos', () => {
  assert.deepEqual(leerRespaldo(JSON.stringify(crearRespaldo(datos(), ahora))).datos, datos());
});

test('acepta respaldos del formato 2, sin peso ni medidas', () => {
  const { pesos, medidas, ...resto } = datos();
  const viejo = { ...crearRespaldo(resto, ahora), formato: 2 };
  assert.deepEqual(leerRespaldo(JSON.stringify(viejo)).datos, resto);
});

test('acepta respaldos de la Fase 1, sin datos del gym', () => {
  const { alacena, comidas, ajustes } = datos();
  const viejo = { ...crearRespaldo({ alacena, comidas, ajustes }, ahora), formato: 1 };
  assert.deepEqual(leerRespaldo(JSON.stringify(viejo)).datos, { alacena, comidas, ajustes });
});

test('rechaza archivos ajenos, dañados o de otro formato', () => {
  const con = (f) => { const r = crearRespaldo(datos(), ahora); f(r); return JSON.stringify(r); };
  const malos = ['', 'null', '[]', '{}', con((r) => { r.formato = 4; }), con((r) => { r.datos.alacena[0].estado = 'x'; }),
    con((r) => { delete r.datos.comidas; }), con((r) => { r.datos.comidas[0].fecha = 'ayer'; }),
    con((r) => { r.datos.comidas[0].macros = null; }), con((r) => { r.datos.comidas.push(null); }),
    con((r) => { r.datos.ajustes.horas.desayuno = '25:00'; }), con((r) => { delete r.datos.ajustes; }),
    con((r) => { delete r.datos.entrenos; }), con((r) => { delete r.datos.entrenos[0].fin; }), con((r) => { r.datos.activo.ejercicios = 3; }),
    con((r) => { r.datos.entrenos[0].ejercicios[0].filas[0].reps = 'x'; }), con((r) => { r.datos.rutinas[0].ejercicios = []; }),
    con((r) => { delete r.datos.pesos; }), con((r) => { r.datos.pesos[0].kg = 5; }), con((r) => { r.datos.pesos[0].fecha = '14/12/2026'; }),
    con((r) => { r.datos.medidas[0].cintura = null; }), con((r) => { r.datos.ajustes.medidasDespues = 'mañana'; }),
    con((r) => { r.datos.alacena[0].porciones = -1; }), con((r) => { r.datos.comidas[0].descontado = { huevo: 'x' }; })];
  for (const m of malos) assert.throws(() => leerRespaldo(m), Error, m);
});

test('recordatorio después de 14 días', () => {
  const hace = (d) => new Date(ahora - d * 86_400_000).toISOString();
  assert.equal(tocaRespaldar({ primerUso: hace(40), ultimoRespaldo: hace(14) }, ahora), false);
  assert.equal(tocaRespaldar({ primerUso: hace(40), ultimoRespaldo: hace(15) }, ahora), true);
  assert.equal(tocaRespaldar({ primerUso: hace(15) }, ahora), true);
  assert.equal(tocaRespaldar({ primerUso: hace(1) }, ahora), false);
});
