// Gráfico de peso en SVG, sin librerías. Los colores vienen del CSS (modo claro y oscuro).
import { geometria } from '../logic/progreso.js';
import { h } from '../ui.js';

const SVG = 'http://www.w3.org/2000/svg';

function s(etiqueta, props = {}, ...hijos) {
  const el = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(props)) if (v != null) el.setAttribute(k, v);
  el.append(...hijos.flat(Infinity).filter(Boolean));
  return el;
}

const ddmm = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
const lista = (puntos) => puntos.map((p) => `${p.x},${p.y}`).join(' ');

/** `descripcion` resume lo que muestra el gráfico para lectores de pantalla. */
export function graficoPeso(semanas, ritmo, descripcion) {
  const g = geometria(semanas, ritmo);
  if (g.vacio) return null;
  const { ancho, alto, margen } = g;
  return s('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'grafico', role: 'img', 'aria-labelledby': 'grafico-titulo grafico-desc' },
    s('title', { id: 'grafico-titulo' }, 'Peso en ayunas, últimas semanas'),
    s('desc', { id: 'grafico-desc' }, descripcion),
    g.marcasY.map((m) => [
      s('line', { class: 'guia', x1: margen.izquierda, x2: ancho - margen.derecha, y1: m.y, y2: m.y }),
      s('text', { class: 'eje', x: margen.izquierda - 6, y: m.y + 4, 'text-anchor': 'end' }, String(m.kg)),
    ]),
    g.marcasX.map((m, i) => s('text', { class: 'eje', x: m.x, y: alto - 8, 'text-anchor': ['start', 'middle', 'end'][i] }, ddmm(m.fecha))),
    g.banda && s('polygon', { class: 'banda', points: lista(g.banda) }),
    g.puntos.map((p) => s('circle', { class: 'p-dia', cx: p.x, cy: p.y, r: 2.6 })),
    g.promedios.length > 1 && s('polyline', { class: 'promedio', points: lista(g.promedios) }),
    g.promedios.map((p) => s('circle', { class: p.pocos ? 'p-semana p-pocos' : 'p-semana', cx: p.x, cy: p.y, r: 5 })));
}

export const leyenda = (conBanda) => h('ul', { class: 'leyenda' },
  h('li', {}, h('span', { class: 'muestra p-semana', 'aria-hidden': 'true' }), 'Promedio semanal'),
  h('li', {}, h('span', { class: 'muestra p-pocos', 'aria-hidden': 'true' }), 'Pocos datos'),
  h('li', {}, h('span', { class: 'muestra p-dia', 'aria-hidden': 'true' }), 'Cada día'),
  conBanda && h('li', {}, h('span', { class: 'muestra banda', 'aria-hidden': 'true' }), 'Ritmo esperado'));
