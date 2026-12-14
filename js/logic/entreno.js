// Crear un entreno, prellenarlo con lo anterior y resumirlo. Sin DOM.
// `entrenos` siempre va del más antiguo al más reciente.
import { claveEjercicio, esAsistida, interpretarObjetivo } from './objetivo.js';
import { finDeEntreno } from './temporizador.js';

const CAMPOS = { reps: ['kg', 'reps', 'rir'], tiempo: ['seg'], cardio: ['min', 'km'] };
const OBLIGATORIO = { reps: 'reps', tiempo: 'seg', cardio: 'min' };

export const campoObligatorio = (tipo) => OBLIGATORIO[tipo];
/** El kg puede ir vacío (peso corporal); el RIR y la distancia son opcionales. */
export const filaCompleta = (tipo, fila) => fila[OBLIGATORIO[tipo]] > 0;

/** Todas las veces que se hizo un ejercicio, de la más reciente a la más antigua. */
export function vecesDe(entrenos, nombre, tipo = null) {
  const clave = claveEjercicio(nombre);
  return entrenos.flatMap((entreno) => entreno.ejercicios
    .filter((e) => claveEjercicio(e.nombre) === clave && (!tipo || e.tipo === tipo))
    .map((ejercicio) => ({ entreno, ejercicio }))).reverse();
}

export const ultimaVez = (entrenos, nombre, tipo) => vecesDe(entrenos, nombre, tipo)[0]?.ejercicio ?? null;

/** Lo que hizo en esa misma serie la última vez. */
export const filaAnterior = (anterior, serie) => anterior?.filas.find((f) => f.serie === serie) ?? null;

/** Fila nueva con los valores de otra, salvo el RIR: ese se anota siempre. */
export function nuevaFila(tipo, serie, desde) {
  const fila = { serie, hecha: false, hora: null };
  for (const c of CAMPOS[tipo]) fila[c] = c === 'rir' ? null : desde?.[c] ?? null;
  return fila;
}

export function nuevoEjercicio({ nombre, series, reps, descanso_s }, entrenos) {
  const { tipo } = interpretarObjetivo(reps);
  const anterior = ultimaVez(entrenos, nombre, tipo);
  return {
    nombre, series, reps, descanso_s, tipo, nota: '',
    filas: Array.from({ length: series }, (_, i) => nuevaFila(tipo, i + 1, filaAnterior(anterior, i + 1))),
  };
}

const LIMITES = { kg: [0, 1000], reps: [1, 999, true], rir: [0, 10, true], seg: [1, 36000, true], min: [0.01, 1440], km: [0, 1000] };

/** Revisa un valor anotado: null si sirve; si no, el problema. Los vacíos opcionales sirven. */
export function problemaValor(campo, valor) {
  if (valor == null) return null;
  const [min, max, entero] = LIMITES[campo];
  if (!Number.isFinite(valor) || valor < min || valor > max || (entero && !Number.isInteger(valor))) return 'número fuera de rango';
  return null;
}

/** Revisa un entreno corregido. Devuelve un mensaje para mostrar, o null si se puede guardar. */
export function problemaEntreno(entreno) {
  for (const e of entreno.ejercicios) {
    for (const f of e.filas) {
      const malo = CAMPOS[e.tipo].find((c) => problemaValor(c, f[c]));
      if (malo) return `${e.nombre}, serie ${f.serie}: revise el número de ${malo}.`;
      if (!filaCompleta(e.tipo, f)) return `${e.nombre}, serie ${f.serie}: falta anotar ${OBLIGATORIO[e.tipo] === 'reps' ? 'las reps' : OBLIGATORIO[e.tipo] === 'seg' ? 'los segundos' : 'los minutos'}.`;
    }
  }
  return null;
}

/** Quita ejercicios sin series y renumera las series, para que «Anterior» siga coincidiendo. */
export const ordenarEntreno = (entreno) => ({
  ...entreno,
  ejercicios: entreno.ejercicios.filter((e) => e.filas.length).map((e) => ({ ...e, filas: e.filas.map((f, i) => ({ ...f, serie: i + 1 })) })),
});

export const crearEntreno = (sesion, entrenos, ahora, fecha) => ({
  inicio: ahora.toISOString(), fecha, sesion: sesion.id, nombre: sesion.nombre, descanso: null,
  ejercicios: sesion.ejercicios.map((e) => nuevoEjercicio(e, entrenos)),
});

export const repetido = (ejercicios, nombre) => ejercicios.some((e) => claveEjercicio(e.nombre) === claveEjercicio(nombre));

/** Cambia un ejercicio. Si ya tiene series hechas, esas se conservan y el nuevo toma las que faltan. */
export function reemplazarEjercicio(ejercicios, indice, nombre, entrenos) {
  const actual = ejercicios[indice];
  const hechas = actual.filas.filter((f) => f.hecha);
  const series = Math.max(1, actual.filas.length - hechas.length);
  const nuevo = nuevoEjercicio({ ...actual, nombre, series }, entrenos);
  return ejercicios.toSpliced(indice, 1, ...(hechas.length ? [{ ...actual, filas: hechas }] : []), nuevo);
}

export function mover(lista, indice, paso) {
  const destino = indice + paso;
  if (destino < 0 || destino >= lista.length) return lista;
  const copia = lista.toSpliced(indice, 1);
  copia.splice(destino, 0, lista[indice]);
  return copia;
}

/** Entreno listo para el historial: solo series con ✓. */
export function cerrarEntreno({ descanso, ...activo }, ahora) {
  return {
    ...activo,
    fin: new Date(finDeEntreno(activo, ahora.getTime())).toISOString(),
    ejercicios: activo.ejercicios.map((e) => ({ ...e, filas: e.filas.filter((f) => f.hecha) })).filter((e) => e.filas.length),
  };
}

export const epley = ({ kg, reps }) => (reps === 1 ? kg : kg * (1 + reps / 30));

const filasConPeso = (e) => (e.tipo === 'reps' && !esAsistida(e.nombre) ? e.filas.filter((f) => f.kg > 0) : []);

/** Mejor serie (más peso; a igual peso, más reps) y mejor 1RM estimado, o null. */
export function mejores(ejercicios) {
  const filas = ejercicios.flatMap(filasConPeso);
  if (!filas.length) return null;
  return {
    serie: filas.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a)),
    rm: Math.max(...filas.map(epley)),
  };
}

/** Duración, series, volumen y récords de un entreno cerrado, frente a lo que se hizo antes de él. */
export function resumir(entreno, entrenos) {
  const previos = entrenos.filter((e) => e.inicio < entreno.inicio);
  const records = entreno.ejercicios.flatMap((e) => {
    const hoy = mejores([e]);
    const antes = mejores(vecesDe(previos, e.nombre, 'reps').map((v) => v.ejercicio));
    if (!hoy || !antes) return [];
    if (hoy.serie.kg > antes.serie.kg) return [{ nombre: e.nombre, tipo: 'peso', valor: hoy.serie.kg }];
    return hoy.rm > antes.rm ? [{ nombre: e.nombre, tipo: 'rm', valor: hoy.rm }] : [];
  });
  return {
    segundos: (Date.parse(entreno.fin) - Date.parse(entreno.inicio)) / 1000,
    series: entreno.ejercicios.reduce((n, e) => n + e.filas.length, 0),
    volumen: entreno.ejercicios.flatMap(filasConPeso).reduce((n, f) => n + f.kg * f.reps, 0),
    records,
  };
}
