// Interpreta el objetivo escrito como texto ("8–10", "30–45 s"...) y los nombres de ejercicios. Sin DOM.

/** Nombre sin tildes, mayúsculas ni espacios de más: une el historial de un mismo ejercicio. */
export const claveEjercicio = (nombre) => nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * tipo: 'reps' (kg y reps) | 'tiempo' (segundos) | 'cardio' (minutos y distancia).
 * min y max son null si no hay rango, como en "máx. con RIR 2".
 */
export function interpretarObjetivo(texto) {
  const m = /^\s*(\d+)(?:\s*[–-]\s*(\d+))?\s*(min\b|s\b|seg\b)?/i.exec(texto);
  if (!m) return { tipo: 'reps', min: null, max: null };
  const unidad = m[3]?.toLowerCase();
  const tipo = unidad === 'min' ? 'cardio' : unidad ? 'tiempo' : 'reps';
  return { tipo, min: Number(m[1]), max: Number(m[2] ?? m[1]) };
}

/** Sirve como objetivo si empieza con un número o dice "máx". */
export const objetivoValido = (texto) => {
  const { min, max } = interpretarObjetivo(texto);
  return min == null ? /^\s*m[aá]x/i.test(texto) : min > 0 && max >= min;
};

/** En las asistidas más kg es más ayuda. El ejercicio combinado con jalón registra los kg del jalón. */
export const esAsistida = (nombre) => {
  const n = claveEjercicio(nombre);
  return n.includes('asistid') && !n.includes('jalon');
};

/** Lee un número con coma o punto. Vacío = null; inválido = NaN. */
export function leerNumero(texto, { entero = false } = {}) {
  const t = texto.trim().replace(',', '.');
  if (!t) return null;
  return (entero ? /^\d{1,4}$/ : /^\d{1,4}(\.\d{0,2})?$/).test(t) ? Number(t) : NaN;
}
