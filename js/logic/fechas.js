// Fechas en hora local y horario de los tiempos de comida. Sin DOM.
import { DIAS } from './plan.js';

const dos = (n) => String(n).padStart(2, '0');

export const fechaISO = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const fechaCorta = (d) => `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`;
export const diaDe = (d) => DIAS[(d.getDay() + 6) % 7];

/** Semana de lunes a domingo que contiene la fecha, en formato ISO. */
export function semanaDe(d) {
  const desdeLunes = (d.getDay() + 6) % 7;
  const dia = (n) => fechaISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() - desdeLunes + n));
  return { inicio: dia(0), fin: dia(6) };
}

/** Hora a la que termina cada tiempo; el último llega hasta medianoche. */
export const HORAS_POR_DEFECTO = Object.freeze({
  desayuno: '09:30', merienda1: '11:30', almuerzo: '14:30', merienda2: '17:30',
});

export const esHora = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** Válidas si están completas y van en orden. */
export function horasValidas(horas, tiempos) {
  const lista = tiempos.slice(0, -1).map((t) => horas?.[t.id]);
  return lista.every((h, i) => esHora(h) && (i === 0 || h > lista[i - 1]));
}

export function tiempoActual(d, tiempos, horas = HORAS_POR_DEFECTO) {
  const ahora = `${dos(d.getHours())}:${dos(d.getMinutes())}`;
  return (tiempos.slice(0, -1).find((t) => ahora < horas[t.id]) ?? tiempos.at(-1)).id;
}
