// Estado en memoria, siempre respaldado por IndexedDB: primero se guarda, luego se actualiza.
import * as db from './db.js';
import { erroresDelPlan, indexarPlan } from './logic/plan.js';
import { diaDe, fechaISO, HORAS_POR_DEFECTO, horasValidas } from './logic/fechas.js';
import { editarSesion, fuerzaHoy, sesionVigente } from './logic/rutina.js';

export const estado = {
  plan: null, alacena: new Map(), comidas: [], ajustes: {},
  entrenos: [], // del más antiguo al más reciente
  rutinas: new Map(), // solo las sesiones editadas
  activo: null, // entreno en curso; lo maneja entreno-activo.js
};

let filasAlacena = new Map();
let planTexto = null;

function usarPlan(crudo) {
  estado.plan = indexarPlan(crudo);
  planTexto = JSON.stringify(crudo);
}

function usarDatos({ alacena, comidas, ajustes, entrenos, rutinas, activo }) {
  filasAlacena = new Map(alacena.map((a) => [a.id, a]));
  estado.alacena = new Map(alacena.map((a) => [a.id, a.estado]));
  estado.comidas = comidas;
  estado.ajustes = ajustes;
  if (!entrenos) return; // respaldo de la Fase 1: el gym queda igual
  estado.entrenos = entrenos.toSorted((a, b) => (a.inicio < b.inicio ? -1 : 1));
  estado.rutinas = new Map(rutinas.map((r) => [r.id, r]));
  estado.activo = activo;
}

const ajustesNuevos = () => ({ primerUso: new Date().toISOString(), ultimoRespaldo: null, horas: null });

export async function cargarDatos() {
  const [alacena, comidas, entrenos, rutinas, ajustes, plan, activo] = await Promise.all([
    ...['alacena', 'comidas', 'entrenos', 'rutinas'].map(db.leerTodo),
    ...['ajustes', 'plan', 'entrenoActivo'].map((clave) => db.leer('meta', clave))]);
  usarDatos({ alacena, comidas, entrenos, rutinas, activo: activo ?? null, ajustes: ajustes ?? ajustesNuevos() });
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
  entrenos: estado.entrenos, rutinas: [...estado.rutinas.values()], activo: estado.activo,
});

export async function reemplazarDatos(datos) {
  await db.reemplazarDatos(datos);
  usarDatos(datos);
}

export const borrarDatos = () => reemplazarDatos({
  alacena: [], comidas: [], ajustes: ajustesNuevos(), entrenos: [], rutinas: [], activo: null,
});

export const sesion = (id) => sesionVigente(estado.plan, estado.rutinas, id);

export async function guardarRutina(id, ejercicios) {
  const fila = editarSesion(estado.plan, id, ejercicios);
  await db.guardar('rutinas', fila);
  estado.rutinas.set(id, fila);
}

export async function restaurarRutina(id) {
  await db.borrar('rutinas', id);
  estado.rutinas.delete(id);
}

export const fuerzaDeHoy = (ahora) => fuerzaHoy(estado.plan, estado.entrenos, estado.activo, fechaISO(ahora), diaDe(ahora));
