// Peso, medidas y resumen semanal. Sin DOM.
// Fechas como 'AAAA-MM-DD'; las semanas van de lunes a domingo.
import { fechaISO, semanaDe } from './fechas.js';

export const SEMANAS_GRAFICO = 8;
export const MINIMO_SEMANA = 3; // con menos registros, el promedio es «pocos datos»
export const DIAS_MEDIDAS = 14;
export const DIAS_POSPONER = 3;
export const LIMITES = { kg: [20, 300], cm: [30, 250] };

export const desdeISO = (iso) => new Date(`${iso}T12:00:00`);
export const sumarDias = (iso, n) => {
  const d = desdeISO(iso);
  return fechaISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
const diasEntre = (a, b) => Math.round((desdeISO(b) - desdeISO(a)) / 86_400_000);
const redondear = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export const esFecha = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && fechaISO(desdeISO(v)) === v;
export const fechaValida = (v, hoy) => esFecha(v) && v <= hoy;
export const enRango = (n, [min, max]) => Number.isFinite(n) && n >= min && n <= max;

/** Semanas (de la más antigua a la actual) con sus registros y promedio. */
export function semanasDePeso(pesos, hoy, cuantas = SEMANAS_GRAFICO) {
  const actual = semanaDe(desdeISO(hoy)).inicio;
  return Array.from({ length: cuantas }, (_, i) => {
    const inicio = sumarDias(actual, (i - cuantas + 1) * 7);
    const fin = sumarDias(inicio, 6);
    const puntos = pesos.filter((p) => p.fecha >= inicio && p.fecha <= fin);
    const promedio = puntos.length ? redondear(puntos.reduce((s, p) => s + p.kg, 0) / puntos.length) : null;
    return { inicio, fin, puntos, promedio, pocos: puntos.length < MINIMO_SEMANA };
  });
}

/** Cambio entre la última semana con datos y la semana inmediatamente anterior; null si falta alguna. */
export function cambioSemanal(semanas) {
  const i = semanas.findLastIndex((s) => s.promedio != null);
  if (i < 1 || semanas[i - 1].promedio == null) return null;
  return { kg: redondear(semanas[i].promedio - semanas[i - 1].promedio), semana: semanas[i], anterior: semanas[i - 1] };
}

/** «−0.2 a −0.4 kg por semana» -> { desde: -0.2, hasta: -0.4 }; null si no se entiende. */
export function leerRitmo(texto) {
  const numero = String.raw`([−-]?\d+(?:[.,]\d+)?)`;
  const m = new RegExp(`${numero}\\s*a\\s*${numero}\\s*kg\\s*(?:por|/)\\s*semana`, 'i').exec(texto ?? '');
  if (!m) return null;
  const leer = (s) => Number(s.replace('−', '-').replace(',', '.'));
  return { desde: leer(m[1]), hasta: leer(m[2]) };
}

/** Valores cómodos para las líneas guía del eje. */
function marcas(min, max) {
  const paso = [0.5, 1, 2, 5, 10, 20].find((p) => (max - min) / p <= 4) ?? 50;
  const lista = [];
  for (let v = Math.ceil(min / paso) * paso; v <= max + 1e-9; v += paso) lista.push(redondear(v));
  return lista;
}

/**
 * Geometría del gráfico en coordenadas de un viewBox.
 * x: un día por paso, desde el lunes de la primera semana. El promedio va en el centro de su semana.
 */
export function geometria(semanas, ritmo, { ancho = 340, alto = 200, margen = { arriba: 12, derecha: 12, abajo: 26, izquierda: 38 } } = {}) {
  const dias = semanas.length * 7;
  const x = (dia) => margen.izquierda + (dia / (dias - 1)) * (ancho - margen.izquierda - margen.derecha);
  const diaDe = (fecha) => diasEntre(semanas[0].inicio, fecha);
  const puntos = semanas.flatMap((s) => s.puntos.map((p) => ({ dia: diaDe(p.fecha), kg: p.kg })));
  const promedios = semanas.map((s, i) => ({ dia: i * 7 + 3, kg: s.promedio, pocos: s.pocos, inicio: s.inicio })).filter((p) => p.kg != null);

  // La banda parte del primer promedio con datos suficientes y sigue el ritmo semana a semana.
  const ancla = promedios.find((p) => !p.pocos);
  const banda = ritmo && ancla ? [ancla.dia, (semanas.length - 1) * 7 + 3].map((dia) => {
    const semanasDesde = (dia - ancla.dia) / 7;
    return { dia, alto: ancla.kg + ritmo.desde * semanasDesde, bajo: ancla.kg + ritmo.hasta * semanasDesde };
  }) : null;

  const valores = [...puntos.map((p) => p.kg), ...(banda ? banda.flatMap((b) => [b.alto, b.bajo]) : [])];
  if (!valores.length) return { vacio: true, ancho, alto };
  let min = Math.min(...valores);
  let max = Math.max(...valores);
  if (max - min < 1) { const medio = (max + min) / 2; min = medio - 0.5; max = medio + 0.5; }
  min -= (max - min) * 0.08;
  max += (max - min) * 0.08;
  const y = (kg) => margen.arriba + ((max - kg) / (max - min)) * (alto - margen.arriba - margen.abajo);
  const punto = (p) => ({ ...p, x: redondear(x(p.dia), 1), y: redondear(y(p.kg), 1) });

  return {
    ancho, alto, margen,
    puntos: puntos.map(punto),
    promedios: promedios.map(punto),
    banda: banda && [
      ...banda.map((b) => ({ x: redondear(x(b.dia), 1), y: redondear(y(b.alto), 1) })),
      ...banda.toReversed().map((b) => ({ x: redondear(x(b.dia), 1), y: redondear(y(b.bajo), 1) })),
    ],
    marcasY: marcas(min, max).map((kg) => ({ kg, y: redondear(y(kg), 1) })),
    marcasX: [0, Math.floor(semanas.length / 2), semanas.length - 1].map((i) => ({ fecha: semanas[i].inicio, x: redondear(x(i * 7), 1) })),
  };
}

/** Cada medida con su cambio contra la anterior que tenga ese mismo dato. Más reciente primero. */
export function medidasConCambio(medidas) {
  const anterior = {};
  return medidas.map((m) => {
    const cambio = {};
    for (const c of ['cintura', 'cadera']) {
      if (m[c] == null) continue;
      if (anterior[c] != null) cambio[c] = redondear(m[c] - anterior[c], 1);
      anterior[c] = m[c];
    }
    return { ...m, cambio };
  }).reverse();
}

/** Aviso de medidas: a los 14 días de la última (o del primer uso), salvo que esté pospuesto. */
export function tocaMedir(medidas, { primerUso, medidasDespues }, hoy) {
  if (medidasDespues && hoy < medidasDespues) return false;
  const ultima = medidas.at(-1)?.fecha ?? (primerUso && fechaISO(new Date(primerUso)));
  return Boolean(ultima) && diasEntre(ultima, hoy) >= DIAS_MEDIDAS;
}

/** Resumen de la semana actual. Los totales salen del plan. */
export function resumenSemanal(plan, { comidas, entrenos, pesos }, hoy) {
  const { inicio, fin } = semanaDe(desdeISO(hoy));
  const enSemana = (fecha) => fecha >= inicio && fecha <= fin;
  const diasFuerza = plan.regla.get('dia_fuerza')?.dias ?? [];
  const sesionesDias = Object.entries(plan.rutina.semana).filter(([, s]) => s);
  const fuerza = new Set(diasFuerza.map((d) => plan.rutina.semana[d]).filter(Boolean));
  const otras = new Set(sesionesDias.map(([, s]) => s).filter((s) => !fuerza.has(s)));
  const hechos = entrenos.filter((e) => enSemana(e.fecha));
  const deLaSemana = comidas.filter((c) => enSemana(c.fecha));
  const [semana] = semanasDePeso(pesos, hoy, 1);
  return {
    inicio, fin,
    comidas: { hechas: deLaSemana.length, total: plan.tiempos.length * 7 },
    fuerza: { hechos: hechos.filter((e) => fuerza.has(e.sesion)).length, total: sesionesDias.filter(([, s]) => fuerza.has(s)).length },
    cardio: { hechos: hechos.filter((e) => otras.has(e.sesion)).length, total: sesionesDias.filter(([, s]) => otras.has(s)).length },
    carneRoja: { hechas: deLaSemana.filter((c) => c.carne_roja).length, max: plan.regla.get('carne_roja')?.max_semana ?? null },
    peso: semana.promedio == null ? null : semana,
  };
}
