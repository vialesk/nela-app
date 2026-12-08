import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));

test('el service worker guarda todos los archivos de la app', () => {
  const lista = readFileSync(`${raiz}sw.js`, 'utf8').match(/const ARCHIVOS = \[([^\]]*)\]/)[1];
  const guardados = [...lista.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
  const enDisco = globSync(['css/*.css', 'js/**/*.js', 'icons/*.png'], { cwd: raiz }).map((f) => f.replaceAll('\\', '/'));
  assert.deepEqual(guardados, ['index.html', 'manifest.webmanifest', ...enDisco].sort());
});
