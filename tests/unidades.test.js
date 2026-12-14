import test from 'node:test';
import assert from 'node:assert/strict';
import { cantidad } from '../js/vistas/unidades.js';
import { plan } from './ayuda.js';

const i = (id) => plan.ingrediente.get(id);

test('cantidades de compra legibles y aproximadas', () => {
  assert.equal(cantidad(15, i('fruta')), '≈ 15 frutas');
  assert.equal(cantidad(1, i('fruta')), '≈ 1 fruta');
  assert.equal(cantidad(2, i('huevo')), '≈ 2 × Cartón de 30');
  assert.equal(cantidad(2, i('aguacate')), '≈ 2 × aguacate');
  assert.equal(cantidad(1, i('res')), '≈ 1 × 1 kg crudo');
  assert.equal(cantidad(1, i('pollo')), '≈ 1 × 1 kg pechuga cruda');
  assert.equal(cantidad(0.87, i('huevo')), '≈ 0.9 × Cartón de 30');
  assert.equal(cantidad(0.02, i('arroz')), '≈ < 0.1 × Bolsa 1.8 kg (crudo)');
});
