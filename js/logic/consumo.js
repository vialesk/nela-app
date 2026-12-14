// Descontar de la alacena lo que se comió, y devolverlo al deshacer. Sin DOM.
import { porcionesDe } from './compras.js';

export const UMBRAL_POCO = 0.25; // menos de un cuarto de unidad = Poco
const EPSILON = 1e-6;

/** Estado según las porciones en casa. */
export function estadoPorPorciones(porciones, ingrediente) {
  if (porciones <= EPSILON) return 'no_hay';
  return porciones < UMBRAL_POCO * ingrediente.porciones_por_unidad - EPSILON ? 'poco' : 'hay';
}

/** Fila de alacena con porciones nuevas y su estado. */
export const conPorciones = (fila, porciones, ingrediente, ahora) => {
  const limpio = Math.max(0, Math.round(porciones * 1000) / 1000);
  return { ...fila, porciones: limpio, estado: estadoPorPorciones(limpio, ingrediente), actualizado: ahora.toISOString() };
};

/**
 * Resta las porciones de una opción a los ingredientes que cuentan unidades.
 * Devuelve { filas, descontado }: descontado es lo que de verdad se restó (nunca baja de 0), para devolverlo exacto.
 */
export function descontar(plan, alacena, opcion, ahora) {
  const filas = [];
  const descontado = {};
  for (const [id, { porciones }] of porcionesDe(plan, opcion.ingredientes)) {
    const fila = alacena.get(id);
    if (fila?.porciones == null || porciones <= 0) continue;
    const resta = Math.min(fila.porciones, porciones);
    descontado[id] = Math.round(resta * 1000) / 1000;
    filas.push(conPorciones(fila, fila.porciones - resta, plan.ingrediente.get(id), ahora));
  }
  return { filas, descontado };
}

/** Devuelve lo descontado por una comida. Ignora ingredientes que ya no cuentan unidades. */
export function devolver(plan, alacena, descontado = {}, ahora) {
  return Object.entries(descontado).flatMap(([id, cant]) => {
    const fila = alacena.get(id);
    const ingrediente = plan.ingrediente.get(id);
    if (fila?.porciones == null || !ingrediente?.porciones_por_unidad) return [];
    return [conPorciones(fila, fila.porciones + cant, ingrediente, ahora)];
  });
}
