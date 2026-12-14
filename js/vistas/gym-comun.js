// Textos que comparten las pantallas del gym.
import { claveEjercicio, esAsistida } from '../logic/objetivo.js';
import { formatoTiempo } from '../logic/temporizador.js';
import { h } from '../ui.js';
import { icono } from '../iconos.js';

export const numero = (n) => String(Number(n.toFixed(2)));
export const fechaTexto = (iso) => iso.split('-').reverse().join('/');
export const rutaEjercicio = (nombre) => `#/ejercicio/${encodeURIComponent(claveEjercicio(nombre))}`;

export const textoObjetivo = ({ series, reps, descanso_s: d }) => `${series} × ${reps}${d ? ` · descanso ${formatoTiempo(d)}` : ''}`;

/** Corto para la tabla ("40 × 10"); largo para el historial ("40 kg × 10 · RIR 1"). */
export function textoFila({ nombre, tipo }, f, largo = false) {
  if (tipo === 'tiempo') return `${f.seg} s`;
  if (tipo === 'cardio') return `${numero(f.min)} min${f.km ? ` · ${numero(f.km)} km` : ''}`;
  if (!largo) return f.kg ? `${numero(f.kg)} × ${f.reps}` : `${f.reps} reps`;
  const peso = f.kg ? `${numero(f.kg)} kg${esAsistida(nombre) ? ' de ayuda' : ''} × ${f.reps}` : `${f.reps} reps`;
  return f.rir == null ? peso : `${peso} · RIR ${f.rir}`;
}

const textoRecord = ({ nombre, tipo, valor }) => (tipo === 'peso'
  ? `${nombre}: ${numero(valor)} kg` : `${nombre}: 1RM estimado de ${valor.toFixed(1)} kg`);

export const tarjetaResumen = ({ segundos, series, volumen, records }) => h('section', { class: 'tarjeta' },
  h('dl', { class: 'datos' }, [['Duración', formatoTiempo(segundos)], ['Series', series], ['Volumen', `${Math.round(volumen).toLocaleString('es-CR')} kg`]]
    .map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', {}, String(v))))),
  records.length > 0 && [h('h2', { class: 'con-icono' }, icono('trofeo'), 'Récords'), h('ul', { class: 'lista' }, records.map((r) => h('li', {}, textoRecord(r))))]);
