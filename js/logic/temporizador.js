// Descanso y duración. Todo se calcula con el momento de fin, nunca restando segundos. Sin DOM.

export const INACTIVO_MS = 30 * 60_000;

export const iniciarDescanso = (ahora, segundos, datos = {}) => ({ ...datos, fin: ahora + segundos * 1000, avisado: false });

/** Segundos que faltan; 0 si ya terminó. */
export const restante = (descanso, ahora) => Math.max(0, Math.ceil((descanso.fin - ahora) / 1000));

/** Suma o resta segundos. Si ya había terminado, cuenta desde ahora. */
export function ajustarDescanso(descanso, segundos, ahora) {
  const fin = Math.max(ahora, Math.max(descanso.fin, ahora) + segundos * 1000);
  return { ...descanso, fin, avisado: false };
}

/** 90 -> "1:30"; 3725 -> "1:02:05" */
export function formatoTiempo(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  const dos = (n) => String(n).padStart(2, '0');
  const horas = Math.floor(s / 3600);
  const minutos = Math.floor((s % 3600) / 60);
  return horas ? `${horas}:${dos(minutos)}:${dos(s % 60)}` : `${minutos}:${dos(s % 60)}`;
}

/** Momento de fin: ahora, o el último ✓ si se le olvidó terminar el entreno. */
export function finDeEntreno(entreno, ahora) {
  const ultima = Math.max(0, ...entreno.ejercicios.flatMap((e) => e.filas.filter((f) => f.hecha).map((f) => f.hora)));
  return ultima && ahora - ultima > INACTIVO_MS ? ultima : ahora;
}
