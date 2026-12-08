// Estado en memoria, siempre respaldado por IndexedDB: primero se guarda, luego se actualiza.
import * as db from './db.js';
import { erroresDelPlan, indexarPlan } from './logic/plan.js';
import { fechaISO, HORAS_POR_DEFECTO, horasValidas } from './logic/fechas.js';

export const estado = { plan: null, alacena: new Map(), comidas: [], ajustes: {} };

let filasAlacena = new Map();
let planTexto = null;

function usarPlan(crudo) {
  estado.plan = indexarPlan(crudo);
  planTexto = JSON.stringify(crudo);
}

function usarDatos({ alacena, comidas, ajustes }) {
  filasAlacena = new Map(alacena.map((a) => [a.id, a]));
  estado.alacena = new Map(alacena.map((a) => [a.id, a.estado]));
  estado.comidas = comidas;
  estado.ajustes = ajustes;
}

const ajustesNuevos = () => ({ primerUso: new Date().toISOString(), ultimoRespaldo: null, horas: null });

export async function cargarDatos() {
  const [alacena, comidas, ajustes, plan] = await Promise.all([
    db.leerTodo('alacena'), db.leerTodo('comidas'), db.leer('meta', 'ajustes'), db.leer('meta', 'plan')]);
  usarDatos({ alacena, comidas, ajustes: ajustes ?? ajustesNuevos() });
  if (!ajustes) await db.guardar('meta', estado.ajustes, 'ajustes');
  if (plan && !erroresDelPlan(plan).length) usarPlan(plan);
}

/**
 * Busca el plan publicado. Si no hay señal o viene dañado, se conserva el último válido.
 * Devuelve 'igual' | 'cambio' | 'version_nueva'.
 */
export async function actualizarPlan() {
  let crudo;
  try {
    const r = await fetch('data/plan.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    crudo = await r.json();
    const errores = erroresDelPlan(crudo);
    if (errores.length) throw new Error(errores.join('; '));
  } catch (e) {
    if (!estado.plan) throw e;
    console.warn('Se sigue usando el plan guardado:', e);
    return 'igual';
  }
  if (JSON.stringify(crudo) === planTexto) return 'igual';
  const anterior = estado.plan?.version;
  await db.guardar('meta', crudo, 'plan');
  usarPlan(crudo);
  return anterior && anterior !== crudo.version ? 'version_nueva' : 'cambio';
}

export async function marcarIngrediente(id, valor) {
  const fila = { ...filasAlacena.get(id), id, estado: valor, actualizado: new Date().toISOString() };
  await db.guardar('alacena', fila);
  filasAlacena.set(id, fila);
  estado.alacena.set(id, valor);
}

const otraComida = (fecha, tiempo) => (c) => c.fecha !== fecha || c.tiempo !== tiempo;

export const comidaDe = (fecha, tiempo) => estado.comidas.find((c) => c.fecha === fecha && c.tiempo === tiempo);

/** Guarda la comida de hoy. Copia nombre y macros para que el historial no cambie con el plan. */
export async function registrarComida(opcion) {
  const ahora = new Date();
  const comida = {
    fecha: fechaISO(ahora), tiempo: opcion.tiempo, opcionId: opcion.id, nombre: opcion.nombre,
    macros: opcion.macros, carne_roja: Boolean(opcion.carne_roja), hora: ahora.toISOString(),
  };
  await db.guardar('comidas', comida);
  estado.comidas = [...estado.comidas.filter(otraComida(comida.fecha, comida.tiempo)), comida];
}

export async function quitarComida(fecha, tiempo) {
  await db.borrar('comidas', [fecha, tiempo]);
  estado.comidas = estado.comidas.filter(otraComida(fecha, tiempo));
}

export async function guardarAjustes(cambios) {
  const ajustes = { ...estado.ajustes, ...cambios };
  await db.guardar('meta', ajustes, 'ajustes');
  estado.ajustes = ajustes;
}

export const horas = () => (horasValidas(estado.ajustes.horas, estado.plan.tiempos) ? estado.ajustes.horas : HORAS_POR_DEFECTO);

export const datosParaRespaldo = () => ({
  alacena: [...filasAlacena.values()], comidas: estado.comidas, ajustes: estado.ajustes,
});

export async function reemplazarDatos(datos) {
  await db.reemplazarDatos(datos);
  usarDatos(datos);
}

export const borrarDatos = () => reemplazarDatos({ alacena: [], comidas: [], ajustes: ajustesNuevos() });
