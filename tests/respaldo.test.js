import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRespaldo, leerRespaldo, tocaRespaldar } from '../js/logic/respaldo.js';

const ahora = new Date('2026-12-07T18:00:00Z');
const datos = () => ({
  alacena: [{ id: 'huevo', estado: 'poco', actualizado: ahora.toISOString() }],
  comidas: [{ fecha: '2026-12-07', tiempo: 'cena', opcionId: 'cen_pollo', nombre: 'X', carne_roja: false,
    macros: { kcal: 1, proteina: 1, carbos: 1, grasa: 1 }, hora: ahora.toISOString() }],
  ajustes: { primerUso: ahora.toISOString(), ultimoRespaldo: ahora.toISOString(), horas: { desayuno: '09:00' } },
});

test('ida y vuelta conserva los datos', () => {
  assert.deepEqual(leerRespaldo(JSON.stringify(crearRespaldo(datos(), ahora))).datos, datos());
});

test('rechaza archivos ajenos, dañados o de otro formato', () => {
  const con = (f) => { const r = crearRespaldo(datos(), ahora); f(r); return JSON.stringify(r); };
  const malos = ['', 'null', '[]', '{}', con((r) => { r.formato = 2; }), con((r) => { r.datos.alacena[0].estado = 'x'; }),
    con((r) => { delete r.datos.comidas; }), con((r) => { r.datos.comidas[0].fecha = 'ayer'; }),
    con((r) => { r.datos.comidas[0].macros = null; }), con((r) => { r.datos.comidas.push(null); }),
    con((r) => { r.datos.ajustes.horas.desayuno = '25:00'; }), con((r) => { delete r.datos.ajustes; })];
  for (const m of malos) assert.throws(() => leerRespaldo(m), Error, m);
});

test('recordatorio después de 14 días', () => {
  const hace = (d) => new Date(ahora - d * 86_400_000).toISOString();
  assert.equal(tocaRespaldar({ primerUso: hace(40), ultimoRespaldo: hace(14) }, ahora), false);
  assert.equal(tocaRespaldar({ primerUso: hace(40), ultimoRespaldo: hace(15) }, ahora), true);
  assert.equal(tocaRespaldar({ primerUso: hace(15) }, ahora), true);
  assert.equal(tocaRespaldar({ primerUso: hace(1) }, ahora), false);
});
