// Lista de compras: qué se necesita en el horizonte y cuánto comprar. Sin DOM.
// `alacena` es un Map id -> { estado, porciones? }; `porciones` solo existe si se cuentan las unidades.
import { diaDe, fechaISO, tiempoActual } from './fechas.js';

export const HORIZONTES = [15, 7];
const EPSILON = 1e-6;
const redondear = (n) => Math.round(n * 100) / 100;

/** Tiempos que cubre la lista: desde el siguiente de hoy sin registrar, hasta completar `dias` (hoy cuenta como el día 1). */
export function tiemposDelHorizonte(plan, comidas, ahora, horas, dias) {
  const hoy = fechaISO(ahora);
  const desde = plan.tiempos.findIndex((t) => t.id === tiempoActual(ahora, plan.tiempos, horas));
  const registrado = new Set(comidas.filter((c) => c.fecha === hoy).map((c) => c.tiempo));
  const lista = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i);
    for (const [n, t] of plan.tiempos.entries()) {
      if (i === 0 && (n < desde || registrado.has(t.id))) continue;
      lista.push({ fecha: fechaISO(d), dia: diaDe(d), tiempo: t.id });
    }
  }
  return lista;
}

/**
 * Porciones de cada ingrediente de compra para una lista de ingredientes {id, cant}.
 * La clara cuenta como huevo y el gallo pinto se convierte con su receta, si la tiene.
 * Devuelve Map id -> { porciones, paraReceta }.
 */
export function porcionesDe(plan, ingredientes, total = new Map()) {
  const sumar = (id, cant, paraReceta = 0) => {
    const actual = total.get(id) ?? { porciones: 0, paraReceta: 0 };
    total.set(id, { porciones: actual.porciones + cant, paraReceta: actual.paraReceta + paraReceta });
  };
  for (const { id, cant } of ingredientes) {
    const ingrediente = plan.ingrediente.get(id);
    const base = ingrediente.fuente ?? id;
    const { receta } = plan.ingrediente.get(base);
    if (receta) {
      for (const [otro, porPorcion] of Object.entries(receta)) sumar(otro, cant * porPorcion, cant * porPorcion);
      sumar(base, 0, cant); // para mostrar cuánto gallo pinto se preparó
    } else {
      sumar(base, cant);
    }
  }
  return total;
}

/** Porciones necesarias en el horizonte: opción 1 de cada tiempo más el extra de los días de fuerza. */
export function necesidades(plan, tiempos) {
  const total = new Map();
  const fuerza = plan.regla.get('dia_fuerza');
  for (const { dia, tiempo } of tiempos) {
    porcionesDe(plan, plan.opcion.get(plan.semana[dia][tiempo][0]).ingredientes, total);
    if (tiempo === 'cena' && fuerza?.extra && fuerza.dias?.includes(dia)) porcionesDe(plan, [fuerza.extra], total);
  }
  return total;
}

export const unidadesEnCasa = (porciones, ingrediente) => porciones / ingrediente.porciones_por_unidad;
const unidadesPara = (porciones, ppu) => Math.max(0, Math.ceil(redondear(porciones) / ppu - EPSILON));

/**
 * Renglones de la lista. motivo: 'comprar' | 'revisar' (marcó Hay sin unidades) | 'recordar' (sin cantidad).
 * Sin receta, el gallo pinto queda como 'recordar' con las porciones que hay que preparar.
 * Los que alcanzan con lo que hay en casa se cuentan en `alcanzan`.
 */
export function listaDeCompras(plan, alacena, tiempos) {
  const renglones = [];
  let alcanzan = 0;
  for (const [id, { porciones, paraReceta }] of necesidades(plan, tiempos)) {
    const ingrediente = plan.ingrediente.get(id);
    const fila = alacena.get(id);
    const base = { id, ingrediente, necesarias: redondear(porciones), paraReceta: redondear(paraReceta) };
    if (ingrediente.receta) continue; // ya se repartió en sus ingredientes
    const ppu = ingrediente.porciones_por_unidad;
    if (!ppu) {
      renglones.push({ ...base, motivo: 'recordar', unidades: null });
    } else if (fila?.porciones != null) {
      const unidades = unidadesPara(porciones - fila.porciones, ppu);
      if (unidades) renglones.push({ ...base, motivo: 'comprar', unidades, enCasa: fila.porciones });
      else alcanzan++;
    } else {
      const estado = fila?.estado ?? 'sin_revisar';
      renglones.push({ ...base, motivo: estado === 'hay' ? 'revisar' : 'comprar', unidades: unidadesPara(porciones, ppu), estado });
    }
  }
  const orden = plan.ingredientes.map((i) => i.id);
  renglones.sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
  return { renglones, alcanzan };
}

