// Fases 5 y 5b (rediseño visual y paleta): solo cambia la presentación. Compara la rama con main.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const PERMITIDOS = [
  /^css\//, /^index\.html$/, /^js\/ui\.js$/, /^js\/iconos\.js$/, /^js\/app\.js$/, /^js\/vistas\//,
  /^sw\.js$/, /^docs\//, /^tests\//, /^README\.md$/,
];

function cambiados() {
  try {
    const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const rama = git('rev-parse', '--abbrev-ref', 'HEAD');
    if (!['fase-5-estilo-ios', 'fase-5b-paleta'].includes(rama)) return null;
    return git('diff', '--name-only', git('merge-base', 'HEAD', 'main')).split('\n').filter(Boolean);
  } catch {
    return null; // sin git o sin main: no hay con qué comparar
  }
}

test('las Fases 5 y 5b no tocan lógica, datos ni plan.json', (t) => {
  const archivos = cambiados();
  if (!archivos) { t.skip('solo aplica en las ramas de la Fase 5'); return; }
  assert.deepEqual(archivos.filter((f) => !PERMITIDOS.some((p) => p.test(f))), []);
});
