// Progresión doble: primero más reps, luego más peso. Sin DOM.
import { claveEjercicio, esAsistida, interpretarObjetivo } from './objetivo.js';

/** Incremento según el equipo del nombre; null si no se puede saber. */
export function incremento(nombre) {
  const n = claveEjercicio(nombre);
  if (/ o /.test(n)) return null; // "barra o mancuernas", "barra, goblet o hack"
  const barra = /\bbarra\b/.test(n);
  const mancuerna = /\bmancuernas?\b/.test(n);
  if (barra === mancuerna) return null;
  return barra ? '+2.5 kg' : '+1–2 kg';
}

/**
 * Sugerencia para hoy según las series guardadas la última vez.
 * `objetivo` es el de la rutina actual: { nombre, series, reps }. Devuelve texto o null.
 */
export function sugerirPeso(objetivo, filasAnteriores) {
  const { tipo, max } = interpretarObjetivo(objetivo.reps);
  if (!filasAnteriores?.length || tipo !== 'reps' || max == null || esAsistida(objetivo.nombre)) return null;
  if (filasAnteriores.some((f) => !f.kg)) return null;

  // Las series extra no cuentan: se miran las previstas.
  const previstas = filasAnteriores.filter((f) => f.serie <= objetivo.series);
  const llegoAlTope = previstas.length === objetivo.series && previstas.every((f) => f.reps >= max);
  if (!llegoAlTope) return 'Repita el peso y busque más reps';
  if (previstas.some((f) => f.rir === 0)) return 'Repita el peso';

  const mas = incremento(objetivo.nombre);
  return previstas.every((f) => f.rir >= 1)
    ? `Suba peso: ${mas ?? '+ el mínimo disponible'}`
    : `Si le sobraron 1–2 reps, suba ${mas ?? 'el mínimo disponible'}`;
}
