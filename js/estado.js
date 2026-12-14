// Estado en memoria, siempre respaldado por IndexedDB: primero se guarda, luego se actualiza.
import * as db from './db.js';
import { erroresDelPlan, indexarPlan } from './logic/plan.js';
import { diaDe, fechaISO, HORAS_POR_DEFECTO, horasValidas } from './logic/fechas.js';
import { editarSesion, fuerzaHoy, sesionVigente } from './logic/rutina.js';
import { HORIZONTES } from './logic/compras.js';
import { conPorciones, descontar, devolver } from './logic/consumo.js';
import { DIAS_POSPONER, sumarDias } from './logic/progreso.js';

export const estado = {
  plan: null, alacena: new Map(), comidas: [], ajustes: {},
  entrenos: [], // del más antiguo al más reciente
  rutinas: new Map(), // solo las sesiones editadas
  activo: null, // entreno en curso; lo maneja entreno-activo.js
  compra: null, // { horizonte, marcados }: casillas de la compra en curso; no va en el respaldo
  pesos: [], // por fecha, del más antiguo al más reciente
  medidas: [],
};

const porFecha = (lista) => lista.toSorted((a, b) => (a.fecha < b.fecha ? -1 : 1));

const compraNueva = () => ({ horizonte: HORIZONTES[0], marcados: [] });

let filasAlacena = new Map();
let planTexto = null;

function usarPlan(crudo) {
  estado.plan = indexarPlan(crudo);
  planTexto = JSON.stringify(crudo);
}

function usarDatos({ alacena, comidas, ajustes, entrenos, rutinas, activo, pesos, medidas }) {
  if (pesos) estado.pesos = porFecha(pesos); // los respaldos anteriores al formato 3 no traen peso ni medidas
  if (medidas) estado.medidas = porFecha(medidas);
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
  const [alacena, comidas, entrenos, rutinas, pesos, medidas, ajustes, plan, activo, compra] = await Promise.all([
    ...['alacena', 'comidas', 'entrenos', 'rutinas', 'pesos', 'medidas'].map(db.leerTodo),
    ...['ajustes', 'plan', 'entrenoActivo', 'compra'].map((clave) => db.leer('meta', clave))]);
  estado.compra = compra ?? compraNueva();
  usarDatos({ alacena, comidas, entrenos, rutinas, pesos, medidas, activo: activo ?? null, ajustes: ajustes ?? ajustesNuevos() });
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

export const filaAlacena = (id) => filasAlacena.get(id);

function usarFilas(filas) {
  for (const f of filas) {
    filasAlacena.set(f.id, f);
    estado.alacena.set(f.id, f.estado);
  }
}
const cambiosAlacena = (filas) => filas.map((valor) => ({ almacen: 'alacena', valor }));

/** Estado a mano. «No hay» deja en 0 las unidades que se estén contando. */
export async function marcarIngrediente(id, valor) {
  const anterior = filasAlacena.get(id);
  const fila = { ...anterior, id, estado: valor, actualizado: new Date().toISOString() };
  if (valor === 'no_hay' && anterior?.porciones != null) fila.porciones = 0;
  await db.guardar('alacena', fila);
  usarFilas([fila]);
}

/** Unidades en casa, en porciones. null deja de contarlas y conserva el estado. */
export async function fijarPorciones(id, porciones) {
  const anterior = filasAlacena.get(id) ?? { id, estado: 'sin_revisar' };
  let fila;
  if (porciones == null) {
    const { porciones: _, ...resto } = anterior;
    fila = resto;
  } else {
    fila = conPorciones({ ...anterior, id }, porciones, estado.plan.ingrediente.get(id), new Date());
  }
  if (fila.estado === 'sin_revisar') return; // dejar de contar algo que nunca se revisó: no hay nada que guardar
  await db.guardar('alacena', fila);
  usarFilas([fila]);
}

const otraComida = (fecha, tiempo) => (c) => c.fecha !== fecha || c.tiempo !== tiempo;

export const comidaDe = (fecha, tiempo) => estado.comidas.find((c) => c.fecha === fecha && c.tiempo === tiempo);

/** Devuelve a la alacena lo que descontó una comida; da las filas cambiadas y la alacena resultante. */
function devolverComida(comida, ahora) {
  const filas = comida ? devolver(estado.plan, filasAlacena, comida.descontado, ahora) : [];
  return { filas, alacena: new Map([...filasAlacena, ...filas.map((f) => [f.id, f])]) };
}

/**
 * Guarda la comida de hoy y la descuenta de la alacena (solo lo que cuenta unidades).
 * Copia nombre y macros para que el historial no cambie con el plan. Devuelve true si descontó algo.
 */
export async function registrarComida(opcion) {
  const ahora = new Date();
  const fecha = fechaISO(ahora);
  const previa = devolverComida(comidaDe(fecha, opcion.tiempo), ahora);
  const { filas, descontado } = descontar(estado.plan, previa.alacena, opcion, ahora);
  const comida = {
    fecha, tiempo: opcion.tiempo, opcionId: opcion.id, nombre: opcion.nombre,
    macros: opcion.macros, carne_roja: Boolean(opcion.carne_roja), hora: ahora.toISOString(), descontado,
  };
  const cambiadas = [...new Map([...previa.filas, ...filas].map((f) => [f.id, f])).values()];
  await db.escribir([...cambiosAlacena(cambiadas), { almacen: 'comidas', valor: comida }]);
  usarFilas(cambiadas);
  estado.comidas = [...estado.comidas.filter(otraComida(fecha, opcion.tiempo)), comida];
  return Object.keys(descontado).length > 0;
}

export async function quitarComida(fecha, tiempo) {
  const { filas } = devolverComida(comidaDe(fecha, tiempo), new Date());
  await db.escribir([...cambiosAlacena(filas), { almacen: 'comidas', borrar: [fecha, tiempo] }]);
  usarFilas(filas);
  estado.comidas = estado.comidas.filter(otraComida(fecha, tiempo));
}

export async function guardarCompra(cambios) {
  const compra = { ...estado.compra, ...cambios };
  await db.guardar('meta', compra, 'compra');
  estado.compra = compra;
}

/** Lo marcado pasa a Hay y suma sus unidades si se cuentan. Devuelve cuántos ingredientes cambiaron. */
export async function terminarCompra(renglones) {
  const ahora = new Date();
  const filas = renglones.filter((r) => !r.ingrediente.preparado_con).map(({ id, ingrediente, unidades }) => {
    const fila = filasAlacena.get(id) ?? { id };
    if (fila.porciones != null && unidades) return conPorciones(fila, fila.porciones + unidades * ingrediente.porciones_por_unidad, ingrediente, ahora);
    return { ...fila, id, estado: 'hay', actualizado: ahora.toISOString() };
  });
  const compra = { ...estado.compra, marcados: [] };
  await db.escribir([...cambiosAlacena(filas), { almacen: 'meta', valor: compra, clave: 'compra' }]);
  usarFilas(filas);
  estado.compra = compra;
  return filas.length;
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
  pesos: estado.pesos, medidas: estado.medidas,
});

/** Al importar o borrar, la compra en curso se descarta: sus casillas eran de otros datos. */
export async function reemplazarDatos(datos) {
  await db.reemplazarDatos(datos);
  usarDatos(datos);
  await guardarCompra({ marcados: [] });
}

export const borrarDatos = () => reemplazarDatos({
  alacena: [], comidas: [], ajustes: ajustesNuevos(), entrenos: [], rutinas: [], activo: null, pesos: [], medidas: [],
});

export async function guardarEntreno(entreno) {
  await db.guardar('entrenos', entreno);
  estado.entrenos = estado.entrenos.map((e) => (e.inicio === entreno.inicio ? entreno : e));
}

export async function borrarEntreno(inicio) {
  await db.borrar('entrenos', inicio);
  estado.entrenos = estado.entrenos.filter((e) => e.inicio !== inicio);
}

/**
 * Peso o medidas: un registro por fecha; guardar en la misma fecha lo reemplaza.
 * Al corregir un registro y cambiarle la fecha, `anterior` es la fecha que se deja.
 */
export async function guardarRegistro(almacen, registro, anterior = null) {
  const fila = { ...registro, hora: new Date().toISOString() };
  const quitar = anterior && anterior !== fila.fecha ? anterior : null;
  await db.escribir([{ almacen, valor: fila }, ...(quitar ? [{ almacen, borrar: quitar }] : [])]);
  estado[almacen] = porFecha([...estado[almacen].filter((r) => r.fecha !== fila.fecha && r.fecha !== quitar), fila]);
}

export async function borrarRegistro(almacen, fecha) {
  await db.borrar(almacen, fecha);
  estado[almacen] = estado[almacen].filter((r) => r.fecha !== fecha);
}

export const posponerMedidas = (hoy) => guardarAjustes({ medidasDespues: sumarDias(hoy, DIAS_POSPONER) });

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
