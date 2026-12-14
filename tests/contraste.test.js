// Contraste WCAG AA de los colores de la app, en modo claro y oscuro, incluido el texto sobre vidrio.
// Paleta de la Fase 5b: Lead, Cascading White, Chinese Silver, Crunch, Dreamland y Warm Haze.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
const variables = (bloque) => Object.fromEntries([...bloque.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{3,6}|\d+%)/gi)].map((m) => [m[1], m[2]]));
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
  ...['fondo', 'tarjeta', 'ok', 'falta', 'relleno', 'segmento'].map((f) => ['texto', f, 4.5]),
  ...['fondo', 'tarjeta', 'relleno'].map((f) => ['suave', f, 4.5]), // texto secundario (Warm Haze en claro) y el RIR anterior
  // Silver, Crunch y Dreamland: siempre texto Lead (--sobre-color); el secundario oscuro solo sobre Silver y Crunch.
  ...['silver', 'crunch', 'dreamland', 'tinte', 'medio', 'pestana-activa'].map((f) => ['sobre-color', f, 4.5]),
  ...['silver', 'crunch'].map((f) => ['sobre-color-2', f, 4.5]),
  ['acento', 'fondo', 4.5], ['acento', 'tarjeta', 4.5], ['sobre-acento', 'acento', 4.5], // enlaces y casillas marcadas
  ['peligro', 'tarjeta', 4.5], ['peligro', 'fondo', 4.5], ['peligro', 'falta', 4.5], ['sobre-peligro', 'peligro', 4.5],
  ['enlace', 'fondo', 4.5], ['enlace', 'tarjeta', 4.5],
  ['verde', 'ok', 3], ['verde', 'tarjeta', 3], ['peligro', 'falta', 3], // íconos de estado ✅ ❌
  ['pestanas-icono', 'pestanas-fondo', 3], // íconos de las pestañas inactivas
  ...['tarjeta', 'fondo', 'relleno'].map((f) => ['contorno', f, 3]), // contorno de casillas y campos
  ...['tarjeta', 'fondo'].map((f) => ['foco', f, 3]), // anillo de foco
  ['acento', 'tarjeta', 3], // línea del promedio en el gráfico
];
// Dentro de Silver y Crunch los íconos de estado usan los colores del modo claro.
const PARES_FIJOS = [['#1F7A34', '#E0DBF3', 3], ['#D70015', '#E0DBF3', 3], ['#1F7A34', '#F3BA60', 3], ['#202022', '#F3BA60', 4.5], ['#FFFFFF', '#202022', 4.5]];

// Sobre vidrio (barras, pestañas, sheets, avisos) el fondo puede ser cualquier color que pase por debajo.
const VIDRIO = [['texto', 4.5], ['texto-vidrio', 4.5], ['acento', 3]];
const debajo = (colores) => ['#000000', '#FFFFFF', ...Object.values(colores).filter((v) => v.startsWith('#'))];

for (const [modo, colores] of [['claro', claro], ['oscuro', oscuro]]) {
  test(`contraste AA en modo ${modo}`, () => {
    const malos = PARES.map(([t, f, min]) => [t, f, min, contraste(colores[t], colores[f])])
      .filter(([, , min, c]) => c < min).map(([t, f, min, c]) => `${t} sobre ${f}: ${c.toFixed(2)} < ${min}`);
    for (const [a, b, min] of PARES_FIJOS) if (contraste(a, b) < min) malos.push(`${a} sobre ${b}`);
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

test('nunca texto blanco sobre Silver, Crunch o Dreamland, ni Warm Haze sobre Silver', () => {
  const claros = /var\(--(silver|crunch|dreamland|medio|tinte|pestana-activa)\)|#E0DBF3|#F3BA60|#B6B1C0/i;
  const blanco = /(^|;|\s)color:\s*(#fff(fff)?\b|white|var\(--sobre-acento\))/i;
  const malas = [];
  for (const [, sel, cuerpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const fondo = cuerpo.match(/background(-color)?:\s*([^;]+)/)?.[2] ?? '';
    if (!claros.test(fondo)) continue;
    if (blanco.test(cuerpo)) malas.push(`texto blanco: ${sel.trim()}`);
    if (/color:\s*(var\(--suave\)|#736A6A)/i.test(cuerpo) && /silver|E0DBF3|tinte/i.test(fondo)) malas.push(`Warm Haze: ${sel.trim()}`);
  }
  assert.deepEqual(malas, []);
  assert.ok(!/#736A6A/i.test(oscuro.suave), 'en oscuro el texto secundario no es Warm Haze');
  // Las superficies de color reasignan el texto secundario a un tono oscuro, nunca Warm Haze.
  const superficies = css.match(/\.tarjeta\.ahora, \.destacada[^{]*\{([^}]*)\}/)[1];
  assert.match(superficies, /--suave:\s*var\(--sobre-color-2\)/);
  assert.match(superficies, /--texto:\s*var\(--sobre-color\)/);
});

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
