// Contraste WCAG AA de los colores de la app, en modo claro y oscuro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
const variables = (bloque) => Object.fromEntries([...bloque.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{3,6})/gi)].map((m) => [m[1], m[2]]));
const claro = variables(css.match(/:root\s*\{[^}]*\}/)[0]);
const oscuro = { ...claro, ...variables(css.match(/prefers-color-scheme: dark\)\s*\{\s*:root\s*\{[^}]*\}/)[0]) };

const canal = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function luminancia(hex) {
  const h = hex.slice(1).length === 3 ? [...hex.slice(1)].map((x) => x + x).join('') : hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => canal(parseInt(h.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// [texto, fondo, mínimo]: 4.5 para texto normal; 3 para bordes de controles, íconos y marcas del gráfico.
const PARES = [
  ...['fondo', 'tarjeta', 'tinte', 'ok', 'medio', 'falta'].map((f) => ['texto', f, 4.5]),
  ...['fondo', 'tarjeta', 'tinte'].map((f) => ['suave', f, 4.5]),
  ['acento', 'fondo', 4.5], ['acento', 'tarjeta', 4.5], ['acento', 'tinte', 4.5],
  ['sobre-acento', 'acento', 4.5],
  ['peligro', 'tarjeta', 4.5], ['peligro', 'fondo', 4.5],
  ['fondo', 'texto', 4.5], // avisos (toast)
  ['acento', 'tarjeta', 3], ['peligro', 'tarjeta', 3], // bordes de botones y marcas del gráfico
];

for (const [modo, colores] of [['claro', claro], ['oscuro', oscuro]]) {
  test(`contraste AA en modo ${modo}`, () => {
    const malos = PARES.map(([t, f, min]) => [t, f, min, contraste(colores[t], colores[f])])
      .filter(([, , min, c]) => c < min).map(([t, f, min, c]) => `${t} sobre ${f}: ${c.toFixed(2)} < ${min}`);
    assert.deepEqual(malos, []);
  });
}

test('el cálculo de contraste es correcto', () => {
  assert.equal(contraste('#000000', '#ffffff').toFixed(1), '21.0');
  assert.equal(contraste('#777777', '#ffffff').toFixed(2), '4.48');
});
