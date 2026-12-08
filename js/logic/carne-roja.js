// Conteo semanal de carne roja. Sin DOM.
import { fechaISO, semanaDe } from './fechas.js';

/** Comidas con carne roja de la semana (lunes a domingo). `salvo` excluye un tiempo de ese mismo día. */
export function contarCarneRoja(comidas, fecha, salvo = null) {
  const { inicio, fin } = semanaDe(fecha);
  const hoy = fechaISO(fecha);
  return comidas.filter((c) => c.carne_roja && c.fecha >= inicio && c.fecha <= fin
    && !(c.fecha === hoy && c.tiempo === salvo)).length;
}

/** true si la opción lleva carne roja y la semana ya llegó al máximo sin contarla. */
export function superaCarneRoja(plan, comidas, fecha, opcion) {
  const max = plan.regla.get('carne_roja')?.max_semana;
  return Boolean(opcion.carne_roja && max != null && contarCarneRoja(comidas, fecha, opcion.tiempo) >= max);
}
