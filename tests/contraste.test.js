// Contraste WCAG AA de los colores de la app, en modo claro y oscuro, incluido el texto sobre vidrio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
const variables = (bloque) => Object.fromEntries([...bloque.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{3,6}|\d+%)/gi)].map((m) => [m[1], m[2]]));
const claro = variables(css.match(/:root\s*\{[\s\S]*?\n\}/)[0]);
const oscuro = { ...claro, ...variables(css.match(/prefers-color-scheme: dark\)\s*\{\s*:root\s*\{[^}]*\}/)[0]) };

const rgb = (hex) => {
  const h = hex.slice(1).length === 3 ? [...hex.slice(1)].map((x) => x + x).join('') : hex.slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const canal = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminancia = (hex) => { const [r, g, b] = rgb(hex).map(canal); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
/** Vidrio translúcido sobre un fondo. El peor caso no cuenta el blur, que solo promedia los colores de abajo. */
const sobre = (vidrio, alfa, fondo) => `#${rgb(vidrio).map((v, i) => Math.round(alfa * v + (1 - alfa) * rgb(fondo)[i]).toString(16).padStart(2, '0')).join('')}`;

// [texto, fondo, mínimo]: 4.5 para texto normal; 3 para íconos, bordes de controles y marcas del gráfico.
const PARES = [
  ...['fondo', 'tarjeta', 'tinte', 'ok', 'medio', 'falta', 'relleno', 'segmento'].map((f) => ['texto', f, 4.5]),
  ...['fondo', 'tarjeta', 'relleno'].map((f) => ['suave', f, 4.5]), // textos secundarios y el RIR anterior en los campos
  ['acento', 'fondo', 4.5], ['acento', 'tarjeta', 4.5], ['acento', 'tinte', 4.5], // botones tintados
  ['sobre-acento', 'acento', 4.5], // botón principal
  ['peligro', 'tarjeta', 4.5], ['peligro', 'fondo', 4.5], ['peligro', 'falta', 4.5], ['sobre-peligro', 'peligro', 4.5],
  ['enlace', 'fondo', 4.5], ['enlace', 'tarjeta', 4.5],
  ['acento', 'ok', 3], ['naranja', 'medio', 3], ['suave', 'relleno', 3], // íconos de estado
  ['acento', 'tarjeta', 3], ['naranja', 'tarjeta', 3], ['suave', 'tarjeta', 3], // íconos, casillas y marcas del gráfico
];

// Sobre vidrio (barras, pestañas, sheets, avisos) el fondo puede ser cualquier color que pase por debajo.
const VIDRIO = [['texto', 4.5], ['texto-vidrio', 4.5], ['acento', 3]];
const debajo = (colores) => ['#000000', '#FFFFFF', ...Object.values(colores).filter((v) => v.startsWith('#'))];

for (const [modo, colores] of [['claro', claro], ['oscuro', oscuro]]) {
  test(`contraste AA en modo ${modo}`, () => {
    const malos = PARES.map(([t, f, min]) => [t, f, min, contraste(colores[t], colores[f])])
      .filter(([, , min, c]) => c < min).map(([t, f, min, c]) => `${t} sobre ${f}: ${c.toFixed(2)} < ${min}`);
    assert.deepEqual(malos, []);
  });

  test(`contraste AA sobre el vidrio en el peor caso, modo ${modo}`, () => {
    const alfa = parseFloat(colores['vidrio-alfa']) / 100;
    assert.ok(alfa > 0 && alfa <= 1);
    const malos = [];
    for (const [t, min] of VIDRIO) {
      for (const fondo of debajo(colores)) {
        const c = contraste(colores[t], sobre(colores['vidrio-base'], alfa, fondo));
        if (c < min) malos.push(`${t} sobre vidrio con ${fondo} debajo: ${c.toFixed(2)} < ${min}`);
      }
    }
    assert.deepEqual(malos, []);
  });
}

test('con alto contraste o menos transparencia el vidrio es sólido', () => {
  for (const consulta of ['prefers-reduced-transparency: reduce', 'prefers-contrast: more']) {
    const bloque = css.slice(css.indexOf(`@media (${consulta})`)).split('\n}')[0];
    assert.match(bloque, /--vidrio-alfa:\s*100%/, consulta);
    assert.match(bloque, /backdrop-filter:\s*none/, consulta);
  }
});

test('el cálculo de contraste es correcto', () => {
  assert.equal(contraste('#000000', '#ffffff').toFixed(1), '21.0');
  assert.equal(contraste('#777777', '#ffffff').toFixed(2), '4.48');
  assert.equal(sobre('#ffffff', 0.5, '#000000'), '#808080');
});
